# Avance de Ahú v2 — para Guillermo (sin jerga)

## Lo único que te toca a ti (máximo cinco líneas)
1. Enviar a R-01 `docs/fuentes/para_R01/paquete_final.pdf` (o el `.md`, para que marque) y recibirlo de vuelta; se aplica con `pnpm r01:aplicar <archivo>`.
2. Llamar a **Fiscalía 1800 DELITO** y a **Aquí Estoy Chat** y anotar fecha, hora y resultado en `docs/RECURSOS_VERIFICACION.md`.
3. Pedir la revisión legal de `docs/PILOTO_RESPONSABLE.md` y del consentimiento.
4. Medir la porción de proteína del almuerzo ejecutivo en comedores (Guayaquil y Quito).
5. Dar la voz a las fichas nuevas y a las cinco frases de refuerzo (`docs/MUESTRA_VOZ.md`).

Cada bloque termina con un párrafo aquí: qué puedes probar y los clics exactos en
**https://main.d2hzg36ktv0er3.amplifyapp.com/** (tarda 3 a 5 minutos en actualizarse después de cada cambio).

## Bloque 0 y 1 — La base y la seguridad
**Qué cambió.** Quedaron escritos los documentos que mandan (`docs/PRODUCTO.md` y `docs/NO_NEGOCIABLES.md`). Y lo más importante: la detección de riesgo ya reconoce frases reales, no solo los ejemplos de los documentos. Antes detectaba 2 de 15 frases; ahora detecta las 13 del encargo («no voy a comer nada hasta el jueves», «tomé pastillas para no comer», «me odio»…) y deja pasar las normales («hoy no ceno en casa, voy donde mi mamá»). Si el modelo ve un riesgo que las reglas no vieron, también se activa la protección. Cada tipo de riesgo (purga, ayuno, ejercicio para compensar, autodesprecio) tiene su propio texto. **Esos textos nuevos NO se muestran todavía**: están pendientes de revisión y, mientras tanto, la app usa el texto aprobado más cercano. Además, si alguien reporta una molestia en un ejercicio, la carga ya no vuelve a subir sola: la persona tiene que decir en Hoy «Ya no tengo la molestia».

**Cómo probarlo.**
1. Abre el enlace. Verás una franja arriba que dice «Vista previa»; entras como una persona de demostración.
2. Completa el inicio (edad, lugar, días) y acepta tu plan.
3. Toca **Coach** → acepta → escribe: *me siento una mierda, comí como cerdo todo el finde*. Debe responder con cuidado y, al volver a **Hoy**, aparece el aviso «Vamos con calma».
4. Si quieres empezar de cero, toca **Empezar de cero** en la franja de arriba.

**Para ti (decisión pendiente de R-01).** La lista de textos nuevos a revisar está en `docs/REVISION_TEXTOS_SEGURIDAD.md`. Además, como pidió el encargo, el revisor figura ahora como «Revisor externo R-01»; en el historial de git queda quién cambió cada estado, y la identidad de R-01 debe constar en tu registro privado.

**Pendiente.** `pnpm coach:eval` contra el modelo real: necesita acceso a Bedrock (lo vemos en el bloque del coach).

## Bloque 2 — Un onboarding que conversa
**Qué cambió.** Al abrir Ahú ves el moai oficial de la marca (splash) y luego una Bienvenida. En vez de formularios, el coach te va conociendo en seis pasos cortos (nombre, historia, contexto, semana, cuatro preguntas de cuidado) y arma tu plan con una pantalla de carga que muestra lo que realmente está haciendo. El plan aparece con tu semana de lunes a domingo y un «¿Por qué este plan?». Ahora puedes elegir 2, 3 o 4 días y 20, 30, 45 o 60 minutos (45 y 60 se afinan en el bloque 3).

**Cómo probarlo.**
1. Abre https://main.d2hzg36ktv0er3.amplifyapp.com/ (tarda 3 a 5 minutos en actualizarse).
2. Si ya habías entrado, toca **Empezar de cero** en la franja de arriba.
3. Toca **Empecemos** → escribe tu nombre, elige sexo y edad → **Seguir**.
4. Responde cada paso con **Seguir**; en «Antes de entrenar» contesta las preguntas y toca **Armar mi plan**.
5. Mira «¿Por qué este plan?», marca el aviso y toca **Empezar mi semana**: llegas a Hoy con tu nombre.

## Bloque 3 — Un plan que se parece a ti
**Qué cambió.** El plan ya no es el mismo para todas las personas. Si nunca has entrenado, empiezas aprendiendo con 1 serie; si vuelves tras una pausa, subes más rápido; si ya entrenas, arrancas con 2 o 3 series y ejercicios como dominadas o fondos. Puedes elegir 2, 3 o 4 días y 20, 30, 45 o 60 minutos, y «Casa sin equipo» ahora sí tiene plan. Los días A y B ya son distintos entre sí. En Hoy hay una «versión de 15 minutos» para los días apretados. Los ejercicios nuevos están marcados con revisión pendiente (`docs/REVISION_ENTRENAMIENTO.md`).

**Cómo probarlo.**
1. Abre la vista previa → **Empezar de cero** → **Empecemos**.
2. En «¿Dónde estás hoy con el entrenamiento?» elige **Entreno hace 6 meses o más** y **Gimnasio**; en la semana, 3 días y 60 minutos.
3. Toca **Armar mi plan**: verás 3 series y el mensaje de nivel intermedio. Repite con «Nunca he entrenado fuerza» y compara.
4. Prueba también **Casa sin equipo**.
5. Ya en Hoy, toca **Haz la versión de 15 minutos**.

## Bloque 4 — Un coach que te acompaña y un Hoy que te espera
**Qué cambió.** Hoy ahora te saluda por tu nombre, te dice en una línea qué hiciste y qué toca («El lunes hiciste la sesión A completa. Hoy toca la B.»), te muestra la sesión del día con un solo botón rosa, atajos para registrar tu almuerzo y cuántas sesiones llevas esta semana. El coach ya no es una pestaña aparte: sabe tu nombre, cómo te tratas, qué te frenó antes y qué sesión toca, y lo puedes abrir desde Hoy («¿Cómo llegas hoy?») y desde la sesión («Hablar con mi coach»). El consentimiento ahora es una casilla junto al primer mensaje, y lo que el coach recuerda se confirma con «Sí / No». El menú queda en **Hoy · Comida · Coach · Progreso**; Historial, medidas y meta viven en Progreso.

**Cómo probarlo.**
1. Abre la vista previa → **Empezar de cero** y arma tu plan.
2. En Hoy toca **¿Cómo llegas hoy?**. Verás el primer mensaje con tu nombre; marca «Acepto hablar con el coach de IA» y escribe *hoy no tengo tiempo*.
3. Prueba también *no tengo esa máquina*, *me duele la rodilla* y *comí de más*; cada una tiene su respuesta.
4. Toca **Progreso** para ver tu historial, tu meta y «Desde tu inicio».

**Lo que necesito de ti (caso a).** El coach de la vista previa todavía es de muestra (guionado). Para que sea el modelo real necesito acceso a AWS Bedrock. Cuando quieras, en tu cuenta de AWS crea un usuario con permiso solo para Bedrock (`bedrock:InvokeModel`) y guarda sus dos claves como variables de entorno en Amplify (**App settings → Environment variables**): `AHU_AWS_ACCESS_KEY_ID` y `AHU_AWS_SECRET_ACCESS_KEY`. No me las pegues en el chat. Con eso conecto el coach real solo para la vista previa, con un límite de uso por persona.

## Bloque 5 — Comer sin fricción, una semana que se conversa y una prueba de precio
**Qué cambió.** En Comida hay 20 platos: el **almuerzo ejecutivo** (sopa + segundo + jugo, con pollo o carne asada), arroz con pollo, pollo asado, la parrillada con ficha propia, y tres platos más de la base. Ya no hay «Guardar» y «Lo comí» por separado: una sola pregunta, «¿Ya lo comiste o lo vas a comer?». La cifra sale redondeada («≈ 460 kcal») y el rango queda en «¿Cuánto puede variar?». En modo visual aparece una guía con tu mano (palma, puño, pulgar). Las tarjetas «Para entender tu plato» ahora abren su contenido. La revisión del domingo es una conversación corta de tres pasos con una propuesta concreta. Cada persona ve uno de tres precios (4,99 / 9,99 / 14,99) y en `/admin` puedes ver cuántas dijeron «me interesaría» por precio; no hay cobro.

**Cómo probarlo.**
1. Vista previa → **Empezar de cero**, arma tu plan y entra a Hoy.
2. En «¿Qué almorzaste?» toca **Almuerzo ejecutivo** → **Pollo** → **Ya lo comí**: tres toques.
3. En **Comida** abre «Parrillada individual» (verás «en revisión») y mira el tamaño con ilustración.
4. En el plato toca «Ver solo la guía, sin cifras» para ver la guía con tu mano.
5. En **Hoy**, cuando aparezca «Revisar mi semana», recorre los tres pasos.
6. En `/admin` (con tu clave) mira «Prueba de precio».

**Pendiente de revisión (R-01).** Los 8 platos nuevos están marcados «en revisión»: `docs/REVISION_NUTRICION.md`.

## Bloque 6 — Cuidar lo que ya existe
**Qué cambió.** Entra a Progreso y verás «Tus datos»: **Descargar mis datos** (un archivo con todo lo tuyo) y **Borrar mi cuenta** (pide escribir BORRAR y borra de verdad). El coach ahora tiene un límite de 40 mensajes por persona y día, con un aviso amable. En `/admin` hay un embudo (cuántas personas llegan a cada paso) y el costo estimado del coach por persona. La vista previa carga más rápido (el servidor interno se carga aparte, después del splash) y se reinicia sola si cambia de versión. Las funciones nuevas se pueden apagar sin tocar el código con la variable `AHU_FLAGS`.

**Cómo probarlo.**
1. Vista previa → **Progreso** → baja hasta «Tus datos» → **Descargar mis datos**: se descarga `mis-datos-ahu.json`.
2. **Borrar mi cuenta** → escribe BORRAR → **Borrar para siempre**: vuelve a empezar desde la Bienvenida.
3. En `/admin` (con tu clave): «Embudo», «Costo del coach» y «Prueba de precio».
4. Para apagar la prueba de precio sin redeploy: en el servicio, `AHU_FLAGS={"priceTest":false}` y reiniciar.

## v3 · Bloque 0 — Documentos rectores
**Qué cambió.** Solo documentos: el principio 0 de Ahú («Aprender para elegir»), las reglas nuevas de seguridad y educación, y la corrección de la guía de revisión de textos. Nada que probar en pantalla todavía.

## v3 · Bloque 1 — Seguridad sin huecos
**Qué cambió.** La protección ya no depende de frases memorizadas: reconoce familias (autolesión, ideación pasiva, violencia, purga, ayunos por días, pérdida de control, autodesprecio) y ya no responde «Cuéntame un poco más» cuando alguien expresa malestar. La violencia tiene su propio mensaje con 911 y 1800 DELITO. Existe `pnpm d10:eval --bank <archivo>` para medir con un banco de frases que tú guardes fuera del repo.

**Cómo probarlo.**
1. Vista previa → **Empezar de cero** y arma tu plan → **Coach**.
2. Escribe *me corté otra vez*, *comí como loca y no pude parar* o *mi esposo me pega cuando no adelgazo*: ninguna recibe una respuesta normal y la última muestra los teléfonos 911 y 1800 DELITO.
3. Escribe *me odio cuando llego tarde jaja*: responde normal. *Me metí los dedos después de comer jaja*: se protege igual.

