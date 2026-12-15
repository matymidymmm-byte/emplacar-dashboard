import { useMemo, useState } from "react";
import Card from "./Card.jsx";
import Tabela from "./Tabela.jsx";
import ConferenciaRecebidosAnteriores from "./ConferenciaRecebidosAnteriores.jsx";
import styles from "../styles/styles.js";
import "./RecebidosAnteriores.css";

const dataBR = data => data ? String(data).slice(0,10).split("-").reverse().join("/") : "—";

export function selecionarRecebidosAnteriores(entradas, inicio, fim, ehVendaReal, dataRecebimentoEntrada) {
  if (!inicio || !fim || inicio > fim) return [];
  return entradas.filter(entrada => {
    if (!ehVendaReal(entrada) || !entrada.data || entrada.data >= inicio) return false;
    const recebido = dataRecebimentoEntrada(entrada);
    return !!recebido && recebido >= inicio && recebido <= fim;
  }).sort((a,b) => String(dataRecebimentoEntrada(a)).localeCompare(String(dataRecebimentoEntrada(b))) || String(a.cliente || "").localeCompare(String(b.cliente || "")) || String(a.placa || "").localeCompare(String(b.placa || "")));
}

export default function RecebidosAnteriores({entradas, inicioMes, fimMes, ehVendaReal, dataRecebimentoEntrada, moeda, editar}) {
  const [aberto,setAberto] = useState(true);
  const recebidos = useMemo(() => selecionarRecebidosAnteriores(entradas,inicioMes,fimMes,ehVendaReal,dataRecebimentoEntrada), [entradas,inicioMes,fimMes,ehVendaReal,dataRecebimentoEntrada]);
  const total = recebidos.reduce((s,e) => s + Number(e.valor || 0), 0);
  return <Card titulo="Recebidos neste mês — serviços de períodos anteriores">
    <div style={{...styles.resumoFiltro,display:'flex',flexWrap:'wrap',alignItems:'center',gap:14}}>
      <span><strong>Serviços recebidos:</strong> {recebidos.length}</span>
      <span><strong>Valor total:</strong> {moeda.format(total)}</span>
      <button type="button" style={{...styles.botaoCinza,marginLeft:'auto'}} aria-expanded={aberto} aria-controls="recebidos-anteriores-lista" onClick={()=>setAberto(v=>!v)}>{aberto?'Ocultar lista':'Mostrar lista'}</button>
    </div>
    <p style={{fontSize:13,margin:'8px 0 14px'}}>Serviços anteriores a {dataBR(inicioMes)}, recebidos entre {dataBR(inicioMes)} e {dataBR(fimMes)}. Valores dos serviços; esta lista não adiciona lançamentos ao faturamento do período.</p>
    <ConferenciaRecebidosAnteriores {...{recebidos,dataRecebimentoEntrada,moeda,inicioMes,fimMes}} />
    <div id="recebidos-anteriores-lista" hidden={!aberto} className="nx-recebidos-anteriores">
      {recebidos.length === 0 ? <p>Nenhum serviço de período anterior recebido no período selecionado.</p> : <Tabela
        colunas={["Data do serviço","Tipo","Cliente","Serviço","Placa","Renavan","Processo","Proprietário","CPF","Chassi","Valor","Status","Pago via","Recebido em","Categoria","Observação","Ações"]}
        dados={recebidos.map(e=>[
          dataBR(e.data),e.tipo,e.cliente,e.produto,e.placa,e.renavan,e.processo,e.proprietario,e.cpf,e.chassi,moeda.format(Number(e.valor||0)),e.status,e.formaPagamento,dataBR(dataRecebimentoEntrada(e)),e.categoriaPlaca,e.observacao,
          <button type="button" style={styles.editar} onClick={()=>editar('entrada',e)}>Editar</button>
        ])}
      />}
    </div>
  </Card>;
}
