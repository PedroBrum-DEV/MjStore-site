// Chamadas aos recursos extras (função "extras" no Supabase). Sem dependência do store, para poder ser usado por ele.
import { EXTRAS_URL, PREVIA } from "./config.js";

const dia = (d) => new Date(Date.now() + d * 86400e3).toISOString();
const EXEMPLO = {
  "/ranking": () => ({ ranking: [] }),
  "/torcida": () => ({ fotos: [] }),
  "/jogos": () => ({ jogos: [{ id: 1, adversario: "Rival FC", quando: dia(3), competicao: "Campeonato", local: "Casa" }, { id: 2, adversario: "Visitante EC", quando: dia(8), competicao: "Copa", local: "Fora" }] }),
  "/historia": () => ({ texto: "" }),
  "/cliente/fidelidade": () => ({ pontos: { ganhos: 749, usados: 250, saldo: 499, historico: [{ pedido: "MJ-1042", pontos: 449, quando: dia(-12) }, { pedido: "MJ-0988", pontos: 300, quando: dia(-40) }], resgates: [{ pontos: 150, cupom: "PTS8F2A1C0D", quando: dia(-5), usado: false, nome: "Frete grátis", ate: dia(85).slice(0, 10) }, { pontos: 100, cupom: "PTS1B7C2E9A", quando: dia(-30), usado: true, nome: "R$ 10 de desconto" }] }, indicacao: { codigo: "INDPEDRO3A1", usos: 2, premios: [{ cupom: "AMIGO5C21", criado: dia(-3) }] } }),
  "/cliente/resgatar": () => ({ cupom: "PTSEXEMPLO1", premio: "Prêmio", ate: dia(90).slice(0, 10) }),
  "/premios": () => ({ premios: [
    { id: "d10", nome: "R$ 10 de desconto", descricao: "Em qualquer compra.", pontos: 100, tipo: "fix", valor: 10, minimo: 0, validade_dias: 90, icone: "cupom" },
    { id: "frete", nome: "Frete grátis", descricao: "Em qualquer compra, para todo o Brasil.", pontos: 150, tipo: "fr", valor: 0, minimo: 0, validade_dias: 90, icone: "frete" },
    { id: "d30", nome: "R$ 30 de desconto", descricao: "Em compras a partir de R$ 150. Bônus de 20%.", pontos: 250, tipo: "fix", valor: 30, minimo: 150, validade_dias: 90, icone: "cupom", destaque: true },
    { id: "p15", nome: "15% de desconto", descricao: "Em compras a partir de R$ 300.", pontos: 400, tipo: "pct", valor: 15, minimo: 300, validade_dias: 90, icone: "pct" },
    { id: "d80", nome: "R$ 80 de desconto", descricao: "Em compras a partir de R$ 300. Bônus de 33%.", pontos: 600, tipo: "fix", valor: 80, minimo: 300, validade_dias: 90, icone: "cupom" },
    { id: "camisa", nome: "Camisa grátis", descricao: "Uma camisa de até R$ 249,90 por nossa conta.", pontos: 2000, tipo: "fix", valor: 249.9, minimo: 0, validade_dias: 90, icone: "camisa", destaque: true } ] }),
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
