import { useLayoutEffect, useRef } from "react";
// Entrada suave ao rolar: aparece uma vez, só com opacidade e um deslocamento curto.
export default function Reveal({ children, as: T = "div", className = "", delay = 0, style, ...r }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("rv");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { el.classList.add("rv-in"); io.unobserve(el); } }), { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <T ref={ref} className={className} style={delay ? { ...style, "--rvd": delay + "s" } : style} {...r}>{children}</T>;
}
