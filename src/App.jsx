import { useEffect, useState, useLayoutEffect, lazy, Suspense } from "react";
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
import Progresso from "./components/Progresso.jsx";
import PedidoPendente from "./components/PedidoPendente.jsx";
import Consent from "./components/Consent.jsx";
import Home from "./pages/Home.jsx";
import Catalogo from "./pages/Catalogo.jsx";
import Produto from "./pages/Produto.jsx";
import Checkout from "./pages/Checkout.jsx";
import { Pedido, Pedidos, Rastreio } from "./pages/Pedido.jsx";
import { Conta, Redefinir } from "./pages/Conta.jsx";
import Cupons from "./pages/Cupons.jsx";
import { Legal, NaoEncontrada } from "./pages/Outras.jsx";
const Admin = lazy(() => import("./pages/Admin.jsx"));

export default function App() {
  const S = useLoja(), loc = useLocation(), tipo = useNavigationType();
  const [consent, setConsent] = useState(false);
  useEffect(() => { iniciar().then(() => setConsent(!S.consent)); }, []);
  useLayoutEffect(() => {
    const pos = (window.__pos ||= {});
    const k = loc.key;
    const volta = tipo === "POP" && pos[k] != null;
    window.scrollTo({ top: volta ? pos[k] : 0, left: 0, behavior: "instant" });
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
      <main id="conteudo" tabIndex={-1} key={loc.pathname} className="pg">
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
          <Route path="/conta" element={<Conta />} />
          <Route path="/redefinir-senha" element={<Redefinir />} />
          <Route path="/legal/:doc" element={<Legal />} />
          <Route path="/admin" element={<Suspense fallback={null}><Admin /></Suspense>} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </main>
      <BarraComparar />
      <CupomBoasVindas />
      <Footer onPriv={() => setConsent(true)} />
      <Consent mostrar={consent} fechar={() => setConsent(false)} />
      <a className="fab" href={`https://wa.me/${WHATS_NUM}`} target="_blank" rel="noopener noreferrer" aria-label="Falar no WhatsApp"><svg viewBox="0 0 32 32"><path d="M16 3a13 13 0 0 0-11 19.8L3 29l6.4-1.7A13 13 0 1 0 16 3Zm0 2.4a10.6 10.6 0 1 1-5.6 19.6l-.4-.2-3.8 1 1-3.7-.3-.4A10.6 10.6 0 0 1 16 5.4Zm-4 5.2c-.3 0-.7.1-1 .5-.4.4-1.3 1.2-1.3 3s1.3 3.5 1.5 3.8c.2.2 2.600 4.100 6.400 5.600 3.100 1.200 3.700 1 4.400.9.700-.1 2.200-.9 2.500-1.800.3-.9.3-1.600.2-1.800-.1-.2-.4-.3-.8-.5l-2.500-1.200c-.3-.1-.6-.2-.8.200l-1.100 1.400c-.2.200-.4.300-.8.100-.4-.2-1.600-.6-3-1.900-1.100-1-1.900-2.300-2.100-2.700-.2-.4 0-.6.200-.8l.6-.7c.2-.2.200-.4.400-.6.100-.3 0-.5 0-.7l-1.100-2.700c-.3-.7-.6-.6-.8-.6h-.7Z" /></svg></a>
      <Toasts />
    </>
  );
}
