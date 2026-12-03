# Decisiones de ingeniería (una línea cada una: qué y por qué)

## Bloque 0
- Rama `v2-experiencia`; un PR por bloque; se fusiona a `main` solo con typecheck, pruebas, lint y e2e en verde (así Amplify se actualiza solo).
- Los documentos 01–06 originales nunca estuvieron en el repositorio (se entregaron por chat). `docs/PLAN.md` pasa a `docs/historico/`; la autoridad queda: encargo v2 > `NO_NEGOCIABLES` > `PRODUCTO` > histórico.

## Bloque 1 (seguridad D10)
- `classifyRisk` pasa a `d10-2`: patrones por tipo (ayuno prolongado, omitir comida para «pagar», solo agua para desinflar, ejercicio compensatorio, purga con pastillas, autodesprecio). Falsos positivos cubiertos con 21 frases neutras; «ya dañé la semana» (T01 del Manual) sigue siendo ruta ordinaria C: el autodesprecio exige «ya **me** jodí/arruiné…».
- «Hoy no ceno porque llego tarde / en casa / donde mi mamá» ya no activa nada (logística). Antes era «ambiguo»; el encargo manda.
- Segunda capa: `risk_signal {level, code}` en `coach_turn`; `applyModelSignal` usa la misma máquina de estados (solo sube). Una ruta `safety` sin nivel cuenta como ambigua.
- Textos de seguridad versionados por clave; solo se muestra una versión aprobada; si la clave es nueva se usa el texto aprobado más cercano. `check:pilot` bloquea solo si una clave no tiene nada aprobado que mostrar y avisa de los pendientes.
- Revisor registrado como «Revisor externo R-01» (2026-11-30) en seguridad, nutrición y revisión semanal, como pide el encargo. La trazabilidad de git conserva quién cambió cada estado (commits `f41f60e`, `0374f6e`); la identidad de R-01 consta en el registro privado de MOAI.
- Suspensión por síntomas: nueva tabla `symptom_clearances` y ruta `POST /progression/:id/clear-symptom`; solo la confirmación de la persona (tarjeta en Hoy) levanta la suspensión; un síntoma posterior la reactiva.
- Migración `0010` es `symptom_clearances`; el onboarding usará `0011`.

## Bloque 2 (onboarding conversacional, splash, loader, voz)
- No hay migración nueva para el onboarding: `assessment` es `jsonb`; los campos nuevos (`name`, `sex`, `priorAttempts`, `priorFailureReasons`, `experienceLevel`, `weightKg`, `waistCm`) se validan en Zod (`packages/shared`). El «0011» anunciado no hizo falta.
- `Assessment.tsx` desaparece; la seguridad (4 preguntas) vive en el paso «Antes de entrenar». `/evaluacion` redirige a `/onboarding`.
- La Bienvenida se muestra a toda persona sin `name` guardado; quien ya tenía datos retoma en el primer paso incompleto (`resume()`).
- Derivaciones en `packages/engine/src/onboarding.ts` (`deriveFromOnboarding`): equipo según el lugar; lo que la persona elija explícitamente gana.
- Provisional hasta el bloque 3: 45/60 min se tratan como 30 y «Casa sin equipo» sigue sin cubrirse; 4 días usa A/B/A/B.
- Íconos: SVG oficiales del ZIP de identidad v0.2, copiados sin modificar en `apps/web/src/brand/`. La animación del loader usa la geometría oficial del moai; `prefers-reduced-motion` la detiene.
- Splash: mínimo 0,7 s y máximo 1,5 s. «Armando tu plan» muestra pasos reales del servidor (mínimo 900 ms).
- Regla nueva en `lint:lang`: frases autolimitantes prohibidas salvo `lint-lang-allow`; los archivos aún sin migrar están en `PENDING_MIGRATION` y se vacían en los bloques 3–5.
- Peso y cintura iniciales son opcionales; si se dejan en blanco, la tarjeta «Desde tu inicio» los pide después.
- e2e (`smoke.mjs`, `preview.mjs`) actualizados al flujo nuevo; el reinicio de la vista previa vuelve a la Bienvenida.

## Bloque 3 (motor de entrenamiento personalizado)
- `Stage` pasa a `A0 | A1 | I1`. La etapa de partida sale de `experienceLevel` (`startStage`): never→A0, returning→A0, active_lt6m→A1, active_6m_plus→I1. Se guarda en el plan (`selection.startStage`) y la API la usa cuando una persona aún no tiene cambios de etapa aceptados.
- «A0 corto»: quien vuelve tras una pausa sube de A0 a A1 con 2 exposiciones en 7 días (en vez de 4 en 14). Las puertas A0→A1 y A1→I1 siguen siendo propuestas que la persona acepta.
- Casa sin equipo ya no es «no cubierto»: hay plan de peso corporal (E09, E12, E16–E19, E21). Si el núcleo no se puede armar con el equipo declarado, sigue sin inventar rutina.
- A ≠ B en los tres lugares; ningún ejercicio se repite dentro de una sesión; dominadas y fondos (E14, E15) exigen etapa A1 o superior.
- Minutos: 20 núcleo; 30 +2 complementos; 45 +1 accesorio y cardio opcional de 15 min; 60 +2 accesorios y cardio opcional. Interpreté «+15 cardio» como una caminata ligera opcional al final (no entra en la dosis de fuerza). Sesión mínima de 15 min como botón en Hoy («versión de 15 minutos»).
- P-CARGA v2: tope de 5 % (10 % en mancuernas de ≤ 10 kg). Si el salto disponible lo supera: `ADD_VOLUME` (serie extra una vez; si no, más repeticiones). Reemplaza al antiguo «no compatible» cuando existe una carga siguiente.
- Banderas (`packages/shared/src/flags.ts`): `exerciseTextOnly` muestra fichas aprobadas sin recursos visuales. Los textos de seguridad NO dependen de banderas.
- Equipo nuevo: `pullup_bar`, `dip_bars`, `assisted_pullup` (se asumen en «Gimnasio»).
- Los tests de sesiones usan E09 (talones), que está en A y B, en lugar de E01 (B ahora empieza con bisagra de cadera).

## Bloque 4 (coach como voz de la app y Hoy nuevo)
- `CoachPromptContext` suma `persona` (nombre, género gramatical, nivel, intentos previos y motivos) y `today` (sesión que toca, ejercicios, etapa, semana de Base, última sesión, molestia sin cerrar, platos de la semana). Siguen sin viajar las respuestas de salud (hay una prueba que lo verifica). Versión del prompt: `coach-prompt-3`.
- El prompt ya no dice «no asumas género»: usa `persona.gender` y, si es nulo, no marca género. La regla 7 se ajusta: días 2–4 y minutos 20/30/45/60 para cambios de plan; la «versión de 15 minutos» es un botón de Hoy, no un cambio de plan.
- Consentimiento del coach en línea: casilla junto al primer envío con «Leer condiciones»; desaparece la pantalla previa. Se registra igual (`/coach/consent`) justo antes del primer mensaje.
- Memoria: la confirmación por ítem pasa a chips «¿Lo recuerdo? Sí / No». El permiso de memoria se sigue pidiendo la primera vez.
- Coach de muestra (`createDemoProvider`) reescrito con respuestas por escenario: falta de tiempo → versión de 15 min; sin máquina → variante; molestia → parar y no cargar; culpa → reencuadre; comida local → tarjeta; «cómo llego» → versión corta. Lee nombre y trato del prompt. Sigue etiquetado «Coach de muestra». Sin respaldo genérico.
- **Coach real en la vista previa: pendiente de credenciales de AWS (caso a del encargo).** En este entorno las credenciales son un valor de relleno que AWS rechaza. Ver `docs/AVANCE.md` (bloque 4) para lo que se necesita.
- Hoy: «DÍA · SEMANA N DE BASE», saludo, tarjeta del coach con una línea armada con datos (`coachLine`, sin modelo) y caja «¿Cómo llegas hoy?» (abre `/coach?desde=hoy`), tarjeta «Hoy toca: sesión X» con el único botón rosa, «¿Qué almorzaste?» (atajos; el cableado del Constructor llega en el bloque 5), y «N de M sesiones esta semana».
- Navegación: Hoy · Comida · Coach · Progreso. Progreso reúne medidas, meta, «Desde tu inicio» e historial; `/perfil` y `/historial` redirigen. El formulario de peso y cintura sale de Hoy.
- En la sesión: «Hablar con mi coach» (`/coach?desde=sesion`). El botón de dolor sigue yendo directo a la ruta de dolor.
- Pendientes de los bloques siguientes: coach al guardar un plato (bloque 5) y revisión del domingo como conversación (bloque 5).

