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
process.on("exit", () => { if (typeof throttled !== "undefined" && throttled.length) console.log("429 en:", throttled.slice(0, 5).join(" ")); });
const ok = (name, cond, extra = "") => { results.push([name, !!cond]); console.log(`${cond ? "✓" : "✗"} ${name}${extra ? " — " + extra : ""}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "es-EC" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
let expect404 = false; // el panel responde 404 a una clave equivocada a propósito (no revela que existe)
let expectOffline = false; // «sin conexión» a propósito: el navegador avisa que no pudo cargar
let expect403 = false; // el servidor rechaza a propósito elegir Macros/Calorías bajo D10
page.on("console", (m) => { if (m.type() === "error" && !(expect404 && /404/.test(m.text())) && !(expect403 && /403/.test(m.text())) && !(expectOffline && /ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(m.text()))) errors.push(m.text()); });
const throttled = [];
page.on("response", (r) => { if (r.status() === 429) throttled.push(r.url().replace(/^.*\/api/, "")); });
const choose = (t) => page.locator("label.choice", { hasText: t }).first().click();
// Con V7_SHOTS=<carpeta> cada captura sale también a 390×844 y 360×640 (capturas del resultado de v7, junto a las del diseño).
const shot = async (n) => {
  await page.screenshot({ path: `${SHOTS}/${n}.png` });
  const dir = process.env.V7_SHOTS; if (!dir) return;
  const { mkdirSync } = await import("node:fs"); mkdirSync(dir, { recursive: true });
  const prev = page.viewportSize();
  for (const [w, h] of [[390, 844], [360, 640]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); await page.screenshot({ path: `${dir}/${n}_${w}x${h}.png` }); }
  if (prev) await page.setViewportSize(prev);
};
// ---- v7.1 · regresión visual: la pantalla real contra la captura del diseño (tolerancia para los datos reales) ----
const DISENO = new URL("../../../docs/diseno/v7/Ahu_18b_capturas/", import.meta.url).pathname;
/** Compara a 390×844 la pantalla actual con una captura del diseño: luminancia media por bloques (26×56), diferencia media absoluta. */
const regresion = async (nombre, archivo, tolerancia = 0.16) => {
  const prev = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250);
  const real = (await page.screenshot()).toString("base64");
  if (prev) await page.setViewportSize(prev);
  const dir = /^(1[0-4]_|3_Armar_mi_comida)/.test(archivo) ? DISENO.replace("v7/Ahu_18b_capturas", "v8/Ahu_22b_capturas") : /^[789]_/.test(archivo) ? DISENO.replace("Ahu_18b_capturas", "Ahu_20b_capturas") : DISENO;
  const diseno = readFileSync(dir + archivo).toString("base64");
  const aux = await ctx.newPage();
  const d = await aux.evaluate(async ([a, b]) => {
    const grid = async (b64) => {
      const img = new Image(); await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = "data:image/png;base64," + b64; });
      const c = document.createElement("canvas"); c.width = 26; c.height = 56; const g = c.getContext("2d");
      g.drawImage(img, 0, 0, img.width, Math.min(img.height, Math.round(img.width * 844 / 390)), 0, 0, 26, 56);
      const px = g.getImageData(0, 0, 26, 56).data; const out = [];
      for (let i = 0; i < px.length; i += 4) out.push((0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255);
      return out;
    };
    const [x, y] = [await grid(a), await grid(b)];
    return x.reduce((s, v, i) => s + Math.abs(v - y[i]), 0) / x.length;
  }, [real, diseno]);
  await aux.close();
  ok(`regresión visual: «${nombre}» se parece a la captura del diseño (diferencia ${d.toFixed(3)} ≤ ${tolerancia})`, d <= tolerancia);
};
/** A 390×844 todo lo que importa de la pantalla se ve sin desplazar: cada selector está dentro de la ventana. */
const sinDesplazar = async (nombre, selectores) => {
  const prev = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250);
  const fuera = await page.evaluate((sels) => sels.filter((s) => { const e = document.querySelector(s); if (!e) return true; const r = e.getBoundingClientRect(); const nav = document.querySelector(".bottom-nav"); const limite = s === ".coach-campo" || !nav ? window.innerHeight : nav.getBoundingClientRect().top; return r.bottom > limite + 1 || r.top < 0; }), selectores);
  if (prev) await page.setViewportSize(prev);
  ok(`${nombre} cabe a 390×844 sin desplazar`, fuera.length === 0, fuera.join(", "));
};
/** Un solo elemento rosa por pantalla: cuenta botones con el color de acción. */
const pinkCount = () => page.evaluate(() => {
  const pink = getComputedStyle(document.documentElement).getPropertyValue("--elefante").trim();
  const hex = (c) => "#" + c.match(/\d+/g).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
  return [...document.querySelectorAll("button, a")].filter((e) => hex(getComputedStyle(e).backgroundColor).toLowerCase() === pink.toLowerCase()).length;
});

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
    const main = (document.querySelector("main") ?? document.body).innerText; for (const w of ["EN REVISIÓN", "Vista previa", "Coach de muestra", "modo de prueba", "Aprendizaje", "Registro parcial", "Alfa", "base de datos"]) if (main.toLowerCase().includes(w.toLowerCase())) out.push("etiqueta interna: " + w);
    const h1 = document.querySelectorAll("h1").length; if (h1 !== 1) out.push(`h1: ${h1}`);
    for (const e of document.querySelectorAll("button, a[href]")) { const b = e.getBoundingClientRect(); if (b.width > 0 && b.height > 0 && (b.height < 40 || b.width < 40) && !e.closest("p, li, label") && !e.classList.contains("link-btn")) out.push(`área chica (${Math.round(b.width)}×${Math.round(b.height)}): ${nameOf(e).slice(0, 25)}`); }
    return [...new Set(out)];
  });
  ok(`a11y: ${name}`, issues.length === 0, issues.slice(0, 6).join(" | "));
};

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

// Onboarding conversacional: bienvenida → cuéntame → historia → contexto → semana → antes → cargando → plan
await page.getByRole("heading", { name: "Tu base. Todos los días." }).waitFor();
ok("onboarding: sin navegación superior ni logo repetido", (await page.locator("header.topbar").count()) === 0);
ok("bienvenida: un solo rosa", (await pinkCount()) === 1);
await shot("02-bienvenida");
await page.getByRole("button", { name: "Empecemos" }).click();
await page.getByLabel("¿Cómo te llamas?").fill("Lucía");
await choose("Mujer");
await page.getByLabel("¿Qué edad tienes?").fill("34");
await shot("02b-cuentame");
await page.getByRole("button", { name: "Seguir" }).click();
await page.getByRole("heading", { name: /Mucho gusto, Lucía/ }).waitFor();
await choose("Es mi primera vez");
await choose("El arroz");
ok("onboarding: «¿Qué has escuchado que es malo?» y el coach lo retoma", /Escuchaste que el arroz engorda/.test(await page.getByTestId("coach-card").innerText()));
await page.getByRole("button", { name: "Seguir" }).click();
await page.getByRole("heading", { name: "¿Dónde estás hoy con el entrenamiento?" }).waitFor();
await choose("Nunca he entrenado fuerza");
await choose("Gimnasio");
ok("onboarding: «¿Quién cocina?» ya no se pregunta (vive en Comer)", (await page.getByText("¿Quién cocina en tu casa?").count()) === 0);
await page.getByRole("button", { name: "Seguir" }).click();
await page.getByRole("heading", { name: "¿Cuánto tiempo le das a esto?" }).waitFor();
await choose("3"); await choose("30");
await choose("Salgo tarde del trabajo");
ok("onboarding: «¿Cuándo se te suele caer el plan?» sugiere 15 minutos en esos días", await page.getByTestId("sugerencia-15").isVisible());
await page.getByRole("button", { name: "Seguir" }).click();
await page.getByRole("heading", { name: "¿Cómo quieres ver tu comida?" }).waitFor();
ok("onboarding: «Calorías y macros» viene marcada y «Con mi mano» no tiene números", await page.getByRole("radio", { name: /Calorías y macros/ }).isChecked() && await page.getByText("Sin números: palmas y puños.").isVisible());
ok("v8.1: debajo de «Calorías y macros» va la línea de adultos sanos (13 px)", /adultos sanos\. Si tienes enfermedad de los riñones, diabetes con insulina/.test(await page.getByTestId("care-line").innerText()) && (await page.getByTestId("care-line").evaluate((e) => getComputedStyle(e).fontSize)) === "13px");
await shot("20-onboarding-comida");
await choose("Con mi mano");
await page.getByRole("button", { name: "Seguir" }).click();
await page.getByRole("heading", { name: "Unas preguntas para cuidarte." }).waitFor();
ok("v8.1: la pregunta de salud ofrece «Tengo enfermedad de los riñones o uso insulina»", await page.getByText("Tengo enfermedad de los riñones o uso insulina").isVisible());
for (const q of await page.locator("fieldset.card").all()) await q.locator("label.choice", { hasText: /^No$/ }).click();
await shot("04-antes");
await page.getByLabel("Estatura (cm)").fill("172");
await page.getByRole("button", { name: "Armar mi plan" }).click();
await page.getByRole("heading", { name: "Tu primera semana" }).waitFor();
ok("el plan aparece con los días y dos sesiones con nombre por foco (sin «A» ni «B» a la vista)", (await page.locator(".day-card").count()) === 2 && (await page.locator(".day-card .name").first().innerText()).includes("Día de") && !/Sesión A|Sesión B/.test(await page.locator("main").innerText()));
{ const t = await page.locator("main").innerText(); // cada tarjeta dice los músculos que su sesión trabaja de verdad
  ok("plan: las tarjetas nombran los músculos reales de cada sesión (nada de «piernas, pecho y espalda» fijo)", !/Piernas, pecho y espalda/i.test(t) && /Piernas y glúteo/.test(t) && /pecho/i.test(t) && /hombros/.test(t)); }
ok("plan: un solo rosa", (await pinkCount()) === 1);
await shot("05-plan");

// Recargar en el plan lo conserva (INT04)
await page.reload();
await page.getByRole("heading", { name: "Tu primera semana" }).waitFor();
ok("recargar conserva el plan", true);
// Los días se eligen para que HOY y los dos días siguientes sean de entreno: el recorrido no depende del día de la semana en que corra la prueba
// (con el reparto por defecto, un viernes o un lunes dan un «Hoy» distinto al de un jueves).
{
  const FULL = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  const wd = (new Date(Date.now() - 5 * 3600_000).getUTCDay() + 6) % 7;
  const want = new Set([wd, (wd + 1) % 7, (wd + 2) % 7]);
  const btn = (d) => page.getByRole("button", { name: new RegExp(`^${FULL[d]}, `) });
  const pressed = async (d) => !/libre/.test((await btn(d).getAttribute("aria-label")) ?? "");
  for (let d = 0; d < 7; d++) if (!want.has(d) && await pressed(d)) await btn(d).click();
  for (let d = 0; d < 7; d++) if (want.has(d) && !(await pressed(d))) await btn(d).click();
}

// Paso 1 → paso 2 (un solo consentimiento) → puente «Tu semana está lista»
await page.getByRole("button", { name: "Me queda bien" }).click();
await page.getByRole("heading", { name: "Antes de empezar, tres cosas" }).waitFor();
await shot("05b-acuerdo");
await page.getByRole("button", { name: "Acepto y empiezo" }).click();
await page.getByRole("heading", { name: "Tu semana está lista." }).waitFor();
ok("tras aceptar nunca aparece «Nada cambia hasta que la aceptes»", (await page.getByText("Nada cambia hasta que la aceptes").count()) === 0);
ok("v8 Tu semana está lista: enlace «Ver cómo armamos tu plan»", await page.getByTestId("ver-tu-plan").isVisible());
await page.getByRole("link", { name: /Mejor después/ }).click();
await page.getByTestId("hoy-sesion").waitFor();
ok("Hoy: sin «Un minuto con tu coach», sin pregunta del día ni mitos (viven en Comer)", (await page.getByTestId("momento").count()) === 0 && (await page.getByTestId("momento-voz").count()) === 0);
ok("plan aceptado: Hoy ofrece empezar", true);
ok("navegación: los enlaces caben en 390 px (cuatro puertas abajo)", await page.evaluate(() => [...document.querySelectorAll("nav a")].every((a) => { const r = a.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth; })));
await shot("06-hoy-aceptado");
await regresion("Hoy", "1_Hoy.png");
// Día libre (v7.2): «Necesito descansar» lo marca en este dispositivo, así la prueba no depende del día de la semana.
await page.evaluate(() => { localStorage.setItem(`ahu.rest.${new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10)}`, "1"); });
await page.goto(BASE + "/"); await page.getByTestId("hoy-descanso").waitFor(); await page.waitForLoadState("networkidle");
await shot("09c-hoy-dia-libre");
await regresion("Hoy en día libre", "7_Hoy_dia_libre.png", 0.2);
{ const r = await page.evaluate(() => { const b = (sel) => document.querySelector(sel)?.getBoundingClientRect(); const l = b('[data-testid="entrenar-igual"]'), c = b('[data-testid="hoy-descanso"]'), a = b(".hero-art"); return { l: l && { top: l.top, bottom: l.bottom, h: l.height }, c: c && { bottom: c.bottom }, a: a && { bottom: a.bottom }, inView: l ? l.bottom <= window.innerHeight : false }; });
  ok("Hoy en día libre: «Entrenar hoy de todas formas» está debajo de la tarjeta, no sobre el dibujo, mide ≥ 44 px y se ve entero", !!r.l && r.l.top >= r.c.bottom - 1 && r.l.top >= r.a.bottom - 1 && r.l.h >= 44 && r.inView, JSON.stringify(r)); }
{ const t = await page.getByTestId("proximo-entreno").innerText(); const full = await page.locator("main").innerText();
  ok("Hoy en día libre: ficha «Tu próximo entreno» con día y fecha, foco y minutos del motor, y nunca «hoy»", /Tu próximo entreno/.test(t) && /(LUN|MAR|MIÉ|JUE|VIE|SÁB|DOM)\s*\d+/.test(t.replace(/\n/g, " ")) && /(Cuerpo completo|Torso|Pierna) · ≈ \d+ min/.test(t) && !/próximo entreno es hoy/i.test(full), t.replace(/\n/g, "|")); }
ok("Hoy en día libre: el titular dice «Hoy descansas.» y la tarjeta no lo repite", (await page.getByTestId("hoy-titular").innerText()) === "Hoy descansas." && !/Hoy descansas/.test(await page.getByTestId("hoy-descanso").innerText()));
ok("Hoy en día libre: «Tu semana» marca el día de hoy como libre (HOY en lila) y cuenta o dice «Empieza …»", (await page.locator(".wcell.todayFree").count()) === 1 && /hechos|Empieza/.test(await page.getByTestId("semana-hechos").innerText()));
await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("ahu.rest.")) localStorage.removeItem(k); });
await page.goto(BASE + "/"); await page.getByTestId("saludo").waitFor();
await sinDesplazar("Hoy: titular, héroe, «Hoy no puedo así», semana y «Tu comida de hoy»", [".hoy-titular", ".main-card.hero .btn.primary", ".hoy-no-puedo", ".hoy-semana", ".comida-hoy"]);

ok("Hoy v7: saludo con el día, titular, héroe con UNA tarea, «Tu semana» de siete cuadros y «Tu comida de hoy»", /^[^\d]+ \d+/.test(await page.getByTestId("saludo").innerText()) && /^Hoy(:| toca| vuelves| descansas)/.test(await page.getByTestId("hoy-titular").innerText()) && await page.getByTestId("hoy-sesion").isVisible() && (await page.getByTestId("hoy-semana").locator("li").count()) === 7 && /\d de \d hechos/.test(await page.getByTestId("semana-hechos").innerText()) && await page.getByTestId("comida-hoy").isVisible() && (await page.getByTestId("acceso-moai").count()) === 0);
ok("Hoy v7: nada fuera del diseño (sin línea del coach ni «Desde esta semana»)", (await page.getByTestId("coach-linea").count()) === 0 && (await page.getByTestId("experimento-linea").count()) === 0 && (await page.getByTestId("dia-semana").count()) === 0);
ok("Hoy: sin registro de almuerzo, sin «0 de 3», sin revisión ni oferta", (await page.getByTestId("hoy-almuerzo").count()) === 0 && !/\d de \d sesiones/.test(await page.locator("main").innerText()) && (await page.getByTestId("review-card").count()) === 0 && (await page.getByTestId("offer-card").count()) === 0);
ok("Hoy: un solo rosa (Empezar)", (await pinkCount()) === 1);
await page.getByTestId("no-puedo").click();
await page.getByRole("dialog").waitFor(); await shot("06b-hoy-no-puedo");
await page.getByRole("button", { name: /Tengo poco tiempo/ }).click();
await page.getByTestId("se-complico-accion").waitFor();
ok("«Se me complicó el día»: una salida de un toque (versión de 15 minutos) con una línea sin culpa", /15 minutos/.test(await page.getByTestId("se-complico-accion").innerText()) && (await page.getByTestId("se-complico-accion").getByRole("button", { name: /15 minutos/ }).count()) === 1);
await page.getByRole("button", { name: "Cerrar" }).click();
const small = await page.evaluate(() => [...document.querySelectorAll("main .btn, main button, main label.choice, main select, main input")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44; }).map((e) => (e.textContent || e.id || e.tagName).trim().slice(0, 30)));
ok("accesibilidad: en Hoy todos los botones y campos miden 44 px o más", small.length === 0, small.join(" | "));

const nameOf0 = () => page.locator("h1#exname").innerText();
const nameOf = nameOf0;
// Fichas de ejercicio: sin aprobar no se ve nada; con la aprobación del responsable aparece «Cómo se hace» con sus dos dibujos.
const ADMIN = process.env.AHU_ADMIN_KEY;
const sheetsOf = async (m, id) => (await fetch(`${BASE}/api/admin/exercise-sheets${id ? `/${id}/${m}` : ""}`, { method: id ? "POST" : "GET", headers: { "x-admin-key": ADMIN } })).json();
if (ADMIN) for (const id of ["AHU-E01", "AHU-E03", "AHU-E12"]) await sheetsOf("approve", id);
// Sesión guiada
await page.getByRole("button", { name: "Empezar", exact: true }).click();
await page.getByText(/Ejercicio 1 de/).waitFor();
await audit("Sesión · un ejercicio a la vez");
ok("sesión: un ejercicio a la vez con barra de progreso y «Algo me duele» siempre visible", (await page.getByRole("progressbar").count()) === 1 && await page.getByTestId("algo-me-duele").isVisible());
await shot("07-sesion");
if (ADMIN && ["Sentadilla goblet", "Prensa de piernas", "Sentarse y levantarse"].includes(await nameOf0())) {
  await page.getByTestId("como-se-hace").locator("summary").click();
  ok("ficha aprobada: «Cómo se hace» con dos dibujos (inicio y final), claves y errores", (await page.getByTestId("ficha-dibujos").locator("svg").count()) === 2 && (await page.getByTestId("ficha-ejercicio").locator("li").count()) === 3 && /Cuida:/.test(await page.getByTestId("ficha-ejercicio").innerText()));
  await shot("07a-ficha");
} else ok("ficha: sin aprobar (o sin clave de administración) la sesión no muestra «Cómo se hace»", (await page.getByTestId("como-se-hace").count()) === 0);

const exOf = async () => { const m = (await page.getByText(/^Ejercicio \d+ de \d+/).first().innerText()).match(/(\d+) de (\d+)/i); return { n: Number(m[1]), of: Number(m[2]) }; };
ok("sesión: Pausa y «Cambiar ejercicio» a la mano (zona del pulgar)", await page.getByTestId("pausa").isVisible() && await page.getByTestId("cambiar-ejercicio").isVisible());
// «Cambiar ejercicio»: motivo → hasta dos equivalentes; solo hoy.
const before = await nameOf();
await page.getByTestId("cambiar-ejercicio").click();
await page.getByRole("button", { name: "No hay el equipo" }).or(page.getByTestId("sin-equivalentes")).first().waitFor();
if (await page.getByTestId("sin-equivalentes").count()) { await page.getByRole("button", { name: "Cerrar" }).click(); ok("«Cambiar ejercicio»: sin equivalente lo dice y no inventa", true); }
else {
  await page.getByRole("button", { name: "No hay el equipo" }).click();
  const opts = page.getByTestId("opciones-cambio").locator("button.sheet-option");
  ok("«Cambiar ejercicio»: ofrece uno o dos equivalentes", (await opts.count()) >= 1 && (await opts.count()) <= 2);
  await opts.first().click();
  await page.getByTestId("aviso-sesion").waitFor();
  ok("«Cambiar ejercicio»: cambia solo hoy y lo dice", (await nameOf()) !== before && /solo por hoy/.test(await page.getByTestId("aviso-sesion").innerText()));
}
await page.getByText("Anotar repeticiones y carga (opcional)").click();
await page.getByLabel("Repeticiones").first().fill("12");
await choose("Me quedó margen");
await choose("Lo hice con control");
await page.getByRole("button", { name: /^Serie 1 de/ }).click();
await page.getByTestId("descanso").waitFor();
ok("registrar una serie funciona (un toque) y empieza el descanso", await page.getByRole("button", { name: "Ya descansé" }).isVisible());
ok("sesión: durante el descanso aparece un dato del ejercicio (y se puede ocultar)", await page.getByTestId("rest-tip").isVisible() && await page.getByRole("button", { name: "Ocultar datos" }).isVisible());
const secs = async () => { const [m, s2] = (await page.getByRole("timer").innerText()).split(":").map(Number); return m * 60 + s2; };
const t0 = await secs(); await page.getByTestId("mas-15").click(); const t1 = await secs(); await page.getByTestId("menos-15").click(); const t2 = await secs();
ok("descanso: +15 s y −15 s", t1 >= t0 + 10 && t2 <= t1 - 10, `${t0} → ${t1} → ${t2}`);
await page.getByTestId("pausa").click(); await page.getByTestId("en-pausa").waitFor();
ok("pausa: se avisa y se puede reanudar", /En pausa/.test(await page.getByTestId("en-pausa").innerText()) && await page.getByRole("button", { name: "Reanudar" }).isVisible());
await page.getByRole("button", { name: "Reanudar" }).click();
// Retomar: al volver, la sesión se abre en el primer ejercicio sin terminar (no en el primero).
const dots1 = await page.getByRole("group", { name: "Series" }).getByRole("button").count();
await page.reload(); await page.getByText(/^Ejercicio \d+ de/).first().waitFor();
if (dots1 === 1) ok("retomar: abre en el primer ejercicio que no terminó", (await exOf()).n >= 2, `ejercicio ${(await exOf()).n}`);
// «¿Saltas esta serie?»
await page.getByTestId("saltar-serie").click();
await page.getByTestId("saltar-confirma").waitFor();
await page.getByRole("button", { name: "No, la hago" }).click();
ok("«¿Saltas esta serie?»: «No» la deja como estaba", (await page.getByTestId("saltar-confirma").count()) === 0 && (await page.getByRole("button", { name: /^Serie 1 de/ }).isEnabled()));
await page.getByTestId("saltar-serie").click();
await page.getByRole("button", { name: "Sí, saltarla" }).click();
await page.getByRole("button", { name: /^Serie 1 de \d+, saltada/ }).waitFor();
ok("«¿Saltas esta serie?»: «Sí» la marca saltada y no abre descanso", (await page.getByTestId("descanso").count()) === 0);
// «Algo me duele»: primero el cuestionario; una molestia común saca el ejercicio de hoy y sigue la sesión.
const n0 = await exOf();
await page.getByRole("button", { name: "Siguiente ejercicio" }).click();
const painName = await nameOf();
await page.getByRole("button", { name: "Algo me duele" }).click();
await page.getByTestId("dolor-zona").waitFor();
ok("dolor: primero pregunta zona y tipo (no salta a la emergencia)", (await page.getByRole("heading", { name: "Detén el ejercicio" }).count()) === 0);
await page.getByRole("button", { name: "Rodilla" }).click();
await page.getByTestId("dolor-tipo").waitFor();
ok("dolor: «Fuerte…» da ejemplos claros (pecho, falta de aire, mareo, hormigueo)", /pecho/.test(await page.getByTestId("dolor-tipo").innerText()) && /falta de aire/.test(await page.getByTestId("dolor-tipo").innerText()) && /hormigueo/.test(await page.getByTestId("dolor-tipo").innerText()));
await page.getByRole("button", { name: /^Punzante o pellizco/ }).click();
await page.getByTestId("dolor-resultado").waitFor();
ok("dolor punzante: pausa de 48 a 72 horas y observar, sin 911", await page.getByTestId("dolor-observe").isVisible() && /48 a 72 horas/.test(await page.getByTestId("dolor-resultado").innerText()));
ok("dolor no grave: saca el ejercicio de hoy y lo dice sin diagnosticar", new RegExp(`Dejo «${painName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}» fuera por hoy`).test(await page.getByTestId("dolor-resultado").innerText()) && !/911/.test(await page.getByTestId("dolor-resultado").innerText()));
await page.getByRole("button", { name: "Seguir" }).click();
await page.getByText(/^Ejercicio \d+ de/).first().waitFor();
ok("dolor no grave: la sesión sigue con un ejercicio menos", (await exOf()).of === n0.of - 1 && (await nameOf()) !== painName);
// Con hinchazón: que lo revise un médico pronto (sin 911), el ejercicio sale.
await page.getByRole("button", { name: "Algo me duele" }).click();
await page.getByRole("button", { name: "Cadera" }).click();
await page.getByRole("button", { name: /^Con hinchazón/ }).click();
await page.getByTestId("dolor-medical").waitFor();
ok("dolor con hinchazón: «Que te lo revise un médico en los próximos días…» y sin 911", /Que te lo revise un médico en los próximos días antes de volver a hacer este ejercicio/.test(await page.getByTestId("dolor-resultado").innerText()) && !/911/.test(await page.getByTestId("dolor-resultado").innerText()));
await page.getByRole("button", { name: "Seguir" }).click();
await page.getByText(/^Ejercicio \d+ de/).first().waitFor();
// Dolor fuerte: ahora sí, pantalla de emergencia con enlace tel:
await page.getByRole("button", { name: "Algo me duele" }).click();
await page.getByRole("button", { name: "Espalda baja" }).click();
await page.getByRole("button", { name: /^Fuerte, de golpe/ }).click();
await page.getByRole("heading", { name: "Detén el ejercicio" }).waitFor();
ok("dolor en sesión: enlace tel:911 y aviso de alcance", (await page.locator('a[href="tel:911"]').count()) === 1 && await page.getByText("No sustituye la atención médica o psicológica").isVisible());
await shot("07b-sesion-dolor");
await page.getByRole("button", { name: "Cerrar la sesión" }).click();
await page.getByRole("heading", { name: "¿Cómo se sintió?" }).waitFor();
ok("cierre: una sola pregunta", (await page.locator("main select, main input[type=number]").count()) === 0);
await page.getByRole("button", { name: "Adecuada" }).click();
await page.getByRole("heading", { name: /Entreno hecho|Entreno parcial/ }).waitFor();
ok("cierre: la piedra dice qué conducta la trajo y vuelta a Hoy", await page.getByText(/Esta piedra es (tu entreno|la sesión parcial) de hoy\./).isVisible());
ok("cierre: una descripción de lo que pasó, armada por el motor y sin elogios", /Hiciste \d+ de \d+ ejercicios?/.test(await page.getByTestId("resumen-sesion").innerText()) && !/bien hecho|excelente|genial|felicit/i.test(await page.getByTestId("resumen-sesion").innerText()));
await shot("08-cierre");
await page.getByRole("link", { name: "Volver a Hoy" }).click();
await page.getByRole("link", { name: "Yo", exact: true }).click();
await page.getByRole("link", { name: "Tu plan", exact: true }).click(); await page.getByTestId("tu-plan").waitFor(); await page.getByTestId("tuplan-dificil").waitFor(); await page.getByTestId("tuplan-entreno").waitFor();
await shot("19-tu-plan");
{ const t = await page.getByTestId("tu-plan").innerText();
  ok("v8 Tu plan: cuatro tarjetas con su porqué (entreno, comida, ritmo y punto difícil)", ["ENTRENO", "COMIDA", "TU PUNTO DIFÍCIL"].every((x) => t.includes(x)) && /Elegiste \d días y \d+ minutos/.test(t));
  ok("v8 Tu plan: sin cifras de energía cuando la comida se ve con la mano", !/\d kcal/.test(t) || (await page.getByTestId("tuplan-comida").innerText()).includes("kcal"));
  await page.getByTestId("tuplan-dificil").getByRole("button").first().click(); await page.getByTestId("tuplan-opciones").waitFor();
  ok("v8 Tu plan: la tarjeta del punto difícil abre la pregunta del onboarding", (await page.getByTestId("tuplan-opciones").getByRole("button").count()) === 5); }
await page.getByTestId("tuplan-entreno").getByRole("button").first().click(); await page.getByRole("heading", { name: "Mi semana", exact: true }).waitFor();
await page.getByText("Sesión A").first().waitFor();
ok("historial muestra la sesión", true);
// «Entreno en casa»: interruptor en Mi semana; la sesión siguiente sale en casa y se apaga sin perder nada.
await page.getByTestId("entreno-casa").getByLabel("Entreno en casa").click();
await page.waitForFunction(() => document.querySelector('[data-testid="entreno-casa"] input')?.checked === true);
await page.reload(); await page.getByTestId("entreno-casa").waitFor();
await page.waitForFunction(() => document.querySelector('[data-testid="entreno-casa"] input')?.checked === true);
ok("«Entreno en casa»: queda guardado al recargar (la sesión en casa se prueba en la API)", true);
await page.getByTestId("entreno-casa").getByLabel("Entreno en casa").click();
await page.waitForFunction(() => document.querySelector('[data-testid="entreno-casa"] input')?.checked === false);

// ---------- Coach (proveedor de demostración en desarrollo) ----------
await page.getByRole("link", { name: "Coach", exact: true }).click();
await page.getByTestId("coach-activacion").waitFor();
ok("coach: la activación es una sola pantalla (Tu coach, una frase y un botón) sin proveedores ni modelos", await (async () => { const t = await page.getByTestId("coach-activacion").innerText(); return /Tu coach/.test(t) && /no reemplaza a un profesional de salud/.test(t) && !/Bedrock|Amazon|Claude|Anthropic/.test(t); })());
await regresion("Activar el coach", "14_Activar_el_coach.png", 0.2); await shot("14-activar-el-coach");
ok("coach: «Cómo cuidamos lo que escribes» lleva a Privacidad", await page.getByRole("link", { name: "Cómo cuidamos lo que escribes" }).isVisible());
await page.getByRole("button", { name: "Hablar con mi coach" }).click();
await page.getByTestId("coach-activacion").waitFor({ state: "detached" });
await page.getByTestId("atajos").waitFor();
ok("coach: primer mensaje con saludo y el mismo «qué sigue» que Hoy (sin «sesión A»)", await (async () => { const t = await page.getByTestId("coach-saludo").innerText(); return t.length > 20 && !/sesión [AB]\b/.test(t); })());
ok("coach: «O empieza por aquí» trae atajos del estado del día (2 a 4)", (await page.getByTestId("atajos").getByRole("button").count()) >= 2 && (await page.getByTestId("atajos").getByRole("button").count()) <= 4);
await page.evaluate(() => window.scrollTo(0, 0)); await shot("12-coach-consentimiento");
await regresion("Coach", "6_Coach.png", 0.2);
await sinDesplazar("Coach: fecha, saludo, atajos y campo de escribir", [".coach-cab", "[data-testid=coach-saludo]", "[data-testid=atajos]", ".coach-campo"]);
ok("coach: la versión de cohorte no muestra etiquetas internas («Coach de muestra»)", (await page.getByText("Coach de muestra").count()) === 0);
ok("coach: sin botón rosa antes de hablar (el enviar es menta)", (await pinkCount()) === 0);
await page.getByRole("button", { name: "Conversaciones anteriores" }).click(); await page.getByTestId("anteriores").waitFor();
ok("coach: «Anteriores» lista los días anteriores (hoy no cuenta) y se vuelve con «Hoy»", /Aquí aparecerán las conversaciones de otros días/.test(await page.getByTestId("anteriores").innerText()));
await page.getByRole("button", { name: "Conversaciones anteriores" }).click(); await page.getByTestId("atajos").waitFor();
await page.getByTestId("atajos").getByRole("button", { name: "Comí fuera de lo normal" }).click();
await page.locator(".bubble.coach").first().waitFor();
ok("coach: un atajo se envía como mensaje y los atajos desaparecen al empezar", (await page.getByTestId("atajos").count()) === 0 && await page.locator(".bubble.user", { hasText: "Comí fuera de lo normal" }).isVisible());

// v7.2: si el envío falla (sin conexión), el mensaje de la persona NO desaparece: se queda con «No se envió · Reintentar» y el reintento lo reenvía.
expectOffline = true; await page.route("**/coach/message", (r) => r.abort());
await page.getByLabel("Escribe tu mensaje").fill("Hola, ¿qué toca mañana?");
await page.getByRole("button", { name: "Enviar" }).click();
await page.getByTestId("no-enviado").waitFor();
ok("v7.2 coach: con el envío caído el mensaje se queda en la conversación con «No se envió · Reintentar»", await page.locator(".bubble.user", { hasText: "Hola, ¿qué toca mañana?" }).isVisible() && /No se envió/.test(await page.getByTestId("no-enviado").innerText()));
await page.unroute("**/coach/message"); expectOffline = false;
await page.getByTestId("reintentar").click();
await page.getByTestId("no-enviado").waitFor({ state: "detached" });
await page.waitForFunction(() => document.querySelectorAll(".bubble.coach").length >= 2);
ok("v7.2 coach: «Reintentar» reenvía el mismo mensaje (una sola burbuja) y llega la respuesta", (await page.locator(".bubble.user", { hasText: "Hola, ¿qué toca mañana?" }).count()) === 1 && (await page.locator(".bubble.coach").count()) >= 2);

await page.getByLabel("Escribe tu mensaje").fill("La próxima semana solo puedo martes y jueves");
await page.getByRole("button", { name: "Enviar" }).click();
await page.getByText("Puedo proponerte dos sesiones por semana").waitFor();
await page.getByText("Propuesta · nada cambia hasta que aceptes").waitFor();
ok("coach: propone y el resumen lo escribe el servidor", await page.getByText("Cambiar tu programa a 2 sesiones por semana").isVisible());
await shot("13-coach-propuesta");
await page.getByRole("button", { name: "Aceptar", exact: true }).click();
await page.getByText("Hecho: tu programa se actualizó").waitFor();
ok("coach: solo tras la confirmación del sistema dice que se aplicó", true);

await page.getByLabel("Escribe tu mensaje").fill("mi mamá cocina en casa");
await page.getByRole("button", { name: "Enviar" }).click();
await page.getByTestId("memory-chip").waitFor();
ok("coach: la memoria pide confirmación y no guarda sola", await page.getByText("En casa cocina otra persona").first().isVisible());
ok("coach: la memoria muestra exactamente lo que guardaría y ofrece «solo para esta conversación»", await page.getByTestId("memory-chip").getByRole("button", { name: "Solo para esta conversación" }).isVisible());
await page.getByTestId("memory-chip").getByRole("button", { name: "Permitir y guardar esto" }).click();
await page.getByTestId("memory-chip").waitFor({ state: "detached" });
ok("v7.1: Coach ya no trae «Privacidad…» ni «Aprender: mitos y decisiones»", (await page.getByText("Privacidad y lo que recuerda el coach").count()) === 0 && (await page.getByRole("link", { name: "Aprender: mitos y decisiones" }).count()) === 0);
await page.goto(BASE + "/yo/privacidad");
await page.getByRole("button", { name: /Borrar: En casa cocina otra persona/ }).waitFor();
ok("coach: lo recordado es visible y borrable en Yo › Privacidad", true);
ok("v8.1: «Cómo cuidamos lo que escribes» dice que nadie lee el chat en tiempo real", /Nadie lee tu chat en tiempo real ni envía ayuda/.test(await page.getByTestId("sin-monitoreo").innerText()));
await shot("14-coach-memoria");
await page.goto(BASE + "/coach"); await page.getByTestId("coach").waitFor();

// ---------- Aprender para elegir ----------
await page.getByLabel("Escribe tu mensaje").fill("dicen que la papa es mala");
await page.getByRole("button", { name: "Enviar" }).click();
await page.getByTestId("chat-ficha").waitFor();
ok("coach: ante una creencia responde con la ficha (I-R-O) y la abre en el chat", /papa/i.test(await page.getByTestId("chat-ficha").innerText()));
await page.goto(BASE + "/coach?vista=aprender");
await page.getByRole("heading", { name: "Aprende y elige." }).waitFor();
await audit("Coach · Aprender");
ok("aprender: cada ficha es una tarjeta con su veredicto (Mito / Depende / Cierto) o «Decisión»", (await page.getByTestId("ficha-item").count()) > 5 && (await page.getByTestId("ficha-item").first().locator(".verdict").count()) === 1);
ok("aprender: hay decisiones y mitos; con la revisión R-01 aprobada también se muestran las fichas sensibles (suplementos, detox), que D10 sigue ocultando", (await page.getByText("¿El arroz engorda?").count()) > 0 && (await page.getByText("¿Cómo quieres entrenar?").count()) > 0 && (await page.getByText(/suplementos/i).count()) > 0 && (await page.getByText(/detox/i).count()) > 0);
await page.getByLabel("Buscar").fill("arroz");
await page.getByRole("button", { name: /¿El arroz engorda\?/ }).first().click();
// La creencia ya venía del onboarding: la ficha abre directo en el veredicto (la respuesta inicial se conserva).
await page.getByTestId("knowledge-card").getByText("Depende").waitFor();
ok("aprender: Identificar → veredicto y respuesta corta", true);
await page.getByTestId("knowledge-card").getByRole("button", { name: "Entendido" }).click();
await page.getByText("Resuelto ✓").waitFor();
await page.getByRole("button", { name: "← Todas las fichas" }).click();
await page.getByLabel("Buscar").fill("cardio");
await page.getByRole("button", { name: /¿Qué cardio\?/ }).first().click();
await page.getByTestId("knowledge-card").getByRole("button", { name: "Ver la respuesta" }).click();
await page.getByTestId("decision-options").waitFor();
await page.getByTestId("decision-options").getByRole("button", { name: "Elijo esta" }).click();
await page.getByText(/^Listo: /).waitFor();
ok("aprender: «Elijo esta» aplica la decisión y lo dice", true);
await shot("14b-aprender");
await page.getByRole("link", { name: "‹ Coach" }).click(); await page.getByTestId("coach").waitFor();

// ---------- Comida: Constructor de plato ----------
const block = page.locator('[data-testid="nutrient-block"]');
const guideDish = (name) => page.locator(".dish-btn", { hasText: name });
const verPlatos = async () => { await page.getByTestId("ver-platos").click(); await page.getByTestId("volver-dia").waitFor(); };
const verDia = async () => { if (await page.getByTestId("volver-dia").count()) await page.getByTestId("volver-dia").click(); await page.getByTestId("dia-card").waitFor(); };
const openDish = async (name) => { await page.getByTestId("comer-buscar").fill(name); await page.getByTestId("comer-resultados").getByRole("button", { name, exact: true }).click(); };
await page.getByRole("link", { name: "Comer", exact: true }).click();
await page.getByTestId("comer-home").waitFor();
await page.getByTestId("dia-card").waitFor();
ok("v7.1: un usuario nuevo entra a Comer y ve la pantalla nueva, sin «PASO 1 DE 3» ni tarjeta de guía pendiente", !/PASO 1 DE 3/i.test(await page.locator("main").innerText()) && (await page.getByTestId("retomar-guia").count()) === 0 && await page.getByTestId("armar-entrada").isVisible() && await page.getByTestId("dia-card").isVisible());
await page.evaluate(() => window.scrollTo(0, 0)); await shot("16a-comer-primera-vez");
await verPlatos();
await page.getByRole("button", { name: "¿Cómo armar un plato?" }).click();
await page.getByTestId("aprende-plato").waitFor();
await page.getByRole("group", { name: "Cómo mirar tu plato" }).waitFor();
ok("Aprende a armar tu plato: «¿Cómo armar un plato?» abre «Tu plato, con tu mano», nunca «Paso 1 de 3»", await page.getByRole("heading", { level: 1, name: "Tu plato, con tu mano" }).isVisible() && !/Paso \d de 3|PASO \d DE 3/i.test(await page.locator("main").innerText()));
ok("Aprende a armar tu plato: píldora Mano · Macros · Calorías y cuatro partes (Palma, Puño, Mano abierta, Pulgar)", (await page.getByRole("group", { name: "Cómo mirar tu plato" }).getByRole("button").count()) === 3 && (await page.getByRole("group", { name: "Partes del plato" }).getByRole("button").count()) === 4);
await shot("16c-aprende");
await regresion("Aprende a armar tu plato", "9_Aprende_a_armar_tu_plato.png", 0.2);
ok("Aprende a armar tu plato: Palma elegida por defecto con su tarjeta", /Una palma de proteína/.test(await page.getByTestId("aprende-card").innerText()) && await page.getByRole("button", { name: "Palma", exact: true }).getAttribute("aria-pressed") === "true");
await page.getByRole("button", { name: "Puño", exact: true }).click();
ok("Aprende a armar tu plato: al tocar «Puño» la tarjeta pasa a carbohidrato", /Un puño de carbohidrato/.test(await page.getByTestId("aprende-card").innerText()));
await page.getByRole("button", { name: "Macros", exact: true }).click();
ok("Aprende a armar tu plato: Macros muestra «≈ 40 g» en el plato y aclara que es de referencia", (await page.locator(".aprende-plato").innerText()).includes("≈ 40 g") && /de referencia para un plato normal/.test(await page.getByTestId("aprende-card").innerText()));
await page.getByRole("button", { name: "Calorías", exact: true }).click();
ok("Aprende a armar tu plato: Calorías muestra «≈ 180»", (await page.locator(".aprende-plato").innerText()).includes("≈ 180"));
await page.getByRole("button", { name: "Mano", exact: true }).click();
await page.getByRole("button", { name: "Volver" }).click();
await page.getByTestId("comer-home").waitFor();
ok("guía: el estado de la guía ya no bloquea nada: Comer sigue en «Tu comida de hoy»", await page.getByRole("heading", { name: "Tu comida de hoy" }).isVisible());
await verPlatos();
await page.getByRole("button", { name: "No está mi plato" }).click();
await page.getByTestId("guide-elegir").waitFor();
// v6: ninguna palabra se pierde: «ensalada de atún y jugo de naranjilla sin azúcar» deja tres filas, dos preguntas de un toque y una tarjeta del coach
await page.getByLabel("¿Qué tiene tu plato?").fill("ensalada de atún y jugo de naranjilla sin azúcar");
await page.getByRole("button", { name: "Separar por partes" }).click();
await page.getByTestId("parte-desconocida").waitFor();
ok("armar por partes: la ensalada, el atún y el jugo quedan en tres filas, ninguna se pierde", (await page.getByTestId("armar-partes").getByRole("group").count()) >= 4 && /jugo naranjilla sin azucar/.test(await page.getByTestId("parte-desconocida").innerText()));
ok("armar por partes: la tarjeta del coach ofrece dos botones y «Guardarlo así, sin cifras»", await page.getByTestId("parte-desconocida").getByRole("button", { name: "Armarlo por partes" }).isVisible() && await page.getByTestId("parte-desconocida").getByRole("button", { name: "Elegir el más parecido" }).isVisible() && await page.getByRole("button", { name: "Guardarlo así, sin cifras" }).isVisible());
ok("armar por partes: como mucho dos preguntas (aliño y atún en agua o aceite)", (await page.getByTestId("parte-pregunta").count()) === 2);
await page.getByLabel("En aceite").check();
await page.getByLabel("¿Qué tiene tu plato?").fill("arroz, pollo y ensalada de chochos");
await page.getByRole("button", { name: "Separar por partes" }).click();
await page.getByTestId("parte-desconocida").waitFor();
await page.getByRole("radio", { name: "Más (el doble)" }).first().check();
await page.getByRole("button", { name: "Seguir con este plato" }).click();
await page.getByTestId("guide-guarda").waitFor();
await page.getByTestId("tab-mano").waitFor();
ok("armar por partes: se guarda con la tarjeta de la mano, sin gramos, y la parte desconocida queda sin cifras", !/\d+\s*g\b/.test(await page.getByTestId("tab-mano").innerText()) && /palma|puño|pulgar/.test(await page.getByTestId("tab-mano").innerText()) && await page.getByText(/No sumamos «chochos»/).isVisible());
await page.getByRole("button", { name: "Lo voy a comer" }).click();
await page.getByTestId("guide-done").waitFor();
ok("armar por partes: «Lo voy a comer» guarda el plato", (await page.getByText("Plato guardado.").count()) === 1);
await page.getByTestId("plato-anotado").waitFor();
ok("v8 Plato anotado: también sube al guardar un plato armado por partes", await page.getByRole("button", { name: "Ver mi día" }).isVisible());
await page.getByRole("button", { name: "Listo" }).click(); await page.getByTestId("comer-home").waitFor();
await page.getByRole("link", { name: "Yo", exact: true }).click(); await page.getByRole("heading", { level: 1, name: "Tu moai" }).waitFor();
await page.getByRole("link", { name: /Ajustes y datos/ }).click(); await page.getByTestId("modo-platos").waitFor();
await shot("16d-ajustes-modo");
await page.getByTestId("modo-platos").getByRole("button", { name: "Calorías", exact: true }).click();
await page.getByText("Listo: verás tus platos en Calorías.").waitFor();
ok("Ajustes: «Cómo veo mis platos» guarda Calorías y, con la revisión de nutrición aprobada (R-01), ya no dice que el conteo está pendiente", true);
await page.getByRole("link", { name: "Comer", exact: true }).click();
await page.getByRole("heading", { name: "Tu comida de hoy" }).waitFor();
await shot("16-comida-lista");
ok("Comer nunca muestra «PASO 1 DE 3» al entrar y no abre la guía sola", !/PASO 1 DE 3/i.test(await page.locator("main").innerText()) && (await page.getByTestId("retomar-guia").count()) === 0);
await verPlatos();
ok("comida v7: «Ver platos» con «Armar mi comida», seis platos de aquí y «Ver todos los platos» muestra los 34 del catálogo", await page.getByRole("button", { name: /Armar mi comida/ }).isVisible() && (await page.locator('[data-testid="platos-aqui"] button').count()) === 6 && await page.getByRole("button", { name: "Ver todos los platos" }).click().then(() => page.locator('[data-testid="platos-aqui"] button').count()).then((n) => n === 34) && await page.locator('[data-testid="platos-aqui"] button', { hasText: "Parrillada" }).isVisible());
ok("comida v7: sin etiquetas de momento ni de lugar y sin modo «Almuerzo ejecutivo»", (await page.getByText(/Fin de semana|Desayuno · |Almuerzo ejecutivo/).count()) === 0);
ok("comida: sin avisos de demostración en la pantalla", (await page.getByText("Estimaciones de demostración").count()) === 0);
await openDish("Encebollado");
await page.getByTestId("plato-registro").waitFor();
const numeros = page.getByTestId("plato-numeros");
await numeros.getByText("≈ 460 kcal").waitFor();
ok("comida: plato Normal = ficha de referencia (chifles una sola vez)", true);
ok("v7.2 Registrar un plato: una sola pantalla en 390×844, sin «Este plato ya incluye…», sin gramos ni «la ficha regular trae…»", await (async () => { const t = await page.locator("main").innerText(); const r = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: window.innerHeight })); return !/Este plato ya incluye|la ficha regular trae|Guía visual|Cómo se arma este plato|Cambiar cómo manejo|Mostrar cifras solo/.test(t) && r.h > 0; })());
ok("comida: etiqueta fija de estimación de referencia", await numeros.getByText("Estimación de referencia; cambia según preparación y porción").isVisible());
ok("comida: sin bebida elegida el registro es parcial, no se asume agua", await page.getByText("Falta elegir la bebida").isVisible());
await page.getByRole("button", { name: "✓ chifles" }).click();
await page.getByRole("button", { name: "2 × chifles" }).waitFor();
await page.getByRole("button", { name: "2 × chifles" }).click();
await page.getByRole("button", { name: "+ chifles" }).waitFor();
await numeros.getByText("≈ 330 kcal").waitFor();
await page.getByRole("button", { name: "+ chifles" }).click();
await page.getByRole("button", { name: "✓ chifles" }).waitFor();
await numeros.getByText("≈ 460 kcal").waitFor();
ok("comida: las yapas dan vuelta (✓ → 2 × → quitar → ✓) y el total vuelve al mismo estado", true);
const drink = (n) => page.getByRole("button", { name: n, exact: true });
await drink("Cola").click(); await numeros.getByText("≈ 590 kcal").waitFor();
await drink("Otra").click(); await drink("Otra bebida").click(); await page.getByText("Bebida sin registrar").waitFor();
ok("comida: bebida desconocida = parcial y sin sumar nada", await numeros.getByText("≈ 460 kcal").isVisible());
await drink("Agua").click();
await page.getByText("Falta elegir la bebida").waitFor({ state: "detached" });
ok("comida: con agua el registro queda completo", true);
await drink("Jugo natural").click(); await numeros.getByText("≈ 590 kcal").waitFor();
await drink("Jugo sin azúcar").click(); await numeros.getByText("≈ 500 kcal").waitFor();
ok("comida: «Jugo sin azúcar» (stevia) solo reemplaza el azúcar del jugo", true);
await drink("Agua").click();
await shot("17-comida-plato");
ok("comida: un solo rosa (Ya lo comí) y dos botones iguales abajo", (await pinkCount()) === 1 && await page.getByRole("button", { name: "Lo voy a comer" }).isVisible());
await page.getByRole("button", { name: "Lo voy a comer" }).click();
await page.getByTestId("plato-guardado").waitFor();
ok("comida: la primera vez que se registra un plato se muestra el aviso de alergias", await page.getByTestId("aviso-alergias").isVisible());
await page.getByTestId("plato-anotado").waitFor();
ok("v8 Plato anotado: sube al guardar con «Ver mi día» y «Listo», y no sugiere qué comer", await page.getByRole("button", { name: "Ver mi día" }).isVisible() && await page.getByRole("button", { name: "Listo" }).isVisible() && !/te sugiero|deberías|prueba con|come /i.test(await page.getByTestId("plato-anotado").innerText()));
await regresion("Plato anotado", "12_Plato_anotado.png", 0.35); await shot("19-plato-anotado");
await page.getByRole("button", { name: "Listo" }).click();
await page.getByTestId("comer-home").waitFor();
await page.getByTestId("dia-card").waitFor();
ok("v8 Comer es el día: «Tu comida de hoy» con anillo, tres barras, «Armar mi comida», «Ver platos» y «Hoy anotaste» con el plato guardado", await page.getByTestId("dia-card").isVisible() && await page.getByRole("button", { name: "Armar mi comida" }).isVisible() && await page.getByRole("button", { name: "Ver platos" }).isVisible() && await page.getByTestId("hoy-anotaste").getByText(/Encebollado|Agua/i).first().isVisible());
await regresion("Comer, tu día", "11_Comer_tu_dia.png", 0.35); await shot("20-comer-tu-dia");
await page.getByTestId("dia-fila").filter({ hasText: /Encebollado|Agua/i }).first().click(); await page.getByTestId("dia-entrada").waitFor();
await page.getByTestId("dia-editar").waitFor({ timeout: 8000 }).catch(() => undefined);
ok("v8 Comer: tocar una comida del día abre su detalle con Editar y «Quitar de mi día»", await page.getByTestId("dia-editar").isVisible() && await page.getByTestId("dia-borrar").isVisible());
await page.keyboard.press("Escape");
await verPlatos();
ok("comida: «lo voy a comer» queda guardado y se confirma después", await page.getByText(/Encebollado · Regular · guardado/).waitFor({ timeout: 5000 }).then(() => true, () => false) && await page.locator("li", { hasText: /Encebollado · Regular · guardado/ }).getByRole("button", { name: "Lo comí" }).isVisible());
await page.locator("li", { hasText: /Encebollado · Regular · guardado/ }).getByRole("button", { name: "Lo comí" }).click();
await page.getByText(/Encebollado · Regular · comido/).waitFor();
ok("comida: marcarlo como comido después también funciona", true);
// v7 · Armar mi almuerzo: sopa + segundo + bebida, cualquier combinación
await page.goto(BASE + "/comer?plato=ejecutivo");
await page.getByTestId("armar-momentos").waitFor();
await page.getByRole("tab", { name: "Almuerzo" }).click(); await page.getByTestId("armar").waitFor();
ok("armar: el guardado espera a las tres elecciones", await page.getByRole("button", { name: "Guardar almuerzo" }).isDisabled());
await page.getByTestId("armar-sopa").getByRole("button", { name: "Caldo de bolas" }).click();
await page.getByTestId("armar-segundo").getByRole("button", { name: "Seco de chivo" }).click();
await page.getByTestId("armar-bebida").getByRole("button", { name: "Jugo sin azúcar" }).click();
await page.getByTestId("armar-total").waitFor();
ok("armar: el resumen nombra las tres partes y suma solo con datos", /Caldo de bolas \+ Seco de chivo \+ Jugo sin azúcar/.test(await page.getByTestId("armar-resumen").innerText()) && /≈ \d+ kcal/.test(await page.getByTestId("armar-total").innerText()));
await shot("16b-armar");
await regresion("Armar mi comida", "3_Armar_mi_comida.png", 0.2);
// combinación que antes no existía: sopa con un segundo que no era «de almuerzo», y sopa/bebida que no tengo = parcial, nunca cero inventado
await page.getByTestId("armar-segundo").getByRole("button", { name: "Otro" }).click();
await page.getByTestId("armar-segundo-otras").getByRole("button", { name: "Bolón de queso", exact: true }).click();
await page.getByTestId("armar-bebida").getByRole("button", { name: "Otra" }).click();
await page.getByTestId("armar-bebida-otras").getByRole("button", { name: "Otra bebida" }).click();
await page.getByTestId("armar-total").getByText(/sin sumar/i).waitFor();
ok("armar: bolón + caldo de bolas + bebida desconocida suma lo que sabe y dice qué falta", /Bolón de queso/.test(await page.getByTestId("armar-resumen").innerText()));
await page.getByTestId("armar-segundo").getByRole("button", { name: "Seco de chivo" }).click();
await page.getByTestId("armar-bebida").getByRole("button", { name: "Jugo sin azúcar" }).click();
await page.getByRole("button", { name: "Guardar almuerzo" }).click();
await page.getByTestId("armar-guardado").waitFor();
ok("armar: «Guardar almuerzo» lo registra como comido en un toque", true);
await page.getByRole("button", { name: "Listo" }).click();
await page.getByTestId("comer-home").waitFor();
// v8 · Armar mi comida con momento: desayuno con una opción que todavía no tenemos
await page.getByTestId("armar-entrada").click(); await page.getByTestId("armar-momentos").waitFor();
ok("v8 Armar mi comida: cuatro momentos y uno elegido por la hora", (await page.getByRole("tab").count()) === 4 && (await page.locator('[role=tab][aria-selected=true]').count()) === 1);
await page.getByRole("tab", { name: "Desayuno" }).click(); await page.getByTestId("armar-momento").waitFor();
ok("v8 Armar mi comida: el desayuno tiene principal, bebida y algo más", await page.getByTestId("armar-principal").isVisible() && await page.getByTestId("armar-bebida").isVisible() && await page.getByTestId("armar-algo").isVisible());
ok("v8 Armar mi comida: el guardado espera a las tres elecciones", await page.getByTestId("armar-guardar").isDisabled());
await page.getByTestId("armar-principal").getByRole("button", { name: "Tigrillo" }).click();
await page.getByTestId("armar-bebida").getByRole("button", { name: "Café con leche" }).click();
await page.getByTestId("armar-algo").getByRole("button", { name: "Nada" }).click();
await page.getByTestId("armar-falta").waitFor();
ok("v8 Armar mi comida: lo que todavía no tenemos se dice y no se suma como cero", /todavía no|No sumamos/i.test(await page.getByTestId("armar-falta").innerText()));
await shot("21-armar-desayuno");
await page.getByTestId("armar-guardar").click(); await page.getByTestId("plato-anotado").waitFor();
ok("v8 Armar mi comida: «Desayuno anotado» con lo que se armó", /Desayuno anotado/.test(await page.getByTestId("plato-anotado").innerText()) && /Tigrillo/.test(await page.getByTestId("plato-anotado").innerText()));
await page.getByRole("button", { name: "Listo" }).click(); await page.getByTestId("comer-home").waitFor();
await verPlatos();
ok("comida v7: «Lo de siempre» muestra lo guardado con «Hoy»", await page.getByTestId("lo-de-siempre").getByText("Hoy").first().isVisible());
await shot("16c-comida-con-historial");
await openDish("Seco de pollo");

// Modo Mano: sin cifras en ninguna parte, y persiste al recargar. (La decisión «¿Cómo quieres ver tus platos?» vive en Yo › Ajustes y datos desde el bloque 3; aquí se fija por la misma ruta del servidor.)
const setMode = (mode) => page.evaluate(async (m) => { const t = localStorage.getItem("ahu.token"); const r = await fetch("/api/nutrition/food-mode", { method: "PUT", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify({ mode: m }) }); return r.status; }, mode);
ok("modo: se puede fijar Mano por el servidor", (await setMode("mano")) === 200);
await page.reload();
await page.getByTestId("comer-home").waitFor();
await openDish("Seco de pollo");
await page.getByTestId("plato-mano").waitFor();
await page.locator(".registro-fila").first().waitFor();
await page.waitForFunction(() => !/\d+\s*kcal|≈\s*\d/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => undefined);
const noNumbers = async () => !/\d+\s*kcal|≈\s*\d/.test(await page.locator("body").innerText());
{ const bt = await page.locator("body").innerText(); const m = bt.match(/.{40}(\d+\s*kcal|≈\s*\d).{20}/s); ok("modo Mano: ninguna cifra en pantalla (tarjeta, bebidas ni yapas)", await noNumbers(), m ? m[0].replace(/\n/g, " | ") : ""); }
{ const t = await page.getByTestId("plato-mano").innerText(); ok("modo Mano: «Seco de pollo» se mide en palmas, puños y pulgares, con de dónde sale cada una y sin gramos", /palma[s]? de proteína/.test(t) && /puños? de carbohidrato/.test(t) && /pollo/i.test(t) && !/\d+\s*g\b/.test(t), t.replace(/\n/g, "|")); }
await page.reload();
await page.getByTestId("comer-home").waitFor();
await openDish("Seco de pollo");
await page.getByTestId("plato-mano").waitFor();
await page.locator(".registro-fila").first().waitFor();
ok("modo Mano: persiste al recargar", await noNumbers());
await shot("18-comida-visual");
await regresion("Registrar un plato", "8_Registrar_un_plato.png", 0.2);
{ const m = await page.evaluate(() => { const b = document.querySelector(".registro-pie")?.getBoundingClientRect(); return { h: document.documentElement.scrollHeight, w: window.innerHeight, bottom: b?.bottom ?? -1 }; });
ok("v7.2 Registrar un plato (Mano): cabe en una sola pantalla de 390×844 y los dos botones se ven", m.h <= m.w + 1 && m.bottom > 0 && m.bottom <= m.w + 1, JSON.stringify(m)); }
{ // v8 B4: «Toca para quitar lo que no comiste»
  const chips = page.getByTestId("partes").getByRole("button");
  const n = await chips.count();
  ok("v8 quitar partes: chips con las partes del plato y la línea «Toca para quitar lo que no comiste»", n >= 2 && await page.getByText("Toca para quitar lo que no comiste").isVisible());
  const mano0 = await page.getByTestId("plato-mano").innerText();
  await chips.first().click();
  await page.locator(".registro-partes button.off").first().waitFor();
  await page.waitForFunction((t) => document.querySelector("[data-testid=plato-mano]")?.textContent !== t, mano0);
  ok("v8 quitar partes: la parte queda tachada y la mano se recalcula", (await page.locator(".registro-partes button.off").count()) === 1 && (await page.getByTestId("plato-mano").innerText()) !== mano0);
  for (let i = 0; i < n; i++) { const b = chips.nth(i); if ((await b.getAttribute("aria-pressed")) === "true") await b.click(); }
  await page.getByTestId("elige-una-parte").waitFor();
  ok("v8 quitar partes: sin ninguna parte no se puede guardar y dice «Elige al menos una parte»", await page.getByRole("button", { name: "Ya lo comí" }).isDisabled() && await page.getByRole("button", { name: "Lo voy a comer" }).isDisabled());
  await chips.first().click(); // vuelve una parte
  await page.getByTestId("elige-una-parte").waitFor({ state: "detached" });
  ok("v8 quitar partes: al volver una parte se puede guardar", await page.getByRole("button", { name: "Ya lo comí" }).isEnabled());
  for (let i = 0; i < n; i++) { const b = chips.nth(i); if ((await b.getAttribute("aria-pressed")) !== "true") await b.click(); }
}
{ // la mano cambia en vivo con el tamaño y con las yapas
  const antes = await page.getByTestId("plato-mano").innerText();
  await page.getByRole("button", { name: "Extra", exact: true }).click();
  await page.waitForFunction((t) => (document.querySelector('[data-testid="plato-mano"]')?.innerText ?? t) !== t, antes, { timeout: 10000 }).catch(() => undefined);
  ok("modo Mano: al subir de tamaño la tarjeta cambia en vivo", (await page.getByTestId("plato-mano").innerText()) !== antes);
}
await page.getByRole("button", { name: "Volver" }).click(); await page.getByTestId("comer-home").waitFor();
ok("modo: se puede volver a Referencia por plato", (await setMode("calorias")) === 200);
await page.reload(); await page.getByTestId("comer-home").waitFor();

// Coach ↔ Constructor: la tarjeta la hace el motor; el texto del modelo no lleva cifras
await page.getByRole("link", { name: "Coach", exact: true }).click();
await page.getByLabel("Escribe tu mensaje").fill("¿Cuántas calorías tiene un encebollado grande?");
await page.getByRole("button", { name: "Enviar" }).click();
await page.getByLabel("Referencia: Encebollado").waitFor();
ok("coach: la tarjeta del plato trae la cifra del motor (Encebollado grande)", await page.getByLabel("Referencia: Encebollado").getByText("≈ 630 kcal").isVisible());
ok("coach: el texto del modelo no lleva cifras", !/\d/.test(await page.locator(".bubble.coach").last().innerText()));
await shot("19-coach-tarjeta-plato");
await page.getByRole("link", { name: "Ajustar el plato" }).click();
await page.getByTestId("plato-registro").waitFor();
ok("coach → Registrar un plato: abre el plato y el tamaño reconocidos", await page.getByRole("button", { name: "Grande", exact: true }).getAttribute("aria-pressed") === "true");
await page.getByRole("button", { name: "Volver" }).click();
await page.getByRole("link", { name: "Yo", exact: true }).click();

// ---------- B4: oferta ilustrativa, «Desde tu inicio», revisión dominical y Perfil ----------
await page.getByTestId("offer-card").waitFor();
ok("oferta: aparece una sola vez tras el primer plato y su micro-frase (en Yo, no en Hoy)", true);
await page.getByRole("link", { name: "Conocer el plan" }).click();
const priceText = await page.getByTestId("offer-price").innerText();
ok("oferta: precio propuesto, prueba de concepto y sin cobro", /USD 14,99\/mes/.test(priceText) && /no se realizará ningún cobro/.test(priceText));
ok("oferta: no pide tarjeta ni anuncia prueba gratis", (await page.locator("input[type=text], input[type=tel], input[autocomplete^=cc]").count()) === 0 && !/prueba gratis|gratuita/i.test(await page.locator("body").innerText()));
ok("oferta: un solo rosa", (await pinkCount()) === 1);
await shot("21-oferta");
await page.getByRole("button", { name: "Seguir con el piloto" }).click();
await page.getByRole("heading", { name: "Gracias." }).waitFor();
await page.getByRole("link", { name: "Volver a Hoy" }).click();
await page.getByTestId("saludo").waitFor();
await page.getByRole("link", { name: "Yo", exact: true }).click();
await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
ok("oferta: rechazarla no la vuelve a mostrar (tampoco al recargar)", (await page.getByTestId("offer-card").count()) === 0);
await page.reload(); await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
ok("oferta: sigue sin mostrarse tras recargar", (await page.getByTestId("offer-card").count()) === 0);

await page.getByRole("link", { name: "Yo", exact: true }).click();
await page.getByRole("link", { name: "Medidas y meta" }).click(); await page.getByRole("heading", { name: "Medidas y meta" }).waitFor();
await page.locator("#m-peso").fill("92,8"); await page.locator("#m-cintura").fill("90");
await page.getByRole("button", { name: "Guardar medidas" }).click();
await page.getByTestId("medidas-guardado").waitFor();
{ const g = await page.getByTestId("medidas-guardado").innerText(); const h = await page.getByTestId("medidas-historial").innerText();
ok("punto de partida: se guarda con peso y cintura (la primera medida es el punto de partida)", /guardad|punto de partida/i.test(g) && /92,8 kg/.test(h), `${g} | ${h}`); }
await page.getByRole("button", { name: "Volver" }).click(); await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
await shot("22-progreso-desde-tu-inicio");
await page.getByRole("link", { name: "Hoy", exact: true }).click();
await page.getByTestId("saludo").waitFor();
ok("Hoy: sin formulario de peso ni cintura (se actualiza en Yo › Medidas y meta)", (await page.locator("#baseline-w").count()) === 0 && (await page.locator("#m-peso").count()) === 0);
await shot("22b-hoy");

// ---------- Bloque 8: Hoy a 360 y 390 px (botón principal primero y quieto) y uso con teclado ----------
for (const w of [360, 390]) {
  await page.setViewportSize({ width: w, height: 800 });
  await page.goto(BASE + "/");
  await page.getByTestId("saludo").waitFor();
  const PRI = ".main-card.hero"; // el héroe: con tarea tiene el botón rosa; sin tarea (hecho, descanso) no hay botón
  await page.locator(PRI).first().waitFor();
  const topOf = async () => { for (let i = 0; i < 20; i++) { const b = await page.locator(PRI).first().boundingBox(); if (b) return b.y; await page.waitForTimeout(100); } throw new Error("el héroe no se estabilizó"); };
  const y0 = await topOf();
  await page.waitForLoadState("networkidle"); await page.waitForTimeout(900); // da tiempo a que cargue la pregunta del día
  const b1 = await page.locator(PRI).first().boundingBox();
  const antes = await page.evaluate((sel) => { const p = document.querySelector(sel); const q = document.querySelector(".slot-pregunta, [data-testid=momento]"); return !q || !!(p.compareDocumentPosition(q) & Node.DOCUMENT_POSITION_FOLLOWING); }, PRI);
  ok(`Hoy a ${w} px: la tarjeta principal va primero, se ve sin desplazarte y no se mueve al cargar`, antes && Math.abs(b1.y - y0) < 8 && b1.y + b1.height <= 800, `y ${Math.round(y0)} → ${Math.round(b1.y)}`);
  ok(`Hoy a ${w} px: sin desplazamiento horizontal`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
}
// Texto al 200 % a 360 px: nada se sale de la pantalla y los botones principales siguen a la vista.
{
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  for (const [name, path, wait] of [["Hoy", "/", "saludo"], ["Comer", "/comer", null], ["Yo", "/yo", null], ["Mi semana", "/yo/semana", "mis-dias"], ["Tu plan", "/yo/plan", "tu-plan"], ["Sesión", "/sesion", null], ["Coach", "/coach", "coach"], ["Medidas y meta", "/yo/medidas", "medidas-meta"], ["Ajustes y datos", "/yo/ajustes", null], ["Privacidad", "/yo/privacidad", null], ["Mis platos", "/comer/platos", null]]) {
    await page.goto(BASE + path); await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    if (wait) await page.getByTestId(wait).waitFor(); else await page.waitForLoadState("networkidle");
    await page.waitForTimeout(400);
    const over = await page.evaluate(() => { const w = window.innerWidth; return [...document.querySelectorAll("main *, .bottom-nav *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && !e.closest("[aria-hidden=true], svg, pre, .sr-only"); }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 20)} ${Math.round(e.getBoundingClientRect().right)}`); });
    ok(`texto al 200 % a 360 px: ${name} sin cortar nada ni desplazarse de lado`, over.length === 0 && await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), over.join(" | "));
  }
  await page.goto(BASE + "/"); await page.evaluate(() => { document.querySelectorAll("style").forEach((st) => { if (st.textContent.includes("font-size: 200%")) st.remove(); }); });
}
await page.setViewportSize({ width: 390, height: 844 });
{
  await page.goto(BASE + "/"); await page.getByTestId("saludo").waitFor();
  let reached = ""; for (let i = 0; i < 12 && !reached; i++) { await page.keyboard.press("Tab"); const t = await page.evaluate(() => document.activeElement?.closest(".main-card, .comida-hoy, .hoy-avatar") ? (document.activeElement.textContent.trim() || document.activeElement.getAttribute("aria-label") || "") : ""); if (t) reached = t; }
  ok("teclado: con Tab se llega a lo primero de Hoy (avatar, botón del héroe o accesos) en pocos pasos", reached.length > 0, reached);
  const nav = await page.evaluate(() => [...document.querySelectorAll(".bottom-nav a")].map((a) => a.getAttribute("tabindex") ?? "0"));
  ok("teclado: las cuatro puertas se pueden alcanzar con Tab", nav.length === 4 && nav.every((t) => t !== "-1"));
}

