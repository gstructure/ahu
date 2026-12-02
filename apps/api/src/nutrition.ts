import type { FastifyInstance } from "fastify";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  ALLERGEN_NOTE, BEVERAGES, EDU_CARDS, NUTRITION_CATALOG_VERSION, NUTRITION_DISHES, REFERENCE_LABEL, SIZES, SIZE_LABEL, SOUPS,
  nutritionServable, pendingNutritionReview, type SizeCode,
} from "@ahu/content";
import {
  computePlate, effectsOf, pickMicrocopy, plateControls, plateView, roundForDisplay,
  type PlateResult, type PlateSelection, type PlateView,
} from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";
import { track } from "./telemetry.ts";
import { refreshOffer } from "./offer.ts";

const { userPrefs, plateSelections } = schema;

interface Deps { db: Db; now: () => Date; allowDemo: boolean }

const BeverageSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("unset") }), z.object({ status: z.literal("unknown") }), z.object({ status: z.literal("none") }),
  z.object({ status: z.literal("selected"), id: z.string().max(20), qty: z.number().int().optional(), stevia: z.boolean().optional() }),
]);
const SoupSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("unset") }), z.object({ status: z.literal("unknown") }), z.object({ status: z.literal("selected"), id: z.string().max(20) }),
]);
export const SelectionSchema = z.object({
  dishId: z.string().max(30), size: z.enum(["P", "M", "G", "XG"]),
  qty: z.record(z.string().max(20), z.number()).optional(),
  extra: z.record(z.string().max(20), z.number()).optional(),
  beverage: BeverageSchema.optional(),
  meal: z.enum(["second_only", "soup_and_second"]).nullable().optional(),
  soup: SoupSchema.optional(),
}).strict();

export async function getNumbersVisible(db: Db, uid: string): Promise<boolean> {
  const [p] = await db.select().from(userPrefs).where(eq(userPrefs.userId, uid)).limit(1);
  return p?.numbersVisible ?? true;
}

/** Vista con redondeo para mostrar. Sin cifras (modo visual o D10), el servidor no las envía. */
function present(r: PlateResult, numbersVisible: boolean, effects: ReturnType<typeof effectsOf>): PlateView & { display?: { est: unknown; min: unknown; max: unknown } } {
  const v = plateView(r, { numbersVisible, effects });
  if (v.numbersHidden || !v.total) return v;
  return { ...v, display: { est: roundForDisplay(v.total.est), min: roundForDisplay(v.total.min), max: roundForDisplay(v.total.max) } };
}

/** Tarjeta del plato para el coach (escenarios L y N): la hace el MOTOR; el modelo no escribe cifras. */
export async function plateCard(db: Db, uid: string, dishId: string, size: SizeCode | null) {
  const effects = effectsOf((await getProtection(db, uid)).mode);
  const numbersVisible = await getNumbersVisible(db, uid);
  const used: SizeCode = size ?? "M";
  const r = computePlate({ dishId, size: used, beverage: { status: "none" }, meal: null });
  const dish = NUTRITION_DISHES.find((d) => d.id === dishId)!;
  const hidden = !numbersVisible || effects.suppressCalorieReduction;
  return {
    ...present(r, numbersVisible, effects),
    name: dish.name, sizeLabel: SIZE_LABEL[used], sizeAssumed: size === null,
    scope: "Solo el plato: la bebida y la sopa se suman en el Constructor.",
    referenceLabel: REFERENCE_LABEL,
    // En modo visual la persona puede pedir las cifras de esta consulta sin cambiar su preferencia (Manual del Coach v0.2 §6, escenario N). D10 prevalece.
    canReveal: !effects.suppressCalorieReduction && hidden,
  };
}

