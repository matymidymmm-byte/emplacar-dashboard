import {GoogleAuthProvider,EmailAuthProvider,reauthenticateWithCredential,linkWithPopup} from 'firebase/auth';
import {doc,runTransaction} from 'firebase/firestore';
export async function registrarUidGoogle(db,usuario){
 const email=usuario.email?.trim().toLowerCase();if(!email)throw Error('Conta sem e-mail.');
 return runTransaction(db,async tx=>{
  const global=doc(db,'acessos',email),g=await tx.get(global);
  if(!g.exists())throw Error('Esta conta não possui acesso cadastrado no Nexora.');
  const dados=g.data();
  if(dados.status!=='aprovado'||dados.bloqueado===true)throw Error('Esta conta não possui acesso aprovado.');
  if(dados.uid&&dados.uid!==usuario.uid)throw Error('O UID do cadastro é diferente. Solicite conferência da conta antes de vincular.');
  let local=null,l=null;
  if(dados.empresaId){local=doc(db,'empresas',dados.empresaId,'acessos',email);l=await tx.get(local);}
  if(l?.exists()){
   const d=l.data();
   if(d.status!=='aprovado'||d.bloqueado===true||(d.uid&&d.uid!==usuario.uid))throw Error('O vínculo da empresa não permite vincular esta conta.');
  }
  // Only identity metadata is filled; existing roles, status, company and data stay intact.
  if(!dados.uid)tx.update(global,{uid:usuario.uid});
  if(l?.exists()&&!l.data().uid)tx.update(local,{uid:usuario.uid});
 });
}
export async function vincularGoogleExistente(db,usuario,senha,abrirPopup=linkWithPopup){
 if(!usuario)throw Error('Entre novamente com sua conta atual.');
 if(usuario.providerData.some(p=>p.providerId==='google.com'))return {user:usuario,jaVinculado:true};
 if(!usuario.providerData.some(p=>p.providerId==='password'))throw Error('Entre com seu e-mail e senha para vincular Google.');
 if(!senha)throw Error('Informe sua senha atual no campo acima.');
 const uid=usuario.uid;
 await reauthenticateWithCredential(usuario,EmailAuthProvider.credential(usuario.email,senha));
 await registrarUidGoogle(db,usuario);
 const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account',login_hint:usuario.email});
 const resultado=await abrirPopup(usuario,provider);
 if(resultado.user.uid!==uid)throw Error('A identidade da conta mudou. Interrompa e solicite conferência.');
 await resultado.user.getIdToken(true);
 return resultado;
}
export function resolverAcessoExistente(global,local,usuario,provedor=''){
 if(!global)return null;
 const negar=mensagem=>({...global,status:'pendente',motivoAcesso:mensagem});
 if(global.uid&&global.uid!==usuario.uid)return negar('Esta conta Google está em outro cadastro. Entre com a senha habitual e solicite conferência; nenhuma conta será mesclada.');
 if(local?.uid&&local.uid!==usuario.uid)return negar('O vínculo da empresa pertence a outro UID. Solicite conferência.');
 // Legacy access documents were keyed by email and may never have stored a UID.
 // App loads this record by the authenticated email; a verified Google identity may
 // use an already approved legacy record without requiring password-first linking.
 // A UID that is present remains authoritative and cannot be replaced here.
 if(provedor==='google.com'&&!global.uid){
  const email=usuario.email?.trim().toLowerCase();
  if(usuario.emailVerified!==true||!email)return negar('O Google precisa confirmar o e-mail desta conta para usar o cadastro existente.');
  if((global.email&&global.email.trim().toLowerCase()!==email)||(local?.email&&local.email.trim().toLowerCase()!==email))return negar('O e-mail autenticado não corresponde ao cadastro existente.');
 }
 if(global.bloqueado===true||global.status!=='aprovado')return negar('Seu acesso está pendente, recusado ou bloqueado. Consulte o administrador.');
 if(local&&(local.bloqueado===true||local.status!=='aprovado'))return negar('Seu acesso à empresa está pendente, recusado ou bloqueado.');
 return {...global,...(local||{}),nivel:global.nivel==='superadmin'?'superadmin':(local?.nivel||global.nivel),empresaId:global.empresaId};
}