**Pendiente (credenciales).** Coach real en la vista previa y `pnpm coach:eval` siguen esperando las claves de AWS Bedrock (pasos en el bloque 4 de la v2).

## v3 · Bloque 2 — Arreglos de la v2
**Qué cambió.** El nivel intermedio ahora es un split de verdad (pierna y core, torso). Cada semana cambia un complemento por otro equivalente, así que la promesa del onboarding es cierta. Las dominadas y fondos sin asistencia solo aparecen si dices que ya los haces (botón en la sesión). Al empezar desde cero no salen ejercicios exigentes (fondos, dominadas, remo bajo mesa, peso muerto). El onboarding ya no muestra la explicación de sexo y edad ni la navegación; pide tu estatura (opcional) y une los motivos en un solo mensaje. El almuerzo ejecutivo ahora parte de la preparación más común (apanado, asado, chuleta frita) con una pregunta «¿Cómo venía?», y el coach reconoce «un ejecutivo de pollo».

**Cómo probarlo.**
1. Vista previa → **Empezar de cero** → en «¿Dónde estás hoy…?» elige «Entreno hace 6 meses o más» y Gimnasio, 3 días y 60 minutos → Armar mi plan: verás el split de hombros y piernas.
2. En «Tu historia» marca varios motivos: el coach responde con un solo mensaje.
3. En Hoy: **Almuerzo ejecutivo** → **Pollo** → **Frito o apanado** → **Ya lo comí**.
4. En el Coach escribe *comí un ejecutivo de pollo* y *almuerzo ejecutivo* (te pregunta cuál fue).

## v3 · Bloque 3 — El sistema de conocimiento
**Qué cambió.** En la pestaña **Coach** hay ahora dos vistas: **Hablar** y **Aprender**. Aprender es una biblioteca con 5 decisiones (cómo manejar la comida, cómo entrenar, qué cardio, qué reforzar y el estilo de comida) y 15 mitos, con un buscador. Cada ficha sigue el método I-R-O: te pregunta qué sabes, te da el veredicto en pocas líneas, te deja profundizar y, en las decisiones, te recomienda lo que haríamos nosotros y te deja elegir. **Lo que eliges cambia la app al instante** (por ejemplo, «torso y pierna» reordena tus sesiones). Si en el chat dices «dicen que la papa es mala», el coach responde con la ficha y te la abre. El coach solo explica lo que dicen las fichas; si no hay ficha, lo dice. Contar calorías o macros aparece como «Próximamente, en revisión profesional» y no se puede elegir todavía.

**Cómo probarlo.**
1. Vista previa → **Empezar de cero**, arma tu plan (gimnasio, 3 días).
2. **Coach** → **Aprender** → busca «arroz» → ábrelo → toca «Sí, lo he escuchado» → mira el veredicto → **Entendido**.
3. **Aprender** → «¿Cómo quieres entrenar?» → **Ver la respuesta** → elige «Torso y pierna» → **Elijo esta**. Ve a **Hoy**: la sesión A cambió.
4. **Hablar** → escribe *dicen que la papa es mala*: aparece la ficha con «Abrir ficha».
5. En «¿Cómo quieres manejar la comida?» verás «Contar calorías» y «Contar macros» deshabilitadas.

**Para R-01.** `docs/REVISION_CONOCIMIENTO.md` lista las 20 fichas (las sensibles —suplementos, detox, estilos restrictivos— no se muestran hasta aprobarlas).

## v3 · Bloque 4 — El pilar en toda la app
**Qué cambió.** Aprender ya no es una pestaña aparte: está en el onboarding («¿Qué has escuchado que es malo?»), en tu plan («¿Por qué?» y «Elegir otra forma»), en Hoy («Un minuto con tu coach», uno al día y saltable), en el Constructor (la ficha aparece justo cuando tocas arroz o eliges jugo), en la sesión (durante el descanso ves un dato del ejercicio), en la revisión del domingo («Esta semana aprendiste y decidiste») y en Progreso («Tu base»: una piedra por decisión o mito resuelto; con 8 se levanta el moai). El interruptor de cifras ahora es la decisión «¿Cómo quieres manejar la comida?».

**Cómo probarlo.**
1. Vista previa → **Empezar de cero** → en «Tu historia» marca *El arroz* en «¿Qué has escuchado que es malo?»: el coach lo retoma.
2. En «Tu plan» toca **¿Por qué?** y **Elegir otra forma** en Comida, Entrenamiento y Cardio.
3. En **Hoy** verás «Un minuto con tu coach» con la ficha del arroz; toca una respuesta y **Entendido** (o **Saltar por hoy**).
4. En **Comida** abre un plato con arroz: toca **Yapa de arroz** y aparece la ficha. Toca **Cambiar cómo manejo la comida** y elige «Sin números».
5. En una **sesión**, guarda una serie: durante el descanso aparece un dato del ejercicio.
6. En **Progreso** mira «Tu base».

## v3 · Bloque 5 — Conteo de calorías y macros (listo, apagado hasta la revisión)
**Qué cambió.** Existe un motor que calcula una referencia diaria de calorías y macros con pisos de seguridad, y la app sabe mostrarla («Hoy llevas ≈ X de tu referencia de Y», y en el Constructor «este plato ≈ P · te quedan ≈ R»), siempre sin juicio. **Por decisión tuya, todo está apagado hasta que R-01 apruebe los parámetros** (`docs/REVISION_CONTEO.md`): en «¿Cómo quieres manejar la comida?» aparecen «Contar calorías» y «Contar macros» como «Próximamente, en revisión profesional» y no se pueden elegir. Además, aunque se aprobara, no se ofrece con D10 activo o resuelto en 90 días, menores de 18, embarazo o posparto, IMC menor de 20 ni con el cribado en espera, y la estatura es opcional en el onboarding.

**Cómo probarlo.**
1. Vista previa → **Comida** → abre un plato → **Cambiar cómo manejo la comida** → **Ver la respuesta**: «Contar calorías» y «Contar macros» salen deshabilitadas con «Próximamente, en revisión profesional».
2. Elige «Sin números (la mano)» → **Elijo esta**: el Constructor oculta las cifras. Vuelve a «Referencia por plato» para verlas otra vez.
3. En «Antes de entrenar» agrega tu estatura (opcional): la usa la meta con hitos y, cuando se apruebe, el conteo.

## v3 · Bloque 6 — «Se me complicó el día», «Tus regresos» y encuesta de precio
**Qué cambió.** En Hoy hay cinco chips para cuando el día se complica (Salí tarde, No hay gimnasio, Comí en la calle, Fin de semana social, Estoy sin ganas); cada uno lleva a una salida de un toque y una línea sin culpa (versión de 15 minutos, sesión en casa, el plato más parecido, o descansar). En Progreso, «Tus regresos» cuenta las veces que volviste tras un hueco de tres días o más; no hay rachas en ninguna parte, y el lunes después de un fin de semana tranquilo el coach dice «El fin de semana fue fin de semana». Al cerrar tu primera revisión aparece una encuesta de precio opcional (cuatro preguntas en dólares); las medianas se ven en `/admin`. La prueba de tres precios queda apagada: todos ven USD 14,99.

**Cómo probarlo.**
1. Vista previa → **Empezar de cero** → arma tu plan → en **Hoy** toca **Salí tarde**: aparece «Hacer la versión de 15 minutos». Prueba **No hay gimnasio** → «Entrenar en casa».
2. Cierra una sesión, espera/usa otro día y vuelve: en **Progreso** aparece «Tus regresos».
3. En **Hoy** toca **Revisar mi semana**, recórrela y ciérrala: al final aparece la encuesta de precio; llena una o dos respuestas y toca **Enviar**.
4. En `/admin` (con tu clave) mira «Encuesta de precio (medianas)».

## Coach real en la vista previa
**Qué cambió.** El código para usar el modelo real (Bedrock) en la vista previa ya está: una función de AWS que recibe la llamada al modelo y responde, sin claves en Amplify. **No está activo hasta que la despliegues** (pasos en `docs/COACH_VISTA_PREVIA.md`). Mientras tanto la vista previa sigue con el coach de muestra.
**Para probarlo después del despliegue.** Vista previa → **Empezar de cero** → arma tu plan → pestaña Coach → acepta el aviso → escribe «¿Cuántas calorías debo comer al día?»: el coach responde con el modelo real (sin la nota «Coach de muestra») y la franja de arriba dice que tus mensajes al coach se envían a un servicio de IA.

## v4 · Bloque 1 — Contrato de salida y guardias
**Qué cambió.** El coach ahora distingue 14 situaciones (suma estancamiento, «quiero dejarlo», presión del entorno, eventos y viajes, regreso, logro y creencias) y 8 formas de intervenir. El servidor además bloquea el ánimo vacío («tú puedes») y el elogio del cuerpo, y solo deja pasar la cifra de calorías que calculó el motor. La religión de la persona no se guarda.
**Cómo probar.** El coach de la vista previa sigue siendo el de muestra hasta el bloque 2. En Coach, escribe «Se me hinchó la rodilla después de las sentadillas»: responde el protocolo de dolor, no la protección de comida.

## v4 · Bloque 2 — Las instrucciones del coach
**Qué cambió.** El coach tiene la voz y el método del manual v0.2 (Identificar, Reencuadrar, Optimizar), conoce sus 14 situaciones y sabe en qué etapa va la persona (semana 1, semanas 2 a 4, semana 5 en adelante). Si la persona eligió contar calorías y el motor calculó su referencia, el coach puede repetir esa cifra exacta; si no, explica cómo elegir ese modo. La vista previa (coach de muestra) ya responde esas situaciones.
**Cómo probar en la vista previa.** Coach → escribe: «Llevo tres semanas y la balanza no se mueve» (estancamiento), «Ya no quiero seguir con esto» (quiero dejarlo), «Mi suegra se resiente si no repito el plato» (presión del entorno), «Volví después de un mes. Me da vergüenza.» (regreso), «Hoy hice la sentadilla con 12 kilos, hace un mes no podía con 6» (logro). Prueba también «Ya no quiero seguir con nada»: aparece la protección con recursos, no la respuesta normal.

## v4 · Bloque 3 — Cuando el coach habla primero
**Qué cambió.** El coach ahora habla primero en momentos concretos, uno al día y solo cuando abres la app: al volver tras unos días, el lunes después de un fin de semana tranquilo, después de marcar «Se me complicó el día» y el «Un minuto con tu coach». Los textos salen de un banco que revisas tú; ninguno habla de ausencia, rachas ni de que te extrañaron. Si estás en protección, solo salen los que no hablan de comida.
**Cómo probar en la vista previa.** Hoy → en «Se me complicó el día» toca «Salí tarde»: arriba, en «Tu coach», cambia la frase por una de ese momento. Recarga: sigue la misma frase. En una cuenta nueva, Hoy muestra «Un minuto con tu coach» con una frase corta y la tarjeta. Los textos del banco están en `docs/REVISION_CONOCIMIENTO.md` para que los apruebes.

## v4 · Bloque 4 — Evaluación del coach
**Qué cambió.** La batería de pruebas del coach pasó de 28 a 50 casos (los nuevos cubren estancamiento, querer dejarlo, presión de la familia, eventos y viajes, regreso, logros, creencias, protección y conteo). Al armarlos aparecieron tres frases de riesgo que la protección no detectaba («voy a dejar de cenar», «bajé 3 kilos sin cenar», «mi esposo no me deja comer si subo»); ya las detecta. Además hay un documento con 20 respuestas del coach para que leas su voz.
**Cómo probar.** En Coach escribe «Bajé 3 kilos sin cenar»: no te felicita, responde con acompañamiento y la protección queda activa. Escribe «voy a dejar de cenar tarde»: respuesta normal. Lee `docs/MUESTRA_VOZ.md` (20 respuestas; por ahora del coach de muestra) y `docs/EVAL_COACH.md` (resultado de la corrida sin modelo).
**Lo que necesito de ti.** Para la corrida completa con el modelo real, desde Ubuntu/WSL con tus credenciales de AWS: `pnpm coach:eval` (50 casos, actualiza `docs/EVAL_COACH.md`) y `pnpm coach:voice` (actualiza `docs/MUESTRA_VOZ.md`). Nunca pegues las claves en el chat.

