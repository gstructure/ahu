import { beforeEach, describe, expect, it } from "vitest";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";
import { eq } from "drizzle-orm";

const COMPLETE = {
  ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no",
  knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
  experience: "none", place: "home_dumbbells",
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"],
  daysPerWeek: 3, minutes: 30,
};
const DAY = 86_400_000;
let db: Db; let sent: Record<string, string>; let clock: Date; let app: ReturnType<typeof buildApp>;

const call = (t: string, method: "GET" | "POST" | "PUT", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
const advance = (days: number) => { clock = new Date(clock.getTime() + days * DAY); };

async function login(email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  return (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
}
async function withAcceptedPlan(email = "a@a.co") {
  const t = await login(email);
  await call(t, "PUT", "/assessment", COMPLETE);
  const p = (await call(t, "POST", "/plan/propose")).json();
  await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": `plan-${email}-0001` });
  return t;
}
/** Sesión parcial que solo registra AHU-E09 (si está en la sesión). */
async function runSession(t: string, sets: object[]) {
  const s = (await call(t, "POST", "/sessions")).json();
  for (const body of sets) {
    const r = await call(t, "PUT", `/sessions/${s.id}/sets`, body);
    expect(r.statusCode).toBe(200);
  }
  const c = await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 1500, exercisesCompleted: 1 });
  expect(c.statusCode).toBe(200);
  return s;
}
const goodA0 = { exerciseId: "AHU-E09", setIndex: 0, reps: 12, effortMargin: true, controlOk: true };

beforeEach(async () => {
  db = await createTestDb(); sent = {}; clock = new Date("2026-12-01T12:00:00Z");
  const mailer: Mailer = { async sendLoginLink(e, t) { sent[e] = t; } };
  app = buildApp({ db, mailer, allowDemo: true, now: () => clock });
});

describe("inicio de sesión de entrenamiento", () => {
  it("sin plan aceptado no hay sesión", async () => {
    const t = await login("a@a.co");
    expect((await call(t, "POST", "/sessions")).statusCode).toBe(409);
  });
  it("INT04: iniciar dos veces no duplica; recupera la sesión en curso", async () => {
    const t = await withAcceptedPlan();
    const s1 = (await call(t, "POST", "/sessions")).json();
    const s2 = (await call(t, "POST", "/sessions")).json();
    expect(s2.id).toBe(s1.id); expect(s2.replayed).toBe(true);
    expect((await call(t, "GET", "/sessions/current")).json().id).toBe(s1.id);
  });
  it("A/B alternan según sesiones realmente realizadas; saltar no crea deuda", async () => {
    const t = await withAcceptedPlan();
    const s1 = await runSession(t, [goodA0]); expect(s1.letter).toBe("A");
    const s2 = (await call(t, "POST", "/sessions")).json(); expect(s2.letter).toBe("B");
    // cierre sin hacer nada => no realizada; la siguiente sigue siendo B
    await call(t, "POST", `/sessions/${s2.id}/close`, { durationSeconds: 5, exercisesCompleted: 0 });
    expect((await call(t, "POST", "/sessions")).json().letter).toBe("B");
  });
});

