import { useEffect, useState } from "react";
import { PREVIA } from "../config.js";

const CHAVE = "mj:intro";
const jaViu = () => { if (PREVIA) return false; try { return sessionStorage.getItem(CHAVE) === "1"; } catch (e) { return false; } };

// Abertura: tela preta, o MJ vai se formando (o contorno se desenha), enche de branco e então brilha.
export default function Intro() {
  const [fase, setFase] = useState(() => (jaViu() || (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) ? "fim" : "espera"));
  useEffect(() => {
    if (fase !== "espera") return;
    document.documentElement.classList.add("intro-on");
    document.body.style.overflow = "hidden";
    let ok = false; const ir = () => { if (!ok) { ok = true; setFase("luz"); } };
    try { Promise.race([document.fonts.load('240px "Alfa Slab One"', "MJ"), new Promise((r) => setTimeout(r, 1200))]).then(ir, ir); } catch (e) { ir(); }
  }, []);
  useEffect(() => {
    if (fase === "fim") { document.documentElement.classList.remove("intro-on"); document.body.style.overflow = ""; try { sessionStorage.setItem(CHAVE, "1"); } catch (e) {} return; }
    // A cortina preta some enquanto a página já entra por baixo dela: sem buraco entre a animação e o site.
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
      {fase !== "espera" && (
        <svg className="intro__svg" viewBox="0 0 600 260" translate="no">
          <defs>
            <linearGradient id="mjg" gradientUnits="userSpaceOnUse" x1="-300" y1="0" x2="-60" y2="0">
              <stop offset="0" stopColor="#f4f4f4" /><stop offset=".5" stopColor="#ffffff" /><stop offset="1" stopColor="#f4f4f4" />
              <animate attributeName="x1" from="-300" to="700" begin="2.7s" dur="1.4s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .2 1" />
              <animate attributeName="x2" from="-60" to="940" begin="2.7s" dur="1.4s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .2 1" />
            </linearGradient>
          </defs>
          <g className="intro__g">
            <text className="intro__pr" x="300" y="208" textAnchor="middle" fill="url(#mjg)">MJ</text>
            <text className="intro__sf" x="300" y="256" textAnchor="middle">STORE</text>
            <text className="intro__st" x="300" y="256" textAnchor="middle">STORE</text>
            <text className="intro__tr" x="300" y="208" textAnchor="middle">MJ</text>
          </g>
        </svg>
      )}
    </div>
  );
}
