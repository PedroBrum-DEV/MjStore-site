import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLoja } from "../store.js";
import { api } from "../api.js";

// Efeito Zeigarnik: tarefa deixada pela metade fica na cabeça. Lembra o cliente de um Pix ainda não pago.
export default function PedidoPendente() {
  const S = useLoja(), loc = useLocation(), [p, setP] = useState(null), [fechou, setFechou] = useState(() => { try { return sessionStorage.getItem("mj:pend") === "1"; } catch (e) { return false; } });
  const ult = S.pedidosLocais[0];
  useEffect(() => {
    if (!ult || !ult.token || fechou) return; let vivo = true;
    api.get(`/api/pedidos/${encodeURIComponent(ult.id)}`, { auth: false, headers: { "X-Pedido-Token": ult.token } }).then((r) => vivo && setP(r.status === "aguardando" ? r : null)).catch(() => {});
    return () => { vivo = false; };
  }, [ult && ult.id, fechou]);
  if (!p || fechou || /^\/(pedido|sacola|admin)/.test(loc.pathname)) return null;
  const fechar = () => { try { sessionStorage.setItem("mj:pend", "1"); } catch (e) {} setFechou(true); };
  return (
    <div className="pend" role="status"><span>Seu pedido <b>{p.id}</b> está esperando o Pix.</span>
      <Link to={`/pedido/${encodeURIComponent(p.id)}?token=${encodeURIComponent(ult.token)}`}>Concluir pagamento</Link>
      <button onClick={fechar} aria-label="Dispensar aviso">×</button></div>
  );
}
