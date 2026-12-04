import { useRouter } from "expo-router";

// Endereços do site. Toda navegação passa por aqui, então as URLs ficam num só lugar.
const qs = (base, p) => { const q = Object.entries(p).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&"); return q ? `${base}?${q}` : base; };
export function rota(nome, p = {}) {
  switch (nome) {
    case "home": return "/";
    case "cat": return qs("/camisas", { f: p.f, k: p.k, q: p.q, title: p.title });
    case "prod": return `/produto/${p.id}`;
    case "bag": return "/sacola";
    case "conta": return "/conta";
    case "pedidos": return "/pedidos";
    case "pedido": return qs(`/pedido/${p.id}`, { token: p.token });
    case "rastreio": return qs("/rastreio", { id: p.id, token: p.token });
    case "legal": return `/legal/${p.doc}`;
    case "adm": return qs("/admin", { aba: p.aba });
    default: return "/";
  }
}
// go(nome, parâmetros, trocar): trocar = true substitui a página atual no histórico (o botão Voltar não volta para ela).
export function useGo() {
  const router = useRouter();
  return (nome, p = {}, trocar = false) => { const h = rota(nome, p); if (trocar) router.replace(h); else router.push(h); };
}
