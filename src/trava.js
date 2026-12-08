// Trava a rolagem da página de trás enquanto uma janela está aberta (funciona também no iPhone).
let n = 0, y = 0;
export function travarRolagem() {
  if (typeof document === "undefined") return () => {};
  if (n++ === 0) {
    y = window.scrollY;
    const b = document.body.style;
    Object.assign(b, { position: "fixed", top: `-${y}px`, left: "0", right: "0", width: "100%", overflow: "hidden" });
    document.documentElement.classList.add("trava");
  }
  let solto = false;
  return () => {
    if (solto) return; solto = true;
    if (--n === 0) {
      const b = document.body.style;
      Object.assign(b, { position: "", top: "", left: "", right: "", width: "", overflow: "" });
      document.documentElement.classList.remove("trava");
      window.scrollTo(0, y);
    }
  };
}
