# Revisión nutricional del Constructor de Plato

> **R-01 · revisión efectuada el 2026-12-06.** Un nutriólogo (revisor externo R-01, que prefiere no figurar con su nombre) revisó y aprobó este contenido **tal cual, sin correcciones**. Su identidad consta solo en el registro privado de MOAI.


> **R-01 · auditoría del 2026-12-06 (v7.3).** El mismo día, el revisor externo R-01 entregó un informe de auditoría científica, metodológica y aritmética (`docs/fuentes/R01_auditoria_2026-12-06.md`) con correcciones puntuales. La aprobación de arriba **se mantiene** y las correcciones se integran en los bloques de la v7.3. Cada hallazgo tiene su estado en la sección «Hallazgos de la auditoría de R-01 y su estado» (al final de este archivo): **corregido**, **esperando a una persona** (con su nombre) o **decisión de producto**.

**Revisor:** R-01 (externo). Informe detallado y siempre actualizado: `pnpm review:nutrition` (con `--delta <archivo>` verifica los valores contra `docs/fuentes/ahu_nutricion_delta_v1.json`). Las fuentes están guardadas en `docs/fuentes/`.

## Estado de la revisión
- **Aprobados por R-01 (2026-11-30):** los 12 platos originales, los conjuntos de referencia (componentes, bebidas, sopas, micro-frases, tarjetas) y las 6 tarjetas educativas. Registro en `packages/content/src/nutrition/review.ts`.
- **En revisión (aprobado por R-01, 2026-12-06):** los 8 platos nuevos de la v2 (ver abajo). Se muestran con la etiqueta «Referencia en revisión por el equipo de nutrición» (bandera `nutritionShowPendingDishes` en `packages/shared/src/flags.ts`). Los conjuntos de referencia siguen siendo la compuerta: si uno queda pendiente, el Constructor no se sirve en producción.

## Platos nuevos de la v2 (aprobado por R-01, 2026-12-06)

| Plato | Origen | Qué revisar |
|---|---|---|
| Chaulafán (id 31) | Fila de la base (`base_datos_nutricional_ecuador.md`) con valores del JSON auditado | Sin componentes separados |
| Fritada (id 34) | Fila de la base | Mote, choclo, papas y maduro quedan dentro del plato |
| Llapingachos con chorizo y huevo (id 35) | Fila de la base | Sin componentes separados |
| Almuerzo ejecutivo con pollo | **Compuesto**: pechuga (60 g) + arroz + menestra + maduro | Cantidades por tamaño en `composed.ts`; la ensalada no suma energía (sin dato auditado) |
| Almuerzo ejecutivo con carne asada | **Compuesto**: carne asada (60 g) + arroz + menestra + maduro | Ídem. Chuleta y pescado frito no tienen ficha |
| Arroz con pollo | **Compuesto**: pollo + arroz + maduro | Cantidades por tamaño |
| Pollo asado con arroz y maduro | **Compuesto** | El pollo broaster (frito) NO usa estos datos: se pide aclarar |
| Parrillada individual | **Compuesto**: carne asada + pollo + arroz + maduro | Chorizo, morcilla y chinchulín no suman (sin dato auditado) |

Los platos compuestos no tienen fila propia en la base: su referencia suma componentes de la base auditada v2 (modificadores `mod_pechuga_pollo_60g`, `mod_carne_asada_60g`, arroz, menestra, maduro). Cada tamaño suma **sus** componentes; no se usa multiplicador uniforme.

## Cambios de v2 en el Constructor
- **Cifras:** «≈ 460 kcal» redondeado en la vista principal; el rango («entre X y Y») solo en el detalle «¿Cuánto puede variar?» y rotulado como margen asumido para ese tipo de plato (no un intervalo medido).
- **Una sola pregunta:** «¿Ya lo comiste o lo vas a comer?» define el estado. Desaparecen «Guardar» + «Lo comí» y la frase «Guardar no es lo mismo que haberlo comido» (en el historial se puede marcar como comido después).
- **Almuerzo ejecutivo** en tres toques desde Hoy (Almuerzo ejecutivo → Pollo/Carne → «Ya lo comí»), con sopa del almuerzo y jugo como punto de partida editable.
- **Según quién cocina:** nota neutra cuando cocina otra persona (qué decide la persona) o cuando compra fuera (qué puede pedir).
- **Guía con la mano** en modo visual (palma, puño, pulgar, vegetales libres): referencia visual, no una meta.
- «Lo mismo que ayer» y «Lo de siempre» en la lista de platos; tarjetas educativas con contenido.
- Selector de tamaño con ilustración por tamaño; los gramos van en el detalle.

