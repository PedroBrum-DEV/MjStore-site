// Fidelidade, indicação, clube do torcedor, jogos, história da camisa, galeria da torcida, "em alta",
// atendente automático, prazo de entrega e página de qualidade.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ext } from "../engaja.js";
import { tokenCliente, renovarCliente } from "../api.js";
import { useLoja, toast } from "../store.js";
import { WHATS_NUM } from "../config.js";
import { brl, dataHora, emailOk } from "../ui.js";
import Arara from "./Arara.jsx";
import Reveal from "./Reveal.jsx";

const SITE = typeof window !== "undefined" && /^https:/.test(window.location.origin) ? window.location.origin : "https://mjstore-site.vercel.app";
const dt = (d) => new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const copiar = (t, ok = "Copiado") => { try { navigator.clipboard.writeText(t).then(() => toast(ok)).catch(() => toast(t)); } catch (e) { toast(t); } };

async function comoCliente(rota, op = {}) {
  try { return await ext(rota, { ...op, token: tokenCliente() }); }
  catch (e) { if (e.status === 401 && (await renovarCliente())) return ext(rota, { ...op, token: tokenCliente() }); throw e; }
}

/* ───────── 6 e 7: pontos e indicação (Minha conta) ───────── */
export function useFidelidade() {
  const [d, setD] = useState(null), [er, setEr] = useState("");
  const carregar = () => comoCliente("/cliente/fidelidade").then((x) => { setD(x); setEr(""); }).catch((e) => setEr(e.message));
  useEffect(() => { carregar(); }, []);
  return { d, er, carregar };
}

export function Fidelidade({ soIndicacao } = {}) {
  const { d, er, carregar } = useFidelidade(), [qtd, setQtd] = useState(100), [busy, setBusy] = useState(false), [novo, setNovo] = useState("");
  if (er) return <div className="msg msg--err" role="alert">{er}</div>;
  if (!d) return <div className="panel"><div className="ball" style={{ margin: "20px auto" }} /></div>;
  const p = d.pontos || {}, saldo = p.saldo || 0, max = Math.floor(saldo / 100) * 100, ind = d.indicacao || {};
  const link = `${SITE}/?cupom=${encodeURIComponent(ind.codigo || "")}`;
  const msg = `Comprei minha camisa na MjStore e recomendo! Use meu cupom ${ind.codigo} e ganhe 10% de desconto na sua primeira compra: ${link}`;
  const resgatar = async () => { if (busy || qtd < 100 || qtd > saldo) return; setBusy(true); try { const r = await comoCliente("/cliente/resgatar", { method: "POST", body: { pontos: qtd } }); setNovo(r.cupom); await carregar(); } catch (e) { toast(e.message); } setBusy(false); };
  const prox = 100 - (saldo % 100);
  return (
    <div className="fid">
      {!soIndicacao && <section className="panel fid__pts">
        <div className="fid__top"><div className="fid__saldo"><small>Seu saldo</small><b>{saldo.toLocaleString("pt-BR")} <span>pontos</span></b><p>= {brl(Math.floor(saldo / 100) * 10)} em desconto</p></div>
          <div className="fid__regra"><b>Como funciona</b><span>Cada R$ 1 em pedidos pagos vira 1 ponto.</span><span>100 pontos = R$ 10 de desconto.</span><span>O cupom vale por 90 dias.</span></div></div>
        <div className="fid__bar" aria-hidden="true"><i style={{ width: `${((saldo % 100) / 100) * 100}%` }} /></div>
        <p className="fid__prox">{saldo >= 100 ? `Você já pode trocar até ${max} pontos.` : `Faltam ${prox} pontos para o seu primeiro cupom.`}</p>
        {saldo >= 100 && <div className="fid__res">
          <label><span>Trocar</span><select value={Math.min(qtd, max)} onChange={(e) => setQtd(Number(e.target.value))}>{Array.from({ length: max / 100 }, (_, i) => (i + 1) * 100).map((v) => <option key={v} value={v}>{v} pontos → {brl(v / 10)}</option>)}</select></label>
          <button className="btn btn--gold btn--sm" onClick={resgatar} disabled={busy}>{busy ? "Gerando…" : "Gerar cupom"}</button>
        </div>}
        {novo && <div className="fid__novo" role="status"><span>Seu cupom:</span><b>{novo}</b><button className="btn btn--sm btn--light" onClick={() => copiar(novo, "Cupom copiado")}>Copiar</button><small>Use na sacola. Vale uma vez, por 90 dias.</small></div>}
        {(p.resgates || []).length > 0 && <div className="fid__lista"><b>Cupons gerados</b>{p.resgates.map((r) => <div key={r.cupom}><span><code>{r.cupom}</code> · {brl(r.pontos / 10)}</span><small>{r.usado ? "usado" : <button className="fid__cp" onClick={() => copiar(r.cupom, "Cupom copiado")}>copiar</button>}</small></div>)}</div>}
        {(p.historico || []).length > 0 && <details className="fid__hist"><summary>Pontos ganhos ({p.ganhos})</summary>{p.historico.map((h) => <div key={h.pedido}><span>Pedido {h.pedido}</span><small>+{h.pontos} · {dt(h.quando)}</small></div>)}</details>}
      </section>}
      <section className="panel fid__ind">
        <h2>Indique um amigo</h2>
        <p>Seu amigo ganha <b>10% de desconto</b> com o seu cupom. Quando o pedido dele for pago, você ganha <b>R$ 20</b> para a próxima camisa.</p>
        <div className="fid__cod"><code>{ind.codigo}</code><button className="btn btn--sm btn--light" onClick={() => copiar(ind.codigo, "Cupom copiado")}>Copiar cupom</button></div>
        <div className="fid__share">
          <a className="btn btn--sm btn--whats" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <button className="btn btn--sm btn--light" onClick={() => copiar(link, "Link copiado")}>Copiar link</button>
        </div>
        <div className="fid__st"><div><b>{ind.usos || 0}</b><small>{ind.usos === 1 ? "amigo usou" : "amigos usaram"}</small></div><div><b>{(ind.premios || []).length}</b><small>{(ind.premios || []).length === 1 ? "prêmio ganho" : "prêmios ganhos"}</small></div></div>
        {(ind.premios || []).length > 0 && <div className="fid__lista">{ind.premios.map((x) => <div key={x.cupom}><span><code>{x.cupom}</code> · R$ 20</span><small><button className="fid__cp" onClick={() => copiar(x.cupom, "Cupom copiado")}>copiar</button></small></div>)}</div>}
      </section>
    </div>
  );
}

