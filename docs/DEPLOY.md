# Despliegue del Alfa en AWS — guía y lo que falta

> **Guía paso a paso y lista de cosas creadas:** `docs/DESPLIEGUE_AWS.md`. La infraestructura está en `infra/` (AWS CDK) y el CI en `.github/workflows/`. Este documento conserva el detalle de variables y decisiones.

> Estado: **nada está desplegado** y no hay infraestructura como código. Este documento describe qué necesita la
> imagen para correr y qué pasos manuales quedan en la cuenta de AWS. Los textos legales y de seguridad siguen
> pendientes de revisión (ver `docs/PLAN.md`); no se debe invitar a usuarios reales antes de eso.

## 1. Qué es la imagen

Una sola imagen (`Dockerfile` en la raíz) sirve la **API bajo `/api`** y la **web** (SPA) desde el mismo proceso y
origen, así que no hay CORS. Contiene solo `server.mjs` (bundle de esbuild), `migrations/` y `web/`; no lleva `node_modules`.

```bash
pnpm install
pnpm build:all          # compila la web y empaqueta la API en apps/api/dist
docker build -t ahu:local .
```

> **No verificado:** la imagen no se pudo construir en el entorno de desarrollo (no había demonio de Docker). Sí se
> verificó el bundle con la misma disposición de archivos que la etapa final (`pnpm --filter @ahu/api test`,
> `pnpm e2e:bundle`). La primera construcción real de la imagen debe hacerse en CI o en una máquina con Docker.

Más adelante la web puede moverse a S3 + CloudFront sin tocar la API.

## 1b. Dominio: www.ahu.app

Valores para producción:

```
AHU_APP_URL=https://www.ahu.app
AHU_MAIL_FROM=Ahú <acceso@ahu.app>
```

- **Correo (SES):** verifica el dominio **`ahu.app`** completo (no solo `www`) como identidad, con DKIM, SPF y DMARC. Así el remitente `acceso@ahu.app` pasa las validaciones de los proveedores de correo.
- **Certificado TLS (ACM):** para `www.ahu.app` y también para `ahu.app`.
- **Un solo origen:** `ahu.app` (sin `www`) redirige con 301 a `https://www.ahu.app`. La sesión vive en el navegador por origen; si la gente entra por dos hosts, parece que «se cerró la sesión».
- **HSTS** en el balanceador o en CloudFront; `AHU_TRUST_PROXY=1` con un ALB, `2` con CloudFront + ALB.
- **Panel del responsable:** `https://www.ahu.app/admin`.
- **DNS: Route 53** (confirmado por el responsable). Con la zona `ahu.app` en Route 53, SES crea los registros DKIM con un clic y ACM valida el certificado por DNS; el apex y `www` apuntan al balanceador (o a CloudFront) con registros alias. Conviene añadir también los registros SPF y DMARC desde la misma zona.

## 2. Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `DATABASE_URL` | sí | Cadena de conexión a Postgres. **Secreto** (Secrets Manager). |
| `AHU_APP_URL` | sí | URL pública, `https://…` en producción. Se usa para el enlace del correo. |
| `AHU_MAIL_FROM` | sí | Remitente verificado en SES, p. ej. `Ahú <acceso@tu-dominio>`. |
| `AWS_REGION` | sí | Región de SES. |
| `AHU_ADMIN_KEY` | no | ≥ 16 caracteres. Sin ella, `/api/admin/*` responde 404. **Secreto.** |
| `AHU_TRUST_PROXY` | recomendada | Saltos de proxy: `1` detrás de un ALB, `2` con CloudFront + ALB. Sin ella, el límite de peticiones ve la IP del balanceador para todos. |
| `AHU_DB_POOL_MAX` | no (10) | Conexiones por tarea. Tareas × este valor debe caber en `max_connections` de RDS. |
| `PORT` | no (3001) | Puerto del contenedor. |
| `NODE_ENV` | sí | `production`. Con `production`, `AHU_ALLOW_DEMO` está prohibido y `AHU_APP_URL` debe ser https. |
| `AHU_ALLOW_DEMO` | **nunca en producción** | Habilita fichas sin recursos visuales (solo desarrollo). |

La configuración se valida al arrancar: si falta algo, el proceso termina nombrando la variable (nunca su valor).

## 3. SES (correo de acceso)

