import { MODIFIER_CITATIONS } from "./audit.generated";
import { WEIGHT_STATES, type Component, type ComponentMeta, type FullComponent } from "./types";

/**
 * Componentes de referencia. Valores del archivo «ahu_nutricion_delta_v1.json»; las citas por valor vienen del JSON auditado v2
 * (audit.generated.ts; citas del proveedor, no aprobación) y, para el chifle, derivados de la fila 52 de la base (39 g → 202 kcal).
 * Se importan solo cifras y medidas caseras: las notas del archivo usan lenguaje que el manual de identidad prohíbe.
 */
const DELTA = "ahu_nutricion_delta_v1.json";
const c = (id: string, label: string, unit: string, k: number, p: number, ch: number, f: number, marginPct: number, yapaMax: number, ref: string, source: Component["source"] = "delta-v1"): Component =>
  ({ id, label, unit, perUnit: { kcal: k, protein_g: p, carbs_g: ch, fat_g: f }, marginPct, source, sourceRef: ref, yapaMax });

const MODIFIER_OF: Record<string, string> = {
  arroz: "mod_arroz_100g", maduro: "mod_maduro_frito_60g", patacon: "mod_patacones_75g", aguacate: "mod_aguacate_40g", huevo: "mod_huevo_frito_60g",
  pollo: "mod_pechuga_pollo_60g", carne: "mod_carne_asada_60g",
  huevoduro: "mod_huevo_duro_55g", queso: "mod_queso_fresco_30g", menestra: "mod_menestra_80g", pan: "mod_pan_agua_55g", albacora: "mod_albacora_60g",
};
const ZERO_REASON = { cola_zero: "bebida sin energía por composición (endulzada sin azúcar)" } as const;
/** Peso/volumen, estado, alcohol y marca de provisional de cada componente (R-01, gobernanza de datos). Falta uno → `pnpm review:nutrition` falla. */
const M = (weight: number, weightState: ComponentMeta["weightState"], provisional: boolean, extra: Partial<ComponentMeta> = {}, volume = false): ComponentMeta => ({ ...(volume ? { volumeMl: weight } : { weightG: weight }), weightState, provisional, ...extra });
export const COMPONENT_META: Record<string, ComponentMeta> = {
  // Auditados (delta v1): el peso viene del nombre del modificador del archivo.
  arroz: M(100, "cocido", false), maduro: M(60, "frito", false), patacon: M(25, "frito", false), aguacate: M(40, "listo_para_consumir", false), huevo: M(60, "frito", false),
  huevoduro: M(55, "cocido", false), queso: M(30, "listo_para_consumir", false), menestra: M(80, "cocido", false), pan: M(55, "listo_para_consumir", false),
  albacora: M(60, "cocido", false), pollo: M(60, "cocido", false), carne: M(60, "cocido", false), chifle: M(25, "frito", false),
  // Derivados (provisionales): pesos finales de la tabla 6.1 de R-01 y gramajes implícitos de la 6.2.
  pollo_apanado: M(77, "frito", true), pollo_seco: M(67, "cocido", true), pollo_asado: M(60, "cocido", true), carne_frita: M(65, "frito", true), carne_seca: M(67, "cocido", true),
  chuleta_frita: M(71, "frito", true), chuleta_plancha: M(60, "cocido", true), chancho: M(60, "cocido", true),
  ensalada: M(80, "listo_para_consumir", true), alino: M(5, "listo_para_consumir", true, {}, true), albacora_aceite: M(60, "escurrido", true), verde_majado: M(155, "cocido", true),
  chicharron: M(30, "frito", true), curtido: M(15, "listo_para_consumir", true), caldo_salchicha: M(300, "listo_para_consumir", true, {}, true),
  pastel_carne: M(90, "frito", true), empanada_verde: M(90, "frito", true), empanada_viento: M(70, "frito", true), tortilla_verde: M(80, "frito", true), encebollado: M(495, "listo_para_consumir", true),
  cerveza: M(330, "listo_para_consumir", true, { alcoholG: 12.9 }, true), trago: M(45, "listo_para_consumir", true, { alcoholG: 14.2 }, true),
  cola_mezcla: M(200, "listo_para_consumir", true, {}, true), mezcla_jugo: M(200, "listo_para_consumir", true, {}, true), agua_tonica: M(200, "listo_para_consumir", true, {}, true),
  sin_mezcla: M(200, "listo_para_consumir", false, { zeroKcalReason: "agua o nada: no añade energía" }, true),
  cola_355: M(355, "listo_para_consumir", true, {}, true), cola_500: M(500, "listo_para_consumir", true, {}, true),
  chicharron_lado: M(70, "frito", true), chorizo: M(40, "frito", true), morcilla: M(40, "frito", true), chinchulin: M(40, "frito", true),
  cola: M(300, "listo_para_consumir", false, {}, true), cola_zero: M(300, "listo_para_consumir", false, { zeroKcalReason: ZERO_REASON.cola_zero }, true),
};

