import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import App from "./App.jsx";
import { PREVIA } from "./config.js";
import "./styles.css";
import "./ajustes.css";
import "./mobile.css";
import "./anim.css";
import "./extras.css";
import Erro from "./components/Erro.jsx";

// Na prévia (arquivo único, dentro de uma moldura) a navegação fica em memória; em produção usa URLs normais.
const Roteador = PREVIA ? MemoryRouter : BrowserRouter;
createRoot(document.getElementById("root")).render(<React.StrictMode><Erro><Roteador><App /></Roteador></Erro></React.StrictMode>);

// Cópia local do site (fotos e arquivos) para abrir mais rápido nas próximas visitas.
if (!PREVIA && typeof navigator !== "undefined" && "serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });
}
