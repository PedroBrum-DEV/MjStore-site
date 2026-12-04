import React from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Legal from "../screens/Legal";
import { C } from "../theme";

// Mostra um texto legal por cima da tela atual (sem perder o que a pessoa já preencheu).
export default function DocModal({ doc, onClose }) {
  return (
    <Modal visible={!!doc} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.w }}>
        <View style={{ padding: 12, borderBottomWidth: 1, borderColor: C.g2, alignItems: "flex-end" }}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar" style={{ padding: 8 }}><Text style={{ fontWeight: "700", color: C.k }}>Fechar</Text></Pressable>
        </View>
        {doc ? <Legal doc={doc} /> : null}
      </SafeAreaView>
    </Modal>
  );
}
