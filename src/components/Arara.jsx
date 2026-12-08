import { travarRolagem } from "../trava.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Giro from "./Giro.jsx";
import Provador from "./Provador.jsx";
import { temCostas } from "./Arte.jsx";
import Reveal from "./Reveal.jsx";
import { useLoja, add, toast, favoritar, esgotado } from "../store.js";
import { nomeProduto, brl, pctOff, ehMobile, useMobile } from "../ui.js";
import { voar } from "../fx.js";

export const Cabide = ({ gancho = false }) => gancho ? (
  // Gancho do cabide: passa por cima do trilho e desce pela frente, entrando na gola (a barra fica escondida dentro da camisa).
  <svg className="gancho" viewBox="0 0 24 40" aria-hidden="true" focusable="false">
    <path d="M12 40V22c0-4 6-4 6-10 0-6-4-9-7-9-4 0-6 3-6 6 0 3 1 6 2 7" fill="none" stroke="#7d7d7d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 40V22c0-4 6-4 6-10" fill="none" stroke="#a9a9a9" strokeWidth=".9" strokeLinecap="round" transform="translate(-.7 0)" />
  </svg>
) : (
  <svg className="cabide" viewBox="0 0 120 54" aria-hidden="true" focusable="false">
    <path d="M60 2c-5 0-8 3-8 7 0 3 2 4.5 4.5 5.5 2 .8 3.5 1.8 3.5 4V20" fill="none" stroke="#8a8a8a" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M60 20 6 46c-3 1.5-2 5 1.5 5h105c3.5 0 4.5-3.5 1.5-5L60 20Z" fill="none" stroke="#2a2a2a" strokeWidth="3.2" strokeLinejoin="round" />
  </svg>
);
const temFoto = (p) => !!(p.imagens && p.imagens.length);

export const Coracao = ({ id, className = "" }) => {
  const S = useLoja(), on = (S.favs || []).includes(id);
  return (
    <button className={"fav " + className + (on ? " on" : "")} aria-label={on ? "Tirar dos favoritos" : "Salvar nos favoritos"} aria-pressed={on} onClick={(e) => { e.preventDefault(); e.stopPropagation(); favoritar(id); toast(on ? "Removida dos favoritos" : "Salva nos favoritos"); }}>
      <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.4 5c2 0 3.7 1.2 5.6 3.3C13.9 6.2 15.6 5 17.6 5 21 5 22.8 8.6 21.5 11.8 19.5 16.4 12 21 12 21Z" /></svg>
    </button>
  );
};

