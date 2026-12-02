import { beforeEach, describe, expect, it } from "vitest";
import { getTableName, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

const COMPLETE = {
  ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
  experience: "none", place: "home_dumbbells", equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"], daysPerWeek: 3, minutes: 30,
};
let db: Db; let sent: Record<string, string>; let app: ReturnType<typeof buildApp>;
const call = (t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
async function login(email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  return (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
}
beforeEach(async () => {
  db = await createTestDb(); sent = {};
  const mailer: Mailer = { async sendLoginLink(e, t) { sent[e] = t; } };
  app = buildApp({ db, mailer, allowDemo: true });
});

describe("privacidad: descargar y borrar", () => {
  it("descargar: trae lo de la persona y NO los accesos; borrar exige confirmación y deja cero filas suyas", async () => {
    const a = await login("a@a.co"); const b = await login("b@b.co");
    await call(a, "PUT", "/assessment", { ...COMPLETE, name: "Lucía" });
    await call(b, "PUT", "/assessment", { ...COMPLETE, name: "Otra" });
    const ex = await call(a, "GET", "/me/export");
    expect(ex.statusCode).toBe(200); expect(ex.headers["content-disposition"]).toMatch(/mis-datos-ahu\.json/);
    const j = ex.json(); expect(j.account.email).toBe("a@a.co");
    expect(JSON.stringify(j)).toContain("Lucía"); expect(JSON.stringify(j)).not.toContain("Otra"); expect(JSON.stringify(j)).not.toMatch(/token_hash|tokenHash/);
    expect((await call(a, "DELETE", "/me", {})).statusCode).toBe(400); // sin confirmar no se borra
    expect((await call(a, "GET", "/me")).statusCode).toBe(200);
    expect((await call(a, "DELETE", "/me", { confirm: "BORRAR" })).statusCode).toBe(200);
    const [u] = await db.select().from(schema.users);
    expect(u!.email).toBe("b@b.co"); // la otra persona sigue
    const uid = u!.id;
    for (const t of Object.values(schema) as unknown[]) {
      if (!is(t as never, PgTable) || !("userId" in (t as object)) || getTableName(t as PgTable) === "users") continue;
      const rows = (await db.select().from(t as never)) as unknown as { userId: string }[];
      expect(rows.every((r) => r.userId === uid), getTableName(t as PgTable)).toBe(true);
    }
    expect((await call(a, "GET", "/me")).statusCode).toBe(401); // la sesión ya no existe
  });

  it("belief_map entra a la descarga de datos y se borra con la cuenta", async () => {
    const a = await login("bm@a.co"); const b = await login("bm2@b.co");
    for (const t of [a, b]) await call(t, "PUT", "/assessment", COMPLETE);
    await call(a, "POST", "/knowledge/beliefs", { heard: ["arroz", "papa"] });
    await call(a, "POST", "/knowledge/myth_arroz/seen"); await call(b, "POST", "/knowledge/beliefs", { heard: ["pan"] });
    const ex = (await call(a, "GET", "/me/export")).json();
    const rows = ex.data.belief_map as { cardId: string; userId: string }[];
    expect(rows.map((r) => r.cardId).sort()).toEqual(["myth_arroz", "myth_papa"]);
    expect(JSON.stringify(ex)).not.toContain("myth_pan\"");
    expect((await call(a, "DELETE", "/me", { confirm: "BORRAR" })).statusCode).toBe(200);
    const left = await db.select().from(schema.beliefMap);
    expect(left.map((r) => r.cardId)).toEqual(["myth_pan"]); // solo queda lo de la otra persona
  });
});
