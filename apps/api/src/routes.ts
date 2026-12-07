import type { FastifyInstance } from "fastify";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { AssessmentSchema, type Assessment } from "@ahu/shared";
import { CONSENT_TEXT } from "@ahu/content";
import { RULES_VERSION, deriveFromOnboarding, localDay, screen, selectPlan } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { currentSelection, currentStages, registerSessionRoutes } from "./sessions.ts";
import { registerProtectionRoutes } from "./protection.ts";
import { registerCoachRoutes } from "./coach.ts";
import { registerNutritionRoutes } from "./nutrition.ts";
import { registerWeeklyRoutes } from "./weekly.ts";
import { registerOfferRoutes } from "./offer.ts";
import { registerGoalRoutes } from "./goal.ts";
import { registerTuPlanRoutes } from "./tu-plan.ts";
import { registerCohortRoutes } from "./cohort.ts";
import { registerPrivacyRoutes } from "./privacy.ts";
import { registerKnowledgeRoutes } from "./knowledge.ts";
import { energyEligible, registerEnergyRoutes } from "./energy.ts";
import { registerDayRoutes } from "./day.ts";
import { registerLifeRoutes } from "./life.ts";
import { registerBaseRoutes } from "./base.ts";
import type { LlmProvider } from "./llm.ts";
import { planOutcome, track } from "./telemetry.ts";
import { sha, stable } from "./util.ts";

const { assessments, plans, planAcceptances, consents } = schema;

declare module "fastify" { interface FastifyRequest { userId?: string } }

export const CONSENT_TEXT_VERSION = "aviso-1.0"; // aprobado por Mgtr. Guillermo Suco el 2026-12-01; revisión jurídica favorable confirmada por el responsable (Doc 03 §9)

export interface AppRoutesDeps {
  db: Db; now: () => Date; allowDemo?: boolean; reviewAnyDay?: boolean | (() => boolean); llm?: LlmProvider | null;
  log: (event: string, data?: Record<string, string | number>) => void;
}

/**
 * Las rutas de producto (evaluación, plan, sesiones, coach, nutrición, revisión, metas, oferta…), SEPARADAS de la autenticación,
 * los límites de peticiones y las cabeceras (que viven en app.ts). Así la misma lógica corre en el servidor y en la vista previa
 * del navegador (apps/web/src/preview), sin duplicarla.
 */
