import React from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { EMPRESA as E, dado } from "../config";
import { DOCS_LISTA } from "../legal";
import { C } from "../theme";
import { useGo } from "../nav";

// Dados da empresa e links dos textos legais. onDoc(chave) opcional (sem ele, abre a página do texto).
export default function Rodape({ onDoc }) {
  const go = useGo();
  const abrir = onDoc || ((d) => go("legal", { doc: d }));
  return (
    <View style={s.box} accessibilityRole="contentinfo">
      <Text style={s.nome}>{E.fantasia}</Text>
      <Text style={s.t}>{dado(E.razao)} · CNPJ {dado(E.cnpj)}</Text>
      <Text style={s.t}>{dado(E.endereco)}</Text>
      <Text style={s.t}>{dado(E.email)} · WhatsApp {E.whats}</Text>
      <Text style={s.t}>{E.horario}</Text>
      <View style={s.links}>
        {DOCS_LISTA.filter(([k]) => k !== "empresa").map(([k, l]) => (
          <Pressable key={k} onPress={() => abrir(k)} accessibilityRole="link" style={{ paddingVertical: 14, paddingRight: 16 }}><Text style={s.l}>{l}</Text></Pressable>))}
        <Pressable onPress={() => go("rastreio")} accessibilityRole="link" style={{ paddingVertical: 14, paddingRight: 16 }}><Text style={s.l}>Rastrear pedido</Text></Pressable>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  box: { marginTop: 32, padding: 16, backgroundColor: C.g1 }, nome: { fontWeight: "800", color: C.k, fontSize: 16, marginBottom: 6 },
  t: { color: C.g3, fontSize: 13, lineHeight: 19 }, links: { flexDirection: "row", flexWrap: "wrap", marginTop: 8 },
  l: { color: C.k, fontSize: 13, textDecorationLine: "underline" },
});
