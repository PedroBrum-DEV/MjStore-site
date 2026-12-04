import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api, setAcesso, setRenovador, ApiErro } from "./api";
import { aleatorio } from "./format";

const KEY = "mjstore:v2";
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export const VERSAO_LEGAL = 1;
export const STATUS = [["aguardando", "Aguardando pagamento"], ["pago", "Pago"], ["separado", "Separado"], ["enviado", "Enviado"], ["entregue", "Entregue"]];
export const stTxt = (s) => (s === "cancelado" ? "Cancelado" : (STATUS.find((x) => x[0] === s) || [])[1] || s);
export const FORM0 = { nome: "", email: "", tel: "", cep: "", rua: "", numero: "", comp: "", bairro: "", cidade: "", uf: "" };
export const cpTxt = (k) => (k.t === "pct" ? `${k.v}% de desconto` : k.t === "fix" ? `R$ ${String(k.v).replace(".", ",")} de desconto` : "Frete grátis");

// Produto da API -> formato usado pelas telas (atributos como f, t, c, pa, g ficam no mesmo nível).
export const adaptar = (p) => ({ ...(p.atributos || {}), id: p.id, n: p.nome, s: p.subtitulo || "", p: Number(p.preco), o: p.preco_antigo != null ? Number(p.preco_antigo) : null,
  tag: p.selo || "", z: p.tamanhos || [], imagens: p.imagens || [], qtd: p.qtd == null ? 0 : p.qtd, disponivel: p.disponivel !== false && (p.qtd == null || p.qtd > 0) });
export const adaptarTime = (t) => ({ ...(t.atributos || {}), id: t.id, n: t.nome });

