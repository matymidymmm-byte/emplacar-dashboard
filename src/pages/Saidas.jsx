import * as XLSX from "xlsx";
import { useEffect, useMemo, useRef, useState } from "react";

import Card from "../components/Card.jsx";
import Campo from "../components/Campo.jsx";
import Select from "../components/Select.jsx";
import Tabela, { filtrarLinhas } from "../components/Tabela.jsx";
import Acoes from "../components/Acoes.jsx";

import styles from "../styles/styles.js";

export default function Saidas({
  saidaForm,
  setSaidaForm,
  formasPagamento,
  salvarSaida,
  editando,
  cancelarEdicao,
  saidas,
  moeda,
  destinoDinheiro,
  editar,
  remover,
  inicioMes,
  fimMes,
  importacao,
}) {
  function exportarSaidas(registros, nomeArquivo) {
    if(!registros.length){alert("Nenhuma saída para exportar.");return;}
    const linhas=registros.map(s=>({
      "DIA SAÍDA":dataBR(s.data),
      "FORMA DE PAGAMENTO SAÍDA":s.formaPagamento||"",
      "CENTRO DE CUSTO":s.categoria||"",
      "TIPO SAÍDA":s.tipoSaida||"",
      CONTA:s.conta||"",
      "VALOR SAÍDA":Number(s.valor||0),
      OBSERVAÇÃO:s.observacao||"",
      STATUS:s.status||"",
    }));
    const ws=XLSX.utils.json_to_sheet(linhas);
    ws['!cols']=[{wch:14},{wch:27},{wch:24},{wch:25},{wch:40},{wch:18},{wch:55},{wch:16}];
    for(let i=1;i<=linhas.length;i++){if(ws[`F${i+1}`])ws[`F${i+1}`].z='"R$" #,##0.00';}
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Saídas");
    XLSX.writeFile(wb,nomeArquivo);
  }
  const [painel, setPainel] = useState("inicio");
  const formRef = useRef(null);
  const scrollAnteriorRef = useRef(0);
  const [modoVisualizacao, setModoVisualizacao] = useState("periodo");
  const [filtrosTabela, setFiltrosTabela] = useState({});
  const [observacaoAberta, setObservacaoAberta] = useState(null);
  const [formularioLocal, setFormularioLocal] = useState(() => ({
  ...saidaForm,
}));

useEffect(() => {
  setFormularioLocal({ ...saidaForm });
}, [saidaForm]);
  const categoriasSaida = [
    "Placas / Matéria-prima",
    "Aluguel",
    "Energia",
    "Água",
    "Internet",
    "Marketing",
    "Taxas",
    "Vale colaborador",
    "Manutenção",
    "Pró-labore",
    "Combustível",
    "Sistema / Software",
    "Material de escritório",
    "Conta paga",
    "Outros",
  ];

  useEffect(() => {
    if (editando.tipo === "saida") {
      setPainel("lancar");
      scrollAnteriorRef.current = window.scrollY;

      setTimeout(() => {
        formRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 120);
    }
  }, [editando]);

  function salvarComRetorno() {
  salvarSaida(formularioLocal);

    setTimeout(() => {
      window.scrollTo({
        top: scrollAnteriorRef.current,
        behavior: "smooth",
      });
    }, 220);
  }

  function cancelarComRetorno() {
    cancelarEdicao();

    setTimeout(() => {
      window.scrollTo({
        top: scrollAnteriorRef.current,
        behavior: "smooth",
      });
    }, 220);
  }

  function dataBR(data) {
    if (!data || !data.includes("-")) return data || "";

    const [ano, mes, dia] = data.split("-");
    return `${dia}/${mes}/${ano}`;
  }

  function dataUltimos30Dias() {
    const data = new Date();
    data.setDate(data.getDate() - 30);
    return data.toISOString().slice(0, 10);
  }

  function temObservacao(item) {
    return String(item?.observacao || "").trim().length > 0;
  }

  function BotaoObservacao({ saida }) {
  const possuiObservacao = temObservacao(saida);

  return (
    <button
      type="button"
      title={possuiObservacao ? "Ver observação" : "Sem observação"}
      onClick={(e) => {
  e.preventDefault();
  e.stopPropagation();

  console.log("OBS CLICADA:", saida);
  setObservacaoAberta(saida);
}}
      style={{
        position: "relative",
        background: possuiObservacao ? "#1d4ed8" : "#243041",
        border: possuiObservacao ? "1px solid #60a5fa" : "none",
        color: "#fff",
        borderRadius: 10,
        padding: "5px 8px",
        cursor: possuiObservacao ? "pointer" : "default",
        fontSize: 16,
        opacity: possuiObservacao ? 1 : 0.45,
      }}
    >
      💬
    </button>
  );
}

 const saidasVisiveis = useMemo(() => {
  return saidas.filter((saida) => {
    if (!saida.data) return false;

    if (modoVisualizacao === "todos") return true;

    if (modoVisualizacao === "ultimos30") {
      return saida.data >= dataUltimos30Dias();
    }

    return saida.data >= inicioMes && saida.data <= fimMes;
  });
}, [saidas, modoVisualizacao, inicioMes, fimMes]);

  const saidasOrdenadas = useMemo(() => {
  return [...saidasVisiveis].sort((a, b) => {
    if (!a.data) return 1;
    if (!b.data) return -1;

    return new Date(b.data) - new Date(a.data);
  });
}, [saidasVisiveis]);

  const linhasParaFiltro = saidasOrdenadas.map((saida) => [
    dataBR(saida.data), saida.formaPagamento, saida.categoria || "Outros",
    saida.tipoSaida, saida.conta, moeda.format(Number(saida.valor || 0)),
    destinoDinheiro(saida.formaPagamento), {}, {},
  ]);
  const linhasVisiveis = new Set(filtrarLinhas(linhasParaFiltro, filtrosTabela));
  const dadosParaResumo = saidasOrdenadas.filter((_, index) => linhasVisiveis.has(linhasParaFiltro[index]));
  const totalFiltrado = dadosParaResumo.reduce((soma, saida) => soma + Number(saida.valor || 0), 0);

  const mediaFiltrada =
    dadosParaResumo.length > 0 ? totalFiltrado / dadosParaResumo.length : 0;

  return (
    <>
    {observacaoAberta && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.75)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 99999,
      padding: 20,
    }}
  >
    <div
      style={{
        width: "100%",
        maxWidth: 520,
        background: "#081428",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 20,
        padding: 24,
        color: "#fff",
      }}
    >
      <h2 style={{ marginTop: 0 }}>Observação da saída</h2>

      <p style={{ color: "#94a3b8" }}>
        {observacaoAberta.conta || observacaoAberta.categoria || "Saída"}
      </p>

      <div
        style={{
          background: "#020617",
          border: "1px solid #334155",
          borderRadius: 14,
          padding: 16,
          color: "#e5e7eb",
          whiteSpace: "pre-wrap",
          lineHeight: 1.5,
          marginTop: 14,
        }}
      >
        {observacaoAberta.observacao}
      </div>

      <button
        style={{ ...styles.botao, marginTop: 18 }}
        onClick={() => setObservacaoAberta(null)}
      >
        Fechar
      </button>
    </div>
  </div>
)}
      <nav className="nexora-ribbon" aria-label="Ferramentas da página">
        {[["inicio","Página inicial"],["lancar","Lançar saída"],["importar","Importar"],["exibir","Exibir"]].map(([id,label]) => <button key={id} type="button" aria-pressed={painel===id} style={painel===id?styles.botao:styles.botaoCinza} onClick={()=>setPainel(p=>p===id?"inicio":id)}>{label}</button>)}
      </nav>
      <div hidden={painel!=="importar"}>{importacao}</div>
      <div style={styles.resumoFiltro}>
        <span>
          <strong>Visualização:</strong>{" "}
          {modoVisualizacao === "periodo"
            ? `Período atual: ${dataBR(inicioMes)} até ${dataBR(fimMes)}`
            : modoVisualizacao === "ultimos30"
            ? "Últimos 30 dias"
            : "Todas as saídas"}
        </span>

        <span>
          <strong>Saídas:</strong> {dadosParaResumo.length}
        </span>

        <span>
          <strong>Total:</strong> {moeda.format(totalFiltrado)}
        </span>

        <span>
          <strong>Média:</strong> {moeda.format(mediaFiltrada)}
        </span>
      </div>

      <div hidden={painel!=="exibir"}><div style={styles.acoes}>
        <button
          style={
            modoVisualizacao === "periodo"
              ? styles.botao
              : styles.botaoCinza
          }
          onClick={() => setModoVisualizacao("periodo")}
        >
          Período atual
        </button>

        <button
          style={
            modoVisualizacao === "ultimos30"
              ? styles.botao
              : styles.botaoCinza
          }
          onClick={() => setModoVisualizacao("ultimos30")}
        >
          Últimos 30 dias
        </button>

        <button
          style={
            modoVisualizacao === "todos" ? styles.botao : styles.botaoCinza
          }
          onClick={() => setModoVisualizacao("todos")}
        >
          Ver tudo
        </button>
      </div>

      </div>
      <div hidden={painel!=="lancar"} ref={formRef}>
        <Card
          titulo={
            editando.tipo === "saida" ? "Editando saída" : "Lançar saída"
          }
        >
          <div style={styles.formGrid}>
            <Campo
  label="Dia saída"
  tipo="date"
  valor={formularioLocal.data || ""}
  mudar={(v) =>
    setFormularioLocal((anterior) => ({
      ...anterior,
      data: v,
    }))
  }
