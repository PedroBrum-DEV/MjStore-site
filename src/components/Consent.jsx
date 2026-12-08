import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { confirmarConsent } from "../store.js";
export default function Consent({ mostrar, fechar }) {
  const ok = (stats) => { confirmarConsent(stats); fechar(); };
  return (
    <AnimatePresence>{mostrar && (
      <motion.div className="consent" role="dialog" aria-label="Privacidade" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30, delay: .6 }}>
        <p>Usamos seus dados (nome, e-mail, telefone e endereço) só para cobrar, entregar e falar com você sobre o pedido. O pagamento (Pix ou cartão) é feito na página segura da InfinitePay. Guardamos a sacola neste navegador. Você pode pedir acesso, correção ou exclusão a qualquer momento. <Link to="/legal/privacidade">Política de privacidade</Link></p>
        <div className="r"><button className="btn btn--sm" onClick={() => ok(false)}>Entendi</button><button className="btn btn--sm btn--light" onClick={() => ok(true)}>Entendi e permito estatísticas</button></div>
      </motion.div>)}</AnimatePresence>
  );
}
