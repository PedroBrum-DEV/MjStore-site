import { travarRolagem } from "../trava.js";
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Arte from "./Arte.jsx";
import { useLoja, linhas, subtotal, chg, rm, fecharSacola } from "../store.js";
import { nomeProduto, brl } from "../ui.js";

export default function Drawer() {
  const S = useLoja(), nav = useNavigate(), ls = linhas(), sub = subtotal(), min = Number(S.loja.frete_gratis_minimo) || 399, falta = Math.max(0, min - sub), pct = Math.min(100, (sub / min) * 100);
  useEffect(() => { if (!S.drawer) return; const f = (e) => e.key === "Escape" && fecharSacola(); document.addEventListener("keydown", f); const soltar = travarRolagem(); return () => { document.removeEventListener("keydown", f); soltar(); }; }, [S.drawer]);
  return (
    <AnimatePresence>
      {S.drawer && <>
        <motion.div key="s" className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={fecharSacola} />
        <motion.aside key="d" className="drawer" role="dialog" aria-label="Sacola" aria-modal="true" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: .22, ease: "easeOut" }}>
          <div className="drawer__h"><h2>Sua sacola</h2><button className="ibtn" onClick={fecharSacola} aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
          {ls.length > 0 && <div className="free">{falta > 0 ? <>Faltam <b>{brl(falta)}</b> para o <b>frete grátis</b></> : <b>Você ganhou frete grátis!</b>}<div className="free__bar"><motion.i initial={false} animate={{ width: pct + "%" }} transition={{ duration: .3 }} /></div></div>}
          <div className="drawer__b">
            {ls.length === 0 ? <div className="empty"><h2>Sacola vazia</h2><p>Escolha uma camisa para começar.</p><Link to="/camisas" className="btn btn--gold" onClick={fecharSacola}>Ver camisas</Link></div> :
              <AnimatePresence initial={false}>{ls.map((l) => { const p = S.byId[l.id]; return (
                <motion.div key={l.id + l.size} layout className="line" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="line__pic"><Arte p={p} /></div>
                  <div><div className="line__n">{nomeProduto(p)}</div><div className="line__m">Tam. {l.size}</div>
                    <div className="qty"><button onClick={() => chg(l.id, l.size, -1)} aria-label="Diminuir">−</button><span>{l.q}</span><button onClick={() => chg(l.id, l.size, 1)} aria-label="Aumentar">+</button></div><br />
                    <button className="line__x" onClick={() => rm(l.id, l.size)}>Remover</button></div>
                  <b>{brl(p.p * l.q)}</b>
                </motion.div>); })}</AnimatePresence>}
          </div>
          {ls.length > 0 && <div className="drawer__f">
            <div className="row row--t"><span>Subtotal</span><span>{brl(sub)}</span></div>
            <small style={{ color: "var(--ink3)" }}>No Pix: {brl(sub * (1 - (Number(S.loja.pix_desconto_pct) || 0) / 100))}. Frete calculado no checkout.</small>
            <button className="btn btn--gold btn--block" onClick={() => { fecharSacola(); nav("/sacola"); }}>Finalizar compra</button>
          </div>}
        </motion.aside></>}
    </AnimatePresence>
  );
}
