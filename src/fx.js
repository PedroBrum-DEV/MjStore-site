import { reduzido } from "./ui.js";
// Camisa "voa" do produto até a sacola e a sacola dá um pulinho.
export function voar(origem) {
  const alvo = document.getElementById("bag-btn");
  if (!origem || !alvo) return;
  const svg = origem.querySelector("svg.shirt, img");
  const a = (svg || origem).getBoundingClientRect(), b = alvo.getBoundingClientRect();
  if (!reduzido() && svg) {
    const f = document.createElement("div"); f.className = "fly"; f.innerHTML = svg.outerHTML;
    f.style.left = a.left + a.width / 2 - 45 + "px"; f.style.top = a.top + a.height / 2 - 45 + "px"; document.body.appendChild(f);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const an = f.animate([{ transform: "translate(0,0) scale(1) rotate(0)", opacity: 1 }, { transform: `translate(${dx * .55}px,${dy * .55 - 120}px) scale(.7) rotate(-14deg)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(.12) rotate(24deg)`, opacity: .4 }], { duration: 520, easing: "cubic-bezier(.5,0,.4,1)" });
    an.onfinish = () => { f.remove(); alvo.animate([{ transform: "scale(1)" }, { transform: "scale(1.35) rotate(-8deg)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" }); };
  } else alvo.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 300 });
}
