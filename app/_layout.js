import React, { useEffect, useRef } from "react";
import { Pressable, Text, View, StyleSheet, useWindowDimensions } from "react-native";
import { Slot, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StoreProvider, useStore } from "../src/store";
import { getDoc } from "../src/legal";
import AvisoPrivacidade from "../src/screens/Consent";
import { C } from "../src/theme";

export default function RootLayout() {
  return <SafeAreaProvider><StoreProvider><Shell /></StoreProvider></SafeAreaProvider>;
}

const PRIVADAS = ["/admin", "/pedido", "/pedidos", "/conta", "/sacola", "/redefinir-senha"];
const NOMES = { "/camisas": "Camisas", "/sacola": "Sacola", "/conta": "Minha conta", "/pedidos": "Meus pedidos", "/rastreio": "Rastrear pedido", "/admin": "Painel", "/redefinir-senha": "Nova senha" };
const RAIZES = ["/", "/camisas", "/sacola", "/conta"];

function Shell() {
  const { ready, qtdItens, byId, sessao } = useStore();
  const pathname = usePathname(), router = useRouter(), { width } = useWindowDimensions(), largo = width >= 900;
  const paginaRef = useRef(null);
  // a cada troca de página, a animação de entrada recomeça (CSS em public/app.css; some com "reduzir movimento")
  useEffect(() => { const el = paginaRef.current; if (el && el.style) { el.style.animation = "none"; void el.offsetWidth; el.style.animation = ""; } }, [pathname]);

  // título da aba e "noindex" nas páginas privadas (o Google não deve listar sacola, pedidos, conta e painel)
  useEffect(() => {
    if (typeof document === "undefined") return;
    let t = NOMES[pathname] || "";
    const m = pathname.match(/^\/(produto|pedido|legal)\/([^/]+)/);
    if (m && m[1] === "produto" && byId[Number(m[2])]) t = `Camisa ${byId[Number(m[2])].n}`;
    if (m && m[1] === "pedido") t = `Pedido ${m[2]}`;
    if (m && m[1] === "legal") t = getDoc(m[2]).titulo;
    document.title = t ? `${t} · MjStore` : "MjStore · Camisas de futebol clássicas";
    let meta = document.querySelector('meta[name="robots"]');
    const privada = PRIVADAS.some((p) => pathname === p || pathname.startsWith(p + "/"));
    if (privada) { if (!meta) { meta = document.createElement("meta"); meta.setAttribute("name", "robots"); document.head.appendChild(meta); } meta.setAttribute("content", "noindex, nofollow"); }
    else if (meta) meta.remove();
  }, [pathname, byId]);

  if (!ready) return null;
  const ativo = (rota) => (rota === "/" ? pathname === "/" : pathname === rota || pathname.startsWith(rota + "/") || (rota === "/camisas" && pathname.startsWith("/produto")));
  const ir = (rota) => router.push(rota);
  const Link = ({ rota, rotulo, extra }) => (
    <Pressable onPress={() => ir(rota)} accessibilityRole="link" accessibilityState={{ selected: ativo(rota) }} style={s.link}>
      <Text style={[s.linkT, ativo(rota) && { color: C.k, fontWeight: "800" }]}>{rotulo}{extra}</Text>
    </Pressable>);
  const bag = qtdItens ? ` (${qtdItens})` : "";
  const conta = sessao.tipo === "cliente" ? "Minha conta" : "Entrar";
  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="dark" />
      <View style={s.top} accessibilityRole="header">
        {!largo && !RAIZES.includes(pathname) ? <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} accessibilityLabel="Voltar" style={s.voltar}><Text style={{ fontSize: 28, color: C.k }}>‹</Text></Pressable> : null}
        <Pressable onPress={() => ir("/")} accessibilityRole="link" accessibilityLabel="MjStore, página inicial" style={s.alvo}><Text style={s.logo}>MjStore</Text></Pressable>
        <View style={{ flex: 1 }} />
        {largo ? <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Link rota="/camisas" rotulo="Camisas" /><Link rota="/rastreio" rotulo="Rastrear" /><Link rota="/conta" rotulo={conta} /><Link rota="/sacola" rotulo={"Sacola" + bag} />
        </View> : <Pressable onPress={() => ir("/sacola")} accessibilityRole="link" accessibilityLabel={`Sacola${bag}`} style={s.alvo}><Text style={s.linkT}>Sacola{bag}</Text></Pressable>}
      </View>
      <View ref={paginaRef} dataSet={{ pagina: "1" }} style={{ flex: 1 }}><Slot /></View>
      {!pathname.startsWith("/admin") ? <AvisoPrivacidade /> : null}   {/* o aviso é para clientes; não cobre o painel do dono */}
      {!largo ? <View style={s.tabs} accessibilityRole="tablist">
        {[["/", "Início"], ["/camisas", "Camisas"], ["/sacola", "Sacola" + bag], ["/conta", conta]].map(([r, l]) => (
          <Pressable key={r} onPress={() => ir(r)} style={s.tab} accessibilityRole="link" accessibilityState={{ selected: ativo(r) }}><Text style={[s.tabT, ativo(r) && { color: C.k, fontWeight: "800" }]}>{l}</Text></Pressable>))}
      </View> : null}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.w, width: "100%", maxWidth: 1200, alignSelf: "center" },
  top: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.g2 },
  logo: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5, color: C.k },
  voltar: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", marginLeft: -10 }, alvo: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  link: { paddingHorizontal: 14, minHeight: 44, justifyContent: "center" }, linkT: { color: C.g3, fontSize: 15, fontWeight: "500" },
  tabs: { flexDirection: "row", borderTopWidth: 1, borderColor: C.g2, backgroundColor: C.w },
  tab: { flex: 1, alignItems: "center", paddingVertical: 14 }, tabT: { color: C.g3, fontSize: 13 },
});
