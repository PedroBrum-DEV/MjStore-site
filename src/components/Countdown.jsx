import { useEffect, useRef, useState } from "react";
// Cronômetro da oferta. Com "fim" conta até a data escolhida no painel (mostra dias se faltar mais de 24 h);
// sem "fim", conta até 23:59 de hoje. Ao zerar, chama onFim (a loja recarrega os preços).
export default function Countdown({ fim, onFim }) {
  const alvo = () => { if (fim) return new Date(fim).getTime(); const f = new Date(); f.setHours(23, 59, 59, 999); return f.getTime(); };
  const calc = () => Math.max(0, Math.floor((alvo() - Date.now()) / 1000));
  const [s, setS] = useState(calc), avisou = useRef(false);
  useEffect(() => { avisou.current = false; setS(calc()); const i = setInterval(() => setS(calc()), 1000); return () => clearInterval(i); }, [fim]);
  useEffect(() => { if (s === 0 && fim && onFim && !avisou.current) { avisou.current = true; setTimeout(onFim, 1500); } }, [s, fim]);
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, sg = s % 60;
  const un = d > 0 ? [[d, d === 1 ? "dia" : "dias"], [h, "horas"], [m, "min"], [sg, "seg"]] : [[Math.floor(s / 3600), "horas"], [m, "min"], [sg, "seg"]];
  const p = (v) => String(v).padStart(2, "0");
  const txt = (d > 0 ? `${d} ${d === 1 ? "dia" : "dias"}, ` : "") + `${d > 0 ? h : Math.floor(s / 3600)} horas, ${m} minutos e ${sg} segundos`;
  return (
    <div className="cd" role="timer" aria-label={`Oferta termina em ${txt}`}>
      <span className="cd__lbl" aria-hidden="true"><i className="cd__dot" />Termina em</span>
      <div className="cd__d" aria-hidden="true">
        {un.map(([v, n], i) => <span key={n} style={{ display: "contents" }}>{i > 0 && <span className="cd__sep">:</span>}<span className="cd__u"><b key={v}>{p(v)}</b><small>{n}</small></span></span>)}
      </div>
    </div>
  );
}
