import { COMPONENTS } from "@ahu/content";
import type { Nutrients } from "@ahu/content";

/**
 * «Armar por partes»: el texto libre de la persona se separa en partes con reglas deterministas (el modelo nunca decide las partes).
 * Una parte conocida es un componente del catálogo; una desconocida se guarda SIN cifras («todavía no lo tengo») y se cuenta aparte.
 */
export interface PartMatch { raw: string; normalized: string; componentId: string | null }

/** Sinónimos → componente. Se comparan sin tildes y en minúsculas. */
const ALIASES: Record<string, string[]> = {
  arroz: ["arroz", "arroz blanco"],
  menestra: ["menestra", "lenteja", "lentejas", "frejol", "frejoles", "fréjol", "fréjoles", "garbanzo", "garbanzos"],
  maduro: ["maduro", "maduros", "platano maduro", "maduro frito"],
  patacon: ["patacon", "patacones", "patacón"],
  aguacate: ["aguacate", "palta"],
  huevo: ["huevo", "huevos", "huevo frito", "huevos fritos"],
  huevoduro: ["huevo duro", "huevo cocido", "huevos duros"],
  queso: ["queso", "queso fresco"],
  pan: ["pan", "pan de agua", "pan de sal"],
  albacora: ["albacora", "atun", "atún"],
  pollo: ["pollo", "pechuga", "pechuga de pollo", "pollo a la plancha", "pollo asado a la plancha"],
  pollo_apanado: ["pollo apanado", "pollo frito", "pollo broaster", "milanesa de pollo"],
  pollo_seco: ["seco de pollo", "pollo en seco", "pollo guisado"],
  pollo_asado: ["pollo asado", "pollo al horno", "pollo a la brasa"],
  carne: ["carne", "carne asada", "carne a la plancha", "bistec", "churrasco"],
  carne_frita: ["carne frita", "bistec apanado", "milanesa de res"],
  carne_seca: ["carne en seco", "seco de carne", "carne guisada"],
  chuleta_frita: ["chuleta", "chuleta frita", "chuleta de cerdo"],
  chuleta_plancha: ["chuleta a la plancha", "chuleta asada"],
  chifle: ["chifle", "chifles"],
};

export const norm = (s: string): string =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();

const ALIAS_INDEX: [string, string][] = Object.entries(ALIASES)
  .flatMap(([id, list]) => list.map((a): [string, string] => [norm(a), id]))
  .sort((a, b) => b[0].length - a[0].length); // primero la frase más larga: «pollo apanado» antes que «pollo»

const STOP = new Set(["con", "y", "e", "mas", "más", "de", "del", "la", "el", "un", "una", "unos", "unas", "al", "en", "su", "sin", "ni", "mi"]);

/** Separa «arroz con menestra y pollo apanado» en partes. «sin X» quita X. */
export function analyzeParts(text: string): PartMatch[] {
  const chunks = text.split(/,|;|\+|\by\b|\bcon\b|\bmas\b|\bmás\b|\bademas\b/gi).map((c) => c.trim()).filter(Boolean);
  const out: PartMatch[] = [];
  for (const raw of chunks) {
    const chunk = raw.split(/\bsin\b/i)[0]!.trim(); // lo que va después de «sin» no se cuenta
    const n = norm(chunk);
    if (!n || /^sin\b/.test(n)) continue; // lo que NO lleva no se cuenta
    // Primero un alias que cubra todo el trozo (o casi todo); luego se intenta con las palabras sueltas.
    const hit = ALIAS_INDEX.find(([a]) => n === a || n.includes(a));
    if (hit && (n === hit[0] || n.split(" ").length <= hit[0].split(" ").length + 2)) { if (!out.some((p) => p.componentId === hit[1])) out.push({ raw: chunk, normalized: hit[0], componentId: hit[1] }); continue; }
    const words = n.split(" ").filter((w) => !STOP.has(w) && w.length > 1);
    if (words.length === 0) continue;
    const name = words.join(" ").slice(0, 40);
    if (!out.some((p) => p.normalized === name)) out.push({ raw: chunk, normalized: name, componentId: null });
  }
  return out;
}

/** Cantidades que se ofrecen por parte: ½ · 1 · más (hasta yapaMax + 1). Cambian el cálculo de verdad. */
export function qtyOptions(componentId: string): { qty: number; label: string }[] {
  const c = COMPONENTS[componentId];
  if (!c) return [];
  const max = Math.max(1, (c.yapaMax ?? 1) + 1);
  const opts = [{ qty: 0.5, label: "Poco (la mitad)" }, { qty: 1, label: "Normal" }];
  for (let q = 2; q <= max; q++) opts.push({ qty: q, label: q === 2 ? "Más (el doble)" : `${q} porciones` });
  return opts;
}

export interface PartsResult {
  rows: { id: string; label: string; unit: string; qty: number; est: Nutrients; min: Nutrients; max: Nutrients }[];
  total: { est: Nutrients; min: Nutrients; max: Nutrients };
  /** Partes sin datos: no suman nada y el registro queda parcial. */
  unknown: string[];
  complete: boolean;
}
const ZERO: Nutrients = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
const add = (a: Nutrients, b: Nutrients): Nutrients => ({ kcal: a.kcal + b.kcal, protein_g: a.protein_g + b.protein_g, carbs_g: a.carbs_g + b.carbs_g, fat_g: a.fat_g + b.fat_g });
const mul = (n: Nutrients, k: number): Nutrients => ({ kcal: n.kcal * k, protein_g: n.protein_g * k, carbs_g: n.carbs_g * k, fat_g: n.fat_g * k });

/** Suma componentes reales × cantidad, con el mismo margen del catálogo. Una parte desconocida NO suma cifras. */
export function computeParts(parts: { id: string; qty: number }[], unknown: string[] = []): PartsResult {
  const rows: PartsResult["rows"] = [];
  let est = ZERO; let min = ZERO; let max = ZERO;
  for (const p of parts) {
    const c = COMPONENTS[p.id];
    if (!c || !(p.qty > 0) || p.qty > 6) continue;
    const e = mul(c.perUnit, p.qty); const lo = mul(e, 1 - c.marginPct / 100); const hi = mul(e, 1 + c.marginPct / 100);
    rows.push({ id: c.id, label: c.label, unit: c.unit, qty: p.qty, est: e, min: lo, max: hi });
    est = add(est, e); min = add(min, lo); max = add(max, hi);
  }
  return { rows, total: { est, min, max }, unknown, complete: unknown.length === 0 && rows.length > 0 };
}

/** Familia de la mano de cada componente real (la menestra es legumbre: cuenta como carbohidrato con proteína, sin doble conteo). */
export const HAND_OF: Record<string, "palma" | "puño" | "pulgar"> = {
  pollo: "palma", pollo_apanado: "palma", pollo_seco: "palma", pollo_asado: "palma", carne: "palma", carne_frita: "palma", carne_seca: "palma",
  chuleta_frita: "palma", chuleta_plancha: "palma", huevo: "palma", huevoduro: "palma", queso: "palma", albacora: "palma",
  arroz: "puño", maduro: "puño", patacon: "puño", chifle: "puño", pan: "puño", menestra: "puño",
  aguacate: "pulgar",
};


