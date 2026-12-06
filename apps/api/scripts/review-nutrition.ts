// Informe para el revisor de las fichas nutricionales: qué está sin validar, qué es supuesto y qué es incoherente.
// Uso: pnpm review:nutrition [--delta <ruta a ahu_nutricion_delta_v1.json>]   (con --delta verifica los valores contra el archivo)
import { readFileSync } from "node:fs";
import { ADJUSTED_ITEMS, AUDIT_SOURCE, BEVERAGES, COMPONENTS, DISH_CURATION, MD_SOURCE, NUTRITION_CATALOG_VERSION, NUTRITION_DISHES, NUTRITION_INCONSISTENCIES, SIZES, SOUPS, atwaterKcal, componentIssues, coreNotMonotonic, pendingNutritionReview } from "@ahu/content";

const out: string[] = []; const p = (s = "") => out.push(s);
const st = (x: string) => x.replace(/^\[|\]$/g, "");
p(`# Informe de revisión nutricional · catálogo ${NUTRITION_CATALOG_VERSION}`);
p(`Fuente de las fichas: ${MD_SOURCE.file} (sha256 ${MD_SOURCE.sha256.slice(0, 12)}…). Revisor: Mgtr. Guillermo Suco. Pendientes de aprobar: ${pendingNutritionReview().length}.\n`);

p("## 1. Lo que NO está validado (resumen)");
p(`- ${NUTRITION_DISHES.length * 4} fichas (${NUTRITION_DISHES.length} platos × 4 tamaños): valores CANDIDATOS; los compuestos son derivados de componentes.`);
p("- Los tamaños Pequeña/Grande/Extra grande de las fichas importadas siguen la proporción de la base; los platos compuestos suman sus componentes por tamaño (sin multiplicador uniforme).");
p("- Parrillada y almuerzos ejecutivos: no tienen fila en la base; se componen de componentes auditados (composed.ts) y quedan en revisión pendiente.");
p(`- Citas por valor del proveedor (${AUDIT_SOURCE.file}, sha256 ${AUDIT_SOURCE.sha256.slice(0, 12)}…): son de RECETA/composición (nombre genérico de tabla USFQ/ENSANUT/FAO), no de código de alimento. «VALIDADO» del proveedor es insumo, no aprobación (ver sección 8).`);
p("- Los márgenes (8/10/12/15 %) son SUPUESTOS por tipo de plato, no intervalos medidos. La app los rotula así.\n");

p("## 2. Incoherencias entre la descripción de la ficha y los valores de los ingredientes");
p(`Al restar de la ficha el ingrediente que su propia descripción menciona, el resto del plato queda con macros negativos o <35 % de la energía.`);
p(`Esos componentes NO se pueden quitar en la app (solo «yapa»). Si la ficha o el ingrediente están mal, hay que corregir uno de los dos.\n`);
for (const i of NUTRITION_INCONSISTENCIES) p(`- ${i.dish}: ${i.component}`);
p(`\nTotal: ${NUTRITION_INCONSISTENCIES.length}. Posible subestimación sistemática de los totales de la base en secos, guatita, menestra, encocado y churrasco: el arroz de «1 taza» (255 kcal según el archivo delta) no cabe en las fichas.\n`);

p("## 3. Por plato");
p("| plato | margen | separables (sin/yapa) | solo yapa | resto kcal P/M/G/XG | resto no creciente | |Atwater| máx |");
p("|---|---|---|---|---|---|---|");
for (const d of NUTRITION_DISHES) {
  const core = SIZES.map((s) => Math.round(d.sizes[s].core.kcal)).join("/");
  const at = Math.max(...SIZES.map((s) => Math.abs(d.sizes[s].flags.atwaterDiff)));
  p(`| ${d.name} | ${d.tier.marginPct} % (${d.tier.basis === "listed" ? "listado" : "inferido"}) | ${d.carvable.join(", ") || "—"} | ${d.yapaOnly.join(", ") || "—"} | ${core} | ${coreNotMonotonic(d) ? "SÍ" : "no"} | ${at} |`);
}
p("\n## 4. Interpretaciones de la descripción (a confirmar)");
for (const c of DISH_CURATION) for (const n of c.notes ?? []) p(`- ${c.name}: ${n}`);

p("\n## 5. Componentes");
p("| componente | unidad | peso o volumen | estado | alcohol (g) | kcal | Atwater (P×4+C×4+G×9+alcohol×7) | margen | provisional | procedencia |"); p("|---|---|---|---|---|---|---|---|---|---|");
for (const c of Object.values(COMPONENTS)) p(`| ${c.label} | ${c.unit} | ${c.weightG ? `${c.weightG} g` : c.volumeMl ? `${c.volumeMl} ml` : "—"} | ${c.weightState ?? "—"} | ${c.alcoholG ?? "—"} | ${c.perUnit.kcal.toFixed(1)} | ${atwaterKcal(c.perUnit, c.alcoholG).toFixed(1)} | ${c.marginPct} % | ${c.provisional === true ? "sí" : c.provisional === false ? "no" : "—"} | ${c.sourceRef} |`);
const govIssues = [...Object.values(COMPONENTS).flatMap((c) => componentIssues(c).map((i) => `${c.label}: ${i}`)), ...NUTRITION_DISHES.flatMap((d) => SIZES.filter((sz) => !(d.sizes[sz].weightG! > 0)).map((sz) => `${d.name} (${sz}): falta peso o volumen`))];
p(govIssues.length ? `\nGobernanza de datos: ${govIssues.length} problema(s).\n${govIssues.map((i) => `- ✗ ${i}`).join("\n")}` : "\nGobernanza de datos: todos los componentes declaran peso o volumen, estado, fuente y marca de provisional; ninguno que se come vale 0 kcal; el alcohol cuenta 7 kcal/g.");
if (govIssues.length) process.exitCode = 1;

