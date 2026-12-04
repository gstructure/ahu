import { ECUADOR_DEFS, EJECUTIVO_DEFS, EJECUTIVO_SEGUNDOS, type EjecutivoMeta } from "./composed";
import type { SizeCode } from "./types";

/**
 * Curación MANUAL a partir de la descripción de cada fila de la base («1 taza arroz», «2 patacones»…).
 * Las cantidades están en la unidad del componente (ver components.ts). Las interpretaciones dudosas se anotan en `notes`.
 * Esto es lo que el revisor debe confirmar; el catálogo decide después cuáles componentes se pueden separar sin
 * incoherencias (catalog.ts). La parrillada y los platos de almuerzo ejecutivo no tienen fila en la base: se componen en composed.ts.
 */
export interface DishCuration {
  id: string; mdId: number; name: string; variant?: string; tag: string;
  aliases: string[];
  /** Variantes reconocidas por alias que NO tienen ficha propia: se pide aclarar, no se improvisa. */
  unsupportedVariants?: { alias: string; label: string }[];
  /** Solo los secos, la guatita y el arroz con menestra admiten «sopa + segundo» (Doc 01 §9). */
  soupCompatible: boolean;
  /** Margen asumido según el tipo de plato (regla del archivo delta). */
  tier: { marginPct: number; basis: "listed" | "inferred"; label: string };
  qty: Partial<Record<string, Record<SizeCode, number>>>;
  /** Extras que se ofrecen aunque el plato no los incluya (Doc 01: Extra albacora). */
  extras?: { component: string; max: number }[];
  notes?: string[];
  /** Almuerzo ejecutivo: segundo y preparación. Estos platos no salen en la lista general; se eligen en 4 toques desde «Almuerzo ejecutivo». */
  ejecutivo?: EjecutivoMeta;
}
const q = (p: number, m: number, g: number, xg: number): Record<SizeCode, number> => ({ P: p, M: m, G: g, XG: xg });
const TRAD = { marginPct: 12, basis: "listed" as const, label: "Plato típico preparado (12 %)" };
const TRAD_INF = { marginPct: 12, basis: "inferred" as const, label: "Plato típico preparado (12 %, inferido)" };

const NOTE_SALAD = "La ensalada acompaña sin sumar energía: no hay dato auditado y su aporte es pequeño.";
const COMP = (id: string, mdId: number, name: string, tag: string, aliases: string[], qty: DishCuration["qty"], soup: boolean, extra: Partial<DishCuration> = {}): DishCuration =>
  ({ id, mdId, name, tag, aliases, soupCompatible: soup, tier: TRAD_INF, qty, notes: ["Plato compuesto de componentes auditados; sin fila propia en la base. En revisión.", ...(extra.notes ?? [])], ...(extra.unsupportedVariants ? { unsupportedVariants: extra.unsupportedVariants } : {}), ...(extra.extras ? { extras: extra.extras } : {}) });

const PREP_WORDS: Record<string, string[]> = { fried: [" apanado", " apanada", " frito", " frita"], stew: [" en seco", " seco"], grilled: [" asado", " asada"], plancha: [" a la plancha"] };
const DEFAULT_PREP: Record<string, string> = { pollo: "fried", carne: "grilled", chuleta: "fried" }; // la preparación más común donde se compra
/** Nueve platos de «almuerzo ejecutivo» (segundo × preparación), con datos derivados pendientes de revisión. */
const EJECUTIVO_CURATION: DishCuration[] = EJECUTIVO_DEFS.map((d) => {
  const sg = EJECUTIVO_SEGUNDOS.find((x) => x.segundo === d.meta.segundo)!;
  const pr = sg.preps.find((x) => x.prep === d.meta.prep)!;
  const isDefault = DEFAULT_PREP[d.meta.segundo] === d.meta.prep;
  const stems = [`ejecutivo de ${d.meta.segundo}`, `almuerzo ejecutivo de ${d.meta.segundo}`, `ejecutivo con ${d.meta.segundo}`, `almuerzo ejecutivo con ${d.meta.segundo}`];
  const aliases = [...stems.flatMap((st) => PREP_WORDS[d.meta.prep]!.map((w) => st + w)), ...(isDefault ? stems : []), ...PREP_WORDS[d.meta.prep]!.map((w) => `${d.meta.segundo}${w}`)].filter((x, i, arr) => arr.indexOf(x) === i);
  return {
    ...COMP(d.id, d.mdId, `Almuerzo ejecutivo · ${pr.name}`, "Almuerzo", aliases, { arroz: q(1, 2, 3, 4), menestra: q(1, 2, 2, 3), maduro: q(0, 1, 1, 2) }, true, {
      notes: [NOTE_SALAD, `Preparación «${pr.name}»: el dato de la proteína es derivado (ver componentes de la v3); en revisión.`],
      ...(d.meta.segundo === "pollo" && isDefault ? { unsupportedVariants: [{ alias: "pescado", label: "Pescado frito" }] } : {}),
    }),
    ejecutivo: d.meta,
    ...(d.meta.segundo === "pollo" && isDefault ? { aliases: [...aliases, "ejecutivo de pescado", "almuerzo ejecutivo de pescado"] } : {}),
  };
});