/* ───────── 8: clube do torcedor e 10: próximos jogos (página do time) ───────── */
export function ClubeTorcedor({ k, nome }) {
  const [email, setEmail] = useState(""), [st, setSt] = useState(() => { try { return (JSON.parse(localStorage.getItem("mj:clube") || "[]")).includes(k) ? "ok" : ""; } catch (e) { return ""; } }), [er, setEr] = useState("");
  const enviar = async (e) => { e.preventDefault(); setEr(""); if (!emailOk(email)) return setEr("Digite um e-mail válido."); setSt("env");
    try { await ext("/torcedor", { method: "POST", body: { email: email.trim().toLowerCase(), time: k } }); setSt("ok"); try { const l = JSON.parse(localStorage.getItem("mj:clube") || "[]"); localStorage.setItem("mj:clube", JSON.stringify([...new Set([...l, k])])); } catch (e2) {} }
    catch (x) { setEr(x.message); setSt(""); } };
  return (
    <section className="clube">
      <div><b>Clube do torcedor {nome}</b><p>Receba por e-mail quando chegar camisa nova do {nome}. Nada de spam: só lançamentos do seu time.</p></div>
      {st === "ok" ? <p className="clube__ok" role="status">✓ Pronto! Você vai saber primeiro.</p> :
        <form onSubmit={enviar} noValidate><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" aria-label="Seu e-mail" autoComplete="email" /><button className="btn btn--gold btn--sm" disabled={st === "env"}>{st === "env" ? "…" : "Quero saber"}</button>{er && <small className="clube__er" role="alert">{er}</small>}</form>}
    </section>
  );
}

export function ProximosJogos({ k, nome }) {
  const [l, setL] = useState(null);
  useEffect(() => { let vivo = true; setL(null); ext(`/jogos?time=${encodeURIComponent(k)}`).then((j) => vivo && setL(j.jogos || [])).catch(() => vivo && setL([])); return () => { vivo = false; }; }, [k]);
  if (!l || !l.length) return null;
  const quando = (d) => { const x = new Date(d); return { dia: x.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", ""), hora: x.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) }; };
  return (
    <section className="jogos">
      <h2>Próximos jogos do {nome}</h2>
      <p className="jogos__d">Vai ao estádio ou assistir com a galera? Garanta o manto antes do jogo.</p>
      <ol>{l.map((j) => { const q = quando(j.quando); return <li key={j.id}><span className="jogos__q"><b>{q.dia}</b><small>{q.hora}</small></span><span className="jogos__vs"><b>{nome} × {j.adversario}</b><small>{[j.competicao, j.local].filter(Boolean).join(" · ")}</small></span></li>; })}</ol>
    </section>
  );
}

/* ───────── 11: história da camisa (página da camisa) ───────── */
export function HistoriaCamisa({ id }) {
  const [t, setT] = useState("");
  useEffect(() => { let vivo = true; setT(""); ext(`/historia?produto=${id}`).then((j) => vivo && setT(j.texto || "")).catch(() => {}); return () => { vivo = false; }; }, [id]);
  if (!t) return null;
  return <details className="hist" open><summary>A história desta camisa</summary>{t.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</details>;
}

/* ───────── 12: galeria Torcida MjStore ───────── */
export function Torcida() {
  const S = useLoja(), [l, setL] = useState(null), [zoom, setZoom] = useState(null);
  useEffect(() => { document.title = "Torcida MjStore · MjStore"; ext("/torcida").then((j) => setL(j.fotos || [])).catch(() => setL([])); }, []);
  return (
    <div className="wrap page torc">
      <div className="page__h"><h1>Torcida MjStore</h1><p>Clientes de verdade vestindo o manto. Comprou com a gente? Mande a sua foto na avaliação da camisa e apareça aqui.</p></div>
      {!l ? <div className="load"><div className="ball" /></div> : !l.length ?
        <div className="empty"><h2>A galeria está começando</h2><p>Seja o primeiro: quando receber sua camisa, deixe uma avaliação com foto na página dela.</p><Link className="btn btn--gold" to="/camisas">Ver camisas</Link></div> :
        <div className="torc__g">{l.map((f) => { const p = S.byId[f.produto]; return (
          <figure key={f.id} className="torc__i"><button onClick={() => setZoom(f)} aria-label={`Ampliar foto de ${f.nome}`}><img src={f.foto} alt={`${f.nome} com a camisa ${p ? p.n : ""}`} loading="lazy" /></button>
            <figcaption><b>{f.nome}</b><span className="torc__n" aria-label={`${f.nota} de 5`}>{"★".repeat(f.nota)}</span>{p && <Link to={`/produto/${p.id}`}>{p.n}</Link>}</figcaption></figure>); })}</div>}
      <AnimatePresence>{zoom && <motion.div className="torc__z" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoom(null)} role="dialog" aria-label="Foto ampliada">
        <img src={zoom.foto} alt="" /><p><b>{zoom.nome}</b>{zoom.texto ? ` — ${zoom.texto}` : ""}</p><button className="torc__x" aria-label="Fechar">×</button></motion.div>}</AnimatePresence>
    </div>
  );
}

/* ───────── 13: em alta esta semana (início) ───────── */
export function EmAlta() {
  const S = useLoja(), [r, setR] = useState([]);
  useEffect(() => { ext("/ranking").then((j) => setR(j.ranking || [])).catch(() => {}); }, []);
  const itens = r.map((x) => S.byId[x.produto]).filter((p) => p && p.disponivel !== false).slice(0, 8);
  if (itens.length < 4) return null;
  return (
    <section className="sec" style={{ paddingTop: 0 }}><div className="wrap">
      <Reveal className="sec__h"><h2>Em alta <span>esta semana</span></h2><small className="sec__s">As mais vistas e favoritadas pela torcida</small></Reveal>
      <Arara itens={itens} />
    </div></section>
  );
}

/* ───────── 14: atendente automático ───────── */
const FAQ = [
  ["prazo", "Qual o prazo de entrega?", "Postamos em até 1 dia útil depois que o Pix é confirmado. Pelos Correios, o PAC leva em média de 5 a 9 dias úteis e o SEDEX de 2 a 4. Na página de cada camisa você vê a data estimada para o seu CEP."],
  ["tamanho", "Qual tamanho escolher?", "Na página da camisa tem o provador: você informa altura e peso e mostramos qual tamanho fica justo, ideal ou largo. A tabela de medidas fica logo abaixo, em \"Guia de tamanhos\"."],
  ["pix", "Como funciona o pagamento?", "Você escolhe Pix (com desconto) ou cartão de crédito em até 12x, na página segura da InfinitePay. Assim que o pagamento é aprovado, o pedido é confirmado sozinho: não precisa mandar comprovante. Não trabalhamos com boleto."],
  ["troca", "Posso trocar?", "Sim, em até 7 dias após o recebimento, com a camisa sem uso e com etiqueta. É só chamar no WhatsApp com o número do pedido."],
  ["rastreio", "Onde está meu pedido?", "Você acompanha em \"Rastrear pedido\", no rodapé, ou em Minha conta > Meus pedidos. Quando enviamos, o código de rastreio aparece lá e chega por e-mail."],
  ["original", "Qual a qualidade da camisa?", "Modelo torcedor, temporada 26/27 (seleções 2026), com escudo e detalhes bem acabados. Veja como conferimos cada peça na página \"Como garantimos a qualidade\"."],
];
const PALAVRAS = { prazo: /prazo|chega|demora|entrega|frete|dias/, tamanho: /tamanho|medida|veste|serve|(^|\s)(p|m|g|gg)(\s|\?|$)|altura|peso/, pix: /pix|pag|comprovante|boleto|cart[aã]o|parcel/, troca: /troc|devol|defeito/, rastreio: /rastre|onde est|meu pedido|c[oó]digo/, original: /qualidade|original|tecido|r[eé]plica|material/ };

export function Atendente() {
  const [aberto, setAberto] = useState(false), [msgs, setMsgs] = useState([]), [txt, setTxt] = useState(""), fim = useRef(null);
  useEffect(() => { if (fim.current) fim.current.scrollIntoView({ block: "end" }); }, [msgs]);
  useEffect(() => { const esc = (e) => e.key === "Escape" && setAberto(false); window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc); }, []);
  const responder = (k, pergunta) => { const f = FAQ.find((x) => x[0] === k); setMsgs((m) => [...m, { eu: true, t: pergunta || f[1] }, { t: f[2], link: k === "original" ? "/qualidade" : k === "rastreio" ? "/rastreio" : null }]); };
  const enviar = (e) => { e.preventDefault(); const q = txt.trim(); if (!q) return; setTxt("");
    const k = ["pix", "troca", "rastreio", "prazo", "tamanho", "original"].find((x) => PALAVRAS[x].test(q.toLowerCase()));
    if (k) responder(k, q); else setMsgs((m) => [...m, { eu: true, t: q }, { t: "Essa eu prefiro responder pessoalmente. Toque em \"Falar com atendente\" e continuamos no WhatsApp.", whats: q }]); };
  const wa = (t) => `https://wa.me/${WHATS_NUM}${t ? `?text=${encodeURIComponent(t)}` : ""}`;
  return (
    <>
      <AnimatePresence>{aberto && <motion.div className="bot" role="dialog" aria-label="Atendimento MjStore" initial={{ opacity: 0, y: 14, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: .97 }} transition={{ duration: .18 }}>
        <header className="bot__h"><span className="bot__av" aria-hidden="true">MJ</span><div><b>Atendimento MjStore</b><small>Respostas na hora</small></div><button onClick={() => setAberto(false)} aria-label="Fechar atendimento">×</button></header>
        <div className="bot__c" aria-live="polite">
          <div className="bot__m">Oi! 👋 Como posso ajudar? Escolha uma dúvida ou escreva a sua.</div>
          {msgs.map((m, i) => <div key={i} className={"bot__m" + (m.eu ? " eu" : "")}>{m.t}{m.link && <Link to={m.link} onClick={() => setAberto(false)}>Abrir página →</Link>}{m.whats && <a href={wa(m.whats)} target="_blank" rel="noopener noreferrer">Falar com atendente →</a>}</div>)}
          <div className="bot__q">{FAQ.map(([k, q]) => <button key={k} onClick={() => responder(k)}>{q}</button>)}</div>
          <div ref={fim} />
        </div>
        <form className="bot__f" onSubmit={enviar}><input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Escreva sua dúvida" aria-label="Sua dúvida" maxLength={200} /><button aria-label="Enviar">➤</button></form>
        <a className="bot__wa" href={wa("Olá! Vim pelo site da MjStore.")} target="_blank" rel="noopener noreferrer">Falar com atendente no WhatsApp</a>
      </motion.div>}</AnimatePresence>
      <button className={"fab" + (aberto ? " fab--on" : "")} onClick={() => setAberto((a) => !a)} aria-expanded={aberto} aria-label={aberto ? "Fechar atendimento" : "Abrir atendimento"}>
        {aberto ? <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg> :
          <svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.04 3C8.86 3 3.03 8.82 3.03 15.99c0 2.290.6 4.530 1.740 6.5L3 29l6.68-1.75a13 13 0 0 0 6.36 1.62h.01c7.17 0 13-5.82 13-12.99A12.9 12.9 0 0 0 16.04 3Zm0 23.68h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.24-3.96 1.04 1.06-3.86-.26-.4a10.75 10.75 0 0 1-1.65-5.73c0-5.96 4.85-10.8 10.82-10.8a10.8 10.8 0 0 1 10.8 10.81c0 5.96-4.85 10.8-10.8 10.8Zm5.93-8.09c-.33-.16-1.93-.95-2.23-1.060-.3-.11-.52-.16-.73.17-.22.32-.84 1.05-1.03 1.27-.19.21-.38.24-.7.08-.33-.16-1.38-.51-2.62-1.62a9.84 9.84 0 0 1-1.82-2.26c-.19-.32-.02-.5.14-.66.15-.15.33-.38.49-.57.16-.19.21-.32.32-.54.11-.21.06-.4-.03-.57-.08-.16-.73-1.76-1-2.41-.26-.63-.53-.55-.73-.56h-.62c-.22 0-.57.08-.87.4-.3.33-1.14 1.12-1.14 2.72s1.17 3.15 1.33 3.37c.16.21 2.3 3.5 5.56 4.91.78.34 1.39.54 1.86.69.78.25 1.49.21 2.05.13.63-.09 1.93-.79 2.2-1.550.27-.76.27-1.42.19-1.55-.08-.14-.3-.22-.62-.38Z"/></svg>}
      </button>
    </>
  );
}

/* ───────── 15: data estimada de entrega ───────── */
const uteis = (n, de = new Date()) => { const d = new Date(de); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w !== 0 && w !== 6) k++; } return d; };
const fmtDia = (d) => d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", "");
export function estimativa(prazo) {
  const n = String(prazo || "").match(/\d+/g); if (!n) return "";
  const a = Number(n[0]), b = Number(n[1] || n[0]), post = 1;   // postagem em até 1 dia útil
  const d1 = uteis(a + post), d2 = uteis(b + post);
  return a === b ? `chega ${fmtDia(d1)}` : `chega entre ${fmtDia(d1)} e ${fmtDia(d2)}`;
}
export const cepGuardado = () => { try { return localStorage.getItem("mj:cep") || ""; } catch (e) { return ""; } };
export const guardarCep = (c) => { try { localStorage.setItem("mj:cep", c); } catch (e) {} };

/* ───────── 16: como garantimos a qualidade ───────── */
const PASSOS = [
  ["Tecido", "Poliéster leve e respirável, do mesmo padrão usado nas camisas de torcedor: não amassa fácil, seca rápido e mantém a cor depois de várias lavagens."],
  ["Escudo e patrocínios", "Escudo, marca e patrocínios aplicados com acabamento firme, sem bolhas, rebarbas ou letras tortas. Conferimos um a um antes de guardar no estoque."],
  ["Costuras", "Gola, punhos e barra conferidos: costura reta, sem fios soltos e sem pontos falhando."],
  ["Tamanho certo", "Medimos largura e altura de cada lote. É daí que vem a tabela de medidas e o provador que sugere o seu tamanho."],
  ["Conferência antes do envio", "Antes de embalar, conferimos de novo a camisa, o tamanho e o pedido. Vai dobrada, protegida em embalagem plástica e caixa ou envelope reforçado."],
  ["Troca sem dor de cabeça", "Se algo não estiver perfeito, você tem 7 dias depois de receber para trocar. É só chamar no WhatsApp."],
];
export function Qualidade() {
  const S = useLoja();
  useEffect(() => { document.title = "Como garantimos a qualidade · MjStore"; }, []);
  const fotos = useMemo(() => S.produtos.flatMap((p) => (Array.isArray(p.fotos) ? p.fotos.slice(0, 1) : [])).slice(0, 4), [S.produtos]);
  return (
    <div className="wrap page qual">
      <div className="page__h"><h1>Como garantimos a qualidade</h1><p>O que conferimos em cada camisa antes de ela chegar até você.</p></div>
      {fotos.length > 0 && <div className="qual__fotos">{fotos.map((f) => <img key={f} src={f} alt="Camisa MjStore vestida" loading="lazy" />)}</div>}
      <ol className="qual__l">{PASSOS.map(([t, d], i) => <Reveal key={t} as="li"><span className="qual__n">{String(i + 1).padStart(2, "0")}</span><div><h2>{t}</h2><p>{d}</p></div></Reveal>)}</ol>
      <div className="qual__cta"><p>Ficou alguma dúvida sobre a camisa? Fale com a gente antes de comprar.</p><a className="btn btn--whats" href={`https://wa.me/${WHATS_NUM}?text=${encodeURIComponent("Olá! Tenho uma dúvida sobre a qualidade das camisas.")}`} target="_blank" rel="noopener noreferrer">Tirar dúvida no WhatsApp</a><Link className="btn btn--light" to="/torcida">Ver fotos de clientes</Link></div>
    </div>
  );
}
