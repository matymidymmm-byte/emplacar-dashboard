import {normalizarStatusPagamento,statusAReceber,padronizarStatusAReceber} from './services/statusPagamento.js';
import {importarEntradaConferencia} from './services/importarEntradaConferencia.js';
import {corrigirSaidaConferencia} from './services/conferenciaFinanceira.js';
import {receberCartao, desfazerCartao, ocultarHistoricoCartao, assinaturaCartao} from './services/recebimentosCartao.js';
import {aplicarPagamentoRelacao, desfazerPagamentoRelacao, removerHistoricoRelacao} from './services/pagamentosRelacoes.js';
import {contaLancada} from './components/recorrenciasUtils.js';
import {mensagemErroLogin} from './services/loginExistente.js';
import {resolverAcessoExistente} from './services/googleExistente.js';
import { createPortal } from "react-dom";
import { Sun, Moon, MoonStar, Check } from "lucide-react";
import { salvarBackup, lerBackup, limparBackupsAntigos } from "./services/armazenamentoBackups.js";
import { salvarSistema, observarSistema, transformarSistema } from "./services/armazenamentoEntradas.js";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import MovimentacoesInternas from "./pages/MovimentacoesInternas.jsx";
import PortalSuperadmin from "./pages/PortalSuperadmin.jsx";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  addDoc,
  getDocs,
  runTransaction,
} from "firebase/firestore";
import DadosEmpresa from "./pages/DadosEmpresa.jsx";

import { auth, db } from "./services/firebase.js";
import styles from "./styles/styles.js";

import Sidebar from "./components/Sidebar.jsx";
import HistoricoFinanceiro from "./pages/HistoricoFinanceiro.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import Entradas from "./pages/Entradas.jsx";
import Saidas from "./pages/Saidas.jsx";
import Contas from "./pages/Contas.jsx";
import Clientes from "./pages/Clientes.jsx";
import Pendencias from "./pages/Pendencias.jsx";
import Estoque from "./pages/Estoque.jsx";
const EstoqueOtimizado = memo(Estoque);
import Importacao from "./pages/Importacao.jsx";
function ImportacaoInterna({props, tipo}) {
 const [aberto,setAberto]=useState(false);
 return <div style={{marginBottom:12}}><button style={styles.botao} onClick={()=>{props.setTextoImportacao("");props.setResultadoImportacao("");setAberto(v=>!v);}}>{aberto?"Fechar importação":"Importar Excel"}</button>{aberto&&<Importacao {...props} aba={tipo}/>}</div>;
}
import RelatorioDiario from "./pages/RelatorioDiario.jsx";
import Login from "./pages/Login.jsx";
import Acessos from "./pages/Acessos.jsx";
import Atualizacoes from "./pages/Atualizacoes.jsx";
import HistoricoAlteracoes from "./pages/HistoricoAlteracoes.jsx";

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [erroAuth,setErroAuth]=useState("");
  const [provedorLogin,setProvedorLogin]=useState("");
  const [carregandoAuth, setCarregandoAuth] = useState(true);
  const [acesso, setAcesso] = useState(null);
  const [carregandoAcesso, setCarregandoAcesso] = useState(true);
  const [empresasPortal, setEmpresasPortal] = useState([]);
const [empresaSelecionadaSuperadmin, setEmpresaSelecionadaSuperadmin] =
  useState("");

  useEffect(() => {
    let versao=0,ativo=true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const atual=++versao;
      setCarregandoAuth(true);setErroAuth("");setAcesso(null);setEmpresaSelecionadaSuperadmin("");
      try{
        const provedor=user?(await user.getIdTokenResult()).signInProvider:'';
        if(!ativo||atual!==versao)return;
        setProvedorLogin(provedor||'');setCarregandoAcesso(Boolean(user));setUsuario(user);
      }catch(e){if(ativo&&atual===versao){setUsuario(null);setCarregandoAcesso(false);setErroAuth(mensagemErroLogin(e));}}
      finally{if(ativo&&atual===versao)setCarregandoAuth(false);}
    });

    return () => {ativo=false;unsubscribe();};
  }, []);

  useEffect(() => {
    if (!usuario?.email) {
      setCarregandoAcesso(false);
      return;
    }

    const email = usuario.email.toLowerCase();

    let cancelarAcessoEmpresa = null;

    const cancelarAcessoGlobal = onSnapshot(
      doc(db, "acessos", email),
      (snapshotGlobal) => {
        if(cancelarAcessoEmpresa){cancelarAcessoEmpresa();cancelarAcessoEmpresa=null;}
        if (!snapshotGlobal.exists()) {
          setAcesso(null);
          setCarregandoAcesso(false);
          return;
        }

        const acessoGlobal = snapshotGlobal.data();
        const empresaIdUsuario = acessoGlobal?.empresaId;

        if (!empresaIdUsuario) {
          setAcesso(resolverAcessoExistente(acessoGlobal,null,usuario,provedorLogin));
          setCarregandoAcesso(false);
          return;
        }

        if (cancelarAcessoEmpresa) {
          cancelarAcessoEmpresa();
        }

        cancelarAcessoEmpresa = onSnapshot(
          doc(db, "empresas", empresaIdUsuario, "acessos", email),
          (snapshotEmpresa) => {
            const acessoEmpresa = snapshotEmpresa.exists()
              ? snapshotEmpresa.data()
              : acessoGlobal;

            const acessoFinal = resolverAcessoExistente(acessoGlobal,snapshotEmpresa.exists()?acessoEmpresa:null,usuario,provedorLogin);

            setAcesso(acessoFinal);

            if (acessoFinal?.bloqueado === true) {
              auth.signOut();
            }

            setCarregandoAcesso(false);
          }, erro=>{setAcesso({status:'pendente',motivoAcesso:'Não foi possível consultar seu acesso: '+erro.message});setCarregandoAcesso(false);}
        );
      }, erro=>{setAcesso({status:'pendente',motivoAcesso:'Não foi possível consultar seu acesso: '+erro.message});setCarregandoAcesso(false);}
    );

    return () => {
      cancelarAcessoGlobal();

      if (cancelarAcessoEmpresa) {
        cancelarAcessoEmpresa();
      }
    };
  }, [usuario,provedorLogin]);
useEffect(() => {
  async function carregarEmpresas() {
    if (
      String(acesso?.nivel || "").toLowerCase() !== "superadmin" || acesso?.status !== 'aprovado' || acesso?.bloqueado === true
    ) {
      return;
    }

    try {
      const snapshot = await getDocs(collection(db, "empresas"));

      const lista = snapshot.docs.map((docItem) => ({
        id: docItem.id,
        ...docItem.data(),
      }));

      lista.sort((a, b) =>
        String(a.nome || a.id).localeCompare(
          String(b.nome || b.id)
        )
      );

      setEmpresasPortal(lista);
    } catch (erro) {
      console.error(erro);
    }
  }

  carregarEmpresas();
}, [acesso]);
  if (carregandoAuth) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#050816",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Carregando...
      </div>
    );
  }

  if (!usuario) {
    return <Login erroExterno={erroAuth} />;
  }

  if (carregandoAcesso) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#050816",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Carregando acesso...
      </div>
    );
  }

  if (!acesso || acesso.status !== "aprovado" || acesso.bloqueado === true) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#050816",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 16,
          textAlign: "center",
        }}
      >
        <h1>{acesso?.bloqueado ? "Conta bloqueada" : "Acesso ao Nexora"}</h1>

        <p>
          {acesso?.motivoAcesso || (acesso?.bloqueado ? "Seu acesso foi bloqueado pelo administrador." : "Use uma conta já cadastrada e aprovada. Se precisar vincular Google, saia e entre com sua senha habitual.")}
        </p>

        <button
          onClick={async () => {
            await auth.signOut();
          }}
          style={{
            padding: 12,
            borderRadius: 10,
            border: "none",
            background: "#5b5cff",
            color: "#fff",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          Sair
        </button>
      </div>
    );
  }

  const ehSuperadminGlobal =
  String(acesso?.nivel || "").toLowerCase() === "superadmin";

if (ehSuperadminGlobal && !empresaSelecionadaSuperadmin) {
  return (
    <PortalSuperadmin
      empresas={empresasPortal}
      usuario={usuario}
      entrarNaEmpresa={setEmpresaSelecionadaSuperadmin}
    />
  );
}

const acessoFinal = ehSuperadminGlobal
  ? {
      ...acesso,
      empresaId: empresaSelecionadaSuperadmin,
    }
  : acesso;

return (
  <Sistema
    key={acessoFinal.empresaId}
    usuario={usuario}
    acesso={acessoFinal}
    trocarEmpresaSuperadmin={() => setEmpresaSelecionadaSuperadmin("")}
  />
);
}

