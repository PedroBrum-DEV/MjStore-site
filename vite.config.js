import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// Modo "previa": gera UM arquivo HTML que roda sem servidor, com API simulada (para navegar e testar).
// Modo normal: build comum para a Vercel, falando com a API real.
export default defineConfig(({ mode }) => {
  const previa = mode === "previa";
  return {
    plugins: [react(), ...(previa ? [viteSingleFile()] : [])],
    base: previa ? "./" : "/",
    define: { __PREVIA__: JSON.stringify(previa) },
    build: { assetsInlineLimit: previa ? 100000000 : 4096, outDir: previa ? "dist-previa" : "dist", chunkSizeWarningLimit: 900 },
    server: { port: 5173, host: true },
  };
});
