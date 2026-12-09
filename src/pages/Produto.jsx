import { useEffect, useRef, useState } from "react";
import Provador from "../components/Provador.jsx";
import { Avaliacoes, ResumoNota, AvisoEstoque, useAvaliacoes, KIT } from "../components/Comunidade.jsx";
import { SeloLoja } from "./Extras.jsx";
import { HistoriaCamisa, estimativa, cepGuardado, guardarCep } from "../components/Diferenciais.jsx";
import { interesse } from "../engaja.js";
import { regiao, nomeTime } from "../regioes.js";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useLoja, add, abrirSacola, evento, toast, esgotado, tamLembrado, lembrarTam } from "../store.js";
import { api } from "../api.js";
import Arte from "../components/Arte.jsx";
import { Coracao } from "../components/Arara.jsx";
import Giro from "../components/Giro.jsx";
import Arara from "../components/Arara.jsx";
import Reveal from "../components/Reveal.jsx";
import { nomeProduto, brl, pctOff, fmtCep, cepValido, soDigitos } from "../ui.js";
import { voar } from "../fx.js";
import { useForaDaTela, BarraFixa } from "../components/Fixa.jsx";

function CalcFrete({ p }) {
  // O CEP fica guardado neste aparelho: nas próximas camisas a data de entrega já aparece sozinha.
  const [cep, setCep] = useState(() => fmtCep(cepGuardado())), [r, setR] = useState(null), [er, setEr] = useState(""), [load, setLoad] = useState(false);
  const buscar = async (c) => { setLoad(true); setEr(""); setR(null);
    try { const x = await api.post("/api/frete", { cep: soDigitos(c), itens: [{ produto: p.id, qtd: 1 }], cupom: "" }, { auth: false }); setR(x.opcoes); guardarCep(soDigitos(c)); } catch (ex) { setEr(ex.message); } setLoad(false); };
  useEffect(() => { if (cepValido(cep)) buscar(cep); }, [p.id]);
  const calc = (e) => { e.preventDefault(); if (!cepValido(cep)) return setEr("Informe um CEP com 8 números."); buscar(cep); };
  return (
    <div className="cepbox"><b style={{ fontSize: 14 }}>Calcule o frete e o prazo</b>
      <form onSubmit={calc} style={{ marginTop: 10 }}><input value={cep} onChange={(e) => setCep(fmtCep(e.target.value))} placeholder="00000-000" inputMode="numeric" maxLength={9} aria-label="CEP" /><button className="btn btn--sm" disabled={load}>{load ? "…" : "Calcular"}</button></form>
      {er && <div className="msg msg--err">{er}</div>}
      {r && r.map((o) => <div key={o.id} className="opt"><span><b>{o.nome}</b> · {o.prazo}{estimativa(o.prazo) && <small className="opt__dt">Se pagar hoje, {estimativa(o.prazo)}</small>}</span><b>{Number(o.preco) ? brl(o.preco) : "Grátis"}</b></div>)}
    </div>
  );
}

