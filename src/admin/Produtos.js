import React, { useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { api, urlMidia } from "../api";
import { brl } from "../format";
import { C } from "../theme";
import { Btn, Chip, Field } from "../components/ui";
import { Cartao, Espera, escolherImagem, num, useCarregar } from "./comum";

const FAM = [["sel", "Seleção"], ["clu", "Clube"], ["per", "Personalizada"], ["ovs", "Oversized"]];
const VAZIO = { nome: "", subtitulo: "", preco: "", preco_antigo: "", selo: "", tamanhos: "P, M, G, GG", f: "clu", g: "Masculino", e: "Imediata", cor: "", estoque: "0", ativo: true, imagens: [], atributos: {} };

export default function Produtos() {
  const q = useCarregar(() => api.get("/api/admin/produtos"), []);
  const [busca, setBusca] = useState(""), [ed, setEd] = useState(null);
  if (ed) return <Form inicial={ed} voltar={() => { setEd(null); q.recarregar(); }} />;
  if (!q.dados) return <Espera q={q} />;
  const lista = q.dados.filter((p) => !busca || (p.nome + " " + p.subtitulo).toLowerCase().includes(busca.toLowerCase()));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Btn title="Novo produto" onPress={() => setEd({ ...VAZIO, novo: true })} />
      <View style={{ height: 12 }} />
      <Field label="Buscar produto" value={busca} onChangeText={setBusca} />
      <Text style={{ color: C.g3, marginBottom: 8 }}>{lista.length} produtos</Text>
      {lista.slice(0, 80).map((p) => (
        <Pressable key={p.id} onPress={() => setEd({ id: p.id, nome: p.nome, subtitulo: p.subtitulo || "", preco: String(p.preco).replace(".", ","), preco_antigo: p.preco_antigo ? String(p.preco_antigo).replace(".", ",") : "", selo: p.selo || "",
          tamanhos: (p.tamanhos || []).join(", "), f: (p.atributos || {}).f || "clu", g: (p.atributos || {}).g || "", e: (p.atributos || {}).e || "", cor: (p.atributos || {}).cor || "", ativo: p.ativo, imagens: p.imagens || [], atributos: p.atributos || {} })}
          style={{ flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderColor: C.g2, gap: 10 }} accessibilityRole="button">
          <Text style={{ flex: 1, color: p.ativo ? C.k : C.g3 }}>{p.nome}{!p.ativo ? " (arquivado)" : ""}{(p.imagens || []).length ? " 📷" : ""}</Text><Text style={{ fontWeight: "700" }}>{brl(p.preco)}</Text>
        </Pressable>))}
      {lista.length > 80 ? <Text style={{ color: C.g3, marginTop: 8 }}>Mostrando 80. Use a busca para achar os outros.</Text> : null}
    </ScrollView>
  );
}

