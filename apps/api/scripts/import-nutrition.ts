// Importa de la base nutricional recibida (NO está en el repo) SOLO las filas de los platos del catálogo del Alfa.
// Uso: pnpm --filter @ahu/api exec tsx scripts/import-nutrition.ts --md <ruta a base_datos_nutricional_ecuador.md>
//   Opcional: --audited <ruta a ahu_base_nutricional_auditada_v2.json>  → los valores de los 12 platos salen del JSON auditado
//   (ajustes del proveedor incluidos) y se escribe audit.generated.ts con las citas por valor. Sigue siendo insumo, no aprobación.
// Escribe packages/content/src/nutrition/data.generated.ts con procedencia (fila, hash del archivo). Datos CANDIDATOS sin validar.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const arg = process.argv.indexOf("--md");
const mdPath = arg > 0 ? process.argv[arg + 1] : undefined;
if (!mdPath) { console.error("Falta --md <ruta>"); process.exit(2); }
const aIdx = process.argv.indexOf("--audited");
const auditedPath = aIdx > 0 ? process.argv[aIdx + 1] : undefined;
const IDS = [1, 2, 3, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 38]; // 12 originales + Chaulafán (31), Fritada (34) y Llapingachos (35): datos completos en la base

const raw = readFileSync(mdPath, "utf8");
const sha256 = createHash("sha256").update(raw).digest("hex");
const out: Record<number, { name: string; base: string; sizes: Record<string, { visual: string; kcal: number; p: number; c: number; f: number; fiber: number; line: number }> }> = {};
raw.split("\n").forEach((line, i) => {
  const c = line.trim().replace(/^\||\|$/g, "").split("|").map((x) => x.trim());
  if (c.length < 10 || !/^\d+$/.test(c[0]!)) return;
  const id = Number(c[0]); if (!IDS.includes(id)) return;
  const code = /\*\*(P|M|G|XG)\*\*/.exec(c[3]!)?.[1]; if (!code) return;
  const d = (out[id] ??= { name: "", base: "", sizes: {} });
  if (c[1]!.includes("**")) { d.name = c[1]!.split("*(")[0]!.replace(/\*/g, "").trim(); d.base = /\*\(Base:\s*(.*)\)\*/.exec(c[1]!)?.[1] ?? ""; }
  d.sizes[code] = { visual: c[4]!, kcal: Number(c[5]), p: Number(c[6]), c: Number(c[7]), f: Number(c[8]), fiber: Number(c[9]), line: i + 1 };
});
for (const id of IDS) if (!out[id] || Object.keys(out[id]!.sizes).length !== 4) throw new Error(`Plato ${id}: faltan tamaños`);

type Cit = { source: string; detail: string; confidence: string; auditStatus: string };
const cit = (x: Record<string, string>): Cit => ({ source: x.fuente_primaria!, detail: x.referencia_detalle!, confidence: x.nivel_confianza!, auditStatus: x.audit_status! });
const num = (v: unknown): number => { if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("valor no numérico en el JSON auditado"); return v; };
let audit: { sha256: string; file: string; dishes: Record<number, Cit>; modifiers: Record<string, Cit>; quick: Record<number, Cit>; adjusted: unknown[] } | undefined;
if (auditedPath) {
  const araw = readFileSync(auditedPath, "utf8");
  const j = JSON.parse(araw) as { dishes: any[]; smart_swap_modifiers: any[]; quick_catalog_additions: any[]; audit_metadata: { adjusted_items_log: unknown[] } };
  audit = { sha256: createHash("sha256").update(araw).digest("hex"), file: basename(auditedPath), dishes: {}, modifiers: {}, quick: {}, adjusted: j.audit_metadata.adjusted_items_log };
  for (const id of IDS) {
    const dj = j.dishes.find((x) => x.dish_id === id); if (!dj) throw new Error(`Plato ${id} ausente en el JSON auditado`);
    audit.dishes[id] = cit(dj);
    for (const pt of dj.portions) {
      const t = out[id]!.sizes[pt.size_code]; if (!t) throw new Error(`Plato ${id}: tamaño ${pt.size_code} desconocido`);
      if (t.visual.split("—").pop()!.trim() !== String(pt.visual_reference).trim()) throw new Error(`Plato ${id}/${pt.size_code}: la descripción visual difiere de la base importada`);
      Object.assign(t, { kcal: num(pt.kcal), p: num(pt.protein_g), c: num(pt.carbs_g), f: num(pt.fat_g), fiber: num(pt.fiber_g) });
    }
  }
  for (const m of j.smart_swap_modifiers) audit.modifiers[m.modifier_id] = cit(m);
  for (const q of j.quick_catalog_additions) audit.quick[q.dish_id] = cit(q);
}

const here = dirname(fileURLToPath(import.meta.url));
const target = join(here, "..", "..", "..", "packages", "content", "src", "nutrition", "data.generated.ts");
writeFileSync(target, `// GENERADO por apps/api/scripts/import-nutrition.ts — no editar a mano.
// Fuente: ${basename(mdPath)} (sha256 ${sha256})${audit ? `; valores numéricos de ${audit.file} (sha256 ${audit.sha256})` : ""}. Valores CANDIDATOS: sin validación nutricional (Doc 06 §8.5).
export const MD_SOURCE = { file: ${JSON.stringify(basename(mdPath))}, sha256: ${JSON.stringify(sha256)} } as const;
export interface MdSize { visual: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number; line: number }
export interface MdDish { mdId: number; name: string; base: string; sizes: Record<"P" | "M" | "G" | "XG", MdSize> }
export const MD_DISHES: Record<number, MdDish> = ${JSON.stringify(Object.fromEntries(IDS.map((id) => [id, {
  mdId: id, name: out[id]!.name, base: out[id]!.base,
  sizes: Object.fromEntries(Object.entries(out[id]!.sizes).map(([k, s]) => [k, { visual: s.visual, kcal: s.kcal, protein_g: s.p, carbs_g: s.c, fat_g: s.f, fiber_g: s.fiber, line: s.line }])),
}])), null, 2)};
`);
if (audit) {
  writeFileSync(join(dirname(target), "audit.generated.ts"), `// GENERADO por apps/api/scripts/import-nutrition.ts --audited — no editar a mano.
// Fuente: ${audit.file} (sha256 ${audit.sha256}). Citas del PROVEEDOR por valor: insumo, no aprobación del responsable.
export interface Citation { source: string; detail: string; confidence: string; auditStatus: string }
export const AUDIT_SOURCE = { file: ${JSON.stringify(audit.file)}, sha256: ${JSON.stringify(audit.sha256)} } as const;
export const DISH_CITATIONS: Record<number, Citation> = ${JSON.stringify(audit.dishes, null, 2)};
export const MODIFIER_CITATIONS: Record<string, Citation> = ${JSON.stringify(audit.modifiers, null, 2)};
export const QUICK_CITATIONS: Record<number, Citation> = ${JSON.stringify(audit.quick, null, 2)};
export const ADJUSTED_ITEMS: readonly unknown[] = ${JSON.stringify(audit.adjusted, null, 2)};
`);
}
console.log(`ok: ${IDS.length} platos × 4 tamaños → ${target}`);
