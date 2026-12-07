// Prueba el BUNDLE de producción (dist/server.mjs), no el código fuente: arranca el proceso real contra un
// Postgres servido por socket (PGlite), sin Docker. Ejercita createPgDb, las migraciones empaquetadas,
// la configuración, el servidor de la web y el comportamiento de un fallo de SES.
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const API_DIR = join(fileURLToPath(import.meta.url), "..", "..");
const WEB_DIST = join(API_DIR, "..", "web", "dist", "index.html");
const freePort = () => new Promise<number>((res) => { const s = createServer().listen(0, () => { const p = (s.address() as { port: number }).port; s.close(() => res(p)); }); });

let pgl: PGlite; let pgServer: PGLiteSocketServer; let proc: ChildProcess | null = null; let base: string; let out = ""; let err = "";
let pgPort = 0; let port = 0;
const hasWeb = existsSync(WEB_DIST);

const env = (pgPort: number, port: number): NodeJS.ProcessEnv => ({
  PATH: process.env.PATH, HOME: process.env.HOME,
  DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:${pgPort}/postgres`, PORT: String(port), NODE_ENV: "production",
  AHU_APP_URL: "https://app.ahu.example", AHU_MAIL_FROM: "acceso@ahu.example", AWS_REGION: "us-east-1",
  AHU_ADMIN_KEY: "clave-de-administracion-123", AHU_TRUST_PROXY: "1",
  AHU_DB_POOL_MAX: "1", // pglite-socket atiende una conexión a la vez
  AHU_DB_SSL: "off", // en producción el valor por defecto es verify; este Postgres de prueba no habla TLS
  AWS_EC2_METADATA_DISABLED: "true", // el cliente de SES falla rápido en vez de buscar credenciales en la red
});

async function boot() {
  out = ""; err = "";
  proc = spawn("node", ["dist/server.mjs"], { cwd: API_DIR, env: env(pgPort, port) });
  proc.stdout!.on("data", (d) => { out += d; }); proc.stderr!.on("data", (d) => { err += d; });
  for (let i = 0; i < 100; i++) { // espera a que escuche
    try { if ((await fetch(`${base}/api/health`)).ok) return; } catch { /* aún no */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`el bundle no arrancó. stdout=${out} stderr=${err}`);
}
async function stop() {
  if (!proc) return;
  const p = proc; proc = null;
  await new Promise<void>((res) => { p.once("exit", () => res()); p.kill("SIGTERM"); setTimeout(res, 3000); });
  await new Promise((r) => setTimeout(r, 300)); // el socket libera a PGlite cuando se cierra la conexión
}

beforeAll(async () => {
  execFileSync("node", ["build.mjs"], { cwd: API_DIR, stdio: "pipe" });
  pgl = await PGlite.create();
  pgPort = await freePort(); port = await freePort(); base = `http://127.0.0.1:${port}`;
  pgServer = new PGLiteSocketServer({ db: pgl, port: pgPort, host: "127.0.0.1" });
  await pgServer.start();
  await boot();
}, 90_000);

afterAll(async () => { await stop(); await pgServer?.stop().catch(() => undefined); });

