import type { FastifyInstance } from "fastify";
import { and, desc, eq, gte, ne } from "drizzle-orm";
import { z } from "zod";
import { ENERGY, dayLine, energyEligibility, energyPlan, energyReasonText, localDay, remainingKcal, screen, type EnergyInput } from "@ahu/engine";
import { AssessmentSchema, type Assessment } from "@ahu/shared";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";
import { sha, stable } from "./util.ts";

const { assessments, bodyMeasures, bodyProfile, goals, plateSelections, protectionLog } = schema;
const num = (x: string | null | undefined) => (x === null || x === undefined ? null : Number(x));

/** Todo lo que el motor de energía necesita, armado desde los datos de la persona (nada pasa por el modelo). */
export async function energyInputFor(db: Db, uid: string, now: Date): Promise<{ input: EnergyInput; data: Partial<Assessment> }> {
  const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const data = (a?.data ?? {}) as Partial<Assessment>;
  const [prof] = await db.select().from(bodyProfile).where(eq(bodyProfile.userId, uid)).limit(1);
  const [w] = await db.select().from(bodyMeasures).where(and(eq(bodyMeasures.userId, uid))).orderBy(desc(bodyMeasures.takenOn));
  const withWeight = (await db.select().from(bodyMeasures).where(eq(bodyMeasures.userId, uid)).orderBy(desc(bodyMeasures.takenOn))).find((r) => r.weightKg !== null);
  void w;
  const [goal] = await db.select().from(goals).where(and(eq(goals.userId, uid), eq(goals.status, "active"))).limit(1);
  const mode = (await getProtection(db, uid)).mode;
  const since = new Date(now.getTime() - ENERGY.eligibility.d10WindowDays * 86_400_000);
  const recent = await db.select({ id: protectionLog.id }).from(protectionLog).where(and(eq(protectionLog.userId, uid), ne(protectionLog.toMode, "standard"), gte(protectionLog.at, since))).limit(1);
  const parsed = AssessmentSchema.safeParse(data);
  const sex = (prof?.sex === "male" || prof?.sex === "female" ? prof.sex : data.sex) ?? null;
  return {
    data,
    input: {
      sex, ageYears: data.ageYears ?? null, heightCm: num(prof?.heightCm) ?? data.heightCm ?? null, weightKg: num(withWeight?.weightKg) ?? data.weightKg ?? null,
      daysPerWeek: data.daysPerWeek ?? null, minutes: data.minutes ?? null, work: data.workType ?? null,
      pregnancyOrPostpartum: (data.pregnancyOrPostpartum ?? null) as EnergyInput["pregnancyOrPostpartum"],
      d10Recent: mode !== "standard" || recent.length > 0,
      screeningHeld: parsed.success ? screen(parsed.data).route !== "E1" : true,
      goalWeightKg: num(goal?.targetKg),
      renalOrInsulin: data.renalOrInsulin === true,
    },
  };
}

/** ¿Se ofrece el conteo a esta persona? (para las decisiones). */
export const energyEligible = async (db: Db, uid: string, now: Date): Promise<boolean> => energyEligibility((await energyInputFor(db, uid, now)).input).eligible;

/** Modo efectivo: contar solo si lo eligió Y sigue siendo elegible; si no (D10, revisión, datos), «sin números» sin rastro. */
export async function foodState(db: Db, uid: string, now: Date) {
  const { input, data } = await energyInputFor(db, uid, now);
  const el = energyEligibility(input);
  const chosen = data.foodMode ?? "plato";
  const counting = (chosen === "calorias" || chosen === "macros") && el.eligible;
  const mode = counting ? chosen : chosen === "calorias" || chosen === "macros" ? "mano" : chosen;
  return { input, data, el, mode, counting, plan: counting ? energyPlan(input) : null };
}

export function registerEnergyRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps;

  const state = (uid: string) => foodState(db, uid, now());

  app.get("/energy", async (req) => {
    const s = await state(req.userId!);
    if (!s.counting) return { counting: false, mode: s.mode, needsWork: false };
    return { counting: true, mode: s.mode, needsWork: !s.data.workType, plan: s.plan ? { ...s.plan, macros: s.mode === "macros" ? s.plan.macros : null } : null };
  });

  /** Una sola pregunta sobre el trabajo para estimar la actividad (sentado / de pie / físico). */
  app.put("/energy/work", async (req, reply) => {
    const b = z.object({ work: z.enum(["sentado", "de_pie", "fisico"]) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "INVALID_WORK" });
    const uid = req.userId!;
    const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
    if (!a) return reply.code(409).send({ error: "ASSESSMENT_REQUIRED" });
    const merged = AssessmentSchema.parse({ ...(a.data as object), workType: b.data.work });
    await db.insert(assessments).values({ userId: uid, version: a.version + 1, data: merged, hash: sha(stable(merged)) });
    return { ok: true };
  });

  /** «Hoy llevas ≈ X de tu referencia de Y». Solo cuenta lo que la persona confirmó como comido; con registro parcial lo dice. */
  app.get("/energy/today", async (req) => {
    const uid = req.userId!; const s = await state(uid);
    if (!s.counting || !s.plan) return { active: false };
    const today = localDay(now());
    const rows = (await db.select().from(plateSelections).where(eq(plateSelections.userId, uid))).filter((p) => localDay(p.createdAt) === today);
    const eaten = rows.filter((p) => p.status === "eaten" || p.eatenAt !== null);
    const tot = eaten.reduce((acc, p) => { const t = (p.result as { total?: { est?: { kcal: number; protein_g: number; carbs_g: number; fat_g: number } } }).total?.est; return t ? { k: acc.k + t.kcal, p: acc.p + t.protein_g, c: acc.c + t.carbs_g, f: acc.f + t.fat_g } : acc; }, { k: 0, p: 0, c: 0, f: 0 });
    const partial = eaten.some((p) => (p.result as { coverage?: { complete?: boolean } }).coverage?.complete === false) || rows.length > eaten.length;
    const line = dayLine({ eatenKcal: tot.k, targetKcal: s.plan.targetKcal, partial });
    return { active: true, mode: s.mode, target: s.plan.targetKcal, eatenKcal: Math.round(tot.k / 10) * 10, remaining: remainingKcal(tot.k, s.plan.targetKcal), partial, over: line.over, line: line.text,
      ...(s.mode === "macros" ? { macros: { target: s.plan.macros, eaten: { proteinG: Math.round(tot.p), carbsG: Math.round(tot.c), fatG: Math.round(tot.f) } } } : {}), floor: s.plan.floorApplied, reasonNote: s.plan.floorApplied ? "Es tu piso de seguridad: no bajamos de ahí." : null };
  });
  void energyReasonText;
}
