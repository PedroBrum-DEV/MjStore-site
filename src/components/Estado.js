import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { C } from "../theme";
import { Btn } from "./ui";

export const Carregando = ({ texto = "Carregando…" }) => (
  <View style={{ padding: 40, alignItems: "center" }} accessibilityRole="progressbar"><ActivityIndicator color={C.k} /><Text style={{ color: C.g3, marginTop: 12 }}>{texto}</Text></View>
);
export const ErroCarga = ({ texto = "Não foi possível carregar agora.", onTentar }) => (
  <View style={{ padding: 32, alignItems: "center" }}>
    <Text style={{ color: C.k, fontWeight: "700", fontSize: 18, textAlign: "center" }}>{texto}</Text>
    <Text style={{ color: C.g3, marginTop: 8, marginBottom: 16, textAlign: "center" }}>Verifique a sua internet e tente de novo.</Text>
    {onTentar ? <Btn title="Tentar de novo" onPress={onTentar} /> : null}
  </View>
);
