import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLoja, linhas, subtotal, rm, limparSacola, aplicarCupom, lembrarPedido, evento, carregarConta, S as ESTADO } from "../store.js";
import { api } from "../api.js";
import { salvarCarrinho } from "../engaja.js";
import Arte from "../components/Arte.jsx";
import EscolhaPagamento from "../components/EscolhaPagamento.jsx";
import { nomeProduto, brl, soDigitos, cepValido, fmtCep, fmtTel, telDigitos, emailOk, aleatorio } from "../ui.js";

const Campo = ({ id, rotulo, v, set, erro, ...r }) => <label className="field"><span>{rotulo}</span><input id={id} name={id} value={v} onChange={(e) => set(id, e.target.value)} aria-invalid={erro ? "true" : undefined} aria-describedby={erro ? id + "-e" : undefined} {...r} />{erro && <small className="field__e" id={id + "-e"} role="alert">{erro}</small>}</label>;

const LOJA_END = "Rua Guilherme Vokurka, 181 - Jardim Piracuama, São Paulo - SP, 05763-410";
const enderecoLoja = () => (ESTADO.loja && ESTADO.loja.endereco_loja) || LOJA_END;
const precoEntrega = (o) => o.id === "uber" ? "Pago na Uber" : Number(o.valor) ? brl(o.valor) : "Grátis";

