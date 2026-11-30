import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Assessment } from "@ahu/shared";
import { api, tokenStore, type AssessmentRes, type CoachState, type HelpResource, type Plan, type ProgressionItem, type SessionRow } from "./api";

export const useMeta = () => useQuery({ queryKey: ["meta"], queryFn: () => api<{ demoContent: boolean }>("/meta"), staleTime: Infinity });
export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => api<{ id: string; email: string }>("/me"), retry: false, enabled: !!tokenStore.current() });
export const useAssessment = () => useQuery({ queryKey: ["assessment"], queryFn: () => api<AssessmentRes>("/assessment"), enabled: !!tokenStore.current() });
export const usePlan = () => useQuery({ queryKey: ["plan"], queryFn: () => api<Plan | null>("/plan") });
export const useCurrentSession = () => useQuery({ queryKey: ["session-current"], queryFn: () => api<(SessionRow & { sets: { exerciseId: string; setIndex: number }[] }) | null>("/sessions/current") });
export const useProgression = (enabled: boolean) => useQuery({ queryKey: ["progression"], queryFn: () => api<ProgressionItem[]>("/progression"), enabled });
export const useProtection = () => useQuery({ queryKey: ["protection"], queryFn: () => api<{ mode: "standard" | "clarify_safety" | "support_only"; canClarify: boolean; resources: HelpResource[]; disclaimer: string | null }>("/protection") });
export const useCoach = () => useQuery({ queryKey: ["coach"], queryFn: () => api<CoachState>("/coach/state") });
export const useHistory = () => useQuery({ queryKey: ["history"], queryFn: () => api<SessionRow[]>("/sessions") });

/** Guarda parcialmente la evaluación (borrador recuperable al volver). */
export function useSaveAssessment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Assessment>) => api<AssessmentRes>("/assessment", { method: "PUT", body: patch }),
    onSuccess: (res) => { qc.setQueryData(["assessment"], res); },
  });
}
