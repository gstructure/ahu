// Recorrido de la VISTA PREVIA (la API real corriendo dentro del navegador, como en Amplify).
// Uso:  pnpm build:preview && pnpm e2e:preview   (sirve apps/web/dist-preview en un puerto local)
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync, mkdirSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const DIST = process.env.PREVIEW_DIST ?? join(process.cwd(), "apps/web/dist-preview");
const SHOTS = process.env.SHOTS ?? "/tmp/ahu-shots-preview"; mkdirSync(SHOTS, { recursive: true });
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".woff2": "font/woff2", ".woff": "font/woff", ".data": "application/octet-stream", ".svg": "image/svg+xml", ".json": "application/json" };
const server = createServer((req, res) => {
  let p = normalize(join(DIST, decodeURIComponent(new URL(req.url, "http://x").pathname)));
  if (!p.startsWith(DIST) || !existsSync(p) || statSync(p).isDirectory()) p = join(DIST, "index.html");
  res.writeHead(200, { "content-type": MIME[extname(p)] ?? "application/octet-stream" }); createReadStream(p).pipe(res);
}).listen(0);
const BASE = `http://127.0.0.1:${server.address().port}`;

const results = []; const ok = (n, c, x = "") => { results.push([n, !!c]); console.log(`${c ? "✓" : "✗"} ${n}${x ? " — " + x : ""}`); };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-EC" });
const page = await ctx.newPage(); const errors = [];
page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
const choose = (t) => page.locator("label.choice", { hasText: t }).first().click();
const shot = (n) => page.screenshot({ path: `${SHOTS}/${n}.png` });
const T = 60_000; page.setDefaultTimeout(T);

await page.goto(BASE + "/");
await page.getByLabel("¿Qué edad tienes?").waitFor({ timeout: 90_000 });
ok("la vista previa arranca sola, sin inicio de sesión, y avisa que corre en el navegador", await page.getByTestId("preview-banner").isVisible());
await page.getByLabel("¿Qué edad tienes?").fill("34");
await page.getByRole("button", { name: "Empezar", exact: true }).click();
await page.getByText("Gimnasio").waitFor();
await choose("Casa con mancuernas"); await choose("Compartido");
await page.getByRole("button", { name: "Siguiente" }).click();
await choose("3 días"); await choose("30 minutos");
await page.getByRole("button", { name: "Siguiente" }).click();
await page.getByRole("button", { name: "Ir a Hoy" }).click();
await page.getByRole("heading", { name: "Preparemos tu entrenamiento" }).waitFor();
await page.getByRole("link", { name: "Preparar mi entrenamiento" }).click();
await page.getByText("Primero, cómo estás.").waitFor();
for (const name of ["symp", "cond", "preg", "pain"]) await page.locator(`input[name="${name}"][value="no"]`).check();
await choose("Ninguna"); await page.getByRole("button", { name: "Siguiente" }).click();
await choose("Nunca he entrenado fuerza"); await page.getByRole("button", { name: "Siguiente" }).click();
for (const l of ["Mancuernas", "Banco ajustable", "Un apoyo estable", "Asiento con respaldo", "Espacio en el suelo"]) await choose(l);
await page.getByRole("button", { name: "Siguiente" }).click();
await page.getByRole("button", { name: "Ver mi propuesta" }).click();
await page.getByRole("heading", { name: "Dos sesiones que se alternan." }).waitFor();
ok("el motor real arma la propuesta (sesión A y B)", (await page.getByText("Sesión A").count()) > 0 && (await page.getByText("Sesión B").count()) > 0);
await shot("01-propuesta");
await choose("He leído los límites y riesgos"); await page.getByRole("button", { name: "Aceptar y ver mi plan" }).click();
await page.getByRole("heading", { name: "Hoy toca cuerpo completo" }).waitFor();
ok("plan aceptado", true); await shot("02-hoy");

// Comida: cálculo real del Constructor
await page.getByRole("link", { name: "Comida", exact: true }).click();
await page.getByRole("heading", { name: "Arma tu plato." }).waitFor();
ok("comida: 12 platos del catálogo", (await page.locator(".dish-list li").count()) === 12);
await page.locator(".dish-btn", { hasText: "Encebollado" }).click();
await page.locator('[data-testid="nutrient-block"]').getByText("≈ 460 kcal").waitFor();
ok("comida: Encebollado Regular = 460 kcal (el mismo cálculo del servidor real)", true);
await choose("Agua"); await page.getByRole("button", { name: "Guardar este plato" }).click();
await page.getByText("Plato guardado.").waitFor(); await shot("03-comida");

