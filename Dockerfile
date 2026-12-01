# syntax=docker/dockerfile:1
# Imagen única: la API y la web se sirven desde el mismo proceso y origen (Alfa).
# Construir desde la raíz del monorepo:  docker build -t ahu:local .

# ---- Construcción: instala, compila la web y empaqueta la API en un solo archivo ----
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo
COPY . .
# Solo lo que la app necesita (sin las herramientas de infraestructura).
RUN pnpm install --frozen-lockfile --filter "@ahu/api..." --filter "@ahu/web..."
RUN pnpm build:all

# ---- Ejecución: solo el bundle, las migraciones y la web compilada (sin node_modules) ----
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
# Paquete de certificados de RDS: la app valida el TLS hacia la base (AHU_DB_SSL=verify). NODE_EXTRA_CA_CERTS suma estos
# certificados a los de siempre, así SES y Bedrock siguen funcionando.
ADD --chown=node:node --chmod=644 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /app/rds-ca.pem
ENV NODE_EXTRA_CA_CERTS=/app/rds-ca.pem
# dist/ contiene server.mjs, migrations/ y web/ (ver apps/api/build.mjs)
COPY --from=build --chown=node:node /repo/apps/api/dist/ ./
USER node
EXPOSE 3001
# Liveness: el proceso responde. El ALB debe usar /api/ready (readiness: puede hablar con la base).
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--enable-source-maps", "server.mjs"]
