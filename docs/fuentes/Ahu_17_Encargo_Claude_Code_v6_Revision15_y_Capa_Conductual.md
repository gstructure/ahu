# AHÚ 17 — ENCARGO PARA CLAUDE CODE v6
## Lo que enseña verdad, lo que aguanta la vida real y lo que responde a lo que la persona hace

**De:** CTO de Ahú, por encargo del fundador (Guillermo Suco)
**Repositorio:** `gstructure/ahu`, rama base `main` (último commit revisado: `6cf3ead`, «v5 · Revisión de Comer y rutina»)
**Fecha:** 4 de diciembre de 2026

**Adjuntos obligatorios.** Cópialos a `docs/fuentes/` en el primer PR, con estos nombres:

1. `Ahu_15_Revision_Critica_Producto_UX.md`: la revisión crítica, probada sobre `3d14c2f`. Sus cinco decisiones prioritarias están aprobadas. Las decisiones 1 a 4 son este encargo; la 5 es del fundador.
2. `Ahu_16_Capa_Conductual_FAP.md`: la capa conductual. Su lista «Alfa» (sección 6) está aprobada, con el material de calibración del fundador.
3. `Ahu_17b_Manual_Coach_v03_Anexo.md`: lo que cambia en el manual del coach. Se integra en `docs/MANUAL_COACH.md` (bloque 6).

**Si chocan:** este encargo manda en lo técnico y en el alcance. El anexo del manual manda en todo lo que dice el coach. Las revisiones 15 y 16 explican el porqué: léelas antes de empezar.

---

## 0. Cómo vas a trabajar (igual que siempre)

