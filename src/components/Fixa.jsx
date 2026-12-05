import { useEffect, useState } from "react";

// Lei de Fitts (distância): o botão principal fica ao alcance do polegar quando o original sai da tela.
export function useForaDaTela(ref) {
  const [fora, setFora] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver(([x]) => setFora(!x.isIntersecting), { threshold: 0 });
    o.observe(el); return () => o.disconnect();
  });
  return fora;
}
export const BarraFixa = ({ mostrar, children }) => <div className={"fixa" + (mostrar ? " fixa--on" : "")} aria-hidden={!mostrar} inert={!mostrar ? "" : undefined}>{children}</div>;
