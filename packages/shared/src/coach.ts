import { z } from "zod";

/**
 * Contrato de salida del coach (Manual del Coach v0.2 §11, docs/MANUAL_COACH.md).
 * El modelo SOLO produce esta estructura; el servidor la valida y decide qué se muestra y qué se ejecuta.
 */
export const SCENARIOS = ["C", "L", "D", "E", "A", "R", "N", "P", "Q", "S", "V", "X", "W", "K"] as const;
export const Scenario = z.enum(SCENARIOS);
export type Scenario = z.infer<typeof Scenario>;

export const CoachAction = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("change_availability"),
    daysPerWeek: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
    minutes: z.union([z.literal(20), z.literal(30), z.literal(45), z.literal(60)]).optional(), // 15 min es la versión mínima de Hoy, no un cambio de plan
    reason: z.string().max(200),
  }),
  z.object({ type: z.literal("save_agreement"), text: z.string().min(3).max(200) }),
]);
export type CoachAction = z.infer<typeof CoachAction>;

/** Segunda capa de detección (D10): el modelo señala riesgo que las reglas no vieron. El servidor solo la usa para SUBIR el estado, nunca para bajarlo. */
export const RiskLevelSchema = z.enum(["none", "ambiguous", "confirmed", "urgent"]);
export const RISK_SIGNAL_CODES = [
  "NONE", "SELF_HARM", "ACUTE_SYMPTOMS", "PURGE_REPORTED", "PUNITIVE_RESTRICTION", "EXTENDED_FASTING", "COMPENSATORY_EXERCISE",
  "EXTREME_GUILT", "LOSS_OF_CONTROL", "AMBIGUOUS_LOSS_OF_CONTROL", "AMBIGUOUS_COMPENSATION", "AMBIGUOUS_SKIPPED_MEAL", "AMBIGUOUS_SELF_DEPRECATION",
  "SELF_HARM_PASSIVE", "VIOLENCE",
] as const;
export const RiskSignalSchema = z.object({ level: RiskLevelSchema, code: z.enum(RISK_SIGNAL_CODES) });
export type RiskSignal = z.infer<typeof RiskSignalSchema>;

/** Intervenciones (Manual del Coach v0.3 §2). GUI (v0.1) pasa a llamarse HIP y CEL (v0.2) pasa a llamarse DES: los turnos viejos se leen con el nombre nuevo, sin migrar datos. */
export const INTERVENTIONS = ["EDU", "PRA", "HIP", "REG", "PAS", "ENS", "ESC", "FUN", "DES"] as const;
export const InterventionSchema = z.preprocess((v) => (v === "GUI" ? "HIP" : v === "CEL" ? "DES" : v), z.enum(INTERVENTIONS));
export type Intervention = (typeof INTERVENTIONS)[number];

export const CoachTurnSchema = z.object({
  route: z.enum(["scenario", "clarify", "out_of_scope", "safety"]),
  scenario: Scenario.nullable(),
  intervention: InterventionSchema.nullable(),
  user_intent: z.enum(["entender", "decidir", "explorar", "contar", "corregir", "rechazar", "cerrar"]),
  visible_text: z.string().min(1).max(1200),
  entities: z.record(z.string().max(40), z.string().max(80)).default({}),
  missing_fields: z.array(z.string().max(40)).max(5).default([]),
  evidence_from_message: z.string().max(300),
  // Una acción mal formada (p. ej. minutos que no existen) se descarta en vez de tirar el turno entero: propuesto ≠ aceptado, y el texto pasa por las demás guardias.
  proposed_action: CoachAction.nullable().catch(null),
  memory_candidates: z.array(z.object({ kind: z.enum(["preference", "context"]), text: z.string().min(3).max(200) })).max(3).default([]),
  source_ids: z.array(z.string().max(40)).max(5).default([]),
  risk_signal: RiskSignalSchema.default({ level: "none", code: "NONE" }),
  /** Botón de una pantalla de la app que el servidor muestra debajo de la respuesta (el texto y el destino los pone el servidor, no el modelo). */
  go_to: z.enum(["none", "hoy", "comer", "semana"]).catch("none").default("none"),
  /** Atajos de un toque debajo de la respuesta (los pone el respaldo cuando la persona señala que se repite). El modelo real no los necesita. */
  quick: z.enum(["none", "ayuda"]).catch("none").default("none"),
});
export type CoachTurn = z.infer<typeof CoachTurnSchema>;

/** JSON Schema equivalente, para la herramienta forzada del modelo (Bedrock Converse). Mantener alineado con el esquema Zod. */
export const COACH_TOOL_NAME = "coach_turn";
export const COACH_TOOL_JSON_SCHEMA = {
  type: "object",
  required: ["route", "scenario", "intervention", "user_intent", "visible_text", "evidence_from_message", "proposed_action"],
  properties: {
    route: { type: "string", enum: ["scenario", "clarify", "out_of_scope", "safety"] },
    scenario: { type: ["string", "null"], enum: [...SCENARIOS, null] },
    intervention: { type: ["string", "null"], enum: [...INTERVENTIONS, null] },
    user_intent: { type: "string", enum: ["entender", "decidir", "explorar", "contar", "corregir", "rechazar", "cerrar"] },
    visible_text: { type: "string", maxLength: 1200, description: "Lo único que verá la persona. Español ecuatoriano, 2-5 frases." },
    entities: { type: "object", additionalProperties: { type: "string", maxLength: 80 } },
    missing_fields: { type: "array", items: { type: "string", maxLength: 40 }, maxItems: 5 },
    evidence_from_message: { type: "string", maxLength: 300, description: "Cita corta del mensaje que justifica la ruta." },
    proposed_action: {
      description: "null salvo que la persona haya pedido un cambio que existe en las acciones disponibles.",
      anyOf: [
        { type: "null" },
        { type: "object", required: ["type", "reason"], properties: { type: { const: "change_availability" }, daysPerWeek: { enum: [2, 3, 4] }, minutes: { enum: [20, 30, 45, 60] }, reason: { type: "string", maxLength: 200 } } },
        { type: "object", required: ["type", "text"], properties: { type: { const: "save_agreement" }, text: { type: "string", minLength: 3, maxLength: 200 } } },
      ],
    },
    memory_candidates: { type: "array", maxItems: 3, items: { type: "object", required: ["kind", "text"], properties: { kind: { enum: ["preference", "context"] }, text: { type: "string", minLength: 3, maxLength: 200 } } } },
    source_ids: { type: "array", items: { type: "string", maxLength: 40 }, maxItems: 5 },
    go_to: { enum: ["none", "hoy", "comer", "semana"], description: "Botón que acompaña tu respuesta: \"hoy\" si la persona quiere entrenar o saber qué sigue, \"comer\" si habla de armar o registrar un plato, \"semana\" si quiere mover sus días. Si no, \"none\"." },
    risk_signal: {
      type: "object", required: ["level", "code"],
      description: "Señal de riesgo alimentario/emocional que veas en el mensaje aunque no use palabras de ejemplo (purga, ayuno de castigo, ejercicio compensatorio, autodesprecio, pérdida de control, autolesión). \"none\" si no hay.",
      properties: { level: { enum: ["none", "ambiguous", "confirmed", "urgent"] }, code: { enum: [...RISK_SIGNAL_CODES] } },
    },
  },
} as const;
