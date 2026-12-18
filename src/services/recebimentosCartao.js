const idIgual=(a,b)=>String(a)===String(b);
export const ehCartao = forma => /DEBITO|CREDITO/.test(String(forma||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase());
export function centavos(valor) {
 let v=typeof valor==='number'?String(valor):String(valor??'').trim().replace(/R\$/gi,'').replace(/\s/g,'');
 if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');
 if(!/^\d+(\.\d{1,2})?$/.test(v)||!Number.isFinite(Number(v)))throw Error('Informe um valor válido, com até duas casas decimais.');
 const n=Math.round(Number(v)*100);if(!Number.isSafeInteger(n))throw Error('Valor muito alto.');return n;
}
export const assinaturaCartao=e=>JSON.stringify([e.valor,e.formaPagamento,e.status,e.diaPago||'',!!e.recebimentoCartaoConfirmado,e.dataRecebimentoCartao||'',Number(e.valorLiquidoRecebido||0),e.saidaTaxaCartaoId||'']);
const dataValida=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
function semTaxas(saidas,entrada) {
 return saidas.filter(s=>{
  const vinculo=s.origemEntradaCartaoId!=null&&s.origemEntradaCartaoId!=='';
  if(vinculo)return !idIgual(s.origemEntradaCartaoId,entrada.id);
  return !entrada.saidaTaxaCartaoId||!idIgual(s.id,entrada.saidaTaxaCartaoId);
 });
}
export function receberCartao(dados,p) {
 const e=(dados.entradas||[]).find(e=>idIgual(e.id,p.id));if(!e||!ehCartao(e.formaPagamento))throw Error('Cartão não localizado ou forma de pagamento alterada. Atualize a tela.');
 const bruto=centavos(p.bruto),liquido=centavos(p.liquido);
 if(bruto<=0||liquido>bruto)throw Error('O valor pago pelo cliente deve ser maior que zero e não pode ser menor que o líquido depositado.');
 if(!dataValida(p.data)||e.data&&p.data<e.data||e.diaPago&&p.data<e.diaPago)throw Error('Confira a data do depósito: ela não pode ser anterior à venda ou ao pagamento do cliente.');
 const vinculadas=(dados.saidas||[]).filter(s=>idIgual(s.origemEntradaCartaoId,e.id)||e.saidaTaxaCartaoId&&idIgual(s.id,e.saidaTaxaCartaoId));
 const taxaCorreta=bruto===liquido?vinculadas.length===0:vinculadas.length===1&&vinculadas[0].id===`taxa-cartao-${e.id}`&&centavos(vinculadas[0].valor)===bruto-liquido&&vinculadas[0].data===p.data;
 if(e.recebimentoCartaoConfirmado&&e.valor===bruto/100&&Number(e.valorLiquidoRecebido)===liquido/100&&e.dataRecebimentoCartao===p.data&&taxaCorreta)return {};
 if(p.assinatura&&p.assinatura!==assinaturaCartao(e))throw Error('Este cartão foi alterado em outra operação. Feche e abra o recebimento novamente.');
 const taxa=(bruto-liquido)/100,saidaId=taxa>0?`taxa-cartao-${e.id}`:'';
 const original=Object.hasOwn(e,'valorOriginalCartao')?e.valorOriginalCartao:Number(e.valor||0);
 const novo={...e,valor:bruto/100,valorOriginalCartao:original,acrescimoCartao:Math.round((bruto/100-original)*100)/100,status:'Pago',diaPago:e.diaPago||e.data,recebimentoCartaoConfirmado:true,dataRecebimentoCartao:p.data,valorLiquidoRecebido:liquido/100,taxaCartao:taxa,saidaTaxaCartaoId:saidaId,historicoCartaoOculto:false};
 const saidas=semTaxas(dados.saidas||[],e);
 if(taxa>0)saidas.unshift({id:saidaId,data:p.data,formaPagamento:'Banco',categoria:'Taxa maquininha',tipoSaida:'Taxa de cartão',conta:`Taxa maquininha - ${novo.placa||novo.cliente||'cartão'}`,valor:taxa,status:'Pago',origemEntradaCartaoId:e.id});
 const historicoRelacoes=(dados.historicoRelacoes||[]).map(r=>{
   if(!e.relacaoPagaId||!idIgual(r.id,e.relacaoPagaId)||!r.itens?.some(i=>idIgual(i.idEntrada,e.id)))return r;
   const itens=r.itens.map(i=>idIgual(i.idEntrada,e.id)?{...i,valor:novo.valor}:i);
   return {...r,itens,total:itens.reduce((s,i)=>s+Math.round(Number(i.valor||0)*100),0)/100};
 });
 return {entradas:dados.entradas.map(x=>idIgual(x.id,e.id)?novo:x),saidas,historicoRelacoes};
}
export function desfazerCartao(dados,p) {
 const e=(dados.entradas||[]).find(e=>idIgual(e.id,p.id));if(!e||!ehCartao(e.formaPagamento))throw Error('Cartão não localizado.');
 if(p.assinatura&&p.assinatura!==assinaturaCartao(e))throw Error('Este cartão foi alterado. Atualize a tela antes de desfazer.');
 const novo={...e,recebimentoCartaoConfirmado:false,dataRecebimentoCartao:'',valorLiquidoRecebido:0,taxaCartao:0,saidaTaxaCartaoId:'',historicoCartaoOculto:false};
 return {entradas:dados.entradas.map(x=>idIgual(x.id,e.id)?novo:x),saidas:semTaxas(dados.saidas||[],e)};
}
export function ocultarHistoricoCartao(dados,ids) {
 return {entradas:(dados.entradas||[]).map(e=>ids.some(id=>idIgual(id,e.id))&&e.recebimentoCartaoConfirmado?{...e,historicoCartaoOculto:true}:e)};
}
