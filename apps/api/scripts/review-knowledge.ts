// Genera docs/REVISION_CONOCIMIENTO.md: la lista de fichas de conocimiento para que R-01 las revise.
// Uso: pnpm --filter @ahu/api exec tsx scripts/review-knowledge.ts
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COACH_MOMENTS, KNOWLEDGE_CARDS } from "@ahu/content";

const out: string[] = [];
const p = (s = "") => out.push(s);
p("# Revisión del conocimiento (pilar «Aprender para elegir»)");
p("");
p("Generado por `apps/api/scripts/review-knowledge.ts` desde `packages/content/src/knowledge/`. **R-01** revisa cada ficha y, para aprobarla, cambia su `review` a `{ status: \"approved\", reviewer: \"Revisor externo R-01\", reviewedAt: \"AAAA-MM-DD\" }`.");
p("");
p("- Las fichas **sensibles** (suplementos, intestino, dietas restrictivas, metas de calorías) **no se muestran** hasta que estén aprobadas.");
p("- Las demás se muestran con la etiqueta «en revisión».");
p("- El coach explica **solo** lo que dice la ficha, con su veredicto y nivel de evidencia; sin ficha, lo dice y no improvisa.");
p("- Las URL de las fuentes son de portada o páginas de referencia: conviene que R-01 confirme la cita exacta de cada afirmación.");
p("");
p("| Ficha | Tipo | Tema | Veredicto | Evidencia | Sensible | Oculta en D10 | Estado |");
p("|---|---|---|---|---|---|---|---|");
for (const c of KNOWLEDGE_CARDS) p(`| \`${c.id}\` · ${c.title} | ${c.kind === "decision" ? "decisión" : "mito"} | ${c.topic} | ${c.verdict ?? "—"} | ${c.evidenceLevel} | ${c.sensitive ? "**sí**" : "no"} | ${c.d10Hidden ? "sí" : "no"} | ${c.review.status === "approved" ? "aprobada" : "pendiente"} |`);
p("");
p("## Qué revisar en cada ficha");
for (const c of KNOWLEDGE_CARDS) {
  p("");
  p(`### ${c.title} (\`${c.id}\`)`);
  p(`- **Pregunta:** ${c.question}`);
  p(`- **Respuesta corta${c.verdict ? ` (${c.verdict})` : ""}:** ${c.short}`);
  p(`- **Un minuto:** ${c.layers.oneMinute}`);
  p(`- **Cinco minutos:** ${c.layers.fiveMinutes}`);
  p(`- **Ejemplo de Ecuador:** ${c.ecuadorExample}`);
  p(`- **Fuentes:** ${c.layers.sources.map((s) => `[${s.label}](${s.url})`).join(" · ")}`);
  if (c.options) {
    p("- **Opciones:**");
    for (const o of c.options) p(`  - **${o.label}** — esfuerzo ${o.effort}/3, precisión ${o.precision}/3. Para: ${o.forWhom} Riesgos: ${o.risks} Efecto en la app: ${o.appEffect}${o.eligibleIf ? ` Elegible si: ${JSON.stringify(o.eligibleIf)}.` : ""}${o.d10Hidden ? " Oculta en D10." : ""}`);
    if (c.recommendation) p(`- **Recomendación determinista:** ${c.recommendation.rules.map((r) => `si ${JSON.stringify(r.when)} → ${r.pick} (${r.why})`).concat([`si no → ${c.recommendation.fallback} (${c.recommendation.fallbackWhy})`]).join("; ")}`);
  }
}
p("");
p("## Cuando el coach habla primero (banco de momentos)");
p("");
p("Los elige el motor (`selectCoachMoment`), uno al día, sin llamar al modelo, solo al abrir la app (nunca como notificación). Prioridad: regreso, lunes, complicación del día, «Un minuto». Bajo D10 solo salen los que no hablan de comida. Ninguno menciona ausencia, rachas ni «te extrañamos» (el linter lo verifica). Todas están `pending`: R-01 las aprueba cambiando `review` en `packages/content/src/coach-moments.ts`.");
for (const [id, m] of Object.entries(COACH_MOMENTS)) {
  p("");
  p(`### ${id} — ${m.where} · ${m.when}`);
  for (const v of m.variants) p(`- \`${v.id}\`${v.foodLinked ? " (habla de comida; se oculta en D10)" : ""}: ${v.text} — _${v.review.status}_`);
}
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "docs", "REVISION_CONOCIMIENTO.md"), out.join("\n") + "\n");
console.log(`ok: ${KNOWLEDGE_CARDS.length} fichas → docs/REVISION_CONOCIMIENTO.md`);
