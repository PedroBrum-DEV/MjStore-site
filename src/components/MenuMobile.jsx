// Menu do celular: painel lateral com conta, busca, categorias com foto, times e atalhos.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useLoja } from "../store.js";
import { WHATS_NUM } from "../config.js";
import Arte from "./Arte.jsx";

const CATS = [["sel", "Seleções"], ["clu", "Clubes"], ["con", "Conjuntos"], ["ovs", "Oversized"], ["per", "Personalizadas"]];
const TIMES = ["flamengo", "corinthians", "palmeiras", "sao-paulo", "santos", "vasco", "fluminense", "botafogo", "gremio", "internacional"];
const I = {
  quiz: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
  cmp: "M16 3h5v5M21 3l-7 7M8 21H3v-5M3 21l7-7",
  torc: "M3 7h4l2-3h6l2 3h4v13H3V7Zm9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  fav: "M12 20s-7-4.4-9-8.8C1.700 8.100 3.500 5 6.700 5c1.900 0 3.500 1.100 5.300 3.100C13.800 6.100 15.400 5 17.300 5c3.200 0 5 3.100 3.700 6.200C19 15.600 12 20 12 20Z",
  ped: "M5 8h14l-1 12H6L5 8ZM9 8V6a3 3 0 0 1 6 0v2",
  rast: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  cup: "M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 1 0-6V6H3v3Zm11-4v14",
  qual: "M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6l7-3Zm-3 9 2 2 4-4",
};
const Ic = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const Seta = () => <svg className="mm__seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>;

