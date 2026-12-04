import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Switch, Text, View, StyleSheet } from "react-native";
import Rodape from "../components/Rodape";
import EnderecoCampos from "../components/EnderecoCampos";
import { Carregando } from "../components/Estado";
import { api } from "../api";
import { confirmar } from "../confirmar";
import { baixarJson } from "../links";
import { emailOk, fmtTel, soDigitos, cepValido } from "../format";
import { useStore } from "../store";
import { useGo } from "../nav";
import { C } from "../theme";
import { Btn, Chip, Field, H } from "../components/ui";

const NOVO = { rotulo: "", cep: "", rua: "", numero: "", comp: "", bairro: "", cidade: "", uf: "" };

export default function Conta() {
  const { sessao } = useStore();
  if (!sessao.pronta) return <Carregando />;
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 0 }} keyboardShouldPersistTaps="handled">
      <View style={{ padding: 16, maxWidth: 640, width: "100%", alignSelf: "center" }}>{sessao.tipo === "cliente" ? <Perfil /> : <Entrar />}</View>
      <Rodape />
    </ScrollView>
  );
}

// ───────── entrar, criar conta, esqueci a senha ─────────
function Entrar() {
  const { entrarCliente, registrar } = useStore();
  const [modo, setModo] = useState("entrar"), [f, setF] = useState({ nome: "", email: "", tel: "", senha: "" }), [err, setErr] = useState(""), [ok, setOk] = useState(""), [busy, setBusy] = useState(false);
  const set = (k) => (v) => { setF((x) => ({ ...x, [k]: v })); setErr(""); };
  const enviar = async () => {
    setErr(""); setOk("");
    if (!emailOk(f.email)) return setErr("Informe um e-mail válido.");
    if (modo !== "esqueci" && !f.senha) return setErr("Informe a senha.");
    if (modo === "criar" && (f.nome.trim().length < 3 || soDigitos(f.tel).length < 10)) return setErr("Informe o nome completo e o telefone com DDD.");
    setBusy(true);
    try {
      if (modo === "entrar") await entrarCliente(f.email.trim().toLowerCase(), f.senha);
      else if (modo === "criar") await registrar({ nome: f.nome.trim(), email: f.email.trim().toLowerCase(), senha: f.senha, tel: soDigitos(f.tel) });
      else { const r = await api.post("/api/conta/esqueci-senha", { email: f.email.trim().toLowerCase() }, { auth: false }); setOk(r.mensagem); }
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <View>
      <H>{modo === "criar" ? "Criar conta" : modo === "esqueci" ? "Esqueci a senha" : "Entrar"}</H>
      <Text style={{ color: C.g3, marginVertical: 10, lineHeight: 21 }}>{modo === "esqueci" ? "Informe o e-mail da conta e enviamos um código para criar uma nova senha." : "Com uma conta você acompanha os pedidos de qualquer navegador e finaliza a compra mais rápido. Comprar sem conta também funciona."}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 8 }}>
        <Chip label="Entrar" on={modo === "entrar"} onPress={() => setModo("entrar")} /><Chip label="Criar conta" on={modo === "criar"} onPress={() => setModo("criar")} /><Chip label="Esqueci a senha" on={modo === "esqueci"} onPress={() => setModo("esqueci")} />
      </View>
      {modo === "criar" ? <><Field label="Nome completo" value={f.nome} onChangeText={set("nome")} autoComplete="name" /><Field label="Telefone / WhatsApp" value={fmtTel(f.tel)} onChangeText={(v) => set("tel")(soDigitos(v).slice(0, 11))} keyboardType="phone-pad" autoComplete="tel" /></> : null}
      <Field label="E-mail" value={f.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      {modo !== "esqueci" ? <Field label={modo === "criar" ? "Senha (10+ caracteres, com letras e números)" : "Senha"} value={f.senha} onChangeText={set("senha")} secureTextEntry autoComplete={modo === "criar" ? "new-password" : "current-password"} /> : null}
      {err ? <Text style={{ color: C.red, marginBottom: 10 }} accessibilityLiveRegion="polite">{err}</Text> : null}
      {ok ? <Text style={{ color: C.green, marginBottom: 10 }} accessibilityLiveRegion="polite">{ok}</Text> : null}
      <Btn title={busy ? "Aguarde…" : modo === "criar" ? "Criar conta" : modo === "esqueci" ? "Enviar código" : "Entrar"} disabled={busy} onPress={enviar} />
    </View>
  );
}

