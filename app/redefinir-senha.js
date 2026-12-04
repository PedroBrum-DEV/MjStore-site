import React from "react";
import { useLocalSearchParams } from "expo-router";
import RedefinirSenha from "../src/screens/RedefinirSenha";
export default function Redefinir() { const { token } = useLocalSearchParams(); return <RedefinirSenha token={token || ""} />; }
