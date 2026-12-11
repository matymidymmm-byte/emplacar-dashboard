import { doc, runTransaction, onSnapshot, setDoc, deleteField } from 'firebase/firestore';
const CAMPO = 'entradasPartesV1';
const parte = (ref, i) => doc(ref, 'entradasPartes', String(i));
export function dividirEntradas(lista) {
  const partes = []; let atual = [], tamanho = 0;
  for (const item of lista) {
    const bytes = new TextEncoder().encode(JSON.stringify(item)).length + 128;
    if (bytes > 180000) throw Error('Entrada individual muito grande');
    if (tamanho + bytes > 180000) { partes.push(atual); atual = []; tamanho = 0; }
    atual.push(item); tamanho += bytes;
  }
  if (atual.length) partes.push(atual);
  if (partes.length > 200) throw Error('Limite de partes da correção emergencial');
  return partes;
}
export async function salvarSistema(ref, dados, opcoes) {
  if (!Object.hasOwn(dados, 'entradas')) return setDoc(ref, dados, opcoes);
  const { entradas, ...resto } = dados;
  const partes = dividirEntradas(entradas);
  return runTransaction(ref.firestore, async tx => {
    const snap = await tx.get(ref);
    const anterior = snap.data()?.[CAMPO] || 0;
    for (let i = 0; i < partes.length; i++) tx.set(parte(ref,i), { registros: partes[i] });
    for (let i = partes.length; i < anterior; i++) tx.delete(parte(ref,i));
    tx.set(ref, {...resto, [CAMPO]: partes.length, entradas: deleteField()}, {merge:true});
  });
}
export function observarSistema(ref, callback, erro = console.error) {
  let versao = 0, ativo = true;
  const cancelar = onSnapshot(ref, async snap => {
    const v = ++versao;
    try {
      if (!snap.exists() || !Object.hasOwn(snap.data(), CAMPO)) { if(ativo) await callback(snap); return; }
      // Uma transação de leitura mantém manifesto e partes na mesma versão.
      const dados = await runTransaction(ref.firestore, async tx => {
        const raiz = (await tx.get(ref)).data();
        const n = raiz[CAMPO];
        if (!Number.isInteger(n) || n < 0 || n > 200) throw Error('Manifesto inválido');
        const partes = await Promise.all(Array.from({length:n}, (_,i)=>tx.get(parte(ref,i))));
        if (partes.some(p=>!p.exists() || !Array.isArray(p.data().registros))) throw Error('Parte de entradas ausente');
        return {...raiz, entradas: partes.flatMap(p=>p.data().registros)};
      });
      if (ativo && v === versao) await callback({exists:()=>true,data:()=>dados});
    } catch(e) { if(ativo) erro(e); }
  }, erro);
  return ()=>{ativo=false; cancelar();};
}
