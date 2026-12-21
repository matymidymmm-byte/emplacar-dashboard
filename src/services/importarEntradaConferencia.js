const normal=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase();
const codigo=v=>normal(v).replace(/[^A-Z0-9]/g,'');
const dataValida=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
export function importarEntradaConferencia(dados,p) {
 const e=p.excel,lista=dados.entradas||[];
 if(lista.some(x=>String(x.id)===String(p.id)||x.origemConferenciaExcel===p.operacaoId))return {};
 if(!e||!dataValida(e.data)||!e.cliente?.trim()||!e.produto?.trim()||!Number.isFinite(e.valor)||e.valor<0)throw Error('Confira data, cliente, serviço e valor do Excel.');
 const statusNome=normal(e.status);
 const status=['PAGO','QUITADO','RECEBIDO'].includes(statusNome)?'Pago':['PENDENTE','ABERTO','EM ABERTO','FATURADO',''].includes(statusNome)?'Pendente':statusNome==='ATRASADO'?'Atrasado':'';
 if(!status)throw Error('Status de pagamento do Excel não reconhecido.');
 const f=normal(e.formaPagamento);
 const forma=['Pix','Dinheiro','Débito','Crédito','Banco','Caixa','Depósito','Cheque','Nota / Faturado'].find(x=>normal(x)===f)||(['NOTA','FATURADO','NOTA/FATURADO'].includes(f)?'Nota / Faturado':'');
 if(!forma)throw Error('Informe uma forma de pagamento reconhecida no Excel.');
 if(e.diaPago&&(!dataValida(e.diaPago)||e.diaPago<e.data))throw Error('Data de pagamento inválida ou anterior ao serviço.');
 if(status!=='Pago'&&e.diaPago)throw Error('Existe data de pagamento, mas o status não está Pago. Confira a linha.');
 if(status==='Pago'&&!e.diaPago)throw Error('Informe PAGO DIA no Excel para importar uma entrada paga sem presumir a data.');
 const placa=codigo(e.placa),processo=codigo(e.processo);
 const placaValida=/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(placa);
 const processoValido=/^\d{6,}$/.test(processo);
 const duplicada=lista.find(x=>processoValido&&codigo(x.processo)===processo||placaValida&&codigo(x.placa)===placa&&x.data===e.data||x.data===e.data&&normal(x.cliente)===normal(e.cliente)&&normal(x.produto)===normal(e.produto)&&codigo(x.placa)===placa&&Math.round(Number(x.valor)*100)===Math.round(e.valor*100));
 if(duplicada)throw Error(`Já existe uma entrada correspondente (${duplicada.placa||duplicada.cliente}, ${duplicada.data}). Refaça a conferência; não foi criada outra entrada.`);
 const entrada={id:p.id,origemConferenciaExcel:p.operacaoId,data:e.data,tipo:e.tipo||'',cliente:e.cliente.trim(),produto:e.produto.trim(),placa:String(e.placa||'').trim().toUpperCase(),renavan:e.renavan||'',processo:e.processo||'',proprietario:e.proprietario||'',cpf:e.cpf||'',chassi:String(e.chassi||'').toUpperCase(),valor:Math.round(e.valor*100)/100,status,formaPagamento:forma,diaPago:status==='Pago'?e.diaPago:'',categoriaPlaca:e.categoriaPlaca||'',observacao:e.observacao||'',celular:'',relacaoPagaId:'',recebimentoCartaoConfirmado:false,dataRecebimentoCartao:'',valorLiquidoRecebido:0,taxaCartao:0,saidaTaxaCartaoId:''};
 const clientes=dados.clientes||[];
 const cadastrado=clientes.some(c=>normal(c.nome)===normal(entrada.cliente));
 return {entradas:[...lista,entrada],...(!cadastrado?{clientes:[...clientes,{id:p.clienteId,nome:entrada.cliente,tipoCliente:entrada.tipo,telefone:'',email:'',observacao:'',precosServicos:{}}]}:{})};
}
