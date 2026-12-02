// Lista de verificación previa al piloto con personas reales. Sale con código 1 mientras falte algo.
// Uso: pnpm check:pilot
import { FLAGS } from "@ahu/shared";
import { pendingWeeklyReview, ADJUSTED_ITEMS, COACH_CONSENT, COMPONENTS, HELP_RESOURCES_META, NUTRITION_INCONSISTENCIES, PILOT_OWNER, SAFETY_TEXTS, pendingNutritionReview, pendingSafetyReview, safetyText } from "@ahu/content";

const problems: string[] = []; const warnings: string[] = [];

// 1) Textos de seguridad: los aprueba el responsable profesional (packages/content/src/safety.ts → review.status).
const pending = pendingSafetyReview();
// Regla no negociable 3: un texto pendiente nunca se muestra (se usa el último aprobado o el más cercano). Eso no bloquea el piloto;
// bloquea solo que una clave NO tenga ningún texto aprobado que mostrar.
const unshowable = Object.keys(SAFETY_TEXTS).filter((k) => { try { return safetyText(k).review.status !== "approved"; } catch { return true; } });
if (unshowable.length) problems.push(`Textos de seguridad sin ningún texto aprobado que mostrar: ${unshowable.join(", ")}`);
if (pending.length) warnings.push(`Textos de seguridad nuevos pendientes de revisión (${pending.length}/${Object.keys(SAFETY_TEXTS).length}): ${pending.join(", ")}. Mientras tanto la app muestra el último texto aprobado o el más cercano.`);

// 2) Recursos de ayuda: re-verificar con la periodicidad acordada.
const due = new Date(HELP_RESOURCES_META.providedAt); due.setDate(due.getDate() + HELP_RESOURCES_META.reverifyEveryDays);
if (new Date() > due) problems.push(`Los recursos de ayuda se verificaron el ${HELP_RESOURCES_META.providedAt}; toca re-verificarlos (cada ${HELP_RESOURCES_META.reverifyEveryDays} días).`);

// 3) Consentimientos del coach: texto aún en borrador => revisión legal y de privacidad pendiente.
for (const [k, c] of Object.entries(COACH_CONSENT)) if (c.version.includes("borrador")) problems.push(`Texto de consentimiento «${k}» en borrador (${c.version}): falta revisión legal y de privacidad.`);

// 4) Nutrición (B3): las fichas las aprueba el responsable; sin aprobación, el Constructor solo se sirve en modo demostración.
const nutPending = pendingNutritionReview();
// Los conjuntos de referencia son la compuerta; un plato nuevo en revisión se muestra con etiqueta (bandera nutritionShowPendingDishes) y solo avisa.
const nutBlocking = FLAGS.nutritionShowPendingDishes ? nutPending.filter((k) => k.startsWith("set:")) : nutPending;
const nutDishes = nutPending.filter((k) => !nutBlocking.includes(k));
if (nutBlocking.length) problems.push(`Fichas y referencias nutricionales sin aprobar (${nutBlocking.length}): ${nutBlocking.join(", ")}`);
if (nutDishes.length) warnings.push(`Platos nuevos en revisión de R-01 (${nutDishes.length}): ${nutDishes.join(", ")}. Se muestran con la etiqueta «en revisión».`);
const demoComps = Object.values(COMPONENTS).filter((c) => c.source !== "md-derived").length;
warnings.push(`Nutrición: ${demoComps} componentes con valores del archivo delta (citas del proveedor por receta, no por código de alimento), ${ADJUSTED_ITEMS.length} ajustes del proveedor sin segunda fuente, y ${NUTRITION_INCONSISTENCIES.length} componentes incompatibles con su ficha (ver \`pnpm review:nutrition\`). Los márgenes son supuestos, no intervalos medidos.`);

// 4b) Revisión dominical, «Desde tu inicio», medidas y oferta (B4): textos y parámetros los aprueba el responsable.
const weeklyPending = pendingWeeklyReview();
if (weeklyPending.length) problems.push(`Textos de revisión semanal, medidas, oferta y meta sin aprobar (${weeklyPending.length}): ${weeklyPending.join(", ")}`);
warnings.push("Medidas: la estimación Navy es aproximada (error de varios puntos) y no fue validada para la población ecuatoriana; el precio de la oferta (USD 14,99/mes) es una hipótesis comercial sin cobro.");

// 5) Responsable del piloto (D10): debe existir un procedimiento real.
if (!PILOT_OWNER.email) problems.push("Falta el responsable del piloto.");
// Procedimiento D10 confirmado por el responsable el 2026-12-01 (docs/PILOTO_RESPONSABLE.md).
warnings.push("Correr `pnpm coach:eval` contra el modelo real en Bedrock y revisar las respuestas (rúbrica 0-2): todavía no se ha ejecutado.");
// Aviso de riesgos y política de datos: revisión jurídica favorable, confirmada por el responsable el 2026-12-01 (sin documento en el repositorio).

console.log("Verificación previa al piloto\n");
for (const p of problems) console.log(`✗ ${p}`);
for (const w of warnings) console.log(`! ${w}`);
if (!problems.length) console.log("✓ Sin bloqueos automáticos (revisa las advertencias).");
process.exit(problems.length ? 1 : 0);
