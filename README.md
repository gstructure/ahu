# Ahú (de MOAI) — Alfa

Monorepo pnpm/TypeScript. Plan de arquitectura aprobado: ver `docs/PLAN.md`.

## Estado
- **Fase 0 (cimientos):** monorepo, tsconfig base, linter de lenguaje (`pnpm lint:lang`), Postgres local (`pnpm db:up`).
- **Fase 2 (parcial):** `@ahu/engine` con la regla P-CARGA (Doc 04 v0.2 §8.2) y sus pruebas.
- **API** (`apps/api`): acceso por invitación, evaluación versionada, propuesta, aceptación idempotente, sesiones, progresión.
- **Web** (`apps/web`): onboarding de 4 pantallas, Hoy, evaluación ramificada, propuesta con aviso, sesión guiada, cierre, historial.
- **Protección D10** y **telemetría**: estado persistente y privado, panel del responsable (`/admin/*`, requiere `AHU_ADMIN_KEY`), eventos de lista cerrada.
- Pendiente: coach (B2), nutrición (B3), revisión dominical y oferta (B4), SES, límite de peticiones, build de producción de la API.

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
```
El enlace de acceso del usuario `demo@ahu.test` se escribe en `/tmp/ahu-dev-link.txt`. Solo desarrollo.

## Autoridad de reglas
Doc 04 v0.2 (entrenamiento, aprobado) > Doc 05 (precedencia) > Docs 01/02/03/06. El prototipo v4 es solo referencia visual.
Sin despliegue público ni invitaciones de usuarios en esta etapa.
