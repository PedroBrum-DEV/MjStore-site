// API SIMULADA: só é usada na PRÉVIA (build --mode previa). Em produção o site fala com a API real.
const p = (i, n, s, preco, antigo, t, c, f, k, tag = "", ov = false, qtd = 7) => ({ id: i, nome: n, subtitulo: s, preco, preco_antigo: antigo, selo: tag, tamanhos: ["P", "M", "G", "GG"], imagens: ["/camisas/"+["arsenal","bayern","dortmund","newcastle","mancity","lyon"][i%6]+"-frente.webp","/camisas/"+["arsenal","bayern","dortmund","newcastle","mancity","lyon"][i%6]+"-costas.webp"], qtd, disponivel: qtd > 0,
  atributos: { t, c, f, k, ov, g: "Edição torcedor", cor: "Original", e: "até 5 dias úteis" } });
const PROD = [
  p(1, "Brasil 1970", "Tri no México, camisa amarela canarinho", 189.9, 239.9, "plain", ["#F2C318", "#1B7A3C", "#1B7A3C"], "sel", "brasil", "Clássico"),
  p(2, "Argentina 1986", "Maradona campeão no México", 199.9, null, "stripes", ["#8EC5EE", "#FFFFFF", "#1C3C78"], "sel", "argentina", "Mais vendida"),
  p(3, "Itália 1982", "Rossi e o tri na Espanha", 179.9, 219.9, "plain", ["#1E5BB5", "#FFFFFF", "#FFFFFF"], "sel", "italia"),
  p(4, "Alemanha 1990", "Campeã em Roma", 189.9, null, "plain", ["#F4F4F4", "#111111", "#111111"], "sel", "alemanha", "Novo"),
  p(5, "Holanda 1988", "Laranja mecânica da Euro", 179.9, null, "plain", ["#F28C1B", "#1E3A8A", "#1E3A8A"], "sel", "holanda"),
  p(6, "Corinthians 1977", "Fim do jejum, 22 anos depois", 209.9, 259.9, "plain", ["#FFFFFF", "#111111", "#111111"], "clu", "corinthians", "Clássico"),
  p(7, "Flamengo 1981", "Zico e o Mundial de Tóquio", 219.9, null, "hoops", ["#D32F2F", "#111111", "#111111"], "clu", "flamengo", "Mais vendida"),
  p(8, "Santos 1962", "Bicampeão mundial, Pelé em campo", 199.9, null, "plain", ["#FFFFFF", "#111111", "#111111"], "clu", "santos"),
  p(9, "Palmeiras 1999", "Libertadores com Marcos", 199.9, 229.9, "stripes", ["#0B6B3A", "#FFFFFF", "#FFFFFF"], "clu", "palmeiras"),
  p(10, "Vasco 1998", "Libertadores de Juninho e Edmundo", 209.9, null, "sash", ["#111111", "#FFFFFF", "#FFFFFF"], "clu", "vasco", "Novo"),
  p(11, "Barcelona 1992", "Dream Team de Wembley", 219.9, null, "stripes", ["#A50044", "#004D98", "#EDBB00"], "clu", "barcelona", "", false, 3),
  p(12, "Brasil 1994", "Tetra nos EUA", 199.9, null, "plain", ["#F2C318", "#1B7A3C", "#1B7A3C"], "sel", "brasil", "", false, 0),
  p(13, "Brasil 2002 Oversized", "Penta no Japão, corte largo", 229.9, null, "plain", ["#F2C318", "#1B7A3C", "#1B7A3C"], "ovs", "brasil", "Novo", true),
  p(14, "Personalizada Seu Nome", "Escolha time, nome e número", 249.9, null, "hoops", ["#17563E", "#F4ECDC", "#111111"], "per", ""),
  p(15, "Inter 1989", "Scudetto dos recordes", 189.9, 229.9, "stripes", ["#0B3C8C", "#111111", "#F2C318"], "clu", "inter"),
  p(16, "França 1998", "A Copa em casa", 199.9, null, "plain", ["#1E3A8A", "#FFFFFF", "#D32F2F"], "sel", "franca", "Novo"),
  p(17, "São Paulo 1992", "Bicampeão da Libertadores", 209.9, null, "stripes", ["#D32F2F", "#111111", "#FFFFFF"], "clu", "sao-paulo"),
  p(18, "Fluminense 1984", "Campeão brasileiro", 199.9, null, "stripes", ["#0B6B3A", "#7A1F2B", "#FFFFFF"], "clu", "fluminense"),
  p(19, "Botafogo 1995", "Campeão brasileiro", 199.9, null, "stripes", ["#FFFFFF", "#111111", "#111111"], "clu", "botafogo", "Novo"),
  p(20, "Grêmio 1983", "Mundial de Tóquio", 219.9, null, "stripes", ["#7CC3EA", "#111111", "#FFFFFF"], "clu", "gremio"),
  p(21, "Internacional 1975", "Bicampeão brasileiro", 209.9, null, "plain", ["#C4262E", "#C4262E", "#FFFFFF"], "clu", "internacional"),
];
const repartir = (q, z) => { const b = Math.floor(q / z.length), r = q % z.length; return Object.fromEntries(z.map((t, i) => [t, b + (i === 0 ? r : 0)])); };
PROD.forEach((x) => { x.estoque_tam = repartir(x.qtd || 0, x.tamanhos); });
const TIMES = [["corinthians", "Corinthians"], ["palmeiras", "Palmeiras"], ["santos", "Santos"], ["sao-paulo", "São Paulo"], ["flamengo", "Flamengo"], ["fluminense", "Fluminense"], ["botafogo", "Botafogo"], ["vasco", "Vasco da Gama"], ["gremio", "Grêmio"], ["internacional", "Internacional"], ["barcelona", "Barcelona"], ["inter", "Inter de Milão"]].map(([id, nome]) => ({ id, nome, atributos: {} }));
const VIT = { promo: [1, 3, 6, 9, 15], mais: [2, 7, 1, 10, 13, 16], br: TIMES.map((x) => x.id) };
const LOJA = { frete_gratis_minimo: 399, pix_desconto_pct: 10, pix: true };
let PEDIDOS = {};
try { PEDIDOS = JSON.parse(sessionStorage.getItem("mj-previa-pedidos") || "{}"); } catch (e) { PEDIDOS = {}; }
const gravar = () => { try { sessionStorage.setItem("mj-previa-pedidos", JSON.stringify(PEDIDOS)); } catch (e) {} };
const r2 = (x) => Math.round(x * 100 + 1e-6) / 100;
const resp = (status, obj) => ({ status, ok: status < 400, text: async () => JSON.stringify(obj) });
const erro = (status, mensagem) => resp(status, { erro: { codigo: "invalido", mensagem }, id: "PREVIA" });
const espera = (ms = 250) => new Promise((ok) => setTimeout(ok, ms));
const MODELOS = [
  { modelo: "cinco", nome: "5% de desconto", descricao: "Em qualquer compra.", tipo: "pct", valor: 5, minimo: 0 },
  { modelo: "dez", nome: "R$ 10 de desconto", descricao: "Em compras a partir de R$ 150.", tipo: "fix", valor: 10, minimo: 150 },
  { modelo: "dezpct", nome: "10% de desconto", descricao: "Em compras a partir de R$ 250.", tipo: "pct", valor: 10, minimo: 250 },
  { modelo: "frete", nome: "Frete grátis", descricao: "Em compras a partir de R$ 199.", tipo: "fr", valor: 0, minimo: 199 }];
