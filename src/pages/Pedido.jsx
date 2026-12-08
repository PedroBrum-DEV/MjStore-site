import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useLoja, STATUS, stTxt, tokenLocal, lembrarPedido, toast } from "../store.js";
import { api } from "../api.js";
import { brl, dataHora } from "../ui.js";
import { WHATS_NUM } from "../config.js";

const CORREIOS = "https://rastreamento.correios.com.br/app/index.php";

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
  const [p, setP] = useState(null), [tk, setTk] = useState(""), [er, setEr] = useState(""), [info, setInfo] = useState(null), [ev, setEv] = useState([]), [troca, setTroca] = useState(""), pRef = useRef(null);
  useEffect(() => { document.title = `Pedido ${id} · MjStore`; let vivo = true; buscar(S, id, sp.get("token")).then((r) => { if (vivo) { setP(r.p); setTk(r.tk || r.p.token || ""); const t = sp.get("token"); if (t) { lembrarPedido(id, t); nav(`/pedido/${encodeURIComponent(id)}`, { replace: true }); } } }).catch((e) => vivo && setEr(e.message)); return () => { vivo = false; }; }, [id, S.sessao.pronta]);
  pRef.current = p;
  // Volta da InfinitePay: confere o pagamento na hora (o aviso da InfinitePay também confirma sozinho, em segundos).
  const [volta] = useState(() => ({ ok: sp.get("retorno") === "infinitepay" && !!sp.get("transaction_nsu") && !!sp.get("slug"), tx: sp.get("transaction_nsu"), slug: sp.get("slug") }));
  const conferido = useRef(false);
  useEffect(() => {
    if (!p || !volta.ok || conferido.current || p.status !== "aguardando" || !tk) return; conferido.current = true;
    api.post(`/api/pedidos/${encodeURIComponent(p.id)}/infinitepay`, { transaction_nsu: volta.tx, slug: volta.slug }, { auth: false, headers: { "X-Pedido-Token": tk } })
      .then((r) => { if (r.pedido) setP(r.pedido); if (r.pago) toast("Pagamento confirmado!"); else setInfo({ ok: true, m: "Estamos aguardando a confirmação da InfinitePay. Esta página atualiza sozinha." }); })
      .catch(() => setInfo({ ok: true, m: "Estamos aguardando a confirmação da InfinitePay. Esta página atualiza sozinha." }));
  }, [p && p.id, tk]);
  const ipInfo = (p && p.pagamento_info) || {}, metodo = ipInfo.metodo === "cartao" ? "cartao" : "pix";
  // Troca Pix ↔ cartão: a loja gera o link da InfinitePay só com a forma escolhida.
  const trocar = async (m, forcar) => {
    if (!p || (!forcar && m === metodo && ipInfo.link)) return; setTroca(m); setInfo(null);
    try { const n = await api.post(`/api/pedidos/${encodeURIComponent(p.id)}/pagamento`, { metodo: m }, { auth: false, headers: tk ? { "X-Pedido-Token": tk } : {} }); setP(n); }
    catch (x) { setInfo({ ok: false, m: x.message || "Não conseguimos abrir o pagamento agora. Tente de novo em instantes." }); }
    setTroca("");
  };
  const formaPaga = ipInfo.forma === "pix" ? "Pix" : ipInfo.forma === "credit_card" ? `Cartão${ipInfo.parcelas > 1 ? ` em ${ipInfo.parcelas}x` : ""}` : null;
  useEffect(() => { if (!p || p.status !== "aguardando") return; const i = setInterval(async () => { try { const n = await buscar(S, id, tk); if (n.p.status !== pRef.current.status) { setP(n.p); toast("Pagamento confirmado!"); } } catch (e) {} }, 10000); return () => clearInterval(i); }, [p && p.status, tk]);
  useEffect(() => { if (!p || !p.rastreio) return; api.get(`/api/pedidos/${encodeURIComponent(p.id)}/rastreio`, { auth: false, headers: tk ? { "X-Pedido-Token": tk } : {} }).then((x) => setEv((x.rastreio || {}).eventos || [])).catch(() => {}); }, [p && p.rastreio]);
  if (er) return <div className="wrap page empty"><h2>Pedido não encontrado</h2><p>{er}</p><Link className="btn" to="/pedidos">Meus pedidos</Link></div>;
  if (!p) return <div className="load"><div className="ball" /></div>;
  const idx = STATUS.findIndex((x) => x[0] === p.status), canc = p.status === "cancelado", c = p.calculo || {}, e = p.endereco || {}, ag = p.status === "aguardando";
  return (
    <div className="wrap page"><div className="narrow">
      <div className="page__h"><h1>Pedido {p.id}</h1><p>{dataHora(p.criado)} · {formaPaga || (ipInfo.metodo === "cartao" ? "Cartão de crédito" : ipInfo.metodo === "pix" ? "Pix" : "Pix ou cartão")}</p></div>
      {canc && <div className="msg msg--err"><b>Pedido cancelado.</b></div>}
      {ag && (
        <motion.div className="ipbox" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
          <div className="ipbox__h"><span className="ipbox__lock" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" /></svg></span><div><b>Falta só pagar</b><small>Pagamento seguro pela InfinitePay</small></div></div>
          <div className="ipbox__op" role="radiogroup" aria-label="Forma de pagamento">
            {[["pix", "Pix", p.calculo && p.calculo.total_pix != null ? p.calculo.total_pix : p.total, `${S.loja.pix_desconto_pct || 10}% de desconto · aprovação na hora`], ["cartao", "Cartão de crédito", p.total, `em até 12x de ${brl(Number(p.total) / 12)}`]].map(([m, t, v, sub]) =>
              <button type="button" role="radio" aria-checked={metodo === m} key={m} className={"ipbox__m" + (metodo === m ? " on" : "")} disabled={!!troca} onClick={() => trocar(m)}><span>{t}</span><b>{brl(v)}</b><small>{sub}</small></button>)}
          </div>
          {troca ? <button className="btn btn--gold btn--block ipbox__go" disabled>Preparando o pagamento…</button>
            : ipInfo.link ? <a className="btn btn--gold btn--block ipbox__go" href={ipInfo.link}>{metodo === "cartao" ? "Pagar com cartão" : "Pagar com Pix"}</a>
            : <button className="btn btn--gold btn--block ipbox__go" onClick={() => trocar(metodo, true)}>Abrir o pagamento</button>}
          <p className="ipbox__f">O pedido é confirmado sozinho assim que o pagamento é aprovado, sem precisar mandar comprovante.{p.expira_em ? <> Se não for pago até <b>{dataHora(p.expira_em)}</b>, ele é cancelado.</> : null}</p>
        </motion.div>)}
      {info && <div className={"msg " + (info.ok ? "msg--ok" : "msg--err")} role="status">{info.m}</div>}
      {!canc && <ol className="steps"><motion.div className="steps__fill" initial={{ height: 0 }} animate={{ height: `${Math.max(0, idx) * (100 / (STATUS.length - 1)) * .86}%` }} transition={{ duration: 1, ease: [.2, .8, .2, 1] }} />
        {STATUS.map(([k, l], i) => { const h = (p.historico || []).find((x) => x.status === k); return <li key={k} className={i <= idx ? "on" : ""}><span>{l}</span>{h && <small>{dataHora(h.quando)}</small>}</li>; })}</ol>}
      <div className="panel"><h2>Itens</h2>
        {(p.itens || []).map((x, i) => <div className="row" key={i} style={{ padding: "4px 0" }}><span>{x.qtd}x {/^Conjunto/.test(x.nome || "") ? x.nome : `Camisa ${x.nome}`} ({x.tamanho})</span><span>{brl(x.preco_unit * x.qtd)}</span></div>)}
        <div className="sum"><div><span>Subtotal</span><span>{brl(c.subtotal)}</span></div>{ipInfo.forma === "pix" && ipInfo.valor_pago != null && Number(c.total) > Number(p.total) && <div><span>Desconto no Pix</span><span>-{brl(Number(c.total) - Number(p.total))}</span></div>}{Number(c.desconto_cupom) > 0 && <div><span>Cupom {p.cupom || ""}</span><span>-{brl(c.desconto_cupom)}</span></div>}<div><span>Frete {(p.frete || {}).nome || ""}</span><span>{Number(c.frete) ? brl(c.frete) : "Grátis"}</span></div><div className="tot"><span>Total</span><span>{brl(p.total)}</span></div></div></div>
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
