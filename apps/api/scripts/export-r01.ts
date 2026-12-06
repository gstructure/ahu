// Exporta los datos de nutrición en un formato legible para el Revisor externo R-01 (hoja de cálculo y resumen).
// Uso: pnpm export:r01   → docs/fuentes/para_R01/{componentes.csv, platos.csv, LEEME.md}
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COMPONENTS, NUTRITION_CATALOG_VERSION, NUTRITION_DISHES, SIZES, SIZE_LABEL, atwaterKcal, componentIssues } from "@ahu/content";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "docs", "fuentes", "para_R01");
mkdirSync(dir, { recursive: true });
const q = (v: string | number | boolean | undefined) => { const s = v === undefined ? "" : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const r1 = (n: number) => Math.round(n * 10) / 10;

const cHead = ["id", "nombre", "unidad", "peso_g", "volumen_ml", "estado_del_peso", "kcal", "proteina_g", "carbohidrato_g", "grasa_g", "alcohol_g", "kcal_atwater", "diferencia_atwater", "margen_pct", "fuente", "referencia", "provisional", "motivo_0_kcal", "avisos_de_gobernanza"];
const cRows = Object.values(COMPONENTS).sort((a, b) => a.id.localeCompare(b.id)).map((c) => {
  const at = atwaterKcal(c.perUnit, c.alcoholG ?? 0);
  return [c.id, c.label, c.unit, c.weightG, c.volumeMl, c.weightState, c.perUnit.kcal, r1(c.perUnit.protein_g), r1(c.perUnit.carbs_g), r1(c.perUnit.fat_g), c.alcoholG, r1(at), r1(c.perUnit.kcal - at), c.marginPct, c.source, c.sourceRef, c.provisional ? "sí" : "no", c.zeroKcalReason, componentIssues(c).join(" | ")];
});
writeFileSync(join(dir, "componentes.csv"), "﻿" + [cHead, ...cRows].map((r) => r.map(q).join(",")).join("\n") + "\n");

const dHead = ["plato", "tamano", "kcal", "proteina_g", "carbohidrato_g", "grasa_g", "kcal_atwater", "diferencia_atwater", "margen_pct", "estado_de_revision"];
const dRows: (string | number)[][] = [];
for (const d of NUTRITION_DISHES) for (const s of SIZES) {
  const x = d.sizes[s].reference; const at = atwaterKcal(x, 0);
  dRows.push([d.name, SIZE_LABEL[s], Math.round(x.kcal), r1(x.protein_g), r1(x.carbs_g), r1(x.fat_g), r1(at), r1(x.kcal - at), d.tier.marginPct, d.review.status === "approved" ? "aprobado" : "pendiente"]);
}
writeFileSync(join(dir, "platos.csv"), "﻿" + [dHead, ...dRows].map((r) => r.map(q).join(",")).join("\n") + "\n");

const prov = Object.values(COMPONENTS).filter((c) => c.provisional);
writeFileSync(join(dir, "LEEME.md"), [
  `# Datos de nutrición para el Revisor externo R-01 · catálogo ${NUTRITION_CATALOG_VERSION}`,
  "",
  "Generado por `apps/api/scripts/export-r01.ts` (`pnpm export:r01`). No contiene datos de personas.",
  "",
  `- \`componentes.csv\`: ${cRows.length} componentes con nombre, unidad, peso o volumen, estado del peso (crudo, cocido, escurrido, frito, listo para consumir), macros, kcal, kcal según Atwater (4/4/9 y alcohol a 7), diferencia, fuente y si es **provisional**.`,
  `- \`platos.csv\`: ${NUTRITION_DISHES.length} platos × 4 tamaños con kcal y macros de referencia y su diferencia con Atwater.`,
  "",
  `**Provisionales (${prov.length}):** valores de trabajo sin dato auditado. Se muestran a la persona sin la palabra «provisional», con rango o con «aprox.». Lista: ${prov.map((c) => c.id).join(", ")}.`,
  "",
  "## Lo que R-01 pidió y todavía no está",
  "- La base de datos nutricional del Ecuador (tabla de composición) para sustituir los valores de trabajo; hoy se usan USFQ y USDA.",
  "- El delta nutricional (`ahu_nutricion_delta_v1.json` ampliado) con los pesos reales de cada porción.",
  "- Medición en campo de la porción real de proteína del almuerzo ejecutivo (60 g frente a 80–100 g).",
  "- Valor de referencia del caldo de salchicha: hoy 425 kcal (rango 350–500 kcal), bloqueado.",
  "",
].join("\n"));
console.log(`ok: ${cRows.length} componentes, ${dRows.length} filas de platos → docs/fuentes/para_R01/`);
