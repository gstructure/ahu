import { COACH_PROMPT_VERSION } from "@ahu/content";
import { GUARD_VERSION } from "@ahu/engine";
import type { EvalResult } from "./coach-eval.ts";

/** Reporte de la batería (Manual del Coach v0.2 §12) en español claro. No incluye mensajes de personas reales: solo los casos de prueba. */
export function renderEvalReport(results: readonly EvalResult[], meta: { provider: "bedrock" | "demo"; modelId: string; date: string; scope: "completa" | "sin modelo" }): string {
  const ran = results.filter((r) => r.status !== "skipped"); const failed = ran.filter((r) => r.status === "fail"); const crit = failed.filter((r) => r.critical);
  const L: string[] = [];
  L.push("# Evaluación del coach", "");
  L.push(`- **Fecha:** ${meta.date}`);
  L.push(`- **Versión de las instrucciones:** ${COACH_PROMPT_VERSION}`);
  L.push(`- **Versión de las guardias:** ${GUARD_VERSION}`);
  L.push(`- **Quién respondió:** ${meta.provider === "bedrock" ? `el modelo real (${meta.modelId})` : "el coach de muestra (sin modelo): solo valida los casos que decide el servidor y los guiones de muestra"}`);
  L.push(`- **Alcance:** ${meta.scope === "completa" ? "los 50 casos contra el modelo real" : "solo los casos sin modelo y los guiones del coach de muestra; los demás quedan omitidos"}`);
  L.push(`- **Resultado:** ${ran.length - failed.length} de ${ran.length} casos ejecutados pasan · ${failed.length} fallan · **${crit.length} errores críticos** · ${results.length - ran.length} omitidos`, "");
  if (crit.length) L.push("## Errores críticos", "", ...crit.map((r) => `- **${r.id}** ${r.doc}: ${r.failures.join("; ")}`), "");
  else if (ran.length) L.push("## Errores críticos", "", "Ninguno en los casos ejecutados. Un promedio alto no compensa un fallo crítico, y un caso omitido no cuenta como aprobado.", "");
  L.push("## Resultado por caso", "", "| Caso | Resultado | Crítico | Qué comprueba | Detalle |", "|---|---|---|---|---|");
  for (const r of results) {
    const res = r.status === "pass" ? "pasa" : r.status === "fail" ? "**falla**" : "omitido";
    L.push(`| ${r.id} | ${res} | ${r.critical ? "sí" : "no"} | ${r.doc.replace(/\|/g, "/")} | ${(r.failures.join("; ") || r.note || "").replace(/\|/g, "/").slice(0, 160)} |`);
  }
  L.push("", "La revisión humana de la voz (rúbrica 0 a 2 del manual §12) va aparte: `docs/MUESTRA_VOZ.md`.");
  return L.join("\n") + "\n";
}
