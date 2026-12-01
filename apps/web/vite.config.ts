import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const shim = (f: string) => fileURLToPath(new URL(`./src/preview/shims/${f}`, import.meta.url));
// Solo en la vista previa: la API real corre en el navegador y estos módulos de Node se sustituyen.
const preview = process.env.VITE_PREVIEW === "1";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: {
    // Puente con la vista previa: en producción es un módulo vacío (el paquete real no incluye el servidor del navegador).
    "@ahu-preview": fileURLToPath(new URL(preview ? "./src/preview/bridge.ts" : "./src/preview-off.ts", import.meta.url)),
    ...(preview ? {
    "node:crypto": shim("node-crypto.ts"), "node:fs": shim("empty.ts"), "node:path": shim("empty.ts"), "node:url": shim("empty.ts"),
    pg: shim("empty.ts"), "drizzle-orm/node-postgres": shim("empty.ts"),
    "@aws-sdk/client-bedrock-runtime": shim("empty.ts"), "@aws-sdk/client-sesv2": shim("empty.ts"),
  } : {}) }, ...(preview ? { build: { target: "es2022" } } : {}) },
  server: { port: 5173, proxy: { "/api": { target: "http://localhost:3001", rewrite: (p) => p.replace(/^\/api/, "") } } },
});
