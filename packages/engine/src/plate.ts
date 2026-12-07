import {
  BEVERAGES, COMPONENTS, MICROCOPY, NUTRITION_CATALOG_VERSION, NUTRITION_DISHES, SIZES, SIZE_LABEL, SOUPS, dishById, pendingNutritionReview,
  type Beverage, type CatalogDish, type CatalogSize, type Nutrients, type SizeCode,
} from "@ahu/content";
import type { ProtectionEffects } from "./protection";
import { coreEntries } from "./plate-hands";

/**
 * Constructor de plato (Doc 01 §4 y §9, Doc 06 §6 y §8). Puro y determinista.
 *
 * - Se construye el MAPA FINAL de componentes y se suma. Nunca se restan deltas ni se encadenan ahorros: «quitar dos veces»
 *   es el mismo estado final que quitar una; el orden de los cambios no importa.
 * - Desconocido ≠ cero: bebida o sopa sin dato => total PARCIAL (NUT09). El tamaño del plato no escala la bebida.
 * - Los márgenes son supuestos de variación (regla del archivo delta), NO intervalos estadísticos (Doc 06 §8.2).
 */
export const PLATE_RULES_VERSION = "plate-1";

export type BeverageSel = { status: "unset" } | { status: "unknown" } | { status: "none" } | { status: "selected"; id: Beverage["id"]; qty?: number; stevia?: boolean };
export type SoupSel = { status: "unset" } | { status: "unknown" } | { status: "selected"; id: (typeof SOUPS)[number]["id"] };
export interface PlateSelection {
  dishId: string; size: SizeCode;
  /** Cantidad objetivo de cada componente SEPARADO de la ficha. Ausente = la de la ficha. */
  qty?: Record<string, number>;
  /** Porciones extra (yapa) de componentes no separados y extras del plato. */
  extra?: Record<string, number>;
  beverage?: BeverageSel;
  /** null = sin confirmar: no se asume «solo segundo» (Doc 01 §9). */
  meal?: "second_only" | "soup_and_second" | null;
  soup?: SoupSel;
  /** v8: partes que la persona no comió (id de un componente separado o `core:N` del resto del plato). */
  omit?: string[];
}
export type DropReason = "unknown_dish" | "unknown_component" | "out_of_range" | "not_available" | "stevia_not_applicable" | "soup_not_applicable" | "unknown_beverage" | "unknown_soup" | "unknown_part";
export interface Dropped { id: string; reason: DropReason }

export interface Totals { est: Nutrients; min: Nutrients; max: Nutrients }
export interface Row { kind: "core" | "component" | "extra" | "beverage" | "soup"; id: string; label: string; qty: number; unit: string; est: Nutrients; min: Nutrients; max: Nutrients; source: string }
export type PartialReason = "beverage_unset" | "beverage_unknown" | "soup_unknown" | "meal_unconfirmed" | "core_part_removed";
export interface PlateResult {
  ok: boolean; error?: "unknown_dish";
  dishId: string; size: SizeCode; selection: Required<Pick<PlateSelection, "dishId" | "size">> & PlateSelection;
  dropped: Dropped[];
  total: Totals; rows: Row[];
  coverage: { complete: boolean; reasons: PartialReason[] };
  /** Verdadero mientras la revisión del responsable no esté aprobada: se muestra como demostración. */
  demo: boolean;
  catalogVersion: string; rulesVersion: string;
}

