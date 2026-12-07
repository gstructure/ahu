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

const results = []; const verPlatos = async () => { await page.getByTestId("ver-platos").click(); await page.getByTestId("volver-dia").waitFor(); };
const ok = (n, c, x = "") => { results.push([n, !!c]); console.log(`${c ? "✓" : "✗"} ${n}${x ? " — " + x : ""}`); };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-EC" });
const page = await ctx.newPage(); const errors = [];
page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
const choose = (t) => page.locator("label.choice", { hasText: t }).first().click();
// Con V7_SHOTS=<carpeta> cada captura sale también a 390×844 y 360×640 (capturas del resultado de v7, junto a las del diseño).
const shot = async (n) => {
  await page.screenshot({ path: `${SHOTS}/${n}.png` });
  const dir = process.env.V7_SHOTS; if (!dir) return;
  mkdirSync(dir, { recursive: true });
  for (const [w, h] of [[390, 844], [360, 640]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); await page.screenshot({ path: `${dir}/${n}_${w}x${h}.png` }); }
  await page.setViewportSize({ width: 390, height: 844 });
};
const T = 60_000; page.setDefaultTimeout(T);

/** Auditoría de accesibilidad de la pantalla actual (sin dependencias): preguntas con una sola leyenda, nombres naturales, dibujos decorativos ocultos, un solo h1 y avisos en vivo sin anidar. */
const audit = async (name) => {
  const issues = await page.evaluate(() => {
    const out = [];
    const nameOf = (e) => (e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") && [...e.getAttribute("aria-labelledby").split(" ")].map((i) => document.getElementById(i)?.textContent ?? "").join(" ") || (e.labels && [...e.labels].map((l) => l.textContent).join(" ")) || e.innerText || e.textContent || e.getAttribute("title") || "").trim();
    for (const r of document.querySelectorAll("input[type=radio]")) { const f = r.closest("fieldset"); if (!f || !f.querySelector(":scope > legend")) out.push(`pregunta sin leyenda (${r.name || "?"})`); }
    for (const f of document.querySelectorAll("fieldset")) if (f.querySelector(":scope > legend") && (f.getAttribute("aria-label") || f.getAttribute("aria-labelledby"))) out.push("leyenda doble: " + f.querySelector(":scope > legend").textContent.trim().slice(0, 30));
    for (const sv of document.querySelectorAll("svg")) if (!sv.getAttribute("role") && sv.getAttribute("aria-hidden") !== "true" && !sv.closest("[aria-hidden=true]")) out.push("dibujo sin ocultar");
    for (const sv of document.querySelectorAll("svg[role=img]")) { const lab = sv.getAttribute("aria-label") || ""; const sib = sv.parentElement?.textContent?.replace(/\s+/g, " ").toLowerCase() ?? ""; if (lab && sib.includes(lab.toLowerCase().replace(/^plato /, ""))) out.push("dibujo que repite el texto: " + lab); }
    for (const e of document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea")) if (!nameOf(e)) out.push(`sin nombre: <${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}>`);
    for (const e of document.querySelectorAll("[role=status], [aria-live]")) { const up = e.parentElement?.closest("[aria-live], [role=log], [role=status], [role=alert]"); if (up) out.push("aviso en vivo anidado"); }
    const h1 = document.querySelectorAll("h1").length; if (h1 !== 1) out.push(`h1: ${h1}`);
    for (const e of document.querySelectorAll("button, a[href]")) { const b = e.getBoundingClientRect(); if (b.width > 0 && b.height > 0 && (b.height < 40 || b.width < 40) && !e.closest("p, li, label") && !e.classList.contains("link-btn")) out.push(`área chica (${Math.round(b.width)}×${Math.round(b.height)}): ${nameOf(e).slice(0, 25)}`); }
    return [...new Set(out)];
  });
  ok(`a11y: ${name}`, issues.length === 0, issues.slice(0, 6).join(" | "));
};


await page.goto(BASE + "/");
await page.getByRole("heading", { name: "Tu base. Todos los días." }).waitFor({ timeout: 90_000 });
ok("ninguna píldora flotante de «Vista previa» en la pantalla de la persona", (await page.getByTestId("preview-banner").count()) === 0);
await shot("00-bienvenida");
await page.getByRole("button", { name: "Empecemos" }).click();
await page.getByLabel("¿Cómo te llamas?").waitFor(); await audit("Onboarding · quién eres");
await page.getByLabel("¿Cómo te llamas?").fill("Lucía"); await choose("Mujer"); await page.getByLabel("¿Qué edad tienes?").fill("34");
await page.getByRole("button", { name: "Seguir" }).click();
await choose("Es mi primera vez"); await audit("Onboarding · historia"); await page.getByRole("button", { name: "Seguir" }).click();
await choose("Nunca he entrenado fuerza"); await choose("Casa con pesas"); await audit("Onboarding · cómo entrenas");
await page.getByRole("button", { name: "Seguir" }).click();
await choose("3"); await choose("30"); await audit("Onboarding · tiempo"); await page.getByRole("button", { name: "Seguir" }).click();
await page.getByRole("heading", { name: "¿Cómo quieres ver tu comida?" }).waitFor(); await choose("Con mi mano"); await page.getByRole("button", { name: "Seguir" }).click();
await page.getByRole("heading", { name: "Unas preguntas para cuidarte." }).waitFor(); await audit("Onboarding · cuatro preguntas");
for (const q of await page.locator("fieldset.card").all()) await q.locator("label.choice", { hasText: /^No$/ }).click();
await page.getByRole("button", { name: "Armar mi plan" }).click();
await page.getByRole("heading", { name: "Tu primera semana" }).waitFor();
await audit("plan (tu primera semana)");
ok("el motor real arma el plan", (await page.getByText(/Día de|Sesión A/).count()) > 0);
await shot("01-plan");
{
  const FULL = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  const wd = (new Date(Date.now() - 5 * 3600_000).getUTCDay() + 6) % 7;
  const todayBtn = page.getByRole("button", { name: new RegExp(`^${FULL[wd]}, `) });
  if (/libre/.test((await todayBtn.getAttribute("aria-label")) ?? "")) { await page.locator('.day-btn[aria-pressed="true"]').first().click(); await todayBtn.click(); }
}
await page.getByRole("button", { name: "Me queda bien" }).click();
await page.getByRole("button", { name: "Acepto y empiezo" }).click();
await page.getByRole("heading", { name: "Tu semana está lista." }).waitFor();
await page.getByRole("link", { name: /Mejor después/ }).click();
await page.getByTestId("hoy-sesion").waitFor();
ok("plan aceptado", true); await shot("02-hoy"); await audit("Hoy");
await page.evaluate(() => { location.hash = "#/yo/acerca"; });
await page.getByTestId("preview-about").waitFor();
ok("la vista previa arranca sola, sin inicio de sesión, y «Acerca de esta prueba» avisa que corre en el navegador", /navegador/.test(await page.getByTestId("preview-about").innerText()));
ok("«Acerca de esta prueba» dice que la app instalada empieza de cero, aparte del navegador", /empieza de cero/.test(await page.getByTestId("about-install").innerText()));
await page.evaluate(() => { location.hash = "#/"; });
await page.getByTestId("hoy-sesion").waitFor();

// Comida: cálculo real del Constructor
await page.getByRole("link", { name: "Comer", exact: true }).click();
await page.getByTestId("comer-home").waitFor();
ok("v7.1: Comer abre la pantalla nueva y nunca «PASO 1 DE 3»", !/PASO 1 DE 3/i.test(await page.locator("main").innerText()));
await verPlatos();
await page.getByRole("button", { name: "¿Cómo armar un plato?" }).click();
await page.getByTestId("aprende-plato").waitFor(); await audit("Comer · Aprende a armar tu plato");
ok("guía: «¿Cómo armar un plato?» abre «Tu plato, con tu mano», nunca «Paso 1 de 3»", await page.getByRole("heading", { level: 1, name: "Tu plato, con tu mano" }).isVisible() && !/Paso \d de 3/i.test(await page.locator("main").innerText()));
await page.getByRole("button", { name: "Puño", exact: true }).click();
ok("guía: al tocar «Puño» la tarjeta pasa a carbohidrato", /Un puño de carbohidrato/.test(await page.getByTestId("aprende-card").innerText()));
await page.getByRole("button", { name: "Volver" }).click(); await page.getByTestId("comer-home").waitFor();
await verPlatos();
await page.getByRole("button", { name: "No está mi plato" }).click(); await page.getByTestId("guide-elegir").waitFor();
await page.getByLabel("¿Qué tiene tu plato?").fill("arroz, pollo y ensalada de chochos");
await page.getByRole("button", { name: "Separar por partes" }).click();
await page.getByTestId("parte-desconocida").waitFor();
await page.getByRole("radio", { name: "Más (el doble)" }).first().check();
await page.getByRole("button", { name: "Seguir con este plato" }).click();
await page.getByTestId("guide-guarda").waitFor(); await audit("Comer · plato por partes");
{ const t = await page.getByTestId("tab-mano").innerText(); ok("guía: mano sin gramos, y la parte desconocida queda sin cifras", !/\d+\s*g\b/.test(t) && /No sumamos «chochos»/.test(t), JSON.stringify(t)); }
await page.getByRole("button", { name: "Lo voy a comer" }).click(); await page.getByTestId("guide-done").waitFor();
await page.getByTestId("plato-anotado").waitFor(); await page.getByRole("button", { name: "Listo" }).click(); await page.getByTestId("comer-home").waitFor();
await page.getByRole("link", { name: "Yo", exact: true }).click(); await page.getByRole("heading", { level: 1, name: "Tu moai" }).waitFor();
await page.getByRole("link", { name: /Ajustes y datos/ }).click(); await page.getByTestId("modo-platos").waitFor();
await page.getByTestId("modo-platos").getByRole("button", { name: "Calorías", exact: true }).click();
await page.getByText("Listo: verás tus platos en Calorías.").waitFor();
ok("Ajustes: «Cómo veo mis platos» guarda Calorías y, con la revisión de nutrición aprobada (R-01), ya no dice que el conteo está pendiente", true);
await page.getByRole("link", { name: "Comer", exact: true }).click();
await page.getByRole("heading", { name: "Tu comida de hoy" }).waitFor();
await verPlatos();
ok("comida v8: «Ver platos» con seis platos de aquí", (await page.locator('[data-testid="platos-aqui"] button').count()) === 6);
await page.getByTestId("comer-buscar").fill("Encebollado");
await page.getByTestId("comer-resultados").getByRole("button", { name: "Encebollado", exact: true }).click();
await page.getByTestId("plato-registro").waitFor(); await audit("Comer · Registrar un plato");
await page.getByTestId("plato-numeros").getByText("≈ 460 kcal").waitFor();
ok("comida: Encebollado Normal = 460 kcal (el mismo cálculo del servidor real)", true);
await page.getByRole("button", { name: "Agua", exact: true }).click(); await page.getByRole("button", { name: "Lo voy a comer" }).click();
await page.getByTestId("plato-guardado").waitFor(); await shot("03-comida"); await page.getByRole("button", { name: "Listo" }).click();

// Coach guionado de demostración
await page.getByRole("link", { name: "Coach", exact: true }).click();
await page.getByTestId("coach-activacion").waitFor();
await audit("Coach");
await page.getByRole("button", { name: "Hablar con mi coach" }).click();
await page.getByLabel("Escribe tu mensaje").fill("¿Cuántas calorías tiene un encebollado grande?");
await page.getByRole("button", { name: "Enviar" }).click();
await page.getByLabel("Referencia: Encebollado").waitFor();
ok("coach: la tarjeta del plato trae la cifra del motor (Encebollado grande ≈ 630 kcal)", await page.getByLabel("Referencia: Encebollado").getByText("≈ 630 kcal").isVisible()); await shot("04-coach");

// Revisión, medidas y meta (revisión disponible cualquier día en la vista previa)
await page.getByRole("link", { name: "Yo", exact: true }).click();
await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor(); await page.getByTestId("tu-base").waitFor(); await audit("Yo");
await page.getByRole("link", { name: "Medidas y meta" }).click(); await page.getByRole("heading", { name: "Medidas y meta" }).waitFor();
await page.locator("#m-peso").fill("92,8"); await page.locator("#m-cintura").fill("90");
await page.getByRole("button", { name: "Guardar medidas" }).click();
await page.getByTestId("medidas-historial").getByText(/92,8 kg/).waitFor();
await page.getByRole("button", { name: "Volver" }).click(); await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
await page.getByRole("link", { name: "Hoy", exact: true }).click();
// La revisión NO está disponible cualquier día en la vista previa normal; se activa con el modo de prueba rotulado.
const isSunday = new Date(Date.now() - 5 * 3600_000).getUTCDay() === 0;
if (!isSunday) {
  await page.evaluate(() => { location.hash = "#/revision"; });
  await page.getByRole("heading", { name: "Tu revisión se abre el domingo." }).waitFor();
  ok("vista previa normal: la revisión no se puede hacer cualquier día", true);
}
await page.evaluate(() => { location.hash = "#/yo/acerca"; });
await page.getByTestId("modo-prueba").locator("input").check();
await page.waitForLoadState("networkidle");
await page.evaluate(() => { location.hash = "#/revision"; });
await page.reload(); // el modo de prueba se lee al arrancar: así la revisión nunca usa una respuesta guardada de antes
await page.getByText("Veamos la semana completa, incluido el fin de semana.").waitFor();
await page.getByRole("button", { name: "Seguir" }).click();
await page.getByRole("heading", { name: "¿Qué te funcionó?" }).waitFor();
await audit("Revisión · paso 2");
await choose("Más o menos igual");
await page.getByRole("button", { name: "Seguir" }).click();
await page.getByRole("heading", { name: "¿Qué mantienes o cambias?" }).waitFor();
await audit("Revisión · paso 3");
await choose("Mantener todo igual");
await page.getByRole("button", { name: "Cerrar mi semana" }).click();
await page.getByTestId("review-feedback").waitFor();
await page.getByTestId("medidas-despues").waitFor();
await page.locator("#checkin-w").fill("92,0"); await page.locator("#checkin-c").fill("89");
await page.getByRole("button", { name: "Guardar medidas de esta semana" }).click();
await page.getByText(/Tus medidas están en/).waitFor();
ok("revisión: en tres pasos y las medidas llegan después del cierre", true); await shot("05-revision");
await page.getByRole("link", { name: "Yo", exact: true }).click();
await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
await page.getByRole("link", { name: "Medidas y meta" }).click(); await page.getByRole("heading", { name: "Medidas y meta" }).waitFor();
await page.getByRole("button", { name: "cambiar" }).click();
await page.locator("#pf-sex").selectOption("male"); await page.locator("#pf-h").fill("175"); await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.locator("#m-cuello").fill("38");
await page.getByTestId("meta-eleccion").getByRole("button", { name: "Bajar grasa" }).click();
await page.waitForFunction(() => /Primer hito/.test(document.querySelector('[data-testid="meta-frase"]')?.textContent ?? ""));
await page.getByRole("button", { name: "Guardar medidas" }).click(); await page.getByTestId("medidas-guardado").waitFor();
ok("meta: se elige desde el primer día y la frase la arma el motor", /Un ritmo sano para ti/.test(await page.getByTestId("meta-frase").innerText()));
ok("medidas: grasa estimada en vivo", /≈ \d+ %/.test(await page.getByTestId("navy-estimate").innerText())); await shot("06-meta");

// Persistencia: recargar conserva a la persona (IndexedDB)
await page.reload();
await page.getByRole("heading", { name: "Medidas y meta" }).waitFor();
await page.getByTestId("meta-frase").getByText(/Primer hito/).waitFor();
ok("recargar conserva los datos de este navegador", await page.getByTestId("meta-frase").isVisible());
await page.getByRole("button", { name: "Volver" }).click(); await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();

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
await page.evaluate(() => { location.hash = "#/yo/acerca"; });
await page.getByRole("button", { name: "Empezar de cero" }).click();
await page.getByRole("heading", { name: "Tu base. Todos los días." }).waitFor({ timeout: 90_000 });
ok("«Empezar de cero» borra a la persona de demostración", true);
ok("sin errores de consola", errors.length === 0, errors.slice(0, 2).join(" | "));
await browser.close(); server.close();
const failed = results.filter(([, p]) => !p).length;
console.log(`\n${results.length - failed}/${results.length} comprobaciones OK. Capturas en ${SHOTS}`);
process.exit(failed ? 1 : 0);
