import { API_URL } from "./config";
import { aleatorio } from "./format";

export class ApiErro extends Error {
  constructor(status, codigo, mensagem, id) { super(mensagem); this.status = status; this.codigo = codigo; this.id = id; }
}

// O token de acesso fica só na memória da página. O de renovação fica em cookie HttpOnly (o JavaScript nunca o vê).
let acesso = null, renovador = null, renovando = null;
export const setAcesso = (t) => { acesso = t; };
export const setRenovador = (fn) => { renovador = fn; };
export const urlMidia = (u) => (!u ? "" : /^https?:/.test(u) ? u : API_URL + u);

async function req(metodo, caminho, corpo, op = {}) {
  const { auth = true, headers = {}, tentarRenovar = true, bruto = false } = op;
  const h = { Accept: "application/json", ...headers };
  let body;
  if (corpo !== undefined && corpo !== null) {
    if (corpo instanceof Blob || corpo instanceof ArrayBuffer) body = corpo; else { h["Content-Type"] = "application/json"; body = JSON.stringify(corpo); }
  }
  if (auth && acesso) h.Authorization = "Bearer " + acesso;
  let r;
  try { r = await fetch(API_URL + caminho, { method: metodo, headers: h, body, credentials: "include" }); }
  catch (e) { throw new ApiErro(0, "rede", "Sem conexão com o servidor. Verifique a internet e tente de novo."); }
  if (r.status === 401 && auth && acesso && tentarRenovar && renovador) {   // acesso venceu: renova uma vez (várias chamadas esperam a mesma renovação)
    renovando = renovando || renovador().finally(() => { renovando = null; });
    if (await renovando) return req(metodo, caminho, corpo, { ...op, tentarRenovar: false });
  }
  if (bruto && r.ok) return r;
  let j = null; const txt = await r.text(); if (txt) { try { j = JSON.parse(txt); } catch (e) { j = null; } }
  if (!r.ok) { const er = (j && j.erro) || {}; throw new ApiErro(r.status, er.codigo || "erro", er.mensagem || "Não foi possível concluir. Tente de novo.", j && j.id); }
  return j;
}
export const api = {
  get: (c, op) => req("GET", c, undefined, op),
  post: (c, b, op) => req("POST", c, b === undefined ? null : b, op),
  put: (c, b, op) => req("PUT", c, b === undefined ? null : b, op),
  del: (c, b, op) => req("DELETE", c, b === undefined ? null : b, op),
};
export const chaveIdem = () => "mj-" + aleatorio().replace(/-/g, "");