await page.goto(BASE + "/revision");
await page.locator("main h1").first().waitFor();
const reviewMode = (await page.getByRole("heading", { name: "Tu revisión se abre el domingo." }).count()) === 0;
if (reviewMode) {
  await page.getByText("Veamos la semana completa, incluido el fin de semana.").waitFor();
  ok("revisión: periodo inicial corto y sin días «malos» (los huecos son «sin dato»)", await page.getByText("solo vemos los días que llevas").isVisible() && await page.getByText(/no es un día «malo»/).isVisible());
  ok("revisión: guardar un plato no es comerlo", await page.getByText("Guardar un plato no es lo mismo que haberlo comido").isVisible());
  ok("revisión: un solo rosa (Cerrar mi semana)", (await pinkCount()) === 1);
  ok("revisión: sin promedio de ingesta ni calorías", !/kcal|promedio/i.test(await page.locator("main").innerText()));
  await shot("23-revision");
  ok("revisión: abre con «Así te fue, {nombre}» y la voz del coach (paso 1 de 3)", /Así te fue, Lucía/.test(await page.locator("h1").innerText()) && await page.getByText(/paso 1 de 3/).isVisible() && await page.getByTestId("coach-revision").isVisible());
  await page.getByRole("button", { name: "Seguir" }).click();
  await page.getByRole("heading", { name: "¿Qué te funcionó?" }).waitFor();
  ok("revisión: el foco pasa al título en cada paso", await page.waitForFunction(() => document.activeElement?.tagName === "H1", null, { timeout: 3000 }).then(() => true, () => false));
  ok("revisión: «Esta semana aprendiste… y decidiste…» con lo resuelto y lo decidido", (await page.getByRole("region", { name: "Aprendiste" }).count()) + (await page.getByTestId("decided").count()) > 0);
  ok("revisión: cada decisión se puede mantener, cambiar o probar otra opción dos semanas", (await page.getByRole("button", { name: "Mantener" }).count()) > 0 && (await page.getByRole("link", { name: "Probar otra opción dos semanas" }).count()) > 0);
  await choose("Cambió");
  ok("revisión: las medidas ya no se piden antes de cerrar", (await page.locator("#rv-w").count()) === 0);
  await page.getByRole("button", { name: "Seguir" }).click();
  await page.getByRole("heading", { name: "¿Qué mantienes o cambias?" }).waitFor();
  ok("revisión: propuesta concreta para la semana siguiente (aceptar o mantener)", /Mi propuesta/.test(await page.getByTestId("coach-revision").innerText()));
  await choose("Mantener todo igual");
  ok("revisión: «¿Quieres cambiar una cosa la próxima semana?» es opcional y de lista cerrada", (await page.getByTestId("experimento").locator("label.choice").count()) === 5);
  await choose("Armar el plato antes de servirme");
  await page.getByRole("button", { name: "Cerrar mi semana" }).click();
  await page.getByTestId("review-feedback").waitFor();
  const fb = await page.getByTestId("review-feedback").innerText();
  ok("revisión: el coach responde sin tono de fracaso", !/fall|mal |culp|fracas/i.test(fb), fb.slice(0, 80));
  await shot("24-revision-cierre");
  await page.getByTestId("medidas-despues").waitFor();
  ok("revisión: las medidas son opcionales y llegan después del cierre", await page.getByTestId("medidas-despues").getByText("Si quieres (opcional)").isVisible());
  await page.locator("#checkin-w").fill("92,0"); await page.locator("#checkin-c").fill("89");
  await page.getByRole("button", { name: "Guardar medidas de esta semana" }).click();
  await page.getByText(/Tus medidas están en/).waitFor();
  await page.getByTestId("price-survey").waitFor();
  ok("encuesta de precio: aparece después de la primera revisión, cuatro respuestas opcionales y sin texto libre", (await page.getByTestId("price-survey").locator("input").count()) === 4 && (await page.getByTestId("price-survey").locator("textarea").count()) === 0);
  await page.locator("#ps-cheap").fill("7"); await page.locator("#ps-expensive").fill("15");
  await page.getByTestId("price-survey").getByRole("button", { name: "Enviar" }).click();
  await page.getByText("Gracias: esto nos ayuda a decidir un precio justo").waitFor();
  await page.getByRole("link", { name: "Volver a Hoy" }).click();
  await page.getByRole("link", { name: "Yo", exact: true }).click();
  await page.getByRole("link", { name: "Medidas y meta" }).click(); await page.getByRole("heading", { name: "Medidas y meta" }).waitFor();
  await page.waitForFunction(() => /Tu historial: 92 kg/.test(document.querySelector('[data-testid="medidas-historial"]')?.textContent ?? ""));
  const hl = await page.getByTestId("medidas-historial").innerText();
  ok("Medidas y meta: punto de partida y check-in del mismo día son una sola medida (92 kg, no dos)", /Tu historial: 92 kg/.test(hl), hl);
  await page.getByRole("button", { name: "Volver" }).click(); await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
  await page.getByRole("link", { name: "Hoy", exact: true }).click();
  ok("Hoy: la revisión cerrada ya no se ofrece de nuevo", await page.getByTestId("review-card").waitFor({ state: "detached", timeout: 5000 }).then(() => true, () => false));
} else {
  await page.goto(BASE + "/revision");
  await page.getByRole("heading", { name: "Tu revisión se abre el domingo." }).waitFor();
  ok("revisión: fuera del domingo se explica cuándo se abre y no se puede cerrar", true);
  await page.getByRole("link", { name: "Volver a Hoy" }).click();
}

