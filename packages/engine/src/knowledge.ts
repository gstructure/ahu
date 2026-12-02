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
