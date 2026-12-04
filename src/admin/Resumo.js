import React from "react";
import { ScrollView, Text, View } from "react-native";
import { api } from "../api";
import { brl } from "../format";
import { stTxt } from "../store";
import { C } from "../theme";
import { Cartao, Espera, Linha, useCarregar } from "./comum";

export default function Resumo({ ir }) {
  const q = useCarregar(() => api.get("/api/admin/resumo?dias=30"), []);
  if (!q.dados) return <Espera q={q} />;
  const r = q.dados, v = r.vendas || {}, at = r.atencao || {};
  const alerta = [["pix_para_conferir", "Pix para conferir", "pedidos"], ["conflitos_de_estoque", "Pedidos com conflito de estoque", "pedidos"], ["emails_com_falha", "E-mails com falha", "ajustes"], ["solicitacoes_privacidade_abertas", "Solicitações de privacidade abertas", "ajustes"]].filter(([k]) => Number(at[k]) > 0);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {[["Pedidos pagos (30 dias)", v.pedidos], ["Receita", brl(v.receita)], ["Ticket médio", brl(v.ticket_medio)]].map(([t, x]) => <Cartao key={t} style={{ flexGrow: 1, minWidth: 160 }}><Text style={{ color: C.g3 }}>{t}</Text><Text style={{ fontSize: 24, fontWeight: "800", color: C.k, marginTop: 4 }}>{x}</Text></Cartao>)}
      </View>
      {alerta.length ? <Cartao titulo="Atenção">{alerta.map(([k, t, aba]) => <Linha key={k}><Text style={{ flex: 1, color: C.k }}>{t}</Text><Text style={{ fontWeight: "800", color: C.red }}>{at[k]}</Text></Linha>)}</Cartao> : null}
      <Cartao titulo="Pedidos por situação">{(r.pedidos_por_status || []).map((x) => <Linha key={x.status}><Text style={{ flex: 1, color: C.k }}>{stTxt(x.status)}</Text><Text style={{ fontWeight: "700" }}>{x.qtd}</Text></Linha>)}</Cartao>
      <Cartao titulo="Mais vendidos">{(r.mais_vendidos || []).length ? r.mais_vendidos.map((x) => <Linha key={x.produto}><Text style={{ flex: 1, color: C.k }}>{x.nome}</Text><Text>{x.qtd} un · {brl(x.receita)}</Text></Linha>) : <Text style={{ color: C.g3 }}>Ainda sem vendas no período.</Text>}</Cartao>
      <Cartao titulo="Estoque baixo (5 ou menos)">{(r.estoque_baixo || []).length ? r.estoque_baixo.map((x) => <Linha key={x.id}><Text style={{ flex: 1, color: C.k }}>{x.nome}</Text><Text style={{ fontWeight: "700", color: x.qtd === 0 ? C.red : C.k }}>{x.qtd}</Text></Linha>) : <Text style={{ color: C.g3 }}>Nada em falta.</Text>}</Cartao>
      <Cartao titulo="Visitas que aceitaram estatísticas">{(r.funil || []).length ? r.funil.map((x) => <Linha key={x.nome}><Text style={{ flex: 1, color: C.k }}>{x.nome}</Text><Text style={{ fontWeight: "700" }}>{x.qtd}</Text></Linha>) : <Text style={{ color: C.g3 }}>Sem dados ainda.</Text>}</Cartao>
    </ScrollView>
  );
}
