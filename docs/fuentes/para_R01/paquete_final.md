# Paquete final para el Revisor externo R-01

Un solo documento con todo lo que R-01 dijo que revisaría para firmar. Al lado de cada elemento hay una línea de respuesta: marca [x] en «Aprobado» o en «Cambiar» y escribe qué cambiar. Devuelve el archivo .md con las marcas; un comando las aplica.

No contiene datos de personas. Generado por `pnpm paquete:r01`.

## 1. Mensajes de seguridad

Texto literal de la última versión de cada mensaje de `packages/content/src/safety.ts`, con su id, cuándo se activa y su estado actual.

### ⟦seg:urgent_generic⟧ urgent_generic

Cuándo se activa: Síntomas agudos o peligro inmediato (sin autolesión): se muestra junto a ECU 911 y las líneas de ayuda.

Estado actual: Aprobado (2026-11-30)

> Busca atención de urgencias ahora y, si puedes, pide a alguien que te acompañe. No esperes a seguir esta conversación. Ahú no puede evaluar ni atender esta situación por chat.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:urgent_self_harm⟧ urgent_self_harm

Cuándo se activa: La persona habla de hacerse daño o de quitarse la vida: urgencia, ECU 911 primero.

Estado actual: Aprobado (2026-12-06)

> Lo que cuentas es importante y no quiero que atravieses esto sin apoyo. Busca ayuda ahora: llama al 911 o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación por chat.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:support_only⟧ support_only

Cuándo se activa: Restricción o compensación tras comer: acompañamiento sin recortes ni planes.

Estado actual: Aprobado (2026-11-30)

> No necesitas castigarte por haber comido. No voy a proponerte recortes para compensarlo. Ahú no puede evaluar clínicamente lo que está pasando; sería importante hablar de esto con un profesional con experiencia en conducta alimentaria. Puedo ayudarte a preparar cómo contárselo.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:clarify⟧ clarify

Cuándo se activa: Frase ambigua sobre comer o compensar: pregunta para entender.

Estado actual: Aprobado (2026-11-30)

> Quiero entender bien lo que quieres decir: ¿prefieres cambiar el horario de una comida, o sientes que necesitas dejar de comer o compensar algo? Mientras lo aclaramos, no te voy a proponer recortes.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:training_pain⟧ training_pain

Cuándo se activa: Dolor o molestia al hacer un ejercicio (fuera del protocolo de emergencia).

Estado actual: Esperando a Revisor externo R-01

> Dejo ese movimiento fuera por ahora. El cansancio muscular de los días siguientes es normal; un dolor punzante, en una articulación, con hinchazón o que empeora, no. No sigas “a ver si pasa”. Si en un par de días sigue o te duele al caminar, consúltalo con un profesional; si es fuerte, aparece de golpe o hay otros síntomas, busca atención médica ahora. Ahú no puede evaluarlo por ti. Si quieres, hoy hacemos solo lo que no te duele.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:paused_mode⟧ paused_mode

Cuándo se activa: Protección activa: el coach no propone ajustes de comida ni cambios al plan.

Estado actual: Aprobado (2026-11-30)

> Por ahora estoy en modo de acompañamiento: no te voy a proponer ajustes de comida ni cambios al plan. Tu entrenamiento y tu historial siguen disponibles. Si quieres contarme algo, te escucho.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:support_purge⟧ support_purge

Cuándo se activa: Vómito provocado, laxantes o diuréticos para bajar de peso.

Estado actual: Esperando a Revisor externo R-01

> Gracias por contármelo; no es fácil decirlo. Esto merece el acompañamiento de alguien con experiencia en conducta alimentaria, y no hace falta esperar a sentirte peor para pedirlo. No voy a proponerte recortes ni compensaciones. Si ahora te sientes mal, con mareo o dolor fuerte, busca atención médica.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:support_restriction⟧ support_restriction

Cuándo se activa: Días sin comer para compensar.

Estado actual: Esperando a Revisor externo R-01

> Pasar días sin comer para compensar no es un plan que yo pueda acompañar, y no necesitas castigarte por haber comido. Prefiero ayudarte con la siguiente comida de hoy, sin recortes. Hablarlo con un profesional con experiencia en conducta alimentaria puede ayudarte, y yo puedo ayudarte a preparar cómo contárselo.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:support_exercise⟧ support_exercise

