import React from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { useStore } from "../store";
import { useGo } from "../nav";
import { C } from "../theme";

// Aviso de privacidade em faixa, sem bloquear o site. Os dados da compra são tratados para entregar o pedido (não dependem de consentimento);
// o que é opcional, como as estatísticas de uso, só liga se a pessoa escolher.
export default function AvisoPrivacidade() {
  const { consent, confirmarConsent } = useStore();
  const go = useGo();
  if (consent) return null;
  return (
    <View style={s.box} dataSet={{ aviso: "1" }} accessibilityRole="alert" accessibilityLabel="Aviso de privacidade">
      <Text style={s.t}>Usamos seus dados (nome, e-mail, telefone e endereço) só para cobrar, entregar e falar com você sobre o pedido. O pagamento é por Pix, direto na conta da loja: nós só vemos o que o banco informa. Guardamos a sacola neste navegador. Você pode pedir acesso, correção ou exclusão dos dados a qualquer momento.{" "}
        <Text style={s.l} onPress={() => go("legal", { doc: "privacidade" })} accessibilityRole="link">Política de privacidade</Text></Text>
      <View style={s.bt}>
        <Pressable onPress={() => confirmarConsent(false)} style={[s.b, s.pri]} accessibilityRole="button"><Text style={{ color: C.w, fontWeight: "700" }}>Entendi</Text></Pressable>
        <Pressable onPress={() => confirmarConsent(true)} style={[s.b, s.sec]} accessibilityRole="button"><Text style={{ color: C.k, fontWeight: "600" }}>Entendi e permito estatísticas de uso</Text></Pressable>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  box: { backgroundColor: C.w, borderTopWidth: 1, borderColor: C.g4, padding: 14 },
  t: { color: C.k, fontSize: 13, lineHeight: 19 }, l: { textDecorationLine: "underline", fontWeight: "600" },
  bt: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  b: { borderRadius: 999, minHeight: 44, justifyContent: "center", paddingHorizontal: 16 }, pri: { backgroundColor: C.k }, sec: { borderWidth: 1, borderColor: C.k },
});
