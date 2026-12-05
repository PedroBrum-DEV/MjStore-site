import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLoja, carregarCupons, resgatarCupom, aplicarCupom, toast } from "../store.js";
import { brl, reduzido } from "../ui.js";

const dd = (iso) => iso.split("-").reverse().slice(0, 2).join("/");
const diasAte = (iso) => { const [a, m, d] = iso.split("-").map(Number), h = new Date(); return Math.round((new Date(a, m - 1, d) - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5); };
const ALFA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Chuva de confete a partir do cupom que acabou de ser resgatado.
function confete(el) {
  if (reduzido() || !el) return;
  const r = el.getBoundingClientRect(), cores = ["#f5c400", "#0b0b0b", "#14553d", "#d62828", "#ffffff"];
  for (let i = 0; i < 44; i++) {
    const s = document.createElement("i"), a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 220;
    Object.assign(s.style, { position: "fixed", left: r.left + r.width * 0.78 + "px", top: r.top + r.height / 2 + "px", width: 7 + Math.random() * 5 + "px", height: 10 + Math.random() * 6 + "px", background: cores[i % cores.length], border: "1px solid rgba(0,0,0,.15)", zIndex: 600, pointerEvents: "none", borderRadius: "2px" });
    document.body.appendChild(s);
    s.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v * 0.7 + 190}px) rotate(${Math.random() * 900 - 450}deg)`, opacity: 0 }], { duration: 1000 + Math.random() * 800, easing: "cubic-bezier(.15,.7,.3,1)" }).onfinish = () => s.remove();
  }
}

// O código se "embaralha" e vai se firmando da esquerda para a direita.
function Codigo({ code, anim }) {
  const [t, setT] = useState(anim ? "••••••••" : code);
  useEffect(() => {
    if (!anim || reduzido()) { setT(code); return; }
    let n = 0; const id = setInterval(() => { n++; const f = Math.floor(n / 3); if (f >= code.length) { clearInterval(id); setT(code); return; } setT(code.split("").map((c, i) => (i < f ? c : ALFA[Math.floor(Math.random() * ALFA.length)])).join("")); }, 60);
    return () => clearInterval(id);
  }, [code, anim]);
  return <b className="tk__code" aria-label={"Código " + code}>{t}</b>;
}

function Ticket({ c, novo, busy, resgatar, usar }) {
  const res = !!c.code, fim = res && (c.expirado || c.usado), dias = res && !fim ? diasAte(c.ate) : 0;
  const valor = c.tipo === "pct" ? <>{Number(c.valor)}<small>%</small></> : c.tipo === "fix" ? <>{brl(c.valor).replace(",00", "")}</> : <span className="tk__fr">Frete<br />grátis</span>;
  const ref = useRef(null);
  useEffect(() => { if (novo) confete(ref.current); }, [novo]);
  return (
    <li ref={ref} className={"tk" + (res ? " tk--on" : "") + (fim ? " tk--fim" : "") + (novo ? " tk--novo" : "")}>
      <div className="tk__v"><span className="tk__n">{valor}</span>{c.tipo !== "fr" && <small>de desconto</small>}</div>
      <div className="tk__i"><h2>{c.nome}</h2><p>{c.descricao}</p></div>
      <div className="tk__s">
        {!res && <><span className="tk__d">Vale por 7 dias depois de resgatar</span><button className="btn btn--sm" onClick={() => resgatar(c.modelo)} disabled={busy}>{busy ? "Resgatando…" : "Resgatar"}</button></>}
        {res && !fim && <>
          <Codigo code={c.code} anim={novo} />
          <span className="tk__d">{dias === 0 ? "Termina hoje" : dias === 1 ? "Falta 1 dia" : `Faltam ${dias} dias`} · até {dd(c.ate)}</span>
          <div className="tk__a"><button className="btn btn--sm" onClick={() => usar(c.code)}>Usar na sacola</button><button className="btn btn--light btn--sm" onClick={() => { try { navigator.clipboard.writeText(c.code); } catch (e) {} toast("Código copiado"); }}>Copiar</button></div>
        </>}
        {fim && <><b className="tk__code tk__code--off">{c.code}</b><span className="tk__d">{c.usado ? "Cupom já usado" : "Cupom expirado"}</span></>}
      </div>
    </li>
  );
}

export default function Cupons() {
  const S = useLoja(), nav = useNavigate(), [lista, setLista] = useState(null), [erro, setErro] = useState(""), [busy, setBusy] = useState(""), [novo, setNovo] = useState("");
  const cli = S.sessao.tipo === "cliente";
  useEffect(() => { document.title = "Cupons · MjStore"; }, []);
  useEffect(() => { if (!cli) return; setErro(""); carregarCupons().then(setLista, (e) => setErro(e.message || "Não foi possível carregar os cupons.")); }, [cli]);
  const resgatar = async (modelo) => {
    if (busy) return; setBusy(modelo); setErro("");
    try { const r = await resgatarCupom(modelo); setLista((l) => l.map((x) => (x.modelo === modelo ? { ...x, code: r.code, ate: r.ate, usado: false, expirado: false } : x))); setNovo(modelo); }
    catch (e) { setErro(e.message || "Não foi possível resgatar agora."); }
    setBusy("");
  };
  const usar = async (code) => { const r = await aplicarCupom(code); if (r.ok) { toast("Cupom aplicado na sacola"); nav("/carrinho"); } else toast(r.m || "Não foi possível aplicar"); };
  if (!S.sessao.pronta) return <div className="load"><div className="ball" /></div>;
  const disp = (lista || []).filter((x) => !x.code).length;
  return (
    <div className="wrap page">
      <nav className="crumbs"><Link to="/">Início</Link> / Cupons</nav>
      <div className="page__h"><h1>Cupons</h1><p>{cli ? "Resgate o cupom e use na sua compra. Cada cupom vale por 7 dias depois de resgatado." : "Entre na sua conta para resgatar cupons de desconto."}</p></div>
      {!cli && <div className="empty"><h2>Cupons são para quem tem conta</h2><p>Entre ou crie a sua conta e resgate descontos para as próximas compras.</p><Link to="/conta" className="btn">Entrar ou criar conta</Link></div>}
      {cli && erro && <div className="msg msg--err" role="alert">{erro}</div>}
      {cli && !lista && !erro && <div className="load"><div className="ball" /></div>}
      {cli && lista && <>
        {disp === 0 && <p className="tk__ok" role="status">Você resgatou todos os cupons disponíveis. Use antes de vencer.</p>}
        <ul className="tks">{lista.map((c) => <Ticket key={c.modelo} c={c} novo={novo === c.modelo} busy={busy === c.modelo} resgatar={resgatar} usar={usar} />)}</ul>
      </>}
    </div>
  );
}
