// Avaliações com foto (moderadas pelo painel), aviso de volta ao estoque e chamada do kit com desconto.
import { useEffect, useRef, useState } from "react";
import { EXTRAS_URL, PREVIA } from "../config.js";
import { esgotado } from "../store.js";
import { dataHora, emailOk } from "../ui.js";

export const KIT = { code: "KIT10", pct: 10, min: 2 };

const Estrelas = ({ n, tam = 16 }) => <span className="estr" style={{ "--t": tam + "px" }} aria-label={`${n} de 5 estrelas`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= Math.round(n) ? "on" : ""}>★</i>)}</span>;

/* ───────── avaliações ───────── */
export function useAvaliacoes(produto) {
  const [lista, setLista] = useState(null);
  useEffect(() => {
    if (PREVIA) { setLista([]); return; }
    let vivo = true; setLista(null);
    fetch(`${EXTRAS_URL}/avaliacoes?produto=${produto}`).then((r) => r.json()).then((j) => vivo && setLista(j.avaliacoes || [])).catch(() => vivo && setLista([]));
    return () => { vivo = false; };
  }, [produto]);
  return lista;
}

export function ResumoNota({ lista }) {
  if (!lista || !lista.length) return null;
  const media = lista.reduce((a, x) => a + x.nota, 0) / lista.length;
  return <a href="#avaliacoes" className="nota"><Estrelas n={media} /> <b>{media.toFixed(1).replace(".", ",")}</b> <span>({lista.length} {lista.length === 1 ? "avaliação" : "avaliações"})</span></a>;
}

