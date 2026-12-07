# Revisión del entrenamiento (fichas nuevas del bloque 3)

Estas fichas están escritas con instrucciones en texto y marcadas con la etiqueta de revisión (aprobadas por R-01 el 2026-12-06, salvo los dibujos de E27 y E28: Esperando a Revisor externo R-01). Se muestran en la app con esa etiqueta (bandera `exerciseTextOnly` en `packages/shared/src/flags.ts`) porque Ahú está en Alfa; no se hacen pasar por validadas. Quien revise (R-01 u otra persona del equipo de entrenamiento) debe confirmar instrucciones, rangos y la regla de seguridad de cada una.

| Ficha | Ejercicio | Dónde se usa | Qué revisar |
|---|---|---|---|
| AHU-E13 | Dominadas asistidas en máquina | Gimnasio, sesión A | Que la asistencia sea ajustable y la instrucción sea clara |
| AHU-E14 | Dominadas | Gimnasio, sesión B (solo desde A1) | Rango 5–8 / 5–10 y que no se ofrezca a quien está aprendiendo |
| AHU-E15 | Fondos en paralelas | Gimnasio, sesión A (solo desde A1) | Posición de hombros y rango cómodo |
| AHU-E16 | Flexiones inclinadas | Casa | Apoyo estable y progresión de inclinación |
| AHU-E17 | Sentadilla con peso corporal | Casa sin equipo | Rango 10–15 |
| AHU-E18 | Puente de glúteos | Casa | Rango 10–15 |
| AHU-E27 | Remo con toalla en la puerta | Casa (solo si la persona marcó una puerta firme) | Tira siempre hacia el lado en que la puerta cierra contra el marco. Dibujos: Esperando a Revisor externo R-01 (revisión visual; los dibujos van en el paquete final) |
| AHU-E28 | Remo a una mano con mochila | Casa | Mochila con peso moderado y apoyo estable. Dibujos: Esperando a Revisor externo R-01 (revisión visual; los dibujos van en el paquete final) |
| ~~AHU-E19~~ | Remo invertido bajo una mesa | Retirado el 2026-12-07 | Rechazado por el Revisor externo R-01 (riesgo de vuelco de la mesa); los planes guardados migran a E28 |
| AHU-E20 | Peso muerto rumano con mancuernas | Gimnasio y casa con pesas | Postura neutra de la espalda y rango |
| AHU-E21 | Zancada estática | Casa sin equipo | Equilibrio y rango |

Dosis nuevas de la etapa **I1** (intermedio, 3 series) para las fichas E01–E12: solo se aplican a quien declara entrenar hace 6 meses o más.

## Reglas del motor que conviene revisar
- Etapa de partida: nunca entrenó → A0 · vuelve tras una pausa → A0 con puerta corta (2 exposiciones en 7 días) · entrena hace menos de 6 meses → A1 · entrena hace 6 meses o más → I1.
- Duración: 20 min = núcleo (3 ejercicios); 30 = + 2 complementos; 45 = + 1 accesorio y 15 min de caminata opcional; 60 = + 2 accesorios y 15 min de caminata opcional. Sesión mínima de 15 min: 2 ejercicios, 1 serie.
- Progresión de carga: si el siguiente salto supera 5 % (10 % en mancuernas de hasta 10 kg), no se sube la carga: se sugiere una serie extra y, si ya se hizo, más repeticiones.
- Ningún ejercicio cambia por el sexo de la persona.

## Fichas nuevas de la v3 (Aprobado por R-01 el 2026-12-06 en la lista de ejercicios aprobados; E27 y E28: Esperando a Revisor externo R-01 para sus dibujos)
| Ficha | Ejercicio | Dónde se usa |
|---|---|---|
| AHU-E22 | Elevación lateral con mancuernas | Complemento de hombros (I1, refuerzo de hombros) |
| AHU-E23 | Press cerrado con mancuernas | Alternativa a los fondos |
| AHU-E24 | Zancada con mancuernas | Complemento de piernas |
| AHU-E25 | Bicho muerto | Core sin carga (refuerzo de core) |
| AHU-E26 | Elevación en T boca abajo | Tracción de peso corporal para casa sin equipo en A0 |

Reglas que conviene revisar: fondos, dominadas, remo con toalla en la puerta y peso muerto (E02, E14, E15, E20, E27) **no se asignan** en A0 ni al retorno; las dominadas y fondos sin asistencia exigen confirmación de la persona; el nivel I1 usa el split A (hombros y piernas) / B (pecho, espalda y brazos).

## Fichas y dibujos de los 26 ejercicios (v6, bloque 2b) — Aprobado por R-01 el 2026-12-06 salvo los dibujos de E27 y E28 (Esperando a Revisor externo R-01)

Para cada ejercicio hay una ficha (preparación, tres claves, dos cosas que cuidar, qué se siente) y dos dibujos (inicio y final) en `packages/content/src/exercises/`. **Nada se muestra hasta que se apruebe una por una en `/admin › Fichas de ejercicio`.**

Qué conviene mirar al revisar:
- **Dibujos:** son muñecos de palitos de lado (de frente en la elevación lateral). Revisa que la postura de inicio y la final sean las correctas, sobre todo: peso muerto con trap bar y rumano (espalda larga), prensa (rodillas), fondos y press de hombro (rango), remo bajo la mesa y elevación en T (vista simplificada).
- **Claves y errores:** que ninguna contradiga la instrucción de la ficha del ejercicio ni prometa resultados.
- **Dominadas, fondos, peso muerto:** siguen sujetos a las reglas de entrada del plan (no cambian por tener ficha).
