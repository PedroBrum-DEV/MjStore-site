// Busca inteligente: entende cores, regiões, tipo (seleção/clube), número do uniforme e nomes de times.
// Cada palavra digitada precisa casar com alguma característica da camisa ("flamengo preta", "seleção europeia", "camisa 2 azul").
import { norm } from "./ui.js";
import { regiao, nomeTime } from "./regioes.js";

const CORES = {
  azul: ["azul", "celeste", "marinho"], vermelha: ["vermelho", "vinho", "grena"], vermelho: ["vermelho", "vinho", "grena"],
  preta: ["preto"], preto: ["preto"], branca: ["branco"], branco: ["branco"], verde: ["verde"], amarela: ["amarelo"], amarelo: ["amarelo"],
  roxa: ["roxo", "lilas"], roxo: ["roxo", "lilas"], rosa: ["rosa"], laranja: ["laranja"], cinza: ["cinza"], vinho: ["vinho", "grena"], dourada: ["dourado"],
};
const IGNORAR = new Set(["camisa", "camisas", "de", "do", "da", "dos", "das", "e", "time", "uniforme", "a", "o", "modelo", "torcedor"]);
const SINON = {
  selecao: ["sel"], selecoes: ["sel"], clube: ["clu"], clubes: ["clu"], time: ["clu"],
  europa: ["eur"], europeia: ["eur"], europeias: ["eur"], europeu: ["eur"], europeus: ["eur"],
  sulamericana: ["sul"], sulamericano: ["sul"], americas: ["sul"], america: ["sul"], brasileiro: ["sul"], brasileira: ["sul"], brasileiros: ["sul"],
  titular: ["uni1"], principal: ["uni1"], reserva: ["uni2"], visitante: ["uni2"], terceira: ["uni3"],
  "1": ["uni1"], "2": ["uni2"], "3": ["uni3"], i: ["uni1"], ii: ["uni2"], iii: ["uni3"],
  copa: ["copa"], oversized: ["ovs"], personalizada: ["per"],
  retro: ["ret"], retros: ["ret"], antiga: ["ret"], antigas: ["ret"], classica: ["ret"], vintage: ["ret"],
  conjunto: ["con"], conjuntos: ["con"], agasalho: ["con"], agasalhos: ["con"], treino: ["con"], calca: ["con"], jaqueta: ["con"], blusa: ["con"],
};

// Nome da cor a partir do código (#rrggbb), para quando a camisa não tem o campo "cor" preenchido.
function nomeCor(h) {
  const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return "";
  const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d < 28) return l > 200 ? "branco" : l < 60 ? "preto" : "cinza";
  let hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hue = (hue * 60 + 360) % 360;
  if (hue < 15 || hue >= 340) return l < 90 ? "vinho" : "vermelho";
  if (hue < 40) return "laranja"; if (hue < 70) return "amarelo"; if (hue < 170) return "verde"; if (hue < 260) return "azul"; if (hue < 300) return "roxo"; return "rosa";
}

// Todas as "etiquetas" de uma camisa, já normalizadas.
function etiquetas(p) {
  const u = / (III|II|I)( |$)/.exec(p.n || ""), num = u ? { I: "uni1", II: "uni2", III: "uni3" }[u[1]] : "";
  const txt = norm([p.n, p.s, p.cor, (p.c || []).slice(0, 2).map(nomeCor).join(" "), p.pa, nomeTime(p), p.k && p.k.replace(/-/g, " ")].join(" "));
  const tags = new Set([p.f, p.tp, regiao(p), num, /copa/i.test(p.s || "") ? "copa" : ""].filter(Boolean));
  return { txt, tags };
}

function casaPalavra(w, e) {
  if (SINON[w] && SINON[w].some((t) => e.tags.has(t))) return true;
  if (CORES[w]) return CORES[w].some((c) => e.txt.includes(c));
  if (w.length <= 2 && /^\d+$/.test(w)) return false;
  return e.txt.includes(w);
}

export function casa(p, q) {
  const ws = norm(q).replace(/[^a-z0-9/ ]/g, " ").split(/\s+/).filter((w) => w && !IGNORAR.has(w));
  if (!ws.length) return true;
  const e = etiquetas(p);
  return ws.every((w) => casaPalavra(w, e));
}

// Pontua para ordenar: nome do time no começo vale mais.
export function buscar(lista, q, lim = 99) {
  const nq = norm(q);
  return lista.filter((p) => casa(p, q))
    .map((p) => ({ p, s: (norm(nomeTime(p)).startsWith(nq) ? 3 : 0) + (norm(p.n).includes(nq) ? 2 : 0) + (p.disponivel ? 1 : 0) }))
    .sort((a, b) => b.s - a.s).slice(0, lim).map((x) => x.p);
}

// Times que combinam com o texto (para sugerir a página do time).
export function timesQueCasam(produtos, q, lim = 3) {
  const nq = norm(q); if (nq.length < 2) return [];
  const vistos = new Map();
  produtos.forEach((p) => { const n = nomeTime(p); if (p.k && !vistos.has(p.k) && norm(n).includes(nq)) vistos.set(p.k, n); });
  return [...vistos.entries()].slice(0, lim).map(([k, n]) => ({ k, n }));
}