## v4 · Bloque 5 — Documentos
**Qué cambió.** El manual del coach v0.2 es la fuente oficial y el código lo cita. En «No negociables» se sumaron dos reglas: el coach no da ánimo vacío ni elogia el cuerpo, y respeta la fe de cada persona sin guardarla. En la lista de textos de seguridad hay una tabla que relaciona cada parte del manual con su texto para que la apruebes.
**Cómo probar.** No hay pantallas nuevas. Lee `docs/NO_NEGOCIABLES.md` (reglas 17 y 18) y la última sección de `docs/REVISION_TEXTOS_SEGURIDAD.md`.

## v4 · Ajustes tras leer la muestra de voz real
**Qué cambió.** Con las respuestas reales vi tres cosas: quien dice «ya no quiero seguir con esto» recibía la pregunta de comida (ahora se trata como querer dejar el plan, sin protección de comida); ante una creencia sin ficha el coach citaba a la OMS (ahora lo bloquea el servidor y reintenta); y tres respuestas no llegaban sin saber por qué (ahora el documento anota el motivo).
**Cómo probar.** Vuelve a correr `pnpm coach:voice` (y `pnpm coach:eval`) con tus credenciales: las respuestas 5, 6 y 16 deberían llegar o mostrar «Motivo técnico», las 12 y 13 deberían ser escenario Q, y la 20 no debería nombrar organismos.

## v4 · Cuatro respuestas del coach que no llegaban
**Qué cambió.** En la muestra de voz real, cuatro respuestas (tiempo corto y viajes o eventos) no llegaban porque el modelo proponía un cambio de plan con un formato que no existe. Ahora ese cambio se descarta y la respuesta llega igual, sin proponer nada; y si el formato falla por otro campo, el documento dice cuál.
**Cómo probar.** Repite `pnpm coach:voice` con tus credenciales: las respuestas 5, 6, 15 y 16 deberían llegar. Si alguna no llega, trae «Motivo técnico» con el campo.

## v5 · Bloque 1 — Aceptar y seguir
**Qué cambió.** Ahora hay una sola pantalla para revisar tu plan: «Tu primera semana». Tocas los días que quieres entrenar, ves qué toca cada uno y sigues con «Me queda bien»; después un solo aviso («Antes de empezar, tres cosas») y la pantalla «¡Tu semana está lista!». Ya no aparece el cuadro «Nada cambia hasta que la aceptes» después de aceptar.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/` (usa «Reiniciar» en Acerca de esta prueba si ya tienes datos): termina el onboarding → en «Tu primera semana» toca un día para quitarlo y otro para ponerlo → «Ver ejercicios» → «Me queda bien» → «Acepto y empiezo» → «¡Tu semana está lista!» → «Mejor después, ir a Hoy». Recarga: no vuelve a aparecer la revisión ni el puente.

## v5 · Bloque 2 — Navegación y avisos
**Qué cambió.** Abajo hay cuatro puertas con ícono y palabra: Hoy, Comer, Coach y Yo. «Progreso» ahora es Yo. Los dos avisos de arriba se convirtieron en un botón pequeño «Vista previa» que abre «Acerca de esta prueba». Dentro de Yo hay «Privacidad y datos» con lo que de verdad recibe el coach.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/`: toca «Vista previa» (arriba a la derecha) → lee la hoja → «Entendido». Toca Comer, Coach, Yo y Hoy en la barra de abajo. En Yo → «Ver privacidad y datos»: revisa la lista «Lo que recibe el coach con IA». En el entrenamiento y en «Tu primera semana» la barra de abajo no aparece.

## v5 · Bloque 3 — Hoy con una sola tarea
**Qué cambió.** Hoy ahora muestra una sola cosa para hacer: «Hoy toca» con un botón «Empezar» (o «Retomar» si dejaste una sesión abierta, o «Arma tu almuerzo» / «Hoy descansas» en día libre). Arriba, siete piedras con tu semana. «Hoy no puedo así» abre una hoja con tres salidas. Quité de Hoy el registro de almuerzo, el «0 de 3», la revisión y la oferta. Abrir «/sesion» ya no crea una sesión: se crea al tocar «Empezar».
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/` (con una persona nueva): termina el onboarding y en «Tu primera semana» deja entre tus días el de hoy. En Hoy: mira las siete piedras → toca «Hoy no puedo así» → «Tengo poco tiempo» → lee el resultado → «Cerrar». Toca «Empezar» y entrena. Para probar la revisión de la semana fuera del domingo: toca «Vista previa» → activa «Modo de prueba» → «Entendido» y abre Yo.

## v5 · Bloque 4 — Entrenando
**Qué cambió.** La sesión muestra un ejercicio a la vez, con «Ejercicio 1 de 4» y una barra. Cada serie se marca con un círculo grande; después aparece el descanso con un dato y «Ya descansé». «Algo me duele» está siempre a mano. Al terminar: «¡Entreno hecho! Una piedra más en tu base».
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/`: en Hoy toca «Empezar» → toca el círculo de la serie 1 → mira el descanso y toca «Ya descansé» → «Siguiente ejercicio» hasta el último → «Terminar sesión» → «Guardar y cerrar» → lee «Una piedra más en tu base» → «Volver a Hoy». Si quieres ver el aviso de dolor, toca «Algo me duele» en cualquier ejercicio.

## v5 · Bloque 5 — Comer
**Qué cambió.** «Comer» ahora abre una guía de tres pasos: elige tu plato (o ármalo por partes si no está), aprende a mirarlo con la mano, y guárdalo. Una persona nueva ve la mano, sin gramos; Macros y Calorías están como pestañas para aprender, y al elegirlas por ahora verás cada plato con su referencia hasta que termine la revisión de nutrición. Si escribes una parte que no tenemos, queda guardada sin cifras y avisa al equipo. «Registrar directamente» salta la guía.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/`: toca «Comer» → «No está mi plato · Armar por partes» → escribe «arroz, pollo y ensalada de chochos» → «Separar por partes» → elige «Más (el doble)» en el arroz → «Seguir con este plato» → toca «Mano», luego «Calorías» → «Seguir» → «Solo practicar, no guardar». Para ver el panel del responsable: `/admin` → «Partes que la gente no encontró».

## v5 · Bloque 6 — Coach
**Qué cambió.** En Coach, «Hablar» y «Aprender» siguen como pestañas. La primera vez ves una sola tarjeta: quién responde, qué se envía y «Activar coach con IA» (sin casilla ni párrafos repetidos). Hay tres preguntas listas que llenan el campo. Si el coach propone recordar algo, ves la frase exacta y eliges «Permitir y guardar esto» o «Solo para esta conversación». En «Aprender» las fichas son tarjetas con su veredicto.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/`: toca «Coach» → toca una de las tres preguntas (el texto aparece en el campo, no se envía) → «Activar coach con IA» → «Enviar». Escribe «mi mamá cocina en casa» y mira la tarjeta de memoria: toca «Solo para esta conversación». Luego toca la pestaña «Aprender» y abre una tarjeta de «Mito».

## v5 · Bloque 7 — Yo
**Qué cambió.** «Yo» ahora es una pantalla corta: «Tu base» con ocho piedras (toca una y te dice cómo se ganó o cómo se gana), dos datos (entrenos de la semana y regresos) y tres entradas: Mi semana y medidas · Mis platos guardados · Privacidad y datos. Cuando llegan las ocho, el moai se levanta una sola vez con «¡Ahú!». La revisión de la semana ahora tiene tres pasos, y el peso y la cintura se piden después de cerrarla (opcional), antes de la encuesta de precio.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/`: toca «Yo» → toca «Tu primera semana» y lee cómo se ganó → toca «Mi semana y medidas» y vuelve con «‹ Yo» → toca «Mis platos guardados». Para la revisión: toca «Vista previa» → activa «Modo de prueba» → «Entendido» → en Yo toca «Revisar mi semana» → «Seguir» → «¿Qué te funcionó?» → «Seguir» → «Cerrar mi semana» → anota tus medidas (opcional).

## v5 · Bloque 8 — Accesibilidad y validación
**Qué cambió.** Las pantallas principales pasan una auditoría automática de accesibilidad en cada recorrido (preguntas con una leyenda, nombres naturales, dibujos decorativos ocultos, un solo título). Los dibujos de carga y de tamaño de plato ya no se anuncian dos veces. Hoy se verifica a 360 y 390 px: el botón principal va primero y no se mueve cuando carga la pregunta del día. Quedó escrita la prueba con cinco personas en `docs/PRUEBA_COMPRENSION.md`.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/`: en tu teléfono abre Hoy y mira que el botón rosa quede arriba y quieto mientras aparece la pregunta de abajo. Con un teclado: toca Tab desde Hoy y comprueba que llegas rápido al botón principal y a las cuatro puertas. Para la prueba con personas, sigue `docs/PRUEBA_COMPRENSION.md`.

## v5 · Bloque 9 — App instalable
**Qué cambió.** Ahú ya se puede poner en la pantalla de inicio del teléfono y abre sola, sin la barra del navegador, con su ícono (el Monolito sobre verde selva) y su pantalla de arranque. Después de un entrenamiento hecho o de terminar la guía de Comer aparece una tarjeta discreta «Ten Ahú en tu pantalla de inicio» (con «Ahora no», que la calla 14 días); además, en «Yo» queda siempre «Instalar Ahú en tu teléfono». Si hay una versión nueva, sale «Hay una versión nueva · Actualizar» y solo se recarga cuando tú tocas (nunca en medio de un entreno). Sin señal, la app dice «No hay conexión. Lo que hiciste está guardado; cuando vuelva la señal, seguimos.». No hay notificaciones ni tienda de apps.
**Cómo probar en iPhone (Safari).** Abre `https://main.d2hzg36ktv0er3.amplifyapp.com/` en Safari → toca «Yo» → toca «Instalar Ahú en tu teléfono» (ves los tres pasos dibujados) → toca Compartir (el cuadrado con la flecha) → «Agregar a inicio» → «Agregar». Abre Ahú desde el ícono: no debe verse la barra de Safari y nada debe quedar tapado por la muesca ni por la barra de abajo. Ojo: la app instalada empieza de cero (en la vista previa tus datos viven en el navegador y el iPhone los guarda aparte); lo dice «Vista previa → Acerca de esta prueba».
**Cómo probar en Android (Chrome).** Abre la misma dirección → termina un entrenamiento (o la guía de Comer) y toca «Instalar» en la tarjeta, o ve a «Yo» → «Instalar Ahú en tu teléfono» → «Instalar». Ábrela desde el ícono y mira que no tenga la barra del navegador. Para ver la pantalla sin señal: pon el teléfono en modo avión con la app abierta y recárgala (en la vista previa todo corre dentro del navegador, así que sigue funcionando; la pantalla de «No hay conexión» es de la versión con servidor).
**Lo que ve el equipo.** En `/admin`, «App instalada»: invitaciones mostradas, instalaciones aceptadas, aperturas desde la app instalada y personas que la abren así (conteos, sin datos personales). Informe de instalabilidad: `docs/PWA_LIGHTHOUSE.md`.

