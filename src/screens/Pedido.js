import React, { useEffect, useState } from "react";
import { ScrollView, Text, View, StyleSheet } from "react-native";
import QRCode from "react-native-qrcode-svg";
import * as Clipboard from "expo-clipboard";
import { api } from "../api";
import { WHATS_NUM } from "../config";
import { abrir } from "../links";
import { brl, dataHora } from "../format";
import { STATUS } from "../store";
import { usePedido } from "../hooks";
import { useGo } from "../nav";
import { C } from "../theme";
import { Carregando } from "../components/Estado";
import { Btn, H } from "../components/ui";

export const SITE_CORREIOS = "https://rastreamento.correios.com.br/app/index.php";

export default function Pedido({ id, token }) {
  const go = useGo();
  const { p, erro, carregando, carregar, cab } = usePedido(id, token, { atualizar: true });
  const [busy, setBusy] = useState(false), [info, setInfo] = useState(""), [copiado, setCopiado] = useState(false), [rast, setRast] = useState(null);
  useEffect(() => {
    if (!p || !p.rastreio || !Object.keys(cab).length) return;
    api.get(`/api/pedidos/${id}/rastreio`, { auth: false, headers: cab }).then(setRast).catch(() => {});
  }, [p && p.rastreio, Object.keys(cab).length]);

  if (carregando) return <Carregando />;
  if (erro || !p) return <View style={{ padding: 32, alignItems: "center" }}><H>Pedido não encontrado</H><Text style={{ color: C.g3, textAlign: "center", marginVertical: 12 }}>{erro}</Text><Btn title="Meus pedidos" onPress={() => go("pedidos")} /></View>;

  const avisarPix = async () => {
    setBusy(true);
    try { await api.post(`/api/pedidos/${id}/comprovante`, null, { auth: false, headers: cab }); setInfo("Avisamos a loja. Ela confere o Pix e confirma com você."); await carregar(); } catch (e) { setInfo(e.message); }
    setBusy(false);
  };
  const zap = () => abrir(`https://wa.me/${WHATS_NUM}?text=${encodeURIComponent(`Olá! Paguei o pedido ${p.id} por Pix (${brl(p.total)}). Segue o comprovante:`)}`);
  const copiar = async () => { await Clipboard.setStringAsync(p.pagamento_info.copia_e_cola); setCopiado(true); };
  const idx = STATUS.findIndex((x) => x[0] === p.status), cancelado = p.status === "cancelado", c = p.calculo || {}, e = p.endereco || {}, info0 = p.pagamento_info || {};
  const aguardando = p.status === "aguardando";
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, maxWidth: 760, width: "100%", alignSelf: "center" }}>
      <H>Pedido {p.id}</H>
      <Text style={{ color: C.g3, marginTop: 4 }}>{dataHora(p.criado)} · Pix</Text>
      {cancelado ? <Text style={{ color: C.red, marginTop: 10, fontWeight: "600" }}>Pedido cancelado.</Text> : null}

      {aguardando && info0.copia_e_cola ? (
        <View style={s.box}>
          <Text style={s.t}>Pague {brl(p.total)} com Pix</Text>
          <Text style={{ color: C.g3, marginBottom: 14 }}>Abra o app do seu banco e escolha pagar com QR Code ou Pix copia e cola.{p.expira_em ? ` Pague até ${dataHora(p.expira_em)}.` : ""}</Text>
          <View style={s.qr}><QRCode value={info0.copia_e_cola} size={200} /></View>
          <Text selectable numberOfLines={3} style={s.code}>{info0.copia_e_cola}</Text>
          <Btn kind="light" title={copiado ? "Código copiado" : "Copiar código Pix"} onPress={copiar} />
          <View style={{ marginTop: 10, gap: 10 }}>
            <Btn title={p.pix_informado ? "Aviso enviado" : "Já paguei"} disabled={busy || p.pix_informado} onPress={avisarPix} />
            <Btn kind="light" title="Enviar comprovante pelo WhatsApp" onPress={zap} />
            <Text style={{ color: C.g3, fontSize: 13 }}>A loja confere o Pix e confirma o pedido. Você acompanha por esta página.</Text>
          </View>
        </View>) : null}
      {info ? <Text style={{ color: C.g3, marginTop: 10 }} accessibilityLiveRegion="polite">{info}</Text> : null}

      {!cancelado ? <View style={{ marginTop: 22 }}>
        {STATUS.map(([k, l], i) => { const h = (p.historico || []).find((x) => x.status === k), feito = i <= idx; return (
          <View key={k} style={s.step}>
            <View style={[s.dot, feito && { backgroundColor: C.k, borderColor: C.k }]}>{feito ? <Text style={{ color: C.w, fontSize: 11, fontWeight: "800" }}>✓</Text> : null}</View>
            <Text style={{ color: feito ? C.k : C.g3, fontWeight: i === idx ? "800" : "500", flex: 1 }}>{l}</Text>
            {h ? <Text style={{ color: C.g3, fontSize: 12 }}>{dataHora(h.quando)}</Text> : null}
          </View>); })}
      </View> : null}

      <Text style={s.h}>Itens</Text>
      {(p.itens || []).map((x, j) => <View key={j} style={s.row}><Text style={{ flex: 1, color: C.k }}>{x.qtd}x Camisa {x.nome} ({x.tamanho})</Text><Text style={{ color: C.k }}>{brl(x.preco_unit * x.qtd)}</Text></View>)}
      <View style={s.sum}>
        <Row a="Subtotal" b={brl(c.subtotal)} />
        {Number(c.desconto_pix) > 0 ? <Row a="Desconto no Pix" b={"-" + brl(c.desconto_pix)} /> : null}
        {Number(c.desconto_cupom) > 0 ? <Row a={`Cupom ${p.cupom || ""}`} b={"-" + brl(c.desconto_cupom)} /> : null}
        <Row a={`Frete ${(p.frete || {}).nome || ""}`} b={Number(c.frete) ? brl(c.frete) : "Grátis"} />
        <Row a="Total" b={brl(p.total)} bold />
      </View>

      <Text style={s.h}>Entrega</Text>
      <Text style={{ color: C.k, lineHeight: 22 }}>{(p.cliente || {}).nome}{"\n"}{e.rua}, {e.numero}{e.comp ? " - " + e.comp : ""}{"\n"}{e.bairro} · {e.cidade}/{e.uf} · CEP {String(e.cep || "").replace(/(\d{5})(\d{3})/, "$1-$2")}</Text>
      {p.frete ? <Text style={{ color: C.g3, marginTop: 4 }}>{p.frete.nome}: prazo estimado de {p.frete.prazo}, a partir da confirmação do pagamento.</Text> : null}

      <Text style={s.h}>Rastreio</Text>
      {p.rastreio ? (<View>
        <Text selectable style={{ color: C.k, fontWeight: "700", marginBottom: 8 }}>{p.rastreio}</Text>
        {rast && (rast.rastreio || {}).eventos && rast.rastreio.eventos.length ? rast.rastreio.eventos.map((ev, j) => <Text key={j} style={{ color: C.k, marginBottom: 6 }}>{dataHora(ev.quando)} · {ev.descricao}{ev.local ? ` (${ev.local})` : ""}</Text>) : null}
        <Btn kind="light" title="Acompanhar nos Correios" onPress={() => { abrir(SITE_CORREIOS); Clipboard.setStringAsync(p.rastreio); }} />
        <Text style={{ color: C.g3, fontSize: 13, marginTop: 6 }}>O código fica copiado: cole no site dos Correios.</Text>
      </View>) : <Text style={{ color: C.g3 }}>A loja envia o código dos Correios quando postar o pedido.</Text>}
      <View style={{ marginTop: 22 }}><Btn kind="light" title="Falar com a loja no WhatsApp" onPress={() => abrir(`https://wa.me/${WHATS_NUM}?text=${encodeURIComponent(`Olá! Tenho uma dúvida sobre o pedido ${p.id}.`)}`)} /></View>
    </ScrollView>
  );
}
const Row = ({ a, b, bold }) => <View style={s.row}><Text style={[{ color: C.k }, bold && s.bold]}>{a}</Text><Text style={[{ color: C.k }, bold && s.bold]}>{b}</Text></View>;
const s = StyleSheet.create({
  box: { backgroundColor: C.g1, borderRadius: 14, padding: 16, marginTop: 18 }, t: { fontWeight: "800", color: C.k, fontSize: 20, marginBottom: 4 },
  qr: { alignSelf: "center", backgroundColor: C.w, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.g2, marginBottom: 14 },
  code: { backgroundColor: C.w, borderRadius: 10, padding: 12, color: C.g3, fontSize: 12, marginBottom: 12 },
  step: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.g4, alignItems: "center", justifyContent: "center" },
  h: { fontWeight: "700", color: C.k, fontSize: 16, marginTop: 24, marginBottom: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 }, bold: { fontWeight: "800", fontSize: 18 },
  sum: { backgroundColor: C.g1, borderRadius: 14, padding: 16, marginTop: 12, gap: 6 },
});
