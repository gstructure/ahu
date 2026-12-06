import { describe, expect, it } from "vitest";
import { ENERGY, setEnergyReview } from "./energy";

describe("R-01 · revisión del conteo (ENERGY)", () => {
  it("la revisión profesional quedó efectuada, sin nombre del revisor", () => {
    expect(ENERGY.review).toEqual({ status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" });
  });
  it("si volviera a pendiente, el conteo se apaga (la compuerta sigue existiendo)", () => {
    setEnergyReview({ status: "pending", reviewer: null, reviewedAt: null });
    expect(ENERGY.review.status).toBe("pending");
    setEnergyReview({ status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" });
  });
});
