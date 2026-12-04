import React from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Btn, H } from "../src/components/ui";
import { C } from "../src/theme";
export default function NaoEncontrada() {
  const router = useRouter();
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}><H>Página não encontrada</H><Text style={{ color: C.g3, marginVertical: 12, textAlign: "center" }}>O endereço pode ter mudado ou não existe mais.</Text><Btn title="Ir para o início" onPress={() => router.replace("/")} /></View>;
}
