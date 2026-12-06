// Arranca el BUNDLE de producción (modo demo, un solo origen) contra PGlite por socket y corre el e2e de navegador.
// Uso: pnpm e2e:bundle   (requiere `pnpm build:all` y Playwright). Solo para revisión local; no usa Docker.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const API = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(API, "..", "..");
const freePort = () => new Promise((res) => { const s = createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });

execFileSync("node", ["build.mjs"], { cwd: API, stdio: "inherit" });
const pgl = await PGlite.create();
const pgPort = await freePort(); const port = await freePort();
const srv = new PGLiteSocketServer({ db: pgl, port: pgPort, host: "127.0.0.1" });
await srv.start();
const env = {
  PATH: process.env.PATH, HOME: process.env.HOME, DATABASE_URL: `postgres://p:p@127.0.0.1:${pgPort}/postgres`, PORT: String(port),
  NODE_ENV: "development", AHU_E2E_RATE_LIMIT_USER: "5000", AHU_ALLOW_DEMO: "1", AHU_REVIEW_ANY_DAY: "1", AHU_ADMIN_KEY: "clave-de-prueba-1234567890", AHU_APP_URL: `http://127.0.0.1:${port}`, AHU_MAIL_FROM: "a@b.co",
  AWS_REGION: "us-east-1", AWS_EC2_METADATA_DISABLED: "true", AHU_DB_POOL_MAX: "1", // pglite-socket atiende una conexión a la vez
};
let proc;
async function boot() {
  proc = spawn("node", ["dist/server.mjs"], { cwd: API, env, stdio: "pipe" });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) return; } catch { /* aún no */ } await new Promise((r) => setTimeout(r, 200)); }
  throw new Error("el bundle no arrancó");
}
async function stop() { const p = proc; await new Promise((r) => { p.once("exit", r); p.kill("SIGTERM"); setTimeout(r, 3000); }); await new Promise((r) => setTimeout(r, 300)); }

await boot(); await stop(); // 1.er arranque: migra
const token = "token-e2e-" + "x".repeat(30);
// SQL simple (exec): una consulta con parámetros hecha directo sobre PGlite deja al socket sin responder después.
const hash = createHash("sha256").update(token).digest("hex");
await pgl.exec(`insert into users(id,email) values ('11111111-1111-1111-1111-111111111111','demo@ahu.test');
insert into login_tokens(user_id,token_hash,expires_at) values ('11111111-1111-1111-1111-111111111111','${hash}', now() + interval '1 hour');`);
// «Máquina del tiempo» solo para el e2e: mueve hacia atrás las sesiones ya hechas (el reloj del servidor es el real).
import { createServer as httpServer } from "node:http";
const timePort = await freePort();
httpServer(async (req, res) => {
  const n = Number(new URL(req.url, "http://x").searchParams.get("days") ?? 0);
  if (Number.isInteger(n) && Math.abs(n) <= 30) await pgl.exec(`update workout_sessions set started_at = started_at - interval '${n} days'`);
  res.end("ok");
}).listen(timePort, "127.0.0.1");
await boot(); // 2.º arranque: sirve la web y la API desde un solo origen
// OJO: el servidor PGlite vive en ESTE proceso; un execFileSync bloquearía su bucle de eventos y la API se colgaría.
const code = await new Promise((res) => {
  const t = spawn("node", ["apps/web/e2e/smoke.mjs"], { cwd: ROOT, stdio: "inherit", env: { ...process.env, BASE: `http://127.0.0.1:${port}`, AHU_E2E_TOKEN: token, AHU_TIME_URL: `http://127.0.0.1:${timePort}`, AHU_ADMIN_KEY: "clave-de-prueba-1234567890", SHOTS: "/tmp/ahu-shots-bundle" } });
  t.on("exit", (c) => res(c ?? 1));
});
await stop(); await srv.stop(); process.exit(code);
