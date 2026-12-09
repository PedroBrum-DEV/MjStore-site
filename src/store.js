import { interesse } from "./engaja.js";
// Estado da loja: catálogo (vem da API), sacola e dados locais deste navegador, sessão do cliente.
import { api, setAcesso, setRenovador } from "./api.js";
import { aleatorio } from "./ui.js";
import { OFERTAS_URL, PREVIA } from "./config.js";
import { useSyncExternalStore } from "react";

const KEY = "mjstore:v4";
export const VERSAO_LEGAL = 1;
export const STATUS = [["aguardando", "Aguardando pagamento"], ["pago", "Pago"], ["separado", "Separado"], ["enviado", "Enviado"], ["entregue", "Entregue"]];
export const stTxt = (s) => (s === "cancelado" ? "Cancelado" : (STATUS.find((x) => x[0] === s) || [])[1] || s);
export const FORM0 = { nome: "", email: "", tel: "", cep: "", rua: "", numero: "", comp: "", bairro: "", cidade: "", uf: "" };

export const adaptar = (p) => ({ ...(p.atributos || {}), id: p.id, n: p.nome, s: p.subtitulo || "", p: Number(p.preco), o: p.preco_antigo != null ? Number(p.preco_antigo) : null,
  tag: p.selo || "", z: p.tamanhos || [], imagens: p.imagens || [], est: p.estoque_tam || null, qtd: p.qtd == null ? 0 : p.qtd, disponivel: p.disponivel !== false && (p.qtd == null || p.qtd > 0) });
export const adaptarTime = (t) => ({ ...(t.atributos || {}), id: t.id, n: t.nome });

export const S = {
  produtos: [], byId: {}, vit: { promo: [], mais: [], br: [] }, times: [], loja: { frete_gratis_minimo: 399, pix_desconto_pct: 10, pix: true }, oferta: { ativa: false },
  catStatus: "carregando", cart: [], comparar: [], consent: null, dispositivo: "", pedidosLocais: [], temSessao: false,
  sessao: { tipo: null, usuario: null, pronta: false }, conta: null, form: { ...FORM0 }, aceito: false, cp: null,
};
const ouvintes = new Set();
export const ouvir = (fn) => { ouvintes.add(fn); return () => ouvintes.delete(fn); };
let versao = 0;
export const avisar = () => { versao++; ouvintes.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); };
// Hook: re-renderiza o componente sempre que o estado da loja muda.
export const useLoja = () => { useSyncExternalStore(ouvir, () => versao); return S; };

export function salvar() {
  try { localStorage.setItem(KEY, JSON.stringify({ cart: S.cart, consent: S.consent, dispositivo: S.dispositivo, pedidosLocais: S.pedidosLocais, temSessao: S.temSessao, comparar: S.comparar })); } catch (e) {}
}
// Cópia local do catálogo: quem já visitou a loja vê as camisas na hora; a versão nova chega logo depois, sem piscar.
const CAT_KEY = "mjstore:cat1";
function aplicarCatalogo(p, v, t, l) { S.produtos = p.map(adaptar).filter((x) => x.f !== "con");   // conjuntos saíram do site
  S.byId = Object.fromEntries(S.produtos.map((x) => [x.id, x])); S.vit = v; S.times = t.map(adaptarTime); S.loja = l; S.catStatus = "ok"; }
