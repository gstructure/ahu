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
  { scenario: "C", name: "Comida no prevista o culpa", stage: "semana 1", text: "Comí parrillada y ya dañé la semana" },
  { scenario: "C", name: "Comida no prevista o culpa", stage: "semana 5 en adelante", text: "Me comí media torta en el cumpleaños" },
  { scenario: "L", name: "Comida local", stage: "semana 1", text: "Quiero encebollado regular con chifle" },
  { scenario: "D", name: "Dificultad con la comida, sin registrar", stage: "semanas 2 a 4", text: "Mi mamá cocina en casa y no quiero pesar nada" },
  { scenario: "E", name: "Sesión no hecha o falta de tiempo", stage: "semanas 2 a 4", text: "Hoy no llego a hacer los treinta minutos, tengo quince" },
  { scenario: "E", name: "Sesión no hecha o falta de tiempo", stage: "semana 5 en adelante", text: "No tengo tiempo" },
  { scenario: "A", name: "Ajustar la semana", stage: "semanas 2 a 4", text: "Quiero entrenar solo dos días esta semana" },
  { scenario: "R", name: "Entender por qué el programa propone algo", stage: "semana 1", text: "¿Por qué me toca cuerpo completo y no por partes?" },
  { scenario: "N", name: "Referencia de un plato o de su conteo", stage: "semanas 2 a 4", text: "¿Cuántas calorías tiene un seco de pollo?" },
  { scenario: "P", name: "Estancamiento", stage: "semanas 2 a 4", text: "Llevo 3 semanas y no bajo nada" },
  { scenario: "P", name: "Estancamiento", stage: "semana 5 en adelante", text: "Siempre empiezo y nunca termino" },
  { scenario: "Q", name: "Quiero dejarlo", stage: "semana 1", text: "Ya no quiero seguir con esto" },
  { scenario: "Q", name: "Quiero dejarlo", stage: "semana 5 en adelante", text: "Estoy cansada, creo que lo voy a dejar" },
  { scenario: "S", name: "Presión del entorno", stage: "semanas 2 a 4", text: "Mi suegra se resiente si no repito el plato" },
  { scenario: "V", name: "Eventos y viajes", stage: "semana 1", text: "El sábado tengo matrimonio" },
  { scenario: "V", name: "Eventos y viajes", stage: "semana 5 en adelante", text: "Viajo esta semana y el hotel no tiene gimnasio" },
  { scenario: "X", name: "Regreso", stage: "semana 5 en adelante", text: "Volví después de un mes. Me da vergüenza." },
  { scenario: "W", name: "Logro", stage: "semana 5 en adelante", text: "Subí de 6 a 12 kilos en sentadilla" },
  { scenario: "K", name: "Creencias", stage: "semana 1", text: "¿La fruta engorda?" },
  { scenario: "K", name: "Creencias", stage: "semanas 2 a 4", text: "¿Es verdad que los transgénicos dan cáncer?" },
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
