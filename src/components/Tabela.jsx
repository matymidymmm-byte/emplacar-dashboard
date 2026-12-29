import { useEffect, useMemo, useState } from "react";

import styles from "../styles/styles.js";

export function filtrarLinhas(dados, filtros) {
  return dados.filter((linha) => linha.every((celula, index) => {
    const filtro = filtros[index] || "";
    if (!filtro || (typeof celula === "object" && celula !== null)) return true;
    return String(celula || "").toLowerCase().includes(filtro.toLowerCase());
  }));
}

export default function Tabela({ colunas, dados, aoFiltrar, alinhamentos = [], filtros: filtrosControlados, aoMudarFiltros }) {
  const [filtrosLocais, setFiltrosLocais] = useState({});
  const filtros = filtrosControlados ?? filtrosLocais;
  const setFiltros = aoMudarFiltros ?? setFiltrosLocais;

  function ehComponenteReact(celula) {
    return typeof celula === "object" && celula !== null;
  }

  const dadosFiltrados = useMemo(() => filtrarLinhas(dados, filtros), [dados, filtros]);

  useEffect(() => {
  if (!aoFiltrar) return;

  aoFiltrar((anterior) => {
    if (
      Array.isArray(anterior) &&
      anterior.length === dadosFiltrados.length &&
      anterior.every((linha, index) => {
        const novaLinha = dadosFiltrados[index];

        return (
          Array.isArray(linha) &&
          Array.isArray(novaLinha) &&
          linha.length === novaLinha.length &&
          linha.every((valor, i) => {
            if (
              typeof valor === "object" ||
              typeof novaLinha[i] === "object"
            ) {
              return true;
            }

            return valor === novaLinha[i];
          })
        );
      })
    ) {
      return anterior;
    }

    return dadosFiltrados;
  });
}, [dadosFiltrados, aoFiltrar]);

  return (
    <div style={styles.tabelaContainer}>
      <div
        style={{
          ...styles.tabelaBox,
          overflowX: "auto",
          overflowY: "hidden",
          maxWidth: "100%",
        }}
      >
        <table
          style={{
            ...styles.tabela,
            minWidth: 980,
          }}
        >
          <thead>
            <tr>
              {colunas.map((coluna, index) => (
                <th key={coluna} style={{ ...styles.th, ...(alinhamentos[index] ? { textAlign: alinhamentos[index] } : {}) }}>
                  {coluna}
                </th>
              ))}
            </tr>

            <tr>
              {colunas.map((coluna, index) => (
                <th key={`${coluna}-${index}`} style={styles.thFiltro}>
                  <input
                    style={{ ...styles.filtroInput, ...(alinhamentos[index] ? { textAlign: alinhamentos[index] } : {}) }}
                    placeholder="Filtrar"
                    value={filtros[index] || ""}
                    onChange={(e) =>
                      setFiltros({
                        ...filtros,
                        [index]: e.target.value,
                      })
                    }
                  />
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {dadosFiltrados.length === 0 ? (
              <tr>
                <td colSpan={colunas.length} style={styles.vazio}>
                  Nenhum dado encontrado.
                </td>
              </tr>
            ) : (
              dadosFiltrados.map((linha, index) => {
                const temObservacaoVisual = linha.some((celula) => {
                  if (!ehComponenteReact(celula)) return false;

                  const titulo = celula?.props?.title || "";
return String(titulo).toLowerCase().includes("observação");
                });

                return (
                  <tr
                    key={index}
                    style={{
                      boxShadow: temObservacaoVisual
                        ? "inset 3px 0 0 #facc15"
                        : "none",
                    }}
                  >
                    {linha.map((celula, i) => (
                      <td
                        key={i}
                        style={{
                          ...styles.td,
                          ...(alinhamentos[i] ? { textAlign: alinhamentos[i] } : {}),
                          maxWidth: i === linha.length - 1 ? 260 : 220,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          verticalAlign: "middle",
                        }}
                      >
                        {celula}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div style={styles.totalTabela}>
        <strong>Registros:</strong> {dadosFiltrados.length}
      </div>
    </div>
  );
}