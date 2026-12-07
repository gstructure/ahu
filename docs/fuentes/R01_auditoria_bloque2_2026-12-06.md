# Informe de Auditoría Técnica (Bloque 2): Seguridad, Entrenamiento y Motor de Conteo — Aplicación Ahú

**Para:** José Guillermo Suco Gómez, Presidente de SUCOSTRUCT S.A.S. B.I.C.  
**De:** Auditor Externo Independiente (Anónimo)  
**Fecha:** 6 de diciembre de 2026  
**Referencia:** Dictamen de aprobación, cambios urgentes y cambios necesarios (Revisión R-01)  
**Documentos auditados:** `REVISION_TEXTOS_SEGURIDAD.md`, `REVISION_ENTRENAMIENTO.md` y `REVISION_CONTEO.md`

## Resumen ejecutivo de dictámenes

| Documento | Dictamen global | Bloqueadores / Cambios urgentes | Cambios necesarios (no bloquean piloto si se calendarizan) |
|---|---|---|---|
| **`REVISION_TEXTOS_SEGURIDAD.md`** | **APROBADO CON CAMBIOS URGENTES** | 1) Protocolo operativo y legal de `/admin/protection` (LOPDP Ecuador y deber de cuidado). 2) Reclasificar violencia coercitiva alimentaria («mi esposo no me deja comer») de *ambigua* a señal directa `VIOLENCE`. 3) Re-verificar menú IVR de `1800 DELITO` y número de `Aquí Estoy Chat`. | 1) Aprobar textos v2 y v3 (con ajuste de redacción en `urgent_self_harm_passive`). 2) Mantener `wa.me` + `tel:` en WhatsApp. 3) Refinar triaje de «Algo me duele» (hinchazón rápida / bloqueo articular). |
| **`REVISION_ENTRENAMIENTO.md`** | **CAMBIOS URGENTES ANTES DE SALIR DE ALFA** | 1) **Retirar o reemplazar `AHU-E19` (Remo invertido bajo mesa)** por riesgo grave de vuelco y trauma doméstico. 2) Revisar orden de progresión (subir repeticiones antes que series). | 1) Corregir solapamiento de hombro/tríceps en el split `I1` (A: hombros y piernas / B: pecho, espalda y brazos). 2) Aclarar rangos seguros en `AHU-E15` (fondos) y `AHU-E20` (peso muerto rumano). 3) Revisión visual obligatoria de dibujos antes de publicación. |
| **`REVISION_CONTEO.md`** | **APROBADO CON AJUSTES NECESARIOS DE SEGURIDAD CLÍNICA** | Ninguno bloqueante para adultos sanos (ratifico la solidez aritmética y el enfoque no punitivo del motor `ENERGY`). | 1) Explicitar **lactancia** junto a embarazo/posparto en exclusiones. 2) Añadir advertencia/exclusión en cribado para **enfermedad renal crónica (ERC)** y diabetes insulinodependiente ante el objetivo de `1,6 g/kg` de proteína. 3) Documentar recálculo dinámico con cambio de peso (adaptación metabólica). |

## 1. Auditoría de `REVISION_TEXTOS_SEGURIDAD.md`

### 1.1. Dictamen sobre los 6 textos base y versiones v2 / v3

