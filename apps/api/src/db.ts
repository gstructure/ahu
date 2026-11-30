import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema.ts";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export { schema };

const MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");

/** Ejecuta las migraciones SQL en orden (idempotentes: CREATE ... IF NOT EXISTS). */
export async function runMigrations(exec: (sql: string) => Promise<unknown>): Promise<void> {
  for (const f of readdirSync(MIGRATIONS).filter((n) => n.endsWith(".sql")).sort()) {
    await exec(readFileSync(join(MIGRATIONS, f), "utf8"));
  }
}

/** Base en memoria para pruebas (Postgres real compilado a WASM; sin Docker). */
export async function createTestDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const client = new PGlite();
  await runMigrations((s) => client.exec(s));
  return drizzle(client, { schema }) as unknown as Db;
}

export async function createPgDb(url: string): Promise<Db> {
  const { default: pg } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const pool = new pg.Pool({ connectionString: url });
  await runMigrations((s) => pool.query(s));
  return drizzle(pool, { schema }) as unknown as Db;
}