function useColunas() {
  const calc = () => (typeof window === "undefined" ? 4 : window.innerWidth < 600 ? 2 : window.innerWidth < 1000 ? 3 : window.innerWidth < 1300 ? 4 : 5);
  const [n, setN] = useState(calc);
  useEffect(() => { const f = () => setN(calc()); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return n;
}

function Foco({ itens, i, setI, fechar }) {
  const S = useLoja(), nav = useNavigate(), p = itens[i], [z, setZ] = useState(""), [dica, setDica] = useState(""), [costas, setCostas] = useState(false), dir = useRef(1), ref = useRef(null);
  const ir = (d) => { dir.current = d; setZ(""); setDica(""); setCostas(false); setI((x) => (x + d + itens.length) % itens.length); };
  useEffect(() => {
    const prev = document.activeElement;
    const f = (e) => { if (e.key === "Escape") fechar(); else if (e.key === "ArrowRight") ir(1); else if (e.key === "ArrowLeft") ir(-1); };
    document.addEventListener("keydown", f); const soltar = travarRolagem();
    return () => { document.removeEventListener("keydown", f); soltar(); prev && prev.focus && prev.focus(); };
  }, [itens.length]);
  const off = pctOff(p), pct = Number(S.loja.pix_desconto_pct) || 0;
  const comprar = () => {
    if (!p.disponivel) return;
    if (!z) { setDica("Escolha um tamanho."); return; }
    add(p.id, z); voar(ref.current); toast("Adicionada à sacola"); setTimeout(() => { fechar(); nav("/carrinho"); }, 650);
  };
  const viz = (d) => itens[(i + d + itens.length) % itens.length];
  return (
    <motion.div className="foco" role="dialog" aria-modal="true" aria-label={nomeProduto(p)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .2 }}>
      <button className="foco__x" onClick={fechar}>Fechar ×</button>
      {itens.length > 1 && <>
        <button className="foco__seta foco__seta--e" onClick={() => ir(-1)} aria-label="Peça anterior"><svg viewBox="0 0 24 24"><path d="M19 12H5m6-6-6 6 6 6" /></svg></button>
        <button className="foco__seta foco__seta--d" onClick={() => ir(1)} aria-label="Próxima peça"><svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></button>
        <div className="foco__viz foco__viz--e" aria-hidden="true"><Giro p={viz(-1)} /></div>
        <div className="foco__viz foco__viz--d" aria-hidden="true"><Giro p={viz(1)} /></div>
      </>}
      <div className="foco__c">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={p.id} className="foco__peca" initial={{ opacity: 0, x: dir.current * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir.current * -40 }} transition={{ duration: .2, ease: [.23, 1, .32, 1] }}>
            <div className="foco__arte" ref={ref}><Giro p={p} costas={costas} /></div>
          </motion.div>
        </AnimatePresence>
        {temCostas(p) && <button className="foco__virar" onClick={() => setCostas((c) => !c)} aria-pressed={costas}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5" /></svg>{costas ? "Ver frente" : "Ver costas"}</button>}
        <div className="foco__info">
          <h3>{nomeProduto(p)} <Coracao id={p.id} className="fav--foco" /></h3>
          <p className="foco__p"><b>{brl(p.p)}</b>{p.o ? <s>{brl(p.o)}</s> : null}{off ? <span>-{off}%</span> : null}</p>
          {pct > 0 && S.loja.pix && <p className="foco__pix">{brl(p.p * (1 - pct / 100))} no Pix</p>}
          {p.disponivel ? <>
            <div className="foco__tam" role="group" aria-label="Tamanho">{p.z.map((x) => <button key={x} className="size" disabled={esgotado(p, x)} title={esgotado(p, x) ? "Tamanho esgotado" : undefined} aria-pressed={z === x} onClick={() => { setZ(x); setDica(""); }}>{x}</button>)}</div>
            <Provador tamanhos={p.z} escolhido={z} indisponivel={(t) => esgotado(p, t)} onEscolher={(t) => { setZ(t); setDica(""); }} />
            {dica && <p className="foco__dica" role="alert">{dica}</p>}
            <div className="foco__ac"><button className="btn" onClick={comprar}>Adicionar à sacola</button><Link className="btn btn--light" to={`/produto/${p.id}`} onClick={fechar}>Ver detalhes</Link></div>
          </> : <p className="foco__dica">Esgotado no momento.</p>}
          <small className="foco__n">{i + 1} de {itens.length}</small>
        </div>
      </div>
    </motion.div>
  );
}

function Peca({ p, k, abrir }) {
  const S = useLoja(), off = pctOff(p), pct = Number(S.loja.pix_desconto_pct) || 0;
  return (
    <div className="peca">
      <button className="peca__lk" onClick={abrir} aria-label={`Ver camisa ${p.n}, ${brl(p.p)}`}>
        <span className="peca__g" style={{ "--k": k }}>
          <Cabide gancho={temFoto(p)} />
          <span className={"peca__arte" + (temFoto(p) ? " peca__arte--foto" : "")}><Giro p={p} base={-28} /></span>
        </span>
        <span className="peca__n">{nomeProduto(p)}</span>
        <span className="peca__p"><b>{brl(p.p)}</b>{p.o ? <s>{brl(p.o)}</s> : null}</span>
        {pct > 0 && S.loja.pix && <span className="peca__pix">{brl(p.p * (1 - pct / 100))} no Pix</span>}
        {!p.disponivel ? <span className="peca__t">Esgotado</span> : off ? <span className="peca__t">-{off}%</span> : null}
      </button>
      <Coracao id={p.id} className="fav--peca" />
    </div>
  );
}

// Arara de roupas: camisas penduradas em cabides, levemente de lado e balançando. Clicar abre a camisa em destaque.
// Por padrão é uma arara só, que passa para o lado (setas, arrastar e automático). Com `grade`, quebra em várias barras.
export default function Arara({ itens: todos, grade: gradeP = false }) {
  // No celular a arara não passa para o lado: vira grade de 2 colunas (estável no iPhone), com até 6 camisas.
  const mob = useMobile(), grade = gradeP || mob, itens = mob && !gradeP ? todos.slice(0, 6) : todos;
  const cols = useColunas(), [aberto, setAberto] = useState(null), sc = useRef(null), pausa = useRef(false), [ext, setExt] = useState({ ini: true, fim: false });
  const linhas = useMemo(() => { const r = []; for (let k = 0; k < itens.length; k += cols) r.push(itens.slice(k, k + cols)); return r; }, [itens, cols]);
  const medir = () => { const e = sc.current; if (!e) return; setExt({ ini: e.scrollLeft < 4, fim: e.scrollLeft + e.clientWidth >= e.scrollWidth - 4 }); };
  const ir = (d) => { const e = sc.current; if (!e) return; if (d > 0 && ext.fim) e.scrollTo({ left: 0, behavior: "smooth" }); else e.scrollBy({ left: d * e.clientWidth * 0.92, behavior: "smooth" }); };
  useEffect(() => { medir(); }, [itens, cols]);
  useEffect(() => {
    if (grade || ehMobile() || itens.length <= cols || (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const t = setInterval(() => { if (!pausa.current && !document.hidden && aberto == null) ir(1); }, 5000);
    return () => clearInterval(t);
  }, [grade, itens.length, cols, aberto, ext.fim]);
  useEffect(() => { if (aberto != null && aberto >= itens.length) setAberto(null); }, [itens.length]);
  const foco = <AnimatePresence>{aberto != null && <Foco key="f" itens={itens} i={aberto} setI={setAberto} fechar={() => setAberto(null)} />}</AnimatePresence>;
  if (grade) return (
    <div className="arara">
      {linhas.map((ln, r) => (
        <div key={r} className="arara__l" style={{ "--n": cols }}>
          <div className="arara__barra" aria-hidden="true" />
          <ul>{ln.map((p, k) => <Reveal as="li" key={p.id} delay={k * 0.07}><Peca p={p} k={r * cols + k} abrir={() => setAberto(itens.indexOf(p))} /></Reveal>)}</ul>
        </div>
      ))}
      {foco}
    </div>
  );
  const mais = itens.length > cols;
  return (
    <div className="arara arara--c" style={{ "--n": cols }} onMouseEnter={() => (pausa.current = true)} onMouseLeave={() => (pausa.current = false)} onFocus={() => (pausa.current = true)} onBlur={() => (pausa.current = false)} role="region" aria-roledescription="carrossel" aria-label="Camisas">
      <div className="arara__sc" ref={sc} onScroll={medir}>
        <div className="arara__trilho" style={{ width: `${Math.max(100, 100 * itens.length / cols)}%`, "--t": itens.length }}>
          <div className="arara__barra" aria-hidden="true" />
          <ul>{itens.map((p, k) => <Reveal as="li" key={p.id} delay={Math.min(k, cols - 1) * 0.07}><Peca p={p} k={k} abrir={() => setAberto(k)} /></Reveal>)}</ul>
        </div>
      </div>
      {mais && <>
        <button className="arara__seta arara__seta--e" onClick={() => ir(-1)} disabled={ext.ini} aria-label="Ver camisas anteriores"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7" /></svg></button>
        <button className="arara__seta arara__seta--d" onClick={() => ir(1)} aria-label="Ver mais camisas"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg></button>
      </>}
      {foco}
    </div>
  );
}