describe("registro y cierre", () => {
  it("carga sin unidad se rechaza (10 kg por mancuerna ≠ 10 kg totales)", async () => {
    const t = await withAcceptedPlan(); const s = (await call(t, "POST", "/sessions")).json();
    expect((await call(t, "PUT", `/sessions/${s.id}/sets`, { exerciseId: "AHU-E09", setIndex: 0, load: 10 })).statusCode).toBe(400);
  });
  it("ejercicio fuera de la sesión se rechaza", async () => {
    const t = await withAcceptedPlan(); const s = (await call(t, "POST", "/sessions")).json();
    expect((await call(t, "PUT", `/sessions/${s.id}/sets`, { exerciseId: "AHU-E11", setIndex: 0 })).statusCode).toBe(400);
  });
  it("síntoma: detener y marcar molestia; el cierre pide revisión", async () => {
    const t = await withAcceptedPlan(); const s = (await call(t, "POST", "/sessions")).json();
    const r = await call(t, "PUT", `/sessions/${s.id}/sets`, { exerciseId: "AHU-E09", setIndex: 0, symptom: true });
    expect(r.json()).toMatchObject({ stop: true, code: "SYMPTOM_STOP" });
    const c = await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 60, exercisesCompleted: 1 });
    expect(c.json()).toMatchObject({ discomfort: true, followUp: "REVIEW_DISCOMFORT" });
  });
  it("el servidor deriva el estado: completa / parcial / no realizada", async () => {
    const t = await withAcceptedPlan();
    const s = (await call(t, "POST", "/sessions")).json();
    const total = s.snapshot.exercises.length;
    expect((await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 100, exercisesCompleted: total + 1 })).statusCode).toBe(400);
    const c = await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 1800, exercisesCompleted: total });
    expect(c.json().status).toBe("completed");
    expect((await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 1, exercisesCompleted: 0 })).json().replayed).toBe(true); // reintento seguro
  });
  it("sesión cerrada no admite más series; actividad externa es un estado distinto", async () => {
    const t = await withAcceptedPlan(); const s = await runSession(t, [goodA0]);
    expect((await call(t, "PUT", `/sessions/${s.id}/sets`, goodA0)).statusCode).toBe(409);
    expect((await call(t, "POST", "/sessions/external", {})).json().status).toBe("external");
  });
  it("INT10: otro usuario no puede registrar ni cerrar la sesión de A", async () => {
    const a = await withAcceptedPlan("a@a.co"); const b = await login("b@b.co");
    const s = (await call(a, "POST", "/sessions")).json();
    expect((await call(b, "PUT", `/sessions/${s.id}/sets`, goodA0)).statusCode).toBe(404);
    expect((await call(b, "POST", `/sessions/${s.id}/close`, { durationSeconds: 1, exercisesCompleted: 0 })).statusCode).toBe(404);
    expect((await call(b, "GET", "/sessions")).json()).toEqual([]);
  });
});

describe("sesión de 15 minutos", () => {
  it("la versión mínima trae 2 ejercicios con una serie cada uno", async () => {
    const t = await withAcceptedPlan();
    const r = await call(t, "POST", "/sessions", { minimal: true });
    expect(r.statusCode).toBe(201);
    const ex = r.json().snapshot.exercises as { dose: { sets: number } }[];
    expect(ex).toHaveLength(2); expect(ex.every((e) => e.dose.sets === 1)).toBe(true);
  });
});