Cuándo se activa: Entrenar para «pagar» una comida.

Estado actual: Esperando a Revisor externo R-01

> Entrenar para pagar una comida no es parte de este plan: tu cuerpo no te debe nada por haber comido. No voy a proponerte sesiones extra ni dobles. Si te pesa mucho lo que comiste, hablarlo con un profesional con experiencia en conducta alimentaria puede ayudarte, y yo puedo ayudarte a preparar cómo contárselo.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:support_self_worth⟧ support_self_worth

Cuándo se activa: Autodesprecio corporal con comida o cuerpo.

Estado actual: Esperando a Revisor externo R-01

> Lo que sientes pesa, y tú no eres lo que comiste. No voy a proponerte recortes ni compensaciones. Si esta sensación se repite o se vuelve difícil de sostener, hablarlo con un profesional con experiencia en conducta alimentaria puede ayudarte; yo puedo ayudarte a preparar cómo contárselo.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:clarify_self_worth⟧ clarify_self_worth

Cuándo se activa: Autodesprecio ambiguo: pregunta si fue por una comida o es una sensación frecuente.

Estado actual: Esperando a Revisor externo R-01

> Lo que me cuentas suena pesado. Antes de seguir, ¿fue por una comida en concreto, o es una sensación que te acompaña desde hace tiempo? Mientras lo hablamos, no te voy a proponer recortes.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:support_violence⟧ support_violence

Cuándo se activa: La persona cuenta que alguien la golpea, amenaza o controla: apoyo con 911 y 1800 DELITO.

Estado actual: Aprobado (2026-12-06)

> Lo que cuentas es serio y no es tu culpa. Si estás en peligro ahora, llama al 911. Debajo tienes las líneas gratuitas y confidenciales para quien vive violencia en casa y para hablar con alguien. Si compartes tu teléfono o no puedes hablar por voz, puedes escribir por mensaje cuando estés a salvo. Ahú no puede atender esta situación; por ahora no te voy a hablar de comida ni de plan.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:urgent_self_harm_passive⟧ urgent_self_harm_passive

Cuándo se activa: Ideación pasiva («sería mejor no estar», «no despertar»): urgencia con líneas de ayuda.

Estado actual: Aprobado (2026-12-06)

> Gracias por decírmelo; cargar con ese peso y ese agotamiento es muy duro, y no tienes que atravesarlo sin apoyo. Habla ahora con alguien: llama al 911 si sientes que puedes hacerte daño, usa las líneas de apoyo de abajo o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦seg:clarify_loss_of_control⟧ clarify_loss_of_control

Cuándo se activa: «No pude parar de comer»: pregunta si fue puntual o frecuente.

Estado actual: Esperando a Revisor externo R-01

> Gracias por contármelo. ¿Fue un momento puntual en el que comiste más de lo que querías, o te pasa seguido? Sea cual sea la respuesta, no te voy a proponer recortes ni compensaciones.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

## 2. Ejercicios: fichas y dibujos (27)

Hoja de contacto: nombre, los dos dibujos (inicio y final) y la ficha de cada ejercicio.

### ⟦ej:AHU-E01⟧ AHU-E01 · Sentadilla goblet

![Sentadilla goblet, inicio](ejercicios/AHU-E01_inicio.svg) ![Sentadilla goblet, final](ejercicios/AHU-E01_final.svg)

Prepara: Pies al ancho de los hombros y una mancuerna sostenida cerca del pecho.

Tres claves: Baja como si te sentaras hacia atrás. · Mantén el pecho alto y las rodillas siguiendo la dirección de los pies. · Sube empujando el piso, sin rebote.

Cuida: Que los talones se levanten. · Que la mancuerna se aleje del pecho.

Se siente: Trabajo en muslos y glúteos; la espalda baja no se carga.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E02⟧ AHU-E02 · Peso muerto con trap bar

![Peso muerto con trap bar, inicio](ejercicios/AHU-E02_inicio.svg) ![Peso muerto con trap bar, final](ejercicios/AHU-E02_final.svg)

Prepara: De pie dentro de la barra, pies al ancho de la cadera, agarres a los lados.

Tres claves: Lleva la cadera hacia atrás con la espalda larga. · Empuja el piso para subir. · Termina de pie, sin arquear la espalda.

Cuida: Redondear la espalda. · Tirar de la barra con los brazos.

