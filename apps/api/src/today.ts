import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { DEFAULT_DAYS, comebackDue, dayName, overdueSession, greetingQuestion, nextAction, nextLine, nextTrainingDayAfterToday, reviewWindow, localDay, type GreetingMemory, type LineFacts, type Primary, type TodayInput } from "@ahu/engine";
import { byId } from "@ahu/content";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";
import { computeProgression } from "./sessions.ts";
import { recordDays } from "./records.ts";

const { plans, assessments, workoutSessions, plateSelections, events, users, weeklyReviews } = schema;
type Item = { id: string; name?: string; dose: { sets: number; repMin: number; repMax: number }; restSeconds: [number, number] };
type Sel = { sessions?: Record<"A" | "B", Item[]>; minimalSessions?: Record<"A" | "B", Item[]> };

export interface TodayState { overdue: boolean; primary: Primary; line: string; nextLetter: "A" | "B"; input: TodayInput; facts: LineFacts }

/**
 * El «qué sigue» de hoy, calculado en el servidor con los MISMOS hechos y la MISMA función que usa la web (`nextAction` y `nextLine`).
 * Lo usan el saludo del Coach y el contexto del modelo: así el coach nunca dice una cosa y la tarjeta de Hoy otra.
 */
export async function todayState(db: Db, uid: string, now: Date, anyDay = false): Promise<TodayState> {
  const [plan] = await db.select().from(plans).where(and(eq(plans.userId, uid), inArray(plans.status, ["accepted", "proposed", "held", "not_covered"]))).orderBy(desc(plans.createdAt)).limit(1);
  const [asm] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const data = (asm?.data ?? {}) as { daysPerWeek?: number };
  const prot = await getProtection(db, uid);
  const today = localDay(now);
  const all = await db.select({ letter: workoutSessions.letter, status: workoutSessions.status, at: workoutSessions.startedAt }).from(workoutSessions).where(eq(workoutSessions.userId, uid));
  const done = all.filter((s) => s.status === "completed" || s.status === "partial");
  const nextLetter: "A" | "B" = all.some((s) => s.status === "in_progress") ? (all.find((s) => s.status === "in_progress")!.letter as "A" | "B") : done.length % 2 === 0 ? "A" : "B";
  const doneToday = all.some((s) => (s.status === "completed" || s.status === "partial" || s.status === "external") && localDay(s.at) === today);
  const [rest] = await db.select({ id: events.id }).from(events).where(and(eq(events.userId, uid), eq(events.dedupeKey, `life_event:descanso:${today}`))).limit(1);
  const plates = await db.select({ id: plateSelections.id }).from(plateSelections).where(eq(plateSelections.userId, uid)).limit(1);
  const rec = await recordDays(db, uid);
  const [u] = await db.select().from(users).where(eq(users.id, uid)).limit(1);
  const reviews = await db.select({ w: weeklyReviews.weekStart }).from(weeklyReviews).where(eq(weeklyReviews.userId, uid));
  const win = u ? reviewWindow({ today, signupDay: localDay(u.createdAt), completedWeekStarts: reviews.map((r) => r.w), anyDay }) : null;
  const sel = plan?.selection as Sel | undefined;
  const sessions = sel?.sessions;
  const trainingDays = (plan as { trainingDays?: number[] | null } | undefined)?.trainingDays ?? null;
  const daysPerWeek = data.daysPerWeek ?? 2;
  const input: TodayInput = {
    now, planStatus: !plan ? "none" : plan.status === "proposed" ? "proposed" : plan.status === "accepted" ? "accepted" : "held",
    protectedMode: prot.mode !== "standard", openSession: all.some((s) => s.status === "in_progress"), trainingDays: trainingDays && trainingDays.length ? trainingDays : null,
    daysPerWeek, doneToday, restToday: !!rest, mealGuideDone: plates.length > 0, reviewDue: win?.state === "open" || win?.state === "pending_overdue",
    comeback: comebackDue(today, rec),
  };
  // Igual que en Hoy: bajo protección con un plan aceptado, la tarjeta de acompañamiento va primero y el entrenamiento sigue disponible.
  const primary = plan?.status === "accepted" && input.protectedMode ? nextAction({ ...input, protectedMode: false }) : nextAction(input);
  const days = trainingDays && trainingDays.length ? trainingDays : (DEFAULT_DAYS[daysPerWeek] ?? DEFAULT_DAYS[2]!);
  const later = nextTrainingDayAfterToday(now, days, daysPerWeek);
  const facts: LineFacts = { short: sel?.minimalSessions?.[nextLetter] ?? null, today: sessions?.[nextLetter] ?? null, next: later && sessions?.[nextLetter] ? { label: later.label, items: sessions[nextLetter] } : null };
  return { primary, line: nextLine(primary, facts), nextLetter, input, facts, overdue: overdueSession(now, input.trainingDays, daysPerWeek, rec) };
}

/** La memoria del saludo del coach: solo datos del servidor. Una molestia sin cerrar, la última sesión (0–2 días) y el regreso (≥ 3 días). */
export async function greetingMemory(db: Db, uid: string, now: Date, state: TodayState): Promise<GreetingMemory> {
  const since = new Date(now.getTime() - 60 * 86_400_000);
  const rows = await db.select({ letter: workoutSessions.letter, status: workoutSessions.status, at: workoutSessions.startedAt, snapshot: workoutSessions.snapshot }).from(workoutSessions)
    .where(and(eq(workoutSessions.userId, uid), inArray(workoutSessions.status, ["completed", "partial", "external"]), gte(workoutSessions.startedAt, since))).orderBy(desc(workoutSessions.startedAt)).limit(1);
  const last = rows[0];
  const prog = state.input.planStatus === "accepted" ? await computeProgression(db, uid, now) : [];
  const hold = prog.find((p) => p.symptomHold);
  const mem: GreetingMemory = {};
  if (hold) mem.painExercise = byId(hold.exerciseId)?.name ?? null;
  if (last) {
    const daysAgo = Math.floor((Date.parse(`${localDay(now)}T00:00:00Z`) - Date.parse(`${localDay(last.at)}T00:00:00Z`)) / 86_400_000);
    mem.absentDays = daysAgo;
    const items = (last.snapshot as { exercises?: { id: string; dose: { sets: number; repMin: number; repMax: number }; restSeconds: [number, number] }[] }).exercises ?? [];
    if (daysAgo <= 2 && last.status !== "external" && items.length) {
      const WD = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
      const dn = dayName(items);
      mem.lastSession = { dayName: daysAgo === 0 ? "hoy" : daysAgo === 1 ? "ayer" : `el ${WD[new Date(last.at.getTime() - 5 * 3600_000).getUTCDay()]}`, focus: dn.title.replace(/^D/, "d") };
    }
    const nextItems = state.facts.today;
    if (nextItems && nextItems.length) mem.returnFocus = dayName(nextItems).focus;
  }
  return mem;
}
export { greetingQuestion };
