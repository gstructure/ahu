# Ahú (de MOAI) — Alfa

Monorepo pnpm/TypeScript. Plan de arquitectura aprobado: ver `docs/PLAN.md`.

## Estado
- **Fase 0 (cimientos):** monorepo, tsconfig base, linter de lenguaje (`pnpm lint:lang`), Postgres local (`pnpm db:up`).
- **Fase 2 (parcial):** `@ahu/engine` con la regla P-CARGA (Doc 04 v0.2 §8.2) y sus pruebas.
- **API** (`apps/api`): acceso por invitación, evaluación versionada, propuesta, aceptación idempotente, sesiones, progresión.
- **Web** (`apps/web`): onboarding de 4 pantallas, Hoy, evaluación ramificada, propuesta con aviso, sesión guiada, cierre, historial.
- **Protección D10** y **telemetría**: estado persistente y privado, panel del responsable (`/admin/*`, requiere `AHU_ADMIN_KEY`), eventos de lista cerrada.
- **Correo (SES), límite de peticiones y build de producción**: ver `docs/DEPLOY.md`. Imagen única (API en `/api` + web), bundle con esbuild, límites en Postgres.
- **Coach (B2)** con Claude en Amazon Bedrock: D10 y dolor se resuelven antes y sin el modelo; la salida del modelo se valida con guardias; propuestas con aceptación; memoria confirmada; recursos de ayuda con enlaces `tel:`. Ver `docs/REVISION_TEXTOS_SEGURIDAD.md` y `docs/PILOTO_RESPONSABLE.md`.
- **Nutrición (B3)**: Constructor de Plato (12 platos × 4 tamaños, bebidas, sopa + segundo), cálculo determinista desde cantidades finales, modo visual persistente, D10 sin cifras, coach ↔ Constructor. Datos **de demostración** con citas por valor del proveedor (JSON auditado v2, no aprobado): ver `docs/REVISION_NUTRICION.md` (hay hallazgos que requieren tu decisión).
- **Revisión dominical (B4)**: revisión de siete días con cobertura honesta, «Desde tu inicio» (línea base y check-ins), medidas opcionales, Perfil y oferta ilustrativa. Ver `docs/REVISION_SEMANAL.md`.
- **Gol SMART con hitos (B4.1)**: meta elegida por la persona con pisos de seguridad, hitos con fechas como rango y recálculo tipo GPS, sin rojo ni fracaso. Ver `docs/GOAL_SMART.md`.
- **Alfa privado, parte A (B5)**: panel `/admin` (invitar y revocar, cohorte, métricas con denominador, reportes sin texto libre, protecciones) y «Reportar un problema» en Perfil. Ver `docs/ALFA_PRIVADO.md`.
- **Infraestructura y CI (B5, parte B)**: `infra/` (AWS CDK: red, RDS, ECS, balanceador HTTPS, Route 53, SES, WAF, alarmas) y `.github/workflows/` (CI y despliegue manual). **Sin desplegar.** Ver `docs/DESPLIEGUE_AWS.md`.
- **Vista previa en Amplify**: la web con el servidor real corriendo dentro del navegador (datos de demostración locales). Ver `docs/VISTA_PREVIA_AMPLIFY.md`.
- Pendiente: IaC y despliegue (nada está desplegado), construcción real de la imagen en CI.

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