/>

            <Select
  label="Forma de pagamento saída"
  valor={formularioLocal.formaPagamento}
  mudar={(v) =>
    setFormularioLocal((anterior) => ({
      ...anterior,
      formaPagamento: v,
    }))
  }
  opcoes={formasPagamento}
/>

<Select
  label="Centro de custo"
  valor={formularioLocal.categoria || "Outros"}
  mudar={(v) =>
    setFormularioLocal((anterior) => ({
      ...anterior,
      categoria: v,
    }))
  }
  opcoes={categoriasSaida}
/>

<Select
  label="Tipo financeiro"
  valor={formularioLocal.tipoSaida || "Operacional"}
  mudar={(v) =>
    setFormularioLocal((anterior) => ({
      ...anterior,
      tipoSaida: v,
    }))
  }
  opcoes={[
    "Operacional",
    "Distribuição de Lucro",
    "Aporte de Capital",
    "Vale / Adiantamento",
    "Patrimonial",
    "Outros Não Operacionais",
  ]}
/>

           <Campo
  label="Conta"
  valor={formularioLocal.conta || ""}
  mudar={(v) =>
    setFormularioLocal((anterior) => ({
      ...anterior,
      conta: v,
    }))
  }
/>

<Campo
  label="Valor saída"
  tipo="number"
  valor={formularioLocal.valor ?? ""}
  mudar={(v) =>
    setFormularioLocal((anterior) => ({
      ...anterior,
      valor: v,
    }))
  }