function Form({ inicial, voltar }) {
  const [f, setF] = useState(inicial), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const enviarFoto = async () => {
    const arq = await escolherImagem(); if (!arq) return;
    setBusy(true); setMsg("");
    try { const r = await api.post(`/api/admin/midias?nome=${encodeURIComponent(arq.name)}`, arq); setF((x) => ({ ...x, imagens: [...x.imagens, r.url] })); setMsg("Foto enviada. Salve o produto para publicar."); } catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  const salvar = async () => {
    setMsg("");
    const preco = num(f.preco), antigo = f.preco_antigo ? num(f.preco_antigo) : null;
    if (f.nome.trim().length < 1 || !(preco > 0)) return setMsg("Informe o nome e um preço válido.");
    const tamanhos = f.tamanhos.split(",").map((x) => x.trim().toUpperCase()).filter(Boolean);
    const atr = { c: ["#cfcfcf", "#cfcfcf", "#111111"], t: "plain", ...f.atributos, f: f.f, g: f.g, e: f.e, cor: f.cor };
    if ((f.imagens || [])[0] !== (inicial.imagens || [])[0]) delete atr.mini;   // a miniatura era da foto principal antiga
    const corpo = { nome: f.nome.trim(), subtitulo: f.subtitulo.trim(), preco, preco_antigo: antigo, selo: f.selo.trim() || null, tamanhos, imagens: f.imagens, ativo: f.ativo,
      atributos: atr };
    setBusy(true);
    try {
      if (f.novo) await api.post("/api/admin/produtos", { ...corpo, estoque: Math.max(0, Math.floor(num(f.estoque)) || 0) }); else await api.put(`/api/admin/produtos/${f.id}`, corpo);
      voltar();
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Pressable onPress={voltar} style={{ paddingVertical: 8 }}><Text style={{ fontWeight: "700", color: C.k }}>‹ Produtos</Text></Pressable>
      <Cartao titulo={f.novo ? "Novo produto" : `Editar: ${inicial.nome}`}>
        <Field label="Nome (ex.: Brasil 1970)" value={f.nome} onChangeText={set("nome")} />
        <Field label="Subtítulo (ex.: Seleção · Titular)" value={f.subtitulo} onChangeText={set("subtitulo")} />
        <View style={{ flexDirection: "row", gap: 10 }}><View style={{ flex: 1 }}><Field label="Preço (R$)" value={f.preco} onChangeText={set("preco")} keyboardType="decimal-pad" /></View><View style={{ flex: 1 }}><Field label="Preço antigo (opcional)" value={f.preco_antigo} onChangeText={set("preco_antigo")} keyboardType="decimal-pad" /></View></View>
        <Field label="Selo (ex.: Novo, Promoção)" value={f.selo} onChangeText={set("selo")} />
        <Field label="Tamanhos, separados por vírgula" value={f.tamanhos} onChangeText={set("tamanhos")} autoCapitalize="characters" />
        {f.novo ? <Field label="Estoque inicial" value={f.estoque} onChangeText={set("estoque")} keyboardType="number-pad" /> : <Text style={{ color: C.g3, marginBottom: 10 }}>O estoque se ajusta na aba Estoque.</Text>}
        <Text style={{ fontWeight: "600", color: C.k, marginBottom: 8 }}>Categoria</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{FAM.map(([k, l]) => <Chip key={k} label={l} on={f.f === k} onPress={() => set("f")(k)} />)}</View>
        <Field label="Gênero (ex.: Masculino)" value={f.g} onChangeText={set("g")} /><Field label="Cor principal (ex.: Amarelo)" value={f.cor} onChangeText={set("cor")} /><Field label="Envio (ex.: Imediata)" value={f.e} onChangeText={set("e")} />
        {!f.novo ? <View style={{ flexDirection: "row", flexWrap: "wrap" }}><Chip label="Visível na loja" on={f.ativo} onPress={() => set("ativo")(true)} /><Chip label="Arquivado (some da loja)" on={!f.ativo} onPress={() => set("ativo")(false)} /></View> : null}
      </Cartao>
      <Cartao titulo="Fotos">
        <Text style={{ color: C.g3, marginBottom: 10 }}>JPEG, PNG ou WebP, até 3 MB. A primeira foto é a principal. Sem foto, a loja mostra o desenho da camisa.</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
          {f.imagens.map((u, i) => (<View key={u} style={{ alignItems: "center" }}>
            <Image source={{ uri: urlMidia(u) }} style={{ width: 90, height: 90, borderRadius: 10, backgroundColor: C.w }} resizeMode="contain" accessibilityLabel={`Foto ${i + 1}`} />
            <Pressable onPress={() => set("imagens")(f.imagens.filter((x) => x !== u))} style={{ paddingTop: 4 }}><Text style={{ color: C.red, fontSize: 13 }}>Remover</Text></Pressable></View>))}
        </View>
        <Btn kind="light" title={busy ? "Aguarde…" : "Enviar foto"} disabled={busy || f.imagens.length >= 10} onPress={enviarFoto} />
      </Cartao>
      {msg ? <Text style={{ color: C.red, marginBottom: 10 }} accessibilityLiveRegion="polite">{msg}</Text> : null}
      <Btn title={busy ? "Salvando…" : "Salvar produto"} disabled={busy} onPress={salvar} />
    </ScrollView>
  );
}
