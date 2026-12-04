import React from "react";
import Svg, { Defs, ClipPath, G, Rect, Path } from "react-native-svg";

// Camisa desenhada em SVG (mesmo desenho da loja web).
export default function Shirt({ t, c, ov, width = 160 }) {
  const [a, b, d] = c;
  const body = ov
    ? "M66 12L34 26 2 76l30 16 12-16v132h112V76l12 16 30-16-32-50-32-14Q100 40 66 12Z"
    : "M70 10L40 22 8 70l28 18 16-18v138h96V70l16 18 28-18-32-48-30-12Q100 36 70 10Z";
  const collar = ov ? "M66 12Q100 44 134 12L126 8Q100 32 74 8Z" : "M70 10Q100 38 130 10L122 6Q100 26 78 6Z";
  return (
    <Svg width={width} height={(width * 220) / 200} viewBox="0 0 200 220">
      <Defs><ClipPath id="cp"><Path d={body} /></ClipPath></Defs>
      <G clipPath="url(#cp)">
        <Rect width="200" height="220" fill={a} />
        {t === "stripes" && [0, 1, 2, 3, 4, 5].map((i) => <Rect key={i} x={52 + i * 32} y="0" width="16" height="220" fill={b} />)}
        {t === "hoops" && [0, 1, 2, 3, 4].map((i) => <Rect key={i} x="0" y={40 + i * 40} width="200" height="20" fill={b} />)}
        {t === "sash" && <Path d="M30 20L80 20L180 190V230H128L30 70Z" fill={b} />}
      </G>
      <Path d={collar} fill={d} />
    </Svg>
  );
}
