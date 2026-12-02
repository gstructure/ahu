# Ahú Alfa — Plan de arquitectura y ejecución (B1 primero)

## Context

Ahú (de MOAI) es una app de bienestar para adultos en Ecuador que quieren perder grasa: entrenamiento guiado A/B, Constructor de Plato Local, coach con IA (CBT no clínico) y revisión dominical. La documentación (docs 01–06, Brief, Manual de Identidad v0.2) y el prototipo v4 (HTML React de un solo archivo, estado en `localStorage`, datos de demostración) ya existen. El repo está vacío (solo `README.md`).

Doc 05 fija el orden: **B1 Entrenamiento funcional → B2 Coach → B3 Nutrición → B4 Ciclo semanal/oferta → B5 Alfa privado**, y pide, antes de programar, proponer estructura, estimar B1 y no desplegar ni invitar usuarios. Este plan cubre todo el Alfa en fases, con detalle solo en B1. **No se escribe código hasta aprobación.**

## 1. Resumen de comprensión

Pilares:
1. **Motor determinista de reglas** (entrenamiento y nutrición). Misma entrada + misma versión de reglas = mismo resultado. El LLM solo redacta/clasifica; nunca elige cargas, calcula nutrientes ni levanta protecciones.
2. **Contenido versionado e inmutable** (fichas AHU-E01–E12, AHU-C01/C02, recetas, swaps, micro-frases). Solo `published` se asigna. El historial guarda snapshot de ficha/versión/dosis.
3. **Protección D10 transversal**, persistente y fuera de analítica comercial; prevalece sobre Constructor, oferta y progresión.
4. **Honestidad de datos**: desconocido ≠ cero ≠ "no"; planificado ≠ consumido; propuesto ≠ aceptado; aceptación idempotente.
5. **Identidad**: un solo elemento rosa por pantalla, sin rojo/semáforos, español ecuatoriano, Bricolage/Schibsted/JetBrains Mono, modo claro/oscuro.

## 2. Decisiones de arquitectura y stack

| Área | Decisión | Por qué |
|---|---|---|
| Monorepo | **pnpm workspaces**, TypeScript estricto | Compartir tipos y el motor entre cliente y servidor |
| `packages/engine` | TS puro, sin I/O: selección de plan, progresión (P-CARGA, P-SERIES), cálculo de plato, rutas de evaluación | Determinista, testeable (T01–T22, INT01–INT15), reutilizable en cliente para vista previa |
| `packages/content` | Fichas/recetas/swaps/micro-frases como JSON/YAML validado con **Zod**, con `status` borrador/revisado/publicado/retirado y versión | Doc 05: contenido aprobado ≠ ficha publicable; catálogo reemplazable sin reescribir historial |
| `apps/api` | **Node 22 + Fastify + Postgres + Drizzle ORM** | Aislamiento por usuario (INT10) con RLS/filtros por `user_id`, transacciones para idempotencia, JSONB para snapshots |
| `apps/web` | **React 18 + Vite + TypeScript + React Router + TanStack Query**, CSS con tokens (variables CSS claro/oscuro) | El prototipo ya es React; PWA instalable, móvil primero |
| Estado | Servidor = fuente de verdad (TanStack Query); estado local solo para UI y borradores | Recuperación tras salir (INT04), reintento sin duplicados |
| Auth | Acceso privado por invitación: magic link por correo (proveedor a confirmar) | Doc 05: "acceso privado, identidad persistente" |
| Idempotencia | Cabecera `Idempotency-Key` + tabla de aplicaciones; propuestas con `base_hash` que se revalida (INT05/INT06) | Un solo cambio por aceptación; plan intacto si falla |
| Coach (B2) | Capa `LlmProvider` abstracta. **Decisión del fundador: Claude Sonnet 4.6 en Amazon Bedrock** (hosting en AWS); salida JSON validada con Zod; acciones validadas por el servidor; *fail-closed* si el modelo falla (INT09) | Proveedor a decidir en B2; B1 no lo necesita |
| Protección | Clasificador de riesgo en servidor + estado persistente `protection_state`; guardia en middleware que suprime sugerencias reductivas/oferta | No depende solo del prompt (Manual del Coach §11) |
| Telemetría | Eventos mínimos deduplicados, sin texto libre/medidas/motivos sensibles | Doc 05 §10 |
| Calidad | Vitest (motor, propiedad-based con fast-check para cálculo de platos), Playwright (flujos), CI GitHub Actions | Evidencia por prueba con versión de reglas |
| Hosting | Sin desplegar en B1. Contenedores Docker + Postgres local para revisión | Doc 05: no desplegar ni invitar usuarios |

