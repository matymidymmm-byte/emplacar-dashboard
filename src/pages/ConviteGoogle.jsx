import { useState } from "react";
import { collection, doc, getDocs, query, where, runTransaction } from "firebase/firestore";
import { auth, db } from "../services/firebase";

export default function ConviteGoogle({ usuario }) {
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState("");
  async function solicitar(e) {
    e.preventDefault(); setOcupado(true); setMensagem("");
    try {
      if (!usuario.emailVerified || auth.currentUser?.uid !== usuario.uid) throw new Error("Conta não verificada.");
      const convite = codigo.trim().toUpperCase().replace(/\s+/g, "");
      const resultado = await getDocs(query(collection(db, "empresas"), where("codigoConvite", "==", convite)));
      if (resultado.size !== 1) throw new Error("Código inválido. Consulte o administrador.");
      const empresa = resultado.docs[0];
      const email = usuario.email.toLowerCase().trim();
      const global = doc(db, "acessos", email);
      const local = doc(db, "empresas", empresa.id, "acessos", email);
      await runTransaction(db, async tx => {
        const g = await tx.get(global); const l = await tx.get(local);
        if (g.exists() || l.exists()) throw new Error("Já existe um acesso para esta conta.");
        const dados = { email, uid: usuario.uid, empresaId: empresa.id, nomeEmpresa: empresa.data().nome || "", nivel: "socio", status: "pendente", bloqueado: false, criadoEm: new Date().toISOString(), aprovadoEm: "", aprovadoPor: "", codigoConvite: convite };
        tx.set(global, dados); tx.set(local, dados);
      });
      setMensagem("Solicitação enviada. Aguarde aprovação.");
    } catch (erro) { setMensagem(erro.message); } finally { setOcupado(false); }
  }
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",background:"#171717",color:"#fff"}}><form onSubmit={solicitar} style={{display:"grid",gap:16,padding:24,border:"1px solid #444",borderRadius:16,width:"min(360px,90vw)",background:"#252525"}}><h2>Solicitar acesso</h2><p>{usuario.email}</p><input required placeholder="Código de convite" value={codigo} onChange={e=>setCodigo(e.target.value)} style={{padding:12}}/><button disabled={ocupado} type="submit">{ocupado?"Aguarde...":"Solicitar acesso"}</button><p role="status">{mensagem}</p><button type="button" onClick={()=>auth.signOut()}>Sair</button></form></main>;
}
