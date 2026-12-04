import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { api } from "../api";
import { useGo } from "../nav";
import { C } from "../theme";
import { Btn, Field, H } from "../components/ui";

// Endereço que o back coloca no e-mail: /redefinir-senha?token=CÓDIGO
export default function RedefinirSenha({ token = "" }) {
  const go = useGo();
  const [codigo, setCodigo] = useState(token), [senha, setSenha] = useState(""), [conf, setConf] = useState(""), [err, setErr] = useState(""), [ok, setOk] = useState(false), [busy, setBusy] = useState(false);
  const enviar = async () => {
    if (senha !== conf) return setErr("As senhas não são iguais.");
    setBusy(true); setErr("");
    try { await api.post("/api/conta/redefinir-senha", { codigo: codigo.trim(), senha }, { auth: false }); setOk(true); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, maxWidth: 520, width: "100%", alignSelf: "center" }} keyboardShouldPersistTaps="handled">
      <H>Criar nova senha</H>
      {ok ? <View style={{ marginTop: 16, gap: 16 }}><Text style={{ color: C.green }}>Senha alterada. Agora é só entrar.</Text><Btn title="Entrar" onPress={() => go("conta", {}, true)} /></View> : (<View style={{ marginTop: 12 }}>
        {!token ? <Field label="Código recebido por e-mail" value={codigo} onChangeText={setCodigo} autoCapitalize="none" autoCorrect={false} /> : null}
        <Field label="Nova senha (10+ caracteres, com letras e números)" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="new-password" />
        <Field label="Repita a nova senha" value={conf} onChangeText={setConf} secureTextEntry autoComplete="new-password" error={err} />
        <Btn title={busy ? "Aguarde…" : "Salvar nova senha"} disabled={busy || !codigo || !senha} onPress={enviar} />
      </View>)}
    </ScrollView>
  );
}