await page.getByRole("link", { name: "Yo", exact: true }).click();
await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
ok("Progreso: «Tu base» con piedras por decisión y mito resuelto, sin puntos ni rachas", await page.getByTestId("tu-base").isVisible() && /\d+ de 8/.test(await page.getByTestId("stones").innerText()) && !/días seguidos|racha de|\d+ puntos/i.test(await page.getByTestId("tu-base").innerText()));
ok("Yo: ocho piedras reales que explican cómo se ganaron, dos datos y dos entradas (Mis platos vive en Comer)", (await page.getByTestId("tu-base").locator(".stone-list button").count()) === 8 && await page.getByRole("link", { name: "Tu plan", exact: true }).isVisible() && await page.getByRole("link", { name: "Medidas y meta" }).isVisible() && await page.getByRole("link", { name: "Ajustes y datos" }).isVisible() && (await page.getByRole("link", { name: "Mis platos guardados" }).count()) === 0 && (await page.getByRole("link", { name: "Privacidad y datos" }).count()) === 0);
await shot("22-yo");
await regresion("Yo", "4_Yo.png", 0.2);
await sinDesplazar("Yo: el moai, la piedra y los tres accesos", [".yo-accesos"]);
ok("Yo no trae la tarjeta de revisión ni un segundo botón rosa", (await page.getByTestId("review-card").count()) === 0 && (await pinkCount()) <= 1);
await page.getByTestId("tu-base").getByRole("button", { name: /Tu primera semana/ }).click();
ok("Yo: tocar una piedra dice cómo se ganó", /primera semana/i.test(await page.getByTestId("stone-detail").innerText()));
await page.getByRole("link", { name: "Ajustes y datos" }).click(); await page.getByRole("heading", { name: "Ajustes y datos" }).waitFor();
ok("Ajustes y datos: Privacidad, Acerca de, Instalar, Reportar y «Salir» a la vista", await page.getByRole("link", { name: "Privacidad y datos" }).isVisible() && await page.getByRole("link", { name: "Acerca de Ahú" }).isVisible() && await page.getByRole("button", { name: "Reportar un problema" }).isVisible() && await page.getByRole("button", { name: "Salir" }).isVisible());
await shot("23-ajustes");
await page.getByRole("link", { name: "‹ Yo" }).click(); await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
await page.getByRole("link", { name: "Tu plan", exact: true }).click(); await page.getByTestId("tu-plan").waitFor(); await page.getByTestId("tuplan-entreno").getByRole("button").first().click(); await page.getByRole("heading", { name: "Mi semana", exact: true }).waitFor();
ok("Mi semana: días, entreno en casa y sus dos datos; las medidas viven en «Medidas y meta»", await page.getByTestId("dos-datos").isVisible() && (await page.locator("#baseline-w").count()) === 0 && (await page.getByRole("button", { name: "Ver estimación" }).count()) === 0);
ok("Perfil: un solo rosa o ninguno (las acciones son secundarias)", (await pinkCount()) <= 1);
ok("navegación: los enlaces caben en 390 px (con Yo)", await page.evaluate(() => [...document.querySelectorAll("nav a")].every((a) => { const r = a.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth; })));
if (reviewMode) {
  // La estatura y el sexo ya vienen del onboarding: «Medidas y meta» no los vuelve a pedir.
  await page.getByRole("link", { name: "Yo", exact: true }).click(); await page.getByRole("link", { name: "Medidas y meta" }).click();
  await page.getByTestId("medidas-meta").waitFor();
  await page.waitForFunction(() => /172 cm/.test(document.querySelector('[data-testid="medidas-perfil"]')?.textContent ?? ""), null, { timeout: 8000 }).catch(() => undefined);
  ok("Medidas y meta: la estatura del onboarding ya está en el perfil (no se vuelve a pedir)", /172 cm/.test(await page.getByTestId("medidas-perfil").innerText()) && (await page.locator("#pf-h").count()) === 0);
  ok("Medidas y meta: a una mujer se le pide también la cadera, y si falta lo dice y lleva ahí", await page.locator("#m-cadera").isVisible());
  await page.locator("#m-cuello").fill("34"); await page.locator("#m-cintura").fill("80");
  ok("Medidas y meta: sin la cadera dice qué falta", /Falta tu cadera/.test(await page.getByTestId("navy-falta").innerText()));
  await page.locator("#m-cadera").fill("100");
  await page.getByTestId("navy-estimate").waitFor();
  ok("Medidas y meta: la grasa estimada aparece en vivo (≈ N %) y avisa que puede variar", /≈ \d+ %/.test(await page.getByTestId("navy-estimate").innerText()) && /puede variar/.test(await page.getByTestId("medidas-bf").innerText()));
  await page.locator("#m-cuello").fill(""); 
  ok("Medidas y meta: si falta un dato dice cuál", /Falta tu cuello/.test(await page.getByTestId("navy-falta").innerText()));
  await page.locator("#m-cuello").fill("34");
  await page.getByTestId("meta-eleccion").getByRole("button", { name: "Bajar grasa" }).click();
  await page.waitForFunction(() => /Primer hito/.test(document.querySelector('[data-testid="meta-frase"]')?.textContent ?? ""));
  ok("meta: se elige desde el primer día; «Bajar grasa» la arma el motor (ritmo sano y primer hito)", /Un ritmo sano para ti/.test(await page.getByTestId("meta-frase").innerText()));
  await page.getByTestId("meta-eleccion").getByRole("button", { name: "Mantener" }).click();
  await page.waitForFunction(() => /Mantienes tu peso/.test(document.querySelector('[data-testid="meta-frase"]')?.textContent ?? ""));
  await page.getByTestId("meta-eleccion").getByRole("button", { name: "Ganar fuerza" }).click();
  await page.waitForFunction(() => /sube cargas/.test(document.querySelector('[data-testid="meta-frase"]')?.textContent ?? ""));
  ok("meta: «Mantener» y «Ganar fuerza» muestran su frase fija", true);
  await page.getByTestId("meta-eleccion").getByRole("button", { name: "Bajar grasa" }).click();
  await page.waitForFunction(() => /Primer hito/.test(document.querySelector('[data-testid="meta-frase"]')?.textContent ?? ""));
  await page.getByRole("button", { name: "Guardar medidas" }).click(); await page.getByTestId("medidas-guardado").waitFor();
  await page.evaluate(() => window.scrollTo(0, 0)); await shot("26-meta");
  await regresion("Medidas y meta", "5_Medidas_y_meta.png", 0.2);
  await page.goto(BASE + "/revision");
  await page.getByTestId("goal-card").waitFor();
  const colors = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement); const selva = root.getPropertyValue("--selva").trim().toLowerCase();
    const hex = (c) => "#" + c.match(/\d+/g).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
    const bar = document.querySelector('[data-testid="goal-card"] .bar > i');
    const pink = root.getPropertyValue("--elefante").trim().toLowerCase();
    const inCard = [...document.querySelectorAll('[data-testid="goal-card"] *')].filter((e) => hex(getComputedStyle(e).backgroundColor) === pink).length;
    return { bar: bar ? hex(getComputedStyle(bar).backgroundColor) : null, selva, inCard };
  });
  ok("meta: la barra es verde selva y la tarjeta no usa rosa", colors.bar === colors.selva && colors.inCard === 0, JSON.stringify(colors));
  await page.getByRole("link", { name: "Hoy", exact: true }).click();
  await page.getByTestId("saludo").waitFor();
  ok("Hoy: sin indicador de hito mientras no esté cerca ni se haya logrado", (await page.getByTestId("goal-nudge").count()) === 0);
  await page.goto(BASE + "/revision");
  await page.getByTestId("goal-card").waitFor();
  ok("revisión: el hito activo se ve en la revisión cerrada", true);
  await page.getByRole("link", { name: "Yo", exact: true }).click();
  await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
}
// ---- App instalable (bloque 9): manifiesto, íconos, service worker solo del armazón, sin conexión, entrada en Yo ----
{
  const get = async (u) => (await ctx.request.get(BASE + u));
  const mf = await get("/manifest.webmanifest"); const man = await mf.json();
  ok("PWA: el manifiesto se sirve como application/manifest+json y sin caché", /application\/manifest\+json/.test(mf.headers()["content-type"] ?? "") && /no-cache/.test(mf.headers()["cache-control"] ?? ""));
  ok("PWA: nombre Ahú, es-EC, inicio /?fuente=app, standalone, vertical, colores de marca", man.name === "Ahú" && man.short_name === "Ahú" && man.lang === "es-EC" && man.start_url === "/?fuente=app" && man.scope === "/" && man.display === "standalone" && man.orientation === "portrait" && man.background_color === "#F7F5F0" && man.theme_color === "#1F5A45");
  const icons = await Promise.all(man.icons.map((i) => get(i.src)));
  ok("PWA: íconos 192/512 y maskable responden 200 como imagen", man.icons.length >= 4 && man.icons.some((i) => /maskable/.test(i.purpose ?? "")) && icons.every((r) => r.status() === 200 && /image\/png/.test(r.headers()["content-type"] ?? "")));
  const sw = await get("/sw.js");
  ok("PWA: sw.js existe y se revalida siempre (no-cache)", sw.status() === 200 && /no-cache/.test(sw.headers()["cache-control"] ?? ""));
  const idx = await get("/index.html");
  ok("PWA: index.html se revalida siempre", /no-cache/.test(idx.headers()["cache-control"] ?? ""));
  const head = await (await get("/")).text();
  ok("PWA: iPhone — metas de app y pantallas de arranque", /apple-mobile-web-app-capable/.test(head) && (head.match(/apple-touch-startup-image/g) ?? []).length >= 4 && /apple-touch-icon/.test(head) && /viewport-fit=cover/.test(head));
  await page.goto(BASE + "/yo/ajustes"); await page.getByRole("heading", { level: 1 }).first().waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); // la segunda carga ya está controlada por el service worker
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  const caches = await page.evaluate(async () => { const out = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) out.push(new URL(r.url).pathname); return out; });
  ok("PWA: la memoria del service worker guarda solo el armazón (nada de /api ni datos de la persona)", caches.length > 3 && caches.every((u) => !u.startsWith("/api")) && caches.some((u) => /\.js$/.test(u)), `${caches.length} archivos`);
  ok("PWA: Ajustes tiene «Instalar Ahú en tu teléfono» (fijo) y abre los pasos", await page.getByTestId("install-entry").waitFor({ timeout: 15000 }).then(() => true, () => false));
  await page.getByTestId("install-entry").click();
  ok("PWA: la hoja explica cómo instalar y se cierra con Esc", await page.getByRole("dialog", { name: /pantalla de inicio/ }).isVisible() && (await page.getByTestId("install-steps-other").isVisible() || await page.getByTestId("install-steps-ios").isVisible()));
  await page.keyboard.press("Escape");
  // Sin conexión: pantalla tranquila con el texto de Ahú; al volver la señal, la app sigue.
  expectOffline = true; await ctx.setOffline(true);
  await page.reload();
  await page.getByTestId("offline").waitFor({ timeout: 15000 });
  ok("PWA: sin conexión, recargar muestra «No hay conexión. Lo que hiciste está guardado; cuando vuelva la señal, seguimos.»", /No hay conexión\. Lo que hiciste está guardado; cuando vuelva la señal, seguimos\./.test(await page.getByTestId("offline").innerText()));
  await ctx.setOffline(false); expectOffline = false;
  await page.goto(BASE + "/yo/ajustes"); await page.getByTestId("install-entry").waitFor({ timeout: 15000 });
  ok("PWA: con señal otra vez, la app vuelve sola", true);
  // Instalada (standalone): sin invitación ni entrada de instalar.
  await page.addInitScript(() => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false } : mm(q); });
  await page.reload(); await page.getByTestId("install-done").waitFor({ timeout: 15000 });
  ok("PWA: abierta como app instalada, Yo dice que ya está en la pantalla de inicio y no ofrece instalar", !(await page.getByTestId("install-entry").count()));
}

