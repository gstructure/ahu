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
