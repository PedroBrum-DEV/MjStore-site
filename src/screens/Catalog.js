import React, { useMemo, useState } from "react";
import { FlatList, TextInput, View, Text, StyleSheet, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import ProductCard from "../components/ProductCard";
import { Carregando, ErroCarga } from "../components/Estado";
import { useStore } from "../store";
import { C } from "../theme";
import { Chip, H } from "../components/ui";

const FS = [["", "Todas"], ["sel", "Seleções"], ["clu", "Clubes"], ["per", "Personalizadas"], ["ovs", "Oversized"]];
// Os filtros ficam na URL (/camisas?f=sel&k=corinthians&q=brasil): dá para compartilhar e o botão Voltar funciona.
export default function Catalog({ params = {} }) {
  const router = useRouter();
  const { produtos, catStatus, carregarCatalogo } = useStore();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState(params.q || "");
  const f = params.f || "", k = params.k || "";
  const cols = width >= 1000 ? 5 : width >= 700 ? 4 : 2, w = (Math.min(width, 1200) - 32 - 12 * (cols - 1)) / cols;
  const data = useMemo(() => produtos.filter((p) => (!f || p.f === f) && (!k || p.k === k) && (!q || (p.n + " " + p.s).toLowerCase().includes(q.toLowerCase()))), [produtos, q, f, k]);
  const mudar = (novo) => router.setParams({ f: "", k: "", ...novo });
  if (catStatus === "carregando" && !produtos.length) return <Carregando />;
  if (catStatus === "erro" && !produtos.length) return <ErroCarga onTentar={carregarCatalogo} />;
  return (
    <FlatList key={cols} numColumns={cols} data={data} keyExtractor={(p) => String(p.id)}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }} columnWrapperStyle={{ gap: 12 }}
      ListHeaderComponent={<View style={{ marginBottom: 12 }}>
        <H>{params.title || "Camisas"}</H>
        <TextInput value={q} onChangeText={setQ} placeholder="Buscar time, seleção ou jogador" placeholderTextColor={C.g3} style={s.search} accessibilityLabel="Buscar camisas" />
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{FS.map(([key, l]) => <Chip key={key} label={l} on={f === key && !k} onPress={() => mudar({ f: key })} />)}</View>
        <Text style={{ color: C.g3 }} accessibilityLiveRegion="polite">{data.length} produtos</Text>
      </View>}
      ListEmptyComponent={<Text style={{ color: C.g3, textAlign: "center", marginTop: 40 }}>Nenhuma camisa encontrada. Tente outra busca.</Text>}
      renderItem={({ item }) => <View style={{ marginBottom: 20 }}><ProductCard p={item} width={w} margem={false} /></View>} />
  );
}
const s = StyleSheet.create({ search: { backgroundColor: C.g1, borderRadius: 12, padding: 13, marginVertical: 14, fontSize: 16, color: C.k } });
