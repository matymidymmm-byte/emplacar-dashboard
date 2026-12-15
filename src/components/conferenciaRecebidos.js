export const camposRecebidos = {
  data:'Data do serviço',tipo:'Tipo',cliente:'Cliente',produto:'Serviço',placa:'Placa',renavan:'Renavan',processo:'Processo',proprietario:'Proprietário',cpf:'CPF',chassi:'Chassi',valor:'Valor',status:'Status',formaPagamento:'Pago via',diaPago:'Recebido em',categoriaPlaca:'Categoria',observacao:'Observação'
};
const norm = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase();
const cab = v => norm(v).replace(/[^A-Z0-9]/g,'');
const aliases = {
 data:['DATA','DATA DO SERVICO'],tipo:['TIPO'],cliente:['CLIENTE'],produto:['SERVICO','PRODUTO'],placa:['PLACA'],renavan:['RENAVAN','RENAVAM'],processo:['PROCESSO'],proprietario:['PROPRIETARIO','NOME','NOME DO PROPRIETARIO'],cpf:['CPF','CPF CNPJ','CNPJ CPF'],chassi:['CHASSI'],valor:['VALOR','VALOR R$'],status:['STATUS'],formaPagamento:['PAGO VIA','PAGAMENTO','FORMA DE PAGAMENTO'],diaPago:['PAGO DIA','DIA PAGO','DATA PAGAMENTO','DATA DO PAGAMENTO','RECEBIDO EM'],categoriaPlaca:['CATEGORIA','CATEGORIA PLACA'],observacao:['OBSERVACAO','OBS']
};
function dataISO(v, linha, campo) {
 if (!v) return '';
 let iso=v;
 if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v)){const [d,m,a]=v.split('/');iso=`${a}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;}
 if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||!Number.isFinite(Date.parse(iso+'T12:00:00Z'))||new Date(iso+'T12:00:00Z').toISOString().slice(0,10)!==iso)throw Error(`Linha ${linha}: ${campo} inválida (${v}). Use dia/mês/ano.`);
 return iso;
}
export function lerRecebidosExcel(texto) {
 const linhas=String(texto||'').replace(/^\uFEFF/,'').split(/\r?\n/).map((s,i)=>({celulas:s.split('\t').map(v=>v.trim().replace(/^"|"$/g,'')),linha:i+1})).filter(r=>r.celulas.some(Boolean));
 const h=linhas.findIndex(r=>r.celulas.some(v=>aliases.data.map(cab).includes(cab(v)))&&r.celulas.some(v=>aliases.valor.map(cab).includes(cab(v))));
 if(h<0)throw Error('Cole a tabela com cabeçalhos DATA, PLACA (ou PROCESSO), VALOR e PAGO DIA.');
 const indices={};for(const [k,nomes]of Object.entries(aliases)){const i=linhas[h].celulas.findIndex(v=>nomes.map(cab).includes(cab(v)));if(i>=0)indices[k]=i;}
 if(indices.placa==null&&indices.processo==null)throw Error('Inclua a coluna PLACA ou PROCESSO para identificar os serviços.');
 if(indices.diaPago==null)throw Error('Inclua PAGO DIA para conferir a data de recebimento.');
 const registros=linhas.slice(h+1).map(r=>{
  const e={linhaExcel:r.linha};for(const [k,i]of Object.entries(indices))e[k]=r.celulas[i]||'';
  e.data=dataISO(e.data,r.linha,'Data do serviço');e.diaPago=dataISO(e.diaPago,r.linha,'Pago dia');
  if(!e.data)throw Error(`Linha ${r.linha}: falta a data do serviço.`);
  let valor=e.valor.replace(/R\$/gi,'').replace(/[\s\u00a0]/g,'');
  if(valor.includes(','))valor=valor.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(valor))valor=valor.replace(/\./g,'');
  if(!/^-?\d+(\.\d{1,2})?$/.test(valor)||!Number.isFinite(Number(valor)))throw Error(`Linha ${r.linha}: valor inválido (${e.valor}).`);
  e.valor=Number(valor);return e;
 });
 if(!registros.length)throw Error('Cole pelo menos um registro abaixo do cabeçalho.');
 return {registros,colunas:Object.keys(indices)};
}
function equivalente(k,v) {
 if(k==='valor')return Math.round(Number(v||0)*100);
 if(['cpf','placa','processo','renavan','chassi'].includes(k))return cab(v);
 const n=norm(v);
 if(k==='status'){if(['PAGO','RECEBIDO','QUITADO'].includes(n))return 'PAGO';if(['PENDENTE','ABERTO','EM ABERTO','FATURADO'].includes(n))return 'PENDENTE';}
 if(k==='formaPagamento'&&['NOTA','FATURADO','NOTA / FATURADO'].includes(n))return 'FATURADO';
 return n;
}
export function compararRecebidosExcel(tabela, recebidos, dataRecebimentoEntrada) {
 const excel=tabela.registros,nexora=recebidos.map(e=>({...e,diaPago:dataRecebimentoEntrada(e)}));
 const usadosE=new Set(),usadosN=new Set(),itens=[];
 const diferencas=(e,n)=>tabela.colunas.filter(k=>equivalente(k,e[k])!==equivalente(k,n[k])).map(k=>({campo:k,excel:e[k]??'',nexora:n[k]??''}));
 const parear=(i,j)=>{usadosE.add(i);usadosN.add(j);const dif=diferencas(excel[i],nexora[j]);itens.push({tipo:dif.length?'divergente':'igual',excel:excel[i],nexora:nexora[j],diferencas:dif});};
 // Primeiro consome correspondências exatas, inclusive repetições, uma a uma.
 excel.forEach((e,i)=>{const j=nexora.findIndex((n,j)=>!usadosN.has(j)&&!diferencas(e,n).length);if(j>=0)parear(i,j);});
 // Depois associa apenas identidades únicas dos dois lados.
 for(const chave of ['processo','placa','cadastro']){
  const identidade=e=>chave==='cadastro'?(e.data&&e.cliente&&e.produto?[e.data,norm(e.cliente),norm(e.produto)].join('|'):''):cab(e[chave]);
  excel.forEach((e,i)=>{
   if(usadosE.has(i))return;const id=identidade(e);if(!id)return;
   const es=excel.map((e,k)=>!usadosE.has(k)&&identidade(e)===id?k:-1).filter(k=>k>=0);
   const ns=nexora.map((n,k)=>!usadosN.has(k)&&identidade(n)===id?k:-1).filter(k=>k>=0);
   if(es.length===1&&ns.length===1)parear(i,ns[0]);
  });
 }
 excel.forEach((e,i)=>{if(!usadosE.has(i))itens.push({tipo:'soExcel',excel:e,diferencas:[]});});
 nexora.forEach((n,i)=>{if(!usadosN.has(i))itens.push({tipo:'soNexora',nexora:n,diferencas:[]});});
 return {itens,iguais:itens.filter(i=>i.tipo==='igual').length,totalExcel:excel.reduce((s,e)=>s+Math.round(e.valor*100),0)/100,totalNexora:nexora.reduce((s,e)=>s+Math.round(Number(e.valor||0)*100),0)/100,quantidadeExcel:excel.length,quantidadeNexora:nexora.length};
}
