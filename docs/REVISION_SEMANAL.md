# Revisión dominical, «Desde tu inicio» y oferta — qué revisar (B4)

Todo texto de esta sección está en `packages/content/src/weekly.ts` y figura **aprobado por R-01 el 2026-12-06** en `WEEKLY_REVIEW`
(`review_texts`, `progress_feedback`, `measures_texts`, `offer_copy`). `pnpm check:pilot` falla mientras haya textos sin aprobar.

## Qué hace
- **Revisión** (`/revision`): se abre el domingo (America/Guayaquil, UTC−5) y sigue abierta hasta cerrarse. Muestra el periodo real, sesiones
  previstas/completas/parciales/fuera de la app/sin dato, platos **guardados** y **comidos** por separado y acuerdos. Sin promedio de ingesta, sin kcal.
  Llegar a mitad de semana = «periodo inicial» con solo los días observados. El resumen se **congela** al cerrar; cambiar el plan después no lo reescribe.
- **Medidas** (opcionales): línea base («punto de partida neutro»: peso, cintura opcional) y un check-in por semana. Nunca van a analítica, al coach ni al modelo.
  Desaparecen bajo D10, con embarazo/posparto (o sin responder) y, en modo visual, no se muestran cifras.
- **«Desde tu inicio»** (Hoy y Perfil): `Inicio: 92,8 kg → Hoy: 90,4 kg (-2,4 kg)`, cintura y constancia. Sin rojo ni flechas.
- **Mensaje del coach de la revisión** (determinista, sin LLM): escenario A (bajó peso, o cintura sin peso medido), B (peso estable/subió con cintura que baja o con entrenamientos cumplidos),
  C (subió ligeramente o sin cambios), `pace` (bajada ≥ 1,5 kg entre check-ins: no se refuerza) y `start`. Tolerancias: 0,3 kg y 0,5 cm.
- **Oferta ilustrativa**: elegible por A (primer plato guardado + micro-frase vista) o B (primera revisión), gana el primero; una sola exposición automática; sin cobro.
  Bajo D10 no existe y no se registra el motivo.
- **Estimación Navy** (Perfil, solo bajo petición): estimación aproximada; no se usa para cambiar el plan.

## Qué debes decidir
1. Los textos del banco (`REVIEW_COPY`, `MEASURES_COPY`, `OFFER`, `progressFeedback`).
2. El precio de la hipótesis (`OFFER.priceUsd`, hoy 14,99).
3. Las tolerancias y el umbral de ritmo rápido (`packages/engine/src/progress.ts`).

## Límites
Navy no está validada para la población ecuatoriana. El coach no abre la revisión (fuera de B4). Para recorrer la revisión fuera del domingo en demostración
existe `AHU_REVIEW_ANY_DAY=1` (solo con `AHU_ALLOW_DEMO=1`; prohibida en producción).
