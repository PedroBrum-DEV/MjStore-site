import React, { useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { api } from "../api";
import { useStore } from "../store";
import { C } from "../theme";
import { Chip, Field } from "../components/ui";
import { Cartao, Espera, useCarregar } from "./comum";

const V = [["promo", "Promoção"], ["mais", "Mais vendidas"], ["br", "Times brasileiros"]];
export default function Vitrines() {
  const { times } = useStore();
  const q = useCarregar(async () => ({ vit: await api.get("/api/vitrines", { auth: false }), prods: await api.get("/api/admin/produtos") }), []);
  const [ativa, setAtiva] = useState("promo"), [busca, setBusca] = useState(""), [erro, setErro] = useState("");
  const tempo = useRef(null);
  if (!q.dados) return <Espera q={q} />;
  const ids = (q.dados.vit[ativa] || []).map(String);
  const opcoes = ativa === "br" ? times.map((t) => ({ id: t.id, nome: t.n })) : q.dados.prods.filter((p) => p.ativo).map((p) => ({ id: String(p.id), nome: p.nome }));
  const lista = opcoes.filter((o) => !busca || o.nome.toLowerCase().includes(busca.toLowerCase()));
  const alternar = (id) => {
    const novo = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    q.setDados((d) => ({ ...d, vit: { ...d.vit, [ativa]: novo } }));
    clearTimeout(tempo.current); const chave = ativa;
    tempo.current = setTimeout(async () => { try { await api.put(`/api/admin/vitrines/${chave}`, { ids: novo }); setErro(""); } catch (e) { setErro(e.message); q.recarregar(); } }, 500);
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{V.map(([k, l]) => <Chip key={k} label={l} on={ativa === k} onPress={() => { setAtiva(k); setBusca(""); }} />)}</View>
      <Text style={{ color: C.g3, marginVertical: 8 }}>{ids.length} selecionado(s). Toque para incluir ou tirar da vitrine da página inicial.</Text>
      {erro ? <Text style={{ color: C.red }}>{erro}</Text> : null}
      <Field label="Buscar" value={busca} onChangeText={setBusca} />
      <Cartao>{lista.slice(0, 100).map((o) => { const on = ids.includes(o.id); return (
        <Pressable key={o.id} onPress={() => alternar(o.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
          <View style={{ width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: C.k, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.k : "transparent" }}>{on ? <Text style={{ color: C.w, fontWeight: "800", fontSize: 12 }}>✓</Text> : null}</View>
          <Text style={{ color: C.k }}>{o.nome}</Text></Pressable>); })}</Cartao>
    </ScrollView>
  );
}
