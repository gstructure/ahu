# Avance de Ahú v2 — para Guillermo (sin jerga)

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
