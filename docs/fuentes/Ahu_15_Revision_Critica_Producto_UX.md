# Ahú 15 — Revisión crítica de producto y UX

Dec 4, 2026 · @Guillermo Suco

## Veredicto

**Hoy Ahú puede demostrar una cosa: que alguien que ya abandonó otros planes llega en unos tres minutos a un entrenamiento hecho para su semana, y que un día complicado no le rompe el plan.** Lo comprobamos en la app. Seis pasos de preguntas llevan a «Tu primera semana», con días elegidos y A/B repartidos. Un toque en «Empezar» abre la sesión. «Hoy no puedo así» convierte la falta de tiempo en la versión de 15 minutos en tres toques, y el día cuenta.

**Lo que todavía no puede demostrar es que ayude a comer con más criterio.** El recorrido de Comer se completa, pero enseña poco y a veces mal:

- Con «ensalada de atún y jugo de naranjilla sin azúcar», la ensalada desaparece sin aviso y el plato queda como «≈ 70 kcal».
- En «Arroz con pollo», la vista Mano no menciona el pollo.

Una persona puede terminar ese recorrido creyendo algo falso sobre su almuerzo.

**La duda principal:** no hemos visto a ninguna persona real usar esta versión. Todo lo que defendemos sobre retención y aprendizaje es hipótesis. La que más cambiaría el producto si resulta falsa es esta: *quien ya abandonó antes vuelve la segunda semana porque el plan se dobla en vez de romperse.* Eso se prueba con una cohorte pequeña y una sola métrica: cuántas personas entrenan en la semana 2.

## Método

Probamos la versión de `main` en el commit `3d14c2f` (v5 completo, bloques 1 a 9), compilada como la vista previa que publica Amplify. No usamos el navegador del fundador, para no mezclar datos con su vista previa: corrimos la app en un Chromium aislado a 390 × 844 px y a 360 × 640 px.

**Perfil ficticio:** Andrea, 34 años, ha intentado varias veces, vuelve después de una pausa, entrena en gimnasio, compra fuera, 3 días de 45 minutos. Prueba hecha el viernes 4 de diciembre de 2026, en hora de Guayaquil. El coach era el de muestra (guiones), no el modelo real.

Cada hallazgo lleva una de tres marcas:

| Marca | Qué significa |
| --- | --- |
| **Comprobado** | Lo vimos en la app, con pantalla y estado. |
| **Del código** | Lo dedujimos leyendo el repositorio; no lo provocamos en pantalla. |
| **Por probar** | Hipótesis que solo se acepta o descarta observando personas. |

## 1. El problema que justifica Ahú

**1. El problema, como situación.** «Ya empecé muchas veces. Más o menos sé qué hacer. Pero cada lunes arranco de cero, la semana se complica, almuerzo lo que hay en la hueca y a las dos semanas lo dejo sintiéndome culpable». El problema no es falta de información: es que el plan se rompe con la primera semana real y la persona no sabe cómo seguir sin empezar otra vez.

**2. Para quién es urgente esta semana.** Adultos de 25 a 45 años en ciudad que ya intentaron y tienen un motivo con fecha: un matrimonio, un chequeo médico, ropa que ya no queda. *Por probar.* En el reclutamiento de la cohorte, preguntar «¿Por qué ahora?» y descartar a quien no tenga una respuesta concreta.

**3. ¿Lo resuelve de verdad?** En entrenamiento, sí, en parte. *Comprobado:* la decisión «qué hago hoy si solo tengo 15 minutos» pasa de ser un problema a ser tres toques, y el día cuenta. En comida, todavía no: la persona termina el recorrido sin saber juzgar mejor su próximo almuerzo (ver 21 y 45).

**4. El recorrido que lo demuestra y dónde se corta.** El recorrido que debería demostrarlo: se perdió el lunes → el miércoles abre Ahú → sabe qué le toca → solo tiene 15 minutos → entrena → el viernes vuelve. Se corta en tres puntos:

- *Del código:* si se perdió el lunes y abre la app el martes (día libre), Hoy dice «Hoy descansas» y no ofrece entrenar. Tiene que esperar al miércoles.
- *Comprobado:* si en la sesión toca «Algo me duele», la app muestra una pantalla de emergencia con el 911 y solo deja cerrar la sesión.
- *Comprobado:* si la máquina está ocupada, no hay forma de cambiar el ejercicio.

**5. Qué experiencia debe demostrar el valor primero.** Entrenar y retomar. Es lo que hoy funciona y es justo donde abandona quien ya probó otros planes. Comer debería ser el valor de la segunda semana. Hoy pasa lo contrario: *comprobado*, el puente después de aceptar dice «Tu primer entreno es **hoy**» y el botón rosa es «Ver mi comida».

**6. Cuándo llega el primer resultado útil.** Al ver «Tu primera semana», después de 6 pantallas y unos 25 toques (2 a 3 minutos). El primer ejercicio llega en la pantalla 10. Preguntas que **no** cambian ese resultado:

| Pregunta | Qué cambia hoy | Decisión |
| --- | --- | --- |
| ¿Qué probaste antes? (7 opciones) | Solo alimenta al coach | Pasarla al primer chat o a la primera ficha |
| ¿Qué has escuchado que es malo? (6 opciones) | Solo elige la pregunta del día | Preguntarla en Comer, junto al plato |
| ¿Quién cocina en tu casa? | Nada hasta Comer | Ya se pregunta en Comer: quitarla del onboarding |
| Peso, estatura y cintura | Nada en el plan (son opcionales) | Bien que sean opcionales; moverlas a Yo |

