/**
 * Sistema de conocimiento («Aprender para elegir»). Una ficha enseña lo justo para decidir; el coach explica SOLO lo que dice la ficha.
 * Método I-R-O: Identificar (pregunta de un toque) → Reencuadrar (respuesta corta, veredicto, comparación, profundizar) → Optimizar (recomendación y «Elijo esta»).
 */
export type KnowledgeKind = "decision" | "myth" | "explainer";
export type KnowledgeTopic = "comida" | "entrenamiento" | "cardio" | "suplementos" | "intestino" | "sueno" | "mente";
export type Verdict = "mito" | "depende" | "cierto" | "evidencia_debil";
export type EvidenceLevel = "alta" | "media" | "baja";

/** Reglas serializables de elegibilidad y de recomendación (las evalúa el motor; el modelo no decide). */
export interface ProfileRule {
  minDays?: 2 | 3 | 4;
  /** Etapas permitidas (A0 = aprendiendo, A1, I1 = intermedio). */
  stages?: ("A0" | "A1" | "I1")[];
  /** Cribado de salud sin señales (necesario para intervalos). */
  cleared?: true;
  /** La opción exige que el conteo de calorías esté aprobado por revisión profesional y la persona sea elegible. */
  energyEligible?: true;
  /** Antecedente del onboarding: método ya probado («calorias», «keto»…). */
  triedBefore?: string;
}
export interface KnowledgeOption {
  id: string; label: string;
  effort: 1 | 2 | 3; precision: 1 | 2 | 3;
  risks: string; forWhom: string;
  /** Qué cambia en la app al elegirla (verdadero: lo hace el motor). */
  appEffect: string;
  eligibleIf?: ProfileRule;
  /** Cómo acompaña hoy el Constructor de Plato a esta opción. */
  builderSupport?: "completo" | "parcial" | "ninguno";
  /** Se oculta bajo protección D10. */
  d10Hidden?: boolean;
}
export interface Recommendation { rules: { when: ProfileRule; pick: string; why: string }[]; fallback: string; fallbackWhy: string }
export interface KnowledgeCard {
  id: string; version: number; kind: KnowledgeKind; topic: KnowledgeTopic;
  title: string;
  /** Cómo pregunta el coach para Identificar, y las respuestas de un toque. */
  question: string; identifyOptions: string[];
  verdict: Verdict | null;
  /** Máx. 2 líneas. */
  short: string;
  layers: { oneMinute: string; fiveMinutes: string; sources: { label: string; url: string }[] };
  ecuadorExample: string;
  options?: KnowledgeOption[];
  recommendation?: Recommendation;
  /** Palabras (sin tildes) con las que el coach reconoce que la persona habla de este tema. */
  triggers: string[];
  d10Hidden: boolean;
  evidenceLevel: EvidenceLevel;
  /** Suplementos, intestino, dietas restrictivas o metas: solo se muestran aprobadas. */
  sensitive: boolean;
  review: { status: "pending" | "approved"; reviewer: string | null; reviewedAt: string | null };
}
