import { describe, expect, it } from "vitest";
import { GOAL, approxWhen, weeksToFirstMilestone, defaultLossTarget, evaluateGoal, lossLine, milestoneWaist, planGoal, smooth, trajectory, type BasePlan, type GoalProfile } from "./goal";
import { addDays } from "./weekly";

const man: GoalProfile = { sex: "male", heightCm: 175, ageYears: 35, bodyFatPct0: 23 };
const woman: GoalProfile = { sex: "female", heightCm: 165, ageYears: 35, bodyFatPct0: 32 };
const START = "2026-12-07";
const plan = (req: { startKg: number; targetBodyFatPct?: number; targetKg?: number }, p: GoalProfile = man): BasePlan => {
  const d = planGoal(req, p, START); if (!d.ok) throw new Error(d.reason); return d.plan;
};

describe("plan: ejemplo del producto (hombre 90 kg al 23 % → 13 %)", () => {
  const d = planGoal({ startKg: 90, targetBodyFatPct: 13 }, man, START);
  it("el peso objetivo conserva la masa magra: 69,3 / 0,87 ≈ 79,7 kg", () => {
    expect(d.ok && d.targetKg).toBeCloseTo(79.7, 1);
    expect(d.ok && d.clamped).toBeNull();
  });
  it("de 6 a 8 meses con adherencia y mantenimiento; 4 hitos que terminan EXACTO en la meta", () => {
    if (!d.ok) throw new Error();
    expect(d.plan.weeks).toBeGreaterThanOrEqual(26); expect(d.plan.weeks).toBeLessThanOrEqual(40);
    expect(d.plan.milestones).toHaveLength(4);
    expect(d.plan.milestones.at(-1)).toMatchObject({ isFinal: true, targetKg: d.targetKg, bodyFatPct: 13 });
    const kgs = d.plan.milestones.map((m) => m.targetKg);
    expect([...kgs].sort((a, b) => b - a)).toEqual(kgs); // estrictamente hacia abajo
    const dates = d.plan.milestones.map((m) => m.plannedDate); expect([...dates].sort()).toEqual(dates);
  });
  it("hay semanas de mantenimiento (cada 8) y el ritmo semanal nunca pasa de 0,7 %", () => {
    const t = trajectory(90, 79.7, man);
    expect(t[8]).toBe(t[7]); expect(t[16]).toBe(t[15]);
    for (let k = 1; k < t.length - 1; k++) expect((t[k - 1]! - t[k]!) / t[k - 1]!).toBeLessThanOrEqual(GOAL.rateMax + 1e-9);
  });
  it("sin % de grasa, el hito no inventa uno", () => {
    const p = plan({ startKg: 90, targetKg: 80 }, { ...man, bodyFatPct0: null });
    expect(p.milestones.every((m) => m.bodyFatPct === null)).toBe(true);
  });
  it("el ritmo baja a 0,5 % al acercarse a <15 % (hombre) y a <25 % (mujer)", () => {
    const lean = 90 * (1 - 0.23); // 69.3 kg magros; 15 % de grasa ≈ 81.5 kg
    const t = trajectory(90, 78, man);
    const early = (t[0]! - t[1]!) / t[0]!; const idx = t.findIndex((w) => 1 - lean / w < 0.15);
    const late = (t[idx]! - t[idx + 1]!) / t[idx]!;
    expect(early).toBeCloseTo(GOAL.rateMid * GOAL.adherence, 4); expect(late).toBeCloseTo(GOAL.rateLean * GOAL.adherence, 4);
  });
});

