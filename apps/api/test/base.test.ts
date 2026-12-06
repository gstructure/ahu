import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

let db: Db; let sent: Record<string, string>; let app: ReturnType<typeof mk>;
const mk = () => buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, allowDemo: true, adminKey: "clave-del-responsable" });
async function login(email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const token = (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
  const [u] = await db.select().from(schema.users);
  return { token, uid: u!.id };
}
const call = (t: string, method: "GET" | "POST", url: string) => app.inject({ method, url, headers: { authorization: `Bearer ${t}` } });
beforeEach(async () => { db = await createTestDb(); sent = {}; app = mk(); });

describe("v5 · «Tu base»: ocho piedras reales", () => {
  it("empieza vacía, cada piedra dice cómo se gana y el moai no se levanta", async () => {
    const { token } = await login("a@a.co");
    const b = (await call(token, "GET", "/base")).json();
    expect(b).toMatchObject({ total: 8, earned: 0, complete: false, celebrated: false });
    expect(b.stones).toHaveLength(8);
    for (const s of b.stones) { expect(s.at).toBeNull(); expect(s.how.length).toBeGreaterThan(20); }
    expect((await call(token, "POST", "/base/celebrated")).statusCode).toBe(409); // sin 8 piedras no hay «¡Ahú!»
  });
  it("con los ocho hechos reales, el moai se levanta y el «¡Ahú!» se registra una sola vez en el servidor", async () => {
    const { token, uid } = await login("a@a.co");
    const [as] = await db.insert(schema.assessments).values({ userId: uid, version: 1, data: {}, hash: randomUUID() }).returning();
    const [pl] = await db.insert(schema.plans).values({ userId: uid, assessmentId: as!.id, assessmentHash: "h", status: "accepted", route: "A1", selection: {}, rulesVersion: "t" }).returning();
    const planId = pl!.id;
    await db.insert(schema.planAcceptances).values({ userId: uid, planId, idempotencyKey: "k1" });
    for (const [i, day] of ["2026-11-02", "2026-11-03", "2026-11-12"].entries())
      await db.insert(schema.workoutSessions).values({ userId: uid, planId, letter: i % 2 ? "B" : "A", status: "completed", snapshot: {}, startedAt: new Date(`${day}T17:00:00Z`) });
    await db.insert(schema.beliefMap).values([{ userId: uid, cardId: "dec_entreno", decisionOption: "x", decidedAt: new Date() }, { userId: uid, cardId: "myth_arroz", resolvedAt: new Date() }]);
    await db.insert(schema.events).values({ userId: uid, name: "life_event", props: { type: "tarde" }, dedupeKey: "life_event:tarde:2026-11-12" });
    expect((await call(token, "GET", "/base")).json().stones.find((s: { id: string }) => s.id === "dia_dificil").at).toBeNull(); // el solo toque de «Hoy no puedo así» no es una conducta
    // la versión corta de OTRO día no vale: hace falta «Hoy no puedo así» ese mismo día (o volver al día siguiente)
    await db.insert(schema.behaviorEvents).values({ userId: uid, kind: "short_or_home", day: "2026-11-10", weekday: 1, daypart: "tarde", dedupeKey: "short_or_home::2026-11-10" });
    expect((await call(token, "GET", "/base")).json().stones.find((s: { id: string }) => s.id === "dia_dificil").at).toBeNull();
    await db.insert(schema.behaviorEvents).values({ userId: uid, kind: "short_or_home", day: "2026-11-12", weekday: 3, daypart: "tarde", dedupeKey: "short_or_home::2026-11-12" });
    await db.insert(schema.weeklyReviews).values({ userId: uid, weekStart: "2026-11-09", periodStart: "2026-11-09", periodEnd: "2026-11-15", short: false, snapshot: {}, answers: {}, idempotencyKey: "r1" });
    const b = (await call(token, "GET", "/base")).json();
    expect(b.stones.map((s: { id: string; at: string | null }) => [s.id, !!s.at])).toEqual([["semana", true], ["entreno", true], ["tres", true], ["regreso", true], ["decision", true], ["mito", true], ["dia_dificil", true], ["revision", true]]);
    expect(b).toMatchObject({ earned: 8, complete: true, celebrated: false });
    expect((await call(token, "POST", "/base/celebrated")).json()).toMatchObject({ first: true });
    expect((await call(token, "POST", "/base/celebrated")).json()).toMatchObject({ first: false });
    expect((await call(token, "GET", "/base")).json().celebrated).toBe(true);
    expect(await db.select().from(schema.events).then((r) => r.filter((e) => e.name === "base_celebrated"))).toHaveLength(1);
  });
});
