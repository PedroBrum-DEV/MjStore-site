import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useLoja } from "../store.js";
import Arte from "../components/Arte.jsx";
import { Esqueleto } from "../components/Card.jsx";
import Arara from "../components/Arara.jsx";
import Reveal from "../components/Reveal.jsx";
import Manto from "../components/Manto.jsx";
import Countdown from "../components/Countdown.jsx";
import Shirt from "../Shirt.jsx";
import { ano, pctOff, brl, reduzido } from "../ui.js";
import { toast, carregarCatalogo } from "../store.js";
import { WHATS_NUM } from "../config.js";

// Banners fixos que entram no carrossel antes das camisas (imagem em public/).
const BANNERS = [
  { id: "natal", img: "/banner-natal.webp", alt: "Natal é na MJStore. Garanta seu manto já!", link: "/camisas", pos: "30% 50%" },
  { id: "palmeiras", img: "/banner-palmeiras.webp", alt: "A camisa do tetra. Apenas aqui na MjStore.", link: "/camisas?k=palmeiras", pos: "50% 35%" },
  { id: "grupo", img: "/banner-grupo.webp", alt: "Grupo de cupons e novidades da MjStore no WhatsApp. Clique e faça parte.", href: `https://wa.me/${WHATS_NUM}?text=${encodeURIComponent("Quero entrar no grupo de cupons e novidades da MjStore!")}` },
];

function Hero({ lista: camisas }) {
  // O carrossel do topo mostra só os banners (as camisas ficam nas seções abaixo).
  const lista = BANNERS.map((b) => ({ ...b, banner: true }));
  const [i, setI] = useState(0), nav = useNavigate(), pausa = useRef(false);
  // O carrossel só começa a girar 6 s depois que a animação de abertura some (para o 1º slide ser visto).
  const livre = useRef(0);
  useEffect(() => {
    if (reduzido()) return;
    const t = setInterval(() => {
      const agora = Date.now();
      if (document.documentElement.classList.contains("intro-on") || !livre.current) { if (!document.documentElement.classList.contains("intro-on") && !livre.current) livre.current = agora; return; }
      if (agora - livre.current < 6000) return;
      if (!pausa.current && !document.hidden) { setI((x) => (x + 1) % lista.length); livre.current = agora; }
    }, 500);
    return () => clearInterval(t);
  }, [lista.length]);
  const p = lista[i]; if (!p) return null;
  const navs = <>
      <button className="hero__nav hero__nav--e" onClick={() => setI((x) => (x - 1 + lista.length) % lista.length)} aria-label="Slide anterior"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7" /></svg></button>
      <button className="hero__nav hero__nav--d" onClick={() => setI((x) => (x + 1) % lista.length)} aria-label="Próximo slide"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg></button>
      <div className="hero__dots" role="tablist">{lista.map((x, k) => <button key={x.id} role="tab" aria-selected={k === i} aria-label={`Slide ${k + 1}`} className={k === i ? "on" : ""} onClick={() => setI(k)}><i key={i} /></button>)}</div>
  </>;
  if (p.banner) return (
    <section className="hero hero--banner" onMouseEnter={() => (pausa.current = true)} onMouseLeave={() => (pausa.current = false)} aria-roledescription="carrossel">
      {/* Todos os banners ficam carregados, um sobre o outro: a troca é só um deslize (sem tela branca esperando a imagem). */}
      <div className="hero__slides">
        {lista.map((b, k) => {
          const pos = k === i ? "on" : k === (i - 1 + lista.length) % lista.length ? "antes" : "depois";
          const imgs = <><img className="hero__banner-fundo" src={b.img} alt="" aria-hidden="true" decoding="async" /><img className="hero__banner-img" src={b.img} alt={b.alt} decoding="async" fetchpriority={k === 0 ? "high" : "low"} /></>;
          const prop = { key: b.id, className: "hero__banner hero__slide hero__slide--" + pos, "aria-hidden": k !== i, tabIndex: k === i ? 0 : -1 };
          return b.href ? <a {...prop} href={b.href} target="_blank" rel="noopener noreferrer">{imgs}</a> : <Link {...prop} to={b.link}>{imgs}</Link>;
        })}
      </div>
      {navs}
    </section>
  );
  const a = ano(p.n), nome = a ? p.n.replace(String(a), "").trim() : p.n, off = pctOff(p);
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: .18, ease: "easeOut" } };
  return (
    <section className="hero" onMouseEnter={() => (pausa.current = true)} onMouseLeave={() => (pausa.current = false)} aria-roledescription="carrossel">
      <div className="hero__bg" style={{ "--glow": (p.c && p.c[0] && p.c[0].length === 7 ? p.c[0] : "#14553d") + "88" }} />
      <div className="wrap hero__in">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={p.id} {...fade}>
            <div className="hero__k">Camisa retrô</div>
            <h1 aria-label={p.n}>{nome.toUpperCase()}{a && <><br /><em>{a}</em></>}</h1>
            <p>{p.s}. <b style={{ color: "#fff" }}>{brl(p.p)}</b> ou {brl(p.p * .9)} no Pix.</p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button className="btn btn--gold" onClick={() => nav(`/produto/${p.id}`)}>Comprar agora</button>
              <button className="btn btn--light" onClick={() => nav("/camisas")}>Ver todas</button>
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="hero__art">
          {a && <div className="hero__year" aria-hidden="true">{a}</div>}
          <AnimatePresence mode="wait" initial={false}><motion.div key={p.id} {...fade} style={{ display: "grid", placeItems: "center", width: "100%" }}><Arte p={p} /></motion.div></AnimatePresence>
          {off > 0 && <div className="hero__badge"><div><b>{off}%</b>OFF</div></div>}
        </div>
      </div>
      {navs}
    </section>
  );
}