export default function MenuMobile({ aberto, fechar }) {
  const S = useLoja(), nav = useNavigate(), [q, setQ] = useState(""), painel = useRef(null);
  useEffect(() => {
    if (!aberto) return;
    const f = (e) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", f);
    document.body.classList.add("mm-on");
    setTimeout(() => painel.current && painel.current.focus(), 60);
    return () => { document.removeEventListener("keydown", f); document.body.classList.remove("mm-on"); };
  }, [aberto]);
  const cliente = S.sessao.tipo === "cliente", c = S.conta || {}, nome = (c.nome || "").trim().split(" ")[0];
  const cats = CATS.map(([f, n]) => { const l = S.produtos.filter((p) => p.f === f); return { f, n, qtd: l.length, p: l.find((p) => p.disponivel !== false) || l[0] }; }).filter((x) => x.qtd);
  const times = TIMES.map((id) => ({ id, t: S.times.find((x) => x.id === id) })).filter((x) => x.t && S.produtos.some((p) => p.k === x.id));
  const buscar = (e) => { e.preventDefault(); if (!q.trim()) return; nav(`/camisas?q=${encodeURIComponent(q.trim())}`); setQ(""); fechar(); };
  const nFav = (S.favs || []).length;
  const atalhos = [
    ["/favoritos", "Favoritos", I.fav, nFav || null],
    ["/pedidos", "Meus pedidos", I.ped],
    ["/rastreio", "Rastrear pedido", I.rast],
    cliente && ["/cupons", "Meus cupons", I.cup],
    ["/pontos", "Resgatar pontos", "M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21l1.4-7L2 9.3l7-.8z"],
    ["/quiz", "Qual camisa combina comigo?", I.quiz],
    ["/comparar", "Comparar camisas", I.cmp],
    ["/torcida", "Torcida MjStore", I.torc],
    ["/qualidade", "Nossa qualidade", I.qual],
  ].filter(Boolean);
  const item = { hidden: { opacity: 0, y: 10 }, show: (i) => ({ opacity: 1, y: 0, transition: { delay: 0.06 + i * 0.035, duration: 0.35, ease: [0.22, 1, 0.36, 1] } }) };
  return createPortal(
    <AnimatePresence>
      {aberto && <>
        <motion.div key="mm-s" className="mm__scrim" onClick={fechar} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .25 }} />
        <motion.aside key="mm" ref={painel} tabIndex={-1} className="mm" role="dialog" aria-modal="true" aria-label="Menu"
          initial={{ x: "-100%" }} animate={{ x: 0, transition: { duration: .38, ease: [0.22, 1, 0.36, 1] } }} exit={{ x: "-100%", transition: { duration: .24, ease: [0.4, 0, 1, 1] } }}>
          <div className="mm__h">
            <Link to="/" className="logo" onClick={fechar} aria-label="MjStore, início"><i>MJ</i>STORE</Link>
            <button className="mm__x" onClick={fechar} aria-label="Fechar menu"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
          </div>
          <div className="mm__b">
            <motion.div custom={0} variants={item} initial="hidden" animate="show">
              <Link to="/conta" className="mm__conta" onClick={fechar}>
                <span className="mm__av" aria-hidden="true">{cliente ? (nome || c.email || "?").charAt(0).toUpperCase() : <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.500-4.500 5-6 8-6s6.500 1.500 8 6" /></svg>}</span>
                <span><b>{cliente ? `Olá, ${nome || "torcedor"}!` : "Entre ou crie sua conta"}</b><small>{cliente ? "Pedidos, pontos e endereços" : "Acompanhe pedidos e ganhe pontos"}</small></span>
                <Seta />
              </Link>
            </motion.div>
            <motion.form custom={1} variants={item} initial="hidden" animate="show" className="mm__busca" onSubmit={buscar} role="search">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar time, seleção ou ano" aria-label="Buscar camisas" enterKeyHint="search" />
            </motion.form>

            {cats.length > 0 && <motion.section custom={2} variants={item} initial="hidden" animate="show">
              <h2 className="mm__t">Categorias</h2>
              <div className="mm__cats">{cats.map((x) => (
                <Link key={x.f} to={`/camisas?f=${x.f}`} className="mm__cat" onClick={fechar}>
                  <span className="mm__cat-img">{x.p && <Arte p={x.p} />}</span>
                  <span className="mm__cat-n"><b>{x.n}</b><small>{x.qtd} {x.f === "con" ? (x.qtd === 1 ? "conjunto" : "conjuntos") : x.qtd === 1 ? "camisa" : "camisas"}</small></span>
                </Link>))}
              </div>
            </motion.section>}

            {times.length > 0 && <motion.section custom={3} variants={item} initial="hidden" animate="show">
              <h2 className="mm__t">Times brasileiros</h2>
              <div className="mm__times">{times.map((x) => (
                <Link key={x.id} to={`/time/${x.id}`} className="mm__time" onClick={fechar}>
                  <span><img src={`/escudos/${x.id}.webp`} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /></span>
                  <small>{x.t.n}</small>
                </Link>))}
              </div>
            </motion.section>}

            <motion.section custom={4} variants={item} initial="hidden" animate="show">
              <h2 className="mm__t">Atalhos</h2>
              <ul className="mm__lst">{atalhos.map(([to, l, d, badge]) => (
                <li key={to}><Link to={to} onClick={fechar}><span className="mm__ic"><Ic d={d} /></span>{l}{badge ? <em>{badge}</em> : null}<Seta /></Link></li>))}
              </ul>
            </motion.section>
          </div>
          <div className="mm__f">
            <a className="mm__wa" href={`https://wa.me/${WHATS_NUM}?text=${encodeURIComponent("Olá! Vim pelo site da MjStore.")}`} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.200 19.600L3 29l6.600-1.700A13 13 0 1 0 16 3Zm0 23.700c-1.900 0-3.800-.5-5.500-1.500l-.4-.2-3.900 1 1-3.800-.3-.4A10.700 10.700 0 1 1 16 26.700Zm5.900-8c-.3-.2-1.900-1-2.200-1.100-.3-.1-.5-.2-.7.2-.2.300-.8 1-1 1.300-.2.200-.4.200-.7.100-.3-.2-1.400-.5-2.600-1.600-1-.9-1.600-2-1.800-2.300-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.6l-1-2.400c-.3-.6-.5-.6-.7-.6h-.6c-.2 0-.6.1-.9.400-.3.300-1.100 1.100-1.100 2.700s1.200 3.200 1.300 3.400c.2.200 2.300 3.500 5.600 4.900 2.700 1.100 3.300.9 3.900.8.6-.1 1.900-.8 2.200-1.500.3-.8.3-1.400.2-1.600-.1-.1-.3-.2-.6-.4Z" /></svg>
              Fale com a gente
            </a>
            <p>Pix com desconto · Troca em 7 dias</p>
          </div>
        </motion.aside>
      </>}
    </AnimatePresence>,
    document.body
  );
}
