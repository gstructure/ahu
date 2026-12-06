# Revisión del conocimiento (pilar «Aprender para elegir»)

> **R-01 · revisión efectuada el 2026-12-06.** Un nutriólogo (revisor externo R-01, que prefiere no figurar con su nombre) revisó y aprobó las fichas de conocimiento, las frases de «Tu meta», la mano del plato y las cifras de «Tu plato, con tu mano» **tal cual, sin correcciones**. Su identidad consta solo en el registro privado de MOAI.


Generado por `apps/api/scripts/review-knowledge.ts` desde `packages/content/src/knowledge/`. **R-01** revisa cada ficha y, para aprobarla, cambia su `review` a `{ status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "AAAA-MM-DD" }`.

- Las fichas **sensibles** (suplementos, intestino, dietas restrictivas, metas de calorías) **no se muestran** hasta que estén aprobadas.
- Las demás se muestran con la etiqueta «en revisión».
- El coach explica **solo** lo que dice la ficha, con su veredicto y nivel de evidencia; sin ficha, lo dice y no improvisa.
- Las URL de las fuentes son de portada o páginas de referencia: conviene que R-01 confirme la cita exacta de cada afirmación.

| Ficha | Tipo | Tema | Veredicto | Evidencia | Sensible | Oculta en D10 | Estado |
|---|---|---|---|---|---|---|---|
| `dec_comida` · ¿Cómo quieres manejar la comida? | decisión | comida | — | media | no | no | pendiente |
| `dec_estilo` · ¿Qué estilo de comida te queda? | decisión | comida | — | media | **sí** | sí | pendiente |
| `dec_entrenar` · ¿Cómo quieres entrenar? | decisión | entrenamiento | — | media | no | no | pendiente |
| `dec_cardio` · ¿Qué cardio? | decisión | cardio | — | alta | no | no | pendiente |
| `dec_reforzar` · ¿Qué te gustaría reforzar? | decisión | entrenamiento | — | media | no | no | pendiente |
| `myth_arroz` · ¿El arroz engorda? | mito | comida | depende | media | no | no | pendiente |
| `myth_papa` · ¿La papa es mala? | mito | comida | mito | media | no | no | pendiente |
| `myth_fruta` · ¿La fruta engorda por la fructosa? | mito | comida | mito | media | no | no | pendiente |
| `myth_noche` · ¿Comer de noche engorda? | mito | comida | mito | media | no | no | pendiente |
| `myth_pan` · ¿El pan es el enemigo? | mito | comida | depende | media | no | no | pendiente |
| `myth_jugo` · ¿El jugo natural es igual que la fruta? | mito | comida | mito | media | no | no | pendiente |
| `myth_abdominales` · ¿Los abdominales queman la grasa de la panza? | mito | entrenamiento | mito | media | no | no | pendiente |
| `myth_sudar` · ¿Sudar es adelgazar? | mito | entrenamiento | mito | media | no | no | pendiente |
| `myth_pesas_mujer` · ¿Las pesas ponen tosca a la mujer? | mito | entrenamiento | mito | media | no | no | pendiente |
| `myth_cada_3h` · ¿Hay que comer cada 3 horas? | mito | comida | mito | media | no | no | pendiente |
| `myth_arroz_menestra` · ¿Arroz con menestra es «doble carbohidrato»? | mito | comida | depende | media | no | no | pendiente |
| `myth_carbos_dia` · ¿Los carbohidratos se comen solo de día? | mito | comida | mito | media | no | no | pendiente |
| `myth_suplementos` · ¿Sin suplementos no hay resultados? | mito | suplementos | mito | alta | **sí** | no | pendiente |
| `myth_detox` · ¿El detox «limpia» el cuerpo? | mito | comida | mito | alta | **sí** | no | pendiente |
| `myth_dolor` · «Si no duele, no sirve» | mito | entrenamiento | mito | alta | no | no | pendiente |

## Qué revisar en cada ficha