Estructura:
```
apps/web  apps/api
packages/engine  packages/content  packages/shared (tipos, Zod)
docs/ (los 01–06, Manual de identidad, trazabilidad de decisiones)
```

## 3. Detección de vacíos y conflictos (con propuesta)

**Críticos (cambian el diseño):**
1. **Prototipo v4 contradice doc 04 (autoridad):** `buildSession` usa 20→3×2, 30→4×3, 45 min, 8/10/12 reps según experiencia, ejercicios de `LIB` por lugar. Doc 04 exige A0 = 1×12–15, A1 → 2×10–12, solo 20/30 min, fichas AHU-E01–E12, sin 45 min. → *El motor sigue doc 04; el prototipo es solo referencia visual.*
2. **Catálogo nutricional: 60 platos × multiplicadores uniformes (0,65/1,35/1,75) vs. doc 01/06: 12 platos con composición propia por tamaño.** Además `smart_swaps` agrupa cambios y usa lenguaje vetado ("limpio", "fitness", "déficit estricto", "ahorro", "sin ansiedad"). → *Importar solo las 12 bases (parrillada falta: ficha pendiente), descomponer en componentes, tratar valores como `demo` hasta revisión; no cargar `smart_swaps` salvo los 4 swaps de doc 01.*
3. **Doc 01 vs doc 05 sobre "sin equipo":** doc 01 ofrece la opción en onboarding; doc 05/04 dicen que no hay fuerza completa sin equipo. → *Mantener la opción con aviso visible antes de la oferta; sin sesión inventada (INT12).*
4. **Fichas pendientes de recursos:** demostraciones visuales, preparación por movimiento y rutas del cribado "sin regla explícita" → estados `pendiente`/`no cubierto`, nunca generados por LLM (doc 05 §2).
5. **Conflicto 15 min:** el Manual del Coach usa 15 min como ejemplo; doc 04/05 dicen que no hay ficha. → *No publicar 15 min; el coach ofrece mover sesión.*
6. **Cribado (Q06–Q10) sin protocolo concreto aprobado:** el mapeo enfermedad×intensidad→E1/E2/E3 "debe venir del protocolo revisado". → *Implementar la estructura de rutas E1–E5 y datos; el mapeo clínico detallado queda como configuración pendiente que por defecto retiene (E2/E3), nunca asigna.*

**Menores/mejoras (propongo):**
- Mapeo **A0/A1 por movimiento** (no por usuario) con puerta de revisión (4 exposiciones en ≥2 semanas) — se modelará como `movement_stage`.
- **Unidades de carga inequívocas** (por mancuerna/total/selector) como tipo, para P-CARGA y comparabilidad (INT03, T19).
- **Zona horaria America/Guayaquil**, revisión disponible el domingo hasta completarse; periodo corto inicial.
- **Accesibilidad/UX** donde el diseño no define: estados de carga/error/offline con reintento, foco/ARIA, contraste (los tokens del manual ya cumplen AA), tap targets ≥44 px, `prefers-reduced-motion`, textos ≥17 px móvil, modo visual sin cifras también en lectores de pantalla. El temporizador "teatral" del elefante rosa se mantiene solo si es opcional.
- Textos del prototipo/manuales con "quemar", "ahorro", "déficit" se pasan por un **linter de lenguaje** (lista del Manual de Identidad) en CI para contenido.
- Rosa: regla "un elemento rosa por pantalla" y "nunca en urgencia/notificaciones" como test visual de componentes.
- Aviso/consentimiento: textos son borrador (revisión legal ecuatoriana pendiente); versionado y consentimientos separados por finalidad desde ya.
- Revisor profesional sin identidad registrada: campo administrativo `approval` sin inventarlo.

## 4. Plan de ejecución por fases

**Fase 0 — Cimientos (≈ medio sprint).** Monorepo, tooling, CI, Docker Compose (Postgres), tokens de diseño, linter de lenguaje, `docs/` con fuentes y matriz de decisiones. Estimación B1 formal tras esta fase.

**Fase 1 — Core y datos (B1).** Esquema Drizzle: perfil, evaluación versionada, catálogo/versiones, aprobación de contenido, plan, aceptación, sesión, desempeño, propuesta de cambio, consentimiento, `protection_state`, eventos. Auth por invitación, aislamiento por usuario, migraciones, seeds de contenido `demo`.

**Fase 2 — Lógica de negocio (B1).** `engine`: cribado y rutas E1–E5; clasificación A0/A1 por movimiento; selección explicable (variantes compatibles → dosis → composición 20/30 → calendario A/B/A–B/A/B); P-CARGA, P-SERIES, estancamiento; explicaciones por plantilla ligadas a códigos de decisión. Pruebas T01–T22 + INT01–INT05, INT10–INT15.

