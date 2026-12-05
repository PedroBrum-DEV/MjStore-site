import { useState } from "react";

// Campo de senha com olho: abre (mostra a senha) e fecha (esconde) com uma piscada.
export function Olho({ aberto, onClick }) {
  return (
    <button type="button" className={"olho" + (aberto ? " olho--on" : "")} onClick={onClick} aria-label={aberto ? "Esconder senha" : "Mostrar senha"} aria-pressed={aberto}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <g className="olho__a"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></g>
        <g className="olho__f"><path d="M3 10c2.2 3.2 5.2 5 9 5s6.8-1.800 9-5" /><path d="M6.5 14.2 5 16.5M12 15.5v2.700M17.5 14.2 19 16.5" /></g>
      </svg>
    </button>
  );
}

export function CampoSenha({ rotulo, v, set, ...r }) {
  const [ver, setVer] = useState(false);
  return (
    <label className="field"><span>{rotulo}</span>
      <span className="senha"><input value={v} onChange={(e) => set(e.target.value)} {...r} type={ver ? "text" : "password"} spellCheck={false} /><Olho aberto={ver} onClick={(e) => { e.preventDefault(); setVer((x) => !x); }} /></span>
    </label>
  );
}
