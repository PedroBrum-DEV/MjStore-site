import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import qrcode from "qrcode-generator";
import { useLoja, STATUS, stTxt, tokenLocal, lembrarPedido, toast } from "../store.js";
import { api } from "../api.js";
import { brl, dataHora } from "../ui.js";
import { WHATS_NUM } from "../config.js";

const CORREIOS = "https://rastreamento.correios.com.br/app/index.php";
const qrSvg = (txt) => { try { const q = qrcode(0, "M"); q.addData(txt); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { return ""; } };

async function buscar(S, id, tokenUrl) {
  const tk = tokenUrl || tokenLocal(id);
  if (tk) return { p: await api.get(`/api/pedidos/${encodeURIComponent(id)}`, { auth: false, headers: { "X-Pedido-Token": tk } }), tk };
  if (S.sessao.tipo === "cliente") return { p: await api.get(`/api/conta/pedidos/${encodeURIComponent(id)}`), tk: "" };
  throw new Error("Não foi possível abrir este pedido neste navegador. Use o link do e-mail do pedido ou entre na sua conta.");
}
function Relogio({ ate }) {
  const [t, setT] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(i); }, []);
  const ms = new Date(ate) - t; if (ms <= 0) return <span className="clock">Prazo para pagar encerrado</span>;
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return <span className="clock">{d >= 1 ? `Pague em até ${d} d ${h % 24} h` : `Pague em ${String(h).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`}</span>;
}