const ZERO: Nutrients = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
const KEYS = ["kcal", "protein_g", "carbs_g", "fat_g"] as const;
const scale = (n: Nutrients, k: number): Nutrients => ({ kcal: n.kcal * k, protein_g: n.protein_g * k, carbs_g: n.carbs_g * k, fat_g: n.fat_g * k });
const add = (a: Nutrients, b: Nutrients): Nutrients => ({ kcal: a.kcal + b.kcal, protein_g: a.protein_g + b.protein_g, carbs_g: a.carbs_g + b.carbs_g, fat_g: a.fat_g + b.fat_g });
const clamp0 = (n: Nutrients): Nutrients => ({ kcal: Math.max(0, n.kcal), protein_g: Math.max(0, n.protein_g), carbs_g: Math.max(0, n.carbs_g), fat_g: Math.max(0, n.fat_g) });
const band = (n: Nutrients, pct: number): { min: Nutrients; max: Nutrients } => ({ min: clamp0(scale(n, 1 - pct / 100)), max: scale(n, 1 + pct / 100) });
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/** Redondeo para MOSTRAR (Doc 01 §4): kcal a decenas, macros a gramos. El cálculo interno no se redondea. */
export const showKcal = (x: number) => Math.max(0, Math.round(x / 10) * 10);
export const showG = (x: number) => Math.max(0, Math.round(x));
export const roundForDisplay = (n: Nutrients): Nutrients => ({ kcal: showKcal(n.kcal), protein_g: showG(n.protein_g), carbs_g: showG(n.carbs_g), fat_g: showG(n.fat_g) });

/** Valida y normaliza la selección. Lo inválido se descarta con un motivo; nunca se aplica a medias. */
export function normalizeSelection(sel: PlateSelection): { selection: PlateSelection; dropped: Dropped[]; dish: CatalogDish | undefined } {
  const dropped: Dropped[] = [];
  const dish = dishById(sel.dishId);
  if (!dish || !SIZES.includes(sel.size)) { dropped.push({ id: sel.dishId, reason: "unknown_dish" }); return { selection: { dishId: sel.dishId, size: sel.size }, dropped, dish: undefined }; }
  const size = dish.sizes[sel.size];
  const qty: Record<string, number> = {}; const extra: Record<string, number> = {};

  for (const [id, t] of Object.entries(sel.qty ?? {})) {
    if (!COMPONENTS[id]) { dropped.push({ id, reason: "unknown_component" }); continue; }
    if (!dish.carvable.includes(id)) { dropped.push({ id, reason: "not_available" }); continue; } // solo se ajusta lo que la ficha separa
    const def = size.carved[id] ?? 0;
    if (!Number.isFinite(t) || t < 0 || t > def + COMPONENTS[id]!.yapaMax + 1e-9) { dropped.push({ id, reason: "out_of_range" }); continue; }
    if (!near(t, def)) qty[id] = t; // igual a la ficha = sin cambio
  }
  for (const [id, t] of Object.entries(sel.extra ?? {})) {
    if (!COMPONENTS[id]) { dropped.push({ id, reason: "unknown_component" }); continue; }
    const allowed = dish.yapaOnly.includes(id) ? COMPONENTS[id]!.yapaMax : dish.extras.find((e) => e.component === id)?.max;
    if (allowed === undefined) { dropped.push({ id, reason: "not_available" }); continue; }
    if (!Number.isInteger(t) || t < 0 || t > allowed) { dropped.push({ id, reason: "out_of_range" }); continue; }
    if (t > 0) extra[id] = t;
  }

  const omit: string[] = [];
  const coreIds = coreEntries(dish.id, dish.carvable).map((c) => c.id);
  for (const id of sel.omit ?? []) {
    if (omit.includes(id)) continue;
    if (coreIds.includes(id) || (dish.carvable.includes(id) && (size.carved[id] ?? 0) > 0)) omit.push(id); else dropped.push({ id, reason: "unknown_part" });
  }
  let beverage: BeverageSel = sel.beverage ?? { status: "unset" };
  if (beverage.status === "selected") {
    const bid = beverage.id;
    const b = BEVERAGES.find((x) => x.id === bid);
    if (!b) { dropped.push({ id: String((beverage as { id: string }).id), reason: "unknown_beverage" }); beverage = { status: "unset" }; }
    else {
      const q = beverage.qty ?? 1;
      if (!Number.isInteger(q) || q < 1 || q > 3) { dropped.push({ id: b.id, reason: "out_of_range" }); beverage = { status: "selected", id: b.id }; }
      if (beverage.status === "selected" && beverage.stevia && !b.sweetener) { dropped.push({ id: b.id, reason: "stevia_not_applicable" }); beverage = { status: "selected", id: b.id, ...(beverage.qty ? { qty: beverage.qty } : {}) }; }
    }
  }
  const meal = sel.meal ?? null; let soup: SoupSel = sel.soup ?? { status: "unset" };
  // v7: cualquier segundo admite sopa (la persona arma su almuerzo como lo comió); `soupCompatible` solo decide si se pregunta por la sopa.
  if (meal !== "soup_and_second") soup = { status: "unset" }; // «solo segundo» quita únicamente la sopa
  const sid = soup.status === "selected" ? soup.id : null;
  if (soup.status === "selected" && !SOUPS.some((s) => s.id === sid)) { dropped.push({ id: String((soup as { id: string }).id), reason: "unknown_soup" }); soup = { status: "unset" }; }

  return {
    dish,
    selection: { dishId: dish.id, size: sel.size, ...(Object.keys(qty).length ? { qty } : {}), ...(Object.keys(extra).length ? { extra } : {}), ...(omit.length ? { omit } : {}), beverage, meal, soup },
    dropped,
  };
}

