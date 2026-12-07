import { CORE_HANDS, CORE_HAND_N, HAND_UNITS, PART_WITH_ARTICLE, withArticle, type HandFamily } from "@ahu/content";
import { HAND_OF } from "./parts";

export interface HandLine { hand: HandFamily; n: number; /** «La albacora, los chifles» */ from: string; }
const ORDER: readonly HandFamily[] = ["palma", "puño", "pulgar"];
const SIZE_IX = { P: 0, M: 1, G: 2, XG: 3 } as const;
/** Palabras que delatan que un renglón del «resto del plato» ya está separado como parte propia (para no contarlo dos veces). */
const CARVED_WORD: Record<string, RegExp> = { arroz: /arroz/, maduro: /maduro/, patacon: /patac/, menestra: /menestra/, aguacate: /aguacate/, chifle: /chifle/, pan: /\bpan\b/, huevo: /huevo/, huevoduro: /huevo/, queso: /queso/, albacora: /albacora/ };
/** Renglones del «resto del plato» que no son una parte separada (los que se pueden quitar con `core:N`; N = posición en CORE_HANDS). */
export function coreEntries(dishId: string, carvableIds: readonly string[]): { id: string; hand: HandFamily; label: string }[] {
  return (CORE_HANDS[dishId] ?? []).map((c, i) => ({ id: `core:${i}`, hand: c.hand, label: c.label })).filter((c) => !carvableIds.some((id) => CARVED_WORD[id]?.test(c.label.toLowerCase())));
}
const half = (x: number) => Math.round(x * 2) / 2;

/**
 * Cuántas palmas, puños y pulgares trae el plato elegido (sin gramos). Suma:
 *  1) lo que trae el resto de la ficha según el tamaño (`CORE_HAND_N`), sin los renglones que ya son partes separadas;
 *  2) cada parte separada o yapa (`HAND_UNITS` × cantidad). Todo es referencia visual, no una meta.
 */
export function plateHands(dishId: string, size: "P" | "M" | "G" | "XG", rows: readonly { kind: string; id: string; qty: number }[], carvableIds: readonly string[], omit: readonly string[] = []): HandLine[] {
  const ix = SIZE_IX[size];
  const core = coreEntries(dishId, carvableIds).filter((c) => !omit.includes(c.id));
  const acc = new Map<HandFamily, { n: number; from: string[] }>();
  const slot = (f: HandFamily) => { let a = acc.get(f); if (!a) { a = { n: 0, from: [] }; acc.set(f, a); } return a; };
  for (const f of ORDER) { const mine = core.filter((c) => c.hand === f); if (mine.length) { const a = slot(f); a.n += CORE_HAND_N[f][ix]; a.from.push(...mine.map((c) => withArticle(c.label))); } }
  for (const r of rows) {
    if (r.kind !== "component" && r.kind !== "extra") continue;
    const f = HAND_OF[r.id]; if (!f || !(r.qty > 0)) continue;
    const a = slot(f); a.n += (HAND_UNITS[r.id] ?? 1) * r.qty;
    const name = PART_WITH_ARTICLE[r.id]; if (name && !a.from.some((x) => x.toLowerCase().includes(name.split(" ").slice(1).join(" ")))) a.from.push(name);
  }
  return ORDER.filter((f) => (acc.get(f)?.n ?? 0) > 0).map((f) => { const a = acc.get(f)!; const t = a.from.join(", "); return { hand: f, n: half(a.n), from: t.charAt(0).toUpperCase() + t.slice(1) }; });
}

const FRACTION = (n: number) => (n === 0.5 ? "½" : Number.isInteger(n) ? String(n) : `${Math.floor(n)}½`);
const NAME = { palma: ["palma", "palmas", "de proteína"], puño: ["puño", "puños", "de carbohidrato"], pulgar: ["pulgar", "pulgares", "de grasa"] } as const;
/** «2 puños de carbohidrato» → { n: "2", title: "puños de carbohidrato" } (el número va en el cuadro de color). */
export function handTitle(l: HandLine): { n: string; title: string } {
  const [one, many, what] = NAME[l.hand];
  return { n: FRACTION(l.n), title: `${l.n > 1 ? many : one} ${what}` };
}
