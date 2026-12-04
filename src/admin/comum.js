import React, { useCallback, useEffect, useState } from "react";
import { Text, View, StyleSheet } from "react-native";
import { C } from "../theme";
import { Carregando } from "../components/Estado";

// Carrega dados do painel e permite recarregar.
export function useCarregar(fn, deps = []) {
  const [dados, setDados] = useState(null), [erro, setErro] = useState("");
  const recarregar = useCallback(async () => { try { setDados(await fn()); setErro(""); } catch (e) { setErro(e.message); } }, deps);
  useEffect(() => { recarregar(); }, [recarregar]);
  return { dados, erro, recarregar, setDados };
}
export const Espera = ({ q }) => (q.erro ? <Text style={{ color: C.red, padding: 16 }}>{q.erro}</Text> : q.dados === null ? <Carregando /> : null);
export const Cartao = ({ titulo, children, style }) => <View style={[s.card, style]}>{titulo ? <Text style={s.tit}>{titulo}</Text> : null}{children}</View>;
export const Linha = ({ children, onPress, style }) => <View style={[s.linha, style]}>{children}</View>;
export const num = (v) => Number(String(v).replace(",", "."));
export const dv = (iso) => { if (!iso) return ""; const d = new Date(iso), p = (n) => String(n).padStart(2, "0"); return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`; };

// Escolhe uma imagem do computador (só navegador).
export function escolherImagem() {
  return new Promise((resolve) => {
    if (typeof document === "undefined") return resolve(null);
    const i = document.createElement("input"); i.type = "file"; i.accept = "image/png,image/jpeg,image/webp";
    i.onchange = () => resolve(i.files && i.files[0] ? i.files[0] : null); i.click();
  });
}
const s = StyleSheet.create({
  card: { backgroundColor: C.g1, borderRadius: 14, padding: 16, marginBottom: 14 }, tit: { fontWeight: "800", color: C.k, fontSize: 16, marginBottom: 10 },
  linha: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderColor: C.g2, gap: 10 },
});
