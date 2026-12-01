import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema.ts";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export { schema };

/** Carpeta de migraciones: AHU_MIGRATIONS_DIR, o junto al ejecutable (./migrations en dist/), o ../migrations en desarrollo. */
function migrationsDir(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [process.env.AHU_MIGRATIONS_DIR, join(here, "migrations"), join(here, "..", "migrations")].filter((x): x is string => !!x);
  const found = candidates.find((d) => existsSync(d));
  if (!found) throw new Error(`No se encontró la carpeta de migraciones (probé: ${candidates.join(", ")})`);
  return found;
}

export interface MigrationRunner {
  exec(sql: string): Promise<unknown>;
  applied(): Promise<string[]>;
  mark(name: string): Promise<unknown>;
}

/** Aplica en orden las migraciones SQL pendientes y las registra en schema_migrations. */
export async function runMigrations(r: MigrationRunner): Promise<void> {
  await r.exec("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set(await r.applied());
  const dir = migrationsDir();
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    await r.exec(readFileSync(join(dir, f), "utf8"));
    await r.mark(f);
  }
}

/** Base en memoria para pruebas (Postgres real compilado a WASM; sin Docker). */
export async function createTestDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const client = new PGlite();
  await runMigrations({
    exec: (s) => client.exec(s),
    applied: async () => (await client.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map((x) => x.name),
    mark: (n) => client.query("INSERT INTO schema_migrations(name) VALUES ($1) ON CONFLICT DO NOTHING", [n]),
  });
  return drizzle(client, { schema }) as unknown as Db;
}

export async function createPgDb(url: string, opts: { poolMax?: number; ssl?: "verify" | "require" | "off" } = {}): Promise<Db> {
  const { default: pg } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  // El tamaño del pool importa con varias tareas: máx. por tarea × tareas debe caber en las conexiones de RDS.
  const ssl = opts.ssl === "verify" ? { rejectUnauthorized: true } : opts.ssl === "require" ? { rejectUnauthorized: false } : false;
  const pool = new pg.Pool({ connectionString: url, max: opts.poolMax ?? 10, ssl });
  // Una conexión dedicada con bloqueo asesor: si arrancan varias tareas a la vez, migra una sola.
  const c = await pool.connect();
  try {
    await c.query("SELECT pg_advisory_lock(727001)");
    await runMigrations({
      exec: (s) => c.query(s),
      applied: async () => (await c.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map((x) => x.name),
      mark: (n) => c.query("INSERT INTO schema_migrations(name) VALUES ($1) ON CONFLICT DO NOTHING", [n]),
    });
  } finally {
    await c.query("SELECT pg_advisory_unlock(727001)").catch(() => undefined);
    c.release();
  }
  return drizzle(pool, { schema }) as unknown as Db;
}

/** Cierre ordenado: envía Terminate a Postgres en vez de dejar conexiones colgadas en cada despliegue. */
export async function closePgDb(db: Db): Promise<void> {
  const pool = (db as unknown as { $client?: { end?: () => Promise<void> } }).$client;
  await pool?.end?.();
}