const ECUADOR_ALIASES: Record<string, string[]> = {
  bolon_chicharron: ["bolon de chicharron", "bolon con chicharron"], bolon_mixto: ["bolon mixto", "bolon de queso y chicharron"],
  caldo_salchicha: ["caldo de salchicha", "caldo salchicha"], pastel_carne: ["pastel de carne", "pasteles de carne"],
  empanada_verde: ["empanada de verde", "empanadas de verde"], empanada_viento: ["empanada de viento", "empanadas de viento"],
  tortilla_verde: ["tortilla de verde", "tortillas de verde"],
};
const ECUADOR_CURATION: DishCuration[] = ECUADOR_DEFS.map((d) => COMP(d.id, d.mdId, d.name, d.id.startsWith("bolon") ? "Desayuno" : "Almuerzo en la oficina", ECUADOR_ALIASES[d.id] ?? [], {}, false, { notes: ["Preparación más común donde se compra; datos derivados, en revisión."] }));

export const DISH_CURATION: readonly DishCuration[] = [
  ...EJECUTIVO_CURATION,
  COMP("arroz_con_pollo", 103, "Arroz con pollo", "Almuerzo", ["arroz con pollo"], { arroz: q(2, 3, 4, 5), maduro: q(0, 1, 1, 1) }, false),
  COMP("pollo_asado", 104, "Pollo asado con arroz y maduro", "Almuerzo", ["pollo asado", "pollo a la brasa", "pollo al horno", "pollo broaster", "broaster"], { arroz: q(1, 1, 2, 2), maduro: q(0, 1, 1, 2) }, false,
    { unsupportedVariants: [{ alias: "broaster", label: "Pollo broaster (frito)" }], notes: ["El pollo broaster es frito: no usa estos datos."] }),
  COMP("parrillada", 105, "Parrillada individual", "Fin de semana", ["parrillada", "parrillada individual", "parrilla"], { arroz: q(1, 2, 3, 4), maduro: q(0, 1, 2, 2) }, false,
    { notes: ["Carne de res y pollo con arroz y maduro. Chorizo, morcilla y chinchulín no suman: no tienen dato auditado."] }),
  { id: "bolon", mdId: 1, name: "Bolón de queso", variant: "De queso. El de chicharrón y el mixto tienen su propia ficha.", tag: "Desayuno",
    aliases: ["bolon", "bolon de verde", "bolon de queso", "bolon con queso"],     soupCompatible: false, tier: TRAD, qty: {}, extras: [{ component: "huevoduro", max: 2 }] },
  { id: "tigrillo", mdId: 2, name: "Tigrillo", tag: "Desayuno", aliases: ["tigrillo", "tigrillo de verde"], soupCompatible: false, tier: TRAD,
    qty: { huevo: q(0.75, 1, 1, 2), queso: q(0, 0, 1, 0) }, notes: ["Pequeña: «1 huevo pequeño» ≈ 0,75 de un huevo frito (interpretación)."] },
  { id: "encebollado", mdId: 3, name: "Encebollado", tag: "Desayuno", aliases: ["encebollado", "encebollado de albacora"], soupCompatible: false, tier: TRAD,
    qty: { chifle: q(0.5, 1, 1, 1), pan: q(0, 0, 0, 1) }, extras: [{ component: "albacora", max: 2 }], notes: ["Grande y Extra grande añaden canguil (sin datos propios): queda dentro del resto del plato."] },
  { id: "seco_pollo", mdId: 25, name: "Seco de pollo", tag: "Almuerzo", aliases: ["seco de pollo", "seco pollo"], soupCompatible: true, tier: TRAD,
    qty: { arroz: q(1, 2, 3, 4), maduro: q(0.67, 1, 2, 2), aguacate: q(0, 1, 1, 0) }, notes: ["«2 tajadas de maduro» ≈ 0,67 de ½ maduro; «maduro» sin cantidad (Extra grande) = 1 maduro entero (interpretación)."] },
  { id: "seco_chivo", mdId: 26, name: "Seco de chivo", tag: "Almuerzo", aliases: ["seco de chivo", "seco chivo", "chivo"], soupCompatible: true, tier: TRAD,
    qty: { arroz: q(1, 2, 3, 4), maduro: q(0.67, 1, 2, 2), aguacate: q(0, 0, 0, 1) } },
  { id: "guatita", mdId: 27, name: "Guatita", tag: "Almuerzo", aliases: ["guatita", "guatita con arroz"], soupCompatible: true, tier: TRAD,
    qty: { arroz: q(1, 2, 3, 4), maduro: q(0.67, 1, 2, 2), aguacate: q(0, 1, 1, 0), huevoduro: q(0, 0, 0, 1) } },
  { id: "menestra", mdId: 28, name: "Arroz con menestra y carne asada", tag: "Almuerzo", aliases: ["arroz con menestra", "menestra", "menestra con carne", "arroz con menestra y carne", "menestra y carne asada"], soupCompatible: true, tier: TRAD,
    qty: { arroz: q(1, 2, 3, 4), menestra: q(1, 1.5, 2, 2.5), patacon: q(1, 2, 3, 4) }, notes: ["«½ taza de menestra» se toma como 1 unidad de ½ cucharón (equivalencia a confirmar)."] },
  { id: "ceviche", mdId: 29, name: "Ceviche de camarón", tag: "Almuerzo · fin de semana", aliases: ["ceviche", "ceviche de camaron"], soupCompatible: false, tier: TRAD,
    qty: { chifle: q(0, 1, 1, 1), arroz: q(0, 0, 1, 2) }, notes: ["El canguil no tiene datos propios: queda dentro del resto del plato."] },
  { id: "encocado", mdId: 30, name: "Encocado de pescado", variant: "De pescado. El de camarón necesita su propia ficha.", tag: "Almuerzo", aliases: ["encocado", "encocado de pescado"],
    unsupportedVariants: [{ alias: "camaron", label: "Encocado de camarón" }], soupCompatible: false, tier: TRAD_INF,
    qty: { arroz: q(1, 2, 3, 4), patacon: q(1, 2, 3, 4) } },
  { id: "cazuela", mdId: 38, name: "Cazuela de pescado o mariscos", variant: "Referencia: masa de verde con maní y albacora o camarón.", tag: "Almuerzo", aliases: ["cazuela", "cazuela de pescado", "cazuela de mariscos"], soupCompatible: false, tier: TRAD,
    qty: { arroz: q(0, 1, 2, 3), patacon: q(0, 0, 1, 0), chifle: q(0, 0, 0, 1) } },
  { id: "hornado", mdId: 33, name: "Hornado", tag: "Fin de semana", aliases: ["hornado", "hornado de chancho"], soupCompatible: false,
    tier: { marginPct: 15, basis: "listed", label: "Fritura/horno de alta variación (15 %)" },
    qty: { aguacate: q(0, 1, 1, 0), maduro: q(0, 0, 1, 1) }, notes: ["«maduro» sin cantidad = ½ maduro (interpretación). Mote y llapingachos no tienen datos propios: quedan dentro del resto del plato."] },
  { id: "churrasco", mdId: 32, name: "Churrasco", variant: "Carne asada con arroz, papas fritas, huevo y aguacate.", tag: "Fin de semana",
    aliases: ["churrasco", "carne asada con arroz", "carnes asadas"], soupCompatible: false, tier: TRAD_INF,
    qty: { arroz: q(1, 2, 3, 4), huevo: q(1, 1, 1, 2), aguacate: q(0, 1, 0, 0), maduro: q(0, 0, 1, 1) }, notes: ["«maduro» sin cantidad = ½ maduro (interpretación). Las papas fritas no tienen datos propios: quedan dentro del resto del plato."] },
  { id: "chaulafan", mdId: 31, name: "Chaulafán", tag: "Almuerzo", aliases: ["chaulafan", "chaulafan de pollo", "arroz chino"], soupCompatible: false, tier: TRAD_INF, qty: {}, notes: ["Ficha de la base (arroz con carnes y maduro): sin componentes separados."] },
  { id: "fritada", mdId: 34, name: "Fritada", tag: "Fin de semana", aliases: ["fritada", "fritada con mote"], soupCompatible: false, tier: { marginPct: 15, basis: "listed", label: "Fritura de alta variación (15 %)" }, qty: {}, notes: ["Ficha de la base: mote, choclo, papas y maduro quedan dentro del plato."] },
  { id: "llapingachos", mdId: 35, name: "Llapingachos con chorizo y huevo", tag: "Almuerzo", aliases: ["llapingachos", "llapingacho", "llapingachos con chorizo"], soupCompatible: false, tier: TRAD_INF, qty: {}, notes: ["Ficha de la base: sin componentes separados."] },
  // v6: platos de la vida real de Ecuador al final: la guía muestra los primeros del catálogo y no deben cambiar.
  ...ECUADOR_CURATION,
];
