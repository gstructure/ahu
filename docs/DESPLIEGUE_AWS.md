# Despliegue en AWS — guía paso a paso (sin tecnicismos)

> **Estado:** todo está listo como código, pero **nada está desplegado**. Nada se despliega solo: el despliegue es un botón de GitHub que solo tú pulsas
> (y que además puede exigir tu aprobación). Estas son las decisiones y pasos que quedan de tu lado.

## Si ya creaste una app en AWS Amplify
Amplify Hosting solo publica páginas estáticas: sirve las pantallas, pero **no el servidor ni la base de datos** que Ahú necesita para entrar y guardar datos. Además, este repositorio no tiene la configuración (`amplify.yml`) que Amplify requiere para un monorepo, por eso `main.…amplifyapp.com` muestra «página no encontrada». **No hace falta arreglarlo: Amplify no se usa.** Para evitar choques:
1. En Amplify → tu app → **Hosting → Custom domains**: si `ahu.app` o `www.ahu.app` están asociados, quita la asociación. Amplify pudo crear registros en Route 53 para ellos: bórralos (si quedan, el despliegue falla por registros duplicados).
2. Cuando la app nueva ya funcione en `https://www.ahu.app`, **borra o desconecta la app de Amplify** (App settings → General → Delete app), para que deje de construir en cada cambio de `main`.

## Qué se crea (todo en tu cuenta de AWS)
| Pieza | Para qué |
|---|---|
| Red propia (VPC) sin NAT | Aislar la app y la base. Sin NAT ahorra ~USD 32/mes. |
| Base de datos Postgres 16 (RDS, `db.t4g.micro`) | Guarda los datos. Cifrada, **copias automáticas de 7 días** (se puede volver a cualquier minuto de esa semana) y protegida contra borrado. |
| Repositorio de imágenes (ECR) | Guarda las versiones de la app (las 20 últimas). |
| Servidor de la app (ECS Fargate, 1 tarea) | Corre la app; si una versión nueva falla, **vuelve sola a la anterior**. Puede crecer a 2 tareas si hay carga. |
| Balanceador con HTTPS | `https://www.ahu.app`. Certificado automático. `ahu.app` redirige a `www.ahu.app`. |
| DNS (Route 53) | Registros de `www` y del dominio raíz hacia el balanceador. |
| Correo de acceso (SES) | Envía el enlace de entrada desde `acceso@ahu.app` (con DKIM). Rebotes y quejas te llegan por correo. |
| Firewall (WAF) | Reglas de AWS contra tráfico malicioso + límite por IP. |
| Alarmas (CloudWatch) → tu correo | Correo de acceso caído, app caída, errores 5xx, base con poco espacio/CPU/conexiones, errores y coach caído. |
| Secretos (Secrets Manager) | La contraseña de la base y la clave del panel `/admin` las genera AWS; **nadie las escribe ni las pega**. |

**Costo aproximado (24/7, `us-east-1`, ~USD 60 a 80 al mes):** balanceador ~20 · app ~18 · base ~15 · firewall ~8 · registros, secretos y DNS ~3.
Más el uso de Bedrock (el coach), que depende de cuánta gente lo use. Son estimaciones: confírmalas en la calculadora de precios de AWS antes de aprobar.

## Antes de empezar: lo que necesito de ti
1. **ID de tu cuenta de AWS** (12 dígitos; arriba a la derecha en la consola).
2. **ID de la zona de Route 53** de `ahu.app`: Route 53 → Zonas alojadas → `ahu.app` → «ID de zona» (empieza con `Z`).
3. **Región** (por defecto `us-east-1`, que es la más cercana a Ecuador con Bedrock). Dime si prefieres otra.
4. **Registros que ya existan:** si en la zona ya hay registros `A`/`AAAA` de `www.ahu.app` o `ahu.app`, **bórralos antes** (si no, el despliegue falla).
5. **Modelo del coach (opcional):** el ID del modelo o perfil de Bedrock. Sin él el coach queda desactivado y todo lo demás funciona. Antes, en la consola de **Bedrock → Acceso a modelos**, solicita acceso a Claude Sonnet.

