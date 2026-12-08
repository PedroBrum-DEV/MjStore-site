// Região de cada time/seleção. Se a API trouxer atributos.r ("eur" ou "sul") no produto, vale o da API.
const SUL = "brasil argentina uruguai chile colombia paraguai peru equador corinthians flamengo santos palmeiras vasco sao-paulo saopaulo gremio internacional cruzeiro atletico-mg botafogo fluminense bahia sport coritiba boca river mirassol fortaleza ceara".split(" ");
const EUR = "italia alemanha holanda franca espanha portugal inglaterra belgica croacia russia suecia dinamarca barcelona real-madrid realmadrid inter milan juventus napoli roma manchester-united liverpool arsenal chelsea bayern psg ajax benfica porto".split(" ");
// Ordem: região salva no produto (r ou cg) > listas acima > clube fora da lista vai para "eur".
export const regiao = (p) => {
  const salvo = p.r || p.cg;
  if (salvo === "eur" || salvo === "sul") return salvo;
  if (SUL.includes(p.k)) return "sul";
  if (EUR.includes(p.k)) return "eur";
  return p.f === "clu" ? "eur" : "";
};
// Nome do time sem ano/temporada e sem o número do uniforme: "Real Betis I 26/27" -> "Real Betis".
export const nomeTime = (p) => p.tn || p.n.replace(/\s*((19|20)\d\d|\d\d\/\d\d).*$/, "").replace(/\s+(I{1,3}|IV|V)$/, "").trim() || p.n;