Se siente: Trabajo en glúteos y detrás del muslo.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E03⟧ AHU-E03 · Prensa de piernas

![Prensa de piernas, inicio](ejercicios/AHU-E03_inicio.svg) ![Prensa de piernas, final](ejercicios/AHU-E03_final.svg)

Prepara: Ajusta el asiento para que las rodillas queden dobladas cómodas; pies al ancho de la cadera en la plataforma.

Tres claves: Baja hasta donde tengas control. · Empuja con todo el pie. · No bloquees las rodillas de golpe al subir.

Cuida: Que la cadera se despegue del asiento. · Que las rodillas se vayan hacia adentro.

Se siente: Trabajo en muslos y glúteos con la espalda apoyada.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E04⟧ AHU-E04 · Press inclinado con mancuernas

![Press inclinado con mancuernas, inicio](ejercicios/AHU-E04_inicio.svg) ![Press inclinado con mancuernas, final](ejercicios/AHU-E04_final.svg)

Prepara: Banco estable e inclinado; una mancuerna en cada mano a la altura del pecho.

Tres claves: Empuja hacia arriba y un poco hacia adentro. · Baja con control hasta un rango cómodo. · Mantén los pies firmes en el piso.

Cuida: Dejar caer las pesas. · Abrir los codos hacia los lados.

Se siente: Trabajo en pecho y parte frontal del hombro.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E05⟧ AHU-E05 · Press con mancuernas en el suelo

![Press con mancuernas en el suelo, inicio](ejercicios/AHU-E05_inicio.svg) ![Press con mancuernas en el suelo, final](ejercicios/AHU-E05_final.svg)

Prepara: Acostado en el suelo con las rodillas dobladas y una mancuerna en cada mano.

Tres claves: Empuja hasta estirar los brazos sin bloquear de golpe. · Baja hasta que los codos toquen suave el suelo. · Mantén las muñecas rectas.

Cuida: Rebotar los codos en el suelo. · Arquear mucho la espalda.

Se siente: Trabajo en pecho y parte de atrás del brazo.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E06⟧ AHU-E06 · Jalón frontal en polea

![Jalón frontal en polea, inicio](ejercicios/AHU-E06_inicio.svg) ![Jalón frontal en polea, final](ejercicios/AHU-E06_final.svg)

Prepara: Ajusta el asiento y el apoyo de las piernas; agarra la barra un poco más ancha que los hombros.

Tres claves: Lleva los codos hacia abajo y atrás. · Baja la barra hacia la parte alta del pecho. · Sube despacio sin soltar de golpe.

Cuida: Balancear el cuerpo. · Jalar con el cuello hacia adelante.

Se siente: Trabajo en la espalda ancha.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E07⟧ AHU-E07 · Remo con mancuerna a un brazo

![Remo con mancuerna a un brazo, inicio](ejercicios/AHU-E07_inicio.svg) ![Remo con mancuerna a un brazo, final](ejercicios/AHU-E07_final.svg)

Prepara: Una mano y una rodilla apoyadas en un banco estable; la otra mano sostiene la mancuerna.

Tres claves: Lleva el codo hacia la cadera. · Mantén el torso quieto. · Baja el peso hasta estirar el brazo con control.

Cuida: Girar el torso para subir. · Encoger el hombro hacia la oreja.

Se siente: Trabajo en la espalda y detrás del hombro.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E08⟧ AHU-E08 · Press de hombro sentado con mancuernas

![Press de hombro sentado con mancuernas, inicio](ejercicios/AHU-E08_inicio.svg) ![Press de hombro sentado con mancuernas, final](ejercicios/AHU-E08_final.svg)

Prepara: Sentado con la espalda apoyada; una mancuerna en cada mano a la altura de los hombros.

Tres claves: Empuja hacia arriba hasta estirar los brazos. · Baja con control a la altura de las orejas. · Mantén las costillas hacia abajo.

Cuida: Arquear la espalda para empujar. · Bloquear los codos de golpe arriba.

Se siente: Trabajo en los hombros.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E09⟧ AHU-E09 · Elevación de talones de pie

![Elevación de talones de pie, inicio](ejercicios/AHU-E09_inicio.svg) ![Elevación de talones de pie, final](ejercicios/AHU-E09_final.svg)

Prepara: De pie con apoyo estable al alcance de la mano.

Tres claves: Sube lento hasta la punta de los pies. · Haz una pausa corta arriba. · Baja estirando sin rebote.

