import { PREVIA } from "../config.js";
import { Link } from "react-router-dom";
import { EMPRESA as E, WHATS_NUM, dado } from "../config.js";
import { DOCS_LISTA } from "../legal.js";
export default function Footer({ onPriv }) {
  return (
    <footer className="ft"><div className="wrap">
      <div className="ft__g">
        <div><div className="logo" style={{ color: "#fff" }}><i>MJ</i>STORE</div>
          <p>Camisas de futebol retrô de seleções e clubes. Pix com desconto ou cartão em até 12x. Entregamos em todo o Brasil.</p>
          <p>WhatsApp: <a style={{ display: "inline" }} href={`https://wa.me/${WHATS_NUM}`} target="_blank" rel="noopener noreferrer">{E.whats}</a><br />{E.horario}</p>
          <div className="pays"><span>PIX</span><span>10% OFF</span></div></div>
        <div><h3>Loja</h3><Link to="/camisas">Todas as camisas</Link><Link to="/camisas?f=sel">Seleções</Link><Link to="/camisas?f=clu">Clubes</Link><Link to="/torcida">Torcida MjStore</Link><Link to="/qualidade">Nossa qualidade</Link><Link to="/rastreio">Rastrear pedido</Link><Link to="/conta">Minha conta</Link><Link to="/pontos">Programa de pontos</Link></div>
        <div><h3>Ajuda</h3>{DOCS_LISTA.map(([k, t]) => <Link key={k} to={`/legal/${k}`}>{t}</Link>)}<a href="#cookies" onClick={(e) => { e.preventDefault(); onPriv(); }}>Preferências de cookies</a>{PREVIA && <Link to="/admin">Painel da loja (teste)</Link>}</div>
        <div><h3>Pagamento</h3><p style={{ marginTop: 0 }}>Pix com desconto ou cartão de crédito em até 12x, pela InfinitePay. O pedido é confirmado na hora, assim que o pagamento é aprovado.</p></div>
      </div>
      <div className="ft__end">{dado(E.razao)} · CNPJ {dado(E.cnpj)}<br />{dado(E.endereco)} · {dado(E.email)}<br />© {new Date().getFullYear()} {E.fantasia}. Todos os direitos reservados.</div>
    </div></footer>
  );
}
