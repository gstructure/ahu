import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource/jetbrains-mono/400.css";
import "./theme.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import { PREVIEW } from "@ahu-preview";
import { tokenStore } from "./api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { startInstallWatch } from "./pwa/install";
import { startServiceWorker } from "./pwa/update";

startInstallWatch();
void startServiceWorker();

// Vista previa: sin servidor, con rutas en el # (Amplify no necesita reglas de redirección) y una sola persona de demostración.
const Router = PREVIEW ? HashRouter : BrowserRouter;
if (PREVIEW) tokenStore.set("preview");

const client = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 10_000 } } });

createRoot(document.getElementById("root")!).render(
  <StrictMode><QueryClientProvider client={client}><Router><App /></Router></QueryClientProvider></StrictMode>,
);
