import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, animate } from "framer-motion";
import { useLoja, toast, aplicarCupom, linhas } from "../store.js";
import { tokenCliente, renovarCliente } from "../api.js";
import { ext } from "../engaja.js";
import { brl } from "../ui.js";
import { NIVEIS, nivelDe } from "../pontos.js";
import Confirmar from "../components/Confirmar.jsx";

async function comoCliente(rota, op = {}) {
  try { return await ext(rota, { ...op, token: tokenCliente() }); }
  catch (e) { if (e.status === 401 && (await renovarCliente())) return ext(rota, { ...op, token: tokenCliente() }); throw e; }
}
const pts = (n) => Number(n || 0).toLocaleString("pt-BR");
const data = (d) => (d ? new Date(d + (String(d).length === 10 ? "T12:00:00" : "")).toLocaleDateString("pt-BR") : "");
const copiar = (t) => { try { navigator.clipboard.writeText(t).then(() => toast("Cupom copiado")).catch(() => toast(t)); } catch (e) { toast(t); } };

const ICONES = {
  cupom: <svg viewBox="0 0 24 24"><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z" /><path d="M9.5 9.5h.01M14.5 14.5h.01M15 9l-6 6" /></svg>,
  frete: <svg viewBox="0 0 24 24"><path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z" /><circle cx="6.5" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></svg>,
  pct: <svg viewBox="0 0 24 24"><circle cx="7" cy="7" r="2.5" /><circle cx="17" cy="17" r="2.5" /><path d="M19 5 5 19" /></svg>,
  camisa: <svg viewBox="0 0 24 24"><path d="m8 3-5 3 2 5 2-1v11h10V10l2 1 2-5-5-3c0 1.7-1.8 3-4 3S8 4.7 8 3Z" /></svg>,
  conjunto: <svg viewBox="0 0 24 24"><path d="m8 2-4 2.5 1.5 4 1.5-.8V12h10V7.7l1.5.8 1.5-4L16 2c0 1.4-1.8 2.5-4 2.5S8 3.4 8 2ZM7 13h10l-1 9h-3l-1-6-1 6H8z" /></svg>,
  presente: <svg viewBox="0 0 24 24"><path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7S10 2.5 7.5 3.5 9 7 12 7Zm0 0s2-4.5 4.5-3.5S15 7 12 7Z" /></svg>,
};
const valorDe = (p) => (p.tipo === "fr" ? "Frete grátis" : p.tipo === "pct" ? `${Number(p.valor)}% off` : brl(p.valor));

// Exemplo para quem ainda não entrou (o catálogo real vem do servidor).
function useDados(logado) {
  const [premios, setPremios] = useState(null), [d, setD] = useState(null), [er, setEr] = useState("");
  const carregar = async () => {
    try {
      const [pr, fd] = await Promise.all([ext("/premios"), logado ? comoCliente("/cliente/fidelidade") : Promise.resolve(null)]);
      setPremios(pr.premios || []); setD(fd); setEr("");
    } catch (e) { setEr(e.message); }
  };
  useEffect(() => { carregar(); }, [logado]);
  return { premios, d, er, carregar };
}

function Contador({ n }) {
  const [v, setV] = useState(0);
  useEffect(() => { const c = animate(0, n, { duration: 1.1, ease: [.22, 1, .36, 1], onUpdate: (x) => setV(Math.round(x)) }); return () => c.stop(); }, [n]);
  return <>{pts(v)}</>;
}