function Sistema({ usuario, acesso, trocarEmpresaSuperadmin }) {
  const hoje = new Date().toLocaleDateString("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
  const empresaId = acesso?.empresaId;

  if (!empresaId) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#050816",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 16,
          textAlign: "center",
        }}
      >
        <h1>Usuário sem empresa vinculada</h1>

        <p>Entre em contato com o administrador.</p>
      </div>
    );
  }

  const nivelAcesso = String(acesso?.nivel || "socio").toLowerCase();

  const ehSuperadmin = nivelAcesso === "superadmin";
  const ehAdmin = nivelAcesso === "admin";
  const ehSocio = nivelAcesso === "socio";
  const ehLojista = nivelAcesso === "lojista" || nivelAcesso === "operador";

  const podeAdministrarEmpresa = ehSuperadmin || ehAdmin;
  const podeGerenciarAcessos = ehSuperadmin || ehAdmin;
  const podeConfigurarSistema = ehSuperadmin || ehAdmin;
  const podeGerenciarBackups = ehSuperadmin || ehAdmin;
  const podeLimparSistema = ehSuperadmin || ehAdmin;
  const podeEditarMeta = ehSuperadmin || ehAdmin;
  const podeVerFinanceiro = true;
  const podeOperarSistema = ehSuperadmin || ehAdmin || ehSocio || ehLojista;

  const docSistema = doc(db, "empresas", empresaId, "sistema", "dados");

  const docBackup = (id) =>
    doc(db, "empresas", empresaId, "backupsAutomaticos", id);

  const timerLiberacaoRef = useRef(null);
  const dadosRecebidosRef = useRef({});
  const revisaoEntradasAplicadaRef = useRef(-1);
  const gravacoesPendentesRef = useRef(new Map());
  const gravacaoEmCursoRef = useRef(false);
  const timerGravacaoRef = useRef(null);
  const ativoGravacaoRef = useRef(true);
  useEffect(()=>{ativoGravacaoRef.current=true;return ()=>{ativoGravacaoRef.current=false;clearTimeout(timerGravacaoRef.current);clearTimeout(timerLiberacaoRef.current);};},[]);
  const nuvemCarregadaRef = useRef(false);
  const podeSalvarRef = useRef(false);

  const [nuvemCarregada, setNuvemCarregada] = useState(false);
  const [tema, setTema] = useState(() => { try { const salvo = localStorage.getItem("nexora-tema"); return ["claro", "escuro", "dark"].includes(salvo) ? salvo : "claro"; } catch { return "claro"; } });
  useEffect(() => { try { localStorage.setItem("nexora-tema", tema); } catch {} }, [tema]);
  const [menuMobile, setMenuMobile] = useState(false);
  const [menuRecolhido, setMenuRecolhido] = useState(false);
  const [mobile, setMobile] = useState(window.innerWidth <= 900);

  const [aba, setAba] = useState("Dashboard");
  
  const [diaInicioMesFinanceiro, setDiaInicioMesFinanceiro] = useState(1);

  function calcularInicioMesFinanceiro() {
    if (historicoFechamentos.length > 0) {
      const ultimoFechamento = [...historicoFechamentos].sort((a, b) =>
        String(b.fim || b.dataFechamento || "").localeCompare(
          String(a.fim || a.dataFechamento || "")
        )
      )[0];

      const dataFinal = ultimoFechamento?.fim || ultimoFechamento?.dataFechamento;

      if (dataFinal) {
        const data = new Date(dataFinal + "T00:00:00");
        data.setDate(data.getDate() + 1);
        return data.toISOString().slice(0, 10);
      }
    }

    const hojeData = new Date();
    const ano = hojeData.getFullYear();
    const mes = hojeData.getMonth();
    const diaAtual = hojeData.getDate();

    const inicio =
      diaAtual >= diaInicioMesFinanceiro
        ? new Date(ano, mes, diaInicioMesFinanceiro)
        : new Date(ano, mes - 1, diaInicioMesFinanceiro);

    return inicio.toISOString().slice(0, 10);
  }

  const [inicioMes, setInicioMes] = useState(hoje);

  function calcularFimMesFinanceiro() {
    const inicio = new Date(calcularInicioMesFinanceiro() + "T00:00:00");

    const fim = new Date(
      inicio.getFullYear(),
      inicio.getMonth() + 1,
      inicio.getDate() - 1
    );

    return fim.toISOString().slice(0, 10);
  }

  const [fimMes, setFimMes] = useState(hoje);

  const [metaMensal, setMetaMensal] = useState(0);
  const [modoRibbonPadrao, setModoRibbonPadrao] = useState("2X");
  const [inicioPeriodoSalvo, setInicioPeriodoSalvo] = useState("");
  const [fechamentoProvavel, setFechamentoProvavel] = useState("");
  const [categoriasSaidaConfiguradas, setCategoriasSaidaConfiguradas] =
    useState([]);
    const [tabelasPrecoClientes, setTabelasPrecoClientes] = useState([]);

  const [textoImportacao, setTextoImportacao] = useState("");
  const [resultadoImportacao, setResultadoImportacao] = useState("");
  const [clientePendenciaSelecionado, setClientePendenciaSelecionado] =
    useState(null);
  const [mostrarDadosEmpresa, setMostrarDadosEmpresa] = useState(false);
  const [botaoCopiado, setBotaoCopiado] = useState("");

  const [entradas, setEntradas] = useState([]);
  
  
  const [saidas, setSaidas] = useState([]);
  const [contas, setContas] = useState([]);
  const [recorrencias, setRecorrencias] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [movimentacoesCaixaBanco, setMovimentacoesCaixaBanco] = useState([]);
  const [estoqueCompras, setEstoqueCompras] = useState([]);
  const [estoquePerdas, setEstoquePerdas] = useState([]);
  const [ajustesEstoque, setAjustesEstoque] = useState([]);
  const [estoqueResumoGlobal, setEstoqueResumoGlobal] = useState([]);
  const [produtosEstoquePersonalizados, setProdutosEstoquePersonalizados] =
    useState([]);
  const [fornecedoresEstoque, setFornecedoresEstoque] = useState([]);
  const [movimentacoesEstoque, setMovimentacoesEstoque] = useState([]);
  const [reservasEstoque, setReservasEstoque] = useState([]);
  const [servicosSimulacaoEstoque, setServicosSimulacaoEstoque] = useState([]);
  const [minimosEstoqueConfigurados, setMinimosEstoqueConfigurados] = useState(
    {}
  );
  const [historicoRelacoes, setHistoricoRelacoes] = useState([]);
  const [historicoFechamentos, setHistoricoFechamentos] = useState([]);
  const [historicoAlteracoes, setHistoricoAlteracoes] = useState([]);
  const loginRegistradoRef = useRef(false);
  const [backupsAutomaticos, setBackupsAutomaticos] = useState([]);
  const [usuariosOnline, setUsuariosOnline] = useState([]);
  const [dadosEmpresa, setDadosEmpresa] = useState({
    logo: "",
    nome: "",
    ie: "",
    cnpj: "",
    email: "",
    whatsapp: "",
    cep: "",
    logradouro: "",
    numero: "",
    bairro: "",
    cidade: "",
    pix: "",
    codigoConvite: "",
  });

  useEffect(() => {
    function ajustarTela() {
      setMobile(window.innerWidth <= 900);
    }

    window.addEventListener("resize", ajustarTela);

    return () => window.removeEventListener("resize", ajustarTela);
  }, []);

  useEffect(() => {
    const cancelar = observarSistema(docSistema, async (snapshot) => {
      if(snapshot.exists()&&Number(snapshot.data().entradasRevisaoV1||0)<revisaoEntradasAplicadaRef.current)return;
      clearTimeout(timerLiberacaoRef.current);
      podeSalvarRef.current = false;

      if (snapshot.exists()) {
        const dados = snapshot.data();
        dadosRecebidosRef.current = dados;
        revisaoEntradasAplicadaRef.current=Number(dados.entradasRevisaoV1||0);
        const logoutObrigatorioEm = dados.logoutObrigatorioEm || "";

const sessaoIniciadaEm =
  sessionStorage.getItem("sessaoIniciadaEm") || "";

if (!sessaoIniciadaEm) {
  sessionStorage.setItem("sessaoIniciadaEm", new Date().toISOString());
}

const nivelAtual = String(acesso?.nivel || "").toLowerCase();

if (
  logoutObrigatorioEm &&
  sessaoIniciadaEm &&
  sessaoIniciadaEm < logoutObrigatorioEm &&
  nivelAtual !== "superadmin"
) {
  auth.signOut();
  return;
}

        if (!Array.isArray(dados.historicoFechamentos)) {
          await salvarSistema(docSistema, { historicoFechamentos: [] }, { merge: true });
        }

        if(!gravacoesPendentesRef.current.has("entradas")) setEntradas(Array.isArray(dados.entradas) ? dados.entradas : []);
        setDiaInicioMesFinanceiro(Number(dados.diaInicioMesFinanceiro || 1));
        setMetaMensal(Number(dados.metaMensal || 0));
        setModoRibbonPadrao(dados.modoRibbonPadrao || "2X");
        const inicioSalvo = dados.inicioPeriodoSalvo || "";
const fimSalvo = dados.fimPeriodoSalvo || "";

setInicioPeriodoSalvo(inicioSalvo);

if (inicioSalvo) {
  setInicioMes(inicioSalvo);
}

if (fimSalvo) {
  setFimMes(fimSalvo);
}

setFechamentoProvavel(dados.fechamentoProvavel || "");

        if(!gravacoesPendentesRef.current.has("saidas")) setSaidas(Array.isArray(dados.saidas) ? dados.saidas : []);
        if(!gravacoesPendentesRef.current.has("contas")) setContas(Array.isArray(dados.contas) ? dados.contas : []);
        setRecorrencias(Array.isArray(dados.recorrencias) ? dados.recorrencias : []);
        if(!gravacoesPendentesRef.current.has("clientes")) setClientes(Array.isArray(dados.clientes) ? dados.clientes : []);

        setMovimentacoesCaixaBanco(
  Array.isArray(dados.movimentacoesCaixaBanco)
    ? dados.movimentacoesCaixaBanco
    : []
);

        setEstoqueCompras(
          Array.isArray(dados.estoqueCompras) ? dados.estoqueCompras : []
        );

        setEstoquePerdas(
          Array.isArray(dados.estoquePerdas) ? dados.estoquePerdas : []
        );
        setAjustesEstoque(
  Array.isArray(dados.ajustesEstoque)
    ? dados.ajustesEstoque
    : []
);

        setFornecedoresEstoque(
          Array.isArray(dados.fornecedoresEstoque)
            ? dados.fornecedoresEstoque
            : []
        );

        setCategoriasSaidaConfiguradas(
          Array.isArray(dados.categoriasSaidaConfiguradas)
            ? dados.categoriasSaidaConfiguradas
            : []
        );
        setTabelasPrecoClientes(
  Array.isArray(dados.tabelasPrecoClientes)
    ? dados.tabelasPrecoClientes
    : []
);

        setMovimentacoesEstoque(
          Array.isArray(dados.movimentacoesEstoque)
            ? dados.movimentacoesEstoque
            : []
        );

        setReservasEstoque(
          Array.isArray(dados.reservasEstoque) ? dados.reservasEstoque : []
        );

        setServicosSimulacaoEstoque(
          Array.isArray(dados.servicosSimulacaoEstoque)
            ? dados.servicosSimulacaoEstoque
            : []
        );

        setMinimosEstoqueConfigurados(dados.minimosEstoqueConfigurados || {});

        if(!gravacoesPendentesRef.current.has("historicoRelacoes")) setHistoricoRelacoes(
          Array.isArray(dados.historicoRelacoes) ? dados.historicoRelacoes : []
        );

        setHistoricoFechamentos(
          Array.isArray(dados.historicoFechamentos)
            ? dados.historicoFechamentos
            : []
        );
        setDadosEmpresa({
  logo: dados.logo || "",
  nome: dados.nome || "",
  ie: dados.ie || "",
  cnpj: dados.cnpj || "",
  email: dados.email || "",
  whatsapp: dados.whatsapp || "",
  cep: dados.cep || "",
  logradouro: dados.logradouro || "",
  numero: dados.numero || "",
  bairro: dados.bairro || "",
  cidade: dados.cidade || "",
  pix: dados.pix || "",
  codigoConvite: dados.codigoConvite || "",
});
        
      } else {
        await salvarSistema(docSistema, {
          entradas: [],
          saidas: [],
          contas: [],
          recorrencias: [],
          clientes: [],
          movimentacoesCaixaBanco: [],
          estoqueCompras: [],
          estoquePerdas: [],
          ajustesEstoque: [],
          produtosEstoquePersonalizados: [],
          fornecedoresEstoque: [],
          movimentacoesEstoque: [],
          reservasEstoque: [],
          servicosSimulacaoEstoque: [],
          minimosEstoqueConfigurados: {},
          categoriasSaidaConfiguradas: [],
          tabelasPrecoClientes: [],
          historicoRelacoes: [],
          historicoFechamentos: [],

          logo: "",
          nome: "",
          ie: "",
          cnpj: "",
          email: "",
          whatsapp: "",
          cep: "",
          logradouro: "",
          numero: "",
          bairro: "",
          cidade: "",
          pix: "",
          codigoConvite: "",

          metaMensal: 0,
          modoRibbonPadrao: "2X",
          inicioPeriodoSalvo: "",
          fechamentoProvavel: "",
        });
      }

      nuvemCarregadaRef.current = true;
      setNuvemCarregada(true);

      timerLiberacaoRef.current=setTimeout(() => {
        podeSalvarRef.current = true;
        if(gravacoesPendentesRef.current.size)void escoarGravacoes();
      }, 700);
    });

    return () => cancelar();
  }, []);

  
    

  useEffect(() => {
  async function carregarBackups() {
    try {
      const snapshot = await getDocs(
        collection(db, "empresas", empresaId, "backupsAutomaticos")
      );

      const lista = snapshot.docs
        .map((docItem) => ({
          id: docItem.id,
          ...docItem.data(),
        }))
        .sort((a, b) =>
          String(b.criadoEm || b.id).localeCompare(
            String(a.criadoEm || a.id)
          )
        );

      setBackupsAutomaticos(lista);
    } catch (erro) {
      console.error(erro);
    }
  }

  carregarBackups();
}, [empresaId]);

 useEffect(() => {
  async function carregarHistoricoAlteracoes() {
    try {
      const snapshot = await getDocs(
        collection(db, "empresas", empresaId, "historicoAlteracoes")
      );

      const lista = snapshot.docs
        .map((docItem) => ({
          id: docItem.id,
          ...docItem.data(),
        }))
        .sort((a, b) => new Date(b.dataHora) - new Date(a.dataHora));

      setHistoricoAlteracoes(lista);
    } catch (erro) {
      console.error(erro);
    }
  }

  carregarHistoricoAlteracoes();
}, [empresaId]);

  useEffect(() => {
    const cancelar = onSnapshot(
      collection(db, "empresas", empresaId, "usuariosOnline"),
      (snapshot) => {
        const lista = snapshot.docs.map((docItem) => ({
          id: docItem.id,
          ...docItem.data(),
        }));

        setUsuariosOnline(lista);
      }
    );

    return () => cancelar();
  }, [empresaId]);
  useEffect(() => {
  if (!usuario?.email || !empresaId) return;

  const emailUsuarioOnline = usuario.email.toLowerCase();

  const refUsuarioOnline = doc(
    db,
    "empresas",
    empresaId,
    "usuariosOnline",
    emailUsuarioOnline
  );

  async function marcarOnline() {
    await setDoc(
      refUsuarioOnline,
      {
        email: emailUsuarioOnline,
        nome: usuario.displayName || "",
        online: true,
        ultimoLogin: new Date().toISOString(),
        ultimaAtividade: new Date().toISOString(),
      },
      { merge: true }
    );
  }

  async function atualizarAtividade() {
    await setDoc(
      refUsuarioOnline,
      {
        online: true,
        ultimaAtividade: new Date().toISOString(),
      },
      { merge: true }
    );
  }

  async function marcarOffline() {
    await setDoc(
      refUsuarioOnline,
      {
        online: false,
        ultimoLogout: new Date().toISOString(),
        ultimaAtividade: new Date().toISOString(),
      },
      { merge: true }
    );
  }

  marcarOnline();

  const intervalo = setInterval(() => {
    atualizarAtividade();
  }, 300000);

  window.addEventListener("beforeunload", marcarOffline);

  return () => {
    clearInterval(intervalo);
    window.removeEventListener("beforeunload", marcarOffline);
    marcarOffline();
  };
}, [usuario, empresaId]);

  async function escoarGravacoes() {
    if(gravacaoEmCursoRef.current||!ativoGravacaoRef.current)return;
    clearTimeout(timerGravacaoRef.current);
    if(!nuvemCarregadaRef.current||!podeSalvarRef.current){
      timerGravacaoRef.current=setTimeout(escoarGravacoes,150);return;
    }
    gravacaoEmCursoRef.current=true;
    try {
      while(gravacoesPendentesRef.current.size&&ativoGravacaoRef.current){
        const [campo,pendente]=gravacoesPendentesRef.current.entries().next().value;
        await salvarSistema(docSistema,{[campo]:pendente.valor},{merge:true});
        if(gravacoesPendentesRef.current.get(campo)===pendente)gravacoesPendentesRef.current.delete(campo);
      }
    }catch(e){console.error(e);alert("Não foi possível confirmar a gravação na nuvem. Suas alterações continuam nesta tela; verifique a conexão antes de fechar ou recarregar.");}
    finally{gravacaoEmCursoRef.current=false;}
  }
  function salvarNaNuvem(campo,valor) {
    if(!nuvemCarregadaRef.current||!podeOperarSistema)return;
    // Atualizações recebidas da nuvem não devem voltar como novas gravações.
    if(JSON.stringify(dadosRecebidosRef.current[campo])===JSON.stringify(valor))return;
    gravacoesPendentesRef.current.set(campo,{valor});
    void escoarGravacoes();
  }
  async function salvarInicioPeriodo(valor) {
  setInicioMes(valor);

  await salvarSistema(docSistema,
    {
      inicioPeriodoSalvo: valor,
    },
    { merge: true }
  );
}

