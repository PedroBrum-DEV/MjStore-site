import React from "react";
export const brl = (v) => "R$ " + Number(v || 0).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const soDigitos = (v) => String(v || "").replace(/\D/g, "");
// Lei de Postel: aceita o que a pessoa digitar (com ou sem pontos, +55, acento, maiúscula) e arruma por ela.
export const norm = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const telDigitos = (v) => { const d = soDigitos(v); return d.length > 11 && d.startsWith("55") ? d.slice(2) : d; };
export const cepValido = (v) => soDigitos(v).length === 8;
export const fmtCep = (v) => { const d = soDigitos(v).slice(0, 8); return d.length > 5 ? d.slice(0, 5) + "-" + d.slice(5) : d; };
export const fmtTel = (v) => { let d = telDigitos(v).slice(0, 11); if (d.length > 10) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`; if (d.length > 6) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`; if (d.length > 2) return `(${d.slice(0, 2)}) ${d.slice(2)}`; return d; };
const p2 = (n) => String(n).padStart(2, "0");
export const dataHora = (iso) => { if (!iso) return ""; const d = new Date(iso); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());
export const aleatorio = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
// Celular: telas até 700 px (mesmo corte do CSS mobile).
export const ehMobile = () => typeof matchMedia !== "undefined" && matchMedia("(max-width: 700px)").matches;
export function useMobile() {
  const [m, setM] = React.useState(ehMobile);
  React.useEffect(() => { if (typeof matchMedia === "undefined") return; const q = matchMedia("(max-width: 700px)"), f = () => setM(q.matches); q.addEventListener ? q.addEventListener("change", f) : q.addListener(f); return () => (q.removeEventListener ? q.removeEventListener("change", f) : q.removeListener(f)); }, []);
  return m;
}
export const reduzido = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const ano = (nome) => { const m = /(19|20)\d\d/.exec(nome || ""); return m ? Number(m[0]) : null; };
export const decada = (nome) => { const a = ano(nome); return a ? Math.floor(a / 10) * 10 : null; };
export const pctOff = (p) => (p.o && p.o > p.p ? Math.round((1 - p.p / p.o) * 100) : 0);
export const parcela = (v, n = 6) => brl(v / n);

// Nome exibido do produto: camisas ganham "Camisa" na frente; conjuntos já têm o tipo no nome.
export const nomeProduto = (p) => (p && p.f === "con" ? p.n : `Camisa ${p ? p.n : ""}`);
