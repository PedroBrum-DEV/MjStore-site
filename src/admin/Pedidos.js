import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { api } from "../api";
import { confirmar } from "../confirmar";
import { brl } from "../format";
import { stTxt, STATUS } from "../store";
import { C } from "../theme";
import { Btn, Chip, Field } from "../components/ui";
import { Cartao, Espera, Linha, dv, useCarregar } from "./comum";

export default function Pedidos() {
  const [status, setStatus] = useState(""), [busca, setBusca] = useState(""), [sel, setSel] = useState(null);
  const q = useCarregar(() => api.get(`/api/admin/pedidos?limite=50${status ? "&status=" + status : ""}${busca ? "&q=" + encodeURIComponent(busca) : ""}`), [status, busca]);
  if (sel) return <Detalhe id={sel} voltar={() => { setSel(null); q.recarregar(); }} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{[["", "Todos"], ...STATUS, ["cancelado", "Cancelado"]].map(([k, l]) => <Chip key={k} label={k ? stTxt(k) : l} on={status === k} onPress={() => setStatus(k)} />)}</View>
      <Field label="Buscar por número, e-mail ou nome" value={busca} onChangeText={setBusca} autoCapitalize="none" />
      {!q.dados ? <Espera q={q} /> : <>
        <Text style={{ color: C.g3, marginBottom: 8 }}>{q.dados.total} pedido(s)</Text>
        {q.dados.pedidos.map((o) => (
          <Pressable key={o.id} onPress={() => setSel(o.id)} accessibilityRole="button" style={{ backgroundColor: C.g1, borderRadius: 12, padding: 14, marginBottom: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ fontWeight: "700", color: C.k }}>{o.id}</Text><Text style={{ fontWeight: "800" }}>{brl(o.total)}</Text></View>
            <Text style={{ color: C.k }}>{o.cliente || o.email}</Text>
            <Text style={{ color: C.g3, fontSize: 13 }}>{dv(o.criado)} · Pix · {stTxt(o.status)}{o.pix_informado && o.status === "aguardando" ? " · cliente avisou que pagou" : ""}{o.estoque_conflito ? " · CONFLITO DE ESTOQUE" : ""}</Text>
          </Pressable>))}
      </>}
    </ScrollView>
  );
}

