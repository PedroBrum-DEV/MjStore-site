import React, { useState } from "react";
import { ScrollView, Text, View, Pressable } from "react-native";
import { api } from "../api";
import { confirmar } from "../confirmar";
import { useStore } from "../store";
import { C } from "../theme";
import { Btn, Field } from "../components/ui";
import { Cartao, Espera, Linha, dv, num, useCarregar } from "./comum";

const CONF = [["frete_gratis_minimo", "Frete grátis a partir de (R$)"], ["pix_desconto_pct", "Desconto no Pix (%)"], ["pedido_expira_horas_pix", "Prazo para pagar o Pix (horas)"], ["retencao_pedidos_anos", "Guardar dados de pedidos por (anos)"]];

export default function Ajustes() {
  const { sair } = useStore();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Configuracoes /><Administradores /><MinhaSenha onTrocou={sair} /><Privacidade /><Backups /><EmailsFalhos />
    </ScrollView>
  );
}

function Configuracoes() {
  const q = useCarregar(() => api.get("/api/admin/configuracoes"), []);
  const [v, setV] = useState({}), [msg, setMsg] = useState("");
  if (!q.dados) return <Espera q={q} />;
  const salvar = async (k) => { try { await api.put(`/api/admin/configuracoes/${k}`, { valor: num(v[k]) }); setMsg("Salvo."); q.recarregar(); setV((x) => ({ ...x, [k]: undefined })); } catch (e) { setMsg(e.message); } };
  return (
    <Cartao titulo="Configurações da loja">
      {CONF.map(([k, l]) => (<View key={k} style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label={l} value={v[k] !== undefined ? v[k] : String(q.dados[k] ?? "")} onChangeText={(t) => setV((x) => ({ ...x, [k]: t }))} keyboardType="decimal-pad" /></View>
        {v[k] !== undefined ? <View style={{ marginBottom: 14 }}><Btn title="Salvar" onPress={() => salvar(k)} /></View> : null}</View>))}
      {msg ? <Text style={{ color: C.g3 }} accessibilityLiveRegion="polite">{msg}</Text> : null}
    </Cartao>
  );
}

function Administradores() {
  const q = useCarregar(() => api.get("/api/admin/usuarios"), []);
  const [f, setF] = useState({ nome: "", email: "", senha: "" }), [msg, setMsg] = useState("");
  if (!q.dados) return <Espera q={q} />;
  const criar = async () => { try { await api.post("/api/admin/usuarios", f); setF({ nome: "", email: "", senha: "" }); setMsg("Administrador criado. No primeiro login ele cadastra o autenticador."); q.recarregar(); } catch (e) { setMsg(e.message); } };
  return (
    <Cartao titulo="Administradores">
      {q.dados.map((a) => (
        <Linha key={a.id} style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}><Text style={{ color: a.ativo ? C.k : C.g3, fontWeight: "600" }}>{a.nome} · {a.email}{!a.ativo ? " (desativado)" : ""}</Text><Text style={{ color: C.g3, fontSize: 12 }}>{a.totp_ativo ? "2 passos ativo" : "2 passos pendente"} · último acesso {dv(a.ultimo_acesso) || "nunca"}</Text></View>
          <Pressable onPress={() => confirmar("Resetar o 2 passos?", "Derruba as sessões dele e ele cadastra o autenticador de novo no próximo login.", "Resetar", async () => { try { await api.post(`/api/admin/usuarios/${a.id}/resetar-2fa`); q.recarregar(); } catch (e) { setMsg(e.message); } })}><Text style={{ color: C.k, fontSize: 13 }}>Resetar 2 passos</Text></Pressable>
          <Pressable onPress={async () => { try { await api.post(`/api/admin/usuarios/${a.id}/ativo`, { ativo: !a.ativo }); q.recarregar(); } catch (e) { setMsg(e.message); } }}><Text style={{ color: a.ativo ? C.red : C.k, fontSize: 13 }}>{a.ativo ? "Desativar" : "Ativar"}</Text></Pressable>
        </Linha>))}
      <Text style={{ fontWeight: "700", color: C.k, marginTop: 14, marginBottom: 6 }}>Novo administrador</Text>
      <Field label="Nome" value={f.nome} onChangeText={(v) => setF({ ...f, nome: v })} /><Field label="E-mail" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Senha provisória (12+ caracteres, com letras e números)" value={f.senha} onChangeText={(v) => setF({ ...f, senha: v })} secureTextEntry />
      <Btn kind="light" title="Criar administrador" onPress={criar} />{msg ? <Text style={{ color: C.g3, marginTop: 8 }}>{msg}</Text> : null}
    </Cartao>
  );
}

