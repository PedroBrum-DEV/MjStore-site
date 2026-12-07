import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLoja, linhas, subtotal, rm, limparSacola, aplicarCupom, lembrarPedido, evento, carregarConta, S as ESTADO } from "../store.js";
import { api } from "../api.js";
import { salvarCarrinho } from "../engaja.js";
import Arte from "../components/Arte.jsx";
import { brl, soDigitos, cepValido, fmtCep, fmtTel, telDigitos, emailOk, aleatorio } from "../ui.js";

const Campo = ({ id, rotulo, v, set, erro, ...r }) => <label className="field"><span>{rotulo}</span><input id={id} name={id} value={v} onChange={(e) => set(id, e.target.value)} aria-invalid={erro ? "true" : undefined} aria-describedby={erro ? id + "-e" : undefined} {...r} />{erro && <small className="field__e" id={id + "-e"} role="alert">{erro}</small>}</label>;

export default function Checkout() {
  const S = useLoja(), nav = useNavigate(), ls = linhas();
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
    const t = setTimeout(async () => { try { const r = await api.post("/api/pedidos/simular", { itens, pagamento: "pix", cupom: cupomCode, cep: soDigitos(f.cep), servico: sel }, { auth: false }); if (vivo) { setSim(r); setSimErr(""); } } catch (e) { if (vivo) { setSim(null); setSimErr(e.message); } } }, 200);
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
  const pagar = async () => {
    if (busy) return; const pb = problema(); if (pb) return mostrar(pb); mostrar(""); setBusy(true);
    const endereco = { cep: soDigitos(f.cep), rua: f.rua.trim(), numero: f.numero.trim(), comp: f.comp.trim(), bairro: f.bairro.trim(), cidade: f.cidade.trim(), uf: f.uf.trim().toUpperCase() };
    const payload = { itens, pagamento: "pix", cupom: cupomCode, frete: { servico: sel }, cliente: { nome: f.nome.trim(), email: f.email.trim().toLowerCase(), tel: telDigitos(f.tel) }, endereco };
    const ps = JSON.stringify(payload); if (idem.current.p !== ps) idem.current = { p: ps, k: "mj-" + aleatorio().replace(/-/g, "") };   // mesmo pedido = mesma chave: toque duplo não gera dois pedidos
    try {
      evento("escolheu_pix");
      const r = await api.post("/api/pedidos", payload, { headers: { "Idempotency-Key": idem.current.k } });
      lembrarPedido(r.id, r.token);
      if (S.sessao.tipo === "cliente") api.post("/api/conta/enderecos", { ...endereco, rotulo: "" }).catch(() => {});
      evento("pedido_criado"); limparSacola(); nav(`/pedido/${encodeURIComponent(r.id)}?token=${encodeURIComponent(r.token)}`, { replace: true });
    } catch (e) { mostrar(e.message); setBusy(false); }
  };
  const tot = (
    <div className="sum">
      <div><span>Subtotal</span><span>{brl(sim ? sim.subtotal : subtotal())}</span></div>
      {sim && Number(sim.desconto_pix) > 0 && <div><span>Desconto no Pix</span><span>-{brl(sim.desconto_pix)}</span></div>}
      {sim && Number(sim.desconto_cupom) > 0 && <div><span>Cupom {cupomCode}</span><span>-{brl(sim.desconto_cupom)}</span></div>}
      <div><span>{sim && sim.entrega ? "Frete " + sim.entrega.nome : "Frete"}</span><span>{sim ? (Number(sim.frete) ? brl(sim.frete) : "Grátis") : "Informe o CEP"}</span></div>
      <div className="tot"><span>Total</span><span>{sim ? brl(sim.total) : "—"}</span></div>
    </div>);
  return (
    <div className="wrap page">
      <div className="page__h"><h1>Finalizar compra</h1><p>Você paga no Pix e acompanha tudo pelo site.</p></div>
      <div className="prog" role="status"><ol className="prog__st">{[["Sacola", true], ["Dados", ok1], ["Entrega", ok2], ["Pagamento", ok3]].map(([l, on]) => <li key={l} className={on ? "on" : ""}><i>{on ? "✓" : ""}</i>{l}</li>)}</ol><span>{feitas === 3 ? "Tudo pronto. É só gerar o Pix." : feitas === 2 ? "Falta só mais uma etapa." : "Leva cerca de 1 minuto."}</span></div>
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
                <><span className="lbl">Forma de entrega</span>{ops.map((o) => <label key={o.id} className="ship"><input type="radio" name="frete" checked={sel === o.id} onChange={() => setSel(o.id)} /><span><b>{o.nome}</b><small>Prazo: {o.prazo}</small></span><em>{Number(o.preco) ? brl(o.preco) : "Grátis"}</em></label>)}</>}
            </div></div>
          <div className="panel"><h2><i className={ok3 ? "ok" : ""}>{ok3 ? "✓" : "3"}</i>Pagamento</h2><p style={{ color: "var(--ink2)" }}>Ao fechar o pedido, você recebe o <b>QR Code</b> e o código <b>Pix copia e cola</b> para pagar no app do seu banco. O dinheiro vai direto para a conta da loja.</p>
            <div className="comp comp--mini"><b className="comp__t"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 21h20L12 3Zm0 6v5m0 3v.01" /></svg>Atenção</b><p>Depois de pagar, é <b>obrigatório enviar o comprovante no nosso WhatsApp</b>. <b>Sem o comprovante, o pedido não será computado e será cancelado automaticamente.</b></p></div></div>
        </div>
        <aside className="sticky"><div className="panel"><h2>Resumo</h2>
          {ls.map((l) => { const p = S.byId[l.id]; return <div className="mini" key={l.id + l.size}><div className="line__pic"><Arte p={p} /></div><div>Camisa {p.n}<br /><span className="line__m">Tam. {l.size} · Qtd {l.q}</span><br /><button className="line__x" onClick={() => rm(l.id, l.size)}>Remover</button></div><b>{brl(p.p * l.q)}</b></div>; })}
          <details className="resumo__cup" open={!!S.cp}><summary>Tem um cupom de desconto?</summary><div className="cupom"><input value={cupom} onChange={(e) => setCupom(e.target.value)} placeholder="Cupom de desconto" aria-label="Cupom de desconto" autoComplete="off" /><button className="btn btn--light btn--sm" onClick={async () => { const r = await aplicarCupom(cupom); setCpMsg(r); }}>Aplicar</button></div>
          {cpMsg && <div className={"msg " + (cpMsg.ok ? "msg--ok" : "msg--err")}>{cpMsg.ok ? "Cupom aplicado." : cpMsg.m}</div>}</details>
          {tot}
          <label className="check"><input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} /><span>Li e aceito os <Link to="/legal/termos" target="_blank">Termos de uso</Link> e a <Link to="/legal/privacidade" target="_blank">Política de privacidade</Link>.</span></label>
          {erro && <div className="msg msg--err" role="alert" ref={erroRef}>{erro}</div>}
          <button className="btn btn--gold btn--block" onClick={pagar} disabled={busy}>{busy ? "Gerando o Pix…" : "Gerar Pix"}</button>
        </div></aside>
      </div>
    </div>
  );
}
