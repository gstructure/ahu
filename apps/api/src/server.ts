import { buildApp } from "./app.ts";
import { createPgDb } from "./db.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL requerido");
const allowDemo = process.env.AHU_ALLOW_DEMO === "1";
if (allowDemo && process.env.NODE_ENV === "production") throw new Error("AHU_ALLOW_DEMO no se permite en producción");

// Mailer de desarrollo. En AWS se reemplaza por SES (aún sin implementar; no se despliega nada en B1).
const mailer = { async sendLoginLink(email: string, token: string) { console.log(`[dev] enlace para ${email}: ${token}`); } };

const app = buildApp({ db: await createPgDb(url), mailer, allowDemo });
await app.listen({ port: Number(process.env.PORT ?? 3001), host: "0.0.0.0" });