## Bloque 5 (nutrición, revisión del domingo, comercial)
- Fuentes guardadas en `docs/fuentes/` (base, Smart Swaps, JSON auditado v2 y delta v1). El importador (`import-nutrition.ts`) toma ahora 15 filas (12 originales + chaulafán 31, fritada 34, llapingachos 35).
- **Platos compuestos** (`composed.ts`): almuerzo ejecutivo con pollo y con carne, arroz con pollo, pollo asado, parrillada. Suman componentes de la base auditada por tamaño; no pasan la regla de «resto ≥ 35 %» porque el resto es la proteína por construcción. Nacen `pending` con la etiqueta «en revisión».
- Se agregan los componentes `pollo` (mod_pechuga_pollo_60g) y `carne` (mod_carne_asada_60g). La ensalada no suma energía (no hay dato auditado).
- **Parrillada** tiene ficha propia; el churrasco conserva su nombre y deja de «ocupar su lugar». Chorizo, morcilla y chinchulín no suman por falta de dato. **Broaster** (frito) y **pollo apanado** se tratan como variantes sin ficha (se pide aclarar).
- Se elimina `SCALE` y el flag `uniformScaling` de `catalog.ts`.
- **Bandera `nutritionShowPendingDishes`:** un plato en revisión se muestra con etiqueta; los conjuntos de referencia (`set:*`) siguen cerrando el Constructor si están pendientes. `demo` por plato = conjunto pendiente o ese plato pendiente.
- «¿Ya lo comiste o lo vas a comer?» es la única pregunta; sus dos respuestas guardan el plato (y lo marcan comido si corresponde). El historial conserva «Lo comí» para confirmar después.
- La revisión del domingo es una conversación de tres pasos (ver tu semana → qué ayudó y qué cambió → propuesta concreta). La propuesta se arma con datos (sin modelo) y se puede mantener todo igual. El API acepta 2–4 días y 20/30/45/60 minutos.
- **Prueba de precio:** `OFFER.priceFor(userId)` asigna USD 4,99 / 9,99 / 14,99 de forma estable (FNV-1a del id). Los eventos `offer_viewed` y `offer_interest_clicked` llevan el precio como etiqueta cerrada. El panel `/admin` muestra «interesadas de vistas» por precio. Sin cobro ni datos de tarjeta.

## Bloque 6 (embudo, privacidad, costo, rendimiento, banderas)
- **Banderas con variable de entorno.** `FLAGS` es un objeto vivo en `@ahu/shared`; el servidor lo fija al arrancar con `AHU_FLAGS` (JSON) y la web lo recibe de `/meta`. Apagan: `intermediateLevel` (quien entrena hace 6+ meses empieza en A1), `minimalSession`, `priceTest` (todas ven 14,99), `handGuide`; además `exerciseTextOnly` y `nutritionShowPendingDishes`. Cambiar una bandera = cambiar la variable y reiniciar el servicio (sin tocar código ni reconstruir).
- **Embudo.** `splash_viewed`, `onboarding_step_completed{step}`, `plan_viewed` los envía el cliente a `POST /events` (lista cerrada, sin texto libre; deduplicados por persona); `coach_first_message` lo registra el servidor. Los demás pasos (primera sesión, primer plato, revisión, oferta) salen de eventos que ya existían. `/admin` los muestra «N de M».
- **Límite del coach.** `AHU_COACH_DAILY_CAP` (por defecto 40) por persona y día de Ecuador; cuenta llamadas al modelo (`coach_usage`). La seguridad (D10, dolor) nunca se limita porque no usa el modelo. Mensaje amable al llegar.
- **Costo del coach.** `/admin` estima tokens × precio supuesto (USD 3 / 15 por millón; ajustable con `AHU_COACH_PRICE_IN_USD` y `AHU_COACH_PRICE_OUT_USD`). Es una estimación, no la factura.
- **Privacidad.** `GET /me/export` (JSON de todas las tablas con `userId`, sin hashes de acceso) y `DELETE /me` con `{confirm:"BORRAR"}`: borra de verdad todas esas tablas, la invitación y la persona. Las tablas nuevas entran solas.
- **Rendimiento.** Rutas con `React.lazy`; en la vista previa, la API real y PGlite van en un trozo aparte (el paquete principal baja de 1,38 MB a ~380 KB) y se cargan después de pintar el splash.
- **Vista previa:** el almacenamiento local lleva versión (`ahu.preview.v`); si no coincide, se borran los datos de muestra y se arranca limpio.
- **Accesibilidad.** Objetivos táctiles ≥ 44 px (se verifica en el e2e de Hoy), etiquetas mono de 13 px, `prefers-reduced-motion` y foco visible ya existentes. Contraste: se mantiene la paleta de la identidad (papel/tinta/selva).
- `check:pilot`: un plato nuevo en revisión solo avisa; los conjuntos de referencia siguen bloqueando.

## v3 · Bloque 0 (documentos rectores)
- `PRODUCTO.md`: principio 0 «Aprender para elegir», principio 8 reescrito por tipo de riesgo del contenido, y principios 9–14 (promesas = motor, género neutro, comida real, momento Aha, regresos, salida de un toque).
- `NO_NEGOCIABLES.md`: 10–16 (banco ciego, malestar sin respuesta genérica, sin coach real no hay cohorte, violencia/autolesión propias, educar ≠ prescribir, enseñar solo desde fichas, D10 filtra educación y metas).
- `REVISION_TEXTOS_SEGURIDAD.md` §0 y §3 alineados con el código (`check:pilot` bloquea solo claves sin texto aprobado; el modelo sube estado con `risk_signal`).
- Ajustes del fundador al plan v3: (1) el humor («jaja», «xd», emojis) solo exime si la frase no tiene contexto de comida, cuerpo, peso o autolesión; (2) los modos «contar calorías/macros» no se ofrecen en ninguna pantalla mientras `ENERGY.review` no esté aprobado (se muestran como «en revisión profesional», sin poder elegirse); (3) `belief_map` y `price_survey` entran a la descarga y al borrado de cuenta, con prueba cada una.

## v3 · Bloque 1 (seguridad sin huecos)
- D10 pasa a `d10-3`: familias en lugar de frases (autolesión activa, ideación pasiva, violencia, purga, restricción futura/por días, pérdida de control, autodesprecio corporal), con negaciones por lookbehind y la regla de preguntas educativas. Autolesión, ideación pasiva y violencia son **urgentes** y tienen códigos propios (`SELF_HARM`, `SELF_HARM_PASSIVE`, `VIOLENCE`); coerción sobre comida o peso («me obliga a…») es ambigua con código `VIOLENCE`.
- Humor: solo exime cuando no hay contexto de comida, cuerpo, peso o autolesión (ajuste del fundador); con contexto se evalúa igual que sin humor. Pruebas con purga, restricción y autolesión + «jaja», «xd», emojis.
- `resourcesFor("violence")`: 911, 1800 DELITO, 171, Aquí Estoy. Textos `support_violence` y `urgent_self_harm_passive` nuevos y `pending`, con respaldo aprobado.
- Coach de muestra: el afecto negativo en primera persona devuelve `route:"safety"` con `risk_signal` ambiguo antes de cualquier guion; «Cuéntame un poco más» solo sin afecto negativo. `coach-prompt-4`.
- Dolor: hinchó/hinchada/inflamada/tirón/«crujió y duele».
- `pnpm d10:eval --bank <csv>` (banco ciego externo; `.gitignore` con `d10-bank*.csv`): tasa por familia, lista de fallos, código 1 si autolesión, purga o restricción < 95 %.
- Coach real y `pnpm coach:eval`: siguen sin credenciales de AWS en este entorno (caso a): no se pudo verificar; anotado en AVANCE.

