# Gol SMART con hitos (B4.1) — qué revisar

La meta la **elige la persona** (después de guardar su punto de partida y cerrar su primera revisión, en modo estándar) y el sistema aplica las guardas. Los textos
están en `GOAL_COPY` (`packages/content/src/weekly.ts`, registro `goal_copy`, **pendiente de tu aprobación**). Toda la matemática vive en `packages/engine/src/goal.ts` (puro y probado).

## Modelo (parámetros aprobados en `GOAL`)
- **Métrica primaria:** peso **suavizado** (media móvil exponencial α = 0,3). La cintura apoya (se calibra con los datos de la persona tras 3 check-ins). El % de grasa es solo una
  etiqueta derivada de referencia (Navy tiene un error de varios puntos y no puede confirmar hitos).
- **Peso objetivo para un % meta:** `P_meta = masa_magra / (1 − %meta)`, con `masa_magra = P0·(1 − %G0)` (se asume que se conserva con el entrenamiento).
- **Ritmo:** 0,6 % del peso por semana (rango 0,5–0,7 %); baja a 0,5 % al acercarse a <15 % (hombres) / <25 % (mujeres) de grasa, o IMC < 25 si no hay % de grasa.
  **Adherencia 0,85** y **una semana de mantenimiento cada 8**. Resultado: de 3 a 4 hitos de 6 a 8 semanas; el último es exactamente la meta.
- **Guardas:** solo mayores de 18; sin D10; sin embarazo/posparto (o sin responder); necesita estatura. Pisos: grasa ≥ 12 % (hombres) / ≥ 20 % (mujeres y sin sexo declarado);
  IMC ≥ 20; plan de hasta 52 semanas (si no cabe, se ofrece un primer tramo). Una meta que no baja de peso, o IMC ya bajo, no se ofrece. La app **recorta y explica** el motivo.
  *El ejemplo original «23 % → 11 %» en un hombre queda bajo el piso del 12 % y se recorta a 12 %.*

## GPS semanal
- Cada check-in actualiza el peso suavizado. El estado se compara contra el plan **suavizado con la misma media** (así una bajada constante no parece «lenta» por el retraso de la media).
- Estados neutrales: «En camino», «Adelantado», «Un poco más lento que lo previsto». Sin rojo, sin rosa, la barra no retrocede.
- **Fecha como rango** (semanas enteras): mezcla del ritmo previsto y el observado (reacciona desde 3 check-ins; peso completo con 6), acotado a 0,25–0,7 %/semana. Nunca se adelanta
  más allá del ritmo máximo; una bajada ≥ 1 %/semana no se celebra.
- **Hito logrado:** el peso suavizado llega al valor, o dos check-ins seguidos en él. Una vez logrado, queda logrado.
- **Tras 3 check-ins «más lentos» seguidos** (y sin ajuste en 21 días) el servidor ofrece: ajustar la fecha (re-planificar desde el peso suavizado) o una semana de mantenimiento, o seguir igual.
  **Nada se aplica solo**: la aceptación se guarda en `goal_revisions` y el plan original no se reescribe.

## Dónde se ve
Revisión (tarjeta «Tu siguiente hito» con barra), Perfil (definir meta, línea de hitos, quitar meta) y Hoy (indicador solo cuando un hito está cerca o se acaba de lograr; se puede cerrar).
En modo visual no salen kg ni %; las fechas, los estados y la barra sí. Bajo D10 la función desaparece sin rastro y el estado se conserva.

## Privacidad
Telemetría solo con enumeraciones: `goal_created{metric}` y `milestone_reached{index}`. Nunca valores corporales; las metas no van al coach ni al modelo.

## Límites
Los parámetros (ritmos, pisos, adherencia) son del plan aprobado y no han sido revisados por un nutricionista; la estimación Navy es aproximada; las fechas son estimaciones, no promesas;
no hay metas de mantenimiento ni de aumento de peso; la meta por cintura no existe (solo apoya).
