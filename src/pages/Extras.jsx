// Página do time, comparação de camisas, selo de confiança e destaque da Copa 2026.
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useLoja, alternarComparar, limparComparar, add, esgotado, toast } from "../store.js";
import { nomeProduto, brl, pctOff } from "../ui.js";
import { nomeTime, regiao } from "../regioes.js";
import Arara from "../components/Arara.jsx";
import Arte from "../components/Arte.jsx";
import { Esqueleto } from "../components/Card.jsx";
import { ClubeTorcedor, ProximosJogos } from "../components/Diferenciais.jsx";

const claro = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return true; const n = parseInt(m[1], 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 170; };

/* ───────── página do time ───────── */
export function Time() {
  const S = useLoja(), { k } = useParams(), [esc, setEsc] = useState(true);
  const lista = useMemo(() => S.produtos.filter((p) => p.k === k), [S.produtos, k]);
  const p0 = lista[0], nome = p0 ? nomeTime(p0) : "", cor = (p0 && p0.c && p0.c[0]) || "#111", cor2 = (p0 && p0.c && p0.c[1]) || "#333";
  useEffect(() => { if (nome) document.title = `${nome} · MjStore`; setEsc(true); }, [nome, k]);
  if (S.catStatus !== "ok") return <div className="wrap page"><Esqueleto n={4} /></div>;
  if (!lista.length) return <div className="wrap empty page"><h2>Time não encontrado</h2><p>Ainda não temos camisas deste time.</p><Link className="btn" to="/camisas">Ver todas as camisas</Link></div>;
  const tipo = p0.f === "sel" ? "Seleção" : "Clube", texto = claro(cor) ? "#111" : "#fff";
  return (
    <div className="time">
      <section className="time__hero" style={{ "--c1": cor, "--c2": cor2, color: texto }}>
        <div className="wrap time__in">
          {esc && <span className="time__esc"><img src={`/escudos/${k}.webp`} alt={`Escudo ${nome}`} onError={() => setEsc(false)} /></span>}
          <div>
            <small>{tipo}{p0.pa ? ` · ${p0.pa}` : ""}</small>
            <h1>{nome}</h1>
            <p>{lista.length} {lista.length === 1 ? "camisa disponível" : "camisas disponíveis"} · a partir de {brl(Math.min(...lista.map((x) => x.p)))}</p>
          </div>
        </div>
      </section>
      <div className="wrap page" style={{ paddingTop: 24 }}>
        <p className="crumbs"><Link to="/">Início</Link> / <Link to={`/camisas?f=${p0.f}`}>{tipo === "Seleção" ? "Seleções" : "Clubes"}</Link> / {nome}</p>
        <Arara itens={lista} grade />
        <ClubeTorcedor k={k} nome={nome} />
        <ProximosJogos k={k} nome={nome} />
        <div style={{ textAlign: "center", marginTop: 30 }}><Link className="btn btn--light" to={`/camisas?f=${p0.f}&r=${regiao(p0)}`}>Ver outros {tipo === "Seleção" ? "países" : "times"} da região</Link></div>
      </div>
    </div>
  );
}