## Paso único 1 — Preparar AWS (una sola vez, ~10 minutos, en CloudShell)
Abre **AWS CloudShell** (el icono `>_` de la consola, con tu usuario administrador) y pega, reemplazando los valores:

```bash
git clone https://github.com/gstructure/ahu.git && cd ahu && corepack enable && pnpm install --frozen-lockfile
cd infra
export AHU_HOSTED_ZONE_ID=ZXXXXXXXXXXXXX     # tu ID de zona
export AHU_ALERT_EMAIL=guillermo@moai.ec     # correo de avisos
npx cdk bootstrap                            # prepara la cuenta para CDK
npx cdk deploy AhuGithub                     # crea el acceso de GitHub, sin llaves guardadas
```

Esto **no despliega la app**: solo crea el rol que permite a GitHub desplegar cuando tú lo pidas. Si la cuenta ya tenía un proveedor OIDC de GitHub, avísame y se ajusta.

## Paso único 2 — Configurar GitHub (una sola vez)
En el repositorio → **Settings → Environments → New environment** → nombre `produccion` → marca **Required reviewers** y agrégate a ti. Así, aunque alguien lance el despliegue, **no avanza sin tu aprobación**.
En **Settings → Secrets and variables → Actions → Variables** crea (son datos, no secretos):
`AHU_AWS_ACCOUNT_ID`, `AHU_HOSTED_ZONE_ID`, `AHU_ALERT_EMAIL`, `AHU_AWS_REGION`.

## Desplegar (cada vez que quieras publicar)
**Actions → «Desplegar a AWS» → Run workflow** → escribe `DESPLEGAR` (y el ID del modelo del coach si lo tienes) → aprueba cuando GitHub te lo pida.
El flujo verifica todo, crea la base y el correo, construye y publica la imagen y arranca la app. La **primera vez** tarda ~25 minutos (el certificado espera a DNS).
Para **volver atrás**: vuelve a ejecutar el despliegue desde un commit anterior; además, si una versión nueva no arranca, ECS la revierte sola.

## Después del primer despliegue
1. **Confirma el correo de avisos:** AWS te envía un mensaje de confirmación de SNS; ábrelo y acepta. Sin eso no llegan las alarmas.
2. **Sal del «sandbox» de SES** (obligatorio): en SES → *Account dashboard* → *Request production access*. Mientras estés en sandbox solo se puede enviar a correos verificados, y tus invitados no recibirán el enlace.
3. **Lee la clave del panel:** Secrets Manager → `ahu/admin-key` → *Retrieve secret value*. Úsala en `https://www.ahu.app/admin`. No la compartas por chat.
4. **Invita a la primera persona** desde el panel y comprueba que le llega el correo y que puede entrar.
5. **Coach:** con el modelo configurado, pídeme correr la batería `pnpm coach:eval` (necesita credenciales mínimas de Bedrock; las veremos aparte).

## Qué NO cubre esto (decide más adelante)
- Dos zonas de disponibilidad para la base (`AHU_DB_MULTI_AZ=1`, ~el doble de costo de la base): para un Alfa pequeño no hace falta.
- Un entorno de pruebas separado (no existe: hay un solo entorno, `produccion`).
- Borrado de datos por solicitud de una persona y su política de retención más allá de las copias de 7 días (ver `docs/DEPLOY.md` §4).
- La base **no se borra sola** aunque elimines el despliegue (queda una copia final); eso es intencional.

## Cómo se comprobó (sin tocar tu cuenta)
- Las plantillas de CloudFormation se generan sin credenciales (`pnpm --filter @ahu/infra synth`) y 18 pruebas verifican las propiedades de seguridad (base cifrada y no pública, solo el balanceador abierto, credenciales desde Secrets Manager, permisos mínimos, rol de GitHub restringido al repositorio y entorno, alarmas, WAF, redirecciones, HSTS).
- El proceso de construcción de la imagen se simuló en una copia limpia. **La imagen de Docker no se pudo construir aquí** (no hay Docker activo): la primera construcción real ocurre en el CI de GitHub (`ci.yml`, trabajo «imagen») y debes ver ese trabajo en verde antes de desplegar.
- **No se ha desplegado nada ni probado contra AWS real.** El primer despliegue puede requerir ajustes; por eso conviene hacerlo juntos.
