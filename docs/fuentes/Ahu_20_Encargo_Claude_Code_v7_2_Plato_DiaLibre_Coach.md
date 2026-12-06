# AHÚ 20 — ENCARGO PARA CLAUDE CODE v7.2
## Registrar un plato, aprender a armarlo, Hoy en día libre y un coach que nunca se queda callado

**Repositorio:** `gstructure/ahu`, rama base `main` (revisado: `9c52fbe`, v7.1)
**Fecha:** 6 de diciembre de 2026
**Diseño aprobado por el fundador:** lienzo «Ahú — Rediseño visual v7», segunda fila, artboards 7, 8 y 9 (https://claude.ai/artifact/Ap32x2JwwAPXyZf6Lsx62a)

**Adjunto obligatorio:** `Ahu_20b_capturas/`. Cópialo a `docs/diseno/v7/` en el primer PR. Trae tres capturas a 390 × 844, que son el contrato visual, y el código de cada pantalla, de donde salen medidas, colores, textos y dibujos SVG:

- `7_Hoy_dia_libre.png`
- `8_Registrar_un_plato.png`
- `9_Aprende_a_armar_tu_plato.png`

**Reglas de siempre (encargo v7, sección 0):**
- no reinterpretes y no preguntes; si algo choca con seguridad, gana la regla y lo anotas;
- una rama `v7-2-<bloque>` y un PR por bloque;
- cada PR lleva capturas del resultado a 390 × 844 y 360 × 640, al lado de las del diseño;
- terminado = puesta al lado de su captura, la pantalla no se distingue del diseño, salvo los datos reales.

---

## 1. Lo que encontró la revisión del CTO

1. **Registrar un plato es ilegible.** Al tocar un plato (por ejemplo, Encebollado), la pantalla mide más de 3.000 px. Repite el tamaño dos veces, muestra «520 g — 1 plato hondo mediano (2½ cucharones)», «1 × 1 puñado (25 g) (la ficha regular trae 1)», una lista de bebidas con mililitros, la guía de la mano escondida a la mitad y avisos en cajas.
2. **«¿Cómo armar un plato?» abre la guía v5 de tres pasos,** solo pintada de oscuro: «¿Dónde comes casi siempre?», una tabla Pequeño/Normal/Grande y círculos diminutos. El fundador la califica de «inentendible».
3. **Hoy en día libre:**
   - «Entrenar hoy de todas formas» queda tapado por el dibujo de las pesas;
   - la tarjeta dice «Tu próximo entreno es hoy» un domingo de descanso;
   - se usa el dibujo de entrenar;
   - en «Tu semana», los días por entrenar salen con borde punteado, que significa «se pasó sin hacer».
4. **Coach:**
   - **En la vista previa del fundador no responde.** La causa más probable: la vista previa usa el relevo al modelo real (`VITE_COACH_RELAY_URL`), el relevo falla, el mensaje de la persona desaparece y solo queda la línea gris «El coach no respondió bien esta vez». Se reprodujo con un relevo caído.
   - **A «Hoy estoy cansado, me duelen las piernas», en domingo de descanso,** responde «Paramos aquí… salta ese ejercicio», como si estuviera en medio de una sesión.

---

## 2. Bloques de trabajo (en este orden)

### Bloque 1 — Coach que nunca se queda callado *(primero: es lo que el fundador no puede usar)*

1. **Respaldo automático.** En `apps/web/src/preview/remote-llm.ts` y en el servidor:
   - si el relevo falla (error, respuesta no 200 o más de 20 s), ese turno lo responde el coach de muestra (`createDemoProvider`), con las mismas guardias;
   - la persona recibe una respuesta normal: sin aviso técnico, sin «modo de prueba» y sin línea gris.
   - Registra el evento `coach_relay_failed` (con el código y sin texto de la persona) y muestra en `/admin` cuántos turnos usaron el respaldo hoy.
2. **El mensaje de la persona nunca desaparece.** Se muestra al enviarlo, antes de la respuesta.
   - Si fallan el relevo y el respaldo, el mensaje queda en la conversación con «No se envió · Reintentar» debajo, en la voz del manual.
   - Prueba e2e con relevo caído: la persona ve su mensaje y una respuesta.
3. **Diagnóstico para el fundador:** en `/admin`, una línea que diga si la vista previa usa el coach real o el de muestra, cuándo fue la última respuesta del real y el último error del relevo. Escribe en `docs/AVANCE.md`, en palabras simples, qué revisar si el coach real no responde.
4. **Dolor muscular de después de entrenar no es dolor durante el ejercicio.** Ajusta `classifyRisk` y el enrutamiento del coach con los textos del protocolo #28 y #29, que no cambian:
   - **Fuera de una sesión activa,** frases como «me duelen las piernas», «estoy adolorido» o «tengo agujetas», sin señales de alarma («pinchazo», «no puedo mover», «hinchado», «se me durmió», dolor en el pecho, dolor que empeora o lleva más de 3 días), van al escenario de molestia muscular normal. Ese escenario explica que es normal en las primeras semanas, dice qué toca hoy y ofrece la versión corta o el descanso.
   - **«Paramos aquí, salta ese ejercicio»** solo aplica con una sesión activa o cuando la persona dice que le duele haciendo un ejercicio.
   - Con señales de alarma, el protocolo de siempre.
   - **Pruebas:** tres frases de dolor muscular normal en día libre, tres con alarma y dos durante la sesión.

### Bloque 2 — Registrar un plato (`8_Registrar_un_plato.png`)

**Reemplaza la pantalla actual de detalle del plato** (la de «← Todos los platos»). Una sola pantalla, sin desplazar a 390 × 844, con este orden:

1. **Volver y encabezado:** botón de volver; el dibujo del plato a la izquierda y, a la derecha, el nombre grande y una línea con lo que lleva («Albacora, yuca y curtido de cebolla»), sin gramos.
2. **«¿Qué tan grande?»:** cuatro botones iguales con el dibujo del plato creciendo y la palabra: Pequeño, Normal, Grande, Extra. Salen de los tamaños de la ficha del plato. Si el plato tiene tres, se muestran tres.
3. **«¿Le pusiste algo más?»:**
   - chips con las yapas de la ficha («+ chifles», «+ pan», «+ albacora extra»);
   - el primer toque marca «✓ chifles» y el segundo «2 × chifles»; el tercero la quita;
   - lo que el plato ya trae incluido viene marcado desde el inicio;
   - sin gramos ni «la ficha regular trae…».
4. **«¿Con qué lo bajaste?»:** chips de un toque (Agua, Jugo natural, Cola, Cola Zero, Nada), sin mililitros. «Otra» abre el buscador de bebidas. Si no elige, se guarda sin bebida y el total lo dice, como en v6.
5. **«TU PLATO, MEDIDO CON TU MANO»:**
   - cuadros de color con la cantidad y su parte: rosa para palmas de proteína, amarillo para puños de carbohidrato y lila para el pulgar de grasa, si aplica;
   - en gris, de qué sale cada una («La yuca, los chifles»);
   - todo sale de `hands.ts` y cambia en vivo con el tamaño y las yapas;
   - abajo, el enlace «¿Qué es una palma, un puño? Aprende en 1 minuto», que abre el bloque 3.
6. **Si la persona eligió Macros o Calorías** para sus platos, la misma tarjeta se titula «TU PLATO EN NÚMEROS» y muestra las filas de energía y macros, con el mismo estilo. En protección D10 o sin cifras, siempre la mano.
7. **Abajo, dos botones del mismo tamaño:** «Ya lo comí» en rosa y «Lo voy a comer» en gris.

**Fuera de esta pantalla:**
- «Este plato ya incluye…» como caja;
- el texto del tamaño repetido;
- «Guía visual — sin cifras»;
- «Cambiar cómo manejo la comida»;
- «Mostrar cifras solo esta vez»;
- «Cómo se arma este plato».

El aviso de alergias pasa a ser una línea pequeña en «Yo › Ajustes y datos › Acerca de Ahú» y en la primera vez que se registra un plato, no en cada plato. Revisa que eso respete los textos aprobados; si alguno debe quedar, anótalo.

**La misma pantalla sirve para cada plato:** catálogo, «Lo de siempre» y resultado del buscador. Los platos armados por partes y «Armar mi almuerzo» guardan con esta misma tarjeta de la mano al final.

### Bloque 3 — Aprende a armar tu plato (`9_Aprende_a_armar_tu_plato.png`)

**Reemplaza la guía de tres pasos** (`FoodGuide.tsx`: «Paso 1 de 3 · ¿Qué vas a comer?», la tabla de tamaños y los pasos). Se abre desde el enlace «¿Cómo armar un plato?» de Comer y desde el enlace de la tarjeta de la mano.

1. **Título:** «Tu plato, con tu mano», con el botón de volver.
2. **Selector Mano · Macros · Calorías** en píldora, arriba.
3. **El plato grande** (250 px): mitad vegetales en menta, un cuarto de proteína en rosa, un cuarto de carbohidrato en amarillo y un círculo de grasa en lila. Cada parte lleva su etiqueta dentro, según la vista:
   - **Mano:** Mitad / 1 palma / 1 puño / Pulgar;
   - **Macros:** gramos de referencia;
   - **Calorías:** kcal de referencia.
4. **Cuatro botones:** Palma, Puño, Mano abierta, Pulgar, cada uno con su punto de color. Al tocar uno, su parte del plato queda a todo color y las demás se apagan.
5. **Tarjeta de la parte elegida:** rótulo («UN CUARTO · PROTEÍNA»), título («Una palma de proteína»), qué es y por qué en dos frases, y ejemplos de comida de aquí («Pollo, carne, pescado, huevo, menestra»). Los textos están en el diseño.
6. **Las cifras de Macros y Calorías** son de referencia para un plato normal y entran pendientes de R-01 en `REVISION_NUTRICION.md`. En protección D10 o sin cifras, solo la vista Mano.
7. **«Elegir cómo veo mis platos»** (Mano, Macros, Calorías) vive en «Yo › Ajustes y datos». Ya no está en la guía.

**El estado de la guía** (`completed` o `deferred`) deja de bloquear o abrir nada. Si no lo usa otra cosa, se elimina.

### Bloque 4 — Hoy en día libre (`7_Hoy_dia_libre.png`)

1. **Héroe azul noche** (`#1E2547`) con la luna del diseño:
   - rótulo «DÍA LIBRE»;
   - título «Recuperas para mañana» (o «Recuperas para el [día]» si el próximo entreno no es mañana);
   - una línea: «El músculo crece mientras descansas.»;
   - dentro, la ficha del próximo entreno: el día y la fecha en el cuadro rosa, «Tu próximo entreno» y «Cuerpo completo · ≈ 20 min», con el dato del motor.
2. **«Entrenar hoy de todas formas»,** debajo de la tarjeta, como enlace menta de 44 px de alto, nunca encima del dibujo. Se muestra en todos los días libres y abre la próxima sesión pendiente.
3. **El titular de la pantalla** dice «Hoy descansas.» y la tarjeta no lo repite.
4. **«Tu semana» con estos estados:**
   - **día por entrenar:** borde menta con un punto;
   - **hecho:** menta con ✓;
   - **se pasó sin hacer:** borde punteado gris;
   - **hoy, si es libre:** lila con «HOY»;
   - **hoy, si es de entreno:** rosa con «HOY»;
   - **descanso:** oscuro.

   A la derecha, «Empieza mañana» antes del primer entreno; después, «N de M hechos».
5. **Corrige «Tu próximo entreno es hoy» en día libre.** El texto sale del motor y nunca dice «hoy» si hoy no hay sesión.

---

## 3. Terminado cuando

- **Con el relevo caído,** la persona escribe al coach, ve su mensaje y recibe una respuesta. `/admin` muestra que se usó el respaldo.
- **«Me duelen las piernas» en día libre** recibe la respuesta de molestia muscular normal, no «salta ese ejercicio».
- **Al tocar Encebollado,** todo cabe en una pantalla a 390 × 844, sin gramos ni cucharones, y la tarjeta de la mano cambia con el tamaño y los chifles.
- **«¿Cómo armar un plato?»** abre el plato interactivo y nunca más «Paso 1 de 3».
- **En día libre,** «Entrenar hoy de todas formas» se ve y se toca completo, y la tarjeta muestra el próximo entreno con su fecha.
- **`docs/AVANCE.md`** explica cómo probar cada bloque con los toques exactos y enlaza las capturas del resultado.
