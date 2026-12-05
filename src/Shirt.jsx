import { useId } from "react";
// Camisa desenhada em SVG (usada quando o produto ainda não tem foto).
export default function Shirt({ t, c, ov, num, costas, nome, className = "" }) {
  const id = useId().replace(/:/g, "");
  const [a, b, d] = Array.isArray(c) && c.length >= 3 ? c : ["#0E3B2B", "#F4ECDC", "#111"];
  const body = ov ? "M66 12L34 26 2 76l30 16 12-16v132h112V76l12 16 30-16-32-50-32-14Q100 40 66 12Z" : "M70 10L40 22 8 70l28 18 16-18v138h96V70l16 18 28-18-32-48-30-12Q100 36 70 10Z";
  const collar = ov ? "M66 12Q100 44 134 12L126 8Q100 32 74 8Z" : "M70 10Q100 38 130 10L122 6Q100 26 78 6Z";
  return (
    <svg className={"shirt " + className} viewBox="0 0 200 220" role="img" aria-label={costas ? "Desenho da camisa, de costas" : "Desenho da camisa"}>
      <defs>
        <clipPath id={id + "c"}><path d={body} /></clipPath>
        <linearGradient id={id + "g"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
        <pattern id={id + "w"} width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0L4 4M4 0L0 4" stroke="#000" strokeOpacity=".07" strokeWidth=".6" /></pattern>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="200" height="220" fill={a} />
        {t === "stripes" && [0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={52 + i * 32} y="0" width="16" height="220" fill={b} />)}
        {t === "hoops" && [0, 1, 2, 3, 4].map((i) => <rect key={i} x="0" y={40 + i * 40} width="200" height="20" fill={b} />)}
        {t === "sash" && <path d="M30 20L80 20L180 190V230H128L30 70Z" fill={b} />}
        <rect width="200" height="220" fill={`url(#${id}w)`} /><rect width="200" height="220" fill={`url(#${id}g)`} />
      </g>
      <path d={body} fill="none" stroke="#000" strokeOpacity=".18" strokeWidth="1.2" />
      <path d={costas ? (ov ? "M66 12Q100 26 134 12L126 8Q100 18 74 8Z" : "M70 10Q100 24 130 10L122 6Q100 16 78 6Z") : collar} fill={d} />
      {costas ? <g fill={d} fillOpacity=".92" textAnchor="middle" fontFamily="Anton,Impact,sans-serif"><text x="100" y="88" fontSize="15" letterSpacing="2">{(nome || "").toUpperCase().slice(0, 12)}</text><text x="100" y="150" fontSize="64">{num || "10"}</text></g> : num ? <text x="100" y="140" textAnchor="middle" fontFamily="Anton,Impact,sans-serif" fontSize="58" fill={d} fillOpacity=".9">{num}</text> : null}
    </svg>
  );
}
