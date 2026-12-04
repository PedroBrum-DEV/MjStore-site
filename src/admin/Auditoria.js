import React from "react";
import { ScrollView, Text, View } from "react-native";
import { api } from "../api";
import { C } from "../theme";
import { Btn } from "../components/ui";
import { Espera, Linha, dv, useCarregar } from "./comum";

const OP = { INSERT: "criou", UPDATE: "alterou", DELETE: "excluiu" };
function resumo(r) {
  const a = r.antes || {}, d = r.depois || {}, x = r.operacao;
  if (r.tabela === "seguranca") return ({ login_ok: "Entrou no painel", login_falhou: "Tentativa de login com senha errada", totp_falhou: "Código de 2 passos errado", conta_bloqueada: "Conta bloqueada por tentativas", login_codigo_recuperacao: "Entrou com código de recuperação" }[x] || x);
  if (r.tabela === "estoque") return x === "UPDATE" ? `Estoque do produto ${r.chave}: ${a.qtd !== d.qtd ? `${a.qtd} → ${d.qtd}` : ""}${a.oculto !== d.oculto ? (d.oculto ? " ocultou" : " reexibiu") : ""}` : `${OP[x]} estoque do produto ${r.chave}`;
  if (r.tabela === "produtos") return `${OP[x]} o produto ${r.chave}${a.preco !== undefined && d.preco !== undefined && String(a.preco) !== String(d.preco) ? ` (preço ${a.preco} → ${d.preco})` : ""}`;
  if (r.tabela === "cupons") return `${OP[x]} o cupom ${r.chave}`;
  if (r.tabela === "vitrines") return `${OP[x]} a vitrine "${r.chave}"`;
  if (r.tabela === "pedidos") return `${OP[x]} o pedido ${r.chave}${a.status !== undefined && d.status !== undefined ? `: ${a.status} → ${d.status}` : ""}`;
  if (r.tabela === "configuracoes") return `Configuração ${r.chave} alterada`;
  if (r.tabela === "usuarios_admin") return `${OP[x] || x} administrador ${r.chave}`;
  return `${OP[x] || x} em ${r.tabela}`;
}
export default function Auditoria() {
  const q = useCarregar(() => api.get("/api/admin/auditoria?limite=100"), []);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ color: C.g3, marginBottom: 10 }}>Quem mudou o quê. Ninguém consegue editar este registro pelo painel.</Text>
      <Btn kind="light" title="Atualizar" onPress={q.recarregar} />
      <View style={{ height: 10 }} />
      {!q.dados ? <Espera q={q} /> : q.dados.map((r) => <Linha key={r.id} style={{ alignItems: "flex-start" }}><View style={{ flex: 1 }}><Text style={{ color: C.k }}>{resumo(r)}</Text><Text style={{ color: C.g3, fontSize: 12, marginTop: 2 }}>{dv(r.quando)} · {r.email || "—"}</Text></View></Linha>)}
    </ScrollView>
  );
}