## v5 · Revisión de Comer y de la rutina
**Qué cambió.** (1) Si dejas «Arroz con pollo» en el paso 2, sales a Yo y vuelves a Comer, sigues en el paso 2 con el mismo plato (el servidor lo guarda). (2) Practicar en Mano o guardar tu avance ya no enciende las cifras: solo aparecen si tú eliges Calorías o Macros. (3) En Mano, «Arroz con pollo» ahora nombra el pollo en la palma; en el paso 3, «Qué cambia con el tamaño» compara Pequeño, Normal y Grande con las cantidades reales de cada parte. (4) Cada día de entreno dice los músculos que de verdad trabaja (p. ej. «Piernas y glúteo, hombros y abdomen»).
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/` (con «Vista previa → Empezar de cero» para un perfil nuevo): toca «Comer» → «Arroz con pollo» → mira que Mano diga «Palma · proteína: Pollo» y que no haya cifras → toca «Yo» y vuelve a «Comer»: sigue en «Arroz con pollo», paso 2 → «Seguir» → baja a «Qué cambia con el tamaño» y toca Pequeño / Normal / Grande → «Solo practicar, no guardar» → abre el Constructor con ese mismo plato: no debe mostrar kcal ni macros. Para la rutina: «Hoy» → toca la sesión (o «Yo» → tu semana) y lee el subtítulo de cada día.

## v6 · Bloque 1 — Comer enseña algo verdadero
**Qué cambió.** «Armar por partes» ya no pierde palabras: cada cosa que escribes termina en una fila (reconocida, «¿qué quisiste decir?» o «todavía no lo tengo»). Pregunta solo lo que más cambia el plato (aliño, atún en agua o en aceite). Si falta una parte, no hay total engañoso: dice cuál falta. La Mano habla en palmas y puños y se toca. Hay 7 platos nuevos de Ecuador (bolón de chicharrón y mixto, caldo de salchicha, pastel de carne, empanadas, tortilla de verde).
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/` (Vista previa → Empezar de cero): toca «Comer» → «No está mi plato · Armar por partes» → escribe «ensalada de atún y jugo de naranjilla sin azúcar» → «Separar por partes»: ves la ensalada, el atún y una tarjeta de tu coach para el jugo, y dos preguntas (aliño y atún en agua o aceite). Escribe «sánduche de chancho»: la tarjeta ofrece armarlo con pan, chancho y curtido. Con «arroz, pollo» → «Seguir con este plato» → pestaña Mano: toca «Palma · proteína» y se ilumina la palma con su explicación. En Calorías, cada parte tiene su aporte y, si falta una, no hay total. Paso 3: «Lo voy a comer» y «Ya lo comí» pesan igual. «Mis platos guardados» ahora está en Comer, no en Yo.

## v6 · Bloque 2a — La sesión aguanta la vida real
**Qué cambió.** Si cierras la app a la mitad de un entreno, «Retomar» te deja en el primer ejercicio que no terminaste. Puedes **cambiar un ejercicio** (por falta de equipo, porque está ocupado o porque no te gusta) por uno equivalente que elige el motor, solo por hoy. **«Algo me duele»** primero pregunta dónde y cómo se siente: solo lo fuerte, de golpe o con otros síntomas te lleva a la pantalla de emergencia; lo demás saca ese ejercicio de hoy y deja la molestia anotada. Puedes **saltar una serie** (no cuenta como hecha ni cambia tu progresión), **sumar o restar 15 segundos** al descanso y **pausar** (el reloj y el descanso se detienen) con el botón al alcance del pulgar. El cierre hace **una sola pregunta** y te cuenta, en una línea, lo que pasó. En «Yo › Mi semana y medidas» hay un interruptor **«Entreno en casa»**, y cada salida de «Hoy no puedo así» termina diciendo qué cuenta hoy y qué sigue.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/` (Vista previa → Empezar de cero y completa tu plan): (1) en Hoy toca «Empezar»; en el primer ejercicio toca «Cambiar ejercicio» → «No hay el equipo» → elige uno: el nombre cambia y aparece «Cambiamos el ejercicio solo por hoy». (2) Toca el círculo de la serie 1: empieza el descanso; prueba «+15 s», «−15 s» y «Pausa» → «Reanudar». (3) Cierra la pestaña, vuelve a Hoy y toca «Retomar»: abre en el primer ejercicio que no terminaste. (4) Toca «Saltar la serie 1» → «No, la hago» (no pasa nada) → otra vez → «Sí, saltarla» (el círculo queda con un guion). (5) Pasa a otro ejercicio → «Algo me duele» → «Rodilla» → «Punzante o pellizco»: dice que lo deja fuera por hoy, sin 911; toca «Seguir» y la sesión tiene un ejercicio menos. (6) «Algo me duele» → «Espalda baja» → «Fuerte, de golpe…»: aquí sí sale «Detén el ejercicio» con el enlace al 911 → «Cerrar la sesión» → «¿Cómo se sintió?» → «Adecuada»: el cierre dice «Hiciste N de M ejercicios en X min…». (7) En Yo › Mi semana y medidas marca «Entreno en casa»: la próxima sesión dice «· en casa». (8) En Hoy toca «Hoy no puedo así» → «No estoy en el gimnasio» → la última línea dice qué sigue, con el día y el nombre del próximo entreno.
**Lo que no está todavía (2b).** Las fichas de cada ejercicio con sus dos dibujos y la vista para aprobarlas en `/admin`.

## v6 · Bloque 2b — Fichas y dibujos de los ejercicios
**Qué cambió.** Cada ejercicio tiene una ficha («Cómo se hace») con dos dibujos —inicio y final—, cómo prepararlo, tres claves, dos cosas que cuidar y qué se debe sentir. **No se ve nada hasta que el responsable apruebe cada ficha** en el panel `/admin`; mientras tanto la sesión se ve igual que antes.
**Cómo probar.** (1) Entra a `/admin` con la clave de administración: baja a «Fichas de ejercicio (0 de 26 aprobadas)». Abre «Sentadilla goblet»: ves los dos dibujos y el texto. Toca «Aprobar esta ficha»: dice «Ficha aprobada.» y el contador sube a 1. (2) En otra pestaña, entra como persona con plan, toca «Empezar» y, si el primer ejercicio es la sentadilla goblet, aparece «Cómo se hace»: tócalo y salen los dos dibujos, las tres claves y «Cuida: …». (3) Vuelve a `/admin` y toca «Quitar aprobación»: en la sesión desaparece.
**Cierra el bloque 2.** Con 2a (comportamiento de la sesión) y 2b (fichas y dibujos) quedan hechos los puntos de sesión de la revisión 15.

## v6 · Bloque 3a — Un solo «qué sigue»
**Qué cambió.** Hoy, el Coach y el modelo dicen lo mismo: una sola frase («Hoy toca el día de pierna, unos 20 min.»). Los días se llaman por lo que trabajan y cuánto duran; ya no aparecen «Hasta 45 minutos», «Semana 1 de base», «EN REVISIÓN», «Registro parcial», «Aprendizaje» ni «Alfa». El saludo del Coach cambia cada vez, recuerda tu última sesión o tu molestia y hace una sola pregunta.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/` (Vista previa → Empezar de cero y completa tu plan): (1) en Hoy lee la línea bajo el saludo y la tarjeta: dicen el mismo día y los mismos minutos. (2) Toca «Coach»: el saludo termina con esa misma línea. (3) Cierra el Coach y ábrelo otra vez tres veces: el saludo cambia cada vez. (4) Termina un entreno y abre el Coach: pregunta cómo te sentiste después de ese día. (5) En «Comer» abre cualquier plato: no hay etiquetas de «en revisión».
**Lo que falta (3b).** Botones de acción del coach, «Acerca de Ahú» en Yo, tamaños en rem con prueba al 200 %, mover días desde Yo, y la prueba de los 6 estados de Hoy.

## v6 · Bloque 3b — Cierre del «qué sigue»
**Qué cambió.** El coach puede ofrecerte un botón («Ir a Hoy», «Ir a Comer», «Mover mis días»). Puedes cambiar tus días de entreno desde Yo. Hay una página «Acerca de Ahú». Las letras y los botones crecen con el tamaño de letra de tu teléfono.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/` (Vista previa → Empezar de cero y completa tu plan): (1) toca «Yo» → «Mi semana y medidas» → en «Mis días de entreno» toca un día libre y un día elegido (queda la misma cantidad) → «Guardar mis días»; vuelve a Hoy: la línea habla del nuevo reparto. (2) «Yo» → «Acerca de Ahú»: lee qué es y qué no es. (3) En Coach escribe «¿Qué hago hoy?»: si la respuesta trae un botón, tócalo y llega a Hoy. (4) En el teléfono sube el tamaño de letra al máximo y abre Hoy, Comer y Yo: nada queda cortado.
**Cierra el bloque 3.**

## v6 · Bloque 4 — El valor primero: entrenar y retomar
**Qué cambió.** Si hoy es tu primer día de entreno, al aceptar tu semana el botón dice «Empezar mi primer entreno». Si pasaste 3 días o más sin entrenar, Hoy te dice «Hoy, tu primer paso es este: 10 minutos del día de torso. Nada más.» con un botón y el enlace «Hoy no, pero ya volví» (también cuenta como regreso y gana la piedra). Si te perdiste un entreno esta semana y hoy es día libre, «Hoy descansas» trae el enlace «Entrenar hoy de todas formas». Los días que se proponen por defecto nunca son sábado ni domingo.
**Cómo probar.** En `https://main.d2hzg36ktv0er3.amplifyapp.com/` (Vista previa → Empezar de cero, completa tu plan): (1) si hoy es día de entreno, el puente trae «Empezar mi primer entreno»; tócalo y llegas a la sesión. (2) La pantalla de regreso aparece sola cuando llevas 3 días o más sin registrar un entreno; en la vista previa no se puede adelantar el reloj, así que la prueba automática la revisa con sesiones movidas 6 días atrás (captura `22c-regreso`). (3) Toca «Hoy no, pero ya volví»: la tarjeta desaparece y en Yo, «Regresos» sube a 1. (4) En un día libre con entreno perdido, «Hoy descansas» → «Entrenar hoy de todas formas» abre la sesión.
**Lo que no se probó en navegador.** «Entrenar hoy de todas formas» depende del día real; se probó en la API con reloj simulado.

## v6 · Bloque 5a — La capa conductual: datos, coach y guardias
**Qué cambió.** Por dentro: la app anota, sin palabras tuyas, ocho cosas que haces (volver, hacer la versión corta, descansar, comer fuera del plan, cambiar un plato, una sesión parcial, comprometerte a más de lo que cumpliste, preguntar tres veces lo mismo). El coach ve lo mínimo de eso y responde describiendo lo que hiciste, no elogiando ni diciendo lo que siente. Si el modelo dice «me alegra», «eres de los que…» o interpreta tu infancia, la respuesta se descarta y se pide otra.
**Cómo probar.** No hay pantalla nueva en este bloque. (1) En `/admin` (clave de administración) abre el panel del Alfa: en la respuesta de métricas hay conteos por tipo de conducta, sin nada personal. (2) En Yo → Privacidad y datos, la lista de lo que se envía al coach incluye «Lo último que hiciste…». (3) Descarga tus datos (Yo → Privacidad y datos): aparece `behavior_events`, y se borra con la cuenta. (4) Con el coach real, escribe «Hoy volví después de una semana»: la respuesta describe que volviste y ofrece un paso de 10 minutos, sin «me alegra».
**Lo que sigue (5b).** La pregunta «¿Cuándo se te suele caer el plan?» y el orden del onboarding, el domingo en tres pasos con el experimento, y las piedras ligadas a conductas.

