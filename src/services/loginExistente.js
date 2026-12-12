// Presence is secondary: its failure must never turn a successful authentication into a login error.
export async function autenticarSemDependerDaPresenca(autenticar,registrar,avisar=console.warn){
 const credencial=await autenticar();
 Promise.resolve().then(()=>registrar(credencial)).catch(e=>avisar('Presença não registrada:',e?.code||e?.message||'erro'));
 return credencial;
}
export function mensagemErroLogin(erro){
 const codigo=erro?.code||'erro-desconhecido';
 const mensagens={
  'auth/invalid-credential':'O Firebase recusou o e-mail ou a senha. Precisamos conferir a forma de login já vinculada à sua conta.',
  'auth/wrong-password':'A senha foi recusada pelo Firebase.',
  'auth/user-not-found':'O Firebase não encontrou esse cadastro de autenticação.',
  'auth/user-disabled':'Esta conta está desativada no Firebase Authentication.',
  'auth/too-many-requests':'O Firebase bloqueou temporariamente novas tentativas. Aguarde antes de tentar de novo.',
  'auth/network-request-failed':'Não foi possível comunicar com o Firebase. Confira a conexão.',
  'auth/operation-not-allowed':'Esse método de login não está habilitado no Firebase.',
  'auth/invalid-api-key':'A configuração de autenticação do aplicativo foi recusada.',
  'auth/unauthorized-domain':'O domínio deste site ainda não está autorizado para Google no Firebase.'
 };
 return `${mensagens[codigo]||'Não foi possível concluir a autenticação.'} Código: ${codigo}`;
}