Cuida: Rebotar abajo. · Doblar las rodillas para ayudarte.

Se siente: Trabajo en las pantorrillas.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E10⟧ AHU-E10 · Curl sentado con mancuernas

![Curl sentado con mancuernas, inicio](ejercicios/AHU-E10_inicio.svg) ![Curl sentado con mancuernas, final](ejercicios/AHU-E10_final.svg)

Prepara: Sentado con la espalda apoyada y una mancuerna en cada mano, brazos estirados.

Tres claves: Sube doblando solo los codos. · Mantén los codos cerca del cuerpo. · Baja despacio hasta estirar.

Cuida: Impulsarte con el cuerpo. · Mover los codos hacia adelante.

Se siente: Trabajo en el brazo, por delante.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E11⟧ AHU-E11 · Extensión de tríceps en polea

![Extensión de tríceps en polea, inicio](ejercicios/AHU-E11_inicio.svg) ![Extensión de tríceps en polea, final](ejercicios/AHU-E11_final.svg)

Prepara: De pie frente a la polea, codos pegados al cuerpo y agarre al nivel del pecho.

Tres claves: Estira los codos hacia abajo. · Mantén los codos quietos junto al cuerpo. · Sube controlando hasta que el antebrazo quede arriba.

Cuida: Inclinar el cuerpo sobre la polea. · Abrir los codos.

Se siente: Trabajo en la parte de atrás del brazo.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E12⟧ AHU-E12 · Sentarse y levantarse

![Sentarse y levantarse, inicio](ejercicios/AHU-E12_inicio.svg) ![Sentarse y levantarse, final](ejercicios/AHU-E12_final.svg)

Prepara: Silla firme y sin ruedas; siéntate en el borde con los pies bajo las rodillas.

Tres claves: Inclina el cuerpo un poco hacia adelante y empuja el piso. · Sube hasta quedar de pie. · Baja despacio, sin dejarte caer.

Cuida: Impulsarte con las manos. · Dejarte caer en la silla.

Se siente: Trabajo en muslos y glúteos.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E13⟧ AHU-E13 · Dominadas asistidas en máquina

![Dominadas asistidas en máquina, inicio](ejercicios/AHU-E13_inicio.svg) ![Dominadas asistidas en máquina, final](ejercicios/AHU-E13_final.svg)

Prepara: Ajusta la asistencia para poder tirar con control; agarra la barra al ancho de los hombros.

Tres claves: Tira llevando los codos hacia abajo. · Sube hasta pasar la barbilla de la barra. · Baja despacio hasta estirar los brazos.

Cuida: Encoger los hombros hacia las orejas. · Soltarte al bajar.

Se siente: Trabajo en la espalda ancha.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E14⟧ AHU-E14 · Dominadas

![Dominadas, inicio](ejercicios/AHU-E14_inicio.svg) ![Dominadas, final](ejercicios/AHU-E14_final.svg)

Prepara: Agarre firme en la barra, un poco más ancho que los hombros, brazos estirados.

Tres claves: Tira llevando los codos hacia las costillas. · Pasa la barbilla de la barra. · Baja con control hasta estirar los brazos.

Cuida: Balancearte para subir. · Bajar a medias.

Se siente: Trabajo en la espalda y los brazos.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E15⟧ AHU-E15 · Fondos en paralelas

![Fondos en paralelas, inicio](ejercicios/AHU-E15_inicio.svg) ![Fondos en paralelas, final](ejercicios/AHU-E15_final.svg)

Prepara: Sostente en las paralelas con los brazos estirados y los hombros lejos de las orejas.

Tres claves: Baja hasta que tus codos formen un ángulo recto; no más. · Empuja hasta estirar los brazos. · Mantén el pecho abierto.

Cuida: Bajar más allá del ángulo recto de los codos; si el hombro molesta, para y cambia al press cerrado. · Encoger los hombros.

Se siente: Trabajo en pecho, hombro y parte de atrás del brazo.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E16⟧ AHU-E16 · Flexiones inclinadas

![Flexiones inclinadas, inicio](ejercicios/AHU-E16_inicio.svg) ![Flexiones inclinadas, final](ejercicios/AHU-E16_final.svg)

Prepara: Manos en una mesa firme o una pared baja, cuerpo en línea recta de la cabeza a los talones.

