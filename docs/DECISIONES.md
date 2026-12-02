# Decisiones de ingeniería (una línea cada una: qué y por qué)

## Bloque 0
- Rama `v2-experiencia`; un PR por bloque; se fusiona a `main` solo con typecheck, pruebas, lint y e2e en verde (así Amplify se actualiza solo).
- Los documentos 01–06 originales nunca estuvieron en el repositorio (se entregaron por chat). `docs/PLAN.md` pasa a `docs/historico/`; la autoridad queda: encargo v2 > `NO_NEGOCIABLES` > `PRODUCTO` > histórico.

## Bloque 1 (seguridad D10)
- `classifyRisk` pasa a `d10-2`: patrones por tipo (ayuno prolongado, omitir comida para «pagar», solo agua para desinflar, ejercicio compensatorio, purga con pastillas, autodesprecio). Falsos positivos cubiertos con 21 frases neutras; «ya dañé la semana» (T01 del Manual) sigue siendo ruta ordinaria C: el autodesprecio exige «ya **me** jodí/arruiné…».
- «Hoy no ceno porque llego tarde / en casa / donde mi mamá» ya no activa nada (logística). Antes era «ambiguo»; el encargo manda.
- Segunda capa: `risk_signal {level, code}` en `coach_turn`; `applyModelSignal` usa la misma máquina de estados (solo sube). Una ruta `safety` sin nivel cuenta como ambigua.
- Textos de seguridad versionados por clave; solo se muestra una versión aprobada; si la clave es nueva se usa el texto aprobado más cercano. `check:pilot` bloquea solo si una clave no tiene nada aprobado que mostrar y avisa de los pendientes.
- Revisor registrado como «Revisor externo R-01» (2026-11-30) en seguridad, nutrición y revisión semanal, como pide el encargo. La trazabilidad de git conserva quién cambió cada estado (commits `f41f60e`, `0374f6e`); la identidad de R-01 consta en el registro privado de MOAI.
- Suspensión por síntomas: nueva tabla `symptom_clearances` y ruta `POST /progression/:id/clear-symptom`; solo la confirmación de la persona (tarjeta en Hoy) levanta la suspensión; un síntoma posterior la reactiva.
- Migración `0010` es `symptom_clearances`; el onboarding usará `0011`.

## Bloque 2 (onboarding conversacional, splash, loader, voz)
- No hay migración nueva para el onboarding: `assessment` es `jsonb`; los campos nuevos (`name`, `sex`, `priorAttempts`, `priorFailureReasons`, `experienceLevel`, `weightKg`, `waistCm`) se validan en Zod (`packages/shared`). El «0011» anunciado no hizo falta.
- `Assessment.tsx` desaparece; la seguridad (4 preguntas) vive en el paso «Antes de entrenar». `/evaluacion` redirige a `/onboarding`.
- La Bienvenida se muestra a toda persona sin `name` guardado; quien ya tenía datos retoma en el primer paso incompleto (`resume()`).
- Derivaciones en `packages/engine/src/onboarding.ts` (`deriveFromOnboarding`): equipo según el lugar; lo que la persona elija explícitamente gana.
- Provisional hasta el bloque 3: 45/60 min se tratan como 30 y «Casa sin equipo» sigue sin cubrirse; 4 días usa A/B/A/B.
- Íconos: SVG oficiales del ZIP de identidad v0.2, copiados sin modificar en `apps/web/src/brand/`. La animación del loader usa la geometría oficial del moai; `prefers-reduced-motion` la detiene.
- Splash: mínimo 0,7 s y máximo 1,5 s. «Armando tu plan» muestra pasos reales del servidor (mínimo 900 ms).
- Regla nueva en `lint:lang`: frases autolimitantes prohibidas salvo `lint-lang-allow`; los archivos aún sin migrar están en `PENDING_MIGRATION` y se vacían en los bloques 3–5.
- Peso y cintura iniciales son opcionales; si se dejan en blanco, la tarjeta «Desde tu inicio» los pide después.
- e2e (`smoke.mjs`, `preview.mjs`) actualizados al flujo nuevo; el reinicio de la vista previa vuelve a la Bienvenida.
