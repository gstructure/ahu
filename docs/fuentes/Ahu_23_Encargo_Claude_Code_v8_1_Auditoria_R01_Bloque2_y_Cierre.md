# AHÚ 23 — ENCARGO PARA CLAUDE CODE v8.1
## Auditoría R-01, bloque 2 (seguridad, entrenamiento y conteo) y cierre de todo lo pendiente

**Repositorio:** `gstructure/ahu`, rama base `main` (último commit revisado: `b6823a0`, v8 bloque 1)
**Fecha:** 6 de diciembre de 2026
**Fuente:** «Informe de Auditoría Técnica (Bloque 2): Seguridad, Entrenamiento y Motor de Conteo», del Revisor externo R-01, 6 de diciembre de 2026.

**Adjunto obligatorio:** `auditoria_seguridad_entrenamiento_conteo_r01.md`. Cópialo a `docs/fuentes/R01_auditoria_bloque2_2026-12-06.md`. En el repositorio, el autor se cita siempre como «Revisor externo R-01».

---

## 0. Orden y reglas

1. **Los bloques 1 y 2 de este encargo son urgentes de seguridad.** Termina el bloque de v8 que tengas abierto, fusiónalo y haz estos dos antes de seguir con v8. El resto (bloques 3 a 6) va después de terminar v8.
2. **No preguntes nada.** Una rama `v8-1-<bloque>` y un PR por bloque. Fusiona con todas las pruebas en verde (`test`, `typecheck`, `lint:lang`, `review:nutrition`, `d10:eval`, e2e).
3. **Los textos de seguridad nuevos se escriben tal como los da R-01.** No se reescriben en la voz del coach.
4. **El diseño no cambia.** Solo cambian textos, reglas y contenido dentro de las pantallas existentes, más dos dibujos nuevos de ejercicio.
5. **Meta del fundador: no volver a ver «pendiente».** Al terminar, cada fila de cada `docs/REVISION_*.md` queda en uno de dos estados:
   - **Aprobado:** con fecha y referencia al informe de R-01.
   - **Esperando a una persona:** con nombre, acción concreta y dónde está el material listo.

   **«Pendiente» sin dueño queda prohibido.** Una prueba falla si encuentra una fila así.

---

## 1. Lo que aprueba R-01 y se marca aprobado (6 de diciembre de 2026)

Cambia el estado a **aprobado** en los documentos de revisión y en el código (`status: "approved"`):

- **Textos base de seguridad:** `urgent_generic`, `support_only`, `clarify`, `training_pain`, `paused_mode`.
- **`urgent_self_harm` v2.** Reemplaza a la v1 desde ya.
- **Recursos:** `wa.me` y `tel:` juntos para Aquí Estoy Chat.
- **Motor de conteo `ENERGY`:** ratificado (Mifflin-St Jeor, factores de 1,30 a 1,60, déficit, pisos, proteína y grasa).
- **Ejercicios:** `AHU-E14` (con bloqueo en A0 y confirmación), `E16`, `E17`, `E18`, `E21`, `E22`, `E24`, `E25` y `E26`.
- **Toda la auditoría del bloque 1** (nutrición y conocimiento), con los estados que dejó la v7.3.

---

## 2. Bloques de trabajo

### Bloque 1 — Urgente: ejercicios que pueden lastimar

1. **Retira `AHU-E19`, el remo invertido bajo una mesa,** de `packages/content/src/index.ts`, `sheets.ts`, las fichas y todo plan, y migra los planes guardados que lo usen. Reemplázalo con dos ejercicios nuevos:
   - **`AHU-E27` · Remo con toalla en la puerta:** la toalla, anudada, pasa por encima de una puerta cerrada y se tira hacia el lado al que cierra la puerta, nunca al que abre. Ficha con preparación, indicaciones, errores comunes y dónde se siente, con el mismo formato que las demás. Advertencia en la preparación: «Tira siempre hacia el lado en que la puerta cierra contra el marco».
   - **`AHU-E28` · Remo a una mano con mochila:** inclinado, con la mano libre apoyada en una silla o cama, y una mochila o botellón de agua como peso.

   El motor elige E28 por defecto en casa y E27 solo si la persona marcó que tiene una puerta firme.
2. **Dos dibujos SVG para cada ejercicio nuevo,** con el estilo de v6 (inicio y final, músculo resaltado). Nacen esperando la revisión visual de R-01, como los demás (bloque 6).
3. **`AHU-E15` (fondos):**
   - la ficha limita la bajada a unos 90° de codo («Baja hasta que tus codos formen un ángulo recto; no más»);
   - cualquier molestia de hombro en la sesión o en «Algo me duele» ofrece automáticamente `AHU-E23` (press cerrado con mancuernas).
