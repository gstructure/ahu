# Activar el coach real en la vista previa

La función de relevo es la única pieza nueva en AWS. No guarda datos, no tiene base de datos y no usa llaves: llama a Bedrock con su propio rol.

## Qué necesitas
1. **Un usuario de AWS con permisos para desplegar** (por ejemplo `AdministratorAccess`, solo para este paso; bórralo o desactívalo después). El usuario que solo tiene `bedrock:InvokeModel` no alcanza para desplegar. Crea una clave nueva para él y **no la pegues en el chat**.
2. El modelo habilitado en Bedrock (ya lo probaste con `pnpm coach:eval`): `us.anthropic.claude-sonnet-4-6`.

## Pasos (en Ubuntu/WSL, en la carpeta `ahu`)
```bash
git checkout main && git pull && pnpm install
export AWS_ACCESS_KEY_ID="<clave-del-usuario-que-despliega>"
export AWS_SECRET_ACCESS_KEY="<secreto>"
export AWS_REGION="us-east-1"
export AHU_COACH_MODEL_ID="us.anthropic.claude-sonnet-4-6"
export AHU_PREVIEW_ORIGIN="https://main.d2hzg36ktv0er3.amplifyapp.com"
pnpm --filter @ahu/infra exec cdk bootstrap          # solo la primera vez en la cuenta/región
pnpm --filter @ahu/infra coach-preview:deploy
```
Al terminar, la salida muestra `AhuCoachRelay.RelayUrl = https://….lambda-url.us-east-1.on.aws/`.

## Conectar la vista previa
En Amplify → tu app → **Hosting → Environment variables**, agrega `VITE_COACH_RELAY_URL` con esa dirección y **vuelve a desplegar** la rama `main` (Redeploy this version). Ya no hacen falta `AHU_AWS_ACCESS_KEY_ID` ni `AHU_AWS_SECRET_ACCESS_KEY`.

## Recomendado
- En AWS → **Billing → Budgets**, crea un presupuesto mensual con alerta (la dirección de la función es pública; el tope de 5 llamadas simultáneas y los límites de tamaño acotan el abuso, pero un presupuesto avisa).
- Para apagarlo: borra la variable `VITE_COACH_RELAY_URL` en Amplify y redespliega (vuelve el coach de muestra), o `cdk destroy AhuCoachRelay`.