/* ───────── comparar ───────── */
export function Comparar() {
  const S = useLoja(), lista = S.comparar.map((id) => S.byId[id]).filter(Boolean);
  useEffect(() => { document.title = "Comparar camisas · MjStore"; }, []);
  const [tam, setTam] = useState({});
  if (!lista.length) return <div className="wrap empty page"><h2>Nenhuma camisa para comparar</h2><p>Na página de uma camisa, toque em "Comparar" para adicionar até 3.</p><Link className="btn" to="/camisas">Ver camisas</Link></div>;
  const pix = Number(S.loja.pix_desconto_pct) || 0;
  const linhas = [
    ["Preço", (p) => <b>{brl(p.p)}</b>],
    ["No Pix", (p) => brl(p.p * (1 - pix / 100))],
    ["Desconto", (p) => (pctOff(p) ? `-${pctOff(p)}%` : "—")],
    ["Tipo", (p) => (p.f === "sel" ? "Seleção" : "Clube")],
    ["Detalhes", (p) => p.s || "—"],
    ["Cor", (p) => p.cor || "—"],
    ["Tamanhos", (p) => <span className="cmp__tams">{p.z.map((t) => <i key={t} className={esgotado(p, t) ? "off" : ""}>{t}</i>)}</span>],
    ["Envio", (p) => p.e || "—"],
  ];
  const comprar = (p) => { const t = tam[p.id]; if (!t) return toast("Escolha o tamanho para adicionar."); add(p.id, t); };
  return (
    <div className="wrap page cmp">
      <div className="page__h" style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><div><h1>Comparar camisas</h1><p>{lista.length} de 3 camisas</p></div><button className="btn btn--light btn--sm" onClick={limparComparar}>Limpar comparação</button></div>
      <div className="cmp__wrap"><table className="cmp__t" style={{ "--n": lista.length }}>
        <thead><tr><th />{lista.map((p) => <th key={p.id}><Link to={`/produto/${p.id}`} className="cmp__pic"><Arte p={p} /></Link><Link to={`/produto/${p.id}`} className="cmp__n">{nomeProduto(p)}</Link><button className="cmp__rm" onClick={() => alternarComparar(p.id)} aria-label={`Remover ${p.n} da comparação`}>Remover</button></th>)}</tr></thead>
        <tbody>{linhas.map(([l, f]) => <tr key={l}><th scope="row">{l}</th>{lista.map((p) => <td key={p.id}>{f(p)}</td>)}</tr>)}
          <tr><th scope="row">Comprar</th>{lista.map((p) => <td key={p.id}><select value={tam[p.id] || ""} onChange={(e) => setTam((s) => ({ ...s, [p.id]: e.target.value }))} aria-label={`Tamanho de ${p.n}`}><option value="">Tamanho</option>{p.z.map((t) => <option key={t} value={t} disabled={esgotado(p, t)}>{t}{esgotado(p, t) ? " (esgotado)" : ""}</option>)}</select><button className="btn btn--sm btn--block" onClick={() => comprar(p)} disabled={!p.disponivel}>{p.disponivel ? "Adicionar" : "Esgotado"}</button></td>)}</tr>
        </tbody>
      </table></div>
      {lista.length < 3 && <p style={{ marginTop: 18, color: "var(--ink3)" }}>Dá para adicionar mais {3 - lista.length}. <Link to="/camisas" style={{ textDecoration: "underline" }}>Escolher outra camisa</Link>.</p>}
    </div>
  );
}

// Botão "Comparar" usado na página da camisa
export function BotaoComparar({ id }) {
  const S = useLoja(), on = S.comparar.includes(id);
  return <button type="button" className={"cmp__btn" + (on ? " on" : "")} onClick={() => alternarComparar(id)} aria-pressed={on}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v16M16 4v16M4 8h8M12 16h8" /></svg>{on ? "Na comparação" : "Comparar"}</button>;
}

// Barra flutuante que aparece quando há camisas para comparar
export function BarraComparar() {
  const S = useLoja(), loc = useLocation(), n = S.comparar.filter((id) => S.byId[id]).length;
  const ver = n > 0 && loc.pathname !== "/comparar" && !loc.pathname.startsWith("/admin") && loc.pathname !== "/sacola";
  return <AnimatePresence>{ver && <motion.div className="cmpbar" role="status" initial={{ opacity: 0, y: 20, x: "-50%" }} animate={{ opacity: 1, y: 0, x: "-50%", transition: { duration: .35, ease: [.22, 1, .36, 1] } }} exit={{ opacity: 0, y: 20, x: "-50%", transition: { duration: .2 } }}><span>{n} {n === 1 ? "camisa" : "camisas"} para comparar</span><Link className="btn btn--sm" to="/comparar">Comparar</Link><button onClick={limparComparar} aria-label="Limpar comparação">×</button></motion.div>}</AnimatePresence>;
}

