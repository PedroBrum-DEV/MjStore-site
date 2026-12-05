import { Component } from "react";
// Se algo quebrar ao montar a página, mostra uma mensagem (com o detalhe do erro) em vez de deixar a tela branca.
export default class Erro extends Component {
  constructor(p) { super(p); this.state = { erro: null }; }
  static getDerivedStateFromError(erro) { return { erro }; }
  componentDidCatch(erro, info) { try { console.error(erro, info); } catch (e) {} }
  render() {
    const e = this.state.erro;
    if (!e) return this.props.children;
    const det = String((e && (e.stack || e.message)) || e).split("\n").slice(0, 4).join("\n");
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, fontFamily: "system-ui,sans-serif", textAlign: "center", background: "#fff", color: "#111" }}>
        <div style={{ maxWidth: 520 }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>Ops, algo não carregou</h1>
          <p style={{ color: "#555", marginBottom: 18 }}>Toque em recarregar. Se continuar, envie um print desta tela pelo WhatsApp.</p>
          <button onClick={() => location.reload()} style={{ background: "#111", color: "#fff", border: 0, padding: "12px 22px", fontWeight: 700, borderRadius: 4 }}>Recarregar</button>
          <pre style={{ marginTop: 22, fontSize: 11, color: "#888", whiteSpace: "pre-wrap", textAlign: "left", background: "#f4f4f4", padding: 10, borderRadius: 4 }}>{det}</pre>
        </div>
      </div>
    );
  }
}
