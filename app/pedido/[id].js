import React from "react";
import { useLocalSearchParams } from "expo-router";
import Pedido from "../../src/screens/Pedido";
export default function PedidoPagina() { const { id, token } = useLocalSearchParams(); return <Pedido id={id} token={token || ""} />; }
