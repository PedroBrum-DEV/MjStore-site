import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useLoja } from "../store.js";
import { DOCS_LISTA, getDoc } from "../legal.js";

export function Legal() {
  const S = useLoja(), { doc } = useParams(), d = getDoc(doc, { freteGratis: S.loja.frete_gratis_minimo });
  useEffect(() => { document.title = `${d.titulo} · MjStore`; }, [doc]);
  return (
    <div className="wrap page"><div className="narrow" style={{ margin: 0 }}>
      <div className="page__h"><h1>{d.titulo}</h1><p>{d.sub || ""}</p></div>
      <div className="tabs">{DOCS_LISTA.map(([k, t]) => <Link key={k} className="chip" to={`/legal/${k}`} aria-current={k === doc}>{t}</Link>)}</div>
      <div className="doc">{(d.secoes || []).map((s, i) => <section key={i}><h2>{s.h}</h2>{(s.t || []).map((t, j) => <p key={j}>{t}</p>)}</section>)}</div>
    </div></div>
  );
}
export const NaoEncontrada = () => (
  <div className="wrap page" style={{ textAlign: "center", padding: "80px 0" }}>
    <motion.h1 className="disp" style={{ fontSize: "clamp(120px,24vw,260px)", color: "var(--gold)", WebkitTextStroke: "3px var(--ink)" }} initial={{ y: -300, rotate: -20 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", bounce: .55 }}>404</motion.h1>
    <h2 className="disp" style={{ fontSize: 44 }}>Impedimento!</h2><p style={{ color: "var(--ink3)", margin: "10px 0 22px" }}>Esta página não existe ou mudou de lugar.</p><Link className="btn btn--gold" to="/camisas">Ver camisas</Link>
  </div>
);
