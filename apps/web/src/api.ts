import { PREVIEW, previewFetch } from "@ahu-preview";
import type { HelpResource } from "@ahu/content";
import type { Assessment } from "@ahu/shared";
import type { PlateSelection } from "@ahu/engine";

const TOKEN_KEY = "ahu.token";
// El token de sesión debe persistir; si el almacenamiento no está disponible, la app sigue sin romperse.
export const tokenStore = {
  get(): string | null { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set(t: string) { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* sesión solo en memoria */ } mem = t; },
  clear() { try { localStorage.removeItem(TOKEN_KEY); } catch { /* noop */ } mem = null; },
  current(): string | null { return mem ?? this.get(); },
};
let mem: string | null = null;

export class ApiError extends Error {
  constructor(public status: number, public code: string, public body?: unknown) { super(code); }
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown; idempotencyKey?: string } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStore.current();
  if (token) headers.authorization = `Bearer ${token}`;
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  if (opts.idempotencyKey) headers["idempotency-key"] = opts.idempotencyKey;
  let res: Response;
  try {
    const init: RequestInit = { method: opts.method ?? "GET", headers };
    if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
    // Vista previa (Amplify): el servidor real corre dentro del navegador. En producción este puente no hace nada.
    res = PREVIEW && previewFetch ? await previewFetch(`/api${path}`, init) : await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError(0, "NETWORK");
  }
  if (res.status === 401 && !path.startsWith("/auth/")) { tokenStore.clear(); }
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, json?.error ?? "ERROR", json);
  return json as T;
}

/** Clave de idempotencia estable por intención: reintentar la misma acción no duplica. */
export const newKey = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);

// ---- tipos de respuesta (espejo del servidor) ----
export interface AssessmentRes { version: number; data: Partial<Assessment>; changed?: boolean }
export interface PlannedEx { id: string; name: string; stage: "A0" | "A1" | "I1"; upgradeTo?: string; dose: { sets: number; repMin: number; repMax: number }; restSeconds: [number, number]; reason: string; targetLoad?: { load: number; unit: string } }
export interface Selection {
  status: "proposed" | "held" | "not_covered";
  reason?: string;
  screening: { route: "E1" | "E2" | "E3" | "E4" | "E5"; codes: string[]; missing: string[] };
  sessions?: Record<"A" | "B", PlannedEx[]>;
  calendarPattern?: ("A" | "B")[];
  startStage?: "A0" | "A1" | "I1";
  minimalSessions?: Record<"A" | "B", PlannedEx[]>;
  cardioMinutes?: number;
  painArea?: string;
}
export interface Plan { id: string; acceptedAt?: string | null; trainingDays?: number[] | null; status: "proposed" | "held" | "not_covered" | "accepted" | "superseded"; route: string; selection: Selection }
export interface SetRow { exerciseId: string; setIndex: number; skipped?: boolean; symptom?: boolean }
export interface SessionRow {
  id: string; letter: "A" | "B"; status: "in_progress" | "partial" | "completed" | "not_done" | "external" | "unknown";
  snapshot: { exercises: PlannedEx[]; home?: boolean; swaps?: { from: string; to: string; reason: string }[]; removed?: { id: string; zone: string; kind: string }[] }; startedAt: string; closedAt: string | null; durationSeconds: number | null;
  sets?: SetRow[];
}
export interface ProgressionItem {
  exerciseId: string; stage: "A0" | "A1";
  load: { code: string; action: "hold" | "propose"; from?: number; to?: number; pct?: number };
  stageGate: { code: string; action: "hold" | "propose" };
  /** Hay una molestia reportada sin confirmación de la persona: la progresión sigue suspendida. */
  symptomHold: boolean;
}

