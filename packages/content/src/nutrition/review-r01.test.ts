import { describe, expect, it } from "vitest";
import { pendingNutritionReview } from "./review";
import { CORE_HANDS_REVIEW, PLATE_HANDS_REVIEW } from "./hands";
import { PART_META_REVIEW } from "./part-meta";
import { DECISIONS } from "../knowledge/decisions";
import { MYTHS } from "../knowledge/myths";

describe("R-01 · revisión de nutrición efectuada (2026-12-06)", () => {
  it("no queda ninguna ficha, componente ni conjunto pendiente", () => { expect(pendingNutritionReview()).toEqual([]); });
  it("la mano del plato y las partes están aprobadas, sin nombre del revisor", () => {
    for (const r of [CORE_HANDS_REVIEW, PLATE_HANDS_REVIEW, PART_META_REVIEW]) expect(r).toMatchObject({ status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" });
  });
  it("las fichas de conocimiento (también las sensibles) están aprobadas", () => {
    for (const c of [...DECISIONS, ...MYTHS]) expect(c.review.status).toBe("approved");
  });
});
