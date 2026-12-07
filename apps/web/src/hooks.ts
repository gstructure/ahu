import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DEFAULT_FLAGS, type Assessment } from "@ahu/shared";
import type { ExerciseSheet } from "@ahu/content";
import { api, newKey, tokenStore, type AssessmentRes, type CoachState, type HelpResource, type Plan, type ProgressionItem, type SessionRow, type SetRow } from "./api";

export const useMeta = () => useQuery({ queryKey: ["meta"], queryFn: () => api<{ demoContent: boolean; coachRelay?: boolean; flags?: Partial<import("@ahu/shared").Flags> }>("/meta"), staleTime: Infinity });
/** Banderas de funciones del servidor (por defecto, todas encendidas mientras llega la respuesta). */
export const useFlags = (): import("@ahu/shared").Flags => ({ ...DEFAULT_FLAGS, ...(useMeta().data?.flags ?? {}) });
export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => api<{ id: string; email: string }>("/me"), retry: false, enabled: !!tokenStore.current() });
export const useAssessment = () => useQuery({ queryKey: ["assessment"], queryFn: () => api<AssessmentRes>("/assessment"), enabled: !!tokenStore.current() });
export const usePlan = () => useQuery({ queryKey: ["plan"], queryFn: () => api<Plan | null>("/plan") });
export const useCurrentSession = () => useQuery({ queryKey: ["session-current"], queryFn: () => api<(SessionRow & { sets: SetRow[] }) | null>("/sessions/current") });
/** Crear la sesión: solo al tocar «Empezar»/«Retomar». Es idempotente en el servidor (si ya hay una abierta, devuelve esa). */
export function useStartSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (o: { minimal?: boolean; home?: boolean } = {}) => api<SessionRow & { sets?: SetRow[] }>("/sessions", { method: "POST", body: { minimal: o.minimal === true, home: o.home === true } }),
    onSuccess: (s) => { qc.setQueryData(["session-current"], s); },
  });
}
/** Hechos de Hoy que decide el servidor: regreso (3 días o más sin registros) y sesión atrasada. */
export interface ExperimentState { options: { id: string; label: string }[]; current: { id: string; label: string | null; result: string | null } | null; next: { id: string; label: string | null } | null }
export const useExperiment = () => useQuery({ queryKey: ["experiment"], queryFn: () => api<ExperimentState>("/experiment"), staleTime: 0 });
export const useTodayFacts = () => useQuery({ queryKey: ["today-facts"], queryFn: () => api<{ comeback: boolean; overdue: boolean }>("/today/facts"), staleTime: 0 });
/** Fichas de ejercicio que el responsable aprobó (si no hay ninguna, la sesión se ve como siempre). */
export const useExerciseSheets = () => useQuery({ queryKey: ["exercise-sheets"], queryFn: () => api<ExerciseSheet[]>("/exercise-sheets"), staleTime: 5 * 60_000 });
export const useProgression = (enabled: boolean) => useQuery({ queryKey: ["progression"], queryFn: () => api<ProgressionItem[]>("/progression"), enabled });
export const useProtection = () => useQuery({ queryKey: ["protection"], queryFn: () => api<{ mode: "standard" | "clarify_safety" | "support_only"; canClarify: boolean; resources: HelpResource[]; disclaimer: string | null }>("/protection") });
export const useCoach = () => useQuery({ queryKey: ["coach"], queryFn: () => api<CoachState>("/coach/state") });
export const useHistory = () => useQuery({ queryKey: ["history"], queryFn: () => api<SessionRow[]>("/sessions") });

/** Guarda parcialmente la evaluación (borrador recuperable al volver). */
export function useSaveAssessment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Assessment>) => api<AssessmentRes>("/assessment", { method: "PUT", body: patch }),
    // Las respuestas de salud deciden qué se ofrece (medidas, meta, oferta): se refrescan al cambiarlas.
    onSuccess: (res) => { qc.setQueryData(["assessment"], res); for (const k of ["progress", "goal", "weekly", "offer"]) qc.invalidateQueries({ queryKey: [k] }); },
  });
}

export const useWeekly = () => useQuery({ queryKey: ["weekly"], queryFn: () => api<import("./api").WeeklyCurrent>("/weekly/current") });
export const useWeeklyHistory = () => useQuery({ queryKey: ["weekly-history"], queryFn: () => api<import("./api").ReviewRes[]>("/weekly/history") });
export const useProgress = () => useQuery({ queryKey: ["progress"], queryFn: () => api<import("./api").ProgressRes>("/progress") });
export const useOffer = () => useQuery({ queryKey: ["offer"], queryFn: () => api<import("./api").OfferRes>("/offer") });
/** Tras guardar medidas o cerrar una revisión se refrescan las vistas que dependen de ellas. */
export function useRefreshWeekly() {
  const qc = useQueryClient();
  return () => { for (const k of ["weekly", "weekly-history", "progress", "offer", "plan", "assessment", "goal"]) qc.invalidateQueries({ queryKey: [k] }); };
}

export const useGoal = () => useQuery({ queryKey: ["goal"], queryFn: () => api<import("./api").GoalRes>("/goal") });

export const useKnowledge = () => useQuery({ queryKey: ["knowledge"], queryFn: () => api<import("./api").KnowledgeRes>("/knowledge"), staleTime: 30_000 });

