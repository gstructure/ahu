import { describe, expect, it } from "vitest";
import { COACH_SENDS } from "@ahu/content";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema } from "../src/db.ts";
import { buildContext } from "../src/coach.ts";

/** Fija el texto de «Privacidad y datos» contra lo que de verdad se arma para el coach. */
describe("privacidad: lo que se le dice a la persona es lo que se envía al coach", () => {
  it("cada campo del contexto del coach está descrito en exactamente un grupo, y no se describe nada que no se envíe", async () => {
    const db = await createTestDb();
    const sent: Record<string, string> = {};
    const app = buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, llm: null, allowDemo: true, adminKey: "clave-del-responsable", now: () => new Date("2026-12-02T15:00:00Z"), log: () => undefined });
    await db.insert(schema.invitations).values({ email: "a@a.co" });
    await app.inject({ method: "POST", url: "/auth/request-link", payload: { email: "a@a.co" } });
    const uid = (await db.select().from(schema.users))[0]!.id;
    const { prompt } = await buildContext(db, uid, new Date("2026-12-02T15:00:00Z"), true, "hola");
    const real = Object.keys(prompt).sort();
    const described = COACH_SENDS.flatMap((g) => [...g.keys]);
    expect(new Set(described).size).toBe(described.length);
    expect([...described].sort()).toEqual(real);
  });
});
