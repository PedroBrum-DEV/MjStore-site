import React from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import ProdutoImagem from "./ProdutoImagem";
import { brl } from "../format";
import { C, R } from "../theme";
import { useGo } from "../nav";

export default function ProductCard({ p, width = 160, margem = true }) {   // margem=false na grade do catálogo (o espaço entre colunas já vem da lista)
  const go = useGo();
  return (
    <Pressable onPress={() => go("prod", { id: p.id })} style={[s.card, { width }, !margem && { marginRight: 0 }]} accessibilityRole="link" accessibilityLabel={`Camisa ${p.n}, ${brl(p.p)}`}>
      <View style={s.pic}><ProdutoImagem p={p} width={width * 0.9} /></View>
      {!p.disponivel ? <Text style={s.tag}>Esgotado</Text> : p.tag ? <Text style={s.tag}>{p.tag}</Text> : null}
      <Text style={s.name} numberOfLines={2}>Camisa {p.n}</Text>
      <Text style={s.sub} numberOfLines={1}>{p.s}</Text>
      <View style={s.row}><Text style={s.price}>{brl(p.p)}</Text>{p.o ? <Text style={s.old}>{brl(p.o)}</Text> : null}</View>
    </Pressable>
  );
}
const s = StyleSheet.create({
  card: { marginRight: 12 },
  pic: { backgroundColor: C.g1, borderRadius: R.card, alignItems: "center", justifyContent: "center", aspectRatio: 1, overflow: "hidden" },
  tag: { color: C.red, fontWeight: "600", marginTop: 8, fontSize: 13 },
  name: { color: C.k, fontWeight: "600", fontSize: 15, marginTop: 6 },
  sub: { color: C.g3, fontSize: 13, marginTop: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  price: { color: C.k, fontWeight: "700", fontSize: 15 },
  old: { color: C.g3, textDecorationLine: "line-through", fontSize: 13 },
});
