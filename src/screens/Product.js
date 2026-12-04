import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import ProdutoImagem from "../components/ProdutoImagem";
import { Carregando, ErroCarga } from "../components/Estado";
import { brl } from "../format";
import { useStore } from "../store";
import { useGo } from "../nav";
import { C } from "../theme";
import { Btn, Chip } from "../components/ui";

export default function Product({ id }) {
  const go = useGo();
  const { byId, catStatus, carregarCatalogo, produtos, add, loja, evento } = useStore();
  const p = byId[Number(id)];
  const [size, setSize] = useState(""), [added, setAdded] = useState(false), [foto, setFoto] = useState(0);
  useEffect(() => { if (p) evento("viu_produto", { produto: p.id }); }, [p && p.id]);
  if (!p) {
    if (catStatus === "carregando" && !produtos.length) return <Carregando />;
    if (catStatus === "erro" && !produtos.length) return <ErroCarga onTentar={carregarCatalogo} />;
    return <View style={{ padding: 32, alignItems: "center" }}><Text style={{ fontSize: 20, fontWeight: "700", color: C.k }}>Esta camisa não está mais disponível.</Text><View style={{ height: 16 }} /><Btn title="Ver todas as camisas" onPress={() => go("cat", {})} /></View>;
  }
  const out = !p.disponivel, pct = Number(loja.pix_desconto_pct) || 0;
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={s.pic}><ProdutoImagem p={p} width={280} foto={foto} /></View>
      {(p.imagens || []).length > 1 ? <View style={{ flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 10 }}>{p.imagens.map((_, j) => (
        <Pressable key={j} onPress={() => setFoto(j)} accessibilityLabel={`Ver foto ${j + 1}`} style={[s.mini, foto === j && { borderColor: C.k }]}><ProdutoImagem p={p} width={52} foto={j} /></Pressable>))}</View> : null}
      <View style={{ padding: 16 }}>
        {p.tag ? <Text style={{ color: C.red, fontWeight: "600" }}>{p.tag}</Text> : null}
        <Text style={s.name} accessibilityRole="header">Camisa {p.n}</Text>
        <Text style={{ color: C.g3, marginTop: 4 }}>{p.s}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 }}>
          <Text style={s.price}>{brl(p.p)}</Text>{p.o ? <Text style={s.old}>{brl(p.o)}</Text> : null}
        </View>
        {pct > 0 && loja.pix ? <Text style={{ color: C.g3, marginTop: 4 }}>Ou {brl(p.p * (1 - pct / 100))} no Pix ({pct}% off)</Text> : null}
        <Text style={s.lbl}>Tamanho</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{p.z.map((z) => <Chip key={z} label={z} on={size === z} onPress={() => { setSize(z); setAdded(false); }} />)}</View>
        <Text style={{ color: C.g3, marginTop: 4 }}>{[p.g, p.cor, p.e ? `Envio: ${p.e}` : ""].filter(Boolean).join(" · ")}</Text>
        {p.qtd > 0 && p.qtd <= 5 ? <Text style={{ color: C.red, marginTop: 6 }}>Últimas {p.qtd} unidades</Text> : null}
        <View style={{ marginTop: 20, gap: 10 }}>
          <Btn title={out ? "Esgotado" : added ? "Adicionada à sacola" : "Adicionar à sacola"} disabled={out || !size} onPress={() => { add(p.id, size); setAdded(true); }} />
          {!out && !size ? <Text style={{ color: C.g3, textAlign: "center" }}>Escolha um tamanho para continuar.</Text> : null}
          {added ? <Btn kind="light" title="Ver sacola" onPress={() => go("bag")} /> : null}
        </View>
      </View>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  pic: { backgroundColor: C.g1, alignItems: "center", justifyContent: "center", paddingVertical: 36 },
  mini: { width: 58, height: 58, borderRadius: 10, borderWidth: 2, borderColor: C.g2, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: C.g1 },
  name: { fontSize: 26, fontWeight: "800", color: C.k, letterSpacing: -0.6, marginTop: 4 },
  price: { fontSize: 22, fontWeight: "700", color: C.k }, old: { fontSize: 16, color: C.g3, textDecorationLine: "line-through" },
  lbl: { fontWeight: "600", color: C.k, marginTop: 20, marginBottom: 10 },
});
