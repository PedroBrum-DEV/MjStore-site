import React from "react";
import { Image } from "react-native";
import Shirt from "./Shirt";
import { urlMidia } from "../api";

// Foto real (enviada pelo painel) quando existir; senão, o desenho da camisa.
export default function ProdutoImagem({ p, width, foto = 0 }) {
  // Vitrines e catálogo (imagem pequena) usam a MINIATURA leve, quando existir; a página do produto usa a foto grande.
  const f = foto === 0 && width <= 360 && p.mini ? p.mini : (p.imagens || [])[foto];
  if (f) return <Image source={{ uri: urlMidia(f) }} style={{ width, height: width }} resizeMode="contain" accessibilityLabel={`Foto da camisa ${p.n}`} />;
  return <Shirt t={p.t || "plain"} c={p.c || ["#cfcfcf", "#cfcfcf", "#111111"]} ov={p.f === "ovs"} width={width * 0.8} />;
}