// ---- coach ----
export type { HelpResource };
export interface CoachProposal { id: string; kind: "change_availability" | "save_agreement"; summary: string; payload: unknown }
export interface MemoryCandidate { kind: "preference" | "context"; text: string }
export interface MemoryItem { id: string; kind: "preference" | "context" | "agreement"; text: string; status: string }
export interface CoachState {
  available: boolean; provider: "bedrock" | "demo" | null; intro: string; disclaimer: string;
  consents: { coach_ai: boolean; coach_memory: boolean };
  consentTexts: Record<"coach_ai" | "coach_memory", { version: string; text: string; label: string }>;
  mode: "standard" | "clarify_safety" | "support_only"; resources: HelpResource[];
  messages: { id: string; role: "user" | "coach"; text: string }[]; memory: MemoryItem[]; proposals: CoachProposal[];
  date: string; starters: { id: string; label: string; color: string }[];
}
export type CoachReply =
  | { kind: "reply"; text: string; route: string; scenario: string | null; proposal: CoachProposal | null; memoryCandidates: MemoryCandidate[]; demo: boolean; plateCard: PlateCardT | null; quick?: readonly string[] | null; plateHint: PlateHint | null; action?: { label: string; to: string } | null; knowledgeCard?: { id: string; title: string; verdict: string | null; short: string; kind: string } | null }
  | { kind: "safety" | "paused"; text: string; level?: string; resources: HelpResource[]; disclaimer: string | null; mode: string; demo: boolean };

// ---- nutrición ----
export type Sel = PlateSelection;
export interface Nut { kcal: number; protein_g: number; carbs_g: number; fat_g: number }
export interface NutCatalog {
  servable: boolean; demo: boolean; catalogVersion: string; referenceLabel: string; allergenNote: string; numbersVisible: boolean;
  mode: "standard" | "protected"; effects: { suppressReductive: boolean };
  dishes: { id: string; name: string; variant: string | null; soupCompatible: boolean; includes: string; coreHands?: { hand: "palma" | "puño" | "pulgar"; label: string }[]; colors?: [string, string, string] | null; reviewPending?: boolean; ejecutivo?: { segundo: "pollo" | "carne" | "chuleta"; prep: "fried" | "stew" | "grilled" | "plancha" } | null; sizes: { size: "P" | "M" | "G" | "XG"; label: string; visual: string }[] }[];
  beverages: { id: string; label: string; unit: string; visual: string; hasSweetener: boolean }[];
  soups: { id: string; label: string; unit: string; visual: string }[];
  edu: { id: string; title: string; text: string; action: string; detail: string }[];
}
export interface PlateViewT {
  numbersHidden: boolean; demo: boolean; coverage: { complete: boolean; reasons: string[] }; dropped: { id: string; reason: string }[];
  selection: Sel; dishId: string; size: "P" | "M" | "G" | "XG"; catalogVersion: string;
  rows: { kind: string; id: string; label: string; qty: number; unit: string; est?: Nut; min?: Nut; max?: Nut }[];
  total?: { est: Nut; min: Nut; max: Nut }; display?: { est: Nut; min: Nut; max: Nut };
}
export interface PlateControl { id: string; kind: "component" | "extra"; label: string; unit: string; default: number; current: number; max: number; canRemove: boolean; canAdd: boolean; note?: string }
export interface HandLineT { hand: "palma" | "puño" | "pulgar"; n: string; title: string; from: string }
export interface ComputeRes { view: PlateViewT; controls: PlateControl[]; stevia: boolean; hands: HandLineT[]; parts?: { id: string; label: string; removed: boolean }[]; referenceLabel: string }
export interface SavedPlate { id: string; dishId: string; size: "P" | "M" | "G" | "XG"; createdAt: string; eaten: boolean; catalogVersion: string; demo: boolean; view: PlateViewT }
export interface PlateCardT extends PlateViewT { name: string; sizeLabel: string; sizeAssumed: boolean; scope: string; referenceLabel: string; canReveal: boolean }
export type PlateHint = { kind: "ambiguous"; options: { id: string; name: string }[] } | { kind: "variant_unsupported"; label: string; dishId: string; name: string } | { kind: "no_card" };

