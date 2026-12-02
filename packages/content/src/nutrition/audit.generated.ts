// GENERADO por apps/api/scripts/import-nutrition.ts --audited — no editar a mano.
// Fuente: ahu_base_nutricional_auditada_v2.json (sha256 1e0e6c1c9365c7b25273fef2718fbb106a301975f9b8b413eee40c68a0893c79). Citas del PROVEEDOR por valor: insumo, no aprobación del responsable.
export interface Citation { source: string; detail: string; confidence: string; auditStatus: string }
export const AUDIT_SOURCE = { file: "ahu_base_nutricional_auditada_v2.json", sha256: "1e0e6c1c9365c7b25273fef2718fbb106a301975f9b8b413eee40c68a0893c79" } as const;
export const DISH_CITATIONS: Record<number, Citation> = {
  "1": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para plátano verde cocido/majado (160 g) + queso fresco (40 g) + aceite/mantequilla de cocción (12 g); porción casera estándar GABAS Ecuador (MSP/FAO) y tesis UCSG (2020).",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "2": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para plátano verde majado (160 g) + huevo de gallina frito (55 g) + queso fresco (45 g) + leche/refrito (10 g aceite); porción estándar GABAS Ecuador y tesis UCSG (2020).",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "3": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para albacora cocida (120 g) + yuca cocida (140 g) + chifles de plátano verde frito (25 g) + caldo y curtido de cebolla/tomate; porción estándar GABAS Ecuador y estudio UCSG (2016).",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "25": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para pollo estofado con refrito (130 g) + arroz cocido (180 g) + plátano maduro frito (50 g) + aguacate (35 g); porción estándar GABAS Ecuador y UCSG (2016).",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "26": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para carne de chivo/borrego guisada (140 g) + arroz cocido (180 g) + maduro frito (50 g) + curtido; porción estándar GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "27": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para mondongo cocido (100 g) + papa cocida (100 g) + pasta de maní (25 g) + arroz blanco (180 g) + maduro frito (45 g) + aguacate (30 g); estudio UCSG (2016).",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "28": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para carne de res asada (135 g) + arroz blanco (170 g) + menestra de lenteja/fréjol (110 g) + 2 patacones fritos (50 g) + ensalada; porción GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "29": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para camarón cocido (120 g) + jugo natural de tomate/naranja/cebolla + chifles fritos (25 g) + canguil (20 g); estudio UCSG (2016) y porción GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "30": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto auditado USFQ/ENSANUT y FAO/LATINFOODS: pescado/camarón (145 g) + leche de coco tradicional (100 ml) + arroz blanco (185 g) + 2 patacones fritos (50 g); porción GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "[AJUSTADO]"
  },
  "31": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para arroz blanco salteado (220 g) + carnes mixtas pollo/cerdo/camarón/huevo (110 g) + aceite de wok (14 g) + maduro frito (40 g); porción estándar GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "32": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para carne de res a la plancha (145 g) + arroz blanco (180 g) + papas fritas (100 g) + huevo frito (55 g) + aguacate (35 g) + ensalada; porción GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "33": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para cerdo horneado con cuero (150 g) + mote cocido (120 g) + 2 llapingachos (130 g) + aguacate (35 g) + curtido; referencia tesis UTN (2023) y GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "34": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para carne de cerdo dorada en manteca (140 g) + mote (110 g) + choclo (70 g) + papa (70 g) + maduro frito (50 g) + curtido; porción GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "35": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para 3 llapingachos (210 g) + chorizo de cerdo (60 g) + huevo frito (55 g) + salsa de maní (30 g) + aguacate (35 g) + curtido; porción GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "38": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto auditado USFQ/ENSANUT y UTM QhaliKay (2021): verde rallado (125 g) + albacora (105 g) + pasta de maní (22 g) + refrito (10 g aceite) + ½ taza arroz blanco (95 g).",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "[AJUSTADO]"
  }
};
export const MODIFIER_CITATIONS: Record<string, Citation> = {
  "mod_arroz_100g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT para arroz blanco grano largo cocido con mínimo aceite (100 g); equivalente a 1 intercambio estándar GABAS Ecuador (½ taza).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_arroz_200g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT para arroz blanco cocido (200 g = 1 taza llena casera según Lista de Intercambios USFQ/GABAS).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_maduro_frito_60g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT y FAO/LATINFOODS para plátano maduro frito en aceite vegetal (60 g = ½ unidad / 3 tajadas GABAS).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_patacones_75g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo directo USFQ/ENSANUT para plátano verde en doble fritura (75 g = 3 unidades medianas según Lista de Intercambios USFQ).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_huevo_frito_60g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT para huevo de gallina entero frito en aceite vegetal (1 unidad grande, ~60 g).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_huevo_duro_55g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT para huevo de gallina entero cocido/duro sin grasa añadida (1 unidad grande, ~55 g; porción GABAS).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_albacora_60g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT y FAO/LATINFOODS para albacora/atún fresco cocido sin grasa añadida (60 g cocido = 2 intercambios magros USFQ).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_pechuga_pollo_60g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT para pechuga de pollo sin piel a la plancha/cocida (60 g cocido).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_carne_asada_60g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT para carne de res magra (pulpa/lomo) asada a la plancha (60 g cocido).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_pan_agua_55g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT y Lista de Intercambios USFQ para pan blanco ecuatoriano de agua/enrollado (1 unidad ~55 g).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_aguacate_40g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT para aguacate fresco variedad nacional (40 g = ¼ de unidad mediana según porción GABAS Ecuador).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_queso_fresco_30g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Entrada directa USFQ/ENSANUT para queso fresco semiduro/manaba (30 g = 1 tajada estándar GABAS Ecuador).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_menestra_80g": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para lenteja/fréjol cocido (75 g) + refrito ligero con aceite/achiote (5 g); ½ cucharón GABAS.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "mod_salsa_tomate_15g": {
    "source": "Etiquetado Nutricional Oficial EC",
    "detail": "Declaración nutricional oficial en Ecuador para salsa de tomate comercial (kétchup tipo Maggi/Gustadina, 1 cucharada = 15 g).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "mod_mayonesa_15g": {
    "source": "Etiquetado Nutricional Oficial EC",
    "detail": "Declaración nutricional oficial en Ecuador para mayonesa comercial regular (tipo Maggi/Gustadina, 1 cucharada = 15 g).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  }
};
export const QUICK_CITATIONS: Record<number, Citation> = {
  "61": {
    "source": "GABAS Ecuador (MSP/FAO)",
    "detail": "Agua potable natural o gasificada sin aditivos calóricos (250–300 ml); bebida de referencia GABAS Ecuador.",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "62": {
    "source": "Etiquetado Nutricional Oficial EC",
    "detail": "Etiquetado nutricional oficial en Ecuador para gaseosas sin azúcar (Coca-Cola Sin Azúcar / Pepsi Black, 0 kcal por 300 ml).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "63": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto auditado USFQ/ENSANUT: agua (200 ml) + pulpa de mora/naranjilla/tomate de árbol (60 g) + azúcar blanca estándar de almuerzo ejecutivo (24 g = 2 cdas).",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "[AJUSTADO]"
  },
  "64": {
    "source": "Etiquetado Nutricional Oficial EC",
    "detail": "Etiquetado nutricional oficial en Ecuador para gaseosa regular azucarada (~10.5 g azúcar/100 ml = 31.5 g azúcar en 300 ml).",
    "confidence": "Directo de tabla",
    "auditStatus": "VALIDADO"
  },
  "65": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para caldo ligero (220 ml) + papa/fideo cocido (50 g) + zanahoria/arveja (30 g) + refrito mínimo (3 g aceite); porción GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  },
  "66": {
    "source": "Tabla de Composición de Alimentos USFQ",
    "detail": "Cálculo compuesto basado en valores USFQ/ENSANUT para caldo claro de pollo desgrasado (260 ml) + pollo desmenuzado ligero (20 g) + vegetales/fideo escaso (20 g); porción GABAS Ecuador.",
    "confidence": "Estimación compuesta por receta estándar",
    "auditStatus": "VALIDADO"
  }
};
export const ADJUSTED_ITEMS: readonly unknown[] = [
  {
    "type": "dish",
    "id": 15,
    "name": "Caldo de bolas de verde",
    "prev_kcal_M": 448,
    "new_kcal_M": 512,
    "delta_pct": "+14.3%",
    "reason": "Ajustado +14% en kcal al contabilizar densidad real de yuca, choclo y relleno de maní en la bola según USFQ/UCSG."
  },
  {
    "type": "dish",
    "id": 30,
    "name": "Encocado de pescado o camarón (con arroz y patacones)",
    "prev_kcal_M": 592,
    "new_kcal_M": 696,
    "delta_pct": "+17.6%",
    "reason": "Ajustado +18% en kcal al incorporar aporte real de grasas saturadas de leche de coco tradicional (100 ml) + arroz + 2 patacones."
  },
  {
    "type": "dish",
    "id": 38,
    "name": "Cazuela de pescado o mariscos (con arroz opcional)",
    "prev_kcal_M": 433,
    "new_kcal_M": 512,
    "delta_pct": "+18.2%",
    "reason": "Ajustado +19% en kcal al contabilizar masa de verde, pasta de maní y ½ taza de arroz blanco acompañante según USFQ/UTM."
  },
  {
    "type": "dish",
    "id": 39,
    "name": "Tonga manabita (seco de gallina, arroz, salsa de maní y maduro)",
    "prev_kcal_M": 644,
    "new_kcal_M": 747,
    "delta_pct": "+16.0%",
    "reason": "Ajustado +16% en kcal por el volumen real de arroz (1¼ taza), salsa de maní y maduro frito en tonga manabita estándar."
  },
  {
    "type": "dish",
    "id": 43,
    "name": "Empanada de viento (harina de trigo frita con queso y azúcar)",
    "prev_kcal_M": 288,
    "new_kcal_M": 346,
    "delta_pct": "+20.1%",
    "reason": "Ajustado +20% en kcal al reflejar absorción real de aceite en fritura profunda de harina de trigo + azúcar superficial."
  },
  {
    "type": "dish",
    "id": 51,
    "name": "Pincho de chontacuros asados (con yuca)",
    "prev_kcal_M": 263,
    "new_kcal_M": 343,
    "delta_pct": "+30.4%",
    "reason": "Ajustado +30% en kcal por densidad lipídica real documentada en chontacuro amazónico asado (~380 kcal/100 g) + yuca."
  },
  {
    "type": "dish",
    "id": 54,
    "name": "Morocho caliente con leche (azucarado)",
    "prev_kcal_M": 244,
    "new_kcal_M": 292,
    "delta_pct": "+19.7%",
    "reason": "Ajustado +20% en kcal al contabilizar aporte combinado de leche entera (180 ml), maíz morocho y azúcar tradicional."
  },
  {
    "type": "quick_catalog",
    "id": 63,
    "name": "Jugo natural endulzado con azúcar (almuerzo ejecutivo)",
    "prev_kcal_M": 108,
    "new_kcal_M": 126,
    "delta_pct": "+16.7%",
    "reason": "Ajustado +17% en kcal al reflejar 2 cucharadas completas de azúcar (24 g) habituales en jugos de almuerzo ejecutivo en Ecuador."
  }
];