/>

<label style={styles.label}>
  Observação
  <textarea
    value={formularioLocal.observacao || ""}
    onChange={(e) =>
      setFormularioLocal((anterior) => ({
        ...anterior,
        observacao: e.target.value,
      }))
    }
    placeholder="Ex: compra no mercado, itens comprados, motivo da saída..."
    style={{
      ...styles.textarea,
      minHeight: 74,
      resize: "vertical",
    }}
  />
</label>

            <button style={styles.botao} onClick={salvarComRetorno}>
              {editando.tipo === "saida" ? "Salvar edição" : "Adicionar"}
            </button>

            {editando.tipo === "saida" && (
              <button style={styles.botaoCinza} onClick={cancelarComRetorno}>
                Cancelar
              </button>
            )}
          </div>

        </Card>
      </div>
      <div><Card titulo="Saídas cadastradas">
        <div style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:14}}>
          <button type="button" style={styles.botao} disabled={!dadosParaResumo.length} onClick={() => exportarSaidas(dadosParaResumo, "saidas-filtradas.xlsx")}>
            Exportar saídas filtradas ({dadosParaResumo.length.toLocaleString("pt-BR")})
          </button>
          <button type="button" style={styles.botaoCinza} disabled={!saidas.length} onClick={() => exportarSaidas(saidas, "saidas-todas.xlsx")}>
            Exportar todas as saídas ({saidas.length.toLocaleString("pt-BR")})
          </button>
          <span style={{fontSize:12}}>Filtradas: somente as linhas da tabela. Todas: histórico completo.</span>
        </div>
          <Tabela
            filtros={filtrosTabela}
            aoMudarFiltros={setFiltrosTabela}
            colunas={[
              "Dia saída",
              "Pagamento",
              "Centro de custo",
              "Tipo saída",
              "Conta",
              "Valor",
              "Destino",
              "Obs",
              "Ações",
            ]}
            dados={saidasOrdenadas.map((saida) => [
              dataBR(saida.data),
              saida.formaPagamento,
              saida.categoria || "Outros",
              saida.tipoSaida,
              saida.conta,
              moeda.format(Number(saida.valor || 0)),
              destinoDinheiro(saida.formaPagamento),
              <button
  type="button"
  onClick={() => {
  if (temObservacao(saida)) {
    setObservacaoAberta(saida);
  }
}}
  style={{
    background: temObservacao(saida) ? "#1d4ed8" : "#243041",
    border: temObservacao(saida) ? "1px solid #60a5fa" : "none",
    color: "#fff",
    borderRadius: 10,
    padding: "5px 8px",
    cursor: "pointer",
    fontSize: 16,
    opacity: temObservacao(saida) ? 1 : 0.45,
  }}
>
  💬
</button>,
              <Acoes
                editar={() => editar("saida", saida)}
                excluir={() => remover("saida", saida.id)}
              />,
            ])}
          />
        </Card>
      </div>
    </>
  );
}