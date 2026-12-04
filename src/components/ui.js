import React from "react";
import { Pressable, Text, TextInput, View, StyleSheet } from "react-native";
import { C, R } from "../theme";

export const Btn = ({ title, onPress, kind = "dark", disabled, style }) => (
  <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button"
    style={[u.btn, kind === "dark" ? u.dark : u.light, disabled && { opacity: 0.4 }, style]}>
    <Text style={[u.btnT, kind === "dark" ? { color: C.w } : { color: C.k }]}>{title}</Text>
  </Pressable>
);
export const Chip = ({ label, on, onPress }) => (
  <Pressable onPress={onPress} style={[u.chip, on && { backgroundColor: C.k, borderColor: C.k }]}>
    <Text style={{ color: on ? C.w : C.k, fontWeight: "500" }}>{label}</Text>
  </Pressable>
);
export const Field = ({ label, error, ...p }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={u.label}>{label}</Text>
    <TextInput accessibilityLabel={label} aria-invalid={!!error} placeholderTextColor={C.g4} style={[u.input, error && { borderColor: C.red }]} {...p} />
    {error ? <Text style={u.err} accessibilityRole="alert">{error}</Text> : null}
  </View>
);
export const H = ({ children }) => <Text style={u.h} accessibilityRole="header">{children}</Text>;

export const u = StyleSheet.create({
  btn: { borderRadius: R.pill, paddingVertical: 15, paddingHorizontal: 22, alignItems: "center" },
  dark: { backgroundColor: C.k }, light: { backgroundColor: C.w, borderWidth: 1, borderColor: C.g4 },
  btnT: { fontWeight: "600", fontSize: 16 },
  chip: { borderWidth: 1, borderColor: C.g4, borderRadius: R.pill, minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 16, marginRight: 8, marginBottom: 8 },
  label: { color: C.k, fontWeight: "500", marginBottom: 6 },
  input: { borderWidth: 1, borderColor: C.g4, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.k, backgroundColor: C.w },
  err: { color: C.red, marginTop: 4, fontSize: 13 },
  h: { fontSize: 24, fontWeight: "800", color: C.k, letterSpacing: -0.5 },
});
