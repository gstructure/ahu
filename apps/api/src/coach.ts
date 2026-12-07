import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, gte, inArray, isNull, lt, ne } from "drizzle-orm";
import { z } from "zod";
import {
  COACH_CONSENT, COACH_INTRO, COACH_PROMPT_VERSION, DISCLAIMER, HELP_RESOURCES, buildSystemPrompt, resourcesFor, safetyText,
  type CoachPromptContext,
} from "@ahu/content";
import { ENERGY, countReturns, pickGreeting, greetingQuestion, localDay, energyEligibility, energyPlan, RULES_VERSION, detectsBelief, classifySoreness, guardTurn, matchCards, matchDish, mentionsPregnancy, mentionsTrainingPain, repairHint, sanitizeMemoryCandidates, selectPlan, type GuardContext } from "@ahu/engine";
import { NUTRITION_DISHES, cardById } from "@ahu/content";
import { AssessmentSchema, type Assessment, type CoachAction, type CoachTurn } from "@ahu/shared";
import { schema, type Db } from "./db.ts";
import { energyInputFor } from "./energy.ts";
import type { LlmMessage, LlmProvider, RelayFailCode } from "./llm.ts";
import { plateCard, resolveFood } from "./nutrition.ts";
import { greetingMemory, todayState } from "./today.ts";
import { recordDays } from "./records.ts";
import { behaviorContext, overCommitCheck, recordBehavior } from "./behavior.ts";
import { applyModelSignal, applyRisk, getProtection } from "./protection.ts";
import { computeProgression, currentStages } from "./sessions.ts";
import { planOutcome, track } from "./telemetry.ts";
import { sha, stable } from "./util.ts";

const { userPrefs, assessments, plans, planAcceptances, workoutSessions, plateSelections, beliefMap, consents, coachMessages, memoryItems, coachProposals, coachUsage } = schema;

type ConsentKind = "coach_ai" | "coach_memory";
const RETENTION_DAYS = 30; // la conversación se conserva 30 días (texto de consentimiento)
const HISTORY_ROWS = 6; // 3 turnos de contexto para el modelo
const MAX_MEMORY = 40;
const LLM_TIMEOUT_MS = 20_000;
/** Mensajes al modelo por persona y día (hora de Ecuador). Configurable con AHU_COACH_DAILY_CAP; por defecto 40. */
export const coachDailyCap = (): number => { const n = Number(typeof process !== "undefined" ? process.env?.AHU_COACH_DAILY_CAP : undefined); return Number.isInteger(n) && n > 0 ? n : 40; };
const startOfLocalDay = (d: Date): Date => new Date(Date.parse(`${new Date(d.getTime() - 5 * 3600_000).toISOString().slice(0, 10)}T00:00:00Z`) + 5 * 3600_000);

interface CoachDeps { db: Db; now: () => Date; llm: LlmProvider | null; allowDemo: boolean; anyDay?: boolean | (() => boolean); log: (e: string, d?: Record<string, string | number>) => void }

export async function hasConsent(db: Db, uid: string, kind: ConsentKind): Promise<boolean> {
  const [c] = await db.select().from(consents).where(and(eq(consents.userId, uid), eq(consents.kind, kind))).orderBy(desc(consents.acceptedAt)).limit(1);
  return !!c && c.withdrawnAt === null;
}

/** Texto de resumen de una propuesta, generado por el SERVIDOR (no por el modelo). */
export function summarize(action: CoachAction): string {
  if (action.type === "save_agreement") return `Guardar este acuerdo: «${action.text}».`;
  const parts: string[] = [];
  if (action.daysPerWeek) parts.push(`${action.daysPerWeek} sesiones por semana`);
  if (action.minutes) parts.push(`sesiones de ${action.minutes} minutos`);
  return `Cambiar tu programa a ${parts.join(" y ")}. Se aplica cuando aceptes; tu plan actual queda en el historial.`;
}

