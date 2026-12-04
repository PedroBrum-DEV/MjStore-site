import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import ProdutoImagem from "../components/ProdutoImagem";
import Rodape from "../components/Rodape";
import DocModal from "../components/DocModal";
import EnderecoCampos from "../components/EnderecoCampos";
import { api, chaveIdem } from "../api";
import { brl, cepValido, emailOk, fmtTel, soDigitos } from "../format";
import { cpTxt, useStore, FORM0 } from "../store";
import { useGo } from "../nav";
import { C } from "../theme";
import { Btn, Chip, Field, H } from "../components/ui";

export default function Cart() {
  const go = useGo();
  const { linhas, byId, chg, rm, clear, sub, cp, setCp, aplicarCupom, loja, form: f, setForm, aceito, setAceito, sessao, conta, lembrarPedido, evento } = useStore();
  const [code, setCode] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [doc, setDoc] = useState(null), [salvarEnd, setSalvarEnd] = useState(true);
  const [ops, setOps] = useState([]), [sel, setSel] = useState(""), [frLoad, setFrLoad] = useState(false), [frErr, setFrErr] = useState(""), [sim, setSim] = useState(null), [simErr, setSimErr] = useState("");
  const idem = useRef({ p: "", k: "" });
  const set = (k) => (v) => setForm((x) => ({ ...x, [k]: v }));
  const itens = linhas.map((l) => ({ produto: l.id, tamanho: l.size, qtd: l.q }));
  const chave = JSON.stringify([soDigitos(f.cep), itens, cp && cp.code]);

  // logado: preenche com os dados da conta (uma vez)
  useEffect(() => {
    if (!conta || f.nome || f.email || f.cep) return;
    const e = (conta.enderecos || [])[0] || {};
    setForm({ ...FORM0, nome: conta.nome || "", email: conta.email || "", tel: conta.telefone || "", cep: e.cep || "", rua: e.rua || "", numero: e.numero || "", comp: e.comp || "", bairro: e.bairro || "", cidade: e.cidade || "", uf: e.uf || "" });
  }, [conta]);
  // CEP completo: preenche o endereço
  useEffect(() => {
    const d = soDigitos(f.cep); if (d.length !== 8) return; let vivo = true;
    api.get(`/api/cep/${d}`, { auth: false }).then((e) => { if (vivo) setForm((x) => (soDigitos(x.cep) === d ? { ...x, rua: e.rua || x.rua, bairro: e.bairro || x.bairro, cidade: e.cidade || x.cidade, uf: e.uf || x.uf } : x)); }).catch(() => {});
    return () => { vivo = false; };
  }, [f.cep]);
  // opções de frete (o servidor já aplica o "frete grátis")
  useEffect(() => {
    if (!cepValido(f.cep) || !itens.length) { setOps([]); setSel(""); setFrErr(""); setFrLoad(false); return; }
    let vivo = true; setFrLoad(true); setFrErr("");
    const t = setTimeout(() => {
      api.post("/api/frete", { cep: soDigitos(f.cep), itens: itens.map(({ produto, qtd }) => ({ produto, qtd })), cupom: cp ? cp.code : "" }, { auth: false })
        .then((r) => { if (!vivo) return; setOps(r.opcoes); setSel((s) => (r.opcoes.some((o) => o.id === s) ? s : (r.opcoes[0] || {}).id || "")); setFrLoad(false); })
        .catch((e) => { if (!vivo) return; setOps([]); setSel(""); setFrErr(e.message); setFrLoad(false); });
    }, 250);
    return () => { vivo = false; clearTimeout(t); };
  }, [chave]);
  // total exato, calculado pelo servidor
  useEffect(() => {
    if (!sel || !itens.length) { setSim(null); setSimErr(""); return; }
    let vivo = true;
    const t = setTimeout(() => {
      api.post("/api/pedidos/simular", { itens, pagamento: "pix", cupom: cp ? cp.code : "", cep: soDigitos(f.cep), servico: sel }, { auth: false })
        .then((r) => { if (vivo) { setSim(r); setSimErr(""); } }).catch((e) => { if (vivo) { setSim(null); setSimErr(e.message); } });
    }, 250);
    return () => { vivo = false; clearTimeout(t); };
  }, [chave, sel]);

  if (!linhas.length) return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}><H>Sua sacola está vazia</H><View style={{ height: 16 }} /><Btn title="Ver camisas" onPress={() => go("cat", {})} /></View>
      <Rodape />
    </ScrollView>);

  const problema = () => {
    if (f.nome.trim().length < 3) return "Informe o nome completo.";
    if (!emailOk(f.email)) return "Informe um e-mail válido.";
    const t = soDigitos(f.tel); if (t.length < 10 || t.length > 11) return "Informe o telefone com DDD.";
    if (!cepValido(f.cep) || !ops.length) return "Informe um CEP válido para calcular o frete.";
    if (!f.rua.trim() || !f.numero.trim() || !f.bairro.trim() || !f.cidade.trim() || f.uf.trim().length !== 2) return "Complete o endereço de entrega.";
    if (!sel) return "Escolha a forma de entrega.";
    if (simErr) return simErr;
    if (!aceito) return "Aceite os Termos de uso e a Política de privacidade para continuar.";
    return "";
  };
  const pagar = async () => {
    const pb = problema(); if (pb) { setErr(pb); return; }
    setErr(""); setBusy(true);
    const endereco = { cep: soDigitos(f.cep), rua: f.rua.trim(), numero: f.numero.trim(), comp: f.comp.trim(), bairro: f.bairro.trim(), cidade: f.cidade.trim(), uf: f.uf.trim().toUpperCase() };
    const payload = { itens, pagamento: "pix", cupom: cp ? cp.code : "", frete: { servico: sel }, cliente: { nome: f.nome.trim(), email: f.email.trim().toLowerCase(), tel: soDigitos(f.tel) }, endereco };
    const ps = JSON.stringify(payload); if (idem.current.p !== ps) idem.current = { p: ps, k: chaveIdem() };   // mesma sacola e dados = mesma chave: duplo toque não gera dois pedidos
    try {
      evento("escolheu_pix");
      const r = await api.post("/api/pedidos", payload, { headers: { "Idempotency-Key": idem.current.k } });
      lembrarPedido(r.id, r.token);
      if (salvarEnd && sessao.tipo === "cliente") api.post("/api/conta/enderecos", { ...endereco, rotulo: "" }).catch(() => {});
      evento("pedido_criado");
      clear(); go("pedido", { id: r.id, token: r.token }, true);   // a página do pedido mostra o QR Code e o copia e cola do Pix
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const pct = Number(loja.pix_desconto_pct) || 0;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 0 }} keyboardShouldPersistTaps="handled">
      <View style={{ maxWidth: 760, width: "100%", alignSelf: "center" }}>   {/* coluna estreita no computador; o rodapé fica de fora, em largura total */}
      <H>Sacola</H>
      {linhas.map((l) => { const p = byId[l.id]; return (
        <View key={l.id + l.size} style={s.item}>
          <View style={s.th}><ProdutoImagem p={p} width={64} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.n}>Camisa {p.n}</Text><Text style={s.m}>Tamanho {l.size}</Text>
            <View style={s.qr}>
              <Pressable onPress={() => chg(l.id, l.size, -1)} style={s.q} accessibilityLabel="Diminuir quantidade"><Text style={s.qt}>−</Text></Pressable>
              <Text style={{ fontWeight: "600", minWidth: 20, textAlign: "center" }}>{l.q}</Text>
              <Pressable onPress={() => chg(l.id, l.size, 1)} style={s.q} accessibilityLabel="Aumentar quantidade"><Text style={s.qt}>+</Text></Pressable>
              <Pressable onPress={() => rm(l.id, l.size)} style={{ marginLeft: 12 }}><Text style={{ color: C.g3 }}>Remover</Text></Pressable>
            </View>
          </View>
          <Text style={s.n}>{brl(p.p * l.q)}</Text>
        </View>); })}

      <Text style={s.lbl}>Cupom</Text>
      {cp ? (
        <View style={s.cpOk}><View style={{ flex: 1 }}><Text style={{ fontWeight: "700", color: C.k }}>{cp.code}</Text><Text style={{ color: C.g3 }}>{cpTxt(cp)}</Text></View>
          <Pressable onPress={() => setCp(null)} accessibilityRole="button"><Text style={{ color: C.red, fontWeight: "600" }}>Remover</Text></Pressable></View>
      ) : (
        <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}><Field label="Código do cupom" value={code} onChangeText={(v) => { setCode(v.toUpperCase()); setMsg(""); }} autoCapitalize="characters" error={msg} /></View>
          <View style={{ marginTop: 22 }}><Btn title="Aplicar" onPress={async () => { setMsg("Validando…"); const r = await aplicarCupom(code); if (r.ok) { setCode(""); setMsg(""); } else setMsg(r.m); }} /></View>
        </View>)}

      <Text style={s.lbl}>Entrega</Text>
      {conta && (conta.enderecos || []).length ? (
        <View style={{ marginBottom: 6 }}>
          <Text style={{ color: C.g3, marginBottom: 8, fontSize: 13 }}>Endereços salvos</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{conta.enderecos.map((e) => <Chip key={e.id} label={e.rotulo || `${e.rua}, ${e.numero}`} on={soDigitos(f.cep) === e.cep && f.numero === e.numero}
            onPress={() => setForm((x) => ({ ...x, cep: e.cep, rua: e.rua, numero: e.numero, comp: e.comp || "", bairro: e.bairro, cidade: e.cidade, uf: e.uf }))} />)}</View>
        </View>) : null}
      {sessao.tipo !== "cliente" ? <Pressable onPress={() => go("conta")} accessibilityRole="link"><Text style={{ color: C.k, textDecorationLine: "underline", marginBottom: 10 }}>Já tem conta? Entre para preencher mais rápido</Text></Pressable> : null}
      <Field label="Nome completo" value={f.nome} onChangeText={set("nome")} autoComplete="name" />
      <Field label="E-mail" value={f.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Telefone / WhatsApp" value={fmtTel(f.tel)} onChangeText={(v) => set("tel")(soDigitos(v).slice(0, 11))} keyboardType="phone-pad" autoComplete="tel" />
      <EnderecoCampos f={f} set={set} erroCep={frErr} />
      {frLoad ? <Text style={{ color: C.g3, marginBottom: 8 }}>Calculando o frete…</Text> : null}
      {ops.map((o) => (
        <Pressable key={o.id} onPress={() => setSel(o.id)} accessibilityRole="radio" accessibilityState={{ selected: sel === o.id }} style={[s.op, sel === o.id && { borderColor: C.k, borderWidth: 2 }]}>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: "700", color: C.k }}>{o.nome}</Text><Text style={{ color: C.g3, fontSize: 13 }}>{o.prazo}</Text></View>
          <Text style={{ fontWeight: "700", color: Number(o.valor) ? C.k : C.green }}>{Number(o.valor) ? brl(o.valor) : "Grátis"}</Text>
        </Pressable>))}
      {sessao.tipo === "cliente" ? <Pressable onPress={() => setSalvarEnd(!salvarEnd)} accessibilityRole="checkbox" accessibilityState={{ checked: salvarEnd }} style={[s.ck, { marginTop: 4 }]}>
        <View style={[s.box, salvarEnd && { backgroundColor: C.k }]}>{salvarEnd ? <Text style={s.tick}>✓</Text> : null}</View><Text style={{ flex: 1, color: C.k }}>Salvar este endereço na minha conta</Text></Pressable> : null}

      <Text style={s.lbl}>Pagamento</Text>
      <View style={s.pg}>
        <Text style={{ fontWeight: "700", color: C.k }}>Pix{pct ? ` (${pct}% de desconto)` : ""}</Text>
        <Text style={{ color: C.g3, marginTop: 4, lineHeight: 20 }}>Ao fechar o pedido, você recebe o QR Code e o código "copia e cola" para pagar no app do seu banco. O dinheiro vai direto para a conta da loja.</Text>
      </View>
      {!loja.pix ? <Text style={{ color: C.red, marginBottom: 12 }}>O Pix está temporariamente indisponível. Tente de novo mais tarde.</Text> : null}

      <View style={s.sum}>
        <Row a="Subtotal" b={brl(sim ? sim.subtotal : sub)} />
        {sim && Number(sim.desconto_pix) > 0 ? <Row a="Desconto no Pix" b={"-" + brl(sim.desconto_pix)} /> : null}
        {sim && Number(sim.desconto_cupom) > 0 ? <Row a={`Cupom ${cp ? cp.code : ""}`} b={"-" + brl(sim.desconto_cupom)} /> : null}
        <Row a={sim ? `Frete ${sim.entrega.nome}` : "Frete"} b={sim ? (Number(sim.frete) ? brl(sim.frete) : "Grátis") : "Informe o CEP"} />
        <Row a="Total" b={sim ? brl(sim.total) : "—"} bold />
      </View>
      {simErr ? <Text style={{ color: C.red, marginBottom: 12 }}>{simErr}</Text> : null}
      {err && err !== simErr ? <Text style={{ color: C.red, marginBottom: 12 }} accessibilityLiveRegion="polite">{err}</Text> : null}
      <Pressable onPress={() => setAceito(!aceito)} accessibilityRole="checkbox" accessibilityState={{ checked: aceito }} style={s.ck}>
        <View style={[s.box, aceito && { backgroundColor: C.k }]}>{aceito ? <Text style={s.tick}>✓</Text> : null}</View>
        <Text style={{ flex: 1, color: C.k, lineHeight: 21 }}>Li e concordo com os <Text style={s.lnk} onPress={() => setDoc("termos")}>Termos de uso</Text>, a <Text style={s.lnk} onPress={() => setDoc("privacidade")}>Política de privacidade</Text> e a <Text style={s.lnk} onPress={() => setDoc("trocas")}>Política de trocas e devoluções</Text>.</Text>
      </Pressable>
      <Btn title={busy ? "Aguarde…" : "Pagar com Pix"} disabled={busy || !loja.pix} onPress={pagar} />
      <Pressable onPress={clear} style={{ alignItems: "center", marginTop: 14 }}><Text style={{ color: C.g3 }}>Esvaziar sacola</Text></Pressable>
      </View>
      <Rodape onDoc={setDoc} />
      <DocModal doc={doc} onClose={() => setDoc(null)} />
    </ScrollView>
  );
}
const Row = ({ a, b, bold }) => <View style={s.row}><Text style={[s.rt, bold && s.bold]}>{a}</Text><Text style={[s.rt, bold && s.bold]}>{b}</Text></View>;
const s = StyleSheet.create({
  item: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderColor: C.g2 },
  th: { width: 64, height: 64, backgroundColor: C.g1, borderRadius: 10, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  n: { fontWeight: "600", color: C.k }, m: { color: C.g3, fontSize: 13, marginTop: 2 },
  qr: { flexDirection: "row", alignItems: "center", marginTop: 8, gap: 8 },
  q: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: C.g4, alignItems: "center", justifyContent: "center" }, qt: { fontSize: 18, color: C.k },
  lbl: { fontWeight: "700", color: C.k, fontSize: 18, marginTop: 28, marginBottom: 12 },
  cpOk: { flexDirection: "row", alignItems: "center", backgroundColor: C.g1, borderRadius: 12, padding: 14 },
  op: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: C.g4, borderRadius: 12, padding: 14, marginBottom: 10 },
  pg: { backgroundColor: C.g1, borderRadius: 12, padding: 14, marginBottom: 12 },
  ck: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 14 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: C.k, alignItems: "center", justifyContent: "center" },
  tick: { color: C.w, fontWeight: "800" }, lnk: { textDecorationLine: "underline", fontWeight: "600" },
  sum: { backgroundColor: C.g1, borderRadius: 14, padding: 16, marginVertical: 18, gap: 8 },
  row: { flexDirection: "row", justifyContent: "space-between" }, rt: { color: C.k }, bold: { fontWeight: "800", fontSize: 18 },
});
