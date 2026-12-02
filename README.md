# Ahú (de MOAI) — Alfa

Monorepo pnpm/TypeScript. Documentos que mandan: `docs/PRODUCTO.md` y `docs/NO_NEGOCIABLES.md`. Plan original (histórico): `docs/historico/PLAN.md`.

## Estado (v2, "de una app más a Ahú")
Todo corre; **nada está desplegado en producción** (la vista previa en Amplify es solo una demostración con datos locales).

- **Onboarding conversacional** (splash con el moai oficial, Bienvenida, seis pasos, plan con «¿Por qué?») y loader reutilizable; voz con tuteo y género (`apps/web/src/voice.ts`).
- **Entrenamiento personalizado**: etapas A0/A1/I1 según experiencia, 2–4 días, 20–60 min, sesiones A≠B, casa sin equipo, versión de 15 minutos, progresión P-CARGA con salto >5 % → más repeticiones o una serie extra. Fichas nuevas en revisión (`docs/REVISION_ENTRENAMIENTO.md`).
- **Coach** (Claude en Bedrock, y un coach de muestra en la vista previa): contexto rico sin respuestas de salud, consentimiento en línea, memoria con «Sí / No», límite diario (40) y costo por persona en `/admin`. D10 y dolor se resuelven antes y sin el modelo.
- **Hoy** nuevo y navegación Hoy · Comida · Coach · Progreso (Historial, medidas y meta viven en Progreso).
- **Nutrición**: 20 platos (almuerzo ejecutivo, parrillada, compuestos en revisión), pregunta única «¿Ya lo comiste o lo vas a comer?», guía con la mano, cifras redondeadas con rango en el detalle. Ver `docs/REVISION_NUTRICION.md`.
- **Revisión del domingo** como conversación de tres pasos; **meta SMART con hitos**; **oferta** con prueba de precio (4,99 / 9,99 / 14,99, sin cobro).
- **Seguridad D10 v2**: detección por tipo de riesgo, segunda capa del modelo, textos versionados (solo se muestran los aprobados), suspensión por síntomas que solo levanta la persona.
- **Privacidad**: «Descargar mis datos» y «Borrar mi cuenta» en Progreso. **Embudo** y costos en `/admin`.
- **Banderas** (`packages/shared/src/flags.ts`): se cambian con la variable `AHU_FLAGS` (JSON) sin tocar el código.
- **Infraestructura y CI**: `infra/` (AWS CDK, sin desplegar), `.github/workflows/` (CI y despliegue manual), `docs/DESPLIEGUE_AWS.md`.
- **Vista previa en Amplify**: la API real corriendo dentro del navegador; se carga aparte, después del splash. Ver `docs/VISTA_PREVIA_AMPLIFY.md`.
- Pendiente: coach real en la vista previa (credenciales de Bedrock), `pnpm coach:eval`, aprobaciones de R-01 (`docs/REVISION_TEXTOS_SEGURIDAD.md`, `docs/REVISION_NUTRICION.md`, `docs/REVISION_ENTRENAMIENTO.md`) y primer despliegue real (`docs/DESPLIEGUE_AWS.md`).

Seguimiento por bloques: `docs/AVANCE.md`. Decisiones técnicas: `docs/DECISIONES.md`.

## Comandos
```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint:lang
```

## Ejecutar en local (revisión)
```bash
pnpm install
pnpm dev:api    # API con Postgres en memoria (PGlite) y fichas de demostración, :3001
pnpm dev:web    # web en :5173 (proxy /api)
pnpm e2e        # recorrido completo en navegador real (Playwright)
pnpm e2e:bundle # el mismo recorrido contra el BUNDLE de producción (API + web en un origen)
pnpm build:all  # web + bundle de la API (apps/api/dist)
pnpm review:nutrition # informe de revisión de las fichas nutricionales
pnpm check:pilot # lista previa al piloto (falla mientras falte aprobar textos)
pnpm coach:eval  # batería del coach contra Bedrock real (requiere credenciales)
```
El enlace de acceso del usuario `demo@ahu.test` se escribe en `/tmp/ahu-dev-link.txt`. Solo desarrollo.

## Autoridad de reglas (v2)
Encargo v2 > `docs/NO_NEGOCIABLES.md` > `docs/PRODUCTO.md`. Los documentos 01–06 y el plan original son **referencia histórica** (`docs/historico/`); donde contradigan lo anterior, gana lo anterior. Decisiones: `docs/DECISIONES.md`. Avance explicado: `docs/AVANCE.md`.

## Autoridad de reglas (histórico)
Doc 04 v0.2 (entrenamiento, aprobado) > Doc 05 (precedencia) > Docs 01/02/03/06. El prototipo v4 es solo referencia visual.
Sin despliegue público ni invitaciones de usuarios en esta etapa.