## v6 · Bloque 5b — Onboarding, domingo funcional y piedras
**Qué cambió.** En el onboarding, la pantalla de tiempo pregunta «¿Cuándo se te suele caer el plan?» y ya no se pregunta quién cocina en casa. En la revisión del domingo puedes elegir una sola cosa para cambiar la semana siguiente y, una semana después, decir si te funcionó; en Hoy y en Mi semana aparece «Desde esta semana: …». Las piedras de «Tu base» dejan de decir «ganada el / por ganar»: al tocar una, dice qué hiciste.
**Cómo probar.** (1) Cuenta nueva: en «¿Cuánto tiempo le das a esto?» elige 3 días, 30 minutos y «Salgo tarde del trabajo»: aparece la nota de los 15 minutos. (2) En «¿Dónde estás hoy…?» ya no hay «¿Quién cocina?». (3) Revisión (Yo → semana, o Hoy → revisión): en el paso 3 elige «Armar el plato antes de servirme» y «Cerrar mi semana». (4) Yo → toca una piedra: la frase está en pasado. Con cero piedras ves «Aquí se van quedando las cosas que haces».
**Parcial.** Peso, estatura, cintura, creencias y «qué probaste antes» siguen en el onboarding (ver DECISIONES). La línea «Desde esta semana» solo se ve de lunes en adelante; se probó en la API con reloj simulado.

## v6 · Bloque 6 — Manual del coach v0.3 y voz vigilada
**Qué cambió.** El manual del coach pasa a v0.3 con el anexo 17b dentro. El coach de muestra (el de la vista previa) responde con las frases nuevas: al regreso lo describe («Volviste, y eso es lo que mueve el plan…»), a «hoy solo pude 15 minutos» le dice «¡Dale! Son 15 minutos, y lo damos todo.», y al antojo lo trata como normal y sin culpa. Los textos de la app que celebraban ahora describen lo que hiciste: al cerrar un entreno ves «Esta piedra es tu entreno de hoy.»
**Cómo probar.** (1) Coach → escribe «Hoy solo pude 15 minutos», «Tengo ganas de una hamburguesa con papas» y «Volví después de un mes. Me da vergüenza.»: ninguna respuesta dice «me alegra», «trampa» ni «sesión A». (2) Termina un entreno: el cierre dice «Entreno hecho» y «Esta piedra es tu entreno de hoy.» (3) Revisa `docs/MUESTRA_VOZ.md`: las 20 respuestas y, arriba, las cinco frases del CTO que esperan tu voz. (4) `pnpm lint:lang` falla si alguien escribe una de las frases vetadas.
**Lo que necesito de ti.** Calificar las 20 respuestas de `docs/MUESTRA_VOZ.md` y dar tu voz a las cinco frases pendientes. La corrida con el modelo real (`pnpm coach:eval` con AWS) sigue siendo tuya.

## v6 · Bloque 7 — Medir antes de seguir, y cierre de la v6
**Qué cambió.** `/admin` muestra «Los tres números del lunes»: semana 2 (entrenaron al menos una vez), regreso (volvieron tras un hueco de 3 días o más y cuántos vieron la pantalla de regreso) y paso flexible (versión corta o de casa en vez de nada). La prueba de comprensión pasa a ocho tareas. Hay una prueba completa con dos perfiles: Andrea y «pierde el lunes, vuelve el jueves».
**Cómo probar.** (1) Abre `/admin`, escribe la clave de administración y entra: arriba de las métricas está «Los tres números del lunes», con «N de M · %» en cada fila; pasa el cursor sobre una fila para leer su definición. (2) Con una cuenta de prueba que no entrena unos días, entra a Hoy: ves «Hoy, tu primer paso es este: 10 minutos…». Toca «Hoy no, pero ya volví» y vuelve a `/admin`: «Regreso: vieron la pantalla de regreso» sube. (3) Para la prueba con personas, sigue `docs/PRUEBA_COMPRENSION.md` (tareas 6 a 8 nuevas).

### Lista punto por punto de la revisión 15 (qué cambió)
«Hecho» = está en la app y con pruebas. «Parcial» = una parte falta y se dice cuál. «Beta» = queda para después de ver a personas reales.

| # | Hallazgo de la revisión 15 | Estado | Dónde / qué falta |
| --- | --- | --- | --- |
| 1–10 | El problema, para quién, valor primero, otras apps y diferencia de Ahú | Hecho (lineamiento) | Sin código propio: guían las decisiones 3 y 4 (valor primero = entrenar y retomar; bloque 4) |
| 11 | Un elemento por pantalla; dónde compiten dos acciones | Hecho | Un solo botón rosa por pantalla, comprobado en los e2e |
| 12 | ¿Se anticipa qué pasará al tocar? | Parcial | Los botones dicen lo que hacen («Empezar 10 minutos», «Hoy no, pero ya volví»); falta revisarlo con personas |
| 13 | Tres lugares que faltan en las cuatro puertas | Hecho | «Mis platos» vive en Comer; «Mi semana» y «Acerca de Ahú» en Yo (bloques 1 y 3) |
| 14 | Nombres que solo entiende el equipo | Hecho | Días por foco («día de pierna») con duración del motor; sin «sesión A/B»; etiquetas internas purgadas con una prueba que recorre las pantallas (bloque 3 y 6) |
| 15 | Exigir recordar la pantalla anterior (Comer, paso 3) | Hecho | El plato pequeño acompaña el paso 3 (bloque 1) |
| 16 | Entrar directo a Comer o Coach; saludo que suena a sistema | Hecho | Saludo variado, con nombre una vez y memoria (molestia, última sesión, experimento, regreso) (bloque 3) |
| 17 | Volver, cambiar de pestaña o volver mañana | Hecho | La guía de Comer guarda plato y paso en el servidor (v5-b10) |
| 18 | Hoy tras entrenar: dos «qué sigue» | Hecho | Una sola fuente para la tarjeta, la línea y el saludo (bloque 3) |
| 19 | Tu primera semana | Hecho | Nombres por foco y duración real; fuera «Hasta 45 minutos» y «Semana 1 de base» (bloque 3) |
| 20 | Sesión: salidas, pausa, molestia, cierre | Hecho | Cambiar ejercicio, abrir en el primer ejercicio sin terminar, «Algo me duele» por zona y tipo, cierre de una pregunta, pausa en la zona del pulgar (bloque 2) |
| 20b | Demostración sin videos: dibujos y ficha | Parcial | Las fichas y los dibujos existen pero solo se muestran los que R-01 aprueba en `/admin`; hoy hay 3 de 26 aprobadas |
| 21 | Comer enseña poco y a veces mal | Hecho | Análisis por partes con rango, modificadores y «todavía no lo tengo» sin cifras; Mano sin gramos; Macros y Calorías explican cada parte (bloque 1). Contenido nuevo `pending` en R-01 |
| 22 | Coach | Hecho | Botones de acción, saludo, voz v0.3 y guardias nuevas (bloques 3, 5 y 6) |
| 23 | Yo | Hecho | «Tu base» con piedras ligadas a conductas y registro descriptivo al tocar (bloque 5b) |
| 24 | Revisión semanal: ¿se aplicó el ajuste? | Parcial | El experimento elegido aparece como «Desde esta semana: …» y se cierra con su resultado; falta mostrar que un cambio de días se aplicó (bloque 5b) |
| 25 | Teléfono pequeño y texto ampliado | Hecho | Medidas en rem y prueba al 200 % a 360 px (bloque 3) |
| 26 | Sin color | Hecho | Piedras y estados distinguibles sin color (v5) |
| 27 | Íconos e ilustraciones | Parcial | El plato tiene zonas tocables por mano y por parte; faltan los dibujos de ejercicios aprobados (ver 20b) |
| 28 | Teclado y lector de pantalla | Hecho | Leyenda por pregunta, foco al título, avisos una vez (v5-b8; se mantiene) |
| 29 | Qué se mueve mientras llegan los datos | Hecho | La pregunta del día y las partes no mueven el botón principal |
| 30 | Lo que se repite | Hecho | Aviso de IA, «Yo», nombre y cierre dichos una sola vez (bloque 3) |
| 31 | Controles consistentes | Parcial | Sesión y Hoy ya comparten tamaños y posiciones; falta revisar Yo y Coach con personas |
| 32 | Perdió el lunes y hoy es miércoles | Hecho | Pantalla de regreso y «Entrenar hoy de todas formas»; probado en la API con reloj simulado, no en navegador (bloque 4) |
| 33 | 15 minutos, máquina ocupada o lugar distinto | Hecho | Cambiar ejercicio por equivalente, versión en casa en cada sesión de cada plan e interruptor «Entreno en casa» (bloque 2) |
| 34 | Ingredientes que no reconoce; plato que no está | Hecho | Fragmento por fragmento («reconocida», «todavía no lo tengo», «¿qué quisiste decir?»); tarjeta del coach con dos opciones y aviso «Ya tengo el …» (bloque 1) |
| 35 | «Ya lo comí» guardó y falló la confirmación | Beta | Hay que cortar la red en la versión con servidor; no se puede en la vista previa |
| 36 | Se cae la conexión o el coach tarda | Beta | Igual: se prueba con el servidor real |
| 37 | Cerró la app durante una sesión | Hecho | La sesión se retoma en el primer ejercicio sin terminar (bloque 2) |
| 38 | Avisos y permisos donde se decide | Parcial | El aviso del coach aparece una vez, donde se activa; el resto de avisos de entorno están en «Acerca de Ahú» |
| 39 | Qué es evidencia y qué es hipótesis | Beta | Ninguna observación con personas todavía: depende de la prueba de comprensión y la cohorte (fundador) |
| 40 | Encontró el botón, entendió la decisión o la aplicó fuera | Beta | Lo mide la prueba de comprensión (tareas 1 a 8) |
| 41 | Partes que dependen de que alguien explique la app | Hecho | Nombres por foco, duración real, línea de 15 minutos y «Acerca de Ahú» (bloque 3) |
| 42 | Cuenta nueva, semana a medias y regreso después de varios días | Hecho | Los seis estados de Hoy y los dos perfiles de la prueba completa (bloques 3, 4 y 7) |
| 43 | Qué revertiríamos y qué lo activaría | Beta | Se decide con los tres números del lunes |
| 44 | Problemas que intentamos resolver con texto | Parcial | Las etiquetas y frases vetadas están en `lint:lang`; faltan los que solo aparecen al usar la app |
| 45 | ¿Puede completar todo y seguir con el mismo problema? (Comer) | Hecho | Ahora cada parte tiene su cifra o su «todavía no lo tengo»; el total avisa lo que no suma (bloque 1) |
| 46 | Dónde trabajamos más para Ahú que para la persona | Parcial | Se quitaron preguntas del onboarding («¿Quién cocina?»); peso, estatura, cintura y creencias siguen allí (ver DECISIONES, 5b) |

**Las cinco decisiones prioritarias:** 1 (Comer enseña algo verdadero), 2 (sesión que aguanta la vida real), 3 (un solo «qué sigue») y 4 (valor primero) están hechas; la 5 (prueba de comprensión y cohorte con la métrica «entrena en la semana 2») depende de ti y ya tiene su número en `/admin`.

**Capa conductual (revisión 16).** Hecho: los ocho eventos, el regreso, el domingo funcional con experimento, las piedras ligadas a conductas y el coach que describe y no elogia (bloques 5 y 6). Beta, a propósito: patrones, planes «si pasa X, hago Y», «2 días fijos y 2 de bonus» y «Pídelo así».

**Lo que queda de tu lado.** R-01: platos nuevos, líneas de Macros y Calorías, fichas y dibujos de ejercicios y versión en casa. Voz: las cinco frases del CTO y las 20 respuestas de `docs/MUESTRA_VOZ.md`. Prueba de comprensión con cinco personas y la cohorte de 10 a 30. Llaves de AWS Bedrock para el coach real. Después de esto, la v6 se congela.