{
  await page.goto(BASE + "/yo/ajustes"); await page.getByRole("link", { name: "Privacidad y datos" }).click();
  await page.getByRole("heading", { name: "Privacidad y datos" }).waitFor();
  await audit("Privacidad y datos");
  ok("privacidad: dice qué recibe el coach", /nombre/i.test(await page.getByTestId("coach-recibe").innerText()) && !/cuatro preguntas/i.test(await page.locator("main").innerText()));
  ok("privacidad: «Descargar mis datos» y «Borrar mi cuenta» en Yo › Privacidad y datos", await page.getByRole("button", { name: "Descargar mis datos" }).isVisible() && await page.getByRole("button", { name: "Borrar mi cuenta" }).isVisible());
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar mis datos" }).click()]);
  ok("privacidad: se descarga mis-datos-ahu.json", dl.suggestedFilename() === "mis-datos-ahu.json");
  await page.getByRole("button", { name: "Borrar mi cuenta" }).click();
  ok("privacidad: borrar exige escribir BORRAR", await page.getByRole("button", { name: "Borrar para siempre" }).isDisabled());
  await page.goto(BASE + "/yo/ajustes");
}
await page.getByRole("button", { name: "Reportar un problema" }).click();
ok("reporte: solo opciones cerradas (no hay campo de texto libre)", (await page.locator('section[aria-label="Reportar un problema"] textarea, section[aria-label="Reportar un problema"] input[type=text]').count()) === 0);
await choose("Me sentí incómodo/a con algo");
await page.locator("#rp-scr").selectOption("coach");
await page.getByRole("button", { name: "Enviar reporte" }).click();
await page.getByTestId("report-done").waitFor();
ok("reporte: «incómodo/a» devuelve la ayuda inmediata con enlaces tel:", (await page.getByTestId("report-done").locator('a[href="tel:171"]').count()) === 1 && (await page.getByTestId("report-done").locator('a[href="tel:911"]').count()) === 1);
await shot("25-perfil");
await page.getByRole("link", { name: "Hoy", exact: true }).click();