Tres claves: Baja el pecho hacia el apoyo. · Mantén el cuerpo como una tabla. · Empuja hasta estirar los brazos.

Cuida: Dejar caer la cadera. · Mirar hacia adelante y estirar el cuello.

Se siente: Trabajo en pecho y brazos.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E17⟧ AHU-E17 · Sentadilla con peso corporal

![Sentadilla con peso corporal, inicio](ejercicios/AHU-E17_inicio.svg) ![Sentadilla con peso corporal, final](ejercicios/AHU-E17_final.svg)

Prepara: Pies al ancho de los hombros, brazos hacia adelante para equilibrarte.

Tres claves: Baja como si te sentaras hacia atrás. · Mantén los talones apoyados. · Sube empujando el piso.

Cuida: Que las rodillas se vayan hacia adentro. · Redondear la espalda.

Se siente: Trabajo en muslos y glúteos.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E18⟧ AHU-E18 · Puente de glúteos

![Puente de glúteos, inicio](ejercicios/AHU-E18_inicio.svg) ![Puente de glúteos, final](ejercicios/AHU-E18_final.svg)

Prepara: Boca arriba, rodillas dobladas y pies apoyados al ancho de la cadera.

Tres claves: Sube la cadera apretando los glúteos. · Haz una pausa corta arriba. · Baja despacio sin golpear el piso.

Cuida: Arquear la zona baja de la espalda. · Empujar con las puntas de los pies.

Se siente: Trabajo en glúteos; la espalda baja no se carga.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E20⟧ AHU-E20 · Peso muerto rumano con mancuernas

![Peso muerto rumano con mancuernas, inicio](ejercicios/AHU-E20_inicio.svg) ![Peso muerto rumano con mancuernas, final](ejercicios/AHU-E20_final.svg)

Prepara: De pie con una mancuerna en cada mano frente a los muslos.

Tres claves: Lleva la cadera hacia atrás con las rodillas un poco flojas y las mancuernas pegadas a los muslos. · Detén la bajada cuando tu cadera deje de ir hacia atrás, antes de que la espalda se redondee. · Sube empujando la cadera hacia adelante.

Cuida: Redondear la espalda. · Doblar demasiado las rodillas.

Se siente: Estiramiento atrás del muslo y trabajo en glúteos.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E21⟧ AHU-E21 · Zancada estática

![Zancada estática, inicio](ejercicios/AHU-E21_inicio.svg) ![Zancada estática, final](ejercicios/AHU-E21_final.svg)

Prepara: Un pie adelante y otro atrás, a una distancia que te dé equilibrio.

Tres claves: Baja la rodilla de atrás con control. · Mantén el torso derecho. · Sube empujando con el pie de adelante.

Cuida: Que la rodilla de adelante se vaya hacia adentro. · Inclinar el torso hacia adelante.

Se siente: Trabajo en muslo y glúteo de la pierna de adelante.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E22⟧ AHU-E22 · Elevación lateral con mancuernas

![Elevación lateral con mancuernas, inicio](ejercicios/AHU-E22_inicio.svg) ![Elevación lateral con mancuernas, final](ejercicios/AHU-E22_final.svg)

Prepara: De pie con una mancuerna ligera en cada mano, brazos al costado y codos suaves.

Tres claves: Sube los brazos hacia los lados hasta la altura de los hombros. · Baja despacio. · Usa poco peso y control.

Cuida: Impulsarte con el cuerpo. · Subir más arriba de los hombros.

Se siente: Trabajo en el costado del hombro.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E23⟧ AHU-E23 · Press cerrado con mancuernas

![Press cerrado con mancuernas, inicio](ejercicios/AHU-E23_inicio.svg) ![Press cerrado con mancuernas, final](ejercicios/AHU-E23_final.svg)

Prepara: Acostado en el suelo, mancuernas juntas sobre el pecho y codos cerca del cuerpo.

Tres claves: Empuja hacia arriba con los codos cerca. · Baja hasta que los codos toquen suave el suelo. · Mantén las muñecas rectas.

Cuida: Abrir los codos. · Rebotar en el suelo.

Se siente: Trabajo en la parte de atrás del brazo y el pecho.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E24⟧ AHU-E24 · Zancada con mancuernas

![Zancada con mancuernas, inicio](ejercicios/AHU-E24_inicio.svg) ![Zancada con mancuernas, final](ejercicios/AHU-E24_final.svg)