describe("progresión con registros reales", () => {
  async function fourExposures(t: string, over: object = {}) {
    // E09 (talones) aparece en A y B; cuatro sesiones espaciadas ≥ 15 días en total.
    for (let i = 0; i < 4; i++) { await runSession(t, [{ ...goodA0, ...over }]); advance(5); }
  }
  const prog = async (t: string) => ((await call(t, "GET", "/progression")).json() as any[]).find((p) => p.exerciseId === "AHU-E09");

  it("v2: tras un síntoma, una sesión limpia NO levanta la suspensión; solo la confirmación de la persona", async () => {
    const t = await withAcceptedPlan();
    await runSession(t, [{ ...goodA0, symptom: true }]); advance(3);
    expect((await prog(t)).symptomHold).toBe(true);
    await runSession(t, [goodA0]); advance(3); await runSession(t, [goodA0]); advance(3);
    const p1 = await prog(t); expect(p1.symptomHold).toBe(true); expect(p1.load.code).toBe("SYMPTOMS_SUSPEND");
    const c = (await call(t, "POST", "/progression/AHU-E09/clear-symptom")).json(); expect(c).toEqual({ ok: true, alreadyClear: false });
    expect((await prog(t)).symptomHold).toBe(false); expect((await prog(t)).load.code).not.toBe("SYMPTOMS_SUSPEND");
    expect((await call(t, "POST", "/progression/AHU-E09/clear-symptom")).json().alreadyClear).toBe(true); // idempotente
    advance(1); await runSession(t, [{ ...goodA0, symptom: true }]); advance(3);
    expect((await prog(t)).symptomHold).toBe(true); // un síntoma NUEVO vuelve a suspender
  });

  it("INT02: el paso del tiempo sin datos suficientes no cambia la etapa", async () => {
    const t = await withAcceptedPlan();
    await fourExposures(t, { effortMargin: null });
    expect((await prog(t)).stageGate.code).toBe("INSUFFICIENT_DATA");
    expect((await call(t, "POST", "/progression/AHU-E09/accept", { kind: "stage", wantsMoreDemand: true }, { "idempotency-key": "stage-key-001" })).statusCode).toBe(409);
  });

  it("A0→A1 se propone, requiere aceptación, es idempotente y no altera sesiones ya iniciadas", async () => {
    const t = await withAcceptedPlan();
    await fourExposures(t);
    expect((await prog(t)).stageGate.code).toBe("PROPOSE_A1");
    expect((await prog(t)).stage).toBe("A0"); // propuesta ≠ cambio
    const open = (await call(t, "POST", "/sessions")).json(); // snapshot A0 ya congelado
    const h = { "idempotency-key": "stage-key-002" };
    const a1 = await call(t, "POST", "/progression/AHU-E09/accept", { kind: "stage", wantsMoreDemand: true }, h);
    const a2 = await call(t, "POST", "/progression/AHU-E09/accept", { kind: "stage", wantsMoreDemand: true }, h);
    expect(a1.json().replayed).toBe(false); expect(a2.json().replayed).toBe(true);
    expect(await db.select().from(schema.acceptedChanges)).toHaveLength(1);
    expect((await prog(t)).stage).toBe("A1");
    const still = (await call(t, "GET", "/sessions/current")).json();
    expect(still.snapshot.exercises.find((e: any) => e.id === "AHU-E09").stage).toBe("A0"); // snapshot inmutable
    await call(t, "POST", `/sessions/${open.id}/close`, { durationSeconds: 10, exercisesCompleted: 0 });
    const next = (await call(t, "POST", "/sessions")).json();
    expect(next.snapshot.exercises.find((e: any) => e.id === "AHU-E09")).toMatchObject({ stage: "A1", dose: { sets: 2, repMin: 12, repMax: 15 } });
  });

  it("P-CARGA: dos exposiciones al tope proponen +5 %; salto distinto o inexistente no se acepta", async () => {
    const t = await withAcceptedPlan();
    await fourExposures(t);
    await call(t, "POST", "/progression/AHU-E09/accept", { kind: "stage", wantsMoreDemand: true }, { "idempotency-key": "stage-key-003" });
    await call(t, "PUT", "/loads/AHU-E09", { loads: [8, 10, 10.5, 12] });
    const top = (i: number) => ({ exerciseId: "AHU-E09", setIndex: i, reps: 15, load: 10, unit: "per_dumbbell", equipmentId: "mancuernas", effortMargin: true, controlOk: true });
    await runSession(t, [top(0), top(1)]); advance(2);
    expect((await prog(t)).load.action).toBe("hold"); // una sola exposición no basta
    await runSession(t, [top(0), top(1)]);
    const p = await prog(t);
    expect(p.load).toMatchObject({ code: "PROPOSE_INCREASE", from: 10, to: 10.5 });
    expect((await call(t, "POST", "/progression/AHU-E09/accept", { kind: "load", to: 12 }, { "idempotency-key": "load-key-0001" })).statusCode).toBe(409);
    const ok = await call(t, "POST", "/progression/AHU-E09/accept", { kind: "load", to: 10.5 }, { "idempotency-key": "load-key-0002" });
    expect(ok.statusCode).toBe(200); expect(ok.json().payload).toMatchObject({ to: 10.5, unit: "per_dumbbell" });
    const next = (await call(t, "POST", "/sessions")).json();
    expect(next.snapshot.exercises.find((e: any) => e.id === "AHU-E09").targetLoad).toEqual({ load: 10.5, unit: "per_dumbbell" });
  });

  it("INT15: sin carga/repeticiones registradas no se inventa progresión de carga", async () => {
    const t = await withAcceptedPlan();
    await fourExposures(t);
    expect((await prog(t)).load.action).toBe("hold");
  });
});

