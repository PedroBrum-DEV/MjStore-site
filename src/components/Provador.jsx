import { useMemo, useState } from "react";
// Provador: a pessoa informa altura e peso e vê como cada tamanho deve vestir (camisa modelo torcedor).
// Referência média por tamanho (centro da faixa ideal). O peso pesa mais, porque define o tórax.
const REF = { PP: [158, 52], P: [165, 60], M: [172, 70], G: [178, 80], GG: [185, 91], G1: [190, 102], XXL: [194, 112], XG: [190, 102], XGG: [194, 112] };
const NIVEIS = [
  [-1.25, "Muito apertado", "mapert"], [-0.5, "Apertado", "apert"], [0.5, "Ideal", "ideal"], [1.5, "Largo", "largo"], [Infinity, "Muito largo", "mlargo"],
];
const CHAVE = "mj:medidas";
const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || "{}"); } catch (e) { return {}; } };

export function avaliar(tams, alt, peso) {
  const lista = tams.filter((t) => REF[t]);
  if (!lista.length || !alt || !peso) return null;
  // posição contínua da pessoa na escala de tamanhos (0 = primeiro tamanho da lista)
  const pos = (v, k) => { const xs = lista.map((t) => REF[t][k]); if (v <= xs[0]) return (v - xs[0]) / (xs[1] - xs[0] || 8); for (let i = 1; i < xs.length; i++) if (v <= xs[i]) return i - 1 + (v - xs[i - 1]) / (xs[i] - xs[i - 1]); const n = xs.length - 1; return n + (v - xs[n]) / (xs[n] - xs[n - 1] || 8); };
  const pw = pos(peso, 1), ph = pos(alt, 0);
  const ideal = Math.max(0.7 * pw + 0.3 * ph, ph - 0.7);
  return lista.map((t, i) => { const d = i - ideal, n = NIVEIS.find((x) => d <= x[0]); return { t, d, nome: n[1], cls: n[2] }; });
}

export default function Provador({ tamanhos, escolhido, onEscolher, indisponivel = () => false }) {
  const m0 = ler();
  const [aberto, setAberto] = useState(false), [alt, setAlt] = useState(m0.alt || ""), [peso, setPeso] = useState(m0.peso || "");
  const a = Number(String(alt).replace(",", ".")), p = Number(String(peso).replace(",", "."));
  const altCm = a > 0 && a < 3 ? a * 100 : a; // aceita 1,75 ou 175
  const valido = altCm >= 130 && altCm <= 220 && p >= 35 && p <= 200;
  const res = useMemo(() => (valido ? avaliar(tamanhos, altCm, p) : null), [tamanhos, altCm, p, valido]);
  const melhor = res && (res.filter((r) => r.cls === "ideal" && !indisponivel(r.t)).sort((x, y) => Math.abs(x.d) - Math.abs(y.d))[0]);
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify({ alt, peso })); } catch (e) {} };
  const fora = res && !melhor && (res[res.length - 1].d < -0.5 ? "Pelas suas medidas, mesmo o maior tamanho pode ficar justo." : res[0].d > 0.5 ? "Pelas suas medidas, mesmo o menor tamanho pode ficar folgado." : "O tamanho ideal está esgotado no momento.");
  return (
    <div className="prov">
      <button type="button" className="prov__abrir" onClick={() => setAberto((x) => !x)} aria-expanded={aberto}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M7 20V8l5-4 5 4v12M10 12h4" /></svg>
        Descubra seu tamanho<i aria-hidden="true">{aberto ? "−" : "+"}</i>
      </button>
      {aberto && <div className="prov__c">
        <div className="prov__in">
          <label><span>Altura</span><div><input inputMode="decimal" placeholder="175" value={alt} onChange={(e) => setAlt(e.target.value)} onBlur={salvar} aria-label="Altura em centímetros" /><em>cm</em></div></label>
          <label><span>Peso</span><div><input inputMode="decimal" placeholder="72" value={peso} onChange={(e) => setPeso(e.target.value)} onBlur={salvar} aria-label="Peso em quilos" /><em>kg</em></div></label>
        </div>
        {!valido && <p className="prov__dica">{alt || peso ? "Confira os valores: altura em centímetros (ex.: 175) e peso em quilos (ex.: 72)." : "Informe sua altura e seu peso para ver como cada tamanho veste."}</p>}
        {res && <>
          <ul className="prov__lst" aria-live="polite">
            {res.map((r) => <li key={r.t} className={"prov__i prov__i--" + r.cls + (melhor && melhor.t === r.t ? " rec" : "")}>
              <b>{r.t}</b>
              <span className="prov__bar" aria-hidden="true"><i style={{ left: `${Math.max(2, Math.min(98, 50 + r.d * 26))}%` }} /></span>
              <span className="prov__n">{r.nome}{indisponivel(r.t) ? " · esgotado" : ""}</span>
            </li>)}
          </ul>
          <div className="prov__leg" aria-hidden="true"><span /><div><span>Apertado</span><span>Ideal</span><span>Largo</span></div><span /></div>
          {melhor ? <div className="prov__rec"><p>Recomendamos o tamanho <b>{melhor.t}</b>.</p>{onEscolher && <button type="button" className="btn btn--sm" onClick={() => { salvar(); onEscolher(melhor.t); }} disabled={escolhido === melhor.t}>{escolhido === melhor.t ? "Tamanho selecionado" : `Usar ${melhor.t}`}</button>}</div>
            : <p className="prov__dica">{fora}</p>}
          <p className="prov__obs">Sugestão para o modelo torcedor, de caimento regular. Se gosta de camisa mais solta, escolha um tamanho acima.</p>
        </>}
      </div>}
    </div>
  );
}
