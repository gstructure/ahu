import { COMPONENTS, DISH_HINTS, HAND_PER_UNIT, PART_QUESTIONS, SHORT_LABEL } from "@ahu/content";
import type { Nutrients } from "@ahu/content";

/**
 * «Armar por partes»: el texto libre de la persona se separa en partes con reglas deterministas (el modelo nunca decide las partes).
 * Una parte conocida es un componente del catálogo; una desconocida se guarda SIN cifras («todavía no lo tengo») y se cuenta aparte.
 */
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
  albacora_aceite: ["atun en aceite", "albacora en aceite"],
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
  ensalada: ["ensalada", "ensaladas", "lechuga", "tomate"],
  chancho: ["chancho", "cerdo", "pernil"],
  chicharron: ["chicharron", "chicharrones"],
  curtido: ["curtido", "encurtido"],
  caldo_salchicha: ["caldo de salchicha", "caldo salchicha"],
  pastel_carne: ["pastel de carne", "pasteles de carne", "pastel", "pasteles"],
  empanada_verde: ["empanada de verde", "empanadas de verde"],
  empanada_viento: ["empanada de viento", "empanadas de viento", "empanada", "empanadas"],
  tortilla_verde: ["tortilla de verde", "tortillas de verde", "tortilla"],
  encebollado: ["encebollado", "encebollado de albacora"],
  cerveza: ["cerveza", "cervezas", "chela", "chelas"],
  trago: ["trago", "tragos", "licor", "aguardiente", "ron", "whisky", "vino"],
  cola: ["cola", "gaseosa", "coca cola"],
  cola_355: ["cola 355", "cola 355 ml", "cola de 355 ml", "cola de 355"],
  cola_500: ["cola 500", "cola 500 ml", "cola de 500 ml", "cola de 500", "cola grande"],
  chorizo: ["chorizo", "chorizos"], morcilla: ["morcilla", "morcillas"], chinchulin: ["chinchulin", "chinchulines"],
  cola_zero: ["cola zero", "cola light", "cola sin azucar"],
};
/** Platos con más de una parte que se escriben en una sola frase: «bolón mixto» = verde majado + queso + chicharrón. */
const EXPANSIONS: Record<string, string[]> = {
  "bolon mixto": ["verde_majado", "queso", "chicharron"], "bolon de queso y chicharron": ["verde_majado", "queso", "chicharron"],
  "bolon de chicharron": ["verde_majado", "chicharron"], "bolon con chicharron": ["verde_majado", "chicharron"],
  "bolon de queso": ["verde_majado", "queso"], "bolon con queso": ["verde_majado", "queso"], bolon: ["verde_majado", "queso"], bolones: ["verde_majado", "queso"],
};

export const norm = (s: string): string =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();

type Phrase = { tokens: string[]; ids: string[] };
const PHRASES: Phrase[] = [
  ...Object.entries(ALIASES).flatMap(([id, list]) => list.map((a): Phrase => ({ tokens: norm(a).split(" "), ids: [id] }))),
  ...Object.entries(EXPANSIONS).map(([a, ids]): Phrase => ({ tokens: a.split(" "), ids })),
].sort((a, b) => b.tokens.length - a.tokens.length); // primero la frase más larga: «pollo apanado» antes que «pollo»

const STOP = new Set(["con", "y", "e", "mas", "más", "de", "del", "la", "el", "los", "las", "un", "una", "unos", "unas", "al", "en", "su", "sin", "ni", "mi", "a", "o", "para"]);
/** Palabras de tamaño o cantidad: se leen y no estorban, pero tampoco son una parte. */
const IGNORABLE = new Set(["poco", "poca", "mucho", "mucha", "bien", "medio", "media", "grande", "pequeno", "pequena", "normal", "bastante", "extra", "simple", "dos", "tres", "cuatro", "otro", "otra", "rico", "rica", "casero", "casera"]);