export default function Pontos() {
  const S = useLoja(), nav = useNavigate(), logado = S.sessao.tipo === "cliente";
  const { premios, d, er, carregar } = useDados(logado);
  const [esc, setEsc] = useState(null), [busy, setBusy] = useState(false), [ganho, setGanho] = useState(null);
  useEffect(() => { document.title = "Resgatar pontos · MjStore"; }, []);
  const p = (d && d.pontos) || {}, saldo = p.saldo || 0, nv = nivelDe(p.ganhos || 0);
  const resgatar = async () => {
    if (!esc || busy) return; setBusy(true);
    try { const r = await comoCliente("/cliente/resgatar", { method: "POST", body: { premio: esc.id } }); setGanho({ ...r, p: esc }); setEsc(null); await carregar(); }
    catch (e) { toast(e.message); }
    setBusy(false);
  };
  const usarAgora = async () => { const c = ganho.cupom; setGanho(null); if (linhas().length) { const r = await aplicarCupom(c); toast(r.ok ? "Cupom aplicado na sacola" : r.m); nav("/sacola"); } else { copiar(c); nav("/camisas"); } };
  const cupons = p.resgates || [];
  return (
    <div className="wrap page pts">
      <motion.section className="pts__hero" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5, ease: [.22, 1, .36, 1] }}>
        <div className="pts__hero-t">
          <span className="pts__tag">Programa de pontos</span>
          <h1>Troque seus pontos<br />por prêmios</h1>
          <p>Cada R$ 1 em pedidos pagos vira 1 ponto. Junte e troque por desconto, frete grátis ou até uma camisa.</p>
        </div>
        {logado ? (
          <div className="pts__saldo">
            <small>Seu saldo</small>
            <b>{d ? <Contador n={saldo} /> : "…"}<span> pts</span></b>
            <div className="pts__nv"><span className={"pts__chip pts__chip--" + nv.atual.id}>{nv.atual.nome}</span>{nv.prox ? <small>Faltam {pts(nv.falta)} pts para {nv.prox.nome}</small> : <small>Nível máximo</small>}</div>
            <div className="pts__bar" aria-hidden="true"><motion.i initial={{ width: 0 }} animate={{ width: `${nv.pct}%` }} transition={{ duration: 1, delay: .2 }} /></div>
          </div>
        ) : (
          <div className="pts__saldo pts__saldo--off">
            <b>Entre para ver o seu saldo</b>
            <p>Os pontos aparecem na sua conta assim que o pagamento do pedido é aprovado.</p>
            <Link className="btn btn--gold" to="/conta">Entrar ou criar conta</Link>
          </div>
        )}
      </motion.section>

      {er && <div className="msg msg--err" role="alert">{er}</div>}

      <section className="pts__sec">
        <div className="pts__h"><h2>Prêmios</h2>{logado && d && <span>{saldo >= 100 ? "Você já pode resgatar" : `Faltam ${pts(100 - saldo)} pts para o primeiro prêmio`}</span>}</div>
        {!premios ? <div className="pts__grid">{[0, 1, 2, 3].map((i) => <div key={i} className="pts__card pts__card--sk" />)}</div> :
          <div className="pts__grid">
            {premios.map((x, i) => {
              const pode = logado && d && saldo >= x.pontos, pct = Math.min(100, (saldo / x.pontos) * 100);
              return (
                <motion.article key={x.id} className={"pts__card" + (x.destaque ? " pts__card--d" : "") + (pode ? " ok" : "")} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: i * .06, duration: .4 }}>
                  {x.destaque && <span className="pts__fav">Mais vantajoso</span>}
                  <span className="pts__ic" aria-hidden="true">{ICONES[x.icone] || ICONES.cupom}</span>
                  <div className="pts__val">{valorDe(x)}</div>
                  <h3>{x.nome}</h3>
                  <p>{x.descricao}</p>
                  <div className="pts__custo"><b>{pts(x.pontos)}</b> pts</div>
                  {logado && d && !pode && <div className="pts__falta"><div className="pts__bar pts__bar--s"><i style={{ width: `${pct}%` }} /></div><small>Faltam {pts(x.pontos - saldo)} pts</small></div>}
                  {logado ? <button className={"btn btn--block " + (pode ? "btn--gold" : "btn--light")} disabled={!pode} onClick={() => setEsc(x)}>{pode ? "Resgatar" : "Faltam pontos"}</button>
                    : <Link className="btn btn--light btn--block" to="/conta">Entre para resgatar</Link>}
                </motion.article>
              );
            })}
          </div>}
      </section>

      {logado && cupons.length > 0 && (
        <section className="pts__sec">
          <div className="pts__h"><h2>Meus cupons</h2><span>Use na sacola, no campo de cupom</span></div>
          <div className="pts__cups">
            {cupons.map((c) => { const st = c.usado ? "usado" : c.vencido ? "vencido" : "ativo"; return (
              <div key={c.cupom} className={"pts__cup pts__cup--" + st}>
                <div><b>{c.nome || brl(c.pontos / 10) + " de desconto"}</b><small>{pts(c.pontos)} pts · {st === "ativo" ? (c.ate ? `vale até ${data(c.ate)}` : "ativo") : st === "usado" ? "já usado" : "venceu"}</small></div>
                <code>{c.cupom}</code>
                {st === "ativo" ? <button className="btn btn--sm btn--light" onClick={() => copiar(c.cupom)}>Copiar</button> : <span className="pts__st">{st}</span>}
              </div>); })}
          </div>
        </section>
      )}

      <section className="pts__sec">
        <div className="pts__h"><h2>Como ganhar mais pontos</h2></div>
        <div className="pts__como">
          <div><span>01</span><b>Compre</b><p>Cada R$ 1 em pedidos pagos vira 1 ponto. Os pontos entram quando o pagamento é aprovado.</p></div>
          <div><span>02</span><b>Indique amigos</b><p>Seu amigo ganha 10% na primeira compra e você ganha R$ 20 quando o pedido dele for pago.</p>{logado && <Link to="/conta?sec=ind">Pegar meu cupom de indicação →</Link>}</div>
          <div><span>03</span><b>Suba de nível</b><p>{NIVEIS.map((n) => `${n.nome} (${pts(n.min)}+)`).join(" · ")}. Quanto mais você compra, mais alto o nível.</p></div>
        </div>
      </section>

      {logado && (p.historico || []).length > 0 && (
        <section className="pts__sec">
          <details className="pts__hist"><summary>Extrato de pontos <span>{pts(p.ganhos)} ganhos · {pts(p.usados)} usados</span></summary>
            {p.historico.map((h) => <div key={h.pedido}><span>Pedido {h.pedido}</span><small>{data(String(h.quando).slice(0, 10))}</small><b>+{pts(h.pontos)}</b></div>)}
            {cupons.map((c) => <div key={"r" + c.cupom}><span>Resgate: {c.nome || "cupom"}</span><small>{data(String(c.quando).slice(0, 10))}</small><b className="neg">−{pts(c.pontos)}</b></div>)}
          </details>
        </section>
      )}

      <Confirmar aberto={!!esc} titulo={esc ? `Resgatar ${esc.nome}?` : ""} ocupado={busy} confirmar="Sim, resgatar" onConfirmar={resgatar} onFechar={() => setEsc(null)}
        icone={esc ? ICONES[esc.icone] || ICONES.cupom : null}
        texto={esc ? `Vamos usar ${pts(esc.pontos)} dos seus ${pts(saldo)} pontos. Você recebe um cupom de uso único, válido por ${esc.validade_dias || 90} dias.${Number(esc.minimo) > 0 ? ` Vale em compras a partir de ${brl(esc.minimo)}.` : ""}` : ""}>
        {esc && <p className="cfm__res">Saldo depois do resgate: <b>{pts(saldo - esc.pontos)} pts</b></p>}
      </Confirmar>

      <Confirmar aberto={!!ganho} titulo="Prêmio resgatado!" confirmar={linhas().length ? "Usar na sacola" : "Escolher camisa"} cancelar="Fechar" onConfirmar={usarAgora} onFechar={() => setGanho(null)}
        icone={<svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7" /></svg>}
        texto={ganho ? `${ganho.p.nome}. Use o código abaixo no campo de cupom da sacola${ganho.ate ? `, até ${data(ganho.ate)}` : ""}.` : ""}>
        {ganho && <button className="cfm__cod" onClick={() => copiar(ganho.cupom)}><code>{ganho.cupom}</code><small>Toque para copiar</small></button>}
      </Confirmar>
    </div>
  );
}
