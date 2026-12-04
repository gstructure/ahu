import { MODIFIER_CITATIONS } from "./audit.generated";
import type { Component } from "./types";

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
export const COMPONENTS: Record<string, Component> = Object.fromEntries([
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
  // Cada uno queda `pending` (clave `comp:v3` en review.ts) y se lista en docs/REVISION_NUTRICION.md. Por 60 g de porción cocida.
  c("pollo_apanado", "pollo apanado o frito", "1 porción (60 g cocida)", 186, 19, 7, 9.1, 15, 2, "derivado: mod_pechuga_pollo_60g + ≈10 g de rebozado (harina o pan rallado) + ≈7 g de aceite absorbido", "derived-v3"),
  c("pollo_seco", "pollo en seco (guisado)", "1 porción (60 g cocida)", 132, 17.5, 3, 5.5, 15, 2, "derivado: mod_pechuga_pollo_60g + refrito y salsa del seco (≈4 g de aceite, verduras)", "derived-v3"),
  c("pollo_asado", "pollo asado", "1 porción (60 g cocida)", 112, 18, 0, 4.4, 12, 2, "derivado: mod_pechuga_pollo_60g + ≈2 g de grasa de la piel y la parrilla", "derived-v3"),
  c("carne_frita", "carne de res frita", "1 porción (60 g cocida)", 152, 16.5, 0, 9.5, 15, 2, "derivado: mod_carne_asada_60g + ≈5 g de aceite absorbido", "derived-v3"),
  c("carne_seca", "carne en seco (guisada)", "1 porción (60 g cocida)", 144, 16.5, 2.5, 7.5, 15, 2, "derivado: mod_carne_asada_60g + refrito y salsa del seco", "derived-v3"),
  c("chuleta_frita", "chuleta de cerdo frita", "1 porción (60 g cocida)", 179, 16, 4, 11, 15, 2, "derivado: cerdo magro cocido (≈16 g de proteína por 60 g) + rebozado ligero + aceite; sin fila en la base", "derived-v3"),
  c("chuleta_plancha", "chuleta de cerdo a la plancha", "1 porción (60 g cocida)", 125, 16.5, 0, 6.5, 12, 2, "derivado: cerdo magro cocido a la plancha; sin fila en la base", "derived-v3"),
  // v6: partes de platos de la vida real de Ecuador (bolón, caldo, pastel, empanadas, tortilla, sánduche), ensalada y aliño, bebidas. Todo DERIVADO y `pending` (clave `comp:v3`, lista en docs/REVISION_NUTRICION.md).
  c("ensalada", "ensalada de lechuga y tomate", "1 plato pequeño (80 g)", 20, 1, 4, 0.2, 20, 2, "derivado: verduras de hoja y tomate crudos, sin aliño; sin fila en la base", "derived-v3"),
  c("alino", "aliño (aceite y limón)", "1 cucharadita de aceite", 40, 0, 0, 4.5, 25, 2, "derivado: 1 cucharadita (≈5 ml) de aceite vegetal; sin fila en la base", "derived-v3"),
  c("albacora_aceite", "albacora en aceite", "1 porción (60 g escurrida)", 120, 16, 0, 6, 12, 2, "derivado: albacora en agua (mod_albacora_60g) + ≈5 g de aceite que queda en la porción", "derived-v3"),
  c("verde_majado", "verde majado (base del bolón)", "1 bolón sin relleno (120 g)", 232, 2, 38, 8, 15, 2, "derivado: plátano verde cocido y majado con manteca o aceite; sin fila en la base", "derived-v3"),
  c("chicharron", "chicharrón", "1 porción (30 g)", 166, 10, 0, 14, 20, 2, "derivado: cerdo frito en su grasa; sin fila en la base", "derived-v3"),
  c("chancho", "chancho asado", "1 porción (60 g cocida)", 150, 17, 0, 9, 15, 2, "derivado: cerdo asado (≈17 g de proteína por 60 g); sin fila en la base", "derived-v3"),
  c("curtido", "curtido de cebolla y tomate", "1 cucharada", 8, 0.2, 1.5, 0, 20, 1, "derivado: cebolla y tomate con limón; sin fila en la base", "derived-v3"),
  c("caldo_salchicha", "caldo de salchicha", "1 plato hondo (300 ml)", 232, 9, 22, 12, 18, 1, "derivado: caldo con salchicha, papa y fideo; sin fila en la base", "derived-v3"),
  c("pastel_carne", "pastel de carne", "1 unidad", 271, 9, 25, 15, 20, 3, "derivado: masa frita rellena de carne; sin fila en la base", "derived-v3"),
  c("empanada_verde", "empanada de verde", "1 unidad", 291, 7, 32, 15, 20, 3, "derivado: masa de verde frita con relleno de queso o carne; sin fila en la base", "derived-v3"),
  c("empanada_viento", "empanada de viento", "1 unidad", 255, 6, 24, 15, 20, 3, "derivado: masa de harina frita con queso; sin fila en la base", "derived-v3"),
  c("tortilla_verde", "tortilla de verde", "1 unidad", 205, 3, 28, 9, 20, 3, "derivado: masa de verde hecha a la plancha o frita; sin fila en la base", "derived-v3"),
  c("encebollado", "encebollado (con yuca y curtido)", "1 plato hondo mediano (520 g)", 464, 32, 56, 12.5, 12, 1, "derivado de la fila 3 de la base (tamaño Regular)", "derived-v3"),
  c("cerveza", "cerveza", "1 botella o lata (330 ml)", 140, 1.2, 11, 0, 10, 3, "derivado: cerveza estándar de 4,5 %; sin fila en la base", "derived-v3"),
  c("trago", "trago o licor", "1 trago (45 ml)", 100, 0, 0, 0, 10, 4, "derivado: licor destilado sin mezcla; la mezcla no suma", "derived-v3"),
  c("cola", "cola normal", "1 vaso (300 ml)", 126, 0, 31.5, 0, 8, 2, "ahu_nutricion_delta_v1.json: dish_id 64", "derived-v3"),
  c("cola_zero", "cola zero", "1 vaso (300 ml)", 0, 0, 0, 0, 0, 2, "ahu_nutricion_delta_v1.json: dish_id 62", "derived-v3"),
  // Derivado de la base: fila 52 «Chifles de plátano verde», 39 g = 202 kcal, 0,8 P, 22,1 C, 12,3 G → por 25 g.
  c("chifle", "chifle", "1 puñado (25 g)", (202 * 25) / 39, (0.8 * 25) / 39, (22.1 * 25) / 39, (12.3 * 25) / 39, 12, 1, "base_datos_nutricional_ecuador.md: fila 52 (39 g) × 25/39", "md-derived"),
].map((x) => { const m = MODIFIER_OF[x.id]; const citation = m ? MODIFIER_CITATIONS[m] : undefined; return [x.id, citation ? { ...x, citation } : x]; }));

/** Orden en que se intenta separar un componente de la ficha (ver catalog.ts). */
export const CARVE_ORDER = ["chifle", "pan", "huevo", "huevoduro", "queso", "aguacate", "maduro", "patacon", "menestra", "arroz"] as const;
