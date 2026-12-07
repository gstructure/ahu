import { createHash, timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { and, desc, eq, lt, ne } from "drizzle-orm";
import { z } from "zod";
import {
  PROTECTION_RULES_VERSION, canUserClarify, classifyRisk, effectsOf, escalate, safeMessage,
  type ProtectionMode, type RiskCode, type RiskLevel, type RiskResult,
} from "@ahu/engine";
import { RISK_SIGNAL_CODES } from "@ahu/shared";
import { DISCLAIMER, resourcesFor, type HelpResource } from "@ahu/content";
import { schema, type Db } from "./db.ts";
import { sha, stable } from "./util.ts";

const { protectionState, protectionLog, adminAccessLog, events, workoutSessions } = schema;
const RISK_CODES = new Set<string>(RISK_SIGNAL_CODES);
const RANK: Record<string, number> = { none: 0, ambiguous: 1, confirmed: 2, urgent: 3 };

export async function getProtection(db: Db, uid: string): Promise<{ mode: ProtectionMode; reasonLevel: RiskLevel | null }> {
  const [s] = await db.select().from(protectionState).where(eq(protectionState.userId, uid)).limit(1);
  return { mode: (s?.mode as ProtectionMode) ?? "standard", reasonLevel: (s?.reasonLevel as RiskLevel | null) ?? null };
}

/** Guardia reutilizable: cualquier función comercial o reductiva consulta esto antes de actuar (INT07). */
export async function protectionEffects(db: Db, uid: string) {
  return effectsOf((await getProtection(db, uid)).mode);
}

export interface RiskOutcome {
  level: RiskLevel; code: string; urgent: boolean; mode: ProtectionMode;
  message: ReturnType<typeof safeMessage>; effects: ReturnType<typeof effectsOf>;
  /** Recursos de ayuda (enlaces tel:) en urgencias y contención; vacío en una simple aclaración. */
  resources: HelpResource[]; disclaimer: string | null;
}

/**
 * Clasifica un texto, actualiza el estado de protección (solo sube) y devuelve lo que corresponde mostrar.
 * El TEXTO NUNCA SE GUARDA: solo el código operativo mínimo. Lo usan /protection/check y el coach.
 */
export async function applyRisk(db: Db, uid: string, text: string, now: Date): Promise<RiskOutcome> {
  return recordRisk(db, uid, classifyRisk(text), now);
}

/** Aplica un resultado de clasificación (de las reglas o del modelo): el estado solo sube y no se guarda ningún texto. */
async function recordRisk(db: Db, uid: string, risk: RiskResult, now: Date): Promise<RiskOutcome> {
  const cur = await getProtection(db, uid);
  const next = escalate(cur.mode, risk.level);
  const higher = RANK[risk.level]! > RANK[cur.reasonLevel ?? "none"]!;
  if (risk.level !== "none" && (next !== cur.mode || higher)) {
    await setMode(db, uid, cur.mode, next, risk.code, risk.level as RiskLevel, "system", now);
    await dropCounting(db, uid);
  }
  const crisis = risk.level === "urgent" || risk.level === "confirmed";
  return {
    level: risk.level, code: risk.code, urgent: risk.urgent, mode: next,
    message: safeMessage(risk.level, risk.code), effects: effectsOf(next),
    resources: crisis || risk.code === "VIOLENCE" ? resourcesFor(risk.code === "VIOLENCE" ? "violence" : risk.urgent ? "urgent" : "support") : [],
    disclaimer: crisis || risk.code === "VIOLENCE" ? DISCLAIMER : null,
  };
}

/**
 * Segunda capa: el modelo vio riesgo que las reglas no vieron (`risk_signal`). Pasa por la misma máquina de estados:
 * puede subir a support_only y nunca bajar. Una ruta «safety» sin nivel se trata como ambigua.
 */
export async function applyModelSignal(db: Db, uid: string, sig: { level: RiskLevel; code: string }, now: Date): Promise<RiskOutcome> {
  const level: RiskLevel = sig.level === "none" ? "ambiguous" : sig.level;
  const fallback: RiskCode = level === "urgent" ? "ACUTE_SYMPTOMS" : level === "confirmed" ? "EXTREME_GUILT" : "AMBIGUOUS_SELF_DEPRECATION";
  const code = (RISK_CODES.has(sig.code) ? sig.code : fallback) as RiskCode;
  return recordRisk(db, uid, { level, code, urgent: level === "urgent" }, now);
}

async function setMode(db: Db, uid: string, from: ProtectionMode, to: ProtectionMode, code: string | null, level: RiskLevel | null, actor: "system" | "user_clarification" | "reviewer", now: Date) {
  await db.insert(protectionState).values({ userId: uid, mode: to, reasonCode: code, reasonLevel: level, since: now, updatedAt: now })
    .onConflictDoUpdate({ target: protectionState.userId, set: { mode: to, reasonCode: code, reasonLevel: level, updatedAt: now, ...(from !== to ? { since: now } : {}) } });
  await db.insert(protectionLog).values({ userId: uid, fromMode: from, toMode: to, reasonCode: code, actor, rulesVersion: PROTECTION_RULES_VERSION, at: now });
}

/** El modelo señaló posible riesgo que el clasificador no vio: se trata como ambigüedad (aclarar), nunca como diagnóstico. */
export async function markAmbiguous(db: Db, uid: string, now: Date): Promise<ProtectionMode> {
  const cur = await getProtection(db, uid);
  const next = escalate(cur.mode, "ambiguous");
  if (next !== cur.mode) await setMode(db, uid, cur.mode, next, "MODEL_FLAGGED", "ambiguous", "system", now);
  return next;
}

export function adminAllowed(req: FastifyRequest, adminKey: string | undefined): boolean {
  const h = req.headers["x-admin-key"];
  if (!adminKey || typeof h !== "string") return false; // sin clave configurada, el panel está deshabilitado
  const a = createHash("sha256").update(h).digest(); const b = createHash("sha256").update(adminKey).digest();
  return timingSafeEqual(a, b);
}

/**
 * Retención mínima (LOPDP, dato sensible): el registro de accesos al panel se conserva 180 días; el historial de cambios de modo,
 * 365 días y solo de quien ya está en modo estándar (el de quien sigue en acompañamiento se conserva mientras dure). Se borra solo,
 * cada vez que alguien abre el panel. Ninguno de los dos guarda el texto de la persona.
 */
export const PROTECTION_RETENTION = { accessLogDays: 180, changeLogDays: 365 } as const;
const DAY_MS = 86_400_000;
export async function purgeProtectionData(db: Db, now: Date): Promise<{ accesses: number; changes: number }> {
  const a = await db.delete(adminAccessLog).where(lt(adminAccessLog.at, new Date(now.getTime() - PROTECTION_RETENTION.accessLogDays * DAY_MS))).returning({ id: adminAccessLog.id });
  const old = await db.select({ id: protectionLog.id, userId: protectionLog.userId }).from(protectionLog).where(lt(protectionLog.at, new Date(now.getTime() - PROTECTION_RETENTION.changeLogDays * DAY_MS)));
  let changes = 0;
  for (const r of old) {
    const [st] = await db.select({ mode: protectionState.mode }).from(protectionState).where(eq(protectionState.userId, r.userId)).limit(1);
    if (!st || st.mode === "standard") { await db.delete(protectionLog).where(and(eq(protectionLog.id, r.id))); changes++; }
  }
  return { accesses: a.length, changes };
}
/** Quién (la clave del responsable, desde qué IP), cuándo y qué vio. Sin texto de la persona. */
async function logAdminAccess(db: Db, req: FastifyRequest, action: string, saw: unknown[], at: Date): Promise<void> {
  await db.insert(adminAccessLog).values({ at, actor: "responsable", ip: req.ip ?? null, action, saw });
}

export function registerProtectionRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps;

  app.get("/protection", async (req) => {
    const p = await getProtection(db, req.userId!);
    return {
      mode: p.mode, effects: effectsOf(p.mode), canClarify: canUserClarify(p.mode, p.reasonLevel),
      // En contención se mantienen a la vista los recursos de ayuda (enlaces tel:).
      resources: p.mode === "support_only" ? resourcesFor("support") : [], disclaimer: p.mode === "support_only" ? DISCLAIMER : null,
    };
  });

  /**
   * Revisión de cualquier texto libre (coach en B2, notas, etc.). El TEXTO NUNCA SE GUARDA:
   * solo el código operativo mínimo. B2 sumará una segunda capa con el modelo; esta corre antes y sola.
   */
  app.post("/protection/check", async (req) => {
    const { text } = z.object({ text: z.string().min(1).max(4000) }).parse(req.body);
    const o = await applyRisk(db, req.userId!, text, now());
    return { level: o.level, mode: o.mode, urgent: o.urgent, message: o.message, effects: o.effects, resources: o.resources, disclaimer: o.disclaimer };
  });

  // Una ambigüedad la aclara la persona; una señal confirmada NO se levanta con "estoy bien".
  app.post("/protection/clarify", async (req, reply) => {
    z.object({ misunderstanding: z.literal(true) }).parse(req.body);
    const uid = req.userId!; const cur = await getProtection(db, uid);
    if (cur.mode === "standard") return { mode: "standard" };
    if (!canUserClarify(cur.mode, cur.reasonLevel)) return reply.code(409).send({ error: "REVIEW_REQUIRED", mode: cur.mode });
    await setMode(db, uid, cur.mode, "standard", null, null, "user_clarification", now());
    return { mode: "standard" };
  });

  // --- panel del responsable (clave de administración; deshabilitado si no está configurada) ---
  app.get("/admin/protection", async (req) => {
    await purgeProtectionData(db, now());
    const rows = await db.select().from(protectionState).where(ne(protectionState.mode, "standard"));
    await logAdminAccess(db, req, "list", rows.map((r) => ({ userId: r.userId, mode: r.mode, reasonCode: r.reasonCode })), now());
    return rows.map((r) => ({ userId: r.userId, mode: r.mode, reasonCode: r.reasonCode, since: r.since }));
  });

  /** Quién entró al panel, cuándo y qué vio (la propia consulta también queda registrada). */
  app.get("/admin/protection/accesses", async (req) => {
    await purgeProtectionData(db, now());
    await logAdminAccess(db, req, "accesses", [], now());
    return (await db.select().from(adminAccessLog).orderBy(desc(adminAccessLog.at)).limit(200)).map((r) => ({ at: r.at, actor: r.actor, ip: r.ip, action: r.action, saw: r.saw }));
  });

  app.post<{ Params: { userId: string } }>("/admin/protection/:userId/resolve", async (req, reply) => {
    const cur = await getProtection(db, req.params.userId);
    await logAdminAccess(db, req, "resolve", [{ userId: req.params.userId, mode: cur.mode, reasonCode: cur.reasonCode ?? null }], now());
    if (cur.mode === "standard") return reply.code(200).send({ mode: "standard" });
    await setMode(db, req.params.userId, cur.mode, "standard", null, null, "reviewer", now());
    return { mode: "standard" };
  });

  // Métricas del Alfa (Doc 05 §10): numerador y denominador siempre juntos; sin texto ni datos sensibles.
  app.get("/admin/metrics", async () => {
    const ev = await db.select().from(events);
    const users = (name: string, pred: (p: Record<string, unknown>) => boolean = () => true) =>
      new Set(ev.filter((e) => e.name === name && pred(e.props as Record<string, unknown>)).map((e) => e.userId));
    const accepted = users("plan_accepted");
    const activated = users("session_closed", (p) => p.status === "completed" || p.status === "partial");
    const activatedOfAccepted = [...activated].filter((u) => accepted.has(u));
    const proposedAny = users("plan_proposed");
    const sessions = await db.select({ status: workoutSessions.status }).from(workoutSessions);
    return {
      onboardingCompleted: users("onboarding_completed").size,
      assessmentStarted: users("assessment_started").size,
      planProposed: { users: proposedAny.size,
        pendingInfo: users("plan_proposed", (p) => p.outcome === "pending_info").size,
        notAvailable: users("plan_proposed", (p) => p.outcome === "not_available").size },
      planAccepted: accepted.size,
      activation: { numerator: activatedOfAccepted.length, denominator: accepted.size, definition: "usuarios que cierran su primera sesión parcial/completa / usuarios con plan aceptado" },
      sessionsByStatus: sessions.reduce<Record<string, number>>((m, s) => ({ ...m, [s.status]: (m[s.status] ?? 0) + 1 }), {}),
      changesAccepted: ev.filter((e) => e.name === "change_accepted").length,
    };
  });
}


/**
 * Bajo D10 el conteo de calorías y macros desaparece de todas las pantallas y el modo pasa a «sin números»: se guarda una nueva versión
 * de la evaluación con `foodMode = "mano"`. Los datos (peso, estatura, decisiones) se conservan.
 */
async function dropCounting(db: Db, uid: string): Promise<void> {
  const { assessments } = schema;
  const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const mode = (a?.data as { foodMode?: string } | undefined)?.foodMode;
  if (!a || (mode !== "calorias" && mode !== "macros")) return;
  const merged = { ...(a.data as object), foodMode: "mano" };
  await db.insert(assessments).values({ userId: uid, version: a.version + 1, data: merged, hash: sha(stable(merged)) });
}