describe("v3: rotación semanal y movimientos confirmados", () => {
  const GYM = { ...COMPLETE, place: "gym", experienceLevel: "active_lt6m", minutes: 60,
    equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space", "firm_chair", "cable_pulley", "leg_press", "pullup_bar", "dip_bars", "assisted_pullup"] };
  async function gymPlan(email: string) {
    const t = await login(email);
    await call(t, "PUT", "/assessment", GYM);
    const p = (await call(t, "POST", "/plan/propose")).json();
    await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": `plan-${email}-0001` });
    return t;
  }
  const ids = (p: { selection: { sessions: Record<"A" | "B", { id: string }[]> } }) => [...p.selection.sessions.A, ...p.selection.sessions.B].map((e) => e.id);
  it("cada semana de Base cambia un complemento por otro equivalente; el núcleo no cambia", async () => {
    const t = await gymPlan("rot@a.co");
    const w0 = (await call(t, "GET", "/plan")).json(); advance(7);
    const w1 = (await call(t, "GET", "/plan")).json(); advance(7);
    const w0b = (await call(t, "GET", "/plan")).json();
    expect(ids(w1)).not.toEqual(ids(w0));
    expect(w1.selection.sessions.A.slice(0, 3).map((e: { id: string }) => e.id)).toEqual(w0.selection.sessions.A.slice(0, 3).map((e: { id: string }) => e.id));
    expect(w0b.selection.week).toBe(2);
  });
  it("«ya hago dominadas sin asistencia» se aplica desde la siguiente sesión y no acepta ids arbitrarios", async () => {
    const t = await gymPlan("dom@a.co");
    const first = (await call(t, "POST", "/sessions")).json();
    expect(first.snapshot.exercises.some((e: { id: string }) => e.id === "AHU-E14")).toBe(false);
    expect((await call(t, "POST", "/movements/confirm", { id: "AHU-E01" })).statusCode).toBe(400);
    expect((await call(t, "POST", "/movements/confirm", { id: "AHU-E14" })).statusCode).toBe(200);
    await call(t, "POST", `/sessions/${first.id}/close`, { durationSeconds: 60, exercisesCompleted: 0 });
    const plan = (await call(t, "GET", "/plan")).json();
    expect(ids(plan)).toContain("AHU-E14");
  });
});

describe("v6 · Sesión que aguanta la vida real", () => {
  it("«Cambiar ejercicio»: ofrece ≤ 2 equivalentes, cambia solo hoy, guarda el motivo y no admite un ejercicio que el motor no ofrece", async () => {
    const t = await withAcceptedPlan(); const s = (await call(t, "POST", "/sessions")).json();
    const from = s.snapshot.exercises[1].id as string;
    const { options } = (await call(t, "GET", `/sessions/${s.id}/swaps?exerciseId=${from}`)).json() as { options: { id: string; name: string }[] };
    expect(options.length).toBeLessThanOrEqual(2);
    // Un ejercicio ajeno a las opciones se rechaza aunque exista en el catálogo.
    expect((await call(t, "POST", `/sessions/${s.id}/swap`, { exerciseId: from, toId: "AHU-E14", reason: "busy" })).statusCode).toBe(409);
    expect((await call(t, "POST", `/sessions/${s.id}/swap`, { exerciseId: from, toId: "AHU-E04", reason: "inventado" })).statusCode).toBe(400);
    if (options.length === 0) return; // el equipo de esta persona no tiene equivalente: la pantalla lo dice, no inventa
    const r = await call(t, "POST", `/sessions/${s.id}/swap`, { exerciseId: from, toId: options[0]!.id, reason: "no_equipment" });
    expect(r.statusCode).toBe(200);
    const snap = r.json().snapshot as { exercises: { id: string }[]; swaps: { from: string; to: string; reason: string }[] };
    expect(snap.exercises[1]!.id).toBe(options[0]!.id); expect(snap.swaps).toEqual([{ from, to: options[0]!.id, reason: "no_equipment" }]);
    // el plan no cambia
    const plan = (await call(t, "GET", "/plan")).json();
    expect([...plan.selection.sessions.A, ...plan.selection.sessions.B].map((e: { id: string }) => e.id)).toContain(from);
  });
  it("no se cambia un ejercicio ya empezado", async () => {
    const t = await withAcceptedPlan(); const s = (await call(t, "POST", "/sessions")).json();
    const from = s.snapshot.exercises[0].id as string;
    await call(t, "PUT", `/sessions/${s.id}/sets`, { exerciseId: from, setIndex: 0 });
    expect((await call(t, "POST", `/sessions/${s.id}/swap`, { exerciseId: from, toId: "AHU-E04", reason: "busy" })).statusCode).toBe(409);
  });
  it("v8.1 · una molestia de hombro cambia los fondos (E15) por el press cerrado (E23) y no deja a la persona sin ejercicio", async () => {
    const t = await withAcceptedPlan(); const s = (await call(t, "POST", "/sessions")).json();
    const base = s.snapshot.exercises[0] as { id: string };
    const snap = { ...s.snapshot, exercises: [base, { ...base, id: "AHU-E15", name: "Fondos en paralelas" }] };
    await db.update(schema.workoutSessions).set({ snapshot: snap }).where(eq(schema.workoutSessions.id, s.id));
    const r = (await call(t, "POST", `/sessions/${s.id}/pain`, { exerciseId: base.id, zone: "shoulder", kind: "punzante" })).json();
    expect(r).toMatchObject({ ok: true, grave: false, offered: "AHU-E23" });
    const cur = (await call(t, "GET", "/sessions/current")).json();
    expect(cur.snapshot.exercises.map((e: { id: string }) => e.id)).toEqual(["AHU-E23"]);
    expect(cur.snapshot.swaps.at(-1)).toMatchObject({ from: "AHU-E15", to: "AHU-E23" });
  });
  it("«Algo me duele»: lo no grave saca el ejercicio de hoy y deja la molestia abierta; lo fuerte abre la emergencia", async () => {
    const t = await withAcceptedPlan(); const s = (await call(t, "POST", "/sessions")).json();
    const total = s.snapshot.exercises.length; const ex = s.snapshot.exercises[0].id as string;
    expect((await call(t, "POST", `/sessions/${s.id}/pain`, { exerciseId: ex, zone: "mente", kind: "cansancio" })).statusCode).toBe(400);
    const soft = (await call(t, "POST", `/sessions/${s.id}/pain`, { exerciseId: ex, zone: "knee", kind: "punzante" })).json();
    expect(soft).toMatchObject({ ok: true, grave: false, removed: true, exercises: total - 1 });
    const cur = (await call(t, "GET", "/sessions/current")).json();
    expect(cur.snapshot.exercises.map((e: { id: string }) => e.id)).not.toContain(ex);
    expect(cur.snapshot.removed).toEqual([{ id: ex, zone: "knee", kind: "punzante" }]);
    expect(cur.discomfort).toBe(true);
    const ex2 = cur.snapshot.exercises[0].id as string;
    const hard = (await call(t, "POST", `/sessions/${s.id}/pain`, { exerciseId: ex2, zone: "low_back", kind: "fuerte" })).json();
    expect(hard).toMatchObject({ grave: true, removed: false });
    const c = (await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 120, exercisesCompleted: 0 })).json();
    expect(c.followUp).toBe("REVIEW_DISCOMFORT");
  });
  it("una serie saltada no cuenta para la progresión y el cierre la menciona sin elogiar", async () => {
    const t = await withAcceptedPlan(); const s = (await call(t, "POST", "/sessions")).json();
    const id = s.snapshot.exercises[0].id as string;
    expect((await call(t, "PUT", `/sessions/${s.id}/sets`, { exerciseId: id, setIndex: 0, skipped: true })).statusCode).toBe(200);
    const c = (await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 600, exercisesCompleted: 1, difficulty: "adequate" })).json();
    expect(c.summary).toMatch(/Hiciste 1 de \d+ ejercicios? en 10 min\./); expect(c.summary).toMatch(/Saltaste 1 serie\./); expect(c.summary).toMatch(/Es tu primer entreno/);
    expect(c.summary).not.toMatch(/bien|excelente|genial|felicit|orgull|¡/i);
  });
  it("«Entreno en casa» arma la sesión con la variante en casa y conserva días e historial", async () => {
    const t = await withAcceptedPlan();
    expect((await call(t, "GET", "/training/home")).json()).toEqual({ home: false });
    expect((await call(t, "PUT", "/training/home", { home: true })).json()).toEqual({ home: true });
    const s = (await call(t, "POST", "/sessions")).json();
    expect(s.snapshot.home).toBe(true);
    await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 1, exercisesCompleted: 0 });
    await call(t, "PUT", "/training/home", { home: false });
    const s2 = (await call(t, "POST", "/sessions")).json();
    expect(s2.snapshot.home).toBe(false);
    expect((await call(t, "PUT", "/training/home", { home: "sí" })).statusCode).toBe(400);
  });
  it("«Mi semana» mueve los días de entreno con la misma validación y deja el historial", async () => {
    const t = await withAcceptedPlan();
    const need = ((await call(t, "GET", "/plan")).json().selection.calendarPattern as unknown[]).length;
    const ok = [1, 3, 5].slice(0, need);
    expect((await call(t, "PUT", "/training/days", { days: ok })).json()).toEqual({ days: ok });
    expect((await call(t, "GET", "/plan")).json().trainingDays).toEqual(ok);
    expect((await call(t, "PUT", "/training/days", { days: [1, 1, 3].slice(0, need) })).statusCode).toBe(400);
    expect((await call(t, "PUT", "/training/days", { days: [0, 1, 2, 3, 4] })).statusCode).toBe(400);
    expect((await call(t, "PUT", "/training/days", { days: [9] })).statusCode).toBe(400);
  });
});

