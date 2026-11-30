import type { HelpResource } from "@ahu/content";
import type { Assessment } from "@ahu/shared";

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
    res = await fetch(`/api${path}`, init);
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
export interface PlannedEx { id: string; name: string; stage: "A0" | "A1"; dose: { sets: number; repMin: number; repMax: number }; restSeconds: [number, number]; reason: string; targetLoad?: { load: number; unit: string } }
export interface Selection {
  status: "proposed" | "held" | "not_covered";
  reason?: string;
  screening: { route: "E1" | "E2" | "E3" | "E4" | "E5"; codes: string[]; missing: string[] };
  sessions?: Record<"A" | "B", PlannedEx[]>;
  calendarPattern?: ("A" | "B")[];
}
export interface Plan { id: string; status: "proposed" | "held" | "not_covered" | "accepted" | "superseded"; route: string; selection: Selection }
export interface SessionRow {
  id: string; letter: "A" | "B"; status: "in_progress" | "partial" | "completed" | "not_done" | "external" | "unknown";
  snapshot: { exercises: PlannedEx[] }; startedAt: string; closedAt: string | null; durationSeconds: number | null;
  sets?: { exerciseId: string; setIndex: number }[];
}
export interface ProgressionItem {
  exerciseId: string; stage: "A0" | "A1";
  load: { code: string; action: "hold" | "propose"; from?: number; to?: number; pct?: number };
  stageGate: { code: string; action: "hold" | "propose" };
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
}
export type CoachReply =
  | { kind: "reply"; text: string; route: string; scenario: string | null; proposal: CoachProposal | null; memoryCandidates: MemoryCandidate[]; demo: boolean }
  | { kind: "safety" | "paused"; text: string; level?: string; resources: HelpResource[]; disclaimer: string | null; mode: string; demo: boolean };