describe("guardas de seguridad", () => {
  it("menores de 18 o sin edad: no hay meta", () => {
    expect(planGoal({ startKg: 80, targetKg: 70 }, { ...man, ageYears: 17 }, START)).toEqual({ ok: false, reason: "under_age" });
    expect(planGoal({ startKg: 80, targetKg: 70 }, { ...man, ageYears: null }, START)).toEqual({ ok: false, reason: "missing_age" });
  });
  it("sin estatura no se puede aplicar el piso de IMC", () => {
    expect(planGoal({ startKg: 80, targetKg: 70 }, { ...man, heightCm: null }, START)).toEqual({ ok: false, reason: "need_height" });
  });
  it("una meta que no baja de peso no es una meta de pérdida", () => {
    expect(planGoal({ startKg: 80, targetKg: 85 }, man, START)).toEqual({ ok: false, reason: "not_a_loss_goal" });
  });
  it("mujer al 32 % pidiendo 11 %: se recorta al piso del 20 % con el motivo", () => {
    const d = planGoal({ startKg: 75, targetBodyFatPct: 11 }, woman, START);
    if (!d.ok) throw new Error();
    expect(d.clamped).toMatchObject({ reason: "bf_floor" });
    expect(d.plan.milestones.at(-1)!.bodyFatPct).toBeGreaterThanOrEqual(20);
  });
  it("el 11 % del ejemplo original queda bajo el piso aprobado (12 % en hombres) y se recorta con el motivo", () => {
    const d = planGoal({ startKg: 90, targetBodyFatPct: 11 }, man, START);
    expect(d.ok && d.clamped).toMatchObject({ reason: "bf_floor" }); expect(d.ok && d.plan.milestones.at(-1)!.bodyFatPct).toBe(12);
  });
  it("hombre pidiendo bajo el 12 %: piso del 12 %", () => {
    const d = planGoal({ startKg: 90, targetBodyFatPct: 8 }, man, START);
    expect(d.ok && d.clamped?.reason).toBe("bf_floor");
  });
  it("piso de IMC 20: peso objetivo irreal se recorta", () => {
    const d = planGoal({ startKg: 85, targetKg: 55 }, { ...man, bodyFatPct0: null }, START);
    if (!d.ok) throw new Error();
    expect(d.targetKg).toBeGreaterThanOrEqual(20 * 1.75 ** 2);
    expect(d.clamped?.reason).toBe("bmi_floor");
  });
  it("quien ya está en IMC bajo no recibe meta de pérdida", () => {
    expect(planGoal({ startKg: 60, targetKg: 55 }, man, START)).toEqual({ ok: false, reason: "already_low" });
  });
  it("horizonte: nunca más de 12 meses; se ofrece un tramo", () => {
    const d = planGoal({ startKg: 140, targetKg: 80 }, { ...man, bodyFatPct0: null, heightCm: 180 }, START);
    if (!d.ok) throw new Error();
    expect(d.plan.weeks).toBeLessThanOrEqual(GOAL.maxWeeks); expect(d.clamped?.reason).toBe("horizon");
  });
});