Las cuatro preguntas de salud sí cambian el resultado (seguridad): se quedan. El paso «¿Ya intentaste antes?» tiene cuatro preguntas y 22 opciones en una sola pantalla. Es la pantalla más pesada del onboarding.

**7. Lo que defenderíamos por costo y no por evidencia.**

- **Armar por partes:** costó un analizador nuevo, pero reconoce una de tres partes de un almuerzo común.
- **Las pestañas Macros y Calorías:** muestran una línea de números.
- **Las 8 piedras:** se leen como una lista de tareas.
- **El chat del coach:** describe mal la interfaz (ver 22).

Ninguna de las cuatro tiene evidencia de uso. Se mantienen, pero no deben crecer hasta que la prueba con personas diga si se entienden.

## 2. Qué aprender de otras apps y dónde puede ganar Ahú

Revisamos cinco alternativas a través de su documentación y sus páginas oficiales, sin usarlas con cuenta propia: Hevy y MacroFactor (entrenamiento), MyFitnessPal y Lifesum (registro de comida), Fitia (nutrición latinoamericana) y Noom (educación y conducta).

**8. Qué vale la pena adaptar**

| Tarea | Cómo la resuelve la alternativa | Ahú hoy | Qué adaptar y dónde | Costo |
| --- | --- | --- | --- | --- |
| La máquina está ocupada | [Hevy](https://www.hevyapp.com/features/workout-plan-generator/) ofrece cuatro alternativas al reemplazar un ejercicio; [MacroFactor](https://help.macrofactorapp.com/en/articles/332-swap-exercises) muestra sustituciones sugeridas; [PT Tracker](https://pt-tracker-b6j.pages.dev/features/exercise-swaps) separa «solo esta sesión» de «para siempre» | No existe | «Cambiar ejercicio» en la sesión, con dos equivalentes del mismo patrón y equipo; por defecto, solo hoy | Medio: el motor ya agrupa por patrón |
| Descansar entre series | [Hevy](https://help.hevyapp.com/hc/en-us/articles/35385404949143) arranca el temporizador al marcar la serie y deja sumar o restar 15 s | Arranca al marcar, sin ajuste | «−15 s / +15 s» en el descanso | Bajo |
| Repetir el almuerzo de siempre | [MyFitnessPal](https://support.myfitnesspal.com/hc/en-us/articles/39985611667341) trae lo último de esa comida con un gesto; [Lifesum](https://lifesum.helpshift.com/hc/en/3-lifesum/faq/23-where-do-i-find-recently-tracked-items---android) pone «Igual que ayer» arriba | «Repetir el último» existe, debajo del bloque del ejecutivo | Primer elemento de Comer: «Repetir \[plato\] · ayer» | Bajo |
| Registrar comida local | [Fitia](https://fitia.app/es/funcionalidades/) reconoce comida por foto, voz o texto y tiene base por país | 20 platos y un analizador que pierde partes | No competir en tamaño de catálogo: reconocer todas las partes y preguntar solo lo que cambia el plato (aliño, preparación) | Medio |
| Aprender sobre comida | [Noom](https://www.noom.com/blog/weight-management/what-is-noom-how-does-noom-work/) da lecciones diarias de 5 a 15 minutos y clasifica alimentos por color | Pregunta del día y fichas sueltas | La lección pegada a la acción: un dato sobre el plato que acabas de elegir, no una lección aparte | Bajo, si se reutilizan las fichas |

**Lo que no conviene copiar:** el semáforo de Noom (pone etiqueta moral a alimentos como el arroz, que es justo el mito que Ahú quiere desarmar) y el pesaje diario.

**9. Qué diferencia a Ahú, como hipótesis que se puede probar.** *Hipótesis:* «Ahú hace que retomar después de una semana rota cueste menos que en cualquier alternativa».

- **Tarea concreta:** se perdió el lunes, hoy es miércoles y solo tiene 15 minutos.
- **En Ahú (comprobado):** Hoy ya muestra la sesión que toca → «Hoy no puedo así» → «Tengo poco tiempo» → «Hacer la versión de 15 minutos». Tres toques, sin calcular nada y sin culpa en el texto.
- **En Hevy o MacroFactor (según su documentación):** abrir la rutina, quitar o reemplazar ejercicios a mano y decidir qué hacer con la sesión perdida.
- **Dónde se nota la ventaja:** en el momento en que la persona no tiene que decidir cómo achicar el entrenamiento.
- **Cómo medirla:** de quienes usan «Hoy no puedo así», ¿cuántos entrenan otra vez esa misma semana, comparado con quienes no lo usan?

**10. Si mañana otra app ofrece rutinas, platos ecuatorianos y un coach con IA.** Quedarían tres cosas que no se copian con funciones:

1. Un plan que asume semanas imperfectas (regresos en vez de rachas).
2. Aprender a decidir con el propio plato, sin vetar alimentos.
3. La voz y el método I-R-O del coach.

Hoy no hay evidencia de que eso le importe a alguien: está en el diseño, no en observaciones. *Por probar:* en las entrevistas de la semana 3, preguntar «¿Qué aprendiste que cambió algo fuera de la app?» y «¿Volviste algún día que pensabas dejarlo? ¿Por qué?». Si nadie menciona retomar o aprender, la diferencia no existe para el usuario.

## 3. Orientación, navegación y decisiones

**11. Un elemento por pantalla y dónde compiten dos acciones.** Comprobado en cada pantalla:

| Pantalla y estado | Lo que debería guiar | Qué compite | Cambio |
| --- | --- | --- | --- |
| Tu primera semana | «Me queda bien» | Nada | Se mantiene |
| Puente «¡Tu semana está lista!», con entreno hoy | «Empezar mi primer entreno» | El botón rosa es «Ver mi comida» | Si hoy entrena, el botón lleva a la sesión; la comida se invita el primer día libre |
| Comer · paso 1 | Los platos | «No está mi plato · Armar por partes» es el botón más oscuro de la pantalla | Ese botón pasa a secundario, debajo de los platos |
| Comer · paso 2 | «Seguir» (rosa) | «Elegir Mano para mis platos» (verde oscuro relleno) | «Elegir» pasa a contorno o se integra en la pestaña elegida |
| Comer · paso 3 | Guardar | Tres botones con tres pesos distintos (rosa, verde, contorno) | Dos opciones del mismo peso, «Lo voy a comer» y «Ya lo comí»; «Solo practicar» como enlace |
| Hoy, después de entrenar | «Ver mi comida» | Nada | Se mantiene |

**12. ¿Se anticipa qué pasará al tocar?**

- **«Me queda bien»:** valida días y ejercicios, pero no el tiempo real (ver 19).
- **«Empezar»:** claro.
- **«Siguiente ejercicio»** (sesión, comprobado): es un botón grande y activo aunque la serie no esté marcada. No queda claro si marca la serie, la salta o la pierde.
- **«Seguir»** (Comer paso 2): no se sabe si guarda la vista elegida.
- **«Elegir Mano para mis platos»:** no dice qué cambia ni dónde se verá.
- **«Registrar directamente»:** solo se entiende si conoces el Constructor.

**13. Responsabilidades de las cuatro puertas.** Hoy, Comer, Coach y Yo se entienden. Faltan tres lugares:

- **Cambiar el próximo entreno:** no hay dónde. «Hoy no puedo así» solo sirve para hoy, y los días elegidos no se pueden editar después de aceptar sin volver a la revisión.
- **Recuperar un plato:** hay dos lugares, «Repetir el último» en Comer y «Mis platos guardados» en Yo.
- **Corregir una decisión** (cómo ver la comida): está dentro de «Profundizar» en Comer, no en un lugar fijo.

Propuesta: «Mi semana» en Yo permite mover días; «Mis platos» vive solo en Comer; «Mis decisiones» vive en Yo.

**14. Nombres que entendemos solo porque conocemos el producto.**

| Nombre | Dónde aparece (comprobado) | Qué explica la interfaz la primera vez | Cambio |
| --- | --- | --- | --- |
| «sesión A», «la B» | Línea del coach en Hoy, saludo del Coach | Nada | Nombrar por el foco: «día de torso», «día de pierna» |
| «Mano» | Pestaña en Comer | Una lista con «Palma · proteína» | Primera vez: «Mide con tu mano» y un dibujo de la palma junto al plato |
| «Tu base» y «piedras» | Yo | «Sin puntos ni rachas», pero no qué es el ahu | Una línea: «Cada cosa que haces es una piedra de tu base» |
| «Semana 1 de base» | Encabezado de Hoy | Nada | «Tu primera semana» |
| «Aprendizaje» | Etiqueta del ejercicio | Nada | Quitarla o decir «estás aprendiendo el movimiento» |
| «Constructor» | Comer, paso 3 | Nada | «Ajustar el plato» |
| «Modo de prueba» | Vista previa | Es interno | Bien que viva solo en la vista previa |

**15. Dónde exigimos recordar la pantalla anterior.** En Comer, el paso 3 pregunta «¿Qué tan grande fue?» sin mostrar el plato ni lo aprendido en el paso 2. El plato del paso 2 debería seguir visible arriba, en pequeño.

**16. Entrar directo a Comer o a Coach.**

- **Comer** la primera vez abre la guía: da contexto.
- **Coach** (comprobado) saluda con «Hoy te toca la sesión B» el mismo día en que la persona ya hizo la A y su próximo entreno es el lunes. El contexto que da es falso.

**El saludo del coach suena a sistema, no a persona** (pedido del fundador). Además de dar un dato equivocado, el saludo es siempre el mismo molde: «Hablemos. Andrea, cuéntame cómo va tu semana». Un buen coach saluda distinto cada vez y retoma lo último que hablaron. Cambio:

1. **Saludo con nombre y variado.** Un banco de saludos en la voz del manual («Hola, Andrea. ¿En qué te ayudo hoy?», «Hola, Andrea, ¿cómo llegas hoy?»), sin repetir el mismo dos veces seguidas.
2. **Seguimiento desde la memoria.** Si hay algo abierto, el saludo lo retoma, con una sola pregunta y en este orden:
   - Una molestia sin cerrar: «Hola, Andrea. ¿Cómo sigue la rodilla?»
   - La última sesión: «¿Cómo te fue con el día de pierna?»
   - Un acuerdo de la última conversación: «Quedamos en probar dos entrenos esta semana. ¿Cómo va?»
   - Un regreso: «Qué bueno verte de vuelta. ¿Cómo te sientes hoy?»
3. **Límites.**
   - El dato sale del servidor (historial, memoria confirmada, acuerdos), nunca de suposiciones del modelo.
   - Un tema sensible (comida en protección, algo emocional) solo se retoma si la persona lo trajo y no pidió dejarlo.
   - Nada de «te extrañamos» ni de contar días sin entrar.
   - Si no hay nada abierto, va el saludo simple.
4. **Cómo comprobarlo:** en cinco aperturas seguidas del Coach no se repite el saludo, y después de una sesión el saludo la menciona correctamente.

**17. Volver, cambiar de pestaña o volver mañana.**

- El onboarding guarda cada paso (comprobado: al recargar, Hoy dice «Me faltan unas respuestas» y retoma).
- La sesión guarda las series marcadas y el tiempo, pero **al volver arranca en el ejercicio 1** aunque ya estén hechos los seis (comprobado). Debe abrir en el primer ejercicio sin terminar.
- Después de la guía, Comer muestra una lista de 20 platos y el último registrado debajo del bloque del ejecutivo.

## 4. La tarea de cada pantalla

**18. Hoy.** En un día de entreno, saludo, semana y tarjeta empujan hacia la misma decisión: entrenar (comprobado). Se rompe después de entrenar.

- **Qué pasa (comprobado):** la línea del coach dice «La B te espera cuando quieras» y la tarjeta dice «Tu próximo entreno es el lunes». Debajo sigue «Hay días así. Hacemos lo pequeño», que quedó de haber tocado «Tengo poco tiempo», aunque después hizo la sesión completa.
- **Consecuencia:** tres mensajes, tres versiones de qué sigue.
- **Cambio:** una sola fuente de «qué sigue» para la línea del coach, la tarjeta y el saludo del Coach. Un momento del coach caduca cuando el estado que lo provocó cambia.
- **Cómo comprobarlo:** prueba e2e que recorra los seis estados de Hoy y verifique que no aparecen dos próximos pasos distintos.

La tarjeta «Un minuto con tu coach» muestra «MITO · EN REVISIÓN», tres botones (Profundizar, Entendido, Saltar por hoy) y una línea que la presenta. Pesa casi lo mismo que la tarea principal. La etiqueta «en revisión» es un dato del equipo, no de la persona.

**Etiquetas internas a la vista** (pedido del fundador). «EN REVISIÓN», «Vista previa», «Coach de muestra», «modo de prueba», «Aprendizaje» y «Registro parcial» son palabras del equipo. Para la persona, la app suena incompleta. Cambio:

- **Ninguna etiqueta de proceso en la interfaz de la persona.** El estado de revisión vive en `/admin` y en los documentos de revisión.
- **Lo que todavía no está revisado** se muestra sin etiqueta solo si es de bajo riesgo (mitos generales, platos con cifras de referencia). Lo sensible (suplementos, metas, dietas restrictivas, textos de seguridad) no se muestra hasta aprobarse. Esto ajusta el principio 8 de `PRODUCTO.md`, que hoy pide mostrar «en revisión».
- **«Vista previa» y «Coach de muestra»** existen solo en la versión de demostración. La cohorte usa una versión sin ese indicador: la información de la prueba va en «Yo › Acerca de Ahú».
- **Cuando falta un dato,** se dice como algo de la persona, no del sistema: «No sumamos el jugo porque todavía no lo tenemos» en vez de «Registro parcial».
- **Cómo comprobarlo:** una prueba automática que recorre las pantallas de la persona y falla si aparece alguna de esas palabras.

**19. Tu primera semana.**

- **Comprobado:** los días elegidos se distinguen bien (fondo y letra A o B en cada día).
- **Las sesiones no:** A y B dicen lo mismo, «Día de cuerpo completo · Piernas, pecho y espalda · 6 ejercicios». La B ni siquiera tiene pecho.
- **El tiempo tampoco:** la pantalla promete «Hasta 45 minutos», pero el plan de quien vuelve tiene 6 ejercicios de una serie, unos 15 a 20 minutos con descansos. Quien reserva 45 minutos y termina en 18 puede pensar que el plan es para principiantes y no para ella.
- **Cambio:** nombre por foco y duración estimada por el motor. Por ejemplo, «A · pierna y empuje · unos 20 min», con una línea: «Vuelves con base corta: dos semanas y sube solo».
- **Cómo comprobarlo:** pedir a 5 personas que digan, sin abrir «Ver ejercicios», en qué se diferencia A de B y cuánto tiempo van a reservar.

**20. Sesión.** Se usa con una mano: el círculo de la serie es grande y está a media pantalla (comprobado). Se distinguen la serie hecha (marca de verificación) y el progreso (barra arriba). Fallan cuatro cosas:

1. **«Pausa»** es un enlace pequeño arriba a la derecha: la zona más difícil de alcanzar con el pulgar.
2. **No hay demostración del ejercicio**, solo texto. «Dominadas asistidas en máquina» no se entiende sin verla.
3. **«Anotar repeticiones y carga (opcional)»** parece un texto, no un control.
4. **El cierre vuelve a preguntar qué ejercicios hiciste,** con casillas ya marcadas, además del esfuerzo del 1 al 10 y la dificultad. Son tres preguntas para algo que las series ya registraron.

**Demostración sin videos: dibujos y ficha completa** (pedido del fundador). Mientras no haya banco de videos, cada ejercicio tiene dos dibujos de líneas (posición inicial y posición final), hechos como SVG con el estilo de Ahú. El área que trabaja va resaltada en selva. Se pueden hacer: son figuras simples, ligeras y se ven bien en cualquier teléfono. Un dibujo mal hecho enseña mal la técnica, así que R-01 o un entrenador revisa cada par antes de mostrarlo.

Cada ficha, en la sesión, tiene esta estructura, con frases cortas y en este orden:

| Parte | Qué dice | Ejemplo: sentadilla goblet |
| --- | --- | --- |
| Posición inicial | Cómo te colocas antes de moverte | Pies al ancho de los hombros, mancuerna pegada al pecho, codos abajo |
| Cómo se hace | El movimiento en 2 o 3 pasos | Baja como si te sentaras en una silla; las rodillas siguen la dirección de los pies; sube empujando el piso con todo el pie |
| Respiración | Cuándo tomar y soltar el aire | Toma aire arriba, suéltalo al subir |
| Dónde debes sentirlo | El músculo que trabaja | Muslos y glúteos |
| Dónde no deberías sentirlo | La señal para parar o corregir | Dolor en la rodilla o en la espalda baja: para y revisa la postura; si sigue, toca «Algo me duele» |
| Error común | Lo que más se hace mal | Talones que se levantan o rodillas que se juntan |
| Si es difícil | La versión más fácil | Baja solo hasta donde puedas con la espalda recta, o hazla sin peso |

En la pantalla se ven los dos dibujos y «Cómo se hace». El resto se abre con un toque, y «Dónde no deberías sentirlo» también aparece cuando la persona toca «Algo me duele».

**Cómo comprobarlo:** cinco personas que nunca hicieron el ejercicio lo ejecutan solo con la ficha, y un entrenador califica la postura.

**21. Comer.** ¿Qué aprende la persona para otro almuerzo? Muy poco (comprobado):

- **La vista Mano** es una lista («Palma · proteína: albacora») junto a un dibujo de un plato con un círculo pequeño. No se puede tocar ni ilumina nada.
- **Macros** es una sola línea: «PROTEÍNA ≈ 16 G · CARBOHIDRATOS ≈ 0 G · GRASA ≈ 1 G». **Calorías** es otra: «≈ 70 kcal». No explican qué hace cada macro ni de dónde viene cada número.
- **En «Arroz con pollo», la Mano** dice «Puño · carbohidrato: maduro frito, arroz» y no menciona el pollo.
- **«Profundizar»** abre otra decisión («¿Cómo quieres manejar la comida?»), no la explicación del plato.

Se puede pasar de pantalla en pantalla, pero no comparar ni probar un cambio. Cambio y comprobación en 45 y en la decisión prioritaria 1.

**22. Coach.**

- **Ayuda a decidir algo difícil** en estancamiento, ganas de dejarlo, presión de la familia y regresos (del manual; por probar con el modelo real).
- **Explica lo que la interfaz debería hacer evidente:** ante «Hoy no tengo tiempo» responde que la versión de 15 minutos está «en Hoy, justo debajo de "Empezar sesión"» (comprobado). Está dentro de «Hoy no puedo así» y el botón se llama «Empezar». La persona sigue la indicación y no la encuentra.
- **Cambio:** cuando la respuesta corresponde a una acción que existe, el coach la ofrece como botón en el chat («Hacer la versión de 15 minutos») en vez de describir dónde está.

**23. Yo.**

- **Qué se ve (comprobado):** «3 de 8 piedras», con un dibujo del ahu de unos 90 px y una lista de 8 renglones («ganada el 4 de diciembre» o «por ganar»).
- **Lo bueno:** «por ganar» le dice a quien empieza qué viene («Tres entrenos», «Un regreso»).
- **Lo que falla:** ninguna piedra pendiente lleva a la acción que la gana. Además, «Un día difícil cuidado» se ganó por tocar «Tengo poco tiempo» aunque después hizo la sesión completa: la piedra pierde significado.
- **Cambio:** cada piedra pendiente con su acción («Tres entrenos · te faltan 2 · próximo: lunes»). La del día difícil se gana solo si se usó la salida.

**24. Revisión semanal.** No la recorrimos completa: en la vista previa necesita el modo de prueba. Según el código, sale una decisión para la próxima semana en tres pasos. No encontramos un lugar donde la persona compruebe después que el ajuste se aplicó. *Por probar:* cerrar una revisión cambiando los días y verificar si Hoy y «Tu primera semana» lo reflejan, con un aviso del tipo «Desde esta semana: martes y jueves».

## 5. Calidad de la interfaz en condiciones reales

**25. Teléfono pequeño y texto ampliado.**

- **Comprobado:** a 360 × 640 px, en Hoy, el saludo, la semana y el botón principal entran sin desplazar.
- **Texto ampliado:** al subir el tamaño base del texto un 30%, nada cambió. El código usa píxeles fijos (39 tamaños en px, 1 en rem).
- **Por probar:** con el tamaño de texto del sistema en Android y en iPhone, el texto podría no crecer o crecer sin que el diseño lo acompañe.
- **Cambio:** tamaños en rem y una prueba a 200%.

**26. Sin color.** Comprobado en escala de grises:

- Hecho (marca de verificación), hoy (anillo) y días elegidos (fondo y letra) se distinguen.
- La opción elegida en las preguntas tiene punto de radio.
- *Por probar:* el estado «elegida» de las vistas Mano, Macros y Calorías.

**27. Qué aportan íconos e ilustraciones.**

- **Tamaños del paso 3:** son círculos más grandes. No muestran qué cambia en el plato (más arroz o más carne).
- **Plato de la vista Mano:** tiene un círculo pequeño que no señala ninguna parte.
- **El ahu de Yo:** mide unos 90 px. Las piedras no se ven como piedras.
- **El ilustrado que sí funciona:** las piedras de la semana en Hoy.

**28. Teclado y lector de pantalla.**

- **Comprobado:** en Hoy el foco va en orden (Vista previa → acción principal → cuatro puertas).
- **Por probar:** el botón «Ya no tengo la molestia» no apareció en el recorrido con Tab, y no verificamos adónde va el foco al cambiar de paso en Comer.

**29. Qué se mueve mientras llegan los datos.** En Hoy, la pregunta del día carga debajo y no mueve el botón (comprobado; el equipo ya lo prueba a 360 y 390 px). En Comer, las partes aparecen debajo del campo de texto: no hay botón que se desplace al tocar.

**30. Lo que se repite.** Comprobado:

- El aviso de IA aparece cuatro veces en Coach: dos veces «Coach de muestra», la presentación y el pie.
- «YO» y «Yo», uno encima del otro.
- El saludo dice el nombre dos veces: «Buenas tardes, Andrea. Hoy toca la sesión A, Andrea».
- El cierre de la sesión repite los ejercicios.

Quitar las repeticiones no pierde información: el aviso de IA ya está en la tarjeta de activación y en Privacidad y datos.

**31. Controles consistentes.** Comprobado:

- **«Volver»** aparece como botón con borde («‹ Volver») en un paso y como enlace en otro.
- **El campo de texto de «Armar por partes»** no tiene estilo: es la caja del navegador, pequeña, junto a botones grandes.
- **El cierre de la sesión** dice «Anotamos que sentiste una molestia» con la casilla «Sentí dolor» sin marcar. Venía de haber tocado «Algo me duele» antes; la persona lee algo que no dijo en esa pantalla.
- **En la guía, el selector de «Dónde comes»** se muestra con la opción del onboarding ya elegida: bien.

## 6. Semanas imperfectas, errores y recuperación

**32. Perdió el lunes y hoy es miércoles.** *Del código:* el miércoles, si es día elegido, Hoy muestra la sesión siguiente según el historial (A si no ha hecho ninguna). La persona no calcula nada: bien. Pero si abre la app el martes, día libre, Hoy dice «Hoy descansas» y no hay forma de entrenar desde Hoy.

- **Cambio:** en un día libre con una sesión atrasada esa semana, «Hoy descansas» lleva un enlace «Entrenar hoy de todas formas».
- **Cómo comprobarlo:** prueba e2e con una sesión perdida y el reloj en día libre.

**33. 15 minutos, máquina ocupada o lugar distinto.** Comprobado:

- **Poco tiempo:** «Hoy no puedo así» resuelve en tres toques.
- **Otro lugar:** «No estoy en el gimnasio · La misma sesión, en casa».
- **Máquina ocupada:** no tiene salida. Pasar al ejercicio siguiente es la única opción, y no queda registro de por qué.
- **Efecto en la semana:** solo se explica para «Necesito descansar» («tu entreno pasa al siguiente día libre»). Para 15 minutos no se dice si cuenta como la sesión A ni qué toca después.
- **Cambio:** «Cambiar ejercicio» (ver 8) y una línea en cada salida: «Cuenta como tu sesión de hoy. El lunes sigue la B».

**34. Ingredientes que no reconoce.** Comprobado con «ensalada de atún y jugo de naranjilla sin azúcar»:

- **Bien:** «jugo naranjilla: todavía no lo tengo. Lo guardamos sin cifras y avisamos al equipo».
- **Mal:**
  - «ensalada» desaparece sin mensaje.
  - «sin azúcar» se pierde.
  - El atún aparece como «albacora (1 porción extra (60 g cocida))», con gramos en pantalla aunque la persona está en la vista Mano.
  - No pregunta lo que más cambia esa ensalada: el aliño y si el atún es en agua o en aceite.
- **Lo que falta distinguir:** «no sé», «no había» y «lo dejo para después». Hoy solo existe «la bebida y la sopa quedan sin anotar».
- **Cambio:** cada palabra del texto termina en una de tres filas: reconocida, «todavía no lo tengo» o «¿qué quisiste decir?». Ninguna se descarta en silencio.

**Cuando el plato no está: que hable el coach, sin sonar a app incompleta** (propuesta del fundador, ajustada). Con 20 platos en el Alfa, esto va a pasar seguido: «comí un sánduche de chancho». La idea de que intervenga el coach es buena. Dos ajustes:

- **No una ventana emergente.** Interrumpe en el momento en que la persona está registrando. Mejor una tarjeta del coach dentro de la misma pantalla, con su ícono, justo debajo de lo que escribió.
- **No decir «alfa» ni «base de datos».** Suena a producto a medias, lo mismo que «EN REVISIÓN» (ver 18). Mejor que el coach lo diga como lo diría una persona y que dé una salida en el momento.

Ejemplo en la voz de Ahú:

> **Coach:** “El sánduche de chancho todavía no lo tengo con sus datos, Andrea. Ya lo anoté para sumarlo. Mientras tanto, ¿lo armamos con sus partes (pan, chancho y curtido) o eliges el plato más parecido?”

Debajo, dos botones del mismo peso: **«Armarlo por partes»** y **«Elegir el más parecido»**. Un enlace, **«Guardarlo así, sin cifras»**, para quien solo quiere dejar constancia.

**Lo que pasa por detrás:**

- Cada plato que falta suma en la lista «Partes que la gente no encontró» de `/admin`, que ya existe. Así se decide qué platos entran primero, por lo que la gente come de verdad.
- Cuando ese plato se agrega, la persona ve una línea del coach la próxima vez que abre Comer: «Ya tengo el sánduche de chancho. Lo puedes registrar directo.» Esa promesa cumplida vale más que cualquier disculpa.

**Cómo comprobarlo:** de las personas que escriben un plato que no existe, cuántas terminan guardando algo (por partes, el parecido o sin cifras) en vez de abandonar Comer.

**35. «Ya lo comí» guardó y falló la confirmación.** *Por probar:* en la vista previa no se puede provocar un fallo de red. El encargo v5 lo pidió. Hay que probarlo con la versión con servidor, cortando la red entre guardar y confirmar.

**36. Se cae la conexión o el coach tarda.** En la vista previa todo corre en el navegador, así que no hay corte que observar. *Por probar* en la versión con servidor: el mensaje «No hay conexión. Lo que hiciste está guardado» debe ser verdad; hay que confirmar qué se guardó de verdad antes de decirlo.

**37. Cerró la app durante una sesión.** Comprobado:

- **Se conservan:** las series marcadas y el tiempo transcurrido.
- **En Hoy:** aparece «Tu sesión sigue abierta · Retomar».
- **Lo que se pierde:** en qué ejercicio iba. La sesión reabre en el 1 y la persona tiene que avanzar hasta encontrar dónde estaba.

**38. Avisos y permisos donde se decide.**

- **Bien (comprobado):** el acuerdo «Antes de empezar, tres cosas» llega justo antes de aceptar; la activación del coach llega al entrar a Hablar; Privacidad y datos está en Yo.
- **Mal (comprobado):** «Algo me duele», en la sesión, abre una pantalla de emergencia («Detén el ejercicio», «ECU 911», «No sustituye la atención médica o psicológica») con un solo botón, «Cerrar la sesión». Para un tirón o una molestia leve es desproporcionado: asusta y termina la sesión.
- **Cambio:** primero el cuestionario de zona y tipo que ya existe (#28). Si es grave, la pantalla de emergencia. Si no, se saca ese ejercicio y se sigue con el siguiente.

## 7. Evidencia y decisiones de diseño

**39. Qué defendemos con observaciones y qué es hipótesis.** Con observaciones de uso: nada. Nadie fuera del equipo ha usado esta versión. Lo que sí está comprobado es técnico (la app hace lo que dice). Hipótesis, ordenadas por cuánto cambiarían el producto si fueran falsas:

1. **Quien ya abandonó vuelve la semana 2** porque el plan se dobla. Si es falsa, cambia el núcleo de Ahú.
2. **Aprender con su propio plato cambia lo que la persona pide o se sirve.** Si es falsa, Comer debe ser solo registro rápido.
3. **Las piedras se entienden como progreso.** Si es falsa, Yo necesita otra forma.
4. **Las tres vistas (Mano, Macros, Calorías) enseñan sin empujar a restar.** Si es falsa, se quedan solo Mano y la referencia por plato.

Conviene probar primero la 1: es la más cara si falla y la que menos depende de arreglar pantallas.

**40. Encontró el botón, entendió la decisión o la aplicó fuera.**

| Nivel | Evidencia que sirve |
| --- | --- |
| Encontró el botón | Completa la tarea sin ayuda en la prueba de cinco personas (tiempo y retrocesos) |
| Entendió la decisión | La explica con sus palabras después: «¿Por qué tu plan tiene una serie por ejercicio?» o «¿Qué te dice la palma?» |
| La aplicó fuera | En la semana 2, su almuerzo registrado cambia en lo que aprendió (por ejemplo, pide el aliño aparte) o lo cuenta en la entrevista con un ejemplo concreto |

**41. Partes que hoy dependen de que alguien explique la app.** Qué son A y B y por qué tienen el mismo nombre; por qué dura 18 minutos si decía 45; qué significan «Mano», «piedras» y «Aprendizaje»; dónde está la versión de 15 minutos que menciona el coach. Se resuelve con nombres por foco, duración real, una línea la primera vez que aparece cada concepto y respuestas del coach con botón de acción.

**42. Cuenta nueva, semana a medias y regreso después de varios días.**

- **Cuenta nueva:** funciona (comprobado).
- **Semana a medias:** quien empieza un viernes tiene una «Semana 1» de tres días, y la revisión del domingo llega con una sola sesión. *Por probar:* si la revisión de una semana tan corta tiene sentido o debería esperar a la siguiente.
- **Regreso después de varios días:** gana la piedra «Un regreso» (del código), pero si dejó una sesión abierta, reabre en el ejercicio 1.
- **Lo que falla en la demo y no en la vida real:** el coach de muestra contesta con guiones; los datos viven en el navegador.

**43. Qué revertiríamos y qué lo activaría.**

| Decisión | Comportamiento que la revierte |
| --- | --- |
| Tres vistas en Comer | Dos de cinco personas toman el total de un plato incompleto como verdad, o eligen Calorías y dejan de mirar la Mano |
| Piedras en Yo | Dos de cinco no saben explicar qué es una piedra ni cómo ganar la siguiente |
| Invitar a Comer justo después de aceptar | Quien tiene entreno ese día va a Comer y no entrena |
| Pregunta del día en Hoy | La mayoría toca «Saltar por hoy» sin abrirla durante la primera semana |

**44. Problemas que intentamos resolver con texto.**

- Los avisos de IA repetidos en Coach: un aviso en el lugar correcto basta.
- «Registro parcial: falta algún dato del plato»: mostrar en el plato cuál falta.
- La distancia entre 45 minutos y 18 reales: se arregla con la duración del motor, no con una explicación.
- La línea que presenta «Un minuto con tu coach»: la tarjeta ya se presenta sola.

**45. ¿Alguien puede completar todo y seguir con el mismo problema?** Sí, en Comer (comprobado). Escribe su almuerzo real y obtiene «Palma · proteína: albacora» y «≈ 70 kcal». Sale sin saber nada nuevo sobre su ensalada, o creyendo que comió 70 kcal.

Hay que reconsiderar «Armar por partes» como recorrido de aprendizaje:

- Reconocer todas las partes.
- Preguntar solo las dos cosas que más cambian el plato (aliño y preparación).
- Mostrar el plato con su parte iluminada.
- No dar un total si falta una parte sin decir cuánto puede faltar.

**46. Dónde trabajamos más para Ahú que para la persona.**

- **El cierre de la sesión:** ejercicios, esfuerzo y dificultad son datos para el motor. Debería quedar una sola pregunta («¿Cómo estuvo? Fácil, bien, difícil»), y los ejercicios ya los registraron las series.
- **El paso de intentos anteriores del onboarding:** 22 opciones para alimentar al coach.
- **El paso 3 de Comer:** pregunta el tamaño después de haber pedido el plato; el tamaño pertenece al momento de elegirlo.

## Cinco decisiones prioritarias

| # | Decisión | Tipo | Cómo sabremos que funcionó |
| --- | --- | --- | --- |
| 1 | **Comer tiene que enseñar algo verdadero que sirva para otro almuerzo.** Armar por partes reconoce todas las partes o pregunta por las dudosas; pregunta solo aliño y preparación; la Mano ilumina el plato; Macros y Calorías explican de dónde sale cada número; ningún total sin avisar qué falta; arreglar la Mano de «Arroz con pollo», que omite el pollo | Reconsiderar el recorrido | Cuatro de cinco personas, con su propio almuerzo, explican un cambio que harían y por qué |
| 2 | **Una sesión que aguanta la vida real.** «Cambiar ejercicio» (solo hoy por defecto); al volver, abrir en el primer ejercicio sin terminar; «Algo me duele» pasa por zona y tipo, y solo lo grave lleva a emergencia; un cierre de una sola pregunta | Corregir interacciones | Cero sesiones abandonadas por dolor leve o máquina ocupada en la cohorte; nadie busca el ejercicio donde iba |
| 3 | **Un solo «qué sigue» por día.** Una sola fuente para la línea del coach, la tarjeta de Hoy y el saludo del Coach; los momentos caducan; fuera «sesión A/B» del texto; saludo del coach variado y que retoma lo último (ver 16); ninguna etiqueta interna a la vista (ver 18); A y B con nombre por foco y duración real del motor | Corregir y simplificar | Prueba e2e de los seis estados de Hoy sin contradicciones; cinco personas dicen qué toca hoy y cuánto dura sin dudar |
| 4 | **Demostrar el valor primero con entrenar y retomar.** Si el primer entreno es hoy, el puente lleva a la sesión; la guía de comida se invita el primer día libre; en un día libre con una sesión atrasada, ofrecer «Entrenar hoy de todas formas» | Reconsiderar una decisión de producto | Más personas hacen su primer entreno el día de la aceptación; porcentaje que entrena en la semana 2 |
| 5 | **Reunir evidencia antes de agregar funciones.** Prueba de comprensión con cinco personas nuevas (`docs/PRUEBA_COMPRENSION.md`) y cohorte de 10 a 30 con una métrica principal: entrena en la semana 2. Congelar funciones nuevas hasta tener esos datos; probar en especial las piedras y las tres vistas | Reunir evidencia | La métrica de la semana 2 existe y se lee cada lunes; las hipótesis de la sección 7 quedan aceptadas o descartadas |

Las decisiones 1 a 4 se pueden encargar ya a Claude Code. La 5 depende del fundador: reclutar y observar.

## Fuentes

- Ahú, repositorio `gstructure/ahu`, commit `3d14c2f` y `docs/AVANCE.md`. Vista previa compilada y recorrida el 4-12-2026.
- [Hevy: generador de planes y reemplazo de ejercicios](https://www.hevyapp.com/features/workout-plan-generator/)
- [Hevy: temporizador de descanso](https://help.hevyapp.com/hc/en-us/articles/35385404949143)
- [MacroFactor: cambiar ejercicios](https://help.macrofactorapp.com/en/articles/332-swap-exercises)
- [PT Tracker: cambio de ejercicio solo hoy o para siempre](https://pt-tracker-b6j.pages.dev/features/exercise-swaps)
- [MyFitnessPal: copiar comidas y repetir lo de ayer](https://support.myfitnesspal.com/hc/en-us/articles/39985611667341)
- [Lifesum: «Igual que ayer»](https://lifesum.helpshift.com/hc/en/3-lifesum/faq/23-where-do-i-find-recently-tracked-items---android)
- [Fitia: funcionalidades](https://fitia.app/es/funcionalidades/)
- [Noom: cómo funciona](https://www.noom.com/blog/weight-management/what-is-noom-how-does-noom-work/)
