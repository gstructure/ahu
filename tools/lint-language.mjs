// Linter de lenguaje: términos vetados por el Manual de Identidad v0.2 y el Manual del Coach.
// Recorre packages/content y apps/web/src. Sale con código 1 si encuentra coincidencias.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, extname } from "node:path";

const BANNED = [
  /\bevita(r|s)?\b/i, /\bprohibid[oa]s?\b/i, /comida limpia/i, /quemar lo que comiste/i,
  /portarte bien/i, /\bpecado\b/i, /arruinaste todo/i, /rompiste tu racha/i,
  /sin excusas/i, /sin dolor no hay resultado/i, /sin ansiedad/i, /versión más ligera/i,
];
const ROOTS = ["packages/content", "apps/web/src"];
const EXT = new Set([".json", ".yaml", ".yml", ".md", ".ts", ".tsx"]);
let hits = 0;

function walk(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist") continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else if (EXT.has(extname(p)) && !name.endsWith(".test.ts")) scan(p);
  }
}
function scan(file) {
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    if (line.includes("lint-lang-ignore")) return; // excepción explícita (p. ej. el prompt que enumera lo que el modelo NO debe decir)
    for (const re of BANNED) if (re.test(line)) { hits++; console.error(`${file}:${i + 1}: término vetado ${re}`); }
  });
}
ROOTS.forEach(walk);
if (hits) { console.error(`\n${hits} coincidencia(s).`); process.exit(1); }
console.log("lint:lang OK");