export const ALCOHOL_KCAL_PER_G = 7;
/** Atwater con alcohol: P×4 + C×4 + G×9 + alcohol×7. */
export const atwaterKcal = (n: { protein_g: number; carbs_g: number; fat_g: number }, alcoholG = 0): number => 4 * n.protein_g + 4 * n.carbs_g + 9 * n.fat_g + ALCOHOL_KCAL_PER_G * alcoholG;
/** Problemas de gobernanza de un componente (vacío = en regla). Lo usan `pnpm review:nutrition` y las pruebas. */
export function componentIssues(c: FullComponent): string[] {
  const out: string[] = [];
  if (!(c.weightG && c.weightG > 0) === !(c.volumeMl && c.volumeMl > 0)) out.push("falta peso_g o volumen_ml (uno solo)");
  if (!WEIGHT_STATES.includes(c.weightState)) out.push("falta estado_peso");
  if (typeof c.provisional !== "boolean") out.push("falta marca provisional");
  if (!c.sourceRef) out.push("falta fuente");
  if (c.perUnit.kcal <= 0 && !c.zeroKcalReason) out.push("0 kcal en algo que se come");
  const diff = Math.abs(atwaterKcal(c.perUnit, c.alcoholG) - c.perUnit.kcal);
  if (diff > 2.5) out.push(`no cuadra con Atwater (P×4 + C×4 + G×9 + alcohol×7): diferencia de ${diff.toFixed(1)} kcal`);
  return out;
}

