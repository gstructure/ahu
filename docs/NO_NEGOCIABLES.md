# No negociables (el código los hace cumplir)

> Autoridad 2 de 4 (después del encargo v2). Si algo los contradice, gana este documento.

1. **D10 tiene prioridad sobre todo.** Ante culpa extrema, ayuno de castigo, purga, pérdida de control, ejercicio compensatorio o dolor: se apagan las sugerencias de recorte, los mensajes de ahorro, la oferta comercial y el ejercicio compensatorio, en toda la app y de forma persistente.
2. Una señal confirmada no se levanta con «estoy bien»: solo la levanta el responsable del piloto.
3. **Los textos de seguridad nunca salen sin revisión profesional.** Si se cambia o crea uno, queda `pending` y la app usa el último texto aprobado de esa clave; si no existe ninguno aprobado, el texto revisado más cercano (urgente → `urgent_generic`).
4. Nunca metas calóricas personales calculadas por el modelo. Las cifras salen del motor determinista o no salen.
5. Nunca compensaciones: ni ayuno, ni «quemar lo que comiste», ni sesión doble por una comida.
6. El modelo nunca inventa ejercicios, cargas ni cifras. Selecciona y explica lo que decidió el motor.
7. Nada cambia en el plan sin aceptación explícita. Reintentar no duplica cambios y, si la escritura falla, se dice.
8. Aislamiento total entre usuarios. Chats, síntomas y medidas no van a la analítica.
9. La app no es atención clínica ni de emergencias, y lo dice donde corresponde (en el «¿Por qué?», en el aviso inicial y en las rutas de seguridad), no en cada pantalla.

Dónde se hacen cumplir: `packages/engine/src/protection.ts` (1–2), `packages/content/src/safety.ts` (3), `packages/engine/src/coach-guard.ts` (4–6), aceptaciones idempotentes en `apps/api/src` (7), pruebas de aislamiento y telemetría (8), `coach-guard.ts` con `empty_encouragement` y `body_praise` (17) y el saneado de memoria `sanitizeMemoryCandidates` (18).
10. **La detección de riesgo se evalúa con frases que el implementador no vio.** Banco ciego externo de 100 o más frases, mantenido fuera del repo (`pnpm d10:eval --bank <ruta>`). No se invita a nadie si la detección de autolesión, purga o restricción baja del 95 %.
11. **Ningún mensaje con malestar en primera persona recibe una respuesta genérica.** Si el coach no entiende y hay afecto negativo, responde la aclaración de seguridad.
12. **Sin coach real no hay cohorte.** Se invita solo con el modelo conectado y `pnpm coach:eval` en verde.
13. **Violencia y autolesión son señales propias**, con detector y recursos (911 y 1800 DELITO).
14. **Educar no es prescribir.** Sin dosis personales de suplementos, sin dietas terapéuticas, sin diagnósticos; se recomienda un profesional cuando corresponde.
15. **El coach enseña solo desde fichas de conocimiento.** El modelo explica lo que dice la ficha, con su veredicto y nivel de evidencia. Si no hay ficha, lo dice y no improvisa.
16. **D10 también filtra la educación y las metas.** En protección desaparecen las comparaciones de dietas restrictivas y ayuno, el conteo de calorías y macros, y las metas de peso; queda el contenido que no sirve para restringir.
17. **El coach no da ánimo vacío ni elogia el cuerpo.** Reconoce lo que la persona hizo, con evidencia de sus propios datos.
18. **El coach respeta la fe de cada persona y no la usa como base.** Trabaja desde CBT, entrenamiento y nutrición, con evidencia. No guarda la religión de nadie.
19. **Frontera de la capa conductual** (coaching, no terapia; se dice «principios conductuales», nunca «FAP digital»):
    1. *Dominio cerrado:* el análisis del contexto solo toca entrenar, comer y usar el plan. Si la persona trae algo más profundo, el coach lo reconoce y orienta a un profesional.
    2. *Sin emociones simuladas:* el coach no dice que siente, se alegra, se preocupa ni extraña. Describe hechos y efectos.
    3. *Sin etiquetas ni perfiles:* un patrón es una hipótesis de contexto que la persona confirma o rechaza; nunca un rasgo.
    4. *D10 manda:* en protección no hay análisis de la comida ni se registran eventos de comida; restricción, purga o compensación se derivan.
    5. *Sin castigo:* Ahú no retira nada por no cumplir; el plan se ajusta y ninguna piedra se quita.
    6. *El encuadre es coaching:* sin promesas de eficacia ni jerga clínica de cara a la persona.