const rowOf = (kind: Row["kind"], id: string, label: string, qty: number, unit: string, est: Nutrients, pct: number, source: string): Row =>
  ({ kind, id, label, qty, unit, est, ...band(est, pct), source });

export function computePlate(input: PlateSelection): PlateResult {
  const { selection, dropped, dish } = normalizeSelection(input);
  const demo = pendingNutritionReview().some((k) => k.startsWith("set:") || k === input.dishId);
  const base = { catalogVersion: NUTRITION_CATALOG_VERSION, rulesVersion: PLATE_RULES_VERSION, demo, dropped };
  if (!dish) {
    const z = { est: ZERO, min: ZERO, max: ZERO };
    return { ok: false, error: "unknown_dish", dishId: input.dishId, size: input.size, selection: selection as PlateResult["selection"], total: z, rows: [], coverage: { complete: false, reasons: [] }, ...base };
  }
  const size: CatalogSize = dish.sizes[selection.size];
  const rows: Row[] = [];

  // 1) Resto del plato (derivado de la ficha una sola vez)
  const omitted = selection.omit ?? [];
  const coreList = coreEntries(dish.id, dish.carvable); const coreGone = coreList.filter((c) => omitted.includes(c.id)).length;
  const coreRow0 = rowOf("core", "core", `${dish.name}, ${SIZE_LABEL[size.size].toLowerCase()} (ficha de referencia)`, 1, "resto del plato", size.core, dish.tier.marginPct, `base_datos_nutricional_ecuador.md línea ${dish.provenance.lines[SIZES.indexOf(size.size)]}`);
  // Sin una parte del resto del plato no hay cifra exacta que restar: se muestra la parte proporcional con un rango honesto (de cero a la ficha completa).
  rows.push(coreGone > 0 ? { ...coreRow0, est: scale(coreRow0.est, (coreList.length - coreGone) / coreList.length), min: ZERO } : coreRow0);
  // 2) Componentes separados: cantidad FINAL (la de la ficha o la elegida)
  for (const id of dish.carvable) {
    const c = COMPONENTS[id]!; const q = omitted.includes(id) ? 0 : (selection.qty?.[id] ?? size.carved[id] ?? 0);
    if (q > 0) rows.push(rowOf("component", id, c.label, q, c.unit, scale(c.perUnit, q), c.marginPct, c.sourceRef));
  }
  // 3) Yapas y extras: se SUMAN, no sustituyen nada
  for (const [id, q] of Object.entries(selection.extra ?? {})) {
    const c = COMPONENTS[id]!; rows.push(rowOf("extra", id, `Yapa de ${c.label}`, q, c.unit, scale(c.perUnit, q), c.marginPct, c.sourceRef));
  }
  // 4) Sopa (solo en compatibles), independiente del tamaño
  const reasons: PartialReason[] = [];
  if (coreGone > 0) reasons.push("core_part_removed");
  if (selection.meal === "soup_and_second") {
    const s = selection.soup!;
    if (s.status === "selected") { const so = SOUPS.find((x) => x.id === s.id)!; rows.push(rowOf("soup", so.id, so.label, 1, so.unit, so.n, so.marginPct, so.sourceRef)); }
    else reasons.push("soup_unknown"); // hubo sopa pero no sabemos cuál: subtotal conocido, nunca cero inventado
  } else if (dish.soupCompatible && selection.meal === null) reasons.push("meal_unconfirmed");
  // 5) Bebida: el tamaño del plato no la escala
  const bev = selection.beverage!;
  if (bev.status === "selected") {
    const b = BEVERAGES.find((x) => x.id === bev.id)!; const q = bev.qty ?? 1;
    if (b.sweetener) { // el azúcar añadido es un componente aparte: la stevia lo sustituye, no lo borra
      rows.push(rowOf("beverage", `${b.id}:base`, `${b.label} (sin el azúcar añadido)`, q, b.unit, scale(b.n, q), b.marginPct, b.sourceRef));
      if (bev.stevia) rows.push(rowOf("beverage", `${b.id}:stevia`, "Stevia", q, "1 sobre", scale(b.sweetener.stevia, q), 0, b.sweetener.steviaNote));
      else rows.push(rowOf("beverage", `${b.id}:azucar`, "Azúcar añadida", q, "≈ 2 cucharadas", scale(b.sweetener.sugar, q), b.marginPct, b.sweetener.sugarNote));
    } else rows.push(rowOf("beverage", b.id, b.label, q, b.unit, scale(b.n, q), b.marginPct, b.sourceRef));
  } else if (bev.status === "unknown") reasons.push("beverage_unknown");
  else if (bev.status === "unset") reasons.push("beverage_unset");

  const sum = (pick: (r: Row) => Nutrients) => clamp0(rows.reduce((a, r) => add(a, pick(r)), ZERO));
  return {
    ok: true, dishId: dish.id, size: size.size, selection: selection as PlateResult["selection"], ...base,
    total: { est: sum((r) => r.est), min: sum((r) => r.min), max: sum((r) => r.max) },
    rows, coverage: { complete: reasons.length === 0, reasons },
  };
}

