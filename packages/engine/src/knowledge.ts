import { KNOWLEDGE_CARDS, cardById } from "@ahu/content";
import type { KnowledgeCard, KnowledgeOption, ProfileRule } from "@ahu/shared";

/**
 * Motor de conocimiento (puro y determinista). Decide qué fichas se muestran, qué opciones son elegibles y qué recomendamos.
 * El modelo del coach solo explica lo que dicen las fichas; no decide nada de esto.
 */
export interface KnowledgeProfile {
  days: 2 | 3 | 4 | null;
  stage: "A0" | "A1" | "I1";
  /** Protección D10 activa o resuelta hace menos de 90 días: se ocultan fichas y opciones restrictivas. */
  d10: boolean;
  /** Cribado de salud sin señales (necesario para intervalos). */
  cleared: boolean;
  /** El conteo de calorías está aprobado Y la persona es elegible (bloque 5). */
  energyEligible: boolean;
  /** Métodos que probó antes («calorias», «keto», «ayuno», «batidos»…). */
  triedBefore: readonly string[];
}

export const normText = (t: string): string => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();

/** ¿La persona cumple la regla? Una regla vacía se cumple siempre. */
export function ruleOk(rule: ProfileRule | undefined, p: KnowledgeProfile): boolean {
  if (!rule) return true;
  if (rule.minDays !== undefined && (p.days === null || p.days < rule.minDays)) return false;
  if (rule.stages && !rule.stages.includes(p.stage)) return false;
  if (rule.cleared && !p.cleared) return false;
  if (rule.energyEligible && !p.energyEligible) return false;
  if (rule.triedBefore !== undefined && !p.triedBefore.includes(rule.triedBefore)) return false;
  return true;
}

/** Visible para esta persona: sensibles solo aprobadas; D10 oculta lo restrictivo (no negociable 16). */
export function cardVisible(c: KnowledgeCard, p: Pick<KnowledgeProfile, "d10">): boolean {
  if (c.sensitive && c.review.status !== "approved") return false;
  if (p.d10 && c.d10Hidden) return false;
  return true;
}

export interface OptionView { option: KnowledgeOption; eligible: boolean; /** Por qué no está disponible (texto para la persona) o null. */ unavailable: string | null }
/** Opciones con su elegibilidad. Bajo D10 desaparecen las restrictivas; el conteo no se ofrece mientras no esté aprobado y elegible. */
export function optionsFor(c: KnowledgeCard, p: KnowledgeProfile): OptionView[] {
  return (c.options ?? []).filter((o) => !(p.d10 && o.d10Hidden)).map((o) => {
    const eligible = ruleOk(o.eligibleIf, p);
    let unavailable: string | null = null;
    if (!eligible) {
      const r = o.eligibleIf!;
      unavailable = r.energyEligible ? "Próximamente, en revisión profesional."
        : r.minDays && (p.days === null || p.days < r.minDays) ? `Pide al menos ${r.minDays} días por semana; con ${p.days ?? "pocos"} el cuerpo completo rinde mejor porque repites cada movimiento más veces.`
        : r.stages && !r.stages.includes(p.stage) ? "Pide más base de entrenamiento; con tu nivel actual es mejor otra opción."
        : r.cleared && !p.cleared ? "Se ofrece cuando tu cribado de salud no marca señales."
        : "No disponible para tu perfil.";
    }
    return { option: o, eligible, unavailable };
  });
}

/** Recomendación determinista por perfil: la primera regla que se cumple y cuya opción es elegible; si no, la de respaldo. */
export function recommend(c: KnowledgeCard, p: KnowledgeProfile): { optionId: string; why: string } | null {
  if (!c.recommendation) return null;
  const el = new Map(optionsFor(c, p).map((v) => [v.option.id, v.eligible]));
  for (const r of c.recommendation.rules) if (ruleOk(r.when, p) && el.get(r.pick)) return { optionId: r.pick, why: r.why };
  return el.get(c.recommendation.fallback) ? { optionId: c.recommendation.fallback, why: c.recommendation.fallbackWhy } : null;
}

const BELIEF = /\b(?:dicen\s+que|escuche\s+que|me\s+dijeron\s+que|leí\s+que|lei\s+que|es\s+(?:malo|mala|cierto|verdad)\b|engorda|adelgaza|hace\s+(?:dano|mal)|es\s+bueno\s+(?:comer|tomar)|sirve\s+(?:para|de))/;
/** ¿La persona está planteando una creencia («dicen que…», «¿engorda…?»)? */
export const detectsBelief = (text: string): boolean => BELIEF.test(normText(text));

/**
 * Fichas relevantes para un mensaje (máx. 3): por palabras disparadoras. Primero los mitos; las decisiones solo si hay
 * una pregunta directa sobre ellas. Orden estable por id.
 */
export function matchCards(text: string, p: Pick<KnowledgeProfile, "d10">, max = 3): KnowledgeCard[] {
  const t = ` ${normText(text)} `;
  const hits = KNOWLEDGE_CARDS.filter((c) => cardVisible(c, p) && c.triggers.some((w) => t.includes(` ${normText(w)} `) || (w.length >= 5 && t.includes(` ${normText(w)}`)))); // «engorda» ↔ «engordan»
  const rank = (c: KnowledgeCard) => (c.kind === "myth" ? 0 : 1);
  return hits.sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id)).slice(0, max);
}
export { cardById };