export default function Checkout() {
  const S = useLoja(), nav = useNavigate(), ls = linhas();
  const [metodo, setMetodo] = useState(() => { try { return localStorage.getItem("mj:metodo") === "cartao" ? "cartao" : "pix"; } catch (e) { return "pix"; } });
  useEffect(() => { try { localStorage.setItem("mj:metodo", metodo); } catch (e) {} }, [metodo]);
  const [f, setF] = useState(() => ({ ...ESTADO.form })), [ops, setOps] = useState([]), [sel, setSel] = useState(""), [sim, setSim] = useState(null), [simErr, setSimErr] = useState(""), [frErr, setFrErr] = useState(""), [frLoad, setFrLoad] = useState(false);
  const [tocou, setTocou] = useState({}), [cupom, setCupom] = useState(""), [cpMsg, setCpMsg] = useState(null), [aceito, setAceito] = useState(!!ESTADO.aceito), [erro, setErro] = useState(""), [busy, setBusy] = useState(false);
  const idem = useRef({ p: "", k: "" }), erroRef = useRef(null);
  const set = (k, v) => setF((o) => { const n = { ...o, [k]: k === "cep" ? fmtCep(v) : k === "tel" ? fmtTel(v) : k === "uf" ? v.toUpperCase().slice(0, 2) : v }; Object.assign(ESTADO.form, n); return n; });
  useEffect(() => { ESTADO.aceito = aceito; }, [aceito]);
  useEffect(() => { document.title = "Finalizar compra · MjStore"; if (S.conta && !f.nome && !f.email && !f.cep) { const e = (S.conta.enderecos || [])[0] || {}; setF((o) => ({ ...o, nome: S.conta.nome || "", email: S.conta.email || "", tel: fmtTel(S.conta.telefone || ""), cep: fmtCep(e.cep || ""), rua: e.rua || "", numero: e.numero || "", comp: e.comp || "", bairro: e.bairro || "", cidade: e.cidade || "", uf: e.uf || "" })); } }, [S.conta]);
  const itens = useMemo(() => ls.map((l) => ({ produto: l.id, tamanho: l.size, qtd: l.q })), [S.cart, S.byId]);
  const cupomCode = S.cp ? S.cp.code : "";
  // CEP → endereço
  useEffect(() => { const d = soDigitos(f.cep); if (d.length !== 8) return; let vivo = true; api.get(`/api/cep/${d}`, { auth: false }).then((r) => { if (vivo) setF((o) => ({ ...o, rua: r.rua || o.rua, bairro: r.bairro || o.bairro, cidade: r.cidade || o.cidade, uf: r.uf || o.uf })); }).catch(() => {}); return () => { vivo = false; }; }, [soDigitos(f.cep)]);
  // frete
  useEffect(() => {
    if (!cepValido(f.cep) || !itens.length) { setOps([]); setSel(""); setFrErr(""); setSim(null); return; }
    let vivo = true; setFrLoad(true); setFrErr("");
    const t = setTimeout(async () => { try { const r = await api.post("/api/frete", { cep: soDigitos(f.cep), itens: itens.map(({ produto, qtd }) => ({ produto, qtd })), cupom: cupomCode }, { auth: false }); if (!vivo) return; setOps(r.opcoes); setSel((s) => (r.opcoes.some((o) => o.id === s) ? s : (r.opcoes[0] || {}).id || "")); } catch (e) { if (vivo) { setOps([]); setSel(""); setFrErr(e.message); } } if (vivo) setFrLoad(false); }, 300);
    return () => { vivo = false; clearTimeout(t); };
  }, [soDigitos(f.cep), JSON.stringify(itens), cupomCode]);
  // simulação (totais)
  useEffect(() => {
    if (!sel || !itens.length) { setSim(null); setSimErr(""); return; } let vivo = true;
    const t = setTimeout(async () => { try { const r = await api.post("/api/pedidos/simular", { itens, pagamento: "infinitepay", cupom: cupomCode, cep: soDigitos(f.cep), servico: sel }, { auth: false }); if (vivo) { setSim(r); setSimErr(""); } } catch (e) { if (vivo) { setSim(null); setSimErr(e.message); } } }, 200);
    return () => { vivo = false; clearTimeout(t); };
  }, [sel, JSON.stringify(itens), cupomCode]);

  useEffect(() => { if (cepValido(f.cep) && f.rua && !f.numero && document.activeElement && document.activeElement.id === "cep") { const n = document.getElementById("numero"); n && n.focus(); } }, [f.rua]);   // Occam: o endereço veio do CEP, o próximo passo é só o número
  // Lembrete de sacola: com o e-mail válido, a sacola fica salva; se o pedido não sair em 2 horas, mandamos um lembrete com 5% off.
  useEffect(() => { if (!emailOk(f.email) || !ls.length) return; const t = setTimeout(() => salvarCarrinho(f.email.trim().toLowerCase(), f.nome.trim(), ls.map((l) => ({ nome: (S.byId[l.id] || {}).n || "Camisa", tamanho: l.size, qtd: l.q }))), 1200); return () => clearTimeout(t); }, [f.email, f.nome, JSON.stringify(itens)]);
  if (!ls.length) return <div className="wrap page empty"><h2>Sua sacola está vazia</h2><p>Escolha uma camisa para começar.</p><Link className="btn btn--gold" to="/camisas">Ver camisas</Link></div>;
  const ok1 = f.nome.trim().length >= 3 && emailOk(f.email) && telDigitos(f.tel).length >= 10, ok2 = cepValido(f.cep) && !!f.rua.trim() && !!f.numero.trim() && !!f.bairro.trim() && !!f.cidade.trim() && f.uf.trim().length === 2 && !!sel, ok3 = aceito, feitas = [ok1, ok2, ok3].filter(Boolean).length;
  const problema = () => {
    if (f.nome.trim().length < 3) return "Informe o nome completo."; if (!emailOk(f.email)) return "Informe um e-mail válido.";
    const t = telDigitos(f.tel); if (t.length < 10 || t.length > 11) return "Informe o telefone com DDD.";
    if (!cepValido(f.cep) || !ops.length) return "Informe um CEP válido para calcular o frete.";
    if (!f.rua.trim() || !f.numero.trim() || !f.bairro.trim() || !f.cidade.trim() || f.uf.trim().length !== 2) return "Complete o endereço de entrega.";
    if (!sel) return "Escolha a forma de entrega."; if (simErr) return simErr; if (!aceito) return "Aceite os Termos de uso e a Política de privacidade para continuar."; return "";
  };
  const mostrar = (m) => { setErro(m); if (m) setTimeout(() => erroRef.current && erroRef.current.scrollIntoView({ block: "center", behavior: "smooth" }), 50); };
  const ip = !!(S.loja && S.loja.infinitepay);
  const tPix = sim ? Number(sim.total_pix != null ? sim.total_pix : sim.total) : null, tCartao = sim ? Number(sim.total) : null, dPix = sim ? Number(sim.desconto_pix_link != null ? sim.desconto_pix_link : sim.desconto_pix || 0) : 0;
  const pagar = async () => {
    if (busy) return; if (!ip) return mostrar("O pagamento online está em manutenção. Tente de novo em alguns minutos."); const pb = problema(); if (pb) return mostrar(pb); mostrar(""); setBusy(true);
    const endereco = { cep: soDigitos(f.cep), rua: f.rua.trim(), numero: f.numero.trim(), comp: f.comp.trim(), bairro: f.bairro.trim(), cidade: f.cidade.trim(), uf: f.uf.trim().toUpperCase() };
    const payload = { itens, pagamento: "infinitepay", metodo, cupom: cupomCode, frete: { servico: sel }, cliente: { nome: f.nome.trim(), email: f.email.trim().toLowerCase(), tel: telDigitos(f.tel) }, endereco };
    const ps = JSON.stringify(payload); if (idem.current.p !== ps) idem.current = { p: ps, k: "mj-" + aleatorio().replace(/-/g, "") };   // mesmo pedido = mesma chave: toque duplo não gera dois pedidos
    try {
      evento(metodo === "pix" ? "escolheu_pix" : "escolheu_cartao");
      const r = await api.post("/api/pedidos", payload, { headers: { "Idempotency-Key": idem.current.k } });
      lembrarPedido(r.id, r.token);
      if (S.sessao.tipo === "cliente") api.post("/api/conta/enderecos", { ...endereco, rotulo: "" }).catch(() => {});
      evento("pedido_criado"); limparSacola();
      const link = r.pagamento_info && r.pagamento_info.link;
      if (link && /^https:\/\/([a-z0-9-]+\.)*infinitepay\.io\//i.test(link)) { window.location.assign(link); return; }   // vai direto para a página de pagamento
      nav(`/pedido/${encodeURIComponent(r.id)}?token=${encodeURIComponent(r.token)}`, { replace: true });
    } catch (e) { mostrar(e.message); setBusy(false); }
  };
  const tot = (
    <div className="sum">
      <div><span>Subtotal</span><span>{brl(sim ? sim.subtotal : subtotal())}</span></div>
      {metodo === "pix" && dPix > 0 && <div className="sum__pix"><span>Desconto no Pix</span><span>-{brl(dPix)}</span></div>}
      {sim && Number(sim.desconto_cupom) > 0 && <div><span>Cupom {cupomCode}</span><span>-{brl(sim.desconto_cupom)}</span></div>}
      <div><span>{sim && sim.entrega ? ((sim.entrega.id === "uber" || sim.entrega.id === "retirada") ? "Entrega " : "Frete ") + sim.entrega.nome : "Frete"}</span><span>{sim ? (Number(sim.frete) ? brl(sim.frete) : sim.entrega && sim.entrega.id === "uber" ? "Pago na Uber" : "Grátis") : "Informe o CEP"}</span></div>
      <div className="tot"><span>{metodo === "pix" ? "Total no Pix" : "Total no cartão"}</span><span>{sim ? brl(metodo === "pix" ? tPix : tCartao) : "—"}</span></div>
      {sim && metodo === "cartao" && <div className="sum__cartao"><span>ou 12x de</span><span>{brl(tCartao / 12)}</span></div>}
    </div>);
  return (
    <div className="wrap page">
      <div className="page__h"><h1>Finalizar compra</h1><p>Pix com desconto ou cartão em até 12x. O pedido é confirmado sozinho quando o pagamento é aprovado.</p></div>
      <div className="prog" role="status"><ol className="prog__st">{[["Sacola", true], ["Dados", ok1], ["Entrega", ok2], ["Pagamento", ok3]].map(([l, on]) => <li key={l} className={on ? "on" : ""}><i>{on ? "✓" : ""}</i>{l}</li>)}</ol><span>{feitas === 3 ? "Tudo pronto. É só ir para o pagamento." : feitas === 2 ? "Falta só mais uma etapa." : "Leva cerca de 1 minuto."}</span></div>
      <div className="co">
        <div>
          <div className="panel"><h2><i className={ok1 ? "ok" : ""}>{ok1 ? "✓" : "1"}</i>Seus dados</h2>
            <Campo id="nome" rotulo="Nome completo" v={f.nome} set={set} autoComplete="name" />
            <div className="g2"><Campo id="email" onBlur={() => setTocou((o) => ({ ...o, email: true }))} erro={tocou.email && f.email && !emailOk(f.email) ? "Confira o e-mail: falta o @ ou o final, como .com." : ""} rotulo="E-mail" v={f.email} set={set} type="email" autoComplete="email" inputMode="email" /><Campo id="tel" onBlur={() => setTocou((o) => ({ ...o, tel: true }))} erro={tocou.tel && f.tel && (telDigitos(f.tel).length < 10) ? "Informe o telefone com DDD." : ""} rotulo="Telefone / WhatsApp" v={f.tel} set={set} autoComplete="tel" inputMode="tel" /></div><p className="ck__lemb">Se você não terminar agora, podemos mandar um lembrete da sua sacola para este e-mail (só uma vez).</p></div>
          <div className="panel"><h2><i className={ok2 ? "ok" : ""}>{ok2 ? "✓" : "2"}</i>Entrega</h2>
            <div className="g2"><Campo id="cep" onBlur={() => setTocou((o) => ({ ...o, cep: true }))} erro={tocou.cep && f.cep && !cepValido(f.cep) ? "O CEP tem 8 números." : ""} rotulo="CEP" v={f.cep} set={set} autoComplete="postal-code" inputMode="numeric" maxLength={9} /><span /></div>
            <Campo id="rua" rotulo="Rua" v={f.rua} set={set} autoComplete="address-line1" />
            <div className="g2"><Campo id="numero" rotulo="Número" v={f.numero} set={set} /><Campo id="comp" rotulo="Complemento (opcional)" v={f.comp} set={set} /></div>
            <div className="g2"><Campo id="bairro" rotulo="Bairro" v={f.bairro} set={set} /><Campo id="cidade" rotulo="Cidade" v={f.cidade} set={set} autoComplete="address-level2" /></div>
            <div className="g2"><Campo id="uf" rotulo="UF" v={f.uf} set={set} maxLength={2} /><span /></div>
            <div aria-live="polite">
              {frLoad ? <p style={{ color: "var(--ink3)" }}>Calculando o frete…</p> : frErr ? <div className="msg msg--err">{frErr}</div> : !ops.length ? <p style={{ color: "var(--ink3)" }}>Informe o CEP para ver as opções de entrega.</p> :
                <><span className="lbl">Forma de entrega</span>{ops.map((o) => <label key={o.id} className={"ship" + (o.id === "retirada" || o.id === "uber" ? " ship--local" : "")}><input type="radio" name="frete" checked={sel === o.id} onChange={() => setSel(o.id)} /><span><b>{o.nome}</b><small>{o.id === "retirada" || o.id === "uber" ? o.prazo : "Prazo: " + o.prazo}</small></span><em>{precoEntrega(o)}</em></label>)}
                {sel === "retirada" && <div className="ship__info"><b>Retirada na loja</b><p>{enderecoLoja()}</p><small>Depois do pagamento, separamos o pedido e avisamos por e-mail quando estiver pronto. Leve o número do pedido.</small></div>}
                {sel === "uber" && <div className="ship__info"><b>Como funciona a Uber Moto</b><ol><li>Pague o pedido aqui no site.</li><li>Na página do pedido, toque em <b>Chamar Uber Moto</b>: a coleta já vem na loja e a entrega no seu endereço.</li><li>Toque em <b>Enviar dados para a loja</b>: abre o WhatsApp com o número do pedido, o seu endereço e o da loja. Mande junto o nome do motorista e a placa.</li></ol><small>A corrida é paga por você direto no app da Uber. A loja não cobra nada a mais.</small></div>}</>}
            </div></div>
          <div className="panel"><h2><i className={ok3 ? "ok" : ""}>{ok3 ? "✓" : "3"}</i>Pagamento</h2>
            <EscolhaPagamento metodo={metodo} set={setMetodo} pix={tPix} cartao={tCartao} pct={(S.loja && S.loja.pix_desconto_pct) || 10} nome={f.nome} />
            {!ip && S.loja && <div className="msg msg--err" role="status">O pagamento online está em manutenção. Tente de novo em alguns minutos.</div>}
            <p className="ck__lemb pg__seg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" /></svg>{metodo === "pix" ? "Você paga o Pix na página segura da InfinitePay. O pedido é confirmado na hora, sem mandar comprovante." : "Você digita o cartão na página segura da InfinitePay: os dados do cartão não passam pela loja. Aprovou, o pedido é confirmado na hora."}</p></div>
        </div>
        <aside className="sticky"><div className="panel"><h2>Resumo</h2>
          {ls.map((l) => { const p = S.byId[l.id]; return <div className="mini" key={l.id + l.size}><div className="line__pic"><Arte p={p} /></div><div>{nomeProduto(p)}<br /><span className="line__m">Tam. {l.size} · Qtd {l.q}</span><br /><button className="line__x" onClick={() => rm(l.id, l.size)}>Remover</button></div><b>{brl(p.p * l.q)}</b></div>; })}
          <details className="resumo__cup" open={!!S.cp}><summary>Tem um cupom de desconto?</summary><div className="cupom"><input value={cupom} onChange={(e) => setCupom(e.target.value)} placeholder="Cupom de desconto" aria-label="Cupom de desconto" autoComplete="off" /><button className="btn btn--light btn--sm" onClick={async () => { const r = await aplicarCupom(cupom); setCpMsg(r); }}>Aplicar</button></div>
          {cpMsg && <div className={"msg " + (cpMsg.ok ? "msg--ok" : "msg--err")}>{cpMsg.ok ? "Cupom aplicado." : cpMsg.m}</div>}</details>
          {tot}
          <label className="check"><input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} /><span>Li e aceito os <Link to="/legal/termos" target="_blank">Termos de uso</Link> e a <Link to="/legal/privacidade" target="_blank">Política de privacidade</Link>.</span></label>
          {erro && <div className="msg msg--err" role="alert" ref={erroRef}>{erro}</div>}
          <button className="btn btn--gold btn--block" onClick={pagar} disabled={busy}>{busy ? "Abrindo o pagamento…" : metodo === "pix" ? "Pagar com Pix" : "Pagar com cartão"}</button>
        </div></aside>
      </div>
    </div>
  );
}