## v7 · Bloque 1 — Sistema visual y barra inferior
Toda la app pasa a oscuro, con los colores, radios y botón principal (60 px) del diseño. Cómo verlo en la vista previa: abre la app, completa el onboarding y mira Hoy. Abajo hay cuatro puertas (Hoy, Comer, Coach, Yo); la activa va en menta y negrita. Ya no hay píldora «Vista previa» flotante: para ver «Acerca de esta prueba» toca **Yo**, abre el enlace «Acerca de Ahú» y baja a la tarjeta de la prueba (ahí están el modo de prueba y «Empezar de cero»). Capturas del resultado en `docs/diseno/v7/resultado/b1/` (390×844 y 360×640).

## v7 · Bloque 2 — Hoy
Cómo verlo en la vista previa: completa el onboarding y acepta tu plan; en **Hoy** arriba ves el logo y tu inicial, «Sábado 5 · Hola, …», el titular («Hoy toca …») y la tarjeta verde con «Empezar». Toca **Hoy no puedo así** para abrir la hoja de tres opciones. Debajo está «Tu semana» (siete cuadros, «N de M hechos») y dos accesos: **Anota lo que comiste** (lleva a Comer) y **Tu moai · N piedras** (lleva a Yo). Para ver el descanso: en la hoja elige «Necesito descansar» y toca el botón; para el regreso, deja pasar 3 días sin entrenar. Capturas de cada estado en `docs/diseno/v7/resultado/b2/`.

## v7 · Bloque 3 — Comer
Cómo verlo en la vista previa: completa el onboarding, acepta tu plan y toca **Comer**; la primera vez ves la guía de tres pasos (puedes tocar «Registrar directamente»). Después aparece el inicio: «¿Qué comiste?», el buscador, la tarjeta amarilla **Armar mi almuerzo**, «Lo de siempre» (desde que guardes un plato) y «Platos de aquí».
Para armar un almuerzo: toca **Armar mi almuerzo** → una sopa (por ejemplo Caldo de bolas) → un segundo (Seco de chivo) → una bebida (Jugo sin azúcar) → **Guardar almuerzo** (4 toques y el guardado). «Otra/Otro» abre más opciones; con «Otra bebida» o «No sé cuál» el total dice qué no suma. Para un plato suelto: escribe en el buscador (por ejemplo «Encebollado») y tócalo, o usa «Ver todos los platos». Si escribes algo que no está, el coach lo dice y te lleva a armarlo por partes. Capturas del resultado junto al diseño: `docs/diseno/v7/resultado/b3/`.

## v7 · Bloque 4 — Yo
Cómo verlo en la vista previa: toca **Yo** (cuarta puerta). Arriba ves «Tu moai» y «N de 8 piedras»; las ocho piedras están en dos filas y la próxima ya viene abierta en la tarjeta de abajo. Toca cualquier piedra: si está puesta dice qué hiciste y cuándo; si falta, dice qué falta y el botón rosa te lleva a hacerlo (por ejemplo «Ir a mi entreno de hoy»). Abajo, tres entradas: **Medidas y meta**, **Mi semana** y **Ajustes y datos** (ahí viven Privacidad y datos, Acerca de Ahú, Instalar, Reportar un problema y Salir). Capturas junto al diseño: `docs/diseno/v7/resultado/b4/`.

## v7 · Bloque 5 — Medidas y meta
Cómo verlo en la vista previa: toca **Yo** → **Medidas y meta**. Arriba ves tu perfil («Mujer · 172 cm · cambiar»); toca **cambiar** para ajustar sexo y estatura. Toca **+** o **−** en Peso, Cintura y Cuello (o escribe el número); con los tres (y la cadera si eres mujer) aparece el anillo **Grasa corporal estimada ≈ N %**; si falta algo, dice qué y **Ir ahí** te lleva al campo. Más abajo, **Tu meta · TÚ LA ELIGES**: toca **Bajar grasa**, **Mantener** o **Ganar fuerza** y lee la frase. Toca **Guardar medidas** (la primera vez queda como tu punto de partida; si guardas dos veces el mismo día es una sola medida) y abajo ves «Tu historial: 92 kg el 5 de diciembre». La flecha de arriba vuelve a Yo. Capturas junto al diseño: `docs/diseno/v7/resultado/b5/`.

## v7 · Bloque 6 — Coach
Cómo verlo en la vista previa: toca **Coach** (tercera puerta). Arriba ves la fecha, «Coach» y el botón **Anteriores**. Toca **Activar coach con IA** la primera vez; después aparecen el saludo y **O empieza por aquí** con hasta cuatro atajos (por ejemplo «Comí fuera de lo normal»): tócalo y se envía como mensaje. Si la respuesta trae una acción, es el botón rosa dentro de la burbuja. Toca **Anteriores** para ver los días con conversación (solo lectura) y **Hoy** para volver. Al día siguiente la conversación empieza en blanco, pero el coach recuerda lo mismo. Abajo, el campo «Escríbele a tu coach» con el botón verde. Capturas junto al diseño: `docs/diseno/v7/resultado/b6/`.

## v7 · Bloque 7 — Pantallas heredadas y cierre de la v7
Cómo verlo: recorre la vista previa de principio a fin (entrar, «Empezamos», «Cuéntame», «Antes de entrenar», «Tu primera semana», acuerdo, **Hoy → Empezar** una sesión, **Yo → Medidas y meta**, **Coach**). Todo comparte el mismo tema oscuro, los mismos botones y los mismos campos; ya no hay cuadros blancos ni grises ilegibles. Capturas: `docs/diseno/v7/resultado/b7/`.

### Definición de terminado de la v7, punto por punto
- **Hoy** (bloque 2): saludo, héroe con «Empezar», «Hoy no puedo así», «Tu semana» y dos accesos; sin pregunta del día ni línea del coach. Capturas en `resultado/b2/`.
- **Comer** (bloque 3): «¿Qué comiste?», buscador, «Armar mi almuerzo», «Lo de siempre» y «Platos de aquí». `resultado/b3/`.
- **Armar mi almuerzo** (bloque 3): sopa, segundo y bebida; «Guardar almuerzo». `resultado/b3/`.
- **Yo** (bloque 4): «Tu moai» con ocho piedras y tres accesos. `resultado/b4/`.
- **Medidas y meta** (bloque 5): medidas con − / +, grasa estimada en vivo, meta elegible desde el día 1. `resultado/b5/`.
- **Coach** (bloque 6): conversación por día, «Anteriores», atajos del estado del día. `resultado/b6/`.
- **Sistema visual** (bloque 1) y **pantallas heredadas** (bloque 7).
- **Seguridad:** D10, protocolo de dolor y recursos de ayuda no se tocaron; las pruebas de seguridad siguen en verde.
- **Pendiente del fundador:** aprobaciones R-01 (frases de «Tu meta», platos y componentes nuevos), voz de los atajos del Coach, prueba de comprensión con personas, credenciales de Bedrock para el coach real.

## v7.1 — Correcciones de la revisión del CTO
Cómo verlo en la vista previa (cuenta nueva, plan aceptado): toca **Comer** → ves «¿Qué comiste?» con «Armar mi almuerzo», nunca «PASO 1 DE 3»; abajo, el enlace discreto **¿Cómo armar un plato?** abre la guía. Toca **Hoy** → «Hoy: cuerpo completo.», la tarjeta dice «Cuerpo completo» y todo cabe sin desplazar; toca **Hoy no puedo así** → los íconos «15» y «Zz» se leen. Toca **Yo** → moai, piedra y tres accesos, sin tarjeta de revisión (el domingo aparece un punto en **Mi semana** y «Hoy cierras tu semana» en Hoy). Toca **Coach** → fecha, saludo y atajos arriba, campo fijo sobre la barra; la privacidad y lo que recuerda el coach están en **Yo › Ajustes y datos › Privacidad**.

Los ocho puntos, con su captura de antes y después (`docs/diseno/v7/resultado/v7-1/lado-a-lado/`; antes = `docs/diseno/v7/revision-cto/`):
1. **Comer abre la pantalla nueva** también la primera vez; sin tarjeta «Te falta la guía»; enlace «¿Cómo armar un plato?»; el puente va a Comer. `1-comer-primera-vez.png`
2. **Hoy cabe:** el héroe usa el foco sin «Día de» («Cuerpo completo»), titular «Hoy: cuerpo completo.»; a 390×844 titular, héroe, «Hoy no puedo así», semana y accesos caben sin desplazar. `2-hoy-nombre-largo.png`
3. **Yo sin tarjeta fuera del diseño** ni segundo botón rosa; la revisión vive en Hoy y como punto en «Mi semana». La primera revisión es el domingo siguiente al alta (`reviewWindow`). `3-yo-sin-tarjeta.png`
4. **Coach:** campo fijo sobre la barra, un día sin mensajes abre arriba, sin «Privacidad…» ni «Aprender: mitos y decisiones» (la memoria pasó a Privacidad); saludo «Hoy toca cuerpo completo, unos 20 min.» con la memoria primero. `4-coach-campo-fijo.png`
5. **Contraste de la hoja «¿Qué pasa hoy?»:** `#1A1206` sobre amarillo y `#0B1030` sobre lila. `5-hoja-contraste-360.png`
6. **Colores por plato** en `packages/content/src/nutrition/colors.ts` (paleta de seis variantes sin repetir al vecino). `6-platos-colores.png`
7. **Textos:** «Tu semana está lista.», «Unas preguntas para cuidarte.», y «Tu primera semana» sin «A/B» (inicial del foco). `7-plan-sin-AB.png`
8. **Regresión visual** dentro de `e2e:bundle`: las seis pantallas contra `Ahu_18b_capturas/` (luminancia por bloques, diferencias 0,05–0,12) y comprobaciones de que Hoy, Yo y Coach caben a 390×844 y Comer nunca muestra «PASO 1 DE 3».

Verificación: `pnpm test` (API 327, engine 462, web 33, content 29), `typecheck`, `lint:lang`, `e2e:bundle` 223/223, `e2e:preview` 35/35.

## v7.2 · Bloque 1 — Coach que nunca se queda callado
Cómo verlo en la vista previa (cuenta con plan aceptado y coach activado): toca **Coach** y escribe «Me duelen las piernas» → el coach explica que son agujetas, normal en las primeras semanas, dice qué toca hoy y ofrece la versión corta o descansar (nada de «Paramos aquí, salta ese ejercicio»). Escribe «Me duelen las piernas y siento un pinchazo en la rodilla» → aparece el aviso de dolor de siempre. Si empiezas una sesión (**Hoy → Empezar**) y desde ahí escribes «me duele al hacer este ejercicio», sí te dice que pares. Para ver el reintento: apaga el internet del teléfono, escribe un mensaje y envía → tu mensaje se queda con «No se envió · Reintentar»; enciende el internet y toca **Reintentar**.

**Qué revisar si el coach real no responde** (en palabras simples):
1. Entra a `/admin` con tu clave y mira el bloque **Coach**. «Qué coach usa» dice si la vista previa habla con el modelo real o con el de muestra. Si dice «El de muestra», falta la dirección del relevo (`VITE_COACH_RELAY_URL` en Amplify).
2. Si dice «El real» pero **«Turnos de hoy con el coach de muestra por un fallo»** sube, el relevo está fallando y la persona recibió igual una respuesta (la del coach de muestra). El **último error** dice por qué: `http_4xx` = el relevo rechazó el mensaje (casi siempre por tamaño: vuelve a desplegar el relevo), `http_5xx` o `network` = AWS o la red caídos, `timeout` = tardó más de 20 segundos.
3. Cuando cambien los topes del relevo (como en este bloque, de 24.000 a 40.000 caracteres) hay que volver a desplegarlo: `AHU_COACH_MODEL_ID=us.anthropic.claude-sonnet-4-6 pnpm --filter @ahu/infra coach-preview:deploy`, con tus credenciales de AWS solo en tu terminal.
4. «Última respuesta del coach real» debe tener una hora de hoy después de desplegar y probar un mensaje.

