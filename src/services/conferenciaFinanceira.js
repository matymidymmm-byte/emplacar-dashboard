export const normalizarConferencia=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim().replace(/\s+/g,' ');
const chave=v=>normalizarConferencia(v).replace(/[^A-Z0-9]/g,'');
const grupos=[['COPEL','LUZ','ENERGIA','COPEL ENERGIA'],['AGUA','SAAE','SAE','SAAE AGUA'],['EXATUS','EXATUS CONTABILIDADE','EXATAS CONTABILIDADE'],['TECHCENTER INFORMATICA','TECH CENTER INFORMATICA','IMPRESSORA','ALUGUEL DA IMPRESSORA']];
export function nomeContaConferencia(nome,recorrencias=[]) {
 const n=chave(nome);if(!n)return '';
 const regras=recorrencias.filter(r=>r.ativa!==false&&[r.nome,...String(r.apelidos||'').split(/[;,\n]/)].some(a=>chave(a)===n));
 if(regras.length===1)return 'REC:'+regras[0].id;
 if(regras.length>1)return 'NOME:'+n;
 const grupo=grupos.findIndex(g=>g.some(a=>chave(a)===n));
 // Liga um sinônimo conhecido à regra cadastrada, quando a regra é única.
 if(grupo>=0){const rs=recorrencias.filter(r=>r.ativa!==false&&grupos[grupo].some(a=>chave(a)===chave(r.nome)));if(rs.length===1)return 'REC:'+rs[0].id;return 'GRUPO:'+grupo;}
 return 'NOME:'+n;
}
const financeiro=new Set(['data','diaPago','valor','formaPagamento','status']);
const nomes={data:'Data',conta:'Conta',tipoSaida:'Tipo de saída',categoria:'Centro de custo',formaPagamento:'Pagamento',valor:'Valor',status:'Status',observacao:'Observação'};
export function mesmoCampoConferencia(k,a,b,recorrencias=[]) {
 if(k==='conta')return nomeContaConferencia(a,recorrencias)===nomeContaConferencia(b,recorrencias);
 if(k==='valor')return Number.isFinite(Number(a))&&Number.isFinite(Number(b))&&Math.round(Number(a)*100)===Math.round(Number(b)*100);
 if(k==='tipoSaida'){const canon=v=>chave(v).replace(/^CONTASAPAGAR$/,'CONTAAPAGAR');return canon(a)===canon(b);}
 if(k==='status'){const canon=v=>{const n=normalizarConferencia(v);return ['PAGO','QUITADO','RECEBIDO'].includes(n)?'PAGO':['EM ABERTO','ABERTO','PENDENTE','FATURADO'].includes(n)?'PENDENTE':n;};return canon(a)===canon(b);}
 return normalizarConferencia(a)===normalizarConferencia(b);
}
export function compararParSaida(excel,sistema,colunas,recorrencias=[],moeda) {
 const diferencas=colunas.filter(k=>!(k==='status'&&!sistema.status)&&!mesmoCampoConferencia(k,excel[k],sistema[k],recorrencias)).map(k=>({chave:k,nome:nomes[k]||k,excel:k==='valor'?moeda.format(Number(excel[k])):String(excel[k]??'')||'(vazio)',sistema:k==='valor'?moeda.format(Number(sistema[k])):String(sistema[k]??'')||'(vazio)',gravidade:financeiro.has(k)?'vermelho':'amarelo'}));
 return {excel,sistema,diferencas,situacao:diferencas.some(d=>d.gravidade==='vermelho')?'vermelho':diferencas.length?'amarelo':'verde'};
}
export function compararSaidasFinanceiras(excel,sistema,colunas,recorrencias,moeda) {
 const eUsados=new Set(),sUsados=new Set(),detalhes=[];
 const par=(i,j)=>{eUsados.add(i);sUsados.add(j);detalhes.push(compararParSaida(excel[i],sistema[j],colunas,recorrencias,moeda));};
 // Correspondências exatas consomem as repetições uma a uma.
 excel.forEach((e,i)=>{const j=sistema.findIndex((s,j)=>!sUsados.has(j)&&compararParSaida(e,s,colunas,recorrencias,moeda).situacao==='verde');if(j>=0)par(i,j);});
 const candidatos=()=>excel.flatMap((e,i)=>eUsados.has(i)?[]:sistema.flatMap((s,j)=>sUsados.has(j)||!nomeContaConferencia(e.conta,recorrencias)||!mesmoCampoConferencia('conta',e.conta,s.conta,recorrencias)?[]:[{i,j,custo:(mesmoCampoConferencia('valor',e.valor,s.valor)?0:40)+(e.data===s.data?0:25)+(mesmoCampoConferencia('formaPagamento',e.formaPagamento,s.formaPagamento)?0:15)}]));
 let mudou=true;
 while(mudou){mudou=false;const cs=candidatos();for(const c of cs){if(eUsados.has(c.i)||sUsados.has(c.j))continue;const es=cs.filter(x=>x.i===c.i),ss=cs.filter(x=>x.j===c.j);const em=Math.min(...es.map(x=>x.custo)),sm=Math.min(...ss.map(x=>x.custo));if(c.custo===em&&c.custo===sm&&es.filter(x=>x.custo===em).length===1&&ss.filter(x=>x.custo===sm).length===1){par(c.i,c.j);mudou=true;}}}
 const restantes=candidatos();
 excel.forEach((e,i)=>{if(!eUsados.has(i))detalhes.push({excel:e,situacao:'vermelho',diferencas:[],ambiguo:restantes.some(c=>c.i===i),titulo:restantes.some(c=>c.i===i)?'Correspondência ambígua — escolha o registro':'Registro do Excel não localizado no sistema'});});
 sistema.forEach((s,j)=>{if(!sUsados.has(j))detalhes.push({sistema:s,situacao:'vermelho',diferencas:[],titulo:'Registro do sistema não localizado no Excel'});});
 return detalhes;
}
const dataValida=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
export function corrigirSaidaConferencia(dados,p) {
 const saidas=dados.saidas||[],contas=dados.contas||[];
 if(!p.excel?.conta||!dataValida(p.excel.data)||!Number.isFinite(p.excel.valor)||p.excel.valor<0)throw Error('Confira conta, data e valor do Excel.');
 const campos=['data','conta','valor','formaPagamento','tipoSaida','categoria','observacao','status'];
 const valores=Object.fromEntries(campos.filter(k=>p.colunas.includes(k)&&Object.hasOwn(p.excel,k)).map(k=>[k,p.excel[k]]));
 const pagamentos=['Banco','Caixa','Pix','Dinheiro','Cheque','Débito','Crédito','Depósito'];
 if(Object.hasOwn(valores,'formaPagamento')){const f=pagamentos.find(v=>normalizarConferencia(v)===normalizarConferencia(valores.formaPagamento));if(!f)throw Error('Forma de pagamento do Excel não reconhecida.');valores.formaPagamento=f;}
 if(Object.hasOwn(valores,'status')){const st=normalizarConferencia(valores.status);if(!['PAGO','QUITADO','RECEBIDO'].includes(st))throw Error('Uma saída representa dinheiro já gasto. Para desfazer o pagamento, use a conta de origem.');valores.status='Pago';}
 if(p.acao==='adicionar'){
  if(saidas.some(s=>['data','conta','valor','formaPagamento'].every(k=>mesmoCampoConferencia(k,s[k],p.excel[k],dados.recorrencias||[]))))throw Error('Já existe uma saída equivalente. Refaça a conferência antes de adicionar.');
  return {saidas:[{...valores,id:p.id,status:'Pago',categoria:valores.categoria||'Outros',tipoSaida:valores.tipoSaida||'Operacional',origemConferenciaExcel:p.operacaoId},...saidas]};
 }
 const atual=saidas.find(s=>String(s.id)===String(p.antes?.id));if(!atual||JSON.stringify(atual)!==JSON.stringify(p.antes))throw Error('A saída mudou após a conferência. Confira novamente.');
 const novo={...atual,...valores};
 if(atual.origemEntradaCartaoId||atual.saidaTaxaCartaoId){if(['data','valor','formaPagamento','status'].some(k=>Object.hasOwn(valores,k)&&!mesmoCampoConferencia(k,atual[k],novo[k])))throw Error('Ajuste financeiro desta taxa deve ser feito em Editar recebimento, na área de cartões.');}
 const vinculadas=contas.filter(c=>String(c.saidaGeradaId)===String(atual.id)||atual.origemContaId!=null&&String(c.id)===String(atual.origemContaId)||atual.contaId!=null&&String(c.id)===String(atual.contaId));
 if(vinculadas.length===1&&vinculadas[0].saidaGeradaId&&String(vinculadas[0].saidaGeradaId)!==String(atual.id))throw Error('A conta está vinculada a outra saída. Confira novamente.');
 if(vinculadas.length>1)throw Error('Mais de uma conta vinculada a esta saída. Revise o vínculo antes de alterar.');
 if((atual.origemContaId||atual.contaId)&&!vinculadas.length)throw Error('Conta de origem não localizada. Revise o vínculo.');
 return {saidas:saidas.map(s=>s.id===atual.id?novo:s),...(vinculadas.length?{contas:contas.map(c=>c.id===vinculadas[0].id?{...c,conta:novo.conta,valor:novo.valor,formaPagamento:novo.formaPagamento,status:'Pago',dataPagamento:novo.data,saidaGeradaId:novo.id}:c)}:{})};
}