**Fase 3 — UI de entrenamiento (B1).** UI01–UI10: acceso, onboarding de 4 pantallas, Hoy, evaluación ramificada con borrador recuperable, propuesta, aviso/aceptación, sesión guiada (descanso, pausa, registro opcional), cierre, próxima sesión, historial/correcciones. Playwright E2E. **Entrega revisable de B1** + lista real/pendiente + resultados de pruebas.

**Fase 4 — B2 Coach.** Proveedor LLM, clasificador, 7 escenarios, D10, memoria limitada, acciones con aceptación; batería de 28 casos + variantes; fail-closed.

**Fase 5 — B3 Nutrición.** Esquema de componentes, 12 bases × 4 tamaños (demo→publicado según revisión), bebidas, sopas, swaps, cálculo determinista (property tests), modo visual persistente.

**Fase 6 — B4 Ciclo semanal y oferta.** Revisión dominical con cobertura, acuerdos, siguiente semana, oferta ilustrativa una vez, medición.

**Fase 7 — B5 Alfa privado.** Cohorte, observabilidad, soporte, reporte de fallos. No incluye despliegue público sin autorización.

## 5. Archivos críticos / reutilización

- Referencia visual y textos: prototipo v4 (`Blueprint_Bienestar…Prototipo_v4_Alfa_Ahu.html`, ya desempaquetado en el scratchpad): tokens, micro-frases `PHR`, estructura `PL2`, flujo de pantallas, lógica de swaps. Se reutiliza como especificación, no como código.
- Autoridad de reglas: `Ahu_04_…v02.md` (dosis, progresión), `Ahu_05_…` (precedencia, INT01–15), `Ahu_03_…` (evaluación Q01–Q15, consentimiento), `Ahu_02_…` (coach T01–T28), `Ahu_06_…` (NUT01–15), `Ahu_01_…` (D01–D12).

## 6. Verificación

- `pnpm test`: unit/propiedades del motor (T01–T22 de doc 04, INT01–INT15 de doc 05, NUT del doc 06), con registro: entrada, esperado, observado, versión de reglas.
- `pnpm e2e` (Playwright): onboarding → evaluación → propuesta → aceptación → sesión → cierre → reingreso; reintentos de aceptación; usuario A vs B.
- Revisión manual de dos perfiles distintos con propuestas distintas y explicables; modo oscuro/claro y 360 px.
- Linter de contenido contra términos vetados; comprobación de un único elemento rosa por pantalla.
- Reporte final: funciones reales vs. pendientes, limitaciones, instrucciones de ejecución. Sin despliegue público ni invitaciones.

## 7. Preguntas abiertas para el fundador (no bloquean Fase 0)

1. ¿Proveedor de correo para magic link y proveedor LLM preferido (por defecto Anthropic)?
2. ¿Hosting objetivo del Alfa privado (para decidir Postgres gestionado vs. contenedor)?
3. ¿Confirmas que el prototipo v4 es referencia visual y no debe portarse literalmente?

## 8. Decisiones registradas
- Hosting en AWS (ECS Fargate, RDS Postgres, SES, Secrets Manager, CloudWatch). Sin despliegue en B1.
- Coach (B2): Claude Sonnet 4.6 en Amazon Bedrock, detrás de `LlmProvider`. D10 corre antes y con independencia del modelo: capa determinista en el servidor (`packages/engine/src/protection.ts`) y, en B2, una segunda capa con el modelo.
- Prototipo v4: referencia visual, no se porta literalmente.
- B1 cerrado en lo técnico: correo por SES (`apps/api/src/mailer.ts`), límite de peticiones en Postgres (`ratelimit.ts`), bundle de producción con esbuild y `Dockerfile` (no construido aquí por falta de Docker). Detalle y pendientes en `docs/DEPLOY.md`.
- B2 (coach) construido: pipeline D10 → dolor → modo acompañamiento → modelo → guardias; propuestas idempotentes; memoria con confirmación; batería de 28 casos (`packages/content/src/coach-eval-cases.ts`). **No ejecutado contra Bedrock**; el ID del modelo se configura por entorno.
- El responsable profesional (G. Suco) revisa y aprueba los textos de seguridad; los recursos de ayuda (ECU 911, 171 op. 6, Aquí Estoy Chat, 1800 DELITO op. 5) los proporcionó y verificó él (2026-11-30).
- B3 (nutrición) construido: catálogo derivado con `core` + componentes separables, motor `plate.ts` puro, API `/nutrition/*` y `/plates`, sección «Comida» y tarjeta en el coach. Datos del Constructor: **demostración** hasta que G. Suco apruebe (`docs/REVISION_NUTRICION.md`).
