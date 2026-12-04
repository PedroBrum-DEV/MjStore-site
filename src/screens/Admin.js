import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useStore } from "../store";
import { C } from "../theme";
import { Carregando } from "../components/Estado";
import { Chip } from "../components/ui";
import Login from "../admin/Login";
import Resumo from "../admin/Resumo";
import Pedidos from "../admin/Pedidos";
import Produtos from "../admin/Produtos";
import Estoque from "../admin/Estoque";
import Vitrines from "../admin/Vitrines";
import Cupons from "../admin/Cupons";
import Auditoria from "../admin/Auditoria";
import Ajustes from "../admin/Ajustes";

const ABAS = [["resumo", "Resumo", Resumo], ["pedidos", "Pedidos", Pedidos], ["produtos", "Produtos", Produtos], ["estoque", "Estoque", Estoque], ["vitrines", "Vitrines", Vitrines], ["cupons", "Cupons", Cupons], ["auditoria", "Histórico", Auditoria], ["ajustes", "Ajustes", Ajustes]];

// Área do administrador. Sem login, mostra a entrada (senha + código do autenticador).
export default function Admin({ aba = "resumo" }) {
  const router = useRouter();
  const { sessao, sair, restaurarAdmin } = useStore();
  const [tentou, setTentou] = useState(false);
  // se o cookie de sessão do admin ainda vale, entra direto
  useEffect(() => { if (sessao.pronta && sessao.tipo !== "admin" && !tentou) { setTentou(true); restaurarAdmin(); } }, [sessao.pronta, sessao.tipo]);
  if (!sessao.pronta || (sessao.tipo !== "admin" && !tentou)) return <Carregando />;
  if (sessao.tipo !== "admin") return <Login />;
  const atual = ABAS.find((a) => a[0] === aba) || ABAS[0], Tela = atual[2];
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 8, borderBottomWidth: 1, borderColor: C.g2 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>{ABAS.map(([k, l]) => <Chip key={k} label={l} on={atual[0] === k} onPress={() => router.setParams({ aba: k })} />)}</ScrollView>
        <Pressable onPress={sair} accessibilityRole="button" style={{ paddingHorizontal: 12 }}><Text style={{ fontWeight: "700", color: C.red }}>Sair</Text></Pressable>
      </View>
      <Tela />
    </View>
  );
}