export const useMoment = () => useQuery({ queryKey: ["moment"], queryFn: () => api<{ moment: { reason: string; card: import("./api").KnowledgeCardView } | null }>("/knowledge/moment"), staleTime: Infinity });

export type CoachMoment = { id: "regreso" | "lunes" | "complicacion" | "minuto"; text: string };
export const useCoachMoment = () => useQuery({ queryKey: ["coach-moment"], queryFn: () => api<{ moment: CoachMoment | null }>("/coach-moment"), staleTime: Infinity });

export interface EnergyToday { active: boolean; target?: number; eatenKcal?: number; remaining?: number; partial?: boolean; over?: boolean; line?: string; mode?: "calorias" | "macros"; floor?: { kind: string; kcal: number } | null; reasonNote?: string | null; macros?: { target: { proteinG: number; proteinRange: [number, number]; fatG: number; carbsG: number }; eaten: { proteinG: number; carbsG: number; fatG: number } } }
export const useEnergyToday = () => useQuery({ queryKey: ["energy-today"], queryFn: () => api<EnergyToday>("/energy/today"), staleTime: 15_000 });

export type DayEntry = { id: string; kind: "plate" | "custom"; moment: "desayuno" | "almuerzo" | "merienda" | "piqueo"; momentLabel: string; at: string; name: string; eaten: boolean; complete: boolean; kcal?: number; proteinG?: number; carbsG?: number; fatG?: number; hands?: { palmas: number; punos: number; pulgares: number } };
type Hands = { palmas: number; punos: number; pulgares: number };
export type DayView = { day: string; suggestedMoment: DayEntry["moment"]; moments: DayEntry["moment"][]; entries: DayEntry[]; partial: boolean; line: string; over: boolean } & (
  | { mode: "numeros"; target: { kcal: number; proteinG: number; carbsG: number; fatG: number }; eaten: { kcal: number; proteinG: number; carbsG: number; fatG: number }; remaining: { kcal: number; proteinG: number } }
  | { mode: "mano"; goal: Hands; eaten: Hands; remaining: { palmas: number; punos: number }; needs: string[] });
export const useDay = () => useQuery({ queryKey: ["day"], queryFn: () => api<DayView>("/day"), staleTime: 10_000 });

export const useReturns = () => useQuery({ queryKey: ["returns"], queryFn: () => api<{ returns: number }>("/returns"), staleTime: 30_000 });
export const usePlates = () => useQuery({ queryKey: ["plates"], queryFn: () => api<import("./api").SavedPlate[]>("/plates") });
export const usePriceSurvey = () => useQuery({ queryKey: ["price-survey"], queryFn: () => api<{ available: boolean }>("/price-survey") });

export const useConsentText = () => useQuery({ queryKey: ["consent-text"], queryFn: () => api<{ version: string; text: string[] }>("/consent-text"), staleTime: Infinity });
export const useFirstWeek = () => useQuery({ queryKey: ["first-week"], queryFn: () => api<{ seen: boolean }>("/first-week") });

/**
 * Aceptar el plan de entrenamiento. El plan aceptado que devuelve el servidor se escribe en la caché ANTES de navegar,
 * así ninguna pantalla vuelve a mostrar la propuesta («Nada cambia hasta que la aceptes») después de aceptar.
 * La misma intención usa la misma clave: un doble toque o un reintento no duplica. Si el servidor dice STALE_PROPOSAL o la versión del aviso cambió,
 * el error se devuelve para que la pantalla lo explique; la clave se renueva solo cuando la intención cambia (nueva propuesta).
 */
export function useAcceptTrainingPlan() {
  const qc = useQueryClient();
  const key = useRef(newKey());
  const mutation = useMutation({
    mutationFn: (v: { plan: Plan; trainingDays: number[]; consentTextVersion: string }) =>
      api<Plan>(`/plan/${v.plan.id}/accept`, { method: "POST", idempotencyKey: key.current, body: { consentTextVersion: v.consentTextVersion, accepted: true, trainingDays: v.trainingDays } }),
    onSuccess: (accepted) => {
      qc.setQueryData(["plan"], accepted);
      for (const k of ["progression", "weekly", "coach", "goal", "offer", "first-week"]) qc.invalidateQueries({ queryKey: [k] });
    },
  });
  return { ...mutation, renewKey: () => { key.current = newKey(); } };
}

export interface BaseRes { total: number; earned: number; complete: boolean; celebrated: boolean; stones: { id: string; label: string; how: string; because: string; at: string | null }[] }
export const useBase = () => useQuery({ queryKey: ["base"], queryFn: () => api<BaseRes>("/base"), enabled: !!tokenStore.current() });

/** Saludo del coach: lo arma el servidor (variado, con memoria, con el mismo «qué sigue» de Hoy). Se pide una vez por apertura. */
export const useCoachGreeting = (desde: string | null, enabled: boolean) =>
  useQuery({ queryKey: ["coach-greeting", desde ?? ""], queryFn: () => api<{ text: string }>(`/coach/greeting${desde === "hoy" || desde === "sesion" ? `?desde=${desde}` : ""}`), enabled, staleTime: Infinity, gcTime: 0, retry: false });
