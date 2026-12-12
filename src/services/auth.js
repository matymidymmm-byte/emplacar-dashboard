import {vincularGoogleExistente} from './googleExistente.js';
import {autenticarSemDependerDaPresenca} from './loginExistente.js';
import {auth,db} from './firebase';
import {signInWithEmailAndPassword,signOut} from 'firebase/auth';
import {doc,setDoc} from 'firebase/firestore';
export async function login(email,senha){
 return autenticarSemDependerDaPresenca(
  ()=>signInWithEmailAndPassword(auth,email.trim().toLowerCase(),senha),
  credencial=>setDoc(doc(db,'usuariosOnline',credencial.user.uid),{email:credencial.user.email,ultimoLogin:new Date().toISOString(),online:true},{merge:true})
 );
}
export async function logout(){
 const usuario=auth.currentUser;
 if(usuario)setDoc(doc(db,'usuariosOnline',usuario.uid),{online:false,ultimoLogout:new Date().toISOString()},{merge:true}).catch(e=>console.warn('Presença não atualizada:',e.code));
 return signOut(auth);
}
export async function vincularGoogle(senha){return vincularGoogleExistente(db,auth.currentUser,senha);}
