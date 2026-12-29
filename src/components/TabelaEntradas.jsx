import React, { useMemo, useState, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import styles from "../styles/styles.js";

export default function TabelaEntradas({
  entradas,
  mostrarFerramentas = true,
  escopoExportacao = "periodo",
  setEntradas,
  moeda,
  editar,
  remover,
  formasPagamento = [],
  registrarAlteracao, editando,
}) {
  const [detalhesAbertos, setDetalhesAbertos] = useState({});
  useEffect(() => {
    const fecharFora = (event) => {
      if (!event.target.closest?.('[data-nx-entrada-detalhes], [data-nx-entrada-toggle]')) setDetalhesAbertos({});
    };
    const fecharEscape = (event) => { if (event.key === 'Escape') setDetalhesAbertos({}); };
    document.addEventListener('pointerdown', fecharFora);
    document.addEventListener('keydown', fecharEscape);
    return () => { document.removeEventListener('pointerdown', fecharFora); document.removeEventListener('keydown', fecharEscape); };
  }, []);
  const [copiados, setCopiados] = useState({});
  const [selecionados, setSelecionados] = useState([]);
  const [filtros, setFiltros] = useState({});
  const [diaPagoMassa, setDiaPagoMassa] = useState("");
  const [formaPagamentoMassa, setFormaPagamentoMassa] = useState("Pix");

  const colunas = [
    "✓",
    "Data",
    "Cliente",
    "Serviço",
    "Placa",
    "Pagamento",
    "Valor",
    "Status",
    "Pago dia",
    "Ações",
  ];

  function formatarData(data) {
    if (!data) return "-";

    if (String(data).includes("-")) {
      const [ano, mes, dia] = String(data).split("-");
      return `${dia}/${mes}/${ano}`;
    }

    return data;
  }

  function texto(valor) {
    return String(valor || "").toLowerCase().trim();
  }

  function temObservacao(item) {
    return String(item?.observacao || "").trim().length > 0;
  }

  function mudarFiltro(campo, valor) {
    setFiltros((old) => ({
      ...old,
      [campo]: valor,
    }));
  }

  const entradasFiltradas = useMemo(() => {
    return entradas.filter((x) => {
      return (
        texto(formatarData(x.data)).includes(texto(filtros.data)) &&
        texto(x.cliente).includes(texto(filtros.cliente)) &&
        texto(x.produto || x.servico).includes(texto(filtros.produto)) &&
        texto(x.placa).includes(texto(filtros.placa)) &&
        texto(x.formaPagamento).includes(texto(filtros.formaPagamento)) &&
        texto(moeda.format(Number(x.valor || 0))).includes(texto(filtros.valor)) &&
        texto(x.status).includes(texto(filtros.status)) &&
        texto(formatarData(x.diaPago)).includes(texto(filtros.diaPago))
      );
    });
  }, [entradas, filtros, moeda]);

  const ultimaPlacaEditada = useRef("");
  useEffect(() => {
    const placa = texto(filtros.placa);
    if (!placa) { ultimaPlacaEditada.current = ""; return; }
    if (!/^[a-z]{3}[0-9][a-z0-9][0-9]{2}$/.test(placa) || entradasFiltradas.length !== 1 || texto(entradasFiltradas[0].placa) !== placa || ultimaPlacaEditada.current === placa || editando?.tipo === "entrada") return;
    ultimaPlacaEditada.current = placa;
    editar("entrada", entradasFiltradas[0]);
  }, [filtros.placa, entradasFiltradas, editar, editando]);

  const totalFiltrado = entradasFiltradas.reduce(
    (soma, item) => soma + Number(item.valor || 0),
    0
  );

  const mediaFiltrada =
    entradasFiltradas.length > 0 ? totalFiltrado / entradasFiltradas.length : 0;

  function alternarSelecionado(id) {
    setSelecionados((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id]
    );
  }

  function selecionarTodosFiltrados() {
    setSelecionados(entradasFiltradas.map((x) => x.id));
  }

  function selecionarPendentesFiltrados() {
    setSelecionados(
      entradasFiltradas
        .filter(
          (x) =>
            x.status !== "Pago" ||
            x.formaPagamento === "Nota / Faturado" ||
            !x.diaPago
        )
        .map((x) => x.id)
    );
  }

  function limparSelecao() {
    setSelecionados([]);
  }
  function excluirSelecionados() {
  if (selecionados.length === 0) {
    alert("Selecione pelo menos uma entrada.");
    return;
  }

  const confirmar = window.confirm(
    `Deseja excluir ${selecionados.length} entrada(s)?`
  );

  if (!confirmar) return;

  selecionados.forEach((id) => {
    remover("entrada", id);
  });

  setSelecionados([]);
}

  const temFiltrosExportacao=Object.values(filtros).some(v=>String(v??'').trim()!=='');
  const tituloExportacao=temFiltrosExportacao?'Exportar entradas filtradas':escopoExportacao==='todos'?'Exportar todas as entradas':'Exportar entradas do período';
  function exportarEntradasFiltradas() {
    if (entradasFiltradas.length === 0) {
      alert("Nenhuma entrada filtrada para exportar.");
      return;
    }

    const dadosExportar = entradasFiltradas.map((item) => ({
      DATA: formatarData(item.data),
      TIPO: item.tipo || "",
      CLIENTE: item.cliente || "",
      "SERVIÇO": item.produto || item.servico || "",
      PLACA: item.placa || "",
      RENAVAN: item.renavan || "",
      PROCESSO: item.processo || "",
      "PROPRIETÁRIO": item.proprietario || "",
      CPF: item.cpf || "",
      CHASSI: item.chassi || "",
      VALOR: Number(item.valor || 0),
      STATUS: item.status || "",
      "PAGO VIA": item.formaPagamento || "",
      "PAGO DIA": item.diaPago ? formatarData(item.diaPago) : "",
      CATEGORIA: item.categoriaPlaca || "",
      OBSERVAÇÃO: item.observacao || "",
    }));

    const planilha = XLSX.utils.json_to_sheet(dadosExportar);
    const arquivo = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(arquivo, planilha, "Entradas");
    XLSX.writeFile(arquivo, temFiltrosExportacao?"entradas-filtradas.xlsx":escopoExportacao==="todos"?"entradas-todas.xlsx":"entradas-periodo.xlsx");
  }

  function baixarSelecionados(filtrados = false) {
    const ids = filtrados ? entradasFiltradas.map(x=>x.id) : selecionados;
    const alvos = entradas.filter(x=>ids.includes(x.id) && x.status !== "Pago" && !x.relacaoPagaId && !x.recebimentoCartaoConfirmado && !x.saidaTaxaCartaoId);
    if (!alvos.length) return alert("Nenhuma entrada pendente elegível.");
    if (!diaPagoMassa || !formaPagamentoMassa || formaPagamentoMassa === "Nota / Faturado") return alert("Informe o dia pago e uma forma de pagamento válida.");
    if (!window.confirm(`Marcar ${alvos.length} entrada(s) como pagas? Registros já pagos ou vinculados serão preservados.`)) return;
    const mapa = new Map(alvos.map(x=>[x.id,{...x,status:"Pago",formaPagamento:formaPagamentoMassa,diaPago:diaPagoMassa,...(Object.prototype.hasOwnProperty.call(x,"dataPagamento")?{dataPagamento:diaPagoMassa}:{})}]));
    setEntradas(old=>old.map(x=>mapa.get(x.id)||x));
    alvos.forEach(x=>registrarAlteracao?.({tipo:"Alteração",modulo:"Entradas",descricao:"Baixa em lote",itemId:x.id,valorAntigo:x,valorNovo:mapa.get(x.id)}));
    setSelecionados([]);
  }

  function copiarTexto(textoCopiar, chave) {
    navigator.clipboard.writeText(textoCopiar || "");

    setCopiados((old) => ({
      ...old,
      [chave]: true,
    }));

    setTimeout(() => {
      setCopiados((old) => ({
        ...old,
        [chave]: false,
      }));
    }, 1500);
  }

  function copiarTudo(item) {
    copiarTexto(
      `PLACA: ${item.placa || ""}
RENAVAN: ${item.renavan || ""}
PROCESSO: ${item.processo || ""}
CLIENTE: ${item.cliente || ""}
PROPRIETÁRIO: ${item.proprietario || ""}
CPF: ${item.cpf || ""}
CHASSI: ${item.chassi || ""}
CATEGORIA: ${item.categoriaPlaca || ""}
CELULAR: ${item.celular || ""}
OBSERVAÇÃO: ${item.observacao || ""}`,
      `tudo-${item.id}`
    );
  }

  function BotaoCopiar({ item, campo, label }) {
    const chave = `${campo}-${item.id}`;

    return (
      <button
        type="button"
        className="nx-detail-copy"
        data-copied={!!copiados[chave]}
        title={copiados[chave] ? 'Copiado' : `Copiar ${label}`}
        aria-label={copiados[chave] ? 'Copiado' : `Copiar ${label}`}
        onClick={() => copiarTexto(item[campo], chave)}
      >
        {copiados[chave] ? '✓' : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>}
      </button>
    );
  }

  function BotaoDetalhes({ item }) {
    const possuiObservacao = temObservacao(item);

    return (
      <button
        title={
          possuiObservacao
            ? `Tem observação: ${item.observacao}`
            : "Ver detalhes"
        }
        type="button"
        className="nx-detail-toggle"
        data-nx-entrada-toggle
        aria-label="Detalhes do registro"
        aria-expanded={!!detalhesAbertos[item.id]}
        onClick={() => setDetalhesAbertos(old => old[item.id] ? {} : { [item.id]: true })}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>
        {possuiObservacao && <span className="nx-detail-note"/>}
      </button>
    );
  }

  const grupos = entradasFiltradas.reduce((acc, entrada) => {
    const data = entrada.data || "Sem data";

    if (!acc[data]) acc[data] = [];

    acc[data].push(entrada);

    return acc;
  }, {});

  const datasOrdenadas = Object.keys(grupos).sort((a, b) => b.localeCompare(a));

  function totalDoDia(lista) {
    return lista.reduce((soma, item) => soma + Number(item.valor || 0), 0);
  }

  return (
    <div style={styles.tabelaContainer}>
      <div style={styles.resumoFiltro}>
        <span>
          <strong>Filtrados:</strong> {entradasFiltradas.length}
        </span>

        <span>
          <strong>Total:</strong> {moeda.format(totalFiltrado)}
        </span>

        <span>
          <strong>Média:</strong> {moeda.format(mediaFiltrada)}
        </span>

        <span>
          <strong>Selecionados:</strong> {selecionados.length}
        </span>
      </div>

      <div hidden={!mostrarFerramentas}>
      <div
        style={{
          background: "#0f172a",
          border: "1px solid #334155",
          borderRadius: 14,
          padding: 12,
          marginBottom: 12,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
          gap: 10,
          alignItems: "end",
        }}
      >
        <button style={styles.botaoCinza} onClick={selecionarTodosFiltrados}>
          Selecionar filtrados
        </button>

        <button style={styles.botaoCinza} onClick={selecionarPendentesFiltrados}>
          Selecionar pendentes
        </button>

        <button style={styles.botaoCinza} onClick={limparSelecao}>
          Limpar seleção
        </button>
        <button
  style={{
    ...styles.botaoCinza,
    border:
      selecionados.length > 0
        ? "1px solid rgba(239,68,68,0.45)"
        : "1px solid transparent",
    color:
      selecionados.length > 0
        ? "#fca5a5"
        : undefined,
  }}
  onClick={excluirSelecionados}
>
  Excluir selecionados ({selecionados.length})
</button>

        <label style={styles.label}>
          Forma pagamento

          <select
            value={formaPagamentoMassa}
            onChange={(e) => setFormaPagamentoMassa(e.target.value)}
            style={styles.input}
          >
            {(formasPagamento.length > 0
              ? formasPagamento
              : ["Pix", "Débito", "Crédito", "Depósito", "Cheque", "Dinheiro"]
            ).map((forma) => (
              <option key={forma} value={forma}>
                {forma}
              </option>
            ))}
          </select>
        </label>

        <label style={styles.label}>
          Pago dia

          <input
            type="date"
            value={diaPagoMassa}
            onChange={(e) => setDiaPagoMassa(e.target.value)}
            style={styles.input}
          />
        </label>

        <button style={styles.botao} onClick={()=>baixarSelecionados(false)}>
          Marcar selecionados como pago
        </button>

        <button style={styles.botao} onClick={()=>baixarSelecionados(true)}>Marcar filtrados como pago</button>
        <button style={styles.botaoCinza} disabled={entradasFiltradas.length !== 1} onClick={()=>editar("entrada",entradasFiltradas[0])}>Editar registro filtrado</button>
        <button style={styles.botaoCinza} onClick={exportarEntradasFiltradas}>
          {tituloExportacao} ({entradasFiltradas.length.toLocaleString("pt-BR")})
        </button>
      </div>

      </div>
      <div style={styles.tabelaBox}>
        <table
          style={{
            ...styles.tabela,
            minWidth: 980,
            tableLayout: "fixed",
          }}
        >
          <colgroup>
            <col style={{ width: 42 }} />
            <col style={{ width: 95 }} />
            <col style={{ width: 140 }} />
            <col style={{ width: 150 }} />
            <col style={{ width: 110 }} />
            <col style={{ width: 135 }} />
            <col style={{ width: 105 }} />
            <col style={{ width: 100 }} />
            <col style={{ width: 95 }} />
            <col style={{ width: 70 }} />
          </colgroup>

          <thead>
            <tr>
              {colunas.map((coluna) => (
                <th key={coluna} style={styles.th} className={coluna === "Ações" ? "nx-detail-action-cell" : undefined}>
                  {coluna}
                </th>
              ))}
            </tr>

            <tr>
              <th style={styles.thFiltro}></th>

              <th style={styles.thFiltro}>
                <input
                  style={styles.filtroInput}
                  placeholder="Filtrar"
                  value={filtros.data || ""}
                  onChange={(e) => mudarFiltro("data", e.target.value)}
                />
              </th>

              <th style={styles.thFiltro}>
                <input
                  style={styles.filtroInput}
                  placeholder="Filtrar"
                  value={filtros.cliente || ""}
                  onChange={(e) => mudarFiltro("cliente", e.target.value)}
                />
              </th>

              <th style={styles.thFiltro}>
                <input
                  style={styles.filtroInput}
                  placeholder="Filtrar"
                  value={filtros.produto || ""}
                  onChange={(e) => mudarFiltro("produto", e.target.value)}
                />
              </th>

              <th style={styles.thFiltro}>
                <input
                  style={styles.filtroInput}
                  placeholder="Filtrar"
                  value={filtros.placa || ""}
                  onChange={(e) => mudarFiltro("placa", e.target.value)}
                />
              </th>

              <th style={styles.thFiltro}>
                <input
                  style={styles.filtroInput}
                  placeholder="Filtrar"
                  value={filtros.formaPagamento || ""}
                  onChange={(e) =>
                    mudarFiltro("formaPagamento", e.target.value)
                  }
                />
              </th>

              <th style={styles.thFiltro}>
                <input
                  style={styles.filtroInput}
                  placeholder="Filtrar"
                  value={filtros.valor || ""}
                  onChange={(e) => mudarFiltro("valor", e.target.value)}
                />
              </th>

              <th style={styles.thFiltro}>
                <input
                  style={styles.filtroInput}
                  placeholder="Filtrar"
                  value={filtros.status || ""}
                  onChange={(e) => mudarFiltro("status", e.target.value)}
                />
              </th>

              <th style={styles.thFiltro}>
                <input
                  style={styles.filtroInput}
                  placeholder="Filtrar"
                  value={filtros.diaPago || ""}
                  onChange={(e) => mudarFiltro("diaPago", e.target.value)}
                />
              </th>

              <th style={styles.thFiltro}></th>
            </tr>
          </thead>

          <tbody>
            {datasOrdenadas.map((data) => {
              const itensDoDia = grupos[data];
              const total = totalDoDia(itensDoDia);

              return (
                <React.Fragment key={`grupo-${data}`}>
                  <tr>
                    <td colSpan={10} style={styles.linhaData}>
                      {formatarData(data)} · {itensDoDia.length} serviços ·
                      Total do dia: {moeda.format(total)}
                    </td>
                  </tr>

                  {itensDoDia.map((x) => {
                    const possuiObservacao = temObservacao(x);

                    return (
                      <React.Fragment key={x.id}>
                        <tr
                          title={
                            possuiObservacao
                              ? `Observação: ${x.observacao}`
                              : ""
                          }
                          style={{
                            boxShadow: possuiObservacao
                              ? "inset 3px 0 0 #facc15"
                              : "none",
                          }}
                        >
                          <td style={styles.td}>
                            <input
                              type="checkbox"
                              checked={selecionados.includes(x.id)}
                              onChange={() => alternarSelecionado(x.id)}
                            />
                          </td>

                          <td style={styles.td}>{formatarData(x.data)}</td>

                          <td style={styles.td}>{x.cliente || "-"}</td>

                          <td
                            style={{
                              ...styles.td,
                              color: "#c4b5fd",
                              fontWeight: 700,
                            }}
                          >
                            {x.produto || x.servico}
                          </td>

                          <td
                            style={{
                              ...styles.td,
                              color: "#5ecbff",
                              fontWeight: 700,
                            }}
                          >
                            {x.placa}
                          </td>

                          <td style={styles.td}>{x.formaPagamento || "-"}</td>

                          <td
                            style={{
                              ...styles.td,
                              fontWeight: 700,
                            }}
                          >
                            {moeda.format(Number(x.valor || 0))}
                          </td>

                          <td style={styles.td}>{x.status}{/cr[eé]dito|d[eé]bito/i.test(x.formaPagamento||'')&&x.status==='Pago'&&<small style={{display:'block',fontSize:11,marginTop:4,color:x.recebimentoCartaoConfirmado?'#22c55e':'#d97706'}}>{x.recebimentoCartaoConfirmado?'Repasse recebido no banco':'Cliente pagou · repasse pendente'}</small>}</td>

                          <td style={styles.td}>{formatarData(x.diaPago)}</td>

                          <td style={styles.td} className="nx-detail-action-cell">
                            <BotaoDetalhes item={x} />
                          </td>
                        </tr>

                        {detalhesAbertos[x.id] && (
                          <tr data-nx-entrada-detalhes>
                            <td
                              colSpan={10}
                              style={{
                                background: "#101c33",
                                padding: 18,
                              }}
                            >
                              <div
                                style={{
                                  ...styles.detalheGrid,
                                  gridTemplateColumns:
                                    "repeat(auto-fit,minmax(155px,1fr))",
                                  gap: 12,
                                }}
                              >
                                <div style={styles.detalheItem}>
                                  <span style={styles.detalheLabel}>Tipo</span>
                                  {x.tipo || "-"}
                                </div>

                                <div style={styles.detalheItem}>
                                  <span style={styles.detalheLabel}>Placa</span>
                                  {x.placa || "-"}
                                  <BotaoCopiar
                                    item={x}
                                    campo="placa"
                                    label="placa"
                                  />
                                </div>

                                <div style={styles.detalheItem}>
                                  <span style={styles.detalheLabel}>
                                    Renavan
                                  </span>
                                  {x.renavan || "-"}
                                  <BotaoCopiar
                                    item={x}
                                    campo="renavan"
                                    label="renavan"
                                  />
                                </div>

                                <div style={styles.detalheItem}>
                                  <span style={styles.detalheLabel}>
                                    Processo
                                  </span>
                                  {x.processo || "-"}
                                  <BotaoCopiar
                                    item={x}
                                    campo="processo"
                                    label="processo"
                                  />
                                </div>

                                {[
                                  ["Cliente", "cliente"],
                                  ["Proprietário", "proprietario"],
                                  ["CPF", "cpf"],
                                  ["Chassi", "chassi"],
                                ].map(([rotulo, campo]) => (
                                  <div key={campo} style={styles.detalheItem}>
                                    <span style={styles.detalheLabel}>{rotulo}</span>
                                    {x[campo] || "-"}
                                    <BotaoCopiar item={x} campo={campo} label={rotulo.toLowerCase()} />
                                  </div>
                                ))}

                                <div style={styles.detalheItem}>
                                  <span style={styles.detalheLabel}>
                                    Categoria
                                  </span>
                                  {x.categoriaPlaca || "-"}
                                </div>

                                <div
                                  style={{
                                    ...styles.detalheItem,
                                    minWidth: 140,
                                  }}
                                >
                                  <span style={styles.detalheLabel}>
                                    Celular
                                  </span>
                                  {x.celular || "-"}
                                  {x.celular && (
                                    <BotaoCopiar
                                      item={x}
                                      campo="celular"
                                      label="celular"
                                    />
                                  )}
                                </div>

                                <div
                                  style={{
                                    ...styles.detalheItem,
                                    gridColumn: "1 / -1",
                                    border: possuiObservacao
                                      ? "1px solid #facc15"
                                      : "1px solid #334155",
                                    background: possuiObservacao
                                      ? "rgba(250,204,21,0.08)"
                                      : styles.detalheItem?.background,
                                  }}
                                >
                                  <span style={styles.detalheLabel}>
                                    Observação
                                  </span>
                                  <div
                                    style={{
                                      whiteSpace: "pre-wrap",
                                      lineHeight: 1.5,
                                    }}
                                  >
                                    {x.observacao || "-"}
                                  </div>

                                  {x.observacao && (
                                    <BotaoCopiar
                                      item={x}
                                      campo="observacao"
                                      label="observação"
                                    />
                                  )}
                                </div>
                              </div>

                              <div
                                style={{
                                  display: "flex",
                                  gap: 10,
                                  marginTop: 18,
                                  flexWrap: "wrap",
                                }}
                              >
                                <button
                                  style={
                                    copiados[`tudo-${x.id}`]
                                      ? styles.copiado
                                      : styles.botaoPequeno
                                  }
                                  onClick={() => copiarTudo(x)}
                                >
                                  {copiados[`tudo-${x.id}`]
                                    ? "Dados copiados"
                                    : "Copiar tudo"}
                                </button>

                                <button
                                  style={styles.editar}
                                  onClick={() => { setDetalhesAbertos({}); editar("entrada", x); }}
                                >
                                  Editar
                                </button>

                                <button
                                  style={styles.excluir}
                                  onClick={() => { setDetalhesAbertos({}); remover("entrada", x.id); }}
                                >
                                  Excluir
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}