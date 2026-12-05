import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ouvirToast } from "../store.js";
export default function Toasts() {
  const [l, setL] = useState([]);
  useEffect(() => ouvirToast((m) => { const id = Math.random(); setL((x) => [...x, { id, m }]); setTimeout(() => setL((x) => x.filter((y) => y.id !== id)), 2600); }), []);
  return (
    <div className="toasts" role="status" aria-live="polite">
      <AnimatePresence>{l.map((t) => <motion.div key={t.id} className="toast" initial={{ y: 30, opacity: 0, scale: .9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 28 }}>{t.m}</motion.div>)}</AnimatePresence>
    </div>
  );
}
