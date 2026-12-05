// Região de cada time/seleção. Se a API trouxer atributos.r ("eur" ou "sul") no produto, vale o da API.
const SUL = "brasil argentina uruguai chile colombia paraguai peru equador corinthians flamengo santos palmeiras vasco sao-paulo saopaulo gremio internacional cruzeiro atletico-mg botafogo fluminense bahia sport coritiba boca river".split(" ");
const EUR = "italia alemanha holanda franca espanha portugal inglaterra belgica croacia russia suecia dinamarca barcelona real-madrid realmadrid inter milan juventus napoli roma manchester-united liverpool arsenal chelsea bayern psg ajax benfica porto".split(" ");
export const regiao = (p) => (p.r === "eur" || p.r === "sul" ? p.r : SUL.includes(p.k) ? "sul" : EUR.includes(p.k) ? "eur" : "");
export const nomeTime = (p) => p.n.replace(/\s*(19|20)\d\d.*$/, "").trim() || p.n;