4. **`AHU-E20` (peso muerto rumano):** la ficha insiste en:
   - la bisagra de cadera: cadera hacia atrás, rodillas un poco flojas, mancuernas pegadas a los muslos;
   - «detén la bajada cuando tu cadera deje de ir hacia atrás, antes de que la espalda se redondee».
5. **Pruebas:**
   - ningún plan contiene E19;
   - E15 cambia a E23 ante una molestia de hombro;
   - las fichas de E15, E20, E27 y E28 contienen las frases de seguridad.

### Bloque 2 — Urgente: señales de seguridad

1. **Control de la comida por la pareja = violencia directa.** En `packages/engine/src/protection.ts`, frases donde la pareja controla o prohíbe comer («mi esposo / mi esposa / mi pareja / mi novio no me deja comer», «me quita la comida», «me controla lo que como», «me pesa a la fuerza») activan **`support_violence` directamente**, sin pedir aclaración. Las frases ambiguas sin pareja ni control («no me dejan comer postre») siguen en aclaración. Actualiza el manual del coach (§9), el caso de evaluación T34 y el banco ciego.
2. **`support_violence`** suma la nota de R-01: «Si compartes tu teléfono o no puedes hablar por voz, puedes escribir por mensaje cuando estés a salvo».
3. **La apertura de `urgent_self_harm_passive`** cambia a: «Gracias por decírmelo; cargar con ese peso y ese agotamiento es muy duro, y no tienes que atravesarlo sin apoyo. Habla ahora con alguien…» (sigue igual desde ahí).
4. **Triaje de «Algo me duele» en tres niveles** (cambia la v6):
   - **Emergencia, pantalla 911:** solo «Fuerte, de golpe o con otros síntomas». La opción muestra ejemplos: dolor de pecho, falta de aire, mareo o desmayo, hormigueo o pérdida de fuerza en un brazo o una pierna.
   - **Que lo vea un médico pronto, sin 911:** «Con hinchazón», sobre todo si apareció rápido, la articulación se traba o no puedes apoyar peso. Se saca el ejercicio, se bloquea su progresión y el texto dice «Que te lo revise un médico en los próximos días antes de volver a hacer este ejercicio».
   - **Pausa y observar de 48 a 72 horas:** «Punzante o pellizco» y «En una articulación», sin hinchazón y pudiendo moverla. Se saca el ejercicio por esa sesión, se ofrece el equivalente y se pregunta por la molestia en el próximo saludo.
   - Los textos de `training_pain` aprobados no cambian. Cambia solo el destino de cada respuesta.
   - **Pruebas e2e:** las tres rutas.
5. **Banco ciego (`d10:eval`)** suma frases de:
   - uso de fármacos para bajar de peso sin receta (laxantes, diuréticos, «pastillas chinas», «inyecciones para adelgazar» sin médico);
   - embarazo mencionado por chat cuando no se declaró en el onboarding.

   El embarazo mencionado por chat pausa el conteo y el plan de entreno y pide confirmar en «Yo › Ajustes y datos», como dice la regla del onboarding.

### Bloque 3 — Entrenamiento: progresión y división de días

1. **Doble progresión, en el orden correcto:**
   1. primero se suben 1 o 2 repeticiones dentro del rango, con buena técnica;
   2. cuando la persona llega al techo del rango en todas las series, sube el peso;
   3. solo si el salto de peso disponible es muy grande (más del 5 %, o del 10 % en mancuernas de 10 kg o menos), se suma una serie o se alarga la bajada.

   Corrige `packages/engine` y su documento, y suma pruebas.
2. **Nivel `I1`:**
   - la división «A: hombros y piernas / B: pecho, espalda y brazos» pasa a **Pierna y core / Torso** (pecho, espalda, hombros y brazos);
   - con 4 días, el orden alterna pierna y torso, de modo que nunca hay dos días de torso seguidos;
   - migra los planes guardados.
3. **Los nombres de los días** en Hoy y en Tu plan siguen saliendo del foco, como en v7: «Día de pierna», «Día de torso».

### Bloque 4 — Conteo: lactancia, salud renal y recálculo

1. **La exclusión dice «embarazo, posparto o lactancia»,** en el onboarding y en el motor. La lactancia apaga el conteo y la meta de déficit, igual que el embarazo, y Tu plan lo explica en una línea.
2. **En la pregunta «¿Cómo quieres ver tu comida?»** de v8, debajo de «Calorías y macros», va una línea de 13 px: «Estas referencias son para adultos sanos. Si tienes enfermedad de los riñones, diabetes con insulina u otra condición médica, sigue las metas de tu médico o nutricionista.». Se repite una vez en la tarjeta COMIDA de Tu plan.
3. **Las cuatro preguntas de salud del onboarding** suman, en la que corresponda, la opción «Tengo enfermedad de los riñones o uso insulina». Si se marca:
   - la meta de proteína no pasa de 0,8 g/kg;
   - se muestra la línea de arriba;
   - la persona sigue usando la app.
