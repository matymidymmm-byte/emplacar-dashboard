import {useState,useEffect,useRef} from 'react';
import * as XLSX from 'xlsx';
import Card from './Card.jsx';
import './ContasRecorrentes.css';
import styles from '../styles/styles.js';
const mesAtual=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit'}).format(new Date());
const normalizar=n=>String(n??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
const lancada=(r,contas,mes)=>contas.some(c=>c.recorrenciaId===r.id&&c.competencia===mes);
export default function ContasRecorrentes({recorrencias=[],atualizarRecorrencias,contas=[]}) {
 const [gerenciar,setGerenciar]=useState(false),[nome,setNome]=useState(''),[id,setId]=useState(null),[ocupado,setOcupado]=useState(false),[previa,setPrevia]=useState([]),[erro,setErro]=useState(''),[texto,setTexto]=useState('');
 const [pendentes,setPendentes]=useState({});
 const bloqueios=useRef(new Set());
 const mes=mesAtual(), ativas=recorrencias.filter(r=>r.ativa!==false), total=ativas.filter(r=>lancada(r,contas,mes)).length;
 useEffect(()=>{setPendentes(old=>{const next={...old};let mudou=false;for(const r of recorrencias){if(next[r.id]&&lancada(r,contas,mes)){delete next[r.id];mudou=true;}}return mudou?next:old;});},[contas,recorrencias,mes]);
 async function marcar(r){if(bloqueios.current.has(r.id)||pendentes[r.id]||lancada(r,contas,mes))return;bloqueios.current.add(r.id);setErro('');setPendentes(old=>({...old,[r.id]:true}));let ok=false;try{ok=await atualizarRecorrencias('lancar',r);}catch(e){console.error(e);}finally{bloqueios.current.delete(r.id);if(!ok){setPendentes(old=>{const next={...old};delete next[r.id];return next;});setErro('Não foi possível lançar a conta. Tente novamente.');}}}

 async function executar(acao,item){setOcupado(true);setErro('');try{const ok=await atualizarRecorrencias(acao,item);if(!ok)setErro('Não foi possível salvar.');return ok;}finally{setOcupado(false);}}
 async function lerExcel(e){const arquivo=e.target.files?.[0];e.target.value='';if(!arquivo)return;setErro('');setPrevia([]);try{const wb=XLSX.read(await arquivo.arrayBuffer());const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''});const h=rows.findIndex(row=>row.some(v=>['CONTA','NOME','CONTA A PAGAR'].includes(normalizar(v))));if(h<0)throw Error('Coluna CONTA não encontrada.');const col=rows[h].findIndex(v=>['CONTA','NOME','CONTA A PAGAR'].includes(normalizar(v)));const vistos=new Set(recorrencias.map(r=>normalizar(r.nome)));const lista=[];for(const row of rows.slice(h+1)){const n=String(row[col]??'').trim();if(!n||vistos.has(normalizar(n)))continue;vistos.add(normalizar(n));lista.push({id:crypto.randomUUID(),nome:n,ativa:true,dashboard:true});}setPrevia(lista);if(!lista.length)setErro('Nenhuma conta nova encontrada.');}catch(e){setErro(e.message);}}
 function conferirColagem(){
  setErro('');setPrevia([]);
  const rows=texto.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/).filter(l=>l.trim()).map(l=>{
   const t=l.trim();
   if(t.startsWith('|')&&t.endsWith('|'))return t.slice(1,-1).split('|').map(v=>v.trim());
   return l.split('\t');
  }).filter(row=>!row.every(v=>!v.trim()||/^:?-{3,}:?$/.test(v.trim())));
  const headers=['CONTA','NOME','CONTA A PAGAR','NOME DA CONTA'];
  const h=rows.findIndex(row=>row.some(v=>headers.includes(normalizar(v))));
  const col=h<0?0:rows[h].findIndex(v=>headers.includes(normalizar(v)));
  const vistos=new Set(recorrencias.map(r=>normalizar(String(r.nome??'').trim().replace(/^\|\s*|\s*\|$/g,''))));const lista=[];
  for(const row of rows.slice(h+1)){
   const n=String(row[col]??'').trim();const chave=normalizar(n);
   if(!n||headers.includes(chave)||chave==='CONTAS RECORRENTES'||vistos.has(chave))continue;
   vistos.add(chave);lista.push({id:crypto.randomUUID(),nome:n,ativa:true,dashboard:true});
  }
  setPrevia(lista);if(!lista.length)setErro('Nenhuma conta nova encontrada.');
 }
 function modelo(){const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['CONTA'],['Exemplo']]),'Contas');XLSX.writeFile(wb,'Modelo-contas-recorrentes.xlsx');}
 async function salvar(e){e.preventDefault();const n=nome.trim();if(!n)return;if(recorrencias.some(r=>r.id!==id&&normalizar(r.nome)===normalizar(n))){setErro('Nome já cadastrado.');return;}const anterior=recorrencias.find(r=>r.id===id);if(await executar('salvar',{...anterior,id:id||crypto.randomUUID(),nome:n,ativa:anterior?.ativa??true,dashboard:anterior?.dashboard??true})){setNome('');setId(null);}}
 return <section className="cr-panel"><header className="cr-header"><strong>Contas recorrentes</strong><button type="button" className="cr-more" aria-label="Gerenciar checklist" aria-expanded={gerenciar} onClick={()=>setGerenciar(v=>!v)}>⋮</button></header><p className="cr-summary">{mes.split('-').reverse().join('/')} · {total}/{ativas.length} lançadas</p><progress className="cr-progress" max={ativas.length||1} value={total}/>{ativas.map(r=>{const feito=lancada(r,contas,mes), salvando=!!pendentes[r.id]&&!feito;return <div key={r.id} className={`cr-item ${feito||salvando?'cr-done':''}`}><input type="checkbox" checked={feito||salvando} disabled={feito||salvando||ocupado} onChange={()=>marcar(r)}/><span>{r.nome}</span><small style={{marginLeft:'auto'}}>{feito?'Lançada':salvando?'Salvando…':'A lançar'}</small></div>})}{erro&&<p role="alert">{erro}</p>}{gerenciar&&<div className="cr-manage"><h4>Gerenciar checklist</h4><form onSubmit={salvar}><input required placeholder="Nome da conta" value={nome} onChange={e=>setNome(e.target.value)}/><button className="cr-primary" disabled={ocupado}>{id?'Salvar nome':'Adicionar'}</button><button type="button" onClick={()=>{setId(null);setNome('');}}>Limpar</button></form><button className="cr-primary" onClick={modelo}>Baixar modelo</button><div className="cr-paste"><strong>Colar do Excel</strong><small>Copie a coluna de nomes ou a tabela com cabeçalho CONTA e cole abaixo.</small><textarea rows={6} value={texto} onChange={e=>{setTexto(e.target.value);setPrevia([]);setErro('');}} placeholder={'Aluguel\nCopel\nSAAE'} /><button type="button" className="cr-primary" disabled={ocupado||!texto.trim()} onClick={conferirColagem}>Conferir importação</button></div><label className="cr-upload">Importar arquivo Excel <input type="file" accept=".xlsx,.xls,.csv" onChange={lerExcel}/></label>{previa.length>0&&<div><p>{previa.length} novas contas:</p>{previa.map(r=><div key={r.id}>{r.nome}</div>)}<button disabled={ocupado} onClick={async()=>{if(await executar('importar',previa)){setPrevia([]);setTexto('');}}}>Confirmar importação</button><button onClick={()=>setPrevia([])}>Cancelar</button></div>}{recorrencias.map(r=><div key={r.id} style={{padding:'8px 0',display:'flex',gap:6,flexWrap:'wrap'}}><strong>{r.nome}</strong><button disabled={ocupado} onClick={()=>{setNome(r.nome);setId(r.id);}}>Editar</button><button disabled={ocupado} onClick={()=>executar('salvar',{...r,ativa:r.ativa===false})}>{r.ativa===false?'Ativar':'Desativar'}</button><button disabled={ocupado} onClick={()=>executar('salvar',{...r,dashboard:!r.dashboard})}>{r.dashboard?'Ocultar da inicial':'Mostrar na inicial'}</button><button disabled={ocupado} onClick={()=>{if(confirm('Excluir do checklist? Os lançamentos serão preservados.'))executar('excluir',r);}}>Excluir</button></div>)}</div>}<small className="cr-hint">Marcar lança uma conta pendente. Informe valor e vencimento antes de pagar.</small></section>;
}
export function ResumoRecorrentes({recorrencias=[],contas=[],setAba}){const mes=mesAtual(),lista=recorrencias.filter(r=>r.dashboard&&r.ativa!==false);if(!lista.length)return null;return <Card titulo="Checklist de contas recorrentes"><p>{lista.filter(r=>lancada(r,contas,mes)).length}/{lista.length} lançadas</p>{lista.map(r=><div key={r.id} style={{color:lancada(r,contas,mes)?'#22c55e':undefined}}>{lancada(r,contas,mes)?'✓':'○'} {r.nome}</div>)}<button style={styles.botao} onClick={()=>setAba('Contas a Pagar')}>Abrir checklist</button></Card>;}