Credenciales: las del **rol de la tarea** de ECS (el código no usa llaves). Política mínima:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": "ses:SendEmail",
    "Resource": "arn:aws:ses:<region>:<cuenta>:identity/<dominio-o-correo-verificado>"
  }]
}
```

Pasos en la cuenta (nada de esto está hecho):

1. Verificar la identidad (dominio preferible) y configurar **DKIM** y SPF/DMARC.
2. **Salir del *sandbox* de SES**; en sandbox solo se puede enviar a direcciones verificadas.
3. Rebotes y quejas: **no hay manejo**. Hay que suscribir SNS al conjunto de configuración y decidir qué hacer con
   direcciones que rebotan. Con una cohorte pequeña se puede vigilar a mano al inicio.
4. Si el envío falla, la API responde igual (202) y registra `mail_send_failed` **sin** correo ni token; hay que poner una
   alarma de CloudWatch sobre ese evento o nadie se enterará de que los enlaces no llegan.

## 4. Base de datos (RDS Postgres)

- Las migraciones corren **al arrancar**, bajo un bloqueo asesor (`pg_advisory_lock`): si arrancan varias tareas a la vez,
  migra una sola. Son solo hacia adelante: un *rollback* de código no deshace una migración, así que las migraciones deben
  ser compatibles con la versión anterior durante un despliegue.
- **Pendiente de decidir y probar:** TLS hacia RDS. `node-postgres` valida el certificado cuando se usa `sslmode=require`;
  hace falta el paquete de CA de RDS (por ejemplo con `NODE_EXTRA_CA_CERTS`). No se probó contra RDS real.
- Copias de seguridad / PITR, retención y borrado de datos por solicitud del usuario: **sin definir**.

## 5. ALB / ECS

- Health check del *target group*: **`GET /api/ready`** (comprueba la base). `/api/health` es solo *liveness* (usado por el
  `HEALTHCHECK` de la imagen).
- El proceso atiende `SIGTERM`: deja de aceptar, termina lo en curso y cierra el pool. Poner `stopTimeout` ≥ 30 s.
- HSTS lo debe poner el ALB o CloudFront; la API ya envía `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` y CSP.
- Límite de peticiones en Postgres (adecuado para la cohorte del Alfa). A mayor escala: WAF en el ALB o Redis.

## 6. Coach (Amazon Bedrock)

El coach usa la API **Converse** de Bedrock con una herramienta forzada (`coach_turn`): el modelo solo devuelve una estructura que el servidor valida. El modelo previsto es **Claude Sonnet 4.6**; el **ID exacto del modelo o del perfil de inferencia debe confirmarse en tu cuenta** (no está escrito en el código a propósito).

| Variable | Descripción |
|---|---|
| `AHU_COACH_MODEL_ID` | ID del modelo o del perfil de inferencia en Bedrock. **Sin ella el coach queda deshabilitado** (responde `COACH_NOT_CONFIGURED`) y todo lo demás sigue funcionando. |
| `AHU_BEDROCK_REGION` | Región de Bedrock (por defecto `AWS_REGION`). |

Política IAM de la tarea (Converse usa el permiso `bedrock:InvokeModel`):

```json
{
  "Effect": "Allow",
  "Action": "bedrock:InvokeModel",
  "Resource": [
    "arn:aws:bedrock:<region>::foundation-model/<id-del-modelo>",
    "arn:aws:bedrock:<region>:<cuenta>:inference-profile/<id-del-perfil>"
  ]
}
```

- Hay que **habilitar el acceso al modelo** en la consola de Bedrock y revisar cuotas y *throttling* de la región.
- **Costo:** límites por usuario de 10 mensajes por minuto y 60 por día (fallan cerrado si el contador no responde). Cada llamada deja una fila en `coach_usage` (modelo, versión del prompt, tokens, latencia, resultado) **sin texto**; sirve para el coste por usuario activo.
- **Privacidad:** el coach envía al modelo el mensaje, hasta 3 turnos previos y un resumen mínimo del programa (días, minutos, lugar, quién cocina, sesiones recientes, recuerdos confirmados). **No** envía respuestas de salud. Los mensajes que activan D10 o el aviso de dolor **no** van al modelo ni se guardan. La conversación se conserva 30 días y la persona puede borrarla. *Falta verificar los términos de AWS sobre uso y retención de datos en Bedrock y la residencia de la región elegida.*
- **Evaluación:** `pnpm coach:eval` corre los casos del Manual del Coach contra el modelo real. **Aún no se ha ejecutado** (no había credenciales).

## 7. Nutrición (Constructor de Plato)

El catálogo nutricional se sirve **solo si el revisor aprobó todo** (`packages/content/src/nutrition/review.ts`) o si `AHU_ALLOW_DEMO=1`
(prohibido en producción). Hoy nada está aprobado: **en producción el Constructor responde «aún no tiene fichas revisadas»**, igual que
las fichas de entrenamiento sin recursos. Es intencional; se ve en `pnpm check:pilot`. Datos y hallazgos: `docs/REVISION_NUTRICION.md`.
El cálculo del Constructor tiene un límite propio de 300 peticiones por minuto y usuario (el resto, 240).

## 8. Qué NO está hecho

- Aplicar la infraestructura (ya está escrita en `infra/`, **sin desplegar**; ver `docs/DESPLIEGUE_AWS.md`).
- Primera construcción real de la imagen (ocurre en el CI de GitHub; aquí no había Docker activo).
- Salir del sandbox de SES (manual) y confirmar la suscripción de avisos (manual).
- Confirmado por el responsable el 2026-12-01: revisión jurídica favorable del aviso y de la política de datos (dada por un abogado; no hay documento en el repositorio) y procedimiento D10 (`docs/PILOTO_RESPONSABLE.md`).
- Aprobación de los textos de seguridad por el responsable (ver `docs/REVISION_TEXTOS_SEGURIDAD.md`; `pnpm check:pilot` falla mientras falte).
- Ejecución de `pnpm coach:eval` contra Bedrock y revisión humana de las respuestas.
- Consentimientos del coach aprobados por el responsable el 2026-12-01 (versión 1.0), con revisión jurídica favorable confirmada por él.