4. **Recálculo con cada peso nuevo.**
   - Cada vez que se guarda un peso, el motor recalcula la meta del día y el ritmo.
   - El primer hito no se muestra como fecha fija: «hacia fines de enero» pasa a «a este ritmo, en unas 8 semanas», y se recalcula.
   - Documenta en `energy.ts` que la regla de 7.700 kcal por kg es una aproximación que sobreestima la pérdida sostenida (Hall et al., 2011) y que por eso se recalcula.
5. **Con IMC de 35 o más,** el piso de grasa se calcula sobre el mismo peso ajustado que la proteína, con un tope práctico del 35 % de las kcal. Suma pruebas con 110, 125 y 135 kg.

### Bloque 5 — Protocolo del piloto y recursos

1. **Redacta `docs/PILOTO_RESPONSABLE.md`** con los tres puntos de R-01:
   - **Límite no clínico:** quien usa `/admin/protection` no da contención ni evalúa; solo gestiona la reversión de D10 a pedido de la persona o con autorización profesional.
   - **Sin falsa expectativa de monitoreo:** nadie lee el chat en tiempo real ni despacha ayuda. Esto también va, en una línea, en «Cómo cuidamos lo que escribes».
   - **Privacidad, según la LOPDP de Ecuador:** acceso restringido a `/admin/protection`, registro de cada acceso (quién, cuándo y qué vio), retención mínima y borrado automático según la regla de datos sensibles.

   Implementa en código lo que corresponda: el registro de accesos y la retención. El documento queda listo para la revisión legal (bloque 6).
2. **Recursos de ayuda:** deja en `docs/RECURSOS_VERIFICACION.md` una tabla con cada número, qué opción del menú se espera y un espacio para fecha, hora y resultado de la llamada de prueba.
   - **Línea 171, opción 6:** cambia el horario a «todos los días, de 07:00 a 20:00», con la fuente del MSP.
   - **ECU 911:** queda aprobado.
   - **`1800 DELITO` y Aquí Estoy Chat:** quedan **esperando una llamada del fundador** (bloque 6). Mientras tanto, el texto de `1800 DELITO` dice «Fiscalía 1800 DELITO (335486)», sin número de opción.

### Bloque 6 — Cierre: un solo paquete para R-01 y una lista corta para el fundador

1. **Paquete final para R-01:** `docs/fuentes/para_R01/paquete_final.md`, con su versión en PDF. Reúne en un solo documento lo que R-01 dijo que revisaría para firmar todo:
   - el texto literal de cada mensaje de `packages/content/src/safety.ts`, con su id, cuándo se activa y su estado;
   - los dibujos de los 28 ejercicios (26 más E27 y E28), en hojas de contacto con el nombre y la ficha de cada uno;
   - la exportación de la base nutricional que dejó la v7.3;
   - las cifras de la mano y de «Tu plato, con tu mano».

   Al lado de cada elemento: «Aprobado» / «Cambiar: ______», para que R-01 responda en una sola pasada.
2. **Cuando R-01 devuelva el paquete,** un comando (`pnpm r01:aplicar <archivo>`) lee sus marcas y cambia los estados a aprobado. Lo que diga «Cambiar» queda como tarea con su texto. Documenta cómo usarlo en `docs/AVANCE.md`.
3. **La única lista del fundador** queda al inicio de `docs/AVANCE.md`, con un máximo de cinco líneas, cada una con lo que hay que hacer y dónde está el material:
   1. enviar el paquete final a R-01 y recibirlo de vuelta;
   2. hacer las llamadas de prueba a `1800 DELITO` y a Aquí Estoy Chat, y anotar el resultado en `docs/RECURSOS_VERIFICACION.md`;
   3. pedir la revisión legal de `docs/PILOTO_RESPONSABLE.md` y del consentimiento;
   4. medir la porción de proteína del almuerzo ejecutivo en comedores;
   5. dar la voz a las fichas nuevas y a las cinco frases de refuerzo.

   Todo lo demás se cierra en código o queda aprobado.

---

## 3. Terminado cuando

- E19 no existe en ningún plan, E27 y E28 tienen ficha y dibujos, y E15 y E20 tienen sus límites de seguridad.
- «Mi esposo no me deja comer» activa `support_violence` sin aclaración.
- «Algo me duele» tiene tres rutas y solo «fuerte, de golpe o con otros síntomas» llega al 911.
- La progresión sube repeticiones antes que series, e I1 es pierna y torso.
- La lactancia y la salud renal están cubiertas, y la meta se recalcula con cada peso.
- `docs/PILOTO_RESPONSABLE.md`, `docs/RECURSOS_VERIFICACION.md` y el paquete final para R-01 existen.
- Ninguna fila de revisión dice «pendiente» sin dueño, y la lista del fundador tiene cinco líneas como máximo.