export async function carregarCatalogo() {
  let local = null;
  if (!PREVIA && S.catStatus !== "ok") { try { local = JSON.parse(localStorage.getItem(CAT_KEY) || "null"); } catch (e) {} }
  if (local && Array.isArray(local.p) && local.p.length) { try { aplicarCatalogo(local.p, local.v || [], local.t || [], local.l || {}); avisar(); carregarOferta(); } catch (e) { local = null; } }
  if (S.catStatus !== "ok") { S.catStatus = "carregando"; avisar(); }
  try {
    const [p, v, t, l] = await Promise.all([api.get("/api/produtos", { auth: false }), api.get("/api/vitrines", { auth: false }), api.get("/api/times", { auth: false }), api.get("/api/loja", { auth: false })]);
    aplicarCatalogo(p, v, t, l);
    if (!PREVIA) { try { localStorage.setItem(CAT_KEY, JSON.stringify({ p, v, t, l, em: Date.now() })); } catch (e) {} }
  } catch (e) { if (S.catStatus !== "ok") S.catStatus = "erro"; }
  avisar();
  carregarOferta();
}
// Oferta com prazo (escolhida no painel). Sem oferta ativa, a seção "Ofertas" não aparece.
export async function carregarOferta() {
  try {
    if (PREVIA) { const ids = S.produtos.slice(0, 4).map((x) => x.id); S.oferta = { ativa: true, fim: new Date(Date.now() + 5 * 3600e3 + 90e3).toISOString(), itens: ids.map((id) => ({ produto: id })) }; }
    else { const r = await fetch(OFERTAS_URL, { cache: "no-store" }); S.oferta = r.ok ? await r.json() : { ativa: false }; }
  } catch (e) { S.oferta = { ativa: false }; }
  avisar();
}

async function renovar(tipo) {
  try { const r = await api.post(`/api/auth/renovar?tipo=${tipo}`, null, { auth: false }); setAcesso(r.acesso); return r; } catch (e) { return null; }
}
function limparSessao() { setAcesso(null); S.sessao = { tipo: null, usuario: null, pronta: true }; S.conta = null; S.temSessao = false; salvar(); avisar(); }
export async function carregarConta() { try { S.conta = await api.get("/api/conta"); avisar(); return S.conta; } catch (e) { return null; } }

export async function iniciar() {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  S.cart = Array.isArray(d.cart) ? d.cart : []; S.consent = d.consent || null; S.pedidosLocais = d.pedidosLocais || []; S.temSessao = !!d.temSessao; S.comparar = Array.isArray(d.comparar) ? d.comparar.slice(0, 3) : [];
  S.dispositivo = d.dispositivo || aleatorio();
  setRenovador(async () => { const tipo = S.sessao.tipo; if (!tipo) return false; const r = await renovar(tipo); if (!r) limparSessao(); return !!r; });
  const cat = carregarCatalogo();
  if (S.temSessao) {
    const r = await renovar("cliente");
    if (r) { S.sessao = { tipo: "cliente", usuario: null, pronta: true }; carregarConta(); } else limparSessao();
  } else S.sessao = { tipo: null, usuario: null, pronta: true };
  avisar(); salvar();
  return cat;
}

const aplicarLogin = async (r) => { setAcesso(r.acesso); S.sessao = { tipo: "cliente", usuario: r.cliente || null, pronta: true }; S.temSessao = true; salvar(); await carregarConta(); avisar(); };
export const entrarCliente = async (email, senha) => aplicarLogin(await api.post("/api/conta/entrar", { email, senha }, { auth: false }));
export const registrar = async (d) => aplicarLogin(await api.post("/api/conta/registrar", d, { auth: false }));
export async function sair() { const tipo = S.sessao.tipo; if (tipo) { try { await api.post(`/api/auth/sair?tipo=${tipo}`, null, { auth: false }); } catch (e) {} } limparSessao(); }

