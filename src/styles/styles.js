const styles = {
  app: {
    width: "100%",
    height: "100dvh",
    display: "flex",
    background: "var(--nx-0, #030712)",
    color: "var(--nx-1, #e2e8f0)",
    fontFamily: "Arial, sans-serif",
    overflow: "hidden",
  },

  sidebar: {
    width: "clamp(210px, 18vw, 240px)",
    minWidth: "210px",
    background: "var(--nx-2, #111827)",
    padding: 20,
    display: "flex",
    flexDirection: "column",
    gap: 10,
    borderRight: "1px solid var(--nx-border-1e293b, #1e293b)",
    overflowY: "auto",
  },

  main: {
  flex: 1,
  padding: 18,
  overflowX: "hidden",
  overflowY: "auto",
  background: "var(--nx-3, linear-gradient(180deg, #030712 0%, #061224 25%, #0b1730 60%, #081325 100%))",
},

  logoBox: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 24,
  },

  logoImagem: {
    width: 58,
    height: 58,
    borderRadius: 14,
    objectFit: "cover",
    border: "2px solid #38bdf8",
  },

  logo: {
    margin: 0,
    color: "var(--nx-4, #f8fafc)",
    fontSize: 24,
    fontWeight: "bold",
  },

  logoSubtitulo: {
    margin: "4px 0 0",
    color: "var(--nx-5, #94a3b8)",
    fontSize: 12,
  },

  menuLista: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },

  menu: {
    padding: "12px 14px",
    borderRadius: 12,
    border: "1px solid transparent",
    background: "transparent",
    color: "var(--nx-6, #cbd5e1)",
    cursor: "pointer",
    textAlign: "left",
    fontSize: 14,
    width: "100%",
  },

  menuAtivo: {
    padding: "12px 14px",
    borderRadius: 12,
    border: "1px solid #2563eb",
    background: "var(--nx-7, linear-gradient(135deg, #2563eb 0%, #7c3aed 100%))",
    color: "white",
    cursor: "pointer",
    textAlign: "left",
    fontWeight: "bold",
    fontSize: 14,
    width: "100%",
  },

  menuRodape: {
    marginTop: "auto",
    paddingTop: 14,
    borderTop: "1px solid var(--nx-border-1e293b, #1e293b)",
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },

  menuSecundario: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid var(--nx-border-334155, #334155)",
    background: "var(--nx-8, #0f172a)",
    color: "var(--nx-9, #e2e8f0)",
    cursor: "pointer",
    textAlign: "left",
    fontSize: 13,
    fontWeight: "bold",
    width: "100%",
  },

  dadosEmpresaBox: {
    background: "var(--nx-10, #020617)",
    border: "1px solid var(--nx-border-334155, #334155)",
    borderRadius: 12,
    padding: 10,
    overflowWrap: "break-word",
  },

  dadosEmpresaTexto: {
    margin: 0,
    marginBottom: 10,
    whiteSpace: "pre-wrap",
    fontSize: 11,
    lineHeight: 1.5,
    color: "var(--nx-11, #cbd5e1)",
    fontFamily: "Arial, sans-serif",
  },

  botaoCopiarMenu: {
    width: "100%",
    padding: "9px 10px",
    border: 0,
    borderRadius: 10,
    background: "#22c55e",
    color: "white",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: "bold",
  },

  botaoCopiadoMenu: {
    width: "100%",
    padding: "9px 10px",
    border: 0,
    borderRadius: 10,
    background: "var(--nx-12, #64748b)",
    color: "white",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: "bold",
  },

  botaoLimpar: {
    width: "100%",
    padding: "9px 10px",
    border: 0,
    borderRadius: 10,
    background: "#dc2626",
    color: "white",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: "bold",
  },

  dashboardTopo: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    gap: 12,
    flexWrap: "wrap",
  },

  dashboardTitulo: {
    margin: 0,
    fontSize: "clamp(24px, 3vw, 34px)",
    fontWeight: 800,
    color: "var(--nx-13, #f8fafc)",
  },

  dashboardSubtitulo: {
    marginTop: 4,
    color: "var(--nx-14, #94a3b8)",
    fontSize: 14,
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    gap: 12,
    flexWrap: "wrap",
  },

  titulo: {
    margin: 0,
    fontSize: "clamp(22px, 2.8vw, 30px)",
    fontWeight: 800,
    color: "var(--nx-15, #f8fafc)",
  },

  subtitulo: {
    marginTop: 4,
    color: "var(--nx-16, #94a3b8)",
    fontSize: 14,
  },

  card: {
  background: "var(--nx-17, #131c31)",
  borderRadius: 18,
  padding: 14,
  border: "1px solid var(--nx-border-1e293b, #1e293b)",
  boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
  marginBottom: 14,
  overflow: "hidden",
  width: "100%",
  boxSizing: "border-box",
  transition: "all 0.22s ease",
},

  cardTitulo: {
    marginTop: 0,
    marginBottom: 12,
    color: "var(--nx-18, #f8fafc)",
    fontSize: 17,
    fontWeight: "bold",
  },

  kpis: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 12,
    marginBottom: 14,
  },

  kpisModernos: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 12,
    marginBottom: 14,
  },

  kpi: {
  background: "var(--nx-19, #131c31)",
    padding: 14,
    borderRadius: 18,
    border: "1px solid var(--nx-border-334155, #334155)",
    boxShadow:
      "0 10px 25px rgba(0,0,0,0.35)",
    overflow: "hidden",
    minWidth: 0,
  },

  kpiHeader: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    width: "100%",
    overflow: "hidden",
  },

  kpiIcone: {
    width: 56,
    height: 56,
    minWidth: 56,
    borderRadius: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  kpiTitulo: {
    margin: 0,
    marginBottom: 6,
    color: "var(--nx-20, #cbd5e1)",
    fontSize: 13,
    fontWeight: "bold",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  kpiValor: {
    fontSize: "clamp(16px, 2vw, 20px)",
    fontWeight: 800,
    color: "var(--nx-21, #f8fafc)",
    lineHeight: 1.1,
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  dashboardGridNova: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 14,
    alignItems: "start",
    width: "100%",
  },

  grid2: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 16,
    alignItems: "start",
    width: "100%",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 10,
    marginBottom: 10,
    width: "100%",
  },

  label: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    color: "var(--nx-22, #cbd5e1)",
    fontSize: 13,
    fontWeight: "bold",
    minWidth: 0,
  },

  input: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid var(--nx-border-334155, #334155)",
    background: "var(--nx-23, #0f172a)",
    color: "var(--nx-24, #f8fafc)",
    fontSize: 14,
    width: "100%",
    boxSizing: "border-box",
  },

  botao: {
  padding: "10px 14px",
  borderRadius: 12,
  border: 0,
  background: "var(--nx-25, linear-gradient(135deg, #2563eb 0%, #7c3aed 100%))",
  color: "white",
  fontWeight: "bold",
  cursor: "pointer",
  boxShadow: "0 10px 24px rgba(37,99,235,0.24)",
  transition: "all 0.22s ease",
},
  botaoDashboard: {
  padding: "10px 16px",
  borderRadius: 12,
  border: 0,
  background: "var(--nx-26, linear-gradient(135deg, #2563eb 0%, #7c3aed 100%))",
  color: "white",
  fontWeight: "bold",
  cursor: "pointer",
  boxShadow: "0 10px 24px rgba(37,99,235,0.24)",
  transition: "all 0.22s ease",
},

  botaoCinza: {
    padding: "10px 14px",
    borderRadius: 12,
    border: 0,
    background: "var(--nx-27, #475569)",
    color: "white",
    fontWeight: "bold",
    cursor: "pointer",
  },

  botaoPequeno: {
    padding: "7px 10px",
    borderRadius: 8,
    border: 0,
    background: "#22c55e",
    color: "white",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: 12,
  },

  acoes: {
    display: "flex",
    gap: 6,
    flexWrap: "wrap",
    alignItems: "center",
  },

  editar: {
    padding: "6px 9px",
    borderRadius: 8,
    border: 0,
    background: "#1d4ed8",
    color: "white",
    cursor: "pointer",
    fontSize: 12,
  },

  excluir: {
    padding: "6px 9px",
    borderRadius: 8,
    border: 0,
    background: "#dc2626",
    color: "white",
    cursor: "pointer",
    fontSize: 12,
  },

  detalhes: {
    padding: "6px 9px",
    borderRadius: 8,
    border: 0,
    background: "#0891b2",
    color: "white",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: "bold",
  },

  copiar: {
    padding: "6px 9px",
    borderRadius: 8,
    border: 0,
    background: "#22c55e",
    color: "white",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: "bold",
  },

  copiado: {
    padding: "6px 9px",
    borderRadius: 8,
    border: 0,
    background: "var(--nx-28, #64748b)",
    color: "white",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: "bold",
  },

  status: {
    padding: "7px 10px",
    borderRadius: 8,
    border: 0,
    background: "#166534",
    color: "#dcfce7",
    cursor: "pointer",
    fontWeight: "bold",
  },

  resumoFiltro: {
    background: "var(--nx-29, #131c31)",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    display: "flex",
    gap: 14,
    flexWrap: "wrap",
    border: "1px solid var(--nx-border-1e293b, #1e293b)",
    color: "var(--nx-30, #e2e8f0)",
  },

  tabelaContainer: {
    width: "100%",
    overflow: "hidden",
  },

 tabelaBox: {
  width: "100%",
  maxWidth: "100%",
  overflowX: "auto",
  overflowY: "hidden",
  paddingBottom: 6,
  boxSizing: "border-box",
},

  tabela: {
    width: "100%",
    minWidth: 900,
    borderCollapse: "collapse",
    color: "var(--nx-31, #e2e8f0)",
    fontSize: 12,
  },

  tabelaCompacta: {
  width: "100%",
  borderCollapse: "collapse",
  fontSize: 11,
  color: "var(--nx-32, #e2e8f0)",
},

  padding: "6px 8px",