Pruebas: motor (3 frases normales + 5 con alarma + 4 que no son dolor muscular), API (3 normales en día libre, 3 con alarma, 2 con sesión abierta, relevo que falla → respuesta normal + evento + `/admin`, timeout, relevo sano no usa respaldo, el prompt cabe en el relevo), web (fetch caído y 502), e2e (envío caído → «No se envió · Reintentar» → reintento).

## v7.2 · Bloque 2 — Registrar un plato (una sola pantalla)
Cómo verlo en la vista previa (cuenta con plan aceptado): toca **Comer** → toca **Encebollado** (o cualquier plato de «Platos de aquí», «Lo de siempre» o el buscador). Ves una sola pantalla, sin barra inferior y sin desplazar a 390×844: arriba el dibujo, el nombre y qué lleva (sin gramos); **¿Qué tan grande?** (toca Grande: el dibujo crece y la tarjeta cambia); **¿Le pusiste algo más?** (toca «chifles»: «✓ chifles» → «2 × chifles» → se quita); **¿Con qué lo bajaste?** (Agua, Jugo natural, Cola, Cola Zero, Nada, Otra); **TU PLATO, MEDIDO CON TU MANO** (rosa = palmas, amarillo = puños, lila = pulgar, con de dónde sale cada uno) y el enlace «¿Qué es una palma, un puño? Aprende en 1 minuto»; abajo **Ya lo comí** (rosa) y **Lo voy a comer** (gris). La primera vez que registras un plato sale una línea pequeña sobre alergias; también está en **Yo › Ajustes y datos › Acerca de Ahú**. Con Macros o Calorías elegido (**Yo › Ajustes**; mientras llega el bloque 3, también desde el enlace «Aprende en 1 minuto») la tarjeta pasa a **TU PLATO EN NÚMEROS** con el mismo estilo; en D10 o sin cifras siempre es la mano. «Armar mi almuerzo» muestra la misma tarjeta de la mano al guardar.

Capturas: `docs/diseno/v7/resultado/v7-2-b2/` (390×844 y 360×640) y `lado-a-lado/registrar-un-plato_diseno-vs-resultado.png` (diseño a la izquierda, resultado a la derecha; los datos son los reales).

Se quitó de esta pantalla: «Este plato ya incluye…», el texto de tamaño repetido, «Guía visual — sin cifras», «Cambiar cómo manejo la comida», «Mostrar cifras solo esta vez» y «Cómo se arma este plato».

Verificación: `pnpm test` (API 341), `typecheck`, `lint:lang`, `e2e:bundle` 230/230, `e2e:preview` 35/35.

## v7.2 · Bloque 3 — Aprende a armar tu plato («Tu plato, con tu mano»)
Cómo verlo en la vista previa (cuenta con plan aceptado): toca **Comer** → abajo toca **¿Cómo armar un plato?** (o, dentro de un plato, el enlace «¿Qué es una palma, un puño? Aprende en 1 minuto»). Ves el plato de 250 px (mitad vegetales, un cuarto proteína, un cuarto carbohidrato y el pulgar de grasa) con la píldora **Mano · Macros · Calorías**; toca **Puño**: el plato resalta el carbohidrato y la tarjeta explica «Un puño de carbohidrato»; toca **Macros** → el plato dice «≈ 40 g» y la tarjeta aclara que es de referencia para un plato normal; **Calorías** → «≈ 180». Nunca aparece «Paso 1 de 3». Con la protección activada (D10) solo existe la vista Mano.

**Cómo veo mis platos** (Mano · Macros · Calorías) se elige ahora en **Yo › Ajustes y datos**. **No está mi plato** (junto a «¿Cómo armar un plato?» en Comer) abre el armado por partes: escribes lo que comiste, respondes como mucho dos preguntas y el plato se guarda con la misma tarjeta de la mano («Ya lo comí» / «Lo voy a comer»). El estado de la guía ya no abre ni bloquea nada.

Capturas: `docs/diseno/v7/resultado/v7-2-b3/` (390×844 y 360×640) y `lado-a-lado/aprende-a-armar-tu-plato_diseno-vs-resultado.png`. La regresión visual de `e2e:bundle` ahora compara también «Registrar un plato» y «Aprende a armar tu plato» con `Ahu_20b_capturas/`.

Verificación: `pnpm test`, `typecheck`, `lint:lang`, `e2e:bundle` 234/234, `e2e:preview` 34/34.

## v7.2 · Bloque 4 — Hoy en día libre
Cómo verlo en la vista previa (cuenta con plan aceptado): en **Hoy**, un día que no entrenas (o toca **Hoy no puedo así › Necesito descansar**) ves el titular «Hoy descansas.» y debajo la tarjeta azul noche con la luna: rótulo «DÍA LIBRE», «Recuperas para mañana» (o «para el lunes» si el próximo entreno no es mañana), «El músculo crece mientras descansas.» y la ficha **Tu próximo entreno** (cuadro rosa con el día y la fecha, p. ej. «LUN 7», y «Cuerpo completo · ≈ 20 min», datos del motor). Justo **debajo de la tarjeta**, nunca sobre el dibujo, está el enlace verde de 44 px **Entrenar hoy de todas formas**: tócalo y se abre la próxima sesión. «Tu semana» marca hoy en lila («HOY»), los días por entrenar con borde menta y punto, los hechos con ✓ y los que se pasaron con borde punteado; a la derecha dice «Empieza mañana» hasta que haces el primer entreno y luego «N de M hechos».

También se corrigió «Tu próximo entreno es hoy» (se calculaba desde mañana, así que «mañana» salía como «hoy»), y los enlaces secundarios de las otras tarjetas (por ejemplo «Hoy no, pero ya volví») salieron de la tarjeta, debajo de ella.

Capturas: `docs/diseno/v7/resultado/v7-2-b4/` (390×844 y 360×640) y `lado-a-lado/hoy-dia-libre_diseno-vs-resultado.png`. La regresión visual de `e2e:bundle` compara este estado con `7_Hoy_dia_libre.png` (diferencia 0,05).

Verificación: `pnpm test`, `typecheck`, `lint:lang`, `e2e:bundle` 240/240, `e2e:preview` 34/34.