async function salvarFimPeriodo(valor) {
  setFimMes(valor);

  await salvarSistema(docSistema,
    {
      fimPeriodoSalvo: valor,
    },
    { merge: true }
  );
}

  async function salvarDadosEmpresa() {
    try {
      await salvarSistema(docSistema,
        {
          ...dadosEmpresa,
        },
        { merge: true }
      );

      await setDoc(
        doc(db, "empresas", empresaId),
        {
          empresaId,
          nome: dadosEmpresa.nome || "",
          codigoConvite: dadosEmpresa.codigoConvite || "",
          atualizadoEm: new Date().toISOString(),
        },
        { merge: true }
      );

      alert("Dados da empresa salvos.");
    } catch (erro) {
      console.error(erro);
      alert("Erro ao salvar dados da empresa.");
    }
  }

  async function criarBackupManual() {
    if (!podeGerenciarBackups) return;

    try {
      const agora = new Date();

      const idBackup = `manual-${agora.toISOString()}`;

      const backup = {
        criadoEm: agora.toISOString(),
        tipo: "manual",

        entradas,
        saidas,
        contas,
        recorrencias,
        clientes,
        movimentacoesCaixaBanco,

        estoqueCompras,
        estoquePerdas,

        historicoRelacoes,
        historicoFechamentos,
        historicoAlteracoes,

        metaMensal,
        inicioPeriodoSalvo,
        inicioMes,
        fimMes,
      };

      await salvarBackup(docBackup(idBackup), backup);
      await lerBackup(docBackup(idBackup));

      alert("Backup criado com sucesso.");
    } catch (erro) {
      console.error(erro);
      alert("Erro ao criar backup.");
    }
  }

  async function restaurarBackup(backup) {
    if (!podeGerenciarBackups) return;
    if (!backup) return;

    const confirmar = prompt("Digite RESTAURAR para continuar");

    if (confirmar !== "RESTAURAR") {
      alert("Restauração cancelada.");
      return;
    }

    try {
      const backupSegurancaId = `ANTES-RESTAURAR-${Date.now()}`;

      const dadosRestaurar = await lerBackup(docBackup(backup.id));
      await salvarBackup(docBackup(backupSegurancaId), {
        criadoEm: new Date().toISOString(),
        tipo: "backup-seguranca-restauracao",

        entradas,
        saidas,
        contas,
        recorrencias,
        clientes,
        movimentacoesCaixaBanco,

        estoqueCompras,
        estoquePerdas,

        historicoRelacoes,
        historicoFechamentos,
        historicoAlteracoes,

        metaMensal,
        inicioPeriodoSalvo,
        inicioMes,
        fimMes,
      });

      await lerBackup(docBackup(backupSegurancaId));
      backup = dadosRestaurar;
      await salvarSistema(docSistema,
        {
          entradas: backup.entradas || [],
          saidas: backup.saidas || [],
          contas: backup.contas || [],
          recorrencias: backup.recorrencias || [],
          clientes: backup.clientes || [],
          movimentacoesCaixaBanco:
  backup.movimentacoesCaixaBanco || [],

          estoqueCompras: backup.estoqueCompras || [],
          estoquePerdas: backup.estoquePerdas || [],

          historicoRelacoes: backup.historicoRelacoes || [],

          historicoFechamentos: backup.historicoFechamentos || [],

          historicoAlteracoes: backup.historicoAlteracoes || [],

          metaMensal: backup.metaMensal || 0,

          inicioPeriodoSalvo: backup.inicioPeriodoSalvo || "",
        },
        { merge: true }
      );
setMovimentacoesCaixaBanco(
  backup.movimentacoesCaixaBanco || []
);
      registrarAlteracao({
        tipo: "Restauração",
        modulo: "Backups",
        descricao: `${usuario?.email || "Usuário"} restaurou backup`,
        valorNovo: backup?.criadoEm || "",
      });

      alert("Backup restaurado com sucesso.");
    } catch (erro) {
      console.error(erro);
      alert("Erro ao restaurar backup.");
    }
  }

  useEffect(() => {
    salvarNaNuvem("entradas", entradas);
  }, [entradas]);

  useEffect(() => {
  if (!nuvemCarregada) return;

  if (inicioPeriodoSalvo) {
    setInicioMes(inicioPeriodoSalvo);
    return;
  }

  const inicioAutomatico = calcularInicioMesFinanceiro();
  setInicioMes(inicioAutomatico);
}, [nuvemCarregada, inicioPeriodoSalvo]);

  useEffect(() => {
    salvarNaNuvem("saidas", saidas);
  }, [saidas]);

  useEffect(() => {
    salvarNaNuvem("contas", contas);
  }, [contas]);

  useEffect(() => {
    salvarNaNuvem("clientes", clientes);
  }, [clientes]);

  useEffect(() => {
  salvarNaNuvem("movimentacoesCaixaBanco", movimentacoesCaixaBanco);
}, [movimentacoesCaixaBanco]);

  useEffect(() => {
    salvarNaNuvem("estoqueCompras", estoqueCompras);
  }, [estoqueCompras]);

  useEffect(() => {
    salvarNaNuvem("estoquePerdas", estoquePerdas);
  }, [estoquePerdas]);
  useEffect(() => {
  salvarNaNuvem("ajustesEstoque", ajustesEstoque);
}, [ajustesEstoque]);

  useEffect(() => {
    salvarNaNuvem("produtosEstoquePersonalizados", produtosEstoquePersonalizados);
  }, [produtosEstoquePersonalizados]);

  useEffect(() => {
    salvarNaNuvem("fornecedoresEstoque", fornecedoresEstoque);
  }, [fornecedoresEstoque]);

  useEffect(() => {
    salvarNaNuvem("movimentacoesEstoque", movimentacoesEstoque);
  }, [movimentacoesEstoque]);

  useEffect(() => {
    salvarNaNuvem("reservasEstoque", reservasEstoque);
  }, [reservasEstoque]);

  useEffect(() => {
    salvarNaNuvem("servicosSimulacaoEstoque", servicosSimulacaoEstoque);
  }, [servicosSimulacaoEstoque]);

  useEffect(() => {
    salvarNaNuvem("minimosEstoqueConfigurados", minimosEstoqueConfigurados);
  }, [minimosEstoqueConfigurados]);

  useEffect(() => {
    salvarNaNuvem("categoriasSaidaConfiguradas", categoriasSaidaConfiguradas);
  }, [categoriasSaidaConfiguradas]);
  useEffect(() => {
  salvarNaNuvem("tabelasPrecoClientes", tabelasPrecoClientes);
}, [tabelasPrecoClientes]);

  useEffect(() => {
    salvarNaNuvem("historicoRelacoes", historicoRelacoes);
  }, [historicoRelacoes]);

  useEffect(() => {
    salvarNaNuvem("historicoFechamentos", historicoFechamentos);
  }, [historicoFechamentos]);

  useEffect(() => {
    salvarNaNuvem("metaMensal", metaMensal);
  }, [metaMensal]);
  useEffect(() => {
  salvarNaNuvem("inicioPeriodoSalvo", inicioMes);
}, [inicioMes]);
useEffect(() => {
  salvarNaNuvem("fimPeriodoSalvo", fimMes);
}, [fimMes]);
  useEffect(() => {
  salvarNaNuvem("fechamentoProvavel", fechamentoProvavel);
}, [fechamentoProvavel]);

  useEffect(() => {
    salvarNaNuvem("modoRibbonPadrao", modoRibbonPadrao);
  }, [modoRibbonPadrao]);

  useEffect(() => {
    if (!nuvemCarregada || !podeGerenciarBackups) return;

    async function gerarBackupAutomatico() {
      const agora = new Date();

      const dataBackup = agora.toISOString().slice(0, 10);

      const hora = agora.getHours();

      const backupJaFeitoHoje = localStorage.getItem(`backupAutomaticoDia:${empresaId}`);

      if (backupJaFeitoHoje === dataBackup) {
        return;
      }

      if (hora < 23) {
        return;
      }

      const backup = {
        criadoEm: agora.toISOString(),

        entradas,
        saidas,
        contas,
        recorrencias,
        clientes,
        movimentacoesCaixaBanco,

        estoqueCompras,
        estoquePerdas,

        historicoRelacoes,
        historicoFechamentos,
        historicoAlteracoes,

        metaMensal,
        inicioPeriodoSalvo,
        inicioMes,
        fimMes,
      };

      await salvarBackup(docBackup(dataBackup), backup);
      await lerBackup(docBackup(dataBackup));
      try {
        await limparBackupsAntigos(docBackup(dataBackup));
      } catch (erro) {
        console.error("Erro na limpeza de backups antigos", erro);
      }

      localStorage.setItem(`backupAutomaticoDia:${empresaId}`, dataBackup);

      console.log("✅ Backup automático criado");
    }

    gerarBackupAutomatico().catch(erro => console.error("Erro no backup automático", erro));
  }, [
    nuvemCarregada,

    entradas,
    saidas,
    contas,
    recorrencias,
    clientes,
    movimentacoesCaixaBanco,

    estoqueCompras,
    estoquePerdas,

    historicoRelacoes,
    historicoFechamentos,
    historicoAlteracoes,

    metaMensal,
    inicioMes,
    fimMes,
  ]);

  const chavePix = dadosEmpresa.pix || "";

  const dadosEmpresaTexto = `IE: ${dadosEmpresa.ie || ""}
CNPJ: ${dadosEmpresa.cnpj || ""}
E-MAIL: ${dadosEmpresa.email || ""}
WhatsApp: ${dadosEmpresa.whatsapp || ""}
CEP: ${dadosEmpresa.cep || ""}
LOGRADOURO: ${dadosEmpresa.logradouro || ""}
N°: ${dadosEmpresa.numero || ""}
BAIRRO: ${dadosEmpresa.bairro || ""}
CIDADE: ${dadosEmpresa.cidade || ""}`;

  const moeda = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const formasPagamentoPadrao = [
    "Pix",
    "Débito",
    "Crédito",
    "Depósito",
    "Cheque",
    "Dinheiro",
    "Nota / Faturado",
  ];

  const formasPagamento = formasPagamentoPadrao;

  const produtosEstoque = [
    "VEICULAR PADRÃO",
    "VEICULAR PRETA",
    "VEICULAR MINI",
    "VEICULAR MINI-MINI",
    "MOTO PADRÃO",
    "MOTO PRETA",
    "MOTO MINI",
    "SUPORTE",
  ];

  const entradaVazia = {
    data: hoje,
    tipo: "",
    cliente: "",
    produto: "",
    placa: "",
    renavan: "",
    proprietario: "",
    cpf: "",
    chassi: "",
    formaPagamento: "Pix",
    valor: "",
    status: "Pago",
    processo: "",
    diaPago: "",
    categoriaPlaca: "",
    celular: "",
    relacaoPagaId: "",
    recebimentoCartaoConfirmado: false,
valorLiquidoRecebido: 0,
dataRecebimentoCartao: "",
taxaCartao: 0,
  };

  const saidaVazia = {
    data: hoje,
    formaPagamento: "Pix",
    categoria: "Outros",
    tipoSaida: "",
    conta: "",
    valor: "",
    status: "Pago",
  };

  const contaVazia = {
    conta: "",
    vencimento: hoje,
    valor: "",
    formaPagamento: "Pix",
    dataPagamento: "",
    saidaGeradaId: "",
    status: "Pendente",
  };

  const clienteVazio = {
    nome: "",
    tipoCliente: "",

    precoParVeicular: "",
    precoMoto: "",
    precoReboque: "",
    precoPlacaPreta: "",
    precoMini: "",

    precoSuporteTriangulo: "",
    precoSuporteResinaMoto: "",
    precoSuporteResinaCarro: "",

    precoRibbonCarro1x: "",
    precoRibbonCarro2x: "",
    precoRibbonMoto1x: "",
    precoRibbonMoto2x: "",
    precosServicos: {},

    telefone: "",
    email: "",
    observacao: "",
  };

  const compraEstoqueVazia = {
    data: hoje,
    produto: "Placa Carro",
    quantidade: "",

    larguraRibbon: "",
    metragemRibbon: "",

    custoTotal: "",
    observacao: "",
  };

  const perdaEstoqueVazia = {
    data: hoje,
    produto: "Placa Carro",
    quantidade: "",
    motivo: "Placa errada",
  };

  const [entradaForm, setEntradaForm] = useState(entradaVazia);
  const [saidaForm, setSaidaForm] = useState(saidaVazia);
  const [contaForm, setContaForm] = useState(contaVazia);
  const [clienteForm, setClienteForm] = useState(clienteVazio);
  const [compraEstoqueForm, setCompraEstoqueForm] =
    useState(compraEstoqueVazia);
  const [perdaEstoqueForm, setPerdaEstoqueForm] = useState(perdaEstoqueVazia);

  const [editando, setEditando] = useState({
    tipo: null,
    id: null,
  });
  useEffect(() => {
  if (aba !== "Entradas" && editando.tipo === "entrada") {
    cancelarEdicao();
  }
}, [aba]);

  function compararAlteracoes(antigo, novo, campos) {
    if (!antigo || !novo) return [];

    return campos
      .filter((campo) => String(antigo[campo] ?? "") !== String(novo[campo] ?? ""))
      .map((campo) => ({
        campo,
        valorAntigo: antigo[campo] ?? "",
        valorNovo: novo[campo] ?? "",
      }));
  }

  function calcularRiscoAlteracao({ tipo = "", modulo = "", detalhes = [] }) {
    const tipoNormalizado = normalizar(tipo);
    const moduloNormalizado = normalizar(modulo);

    const camposCriticos = [
      "valor",
      "status",
      "formaPagamento",
      "diaPago",
      "dataPagamento",
      "saidaGeradaId",
    ];

    if (
      tipoNormalizado.includes("EXCLUSAO") ||
      tipoNormalizado.includes("RESTAURACAO") ||
      tipoNormalizado.includes("LIMPAR")
    ) {
      return "ALTO";
    }

    if (
      moduloNormalizado.includes("ENTRADAS") ||
      moduloNormalizado.includes("SAIDAS") ||
      moduloNormalizado.includes("CONTAS") ||
      moduloNormalizado.includes("PENDENCIAS")
    ) {
      const mexeuCampoCritico = detalhes.some((item) =>
        camposCriticos.includes(item.campo)
      );

      if (mexeuCampoCritico) return "ALTO";

      return "MÉDIO";
    }

    return "NORMAL";
  }

  function registrarAlteracao({
    tipo = "",
    modulo = "",
    descricao = "",
    valorAntigo = "",
    valorNovo = "",
    itemId = "",
    detalhes = [],
  }) {
    if (nivelAcesso === "superadmin") {
  return;
}
    const risco = calcularRiscoAlteracao({
      tipo,
      modulo,
      detalhes,
    });

    const novoRegistro = {
      id: Date.now(),
      usuario: usuario?.email || "Usuário não identificado",
      nivelUsuario: nivelAcesso,
      tipo,
      modulo,
      descricao,
      valorAntigo:
        typeof valorAntigo === "object"
          ? JSON.stringify(valorAntigo)
          : String(valorAntigo || ""),
      valorNovo:
        typeof valorNovo === "object"
          ? JSON.stringify(valorNovo)
          : String(valorNovo || ""),
      itemId,
      detalhes: Array.isArray(detalhes) ? detalhes : [],
      risco,
      dataHora: new Date().toISOString(),
    };

    addDoc(collection(db, "empresas", empresaId, "historicoAlteracoes"), novoRegistro);
  }

  useEffect(() => {
    if (!usuario?.email) {
      loginRegistradoRef.current = false;
      return;
    }

    if (loginRegistradoRef.current) {
      return;
    }

    loginRegistradoRef.current = true;

    registrarAlteracao({
      tipo: "Login",
      modulo: "Autenticação",
      descricao: `${usuario.email} entrou no sistema`,
      itemId: usuario.uid,
    });
  }, [usuario]);

  function numero(valor) {
  const textoLimpo = String(valor || "")
    .replace("R$", "")
    .replace(/\s/g, "")
    .trim();

  if (!textoLimpo) return 0;

  const temVirgula = textoLimpo.includes(",");
  const temPonto = textoLimpo.includes(".");

  if (temVirgula) {
    return (
      Number(
        textoLimpo
          .replace(/\./g, "")
          .replace(",", ".")
      ) || 0
    );
  }

  if (temPonto) {
    return Number(textoLimpo) || 0;
  }

  return Number(textoLimpo) || 0;
}
  function texto(valor) {
    return String(valor || "").trim();
  }

  function normalizar(valor) {
    return texto(valor)
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");
  }

  function textoMovimento(item) {
    return normalizar(
      [
        item?.tipo,
        item?.produto,
        item?.processo,
        item?.cliente,
        item?.conta,
        item?.tipoSaida,
        item?.categoria,
        item?.observacao,
      ].join(" ")
    );
  }

  function ehInjecaoCaixa(item) {
    const t = textoMovimento(item);

    return (
      t.includes("INJECAO CAIXA") ||
      t.includes("APORTE CAIXA") ||
      t.includes("REFORCO CAIXA") ||
      t.includes("SOBRA CAIXA")
    );
  }

  function ehInjecaoLoja(item) {
    const t = textoMovimento(item);

    return (
      t.includes("INJECAO LOJA") ||
      t.includes("CAPITAL LOJA") ||
      t.includes("APORTE LOJA") ||
      t.includes("DINHEIRO LOJA") ||
      t.includes("CAIXA LOJA")
    );
  }

  function ehInjecaoSocios(item) {
    if (ehInjecaoLoja(item)) return false;
    const t = textoMovimento(item);

    return (
      t.includes("INJECAO SOCIOS") ||
      t.includes("INJECAO SOCIO") ||
      t.includes("INJECAO SÓCIOS") ||
      t.includes("INJECAO SÓCIO") ||
      t.includes("APORTE SOCIOS") ||
      t.includes("APORTE SOCIO") ||
      t.includes("APORTE SÓCIOS") ||
      t.includes("APORTE SÓCIO") ||
      t.includes("CAPITAL SOCIOS") ||
      t.includes("CAPITAL SOCIO") ||
      t.includes("CAPITAL SÓCIOS") ||
      t.includes("CAPITAL SÓCIO") ||
      t.includes("SOCIOS") ||
      t.includes("SÓCIOS")
    );
  }

  function ehInjecaoCapital(item) {
    const t = textoMovimento(item);

    return (
      ehInjecaoCaixa(item) ||
      ehInjecaoLoja(item) ||
      ehInjecaoSocios(item) ||
      t.includes("INJECAO") ||
      t.includes("APORTE") ||
      t.includes("CAPITAL")
    );
  }

  function ehRecuperacaoVale(item) {
    const t = textoMovimento(item);

    return (
      t.includes("DESCONTO VALE") ||
      t.includes("VALE DESCONTADO") ||
      t.includes("RECUPERACAO VALE") ||
      t.includes("DEVOLUCAO VALE")
    );
  }

  function ehValeColaborador(item) {
    const t = textoMovimento(item);

    return (
      t.includes("VALE") &&
      !t.includes("DESCONTO VALE") &&
      !t.includes("VALE DESCONTADO") &&
      !t.includes("RECUPERACAO VALE") &&
      !t.includes("DEVOLUCAO VALE")
    );
  }

  function ehVendaReal(item) {
    return !ehInjecaoCapital(item) && !ehRecuperacaoVale(item);
  }

  function dataRecebimentoEntrada(entrada) {
  if (
    ehCartaoBanco(entrada?.formaPagamento) &&
    entrada?.recebimentoCartaoConfirmado
  ) {
    return entrada.dataRecebimentoCartao || "";
  }

  if (entrada?.diaPago) return entrada.diaPago;

  if (
    entrada?.status === "Pago" &&
    entrada?.formaPagamento !== "Nota / Faturado" &&
    !ehCartaoBanco(entrada?.formaPagamento)
  ) {
    return entrada.data;
  }

  return "";
}

  function destinoDinheiro(forma) {
    const f = normalizar(forma);

    if (f.includes("NOTA") || f.includes("FATURADO")) return "Faturado";

    if (f.includes("DINHEIRO") || f.includes("CHEQUE") || f.includes("CAIXA")) {
      return "Caixa";
    }

    return "Banco";
  }

  function statusConta(conta) {
    if (conta.status === "Pago") return "Pago";
    if (conta.vencimento < hoje) return "Atrasado";
    return "Pendente";
  }

  function entradaEmAberto(entrada) {
    return (
      entrada.status !== "Pago" ||
      (entrada.formaPagamento === "Nota / Faturado" && !entrada.diaPago)
    );
  }

  function dentroDoPeriodo(data) {
    if (!data) return false;
    return data >= inicioMes && data <= fimMes;
  }
  function dentroDoPeriodoInformado(data, inicio, fim) {
  if (!data || !inicio || !fim) return false;
  return data >= inicio && data <= fim;
}

