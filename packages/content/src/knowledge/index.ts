import type { KnowledgeCard } from "@ahu/shared";
import { DECISIONS } from "./decisions";
import { MYTHS } from "./myths";

export { DECISIONS, MYTHS };
/** Todas las fichas del Alfa. Estado de revisión: docs/REVISION_CONOCIMIENTO.md. */
export const KNOWLEDGE_CARDS: readonly KnowledgeCard[] = [...DECISIONS, ...MYTHS];
export const cardById = (id: string): KnowledgeCard | undefined => KNOWLEDGE_CARDS.find((c) => c.id === id);
export const knowledgePending = (): string[] => KNOWLEDGE_CARDS.filter((c) => c.review.status !== "approved").map((c) => c.id);