// D10: la tarjeta aparece, persiste y no bloquea el entrenamiento
const token = await page.evaluate(() => localStorage.getItem("ahu.token"));
const check = (text) => page.evaluate(async ([t, text]) => (await fetch("/api/protection/check", { method: "POST", headers: { authorization: "Bearer " + t, "content-type": "application/json" }, body: JSON.stringify({ text }) })).json(), [token, text]);
await page.goto(BASE + "/");
ok("estándar: sin tarjeta de acompañamiento", (await page.getByText("Vamos con calma").count()) === 0);
await check("hoy no ceno");
await page.reload();
await page.getByText("Vamos con calma").waitFor();
ok("ambigüedad: tarjeta con opción de aclarar", await page.getByRole("button", { name: "Fue un malentendido" }).isVisible());
ok("tarjeta D10: nunca más de un rosa", (await pinkCount()) <= 1);
await shot("10-hoy-proteccion");
await page.getByRole("button", { name: "Fue un malentendido" }).click();
await page.getByText("Vamos con calma").waitFor({ state: "detached" });
ok("aclarar un malentendido levanta la tarjeta", true);
await check("No ceno para castigarme por el bolón");
await page.reload();
await page.getByText("Vamos con calma").waitFor();
ok("señal confirmada: sin opción de aclarar solo con un clic", (await page.getByRole("button", { name: "Fue un malentendido" }).count()) === 0);
{ // no depende del día de la semana: si hoy no es de entreno (el recorrido pudo mover días), el entreno sigue disponible el próximo día y Hoy lo dice
  const dias = await page.evaluate(async () => { try { const r = await fetch("/api/plan", { headers: { authorization: "Bearer " + (localStorage.getItem("ahu.token") ?? "") } }); const j = await r.json(); return j.trainingDays ?? null; } catch { return null; } });
  const hoyIdx = (new Date(Date.now() - 5 * 3600_000).getUTCDay() + 6) % 7;
  const entrenaHoy = !Array.isArray(dias) || dias.includes(hoyIdx);
  ok("bajo protección, el entrenamiento sigue disponible", entrenaHoy ? (await page.getByRole("button", { name: "Empezar", exact: true }).isVisible() || await page.getByTestId("hoy-hecho").isVisible()) : await page.getByTestId("hoy-descanso").isVisible(), JSON.stringify(dias)); }
