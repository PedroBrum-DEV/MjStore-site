// A marca desenhada: o contorno do MJ se traça e enche de branco, depois o STORE faz o mesmo.
// Usada na abertura do site (tempos originais) e na tela de carregamento do login (a mesma animação, mais rápida).
export default function Desenho({ id = "mjg", ini = 2.7, dur = 1.4, fim = 700 }) {
  const ks = { fill: "freeze", calcMode: "spline", keyTimes: "0;1", keySplines: ".45 0 .2 1" };
  return (
    <svg className="intro__svg" viewBox="0 0 600 260" translate="no">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="-300" y1="0" x2="-60" y2="0">
          <stop offset="0" stopColor="#f4f4f4" /><stop offset=".5" stopColor="#ffffff" /><stop offset="1" stopColor="#f4f4f4" />
          <animate attributeName="x1" from="-300" to={fim} begin={ini + "s"} dur={dur + "s"} {...ks} />
          <animate attributeName="x2" from="-60" to={fim + 240} begin={ini + "s"} dur={dur + "s"} {...ks} />
        </linearGradient>
      </defs>
      <g className="intro__g">
        <text className="intro__pr" x="300" y="208" textAnchor="middle" fill={"url(#" + id + ")"}>MJ</text>
        <text className="intro__sf" x="300" y="256" textAnchor="middle">STORE</text>
        <text className="intro__st" x="300" y="256" textAnchor="middle">STORE</text>
        <text className="intro__tr" x="300" y="208" textAnchor="middle">MJ</text>
      </g>
    </svg>
  );
}