/* ───────── selo de confiança ───────── */
export function SeloLoja({ compacto = false }) {
  const itens = [
    ["M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4", "Pagamento seguro pela InfinitePay"],
    ["M21 12a9 9 0 1 1-3.5-7.1L21 4v5h-5", "Troca em até 7 dias"],
    ["M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-.01M17 19a1.5 1.5 0 1 0 0-.01", "Envio para todo o Brasil"],
    ["M4 5h16v11H8l-4 4V5Z", "Atendimento no WhatsApp"],
  ];
  return <div className={"selo" + (compacto ? " selo--c" : "")}>
    <b className="selo__t"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 2.4 2.3 3.3-.4.6 3.3 2.9 1.6-1.4 3 1.4 3-2.9 1.6-.6 3.3-3.3-.4L12 22l-2.4-2.3-3.3.4-.6-3.3-2.9-1.6 1.4-3-1.4-3 2.9-1.6.6-3.3 3.3.4L12 2Zm-3 10 2 2 4-4" /></svg>Compra segura MjStore</b>
    <ul>{itens.map(([d, t]) => <li key={t}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{t}</li>)}</ul>
  </div>;
}

/* ───────── destaque Copa 2026 (página de seleções) ───────── */
export function DestaqueCopa() {
  const S = useLoja(), copa = S.produtos.filter((p) => p.f === "sel" && /copa 2026/i.test(p.s || ""));
  if (copa.length < 3) return null;
  return <Link to="/camisas?f=sel&q=copa" className="copa">
    <div><small>Coleção</small><b>Copa do Mundo 2026</b><span>{copa.length} seleções com o uniforme da Copa · {brl(Math.min(...copa.map((p) => p.p)))}</span></div>
    <span className="copa__pics">{copa.slice(0, 4).map((p) => <Arte key={p.id} p={p} />)}</span>
  </Link>;
}

/* ───────── cupom de primeira visita ───────── */
const CUPOM_BV = "BEMVINDO5", CH_BV = "mj:bv";
export function CupomBoasVindas() {
  const S = useLoja(), loc = useLocation(), [ver, setVer] = useState(false), [copiado, setCopiado] = useState(false);
  useEffect(() => {
    let visto = "1"; try { visto = localStorage.getItem(CH_BV); } catch (e) {}
    if (visto) return;
    const t = setTimeout(() => setVer(true), 9000);   // só depois de a pessoa olhar o site um pouco
    return () => clearTimeout(t);
  }, []);
  const fechar = () => { setVer(false); try { localStorage.setItem(CH_BV, "1"); } catch (e) {} };
  const bloq = /^\/(admin|sacola|pedido)/.test(loc.pathname) || !S.consent || document.documentElement.classList.contains("intro-on");
  const copiar = () => { try { navigator.clipboard && navigator.clipboard.writeText(CUPOM_BV).catch(() => {}); } catch (e) {} try { localStorage.setItem("mj:cupom", CUPOM_BV); localStorage.setItem(CH_BV, "1"); } catch (e) {} setCopiado(true); setTimeout(() => setVer(false), 4000); };
  return <AnimatePresence>{ver && !bloq && (
    <motion.div className="bv" role="dialog" aria-modal="false" aria-labelledby="bv-t" initial={{ opacity: 0, y: 24, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: .45, ease: [.22, 1, .36, 1] } }} exit={{ opacity: 0, y: 16, scale: .98, transition: { duration: .2 } }}>
      <button className="bv__x" onClick={fechar} aria-label="Fechar">×</button>
      <small>Primeira compra</small>
      <b id="bv-t">Ganhe 5% de desconto</b>
      <p>Use o cupom na sacola. Vale também junto com o desconto do Pix.</p>
      <button className="bv__code" onClick={copiar}><span>{CUPOM_BV}</span><em>{copiado ? "Copiado ✓" : "Copiar"}</em></button>
      {copiado && <p className="bv__ok">Pronto! O cupom será aplicado na sua sacola automaticamente.</p>}
    </motion.div>)}</AnimatePresence>;
}

