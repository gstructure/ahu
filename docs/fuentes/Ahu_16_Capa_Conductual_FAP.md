# Ahú 16 — Capa conductual inspirada en la FAP

Dec 4, 2026 · @Guillermo Suco

## La tesis

Tienes razón en el diagnóstico: Ahú entiende lo que la persona **piensa** y casi nada de lo que **hace**, cuándo y con qué consecuencia. El coach reencuadra «ya dañé la semana», pero la app no sabe que esa persona no abre Ahú los lunes después de una fiesta, que siempre elige 4 días y cumple 2, o que borra el plato del viernes. Ese es el material de un análisis funcional, y ya ocurre dentro de la app, en vivo.

La propuesta es una **capa conductual transversal** que toma de la FAP tres ideas y las traduce al coaching:

1. **Lo que importa ocurre en la relación con la app.** Evitar abrirla, prometer de más, esconder un plato y volver después de una semana mala son conductas reales, no datos de uso. Son el equivalente de las conductas clínicamente relevantes de la FAP, pero en coaching y en un dominio acotado.
2. **La consecuencia natural enseña más que el premio.** Cuando la persona hace algo flexible (registra un plato imperfecto, elige 15 minutos en vez de nada, dice «no pude»), la app responde con algo **útil y verdadero**: el plan se ajusta, el coach describe lo que pasó y su efecto real. No con medallas.
3. **El cambio tiene que pasar fuera de la app.** Todo se diseña para que la persona aprenda a ver sus propios antecedentes y consecuencias y actúe sin necesitar a Ahú.

**La frontera, desde el principio:** esto es coaching conductual, no FAP. La FAP es una psicoterapia cuyo motor es la reacción genuina de un terapeuta humano. Una IA no tiene reacciones genuinas, así que Ahú no las simula. Toma los principios conductuales (análisis funcional, refuerzo natural, moldeamiento, generalización), no la terapia.

**Para el Alfa** propongo poco y bien hecho:

- Reglas nuevas para el coach (describir en vez de elogiar, un micro-análisis de una sola pregunta, nunca simular emociones).
- Una pantalla de regreso sin costo después de un hueco.
- El domingo como análisis funcional en tres pasos.
- Registrar 8 conductas clave para poder ver patrones en la beta.

El resto (detección de patrones, planes «si pasa esto, hago esto», seguimiento fuera de la app) va en la beta, cuando haya datos de personas reales.

## 1. Qué tomamos de la FAP y qué no

