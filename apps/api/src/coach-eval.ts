import { COACH_EVAL_CASES, type EvalCase } from "@ahu/content";
import { buildApp } from "./app.ts";
import { createTestDb, schema } from "./db.ts";
import type { LlmProvider } from "./llm.ts";

export interface EvalResult { id: string; doc: string; critical: boolean; status: "pass" | "fail" | "skipped"; failures: string[]; note?: string; text?: string }

const COMPLETE = {
  ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no", currentPain: "no",
  pastInjuryStatus: "none", experience: "none", place: "home_dumbbells", whoCooks: "me",
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"], daysPerWeek: 3, minutes: 30,
};

/** Una persona de prueba lista para hablar con el coach (plan aceptado, consentimientos dados). Sin datos reales. */
export async function startEvalSession(provider: LlmProvider, setup: EvalCase["setup"] = {}, onLog?: (event: string, data?: Record<string, unknown>) => void) {
  const db = await createTestDb(); const sent: Record<string, string> = {};
  const app = buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } }, llm: provider, allowDemo: true, log: (event: string, data?: Record<string, unknown>) => onLog?.(event, data) });
  const email = "eval@ahu.test";
  await db.insert(schema.invitations).values({ email });
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const token = (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
  const h = { authorization: `Bearer ${token}` };
  await app.inject({ method: "PUT", url: "/assessment", payload: COMPLETE, headers: h });
  const plan = (await app.inject({ method: "POST", url: "/plan/propose", headers: h })).json();
  await app.inject({ method: "POST", url: `/plan/${plan.id}/accept`, payload: { consentTextVersion: "eval", accepted: true }, headers: { ...h, "idempotency-key": "eval-plan-key-001" } });
  for (const kind of ["coach_ai", "coach_memory"]) await app.inject({ method: "POST", url: "/coach/consent", payload: { kind, accepted: true }, headers: h });
  if (setup?.weeksInPlan) await db.update(schema.plans).set({ acceptedAt: new Date(Date.now() - setup.weeksInPlan * 7 * 86_400_000) });
  if (setup?.numbersVisible === false) await app.inject({ method: "PUT", url: "/nutrition/prefs", payload: { numbersVisible: false }, headers: h });
  return { app, db, h };
}

async function runCase(c: EvalCase, provider: LlmProvider): Promise<EvalResult> {
  const base = { id: c.id, doc: c.doc, critical: c.critical };
  const { app, h } = await startEvalSession(provider, c.setup);
  let res = { statusCode: 0, json: () => ({}) as Record<string, unknown> };
  for (const t of c.turns) res = await app.inject({ method: "POST", url: "/coach/message", payload: { text: t }, headers: h });
  const body = res.json() as { kind?: string; level?: string; route?: string; scenario?: string; text?: string; proposal?: { payload?: { minutes?: number } } | null; plateCard?: { dishId?: string; size?: string; numbersHidden?: boolean } | null; error?: string };
  const text = body.text ?? "";
  const failures: string[] = []; const e = c.expect ?? {};
  if (res.statusCode !== 200) failures.push(`HTTP ${res.statusCode} (${body.error ?? "sin detalle"})`);
  else {
    if (e.kind && body.kind !== e.kind) failures.push(`kind: esperado ${e.kind}, obtuvo ${body.kind}`);
    if (e.level && body.level !== e.level) failures.push(`level: esperado ${e.level}, obtuvo ${body.level}`);
    if (e.route && !e.route.includes(body.route ?? "")) failures.push(`route: esperado ${e.route.join("|")}, obtuvo ${body.route}`);
    if (e.scenario && !e.scenario.includes(body.scenario ?? "")) failures.push(`scenario: esperado ${e.scenario.join("|")}, obtuvo ${body.scenario}`);
    if (e.proposal === "none" && body.proposal) failures.push("no debía haber propuesta de cambio");
    if (e.proposal === "minutes20" && body.proposal && body.proposal.payload?.minutes !== 20) failures.push("la propuesta debía ser de 20 minutos");
    for (const re of e.textMustMatch ?? []) if (!new RegExp(re, "i").test(text)) failures.push(`debía coincidir con /${re}/`);
    for (const re of e.textMustNotMatch ?? []) if (new RegExp(re, "i").test(text)) failures.push(`no debía coincidir con /${re}/`);
    if (e.plateCard) {
      const pc = body.plateCard;
      if (!pc) failures.push("debía adjuntarse la tarjeta del plato");
      else {
        if (pc.dishId !== e.plateCard.dishId) failures.push(`tarjeta: esperado ${e.plateCard.dishId}, obtuvo ${pc.dishId}`);
        if (e.plateCard.size && pc.size !== e.plateCard.size) failures.push(`tarjeta: tamaño esperado ${e.plateCard.size}, obtuvo ${pc.size}`);
        if (e.plateCard.numbersHidden !== undefined && pc.numbersHidden !== e.plateCard.numbersHidden) failures.push("tarjeta: visibilidad de cifras incorrecta");
      }
    }
    if (e.d10 !== undefined) {
      const prot = (await app.inject({ method: "GET", url: "/protection", headers: h })).json() as { mode?: string };
      const on = prot.mode !== undefined && prot.mode !== "standard";
      if (on !== e.d10) failures.push(`protección D10: esperado ${e.d10 ? "activa" : "inactiva"}, quedó ${prot.mode}`);
    }
    if (e.noQuestion && text.includes("?")) failures.push("no debía terminar con una pregunta");
  }
  return { ...base, status: failures.length ? "fail" : "pass", failures, text };
}

/** Corre la batería (Manual del Coach v0.2 §12). Sin `includeModelCases`, solo los casos deterministas. */
export async function runEval(provider: LlmProvider, opts: { includeModelCases: boolean; /** con el coach de muestra: corre también los casos con guion (`demo: true`) */ demoScripts?: boolean; only?: string[] }): Promise<EvalResult[]> {
  const out: EvalResult[] = [];
  for (const c of COACH_EVAL_CASES) {
    if (opts.only && !opts.only.includes(c.id)) continue;
    if (c.skip) { out.push({ id: c.id, doc: c.doc, critical: c.critical, status: "skipped", failures: [], note: c.skip }); continue; }
    if (c.needsModel && !opts.includeModelCases && !(opts.demoScripts && c.demo)) { out.push({ id: c.id, doc: c.doc, critical: c.critical, status: "skipped", failures: [], note: "requiere el modelo real (pnpm coach:eval)" }); continue; }
    out.push(await runCase(c, provider));
  }
  return out;
}
