import { Linking, Platform } from "react-native";

// Abre um endereço. No navegador, window.open depois de uma chamada assíncrona é bloqueado como pop-up:
// chame esta função direto do toque (antes de qualquer await) ou use mesmaAba para redirecionar a página.
export function abrir(url, { mesmaAba = false } = {}) {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    if (mesmaAba) window.location.assign(url); else window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  Linking.openURL(url);
}

// Baixa um arquivo JSON (exportação dos dados da conta). Só funciona no navegador.
export function baixarJson(nome, obj) {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
