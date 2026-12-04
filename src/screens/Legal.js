import React from "react";
import { ScrollView, Text, View } from "react-native";
import { getDoc } from "../legal";
import { C } from "../theme";
import { useStore } from "../store";
import { H } from "../components/ui";

export default function Legal({ doc }) {
  const { loja } = useStore();
  const d = getDoc(doc, { freteGratis: Number(loja.frete_gratis_minimo) });
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, maxWidth: 760, width: "100%", alignSelf: "center" }}>
      <H>{d.titulo}</H>
      <Text style={{ color: C.g3, marginTop: 4, marginBottom: 8, fontSize: 13 }}>{d.sub}</Text>
      {d.secoes.map((s, i) => (
        <View key={i} style={{ marginTop: 18 }}>
          <Text style={{ fontWeight: "700", color: C.k, fontSize: 16, marginBottom: 6 }}>{s.h}</Text>
          {s.t.map((p, j) => <Text key={j} style={{ color: C.k, lineHeight: 22, marginBottom: 6 }} selectable>{p}</Text>)}
        </View>))}
    </ScrollView>
  );
}
