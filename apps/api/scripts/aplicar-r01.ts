// Lee el paquete final devuelto por el Revisor externo R-01 y aplica sus marcas.
// Uso: pnpm r01:aplicar <archivo.md>
//  - «[x] Aprobado»  → se anota en packages/content/src/r01-approvals.ts (seg:<clave>, ej:<AHU-Exx>); los demás elementos
//    (nut:*, mano:*) ya constan como aprobados en su documento de revisión y solo se cuentan.
//  - «[x] Cambiar: texto» → queda como tarea con su texto en docs/fuentes/para_R01/cambios_pedidos.md.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface Marks { approved: string[]; changes: { id: string; text: string }[]; unmarked: string[] }

/** Lee las marcas de un paquete: un elemento empieza en `⟦id⟧` y termina en su línea «Respuesta:». */
export function parseMarks(md: string): Marks {
  const out: Marks = { approved: [], changes: [], unmarked: [] };
  let id: string | null = null;
  for (const line of md.split("\n")) {
    const h = /⟦([^⟧]+)⟧/.exec(line);
    if (h && line.startsWith("#")) { id = h[1]!; continue; }
    if (id && /^Respuesta:/.test(line)) {
      const ap = /\[[xX]\]\s*Aprobado/.test(line);
      const ch = /\[[xX]\]\s*Cambiar:\s*(.*)$/.exec(line);
      const text = ch ? ch[1]!.replace(/_+/g, "").trim() : "";
      if (ap && !ch) out.approved.push(id);
      else if (ch && !ap) out.changes.push({ id, text: text || "(sin texto: pedir a R-01 que lo aclare)" });
      else out.unmarked.push(id);
      id = null;
    }
  }
  return out;
}

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..", "..");
export function registryTs(entries: Record<string, string>): string {
  const body = Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)).map(([k, d]) => `  ${JSON.stringify(k)}: { reviewedAt: ${JSON.stringify(d)} },`).join("\n");
  return `/**
 * Respuestas del Revisor externo R-01 al paquete final (\`docs/fuentes/para_R01/paquete_final.md\`).
 * Lo reescribe \`pnpm r01:aplicar <archivo>\` a partir de las marcas «Aprobado» del paquete devuelto; no se edita a mano.
 * Claves: \`seg:<clave del texto de seguridad>\` (aprueba su última versión) y \`ej:<AHU-Exx>\` (aprueba la ficha y sus dibujos).
 */
export interface R01Approval { reviewedAt: string }
export const R01_APPROVALS: Readonly<Record<string, R01Approval>> = {
${body}${body ? "\n" : ""}};
`;
}

async function main() {
  const file = process.argv[2];
  if (!file) { console.error("Uso: pnpm r01:aplicar <archivo.md>"); process.exit(1); }
  const m = parseMarks(readFileSync(resolve(file), "utf8"));
  const regPath = join(repo, "packages", "content", "src", "r01-approvals.ts");
  const { R01_APPROVALS } = await import("@ahu/content");
  const today = new Date().toISOString().slice(0, 10);
  const entries: Record<string, string> = Object.fromEntries(Object.entries(R01_APPROVALS).map(([k, v]) => [k, v.reviewedAt]));
  for (const id of m.approved) if (id.startsWith("seg:") || id.startsWith("ej:")) entries[id] = entries[id] ?? today;
  for (const c of m.changes) delete entries[c.id]; // lo que pide cambios deja de contar como aprobado
  writeFileSync(regPath, registryTs(entries));
  const tasks = join(repo, "docs", "fuentes", "para_R01", "cambios_pedidos.md");
  writeFileSync(tasks, ["# Cambios pedidos por el Revisor externo R-01", "", `Aplicado el ${today}. Cada fila es una tarea con el texto de R-01.`, "", "| Elemento | Qué pidió | Estado |", "|---|---|---|", ...m.changes.map((c) => `| ${c.id} | ${c.text.replace(/\|/g, "/")} | Esperando a Guillermo Suco (aplicar el cambio y volver a enviar a R-01) |`), ""].join("\n"));
  console.log(`Aprobados: ${m.approved.length} · Cambios pedidos: ${m.changes.length} · Sin marcar: ${m.unmarked.length}`);
  if (m.unmarked.length) console.log("Sin marcar:", m.unmarked.join(", "));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await main();
