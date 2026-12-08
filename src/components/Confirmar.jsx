import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";

// Caixa de confirmação (sair da conta, resgatar pontos...). Fecha com Esc ou clicando fora.
export default function Confirmar({ aberto, titulo, texto, icone, confirmar = "Confirmar", cancelar = "Cancelar", perigo, ocupado, onConfirmar, onFechar, children }) {
  const btn = useRef(null);
  useEffect(() => {
    if (!aberto) return;
    const k = (e) => { if (e.key === "Escape" && !ocupado) onFechar(); };
    document.addEventListener("keydown", k); const t = setTimeout(() => btn.current && btn.current.focus(), 60);
    const o = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); clearTimeout(t); document.body.style.overflow = o; };
  }, [aberto, ocupado]);
  if (typeof document === "undefined") return null;
  // Sem AnimatePresence de propósito: ela se prenderia à troca de página e travaria a navegação.
  const [vivo, setVivo] = useState(aberto);
  useEffect(() => { if (aberto) setVivo(true); }, [aberto]);
  if (!vivo) return null;
  return createPortal(
    <motion.div className="cfm" initial={{ opacity: 0 }} animate={{ opacity: aberto ? 1 : 0 }} transition={{ duration: .2 }} style={{ pointerEvents: aberto ? "auto" : "none" }}
      onAnimationComplete={() => { if (!aberto) setVivo(false); }} onMouseDown={(e) => { if (e.target === e.currentTarget && !ocupado) onFechar(); }}>
      <motion.div className="cfm__box" role="alertdialog" aria-modal="true" aria-labelledby="cfm-t" aria-describedby="cfm-d"
        initial={{ opacity: 0, y: 30, scale: .96 }} animate={aberto ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 20, scale: .97 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
        {icone && <span className={"cfm__ic" + (perigo ? " cfm__ic--p" : "")} aria-hidden="true">{icone}</span>}
        <h2 id="cfm-t">{titulo}</h2>
        {texto && <p id="cfm-d">{texto}</p>}
        {children}
        <div className="cfm__b">
          <button className="btn btn--light" onClick={onFechar} disabled={ocupado}>{cancelar}</button>
          <button ref={btn} className={"btn " + (perigo ? "cfm__perigo" : "btn--gold")} onClick={onConfirmar} disabled={ocupado}>{ocupado ? "Aguarde…" : confirmar}</button>
        </div>
      </motion.div>
    </motion.div>, document.body);
}

export const IconeSair = <svg viewBox="0 0 24 24"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" /></svg>;