function listarRecebimentosAntigosDoPeriodo(inicio, fim) {
  if (!inicio || !fim) return [];

  return entradas.filter((entrada) => {
    if (!ehVendaReal(entrada)) return false;

    const dataVenda = entrada.data;
    const dataRecebimento = dataRecebimentoEntrada(entrada);

    if (!dataVenda || !dataRecebimento) return false;

    return (
      dataVenda < inicio &&
      dataRecebimento >= inicio &&
      dataRecebimento <= fim
    );
  });
}
  function cancelarEdicao() {
    setEditando({ tipo: null, id: null });
    setEntradaForm(entradaVazia);
    setSaidaForm(saidaVazia);
    setContaForm(contaVazia);
    setClienteForm(clienteVazio);
  }

  function salvarEntrada(formulario = entradaForm) {
  formulario={...formulario,status:normalizarStatusPagamento(formulario.status)};
  const estaEditando =
    editando.tipo === "entrada" &&
    editando.id !== null &&
    editando.id !== undefined;

  if (!formulario.data) {
    alert("Informe a data da entrada.");
    return;
  }

  if (!String(formulario.cliente || "").trim()) {
    alert("Informe o cliente.");
    return;
  }

  if (!String(formulario.placa || "").trim()) {
    alert("Informe a placa.");
    return;
  }

  if (numero(formulario.valor) <= 0) {
    alert("Informe um valor maior que zero.");
    return;
  }

  const antiga = estaEditando
    ? entradas.find(
        (entrada) => String(entrada.id) === String(editando.id)
      )
    : null;

  if (estaEditando && !antiga) {
    alert(
      "A entrada que estava sendo editada não foi encontrada. Nada foi salvo."
    );
    cancelarEdicao();
    return;
  }

  if(antiga?.recebimentoCartaoConfirmado && (
    numero(formulario.valor)!==Number(antiga.valor)||formulario.formaPagamento!==antiga.formaPagamento||formulario.status!==antiga.status||formulario.diaPago!==antiga.diaPago||formulario.data!==antiga.data
  )){alert("Este cartão já foi recebido no banco. Para alterar o valor pago, líquido ou data do depósito, use Editar recebimento em Cartões. Para mudar a forma de pagamento ou reabrir a dívida, desfaça primeiro o repasse.");return;}
  const nova = {
    ...formulario,

    data: formulario.data,
    cliente: String(formulario.cliente || "").trim(),
    placa: String(formulario.placa || "").trim().toUpperCase(),
    renavan: String(formulario.renavan || "").trim(),
    proprietario: String(formulario.proprietario || "").trim(),
    cpf: String(formulario.cpf || "").trim(),
    chassi: String(formulario.chassi || "").trim().toUpperCase(),

    valor: numero(formulario.valor),

    diaPago:
      formulario.status === "Pago"
        ? formulario.diaPago || formulario.data || ""
        : "",

    categoriaPlaca: formulario.categoriaPlaca || "",
    celular: formulario.celular || "",
    relacaoPagaId: formulario.relacaoPagaId || "",

    recebimentoCartaoConfirmado:
      formulario.status === "Pago"
        ? formulario.recebimentoCartaoConfirmado || false
        : false,

    valorLiquidoRecebido:
      formulario.status === "Pago"
        ? Number(formulario.valorLiquidoRecebido || 0)
        : 0,

    dataRecebimentoCartao:
      formulario.status === "Pago"
        ? formulario.dataRecebimentoCartao || ""
        : "",

    taxaCartao:
      formulario.status === "Pago"
        ? Number(formulario.taxaCartao || 0)
        : 0,

    id: estaEditando ? antiga.id : Date.now(),
  };

  const entradaParecida = entradas.find((entrada) => {
    const outroRegistro =
      String(entrada.id) !== String(nova.id);

    const mesmaPlaca =
      normalizar(entrada.placa) === normalizar(nova.placa);

    const mesmoRenavan =
      nova.renavan &&
      normalizar(entrada.renavan) === normalizar(nova.renavan);

    return outroRegistro && (mesmaPlaca || mesmoRenavan);
  });

  if (!estaEditando && entradaParecida) {
    const confirmarDuplicidade = window.confirm(
      `Já existe uma entrada parecida:\n\n` +
        `Cliente: ${entradaParecida.cliente || "-"}\n` +
        `Placa: ${entradaParecida.placa || "-"}\n` +
        `Renavan: ${entradaParecida.renavan || "-"}\n` +
        `Data: ${entradaParecida.data || "SEM DATA"}\n` +
        `Valor: ${moeda.format(Number(entradaParecida.valor || 0))}\n\n` +
        `Deseja realmente criar outra entrada?`
    );

    if (!confirmarDuplicidade) {
      return;
    }
  }

  if (estaEditando) {
    const detalhes = compararAlteracoes(antiga, nova, [
      "data",
      "tipo",
      "cliente",
      "produto",
      "placa",
      "renavan",
      "formaPagamento",
      "valor",
      "status",
      "processo",
      "diaPago",
      "celular",
    ]);

    setEntradas((old) =>
      old.map((entrada) =>
        String(entrada.id) === String(editando.id)
          ? nova
          : entrada
      )
    );

    if (detalhes.length > 0) {
      registrarAlteracao({
        tipo: "Alteração",
        modulo: "Entradas",
        descricao: `${usuario?.email || "Usuário"} alterou entrada ${
          nova.placa || nova.cliente || nova.tipo || nova.id
        }`,
        itemId: nova.id,
        detalhes,
      });
    }
  } else {
    setEntradas((old) => [nova, ...old]);

    registrarAlteracao({
      tipo: "Adição",
      modulo: "Entradas",
      descricao: `${usuario?.email || "Usuário"} adicionou entrada ${
        nova.placa || nova.cliente || nova.tipo || nova.id
      }`,
      valorNovo: nova,
      itemId: nova.id,
    });
  }

  cancelarEdicao();
}

 function salvarSaida(formulario = saidaForm) {
  const nova = {
    ...formulario,
    categoria: formulario.categoria || "Outros",
tipoSaida: formulario.tipoSaida || "Operacional",
valor: numero(formulario.valor),
    id: editando.tipo === "saida" ? editando.id : Date.now(),
  };

  if (editando.tipo === "saida") {
    setSaidas((old) => old.map((x) => (x.id === editando.id ? nova : x)));
  } else {
    setSaidas((old) => [nova, ...old]);
  }

  cancelarEdicao();
}
  async function confirmarRecebimentoCartao(idEntrada,dataRecebimentoManual="",valorLiquidoManual="",valorBrutoManual="",assinatura="") {
    const e=entradas.find(x=>String(x.id)===String(idEntrada));
    if(!e){alert("Cartão não encontrado.");return false;}
    const pedido={id:idEntrada,data:dataRecebimentoManual||hoje,liquido:valorLiquidoManual===""?e.valor:valorLiquidoManual,bruto:valorBrutoManual===""?e.valor:valorBrutoManual,assinatura:assinatura||assinaturaCartao(e)};
    return executarOperacaoRelacao(dados=>receberCartao(dados,pedido),{tipo:"Recebimento cartão",modulo:"Cartões",descricao:`Recebimento atualizado: ${e.placa||e.cliente||e.id}`,itemId:e.id,valorAntigo:e,valorNovo:pedido});
  }
  async function confirmarRecebimentoCartoesEmLote(ids) {
    const alvos=entradas.filter(e=>ids?.map(String).includes(String(e.id))&&!e.recebimentoCartaoConfirmado);
    if(!alvos.length)return false;
    if(!window.confirm(`Receber ${alvos.length} cartão(ões) hoje pelo valor integral, sem taxa? Para informar taxa ou gorjeta, use Receber individualmente.`))return false;
    const pedidos=alvos.map(e=>({id:e.id,data:hoje,bruto:e.valor,liquido:e.valor,assinatura:assinaturaCartao(e)}));
    return executarOperacaoRelacao(dados=>{const novo=pedidos.reduce((atual,p)=>({...atual,...receberCartao(atual,p)}),dados);return {entradas:novo.entradas,saidas:novo.saidas,historicoRelacoes:novo.historicoRelacoes||[]};},{tipo:"Recebimento cartão",modulo:"Cartões",descricao:`Recebimento de ${alvos.length} cartões sem taxa`,valorNovo:pedidos});
  }
  async function desfazerRecebimentoCartao(idEntrada) {
    const e=entradas.find(x=>String(x.id)===String(idEntrada));if(!e)return false;
    if(!window.confirm("Desfazer o depósito da maquininha? O valor sairá do banco e a taxa será removida. O pagamento do cliente e o valor da entrada serão mantidos; o cartão voltará a receber."))return false;
    return executarOperacaoRelacao(dados=>desfazerCartao(dados,{id:idEntrada,assinatura:assinaturaCartao(e)}),{tipo:"Desfazer recebimento cartão",modulo:"Cartões",descricao:"Repasse bancário e taxa do cartão desfeitos",itemId:idEntrada,valorAntigo:e});
  }
  async function excluirHistoricoRecebimentoCartao(idEntrada) {
    return executarOperacaoRelacao(dados=>ocultarHistoricoCartao(dados,Array.isArray(idEntrada)?idEntrada:[idEntrada]),{tipo:"Ocultar histórico",modulo:"Cartões",descricao:"Histórico do cartão ocultado; pagamento preservado",itemId:idEntrada});
  }
  function salvarConta() {
    const nova = {
      ...contaForm,
      valor: numero(contaForm.valor),
      formaPagamento: contaForm.formaPagamento || "Pix",
      dataPagamento: contaForm.dataPagamento || "",
      saidaGeradaId: contaForm.saidaGeradaId || "",
      id: editando.tipo === "conta" ? editando.id : Date.now(),
    };

    if (editando.tipo === "conta") {
      setContas((old) => old.map((x) => (x.id === editando.id ? nova : x)));
    } else {
      setContas((old) => [nova, ...old]);
    }

    cancelarEdicao();
  }
