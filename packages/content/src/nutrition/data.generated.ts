// GENERADO por apps/api/scripts/import-nutrition.ts — no editar a mano.
// Fuente: base_datos_nutricional_ecuador.md (sha256 94793d9968252f13d6416998754698458a7fcc811af7348060cd33828621fe59); valores numéricos de ahu_base_nutricional_auditada_v2.json (sha256 1e0e6c1c9365c7b25273fef2718fbb106a301975f9b8b413eee40c68a0893c79). Valores CANDIDATOS: sin validación nutricional (Doc 06 §8.5).
export const MD_SOURCE = { file: "base_datos_nutricional_ecuador.md", sha256: "94793d9968252f13d6416998754698458a7fcc811af7348060cd33828621fe59" } as const;
export interface MdSize { visual: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number; line: number }
export interface MdDish { mdId: number; name: string; base: string; sizes: Record<"P" | "M" | "G" | "XG", MdSize> }
export const MD_DISHES: Record<number, MdDish> = {
  "1": {
    "mdId": 1,
    "name": "Bolón de verde con queso (var. mixto con chicharrón)",
    "base": "Verde majado frito o cocido con mantequilla/aceite y queso fresco; incluye ají/curtido",
    "sizes": {
      "P": {
        "visual": "155 g — ½ bolón mediano (tamaño puño pequeño)",
        "kcal": 276,
        "protein_g": 7.2,
        "carbs_g": 37.7,
        "fat_g": 10.7,
        "fiber_g": 2.9,
        "line": 20
      },
      "M": {
        "visual": "240 g — 1 bolón estándar (tamaño pelota de tenis)",
        "kcal": 424,
        "protein_g": 11,
        "carbs_g": 58,
        "fat_g": 16.5,
        "fiber_g": 4.5,
        "line": 21
      },
      "G": {
        "visual": "325 g — 1 bolón grande (tipo cafetería costeña)",
        "kcal": 574,
        "protein_g": 14.9,
        "carbs_g": 78.3,
        "fat_g": 22.3,
        "fiber_g": 6.1,
        "line": 22
      },
      "XG": {
        "visual": "420 g — 1 bolón gigante o 1½ bolones tipo hueca",
        "kcal": 743,
        "protein_g": 19.2,
        "carbs_g": 101.5,
        "fat_g": 28.9,
        "fiber_g": 7.9,
        "line": 23
      }
    }
  },
  "2": {
    "mdId": 2,
    "name": "Tigrillo de verde con queso y huevo frito",
    "base": "Plátano verde majado en refrito con leche, queso y huevo frito; sin chicharrón extra",
    "sizes": {
      "P": {
        "visual": "210 g — ¾ taza de tigrillo + 1 huevo pequeño",
        "kcal": 314,
        "protein_g": 11.4,
        "carbs_g": 36.4,
        "fat_g": 13.7,
        "fiber_g": 3.1,
        "line": 24
      },
      "M": {
        "visual": "320 g — 1 plato tendido mediano (1¼ taza) + 1 huevo frito",
        "kcal": 483,
        "protein_g": 17.5,
        "carbs_g": 56,
        "fat_g": 21,
        "fiber_g": 4.8,
        "line": 25
      },
      "G": {
        "visual": "430 g — 1 plato lleno (1¾ taza) + 1 huevo frito y queso extra",
        "kcal": 652,
        "protein_g": 23.6,
        "carbs_g": 75.6,
        "fat_g": 28.4,
        "fiber_g": 6.5,
        "line": 26
      },
      "XG": {
        "visual": "560 g — Plato rebosante tipo hueca (2¼ tazas) + 2 huevos",
        "kcal": 846,
        "protein_g": 30.6,
        "carbs_g": 98,
        "fat_g": 36.8,
        "fiber_g": 8.4,
        "line": 27
      }
    }
  },
  "3": {
    "mdId": 3,
    "name": "Encebollado de albacora (con yuca, curtido y chifle)",
    "base": "Caldo de pescado con albacora, yuca cocida, curtido de cebolla y 25 g de chifles incluidos",
    "sizes": {
      "P": {
        "visual": "340 g — 1 plato pequeño (1½ cucharón) + ½ porción de chifles",
        "kcal": 302,
        "protein_g": 20.8,
        "carbs_g": 36.4,
        "fat_g": 8.1,
        "fiber_g": 2.7,
        "line": 28
      },
      "M": {
        "visual": "520 g — 1 plato hondo mediano (2½ cucharones) + 1 puñado chifles (25 g)",
        "kcal": 464,
        "protein_g": 32,
        "carbs_g": 56,
        "fat_g": 12.5,
        "fiber_g": 4.2,
        "line": 29
      },
      "G": {
        "visual": "700 g — 1 plato hondo grande + chifles y 1 porción canguil",
        "kcal": 627,
        "protein_g": 43.2,
        "carbs_g": 75.6,
        "fat_g": 16.9,
        "fiber_g": 5.7,
        "line": 30
      },
      "XG": {
        "visual": "910 g — Plato doble/mixto tipo hueca + chifles, canguil y pan",
        "kcal": 813,
        "protein_g": 56,
        "carbs_g": 98,
        "fat_g": 21.9,
        "fiber_g": 7.4,
        "line": 31
      }
    }
  },
  "25": {
    "mdId": 25,
    "name": "Seco de pollo (con arroz amarillo, maduro y aguacate)",
    "base": "Pollo estofado en refrito con cerveza/naranjilla, acompañado de arroz amarillo, maduro frito y aguacate",
    "sizes": {
      "P": {
        "visual": "305 g — 1 presa pequeña sin piel + ½ taza arroz + 2 tajadas maduro",
        "kcal": 355,
        "protein_g": 22.1,
        "carbs_g": 40.3,
        "fat_g": 11.7,
        "fiber_g": 2.9,
        "line": 126
      },
      "M": {
        "visual": "470 g — 1 presa mediana (muslo/pechuga) + 1 taza arroz + ½ maduro frito + ¼ aguacate",
        "kcal": 546,
        "protein_g": 34,
        "carbs_g": 62,
        "fat_g": 18,
        "fiber_g": 4.5,
        "line": 127
      },
      "G": {
        "visual": "635 g — 1 presa grande + 1½ tazas arroz + 1 maduro frito + ¼ aguacate",
        "kcal": 737,
        "protein_g": 45.9,
        "carbs_g": 83.7,
        "fat_g": 24.3,
        "fiber_g": 6.1,
        "line": 128
      },
      "XG": {
        "visual": "820 g — 2 presas o presa gigante + 2 tazas arroz + maduro + salsa extra",
        "kcal": 956,
        "protein_g": 59.5,
        "carbs_g": 108.5,
        "fat_g": 31.5,
        "fiber_g": 7.9,
        "line": 129
      }
    }
  },
  "26": {
    "mdId": 26,
    "name": "Seco de chivo (con arroz, maduro y curtido)",
    "base": "Carne de chivo/borrego guisada en chicha/cerveza y refrito; incluye arroz, maduro frito y curtido",
    "sizes": {
      "P": {
        "visual": "310 g — 90 g carne de chivo + ½ taza arroz + 2 tajadas maduro",
        "kcal": 370,
        "protein_g": 22.8,
        "carbs_g": 39,
        "fat_g": 13.7,
        "fiber_g": 2.7,
        "line": 130
      },
      "M": {
        "visual": "480 g — 140 g carne de chivo + 1 taza arroz amarillo + ½ maduro frito + curtido",
        "kcal": 569,
        "protein_g": 35,
        "carbs_g": 60,
        "fat_g": 21,
        "fiber_g": 4.2,
        "line": 131
      },
      "G": {
        "visual": "650 g — 190 g carne de chivo + 1½ tazas arroz + 1 maduro frito",
        "kcal": 768,
        "protein_g": 47.2,
        "carbs_g": 81,
        "fat_g": 28.4,
        "fiber_g": 5.7,
        "line": 132
      },
      "XG": {
        "visual": "840 g — 240 g carne de chivo + 2 tazas arroz + maduro + aguacate",
        "kcal": 996,
        "protein_g": 61.2,
        "carbs_g": 105,
        "fat_g": 36.8,
        "fiber_g": 7.4,
        "line": 133
      }
    }
  },
  "27": {
    "mdId": 27,
    "name": "Guatita ecuatoriana (con arroz, maduro y aguacate)",
    "base": "Mondongo y papa en salsa de maní con achiote; incluye arroz blanco, maduro frito y aguacate",
    "sizes": {
      "P": {
        "visual": "320 g — ¾ taza guatita + ½ taza arroz + 2 tajadas maduro",
        "kcal": 370,
        "protein_g": 18.2,
        "carbs_g": 42.9,
        "fat_g": 14,
        "fiber_g": 3.4,
        "line": 134
      },
      "M": {
        "visual": "490 g — 1¼ tazas guatita + 1 taza arroz blanco + ½ maduro frito + ¼ aguacate",
        "kcal": 570,
        "protein_g": 28,
        "carbs_g": 66,
        "fat_g": 21.5,
        "fiber_g": 5.2,
        "line": 135
      },
      "G": {
        "visual": "660 g — 1¾ tazas guatita + 1½ tazas arroz + 1 maduro frito + ¼ aguacate",
        "kcal": 769,
        "protein_g": 37.8,
        "carbs_g": 89.1,
        "fat_g": 29,
        "fiber_g": 7,
        "line": 136
      },
      "XG": {
        "visual": "860 g — 2¼ tazas guatita + 2 tazas arroz + maduro + huevo duro",
        "kcal": 996,
        "protein_g": 49,
        "carbs_g": 115.5,
        "fat_g": 37.6,
        "fiber_g": 9.1,
        "line": 137
      }
    }
  },
  "28": {
    "mdId": 28,
    "name": "Arroz con menestra de lenteja/fréjol y carne asada (con patacón)",
    "base": "Carne de res a la parrilla, arroz blanco, menestra con refrito, 2 patacones y ensalada",
    "sizes": {
      "P": {
        "visual": "325 g — 90 g carne asada + ½ taza arroz + ½ taza menestra + 1 patacón",
        "kcal": 373,
        "protein_g": 23.4,
        "carbs_g": 44.2,
        "fat_g": 11.4,
        "fiber_g": 5.9,
        "line": 138
      },
      "M": {
        "visual": "500 g — 140 g carne asada + 1 taza arroz + ¾ taza menestra + 2 patacones + ensalada",
        "kcal": 574,
        "protein_g": 36,
        "carbs_g": 68,
        "fat_g": 17.5,
        "fiber_g": 9,
        "line": 139
      },
      "G": {
        "visual": "675 g — 190 g carne asada + 1½ tazas arroz + 1 taza menestra + 3 patacones",
        "kcal": 774,
        "protein_g": 48.6,
        "carbs_g": 91.8,
        "fat_g": 23.6,
        "fiber_g": 12.2,
        "line": 140
      },
      "XG": {
        "visual": "875 g — 240 g carne/chuleta + 2 tazas arroz + 1¼ tazas menestra + 4 patacones",
        "kcal": 1003,
        "protein_g": 63,
        "carbs_g": 119,
        "fat_g": 30.6,
        "fiber_g": 15.8,
        "line": 141
      }
    }
  },
  "29": {
    "mdId": 29,
    "name": "Ceviche de camarón ecuatoriano (con chifles y canguil)",
    "base": "Camarón cocido en jugo de tomate, naranja, limón, cebolla y cilantro; incluye chifles y canguil",
    "sizes": {
      "P": {
        "visual": "275 g — 1 taza de ceviche + 1 puñado pequeño de canguil",
        "kcal": 240,
        "protein_g": 18.2,
        "carbs_g": 28.6,
        "fat_g": 5.9,
        "fiber_g": 2.5,
        "line": 142
      },
      "M": {
        "visual": "420 g — 1 plato hondo mediano (120 g camarón) + 25 g chifles + 20 g canguil",
        "kcal": 369,
        "protein_g": 28,
        "carbs_g": 44,
        "fat_g": 9,
        "fiber_g": 3.8,
        "line": 143
      },
      "G": {
        "visual": "565 g — 1 plato grande + chifles + canguil + ½ taza arroz",
        "kcal": 499,
        "protein_g": 37.8,
        "carbs_g": 59.4,
        "fat_g": 12.2,
        "fiber_g": 5.1,
        "line": 144
      },
      "XG": {
        "visual": "735 g — Plato doble tipo hueca + chifles, canguil y 1 taza arroz",
        "kcal": 646,
        "protein_g": 49,
        "carbs_g": 77,
        "fat_g": 15.8,
        "fiber_g": 6.6,
        "line": 145
      }
    }
  },
  "30": {
    "mdId": 30,
    "name": "Encocado de pescado o camarón (con arroz y patacones)",
    "base": "Pescado/camarón cocido en salsa de leche de coco y chillangua; incluye arroz y patacones",
    "sizes": {
      "P": {
        "visual": "320 g — 100 g pescado en encocado + ½ taza arroz + 1 patacón",
        "kcal": 452,
        "protein_g": 21.4,
        "carbs_g": 44.2,
        "fat_g": 21.1,
        "fiber_g": 3.6,
        "line": 146
      },
      "M": {
        "visual": "490 g — 150 g pescado/camarón en leche de coco + 1 taza arroz + 2 patacones",
        "kcal": 696,
        "protein_g": 33,
        "carbs_g": 68,
        "fat_g": 32.5,
        "fiber_g": 5.5,
        "line": 147
      },
      "G": {
        "visual": "660 g — 200 g pescado + 1½ tazas arroz + 3 patacones",
        "kcal": 941,
        "protein_g": 44.6,
        "carbs_g": 91.8,
        "fat_g": 43.9,
        "fiber_g": 7.4,
        "line": 148
      },
      "XG": {
        "visual": "860 g — 250 g pescado/mariscos + 2 tazas arroz + 4 patacones",
        "kcal": 1219,
        "protein_g": 57.8,
        "carbs_g": 119,
        "fat_g": 56.9,
        "fiber_g": 9.6,
        "line": 149
      }
    }
  },
  "31": {
    "mdId": 31,
    "name": "Chaulafán ecuatoriano (arroz relleno con carnes y maduro)",
    "base": "Arroz salteado en wok con aceite, salsa de soya, pollo, cerdo, camarón, huevo, arveja y maduro",
    "sizes": {
      "P": {
        "visual": "290 g — 1 taza de chaulafán + 2 tajadas de maduro",
        "kcal": 350,
        "protein_g": 18.2,
        "carbs_g": 41.6,
        "fat_g": 12.3,
        "fiber_g": 2.5,
        "line": 150
      },
      "M": {
        "visual": "450 g — 1½ tazas de chaulafán (pollo, cerdo, camarón, huevo) + maduro frito",
        "kcal": 539,
        "protein_g": 28,
        "carbs_g": 64,
        "fat_g": 19,
        "fiber_g": 3.8,
        "line": 151
      },
      "G": {
        "visual": "610 g — 2¼ tazas de chaulafán abundante + maduro",
        "kcal": 728,
        "protein_g": 37.8,
        "carbs_g": 86.4,
        "fat_g": 25.7,
        "fiber_g": 5.1,
        "line": 152
      },
      "XG": {
        "visual": "790 g — 3 tazas tipo chifa/hueca + maduro y pan",
        "kcal": 943,
        "protein_g": 49,
        "carbs_g": 112,
        "fat_g": 33.2,
        "fiber_g": 6.6,
        "line": 153
      }
    }
  },
  "32": {
    "mdId": 32,
    "name": "Churrasco ecuatoriano (carne, arroz, papas fritas, huevo y aguacate)",
    "base": "Bistec de res a la plancha/salsa con arroz blanco, papas fritas, huevo frito, ensalada y aguacate",
    "sizes": {
      "P": {
        "visual": "365 g — 100 g carne + ½ taza arroz + ½ porción papas + 1 huevo + ensalada",
        "kcal": 434,
        "protein_g": 24.7,
        "carbs_g": 44.2,
        "fat_g": 17.6,
        "fiber_g": 3.6,
        "line": 154
      },
      "M": {
        "visual": "560 g — 150 g carne en salsa + 1 taza arroz + 100 g papas fritas + 1 huevo frito + aguacate",
        "kcal": 667,
        "protein_g": 38,
        "carbs_g": 68,
        "fat_g": 27,
        "fiber_g": 5.5,
        "line": 155
      },
      "G": {
        "visual": "755 g — 200 g carne + 1½ tazas arroz + 140 g papas fritas + 1 huevo + maduro",
        "kcal": 901,
        "protein_g": 51.3,
        "carbs_g": 91.8,
        "fat_g": 36.5,
        "fiber_g": 7.4,
        "line": 156
      },
      "XG": {
        "visual": "980 g — 250 g carne + 2 tazas arroz + 180 g papas fritas + 2 huevos + maduro",
        "kcal": 1167,
        "protein_g": 66.5,
        "carbs_g": 119,
        "fat_g": 47.2,
        "fiber_g": 9.6,
        "line": 157
      }
    }
  },
  "33": {
    "mdId": 33,
    "name": "Hornado de chancho (con mote, llapingacho, curtido y aguacate)",
    "base": "Cerdo horneado con mote cocido, tortillas de papa, curtido de cebolla/tomate, agrio y aguacate",
    "sizes": {
      "P": {
        "visual": "325 g — 100 g chancho magro + ½ taza mote + 1 llapingacho + curtido",
        "kcal": 380,
        "protein_g": 23.4,
        "carbs_g": 35.1,
        "fat_g": 16.2,
        "fiber_g": 4.2,
        "line": 158
      },
      "M": {
        "visual": "500 g — 150 g chancho con cuero + ¾ taza mote + 2 llapingachos + curtido + ¼ aguacate",
        "kcal": 585,
        "protein_g": 36,
        "carbs_g": 54,
        "fat_g": 25,
        "fiber_g": 6.5,
        "line": 159
      },
      "G": {
        "visual": "675 g — 200 g chancho + 1 taza mote + 2 llapingachos + maduro + aguacate",
        "kcal": 790,
        "protein_g": 48.6,
        "carbs_g": 72.9,
        "fat_g": 33.8,
        "fiber_g": 8.8,
        "line": 160
      },
      "XG": {
        "visual": "875 g — 260 g chancho con cuero extra + 1½ tazas mote + 3 llapingachos + maduro",
        "kcal": 1024,
        "protein_g": 63,
        "carbs_g": 94.5,
        "fat_g": 43.8,
        "fiber_g": 11.4,
        "line": 161
      }
    }
  },
  "34": {
    "mdId": 34,
    "name": "Fritada de cerdo (con mote, choclo, papas y maduro)",
    "base": "Cerdo cocido y dorado en su propia grasa; incluye mote, choclo, papa, maduro frito y curtido",
    "sizes": {
      "P": {
        "visual": "330 g — 95 g fritada + ½ taza mote + ½ choclo + curtido",
        "kcal": 409,
        "protein_g": 22.1,
        "carbs_g": 37.7,
        "fat_g": 18.9,
        "fiber_g": 4,
        "line": 162
      },
      "M": {
        "visual": "510 g — 140 g fritada + ¾ taza mote + ½ choclo + 1 papa + ½ maduro frito + curtido",
        "kcal": 629,
        "protein_g": 34,
        "carbs_g": 58,
        "fat_g": 29,
        "fiber_g": 6.2,
        "line": 163
      },
      "G": {
        "visual": "690 g — 190 g fritada + 1 taza mote + 1 choclo + 2 papas + 1 maduro",
        "kcal": 850,
        "protein_g": 45.9,
        "carbs_g": 78.3,
        "fat_g": 39.2,
        "fiber_g": 8.4,
        "line": 164
      },
      "XG": {
        "visual": "890 g — 250 g fritada con chicharrón + 1½ tazas mote + 1 choclo + papas + tostado",
        "kcal": 1101,
        "protein_g": 59.5,
        "carbs_g": 101.5,
        "fat_g": 50.8,
        "fiber_g": 10.8,
        "line": 165
      }
    }
  },
  "35": {
    "mdId": 35,
    "name": "Llapingachos con chorizo, huevo frito, aguacate y salsa de maní",
    "base": "Tortillas de papa con queso doradas, chorizo de cerdo, huevo frito, salsa de maní y curtido",
    "sizes": {
      "P": {
        "visual": "280 g — 2 llapingachos pequeños + ½ chorizo + 1 huevo + curtido",
        "kcal": 329,
        "protein_g": 13.7,
        "carbs_g": 31.2,
        "fat_g": 16.6,
        "fiber_g": 3.6,
        "line": 166
      },
      "M": {
        "visual": "430 g — 3 llapingachos + 1 chorizo ambateño + 1 huevo frito + 2 cdas salsa maní + ¼ aguacate",
        "kcal": 506,
        "protein_g": 21,
        "carbs_g": 48,
        "fat_g": 25.5,
        "fiber_g": 5.5,
        "line": 167
      },
      "G": {
        "visual": "580 g — 4 llapingachos + 1½ chorizos + 1 huevo + 3 cdas salsa maní + ½ aguacate",
        "kcal": 682,
        "protein_g": 28.4,
        "carbs_g": 64.8,
        "fat_g": 34.4,
        "fiber_g": 7.4,
        "line": 168
      },
      "XG": {
        "visual": "750 g — 5 llapingachos + 2 chorizos + 2 huevos + salsa maní abundante",
        "kcal": 885,
        "protein_g": 36.8,
        "carbs_g": 84,
        "fat_g": 44.6,
        "fiber_g": 9.6,
        "line": 169
      }
    }
  },
  "38": {
    "mdId": 38,
    "name": "Cazuela de pescado o mariscos (con arroz opcional)",
    "base": "Masa horneada de plátano verde rallado, maní, refrito y albacora/camarón; incluye ½ taza de arroz",
    "sizes": {
      "P": {
        "visual": "275 g — 1 cazuela individual pequeña (sin arroz)",
        "kcal": 333,
        "protein_g": 18.2,
        "carbs_g": 35.1,
        "fat_g": 13.3,
        "fiber_g": 3.4,
        "line": 178
      },
      "M": {
        "visual": "420 g — 1 cazuela de barro mediana (340 g) + ½ taza arroz blanco + limón",
        "kcal": 512,
        "protein_g": 28,
        "carbs_g": 54,
        "fat_g": 20.5,
        "fiber_g": 5.2,
        "line": 179
      },
      "G": {
        "visual": "565 g — 1 cazuela grande + 1 taza arroz + patacón",
        "kcal": 692,
        "protein_g": 37.8,
        "carbs_g": 72.9,
        "fat_g": 27.7,
        "fiber_g": 7,
        "line": 180
      },
      "XG": {
        "visual": "735 g — 1 cazuela familiar/hueca + 1½ tazas arroz + chifles",
        "kcal": 897,
        "protein_g": 49,
        "carbs_g": 94.5,
        "fat_g": 35.9,
        "fiber_g": 9.1,
        "line": 181
      }
    }
  }
};
