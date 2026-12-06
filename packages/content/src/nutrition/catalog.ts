import { AUDIT_SOURCE, DISH_CITATIONS, ADJUSTED_ITEMS, type Citation } from "./audit.generated";
import { MD_DISHES, MD_SOURCE } from "./data.generated";
import { COMPOSED_CITATION, COMPOSED_DEFS, COMPOSED_MD, isComposed } from "./composed";
import { CARVE_ORDER, COMPONENTS } from "./components";
import { DISH_CURATION, type DishCuration } from "./curation";
import { NUTRITION_REVIEW } from "./review";
import { SIZES, SIZE_LABEL, type Nutrients, type NutritionReview, type SizeCode } from "./types";

/**
 * Catálogo DERIVADO (puro, sin E/S). Para cada ficha:
 *   reference (fila de la base) = core (resto del plato) + Σ componentes separados × cantidad
 * `core` se calcula UNA vez aquí. Después, todo cálculo usa cantidades finales; nunca se restan deltas (Doc 06 §8.3).
 *
 * Un componente solo se SEPARA (se puede quitar) si, tras separarlo, el resto del plato sigue siendo coherente en los
 * 4 tamaños: macros ≥ 0 y al menos 35 % de la energía de la ficha. Si no, queda dentro del resto del plato y solo se
 * ofrece «yapa» (sumar). Así no se mezclan dos fuentes incompatibles (ver `inconsistencies`).
 */
export const CORE_MIN_SHARE = 0.35;

export interface CatalogSize {
  size: SizeCode; label: string; visual: string;
  reference: Nutrients; fiber_g: number;
  /** Resto del plato (derivado: referencia − componentes separados). */
  core: Nutrients;
  /** Cantidad por defecto de cada componente SEPARADO. */
  carved: Record<string, number>;
  /** Cantidad que la descripción sugiere para componentes NO separados (informativo para el revisor). */
  describedButNotCarved: Record<string, number>;
  flags: { atwaterDiff: number };
  /** Peso o volumen total de la porción (g o ml). R-01: todo plato lo declara; los compuestos suman el de sus componentes. */
  weightG: number | null;
  weightState: "listo_para_consumir";
  /** Compuesto o derivado: sin fila auditada propia. */
  provisional: boolean;
}
export interface CatalogDish {
  id: string; mdId: number; name: string; variant?: string; /** Categoría interna (no se muestra: v7 quitó las etiquetas de momento y lugar). */ tag: string; aliases: string[];
  unsupportedVariants: { alias: string; label: string }[];
  soupCompatible: boolean; base: string;
  tier: DishCuration["tier"];
  /** Almuerzo ejecutivo: segundo y preparación (el plato no sale en la lista general). */
  ejecutivo?: import("./composed").EjecutivoMeta;
  /** Separables (sin/yapa) y no separables (solo yapa). */
  carvable: string[]; yapaOnly: string[];
  extras: { component: string; max: number }[];
  sizes: Record<SizeCode, CatalogSize>;
  provenance: { file: string; sha256: string; auditedFile: string; auditedSha256: string; lines: number[] };
  review: NutritionReview;
  notes: string[];
  /** Cita del proveedor para el plato (receta/composición; no es un código de alimento). */
  citation: Citation;
  /** kcal Regular antes del ajuste del proveedor (null si no fue ajustado). */
  adjustedFromKcalM: number | null;
}
/** Cierto si el resto del plato (kcal) no crece de un tamaño al siguiente: la curación o los datos son sospechosos. */
export const coreNotMonotonic = (d: CatalogDish): boolean => SIZES.slice(1).some((s, i) => d.sizes[s].core.kcal < d.sizes[SIZES[i]!].core.kcal);

/** Fichas donde la descripción implica más ingrediente del que cabe en el total (los dos archivos no son compatibles). */
export interface Inconsistency { dish: string; component: string; reason: string }

const sub = (a: Nutrients, b: Nutrients, k = 1): Nutrients => ({ kcal: a.kcal - b.kcal * k, protein_g: a.protein_g - b.protein_g * k, carbs_g: a.carbs_g - b.carbs_g * k, fat_g: a.fat_g - b.fat_g * k });
const coherent = (core: Nutrients, ref: Nutrients, composed = false) => core.kcal >= (composed ? 0 : CORE_MIN_SHARE * ref.kcal) && core.protein_g >= -1e-9 && core.carbs_g >= -1e-9 && core.fat_g >= -1e-9;

