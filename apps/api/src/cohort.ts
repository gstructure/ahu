import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, gte, ne } from "drizzle-orm";
import { z } from "zod";
import { BEHAVIOR_KINDS } from "@ahu/shared";
import { DISCLAIMER, OFFER, resourcesFor } from "@ahu/content";
import { addDays, localDay, reviewWindow } from "@ahu/engine";
import { coachDailyCap } from "./coach.ts";
import { schema, type Db } from "./db.ts";
import { track } from "./telemetry.ts";

const { users, invitations, events, issueReports, weeklyReviews, workoutSessions, plateSelections, goals, authSessions, coachUsage } = schema;

export const REPORT_CATEGORIES = ["login", "not_loading", "text_unclear", "number_wrong", "uncomfortable", "other"] as const;
export const REPORT_SCREENS = ["today", "session", "food", "coach", "review", "profile", "other"] as const;
const REPORTS_PER_HOUR = 5;

/**
 * Conteos del Alfa (Doc 01 §6, Doc 05 §10): numerador y denominador SIEMPRE juntos, con su definición.
 * Miden uso y comprensión; no miden eficacia clínica ni PMF. Nunca incluyen texto ni valores corporales.
 */
export async function alfaMetrics(db: Db, now: Date) {
  const today = localDay(now);
  const [inv, us, ev, revs, sess, plates, gs, usage, reports] = [
    await db.select().from(invitations), await db.select().from(users), await db.select().from(events),
    await db.select().from(weeklyReviews), await db.select().from(workoutSessions), await db.select().from(plateSelections),
    await db.select().from(goals), await db.select().from(coachUsage), await db.select().from(issueReports),
  ];
  const usersWith = (name: string, pred: (p: Record<string, unknown>) => boolean = () => true) =>
    new Set(ev.filter((e) => e.name === name && pred(e.props as Record<string, unknown>)).map((e) => e.userId));
  const ratio = (numerator: number, denominator: number, definition: string) => ({ numerator, denominator, definition });
  const entered = new Set(us.map((u) => u.id));
  const accepted = usersWith("plan_accepted");
  const activated = usersWith("session_closed", (p) => p.status === "completed" || p.status === "partial");
  const savedPlate = usersWith("plate_saved");
  const reviewers = new Set(revs.map((r) => r.userId));

  // Revisión: de quienes ya tuvieron su primer domingo disponible.
  const hadSunday = us.filter((u) => reviewWindow({ today, signupDay: localDay(u.createdAt), completedWeekStarts: [] }).weekStart !== null);
  // Retorno la semana siguiente: cerraron su primera revisión y, cuando esa semana ya terminó, tuvieron alguna actividad en ella.
  const firstReview = new Map<string, string>();
  for (const r of [...revs].sort((a, b) => a.weekStart.localeCompare(b.weekStart))) if (!firstReview.has(r.userId)) firstReview.set(r.userId, r.weekStart);
  const activityDays = (uid: string): string[] => [
    ...sess.filter((s) => s.userId === uid).map((s) => localDay(s.closedAt ?? s.startedAt)),
    ...plates.filter((p) => p.userId === uid).map((p) => localDay(p.createdAt)),
    ...revs.filter((r) => r.userId === uid).map((r) => localDay(r.completedAt)),
  ];
  const closedNextWeek = [...firstReview].filter(([, w]) => today >= addDays(w, 14));
  const returned = closedNextWeek.filter(([uid, w]) => activityDays(uid).some((d) => d >= addDays(w, 7) && d <= addDays(w, 13)));

  const offers = (await db.select().from(schema.offerState));
  const surveys = await db.select().from(schema.priceSurvey);
  const behaviors = await db.select({ kind: schema.behaviorEvents.kind, userId: schema.behaviorEvents.userId, day: schema.behaviorEvents.day }).from(schema.behaviorEvents);

  // --- v6 · los tres números que se leen cada lunes (conteos; nunca datos personales) ---
  const trainedDays = (uid: string) => sess.filter((x) => x.userId === uid && (x.status === "completed" || x.status === "partial" || x.status === "external")).map((x) => localDay(x.startedAt));
  const ackDays = (uid: string) => ev.filter((e) => e.userId === uid && e.name === "return_ack" && e.dedupeKey?.startsWith("return_ack:")).map((e) => e.dedupeKey!.slice("return_ack:".length));
  const recordDaysOf = (uid: string) => [...new Set([...trainedDays(uid), ...ackDays(uid)])].sort();
  // Semana 2: aceptaron su plan hace 8 a 14 días y entrenaron al menos una vez entre el día 7 y el 13 desde que aceptaron.
  const acceptedOn = new Map<string, string>();
  for (const e of [...ev].filter((x) => x.name === "plan_accepted").sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())) if (!acceptedOn.has(e.userId)) acceptedOn.set(e.userId, localDay(e.createdAt));
  const week2Pool = [...acceptedOn].filter(([, d]) => d >= addDays(today, -14) && d <= addDays(today, -8));
  const week2Done = week2Pool.filter(([uid, d]) => trainedDays(uid).some((x) => x >= addDays(d, 7) && x <= addDays(d, 13)));
  // Regreso: tuvieron un hueco de 3 días o más sin registro (y ya pasó la semana siguiente) y volvieron entre el día 4 y el 10 después de su último registro.
  const gapPeople = [...entered].map((uid) => {
    const days = recordDaysOf(uid);
    const D = days.find((d) => today >= addDays(d, 10) && !days.some((x) => x > d && x <= addDays(d, 3)));
    return D ? { uid, back: days.some((x) => x >= addDays(D, 4) && x <= addDays(D, 10)) } : null;
  }).filter((x): x is { uid: string; back: boolean } => x !== null);
  const sawComeback = new Set(ev.filter((e) => e.name === "comeback_viewed").map((e) => e.userId));
  // Paso flexible: de los días en que no se hizo la sesión completa, en cuántos se hizo la versión corta o la de casa en vez de nada.
  const dayKey = (uid: string, d: string) => `${uid}|${d}`;
  const flexible = new Set(behaviors.filter((b) => b.kind === "short_or_home").map((b) => dayKey(b.userId, b.day)));
  const notFull = new Set([
    ...flexible,
    ...behaviors.filter((b) => b.kind === "rest" || b.kind === "partial_session").map((b) => dayKey(b.userId, b.day)),
    ...ev.filter((e) => e.name === "life_event").map((e) => dayKey(e.userId, localDay(e.createdAt))),
    ...ev.filter((e) => e.name === "session_closed" && ((e.props as { status?: string }).status === "partial" || (e.props as { status?: string }).status === "not_done")).map((e) => dayKey(e.userId, localDay(e.createdAt))),
  ]);
  const reasons = (name: string) => ev.filter((e) => e.name === name).length;
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const usage7 = usage.filter((u) => u.createdAt >= weekAgo);
  return {
    label: "Conteos de uso y comprensión del Alfa; no miden eficacia clínica ni son prueba de ajuste producto-mercado (PMF).",
    generatedOn: today,
    invited: inv.length,
    entered: ratio(inv.filter((i) => us.some((u) => u.email === i.email)).length, inv.length, "personas invitadas que ya entraron / personas invitadas"),
    onboarding: ratio(usersWith("onboarding_completed").size, entered.size, "completaron el onboarding / entraron"),
    planAccepted: ratio(accepted.size, entered.size, "aceptaron su plan / entraron"),
    activation: ratio([...activated].filter((u) => accepted.has(u)).length, accepted.size, "primera sesión parcial o completa / plan aceptado"),
    firstPlateSaved: ratio(savedPlate.size, entered.size, "guardaron su primer plato / entraron"),
    weeklyReview: ratio([...reviewers].filter((u) => hadSunday.some((x) => x.id === u)).length, hadSunday.length, "cerraron su revisión / ya tuvieron su primer domingo"),
    returnNextWeek: ratio(returned.length, closedNextWeek.length, "con actividad la semana siguiente a su primera revisión (ya terminada) / cerraron su primera revisión"),
    /** Los tres números de cada lunes (encargo v6, bloque 7). Conteos con su definición; sin nombres ni fechas de nadie. */
    weekly3: {
      week2: ratio(week2Done.length, week2Pool.length, "de quienes aceptaron su plan hace 8 a 14 días, entrenaron al menos una vez entre el día 7 y el 13 desde que aceptaron / aceptaron hace 8 a 14 días (métrica principal de la cohorte)"),
      comeback: {
        returned: ratio(gapPeople.filter((x) => x.back).length, gapPeople.length, "de quienes tuvieron un hueco de 3 días o más sin registro (con la semana siguiente ya cumplida), volvieron entre el día 4 y el 10 / tuvieron ese hueco"),
        sawScreen: ratio(gapPeople.filter((x) => sawComeback.has(x.uid)).length, gapPeople.length, "vieron la pantalla de regreso / tuvieron ese hueco"),
        sawScreenAndReturned: ratio(gapPeople.filter((x) => x.back && sawComeback.has(x.uid)).length, gapPeople.filter((x) => sawComeback.has(x.uid)).length, "volvieron / vieron la pantalla de regreso"),
      },
      flexibleStep: ratio([...flexible].length, notFull.size, "días-persona en que se hizo la versión corta o la de casa / días-persona en que no se hizo la sesión completa (versión corta o de casa, descanso, sesión parcial o sin hacer, o «Se me complicó el día»)"),
    },
    /** Embudo: cuántas de las personas que entraron llegaron a cada paso. Solo conteos de eventos cerrados (sin texto libre). */
    funnel: {
      splashViewed: ratio(usersWith("splash_viewed").size, entered.size, "vieron la pantalla de inicio / entraron"),
      steps: Object.fromEntries(["cuentame", "historia", "contexto", "semana", "antes"].map((st) => [st, ratio(usersWith("onboarding_step_completed", (p) => p.step === st).size, entered.size, `completaron el paso «${st}» / entraron`)])),
      onboardingCompleted: ratio(usersWith("onboarding_completed").size, entered.size, "completaron el onboarding / entraron"),
      planViewed: ratio(usersWith("plan_viewed").size, entered.size, "vieron su plan / entraron"),
      firstSessionStarted: ratio(usersWith("session_started").size, entered.size, "iniciaron su primera sesión / entraron"),
      firstSessionCompleted: ratio(activated.size, entered.size, "cerraron una sesión completa o parcial / entraron"),
      firstPlateSaved: ratio(savedPlate.size, entered.size, "guardaron su primer plato / entraron"),
      coachFirstMessage: ratio(usersWith("coach_first_message").size, entered.size, "enviaron su primer mensaje al coach / entraron"),
      weeklyReviewCompleted: ratio(reviewers.size, entered.size, "cerraron una revisión / entraron"),
    },
    /** Costo estimado del coach (supuesto de precios por millón de tokens; se ajusta con AHU_COACH_PRICE_IN_USD / AHU_COACH_PRICE_OUT_USD). */
    coachCost: (() => {
      const pin = Number(process.env.AHU_COACH_PRICE_IN_USD ?? 3), pout = Number(process.env.AHU_COACH_PRICE_OUT_USD ?? 15);
      const per = new Map<string, { calls: number; usd: number }>();
      for (const u of usage) { const r = per.get(u.userId) ?? { calls: 0, usd: 0 }; r.calls += 1; r.usd += ((u.inputTokens ?? 0) * pin + (u.outputTokens ?? 0) * pout) / 1_000_000; per.set(u.userId, r); }
      const email = (id: string) => us.find((x) => x.id === id)?.email ?? id.slice(0, 8);
      return {
        assumption: `USD ${pin} por millón de tokens de entrada y USD ${pout} de salida (supuesto; no es la factura).`,
        totalUsd: Math.round([...per.values()].reduce((a, b) => a + b.usd, 0) * 1000) / 1000,
        dailyCap: coachDailyCap(),
        perUser: [...per.entries()].map(([id, v]) => ({ user: email(id), calls: v.calls, usd: Math.round(v.usd * 1000) / 1000 })).sort((a, b) => b.usd - a.usd).slice(0, 20),
      };
    })(),
    /** App instalable: personas que vieron la invitación, que instalaron y aperturas desde la app (una por día). Solo conteos. */
    install: {
      promptShown: usersWith("install_prompt_shown").size,
      accepted: usersWith("install_accepted").size,
      standaloneOpens: reasons("app_opened_standalone"),
      standalonePeople: usersWith("app_opened_standalone").size,
    },
    /** Capa conductual: SOLO conteos por tipo de conducta (eventos y personas distintas). Nunca el contexto de una persona. */
    behavior: Object.fromEntries(BEHAVIOR_KINDS.map((k) => [k, { events: behaviors.filter((b) => b.kind === k).length, people: new Set(behaviors.filter((b) => b.kind === k).map((b) => b.userId)).size }])),
    /** Encuesta de precio (Van Westendorp): medianas por pregunta, en USD. Sin texto libre. */
    priceSurvey: (() => {
      const rows = surveys.filter((r) => !r.skipped);
      const med = (xs: (string | null)[]) => { const v = xs.filter((x): x is string => x !== null).map(Number).sort((a, b) => a - b); return v.length ? (v.length % 2 ? v[(v.length - 1) / 2]! : (v[v.length / 2 - 1]! + v[v.length / 2]!) / 2) : null; };
      return { answered: rows.length, skipped: surveys.length - rows.length, medians: { tooCheap: med(rows.map((r) => r.tooCheap)), cheap: med(rows.map((r) => r.cheap)), expensive: med(rows.map((r) => r.expensive)), tooExpensive: med(rows.map((r) => r.tooExpensive)) } };
    })(),
    offer: {
      eligible: ratio(offers.length, entered.size, "ofertas elegibles / entraron"),
      viewed: ratio(offers.filter((o) => o.shownAt).length, offers.length, "la vieron / elegibles"),
      interested: ratio(offers.filter((o) => o.outcome === "interest").length, offers.filter((o) => o.shownAt).length, "«Me interesaría» / la vieron"),
      dismissed: ratio(offers.filter((o) => o.outcome === "dismissed").length, offers.filter((o) => o.shownAt).length, "«Seguir con el piloto» / la vieron"),
      /** Prueba de precio: por precio asignado, cuántas personas la vieron y cuántas dijeron «me interesaría». */
      byPrice: Object.fromEntries(OFFER.prices.map((pr) => {
        const mine = offers.filter((o) => OFFER.priceFor(o.userId) === pr);
        return [String(pr), { viewed: mine.filter((o) => o.shownAt).length, interested: mine.filter((o) => o.outcome === "interest").length }];
      })),
      byOrigin: { A: offers.filter((o) => o.origin === "A").length, B: offers.filter((o) => o.origin === "B").length },
    },
    goals: ratio(new Set(gs.map((g) => g.userId)).size, reviewers.size, "definieron una meta / cerraron al menos una revisión"),
    milestonesReached: reasons("milestone_reached"),
    reportsOpen: reports.filter((r) => r.status === "open").length,
    reportsByCategory: REPORT_CATEGORIES.reduce<Record<string, number>>((m, c) => ({ ...m, [c]: reports.filter((r) => r.category === c).length }), {}),
    coachHealth7d: ratio(usage7.filter((u) => u.outcome === "ok").length, usage7.length, "respuestas del coach correctas / llamadas al modelo (7 días)"),
  };
}

