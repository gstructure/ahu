import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import { FOOD_BEHAVIORS, daypartOf, type BehaviorKind, type BehaviorReason, PLAN_BREAKS_LABEL, EXPERIMENT_LABEL, type Experiment, type PlanBreaks } from "@ahu/shared";
import { addDays, localDay, weekStartOf } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";

const { behaviorEvents, assessments, weeklyExperiments } = schema;

/**
 * Registra una conducta. Contexto cerrado: tipo, día, día de la semana, franja y un motivo de lista cerrada. Nunca texto libre.
 * Una vez por tipo y día (o por tema y día en la búsqueda de certeza). Bajo protección (D10) los eventos de comida no se registran.
 */
export async function recordBehavior(db: Db, uid: string, kind: BehaviorKind, now: Date, opts: { reason?: BehaviorReason; topic?: string } = {}): Promise<boolean> {
  if (FOOD_BEHAVIORS.includes(kind) && (await getProtection(db, uid)).mode !== "standard") return false;
  const local = new Date(now.getTime() - 5 * 3600_000);
  const day = localDay(now);
  const weekday = (local.getUTCDay() + 6) % 7;
  const key = `${kind}:${opts.topic ?? ""}:${day}`;
  try {
    const r = await db.insert(behaviorEvents).values({ userId: uid, kind, day, weekday, daypart: daypartOf(local.getUTCHours()), reason: opts.reason ?? null, topic: opts.topic ?? null, dedupeKey: key, createdAt: now }).onConflictDoNothing().returning({ id: behaviorEvents.id });
    return r.length > 0;
  } catch { return false; } // la analítica nunca rompe el producto
}

/**
 * «Elige más días de los que cumplió la semana anterior»: solo si ya tenía un plan la semana pasada y cuenta los días con una sesión hecha
 * (completa, parcial o externa). No se llama al aceptar el primer plan: no hay semana anterior que comparar.
 */
export async function overCommitCheck(db: Db, uid: string, now: Date, chosenDays: number): Promise<void> {
  const start = weekStartOf(localDay(now));
  const prevStart = addDays(start, -7);
  const [plan] = await db.select({ at: schema.plans.acceptedAt }).from(schema.plans).where(and(eq(schema.plans.userId, uid), inArray(schema.plans.status, ["accepted", "superseded"]))).orderBy(asc(schema.plans.acceptedAt)).limit(1);
  if (!plan?.at || localDay(plan.at) >= start) return;
  const ss = await db.select({ at: schema.workoutSessions.startedAt }).from(schema.workoutSessions).where(and(eq(schema.workoutSessions.userId, uid), inArray(schema.workoutSessions.status, ["completed", "partial", "external"])));
  const done = new Set(ss.map((r) => localDay(r.at)).filter((d) => d >= prevStart && d < start)).size;
  if (chosenDays > done) await recordBehavior(db, uid, "over_commit", now);
}

const SAY: Record<BehaviorKind, (d: number) => string> = {
  return: (d) => (d === 0 ? "Volvió hoy después de unos días." : "Volvió después de unos días."),
  short_or_home: () => "Eligió la versión corta o la de casa.",
  rest: () => "Eligió descansar.",
  off_plan_plate: () => "Registró un plato fuera de su plan o de un fin de semana.",
  plate_edit: () => "Cambió o quitó un plato que había registrado.",
  partial_session: () => "Hizo una sesión parcial.",
  over_commit: () => "Eligió más días de los que cumplió la semana anterior.",
  repeat_question: () => "Preguntó lo mismo varias veces.",
};
const IMPROVEMENT: ReadonlySet<BehaviorKind> = new Set<BehaviorKind>(["return", "short_or_home"]);

/**
 * Lo mínimo que ve el coach de la conducta: la más reciente (últimos 3 días) y si fue una mejora, el experimento de la semana y el
 * antecedente del onboarding. Nunca el historial completo y nunca patrones. Bajo protección no hay eventos de comida.
 */
export async function behaviorContext(db: Db, uid: string, now: Date): Promise<{ latest: { kind: BehaviorKind; text: string; improvement: boolean } | null; experiment: string | null; antecedent: string | null }> {
  const protectedNow = (await getProtection(db, uid)).mode !== "standard";
  const since = new Date(now.getTime() - 3 * 86_400_000);
  const rows = await db.select().from(behaviorEvents).where(and(eq(behaviorEvents.userId, uid), gte(behaviorEvents.createdAt, since))).orderBy(desc(behaviorEvents.createdAt)).limit(10);
  const row = rows.find((r) => !(protectedNow && FOOD_BEHAVIORS.includes(r.kind as BehaviorKind)));
  const kind = row?.kind as BehaviorKind | undefined;
  const today = localDay(now);
  const [exp] = await db.select().from(weeklyExperiments).where(and(eq(weeklyExperiments.userId, uid), eq(weeklyExperiments.weekStart, weekStartOf(today)))).limit(1);
  const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const ante = (a?.data as { planBreaksWhen?: PlanBreaks } | undefined)?.planBreaksWhen;
  return {
    latest: kind && row ? { kind, text: SAY[kind](Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${row.day}T00:00:00Z`)) / 86_400_000)), improvement: IMPROVEMENT.has(kind) } : null,
    experiment: exp ? (EXPERIMENT_LABEL[exp.experiment as Experiment] ?? null) : null,
    antecedent: ante ? PLAN_BREAKS_LABEL[ante] : null,
  };
}
