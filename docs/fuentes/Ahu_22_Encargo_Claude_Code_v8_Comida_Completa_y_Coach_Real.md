# AHÚ 22 — ENCARGO PARA CLAUDE CODE v8
## Comer cierra el ciclo: tu meta, tu día, tu plan y un coach real

**Repositorio:** `gstructure/ahu`, rama base `main` (revisado: `1328208`, v7.3 bloque 3)
**Fecha:** 6 de diciembre de 2026
**Diseño aprobado por el fundador:** lienzo «Ahú — Rediseño visual v7», pantallas 3, 8 y la tercera fila completa (10 a 14) (https://claude.ai/artifact/Ap32x2JwwAPXyZf6Lsx62a)

**Antes de empezar:** termina los bloques 4 y 5 de la v7.3 (fichas nuevas y pendientes de R-01). Después sigue con este encargo.

**Adjunto obligatorio:** `Ahu_22b_capturas/`. Cópialo a `docs/diseno/v8/`. Trae siete capturas a 390 × 844, que son el contrato visual, y el código de cada pantalla, de donde salen medidas, textos y dibujos:

- `3_Armar_mi_comida.png`
- `8_Registrar_un_plato.png`
- `10_Hoy_con_tu_comida.png`
- `11_Comer_tu_dia.png`
- `12_Plato_anotado.png`
- `13_Tu_plan.png`
- `14_Activar_el_coach.png`

**Reglas de siempre (encargo v7, sección 0):**
- no reinterpretes y no preguntes; si algo choca con seguridad, gana la regla y lo anotas;
- una rama `v8-<bloque>` y un PR por bloque;
- capturas del resultado a 390 × 844 y 360 × 640 al lado de las del diseño;
- terminado = no se distingue del diseño, salvo los datos reales.

---

## 1. Lo que vio el fundador (6 de diciembre, en getahu.app)

1. **El coach repite «Cuéntame un poco más, Guillermo. ¿Es sobre la sesión de hoy…?»** a «Hola», a «Solo quería saludar» y a «¿Es todo lo que sabes decir?». El relevo al modelo real no está desplegado, así que todo lo responde el respaldo, y el respaldo tiene una sola frase para lo que no reconoce. `docs/AVANCE.md` deja el redespliegue como tarea del fundador, por terminal. **El fundador no usa terminal.**
2. **Guardó un almuerzo** (caldo de patas, arroz con menestra y cola) **y no aparece en ningún lado.** No ve las calorías que comió, ni cuánto necesita al día, ni cómo afecta su día. Solo recibió «una comida no determina tu día».
3. **No sabe para qué sirvieron las preguntas del onboarding:** el único plan visible es el de entreno.
4. **El arroz con menestra no le dejó quitar la carne.**
5. **Solo se puede armar el almuerzo;** no hay desayuno, merienda ni lo que se pica entre comidas.
6. **Antes de usar el coach,** un aviso largo le explica que usa Claude a través de Amazon Bedrock.

---

## 2. Decisiones ya tomadas (no se reabren)

| Tema | Se decide |
| --- | --- |
| **Ver la comida** | El onboarding pregunta **«¿Cómo quieres ver tu comida?»** con dos opciones: **«Calorías y macros» (marcada por defecto)** y «Con mi mano». Se puede cambiar en «Yo › Ajustes y datos». |
| **Protección** | En protección D10, o si el cribado de comida del onboarding da señal, **nunca hay cifras**, sea cual sea la elección. La persona ve la mano, y la meta del día se muestra en palmas y puños, no en kcal. Esta regla manda sobre todo lo demás. |
| **Meta diaria** | Sale del motor de energía (`energy.ts`, aprobado por R-01 el 6 de diciembre de 2026): energía y proteína diarias según peso, estatura, edad, sexo, días de entreno y meta. Grasa y carbohidrato se reparten del resto con la regla que ya tiene el motor. Si falta un dato, se pide una vez en Medidas y meta. |
| **Momentos de comida** | Desayuno, Almuerzo, Merienda y Piqueo. Se guardan con el momento. |
| **Aviso del coach** | Una sola pantalla con una frase y el botón (`14_Activar_el_coach.png`). Qué modelo se usa, quién procesa los datos y por cuánto tiempo vive en «Cómo cuidamos lo que escribes» (Privacidad). El consentimiento sigue registrándose igual. |
| **Coach real** | Se despliega solo desde GitHub, sin terminal. El fundador hace como mucho un paso único en una web, con instrucciones de una pantalla. |

---

## 3. Bloques de trabajo (en este orden)

### Bloque 1 — Coach real, sin terminal, y un respaldo que no se repite

1. **Despliegue automático del relevo:**
   - Crea `.github/workflows/coach.yml`. Despliega `coach-preview` con el rol OIDC que ya usa `desplegar.yml` (`ahu-github-deploy`).
   - Se ejecuta en cada push a `main` que toque `infra/bin/coach-preview.ts`, `apps/api/src/llm.ts`, `packages/content/src/coach.ts` o el contrato del coach, y también a mano con «Run workflow».
   - Al terminar, escribe la dirección del relevo donde la lee la vista previa (variable de Amplify `VITE_COACH_RELAY_URL`) y vuelve a construir la vista previa.
   - **Si falta algo de AWS** (rol, variable, acceso al modelo en Bedrock), el workflow falla con un mensaje en español claro. `docs/AVANCE.md` explica el único paso que le toca al fundador, en una lista de 3 líneas como máximo, con la pantalla exacta de AWS o GitHub donde hacerlo.
   - Nada de eso queda en el código.
2. **El respaldo nunca repite la misma frase dos veces seguidas en una conversación.**
   - Cada respuesta genérica tiene al menos 4 variantes, y se elige una que no se haya dicho en los últimos 5 turnos.
   - **Saludos y charla breve** («hola», «buenas», «solo quería saludar», «gracias», «jaja») tienen su propia respuesta: un saludo con el nombre y, si hay algo abierto, la pregunta de memoria de v6. Por ejemplo: «Hola, Guillermo. Hoy toca torso; si quieres, lo vemos juntos».
   - **Si la persona señala la repetición** («¿es todo lo que sabes decir?», «otra vez lo mismo»), el respaldo reconoce el límite en una línea y ofrece los atajos: «Tienes razón, ahí me repetí. ¿Te ayudo con tu entreno de hoy, con lo que comiste o con tu semana?», con tres botones.
3. **El respaldo nunca muestra que es un respaldo:** sin «coach de muestra» ni «modo de prueba» a la vista.
4. **Pruebas:**
   - diez mensajes seguidos sin reconocer, sin dos respuestas iguales seguidas;
   - saludos;
   - el reclamo por repetición;
   - el workflow en modo de prueba (sin desplegar), validando que encuentra rol y variables o falla con el mensaje claro.
5. **Pantalla de activación** (`14_Activar_el_coach.png`):
   - el moai, «Tu coach», la frase «Te ayuda con tu entreno, tu comida y los días difíciles. Usa inteligencia artificial y no reemplaza a un profesional de salud.»;
   - el botón «Hablar con mi coach»;
   - el enlace «Cómo cuidamos lo que escribes».

   Fuera: el nombre del modelo, Amazon, Bedrock y cualquier explicación técnica. Revisa que el registro de consentimiento siga cumpliendo `NO_NEGOCIABLES.md` y anota cualquier ajuste.

### Bloque 2 — Tu meta del día y tu registro del día

1. **Registro diario en el servidor:**
   - cada comida guardada tiene fecha de Guayaquil, momento, partes, kcal, P, C y G;
   - el total del día es la suma, con las reglas de v6 (no hay total sin decir qué falta) y de v7.3 (nada que se come vale 0);
   - las comidas se pueden editar y borrar.
2. **Hoy (`10_Hoy_con_tu_comida.png`):** la tarjeta «TU COMIDA DE HOY» reemplaza los dos accesos de abajo:
   - el anillo amarillo con el avance;
   - «780 de 1.950 kcal»;
   - «Proteína 32 de 150 g · Desayuno y almuerzo»;
   - la flecha que lleva a Comer.

   Sin comidas, dice «0 de 1.950 kcal · Anota tu primera comida». En modo mano, «2 de 5 palmas de proteína hoy», sin kcal. El acceso al moai queda en la pestaña Yo.
3. **Comer (`11_Comer_tu_dia.png`)** pasa a ser el día:
   - «Tu comida de hoy»;
   - la tarjeta con el anillo, «1.170 de 1.950 kcal · te quedan unas 780» y tres barras (proteína, carbohidrato y grasa: hecho de meta);
   - el buscador;
   - dos botones, «Armar mi comida» y «Ver platos»;
   - «Hoy anotaste», con cada comida (momento, hora, qué fue y kcal). Al tocar una, se abre Registrar un plato con esa comida, para editarla o borrarla.

   «Lo de siempre» y «Platos de aquí» viven ahora en «Ver platos». En modo mano, las barras son palmas, puños y pulgares.
4. **Plato anotado (`12_Plato_anotado.png`):** al guardar cualquier comida (desde un plato, desde «Armar mi comida» o desde el buscador) sube esta hoja:
   - el ✓, «Almuerzo anotado» y qué fue;
   - cuatro cuadros: kcal, proteína, carbohidrato y grasa de esa comida;
   - «Tu día», con la barra por comidas y «1.170 de 1.950 kcal»;
   - la línea: «Desayuno y almuerzo anotados. Te quedan unas 780 kcal y 98 g de proteína para lo que resta del día.»;
   - dos botones: «Ver mi día» en rosa y «Listo».

   **Nunca sugiere qué comer.** Si el día ya pasó la meta, la línea es neutra, sin culpa ni «compensar»: «Hoy llevas 2.150 de 1.950 kcal. Mañana sigue el plan normal.». En modo mano, todo en palmas y puños.
5. **La frase «Una comida no es la semana…»** solo aparece cuando la persona expresa culpa o «ya dañé el día», nunca como respuesta automática a guardar.

### Bloque 3 — Armar mi comida (`3_Armar_mi_comida.png`)

1. **Arriba, el selector de momento:** Desayuno, Almuerzo, Merienda, Piqueo. Se preselecciona según la hora de Guayaquil: antes de las 11, Desayuno; de 11 a 16, Almuerzo; de 16 a 22, Merienda; después, Piqueo.
2. **Grupos por momento,** según el diseño:
   - **Desayuno:** principal, bebida, algo más.
   - **Almuerzo:** sopa, segundo, bebida. La sopa cuenta como taza de entrada, como en v7.3.
   - **Merienda:** principal, acompañado de, bebida.
   - **Piqueo:** qué fue y bebida.

   Las opciones salen del catálogo, por clase de componente. Las que falten (tigrillo, colada, arroz con huevo, sánduche, galletas, té, café con leche) entran como provisionales, pendientes de R-01, con la regla de v7.3: nunca 0 kcal.
3. **El resumen de arriba** dice «Tu desayuno de hoy», «Tu almuerzo de hoy»… El botón dice «Guardar desayuno», «Guardar almuerzo»… y abre la hoja del bloque 2.
4. **La tarjeta grande de Comer** dice «Armar mi comida · Desayuno, almuerzo o merienda, como lo comiste».

### Bloque 4 — Quitar partes de un plato (`8_Registrar_un_plato.png`)

1. **Debajo del nombre del plato,** chips con sus partes («✓ albacora», «✓ yuca», «✓ curtido») y la línea «Toca para quitar lo que no comiste». Al tocar una, queda tachada y deja de sumar.
2. **Vale para todo plato compuesto:** catálogo, «Armar mi comida» y platos armados por partes. **Arroz con menestra sin carne** debe poder guardarse.
3. **Si se quitan todas las partes,** el botón de guardar se desactiva y dice «Elige al menos una parte».
4. **La tarjeta de la mano y la de números** se recalculan con lo que queda.

### Bloque 5 — Tu plan (`13_Tu_plan.png`)

1. **Pantalla nueva en «Yo › Tu plan».** El acceso va en Yo, en lugar de «Mi semana», que pasa a estar dentro de Tu plan.
2. **Cuatro tarjetas que muestran cómo se usaron las respuestas del onboarding:**
   - **ENTRENO:** días, duración real y lugar, con el porqué («Elegiste 3 días y 45 minutos, y vuelves después de un tiempo: empezamos con sesiones cortas que suben solas en dos semanas»).
   - **COMIDA:** energía y proteína diarias, con el porqué en una frase: peso, estatura, edad, días de entreno, gasto estimado y cuánto menos se come para la meta. En modo mano o en protección, la meta en palmas y puños, sin kcal.
   - **RITMO:** el ritmo de la meta y el primer hito, del motor.
   - **TU PUNTO DIFÍCIL:** lo que eligió en «¿Cuándo se te suele caer el plan?» y qué hace el plan por eso.
3. **Cada tarjeta lleva a donde se cambia:** Mi semana, Medidas y meta, o la pregunta del onboarding. Todas las cifras y frases salen del motor, no del texto.
4. **Después de aceptar el plan,** la pantalla «Tu semana está lista» tiene un enlace «Ver cómo armamos tu plan» hacia esta pantalla.

### Bloque 6 — Onboarding: cómo ver la comida

1. **Nueva pregunta,** después de los días y antes de las preguntas de salud: «¿Cómo quieres ver tu comida?», con dos tarjetas:
   - «Calorías y macros» (marcada por defecto), con la línea «Ves cuánto comes y cuánto te falta.»;
   - «Con mi mano», con la línea «Sin números: palmas y puños.».
2. **Si las preguntas de salud del cribado de comida dan señal,** se fuerza el modo mano sin decirlo como castigo, y Tu plan lo explica en una línea: «Por ahora vemos tu comida con la mano.».
3. **La elección se guarda** y la usan Hoy, Comer, Plato anotado, Registrar un plato y Tu plan.

---

## 4. Terminado cuando

- **En la vista previa,** el coach responde con el modelo real tras un push a `main`, sin que el fundador abra una terminal. Si el relevo falla, el respaldo nunca repite la misma frase dos veces seguidas y responde bien a «hola».
- **Al guardar un almuerzo** se ve lo que sumó y cómo va el día. Comer muestra «Hoy anotaste» con cada comida, y Hoy muestra «X de Y kcal».
- **Se puede armar desayuno, almuerzo, merienda y piqueo,** y guardar arroz con menestra sin carne.
- **Tu plan muestra la meta diaria y de dónde sale,** con los datos del onboarding.
- **Un usuario nuevo** ve sus calorías desde el primer día, salvo protección, donde nunca ve cifras.
- **La activación del coach** no menciona proveedores.
- **`docs/AVANCE.md`** explica cómo probar cada bloque con los toques exactos y enlaza las capturas del resultado.
