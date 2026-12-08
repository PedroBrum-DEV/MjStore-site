// Níveis do programa de pontos (pelo total de pontos já ganhos; só visual, não muda o valor dos prêmios).
export const NIVEIS = [
  { id: "torcedor", nome: "Torcedor", min: 0 },
  { id: "titular", nome: "Titular", min: 500 },
  { id: "craque", nome: "Craque", min: 1500 },
  { id: "lenda", nome: "Lenda", min: 3000 },
];
export function nivelDe(ganhos = 0) {
  let i = 0; NIVEIS.forEach((n, k) => { if (ganhos >= n.min) i = k; });
  const atual = NIVEIS[i], prox = NIVEIS[i + 1] || null;
  const pct = prox ? Math.min(100, ((ganhos - atual.min) / (prox.min - atual.min)) * 100) : 100;
  return { atual, prox, pct, falta: prox ? prox.min - ganhos : 0, i };
}
