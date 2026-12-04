import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import * as Clipboard from "expo-clipboard";
import { api, setAcesso } from "../api";
import { useStore } from "../store";
import { C } from "../theme";
import { Btn, Field, H } from "../components/ui";

// Entrada do administrador: senha + código de 6 dígitos do app autenticador (Google Authenticator, Authy...).
export default function Login() {
  const { iniciarSessaoAdmin } = useStore();
  const [step, setStep] = useState("login"), [email, setEmail] = useState(""), [senha, setSenha] = useState(""), [codigo, setCodigo] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [enr, setEnr] = useState(null), [codigos, setCodigos] = useState([]), [pendente, setPendente] = useState(null), [guardei, setGuardei] = useState(false), [copiado, setCopiado] = useState(false);
  const voltar = () => { setAcesso(null); setStep("login"); setSenha(""); setCodigo(""); setErr(""); setEnr(null); };
  const rodar = async (fn) => { setBusy(true); setErr(""); try { await fn(); } catch (e) { setErr(e.message); } setBusy(false); };

  const entrar = () => rodar(async () => {
    const r = await api.post("/api/admin/entrar", { email: email.trim().toLowerCase(), senha }, { auth: false });
    setAcesso(r.token_mfa);   // este token curto só serve para a etapa do código
    if (r.etapa === "cadastrar_autenticador") { setEnr(await api.post("/api/admin/totp/iniciar")); setStep("cadastrar"); } else setStep("codigo");
  });
  const verificar = () => rodar(async () => {
    const r = await api.post(step === "cadastrar" ? "/api/admin/totp/confirmar" : "/api/admin/totp/verificar", { codigo: codigo.replace(/\s/g, "") });
    if (r.codigos_recuperacao) { setCodigos(r.codigos_recuperacao); setPendente(r); setStep("recuperacao"); } else iniciarSessaoAdmin(r, email.trim().toLowerCase());
  });
  return (
    <ScrollView contentContainerStyle={{ padding: 20, maxWidth: 480, width: "100%", alignSelf: "center" }} keyboardShouldPersistTaps="handled">
      <H>{step === "login" ? "Entrar no painel" : step === "cadastrar" ? "Ative a verificação em dois passos" : step === "recuperacao" ? "Guarde os códigos de recuperação" : "Código de verificação"}</H>
      {step === "login" ? <>
        <Text style={{ color: C.g3, marginVertical: 12 }}>Acesso restrito ao administrador da loja.</Text>
        <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label="Senha" value={senha} onChangeText={setSenha} secureTextEntry error={err} autoComplete="current-password" />
        <Btn title={busy ? "Entrando…" : "Entrar"} disabled={busy || !email || !senha} onPress={entrar} />
      </> : null}
      {step === "cadastrar" && enr ? <>
        <Text style={{ color: C.g3, marginVertical: 12, lineHeight: 21 }}>1. Abra o Google Authenticator, o Authy ou similar e escaneie o QR Code (ou digite a chave abaixo).{"\n"}2. Digite o código de 6 dígitos que o aplicativo mostrar.</Text>
        <View style={{ alignSelf: "center", backgroundColor: C.w, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: C.g2, marginBottom: 12 }}><QRCode value={enr.uri} size={180} /></View>
        <Text selectable style={{ color: C.g3, textAlign: "center", marginBottom: 16, fontSize: 12 }}>{enr.segredo}</Text>
      </> : null}
      {step === "codigo" ? <Text style={{ color: C.g3, marginVertical: 12 }}>Digite o código de 6 dígitos do seu aplicativo autenticador (ou um código de recuperação).</Text> : null}
      {step === "cadastrar" || step === "codigo" ? <>
        <Field label="Código" value={codigo} onChangeText={(v) => setCodigo(v.slice(0, 9))} keyboardType="number-pad" error={err} autoComplete="one-time-code" />
        <Btn title={busy ? "Verificando…" : "Confirmar"} disabled={busy || codigo.length < 6} onPress={verificar} />
        <Pressable onPress={voltar} style={{ alignItems: "center", marginTop: 14 }}><Text style={{ color: C.g3 }}>Voltar</Text></Pressable>
      </> : null}
      {step === "recuperacao" ? <>
        <Text style={{ color: C.g3, marginVertical: 12, lineHeight: 21 }}>Se você perder o celular, cada código abaixo entra uma única vez. <Text style={{ fontWeight: "700", color: C.k }}>Eles não aparecem de novo.</Text> Guarde num cofre de senhas.</Text>
        <View style={{ backgroundColor: C.g1, borderRadius: 12, padding: 16, marginBottom: 14 }}>{codigos.map((c) => <Text key={c} selectable style={{ fontFamily: "monospace", fontSize: 16, color: C.k, paddingVertical: 2 }}>{c}</Text>)}</View>
        <Btn kind="light" title={copiado ? "Copiados" : "Copiar códigos"} onPress={async () => { await Clipboard.setStringAsync(codigos.join("\n")); setCopiado(true); }} />
        <Pressable onPress={() => setGuardei(!guardei)} accessibilityRole="checkbox" accessibilityState={{ checked: guardei }} style={{ flexDirection: "row", gap: 10, alignItems: "center", marginVertical: 16 }}>
          <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: C.k, alignItems: "center", justifyContent: "center", backgroundColor: guardei ? C.k : "transparent" }}>{guardei ? <Text style={{ color: C.w, fontWeight: "800" }}>✓</Text> : null}</View>
          <Text style={{ flex: 1, color: C.k }}>Guardei os códigos em local seguro</Text>
        </Pressable>
        <Btn title="Continuar para o painel" disabled={!guardei} onPress={() => iniciarSessaoAdmin(pendente, email.trim().toLowerCase())} />
      </> : null}
    </ScrollView>
  );
}