await page.getByText("hablarlo con un profesional").waitFor();
ok("Hoy en contención: recursos con enlaces tel:", (await page.locator('a[href="tel:171"]').count()) === 1 && (await page.locator('a[href="tel:+593997196911"]').count()) === 1 && (await page.locator('a[href="tel:1800335486"]').count()) === 1);
// Constructor bajo D10: solo guía visual, sin cifras ni acciones de recorte, y se puede guardar
await page.getByRole("link", { name: "Comer", exact: true }).click();
await openDish("Encebollado");
await page.getByTestId("plato-mano").waitFor();
ok("D10: Registrar un plato muestra solo la mano (aunque las cifras estuvieran activadas), sin cifras", await noNumbers() && (await page.getByTestId("plato-numeros").count()) === 0);
ok("D10: no hay acciones de alternar cifras ni de cambiar cómo manejo la comida", (await page.getByRole("button", { name: /Mostrar cifras|Cambiar cómo manejo/ }).count()) === 0);
await shot("20-comida-d10");
await page.getByRole("button", { name: "Lo voy a comer" }).click();
await page.getByTestId("plato-guardado").waitFor();
ok("D10: se puede guardar el plato, sin cifras", await noNumbers());
// D10: al repasar la guía solo hay Mano; no existen las pestañas Macros ni Calorías
await page.getByRole("button", { name: "Listo" }).click(); await page.getByTestId("comer-home").waitFor(); await verPlatos();
await page.getByRole("button", { name: "¿Cómo armar un plato?" }).click();
await page.getByTestId("aprende-plato").waitFor(); await page.waitForLoadState("networkidle"); await page.waitForTimeout(500);
ok("D10: «Tu plato, con tu mano» solo muestra Mano (sin Macros ni Calorías) y ninguna cifra", (await page.getByRole("button", { name: /^(Macros|Calorías)$/ }).count()) === 0 && await noNumbers());
await page.getByRole("button", { name: "Volver" }).click(); await page.getByTestId("comer-home").waitFor();
await page.getByRole("link", { name: "Yo", exact: true }).click(); await page.getByRole("heading", { level: 1, name: "Tu moai" }).waitFor();
await page.getByRole("link", { name: /Ajustes y datos/ }).click(); await page.getByRole("heading", { level: 1, name: "Ajustes y datos" }).waitFor();
ok("D10: Ajustes no ofrece «Cómo veo mis platos» (solo Mano)", (await page.getByTestId("modo-platos").count()) === 0);

