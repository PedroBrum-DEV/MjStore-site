import { useEffect, useState } from "react";
// Cronômetro da oferta do dia: termina às 23:59. Blocos com horas, minutos e segundos.
export default function Countdown() {
  const calc = () => { const n = new Date(), f = new Date(n); f.setHours(23, 59, 59, 999); const s = Math.max(0, Math.floor((f - n) / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]; };
  const [t, setT] = useState(calc); useEffect(() => { const i = setInterval(() => setT(calc()), 1000); return () => clearInterval(i); }, []);
  const p = (v) => String(v).padStart(2, "0"), nomes = ["horas", "min", "seg"];
  return (
    <div className="cd" role="timer" aria-label={`Oferta termina em ${t[0]} horas, ${t[1]} minutos e ${t[2]} segundos`}>
      <span className="cd__lbl" aria-hidden="true"><i className="cd__dot" />Termina em</span>
      <div className="cd__d" aria-hidden="true">
        {t.map((v, i) => <span key={i} style={{ display: "contents" }}>{i > 0 && <span className="cd__sep">:</span>}<span className="cd__u"><b key={v}>{p(v)}</b><small>{nomes[i]}</small></span></span>)}
      </div>
    </div>
  );
}
