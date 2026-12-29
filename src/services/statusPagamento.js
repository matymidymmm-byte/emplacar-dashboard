const chave=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toUpperCase();
export function normalizarStatusPagamento(valor,padrao='Pendente') {
 const v=chave(valor);
 if(['A RECEBER','PENDENTE','ABERTO','EM ABERTO','FATURADO','NAO PAGO','NAO QUITADO'].includes(v))return 'Pendente';
 if(['PAGO','PAGA','RECEBIDO','RECEBIDA','QUITADO','QUITADA','EM DIA'].includes(v))return 'Pago';
 if(['ATRASADO','ATRASADA'].includes(v))return 'Atrasado';
 return String(valor??'').trim()||padrao;
}
export const statusAReceber=valor=>chave(valor)==='A RECEBER';
export function padronizarStatusAReceber(dados) {
 const mudancas={};
 for(const campo of ['entradas','contas']){
  const lista=dados[campo]||[];
  if(lista.some(e=>statusAReceber(e.status)))mudancas[campo]=lista.map(e=>statusAReceber(e.status)?{...e,status:'Pendente'}:e);
 }
 return mudancas;
}
