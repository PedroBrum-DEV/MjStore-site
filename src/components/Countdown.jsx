import { useEffect, useState } from "react";
// Tempo até o fim do dia, em formato de placar. Mostra horas, minutos e segundos com rótulo.
export default function Countdown() {
  const calc = () => { const n = new Date(), f = new Date(n); f.setHours(23, 59, 59, 999); const s = Math.max(0, Math.floor((f - n) / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]; };
  const [t, setT] = useState(calc); useEffect(() => { const i = setInterval(() => setT(calc()), 1000); return () => clearInterval(i); }, []);
  const p = (v) => String(v).padStart(2, "0"), nomes = ["horas", "min", "seg"];
  return (
    <div className="placar" role="timer" aria-label={`Termina em ${t[0]} horas, ${t[1]} minutos e ${t[2]} segundos`}>
      <span className="placar__t">A oferta termina hoje, às 23:59</span>
      <div className="placar__d" aria-hidden="true">
        {t.map((v, i) => <span key={i} style={{ display: "contents" }}>{i > 0 && <span className="placar__c">:</span>}<span className="placar__n"><b>{p(v)}</b><i>{nomes[i]}</i></span></span>)}
      </div>
    </div>
  );
}
