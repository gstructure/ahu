import type { FastifyInstance } from "fastify";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { KNOWLEDGE_CARDS, cardById, momentText } from "@ahu/content";
import { cardVisible, comebackDue, dailyMoment, dayName, localDay, mondayAfterQuietWeekend, optionsFor, recommend, returnToday, selectCoachMoment, startStage, type KnowledgeProfile } from "@ahu/engine";
import { AssessmentSchema, type Assessment, type KnowledgeCard } from "@ahu/shared";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";
import { track } from "./telemetry.ts";
import { sha, stable } from "./util.ts";
import { weekOfBase } from "./sessions.ts";
import { recordDays } from "./records.ts";
import { todayState } from "./today.ts";

const { assessments, beliefMap, userPrefs, plans, plateSelections, setLogs, workoutSessions } = schema;
const TRIAL_DAYS = 14;

/** Perfil con el que el motor decide qué fichas y opciones corresponden. Sin modelo. */
export async function knowledgeProfile(db: Db, uid: string, energyEligible = false): Promise<{ profile: KnowledgeProfile; data: Partial<Assessment> }> {
  const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const data = (a?.data ?? {}) as Partial<Assessment>;
  const d10 = (await getProtection(db, uid)).mode !== "standard";
  return {
    data,
    profile: {
      days: (data.daysPerWeek as 2 | 3 | 4 | undefined) ?? null, stage: startStage(data.experienceLevel), d10,
      cleared: data.concerningSymptoms === "no" && data.knownConditionOrProfessionalRestriction === "no",
      energyEligible, triedBefore: data.triedMethods ?? [],
    },
  };
}

/** Guarda una nueva versión de la evaluación con un parche (las decisiones cambian la app al instante). */
export async function patchAssessment(db: Db, uid: string, patch: Partial<Assessment>): Promise<void> {
  const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  if (!a) return;
  const merged = AssessmentSchema.parse({ ...(a.data as object), ...patch });
  await db.insert(assessments).values({ userId: uid, version: a.version + 1, data: merged, hash: sha(stable(merged)) });
}

/** Efecto real de cada decisión (lo que la pantalla promete, el motor lo hace). */
export async function applyDecision(db: Db, uid: string, cardId: string, option: string, now: Date): Promise<void> {
  switch (cardId) {
    case "dec_comida":
      await patchAssessment(db, uid, { foodMode: option as NonNullable<Assessment["foodMode"]> });
      // «Sin números» oculta las cifras en todo el Constructor; las otras tres las muestran.
      await db.insert(userPrefs).values({ userId: uid, numbersVisible: option !== "mano", updatedAt: now }).onConflictDoUpdate({ target: userPrefs.userId, set: { numbersVisible: option !== "mano", updatedAt: now } });
      return;
    case "dec_estilo": return patchAssessment(db, uid, { foodStyle: option as NonNullable<Assessment["foodStyle"]> });
    case "dec_entrenar": return patchAssessment(db, uid, { trainingStyle: option as NonNullable<Assessment["trainingStyle"]> });
    case "dec_cardio": return patchAssessment(db, uid, { cardio: option as NonNullable<Assessment["cardio"]> });
    case "dec_reforzar": return patchAssessment(db, uid, { reinforce: option as NonNullable<Assessment["reinforce"]> });
  }
}