describe("bundle de producción", () => {
  it("no necesita tsx ni pglite: el bundle no contiene el motor WASM", () => {
    expect(existsSync(join(API_DIR, "dist", "server.mjs"))).toBe(true);
    expect(existsSync(join(API_DIR, "dist", "migrations", "0004_rate_limits.sql"))).toBe(true);
    expect(out).toContain('"event":"listening"');
  });

  it("aplicó las migraciones empaquetadas y un segundo arranque no las reaplica", async () => {
    await stop(); // el socket da a PGlite un solo cliente a la vez: se inspecciona con la app detenida
    const names = async () => (await pgl.query<{ name: string }>("select name from schema_migrations order by name")).rows.map((x) => x.name);
    const expected = ["0001_init.sql", "0002_sessions.sql", "0003_protection_telemetry.sql", "0004_rate_limits.sql", "0005_coach.sql", "0006_nutrition.sql", "0007_weekly.sql", "0008_goals.sql", "0009_cohort.sql", "0010_symptom_clearances.sql", "0011_knowledge.sql", "0012_belief_skip.sql", "0013_price_survey.sql", "0014_training_days.sql", "0015_comer_guia.sql", "0016_cifras_sin_elegir.sql", "0017_platos_pedidos.sql", "0018_sesion_vida_real.sql", "0019_fichas_ejercicio.sql", "0020_saludo_coach.sql", "0021_conducta.sql", "0022_meta_elegida.sql", "0023_momento_comida.sql", "0024_retirar_remo_mesa.sql", "0025_acceso_admin_proteccion.sql"];
    expect(await names()).toEqual(expected);
    const before = (await pgl.query<{ applied_at: string }>("select applied_at from schema_migrations order by name")).rows.map((x) => String(x.applied_at));
    await pgl.query("insert into invitations(email) values ('ana@correo.co')");
    await boot(); // 2.º arranque sobre la misma base
    await stop();
    const after = (await pgl.query<{ applied_at: string }>("select applied_at from schema_migrations order by name")).rows.map((x) => String(x.applied_at));
    expect(after).toEqual(before); // no se reaplicó nada
    await boot();
  }, 60_000);

  it("/api/ready habla con la base; producción no sirve datos de demostración", async () => {
    expect(await (await fetch(`${base}/api/ready`)).json()).toEqual({ ok: true });
    expect(await (await fetch(`${base}/api/meta`)).json()).toMatchObject({ demoContent: false });
  });

  it("la API exige sesión y /admin se esconde sin la clave", async () => {
    expect((await fetch(`${base}/api/me`)).status).toBe(401);
    expect((await fetch(`${base}/api/admin/metrics`)).status).toBe(404);
    const ok = await fetch(`${base}/api/admin/metrics`, { headers: { "x-admin-key": "clave-de-administracion-123" } });
    expect(ok.status).toBe(200);
  });

  it("rutas desconocidas de la API devuelven 404 JSON (no la web)", async () => {
    const r = await fetch(`${base}/api/no-existe`);
    expect(r.status).toBe(404); expect(await r.json()).toEqual({ error: "NOT_FOUND" });
  });

  it.runIf(hasWeb)("sirve la SPA: index sin caché, assets inmutables y fallback en rutas profundas", async () => {
    const home = await fetch(`${base}/`); const html = await home.text();
    expect(html).toContain('<div id="root">'); expect(home.headers.get("cache-control")).toBe("no-cache");
    expect(home.headers.get("x-content-type-options")).toBe("nosniff");
    expect(home.headers.get("content-security-policy")).toContain("default-src 'self'");
    const deep = await fetch(`${base}/propuesta`); // recargar en una ruta de la SPA
    expect(deep.status).toBe(200); expect(await deep.text()).toBe(html);
    const asset = /\/assets\/[^"']+\.js/.exec(html)![0];
    const js = await fetch(`${base}${asset}`);
    expect(js.status).toBe(200); expect(js.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
  });

  it("detrás del ALB, el límite cuenta la IP real (X-Forwarded-For)", async () => {
    const hit = (ip: string) => fetch(`${base}/api/auth/verify`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify({ token: "adivinanza-0123456789" }) });
    for (let i = 0; i < 10; i++) expect((await hit("198.51.100.10")).status).toBe(401);
    expect((await hit("198.51.100.10")).status).toBe(429);
    expect((await hit("198.51.100.11")).status).toBe(401);
  });

  it("si SES falla (sin credenciales aquí): 202 igual y el registro no contiene el correo ni el token", async () => {
    const post = (email: string) => fetch(`${base}/api/auth/request-link`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.20" }, body: JSON.stringify({ email }) });
    const invited = await post("ana@correo.co"); const stranger = await post("otra@correo.co");
    expect(invited.status).toBe(202); expect(await invited.text()).toBe(await stranger.text());
    for (let i = 0; i < 30 && !out.includes("mail_send_failed") && !err.includes("mail_send_failed"); i++) await new Promise((r) => setTimeout(r, 100));
    const logs = out + err;
    expect(logs).toContain("mail_send_failed");
    expect(logs).not.toMatch(/ana@correo|correo\.co/);
    await stop();
    expect((await pgl.query("select 1 from login_tokens")).rows).toHaveLength(1); // se creó el enlace aunque el envío falló
  }, 30_000);
});

describe("arranque con configuración inválida", () => {
  it("sin variables, el proceso no arranca y nombra qué falta", () => {
    let code = 0; let stderr = "";
    try { execFileSync("node", ["dist/server.mjs"], { cwd: API_DIR, env: { PATH: process.env.PATH }, stdio: "pipe", timeout: 15_000 }); }
    catch (e) { const x = e as { status: number; stderr: Buffer }; code = x.status; stderr = String(x.stderr); }
    expect(code).not.toBe(0);
    expect(stderr).toMatch(/DATABASE_URL/); expect(stderr).toMatch(/AHU_MAIL_FROM/);
  });
  it("AHU_ALLOW_DEMO está prohibido en producción", () => {
    let stderr = "";
    try { execFileSync("node", ["dist/server.mjs"], { cwd: API_DIR, env: { PATH: process.env.PATH, ...env(1, 1), AHU_ALLOW_DEMO: "1" }, stdio: "pipe", timeout: 15_000 }); }
    catch (e) { stderr = String((e as { stderr: Buffer }).stderr); }
    expect(stderr).toMatch(/AHU_ALLOW_DEMO/);
  });
});
