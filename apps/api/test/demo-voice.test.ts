import { describe, expect, it } from "vitest";
import { createDemoProvider } from "../src/llm.ts";
import { COACH_PROMPT_VERSION } from "@ahu/content";

/** Emoción simulada, etiquetas de rasgo, historia personal, «trampa» y elogio genérico (anexo 17b §9): ninguna respuesta de muestra los lleva. */
const FORBIDDEN = /\bme (?:alegra|encanta|emociona|preocupa|preocup[eé]|decepciona)\b|orgullos[oa]|te extra(?:ñ|n)|me duele que|\bme siento\b|\beres (?:evitativ|de los que|flo[jx]|ansios)|tienes un patr[oó]n de|siempre haces|nunca terminas|te autosaboteas|tu infancia|tu ni[ñn]ez|de peque[ñn][oa]|tus padres|un trauma|trampa|indetenible|sigue as[ií]|excelente|\bcrack\b|sesi[oó]n [AB]\b|manos a la obra|alfa|base de datos|registro parcial|en revisi[oó]n/i;
const INPUTS = [
  "Hola, volví. La semana fue un desastre.", "Me da vergüenza, volví después de un mes", "Siento que eché todo por la borda", "Elijo 4 días y hago 2, por tercera semana",
  "Cuando llego cansado, como lo que haya", "Hoy hice la sentadilla con 12 kilos, hace un mes no podía con 6.", "Hoy solo pude 15 minutos", "Tengo ganas de una hamburguesa con papas",
  "Completé todas las sesiones de la semana", "En la oficina piden caldo de salchicha para todos", "Ya no puedo pagar el gimnasio", "Mi mamá siempre me decía que era gordo y por eso como así",
  "No", "Me comí un sánduche de chancho", "Comí parrillada y ya dañé la semana", "No tengo tiempo", "Ya no quiero seguir con esto", "Llevo 3 semanas y no bajo nada", "El sábado tengo matrimonio", "Hoy no llego, vengo cansada",
];

describe(`coach de muestra · voz v0.3 (${COACH_PROMPT_VERSION})`, () => {
  it("las 20 respuestas de muestra no llevan emoción simulada ni etiquetas, y nunca nombran «sesión A/B»", async () => {
    const p = createDemoProvider();
    for (const text of INPUTS) {
      const r = await p.complete({ system: "", messages: [{ role: "user", text }], maxTokens: 400 });
      const out = r.output as { visible_text: string };
      expect(out.visible_text, text).not.toMatch(FORBIDDEN);
    }
  });
  it("«hoy solo pude 15 minutos» recibe exactamente la frase calibrada del fundador", async () => {
    const r = await createDemoProvider().complete({ system: "", messages: [{ role: "user", text: "Hoy solo pude 15 minutos" }], maxTokens: 400 });
    expect((r.output as { visible_text: string }).visible_text).toBe("¡Dale! Son 15 minutos, y lo damos todo.");
  });
});
