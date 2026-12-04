import React from "react";
import { useLocalSearchParams } from "expo-router";
import Product from "../../src/screens/Product";
export default function Produto() { const { id } = useLocalSearchParams(); return <Product id={id} />; }
