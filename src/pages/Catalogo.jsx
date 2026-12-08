import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useLoja } from "../store.js";
import { Esqueleto } from "../components/Card.jsx";
import Arara from "../components/Arara.jsx";
import { regiao, nomeTime } from "../regioes.js";
import { norm } from "../ui.js";
import { casa } from "../busca.js";
import { DestaqueCopa } from "./Extras.jsx";

const FS = [["", "Todas"], ["sel", "Seleções"], ["clu", "Clubes"], ["ret", "Retrô"], ["con", "Conjuntos"], ["ovs", "Oversized"], ["per", "Personalizadas"]];
const ORD = [["rel", "Relevância"], ["menor", "Menor preço"], ["maior", "Maior preço"], ["az", "A a Z"]];

export default function Catalogo() {
  const S = useLoja(), [sp, setSp] = useSearchParams(), [aberto, setAberto] = useState(false), [lim, setLim] = useState(12);
  const f = sp.get("f") || "", k = sp.get("k") || "", q = sp.get("q") || "", o = sp.get("o") || "rel", r = sp.get("r") || "", z = sp.get("z") || "";
  const set = (obj) => { const n = new URLSearchParams(sp); Object.entries(obj).forEach(([a, b]) => (b ? n.set(a, b) : n.delete(a))); setSp(n, { replace: true }); };
  const lista = useMemo(() => {
    let l = S.produtos.filter((p) => (!f || p.f === f) && (!k || p.k === k) && (!r || regiao(p) === r) && (!z || p.z.includes(z)) && (!q || casa(p, q)));
    if (o === "rel" && !q) { const top = new Set(S.vit.mais); l = [...l].sort((a, b) => (top.has(b.id) ? 1 : 0) - (top.has(a.id) ? 1 : 0)); }   // Pareto: as mais vendidas vão na frente
    if (o === "menor") l = [...l].sort((a, b) => a.p - b.p); else if (o === "maior") l = [...l].sort((a, b) => b.p - a.p); else if (o === "az") l = [...l].sort((a, b) => a.n.localeCompare(b.n, "pt-BR"));
    return l;
  }, [S.produtos, S.vit, f, k, q, o, r, z]);
  useEffect(() => setLim(12), [f, k, q, o, r, z]);
  const times = (g) => { const m = new Map(); S.produtos.filter((p) => p.f === f && regiao(p) === g && p.k).forEach((p) => m.set(p.k, nomeTime(p))); return [...m]; };
  const GRUPOS = [["eur", "Europeus"], ["sul", "Sul-americanos"]], tams = [...new Set(S.produtos.flatMap((p) => p.z))];
  const titulo = k ? (S.times.find((t) => t.id === k) || {}).n || (S.produtos.find((p) => p.k === k) ? nomeTime(S.produtos.find((p) => p.k === k)) : "Camisas") : (FS.find((x) => x[0] === f) || [])[1] && f ? FS.find((x) => x[0] === f)[1] : q ? `Busca: ${q}` : "Todas as camisas";
  const temFiltro = f || k || q || r || z;
  const nFiltros = [f, k || r, z].filter(Boolean).length;
  const Filtros = (
    <>
      <div><h4>Categoria</h4><div className="opts">{FS.map(([key, l]) => <button key={key} className="chip" aria-pressed={f === key && !k} onClick={() => set({ f: key, k: "", r: "" })}>{l}</button>)}</div></div>
      {(f === "sel" || f === "clu") && GRUPOS.map(([g, nome]) => { const l = times(g); return l.length ? <div key={g}><h4>{f === "sel" ? (g === "eur" ? "Seleções europeias" : "Seleções das Américas") : (g === "eur" ? "Clubes europeus" : "Clubes sul-americanos")}</h4><div className="opts"><button className="chip" aria-pressed={r === g && !k} onClick={() => set({ r: g, k: "" })}>Todos</button>{l.map(([id, n]) => <button key={id} className="chip" aria-pressed={k === id} onClick={() => set({ k: k === id ? "" : id, r: k === id ? "" : g })}>{n}</button>)}</div></div> : null; })}
      <div><h4>Tamanho</h4><div className="opts">{tams.map((x) => <button key={x} className="chip" aria-pressed={z === x} onClick={() => set({ z: z === x ? "" : x })}>{x}</button>)}</div></div>
      {temFiltro && <button className="btn btn--light btn--sm" onClick={() => setSp({}, { replace: true })}>Limpar filtros</button>}
    </>
  );
  return (
    <div className="wrap page">
      <nav className="crumbs"><Link to="/">Início</Link> / {f === "con" ? "Conjuntos" : f === "ret" ? "Retrô" : "Camisas"}</nav>
      <div className="page__h"><h1>{titulo}</h1><p>{f === "con" ? "Conjuntos de treino: blusa com zíper e calça, de clubes e seleções." : f === "ret" ? "Camisas retrô de temporadas marcantes. Peças com poucas unidades por tamanho." : "Camisas clássicas de seleções e clubes."}</p></div>
      {f === "sel" && !q && <DestaqueCopa />}
      <div className="cat-lay">
        <aside className={"filt" + (aberto ? " open" : "")}>
          <div className="fbtn" style={{ justifyContent: "space-between", alignItems: "center" }}><b className="disp" style={{ fontSize: 28 }}>Filtros</b><button className="ibtn" onClick={() => setAberto(false)} aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
          {Filtros}
          <button className="btn btn--sm fbtn" onClick={() => setAberto(false)}>Ver {lista.length} {f === "con" ? "conjuntos" : "camisas"}</button>
        </aside>
        <div>
          <div className="cat-top">
            <button className="chip fbtn cat-fbtn" onClick={() => setAberto(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>Filtrar{nFiltros ? <i>{nFiltros}</i> : null}</button>
            <span style={{ color: "var(--ink3)" }} aria-live="polite">{lista.length} {f === "con" ? (lista.length === 1 ? "conjunto" : "conjuntos") : lista.length === 1 ? "camisa" : "camisas"}</span>
            <select value={o} onChange={(e) => set({ o: e.target.value === "rel" ? "" : e.target.value })} aria-label="Ordenar">{ORD.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </div>
          {S.catStatus === "carregando" && !S.produtos.length ? <Esqueleto /> : S.catStatus === "erro" && !S.produtos.length ? <div className="empty"><h2>Não deu para carregar</h2><p>Verifique a internet. Se continuar, a loja pode estar acordando: espere alguns segundos.</p><button className="btn" onClick={() => location.reload()}>Tentar de novo</button></div> :
            lista.length ? <><Arara itens={lista.slice(0, lim)} grade />{lista.length > lim && <div style={{ textAlign: "center", marginTop: 28 }}><button className="btn btn--light" onClick={() => setLim((x) => x + 12)}>Ver mais camisas ({lista.length - lim} restantes)</button></div>}</>
              : <div className="empty"><h2>Nenhuma camisa</h2><p>Tente outra busca ou outro filtro.</p><button className="btn" onClick={() => setSp({}, { replace: true })}>Limpar filtros</button></div>}
        </div>
      </div>
    </div>
  );
}
