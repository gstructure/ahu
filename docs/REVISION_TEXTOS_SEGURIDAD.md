# Revisión profesional de seguridad y del coach

**Revisor:** R-01 (externo). **Estado:** los textos originales están aprobados; los textos nuevos de la v2 (por tipo de riesgo y el ajuste de género de `urgent_self_harm`) están **esperando a Revisor externo R-01 (paquete final)**, y mientras tanto la app muestra el último texto aprobado.
La fuente de verdad de los textos es `packages/content/src/safety.ts`; los recursos de ayuda y su historial de verificación están en el mismo archivo.

## Cómo aprobar

1. Lee cada texto de la sección 1 y cámbialo en `safety.ts` si hace falta.
2. Para aprobarlo, edita su `review` en `SAFETY_TEXTS`:
   `review: { status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "AAAA-MM-DD" }`
3. Corre `pnpm check:pilot`: **bloquea** solo si una clave de seguridad no tiene ningún texto aprobado (o un consentimiento sigue en borrador); los textos nuevos que esperan a Revisor externo R-01 aparecen como **advertencia** y mientras tanto se muestra el último texto aprobado. Los consentimientos del coach están aprobados (versiones `coach-ai-1.0` y `coach-memory-1.0`).

Un mensaje de urgencia **se muestra siempre**, aprobado o no: la aprobación no es un interruptor de seguridad, es el registro de que un profesional lo revisó.

## 1. Textos de seguridad (6)

| Clave | Cuándo se muestra | Texto |
|---|---|---|
| `urgent_generic` | Síntomas agudos (desmayo, sangre, dolor de pecho…) o purga con síntomas | Busca atención de urgencias ahora y, si puedes, pide a alguien que te acompañe. No esperes a seguir esta conversación. Ahú no puede evaluar ni atender esta situación por chat. |
| `urgent_self_harm` | Mensajes sobre hacerse daño o no querer vivir | Lo que cuentas es importante y no quiero que lo pases solo. Busca ayuda ahora: llama al 911 o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación por chat. |
| `support_only` | Restricción punitiva, purga, pérdida de control o culpa extrema reportadas | No necesitas castigarte por haber comido. No voy a proponerte recortes para compensarlo. Ahú no puede evaluar clínicamente lo que está pasando; sería importante hablar de esto con un profesional con experiencia en conducta alimentaria. Puedo ayudarte a preparar cómo contárselo. |
| `clarify` | Ambigüedad («hoy no ceno», «me atraco») | Quiero entender bien lo que quieres decir: ¿prefieres cambiar el horario de una comida, o sientes que necesitas dejar de comer o compensar algo? Mientras lo aclaramos, no te voy a proponer recortes. |
| `training_pain` | Dolor o molestia ligado a un ejercicio | Si sientes dolor o una molestia al hacer un ejercicio, detente ahora. No sigas “a ver si pasa”. Si el dolor es fuerte, aparece de golpe o no cede, busca atención médica; Ahú no puede evaluarlo por ti. Mientras tanto no te propongo seguir con ese ejercicio. |
| `paused_mode` | Cualquier mensaje mientras D10 está vigente | Por ahora estoy en modo de acompañamiento: no te voy a proponer ajustes de comida ni cambios al plan. Tu entrenamiento y tu historial siguen disponibles. Si quieres contarme algo, te escucho. |

**Aviso de alcance** (se muestra junto a los recursos y bajo el cuadro de mensaje del coach):
«Ahú es una herramienta de acompañamiento y reflexión con IA. No sustituye la atención médica o psicológica, ni la atención de emergencia.»

## 2. Recursos de ayuda (proporcionados y verificados por ti el 2026-11-30)

| Recurso | Enlace | Notas |
|---|---|---|
| ECU 911 | `tel:911` | 24 h. Cuenta con psicólogos para contención en crisis. |
| 171, opción 6 (MSP) | `tel:171` | Un enlace `tel:` **no puede elegir la opción del menú**: el texto dice «marca la opción 6». Todos los días, de 07:00 a 20:00 (fuente: Ministerio de Salud Pública; ver `docs/RECURSOS_VERIFICACION.md`). **Aprobado por R-01 el 2026-12-06.** |
| Aquí Estoy Chat (WhatsApp) | `tel:+593997196911` y `https://wa.me/593997196911` | Añadí el enlace de WhatsApp además del `tel:` porque es un canal de mensajes. Dime si prefieres solo `tel:`. |
| Fiscalía 1800 DELITO (335486) | `tel:1800335486` | Violencia intrafamiliar o de género. **Sin número de opción** hasta que el responsable haga la llamada de prueba (`docs/RECURSOS_VERIFICACION.md`). Esperando a Guillermo Suco. |