### ¿Cómo quieres manejar la comida? (`dec_comida`)
- **Pregunta:** ¿Cómo te gustaría llevar la comida: sin números, con una referencia por plato o contando?
- **Respuesta corta:** Puedes comer guiándote por tu mano, por una referencia por plato o contando. Ninguna es la correcta: la que sostengas.
- **Un minuto:** Hay cuatro formas de llevar la comida. La guía con la mano no usa números y es la más simple. La referencia por plato te muestra una cifra aproximada de cada plato. Contar calorías o macros da más precisión pero cuesta más esfuerzo y no es para todas las personas. Puedes empezar por una y cambiar cuando quieras.
- **Cinco minutos:** Contar da más información, pero también más carga mental, y no mejora los resultados si te hace abandonar. Muchas personas empiezan con la mano o con la referencia por plato y, si lo quieren, pasan a contar. El conteo se ofrece solo cuando tu perfil lo permite, con pisos de seguridad y calculado por el motor de Ahú, no por el coach. Si tuviste una mala experiencia contando antes, es una buena razón para empezar más liviano.
- **Ejemplo de Ecuador:** Con la mano: una palma de pollo, un puño de arroz y verduras. Con referencia: una cifra aproximada para el encebollado regular. Contando: sumas lo del día frente a tu referencia.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Precision Nutrition · Centro de conocimiento](https://www.precisionnutrition.com/)
- **Opciones:**
  - **Sin números (la mano)** — esfuerzo 1/3, precisión 1/3. Para: Quien quiere simplicidad o ya se estresó contando. Riesgos: Menos precisión; depende de tu ojo. Efecto en la app: El Constructor muestra la guía con tu mano y oculta las cifras.
  - **Referencia por plato** — esfuerzo 1/3, precisión 2/3. Para: Quien quiere un orden de magnitud sin llevar cuentas. Riesgos: La cifra es una referencia: la receta de tu casa puede ser distinta. Efecto en la app: El Constructor muestra «≈ kcal» por plato.
  - **Contar calorías** — esfuerzo 3/3, precisión 3/3. Para: Adultos sanos que lo piden y quieren más control. Riesgos: Puede volverse obsesivo; exige registrar todo. Efecto en la app: Hoy y el Constructor muestran tu referencia diaria calculada por el motor, con pisos de seguridad. Elegible si: {"energyEligible":true}. Oculta en D10.
  - **Contar macros** — esfuerzo 3/3, precisión 3/3. Para: Quien ya entiende calorías y quiere cuidar proteína. Riesgos: Mismo riesgo que contar calorías, con más cuentas. Efecto en la app: Hoy y el Constructor muestran referencia de calorías y de proteína, carbohidratos y grasa. Elegible si: {"energyEligible":true}. Oculta en D10.
- **Recomendación determinista:** si {"triedBefore":"calorias"} → mano (Ya probaste contar antes. Empezamos más liviano y, si lo quieres, lo retomamos después.); si no → plato (Es lo que haríamos nosotros: una referencia por plato te orienta sin llevar cuentas.)

### ¿Qué estilo de comida te queda? (`dec_estilo`)
- **Pregunta:** ¿Qué estilo de comida te queda mejor?
- **Respuesta corta:** Tu comida de siempre, ajustada, es la que más se sostiene. Otros estilos tienen sus pros y sus límites.
- **Un minuto:** El mejor estilo es el que puedes sostener con tu vida y tu familia. Tu comida de siempre, con porciones ajustadas, suele ser la que más dura. Menos carbohidrato o vegetariano son opciones válidas con buena planificación. Ayuno intermitente y keto son más restrictivos y no son para todas las personas.
- **Cinco minutos:** Los estudios comparando estilos de comida encuentran resultados similares a largo plazo cuando la adherencia es parecida. Los estilos más restrictivos (keto, ayuno) pueden dificultar la vida social y no son recomendables si has tenido una relación difícil con la comida, estás embarazada, tienes una condición médica o tomas medicinas. Ahú acompaña mejor las opciones con platos reales de aquí; no cambia sus platos por estilo.
- **Ejemplo de Ecuador:** Menos carbohidrato en un almuerzo ejecutivo puede ser pedir menos arroz y más ensalada; vegetariano, menestra con huevo y queso.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Precision Nutrition · Centro de conocimiento](https://www.precisionnutrition.com/)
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
- **Un minuto:** Con cuerpo completo trabajas todo en cada sesión: es lo mejor si empiezas o entrenas pocos días, porque repites cada movimiento más veces. Con torso y pierna dividimos el cuerpo en dos días. Con un split por grupos (hombros y piernas / pecho, espalda y brazos) tienes más volumen por grupo, pero necesitas más días y más base.
- **Cinco minutos:** Con volumen semanal equivalente, las divisiones tienen resultados parecidos; lo que cambia es lo que se acomoda a tus días y a tu nivel. Dos días a la semana rinden mejor con cuerpo completo. A partir de tres días y con una base, torso y pierna o un split permiten más series por grupo sin alargar tanto las sesiones.
- **Ejemplo de Ecuador:** Con 2 días en casa, cuerpo completo; con 4 días en el gimnasio, un día de hombros y piernas y otro de pecho, espalda y brazos.
- **Fuentes:** [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines) · [OMS · Actividad física](https://www.who.int/news-room/fact-sheets/detail/physical-activity)
- **Opciones:**
  - **Cuerpo completo** — esfuerzo 1/3, precisión 2/3. Para: Quien empieza, vuelve o entrena 2 días. Riesgos: Sesiones más largas por el número de movimientos. Efecto en la app: Tus sesiones A y B trabajan todo el cuerpo.
  - **Torso y pierna** — esfuerzo 2/3, precisión 2/3. Para: Quien entrena 3 o 4 días y ya tiene base. Riesgos: Pide al menos 3 días para que cada grupo se repita. Efecto en la app: La sesión A es de piernas y la B de torso. Elegible si: {"minDays":3,"stages":["A1","I1"]}.
  - **Por grupos (hombros y piernas / pecho, espalda y brazos)** — esfuerzo 3/3, precisión 3/3. Para: Quien entrena 3 o 4 días y lleva tiempo entrenando. Riesgos: Exige más días, más recuperación y buena técnica. Efecto en la app: La sesión A es de hombros y piernas y la B de pecho, espalda y brazos. Elegible si: {"minDays":3,"stages":["A1","I1"]}.
- **Recomendación determinista:** si {"stages":["I1"],"minDays":3} → split (Entrenas hace tiempo y tienes 3 o más días: el split te da más volumen por grupo.); si {"stages":["A1"],"minDays":3} → upper_lower (Ya tienes base y 3 o más días: torso y pierna suma volumen sin complicarte.); si no → full_body (Con 2 días o aprendiendo, el cuerpo completo repite cada movimiento más veces y se aprende mejor.)

### ¿Qué cardio? (`dec_cardio`)
- **Pregunta:** ¿Qué tipo de cardio te gustaría hacer?
- **Respuesta corta:** Caminar sirve y se sostiene. Los intervalos rinden más por minuto, pero piden base y que tu salud lo permita.
- **Un minuto:** Caminar a paso firme es el cardio más fácil de sostener y no cansa la recuperación de tus piernas. La bici o la elíptica cuidan las articulaciones. Los intervalos (ráfagas cortas y exigentes) rinden más por minuto, pero piden base y buena salud. También puedes no hacer cardio por ahora: la fuerza ya cuenta.
- **Cinco minutos:** La OMS recomienda entre 150 y 300 minutos de actividad aeróbica moderada a la semana para adultos, además de fuerza dos días o más. Caminar cuenta. Los intervalos de alta intensidad son eficientes en tiempo, pero no son para quien empieza ni para quien tenga síntomas con el esfuerzo; por eso solo se ofrecen cuando tu cribado de salud no marcó señales y llevas base.
- **Ejemplo de Ecuador:** Caminar 15 minutos por el malecón o el parque después de la sesión; bici los fines de semana.
- **Fuentes:** [OMS · Actividad física](https://www.who.int/news-room/fact-sheets/detail/physical-activity) · [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines)
- **Opciones:**
  - **Caminar** — esfuerzo 1/3, precisión 2/3. Para: Casi todas las personas. Riesgos: Muy bajos. Efecto en la app: Tu plan sugiere una caminata ligera al final de las sesiones largas.
  - **Bici o elíptica** — esfuerzo 2/3, precisión 2/3. Para: Quien quiere cuidar rodillas y tobillos. Riesgos: Necesitas el equipo o la bici. Efecto en la app: Tu plan sugiere bici o elíptica al final de las sesiones largas.
  - **Intervalos** — esfuerzo 3/3, precisión 3/3. Para: Quien tiene base, salud sin señales y quiere ahorrar tiempo. Riesgos: Exigentes; no son para quien tiene síntomas con el esfuerzo. Efecto en la app: Tu plan sugiere intervalos cortos al final de las sesiones largas. Elegible si: {"stages":["A1","I1"],"cleared":true}.
  - **Ninguno por ahora** — esfuerzo 1/3, precisión 1/3. Para: Quien prefiere enfocarse en la fuerza. Riesgos: Menos gasto semanal; la fuerza sigue contando. Efecto en la app: Tu plan deja de sugerir cardio.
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
- **Un minuto:** Ningún alimento engorda por sí solo; lo que pesa es el total de lo que comes en la semana. Una taza de arroz aporta energía y rinde en un almuerzo de aquí. Si lo acompañas con proteína y verduras te sacia más. Lo que cambia el resultado es la cantidad que sirves, no que el arroz esté o no en el plato.
- **Cinco minutos:** El arroz blanco cocido aporta carbohidrato de absorción rápida y poca fibra; por eso sirve de combustible para entrenar y rinde bien con una proteína (pollo, menestra, huevo) y vegetales. Las guías alimentarias recomiendan basar la comida en alimentos de origen vegetal, y los cereales son parte de eso. El riesgo no es el arroz: es servirlo en cantidades grandes todos los días sin notar cuánto, o comerlo sin nada más. En Ahú puedes ajustar la porción con un toque («Sin arroz», «Yapa de arroz») y ver cómo cambia el plato.
- **Ejemplo de Ecuador:** Un almuerzo ejecutivo con 1 taza de arroz, pollo y menestra es muy distinto de uno con 3 tazas y poco más: el arroz es el mismo, la porción no.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [FAO · Guías alimentarias de Ecuador (GABAS)](https://www.fao.org/nutrition/education/food-based-dietary-guidelines/regions/countries/ecuador/en/)

### ¿La papa es mala? (`myth_papa`)
- **Pregunta:** ¿Te dijeron que la papa es de lo peor para bajar de peso?
- **Respuesta corta (mito):** La papa cocida o al horno sacia y aporta potasio; lo que sube el total es freírla en abundancia.
- **Un minuto:** La papa no es una comida «mala». Cocida, al horno o en sopa es de las que más sacia. Lo que cambia el balance es la fritura y las porciones grandes. Una porción razonable de papa dentro de un plato con proteína y verduras sigue siendo una buena elección.
- **Cinco minutos:** Estudios de saciedad ubican a la papa cocida entre los alimentos que más llenan por caloría. Aporta potasio, vitamina C y fibra (con cáscara). Las papas fritas y los snacks de papa suman mucha grasa y energía en poco volumen. Para elegir: prefiere cocida, en sopa o en locro, y si comes frita, mira el tamaño de la porción. No hace falta eliminarla.
- **Ejemplo de Ecuador:** Un locro de papa o un llapingacho con una porción normal no «arruinan» nada; una funda grande de papas fritas sí cambia el total del día.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Precision Nutrition · Centro de conocimiento](https://www.precisionnutrition.com/)

### ¿La fruta engorda por la fructosa? (`myth_fruta`)
- **Pregunta:** ¿Has oído que la fruta engorda por su azúcar?
- **Respuesta corta (mito):** La fruta entera trae fibra y agua; en cantidades normales no es lo que sube la grasa.
- **Un minuto:** La fruta entera tiene fibra, agua y vitaminas, y sacia. La fructosa que contiene viene «empaquetada» en esa fibra, distinto de un refresco o un jugo con azúcar añadida. Comer fruta con normalidad no es la razón por la que alguien sube de peso.
- **Cinco minutos:** Las guías de salud recomiendan comer fruta a diario. El problema de azúcar viene sobre todo de bebidas azucaradas y productos con azúcar añadida, no de la fruta entera. Una porción de fruta (una guineo, una naranja, una taza de papaya) es un buen aperitivo. Si tienes una condición de salud que afecte tu azúcar en sangre, consulta con un profesional sobre cuánta fruta te conviene.
- **Ejemplo de Ecuador:** Un guineo o una porción de papaya a media tarde te llena más que un jugo en caja, aunque ambos «sean fruta».
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [FAO · Guías alimentarias de Ecuador (GABAS)](https://www.fao.org/nutrition/education/food-based-dietary-guidelines/regions/countries/ecuador/en/)

### ¿Comer de noche engorda? (`myth_noche`)
- **Pregunta:** ¿Te han dicho que cenar tarde engorda?
- **Respuesta corta (mito):** La hora no engorda: cuenta el total del día. Cenar tarde solo importa si te lleva a comer de más.
- **Un minuto:** Tu cuerpo no «guarda» distinto por la hora. Lo que cuenta es cuánto comes en el día y la semana. Cenar tarde pesa solo si eso te lleva a picar de más o a dormir mal. Si cenas tarde porque sales del trabajo, cena con calma y con un plato normal.
- **Cinco minutos:** Los estudios sobre horario de comidas muestran diferencias pequeñas y poco consistentes; el total de energía y la calidad de lo que comes explican la mayor parte. Lo práctico: elige un horario que puedas sostener y no te obligues a ayunar por la noche ni a «compensar». Si cenar tarde te dificulta dormir, puedes adelantar un poco o hacer una cena más liviana por comodidad, no por miedo.
- **Ejemplo de Ecuador:** Un seco de pollo a las 9 de la noche después del gimnasio sigue siendo un plato de comida normal.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Precision Nutrition · Centro de conocimiento](https://www.precisionnutrition.com/)

### ¿El pan es el enemigo? (`myth_pan`)
- **Pregunta:** ¿Escuchaste que hay que dejar el pan para bajar de peso?
- **Respuesta corta (depende):** El pan no es el problema: depende de cuánto y con qué lo comes. El pan integral y el normal caben en el plan.
- **Un minuto:** Ningún pan te impide bajar de grasa. Lo que cambia es cuántos panes comes y con qué: un pan con queso y huevo sacia; cuatro panes con mantequilla sumarán más. El pan integral aporta algo más de fibra, pero el pan de agua también cabe.
- **Cinco minutos:** Los carbohidratos son una fuente de energía y no hay evidencia de que un solo alimento como el pan determine la pérdida de grasa. Para saciarte, junta el pan con proteína (huevo, queso fresco, atún) y fruta. Si el pan te «llama» a comer más de la cuenta, prueba servirte la cantidad antes de empezar en vez de comer del canasto.
- **Ejemplo de Ecuador:** Un desayuno con un pan de agua, huevo y café con leche es un desayuno completo, no un error.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [FAO · Guías alimentarias de Ecuador (GABAS)](https://www.fao.org/nutrition/education/food-based-dietary-guidelines/regions/countries/ecuador/en/)

### ¿El jugo natural es igual que la fruta? (`myth_jugo`)
- **Pregunta:** ¿Crees que un vaso de jugo natural equivale a comer la fruta?
- **Respuesta corta (mito):** Un jugo trae el azúcar de varias frutas sin la fibra: se toma rápido y sacia menos que la fruta entera.
- **Un minuto:** Un vaso de jugo puede llevar tres o cuatro frutas y casi nada de fibra, así que lo tomas en un minuto y no te sacia. La fruta entera te hace masticar y llena más. Y si el jugo lleva azúcar añadida, suma bastante más.
- **Cinco minutos:** La OMS recomienda limitar los azúcares libres, que incluyen los de jugos de fruta. Un jugo sin azúcar sigue siendo mejor que un refresco, pero no reemplaza a la fruta. En el almuerzo ejecutivo, el jugo con azúcar suma a la comida igual que el plato; puedes pedirlo con menos azúcar o cambiarlo por agua.
- **Ejemplo de Ecuador:** El jugo de naranjilla con dos cucharadas de azúcar del almuerzo ejecutivo suma más de lo que parece; una naranja entera te llena más.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)

### ¿Los abdominales queman la grasa de la panza? (`myth_abdominales`)
- **Pregunta:** ¿Crees que hacer abdominales quema la grasa de esa zona?
- **Respuesta corta (mito):** No se puede quemar grasa de una sola zona: baja en todo el cuerpo según tu balance y tu constancia.
- **Un minuto:** El cuerpo no elige de dónde sacar la grasa: la va usando de todo el cuerpo y de las zonas en el orden que le toca a cada persona. Los abdominales fortalecen el músculo, pero no «derriten» la grasa de encima. Para ver el abdomen, lo que más ayuda es la constancia con fuerza, el movimiento diario y la comida.
- **Cinco minutos:** Los estudios de «reducción localizada» no encuentran que entrenar una zona reduzca la grasa solo de esa zona. El ejercicio de fuerza total mantiene músculo mientras bajas grasa, y el core se trabaja mejor con ejercicios completos (sentadillas, remos, planchas). Un core fuerte ayuda a entrenar con seguridad aunque la panza no cambie primero.
- **Ejemplo de Ecuador:** Cien abdominales al día no cambian la panza por sí solos; tres sesiones de fuerza a la semana y caminar sí cambian tu cuerpo entero.
- **Fuentes:** [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines) · [OMS · Actividad física](https://www.who.int/news-room/fact-sheets/detail/physical-activity)

### ¿Sudar es adelgazar? (`myth_sudar`)
- **Pregunta:** ¿Piensas que si sudas mucho estás bajando grasa?
- **Respuesta corta (mito):** Sudar es regular la temperatura, no quemar grasa. La báscula baja por agua y vuelve cuando bebes.
- **Un minuto:** El sudor es agua y sales: tu cuerpo se enfría. Si te pesas después de sudar mucho vas a ver menos peso, pero es agua y vuelve cuando bebes. La grasa se usa con el tiempo, con la suma de entrenamiento y comida, no con la cantidad de sudor de un día.
- **Cinco minutos:** Entrenar con ropa de plástico o en sauna solo pierde líquidos y puede ser peligroso. Un día de calor suda más que uno fresco con el mismo trabajo. Mide tu avance con la fuerza, las medidas y cómo te sientes, no con el sudor del día.
- **Ejemplo de Ecuador:** En Guayaquil sudas más que en Quito con la misma sesión; eso no significa que quemes más grasa.
- **Fuentes:** [OMS · Actividad física](https://www.who.int/news-room/fact-sheets/detail/physical-activity) · [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines)

### ¿Las pesas ponen tosca a la mujer? (`myth_pesas_mujer`)
- **Pregunta:** ¿Has oído que las pesas «ponen tosca» a una mujer?
- **Respuesta corta (mito):** Las mujeres no se ponen toscas con pesas: ganan fuerza y firmeza; el volumen grande exige años y mucha comida.
- **Un minuto:** Ganar mucho músculo toma años, entrenamiento muy específico y comer más de lo que se gasta. Con 2 o 3 sesiones por semana, las mujeres ganan fuerza, firmeza y mejor postura, y protegen los huesos. Las pesas son una herramienta para tu salud, no para cambiar tu figura de golpe.
- **Cinco minutos:** Las guías de actividad física recomiendan el entrenamiento de fuerza para todos los adultos. Las mujeres tienen mucho menos testosterona que los hombres, lo que limita el ritmo de ganancia muscular. Los programas de fuerza se asocian con mejor salud ósea y metabólica. En Ahú el plan no cambia por sexo: se ajusta por nivel, tiempo y equipo.
- **Ejemplo de Ecuador:** Una sesión de goblet, remo y press con mancuernas de 8 kg no te pone «grande»: te da fuerza para cargar las compras y subir gradas.
- **Fuentes:** [OMS · Actividad física](https://www.who.int/news-room/fact-sheets/detail/physical-activity) · [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines)

### ¿Hay que comer cada 3 horas? (`myth_cada_3h`)
- **Pregunta:** ¿Te dijeron que debes comer cada 3 horas para «acelerar el metabolismo»?
- **Respuesta corta (mito):** Comer más veces no acelera el metabolismo. Come con la frecuencia que puedas sostener y te dé saciedad.
- **Un minuto:** El metabolismo no se acelera por comer cada tres horas; lo que cuenta es el total. Algunas personas se sienten mejor con tres comidas, otras con cinco. Elige el horario que se acomode a tu trabajo y que te ayude a no llegar con hambre excesiva a la comida.
- **Cinco minutos:** Comparando frecuencias de comida con el mismo total de energía, no se observan diferencias relevantes en el gasto ni en la pérdida de grasa. La mejor frecuencia es la que sostienes. Si picar te lleva a comer de más, es mejor tres comidas y un snack planeado; si con tres comidas te atracas, quizá convenga una más.
- **Ejemplo de Ecuador:** Desayuno, almuerzo y cena con una fruta a media tarde funciona para muchas personas que trabajan en oficina.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Precision Nutrition · Centro de conocimiento](https://www.precisionnutrition.com/)

### ¿Arroz con menestra es «doble carbohidrato»? (`myth_arroz_menestra`)
- **Pregunta:** ¿Has escuchado que arroz con menestra «es doble carbohidrato»?
- **Respuesta corta (depende):** La menestra aporta proteína vegetal y fibra; es una combinación típica que cabe si cuidas las porciones.
- **Un minuto:** La menestra (lenteja, fréjol) trae carbohidrato, sí, pero también proteína vegetal y fibra, que sacian. Junto con arroz y una proteína animal es una comida completa y tradicional. Lo que decide es la porción de cada uno: más menestra y un poco menos de arroz es una buena forma de ajustar.
- **Cinco minutos:** Las leguminosas son recomendadas por las guías alimentarias por su fibra, proteínas y micronutrientes. Combinadas con cereales forman un perfil nutricional más completo. Si buscas más saciedad, prueba una menestra más generosa y arroz moderado, con pollo o carne asada. En Ahú puedes ajustar arroz y menestra por separado en el almuerzo ejecutivo.
- **Ejemplo de Ecuador:** Pollo, 1 taza de arroz y un cucharón de menestra es un almuerzo clásico y balanceado.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [FAO · Guías alimentarias de Ecuador (GABAS)](https://www.fao.org/nutrition/education/food-based-dietary-guidelines/regions/countries/ecuador/en/)

### ¿Los carbohidratos se comen solo de día? (`myth_carbos_dia`)
- **Pregunta:** ¿Te han dicho que los carbohidratos solo se comen en el día?
- **Respuesta corta (mito):** No hay una hora vetada para los carbohidratos: importan la cantidad total y cómo te sientes.
- **Un minuto:** Tu cuerpo usa y guarda energía todo el día; no hay un interruptor que se apague a las 6 de la tarde. Lo que importa es el total del día. Comer arroz o pan en la cena es válido; algunas personas duermen mejor con una cena con algo de carbohidrato.
- **Cinco minutos:** No hay evidencia sólida de que mover los carbohidratos al desayuno o quitarlos de la noche cambie por sí solo la pérdida de grasa. Si entrenas por la tarde, un carbohidrato antes o después ayuda a rendir y recuperarte. Ordena tu plato según tu hambre, tu horario y tu entrenamiento.
- **Ejemplo de Ecuador:** Un plato de arroz con pollo en la cena después de entrenar es una comida completa.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Precision Nutrition · Centro de conocimiento](https://www.precisionnutrition.com/)

### ¿Sin suplementos no hay resultados? (`myth_suplementos`)
- **Pregunta:** ¿Piensas que sin suplementos no se logran resultados?
- **Respuesta corta (mito):** Los resultados vienen de entrenar, comer y dormir con constancia. Los suplementos, como mucho, añaden un detalle pequeño.
- **Un minuto:** Lo que mueve tu cuerpo es el entrenamiento, la comida y el descanso mantenidos en el tiempo. Los suplementos no reemplazan eso; la mayoría no aporta nada que una comida normal no dé, y algunos tienen riesgos. Si te interesa uno, habla antes con un profesional de salud.
- **Cinco minutos:** Las posturas de las sociedades científicas indican que pocos suplementos tienen respaldo (por ejemplo, creatina y cafeína en ciertos contextos), con efectos modestos y sobre una base de buena alimentación y entrenamiento. Muchos productos no están bien regulados. Ahú no recomienda dosis ni productos concretos; si dudas, un nutricionista puede orientarte según tu caso.
- **Ejemplo de Ecuador:** Una comida con proteína, como pollo o huevos, hace lo mismo que un batido de proteína en polvo, a menor costo.
- **Fuentes:** [ISSN · Posturas sobre suplementos](https://www.sportsnutritionsociety.org/) · [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)

### ¿El detox «limpia» el cuerpo? (`myth_detox`)
- **Pregunta:** ¿Has probado o escuchado de jugos o tés detox para «desintoxicar»?
- **Respuesta corta (mito):** Tu hígado y tus riñones ya filtran lo que hace falta. Los productos detox no hacen más que eso y pueden ser riesgosos.
- **Un minuto:** Tu cuerpo ya tiene su propio sistema para eliminar desechos: el hígado, los riñones y el intestino. Un jugo o té detox no mejora eso, y los ayunos «de limpieza» pueden dejarte sin energía y sin nutrientes. Si quieres sentirte mejor, come con regularidad, bebe agua y duerme.
- **Cinco minutos:** Las revisiones científicas no encuentran respaldo para las dietas detox; la pérdida de peso inicial suele ser agua y masa muscular, y se recupera. Algunos productos contienen laxantes o diuréticos que pueden causar daño. Si estás pensando en hacer una de estas dietas por culpa o para compensar una comida, conversa con alguien de confianza o con un profesional.
- **Ejemplo de Ecuador:** Un té «quema grasa» de la tienda no reemplaza un almuerzo normal; puede darte mareo y rebote de hambre.
- **Fuentes:** [OMS · Alimentación sana](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) · [Precision Nutrition · Centro de conocimiento](https://www.precisionnutrition.com/)

### «Si no duele, no sirve» (`myth_dolor`)
- **Pregunta:** ¿Piensas que si el ejercicio no duele, no está funcionando?
- **Respuesta corta (mito):** El esfuerzo no es dolor. Cansancio muscular, sí; dolor agudo o molestia que no cede, es señal para parar.
- **Un minuto:** Sentir que trabajaste es normal; sentir dolor agudo en una articulación no. El progreso viene de repetir sesiones con buen control, no de aguantar dolor. Si algo te duele al moverte, detén el ejercicio y avisa; no lo «pases» a la fuerza.
- **Cinco minutos:** La guía de ejercicio distingue entre fatiga muscular (que cede en uno o dos días) y dolor articular o punzante (que es una señal de alarma). Entrenar con margen, buena técnica y progresión gradual reduce el riesgo de lesión sin perder resultados. En Ahú, si reportas dolor, paramos la progresión de ese ejercicio hasta que me digas que ya pasó.
- **Ejemplo de Ecuador:** Agujetas en las piernas al día siguiente de la primera sentadilla son normales; un dolor fuerte en la rodilla, no.
- **Fuentes:** [ACSM · Guías de actividad física](https://www.acsm.org/education-resources/trending-topics-resources/physical-activity-guidelines) · [OMS · Actividad física](https://www.who.int/news-room/fact-sheets/detail/physical-activity)

## Cuando el coach habla primero (banco de momentos)

Los elige el motor (`selectCoachMoment`), uno al día, sin llamar al modelo, solo al abrir la app (nunca como notificación). Prioridad: regreso, lunes, complicación del día, «Un minuto». Bajo D10 solo salen los que no hablan de comida. Ninguno menciona ausencia, rachas ni «te extrañamos» (el linter lo verifica). Todas están `pending`: R-01 las aprueba cambiando `review` en `packages/content/src/coach-moments.ts`.

### minuto — Hoy · Una vez al día, como máximo
- `minuto_1` (habla de comida; se oculta en D10): ¿Lo vemos en un minuto? Es sobre «{title}». — _pending_
- `minuto_2` (habla de comida; se oculta en D10): Un minuto con tu coach: «{title}». Tú decides si lo abrimos. — _pending_
- `minuto_3` (habla de comida; se oculta en D10): Hoy toca un tema corto: «{title}». Por hoy, solo eso. — _pending_
- `minuto_4` (habla de comida; se oculta en D10): Escuchaste algo sobre «{title}». Veamos qué dice la evidencia, en un minuto. — _pending_

### lunes — Hoy, el lunes · Después de un fin de semana con poco registro
- `lunes_1`: El fin de semana fue fin de semana. Hoy toca la sesión {letter}, normal. — _pending_
- `lunes_2`: Lunes sin castigo: hoy toca tu sesión {letter}, tal como estaba. Por hoy, solo eso. — _pending_
- `lunes_3`: Empieza la semana. Hoy toca tu sesión {letter}; lo del fin de semana ya pasó. — _pending_
- `lunes_4`: No se cobra el fin de semana. Hoy: sesión {letter}, y listo. — _pending_

### regreso — Progreso y Hoy · Al volver tras 3 días o más sin sesión
- `regreso_1`: Volviste. Es tu regreso número {n}: lo que importa es volver. — _pending_
- `regreso_2`: Regreso número {n}. No empiezas de cero: retomas con lo que ya hiciste. — _pending_
- `regreso_3`: Volviste, y eso es lo que cuenta. Van {n} regresos. — _pending_
- `regreso_4`: Otro regreso, el {n}. Hoy, solo la sesión; lo demás puede esperar. — _pending_

### complicacion — Hoy · Cuando la persona toca un chip de «Se me complicó el día»
- `complicacion_1`: Salir tarde pasa. Hoy va la versión de 15 minutos y cuenta como día cumplido. — _pending_
- `complicacion_2`: Un día complicado no es un día perdido. Hoy elegimos lo que sí cabe. — _pending_
- `complicacion_3`: Se complicó, y está bien. Lo que sí cabe hoy cuenta. — _pending_
- `complicacion_4`: Hay días así. Hacemos lo pequeño y mañana sigue el plan normal. — _pending_

### revision — Revisión · Una vez por semana
- `revision_1` (habla de comida; se oculta en D10): Esta semana aprendiste {learned} y elegiste {decided}. ¿Te funcionó? — _pending_
- `revision_2` (habla de comida; se oculta en D10): Mirando la semana: aprendiste {learned}; decidiste {decided}. ¿Lo mantenemos o lo cambiamos? — _pending_
- `revision_3` (habla de comida; se oculta en D10): Aprendiste {learned}. Decidiste {decided}. Tú dices si seguimos así o probamos otra opción dos semanas. — _pending_

### piedra — Progreso · Tu base · Al tomar una decisión o resolver un mito
- `piedra_1`: Una piedra más en tu base. Van {n} de {total}. — _pending_
- `piedra_2`: Sumaste una piedra. {n} de {total}. — _pending_
- `piedra_3`: Tu base crece: {n} de {total} piedras. — _pending_
- `piedra_4`: Otra piedra, la {n} de {total}. Sin prisa. — _pending_

## Pendientes del bloque 5 (v5): Comer

Todo esto está en la pantalla pero **aprobado por R-01 el 2026-12-06**; nada de aquí se ha dado por revisado:

- **Medidas con la mano** (palma = proteína, puño = carbohidrato, pulgar = grasa, vegetales sin medida; la menestra cuenta como carbohidrato con proteína, una vez). Las cantidades de cada parte en «Armar por partes» (Poco = la mitad · Normal · Más = el doble) también.
- **Textos de las pestañas Macros y Calorías** del paso «Aprende tu plato» y el mensaje «el conteo diario llega cuando el equipo de nutrición termine su revisión».
- **Partes sin cifras:** la lista de partes que la gente pide y no existe (panel `/admin`) alimenta nuevos componentes; cada uno entra como `pending` con fuente.

## R-01 · Qué aporta «el resto del plato» en la guía de Mano (aprobado por R-01, 2026-12-06)
`packages/content/src/nutrition/hands.ts` asigna a cada plato del catálogo la familia de la mano (palma / puño / pulgar) de lo que lleva su ficha de referencia además de los componentes separados (p. ej. arroz con pollo → palma: pollo; guatita → palma: mondongo, puño: papa y arroz, pulgar: salsa de maní). Es una referencia visual sin cifras; pide revisión del equipo de nutrición junto con las medidas de la mano.

## v6 · Manos de los platos nuevos y qué mide cada parte (aprobado por R-01, 2026-12-06)
`CORE_HANDS` de los 7 platos de Ecuador (bolón de chicharrón y mixto, caldo de salchicha, pastel de carne, empanadas de verde y de viento, tortilla de verde) y las tres líneas de `HAND_DOES` («La palma mide la proteína…», «El puño mide el carbohidrato…», «El pulgar mide la grasa…»).

## R-01 · v7.2 · Cantidades de la mano al registrar un plato (aprobado por R-01, 2026-12-06)
`CORE_HAND_N` (palmas/puños/pulgares de la ficha base por tamaño P/M/G/XG) y `HAND_UNITS` (cuánto suma cada yapa o componente) en `packages/content/src/nutrition/hands.ts`. Son referencias para mirar el plato, no metas. Requieren revisión de nutrición antes de salir de la vista previa.
