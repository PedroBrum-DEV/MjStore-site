import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiErro } from "./api";
import { useStore } from "./store";

// Um pedido. Quem comprou sem conta abre com a senha de acesso do pedido (do link do e-mail ou guardada neste navegador); quem tem conta, pela conta.
export function usePedido(id, tokenUrl, { atualizar = false } = {}) {
  const { sessao, tokenLocal } = useStore();
  const tk = tokenUrl || tokenLocal(id);
  const [p, setP] = useState(null), [erro, setErro] = useState(""), [carregando, setCarregando] = useState(true);
  const ref = useRef(p); ref.current = p;
  const carregar = useCallback(async () => {
    if (!tk && !sessao.pronta) return;
    try {
      let r;
      if (tk) r = await api.get(`/api/pedidos/${id}`, { auth: false, headers: { "X-Pedido-Token": tk } });
      else if (sessao.tipo === "cliente") r = await api.get(`/api/conta/pedidos/${id}`);
      else throw new ApiErro(404, "sem_acesso", "Não foi possível abrir este pedido neste navegador. Use o link do e-mail do pedido ou entre na sua conta.");
      setP(r); setErro("");
    } catch (e) { setErro(e.message); }
    setCarregando(false);
  }, [id, tk, sessao.pronta, sessao.tipo]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => {   // enquanto aguarda o pagamento, olha de novo a cada 10 s
    if (!atualizar) return;
    const t = setInterval(() => { if (ref.current && ref.current.status === "aguardando") carregar(); }, 10000);
    return () => clearInterval(t);
  }, [atualizar, carregar]);
  const token = tk || (p && p.token) || "";
  const cab = token ? { "X-Pedido-Token": token } : {};
  return { p, erro, carregando, carregar, token, cab };
}

// Lista de pedidos: os da conta (se logado) e os feitos neste navegador sem conta.
export function usePedidos() {
  const { sessao, pedidosLocais } = useStore();
  const [lista, setLista] = useState(null), [erro, setErro] = useState("");
  useEffect(() => {
    if (!sessao.pronta) return;
    let vivo = true;
    (async () => {
      try {
        let conta = []; if (sessao.tipo === "cliente") conta = await api.get("/api/conta/pedidos");
        const jaTem = new Set(conta.map((x) => x.id));
        const rs = await Promise.allSettled(pedidosLocais.filter((x) => !jaTem.has(x.id)).map((x) => api.get(`/api/pedidos/${x.id}`, { auth: false, headers: { "X-Pedido-Token": x.token } }).then((r) => ({ ...r, token: x.token }))));
        const locais = rs.filter((r) => r.status === "fulfilled").map((r) => r.value);
        if (vivo) setLista([...conta, ...locais].sort((a, b) => String(b.criado).localeCompare(String(a.criado))));
      } catch (e) { if (vivo) setErro(e.message); }
    })();
    return () => { vivo = false; };
  }, [sessao.pronta, sessao.tipo, pedidosLocais.length]);
  return { lista, erro };
}
