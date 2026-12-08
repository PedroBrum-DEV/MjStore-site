import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { brl } from "../ui.js";

// Bandeiras aceitas na InfinitePay. O cartão ilustrativo troca de cor e bandeira em sequência.
const BANDEIRAS = [
  { id: "visa", nome: "VISA", c1: "#1a1f71", c2: "#3b4bc8" },
  { id: "master", nome: "mastercard", c1: "#141414", c2: "#3a3a3a" },
  { id: "elo", nome: "elo", c1: "#0d0d0d", c2: "#2b2b2b" },
  { id: "amex", nome: "AMEX", c1: "#1d6fb8", c2: "#4fa3e3" },
  { id: "hiper", nome: "Hipercard", c1: "#8a1218", c2: "#c8262e" },
];

function Marca({ b }) {
  if (b.id === "master") return <span className="cc__mc" aria-label="Mastercard"><i /><i /></span>;
  return <span className={"cc__bn cc__bn--" + b.id}>{b.nome}</span>;
}

export function CartaoAnimado({ nome, ativo }) {
  const [i, setI] = useState(0);
  useEffect(() => { if (!ativo) return; const t = setInterval(() => setI((x) => (x + 1) % BANDEIRAS.length), 1800); return () => clearInterval(t); }, [ativo]);
  const b = BANDEIRAS[i];
  return (
    <div className="cc" aria-hidden="true">
      <motion.div className="cc__f" animate={{ background: `linear-gradient(135deg, ${b.c1}, ${b.c2})` }} transition={{ duration: 0.6 }}>
        <span className="cc__brilho" />
        <span className="cc__chip" />
        <span className="cc__wifi"><svg viewBox="0 0 24 24"><path d="M8 6a9 9 0 0 1 0 12M12 4a12 12 0 0 1 0 16M4 9a4 4 0 0 1 0 6" /></svg></span>
        <span className="cc__num">•••• •••• •••• ••••</span>
        <span className="cc__nome">{(nome || "Seu nome").toUpperCase().slice(0, 24)}</span>
        <span className="cc__val">MM/AA</span>
        <span className="cc__marca"><AnimatePresence mode="wait"><motion.span key={b.id} initial={{ opacity: 0, y: 8, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.8 }} transition={{ duration: 0.3 }}><Marca b={b} /></motion.span></AnimatePresence></span>
      </motion.div>
    </div>
  );
}

export default function EscolhaPagamento({ metodo, set, pix, cartao, pct, nome }) {
  const op = (id, titulo, sub, valor, icone) => (
    <button type="button" role="radio" aria-checked={metodo === id} className={"pgop" + (metodo === id ? " on" : "")} onClick={() => set(id)}>
      <span className="pgop__r" aria-hidden="true" />
      <span className="pgop__i" aria-hidden="true">{icone}</span>
      <span className="pgop__t"><b>{titulo}</b><small>{sub}</small></span>
      {valor != null && <em>{brl(valor)}</em>}
    </button>
  );
  return (
    <div className="pg">
      <div className="pg__ops" role="radiogroup" aria-label="Forma de pagamento">
        {op("pix", "Pix", `${pct}% de desconto · aprovação na hora`, pix, <svg viewBox="0 0 24 24"><path d="m12 2.5 4.2 4.2-4.2 4.2-4.2-4.2zM12 13.1l4.2 4.2-4.2 4.2-4.2-4.2zM2.5 12l4.2-4.2 4.2 4.2-4.2 4.2zM13.1 12l4.2-4.2 4.2 4.2-4.2 4.2z" /></svg>)}
        {op("cartao", "Cartão de crédito", cartao != null ? `em até 12x de ${brl(cartao / 12)}` : "em até 12x", cartao, <svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19M6 15h4" /></svg>)}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {metodo === "cartao" ? (
          <motion.div key="c" className="pg__det" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35 }}>
            <CartaoAnimado nome={nome} ativo />
            <div className="pg__info"><b>Aceitamos</b><span>Visa, Mastercard, Elo, American Express e Hipercard, em até 12x.</span></div>
          </motion.div>
        ) : (
          <motion.div key="p" className="pg__det" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35 }}>
            <div className="pg__pix"><span className="pg__qr" aria-hidden="true">{Array.from({ length: 25 }, (_, k) => <i key={k} style={{ animationDelay: `${(k * 37) % 900}ms` }} />)}</span>
              <div className="pg__info"><b>Pix com {pct}% de desconto</b><span>Você recebe o QR Code e o copia e cola na página de pagamento. Aprovou, o pedido é confirmado na hora.</span></div></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