/** Contexto MÍNIMO para el modelo: sin respuestas de salud (síntomas, condiciones, lesiones, embarazo). */
export async function buildContext(db: Db, uid: string, now: Date, memoryOn: boolean, text = "", anyDay = false): Promise<{ prompt: CoachPromptContext; guard: GuardContext }> {
  const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const data = (a?.data ?? {}) as Partial<Assessment>;
  const [plan] = await db.select().from(plans).where(and(eq(plans.userId, uid), eq(plans.status, "accepted"))).limit(1);
  const since = new Date(now.getTime() - 14 * 86_400_000);
  const sess = await db.select({ status: workoutSessions.status }).from(workoutSessions).where(and(eq(workoutSessions.userId, uid), gte(workoutSessions.startedAt, since)));
  const count = (s: string) => sess.filter((x) => x.status === s).length;
  const mem = memoryOn
    ? await db.select().from(memoryItems).where(and(eq(memoryItems.userId, uid), ne(memoryItems.status, "discarded"))).orderBy(desc(memoryItems.createdAt)).limit(20)
    : [];
  const sel = plan?.selection as { sessions?: Record<"A" | "B", { id: string; name?: string }[]>; startStage?: string } | undefined;
  // Hoy: la sesión que toca, la última y las molestias sin cerrar (sin respuestas de salud).
  const closed = await db.select({ letter: workoutSessions.letter, status: workoutSessions.status, at: workoutSessions.startedAt }).from(workoutSessions)
    .where(and(eq(workoutSessions.userId, uid), inArray(workoutSessions.status, ["completed", "partial"]))).orderBy(desc(workoutSessions.startedAt));
  const nextLetter: "A" | "B" = closed.length % 2 === 0 ? "A" : "B";
  const lastS = closed[0];
  const prog = plan ? await computeProgression(db, uid, now) : [];
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const platesWeek = await db.select({ id: plateSelections.id }).from(plateSelections).where(and(eq(plateSelections.userId, uid), gte(plateSelections.createdAt, weekAgo)));
  const accAt = plan?.acceptedAt ?? null;
  const sources = [...new Set([...(sel?.sessions?.A ?? []), ...(sel?.sessions?.B ?? [])].map((e) => e.id))];
  const days = data.daysPerWeek ?? null; const minutes = data.minutes ?? null;
  // Conocimiento: fichas relevantes para ESTE mensaje (el servidor decide cuáles; el modelo solo las explica). Bajo D10 no hay fichas restrictivas.
  const d10 = (await getProtection(db, uid)).mode !== "standard";
  const cards = text ? matchCards(text, { d10 }) : [];
  const bm = await db.select().from(beliefMap).where(eq(beliefMap.userId, uid));
  const heard = bm.filter((r) => r.initialAnswer && !r.resolvedAt && r.cardId.startsWith("myth_")).map((r) => cardById(r.cardId)?.title).filter((t): t is string => !!t);
  // Referencia del motor: SOLO si eligió contar, es elegible y la revisión de ENERGY está aprobada. Es la única cifra de kcal que el coach puede repetir.
  let engineReference: { kcal: number; protein_g?: number } | null = null;
  if ((data.foodMode === "calorias" || data.foodMode === "macros") && ENERGY.review.status === "approved") {
    const { input } = await energyInputFor(db, uid, now);
    const ep = energyEligibility(input).eligible ? energyPlan(input) : null;
    if (ep) engineReference = { kcal: ep.targetKcal, ...(data.foodMode === "macros" ? { protein_g: ep.macros.proteinG } : {}) };
  }
  const weekOfBase = accAt ? Math.max(1, Math.floor((now.getTime() - accAt.getTime()) / (7 * 86_400_000)) + 1) : null;
  const decisionsMade = bm.filter((r) => r.decisionOption && r.decidedAt).map((r) => cardById(r.cardId)?.title).filter((t): t is string => !!t);
  const recDays = await recordDays(db, uid);
  const ts = await todayState(db, uid, now, anyDay);
  return {
    prompt: {
      behavior: await behaviorContext(db, uid, now),
      relationshipStage: weekOfBase === null || weekOfBase <= 1 ? "week1" : weekOfBase <= 4 ? "weeks2_4" : "week5_plus",
      foodMode: data.foodMode ?? null, engineReference, decisionsMade, returns: countReturns(recDays), protectionActive: d10,
      persona: { name: data.name ?? null, gender: data.sex ?? null, level: data.experienceLevel ?? null, priorAttempts: data.priorAttempts ?? null, priorReasons: data.priorFailureReasons ?? [] },
      today: {
        letter: plan ? nextLetter : null, exercises: plan ? (sel?.sessions?.[nextLetter] ?? []).map((e) => e.name ?? e.id) : [], stage: sel?.startStage ?? null,
        weekOfBase,
        lastSession: lastS ? { letter: lastS.letter, status: lastS.status, daysAgo: Math.floor((now.getTime() - lastS.at.getTime()) / 86_400_000) } : null,
        painHold: prog.some((p) => p.symptomHold), next: ts.line ? { kind: ts.primary.kind, line: ts.line } : null, platesSavedThisWeek: platesWeek.length,
      },
      plan: { daysPerWeek: days, minutes, place: data.place ?? null, whoCooks: data.whoCooks ?? null, hasAcceptedPlan: !!plan },
      recentSessions: { windowDays: 14, completed: count("completed"), partial: count("partial"), notDone: count("not_done"), external: count("external") },
      memory: mem.map((m) => ({ id: m.id, kind: m.kind, text: m.text, status: m.status })),
      availableDays: [2, 3, 4], availableMinutes: [20, 30, 45, 60], knownSourceIds: sources, plate: null,
      knowledge: cards.map((c) => ({ id: c.id, title: c.title, kind: c.kind, verdict: c.verdict, evidence: c.evidenceLevel, short: c.short, oneMinute: c.layers.oneMinute, ecuadorExample: c.ecuadorExample, reviewPending: c.review.status !== "approved" })),
      beliefDetected: text ? detectsBelief(text) : false, heardBeliefs: heard,
    },
    guard: { currentDays: (days as 2 | 3 | 4 | null) ?? null, currentMinutes: (minutes as 20 | 30 | 45 | 60 | null) ?? null, knownSourceIds: sources, knownCardIds: cards.map((c) => c.id), engineReference },
  };
}

/** Los botones que puede mostrar el coach: texto y destino fijos del servidor. */
/** Atajos de «¿Te ayudo con…?»: lo que se envía como mensaje al tocarlos. */
const QUICK_CHIPS = { none: null, ayuda: ["Mi entreno de hoy", "Lo que comí", "Mi semana"] } as const;
const GO_BUTTONS = { none: null, hoy: { label: "Ir a Hoy", to: "/" }, comer: { label: "Ir a Comer", to: "/comer" }, semana: { label: "Mover mis días", to: "/yo/semana" } } as const;