// ---------------- controles disponibles ----------------
export interface Control {
  id: string; kind: "component" | "extra";
  label: string; unit: string;
  /** Cantidad de la ficha, la actual y el máximo ofrecido. */
  default: number; current: number; max: number; step: number;
  /** Quitar o reducir: se oculta bajo D10 (NUT15). */
  canRemove: boolean; canAdd: boolean;
  note?: string;
}
export function plateControls(sel: PlateSelection, opts: { effects?: ProtectionEffects } = {}): { controls: Control[]; stevia: boolean } {
  const { selection, dish } = normalizeSelection(sel);
  if (!dish) return { controls: [], stevia: false };
  const size = dish.sizes[selection.size]; const reductiveOff = opts.effects?.suppressCalorieReduction === true;
  const controls: Control[] = [];
  for (const id of dish.carvable) {
    const c = COMPONENTS[id]!; const def = size.carved[id] ?? 0; const cur = selection.qty?.[id] ?? def;
    const max = def + c.yapaMax;
    controls.push({ id, kind: "component", label: c.label, unit: c.unit, default: def, current: cur, max, step: 1, canRemove: def > 0 && !reductiveOff, canAdd: cur < max });
  }
  for (const id of dish.yapaOnly) {
    const c = COMPONENTS[id]!; const cur = selection.extra?.[id] ?? 0;
    controls.push({ id, kind: "extra", label: c.label, unit: c.unit, default: 0, current: cur, max: c.yapaMax, step: 1, canRemove: false, canAdd: cur < c.yapaMax, note: `No separamos el ${c.label} de la referencia: solo puedes añadir yapa.` });
  }
  for (const e of dish.extras) {
    const c = COMPONENTS[e.component]!; const cur = selection.extra?.[e.component] ?? 0;
    controls.push({ id: e.component, kind: "extra", label: c.label, unit: c.unit, default: 0, current: cur, max: e.max, step: 1, canRemove: false, canAdd: cur < e.max });
  }
  const b = selection.beverage;
  return { controls, stevia: !reductiveOff && b?.status === "selected" && !!BEVERAGES.find((x) => x.id === b.id)?.sweetener };
}

