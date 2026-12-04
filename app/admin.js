import React from "react";
import { useLocalSearchParams } from "expo-router";
import Admin from "../src/screens/Admin";
export default function AdminPagina() { const { aba } = useLocalSearchParams(); return <Admin aba={aba || "resumo"} />; }
