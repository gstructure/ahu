// Linter de lenguaje: términos vetados por el Manual de Identidad v0.2 y el Manual del Coach.
// Recorre packages/content y apps/web/src. Sale con código 1 si encuentra coincidencias.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, extname } from "node:path";

const BANNED = [
  /\bevita(r|s)?\b/i, /\bprohibid[oa]s?\b/i, /comida limpia/i, /quemar lo que comiste/i,
  /portarte bien/i, /\bpecado\b/i, /arruinaste todo/i, /rompiste tu racha/i,
  /te extra(?:ñ|n)amos/i, /\bdías? sin (?:entrenar|venir|registrar)\b/i, /\bllevas \d+ días? sin\b/i, /\bhace (?:mucho|días) que no (?:vienes|entrenas|abres)\b/i, /\bperdiste (?:tu|la) (?:racha|constancia)\b/i,
  /sin excusas/i, /sin dolor no hay resultado/i, /sin ansiedad/i, /versión más ligera/i,
  // v6 (anexo 17b §9 y encargo bloque 6): lo que el coach nunca dice. Emoción simulada, etiquetas de rasgo, historia personal, «trampa» y elogio genérico.
  /\bme (?:alegra|encanta|emociona|preocupa|preocup[eé]|decepciona)\b/i, /\bestoy orgullos[oa]\b/i, /\borgullos[oa] de ti\b/i, /\bte extra(?:ñ|n)(?:é|e|amos)\b/i, /\bme duele que\b/i, /\bme siento\b/i,
  /\beres (?:evitativ[oa]|de (?:los|las) que|flo[jx][oa]|ansios[oa])\b/i, /\btienes un patr(?:ó|o)n de\b/i, /\bsiempre haces\b/i, /\bnunca terminas\b/i, /\bte autosaboteas\b/i,
  /\btu infancia\b/i, /\btu ni(?:ñ|n)ez\b/i, /\bde peque(?:ñ|n)[oa]\b/i, /\btus padres\b/i, /\btu familia te\b/i, /\bun trauma\b/i,
  /\bsin castigo\b/i, /\bno se cobra (?:el|la|los|las|lo|tu|tus)\b/i, /\b[Cc]astigo\b/, /\bcomida trampa\b/i, /\btrampa\b/i, /\bindetenible\b/i, /\bsigue así\b/i, /¡excelente!/i, /\bcrack\b/i, /\b[Ss]esi(?:ó|o)n [AB]\b/,
];
// v2 (encargo §5.7): el texto principal nunca habla de lo que Ahú no hace. Los límites, avisos y fuentes viven en un «¿Por qué?» o en
// claves de seguridad/legales; ahí se marcan con `lint-lang-allow: why|legal|safety` en la misma línea (o el archivo está en SAFETY_FILES).
const SELF_LIMITING = [/\binvent(?:ar|amos|ado|ada|arlos|arlas)\b/i, /\baún no\b/i, /\btodavía no\b/i, /\bdemostraci(?:ón|on|ones)\b/i, /\bpendiente de revisi/i];
const SAFETY_FILES = ["packages/content/src/safety.ts"];
// Pantallas y textos que se migran en los bloques 4 y 5 del encargo; la lista solo puede ENCOGER (cada bloque quita las suyas).
const PENDING_MIGRATION = [];
let migrationHits = 0;
const ROOTS = ["packages/content", "apps/web/src", "apps/api/src/llm.ts"];
const EXT = new Set([".json", ".yaml", ".yml", ".md", ".ts", ".tsx"]);
let hits = 0;

function walk(dir) {
  if (!existsSync(dir)) return;
  if (statSync(dir).isFile()) { scan(dir); return; }
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name === "coach-eval-cases.ts") continue; // casos de evaluación: contienen a propósito las frases que el coach no debe decir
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
    const trimmed = line.trim();
    const isComment = /^(?:\/\/|\*|\/\*)/.test(trimmed);
    if (!isComment && !line.includes("lint-lang-allow") && !SAFETY_FILES.some((f) => file.endsWith(f)) && SELF_LIMITING.some((re) => re.test(line))) {
      if (PENDING_MIGRATION.some((f) => file.endsWith(f))) migrationHits++;
      else { hits++; console.error(`${file}:${i + 1}: frase autolimitante en texto principal (muévela a «¿Por qué?» o márcala lint-lang-allow:why)`); }
    }
  });
}
ROOTS.forEach(walk);
if (hits) { console.error(`\n${hits} coincidencia(s).`); process.exit(1); }
console.log(`lint:lang OK${migrationHits ? ` (${migrationHits} frases autolimitantes pendientes de migrar en bloques 4 y 5)` : ""}`);
