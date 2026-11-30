// Empaqueta la API en un único dist/server.mjs (Node 22), sin tsx ni pglite.
// Incluye los paquetes del workspace; copia migraciones y, si existe, la web compilada (dist/web).
import { build } from "esbuild";
import { cpSync, existsSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
await build({
  entryPoints: ["src/server.ts"],
  outfile: "dist/server.mjs",
  bundle: true, platform: "node", target: "node22", format: "esm",
  // pglite es solo de pruebas/desarrollo; pg-native es opcional en pg.
  external: ["@electric-sql/pglite", "pg-native"],
  // Algunas dependencias CJS usan require() de módulos internos de Node.
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  sourcemap: true, legalComments: "none", logLevel: "info",
});
cpSync("migrations", "dist/migrations", { recursive: true });
if (existsSync("../web/dist/index.html")) cpSync("../web/dist", "dist/web", { recursive: true });
else console.warn("aviso: apps/web/dist no existe; la imagen no incluirá la web (ejecuta `pnpm build:all`)");
