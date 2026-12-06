# AHÚ 18 — ENCARGO PARA CLAUDE CODE v7
## Rediseño visual: una cosa grande por pantalla

**De:** CTO de Ahú, por encargo del fundador (Guillermo Suco)
**Repositorio:** `gstructure/ahu`, rama base `main` (último commit revisado: `8d12d07`, v6 completa)
**Fecha:** 5 de diciembre de 2026
**Diseño aprobado por el fundador:** lienzo «Ahú — Rediseño visual v7» (https://claude.ai/artifact/Ap32x2JwwAPXyZf6Lsx62a)

**Adjuntos obligatorios.** Cópialos a `docs/diseno/v7/` en el primer PR:

1. `Ahu_18b_capturas/`: seis capturas a 390 × 844, una por pantalla. **Son el contrato visual.**
   - `1_Hoy.png`
   - `2_Comer.png`
   - `3_Armar_almuerzo.png`
   - `4_Yo.png`
   - `5_Medidas_y_meta.png`
   - `6_Coach.png`

   Las capturas salieron con la fuente de respaldo del sistema. La app usa **Bricolage Grotesque 800** en títulos y **Schibsted Grotesk** en texto, como hoy.
2. `Ahu_18c_diseno_v7/`: el código de cada pantalla (`*.dc.html`). Sirve para sacar medidas exactas, colores, textos, tamaños, radios y los dibujos SVG, que se copian tal cual. **No se copia como código de la app.**

---

## 0. Cómo vas a trabajar (lee esto dos veces)

1. **Este diseño ya está aprobado. No lo reinterpretes, no lo «mejores» y no le preguntes nada al fundador.** Constrúyelo como lo haría un buen arquitecto de UI/UX: igual a las capturas, con datos reales.
2. **Si algo del diseño choca con una regla de seguridad** (D10, dolor, textos aprobados), gana la regla. Ajusta lo mínimo y anótalo en `docs/DECISIONES.md` con una captura. Es la única excepción.
3. **Lo técnico lo decides tú** y lo anotas en `docs/DECISIONES.md`.
4. **Una rama `v7-<bloque>` y un PR por bloque.** Fusiona con `pnpm test`, `pnpm typecheck`, `pnpm lint:lang` y los e2e en verde.
5. **Cada PR lleva capturas de la vista previa a 390 × 844 y a 360 × 640,** al lado de la captura del diseño, para cada pantalla que toca. Una prueba de Playwright las genera y las deja en `docs/diseno/v7/resultado/`. Sin esas capturas, el bloque no está terminado.
6. **Criterio de terminado:** puesta al lado de su captura, una persona no distingue en qué cambió la pantalla, salvo los datos reales (nombre, fecha, platos). Misma jerarquía, mismos colores, mismos tamaños de letra y de botones, mismo orden, mismos dibujos.
7. **Lo que v6 dejó a medias se termina aquí.** Al final de Yo (bloque 4) está la lista. El CTO revisa cada bloque contra el diseño antes de que llegue al fundador.

---

## 1. Lo que el fundador vio y no puede seguir así

- **Hoy:** está lleno y se ve plano. Sigue preguntando por el mito del arroz.
- **Comer:** confunde. «Almuerzo ejecutivo» asume tres segundos fijos, y etiquetas como «Almuerzo en la oficina» o «Almuerzo · fin de semana» no tienen sentido.
- **Yo:** las piedras están en el cuello del moai y el dibujo se ve pobre. Las medidas piden «cadera (mujeres)» a un hombre, la grasa corporal no aparece y la meta está bloqueada hasta la primera revisión.
- **Coach:** muestra la conversación de hace dos días y repite el aviso de IA.

---

## 2. El sistema visual (va primero, en `theme.css`)

**Tema:** el Alfa es **oscuro para todos**. Quita el cambio automático por `prefers-color-scheme` y el tema claro de la interfaz de la persona; el tema claro vuelve en la beta. Anótalo.

| Token | Valor | Uso |
| --- | --- | --- |
| `--fondo` | `#0D1311` | Fondo de toda pantalla y de la barra inferior |
| `--superficie` | `#18211D` | Tarjetas, accesos, piedras pendientes de plato |
| `--superficie-2` | `#22302A` | Botones secundarios, burbujas propias, chips de hoja |
| `--borde` | `#1F2A25` | Línea superior de la barra inferior |
| `--selva-hondo` | `#17402F` | Tarjeta héroe (entreno, moai, grasa corporal) |
| `--selva-1` / `--selva-2` | `#1F5A45` / `#246B51` | Círculos del dibujo del héroe |
| `--menta` | `#7CC6A0` | «Hecho», pestaña activa, logo, enlaces |
| `--elefante` | `#FF5C8A` | **Solo** la acción principal de la pantalla (una por pantalla). Texto encima: `#1A0A10` |
| `--elefante-suave` | `#FF8FAE` | Detalles del dibujo, «HOY» |
| `--sol` | `#FFB547` | «Armar mi almuerzo», próxima piedra. Texto encima: `#1A1206` |
| `--lila` | `#8FA7FF` | Descanso, ajustes |
| `--texto` | `#F2F0EA` | Texto principal |
| `--texto-2` | `#A9B3AD` | Texto secundario; nunca para algo que se toca |

**Tipografía:** títulos de pantalla en Bricolage 800, de 32 a 36 px, interlineado 1 y espaciado −0,04 em. Títulos de tarjeta, 22 a 30 px. Texto de 15 a 17 px. Rótulos de 12 px en mayúsculas, peso 700 y espaciado 0,06 em. Todo en `rem`, como dejó v6.

**Formas:**
- radios de 28 px (héroe), 20 a 24 px (tarjetas), 18 px (botón principal) y 999 px (chips);
- botón principal de 60 px de alto;
- toques de 44 px como mínimo.

**Barra inferior:** cuatro puertas, ícono de 24 px con palabra debajo. La activa va en menta y negrita, sin píldora de fondo. Los íconos están en las capturas.

**Fuera de toda pantalla de la persona:**
- la píldora «Vista previa» flotante (pasa a «Yo › Ajustes y datos › Acerca de Ahú», solo en la versión de demostración);
- los cuadros grises de formulario del navegador (todo campo usa el estilo del diseño);
- todo texto gris sobre gris que no pase 4,5:1 de contraste.

---

## 3. Bloques de trabajo (en este orden)

### Bloque 1 — Sistema visual y barra inferior

Tokens, tema oscuro único, tipografía, barra inferior y el componente de botón principal. Aplícalo a toda la app antes de rehacer pantallas, para que las que no se rediseñan (sesión, onboarding, revisión del domingo) hereden el tema y no se vean de otra app.

### Bloque 2 — Hoy (`1_Hoy.png`)

**Orden exacto, de arriba abajo:**

1. **Logo «ahú» en menta y la inicial de la persona** en un círculo que lleva a Yo.
2. **Saludo y titular:** una línea pequeña, «Sábado 5 · Hola, Guillermo». Debajo, el titular grande, que dice qué toca: «Hoy toca torso.», «Hoy descansas.» o «Hoy vuelves con 10 minutos.». El titular sale del mismo «qué sigue» de v6.
3. **Tarjeta héroe** (`--selva-hondo`, radio 28):
   - rótulo «TU ENTRENO DE HOY»;
   - nombre del día (foco) y músculos;
   - dos chips: duración real del motor y número de ejercicios;
   - el dibujo SVG de la derecha, copiado del diseño;
   - el botón rosa «Empezar» a todo el ancho.
4. **«Hoy no puedo así»,** enlace subrayado debajo de la tarjeta. Abre la hoja de tres opciones grandes con ícono de color: «Tengo poco tiempo», «Entreno en casa» y «Necesito descansar». Cada una hace lo que ya hace hoy.
5. **«Tu semana»:** siete cuadros de 40 px con la letra del día debajo.
   - Menta con ✓: hecho.
   - Rosa con «HOY»: lo que toca hoy.
   - Borde punteado: se pasó sin hacer.
   - Oscuro: descanso.

   A la derecha, «2 de 3 hechos».
6. **Dos accesos** del mismo tamaño: «Anota lo que comiste», que lleva a Comer, y «Tu moai · N piedras», que lleva a Yo.

**Fuera de Hoy:**
- «Un minuto con tu coach»;
- la pregunta del día y los mitos (pasan a Comer, junto al plato que corresponde: bloque 3);
- la línea del coach;
- cualquier tarjeta que no esté en la captura.

**Los otros estados** usan la misma estructura:
- **Descanso:** el héroe dice «Hoy descansas», con el próximo entreno y «Entrenar hoy de todas formas» si hay una sesión atrasada.
- **Ya entrenó:** el héroe muestra el cierre descriptivo y la piedra que sumó.
- **Regreso:** la pantalla de regreso de v6 va dentro del héroe.

Haz una captura de cada estado.

### Bloque 3 — Comer (`2_Comer.png` y `3_Armar_almuerzo.png`)

**Comer, de arriba abajo:**

1. **«¿Qué comiste?»** grande.
2. **Buscador claro** (fondo `--texto`, letra oscura), con «Ej.: encebollado, bolón mixto…». Busca en todo el catálogo. Si no lo encuentra, aparece la tarjeta del coach de v6 (por partes, el más parecido o guardar sin cifras).
3. **«Armar mi almuerzo»,** tarjeta grande en `--sol` con el dibujo del plato, «Sopa, segundo y bebida, como lo comiste» y la flecha.
4. **«Lo de siempre»:** fila horizontal, sin barra de desplazamiento visible, con los últimos platos de la persona (nombre y «Ayer», «Jueves»…). Un toque abre el plato para registrarlo igual. Sin historial, la fila no aparece.
5. **«Platos de aquí»:** cuadrícula de 3 columnas con dibujo y nombre, los 6 más usados, y «Ver todos los platos». **Ningún plato lleva etiqueta de momento ni de lugar.**

**Lo que se quita del catálogo y de la interfaz:**
- Elimina las etiquetas «Almuerzo en la oficina», «Almuerzo · fin de semana», «Desayuno» y «Fin de semana» en `packages/content/src/nutrition/curation.ts` y donde se muestren. Si el código necesita una categoría interna, que no se vea.
- Elimina el modo «Almuerzo ejecutivo» de `FoodGuide.tsx` y su tarjeta «Sopa + segundo + jugo · Pollo / Carne / Chuleta».

**Armar mi almuerzo:**
- Tres grupos numerados: **1 Sopa**, **2 Segundo** y **3 Bebida**. Cada uno con chips de los platos del catálogo de esa clase, más «Sin sopa» o «Sin bebida» y «Otra» u «Otro», que abre el buscador y «Armar por partes».
- Arriba, el resumen («Caldo de bolas + Seco de chivo + Jugo sin azúcar») con el plato dibujado en tres partes que cambian con la elección.
- Abajo, el botón rosa «Guardar almuerzo».
- **Cualquier combinación es válida:** caldo de bolas con seco de chivo, o caldo de patas con guatita.
- El total se calcula sumando las partes reales, con las reglas de v6: no hay total sin decir qué falta.
- Las sopas y bebidas que falten en el catálogo (caldo de bolas, caldo de patas, locro, sopa de fideo, jugo sin azúcar, cola) entran pendientes de R-01.

**Los mitos** viven aquí: cuando la persona elige un plato con arroz, una línea con fondo `--sol` al 15 %, pegada al plato, dice: «¿Escuchaste que el arroz engorda? Depende de cuánto. Toca para ver». Una vez por mito, saltable.

**Las vistas Mano, Macros y Calorías** de v6 siguen, dentro del plato elegido, con el nuevo estilo.

### Bloque 4 — Yo (`4_Yo.png`)

1. **Encabezado:** «Tu moai» y, a la derecha, el chip «N de 8 piedras».
2. **Héroe:** el moai frontal del diseño (SVG copiado tal cual) **parado sobre su base**: 8 piedras en dos filas de 4, debajo de él y pegadas a él.
   - Puesta: menta con ✓.
   - La próxima: borde destacado.
   - Pendientes: punteadas.
   - Debajo, la línea «Cada cosa que haces es una piedra de tu base. Toca una.».
3. **Cada piedra es un botón.** Al tocarla, la tarjeta de abajo muestra:
   - **Puesta:** «PIEDRA PUESTA», el nombre y qué hizo la persona, con fecha dentro del texto. Por ejemplo: «Volviste el jueves después de dos días y empezaste con la versión corta».
   - **Pendiente:** «TU PRÓXIMA PIEDRA» o «PENDIENTE», el nombre, qué falta («Te faltan 2. El próximo es hoy: día de torso») y el botón rosa que lleva a hacerlo.

   Al abrir Yo, la tarjeta muestra la próxima piedra.
4. **Tres accesos:** «Medidas y meta», «Mi semana» (mover días, de v6) y «Ajustes y datos». En «Ajustes y datos» viven Perfil, Privacidad y datos, Instalar Ahú, Acerca de Ahú y Cerrar sesión.

**Lo que v6 dejó a medias y se termina aquí:**
- La lista con «· 3 de diciembre» y «por ganar» desaparece.
- «Un día difícil» llega solo si, después de usar «Hoy no puedo así», la persona hace la versión corta ese día o vuelve al día siguiente.
- Ninguna piedra se quita.

### Bloque 5 — Medidas y meta (`5_Medidas_y_meta.png`)

1. **Línea de perfil:** «Hombre · 170 cm · cambiar». El sexo y la estatura salen del perfil. Si faltan, se piden aquí una vez y se guardan.
2. **Tres medidas grandes con − y +:**
   - **Hombre:** peso, cintura y cuello.
   - **Mujer:** peso, cintura, cuello y cadera, en una segunda fila.
   - **Nunca se muestra «cadera (mujeres)» a un hombre,** ni etiquetas con «(opcional)» entre paréntesis.
3. **Grasa corporal estimada:** el anillo y «≈ 21 %», calculados en vivo con la fórmula de la Marina en cuanto están los datos.
   - Si falta uno, la tarjeta dice cuál y lleva al campo: «Para estimarla falta tu cuello».
   - Debajo, «Con cinta métrica puede variar unos puntos».
   - En protección D10 y en modo sin cifras, esta tarjeta no aparece.
4. **«Tu meta · TÚ LA ELIGES»,** disponible desde el primer día, sin esperar la revisión.
   - Tres opciones: «Bajar grasa», «Mantener» y «Ganar fuerza», con la frase que calcula el motor (ritmo sano y primer hito).
   - Quita el bloqueo `first_review` de `packages/content/src/weekly.ts` y de la API. Si no hay punto de partida, la primera medida guardada lo es.
   - Los límites de salud de hoy (índice de masa corporal, grasa mínima, mayores de 18) no cambian.
5. **«Guardar medidas»** en rosa y, debajo, «Tu historial: 91 kg el 5 de diciembre», que abre el historial.
6. **El punto de partida y el check-in del mismo día no se duplican:** si se guardan el mismo día, se muestran como una sola medida.

### Bloque 6 — Coach (`6_Coach.png`)

1. **Una conversación nueva cada día de Guayaquil.**
   - Arriba, la fecha y «Coach», con el botón «Anteriores» (lista de días, cada uno se abre en solo lectura).
   - La memoria del coach no se borra: lo que cambia es el lienzo.
2. **Primero va el moai pequeño y el saludo con memoria de v6,** grande y centrado: «Hola, Guillermo. ¿Cómo siguen las piernas después del jueves?».
3. **«O empieza por aquí»:** cuatro atajos en cuadrícula de 2 × 2, con un cuadro de color cada uno.
   - Salen del estado del día: poco tiempo, una molestia abierta, mover días y algo que comió fuera de lo normal.
   - Al tocar uno, se envía como mensaje.
   - Desaparecen en cuanto empieza la conversación.
4. **Las respuestas del coach con acción** llevan el botón rosa dentro de la burbuja, como en v6.
5. **El aviso de IA se muestra una sola vez:** en la activación del coach. Después vive solo en Privacidad. Fuera de la pantalla de Coach: «Coach de muestra», el pie repetido y la presentación.
6. **El campo de escribir** es una píldora oscura con el botón menta de enviar.

### Bloque 7 — Pantallas que heredan el estilo

Sesión, onboarding, revisión del domingo, «Tu primera semana», Platos y Privacidad no cambian de estructura en v7. Toman los tokens, la tipografía, las tarjetas, los chips y el botón principal del sistema visual. Revisa cada una a 390 y 360 px y corrige lo que se vea de otra app (campos del navegador, grises sin contraste, botones de otro tamaño). Deja sus capturas en `docs/diseno/v7/resultado/`.

---

## 4. Cómo sabremos que v7 está terminado

- Las seis pantallas, comparadas con sus capturas, coinciden en orden, colores, tamaños, textos y dibujos.
- Hoy no tiene mitos ni tarjetas fuera del diseño.
- Comer no tiene almuerzo ejecutivo ni etiquetas de momento o lugar, y «Armar mi almuerzo» acepta cualquier combinación de sopa, segundo y bebida.
- El moai está sobre sus piedras, cada piedra se toca y la pendiente lleva a la acción.
- Un hombre nunca ve «cadera», la grasa corporal aparece con sus datos o dice cuál falta, y la meta se define desde el primer día.
- Coach abre limpio cada día, sin aviso repetido y con las conversaciones anteriores a un toque.
- `docs/AVANCE.md` explica cómo probar cada bloque en la vista previa, con los toques exactos, y enlaza las capturas del resultado.