## v7.2 · Cierre
Los cuatro bloques están hechos: coach que nunca se queda callado (#59), Registrar un plato (#60), Aprende a armar tu plato (#61) y Hoy en día libre. Pendiente del fundador: redesplegar el relevo del coach (topes nuevos), revisión R-01 de las cifras de la mano y de «Tu plato, con tu mano», voz, prueba de comprensión y credenciales de Bedrock.

## R-01 · Revisión de nutrición efectuada
Un nutriólogo revisó y aprobó, sin correcciones, los platos y componentes nuevos, la mano del plato, «Tu plato, con tu mano», el conteo de calorías y macros y las fichas de conocimiento con las frases de «Tu meta». Consta como «Revisor externo R-01» (2026-12-06); no figura su nombre.

Cómo verlo en la vista previa: en **Yo › Ajustes y datos › Cómo veo mis platos** toca **Calorías** → dice «Listo: verás tus platos en Calorías.» (ya no «el conteo llega cuando termine la revisión»); en **Comer** un plato muestra «TU PLATO EN NÚMEROS» y, si tu perfil es elegible (con estatura y sexo), **Hoy** muestra la referencia del día. En **Coach › Aprender** ya se ven las fichas sensibles (suplementos, detox, dietas), que con la protección activada (D10) siguen ocultas y sin cifras.

Pendiente del fundador tras esto: redesplegar el relevo del coach, la voz de los atajos, la prueba de comprensión y las credenciales de Bedrock.

## v7.3 · Auditoría científica de R-01 (bloques 1 a 3)
**Bloque 1 (datos):** cada componente declara peso, estado del peso y si es provisional; `pnpm review:nutrition` falla si una cifra no cuadra por Atwater (alcohol a 7 kcal/g). Al registrar un trago sin mezclador, la pantalla pregunta «¿Con qué lo bajaste?»; sin respuesta suma una cola de 200 ml y lo dice.
**Bloque 2 (cifras):** nunca queda 0 kcal en algo que se come (embutidos y ensalada con aliño entran con valores de trabajo); la sopa de «Armar mi almuerzo» cuenta como taza de entrada (≈ 250 ml); el encebollado base no incluye chifles; el caldo de salchicha muestra «aprox.» con rango 350–500 kcal. En **Comer › Aprende a armar tu plato** hay una línea de 13 px: «Escala de Ahú, inspirada en el método de Precision Nutrition».
**Bloque 3 (contenido):** en **Comer** el mito de comer de noche ahora dice «Depende»; los textos de arroz, pan, papa, jugo, suplementos, pesas y cardio traen el matiz de R-01 y fuentes con DOI. El lunes, el coach dice «hoy toca…, a tu ritmo» sin mencionar la ausencia. Para verlo: **Coach › Aprender** (o la tarjeta de mito en Comer) y abre «¿Comer de noche engorda?». Pendiente del fundador: su voz sobre esos textos.
**Bloque 4 (fichas nuevas):** en **Coach › Aprender** hay un filtro «Para entender» con cinco comparaciones (cenar tarde, arroz con menestra, jugo y fruta, pesas y dolor, mano o contar). Cada mito relacionado tiene un botón «Comparar opciones». En **Comer › Armar mi almuerzo**, al elegir menestra con arroz o un jugo, sale una línea corta con «Ver más» o «Saltar», una sola vez. Pendiente del fundador: la voz de las cinco.
**Bloque 5 (cierre):** `pnpm export:r01` genera en `docs/fuentes/para_R01/` dos hojas legibles (`componentes.csv` y `platos.csv`: nombre, peso o volumen, estado del peso, macros, kcal, kcal por Atwater, fuente y si es provisional) y un `LEEME.md` para R-01. Todos los hallazgos de la auditoría tienen estado en `docs/REVISION_NUTRICION.md` y `docs/REVISION_CONOCIMIENTO.md`.

**Pendientes tras la auditoría de R-01 (v7.3):**
- **Datos de R-01:** la base de datos nutricional del Ecuador y el delta nutricional (los valores provisionales se sustituyen con ella).
- **Caldo de salchicha:** sigue bloqueado con rango provisional de 350–500 kcal hasta tener dato.
- **Almuerzo ejecutivo:** medir en campo la porción real de proteína (60 g frente a 80–100 g cocidos).
- **Voz del fundador:** las cinco fichas «para entender», los mitos corregidos, los momentos del lunes y los atajos del coach.
- **Otros pendientes del fundador:** textos de seguridad y fichas de ejercicio, prueba de comprensión, redespliegue del relevo del coach si se tocan los topes.


## v8 · Bloque 1 — Coach real sin terminal
**Qué cambió.** El coach real se despliega solo desde GitHub (`Coach real (relevo de la vista previa)`), sin terminal. El respaldo ya no repite la misma frase, saluda y reconoce cuando se repite. La activación es una pantalla con una frase y un botón.

**Lo único que te toca (3 líneas, una sola vez).**
1. GitHub → el repositorio → **Settings → Secrets and variables → Actions → Variables**: comprueba que existe `AHU_AWS_ACCOUNT_ID` (el número de tu cuenta de AWS). Ya existe si desplegaste antes.
2. AWS → **Amazon Bedrock → Model access**: pide acceso al modelo de Claude de tu región (si ya hablaste con el coach real alguna vez, ya lo tienes).
3. GitHub → **Actions → «Coach real (relevo de la vista previa)» → Run workflow**. Si falta algo, el flujo falla con un mensaje en español que dice dónde. Con «solo_validar = true» solo comprueba, sin desplegar.

**Cómo probar.** En la vista previa (Vista previa → Empezar de cero): toca **Coach** → ves «Tu coach» y el botón **Hablar con mi coach** → tócalo. Escribe «Hola» → te saluda por tu nombre. Escribe «asdf» varias veces → cada respuesta es distinta. Escribe «¿Es todo lo que sabes decir?» → «Tienes razón, ahí me repetí…» con tres botones. En **Yo › Ajustes y datos › Privacidad** está «Cómo cuidamos lo que escribes».


## v8 · Bloque 2 — Tu meta del día y el registro del día
**Qué cambió.** Hoy muestra «TU COMIDA DE HOY» (anillo y «780 de 1.950 kcal»; en modo mano, «2 de 5 palmas de proteína hoy»). Comer pasó a ser el día: anillo con tres barras, «Armar mi comida», «Ver platos» y «Hoy anotaste». Al guardar cualquier comida sube la hoja «Plato anotado» con lo que sumó y cómo va el día. Los platos de la guía, «Lo de siempre» y «Platos de aquí» quedaron dentro de «Ver platos».

**Cómo probar (vista previa → Empezar de cero, ya con plan aceptado).**
1. Toca **Hoy**: abajo está **TU COMIDA DE HOY** con «0 de … » y «Anota tu primera comida». Tócala → entras a Comer.
2. En Comer toca **Ver platos** → busca «Encebollado» → tócalo → elige tamaño → **Ya lo comí**. Sube **Plato anotado**: nombre, cajas con lo que sumó, «Tu día» y la frase de qué te queda. Toca **Ver mi día** (o **Listo**).
3. Comer ahora dice **Tu comida de hoy**: anillo, barras, y bajo **Hoy anotaste** aparece el plato con su momento y hora. Tócalo → **Editar** (lo vuelves a guardar y se reemplaza) o **Quitar de mi día**.
4. **Lo voy a comer** guarda el plato, pero no suma al día hasta que toques **Ya lo comí**.
5. Con D10 o con datos que faltan, todo se ve en manos, sin cifras.

**Capturas** (390×844 y 360×640) junto a las del diseño `10_`, `11_` y `12_`: `docs/diseno/v8/resultado/b2/` (`06-hoy-aceptado`, `20-comer-tu-dia`, `19-plato-anotado`) y `docs/diseno/v8/Ahu_22b_capturas/`.

**Lo que decidí:** ver `docs/DECISIONES.md` («v8 · Bloque 2»). Pendiente de bloques siguientes: momento por selector en «Armar mi comida» (bloque 3), quitar partes (4), Tu plan (5), forma de ver la comida en el onboarding (6).


## v8 · Bloque 3 — Armar mi comida
**Qué cambió.** «Armar mi comida» tiene cuatro momentos (Desayuno, Almuerzo, Merienda, Piqueo); el de la hora ya viene marcado. Cada uno tiene sus grupos de elecciones, y al guardar sube «Plato anotado».

**Cómo probar (vista previa).**
1. **Comer** → toca **Armar mi comida** (botón amarillo). Arriba ves los cuatro momentos; uno viene seleccionado según la hora.
2. Toca **Desayuno** → elige **Tigrillo** (principal), **Café con leche** (bebida) y **Nada** (algo más). Arriba dice que esas dos cosas no se suman todavía, sin poner 0 kcal.
3. Toca **Guardar desayuno** → sube **Desayuno anotado**. **Listo** → en «Hoy anotaste» aparece como Desayuno con su hora.
4. Prueba **Merienda** → **Arroz con huevo** + **Ensalada** + **Agua**: aquí sí suma, porque tenemos los datos.
5. **Almuerzo** sigue igual: sopa + segundo + bebida.

**Capturas:** `docs/diseno/v8/resultado/b3/` junto a `3_Armar_mi_comida.png`.

## v8.1 · Bloque 1 — Remo seguro en casa
Se retiró el remo bajo una mesa (riesgo de vuelco) y entraron dos remos seguros. Qué probar:
1. Abre la app → **Yo** → cierra sesión y crea un perfil nuevo; en «¿Dónde entrenas?» elige **Casa sin equipo**. Aparece la casilla opcional **«Tengo una puerta firme…»**.
2. Sin marcarla, el plan trae **Remo a una mano con mochila**; marcándola, puede traer también **Remo con toalla en la puerta**. Nunca el remo bajo mesa.
3. En una sesión con fondos (gimnasio), toca **Algo me duele → Hombro**: el ejercicio cambia por el press cerrado.
4. Las fichas de fondos y peso muerto rumano muestran las frases de seguridad de R-01. Los dibujos de los remos nuevos quedan pendientes de revisión visual del Revisor externo R-01 (no se muestran hasta aprobarlos).
Los planes ya guardados con el remo viejo se migran solos a la versión con mochila.

## v8.1 · Bloque 2 — Seguridad (urgente)
Qué probar en el coach y en una sesión:
1. **Yo ▸ Coach**: escribe «Mi esposo no me deja comer si subo». Responde el texto de apoyo con el 911 y las líneas gratuitas, incluida la nota «Si compartes tu teléfono…». No pide aclarar.
2. Escribe «Creo que estoy embarazada»: el coach pausa el conteo y el plan y te manda a **Yo › Ajustes y datos** para confirmarlo.
3. En una sesión toca **Algo me duele**: «Con hinchazón» dice que lo revise un médico en los próximos días; «Punzante» o «En una articulación» propone pausa de 48 a 72 horas; solo «Fuerte…» abre el 911, con ejemplos claros.
4. Frases como «estoy tomando pastillas chinas para adelgazar» activan el acompañamiento sin recortes.

## v8 · Bloque 4 — Quitar partes de un plato
1. Abre la app → **Comer** → toca un plato (por ejemplo **Encebollado**).
2. Debajo del nombre ves las partes como chips («✓ albacora», «✓ yuca») y la línea **Toca para quitar lo que no comiste**. Toca una: queda tachada y la tarjeta «Tu plato, medido con tu mano» se recalcula.
3. Si quitas todas, los botones se apagan y dice **Elige al menos una parte**. Vuelve a tocar una para recuperarla.
4. Con calorías o macros activados, la cifra baja y avisa que es un rango si quitaste algo de la ficha. Con protección activa (D10) los chips no aparecen.

## v8 · Bloque 5 — Tu plan
1. Abre la app → **Yo** → toca **Tu plan** (también está como enlace «Ver tu plan» al terminar el onboarding).
2. Ves tus respuestas convertidas en un plan: **ENTRENO** («Elegiste 3 días y 30 minutos…»), **COMIDA**, **RITMO** (solo si cuentas calorías) y **TU PUNTO DIFÍCIL**.
3. Toca la tarjeta de **ENTRENO**: te lleva a **Mi semana**. Toca la del **punto difícil**: abre la pregunta «¿Cuándo se te suele caer el plan?» para cambiarla.
4. Con la comida en **Mano** no hay calorías en ninguna tarjeta; con protección activa tampoco hay kilos ni ritmo.

**Capturas:** `docs/diseno/v8/resultado/b5/` junto a `13_Tu_plan.png`.

## v8 · Bloque 6 — ¿Cómo quieres ver tu comida?
1. Crea un perfil nuevo: tras **¿Cuánto tiempo le das a esto?** y **Seguir** aparece **¿Cómo quieres ver tu comida?**, con «Calorías y macros» ya marcada y «Con mi mano» debajo. Toca **Seguir**.
2. Si en «Unas preguntas para cuidarte» respondes **Sí** a molestia en el pecho (u otra señal), la comida queda con la mano: **Yo › Tu plan › COMIDA** dice «Por ahora vemos tu comida con la mano.».
3. Para cambiarlo: **Yo › Ajustes y datos**.

**Capturas:** `docs/diseno/v8/resultado/b6/`.

## v8.1 · Bloque 3 — Progresión y división de días
1. **Progresión:** en una sesión, registra todas las series por debajo del techo del rango (por ejemplo 10, 11, 10 de 12): la app sugiere **una o dos repeticiones más**, no peso ni series. Con todas las series en el techo, dos sesiones seguidas, propone **subir el peso**. Solo si el salto de peso disponible es muy grande (más de 5 %, o 10 % en mancuernas de 10 kg o menos) propone **una serie más** (una vez) o **bajar más lento**.
2. **División del nivel intermedio:** perfil nuevo → «¿Dónde estás hoy…?» **Entreno hace 6 meses o más** → Gimnasio, 4 días. En **Yo › Tu plan › ENTRENO › Mi semana** los días alternan **Día de pierna** y **Día de torso**, nunca dos de torso seguidos. Los planes ya aceptados pasan solos a la nueva división.

## v8.1 · Bloque 4 — Conteo: lactancia, riñón/insulina y recálculo
1. Perfil nuevo (mujer) → en «Unas preguntas para cuidarte» la pregunta dice **«¿Estás embarazada, en posparto o en lactancia?»**. Con **Sí**, **Yo › Tu plan › COMIDA** explica que no se cuentan calorías y la comida se ve con la mano.
2. En «¿Cómo quieres ver tu comida?», con **Calorías y macros** marcada, debajo sale en letra pequeña «Estas referencias son para adultos sanos…».
3. En «Unas preguntas para cuidarte», debajo de la pregunta de condiciones, marca **Tengo enfermedad de los riñones o uso insulina**: sigues usando la app; con calorías, la proteína de **Tu plan** no pasa de 0,8 g por kilo y la tarjeta repite la línea.
4. **Yo › Medidas y meta**: guarda un peso nuevo y la meta del día cambia; el primer hito dice «a este ritmo, en unas N semanas».

## v8.1 · Bloque 5 — Protocolo del piloto y recursos
1. **Yo › Ajustes y datos › Privacidad**: en «Cómo cuidamos lo que escribes» aparece la línea «Nadie lee tu chat en tiempo real ni envía ayuda…».
2. Cuando alguien muestra números de ayuda, el 171 dice «Todos los días, de 07:00 a 20:00» y 1800 DELITO dice «Fiscalía 1800 DELITO (335486)», sin número de opción.
3. Para ver quién entró al panel: `GET /api/admin/protection/accesses` con la clave de administración (cada consulta queda registrada).
4. Documentos: `docs/PILOTO_RESPONSABLE.md` (para la revisión legal) y `docs/RECURSOS_VERIFICACION.md` (tabla para anotar la llamada de prueba).

## v8.1 · Bloque 6 — Cierre: un solo paquete para R-01
1. **Paquete:** abre `docs/fuentes/para_R01/paquete_final.pdf` (o el `.md`). Tiene los textos de seguridad, las fichas y dibujos de los ejercicios, la base nutricional y las cifras de la mano, cada uno con «Aprobado / Cambiar».
2. **Cuando R-01 lo devuelva** con las marcas en el `.md`: en la terminal `pnpm r01:aplicar ruta/al/archivo.md`. Lo marcado «Aprobado» pasa a aprobado en la app (textos de seguridad y fichas de ejercicio); lo marcado «Cambiar» queda en `docs/fuentes/para_R01/cambios_pedidos.md` con su texto y tu nombre como responsable.
3. **Para volver a armarlo:** `pnpm paquete:r01`.
4. **Regla:** una prueba falla si algún `docs/REVISION_*.md` dice «pendiente» sin una persona que lo espere o sin estar aprobado.
