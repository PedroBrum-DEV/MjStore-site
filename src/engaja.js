// Chamadas aos recursos extras (função "extras" no Supabase). Sem dependência do store, para poder ser usado por ele.
import { EXTRAS_URL, PREVIA } from "./config.js";

const dia = (d) => new Date(Date.now() + d * 86400e3).toISOString();
const EXEMPLO = {
  "/ranking": () => ({ ranking: [] }),
  "/torcida": () => ({ fotos: [] }),
  "/jogos": () => ({ jogos: [{ id: 1, adversario: "Rival FC", quando: dia(3), competicao: "Campeonato", local: "Casa" }, { id: 2, adversario: "Visitante EC", quando: dia(8), competicao: "Copa", local: "Fora" }] }),
  "/historia": () => ({ texto: "" }),
  "/cliente/fidelidade": () => ({ pontos: { ganhos: 749, usados: 200, saldo: 549, historico: [{ pedido: "MJ-1042", pontos: 449, quando: dia(-12) }, { pedido: "MJ-0988", pontos: 300, quando: dia(-40) }], resgates: [{ pontos: 200, cupom: "PTS8F2A1C0D", quando: dia(-5), usado: false }] }, indicacao: { codigo: "INDPEDRO3A1", usos: 2, premios: [{ cupom: "AMIGO5C21", criado: dia(-3) }] } }),
  "/cliente/resgatar": () => ({ cupom: "PTSEXEMPLO1" }),
};

export async function ext(rota, { method = "GET", body, token } = {}) {
  if (PREVIA) { await new Promise((r) => setTimeout(r, 250)); const f = EXEMPLO[rota.split("?")[0]]; return f ? f() : { ok: true }; }
  const h = {}; if (body) h["Content-Type"] = "application/json"; if (token) h.Authorization = "Bearer " + token;
  let r;
  try { r = await fetch(EXTRAS_URL + rota, { method, headers: h, body: body ? JSON.stringify(body) : undefined }); }
  catch (e) { const er = new Error("Sem conexão. Tente de novo."); er.status = 0; throw er; }
  const j = await r.json().catch(() => null);
  if (!r.ok) { const er = new Error((j && j.erro && j.erro.mensagem) || "Não foi possível concluir. Tente de novo."); er.status = r.status; throw er; }
  return j;
}

// Interesse (ranking "Em alta"): uma visualização por camisa por sessão; favoritar conta mais.
const vistos = new Set();
export function interesse(produto, tipo = "v") {
  if (PREVIA || !produto) return;
  const k = tipo + produto; if (vistos.has(k)) return; vistos.add(k);
  try { if (tipo === "v") { const s = JSON.parse(sessionStorage.getItem("mj:vi") || "[]"); if (s.includes(produto)) return; sessionStorage.setItem("mj:vi", JSON.stringify([...s, produto].slice(-200))); } } catch (e) {}
  ext("/interesse", { method: "POST", body: { produto, tipo } }).catch(() => {});
}

// Carrinho para o lembrete por e-mail: salvo quando a pessoa informa o e-mail no checkout.
let ultimo = "";
export function salvarCarrinho(email, nome, itens) {
  if (PREVIA) return;
  const corpo = { email, nome, itens }, s = JSON.stringify(corpo); if (s === ultimo) return; ultimo = s;
  ext("/carrinho", { method: "POST", body: corpo }).catch(() => { ultimo = ""; });
}
