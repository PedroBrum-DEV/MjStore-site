import React from "react";
import { View } from "react-native";
import { Field } from "./ui";
import { fmtCep } from "../format";

// Campos de endereço. f = valores, set(chave)(valor) = atualiza.
export default function EnderecoCampos({ f, set, erroCep }) {
  return (
    <View>
      <Field label="CEP" value={fmtCep(f.cep)} onChangeText={(v) => set("cep")(v.replace(/\D/g, "").slice(0, 8))} keyboardType="number-pad" placeholder="00000-000" error={erroCep} autoComplete="postal-code" />
      <Field label="Rua" value={f.rua} onChangeText={set("rua")} autoComplete="street-address" />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Número" value={f.numero} onChangeText={set("numero")} keyboardType="default" /></View>
        <View style={{ flex: 2 }}><Field label="Complemento (opcional)" value={f.comp} onChangeText={set("comp")} /></View>
      </View>
      <Field label="Bairro" value={f.bairro} onChangeText={set("bairro")} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 3 }}><Field label="Cidade" value={f.cidade} onChangeText={set("cidade")} /></View>
        <View style={{ flex: 1 }}><Field label="UF" value={f.uf} onChangeText={(v) => set("uf")(v.toUpperCase().slice(0, 2))} autoCapitalize="characters" maxLength={2} /></View>
      </View>
    </View>
  );
}
