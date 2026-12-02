import { beforeEach, describe, expect, it } from "vitest";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

const COMPLETE = {
  ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
  experience: "recent_continuous", experienceLevel: "active_lt6m", place: "gym", sex: "male",
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space", "firm_chair", "cable_pulley", "leg_press", "pullup_bar", "dip_bars", "assisted_pullup"], daysPerWeek: 3, minutes: 45,
};
let db: Db; let sent: Record<string, string>; let app: ReturnType<typeof buildApp>;
const call = (t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
async function ready(email: string, over: object = {}) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const t = (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
  await call(t, "PUT", "/assessment", { ...COMPLETE, ...over });
  const p = (await call(t, "POST", "/plan/propose")).json();
  await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "v", accepted: true }, { "idempotency-key": `plan-${email}-0001` });
  return t;
}
beforeEach(async () => { db = await createTestDb(); sent = {}; const mailer: Mailer = { async sendLoginLink(e, t) { sent[e] = t; } }; app = buildApp({ db, mailer, allowDemo: true }); });

describe("conocimiento: biblioteca y decisiones", () => {
  it("la biblioteca trae mitos y decisiones; las fichas sensibles pendientes NO se muestran", async () => {
    const t = await ready("k1@a.co");
    const r = (await call(t, "GET", "/knowledge")).json();
    const ids = r.cards.map((c: { id: string }) => c.id);
    expect(ids).toContain("myth_arroz"); expect(ids).toContain("dec_entrenar");
    for (const hidden of ["dec_estilo", "myth_suplementos", "myth_detox"]) expect(ids).not.toContain(hidden);
    expect((await call(t, "POST", "/knowledge/myth_suplementos/seen")).statusCode).toBe(404);
  });
  it("«Elijo esta» cambia el plan en el momento: torso y pierna reordena la sesión A (piernas)", async () => {
    const t = await ready("k2@a.co");
    const before = (await call(t, "GET", "/plan")).json().selection.sessions.A.map((e: { id: string }) => e.id);
    const d = await call(t, "POST", "/knowledge/dec_entrenar/decide", { option: "upper_lower" });
    expect(d.statusCode).toBe(200); expect(d.json().effect).toMatch(/piernas/);
    const after = (await call(t, "GET", "/plan")).json().selection;
    expect(after.trainingStyle).toBe("upper_lower"); expect(after.sessions.A.map((e: { id: string }) => e.id)).not.toEqual(before);
    expect((await call(t, "GET", "/knowledge")).json().cards.find((c: { id: string }) => c.id === "dec_entrenar").state.decision).toBe("upper_lower");
  });
  it("«Sin números» oculta las cifras del Constructor al instante; «referencia por plato» las vuelve a mostrar", async () => {
    const t = await ready("k3@a.co");
    expect((await call(t, "POST", "/knowledge/dec_comida/decide", { option: "mano" })).statusCode).toBe(200);
    expect((await call(t, "GET", "/nutrition/catalog")).json().numbersVisible).toBe(false);
    expect((await call(t, "POST", "/knowledge/dec_comida/decide", { option: "plato" })).statusCode).toBe(200);
    expect((await call(t, "GET", "/nutrition/catalog")).json().numbersVisible).toBe(true);
  });
  it("contar calorías y macros NO se pueden elegir mientras no estén aprobadas (409), y el cuerpo completo es la única opción de quien tiene 2 días y recién empieza", async () => {
    const t = await ready("k4@a.co");
    const r = await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" });
    expect(r.statusCode).toBe(409); expect(r.json().message).toMatch(/revisión profesional/);
    const t2 = await ready("k5@a.co", { experienceLevel: "never", experience: "none", daysPerWeek: 2, place: "home_dumbbells", equipment: ["dumbbells", "stable_support", "floor_space", "firm_chair"] });
    expect((await call(t2, "POST", "/knowledge/dec_entrenar/decide", { option: "split" })).statusCode).toBe(409);
    expect((await call(t2, "POST", "/knowledge/dec_entrenar/decide", { option: "full_body" })).statusCode).toBe(200);
  });
  it("el mapa de creencias guarda la respuesta inicial, marca resuelto y solo emite eventos cerrados", async () => {
    const t = await ready("k6@a.co");
    expect((await call(t, "POST", "/knowledge/beliefs", { heard: ["arroz", "pan"] })).statusCode).toBe(200);
    expect((await call(t, "POST", "/knowledge/myth_arroz/identify", { answer: "lo que sea" })).statusCode).toBe(400);
    expect((await call(t, "POST", "/knowledge/myth_arroz/seen")).statusCode).toBe(200);
    expect((await call(t, "POST", "/knowledge/myth_arroz/resolve")).statusCode).toBe(200);
    const row = (await db.select().from(schema.beliefMap)).find((x) => x.cardId === "myth_arroz")!;
    expect(row.initialAnswer).toBe("Sí, lo he escuchado"); expect(row.resolvedAt).not.toBeNull();
    const evs = (await db.select().from(schema.events)).filter((e) => e.name === "card_seen");
    expect(evs).toHaveLength(1); expect(JSON.stringify(evs[0]!.props)).toBe('{"id":"myth_arroz"}');
  });
  it("«probar otra opción dos semanas»: aplica ya, y al terminar se vuelve o se queda", async () => {
    const t = await ready("k7@a.co");
    await call(t, "POST", "/knowledge/dec_cardio/decide", { option: "walk" });
    expect((await call(t, "POST", "/knowledge/dec_cardio/decide", { option: "bike", trial: true })).json().trial).toBe(true);
    expect((await call(t, "GET", "/plan")).json().selection.cardioKind).toBe("bike");
    expect((await call(t, "POST", "/knowledge/dec_cardio/trial", { keep: false })).statusCode).toBe(200);
    expect((await call(t, "GET", "/plan")).json().selection.cardioKind).toBe("walk");
  });
  it("bajo D10 desaparecen las fichas restrictivas y las opciones de conteo", async () => {
    const t = await ready("k8@a.co");
    await call(t, "POST", "/protection/check", { text: "me provoqué el vómito después de cenar" });
    const r = (await call(t, "GET", "/knowledge")).json();
    expect(r.d10).toBe(true);
    const comida = r.cards.find((c: { id: string }) => c.id === "dec_comida");
    expect(comida.options.map((o: { id: string }) => o.id)).toEqual(["mano", "plato"]);
  });
});
