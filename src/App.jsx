import { useEffect, useState, useLayoutEffect, useRef, lazy, Suspense } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { Routes, Route, useLocation, useNavigationType } from "react-router-dom";
import { iniciar, useLoja } from "./store.js";
import { WHATS_NUM, PREVIA } from "./config.js";
import Header, { Promo } from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import Intro from "./components/Intro.jsx";
import Favoritos from "./pages/Favoritos.jsx";
import Carrinho from "./pages/Carrinho.jsx";
import Carregando from "./components/Carregando.jsx";
import Toasts from "./components/Toasts.jsx";
import { Time, Comparar, BarraComparar, Quiz, CupomBoasVindas } from "./pages/Extras.jsx";
import { Atendente, Torcida, Qualidade } from "./components/Diferenciais.jsx";
import Progresso from "./components/Progresso.jsx";
import PedidoPendente from "./components/PedidoPendente.jsx";
import Consent from "./components/Consent.jsx";
import Home from "./pages/Home.jsx";
import Catalogo from "./pages/Catalogo.jsx";
import Produto from "./pages/Produto.jsx";
import Checkout from "./pages/Checkout.jsx";
import Pontos from "./pages/Pontos.jsx";
import { Pedido, Pedidos, Rastreio } from "./pages/Pedido.jsx";
import { Conta, Redefinir } from "./pages/Conta.jsx";
import Cupons from "./pages/Cupons.jsx";
import { Legal, NaoEncontrada } from "./pages/Outras.jsx";
const Admin = lazy(() => import("./pages/Admin.jsx"));

const reduzido = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

export default function App() {
  const S = useLoja(), loc = useLocation(), tipo = useNavigationType();
  const [consent, setConsent] = useState(false);
  useEffect(() => { iniciar().then(() => setConsent(!S.consent)); }, []);
  // Link de indicação (?cupom=IND…): guarda o cupom e a sacola aplica sozinha.
  useEffect(() => { try { const c = new URLSearchParams(window.location.search).get("cupom"); if (c && /^[A-Z0-9]{4,24}$/i.test(c)) { localStorage.setItem("mj:cupom", c.toUpperCase()); localStorage.setItem("mj:bv", "1"); } } catch (e) {} }, []);
  // Rolagem: ao trocar de página, só vai para o topo (ou volta à posição anterior) depois que a página antiga saiu.
  const alvo = useRef(0), caminho = useRef(loc.pathname);
  const rolar = () => window.scrollTo({ top: alvo.current, left: 0, behavior: "instant" });
  useLayoutEffect(() => {
    const pos = (window.__pos ||= {});
    const k = loc.key;
    alvo.current = tipo === "POP" && pos[k] != null ? pos[k] : 0;
    if (caminho.current === loc.pathname || reduzido()) rolar();   // mesma página (ex.: filtro) ou sem animação: rola na hora
    caminho.current = loc.pathname;
    return () => { pos[k] = window.scrollY; };
  }, [loc.key]);
  // O painel da loja é uma tela à parte: sem cabeçalho, busca, menu nem rodapé da loja.
  if (loc.pathname.startsWith("/admin")) return (
    <>
      <Carregando />
      <Progresso />
      <Suspense fallback={null}><Admin /></Suspense>
      <Toasts />
    </>
  );
  return (
    <>
      <Carregando />
      <Intro />
      <a className="skip" href="#conteudo">Ir para o conteúdo</a>
      <Progresso />
      <Promo />
      <PedidoPendente />
      <Header />
      <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false} onExitComplete={rolar}>
      <motion.main id="conteudo" tabIndex={-1} key={loc.pathname} className="pg"
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { duration: .42, ease: [.22, 1, .36, 1] } }}
        exit={{ opacity: 0, y: -8, transition: { duration: .18, ease: [.4, 0, 1, 1] } }}
        onAnimationComplete={(d) => { const el = document.getElementById("conteudo"); if (el && d && d.y === 0) el.style.transform = ""; }}>
        <Routes location={loc}>
          <Route path="/" element={<Home />} />
          <Route path="/camisas" element={<Catalogo />} />
          <Route path="/produto/:id" element={<Produto />} />
          <Route path="/favoritos" element={<Favoritos />} />
          <Route path="/cupons" element={<Cupons />} />
          <Route path="/carrinho" element={<Carrinho />} />
          <Route path="/sacola" element={<Checkout />} />
          <Route path="/pedido/:id" element={<Pedido />} />
          <Route path="/pedidos" element={<Pedidos />} />
          <Route path="/rastreio" element={<Rastreio />} />
          <Route path="/time/:k" element={<Time />} />
          <Route path="/comparar" element={<Comparar />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/torcida" element={<Torcida />} />
          <Route path="/qualidade" element={<Qualidade />} />
          <Route path="/conta" element={<Conta />} />
          <Route path="/pontos" element={<Pontos />} />
          <Route path="/redefinir-senha" element={<Redefinir />} />
          <Route path="/legal/:doc" element={<Legal />} />
          <Route path="/admin" element={<Suspense fallback={null}><Admin /></Suspense>} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </motion.main>
      </AnimatePresence>
      </MotionConfig>
      <BarraComparar />
      <CupomBoasVindas />
      <Footer onPriv={() => setConsent(true)} />
      <Consent mostrar={consent} fechar={() => setConsent(false)} />
      <Atendente />
      <Toasts />
    </>
  );
}