/** Palabras de preparación: cambian la parte (pollo + frito = pollo apanado), no se descartan. */
const PREP_SWAP: Record<string, Record<string, string>> = {
  pollo: { frito: "pollo_apanado", frita: "pollo_apanado", apanado: "pollo_apanado", apanada: "pollo_apanado", asado: "pollo_asado", asada: "pollo_asado", seco: "pollo_seco", guisado: "pollo_seco", plancha: "pollo" },
  carne: { frito: "carne_frita", frita: "carne_frita", apanada: "carne_frita", apanado: "carne_frita", seco: "carne_seca", seca: "carne_seca", guisada: "carne_seca", asada: "carne", asado: "carne", plancha: "carne" },
  chuleta_frita: { plancha: "chuleta_plancha", asada: "chuleta_plancha", asado: "chuleta_plancha" },
};
const PREP_WORDS = new Set(Object.values(PREP_SWAP).flatMap((m) => Object.keys(m)));

export interface PartMatch {
  raw: string; normalized: string; componentId: string | null;
  /** known: parte del catálogo · maybe: se parece a partes que sí tenemos (se pregunta) · unknown: todavía no la tenemos (se guarda sin cifras). */
  status: "known" | "maybe" | "unknown";
  /** Cómo se leyó: «en aceite», «sin azúcar»… Cambia la parte o queda anotado; nunca se descarta en silencio. */
  mods: string[];
  /** maybe: hasta tres partes parecidas. */
  options?: { id: string; label: string }[];
  /** unknown: partes que sí tenemos con las que se podría armar. */
  suggest?: { name: string; parts: string[] };
}

const lev = (a: string, b: string): number => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length]![b.length]!;
};
/** Partes que se parecen a un fragmento desconocido (una letra de diferencia en palabras cortas, dos en largas). Hasta tres. */
function similar(fragment: string): string[] {
  const words = fragment.split(" ").filter((w) => w.length >= 4);
  const scored = new Map<string, number>();
  for (const ph of PHRASES) for (const id of ph.ids) for (const t of ph.tokens) {
    if (t.length < 4) continue;
    for (const w of words) { const dist = lev(w, t); if (dist >= 1 && dist <= (t.length >= 7 ? 2 : 1)) scored.set(id, Math.min(scored.get(id) ?? 9, dist)); }
  }
  return [...scored.entries()].sort((a, b) => a[1] - b[1]).slice(0, 3).map(([id]) => id);
}

/**
 * Separa «arroz con menestra y pollo apanado» en partes. Ninguna palabra se pierde: cada fragmento termina en una de tres filas
 * (conocida, «¿qué quisiste decir?» o «todavía no lo tengo»). «sin X» quita X si X es una parte; si no, queda anotado en la fila.
 */
