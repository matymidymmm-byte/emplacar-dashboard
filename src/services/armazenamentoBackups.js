import { doc, collection, getDocFromServer, getDocsFromServer, writeBatch, setDoc, runTransaction, deleteDoc } from 'firebase/firestore';

// Partes imutáveis; o manifesto só é publicado após todas as gravações.
export async function salvarBackup(ref, dados) {
  const texto = JSON.stringify(dados);
  const caracteres = Array.from(texto);
  const partes = [];
  for (let i = 0; i < caracteres.length; i += 100000) partes.push(caracteres.slice(i, i + 100000).join(''));
  const geracao = doc(collection(ref, 'geracoes')).id;
  const caminho = doc(ref, 'geracoes', geracao);
  for (let i = 0; i < partes.length; i += 100) {
    const batch = writeBatch(ref.firestore);
    partes.slice(i, i + 100).forEach((texto, j) => batch.set(doc(caminho, 'partes', String(i+j)), { texto }));
    await batch.commit();
  }
  await setDoc(ref, { formatoBackup: 2, geracao, totalPartes: partes.length, criadoEm: dados.criadoEm, tipo: dados.tipo || 'automatico', totais: { entradas: dados.entradas.length, saidas: dados.saidas.length, contas: dados.contas.length } });
}

export async function lerBackup(ref) {
  const snap = await getDocFromServer(ref);
  if (!snap.exists()) throw Error('Backup não encontrado');
  const dados = snap.data();
  if (dados.formatoBackup !== 2) return dados;
  const n = dados.totalPartes;
  if (!Number.isInteger(n) || n < 1 || typeof dados.geracao !== 'string') throw Error('Manifesto inválido');
  const partes = await getDocsFromServer(collection(ref, 'geracoes', dados.geracao, 'partes'));
  const mapa = new Map(partes.docs.map(p => [p.id, p.data().texto]));
  const lista = Array.from({length:n}, (_,i)=>mapa.get(String(i)));
  if (lista.some(p=>typeof p !== 'string') || mapa.size !== n) throw Error('Backup incompleto');
  const resultado = JSON.parse(lista.join(''));
  for (const campo of ['entradas','saidas','contas']) {
    if (!Array.isArray(resultado[campo]) || resultado[campo].length !== dados.totais[campo]) throw Error('Backup inconsistente');
  }
  return resultado;
}

// Retenção: apenas backups automáticos com mais de sete dias.
export async function limparBackupsAntigos(refNovo) {
  await lerBackup(refNovo); // valida a cópia nova no servidor antes de excluir
  const limite = Date.now() - 7 * 86400000;
  const lista = await getDocsFromServer(refNovo.parent);
  let removidos = 0;
  for (const item of lista.docs) {
    if (item.id === refNovo.id || !/^\d{4}-\d{2}-\d{2}$/.test(item.id)) continue;
    const elegivel = d => d && (!d.tipo || d.tipo === 'automatico') && Number.isFinite(Date.parse(d.criadoEm)) && Date.parse(d.criadoEm) < limite;
    if (!elegivel(item.data())) continue;
    const antigo = await runTransaction(item.ref.firestore, async tx => {
      const atual = await tx.get(item.ref);
      if (!atual.exists() || !elegivel(atual.data())) return null;
      const dados = atual.data();
      tx.delete(item.ref);
      return dados;
    });
    if (!antigo) continue;
    // Firestore não exclui subcoleções junto com o manifesto.
    if (antigo.formatoBackup === 2 && typeof antigo.geracao === 'string') {
      const geracao = doc(item.ref, 'geracoes', antigo.geracao);
      const partes = await getDocsFromServer(collection(geracao, 'partes'));
      for (let i = 0; i < partes.docs.length; i += 100) {
        const batch = writeBatch(item.ref.firestore);
        partes.docs.slice(i, i + 100).forEach(p => batch.delete(p.ref));
        await batch.commit();
      }
      await deleteDoc(geracao);
    }
    removidos++;
  }
  return removidos;
}