/** v8: las partes que la persona puede quitar («Toca para quitar lo que no comiste»): el resto del plato por renglones y los componentes separados que trae el tamaño. */
export function plateParts(sel: PlateSelection): { id: string; label: string; removed: boolean }[] {
  const { selection, dish } = normalizeSelection(sel);
  if (!dish) return [];
  const size = dish.sizes[selection.size]; const omit = selection.omit ?? [];
  const out = coreEntries(dish.id, dish.carvable).map((c) => ({ id: c.id, label: c.label, removed: omit.includes(c.id) }));
  for (const id of dish.carvable) if ((size.carved[id] ?? 0) > 0) out.push({ id, label: COMPONENTS[id]!.label, removed: omit.includes(id) });
  return out;
}

// ---------------- vista: sin cifras bajo modo visual o D10 ----------------
export interface PlateView {
  numbersHidden: boolean; demo: boolean; coverage: PlateResult["coverage"]; dropped: Dropped[]; selection: PlateResult["selection"];
  dishId: string; size: SizeCode; catalogVersion: string; rulesVersion: string;
  /** Solo si las cifras son visibles. */
  total?: { est: Nutrients; min: Nutrients; max: Nutrients };
  rows: { kind: Row["kind"]; id: string; label: string; qty: number; unit: string; est?: Nutrients; min?: Nutrients; max?: Nutrients }[];
}
/**
 * NUT01/NUT15 y modo visual: las cifras se QUITAN aquí, en el servidor (ocultarlas solo en la interfaz no basta).
 * La respuesta no contiene ningún valor nutricional cuando `numbersHidden` es true.
 */
export function plateView(r: PlateResult, opts: { numbersVisible: boolean; effects?: ProtectionEffects }): PlateView {
  const hide = !opts.numbersVisible || opts.effects?.suppressCalorieReduction === true;
  const head = { numbersHidden: hide, demo: r.demo, coverage: r.coverage, dropped: r.dropped, selection: r.selection, dishId: r.dishId, size: r.size, catalogVersion: r.catalogVersion, rulesVersion: r.rulesVersion };
  if (hide) return { ...head, rows: r.rows.map(({ kind, id, label, qty, unit }) => ({ kind, id, label, qty, unit })) };
  return { ...head, total: r.total, rows: r.rows.map(({ kind, id, label, qty, unit, est, min, max }) => ({ kind, id, label, qty, unit, est, min, max })) };
}

// ---------------- micro-frases ----------------
export type MicroEvent =
  | { type: "saved"; unmodified?: boolean } | { type: "eaten" } | { type: "undo" } | { type: "size" }
  | { type: "beverage"; unknown?: boolean } | { type: "soup"; unknown?: boolean }
  | { type: "remove"; component: string } | { type: "extra"; component: string } | { type: "stevia" };
/** Del banco aprobado; determinista y sin llamar al modelo. Bajo D10 solo frases neutrales (sin relación con recortes). */
export function pickMicrocopy(ev: MicroEvent, opts: { effects?: ProtectionEffects } = {}): { key: string; text: string } {
  const key =
    ev.type === "saved" ? (ev.unmodified ? "save_unmodified" : "saved") : ev.type === "eaten" ? "eaten" : ev.type === "undo" ? "undo" : ev.type === "size" ? "size"
    : ev.type === "beverage" ? (ev.unknown ? "unknown" : "change_beverage") : ev.type === "soup" ? (ev.unknown ? "unknown" : "soup")
    : ev.type === "stevia" ? "stevia" : ev.type === "remove" ? (ev.component === "chifle" ? "remove_chifle" : ev.component === "pan" ? "remove_pan" : "change_side")
    : ev.component === "albacora" ? "extra_albacora" : "add_component";
  const m = MICROCOPY[key]!;
  if (opts.effects?.suppressSavingsCopy && !m.neutral) return { key: "save_unmodified", text: MICROCOPY.save_unmodified!.text };
  return { key: m.key, text: m.text };
}

