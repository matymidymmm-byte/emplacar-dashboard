import { useEffect, useMemo, useRef, useState } from "react";

import Card from "../components/Card.jsx";
import Campo from "../components/Campo.jsx";
import Select from "../components/Select.jsx";
import Tabela from "../components/Tabela.jsx";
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
  const [painel, setPainel] = useState("inicio");
  const formRef = useRef(null);
  const scrollAnteriorRef = useRef(0);
  const [modoVisualizacao, setModoVisualizacao] = useState("periodo");
  const [dadosFiltrados, setDadosFiltrados] = useState([]);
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

  const dadosParaResumo =
    dadosFiltrados.length > 0 ? dadosFiltrados : saidasOrdenadas;

  const totalFiltrado = dadosParaResumo.reduce((soma, linha) => {
    if (!Array.isArray(linha)) {
      return soma + Number(linha.valor || 0);
    }

    const valorTexto = String(linha?.[5] || "")
      .replace("R$", "")
      .replace(/\s/g, "")
      .replace(/\./g, "")
      .replace(",", ".");

    return soma + (Number(valorTexto) || 0);
  }, 0);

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
          <Tabela
            aoFiltrar={setDadosFiltrados}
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