import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import App from "./App.jsx";
import { PREVIA } from "./config.js";
import "./styles.css";
import "./ajustes.css";

// Na prévia (arquivo único, dentro de uma moldura) a navegação fica em memória; em produção usa URLs normais.
const Roteador = PREVIA ? MemoryRouter : BrowserRouter;
createRoot(document.getElementById("root")).render(<React.StrictMode><Roteador><App /></Roteador></React.StrictMode>);
