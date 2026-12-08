import Shirt from "../Shirt.jsx";
import { urlMidia } from "../api.js";
import { nomeTime } from "../regioes.js";
const nomeTimeCurto = (p) => nomeTime(p);
// Foto do produto, ou o desenho da camisa se ainda não houver foto.
export const temCostas = (p) => !(p.imagens && p.imagens.length === 1);
export default function Arte({ p, i = 0, num, costas, className = "" }) {
  const im = p.imagens && p.imagens[costas && p.imagens.length > 1 ? p.imagens.length - 1 : i];
  if (im) return <img className={"foto " + className} width="600" height="720" src={urlMidia(im.url || im)} alt={p.f === "con" ? p.n : `Camisa ${p.n}`} loading="lazy" decoding="async" />;
  return <Shirt t={p.t} c={p.c} ov={p.ov} num={num} costas={costas} nome={nomeTimeCurto(p)} className={className} />;
}