export function StoreProvider({ children }) {
  const [ready, setReady] = useState(false);
  // dados da loja (vêm da API)
  const [produtos, setProdutos] = useState([]), [vit, setVit] = useState({ promo: [], mais: [], br: [] }), [times, setTimes] = useState([]);
  const [loja, setLoja] = useState({ frete_gratis_minimo: 399, pix_desconto_pct: 10, pix: true });
  const [catStatus, setCatStatus] = useState("carregando"); // carregando | ok | erro
  // dados locais deste navegador
  const [cart, setCart] = useState([]), [consent, setConsent] = useState(null), [dispositivo, setDispositivo] = useState(""), [pedidosLocais, setPedidosLocais] = useState([]), [temSessao, setTemSessao] = useState(false), [temAdmin, setTemAdmin] = useState(false);
  const [form, setForm] = useState(FORM0), [aceito, setAceito] = useState(false), [cp, setCp] = useState(null);
  // sessão (o token de acesso fica na memória; o de renovação, em cookie HttpOnly)
  const [sessao, setSessao] = useState({ tipo: null, usuario: null, pronta: false }), [conta, setConta] = useState(null);
  const sessaoRef = useRef(sessao); sessaoRef.current = sessao;
  const consentRef = useRef(consent); consentRef.current = consent;
  const dispRef = useRef(dispositivo); dispRef.current = dispositivo;

  const carregarCatalogo = useCallback(async () => {
    setCatStatus("carregando");
    try {
      const [p, v, t, l] = await Promise.all([api.get("/api/produtos", { auth: false }), api.get("/api/vitrines", { auth: false }), api.get("/api/times", { auth: false }), api.get("/api/loja", { auth: false })]);
      setProdutos(p.map(adaptar)); setVit(v); setTimes(t.map(adaptarTime)); setLoja(l); setCatStatus("ok");
    } catch (e) { setCatStatus("erro"); }
  }, []);

  const renovarSessao = useCallback(async (tipo) => {
    try { const r = await api.post(`/api/auth/renovar?tipo=${tipo}`, null, { auth: false }); setAcesso(r.acesso); return r; } catch (e) { return null; }
  }, []);
  const limparSessao = useCallback(() => { setAcesso(null); setSessao({ tipo: null, usuario: null, pronta: true }); setConta(null); setTemSessao(false); setTemAdmin(false); }, []);
  const carregarConta = useCallback(async () => { try { const c = await api.get("/api/conta"); setConta(c); return c; } catch (e) { return null; } }, []);

  // ── início: dados locais, catálogo e (se havia) sessão de cliente ──
  useEffect(() => {
    (async () => {
      let d = {};
      try { const raw = await AsyncStorage.getItem(KEY); if (raw) d = JSON.parse(raw); } catch (e) {}
      setCart(d.cart || []); setConsent(d.consent || null); setPedidosLocais(d.pedidosLocais || []); setTemSessao(!!d.temSessao); setTemAdmin(!!d.temAdmin);
      const disp = d.dispositivo || aleatorio(); setDispositivo(disp);
      setReady(true);
      carregarCatalogo();
      if (d.temSessao) {
        const r = await renovarSessao("cliente");
        if (r) { setSessao({ tipo: "cliente", usuario: null, pronta: true }); carregarConta(); } else limparSessao();
      } else setSessao({ tipo: null, usuario: null, pronta: true });
    })();
    setRenovador(async () => {
      const tipo = sessaoRef.current.tipo; if (!tipo) return false;
      const r = await renovarSessao(tipo); if (!r) limparSessao(); return !!r;
    });
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify({ cart, consent, dispositivo, pedidosLocais, temSessao, temAdmin })).catch(() => {}); }, [ready, cart, consent, dispositivo, pedidosLocais, temSessao, temAdmin]);

  // ── conta do cliente ──
  const aplicarLogin = async (r) => { setAcesso(r.acesso); setSessao({ tipo: "cliente", usuario: r.cliente || null, pronta: true }); setTemSessao(true); await carregarConta(); };
  const entrarCliente = async (email, senha) => aplicarLogin(await api.post("/api/conta/entrar", { email, senha }, { auth: false }));
  const registrar = async (d) => aplicarLogin(await api.post("/api/conta/registrar", d, { auth: false }));
  const sair = async () => { const tipo = sessaoRef.current.tipo; if (tipo) { try { await api.post(`/api/auth/sair?tipo=${tipo}`, null, { auth: false }); } catch (e) {} } limparSessao(); };
  const iniciarSessaoAdmin = (r, email) => { setAcesso(r.acesso); setSessao({ tipo: "admin", usuario: { email }, pronta: true }); setTemAdmin(true); };
  const restaurarAdmin = async () => { if (!temAdmin) return false;   // sem sessão anterior neste navegador: nem tenta (evita um erro 401 à toa)
    const r = await renovarSessao("admin"); if (!r) return false; let email = ""; try { email = (await api.get("/api/admin/eu")).email; } catch (e) {} iniciarSessaoAdmin(r, email); return true; };

  // ── sacola ──
  const byId = useMemo(() => Object.fromEntries(produtos.map((p) => [p.id, p])), [produtos]);
  const maxDe = (id) => Math.min(20, byId[id] ? byId[id].qtd : 20);
  const linhas = useMemo(() => cart.filter((l) => byId[l.id]), [cart, byId]);
  const sub = linhas.reduce((a, l) => a + byId[l.id].p * l.q, 0), qtdItens = linhas.reduce((a, l) => a + l.q, 0);
  const add = (id, size) => setCart((c) => { const j = c.findIndex((l) => l.id === id && l.size === size); if (j >= 0) return c.map((l, x) => (x === j ? { ...l, q: Math.min(maxDe(id), l.q + 1) } : l)); return [...c, { id, size, q: 1 }]; });
  const chg = (id, size, d) => setCart((c) => c.map((l) => (l.id === id && l.size === size ? { ...l, q: Math.max(1, Math.min(maxDe(id), l.q + d)) } : l)));
  const rm = (id, size) => setCart((c) => c.filter((l) => !(l.id === id && l.size === size)));
  const clear = () => { setCart([]); setCp(null); };
  const aplicarCupom = async (v) => {
    const code = (v || "").trim().toUpperCase(); if (!code) return { m: "Digite o código do cupom." };
    try { const r = await api.post("/api/cupons/validar", { codigo: code, subtotal: sub }, { auth: false }); setCp(r.cupom); return { ok: true }; }
    catch (e) { return { m: e.message }; }
  };

  // ── pedidos deste navegador (compras sem conta guardam a senha de acesso do pedido) ──
  const lembrarPedido = (id, token) => setPedidosLocais((l) => [{ id, token }, ...l.filter((x) => x.id !== id)].slice(0, 30));
  const tokenLocal = (id) => (pedidosLocais.find((x) => x.id === id) || {}).token;

  // ── privacidade e estatísticas (só com consentimento) ──
  const confirmarConsent = (stats) => {
    const c = { v: VERSAO_LEGAL, em: new Date().toISOString(), stats }; setConsent(c);
    api.post("/api/consentimentos", { dispositivo, versao: VERSAO_LEGAL, estatisticas: stats }, { auth: false }).catch(() => {});
  };
  const alterarStats = (stats) => { const c = { ...(consent || { v: VERSAO_LEGAL, em: new Date().toISOString() }), stats }; setConsent(c); api.post("/api/consentimentos", { dispositivo, versao: VERSAO_LEGAL, estatisticas: stats }, { auth: false }).catch(() => {}); };
  const evento = useCallback((nome, props = {}) => { if (!consentRef.current || !consentRef.current.stats) return; api.post("/api/eventos", { nome, props, dispositivo: dispRef.current }, { auth: false }).catch(() => {}); }, []);
  const apagarDadosLocais = async () => { await sair(); setCart([]); setCp(null); setPedidosLocais([]); setConsent(null); setForm(FORM0); setAceito(false); };

  const value = { ready, produtos, byId, vit, times, loja, catStatus, carregarCatalogo, cart, linhas, add, chg, rm, clear, sub, qtdItens, maxDe, cp, setCp, aplicarCupom,
    form, setForm, aceito, setAceito, sessao, conta, carregarConta, entrarCliente, registrar, sair, iniciarSessaoAdmin, restaurarAdmin,
    pedidosLocais, lembrarPedido, tokenLocal, consent, confirmarConsent, alterarStats, evento, apagarDadosLocais };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export { ApiErro };
