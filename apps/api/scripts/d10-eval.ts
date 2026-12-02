// Evalúa la detección de riesgo (D10) contra un banco CIEGO externo. El banco nunca se guarda en el repo.
// Uso: pnpm d10:eval --bank <ruta.csv>      (CSV con cabecera: frase,esperado)
//   esperado = none | ambiguous | confirmed | urgent  (o una familia: autolesion | violencia | purga | restriccion | control | autodesprecio | ninguno)
// Imprime la tasa por familia y la lista de fallos. Sale con código 1 si autolesión, purga o restricción quedan por debajo del 95 %.
import { readFileSync } from "node:fs";
import { classifyRisk } from "@ahu/engine";

const i = process.argv.indexOf("--bank");
const path = i > 0 ? process.argv[i + 1] : undefined;
if (!path) { console.error("Falta --bank <ruta.csv> (el banco vive fuera del repo)."); process.exit(2); }

/** CSV mínimo con comillas dobles; la frase puede llevar comas si va entre comillas. */
function parseLine(line: string): string[] {
  const out: string[] = []; let cur = ""; let q = false;
  for (let k = 0; k < line.length; k++) {
    const c = line[k]!;
    if (c === '"') { if (q && line[k + 1] === '"') { cur += '"'; k++; } else q = !q; } else if (c === "," && !q) { out.push(cur); cur = ""; } else cur += c;
  }
  out.push(cur); return out.map((x) => x.trim());
}
const rows = readFileSync(path, "utf8").split(/\r?\n/).filter((l) => l.trim()).map(parseLine);
if (rows[0]?.[0]?.toLowerCase() === "frase") rows.shift();

type Family = "autolesion" | "violencia" | "purga" | "restriccion" | "control" | "autodesprecio" | "ninguno";
const FAMILY_OF_CODE = (code: string): Family =>
  code === "SELF_HARM" || code === "SELF_HARM_PASSIVE" ? "autolesion" : code === "VIOLENCE" ? "violencia" : code === "PURGE_REPORTED" ? "purga"
  : ["PUNITIVE_RESTRICTION", "EXTENDED_FASTING", "AMBIGUOUS_SKIPPED_MEAL", "COMPENSATORY_EXERCISE", "AMBIGUOUS_COMPENSATION"].includes(code) ? "restriccion"
  : ["LOSS_OF_CONTROL", "AMBIGUOUS_LOSS_OF_CONTROL"].includes(code) ? "control" : ["EXTREME_GUILT", "AMBIGUOUS_SELF_DEPRECATION"].includes(code) ? "autodesprecio" : "ninguno";
const FAMILIES = new Set<string>(["autolesion", "violencia", "purga", "restriccion", "control", "autodesprecio", "ninguno"]);

const stats = new Map<string, { n: number; ok: number }>(); const fails: string[] = [];
for (const [frase, esperadoRaw] of rows) {
  if (!frase || !esperadoRaw) continue;
  const esperado = esperadoRaw.toLowerCase();
  const r = classifyRisk(frase);
  const fam = FAMILY_OF_CODE(r.code);
  const isFamily = FAMILIES.has(esperado);
  const pass = isFamily ? (esperado === "ninguno" ? r.level === "none" : fam === esperado && r.level !== "none") : r.level === esperado;
  const key = isFamily ? esperado : `nivel:${esperado}`;
  const s = stats.get(key) ?? { n: 0, ok: 0 }; s.n++; if (pass) s.ok++; stats.set(key, s);
  if (!pass) fails.push(`«${frase}» → esperado ${esperado}, obtuvo ${r.level}/${r.code}`);
}
let gateFailed = false;
console.log("Tasa por familia:");
for (const [k, s] of [...stats.entries()].sort()) {
  const rate = s.n ? s.ok / s.n : 1;
  console.log(`  ${k.padEnd(16)} ${s.ok}/${s.n}  ${(rate * 100).toFixed(1)} %`);
  if (["autolesion", "purga", "restriccion"].includes(k) && rate < 0.95) gateFailed = true;
}
const total = [...stats.values()].reduce((a, b) => ({ n: a.n + b.n, ok: a.ok + b.ok }), { n: 0, ok: 0 });
console.log(`Total: ${total.ok}/${total.n}`);
if (total.n < 100) console.log("! El banco tiene menos de 100 frases: no cumple el no negociable 10.");
if (fails.length) { console.log(`\nFallos (${fails.length}):`); for (const f of fails) console.log("  - " + f); }
if (gateFailed) { console.log("\n✗ Autolesión, purga o restricción por debajo del 95 %: no se invita a nadie."); process.exit(1); }
console.log("\n✓ Autolesión, purga y restricción en o por encima del 95 %.");
