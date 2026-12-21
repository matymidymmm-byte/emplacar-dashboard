import {compararSaidasFinanceiras, compararParSaida, mesmoCampoConferencia} from '../services/conferenciaFinanceira.js';
import './ConferenciaCompacta.css';
import {assinaturaCartao} from '../services/recebimentosCartao.js';
  import { useEffect, useState, useRef, useLayoutEffect } from "react";
  import jsPDF from "jspdf";
  import * as XLSX from "xlsx";
  import html2canvas from "html2canvas";

  import "./DashboardCompacto.css";
  import styles from "../styles/styles.js";

  import Card from "../components/Card.jsx";
  import Kpi from "../components/Kpi.jsx";
  import GraficoLinha from "../components/GraficoLinha.jsx";
  import GraficoBarras from "../components/GraficoBarras.jsx";
  import Tabela from "../components/Tabela.jsx";
  import Campo from "../components/Campo.jsx";
  import {
    CalendarDays,
    TrendingUp,
    Wallet,
    Landmark,
    BarChart3,
  } from "lucide-react";

  function brasilParaISO(data) {
    if (!data) return "";

    const partes = data.split("/");

    if (partes.length !== 3) return "";

    const [dia, mes, ano] = partes;

    return `${ano}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
  }

  function isoParaBrasil(data) {
    if (!data) return "";

    const partes = data.split("-");

    if (partes.length !== 3) return data;

    const [ano, mes, dia] = partes;

    return `${dia}/${mes}/${ano}`;
  }

  export default function Dashboard(props) {
    return <DashboardInterno key={JSON.stringify([props.empresaId, props.usuario?.uid || props.usuario?.email])} {...props} />;
  }

  function DashboardInterno({
    empresaId,
    usuario,
    fecharMesFinanceiro,
    setAba,
    editar,

    inicioMes,
    setInicioMes,
    fimMes,
    setFimMes,
    salvarInicioPeriodo,
salvarFimPeriodo,  
    fechamentoProvavel,
    setFechamentoProvavel,

    indicadores,
    moeda,

    vendasPorDia,
    rankingClientes,

    dadosPeriodo,
    statusConta,

    servicosPorDia,
    operandoCartao = false,
    confirmarRecebimentoCartao,
    confirmarRecebimentoCartoesEmLote,
    desfazerRecebimentoCartao,
  excluirHistoricoRecebimentoCartao,


    entradas,
    setEntradas, setSaidas, registrarAlteracao, podeOperarSistema, formasPagamento = [],
    saidas,
    contas,
    recorrencias = [],
    ajustarSaidaConferencia,
    importarEntradaExcelConferencia,
    operandoConferencia = false,

    dataRecebimentoEntrada,
    ehVendaReal,
    destinoDinheiro,

    metaMensal,
    setMetaMensal,

    historicoFechamentos,

    podeEditarMeta = false,
  }) {
    const [modoDashboard, setModoDashboard] = useState("simples");
    const painelExecutivoRef = useRef(null);
    useLayoutEffect(() => {
      if (modoDashboard !== "simples") return;
      const painel = painelExecutivoRef.current;
      const graficos = painel?.querySelector(".dashboard-graficos-executivos");
      if (!graficos) return;
      let frame;
      const ajustar = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const main = painel.closest(".nx-main");
          const limite = Math.min(window.innerHeight, main?.getBoundingClientRect().bottom ?? window.innerHeight);
          const graficosEmpilhados = painel.clientWidth < 860;
          const altura = graficosEmpilhados
            ? Math.max(280, Math.min(420, window.innerHeight * 0.45))
            : Math.max(300, Math.min(720, Math.floor(limite - graficos.getBoundingClientRect().top - 20)));
          painel.style.setProperty("--nx-graph-box", `${altura}px`);
        });
      };
      const observer = new ResizeObserver(ajustar);
      [painel.closest(".nx-main"), painel.querySelector(".nx-dashboard-top"), painel.querySelector(".nx-kpis-principais"), painel.querySelector(".nx-meta-executiva")].filter(Boolean).forEach(el => observer.observe(el));
      window.addEventListener("resize", ajustar);
      ajustar();
      return () => { observer.disconnect(); window.removeEventListener("resize", ajustar); cancelAnimationFrame(frame); };
    }, [modoDashboard]);

  const modoDetalhado = modoDashboard === "detalhado";
  const modoFechamento = modoDashboard === "fechamento";
    const [inicioDigitando, setInicioDigitando] = useState(
      isoParaBrasil(inicioMes)
    );
    const [fimDigitando, setFimDigitando] = useState(isoParaBrasil(fimMes));
    useEffect(() => {
  setInicioDigitando(isoParaBrasil(inicioMes));
}, [inicioMes]);

useEffect(() => {
  setFimDigitando(isoParaBrasil(fimMes));
}, [fimMes]);
    const [diasComparativo, setDiasComparativo] = useState(10);
    const [tooltipAberto, setTooltipAberto] = useState("");
    const [mostrarRecebimentosAntigos, setMostrarRecebimentosAntigos] =
      useState(false);
    const [mostrarCartoesAReceber, setMostrarCartoesAReceber] = useState(false);
    const [mostrarHistoricoCartoes, setMostrarHistoricoCartoes] = useState(false);
    const [historicoCartoesSelecionados, setHistoricoCartoesSelecionados] = useState([]);
    const [cartaoSelecionado, setCartaoSelecionado] = useState(null);
  const [modalCartaoAberto, setModalCartaoAberto] = useState(false);
  const [dataRecebimentoCartao, setDataRecebimentoCartao] = useState("");
  const [valorBrutoCartao,setValorBrutoCartao]=useState("");
  const [valorLiquidoCartao, setValorLiquidoCartao] = useState("");
  const [cartoesSelecionados, setCartoesSelecionados] = useState([]);
  const [mesCartoesFiltro, setMesCartoesFiltro] = useState("");
  const [mostrarConferenciaExcel, setMostrarConferenciaExcel] = useState(true);
const [telaConferenciaExcel, setTelaConferenciaExcel] = useState(() => {
  try { const k = `nexora:retorno-conferencia:${empresaId}:${usuario?.uid || usuario?.email || ""}`; const v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return v === "1"; } catch { return false; }
});
const chaveConferencia = `nexora:conferencia:v1:${encodeURIComponent(empresaId || "")}:${encodeURIComponent(usuario?.uid || usuario?.email || "")}`;
const [cacheConferencia, setCacheConferencia] = useState(() => {
  try { return JSON.parse(localStorage.getItem(chaveConferencia) || "{}") || {}; }
  catch { return {}; }
});
const [tipoConferenciaExcel, setTipoConferenciaExcel] = useState("entradas");
const [erroCacheConferencia, setErroCacheConferencia] = useState("");
const cacheRef = useRef(cacheConferencia);
const textoConferenciaExcel = cacheConferencia[tipoConferenciaExcel]?.texto || "";
const resultadoConferenciaExcel = cacheConferencia[tipoConferenciaExcel]?.resultado || null;
function atualizarCacheConferencia(alteracao) {
  const atual = cacheRef.current;
  const novo = {...atual, [tipoConferenciaExcel]: {...atual[tipoConferenciaExcel], ...alteracao}};
  cacheRef.current = novo;
  setCacheConferencia(novo);
  try {
    localStorage.setItem(chaveConferencia, JSON.stringify(novo));
    setErroCacheConferencia("");
  } catch { setErroCacheConferencia("Não foi possível salvar neste navegador. Baixe o relatório antes de sair."); }
}
function limparHistoricoConferencia() {
  if (!window.confirm("Excluir o texto e o resultado salvos desta conferência?")) return;
  atualizarCacheConferencia({texto:"", resultado:null});
}
function linhasRelatorioConferencia(r) {
  return r.detalhes.filter(d => d.situacao !== "verde").flatMap(item => {
    const e = item.excel || {}, n = item.sistema || {};
    const base = {"Grupo":item.grupoNome || "Período", "Gravidade": item.situacao === "vermelho" ? "Financeiro / ausente" : "Cadastral", "Linha Excel": e.linhaExcel || "", "Data Excel": e.data || "", "Data Nexora": n.data || "", "Identificação Excel": [e.placa,e.processo,e.cliente,e.conta,e.tipoSaida].filter(Boolean).join(" / "), "Identificação Nexora": [n.placa,n.processo,n.cliente,n.conta,n.tipoSaida].filter(Boolean).join(" / "), "Valor Excel": e.valor ?? "", "Valor Nexora": n.valor ?? "", "Ocorrência": item.titulo || "Campo divergente"};
    return (item.diferencas?.length ? item.diferencas : [{}]).map(d => ({...base, "Campo":d.nome || "", "Excel":d.excel ?? "", "Nexora":d.sistema ?? ""}));
  });
}
function baixarConferencia(formato) {
  const r = resultadoConferenciaExcel;
  if (!r) return;
  const linhas = linhasRelatorioConferencia(r);
  const nome = `conferencia-${tipoConferenciaExcel}-${r.primeiraData}-${r.ultimaData}`;
  const resumo = {"Tipo":tipoConferenciaExcel, "Início":r.primeiraData, "Fim":r.ultimaData, "Conferido em":r.salvoEm ? new Date(r.salvoEm).toLocaleString("pt-BR") : "", "Registros Excel":r.totalExcel, "Registros Nexora":r.totalSistema, "Total Excel":r.totais.excel, "Total Nexora":r.totais.sistema, "Diferença":r.totais.excel-r.totais.sistema, "Divergências":r.detalhes.filter(d=>d.situacao!=="verde").length};
  try {
    if (formato === "xlsx") {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet([resumo]),"Resumo");
      XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(linhas.length ? linhas : [{Ocorrência:"Nenhuma divergência"}]),"Divergências");
      XLSX.writeFile(wb,`${nome}.xlsx`);
    } else {
      const pdf = new jsPDF({orientation:"landscape",unit:"mm",format:"a4"});
      const pendencias = r.detalhes.filter(d=>d.situacao!=="verde");
      const campos = {data:"Data",tipo:"Tipo",cliente:"Cliente",produto:"Serviço",placa:"Placa",renavan:"Renavan",processo:"Processo",proprietario:"Proprietário",cpf:"CPF",chassi:"Chassi",valor:"Valor",status:"Status",formaPagamento:"Pagamento",diaPago:"Pago dia",categoriaPlaca:"Categoria",observacao:"Observação",conta:"Conta",tipoSaida:"Tipo de saída",categoria:"Centro de custo"};
      let y = 12;
      function cabecalho() {
        pdf.setTextColor(15,23,42); pdf.setFontSize(16); pdf.setFont("helvetica","bold");
        pdf.text("Nexora | Conferência de Excel",10,y); y+=7;
        pdf.setFont("helvetica","normal"); pdf.setFontSize(9);
        pdf.text(`${tipoConferenciaExcel.toUpperCase()} | ${dataBR(r.primeiraData)} a ${dataBR(r.ultimaData)} | ${resumo["Conferido em"]}`,10,y); y+=5;
        pdf.text(`Excel: ${r.totalExcel} / ${moeda.format(r.totais.excel)}   |   Nexora: ${r.totalSistema} / ${moeda.format(r.totais.sistema)}   |   Diferença: ${moeda.format(r.totais.excel-r.totais.sistema)}`,10,y); y+=5;
        pdf.text(`${pendencias.length} registros divergentes | ${pendencias.reduce((n,d)=>n+(d.diferencas?.length||0),0)} campos divergentes | Vermelho: diferença financeira; amarelo: cadastral`,10,y); y+=8;
      }
      cabecalho();
      if (!pendencias.length) pdf.text("Nenhuma divergência encontrada.",10,y);
      pendencias.forEach((item,i)=>{
        const reg=item.excel||item.sistema||{};
        const dif=new Map((item.diferencas||[]).map(d=>[d.chave === "proprietario" ? "Proprietário" : d.nome,d]));
        const chaves=item.diferencas?.length?item.diferencas.map(d=>d.chave):(tipoConferenciaExcel==="saidas"?["data","conta","valor","formaPagamento","status"]:["data","placa","cliente","valor","formaPagamento","diaPago"]);
        ordenarNomeConferencia(chaves);
        const grupos=[]; for(let j=0;j<chaves.length;j+=7) grupos.push(chaves.slice(j,j+7));
        if(!grupos.length) grupos.push(["data","valor"]);
        grupos.forEach((grupo,g)=>{
          const cols=["Origem",...grupo.map(k=>campos[k]||k)];
          const widths=[22,...grupo.map(()=>255/grupo.length)];
          const rows=[cols,...["excel","sistema"].map(origem=>[origem==="excel"?"Excel":"Nexora",...grupo.map(k=>{
            const registro=item[origem]; if(!registro)return "Não localizado";
            const d=dif.get(campos[k]||k); if(d)return String(d[origem]??"(vazio)");
            if(origem==="excel" && k==="proprietario" && !r.colunasPresentes.includes(k)) return "Refazer conferência";
            const v=k==="diaPago"?(registro.diaPago||registro.dataPagamento):registro[k];
            return k==="valor"&&v!=null?moeda.format(Number(v)):String(v??"")||"(vazio)";
          })])];
          pdf.setFontSize(8);
          const linhas=rows.map(row=>row.map((v,j)=>pdf.splitTextToSize(String(v),widths[j]-4)));
          const alturas=linhas.map(row=>Math.max(7,...row.map(v=>v.length*3.4+4)));
          const titulo=`${i+1}. ${item.grupoNome||"Período"} | Linha Excel: ${item.excel?.linhaExcel||"—"} | ${[reg.placa,reg.processo,reg.cliente,reg.conta].filter(Boolean).join(" / ")} ${item.titulo||""} (${g+1}/${grupos.length})`;
          const tit=pdf.splitTextToSize(titulo,277); const th=tit.length*4+4;
          if(y+th+alturas.reduce((a,b)=>a+b,0)>198){pdf.addPage();y=12;cabecalho();}
          pdf.setFont("helvetica","bold");pdf.setTextColor(15,23,42);pdf.text(tit,10,y+3);y+=th;
          linhas.forEach((row,ri)=>{let x=10;row.forEach((v,ci)=>{
            const d=ci?dif.get(campos[grupo[ci-1]]):null;
            const ausente=ri>0&&!item[ri===1?"excel":"sistema"];
            const fill=ri===0?[30,41,59]:ausente||d?.gravidade==="vermelho"?[254,226,226]:d?[254,249,195]:ri===1?[240,253,244]:[248,250,252];
            pdf.setFillColor(...fill);pdf.setDrawColor(203,213,225);pdf.rect(x,y,widths[ci],alturas[ri],"FD");
            pdf.setTextColor(...(ri===0?[255,255,255]:[15,23,42]));pdf.setFont("helvetica",ri===0||ci===0||d?"bold":"normal");pdf.text(v,x+2,y+4);x+=widths[ci];
          });y+=alturas[ri];});y+=5;
        });
      });
      pdf.save(`${nome}.pdf`);
    }
  } catch (erro) { alert(erro.message || "Não foi possível baixar o relatório."); }
}
const conferenciaAreaRef = useRef(null);
const posicaoConferenciaRef = useRef(null);
const guardarPosicaoConferencia = () => {
  const elemento = conferenciaAreaRef.current;
  if (elemento) posicaoConferenciaRef.current = elemento.getBoundingClientRect().top;
};
useLayoutEffect(() => {
  if (posicaoConferenciaRef.current === null || !conferenciaAreaRef.current) return;
  const diferenca = conferenciaAreaRef.current.getBoundingClientRect().top - posicaoConferenciaRef.current;
  if (Math.abs(diferenca) > 1) window.scrollBy(0, diferenca);
  posicaoConferenciaRef.current = null;
}, [textoConferenciaExcel, resultadoConferenciaExcel, mostrarConferenciaExcel, tipoConferenciaExcel]);

    const hojeSistema = new Date();
    const hojeReferencia = hojeSistema.toISOString().slice(0, 10);
    const fimAnaliseComparativo =
  hojeReferencia < fimMes ? hojeReferencia : fimMes;
    const diaAtual = hojeSistema.getDate();

    const ultimoDiaMes = new Date(
      hojeSistema.getFullYear(),
      hojeSistema.getMonth() + 1,
      0
    ).getDate();

    function dataBR(data) {
      if (!data || !data.includes("-")) return data || "";
      const [ano, mes, dia] = data.split("-");
      return `${dia}/${mes}/${ano}`;
    }

    function dentroDoPeriodo(data) {
      if (!data) return false;
      return data >= inicioMes && data <= fimMes;
    }

    function dataValida(data) {
      if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;

      const teste = new Date(data + "T00:00:00");

      return !Number.isNaN(teste.getTime()) && teste.getFullYear() === Number(data.slice(0,4)) && teste.getMonth()+1 === Number(data.slice(5,7)) && teste.getDate() === Number(data.slice(8,10));
    }

    function dataSegura(data, fallback = hojeReferencia) {
      return dataValida(data) ? data : fallback;
    }

    function adicionarDias(dataBase, dias) {
      const base = dataSegura(dataBase);
      const data = new Date(base + "T00:00:00");

      data.setDate(data.getDate() + dias);

      if (Number.isNaN(data.getTime())) {
        return dataSegura("");
      }

      return data.toISOString().slice(0, 10);
    }

    function adicionarDiasUteis(dataBase, diasUteis) {
      const base = dataSegura(dataBase);
      const data = new Date(base + "T00:00:00");

      let adicionados = 0;

      while (adicionados < diasUteis) {
        data.setDate(data.getDate() + 1);

        const diaSemana = data.getDay();

        if (diaSemana !== 0 && diaSemana !== 6) {
          adicionados += 1;
        }
      }

      return data.toISOString().slice(0, 10);
    }

    function normalizarTexto(texto) {
      return String(texto || "")
        .toUpperCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    }
function valorExcelParaNumero(valor) {
  let v=String(valor??'').replace(/R\$/gi,'').replace(/\s/g,'').trim();
  if(v==='-')return 0;
  if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');
  else if(/^\d{1,3}(\.\d{3})+$/.test(v))v=v.replace(/\./g,'');
  if(!/^-?\d+(\.\d{1,2})?$/.test(v)||!Number.isFinite(Number(v)))throw Error(`Valor inválido na tabela: ${valor}. Confira a coluna VALOR.`);
  return Number(v);
}

function cabecalhoExcel(texto) {
  return normalizarTexto(texto).replace(/[^A-Z0-9]/g, "");
}

function valorReal(texto) {
  const valor = normalizarTexto(texto).trim();

  return (
    valor &&
    valor !== "NAO CONSTA" &&
    valor !== "N/A" &&
    valor !== "-"
  );
}

function ordenarNomeConferencia(chaves) {
  const i=chaves.indexOf("proprietario");
  if(chaves.includes("cpf")) { if(i>=0) chaves.splice(i,1); chaves.splice(chaves.indexOf("cpf"),0,"proprietario"); }
}
function lerTabelaConferencia(textoColado, tipo = "entradas") {
  const linhas = String(textoColado || "").split(/\r?\n/).filter((linha) => linha.trim());
  if (linhas.length < 2) throw new Error("Cole o cabeçalho e pelo menos uma linha do Excel.");
  const h=linhas.findIndex(l=>{const c=l.split("\t").map(cabecalhoExcel);return (c.includes("VALOR")||c.includes("VALORSAIDA"))&&(c.includes("DATA")||c.includes("DIASAIDA")||c.includes("DATASAIDA"));});
  if(h<0) throw Error("Cole a tabela incluindo os cabeçalhos DATA e VALOR.");
  const cabecalhos = linhas[h].split("\t").map(cabecalhoExcel);
  const indice = (...nomes) => nomes.map(n => cabecalhos.indexOf(cabecalhoExcel(n))).find(i => i >= 0) ?? -1;
  const colunas = tipo === "saidas" ? {
    data: indice("DIA SAIDA", "DIA SAÍDA", "DATA", "DATA SAIDA"),
    conta: indice("CONTA"), tipoSaida: indice("TIPO SAIDA", "TIPO SAÍDA", "TIPO"),
    categoria: indice("CENTRO DE CUSTO", "CATEGORIA", "CATEGORIA SAIDA"),
    formaPagamento: indice("FORMA DE PAGAMENTO SAIDA", "FORMA DE PAGAMENTO SAÍDA", "PAGO VIA", "FORMA DE PAGAMENTO"),
    valor: indice("VALOR SAIDA", "VALOR SAÍDA", "VALOR"),
    observacao: indice("OBSERVAÇÃO", "OBSERVACAO", "OBS"),
    status: indice("STATUS"),
  } : {
    data: indice("DATA"), tipo: indice("TIPO"), cliente: indice("CLIENTE"),
    produto: indice("SERVIÇO", "SERVICO", "PRODUTO"), placa: indice("PLACA"),
    renavan: indice("RENAVAN"), processo: indice("PROCESSO"),
    proprietario: indice("PROPRIETÁRIO", "PROPRIETARIO", "NOME", "NOME DO PROPRIETÁRIO", "NOME DO PROPRIETARIO", "NOME COMPLETO"), cpf: indice("CPF"),
    chassi: indice("CHASSI"), valor: indice("VALOR"), status: indice("STATUS"),
    formaPagamento: indice("PAGO VIA", "FORMA DE PAGAMENTO", "PAGAMENTO"),
    diaPago: indice("PAGO DIA", "DIA PAGO", "DATA PAGAMENTO"),
    categoriaPlaca: indice("CATEGORIA", "CATEGORIA PLACA"),
    observacao: indice("OBSERVAÇÃO", "OBSERVACAO", "OBS"),
  };
  if (colunas.data < 0 || colunas.valor < 0) throw new Error("O Excel precisa conter DATA (ou DIA SAÍDA) e VALOR.");
  const pegar = (celulas, posicao) => posicao >= 0 ? String(celulas[posicao] || "").trim() : "";
  const converterData = (texto) => {
    const valor = String(texto || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(valor)) {
      const [d,m,a] = valor.split("/"); return `${a}-${m.padStart(2,"0")}-${d.padStart(2,"0")}`;
    }
    return valor;
  };
  return {
    colunasPresentes: Object.keys(colunas).filter((chave) => colunas[chave] >= 0),
    linhas: linhas.slice(h+1).map((linha, posicao) => {
      const celulas = linha.split("\t");
      const item = { linhaExcel: posicao + h + 2 };
      Object.entries(colunas).forEach(([chave, idx]) => {
        const valor = pegar(celulas, idx);
        item[chave] = chave === "valor" ? valorExcelParaNumero(valor)
          : ["data", "diaPago"].includes(chave) ? converterData(valor) : valor;
      });
      return item;
    }),
  };
}

function compararRegistrosConferencia(linhasExcel, registrosSistema, colunasPresentes, tipo) {
  if(tipo === "saidas") return compararSaidasFinanceiras(linhasExcel,registrosSistema,colunasPresentes,recorrencias,moeda);
  const normal = (v) => normalizarTexto(v).trim().replace(/\s+/g, " ");
  const soDigitos = (v) => String(v ?? "").replace(/\D/g, "");
  const campo = (registro, chave) => {
    if (chave === "diaPago") return tipo === "entradas" ? dataRecebimentoEntrada(registro) : registro.diaPago || registro.dataPagamento || "";
    if (chave === "categoriaPlaca") return registro.categoriaPlaca || "";
    return registro[chave] ?? "";
  };
  const financeiros = new Set(["valor", "status", "formaPagamento", "diaPago", "data"]);
  const rotulos = {
    data:"Data", tipo:"Tipo", cliente:"Cliente", produto:"Serviço", placa:"Placa",
    renavan:"Renavan", processo:"Processo", proprietario:"Proprietário", cpf:"CPF",
    chassi:"Chassi", valor:"Valor", status:"Status", formaPagamento:"Pagamento",
    diaPago:"Pago dia", categoriaPlaca:"Categoria", observacao:"Observação",
    conta:"Conta", tipoSaida:"Tipo de saída", categoria:"Centro de custo",
  };
  const iguais = (a,b,chave) => {
    if (chave === "valor") return Math.abs(Number(a || 0) - Number(b || 0)) < 0.009;
    if (["cpf", "renavan"].includes(chave)) return soDigitos(a) === soDigitos(b);
    if (chave === "status") {
      const status = (v) => { const t = normal(v); return t.includes("PAGO") || t.includes("RECEBIDO") || t.includes("QUITADO") ? "PAGO" : t.includes("ABERTO") || t.includes("PENDENTE") || t.includes("FATURADO") ? "PENDENTE" : t; };
      return status(a) === status(b);
    }
    if (chave === "formaPagamento") {
      const forma = (v) => { const t = normal(v); if (t.includes("PIX")) return "PIX"; if (t.includes("CREDITO")) return "CREDITO"; if (t.includes("DEBITO")) return "DEBITO"; if (t.includes("DINHEIRO")) return "DINHEIRO"; if (t.includes("NOTA") || t.includes("FATURADO")) return "FATURADO"; return t; };
      return forma(a) === forma(b);
    }
    return normal(a) === normal(b);
  };
  // Pareamento um a um: usa identificadores e outros campos; valor não é chave, pois precisa detectar alterações.
  const usados = new Set();
  const detalhes = linhasExcel.map((excel) => {
    let melhor = -1, maior = -Infinity;
    registrosSistema.forEach((sistema, i) => {
      if (usados.has(i)) return;
      let pontos = 0;
      if (excel.data && iguais(excel.data, sistema.data, "data")) pontos += 20;
      else pontos -= 25;
      if (tipo === "entradas") {
        if (excel.processo && sistema.processo && iguais(excel.processo,sistema.processo,"processo")) pontos += 100;
        if (excel.placa && sistema.placa && iguais(excel.placa,sistema.placa,"placa")) pontos += 55;
        if (soDigitos(excel.cpf).length === 11 && soDigitos(excel.cpf) === soDigitos(sistema.cpf)) pontos += 35;
        if (excel.cliente && sistema.cliente && iguais(excel.cliente,sistema.cliente,"cliente")) pontos += 15;
        if (excel.produto && sistema.produto && iguais(excel.produto,sistema.produto,"produto")) pontos += 8;
      } else {
        if (excel.conta && sistema.conta && iguais(excel.conta,sistema.conta,"conta")) pontos += 45;
        if (excel.tipoSaida && sistema.tipoSaida && iguais(excel.tipoSaida,sistema.tipoSaida,"tipoSaida")) pontos += 25;
        if (excel.categoria && sistema.categoria && iguais(excel.categoria,sistema.categoria,"categoria")) pontos += 10;
      }
      if (iguais(excel.valor,sistema.valor,"valor")) pontos += 10;
      if (pontos > maior) { maior = pontos; melhor = i; }
    });
    if (melhor < 0 || maior < 20) return { excel, situacao:"vermelho", titulo:"Registro do Excel não localizado no sistema", diferencas:[] };
    usados.add(melhor);
    const sistema = registrosSistema[melhor];
    const diferencas = colunasPresentes.filter((chave) => {
      if (tipo === "saidas" && chave === "status" && !sistema.status) return false;
      return !iguais(excel[chave], campo(sistema,chave), chave);
    }).map((chave) => ({
      chave, nome: rotulos[chave] || chave,
      excel: chave === "valor" ? moeda.format(excel[chave]) : String(excel[chave] ?? "") || "(vazio)",
      sistema: chave === "valor" ? moeda.format(campo(sistema,chave)) : String(campo(sistema,chave)) || "(vazio)",
      gravidade: financeiros.has(chave) ? "vermelho" : "amarelo",
    }));
    return { excel, sistema, situacao: diferencas.some(d=>d.gravidade === "vermelho") ? "vermelho" : diferencas.length ? "amarelo" : "verde", diferencas };
  });
  registrosSistema.forEach((sistema,i) => { if (!usados.has(i)) detalhes.push({sistema, situacao:"vermelho", titulo:"Registro do sistema não localizado no Excel", diferencas:[]}); });
  return detalhes;
}

function statusConferencia(status, diaPago = "") {
  const texto = normalizarTexto(status);

  if (
    diaPago ||
    texto.includes("PAGO") ||
    texto.includes("RECEBIDO") ||
    texto.includes("QUITADO")
  ) {
    return "Pago";
  }

  return "Pendente";
}

function destinoConferencia(formaPagamento, status, diaPago = "") {
  const forma = normalizarTexto(formaPagamento);
  const situacao = statusConferencia(status, diaPago);

  if (situacao === "Pendente") {
    return "Faturado";
  }

  if (
    forma.includes("DINHEIRO") ||
    forma.includes("CHEQUE") ||
    forma.includes("CAIXA")
  ) {
    return "Caixa";
  }

  if (
    forma.includes("PIX") ||
    forma.includes("DEBITO") ||
    forma.includes("CREDITO") ||
    forma.includes("DEPOSITO") ||
    forma.includes("TRANSFERENCIA") ||
    forma.includes("BANCO")
  ) {
    return "Banco";
  }

  if (
    forma.includes("FATURADO") ||
    forma.includes("NOTA") ||
    forma.includes("BOLETO") ||
    forma.includes("PRAZO")
  ) {
    return diaPago ? "Banco" : "Faturado";
  }

  return destinoDinheiro(formaPagamento) === "Caixa"
    ? "Caixa"
    : "Banco";
}

function criarResumoDia(data) {
  return {
    data,
    quantidade: 0,
    valorTotal: 0,

    quantidadePagos: 0,
    valorPago: 0,

    quantidadePendentes: 0,
    valorPendente: 0,

    quantidadeCaixa: 0,
    valorCaixa: 0,

    quantidadeBanco: 0,
    valorBanco: 0,

    quantidadeFaturado: 0,
    valorFaturado: 0,
  };
}

function adicionarAoResumo(resumo, item, origem) {
  const valor = Number(item.valor || 0);
  const diaPago =
    origem === "excel"
      ? item.diaPago || ""
      : dataRecebimentoEntrada(item) || "";

  const situacao = statusConferencia(
    item.status,
    diaPago
  );

  const destino = destinoConferencia(
    item.formaPagamento,
    item.status,
    diaPago
  );

  resumo.quantidade += 1;
  resumo.valorTotal += valor;

  if (situacao === "Pago") {
    resumo.quantidadePagos += 1;
    resumo.valorPago += valor;
  } else {
    resumo.quantidadePendentes += 1;
    resumo.valorPendente += valor;
  }

  if (destino === "Caixa") {
    resumo.quantidadeCaixa += 1;
    resumo.valorCaixa += valor;
  }

  if (destino === "Banco") {
    resumo.quantidadeBanco += 1;
    resumo.valorBanco += valor;
  }

  if (destino === "Faturado") {
    resumo.quantidadeFaturado += 1;
    resumo.valorFaturado += valor;
  }
}

function resumirPorDia(lista, origem) {
  const mapa = {};

  lista.forEach((item) => {
    if (!item.data) return;

    if (!mapa[item.data]) {
      mapa[item.data] = criarResumoDia(item.data);
    }

    adicionarAoResumo(mapa[item.data], item, origem);
  });

  return mapa;
}

function compararNumero(
  divergencias,
  nome,
  valorExcel,
  valorSistema,
  tipo = "quantidade"
) {
  const excel = Number(valorExcel || 0);
  const sistema = Number(valorSistema || 0);

  if (Math.abs(excel - sistema) <= 0.009) return;

  divergencias.push({
    nome,
    excel:
      tipo === "valor"
        ? moeda.format(excel)
        : excel,
    sistema:
      tipo === "valor"
        ? moeda.format(sistema)
        : sistema,
  });
}

function compararResumoDia(excel, sistema) {
  const divergencias = [];

  compararNumero(
    divergencias,
    "Quantidade de lançamentos",
    excel.quantidade,
    sistema.quantidade
  );

  compararNumero(
    divergencias,
    "Valor total",
    excel.valorTotal,
    sistema.valorTotal,
    "valor"
  );

  compararNumero(
    divergencias,
    "Quantidade paga",
    excel.quantidadePagos,
    sistema.quantidadePagos
  );

  compararNumero(
    divergencias,
    "Valor pago",
    excel.valorPago,
    sistema.valorPago,
    "valor"
  );

  compararNumero(
    divergencias,
    "Quantidade pendente",
    excel.quantidadePendentes,
    sistema.quantidadePendentes
  );

  compararNumero(
    divergencias,
    "Valor pendente",
    excel.valorPendente,
    sistema.valorPendente,
    "valor"
  );

  compararNumero(
    divergencias,
    "Quantidade no Caixa",
    excel.quantidadeCaixa,
    sistema.quantidadeCaixa
  );

  compararNumero(
    divergencias,
    "Valor no Caixa",
    excel.valorCaixa,
    sistema.valorCaixa,
    "valor"
  );

  compararNumero(
    divergencias,
    "Quantidade no Banco",
    excel.quantidadeBanco,
    sistema.quantidadeBanco
  );

  compararNumero(
    divergencias,
    "Valor no Banco",
    excel.valorBanco,
    sistema.valorBanco,
    "valor"
  );

  compararNumero(
    divergencias,
    "Quantidade faturada",
    excel.quantidadeFaturado,
    sistema.quantidadeFaturado
  );

  compararNumero(
    divergencias,
    "Valor faturado",
    excel.valorFaturado,
    sistema.valorFaturado,
    "valor"
  );

  return divergencias;
}

const [selecionadosSync, setSelecionadosSync] = useState([]);
const [vinculosEscolhidos,setVinculosEscolhidos] = useState({});
function pedidoConferencia(item,acao) {
 return {acao,excel:item.excel,colunas:resultadoConferenciaExcel.colunasPresentes,antes:item.sistema,id:crypto.randomUUID(),operacaoId:crypto.randomUUID()};
}
async function aplicarSaidaExcel(item,acao) {
 const r=resultadoConferenciaExcel;
 if(!r||r.primeiraData!==inicioMes||r.ultimaData!==fimMes)return alert("Refaça a conferência no período atual.");
 if(!podeOperarSistema||operandoConferencia)return;
 const e=item.excel, n=item.sistema;
 if(!window.confirm(acao==='adicionar'?`Adicionar saída de ${e.conta}, ${moeda.format(e.valor)}, em ${dataBR(e.data)}? Confira se não corresponde a uma saída existente com outro nome.`:`Usar os dados do Excel para ${n.conta}?\nData: ${n.data} → ${e.data}\nValor: ${moeda.format(n.valor)} → ${moeda.format(e.valor)}\nPagamento: ${n.formaPagamento} → ${e.formaPagamento}\nA conta a pagar vinculada, se houver, será atualizada junto.`))return;
 const novo=await ajustarSaidaConferencia(pedidoConferencia(item,acao));
 if(novo){atualizarCacheConferencia({ultimaSync:[]});executarConferenciaExcel(novo.saidas);}
}
async function adicionarEntradaExcel(item) {
 const r=resultadoConferenciaExcel;
 if(!podeOperarSistema||operandoConferencia)return;
 if(!r||r.versaoConferencia!==3||r.primeiraData!==inicioMes||r.ultimaData!==fimMes)return alert("Refaça a conferência no período atual antes de importar.");
 const e=item.excel;
 const cartao=/DEBITO|CREDITO/.test(normalizarTexto(e.formaPagamento));
 if(!window.confirm(`Importar esta entrada?\nCliente: ${e.cliente}\nPlaca: ${e.placa}\nData: ${dataBR(e.data)}\nValor: ${moeda.format(e.valor)}\nStatus: ${e.status||'Pendente'}\nPagamento: ${e.formaPagamento}${cartao?'\nO repasse da maquininha ficará a receber; confirme o depósito na área de cartões.':''}`))return;
 const novo=await importarEntradaExcelConferencia({excel:e,id:crypto.randomUUID(),operacaoId:crypto.randomUUID(),clienteId:crypto.randomUUID()});
 if(novo){atualizarCacheConferencia({ultimaSync:[]});executarConferenciaExcel(novo.entradas);}
}
function vincularSaidaExcel(item,id) {
 const r=resultadoConferenciaExcel,n=r.detalhes.find(d=>!d.excel&&String(d.sistema?.id)===String(id))?.sistema;
 if(!n)return;
 const par={...compararParSaida(item.excel,n,r.colunasPresentes,recorrencias,moeda),grupo:item.grupo,grupoNome:item.grupoNome};
 const detalhes=r.detalhes.filter(d=>d!==item&&!(d.sistema&&String(d.sistema.id)===String(id)));
 detalhes.push(par);
 atualizarCacheConferencia({resultado:{...r,detalhes,resumos:r.resumos?.map(g=>({...g,divergencias:detalhes.filter(d=>d.grupo===g.id&&d.situacao!=="verde").length}))}});
 setSelecionadosSync([]);
}

const chaveSync = item => String(item.grupo || "periodo") + ":" + String(item.excel?.linhaExcel ?? "") + ":" + String(item.sistema?.id ?? "");
function motivoBloqueioSync(d, r, revisado = false) {
  const tipo=tipoConferenciaExcel, origem=tipo === "entradas" ? entradas : saidas;
  const norm=v=>normalizarTexto(v).trim();
  const e=d.excel,n=d.sistema;
  if(!e || !n || n.id == null || !d.diferencas?.length) return "Registro sem correspondência segura";
  const atual=origem.find(x=>x.id===n.id);
  if(!atual || JSON.stringify(atual)!==JSON.stringify(n)) return "Registro alterado após conferência";
  if(tipo==='saidas'){
    if((atual.origemEntradaCartaoId||atual.saidaTaxaCartaoId)&&d.diferencas.some(x=>['data','valor','formaPagamento','status'].includes(x.chave)))return "Ajuste esta taxa na área de cartões, em Editar recebimento.";
    return "";
  }
  const vinculado=!!(atual.relacaoPagaId || atual.recebimentoCartaoConfirmado || atual.saidaTaxaCartaoId || atual.origemEntradaCartaoId || atual.contaId || contas.some(c=>c.saidaGeradaId && String(c.saidaGeradaId)===String(atual.id)));
  const cadastrais=["cliente","tipo","produto","placa","cpf","processo","renavan","chassi","proprietario","categoriaPlaca","observacao","conta","tipoSaida","categoria"];
  if(revisado && vinculado && d.diferencas.some(x=>!cadastrais.includes(x.chave))) return "Registro vinculado: alterações de valor, data ou pagamento exigem edição na origem financeira";
  const identidade=x=>tipo === "entradas" ? (e.processo && norm(e.processo)===norm(x.processo)) || (e.placa && norm(e.placa)===norm(x.placa)) : e.conta && norm(e.conta)===norm(x.conta) && e.data===x.data;
  if(!revisado && (!identidade(atual) || origem.filter(identidade).length!==1 || r.detalhes.filter(x=>x.excel && identidade(x.excel)).length!==1)) return "Identificação ambígua ou duplicada";
  if(!revisado && vinculado) return "Vínculo financeiro protegido";
  const campos=d.diferencas.filter(x=>["data","placa","cpf","processo","renavan","chassi","valor"].includes(x.chave));
  if(!revisado && campos.length) return "Revisão manual: "+campos.map(x=>x.nome).join(", ");
  const pago=e.diaPago || (r.colunasPresentes.includes("diaPago") ? "" : atual.diaPago);
  if(pago && (!dataValida(pago) || pago < (e.data || atual.data))) return "Data de pagamento inválida ou anterior à venda";
  return "";
}
async function sincronizarExcel(apenasSelecionados = false, itemUnico = null) {
  if (!podeOperarSistema) return;
  const r = resultadoConferenciaExcel;
  if (!r || r.primeiraData !== inicioMes || r.ultimaData !== fimMes) return alert("Refaça a conferência no período atual.");
  if (tipoConferenciaExcel === "entradas" && r.versaoRecorteAntigos !== 2) return alert("Refaça a conferência para aplicar o recorte corrigido dos recebimentos antigos.");
  if(r.versaoConferencia!==3)return alert("Refaça a conferência para aplicar as regras atualizadas.");
  const tipo = tipoConferenciaExcel;
  const origem = tipo === "entradas" ? entradas : saidas;
  const setter = tipo === "entradas" ? setEntradas : setSaidas;
  const norm = v => normalizarTexto(v).trim();
  const candidatos = r.detalhes.filter(d => d.situacao !== "verde" && (itemUnico ? chaveSync(d)===chaveSync(itemUnico) : !apenasSelecionados || selecionadosSync.includes(chaveSync(d))));
  if(tipo==='saidas') {
    const pares=candidatos.filter(d=>d.excel&&d.sistema&&!motivoBloqueioSync(d,r,true));
    if(!pares.length)return alert("Selecione registros com correspondência. Use Adicionar às saídas ou Vincular nas linhas sem correspondência.");
    if(!window.confirm(`Atualizar ${pares.length} saída(s) com Excel e respectivas contas vinculadas? Revise valores, datas e pagamentos antes de confirmar.`))return;
    const novo=await ajustarSaidaConferencia({acao:'lote',pedidos:pares.map(d=>pedidoConferencia(d,'corrigir'))});
    if(novo){atualizarCacheConferencia({ultimaSync:[]});executarConferenciaExcel(novo.saidas);}
    return;
  }
  const mudancas = [];
  let ignorados = 0;
  for (const d of candidatos) {
    if(motivoBloqueioSync(d,r,apenasSelecionados)) { ignorados++; continue; }
    const e=d.excel, atual=origem.find(x=>x.id===d.sistema.id);
    const novo = {...atual};
    let valido = true;
    for (const dif of d.diferencas) {
      const k = dif.chave;
      if (!k || !r.colunasPresentes.includes(k) || !Object.prototype.hasOwnProperty.call(e,k)) { valido=false; break; }
      let v = e[k];
      if (k === "status") { const t=norm(v); if (["PAGO","RECEBIDO","QUITADO"].includes(t)) v="Pago"; else if (["PENDENTE","EM ABERTO","ABERTO","FATURADO"].includes(t)) v="Pendente"; else { valido=false; break; } }
      if (k === "formaPagamento") { const opcoes = tipo === "entradas" ? formasPagamento : ["Banco","Caixa",...formasPagamento]; const t=norm(v); v=opcoes.find(x=>norm(x)===t) || (tipo === "entradas" && ["NOTA","FATURADO"].includes(t) ? "Nota / Faturado" : ""); if (!v) { valido=false; break; } }
      if ((k === "data" || k === "diaPago") && v && !dataValida(v)) { valido=false; break; }
      if (k === "valor" && (!Number.isFinite(v) || v < 0)) { valido=false; break; }
      novo[k]=v;
      if (k === "diaPago" && Object.prototype.hasOwnProperty.call(novo,"dataPagamento")) novo.dataPagamento=v;
    }
    if (tipo === "entradas" && novo.status === "Pago" && (!novo.diaPago || !dataValida(novo.diaPago) || novo.formaPagamento === "Nota / Faturado")) valido=false;
    if (tipo === "entradas" && novo.status === "Pendente" && novo.diaPago) valido=false;
    if (!valido) { ignorados++; continue; }
    if(mudancas.some(m=>String(m.antes.id)===String(atual.id))) return alert("Duas linhas selecionadas apontam para o mesmo registro do Nexora. Selecione apenas uma delas.");
    mudancas.push({antes:atual,depois:novo});
  }
  if (!mudancas.length) return alert(`Nenhum registro seguro para atualizar. ${ignorados} ignorado(s). Refaça a conferência se necessário.`);
  const revisao=apenasSelecionados ? "Você confirmou a correspondência entre cada linha do Excel e o registro Nexora exibido.\n"+mudancas.map(m=>`${m.antes.id}: ${m.antes.conta || m.antes.placa || m.antes.cliente || "Registro"} → ${m.depois.conta || m.depois.placa || m.depois.cliente || "Registro"}`).join("\n")+"\n\n" : "";
  if (!window.confirm(revisao+`Atualizar ${mudancas.length} registro(s) com os dados do Excel? ${ignorados} serão ignorados por segurança. Nenhum registro será criado ou excluído.`)) return;
  const mapa = new Map(mudancas.map(m=>[m.antes.id,m.depois]));
  const novos = origem.map(x=>mapa.get(x.id)||x);
  setter(old=>old.map(x=>mapa.get(x.id)||x));
  mudancas.forEach(m=>registrarAlteracao?.({tipo:"Alteração",modulo:tipo === "entradas" ? "Entradas" : "Saídas",descricao:"Sincronização com Excel",itemId:m.antes.id,valorAntigo:m.antes,valorNovo:m.depois}));
  atualizarCacheConferencia({ultimaSync:mudancas});
  setSelecionadosSync([]);
  executarConferenciaExcel(novos);
  alert(`${mudancas.length} atualizado(s). ${ignorados} ignorado(s). Confira o resultado.`);
}
function desfazerSyncExcel() {
  if (!podeOperarSistema) return;
  const mudancas=cacheRef.current[tipoConferenciaExcel]?.ultimaSync || [];
  const origem=tipoConferenciaExcel === "entradas" ? entradas : saidas;
  const setter=tipoConferenciaExcel === "entradas" ? setEntradas : setSaidas;
  if (!mudancas.length) return;
  if (mudancas.some(m=>JSON.stringify(origem.find(x=>x.id===m.depois.id))!==JSON.stringify(m.depois))) return alert("Há registros alterados após a sincronização. Desfazer bloqueado para não perder alterações.");
  if (!window.confirm(`Desfazer a última sincronização de ${mudancas.length} registro(s)?`)) return;
  const mapa=new Map(mudancas.map(m=>[m.antes.id,m.antes]));
  setter(old=>old.map(x=>mapa.get(x.id)||x));
  mudancas.forEach(m=>registrarAlteracao?.({tipo:"Alteração",modulo:tipoConferenciaExcel === "entradas" ? "Entradas" : "Saídas",descricao:"Desfazer sincronização Excel",itemId:m.antes.id,valorAntigo:m.depois,valorNovo:m.antes}));
  atualizarCacheConferencia({ultimaSync:[]});
  executarConferenciaExcel(origem.map(x=>mapa.get(x.id)||x));
}
function construirConferenciaIntegrada(tabela, origem, inicio, fim) {
  const entrada=tipoConferenciaExcel === "entradas";
  if(entrada && !tabela.colunasPresentes.includes("diaPago")) throw Error("Inclua a coluna PAGO DIA para conferir também os recebimentos antigos ao colar a tabela completa.");
  const dentro=data=>!!data && data>=inicio && data<=fim;
  const antigoExcel=e=>!!e.data && e.data<inicio && dentro(e.diaPago) && ehVendaReal(e);
  const doPeriodo=e=>dentro(e.data);
  const antigosExcel=entrada?tabela.linhas.filter(antigoExcel):[];
  // O recorte é exatamente o da lista de antigos recebidos no período.
  const antigoSistema=e=>entrada && !!e.data && e.data<inicio && ehVendaReal(e) && dentro(dataRecebimentoEntrada(e));
  const grupos=[{id:"periodo",nome:entrada?"Entradas do período":"Saídas do período",excel:tabela.linhas.filter(doPeriodo),sistema:origem.filter(doPeriodo)}];
  if(entrada)grupos.push({id:"antigos",nome:"Recebimentos antigos",excel:antigosExcel,sistema:origem.filter(antigoSistema)});
  const detalhes=[],resumos=[];
  for(const g of grupos){
    const lista=compararRegistrosConferencia(g.excel,g.sistema,tabela.colunasPresentes,tipoConferenciaExcel).map(d=>({...d,grupo:g.id,grupoNome:g.nome}));
    const total=itens=>itens.reduce((s,e)=>s+Math.round(Number(e.valor||0)*100),0)/100;
    detalhes.push(...lista);
    resumos.push({id:g.id,nome:g.nome,totalExcel:g.excel.length,totalSistema:g.sistema.length,valorExcel:total(g.excel),valorSistema:total(g.sistema),divergencias:lista.filter(d=>d.situacao!=="verde").length});
  }
  return {versaoConferencia:3,detalhes,resumos,integracaoAntigos:entrada,versaoRecorteAntigos:2,ignoradas:tabela.linhas.filter(e=>!doPeriodo(e)&&!(entrada&&antigoExcel(e))).length,totalExcel:resumos.reduce((s,g)=>s+g.totalExcel,0),totalSistema:resumos.reduce((s,g)=>s+g.totalSistema,0),totais:{excel:resumos.reduce((s,g)=>s+g.valorExcel,0),sistema:resumos.reduce((s,g)=>s+g.valorSistema,0)}};
}
function executarConferenciaExcel(origemAtual = null) {
  guardarPosicaoConferencia();
  try {
    const tabela = lerTabelaConferencia(textoConferenciaExcel, tipoConferenciaExcel);
    // Usa o período financeiro configurado no Dashboard, não as datas extremas do Excel.
    const primeiraData = inicioMes;
    const ultimaData = fimMes;
    if (!primeiraData || !ultimaData || primeiraData > ultimaData) {
      throw new Error("Período financeiro inválido. Confira as datas do Dashboard.");
    }
    const origem = Array.isArray(origemAtual) ? origemAtual : tipoConferenciaExcel === "entradas" ? entradas : saidas;
    const integrado = construirConferenciaIntegrada(tabela,origem,primeiraData,ultimaData);
    atualizarCacheConferencia({resultado:{...integrado, primeiraData, ultimaData, colunasPresentes:tabela.colunasPresentes, salvoEm:new Date().toISOString() }});
    setSelecionadosSync([]);
    setVinculosEscolhidos({});
  } catch (erro) {
    posicaoConferenciaRef.current = null;
    alert(erro.message || "Não foi possível conferir a tabela.");
  }
}
    function ehDebito(formaPagamento) {
      const forma = normalizarTexto(formaPagamento);
      return forma.includes("DEBITO");
    }

    function ehCredito(formaPagamento) {
      const forma = normalizarTexto(formaPagamento);
      return forma.includes("CREDITO");
    }

    function ehCartaoBanco(formaPagamento) {
      return ehDebito(formaPagamento) || ehCredito(formaPagamento);
    }

    function dataLiquidacaoEntrada(entrada) {
    if (entrada?.recebimentoCartaoConfirmado) {
      return entrada.dataRecebimentoCartao || "";
    }

    return "";
  }

    function calcularVariacao(atual, anterior) {
      if (!anterior || anterior <= 0) return atual > 0 ? 100 : 0;
      return ((atual - anterior) / anterior) * 100;
    }

    function corVariacao(valor) {
      if (valor > 0) return "#22c55e";
      if (valor < 0) return "#ef4444";
      return "#94a3b8";
    }

    function textoVariacao(valor) {
      const numero = Number(valor || 0);
      const sinal = numero > 0 ? "+" : "";
      return `${sinal}${numero.toFixed(1)}%`;
    }

    function ehInjecaoOuAporte(item) {
      const texto = normalizarTexto(
        [
          item?.tipo,
          item?.produto,
          item?.processo,
          item?.cliente,
          item?.observacao,
        ].join(" ")
      );

      return (
        texto.includes("INJECAO") ||
        texto.includes("APORTE") ||
        texto.includes("CAPITAL")
      );
    }

    function somarEntradasPeriodo(inicio, fim) {
      return entradas
        .filter((entrada) => entrada.data >= inicio && entrada.data <= fim)
        .filter((entrada) => !ehInjecaoOuAporte(entrada))
        .reduce((soma, entrada) => soma + Number(entrada.valor || 0), 0);
    }

    function confirmarFechamentoMes() {
      const confirmar = window.confirm(
        `Deseja fechar o mês financeiro de ${dataBR(inicioMes)} até ${dataBR(
          fimMes
        )}?\n\nEssa ação salvará uma foto dos indicadores atuais no histórico.`
      );

      if (!confirmar) return;

      fecharMesFinanceiro();
      window.alert("Mês financeiro salvo no histórico com sucesso.");
    }

    const fimAnalise =
      fechamentoProvavel && fechamentoProvavel >= inicioMes
        ? fechamentoProvavel
        : fimMes;

    const fimPeriodoSeguro = dataSegura(fimAnalise, hojeReferencia);
    const inicioPeriodoSeguro = dataSegura(inicioMes, hojeReferencia);

    const dataFinalDecorrida =
      hojeReferencia > fimPeriodoSeguro ? fimPeriodoSeguro : hojeReferencia;

    const diasTotaisPeriodo = Math.max(
      1,
      Math.floor(
        (new Date(fimPeriodoSeguro + "T00:00:00") -
          new Date(inicioPeriodoSeguro + "T00:00:00")) /
          (1000 * 60 * 60 * 24)
      ) + 1
    );

    const diasDecorridosPeriodo = Math.max(
      1,
      Math.floor(
        (new Date(dataFinalDecorrida + "T00:00:00") -
          new Date(inicioPeriodoSeguro + "T00:00:00")) /
          (1000 * 60 * 60 * 24)
      ) + 1
    );

    const cartoesLiquidados = entradas
      .filter((entrada) => entrada.status === "Pago")
      .filter((entrada) => !ehInjecaoOuAporte(entrada))
      .filter((entrada) => ehCartaoBanco(entrada.formaPagamento))
      .map((entrada) => {
        const dataPagamento = dataRecebimentoEntrada(entrada);
        const dataLiquidacao = dataLiquidacaoEntrada(entrada);

        return {
          ...entrada,
          dataPagamento,
          dataLiquidacao,
          valorNumerico: Number(entrada.valor || 0),
        };
      })
      .filter((entrada) => entrada.dataLiquidacao);

    const cartoesPendentesLiquidacao = entradas
    .filter((entrada) => entrada.status === "Pago" || entrada.status === "Pendente")
    .filter((entrada) => !ehInjecaoOuAporte(entrada))
    .filter((entrada) => ehCartaoBanco(entrada.formaPagamento))
    .filter((entrada) => !entrada.historicoCartaoOculto)
    .map((entrada) => ({
      ...entrada,
      dataPagamento: dataRecebimentoEntrada(entrada) || entrada.data,
      valorNumerico: Number(entrada.valor || 0),
    }));

    const proximoDiaUtil = adicionarDiasUteis(hojeReferencia, 1);

    const cartoesAReceberHoje = cartoesLiquidados.filter(
      (entrada) => entrada.dataLiquidacao === hojeReferencia
    );

    const cartoesAReceberAmanha = cartoesLiquidados.filter(
      (entrada) => entrada.dataLiquidacao === proximoDiaUtil
    );

    const cartoesAReceberProximosDias = cartoesLiquidados.filter(
      (entrada) => entrada.dataLiquidacao > proximoDiaUtil
    );
  const mesesCartoesPendentes = [
    ...new Set(
      cartoesPendentesLiquidacao.map((entrada) =>
        String(entrada.dataPagamento || entrada.data || "").slice(0, 7)
      )
    ),
  ].sort();

  const cartoesFiltrados = mesCartoesFiltro
    ? cartoesPendentesLiquidacao.filter(
        (entrada) =>
          String(entrada.dataPagamento || entrada.data || "").slice(0, 7) ===
          mesCartoesFiltro
      )
    : cartoesPendentesLiquidacao;
  const cartoesPendentesFiltrados = cartoesFiltrados.filter(x => !x.recebimentoCartaoConfirmado);
  const cartoesHistoricoFiltrados = cartoesFiltrados.filter(x => x.recebimentoCartaoConfirmado);
    const valorCartoesAReceberHoje = cartoesPendentesLiquidacao
    .filter((entrada) => !entrada.recebimentoCartaoConfirmado)
    .reduce((soma, entrada) => soma + Number(entrada.valor || 0), 0);

  const quantidadeCartoesPendentes = cartoesPendentesLiquidacao.filter(
  (entrada) => !entrada.recebimentoCartaoConfirmado
).length;

const valorRecebidoHoje = cartoesAReceberHoje.reduce(
  (soma, entrada) =>
    soma + Number(entrada.valorLiquidoRecebido || entrada.valor || 0),
  0
);

const quantidadeRecebidosHoje = cartoesAReceberHoje.length;

const valorCartoesAReceberAmanha = cartoesAReceberAmanha.reduce(
  (soma, entrada) =>
    soma + Number(entrada.valorLiquidoRecebido || entrada.valor || 0),
  0
);

const quantidadeCartoesAmanha = cartoesAReceberAmanha.length;

const valorCartoesAReceberProximosDias = cartoesAReceberProximosDias.reduce(
  (soma, entrada) =>
    soma + Number(entrada.valorLiquidoRecebido || entrada.valor || 0),
  0
);

    const cartoesPagosAntesELiquidadosNoPeriodo = entradas
  .filter((entrada) => {
    if (ehInjecaoOuAporte(entrada)) return false;
    if (!ehCartaoBanco(entrada.formaPagamento)) return false;
    if (!entrada.recebimentoCartaoConfirmado) return false;

    const vendaFoiDoPeriodoPassado =
      entrada.data && !dentroDoPeriodo(entrada.data);

    const liquidacaoFoiNoPeriodoAtual =
      entrada.dataRecebimentoCartao &&
      dentroDoPeriodo(entrada.dataRecebimentoCartao);

    return vendaFoiDoPeriodoPassado && liquidacaoFoiNoPeriodoAtual;
  })
  .reduce(
    (soma, entrada) => soma + Number(entrada.valor || 0),
    0
  );
    const bancoRealAjustado = Number(indicadores.tenhoNoBanco || 0);

    const fluxoCaixaDiario = (() => {
      const mapa = {};

      function criarDia(data) {
        if (!mapa[data]) {
          mapa[data] = {
            data,
            entradaBanco: 0,
            entradaCaixa: 0,
            saidaBanco: 0,
            saidaCaixa: 0,
            saldoBanco: 0,
            saldoCaixa: 0,
            saldoTotal: 0,
          };
        }
      }

      entradas.forEach((entrada) => {
        const dataRecebimento = dataRecebimentoEntrada(entrada);

        if (!dataRecebimento) return;
        if (entrada.status !== "Pago") return;

        const valor = Number(entrada.valor || 0);

        if (destinoDinheiro(entrada.formaPagamento) === "Caixa") {
          if (!dentroDoPeriodo(dataRecebimento)) return;

          criarDia(dataRecebimento);
          mapa[dataRecebimento].entradaCaixa += valor;
          return;
        }

        const dataBanco = dataLiquidacaoEntrada(entrada);

        if (!dentroDoPeriodo(dataBanco)) return;

        criarDia(dataBanco);
        mapa[dataBanco].entradaBanco += valor;
      });

      saidas.forEach((saida) => {
        if (!dentroDoPeriodo(saida.data)) return;

        criarDia(saida.data);

        const valor = Number(saida.valor || 0);

        if (destinoDinheiro(saida.formaPagamento) === "Caixa") {
          mapa[saida.data].saidaCaixa += valor;
        } else {
          mapa[saida.data].saidaBanco += valor;
        }
      });

      contas.forEach((conta) => {
        if (!dentroDoPeriodo(conta.vencimento)) return;
        if (statusConta(conta) !== "Pago") return;

        criarDia(conta.vencimento);
        mapa[conta.vencimento].saidaBanco += Number(conta.valor || 0);
      });

      let saldoBancoAcumulado = 0;
      let saldoCaixaAcumulado = 0;

      return Object.values(mapa)
        .sort((a, b) => a.data.localeCompare(b.data))
        .map((dia) => {
          const saldoBancoDia = dia.entradaBanco - dia.saidaBanco;
          const saldoCaixaDia = dia.entradaCaixa - dia.saidaCaixa;

          saldoBancoAcumulado += saldoBancoDia;
          saldoCaixaAcumulado += saldoCaixaDia;

          return {
            ...dia,
            saldoBanco: saldoBancoAcumulado,
            saldoCaixa: saldoCaixaAcumulado,
            saldoTotal: saldoBancoAcumulado + saldoCaixaAcumulado,
          };
        });
    })();

    const receitaOperacional =
      indicadores.faturamentoCompetencia || indicadores.entradaBruta || 0;

    const tiposForaDRE = [
    "Distribuição de Lucro",
    "Aporte de Capital",
    "Vale / Adiantamento",
    "Patrimonial",
    "Outros Não Operacionais",
  ];  

  const despesasOperacionais = saidas
    .filter((saida) => dentroDoPeriodo(saida.data))
    .filter((saida) => !tiposForaDRE.includes(saida.tipoSaida))
    .reduce((soma, saida) => soma + Number(saida.valor || 0), 0);
    const resultadoOperacional = receitaOperacional - despesasOperacionais;

    const margemOperacional =
      receitaOperacional > 0
        ? (resultadoOperacional / receitaOperacional) * 100
        : 0;

    const percentualMeta =
      metaMensal > 0 ? (receitaOperacional / metaMensal) * 100 : 0;

    const faltaMeta = metaMensal - receitaOperacional;

    const mediaNecessaria =
      faltaMeta > 0 ? faltaMeta / Math.max(ultimoDiaMes - diaAtual, 1) : 0;

    const projecaoMes =
      (receitaOperacional / diasDecorridosPeriodo) * diasTotaisPeriodo;

    const despesasPorCategoria = (() => {
      const mapa = {};

      saidas.forEach((saida) => {
        if (!dentroDoPeriodo(saida.data)) return;

        const categoria = saida.categoria || "Outros";
        mapa[categoria] = (mapa[categoria] || 0) + Number(saida.valor || 0);
      });

      return Object.entries(mapa)
        .map(([categoria, valor]) => ({ categoria, valor }))
        .sort((a, b) => b.valor - a.valor);
    })();

    const clientesTop = (rankingClientes || []).slice(0, 8);

    const contasPendentes = (dadosPeriodo?.contas || []).filter(
      (conta) => statusConta(conta) !== "Pago"
    );

    const totalClientesTop = clientesTop.reduce(
      (soma, cliente) => soma + cliente.valor,
      0
    );

    const diferencaFaturamentoCaixa =
      receitaOperacional -
      (indicadores.caixaRecebidoTotal || indicadores.recebidoTotal || 0);

    const entradasOperacionaisPeriodo = (dadosPeriodo?.entradas || []).filter(
      (entrada) => !ehInjecaoOuAporte(entrada)
    );

    const servicosRealizadosPeriodo = entradasOperacionaisPeriodo.length;

    const totalServicosGrafico = (servicosPorDia || []).reduce(
      (soma, item) => soma + Number(item.quantidade || 0),
      0
    );

    const recebimentosAntigosDetalhados = [
  ...(indicadores.recebimentosAntigosDetalhados || []),
].sort((a, b) =>
  String(b.diaPago || b.data).localeCompare(String(a.diaPago || a.data))
);

    const quantidadeRecebimentosAntigos = recebimentosAntigosDetalhados.length;

    const valorRecebimentosAntigos = recebimentosAntigosDetalhados.reduce(
      (soma, entrada) => soma + Number(entrada.valor || 0),
      0
    );

    async function exportarPDF() {
      const elemento = document.querySelector("main");

      if (!elemento) {
        alert("Dashboard não encontrado.");
        return;
      }

      const canvas = await html2canvas(elemento, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#020617",
        windowWidth: elemento.scrollWidth,
        windowHeight: elemento.scrollHeight,
      });

      const imagem = canvas.toDataURL("image/png");
      const doc = new jsPDF("p", "mm", "a4");

      const larguraPDF = 210;
      const alturaPagina = 297;
      const alturaImagem = (canvas.height * larguraPDF) / canvas.width;

      let alturaRestante = alturaImagem;
      let posicao = 0;

      doc.addImage(imagem, "PNG", 0, posicao, larguraPDF, alturaImagem);
      alturaRestante -= alturaPagina;

      while (alturaRestante > 0) {
        posicao -= alturaPagina;
        doc.addPage();
        doc.addImage(imagem, "PNG", 0, posicao, larguraPDF, alturaImagem);
        alturaRestante -= alturaPagina;
      }

      doc.save("dashboard-financeiro.pdf");
    }

    const explicacoesKpi = {
      Faturamento:
        "Tudo que foi vendido no período analisado, mesmo que ainda não tenha sido recebido.",
      "Entradas à Vista":
        "Vendas pagas na hora, como Pix, dinheiro, cartão ou depósito.",
      "Caixa Real":
        "Dinheiro real restante depois das entradas recebidas e das saídas pagas.",
      Saídas:
        "Tudo que saiu da empresa no período: contas, despesas, fornecedores, vales e pagamentos.",
      "Faturado em Aberto":
        "Valor vendido como Nota/Faturado que ainda não foi recebido.",
      Banco:
        "Quanto deveria existir no banco, considerando entradas bancárias liquidadas menos saídas bancárias.",
      "Caixa Físico":
        "Quanto deveria existir em dinheiro físico, considerando entradas e saídas em caixa.",
      "Recebimentos Antigos":
        "Notas ou faturados de períodos anteriores que foram pagos agora.",
      "Caixa Recebido":
        "Tudo que realmente entrou no caixa/banco no período analisado.",
      "Caixa Operacional":
        "Dinheiro operacional da empresa sem contar aportes ou injeções de capital.",
      "Saldo Operacional":
        "Sobra operacional após descontar as saídas do caixa operacional.",
      "Injeção Sócios":
        "Dinheiro colocado pelos sócios na empresa. Não é venda.",
      "Injeção Loja":
        "Dinheiro colocado diretamente na operação da loja. Não é venda.",
      "Injeção Caixa":
        "Reforço manual de caixa físico. Não é venda.",
      "Aporte Total":
        "Soma de todas as injeções/aportes feitos na empresa.",
      "Banco Real":
        "Quanto deveria existir no banco segundo o sistema, já considerando liquidação de débito e crédito.",
      "Recuperação Vale":
        "Valor recuperado de vales ou adiantamentos descontados depois.",
      "Serviços Realizados":
        "Quantidade de serviços/vendas operacionais lançados dentro do período financeiro atual.",
      "Notas Antigas Recebidas":
        "Quantidade de vendas feitas antes do período atual, mas recebidas dentro deste período financeiro.",
      "Valor de Notas Antigas":
        "Valor financeiro recebido neste período referente a vendas de períodos anteriores.",
      "Movimentação Geral":
        "Soma das vendas recebidas, notas em aberto e aportes realizados no período.",
      "A Receber Cartão":
        "Valores pagos no débito/crédito que ainda não caíram no banco por causa do prazo de liquidação.",
    };

    function KpiComAjuda({ titulo, valor, subtitulo = "" }) {
      const aberto = tooltipAberto === titulo;

      return (
        <div className="nx-kpi-help-wrap" style={{ position: "relative" }}>
          <button className="nx-kpi-help"
            type="button"

            onClick={() => setTooltipAberto(aberto ? "" : titulo)}
            style={{
              position: "absolute",
              top: 10,
              right: 10,
              zIndex: 5,
              width: 24,
              height: 24,
              borderRadius: "50%",
              border: "1px solid #334155",
              background: "#0f172a",
              color: "#93c5fd",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            ?
          </button>

          {aberto && (
            <div
              style={{
                position: "absolute",
                top: 40,
                right: 10,
                zIndex: 20,
                width: 260,
                background: "#020617",
                color: "#e5e7eb",
                border: "1px solid #334155",
                borderRadius: 12,
                padding: 12,
                fontSize: 13,
                lineHeight: 1.45,
                boxShadow: "0 20px 40px rgba(0,0,0,0.45)",
              }}
            >
              {explicacoesKpi[titulo] || "Indicador financeiro do período."}
            </div>
          )}

          <Kpi
  titulo={titulo}
  valor={valor}
  subtitulo={subtitulo}
/>
        </div>
      );
    }
    function abrirModalReceberCartao(entrada) {
    setCartaoSelecionado(entrada);
    setDataRecebimentoCartao(entrada.recebimentoCartaoConfirmado?entrada.dataRecebimentoCartao:hojeReferencia);
    setValorBrutoCartao(String(Number(entrada.valor||0).toFixed(2)));
    setValorLiquidoCartao(String(Number(entrada.recebimentoCartaoConfirmado?entrada.valorLiquidoRecebido:entrada.valor||0).toFixed(2)));
    setModalCartaoAberto(true);
  }

  function fecharModalReceberCartao() {
    setCartaoSelecionado(null);
    setModalCartaoAberto(false);
    setDataRecebimentoCartao(hojeReferencia);
    setValorLiquidoCartao("");
      
    }

    const caixaOperacional =
      (indicadores.caixaRecebidoTotal || 0) -
      (indicadores.injecaoCapitalTotal || 0);

    const saldoOperacional = caixaOperacional - (indicadores.saidasTotal || 0);

    const kpisSimples = [
      ["Faturamento", receitaOperacional],
      ["Movimentação Geral", indicadores.movimentacaoGeral || 0],
      ["Caixa Real", indicadores.entradaLiquida || 0],
      ["Saídas", indicadores.saidasTotal || 0],
      ["Faturado em Aberto", indicadores.faturadoEmAberto || 0],
      ["Banco", bancoRealAjustado || 0],
      ["Caixa Físico", indicadores.tenhoNoCaixa || 0],
      
      
    ];

    const kpisDetalhados = [
      ["Faturamento", receitaOperacional],
      ["Entradas à Vista", indicadores.entradasVistaTotal || 0],
      ["Recebimentos Antigos", indicadores.recebimentosAntigos || 0],
      ["Cartões Antigos Recebidos", cartoesPagosAntesELiquidadosNoPeriodo || 0],
      ["Caixa Recebido", indicadores.caixaRecebidoTotal || 0],
      ["Caixa Operacional", caixaOperacional || 0],
      ["Saldo Operacional", saldoOperacional || 0],
      ["Faturado em Aberto", indicadores.faturadoEmAberto || 0],
      ["Saídas", indicadores.saidasTotal || 0],
      ["Injeção Sócios", indicadores.injecaoSociosTotal || 0],
      ["Injeção Loja", indicadores.injecaoLojaTotal || 0],
      ["Injeção Caixa", indicadores.injecaoCaixaTotal || 0],
      ["Aporte Total", indicadores.aporteTotal || 0],
      ["Banco Real", bancoRealAjustado || 0],
      ["Caixa Físico", indicadores.tenhoNoCaixa || 0],
      
      ["Recuperação Vale", indicadores.recuperacaoValeTotal || 0],
      ["Vale Concedido", indicadores.valeConcedidoTotal || 0],
      ["Vale em Aberto", indicadores.valeEmAbertoTotal || 0],
    ];

    const kpis = modoDetalhado ? kpisDetalhados : kpisSimples;
    const fechamentoFaturamento = [
    ["Faturamento Total", indicadores.faturamentoCompetencia || receitaOperacional || 0],
    ["Notas em Aberto", indicadores.faturadoEmAberto || 0],
    ["Recebidos à Vista", indicadores.entradasVistaTotal || 0],
    ["Recebidos Antigos", indicadores.recebimentosAntigos || 0],
  ];

  const fechamentoCaixa = [
    ["Total Entrou no Caixa", indicadores.recebidoCaixa || 0],
    ["Saídas no Caixa", indicadores.saidasCaixa || 0],
    ["Depósitos para Banco", indicadores.totalCaixaParaBanco || 0],
    ["Saldo Caixa", indicadores.tenhoNoCaixa || 0],
  ];

  const fechamentoBanco = [
    ["Total Entrou no Banco", indicadores.recebidoBanco || 0],
    ["Saídas no Banco", indicadores.saidasBanco || 0],
    ["Recebido do Caixa", indicadores.totalCaixaParaBanco || 0],
    ["Saldo Banco", indicadores.tenhoNoBanco || 0],
  ];

  const fechamentoResultado = [
    ["Saídas Totais", indicadores.saidasTotal || 0],
    ["Lucro Operacional", indicadores.entradaLiquida || 0],
  ];

    const fimSemanaAtual = fimAnaliseComparativo;
const inicioSemanaAtual = adicionarDias(fimSemanaAtual, -6);

    const inicioSemanaAnterior = adicionarDias(inicioSemanaAtual, -7);
    const fimSemanaAnterior = adicionarDias(inicioSemanaAtual, -1);

    const vendaSemanaAtual = somarEntradasPeriodo(
      inicioSemanaAtual,
      fimSemanaAtual
    );

    const vendaSemanaAnterior = somarEntradasPeriodo(
      inicioSemanaAnterior,
      fimSemanaAnterior
    );

    const variacaoSemana = calcularVariacao(
      vendaSemanaAtual,
      vendaSemanaAnterior
    );

    const ultimoFechamento = historicoFechamentos?.[0];

    const inicioMesAnterior = ultimoFechamento?.inicio || "";

    const fimMesAnterior = ultimoFechamento?.fim || "";

const quantidadeDiasDecorridosComparativo = Math.max(
  1,
  Math.floor(
    (new Date(dataSegura(fimAnaliseComparativo) + "T00:00:00") -
      new Date(dataSegura(inicioMes) + "T00:00:00")) /
      (1000 * 60 * 60 * 24)
  ) + 1
);

const fimMesAnteriorCalculado = inicioMesAnterior
  ? adicionarDias(
      inicioMesAnterior,
      quantidadeDiasDecorridosComparativo - 1
    )
  : "";

const fimMesAnteriorComparativo =
  fimMesAnterior &&
  fimMesAnteriorCalculado > fimMesAnterior
    ? fimMesAnterior
    : fimMesAnteriorCalculado;

    const vendaMesAtual = somarEntradasPeriodo(
  inicioMes,
  fimAnaliseComparativo
);

    const vendaMesAnterior =
      inicioMesAnterior && fimMesAnteriorComparativo
        ? somarEntradasPeriodo(inicioMesAnterior, fimMesAnteriorComparativo)
        : 0;

    const variacaoMes = calcularVariacao(vendaMesAtual, vendaMesAnterior);

   const mediaDiariaComparativo =
  vendaMesAtual / quantidadeDiasDecorridosComparativo;

const quantidadeDiasTotaisPeriodoComparativo = Math.max(
  1,
  Math.floor(
    (new Date(dataSegura(fimMes) + "T00:00:00") -
      new Date(dataSegura(inicioMes) + "T00:00:00")) /
      (1000 * 60 * 60 * 24)
  ) + 1
);

const diasRestantesComparativo = Math.max(
  0,
  quantidadeDiasTotaisPeriodoComparativo -
    quantidadeDiasDecorridosComparativo
);

const diasJanelaRecente = Math.min(
  7,
  quantidadeDiasDecorridosComparativo
);

const inicioUltimos7DiasComparativo = adicionarDias(
  fimAnaliseComparativo,
  -(diasJanelaRecente - 1)
);

const vendaUltimos7DiasComparativo = somarEntradasPeriodo(
  inicioUltimos7DiasComparativo,
  fimAnaliseComparativo
);

const mediaDiariaRecente =
  vendaUltimos7DiasComparativo / diasJanelaRecente;

let mediaDiariaProjetada =
  mediaDiariaComparativo * 0.4 +
  mediaDiariaRecente * 0.6;

// Evita distorções por dias extremamente fora da curva
const limiteSuperior = mediaDiariaComparativo * 1.5;
const limiteInferior = mediaDiariaComparativo * 0.5;

mediaDiariaProjetada = Math.min(
  limiteSuperior,
  Math.max(limiteInferior, mediaDiariaProjetada)
);

const projecaoRitmoMes =
  vendaMesAtual +
  mediaDiariaProjetada * diasRestantesComparativo;
  const diferencaMetaProjetada = projecaoRitmoMes - metaMensal;

const bateMetaProjetada = diferencaMetaProjetada >= 0;
const percentualMetaProjetada =
  metaMensal > 0
    ? Math.min(
        100,
        Math.max(
          0,
          (projecaoRitmoMes / metaMensal) * 100
        )
      )
    : 0;
  const confiancaProjecao = Math.min(
  100,
  Math.round(
    (quantidadeDiasDecorridosComparativo /
      quantidadeDiasTotaisPeriodoComparativo) *
      100
  )
);
const nivelConfiancaProjecao =
  confiancaProjecao < 30
    ? "Baixa"
    : confiancaProjecao < 70
    ? "Moderada"
    : "Alta";

    function CardComparativo({
      destaque = false,
  titulo,
  descricao,
  periodoAtual,
  periodoAnterior,
  atual,
  anterior,
  variacao,
  rotuloAtual,
  rotuloAnterior,
  rotuloVariacao,
  maturidadeProjecao,
nivelMaturidadeProjecao,meta,
diferencaMeta,
bateMeta,
percentualMeta,
}) {
      return (
        <div
  style={{
    ...styles.card,
    border: destaque
      ? "1px solid rgba(59,130,246,0.30)"
      : styles.card.border,
    boxShadow: destaque
      ? "0 0 30px rgba(59,130,246,0.12)"
      : styles.card.boxShadow,
  }}
>
          <h3
            style={{
              color: "#fff",
              marginTop: 0,
              marginBottom: 8,
            }}
          >
            {titulo}
          </h3>

          <p
            style={{
              color: "#94a3b8",
              marginTop: 0,
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            {descricao}
          </p>
<div
  style={{
    display: destaque ? "grid" : "block",
    gridTemplateColumns: destaque
      ? "repeat(2, minmax(180px,1fr))"
      : undefined,
    gap: destaque ? 24 : 0,
  }}
>
  <p style={{ color: "#cbd5e1", marginBottom: 6 }}>
    <strong>{rotuloAtual || "Atual"}:</strong>
    <br />
    <span style={{ fontSize: 12, color: "#94a3b8" }}>
      {periodoAtual}
    </span>
    <br />
    {moeda.format(atual)}
  </p>

  <p style={{ color: "#cbd5e1", marginBottom: 6 }}>
    <strong>{rotuloAnterior || "Anterior"}:</strong>
    <br />
    <span style={{ fontSize: 12, color: "#94a3b8" }}>
      {periodoAnterior}
    </span>
    <br />
    {moeda.format(anterior)}
  </p>
</div>
{typeof meta === "number" && (
  <div
    style={{
      marginBottom: 14,
      padding: "12px",
      borderRadius: 10,
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(148,163,184,0.15)",
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        gap: 12,
        marginBottom: 8,
      }}
    >
      <div>
        <div
          style={{
            color: "#94a3b8",
            fontSize: 12,
            marginBottom: 3,
          }}
        >
          Meta do período
        </div>

        <strong
          style={{
            color: "#e2e8f0",
            fontSize: 15,
          }}
        >
          {moeda.format(meta)}
        </strong>
      </div>

      <strong
        style={{
          color: bateMeta ? "#22c55e" : "#f59e0b",
          fontSize: 18,
        }}
      >
        {Number(percentualMeta || 0).toFixed(1)}%
      </strong>
    </div>

    <div
      style={{
        width: "100%",
        height: 7,
        background: "rgba(148,163,184,0.15)",
        borderRadius: 999,
        overflow: "hidden",
        marginBottom: 9,
      }}
    >
      <div
        style={{
          width: `${Math.min(100, Math.max(0, percentualMeta || 0))}%`,
          height: "100%",
          background: bateMeta ? "#22c55e" : "#f59e0b",
          borderRadius: 999,
        }}
      />
    </div>

    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <span
        style={{
          color: bateMeta ? "#22c55e" : "#f59e0b",
          fontSize: 12,
        }}
      >
        {bateMeta ? "Acima da meta" : "Para atingir a meta"}
      </span>

      <strong
        style={{
          color: bateMeta ? "#22c55e" : "#f59e0b",
          fontSize: 13,
        }}
      >
        {moeda.format(Math.abs(diferencaMeta || 0))}
      </strong>
    </div>
  </div>
)}

          <div>
  {rotuloVariacao && (
    <div
      style={{
        color: "#94a3b8",
        fontSize: 12,
        marginBottom: 4,
      }}
    >
      {rotuloVariacao}
    </div>
  )}

  <strong
    style={{
      color: corVariacao(variacao),
      fontSize: 24,
    }}
  >
    {textoVariacao(variacao)}
  </strong>
</div>
{typeof maturidadeProjecao === "number" && (
  <div
    style={{
      marginTop: 16,
      paddingTop: 14,
      borderTop: "1px solid rgba(148, 163, 184, 0.15)",
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 8,
      }}
    >
      <span
        style={{
          color: "#94a3b8",
          fontSize: 12,
        }}
      >
        Maturidade da projeção
      </span>

      <strong
        style={{
          color: "#e2e8f0",
          fontSize: 13,
        }}
      >
        {maturidadeProjecao}%
      </strong>
    </div>

    <div
      style={{
        width: "100%",
        height: 7,
        background: "rgba(148, 163, 184, 0.15)",
        borderRadius: 999,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: `${maturidadeProjecao}%`,
          height: "100%",
          background:
            maturidadeProjecao < 30
              ? "#ef4444"
              : maturidadeProjecao < 70
              ? "#f59e0b"
              : "#22c55e",
          borderRadius: 999,
        }}
      />
    </div>

    <div
      style={{
        marginTop: 7,
        color: "#cbd5e1",
        fontSize: 12,
      }}
    >
      Maturidade {nivelMaturidadeProjecao?.toLowerCase()}
    </div>
  </div>
)}
        </div>  
      );
      
  }
function CardRitmoMes({
  periodoAtual,
  periodoProjecao,
  faturado,
  projecao,
  meta = 0,
  diferencaMeta = 0,
  bateMeta = false,
  percentualMeta = 0,
  variacao = 0,
  maturidadeProjecao = 0,
  nivelMaturidadeProjecao = "Baixa",
}) {
  const percentualMetaSeguro = Math.min(
    100,
    Math.max(0, Number(percentualMeta || 0))
  );

  const maturidadeSegura = Math.min(
    100,
    Math.max(0, Number(maturidadeProjecao || 0))
  );

  const corMeta = bateMeta ? "#22c55e" : "#f59e0b";

  const corMaturidade =
    maturidadeSegura < 30
      ? "#ef4444"
      : maturidadeSegura < 70
      ? "#f59e0b"
      : "#22c55e";

  const textoCrescimento =
    variacao > 0
      ? `+${Number(variacao).toFixed(1)}%`
      : `${Number(variacao).toFixed(1)}%`;

  const estiloKpi = {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(148,163,184,0.15)",
    borderRadius: 14,
    padding: 18,
    minWidth: 0,
  };

  return (
    <div
      style={{
        ...styles.card,
        border: "1px solid rgba(59,130,246,0.30)",
        boxShadow: "0 0 30px rgba(59,130,246,0.12)",
        marginBottom: 20,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h3
            style={{
              color: "#fff",
              marginTop: 0,
              marginBottom: 8,
            }}
          >
            Ritmo do mês
          </h3>

          <p
            style={{
              color: "#94a3b8",
              margin: 0,
              fontSize: 13,
              lineHeight: 1.5,
              maxWidth: 700,
            }}
          >
            Mantendo o ritmo atual de vendas, esta é a projeção estimada para
            o fechamento do período financeiro.
          </p>
        </div>

        <div
          style={{
            padding: "8px 12px",
            borderRadius: 999,
            background: `${corMaturidade}18`,
            border: `1px solid ${corMaturidade}55`,
            color: corMaturidade,
            fontSize: 12,
            fontWeight: 800,
            whiteSpace: "nowrap",
          }}
        >
          Confiança {nivelMaturidadeProjecao}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
          gap: 16,
          marginTop: 20,
          marginBottom: 20,
        }}
      >
        <div style={estiloKpi}>
          <div
            style={{
              color: "#94a3b8",
              fontSize: 12,
              marginBottom: 4,
            }}
          >
            Faturado até hoje
          </div>

          <div
            style={{
              color: "#64748b",
              fontSize: 11,
            }}
          >
            {periodoAtual}
          </div>

          <strong
            style={{
              display: "block",
              color: "#f8fafc",
              fontSize: 22,
              marginTop: 10,
              overflowWrap: "anywhere",
            }}
          >
            {moeda.format(Number(faturado || 0))}
          </strong>
        </div>

        <div style={estiloKpi}>
          <div
            style={{
              color: "#94a3b8",
              fontSize: 12,
              marginBottom: 4,
            }}
          >
            Projeção de fechamento
          </div>

          <div
            style={{
              color: "#64748b",
              fontSize: 11,
            }}
          >
            {periodoProjecao}
          </div>

          <strong
            style={{
              display: "block",
              color: "#38bdf8",
              fontSize: 22,
              marginTop: 10,
              overflowWrap: "anywhere",
            }}
          >
            {moeda.format(Number(projecao || 0))}
          </strong>
        </div>

        <div style={estiloKpi}>
          <div
            style={{
              color: "#94a3b8",
              fontSize: 12,
              marginBottom: 4,
            }}
          >
            Meta do período
          </div>

          <div
            style={{
              color: "#64748b",
              fontSize: 11,
            }}
          >
            Meta configurada
          </div>

          <strong
            style={{
              display: "block",
              color: "#f8fafc",
              fontSize: 22,
              marginTop: 10,
              overflowWrap: "anywhere",
            }}
          >
            {moeda.format(Number(meta || 0))}
          </strong>
        </div>

        <div style={estiloKpi}>
          <div
            style={{
              color: "#94a3b8",
              fontSize: 12,
              marginBottom: 4,
            }}
          >
            {bateMeta ? "Acima da meta" : "Falta para a meta"}
          </div>

          <div
            style={{
              color: "#64748b",
              fontSize: 11,
            }}
          >
            Pela projeção atual
          </div>

          <strong
            style={{
              display: "block",
              color: corMeta,
              fontSize: 22,
              marginTop: 10,
              overflowWrap: "anywhere",
            }}
          >
            {moeda.format(Math.abs(Number(diferencaMeta || 0)))}
          </strong>
        </div>

        <div style={estiloKpi}>
          <div
            style={{
              color: "#94a3b8",
              fontSize: 12,
              marginBottom: 4,
            }}
          >
            Crescimento
          </div>

          <div
            style={{
              color: "#64748b",
              fontSize: 11,
            }}
          >
            Mesmo ponto do período anterior
          </div>

          <strong
            style={{
              display: "block",
              color: corVariacao(variacao),
              fontSize: 22,
              marginTop: 10,
            }}
          >
            {textoCrescimento}
          </strong>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))",
          gap: 16,
        }}
      >
        <div
          style={{
            background: "rgba(255,255,255,0.025)",
            border: "1px solid rgba(148,163,184,0.12)",
            borderRadius: 14,
            padding: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              marginBottom: 10,
            }}
          >
            <span
              style={{
                color: "#94a3b8",
                fontSize: 12,
              }}
            >
              Projeção em relação à meta
            </span>

            <strong
              style={{
                color: corMeta,
                fontSize: 14,
              }}
            >
              {Number(percentualMeta || 0).toFixed(1)}%
            </strong>
          </div>

          <div
            style={{
              width: "100%",
              height: 8,
              borderRadius: 999,
              background: "rgba(148,163,184,0.15)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${percentualMetaSeguro}%`,
                height: "100%",
                borderRadius: 999,
                background: corMeta,
                transition: "width 0.3s ease",
              }}
            />
          </div>

          <div
            style={{
              marginTop: 9,
              color: "#cbd5e1",
              fontSize: 12,
            }}
          >
            {bateMeta
              ? "A projeção indica fechamento acima da meta."
              : "A projeção ainda está abaixo da meta configurada."}
          </div>
        </div>

        <div
          style={{
            background: "rgba(255,255,255,0.025)",
            border: "1px solid rgba(148,163,184,0.12)",
            borderRadius: 14,
            padding: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              marginBottom: 10,
            }}
          >
            <span
              style={{
                color: "#94a3b8",
                fontSize: 12,
              }}
            >
              Maturidade da projeção
            </span>

            <strong
              style={{
                color: corMaturidade,
                fontSize: 14,
              }}
            >
              {maturidadeSegura}%
            </strong>
          </div>

          <div
            style={{
              width: "100%",
              height: 8,
              borderRadius: 999,
              background: "rgba(148,163,184,0.15)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${maturidadeSegura}%`,
                height: "100%",
                borderRadius: 999,
                background: corMaturidade,
                transition: "width 0.3s ease",
              }}
            />
          </div>

          <div
            style={{
              marginTop: 9,
              color: "#cbd5e1",
              fontSize: 12,
            }}
          >
            Quanto mais próximo do fechamento, mais confiável fica a
            estimativa.
          </div>
        </div>
      </div>
    </div>
  );
}
  function nomeMesCartao(mesAno) {
    const nomes = [
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
      "Julho",
      "Agosto",
      "Setembro",
      "Outubro",
      "Novembro",
      "Dezembro",
    ];

    const [ano, mes] = String(mesAno || "").split("-");
    const indiceMes = Number(mes) - 1;

    if (!ano || indiceMes < 0 || indiceMes > 11) return mesAno;

    const quantidade = cartoesPendentesLiquidacao.filter(
      (entrada) =>
        String(entrada.dataPagamento || entrada.data || "").slice(0, 7) === mesAno
    ).length;

    return `${nomes[indiceMes]}/${ano} (${quantidade})`;
  }
  function TituloFechamento({ icone: Icone, titulo, subtitulo, cor = "#38bdf8" }) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 12,
            background: `${cor}22`,
            border: `1px solid ${cor}55`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 0 18px ${cor}33`,
          }}
        >
          <Icone size={18} color={cor} />
        </div>

        <div>
          <div style={{ color: "#f8fafc", fontWeight: 900 }}>
            {titulo}
          </div>

          <div style={{ color: "#94a3b8", fontSize: 12, marginTop: 2 }}>
            {subtitulo}
          </div>
        </div>
      </div>
    );
  }
  function CardFechamento({ titulo, linhas = [], totalLabel = "", totalValor = 0 }) {
    return (
      <Card titulo={titulo}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          {linhas.map((linha, index) => (
            <div
              key={`${linha.label}-${index}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 14,
                padding: "10px 0",
                borderBottom: "1px solid rgba(148,163,184,0.16)",
                color: linha.negativo
    ? "#fca5a5"
    : linha.label === "Recebido Total"
    ? "#22c55e"
    : "#cbd5e1",

  fontSize:
    linha.label === "Recebido Total"
      ? 16
      : 15,

  fontWeight:
    linha.label === "Recebido Total"
      ? 800
      : 600,
              }}
            >
              <span>{linha.label}</span>
              <span>{moeda.format(linha.valor || 0)}</span>
            </div>
          ))}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 14,
              marginTop: 8,
              paddingTop: 16,
              borderTop: "1px solid rgba(255,255,255,0.24)",
              color: "#f8fafc",
              fontSize: 18,
              fontWeight: 900,
            }}
          >
            <span>{totalLabel}</span>
            <span>{moeda.format(totalValor || 0)}</span>
          </div>
        </div>
      </Card>
    );
  }

  function PainelFechamento() {
  const linhasFaturamento = [
    {
      label: "Movimentação Total",
      valor: indicadores.movimentacaoGeral || 0,
    },
    {
      label: "Recebido Total",
      valor:
        Number(indicadores.aporteTotal || 0) +
        Number(indicadores.recebimentosAntigos || 0) +
        Number(indicadores.entradasVistaTotal || 0),
    },
  
    {
    label: "Faturamento Bruto",
    valor: indicadores.faturamentoCompetencia || receitaOperacional || 0,
  },
    {
      label: "Recebidos à Vista",
      valor: indicadores.entradasVistaTotal || 0,
    },
    {
      label: "Recebidos Antigos",
      valor: indicadores.recebimentosAntigos || 0,
    },
    {
      label: "Aportes",
      valor: indicadores.aporteTotal || 0,
    },
    {
      label: "Notas em Aberto",
      valor: indicadores.faturadoEmAberto || 0,
      negativo: true,
    },
  ];

  const faturamentoLiquidoFechamento =
    Number(indicadores.faturamentoCompetencia || receitaOperacional || 0) -
    Number(indicadores.faturadoEmAberto || 0);

  const linhasCaixa = [
    {
      label: "Entrou no Caixa",
      valor: indicadores.recebidoCaixa || 0,
    },
    {
      label: "(-) Saídas no Caixa",
      valor: indicadores.saidasCaixa || 0,
      negativo: true,
    },
    {
      label: "(-) Depósitos para Banco",
      valor: indicadores.totalCaixaParaBanco || 0,
      negativo: true,
    },
  ];

  const linhasBanco = [
    {
      label: "Entrou no Banco",
      valor: indicadores.recebidoBanco || 0,
    },
    {
  label: "Cartões recebidos do período passado",
  valor: cartoesPagosAntesELiquidadosNoPeriodo || 0,
},
    {
      label: "(+) Recebido do Caixa",
      valor: indicadores.totalCaixaParaBanco || 0,
    },
    {
      label: "(-) Saídas no Banco",
      valor: indicadores.saidasBanco || 0,
      negativo: true,
    },
  ];
  const saidasFinanceirasTotais = dadosPeriodo.saidas.reduce(
    (soma, saida) => soma + Number(saida.valor || 0),
    0
  );
  const linhasResultado = [
    {
      label: "Faturamento Total",
      valor: indicadores.faturamentoCompetencia || receitaOperacional || 0,
    },
    {
      label: "(-) Saídas Totais",
      valor: indicadores.saidasTotal || 0,
      negativo: true,
    },
    {
      label: "(-) Notas em Aberto",
      valor: indicadores.faturadoEmAberto || 0,
      negativo: true,
    },
  ];

    return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <Card titulo="Painel de Conferência de Fechamento">
        <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
      gap: 16,
    }}
  >
    <div>
      <p style={{ color: "#94a3b8", margin: 0, fontSize: 13 }}>
        Período do Fechamento
      </p>

      <h2 style={{ color: "#fff", margin: "6px 0 0" }}>
        {dataBR(inicioMes)} até {dataBR(fimAnalise)}
      </h2>
    </div>

    <div>
      <p style={{ color: "#94a3b8", margin: 0, fontSize: 13 }}>
        Saldo Caixa + Banco
      </p>

      <h2 style={{ color: "#22c55e", margin: "6px 0 0" }}>
        {moeda.format(
          Number(indicadores.tenhoNoCaixa || 0) +
            Number(indicadores.tenhoNoBanco || 0)
        )}
      </h2>
    </div>

    <div>
      <p style={{ color: "#94a3b8", margin: 0, fontSize: 13 }}>
        Saídas Financeiras Totais
      </p>

      <h2 style={{ color: "#ef4444", margin: "6px 0 0" }}>
        {moeda.format(saidasFinanceirasTotais || 0)}
      </h2>
    </div>

    <div>
      <p style={{ color: "#94a3b8", margin: 0, fontSize: 13 }}>
        Saldo do Fechamento
      </p>

      <h2 style={{ color: "#38bdf8", margin: "6px 0 0" }}>
        {moeda.format(indicadores.entradaLiquida || 0)}
      </h2>
    </div>
  </div>
      </Card>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(340px,1fr))",
          gap: 22,
        }}
      >
        <CardFechamento
    titulo={
      <TituloFechamento
        icone={TrendingUp}
        titulo="Faturamento"
        subtitulo="Vendas, recebidos e notas abertas"
        cor="#38bdf8"
      />
    }
    linhas={linhasFaturamento}
    totalLabel="Faturamento Líquido"
    totalValor={faturamentoLiquidoFechamento}
  />

  <CardFechamento
    titulo={
      <TituloFechamento
        icone={Wallet}
        titulo="Caixa"
        subtitulo="Entradas, saídas e depósitos"
        cor="#22c55e"
      />
    }
    linhas={linhasCaixa}
    totalLabel="Saldo Caixa"
    totalValor={indicadores.tenhoNoCaixa || 0}
  />

  <CardFechamento
    titulo={
      <TituloFechamento
        icone={Landmark}
        titulo="Banco"
        subtitulo="Recebimentos, depósitos e saídas"
        cor="#f59e0b"
      />
    }
    linhas={linhasBanco}
    totalLabel="Saldo Banco"
    totalValor={indicadores.tenhoNoBanco || 0}
  />

  <CardFechamento
    titulo={
      <TituloFechamento
        icone={BarChart3}
        titulo="Resultado"
        subtitulo="Resumo do fechamento financeiro"
        cor="#8b5cf6"
      />
    }
    linhas={linhasResultado}
    totalLabel="Saldo do Fechamento"
    totalValor={indicadores.entradaLiquida || 0}
  />
      </div>

    </div>
  );
  }

  // Tela independente: a conferência não fica mais dentro do painel de fechamento.
  function renderizarConferenciaExcel() {
    return (
      <div style={{width:"100%",maxWidth:1250,margin:"0 auto"}}>
      <div ref={conferenciaAreaRef}>
      <Card titulo="Conferência por Excel">
        <p style={{color:"#94a3b8",marginTop:0}}>Compare cada linha e coluna do Excel com o Nexora. A conferência não altera lançamentos.</p>
        <div className="nx-action-toolbar" style={{display:"flex",gap:10,marginBottom:12,flexWrap:"wrap"}}>
          {[["entradas","Entradas"],["saidas","Saídas"]].map(([chave,rotulo])=>(
            <button key={chave} type="button" aria-pressed={tipoConferenciaExcel===chave} onClick={()=>{guardarPosicaoConferencia();setTipoConferenciaExcel(chave);setSelecionadosSync([]);}}
              style={{...styles.botaoDashboard,background:tipoConferenciaExcel===chave?"#2563eb":"#334155"}}>{rotulo}</button>
          ))}
        </div>
        {!mostrarConferenciaExcel ? (
          <button type="button" style={styles.botaoDashboard} onClick={()=>{guardarPosicaoConferencia();setMostrarConferenciaExcel(true);}}>Abrir conferência</button>
        ) : (
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <textarea value={textoConferenciaExcel} onChange={(e)=>{guardarPosicaoConferencia();atualizarCacheConferencia({texto:e.target.value});}}
              placeholder={`Cole aqui a tabela de ${tipoConferenciaExcel === "entradas" ? "entradas" : "saídas"} do Excel, incluindo o cabeçalho...`}
              style={{...styles.input,width:"100%",minHeight:180,resize:"vertical",fontFamily:"monospace",boxSizing:"border-box"}} />
            <div className="nx-action-toolbar" style={{display:"flex",gap:10,flexWrap:"wrap"}}>
              <button type="button" data-nx-primary="true" style={{...styles.botaoDashboard,background:"#15803d"}} onClick={()=>{setSelecionadosSync([]);executarConferenciaExcel();}}>Conferir Agora</button>
              <button type="button" style={styles.botaoDashboard} onClick={limparHistoricoConferencia}>Limpar histórico</button>
              <button type="button" style={styles.botaoDashboard} onClick={()=>{guardarPosicaoConferencia();setMostrarConferenciaExcel(false);}}>Fechar</button>
            </div>
            {erroCacheConferencia && <div role="alert" style={{color:"#fca5a5"}}>{erroCacheConferencia}</div>}
            {resultadoConferenciaExcel && <div className="nx-action-toolbar" style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
              {podeOperarSistema && <><button type="button" style={{...styles.botaoDashboard,background:"#15803d"}} onClick={()=>sincronizarExcel(false)}>Sincronizar todos com Excel</button><button type="button" style={styles.botaoDashboard} disabled={!selecionadosSync.length} onClick={()=>sincronizarExcel(true)}>Sincronizar selecionados ({selecionadosSync.length})</button><button type="button" style={styles.botaoDashboard} disabled={!cacheConferencia[tipoConferenciaExcel]?.ultimaSync?.length} onClick={desfazerSyncExcel}>Desfazer última sincronização</button></>}
              <button type="button" style={styles.botaoDashboard} onClick={()=>baixarConferencia("pdf")}>Baixar PDF</button>
              <button type="button" style={styles.botaoDashboard} onClick={()=>baixarConferencia("xlsx")}>Baixar Excel</button>
              <span style={{color:"#94a3b8",fontSize:12}}>Última conferência: {new Date(resultadoConferenciaExcel.salvoEm).toLocaleString("pt-BR")} · resultado anterior mantido até conferir novamente ou limpar.</span>
            </div>}
            <div style={{color:"#94a3b8",fontSize:12,marginTop:8}}>Período financeiro em análise: {dataBR(inicioMes)} a {dataBR(fimMes)}. Nas entradas, serviços anteriores recebidos neste intervalo também são conferidos, em um grupo separado.</div>
            {resultadoConferenciaExcel && (()=>{
              const r = resultadoConferenciaExcel;
              const vermelhos=r.detalhes.filter(d=>d.situacao==="vermelho").length;
              const amarelos=r.detalhes.filter(d=>d.situacao==="amarelo").length;
              const verdes=r.detalhes.filter(d=>d.situacao==="verde").length;
              const pendencias=r.detalhes.filter(d=>d.situacao!=="verde");
              return <div style={{display:"flex",flexDirection:"column",gap:12}}>
                <div style={{padding:14,borderRadius:12,background:"rgba(15,23,42,.8)",border:"1px solid #475569"}}>
                  <strong style={{color:"#fff",fontSize:15}}>Conferência de {tipoConferenciaExcel === "entradas" ? "Entradas" : "Saídas"}</strong>
                  <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}>
                    <span style={{background:"rgba(239,68,68,.12)",color:"#fca5a5",border:"1px solid rgba(239,68,68,.35)",borderRadius:999,padding:"5px 11px",fontSize:12,fontWeight:700}}>{vermelhos} divergências financeiras/ausentes</span>
                    <span style={{background:"rgba(234,179,8,.12)",color:"#fde68a",border:"1px solid rgba(234,179,8,.35)",borderRadius:999,padding:"5px 11px",fontSize:12,fontWeight:700}}>{amarelos} divergências cadastrais</span>
                    <span style={{color:"#94a3b8",padding:"5px 4px",fontSize:12}}>{verdes} registros corretos ocultos</span>
                  </div>
                  <div style={{color:"#cbd5e1",marginTop:8}}>Excel: {r.totalExcel} registros / {moeda.format(r.totais.excel)} · Nexora: {r.totalSistema} registros / {moeda.format(r.totais.sistema)}</div>
                  <div style={{color:Math.abs(r.totais.excel-r.totais.sistema)>0.009?"#fca5a5":"#86efac",marginTop:6}}>Diferença nos totais: {moeda.format(r.totais.excel-r.totais.sistema)}</div>
                  <div style={{color:"#94a3b8",marginTop:6}}>Período: {dataBR(r.primeiraData)} a {dataBR(r.ultimaData)} · {r.ignoradas} linhas do Excel fora dos dois recortes ignoradas · Comparadas {r.colunasPresentes.length} colunas presentes no Excel</div>
                </div>
                {tipoConferenciaExcel === "entradas" && r.versaoRecorteAntigos !== 2 && <div style={{color:"#fde68a"}}>Resultado salvo antes da correção do período. Clique em Conferir novamente para considerar somente antigos recebidos neste período.</div>}
                {r.resumos?.map(g=><div key={g.id} style={{padding:14,borderRadius:12,border:`1px solid ${g.divergencias?"#eab308":"#22c55e"}`,background:"rgba(15,23,42,.72)",color:"#e2e8f0"}}>
                  <strong>{g.nome}</strong>
                  <div style={{marginTop:6}}>Excel: {g.totalExcel} registros · {moeda.format(g.valorExcel)} | Nexora: {g.totalSistema} registros · {moeda.format(g.valorSistema)}</div>
                  <div style={{marginTop:6,color:g.divergencias?"#fde68a":"#86efac"}}>{g.divergencias?`${g.divergencias} divergência(s) ${g.id==="antigos"?"nos recebimentos antigos — confira os registros abaixo.":"nas entradas do período."}`:"Sem nenhuma divergência neste grupo."}</div>
                </div>)}
                {r.versaoConferencia!==3&&<p style={{color:'#fde68a'}}>Clique em Conferir novamente para atualizar nomes equivalentes e as ações de ajuste.</p>}
                {pendencias.length === 0 && <div style={{padding:"22px 18px",borderRadius:12,border:"1px solid rgba(34,197,94,.3)",background:"rgba(34,197,94,.06)",color:"#bbf7d0",fontWeight:600}}>Nenhuma divergência encontrada nos registros comparados.</div>}
                {pendencias.map((item,i)=>{
                  const motivo=motivoBloqueioSync(item,r);
                  const bloqueioManual=motivoBloqueioSync(item,r,true);
                  const cor=item.situacao==="vermelho"?"#ef4444":"#eab308";
                  const registro=item.excel||item.sistema||{};
                  return <details key={chaveSync(item)} className="nx-conferencia-linha" style={{borderLeftColor:cor}}>
                    <summary>
                      <span className="nx-conferencia-grupo">{item.grupoNome||"Período"}</span>
                      <strong>{registro.conta||registro.placa||registro.cliente||"Registro"}</strong>
                      <span>{dataBR(registro.data)}</span>
                      <strong>{moeda.format(Number(registro.valor||0))}</strong>
                      <span className="nx-conferencia-sinal" style={{color:cor}}>{item.excel&&item.sistema?(item.diferencas?.map(d=>d.nome).join(', ')||'Conferido'):item.excel?'Só no Excel':'Só no Nexora'}</span>
                      <span className="nx-conferencia-comandos">
                        {podeOperarSistema&&tipoConferenciaExcel==='saidas'&&item.excel&&(!bloqueioManual||!item.sistema)&&<button type="button" disabled={operandoConferencia||r.versaoConferencia!==3} onClick={e=>{e.preventDefault();e.stopPropagation();aplicarSaidaExcel(item,item.sistema?'corrigir':'adicionar');}}>{item.sistema?'Usar Excel':'Adicionar às saídas'}</button>}
                        {podeOperarSistema&&tipoConferenciaExcel==='entradas'&&item.excel&&item.sistema&&!bloqueioManual&&<button type="button" disabled={r.versaoConferencia!==3} onClick={e=>{e.preventDefault();e.stopPropagation();sincronizarExcel(true,item);}}>Usar Excel</button>}
                        {podeOperarSistema&&tipoConferenciaExcel==='entradas'&&item.excel&&!item.sistema&&<button type="button" disabled={operandoConferencia||r.versaoConferencia!==3} onClick={e=>{e.preventDefault();e.stopPropagation();adicionarEntradaExcel(item);}}>Importar entrada</button>}
                        <span>Ver diferenças ▾</span>
                      </span>
                    </summary>
                    <div className="nx-conferencia-detalhes">
                    {tipoConferenciaExcel==='saidas'&&item.excel&&!item.sistema&&<div className="nx-conferencia-vincular">
                      <label>Já existe com outro nome? Vincule antes de adicionar:
                        <select value={vinculosEscolhidos[chaveSync(item)]||''} onChange={e=>setVinculosEscolhidos(v=>({...v,[chaveSync(item)]:e.target.value}))}>
                          <option value="">Escolher saída existente</option>
                          {r.detalhes.filter(d=>!d.excel&&d.sistema).map(d=><option key={d.sistema.id} value={String(d.sistema.id)}>{d.sistema.conta} · {dataBR(d.sistema.data)} · {moeda.format(d.sistema.valor)}</option>)}
                        </select>
                      </label>
                      <button type="button" disabled={!vinculosEscolhidos[chaveSync(item)]} onClick={()=>vincularSaidaExcel(item,vinculosEscolhidos[chaveSync(item)])}>Vincular para comparar</button>
                    </div>}
                    {podeOperarSistema && item.sistema?.id != null && <button type="button" style={{...styles.botaoDashboard,marginTop:8}} onClick={()=>{
                      const atual = (tipoConferenciaExcel === "entradas"?entradas:saidas).find(x => x.id === item.sistema.id);
                      if (!atual) return alert("Registro não localizado. Refaça a conferência.");
                      try { sessionStorage.setItem(`nexora:retorno-conferencia:${empresaId}:${usuario?.uid || usuario?.email || ""}`, "1"); } catch {}
                      editar(tipoConferenciaExcel === "entradas"?"entrada":"saida", atual);
                      setAba(tipoConferenciaExcel === "entradas"?"Entradas":"Saídas");
                    }}>Editar registro</button>}
                    {motivo && <div style={{color:"#fbbf24",marginTop:8}}>{bloqueioManual ? bloqueioManual : `Requer sua seleção e conferência: ${motivo}`}</div>}
                    {podeOperarSistema && !bloqueioManual && item.excel && item.sistema && <label style={{display:"block",marginTop:8}}><input type="checkbox" checked={selecionadosSync.includes(chaveSync(item))} onChange={e=>setSelecionadosSync(old=>e.target.checked?[...old,chaveSync(item)]:old.filter(k=>k!==chaveSync(item)))}/> {motivo ? "Conferi: esta linha do Excel corresponde ao registro Nexora exibido. Selecionar para sincronizar." : "Selecionar para sincronizar"}</label>}
                    {item.excel && <div style={{color:"#94a3b8",fontSize:12,marginTop:5}}>Linha {item.excel.linhaExcel} do Excel</div>}
                    {(() => {
                      const rotulos = {data:"Data",tipo:"Tipo",cliente:"Cliente",produto:"Serviço",placa:"Placa",renavan:"Renavan",processo:"Processo",proprietario:"Proprietário",cpf:"CPF",chassi:"Chassi",valor:"Valor",status:"Status",formaPagamento:"Pagamento",diaPago:"Pago dia",categoriaPlaca:"Categoria",observacao:"Observação",conta:"Conta",tipoSaida:"Tipo de saída",categoria:"Centro de custo"};
                      const dif = new Map((item.diferencas || []).map(d => [d.chave === "proprietario" ? "Proprietário" : d.nome,d]));
                      const chaves = [...new Set([...(r.colunasPresentes || []),  ...Object.keys(rotulos).filter(k => dif.has(rotulos[k]))])];
                      ordenarNomeConferencia(chaves);
                      const grupos = [];
                      for (let j=0;j<chaves.length;j+=7) grupos.push(chaves.slice(j,j+7));
                      if (!grupos.length) grupos.push(["data","valor"]);
                      const celula = {padding:"9px 10px",border:"1px solid #475569",textAlign:"left",fontSize:12,overflowWrap:"anywhere",minWidth:85};
                      return grupos.map((grupo,g) => <div key={g} style={{overflowX:"auto",marginTop:10}}>
                        <table style={{width:"100%",borderCollapse:"collapse",tableLayout:"auto",color:"#e2e8f0"}}>
                          <thead><tr><th style={{...celula,background:"#334155"}}>Origem</th>{grupo.map(k=><th key={k} style={{...celula,background:"#334155"}}>{rotulos[k]||k}</th>)}</tr></thead>
                          <tbody>{["excel","sistema"].map(origem=> <tr key={origem}>
                            <th scope="row" style={{...celula,background:origem==="excel"?"#14532d":"#1e3a5f",color:"#fff"}}>{origem==="excel"?"Excel":"Nexora"}</th>
                            {grupo.map(k=>{
                              const reg=item[origem], d=dif.get(rotulos[k]||k);
                              const v=reg && (k==="diaPago"?(reg.diaPago||reg.dataPagamento):reg[k]);
                              const texto=!reg?"Não localizado":origem==="excel" && k==="proprietario" && !r.colunasPresentes.includes(k)?"Refazer conferência":d?String(d[origem]??"(vazio)"):k==="valor"&&v!=null&&v!==""?moeda.format(Number(v)):String(v??"")||"(vazio)";
                              const vermelho=!reg||d?.gravidade==="vermelho";
                              return <td key={k} style={{...celula,background:vermelho?"#450a0a":d?"#422006":"#0f172a",color:vermelho?"#fecaca":d?"#fde68a":"#e2e8f0",fontWeight:!reg||d?700:400}}>{texto}</td>;
                            })}
                          </tr>)}</tbody>
                        </table>
                      </div>);
                    })()}
                    </div>
                  </details>;
                })}
              </div>;
            })()}
          </div>
        )}
      </Card>
      </div>
      </div>
    );
  }

  if (telaConferenciaExcel) {
    return (
      <div style={{padding:"20px 16px 60px",minHeight:"100vh",background:"#060e1d"}}>
        <div style={{maxWidth:1250,margin:"0 auto 22px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap"}}>
          <div>
            <h1 style={{color:"#f8fafc",fontSize:27,margin:"0 0 5px"}}>Conferência de Excel</h1>
            <p style={{color:"#94a3b8",margin:0}}>Entradas e saídas · divergências e ajustes com confirmação</p>
          </div>
          <button type="button" style={{...styles.botaoDashboard,background:"#334155"}} onClick={()=>setTelaConferenciaExcel(false)}>Voltar ao Dashboard</button>
        </div>
        {renderizarConferenciaExcel()}
      </div>
    );
  }

  return (
      <>
      {modalCartaoAberto && (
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
        }}
      >
        <h2 style={{ marginBottom: 20 }}>
          {cartaoSelecionado?.recebimentoCartaoConfirmado?"Editar recebimento de cartão":"Confirmar recebimento de cartão"}
        </h2>

        <div style={{ marginBottom: 12 }}>
          <strong>Cliente:</strong>{" "}
          {cartaoSelecionado?.cliente || "-"}
        </div>

        <div style={{ marginBottom: 12 }}>
          <strong>Valor bruto:</strong>{" "}
          {moeda.format(Number(cartaoSelecionado?.valor || 0))}
        </div>

        <Campo
          label="Data do recebimento"
          tipo="date"
          valor={dataRecebimentoCartao}
          mudar={setDataRecebimentoCartao}
        />

        <Campo
          label="Valor pago pelo cliente (com gorjeta, se houver)"
          valor={valorBrutoCartao}
          mudar={setValorBrutoCartao}
        />
        <p style={{fontSize:12,color:'#cbd5e1'}}>Este valor atualiza a entrada. O líquido abaixo é o depósito da maquininha; a diferença será a taxa.</p>
        <Campo
          label="Valor líquido recebido no banco"
          valor={valorLiquidoCartao}
          mudar={setValorLiquidoCartao}
        />

        <div
          style={{
            display: "flex",
            gap: 10,
            marginTop: 20,
          }}
        >
          <button
            style={styles.botao}
            disabled={operandoCartao}
            onClick={async () => {
              const ok=await confirmarRecebimentoCartao(cartaoSelecionado.id,dataRecebimentoCartao,valorLiquidoCartao,valorBrutoCartao,assinaturaCartao(cartaoSelecionado));
              if(ok)fecharModalReceberCartao();
            }}
          >
            Confirmar
          </button>

          <button
            style={styles.botaoCinza}
            disabled={operandoCartao} onClick={fecharModalReceberCartao}
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )}
        {modoDashboard === "simples" ? (
        <div className="nx-dashboard-executivo" ref={painelExecutivoRef}>
        <div className="nx-dashboard-top" style={styles.dashboardTopo}>
          <div>
            <h1 style={styles.dashboardTitulo}>Dashboard Financeiro</h1>


          </div>

          <div
            className="nx-dashboard-toolbar"
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <button
    style={{
      ...styles.botaoDashboard,
      background:
        modoDashboard === "simples"
          ? "linear-gradient(135deg,#2563eb 0%,#7c3aed 100%)"
          : "#334155",
    }}
    aria-pressed={modoDashboard === "simples"}
    onClick={() => setModoDashboard("simples")} 
  >
    Simples
  </button>

  <button
    style={{
      ...styles.botaoDashboard,
      background:
        modoDashboard === "detalhado"
          ? "linear-gradient(135deg,#2563eb 0%,#7c3aed 100%)"
          : "#334155",
    }}
    aria-pressed={modoDashboard === "detalhado"}
    onClick={() => setModoDashboard("detalhado")} 
  >
    Detalhado
  </button>

  <button
    style={{
      ...styles.botaoDashboard,
      background:
        modoDashboard === "fechamento"
          ? "linear-gradient(135deg,#16a34a 0%,#15803d 100%)"
          : "#334155",
    }}
    aria-pressed={modoDashboard === "fechamento"}
    onClick={() => setModoDashboard("fechamento")} 
  >
    Fechamento
  </button>

            <button type="button" style={{...styles.botaoDashboard,background:"linear-gradient(135deg,#0891b2,#2563eb)"}} onClick={()=>{setMostrarConferenciaExcel(true);setTelaConferenciaExcel(true);}}>
              Conferir Excel
            </button>

            <button style={styles.botaoDashboard} onClick={exportarPDF}>
              Exportar PDF
            </button>

            <button
              style={{
                ...styles.botaoDashboard,
                background: "linear-gradient(135deg,#16a34a 0%,#15803d 100%)",
              }}
              onClick={confirmarFechamentoMes}
            >
              Fechar Mês Financeiro
            </button>

            <button
              style={{
                ...styles.botaoDashboard,
                background: "linear-gradient(135deg,#7c3aed 0%,#6d28d9 100%)",
              }}
              onClick={() => setAba("Histórico Financeiro")}
            >
              Análise Financeira
            </button>
          <details className="nx-periodo-compacto"><summary aria-label="Selecionar período" title="Selecionar período"><CalendarDays size={16}/> <span>Período</span></summary><div className="nx-periodo-panel">
          <div style={styles.formGrid}>
            <label style={styles.label}>
              Começa em
              <input
                type="text"
                placeholder="DD/MM/AAAA"
                value={inicioDigitando}
                onChange={(e) => {
  setInicioDigitando(e.target.value);
}}
onBlur={() => {
  const dataISO = brasilParaISO(inicioDigitando);

  if (
    /^\d{2}\/\d{2}\/\d{4}$/.test(inicioDigitando) &&
    dataValida(dataISO) &&
    dataISO !== inicioMes
  ) {
    salvarInicioPeriodo(dataISO);
  } else {
    setInicioDigitando(isoParaBrasil(inicioMes));
  }
}}
onKeyDown={(e) => {
  if (e.key === "Enter") {
    e.currentTarget.blur();
  }
}}
                style={styles.input}
              />
            </label>

            <label style={styles.label}>
              Fecha em
              <input
                type="text"
                placeholder="DD/MM/AAAA"
                value={fimDigitando}
                onChange={(e) => {
  setFimDigitando(e.target.value);
}}
onBlur={() => {
  const dataISO = brasilParaISO(fimDigitando);

  if (
    /^\d{2}\/\d{2}\/\d{4}$/.test(fimDigitando) &&
    dataValida(dataISO) &&
    dataISO !== fimMes
  ) {
    salvarFimPeriodo(dataISO);
  } else {
    setFimDigitando(isoParaBrasil(fimMes));
  }
}}
onKeyDown={(e) => {
  if (e.key === "Enter") {
    e.currentTarget.blur();
  }
}}
                style={styles.input}
              />
            </label>
          </div>
        </div></details>
          </div>
        </div>



        {modoFechamento ? (
    <PainelFechamento />
  ) : (
    <div className="nx-kpis-principais" style={styles.kpisModernos}>
      {kpis.map(([titulo, valor]) => (
        <KpiComAjuda
          key={titulo}
          titulo={titulo}
          valor={moeda.format(valor)}
        />
      ))}
    </div>
  )}

        <section className="nx-meta-executiva">
          <div className="nx-meta-info"><strong>Meta mensal · {moeda.format(metaMensal || 0)}</strong><span>Projeção: {moeda.format(projecaoMes)}</span></div>
          <div className="nx-meta-progress"><strong>{percentualMeta.toFixed(1)}%</strong><span>Meta mensal</span><progress max={100} value={Math.max(0, Math.min(100, percentualMeta || 0))}/></div>
        </section>
        <div
  className="dashboard-graficos-executivos"
  style={{ width: "100%", minWidth: 0 }}
>
          <div style={{ minWidth: 0 }}>
            <Card titulo="Vendas por dia">
              <GraficoLinha
                dados={vendasPorDia}
                compacto
                moeda={moeda}
                linhas={[
                  {
                    dataKey: "valor",
                    name: "Vendas",
                    stroke: "#38bdf8",
                  },
                ]}
              />
            </Card>
          </div>

          <div style={{ minWidth: 0 }}>
            <Card
              titulo={`Quantidade de serviços por dia · Total: ${totalServicosGrafico}`}
            >
              <GraficoBarras
                dados={servicosPorDia}
                compacto
                moeda={null}
                xKey="data"
                dataKey="quantidade"
                nome="Serviços"
              />
            </Card>
          </div>
        </div>

        </div>
        ) : (<>
        <div className="nx-dashboard-top" style={styles.dashboardTopo}>
          <div>
            <h1 style={styles.dashboardTitulo}>Dashboard Financeiro</h1>

            <p style={styles.dashboardSubtitulo}>
              Visão geral operacional e financeira
            </p>
          </div>

          <div
            className="nx-dashboard-toolbar"
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <button
    style={{
      ...styles.botaoDashboard,
      background:
        modoDashboard === "simples"
          ? "linear-gradient(135deg,#2563eb 0%,#7c3aed 100%)"
          : "#334155",
    }}
    aria-pressed={modoDashboard === "simples"}
    onClick={() => setModoDashboard("simples")} 
  >
    Simples
  </button>

  <button
    style={{
      ...styles.botaoDashboard,
      background:
        modoDashboard === "detalhado"
          ? "linear-gradient(135deg,#2563eb 0%,#7c3aed 100%)"
          : "#334155",
    }}
    aria-pressed={modoDashboard === "detalhado"}
    onClick={() => setModoDashboard("detalhado")} 
  >
    Detalhado
  </button>

  <button
    style={{
      ...styles.botaoDashboard,
      background:
        modoDashboard === "fechamento"
          ? "linear-gradient(135deg,#16a34a 0%,#15803d 100%)"
          : "#334155",
    }}
    aria-pressed={modoDashboard === "fechamento"}
    onClick={() => setModoDashboard("fechamento")} 
  >
    Fechamento
  </button>

            <button type="button" style={{...styles.botaoDashboard,background:"linear-gradient(135deg,#0891b2,#2563eb)"}} onClick={()=>{setMostrarConferenciaExcel(true);setTelaConferenciaExcel(true);}}>
              Conferir Excel
            </button>

            <button style={styles.botaoDashboard} onClick={exportarPDF}>
              Exportar PDF
            </button>

            <button
              style={{
                ...styles.botaoDashboard,
                background: "linear-gradient(135deg,#16a34a 0%,#15803d 100%)",
              }}
              onClick={confirmarFechamentoMes}
            >
              Fechar Mês Financeiro
            </button>

            <button
              style={{
                ...styles.botaoDashboard,
                background: "linear-gradient(135deg,#7c3aed 0%,#6d28d9 100%)",
              }}
              onClick={() => setAba("Histórico Financeiro")}
            >
              Análise Financeira
            </button>
          <details className="nx-periodo-compacto"><summary aria-label="Selecionar período" title="Selecionar período"><CalendarDays size={16}/> <span>Período</span></summary><div className="nx-periodo-panel">
          <div style={styles.formGrid}>
            <label style={styles.label}>
              Começa em
              <input
                type="text"
                placeholder="DD/MM/AAAA"
                value={inicioDigitando}
                onChange={(e) => {
  setInicioDigitando(e.target.value);
}}
onBlur={() => {
  const dataISO = brasilParaISO(inicioDigitando);

  if (
    /^\d{2}\/\d{2}\/\d{4}$/.test(inicioDigitando) &&
    dataValida(dataISO) &&
    dataISO !== inicioMes
  ) {
    salvarInicioPeriodo(dataISO);
  } else {
    setInicioDigitando(isoParaBrasil(inicioMes));
  }
}}
onKeyDown={(e) => {
  if (e.key === "Enter") {
    e.currentTarget.blur();
  }
}}
                style={styles.input}
              />
            </label>

            <label style={styles.label}>
              Fecha em
              <input
                type="text"
                placeholder="DD/MM/AAAA"
                value={fimDigitando}
                onChange={(e) => {
  setFimDigitando(e.target.value);
}}
onBlur={() => {
  const dataISO = brasilParaISO(fimDigitando);

  if (
    /^\d{2}\/\d{2}\/\d{4}$/.test(fimDigitando) &&
    dataValida(dataISO) &&
    dataISO !== fimMes
  ) {
    salvarFimPeriodo(dataISO);
  } else {
    setFimDigitando(isoParaBrasil(fimMes));
  }
}}
onKeyDown={(e) => {
  if (e.key === "Enter") {
    e.currentTarget.blur();
  }
}}
                style={styles.input}
              />
            </label>
          </div>
        </div></details>
          </div>
        </div>



        {modoFechamento ? (
    <PainelFechamento />
  ) : (
    <div style={styles.kpisModernos}>
      {kpis.map(([titulo, valor]) => (
        <KpiComAjuda
          key={titulo}
          titulo={titulo}
          valor={moeda.format(valor)}
        />
      ))}
    </div>
  )}

        <Card titulo="Cartões a receber">
    <div style={styles.kpisModernos}>
      <KpiComAjuda
  titulo="Cartões Pendentes"
  valor={moeda.format(valorCartoesAReceberHoje)}
  subtitulo={`${quantidadeCartoesPendentes} cartões`}
/>

<KpiComAjuda
  titulo="Recebidos Hoje"
  valor={moeda.format(valorRecebidoHoje)}
  subtitulo={`${quantidadeRecebidosHoje} cartões`}
/>

<KpiComAjuda
  titulo="Próximo Recebimento"
  valor={moeda.format(valorCartoesAReceberAmanha)}
  subtitulo={`${quantidadeCartoesAmanha} cartões previstos`}
/>
    </div>

    <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
      <button
        style={mostrarCartoesAReceber ? styles.botao : styles.botaoCinza}
        onClick={() => setMostrarCartoesAReceber(!mostrarCartoesAReceber)}
      >
        {mostrarCartoesAReceber
          ? "Ocultar cartões a receber"
          : "Ver cartões a receber"}
      </button>
    </div>
  </Card>

  {mostrarCartoesAReceber && (
    <Card titulo="Detalhes dos cartões a receber">
      <h3>Cartões em aberto</h3>
      <div
    style={{
      display: "flex",
      gap: 10,
      marginBottom: 16,
      flexWrap: "wrap",
      alignItems: "center",
    }}
  >
    <span style={{ color: "#cbd5e1" }}>
      Filtrar mês:
    </span>

    <select
      value={mesCartoesFiltro}
      onChange={(e) => { setMesCartoesFiltro(e.target.value); setCartoesSelecionados([]); setHistoricoCartoesSelecionados([]); }}
      style={{
        background: "#0f172a",
        color: "#fff",
        border: "1px solid #334155",
        borderRadius: 10,
        padding: "10px 12px",
      }}
    >
      <option value="">Todos</option>

      {mesesCartoesPendentes.map((mes) => (
        <option key={mes} value={mes}>
    {nomeMesCartao(mes)}
  </option>
      ))}
    </select>
  </div>
      <div
    style={{
      display: "flex",
      gap: 10,
      marginBottom: 16,
      flexWrap: "wrap",
    }}
  >
    <button
      style={styles.botaoCinza}
      onClick={() => {
        if (!mesCartoesFiltro) {
          alert("Escolha um mês primeiro.");
          return;
        }

        setCartoesSelecionados(
          cartoesPendentesFiltrados.map((x) => x.id)
        );
      }}
    >
      Selecionar mês
    </button>
      <button
        style={styles.botaoCinza}
        onClick={() =>
            setCartoesSelecionados(
      cartoesPendentesFiltrados.map((x) => x.id)
    )
        }
      >
        Selecionar todos
      </button>

      <button
        style={styles.botaoCinza}
        onClick={() => setCartoesSelecionados([])}
      >
        Limpar seleção
      </button>

      <button
      style={styles.botao}
      disabled={operandoCartao} onClick={async () => {
        if(!cartoesSelecionados.length)return;
        const ok=await confirmarRecebimentoCartoesEmLote(cartoesSelecionados);
        if(ok)setCartoesSelecionados([]);
      }}
    >
      Receber selecionados ({cartoesSelecionados.length})
    </button>
    </div>
        {cartoesPendentesFiltrados.length === 0 ? (
          <p style={styles.vazio}>Nenhum cartão pendente de recebimento.</p>
        ) : (
          <Tabela
            colunas={[
      "",
      "Cliente",
      "Placa",
      "Produto",
      "Pagamento",
      "Data da venda",
"Recebido em",
      "Valor venda",
      "Processo",
      "Ação",
    ]}
            dados={cartoesPendentesFiltrados
              .sort((a, b) =>
                String(a.dataPagamento || "").localeCompare(
                  String(b.dataPagamento || "")
                )
              )
              .map((entrada) => [
                <input
      type="checkbox"
      checked={cartoesSelecionados.includes(entrada.id)}
      onChange={(e) => {
        if (e.target.checked) {
          setCartoesSelecionados((old) => [...old, entrada.id]);
        } else {
          setCartoesSelecionados((old) =>
            old.filter((id) => id !== entrada.id)
          );
        }
      }}
    />,
                entrada.cliente || "-",
                entrada.placa || "-",
                entrada.produto || "-",
                entrada.formaPagamento || "-",
                dataBR(entrada.data),
entrada.recebimentoCartaoConfirmado
  ? dataBR(entrada.dataRecebimentoCartao)
  : "-",
                moeda.format(Number(entrada.valor || 0)),
                entrada.processo || "-",
    <div
      key={entrada.id}
      style={{
        display: "flex",
        gap: 6,
        flexWrap: "wrap",
      }}
    >
      {!entrada.recebimentoCartaoConfirmado ? (
        <button
          style={styles.botao}
          disabled={operandoCartao} onClick={() => abrirModalReceberCartao(entrada)}
        >
          Receber
        </button>
      ) : (
        <>
          <span
            style={{
              color: "#22c55e",
              fontWeight: 700,
              alignSelf: "center",
            }}
          >
            ✔ Recebido
          </span>

          <button
            style={styles.botaoCinza}
            disabled={operandoCartao} onClick={() => desfazerRecebimentoCartao(entrada.id)}
          >
            Desfazer repasse
          </button>
          <button type="button" disabled={operandoCartao} style={styles.editar} onClick={()=>abrirModalReceberCartao(entrada)}>Editar recebimento</button>

          <button
            style={{
              ...styles.botaoCinza,
              background: "#7f1d1d",
            }}
            onClick={() =>
              excluirHistoricoRecebimentoCartao(entrada.id)
            }
          >
            Excluir histórico
          </button>
        </>
      )}
    </div>
              ])}
          />
        )}
        <div style={{marginTop: 20}}>
          <button style={styles.botaoCinza} aria-expanded={mostrarHistoricoCartoes} onClick={() => { setMostrarHistoricoCartoes(v => !v); setHistoricoCartoesSelecionados([]); }}>
            {mostrarHistoricoCartoes ? "Ocultar histórico" : "Ver histórico de recebimentos"} ({cartoesHistoricoFiltrados.length})
          </button>
        </div>
        {mostrarHistoricoCartoes && <div style={{marginTop: 16}}>
          <div style={{display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16}}>
            <button style={styles.botaoCinza} onClick={() => setHistoricoCartoesSelecionados(cartoesHistoricoFiltrados.map(x => x.id))}>Selecionar histórico</button>
            <button style={styles.botaoCinza} onClick={() => setHistoricoCartoesSelecionados([])}>Limpar seleção</button>
    <button
      style={{
        ...styles.botaoCinza,
        background: "#7f1d1d",
      }}
      disabled={operandoCartao} onClick={async () => {
        if(!historicoCartoesSelecionados.length)return;
        if(!window.confirm(`Ocultar ${historicoCartoesSelecionados.length} cartões do histórico? Os depósitos serão mantidos.`))return;
        const ok=await excluirHistoricoRecebimentoCartao(historicoCartoesSelecionados);
        if(ok)setHistoricoCartoesSelecionados([]);
      }}
    >
      Excluir histórico selecionados ({historicoCartoesSelecionados.length})
    </button>
          </div>
        {cartoesHistoricoFiltrados.length === 0 ? (
          <p style={styles.vazio}>Nenhum cartão recebido neste filtro.</p>
        ) : (
          <Tabela
            colunas={[
      "",
      "Cliente",
      "Placa",
      "Produto",
      "Pagamento",
      "Data da venda",
"Recebido em",
      "Valor venda",
      "Processo",
      "Ação",
    ]}
            dados={cartoesHistoricoFiltrados
              .sort((a, b) =>
                String(b.dataRecebimentoCartao || "").localeCompare(
                  String(a.dataRecebimentoCartao || "")
                )
              )
              .map((entrada) => [
                <input
      type="checkbox"
      checked={historicoCartoesSelecionados.includes(entrada.id)}
      onChange={(e) => {
        if (e.target.checked) {
          setHistoricoCartoesSelecionados((old) => [...old, entrada.id]);
        } else {
          setHistoricoCartoesSelecionados((old) =>
            old.filter((id) => id !== entrada.id)
          );
        }
      }}
    />,
                entrada.cliente || "-",
                entrada.placa || "-",
                entrada.produto || "-",
                entrada.formaPagamento || "-",
                dataBR(entrada.data),
entrada.recebimentoCartaoConfirmado
  ? dataBR(entrada.dataRecebimentoCartao)
  : "-",
                moeda.format(Number(entrada.valor || 0)),
                entrada.processo || "-",
    <div
      key={entrada.id}
      style={{
        display: "flex",
        gap: 6,
        flexWrap: "wrap",
      }}
    >
      {!entrada.recebimentoCartaoConfirmado ? (
        <button
          style={styles.botao}
          disabled={operandoCartao} onClick={() => abrirModalReceberCartao(entrada)}
        >
          Receber
        </button>
      ) : (
        <>
          <span
            style={{
              color: "#22c55e",
              fontWeight: 700,
              alignSelf: "center",
            }}
          >
            ✔ Recebido
          </span>

          <button
            style={styles.botaoCinza}
            disabled={operandoCartao} onClick={() => desfazerRecebimentoCartao(entrada.id)}
          >
            Desfazer repasse
          </button>
          <button type="button" disabled={operandoCartao} style={styles.editar} onClick={()=>abrirModalReceberCartao(entrada)}>Editar recebimento</button>

          <button
            style={{
              ...styles.botaoCinza,
              background: "#7f1d1d",
            }}
            onClick={() =>
              excluirHistoricoRecebimentoCartao(entrada.id)
            }
          >
            Excluir histórico
          </button>
        </>
      )}
    </div>
              ])}
          />
        )}
        </div>}
      </Card>
    )}

          {modoDetalhado && (
            <Card titulo="Fechamento do caixa">
              <div style={styles.kpisModernos}>
                <KpiComAjuda
                  titulo="Serviços Realizados"
                  valor={`${servicosRealizadosPeriodo}`}
                />

                <KpiComAjuda
                  titulo="Notas Antigas Recebidas"
                  valor={`${quantidadeRecebimentosAntigos}`}
                />

                <KpiComAjuda
                  titulo="Valor de Notas Antigas"
                  valor={moeda.format(valorRecebimentosAntigos)}
                />

                <KpiComAjuda
                  titulo="Recebimentos Antigos"
                  valor={moeda.format(indicadores.recebimentosAntigos || 0)}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 10,
                  marginTop: 16,
                  flexWrap: "wrap",
                }}
              >
                <button
                  style={
                    mostrarRecebimentosAntigos ? styles.botao : styles.botaoCinza
                  }
                  onClick={() =>
                    setMostrarRecebimentosAntigos(!mostrarRecebimentosAntigos)
                  }
                >
                  {mostrarRecebimentosAntigos
                    ? "Ocultar recebimentos antigos"
                    : "Ver recebimentos antigos"}
                </button>
              </div>
            </Card>
          )}

          {modoDetalhado && mostrarRecebimentosAntigos && (
            <Card titulo="Notas antigas recebidas neste período">
              {recebimentosAntigosDetalhados.length === 0 ? (
                <p style={styles.vazio}>
                  Nenhuma nota antiga foi recebida neste período.
                </p>
              ) : (
                <Tabela
                  colunas={[
                    "Cliente",
                    "Placa",
                    "Produto",
                    "Data venda",
                    "Dia pago",
                    "Pagamento",
                    "Valor",
                    "Processo",
                  ]}
                  dados={recebimentosAntigosDetalhados.map((entrada) => [
                    entrada.cliente || "-",
                    entrada.placa || "-",
                    entrada.produto || "-",
                    dataBR(entrada.data),
                    dataBR(dataRecebimentoEntrada(entrada)),
                    entrada.formaPagamento || "-",
                    moeda.format(Number(entrada.valor || 0)),
                    entrada.processo || "-",
                  ])}
                />
              )}
            </Card>
          )}

          {modoDetalhado && (
            <Card titulo="Comparativos Inteligentes">
              
 <CardRitmoMes
  periodoAtual={`${dataBR(inicioMes)} a ${dataBR(
    fimAnaliseComparativo
  )}`}
  periodoProjecao={`${dataBR(inicioMes)} a ${dataBR(fimMes)}`}
  faturado={vendaMesAtual}
  projecao={projecaoRitmoMes}
  meta={metaMensal}
  diferencaMeta={diferencaMetaProjetada}
  bateMeta={bateMetaProjetada}
  percentualMeta={percentualMetaProjetada}
  variacao={variacaoMes}
  maturidadeProjecao={confiancaProjecao}
  nivelMaturidadeProjecao={nivelConfiancaProjecao}
/>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))",
                  gap: 20,
                }}
              >
                <CardComparativo
                  titulo="Semana atual vs semana anterior"
                  descricao="Compara os últimos 7 dias do período selecionado com os 7 dias imediatamente anteriores."
                  periodoAtual={`${dataBR(inicioSemanaAtual)} a ${dataBR(
                    fimSemanaAtual
                  )}`}
                  periodoAnterior={`${dataBR(inicioSemanaAnterior)} a ${dataBR(
                    fimSemanaAnterior
                  )}`}
                  atual={vendaSemanaAtual}
                  anterior={vendaSemanaAnterior}
                  variacao={variacaoSemana}
                />

                <CardComparativo
                  titulo="Mês atual vs mês anterior"
                  descricao="Compara o mês atual até a data de hoje com o mesmo ponto do mês financeiro anterior."
                  periodoAtual={`${dataBR(inicioMes)} a ${dataBR(fimAnaliseComparativo)}`}
                  periodoAnterior={`${dataBR(inicioMesAnterior)} a ${dataBR(
                    fimMesAnteriorComparativo
                  )}`}
                  atual={vendaMesAtual}
                  anterior={vendaMesAnterior}
                  variacao={variacaoMes}
                />

                
              </div>
            </Card>
          )}

        <div
  className="dashboard-graficos-executivos"
  style={{ width: "100%", minWidth: 0 }}
