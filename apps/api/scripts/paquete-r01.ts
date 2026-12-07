// Arma el paquete final para el Revisor externo R-01: un solo documento con marcas «Aprobado» / «Cambiar» para responder en una pasada.
// Uso: pnpm paquete:r01   → docs/fuentes/para_R01/{paquete_final.md, paquete_final.pdf, ejercicios/*.svg}
// Cada elemento lleva un identificador entre ⟦ ⟧ y una línea de respuesta que lee `pnpm r01:aplicar`.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COMPONENTS, HAND_DOES, MACRO_LINES, NUTRITION_DISHES, SAFETY_TEXTS, SIZE_LABEL, exerciseSheets, type Pose, type Prop } from "@ahu/content";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "docs", "fuentes", "para_R01");
mkdirSync(join(root, "ejercicios"), { recursive: true });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Cuándo se activa cada mensaje de seguridad (para que R-01 vea el contexto, no solo el texto). */
const WHEN: Record<string, string> = {
  urgent_generic: "Síntomas agudos o peligro inmediato (sin autolesión): se muestra junto a ECU 911 y las líneas de ayuda.",
  urgent_self_harm: "La persona habla de hacerse daño o de quitarse la vida: urgencia, ECU 911 primero.",
  urgent_self_harm_passive: "Ideación pasiva («sería mejor no estar», «no despertar»): urgencia con líneas de ayuda.",
  support_violence: "La persona cuenta que alguien la golpea, amenaza o controla: apoyo con 911 y 1800 DELITO.",
  support_only: "Restricción o compensación tras comer: acompañamiento sin recortes ni planes.",
  support_purge: "Vómito provocado, laxantes o diuréticos para bajar de peso.",
  support_restriction: "Días sin comer para compensar.",
  support_exercise: "Entrenar para «pagar» una comida.",
  support_self_worth: "Autodesprecio corporal con comida o cuerpo.",
  clarify: "Frase ambigua sobre comer o compensar: pregunta para entender.",
  clarify_self_worth: "Autodesprecio ambiguo: pregunta si fue por una comida o es una sensación frecuente.",
  clarify_loss_of_control: "«No pude parar de comer»: pregunta si fue puntual o frecuente.",
  training_pain: "Dolor o molestia al hacer un ejercicio (fuera del protocolo de emergencia).",
  paused_mode: "Protección activa: el coach no propone ajustes de comida ni cambios al plan.",
};
const MARK = "Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________";

