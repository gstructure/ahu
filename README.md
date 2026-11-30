# Ahú (de MOAI) — Alfa

Monorepo pnpm/TypeScript. Plan de arquitectura aprobado: ver `docs/PLAN.md`.

## Estado
- **Fase 0 (cimientos):** monorepo, tsconfig base, linter de lenguaje (`pnpm lint:lang`), Postgres local (`pnpm db:up`).
- **Fase 2 (parcial):** `@ahu/engine` con la regla P-CARGA (Doc 04 v0.2 §8.2) y sus pruebas.
- Pendiente: `packages/shared`, `packages/content`, `apps/api`, `apps/web` (ver plan).

## Comandos
```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint:lang
```

## Autoridad de reglas
Doc 04 v0.2 (entrenamiento, aprobado) > Doc 05 (precedencia) > Docs 01/02/03/06. El prototipo v4 es solo referencia visual.
Sin despliegue público ni invitaciones de usuarios en esta etapa.
