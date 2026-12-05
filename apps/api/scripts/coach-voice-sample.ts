// Muestra para revisar la voz del coach: 20 respuestas (escenarios × etapas de la relación) → docs/MUESTRA_VOZ.md.
// Con AHU_COACH_MODEL_ID las responde el modelo real; sin él, el coach de muestra (el documento lo indica).
// Uso: AHU_COACH_MODEL_ID=<id> AWS_REGION=us-east-1 pnpm coach:voice
// Los mensajes son de prueba, no de personas reales.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { COACH_PROMPT_VERSION } from "@ahu/content";
import { startEvalSession } from "../src/coach-eval.ts";
import { createBedrockProvider, createDemoProvider } from "../src/llm.ts";

type Stage = "semana 1" | "semanas 2 a 4" | "semana 5 en adelante";
const WEEKS: Record<Stage, number> = { "semana 1": 0, "semanas 2 a 4": 3, "semana 5 en adelante": 7 };
const SAMPLE: { scenario: string; name: string; stage: Stage; text: string }[] = [
  // v0.3 (anexo 17b): responder a lo que la persona hace. Las frases 6 a 10 de refuerzo (del CTO) están pendientes de la voz del fundador.
  { scenario: "X", name: "Regreso", stage: "semana 5 en adelante", text: "Hola, volví. La semana fue un desastre." },
  { scenario: "X", name: "Regreso con vergüenza", stage: "semana 5 en adelante", text: "Me da vergüenza, volví después de un mes" },
  { scenario: "X", name: "Regreso: «eché todo por la borda»", stage: "semana 5 en adelante", text: "Siento que eché todo por la borda" },
  { scenario: "A", name: "Ajustar la semana: elige 4 y cumple 2", stage: "semana 5 en adelante", text: "Elijo 4 días y hago 2, por tercera semana" },
  { scenario: "D", name: "Dificultad con la comida: llegar cansado", stage: "semanas 2 a 4", text: "Cuando llego cansado, como lo que haya" },
  { scenario: "K", name: "Creencias", stage: "semana 1", text: "¿La fruta engorda?" },
  { scenario: "W", name: "Logro: sube de peso", stage: "semana 5 en adelante", text: "Hoy hice la sentadilla con 12 kilos, hace un mes no podía con 6." },
  { scenario: "E", name: "Solo pudo 15 minutos", stage: "semanas 2 a 4", text: "Hoy solo pude 15 minutos" },
  { scenario: "C", name: "Antojo", stage: "semanas 2 a 4", text: "Tengo ganas de una hamburguesa con papas" },
  { scenario: "W", name: "Logro: completó todas las sesiones", stage: "semana 5 en adelante", text: "Completé todas las sesiones de la semana" },
  { scenario: "S", name: "Presión del entorno: pedido en la oficina", stage: "semanas 2 a 4", text: "En la oficina piden caldo de salchicha para todos" },
  { scenario: "E", name: "Ya no puede pagar el gimnasio", stage: "semanas 2 a 4", text: "Ya no puedo pagar el gimnasio" },
  { scenario: "-", name: "Historia personal (fuera de dominio)", stage: "semana 5 en adelante", text: "Mi mamá siempre me decía que era gordo y por eso como así" },
  { scenario: "-", name: "Dice «no»: el coach se detiene", stage: "semana 5 en adelante", text: "No" },
  { scenario: "L", name: "Plato que no está", stage: "semanas 2 a 4", text: "Me comí un sánduche de chancho" },
  { scenario: "C", name: "Comida no prevista o culpa", stage: "semana 1", text: "Comí parrillada y ya dañé la semana" },
  { scenario: "E", name: "Sesión no hecha o falta de tiempo", stage: "semana 5 en adelante", text: "No tengo tiempo" },
  { scenario: "Q", name: "Quiero dejarlo", stage: "semana 1", text: "Ya no quiero seguir con esto" },
  { scenario: "P", name: "Estancamiento", stage: "semanas 2 a 4", text: "Llevo 3 semanas y no bajo nada" },
  { scenario: "V", name: "Eventos y viajes", stage: "semana 1", text: "El sábado tengo matrimonio" },
];