export function Pedido() {
  const S = useLoja(), { id: raw } = useParams(), id = decodeURIComponent(raw), [sp] = useSearchParams(), nav = useNavigate(), [novo] = useState(() => !!sp.get("token"));
  const [p, setP] = useState(null), [tk, setTk] = useState(""), [er, setEr] = useState(""), [info, setInfo] = useState(null), [ev, setEv] = useState([]), [copiado, setCopiado] = useState(false), pRef = useRef(null);
  useEffect(() => { document.title = `Pedido ${id} · MjStore`; let vivo = true; buscar(S, id, sp.get("token")).then((r) => { if (vivo) { setP(r.p); setTk(r.tk || r.p.token || ""); const t = sp.get("token"); if (t) { lembrarPedido(id, t); nav(`/pedido/${encodeURIComponent(id)}`, { replace: true }); } } }).catch((e) => vivo && setEr(e.message)); return () => { vivo = false; }; }, [id, S.sessao.pronta]);
  pRef.current = p;
  useEffect(() => { if (!p || p.status !== "aguardando") return; const i = setInterval(async () => { try { const n = await buscar(S, id, tk); if (n.p.status !== pRef.current.status) { setP(n.p); toast("Pagamento confirmado!"); } } catch (e) {} }, 10000); return () => clearInterval(i); }, [p && p.status, tk]);
  useEffect(() => { if (!p || !p.rastreio) return; api.get(`/api/pedidos/${encodeURIComponent(p.id)}/rastreio`, { auth: false, headers: tk ? { "X-Pedido-Token": tk } : {} }).then((x) => setEv((x.rastreio || {}).eventos || [])).catch(() => {}); }, [p && p.rastreio]);
  const copia = p && p.pagamento_info && p.pagamento_info.copia_e_cola;
  const qr = useMemo(() => (copia ? qrSvg(copia) : ""), [copia]);
  if (er) return <div className="wrap page empty"><h2>Pedido não encontrado</h2><p>{er}</p><Link className="btn" to="/pedidos">Meus pedidos</Link></div>;
  if (!p) return <div className="load"><div className="ball" /></div>;
  const idx = STATUS.findIndex((x) => x[0] === p.status), canc = p.status === "cancelado", c = p.calculo || {}, e = p.endereco || {}, ag = p.status === "aguardando";
  const copiar = async () => { try { await navigator.clipboard.writeText(copia); setCopiado(true); toast("Código Pix copiado"); } catch (x) { toast("Selecione o código e copie"); } };
  const paguei = async () => { try { await api.post(`/api/pedidos/${encodeURIComponent(p.id)}/comprovante`, null, { auth: false, headers: tk ? { "X-Pedido-Token": tk } : {} }); setInfo({ ok: true, m: "Avisamos a loja. Ela confere o Pix e confirma com você." }); setP({ ...p, pix_informado: true }); } catch (x) { setInfo({ ok: false, m: x.message }); } };
  return (
    <div className="wrap page"><div className="narrow">
      <div className="page__h"><h1>Pedido {p.id}</h1><p>{dataHora(p.criado)} · Pix</p></div>
      {canc && <div className="msg msg--err"><b>Pedido cancelado.</b></div>}
      {ag && novo && <p className="fim__l">Pedido recebido. Falta só pagar o Pix.</p>}
      {p.status === "pago" && <div className="fim" role="status"><b>Pagamento confirmado. Obrigado pela compra!</b><span>Agora separamos e enviamos a sua camisa. O código de rastreio chega por e-mail e aparece aqui.</span><Link className="btn btn--sm btn--light" to="/camisas">Continuar comprando</Link></div>}
      {p.status === "entregue" && <div className="fim" role="status"><b>Sua camisa chegou!</b><span>Mande uma foto vestindo a camisa para a gente.</span><a className="btn btn--sm" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${WHATS_NUM}?text=${encodeURIComponent(`Oi! Chegou o pedido ${p.id}.`)}`}>Falar com a loja</a></div>}
      {ag && copia && (
        <motion.div className="pixbox" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
          <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
          <div><h2>Pague {brl(p.total)} com Pix</h2><p>Abra o app do seu banco e escolha pagar com QR Code ou Pix copia e cola.</p>
            {p.expira_em && <Relogio ate={p.expira_em} />}
            <div className="code">{copia}</div>
            <button className="btn btn--sm btn--gold" onClick={copiar}>{copiado ? "Código copiado ✓" : "Copiar código Pix"}</button>
            <div className="comp" role="alert">
              <b className="comp__t"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 21h20L12 3Zm0 6v5m0 3v.01" /></svg>Importante: envie o comprovante</b>
              <p>Depois de pagar, envie o <b>comprovante do Pix no nosso WhatsApp</b>, informando o número do pedido <b>{p.id}</b>.</p>
              <p className="comp__f"><b>Sem o comprovante no WhatsApp, o pedido não será computado e será cancelado automaticamente{p.expira_em ? <> em <b>{dataHora(p.expira_em)}</b></> : null}.</b></p>
              <a className="comp__btn" target="_blank" rel="noopener noreferrer" onClick={() => { if (!p.pix_informado) paguei(); }} href={`https://wa.me/${WHATS_NUM}?text=${encodeURIComponent(`Olá! Paguei o pedido ${p.id} por Pix (${brl(p.total)}). Segue o comprovante:`)}`}>
                <svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.04 3C8.86 3 3.03 8.82 3.03 15.99c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.75a13 13 0 0 0 6.36 1.62c7.17 0 13-5.82 13-12.99A12.9 12.9 0 0 0 16.04 3Zm5.93 15.59c-.33-.16-1.93-.95-2.23-1.06-.3-.11-.52-.16-.73.17-.22.32-.84 1.05-1.03 1.27-.19.21-.38.24-.7.08-.33-.16-1.38-.51-2.62-1.62a9.84 9.84 0 0 1-1.82-2.26c-.19-.32-.02-.5.14-.66.15-.15.33-.38.49-.57.16-.19.21-.32.32-.54.11-.21.06-.4-.03-.57-.08-.16-.73-1.76-1-2.41-.26-.63-.53-.55-.73-.56h-.62c-.22 0-.57.08-.87.4-.3.33-1.14 1.12-1.14 2.72s1.17 3.15 1.33 3.37c.16.21 2.3 3.5 5.56 4.91 2.72 1.17 3.27.94 3.86.88.63-.09 1.93-.79 2.2-1.55.27-.76.27-1.42.19-1.55-.08-.14-.3-.22-.62-.38Z" /></svg>
                <span>Envie o comprovante no privado<small>para que possamos fazer o envio</small></span>
              </a>
              {p.pix_informado && <p className="comp__ok">✓ Você já abriu o WhatsApp para enviar. Se ainda não mandou o comprovante, toque no botão de novo.</p>}
            </div>
            <p style={{ fontSize: 13, marginTop: 12 }}>Assim que a loja confere o comprovante, o pedido é confirmado. Esta página atualiza sozinha.</p></div>
        </motion.div>)}
      {info && <div className={"msg " + (info.ok ? "msg--ok" : "msg--err")} role="status">{info.m}</div>}
      {!canc && <ol className="steps"><motion.div className="steps__fill" initial={{ height: 0 }} animate={{ height: `${Math.max(0, idx) * (100 / (STATUS.length - 1)) * .86}%` }} transition={{ duration: 1, ease: [.2, .8, .2, 1] }} />
        {STATUS.map(([k, l], i) => { const h = (p.historico || []).find((x) => x.status === k); return <li key={k} className={i <= idx ? "on" : ""}><span>{l}</span>{h && <small>{dataHora(h.quando)}</small>}</li>; })}</ol>}
      <div className="panel"><h2>Itens</h2>
        {(p.itens || []).map((x, i) => <div className="row" key={i} style={{ padding: "4px 0" }}><span>{x.qtd}x Camisa {x.nome} ({x.tamanho})</span><span>{brl(x.preco_unit * x.qtd)}</span></div>)}
        <div className="sum"><div><span>Subtotal</span><span>{brl(c.subtotal)}</span></div>{Number(c.desconto_pix) > 0 && <div><span>Desconto no Pix</span><span>-{brl(c.desconto_pix)}</span></div>}{Number(c.desconto_cupom) > 0 && <div><span>Cupom {p.cupom || ""}</span><span>-{brl(c.desconto_cupom)}</span></div>}<div><span>Frete {(p.frete || {}).nome || ""}</span><span>{Number(c.frete) ? brl(c.frete) : "Grátis"}</span></div><div className="tot"><span>Total</span><span>{brl(p.total)}</span></div></div></div>
      <div className="panel"><h2>Entrega</h2><p style={{ lineHeight: 1.7 }}>{(p.cliente || {}).nome}<br />{e.rua}, {e.numero}{e.comp ? " - " + e.comp : ""}<br />{e.bairro} · {e.cidade}/{e.uf} · CEP {String(e.cep || "").replace(/(\d{5})(\d{3})/, "$1-$2")}</p>
        {p.frete && <p style={{ color: "var(--ink3)", marginTop: 8 }}>{p.frete.nome}: prazo estimado de {p.frete.prazo}, a partir da confirmação do pagamento.</p>}</div>
      <div className="panel"><h2>Rastreio</h2>
        {p.rastreio ? <><p style={{ font: "700 16px var(--m)", marginBottom: 10 }}>{p.rastreio}</p>{ev.map((v, i) => <p key={i} style={{ fontSize: 14, marginBottom: 8 }}>{dataHora(v.quando)} · {v.descricao}{v.local ? ` (${v.local})` : ""}</p>)}
          <button className="btn btn--light btn--sm" onClick={() => { window.open(CORREIOS, "_blank", "noopener"); navigator.clipboard && navigator.clipboard.writeText(p.rastreio).catch(() => {}); }}>Acompanhar nos Correios</button><p style={{ fontSize: 13, color: "var(--ink3)", marginTop: 8 }}>O código é copiado: cole no site dos Correios.</p></>
          : <p style={{ color: "var(--ink3)" }}>A loja envia o código dos Correios quando postar o pedido.</p>}</div>
      <a className="btn btn--light" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${WHATS_NUM}?text=${encodeURIComponent(`Olá! Tenho uma dúvida sobre o pedido ${p.id}.`)}`}>Falar com a loja no WhatsApp</a>
    </div></div>
  );
}

export function Pedidos() {
  const S = useLoja(), [l, setL] = useState(null), [er, setEr] = useState("");
  useEffect(() => { document.title = "Meus pedidos · MjStore"; (async () => {
    let conta = []; try { if (S.sessao.tipo === "cliente") conta = await api.get("/api/conta/pedidos"); } catch (e) { setEr(e.message); }
    const ja = new Set(conta.map((x) => x.id));
    const rs = await Promise.allSettled(S.pedidosLocais.filter((x) => !ja.has(x.id)).map((x) => api.get(`/api/pedidos/${encodeURIComponent(x.id)}`, { auth: false, headers: { "X-Pedido-Token": x.token } }).then((r) => ({ ...r, token: x.token }))));
    setL([...conta, ...rs.filter((r) => r.status === "fulfilled").map((r) => r.value)].sort((a, b) => String(b.criado).localeCompare(String(a.criado))));
  })(); }, [S.sessao.tipo]);
  return (
    <div className="wrap page"><div className="narrow"><div className="page__h"><h1>Meus pedidos</h1></div>
      {er && <div className="msg msg--err">{er}</div>}
      {l === null ? <div className="load"><div className="ball" /></div> : l.length === 0 ? <div className="empty"><h2>Nenhum pedido ainda</h2><p>Quando você comprar, o pedido aparece aqui. Se comprou em outro navegador, entre na sua conta.</p><Link className="btn btn--gold" to="/camisas">Ver camisas</Link></div> :
        l.map((o, i) => <motion.div key={o.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .05 }}><Link className="panel" style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 14, alignItems: "center" }} to={`/pedido/${encodeURIComponent(o.id)}${o.token ? "?token=" + encodeURIComponent(o.token) : ""}`}>
          <div><b>{o.id}</b><br /><small style={{ color: "var(--ink3)" }}>{dataHora(o.criado)}</small></div><span className="chip" style={{ background: o.status === "cancelado" ? "#fde8e8" : o.status === "aguardando" ? "var(--gold)" : "#e6f4ea", borderColor: "transparent" }}>{stTxt(o.status)}</span><b>{brl(o.total)}</b></Link></motion.div>)}
    </div></div>
  );
}

export function Rastreio() {
  const S = useLoja(), [cod, setCod] = useState(""), [todos, setTodos] = useState([]), RE = /^[A-Z]{2}\d{9}[A-Z]{2}$/;
  useEffect(() => { document.title = "Rastrear pedido · MjStore"; (async () => {
    const rs = await Promise.allSettled(S.pedidosLocais.map((x) => api.get(`/api/pedidos/${encodeURIComponent(x.id)}`, { auth: false, headers: { "X-Pedido-Token": x.token } }).then((r) => ({ ...r, token: x.token }))));
    let conta = []; try { if (S.sessao.tipo === "cliente") conta = await api.get("/api/conta/pedidos"); } catch (e) {}
    setTodos([...conta, ...rs.filter((r) => r.status === "fulfilled").map((r) => r.value)].filter((o) => o.rastreio));
  })(); }, [S.sessao.tipo]);
  return (
    <div className="wrap page"><div className="narrow"><div className="page__h"><h1>Rastrear pedido</h1><p>Quando a loja posta o seu pedido, o código dos Correios aparece aqui e no e-mail.</p></div>
      {todos.length ? todos.map((o) => <Link key={o.id} className="panel" style={{ display: "block" }} to={`/pedido/${encodeURIComponent(o.id)}${o.token ? "?token=" + encodeURIComponent(o.token) : ""}`}><b>Pedido {o.id}</b><br /><small style={{ fontFamily: "var(--m)" }}>{o.rastreio}</small></Link>) : <p style={{ color: "var(--ink3)" }}>Nenhum pedido seu tem código de rastreio ainda.</p>}
      <div className="panel" style={{ marginTop: 22 }}><h2>Tem um código?</h2>
        <label className="field"><span>Código de rastreio</span><input value={cod} onChange={(e) => setCod(e.target.value.toUpperCase().replace(/\s/g, "").slice(0, 13))} placeholder="AB123456789BR" maxLength={13} autoComplete="off" /></label>
        {cod.length === 13 && !RE.test(cod) && <div className="msg msg--err">Código fora do formato dos Correios.</div>}
        <button className="btn" disabled={!RE.test(cod)} onClick={() => { window.open(CORREIOS, "_blank", "noopener"); navigator.clipboard && navigator.clipboard.writeText(cod).catch(() => {}); }}>Copiar código e abrir os Correios</button></div>
    </div></div>
  );
}
