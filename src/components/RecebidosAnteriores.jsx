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
  const [aberto,setAberto] = useState(false);
  const recebidos = useMemo(() => selecionarRecebidosAnteriores(entradas,inicioMes,fimMes,ehVendaReal,dataRecebimentoEntrada), [entradas,inicioMes,fimMes,ehVendaReal,dataRecebimentoEntrada]);
  const total = recebidos.reduce((s,e) => s + Number(e.valor || 0), 0);
  return <div className="nx-antigos-painel"><Card titulo="Recebidos antigos">
    <div className="nx-antigos-cabecalho">
      <div className="nx-antigos-indicadores">
        <div className="nx-antigos-metrica"><span>Serviços recebidos</span><strong>{recebidos.length}</strong></div>
        <div className="nx-antigos-metrica nx-antigos-total"><span>Total recebido</span><strong>{moeda.format(total)}</strong></div>
      </div>
      <button type="button" className="nx-antigos-toggle" aria-expanded={aberto} aria-controls="recebidos-anteriores-conteudo" onClick={()=>setAberto(v=>!v)}><span aria-hidden="true">{aberto?'▴':'▾'}</span> {aberto?'Ocultar recebidos antigos':'Mostrar recebidos antigos'}</button>
    </div>
    <div id="recebidos-anteriores-conteudo" hidden={!aberto} className="nx-antigos-conteudo">
      <p className="nx-antigos-periodo">Recebidos de <strong>{dataBR(inicioMes)}</strong> a <strong>{dataBR(fimMes)}</strong> · Serviços anteriores a {dataBR(inicioMes)}.</p>
      <ConferenciaRecebidosAnteriores {...{recebidos,dataRecebimentoEntrada,moeda,inicioMes,fimMes}} />
      <div className="nx-recebidos-anteriores">
      {recebidos.length === 0 ? <p>Nenhum serviço de período anterior recebido no período selecionado.</p> : <Tabela
        colunas={["Data do serviço","Tipo","Cliente","Serviço","Placa","Renavan","Processo","Proprietário","CPF","Chassi","Valor","Status","Pago via","Recebido em","Categoria","Observação","Ações"]}
        dados={recebidos.map(e=>[
          dataBR(e.data),e.tipo,e.cliente,e.produto,e.placa,e.renavan,e.processo,e.proprietario,e.cpf,e.chassi,moeda.format(Number(e.valor||0)),e.status,e.formaPagamento,dataBR(dataRecebimentoEntrada(e)),e.categoriaPlaca,e.observacao,
          <button type="button" style={styles.editar} onClick={()=>editar('entrada',e)}>Editar</button>
        ])}
      />}
      </div>
    </div>
  </Card></div>;
}
