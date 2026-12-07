import type { Moment } from "@ahu/shared";

/** Una opción de «Armar mi comida»: partes del catálogo y/o nombres que todavía no tenemos (se guardan sin cifras, nunca como 0 kcal). */
export type Opcion = { key: string; label: string; parts?: { id: string; qty: number }[]; unknown?: string; nada?: boolean };
export type Grupo = { id: string; title: string; opts: Opcion[]; color: string };

const NADA: Opcion = { key: "nada", label: "Nada", nada: true };
const p = (...ids: string[]) => ids.map((id) => ({ id, qty: 1 }));

// «Provisional» = sin datos revisados todavía (R-01): tigrillo, colada, café con leche, té, jugo, sánduche, galletas, fruta.
const BEBIDAS_CALIENTES: Opcion[] = [
  { key: "cafe_leche", label: "Café con leche", unknown: "cafe con leche" }, { key: "colada", label: "Colada", unknown: "colada" },
  { key: "te", label: "Té", unknown: "te" }, { key: "jugo", label: "Jugo", unknown: "jugo" }, { key: "agua", label: "Agua", parts: [] }, { ...NADA, label: "Sin bebida" },
];

export const GRUPOS: Record<Exclude<Moment, "almuerzo">, Grupo[]> = {
  desayuno: [
    { id: "principal", title: "Principal", color: "var(--sol)", opts: [
      { key: "bolon_mixto", label: "Bolón mixto", parts: p("verde_majado", "queso", "chicharron") }, { key: "bolon_queso", label: "Bolón de queso", parts: p("verde_majado", "queso") },
      { key: "huevos_pan", label: "Huevos con pan", parts: [{ id: "huevo", qty: 2 }, { id: "pan", qty: 1 }] }, { key: "pan_queso", label: "Pan con queso", parts: p("pan", "queso") },
      { key: "tigrillo", label: "Tigrillo", unknown: "tigrillo" }, { key: "tortilla", label: "Tortilla de verde", parts: p("tortilla_verde") }, { ...NADA, label: "Solo bebida" }] },
    { id: "bebida", title: "Bebida", color: "var(--menta)", opts: BEBIDAS_CALIENTES },
    { id: "algo", title: "Algo más", color: "#FF8FAE", opts: [{ key: "aguacate", label: "Aguacate", parts: p("aguacate") }, { key: "huevoduro", label: "Huevo duro", parts: p("huevoduro") }, { key: "queso", label: "Queso fresco", parts: p("queso") }, { key: "maduro", label: "Maduro", parts: p("maduro") }, NADA] },
  ],
  merienda: [
    { id: "principal", title: "Principal", color: "var(--sol)", opts: [
      { key: "arroz_huevo", label: "Arroz con huevo", parts: p("arroz", "huevo") }, { key: "arroz_pollo", label: "Arroz con pollo", parts: p("arroz", "pollo_asado") },
      { key: "menestra_arroz", label: "Menestra con arroz", parts: p("menestra", "arroz") }, { key: "encebollado", label: "Encebollado", parts: p("encebollado") },
      { key: "pan_queso", label: "Pan con queso", parts: p("pan", "queso") }, { key: "sanduche", label: "Sánduche", unknown: "sanduche" }, { key: "empanada", label: "Empanada de verde", parts: p("empanada_verde") }] },
    { id: "acompanado", title: "Acompañado de", color: "#FF8FAE", opts: [{ key: "ensalada", label: "Ensalada", parts: p("ensalada") }, { key: "maduro", label: "Maduro", parts: p("maduro") }, { key: "aguacate", label: "Aguacate", parts: p("aguacate") }, NADA] },
    { id: "bebida", title: "Bebida", color: "var(--menta)", opts: [...BEBIDAS_CALIENTES.slice(0, 4), { key: "cola", label: "Cola", parts: p("cola") }, BEBIDAS_CALIENTES[4]!, BEBIDAS_CALIENTES[5]!] },
  ],
  piqueo: [
    { id: "que", title: "Qué fue", color: "var(--sol)", opts: [
      { key: "emp_verde", label: "Empanada de verde", parts: p("empanada_verde") }, { key: "emp_viento", label: "Empanada de viento", parts: p("empanada_viento") }, { key: "chifles", label: "Chifles", parts: p("chifle") },
      { key: "chicharron", label: "Chicharrón", parts: p("chicharron_lado") }, { key: "galletas", label: "Galletas", unknown: "galletas" }, { key: "fruta", label: "Fruta", unknown: "fruta" }, { key: "cerveza", label: "Cerveza", parts: p("cerveza") }] },
    { id: "bebida", title: "Bebida", color: "var(--menta)", opts: [{ key: "agua", label: "Agua", parts: [] }, { key: "cola", label: "Cola", parts: p("cola") }, { key: "cola_zero", label: "Cola Zero", parts: p("cola_zero") }, { key: "jugo", label: "Jugo", unknown: "jugo" }, { key: "te", label: "Té", unknown: "te" }, { ...NADA, label: "Sin bebida" }] },
  ],
};

/** Junta lo elegido en partes + nombres sin datos. Dos veces la misma parte suman cantidad. */
export function juntar(grupos: Grupo[], elegido: Record<string, string>): { parts: { id: string; qty: number }[]; unknown: string[]; labels: string[]; completo: boolean } {
  const parts = new Map<string, number>(); const unknown: string[] = []; const labels: string[] = [];
  for (const g of grupos) {
    const o = g.opts.find((x) => x.key === elegido[g.id]); if (!o || o.nada) continue;
    labels.push(o.label);
    for (const x of o.parts ?? []) parts.set(x.id, Math.min(6, (parts.get(x.id) ?? 0) + x.qty));
    if (o.unknown && !unknown.includes(o.unknown)) unknown.push(o.unknown);
  }
  return { parts: [...parts].map(([id, qty]) => ({ id, qty })), unknown, labels, completo: grupos.every((g) => elegido[g.id]) };
}