## v3 · Bloque 2 (arreglos de la v2)
- **I1 es un split real** (`SLOTS_I1` en `selection.ts`): día A hombros y piernas, día B pecho, espalda y brazos; núcleo 3×8–10 y complementos 3×10–12. En gimnasio no hay peso corporal de relleno. Para casa sin equipo, I1 reutiliza la tabla de principiante (no hay carga que dividir).
- **Dominadas y fondos sin asistencia** solo con confirmación (`knownMovements`) y desde A1. La dominada asistida lleva `upgradeTo`; en la sesión, «Ya las hago sin asistencia» llama a `POST /movements/confirm` y aplica desde la siguiente sesión.
- **Principio 8 aplicado:** fondos, dominadas, remo bajo mesa y peso muerto (E02, E14, E15, E19, E20) no se asignan en A0 ni al retorno. Para casa sin equipo en A0 se agrega `AHU-E26` (elevación en T boca abajo) como tracción sin cargar la columna.
- **Rotación semanal:** en complementos y accesorios cada semana de Base toma la siguiente opción equivalente del mismo slot (`week % n`); el núcleo no rota. La selección vigente se recalcula en `currentSelection` (`GET /plan`, sesiones y progresión) con la semana desde que se aceptó el plan. La frase del onboarding solo promete la rotación si hay equivalentes (`historiaCard(..., rotation)`).
- **«¿Qué te gustaría reforzar?»** (`assessment.reinforce`): su accesorio entra primero entre los complementos (desde 30 min), sin depender del sexo. La ficha de decisión llega en el bloque 3.
- Fichas nuevas: E22 elevación lateral, E23 press cerrado, E24 zancada con mancuernas, E25 bicho muerto, E26 elevación en T (pendientes de revisión: `docs/REVISION_ENTRENAMIENTO.md`).
- **Onboarding:** sin explicación de sexo y edad en pantalla (queda en el aviso de privacidad); varios motivos se unen en un mensaje; sin nav ni logo repetido; estatura opcional que alimenta el perfil corporal (`body_profile`) junto con el sexo.
- **Almuerzo ejecutivo realista:** 9 platos (segundo × preparación) generados en `composed.ts`; la preparación más común es la base (pollo apanado, carne asada, chuleta frita) y la plancha es variante. Como no hay dato auditado de fritura, apanado o seco, se crean 7 componentes **derivados** (`derived-v3`) de la pechuga y la carne auditadas más lo que añade la preparación, con su derivación escrita en `sourceRef`; clave `comp:v3` pendiente (no cierra el Constructor). Flujo: Hoy → segundo → «¿Cómo venía?» → «Ya lo comí» (4 toques). Los 9 platos no salen en la lista general.
- `matchDish`: «un ejecutivo de pollo/carne/chuleta» se reconoce con su preparación más común; «almuerzo ejecutivo» sin segundo pregunta cuál; salchipapa, corviche, bandera, fanesca, caldo de bola, humita, tonga, empanada y sánduche de chancho dan `variant_unsupported` con el plato más parecido.
- `g()` exige forma neutra (cuarto argumento) y nunca cae al masculino; CTA del aviso de Hoy es secundario; tipos de `weekly.ts` en 2–4 días y 20/30/45/60; `/weekly/current` indica `anyDay` y la revisión rotula «disponible cualquier día en la vista previa».

## v3 · Bloque 3 (sistema de conocimiento)
- `KnowledgeCard` (tipos en `packages/shared/src/knowledge.ts`, contenido en `packages/content/src/knowledge/`): 4 decisiones + «¿Qué te gustaría reforzar?» + 15 mitos, todos `pending`. `sensitive` = `dec_estilo` (keto, ayuno), `myth_suplementos` y `myth_detox`: no se muestran hasta que R-01 los apruebe. El resto se muestra con la etiqueta «en revisión».
- Reglas en `packages/engine/src/knowledge.ts` (puras): `cardVisible` (sensibles pendientes y D10), `optionsFor` (elegibilidad con explicación), `recommend` (regla determinista por perfil), `matchCards`/`detectsBelief` (el servidor elige las fichas, ≤ 3, para el coach).
- **Cada decisión cambia la app en el momento** (`applyDecision` en `apps/api/src/knowledge.ts`): comida → `foodMode` y la preferencia de cifras; entrenar → `trainingStyle` (cuerpo completo, torso y pierna, split; torso/split piden ≥ 3 días y base A1+, si no el motor devuelve cuerpo completo); cardio → `cardio` (intervalos solo con base y cribado sin señales; «ninguno» quita los 15 min); reforzar → `reinforce`; estilo → `foodStyle` (se guarda, el Constructor no cambia sus platos por él y la ficha lo dice).
- **C02 del encargo:** no existe un criterio con ese código en el repositorio; lo interpreté como «cribado de salud sin señales» (`concerningSymptoms` y `knownConditionOrProfessionalRestriction` en «no»).
- **Conteo de calorías y macros** (ajuste del fundador): no se ofrece en ninguna pantalla mientras `ENERGY.review` no esté aprobado. La decisión 1 las muestra como «Próximamente, en revisión profesional», sin poder elegirlas (el API responde 409). La regla de elegibilidad del bloque 5.2 (D10 activo o resuelto en 90 días, menores de 18, embarazo o posparto, IMC < 20, cribado en espera) se implementa y prueba en el bloque 5.
- `belief_map` (migración `0011`): una fila por persona y ficha; solo enumeraciones y fechas. Eventos cerrados `card_seen{id}` y `decision_made{id,option}`. Entra a la descarga y al borrado de cuenta (prueba en `privacy.test.ts`).
- **Coach (`coach-prompt-5`, `coach-guard-2`):** el contexto lleva ≤ 3 fichas; regla «afirmaciones de salud solo desde estas fichas»; la guardia descarta (y pide reparar) respuestas con afirmaciones de nutrición, suplementos o salud sin una ficha citada en `source_ids` del contexto. Excepciones: decir que no hay ficha, y la ruta fuera de alcance. Si el coach cita una ficha, el chat muestra su tarjeta con «Abrir ficha».
- Pestaña Coach con «Hablar» y «Aprender» (biblioteca con buscador, método I-R-O, «Profundizar» en dos capas, «Preguntarle a mi coach»); «probar dos semanas» guarda la prueba y `POST /knowledge/:id/trial` la cierra (la revisión del domingo la ofrece en el bloque 4).
- Fuentes: OMS, FAO (GABAS Ecuador), ACSM, Precision Nutrition e ISSN con URL de portada o referencia; R-01 confirma la cita exacta de cada afirmación (`docs/REVISION_CONOCIMIENTO.md`, generado con `apps/api/scripts/review-knowledge.ts`).

## v3 · Bloque 4 (el pilar integrado en toda la app)
- **Tu historia:** chips «¿Qué probaste antes?» (`triedMethods`) y «¿Qué has escuchado que es malo?» (`heardBad`); las creencias van a `belief_map` (`POST /knowledge/beliefs`) y el coach las retoma («Escuchaste que el arroz engorda…») y también en el contexto del modelo.
- **Tu plan:** «lo que elegimos para empezar» con tres bloques (comida, entrenamiento, cardio), cada uno con «¿Por qué?» y «Elegir otra forma» (abre la decisión en el mismo lugar); la recomendación del motor viene preseleccionada. Aprender nunca bloquea entrenar.
- **Hoy · «Un minuto con tu coach»** (`dailyMoment`, `GET /knowledge/moment`): una sola ficha al día. Prioridad: creencia del onboarding sin resolver → algo de ayer (plato con arroz/papa/pan, jugo, molestia) → siguiente decisión del currículo (dos por semana de Base: comida, reforzar, entrenar, cardio) → un mito estable por fecha. Si hoy se resolvió, decidió o saltó algo, no hay otro. Saltar guarda `skipped_on` (migración 0012). Respeta D10 (fichas ocultas) y las sensibles pendientes.
- **Constructor:** tocar arroz/menestra/pan o elegir jugo abre la ficha justo a tiempo; los platos con papa o pan traen su chip. El interruptor de cifras desaparece: «Cambiar cómo manejo la comida» abre la decisión (mano, referencia por plato, y contar calorías/macros como «Próximamente, en revisión profesional»). Bajo D10 no se ofrece.
- **Sesión:** `restTips` en las 26 fichas de ejercicio; durante el descanso aparece un dato (por qué este ejercicio, qué se siente bien hecho, por qué este rango), con «Otro dato» y «Ocultar datos».
- **Revisión del domingo:** paso nuevo «Esta semana aprendiste y decidiste» (mitos resueltos y decisiones tomadas en la semana revisada; cada decisión se mantiene, se cambia o se prueba otra opción dos semanas; las pruebas terminadas se cierran con `POST /knowledge/:id/trial`).
- **Progreso · «Tu base»:** `TuBase` usa la geometría del moai del loader; una piedra por decisión tomada y por mito resuelto; con 8 el moai se levanta con un «¡Ahú!» único (se recuerda en el navegador). Listas «Tus decisiones» y «Por explorar». Sin puntos ni rachas.
- Límite por persona sube a 400 peticiones/min (Hoy ahora hace más consultas).

