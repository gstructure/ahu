# Revisión del conocimiento (pilar «Aprender para elegir»)

> **R-01 · revisión efectuada el 2026-12-06.** Un nutriólogo (revisor externo R-01, que prefiere no figurar con su nombre) revisó y aprobó las fichas de conocimiento, las frases de «Tu meta», la mano del plato y las cifras de «Tu plato, con tu mano» **tal cual, sin correcciones**. Su identidad consta solo en el registro privado de MOAI. La auditoría científica posterior (docs/fuentes/R01_auditoria_2026-12-06.md) se integró en la v7.3; su estado hallazgo por hallazgo está en la sección «Hallazgos de la auditoría de R-01 (v7.3)» de abajo.

Generado por `apps/api/scripts/review-knowledge.ts` desde `packages/content/src/knowledge/`. Para aprobar una ficha nueva, R-01 cambia su `review` a `{ status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "AAAA-MM-DD" }`.

- Las fichas **sensibles** (suplementos, intestino, dietas restrictivas, metas de calorías) **no se muestran** mientras no estén aprobadas.
- Una ficha no sensible sin aprobar se muestra con la etiqueta «en revisión».
- El coach explica **solo** lo que dice la ficha, con su veredicto y nivel de evidencia; sin ficha, lo dice y no improvisa.
- Cada ficha cita fuentes primarias con DOI o PMID (`packages/content/src/knowledge/sources.ts`); ya no se enlaza a portales comerciales.

| Ficha | Tipo | Tema | Veredicto | Evidencia | Sensible | Oculta en D10 | Estado |
|---|---|---|---|---|---|---|---|
| `dec_comida` · ¿Cómo quieres manejar la comida? | decisión | comida | — | media | no | no | aprobada |
| `dec_estilo` · ¿Qué estilo de comida te queda? | decisión | comida | — | media | **sí** | sí | aprobada |
| `dec_entrenar` · ¿Cómo quieres entrenar? | decisión | entrenamiento | — | media | no | no | aprobada |
| `dec_cardio` · ¿Qué cardio? | decisión | cardio | — | alta | no | no | aprobada |
| `dec_reforzar` · ¿Qué te gustaría reforzar? | decisión | entrenamiento | — | media | no | no | aprobada |
| `myth_arroz` · ¿El arroz engorda? | mito | comida | depende | media | no | no | aprobada |
| `myth_papa` · ¿La papa es mala? | mito | comida | mito | media | no | no | aprobada |
| `myth_fruta` · ¿La fruta engorda por la fructosa? | mito | comida | mito | alta | no | no | aprobada |
| `myth_noche` · ¿Comer de noche engorda? | mito | comida | depende | media | no | no | aprobada |
| `myth_pan` · ¿El pan es el enemigo? | mito | comida | depende | media | no | no | aprobada |
| `myth_jugo` · ¿El jugo natural es igual que la fruta? | mito | comida | mito | media | no | no | aprobada |
| `myth_abdominales` · ¿Los abdominales queman la grasa de la panza? | mito | entrenamiento | mito | alta | no | no | aprobada |
| `myth_sudar` · ¿Sudar es adelgazar? | mito | entrenamiento | mito | alta | no | no | aprobada |
| `myth_pesas_mujer` · ¿Las pesas ponen tosca a la mujer? | mito | entrenamiento | mito | media | no | no | aprobada |
| `myth_cada_3h` · ¿Hay que comer cada 3 horas? | mito | comida | mito | alta | no | no | aprobada |
| `myth_arroz_menestra` · ¿Arroz con menestra es «doble carbohidrato»? | mito | comida | depende | media | no | no | aprobada |
| `myth_carbos_dia` · ¿Los carbohidratos se comen solo de día? | mito | comida | mito | media | no | no | aprobada |
| `myth_suplementos` · ¿Sin suplementos no hay resultados? | mito | suplementos | mito | alta | **sí** | no | aprobada |
| `myth_detox` · ¿El detox «limpia» el cuerpo? | mito | comida | mito | alta | **sí** | no | aprobada |
| `myth_dolor` · «Si no duele, no sirve» | mito | entrenamiento | mito | alta | no | no | aprobada |
| `cap_cenar_tarde` · ¿Cenar tarde engorda? | para entender | comida | depende | media | no | no | aprobada |
| `cap_arroz_menestra` · ¿Arroz con menestra es «doble carbohidrato»? | para entender | comida | depende | media | no | no | aprobada |
| `cap_jugo_fruta` · ¿El jugo del almuerzo equivale a comer fruta? | para entender | comida | depende | media | no | no | aprobada |
| `cap_pesas_dolor` · ¿Las pesas ponen «tosca» a la mujer? ¿Si no duele no sirve? | para entender | entrenamiento | depende | media | no | no | aprobada |
| `cap_mano_o_contar` · ¿Guía con la mano o contar calorías y macros? | para entender | comida | depende | media | no | no | aprobada |

## Hallazgos de la auditoría de R-01 (v7.3)

| Hallazgo de R-01 | Estado | Qué se hizo |
|---|---|---|
| ¿Comer de noche engorda? decía «mito» sin matiz | corregido | Veredicto «depende»; frase corta, un minuto y cinco minutos nuevos (energía total, calidad, reflujo y sueño, comer por ansiedad). |
| Pesas y mujer: afirmación sin matiz de fuerza y masa | corregido | Se aclara que en cargas altas hay más masa y fuerza sin volverse «tosca»; fuente Schoenfeld 2019 / Roberts 2020. |
| La papa: ejemplo ecuatoriano ausente | corregido | Se agrega `ecuadorExample` (llapingachos, papa cocida frente a frita). |
| El arroz: afirmación absoluta | corregido | Se quita el absoluto; matiz local (arroz blanco, porción, acompañantes) y fuente Hu 2012. |
| El pan: matiz de porción y tipo | corregido | Texto reescrito con porción y tipo de pan; sin demonizar. |
| Suplementos: «a menor costo» y falta de ejemplo local | corregido | Se quita «a menor costo»; se agrega `ecuadorExample`; sigue siendo ficha sensible. |
| Jugo natural: equivalencia con la fruta | corregido | Texto con fibra y saciedad; fuentes Muraki 2013 / Visputé 2011. |
| Cardio: falta de riesgo en las opciones | corregido | Se agrega `oneMinute` y el texto de riesgo en cada opción. |
| Estilo de comida: matiz sobre flexibilidad | corregido | Texto del un minuto revisado. |
| Fuentes: enlaces a portales de Precision Nutrition / ISSN | corregido | Reemplazados por citas con DOI/PMID (OMS, GABAS, ACSM, Johnston 2014, Schoenfeld 2015/2019, Holt 1995, Sawka 2007, Klein 2015, Damas 2016, Maughan 2018, Kerksick 2018, Helms 2014, Ruddick 2022, Vujovic 2022). |
| Nivel de evidencia subestimado en cuatro fichas | corregido | Sudar, abdominales, comer cada 3 h y fruta pasan a evidencia «alta». |
| Momentos del lunes con tono de reproche | corregido | `lunes_2` y `lunes_4` reescritos («hoy toca…, a tu ritmo»); el coach reconoce la vuelta sin pedir cuentas; prompt `coach-prompt-11`. |
| Lenguaje de «castigo» y «sin castigo» | corregido | Prohibido en el linter de lenguaje (`lint:lang`); el manual y los ejemplos se actualizan. |
| Cinco cápsulas educativas nuevas (§4 de R-01) | corregido | Fichas «para entender» `cap_cenar_tarde`, `cap_arroz_menestra`, `cap_jugo_fruta`, `cap_pesas_dolor`, `cap_mano_o_contar`: una línea, un minuto, cinco minutos y fuentes; cierran con la decisión de la persona. Salen junto a su mito o decisión («Comparar opciones»), y en «Armar mi almuerzo» con arroz y menestra o con jugo. |
| Voz de las cinco fichas nuevas y de las corregidas | decisión de producto | Esperando a Guillermo Suco: la voz del fundador (ver `docs/MUESTRA_VOZ.md`); el contenido factual ya está aprobado. |