describe("GPS: recálculo con los check-ins", () => {
  const p = plan({ startKg: 90, targetBodyFatPct: 13 });
  const ci = (week: number, kg: number) => ({ takenOn: addDays(START, week * 7), weightKg: kg });
  const eva = (cs: ReturnType<typeof ci>[], extra: Partial<Parameters<typeof evaluateGoal>[0]> = {}) =>
    evaluateGoal({ plan: p, revisions: [], checkins: cs, today: cs.at(-1)?.takenOn ?? START, ...extra });
  const onPlan = (n: number) => Array.from({ length: n }, (_, k) => ci(k + 1, trajectory(90, p.targetKg, man)[k + 1]!));

  it("sin check-ins: «starting», fecha según el plan y rango con incertidumbre", () => {
    const v = eva([]);
    expect(v.next).toMatchObject({ index: 1, status: "starting", progress: 0 }); expect(v.projection!.earliest < v.projection!.latest).toBe(true);
    expect(v.reached).toBe(false); expect(v.offerAdjust).toBe(false);
  });
  it("sobre el plan: en camino y la fecha no se mueve más de unas semanas", () => {
    const v = eva(onPlan(6));
    expect(v.next!.status).toBe("on_track");
    const end = addDays(START, p.weeks * 7);
    expect(Math.abs((Date.parse(v.projection!.earliest) - Date.parse(end)) / 86_400_000)).toBeLessThan(35);
  });
  it("un pesaje alto un día (agua) NO cambia el estado ni logra/pierde un hito: la media suavizada absorbe el ruido", () => {
    const base = onPlan(5); const noisy = [...base]; noisy[4] = { ...noisy[4]!, weightKg: noisy[4]!.weightKg + 1.2 };
    expect(eva(noisy).next!.status).toBe("on_track");
  });
  it("semanas lentas: sube la fecha proyectada (rango más tarde) y nunca hay estado negativo ni fecha en el pasado", () => {
    const slow = Array.from({ length: 6 }, (_, k) => ci(k + 1, 90 - 0.1 * (k + 1)));
    const v = eva(slow);
    expect(v.next!.status).toBe("slower");
    expect(v.projection!.latest > addDays(START, p.weeks * 7)).toBe(true);
    expect(v.projection!.earliest >= slow.at(-1)!.takenOn).toBe(true);
    expect(JSON.stringify(v)).not.toMatch(/fail|fracaso|retras|delay/i);
  });
  it("tras 3 check-ins lentos seguidos se ofrece ajustar (no se aplica solo); antes de 3, no", () => {
    const slow = (n: number) => Array.from({ length: n }, (_, k) => ci(k + 4, 90 - 0.05 * k));
    expect(eva(slow(2)).offerAdjust).toBe(false);
    expect(eva([ci(1, 89.8), ci(2, 89.6), ci(3, 89.5), ci(4, 89.45), ci(5, 89.4), ci(6, 89.4)]).offerAdjust).toBe(true);
  });
  it("adelantado: baja más rápido que el plan", () => {
    const fast = Array.from({ length: 4 }, (_, k) => ci(k + 1, 90 - 1.2 * (k + 1) * 0.6));
    expect(eva(fast).next!.status).toBe("ahead");
  });
  it("la fecha nunca se adelanta más allá del ritmo máximo, aunque la bajada sea rapidísima", () => {
    const crash = Array.from({ length: 4 }, (_, k) => ci(k + 1, 90 - 2 * (k + 1)));
    const v = eva(crash);
    expect(v.fast).toBe(true);
    const cur = v.smoothedKg!; const weeksAtMax = Math.ceil(Math.log(cur / p.targetKg) / -Math.log(1 - GOAL.rateMax));
    expect(v.projection!.earliest >= addDays(crash.at(-1)!.takenOn, weeksAtMax * 7)).toBe(true);
  });
  it("hito logrado: cuando la media suavizada llega, o con dos check-ins seguidos en el valor; no se pierde si luego sube", () => {
    const m1 = p.milestones[0]!.targetKg;
    const up = [ci(1, m1 - 0.2), ci(2, m1 - 0.1), ci(3, m1 + 2), ci(4, m1 + 2)];
    const v = evaluateGoal({ plan: p, revisions: [], checkins: up, today: up.at(-1)!.takenOn });
    expect(v.milestones[0]!.achievedOn).toBe(up[1]!.takenOn); // dos seguidos
    expect(v.next!.index).toBe(2);
  });
  it("meta final lograda: reached y sin proyección", () => {
    const end = [ci(30, p.targetKg - 0.1), ci(31, p.targetKg - 0.2)];
    const v = evaluateGoal({ plan: p, revisions: [], checkins: end, today: end.at(-1)!.takenOn });
    expect(v.reached).toBe(true); expect(v.next).toBeNull(); expect(v.projection).toBeNull();
  });
  it("revisión «mantenimiento»: desplaza una semana los hitos pendientes y no cuenta como ajuste hasta pasado el enfriamiento", () => {
    const cs = [ci(1, 89.9), ci(2, 89.8), ci(3, 89.7)];
    const rev = [{ kind: "maintenance" as const, fromDate: cs[2]!.takenOn }];
    const v = evaluateGoal({ plan: p, revisions: rev, checkins: cs, today: cs[2]!.takenOn });
    expect(v.milestones[0]!.plannedDate).toBe(addDays(p.milestones[0]!.plannedDate, 7));
    expect(v.offerAdjust).toBe(false);
  });
  it("revisión «re-planificar»: regenera los hitos pendientes desde el peso suavizado y conserva los logrados", () => {
    const rev = [{ kind: "replan" as const, fromDate: addDays(START, 21), fromKg: 89.5, achievedCount: 0 }];
    const v = evaluateGoal({ plan: p, revisions: rev, checkins: [ci(1, 89.9)], today: addDays(START, 8) });
    expect(v.milestones.at(-1)).toMatchObject({ isFinal: true, targetKg: p.targetKg });
    expect(v.milestones[0]!.plannedDate > addDays(START, 21)).toBe(true);
  });
  it("la salida no contiene valores de otras personas ni campos de energía", () => {
    expect(JSON.stringify(eva(onPlan(3)))).not.toMatch(/kcal|calor/i);
  });
});

