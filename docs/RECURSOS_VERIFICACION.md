# Recursos de ayuda: verificación

Los números salen de `packages/content/src/safety.ts` (`HELP_RESOURCES`). Se reverifican cada 90 días (`pnpm check:pilot` avisa).
Una llamada de prueba confirma el número, el menú y el horario. Anota fecha, hora y resultado en la tabla.

| Recurso | Número | Menú que se espera | Horario | Estado | Fecha de la llamada | Hora | Resultado |
|---|---|---|---|---|---|---|---|
| ECU 911 | `911` | Sin menú: contesta una persona | 24 horas, todos los días | **Aprobado** (R-01, 2026-12-06) | — | — | — |
| Línea de salud mental del MSP | `171` | Opción 6 (atención psicológica) | **Todos los días, de 07:00 a 20:00** (fuente: Ministerio de Salud Pública) | **Aprobado** (R-01, 2026-12-06) | — | — | — |
| Aquí Estoy Chat | `+593 99 719 6911` (`tel:` y WhatsApp `wa.me`) | Responde una persona o un mensaje de bienvenida | Sin horario publicado | Esperando una llamada de Guillermo Suco | ____ | ____ | ____ |
| Fiscalía 1800 DELITO | `1800 335 486` («Fiscalía 1800 DELITO (335486)») | Por confirmar: **la app no muestra número de opción** hasta anotar aquí cuál es | Por confirmar | Esperando una llamada de Guillermo Suco | ____ | ____ | ____ |

## Cómo anotar la llamada
1. Llama desde un teléfono propio, en el horario que dice la tabla.
2. Anota fecha, hora y qué opción del menú llevó a la atención por violencia (para 1800 DELITO) o si respondió una persona (Aquí Estoy).
3. Si el número de opción es distinto de «sin opción», avisa y se escribe en `safety.ts` con la fecha de verificación.
4. Esperando a: **Guillermo Suco**, para 1800 DELITO y Aquí Estoy Chat. El material está listo aquí.
