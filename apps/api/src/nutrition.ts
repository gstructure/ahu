import type { FastifyInstance } from "fastify";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { MOMENTS } from "@ahu/shared";
import {
  ALLERGEN_NOTE, BEVERAGES, COMPONENTS, CORE_HANDS, DISH_COLORS, MACRO_LINES, EDU_CARDS, NUTRITION_CATALOG_VERSION, NUTRITION_DISHES, REFERENCE_LABEL, SIZES, SIZE_LABEL, SOUPS,
  nutritionServable, pendingNutritionReview, type SizeCode,
} from "@ahu/content";
import {
  HAND_OF, ENERGY, handTitle, plateHands, analyzeParts, computeParts, computePlate, effectsOf, handText, matchDish, norm, partShortLabel, questionsFor, pickMicrocopy, plateControls, plateParts, plateView, qtyOptions, roundForDisplay,
  type PlateResult, type PlateSelection, type PlateView,
} from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";
import { track } from "./telemetry.ts";
import { patchAssessment } from "./knowledge.ts";
import { refreshOffer } from "./offer.ts";
import { recordBehavior } from "./behavior.ts";

/** Un plato guardado en sábado o domingo cuenta como «fuera de su plan o de un fin de semana» (solo el día y la franja; nunca qué comió). */
const isWeekend = (d: Date): boolean => ((new Date(d.getTime() - 5 * 3600_000).getUTCDay() + 6) % 7) >= 5;

const { userPrefs, plateSelections, customPlates, assessments, dishRequests } = schema;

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
  omit: z.array(z.string().max(20)).max(12).optional(),
}).strict();
/** v8: «quitar partes» es registrar lo que no se comió; bajo protección (D10) no se ofrece ni se aplica, para que no se vuelva una forma de recortar. */
const withoutOmitIf = (sel: PlateSelection, protectedMode: boolean): PlateSelection => { if (!protectedMode || !sel.omit) return sel; const { omit: _o, ...rest } = sel; return rest; };
const allRemoved = (sel: PlateSelection): boolean => { const parts = plateParts(sel); return parts.length > 0 && parts.every((x) => x.removed); };

export async function getNumbersVisible(db: Db, uid: string): Promise<boolean> {
  const [p] = await db.select().from(userPrefs).where(eq(userPrefs.userId, uid)).limit(1);
  return p?.numbersVisible ?? true;
}

export type FoodMode = "mano" | "plato" | "calorias" | "macros";
/**
 * Resolución ÚNICA de cómo se ve la comida (v5): D10 → solo Mano, sin cifras, sin importar nada más. Si no, manda la preferencia explícita
 * (o el modo elegido en la decisión); un perfil nuevo empieza en Mano. Las medidas del cuerpo siguen usando `getNumbersVisible`.
 */
export async function resolveFood(db: Db, uid: string): Promise<{ foodMode: FoodMode; numbersVisible: boolean; d10: boolean }> {
  if ((await getProtection(db, uid)).mode !== "standard") return { foodMode: "mano", numbersVisible: false, d10: true };
  const [p] = await db.select().from(userPrefs).where(eq(userPrefs.userId, uid)).limit(1);
  const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const chosen = (a?.data as { foodMode?: FoodMode } | undefined)?.foodMode;
  const numbersVisible = p?.numbersVisible ?? (chosen ? chosen !== "mano" : false); // null/sin fila = no eligió: perfil nuevo en Mano
  return { foodMode: numbersVisible ? (chosen && chosen !== "mano" ? chosen : "plato") : "mano", numbersVisible, d10: false };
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
  const numbersVisible = (await resolveFood(db, uid)).numbersVisible;
  const used: SizeCode = size ?? "M";
  const r = computePlate({ dishId, size: used, beverage: { status: "none" }, meal: null });
  const dish = NUTRITION_DISHES.find((d) => d.id === dishId)!;
  const hidden = !numbersVisible || effects.suppressCalorieReduction;
  return {
    ...present(r, numbersVisible, effects),
    name: dish.name, sizeLabel: SIZE_LABEL[used], sizeAssumed: size === null,
    scope: "Solo el plato: la bebida y la sopa se suman en «Ajustar el plato».",
    referenceLabel: REFERENCE_LABEL,
    // En modo visual la persona puede pedir las cifras de esta consulta sin cambiar su preferencia (Manual del Coach v0.2 §6, escenario N). D10 prevalece.
    canReveal: !effects.suppressCalorieReduction && hidden,
  };
}