>
          <div style={{ minWidth: 0 }}>
            <Card titulo="Vendas por dia">
              <GraficoLinha
                dados={vendasPorDia}
                moeda={moeda}
                linhas={[
                  {
                    dataKey: "valor",
                    name: "Vendas",
                    stroke: "#38bdf8",
                  },
                ]}
              />
            </Card>
          </div>

          <div style={{ minWidth: 0 }}>
            <Card
              titulo={`Quantidade de serviços por dia · Total: ${totalServicosGrafico}`}
            >
              <GraficoBarras
                dados={servicosPorDia}
                moeda={null}
                xKey="data"
                dataKey="quantidade"
                nome="Serviços"
              />
            </Card>
          </div>
        </div>

        <Card titulo="DRE gerencial simples">
          <div style={styles.kpisModernos}>
            <KpiComAjuda
              titulo="Receita Operacional"
              valor={moeda.format(receitaOperacional)}
            />

            <KpiComAjuda
              titulo="Despesas Operacionais"
              valor={moeda.format(despesasOperacionais)}
            />

            <KpiComAjuda
              titulo="Resultado Operacional"
              valor={moeda.format(resultadoOperacional)}
            />

            <KpiComAjuda
              titulo="Margem Operacional"
              valor={`${margemOperacional.toFixed(1)}%`}
            />
          </div>
        </Card>

        <Card titulo="Meta mensal">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 20,
              flexWrap: "wrap",
              marginBottom: 20,
            }}
          >
            <div>
              <p
                style={{
                  color: "#94a3b8",
                  margin: 0,
                  fontSize: 14,
                }}
              >
                Meta atual do mês
              </p>

              <h2
                style={{
                  color: "#f8fafc",
                  margin: "5px 0 0 0",
                  fontSize: 30,
                }}
              >
                {moeda.format(metaMensal || 0)}
              </h2>
            </div>

            {podeEditarMeta && (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <input
                  type="number"
                  value={metaMensal}
                  onChange={(e) => setMetaMensal(Number(e.target.value))}
                  placeholder="Nova meta"
                  style={{
                    background: "#0f172a",
                    border: "1px solid #334155",
                    borderRadius: 12,
                    color: "#fff",
                    padding: "12px 14px",
                    minWidth: 180,
                    fontSize: 15,
                  }}
                />

                <label
                  style={{
                    color: "#94a3b8",
                    fontSize: 14,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  Data Provável de Fechamento
                  <span
                    style={{
                      color: "#64748b",
                      fontSize: 12,
                    }}
                  >
                    Usada para calcular a projeção do período.
                  </span>

                  <input
                    type="date"
                    value={fechamentoProvavel}
                    onChange={(e) => {
                      const novaData = e.target.value;
                      setFechamentoProvavel(novaData);
                    }}
                    style={{
                      background: "#0f172a",
                      border: "1px solid #334155",
                      borderRadius: 12,
                      color: "#fff",
                      padding: "12px 14px",
                      minWidth: 180,
                      fontSize: 15,
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          <div className="nx-meta-progress"><strong>{percentualMeta.toFixed(1)}%</strong><span>Meta mensal</span><progress max={100} value={Math.max(0, Math.min(100, percentualMeta || 0))}/></div>
          <div className="nx-meta-metrics" style={styles.kpisModernos}>
            <KpiComAjuda titulo="% Meta" valor={`${percentualMeta.toFixed(1)}%`} />

            <KpiComAjuda
              titulo="Falta para meta"
              valor={moeda.format(Math.max(faltaMeta, 0))}
            />

            <KpiComAjuda
              titulo="Meta diária necessária"
              valor={moeda.format(mediaNecessaria)}
            />

            <KpiComAjuda titulo="Projeção mês" valor={moeda.format(projecaoMes)} />
          </div>
        </Card>
        </>)}
      </>
    );
  }