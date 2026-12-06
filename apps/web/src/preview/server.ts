import { FLAGS } from "@ahu/shared";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { createDemoProvider, createFallbackProvider } from "../../../api/src/llm.ts";
import { registerAppRoutes } from "../../../api/src/routes.ts";
import { schema, type Db } from "../../../api/src/db.ts";
import { MiniApp } from "./mini-app";
import { createRemoteProvider } from "./remote-llm";
import { testModeOn } from "./test-mode";

/** Migraciones REALES de la API, incluidas en la vista previa como texto. */
const MIGRATIONS = import.meta.glob("../../../api/migrations/*.sql", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const DB_NAME = "idb://ahu-preview";
const EMAIL = "demo@ahu.test";
/** Si el despliegue define VITE_COACH_RELAY_URL, el coach de la vista previa es el modelo real (vía relevo); si no, el guionado. */
const RELAY_URL = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_COACH_RELAY_URL?.trim() || "";

export interface Preview { app: MiniApp; userId: string }
let booting: Promise<Preview> | null = null;

/** Versión del almacenamiento local de la vista previa: si cambia, se borran los datos de muestra viejos y se arranca limpio. */
export const PREVIEW_STORAGE_VERSION = "v2-1";
async function ensureStorageVersion(): Promise<void> {
  try {
    if (localStorage.getItem("ahu.preview.v") === PREVIEW_STORAGE_VERSION) return;
    await resetPreview();
    localStorage.setItem("ahu.preview.v", PREVIEW_STORAGE_VERSION);
  } catch { /* sin almacenamiento: se usa en memoria */ }
}

async function boot(): Promise<Preview> {
  await ensureStorageVersion();
  const client = new PGlite(DB_NAME);
  await client.waitReady;
  await client.exec("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await client.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
  for (const [path, sql] of Object.entries(MIGRATIONS).sort(([a], [b]) => a.localeCompare(b))) {
    const name = path.split("/").pop()!;
    if (done.has(name)) continue;
    await client.exec(sql);
    await client.query("INSERT INTO schema_migrations(name) VALUES ($1) ON CONFLICT DO NOTHING", [name]);
  }
  const db = drizzle(client, { schema }) as unknown as Db;
  await db.insert(schema.invitations).values({ email: EMAIL }).onConflictDoNothing();
  await db.insert(schema.users).values({ email: EMAIL }).onConflictDoNothing();
  const [u] = await db.select().from(schema.users);
  const app = new MiniApp();
  app.get("/meta", async () => ({ demoContent: true, preview: true, flags: { ...FLAGS }, coachRelay: !!RELAY_URL }));
  app.get("/me", async () => ({ id: u!.id, email: EMAIL }));
  // Mismo conjunto de rutas del servidor real, con el coach guionado (demostración) y la revisión disponible cualquier día.
  registerAppRoutes(app as never, { db, now: () => new Date(), allowDemo: true, reviewAnyDay: () => testModeOn(), llm: RELAY_URL ? createFallbackProvider(createRemoteProvider(RELAY_URL), createDemoProvider()) : createDemoProvider(), log: (event, data) => console.error("vista previa:", event, data ?? "") });
  // Para depurar desde la consola del navegador: await __ahuPreview.inject("GET", "/progress")
  (globalThis as { __ahuPreview?: unknown }).__ahuPreview = { inject: (m: string, url: string, body?: unknown) => app.inject(m, url, { body, userId: u!.id }) };
  return { app, userId: u!.id };
}
export const getPreview = (): Promise<Preview> => (booting ??= boot());

/** Borra la persona y los datos de demostración de este navegador. */
export async function resetPreview(): Promise<void> {
  const dbs = (await indexedDB.databases?.()) ?? [];
  await Promise.all(dbs.filter((d) => d.name?.includes("ahu-preview")).map((d) => new Promise<void>((res) => { const r = indexedDB.deleteDatabase(d.name!); r.onsuccess = r.onerror = r.onblocked = () => res(); })));
  try { localStorage.clear(); } catch { /* sin almacenamiento */ }
}
