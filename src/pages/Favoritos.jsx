import { Link } from "react-router-dom";
import { useEffect } from "react";
import { useLoja } from "../store.js";
import Arara from "../components/Arara.jsx";

export default function Favoritos() {
  const S = useLoja(), itens = (S.favs || []).map((id) => S.byId[id]).filter(Boolean);
  useEffect(() => { document.title = "Favoritos · MjStore"; }, []);
  return (
    <div className="wrap page">
      <nav className="crumbs"><Link to="/">Início</Link> / Favoritos</nav>
      <div className="page__h"><h1>Favoritos</h1><p>{itens.length ? `${itens.length} ${itens.length === 1 ? "camisa salva" : "camisas salvas"}. Toque no coração para tirar da lista.` : "As camisas que você salvar ficam penduradas aqui."}</p></div>
      {itens.length ? <Arara itens={itens} grade /> : <div className="empty"><h2>Nenhuma camisa favorita ainda</h2><p>Toque no coração de uma camisa para guardar aqui.</p><Link to="/camisas" className="btn">Ver camisas</Link></div>}
    </div>
  );
}