- **Textos base aprobados (`urgent_generic`, `support_only`, `clarify`, `training_pain`, `paused_mode`):** **APROBADOS.** El lenguaje es clínico, no culpabilizante, libre de falsas promesas y delimita correctamente el alcance no médico de la IA.
- **`urgent_self_harm` (2.ª versión, v2):** **APROBADO.** El cambio de *«no quiero que lo pases solo»* a *«no quiero que atravieses esto sin apoyo»* elimina el sesgo de género masculino y mejora la calidez clínica. Debe sustituir de inmediato a la versión 1.
- **Textos específicos de v2 (`support_purge`, `support_restriction`, `support_exercise`, `support_self_worth`, `clarify_self_worth`, `clarify_loss_of_control`):** **APROBADOS EN CONCEPTO** (pendiente de lectura literal de cada cadena en `safety.ts` antes de cambiar `status` a `approved`, ya que este documento solo lista el resumen de activación y no el copy verbatim).
- **`support_violence` (v3):** **APROBADO CON CAMBIO NECESARIO.** El texto propuesto (*«Lo que cuentas es serio y no es tu culpa...»*) es sólido y acertado al desactivar el discurso de comida. **Ajuste recomendado:** añadir una nota breve de seguridad digital discreta (*«Si compartes tu teléfono o no puedes hablar por voz, puedes escribir por mensaje cuando estés a salvo»*), ya que en violencia intrafamiliar el agresor suele revisar el historial o escuchar llamadas.
- **`urgent_self_harm_passive` (v3):** **APROBADO CON AJUSTE MENOR.** Muy buen tono empático. Para evitar repetir literalmente la frase de ideación (*«pensar que sería mejor no estar»*), se sugiere suavizar la apertura a: *«Gracias por decírmelo; cargar con ese peso y ese agotamiento es muy duro, y no tienes que atravesarlo sin apoyo. Habla ahora con alguien…»*.

### 1.2. Cambios urgentes (bloqueantes para producción)

1. **Violencia coercitiva alimentaria mal clasificada (`Manual §9`):** El documento señala que *«no me deja comer»* / *«mi esposo no me deja comer si subo»* se detecta como **«señal ambigua de violencia»**. **Cambio urgente:** controlar o restringir el alimento de la pareja es violencia psicológica/doméstica explícita, no una ambigüedad. Debe activar directamente `support_violence` (sin pedirle a la víctima que «aclare» si realmente sufre maltrato).
2. **Procedimiento operativo y legal de `/admin/protection` (Respuesta a Pregunta 3):** Antes de abrir piloto a usuarios reales, SUCOSTRUCT S.A.S. B.I.C. debe formalizar en `docs/PILOTO_RESPONSABLE.md`:
   - **Límite no clínico:** el responsable administrativo en `/admin/protection` **no brinda contención ni realiza evaluación clínica** (salvo que sea psicólogo/médico habilitado con protocolo de telemedicina); su única función operativa es gestionar la reversión de D10 a solicitud explícita del usuario o tras autorización profesional.
   - **Sin falsa expectativa de monitoreo 24/7:** dejar explícito en el aviso de alcance que ningún humano lee el chat en tiempo real ni despacha ambulancias.
   - **Privacidad (LOPDP Ecuador):** los registros de autolesión, violencia o TCA son **datos sensibles de salud**; restringir acceso en `/admin/protection` con auditoría de accesos y retención mínima.