function MinhaSenha({ onTrocou }) {
  const [f, setF] = useState({ atual: "", nova: "" }), [msg, setMsg] = useState("");
  const trocar = async () => { try { await api.post("/api/admin/senha", f); setMsg("Senha alterada. Entre de novo."); onTrocou(); } catch (e) { setMsg(e.message); } };
  return (
    <Cartao titulo="Minha senha">
      <Field label="Senha atual" value={f.atual} onChangeText={(v) => setF({ ...f, atual: v })} secureTextEntry /><Field label="Nova senha (12+ caracteres, com letras e números)" value={f.nova} onChangeText={(v) => setF({ ...f, nova: v })} secureTextEntry />
      <Btn kind="light" title="Trocar senha" onPress={trocar} />{msg ? <Text style={{ color: C.g3, marginTop: 8 }}>{msg}</Text> : null}
    </Cartao>
  );
}

function Privacidade() {
  const q = useCarregar(() => api.get("/api/admin/privacidade"), []);
  if (!q.dados) return <Espera q={q} />;
  const marcar = async (id, status) => { try { await api.put(`/api/admin/privacidade/${id}`, { status }); q.recarregar(); } catch (e) {} };
  return (
    <Cartao titulo="Solicitações de privacidade (LGPD)">
      <Text style={{ color: C.g3, marginBottom: 8, fontSize: 13 }}>O titular tem direito a resposta em até 15 dias.</Text>
      {q.dados.length === 0 ? <Text style={{ color: C.g3 }}>Nenhuma solicitação.</Text> : q.dados.slice(0, 20).map((s) => (
        <Linha key={s.id} style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}><Text style={{ color: C.k, fontWeight: "600" }}>{s.tipo} · {s.email}</Text>{s.mensagem ? <Text style={{ color: C.g3, fontSize: 13 }}>{s.mensagem}</Text> : null}<Text style={{ color: C.g3, fontSize: 12 }}>{dv(s.criado)} · {s.status}</Text></View>
          {s.status !== "concluida" ? <Pressable onPress={() => marcar(s.id, "concluida")}><Text style={{ color: C.k, fontWeight: "600" }}>Concluir</Text></Pressable> : null}
        </Linha>))}
    </Cartao>
  );
}

function Backups() {
  const q = useCarregar(() => api.get("/api/admin/backups"), []);
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  if (!q.dados) return <Espera q={q} />;
  const fazer = async () => { setBusy(true); setMsg(""); try { const r = await api.post("/api/admin/backup"); setMsg(`Backup feito: ${r.arquivo}`); q.recarregar(); } catch (e) { setMsg(e.message); } setBusy(false); };
  return (
    <Cartao titulo="Backups do banco">
      <Text style={{ color: C.g3, marginBottom: 10, fontSize: 13 }}>Backups ficam criptografados no servidor. Copie-os para outro lugar e teste a restauração de vez em quando.</Text>
      <Btn kind="light" title={busy ? "Fazendo backup…" : "Fazer backup agora"} disabled={busy} onPress={fazer} />{msg ? <Text style={{ color: C.g3, marginTop: 8 }}>{msg}</Text> : null}
      <View style={{ marginTop: 10 }}>{q.dados.slice(0, 10).map((b) => <Linha key={b.id}><Text style={{ flex: 1, color: b.ok ? C.k : C.red, fontSize: 13 }}>{b.ok ? b.arquivo : `FALHOU: ${b.erro || ""}`}</Text><Text style={{ color: C.g3, fontSize: 12 }}>{dv(b.criado)}</Text></Linha>)}</View>
    </Cartao>
  );
}

function EmailsFalhos() {
  const q = useCarregar(() => api.get("/api/admin/emails-falhos"), []);
  if (!q.dados || !q.dados.length) return null;
  return <Cartao titulo="E-mails que não saíram">{q.dados.map((e) => <Linha key={e.id}><View style={{ flex: 1 }}><Text style={{ color: C.k }}>{e.assunto}</Text><Text style={{ color: C.red, fontSize: 12 }}>{e.erro}</Text></View></Linha>)}</Cartao>;
}