export function analyzeParts(text: string): PartMatch[] {
  const chunks = text.split(/,|;|\+|\by\b|\bcon\b|\bmas\b|\bmás\b|\bademas\b/gi).map((c) => c.trim()).filter(Boolean);
  const out: PartMatch[] = [];
  const known = (id: string, raw: string, mods: string[]) => { if (!out.some((p) => p.componentId === id)) out.push({ raw, normalized: id, componentId: id, status: "known", mods }); };
  for (const raw of chunks) {
    const full = norm(raw);
    if (!full || /^sin\b/.test(full)) continue; // lo que NO lleva no se cuenta
    const [beforeRaw, ...afters] = full.split(/\bsin\b/);
    const before = beforeRaw!.trim();
    const mods: string[] = [];
    let excluded = false;
    for (const a of afters) { const x = a.trim(); if (!x) continue; if (PHRASES.some((ph) => ph.tokens.join(" ") === x)) excluded = true; else mods.push(`sin ${x}`); }
    let tokens = before.split(" ").filter(Boolean);
    // «en aceite» / «en agua» cambian la parte (atún) y se leen siempre.
    const joined = ` ${tokens.join(" ")} `;
    const oil = joined.includes(" en aceite "); const water = joined.includes(" en agua ");
    if (oil || water) { mods.push(oil ? "en aceite" : "en agua"); tokens = ` ${tokens.join(" ")} `.replace(" en aceite ", " ").replace(" en agua ", " ").trim().split(" ").filter(Boolean); }
    // Un plato que todavía no tenemos pero se arma con partes que sí tenemos.
    const hint = DISH_HINTS_LOCAL.find((h) => ` ${tokens.join(" ")} `.includes(` ${h.alias} `));
    if (hint) { out.push({ raw, normalized: hint.alias, componentId: null, status: "unknown", mods, suggest: { name: hint.name, parts: hint.parts } }); continue; }
    const ids: string[] = []; const residual: string[] = []; const preps: string[] = [];
    for (let i = 0; i < tokens.length;) {
      const ph = PHRASES.find((p) => p.tokens.every((t, k) => tokens[i + k] === t));
      if (ph) { ids.push(...ph.ids); i += ph.tokens.length; continue; }
      const w = tokens[i]!;
      if (PREP_WORDS.has(w)) preps.push(w);
      else if (!(STOP.has(w) || IGNORABLE.has(w) || w.length < 2)) residual.push(w);
      i++;
    }
    for (let id of ids) {
      if (oil && id === "albacora") id = "albacora_aceite";
      // El chicharrón del bolón es relleno (30 g); suelto, es una porción de lado (70 g).
      if (id === "chicharron" && !ids.includes("verde_majado")) id = "chicharron_lado";
      for (const w of preps) { const sw = PREP_SWAP[id]?.[w]; if (sw) { id = sw; break; } }
      known(id, raw, mods);
    }
    if (preps.length && !ids.some((id) => PREP_SWAP[id])) for (const w of preps) residual.push(w); // «frito» sin nada a qué aplicarlo no se pierde
    if (residual.length) {
      const name = [...residual, ...mods.filter((m) => m.startsWith("sin "))].join(" ").slice(0, 40).trim();
      if (name && !out.some((p) => p.normalized === name)) {
        const opts = similar(residual.join(" "));
        out.push(opts.length
          ? { raw, normalized: name, componentId: null, status: "maybe", mods, options: opts.map((id) => ({ id, label: COMPONENTS[id]?.label ?? id })) }
          : { raw, normalized: name, componentId: null, status: "unknown", mods });
      }
    }
    void excluded;
  }
  return out;
}

const DISH_HINTS_LOCAL = DISH_HINTS;

export interface PartQ { id: string; component: string; ask: string; options: { id: string; label: string; add?: { id: string; qty: number }; swap?: string }[] }
/** Como mucho dos preguntas de un toque, las que más mueven el plato. La regla vive en el contenido (PART_QUESTIONS), no en la pantalla. */
export function questionsFor(componentIds: string[], text: string): PartQ[] {
  const t = ` ${norm(text)} `;
  return PART_QUESTIONS.filter((q) => componentIds.includes(q.component) && !q.answeredBy.some((w) => t.includes(` ${norm(w)} `)))
    .sort((a, b) => b.impact - a.impact).slice(0, 2).map(({ id, component, ask, options }) => ({ id, component, ask, options }));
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
  /** Si falta una parte, el total no se muestra y esta frase dice cuál falta (nunca un total sin avisar qué falta). */
  missingNote: string | null;
  /** Algo que se sumó sin que la persona lo eligiera (el mezclador del trago): se dice, nunca se esconde. */
  assumedNote: string | null;
}
const ZERO: Nutrients = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
const add = (a: Nutrients, b: Nutrients): Nutrients => ({ kcal: a.kcal + b.kcal, protein_g: a.protein_g + b.protein_g, carbs_g: a.carbs_g + b.carbs_g, fat_g: a.fat_g + b.fat_g });
const mul = (n: Nutrients, k: number): Nutrients => ({ kcal: n.kcal * k, protein_g: n.protein_g * k, carbs_g: n.carbs_g * k, fat_g: n.fat_g * k });

// Frase fija del encargo («todavía no lo tenemos»): nombra un estado, no una promesa.
export const missingNote = (unknown: string[]): string | null => unknown.length === 0 ? null
  : `No sumamos ${unknown.map((u) => `«${u}»`).join(" ni ")} porque todavía no ${unknown.length === 1 ? "lo tenemos" : "los tenemos"}.`; // lint-lang-allow:why