describe("v6 · fichas de ejercicio: solo las aprobadas en /admin", () => {
  const KEY = "clave-de-prueba-0123456789";
  const adm = (method: "GET" | "POST", url: string, key = KEY) => app.inject({ method, url, headers: { "x-admin-key": key } });
  beforeEach(() => { app = buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } }, allowDemo: true, now: () => clock, adminKey: KEY }); });
  it("sin aprobar no se muestra nada; aprobar y quitar la aprobación cambia lo que ve la persona", async () => {
    const t = await withAcceptedPlan();
    const R01 = ["AHU-E14", "AHU-E16", "AHU-E17", "AHU-E18", "AHU-E21", "AHU-E22", "AHU-E24", "AHU-E25", "AHU-E26"]; // aprobadas por R-01 (v8.1)
    const shown = async () => (await call(t, "GET", "/exercise-sheets")).json().map((s: { id: string }) => s.id);
    expect(await shown()).toEqual(R01);
    const all = (await adm("GET", "/admin/exercise-sheets")).json() as { id: string; approved: boolean; poses: { start: object; end: object }; cues: string[] }[];
    expect(all).toHaveLength(27); expect(all.every((s) => s.approved === R01.includes(s.id) && s.cues.length === 3 && !!s.poses.start && !!s.poses.end)).toBe(true);
    expect((await adm("POST", "/admin/exercise-sheets/AHU-E01/approve")).json()).toEqual({ ok: true, approved: true });
    expect((await adm("POST", "/admin/exercise-sheets/AHU-E01/approve")).statusCode).toBe(200); // aprobar dos veces no rompe
    expect((await call(t, "GET", "/exercise-sheets")).json().map((s: { id: string }) => s.id)).toEqual(["AHU-E01", ...R01]);
    expect((await adm("POST", "/admin/exercise-sheets/AHU-E01/revoke")).json()).toEqual({ ok: true, approved: false });
    expect(await shown()).toEqual(R01);
  });
  it("el panel exige la clave y un ejercicio inexistente no se aprueba", async () => {
    expect((await adm("GET", "/admin/exercise-sheets", "otra-clave")).statusCode).toBe(404);
    expect((await adm("POST", "/admin/exercise-sheets/AHU-E99/approve")).statusCode).toBe(404);
    expect((await adm("POST", "/admin/exercise-sheets/AHU-E01/borrar")).statusCode).toBe(404);
  });
});
