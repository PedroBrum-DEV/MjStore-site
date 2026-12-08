import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLoja, linhas, subtotal, qtdItens, chg, rm, add, maxDe, aplicarCupom, favoritar, avisar } from "../store.js";
import { ChamadaKit, KIT } from "../components/Comunidade.jsx";
import { api } from "../api.js";
import Arte from "../components/Arte.jsx";
import Arara from "../components/Arara.jsx";
import { nomeProduto, brl, fmtCep, cepValido, soDigitos } from "../ui.js";
import { useForaDaTela, BarraFixa } from "../components/Fixa.jsx";

export default function Carrinho() {
  const S = useLoja(), nav = useNavigate(), ls = linhas(), sub = subtotal(), n = qtdItens(), btnRef = useRef(null), fora = useForaDaTela(btnRef);
  const min = Number(S.loja.frete_gratis_minimo) || 399, falta = Math.max(0, min - sub), pct = Math.min(100, (sub / min) * 100);
  const pixPct = Number(S.loja.pix_desconto_pct) || 0;
  const [cep, setCep] = useState(""), [fr, setFr] = useState(null), [erFr, setErFr] = useState(""), [lFr, setLFr] = useState(false);
  const [cup, setCup] = useState(""), [msgCup, setMsgCup] = useState(null), [desf, setDesf] = useState(null), tDesf = useRef(null);
  // Lei de Murphy: se alguém tocar em "Remover" sem querer, dá para voltar atrás
  const remover = (l) => { setDesf({ id: l.id, size: l.size, q: l.q }); rm(l.id, l.size); clearTimeout(tDesf.current); tDesf.current = setTimeout(() => setDesf(null), 8000); };
  const desfazer = () => { if (!desf) return; add(desf.id, desf.size); if (desf.q > 1) chg(desf.id, desf.size, desf.q - 1); setDesf(null); };
  const AvisoDesf = desf ? <div className="desf" role="status"><span>Camisa removida da sacola.</span><button className="link" onClick={desfazer}>Desfazer</button></div> : null;
  const desc = S.cp && S.cp.t !== "fr" ? (S.cp.t === "pct" ? sub * Number(S.cp.v) / 100 : Math.min(sub, Number(S.cp.v))) : 0;
  const total = sub - desc, noPix = total * (1 - pixPct / 100);
  const itens = ls.map((l) => ({ produto: l.id, qtd: l.q }));

  const calcular = async (e) => {
    e.preventDefault();
    if (!cepValido(cep)) return setErFr("Informe um CEP com 8 números.");
    setLFr(true); setErFr(""); setFr(null);
    try { const x = await api.post("/api/frete", { cep: soDigitos(cep), itens, cupom: S.cp ? S.cp.code : "" }, { auth: false }); setFr(x.opcoes); }
    catch (ex) { setErFr(ex.message); }
    setLFr(false);
  };
  // cupom guardado pelo aviso de boas-vindas: aplica sozinho na primeira vez que a sacola é aberta
  useEffect(() => { let c = ""; try { c = localStorage.getItem("mj:cupom") || ""; } catch (e) {} if (c && !S.cp && linhas().length) aplicarCupom(c).then((r) => { if (r && r.ok) { try { localStorage.removeItem("mj:cupom"); } catch (e) {} } }); }, []);
  // Kit: com 2 camisas ou mais, aplica o KIT10 sozinho (a menos que já haja um cupom de desconto maior)
  useEffect(() => {
    const atual = S.cp ? (S.cp.t === "pct" ? Number(S.cp.v) : 0) : 0;
    if (n >= KIT.min && (!S.cp || (S.cp.code !== KIT.code && S.cp.t === "pct" && atual < KIT.pct))) aplicarCupom(KIT.code);
    else if (n < KIT.min && S.cp && S.cp.code === KIT.code) { S.cp = null; avisar(); }
  }, [n]);
  const usarCupom = async (e) => { e.preventDefault(); setMsgCup(await aplicarCupom(cup)); };
  const sugestoes = S.produtos.filter((p) => !ls.some((l) => l.id === p.id)).slice(0, 4);

  if (!ls.length) return (
    <div className="wrap cart cart--vazio">
      {AvisoDesf}
      <h1>Sua sacola está vazia</h1>
      <p>Escolha uma camisa para começar.</p>
      <Link to="/camisas" className="btn">Ver camisas</Link>
      {sugestoes.length > 0 && <section className="cart__sug"><h2>Mais vendidas</h2><Arara itens={sugestoes} /></section>}
    </div>
  );

  return (
    <div className="wrap cart">
      <nav className="crumbs"><Link to="/">Início</Link> / Sacola</nav>
      <h1>Sacola <span>({n} {n === 1 ? "item" : "itens"})</span></h1>
      <ChamadaKit n={n} ativo={!!(S.cp && S.cp.code === KIT.code)} />
      <div className="cart__lay">
        <section aria-label="Itens da sacola">
          {AvisoDesf}
          <div className="free">{falta > 0 ? (pct >= 70 ? <>Falta pouco! Só mais <b>{brl(falta)}</b> para o <b>frete grátis</b></> : <>Faltam <b>{brl(falta)}</b> para o <b>frete grátis</b></>) : <b>Você ganhou frete grátis!</b>}<div className="free__bar"><i style={{ width: pct + "%" }} /></div></div>
          <ul className="cart__ls">
            {ls.map((l) => { const p = S.byId[l.id]; const max = maxDe(l.id, l.size); return (
              <li key={l.id + l.size} className="citem">
                <Link to={`/produto/${p.id}`} className="citem__pic"><Arte p={p} /></Link>
                <div className="citem__i">
                  <Link to={`/produto/${p.id}`} className="citem__n">{nomeProduto(p)}</Link>
                  <div className="citem__m">Tamanho {l.size}</div>
                  <div className="citem__m">{brl(p.p)} cada</div>
                  <div className="citem__a">
                    <div className="qty"><button onClick={() => chg(l.id, l.size, -1)} aria-label="Diminuir quantidade" disabled={l.q <= 1}>−</button><span aria-live="polite">{l.q}</span><button onClick={() => chg(l.id, l.size, 1)} aria-label="Aumentar quantidade" disabled={l.q >= max}>+</button></div>
                    <button className="link" onClick={() => favoritar(p.id)}>{S.favs && S.favs.includes(p.id) ? "Favoritado" : "Favoritar"}</button>
                    <button className="link" onClick={() => remover(l)}>Remover</button>
                  </div>
                  {l.q >= max && max < 20 && <div className="citem__m">Máximo em estoque: {max}</div>}
                </div>
                <b className="citem__p">{brl(p.p * l.q)}</b>
              </li>); })}
          </ul>
          <Link to="/camisas" className="link cart__cont">← Continuar comprando</Link>
        </section>

        <aside className="resumo" aria-label="Resumo do pedido">
          <h2>Resumo</h2>
          <div className="row"><span>Subtotal</span><span>{brl(sub)}</span></div>
          {desc > 0 && <div className="row"><span>Cupom {S.cp.code}</span><span>-{brl(desc)}</span></div>}
          <div className="row"><span>Frete</span><span>{falta <= 0 ? "Grátis" : "Calculado abaixo"}</span></div>
          <div className="row row--t"><span>Total</span><span>{brl(total)}</span></div>
          {pixPct > 0 && <p className="resumo__pix">{brl(noPix)} no Pix ({pixPct}% off)</p>}
          <button ref={btnRef} className="btn btn--block" onClick={() => nav("/sacola")}>Finalizar compra</button>

          <form onSubmit={calcular} className="resumo__f">
            <label htmlFor="cep-c">Calcular frete e prazo</label>
            <div><input id="cep-c" value={cep} onChange={(e) => setCep(fmtCep(e.target.value))} placeholder="00000-000" inputMode="numeric" autoComplete="postal-code" maxLength={9} /><button className="btn btn--sm btn--light" disabled={lFr}>{lFr ? "Calculando…" : "Calcular"}</button></div>
            {erFr && <div className="msg msg--err">{erFr}</div>}
            {fr && fr.map((o) => <div key={o.id} className="opt"><span><b>{o.nome}</b> · {o.prazo}</span><b>{Number(o.preco) ? brl(o.preco) : "Grátis"}</b></div>)}
          </form>
          <details className="resumo__cup" open={!!S.cp}><summary>Tem um cupom de desconto?</summary><form onSubmit={usarCupom} className="resumo__f">
            <label htmlFor="cup-c">Cupom de desconto</label>
            <div><input id="cup-c" value={cup} onChange={(e) => setCup(e.target.value)} autoComplete="off" spellCheck={false} placeholder="Código" /><button className="btn btn--sm btn--light">Aplicar</button></div>
            {msgCup && <div className={"msg " + (msgCup.ok ? "msg--ok" : "msg--err")}>{msgCup.ok ? "Cupom aplicado." : msgCup.m}</div>}
          </form></details>
          <ul className="resumo__b"><li>Pix com desconto ou cartão em até 12x</li><li>Troca em 7 dias, pelo WhatsApp</li><li>Pedido acompanhado pelo site</li></ul>
        </aside>
      </div>
      <BarraFixa mostrar={fora}><div><small>Total</small><b>{brl(total)}</b></div><button className="btn" onClick={() => nav("/sacola")}>Finalizar compra</button></BarraFixa>
      {sugestoes.length > 0 && <section className="cart__sug"><h2>Você também pode gostar</h2><Arara itens={sugestoes} /></section>}
    </div>
  );
}
