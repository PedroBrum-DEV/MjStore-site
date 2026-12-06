import { useEffect, useLayoutEffect, useState } from "react";
import { PREVIA } from "../config.js";
import Desenho from "./Desenho.jsx";

const CHAVE = "mj:intro";
const jaViu = () => { if (PREVIA) return false; try { return sessionStorage.getItem(CHAVE) === "1"; } catch (e) { return false; } };

// Abertura: tela preta, o MJ se desenha e enche de branco, depois o STORE; então a cortina some e o site aparece.
export default function Intro() {
  const [fase, setFase] = useState(() => (jaViu() || (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) ? "fim" : "espera"));
  // antes de pintar a tela: marca que a abertura está ativa (esconde o botão do WhatsApp até ela acabar)
  useLayoutEffect(() => { if (fase !== "fim") document.documentElement.classList.add("intro-on", "intro-vis"); }, []);
  useEffect(() => {
    if (fase !== "espera") return;
    document.documentElement.classList.add("intro-on");
    document.body.style.overflow = "hidden";
    let ok = false; const ir = () => { if (!ok) { ok = true; setFase("luz"); } };
    try { Promise.race([document.fonts.load('240px "Alfa Slab One"', "MJ"), new Promise((r) => setTimeout(r, 1200))]).then(ir, ir); } catch (e) { ir(); }
  }, []);
  useEffect(() => {
    if (fase === "fim") { document.documentElement.classList.remove("intro-on", "intro-vis"); document.body.style.overflow = ""; try { sessionStorage.setItem(CHAVE, "1"); } catch (e) {} return; }
    if (fase === "saida") { document.documentElement.classList.remove("intro-on"); const t = setTimeout(() => setFase("fim"), 1300); return () => clearTimeout(t); }
    if (fase !== "luz") return;
    const t = setTimeout(() => setFase("saida"), 4600);
    const pular = () => setFase("fim");
    window.addEventListener("keydown", pular);
    return () => { clearTimeout(t); window.removeEventListener("keydown", pular); };
  }, [fase]);
  if (fase === "fim") return null;
  return (
    <div className={"intro intro--" + fase} role="presentation" onClick={() => setFase("fim")} aria-hidden="true">
      {fase !== "espera" && <Desenho />}
    </div>
  );
}
