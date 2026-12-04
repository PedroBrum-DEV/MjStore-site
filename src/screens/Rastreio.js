import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { abrir } from "../links";
import { usePedidos } from "../hooks";
import { useGo } from "../nav";
import { SITE_CORREIOS } from "./Pedido";
import { C } from "../theme";
import { Btn, Field, H } from "../components/ui";
import { Carregando } from "../components/Estado";

const RE = /^[A-Z]{2}\d{9}[A-Z]{2}$/; // formato do código dos Correios, ex.: AB123456789BR

// Rastrear: escolha um pedido seu (com o código postado pela loja) ou digite um código dos Correios.
export default function Rastreio() {
  const go = useGo();
  const { lista } = usePedidos();
  const [code, setCode] = useState("");
  const ok = RE.test(code);
  const abrirCorreios = () => { abrir(SITE_CORREIOS); Clipboard.setStringAsync(code); };   // abrir primeiro, direto do toque
  const comCodigo = (lista || []).filter((o) => o.rastreio);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, maxWidth: 760, width: "100%", alignSelf: "center" }} keyboardShouldPersistTaps="handled">
      <H>Rastrear pedido</H>
      <Text style={{ color: C.g3, marginVertical: 10, lineHeight: 21 }}>Quando a loja posta o seu pedido, o código dos Correios aparece aqui e no e-mail.</Text>
      {!lista ? <Carregando /> : comCodigo.length ? (
        <View style={{ gap: 10, marginBottom: 20 }}>{comCodigo.map((o) => <Btn key={o.id} kind="light" title={`Pedido ${o.id} · ${o.rastreio}`} onPress={() => go("pedido", { id: o.id, token: o.token })} />)}</View>
      ) : <Text style={{ color: C.g3, marginBottom: 20 }}>Nenhum pedido seu tem código de rastreio ainda.</Text>}
      <Text style={{ fontWeight: "700", color: C.k, marginBottom: 8 }}>Tem um código? Digite abaixo</Text>
      <Field label="Código de rastreio" value={code} onChangeText={(v) => setCode(v.toUpperCase().replace(/\s/g, "").slice(0, 13))} autoCapitalize="characters" autoCorrect={false} placeholder="AB123456789BR"
        error={code.length === 13 && !ok ? "Código fora do formato dos Correios." : ""} />
      <Btn title="Copiar código e abrir os Correios" disabled={!ok} onPress={abrirCorreios} />
      <Text style={{ color: C.g3, fontSize: 13, marginTop: 8 }}>O site dos Correios abre em outra aba; cole o código no campo de rastreamento.</Text>
    </ScrollView>
  );
}