## Hallazgos de la revisión original (siguen vigentes)
1. Los tamaños P/G/XG de las fichas importadas siguen la proporción de la base aunque las descripciones mencionen cambios de componentes (p. ej. canguil en el ceviche Grande). Los platos compuestos no usan proporción.
2. Los dos archivos (base y delta) no son compatibles en varios componentes (arroz en secos, guatita, menestra, encocado y churrasco): esos componentes no se pueden quitar, solo añadir «yapa». Posible subestimación en esos totales; hay que decidir cuál archivo corregir.
3. **Jugo con azúcar:** se asumió el aporte del azúcar (24 g) a partir del archivo auditado v2; la stevia es un supuesto de demostración sin ficha de producto.
4. Interpretaciones de la descripción (maduro sin cantidad = ½ maduro; ½ taza de menestra = 1 unidad de ½ cucharón): listadas en el informe, sección 4.
5. Márgenes 8/10/12/15 %: supuestos por tipo de plato.

## Reglas del Constructor (verificadas por pruebas)
- El total sale de las **cantidades finales** de los componentes; nunca se restan deltas. Quitar dos veces = quitar una; el orden de los cambios no importa.
- **Desconocido ≠ cero:** bebida o sopa sin dato → «Registro parcial». No se asume agua.
- La bebida no escala con el tamaño del plato. La sopa existe en secos, guatita, arroz con menestra y almuerzos ejecutivos.
- **Modo visual y D10:** el servidor no envía cifras (catálogo, cálculo, historial ni tarjeta del coach). Bajo D10 tampoco hay acciones de recorte ni frases de ahorro.
- El historial conserva el cálculo y la versión del catálogo con que se guardó.
- El modelo del coach **no escribe cifras**: la tarjeta del plato la calcula el motor.

## v3: preparaciones del almuerzo ejecutivo (aprobado por R-01, 2026-12-06)
No hay datos auditados de fritura, apanado ni seco. Se derivaron 7 componentes **por ración basada en 60 g de carne cocida más el medio de cocción (peso final variable: 60–77 g; corregido el 2026-12-06 según R-01)** y quedan en la clave `comp:v3`:

| Componente | Derivación | kcal | P | C | G |
|---|---|---|---|---|---|
| pollo apanado o frito | pechuga auditada + ≈10 g de rebozado + ≈7 g de aceite absorbido | 186 | 19 | 7 | 9,1 |
| pollo en seco | pechuga + refrito y salsa (≈4 g de aceite, verduras) | 132 | 17,5 | 3 | 5,5 |
| pollo asado | pechuga + ≈2 g de grasa de piel y parrilla | 112 | 18 | 0 | 4,4 |
| carne frita | carne asada auditada + ≈5 g de aceite | 152 | 16,5 | 0 | 9,5 |
| carne en seco | carne asada + refrito y salsa | 144 | 16,5 | 2,5 | 7,5 |
| chuleta frita | cerdo magro cocido + rebozado ligero + aceite | 179 | 16 | 4 | 11 |
| chuleta a la plancha | cerdo magro cocido | 125 | 16,5 | 0 | 6,5 |

Los 9 platos de almuerzo ejecutivo (segundo × preparación) usan estas proteínas con arroz, menestra y maduro; la preparación más común es la base y la plancha una variante. Hace falta que R-01 confirme los valores o los reemplace por una fuente.

