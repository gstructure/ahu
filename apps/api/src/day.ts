import type { FastifyInstance } from "fastify";
import { and, eq } from "drizzle-orm";
import { MOMENT_LABEL, MOMENTS, momentAt, type Moment } from "@ahu/shared";
import { HAND_REFERENCE } from "@ahu/content";
import { energyPlan, localDay, type PlateResult } from "@ahu/engine";
import { computeParts } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { foodState } from "./energy.ts";
import { getProtection } from "./protection.ts";

const { plateSelections, customPlates } = schema;
type N = { kcal: number; protein_g: number; carbs_g: number; fat_g: number };
const ZERO: N = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
const addN = (a: N, b: N): N => ({ kcal: a.kcal + b.kcal, protein_g: a.protein_g + b.protein_g, carbs_g: a.carbs_g + b.carbs_g, fat_g: a.fat_g + b.fat_g });
const r10 = (x: number) => Math.round(x / 10) * 10;
const half = (x: number) => Math.round(x * 2) / 2;
const hhmm = (d: Date) => new Date(d.getTime() - 5 * 3_600_000).toISOString().slice(11, 16);
/** En palmas, puños y pulgares (sin cifras): proteína / 25 g, carbohidrato / 40 g, grasa / 10 g. */
export const handsOf = (n: N) => ({ palmas: half(n.protein_g / HAND_REFERENCE.palma.g), punos: half(n.carbs_g / HAND_REFERENCE.puño.g), pulgares: half(n.fat_g / HAND_REFERENCE.pulgar.g) });
/** Meta en la mano. Con plan elegible sale del motor; si no (D10, datos que faltan) es una referencia fija que no habla de déficit. */
const HAND_DEFAULT = { palmas: 4, punos: 4, pulgares: 5 };

const joinMoments = (ms: Moment[]): string => {
  const names = ms.map((m) => MOMENT_LABEL[m].toLowerCase());
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (names.length === 0) return "";
  const text = names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`;
  return `${cap(text)} ${names.length === 1 ? "anotado" : "anotados"}`;
};
const fmt = (n: number) => new Intl.NumberFormat("es-EC").format(Math.round(n)).replace(/\s/g, ".");

/** Lo que se comió hoy, comida por comida y sumado, con la meta del día. Bajo D10 o sin conteo, solo palmas y puños: nunca cifras. */
export function registerDayRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps;

  app.get("/day", async (req) => {
    const uid = req.userId!; const n = now(); const today = localDay(n);
    const s = await foodState(db, uid, n);
    const d10 = (await getProtection(db, uid)).mode !== "standard";
    const numbers = s.counting && !d10 && !!s.plan;
    const [plates, customs] = await Promise.all([
      db.select().from(plateSelections).where(eq(plateSelections.userId, uid)),
      db.select().from(customPlates).where(eq(customPlates.userId, uid)),
    ]);
    type E = { id: string; kind: "plate" | "custom"; moment: Moment; at: string; name: string; eaten: boolean; est: N; complete: boolean; createdAt: Date };
    const entries: E[] = [];
    for (const p of plates) {
      if (localDay(p.createdAt) !== today) continue;
      const r = p.result as PlateResult;
      const name = r.rows.filter((x) => x.kind === "soup" || x.kind === "core" || x.kind === "beverage").map((x) => x.label).join(", ") || p.dishId;
      entries.push({ id: p.id, kind: "plate", moment: (p.moment as Moment | null) ?? momentAt(p.createdAt), at: hhmm(p.eatenAt ?? p.createdAt), name, eaten: p.eatenAt !== null || p.status === "eaten", est: r.total.est, complete: r.coverage.complete, createdAt: p.createdAt });
    }
    for (const c of customs) {
      if (localDay(c.createdAt) !== today) continue;
      const v = computeParts(c.parts, c.unknown);
      entries.push({ id: c.id, kind: "custom", moment: (c.moment as Moment | null) ?? momentAt(c.createdAt), at: hhmm(c.eatenAt ?? c.createdAt), name: c.name, eaten: c.eatenAt !== null, est: v.total.est, complete: v.complete, createdAt: c.createdAt });
    }
    entries.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const eaten = entries.filter((e) => e.eaten);
    const total = eaten.reduce((a, e) => addN(a, e.est), ZERO);
    const partial = eaten.some((e) => !e.complete) || entries.length > eaten.length;
    const done = MOMENTS.filter((m) => eaten.some((e) => e.moment === m));
    const base = {
      day: today, suggestedMoment: momentAt(n), moments: done,
      entries: entries.map((e) => ({ id: e.id, kind: e.kind, moment: e.moment, momentLabel: MOMENT_LABEL[e.moment], at: e.at, name: e.name, eaten: e.eaten, complete: e.complete,
        ...(numbers ? { kcal: r10(e.est.kcal), proteinG: Math.round(e.est.protein_g), carbsG: Math.round(e.est.carbs_g), fatG: Math.round(e.est.fat_g) } : { hands: handsOf(e.est) }) })),
      partial,
    };
    if (numbers && s.plan) {
      const t = { kcal: s.plan.targetKcal, proteinG: s.plan.macros.proteinG, carbsG: s.plan.macros.carbsG, fatG: s.plan.macros.fatG };
      const over = total.kcal > t.kcal;
      const rem = { kcal: Math.max(0, r10(t.kcal - total.kcal)), proteinG: Math.max(0, Math.round(t.proteinG - total.protein_g)) };
      const head = joinMoments(done);
      const line = over ? `Hoy llevas ${fmt(r10(total.kcal))} de ${fmt(t.kcal)} kcal. Mañana sigue el plan normal.`
        : done.length ? `${head}. Te quedan unas ${fmt(rem.kcal)} kcal y ${rem.proteinG} g de proteína para lo que resta del día.` : "Anota tu primera comida y te digo cómo va tu día.";
      return { ...base, mode: "numeros" as const, target: t, eaten: { kcal: r10(total.kcal), proteinG: Math.round(total.protein_g), carbsG: Math.round(total.carbs_g), fatG: Math.round(total.fat_g) }, remaining: rem, over, line };
    }
    // Mano: la meta viene del motor si la persona es elegible; si no, una referencia fija sin déficit.
    const plan = s.el.eligible ? energyPlan(s.input) : null;
    const goal = plan && !d10 ? { palmas: Math.max(1, half(plan.macros.proteinG / HAND_REFERENCE.palma.g)), punos: Math.max(1, half(plan.macros.carbsG / HAND_REFERENCE.puño.g)), pulgares: Math.max(1, half(plan.macros.fatG / HAND_REFERENCE.pulgar.g)) } : HAND_DEFAULT;
    const got = handsOf(total);
    const over = got.palmas > goal.palmas * 1.2 && got.punos > goal.punos * 1.2;
    const left = { palmas: Math.max(0, half(goal.palmas - got.palmas)), punos: Math.max(0, half(goal.punos - got.punos)) };
    const line = over ? "Hoy fue un día más alto. Mañana sigue el plan normal."
      : done.length ? `${joinMoments(done)}. Te quedan unas ${left.palmas} palmas de proteína y ${left.punos} puños de carbohidrato para lo que resta del día.` : "Anota tu primera comida y te digo cómo va tu día.";
    // Si el cálculo no se puede por datos que faltan, se dice qué falta (una vez, en Medidas y meta).
    const needs = (s.data.foodMode === "calorias" || s.data.foodMode === "macros") ? s.el.reasons.filter((r) => r.startsWith("MISSING_")) : [];
    return { ...base, mode: "mano" as const, goal, eaten: got, remaining: left, over, line, needs };
  });
}
