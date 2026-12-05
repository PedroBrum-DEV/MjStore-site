import { useEffect, useState } from "react";

// Tela de carregamento do login e do cadastro. Fica no topo do app (e não dentro da página de conta),
// então continua visível mesmo quando a página troca de "entrar" para "minha conta" no meio do processo.
let atual = null; const ouvintes = new Set();
const mudar = (v) => { atual = v; ouvintes.forEach((f) => f(v)); };
export const carregando = {
  mostrar: (texto) => mudar({ texto, ok: false }),
  ok: () => mudar({ texto: "", ok: true }),
  fechar: () => mudar(null),
};
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Carregando() {
  const [e, setE] = useState(atual);
  useEffect(() => { ouvintes.add(setE); return () => ouvintes.delete(setE); }, []);
  if (!e) return null;
  return (
    <div className="ldg" role="alert" aria-live="assertive" aria-busy={!e.ok}>
      <div className={"ldg__c" + (e.ok ? " ldg__c--ok" : "")}>
        <div className="ldg__m">
          <span className="ldg__r" /><span className="ldg__r ldg__r--2" />
          <b>MJ</b>
          <svg className="ldg__ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
        </div>
        <p>{e.ok ? "Tudo certo!" : e.texto}</p>
        <i className="ldg__b" />
      </div>
    </div>
  );
}
