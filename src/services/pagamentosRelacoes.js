const chave = id => String(id);
export const entradaPendente = e => e.status !== 'Pago' || (e.formaPagamento === 'Nota / Faturado' && !e.diaPago);
const campos = ['status','formaPagamento','diaPago','dataPagamento','relacaoPagaId'];
export function aplicarPagamentoRelacao(dados, pedido) {
 const entradas=dados.entradas||[],historico=dados.historicoRelacoes||[];
 if(historico.some(r=>chave(r.id)===chave(pedido.id)))return {};
 const ids=new Set(pedido.ids.map(chave));
 const itens=entradas.filter(e=>ids.has(chave(e.id)));
 if(!ids.size||itens.length!==ids.size)throw Error('Um serviço não foi localizado. Atualize a lista.');
 if(itens.some(e=>!entradaPendente(e)||e.cliente!==pedido.cliente))throw Error('Há serviços já pagos ou alterados. Atualize a lista antes de confirmar.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(pedido.diaPago)||!Number.isFinite(Date.parse(pedido.diaPago+'T12:00:00Z'))||new Date(pedido.diaPago+'T12:00:00Z').toISOString().slice(0,10)!==pedido.diaPago)throw Error('Informe uma data de pagamento válida.');
 if(itens.some(e=>e.data&&pedido.diaPago<e.data))throw Error('Pagamento anterior à data do serviço. Confira a data.');
 const relacao={id:pedido.id,cliente:pedido.cliente,diaPago:pedido.diaPago,formaPagamento:pedido.formaPagamento,dataSalvamento:pedido.hoje,quantidade:itens.length,total:itens.reduce((s,e)=>s+Math.round(Number(e.valor||0)*100),0)/100,itens:itens.map(e=>({idEntrada:e.id,data:e.data||'',tipo:e.tipo||'',cliente:e.cliente||'',produto:e.produto||'',placa:e.placa||'',renavan:e.renavan||'',processo:e.processo||'',valor:Number(e.valor||0),formaPagamento:pedido.formaPagamento,statusAnterior:e.status||'Pendente',formaPagamentoAnterior:e.formaPagamento||'Nota / Faturado',pagamentoAnterior:Object.fromEntries(campos.map(k=>[k,e[k]??'']))}))};
 return {historicoRelacoes:[relacao,...historico],entradas:entradas.map(e=>ids.has(chave(e.id))?{...e,status:'Pago',formaPagamento:pedido.formaPagamento,diaPago:pedido.diaPago,relacaoPagaId:pedido.id}:e)};
}
export function desfazerPagamentoRelacao(dados,id) {
 const historico=dados.historicoRelacoes||[],entradas=dados.entradas||[];
 const relacao=historico.find(r=>chave(r.id)===chave(id));if(!relacao)throw Error('Relação não encontrada. Atualize a lista.');
 const itens=new Map((relacao.itens||[]).map(i=>[chave(i.idEntrada),i]));
 const afetadas=entradas.filter(e=>itens.has(chave(e.id)));
 if(!itens.size||afetadas.length!==itens.size)throw Error('Há serviços ausentes. Revise a relação antes de desfazer.');
 if(afetadas.some(e=>chave(e.relacaoPagaId)!==chave(id)))throw Error('Este histórico não é o pagamento ativo dos serviços. Pode ser uma duplicação antiga; desfaça a relação ativa mais recente ou exclua apenas o histórico duplicado.');
 if(afetadas.some(e=>e.recebimentoCartaoConfirmado||e.saidaTaxaCartaoId))throw Error('Desfaça primeiro o recebimento do cartão vinculado a estes serviços.');
 if(afetadas.some(e=>e.status!=='Pago'||e.diaPago!==relacao.diaPago||e.formaPagamento!==relacao.formaPagamento))throw Error('O pagamento foi editado depois desta relação. Revise os serviços antes de desfazer.');
 return {entradas:entradas.map(e=>{
  const i=itens.get(chave(e.id));if(!i)return e;
  const anterior=i.pagamentoAnterior||{status:i.statusAnterior==='Pago'?'Pendente':i.statusAnterior||'Pendente',formaPagamento:i.formaPagamentoAnterior||'Nota / Faturado',diaPago:'',dataPagamento:'',relacaoPagaId:''};
  // Relações antigas podiam registrar "Pago" sem recebimento anterior.
  const restaurado={...e,...anterior};
  if(restaurado.status==='Pago'&&!restaurado.diaPago)restaurado.status='Pendente';
  return restaurado;
 }),historicoRelacoes:historico.filter(r=>chave(r.id)!==chave(id))};
}
export function removerHistoricoRelacao(dados,id) {
 const lista=dados.historicoRelacoes||[];if(!lista.some(r=>chave(r.id)===chave(id)))throw Error('Histórico não encontrado. Atualize a lista.');
 return {historicoRelacoes:lista.filter(r=>chave(r.id)!==chave(id))};
}
