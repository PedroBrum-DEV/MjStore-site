import { useEffect, useState } from "react";

// Lei de Doherty: se a resposta passa de 0,4 s, mostra que algo está em andamento (barra fina no topo).
export default function Progresso() {
  const [on, setOn] = useState(false), [off, setOff] = useState(typeof navigator !== "undefined" && navigator.onLine === false);
  // Lei de Murphy: a internet cai. Avisa e tranquiliza em vez de deixar a pessoa sem saber o que houve.
  useEffect(() => { const a = () => setOff(true), b = () => setOff(false); window.addEventListener("offline", a); window.addEventListener("online", b); return () => { window.removeEventListener("offline", a); window.removeEventListener("online", b); }; }, []);
  useEffect(() => {
    let t = null;
    const f = (e) => { if (e.detail > 0) { if (!t) t = setTimeout(() => setOn(true), 400); } else { clearTimeout(t); t = null; setOn(false); } };
    window.addEventListener("mj:rede", f); return () => { window.removeEventListener("mj:rede", f); clearTimeout(t); };
  }, []);
  return <><div className={"prg" + (on ? " prg--on" : "")} role="progressbar" aria-hidden={!on} aria-label="Carregando"><i /></div>{off && <div className="off" role="alert">Sem conexão com a internet. A sua sacola e os seus dados continuam salvos neste aparelho.</div>}</>;
}
