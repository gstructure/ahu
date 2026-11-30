// Importa de la base nutricional recibida (NO está en el repo) SOLO las filas de los platos del catálogo del Alfa.
// Uso: pnpm --filter @ahu/api exec tsx scripts/import-nutrition.ts --md <ruta a base_datos_nutricional_ecuador.md>
// Escribe packages/content/src/nutrition/data.generated.ts con procedencia (fila, hash del archivo). Datos CANDIDATOS sin validar.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const arg = process.argv.indexOf("--md");
const mdPath = arg > 0 ? process.argv[arg + 1] : undefined;
if (!mdPath) { console.error("Falta --md <ruta>"); process.exit(2); }
const IDS = [1, 2, 3, 25, 26, 27, 28, 29, 30, 32, 33, 38]; // 11 bases del Doc 01 + Churrasco (ocupa el lugar de la parrillada)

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

const here = dirname(fileURLToPath(import.meta.url));
const target = join(here, "..", "..", "..", "packages", "content", "src", "nutrition", "data.generated.ts");
writeFileSync(target, `// GENERADO por apps/api/scripts/import-nutrition.ts — no editar a mano.
// Fuente: ${basename(mdPath)} (sha256 ${sha256}). Valores CANDIDATOS: sin validación nutricional (Doc 06 §8.5).
export const MD_SOURCE = { file: ${JSON.stringify(basename(mdPath))}, sha256: ${JSON.stringify(sha256)} } as const;
export interface MdSize { visual: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number; line: number }
export interface MdDish { mdId: number; name: string; base: string; sizes: Record<"P" | "M" | "G" | "XG", MdSize> }
export const MD_DISHES: Record<number, MdDish> = ${JSON.stringify(Object.fromEntries(IDS.map((id) => [id, {
  mdId: id, name: out[id]!.name, base: out[id]!.base,
  sizes: Object.fromEntries(Object.entries(out[id]!.sizes).map(([k, s]) => [k, { visual: s.visual, kcal: s.kcal, protein_g: s.p, carbs_g: s.c, fat_g: s.f, fiber_g: s.fiber, line: s.line }])),
}])), null, 2)};
`);
console.log(`ok: ${IDS.length} platos × 4 tamaños → ${target}`);
