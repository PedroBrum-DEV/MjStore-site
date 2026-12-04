import React from "react";
import { Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import { brl, dataHora } from "../format";
import { stTxt } from "../store";
import { usePedidos } from "../hooks";
import { useGo } from "../nav";
import { C } from "../theme";
import { Carregando } from "../components/Estado";
import { Btn, H } from "../components/ui";

export default function Pedidos() {
  const go = useGo();
  const { lista, erro } = usePedidos();
  if (erro) return <View style={{ padding: 32 }}><Text style={{ color: C.red }}>{erro}</Text></View>;
  if (!lista) return <Carregando />;
  if (!lista.length) return <View style={s.empty}><H>Nenhum pedido ainda</H><Text style={{ color: C.g3, marginVertical: 12, textAlign: "center" }}>Quando você comprar, o pedido aparece aqui. Se comprou em outro navegador, entre na sua conta.</Text><Btn title="Ver camisas" onPress={() => go("cat", {})} /></View>;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, maxWidth: 760, width: "100%", alignSelf: "center" }}>
      <H>Meus pedidos</H>
      {lista.map((o) => (
        <Pressable key={o.id} style={s.card} onPress={() => go("pedido", { id: o.id, token: o.token })} accessibilityRole="link" accessibilityLabel={`Pedido ${o.id}, ${stTxt(o.status)}`}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "700", color: C.k }}>{o.id}</Text>
            <Text style={{ color: C.g3, fontSize: 13 }}>{dataHora(o.criado)}</Text>
            <Text style={{ color: o.status === "aguardando" || o.status === "cancelado" ? C.g3 : C.green, fontWeight: "600", marginTop: 4 }}>{stTxt(o.status)}</Text>
          </View>
          <Text style={{ fontWeight: "800", color: C.k }}>{brl(o.total)}</Text>
        </Pressable>))}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  card: { flexDirection: "row", alignItems: "center", backgroundColor: C.g1, borderRadius: 14, padding: 16, marginTop: 12 },
});