describe("suavizado y cintura de apoyo", () => {
  it("EMA: una pesada aislada pesa el 30 %", () => {
    expect(smooth(90, [92])[0]).toBeCloseTo(90.6, 5);
  });
  it("la cintura del hito se calibra con los datos de la persona (≥ 3 check-ins); antes, null", () => {
    const b = { weightKg: 90, waistCm: 95 };
    const cs = [{ weightKg: 89, waistCm: 94 }, { weightKg: 88, waistCm: 93 }, { weightKg: 87, waistCm: 92 }];
    expect(milestoneWaist(b, cs.slice(0, 2), 80)).toBeNull();
    expect(milestoneWaist(b, cs, 80)).toBeCloseTo(95 - (3 / 3) * 10, 1);
  });
  it("sin avance de peso suficiente no se inventa una proporción", () => {
    expect(milestoneWaist({ weightKg: 90, waistCm: 95 }, [{ weightKg: 89.8, waistCm: 94 }, { weightKg: 89.7, waistCm: 94 }, { weightKg: 89.6, waistCm: 94 }], 80)).toBeNull();
  });
});

describe("v7 · meta elegida desde el primer día", () => {
  it("«Bajar grasa» parte de un 10 % menos y el plan respeta los pisos", () => {
    expect(defaultLossTarget(91)).toBe(81.9);
    const d = planGoal({ startKg: 91, targetKg: defaultLossTarget(91) }, man, "2026-12-05");
    expect(d.ok).toBe(true);
  });
  it("la frase dice el ritmo en kg por semana (0,5–0,7 %) y el primer hito, y sin cifras solo la fecha", () => {
    const d = planGoal({ startKg: 91, targetKg: 81.9 }, man, "2026-12-05"); if (!d.ok) throw new Error("plan");
    const line = lossLine(d.plan, true);
    expect(line).toMatch(/^Un ritmo sano para ti: entre 0,5 y 0,6 kg por semana\. Primer hito: \d+,\d kg, a este ritmo, en unas \d+ semanas\.$/);
    expect(lossLine(d.plan, false)).toMatch(/^Un ritmo sano para ti\. Tu primer hito llega, a este ritmo, en unas \d+ semanas\.$/);
    expect(lossLine(d.plan, false)).not.toMatch(/kg/);
  });
  it("v8.1: el primer hito se dice en semanas y se recalcula con cada peso nuevo", () => {
    const d = planGoal({ startKg: 91, targetKg: 81.9 }, man, "2026-12-05"); if (!d.ok) throw new Error("plan");
    const first = d.plan.milestones[0]!;
    const w0 = weeksToFirstMilestone(91, first.targetKg), w1 = weeksToFirstMilestone(first.targetKg + 1, first.targetKg);
    expect(w0).toBeGreaterThan(w1);
    expect(lossLine(d.plan, false, 91)).toContain(`en unas ${w0} semanas`);
    expect(lossLine(d.plan, false, first.targetKg + 1)).toMatch(/en (una semana|unas \d+ semanas)\./);
    expect(lossLine(d.plan, true, first.targetKg)).toContain("a este ritmo, en una semana");
  });
  it("«hacia principios / mediados / fines de mes»", () => {
    expect(approxWhen("2027-01-05")).toBe("hacia principios de enero");
    expect(approxWhen("2027-01-15")).toBe("hacia mediados de enero");
    expect(approxWhen("2027-01-28")).toBe("hacia fines de enero");
  });
});