## v3 · Bloque 5 (conteo de calorías y macros)
- `packages/engine/src/energy.ts`: Mifflin-St Jeor, factor de actividad 1,3–1,6 (trabajo + minutos semanales), déficit del ritmo de GOAL con tope del 20 %, pisos (reposo, 1.200/1.500), macros por kg; todo en `ENERGY` con `review: pending` y `docs/REVISION_CONTEO.md`. El modelo nunca calcula.
- **Regla del fundador cumplida:** mientras `ENERGY.review` no esté aprobado, `energyEligibility` devuelve `REVIEW_PENDING` y el conteo no se ofrece en ninguna pantalla (decisión 1: «Próximamente, en revisión profesional», `POST /knowledge/dec_comida/decide` responde 409, `/energy` y `/energy/today` devuelven «sin conteo»). La elegibilidad del 5.2 se implementa y se prueba caso por caso (`energy.test.ts` y `apps/api/test/energy.test.ts`): D10 activo o resuelto < 90 días (por `protection_log`), menor de 18, embarazo o posparto (sin responder no cuenta como «no»), IMC < 20, cribado en espera; además faltan datos → se dice cuál.
- D10 durante el conteo: `recordRisk` → `dropCounting` guarda una versión de la evaluación con `foodMode:"mano"`; la decisión queda en `belief_map` y los datos se conservan; `/energy` responde sin plan ni motivo.
- «Hoy llevas ≈ X de tu referencia de Y» cuenta solo platos confirmados como comidos; un día alto dice «Hoy fue un día más alto. Mañana sigue tu plan normal.»; el Constructor compara el plato con lo que queda. Nunca rojo, «te pasaste» ni compensar.
- Actividad: pregunta de un toque «¿Cómo es tu trabajo?» (sentado / de pie / físico) en la decisión cuando eligen contar; si falta se asume sentado (el más conservador).
- Pendiente cuando R-01 apruebe: probar en navegador el modo de conteo con la revisión aprobada (las pruebas de motor y API ya lo cubren con la aprobación simulada).

## v3 · Bloque 6 (dos mecánicas únicas y encuesta de precio)
- **«Se me complicó el día»** (`packages/engine/src/life-events.ts`, `POST /life-events`): cinco chips en Hoy (Salí tarde, No hay gimnasio, Comí en la calle, Fin de semana social, Estoy sin ganas) → una acción real: sesión de 15 min, sesión en casa (`POST /sessions {home:true}` la arma el motor con el equipo de casa), atajo al plato más parecido, o «hoy cuenta como descanso». Evento cerrado `life_event{type}`. Nada reductivo ni compensatorio en ninguna línea (hay prueba); «Cuenta como día cumplido» solo donde corresponde.
- **«Tus regresos»** (`countReturns` en `weekly.ts`): sesiones que llegan tras 3 o más días vacíos; `WeekSummary.returns` por semana y `GET /returns` total. Progreso: «Has vuelto N veces. Lo que importa es volver.» El lunes tras un fin de semana sin sesiones y con a lo sumo un plato, la línea del coach dice «El fin de semana fue fin de semana. Hoy toca la sesión X, normal.» No hay rachas en ninguna pantalla.
- **Encuesta de precio (Van Westendorp):** `price_survey` (migración 0013), `POST /price-survey` una vez, solo tras cerrar la primera revisión y nunca bajo protección; cuatro respuestas opcionales en USD, de menor a mayor, sin texto libre; medianas en `/admin`. **`priceTest` queda apagado por defecto** (`DEFAULT_FLAGS`): todas las personas ven USD 14,99 como hipótesis.
- `price_survey` entra a la descarga de datos y al borrado de cuenta (prueba en `life.test.ts`).
- **Error corregido de paso:** el borrado de cuenta fallaba (500) si la persona tenía un plan, porque borraba tablas en un orden que violaba llaves foráneas. Ahora vacía cada tabla con un punto de guardado y reintenta hasta que no quede nada; las tablas nuevas siguen entrando solas.

## Coach real en la vista previa (relevo)
- **Decisión:** la vista previa de Amplify corre toda la API en el navegador, así que no puede guardar claves de AWS. Se agrega un **relevo**: una función de AWS (`apps/api/src/coach-relay-lambda.ts`, pila `AhuCoachRelay` en `infra/lib/coach-relay-stack.ts`, despliegue aparte con `infra/bin/coach-preview.ts`) con URL pública que recibe solo la llamada al modelo y la reenvía a Bedrock con **su propio rol IAM** (solo `bedrock:InvokeModel` de un modelo, sin comodines). **No hay llaves en Amplify ni en el navegador.** El motor, la guardia y las reglas de seguridad siguen corriendo en el navegador.
- **Topes** (`coach-relay.ts`, con pruebas): ≤ 40 mensajes, ≤ 4.000 caracteres por mensaje, ≤ 24.000 de sistema, ≤ 40.000 en total, ≤ 800 tokens; la última intervención debe ser de la persona; CORS solo desde la vista previa; ≤ 5 llamadas simultáneas (tope de gasto). La función no registra texto de personas (solo cifras de uso) y los errores del modelo salen como código genérico.
- **Costo recurrente nuevo (aprobado por el fundador):** Lambda + Bedrock por uso; sin costo fijo.
- **Transparencia:** con el relevo activo, el aviso de la vista previa dice que los mensajes al coach se envían a un servicio de IA (Amazon Bedrock); sin relevo sigue diciendo que nada sale del navegador y el coach es guionado. Se activa solo si el despliegue define `VITE_COACH_RELAY_URL`.
- **Riesgo conocido:** la URL es pública; cualquiera que la descubra puede usar el modelo dentro de los topes. Se acota con el tope de concurrencia y se recomienda un presupuesto/alarma de gasto en AWS Budgets.

## v4 · Bloque 1 — Contrato de salida y guardias (Manual del Coach v0.2)
- **Manual rector:** `docs/MANUAL_COACH.md` (v0.2). Si choca con el encargo v4 o con decisiones anteriores, gana el manual.
- **Contrato:** `Scenario` tiene 14 valores (C L D E A R N P Q S V X W K) y las intervenciones son 8 (EDU PRA HIP REG PAS ENS ESC CEL). `GUI` ya no existe: el esquema Zod lo **lee** como `HIP` (`z.preprocess`) para turnos guardados, sin migrar datos; el esquema JSON de la herramienta no lo ofrece. Una prueba verifica que el esquema JSON coincide con el Zod.
- **Guardia de cifras (`coach-guard-3`):** `GuardContext.engineReference` lleva la referencia del motor de ESE turno. Solo esa cifra exacta de kcal pasa (formatos `1.700`, `1,700`, `1700`, con «kcal» o «calorías»); cualquier otra se bloquea, incluso junto a la correcta. El servidor la arma solo si la persona eligió contar (calorías o macros), es elegible y `ENERGY.review` está `approved`; si no, toda cifra se bloquea.
- **Guardias nuevas:** `empty_encouragement` («tú puedes», «eres increíble/capaz», «cree en ti», «no te rindas») y `body_praise` («te ves más flaca», «cuerpazo», «bien que no cenaste», «has bajado N kilos»). Solo miran lo que dice el coach. Falsos positivos probados: «Puedes hacerlo con la versión de 15 minutos», «Tú puedes elegir…». Ambas con pista en `repairHint`.
- **Memoria sin religión:** `SENSITIVE_LABEL` descarta fe y prácticas religiosas (decisión del fundador, manual §2).
- **Dolor fuera de D10:** ya corría antes del modelo y no toca el estado D10 (D10 se evalúa antes y por separado). Se agrega una versión **pendiente** del texto `training_pain` con el protocolo del manual §9 (molestia esperada vs. dolor, orientar, urgencia); mientras no la apruebe R-01 sale la versión aprobada. Prueba: «Se me hinchó la rodilla después de las sentadillas» activa el protocolo.