export default function Produto() {
  const S = useLoja(), nav = useNavigate(), { id } = useParams(), p = S.byId[Number(id)];
  const [costas, setCostas] = useState(false), [z, setZ] = useState(""), [dica, setDica] = useState(""), [foto, setFoto] = useState(0), ref = useRef(null), refAc = useRef(null), fora = useForaDaTela(refAc);
  const avs = useAvaliacoes(Number(id));
  useEffect(() => { const t = tamLembrado(); setZ(p && t && p.z.includes(t) && !esgotado(p, t) ? t : ""); setDica(""); setFoto(0); if (p) { evento("viu_produto", { produto: p.id }); interesse(p.id, "v"); document.title = `${nomeProduto(p)} · MjStore`; } }, [id, !!p]);
  if (!p) return S.catStatus === "carregando" && !S.produtos.length ? <div className="load"><div className="ball" /></div> : <div className="wrap empty page"><h2>Camisa indisponível</h2><p>Esta camisa não está mais disponível.</p><Link className="btn" to="/camisas">Ver todas as camisas</Link></div>;
  // Fotos de modelo vestindo (atributos.fotos): na página de detalhes elas substituem as fotos da arara, que o cliente já viu.
  const fotos = Array.isArray(p.fotos) ? p.fotos : [];
  const out = !p.disponivel, pct = Number(S.loja.pix_desconto_pct) || 0, off = pctOff(p), imgs = p.imagens || [];
  const comprar = () => { if (!z) { setDica("Escolha um tamanho para continuar."); toast("Escolha um tamanho"); return; } add(p.id, z); voar(ref.current); setTimeout(() => nav("/carrinho"), 650); };
  // "Quem levou essa também levou": outras camisas do mesmo time, depois da mesma região e tipo, depois as mais vendidas.
  const top = S.vit.mais || [], pos = (x) => { const i = top.indexOf(x.id); return i < 0 ? 999 : i; };
  const rel = S.produtos.filter((x) => x.id !== p.id && x.disponivel)
    .map((x) => ({ x, s: (x.k === p.k ? 100 : 0) + (x.f === p.f ? 20 : 0) + (regiao(x) === regiao(p) ? 10 : 0) - pos(x) / 100 }))
    .sort((a, b) => b.s - a.s).slice(0, 4).map((o) => o.x);
  return (
    <div className="wrap page">
      <nav className="crumbs"><Link to="/">Início</Link> / {p.f === "con" ? <Link to="/camisas?f=con">Conjuntos</Link> : p.f === "ret" ? <Link to="/camisas?f=ret">Retrô</Link> : <Link to="/camisas">Camisas</Link>} / {p.n}</nav>
      <div className="pdp">
        <div className="gal">
          <div className="gal__main" ref={ref} style={{ "--tint": (S.byId[Number(id)]?.c?.[0] && !/^#f|^#e/i.test(S.byId[Number(id)].c[0])) ? `color-mix(in srgb, ${S.byId[Number(id)].c[0]} 20%, #fff)` : undefined }}>
            {off > 0 && <span className="card__tag card__tag--off" style={{ zIndex: 2 }}>-{off}%</span>}
            {fotos.length ? <img className="gal__foto" src={fotos[foto] || fotos[0]} alt={`${p.f === "con" ? "" : "Camisa "}${p.n} vestida, foto ${foto + 1}`} decoding="async" /> : imgs.length === 0 ? <div className="gal__giro"><Giro p={p} costas={costas} /></div> : <Arte p={p} i={foto} />}
            {imgs.length === 0 && <button className="gal__virar" onClick={() => setCostas((c) => !c)} aria-pressed={costas}>{costas ? "Ver frente" : "Ver costas"}</button>}
          </div>
          {fotos.length > 1 && <div className="gal__th">{fotos.map((f, j) => <button key={f} aria-pressed={j === foto} onClick={() => setFoto(j)} aria-label={`Foto ${j + 1}`}><img className="gal__mini" src={f} alt="" loading="lazy" /></button>)}</div>}
          {!fotos.length && imgs.length > 1 && <div className="gal__th">{imgs.map((_, j) => <button key={j} aria-pressed={j === foto} onClick={() => setFoto(j)} aria-label={`Foto ${j + 1}`}><Arte p={p} i={j} /></button>)}</div>}
        </div>
        <div className="info">
          {p.tag && <div className="tag">{p.tag}</div>}
          <h1>{nomeProduto(p)}</h1><p className="sub">{p.s}</p><ResumoNota lista={avs} />
          <div className="price"><b>{brl(p.p)}</b>{p.o ? <s>{brl(p.o)}</s> : null}</div>
          <p className="kitline"><b>Leve {KIT.min} e ganhe {KIT.pct}% off</b> · desconto aplicado sozinho na sacola</p>
          {pct > 0 && S.loja.pix && <div className="pixline">{brl(p.p * (1 - pct / 100))} no Pix · {pct}% off</div>}
          <div className="comum">
          <span className="lbl" id="lz">Tamanho</span>
          <div className="sizes" role="group" aria-labelledby="lz">{p.z.map((t) => <button key={t} className="size" disabled={esgotado(p, t)} title={esgotado(p, t) ? "Tamanho esgotado" : undefined} aria-pressed={z === t} onClick={() => { setZ(t); lembrarTam(t); setDica(""); }}>{t}</button>)}</div>
          <AvisoEstoque p={p} />
          {z && p.est && p.est[z] > 0 && p.est[z] <= 3 && <p className="urg" role="status"><i aria-hidden="true" />{p.est[z] === 1 ? `Última unidade no tamanho ${z}` : `Últimas ${p.est[z]} unidades no tamanho ${z}`}</p>}
          <Provador tamanhos={p.z} escolhido={z} indisponivel={(t) => esgotado(p, t)} onEscolher={(t) => { setZ(t); lembrarTam(t); setDica(""); }} />
          {p.qtd > 0 && p.qtd <= 5 && <p className="low">Últimas {p.qtd} unidades</p>}
          <div className="buy">
            <div className="pdp__ac" ref={refAc}><button className="btn btn--gold btn--block" onClick={comprar} disabled={out}>{out ? "Esgotado" : "Adicionar à sacola"}</button><Coracao id={p.id} className="fav--pdp" /></div>
            <p style={{ textAlign: "center", fontSize: 14, color: dica ? "var(--red)" : "var(--ink3)", minHeight: 20 }} aria-live="polite">{dica || (out ? "" : "Escolha um tamanho para continuar.")}</p>
          </div>
          </div>
          <div className="pdp__extra">{p.k && <Link className="pdp__time" to={`/time/${p.k}`}>Ver tudo de {nomeTime(p)} →</Link>}</div>
          <SeloLoja compacto />
          <div className="facts">{[["Edição", p.g], ["Cor", p.cor], ["Envio", p.e]].filter((x) => x[1]).map(([a, b]) => <div key={a}><b>{a}</b>{b}</div>)}</div>
          <CalcFrete p={p} />
          <div className="acc">
            <HistoriaCamisa id={p.id} />
            <details><summary>Guia de tamanhos</summary><div className="guide" style={{ marginTop: 10 }}><table><thead><tr><th>Tam.</th><th>Largura</th><th>Altura</th></tr></thead><tbody>{[["P", "50 cm", "68 cm"], ["M", "53 cm", "70 cm"], ["G", "56 cm", "72 cm"], ["GG", "59 cm", "74 cm"], ["G1", "61 cm", "75 cm"], ["XXL", "62 cm", "76 cm"]].map((r) => <tr key={r[0]}>{r.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody></table></div><p>Medidas aproximadas, em exemplo. Ajuste conforme a tabela real da loja.</p></details>
            <details><summary>Pagamento</summary><p>Pix com desconto ou cartão de crédito em até 12x, na página segura da InfinitePay. O pedido é confirmado sozinho assim que o pagamento é aprovado.</p></details>
            <details><summary>Trocas e devoluções</summary><p>Troca em até 7 dias após o recebimento. <Link to="/legal/trocas" style={{ textDecoration: "underline" }}>Veja as regras</Link>.</p></details>
          </div>
        </div>
      </div>
      <BarraFixa mostrar={fora && !out}><div><small>{nomeProduto(p)}</small><b>{brl(p.p)}</b></div><button className="btn btn--gold" onClick={comprar}>Adicionar à sacola</button></BarraFixa>
      <Avaliacoes produto={p.id} lista={avs} />
      {rel.length > 0 && <section style={{ marginTop: 70 }}><Reveal className="sec__h"><h2>Quem levou essa <span>também levou</span></h2></Reveal><Arara itens={rel} /></section>}
    </div>
  );
}