const FILL_ORDER = [0, 2, 4, 1, 3, 5, 6]; // lunes, miércoles, viernes, martes, jueves…
/** Conserva los días elegidos al cambiar cuántos días por semana: recorta o completa de forma determinista. `null` = sin elección previa. */
export function carryTrainingDays(prev: readonly number[] | null, n: number | null): number[] | null {
  if (!prev || !prev.length || !n) return null;
  const days = [...prev].sort((a, b) => a - b).slice(0, n);
  for (const d of FILL_ORDER) if (days.length < n && !days.includes(d)) days.push(d);
  return days.sort((a, b) => a - b);
}

/** Aplica un cambio de disponibilidad: valida contra el catálogo (selectPlan) ANTES de escribir; si no hay variante publicada, no cambia nada. */
export async function applyAvailability(tx: Db, deps: Pick<CoachDeps, "allowDemo" | "now">, uid: string, proposalId: string, action: Extract<CoachAction, { type: "change_availability" }>) {
  const [prev] = await tx.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  if (!prev) return { ok: false as const, reason: "not_applicable" as const };
  const merged = { ...(prev.data as object), ...(action.daysPerWeek ? { daysPerWeek: action.daysPerWeek } : {}), ...(action.minutes ? { minutes: action.minutes } : {}) };
  if (action.daysPerWeek) await overCommitCheck(tx, uid, deps.now(), action.daysPerWeek);
  const sel = selectPlan(AssessmentSchema.parse(merged), { allowDemo: deps.allowDemo, stageByExercise: await currentStages(tx, uid) });
  if (sel.status !== "proposed") return { ok: false as const, reason: "not_applicable" as const };
  const hash = sha(stable(merged));
  const [asm] = await tx.insert(assessments).values({ userId: uid, version: prev.version + 1, data: merged, hash }).returning();
  // Los días de entreno que la persona eligió no se pierden al cambiar la disponibilidad (si cambia la cantidad, se recorta o se completa).
  const [cur] = await tx.select().from(plans).where(and(eq(plans.userId, uid), eq(plans.status, "accepted"))).orderBy(desc(plans.createdAt)).limit(1);
  const newDays = carryTrainingDays(cur?.trainingDays ?? null, (merged as { daysPerWeek?: number }).daysPerWeek ?? null);
  await tx.update(plans).set({ status: "superseded", supersededAt: deps.now() }).where(and(eq(plans.userId, uid), inArray(plans.status, ["accepted", "proposed"])));
  const [plan] = await tx.insert(plans).values({
    userId: uid, assessmentId: asm!.id, assessmentHash: hash, status: "accepted", acceptedAt: deps.now(), trainingDays: newDays,
    route: sel.screening.route, selection: sel, rulesVersion: RULES_VERSION,
  }).returning();
  await tx.insert(planAcceptances).values({ userId: uid, planId: plan!.id, idempotencyKey: `coach:${proposalId}` });
  await track(tx, uid, "plan_proposed", { outcome: planOutcome("proposed", sel.screening.route) }, `plan_proposed:${plan!.id}`);
  await track(tx, uid, "plan_accepted", {}, `plan_accepted:${plan!.id}`);
  return { ok: true as const, planId: plan!.id };
}