p("\n## 6. Bebidas y sopas");
for (const b of BEVERAGES) p(`- ${b.label} (${b.unit}): ${b.n.kcal} kcal${b.sweetener ? `. SUPUESTO: ${b.sweetener.sugarNote} ${b.sweetener.steviaNote}` : ""}`);
for (const s of SOUPS) p(`- ${s.label} (${s.unit}): ${s.n.kcal} kcal. (El Doc 01 nombraba «caldo con verduras» y «sopa espesa de papa»; se usan las del archivo delta.)`);

p("\n## 8. Citas del proveedor y ajustes");
for (const d of NUTRITION_DISHES) p(`- ${d.name}: [${st(d.citation.auditStatus)}] ${d.citation.source} · ${d.citation.confidence}${d.adjustedFromKcalM ? ` · AJUSTE DEL PROVEEDOR: Regular ${d.adjustedFromKcalM} → ${d.sizes.M.reference.kcal} kcal` : ""}\n    ${d.citation.detail}`);
for (const c of Object.values(COMPONENTS)) p(`- componente ${c.label}: ${c.citation ? `[${st(c.citation.auditStatus)}] ${c.citation.confidence} · ${c.citation.source}` : "sin cita (derivado de la base)"}`);
for (const b of BEVERAGES) p(`- bebida ${b.label}: ${b.citation ? `[${st(b.citation.auditStatus)}] ${b.citation.confidence} · ${b.citation.source}` : "sin cita"}`);
for (const s of SOUPS) p(`- sopa ${s.label}: ${s.citation ? `[${st(s.citation.auditStatus)}] ${s.citation.confidence} · ${s.citation.source}` : "sin cita"}`);
p(`\nAjustes del proveedor registrados: ${ADJUSTED_ITEMS.length} (solo los de platos del catálogo y el jugo se usan aquí).`);

p("\n## 9. Chequeo aritmético de las propias citas (tamaño Regular)");
p("Pesos citados en la receta de cada plato × densidad de los modificadores del mismo archivo, restados de los carbohidratos de la ficha. Negativo = la cita no cabe en el total.");
const GRAMS: Record<string, [string, number]> = { arroz: ["arroz", 100], patac: ["patacon", 25], maduro: ["maduro", 60], menestra: ["menestra", 80], aguacate: ["aguacate", 40], queso: ["queso", 30], pan: ["pan", 55] };
let negatives = 0;
for (const d of NUTRITION_DISHES) {
  let left = d.sizes.M.reference.carbs_g; const used: string[] = [];
  for (const m of d.citation.detail.matchAll(/([a-záéíóúñ]+)[^()+]*\((\d+(?:[.,]\d+)?)\s*g/gi)) {
    const label = m[0]!.slice(0, m[0]!.lastIndexOf("(")).toLowerCase(); const key = Object.keys(GRAMS).find((k) => label.includes(k)); if (!key) continue;
    const [cid, per] = GRAMS[key]!; const comp = COMPONENTS[cid]!; const g = Number(m[2]!.replace(",", "."));
    const gramsPerUnit = cid === "patacon" ? 25 : per; const c = (g / gramsPerUnit) * comp.perUnit.carbs_g; left -= c; used.push(`${cid} ${g} g = ${c.toFixed(1)} C`);
  }
  if (!used.length) { p(`- ${d.name}: sin pesos de modificadores en la cita`); continue; }
  if (left < 0) negatives++;
  p(`- ${d.name}: ${used.join(" + ")} → resto de carbohidratos ${left.toFixed(1)} g de ${d.sizes.M.reference.carbs_g} ${left < 0 ? "  ✗ INCOHERENTE" : ""}`);
}
p(`\n${negatives} platos con la cita incompatible con su total. Esos componentes quedan «solo yapa» (no se pueden quitar). Decisión: se muestran y se sigue; el revisor decide al aprobar.`);

const di = process.argv.indexOf("--delta");
if (di > 0) {
  p("\n## 7. Verificación contra el archivo delta");
  const delta = JSON.parse(readFileSync(process.argv[di + 1]!, "utf8")) as { smart_swap_modifiers: { modifier_id: string; kcal: number; kcal_min: number; kcal_max: number; margin_pct: number }[] };
  let bad = 0;
  for (const c of Object.values(COMPONENTS)) {
    const id = /mod_[a-z_0-9]+/.exec(c.sourceRef)?.[0]; if (!id) continue;
    const m = delta.smart_swap_modifiers.find((x) => x.modifier_id === id); if (!m) { p(`- ✗ ${c.id}: ${id} no está en el archivo`); bad++; continue; }
    const factor = id === "mod_patacones_75g" ? 3 : 1;
    const k = c.perUnit.kcal * factor;
    const lo = Math.round((k * (1 - c.marginPct / 100)) / 5) * 5, hi = Math.round((k * (1 + c.marginPct / 100)) / 5) * 5;
    if (Math.abs(k - m.kcal) > 0.6 || c.marginPct !== m.margin_pct || Math.abs(lo - m.kcal_min) > 5 || Math.abs(hi - m.kcal_max) > 5) { p(`- ✗ ${c.id}: kcal ${k} vs ${m.kcal}, margen ${c.marginPct} vs ${m.margin_pct}, rango ${lo}-${hi} vs ${m.kcal_min}-${m.kcal_max}`); bad++; }
  }
  p(bad ? `\n${bad} discrepancias.` : "\nTodos los componentes coinciden con el archivo (valor, margen y rango).");
}
console.log(out.join("\n"));
