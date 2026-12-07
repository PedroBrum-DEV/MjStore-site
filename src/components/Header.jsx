import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useLoja, qtdItens, abrirSacola } from "../store.js";
import { brl, norm } from "../ui.js";
import Shirt from "../Shirt.jsx";
import Arte from "./Arte.jsx";
import { buscar, timesQueCasam } from "../busca.js";

const PROMOS = [<>10% de desconto <b>no Pix</b></>, <>Frete grátis acima de <b>R$ 399</b></>, <>Troca em até <b>7 dias</b></>, <>Camisas retrô de <b>seleções e clubes</b></>];
export function Promo() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % PROMOS.length), 3600); return () => clearInterval(t); }, []);
  return <div className="promo"><AnimatePresence mode="wait"><motion.div key={i} className="promo__in" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .25 }}><span>{PROMOS[i]}</span></motion.div></AnimatePresence></div>;
}

const NAV = [["/camisas", "Todas"], ["/camisas?f=sel", "Seleções"], ["/camisas?f=clu", "Clubes"], ["/camisas?f=ovs", "Oversized"], ["/camisas?f=per", "Personalizada"], ["/camisas?o=menor", "Ofertas", "hot"], ["/rastreio", "Rastrear pedido"]];
const Lupa = () => <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;

export default function Header() {
  const S = useLoja(), nav = useNavigate(), loc = useLocation();
  const [sc, setSc] = useState(false), [q, setQ] = useState(""), [foco, setFoco] = useState(false), [busca, setBusca] = useState(false), [menu, setMenu] = useState(false), [sel, setSel] = useState(-1), [saindo, setSaindo] = useState(false);
  // Menu do celular: ao fechar, os itens saem antes de o menu sumir.
  const alternarMenu = () => { if (!menu) { setSaindo(false); setMenu(true); return; } if (saindo) return; setSaindo(true); setTimeout(() => { setMenu(false); setSaindo(false); }, 200); };
  const ref = useRef(null), [conta, setConta] = useState(false), refConta = useRef(null);
  useEffect(() => { if (!conta) return; const f = (e) => { if (refConta.current && !refConta.current.contains(e.target)) setConta(false); }, k = (e) => e.key === "Escape" && setConta(false); document.addEventListener("pointerdown", f); document.addEventListener("keydown", k); return () => { document.removeEventListener("pointerdown", f); document.removeEventListener("keydown", k); }; }, [conta]);
  // liga a sombra depois de 60 px e só desliga abaixo de 20 px (evita ficar alternando e a tela "tremer")
  useEffect(() => { const f = () => setSc((v) => (v ? window.scrollY > 20 : window.scrollY > 60)); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => { setConta(false); setMenu(false); setBusca(false); setFoco(false); }, [loc.pathname, loc.search]);
  useEffect(() => { const f = (e) => { if (ref.current && !ref.current.contains(e.target)) setFoco(false); }; document.addEventListener("pointerdown", f); return () => document.removeEventListener("pointerdown", f); }, []);
  const sug = q.trim().length >= 2 ? buscar(S.produtos, q, 5) : [], sugT = q.trim().length >= 2 ? timesQueCasam(S.produtos, q, 2) : [];
  const enviar = (e) => { e.preventDefault(); if (sel >= 0 && sug[sel]) nav(`/produto/${sug[sel].id}`); else if (q.trim()) nav(`/camisas?q=${encodeURIComponent(q.trim())}`); setFoco(false); };
  const tecla = (e) => { if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(sug.length - 1, s + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(-1, s - 1)); } else if (e.key === "Escape") setFoco(false); };
  // Lei de Jakob: "/" abre a busca, como nos sites que a pessoa já conhece
  useEffect(() => { const f = (e) => { const t = e.target, digitando = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable); if (e.key === "/" && !digitando && !e.metaKey && !e.ctrlKey) { e.preventDefault(); setBusca(true); setTimeout(() => ref.current && ref.current.querySelector("input") && ref.current.querySelector("input").focus(), 30); } }; document.addEventListener("keydown", f); return () => document.removeEventListener("keydown", f); }, []);
  const n = qtdItens(), cur = loc.pathname + loc.search;
  return (
    <header className={"hd" + (sc ? " sc" : "")}>
      <div className="wrap">
        <div className="hd__top">
          <button className="ibtn burger" onClick={alternarMenu} aria-label={menu ? "Fechar menu" : "Abrir menu"} aria-expanded={menu}><svg viewBox="0 0 24 24" className={"burger__i" + (menu && !saindo ? " x" : "")}><path className="l1" d="M4 7h16" /><path className="l2" d="M4 12h16" /><path className="l3" d="M4 17h16" /></svg></button>
          <Link to="/" className="logo" aria-label="MjStore, início"><i>MJ</i>STORE</Link>
          <form className={"hd__search" + (busca ? " open" : "")} ref={ref} onSubmit={enviar} role="search">
            <input value={q} onChange={(e) => { setQ(e.target.value); setSel(-1); setFoco(true); }} onFocus={() => setFoco(true)} onKeyDown={tecla} placeholder="Busque por time, seleção ou ano" aria-label="Buscar camisas" autoComplete="off" />
            <button type="submit" aria-label="Buscar"><Lupa /></button>
            <AnimatePresence>{foco && (sug.length > 0 || sugT.length > 0) && (
              <motion.div className="sug" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="listbox">
                {sugT.map((t) => <Link key={"t" + t.k} to={`/time/${t.k}`} className="sug__time"><span className="sug__esc"><img src={`/escudos/${t.k}.webp`} alt="" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /></span>Ver tudo de {t.n}<small>Página do time</small></Link>)}
                {sug.map((p, i) => <Link key={p.id} to={`/produto/${p.id}`} aria-selected={i === sel}><Arte p={p} />{p.n}<small>{brl(p.p)}</small></Link>)}
              </motion.div>)}</AnimatePresence>
          </form>
          <div className="hd__ac">
            <button className="ibtn burger" onClick={() => setBusca((b) => !b)} aria-label="Buscar"><Lupa /></button>
            <div className="usr" ref={refConta}>
              <button className="ibtn" onClick={() => setConta((x) => !x)} aria-label="Minha conta" aria-haspopup="menu" aria-expanded={conta}><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4.5 5-6 8-6s6.5 1.5 8 6" /></svg></button>
              {conta && <div className="usr__m" role="menu">
                <Link role="menuitem" to="/conta" className="usr__i"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4.5 5-6 8-6s6.5 1.5 8 6" /></svg>Perfil</Link>
                <Link role="menuitem" to="/favoritos" className="usr__i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.500-4.600-9.500-9.200C1.200 8.600 3 5 6.400 5c2 0 3.700 1.200 5.600 3.300C13.900 6.200 15.600 5 17.600 5 21 5 22.800 8.600 21.500 11.800 19.500 16.400 12 21 12 21Z" /></svg>Favoritos{(S.favs || []).length > 0 && <em>{S.favs.length}</em>}</Link>
                {S.sessao.tipo === "cliente" && <Link role="menuitem" to="/cupons" className="usr__i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v3Z" /><path d="M14 5v2m0 3v2m0 3v2" /></svg>Cupons</Link>}
              </div>}
            </div>
            <Link id="bag-btn" to="/carrinho" className="ibtn" aria-label={`Sacola, ${n} ${n === 1 ? "item" : "itens"}`}>
              <svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
              <AnimatePresence>{n > 0 && <motion.span key={n} className="n" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .15 }}>{n}</motion.span>}</AnimatePresence>
            </Link>
          </div>
        </div>
        <nav className={"nav" + (menu ? " menu-on" : "") + (saindo ? " menu-sai" : "")} aria-label="Categorias">
          {NAV.map(([to, l, cls]) => { const on = cur === to || (to === "/camisas" && cur === "/camisas"); return (
            <Link key={to} to={to} className={(cls || "") + (on ? " on" : "")}>{l}{on && <motion.span layoutId="nav-ul" className="ul" transition={{ duration: .2, ease: "easeOut" }} />}</Link>); })}
          <Link to="/quiz" className="so-mob">Qual camisa combina comigo?</Link>
          <Link to="/comparar" className="so-mob">Comparar camisas</Link>
          <Link to="/torcida" className="so-mob">Torcida MjStore</Link>
          <Link to="/conta" className="so-mob">Minha conta</Link>
          <Link to="/favoritos" className="so-mob">Favoritos</Link>
        </nav>
      </div>
    </header>
  );
}