function montarPrecosServicosCliente(cliente) {
  return {
    "PAR VEICULAR PADRÃO":
      cliente.precosServicos?.["PAR VEICULAR PADRÃO"] ??
      cliente.precoParVeicular ??
      "",

    "MOTO PADRÃO":
      cliente.precosServicos?.["MOTO PADRÃO"] ??
      cliente.precoMoto ??
      "",

    "REBOQUE PADRÃO":
      cliente.precosServicos?.["REBOQUE PADRÃO"] ??
      cliente.precoReboque ??
      "",

    "PLACA AVULSA":
      cliente.precosServicos?.["PLACA AVULSA"] ??
      cliente.precoReboque ??
      "",

    "PAR VEICULAR PRETA":
      cliente.precosServicos?.["PAR VEICULAR PRETA"] ??
      cliente.precoPlacaPreta ??
      "",

    "PAR VEICULAR MINI":
      cliente.precosServicos?.["PAR VEICULAR MINI"] ??
      cliente.precoMini ??
      "",

    "SUPORTE TRIÂNGULO MOTO":
      cliente.precosServicos?.["SUPORTE TRIÂNGULO MOTO"] ??
      cliente.precoSuporteTriangulo ??
      "",

    "SUPORTE RESINA MOTO":
      cliente.precosServicos?.["SUPORTE RESINA MOTO"] ??
      cliente.precoSuporteResinaMoto ??
      "",

    "SUPORTE RESINA CARRO":
      cliente.precosServicos?.["SUPORTE RESINA CARRO"] ??
      cliente.precoSuporteResinaCarro ??
      "",

    ...(cliente.precosServicos || {}),
  };
}
  function salvarCliente() {
    const novo = {
  ...clienteForm,

 precosServicos: montarPrecosServicosCliente(clienteForm), 

  id: editando.tipo === "cliente" ? editando.id : Date.now(),
};
    if (editando.tipo === "cliente") {
      setClientes((old) => old.map((x) => (x.id === editando.id ? novo : x)));
    } else {
      setClientes((old) => [novo, ...old]);
    }

    cancelarEdicao();
  }

  const operacaoRelacaoRef = useRef(false);
  const [operandoRelacao,setOperandoRelacao] = useState(false);
  async function executarOperacaoRelacao(transformar, auditoria) {
    if(operacaoRelacaoRef.current)return false;
    if(!podeOperarSistema||!nuvemCarregada){alert("Aguarde o carregamento ou verifique sua permissão.");return false;}
    if(gravacoesPendentesRef.current.size||gravacaoEmCursoRef.current){
      void escoarGravacoes();alert("Há alterações sendo gravadas. Aguarde a sincronização antes de confirmar o pagamento.");return false;
    }
    operacaoRelacaoRef.current=true;setOperandoRelacao(true);
    try {
      const confirmado=await transformarSistema(docSistema,transformar);
      if(ativoGravacaoRef.current&&confirmado&&Number(confirmado.dados.entradasRevisaoV1||0)>=revisaoEntradasAplicadaRef.current){
        // Publica somente dados confirmados; não dispara uma segunda gravação.
        dadosRecebidosRef.current={...dadosRecebidosRef.current,...confirmado.dados};
        revisaoEntradasAplicadaRef.current=Number(confirmado.dados.entradasRevisaoV1||0);
        const setters={entradas:setEntradas,saidas:setSaidas,contas:setContas,clientes:setClientes,historicoRelacoes:setHistoricoRelacoes};
        for(const campo of confirmado.campos){
          if(setters[campo]&&!gravacoesPendentesRef.current.has(campo))setters[campo](confirmado.dados[campo]);
        }
      }
      registrarAlteracao(auditoria);
      return true;
    } catch(e){console.error(e);alert(e.message||"Não foi possível salvar. Verifique a conexão e tente novamente.");return false;}
    finally {operacaoRelacaoRef.current=false;setOperandoRelacao(false);}
  }
  const normalizacaoStatusRef=useRef(false);
  const normalizacaoTentadaRef=useRef('');
  useEffect(()=>{
    if(!nuvemCarregada||!podeOperarSistema)return;
    const alvos=[...entradas,...contas].filter(e=>statusAReceber(e.status));
    if(!alvos.length)return;
    const assinatura=JSON.stringify(alvos.map(e=>[e.id,e.status]));
    if(normalizacaoTentadaRef.current===assinatura)return;
    let cancelado=false,timer;
    async function tentar(){
      if(cancelado)return;
      if(normalizacaoStatusRef.current||operacaoRelacaoRef.current||gravacaoEmCursoRef.current||gravacoesPendentesRef.current.size){timer=setTimeout(tentar,250);return;}
      normalizacaoStatusRef.current=true;
      normalizacaoTentadaRef.current=assinatura;
      try{await executarOperacaoRelacao(padronizarStatusAReceber,{tipo:'Padronização',modulo:'Entradas',descricao:'Status A RECEBER padronizado para Pendente, sem alterar valores ou datas',valorNovo:`${alvos.length} registros`});}
      finally{normalizacaoStatusRef.current=false;}
    }
    timer=setTimeout(tentar,800);
    return ()=>{cancelado=true;clearTimeout(timer);};
  },[nuvemCarregada,podeOperarSistema,entradas,contas]);

  async function importarEntradaExcelConferencia(pedido) {
    let entradasAtualizadas;
    const ok=await executarOperacaoRelacao(dados=>{
      const atualizacao=importarEntradaConferencia(dados,pedido);
      entradasAtualizadas=atualizacao.entradas||dados.entradas;
      return atualizacao;
    },{tipo:"Importação",modulo:"Entradas",descricao:"Entrada adicionada pela conferência Excel",itemId:pedido.id,valorNovo:pedido.excel});
    return ok?{entradas:entradasAtualizadas}:null;
  }
  async function ajustarSaidaConferencia(pedido) {
    let atualizado;
    const ok=await executarOperacaoRelacao(dados=>{
      const pedidos=pedido.acao==='lote'?pedido.pedidos:[pedido];
      let proximo=dados;
      for(const p of pedidos)proximo={...proximo,...corrigirSaidaConferencia(proximo,p)};
      atualizado={saidas:proximo.saidas,contas:proximo.contas||[]};
      return atualizado;
    },{tipo:"Sincronização Excel",modulo:"Saídas",descricao:pedido.acao==='adicionar'?"Saída adicionada após conferência do Excel":"Saídas ajustadas com Excel e vínculos preservados",valorAntigo:pedido.antes||'',valorNovo:pedido,itemId:pedido.id||pedido.antes?.id||''});
    return ok?atualizado:null;
  }
  async function salvarRelacaoPaga(pendencia,diaPago,formaPagamento="Pix") {
    if(!pendencia||!diaPago){alert("Informe a data de pagamento.");return false;}
    const pedido={id:crypto.randomUUID(),ids:pendencia.itens.map(e=>e.id),cliente:pendencia.cliente,diaPago,formaPagamento,hoje};
    const ok=await executarOperacaoRelacao(dados=>aplicarPagamentoRelacao(dados,pedido),{tipo:"Pagamento",modulo:"Pendências",descricao:`Relação de ${pendencia.cliente} paga via ${formaPagamento}`,itemId:pedido.id,valorNovo:`${pedido.ids.length} serviços - ${diaPago}`});
    if(ok)setClientePendenciaSelecionado(null);
    return ok;
  }
  async function desfazerUltimaRelacaoPaga(id) {
    if(!window.confirm("Desfazer este pagamento e devolver os serviços para as pendências?"))return false;
    return executarOperacaoRelacao(dados=>desfazerPagamentoRelacao(dados,id),{tipo:"Desfazer pagamento",modulo:"Pendências",descricao:"Pagamento da relação desfeito",itemId:id});
  }
  async function excluirRelacaoHistorico(id) {
    if(!window.confirm("Excluir somente este registro do histórico? Os serviços continuam com o pagamento atual. Para reabrir a dívida, use Desfazer pagamento."))return false;
    return executarOperacaoRelacao(dados=>removerHistoricoRelacao(dados,id),{tipo:"Exclusão",modulo:"Pendências",descricao:"Registro do histórico da relação excluído",itemId:id});
  }

  function editar(tipo, item) {
  setEditando({ tipo, id: item.id });

  if (tipo === "entrada") {
    setEntradaForm({
      ...entradaVazia,
      ...item,
      valor: String(Number(item.valor || 0).toFixed(2)),
      diaPago: item.diaPago || "",
      relacaoPagaId: item.relacaoPagaId || "",
    });
  }

  if (tipo === "saida") {
    setSaidaForm({
      ...saidaVazia,
      ...item,
      valor: String(item.valor ?? ""),
      categoria: item.categoria || "Outros",
    });
  }

  if (tipo === "conta") setContaForm(item);
  if (tipo === "cliente") setClienteForm(item);
}

  function remover(tipo, id) {
    const alvoCartao=tipo==="entrada"?entradas.find(e=>String(e.id)===String(id)):null;
    const taxaVinculada=tipo==="saida"?saidas.find(e=>String(e.id)===String(id)):null;
    if(alvoCartao?.recebimentoCartaoConfirmado||taxaVinculada?.origemEntradaCartaoId){alert("Este registro tem vínculo de cartão. Desfaça o repasse em Cartões antes de excluir.");return;}
    let itemRemovido = null;

    if (tipo === "entrada") {
      itemRemovido = entradas.find((x) => x.id === id);
      setEntradas((old) => old.filter((x) => x.id !== id));
    }

    if (tipo === "saida") {
      itemRemovido = saidas.find((x) => x.id === id);
      setSaidas((old) => old.filter((x) => x.id !== id));
    }

    if (tipo === "conta") {
      itemRemovido = contas.find((x) => x.id === id);
      setContas((old) => old.filter((x) => x.id !== id));
    }

    if (tipo === "cliente") {
      itemRemovido = clientes.find((x) => x.id === id);
      setClientes((old) => old.filter((x) => x.id !== id));
    }

    registrarAlteracao({
      tipo: "Exclusão",
      modulo: tipo,
      descricao: `${usuario?.email || "Usuário"} removeu ${
        itemRemovido?.placa ||
        itemRemovido?.cliente ||
        itemRemovido?.conta ||
        itemRemovido?.tipoSaida ||
        itemRemovido?.produto ||
        itemRemovido?.tipo ||
        itemRemovido?.nome ||
        JSON.stringify(itemRemovido).slice(0, 60)
      }`,
      valorAntigo: itemRemovido || {},
      valorNovo: "Item removido",
      itemId: id,
    });
  }


  async function atualizarRecorrencias(acao, item) {
    if (!podeOperarSistema || !nuvemCarregada) return false;
    try {
      await runTransaction(db, async tx => {
        const snap = await tx.get(docSistema);
        const dados = snap.data() || {};
        let regras = Array.isArray(dados.recorrencias) ? [...dados.recorrencias] : [];
        const lista = [...(dados.contas || [])];
        if (acao === "salvar") regras = [...regras.filter(r => r.id !== item.id), item];
        if (acao === "importar") {
          const normalizar = n => String(n).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toUpperCase();
          const nomes = new Set(regras.map(r=>normalizar(r.nome)));
          for (const r of item) { const nome=normalizar(r.nome); if(!nomes.has(nome)){regras.push(r);nomes.add(nome);} }
        }
        if (acao === "excluir") regras = regras.filter(r => r.id !== item.id);
        if (acao === "marcar") {
          regras = regras.map(r => r.id === item.id ? {...r,marcacoesManuais:{...r.marcacoesManuais,[item.mes]:!!item.marcado}} : r);
        }
        if (acao === "lancar") {
          const r = regras.find(x => x.id === item.id);
          if (!r || r.ativa === false) throw Error("Cadastro indisponível");
          if (!item.nome?.trim() || !(Number(item.valor)>0) || !/^\d{4}-\d{2}-\d{2}$/.test(item.vencimento || "")) throw Error("Informe nome, valor e vencimento");
          const mes = item.vencimento.slice(0,7);
          const id = `rec-${r.id}-${mes}`;
          if (contaLancada(r,lista,mes)) throw Error("Esta conta já foi lançada no mês");
          if (!lista.some(c => c.id === id)) lista.unshift({id,recorrenciaId:r.id,competencia:mes,conta:item.nome.trim(),valor:Number(item.valor),vencimento:item.vencimento,formaPagamento:item.formaPagamento||"Pix",status:"Pendente",dataPagamento:"",saidaGeradaId:""});
        }
        if (JSON.stringify(regras)!==JSON.stringify(dados.recorrencias || []) || lista.length !== (dados.contas || []).length) tx.update(docSistema,{recorrencias:regras, contas:lista});
      });
    return true;
    } catch(e) { console.error(e); if(acao !== "gerar") alert("Não foi possível salvar a conta recorrente."); return false; }
  }
  function alternarConta(id) {
    const conta = contas.find((x) => String(x.id) === String(id));

    if (!conta) return;

    if (conta.recorrenciaId && conta.status !== "Pago" && (!conta.vencimento || !(Number(conta.valor)>0))) { alert("Informe o valor e vencimento antes de pagar."); return; }
    const novoStatus = conta.status === "Pago" ? "Pendente" : "Pago";

    let saidaGeradaId = conta.saidaGeradaId || "";

    if (novoStatus === "Pago" && !saidaGeradaId) {
      const novaSaidaId = Date.now();

      const novaSaida = {
        id: novaSaidaId,
        data: hoje,
        formaPagamento: conta.formaPagamento || "Pix",
        categoria: "Conta paga",
        tipoSaida: "Conta a pagar",
        conta: conta.conta,
        valor: Number(conta.valor || 0),
        status: "Pago",
        origemContaId: conta.id,
        vencimentoConta: conta.vencimento,
      };

      setSaidas((old) => [novaSaida, ...old]);

      saidaGeradaId = novaSaidaId;
    }

    if (novoStatus === "Pendente" && saidaGeradaId) {
      setSaidas((old) =>
        old.filter((x) => String(x.id) !== String(saidaGeradaId))
      );

      saidaGeradaId = "";
    }

    setContas((old) =>
      old.map((x) =>
        String(x.id) === String(id)
          ? {
              ...x,
              status: novoStatus,
              dataPagamento: novoStatus === "Pago" ? hoje : "",
              saidaGeradaId,
            }
          : x
      )
    );
  }

  const dadosPeriodo = useMemo(() => {
    const entradasCompetencia = entradas.filter((x) => dentroDoPeriodo(x.data));

    const entradasRecebidas = entradas.filter((x) => {
      const dataRecebimento = dataRecebimentoEntrada(x);

      return dataRecebimento && dentroDoPeriodo(dataRecebimento) && x.status === "Pago";
    });

    return {
      entradas: entradasCompetencia,
      entradasRecebidas,
      saidas: saidas.filter((x) => dentroDoPeriodo(x.data)),
      contas: contas.filter((x) => dentroDoPeriodo(x.vencimento)),
    };
  }, [entradas, saidas, contas, inicioMes, fimMes]);