// ---------------- «Un minuto con tu coach» (Hoy) ----------------
export interface MomentInput {
  today: string; // AAAA-MM-DD (Guayaquil)
  /** Semana de Base (0 = primera). */
  week: number;
  profile: KnowledgeProfile;
  /** Estado por ficha (belief_map). */
  state: Record<string, { initialAnswer?: string | null; seenAt?: string | null; resolvedDay?: string | null; decidedDay?: string | null; decision?: string | null; skippedDay?: string | null }>;
  /** Lo que registró ayer. */
  yesterday: { dishIds: readonly string[]; hadJuice: boolean; hadSymptom: boolean };
}
export type MomentReason = "belief" | "yesterday" | "curriculum" | "myth";
/** Currículo de decisiones: se abren dos por semana de Base, en este orden. */
export const CURRICULUM = ["dec_comida", "dec_reforzar", "dec_entrenar", "dec_cardio"] as const;
const DISH_MYTH: Record<string, string> = { seco_pollo: "myth_arroz", seco_chivo: "myth_arroz", guatita: "myth_arroz", menestra: "myth_arroz_menestra", churrasco: "myth_arroz", encocado: "myth_arroz", cazuela: "myth_arroz", arroz_con_pollo: "myth_arroz", pollo_asado: "myth_arroz", llapingachos: "myth_papa", fritada: "myth_papa", hornado: "myth_papa", bolon: "myth_pan", tigrillo: "myth_pan" };
const dishMyth = (id: string): string | undefined => DISH_MYTH[id] ?? (id.startsWith("ej_") ? "myth_arroz_menestra" : undefined);
const hash = (s: string): number => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };

/**
 * Un solo momento de aprendizaje al día, determinista. Prioridad: (1) una creencia del onboarding sin resolver, (2) algo ligado a lo que
 * registró ayer, (3) la siguiente decisión del currículo según la semana de Base, (4) un mito al azar estable. Siempre saltable; nunca más de uno al día.
 */
export function dailyMoment(i: MomentInput): { cardId: string; reason: MomentReason } | null {
  const st = (id: string) => i.state[id] ?? {};
  // Un momento por día: si ya se resolvió, se decidió o se saltó algo hoy, no hay otro.
  if (Object.values(i.state).some((s) => s.resolvedDay === i.today || s.decidedDay === i.today || s.skippedDay === i.today)) return null;
  const visible = (id: string) => { const c = cardById(id); return !!c && cardVisible(c, i.profile); };
  const open = (id: string) => visible(id) && !st(id).resolvedDay && !(cardById(id)?.kind === "decision" && st(id).decision);
  // 1) creencias del onboarding sin resolver (orden estable por id)
  const beliefs = KNOWLEDGE_CARDS.filter((c) => c.kind === "myth" && st(c.id).initialAnswer && !st(c.id).resolvedDay && visible(c.id)).map((c) => c.id).sort();
  if (beliefs[0]) return { cardId: beliefs[0], reason: "belief" };
  // 2) lo de ayer
  const y: string[] = [];
  if (i.yesterday.hadSymptom) y.push("myth_dolor");
  if (i.yesterday.hadJuice) y.push("myth_jugo");
  for (const d of i.yesterday.dishIds) { const m = dishMyth(d); if (m) y.push(m); }
  const yc = y.find((id) => open(id));
  if (yc) return { cardId: yc, reason: "yesterday" };
  // 3) currículo por semana de Base: dos decisiones por semana, en orden
  const due = CURRICULUM.slice(0, Math.min(CURRICULUM.length, 2 + i.week * 2));
  const next = due.find((id) => open(id));
  if (next) return { cardId: next, reason: "curriculum" };
  // 4) un mito al azar, estable en el día
  const pool = KNOWLEDGE_CARDS.filter((c) => c.kind === "myth" && open(c.id) && st(c.id).skippedDay !== i.today).map((c) => c.id).sort();
  if (!pool.length) return null;
  return { cardId: pool[hash(i.today) % pool.length]!, reason: "myth" };
}


// ---------------- Momentos en que el coach habla primero (Manual del Coach v0.2 §7) ----------------
export type SelectedMoment = { id: "regreso" | "lunes" | "complicacion" | "minuto"; cardId?: string; reason?: MomentReason };
/**
 * Un solo momento al día, determinista. Prioridad del manual: regreso, lunes, complicación y luego «Un minuto con tu coach».
 * Bajo protección D10 se suprimen los momentos ligados a comida, peso o conteo («Un minuto»): quedan regreso, lunes y complicación (versiones neutras).
 */
export function selectCoachMoment(i: { returned: boolean; mondayQuiet: boolean; lifeEventToday: boolean; learning: { cardId: string; reason: MomentReason } | null; d10: boolean }): SelectedMoment | null {
  if (i.returned) return { id: "regreso" };
  if (i.mondayQuiet) return { id: "lunes" };
  if (i.lifeEventToday) return { id: "complicacion" };
  if (i.learning && !i.d10) return { id: "minuto", cardId: i.learning.cardId, reason: i.learning.reason };
  return null;
}