const RESG = {};
function calc(b, servico = "pac") {
  let sub = 0;
  for (const it of b.itens || []) { const pr = PROD.find((x) => x.id === it.produto); if (!pr) throw new Error("Produto inexistente."); if (!pr.disponivel) throw new Error("Produto esgotado."); sub += pr.preco * (it.qtd || 1); }
  const dpix = r2(sub * 0.1), dcup = (b.cupom || "") === "BEMVINDO5" ? r2(sub * 0.05) : 0;
  const frete = sub >= 399 ? 0 : servico === "sedex" ? 29.9 : 19.9;
  return { subtotal: r2(sub), desconto_pix: dpix, desconto_cupom: dcup, frete, total: r2(sub - dpix - dcup + frete), entrega: { nome: servico === "sedex" ? "SEDEX" : "PAC", prazo: servico === "sedex" ? "2 a 4 dias úteis" : "5 a 9 dias úteis" } };
}
import { criarAdmin } from "./mockAdmin.js";
const ADM = criarAdmin(PROD);
export async function mockFetch(m, c, b, h) {
  await espera(); const u = c.split("?")[0];
  const ra = await ADM(m, u, c, b, h); if (ra) return ra;
  if (m === "GET") {
    if (u === "/api/loja") return resp(200, LOJA);
    if (u === "/api/produtos") return resp(200, PROD);
    if (u === "/api/vitrines") return resp(200, VIT);
    if (u === "/api/times") return resp(200, TIMES);
    let x = /^\/api\/cep\/(\d{8})$/.exec(u); if (x) return resp(200, { rua: "Avenida Paulista", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" });
    x = /^\/api\/pedidos\/([^/]+)\/rastreio$/.exec(u); if (x) return resp(200, { rastreio: { eventos: [{ quando: new Date().toISOString(), descricao: "Objeto postado", local: "São Paulo/SP" }] } });
    x = /^\/api\/pedidos\/([^/]+)$/.exec(u);
    if (x) { const pd = PEDIDOS[x[1]]; if (!pd || pd.token !== h["X-Pedido-Token"]) return erro(404, "Pedido não encontrado."); return resp(200, pd); }
    if (u === "/api/conta") return h.Authorization ? resp(200, { nome: "Cliente Teste", email: "teste@exemplo.com", telefone: "11999999999", enderecos: [] }) : erro(401, "Entre na sua conta.");
    if (u === "/api/conta/pedidos") return resp(200, []);
    if (u === "/api/conta/cupons") return h.Authorization ? resp(200, MODELOS.map((x) => ({ ...x, ...(RESG[x.modelo] || {}) }))) : erro(401, "Entre na sua conta.");
    return erro(404, "Não encontrado.");
  }
  if (m === "POST") {
    if (u === "/api/frete") { try { const s = calc(b); const g = s.subtotal >= 399; return resp(200, { opcoes: [{ id: "pac", nome: "PAC", prazo: "5 a 9 dias úteis", preco: g ? 0 : 19.9 }, { id: "sedex", nome: "SEDEX", prazo: "2 a 4 dias úteis", preco: 29.9 }] }); } catch (e) { return erro(400, e.message); } }
    if (u === "/api/pedidos/simular") { try { return resp(200, calc(b, b.servico)); } catch (e) { return erro(400, e.message); } }
    if (u === "/api/conta/cupons/resgatar") {
      const x = MODELOS.find((z) => z.modelo === b.modelo); if (!x) return erro(400, "Cupom não encontrado."); if (RESG[x.modelo]) return erro(400, "Você já resgatou este cupom.");
      await espera(450); const d = new Date(); d.setDate(d.getDate() + 7); const al = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", code = "MJ" + Array.from({ length: 6 }, () => al[Math.floor(Math.random() * al.length)]).join("");
      RESG[x.modelo] = { code, ate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, usado: false, expirado: false }; return resp(200, { ok: true, code, ate: RESG[x.modelo].ate, modelo: x.modelo });
    }
    { const rs = Object.entries(RESG).find(([, v]) => u === "/api/cupons/validar" && v.code === b.codigo); if (rs) { const x = MODELOS.find((z) => z.modelo === rs[0]); return resp(200, { cupom: { code: rs[1].code, nome: x.nome, tipo: x.tipo, valor: x.valor } }); } }
    if (u === "/api/cupons/validar") return b.codigo === "BEMVINDO5" ? resp(200, { cupom: { code: "BEMVINDO5", t: "pct", v: 5 } }) : erro(400, "Cupom inválido ou vencido.");
    if (u === "/api/pedidos") {
      let c; try { c = calc(b, (b.frete || {}).servico); } catch (e) { return erro(400, e.message); }
      const id = "MJ" + Math.random().toString(36).slice(2, 10).toUpperCase(), token = Math.random().toString(36).slice(2) + Date.now().toString(36), now = Date.now();
      PEDIDOS[id] = { id, token, status: "aguardando", criado: new Date(now).toISOString(), expira_em: new Date(now + 48 * 3600e3).toISOString(), total: c.total, calculo: c, frete: c.entrega, cliente: b.cliente, endereco: b.endereco, pix_informado: false, rastreio: "",
        historico: [{ status: "aguardando", quando: new Date(now).toISOString() }], cupom: b.cupom || "",
        itens: b.itens.map((it) => { const pr = PROD.find((z) => z.id === it.produto); return { qtd: it.qtd, nome: pr.nome, tamanho: it.tamanho, preco_unit: pr.preco }; }),
        pagamento_info: { tipo: "pix_manual", copia_e_cola: "00020126580014br.gov.bcb.pix0136123e4567-e89b-12d3-a456-4266141740005204000053039865405" + c.total.toFixed(2) + "5802BR5907MJSTORE6009SAO PAULO62070503***6304ABCD" } };
      gravar(); return resp(201, PEDIDOS[id]);
    }
    let x = /^\/api\/pedidos\/([^/]+)\/comprovante$/.exec(u); if (x && PEDIDOS[x[1]]) { PEDIDOS[x[1]].pix_informado = true; gravar(); return resp(200, { ok: true }); }
    if (u === "/api/consentimentos" || u === "/api/eventos") return resp(200, { ok: true });
    if (u.startsWith("/api/auth/renovar")) return erro(401, "Sessão expirada.");
    if (u === "/api/conta/entrar") return b.senha === "senhaCerta123" ? resp(200, { acesso: "tok", cliente: { email: b.email } }) : erro(401, "E-mail ou senha incorretos. (Na prévia, use a senha senhaCerta123)");
    if (u === "/api/conta/registrar") return resp(200, { acesso: "tok", cliente: { email: b.email } });
    if (u === "/api/conta/esqueci-senha") return resp(200, { mensagem: "Se o e-mail existir, enviamos o código." });
    if (u.startsWith("/api/auth/sair") || u === "/api/conta/enderecos") return resp(200, { ok: true });
  }
  return resp(200, { ok: true });
}