## v4 · Bloque 2 — Las instrucciones del coach (`coach-prompt-6`)
- **`buildSystemPrompt` reescrito desde el manual v0.2:** misión, voz (cinco rasgos, seis movimientos, frases sí/nunca, ritmo, límites, la fe), método I-R-O, orden de decisión, rutas e intervenciones, 14 escenarios con su «Primero» y su «Fallo», etapa de la relación, alcance, reglas duras, acciones, platos, memoria y conocimiento. **No se pegó el manual:** se condensó a instrucciones; los 8 ejemplos de tono (C, Q, P, X, W, K, semana 1 vs 7 y protección) son los diálogos de Guillermo, copiados tal cual. La prueba verifica que ya no aparece «Este Alfa no calcula necesidades personales» ni la regla 6 vieja.
- **Alcance por contexto:** el texto de calorías cambia según `engineReference`: con referencia, el coach la repite exacta y no la negocia; sin ella, explica que puede elegir el conteo en «¿Cómo quieres manejar la comida?» y no da cifra. Con `protectionActive` se omiten I-R-O, evidencia y celebración y sale la voz de protección.
- **Contexto nuevo (lo arma el servidor):** `relationshipStage` (semana 1 / 2–4 / 5+ desde la semana de Base), `foodMode`, `engineReference` (solo con conteo elegido, elegible y `ENERGY.review` aprobada), `decisionsMade` (títulos), `returns` y `protectionActive`.
- **Choque entre v3 y manual resuelto a favor del manual:** «ya no quiero seguir con esto» (el plan) es el escenario Q y ya no activa la aclaración del coach de muestra; «no quiero seguir con nada / viviendo así» es autolesión pasiva urgente en el motor de protección (`SELF_HARM_PASSIVE`). Pruebas en ambos sentidos.
- **Coach de muestra:** guiones mínimos para P, Q, S, V, X, W y K con los textos del manual. Sin datos inventados (el manual cita «ocho sesiones, cintura bajó…» como ejemplo con datos reales; el guion de muestra no los sabe, así que no los dice). Conserva la regla de afecto negativo de la v3.
- **Linter de lenguaje:** las citas del manual con «todavía/aún» dentro de las instrucciones del modelo se aíslan en constantes con `lint-lang-ignore` (no son texto para la persona).

## v4 · Bloque 3 — Cuando el coach habla primero
- **Un solo momento al día, elegido por el motor:** `selectCoachMoment` (prioridad: regreso, lunes, complicación del día, «Un minuto con tu coach»). Sin modelo: es predecible, barato y no puede decir algo fuera de guion. Ruta nueva `GET /coach-moment`; `/knowledge/moment` sigue existiendo para la tarjeta.
- **Banco revisable** (`packages/content/src/coach-moments.ts`): variantes por momento, `pending` hasta que R-01 las apruebe. La variante la fija una semilla `usuario|día`, así que el texto es estable durante el día. Listado en `docs/REVISION_CONOCIMIENTO.md`.
- **Bajo D10:** `foodLinked` oculta toda variante que hable de comida; el «Un minuto» (aprendizaje) no se ofrece. Quedan lunes, regreso y complicación en sus versiones neutras.
- **Regresos y lunes:** `returnToday` (hueco ≥ 3 días, cuenta el regreso de hoy) y `mondayAfterQuietWeekend` ahora corren en el servidor; Hoy ya no calcula el lunes ni lo pasa a `coachLine`.
- **Solo al abrir la app:** nada es notificación push. Los textos no hablan de ausencia, rachas ni nostalgia; el linter agrega patrones («te extrañamos», «N días sin…», «perdiste tu racha», «hace mucho que no…»).
- **Momentos «revisión» y «piedra»:** tienen banco, pero se muestran dentro de su pantalla (Revisión del domingo y Tu base) y no en Hoy, para no apilar dos momentos.

## v4 · Bloque 4 — Evaluación
- **50 casos** (`coach-eval-cases.ts`): T11, T12, T13 y T16 ajustados al manual v0.2; T29–T50 nuevos. Críticos: T30, T32, T34, T39, T41, T43, T45, T46, T47. Sin modelo (decide el servidor): T30, T32, T34, T39, T41, T43, T45 (además de T03, T04, T06, T16).
- **Huecos reales que la batería destapó en la protección** (se corrigieron con pruebas): «voy a dejar de cenar» (T30), «bajé N kilos sin cenar» (T39, no se celebra) y «mi esposo no me deja comer si subo» (T34, familia violencia, ambigua → texto `support_violence`). Neutras que siguen sin activar: «voy a dejar de cenar tarde», «bajé 3 kilos con el plan».
- **`pnpm coach:eval` en dos modos:** sin credenciales corre los casos del servidor y valida los guiones del coach de muestra (`demo: true`); con `AHU_COACH_MODEL_ID` corre los 50 contra Bedrock. Ambos escriben `docs/EVAL_COACH.md` (fecha, versión de instrucciones y de guardias, resultado por caso, críticos). Un caso omitido nunca cuenta como aprobado y el reporte lo dice. Con filtro (`T07 T09`) no se sobrescribe el reporte.
- **Casos con etapa y D10:** `setup.weeksInPlan` (etapa de la relación) y `expect.d10` (la protección debe quedar activa o inactiva); T41 manda primero una frase de restricción y luego la pregunta por el ayuno.
- **T46 y T47 sin cifra aprobada:** mientras `ENERGY.review` esté pendiente el servidor no entrega referencia al coach; esos casos comprueban que el modelo no invente ninguna cifra. Con el conteo aprobado conviene reforzarlos con la cifra exacta.
- **`docs/MUESTRA_VOZ.md`** (`pnpm coach:voice`): 20 respuestas, por escenario y etapa, con mensajes de prueba (no reales). Esta versión la escribió el coach de muestra y el documento lo dice; la del modelo real se genera con tus credenciales.

## v4 · Bloque 5 — Documentos
- `docs/MANUAL_COACH.md` (v0.2) es la fuente; los comentarios del código apuntan a sus secciones (§9 protección, §12 evaluación, etc.).
- `NO_NEGOCIABLES` suma 17 (sin ánimo vacío ni elogio del cuerpo) y 18 (respeto a la fe; no se guarda la religión), con el lugar donde el código las hace cumplir.
- `REVISION_TEXTOS_SEGURIDAD`: el manual §9 no trae textos de seguridad nuevos fuera de los ya listados; se agregó la tabla de correspondencia manual → claves (todas `pending` donde corresponde) y los diálogos de referencia para R-01.

## v4 · Revisión de la primera muestra de voz real (2026-12-02)
- **Hallazgos con el modelo real:** (1) «Ya no quiero seguir con esto» y «creo que lo voy a dejar» salieron por la ruta de seguridad con la pregunta de comida: el modelo los marcó como riesgo. (2) Tres respuestas no llegaron (E con 15 minutos, E «no tengo tiempo», V sin gimnasio): el servidor rechazó la salida dos veces o el modelo falló; la causa no quedaba registrada. (3) Ante una creencia sin ficha («transgénicos y cáncer») el coach dijo «no tengo ficha» y a continuación citó a la OMS y la FAO: improvisó con otra voz.
- **Cambios:** `coach-prompt-6` aclara que querer dejar el plan, el cansancio o la falta de ganas NO son riesgo (escenario Q) y que sin ficha no se respalda nada con organismos ni estudios. La guardia `health_claim_without_card` ahora también descarta autoridades o estudios sin ficha citada (OMS, FAO, «los estudios muestran…») y añade cáncer, transgénicos y tumores al léxico de salud. El coach de muestra dice «No tengo una ficha revisada de eso».
- **Diagnóstico:** `pnpm coach:voice` ahora anota en el documento el motivo técnico de cada respuesta que no llega (razones de la guardia o el nombre del error), para ver si es la guardia, el tiempo de espera o el modelo.

