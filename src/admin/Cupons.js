import React, { useState } from "react";
import { ScrollView, Text, View, Pressable } from "react-native";
import { api } from "../api";
import { confirmar } from "../confirmar";
import { brl } from "../format";
import { C } from "../theme";
import { Btn, Chip, Field } from "../components/ui";
import { Cartao, Espera, Linha, num, useCarregar } from "./comum";

const txt = (k) => (k.tipo === "pct" ? `${Number(k.valor)}% de desconto` : k.tipo === "fix" ? `${brl(k.valor)} de desconto` : "Frete grátis");
export default function Cupons() {
  const q = useCarregar(() => api.get("/api/admin/cupons"), []);
  const [f, setF] = useState({ code: "", nome: "", tipo: "pct", valor: "", minimo: "", ate: "", limite: "" }), [err, setErr] = useState("");
  if (!q.dados) return <Espera q={q} />;
  const set = (k) => (v) => { setF((x) => ({ ...x, [k]: v })); setErr(""); };
  const criar = async () => {
    const code = f.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return setErr("Código: 3 a 20 letras, números, - ou _.");
    if (!f.nome.trim()) return setErr("Dê um nome ao cupom.");
    if (f.tipo !== "fr" && !(num(f.valor) > 0)) return setErr("Informe o valor do desconto.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.ate)) return setErr("Validade no formato AAAA-MM-DD (ex.: 2026-12-31).");
    try {
      await api.post("/api/admin/cupons", { code, nome: f.nome.trim(), tipo: f.tipo, valor: f.tipo === "fr" ? 0 : num(f.valor), minimo: f.minimo ? num(f.minimo) : 0, ate: f.ate, limite_usos: f.limite ? Math.floor(num(f.limite)) : null });
      setF({ code: "", nome: "", tipo: "pct", valor: "", minimo: "", ate: "", limite: "" }); q.recarregar();
    } catch (e) { setErr(e.message); }
  };
  const alternar = async (k) => { try { await api.put(`/api/admin/cupons/${k.code}`, { nome: k.nome, tipo: k.tipo, valor: Number(k.valor), minimo: Number(k.minimo), ate: k.ate, ativo: !k.ativo, limite_usos: k.limite_usos }); q.recarregar(); } catch (e) { setErr(e.message); } };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Cartao titulo="Novo cupom">
        <Field label="Código (ex.: NATAL10)" value={f.code} onChangeText={(v) => set("code")(v.toUpperCase())} autoCapitalize="characters" />
        <Field label="Nome (aparece para o cliente)" value={f.nome} onChangeText={set("nome")} />
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{[["pct", "% de desconto"], ["fix", "R$ de desconto"], ["fr", "Frete grátis"]].map(([k, l]) => <Chip key={k} label={l} on={f.tipo === k} onPress={() => set("tipo")(k)} />)}</View>
        {f.tipo !== "fr" ? <Field label={f.tipo === "pct" ? "Percentual (1 a 100)" : "Valor em R$"} value={f.valor} onChangeText={set("valor")} keyboardType="decimal-pad" /> : null}
        <Field label="Pedido mínimo em R$ (opcional)" value={f.minimo} onChangeText={set("minimo")} keyboardType="decimal-pad" />
        <Field label="Válido até (AAAA-MM-DD)" value={f.ate} onChangeText={set("ate")} />
        <Field label="Limite de usos (opcional)" value={f.limite} onChangeText={set("limite")} keyboardType="number-pad" error={err} />
        <Btn title="Criar cupom" onPress={criar} />
      </Cartao>
      <Cartao titulo={`Cupons (${q.dados.length})`}>
        {q.dados.map((k) => (
          <Linha key={k.code} style={{ alignItems: "flex-start" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "700", color: k.ativo ? C.k : C.g3 }}>{k.code} · {k.nome}{!k.ativo ? " (desativado)" : ""}</Text>
              <Text style={{ color: C.g3, fontSize: 13 }}>{txt(k)}{Number(k.minimo) ? ` · mín. ${brl(k.minimo)}` : ""} · até {k.ate} · {k.usos} uso(s){k.limite_usos ? ` de ${k.limite_usos}` : ""}</Text>
            </View>
            <Pressable onPress={() => alternar(k)} accessibilityRole="button"><Text style={{ color: C.k, fontWeight: "600" }}>{k.ativo ? "Desativar" : "Ativar"}</Text></Pressable>
            <Pressable onPress={() => confirmar("Excluir cupom?", `O código ${k.code} deixa de funcionar.`, "Excluir", async () => { await api.del(`/api/admin/cupons/${k.code}`); q.recarregar(); })} accessibilityRole="button"><Text style={{ color: C.red }}>Excluir</Text></Pressable>
          </Linha>))}
      </Cartao>
    </ScrollView>
  );
}
