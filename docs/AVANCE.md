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