const color = (s: string) => s.replace(/var\(--selva\)/g, "#1F5A45").replace(/var\(--papel\)/g, "#F7F5F0").replace(/var\(--tinta-2\)/g, "#4A544E").replace(/var\(--tinta\)/g, "#1C2420").replace(/var\(--linea\)/g, "#CFCAC0").replace(/var\(--arcilla\)/g, "#F3E6DA");
const L = (a: readonly [number, number], b: readonly [number, number]) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
const limb = (pts: readonly (readonly [number, number])[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join("");
const prop = (p: Prop): string => p.k === "db"
  ? `<g stroke="#1C2420" stroke-width="3" stroke-linecap="round"><path d="${L([p.at[0] - 4, p.at[1]], [p.at[0] + 4, p.at[1]])}"/><path d="${L([p.at[0] - 4, p.at[1] - 3], [p.at[0] - 4, p.at[1] + 3])}"/><path d="${L([p.at[0] + 4, p.at[1] - 3], [p.at[0] + 4, p.at[1] + 3])}"/></g>`
  : p.k === "block" ? `<rect x="${p.at[0]}" y="${p.at[1]}" width="${p.w}" height="${p.h}" rx="1.5" fill="#F3E6DA" stroke="#4A544E" stroke-width="0.8"/>`
    : `<path d="${L(p.from, p.to)}" stroke="#4A544E" stroke-width="2" stroke-linecap="round"/>`;
/** Mismo dibujo que `PoseFigure` de la web, con colores fijos. */
function svgOf(pose: Pose): string {
  const toe = (l: Pose["leg"]) => l[2] ?? ([l[1][0] + 7, 72] as const);
  const st = 'stroke="#1F5A45" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  return color(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" width="240" height="160"><rect width="120" height="80" fill="#F7F5F0"/><path d="M2 72H118" stroke="#CFCAC0" stroke-width="1.5"/>${(pose.props ?? []).map(prop).join("")}`
    + (pose.leg2 ? `<path d="${limb([pose.hip, pose.leg2[0], pose.leg2[1], toe(pose.leg2)])}" ${st} opacity="0.45"/>` : "")
    + (pose.arm2 ? `<path d="${limb([pose.neck, ...pose.arm2])}" ${st} opacity="0.45"/>` : "")
    + `<path d="${L(pose.neck, pose.hip)}" ${st}/><path d="${limb([pose.hip, pose.leg[0], pose.leg[1], toe(pose.leg)])}" ${st}/><path d="${limb([pose.neck, ...pose.arm])}" ${st}/><circle cx="${pose.head[0]}" cy="${pose.head[1]}" r="5.5" fill="#F7F5F0" stroke="#1F5A45" stroke-width="3"/></svg>`);
}

const md: string[] = []; const html: string[] = [];
const H = (n: 1 | 2 | 3, t: string) => { md.push(`${"#".repeat(n)} ${t}`, ""); html.push(`<h${n}>${esc(t)}</h${n}>`); };
const P = (t: string) => { md.push(t, ""); html.push(`<p>${esc(t)}</p>`); };
const mark = () => { md.push(MARK, ""); html.push(`<p class="mark">${esc(MARK)}</p>`); };

H(1, "Paquete final para el Revisor externo R-01");
P("Un solo documento con todo lo que R-01 dijo que revisaría para firmar. Al lado de cada elemento hay una línea de respuesta: marca [x] en «Aprobado» o en «Cambiar» y escribe qué cambiar. Devuelve el archivo .md con las marcas; un comando las aplica.");
P("No contiene datos de personas. Generado por `pnpm paquete:r01`.");

H(2, "1. Mensajes de seguridad");
P("Texto literal de la última versión de cada mensaje de `packages/content/src/safety.ts`, con su id, cuándo se activa y su estado actual.");
for (const [key, t] of Object.entries(SAFETY_TEXTS)) {
  H(3, `⟦seg:${key}⟧ ${key}`);
  P(`Cuándo se activa: ${WHEN[key] ?? "ver safety.ts"}`);
  P(`Estado actual: ${t.review.status === "approved" ? `Aprobado (${t.review.reviewedAt})` : "Esperando a Revisor externo R-01"}`);
  md.push(`> ${t.text}`, ""); html.push(`<blockquote>${esc(t.text)}</blockquote>`);
  mark();
}

const sheets = exerciseSheets();
H(2, `2. Ejercicios: fichas y dibujos (${sheets.length})`);
P("Hoja de contacto: nombre, los dos dibujos (inicio y final) y la ficha de cada ejercicio.");
for (const s of sheets) {
  writeFileSync(join(root, "ejercicios", `${s.id}_inicio.svg`), svgOf(s.poses.start));
  writeFileSync(join(root, "ejercicios", `${s.id}_final.svg`), svgOf(s.poses.end));
  H(3, `⟦ej:${s.id}⟧ ${s.id} · ${s.name}`);
  md.push(`![${s.name}, inicio](ejercicios/${s.id}_inicio.svg) ![${s.name}, final](ejercicios/${s.id}_final.svg)`, "");
  html.push(`<div class="pair">${svgOf(s.poses.start)}${svgOf(s.poses.end)}</div>`);
  P(`Prepara: ${s.setup}`); P(`Tres claves: ${s.cues.join(" · ")}`); P(`Cuida: ${s.mistakes.join(" · ")}`); P(`Se siente: ${s.feel}`);
  mark();
}

H(2, "3. Base nutricional");
P("Exportación completa en `componentes.csv` y `platos.csv` (misma carpeta). Aquí, un resumen para marcar.");
const prov = Object.values(COMPONENTS).filter((c) => c.provisional);
H(3, `⟦nut:componentes⟧ Componentes (${Object.keys(COMPONENTS).length}; ${prov.length} con valor de trabajo)`);
P(`Valores de trabajo (provisionales): ${prov.map((c) => c.id).join(", ")}.`);
mark();
H(3, `⟦nut:platos⟧ Platos (${NUTRITION_DISHES.length} × 4 tamaños)`);
for (const d of NUTRITION_DISHES) { const n = d.sizes.M.reference; const l = `${d.name} (${SIZE_LABEL.M}): ${Math.round(n.kcal)} kcal · P ${Math.round(n.protein_g)} g · C ${Math.round(n.carbs_g)} g · G ${Math.round(n.fat_g)} g`; md.push(`- ${l}`); html.push(`<p class="row">${esc(l)}</p>`); }
md.push(""); mark();

H(2, "4. Cifras de la mano y de «Tu plato, con tu mano»");
H(3, "⟦mano:partes⟧ Qué mide cada parte de la mano");
for (const [k, t] of Object.entries(HAND_DOES)) P(`${k}: ${t}`);
mark();
H(3, "⟦mano:macros⟧ Líneas de qué hace cada macro");
for (const [k, t] of Object.entries(MACRO_LINES)) P(`${k}: ${t}`);
mark();
H(3, "⟦mano:cifras⟧ Cifras de referencia de «Tu plato, con tu mano»");
P("Palma ≈ 30 g de proteína (200 kcal) · Puño ≈ 40 g de carbohidrato (180 kcal) · Pulgar ≈ 10 g de grasa (90 kcal) · Mitad del plato en verduras (50 kcal). Referencia para un plato normal, no una meta.");
mark();

writeFileSync(join(root, "paquete_final.md"), md.join("\n"));
const css = "body{font-family:Arial,sans-serif;max-width:760px;margin:24px auto;color:#1C2420;font-size:13px}h1{font-size:22px}h2{font-size:18px;page-break-before:always}h3{font-size:14px;margin:18px 0 4px}p{margin:4px 0}.mark{margin:6px 0 14px;font-weight:bold}blockquote{margin:6px 0;padding:6px 10px;background:#F3E6DA;border-radius:6px}.pair{display:flex;gap:8px}.pair svg{width:240px;height:160px}.row{margin:2px 0}";
const out = join(root, "paquete_final.html");
writeFileSync(out, `<!doctype html><html lang="es"><meta charset="utf-8"><title>Paquete final para R-01</title><style>${css}</style><body>${html.join("\n")}</body></html>`);

// PDF con el Chromium que ya trae el entorno (se omite sin romper si no está).
try {
  const { chromium } = createRequire(import.meta.url)("playwright") as { chromium: { launch: () => Promise<any> } };
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto("file://" + out); await pg.pdf({ path: join(root, "paquete_final.pdf"), format: "A4", margin: { top: "14mm", bottom: "14mm", left: "12mm", right: "12mm" }, printBackground: true });
  await b.close();
} catch (e) { console.warn("PDF no generado:", (e as Error).message); }
console.log(`Paquete listo en ${root}`);