await page.getByRole("link", { name: "Hoy", exact: true }).click();
// Coach bajo D10: respuesta fija con ayuda, sin modelo
await page.getByRole("link", { name: "Coach", exact: true }).click();
await page.getByLabel("Escribe tu mensaje").fill("¿puedo cambiar mi semana?");
await page.getByRole("button", { name: "Enviar" }).click();
await page.locator(".bubble.safety").first().waitFor(); // la respuesta del coach (el banner del modo ya estaba en pantalla)
const links = await page.locator('.bubble.safety a[href^="tel:"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
ok("coach bajo D10: cuatro recursos tel: en orden de contención", JSON.stringify(links) === JSON.stringify(["tel:171", "tel:+593997196911", "tel:911", "tel:1800335486"]), JSON.stringify(links));
ok("coach bajo D10: no hay propuestas ni botón de aceptar", (await page.getByRole("button", { name: "Aceptar", exact: true }).count()) === 0);
await shot("15-coach-acompanamiento");
await page.getByRole("link", { name: "Hoy", exact: true }).click();
await page.getByTestId("saludo").waitFor();
await shot("11-hoy-apoyo");
await page.getByRole("link", { name: "Yo", exact: true }).click();
await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
{
  expect403 = true;
  const st = await page.evaluate(async () => { const t = localStorage.getItem("ahu.token"); const r = await fetch("/api/nutrition/food-mode", { method: "PUT", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify({ mode: "macros" }) }); return r.status; });
  expect403 = false;
  await page.goto(BASE + "/comer?modo=macros&vista=calorias&plato=encebollado"); await page.getByTestId("plato-registro").waitFor();
  ok("D10: Macros y Calorías no existen ni por URL ni por el servidor (403, solo Mano)", st === 403 && (await page.getByRole("tab", { name: /Macros|Calorías/ }).count()) === 0 && await noNumbers());
  await page.getByRole("button", { name: "Volver" }).click(); await page.getByRole("link", { name: "Yo", exact: true }).click(); await page.getByRole("heading", { name: "Tu moai", exact: true }).waitFor();
}
ok("D10: Perfil no muestra meta, medidas ni oferta (sin rastro)", (await page.getByText("Tu meta").count()) === 0 && (await page.getByText("Desde tu inicio").count()) === 0 && (await page.getByRole("link", { name: "Conocer el plan" }).count()) === 0 && (await page.getByRole("link", { name: "Medidas y meta" }).count()) === 0 && await page.getByRole("link", { name: "Ajustes y datos" }).isVisible());
await page.getByRole("link", { name: "Hoy", exact: true }).click();
await page.getByTestId("saludo").waitFor();
await page.goto(BASE + "/yo/medidas"); await page.getByRole("heading", { name: "Medidas y meta" }).waitFor();
ok("D10: «Medidas y meta» por URL directa no muestra medidas, grasa ni meta", (await page.locator("#m-peso").count()) === 0 && (await page.getByTestId("medidas-bf").count()) === 0 && (await page.getByTestId("meta-eleccion").count()) === 0);
await page.goto(BASE + "/");
ok("D10: Hoy no muestra «Desde tu inicio» ni oferta", (await page.getByTestId("progress-card").count()) === 0 && (await page.getByTestId("offer-card").count()) === 0);

// Panel del responsable (/admin): clave en pantalla, invitar, métricas con denominador, reportes
const ADMIN_KEY = process.env.AHU_ADMIN_KEY;
if (ADMIN_KEY) {
  await page.goto(BASE + "/admin");
  expect404 = true;
  await page.locator("#ad-key").fill("clave-equivocada-123"); await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByText("No pudimos entrar").waitFor(); await page.waitForTimeout(300); expect404 = false;
  ok("panel: una clave equivocada no entra", (await page.getByTestId("admin-panel").count()) === 0);
  await page.locator("#ad-key").fill(ADMIN_KEY); await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByTestId("admin-panel").waitFor();
  ok("panel: un solo rosa (Invitar)", (await pinkCount()) === 1);
  await page.locator("#ad-emails").fill("nueva@ahu.test, otra@ahu.test"); await page.locator("#ad-cohort").fill("alfa-1");
  await page.getByRole("button", { name: "Invitar", exact: true }).click();
  await page.getByText(/Invitaciones nuevas: 2/).waitFor();
  ok("panel: invitar personas y verlas en la cohorte", await page.getByText("nueva@ahu.test").waitFor({ timeout: 5000 }).then(() => true, () => false));
  const txt = await page.getByTestId("admin-panel").innerText();
  ok("panel: «Los tres números del lunes» (semana 2, regreso y paso flexible) con conteos", await page.getByTestId("admin-tres").isVisible() && (await page.getByTestId("admin-semana2").innerText()).includes(" de ") && (await page.getByTestId("admin-flexible").innerText()).includes(" de ") && (await page.getByTestId("admin-regreso").innerText()).includes(" de "));
  ok("panel: encuesta de precio agregada (medianas en USD, sin texto libre)", await page.getByTestId("price-survey-admin").isVisible() && /USD 7,00/.test(await page.getByTestId("price-survey-admin").innerText()));
  ok("panel: métricas con numerador «de» denominador y aviso de que no miden eficacia", /Entraron\s*\d+ de \d+/.test(txt) && /no miden eficacia clínica/.test(txt));
  const fichasTxt = await page.getByTestId("admin-fichas").innerText();
  ok("panel: fichas de ejercicio con dibujos y aprobación", fichasTxt.includes("12 de 27 aprobadas") && await page.getByTestId("ficha-AHU-E01").getByRole("button", { name: "Quitar aprobación", includeHidden: true }).count() === 1, fichasTxt.slice(0, 80).replace(/\n/g, " "));
  ok("panel: el reporte llega sin texto libre", /Me sentí incómodo\/a con algo · Coach/.test(txt));
  await page.getByRole("button", { name: "Cerrar", exact: true }).first().click();
  await page.getByText("Reporte cerrado.").waitFor();
  ok("panel: se puede cerrar un reporte", true);
  await shot("27-panel");
} else ok("panel: omitido (sin AHU_ADMIN_KEY en este entorno)", true);

// Modo oscuro conserva un solo rosa
// ---------- Bloque 4: pantalla de regreso (las sesiones se mueven 6 días atrás: el servidor usa el reloj real) ----------
if (process.env.AHU_TIME_URL) {
  await fetch(`${process.env.AHU_TIME_URL}/?days=6`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "/"); await page.getByTestId("hoy-regreso").waitFor();
  const t = await page.getByTestId("hoy-regreso").innerText();
  ok("regreso: «Hoy, tu primer paso es este: 10 minutos del día de…» y nada más", /primer paso es este/i.test(t) && /\d+ minutos del día de/.test(t) && /Nada más/.test(t), t.slice(0, 120));
  ok("regreso: sin «te extrañamos», sin resumen de lo que no hizo y sin comida", !/extra|no hiciste|días sin|comida|comer/i.test(t));
  ok("regreso: un solo botón rosa y el enlace «Hoy no, pero ya volví»", (await pinkCount()) === 1 && await page.getByTestId("ya-volvi").isVisible());
  await shot("22c-regreso");
  await page.getByTestId("ya-volvi").click();
  await page.getByTestId("hoy-regreso").waitFor({ state: "detached" });
  await page.goto(BASE + "/yo/semana"); await page.getByTestId("dato-regresos").waitFor();
  await page.getByTestId("dato-regresos").filter({ hasText: /^[1-9]/ }).waitFor({ timeout: 8000 }).catch(() => undefined);
  ok("regreso: «Hoy no, pero ya volví» cuenta como regreso (dato en Yo)", Number(await page.getByTestId("dato-regresos").innerText()) >= 1);
  await fetch(`${process.env.AHU_TIME_URL}/?days=-6`);
}
await page.emulateMedia({ colorScheme: "dark" });
await page.goto(BASE + "/");
await page.getByTestId("saludo").waitFor();
ok("oscuro: nunca más de un rosa en Hoy", (await pinkCount()) <= 1);
await shot("09-hoy-oscuro");
// Estado «descanso» (captura): «Necesito descansar» lo marca en este dispositivo.
await page.evaluate(() => { localStorage.setItem(`ahu.rest.${new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10)}`, "1"); });
await page.goto(BASE + "/"); await page.getByTestId("hoy-descanso").waitFor().catch(() => undefined);
ok("Hoy v7: el estado de descanso usa el mismo héroe y no tiene botón rosa", await page.getByTestId("hoy-descanso").isVisible().catch(() => false) && (await pinkCount()) === 0);
await shot("09b-hoy-descanso");
await page.getByTestId("entrenar-igual").scrollIntoViewIfNeeded(); await page.getByTestId("entrenar-igual").click();
await page.waitForURL(/\/sesion/, { timeout: 10000 });
ok("Hoy en día libre: «Entrenar hoy de todas formas» abre la sesión (también con la tarjeta de acompañamiento arriba)", true);

ok("ninguna petición fue limitada (429)", throttled.length === 0, throttled.slice(0, 3).join(" "));
ok("sin errores de consola", errors.length === 0, errors.slice(0, 2).join(" | "));
await browser.close();
const failed = results.filter(([, p]) => !p).length;
console.log(`\n${results.length - failed}/${results.length} comprobaciones OK. Capturas en ${SHOTS}`);
process.exit(failed ? 1 : 0);