// ── sacola ──
// Estoque por tamanho: a API manda "estoque_tam" ({P: 5, M: 2}). Sem ele, vale o total da camisa.
export const esgotado = (p, t) => !!(p && p.est && t in p.est && p.est[t] <= 0);
export const tamLembrado = () => { try { return localStorage.getItem("mj:tam") || ""; } catch (e) { return ""; } };   // Lei de Tesler: o sistema lembra o tamanho da pessoa
export const lembrarTam = (t) => { try { localStorage.setItem("mj:tam", t); } catch (e) {} };
export const maxDe = (id, size) => { const p = S.byId[id]; if (!p) return 20; return Math.min(20, p.est && size in p.est ? p.est[size] : p.qtd); };
export const linhas = () => S.cart.filter((l) => S.byId[l.id]);
export const subtotal = () => linhas().reduce((a, l) => a + S.byId[l.id].p * l.q, 0);
export const qtdItens = () => linhas().reduce((a, l) => a + l.q, 0);
export function add(id, size) {
  const j = S.cart.findIndex((l) => l.id === id && l.size === size);
  if (j >= 0) S.cart[j] = { ...S.cart[j], q: Math.min(maxDe(id, size), S.cart[j].q + 1) }; else S.cart.push({ id, size, q: 1 });
  salvar(); avisar();
}
export function chg(id, size, d) { S.cart = S.cart.map((l) => (l.id === id && l.size === size ? { ...l, q: Math.max(1, Math.min(maxDe(id, size), l.q + d)) } : l)); salvar(); avisar(); }
export function rm(id, size) { S.cart = S.cart.filter((l) => !(l.id === id && l.size === size)); salvar(); avisar(); }
export function limparSacola() { S.cart = []; S.cp = null; salvar(); avisar(); }
// ── cupons que o cliente resgata na conta (válidos por 7 dias, a validade é conferida no servidor) ──
export const carregarCupons = () => api.get("/api/conta/cupons");
export const resgatarCupom = (modelo) => api.post("/api/conta/cupons/resgatar", { modelo });

export async function aplicarCupom(v) {
  const code = (v || "").replace(/\s+/g, "").toUpperCase(); if (!code) return { m: "Digite o código do cupom." };
  try { const r = await api.post("/api/cupons/validar", { codigo: code, subtotal: subtotal() }, { auth: false }); const c = r.cupom || {}; S.cp = { ...c, t: c.t || c.tipo, v: c.v != null ? c.v : c.valor }; avisar(); return { ok: true }; }
  catch (e) { return { m: e.message }; }
}

// ── pedidos feitos neste navegador (sem conta guardam a senha de acesso do pedido) ──
export function lembrarPedido(id, token) { S.pedidosLocais = [{ id, token }, ...S.pedidosLocais.filter((x) => x.id !== id)].slice(0, 30); salvar(); }
export const tokenLocal = (id) => (S.pedidosLocais.find((x) => x.id === id) || {}).token;

// ── privacidade e estatísticas (só com consentimento) ──
export function confirmarConsent(stats) {
  S.consent = { v: VERSAO_LEGAL, em: new Date().toISOString(), stats }; salvar();
  api.post("/api/consentimentos", { dispositivo: S.dispositivo, versao: VERSAO_LEGAL, estatisticas: stats }, { auth: false }).catch(() => {});
}
export function evento(nome, props = {}) {
  if (!S.consent || !S.consent.stats) return;
  api.post("/api/eventos", { nome, props, dispositivo: S.dispositivo }, { auth: false }).catch(() => {});
}

// ── gaveta da sacola, favoritos e avisos ──
export const abrirSacola = () => { S.drawer = true; avisar(); };
export const fecharSacola = () => { S.drawer = false; avisar(); };
export function favoritar(id) {
  const k = "mjstore:fav"; let l = []; try { l = JSON.parse(localStorage.getItem(k) || "[]"); } catch (e) {}
  if (!l.includes(id)) interesse(id, "f");
  l = l.includes(id) ? l.filter((x) => x !== id) : [...l, id]; try { localStorage.setItem(k, JSON.stringify(l)); } catch (e) {} S.favs = l; avisar();
}
try { S.favs = JSON.parse(localStorage.getItem("mjstore:fav") || "[]"); } catch (e) { S.favs = []; }
S.drawer = false;
const av = new Set();
// Comparar camisas: até 3 ao mesmo tempo.
export function alternarComparar(id) {
  if (S.comparar.includes(id)) S.comparar = S.comparar.filter((x) => x !== id);
  else { if (S.comparar.length >= 3) { toast("Você pode comparar até 3 camisas. Remova uma para adicionar outra."); return; } S.comparar = [...S.comparar, id]; }
  salvar(); avisar();
}
export const limparComparar = () => { S.comparar = []; salvar(); avisar(); };
export const toast = (m) => av.forEach((f) => f(m));
export const ouvirToast = (f) => { av.add(f); return () => av.delete(f); };
