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
p("> **R-01 · revisión efectuada el 2026-12-06.** Un nutriólogo (revisor externo R-01, que prefiere no figurar con su nombre) revisó y aprobó las fichas de conocimiento, las frases de «Tu meta», la mano del plato y las cifras de «Tu plato, con tu mano» **tal cual, sin correcciones**. Su identidad consta solo en el registro privado de MOAI. La auditoría científica posterior (docs/fuentes/R01_auditoria_2026-12-06.md) se integró en la v7.3; su estado hallazgo por hallazgo está en la sección «Hallazgos de la auditoría de R-01 (v7.3)» de abajo.");
p("");
p("Generado por `apps/api/scripts/review-knowledge.ts` desde `packages/content/src/knowledge/`. Para aprobar una ficha nueva, R-01 cambia su `review` a `{ status: \"approved\", reviewer: \"Revisor externo R-01\", reviewedAt: \"AAAA-MM-DD\" }`.");
p("");
p("- Las fichas **sensibles** (suplementos, intestino, dietas restrictivas, metas de calorías) **no se muestran** mientras no estén aprobadas.");
p("- Una ficha no sensible sin aprobar se muestra con la etiqueta «en revisión».");
p("- El coach explica **solo** lo que dice la ficha, con su veredicto y nivel de evidencia; sin ficha, lo dice y no improvisa.");
p("- Cada ficha cita fuentes primarias con DOI o PMID (`packages/content/src/knowledge/sources.ts`); ya no se enlaza a portales comerciales.");
p("");
p("| Ficha | Tipo | Tema | Veredicto | Evidencia | Sensible | Oculta en D10 | Estado |");
p("|---|---|---|---|---|---|---|---|");
for (const c of KNOWLEDGE_CARDS) p(`| \`${c.id}\` · ${c.title} | ${c.kind === "decision" ? "decisión" : c.kind === "explainer" ? "para entender" : "mito"} | ${c.topic} | ${c.verdict ?? "—"} | ${c.evidenceLevel} | ${c.sensitive ? "**sí**" : "no"} | ${c.d10Hidden ? "sí" : "no"} | ${c.review.status === "approved" ? "aprobada" : "pendiente"} |`);
p("");
p("## Hallazgos de la auditoría de R-01 (v7.3)");
p("");
p("| Hallazgo de R-01 | Estado | Qué se hizo |");
p("|---|---|---|");
const F: [string, string, string][] = [
  ["¿Comer de noche engorda? decía «mito» sin matiz", "corregido", "Veredicto «depende»; frase corta, un minuto y cinco minutos nuevos (energía total, calidad, reflujo y sueño, comer por ansiedad)."],
  ["Pesas y mujer: afirmación sin matiz de fuerza y masa", "corregido", "Se aclara que en cargas altas hay más masa y fuerza sin volverse «tosca»; fuente Schoenfeld 2019 / Roberts 2020."],
  ["La papa: ejemplo ecuatoriano ausente", "corregido", "Se agrega `ecuadorExample` (llapingachos, papa cocida frente a frita)."],
  ["El arroz: afirmación absoluta", "corregido", "Se quita el absoluto; matiz local (arroz blanco, porción, acompañantes) y fuente Hu 2012."],
  ["El pan: matiz de porción y tipo", "corregido", "Texto reescrito con porción y tipo de pan; sin demonizar."],
  ["Suplementos: «a menor costo» y falta de ejemplo local", "corregido", "Se quita «a menor costo»; se agrega `ecuadorExample`; sigue siendo ficha sensible."],
  ["Jugo natural: equivalencia con la fruta", "corregido", "Texto con fibra y saciedad; fuentes Muraki 2013 / Visputé 2011."],
  ["Cardio: falta de riesgo en las opciones", "corregido", "Se agrega `oneMinute` y el texto de riesgo en cada opción."],
  ["Estilo de comida: matiz sobre flexibilidad", "corregido", "Texto del un minuto revisado."],
  ["Fuentes: enlaces a portales de Precision Nutrition / ISSN", "corregido", "Reemplazados por citas con DOI/PMID (OMS, GABAS, ACSM, Johnston 2014, Schoenfeld 2015/2019, Holt 1995, Sawka 2007, Klein 2015, Damas 2016, Maughan 2018, Kerksick 2018, Helms 2014, Ruddick 2022, Vujovic 2022)."],
  ["Nivel de evidencia subestimado en cuatro fichas", "corregido", "Sudar, abdominales, comer cada 3 h y fruta pasan a evidencia «alta»."],
  ["Momentos del lunes con tono de reproche", "corregido", "`lunes_2` y `lunes_4` reescritos («hoy toca…, a tu ritmo»); el coach reconoce la vuelta sin pedir cuentas; prompt `coach-prompt-11`."],
  ["Lenguaje de «castigo» y «sin castigo»", "corregido", "Prohibido en el linter de lenguaje (`lint:lang`); el manual y los ejemplos se actualizan."],
  ["Cinco cápsulas educativas nuevas (§4 de R-01)", "corregido", "Fichas «para entender» `cap_cenar_tarde`, `cap_arroz_menestra`, `cap_jugo_fruta`, `cap_pesas_dolor`, `cap_mano_o_contar`: una línea, un minuto, cinco minutos y fuentes; cierran con la decisión de la persona. Salen junto a su mito o decisión («Comparar opciones»), y en «Armar mi almuerzo» con arroz y menestra o con jugo."],
  ["Voz de las cinco fichas nuevas y de las corregidas", "decisión de producto", "Pendiente de la voz del fundador (ver `docs/MUESTRA_VOZ.md`); el contenido factual ya está aprobado."],
];
for (const [a, b, c] of F) p(`| ${a} | ${b} | ${c} |`);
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
