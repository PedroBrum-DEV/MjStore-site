import React, { useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { api } from "../api";
import { C } from "../theme";
import { Field } from "../components/ui";
import { Espera, useCarregar } from "./comum";

export default function Estoque() {
  const q = useCarregar(async () => Object.values(await api.get("/api/admin/estoque")), []);
  const [busca, setBusca] = useState(""), [erro, setErro] = useState("");
  const tempo = useRef({});
  if (!q.dados) return <Espera q={q} />;
  // atualiza na tela na hora e grava no servidor meio segundo depois do último toque
  const mudar = (id, patch) => {
    q.setDados((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    clearTimeout(tempo.current[id]);
    tempo.current[id] = setTimeout(async () => { try { await api.put(`/api/admin/estoque/${id}`, patch); setErro(""); } catch (e) { setErro(e.message); q.recarregar(); } }, 500);
  };
  const lista = q.dados.filter((p) => !busca || p.nome.toLowerCase().includes(busca.toLowerCase()));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Field label="Buscar produto" value={busca} onChangeText={setBusca} />
      {erro ? <Text style={{ color: C.red, marginBottom: 8 }}>{erro}</Text> : null}
      {lista.map((p) => (
        <View key={p.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderColor: C.g2, gap: 8 }}>
          <Text style={{ flex: 1, color: p.oculto || !p.ativo ? C.g3 : C.k }}>{p.nome}{!p.ativo ? " (arquivado)" : p.oculto ? " (oculto)" : ""}</Text>
          <Pressable onPress={() => mudar(p.id, { qtd: Math.max(0, p.qtd - 1) })} style={bt} accessibilityLabel={`Diminuir estoque de ${p.nome}`}><Text style={bx}>−</Text></Pressable>
          <Text style={{ minWidth: 34, textAlign: "center", fontWeight: "700", color: p.qtd === 0 ? C.red : C.k }}>{p.qtd}</Text>
          <Pressable onPress={() => mudar(p.id, { qtd: p.qtd + 1 })} style={bt} accessibilityLabel={`Aumentar estoque de ${p.nome}`}><Text style={bx}>+</Text></Pressable>
          <Pressable onPress={() => mudar(p.id, { oculto: !p.oculto })} accessibilityRole="button"><Text style={{ color: C.g3, fontSize: 13, width: 56, textAlign: "right" }}>{p.oculto ? "Mostrar" : "Ocultar"}</Text></Pressable>
        </View>))}
    </ScrollView>
  );
}
const bt = { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: C.g4, alignItems: "center", justifyContent: "center" }, bx = { fontSize: 18, color: C.k };
