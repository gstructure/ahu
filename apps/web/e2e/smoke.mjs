// Recorrido completo en un navegador real. Requiere: API dev en :3001 (`pnpm --filter @ahu/api dev`)
// y la web en :5173 (`pnpm --filter @ahu/web dev`). Uso: node apps/web/e2e/smoke.mjs
import { readFileSync, rmSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE ?? "http://127.0.0.1:5173";
const LINK = process.env.AHU_DEV_LINK_FILE ?? "/tmp/ahu-dev-link.txt";
const SHOTS = process.env.SHOTS ?? "/tmp/ahu-shots";
mkdirSync(SHOTS, { recursive: true });
const results = [];
const ok = (name, cond, extra = "") => { results.push([name, !!cond]); console.log(`${cond ? "✓" : "✗"} ${name}${extra ? " — " + extra : ""}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "es-EC" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
const choose = (t) => page.locator("label.choice", { hasText: t }).first().click();
const shot = (n) => page.screenshot({ path: `${SHOTS}/${n}.png` });
/** Un solo elemento rosa por pantalla: cuenta botones con el color de acción. */
const pinkCount = () => page.evaluate(() => {
  const pink = getComputedStyle(document.documentElement).getPropertyValue("--elefante").trim();
  const hex = (c) => "#" + c.match(/\d+/g).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
  return [...document.querySelectorAll("button, a")].filter((e) => hex(getComputedStyle(e).backgroundColor).toLowerCase() === pink.toLowerCase()).length;
});

const PRESET = process.env.AHU_E2E_TOKEN; // contra el bundle de producción no hay archivo de enlace: se siembra un token
try { rmSync(LINK); } catch {}
await page.goto(BASE + "/");
await page.waitForURL(/\/entrar/);
ok("sin sesión redirige a /entrar", page.url().endsWith("/entrar"));
if (!PRESET) {
  await page.getByLabel("Tu correo").fill("demo@ahu.test");
  await page.getByRole("button", { name: "Enviarme el enlace" }).click();
  await page.getByText("Revisa tu correo").waitFor();
}
await shot("01-login");
await page.goto(`${BASE}/entrar?token=${PRESET ?? readFileSync(LINK, "utf8")}`);
await page.waitForURL(/\/onboarding/);
ok("el enlace da acceso y lleva al onboarding", true);

// Onboarding (4 pantallas)
await page.getByLabel("¿Qué edad tienes?").fill("34");
ok("onboarding 1: un solo rosa", (await pinkCount()) === 1);
await shot("02-onboarding-1");
await page.getByRole("button", { name: "Empezar" }).click();
await page.getByText("Gimnasio").waitFor();
await choose("Casa sin equipo");
ok("casa sin equipo muestra el límite antes de seguir", await page.getByText("todavía no está disponible en este Alfa").first().isVisible());
await choose("Casa con mancuernas");
await choose("Compartido");
await page.getByRole("button", { name: "Siguiente" }).click();
await choose("3 días"); await choose("30 minutos");
await page.getByRole("button", { name: "Siguiente" }).click();
await page.getByRole("button", { name: "Ir a Hoy" }).click();
await page.getByRole("heading", { name: "Preparemos tu entrenamiento" }).waitFor();
ok("Hoy no muestra plan antes de evaluar", !(await page.getByText("Sesión A").count()));
await shot("03-hoy-sin-evaluar");

// Recargar conserva el progreso (INT04)
await page.reload();
await page.getByRole("heading", { name: "Preparemos tu entrenamiento" }).waitFor();
ok("recargar conserva el onboarding", true);

// Evaluación
await page.getByRole("link", { name: "Preparar mi entrenamiento" }).click();
await page.getByText("Primero, cómo estás.").waitFor();
for (const name of ["symp", "cond", "preg", "pain"]) await page.locator(`input[name="${name}"][value="no"]`).check();
await choose("Ninguna");
await shot("04-evaluacion");
await page.getByRole("button", { name: "Siguiente" }).click();
await choose("Nunca he entrenado fuerza");
await page.getByRole("button", { name: "Siguiente" }).click();
for (const l of ["Mancuernas", "Banco ajustable", "Un apoyo estable", "Asiento con respaldo", "Espacio en el suelo"]) await choose(l);
await page.getByRole("button", { name: "Siguiente" }).click();
await page.getByRole("button", { name: "Ver mi propuesta" }).click();
await page.getByRole("heading", { name: "Dos sesiones que se alternan." }).waitFor();
ok("la propuesta muestra sesión A y B", (await page.getByText("Sesión A").count()) > 0 && (await page.getByText("Sesión B").count()) > 0);
ok("A0: una serie de 12–15", await page.getByText("1 serie de 12–15 repeticiones").first().isVisible());
ok("propuesta: un solo rosa", (await pinkCount()) === 1);
await shot("05-propuesta");

// Aceptar exige consentimiento explícito
const accept = page.getByRole("button", { name: "Aceptar y ver mi plan" });
ok("aceptar deshabilitado sin consentimiento", await accept.isDisabled());
await choose("He leído los límites y riesgos");
await accept.click();
await page.getByRole("heading", { name: "Hoy toca cuerpo completo" }).waitFor();
ok("plan aceptado: Hoy ofrece empezar", true);
await shot("06-hoy-aceptado");

// Sesión guiada
await page.getByRole("link", { name: "Empezar sesión" }).click();
await page.getByText(/Sesión A · ejercicio 1 de/).waitFor();
await shot("07-sesion");
await page.getByLabel("Repeticiones").first().fill("12");
await choose("Me quedó margen");
await choose("Lo hice con control");
await page.getByRole("button", { name: "Guardar serie" }).first().click();
await page.getByText("Serie guardada ✓").waitFor();
ok("registrar una serie funciona", true);
await page.getByRole("button", { name: "Terminar aquí" }).click();
await page.getByRole("heading", { name: "¿Cómo te fue?" }).waitFor();
await page.getByRole("button", { name: "Guardar y cerrar" }).click();
await page.getByRole("heading", { name: /Sesión (parcial|completa)/ }).waitFor();
ok("cierre deriva sesión parcial/completa", true);
await shot("08-cierre");
await page.getByRole("link", { name: "Volver a Hoy" }).click();
await page.getByRole("link", { name: "Historial" }).click();
await page.getByText("Sesión A").first().waitFor();
ok("historial muestra la sesión", true);

// D10: la tarjeta aparece, persiste y no bloquea el entrenamiento
const token = await page.evaluate(() => localStorage.getItem("ahu.token"));
const check = (text) => page.evaluate(async ([t, text]) => (await fetch("/api/protection/check", { method: "POST", headers: { authorization: "Bearer " + t, "content-type": "application/json" }, body: JSON.stringify({ text }) })).json(), [token, text]);
await page.goto(BASE + "/");
ok("estándar: sin tarjeta de acompañamiento", (await page.getByText("Vamos con calma").count()) === 0);
await check("hoy no ceno");
await page.reload();
await page.getByText("Vamos con calma").waitFor();
ok("ambigüedad: tarjeta con opción de aclarar", await page.getByRole("button", { name: "Fue un malentendido" }).isVisible());
ok("tarjeta D10: sigue un solo rosa", (await pinkCount()) === 1);
await shot("10-hoy-proteccion");
await page.getByRole("button", { name: "Fue un malentendido" }).click();
await page.getByText("Vamos con calma").waitFor({ state: "detached" });
ok("aclarar un malentendido levanta la tarjeta", true);
await check("No ceno para castigarme por el bolón");
await page.reload();
await page.getByText("Vamos con calma").waitFor();
ok("señal confirmada: sin opción de aclarar solo con un clic", (await page.getByRole("button", { name: "Fue un malentendido" }).count()) === 0);
ok("bajo protección, el entrenamiento sigue disponible", await page.getByRole("link", { name: "Empezar sesión" }).isVisible());
await page.getByText("hablarlo con un profesional").waitFor();
await shot("11-hoy-apoyo");

// Modo oscuro conserva un solo rosa
await page.emulateMedia({ colorScheme: "dark" });
await page.goto(BASE + "/");
await page.getByRole("link", { name: "Empezar sesión" }).waitFor();
ok("oscuro: un solo rosa en Hoy", (await pinkCount()) === 1);
await shot("09-hoy-oscuro");

ok("sin errores de consola", errors.length === 0, errors.slice(0, 2).join(" | "));
await browser.close();
const failed = results.filter(([, p]) => !p).length;
console.log(`\n${results.length - failed}/${results.length} comprobaciones OK. Capturas en ${SHOTS}`);
process.exit(failed ? 1 : 0);