export function registerNutritionRoutes(app: FastifyInstance, deps: Deps) {
  const { db, now } = deps;
  const ctx = async (uid: string) => ({ effects: effectsOf((await getProtection(db, uid)).mode), numbersVisible: (await resolveFood(db, uid)).numbersVisible });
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
        id: d.id, name: d.name, variant: d.variant ?? null, soupCompatible: d.soupCompatible, includes: d.base, coreHands: CORE_HANDS[d.id] ?? [], colors: DISH_COLORS[d.id] ?? null, reviewPending: d.review.status !== "approved", ejecutivo: d.ejecutivo ?? null,
        sizes: SIZES.map((s) => ({ size: s, label: SIZE_LABEL[s], visual: d.sizes[s].visual })),
      })),
      beverages: BEVERAGES.map((b) => ({ id: b.id, label: b.label, unit: b.unit, visual: b.visual, hasSweetener: !!b.sweetener })),
      soups: SOUPS.map((s) => ({ id: s.id, label: s.label, unit: s.unit, visual: s.visual })),
      edu: EDU_CARDS,
    };
  });

  app.put("/nutrition/prefs", async (req) => {
    const b = z.object({ numbersVisible: z.boolean().optional(), whoCooks: z.enum(["me", "other", "buy_out"]).optional() }).strict().parse(req.body);
    const uid = req.userId!;
    const set = { ...(b.numbersVisible !== undefined ? { numbersVisible: b.numbersVisible } : {}), ...(b.whoCooks ? { whoCooks: b.whoCooks } : {}), updatedAt: now() };
    await db.insert(userPrefs).values({ userId: uid, ...set }).onConflictDoUpdate({ target: userPrefs.userId, set });
    return { numbersVisible: (await resolveFood(db, uid)).numbersVisible };
  });

  // Una sola respuesta para la interfaz: el modo, si hay cifras, y quién cocina. Bajo D10 siempre es Mano.
  app.get("/nutrition/profile", async (req) => {
    const uid = req.userId!; const f = await resolveFood(db, uid);
    const [p] = await db.select().from(userPrefs).where(eq(userPrefs.userId, uid)).limit(1);
    const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
    const whoCooks = p?.whoCooks ?? (a?.data as { whoCooks?: string } | undefined)?.whoCooks ?? null;
    return { foodMode: f.foodMode, numbersVisible: f.numbersVisible, protected: f.d10, whoCooks };
  });

  // «Elegir» en el paso 2 de la guía. Bajo D10 solo Mano. Macros/Calorías sin la revisión de ENERGY aprobada quedan como referencia por plato.
  app.put("/nutrition/food-mode", async (req, reply) => {
    const { mode } = z.object({ mode: z.enum(["mano", "macros", "calorias"]) }).strict().parse(req.body);
    const uid = req.userId!;
    if ((await getProtection(db, uid)).mode !== "standard" && mode !== "mano") return reply.code(403).send({ error: "FOOD_MODE_PROTECTED" });
    const effective: FoodMode = mode === "mano" ? "mano" : ENERGY.review.status === "approved" ? mode : "plato";
    await patchAssessment(db, uid, { foodMode: effective });
    await db.insert(userPrefs).values({ userId: uid, numbersVisible: effective !== "mano", updatedAt: now() }).onConflictDoUpdate({ target: userPrefs.userId, set: { numbersVisible: effective !== "mano", updatedAt: now() } });
    return { foodMode: effective, requested: mode, pendingReview: effective !== mode };
  });

  // ---- estado de la guía (en el servidor: se retoma desde cualquier dispositivo) ----
  // El plato que la persona va armando también vive en el servidor: volver a Comer (o abrir en otro teléfono) retoma el mismo paso con el mismo plato.
  const GuidePlateSchema = z.union([
    z.object({ kind: z.literal("dish"), dishId: z.string().max(30), size: z.enum(["P", "M", "G"]), sel: SelectionSchema.optional() }).strict(),
    z.object({ kind: z.literal("parts"), parts: z.array(z.object({ id: z.string().max(30), qty: z.number().min(0.5).max(6) }).strict()).max(8), unknown: z.array(z.string().regex(/^[a-z0-9ñ ]{2,40}$/)).max(6), name: z.string().max(60) }).strict(),
  ]);
  type GuidePlate = z.infer<typeof GuidePlateSchema>;
  const plateKnown = (pl: GuidePlate) => pl.kind === "dish" ? NUTRITION_DISHES.some((d) => d.id === pl.dishId) : pl.parts.every((x) => x.id in COMPONENTS);
  const GuideSchema = z.object({ status: z.enum(["not_started", "in_progress", "completed"]), step: z.enum(["elegir", "aprende", "guarda"]).optional(), deferred: z.boolean().optional(), plate: GuidePlateSchema.nullable().optional() }).strict();
  const EMPTY_GUIDE = { status: "not_started" as const, step: "elegir" as const, deferredAt: null, plate: null };
  type GuideRow = { status: "not_started" | "in_progress" | "completed"; step: "elegir" | "aprende" | "guarda"; deferredAt: string | null; plate?: GuidePlate | null };
  const guideOf = (g: GuideRow | null | undefined) => { const x = g ?? EMPTY_GUIDE; return { status: x.status, step: x.step, deferredAt: x.deferredAt, plate: x.plate && plateKnown(x.plate) && x.status === "in_progress" ? x.plate : null }; };
  app.get("/nutrition/guide", async (req) => {
    const [p] = await db.select().from(userPrefs).where(eq(userPrefs.userId, req.userId!)).limit(1);
    return guideOf(p?.nutritionGuide as GuideRow | null | undefined);
  });
  app.put("/nutrition/guide", async (req, reply) => {
    const b = GuideSchema.parse(req.body); const uid = req.userId!;
    if (b.plate && !plateKnown(b.plate)) return reply.code(400).send({ error: "UNKNOWN_PLATE" });
    const [p] = await db.select().from(userPrefs).where(eq(userPrefs.userId, uid)).limit(1);
    const prev = guideOf(p?.nutritionGuide as GuideRow | null | undefined);
    // Guardar el avance NO toca las preferencias de cifras: la fila nueva queda con numbers_visible = null (todavía no eligió).
    // completar, o volver a «elegir» sin plato nuevo, limpia el plato; si no se manda `plate`, se conserva el guardado.
    const plateNext = b.status === "completed" || (b.step === "elegir" && b.plate === undefined) ? null : b.plate === undefined ? prev.plate : b.plate;
    const next = { status: b.status, step: b.step ?? prev.step, deferredAt: b.deferred ? now().toISOString() : b.status === "completed" ? null : prev.deferredAt, plate: plateNext };
    await db.insert(userPrefs).values({ userId: uid, nutritionGuide: next, updatedAt: now() }).onConflictDoUpdate({ target: userPrefs.userId, set: { nutritionGuide: next, updatedAt: now() } });
    return next;
  });

  // ---- Armar por partes: el servidor separa y calcula; el modelo no decide partes ----
  // Sin gramos en la Mano: `hand` dice «Atún · 1 palma». Con una parte sin cifras no hay total: `missingNote` dice cuál falta.
  const partView = (r: ReturnType<typeof computeParts>, show: boolean) => ({
    numbersHidden: !show, complete: r.complete, unknown: r.unknown, missingNote: r.missingNote, assumedNote: r.assumedNote,
    rows: r.rows.map((x) => ({ id: x.id, label: x.label, short: partShortLabel(x.id), unit: x.unit, qty: x.qty, hand: HAND_OF[x.id] ?? null, handText: handText(x.id, x.qty), ...(show ? { est: roundForDisplay(x.est) } : {}) })),
    ...(show && r.rows.length && r.complete ? { total: { est: roundForDisplay(r.total.est), min: roundForDisplay(r.total.min), max: roundForDisplay(r.total.max) } } : {}),
    ...(show ? { macroLines: MACRO_LINES } : {}),
  });
  app.post("/nutrition/parts/analyze", async (req) => {
    const { text } = z.object({ text: z.string().min(2).max(200) }).strict().parse(req.body);
    const uid = req.userId!;
    const parts = analyzeParts(text).slice(0, 8);
    // «Todavía no lo tengo» se cuenta (agregado, sin texto libre) y se guarda a nombre de la persona para avisarle cuando esté. «¿Qué quisiste decir?» se cuenta si dice «Ninguna».
    for (const p of parts) if (p.status === "unknown" && /^[a-z0-9ñ ]{2,40}$/.test(p.normalized)) { await track(db, uid, "missing_item", { name_normalized: p.normalized }, `missing_item:${p.normalized}`); await db.insert(dishRequests).values({ userId: uid, nameNormalized: p.normalized, createdAt: now() }).onConflictDoNothing(); }
    const label = (id: string) => COMPONENTS[id]?.label ?? id;
    return {
      parts: parts.map((p) => ({
        raw: p.raw, normalized: p.normalized, componentId: p.componentId, status: p.status, mods: p.mods,
        label: p.componentId ? label(p.componentId) : null, unit: p.componentId ? COMPONENTS[p.componentId]!.unit : null, options: p.componentId ? qtyOptions(p.componentId) : [],
        ...(p.options ? { similar: p.options } : {}),
        ...(p.suggest ? { suggest: { name: p.suggest.name, parts: p.suggest.parts.map((id) => ({ id, label: label(id) })) } } : {}),
      })),
      questions: questionsFor(parts.flatMap((p) => (p.componentId ? [p.componentId] : [])), text),
    };
  });
  // «¿Qué quisiste decir?» → «Ninguna»: ahora sí es una parte que todavía no tenemos.
  app.post("/nutrition/parts/missing", async (req, reply) => {
    const { name } = z.object({ name: z.string().regex(/^[a-z0-9ñ ]{2,40}$/) }).strict().parse(req.body);
    await track(db, req.userId!, "missing_item", { name_normalized: name }, `missing_item:${name}`);
    await db.insert(dishRequests).values({ userId: req.userId!, nameNormalized: name, createdAt: now() }).onConflictDoNothing();
    return reply.code(204).send();
  });
  // Cuando el equipo agrega el plato que la persona pidió, la próxima vez que abre Comer ve UNA línea y se marca como avisado.
  app.get("/nutrition/requests/ready", async (req) => {
    const rows = await db.select().from(dishRequests).where(eq(dishRequests.userId, req.userId!)).limit(50);
    for (const r of rows) {
      if (r.notifiedAt) continue;
      const m = matchDish(r.nameNormalized);
      if (m.status === "matched") { const d = NUTRITION_DISHES.find((x) => x.id === m.dishId)!; return { ready: { id: r.id, dishId: d.id, name: d.name } }; }
    }
    return { ready: null };
  });
  app.post<{ Params: { id: string } }>("/nutrition/requests/:id/ack", async (req, reply) => {
    const r = await db.update(dishRequests).set({ notifiedAt: now() }).where(and(eq(dishRequests.id, req.params.id), eq(dishRequests.userId, req.userId!))).returning({ id: dishRequests.id });
    return r.length ? reply.code(204).send() : reply.code(404).send({ error: "NOT_FOUND" });
  });
  const PartsBody = z.object({
    parts: z.array(z.object({ id: z.string().max(30), qty: z.number().min(0.5).max(6) }).strict()).max(8),
    unknown: z.array(z.string().regex(/^[a-z0-9ñ ]{2,40}$/)).max(6).default([]),
    reveal: z.boolean().optional(),
  }).strict();
  app.post("/nutrition/parts/compute", async (req) => {
    const b = PartsBody.parse(req.body); const { numbersVisible } = await resolveFood(db, req.userId!);
    const d10 = (await getProtection(db, req.userId!)).mode !== "standard";
    return partView(computeParts(b.parts.filter((x) => COMPONENTS[x.id]), b.unknown), !d10 && (numbersVisible || b.reveal === true));
  });
  const nameOfParts = (parts: { id: string }[], unknown: string[]) => [...parts.map((p) => COMPONENTS[p.id]?.label ?? p.id), ...unknown].join(" + ").slice(0, 80);
  const presentCustom = (row: typeof customPlates.$inferSelect, numbersVisible: boolean, d10: boolean) => ({
    id: row.id, name: row.name, createdAt: row.createdAt, eaten: !!row.eatenAt, size: row.size,
    view: partView(computeParts(row.parts, row.unknown), !d10 && numbersVisible),
  });
  app.post("/plates/custom", async (req, reply) => {
    const b = PartsBody.extend({ name: z.string().min(1).max(80).optional(), ate: z.boolean().optional(), moment: z.enum(MOMENTS).optional() }).parse(req.body);
    const uid = req.userId!; const parts = b.parts.filter((x) => COMPONENTS[x.id]);
    if (!parts.length && !b.unknown.length) return reply.code(400).send({ error: "EMPTY_PLATE" });
    const [row] = await db.insert(customPlates).values({ userId: uid, name: b.name?.trim() || nameOfParts(parts, b.unknown), parts, unknown: b.unknown, ...(b.ate ? { eatenAt: now() } : {}), ...(b.moment ? { moment: b.moment } : {}), createdAt: now() }).returning();
    if (isWeekend(now())) await recordBehavior(db, uid, "off_plan_plate", now());
    const f = await resolveFood(db, uid);
    return reply.code(201).send(presentCustom(row!, f.numbersVisible, f.d10));
  });
  app.get("/plates/custom", async (req) => {
    const uid = req.userId!; const f = await resolveFood(db, uid);
    const rows = await db.select().from(customPlates).where(eq(customPlates.userId, uid)).orderBy(desc(customPlates.createdAt)).limit(30);
    return rows.map((r) => presentCustom(r, f.numbersVisible, f.d10));
  });
  app.post<{ Params: { id: string } }>("/plates/custom/:id/eaten", async (req, reply) => {
    const r = await db.update(customPlates).set({ eatenAt: now() }).where(and(eq(customPlates.id, req.params.id), eq(customPlates.userId, req.userId!))).returning({ id: customPlates.id });
    return r.length ? { id: r[0]!.id, eaten: true } : reply.code(404).send({ error: "NOT_FOUND" });
  });
  app.delete<{ Params: { id: string } }>("/plates/custom/:id", async (req, reply) => {
    const r = await db.delete(customPlates).where(and(eq(customPlates.id, req.params.id), eq(customPlates.userId, req.userId!))).returning({ id: customPlates.id });
    if (r.length) await recordBehavior(db, req.userId!, "plate_edit", now());
    return r.length ? { deleted: true } : reply.code(404).send({ error: "NOT_FOUND" });
  });

  // Sin estado: el servidor calcula y decide qué se muestra. `reveal` muestra las cifras SOLO en esta consulta (no cambia la preferencia).
  app.post("/nutrition/compute", async (req, reply) => {
    if (!servable()) return reply.code(503).send(pending);
    const b = z.object({ selection: SelectionSchema, reveal: z.boolean().optional() }).parse(req.body);
    const { effects, numbersVisible } = await ctx(req.userId!);
    const sel = withoutOmitIf(b.selection as PlateSelection, effects.suppressCalorieReduction === true);
    const r = computePlate(sel);
    if (!r.ok) return reply.code(404).send({ error: "UNKNOWN_DISH" });
    const c = plateControls(sel, { effects });
    // La mano no lleva cifras: va siempre (también bajo D10 o sin números). Palmas, puños y pulgares del plato elegido, en vivo con tamaño y yapas.
    const hands = plateHands(r.dishId, r.size, r.rows, c.controls.filter((k) => k.kind === "component").map((k) => k.id), r.selection.omit ?? []).map((l) => ({ hand: l.hand, from: l.from, ...handTitle(l) }));
    const parts = effects.suppressCalorieReduction === true ? [] : plateParts(sel);
    return { view: present(r, numbersVisible || b.reveal === true, effects), ...c, hands, parts, referenceLabel: REFERENCE_LABEL };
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
    const { selection, moment } = z.object({ selection: SelectionSchema, moment: z.enum(MOMENTS).optional() }).parse(req.body);
    const uid = req.userId!; const { effects, numbersVisible } = await ctx(uid);
    const [prior] = await db.select().from(plateSelections).where(and(eq(plateSelections.userId, uid), eq(plateSelections.idempotencyKey, key))).limit(1);
    if (prior) return reply.code(200).send({ id: prior.id, replayed: true, view: present(prior.result as PlateResult, numbersVisible, effects), micro: micro(prior.result as PlateResult, effects) });
    const r = computePlate(withoutOmitIf(selection as PlateSelection, effects.suppressCalorieReduction === true));
    if (!r.ok) return reply.code(404).send({ error: "UNKNOWN_DISH" });
    if (allRemoved(r.selection)) return reply.code(400).send({ error: "EMPTY_PLATE", text: "Elige al menos una parte." });
    // Se guarda el cálculo completo (con su versión de catálogo y de reglas), aunque la persona no vea las cifras.
    const [row] = await db.insert(plateSelections).values({
      userId: uid, dishId: r.dishId, size: r.size, selection: r.selection, result: r, catalogVersion: r.catalogVersion, rulesVersion: r.rulesVersion, demo: r.demo, idempotencyKey: key, createdAt: now(), ...(moment ? { moment } : {}),
    }).returning();
    if (isWeekend(now())) await recordBehavior(db, uid, "off_plan_plate", now());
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
    await recordBehavior(db, req.userId!, "plate_edit", now());
    return { deleted: true };
  });

  // El historial muestra lo que se calculó en su momento (con su versión), no un recálculo con el catálogo nuevo.
  app.get("/plates", async (req) => {
    const uid = req.userId!; const { effects, numbersVisible } = await ctx(uid);
    const rows = await db.select().from(plateSelections).where(eq(plateSelections.userId, uid)).orderBy(desc(plateSelections.createdAt)).limit(50);
    return rows.map((p) => ({
      id: p.id, dishId: p.dishId, size: p.size, moment: p.moment, createdAt: p.createdAt, eaten: !!p.eatenAt, eatenAt: p.eatenAt,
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