export function registerCohortRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps;

  // ---- soporte (persona): solo listas cerradas -------------------------------------------------------------------
  app.post("/support/report", async (req, reply) => {
    const uid = req.userId!;
    const b = z.object({ category: z.enum(REPORT_CATEGORIES), screen: z.enum(REPORT_SCREENS), canContact: z.boolean().default(false) }).strict().parse(req.body);
    const hourAgo = new Date(now().getTime() - 3600_000);
    const recent = await db.select({ id: issueReports.id }).from(issueReports).where(and(eq(issueReports.userId, uid), gte(issueReports.createdAt, hourAgo)));
    if (recent.length >= REPORTS_PER_HOUR) return reply.code(429).send({ error: "TOO_MANY_REPORTS" });
    const [row] = await db.insert(issueReports).values({ userId: uid, category: b.category, screen: b.screen, canContact: b.canContact, createdAt: now() }).returning({ id: issueReports.id });
    await track(db, uid, "issue_reported", { category: b.category });
    // Si se sintió incómoda/o, la ayuda inmediata va en la propia respuesta (el reporte no sustituye la atención).
    return reply.code(201).send({ id: row!.id, ...(b.category === "uncomfortable" ? { resources: resourcesFor("support"), disclaimer: DISCLAIMER } : {}) });
  });

  // ---- administración (clave del responsable; el guardia de /admin/* ya está en app.ts) ---------------------------
  app.get("/admin/overview", async () => {
    const [inv, us, ev, revs, gs] = [
      await db.select().from(invitations).orderBy(asc(invitations.invitedAt)), await db.select().from(users),
      await db.select({ userId: events.userId, name: events.name, at: events.createdAt }).from(events),
      await db.select({ userId: weeklyReviews.userId }).from(weeklyReviews), await db.select({ userId: goals.userId }).from(goals),
    ];
    const byEmail = new Map(us.map((u) => [u.email, u]));
    const has = (uid: string, name: string) => ev.some((e) => e.userId === uid && e.name === name);
    return inv.map((i) => {
      const u = byEmail.get(i.email);
      const last = u ? ev.filter((e) => e.userId === u.id).reduce<Date | null>((m, e) => (!m || e.at > m ? e.at : m), null) : null;
      return {
        email: i.email, cohort: i.cohort, invitedAt: i.invitedAt, entered: !!u, lastActivity: last,
        steps: u ? {
          onboarding: has(u.id, "onboarding_completed"), planAccepted: has(u.id, "plan_accepted"), activated: has(u.id, "session_closed"),
          plateSaved: has(u.id, "plate_saved"), reviewDone: revs.some((r) => r.userId === u.id), goalSet: gs.some((g) => g.userId === u.id),
        } : null,
      };
    });
  });

  app.post("/admin/invitations", async (req) => {
    const b = z.object({ emails: z.array(z.string().email().max(120)).min(1).max(50), cohort: z.string().max(30).optional() }).strict().parse(req.body);
    const emails = [...new Set(b.emails.map((e) => e.trim().toLowerCase()))];
    const existing = new Set((await db.select({ email: invitations.email }).from(invitations)).map((i) => i.email));
    const fresh = emails.filter((e) => !existing.has(e));
    if (fresh.length) await db.insert(invitations).values(fresh.map((email) => ({ email, cohort: b.cohort ?? null, invitedAt: now() }))).onConflictDoNothing();
    return { added: fresh.length, alreadyInvited: emails.length - fresh.length };
  });

  /** Revocar impide nuevos accesos y cierra las sesiones abiertas; NO borra datos de la persona. */
  app.delete<{ Params: { email: string } }>("/admin/invitations/:email", async (req, reply) => {
    const email = decodeURIComponent(req.params.email).trim().toLowerCase();
    const r = await db.delete(invitations).where(eq(invitations.email, email)).returning({ email: invitations.email });
    if (!r.length) return reply.code(404).send({ error: "NOT_FOUND" });
    const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (u) await db.delete(authSessions).where(eq(authSessions.userId, u.id));
    return { revoked: true };
  });

  app.get("/admin/reports", async (req) => {
    const status = z.enum(["open", "closed"]).optional().parse((req.query as { status?: string }).status);
    const rows = await db.select({ r: issueReports, email: users.email }).from(issueReports).innerJoin(users, eq(users.id, issueReports.userId))
      .where(status ? eq(issueReports.status, status) : ne(issueReports.status, "none")).orderBy(desc(issueReports.createdAt)).limit(200);
    return rows.map(({ r, email }) => ({ id: r.id, category: r.category, screen: r.screen, status: r.status, createdAt: r.createdAt, ...(r.canContact ? { contact: email } : {}) }));
  });
  app.post<{ Params: { id: string } }>("/admin/reports/:id/close", async (req, reply) => {
    const r = await db.update(issueReports).set({ status: "closed", closedAt: now() }).where(eq(issueReports.id, req.params.id)).returning({ id: issueReports.id });
    return r.length ? { closed: true } : reply.code(404).send({ error: "NOT_FOUND" });
  });

  // Platos que la gente intentó armar y todavía no están en la base: cuántas personas distintas pidió cada uno (sin quién).
  app.get("/admin/missing-items", async () => {
    const rows = await db.select({ props: events.props, at: events.createdAt }).from(events).where(eq(events.name, "missing_item"));
    const by = new Map<string, { people: number; last: Date }>();
    for (const r of rows) {
      const n = (r.props as { name_normalized?: string }).name_normalized; if (!n) continue;
      const cur = by.get(n);
      by.set(n, { people: (cur?.people ?? 0) + 1, last: !cur || r.at > cur.last ? r.at : cur.last });
    }
    return [...by.entries()].map(([name, v]) => ({ name, people: v.people, lastAt: v.last })).sort((a, b) => b.people - a.people || a.name.localeCompare(b.name));
  });

  app.get("/admin/alfa", async () => alfaMetrics(db, now()));
}
