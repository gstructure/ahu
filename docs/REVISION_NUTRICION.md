# Revisión nutricional del Constructor de Plato (B3)

**Revisor:** Mgtr. Guillermo Suco. **Estado: nada está aprobado.** Sin aprobación, el Constructor solo se sirve en modo demostración
(`AHU_ALLOW_DEMO=1`); en producción responde «aún no tiene fichas revisadas».
Informe detallado y siempre actualizado: `pnpm review:nutrition` (con `--delta <archivo>` verifica los valores contra `ahu_nutricion_delta_v1.json`).

## Qué hay y de dónde sale

| Pieza | Origen | Estado |
|---|---|---|
| 12 platos × 4 tamaños = 48 fichas | `base_datos_nutricional_ecuador.md` (filas importadas con su hash) | Candidatas, sin validar |
| Componentes (arroz, maduro, patacón, aguacate, huevo, queso, menestra, pan, albacora) | `ahu_nutricion_delta_v1.json` | Sin cita por valor (Doc 06 §8.5.1) |
| Chifle | Derivado de la fila 52 de la base (39 g → 202 kcal) | Sin validar |
| 4 bebidas y 2 sopas | `ahu_nutricion_delta_v1.json` | Sin validar |
| Márgenes 8/10/12/15 % | Regla del archivo delta por tipo de plato | **Supuestos**, no intervalos medidos |
| Micro-frases y 6 tarjetas educativas | Docs 01, 02 y 06 | Pendientes |

De las notas del archivo delta **no se importó ninguna**: nueve usan lenguaje que el manual de identidad prohíbe («ahorra», «limpio», «recortes»).

## Hallazgos que necesitan tu criterio

1. **Los tamaños P/G/XG son Regular × 0,65 / 1,35 / 1,75 exactos en las 12 fichas**, aunque las descripciones dicen otra cosa (el ceviche Grande añade arroz y canguil; el seco de pollo Extra grande pasa a «2 presas»). El Doc 06 §8.1 solo admite la escala uniforme si cada componente guarda la proporción. Los 4 tamaños se sirven marcados como demostración.
2. **Los dos archivos no son compatibles en 7 componentes** (el arroz en 6 platos más el del ceviche cuando se separa). Al restar de la ficha lo que su propia descripción dice que lleva, el resto del plato queda con carbohidratos negativos. Ejemplo: Seco de pollo Regular tiene 62 g de carbohidratos en total, pero «1 taza de arroz» (56 g según el archivo delta) más «½ maduro» (22 g) ya suman 78 g.
   - **Consecuencia en la app:** esos componentes no se pueden quitar, solo añadir «yapa». Los cuatro cambios del Doc 01 (quitar chifle, sin pan, extra albacora, stevia) sí son coherentes.
   - **Posible subestimación sistemática** de los totales de la base en secos, guatita, menestra, encocado y churrasco. Hay que decidir cuál de los dos archivos corregir.
3. **Parrillada:** no existe en los datos. El lugar 12 lo ocupa el **Churrasco** (id 32), con su nombre real. Si prefieres otro plato o una receta de referencia propia, se cambia en `curation.ts`.
4. **Jugo con azúcar:** el archivo describe «~2 cucharadas de azúcar» pero no separa su aporte. Se asumió 1 cucharada = 12,5 g → 25 g = 100 kcal, y el resto (8 kcal) es la fruta. La **stevia** (4 kcal por sobre) es un supuesto de demostración. Ambos están en `beverages.ts`, marcados.
5. **Sopas:** el Doc 01 nombraba «caldo con verduras» y «sopa espesa de papa»; el archivo nuevo trae «sopa del almuerzo (verduras, fideo o papa)» y «consomé». Se usan las del archivo nuevo.
6. **Interpretaciones de la descripción** (por ejemplo «maduro» sin cantidad = ½ maduro; «½ taza de menestra» = 1 unidad de ½ cucharón). Están listadas en el informe, sección 4.
7. **Márgenes:** el rango que ve la persona se calcula sumando los extremos de cada componente (el escenario más amplio) y se rotula «margen asumido, no un intervalo medido». El Doc 06 §8.2 desaconseja un ±X % arbitrario: aquí vienen de la regla del archivo delta por tipo de plato; confirma que sirven o dame escenarios de preparación documentados.

## Reglas del Constructor (verificadas por pruebas)

- El total sale de las **cantidades finales** de los componentes; nunca se restan deltas. Quitar dos veces = quitar una; el orden de los cambios no importa.
- **Desconocido ≠ cero:** bebida o sopa sin dato → «Registro parcial». No se asume agua.
- La bebida no escala con el tamaño del plato. La sopa solo existe en secos, guatita y arroz con menestra.
- **Modo visual y D10:** el servidor no envía cifras (catálogo, cálculo, historial ni tarjeta del coach). Bajo D10 tampoco hay acciones de recorte ni frases de ahorro.
- Guardar ≠ comer: «Lo comí» es una confirmación aparte. El historial conserva el cálculo y la versión del catálogo con que se guardó.
- El modelo del coach **no escribe cifras**: la tarjeta del plato la calcula el motor.

## Cómo aprobar

En `packages/content/src/nutrition/review.ts`, cambia un elemento a
`{ status: "approved", reviewer: "Mgtr. Guillermo Suco", reviewedAt: "AAAA-MM-DD" }`.
Las claves son los 12 platos y los conjuntos `set:componentes`, `set:bebidas`, `set:sopas`, `set:microfrases` y `set:tarjetas`.
`pnpm check:pilot` falla mientras quede alguno pendiente.

## No está hecho

Citas por valor (USFQ/GABAS no se consultaron), validación aritmética por un nutricionista, rangos basados en escenarios de preparación,
alergias (el Constructor no sugiere ingredientes y muestra el aviso de composición incierta), revisión dominical y oferta (B4), metas personales (D02).


## Citas por valor del proveedor (JSON auditado v2)

Se integró `ahu_base_nutricional_auditada_v2.json` (`pnpm --filter @ahu/api exec tsx scripts/import-nutrition.ts --md <base.md> --audited <json>`):
- Cada plato, componente, bebida y sopa lleva su cita (`fuente_primaria`, `referencia_detalle`, `nivel_confianza`, `audit_status`). Las de los platos son de **receta/composición** con un nombre genérico de tabla (USFQ/ENSANUT/FAO), no un código de alimento. «VALIDADO» del proveedor es insumo: **nada queda aprobado hasta que tú lo apruebes**.
- Ajustes del proveedor adoptados: encocado 592→696 kcal (Regular), cazuela 433→512, jugo 108→126 kcal (24 g de azúcar; el resto, fruta). Son estimaciones compuestas sin segunda fuente.
- `pnpm review:nutrition` (secciones 8 y 9) muestra las citas y un chequeo aritmético: en 5 platos (seco de pollo, seco de chivo, guatita, arroz con menestra, encocado) los pesos citados (arroz, maduro, patacones, menestra) × los modificadores del mismo archivo superan los carbohidratos de la ficha. Esos componentes siguen como «solo yapa». Decide al aprobar si corriges los pesos o los totales.
- La interfaz no muestra las citas (llevan cifras y deben ser invisibles en modo visual/D10); viven en el informe de revisión.