function build(): { dishes: CatalogDish[]; inconsistencies: Inconsistency[] } {
  const inconsistencies: Inconsistency[] = [];
  const dishes = DISH_CURATION.map((cur): CatalogDish => {
    const composed = isComposed(cur.mdId);
    const md = (composed ? COMPOSED_MD[cur.mdId] : MD_DISHES[cur.mdId])!;
    const ref = (s: SizeCode): Nutrients => { const x = md.sizes[s]; return { kcal: x.kcal, protein_g: x.protein_g, carbs_g: x.carbs_g, fat_g: x.fat_g }; };
    const described = Object.keys(cur.qty);
    const carved: string[] = [];
    for (const id of CARVE_ORDER) {
      if (!described.includes(id)) continue;
      const trial = [...carved, id];
      const ok = SIZES.every((s) => {
        let core = ref(s);
        for (const cid of trial) core = sub(core, COMPONENTS[cid]!.perUnit, cur.qty[cid]?.[s] ?? 0);
        return coherent(core, ref(s), composed);
      });
      if (ok) carved.push(id);
      else inconsistencies.push({ dish: cur.id, component: id, reason: "al separarlo, el resto del plato queda con macros negativos o menos del 35 % de la energía en algún tamaño: la descripción de la ficha y los valores del componente no son compatibles" });
    }
    const sizes = Object.fromEntries(SIZES.map((s) => {
      const x = md.sizes[s];
      let core = ref(s); const cq: Record<string, number> = {}; const dnc: Record<string, number> = {};
      for (const id of described) {
        const q = cur.qty[id]?.[s] ?? 0;
        if (carved.includes(id)) { core = sub(core, COMPONENTS[id]!.perUnit, q); cq[id] = q; } else if (q > 0) dnc[id] = q;
      }
      const weightG = composed
        ? (() => { const def = COMPOSED_DEFS.find((d) => d.mdId === cur.mdId); return def ? Math.round(Object.entries(def.parts).reduce((a, [cid, q]) => a + ((COMPONENTS[cid]?.weightG ?? COMPONENTS[cid]?.volumeMl ?? 0) * q[SIZES.indexOf(s)]!), 0)) : null; })()
        : (() => { const m = /^(\d+(?:[.,]\d+)?)\s*(?:g|ml)\b/i.exec(x.visual); return m ? Number(m[1]!.replace(",", ".")) : null; })();
      const cs: CatalogSize = {
        size: s, label: SIZE_LABEL[s], visual: x.visual, reference: ref(s), fiber_g: x.fiber_g,
        core: { ...core }, // precisión completa: la identidad resto + componentes = ficha debe cumplirse exactamente
        carved: cq, describedButNotCarved: dnc,
        flags: { atwaterDiff: Math.round((4 * x.protein_g + 4 * x.carbs_g + 9 * x.fat_g - x.kcal) * 10) / 10 },
        weightG, weightState: "listo_para_consumir", provisional: composed,
      };
      return [s, cs];
    })) as Record<SizeCode, CatalogSize>;
    return {
      id: cur.id, mdId: cur.mdId, name: cur.name, ...(cur.variant ? { variant: cur.variant } : {}), tag: cur.tag, aliases: cur.aliases,
      unsupportedVariants: cur.unsupportedVariants ?? [], soupCompatible: cur.soupCompatible, base: md.base, tier: cur.tier,
      ...(cur.ejecutivo ? { ejecutivo: cur.ejecutivo } : {}), carvable: carved, yapaOnly: described.filter((d) => !carved.includes(d)), extras: cur.extras ?? [], sizes,
      provenance: { file: composed ? "composed.ts (componentes de la base auditada)" : MD_SOURCE.file, sha256: MD_SOURCE.sha256, auditedFile: AUDIT_SOURCE.file, auditedSha256: AUDIT_SOURCE.sha256, lines: SIZES.map((s) => md.sizes[s].line) },
      review: NUTRITION_REVIEW[cur.id]!, notes: cur.notes ?? [],
      citation: (composed ? COMPOSED_CITATION : DISH_CITATIONS[cur.mdId])!, adjustedFromKcalM: (ADJUSTED_ITEMS as { type: string; id: number; prev_kcal_M: number }[]).find((a) => a.type === "dish" && a.id === cur.mdId)?.prev_kcal_M ?? null,
    };
  });
  return { dishes, inconsistencies };
}

const BUILT = build();
export const NUTRITION_DISHES: readonly CatalogDish[] = BUILT.dishes;
export const NUTRITION_INCONSISTENCIES: readonly Inconsistency[] = BUILT.inconsistencies;
export const dishById = (id: string): CatalogDish | undefined => NUTRITION_DISHES.find((d) => d.id === id);
/** Versión del catálogo: cambia con cualquier cambio de datos o de curación. Se guarda en cada plato registrado. */
export const NUTRITION_CATALOG_VERSION = `nut-3+${MD_SOURCE.sha256.slice(0, 8)}+${AUDIT_SOURCE.sha256.slice(0, 8)}`;