function adicionarDiasUteis(dataBase, diasUteis) {
  if (!dataBase) return "";

  const data = new Date(dataBase + "T00:00:00");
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

function ehCartaoBanco(formaPagamento) {
  const forma = normalizar(formaPagamento);

  return forma.includes("DEBITO") || forma.includes("CREDITO");
}

function dataLiquidacaoEntrada(entrada) {
  const dataRecebimento = dataRecebimentoEntrada(entrada);

  if (!dataRecebimento) return "";

  if (ehCartaoBanco(entrada.formaPagamento)) {
    if (!entrada.recebimentoCartaoConfirmado) {
      return "";
    }

    return entrada.dataRecebimentoCartao || "";
  }

  return dataRecebimento;
}
  const indicadores = useMemo(() => {
   
    const entradasCompetencia = entradas.filter(
      (x) => dentroDoPeriodo(x.data) && ehVendaReal(x)
    );

    const vendasRecebidasPeriodo = dadosPeriodo.entradasRecebidas.filter(ehVendaReal);

   const entradasVistaTotal = entradasCompetencia
  .filter((x) => {
    if (x.status !== "Pago") return false;

    if (destinoDinheiro(x.formaPagamento) === "Faturado") return false;

    if (ehCartaoBanco(x.formaPagamento) && !x.recebimentoCartaoConfirmado) {
      return false;
    }

    return true;
  })
  .reduce((soma, x) => soma + Number(x.valor || 0), 0);

    const injecaoCaixaPeriodo = dadosPeriodo.entradasRecebidas.filter(ehInjecaoCaixa);

    const injecaoLojaPeriodo = dadosPeriodo.entradasRecebidas.filter(ehInjecaoLoja);

    const injecaoSociosPeriodo =
      dadosPeriodo.entradasRecebidas.filter(ehInjecaoSocios);

    const injecoesPeriodo = dadosPeriodo.entradasRecebidas.filter(ehInjecaoCapital);

    const recuperacaoValesPeriodo =
      dadosPeriodo.entradasRecebidas.filter(ehRecuperacaoVale);
      const valesConcedidosPeriodo = saidas.filter((saida) => {
  if (!dentroDoPeriodo(saida.data)) return false;

  return ehValeColaborador(saida);
});
      

const valeConcedidoTotal = valesConcedidosPeriodo.reduce(
  (soma, item) => soma + Number(item.valor || 0),
  0
);

const recuperacaoValeTotalParaSaldo = recuperacaoValesPeriodo.reduce(
  (soma, item) => soma + Number(item.valor || 0),
  0
);

const valeEmAbertoTotal =
  valeConcedidoTotal - recuperacaoValeTotalParaSaldo;


const fimPeriodoAnalise =
  fechamentoProvavel && fechamentoProvavel >= inicioMes
    ? fechamentoProvavel
    : fimMes;
   const recebimentosAntigos = listarRecebimentosAntigosDoPeriodo(
  inicioMes,
  fimMes
);

    const entradaBruta = entradasCompetencia.reduce((s, x) => s + x.valor, 0);

    const vendasLiquidadasPeriodo = entradas.filter((x) => {
  if (!ehVendaReal(x)) return false;
  if (x.status !== "Pago") return false;

  const dataLiquidacao = dataLiquidacaoEntrada(x);

  return dataLiquidacao && dataLiquidacao >= inicioMes && dataLiquidacao <= fimMes;
});

const caixaRecebidoVendas = vendasLiquidadasPeriodo.reduce(
  (s, x) => s + Number(x.valor || 0),
  0
);

    const injecaoCaixaTotal = injecaoCaixaPeriodo.reduce((s, x) => s + x.valor, 0);

    const injecaoLojaTotal = injecaoLojaPeriodo.reduce((s, x) => s + x.valor, 0);

    const injecaoSociosTotal = injecaoSociosPeriodo.reduce(
      (s, x) => s + x.valor,
      0
    );

    const injecaoCapitalTotal = injecoesPeriodo.reduce((s, x) => s + x.valor, 0);

    const recuperacaoValeTotal = recuperacaoValesPeriodo.reduce(
      (s, x) => s + x.valor,
      0
    );

    const recebidoBanco = entradas
  .filter((x) => {
    if (ehInjecaoCaixa(x)) return false;
    if (destinoDinheiro(x.formaPagamento) === "Caixa") return false;
    if (x.status !== "Pago") return false;

    const dataLiquidacao = dataLiquidacaoEntrada(x);

    return (
      dataLiquidacao &&
      dataLiquidacao >= inicioMes &&
      dataLiquidacao <= hoje
    );
  })
  .reduce((soma, entrada) => {
    const forma = normalizar(entrada.formaPagamento);

    if (
  (forma.includes("DEBITO") || forma.includes("CREDITO")) &&
  entrada.recebimentoCartaoConfirmado
) {
  return soma + Number(entrada.valor || 0);
}

    if (
      forma.includes("DEBITO") ||
      forma.includes("CREDITO")
    ) {
      return soma;
    }

    return soma + Number(entrada.valor || 0);
  }, 0);
  

    const recebidoCaixa = dadosPeriodo.entradasRecebidas
      .filter((x) => {
        if (ehInjecaoCaixa(x)) return true;
        return destinoDinheiro(x.formaPagamento) === "Caixa";
      })
      .reduce((s, x) => s + x.valor, 0);
      

    const notasPendentes = entradas
      .filter(
        (x) =>
          dentroDoPeriodo(x.data) &&
          ehVendaReal(x) &&
          x.formaPagamento === "Nota / Faturado" &&
          !x.diaPago
      )
      .reduce((s, x) => s + x.valor, 0);
      const tiposForaOperacao = [
  "Distribuição de Lucro",
  "Aporte de Capital",
  "Vale / Adiantamento",
  "Patrimonial",
  "Outros Não Operacionais",
];

const saidasOperacionaisPeriodo = dadosPeriodo.saidas.filter(
  (saida) => !tiposForaOperacao.includes(saida.tipoSaida)
);

    const saidasTotal = saidasOperacionaisPeriodo.reduce(
  (s, x) => s + Number(x.valor || 0),
  0
);

    const valesColaboradores = dadosPeriodo.saidas
      .filter(ehValeColaborador)
      .reduce((s, x) => s + x.valor, 0);

    const contasPagas = dadosPeriodo.contas
      .filter((x) => statusConta(x) === "Pago")
      .reduce((s, x) => s + x.valor, 0);

    const saidasBanco = dadosPeriodo.saidas
      .filter((x) => destinoDinheiro(x.formaPagamento) === "Banco")
      .reduce((s, x) => s + x.valor, 0);

    const saidasCaixa = dadosPeriodo.saidas
      .filter((x) => destinoDinheiro(x.formaPagamento) === "Caixa")
      .reduce((s, x) => s + x.valor, 0);

    const caixaRecebidoTotal =
      caixaRecebidoVendas + injecaoCapitalTotal + recuperacaoValeTotal;
      
      const recebimentosAntigosTotal = recebimentosAntigos.reduce(
  (s, x) => s + Number(x.valor || 0),
  0
);

const movimentacaoGeral =
  entradaBruta +
  recebimentosAntigosTotal +
  injecaoCapitalTotal;

    const pagos = saidasTotal;
    const entradaLiquida = caixaRecebidoTotal - saidasTotal;

    const transferenciasInternasPeriodo = movimentacoesCaixaBanco.filter((item) =>
  dentroDoPeriodo(item.data)
);

const totalCaixaParaBanco = transferenciasInternasPeriodo
  .filter((item) => item.origem === "Caixa" && item.destino === "Banco")
  .reduce((soma, item) => soma + Number(item.valor || 0), 0);

const totalBancoParaCaixa = transferenciasInternasPeriodo
  .filter((item) => item.origem === "Banco" && item.destino === "Caixa")
  .reduce((soma, item) => soma + Number(item.valor || 0), 0);

const tenhoNoBanco =
  recebidoBanco - saidasBanco + totalCaixaParaBanco - totalBancoParaCaixa;

const tenhoNoCaixa =
  recebidoCaixa - saidasCaixa - totalCaixaParaBanco + totalBancoParaCaixa;

    const dias =
      new Set([
        ...entradasCompetencia.map((x) => x.data),
        ...dadosPeriodo.saidas.map((x) => x.data),
        ...dadosPeriodo.contas.map((x) => x.vencimento),
      ]).size || 1;

    return {
      entradaBruta,
      entradasVistaTotal,
      faturamentoCompetencia: entradaBruta,
      caixaRecebidoVendas,
      caixaRecebidoTotal,
      
      movimentacaoGeral,
      entradaLiquida,
      saidasTotal,
      contasPagas,
      pagos,
      totalCaixaParaBanco,
totalBancoParaCaixa,
      faturadoEmAberto: notasPendentes,
      notasPendentes,
      recebidoBanco,
      recebidoCaixa,
      saidasBanco,
saidasCaixa,
      recebidoFaturado: caixaRecebidoVendas,
      recebidoTotal: caixaRecebidoTotal,
      recebimentosAntigos: recebimentosAntigosTotal,
recebimentosAntigosDetalhados: recebimentosAntigos,
      injecaoCaixaTotal,
      injecaoLojaTotal,
      injecaoSociosTotal,
      injecaoCapitalTotal,
      aporteTotal: injecaoCapitalTotal,
      recuperacaoValeTotal,
      valesColaboradores,
      mediaPorDia: entradaBruta / dias,
      tenhoNoBanco,
      tenhoNoCaixa,
      valeConcedidoTotal,
valeEmAbertoTotal,
    };
  }, [
  entradas,
  dadosPeriodo,
  inicioMes,
  fimMes,
  fechamentoProvavel,
  movimentacoesCaixaBanco,
  historicoFechamentos,
]);

  const vendasPorDia = useMemo(() => {
    const mapa = {};

    dadosPeriodo.entradas.filter(ehVendaReal).forEach((entrada) => {
      mapa[entrada.data] = (mapa[entrada.data] || 0) + entrada.valor;
    });

    return Object.entries(mapa)
      .map(([data, valor]) => ({ data, valor }))
      .sort((a, b) => a.data.localeCompare(b.data));
  }, [dadosPeriodo]);

  const servicosPorDia = useMemo(() => {
    const mapa = {};

    dadosPeriodo.entradas.filter(ehVendaReal).forEach((entrada) => {
      mapa[entrada.data] = (mapa[entrada.data] || 0) + 1;
    });

    return Object.entries(mapa)
      .map(([data, quantidade]) => ({ data, quantidade }))
      .sort((a, b) => a.data.localeCompare(b.data));
  }, [dadosPeriodo]);

  const contasPorNome = useMemo(() => {
    const mapa = {};

    dadosPeriodo.contas.forEach((conta) => {
      const nome = conta.conta || "Sem descrição";
      mapa[nome] = (mapa[nome] || 0) + conta.valor;
    });

    return Object.entries(mapa)
      .map(([conta, valor]) => ({ conta, valor }))
      .sort((a, b) => b.valor - a.valor);
  }, [dadosPeriodo]);

  const statusContasPizza = useMemo(() => {
    const mapa = {
      Pago: 0,
      Pendente: 0,
      Atrasado: 0,
    };

    dadosPeriodo.contas.forEach((conta) => {
      const status = statusConta(conta);
      mapa[status] = (mapa[status] || 0) + conta.valor;
    });

    return Object.entries(mapa)
      .filter(([, valor]) => valor > 0)
      .map(([name, value]) => ({ name, value }));
  }, [dadosPeriodo]);

  const rankingClientes = useMemo(() => {
    const mapa = {};

    dadosPeriodo.entradas.filter(ehVendaReal).forEach((entrada) => {
      const nome = entrada.cliente || "Sem cliente";
      mapa[nome] = (mapa[nome] || 0) + entrada.valor;
    });

    return Object.entries(mapa)
      .map(([cliente, valor]) => ({ cliente, valor }))
      .sort((a, b) => b.valor - a.valor);
  }, [dadosPeriodo]);

  function fecharMesFinanceiro() {
  const fimFechamento =
  fechamentoProvavel &&
  fechamentoProvavel >= inicioMes
    ? fechamentoProvavel
    : fimMes;
    if (!fimFechamento || fimFechamento < inicioMes) {
  alert("Período inválido. Revise as datas antes de fechar.");
  return;
}

  if (!inicioMes || !fimFechamento) {
    alert("Período inválido.");
    return;
  }

  if (fimFechamento < inicioMes) {
    alert("A data final não pode ser menor que a data inicial.");
    return;
  }

  const fechamento = {
    id: Date.now(),

    inicio: inicioMes,
    fim: fimFechamento,

    dataFechamento: hoje,

    faturamento: indicadores.faturamentoCompetencia || 0,

    recebido: indicadores.caixaRecebidoTotal || 0,

    recebidoBanco: indicadores.tenhoNoBanco || 0,

    recebidoCaixa: indicadores.tenhoNoCaixa || 0,

    bancoEsperado: indicadores.tenhoNoBanco || 0,

    caixaEsperado: indicadores.tenhoNoCaixa || 0,

    saldoTotal:
      (indicadores.tenhoNoBanco || 0) +
      (indicadores.tenhoNoCaixa || 0),

    faturadoEmAberto: indicadores.faturadoEmAberto || 0,

    saidas: indicadores.saidasTotal || 0,

    lucro: indicadores.entradaLiquida || 0,

    entradasVista: indicadores.entradasVistaTotal || 0,

    recebimentosAntigos:
      indicadores.recebimentosAntigos || 0,

    servicosRealizados:
      dadosPeriodo.entradas.filter(ehVendaReal).length || 0,

    quantidadeEntradas:
      dadosPeriodo.entradas.length || 0,

    quantidadeSaidas:
      dadosPeriodo.saidas.length || 0,

    quantidadeNotasEmAberto: entradas.filter(
      (x) =>
        x.data >= inicioMes &&
        x.data <= fimFechamento &&
        x.formaPagamento === "Nota / Faturado" &&
        !x.diaPago
    ).length,

    notasEmAbertoDetalhadas: entradas
      .filter(
        (x) =>
          x.data >= inicioMes &&
          x.data <= fimFechamento &&
          x.formaPagamento === "Nota / Faturado" &&
          !x.diaPago
      )
      .map((x) => ({
        id: x.id,
        cliente: x.cliente || "",
        placa: x.placa || "",
        produto: x.produto || "",
        valor: Number(x.valor || 0),
        data: x.data || "",
        status: x.status || "",
        diaPago: x.diaPago || "",
        formaPagamento: x.formaPagamento || "",
        categoriaPlaca: x.categoriaPlaca || "",
        processo: x.processo || "",
      })),

    metaMensal,

    diaInicioMesFinanceiro,
  };

  setHistoricoFechamentos((old) => [
    fechamento,
    ...old,
  ]);

  const dataFim = new Date(
    fimFechamento + "T00:00:00"
  );

  dataFim.setDate(dataFim.getDate() + 1);

  const novoInicio = dataFim
    .toISOString()
    .slice(0, 10);

  const dataNovoFim = new Date(
    novoInicio + "T00:00:00"
  );

  dataNovoFim.setMonth(
    dataNovoFim.getMonth() + 1
  );

  dataNovoFim.setDate(
    dataNovoFim.getDate() - 1
  );

  const novoFim = dataNovoFim
    .toISOString()
    .slice(0, 10);

  setInicioMes(novoInicio);
  setFimMes(novoFim);

  setInicioPeriodoSalvo(novoInicio);
  setFechamentoProvavel("");

  registrarAlteracao({
    tipo: "Fechamento",
    modulo: "Histórico Financeiro",
    descricao: `${
      usuario?.email || "Usuário"
    } fechou o período financeiro de ${inicioMes} até ${fimFechamento}`,
    valorAntigo: inicioMes,
    valorNovo: fimFechamento,
    itemId: fechamento.id,
  });
}

  const propsGlobais = {
    importarEntradaExcelConferencia,
    ajustarSaidaConferencia,
    operandoConferencia: operandoRelacao,
    empresaId,
    dadosEmpresa,
    setDadosEmpresa,
    salvarDadosEmpresa,
    movimentacoesCaixaBanco,
setMovimentacoesCaixaBanco,

    hoje,
    acesso,
    usuario,

    nivelAcesso,
    ehSuperadmin,
    ehAdmin,
    ehSocio,
    ehLojista,

    admin: podeAdministrarEmpresa,
    podeAdministrarEmpresa,
    podeGerenciarAcessos,
    podeConfigurarSistema,
    podeGerenciarBackups,
    podeLimparSistema,
    podeEditarMeta,
    podeVerFinanceiro,
    podeOperarSistema,
    operandoCartao: operandoRelacao,
    confirmarRecebimentoCartao,
    confirmarRecebimentoCartoesEmLote,
    desfazerRecebimentoCartao,
excluirHistoricoRecebimentoCartao,

    fecharMesFinanceiro,
    diaInicioMesFinanceiro,
    setDiaInicioMesFinanceiro,

    aba,
    setAba,

    salvarEntrada,
    salvarSaida,
    salvarConta,
    salvarCliente,
    salvarRelacaoPaga,
    desfazerUltimaRelacaoPaga,
    excluirRelacaoHistorico,
    operandoRelacao,
    editar,
    remover,
    cancelarEdicao,
    alternarConta,

    inicioMes,
    setInicioMes,
    fimMes,
    setFimMes,
    salvarInicioPeriodo,
salvarFimPeriodo,
    fechamentoProvavel,
setFechamentoProvavel,

    metaMensal,
    setMetaMensal,
    modoRibbonPadrao,
    setModoRibbonPadrao,

    moeda,
    formasPagamento,
    produtosEstoque,

    entradas,
    setEntradas,
    saidas,
    setSaidas,
    contas,
    setContas,
    recorrencias,
    atualizarRecorrencias,
    clientes,
    setClientes,

    produtosEstoquePersonalizados,
    setProdutosEstoquePersonalizados,
    fornecedoresEstoque,
    setFornecedoresEstoque,

    categoriasSaidaConfiguradas,
    setCategoriasSaidaConfiguradas,
    tabelasPrecoClientes,
setTabelasPrecoClientes,

    movimentacoesEstoque,
    setMovimentacoesEstoque,
    reservasEstoque,
    setReservasEstoque,
    servicosSimulacaoEstoque,
    setServicosSimulacaoEstoque,

    minimosEstoqueConfigurados,
    setMinimosEstoqueConfigurados,
    usuarioAtual: usuario,

    estoqueCompras,
setEstoqueCompras,

estoquePerdas,
setEstoquePerdas,

ajustesEstoque,
setAjustesEstoque,

estoqueResumo: estoqueResumoGlobal,
setEstoqueResumoGlobal,

    entradaForm,
    setEntradaForm,
    saidaForm,
    setSaidaForm,
    contaForm,
    setContaForm,
    clienteForm,
    setClienteForm,
    compraEstoqueForm,
    setCompraEstoqueForm,
    perdaEstoqueForm,
    setPerdaEstoqueForm,

    editando,
    setEditando,

    resultadoImportacao,
    setResultadoImportacao,
    textoImportacao,
    setTextoImportacao,

    clientePendenciaSelecionado,
    setClientePendenciaSelecionado,

    chavePix,
    dadosEmpresaTexto,
    botaoCopiado,
    setBotaoCopiado,

    mostrarDadosEmpresa,
    setMostrarDadosEmpresa,

    indicadores,
    dadosPeriodo,
    vendasPorDia,
    servicosPorDia,
    contasPorNome,
    statusContasPizza,
    rankingClientes,

    historicoRelacoes,
    setHistoricoRelacoes,
    historicoFechamentos,
    setHistoricoFechamentos,
    historicoAlteracoes,
    setHistoricoAlteracoes,

    registrarAlteracao,

    numero,
    texto,
    normalizar,
    destinoDinheiro,
    statusConta,
    entradaEmAberto,
    textoMovimento,

    ehInjecaoCaixa,
    ehInjecaoLoja,
    ehInjecaoSocios,
    ehInjecaoCapital,
    ehRecuperacaoVale,
    ehValeColaborador,
    ehVendaReal,
    dataRecebimentoEntrada,

    usuariosOnline,
    setUsuariosOnline,

    nuvemCarregada,
  };

  return (
    <div className="nexora-shell" data-tema={tema} style={styles.app}>
      {mobile && (
        <button
          onClick={() => setMenuMobile(!menuMobile)}
          style={{
            position: "fixed",
            top: 14,
            left: 14,
            zIndex: 10000,
            width: 48,
            height: 48,
            borderRadius: 14,
            border: 0,
            background: "linear-gradient(135deg,#2563eb 0%,#7c3aed 100%)",
            color: "#fff",
            fontSize: 22,
            fontWeight: "bold",
            boxShadow: "0 10px 25px rgba(0,0,0,0.35)",
          }}
        >
          ☰
        </button>
      )}

      {mobile && menuMobile && (
        <div
          onClick={() => setMenuMobile(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            zIndex: 9998,
          }}
        />
      )}

      <Sidebar
        {...propsGlobais}
        seletorTema={<SeletorTema tema={tema} setTema={setTema} />}
        mobile={mobile}
        menuRecolhido={!mobile && menuRecolhido}
        setMenuRecolhido={setMenuRecolhido}
        menuMobile={menuMobile}
        setMenuMobile={setMenuMobile}
        usuario={usuario}
        trocarEmpresaSuperadmin={trocarEmpresaSuperadmin}
      />

      <main className="nx-main" data-menu-recolhido={!mobile && menuRecolhido}
        style={{
          ...styles.main,
          minWidth: 0,
          paddingTop: mobile ? 76 : styles.main.padding,
        }}
      >
        <div className="nx-workspace">
        {aba === "Dashboard" && <Dashboard {...propsGlobais} />}

        {aba === "Histórico Financeiro" && (
          <HistoricoFinanceiro {...propsGlobais} />
        )}

        {aba === "Entradas" && <Entradas {...propsGlobais} importacao={<Importacao {...propsGlobais} aba="Importar Entradas"/>} />}
        {aba === "Saídas" && <Saidas {...propsGlobais} importacao={<Importacao {...propsGlobais} aba="Importar Saídas"/>} />}
        {aba === "Contas a Pagar" && <><ImportacaoInterna key="contas" props={propsGlobais} tipo="Importar Contas"/><Contas {...propsGlobais} /></>}
        {aba === "Clientes" && <Clientes {...propsGlobais} />}
        {aba === "Movimentações Internas" && (
  <MovimentacoesInternas {...propsGlobais} />
)}
        {aba === "Pendências de Clientes" && <Pendencias {...propsGlobais} />}
     {aba === "Controle de Estoque" && (
  <EstoqueOtimizado {...propsGlobais} />
)}
        {aba === "Relatório Diário" && <RelatorioDiario {...propsGlobais} />}
        {aba === "Gerenciar Acessos" && <Acessos {...propsGlobais} />}
        {aba.startsWith("Importar") && <Importacao {...propsGlobais} />}
        {aba === "Atualizações" && <Atualizacoes {...propsGlobais} />}

        {aba === "Dados da Empresa" && (
          <DadosEmpresa {...propsGlobais} admin={podeConfigurarSistema} />
        )}

        {aba === "Backups" && (
          <div style={styles.card}>
            <h2 style={styles.titulo}>Backups automáticos</h2>

            {podeGerenciarBackups && (
              <button
                onClick={criarBackupManual}
                style={{
                  ...styles.botao,
                  marginBottom: 20,
                }}
              >
                Criar Backup Agora
              </button>
            )}

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              {backupsAutomaticos.map((backup) => (
                <div
                  key={backup.id}
                  style={{
                    background: "#0f172a",
                    border: "1px solid #334155",
                    borderRadius: 12,
                    padding: 14,
                  }}
                >
                  <div
                    style={{
                      fontWeight: 700,
                      marginBottom: 8,
                    }}
                  >
                    {backup.id}
                  </div>

                  <div>Entradas: {backup?.totais?.entradas ?? backup?.entradas?.length}</div>
                  <div>Saídas: {backup?.totais?.saidas ?? backup?.saidas?.length}</div>
                  <div>Contas: {backup?.totais?.contas ?? backup?.contas?.length}</div>

                  {podeGerenciarBackups && (
                    <button
                      style={{
                        ...styles.botao,
                        marginTop: 12,
                      }}
                      onClick={() => restaurarBackup(backup)}
                    >
                      Restaurar backup
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {aba === "Histórico de Alterações" && (
          <HistoricoAlteracoes {...propsGlobais} />
        )}
        </div>
      </main>
    </div>
  );
}
function SeletorTema({ tema, setTema }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef(null);
  const botao = useRef(null);
  const painel = useRef(null);
  const [pos, setPos] = useState({left: 0, top: 0});
  const opcoes = [{id:"claro",nome:"Claro",Icone:Sun},{id:"escuro",nome:"Azul padrão",Icone:Moon},{id:"dark",nome:"Dark Premium",Icone:MoonStar}];
  const atual = opcoes.find(o => o.id === tema) || opcoes[0];
  useEffect(() => {
    if (!aberto) return;
    const fora = e => { if (!ref.current?.contains(e.target) && !painel.current?.contains(e.target)) setAberto(false); };
    const tecla = e => { if(e.key === "Escape") {setAberto(false); botao.current?.focus();} };
    document.addEventListener("pointerdown", fora); document.addEventListener("keydown", tecla);
    return () => {document.removeEventListener("pointerdown", fora); document.removeEventListener("keydown", tecla);};
  }, [aberto]);
  return <div className="nexora-themebar nx-theme-picker" ref={ref}>
    <button ref={botao} type="button" className="nx-theme-trigger" aria-expanded={aberto} aria-controls="nx-theme-options" title={`Aparência: ${atual.nome}`} aria-label={`Aparência: ${atual.nome}`} onClick={()=>{const r=botao.current.getBoundingClientRect();setPos({left:Math.max(8,Math.min(r.right+8,window.innerWidth-248)),top:Math.max(8,Math.min(r.top,window.innerHeight-190))});setAberto(v=>!v);}}><atual.Icone size={17}/></button>
    {aberto && createPortal(<div data-tema={tema} className="nx-theme-picker nx-theme-floating" style={{position:"fixed",left:pos.left,top:pos.top,zIndex:20000}} ref={painel}><div id="nx-theme-options" className="nx-theme-options" role="group" aria-label="Aparência"><span className="nx-theme-caption">Aparência</span>{opcoes.map(({id,nome,Icone})=><button key={id} type="button" aria-pressed={tema===id} onClick={()=>{setTema(id);setAberto(false);botao.current?.focus();}}><span className="nx-theme-radio"/><Icone size={17}/><span>{nome}</span>{tema===id&&<Check size={15} className="nx-theme-check"/>}</button>)}</div></div>, document.body)}
  </div>;
}