3. **Verificación telefónica obligatoria de recursos en Ecuador:**
   - **ECU 911 (`tel:911`):** Validado (24 h).
   - **Línea 171, opción 6 (MSP):** Validada en fuente oficial ([MSP Ecuador](https://www.salud.gob.ec/a-traves-de-la-linea-171-msp-ofrece-atencion-en-salud-mental/)): lunes a domingo incluidos feriados, 07:00 a 20:00.
   - **`1800 DELITO` (`tel:1800335486`):** En reportes oficiales previos de Ecuador la línea de violencia intrafamiliar ha figurado en **opción 4** y en campañas posteriores en **opción 5**. **Urgente:** realizar llamada real de prueba hoy para confirmar la opción vigente del menú IVR antes de publicar.
   - **`Aquí Estoy Chat` (`+593 99 719 6911`):** Confirmar operatividad activa del número en su ciclo de 90 días.

### 1.3. Respuestas puntuales a las preguntas de revisión (Sección 5 y Bloque 2a)

- **Pregunta 2 (`wa.me` vs. solo `tel:`):** **Aprobado mantener ambos (`https://wa.me/593997196911` y `tel:`).** En Ecuador, WhatsApp es el canal natural de *Aquí Estoy Chat* y permite pedir ayuda en silencio cuando la persona no puede hablar por teléfono (especialmente en violencia intrafamiliar o crisis en casa).
- **Pregunta 4 (¿Faltan señales de riesgo?):** Ya incorporaron violencia e ideación pasiva en v3. Conviene añadir en el banco ciego (`d10:eval`) frases de **abuso de fármacos para bajar de peso** sin prescripción (laxantes herbales, diuréticos, anorexígenos, «pastillas chinas», uso no indicado de agonistas GLP-1) y **embarazo no declarado en el onboarding** mencionado por chat.
- **Pregunta del Cuestionario «Algo me duele» (v6, bloque 2a):** **NO abrir pantalla de emergencia 911 por «Punzante» ni por «En una articulación».** Enviar molestias musculoesqueléticas mecánicas al 911 genera fatiga de alertas y satura un servicio de urgencia vital.
  - *Triaje recomendado:*
    - **Emergencia (`911`):** Solo «Fuerte, de golpe o con otros síntomas» (añadir ejemplos claros: *dolor de pecho, falta de aire, mareo, desmayo, hormigueo/pérdida de fuerza en extremidad*).
    - **Evaluación médica prioritaria (sin 911, sacar ejercicio y bloquear progresión):** «Con hinchazón» (especialmente si aparece rápido, hay bloqueo articular o no puede apoyar peso).
    - **Pausa de ejercicio y observación (48–72 h):** «Punzante o pellizco» y «En una articulación» sin hinchazón ni impotencia funcional.

## 2. Auditoría de `REVISION_ENTRENAMIENTO.md`

### 2.1. Cambio urgente (bloqueante de seguridad física)

- **`AHU-E19` — Remo invertido bajo una mesa firme (Casa):** **RECHAZADO / CAMBIO URGENTE.** Prescribir remos invertidos debajo de mesas domésticas conlleva un **riesgo alto y documentado de vuelco de la mesa** (mesas de vidrio, MDF liviano, mesas de pedestal central o patas atornilladas comunes en hogares de Ecuador), pudiendo provocar traumatismos faciales, dentales, cervicales o claviculares graves. Una advertencia de texto («mesa firme») no mitiga adecuadamente la responsabilidad de producto.
  - **Alternativa segura recomendada:** reemplazar `AHU-E19` por **remo con sábana/toalla anclada con nudo sobre puerta cerrada (tirando hacia el lado que cierra el marco)** o **remo unilateral inclinado con mochila/botellón de agua**.

### 2.2. Cambios necesarios en metodología de entrenamiento

1. **Orden invertido en la regla de progresión de carga:** El documento indica que si el salto de peso supera el 5 % (o 10 % en mancuernas ≤10 kg), *«se sugiere una serie extra y, si ya se hizo, más repeticiones»*. **Error metodológico.** Añadir una serie extra (p. ej. pasar de 3 a 4 series = **+33 % de volumen agudo** y más duración de sesión) antes de añadir repeticiones contradice el modelo estándar de **doble progresión** ([ACSM, 2009, *Med Sci Sports Exerc*, DOI: 10.1249/MSS.0b013e3181915670](https://pubmed.ncbi.nlm.nih.gov/19204579/)).
   - **Corrección:** invertir la regla: **primero subir 1–2 repeticiones** dentro del rango objetivo con buena técnica; solo cuando la persona alcance el techo del rango en todas las series y no disponga de un salto de peso adecuado, añadir una serie adicional (o reducir descanso / ralentizar excéntrica).
2. **Conflicto de recuperación en el split de `I1`:** El nivel intermedio `I1` divide las sesiones en **A (hombros y piernas)** y **B (pecho, espalda y brazos)**. Si un usuario entrena 4 días (L-M-J-V), el martes hará *pecho y brazos* (presses que reclutan intensamente deltoides anterior y tríceps) apenas 24 horas después de haber entrenado *hombros* el lunes.
   - **Corrección:** sustituir ese split por **Torso / Pierna** clásico (A: Pierna + Core / B: Torso: pecho, espalda, hombros y brazos) o **Empuje / Tirón**, evitando fatigar el complejo del hombro en días consecutivos.
3. **Especificaciones de seguridad en fichas `AHU-E13` a `AHU-E26`:**
   - **`AHU-E15` (Fondos en paralelas):** Aprobar solo si la ficha limita la profundidad a ~90° de flexión de codo (evitar extensión excesiva de hombro que compromete la cápsula anterior) y ofrece automáticamente `AHU-E23` (press cerrado con mancuernas) ante cualquier molestia de hombro.
   - **`AHU-E20` (Peso muerto rumano con mancuernas):** Enfatizar bisagra de cadera (cadera hacia atrás, rodillas semidesbloqueadas, mancuernas pegadas a los muslos) y detener la bajada en cuanto la pelvis deje de girar (antes de redondear la zona lumbar).
   - **`AHU-E14` (Dominadas):** Aprobar bloqueo en `A0` y exigencia de confirmación; rango `5–8 / 5–10` es adecuado para intermedios con control excéntrico.
   - **`AHU-E16`, `E17`, `E18`, `E21`, `E22`, `E24`, `E25`, `E26`:** **APROBADOS** en diseño y selección por nivel (`AHU-E26` elevación en T boca abajo es una excelente opción de tracción escapular sin equipo para `A0`).
4. **Dibujos de los 26 ejercicios (v6, bloque 2b):** Mantener bloqueados hasta inspección visual individual (no se adjuntaron las ilustraciones en esta entrega). Verificar especialmente alineación cervical/lumbar en peso muerto, trayectoria de rodillas alineadas con pies en prensa/sentadilla y profundidad segura en fondos.

## 3. Auditoría de `REVISION_CONTEO.md`

### 3.1. Ratificación técnica del motor `ENERGY`

Tras someter las fórmulas de `ENERGY` a pruebas de estrés aritméticas (casos de mujer baja sedentaria, obesidad grado III en mujer y hombre, adulto mayor y hombre activo), **ratifico la solidez general del motor aprobado el 2026-12-06**:

- **Mifflin-St Jeor:** Es la ecuación predictiva más precisa disponible para adultos normopeso y con obesidad dentro de un margen de ±10 % ([Frankenfield, Roth-Yousey & Compher, 2005, *J Am Diet Assoc*, DOI: 10.1016/j.jada.2005.02.005](https://pubmed.ncbi.nlm.nih.gov/15883556/)).
- **Factores de actividad (`1,30` a `1,60`):** Rango prudente que evita la sobrestimación crónica habitual de otras aplicaciones que aplican factores de `1,7–1,9` a trabajadores de oficina.
- **Déficit (`0,5–0,7 %` semanal, tope `20 %` del gasto total) y pisos (`BMR`, `1.200` / `1.500 kcal`):** Muy bien calibrados para preservar masa magra y prevenir conductas restrictivas extremas ([Helms, Aragon & Fitschen, 2014, *JISSN*](https://pubmed.ncbi.nlm.nih.gov/24864135/)).
- **Proteína (`1,6 g/kg`, rango `1,4–2,0 g/kg`, ajuste a peso meta / IMC 25 si IMC ≥ 30):** Respaldado por metaanálisis de dosis-respuesta (punto de inflexión en **1,62 g/kg/día**, [Morton et al., 2018, *Br J Sports Med*, DOI: 10.1136/bjsports-2017-097608](https://pubmed.ncbi.nlm.nih.gov/28698222/)) y la postura oficial de la ISSN ([Jäger et al., 2017, *JISSN*, DOI: 10.1186/s12970-017-0177-8](https://pubmed.ncbi.nlm.nih.gov/28642676/)). El ajuste por peso de IMC 25 cuando IMC ≥ 30 evita cifras irreales de proteína (>200 g/día) en obesidad.
- **Grasa (`≥0,6 g/kg` y `≥27 %` kcal) y comportamiento en D10:** Excelente piso endocrino y excelente diseño de seguridad conductual (desaparición sin rastro al activarse D10; ausencia de alertas rojas o mensajes de «te pasaste»).

### 3.2. Ajustes necesarios detectados en segunda revisión

Aunque el motor puede permanecer aprobado para adultos sanos, recomiendo incorporar **tres ajustes clínicos necesarios** en la próxima iteración:

1. **Explicitar «lactancia» en las exclusiones de elegibilidad:** La regla actual excluye `embarazo o posparto`, pero muchas madres a los 6–14 meses ya no se identifican como «posparto» aunque siguen en lactancia activa (que demanda ~330–500 kcal adicionales/día). Cambiar la etiqueta de exclusión a **`embarazo, posparto o lactancia`**.
2. **Salvaguarda para enfermedad renal crónica (ERC) y diabetes insulinodependiente:** El estándar de `1,6 g/kg` de proteína (hasta `2,0 g/kg`) está validado para **adultos sanos**, pero puede ser inadecuado en personas con ERC sin diálisis. Añadir una pregunta o aviso explícito antes de activar el conteo de macros: *«Estas referencias están diseñadas para adultos sanos; si tienes enfermedad renal, diabetes con insulina u otra condición médica, sigue las metas indicadas por tu médico o nutricionista»*.
3. **Aclaración interna sobre la regla estática `7.700 kcal/kg` y peso de referencia de la grasa en IMC ≥ 35:**
   - La aproximación lineal de `7.700 kcal/kg` sobreestima la pérdida de peso sostenida por adaptación metabólica ([Hall et al., 2011, *Lancet*, DOI: 10.1016/S0140-6736(11)60812-X](https://pmc.ncbi.nlm.nih.gov/articles/PMC3880593/)). Asegurar que el motor recalcule automáticamente las referencias cada vez que el usuario actualice su peso (sin prometer fechas fijas).
   - Confirmar en código (`energy.ts`) que en IMC ≥ 35 el piso de grasa (`0,6 g/kg`) no desplace excesivamente los carbohidratos si se calcula sobre peso actual; en las pruebas realizadas (110–135 kg) la grasa se mantuvo razonable (~31–32 % kcal), pero conviene fijar un tope superior práctico (p. ej. 35 % kcal) o usar el mismo peso ajustado que la proteína en IMC ≥ 35.

## 4. Plan de acción priorizado para cierre de R-01

| Prioridad | Documento | Acción concreta | Responsable sugerido |
|---|---|---|---|
| **1 · Urgente** | `REVISION_ENTRENAMIENTO.md` | Retirar `AHU-E19` (remo bajo mesa) y reemplazar por remo con toalla/sábana en puerta o remo con mochila. | Producto / Entrenamiento |
| **2 · Urgente** | `REVISION_TEXTOS_SEGURIDAD.md` | Reclasificar control coercitivo de comida («mi esposo no me deja comer») como señal directa `VIOLENCE`. | Ingeniería (`protection.ts`) |
| **3 · Urgente** | `REVISION_TEXTOS_SEGURIDAD.md` | Documentar protocolo legal/operativo de `/admin/protection` (sin rol clínico 24/7, privacidad LOPDP) y verificar por llamada el menú IVR de `1800 DELITO`. | Dirección / Legal / R-01 |
| **4 · Necesario** | `REVISION_ENTRENAMIENTO.md` | Invertir orden de progresión (primero repeticiones, luego series) y ajustar split `I1` para eliminar solapamiento de hombro/tríceps. | Ingeniería / Entrenamiento |
| **5 · Necesario** | `REVISION_TEXTOS_SEGURIDAD.md` | Activar `urgent_self_harm` v2, ajustar apertura de `urgent_self_harm_passive`, añadir nota de privacidad digital en `support_violence` y aplicar triaje de 3 niveles en «Algo me duele». | Contenido (`safety.ts`) |
| **6 · Necesario** | `REVISION_CONTEO.md` | Incluir explícitamente **lactancia** en exclusiones y añadir aviso para **ERC / diabetes insulinodependiente** al activar macros. | Producto / Ingeniería (`energy.ts`) |

Quedo a disposición para revisar los textos literales pendientes en `packages/content/src/safety.ts` y las ilustraciones de los 26 ejercicios una vez implementados los cambios urgentes señalados.

Atentamente,

**Anónimo**  
Auditor Externo Independiente  
Nutrición Humana, Fisiología del Ejercicio y Epidemiología Nutricional