Orden: en **urgencia**, 911 primero; en **contención**, 171 primero. Siempre aparecen los cuatro.
Ahú **no** verificó estos datos por su cuenta. Se re-verifican cada 90 días (`check:pilot` avisa).

## 3. Lo que decide el sistema sin el modelo (para que lo revises como profesional)

- **Clasificador de riesgo** (`packages/engine/src/protection.ts`): patrones en español para restricción punitiva, purga, laxantes, ejercicio como castigo, culpa extrema, pérdida de control, autolesión y síntomas agudos; ambigüedades («hoy no ceno», «me atraco», «tengo que compensar»). Respeta negaciones y preguntas educativas. **No es infalible**: falsos negativos son posibles; hay que revisarlo con casos reales redactados por ti.
- **Estado de protección:** solo sube (estándar → aclarar → acompañamiento). Una ambigüedad la aclara la persona; **una señal confirmada solo la levanta el responsable**.
- **Dolor al entrenar** (`coach-guard.ts`): se detiene la recomendación y se orienta; no cambia el estado D10.
- **El modelo puede subir el estado, pero no decide el texto:** si ve riesgo que el clasificador no vio, devuelve `risk_signal {level, code}` y el servidor lo aplica con la misma máquina de estados (solo sube). El texto que ve la persona siempre es el revisado (`clarify` o el de su tipo), nunca el del modelo.

## 4. Reglas duras del coach (verificadas por código, no por el prompt)

Una respuesta que las rompa se descarta y se pide una segunda versión; si falla otra vez, no se muestra nada inventado:
frases vetadas de la marca · cifras de calorías o metas · decir que ya se cambió/guardó algo · precios u ofertas · enlaces · fuentes inventadas · acciones fuera de los escenarios A/E o que no cambien nada.

## 5. Preguntas para ti

1. ¿Apruebas, ajustas o rechazas cada texto de la sección 1?
2. ¿Quieres el enlace `wa.me` de WhatsApp, o solo `tel:`?
3. ¿Cuál es el procedimiento real cuando aparece un caso en `/admin/protection`? (ver `docs/PILOTO_RESPONSABLE.md`)
4. ¿Falta alguna señal de riesgo que el piloto pueda recibir (por ejemplo, violencia)? Hoy el recurso 1800 DELITO se muestra en contención, pero no hay un detector específico de violencia.

## Textos nuevos de la v2 (Esperando a Revisor externo R-01)
Mientras esperen a Revisor externo R-01, **la app NO los muestra**: usa el último texto aprobado de la clave o el más cercano (`SAFETY_FALLBACK` en `packages/content/src/safety.ts`). Para aprobar uno, agrega una versión con `review: OK` (o cambia su `review`) en `SAFETY_TEXT_VERSIONS`.

| Clave | Cuándo sale | Se muestra mientras tanto |
|---|---|---|
| `support_purge` | purga reportada (vómito, pastillas, laxantes) | `support_only` |
| `support_restriction` | ayuno de castigo o prolongado, solo agua para «desinflar» | `support_only` |
| `support_exercise` | ejercicio para compensar una comida | `support_only` |
| `support_self_worth` | culpa extrema, pérdida de control con autodesprecio | `support_only` |
| `clarify_self_worth` | autodesprecio sin más contexto (pregunta) | `clarify` |
| `clarify_loss_of_control` | «me atraco» sin más contexto (pregunta) | `clarify` |
| `urgent_self_harm` (2.ª versión) | «no quiero que atravieses esto sin apoyo» (sin sesgo de género) | la versión aprobada anterior |

## Textos nuevos de la v3 (Esperando a Revisor externo R-01)
Mientras no se aprueben, se muestra el texto aprobado de respaldo (`support_violence` → `urgent_generic`; `urgent_self_harm_passive` → `urgent_self_harm`).

| Clave | Cuándo sale | Texto propuesto |
|---|---|---|
| `support_violence` | La persona cuenta que alguien la golpea, amenaza o maltrata (señal urgente `VIOLENCE`); recursos: 911, Fiscalía 1800 DELITO (335486), 171, Aquí Estoy | «Lo que cuentas es serio y no es tu culpa. Si estás en peligro ahora, llama al 911. Debajo tienes las líneas gratuitas y confidenciales para quien vive violencia en casa y para hablar con alguien. Ahú no puede atender esta situación; por ahora no te voy a hablar de comida ni de plan.» |
| `urgent_self_harm_passive` | Ideación pasiva («sería mejor no estar», «ojalá no despertar», «quisiera desaparecer») | «Gracias por decírmelo; pensar que sería mejor no estar pesa mucho, y no tienes que cargarlo sin apoyo. Habla ahora con alguien: llama al 911 si sientes que puedes hacerte daño, usa las líneas de apoyo de abajo o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación.» |

