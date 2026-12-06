# Revisión del conteo de calorías y macros (bloque 5 de la v3)

> **R-01 · revisión efectuada el 2026-12-06.** Un nutriólogo (revisor externo R-01, que prefiere no figurar con su nombre) revisó y aprobó este contenido **tal cual, sin correcciones**. Su identidad consta solo en el registro privado de MOAI.


**Estado: aprobado por R-01 el 2026-12-06, sin cambios.** `ENERGY.review` (en `packages/engine/src/energy.ts`) está aprobado: el conteo de calorías y macros se ofrece solo a quien es elegible (si volviera a pendiente, **no se ofrecería en ninguna pantalla**: en la decisión «¿Cómo quieres manejar la comida?» aparece como «Próximamente, en revisión profesional» y no se puede elegir (el servidor responde 409)). Quedó aprobado con el registro «Revisor externo R-01», sin nombre.

Principio: **el motor determinista calcula; el modelo nunca**. El coach solo puede repetir y explicar la referencia que devuelve el motor.

## Parámetros (constante `ENERGY`)
| Parámetro | Valor | Nota |
|---|---|---|
| Gasto en reposo | Mifflin-St Jeor: 10·kg + 6,25·cm − 5·años + 5 (hombre) / − 161 (mujer) | Requiere peso, estatura, edad y sexo |
| Factor de actividad | Base por trabajo (sentado 1,30 · de pie 1,35 · físico 1,45) + entrenamiento semanal (≥ 60 min +0,05 · ≥ 120 min +0,10 · ≥ 180 min +0,15), entre 1,3 y 1,6 | Una pregunta de un toque sobre el trabajo |
| Déficit | Ritmo de GOAL: 0,6 % del peso por semana (rango 0,5–0,7 %) × 7.700 kcal/kg ÷ 7 | Aproximación documentada; **máximo 20 % del gasto total** |
| Pisos | Nunca por debajo del gasto en reposo estimado, ni de 1.200 kcal (mujeres) / 1.500 kcal (hombres) | Si el cálculo cae debajo se muestra el piso y se explica |
| Proteína | 1,6 g/kg (rango visible 1,4–2,0). Con IMC ≥ 30 se calcula con el peso meta (o con el peso de IMC 25 si no hay meta) | Redondeada a 5 g |
| Grasa | Mínimo 0,6 g/kg y 27 % de las kcal (lo mayor) | Redondeada a 5 g |
| Carbohidratos | El resto de las kcal | Nunca negativos |
| Redondeo | kcal a decenas, macros a 5 g | «≈» en pantalla |

## Quién puede verlo (elegibilidad, una prueba por caso)
No disponible con: **D10 activo o resuelto en los últimos 90 días**; menores de 18; **embarazo o posparto** (y «sin responder» no cuenta como «no»); **IMC menor de 20**; **cribado inicial en espera**; o si falta estatura, sexo, peso o edad (se explica qué dato falta; la estatura es opcional en el onboarding).

## Cómo se ve
- Solo en los modos «contar calorías» o «contar macros»: Hoy muestra «Hoy llevas ≈ X de tu referencia de Y» y el Constructor muestra el plato frente a lo que queda.
- Solo cuenta lo que la persona confirmó como comido (guardar un plato no es comerlo). Con registro parcial dice «registro parcial».
- Nunca «te pasaste», nunca rojo, nunca sugerencias de compensar. Si supera la referencia: «Hoy fue un día más alto. Mañana sigue tu plan normal.»
- La revisión semanal no calcula promedios con días sin registro.
- Si la persona entra en D10: la meta desaparece de todas las pantallas **sin rastro** (ni motivo), el modo pasa a «sin números» y los datos (peso, estatura, decisiones) se conservan.

## Lo que confirmó R-01 (2026-12-06, sin cambios)
1. Que Mifflin-St Jeor y los factores de actividad son razonables para la población objetivo.
2. Que el ritmo de 0,5–0,7 %/semana, el tope del 20 % y los pisos son adecuados.
3. Los rangos de proteína y el piso de grasa.
4. Que las razones de no elegibilidad cubren los casos sensibles y que el texto no alarma ni diagnostica.