## v6 · Comer enseña algo verdadero (aprobado por R-01, 2026-12-06)
**Componentes derivados nuevos** (clave `comp:v3`; sin fila en la base, valores aproximados que R-01 debe confirmar o corregir):
ensalada de lechuga y tomate (20 kcal), aliño de aceite y limón (40 kcal por cucharadita), albacora en aceite (120 kcal), verde majado (232), chicharrón (166), chancho asado (150), curtido (8), caldo de salchicha (232), pastel de carne (271), empanada de verde (291), empanada de viento (255), tortilla de verde (205), encebollado (464, de la fila 3 de la base), cerveza (140 por 330 ml), trago (100 por 45 ml; la mezcla no suma), cola (126) y cola zero (0).
**Platos nuevos del catálogo** (`AWAITING`): bolón de chicharrón, bolón mixto, caldo de salchicha, pastel de carne, empanada de verde, empanada de viento y tortilla de verde. Las cantidades por tamaño son interpretación.
**Preguntas de un toque** (`PART_QUESTIONS`, `packages/content/src/nutrition/part-meta.ts`): aliño de la ensalada, atún en agua o en aceite, preparación del pollo y de la carne. R-01 confirma las opciones y su impacto.
**Líneas de qué hace cada macro** (`MACRO_LINES`) y **qué mide cada parte de la mano** (`HAND_DOES`): enseñanza de nutrición, aprobada por R-01 el 2026-12-06.
**Platos que se sugieren armar por partes** (`DISH_HINTS`): sánduche de chancho y de pernil, hamburguesa.

## v7 · Armar mi almuerzo (aprobado por R-01, 2026-12-06)
**Sopas nuevas** (`SOUPS`, `packages/content/src/nutrition/beverages.ts`): caldo de bolas (448 kcal), caldo de patas (378), locro de papa (396) y sopa de fideo (142). Las tres primeras toman el tamaño Regular del plato completo de la base (platos 15, 19 y 13: caldo o locro con su guarnición); la sopa de fideo repite la sopa del almuerzo. R-01 debe confirmar si se mantienen así o se separa la sopa de la guarnición.
**Jugo sin azúcar** = jugo con stevia (supuesto ya registrado en la v3). **Cola** = cola normal.
**Cualquier segundo admite sopa:** se quitó la regla `soup_not_applicable`.

## v7 · Frases de «Tu meta» (aprobado por R-01, 2026-12-06)
Textos nuevos en `GOAL_CHOICE_COPY` (`packages/content/src/weekly.ts`), aprobados por R-01 el 2026-12-06:
- Mantener: «Mantienes tu peso y el plan se enfoca en que entrenes constante.»
- Ganar fuerza: «Comes suficiente proteína y energía para rendir y recuperarte, mientras el plan sube cargas poco a poco.» (cambiada el 2026-12-06 según R-01; antes «Comes para entrenar y el plan sube cargas poco a poco.»)
- Bajar grasa (arma el motor): «Un ritmo sano para ti: entre X y Y kg por semana. Primer hito: Z kg, hacia …» (0,5–0,7 % del peso por semana, según `GOAL`).
Revisar que «Ganar fuerza» no insinúe comer de más y que el ritmo de «Bajar grasa» coincide con lo aprobado en R-01.

## R-01 · v7.2 · «Tu plato, con tu mano»: cifras de referencia (aprobado por R-01, 2026-12-06)
Pantalla `apps/web/src/pages/AprendePlato.tsx`: proteína ≈ 25 g / 150 kcal por palma (corregida el 2026-12-06 según R-01; antes ≈ 30 g / 200 kcal); carbohidrato ≈ 40 g / 180 kcal por puño; vegetales «Fibra» / ≈ 50 kcal por mitad del plato; grasa ≈ 10 g / 90 kcal por pulgar. Son referencias para enseñar, no metas. Requieren revisión de nutrición antes de salir de la vista previa.


## Hallazgos de la auditoría de R-01 y su estado (v7.3)
Fuente: `docs/fuentes/R01_auditoria_2026-12-06.md` (secciones 2, 5 y 6). Estados: **corregido** (con el cambio que lo cierra) · **esperando a una persona** (qué falta y quién lo trae) · **decisión de producto** (con la razón).

