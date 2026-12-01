import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { AssessmentSchema, type Assessment } from "@ahu/shared";
import { RULES_VERSION, selectPlan } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { currentStages, registerSessionRoutes } from "./sessions.ts";
import { adminAllowed, registerProtectionRoutes } from "./protection.ts";
import { registerCoachRoutes } from "./coach.ts";
import { registerNutritionRoutes } from "./nutrition.ts";
import { registerWeeklyRoutes } from "./weekly.ts";
import { registerOfferRoutes } from "./offer.ts";
import { registerGoalRoutes } from "./goal.ts";
import { registerCohortRoutes } from "./cohort.ts";
import type { LlmProvider } from "./llm.ts";
import { planOutcome, track } from "./telemetry.ts";
import { newToken, sha, stable } from "./util.ts";
import { DEFAULT_POLICIES, consume, type Policies, type Policy, type Verdict } from "./ratelimit.ts";

const { users, invitations, loginTokens, authSessions, assessments, plans, planAcceptances, consents } = schema;

export interface Mailer { sendLoginLink(email: string, token: string): Promise<void>; }
export interface AppDeps {
  db: Db;
  mailer: Mailer;
  /** Clave del responsable del piloto para /admin/*. Sin clave, el panel está deshabilitado. */
  adminKey?: string;
  /** Solo desarrollo/demo: permite fichas "reviewed" sin recursos visuales. Nunca en producción. */
  allowDemo?: boolean;
  /** Solo demostración: trata hoy como domingo para poder recorrer la revisión. */
  reviewAnyDay?: boolean;
  now?: () => Date;
  /** Prefijo de las rutas de la API (en producción "/api", para servir la web en el mismo origen). */
  prefix?: string;
  /** Confianza en X-Forwarded-For: true, o número de saltos (1 detrás de un ALB). Sin esto, req.ip es el del balanceador. */
  trustProxy?: boolean | number;
  /** Proveedor del coach. Sin él, el coach responde COACH_NOT_CONFIGURED y todo lo demás sigue funcionando. */
  llm?: LlmProvider | null;
  /** Sobrescribe políticas de límite de peticiones (pruebas). */
  rateLimits?: Partial<Policies>;
  /** Registro estructurado SIN datos personales (nunca correo, token ni texto del usuario). */
  log?: (event: string, data?: Record<string, string | number>) => void;
}

const LOGIN_TTL_MS = 15 * 60_000;
const SESSION_TTL_MS = 30 * 24 * 3600_000;
const CONSENT_TEXT_VERSION = "aviso-1.0"; // aprobado por Mgtr. Guillermo Suco el 2026-12-01; revisión jurídica favorable confirmada por el responsable (Doc 03 §9)


declare module "fastify" { interface FastifyRequest { userId?: string } }