1. **No le preguntes nada al fundador.** Decide lo técnico y anótalo en `docs/DECISIONES.md`.
2. **Solo te detienes** si falta una credencial, si una acción borraría datos de personas reales, si hay un costo recurrente nuevo o si hay que desplegar a producción con usuarios reales.
3. **Una rama `v6-<bloque>` y un PR por bloque.** Fusiona con `pnpm test`, `pnpm typecheck`, `pnpm lint:lang` y los e2e en verde. Al cerrar cada bloque, deja en `docs/AVANCE.md` qué probar en la vista previa, con los toques exactos.
4. **Lo que diga la pantalla, el motor lo hace.** Toda cifra, duración o «qué sigue» sale del motor o del servidor, nunca del texto ni del modelo.
5. **La seguridad no se toca, salvo donde este encargo lo dice.** D10, el protocolo de dolor (#28 y #29), los recursos de ayuda y las guardias actuales quedan. Lo que cambia es cuándo se muestra la pantalla de emergencia en la sesión (bloque 2) y se suman tres guardias (bloque 5).
6. **Texto nuevo para la persona = voz del manual.** Sin «¡…!» de celebración, sin elogios, sin emociones del coach y sin etiquetas internas. El bloque 6 deja esto vigilado por una prueba.
7. **Contenido nuevo de nutrición, ejercicio o seguridad = pendiente de R-01** en el `docs/REVISION_*.md` que corresponda. Se muestra según el principio 8 de `PRODUCTO.md`, que este encargo ajusta (bloque 0).

### Lo que ya está hecho y no se repite

El commit `6cf3ead` ya resolvió parte de la revisión 15:

- El plato de la guía se conserva al salir y volver.
- Las cifras solo aparecen si la persona elige Calorías o Macros.
- En Mano, «Arroz con pollo» ya nombra el pollo.
- El paso 3 compara Pequeño, Normal y Grande.
- Cada día de entreno nombra los músculos que trabaja.
- El coach conserva los días elegidos al cambiar la disponibilidad.

Verifícalo en la primera prueba completa y sigue con lo que falta.

### Después de v6, congelamos

La decisión 5 de la revisión 15 pide reunir evidencia antes de sumar funciones. **v6 es la última versión antes de la cohorte.** Lo que este encargo deja para la beta no se adelanta, aunque parezca fácil.

---

## 1. El problema, en tres frases

1. **Comer todavía puede enseñar algo falso.** «Ensalada de atún y jugo de naranjilla sin azúcar» termina en «≈ 70 kcal», sin la ensalada y sin aviso.
2. **La sesión se rompe con la vida real.** No hay cómo cambiar una máquina ocupada, una molestia leve termina en la pantalla del 911 y al volver se arranca en el ejercicio 1.
3. **La app habla de lo que la persona piensa, pero no responde a lo que hace.** El coach elogia y saluda igual siempre, ignora que la persona volvió después de seis días y a veces da tres versiones distintas de qué sigue.

---

## 2. Decisiones ya tomadas (no se reabren)

| Tema | Se decide |
| --- | --- |
| Piedras y moai | **Se quedan** como refuerzo visible. Cada piedra depende de una conducta real, ninguna se quita nunca, y al tocarla muestra qué hizo la persona y qué le funcionó. Sin medallas sueltas ni insignias aparte. |
| «Un día difícil cuidado» | Se gana solo si, después de usar «Hoy no puedo así», la persona hace la versión corta ese día o vuelve al día siguiente. Tocar el botón no basta. |
| Celebraciones | Fuera los «¡Entreno hecho!», «¡Excelente!» y similares. Cada cierre describe conducta, contexto y efecto (DES). |
| Etiquetas internas | Ninguna a la vista de la persona: «EN REVISIÓN», «Vista previa», «Coach de muestra», «modo de prueba», «Aprendizaje», «Registro parcial», «alfa», «base de datos». |
| Plato que no está | Tarjeta del coach dentro de la pantalla, no una ventana emergente. |
| Ejercicios sin video | Dos dibujos SVG (inicio y final) y una ficha de siete partes, revisados por R-01. |
| Versión en casa | **Obligatoria en todos los planes.** Quedarse sin gimnasio (membresía de 30 a 60 dólares) no puede romper el plan. |
| «Sesión A / B» en texto | Desaparece de todo texto para la persona. Se nombra por foco: «día de pierna», «día de torso». |
| Coach | Describe en vez de elogiar, no simula emociones, no interpreta rasgos y trabaja solo en entrenar, comer y usar el plan. Dos intervenciones nuevas: FUN y DES (DES reemplaza a CEL). |
| Patrones, planes «si pasa X, hago Y», «Pídelo así», «Lo que Ahú sabe de tu semana» | **Beta.** En v6 solo se registran los eventos para tenerlos listos. |
| «2 días fijos y 2 de bonus» | **Beta.** Anótalo en `docs/PRODUCTO.md` como idea con su origen (escenario 2 de la revisión 16). |

---

## 3. Bloques de trabajo (en este orden)

### Bloque 0 — Documentos y principios

1. Copia los tres adjuntos a `docs/fuentes/`.
2. **`docs/PRODUCTO.md`:**
   - **Principio 8:** reemplaza «se muestran con "en revisión"» por esto: el contenido pendiente de bajo riesgo (mitos generales, cifras de referencia de platos) se muestra sin etiqueta. El sensible (suplementos, metas, dietas restrictivas, técnica de ejercicios, textos de seguridad) no se muestra hasta aprobarse. El estado de revisión vive solo en `/admin` y en los `docs/REVISION_*.md`.
   - **Interfaz, regla 4:** «El moai se levanta con piedras. Cada piedra nace de una conducta real (una sesión, un regreso, un plato armado antes de servirse), nunca de tocar un botón, y no se pierde nunca. Al tocarla, cuenta qué hiciste y qué te funcionó».
   - **Principio nuevo 15, «Responder a lo que la persona hace»:** el motor observa conductas con eventos cerrados; el coach describe hechos y efectos. Nunca elogio genérico, emoción simulada, rasgos ni castigo. Remite a la sección nueva del manual.
3. **`docs/NO_NEGOCIABLES.md`:** suma la frontera de la capa conductual (revisión 16, sección 1, puntos 1 a 6). Se dice «principios conductuales», nunca «FAP digital».

### Bloque 1 — Comer enseña algo verdadero (decisión prioritaria 1)

1. **Ninguna palabra se pierde en silencio.** El analizador de «Armar por partes» clasifica cada fragmento del texto en una de tres filas, visibles para la persona:
   - **Reconocida:** la parte con su porción.
   - **«Todavía no lo tengo»:** se guarda sin cifras y suma en «Partes que la gente no encontró» de `/admin`.
   - **«¿Qué quisiste decir?»:** hasta tres opciones parecidas y «Ninguna».

   Los modificadores («sin azúcar», «en agua», «en aceite», «sin aliño», «a la plancha», «frito») se leen y cambian la parte, no se descartan. Prueba: «ensalada de atún y jugo de naranjilla sin azúcar» deja tres filas y ninguna desaparece.
2. **Pregunta solo lo que más cambia el plato:** como mucho dos preguntas de un toque, elegidas por cuánto mueven la porción o la energía (por ejemplo, el aliño de la ensalada y si el atún es en agua o en aceite). La regla vive en el contenido de cada parte, no en el código de la pantalla.
3. **Nunca un total sin decir qué falta.** Si una parte no tiene cifras, el total dice cuál falta y, si se puede estimar, cuánto puede sumar como rango. Si no, no se muestra total: «No sumamos el jugo porque todavía no lo tenemos». En la ruta de Mano no hay gramos: «albacora (1 porción extra (60 g cocida))» pasa a «Atún · 1 palma».
4. **La Mano se toca.** En el paso 2, el dibujo del plato tiene una zona por parte. Al tocar «Palma · proteína», se ilumina la parte de proteína del plato y aparece una línea de qué hace. Lo mismo con puño, ahuecada y pulgar. Funciona también con platos armados por partes.
5. **Macros y Calorías explican de dónde sale cada número:** una fila por parte, con su aporte y una línea sobre qué hace ese macro («La proteína ayuda a mantener músculo mientras entrenas»). Las fichas existentes se reutilizan; las líneas nuevas quedan pendientes en `REVISION_NUTRICION.md`.
6. **El plato que no está: tarjeta del coach** (revisión 15, punto 34):
   - Va dentro de la misma pantalla, debajo de lo que escribió, con el ícono del coach.
   - Texto en la voz del anexo, sin «alfa» ni «base de datos».
   - Dos botones del mismo peso, «Armarlo por partes» y «Elegir el más parecido», y el enlace «Guardarlo así, sin cifras».
   - Cuando el equipo agrega ese plato, la próxima vez que la persona abre Comer ve una sola línea del coach: «Ya tengo el [plato]. Lo puedes registrar directo». Guarda en el servidor qué plato pidió cada persona y si ya se avisó.
7. **Platos de la vida real de Ecuador** (contextos del fundador, revisión 16): suma al catálogo, con la preparación más común donde se compra y pendientes de R-01:
   - bolón (de queso, de chicharrón y mixto);
   - encebollado;
   - caldo de salchicha;
   - pastel de carne;
   - empanada de verde y de viento;
   - tortilla de verde;
   - cerveza y otras bebidas alcohólicas comunes, como bebida registrable sin juicio.

   Cada plato lleva su `coreHands` (como hace `hands.ts`).
8. **Ajustes de pantalla** (revisión 15, puntos 11, 15 y 14):
   - «No está mi plato» pasa a botón secundario, debajo de los platos.
   - En el paso 2, «Elegir Mano para mis platos» deja de competir con «Seguir».
   - En el paso 3, «Lo voy a comer» y «Ya lo comí» tienen el mismo peso, y «Solo practicar» queda como enlace.
   - El plato del paso 2 se sigue viendo, en pequeño, arriba del paso 3.
   - «Repetir [plato] · ayer» es lo primero de Comer.
   - «Constructor» pasa a llamarse «Ajustar el plato».
   - La primera vez que aparece «Mano», una línea dice «Mide con tu mano», junto al dibujo de la palma.
   - «Mis platos» vive solo en Comer; sale de Yo.
9. **Prueba:** cinco casos de texto libre de la revisión 15 y del fundador terminan sin fragmentos perdidos y sin totales engañosos: la ensalada de atún, el sánduche de chancho, «un bolón mixto con cola», «caldo de salchicha» y «encebollado con chifles».

### Bloque 2 — Una sesión que aguanta la vida real (decisión prioritaria 2)

1. **Retomar donde iba.** Al reabrir una sesión, abre en el primer ejercicio sin terminar, no en el 1.
2. **Cambiar ejercicio.** En cada ejercicio, «Cambiar ejercicio» ofrece dos equivalentes del mismo patrón y equipo disponible, sacados del motor.
   - Por defecto, «solo hoy». La opción «para siempre» queda dentro.
   - Motivo de un toque: «La máquina está ocupada», «No tengo ese equipo», «No me sale». Se guarda.
3. **«Algo me duele» pasa primero por el cuestionario de zona y tipo** que ya existe (#28).
   - Solo si es grave, se muestra la pantalla de emergencia.
   - Si no, se saca ese ejercicio, se ofrece el equivalente o seguir con el siguiente, y la molestia queda abierta para el seguimiento.
   - El protocolo #28 y #29 y sus textos no cambian: cambia el orden.
4. **Cierre de una sola pregunta:** «¿Cómo estuvo? Fácil · Bien · Difícil». Los ejercicios ya los registraron las series.
   - Después, el cierre descriptivo (DES) que arma el motor: conducta, contexto y efecto. Por ejemplo: «Hiciste las 6 series. La sentadilla te salió con margen: la próxima vez sube a 10 kg».
   - Luego, la piedra que se suma al moai.
   - Ese cierre es el momento del premio: tiene que llegar justo al terminar, antes de salir del gimnasio.
5. **Arreglos de interacción:**
   - «Pausa» pasa a la zona del pulgar.
   - «Siguiente ejercicio», con la serie sin marcar, pregunta «¿Saltas esta serie?» con dos opciones.
   - «Anotar repeticiones y carga» se ve como control.
   - Al descansar, botones «−15 s» y «+15 s».
   - El cierre ya no dice «Anotamos que sentiste una molestia» si la persona no lo marcó en esa pantalla: la molestia se muestra con su origen («Tocaste "Algo me duele" en la sentadilla»).
6. **Fichas de ejercicio con dibujos** (revisión 15, punto 20):
   - Por cada ejercicio de los planes del Alfa, dos SVG de líneas (posición inicial y final), con el estilo de Ahú y el área que trabaja resaltada en selva `#1F5A45`.
   - Una ficha de siete partes: posición inicial, cómo se hace, respiración, dónde debes sentirlo, dónde no deberías sentirlo, error común y si es difícil.
   - En pantalla, los dos dibujos y «Cómo se hace». El resto se abre con un toque.
   - «Dónde no deberías sentirlo» también aparece al tocar «Algo me duele».
   - Cada par de dibujos y cada ficha nacen pendientes en `REVISION_ENTRENAMIENTO.md`. Como es técnica, **se muestran solo aprobados.** Mientras tanto, la sesión se ve como hoy.
   - Deja en `/admin` una vista para que R-01 apruebe par por par, viendo los dibujos.
7. **Versión en casa en todos los planes y «Me quedé sin gimnasio».**
   - Cada sesión de cada plan tiene su versión en casa sin equipo, generada por el motor con el mismo patrón.
   - En «Yo › Mi semana», el interruptor «Entreno en casa» cambia el plan de un toque, sin empezar de cero y conservando días e historial.
   - «Hoy no puedo así › No estoy en el gimnasio» sigue siendo para un solo día.
8. **Cada salida de «Hoy no puedo así» dice qué cuenta y qué sigue:** «Cuenta como tu entreno de hoy. El lunes sigue el día de torso». La frase sale del motor.
9. **Pruebas e2e:** reabrir una sesión a medias, cambiar un ejercicio, una molestia leve que no termina la sesión y una grave que sí lleva a emergencia, el cierre de una pregunta y un plan pasado a casa.

### Bloque 3 — Un solo «qué sigue» por día (decisión prioritaria 3)

1. **Una sola fuente.** `nextAction` (o un módulo que lo envuelva) entrega el «qué sigue» del día. Lo usan la línea del coach en Hoy, la tarjeta de Hoy, el saludo del Coach y el contexto del modelo.
   - Un momento del coach caduca cuando cambia el estado que lo provocó.
   - Prueba e2e de los seis estados de Hoy: nunca aparecen dos próximos pasos distintos.
2. **Nombres por foco y duración real.**
   - En «Tu primera semana», en Hoy y en el coach: «Día de pierna · unos 20 min», con la duración estimada por el motor (series, repeticiones, descansos y transición).
   - «Hasta 45 minutos» desaparece si el plan dura menos. En su lugar, una línea: «Vuelves con base corta: dos semanas y sube solo».
   - «Semana 1 de base» pasa a «Tu primera semana».
3. **Saludo del coach con nombre, variado y con memoria** (revisión 15, punto 16; anexo, sección 6).
   - Un banco de saludos que no repite el mismo dos veces seguidas.
   - Si hay algo abierto, una sola pregunta, en este orden: una molestia sin cerrar, la última sesión, el acuerdo o experimento de la semana, un regreso.
   - Todo dato sale del servidor.
   - Un tema sensible se retoma solo si la persona lo trajo y no pidió dejarlo.
   - Nada de «te extrañamos» ni de contar días.
   - Prueba: cinco aperturas seguidas sin repetir saludo, y después de una sesión el saludo la nombra bien.
4. **El coach ofrece acciones como botones,** no como direcciones. Cuando la respuesta corresponde a una acción que existe («Hacer la versión de 15 minutos», «Cambiar ejercicio», «Armar por partes», «Entrenar hoy de todas formas»), el turno trae la acción y el chat la muestra como botón. Usa el mecanismo de acciones de `coach_turn`; si falta algo en el contrato, súmalo.
5. **Etiquetas internas fuera.**
   - Quita de la interfaz de la persona las palabras de la sección 2.
   - «Vista previa» y «Coach de muestra» viven solo en la versión de demostración. La de la cohorte no las muestra, y la información de la prueba va en «Yo › Acerca de Ahú».
   - Donde falta un dato, se dice como algo de la persona: «No sumamos el jugo porque todavía no lo tenemos».
   - Una prueba automática recorre las pantallas de la persona y falla si aparece alguna de esas palabras.
6. **Repeticiones fuera** (revisión 15, punto 30):
   - un solo aviso de IA en Coach;
   - un solo «Yo»;
   - el nombre una sola vez en el saludo de Hoy;
   - el cierre de la sesión no repite los ejercicios.
7. **Texto que crece:** los tamaños pasan de px a rem. Prueba visual a 200% en Hoy, Sesión y Comer, a 360 px de ancho.
8. **«Mi semana» en Yo** permite mover los días de entreno después de aceptar, con la misma validación de la revisión del plan.

### Bloque 4 — El valor primero: entrenar y retomar (decisión prioritaria 4)

1. **El puente después de aceptar:** si hoy es día de entreno, el botón rosa es «Empezar mi primer entreno». La guía de Comer se invita el primer día libre.
2. **Día libre con una sesión atrasada:** «Hoy descansas» lleva el enlace «Entrenar hoy de todas formas». Prueba e2e con una sesión perdida y el reloj en día libre.
3. **Pantalla de regreso** (revisión 16, sección 3). Después de 3 días o más sin abrir la app o sin registros, la primera pantalla es esta:

   > **Hoy, tu primer paso es este:** 10 minutos del día de [foco]. Nada más.
   >
   > **[Empezar 10 minutos]** · Hoy no, pero ya volví

   - Sin «te extrañamos», sin resumen de lo que no hizo y sin preguntas.
   - Los 10 minutos son una versión recortada de la sesión que toca, generada por el motor.
   - «Hoy no, pero ya volví» también cuenta como regreso, con evento y piedra.
   - Al día siguiente, el plan sigue normal.
   - Respeta D10: en protección, la pantalla no menciona comida.
4. **Por defecto, no se propone sesión el sábado temprano** al repartir días, si la persona no lo eligió (el viernes en la noche es el contexto que más rompe la rutina). Es una regla del reparto, no una prohibición: si lo elige, se respeta.

### Bloque 5 — La capa conductual (revisión 16, lista Alfa)

1. **Eventos de conducta.** Tabla `behavior_events` (migración nueva) con los ocho eventos de la revisión 16, sección 4. Cada uno guarda tipo, fecha, día de la semana, franja horaria y un motivo de lista cerrada, si lo hay. Sin texto libre, sin emociones y sin salud.
   - En protección D10, los eventos de comida (4 y 5) no se registran.
   - Los eventos entran en la descarga y en el borrado de datos.
   - La analítica de `/admin` ve solo conteos por tipo.
   - El evento 8 (pregunta lo mismo al coach tres veces o más) lo detecta el servidor por tema, no el modelo.
2. **Pregunta de contexto en el onboarding:** «¿Cuándo se te suele caer el plan?», con opciones de un toque:
   - «Salgo tarde del trabajo»
   - «Los fines de semana»
   - «Cuando como fuera»
   - «Cuando no veo resultados»
   - «Cuando me salto un día, dejo todo»

   Se guarda como primer antecedente. Si eligió «Salgo tarde», la versión de 15 minutos aparece sugerida esos días. Para aligerar el onboarding:
   - «¿Quién cocina en tu casa?» sale del onboarding (ya se pregunta en Comer).
   - «¿Qué has escuchado que es malo?» pasa a Comer, junto al plato.
   - «¿Qué probaste antes?» pasa al primer chat del coach.
   - Peso, estatura y cintura pasan a Yo.
   - Las cuatro preguntas de salud se quedan.
3. **Domingo funcional.** La revisión semanal se reescribe en tres pasos, sin la palabra «análisis»:
   1. **Qué pasó:** los hechos de la semana, descritos.
   2. **Qué hubo antes:** una pregunta de un toque sobre el día que no salió. Opciones: «Salí tarde», «Cansancio», «Plan social o salida», «Comí fuera», «Me quedé sin gimnasio», «Otra cosa».
   3. **Qué cambias:** un solo experimento para la semana que viene, elegido por la persona.

   - Tabla `weekly_experiments` con el experimento y su resultado (sí, no, a medias), sin juicio.
   - El ajuste aplicado se ve después en Hoy y en «Mi semana» con una línea, por ejemplo: «Desde esta semana: martes y jueves» (revisión 15, punto 24).
4. **Piedras ligadas a conductas reales.**
   - Revisa cada una de las 8 piedras de `apps/api/src/base.ts`: cada una debe nacer de una conducta real registrada por el motor (sesión, regreso, versión corta hecha, plato registrado tal cual fue, experimento cumplido), nunca de tocar un botón.
   - «Un día difícil cuidado» cambia como dice la sección 2.
   - Ninguna piedra se quita.
   - **«Ganada el…» y «por ganar» desaparecen.** Cada piedra pendiente dice qué la trae y cuál es el próximo paso: «Tres entrenos · te faltan 2 · el próximo es el lunes».
   - Al tocar una piedra puesta, se abre el registro descriptivo de esa conducta. Por ejemplo: «Volviste 3 veces después de un hueco. Las 3 empezaste con la versión corta».
   - El dibujo del ahu en Yo crece hasta que las piedras se vean como piedras.
   - La primera vez, una línea: «Cada cosa que haces es una piedra de tu base».
5. **Contexto del coach.** Suma `behaviorContext` al turno, con lo mínimo:
   - la conducta en vivo más reciente y si fue una mejora;
   - el experimento de la semana;
   - el antecedente del onboarding.

   Nunca el historial completo. Los patrones confirmados quedan fuera hasta la beta.
6. **Instrucciones del coach** (`packages/content/src/coach.ts`): agrega la sección «Cómo respondes a lo que la persona hace» y las intervenciones FUN y DES, tal como las define el anexo.
   - DES reemplaza a CEL en `INTERVENTIONS` y en todo el código.
   - Migra los datos y las pruebas que usan CEL.
7. **Tres guardias nuevas** en `packages/engine/src/coach-guard.ts`, con las listas del anexo (sección 9):
   - **emoción simulada;**
   - **etiqueta de rasgo;**
   - **interpretación fuera del dominio** (historia personal, familia, infancia).

   Cada una con pruebas de positivos y negativos: «me alegra que…» bloquea; «la sesión te salió con margen» pasa.

### Bloque 6 — Manual del coach v0.3 y voz vigilada

1. **Integra el anexo `Ahu_17b`** en `docs/MANUAL_COACH.md`.
   - Sube la versión a v0.3 en la sección 0.
   - Suma la sección nueva, actualiza intervenciones, escenarios, momentos y casos de evaluación donde el anexo lo indica.
   - El tono del anexo se respeta palabra por palabra en los ejemplos.
2. **El coach de muestra** (`createDemoProvider`, `apps/api/src/llm.ts`) se reescribe con la voz nueva: los cinco diálogos calibrados del anexo, las diez frases de refuerzo y los saludos.
3. **Todos los textos de la app que celebran o elogian** («¡Entreno hecho!», «¡Una piedra más!», «eso cuenta» y similares) se reescriben como descripción con efecto. Revisa `copy.ts`, `voice.ts`, `coach-moments.ts`, `weekly.ts`, los cierres y Yo.
4. **Frases prohibidas en `pnpm lint:lang`** para todo texto que ve la persona:
   - las de la sección 9 del anexo;
   - «comida trampa», «trampa», «te extrañamos», «indetenible», «sigue así», «¡excelente!», «orgulloso», «sesión A», «sesión B»;
   - las etiquetas internas de la sección 2.

   Los textos de seguridad aprobados quedan exceptuados si alguna coincidencia es legítima: anótalo.
5. **`docs/EVAL_COACH.md`:** suma los casos del anexo, sección 10. Las 20 respuestas de muestra se generan con el coach de muestra y quedan listas para que el fundador las califique. La meta es cero con emoción simulada.
6. **`docs/MUESTRA_VOZ.md`:** marca como «pendientes de la voz del fundador» las cinco frases de refuerzo que escribió el CTO (anexo, sección 3, números 6 a 10).

### Bloque 7 — Medir antes de seguir

1. **En `/admin`, tres números que se leen cada lunes**, con conteos, sin datos personales:
   - **Semana 2:** de las personas que aceptaron su plan hace 8 a 14 días, cuántas entrenaron al menos una vez en su segunda semana. Es la métrica principal de la cohorte.
   - **Regreso:** de quienes tuvieron un hueco de 3 días o más, cuántas volvieron la semana siguiente, y si vieron la pantalla de regreso.
   - **Paso flexible:** de los días en que no se hizo la sesión completa, en cuántos se hizo la versión corta o la de casa en vez de nada.
2. **`docs/PRUEBA_COMPRENSION.md`:** actualiza las tareas a la versión v6. Suma «¿En qué se diferencian tus dos días y cuánto vas a reservar?», «¿Qué es una piedra y cómo traes la siguiente?» y «Escribe tu almuerzo de hoy y dime algo que harías distinto».
3. **Prueba completa final** con el perfil de Andrea (revisión 15, «Método») y un perfil nuevo que pierde el lunes y vuelve el jueves. Deja en `docs/AVANCE.md` la lista de qué cambió respecto de la revisión 15, punto por punto, con «hecho», «parcial» o «beta».

---

## 4. Cómo sabremos que v6 está terminado

- Las cinco pruebas de texto libre de Comer pasan sin fragmentos perdidos ni totales engañosos.
- Ninguna sesión termina por una molestia leve ni se queda sin salida por una máquina ocupada.
- La prueba de los seis estados de Hoy no encuentra dos «qué sigue» distintos.
- La prueba de etiquetas internas y la de frases prohibidas pasan en verde.
- Las 20 respuestas de muestra del coach no tienen emociones simuladas ni elogios genéricos.
- `/admin` muestra los tres números del bloque 7.
- `docs/AVANCE.md` explica, con toques exactos, cómo probar cada bloque en la vista previa.

## 5. Lo que queda del lado del fundador (no bloquea el trabajo)

- R-01 revisa: los platos nuevos, las líneas de Macros y Calorías, las fichas y los dibujos de ejercicios y la versión en casa.
- Visto bueno de voz a las cinco frases de refuerzo del CTO y calificación de las 20 respuestas de muestra.
- Prueba de comprensión con cinco personas y reclutamiento de la cohorte de 10 a 30.
- Llaves de AWS Bedrock para el coach real.