| # | Hallazgo de R-01 | Estado | Detalle |
|---|---|---|---|
| 6.3-1 / 6.2 | Cada componente y plato debe guardar peso o volumen, estado del peso (crudo, cocido, escurrido, frito, listo), P/C/G, alcohol, fuente y si es provisional | **Corregido** (bloque 1) | `COMPONENT_META` en `components.ts`; `componentIssues()`; `pnpm review:nutrition` falla si falta alguno. Los platos del catálogo declaran su peso en la «visual» de cada tamaño y, los compuestos, la suma de sus componentes |
| 6.3-2 | El validador debe usar `P×4 + C×4 + G×9 + alcohol×7` | **Corregido** (bloque 1) | `atwaterKcal()` con alcohol; cerveza (330 ml, 12,9 g de etanol) y trago (45 ml, 14,2 g) cuadran |
| 3 / 1.3 | «Desconocido ≠ cero»: nada que se come vale 0 kcal | **Corregido en el validador** (bloque 1); los valores de ensalada y embutidos se corrigen en el bloque 2 | `componentIssues` rechaza 0 kcal salvo agua, té o café sin azúcar, bebida sin energía por composición o aliño sin aceite (con motivo escrito) |
| 6.2 | El trago no puede registrarse solo: la mezcla suma +60–120 kcal | **Corregido** (bloque 1) | Pregunta «¿Con qué lo bajaste?» (Cola, Jugo, Agua tónica, Agua, Nada); sin elegir se suma cola de 200 ml y la pantalla lo dice. Mezcladores nuevos provisionales: `cola_mezcla`, `mezcla_jugo`, `agua_tonica` y `sin_mezcla` |
| 2.1 / 6.1 | `comp:v3`: el encabezado dice «por 60 g de porción cocida» pero las derivaciones suman rebozado, aceite y salsa sobre los 60 g (porciones reales de 60 a 77 g) | **Corregido** (bloque 2) | La unidad de cada fila declara el peso final: pollo apanado ≈ 77 g, carne frita ≈ 65 g, chuleta frita ≈ 71 g (sin hueso ni borde graso grueso), secos ≈ 65–70 g. Las kcal se quedan: cierran por Atwater |
| 6.2 | `v6`: componentes sin peso o volumen | **Corregido** (bloque 2) | Albacora en aceite «60 g escurridos»; verde majado «150 g de verde cocido + 5 g de grasa»; chicharrón «30 g, de relleno»; cerveza 330 ml; trago «45 ml de licor»; cola 300 ml; aliño «1 cucharadita de aceite (5 ml) con limón». Colas de 355 ml (149 kcal) y 500 ml (210 kcal) como componentes nuevos |
| 6.2 | Chicharrón como porción aparte | **Corregido** (bloque 2) | `chicharron_lado`: 70 g, 365 kcal (cifra por 100 g de R-01: 50 g P y 35,7 g G). Suelto en «Armar por partes» es lado; dentro del bolón sigue siendo relleno de 30 g |
| 2.3 | `encebollado (464 kcal)` es del plato sin chifles, pan ni arroz; nombre distinto en la ficha y el componente | **Corregido** (bloque 2) | La fila 3 de la base **sí traía** los 25 g de chifles (129 kcal): el componente base pasa a 335 kcal (495 g, «sin chifles, pan ni arroz») y el chifle se suma aparte. El plato Regular sigue sumando 464 kcal con su yapa de chifle marcada |
| 1.3 | Parrillada individual: chorizo, morcilla y chinchulín en 0 kcal | **Corregido con valor provisional** (bloque 2) | Componentes nuevos de 40 g cada uno (USDA, de trabajo): chorizo 180, morcilla 148, chinchulín 108 kcal. **Esperando a Revisor externo R-01:** contrastarlos con la tabla USFQ (Herrera et al., 2021); lo trae R-01 al revisar el archivo `para_R01` |
| 1.3 | Ensalada del almuerzo ejecutivo en 0 kcal | **Corregido con valor provisional** (bloque 2) | Los ejecutivos suman la ensalada (80 g, 22 kcal) con ½ cucharadita de aceite (≈ 20 kcal); sin aceite, «Sin aliño» deja los vegetales solos |
| 2.3 / 6.2 | Sopas del almuerzo: caldo de bolas, caldo de patas y locro sumaban el plato completo | **Corregido** (bloque 2) | Cada sopa es ahora una **taza de entrada (≈ 250 ml)** derivada por volumen del plato completo (locro sin el aguacate): caldo de bolas ≈ 233, caldo de patas ≈ 210, locro ≈ 203 kcal; sopa del almuerzo ≈ 118 y consomé ≈ 73. Provisionales. El plato completo se conserva como referencia (`fullPlate`) |
| 2.3 / 6.2 | Caldo de salchicha (232 kcal) es sospechoso | **Esperando a Revisor externo R-01** (bloque 2) | Registrado con valor central 425 kcal y margen ±18 % (rango 350–500 kcal, «aproximado»). **Bloqueado para aprobación** hasta tener su desglose en gramos (caldo, morcilla, vísceras, verde o yuca); lo trae R-01 con el archivo `para_R01` |
| 1.3 / 2.2 | «Tu plato, con tu mano»: palma de 30 g / 200 kcal | **Corregido** (bloque 2) | Palma ≈ 25 g / ≈ 150 kcal (R-01: 140–160). Puño ≈ 40 g / ≈ 180, pulgar ≈ 10 g / ≈ 90 y vegetales ≈ 50 no cambian. Una sola constante: `HAND_REFERENCE` en `hands.ts` |
| 1.3 | Método de la mano distinto al de Precision Nutrition | **Decisión de producto** (bloque 2) | Se mantiene la escala propia de Ahú (palma = proteína, puño = carbohidrato, mitad del plato = vegetales, pulgar = grasa): pasar el carbohidrato a «mano ahuecada» obligaría a rediseñar dos pantallas aprobadas y todo el contenido educativo y el manual del coach. Se declara «escala de Ahú, inspirada en el método de la mano» y deja de atribuirse a Precision Nutrition. La pantalla suma esa línea en 13 px |
| 5 / 3.4 | «Ganar fuerza» no aclara si es mantenimiento o superávit | **Corregido** (bloque 2) | «Comes suficiente proteína y energía para rendir y recuperarte, mientras el plan sube cargas poco a poco.» |
| 1.2 | Ritmo de 0,5–0,7 % por semana | **Decisión de producto** (bloque 2) | Se mantiene como criterio conservador de Ahú (la literatura acepta 0,5–1,0 %; Helms et al., 2014); queda documentado en `goal.ts` |
| 2.3 | Escalado proporcional uniforme de P/G/XG en fichas importadas | **Decisión de producto** | Deuda técnica conocida: se corrige ficha por ficha cuando haya dato de campo; ninguna ficha nueva usa multiplicador uniforme |
| 2.3 | Aliño: 40 kcal por cucharadita | **Corregido** (bloque 2) | La unidad dice «1 cucharadita de aceite (5 ml) con limón» |
| 5 / 6.2 | Cola: «126 kcal» sin volumen | **Corregido** (bloque 2) | `cola_355` (149 kcal) y `cola_500` (210 kcal) declaran su volumen; la cola de la mezcla del trago es de 200 ml |
| 6.3-3 | Porción real de proteína del almuerzo ejecutivo (60 g frente a 80–100 g cocidos) | **Esperando a Guillermo Suco** | Hoy el ejecutivo usa 60 g cocidos. Hace falta medirla en campo (comedores de Guayaquil y Quito). Hasta entonces el plato dice «referencia» y la persona puede pedir más proteína con la yapa |
| 5 | Archivos fuente `base_datos_nutricional_ecuador.md` y `ahu_nutricion_delta_v1.json` para el acta definitiva | **Esperando a Revisor externo R-01** | R-01 ofrece auditarlos directamente. Se exportan en un formato legible a `docs/fuentes/para_R01/` (`pnpm export:r01`) |
| 2.3 / 6.2 | Componentes con valor de trabajo (USFQ/USDA) sin dato auditado | **Esperando a Revisor externo R-01** | Marcados `provisional` en el código y listados en `docs/fuentes/para_R01/LEEME.md`; se sustituyen con la tabla de composición del Ecuador cuando R-01 la entregue |
| 5 | Filas de la sección 5 sobre `myth_*`, `dec_cardio`, `lunes_2`, `lunes_4` y evidencia | **Corregido** (bloque 3) | Estado en `docs/REVISION_CONOCIMIENTO.md`, sección «Hallazgos de la auditoría de R-01 (v7.3)» |
| 4 | Cinco cápsulas educativas | **Corregido** (bloque 4) | Fichas `cap_*`; voz: Esperando a Guillermo Suco (`docs/MUESTRA_VOZ.md`) |