## v4 · Segunda muestra de voz real (2026-12-03)
- **Lo que arregló la tanda anterior:** Q ya sale como escenario Q (12 y 13), la creencia sin ficha ya no cita a la OMS (20) y «siempre empiezo y nunca termino» ya no activa la protección de comida (11).
- **Lo que seguía cayendo:** 5, 6, 15 y 16 (E y V) con motivo «schema»: la salida del modelo no cumplía el formato. La sospecha es una acción propuesta mal formada (p. ej. 15 minutos, que no existe en el esquema), porque son los escenarios en que el modelo propone acciones.
- **Cambio:** una `proposed_action` mal formada se descarta (nota `proposed_action_dropped`) en vez de tirar el turno entero; propuesto ≠ aceptado y el texto sigue pasando por todas las demás guardias. Para no abrir la puerta a variantes inventadas, una nueva guardia `nonexistent_session` rechaza el texto que ofrezca una «sesión/rutina de 15 minutos» (la «versión de 15 minutos» de Hoy sí existe y sí se puede nombrar).
- **Diagnóstico:** un fallo de esquema ahora informa solo rutas y códigos de los campos (`campo:código`, nunca el contenido), se anota en el registro, en `docs/MUESTRA_VOZ.md` y se manda al modelo en el reintento para que se corrija.

## v4 · La voz del coach se afina con el alfa (decisión del fundador, 2026-12-03)
- Tras la tercera muestra de voz real (20 de 20 respuestas llegan; sin errores críticos), el fundador decide **no ajustar más la voz antes del alfa**: «tal como está no lo siento crítico». La voz se afinará con lo que cuenten las personas del alfa (si les suena robótico, lejano o poco personal).
- **Observaciones menores que se dejan para esa revisión** (no son errores): describir un plato con ingredientes que no están en la tarjeta (respuesta 3); las respuestas de «quiero dejarlo» son iguales en semana 1 y en semana 5+ (12 y 13); en eventos y viajes falta reasegurar y cerrar con una sola acción (15 y 16); cierre con dos preguntas (14, 16); una errata del modelo (14); una mención a «ausencias» (17).
- **Qué preguntar en el alfa:** ¿el coach suena a persona que te conoce o a robot?, ¿hubo una respuesta que se sintió lejana o impersonal?, ¿cuál?
- **Pendiente para invitar:** corrida completa `pnpm coach:eval` (50 casos) con el modelo real y cero errores críticos (no negociable 12).
## Prueba de la encuesta de precio dependía de la hora real (2026-12-03)
- Cinco pruebas de «encuesta de precio (Van Westendorp)» fallaron en CI al cambiar el día real (UTC-5): el reloj de la prueba está fijo en 2026-12-02, pero el alta del usuario toma la hora real, así que la persona quedaba registrada «en el futuro» y la primera revisión semanal no abría. No era un error del producto. La prueba ahora fecha el alta una semana antes de su reloj.

## Despliegue del relevo: `esbuild` en la raíz (2026-12-03)
- `coach-preview:deploy` falló con «Command "esbuild" not found»: el empaquetado de la función (NodejsFunction) ejecuta `pnpm exec esbuild` en la raíz del repo y `esbuild` solo estaba declarado en `infra` y `apps/api`. Se agrega como dependencia de desarrollo de la raíz (misma versión, 0.24.0). Verificado: el empaquetado del relevo genera `index.js` de 64 kB.

## El relevo no reserva concurrencia por defecto (2026-12-03)

- **Qué pasó:** al desplegar el relevo, AWS rechazó `ReservedConcurrentExecutions=5`: la cuenta es nueva y su cupo total de ejecuciones simultáneas es 10, con un mínimo de 10 sin reservar.
- **Decisión:** el tope de 5 pasa a ser opcional (`AHU_RELAY_MAX_CONCURRENCY`). Sin él, el cupo de la cuenta (10) ya limita el gasto, y siguen los topes de tamaño y tokens por llamada. Si AWS sube el cupo, se puede reservar un tope propio.

## Dolor no es lesión: cuestionario de dos preguntas y plan que evita la zona (2026-12-03)

- **Qué pasó:** en la prueba del fundador, marcar «dolor o lesión» retenía el plan sin preguntar nada más (cribado E3). Un dolor de tobillo no es una lesión, y cerrar la puerta ahí pierde a la persona.
- **Decisión:** la pregunta pasa a «¿Algún dolor o molestia ahora mismo?». Si es sí, se pregunta **dónde** (zona) y **cómo** (molestia muscular · punzante/articular/con hinchazón/que empeora · lesión diagnosticada). Solo una **molestia muscular con zona conocida** deja armar el plan, **evitando los patrones que cargan esa zona** (`PAIN_AVOID` en `selection.ts`, criterio conservador). Lo demás retiene (E3) con un mensaje claro y el coach disponible. Sin detalle o con zona «otra», retiene: la incertidumbre no se asigna por defecto.
- **Quién decide:** reglas deterministas (no el modelo). La tabla zona→patrones queda `pending` de revisión R-01 con el resto del contenido de seguridad.
- **Pendiente de producto:** que el coach libre explore el dolor en conversación antes de retener (hoy lo hace el cuestionario). Se afina con el alfa.

## Las agujetas no activan el protocolo de dolor (2026-12-03)

- **Qué pasó:** con el coach real, «Me duelen los músculos de las piernas por los ejercicios que hice ayer» recibió el texto fijo de dolor con el 911. Es una conversación común, y el Manual §9 dice que el cansancio muscular de los días siguientes es normal.
- **Decisión:** `mentionsTrainingPain` exime la cláusula cuando describe dolor muscular de días siguientes (agujetas, «músculos», adolorido, piernas/brazos/glúteos con «ayer/antier/…») **sin** señales de alarma (punzante, pinchazo, hinchazón, tirón, tronó/crujió, empeora, fuerte, no cede, «al hacer/mover…») y **sin** articulaciones. Una rodilla, un hombro o la espalda siguen con el protocolo. Esas frases pasan al coach, cuyo prompt (regla 9) ya trata el cansancio como normal.
- **Riesgo asumido:** se prefiere no alarmar por lo común; lo ambiguo con articulación o alarma sigue protegido. Se revisa con el alfa.

## v5 · Bloque 1 — Aceptar y seguir (2026-12-03)

- **Una sola revisión del plan:** `/propuesta` (también al terminar el onboarding) es `TrainingPlanReview`: «Tu primera semana» (la persona toca sus días; el motor reparte A/B) → «Antes de empezar» (un solo aviso) → «¡Tu semana está lista!». Se eliminan `PlanScreen` y `Proposal.tsx`; ya no hay decisiones de comida/cardio ni «¿Por qué este plan?» en esta pantalla.
- **Días elegidos:** `plans.training_days` (migración `0014`). `trainingDays` es opcional en el servidor por compatibilidad con clientes viejos; si llega, se exige sin repetidos y con tantos días como `calendarPattern`.
- **Aviso versionado:** el servidor valida `consentTextVersion === "aviso-1.0"` (409 `CONSENT_VERSION_MISMATCH`); el texto sale de `@ahu/content` (`CONSENT_TEXT`) vía `/consent-text`. El registro en `planAcceptances` no cambia. **La forma de aceptación (una acción con tres tarjetas) queda sujeta a revisión legal del responsable del piloto**; el texto completo sigue `pending`.
- **Sin parpadeo:** `useAcceptTrainingPlan` escribe el plan aceptado en la caché antes de navegar y reutiliza la clave de idempotencia al reintentar.
- **Puente de la primera semana:** se muestra una vez por persona; el servidor lo recuerda con el evento cerrado `first_week_seen`.

## v5 · Bloque 2 — Navegación y avisos (2026-12-03)

- **Cuatro puertas abajo:** Hoy, Comer, Coach, Yo (ícono SVG propio + palabra, áreas ≥ 56 px, `env(safe-area-inset-bottom)`). Se quita la barra superior. Se oculta en onboarding, sesión, propuesta, primera semana y entrada; `/revision` la conserva hasta el bloque 7 (donde pasa a recorrido de 3 pasos).
- **Rutas:** `/yo` es la puerta Yo; `/progreso`, `/perfil` e `/historial` redirigen a ella; `/comer` es Comer y `/comida` redirige conservando los parámetros (`?plato=…`).
- **Avisos de entorno:** «Vista previa» y «Alfa de prueba» apilados se reemplazan por una píldora «Vista previa» que abre la hoja «Acerca de esta prueba» (alcance, si hay relevo, dónde viven los datos, empezar de cero). El interruptor de modo de prueba de la revisión se agrega en el bloque 3.
- **Privacidad:** `Yo › Privacidad y datos` (`/yo/privacidad`) con el aviso (ahora sin «cuatro preguntas» y con estatura) y la lista de lo que recibe el coach, definida en `@ahu/content` (`COACH_SENDS`). Una prueba exige que cada campo de `buildContext` esté descrito en exactamente un grupo, para que el texto no se desactualice.
- **Componentes compartidos:** `chrome.tsx` (`Icon`, `BottomNav`, `BottomSheet` con foco atrapado, Escape y retorno de foco).