export function Avaliacoes({ produto, lista }) {
  const [abrir, setAbrir] = useState(false), [nota, setNota] = useState(0), [nome, setNome] = useState(""), [texto, setTexto] = useState(""), [foto, setFoto] = useState(null), [prev, setPrev] = useState("");
  const [env, setEnv] = useState(false), [ok, setOk] = useState(false), [er, setEr] = useState(""), [zoom, setZoom] = useState("");
  const arq = useRef(null);
  const escolher = (f) => { setEr(""); if (!f) { setFoto(null); setPrev(""); return; } if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setEr("Envie a foto em JPG, PNG ou WEBP."); if (f.size > 3 * 1024 * 1024) return setEr("A foto pode ter no máximo 3 MB."); setFoto(f); setPrev(URL.createObjectURL(f)); };
  const enviar = async (e) => {
    e.preventDefault(); setEr("");
    if (nome.trim().length < 2) return setEr("Digite seu nome.");
    if (!nota) return setEr("Toque nas estrelas para dar a sua nota.");
    setEnv(true);
    try {
      const fd = new FormData(); fd.append("produto", produto); fd.append("nome", nome.trim()); fd.append("nota", nota); fd.append("texto", texto.trim()); if (foto) fd.append("foto", foto);
      const r = PREVIA ? { ok: true, json: async () => ({}) } : await fetch(`${EXTRAS_URL}/avaliacoes`, { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((j.erro && j.erro.mensagem) || "Não foi possível enviar.");
      setOk(true); setAbrir(false); setNota(0); setTexto(""); setFoto(null); setPrev("");
    } catch (x) { setEr(x.message); }
    setEnv(false);
  };
  const media = lista && lista.length ? lista.reduce((a, x) => a + x.nota, 0) / lista.length : 0;
  const fotos = (lista || []).filter((x) => x.foto);
  return (
    <section className="av" id="avaliacoes">
      <div className="av__h">
        <div><h2>Avaliações</h2>{lista && lista.length ? <p><Estrelas n={media} tam={18} /> <b>{media.toFixed(1).replace(".", ",")}</b> de 5 · {lista.length} {lista.length === 1 ? "avaliação" : "avaliações"}</p> : <p>Ainda não há avaliações desta camisa. Seja o primeiro!</p>}</div>
        {!abrir && <button className="btn btn--light btn--sm" onClick={() => { setAbrir(true); setOk(false); }}>Avaliar esta camisa</button>}
      </div>
      {ok && <div className="msg msg--ok" role="status">Obrigado! Sua avaliação foi enviada e aparece aqui depois que a loja aprovar.</div>}
      {abrir && <form className="av__f" onSubmit={enviar}>
        <div className="av__notas" role="radiogroup" aria-label="Sua nota">{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} role="radio" aria-checked={nota === i} aria-label={`${i} estrela${i > 1 ? "s" : ""}`} className={i <= nota ? "on" : ""} onClick={() => setNota(i)}>★</button>)}</div>
        <label className="field"><span>Seu nome</span><input value={nome} onChange={(e) => setNome(e.target.value.slice(0, 40))} placeholder="Como quer aparecer" autoComplete="given-name" /></label>
        <label className="field"><span>Comentário (opcional)</span><textarea value={texto} onChange={(e) => setTexto(e.target.value.slice(0, 600))} rows={3} placeholder="O que achou da camisa, do tamanho e da entrega?" /></label>
        <div className="av__foto">
          <input ref={arq} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => escolher(e.target.files[0])} />
          {prev ? <span className="av__prev"><img src={prev} alt="Sua foto" /><button type="button" onClick={() => { escolher(null); arq.current.value = ""; }} aria-label="Remover foto">×</button></span>
            : <button type="button" className="av__add" onClick={() => arq.current.click()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" /></svg>Adicionar foto vestindo a camisa</button>}
        </div>
        {er && <div className="msg msg--err" role="alert">{er}</div>}
        <div style={{ display: "flex", gap: 10 }}><button className="btn" disabled={env}>{env ? "Enviando…" : "Enviar avaliação"}</button><button type="button" className="btn btn--light" onClick={() => setAbrir(false)}>Cancelar</button></div>
        <p className="av__obs">A avaliação passa pela loja antes de aparecer.</p>
      </form>}
      {fotos.length > 0 && <div className="av__galeria">{fotos.slice(0, 8).map((x) => <button key={x.id} onClick={() => setZoom(x.foto)} aria-label={`Ver foto de ${x.nome}`}><img src={x.foto} alt="" loading="lazy" /></button>)}</div>}
      {lista && lista.length > 0 && <ul className="av__lst">{lista.map((x) => <li key={x.id}>
        <div className="av__top"><b>{x.nome}</b><Estrelas n={x.nota} /><small>{dataHora(x.criado).slice(0, 10)}</small></div>
        {x.texto && <p>{x.texto}</p>}
        {x.foto && <button className="av__mini" onClick={() => setZoom(x.foto)}><img src={x.foto} alt={`Foto de ${x.nome}`} loading="lazy" /></button>}
      </li>)}</ul>}
      {zoom && <div className="av__zoom" onClick={() => setZoom("")} role="dialog" aria-label="Foto ampliada"><img src={zoom} alt="" /><button aria-label="Fechar">×</button></div>}
    </section>
  );
}

/* ───────── aviso de volta ao estoque ───────── */
export function AvisoEstoque({ p }) {
  const esg = p.z.filter((t) => esgotado(p, t)), [t, setT] = useState(esg[0] || ""), [email, setEmail] = useState(""), [st, setSt] = useState(""), [er, setEr] = useState("");
  useEffect(() => { setT(esg[0] || ""); setSt(""); }, [p.id]);
  if (!esg.length && p.disponivel) return null;
  const tams = esg.length ? esg : p.z;
  const enviar = async (e) => {
    e.preventDefault(); setEr("");
    if (!emailOk(email)) return setEr("Digite um e-mail válido.");
    setSt("env");
    try {
      const r = PREVIA ? { ok: true } : await fetch(`${EXTRAS_URL}/aviso-estoque`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ produto: p.id, tamanho: t || tams[0], email: email.trim() }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error((j.erro && j.erro.mensagem) || "Não foi possível salvar."); }
      setSt("ok");
    } catch (x) { setEr(x.message); setSt(""); }
  };
  if (st === "ok") return <div className="aviso aviso--ok" role="status">✓ Pronto! Avisaremos em <b>{email}</b> quando o tamanho <b>{t || tams[0]}</b> voltar.</div>;
  return (
    <form className="aviso" onSubmit={enviar}>
      <b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" /></svg>{esg.length === 1 ? `Tamanho ${esg[0]} esgotado` : "Tamanho esgotado"}? Avisamos quando voltar</b>
      <div className="aviso__l">
        {tams.length > 1 && <select value={t} onChange={(e) => setT(e.target.value)} aria-label="Tamanho">{tams.map((x) => <option key={x}>{x}</option>)}</select>}
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Seu e-mail" aria-label="Seu e-mail" autoComplete="email" />
        <button className="btn btn--sm" disabled={st === "env"}>{st === "env" ? "…" : "Avise-me"}</button>
      </div>
      {er && <small className="aviso__er" role="alert">{er}</small>}
    </form>
  );
}

/* ───────── chamada do kit ───────── */
export function ChamadaKit({ n, ativo }) {
  const falta = Math.max(0, KIT.min - n);
  if (falta === 0 && !ativo) return <div className="kit"><span className="kit__i" aria-hidden="true">%</span><span><b>Kit de {KIT.min} camisas</b> · o desconto de {KIT.pct}% vale a partir de R$ 449 em camisas, ou se você já usa um cupom maior.</span></div>;
  return <div className={"kit" + (falta === 0 ? " kit--ok" : "")}>
    <span className="kit__i" aria-hidden="true">%</span>
    <span>{falta === 0 ? <><b>Kit ativado!</b> {KIT.pct}% de desconto aplicado nas camisas.</> : <><b>Leve {KIT.min} camisas e ganhe {KIT.pct}% off.</b> {n === 0 ? "Vale para qualquer combinação." : `Falta só mais ${falta} camisa.`}</>}</span>
    <i className="kit__bar" aria-hidden="true"><em style={{ width: `${Math.min(100, (n / KIT.min) * 100)}%` }} /></i>
  </div>;
}