export function buildApp(deps: AppDeps): FastifyInstance {
  const { db, mailer } = deps;
  const now = deps.now ?? (() => new Date());
  const prefix = deps.prefix ?? "";
  const policies: Policies = { ...DEFAULT_POLICIES, ...deps.rateLimits };
  const log = deps.log ?? ((event, data) => console.error(JSON.stringify({ level: "error", event, ...data })));
  const root = Fastify({ logger: false, bodyLimit: 64 * 1024, trustProxy: deps.trustProxy ?? false });

  // Cabeceras de seguridad en todo lo que sirve el proceso (API y web). HSTS lo pone el ALB/CloudFront.
  root.addHook("onSend", async (_req, reply, payload) => {
    reply.header("x-content-type-options", "nosniff");
    reply.header("referrer-policy", "no-referrer");
    reply.header("x-frame-options", "DENY");
    reply.header("content-security-policy", "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    const ct = String(reply.getHeader("content-type") ?? "");
    if (ct.includes("application/json") && !reply.getHeader("cache-control")) reply.header("cache-control", "no-store"); // datos de usuario
    return payload;
  });

  async function api(app: FastifyInstance) {
    const relPath = (req: FastifyRequest) => (req.url.split("?")[0] ?? "").slice(prefix.length);

    /** Cuenta una petición. `failClosed`: si el contador falla, devuelve null (la ruta responde 503); si no, deja pasar. */
    async function check(scope: string, raw: string, policy: Policy, failClosed: boolean): Promise<Verdict | null> {
      try { return await consume(db, scope, raw, policy, now()); }
      catch { log("ratelimit_unavailable", { scope }); return failClosed ? null : { allowed: true, count: 0, retryAfterSec: 0 }; }
    }
    const tooMany = (reply: FastifyReply, v: Verdict) => reply.code(429).header("retry-after", String(v.retryAfterSec)).send({ error: "RATE_LIMITED" });
    const unavailable = (reply: FastifyReply) => reply.code(503).send({ error: "TEMPORARILY_UNAVAILABLE" });

    // --- autenticación por sesión (todas las consultas posteriores filtran por userId) ---
    async function requireUser(req: FastifyRequest): Promise<string | null> {
      const h = req.headers.authorization;
      if (!h?.startsWith("Bearer ")) return null;
      const [s] = await db.select().from(authSessions)
        .where(and(eq(authSessions.tokenHash, sha(h.slice(7))), gt(authSessions.expiresAt, now()))).limit(1);
      return s?.userId ?? null;
    }
    app.addHook("preHandler", async (req, reply) => {
      const path = relPath(req);
      if (path === "/health" || path === "/ready" || path === "/meta") return;
      if (path.startsWith("/admin/")) { // el panel del responsable no usa sesión de usuario; el límite también frena adivinar la clave
        const v = await check("admin_ip", req.ip, policies.adminIp, true);
        if (!v) return unavailable(reply);
        if (!v.allowed) return tooMany(reply, v);
        if (!adminAllowed(req, deps.adminKey)) return reply.code(404).send({ error: "NOT_FOUND" });
        return;
      }
      if (path.startsWith("/auth/")) {
        const [scope, policy] = path === "/auth/verify" ? ["verify_ip", policies.verifyIp] as const : ["request_link_ip", policies.requestLinkIp] as const;
        const v = await check(scope, req.ip, policy, true); // las rutas de acceso fallan cerradas
        if (!v) return unavailable(reply);
        if (!v.allowed) return tooMany(reply, v);
        return;
      }
      const uid = await requireUser(req);
      if (!uid) return reply.code(401).send({ error: "UNAUTHENTICATED" });
      req.userId = uid;
      // El cálculo del Constructor tiene su propio límite (más holgado); el resto, el general por usuario.
      const v = path === "/nutrition/compute" ? await check("nutrition_compute", uid, policies.nutritionCompute, false) : await check("user", uid, policies.user, false);
      if (v && !v.allowed) return tooMany(reply, v);
      if (path === "/coach/message") { // protege el costo del modelo: por minuto y por día; si el contador falla, el coach no responde
      for (const [scope, pol] of [["coach_turn", policies.coachTurn], ["coach_daily", policies.coachDaily]] as const) {
        const c = await check(scope, uid, pol, true);
        if (!c) return unavailable(reply);
        if (!c.allowed) return tooMany(reply, c);
      }
    }
    if (path === "/protection/check") {
        const c = await check("protection_check", uid, policies.protectionCheck, false);
        if (c && !c.allowed) return tooMany(reply, c);
      }
    });

    app.get("/health", async () => ({ ok: true })); // liveness: el proceso responde
    app.get("/ready", async (_req, reply) => { // readiness: puede hablar con la base (health check del ALB)
      try { await db.execute(sql`select 1`); return { ok: true }; } catch { return reply.code(503).send({ ok: false }); }
    });
    // Público: la web muestra un aviso visible cuando las fichas son de demostración.
    app.get("/meta", async () => ({ demoContent: deps.allowDemo === true }));

    // --- acceso por invitación (magic link). Respuesta uniforme: no revela quién está invitado ---
    app.post("/auth/request-link", async (req, reply) => {
      const { email } = z.object({ email: z.string().email() }).parse(req.body);
      const e = email.trim().toLowerCase();
      // Límite por correo, igual para invitados y no invitados: no revela quién está invitado.
      const v = await check("request_link_email", e, policies.requestLinkEmail, true);
      if (!v) return unavailable(reply);
      if (!v.allowed) return tooMany(reply, v);
      const [inv] = await db.select().from(invitations).where(eq(invitations.email, e)).limit(1);
      if (inv) {
        let [u] = await db.select().from(users).where(eq(users.email, e)).limit(1);
        if (!u) [u] = await db.insert(users).values({ email: e }).returning();
        const token = newToken();
        await db.insert(loginTokens).values({ userId: u!.id, tokenHash: sha(token), expiresAt: new Date(now().getTime() + LOGIN_TTL_MS) });
        try { await mailer.sendLoginLink(e, token); }
        catch (err) {
          // Un fallo de envío NO cambia la respuesta (si no, "500 solo para invitados" revelaría quién lo está).
          // Se registra sin PII: ni correo ni token; solo un hash corto del destinatario y el tipo de error.
          log("mail_send_failed", { recipient: sha(e).slice(0, 8), error: err instanceof Error ? err.name : "unknown" });
        }
      }
      return reply.code(202).send({ ok: true });
    });

    app.post("/auth/verify", async (req, reply) => {
      const { token } = z.object({ token: z.string().min(10) }).parse(req.body);
      // Consumo atómico: un enlace sirve una sola vez.
      const [t] = await db.update(loginTokens).set({ usedAt: now() })
        .where(and(eq(loginTokens.tokenHash, sha(token)), isNull(loginTokens.usedAt), gt(loginTokens.expiresAt, now())))
        .returning();
      if (!t) return reply.code(401).send({ error: "INVALID_OR_EXPIRED_LINK" });
      const session = newToken();
      await db.insert(authSessions).values({ userId: t.userId, tokenHash: sha(session), expiresAt: new Date(now().getTime() + SESSION_TTL_MS) });
      return { token: session };
    });

    app.get("/me", async (req) => {
      const [u] = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.id, req.userId!)).limit(1);
      return u;
    });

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
      const merged = { ...(prev?.data as object | undefined), ...parsed.data };
      const hash = sha(stable(merged));
      if (prev && prev.hash === hash) return { version: prev.version, data: prev.data, changed: false };
      const [row] = await db.insert(assessments)
        .values({ userId: req.userId!, version: (prev?.version ?? 0) + 1, data: merged, hash }).returning();
      if (row!.version === 1) await track(db, req.userId!, "assessment_started", {}, "assessment_started");
      const m = merged as Partial<Assessment>;
      if (m.ageYears && m.place && m.whoCooks && m.daysPerWeek && m.minutes) await track(db, req.userId!, "onboarding_completed", {}, "onboarding_completed");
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
      return p ?? null;
    });

    // --- aceptación: idempotente, revalida la base, requiere consentimiento explícito ---
    app.post<{ Params: { id: string } }>("/plan/:id/accept", async (req, reply) => {
      const key = req.headers["idempotency-key"];
      if (typeof key !== "string" || key.length < 8) return reply.code(400).send({ error: "IDEMPOTENCY_KEY_REQUIRED" });
      const body = z.object({ consentTextVersion: z.string(), accepted: z.literal(true) }).safeParse(req.body);
      if (!body.success) return reply.code(400).send({ error: "EXPLICIT_CONSENT_REQUIRED" });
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
        const [cur] = await tx.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
        if (!cur || cur.hash !== plan.assessmentHash) return reply.code(409).send({ error: "STALE_PROPOSAL" }); // INT06
        await tx.update(plans).set({ status: "superseded", supersededAt: now() }).where(and(eq(plans.userId, uid), eq(plans.status, "accepted")));
        const [acc] = await tx.update(plans).set({ status: "accepted", acceptedAt: now() }).where(eq(plans.id, plan.id)).returning();
        await tx.insert(planAcceptances).values({ userId: uid, planId: plan.id, idempotencyKey: key });
        await tx.insert(consents).values({ userId: uid, kind: "participation", textVersion: body.data.consentTextVersion, planId: plan.id });
        await track(tx as unknown as Db, uid, "plan_accepted", {}, `plan_accepted:${plan.id}`);
        return reply.code(200).send({ ...acc, replayed: false });
      });
    });

    registerSessionRoutes(app, { db, now });
    registerProtectionRoutes(app, { db, now });
  registerNutritionRoutes(app, { db, now, allowDemo: deps.allowDemo === true });
  registerWeeklyRoutes(app, { db, now, allowDemo: deps.allowDemo === true, reviewAnyDay: deps.reviewAnyDay === true, log });
  registerOfferRoutes(app, { db, now });
  registerGoalRoutes(app, { db, now });
  registerCohortRoutes(app, { db, now });
  registerCoachRoutes(app, { db, now, llm: deps.llm ?? null, allowDemo: deps.allowDemo === true, log });

    app.get("/consent-text", async () => ({ version: CONSENT_TEXT_VERSION, pendingLegalReview: false }));

    app.setErrorHandler((err, _req, reply) => {
      if (err instanceof z.ZodError) return reply.code(400).send({ error: "INVALID_INPUT", issues: err.issues });
      const status = (err as { statusCode?: number }).statusCode;
      if (typeof status === "number" && status >= 400 && status < 500) // cuerpo demasiado grande, JSON mal formado…
        return reply.code(status).send({ error: status === 413 ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST" });
      log("unhandled_error", { error: err instanceof Error ? err.name : "unknown" });
      return reply.code(500).send({ error: "INTERNAL" }); // sin filtrar detalles
    });
  }

  root.register(api, { prefix });
  return root;
}