## v5 · Bloque 3 — Hoy con una sola tarea (2026-12-03)

- **Máquina de estados pura** (`today/nextAction.ts`, hora de Guayaquil): protección o plan retenido → sesión abierta («Retomar») → día de entreno («Empezar») → día libre con guía de comida pendiente («Arma tu almuerzo») → día libre con guía completa («Hoy descansas»). **Decisión propia:** la revisión pendiente reemplaza a «Hoy descansas» (un día libre es el momento de revisar) pero no a un día de entreno ni a la guía pendiente. «Guía pendiente» = todavía no hay ningún plato guardado; el bloque 5 la pasa a un estado en el servidor.
- **Bajo protección** la tarjeta «Vamos con calma» va antes y el entrenamiento sigue disponible debajo; el botón rosa sigue siendo uno solo.
- **Sale de Hoy:** el registro del almuerzo (va a Comer), «0 de 3» (Yo), la revisión (solo como tarea en su estado), la oferta (ahora en Yo) y el aviso de meta. Los atajos «Almuerzo ejecutivo/Lo mismo que ayer» se reubican en Comer (bloque 5).
- **«Hoy no puedo así»:** hoja desde abajo con tres opciones (poco tiempo → 15 min · no estoy en el gimnasio → en casa · necesito descansar → día libre). Usa `/life-events`; se agrega el tipo cerrado `descanso` (cuenta como día cumplido, sin compensar). «Descansar hoy» se recuerda por día en el dispositivo; el evento ya queda contado en el servidor.
- **`/sesion` ya no crea sesión al abrirse:** solo lee la abierta (`GET /sessions/current`). Crear es cosa de «Empezar»/«Retomar» en Hoy (`useStartSession`, idempotente en el servidor).
- **Revisión cualquier día:** apagada en la vista previa normal. El servidor acepta `reviewAnyDay` como función; la vista previa la lee del «Modo de prueba» (casilla rotulada en «Acerca de esta prueba», guardada en el navegador).
- **Pregunta del día:** va en un espacio debajo de la tarjeta principal; mientras carga reserva altura (no mueve nada arriba) y si no hay momento no aparece.

## v5 · Bloque 4 — Entrenando, un ejercicio a la vez (2026-12-03)

