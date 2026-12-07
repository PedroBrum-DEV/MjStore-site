import { API_URL, PREVIA } from "./config.js";

export class ApiErro extends Error {
  constructor(status, codigo, mensagem, id) { super(mensagem); this.status = status; this.codigo = codigo; this.id = id; }
}
// Token de acesso só na memória; o de renovação fica em cookie HttpOnly (o JavaScript nunca o vê).
let acesso = null, renovador = null, renovando = null;
const lerAdm = () => { try { return sessionStorage.getItem("mj:ta") || null; } catch (e) { return null; } };
let acessoAdm = lerAdm(), renovandoAdm = null; // sessão do painel é separada da do cliente
export const setAcesso = (t) => { acesso = t; };
export const setRenovador = (fn) => { renovador = fn; };
export const urlMidia = (u) => (!u ? "" : /^https?:|^data:/.test(u) || u.startsWith("/camisas/") ? u : API_URL + u);

let pend = 0;
const emitir = () => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("mj:rede", { detail: pend })); };
async function req(...a) { pend++; emitir(); try { return await reqIn(...a); } finally { pend--; emitir(); } }
async function reqIn(metodo, caminho, corpo, op = {}) {
  const { auth = true, headers = {}, tentarRenovar = true, adm = false, bruto = null, token = null } = op;
  const h = { Accept: "application/json", ...headers };
  let body;
  if (bruto) { h["Content-Type"] = "application/octet-stream"; body = bruto; }
  else if (corpo !== undefined && corpo !== null) { h["Content-Type"] = "application/json"; body = JSON.stringify(corpo); }
  const tk = token || (adm ? acessoAdm : acesso);
  if (auth && tk) h.Authorization = "Bearer " + tk;
  let r;
  try { r = __PREVIA__ ? await (await import("./mock.js")).mockFetch(metodo, caminho, body && !bruto ? JSON.parse(body) : bruto ? { bytes: bruto.size || 0, nome: caminho } : {}, h) : await fetch(API_URL + caminho, { method: metodo, headers: h, body, credentials: "include" }); }
  catch (e) { throw new ApiErro(0, "rede", "Sem conexão com o servidor. Verifique a internet e tente de novo."); }
  if (r.status === 401 && auth && adm && acessoAdm && tentarRenovar) {
    renovandoAdm = renovandoAdm || renovarAdm().finally(() => { renovandoAdm = null; });
    if (await renovandoAdm) return req(metodo, caminho, corpo, { ...op, tentarRenovar: false });
  }
  if (r.status === 401 && auth && !adm && acesso && tentarRenovar && renovador) {
    renovando = renovando || renovador().finally(() => { renovando = null; });
    if (await renovando) return req(metodo, caminho, corpo, { ...op, tentarRenovar: false });
  }
  let j = null; const txt = await r.text(); if (txt) { try { j = JSON.parse(txt); } catch (e) { j = null; } }
  if (!r.ok) { const er = (j && j.erro) || {}; throw new ApiErro(r.status, er.codigo || "erro", er.mensagem || "Não foi possível concluir. Tente de novo.", j && j.id); }
  return j;
}
// O acesso do painel fica só nesta aba (sessionStorage): o F5 não derruba a sessão e fechar a aba encerra.
export const setAcessoAdm = (t) => { acessoAdm = t; try { t ? sessionStorage.setItem("mj:ta", t) : sessionStorage.removeItem("mj:ta"); } catch (e) {} };
export const temAcessoAdm = () => !!acessoAdm;
export const tokenAdm = () => acessoAdm;
// Token da conta do cliente (para os recursos extras: pontos e indicação). Renova pelo mesmo caminho da API.
export const tokenCliente = () => acesso;
export async function renovarCliente() { if (!renovador) return false; renovando = renovando || renovador().finally(() => { renovando = null; }); return !!(await renovando); }
export async function renovarAdm() {
  try { const r = await req("POST", "/api/auth/renovar?tipo=admin", null, { auth: false }); setAcessoAdm(r.acesso); return true; } catch (e) { setAcessoAdm(null); return false; }
}
export const apiAdm = {
  get: (c, op) => req("GET", c, undefined, { ...op, adm: true }),
  post: (c, b, op) => req("POST", c, b === undefined ? null : b, { ...op, adm: true }),
  put: (c, b, op) => req("PUT", c, b === undefined ? null : b, { ...op, adm: true }),
  del: (c, b, op) => req("DELETE", c, b === undefined ? null : b, { ...op, adm: true }),
  midia: (nome, arquivo) => req("POST", "/api/admin/midias?nome=" + encodeURIComponent(nome), null, { adm: true, bruto: arquivo }),
};
export const api = {
  get: (c, op) => req("GET", c, undefined, op),
  post: (c, b, op) => req("POST", c, b === undefined ? null : b, op),
  put: (c, b, op) => req("PUT", c, b === undefined ? null : b, op),
  del: (c, b, op) => req("DELETE", c, b === undefined ? null : b, op),
};