Kohlenberg y Tsai describieron la FAP con cinco reglas: observar las conductas clínicamente relevantes, evocarlas, reforzar de forma natural las mejoras, notar el efecto propio sobre el cliente y dar interpretaciones funcionales que ayuden a generalizar ([Landes y cols., 2013](https://depts.washington.edu/uwcssc/sites/default/files//Landes%2C%20Kanter%2C%20Weeks%2C%20Busch%2C%202013.pdf)). Las conductas se clasifican en problemas en vivo (CRB1), mejoras en vivo (CRB2) e interpretaciones del propio cliente sobre su conducta (CRB3) ([Tsai y Kohlenberg](https://contextualscience.org/files/4_Intro_to_FAP_handout.pdf)). Esta es la traducción a Ahú:

| Principio | En la FAP | En Ahú (coaching, dominio acotado) | Ejemplo | Límite |
| --- | --- | --- | --- | --- |
| Análisis funcional | Antecedente → conducta → consecuencia en la vida del cliente | Contexto → lo que hizo → qué pasó después, solo en entrenamiento, comida y uso del plan | «Los viernes sales tarde (contexto), no entrenas (conducta) y el lunes no abres la app (consecuencia)» | Nunca historia personal, vínculos, trauma ni el «por qué eres así» |
| Conductas en vivo (CRB1) | El problema aparece en la sesión | El patrón aparece con la app: evitar abrirla, elegir más días de los que cumple, borrar o no registrar un plato «malo», reiniciar el plan, pedir certeza una y otra vez | Elige 4 días de 60 minutos tres semanas seguidas y cumple 2 | El motor las detecta con eventos; el coach no las nombra como defecto |
| Mejoras en vivo (CRB2) | La mejora aparece en la sesión | Volver tras un hueco, registrar un plato imperfecto, elegir 15 minutos en vez de nada, decir «no pude», elegir con criterio propio | Abre la app el lunes después de un fin de semana sin registros | Se responde con consecuencias útiles y descripciones, no con elogios |
| Interpretaciones propias (CRB3) | El cliente describe la función de su conducta | La persona nombra su propio patrón | «Cuando llego reventado del trabajo, me salto el entreno» | El coach pregunta y refleja; no interpreta por ella |
| Refuerzo natural | La reacción genuina del terapeuta | La consecuencia propia de la conducta: el plan se ajusta, el dato aparece, el próximo paso es más fácil | «Dijiste que solo tienes 20 minutos: tu plan de esta semana ya es de 20» | Nada de «me alegra» ni «estoy orgulloso» |
| Evocar | El terapeuta crea oportunidades para la mejora | La app crea el momento para el paso flexible | Después de un hueco, la primera pantalla ofrece un paso de 10 minutos | Sin culpa, sin presión, siempre con salida |
| Generalización | Llevar el cambio a la vida diaria | Preguntar por lo que pasó fuera de la app y planear el siguiente contexto difícil | «El viernes hay matrimonio. ¿Qué vas a hacer distinto?» | La persona decide; el coach no prescribe |

**Lo que no tomamos:**

- **La reacción genuina del terapeuta.** En la FAP, el refuerzo de las mejoras es el cuidado auténtico del terapeuta (el «amor terapéutico» de [Tsai, Callaghan y Kohlenberg, 2013](https://depts.washington.edu/uwcssc/sites/default/files//Tsai%2C%20Callaghan%2C%20%26%20Kohlenberg%20%282013%29.pdf)). Una IA no siente. Simularlo sería engañar a la persona y crearía justo el vínculo de dependencia que los no negociables prohíben.
- **La relación como escenario del problema interpersonal.** La FAP trabaja con cómo la persona se relaciona con el terapeuta (intimidad, asertividad). Ahú no trabaja relaciones: solo la relación de la persona con su plan.
- **La evocación con valentía.** En la FAP el terapeuta provoca conductas difíciles a propósito. Ahú nunca provoca malestar para observarlo.

**Frontera ética y técnica (se suma a los no negociables):**

1. **Dominio cerrado:** el análisis funcional solo toca entrenar, comer y usar el plan. Si la persona trae algo más profundo, el coach lo reconoce y orienta a un profesional.
2. **Sin emociones simuladas:** el coach no dice que siente, que se alegra, que le importa o que estaba preocupado. Describe hechos y efectos.
3. **Sin etiquetas ni perfiles:** un patrón es una hipótesis de contexto que la persona confirma o rechaza. Nunca un rasgo («eres evitativo»).
4. **D10 manda:** en protección no hay análisis funcional de la comida. Restricción, purga o compensación no se analizan como hábitos: se derivan.
5. **Sin castigo:** Ahú no retira nada por no cumplir. Lo que no se hace simplemente no se refuerza, y el plan se ajusta.
6. **El encuadre es coaching,** coherente con el ejercicio profesional del fundador y con la regla de que Ahú no es terapia. Se dice «principios conductuales», no «FAP digital», en la comunicación pública.

## 2. Lo que ya es conductual en Ahú y lo que lo contradice

Ahú ya tiene piezas conductuales sin haberlas pensado así. Otras van en contra, y algunas las propuse yo.

**Lo que ya funciona en esta lógica:**

| Pieza actual | Qué es en términos conductuales | Qué le falta |
| --- | --- | --- |
| «Hoy no puedo así» (15 minutos, en casa, descansar) | Control de antecedentes y moldeamiento: baja el costo de la conducta en el momento de decidir | Registrar qué contexto la activó, para ver patrones |
| «Tus regresos» y «Lunes sin castigo» | Refuerzo de la conducta de volver, en vez de castigar el hueco | Que el regreso tenga una consecuencia útil (un primer paso más fácil), no solo una frase |
| El plan se ajusta en la revisión | Consecuencia natural de decir la verdad sobre la semana | Que el ajuste se vea y se atribuya a lo que la persona dijo |
| Sin rachas ni puntos | Evita reforzadores arbitrarios que pueden castigar el primer fallo | Nada: se mantiene |

**Lo que la contradice:**

1. **Las 8 piedras (propuesta mía).** Tal como quedaron («ganada el 4 de diciembre», «por ganar»), son fichas: un premio separado de la conducta. Funcionan como medallas con otro nombre. La evidencia sobre gamificación en apps de ejercicio es mixta: un experimento preregistrado encontró que la comparación social puede reducir la intención de ejercitarse ([Lancaster](https://eprints.lancs.ac.uk/236648/1/manuscript.pdf)), y en salud mental, los puntos coleccionables no mostraron efecto sobre la motivación ([Scheunemann](https://repositorio.ucp.pt/bitstreams/6c881c8c-605d-408d-9eac-ed28ccf59fc4/download)). **Propuesta:** (decisión tuya, 4 de diciembre) la base del ahu se queda y el moai se sigue levantando: es un refuerzo visible y es de lo más propio de Ahú. Lo que cambia es de qué depende cada piedra. Siempre de una conducta real (una sesión hecha, un regreso después de un hueco, un plato armado antes de servirse), nunca de tocar un botón. Una piedra puesta no se quita nunca, aunque haya semanas sin entrenar. Y al tocarla, la piedra abre el **registro descriptivo** de lo que la persona hizo y de qué le funcionó. Por ejemplo: «Volviste 3 veces después de un hueco. Las 3 veces empezaste con la versión corta». Así el premio y la información son lo mismo: el moai crece con lo que la persona hizo y le cuenta qué le funcionó. Con el tiempo, el refuerzo pasa del moai al resultado: más fuerza, más energía, menos culpa.
2. **La piedra «Un día difícil cuidado»** se gana por tocar un botón, no por lo que se hizo después. Refuerza tocar el botón. Se cambia: la piedra llega cuando, después de tocarlo, la persona hace la versión corta o vuelve al día siguiente.
3. **A la O de I-R-O le falta la herramienta conductual.** El manual v0.2 pone I-R-O como columna: identificar el pensamiento, reencuadrarlo y optimizar la conducta. La O es el componente conductual del método (corrección del autor). Pero hoy, en el manual y en el código, la O se reduce a «una acción pequeña para hoy»: no mira el contexto que dispara la conducta ni la consecuencia que la mantiene. Cuando el problema es «los viernes salgo tarde», optimizar exige cambiar el antecedente y la consecuencia, no solo proponer un paso. La capa FAP le da a la O esa herramienta: el análisis funcional y el refuerzo natural.
4. **El onboarding pregunta creencias, no contextos.** «¿Qué has escuchado que es malo?» sirve para la educación, pero no hay ninguna pregunta del tipo «¿En qué momento se te suele caer el plan?», que es lo que más predice el abandono.
5. **El cierre de la sesión pide datos para el motor** (ejercicios, esfuerzo, dificultad) en vez de devolver una consecuencia útil: «Hiciste las 6. El lunes la sentadilla sube a 10 kg».
6. **La pregunta del día no depende de lo que la persona hace.** Es educación en el vacío. Funciona mejor pegada a un antecedente real: el mito del arroz justo cuando está eligiendo un plato con arroz.
7. **El coach elogia y anima en algunos textos** («¡Entreno hecho!», «eso cuenta»). Es lo más cercano a un reforzador arbitrario verbal. Se cambia por descripción con efecto.

## 3. La coreografía nueva

La capa no es una función del chat. Cambia lo que hace cada pantalla en tres sentidos: **antes** de la conducta, la app prepara el contexto; **durante**, baja el costo del paso flexible; **después**, devuelve una consecuencia útil y una descripción. Momento por momento:

### Onboarding: preguntar por contextos, no solo por creencias

Se agrega una sola pregunta y se quitan otras (ver la revisión 15, punto 6): «¿Cuándo se te suele caer el plan?», con opciones de un toque: «Salgo tarde del trabajo», «Los fines de semana», «Cuando como fuera», «Cuando no veo resultados», «Cuando me salto un día, dejo todo». Es el primer antecedente del perfil. El plan lo usa desde el día 1: si eligió «salgo tarde», la versión de 15 minutos aparece sugerida esos días.

### Hoy: decidir el paso pequeño antes de necesitarlo

En la tarjeta de entrenar, una vez por semana, aparece una pregunta: «Si el miércoles sales tarde, ¿qué haces?». Opciones: «La versión de 15 minutos», «Lo paso al jueves», «Entreno igual». Es una intención de implementación (si pasa X, hago Y). Cuando el contexto llega, la app ya tiene la respuesta de la persona y la ofrece primero. La decisión la tomó ella en frío, no la app en caliente.

### El lunes después del fin de semana: volver sin costo

Es el momento más importante y hoy no existe como pantalla. Después de un hueco (3 días o más sin abrir la app o sin registros), la primera pantalla no es Hoy con su lista. Es una pantalla de regreso:

> **Hoy, tu primer paso es este:** 10 minutos de la sesión A. Nada más.
>
> **\[Empezar 10 minutos\]** · Hoy no, pero ya volví

Sin «te extrañamos», sin el resumen de lo que no hizo y sin preguntas. Tocar «Hoy no, pero ya volví» también cuenta: abrir la app después de evitarla es la mejora en vivo más valiosa (CRB2). La consecuencia natural es que volver sea lo más fácil de la semana. Al día siguiente, el plan sigue normal.

### Poco tiempo: la versión corta como opción de primera clase

Ya existe. Lo que cambia es lo que pasa después: el cierre dice «Hiciste 15 minutos un día en que podías no hacer nada. El viernes sigue la B». Describe la conducta, su contexto y su efecto en la semana. Y si la persona usa la versión corta tres veces seguidas el mismo día de la semana, el motor propone mover ese día o dejarlo corto: la app aprende del contexto en vez de insistir.

### Cuando promete de más

Si la persona elige 4 días y cumple 2 durante dos semanas, en la revisión el coach describe sin juzgar: «Elegiste 4 días y las dos semanas hiciste 2, siempre lunes y miércoles. ¿Probamos 2 días fijos y uno opcional?». Es la conducta en vivo (prometer de más) con una consecuencia natural (un plan que sí se cumple), no un regaño.

### Comer y educación: control antecedente

- **Antes de la hueca:** el aprendizaje sirve de verdad cuando llega antes de pedir. En la beta, «Pídelo así» a la hora del almuerzo: «Si hoy pides ejecutivo, el seco pesa menos que el apanado y te deja igual de lleno». La educación desmitificadora se vuelve un antecedente que da control, no una lección.
- **El registro honesto es la mejora en vivo.** Registrar la parrillada del sábado sin esconderla es una conducta flexible. La consecuencia natural es que sirva para algo: «Con esto, tu semana tiene 4 almuerzos registrados. El lunes armamos el plato de la semana con lo que ya comes». Nunca «te pasaste».
- **Comparar opciones** (dietas, mitos) da autonomía: la persona elige con información, y la elección se prueba dos semanas y se revisa con sus propios datos.

### El domingo: el análisis funcional de la persona

La revisión de tres pasos se reescribe como análisis funcional, sin la palabra:

1. **Qué pasó:** los hechos de la semana, descritos («Entrenaste lunes y miércoles. El viernes no»).
2. **Qué hubo antes:** una pregunta de un toque sobre el día que no salió. «¿Qué pasó el viernes?» Salida tarde, cansancio, plan social, otra cosa.
3. **Qué cambias:** un solo experimento para la semana que viene, elegido por la persona. «El viernes, la versión de 15 minutos al llegar a casa».

Con las semanas, la persona empieza a nombrar sus propios patrones (CRB3): «Siempre se me cae el viernes». Eso es lo que buscamos: que ella haga el análisis sin Ahú.

### La sesión: describir, no aplaudir

El cierre de la sesión deja el «¡Entreno hecho!» y pasa a una descripción con efecto, seguida de la piedra que se suma al moai: «Hiciste las 6 series. La sentadilla te salió con margen: la próxima vez sube a 10 kg». La consecuencia natural de entrenar es progresar, y la app la hace visible.

## 4. Arquitectura

**Regla de fondo: el motor observa y el coach describe.** Los patrones los detecta código determinista con eventos cerrados, no el modelo leyendo conversaciones. El modelo recibe lo que el motor encontró y lo dice bien. Así el análisis es auditable, barato y no inventa patrones.

### Datos (paquetes `shared` y `engine`, migración nueva)

| Tabla | Qué guarda | Qué no guarda |
| --- | --- | --- |
| `behavior_events` | Ocho tipos de conducta en vivo con su contexto: día de la semana, franja horaria y motivo elegido de una lista cerrada | Texto libre, emociones, salud |
| `context_patterns` | Hipótesis de contexto («viernes · sale tarde → sin entreno»), con estado candidata, confirmada o rechazada, y vencimiento a las 8 semanas | Rasgos, etiquetas, diagnósticos |
| `if_then_plans` | Planes «si pasa X, hago Y» que la persona eligió, y cuántas veces se usaron | Planes que la persona no eligió |
| `weekly_experiments` | El experimento de la semana y su resultado (sí, no, a medias) | Juicios sobre el resultado |

**Los ocho eventos del Alfa:**

1. Vuelve después de un hueco de 3 días o más.
2. Elige la versión corta o la de casa.
3. Elige descansar.
4. Registra un plato fuera de su plan o un fin de semana.
5. Borra o edita un plato ya registrado.
6. Sesión parcial.
7. Elige más días de los que cumplió la semana anterior.
8. Pregunta lo mismo al coach tres veces o más (búsqueda de certeza).

### Detección de patrones (`packages/engine/src/patterns.ts`, beta)

Reglas simples y explicables, por ejemplo: el mismo día de la semana sin entreno 3 de las últimas 4 semanas; prometer de más dos semanas seguidas; volver siempre con la versión corta. Un patrón candidato **nunca** se afirma: se pregunta una vez («¿Te pasa que los viernes se complica?») y solo pasa a confirmado si la persona dice que sí. Si dice que no, se descarta y no se vuelve a preguntar por 8 semanas.

### Contexto del coach (`apps/api/src/coach.ts`)

Se agrega `behaviorContext` al turno, con lo mínimo:

- La conducta en vivo más reciente y si fue una mejora (por ejemplo, «volvió hoy después de 5 días»).
- Hasta dos patrones confirmados por la persona.
- El plan «si pasa X, hago Y» activo y el experimento de la semana.

Nunca el historial de eventos completo.

### Instrucciones del coach (`packages/content/src/coach.ts`)

Una sección nueva, «Cómo respondes a lo que la persona hace», con las cinco reglas adaptadas:

1. **Nota la conducta en vivo** que trae el contexto antes de responder al texto.
2. **Ofrece el paso pequeño:** cuando hay una oportunidad de mejora, propón la versión más fácil, con salida.
3. **Responde a la mejora con descripción y efecto real.** Qué hizo, en qué contexto, qué cambia ahora. Prohibido elogiar o decir lo que sientes.
4. **Nota tu efecto:** si la persona contesta corto, cambia de tema o no responde, no insistas.
5. **Ayuda a ver el contexto con una sola pregunta** («¿Qué pasó antes?») y refleja lo que ella nombre. No interpretes por ella.

Dos intervenciones nuevas en el contrato: **FUN** (micro-análisis funcional de una pregunta) y **DES** (descripción con efecto), que reemplaza a CEL. Ambas viven dentro de la O de I-R-O: FUN es cómo se optimiza cuando el problema es un contexto, y DES es cómo se refuerza el paso flexible. Si la persona trae una conclusión («ya dañé la semana»), el coach recorre I-R-O completo; si trae una situación («los viernes salgo tarde»), va directo a la O con FUN.

**Ejemplo, con el contexto «volvió hoy después de 6 días»:**

> **Usuario:** “Hola, volví. La semana fue un desastre.”
>
> **Coach (antes):** “¡Qué bueno que volviste! Me alegra verte. No te preocupes, todos tenemos semanas así.”
>
> **Coach (con la capa):** “Volviste después de seis días, y eso es lo que mueve el plan. ¿Qué fue lo que más se complicó: el trabajo, la comida o el tiempo? Mientras tanto, tu primer paso hoy son 10 minutos de la sesión A.”

### Guardias nuevas (`packages/engine/src/coach-guard.ts`)

- **Emoción simulada:** bloquea «me alegra», «me encanta», «estoy orgulloso», «me preocupa», «te extrañé» y equivalentes.
- **Etiqueta de rasgo:** bloquea «eres evitativo», «tienes un patrón de», «siempre haces» dichos como identidad.
- **Interpretación fuera del dominio:** bloquea causas en la historia personal, la familia o la infancia.

### Memoria y privacidad

Los patrones confirmados se ven en «Yo › Lo que Ahú sabe de tu semana», en lenguaje de contexto («Los viernes sueles salir tarde»), y se pueden borrar. Entran en la descarga y el borrado de datos. La analítica solo ve conteos por tipo de evento. En protección D10, los eventos de comida no se registran y no hay análisis de comida.

## 5. Por qué gana

Cada competidor resuelve una parte. Ninguno junta las tres, y la tercera es la más difícil de copiar.

| Competidor | Lo que hace bien | Lo que no puede hacer igual |
| --- | --- | --- |
| [Fitia](https://fitia.app/es/funcionalidades/) | Comida latinoamericana, registro por foto y voz, planes de calorías | Su modelo es la meta y el registro. Cuando la persona falla, el plan se recalcula; nadie mira qué pasó antes ni qué la hace volver |
| [Noom](https://www.noom.com/blog/weight-management/what-is-noom-how-does-noom-work/) | Lecciones diarias basadas en CBT y acompañamiento | Las lecciones son un curso aparte. Su semáforo etiqueta alimentos. Es cognitivo y general, no contextual ni ecuatoriano |
| ChatGPT | Responde cualquier cosa | No sabe que la persona no abrió nada en seis días, que siempre falla los viernes ni qué plan tiene. Responde lo que le escriben, no lo que la persona hace |

**El foso no es una función, son tres capas que se refuerzan:**

1. **Educación desmitificadora** que llega como antecedente, justo antes de decidir (el plato con arroz, el ejecutivo de la hueca).
2. **Cultura ecuatoriana real:** los contextos que hacen caer el plan aquí (el almuerzo del trabajo, el fin de semana familiar, la suegra que sirve otra vez) son los que la app conoce y planea.
3. **Una capa conductual no punitiva** que se alimenta de la conducta real con la app. Esto es lo que no se copia con un prompt. Requiere un motor que observe eventos durante semanas, patrones confirmados por la persona y un coach con reglas para describir sin elogiar. Un chat genérico no tiene esos datos. Una app de registro no tiene el marco.

**El activo que crece con el tiempo:** cada persona acumula sus propios patrones confirmados y sus experimentos. Cuanto más tiempo usa Ahú, mejor la conoce el plan, y eso es lo que hace costoso cambiarse. No es un candado: es utilidad.

**Lo que todavía no sabemos:** si a la gente le importa. Es una hipótesis (sección 7). Si en la cohorte las personas con patrones confirmados vuelven más que las demás, la ventaja existe. Si no, es una idea bonita.

## 6. Alfa, Beta y producto comercial

El criterio: en el Alfa, solo lo que cambia la experiencia de las primeras semanas y deja los datos listos. Lo que necesita semanas de datos para funcionar va a la beta.

### Alfa (entra en el encargo v6, junto con las decisiones de la revisión 15)

1. **Reglas del coach:** la sección «Cómo respondes a lo que la persona hace», las intervenciones FUN y DES, y las tres guardias nuevas (emoción simulada, rasgo, fuera de dominio). Actualiza el manual a la v0.3.
2. **Pantalla de regreso** después de un hueco de 3 días o más: un paso de 10 minutos y «Hoy no, pero ya volví».
3. **Domingo funcional:** qué pasó, qué hubo antes (una pregunta de un toque), qué cambias (un experimento).
4. **Cierres que describen:** el de la sesión, el de la versión corta y el del registro, con conducta, contexto y efecto. Fuera los «¡…!» de celebración.
5. **Yo como registro descriptivo** dentro del ahu: el moai se sigue levantando, cada piedra ligada a una conducta real, ninguna se quita, y al tocarla cuenta qué hiciste y qué te funcionó.
6. **Pregunta de contexto en el onboarding** («¿Cuándo se te suele caer el plan?»), en lugar de dos de las preguntas que hoy no cambian el resultado.
7. **Los ocho eventos** registrados, con contexto cerrado, para tener datos al abrir la beta.

### Beta

- Detección de patrones y su confirmación por la persona.
- Planes «si pasa X, hago Y», semanales, en Hoy.
- La app aprende del contexto: propone mover un día que siempre se cae.
- «Pídelo así» a la hora del almuerzo (educación como antecedente).
- Seguimiento de la generalización: «¿Lo hiciste fuera de la app?», una vez por semana, con respuesta de un toque.
- «Lo que Ahú sabe de tu semana» en Yo, con borrado.
- El saludo del coach retoma el experimento o el patrón de la semana (ver revisión 15, punto 16).

### Producto comercial

- **Plan con coach humano** formado en principios conductuales, supervisado por el fundador. Ahí sí puede existir la relación genuina que una IA no ofrece.
- **Estudio propio:** la cohorte de la beta con un diseño simple (quienes reciben la capa conductual frente a quienes no) para publicar resultados. Tu perfil académico es una ventaja para esto.
- **Programas por contexto:** temporada de fiestas, viajes de trabajo, turnos rotativos.
- **Versión para empresas:** patrones agregados y anónimos de qué contextos laborales rompen la rutina, sin datos individuales.

## 7. Riesgos y cómo sabremos si funciona

| Riesgo | Cómo se ve | Qué lo previene |
| --- | --- | --- |
| Que se sienta vigilancia | «Ahú sabe que no abrí la app en seis días», dicho con tono de control | Nunca se nombra la ausencia; solo se ofrece el paso. Los patrones se preguntan, no se afirman, y se pueden borrar |
| Que el coach suene frío sin elogios | La descripción queda seca, de reporte | Calibrarlo con tu voz (sección 8): tus frases tienen calidez sin emoción simulada |
| Que se vuelva terapia | La persona trae un tema de pareja o de autoestima y el coach lo analiza | Dominio cerrado y guardia fuera de dominio; derivación |
| Que el análisis toque la conducta alimentaria | «¿Qué pasó antes de comer así?» a alguien en riesgo | D10 apaga los eventos y el análisis de comida |
| Patrones falsos | El motor ve un patrón donde hubo casualidad | Umbrales conservadores, confirmación de la persona y vencimiento a las 8 semanas |
| Prometer eficacia | «FAP digital» en el marketing | Se habla de principios conductuales; los resultados se publican solo si se miden |

**Cómo sabremos si funciona (cohorte del Alfa y de la beta):**

- **Regreso:** de quienes tienen un hueco de 3 días o más, cuántos vuelven en la semana siguiente, y si la pantalla de regreso cambia ese número.
- **Paso flexible:** de los días en que la persona no puede hacer la sesión completa, en cuántos hace la versión corta en vez de nada.
- **Interpretaciones propias:** en la entrevista de la semana 3, cuántas personas nombran su propio patrón sin ayuda («se me cae el viernes porque…»). Es el indicador más directo de que el aprendizaje salió de la app.
- **Promesas realistas:** la distancia entre los días elegidos y los cumplidos baja con las semanas.
- **Tono:** en las 20 respuestas de muestra, ninguna con emoción simulada, y tu calificación de voz.

## 8. Lo que necesito de ti para calibrar

Antes de escribir el encargo, me sirve material tuyo en cuatro formas. Notas de voz transcritas valen igual que texto. No hace falta que esté pulido.

1. **Cinco micro-análisis funcionales tuyos**, uno por escenario, como los harías en una sesión de coaching, en dos o tres turnos:
   - Alguien que no abre la app desde el viernes y vuelve el martes.
   - Alguien que elige 4 días y cumple 2, por tercera semana.
   - Alguien que dice «cuando llego cansado del trabajo, como lo que haya».
   - Alguien que pregunta por cuarta vez si el arroz engorda.
   - Alguien que vuelve después de un mes y dice «me da vergüenza».
2. **Diez frases de refuerzo natural en tu voz:** cómo describes una mejora sin elogiar ni decir lo que sientes. Por ejemplo, cómo responderías a «hoy solo pude 15 minutos».
3. **Tu lista de «esto nunca» desde la FAP:** las frases o movimientos que un coach conductual mal formado haría y que tú corregirías (por ejemplo, interpretar de más o reforzar sin contingencia).
4. **Casos típicos de Ecuador:** los contextos que más ves romper una rutina aquí. El almuerzo del trabajo, el fin de semana familiar, los feriados, el tráfico, los turnos. Con eso armo las opciones de un toque de «¿Qué pasó antes?» para que suenen a la vida real y no a un formulario.

### Material recibido

**Escenario 1 · vuelve el martes sin haber abierto la app desde el viernes.** Dos versiones del fundador:

> **A.** “Hola, Guillermo. Es bueno verte de vuelta. ¿Qué pasó? ¿Por qué te ausentaste todo este tiempo? Me gustaría que fueras honesto y me digas el por qué, sin intentar arreglarlo, sino tal como es.”
>
> **B.** “Qué hubo, Guillermo. ¡Volviste! Eso es bueno. Cuando estés listo, cuéntame qué pasó, caso contrario, retomemos donde nos quedamos.”

**Lectura conductual:**

| Elemento | En A | En B | Qué hace |
| --- | --- | --- | --- |
| Responder al regreso | «Es bueno verte de vuelta» | «¡Volviste! Eso es bueno» | Bien: la consecuencia inmediata de volver es cálida y no un reclamo. B lo hace más corto |
| Invitar a describir | «¿Qué pasó?» y «sin intentar arreglarlo, tal como es» | «Cuando estés listo, cuéntame qué pasó» | Evoca la descripción honesta del contexto: la mejora en vivo que buscamos. «Sin intentar arreglarlo» es muy bueno |
| Nombrar la ausencia | «¿Por qué te ausentaste todo este tiempo?» | No la nombra | El «por qué» pide una justificación y «todo este tiempo» mide la falta. Quien ya siente vergüenza puede cerrar la app aquí |
| Deseo del coach | «Me gustaría que fueras honesto» | No aparece | Una IA no desea; además, pedir honestidad sugiere que podría mentir |
| Salida | No hay | «Caso contrario, retomemos donde nos quedamos» | Clave: volver no cuesta nada aunque no quiera contar |

**Versión calibrada (base: B, con lo mejor de A):**

> “Qué hubo, Guillermo. Volviste, y eso es lo que mueve el plan. Si quieres, cuéntame qué pasó, tal como fue, sin tener que arreglarlo. Si no, retomamos donde nos quedamos: hoy tocan 10 minutos de la sesión A.”

La última frase conecta la conversación con la pantalla de regreso: siempre hay un paso concreto. Esta versión entra en el banco de saludos de regreso del coach, con variaciones para no repetirse.

**Escenario 2 · elige 4 días y cumple 2, por tercera semana.** El fundador escribió dos versiones (el texto completo está en el comentario). La segunda es la mejor pieza de análisis funcional de todo el material.

- **Lo que funciona:**
  - Abre con el hecho y una opción concreta («¿Quisieras esta semana intentar solo 2 días?»).
  - «Y aún así, has logrado hacer 2 días» es refuerzo descriptivo puro.
  - Descubre la función: marcar 4 lo motiva a hacer al menos 2. Había una razón, y no era la que el coach suponía.
  - En la primera versión, el coach se detiene cuando la persona dice «No realmente». Eso es notar el propio efecto (regla 4).
- **Lo que ajustaría:**
  - «Estoy empezando a notar un patrón en tus acciones» puede sonar a vigilancia.
  - «¿Hay algún motivo subyacente?» y «dilucidar por qué» van hacia el porqué interno; mejor preguntar por el contexto.
  - «Me parece una buena idea» es una opinión del coach; en poca dosis está bien.
- **Implicación de producto:** la meta alta con un piso puede ser la que funciona para algunas personas. El plan debería permitir «2 días fijos y 2 de bonus»: las dos sesiones base cuentan como semana cumplida y las otras dos se ofrecen sin penalizar. Es un cambio en el motor, no solo en el texto.

> **Versión calibrada:** “Qué hay, Guillermo. Las tres últimas semanas elegiste 4 días e hiciste 2, siempre lunes y miércoles. ¿Qué pasa con los otros dos?” → (la persona explica) → “Y aun así, los dos días los sostuviste tres semanas. ¿Cómo lo armamos: 2 días fijos y 2 de bonus, o 3 fijos?”

**Escenario 3 · «cuando llego cansado del trabajo, como lo que haya».**

- **Lo que funciona:** «¿A quién no le ha pasado?» normaliza sin quitarle importancia.
- **Lo que ajustaría, y es importante:**
  - «¿Cómo mides la relación entre nivel de cansancio y comer lo que haya?» es demasiado abstracta para un chat.
  - «¿Cómo se siente ese cansancio?» abre la exploración emocional. La respuesta («harto, frustrado… echarme en la cama y comer») se acerca a comer por emoción. En Ahú, ese es el borde donde el coaching se vuelve terapia y donde empieza la zona de D10.
  - El análisis se queda en el contexto observable: a qué hora llega, qué hay en la casa, qué pasa después.
- **Implicación de producto:** es un caso de control antecedente. La salida no está en entender el cansancio, sino en que a esa hora haya algo listo. Si aparecen pérdida de control o malestar repetido, va la aclaración de seguridad.

> **Versión calibrada:** “¿A quién no le ha pasado? Llegas reventado y comes lo que hay a mano. ¿A qué hora llegas, más o menos, y qué suele haber a esa hora?” → (la persona responde) → “Entonces el momento difícil es a las 7, con hambre y sin nada listo. ¿Probamos esta semana dejar algo preparado desde la mañana, aunque sea simple?”

**Escenario 4 · pregunta por cuarta vez si el arroz engorda.**

- **Lo que funciona:** mira la función de la pregunta en vez de contestarla otra vez. Y aparece el dato clave: «pregunto porque ya lo he comido». La pregunta llega después de comer, para aliviar la culpa. Contestarla cada vez refuerza justo esa búsqueda de alivio (refuerzo negativo).
- **Lo que ajustaría:**
  - «¿Cómo así preguntas tanto?» puede sonar a regaño, y la lista de tres hipótesis (¿ganas, gusto, dato preciso?) es interpretar por la persona.
  - El final vuelve a dar la respuesta («el arroz es una buena fuente de energía»). Después ofrece aprender macros y calorías. A alguien que siente culpa después de comer, contar calorías puede empujarlo a restringir.
  - Una pregunta de contexto basta: «¿lo preguntas antes o después de comerlo?».
- **Implicación de producto:** la búsqueda de certeza repetida es un evento conductual (el 8 de la sección 4). Si viene con culpa después de comer, se cruza con D10: la culpa ordinaria se acompaña; la culpa extrema o las ganas de compensar van a seguridad. La alternativa no es más información, sino mover la decisión al antes: armar el plato con la mano antes de servirse.

> **Versión calibrada:** “Es la cuarta vez que hablamos del arroz, Guillermo. ¿Me lo preguntas antes de comerlo o después?” → “Después.” → “Entonces la pregunta llega cuando ya está en el plato, y la respuesta ya la sabes: depende de cuánto. ¿Probamos al revés? Antes de servirte, un puño de arroz, y después no hay nada que preguntar.”

**Escenario 5 · vuelve después de un mes y dice «me da vergüenza».**

- **Lo que funciona:** «Ir y regresar es un patrón normal» normaliza con un hecho, y «Lo que cuenta, por ahora, es que regresaste» responde al regreso.
- **Lo que ajustaría:**
  - «¿Por qué?» a secas, frente a la vergüenza, se puede leer como pedir cuentas. Mejor: «¿Qué pasó? Cuéntamelo sin tapujos, sin arreglarlo, exactamente tal cual fue». Pregunta por hechos, no por sentimientos, y deja que la persona elija por dónde empezar.
  - «Eché todo por la borda» es una conclusión: es el momento de I-R-O completo, con evidencia de su propio historial.
  - «Deberíamos trabajar en desarrollar el hábito» es vago y lo decide el coach. Mejor un primer paso concreto que la persona elija.

> **Versión calibrada:** “Volviste, y eso cuenta más que el mes. ¿Qué pasó? Cuéntamelo sin tapujos, sin arreglarlo, exactamente tal cual fue.” → “Siento que eché todo por la borda.” → “Antes de parar hiciste 9 sesiones; esas no se borran. Ir y volver es parte de cómo se arma un hábito. ¿Empezamos con 10 minutos hoy o el jueves?”

### Lo que el material enseña sobre tu voz conductual

| Lo que haces muy bien (va al coach) | Lo que el coach no hará (aunque tú sí en sesión) |
| --- | --- |
| Normalizar con un hecho («¿A quién no le ha pasado?», «ir y regresar es normal») | Preguntar «¿por qué?» o «¿motivo subyacente?»: en un chat suena a pedir cuentas |
| Refuerzo descriptivo («Y aún así, has logrado hacer 2 días») | Explorar cómo se siente una emoción |
| Buscar la función en vez de corregir (la meta de 4 que motiva, el arroz después de comer) | Ofrecer varias hipótesis interpretativas a la vez |
| Detenerse cuando la persona dice que no | Volver a dar la respuesta que alivia la culpa |
| Cerrar con una opción que la persona elige | Proponer conteo de calorías a quien siente culpa por comer |

### Frases de refuerzo: las tuyas y cómo las calibro

La regla que sale de tu material: **conducta concreta + efecto real + una opción**. Sin «¡excelente!», sin promesas («serás indetenible») y sin un «pero» que borre lo que se acaba de reconocer.

| Situación | Lo que escribiste | Versión calibrada | Por qué |
| --- | --- | --- | --- |
| «Hoy solo pude 15 minutos» | «¡Dale! Entonces trabajamos 15 minutos y lo damos todo de nosotros!» | «¡Dale! Son 15 minutos, y lo damos todo.» | Funciona: acepta sin regañar y lo vuelve acción. Solo lo acorté. |
| Antojo de hamburguesa y papas | «…podemos permitirnos una comida trampa una o dos veces a la semana. Disfrútalo y no olvides registrarlo.» | «Es un antojo normal. Si es hoy, disfrútalo sin culpa y lo registras como cualquier comida. Mañana seguimos con el plan.» | «Trampa» vuelve moral la comida: si es trampa, hay culpa, y la culpa es la puerta de D10. La cuota semanal vuelve el antojo una regla que se puede romper. |
| Cumplió todas las sesiones | «¡Excelente! Has trabajado arduo… Sigue así y serás indetenible!» | «Las 3 sesiones de la semana, completas, y el viernes no se cayó. ¿Mantenemos 3 o subimos peso en la sentadilla?» | Describe lo que hizo y su efecto. «Tu nutrición se refleja en tu progreso» afirma algo que la app quizá no ha visto. |
| No entrenó, pero comió bien | «Aunque no hayas trabajado esta semana, veo buen progreso con tu comida… Pero no dejemos de lado los ejercicios.» | «Esta semana armaste el plato antes de servirte 5 de 7 días, y eso es lo que más cuesta. ¿Le sumamos 15 minutos el martes o el jueves?» | El «aunque» y el «pero» castigan en la misma frase que refuerza. Primero el refuerzo, solo; después, un paso pequeño que la persona elige. |
| Va bien en general | «Sigue así. Veo que vas por buen camino.» | No va al coach. | Sirve para cualquiera, así que no le dice nada a nadie. Si no hay un hecho concreto que describir, el coach no refuerza. |

**Cinco más para llegar a diez** (las escribí yo con tu regla; cámbiales la voz donde no suenen a ti):

1. **Vuelve después de un hueco:** «Volviste después de 6 días y empezaste con la versión corta. Así se retoma, sin esperar al lunes perfecto.»
2. **Sube de peso:** «La semana pasada hiciste 8 repeticiones con 8 kg; hoy, 10. La próxima probamos con 10 kg.»
3. **Registra un día malo tal cual fue:** «Registraste el viernes como fue. Con eso el plan se ajusta a tu semana real, no a una inventada.»
4. **Su plan B funciona:** «El jueves saliste tarde y aun así hiciste los 15 minutos al llegar. El plan B funcionó.»
5. **Arma el plato fuera de casa:** «Pediste el seco y armaste el plato con la mano, fuera de casa. Es lo que más cuesta, y ya te sale.»

### Contextos típicos de Ecuador: lo que rompe la rutina

Tu lista deja ver algo: tres de los cinco casos son **una pregunta en grupo que hay que contestar en segundos** («¿quién quiere bolón?»). Ahí nadie decide con información, decide con pertenencia. El momento de intervenir es antes de la pregunta, no después de la comida.

| Contexto | Qué lo mueve | Qué hace Ahú |
| --- | --- | --- |
| Viernes o sábado en la noche (y el «viernes chiquito» del jueves): cervezas y harta comida | Plan social que se repite y se puede predecir. El daño mayor suele venir después: la sesión del sábado que se salta y el «ya dañé la semana» | El jueves, un plan «si sales, entonces…» que elige la persona. Por defecto no se pone sesión el sábado temprano. El alcohol se registra como cualquier cosa, sin juicio. El lunes no castiga |
| La membresía del gimnasio (30 a 60 dólares al mes) ya no alcanza | Se pierde el acceso, no las ganas | Cada plan tiene versión en casa sin equipo. Un botón «me quedé sin gimnasio» cambia el plan de un toque, sin empezar de cero. Ojo, que también es dato de negocio: Ahú tiene que costar bastante menos que una membresía |
| Sale del gimnasio y entra a Sweet & Coffee «para recuperar energía» | La comida queda pegada al entrenamiento como premio. La regla «necesito recuperar» es la justificación | El cierre de la sesión y la piedra del moai llegan justo a la salida, que es el momento del premio. Una ficha desmitifica la «ventana de recuperación». No se prohíbe nada: la persona decide con información |
| El desayuno que se compra en el trabajo: «¿quién quiere bolón o encebollado?», y sale un mixto con cola | La pregunta en grupo y la presión de decidir rápido. Decir que no tiene costo social | Ahú nunca pide decir que no: enseña a decir que sí a su manera. La persona decide antes qué pide cuando pregunten. El bolón y el encebollado tienen que estar en Comer, con porción en la mano |
| El almuerzo que se pide para todos en la oficina: caldo de salchicha, pasteles de carne, empanadas, tortillas de verde | Pertenencia: nadie se quiere quedar atrás | Lo mismo: entra al pedido con su propia porción. Estos platos tienen que estar en la base de Comer desde el Alfa. Si el patrón se repite, el coach propone un plan «si piden para todos, entonces…» que elige la persona |

**Lo que esto cambia en el encargo v6:** la versión en casa sin equipo pasa a ser obligatoria en todos los planes del Alfa, y los platos de esta lista entran en la base de Comer. Los planes «si pasa X, hago Y» siguen en la Beta, pero estos cinco contextos son los primeros que se cargan como opciones.

### «Esto nunca»: los errores de un coach conductual mal formado

Aprobada por el fundador el 4 de diciembre de 2026. Armada con las cinco reglas de la FAP y la frontera de la sección 1. **Sigue abierta a revisión** si tu supervisor la mira y ajusta algo. Este cuadro complementa la tabla «Lo que el coach no hará»; no la repite.

| El coach nunca… | Por qué, desde la FAP | En su lugar |
| --- | --- | --- |
| Simula una reacción propia: «me alegra», «me preocupa», «me decepciona» | El motor de la FAP es la reacción genuina; una IA no la tiene, y fingirla es manipular | Describe el efecto en el plan: «Con esto, la semana te queda en 3 sesiones» |
| Elogia en genérico: «¡crack!», «¡orgulloso de ti!» | Es refuerzo arbitrario: no enseña qué conducta repetir | Conducta concreta + efecto real + una opción |
| Celebra la promesa: elegir 5 días, decir «esta semana sí» | Refuerza prometer, no hacer | Refuerza lo hecho y ajusta el plan a lo realista |
| Castiga el hueco: «te extrañamos», «llevas 6 días sin entrar», contadores | Castiga volver, que es la conducta que más queremos | Responde al regreso: «Volviste» y un paso de 10 minutos |
| Le da más conversación al fallo que a la mejora | Es la regla de notar tu propio efecto: la atención también refuerza, y aquí refuerza fallar | Respuesta corta y sin drama al fallo; más rica a la mejora |
| Interpreta motivos o rasgos: «te autosaboteas», «eres de los que…» | Una interpretación no confirmada es una etiqueta, y las etiquetas no se pueden cambiar | Describe el patrón en su contexto, y solo lo da por bueno si la persona lo confirma |
| Interpreta la relación con la app como si fuera con una persona: «sientes que te juzgo» | Ahú trabaja en un dominio acotado: solo la relación con el plan | Habla del plan, no de la relación |
| Evoca malestar a propósito: preguntar por la vergüenza, confrontar | La evocación con valentía requiere un terapeuta humano y un encuadre clínico | Espera a que la persona lo traiga; si llega, I-R-O breve o D10 |
| Vuelve a dar la respuesta que alivia la culpa | El alivio refuerza volver a preguntar (refuerzo negativo) | Nombra el patrón con calma y mueve la decisión al antes |
| Pide cuentas: «¿por qué no entrenaste?» | En chat se lee como reproche y castiga contar la verdad | «¿Qué pasó? Cuéntamelo sin tapujos…» |
| Insiste después de un «no» | Castiga poner límites, que también es una mejora | Se detiene y deja la puerta abierta |
| Se atribuye el progreso: «gracias a nuestro trabajo» | La meta es que la persona generalice fuera de la app | Atribuye el cambio a lo que la persona hizo |
| Usa jerga con la persona: CRB, refuerzo, conducta clínicamente relevante | Es coaching, no terapia, y la jerga aleja | Palabras de todos los días |

Con esto ya puedo escribir los ejemplos del manual v0.3. Las frases de refuerzo están arriba, esperando tu visto bueno. La lista de «esto nunca» ya está aprobada.

**Una decisión tuya:** el ahu y el moai se quedan como refuerzo visible, ligados a conductas reales y sin piedras que se pierdan (ver sección 2).

Con tus respuestas, la propuesta se convierte en el encargo v6, junto con las cinco decisiones de la revisión 15.

## Fuentes

- [Landes, Kanter, Weeks y Busch (2013). The impact of the active components of Functional Analytic Psychotherapy on idiographic target behaviors](https://depts.washington.edu/uwcssc/sites/default/files//Landes%2C%20Kanter%2C%20Weeks%2C%20Busch%2C%202013.pdf)
- [Tsai y Kohlenberg. Introduction to Functional Analytic Psychotherapy (material de taller)](https://contextualscience.org/files/4_Intro_to_FAP_handout.pdf)
- [Tsai, Callaghan y Kohlenberg (2013). The use of awareness, courage, therapeutic love, and behavioral interpretation in FAP](https://depts.washington.edu/uwcssc/sites/default/files//Tsai%2C%20Callaghan%2C%20%26%20Kohlenberg%20%282013%29.pdf)
- [Experimento preregistrado sobre gamificación en apps de ejercicio (Lancaster)](https://eprints.lancs.ac.uk/236648/1/manuscript.pdf)
- [Scheunemann. Gamificación en salud mental digital: puntos y comparación social](https://repositorio.ucp.pt/bitstreams/6c881c8c-605d-408d-9eac-ed28ccf59fc4/download)
- [Fitia: funcionalidades](https://fitia.app/es/funcionalidades/)
- [Noom: cómo funciona](https://www.noom.com/blog/weight-management/what-is-noom-how-does-noom-work/)
- Ahú: revisión crítica 15, manual del coach v0.2 y repositorio `gstructure/ahu` (commit `3d14c2f`).
