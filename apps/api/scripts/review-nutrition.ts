// Informe para el revisor de las fichas nutricionales: qué está sin validar, qué es supuesto y qué es incoherente.
// Uso: pnpm review:nutrition [--delta <ruta a ahu_nutricion_delta_v1.json>]   (con --delta verifica los valores contra el archivo)
import { readFileSync } from "node:fs";
import { BEVERAGES, COMPONENTS, DISH_CURATION, MD_SOURCE, NUTRITION_CATALOG_VERSION, NUTRITION_DISHES, NUTRITION_INCONSISTENCIES, SIZES, SOUPS, coreNotMonotonic, pendingNutritionReview } from "@ahu/content";

const out: string[] = []; const p = (s = "") => out.push(s);
p(`# Informe de revisión nutricional · catálogo ${NUTRITION_CATALOG_VERSION}`);
p(`Fuente de las fichas: ${MD_SOURCE.file} (sha256 ${MD_SOURCE.sha256.slice(0, 12)}…). Revisor: Mgtr. Guillermo Suco. Pendientes de aprobar: ${pendingNutritionReview().length}.\n`);

p("## 1. Lo que NO está validado (resumen)");
p(`- 48 fichas (12 platos × 4 tamaños): valores CANDIDATOS de la base; ninguno revisado por un profesional.`);
p(`- Los tamaños Pequeña/Grande/Extra grande son exactamente Regular × 0,65 / 1,35 / 1,75 en las 12 fichas: ${NUTRITION_DISHES.every((d) => d.sizes.P.flags.uniformScaling && d.sizes.G.flags.uniformScaling && d.sizes.XG.flags.uniformScaling) ? "SÍ, todas" : "no todas"}. Las descripciones de tamaño no siempre coinciden con esa escala (Doc 06 §8.1).`);
p("- Parrillada: no está en los datos; el lugar 12 lo ocupa el Churrasco (decisión de producto, a confirmar).");
p("- Ningún valor por ingrediente tiene cita específica (Doc 06 §8.5.1): el archivo delta lista 3 fuentes generales.");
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
p("| componente | unidad | kcal | margen | procedencia |"); p("|---|---|---|---|---|");
for (const c of Object.values(COMPONENTS)) p(`| ${c.label} | ${c.unit} | ${c.perUnit.kcal.toFixed(1)} | ${c.marginPct} % | ${c.sourceRef} |`);

p("\n## 6. Bebidas y sopas");
for (const b of BEVERAGES) p(`- ${b.label} (${b.unit}): ${b.n.kcal} kcal${b.sweetener ? `. SUPUESTO: ${b.sweetener.sugarNote} ${b.sweetener.steviaNote}` : ""}`);
for (const s of SOUPS) p(`- ${s.label} (${s.unit}): ${s.n.kcal} kcal. (El Doc 01 nombraba «caldo con verduras» y «sopa espesa de papa»; se usan las del archivo delta.)`);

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