export function registerAppRoutes(app: FastifyInstance, deps: AppRoutesDeps): void {
  const { db, now, log } = deps;
    // --- evaluación: borrador recuperable; nueva versión solo si algo cambió ---
    async function latestAssessment(uid: string) {
      const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
      return a;
    }

    app.get("/assessment", async (req) => {
      const a = await latestAssessment(req.userId!);
      return a ? { version: a.version, data: a.data } : { version: 0, data: {} };
    });

    app.put("/assessment", async (req, reply) => {
      const parsed = AssessmentSchema.partial().safeParse(req.body);
      if (!parsed.success) return reply.code(400).send({ error: "INVALID_ASSESSMENT", issues: parsed.error.issues });
      const prev = await latestAssessment(req.userId!);
      // Onboarding v2: lo que falte para el cribado y la selección se deriva de lo contado (lo explícito nunca se pisa).
      const base = { ...(prev?.data as object | undefined), ...parsed.data } as Partial<Assessment>;
      let merged = { ...deriveFromOnboarding(base, parsed.data as Partial<Assessment>), ...base };
      // Si las preguntas de salud dan señal (E3 a E5), la comida se ve con la mano; el conteo nunca se ofrece sobre una señal.
      if ((merged.foodMode === "calorias" || merged.foodMode === "macros") && !merged.foodModeForced) {
        const full = AssessmentSchema.safeParse(merged);
        if (full.success && ["E3", "E4", "E5"].includes(screen(full.data).route)) merged = { ...merged, foodMode: "mano", foodModeForced: true };
      }
      const hash = sha(stable(merged));
      if (prev && prev.hash === hash) return { version: prev.version, data: prev.data, changed: false };
      const [row] = await db.insert(assessments)
        .values({ userId: req.userId!, version: (prev?.version ?? 0) + 1, data: merged, hash }).returning();
      if (row!.version === 1) await track(db, req.userId!, "assessment_started", {}, "assessment_started");
      const m = merged as Partial<Assessment>;
      // Sexo y estatura del onboarding alimentan el perfil corporal (Navy, meta con hitos, conteo): sin duplicar preguntas.
      if (m.sex || m.heightCm) {
        const [bp] = await db.select().from(schema.bodyProfile).where(eq(schema.bodyProfile.userId, req.userId!)).limit(1);
        const set = { ...(m.heightCm ? { heightCm: m.heightCm.toFixed(1) } : {}), ...(m.sex && !bp?.sex ? { sex: m.sex } : {}), updatedAt: now() };
        if (Object.keys(set).length > 1 || !bp) await db.insert(schema.bodyProfile).values({ userId: req.userId!, ...set }).onConflictDoUpdate({ target: schema.bodyProfile.userId, set });
      }
      if (m.ageYears && m.place && m.daysPerWeek && m.minutes) await track(db, req.userId!, "onboarding_completed", {}, "onboarding_completed");
      return { version: row!.version, data: row!.data, changed: true };
    });

    // --- propuesta: el motor decide; el servidor solo guarda el resultado con su versión ---
    app.post("/plan/propose", async (req, reply) => {
      const a = await latestAssessment(req.userId!);
      if (!a) return reply.code(409).send({ error: "ASSESSMENT_REQUIRED" });
      const data: Assessment = AssessmentSchema.parse(a.data);
      const sel = selectPlan(data, { allowDemo: deps.allowDemo === true, stageByExercise: await currentStages(db, req.userId!) });
      const status = sel.status === "proposed" ? "proposed" : sel.status === "held" ? "held" : "not_covered";
      // Una propuesta abierta anterior queda reemplazada.
      await db.update(plans).set({ status: "superseded", supersededAt: now() })
        .where(and(eq(plans.userId, req.userId!), eq(plans.status, "proposed")));
      const [p] = await db.insert(plans).values({
        userId: req.userId!, assessmentId: a.id, assessmentHash: a.hash, status,
        route: sel.screening.route, selection: sel, rulesVersion: RULES_VERSION,
      }).returning();
      await track(db, req.userId!, "plan_proposed", { outcome: planOutcome(status, sel.screening.route) }, `plan_proposed:${p!.id}`);
      return reply.code(201).send(p);
    });

    app.get("/plan", async (req) => {
      const [p] = await db.select().from(plans).where(eq(plans.userId, req.userId!)).orderBy(desc(plans.createdAt)).limit(1);
      if (!p) return null;
      // Plan aceptado: se muestra la selección VIGENTE (semana de Base, rotación y lo que la persona confirmó).
      return p.status === "accepted" ? { ...p, selection: await currentSelection(db, req.userId!, p, now(), deps.allowDemo === true) } : p;
    });

    // «Ya hago dominadas / fondos sin asistencia»: se guarda como movimiento conocido y aplica desde la siguiente sesión.
    app.post("/movements/confirm", async (req, reply) => {
      const b = z.object({ id: z.enum(["AHU-E14", "AHU-E15"]) }).strict().safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: "INVALID_MOVEMENT" });
      const a = await latestAssessment(req.userId!);
      if (!a) return reply.code(409).send({ error: "ASSESSMENT_REQUIRED" });
      const data = a.data as { knownMovements?: string[] };
      const merged = { ...(a.data as object), knownMovements: [...new Set([...(data.knownMovements ?? []), b.data.id])] };
      await db.insert(assessments).values({ userId: req.userId!, version: a.version + 1, data: merged, hash: sha(stable(merged)) });
      return { ok: true, appliesFrom: "next_session" };
    });

    // --- aceptación: idempotente, revalida la base, requiere consentimiento explícito ---
    app.post<{ Params: { id: string } }>("/plan/:id/accept", async (req, reply) => {
      const key = req.headers["idempotency-key"];
      if (typeof key !== "string" || key.length < 8) return reply.code(400).send({ error: "IDEMPOTENCY_KEY_REQUIRED" });
      const body = z.object({ consentTextVersion: z.string(), accepted: z.literal(true), trainingDays: z.array(z.number().int().min(0).max(6)).max(7).optional() }).safeParse(req.body);
      if (!body.success) return reply.code(400).send({ error: "EXPLICIT_CONSENT_REQUIRED" });
      // Solo vale la versión vigente del aviso: una versión vieja (pestaña abierta antes de un cambio) se rechaza y se recarga el texto.
      if (body.data.consentTextVersion !== CONSENT_TEXT_VERSION) return reply.code(409).send({ error: "CONSENT_VERSION_MISMATCH", currentVersion: CONSENT_TEXT_VERSION });
      const uid = req.userId!;

      return db.transaction(async (tx) => {
        const [prior] = await tx.select().from(planAcceptances)
          .where(and(eq(planAcceptances.userId, uid), eq(planAcceptances.idempotencyKey, key))).limit(1);
        if (prior) {
          const [p] = await tx.select().from(plans).where(eq(plans.id, prior.planId)).limit(1);
          return reply.code(200).send({ ...p, replayed: true });
        }
        const [plan] = await tx.select().from(plans).where(and(eq(plans.id, req.params.id), eq(plans.userId, uid))).limit(1);
        if (!plan) return reply.code(404).send({ error: "NOT_FOUND" }); // también para planes de otro usuario (INT10)
        if (plan.status !== "proposed") return reply.code(409).send({ error: "NOT_ACCEPTABLE", status: plan.status }); // E2/E3 no se desbloquean (INT14)
        // Días elegidos: sin repetidos y tantos como días por semana tiene el plan.
        const need = (plan.selection as { calendarPattern?: unknown[] }).calendarPattern?.length;
        const days = body.data.trainingDays ? [...new Set(body.data.trainingDays)].sort((a, b) => a - b) : null;
        if (days && (days.length !== body.data.trainingDays!.length || (need !== undefined && days.length !== need))) return reply.code(400).send({ error: "TRAINING_DAYS_MISMATCH", expected: need ?? null });
        const [cur] = await tx.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
        if (!cur || cur.hash !== plan.assessmentHash) return reply.code(409).send({ error: "STALE_PROPOSAL" }); // INT06
        await tx.update(plans).set({ status: "superseded", supersededAt: now() }).where(and(eq(plans.userId, uid), eq(plans.status, "accepted")));
        const [acc] = await tx.update(plans).set({ status: "accepted", acceptedAt: now(), trainingDays: days }).where(eq(plans.id, plan.id)).returning();
        await tx.insert(planAcceptances).values({ userId: uid, planId: plan.id, idempotencyKey: key });
        await tx.insert(consents).values({ userId: uid, kind: "participation", textVersion: body.data.consentTextVersion, planId: plan.id });
        await track(tx as unknown as Db, uid, "plan_accepted", {}, `plan_accepted:${plan.id}`);
        return reply.code(200).send({ ...acc, replayed: false });
      });
    });

    registerSessionRoutes(app, { db, now, allowDemo: deps.allowDemo === true });
    registerProtectionRoutes(app, { db, now });
  // Eventos de embudo que solo ve el cliente (lista cerrada; sin texto libre ni datos de salud).
    app.post("/events", async (req, reply) => {
      const b = z.discriminatedUnion("name", [
        z.object({ name: z.literal("splash_viewed") }).strict(),
        z.object({ name: z.literal("plan_viewed") }).strict(),
        z.object({ name: z.literal("install_prompt_shown") }).strict(),
        z.object({ name: z.literal("install_accepted") }).strict(),
        z.object({ name: z.literal("app_opened_standalone") }).strict(),
        z.object({ name: z.literal("comeback_viewed") }).strict(),
        z.object({ name: z.literal("onboarding_step_completed"), step: z.enum(["cuentame", "historia", "contexto", "semana", "antes"]) }).strict(),
      ]).safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: "INVALID_EVENT" });
      const uid = req.userId!;
      if (b.data.name === "onboarding_step_completed") await track(db, uid, "onboarding_step_completed", { step: b.data.step }, `onboarding_step:${b.data.step}`);
      else if (b.data.name === "comeback_viewed") await track(db, uid, "comeback_viewed", {}, `comeback_viewed:${localDay(now())}`); // una vez por día
      else if (b.data.name === "app_opened_standalone") await track(db, uid, "app_opened_standalone", {}, `app_opened_standalone:${localDay(now())}`); // una vez por día
      else await track(db, uid, b.data.name, {}, `${b.data.name}:first`);
      return { ok: true };
    });
    // Puente «¡Tu semana está lista!»: se muestra una sola vez por persona (el servidor recuerda que ya se vio).
    app.get("/first-week", async (req) => {
      const [e] = await db.select().from(schema.events).where(and(eq(schema.events.userId, req.userId!), eq(schema.events.name, "first_week_seen"))).limit(1);
      return { seen: !!e };
    });
    app.post("/first-week/seen", async (req) => { await track(db, req.userId!, "first_week_seen", {}, "first_week_seen:first"); return { seen: true }; });
    registerPrivacyRoutes(app, { db, now });
    registerKnowledgeRoutes(app, { db, now, energyEligible });
    registerEnergyRoutes(app, { db, now });
    registerDayRoutes(app, { db, now });
    registerLifeRoutes(app, { db, now });
    registerBaseRoutes(app, { db, now });
    registerNutritionRoutes(app, { db, now, allowDemo: deps.allowDemo === true });
  registerWeeklyRoutes(app, { db, now, allowDemo: deps.allowDemo === true, reviewAnyDay: typeof deps.reviewAnyDay === "function" ? deps.reviewAnyDay : deps.reviewAnyDay === true, log });
  registerOfferRoutes(app, { db, now });
  registerGoalRoutes(app, { db, now });
  registerTuPlanRoutes(app, { db, now });
  registerCohortRoutes(app, { db, now });
  registerCoachRoutes(app, { db, now, llm: deps.llm ?? null, allowDemo: deps.allowDemo === true, anyDay: typeof deps.reviewAnyDay === "function" ? deps.reviewAnyDay : deps.reviewAnyDay === true, log });

    app.get("/consent-text", async () => ({ version: CONSENT_TEXT_VERSION, text: CONSENT_TEXT, pendingLegalReview: false }));

    app.setErrorHandler((err, _req, reply) => {
      if (err instanceof z.ZodError) return reply.code(400).send({ error: "INVALID_INPUT", issues: err.issues });
      const status = (err as { statusCode?: number }).statusCode;
      if (typeof status === "number" && status >= 400 && status < 500) // cuerpo demasiado grande, JSON mal formado…
        return reply.code(status).send({ error: status === 413 ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST" });
      log("unhandled_error", { error: err instanceof Error ? err.name : "unknown" });
      return reply.code(500).send({ error: "INTERNAL" }); // sin filtrar detalles
    });
}
