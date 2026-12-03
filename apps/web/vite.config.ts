import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath } from "node:url";

const shim = (f: string) => fileURLToPath(new URL(`./src/preview/shims/${f}`, import.meta.url));
// Solo en la vista previa: la API real corre en el navegador y estos módulos de Node se sustituyen.
const preview = process.env.VITE_PREVIEW === "1";

export default defineConfig({
  plugins: [
    react(),
    // App instalable: el service worker guarda SOLO el cascarón (HTML, JS, CSS, fuentes, íconos e ilustraciones). Nunca la API ni datos personales.
    // «prompt»: una versión nueva se anuncia y la persona decide cuándo recargar (nunca en medio de un entreno o un recorrido guiado).
    VitePWA({
      registerType: "prompt", injectRegister: false, manifest: false, // el manifiesto es public/manifest.webmanifest
      workbox: {
        globPatterns: ["**/*.{html,js,css,woff,woff2,svg,png,ico}"],
        globIgnores: ["splash/**", "**/*.wasm", "**/*.data"], // las imágenes de arranque son de iPhone; el motor de la vista previa se guarda al usarlo (abajo)
        navigateFallback: "/index.html", navigateFallbackDenylist: [/^\/api(\/|$)/],
        cleanupOutdatedCaches: true, clientsClaim: false, skipWaiting: false,
        // Sin ningún `runtimeCaching` sobre /api: las respuestas del servidor nunca se guardan. Solo el motor de la vista previa (archivos estáticos con hash).
        runtimeCaching: [{ urlPattern: ({ url }) => /\.(wasm|data)$/.test(url.pathname), handler: "CacheFirst", options: { cacheName: "ahu-motor", expiration: { maxEntries: 4 } } }],
      },
    }),
  ],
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