/* ───────── quiz "Qual camisa combina com você?" ───────── */
const PERGUNTAS = [
  { id: "tipo", t: "Você torce mais para…", o: [["clu", "Um clube"], ["sel", "Uma seleção"], ["", "Tanto faz"]] },
  { id: "reg", t: "De onde é o futebol que você mais curte?", o: [["sul", "Brasil e Américas"], ["eur", "Europa"], ["", "Do mundo todo"]] },
  { id: "cor", t: "Qual cor tem mais a ver com você?", o: [["vermelho", "Vermelho"], ["azul", "Azul"], ["preto", "Preto e branco"], ["verde", "Verde"], ["amarelo", "Amarelo"], ["", "Qualquer uma"]] },
  { id: "est", t: "Você prefere camisa…", o: [["stripes", "Listrada"], ["plain", "Lisa, de uma cor"], ["", "Tanto faz"]] },
  { id: "uso", t: "Para que você quer a camisa?", o: [["jogo", "Ir ao estádio e ver os jogos"], ["dia", "Usar no dia a dia"], ["presente", "Dar de presente"]] },
];
const HEX = { vermelho: [210, 40, 40], azul: [40, 80, 190], preto: [25, 25, 25], verde: [20, 120, 60], amarelo: [240, 200, 30] };
const dist = (h, ref) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return 999; const n = parseInt(m[1], 16); return Math.hypot((n >> 16) - ref[0], ((n >> 8) & 255) - ref[1], (n & 255) - ref[2]); };

export function Quiz() {
  const S = useLoja(), [i, setI] = useState(0), [r, setR] = useState({});
  useEffect(() => { document.title = "Qual camisa combina com você? · MjStore"; }, []);
  const fim = i >= PERGUNTAS.length;
  const res = useMemo(() => {
    if (!fim) return [];
    const top = S.vit.mais || [];
    return S.produtos.filter((p) => p.disponivel).map((p) => {
      let s = 0;
      if (r.tipo && p.f === r.tipo) s += 30;
      if (r.reg && regiao(p) === r.reg) s += 20;
      if (r.cor) { const ref = HEX[r.cor], d = Math.min(...(p.c || []).slice(0, 2).map((h) => dist(h, ref))); s += Math.max(0, 30 - d / 6); if (r.cor === "preto" && /preto|branco/i.test(p.cor || "")) s += 15; if (p.cor && p.cor.toLowerCase().includes(r.cor.slice(0, 4))) s += 15; }
      if (r.est && p.t === r.est) s += 12;
      if (r.uso === "presente" && top.includes(p.id)) s += 10 - top.indexOf(p.id) / 10;
      if (r.uso === "jogo" && / I /.test(p.n + " ")) s += 6;
      return { p, s };
    }).sort((a, b) => b.s - a.s).slice(0, 4).map((x) => x.p);
  }, [fim, r, S.produtos]);
  const q = PERGUNTAS[i];
  const responder = (v) => { setR((x) => ({ ...x, [q.id]: v })); setI((n) => n + 1); };
  return (
    <div className="wrap page quiz">
      {!fim ? <div className="quiz__box" key={i}>
        <div className="quiz__bar" aria-hidden="true"><i style={{ width: `${(i / PERGUNTAS.length) * 100}%` }} /></div>
        <small>Pergunta {i + 1} de {PERGUNTAS.length}</small>
        <h1>{q.t}</h1>
        <div className="quiz__ops">{q.o.map(([v, l]) => <button key={l} className="quiz__op" onClick={() => responder(v)}>{l}</button>)}</div>
        {i > 0 && <button className="quiz__volta" onClick={() => setI((n) => n - 1)}>← Voltar</button>}
      </div> : <div>
        <div className="page__h" style={{ textAlign: "center" }}><small className="quiz__k">Resultado</small><h1>Estas combinam com você</h1><p>Escolhemos pelas suas respostas.</p></div>
        {res.length ? <Arara itens={res} grade /> : <p style={{ textAlign: "center" }}>Ainda estamos carregando as camisas. Tente de novo em instantes.</p>}
        <div style={{ textAlign: "center", marginTop: 26, display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}><button className="btn btn--light" onClick={() => { setR({}); setI(0); }}>Refazer o quiz</button><Link className="btn" to="/camisas">Ver todas as camisas</Link></div>
      </div>}
    </div>
  );
}

// Chamada para o quiz na página inicial
export function ChamadaQuiz() {
  return <Link to="/quiz" className="cq"><span className="cq__i" aria-hidden="true">?</span><span><b>Não sabe qual escolher?</b><small>Responda 5 perguntas rápidas e descubra a camisa que combina com você.</small></span><em>Fazer o quiz →</em></Link>;
}