export function registerNutritionRoutes(app: FastifyInstance, deps: Deps) {
  const { db, now } = deps;
  const ctx = async (uid: string) => ({ effects: effectsOf((await getProtection(db, uid)).mode), numbersVisible: await getNumbersVisible(db, uid) });
  const servable = () => nutritionServable(deps.allowDemo);
  const pending = { error: "NUTRITION_PENDING_REVIEW" };

  // El catálogo NO lleva cifras nutricionales: siempre salen de /nutrition/compute, que decide si se muestran.
  app.get("/nutrition/catalog", async (req) => {
    const { effects, numbersVisible } = await ctx(req.userId!);
    const base = { servable: servable(), demo: pendingNutritionReview().some((k) => k.startsWith("set:")), catalogVersion: NUTRITION_CATALOG_VERSION, referenceLabel: REFERENCE_LABEL, allergenNote: ALLERGEN_NOTE, numbersVisible, mode: effects.suppressCalorieReduction ? "protected" : "standard", effects: { suppressReductive: effects.suppressCalorieReduction } };
    if (!base.servable) return { ...base, dishes: [], beverages: [], soups: [], edu: [] };
    return {
      ...base,
      dishes: NUTRITION_DISHES.map((d) => ({
        id: d.id, name: d.name, variant: d.variant ?? null, tag: d.tag, soupCompatible: d.soupCompatible, includes: d.base, reviewPending: d.review.status !== "approved", ejecutivo: d.ejecutivo ?? null,
        sizes: SIZES.map((s) => ({ size: s, label: SIZE_LABEL[s], visual: d.sizes[s].visual })),
      })),
      beverages: BEVERAGES.map((b) => ({ id: b.id, label: b.label, unit: b.unit, visual: b.visual, hasSweetener: !!b.sweetener })),
      soups: SOUPS.map((s) => ({ id: s.id, label: s.label, unit: s.unit, visual: s.visual })),
      edu: EDU_CARDS,
    };
  });

  app.put("/nutrition/prefs", async (req) => {
    const { numbersVisible } = z.object({ numbersVisible: z.boolean() }).parse(req.body);
    await db.insert(userPrefs).values({ userId: req.userId!, numbersVisible, updatedAt: now() })
      .onConflictDoUpdate({ target: userPrefs.userId, set: { numbersVisible, updatedAt: now() } });
    return { numbersVisible };
  });

  // Sin estado: el servidor calcula y decide qué se muestra. `reveal` muestra las cifras SOLO en esta consulta (no cambia la preferencia).
  app.post("/nutrition/compute", async (req, reply) => {
    if (!servable()) return reply.code(503).send(pending);
    const b = z.object({ selection: SelectionSchema, reveal: z.boolean().optional() }).parse(req.body);
    const { effects, numbersVisible } = await ctx(req.userId!);
    const sel = b.selection as PlateSelection;
    const r = computePlate(sel);
    if (!r.ok) return reply.code(404).send({ error: "UNKNOWN_DISH" });
    const c = plateControls(sel, { effects });
    return { view: present(r, numbersVisible || b.reveal === true, effects), ...c, referenceLabel: REFERENCE_LABEL };
  });

  // ---- platos guardados ----
  const micro = (r: PlateResult, effects: ReturnType<typeof effectsOf>) => {
    const changed = !!(r.selection.qty && Object.keys(r.selection.qty).length) || !!(r.selection.extra && Object.keys(r.selection.extra).length);
    // Sin ajustes: «Puedes dejar el plato como lo elegiste.» Con ajustes: «Guardado. Es información para ti, no una calificación.»
    return pickMicrocopy({ type: "saved", unmodified: !changed }, { effects });
  };

  app.post("/plates", async (req, reply) => {
    if (!servable()) return reply.code(503).send(pending);
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) return reply.code(400).send({ error: "IDEMPOTENCY_KEY_REQUIRED" });
    const { selection } = z.object({ selection: SelectionSchema }).parse(req.body);
    const uid = req.userId!; const { effects, numbersVisible } = await ctx(uid);
    const [prior] = await db.select().from(plateSelections).where(and(eq(plateSelections.userId, uid), eq(plateSelections.idempotencyKey, key))).limit(1);
    if (prior) return reply.code(200).send({ id: prior.id, replayed: true, view: present(prior.result as PlateResult, numbersVisible, effects), micro: micro(prior.result as PlateResult, effects) });
    const r = computePlate(selection as PlateSelection);
    if (!r.ok) return reply.code(404).send({ error: "UNKNOWN_DISH" });
    // Se guarda el cálculo completo (con su versión de catálogo y de reglas), aunque la persona no vea las cifras.
    const [row] = await db.insert(plateSelections).values({
      userId: uid, dishId: r.dishId, size: r.size, selection: r.selection, result: r, catalogVersion: r.catalogVersion, rulesVersion: r.rulesVersion, demo: r.demo, idempotencyKey: key, createdAt: now(),
    }).returning();
    // Bajo protección no se emiten eventos comerciales ni de elegibilidad (D10).
    if (!effects.suppressPaywall) { await track(db, uid, "plate_saved", {}, `plate_saved:first`); await refreshOffer(db, uid, now()); }
    return reply.code(201).send({ id: row!.id, replayed: false, view: present(r, numbersVisible, effects), micro: micro(r, effects) });
  });

  // «Lo comí»: confirmación aparte y opcional. Guardar un plato no prueba que se consumió.
  app.post<{ Params: { id: string } }>("/plates/:id/eaten", async (req, reply) => {
    const uid = req.userId!; const { effects, numbersVisible } = await ctx(uid);
    const [p] = await db.select().from(plateSelections).where(and(eq(plateSelections.id, req.params.id), eq(plateSelections.userId, uid))).limit(1);
    if (!p) return reply.code(404).send({ error: "NOT_FOUND" });
    if (!p.eatenAt) await db.update(plateSelections).set({ eatenAt: now() }).where(eq(plateSelections.id, p.id));
    return { id: p.id, eaten: true, view: present(p.result as PlateResult, numbersVisible, effects), micro: pickMicrocopy({ type: "eaten" }, { effects }) };
  });

  app.delete<{ Params: { id: string } }>("/plates/:id", async (req, reply) => {
    const r = await db.delete(plateSelections).where(and(eq(plateSelections.id, req.params.id), eq(plateSelections.userId, req.userId!))).returning({ id: plateSelections.id });
    if (!r.length) return reply.code(404).send({ error: "NOT_FOUND" });
    return { deleted: true };
  });

  // El historial muestra lo que se calculó en su momento (con su versión), no un recálculo con el catálogo nuevo.
  app.get("/plates", async (req) => {
    const uid = req.userId!; const { effects, numbersVisible } = await ctx(uid);
    const rows = await db.select().from(plateSelections).where(eq(plateSelections.userId, uid)).orderBy(desc(plateSelections.createdAt)).limit(50);
    return rows.map((p) => ({
      id: p.id, dishId: p.dishId, size: p.size, createdAt: p.createdAt, eaten: !!p.eatenAt, eatenAt: p.eatenAt,
      catalogVersion: p.catalogVersion, demo: p.demo, view: present(p.result as PlateResult, numbersVisible, effects),
    }));
  });

  // La interfaz confirma que la frase se MOSTRÓ (no basta renderizarla fuera de pantalla). Cuenta una sola vez y nunca bajo D10.
  app.post("/nutrition/microcopy-viewed", async (req) => {
    const { key } = z.object({ key: z.string().max(40) }).parse(req.body);
    const { effects } = await ctx(req.userId!);
    if (!effects.suppressPaywall) { await track(db, req.userId!, "micro_reframe_viewed", {}, "micro_reframe_viewed:first"); await refreshOffer(db, req.userId!, now()); }
    return { ok: true, key };
  });
}