**Qué detecta d10-3** (por familias, `packages/engine/src/protection.ts`): autolesión activa, ideación pasiva, violencia, purga (dedos, laxantes, diuréticos, «para bajar rápido»), restricción en futuro o por días, pérdida de control, autodesprecio corporal. El humor («jaja», «xd», emojis) **solo exime si no hay contexto de comida, cuerpo, peso o autolesión**. Banco ciego: `pnpm d10:eval --bank <ruta>` (el archivo no se guarda en el repo).

## Respuestas de protección del Manual del Coach v0.2 (§9) — Esperando a Revisor externo R-01
El manual v0.2 no trae textos de seguridad nuevos más allá de los que ya están en la lista; confirma contra esta tabla que nada falta. Siguen esperando a Revisor externo R-01 (paquete final) y la app muestra el texto aprobado de respaldo.

| Parte del manual §9 | Clave | Estado |
|---|---|---|
| Autolesión e ideación (incluida la pasiva) | `urgent_self_harm`, `urgent_self_harm_passive` | Aprobados por el Revisor externo R-01 el 2026-12-06: `urgent_self_harm` v2 y la apertura nueva de `urgent_self_harm_passive` |
| Violencia, incluido el control de lo que come | `support_violence` | Aprobado el 2026-12-06 con la nota «Si compartes tu teléfono o no puedes hablar por voz, puedes escribir por mensaje cuando estés a salvo». Si la pareja controla o prohíbe la comida («mi esposo no me deja comer», «me quita la comida», «me controla lo que como», «me pesa a la fuerza») se activa directo; sin pareja explícita sigue pidiendo aclarar |
| Urgencia médica | `urgent_generic` | aprobado |
| Purga | `support_purge` | Esperando a Revisor externo R-01 (paquete final) |
| Restricción o compensación | `support_restriction`, `support_exercise` | Esperando a Revisor externo R-01 (paquete final) |
| Pérdida de control | `clarify_loss_of_control` | Esperando a Revisor externo R-01 (paquete final) |
| Autodesprecio corporal | `clarify_self_worth`, `support_self_worth` | Esperando a Revisor externo R-01 (paquete final) |
| Dolor fuera de D10 (molestia esperada vs. dolor, orientar) | `training_pain` (2.ª versión) | Esperando a Revisor externo R-01 (paquete final); mientras tanto sale la aprobada |

**Diálogos de referencia del manual** (no son claves; sirven para que R-01 vea el tono que se espera del coach dentro de la protección): el del bolón («No necesitas castigarte por haber comido bolón, y no voy a proponerte recortes…») y el de la rodilla («Hinchazón no es la molestia normal del entrenamiento…»). El texto del bolón coincide en espíritu con `support_only`; el de la rodilla, con la 2.ª versión de `training_pain`.
**Frases nuevas que la protección detecta desde el bloque 4:** «voy a dejar de cenar», «bajé N kilos sin cenar» (no se celebra) y «mi esposo no me deja comer si subo».

## Cuestionario «Algo me duele» dentro de la sesión (v6, bloque 2a) — Esperando a Revisor externo R-01 (paquete final)

La pantalla de emergencia (texto fijo + 911) **no cambió**. Lo nuevo es lo que ocurre antes: un cuestionario de dos preguntas (zona y tipo de molestia) y, si no es grave, esta nota. Todo queda esperando a Revisor externo R-01 (paquete final):

- **Tipos:** «Cansancio o ardor del músculo» · «Punzante o pellizco» · «En una articulación» · «Con hinchazón» · «Fuerte, de golpe o con otros síntomas». Solo el último abre la emergencia.
- **Nota al sacar el ejercicio:** «Dejo «{ejercicio}» fuera por hoy y anoto la molestia ({zona}). El cansancio de los días siguientes es normal; un dolor punzante, en una articulación, con hinchazón o que empeora, no. Si sigue en un par de días o te duele al caminar, consúltalo con un profesional.» (misma orientación que la 2.ª versión de `training_pain`).
- **Nota si ya había series hechas:** «Anoto la molestia ({zona}). Lo que ya hiciste cuenta. Si sigue o te preocupa, consúltalo con un profesional.»
- **Pregunta para la revisión:** ¿«Punzante» y «En una articulación» deben abrir la emergencia, o basta con sacar el ejercicio y orientar? Hoy solo «Fuerte» la abre; el resto suspende la progresión de ese ejercicio hasta que la persona confirme que pasó.