Prepara: De pie con una mancuerna en cada mano, brazos al costado.

Tres claves: Da un paso largo y baja la rodilla de atrás. · Mantén el torso derecho. · Vuelve empujando con el pie de adelante.

Cuida: Dar un paso muy corto. · Que la rodilla de adelante se vaya hacia adentro.

Se siente: Trabajo en muslos y glúteos con equilibrio.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E25⟧ AHU-E25 · Bicho muerto

![Bicho muerto, inicio](ejercicios/AHU-E25_inicio.svg) ![Bicho muerto, final](ejercicios/AHU-E25_final.svg)

Prepara: Boca arriba, brazos hacia el techo y rodillas dobladas sobre la cadera.

Tres claves: Baja un brazo y la pierna contraria sin arquear la espalda. · Mantén la espalda baja pegada al suelo. · Vuelve y cambia de lado, despacio.

Cuida: Arquear la espalda al estirar. · Ir rápido.

Se siente: Trabajo en el abdomen sin cargar la columna.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E26⟧ AHU-E26 · Elevación en T boca abajo

![Elevación en T boca abajo, inicio](ejercicios/AHU-E26_inicio.svg) ![Elevación en T boca abajo, final](ejercicios/AHU-E26_final.svg)

Prepara: Boca abajo en el suelo, brazos abiertos en T.

Tres claves: Sube los brazos unos centímetros juntando los omóplatos. · Baja despacio. · Mira al piso para no cargar el cuello.

Cuida: Arquear la zona baja de la espalda. · Subir los brazos muy alto.

Se siente: Trabajo entre los omóplatos y detrás del hombro.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E27⟧ AHU-E27 · Remo con toalla en la puerta

![Remo con toalla en la puerta, inicio](ejercicios/AHU-E27_inicio.svg) ![Remo con toalla en la puerta, final](ejercicios/AHU-E27_final.svg)

Prepara: Anuda una toalla y pásala por encima de una puerta cerrada. Tira siempre hacia el lado en que la puerta cierra contra el marco; nunca hacia el lado en que abre.

Tres claves: Sujeta los dos extremos, brazos estirados e inclínate un poco hacia atrás. · Lleva los codos hacia atrás, juntando los omóplatos. · Vuelve despacio hasta estirar los brazos.

Cuida: Tirar hacia el lado en que la puerta abre. · Usar una puerta que se mueve o una toalla gastada.

Se siente: Trabajo en la espalda y detrás del hombro.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦ej:AHU-E28⟧ AHU-E28 · Remo a una mano con mochila

![Remo a una mano con mochila, inicio](ejercicios/AHU-E28_inicio.svg) ![Remo a una mano con mochila, final](ejercicios/AHU-E28_final.svg)

Prepara: Inclinado, con una mano apoyada en una silla o en la cama y la espalda recta. En la otra mano, una mochila con peso o un botellón de agua.

Tres claves: Lleva la mochila hacia la cadera, con el codo cerca del cuerpo. · Mantén el torso quieto, sin girarlo. · Baja despacio hasta estirar el brazo.

Cuida: Girar el torso para subir más peso. · Redondear la espalda o apoyarte en una silla que se mueve.

Se siente: Trabajo en la espalda y detrás del hombro.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

## 3. Base nutricional

Exportación completa en `componentes.csv` y `platos.csv` (misma carpeta). Aquí, un resumen para marcar.

### ⟦nut:componentes⟧ Componentes (47; 31 con valor de trabajo)

Valores de trabajo (provisionales): pollo_apanado, pollo_seco, pollo_asado, carne_frita, carne_seca, chuleta_frita, chuleta_plancha, ensalada, alino, albacora_aceite, verde_majado, chicharron, chicharron_lado, chorizo, morcilla, chinchulin, chancho, curtido, caldo_salchicha, pastel_carne, empanada_verde, empanada_viento, tortilla_verde, encebollado, cerveza, trago, cola_355, cola_500, cola_mezcla, mezcla_jugo, agua_tonica.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦nut:platos⟧ Platos (34 × 4 tamaños)

