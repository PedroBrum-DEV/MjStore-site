import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLoja } from "../store.js";
import { reduzido, ehMobile } from "../ui.js";
import Arte from "./Arte.jsx";

// "Hora de vestir a camisa": escudos dos grandes times (imagens em public/escudos/<id>.webp); carrossel do Brasil (4 de SP, 4 do RJ, Grêmio e Internacional), rolagem nativa com encaixe.
const GRANDES = ["corinthians", "palmeiras", "santos", "sao-paulo", "flamengo", "fluminense", "botafogo", "vasco", "gremio", "internacional"];
const claro = (h) => { const m = /^#([0-9a-f]{6})$/i.exec(h || ""); if (!m) return true; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > .78; };
function useN() {
  const calc = () => (typeof window === "undefined" ? 5 : window.innerWidth >= 1300 ? 6 : window.innerWidth >= 1000 ? 5 : window.innerWidth >= 700 ? 4 : 3);
  const [n, setN] = useState(calc);
  useEffect(() => { const f = () => setN(calc()); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return n;
}
export default function Manto() {
  const S = useLoja(), ref = useRef(null), n = useN(), [pg, setPg] = useState(0), parado = useRef(false);
  const itens = GRANDES.map((id) => { const t = S.times.find((x) => x.id === id); return { t, p: S.produtos.find((p) => p.k === id) }; }).filter((x) => x.t && x.p);
  const paginas = Math.max(1, Math.ceil(itens.length / n));
  const passo = () => { const e = ref.current; return e ? e.clientWidth + parseFloat(getComputedStyle(e.firstElementChild || e).columnGap || 0) || e.clientWidth : 1; };
  const medir = () => { const e = ref.current; if (!e) return; const fim = e.scrollLeft + e.clientWidth >= e.scrollWidth - 2; setPg(fim ? paginas - 1 : Math.min(paginas - 1, Math.round(e.scrollLeft / passo()))); };
  const ir = (k) => { const e = ref.current; if (!e) return; const alvo = (k + paginas) % paginas; e.scrollTo({ left: Math.min(alvo * passo(), e.scrollWidth - e.clientWidth), behavior: "smooth" }); };
  useEffect(() => { medir(); }, [itens.length, n]);
  // passa sozinho a cada 4,5 s; pausa com mouse/foco em cima e com a aba em segundo plano
  useEffect(() => { if (reduzido() || ehMobile() || paginas < 2) return; const t = setInterval(() => { if (!parado.current && !document.hidden) ir(pgRef.current + 1); }, 4500); return () => clearInterval(t); }, [itens.length, n, paginas]);
  const pgRef = useRef(0); pgRef.current = pg;
  if (!itens.length) return null;
  return (
    <section className="sec" aria-label="Hora de vestir a camisa"><div className="wrap">
      <h2 className="sec__t">Hora de vestir a camisa</h2>
      <div className="manto" style={{ "--n": n }} onMouseEnter={() => (parado.current = true)} onMouseLeave={() => (parado.current = false)} onFocus={() => (parado.current = true)} onBlur={() => (parado.current = false)}>
        {paginas > 1 && <button className="manto__b manto__b--e" onClick={() => ir(pg - 1)} aria-label="Times anteriores"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7" /></svg></button>}
        <div className="manto__l" ref={ref} onScroll={medir} tabIndex={0} aria-label="Times">
          <div className="manto__t" style={{ "--c": itens.length }}>
            {itens.map(({ t, p }) => (
              <Link key={t.id} to={`/camisas?k=${t.id}`} className="manto__i">
                <span className="manto__c manto__c--esc"><img src={`/escudos/${t.id}.webp`} alt="" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.style.display = "none"; }} /></span>
                <span className="manto__n">{t.n}</span>
              </Link>))}
          </div>
        </div>
        {paginas > 1 && <button className="manto__b manto__b--d" onClick={() => ir(pg + 1)} aria-label="Próximos times"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg></button>}
      </div>
      {paginas > 1 && <div className="manto__d" role="group" aria-label="Páginas de times">{Array.from({ length: paginas }, (_, k) => <button key={k} className={k === pg ? "on" : ""} onClick={() => ir(k)} aria-label={`Página ${k + 1} de ${paginas}`} aria-current={k === pg} />)}</div>}
    </div></section>
  );
}
