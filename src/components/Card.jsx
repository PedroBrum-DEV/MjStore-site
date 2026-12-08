import { Link } from "react-router-dom";
import Arte from "./Arte.jsx";
import { useLoja, favoritar, toast } from "../store.js";
import { nomeProduto, brl, pctOff, ano } from "../ui.js";

const luz = (h) => { const m = /^#([0-9a-f]{6})$/i.exec(h || ""); if (!m) return 1; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const tint = (p) => { const c = p.c && p.c[0]; return luz(c) > .8 || !c ? "#e9e6dd" : `color-mix(in srgb, ${c} 20%, #fff)`; };
export default function Card({ p, i = 0 }) {
  const S = useLoja();
  const off = pctOff(p), pct = Number(S.loja.pix_desconto_pct) || 0, fav = S.favs.includes(p.id);
  const tag = !p.disponivel ? <span className="card__tag card__tag--out">Esgotado</span> : p.tag ? <span className="card__tag">{p.tag}</span> : off ? <span className="card__tag card__tag--off">-{off}%</span> : null;
  return (
    <div className="card">
      <Link to={`/produto/${p.id}`} aria-label={`${nomeProduto(p)}, ${brl(p.p)}`}>
        <div className="card__pic" style={{ "--tint": tint(p) }}>
          {tag}
          <Arte p={p} />
          {ano(p.n) && <span className="card__ano">{ano(p.n)}</span>}
        </div>
        <div className="card__n">{nomeProduto(p)}</div>
        <div className="card__s">{p.s}</div>
        <div className="card__p"><b>{brl(p.p)}</b>{p.o ? <s>{brl(p.o)}</s> : null}</div>
        {pct > 0 && S.loja.pix && <div className="card__pix">{brl(p.p * (1 - pct / 100))} no Pix</div>}
      </Link>
      <button className={"card__fav" + (fav ? " on" : "")} aria-label={fav ? "Remover dos favoritos" : "Favoritar"} onClick={() => { favoritar(p.id); toast(fav ? "Removida dos favoritos" : "Salva nos favoritos"); }}>
        <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.4 5c2 0 3.7 1.2 5.6 3.3C13.9 6.2 15.6 5 17.6 5 21 5 22.8 8.6 21.5 11.8 19.5 16.4 12 21 12 21Z" /></svg>
      </button>
    </div>
  );
}
export const Esqueleto = ({ n = 8 }) => <div className="grid">{Array.from({ length: n }, (_, i) => <div key={i} className="skel" />)}</div>;