fontSize: 11,

  thFiltro: {
    padding: "6px 8px",
    borderBottom: "1px solid var(--nx-border-334155, #334155)",
    background: "var(--nx-33, #0f172a)",
  },

  padding: "6px 8px",
fontSize: 11,

  tdData: {
    padding: "8px 8px",
    whiteSpace: "nowrap",
    borderBottom: "1px solid var(--nx-border-1e293b, #1e293b)",
    verticalAlign: "middle",
    fontWeight: "bold",
    color: "var(--nx-34, #93c5fd)",
  },

  padding: "6px 8px",
fontSize: 11,

  padding: "6px 8px",
fontSize: 11,

  tdAcoes: {
    padding: "8px 8px",
    whiteSpace: "nowrap",
    borderBottom: "1px solid var(--nx-border-1e293b, #1e293b)",
    verticalAlign: "middle",
    minWidth: 210,
  },

  linhaData: {
    padding: "11px 10px",
    background: "var(--nx-35, linear-gradient(90deg, rgba(37,99,235,0.28), rgba(14,165,233,0.12)))",
    color: "var(--nx-36, #bfdbfe)",
    fontWeight: "bold",
    whiteSpace: "nowrap",
    borderTop:
      "1px solid rgba(147,197,253,0.35)",
    borderBottom:
      "1px solid rgba(147,197,253,0.35)",
  },

  detalheLinha: {
    padding: 14,
    background: "var(--nx-37, #0f172a)",
    borderBottom: "1px solid var(--nx-border-334155, #334155)",
  },

  detalheGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 12,
    marginBottom: 12,
  },

  detalheItem: {
    background: "var(--nx-38, #131c31)",
    border: "1px solid var(--nx-border-334155, #334155)",
    borderRadius: 12,
    padding: 12,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    boxShadow:
      "0 4px 12px rgba(0,0,0,0.25)",
    color: "var(--nx-39, #e2e8f0)",
    minWidth: 0,
  },

  detalheLabel: {
    fontSize: 12,
    color: "var(--nx-40, #94a3b8)",
    fontWeight: "bold",
    textTransform: "uppercase",
  },

  filtroInput: {
    width: "100%",
    padding: "7px 8px",
    borderRadius: 8,
    border: "1px solid var(--nx-border-334155, #334155)",
    fontSize: 12,
    background: "var(--nx-41, #020617)",
    color: "var(--nx-42, #f8fafc)",
    boxSizing: "border-box",
  },

  totalTabela: {
    marginTop: 8,
    fontSize: 13,
    color: "var(--nx-43, #cbd5e1)",
  },

  vazio: {
    padding: 16,
    textAlign: "center",
    color: "var(--nx-44, #94a3b8)",
  },

  grafico: {
    width: "100%",
    height: 240,
  },

  graficoGrande: {
    width: "100%",
    height: 260,
  },

  textarea: {
    width: "100%",
    minHeight: 220,
    padding: 14,
    borderRadius: 12,
    border: "1px solid var(--nx-border-334155, #334155)",
    fontSize: 14,
    resize: "vertical",
    marginBottom: 14,
    background: "var(--nx-45, #0f172a)",
    color: "var(--nx-46, #f8fafc)",
    boxSizing: "border-box",
  },

  ajuda: {
    color: "var(--nx-47, #cbd5e1)",
    marginTop: 0,
    marginBottom: 12,
  },

  resultado: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    background: "#1e3a8a",
    color: "var(--nx-48, #bfdbfe)",
    fontWeight: "bold",
  },

  caixaCobranca: {
    marginTop: 14,
    padding: 14,
    borderRadius: 14,
    background: "var(--nx-49, #0f172a)",
    color: "var(--nx-50, #bfdbfe)",
    border: "1px solid #1e40af",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    alignItems: "flex-start",
  },
};

export default styles;