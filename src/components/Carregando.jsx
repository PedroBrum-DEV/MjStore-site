import { useEffect, useState } from "react";
import Desenho from "./Desenho.jsx";

// Tela de carregamento do login e do cadastro: a mesma animação da abertura (MJ e STORE se desenhando na tela preta), mais rápida.
// Fica no topo do app (e não dentro da página de conta), então continua visível quando a página troca de "entrar" para "minha conta".
export const VEL = 0.5; // fração do tempo da abertura
export const DURACAO = Math.round(3800 * VEL) + 60; // ms até o STORE terminar de encher
let atual = null; const ouvintes = new Set();
const mudar = (v) => { atual = v; ouvintes.forEach((f) => f(v)); };
let t0 = 0, fecha = 0;
export const carregando = {
  mostrar: () => { clearTimeout(fecha); t0 = Date.now(); mudar({ saida: false, k: t0 }); },
  // espera a animação terminar (sem passar do necessário); o chamador navega logo depois, e a cortina se dissolve sobre a página nova
  async terminar() { const f = DURACAO - (Date.now() - t0); if (f > 0) await new Promise((r) => setTimeout(r, f)); },
  ok: () => { mudar({ saida: true, k: t0 }); clearTimeout(fecha); fecha = setTimeout(() => mudar(null), 1000); },
  fechar: () => { clearTimeout(fecha); mudar(null); },
};

export default function Carregando() {
  const [e, setE] = useState(atual);
  useEffect(() => { ouvintes.add(setE); return () => ouvintes.delete(setE); }, []);
  // Enquanto a cortina existir (inclusive dissolvendo), o botão do WhatsApp fica escondido; volta só com a página pronta.
  useEffect(() => { document.documentElement.classList.toggle("ldgm-vis", !!e); }, [!!e]);
  useEffect(() => {
    if (!e) return;
    document.body.style.overflow = e.saida ? "" : "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [e && e.saida, !!e]);
  if (!e) return null;
  return (
    <div className={"ldgm" + (e.saida ? " ldgm--saida" : "")} role="alert" aria-live="assertive" aria-busy={!e.saida} aria-label="Carregando">
      <div className="ldgm__c">
      <Desenho id="mjgl" ini={+(2.7 * VEL).toFixed(2)} dur={+(1.4 * VEL).toFixed(2)} />
      <i className="ldgm__sp" aria-hidden="true" />
      </div>
    </div>
  );
}
