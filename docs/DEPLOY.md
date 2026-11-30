# Despliegue del Alfa en AWS — guía y lo que falta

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

## 6. Qué NO está hecho

- Infraestructura como código (VPC, RDS, ECS, ALB, IAM, Secrets Manager, alarmas).
- Construcción de la imagen en CI y su publicación en ECR.
- Rebotes/quejas de SES, WAF, retención de logs, alarmas, copias de seguridad.
- Revisión legal del aviso y de la política de privacidad; responsable humano y procedimiento de incidentes (D10).
- Revisión profesional de los textos de seguridad (`reviewed:false` en `packages/engine/src/protection.ts`).