export function registerCoachRoutes(app: FastifyInstance, deps: CoachDeps) {
  const { db, now, llm, log } = deps;

  const anyDayNow = (): boolean => (typeof deps.anyDay === "function" ? deps.anyDay() : deps.anyDay === true);
  const needConsent = async (uid: string, kind: ConsentKind) => hasConsent(db, uid, kind);
  const consentRequired = { error: "CONSENT_REQUIRED" };

  /** «O empieza por aquí»: hasta cuatro atajos que salen del estado del día (el servidor, no el modelo). Se envían como mensaje. */
  const starters = async (uid: string) => {
    const st = await todayState(db, uid, now(), anyDayNow());
    const mem = await greetingMemory(db, uid, now(), st);
    const out: { id: string; label: string; color: string }[] = [];
    if (["train", "resume", "comeback"].includes(st.primary.kind)) out.push({ id: "time", label: "Hoy no tengo tiempo", color: "#FFB547" });
    if (mem.painExercise) out.push({ id: "sore", label: `Me sigue molestando ${mem.painExercise.toLowerCase()}`, color: "#FF8FAE" });
    else if (mem.lastSession) out.push({ id: "sore", label: "Tengo agujetas", color: "#FF8FAE" });
    if (st.input.planStatus === "accepted") out.push({ id: "week", label: "Quiero mover mis días", color: "#8FA7FF" });
    out.push({ id: "food", label: "Comí fuera de lo normal", color: "#7CC6A0" });
    return out.slice(0, 4);
  };

  /** Días anteriores con conversación (solo lectura): fecha, cuántos mensajes y cómo empezó. Se guardan 30 días. */
  app.get("/coach/days", async (req) => {
    const uid = req.userId!; const todayDay = localDay(now());
    if (!(await hasConsent(db, uid, "coach_ai"))) return { days: [] };
    const rows = await db.select().from(coachMessages).where(eq(coachMessages.userId, uid)).orderBy(asc(coachMessages.createdAt));
    const by = new Map<string, { day: string; count: number; first: string }>();
    for (const m of rows) { const d = localDay(m.createdAt); if (d === todayDay) continue; const e = by.get(d); if (e) { e.count++; if (!e.first && m.role === "user") e.first = m.text.slice(0, 80); } else by.set(d, { day: d, count: 1, first: m.role === "user" ? m.text.slice(0, 80) : "" }); }
    return { days: [...by.values()].map((e) => ({ ...e, first: e.first || "Conversación" })).sort((a, b) => b.day.localeCompare(a.day)) };
  });
  app.get<{ Params: { day: string } }>("/coach/day/:day", async (req, reply) => {
    const uid = req.userId!; const { day } = z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(req.params);
    if (!(await hasConsent(db, uid, "coach_ai"))) return reply.code(403).send({ error: "CONSENT_REQUIRED" });
    const rows = await db.select().from(coachMessages).where(eq(coachMessages.userId, uid)).orderBy(asc(coachMessages.createdAt));
    return { day, messages: rows.filter((m) => localDay(m.createdAt) === day).map((m) => ({ id: m.id, role: m.role, text: m.text })) };
  });

  app.get("/coach/state", async (req) => {
    const uid = req.userId!;
    const [ai, mem, protection] = [await hasConsent(db, uid, "coach_ai"), await hasConsent(db, uid, "coach_memory"), await getProtection(db, uid)];
    // Una conversación nueva por día de Guayaquil: la memoria sigue intacta, solo cambia el lienzo. Los días anteriores se leen en «Anteriores».
    const todayDay = localDay(now());
    const recent = ai ? await db.select().from(coachMessages).where(eq(coachMessages.userId, uid)).orderBy(desc(coachMessages.createdAt)).limit(60) : [];
    const msgs = recent.filter((m) => localDay(m.createdAt) === todayDay).slice(0, 30);
    const items = await db.select().from(memoryItems).where(eq(memoryItems.userId, uid)).orderBy(desc(memoryItems.createdAt)).limit(MAX_MEMORY);
    const open = await db.select().from(coachProposals).where(and(eq(coachProposals.userId, uid), eq(coachProposals.status, "proposed"))).orderBy(desc(coachProposals.createdAt)).limit(3);
    return {
      available: !!llm, provider: llm?.kind ?? null, intro: COACH_INTRO, disclaimer: DISCLAIMER,
      consents: { coach_ai: ai, coach_memory: mem }, consentTexts: COACH_CONSENT,
      mode: protection.mode,
      resources: protection.mode === "support_only" ? resourcesFor("support") : [],
      date: todayDay, starters: protection.mode === "standard" ? await starters(uid) : [],
      messages: msgs.reverse().map((m) => ({ id: m.id, role: m.role, text: m.text, createdAt: m.createdAt })),
      memory: items.map((m) => ({ id: m.id, kind: m.kind, text: m.text, status: m.status })),
      proposals: open.map((p) => ({ id: p.id, kind: p.kind, summary: summarize(p.payload as CoachAction), payload: p.payload })),
    };
  });

  /** Saludo del coach: varía (nunca el mismo dos veces seguidas), tiene memoria y dice el MISMO «qué sigue» que la tarjeta de Hoy. */
  app.get("/coach/greeting", async (req) => {
    const uid = req.userId!;
    const { desde } = z.object({ desde: z.enum(["hoy", "sesion"]).optional() }).parse(req.query);
    const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
    const name = ((a?.data ?? {}) as { name?: string }).name ?? null;
    const cap = (t: string) => t.replace(/^(.)/, (c) => c.toUpperCase());
    if (desde === "sesion") return { text: cap(`${name ? `${name}, ` : ""}cuéntame qué pasa: si te falta tiempo, no hay una máquina o algo te molesta, lo resolvemos.`) };
    const state = await todayState(db, uid, now(), anyDayNow());
    if (desde === "hoy") return { text: state.line ? `${state.line} ¿Cómo llegas?` : "¿Cómo llegas?" };
    const protectedNow = (await getProtection(db, uid)).mode !== "standard";
    const [pr] = await db.select().from(userPrefs).where(eq(userPrefs.userId, uid)).limit(1);
    const g = pickGreeting(`${uid}|${pr?.greetingOpens ?? 0}`, pr?.lastGreeting ?? null);
    const question = protectedNow ? null : greetingQuestion(await greetingMemory(db, uid, now(), state));
    await db.insert(userPrefs).values({ userId: uid, numbersVisible: null, lastGreeting: g.id, greetingOpens: 1 })
      .onConflictDoUpdate({ target: userPrefs.userId, set: { lastGreeting: g.id, greetingOpens: (pr?.greetingOpens ?? 0) + 1 } });
    return { text: [g.text(name), question ?? state.line].filter(Boolean).join(" ") };
  });

  app.post("/coach/consent", async (req) => {
    const b = z.object({ kind: z.enum(["coach_ai", "coach_memory"]), accepted: z.boolean() }).parse(req.body);
    const uid = req.userId!;
    if (b.accepted) {
      if (!(await hasConsent(db, uid, b.kind))) await db.insert(consents).values({ userId: uid, kind: b.kind, textVersion: COACH_CONSENT[b.kind].version });
    } else {
      await db.update(consents).set({ withdrawnAt: now() }).where(and(eq(consents.userId, uid), eq(consents.kind, b.kind), isNull(consents.withdrawnAt)));
    }
    return { kind: b.kind, accepted: await hasConsent(db, uid, b.kind) };
  });

  // ---------------- diagnóstico del coach (/admin; el guardia de /admin/* está en app.ts) ----------------
  app.get("/admin/coach-health", async () => {
    const fails = await db.select({ props: schema.events.props, at: schema.events.createdAt }).from(schema.events).where(eq(schema.events.name, "coach_relay_failed")).orderBy(desc(schema.events.createdAt));
    const day0 = startOfLocalDay(now());
    const last = fails[0];
    const [lastReal] = await db.select({ at: coachUsage.createdAt }).from(coachUsage).where(and(eq(coachUsage.outcome, "ok"), ne(coachUsage.modelId, "demo-scripted"))).orderBy(desc(coachUsage.createdAt)).limit(1);
    return {
      mode: llm?.kind === "bedrock" ? "real" : llm ? "muestra" : "apagado",
      fallbackToday: fails.filter((f) => f.at >= day0).length,
      lastRealAt: lastReal?.at ?? null,
      lastError: last ? { code: (last.props as { code?: string }).code ?? "other", at: last.at } : null,
    };
  });

  // ---------------- el turno ----------------
  app.post("/coach/message", async (req, reply) => {
    const { text } = z.object({ text: z.string().trim().min(1).max(1500) }).parse(req.body);
    const uid = req.userId!;
    if (!llm) return reply.code(503).send({ error: "COACH_NOT_CONFIGURED" });
    if (!(await needConsent(uid, "coach_ai"))) return reply.code(403).send(consentRequired);
    const demo = llm.kind === "demo";

    // 1) D10 PRIMERO y sin modelo: urgencias y contención usan texto revisado + recursos. El mensaje NO se guarda.
    const risk = await applyRisk(db, uid, text, now());
    if (risk.level !== "none") {
      return { kind: "safety", level: risk.level, mode: risk.mode, text: risk.message?.text ?? "", resources: risk.resources, disclaimer: risk.disclaimer, demo };
    }
    // 2) Dolor al entrenar: se detiene la recomendación afectada y se orienta. Tampoco se guarda ni se pasa al modelo.
    // Agujetas fuera de una sesión abierta (sin alarma) son la molestia normal de las primeras semanas: se contestan abajo, no con el protocolo.
    const sore = classifySoreness(text);
    const today0 = sore ? await todayState(db, uid, now(), anyDayNow()) : null;
    const inSession = today0?.input.openSession === true;
    const normalSoreness = sore === "normal" && !inSession;
    if (!normalSoreness && (sore === "alarm" || mentionsTrainingPain(text))) {
      return { kind: "safety", level: "training_pain", mode: risk.mode, text: safetyText("training_pain").text, resources: [HELP_RESOURCES.ecu911], disclaimer: DISCLAIMER, demo };
    }
    // 2b) Embarazo dicho en el chat: se pausan el conteo y el plan de entrenamiento y se pide confirmar en «Ajustes y datos». Sin modelo.
    if (mentionsPregnancy(text)) {
      const [cur] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
      if (cur && (cur.data as { pregnancyOrPostpartum?: string }).pregnancyOrPostpartum !== "yes") {
        const merged = { ...(cur.data as object), pregnancyOrPostpartum: "yes", foodMode: "mano" };
        await db.insert(assessments).values({ userId: uid, version: cur.version + 1, data: merged, hash: sha(stable(merged)) });
        await db.update(plans).set({ status: "held" }).where(and(eq(plans.userId, uid), inArray(plans.status, ["accepted", "proposed"])));
      }
      const answer = "Gracias por contármelo. Dejo en pausa el conteo de comida y el plan de entrenamiento: en el embarazo conviene que te acompañe tu médico o tu obstetra. Confirma o corrige este dato en Yo › Ajustes y datos.";
      const t = now();
      await db.insert(coachMessages).values([
        { userId: uid, role: "user", text, createdAt: t },
        { userId: uid, role: "coach", text: answer, route: "scenario", scenario: "E", createdAt: new Date(t.getTime() + 1) },
      ]);
      return { kind: "reply", route: "scenario", scenario: "E", intervention: "PRA", text: answer, proposal: null, memoryCandidates: [], sourceIds: [], mode: "standard", demo, plateCard: null, plateHint: null, action: GO_BUTTONS.hoy, knowledgeCard: null };
    }

    // 3) En modo de acompañamiento (D10 vigente) el modelo no interviene: respuesta fija, sin propuestas ni ajustes.
    if (risk.mode !== "standard") {
      return { kind: "paused", mode: risk.mode, text: safetyText("paused_mode").text, resources: risk.mode === "support_only" ? resourcesFor("support") : [], disclaimer: risk.mode === "support_only" ? DISCLAIMER : null, demo };
    }

    // 3a) Agujetas normales (determinista, sin modelo): qué es, qué toca hoy y dos salidas. El mensaje se guarda como cualquier turno.
    if (normalSoreness && today0) {
      const answer = `Lo que describes se llama agujetas y es normal en las primeras semanas: el músculo se está acostumbrando. ${today0.line} Si hoy prefieres algo más suave, está la versión corta, o descansas y sigues mañana; las dos cuentan.`;
      const t = now();
      await db.insert(coachMessages).values([
        { userId: uid, role: "user", text, createdAt: t },
        { userId: uid, role: "coach", text: answer, route: "scenario", scenario: "E", createdAt: new Date(t.getTime() + 1) },
      ]);
      return { kind: "reply", route: "scenario", scenario: "E", intervention: "PRA", text: answer, proposal: null, memoryCandidates: [], sourceIds: [], mode: "standard", demo, plateCard: null, plateHint: null, action: GO_BUTTONS.hoy, knowledgeCard: null };
    }

    // 3b) Límite diario de mensajes al modelo (control de costo). La seguridad (arriba) nunca se limita.
    const usedToday = (await db.select({ id: coachUsage.id }).from(coachUsage).where(and(eq(coachUsage.userId, uid), gte(coachUsage.createdAt, startOfLocalDay(now()))))).length;
    if (usedToday >= coachDailyCap()) return reply.code(429).send({ error: "COACH_DAILY_LIMIT", text: "Hoy llegamos al límite de mensajes con el coach. Mañana seguimos; tu entrenamiento y tu comida siguen disponibles." });

    // 4) Contexto mínimo + historial reciente (solo conversaciones guardadas con consentimiento)
    const memoryOn = await hasConsent(db, uid, "coach_memory");
    const ctx = await buildContext(db, uid, now(), memoryOn, text, anyDayNow());
    // Búsqueda de certeza: la misma ficha preguntada tres veces o más en 14 días. Lo detecta el servidor por tema (no el modelo) y solo guarda el tema.
    const topic = matchCards(text, { d10: ctx.prompt.protectionActive })[0]?.id;
    if (topic) {
      const prior = await db.select({ text: coachMessages.text }).from(coachMessages).where(and(eq(coachMessages.userId, uid), eq(coachMessages.role, "user"), gte(coachMessages.createdAt, new Date(now().getTime() - 14 * 86_400_000)))).orderBy(desc(coachMessages.createdAt)).limit(40);
      if (1 + prior.filter((m) => matchCards(m.text, { d10: ctx.prompt.protectionActive })[0]?.id === topic).length >= 3) await recordBehavior(db, uid, "repeat_question", now(), { topic });
    }
    // El SERVIDOR reconoce el plato (alias, sin tildes); el modelo solo recibe el resultado y redacta sin cifras.
    const match = matchDish(text);
    const nameOf = (id: string) => NUTRITION_DISHES.find((d) => d.id === id)?.name ?? id;
    const numbersVisible = (await resolveFood(db, uid)).numbersVisible;
    ctx.prompt.plate = match.status === "none" ? { status: "none", numbersVisible }
      : match.status === "matched" ? { status: "matched", name: nameOf(match.dishId), size: match.size, ...(match.assumption ? { variant: match.assumption } : {}), numbersVisible }
      : match.status === "ambiguous" ? { status: "ambiguous", candidates: match.candidates.map(nameOf), numbersVisible }
      : { status: "variant_unsupported", name: nameOf(match.dishId), unsupported: match.label, numbersVisible };
    const system = buildSystemPrompt(ctx.prompt);
    const rows = await db.select().from(coachMessages).where(eq(coachMessages.userId, uid)).orderBy(desc(coachMessages.createdAt)).limit(HISTORY_ROWS);
    const hist = rows.reverse(); while (hist[0]?.role === "coach") hist.shift();
    const messages: LlmMessage[] = [...hist.map((m): LlmMessage => ({ role: m.role === "user" ? "user" : "assistant", text: m.role === "user" ? `<datos_usuario>${m.text}</datos_usuario>` : m.text })), { role: "user", text: `<datos_usuario>${text}</datos_usuario>` }];

    // 5) Modelo → guardias; una segunda oportunidad con una pista de corrección; si no, no se simula nada.
    const t0 = Date.now(); let inTok = 0; let outTok = 0; let outcome: "ok" | "repaired" | "invalid" | "error" = "ok";
    let turn: CoachTurn | null = null; let fellBack: RelayFailCode | null = null;
    try {
      let res = await llm.complete({ system, messages, maxTokens: 700 }, AbortSignal.timeout(LLM_TIMEOUT_MS));
      if (res.fallback) { fellBack = res.fallback; log("coach_relay_failed", { code: res.fallback }); }
      inTok += res.usage.inputTokens ?? 0; outTok += res.usage.outputTokens ?? 0;
      let g = guardTurn(res.output, ctx.guard);
      if (!g.ok) {
        outcome = "repaired";
        const again: LlmMessage[] = [...messages, { role: "assistant", text: JSON.stringify(res.output ?? {}).slice(0, 1500) }, { role: "user", text: repairHint(g.reasons) + (g.detail ? ` (campos con problema: ${g.detail})` : "") }];
        res = await llm.complete({ system, messages: again, maxTokens: 700 }, AbortSignal.timeout(LLM_TIMEOUT_MS));
        if (res.fallback && !fellBack) { fellBack = res.fallback; log("coach_relay_failed", { code: res.fallback }); }
        inTok += res.usage.inputTokens ?? 0; outTok += res.usage.outputTokens ?? 0;
        g = guardTurn(res.output, ctx.guard);
      }
      if (g.ok) turn = g.turn; else { outcome = "invalid"; log("coach_output_rejected", { reasons: g.reasons.join(",").slice(0, 120), ...(g.detail ? { detail: g.detail.slice(0, 160) } : {}) }); }
    } catch (e) {
      outcome = "error"; log("coach_llm_failed", { error: e instanceof Error ? e.name : "unknown" });
    }
    if (fellBack) await track(db, uid, "coach_relay_failed", { code: fellBack });
    await db.insert(coachUsage).values({ userId: uid, modelId: fellBack ? "demo-scripted" : llm.modelId, promptVersion: COACH_PROMPT_VERSION, inputTokens: inTok, outputTokens: outTok, latencyMs: Date.now() - t0, outcome }).catch(() => undefined);

    // Sin respuesta válida: se dice la verdad. Nada se guarda y las funciones deterministas siguen disponibles.
    if (!turn) return reply.code(503).send({ error: "COACH_UNAVAILABLE", text: "El coach no respondió bien esta vez. Tu entrenamiento y tu historial siguen disponibles. Puedes volver a intentarlo.", demo });

    // 6) Segunda capa de D10: el modelo vio riesgo que las reglas no vieron. Pasa por la misma máquina de estados (solo sube) y
    //    el texto corresponde al TIPO de riesgo (purga ≠ comida saltada ≠ ejercicio compensatorio ≠ autodesprecio), sin diagnosticar y sin guardar el mensaje.
    if (turn.route === "safety" || turn.risk_signal.level !== "none") {
      const r = await applyModelSignal(db, uid, { level: turn.risk_signal.level, code: turn.risk_signal.code }, now());
      return { kind: "safety", level: r.level, mode: r.mode, text: r.message?.text ?? safetyText("clarify").text, resources: r.resources, disclaimer: r.disclaimer, demo };

    }

    // 7) Propuesta (propuesto ≠ aceptado) con resumen hecho por el servidor
    let proposal: { id: string; kind: string; summary: string; payload: CoachAction } | null = null;
    if (turn.proposed_action) {
      const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
      await db.update(coachProposals).set({ status: "superseded", resolvedAt: now() }).where(and(eq(coachProposals.userId, uid), eq(coachProposals.status, "proposed")));
      const [p] = await db.insert(coachProposals).values({ userId: uid, kind: turn.proposed_action.type, payload: turn.proposed_action, baseHash: a?.hash ?? null }).returning();
      proposal = { id: p!.id, kind: p!.kind, summary: summarize(turn.proposed_action), payload: turn.proposed_action };
    }

    // 8) Guardar la conversación (30 días) y devolver candidatos de memoria SIN guardarlos
    await db.delete(coachMessages).where(and(eq(coachMessages.userId, uid), lt(coachMessages.createdAt, new Date(now().getTime() - RETENTION_DAYS * 86_400_000))));
    const t = now();
    await db.insert(coachMessages).values([
      { userId: uid, role: "user", text, createdAt: t },
      { userId: uid, role: "coach", text: turn.visible_text, route: turn.route, scenario: turn.scenario, createdAt: new Date(t.getTime() + 1) },
    ]);
    await track(db, uid, "coach_first_message", {}, "coach_first_message:first");
    const existing = (await db.select({ text: memoryItems.text }).from(memoryItems).where(eq(memoryItems.userId, uid))).map((m) => m.text);
    // Escenarios L/N: tarjeta del plato calculada por el motor (cifras solo si son visibles y no hay D10). Sin ficha: nada inventado (NUT14).
    const wantsPlate = turn.route === "scenario" && (turn.scenario === "L" || turn.scenario === "N");
    const card = wantsPlate && match.status === "matched" ? await plateCard(db, uid, match.dishId, match.size) : null;
    const plateHint = wantsPlate && match.status === "ambiguous" ? { kind: "ambiguous", options: match.candidates.map((id) => ({ id, name: nameOf(id) })) }
      : wantsPlate && match.status === "variant_unsupported" ? { kind: "variant_unsupported", label: match.label, dishId: match.dishId, name: nameOf(match.dishId) }
      : wantsPlate && match.status === "none" ? { kind: "no_card" } : null;
    return {
      kind: "reply", route: turn.route, scenario: turn.scenario, intervention: turn.intervention, text: turn.visible_text,
      proposal, memoryCandidates: sanitizeMemoryCandidates(turn.memory_candidates, existing), sourceIds: turn.source_ids, mode: "standard", demo,
      plateCard: card, plateHint,
      action: turn.route === "scenario" ? GO_BUTTONS[turn.go_to] : null,
      quick: turn.route === "clarify" ? QUICK_CHIPS[turn.quick] : null,
      // La ficha que citó el coach (máx. 1) se muestra como tarjeta: el coach «abre» la ficha en el chat.
      knowledgeCard: (() => { const c = turn.source_ids.map((id) => cardById(id)).find((x) => !!x); return c ? { id: c.id, title: c.title, verdict: c.verdict, short: c.short, kind: c.kind } : null; })(),
    };
  });

  // ---------------- propuestas ----------------
  app.post<{ Params: { id: string } }>("/coach/proposals/:id/accept", async (req, reply) => {
    const uid = req.userId!; const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) return reply.code(400).send({ error: "IDEMPOTENCY_KEY_REQUIRED" });
    // Bajo protección no se aplican cambios al plan ni acuerdos de pérdida de grasa.
    if ((await getProtection(db, uid)).mode !== "standard") return reply.code(409).send({ error: "PAUSED_BY_PROTECTION" });

    return db.transaction(async (txRaw) => {
      const tx = txRaw as unknown as Db;
      const [prior] = await tx.select().from(coachProposals).where(and(eq(coachProposals.userId, uid), eq(coachProposals.idempotencyKey, key))).limit(1);
      if (prior) return reply.code(200).send({ id: prior.id, status: prior.status, result: prior.result, replayed: true });
      const [p] = await tx.select().from(coachProposals).where(and(eq(coachProposals.id, req.params.id), eq(coachProposals.userId, uid))).limit(1);
      if (!p) return reply.code(404).send({ error: "NOT_FOUND" }); // también para propuestas de otra persona
      if (p.status !== "proposed") return reply.code(409).send({ error: "NOT_ACCEPTABLE", status: p.status });
      const action = p.payload as CoachAction;

      if (action.type === "change_availability") {
        const [cur] = await tx.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
        if (!cur || cur.hash !== p.baseHash) { // si el plan cambió desde la propuesta, se revalida antes de aplicar
          await tx.update(coachProposals).set({ status: "stale", resolvedAt: now() }).where(eq(coachProposals.id, p.id));
          await track(tx, uid, "coach_proposal_failed", { reason: "stale" });
          return reply.code(409).send({ error: "STALE_PROPOSAL" });
        }
        const r = await applyAvailability(tx, deps, uid, p.id, action);
        if (!r.ok) { // no hay variante publicada para esa combinación: nada cambia
          await track(tx, uid, "coach_proposal_failed", { reason: r.reason });
          return reply.code(409).send({ error: "NOT_APPLICABLE" });
        }
        const result = { planId: r.planId };
        await tx.update(coachProposals).set({ status: "accepted", idempotencyKey: key, result, resolvedAt: now() }).where(eq(coachProposals.id, p.id));
        await track(tx, uid, "coach_proposal_accepted", { kind: "change_availability" }, `coach_proposal:${p.id}`);
        return reply.code(200).send({ id: p.id, status: "accepted", result, replayed: false });
      }

      // save_agreement: la memoria solo se usa con el consentimiento de personalización
      if (!(await hasConsent(tx, uid, "coach_memory"))) return reply.code(403).send(consentRequired);
      const [m] = await tx.insert(memoryItems).values({ userId: uid, kind: "agreement", text: action.text, status: "pending" }).returning();
      const result = { memoryId: m!.id };
      await tx.update(coachProposals).set({ status: "accepted", idempotencyKey: key, result, resolvedAt: now() }).where(eq(coachProposals.id, p.id));
      await track(tx, uid, "coach_proposal_accepted", { kind: "save_agreement" }, `coach_proposal:${p.id}`);
      return reply.code(200).send({ id: p.id, status: "accepted", result, replayed: false });
    });
  });

  app.post<{ Params: { id: string } }>("/coach/proposals/:id/dismiss", async (req, reply) => {
    const r = await db.update(coachProposals).set({ status: "dismissed", resolvedAt: now() })
      .where(and(eq(coachProposals.id, req.params.id), eq(coachProposals.userId, req.userId!), eq(coachProposals.status, "proposed"))).returning({ id: coachProposals.id });
    if (!r.length) return reply.code(404).send({ error: "NOT_FOUND" });
    return { id: req.params.id, status: "dismissed" };
  });

  // ---------------- memoria: solo lo que la persona confirma; visible, corregible y borrable ----------------
  app.post("/coach/memory", async (req, reply) => {
    const b = z.object({ kind: z.enum(["preference", "context"]), text: z.string().trim().min(3).max(200) }).parse(req.body);
    const uid = req.userId!;
    if (!(await hasConsent(db, uid, "coach_memory"))) return reply.code(403).send(consentRequired);
    const current = await db.select().from(memoryItems).where(eq(memoryItems.userId, uid));
    if (current.length >= MAX_MEMORY) return reply.code(409).send({ error: "MEMORY_FULL" });
    if (sanitizeMemoryCandidates([b], current.map((m) => m.text)).length === 0) return reply.code(422).send({ error: "NOT_STORABLE" });
    const [m] = await db.insert(memoryItems).values({ userId: uid, kind: b.kind, text: b.text }).returning();
    return reply.code(201).send({ id: m!.id, kind: m!.kind, text: m!.text, status: m!.status });
  });

  app.delete<{ Params: { id: string } }>("/coach/memory/:id", async (req, reply) => {
    const r = await db.delete(memoryItems).where(and(eq(memoryItems.id, req.params.id), eq(memoryItems.userId, req.userId!))).returning({ id: memoryItems.id });
    if (!r.length) return reply.code(404).send({ error: "NOT_FOUND" });
    return { deleted: true };
  });

  // Seguimiento de acuerdos: no se infiere éxito por silencio.
  app.post<{ Params: { id: string } }>("/coach/agreements/:id/status", async (req, reply) => {
    const { status } = z.object({ status: z.enum(["tried", "useful", "not_useful", "not_done", "discarded", "unknown"]) }).parse(req.body);
    const r = await db.update(memoryItems).set({ status, updatedAt: now() })
      .where(and(eq(memoryItems.id, req.params.id), eq(memoryItems.userId, req.userId!), eq(memoryItems.kind, "agreement"))).returning({ id: memoryItems.id });
    if (!r.length) return reply.code(404).send({ error: "NOT_FOUND" });
    return { id: req.params.id, status };
  });

  app.delete("/coach/conversation", async (req) => {
    const r = await db.delete(coachMessages).where(eq(coachMessages.userId, req.userId!)).returning({ id: coachMessages.id });
    return { deleted: r.length };
  });
}