## Qué revisar en cada ficha

### ¿Cómo quieres manejar la comida? (`dec_comida`)
- **Pregunta:** ¿Cómo te gustaría llevar la comida: sin números, con una referencia por plato o contando?
- **Respuesta corta:** Puedes comer guiándote por tu mano, por una referencia por plato o contando. Ninguna es la correcta: la que sostengas.
- **Un minuto:** Hay cuatro formas de llevar la comida. La guía con la mano no usa números y es la más simple. La referencia por plato te muestra una cifra aproximada de cada plato. Contar calorías o macros da más precisión pero cuesta más esfuerzo y no es para todas las personas. Puedes empezar por una y cambiar cuando quieras.
- **Cinco minutos:** Contar da más información, pero también más carga mental, y no mejora los resultados si te hace abandonar. Muchas personas empiezan con la mano o con la referencia por plato y, si lo quieren, pasan a contar. El conteo se ofrece solo cuando tu perfil lo permite, con pisos de seguridad y calculado por el motor de Ahú, no por el coach. Si tuviste una mala experiencia contando antes, es una buena razón para empezar más liviano.
- **Ejemplo de Ecuador:** Con la mano: una palma de pollo, un puño de arroz y verduras. Con referencia: una cifra aproximada para el encebollado regular. Contando: sumas lo del día frente a tu referencia.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Johnston et al., 2014 · JAMA · DOI 10.1001/jama.2014.10397 · PMID 25182101](https://pubmed.ncbi.nlm.nih.gov/25182101/)
- **Opciones:**
  - **Sin números (la mano)** — esfuerzo 1/3, precisión 1/3. Para: Quien quiere simplicidad o ya se estresó contando. Riesgos: Menos precisión; depende de tu ojo. Efecto en la app: El Constructor muestra la guía con tu mano y oculta las cifras.
  - **Referencia por plato** — esfuerzo 1/3, precisión 2/3. Para: Quien quiere un orden de magnitud sin llevar cuentas. Riesgos: La cifra es una referencia: la receta de tu casa puede ser distinta. Efecto en la app: El Constructor muestra «≈ kcal» por plato.
  - **Contar calorías** — esfuerzo 3/3, precisión 3/3. Para: Adultos sanos que lo piden y quieren más control. Riesgos: Puede volverse obsesivo; exige registrar todo. Efecto en la app: Hoy y el Constructor muestran tu referencia diaria calculada por el motor, con pisos de seguridad. Elegible si: {"energyEligible":true}. Oculta en D10.
  - **Contar macros** — esfuerzo 3/3, precisión 3/3. Para: Quien ya entiende calorías y quiere cuidar proteína. Riesgos: Mismo riesgo que contar calorías, con más cuentas. Efecto en la app: Hoy y el Constructor muestran referencia de calorías y de proteína, carbohidratos y grasa. Elegible si: {"energyEligible":true}. Oculta en D10.
- **Recomendación determinista:** si {"triedBefore":"calorias"} → mano (Ya probaste contar antes. Empezamos más liviano y, si lo quieres, lo retomamos después.); si no → plato (Es lo que haríamos nosotros: una referencia por plato te orienta sin llevar cuentas.)

### ¿Qué estilo de comida te queda? (`dec_estilo`)
- **Pregunta:** ¿Qué estilo de comida te queda mejor?
- **Respuesta corta:** Tu comida de siempre, ajustada, es la que más se sostiene. Otros estilos tienen sus pros y sus límites.
- **Un minuto:** El mejor estilo es el que puedes sostener con tu vida y tu familia. Tu comida de siempre, con porciones ajustadas, suele ser la que más dura; a algunas personas les funciona mejor otro patrón (vegetariano, menos carbohidrato), y la mejor opción es la que puedes sostener. Menos carbohidrato o vegetariano son opciones válidas con buena planificación. Ayuno intermitente y keto son más restrictivos y no son para todas las personas.
- **Cinco minutos:** Los estudios comparando estilos de comida encuentran resultados similares a largo plazo cuando la adherencia es parecida. Los estilos más restrictivos (keto, ayuno) pueden dificultar la vida social y no son recomendables si has tenido una relación difícil con la comida, estás embarazada, tienes una condición médica o tomas medicinas. Ahú acompaña mejor las opciones con platos reales de aquí; no cambia sus platos por estilo.
- **Ejemplo de Ecuador:** Menos carbohidrato en un almuerzo ejecutivo puede ser pedir menos arroz y más ensalada; vegetariano, menestra con huevo y queso.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Johnston et al., 2014 · JAMA · DOI 10.1001/jama.2014.10397 · PMID 25182101](https://pubmed.ncbi.nlm.nih.gov/25182101/)
- **Opciones:**
  - **Mi comida de siempre, ajustada** — esfuerzo 1/3, precisión 2/3. Para: La mayoría de las personas. Riesgos: Pocos; depende de las porciones. Efecto en la app: Sin cambios: el Constructor y el plan se quedan como están.
  - **Menos carbohidrato** — esfuerzo 2/3, precisión 2/3. Para: Quien prefiere más proteína y verduras. Riesgos: Puede dejarte con menos energía si recortas demasiado. Efecto en la app: Guardamos tu preferencia; en el Constructor puedes pedir menos arroz o menos maduro.
  - **Vegetariana** — esfuerzo 2/3, precisión 2/3. Para: Quien no come carne por gusto o valores. Riesgos: Hay que cuidar proteína y vitamina B12. Efecto en la app: Guardamos tu preferencia; el Constructor no cambia sus platos por ella.
  - **Ayuno intermitente** — esfuerzo 2/3, precisión 1/3. Para: Adultos sanos que lo piden, sin historia de conducta alimentaria difícil. Riesgos: Puede disparar atracones y no es para todas las personas. Efecto en la app: Guardamos tu preferencia; el Constructor no cambia sus platos por ella. Oculta en D10.
  - **Keto** — esfuerzo 3/3, precisión 2/3. Para: Casos puntuales con acompañamiento profesional. Riesgos: Muy restrictiva; puede afectar energía, colesterol y vida social. Efecto en la app: Guardamos tu preferencia; el Constructor no cambia sus platos por ella. Oculta en D10.
- **Recomendación determinista:** si no → tradicional (Es lo que haríamos nosotros: tu comida de siempre, con porciones ajustadas, es la que más se sostiene.)

### ¿Cómo quieres entrenar? (`dec_entrenar`)
- **Pregunta:** ¿Cómo te gustaría repartir tu entrenamiento?
- **Respuesta corta:** Cuerpo completo repite cada movimiento más veces; torso y pierna o por grupos dan más volumen a quien ya tiene base.
- **Un minuto:** Con cuerpo completo trabajas todo en cada sesión: es lo mejor si empiezas o entrenas pocos días, porque repites cada movimiento más veces. Con torso y pierna dividimos el cuerpo en dos días. Con un split por grupos (pierna y core / torso) tienes más volumen por grupo, pero necesitas más días y más base.
- **Cinco minutos:** Con volumen semanal equivalente, las divisiones tienen resultados parecidos; lo que cambia es lo que se acomoda a tus días y a tu nivel. Dos días a la semana rinden mejor con cuerpo completo. A partir de tres días y con una base, torso y pierna o un split permiten más series por grupo sin alargar tanto las sesiones.
- **Ejemplo de Ecuador:** Con 2 días en casa, cuerpo completo; con 4 días en el gimnasio, un día de pierna y core y otro de torso.
- **Fuentes:** [Schoenfeld, Grgic y Krieger, 2019 · J Sports Sci · DOI 10.1080/02640414.2018.1555906 · PMID 30558493](https://pubmed.ncbi.nlm.nih.gov/30558493/) · [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines)
- **Opciones:**
  - **Cuerpo completo** — esfuerzo 1/3, precisión 2/3. Para: Quien empieza, vuelve o entrena 2 días. Riesgos: Sesiones más largas por el número de movimientos. Efecto en la app: Tus sesiones A y B trabajan todo el cuerpo.
  - **Torso y pierna** — esfuerzo 2/3, precisión 2/3. Para: Quien entrena 3 o 4 días y ya tiene base. Riesgos: Pide al menos 3 días para que cada grupo se repita. Efecto en la app: Un día es de piernas y el otro de torso. Elegible si: {"minDays":3,"stages":["A1","I1"]}.
  - **Por grupos (pierna y core / torso)** — esfuerzo 3/3, precisión 3/3. Para: Quien entrena 3 o 4 días y lleva tiempo entrenando. Riesgos: Exige más días, más recuperación y buena técnica. Efecto en la app: Un día es de hombros y piernas y el otro de pecho, espalda y brazos. Elegible si: {"minDays":3,"stages":["A1","I1"]}.
- **Recomendación determinista:** si {"stages":["I1"],"minDays":3} → split (Entrenas hace tiempo y tienes 3 o más días: el split te da más volumen por grupo.); si {"stages":["A1"],"minDays":3} → upper_lower (Ya tienes base y 3 o más días: torso y pierna suma volumen sin complicarte.); si no → full_body (Con 2 días o aprendiendo, el cuerpo completo repite cada movimiento más veces y se aprende mejor.)

### ¿Qué cardio? (`dec_cardio`)
- **Pregunta:** ¿Qué tipo de cardio te gustaría hacer?
- **Respuesta corta:** Caminar sirve y se sostiene. Los intervalos rinden más por minuto, pero piden base y que tu salud lo permita.
- **Un minuto:** Caminar a paso firme es el cardio más fácil de sostener y no cansa la recuperación de tus piernas. La bici o la elíptica cuidan las articulaciones. Los intervalos (ráfagas cortas y exigentes) rinden más por minuto, pero piden base y buena salud. También puedes empezar solo con fuerza y sumar caminatas después: la fuerza suma salud, aunque las guías recomiendan añadir actividad aeróbica con el tiempo.
- **Cinco minutos:** La OMS recomienda entre 150 y 300 minutos de actividad aeróbica moderada a la semana para adultos, además de fuerza dos días o más. Caminar cuenta. Los intervalos de alta intensidad son eficientes en tiempo, pero no son para quien empieza ni para quien tenga síntomas con el esfuerzo; por eso solo se ofrecen cuando tu cribado de salud no marcó señales y llevas base.
- **Ejemplo de Ecuador:** Caminar 15 minutos por el malecón o el parque después de la sesión; bici los fines de semana.
- **Fuentes:** [OMS · Actividad física](https://www.who.int/news-room/fact-sheets/detail/physical-activity) · [Bull et al., 2020 · Br J Sports Med · DOI 10.1136/bjsports-2020-102955 · PMID 33239350](https://pubmed.ncbi.nlm.nih.gov/33239350/) · [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines)
- **Opciones:**
  - **Caminar** — esfuerzo 1/3, precisión 2/3. Para: Casi todas las personas. Riesgos: Muy bajos. Efecto en la app: Tu plan sugiere una caminata ligera al final de las sesiones largas.
  - **Bici o elíptica** — esfuerzo 2/3, precisión 2/3. Para: Quien quiere cuidar rodillas y tobillos. Riesgos: Necesitas el equipo o la bici. Efecto en la app: Tu plan sugiere bici o elíptica al final de las sesiones largas.
  - **Intervalos** — esfuerzo 3/3, precisión 3/3. Para: Quien tiene base, salud sin señales y quiere ahorrar tiempo. Riesgos: Exigentes; no son para quien tiene síntomas con el esfuerzo. Efecto en la app: Tu plan sugiere intervalos cortos al final de las sesiones largas. Elegible si: {"stages":["A1","I1"],"cleared":true}.
  - **Ninguno por ahora** — esfuerzo 1/3, precisión 1/3. Para: Quien prefiere enfocarse en la fuerza. Riesgos: Menos gasto semanal; la fuerza suma salud y las guías recomiendan añadir caminatas con el tiempo. Efecto en la app: Tu plan deja de sugerir cardio.
- **Recomendación determinista:** si no → walk (Es lo que haríamos nosotros: caminar es lo más fácil de sostener y suma.)

### ¿Qué te gustaría reforzar? (`dec_reforzar`)
- **Pregunta:** ¿Hay algo que te gustaría reforzar un poco más?
- **Respuesta corta:** Elegimos un accesorio para ese foco y entra a la rotación semanal. Tu plan sigue trabajando todo el cuerpo.
- **Un minuto:** Un accesorio es un ejercicio corto que sumamos a tu sesión. Si eliges un foco, lo ponemos primero entre los complementos y entra a la rotación semanal. No cambia tu plan base ni depende de tu sexo; es una preferencia tuya.
- **Cinco minutos:** Reforzar un grupo con un par de series adicionales por semana es una forma sencilla de personalizar sin romper el equilibrio del programa. Si no tienes un foco, el plan ya trabaja todo el cuerpo y puedes cambiar de opinión cuando quieras.
- **Ejemplo de Ecuador:** Si eliges glúteo, entra el puente de glúteos; si eliges hombros, la elevación lateral.
- **Fuentes:** [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines)
- **Opciones:**
  - **Glúteo** — esfuerzo 1/3, precisión 2/3. Para: Quien quiere más trabajo de cadera. Riesgos: Pocos. Efecto en la app: Entra el puente de glúteos a tu rotación (desde sesiones de 30 min).
  - **Brazos** — esfuerzo 1/3, precisión 2/3. Para: Quien quiere más curl y tríceps. Riesgos: Pocos. Efecto en la app: Entra un ejercicio de brazos a tu rotación (desde sesiones de 30 min).
  - **Hombros** — esfuerzo 1/3, precisión 2/3. Para: Quien quiere más hombro. Riesgos: Cuida el rango y la carga. Efecto en la app: Entra la elevación lateral a tu rotación (desde sesiones de 30 min).
  - **Core** — esfuerzo 1/3, precisión 2/3. Para: Quien quiere más estabilidad. Riesgos: Pocos. Efecto en la app: Entra el bicho muerto a tu rotación (desde sesiones de 30 min).
  - **Nada en especial** — esfuerzo 1/3, precisión 1/3. Para: Quien prefiere el plan base. Riesgos: Ninguno. Efecto en la app: Sin cambios: el plan sigue trabajando todo el cuerpo.
- **Recomendación determinista:** si no → none (Si no tienes un foco, tu plan ya trabaja todo el cuerpo; puedes sumar uno cuando quieras.)

### ¿El arroz engorda? (`myth_arroz`)
- **Pregunta:** ¿Has escuchado que el arroz engorda?
- **Respuesta corta (depende):** El arroz no engorda por sí solo: cuenta cuánto sirves y cómo queda el plato completo.
- **Un minuto:** Ningún alimento solo decide tu peso; cuentan la porción y lo que lo acompaña. Una taza de arroz aporta energía y rinde en un almuerzo de aquí. Si lo acompañas con proteína y verduras te sacia más. Lo que cambia el resultado es la cantidad que sirves, no que el arroz esté o no en el plato.
- **Cinco minutos:** El arroz blanco cocido aporta carbohidrato de absorción rápida y poca fibra; por eso sirve de combustible para entrenar y rinde bien con una proteína (pollo, menestra, huevo) y vegetales. Las guías alimentarias recomiendan basar la comida en alimentos de origen vegetal, y los cereales son parte de eso. En Ecuador el arroz es base de una o dos comidas al día, así que la clave es la porción y acompañarlo de menestra, proteína y vegetales: en estudios con mucha población, comer más arroz blanco cada día se asoció con más riesgo de diabetes tipo 2 (Hu et al., 2012). El riesgo no es el arroz: es servirlo en cantidades grandes todos los días sin notar cuánto, o comerlo sin nada más. En Ahú puedes ajustar la porción con un toque («Sin arroz», «Yapa de arroz») y ver cómo cambia el plato.
- **Ejemplo de Ecuador:** Un almuerzo ejecutivo con 1 taza de arroz, pollo y menestra es muy distinto de uno con 3 tazas y poco más: el arroz es el mismo, la porción no.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [MSP Ecuador · Guías alimentarias GABAS (2018)](https://www.salud.gob.ec/guias-alimentarias-gabas/) · [Hu et al., 2012 · BMJ · DOI 10.1136/bmj.e1454 · PMID 22422870](https://pubmed.ncbi.nlm.nih.gov/22422870/)

### ¿La papa es mala? (`myth_papa`)
- **Pregunta:** ¿Te dijeron que la papa es de lo peor para bajar de peso?
- **Respuesta corta (mito):** La papa cocida o al horno sacia y aporta potasio; lo que sube el total es freírla en abundancia.
- **Un minuto:** La papa no es una comida «mala». Cocida, al horno o en sopa es de las que más sacia. Lo que cambia el balance es la fritura y las porciones grandes. Una porción razonable de papa dentro de un plato con proteína y verduras sigue siendo una buena elección.
- **Cinco minutos:** Estudios de saciedad ubican a la papa cocida entre los alimentos que más llenan por caloría. Aporta potasio, vitamina C y fibra (con cáscara). Las papas fritas y los snacks de papa suman mucha grasa y energía en poco volumen. Para elegir: prefiere cocida, en sopa o en locro, y si comes frita, mira el tamaño de la porción. No hace falta eliminarla.
- **Ejemplo de Ecuador:** La papa cocida o en sopa ligera sacia mucho; un locro con queso y refrito o un llapingacho dorado en aceite caben en tu semana, solo aportan más grasa y energía que la papa hervida.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Holt et al., 1995 · Eur J Clin Nutr · PMID 7498104](https://pubmed.ncbi.nlm.nih.gov/7498104/)

### ¿La fruta engorda por la fructosa? (`myth_fruta`)
- **Pregunta:** ¿Has oído que la fruta engorda por su azúcar?
- **Respuesta corta (mito):** La fruta entera trae fibra y agua; en cantidades normales no es lo que sube la grasa.
- **Un minuto:** La fruta entera tiene fibra, agua y vitaminas, y sacia. La fructosa que contiene viene «empaquetada» en esa fibra, distinto de un refresco o un jugo con azúcar añadida. Comer fruta con normalidad no es la razón por la que alguien sube de peso.
- **Cinco minutos:** Las guías de salud recomiendan comer fruta a diario. El problema de azúcar viene sobre todo de bebidas azucaradas y productos con azúcar añadida, no de la fruta entera. Una porción de fruta (una guineo, una naranja, una taza de papaya) es un buen aperitivo. Si tienes una condición de salud que afecte tu azúcar en sangre, consulta con un profesional sobre cuánta fruta te conviene.
- **Ejemplo de Ecuador:** Un guineo o una porción de papaya a media tarde te llena más que un jugo en caja, aunque ambos «sean fruta».
- **Fuentes:** [Muraki et al., 2013 · BMJ · DOI 10.1136/bmj.f5001 · PMID 23990623](https://pubmed.ncbi.nlm.nih.gov/23990623/) · [OMS (2015) · Guideline: Sugars intake for adults and children](https://www.who.int/publications/i/item/9789241549028) · [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)

### ¿Comer de noche engorda? (`myth_noche`)
- **Pregunta:** ¿Te han dicho que cenar tarde engorda?
- **Respuesta corta (depende):** El total del día y la semana pesa más que la hora; cenar muy tarde sí puede subir el hambre del día siguiente.
- **Un minuto:** El total del día y la semana sigue siendo lo principal para tu peso, pero cenar muy tarde sí puede aumentar el hambre al día siguiente y dificultar el control del azúcar en sangre. Si cenas tarde porque sales del trabajo, cena con calma y con un plato normal; si puedes elegir, un horario más temprano ayuda al apetito y al sueño.
- **Cinco minutos:** Con las mismas calorías totales, comer más tarde en el día no cambió la pérdida de peso de forma importante (Ruddick-Collins et al., 2022). Aun así, en un ensayo cruzado cenar tarde subió las señales de hambre del día siguiente, bajó un poco el gasto en vigilia y empeoró la tolerancia a la glucosa (Vujović et al., 2022). Lo práctico: elige un horario que puedas sostener y no te obligues a ayunar por la noche ni a «compensar». Si cenar tarde te dificulta dormir, puedes adelantar un poco o hacer una cena más liviana por comodidad, no por miedo.
- **Ejemplo de Ecuador:** Un seco de pollo a las 9 de la noche después del gimnasio sigue siendo un plato de comida normal.
- **Fuentes:** [Vujović et al., 2022 · Cell Metab · DOI 10.1016/j.cmet.2022.09.007 · PMID 36198293](https://pubmed.ncbi.nlm.nih.gov/36198293/) · [Ruddick-Collins et al., 2022 · Cell Metab · DOI 10.1016/j.cmet.2022.08.001 · PMID 36087576](https://pubmed.ncbi.nlm.nih.gov/36087576/)

### ¿El pan es el enemigo? (`myth_pan`)
- **Pregunta:** ¿Escuchaste que hay que dejar el pan para bajar de peso?
- **Respuesta corta (depende):** El pan no es el problema: depende de cuánto y con qué lo comes. El pan integral y el normal caben en el plan.
- **Un minuto:** Ningún pan te impide bajar de grasa. Lo que cambia es cuántos panes comes y con qué: un pan con queso y huevo sacia; cuatro panes con mantequilla sumarán más. El pan integral aporta algo más de fibra, pero el pan de agua también cabe.
- **Cinco minutos:** Los carbohidratos son una fuente de energía y ningún alimento solo decide tu peso; cuentan la porción y lo que lo acompaña. Para saciarte, junta el pan con proteína (huevo, queso fresco, atún) y fruta. Si el pan te «llama» a comer más de la cuenta, prueba servirte la cantidad antes de empezar en vez de comer del canasto.
- **Ejemplo de Ecuador:** Un desayuno con un pan de agua, huevo y café con leche es un desayuno completo, no un error.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [MSP Ecuador · Guías alimentarias GABAS (2018)](https://www.salud.gob.ec/guias-alimentarias-gabas/)

### ¿El jugo natural es igual que la fruta? (`myth_jugo`)
- **Pregunta:** ¿Crees que un vaso de jugo natural equivale a comer la fruta?
- **Respuesta corta (mito):** Un jugo trae el azúcar de varias frutas sin la fibra: se toma rápido y sacia menos que la fruta entera.
- **Un minuto:** Un vaso de jugo puede llevar tres o cuatro frutas y casi nada de fibra, así que lo tomas en un minuto y no te sacia. La fruta entera te hace masticar y llena más. Y si el jugo lleva azúcar añadida, suma bastante más.
- **Cinco minutos:** La OMS recomienda limitar los azúcares libres, que incluyen los de jugos de fruta. El jugo natural, aun sin azúcar, es una bebida con energía y no reemplaza a la fruta entera. En el almuerzo ejecutivo, el jugo con azúcar suma a la comida igual que el plato; puedes pedirlo con menos azúcar o cambiarlo por agua.
- **Ejemplo de Ecuador:** El jugo de naranjilla con dos cucharadas de azúcar del almuerzo ejecutivo suma más de lo que parece; una naranja entera te llena más.
- **Fuentes:** [OMS (2015) · Guideline: Sugars intake for adults and children](https://www.who.int/publications/i/item/9789241549028) · [Muraki et al., 2013 · BMJ · DOI 10.1136/bmj.f5001 · PMID 23990623](https://pubmed.ncbi.nlm.nih.gov/23990623/)

### ¿Los abdominales queman la grasa de la panza? (`myth_abdominales`)
- **Pregunta:** ¿Crees que hacer abdominales quema la grasa de esa zona?
- **Respuesta corta (mito):** No se puede quemar grasa de una sola zona: baja en todo el cuerpo según tu balance y tu constancia.
- **Un minuto:** El cuerpo no elige de dónde sacar la grasa: la va usando de todo el cuerpo y de las zonas en el orden que le toca a cada persona. Los abdominales fortalecen el músculo, pero no «derriten» la grasa de encima. Para ver el abdomen, lo que más ayuda es la constancia con fuerza, el movimiento diario y la comida.
- **Cinco minutos:** Los estudios de «reducción localizada» no encuentran que entrenar una zona reduzca la grasa solo de esa zona. El ejercicio de fuerza total mantiene músculo mientras bajas grasa, y el core se trabaja mejor con ejercicios completos (sentadillas, remos, planchas). Un core fuerte ayuda a entrenar con seguridad aunque la panza no cambie primero.
- **Ejemplo de Ecuador:** Cien abdominales al día no cambian la panza por sí solos; tres sesiones de fuerza a la semana y caminar sí cambian tu cuerpo entero.
- **Fuentes:** [Vispute et al., 2011 · J Strength Cond Res · DOI 10.1519/JSC.0b013e3181fb4a46 · PMID 21804427](https://pubmed.ncbi.nlm.nih.gov/21804427/) · [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines)

### ¿Sudar es adelgazar? (`myth_sudar`)
- **Pregunta:** ¿Piensas que si sudas mucho estás bajando grasa?
- **Respuesta corta (mito):** Sudar es regular la temperatura, no quemar grasa. La báscula baja por agua y vuelve cuando bebes.
- **Un minuto:** El sudor es agua y sales: tu cuerpo se enfría. Si te pesas después de sudar mucho vas a ver menos peso, pero es agua y vuelve cuando bebes. La grasa se usa con el tiempo, con la suma de entrenamiento y comida, no con la cantidad de sudor de un día.
- **Cinco minutos:** Entrenar con ropa de plástico o en sauna solo pierde líquidos y puede ser peligroso. Un día de calor suda más que uno fresco con el mismo trabajo. Mide tu avance con la fuerza, las medidas y cómo te sientes, no con el sudor del día.
- **Ejemplo de Ecuador:** En Guayaquil sudas más que en Quito con la misma sesión; eso no significa que quemes más grasa.
- **Fuentes:** [Sawka et al., 2007 · Med Sci Sports Exerc (ACSM) · DOI 10.1249/mss.0b013e31802ca597 · PMID 17277604](https://pubmed.ncbi.nlm.nih.gov/17277604/) · [OMS · Actividad física](https://www.who.int/news-room/fact-sheets/detail/physical-activity)

### ¿Las pesas ponen tosca a la mujer? (`myth_pesas_mujer`)
- **Pregunta:** ¿Has oído que las pesas «ponen tosca» a una mujer?
- **Respuesta corta (mito):** Las mujeres no se ponen toscas con pesas: ganan fuerza y firmeza; el volumen grande exige años y mucha comida.
- **Un minuto:** Ganar mucho músculo toma años, entrenamiento muy específico y comer más de lo que se gasta. Con 2 o 3 sesiones por semana, las mujeres ganan fuerza, firmeza y mejor postura, y protegen los huesos. Las pesas son una herramienta para tu salud, no para cambiar tu figura de golpe.
- **Cinco minutos:** Las guías de actividad física recomiendan el entrenamiento de fuerza para todos los adultos. Las mujeres ganan músculo en un porcentaje relativo muy similar al de los hombres, pero parten de menor masa muscular total y menos testosterona, por lo que ganar volumen grande requiere años y comer de más a propósito. Los programas de fuerza se asocian con mejor salud ósea y metabólica. En Ahú el plan no cambia por sexo: se ajusta por nivel, tiempo y equipo.
- **Ejemplo de Ecuador:** Una sesión de goblet, remo y press con mancuernas de 8 kg no te pone «grande»: te da fuerza para cargar las compras y subir gradas.
- **Fuentes:** [Roberts, Nuckols y Krieger, 2020 · J Strength Cond Res · DOI 10.1519/JSC.0000000000003521 · PMID 32218059](https://pubmed.ncbi.nlm.nih.gov/32218059/) · [OMS · Actividad física](https://www.who.int/news-room/fact-sheets/detail/physical-activity) · [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines)

### ¿Hay que comer cada 3 horas? (`myth_cada_3h`)
- **Pregunta:** ¿Te dijeron que debes comer cada 3 horas para «acelerar el metabolismo»?
- **Respuesta corta (mito):** Comer más veces no acelera el metabolismo. Come con la frecuencia que puedas sostener y te dé saciedad.
- **Un minuto:** El metabolismo no se acelera por comer cada tres horas; lo que cuenta es el total. Algunas personas se sienten mejor con tres comidas, otras con cinco. Elige el horario que se acomode a tu trabajo y que te ayude a no llegar con hambre excesiva a la comida.
- **Cinco minutos:** Comparando frecuencias de comida con el mismo total de energía, no se observan diferencias relevantes en el gasto ni en la pérdida de grasa. La mejor frecuencia es la que sostienes. Si picar te lleva a comer de más, es mejor tres comidas y un snack planeado; si con tres comidas te atracas, quizá convenga una más.
- **Ejemplo de Ecuador:** Desayuno, almuerzo y cena con una fruta a media tarde funciona para muchas personas que trabajan en oficina.
- **Fuentes:** [Schoenfeld, Aragon y Krieger, 2015 · Nutr Rev · DOI 10.1093/nutrit/nuu017 · PMID 26024494](https://pubmed.ncbi.nlm.nih.gov/26024494/) · [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)

### ¿Arroz con menestra es «doble carbohidrato»? (`myth_arroz_menestra`)
- **Pregunta:** ¿Has escuchado que arroz con menestra «es doble carbohidrato»?
- **Respuesta corta (depende):** La menestra aporta proteína vegetal y fibra; es una combinación típica que cabe si cuidas las porciones.
- **Un minuto:** La menestra (lenteja, fréjol) trae carbohidrato, sí, pero también proteína vegetal y fibra, que sacian. Junto con arroz y una proteína animal es una comida completa y tradicional. Lo que decide es la porción de cada uno: más menestra y un poco menos de arroz es una buena forma de ajustar.
- **Cinco minutos:** Las leguminosas son recomendadas por las guías alimentarias por su fibra, proteínas y micronutrientes. Combinadas con cereales forman un perfil nutricional más completo. Si buscas más saciedad, prueba una menestra más generosa y arroz moderado, con pollo o carne asada. En Ahú puedes ajustar arroz y menestra por separado en el almuerzo ejecutivo.
- **Ejemplo de Ecuador:** Pollo, 1 taza de arroz y un cucharón de menestra es un almuerzo clásico y balanceado.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [MSP Ecuador · Guías alimentarias GABAS (2018)](https://www.salud.gob.ec/guias-alimentarias-gabas/) · [Hu et al., 2012 · BMJ · DOI 10.1136/bmj.e1454 · PMID 22422870](https://pubmed.ncbi.nlm.nih.gov/22422870/)

### ¿Los carbohidratos se comen solo de día? (`myth_carbos_dia`)
- **Pregunta:** ¿Te han dicho que los carbohidratos solo se comen en el día?
- **Respuesta corta (mito):** No hay una hora vetada para los carbohidratos: importan la cantidad total y cómo te sientes.
- **Un minuto:** Tu cuerpo usa y guarda energía todo el día; no hay un interruptor que se apague a las 6 de la tarde. Lo que importa es el total del día. Comer arroz o pan en la cena es válido; algunas personas duermen mejor con una cena con algo de carbohidrato.
- **Cinco minutos:** No hay evidencia sólida de que mover los carbohidratos al desayuno o quitarlos de la noche cambie por sí solo la pérdida de grasa. Si entrenas por la tarde, un carbohidrato antes o después ayuda a rendir y recuperarte. Ordena tu plato según tu hambre, tu horario y tu entrenamiento.
- **Ejemplo de Ecuador:** Un plato de arroz con pollo en la cena después de entrenar es una comida completa.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Ruddick-Collins et al., 2022 · Cell Metab · DOI 10.1016/j.cmet.2022.08.001 · PMID 36087576](https://pubmed.ncbi.nlm.nih.gov/36087576/)

### ¿Sin suplementos no hay resultados? (`myth_suplementos`)
- **Pregunta:** ¿Piensas que sin suplementos no se logran resultados?
- **Respuesta corta (mito):** Los resultados vienen de entrenar, comer y dormir con constancia. Los suplementos, como mucho, añaden un detalle pequeño.
- **Un minuto:** Lo que mueve tu cuerpo es el entrenamiento, la comida y el descanso mantenidos en el tiempo. Los suplementos no reemplazan eso; la mayoría no aporta nada que una comida normal no dé, y algunos tienen riesgos. Si te interesa uno, habla antes con un profesional de salud.
- **Cinco minutos:** Las posturas de las sociedades científicas indican que pocos suplementos tienen respaldo (por ejemplo, creatina y cafeína en ciertos contextos), con efectos modestos y sobre una base de buena alimentación y entrenamiento. Muchos productos no están bien regulados. Ahú no recomienda dosis ni productos concretos; si dudas, un nutricionista puede orientarte según tu caso.
- **Ejemplo de Ecuador:** Pollo, pescado, huevos o lácteos cubren tu proteína igual de bien que un batido; la proteína en polvo es solo una opción práctica si te cuesta llegar con comida.
- **Fuentes:** [Kerksick et al., 2018 · J Int Soc Sports Nutr · DOI 10.1186/s12970-018-0242-y](https://pmc.ncbi.nlm.nih.gov/articles/PMC6090881/) · [Maughan et al., 2018 · Br J Sports Med (COI) · DOI 10.1136/bjsports-2018-099027](https://bjsm.bmj.com/content/52/7/439) · [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)

### ¿El detox «limpia» el cuerpo? (`myth_detox`)
- **Pregunta:** ¿Has probado o escuchado de jugos o tés detox para «desintoxicar»?
- **Respuesta corta (mito):** Tu hígado y tus riñones ya filtran lo que hace falta. Los productos detox no hacen más que eso y pueden ser riesgosos.
- **Un minuto:** Tu cuerpo ya tiene su propio sistema para eliminar desechos: el hígado, los riñones y el intestino. Un jugo o té detox no mejora eso, y los ayunos «de limpieza» pueden dejarte sin energía y sin nutrientes. Si quieres sentirte mejor, come con regularidad, bebe agua y duerme.
- **Cinco minutos:** Las revisiones científicas no encuentran respaldo para las dietas detox; la pérdida de peso inicial suele ser agua y masa muscular, y se recupera. Algunos productos contienen laxantes o diuréticos que pueden causar daño. Si estás pensando en hacer una de estas dietas por culpa o para compensar una comida, conversa con alguien de confianza o con un profesional.
- **Ejemplo de Ecuador:** Un té «quema grasa» de la tienda no reemplaza un almuerzo normal; puede darte mareo y rebote de hambre.
- **Fuentes:** [Klein y Kiat, 2015 · J Hum Nutr Diet · DOI 10.1111/jhn.12286 · PMID 25522674](https://pubmed.ncbi.nlm.nih.gov/25522674/) · [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)

### «Si no duele, no sirve» (`myth_dolor`)
- **Pregunta:** ¿Piensas que si el ejercicio no duele, no está funcionando?
- **Respuesta corta (mito):** El esfuerzo no es dolor. Cansancio muscular, sí; dolor agudo o molestia que no cede, es señal para parar.
- **Un minuto:** Sentir que trabajaste es normal; sentir dolor agudo en una articulación no. El progreso viene de repetir sesiones con buen control, no de aguantar dolor. Si algo te duele al moverte, detén el ejercicio y avisa; no lo «pases» a la fuerza.
- **Cinco minutos:** La guía de ejercicio distingue entre fatiga muscular (que cede en uno o dos días) y dolor articular o punzante (que es una señal de alarma). Entrenar con margen, buena técnica y progresión gradual reduce el riesgo de lesión sin perder resultados. En Ahú, si reportas dolor, paramos la progresión de ese ejercicio hasta que me digas que ya pasó.
- **Ejemplo de Ecuador:** Agujetas en las piernas al día siguiente de la primera sentadilla son normales; un dolor fuerte en la rodilla, no.
- **Fuentes:** [Damas et al., 2016 · J Physiol · DOI 10.1113/JP272472 · PMID 27219125](https://pubmed.ncbi.nlm.nih.gov/27219125/) · [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines)

### ¿Cenar tarde engorda? (`cap_cenar_tarde`)
- **Pregunta:** ¿Has oído que el arroz o el pan después de las 6 de la tarde «se convierten en grasa» porque el metabolismo se apaga de noche?
- **Respuesta corta (depende):** Tu cuerpo no apaga el gasto al anochecer; el horario cuenta por el hambre y el sueño, no porque el arroz engorde de noche.
- **Un minuto:** Con las mismas calorías totales, quienes comen más en la tarde-noche bajan lo mismo que quienes comen más temprano. Cenar muy tarde sí puede subir el hambre del día siguiente, bajar un poco el gasto en vigilia y dificultar el manejo de la glucosa. Por eso el horario importa, pero ningún alimento queda fuera por la hora.
- **Cinco minutos:** En ensayos controlados con las mismas calorías totales, el peso perdido fue similar con comidas más temprano o más tarde. Cenar muy tarde, en cambio, se asoció con más hambre al día siguiente, menor gasto en reposo y menor tolerancia a la glucosa. Opciones prácticas: cenar temprano y ligero suele favorecer el sueño, la digestión y el apetito, pero cuesta si sales tarde o entrenas de noche; cenar a las 8 o 9 con un carbohidrato moderado es práctico en rutinas laborales de aquí y repone la energía tras entrenar, siempre que no llegues con hambre extrema. Tú eliges el horario que encaje con tu jornada, tu descanso y tu entrenamiento, cuidando el total del día.
- **Ejemplo de Ecuador:** Un seco de pollo a las 9 de la noche, después de salir del trabajo o del gimnasio, es una comida normal; lo que ayuda es no llegar con hambre extrema.
- **Fuentes:** [Ruddick-Collins et al., 2022 · Cell Metab · DOI 10.1016/j.cmet.2022.08.001 · PMID 36087576](https://pubmed.ncbi.nlm.nih.gov/36087576/) · [Vujović et al., 2022 · Cell Metab · DOI 10.1016/j.cmet.2022.09.007 · PMID 36198293](https://pubmed.ncbi.nlm.nih.gov/36198293/)
- **Opciones:**
  - **Cenar temprano y ligero** — esfuerzo 2/3, precisión 2/3. Para: Quien termina pronto su jornada y quiere dormir liviano. Riesgos: Puede ser difícil si sales tarde del trabajo o entrenas de noche. Efecto en la app: Es información para decidir; no cambia tu plan.
  - **Cenar a las 8–9 con carbohidrato moderado** — esfuerzo 1/3, precisión 2/3. Para: Quien trabaja hasta tarde o entrena de noche. Riesgos: Conviene no llegar con hambre extrema y cuidar el sueño. Efecto en la app: Es información para decidir; no cambia tu plan.

### ¿Arroz con menestra es «doble carbohidrato»? (`cap_arroz_menestra`)
- **Pregunta:** ¿Conviene quitar la menestra o el arroz del almuerzo porque juntos suman «doble carbohidrato»?
- **Respuesta corta (depende):** La menestra aporta fibra y proteína vegetal que completa al arroz; en vez de quitar un plato, se ajustan las proporciones.
- **Un minuto:** Las leguminosas (lenteja, fréjol, garbanzo) dan carbohidrato de digestión lenta, fibra y proteína vegetal que complementa al arroz; las guías alimentarias del Ecuador recomiendan comerlas con regularidad. Lo que se asocia con más riesgo de diabetes tipo 2 es el exceso diario de arroz blanco en porciones grandes, no el plato tradicional.
- **Cinco minutos:** Más menestra y media porción de arroz da más saciedad y fibra y menor carga glucémica conservando el plato de siempre. Solo arroz con proteína y vegetales es una opción más liviana si las leguminosas te caen pesadas. Porción completa de ambos es útil en jornadas físicamente exigentes o en días de entrenamiento fuerte. En el Constructor puedes editar cada parte por separado y ver cómo cambia tu plato. Antes que eliminar un plato de la cultura, ajustas proporciones; la decisión es tuya.
- **Ejemplo de Ecuador:** Un almuerzo ejecutivo con menestra de lenteja, medio plato de arroz, pollo y ensalada sigue siendo el plato de siempre, con más fibra.
- **Fuentes:** [MSP Ecuador · Guías alimentarias GABAS (2018)](https://www.salud.gob.ec/guias-alimentarias-gabas/) · [Hu et al., 2012 · BMJ · DOI 10.1136/bmj.e1454 · PMID 22422870](https://pubmed.ncbi.nlm.nih.gov/22422870/)
- **Opciones:**
  - **Más menestra y media porción de arroz** — esfuerzo 1/3, precisión 2/3. Para: Quien busca más saciedad y fibra con el plato tradicional. Riesgos: Ninguno relevante; si te cae pesada, baja la porción. Efecto en la app: Es información para decidir; no cambia tu plan.
  - **Solo arroz con proteína y vegetales** — esfuerzo 1/3, precisión 2/3. Para: Quien siente pesadez con las leguminosas. Riesgos: Menos fibra y proteína vegetal. Efecto en la app: Es información para decidir; no cambia tu plan.
  - **Porción completa de ambos** — esfuerzo 1/3, precisión 2/3. Para: Jornadas físicamente exigentes o días de entrenamiento fuerte. Riesgos: Más energía de la que necesitas en un día tranquilo. Efecto en la app: Es información para decidir; no cambia tu plan.

### ¿El jugo del almuerzo equivale a comer fruta? (`cap_jugo_fruta`)
- **Pregunta:** Si tomo el jugo natural del almuerzo, ¿ya reemplacé mi porción de fruta?
- **Respuesta corta (depende):** Al licuar y cernir se pierde gran parte de la fibra: el jugo cuenta como una bebida con energía, no como sustituto de la fruta.
- **Un minuto:** La OMS clasifica el azúcar de los jugos de fruta como azúcar libre y sugiere limitarlo a menos del 10 % de la energía del día. Comer la fruta entera se asocia con menor riesgo de diabetes tipo 2; tomar jugo con frecuencia, con mayor riesgo. En los comedores, además, el jugo suele llevar 20–25 g de azúcar añadida.
- **Cinco minutos:** Agua en el almuerzo y fruta entera aparte (guineo, papaya, mandarina) da más saciedad, toda la fibra y ninguna caloría líquida invisible. Jugo natural sin azúcar o con stevia conserva el sabor con menos energía, aunque sacia menos que masticar la fruta. Jugo tradicional con azúcar se disfruta de vez en cuando, contándolo como parte de la energía de la comida. Alternar con agua o pedirlo sin azúcar es un cambio pequeño y sostenible; tú decides cuándo aplicarlo.
- **Ejemplo de Ecuador:** Pedir el jugo de naranjilla sin azúcar y comer un guineo a media tarde te da más fibra y menos azúcar libre que dos vasos con azúcar.
- **Fuentes:** [OMS (2015) · Guideline: Sugars intake for adults and children](https://www.who.int/publications/i/item/9789241549028) · [Muraki et al., 2013 · BMJ · DOI 10.1136/bmj.f5001 · PMID 23990623](https://pubmed.ncbi.nlm.nih.gov/23990623/)
- **Opciones:**
  - **Agua en el almuerzo y fruta entera aparte** — esfuerzo 2/3, precisión 2/3. Para: Quien quiere saciedad y fibra completa. Riesgos: Pide planear la fruta aparte. Efecto en la app: Es información para decidir; no cambia tu plan.
  - **Jugo natural sin azúcar o con stevia** — esfuerzo 1/3, precisión 2/3. Para: Quien no quiere renunciar al sabor. Riesgos: Sacia menos que masticar la fruta. Efecto en la app: Es información para decidir; no cambia tu plan.
  - **Jugo tradicional con azúcar** — esfuerzo 1/3, precisión 2/3. Para: Ocasiones en que lo disfrutas. Riesgos: Suma azúcar libre; cuéntalo como parte energética de la comida. Efecto en la app: Es información para decidir; no cambia tu plan.

### ¿Las pesas ponen «tosca» a la mujer? ¿Si no duele no sirve? (`cap_pesas_dolor`)
- **Pregunta:** ¿Entrenar con pesas hace ganar demasiado volumen a las mujeres? Y si no hay agujetas al día siguiente, ¿no funcionó la sesión?
- **Respuesta corta (depende):** Mujeres y hombres ganan músculo en proporciones parecidas, pero un volumen extremo exige años y superávit deliberado; y el progreso se mide por técnica y constancia, no por el dolor.
- **Un minuto:** Con el mismo protocolo de fuerza, la hipertrofia relativa de mujeres y hombres es casi idéntica; como se parte de menos masa muscular y menos testosterona, llegar a un volumen extremo toma años de entrenamiento específico y comer en superávit a propósito. Y el músculo crece con tensión mecánica progresiva, no con el dolor: las agujetas no indican que la sesión haya sido mejor.
- **Cinco minutos:** Entrenar fuerza 2–3 veces por semana con progresión gradual mejora la salud ósea, la postura, la fuerza funcional y la composición corporal con bajo riesgo de lesión. Buscar agujetas en cada sesión sube la fatiga, dificulta la constancia semanal y aumenta el riesgo de molestias articulares sin mejores resultados. Evalúa tu progreso por técnica, cargas y constancia; tú marcas tu ritmo y, si aparece una molestia en una articulación, Ahú detiene la progresión de ese ejercicio.
- **Ejemplo de Ecuador:** Dos o tres sesiones de fuerza por semana, subiendo un poco la carga cuando la técnica sale limpia, cambian tu cuerpo sin que ninguna sesión tenga que dejarte adolorida.
- **Fuentes:** [Roberts, Nuckols y Krieger, 2020 · J Strength Cond Res · DOI 10.1519/JSC.0000000000003521 · PMID 32218059](https://pubmed.ncbi.nlm.nih.gov/32218059/) · [Damas et al., 2016 · J Physiol · DOI 10.1113/JP272472 · PMID 27219125](https://pubmed.ncbi.nlm.nih.gov/27219125/)
- **Opciones:**
  - **Fuerza 2–3 veces por semana con progresión gradual** — esfuerzo 2/3, precisión 3/3. Para: Casi todas las personas. Riesgos: Bajo si cuidas la técnica. Efecto en la app: Es información para decidir; no cambia tu plan.
  - **Buscar agujetas en cada sesión** — esfuerzo 3/3, precisión 1/3. Para: Nadie en particular. Riesgos: Más fatiga, menos constancia y más riesgo de molestias articulares. Efecto en la app: Es información para decidir; no cambia tu plan.

### ¿Guía con la mano o contar calorías y macros? (`cap_mano_o_contar`)
- **Pregunta:** ¿Hace falta pesar cada comida y contar calorías para ver resultados reales?
- **Respuesta corta (depende):** El mejor método es el más liviano que puedas sostener: lo que más predice el éxito es la constancia, no el decimal.
- **Un minuto:** Hasta las tablas y las etiquetas tienen márgenes de error, y en los ensayos clínicos el mejor predictor de éxito a largo plazo es la adherencia sostenida, no la precisión. La escala de la mano de Ahú, inspirada en Precision Nutrition, crece con tu contextura y quita carga mental, a cambio de menos precisión fina.
- **Cinco minutos:** Guía visual con la mano: el menor esfuerzo, ideal para comer fuera de casa o si contar te estresa; es menos precisa para metas deportivas milimétricas. Referencia aproximada por plato: te ayuda a entender el efecto de las porciones y las preparaciones sin sumar todo el día. Contar calorías o macros: la máxima precisión para ajustar proteína y energía, pero cuesta tiempo y no conviene si te lleva a la obsesión. En Ahú puedes alternar entre la guía con la mano, la referencia por plato o el conteo cuando tu perfil lo permita; empieza por lo más liviano que puedas sostener un mes sin agotarte, y cámbialo cuando quieras.
- **Ejemplo de Ecuador:** Comer un almuerzo de comedor y medirlo con la mano toma segundos; pesar el arroz y la menestra de cada día se vuelve cuesta arriba en una semana ocupada.
- **Fuentes:** [Johnston et al., 2014 · JAMA · DOI 10.1001/jama.2014.10397 · PMID 25182101](https://pubmed.ncbi.nlm.nih.gov/25182101/)
- **Opciones:**
  - **Guía visual con la mano** — esfuerzo 1/3, precisión 1/3. Para: Quien come fuera con frecuencia o se estresa contando. Riesgos: Menos precisa para metas deportivas milimétricas. Efecto en la app: Es información para decidir; no cambia tu plan.
  - **Referencia aproximada por plato** — esfuerzo 2/3, precisión 2/3. Para: Quien quiere entender el efecto de porciones y preparaciones. Riesgos: No suma el día completo. Efecto en la app: Es información para decidir; no cambia tu plan.
  - **Contar calorías o macros** — esfuerzo 3/3, precisión 3/3. Para: Quien necesita ajustar proteína y energía con precisión y no tiene antecedentes de obsesión con la comida. Riesgos: Más tiempo; no conviene si detona obsesión. Efecto en la app: Es información para decidir; no cambia tu plan.

## Cuando el coach habla primero (banco de momentos)

Los elige el motor (`selectCoachMoment`), uno al día, sin llamar al modelo, solo al abrir la app (nunca como notificación). Prioridad: regreso, lunes, complicación del día, «Un minuto». Bajo D10 solo salen los que no hablan de comida. Ninguno menciona ausencia, rachas ni «te extrañamos» (el linter lo verifica). Todas esperan a Guillermo Suco (voz del coach): al darles voz, se cambia `review` en `packages/content/src/coach-moments.ts`.

### minuto — Hoy · Una vez al día, como máximo
- `minuto_1` (habla de comida; se oculta en D10): ¿Lo vemos en un minuto? Es sobre «{title}». — _Esperando a Guillermo Suco (voz del coach)_
- `minuto_2` (habla de comida; se oculta en D10): Un minuto con tu coach: «{title}». Tú decides si lo abrimos. — _Esperando a Guillermo Suco (voz del coach)_
- `minuto_3` (habla de comida; se oculta en D10): Hoy toca un tema corto: «{title}». Por hoy, solo eso. — _Esperando a Guillermo Suco (voz del coach)_
- `minuto_4` (habla de comida; se oculta en D10): Escuchaste algo sobre «{title}». Veamos qué dice la evidencia, en un minuto. — _Esperando a Guillermo Suco (voz del coach)_

### lunes — Hoy, el lunes · Después de un fin de semana con poco registro
- `lunes_1`: El fin de semana fue fin de semana. Hoy toca {focus}, normal. — _Esperando a Guillermo Suco (voz del coach)_
- `lunes_2`: Empieza la semana: hoy toca {focus}, a tu ritmo. — _Esperando a Guillermo Suco (voz del coach)_
- `lunes_3`: Empieza la semana. Hoy toca {focus}; lo del fin de semana ya pasó. — _Esperando a Guillermo Suco (voz del coach)_
- `lunes_4`: Sigue el plan: hoy toca {focus}, tal como estaba. Por hoy, solo eso. — _Esperando a Guillermo Suco (voz del coach)_

### regreso — Progreso y Hoy · Al volver tras 3 días o más sin sesión
- `regreso_1`: Volviste, y empezaste con lo que cabía. Así se retoma. — _Esperando a Guillermo Suco (voz del coach)_
- `regreso_2`: Volviste. No empiezas de cero: retomas con lo que ya hiciste. — _Esperando a Guillermo Suco (voz del coach)_
- `regreso_3`: Volviste, y eso es lo que mueve el plan. Hoy, lo que quepa. — _Esperando a Guillermo Suco (voz del coach)_
- `regreso_4`: Volviste. Hoy, solo el entreno; lo demás puede esperar. — _Esperando a Guillermo Suco (voz del coach)_

### complicacion — Hoy · Cuando la persona toca un chip de «Se me complicó el día»
- `complicacion_1`: Salir tarde pasa. Hoy va la versión de 15 minutos, y cuenta para tu semana. — _Esperando a Guillermo Suco (voz del coach)_
- `complicacion_2`: Un día complicado sigue siendo un día del plan. Hoy elegimos lo que sí cabe. — _Esperando a Guillermo Suco (voz del coach)_
- `complicacion_3`: Se complicó. Lo que sí cabe hoy cuenta para tu semana. — _Esperando a Guillermo Suco (voz del coach)_
- `complicacion_4`: Hay días así. Hacemos lo pequeño y mañana sigue el plan normal. — _Esperando a Guillermo Suco (voz del coach)_

### revision — Revisión · Una vez por semana
- `revision_1` (habla de comida; se oculta en D10): Esta semana aprendiste {learned} y elegiste {decided}. ¿Te funcionó? — _Esperando a Guillermo Suco (voz del coach)_
- `revision_2` (habla de comida; se oculta en D10): Mirando la semana: aprendiste {learned}; decidiste {decided}. ¿Lo mantenemos o lo cambiamos? — _Esperando a Guillermo Suco (voz del coach)_
- `revision_3` (habla de comida; se oculta en D10): Aprendiste {learned}. Decidiste {decided}. Tú dices si seguimos así o probamos otra opción dos semanas. — _Esperando a Guillermo Suco (voz del coach)_

### piedra — Progreso · Tu base · Al tomar una decisión o resolver un mito
- `piedra_1`: Esta piedra es la que te dejó tu última conducta: {what}. — _Esperando a Guillermo Suco (voz del coach)_
- `piedra_2`: Sumaste una piedra: {what}. — _Esperando a Guillermo Suco (voz del coach)_
- `piedra_3`: Tu base tiene una piedra más: {what}. — _Esperando a Guillermo Suco (voz del coach)_
- `piedra_4`: Otra piedra, por esto que hiciste: {what}. — _Esperando a Guillermo Suco (voz del coach)_