const Ico = { pix: <path d="M12 3l4 4-4 4-4-4 4-4Zm0 10l4 4-4 4-4-4 4-4ZM3 12l3-3m12 6 3-3" />, truck: <><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></>, swap: <path d="M4 8h14l-3-3m5 11H6l3 3" />, shield: <path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6l8-3Zm-3 9 2 2 4-4" /> };
const BEN = [["pix", "10% off no Pix", "Pague com QR Code ou copia e cola"], ["truck", "Envio para todo o Brasil", "Frete grátis acima de R$ 399"], ["swap", "Troca em 7 dias", "Sem burocracia, pelo WhatsApp"], ["shield", "Compra segura", "Pedido acompanhado pelo site"]];

export default function Home() {
  const S = useLoja(), nav = useNavigate();
  const by = (ids) => ids.map((id) => S.byId[id]).filter(Boolean);
  const promo = by(S.vit.promo), mais = by(S.vit.mais), tudo = S.produtos;
  const destaque = (promo.length ? promo : tudo).filter((p) => p.disponivel).slice(0, 4);
  const [email, setEmail] = useState("");
  const pronto = S.catStatus === "ok";
  // Ofertas: só aparecem quando há uma oferta ativa criada no painel (camisas e prazo escolhidos lá).
  const oferta = pronto && S.oferta && S.oferta.ativa ? (S.oferta.itens || []).map((x) => S.byId[x.produto]).filter((p) => p && p.disponivel !== false) : [];
  return (
    <>
      <Hero lista={[]} />
      <div className="ben"><div className="wrap ben__in">{BEN.map(([ic, t, s]) => <div key={t} className="ben__i"><svg viewBox="0 0 24 24">{Ico[ic]}</svg><div><b>{t}</b><span>{s}</span></div></div>)}</div></div>
      <Reveal><Manto /></Reveal>

      {oferta.length > 0 && <section className="sec"><div className="wrap">
        <Reveal className="sec__h sec__h--cd"><div><h2>Ofertas</h2></div><Countdown fim={S.oferta.fim} onFim={carregarCatalogo} /></Reveal>
        <Arara itens={oferta} />
      </div></section>}

      <section className="sec" style={{ paddingTop: 0 }}><div className="wrap">
        <Reveal className="sec__h"><h2>Mais vendidas</h2><Link to="/camisas">Ver todas</Link></Reveal>
        {pronto ? <Arara itens={(mais.length ? mais : tudo).slice(0, 8)} /> : <Esqueleto n={4} />}
      </div></section>

      <section className="sec so-desk" style={{ paddingTop: 0 }}><div className="wrap">
        <Reveal><div className="band">
          <div className="band__t"><div className="mono" style={{ color: "var(--gold)", marginBottom: 12 }}>Exclusiva</div><h2>Sua camisa com seu nome e número</h2><p>Escolha o modelo, coloque o nome e o número que você quiser. Feita para você.</p><button className="btn btn--gold" onClick={() => nav("/camisas?f=per")}>Personalizar</button></div>
          <div className="band__art"><div style={{ display: "grid", placeItems: "center", width: "100%" }}><Shirt t="hoops" c={["#17563E", "#F4ECDC", "#F5C400"]} num="10" /></div></div>
        </div></Reveal>
      </div></section>

      <section className="sec so-desk" style={{ paddingTop: 0 }}><div className="wrap">
        <Reveal><div className="news">
          <div><h2>Receba as novidades</h2><p style={{ color: "#bdbab0", marginTop: 10 }}>Receba lançamentos e ofertas antes de todo mundo.</p></div>
          <form onSubmit={(e) => { e.preventDefault(); if (/^\S+@\S+\.\S+$/.test(email)) { toast("Pronto! Você está na lista."); setEmail(""); } else toast("Informe um e-mail válido."); }}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Seu melhor e-mail" aria-label="E-mail" /><button className="btn btn--gold" type="submit">Quero</button></form>
        </div></Reveal>
      </div></section>
    </>
  );
}