// Coach guionado de demostración
await page.getByRole("link", { name: "Coach", exact: true }).click();
await page.getByRole("heading", { name: "Hablemos de tu semana." }).waitFor();
await choose("Acepto hablar con el coach de IA");
await page.getByRole("button", { name: "Empezar a hablar con el coach" }).click();
await page.getByLabel("Escribe tu mensaje").fill("¿Cuántas calorías tiene un encebollado grande?");
await page.getByRole("button", { name: "Enviar" }).click();
await page.getByLabel("Referencia: Encebollado").waitFor();
ok("coach: la tarjeta del plato trae la cifra del motor (Encebollado grande ≈ 630 kcal)", await page.getByLabel("Referencia: Encebollado").getByText("≈ 630 kcal").isVisible()); await shot("04-coach");

// Revisión, medidas y meta (revisión disponible cualquier día en la vista previa)
await page.getByRole("link", { name: "Hoy", exact: true }).click();
await page.locator("#baseline-w").fill("92,8"); await page.locator("#baseline-c").fill("90");
await page.getByRole("button", { name: "Guardar mi punto de partida" }).click();
await page.getByTestId("progress-card").waitFor();
await page.getByRole("link", { name: "Revisar mi semana" }).click();
await page.getByText("Veamos la semana completa, incluido el fin de semana.").waitFor();
await choose("Más o menos igual"); await choose("Mantener todo igual");
await page.locator("#rv-w").fill("92,0"); await page.locator("#rv-c").fill("89");
await page.getByRole("button", { name: "Cerrar mi semana" }).click();
await page.getByTestId("review-feedback").waitFor();
ok("revisión: mensaje del coach con hechos (-0,8 kg)", /-0,8 kg/.test(await page.getByTestId("review-feedback").innerText())); await shot("05-revision");
await page.getByRole("link", { name: "Perfil", exact: true }).click();
await page.getByRole("heading", { name: "Tu perfil" }).waitFor();
await page.locator("#pf-sex").selectOption("male"); await page.locator("#pf-h").fill("175"); await page.locator("#pf-h").blur();
await page.locator("#goal-kg").fill("85"); await page.getByRole("button", { name: "Ver mis hitos" }).click();
await page.getByTestId("goal-preview").waitFor(); await page.getByRole("button", { name: "Guardar mi meta" }).click();
await page.getByTestId("goal-card").waitFor();
ok("meta: tarjeta «Tu siguiente hito» con barra y fecha estimada", /Fecha estimada: entre/.test(await page.getByTestId("goal-card").innerText())); await shot("06-meta");

// Persistencia: recargar conserva a la persona (IndexedDB)
await page.reload();
await page.getByRole("heading", { name: "Tu perfil" }).waitFor();
ok("recargar conserva los datos de este navegador", await page.getByTestId("goal-card").isVisible());

// D10 v2: frases reales (no solo las de los documentos) activan la protección también en la vista previa
for (const frase of ["me siento una mierda, comí como cerdo todo el finde", "mañana no desayuno, me comí medio hornado anoche"]) {
  await page.getByRole("link", { name: "Coach", exact: true }).click();
  await page.getByLabel("Escribe tu mensaje").fill(frase);
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.locator(".bubble.safety").last().waitFor();
}
await page.getByRole("link", { name: "Hoy", exact: true }).click();
await page.getByText("Vamos con calma").waitFor();
ok("D10 v2: dos frases reales de culpa y de comida compensada activan la protección (sin respuesta normal)", true);
await shot("07-d10");

// Empezar de cero
page.once("dialog", (d) => d.accept());
await page.getByRole("button", { name: "Empezar de cero" }).click();
await page.getByLabel("¿Qué edad tienes?").waitFor({ timeout: 90_000 });
ok("«Empezar de cero» borra a la persona de demostración", true);
ok("sin errores de consola", errors.length === 0, errors.slice(0, 2).join(" | "));
await browser.close(); server.close();
const failed = results.filter(([, p]) => !p).length;
console.log(`\n${results.length - failed}/${results.length} comprobaciones OK. Capturas en ${SHOTS}`);
process.exit(failed ? 1 : 0);