function Detalhe({ id, voltar }) {
  const q = useCarregar(() => api.get(`/api/admin/pedidos/${id}`), [id]);
  const [rast, setRast] = useState(""), [nota, setNota] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  if (!q.dados) return <Espera q={q} />;
  const p = q.dados, c = p.calculo || {}, e = p.endereco || {}, cli = p.cliente || {};
  const mudar = async (novo, extra = {}) => {
    setBusy(true); setMsg("");
    try { const r = await api.post(`/api/admin/pedidos/${id}/status`, { status: novo, nota, ...extra }); q.setDados(r); setNota(""); setMsg("Atualizado. O cliente foi avisado por e-mail."); } catch (er) { setMsg(er.message); }
    setBusy(false);
  };
  const salvarRast = async () => { try { q.setDados(await api.put(`/api/admin/pedidos/${id}/rastreio`, { rastreio: rast })); setMsg("Código salvo."); } catch (er) { setMsg(er.message); } };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Pressable onPress={voltar} style={{ paddingVertical: 8 }}><Text style={{ fontWeight: "700", color: C.k }}>‹ Todos os pedidos</Text></Pressable>
      <Cartao titulo={`Pedido ${p.id} · ${stTxt(p.status)}`}>
        <Text style={{ color: C.g3 }}>{dv(p.criado)} · Pix · {brl(p.total)}</Text>
        {p.estoque_conflito ? <Text style={{ color: C.red, marginTop: 8, fontWeight: "600" }}>Faltou estoque quando o pagamento foi confirmado. Fale com o cliente para trocar ou reembolsar.</Text> : null}
        {p.pix_informado && p.status === "aguardando" ? <Text style={{ color: C.k, marginTop: 8, fontWeight: "600" }}>O cliente avisou que pagou o Pix. Confira o extrato.</Text> : null}
      </Cartao>
      <Cartao titulo="Cliente"><Text style={{ color: C.k, lineHeight: 22 }} selectable>{cli.nome}{"\n"}{cli.email} · {cli.tel}{"\n"}{e.rua}, {e.numero}{e.comp ? " - " + e.comp : ""}{"\n"}{e.bairro} · {e.cidade}/{e.uf} · CEP {e.cep}</Text></Cartao>
      <Cartao titulo="Itens">{(p.itens || []).map((x, i) => <Linha key={i}><Text style={{ flex: 1, color: C.k }}>{x.qtd}x {x.nome} ({x.tamanho})</Text><Text>{brl(x.preco_unit * x.qtd)}</Text></Linha>)}
        <Linha><Text style={{ flex: 1 }}>Frete {(p.frete || {}).nome}</Text><Text>{Number(c.frete) ? brl(c.frete) : "Grátis"}</Text></Linha>
        {Number(c.desconto_pix) > 0 ? <Linha><Text style={{ flex: 1 }}>Desconto Pix</Text><Text>-{brl(c.desconto_pix)}</Text></Linha> : null}
        {Number(c.desconto_cupom) > 0 ? <Linha><Text style={{ flex: 1 }}>Cupom {p.cupom}</Text><Text>-{brl(c.desconto_cupom)}</Text></Linha> : null}
        <Linha style={{ borderBottomWidth: 0 }}><Text style={{ flex: 1, fontWeight: "800" }}>Total</Text><Text style={{ fontWeight: "800" }}>{brl(p.total)}</Text></Linha></Cartao>
      <Cartao titulo="Ações">
        <Field label="Observação (opcional, fica no histórico)" value={nota} onChangeText={setNota} />
        {["separado", "enviado"].includes(p.status) || p.status === "pago" ? <Field label="Código de rastreio (Correios)" value={rast} onChangeText={(v) => setRast(v.toUpperCase().replace(/\s/g, ""))} autoCapitalize="characters" placeholder={p.rastreio || "AB123456789BR"} /> : null}
        <View style={{ gap: 10 }}>
          {p.status === "aguardando" ? <Btn title="Confirmar pagamento (Pix conferido)" disabled={busy} onPress={() => confirmar("Confirmar o pagamento?", "Dá baixa no estoque e avisa o cliente.", "Confirmar", () => mudar("pago"), false)} /> : null}
          {p.status === "pago" ? <Btn title="Marcar como separado" disabled={busy} onPress={() => mudar("separado")} /> : null}
          {p.status === "separado" ? <Btn title="Marcar como enviado" disabled={busy} onPress={() => mudar("enviado", { rastreio: rast })} /> : null}
          {p.status === "enviado" ? <Btn title="Marcar como entregue" disabled={busy} onPress={() => mudar("entregue")} /> : null}
          {["pago", "separado", "enviado"].includes(p.status) && rast ? <Btn kind="light" title="Salvar código de rastreio" onPress={salvarRast} /> : null}
          {!["entregue", "cancelado"].includes(p.status) ? <Btn kind="light" title="Cancelar pedido" disabled={busy} onPress={() => confirmar("Cancelar o pedido?", "Devolve estoque e cupom e avisa o cliente. Se já foi pago, o reembolso é feito por você, por Pix.", "Cancelar pedido", () => mudar("cancelado"))} /> : null}
        </View>
        {msg ? <Text style={{ color: C.g3, marginTop: 10 }} accessibilityLiveRegion="polite">{msg}</Text> : null}
        {p.rastreio ? <Text style={{ color: C.k, marginTop: 10 }} selectable>Rastreio atual: {p.rastreio}</Text> : null}
      </Cartao>
      <Cartao titulo="Histórico">{(p.historico || []).map((h, i) => <Linha key={i}><Text style={{ flex: 1, color: C.k }}>{stTxt(h.status)}{h.nota ? ` · ${h.nota}` : ""}</Text><Text style={{ color: C.g3, fontSize: 12 }}>{dv(h.quando)} · {h.por}</Text></Linha>)}</Cartao>
    </ScrollView>
  );
}
