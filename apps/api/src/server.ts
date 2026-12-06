import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { SESv2Client } from "@aws-sdk/client-sesv2";
import fastifyStatic from "@fastify/static";
import { setFlags, parseFlags } from "@ahu/shared";
import { buildApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { closePgDb, createPgDb } from "./db.ts";
import { createBedrockProvider, createDemoProvider, createFallbackProvider } from "./llm.ts";
import { createSesMailer } from "./mailer.ts";

setFlags(parseFlags(process.env.AHU_FLAGS)); // banderas de funciones: se cambian con la variable AHU_FLAGS, sin tocar el código
// Arranque de producción. Falla rápido si falta configuración (el mensaje nombra variables, nunca valores).
const cfg = loadConfig(process.env);
const db = await createPgDb(cfg.databaseUrl, { poolMax: cfg.dbPoolMax, ssl: cfg.dbSsl });

// Credenciales: las del rol de la tarea (sin llaves en el código ni en variables).
const mailer = createSesMailer({ client: new SESv2Client({ region: cfg.awsRegion }), from: cfg.mailFrom, appUrl: cfg.appUrl, ...(cfg.sesConfigSet ? { configurationSetName: cfg.sesConfigSet } : {}) });

// Coach: Claude en Amazon Bedrock (credenciales del rol de la tarea). Sin AHU_COACH_MODEL_ID queda deshabilitado.
// En modo demo (prohibido en producción) y sin modelo configurado, se usa el proveedor guionado, que la interfaz declara.
const real = cfg.coachModelId ? createBedrockProvider({ client: new BedrockRuntimeClient({ region: cfg.bedrockRegion }), modelId: cfg.coachModelId }) : null;
// Con el modo demostración permitido (nunca en producción), si el modelo real falla el turno lo contesta el coach de muestra.
const llm = real ? (cfg.allowDemo ? createFallbackProvider(real, createDemoProvider()) : real) : cfg.allowDemo ? createDemoProvider() : null;

// La API vive bajo /api y la web se sirve desde el mismo origen (sin CORS).
const app = buildApp({
  db, mailer, llm, prefix: "/api", allowDemo: cfg.allowDemo, reviewAnyDay: cfg.reviewAnyDay, trustProxy: cfg.trustProxy,
  ...(cfg.adminKey ? { adminKey: cfg.adminKey } : {}),
  // Solo fuera de producción: el recorrido de e2e hace cientos de peticiones por minuto y no debe chocar con el límite por persona.
  ...(process.env.NODE_ENV !== "production" && Number(process.env.AHU_E2E_RATE_LIMIT_USER) > 0 ? { rateLimits: { user: { limit: Number(process.env.AHU_E2E_RATE_LIMIT_USER), windowMs: 60_000 } } } : {}),
});

const here = dirname(fileURLToPath(import.meta.url));
const webDist = resolve(cfg.webDist ?? join(here, "web"));
const hasWeb = existsSync(join(webDist, "index.html"));
if (hasWeb) {
  await app.register(fastifyStatic, {
    root: webDist,
    cacheControl: false, // si no, el plugin pisa el Cache-Control de abajo
    // Archivos con hash: inmutables. index.html: siempre revalidar (para que un despliegue nuevo se vea).
    setHeaders: (res, path) => {
      res.setHeader("cache-control", path.includes("/assets/") ? "public, max-age=31536000, immutable" : "no-cache"); // sw.js, index.html y el manifiesto: siempre revalidar (la app no se queda en una versión vieja)
      if (path.endsWith(".webmanifest")) res.setHeader("content-type", "application/manifest+json");
    },
  });
}
app.setNotFoundHandler((req, reply) => {
  const isApi = req.url === "/api" || req.url.startsWith("/api/");
  if (hasWeb && req.method === "GET" && !isApi) return reply.sendFile("index.html"); // rutas de la SPA (recargar en /propuesta, etc.)
  return reply.code(404).send({ error: "NOT_FOUND" });
});

await app.listen({ port: cfg.port, host: "0.0.0.0" });
console.log(JSON.stringify({ level: "info", event: "listening", port: cfg.port, web: hasWeb, demo: cfg.allowDemo }));

for (const sig of ["SIGTERM", "SIGINT"] as const) {
  // Cierre ordenado: dejar de aceptar, terminar lo en curso y cerrar el pool (ECS envía SIGTERM en cada despliegue).
  process.on(sig, () => { app.close().then(() => closePgDb(db)).catch(() => undefined).finally(() => process.exit(0)); });
}