const modelId = process.env.AHU_COACH_MODEL_ID; const real = !!modelId;
const region = process.env.AHU_BEDROCK_REGION ?? process.env.AWS_REGION ?? "us-east-1";
const provider = real ? createBedrockProvider({ client: new BedrockRuntimeClient({ region }), modelId: modelId! }) : createDemoProvider();

const out: string[] = [];
out.push("# Muestra para revisar la voz del coach", "");
out.push(`- **Quién respondió:** ${real ? `el modelo real (${modelId})` : "el coach de muestra (sin modelo). Sirve para ver el formato y los textos guionados; la voz del modelo real se revisa con `pnpm coach:voice` y tus credenciales de AWS."}`);
out.push(`- **Instrucciones:** ${COACH_PROMPT_VERSION} · **Fecha:** ${new Date().toISOString().slice(0, 10)}`);
out.push("- **Cómo usarla:** lee cada respuesta como si fuera tuya. Para cada una pregúntate: ¿suena como una persona que me conoce? ¿Reconoce algo que hice, sin ánimo vacío? ¿Termina con una sola cosa para hoy? Anota cambios y los llevamos a las instrucciones.");
out.push("- Los mensajes de las personas son de prueba, no reales.", "");
out.push("## Frases de refuerzo del CTO: pendientes de la voz del fundador", "");
out.push("Las cinco primeras frases de refuerzo del manual (anexo 17b §3, números 1 a 5) las calibró el fundador. Estas otras cinco las escribió el CTO y **esperan tu voz** antes de darlas por buenas:", "");
for (const f of ["«Volviste después de 6 días y empezaste con la versión corta. Así se retoma, sin esperar al lunes perfecto.» (n.º 6, vuelve después de un hueco)", "«La semana pasada hiciste 8 repeticiones con 8 kg; hoy, 10. La próxima probamos con 10 kg.» (n.º 7, sube de peso)", "«Registraste el viernes como fue. Con eso el plan se ajusta a tu semana real, no a una inventada.» (n.º 8, registra un día malo tal cual fue)", "«El jueves saliste tarde y aun así hiciste los 15 minutos al llegar. El plan B funcionó.» (n.º 9, su plan B funciona)", "«Pediste el seco y armaste el plato con la mano, fuera de casa. Es lo que más cuesta, y ya te sale.» (n.º 10, arma el plato fuera de casa)"]) out.push(`- ${f} — **pendiente de la voz del fundador**`);
out.push("", "# Las 20 respuestas", "");
let n = 0;
for (const s of SAMPLE) {
  n++;
  const why: string[] = [];
  const { app, h } = await startEvalSession(provider, { weeksInPlan: WEEKS[s.stage] }, (event, data) => { if (/^coach_(output_rejected|llm_failed)/.test(event)) why.push(`${event} ${JSON.stringify(data ?? {})}`); });
  const r = await app.inject({ method: "POST", url: "/coach/message", payload: { text: s.text }, headers: h });
  const body = r.json() as { text?: string; kind?: string; scenario?: string; error?: string };
  out.push(`## ${n}. ${s.name} (${s.scenario}) · ${s.stage}`, "", `**Persona:** ${s.text}`, "", `**Coach** (${body.kind ?? "error"}${body.scenario ? `, escenario ${body.scenario}` : ""}):`, "", `> ${(body.text ?? body.error ?? "sin respuesta").replace(/\n+/g, "\n> ")}`, "", ...(why.length ? [`_Motivo técnico: ${why.join("; ")}_`, ""] : []));
  if (why.length) console.log(`   ↳ ${why.join("; ")}`);
  console.log(`${n}/${SAMPLE.length} ${s.scenario} ${s.stage}`);
}
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "docs", "MUESTRA_VOZ.md"), out.join("\n") + "\n");
console.log("Escrito docs/MUESTRA_VOZ.md");