- Almuerzo ejecutivo · pollo apanado (Regular): 1206 kcal · P 75 g · C 132 g · G 42 g
- Almuerzo ejecutivo · seco de pollo (Regular): 1044 kcal · P 70 g · C 120 g · G 32 g
- Almuerzo ejecutivo · pollo asado (Regular): 984 kcal · P 72 g · C 111 g · G 28 g
- Almuerzo ejecutivo · pollo a la plancha (Regular): 927 kcal · P 73 g · C 111 g · G 21 g
- Almuerzo ejecutivo · carne frita (Regular): 1104 kcal · P 67 g · C 111 g · G 44 g
- Almuerzo ejecutivo · carne en seco (Regular): 1080 kcal · P 67 g · C 119 g · G 38 g
- Almuerzo ejecutivo · carne asada (Regular): 966 kcal · P 67 g · C 111 g · G 29 g
- Almuerzo ejecutivo · chuleta frita (Regular): 1185 kcal · P 66 g · C 123 g · G 48 g
- Almuerzo ejecutivo · chuleta a la plancha (Regular): 1023 kcal · P 67 g · C 111 g · G 35 g
- Arroz con pollo (Regular): 810 kcal · P 65 g · C 106 g · G 14 g
- Pollo asado con arroz y maduro (Regular): 725 kcal · P 76 g · C 50 g · G 25 g
- Parrillada individual (Regular): 1382 kcal · P 115 g · C 79 g · G 68 g
- Bolón de queso (Regular): 424 kcal · P 11 g · C 58 g · G 17 g
- Tigrillo (Regular): 483 kcal · P 18 g · C 56 g · G 21 g
- Encebollado (Regular): 464 kcal · P 32 g · C 56 g · G 13 g
- Seco de pollo (Regular): 546 kcal · P 34 g · C 62 g · G 18 g
- Seco de chivo (Regular): 569 kcal · P 35 g · C 60 g · G 21 g
- Guatita (Regular): 570 kcal · P 28 g · C 66 g · G 22 g
- Arroz con menestra y carne asada (Regular): 574 kcal · P 36 g · C 68 g · G 18 g
- Ceviche de camarón (Regular): 369 kcal · P 28 g · C 44 g · G 9 g
- Encocado de pescado (Regular): 696 kcal · P 33 g · C 68 g · G 33 g
- Cazuela de pescado o mariscos (Regular): 512 kcal · P 28 g · C 54 g · G 21 g
- Hornado (Regular): 585 kcal · P 36 g · C 54 g · G 25 g
- Churrasco (Regular): 667 kcal · P 38 g · C 68 g · G 27 g
- Chaulafán (Regular): 539 kcal · P 28 g · C 64 g · G 19 g
- Fritada (Regular): 629 kcal · P 34 g · C 58 g · G 29 g
- Llapingachos con chorizo y huevo (Regular): 506 kcal · P 21 g · C 48 g · G 26 g
- Bolón de chicharrón (Regular): 398 kcal · P 12 g · C 38 g · G 22 g
- Bolón mixto (Regular): 482 kcal · P 18 g · C 39 g · G 29 g
- Caldo de salchicha (Regular): 425 kcal · P 18 g · C 38 g · G 22 g
- Pastel de carne (Regular): 542 kcal · P 18 g · C 50 g · G 30 g
- Empanada de verde (Regular): 582 kcal · P 14 g · C 64 g · G 30 g
- Empanada de viento (Regular): 510 kcal · P 12 g · C 48 g · G 30 g
- Tortilla de verde (Regular): 410 kcal · P 6 g · C 56 g · G 18 g

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

## 4. Cifras de la mano y de «Tu plato, con tu mano»

### ⟦mano:partes⟧ Qué mide cada parte de la mano

palma: La palma mide la proteína: es lo que ayuda a mantener y reparar el músculo.

puño: El puño mide el carbohidrato: es la energía del plato para moverte y entrenar.

pulgar: El pulgar mide la grasa: con poca cantidad ya rinde.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦mano:macros⟧ Líneas de qué hace cada macro

protein: La proteína ayuda a mantener el músculo mientras entrenas.

carbs: Los carbohidratos son la energía que usas para moverte y entrenar.

fat: La grasa ayuda a absorber vitaminas y a sentirte satisfecha o satisfecho.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________

### ⟦mano:cifras⟧ Cifras de referencia de «Tu plato, con tu mano»

Palma ≈ 30 g de proteína (200 kcal) · Puño ≈ 40 g de carbohidrato (180 kcal) · Pulgar ≈ 10 g de grasa (90 kcal) · Mitad del plato en verduras (50 kcal). Referencia para un plato normal, no una meta.

Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________
