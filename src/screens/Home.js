import React from "react";
import { FlatList, Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import Shirt from "../components/Shirt";
import ProductCard from "../components/ProductCard";
import { Carregando, ErroCarga } from "../components/Estado";
import { useStore } from "../store";
import { useGo } from "../nav";
import { C } from "../theme";
import { H } from "../components/ui";
import Rodape from "../components/Rodape";

export default function Home() {
  const go = useGo();
  const { produtos, byId, vit, times, catStatus, carregarCatalogo } = useStore();
  if (catStatus === "carregando" && !produtos.length) return <Carregando />;
  if (catStatus === "erro" && !produtos.length) return <ErroCarga onTentar={carregarCatalogo} />;
  const by = (k) => (vit[k] || []).map(Number).filter((id) => byId[id]).map((id) => byId[id]);
  const novos = produtos.filter((p) => p.tag);
  const clubes = (vit.br || []).map((id) => times.find((c) => c.id === id)).filter(Boolean);
  const rail = (title, lista) => lista.length ? (
    <View style={s.sec}>
      <View style={s.pad}><H>{title}</H></View>
      <FlatList horizontal showsHorizontalScrollIndicator={false} data={lista} keyExtractor={(p) => String(p.id)} contentContainerStyle={s.pad} renderItem={({ item }) => <ProductCard p={item} />} />
    </View>) : null;
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={s.hero}>
        <View style={{ flex: 1 }}>
          <Text style={s.hT} accessibilityRole="header">Camisas que ficaram na história</Text>
          <Text style={s.hS}>Clubes e seleções, direto dos anos 80 e 90.</Text>
          <Pressable style={s.hB} onPress={() => go("cat", {})} accessibilityRole="link"><Text style={{ fontWeight: "700" }}>Ver camisas</Text></Pressable>
        </View>
        <Shirt t="stripes" c={["#f2c31b", "#0b7a3b", "#0b7a3b"]} width={130} />
      </View>
      {rail("Promoção", by("promo"))}
      {rail("Mais vendidas", by("mais"))}
      {clubes.length ? (
        <View style={s.sec}>
          <View style={s.pad}><H>Times brasileiros</H></View>
          <FlatList horizontal showsHorizontalScrollIndicator={false} data={clubes} keyExtractor={(c) => c.id} contentContainerStyle={s.pad}
            renderItem={({ item: c }) => (
              <Pressable style={s.club} onPress={() => go("cat", { k: c.id, title: c.n })} accessibilityRole="link" accessibilityLabel={`Camisas do ${c.n}`}>
                <View style={s.circle}><Shirt t={c.t || "plain"} c={c.c || ["#ccc", "#ccc", "#111"]} width={62} /></View>
                <Text style={s.clubT} numberOfLines={1}>{c.n}</Text>
              </Pressable>)} />
        </View>) : null}
      {rail("Lançamentos", novos)}
      <View style={s.sec}>
        <View style={s.pad}><H>Categorias</H></View>
        <View style={[s.pad, { flexDirection: "row", flexWrap: "wrap", gap: 8 }]}>
          {[["sel", "Seleções"], ["clu", "Clubes"], ["per", "Personalizadas"], ["ovs", "Oversized"]].map(([f, l]) => (
            <Pressable key={f} style={s.cat} onPress={() => go("cat", { f, title: l })} accessibilityRole="link"><Text style={{ color: C.w, fontWeight: "700" }}>{l}</Text></Pressable>))}
        </View>
      </View>
      <Rodape />
    </ScrollView>
  );
}
const s = StyleSheet.create({
  pad: { paddingHorizontal: 16 }, sec: { marginTop: 28 },
  hero: { margin: 16, borderRadius: 20, backgroundColor: C.k, padding: 22, flexDirection: "row", alignItems: "center", gap: 8 },
  hT: { color: C.w, fontSize: 28, fontWeight: "800", letterSpacing: -0.8, lineHeight: 32 },
  hS: { color: C.g4, marginTop: 8, fontSize: 14 },
  hB: { backgroundColor: C.w, alignSelf: "flex-start", borderRadius: 999, minHeight: 44, justifyContent: "center", paddingHorizontal: 22, marginTop: 16 },
  club: { width: 84, alignItems: "center", marginRight: 10 },
  circle: { width: 76, height: 76, borderRadius: 38, backgroundColor: C.g1, alignItems: "center", justifyContent: "center" },
  clubT: { marginTop: 6, fontSize: 12, color: C.k, fontWeight: "500" },
  cat: { backgroundColor: C.k, borderRadius: 14, paddingVertical: 18, paddingHorizontal: 20, flexGrow: 1, alignItems: "center" },
});