// ───────── conta logada ─────────
function Perfil() {
  const go = useGo();
  const { conta, carregarConta, sair, consent, alterarStats, apagarDadosLocais } = useStore();
  const [p, setP] = useState({ nome: "", tel: "" }), [msg, setMsg] = useState(""), [pErr, setPErr] = useState("");
  const [novo, setNovo] = useState(false), [fa, setFa] = useState(NOVO), [aErr, setAErr] = useState("");
  const [sn, setSn] = useState({ atual: "", nova: "" }), [snMsg, setSnMsg] = useState(""), [exc, setExc] = useState(false), [excSenha, setExcSenha] = useState(""), [excErr, setExcErr] = useState("");
  useEffect(() => { if (conta) setP({ nome: conta.nome || "", tel: conta.telefone || "" }); }, [conta]);
  const set = (k) => (v) => setFa((x) => ({ ...x, [k]: v }));
  useEffect(() => {
    const d = soDigitos(fa.cep); if (d.length !== 8) return; let vivo = true;
    api.get(`/api/cep/${d}`, { auth: false }).then((e) => { if (vivo) setFa((x) => ({ ...x, rua: e.rua || x.rua, bairro: e.bairro || x.bairro, cidade: e.cidade || x.cidade, uf: e.uf || x.uf })); }).catch(() => {});
    return () => { vivo = false; };
  }, [fa.cep]);
  if (!conta) return <Carregando />;

  const salvar = async () => {
    setMsg(""); if (p.nome.trim().length < 3 || soDigitos(p.tel).length < 10) return setPErr("Informe o nome completo e o telefone com DDD.");
    setPErr(""); try { await api.put("/api/conta", { nome: p.nome.trim(), tel: soDigitos(p.tel) }); await carregarConta(); setMsg("Dados salvos."); } catch (e) { setPErr(e.message); }
  };
  const salvarEnd = async () => {
    if (!cepValido(fa.cep) || !fa.rua.trim() || !fa.numero.trim() || !fa.bairro.trim() || !fa.cidade.trim() || fa.uf.length !== 2) return setAErr("Preencha CEP, rua, número, bairro, cidade e UF.");
    try { await api.post("/api/conta/enderecos", { ...fa, cep: soDigitos(fa.cep) }); setFa(NOVO); setNovo(false); setAErr(""); await carregarConta(); } catch (e) { setAErr(e.message); }
  };
  const trocarSenha = async () => {
    try { await api.post("/api/conta/senha", sn); setSnMsg("Senha alterada. Entre de novo."); await sair(); } catch (e) { setSnMsg(e.message); }
  };
  const exportar = async () => { try { baixarJson("meus-dados-mjstore.json", await api.get("/api/conta/dados")); } catch (e) { setMsg(e.message); } };
  const excluir = async () => {
    try { await api.del("/api/conta", { senha: excSenha }); await sair(); } catch (e) { setExcErr(e.message); }
  };
  return (
    <View>
      <H>Minha conta</H>
      <Text style={{ color: C.g3, marginTop: 6 }}>{conta.email}</Text>
      <Text style={s.t}>Meus dados</Text>
      <Field label="Nome completo" value={p.nome} onChangeText={(v) => setP({ ...p, nome: v })} autoComplete="name" />
      <Field label="Telefone / WhatsApp" value={fmtTel(p.tel)} onChangeText={(v) => setP({ ...p, tel: soDigitos(v).slice(0, 11) })} keyboardType="phone-pad" error={pErr} autoComplete="tel" />
      <Btn title="Salvar" onPress={salvar} />{msg ? <Text style={{ color: C.green, marginTop: 8 }}>{msg}</Text> : null}

      <Text style={s.t}>Pedidos</Text>
      <Pressable style={s.row} onPress={() => go("pedidos")} accessibilityRole="link"><Text style={s.rt}>Meus pedidos</Text><Text style={s.ch}>›</Text></Pressable>
      <Pressable style={s.row} onPress={() => go("rastreio")} accessibilityRole="link"><Text style={s.rt}>Rastrear um pedido</Text><Text style={s.ch}>›</Text></Pressable>

      <Text style={s.t}>Endereços</Text>
      {(conta.enderecos || []).length === 0 && !novo ? <Text style={{ color: C.g3, marginBottom: 10 }}>Nenhum endereço salvo.</Text> : null}
      {(conta.enderecos || []).map((e) => (
        <View key={e.id} style={s.end}>
          <View style={{ flex: 1 }}>{e.rotulo ? <Text style={{ fontWeight: "700", color: C.k }}>{e.rotulo}</Text> : null}
            <Text style={{ color: C.k, lineHeight: 20 }}>{e.rua}, {e.numero}{e.comp ? " - " + e.comp : ""}{"\n"}{e.bairro} · {e.cidade}/{e.uf} · CEP {String(e.cep).replace(/(\d{5})(\d{3})/, "$1-$2")}</Text></View>
          <Pressable onPress={async () => { await api.del(`/api/conta/enderecos/${e.id}`); carregarConta(); }} accessibilityRole="button" accessibilityLabel="Remover endereço" style={{ padding: 8 }}><Text style={{ color: C.red }}>Remover</Text></Pressable>
        </View>))}
      {novo ? (<View style={{ marginTop: 8 }}>
        <Field label="Apelido (opcional)" value={fa.rotulo} onChangeText={set("rotulo")} placeholder="Casa, Trabalho…" />
        <EnderecoCampos f={fa} set={set} />
        {aErr ? <Text style={{ color: C.red, marginBottom: 8 }}>{aErr}</Text> : null}
        <Btn title="Salvar endereço" onPress={salvarEnd} />
        <Pressable onPress={() => { setNovo(false); setAErr(""); }} style={{ alignItems: "center", marginTop: 12 }}><Text style={{ color: C.g3 }}>Cancelar</Text></Pressable>
      </View>) : (conta.enderecos || []).length < 5 ? <Btn kind="light" title="Adicionar endereço" onPress={() => setNovo(true)} /> : null}

      <Text style={s.t}>Segurança</Text>
      <Field label="Senha atual" value={sn.atual} onChangeText={(v) => setSn({ ...sn, atual: v })} secureTextEntry autoComplete="current-password" />
      <Field label="Nova senha (10+ caracteres, com letras e números)" value={sn.nova} onChangeText={(v) => setSn({ ...sn, nova: v })} secureTextEntry autoComplete="new-password" />
      <Btn kind="light" title="Trocar senha" onPress={trocarSenha} />{snMsg ? <Text style={{ color: C.g3, marginTop: 8 }}>{snMsg}</Text> : null}

      <Text style={s.t}>Privacidade</Text>
      <View style={[s.row, { paddingVertical: 10 }]}>
        <View style={{ flex: 1, paddingRight: 12 }}><Text style={s.rt}>Estatísticas de uso</Text><Text style={{ color: C.g3, fontSize: 13 }}>Opcional. Você pode desligar quando quiser.</Text></View>
        <Switch value={!!(consent && consent.stats)} onValueChange={alterarStats} accessibilityLabel="Estatísticas de uso" />
      </View>
      <Pressable style={s.row} onPress={() => go("legal", { doc: "privacidade" })} accessibilityRole="link"><Text style={s.rt}>Política de privacidade</Text><Text style={s.ch}>›</Text></Pressable>
      <Pressable style={s.row} onPress={() => go("legal", { doc: "termos" })} accessibilityRole="link"><Text style={s.rt}>Termos de uso</Text><Text style={s.ch}>›</Text></Pressable>
      <Pressable style={s.row} onPress={() => go("legal", { doc: "trocas" })} accessibilityRole="link"><Text style={s.rt}>Trocas e devoluções</Text><Text style={s.ch}>›</Text></Pressable>
      <View style={{ marginTop: 14, gap: 10 }}>
        <Btn kind="light" title="Baixar os meus dados" onPress={exportar} />
        {exc ? (<View>
          <Field label="Digite sua senha para excluir a conta" value={excSenha} onChangeText={(v) => { setExcSenha(v); setExcErr(""); }} secureTextEntry error={excErr} />
          <Text style={{ color: C.g3, fontSize: 13, marginBottom: 10 }}>Apaga a conta, os endereços e as sessões. Os pedidos ficam guardados, sem ligação com a conta, pelo prazo exigido por lei.</Text>
          <Btn title="Excluir minha conta" onPress={() => confirmar("Excluir a conta?", "Isso não pode ser desfeito.", "Excluir", excluir)} />
        </View>) : <Btn kind="light" title="Excluir minha conta" onPress={() => setExc(true)} />}
        <Btn kind="light" title="Apagar os dados deste navegador" onPress={() => confirmar("Apagar os dados deste navegador?", "Remove a sacola, os pedidos guardados aqui e as preferências, e encerra a sessão.", "Apagar tudo", apagarDadosLocais)} />
        <Btn title="Sair" onPress={sair} />
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  t: { fontWeight: "700", color: C.k, fontSize: 18, marginTop: 28, marginBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderColor: C.g2 },
  rt: { color: C.k, fontWeight: "500", fontSize: 15 }, ch: { color: C.g3, fontSize: 22 },
  end: { flexDirection: "row", alignItems: "center", backgroundColor: C.g1, borderRadius: 12, padding: 14, marginBottom: 10 },
});
