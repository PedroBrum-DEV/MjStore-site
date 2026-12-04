import React from "react";
import { useLocalSearchParams } from "expo-router";
import Catalog from "../src/screens/Catalog";
export default function Camisas() { const params = useLocalSearchParams(); return <Catalog params={params} />; }