const present = (c: KnowledgeCard, profile: KnowledgeProfile, row: typeof beliefMap.$inferSelect | undefined) => {
  const opts = c.kind === "decision" ? optionsFor(c, profile).map((v) => ({ id: v.option.id, label: v.option.label, effort: v.option.effort, precision: v.option.precision, risks: v.option.risks, forWhom: v.option.forWhom, appEffect: v.option.appEffect, builderSupport: v.option.builderSupport ?? null, eligible: v.eligible, unavailable: v.unavailable })) : undefined;
  // Las fichas «para entender» comparan opciones prácticas solo para leer: no se eligen ni cambian el plan.
  const plain = c.kind === "explainer" && c.options ? c.options.map((o) => ({ id: o.id, label: o.label, effort: o.effort, precision: o.precision, risks: o.risks, forWhom: o.forWhom, appEffect: o.appEffect, builderSupport: null, eligible: true, unavailable: "" })) : undefined;
  return {
    id: c.id, kind: c.kind, topic: c.topic, title: c.title, question: c.question, identifyOptions: c.identifyOptions, verdict: c.verdict, short: c.short,
    layers: c.layers, ecuadorExample: c.ecuadorExample, evidenceLevel: c.evidenceLevel, reviewPending: c.review.status !== "approved",
    ...(opts ? { options: opts, recommended: recommend(c, profile) } : plain ? { options: plain } : {}),
    state: row ? { seenAt: row.seenAt, initialAnswer: row.initialAnswer, resolvedAt: row.resolvedAt, decision: row.decisionOption, decidedAt: row.decidedAt, trialOption: row.trialOption, trialUntil: row.trialUntil } : { seenAt: null, initialAnswer: null, resolvedAt: null, decision: null, decidedAt: null, trialOption: null, trialUntil: null },
  };
};

