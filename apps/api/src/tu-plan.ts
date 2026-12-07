import type { FastifyInstance } from "fastify";
import { and, desc, eq, inArray } from "drizzle-orm";
import { ENERGY_CARE_LINE, GOAL_CHOICE_COPY, PLAN_BREAK_ASK, PLAN_BREAK_PLAN, PREGNANCY_COUNT_LINE } from "@ahu/content";
import { sessionMinutes, type DayItem } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { foodState } from "./energy.ts";
import { goalChoiceView } from "./goal.ts";

const { plans } = schema;
const LUGAR: Record<string, string> = { gym: "gimnasio", home_dumbbells: "casa con pesas", home_none: "casa sin equipo" };
const nf = (n: number) => n.toLocaleString("es-EC", { maximumFractionDigits: 0 });

export interface WhyBlock { id: "entreno" | "comida" | "ritmo" | "dificil"; tag: string; title: string; why: string; to: string; note?: string }

/** «Tu plan»: cómo se usaron las respuestas del onboarding. Todo sale del motor y de datos de la persona; nada pasa por el modelo. */
export function registerTuPlanRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps;
  app.get("/plan/why", async (req) => {
    const uid = req.userId!;
    const [plan] = await db.select().from(plans).where(and(eq(plans.userId, uid), inArray(plans.status, ["accepted", "proposed", "held"]))).orderBy(desc(plans.createdAt)).limit(1);
    const food = await foodState(db, uid, now());
    const d = food.data as { daysPerWeek?: number; minutes?: number; place?: string; experienceLevel?: string; planBreaksWhen?: keyof typeof PLAN_BREAK_PLAN; foodModeForced?: boolean; pregnancyOrPostpartum?: string };
    const blocks: WhyBlock[] = [];

    // ENTRENO: días, duración real de las sesiones y lugar, con el porqué.
    const sel = plan?.selection as { sessions?: Record<"A" | "B", DayItem[]>; startStage?: string } | undefined;
    if (d.daysPerWeek && d.minutes) {
      const lists = sel?.sessions ? [sel.sessions.A, sel.sessions.B].filter((x): x is DayItem[] => Array.isArray(x) && x.length > 0) : [];
      const real = lists.length ? Math.round(lists.reduce((a, l) => a + sessionMinutes(l), 0) / lists.length / 5) * 5 : d.minutes;
      const start = d.experienceLevel === "never" ? "no has entrenado antes: empezamos con lo básico, pocos ejercicios bien hechos"
        : d.experienceLevel === "returning" ? "vuelves después de un tiempo: empezamos con sesiones cortas que suben solas en dos semanas"
          : "ya entrenas: arrancamos con una carga que el motor sube cuando lo registras";
      blocks.push({ id: "entreno", tag: "ENTRENO", title: `${d.daysPerWeek} días · unos ${real} min · ${LUGAR[d.place ?? ""] ?? "tu lugar"}`, why: `Elegiste ${d.daysPerWeek} días y ${d.minutes} minutos, y ${start}.`, to: "/yo/semana" });
    }

    // COMIDA: con conteo, energía y proteína; en Mano o bajo protección, la referencia de la mano (sin kcal).
    if (food.counting && food.plan) {
      const i = food.input; const p = food.plan;
      const goal = p.deficitKcal > 0 ? "bajar grasa sin perder músculo comes" : "sostener tu peso comes";
      const body = [i.weightKg ? `${nf(i.weightKg)} kg` : null, i.heightCm ? `${nf(i.heightCm)} cm` : null, i.ageYears ? `${i.ageYears} años` : null, i.daysPerWeek ? `${i.daysPerWeek} días de entreno` : null].filter(Boolean);
      const con = body.length > 1 ? `${body.slice(0, -1).join(", ")} y ${body.at(-1)}` : body.join("");
      blocks.push({ id: "comida", tag: "COMIDA", title: `${nf(p.targetKcal)} kcal y ${nf(p.macros.proteinG)} g de proteína al día`, why: `Con tus ${con}, tu cuerpo gasta unas ${nf(p.maintenanceKcal)} kcal. Para ${goal} ${p.deficitKcal > 0 ? `unas ${nf(p.deficitKcal)} menos` : "lo mismo que gastas"}.`, to: "/yo/ajustes", note: ENERGY_CARE_LINE });
    } else {
      blocks.push({ id: "comida", tag: "COMIDA", title: "Una palma, un puño y un pulgar por plato", why: `${d.foodModeForced ? "Por ahora vemos tu comida con la mano. " : ""}${d.pregnancyOrPostpartum === "yes" ? PREGNANCY_COUNT_LINE + " " : ""}Mitad del plato en verduras, una palma de proteína, un puño de carbohidrato y un pulgar de grasa. Es una referencia para mirar tu plato, no una meta.`, to: "/yo/ajustes" });
    }

    // RITMO: la meta que eligió y su frase, del motor de metas (nada cuando la meta de peso no está disponible).
    const g = await goalChoiceView(db, uid, now);
    if (g.available && g.kind && g.text) blocks.push({ id: "ritmo", tag: "RITMO", title: GOAL_CHOICE_COPY.labels[g.kind as keyof typeof GOAL_CHOICE_COPY.labels] ?? "Tu meta", why: g.text, to: "/yo/medidas" });

    // TU PUNTO DIFÍCIL: lo que contó en el onboarding y qué hace el plan por eso.
    const hard = d.planBreaksWhen ? PLAN_BREAK_PLAN[d.planBreaksWhen] : null;
    blocks.push({ id: "dificil", tag: "TU PUNTO DIFÍCIL", title: (hard ?? PLAN_BREAK_ASK).title, why: (hard ?? PLAN_BREAK_ASK).why, to: "/yo/ajustes" });
    return { blocks };
  });
}
