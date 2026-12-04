import React from "react";
import { useLocalSearchParams } from "expo-router";
import Legal from "../../src/screens/Legal";
export default function LegalPagina() { const { doc } = useLocalSearchParams(); return <Legal doc={String(doc)} />; }