export function registerKnowledgeRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date; energyEligible?: (db: Db, uid: string, now: Date) => Promise<boolean> }) {
  const { db, now } = deps;
  const energy = async (uid: string) => (deps.energyEligible ? deps.energyEligible(db, uid, now()) : false);
  const rowOf = async (uid: string, id: string) => (await db.select().from(beliefMap).where(and(eq(beliefMap.userId, uid), eq(beliefMap.cardId, id))).limit(1))[0];
  const upsert = async (uid: string, id: string, set: Partial<typeof beliefMap.$inferInsert>) =>
    db.insert(beliefMap).values({ userId: uid, cardId: id, ...set }).onConflictDoUpdate({ target: [beliefMap.userId, beliefMap.cardId], set });

  app.get("/knowledge", async (req) => {
    const uid = req.userId!; const { profile } = await knowledgeProfile(db, uid, await energy(uid));
    const rows = await db.select().from(beliefMap).where(eq(beliefMap.userId, uid));
    const by = new Map(rows.map((r) => [r.cardId, r]));
    return { d10: profile.d10, cards: KNOWLEDGE_CARDS.filter((c) => cardVisible(c, profile)).map((c) => present(c, profile, by.get(c.id))) };
  });

  const visibleCard = async (uid: string, id: string) => {
    const c = cardById(id); if (!c) return null;
    const { profile } = await knowledgeProfile(db, uid, await energy(uid));
    return cardVisible(c, profile) ? { c, profile } : null;
  };


  /** Calcula el momento de aprendizaje de hoy (determinista) con todo lo que lo alimenta. */
  async function learning(uid: string) {
    const t = now(); const today = localDay(t); const yday = localDay(new Date(t.getTime() - 86_400_000));
    const { profile } = await knowledgeProfile(db, uid, await energy(uid));
    const rows = await db.select().from(beliefMap).where(eq(beliefMap.userId, uid));
    const day = (d: Date | null) => (d ? localDay(d) : null);
    const state = Object.fromEntries(rows.map((r) => [r.cardId, { initialAnswer: r.initialAnswer, seenAt: r.seenAt?.toISOString() ?? null, resolvedDay: day(r.resolvedAt), decidedDay: day(r.decidedAt), decision: r.decisionOption, skippedDay: r.skippedOn }]));
    const plates = (await db.select({ at: plateSelections.createdAt, dish: plateSelections.dishId, sel: plateSelections.selection }).from(plateSelections).where(eq(plateSelections.userId, uid))).filter((p) => localDay(p.at) === yday);
    const ySessions = (await db.select({ id: workoutSessions.id, at: workoutSessions.startedAt }).from(workoutSessions).where(eq(workoutSessions.userId, uid))).filter((x) => localDay(x.at) === yday).map((x) => x.id);
    const sets = ySessions.length ? await db.select({ sid: setLogs.sessionId, symptom: setLogs.symptom }).from(setLogs).where(eq(setLogs.userId, uid)) : [];
    const [plan] = await db.select().from(plans).where(and(eq(plans.userId, uid), eq(plans.status, "accepted"))).limit(1);
    const m = dailyMoment({
      today, week: weekOfBase(plan?.acceptedAt ?? null, t), profile, state,
      yesterday: { dishIds: plates.map((p) => p.dish), hadJuice: plates.some((p) => (p.sel as { beverage?: { status?: string; id?: string } }).beverage?.id === "jugo"), hadSymptom: sets.some((s) => s.symptom === true && ySessions.includes(s.sid)) },
    });
    return { m, rows, profile };
  }

  /** «Un minuto con tu coach»: UN momento de aprendizaje al día, elegido por el motor (ver `dailyMoment`). */
  app.get("/knowledge/moment", async (req) => {
    const { m, rows, profile } = await learning(req.userId!);
    if (!m) return { moment: null };
    const c = cardById(m.cardId)!;
    return { moment: { reason: m.reason, card: present(c, profile, rows.find((r) => r.cardId === c.id)) } };
  });

  /**
   * Los momentos en que el coach habla primero (manual v0.2 §7): UNO al día, por prioridad (regreso, lunes, complicación, «Un minuto»),
   * con el texto del banco revisable. Bajo D10 solo salen los neutros. Sin modelo: es determinista.
   */
  app.get("/coach-moment", async (req) => {
    const uid = req.userId!; const t = now(); const today = localDay(t);
    const { m, rows, profile } = await learning(uid);
    const d10 = (await getProtection(db, uid)).mode !== "standard";
    const sess = await db.select({ at: workoutSessions.startedAt, status: workoutSessions.status }).from(workoutSessions).where(and(eq(workoutSessions.userId, uid), inArray(workoutSessions.status, ["completed", "partial", "external"])));
    const days = sess.map((x) => localDay(x.at));
    const plateDays = (await db.select({ at: plateSelections.createdAt }).from(plateSelections).where(eq(plateSelections.userId, uid))).map((p) => localDay(p.at));
    const rec = await recordDays(db, uid);
    const ret = returnToday(today, rec);
    const comebackScreen = comebackDue(today, rec); // la pantalla de regreso ya es el mensaje: no se repite aquí
    const evs = await db.select({ at: schema.events.createdAt }).from(schema.events).where(and(eq(schema.events.userId, uid), eq(schema.events.name, "life_event")));
    const sel = selectCoachMoment({ returned: ret.returned && !comebackScreen, mondayQuiet: mondayAfterQuietWeekend(today, days, plateDays), lifeEventToday: evs.some((e) => localDay(e.at) === today), learning: m, d10 });
    if (!sel) return { moment: null };
    const items = sel.id === "lunes" ? (await todayState(db, uid, t)).facts.today : null;
    const focus = items?.length ? `el día de ${dayName(items).focus}` : "tu entreno";
    const seed = `${uid}|${today}`;
    if (sel.id === "minuto") {
      const c = cardById(sel.cardId!)!;
      return { moment: { id: "minuto", reason: sel.reason, text: momentText("minuto", { seed, d10, vars: { title: c.title } }), card: present(c, profile, rows.find((r) => r.cardId === c.id)) } };
    }
    const vars = sel.id === "regreso" ? { n: ret.n } : sel.id === "lunes" ? { focus } : {};
    return { moment: { id: sel.id, text: momentText(sel.id, { seed, d10, vars }) } };
  });
  app.post("/knowledge/moment/skip", async (req, reply) => {
    const uid = req.userId!; const b = z.object({ cardId: z.string() }).strict().safeParse(req.body);
    if (!b.success || !cardById(b.data.cardId)) return reply.code(400).send({ error: "INVALID_CARD" });
    await upsert(uid, b.data.cardId, { skippedOn: localDay(now()) });
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>("/knowledge/:id/seen", async (req, reply) => {
    const uid = req.userId!; const v = await visibleCard(uid, req.params.id);
    if (!v) return reply.code(404).send({ error: "NOT_FOUND" });
    const cur = await rowOf(uid, v.c.id);
    if (!cur?.seenAt) await upsert(uid, v.c.id, { seenAt: now() });
    await track(db, uid, "card_seen", { id: v.c.id }, `card_seen:${v.c.id}`);
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>("/knowledge/:id/identify", async (req, reply) => {
    const uid = req.userId!; const v = await visibleCard(uid, req.params.id);
    if (!v) return reply.code(404).send({ error: "NOT_FOUND" });
    const b = z.object({ answer: z.string() }).strict().safeParse(req.body);
    if (!b.success || !v.c.identifyOptions.includes(b.data.answer)) return reply.code(400).send({ error: "INVALID_ANSWER" });
    const cur = await rowOf(uid, v.c.id);
    if (!cur?.initialAnswer) await upsert(uid, v.c.id, { initialAnswer: b.data.answer }); // la primera respuesta se conserva: es el punto de partida
    return { ok: true };
  });

  /** Marca la ficha como resuelta (la persona leyó la respuesta): suma una piedra a «Tu base». */
  app.post<{ Params: { id: string } }>("/knowledge/:id/resolve", async (req, reply) => {
    const uid = req.userId!; const v = await visibleCard(uid, req.params.id);
    if (!v || v.c.kind === "decision") return reply.code(404).send({ error: "NOT_FOUND" });
    const cur = await rowOf(uid, v.c.id);
    if (!cur?.resolvedAt) await upsert(uid, v.c.id, { resolvedAt: now(), seenAt: cur?.seenAt ?? now() });
    return { ok: true };
  });

  /** Creencias del onboarding («¿Qué has escuchado que es malo?»): quedan sin resolver para que el coach las retome. */
  app.post("/knowledge/beliefs", async (req, reply) => {
    const uid = req.userId!;
    const b = z.object({ heard: z.array(z.enum(["arroz", "fruta", "papa", "pan", "noche"])).max(5) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "INVALID_BELIEFS" });
    for (const h of b.data.heard) { const id = `myth_${h}`; if (!(await rowOf(uid, id))) await upsert(uid, id, { initialAnswer: cardById(id)!.identifyOptions[0]! }); }
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>("/knowledge/:id/decide", async (req, reply) => {
    const uid = req.userId!; const v = await visibleCard(uid, req.params.id);
    if (!v || v.c.kind !== "decision") return reply.code(404).send({ error: "NOT_FOUND" });
    const b = z.object({ option: z.string(), trial: z.boolean().optional() }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "INVALID_OPTION" });
    const o = optionsFor(v.c, v.profile).find((x) => x.option.id === b.data.option);
    if (!o) return reply.code(400).send({ error: "INVALID_OPTION" });
    if (!o.eligible) return reply.code(409).send({ error: "NOT_ELIGIBLE", message: o.unavailable });
    await applyDecision(db, uid, v.c.id, o.option.id, now());
    const t = now();
    if (b.data.trial) await upsert(uid, v.c.id, { trialOption: o.option.id, trialUntil: new Date(t.getTime() + TRIAL_DAYS * 86_400_000), seenAt: t });
    else await upsert(uid, v.c.id, { decisionOption: o.option.id, decidedAt: t, trialOption: null, trialUntil: null, seenAt: t });
    await track(db, uid, "decision_made", { id: v.c.id, option: o.option.id }, `decision_made:${v.c.id}:${o.option.id}:${t.getTime()}`);
    return { ok: true, option: o.option.id, effect: o.option.appEffect, trial: b.data.trial === true };
  });

  /** Fin de una prueba de dos semanas: quedarse con la opción probada o volver a la anterior. */
  app.post<{ Params: { id: string } }>("/knowledge/:id/trial", async (req, reply) => {
    const uid = req.userId!; const v = await visibleCard(uid, req.params.id);
    const row = v ? await rowOf(uid, v.c.id) : undefined;
    if (!v || !row?.trialOption) return reply.code(404).send({ error: "NOT_FOUND" });
    const b = z.object({ keep: z.boolean() }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "INVALID_BODY" });
    const final = b.data.keep ? row.trialOption : row.decisionOption;
    if (final) await applyDecision(db, uid, v.c.id, final, now());
    await upsert(uid, v.c.id, { decisionOption: final ?? row.trialOption, decidedAt: now(), trialOption: null, trialUntil: null });
    return { ok: true, option: final };
  });
}