export const COMPONENTS: Record<string, FullComponent> = Object.fromEntries([
  c("arroz", "arroz", "½ taza (100 g)", 127, 2.7, 28, 0.5, 10, 2, `${DELTA}: mod_arroz_100g`),
  c("maduro", "maduro frito", "½ unidad, 3 tajadas (60 g)", 150, 0.8, 22, 6.5, 12, 2, `${DELTA}: mod_maduro_frito_60g`),
  // El archivo da 3 unidades (75 g): se divide entre 3 para la unidad.
  c("patacon", "patacón", "1 unidad (25 g)", 64, 0.5, 25 / 3, 9.5 / 3, 12, 3, `${DELTA}: mod_patacones_75g ÷ 3`),
  c("aguacate", "aguacate", "¼ de unidad (40 g)", 71, 0.8, 3.4, 6, 10, 1, `${DELTA}: mod_aguacate_40g`),
  c("huevo", "huevo frito", "1 unidad", 104, 6.3, 0.6, 8.5, 10, 2, `${DELTA}: mod_huevo_frito_60g`),
  c("huevoduro", "huevo duro", "1 unidad (55 g)", 73, 6.3, 0.6, 5, 8, 2, `${DELTA}: mod_huevo_duro_55g`),
  c("queso", "queso fresco", "1 tajada (30 g)", 84, 5.5, 1, 6.5, 12, 1, `${DELTA}: mod_queso_fresco_30g`),
  c("menestra", "menestra", "½ cucharón (80 g)", 101, 5.2, 14.5, 2.5, 12, 2, `${DELTA}: mod_menestra_80g`),
  c("pan", "pan", "1 unidad (55 g)", 171, 4.8, 30, 3.5, 10, 1, `${DELTA}: mod_pan_agua_55g`),
  c("albacora", "albacora", "1 porción extra (60 g cocida)", 73, 15.6, 0, 1.2, 8, 2, `${DELTA}: mod_albacora_60g`),
  c("pollo", "pollo (pechuga asada)", "1 porción (60 g cocida)", 93, 18.6, 0, 2.1, 8, 2, `${DELTA}: mod_pechuga_pollo_60g`),
  c("carne", "carne de res asada", "1 porción (60 g cocida)", 106, 16.5, 0, 4.5, 10, 2, `${DELTA}: mod_carne_asada_60g`),
  // v3: preparaciones comunes donde se compra. NO hay dato auditado: son derivados de la pechuga / carne auditadas más lo que añade la preparación.
  // Cada uno queda `pending` (clave `comp:v3` en review.ts) y se lista en docs/REVISION_NUTRICION.md. R-01 (2026-12-06): cada ración se basa en 60 g de carne cocida MÁS el medio de cocción; el peso final (60–77 g) se declara en la unidad y en COMPONENT_META.
  c("pollo_apanado", "pollo apanado o frito", "1 porción (≈77 g: 60 g de pollo cocido más apanado y aceite)", 186, 19, 7, 9.1, 15, 2, "derivado: mod_pechuga_pollo_60g + ≈10 g de rebozado (harina o pan rallado) + ≈7 g de aceite absorbido", "derived-v3"),
  c("pollo_seco", "pollo en seco (guisado)", "1 porción (≈67 g: 60 g de pollo cocido más refrito y salsa)", 132, 17.5, 3, 5.5, 15, 2, "derivado: mod_pechuga_pollo_60g + refrito y salsa del seco (≈4 g de aceite, verduras)", "derived-v3"),
  c("pollo_asado", "pollo asado", "1 porción (≈60 g cocida)", 112, 18, 0, 4.4, 12, 2, "derivado: mod_pechuga_pollo_60g + ≈2 g de grasa de la piel y la parrilla", "derived-v3"),
  c("carne_frita", "carne de res frita", "1 porción (≈65 g: 60 g de carne cocida más aceite absorbido)", 152, 16.5, 0, 9.5, 15, 2, "derivado: mod_carne_asada_60g + ≈5 g de aceite absorbido", "derived-v3"),
  c("carne_seca", "carne en seco (guisada)", "1 porción (≈67 g: 60 g de carne cocida más refrito y salsa)", 144, 16.5, 2.5, 7.5, 15, 2, "derivado: mod_carne_asada_60g + refrito y salsa del seco", "derived-v3"),
  c("chuleta_frita", "chuleta de cerdo frita", "1 porción (≈71 g, sin hueso ni borde graso grueso: 60 g de cerdo cocido más rebozado y aceite)", 179, 16, 4, 11, 15, 2, "derivado: cerdo magro cocido (≈16 g de proteína por 60 g) + rebozado ligero + aceite; sin fila en la base", "derived-v3"),
  c("chuleta_plancha", "chuleta de cerdo a la plancha", "1 porción (≈60 g cocida, sin hueso)", 125, 16.5, 0, 6.5, 12, 2, "derivado: cerdo magro cocido a la plancha; sin fila en la base", "derived-v3"),
  // v6: partes de platos de la vida real de Ecuador (bolón, caldo, pastel, empanadas, tortilla, sánduche), ensalada y aliño, bebidas. Todo DERIVADO y `pending` (clave `comp:v3`, lista en docs/REVISION_NUTRICION.md).
  c("ensalada", "ensalada de lechuga y tomate", "1 plato pequeño (80 g)", 22, 1, 4, 0.2, 20, 2, "derivado: verduras de hoja y tomate crudos, sin aliño; sin fila en la base", "derived-v3"),
  c("alino", "aliño (aceite y limón)", "1 cucharadita de aceite (5 ml) con limón", 40, 0, 0, 4.5, 25, 2, "derivado: 1 cucharadita (≈5 ml) de aceite vegetal; sin fila en la base", "derived-v3"),
  c("albacora_aceite", "albacora en aceite", "1 porción (60 g escurridos)", 120, 16, 0, 6, 12, 2, "derivado: albacora en agua (mod_albacora_60g) + ≈5 g de aceite que queda en la porción", "derived-v3"),
  c("verde_majado", "verde majado (base del bolón)", "1 bolón sin relleno (150 g de verde cocido + 5 g de grasa)", 232, 2, 38, 8, 15, 2, "derivado: plátano verde cocido y majado con manteca o aceite; sin fila en la base", "derived-v3"),
  c("chicharron", "chicharrón", "1 porción de relleno (30 g)", 166, 10, 0, 14, 20, 2, "derivado: cerdo frito en su grasa; sin fila en la base", "derived-v3"),
  // R-01 (bloque 2): el chicharrón como porción aparte (lado) es de 70 g; el de 30 g es solo el relleno del bolón. Cifra por 100 g de R-01 (50 g P, 35,7 g G).
  c("chicharron_lado", "chicharrón como lado", "1 porción (70 g)", 365, 35, 0, 25, 20, 2, "R-01 (2026-12-06): USDA, chicharrón de cerdo frito por 100 g (50 g P, 35,7 g G) × 70 g", "derived-v3"),
  // R-01 (bloque 2): embutidos de la parrillada, antes en 0 kcal. Valores de trabajo (USDA), provisionales hasta contrastarlos con la tabla USFQ (Herrera et al., 2021).
  c("chorizo", "chorizo", "1 trozo (40 g)", 180, 9.6, 0.8, 15.4, 20, 2, "provisional: USDA FoodData Central, chorizo de cerdo (≈455 kcal por 100 g) × 40 g; contrastar con la tabla USFQ", "derived-v3"),
  c("morcilla", "morcilla", "1 trozo (40 g)", 148, 5.8, 0.2, 13.8, 20, 2, "provisional: USDA FoodData Central, morcilla (≈380 kcal por 100 g) × 40 g; contrastar con la tabla USFQ", "derived-v3"),
  c("chinchulin", "chinchulín", "1 porción (40 g)", 108, 7.6, 0, 8.6, 25, 2, "provisional: USDA FoodData Central, intestino de res cocido y asado (≈270 kcal por 100 g) × 40 g; contrastar con la tabla USFQ", "derived-v3"),
  c("chancho", "chancho asado", "1 porción (60 g cocida)", 150, 17, 0, 9, 15, 2, "derivado: cerdo asado (≈17 g de proteína por 60 g); sin fila en la base", "derived-v3"),
  c("curtido", "curtido de cebolla y tomate", "1 cucharada", 8, 0.2, 1.5, 0, 20, 1, "derivado: cebolla y tomate con limón; sin fila en la base", "derived-v3"),
  c("caldo_salchicha", "caldo de salchicha (aproximado)", "1 plato hondo (300 ml)", 425, 18, 38, 22.3, 18, 1, "provisional, BLOQUEADO por R-01: rango de 350 a 500 kcal para el plato regular (antes 232 kcal); falta su desglose en gramos", "derived-v3"),
  c("pastel_carne", "pastel de carne", "1 unidad", 271, 9, 25, 15, 20, 3, "derivado: masa frita rellena de carne; sin fila en la base", "derived-v3"),
  c("empanada_verde", "empanada de verde", "1 unidad", 291, 7, 32, 15, 20, 3, "derivado: masa de verde frita con relleno de queso o carne; sin fila en la base", "derived-v3"),
  c("empanada_viento", "empanada de viento", "1 unidad", 255, 6, 24, 15, 20, 3, "derivado: masa de harina frita con queso; sin fila en la base", "derived-v3"),
  c("tortilla_verde", "tortilla de verde", "1 unidad", 205, 3, 28, 9, 20, 3, "derivado: masa de verde hecha a la plancha o frita; sin fila en la base", "derived-v3"),
  c("encebollado", "encebollado (caldo, albacora, yuca y curtido; sin chifles, pan ni arroz)", "1 plato hondo mediano (495 g)", 335, 31.5, 41.8, 4.6, 12, 1, "derivado de la fila 3 de la base (Regular, 464 kcal) menos los 25 g de chifles que esa fila incluía (129 kcal); el chifle se suma aparte", "derived-v3"),
  c("cerveza", "cerveza", "1 botella o lata (330 ml)", 140, 1.2, 11, 0, 10, 3, "derivado: cerveza estándar de 4,5 %; sin fila en la base", "derived-v3"),
  c("trago", "trago o licor", "1 trago (45 ml de licor)", 100, 0, 0, 0, 10, 4, "derivado: licor destilado sin mezcla; la mezcla no suma", "derived-v3"),
  c("cola", "cola normal", "1 vaso (300 ml)", 126, 0, 31.5, 0, 8, 2, "ahu_nutricion_delta_v1.json: dish_id 64", "derived-v3"),
  c("cola_355", "cola normal", "1 botella (355 ml)", 149, 0, 37.3, 0, 8, 2, "R-01 (2026-12-06): refresco de cola, 42 kcal por 100 ml × 355 ml", "derived-v3"),
  c("cola_500", "cola normal", "1 botella (500 ml)", 210, 0, 52.5, 0, 8, 1, "R-01 (2026-12-06): refresco de cola, 42 kcal por 100 ml × 500 ml", "derived-v3"),
  c("cola_zero", "cola zero", "1 vaso (300 ml)", 0, 0, 0, 0, 0, 2, "ahu_nutricion_delta_v1.json: dish_id 62", "derived-v3"),
  // Derivado de la base: fila 52 «Chifles de plátano verde», 39 g = 202 kcal, 0,8 P, 22,1 C, 12,3 G → por 25 g.
  // R-01 (bloque 1): el trago no se guarda solo; estos son los mezcladores de «¿Con qué lo bajaste?». Provisionales (cantidades de trabajo de 200 ml).
  c("cola_mezcla", "cola con el trago", "1 vaso (200 ml)", 84, 0, 21, 0, 8, 1, "derivado: cola normal (42 kcal por 100 ml) × 200 ml", "derived-v3"),
  c("mezcla_jugo", "jugo con el trago", "1 vaso (200 ml)", 101, 0.5, 24.4, 0.2, 12, 1, "derivado: jugo con azúcar de la base (126 kcal por 250 ml) × 200 ml", "derived-v3"),
  c("agua_tonica", "agua tónica con el trago", "1 vaso (200 ml)", 68, 0, 17, 0, 10, 1, "derivado: agua tónica (≈34 kcal por 100 ml) × 200 ml", "derived-v3"),
  c("sin_mezcla", "sin mezcla (agua o nada)", "sin energía añadida", 0, 0, 0, 0, 0, 1, "decisión de producto: el trago se bajó con agua o con nada", "derived-v3"),
  c("chifle", "chifle", "1 puñado (25 g)", (202 * 25) / 39, (0.8 * 25) / 39, (22.1 * 25) / 39, (12.3 * 25) / 39, 12, 1, "base_datos_nutricional_ecuador.md: fila 52 (39 g) × 25/39", "md-derived"),
].map((x) => { const m = MODIFIER_OF[x.id]; const citation = m ? MODIFIER_CITATIONS[m] : undefined; const meta = COMPONENT_META[x.id] as ComponentMeta; return [x.id, { ...x, ...meta, ...(citation ? { citation } : {}) }]; }));

/** Orden en que se intenta separar un componente de la ficha (ver catalog.ts). */
export const CARVE_ORDER = ["chifle", "pan", "huevo", "huevoduro", "queso", "aguacate", "maduro", "patacon", "menestra", "arroz"] as const;