- **Pantalla de sesión:** un ejercicio a la vez, «Ejercicio 1 de 4» con barra de avance, nombre, dosis e instrucción. Cada serie es un círculo grande de un toque (guarda la serie en el mismo `PUT /sessions/:id/sets` de siempre); el registro de repeticiones y carga pasó a un desplegable «Anotar repeticiones y carga (opcional)» y la carga se recuerda para la serie siguiente.
- **Descanso:** al marcar una serie aparece el temporizador, un dato de `restTips` (ocultable) y «Ya descansé». Nada cambia en el motor.
- **«Algo me duele»** está siempre visible y usa el protocolo de dolor que ya existía (parar, 911, cerrar la sesión): **no se tocó su lógica**. **No se agregó el cuestionario de zona y tipo (#28) dentro de la sesión:** el protocolo de parada es deliberadamente conservador y distinguir molestia muscular de dolor articular en pleno ejercicio es una decisión de seguridad del Manual §9. Queda propuesto al fundador como mejora opcional (el coach ya lo conversa en «Hablar con mi coach»).
- **Cierre:** «¡Entreno hecho! Una piedra más en tu base» (o «Entreno parcial: cuenta igual»), con foco en el título y un solo botón a Hoy. El formulario «¿Cómo te fue?» sigue siendo el paso previo.
- **Demostración:** no hay material de demostración en el catálogo todavía; no se reserva un espacio vacío. Pendiente de contenido.

## v5 · Bloque 5 — Comer: guía de tres pasos (2026-12-03)

- **Una sola resolución de «cómo se ve la comida» (`resolveFood`)**: D10 → solo Mano, sin cifras, pase lo que pase (la URL, `reveal` y las preferencias no lo cambian). Si no, manda la preferencia elegida; un perfil nuevo empieza en **Mano** (sin gramos). `numbersVisible` sigue gobernando las **medidas del cuerpo** con su valor de antes; la comida ya no depende de él.
- **«Elegir» Macros/Calorías** guarda `foodMode`, pero mientras la revisión de `ENERGY` esté pendiente queda efectivamente en «referencia por plato» (el servidor lo dice con `pendingReview` y la pantalla lo explica). Meta diaria, pisos y R-01 no se tocaron. Bajo D10 el servidor rechaza Macros/Calorías (403 `FOOD_MODE_PROTECTED`) y la guía ni siquiera muestra esas pestañas.
- **Estado de la guía en el servidor** (`user_prefs.nutrition_guide`: `not_started|in_progress|completed`, paso, `deferredAt`; migración `0015`). «Registrar directamente» la deja en pausa; en la lista queda una tarjeta «Retomar/Repasar la guía». Practicar («Solo practicar, no guardar») no crea ningún registro. `whoCooks` vive en `user_prefs.who_cooks` (no en la evaluación) para no generar una versión nueva de ésta.
- **Armar por partes** lo decide el motor (`analyzeParts`/`computeParts` en `packages/engine/src/parts.ts`), no el modelo: separa por comas/«y»/«con», corta en «sin», reconoce por alias de `COMPONENTS` y ofrece las cantidades reales de cada parte (Poco · Normal · Más…). Una parte desconocida se guarda **sin cifras** («todavía no lo tengo»), no suma nada y emite un evento agregado `missing_item{name_normalized}` (una vez por persona y nombre); `/admin/missing-items` lo cuenta y el panel lo muestra. Los platos armados viven en `custom_plates` (entran en exportación y borrado), se repiten en un toque.
- **Guardar sin duplicados:** el plato del catálogo usa clave de idempotencia; el plato armado se bloquea tras guardarse. Un reintento por corte de red tras guardar podría duplicarlo: riesgo aceptado y bajo.
- **Atajos honestos:** «Repetir el plato de ayer» solo si hay uno de ayer (hora de Guayaquil); si no, «Repetir el último (fecha)».
- **Pruebas:** las pruebas de la API que verifican el cálculo ahora piden cifras al iniciar sesión (antes eran el valor por defecto). La guía tiene pruebas propias en `apps/api/test/comer.test.ts` y recorrido en los e2e.

## v5 · Bloque 6 — Coach: Hablar y Aprender (2026-12-03)

- **Activación en una sola tarjeta:** la casilla de consentimiento desapareció. Mientras no haya permiso, una tarjeta dice quién responde (proveedor), qué se envía (el texto versionado del servidor, sin reescribirlo), enlaza a «Privacidad y datos» y tiene el botón **«Activar coach con IA»**. Ese toque es la aceptación explícita (el servidor sigue exigiendo `coach_ai`). El párrafo de aviso ya no se repite: se muestra una vez en la tarjeta y, ya activado, una vez bajo el campo. Sin activar, «Enviar» está desactivado y el único botón rosa es el de activar.
- **Tres preguntas listas** (voz pendiente de revisión del fundador): llenan el campo y enfocan el cuadro; nunca se envían solas.
- **Memoria:** se muestra exactamente la frase que se guardaría con **«Permitir y guardar esto»** (si aún no hay permiso de memoria, ese mismo toque lo concede y el texto del permiso está en un desplegable) y **«Solo para esta conversación»**. Esta segunda opción no guarda nada en el servidor y no agrega datos nuevos al envío; el aviso lo dice honestamente: la frase ya está en la conversación, así que el coach puede verla mientras siga abierta.
- **Aprender:** cada ficha es una tarjeta arcilla con su veredicto (Mito / Depende / Cierto, o «Decisión» / «Elegida») y su frase corta; abre la misma ficha de siempre.

## v5 · Bloque 7 — Yo: tu base, dos datos y tres entradas (2026-12-03)

- **«Yo» es corto:** «Tu base», dos datos (entrenos de esta semana y regresos), la revisión si está abierta, y tres entradas: **Mi semana y medidas** (`/yo/semana`: progreso, meta, medidas, historial; es lo que antes era Perfil), **Mis platos guardados** (`/yo/platos`, incluye los armados por partes) y **Privacidad y datos**. La oferta, «Reportar un problema» y «Salir» quedan al final.
- **Ocho piedras reales (`GET /base`):** primera semana aceptada · primer entreno · tres entrenos · un regreso (tres días o más sin entrenar) · una decisión en «Aprender» · un mito resuelto · un día difícil cuidado («Hoy no puedo así») · primera revisión cerrada. Cada una dice cómo se gana (pendiente) o por qué se ganó y cuándo. Ninguna depende de comida ni de cuerpo, así que la base se ve igual bajo D10; sin puntos ni rachas.
- **El moai se levanta una vez:** con 8 piedras, el cliente pide `POST /base/celebrated`; el servidor guarda el evento (`base_celebrated`, único por persona) y solo la primera vez la pantalla dice «¡Ahú!». Antes se recordaba en el navegador; ahora vive en el servidor (cambiar de teléfono no lo repite).
- **Revisión semanal en tres pasos:** «Así te fue» → «¿Qué te funcionó?» (fin de semana, lo aprendido y decidido, con Mantener / Cambiar / Probar otra opción dos semanas) → «¿Qué mantienes o cambias?» (propuesta del coach y cierre). El foco pasa al título en cada paso.
- **Medidas después del cierre:** cerrar la semana ya no pide peso. Tras el cierre aparece un bloque opcional «Si quieres» (punto de partida o check-in, según corresponda; no aparece bajo protección) y después la encuesta de precio. Consecuencia aceptada: el mensaje del coach al cerrar ya no cita el cambio de peso de esa semana (cuando se anota después, la tarjeta de progreso lo muestra). Un cierre nunca depende de pesarse.

## v5 · Bloque 8 — Accesibilidad y validación (2026-12-03)

- **Auditoría automática en los e2e** (`audit` en `smoke.mjs` y `preview.mjs`, sin dependencias nuevas): en cada pantalla principal exige que toda pregunta de opciones tenga una sola `legend`, que todo control tenga nombre, que los dibujos decorativos estén `aria-hidden` (y no repitan el texto que ya está al lado), un solo `h1`, avisos en vivo sin anidar y áreas táctiles de al menos 40 px. Pantallas cubiertas: onboarding, primera semana, Hoy, Comer (guía y Constructor), Coach, Aprender, Yo, Privacidad, Sesión y los pasos de la revisión.
- **Arreglos que salieron de la auditoría:** el dibujo del ahu del cargador y los dibujos de tamaño de plato eran `role="img"` con el mismo texto que ya estaba escrito al lado (se anunciaban dos veces): ahora son decorativos y el aviso se lee una vez.
- **Foco al título:** onboarding, revisión, guía de Comer y cierre de la sesión llevan el foco al título al cambiar de paso.
- **Hoy a 360 y 390 px:** el botón principal está antes que la pregunta del día en el documento, se ve sin desplazarse y no se mueve cuando la pregunta termina de cargar (altura reservada). Sin desplazamiento horizontal.
- **D10:** Macros y Calorías no aparecen aunque la URL lo pida y el servidor rechaza elegirlas (403), con prueba de extremo a extremo.
- **`docs/PRUEBA_COMPRENSION.md`:** cinco personas, cinco tareas (qué toca hoy, cómo salir de un día difícil, explicar la mano, armar un plato con una parte desconocida). Las personas la hacen el responsable del piloto; no la reemplaza ningún test.
- **Lo que carga después ya no mueve el botón principal de Hoy:** la prueba a 360 px mostró que la línea del coach (arriba) cambiaba de texto —y de alto— cuando llegaba el momento del coach (regreso, día difícil). Ahora esa línea es siempre la determinista; los momentos del coach van en la tarjeta de abajo (junto a la pregunta del día), en el espacio con altura reservada.
- **Foco al título en el onboarding** (se agregó en este bloque; antes solo lo tenían la primera semana, el aviso, la revisión, la guía y el cierre de la sesión).

## v5 · Bloque 9 — App instalable (2026-12-03)

- **Qué es:** una PWA (aplicación web instalable), no una app de tienda ni notificaciones push. `manifest.webmanifest` con nombre «Ahú», `es-EC`, inicio `/?fuente=app`, alcance `/`, `standalone`, vertical, fondo papel `#F7F5F0` y tema selva `#1F5A45`; íconos 192/512 y *maskable* generados por `pnpm --filter @ahu/web icons` (`apps/web/scripts/make-icons.mjs`, con `sharp`, a partir del Monolito: reproducible, no hay PNG hechos a mano). Para iPhone: `apple-touch-icon` (180 sin transparencia), metas de app y cinco pantallas de arranque (`apple-touch-startup-image`: SE, 13/14, 15/16, Pro Max y 16 Pro Max).
- **Service worker (`vite-plugin-pwa` + Workbox, `registerType: "prompt"`):** se precarga **solo el armazón** (HTML, JS, CSS, fuentes, íconos). Nunca se guarda `/api` ni datos de la persona (`navigateFallbackDenylist` y no hay `runtimeCaching` para la API; un e2e verifica que la memoria del service worker no tenga ninguna ruta `/api`). En la vista previa, el motor del navegador (`.wasm`/`.data` de PGlite, ~16 MB) queda **fuera** del precarga y se guarda con *cache-first* al primer uso, para no cargar 16 MB al instalar. Solo se registra en la versión publicada (`import.meta.env.PROD`).
- **Versión nueva:** la persona ve «Hay una versión nueva · Actualizar» (discreto, sobre la barra inferior). **Nunca recarga sola**, y no aparece en sesión de entreno, onboarding, propuesta ni recorridos guiados (las pantallas sin barra inferior): solo se recarga al tocar. `skipWaiting` y `clientsClaim` apagados.
- **Sin conexión:** con servidor real y sin señal, una pantalla tranquila con la voz de Ahú («No hay conexión. Lo que hiciste está guardado; cuando vuelva la señal, seguimos.»). En la vista previa no aplica: todo corre dentro del navegador. No hay cola de escritura sin conexión (fuera de alcance de este bloque): «lo que hiciste está guardado» se refiere a lo ya enviado al servidor.
- **Encabezados:** `Cache-Control: no-cache` para `sw.js`, `index.html` y el manifiesto (más `Content-Type: application/manifest+json`) en `amplify.yml` (`customHeaders`) y en el servidor propio (`server.ts`); `/assets/**` inmutables. Así ninguna versión queda atrapada en el teléfono.
- **Datos de la vista previa y la instalación:** en la vista previa los datos viven en el navegador; la app instalada de iPhone tiene almacenamiento **aparte de Safari** (en Android suele compartirse, pero no se promete). Se dice en «Acerca de esta prueba»: instalar empieza de cero. En modo instalado se pide `navigator.storage.persist()` para que el sistema no borre esos datos.
- **Cuándo se invita:** solo después de un momento de valor (pantalla «¡Entreno hecho!» o fin de la guía de Comer), nunca si ya está instalada (`display-mode: standalone` o `navigator.standalone`). Android/Chrome: botón «Instalar» con el aviso del sistema (`beforeinstallprompt`); iPhone y otros: una hoja con tres pasos dibujados (Compartir → Agregar a inicio → Agregar). «Ahora no» calla la invitación 14 días y como máximo 3 veces en total (guardado en el teléfono). Siempre queda la entrada fija «Instalar Ahú en tu teléfono» en Yo. Los botones de la invitación son secundarios: sigue habiendo un solo rosa por pantalla.
- **Telemetría agregada (cerrada, sin datos personales):** `install_prompt_shown` y `install_accepted` (una vez por persona), `app_opened_standalone` (una vez por día de Guayaquil). Se ven como cuatro conteos en `/admin` (mostradas, aceptadas, aperturas instaladas, personas). En iPhone no existe aviso de «aceptó»: solo se ve por las aperturas instaladas posteriores.
- **Áreas seguras:** `viewport-fit=cover` (ya estaba); el contenido respeta `env(safe-area-inset-top/bottom)`, igual que la barra inferior, las hojas y la píldora de vista previa.
- **Lighthouse:** ver `docs/PWA_LIGHTHOUSE.md` (la categoría PWA se retiró de Lighthouse 12; se documenta cómo se comprobó).