// ---- revisión semanal, medidas, oferta ----
import type { WeekSummary } from "@ahu/engine";
export type { WeekSummary };
export interface BodyMeasure { takenOn: string; weightKg: number | null; waistCm: number | null }
export interface BodyDelta { weightKg: number | null; waistCm: number | null }
export type ProgressRes = { available: false } | {
  available: true; numbersVisible: boolean; hasBaseline: boolean; checkinCount: number;
  baseline: BodyMeasure | null; latest: BodyMeasure | null; sinceStart: BodyDelta | null; sinceLast: BodyDelta | null;
  weekNumber: number | null; scenario: string | null; feedback: string | null;
  history: { id: string; kind: "baseline" | "checkin"; takenOn: string; weightKg: number | null; waistCm: number | null }[];
  consistency: { sessionsDone: number; sessionsPlanned: number | null; platesSaved: number };
};
export interface ReviewRes {
  id: string; weekStart: string; periodStart: string; periodEnd: string; short: boolean; summary: WeekSummary; feedback: string | null;
  progress: unknown; answers: { weekend: string; next: string }; completedAt: string;
}
export interface WeeklyWindow { state: "not_yet" | "open" | "pending_overdue" | "done"; weekStart: string | null; periodStart: string | null; periodEnd: string | null; short: boolean; observedDays: number }
export interface WeeklyCurrent {
  window: WeeklyWindow; anyDay?: boolean; protected: boolean; agreements: { id: string; text: string; status: string }[];
  measures: { available: boolean; numbersVisible: boolean; hasBaseline: boolean };
  summary: WeekSummary | null; review: ReviewRes | null; progress: ProgressRes | null;
}
export type OfferRes = { eligible: false } | { eligible: true; origin: "A" | "B"; price: { usd: number; hypothesis: boolean }; auto: boolean; outcome: "interest" | "dismissed" | null };

// ---- Gol SMART ----
export interface GoalMilestoneV { index: number; plannedDate: string; targetKg: number | null; bodyFatPct: number | null; isFinal: boolean; achievedOn: string | null }
export type GoalStatus = "starting" | "on_track" | "ahead" | "slower";
export interface GoalViewT {
  startKg: number | null; targetKg: number | null; smoothedKg: number | null; checkins: number; milestones: GoalMilestoneV[];
  next: { index: number; targetKg: number | null; plannedDate: string; progress: number; status: GoalStatus; bodyFatPct: number | null; isFinal: boolean } | null;
  projection: { earliest: string; latest: string; weeks: number; ratePct: number } | null;
  offerAdjust: boolean; fast: boolean; reached: boolean; nearNext: boolean;
}
export type GoalRes = { available: false } | { available: true; numbersVisible: boolean; needs: ("baseline" | "height" | "age")[]; goal: GoalViewT | null; bodyFatKnown?: boolean };
export type GoalPreview = { ok: false; reason: string } | {
  ok: true; clamped: { reason: "bf_floor" | "bmi_floor" | "horizon"; alsoHorizon: boolean; requestedKg: number | null } | null;
  targetKg: number | null; weeks: number; endDate: string; ratePct: number;
  milestones: { index: number; plannedDate: string; isFinal: boolean; targetKg: number | null; bodyFatPct: number | null }[];
};

/** Eventos de embudo (lista cerrada, sin texto libre). Nunca rompen la pantalla. */
export const trackEvent = (body: { name: "splash_viewed" | "plan_viewed" | "comeback_viewed" } | { name: "onboarding_step_completed"; step: "cuentame" | "historia" | "contexto" | "semana" | "antes" }): void => {
  api("/events", { method: "POST", body }).catch(() => undefined);
};

// ---- conocimiento («Aprender para elegir») ----
export interface KnowledgeOptionView { id: string; label: string; effort: 1 | 2 | 3; precision: 1 | 2 | 3; risks: string; forWhom: string; appEffect: string; builderSupport: "completo" | "parcial" | "ninguno" | null; eligible: boolean; unavailable: string | null }
export interface KnowledgeCardView {
  id: string; kind: "decision" | "myth" | "explainer"; topic: string; title: string; question: string; identifyOptions: string[];
  verdict: "mito" | "depende" | "cierto" | "evidencia_debil" | null; short: string;
  layers: { oneMinute: string; fiveMinutes: string; sources: { label: string; url: string }[] }; ecuadorExample: string; evidenceLevel: "alta" | "media" | "baja"; reviewPending: boolean;
  options?: KnowledgeOptionView[]; recommended?: { optionId: string; why: string } | null;
  state: { seenAt: string | null; initialAnswer: string | null; resolvedAt: string | null; decision: string | null; decidedAt: string | null; trialOption: string | null; trialUntil: string | null };
}
export interface KnowledgeRes { d10: boolean; cards: KnowledgeCardView[] }
