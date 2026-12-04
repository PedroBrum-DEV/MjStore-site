import { Alert, Platform } from "react-native";

// Pergunta "tem certeza?". No navegador, Alert.alert não faz nada: usa a janela de confirmação do próprio navegador.
export function confirmar(titulo, mensagem, textoOk, aoConfirmar, destrutivo = true) {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.confirm(`${titulo}\n\n${mensagem}`)) aoConfirmar();
    return;
  }
  Alert.alert(titulo, mensagem, [{ text: "Cancelar", style: "cancel" }, { text: textoOk, style: destrutivo ? "destructive" : "default", onPress: aoConfirmar }]);
}
