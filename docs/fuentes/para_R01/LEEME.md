# Datos de nutrición para el Revisor externo R-01 · catálogo nut-3+94793d99+1e0e6c1c

Generado por `apps/api/scripts/export-r01.ts` (`pnpm export:r01`). No contiene datos de personas.

- `componentes.csv`: 47 componentes con nombre, unidad, peso o volumen, estado del peso (crudo, cocido, escurrido, frito, listo para consumir), macros, kcal, kcal según Atwater (4/4/9 y alcohol a 7), diferencia, fuente y si es **provisional**.
- `platos.csv`: 34 platos × 4 tamaños con kcal y macros de referencia y su diferencia con Atwater.

**Provisionales (31):** valores de trabajo sin dato auditado. Se muestran a la persona sin la palabra «provisional», con rango o con «aprox.». Lista: pollo_apanado, pollo_seco, pollo_asado, carne_frita, carne_seca, chuleta_frita, chuleta_plancha, ensalada, alino, albacora_aceite, verde_majado, chicharron, chicharron_lado, chorizo, morcilla, chinchulin, chancho, curtido, caldo_salchicha, pastel_carne, empanada_verde, empanada_viento, tortilla_verde, encebollado, cerveza, trago, cola_355, cola_500, cola_mezcla, mezcla_jugo, agua_tonica.

## Lo que R-01 pidió y todavía no está
- La base de datos nutricional del Ecuador (tabla de composición) para sustituir los valores de trabajo; hoy se usan USFQ y USDA.
- El delta nutricional (`ahu_nutricion_delta_v1.json` ampliado) con los pesos reales de cada porción.
- Medición en campo de la porción real de proteína del almuerzo ejecutivo (60 g frente a 80–100 g).
- Valor de referencia del caldo de salchicha: hoy 425 kcal (rango 350–500 kcal), bloqueado.