// ---------------- reconocimiento de plato por texto ----------------
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
const SIZE_ALIASES: [RegExp, SizeCode][] = [
  [/\b(extra grande|extragrande|xl|hueca|doble|gigante)\b/, "XG"], [/\b(pequen[oa]|chic[oa]|mini)\b/, "P"],
  [/\b(grande)\b/, "G"], [/\b(regular|median[oa]|normal|estandar)\b/, "M"],
];
/** Alias ambiguos entre varios platos: se pide aclarar, no se elige. */
const AMBIGUOUS: Record<string, string[]> = {
  seco: ["seco_pollo", "seco_chivo"],
  // «almuerzo ejecutivo» sin segundo: se pregunta cuál fue (no se asume pollo).
  "almuerzo ejecutivo": ["ej_pollo_apanado", "ej_carne_asada", "ej_chuleta_frita"], "un ejecutivo": ["ej_pollo_apanado", "ej_carne_asada", "ej_chuleta_frita"],
  ejecutivo: ["ej_pollo_apanado", "ej_carne_asada", "ej_chuleta_frita"],
};
/** Platos comunes que todavía no tienen ficha: se dice con honestidad y se ofrece el más parecido. */
const UNSUPPORTED_DISHES: { alias: string; label: string; closest: string }[] = [
  { alias: "salchipapa", label: "Salchipapa", closest: "churrasco" }, { alias: "corviche", label: "Corviche", closest: "bolon" }, { alias: "bandera", label: "Bandera", closest: "guatita" },
  { alias: "fanesca", label: "Fanesca", closest: "menestra" }, { alias: "caldo de bola", label: "Caldo de bola", closest: "bolon" }, { alias: "humita", label: "Humita", closest: "bolon" },
  { alias: "tonga", label: "Tonga", closest: "seco_pollo" }, { alias: "empanada", label: "Empanada", closest: "llapingachos" }, { alias: "sanduche de chancho", label: "Sánduche de chancho", closest: "hornado" },
  { alias: "sanduche", label: "Sánduche", closest: "hornado" },
];

export type DishMatch =
  | { status: "matched"; dishId: string; size: SizeCode | null; assumption?: string }
  | { status: "ambiguous"; candidates: string[]; size: SizeCode | null }
  | { status: "variant_unsupported"; dishId: string; label: string }
  | { status: "none" };

/** El SERVIDOR reconoce el plato (sin tildes, por alias); no se confía en lo que diga el modelo. */
export function matchDish(text: string): DishMatch {
  const t = ` ${norm(text)} `;
  let size: SizeCode | null = null;
  for (const [re, s] of SIZE_ALIASES) if (re.test(t)) { size = s; break; }
  let best: { dish: CatalogDish; len: number } | null = null;
  for (const d of NUTRITION_DISHES) for (const a of d.aliases) {
    const na = norm(a); if (t.includes(` ${na} `) && (!best || na.length > best.len)) best = { dish: d, len: na.length };
  }
  if (best) {
    for (const v of best.dish.unsupportedVariants) if (t.includes(` ${norm(v.alias)} `)) return { status: "variant_unsupported", dishId: best.dish.id, label: v.label };
    return { status: "matched", dishId: best.dish.id, size, ...(best.dish.variant ? { assumption: best.dish.variant } : {}) };
  }
  for (const [alias, cands] of Object.entries(AMBIGUOUS)) if (t.includes(` ${alias} `)) return { status: "ambiguous", candidates: cands, size };
  for (const u of UNSUPPORTED_DISHES) if (t.includes(` ${norm(u.alias)} `)) return { status: "variant_unsupported", dishId: u.closest, label: u.label };
  return { status: "none" };
}

export { NUTRITION_CATALOG_VERSION };
