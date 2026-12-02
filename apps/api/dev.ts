// Servidor de desarrollo: Postgres en memoria (PGlite), fichas de demostración, enlace de acceso a archivo.
// Solo para revisar la app localmente. No usar en producción.
import { setFlags, parseFlags } from "@ahu/shared";
import { writeFileSync } from "node:fs";
import { buildApp } from "./src/app.ts";
import { createTestDb, schema } from "./src/db.ts";
import { createDemoProvider } from "./src/llm.ts";

setFlags(parseFlags(process.env.AHU_FLAGS));
const db = await createTestDb();
const emails = (process.env.AHU_DEV_INVITE ?? "demo@ahu.test").split(",").map((e) => e.trim().toLowerCase());
for (const email of emails) await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
const linkFile = process.env.AHU_DEV_LINK_FILE ?? "/tmp/ahu-dev-link.txt";
const mailer = { async sendLoginLink(email: string, token: string) { writeFileSync(linkFile, token); console.log(`[dev] enlace para ${email} guardado en ${linkFile}`); } };
const adminKey = process.env.AHU_ADMIN_KEY;
const app = buildApp({ db, mailer, allowDemo: true, reviewAnyDay: process.env.AHU_REVIEW_ANY_DAY === "1", llm: createDemoProvider(), // coach con respuestas guionadas (se declara en pantalla)
   ...(adminKey ? { adminKey } : {}) });
await app.listen({ port: Number(process.env.PORT ?? 3001), host: "127.0.0.1" });
console.log("[dev] API en http://127.0.0.1:" + (process.env.PORT ?? 3001));