/** Suma componentes reales × cantidad, con el mismo margen del catálogo. Una parte desconocida NO suma cifras. */
const MIXERS = ["cola_mezcla", "mezcla_jugo", "agua_tonica", "cola", "cola_355", "cola_500", "cola_zero", "sin_mezcla"];
export const MIXER_ASSUMED_NOTE = "Sumamos una cola de 200 ml con el trago porque no elegiste con qué lo bajaste.";
export function computeParts(partsIn: { id: string; qty: number }[], unknown: string[] = []): PartsResult {
  // El trago no se guarda solo: sin mezclador elegido se suma el más común (cola, 200 ml) y se dice.
  const needsMixer = partsIn.some((p) => p.id === "trago" && p.qty > 0) && !partsIn.some((p) => MIXERS.includes(p.id));
  const parts = needsMixer ? [...partsIn, { id: "cola_mezcla", qty: 1 }] : partsIn;
  const rows: PartsResult["rows"] = [];
  let est = ZERO; let min = ZERO; let max = ZERO;
  for (const p of parts) {
    const c = COMPONENTS[p.id];
    if (!c || !(p.qty > 0) || p.qty > 6) continue;
    const e = mul(c.perUnit, p.qty); const lo = mul(e, 1 - c.marginPct / 100); const hi = mul(e, 1 + c.marginPct / 100);
    rows.push({ id: c.id, label: c.label, unit: c.unit, qty: p.qty, est: e, min: lo, max: hi });
    est = add(est, e); min = add(min, lo); max = add(max, hi);
  }
  return { rows, total: { est, min, max }, unknown, complete: unknown.length === 0 && rows.length > 0, missingNote: missingNote(unknown), assumedNote: needsMixer ? MIXER_ASSUMED_NOTE : null };
}

/** Familia de la mano de cada componente real (la menestra es legumbre: cuenta como carbohidrato con proteína, sin doble conteo). */
export const HAND_OF: Record<string, "palma" | "puño" | "pulgar"> = {
  pollo: "palma", pollo_apanado: "palma", pollo_seco: "palma", pollo_asado: "palma", carne: "palma", carne_frita: "palma", carne_seca: "palma",
  chuleta_frita: "palma", chuleta_plancha: "palma", huevo: "palma", huevoduro: "palma", queso: "palma", albacora: "palma",
  arroz: "puño", maduro: "puño", patacon: "puño", chifle: "puño", pan: "puño", menestra: "puño",
  aguacate: "pulgar", alino: "pulgar",
  albacora_aceite: "palma", chancho: "palma", chicharron: "palma", chicharron_lado: "palma", chorizo: "palma", morcilla: "palma", chinchulin: "palma",
  verde_majado: "puño", empanada_verde: "puño", empanada_viento: "puño", tortilla_verde: "puño",
};

const HAND_PLURAL = { palma: "palmas", puño: "puños", pulgar: "pulgares" } as const;
const shortLabel = (id: string): string => { const l = SHORT_LABEL[id] ?? (COMPONENTS[id]?.label ?? id).replace(/\s*\(.*?\)/g, ""); return l.charAt(0).toUpperCase() + l.slice(1); };
/** La Mano habla en palmas, puños y pulgares, sin gramos: «Atún · 1 palma». Sin medida de mano (bebidas, caldos, verduras) devuelve null. */
export function handText(id: string, qty: number): string | null {
  const fam = HAND_OF[id]; if (!fam) return null;
  const n = (HAND_PER_UNIT[id] ?? 1) * qty; if (!(n > 0)) return null;
  const num = n === 0.5 ? "½" : Number.isInteger(n) ? String(n) : String(Math.round(n * 2) / 2).replace(".5", "½").replace(/^0/, "");
  return `${shortLabel(id)} · ${num} ${n === 1 || n === 0.5 ? fam : HAND_PLURAL[fam]}`;
}
export const partShortLabel = shortLabel;


