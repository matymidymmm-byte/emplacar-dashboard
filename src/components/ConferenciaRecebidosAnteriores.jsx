import { useMemo, useState } from 'react';
import { camposRecebidos, lerRecebidosExcel, compararRecebidosExcel } from './conferenciaRecebidos.js';
import styles from '../styles/styles.js';

const dataBR=v=>v?String(v).split('-').reverse().join('/'):'(vazio)';
export default function ConferenciaRecebidosAnteriores({recebidos,dataRecebimentoEntrada,moeda,inicioMes,fimMes}) {
 const [aberto,setAberto]=useState(false),[texto,setTexto]=useState(''),[tabela,setTabela]=useState(null),[erro,setErro]=useState('');
 const resultado=useMemo(()=>tabela?compararRecebidosExcel(tabela,recebidos,dataRecebimentoEntrada):null,[tabela,recebidos,dataRecebimentoEntrada]);
 const pendencias=resultado?.itens.filter(i=>i.tipo!=='igual')||[];
 const formatar=(k,v)=>k==='valor'?moeda.format(Number(v||0)):['data','diaPago'].includes(k)?dataBR(v):String(v??'')||'(vazio)';
 return <div className="nx-conferencia-antigos">
  <button type="button" style={styles.botao} aria-expanded={aberto} aria-controls="conferencia-recebidos-antigos" onClick={()=>setAberto(v=>!v)}>{aberto?'Ocultar conferência':'Conferir entradas antigas com o Excel'}</button>
  <div id="conferencia-recebidos-antigos" hidden={!aberto}>
   <p>Copie do Excel os serviços de períodos anteriores recebidos entre {dataBR(inicioMes)} e {dataBR(fimMes)}, incluindo o cabeçalho. A conferência compara os dados sem criar ou alterar lançamentos.</p>
   <label style={styles.label}>Tabela do Excel
    <textarea style={{...styles.textarea,width:'100%',boxSizing:'border-box',minHeight:150}} value={texto} onChange={e=>{setTexto(e.target.value);setTabela(null);setErro('');}} placeholder={'DATA\tCLIENTE\tSERVIÇO\tPLACA\tVALOR\tSTATUS\tPAGO VIA\tPAGO DIA'} />
   </label>
   <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'10px 0'}}>
    <button type="button" style={styles.botao} disabled={!texto.trim()} onClick={()=>{try{setTabela(lerRecebidosExcel(texto));setErro('');}catch(e){setTabela(null);setErro(e.message);}}}>Conferir lista colada</button>
    <button type="button" style={styles.botaoCinza} onClick={()=>{setTexto('');setTabela(null);setErro('');}}>Limpar conferência</button>
   </div>
   {erro&&<p role="alert" style={{color:'#dc2626'}}>{erro}</p>}
   {resultado&&<div aria-live="polite">
    <div style={styles.resumoFiltro}>
     <span><strong>Excel:</strong> {resultado.quantidadeExcel} registros · {moeda.format(resultado.totalExcel)}</span>
     <span><strong>Nexora:</strong> {resultado.quantidadeNexora} registros · {moeda.format(resultado.totalNexora)}</span>
     <span><strong>Diferença (Excel − Nexora):</strong> {moeda.format(Math.round((resultado.totalExcel-resultado.totalNexora)*100)/100)}</span>
     <span><strong>Iguais:</strong> {resultado.iguais} · <strong>Divergentes:</strong> {resultado.itens.filter(i=>i.tipo==='divergente').length} · <strong>Só no Excel:</strong> {resultado.itens.filter(i=>i.tipo==='soExcel').length} · <strong>Só no Nexora:</strong> {resultado.itens.filter(i=>i.tipo==='soNexora').length}</span>
    </div>
    <p style={{fontSize:12}}>Comparadas {tabela.colunas.length} colunas: {tabela.colunas.map(k=>camposRecebidos[k]).join(', ')}. Identificações repetidas sem correspondência única ficam separadas para revisão.</p>
    {pendencias.length===0?<p style={{color:'#15803d',fontWeight:700}}>As duas listas conferem nas colunas presentes no Excel.</p>:pendencias.map((item,i)=>{
     const e=item.excel,n=item.nexora,r=e||n;
     const fora=e&&(!e.data||e.data>=inicioMes||!e.diaPago||e.diaPago<inicioMes||e.diaPago>fimMes);
     return <section key={i} style={{margin:'12px 0',padding:12,border:'1px solid #ca8a04',borderRadius:10}}>
      <strong>{item.tipo==='divergente'?'Campos divergentes':item.tipo==='soExcel'?'Sem correspondência no Nexora':'Sem correspondência no Excel'} · {r.placa||r.processo||r.cliente||'Sem identificação'}</strong>
      <p style={{fontSize:13}}>{r.cliente||'Cliente não informado'} · Serviço: {dataBR(r.data)} · Recebido: {dataBR(r.diaPago)} · {moeda.format(Number(r.valor||0))}{e?` · Linha ${e.linhaExcel} colada`:''}</p>
      {fora&&<p style={{fontWeight:600}}>Esta linha do Excel não atende ao recorte: serviço anterior ao período e recebimento dentro dele.</p>}
      <div style={{overflowX:'auto'}}><table className="nx-antigos-comparacao">
       <thead><tr><th>Campo</th><th>Excel</th><th>Nexora</th></tr></thead>
       <tbody>{(item.diferencas.length?item.diferencas:tabela.colunas.map(k=>({campo:k,excel:e?.[k],nexora:n?.[k]}))).map(d=><tr key={d.campo}><th>{camposRecebidos[d.campo]}</th><td>{e?formatar(d.campo,d.excel):'Não localizado'}</td><td>{n?formatar(d.campo,d.nexora):'Não localizado'}</td></tr>)}</tbody>
      </table></div>
     </section>;
    })}
   </div>}
  </div>
 </div>;
}
