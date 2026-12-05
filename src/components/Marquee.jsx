import { useRef } from "react";
import { motion, useScroll, useVelocity, useSpring, useTransform, useMotionValue, useAnimationFrame } from "framer-motion";
import { reduzido } from "../ui.js";
// Letreiro que corre sozinho e acelera conforme você rola a página.
export default function Marquee({ itens }) {
  const x = useMotionValue(0), base = useRef(-0.6), { scrollY } = useScroll();
  const vel = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const fator = useTransform(vel, [-1500, 0, 1500], [-5, 0, 5], { clamp: false });
  const dir = useRef(1);
  useAnimationFrame((t, d) => {
    if (reduzido()) return;
    let mv = dir.current * base.current * (d / 16);
    const f = fator.get(); if (f < 0) dir.current = -1; else if (f > 0) dir.current = 1; mv += dir.current * mv * Math.abs(f);
    let n = x.get() + mv; if (n <= -50) n += 50; if (n > 0) n -= 50; x.set(n);
  });
  const t = [...itens, ...itens];
  return (
    <div className="mq" aria-hidden="true"><motion.div className="mq__t" style={{ x: useTransform(x, (v) => v + "%") }}>
      {[0, 1].map((k) => <div key={k} style={{ display: "inline-flex" }}>{t.map((s, i) => <span key={i}>{s}</span>)}</div>)}
    </motion.div></div>
  );
}
