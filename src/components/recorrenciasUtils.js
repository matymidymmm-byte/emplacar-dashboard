export const normalizarConta = n => String(n ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const grupos = [ ['saae','sae','agua'], ['copel','luz','energia'], ['claro','telefonia'], ['exatus','contabilidade'], ['techcenter','informatica'], ['opcao telecom'], ['fgts'], ['darf inss','inss'], ['simples nacional'], ['serpro'] ];
const contem = (nome, termo) => (` ${nome} `).includes(` ${termo} `);
export function contaReconhecida(r, c, mes) {
 const competencia = c.competencia || String(c.vencimento || '').slice(0,7);
 if (competencia !== mes) return false;
 if (c.recorrenciaId) return c.recorrenciaId === r.id;
 const nome = normalizarConta(c.conta), regra = normalizarConta(r.nome);
 if (!nome || !regra) return false;
 if (nome === regra) return true;
 const aliases = String(r.apelidos || '').split(/[;,\n]/).map(normalizarConta).filter(Boolean);
 if (aliases.some(a => contem(nome,a))) return true;
 return grupos.some(g => g.some(a => contem(regra,a)) && g.some(a => contem(nome,a)));
}
export const contaLancada = (r, contas, mes) => contas.some(c => contaReconhecida(r,c,mes));
export const checklistMarcado = (r, contas, mes) => contaLancada(r,contas,mes) || !!r.marcacoesManuais?.[mes];
