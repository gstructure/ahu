import { useState } from "react";
import type { ExerciseSheet } from "@ahu/content";
import { CATEGORY_LABEL, SCREEN_LABEL } from "../support-ui";
import { ExerciseSheetView } from "../exercise-art";

/** Panel del responsable del piloto. La clave se escribe aquí y vive solo en memoria (no se guarda en el navegador). */
async function adminApi<T>(key: string, path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, { method, headers: { "x-admin-key": key, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as T;
}
interface Ratio { numerator: number; denominator: number; definition: string }
const pct = (r: Ratio) => (r.denominator === 0 ? "—" : `${Math.round((r.numerator / r.denominator) * 100)} %`);
const day = (s: string | null) => (s ? new Date(s).toLocaleDateString("es-EC", { day: "numeric", month: "short" }) : "—");
interface Overview { email: string; cohort: string | null; invitedAt: string; entered: boolean; lastActivity: string | null; steps: Record<string, boolean> | null }
interface Report { id: string; category: keyof typeof CATEGORY_LABEL; screen: keyof typeof SCREEN_LABEL; status: string; createdAt: string; contact?: string }
interface Prot { userId: string; mode: string; reasonCode: string | null; since: string }
type Alfa = Record<string, unknown> & { label: string; invited: number; offer: Record<string, Ratio | Record<string, number>> };

const METRICS: [string, string][] = [["entered", "Entraron"], ["onboarding", "Onboarding completo"], ["planAccepted", "Plan aceptado"], ["activation", "Primera sesión"], ["firstPlateSaved", "Primer plato guardado"], ["weeklyReview", "Revisión cerrada"], ["returnNextWeek", "Retorno la semana siguiente"], ["goals", "Meta definida"], ["coachHealth7d", "Coach: respuestas correctas (7 días)"]];

export default function Admin() {
  const [key, setKey] = useState(""); const [authed, setAuthed] = useState(false); const [err, setErr] = useState("");
  const [alfa, setAlfa] = useState<Alfa | null>(null); const [rows, setRows] = useState<Overview[]>([]); const [reports, setReports] = useState<Report[]>([]); const [prot, setProt] = useState<Prot[]>([]);
  const [missing, setMissing] = useState<{ name: string; people: number; lastAt: string }[]>([]);
  const [coach, setCoach] = useState<{ mode: "real" | "muestra" | "apagado"; fallbackToday: number; lastRealAt: string | null; lastError: { code: string; at: string } | null } | null>(null);
  const [sheets, setSheets] = useState<(ExerciseSheet & { approved: boolean })[]>([]);
  const [emails, setEmails] = useState(""); const [cohort, setCohort] = useState(""); const [msg, setMsg] = useState("");

  const load = async (k: string) => {
    try {
      const [a, o, r, p] = await Promise.all([adminApi<Alfa>(k, "/admin/alfa"), adminApi<Overview[]>(k, "/admin/overview"), adminApi<Report[]>(k, "/admin/reports?status=open"), adminApi<Prot[]>(k, "/admin/protection")]);
      adminApi<typeof missing>(k, "/admin/missing-items").then(setMissing).catch(() => setMissing([]));
      adminApi<NonNullable<typeof coach>>(k, "/admin/coach-health").then(setCoach).catch(() => setCoach(null));
      adminApi<typeof sheets>(k, "/admin/exercise-sheets").then(setSheets).catch(() => setSheets([]));
      setAlfa(a); setRows(o); setReports(r); setProt(p); setAuthed(true); setErr("");
    } catch { setAuthed(false); setErr("No pudimos entrar. Revisa la clave."); }
  };
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { const r = await fn(); setMsg(typeof r === "string" ? r : ok); await load(key); } catch { setMsg("No se pudo completar la acción."); } };

  if (!authed) {
    return (
      <main className="shell">
        <p className="label">Responsable del piloto</p><h1>Panel del Alfa</h1>
        <form onSubmit={(e) => { e.preventDefault(); void load(key); }}>
          <div className="field"><label htmlFor="ad-key">Clave de administración</label><input id="ad-key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} /></div>
          <button className="btn primary" type="submit" disabled={!key}>Entrar</button>
          {err && <p className="status" role="alert">{err}</p>}
        </form>
      </main>
    );
  }
  const emailList = emails.split(/[\s,;]+/).filter(Boolean);
  return (
    <main className="shell" data-testid="admin-panel">
      <p className="label">Responsable del piloto</p><h1>Panel del Alfa</h1>
      {alfa && <p className="hint">{alfa.label}</p>}
      {msg && <p className="status" role="status">{msg}</p>}

      {alfa && (() => {
        const w = (alfa as unknown as { weekly3?: { week2: Ratio; comeback: { returned: Ratio; sawScreen: Ratio; sawScreenAndReturned: Ratio }; flexibleStep: Ratio } }).weekly3; if (!w) return null;
        const rows: [string, string, Ratio][] = [["semana2", "Semana 2: entrenaron al menos una vez", w.week2], ["regreso", "Regreso: volvieron tras un hueco de 3 días o más", w.comeback.returned], ["regreso-vio", "Regreso: vieron la pantalla de regreso", w.comeback.sawScreen], ["regreso-vio-volvio", "Regreso: de quienes la vieron, volvieron", w.comeback.sawScreenAndReturned], ["flexible", "Paso flexible: versión corta o de casa en vez de nada", w.flexibleStep]];
        return (
          <section className="card" aria-label="Los tres números del lunes" data-testid="admin-tres"><h3>Los tres números del lunes</h3>
            {rows.map(([k, label, r]) => <div key={k} className="stat" title={r.definition} data-testid={`admin-${k}`}><span>{label}</span><span>{r.numerator} de {r.denominator} · {pct(r)}</span></div>)}
            <p className="hint">Solo conteos. Pasa el cursor sobre cada fila para ver su definición.</p>
          </section>
        );
      })()}
      <section className="card" aria-label="Métricas"><h3>Métricas (numerador de denominador)</h3>
        {alfa && METRICS.map(([k, label]) => { const r = alfa[k] as Ratio; return <div key={k} className="stat" title={r.definition}><span>{label}</span><span>{r.numerator} de {r.denominator} · {pct(r)}</span></div>; })}
        {alfa && (() => { const o = alfa.offer as Record<string, Ratio>; return (<>
          <div className="stat"><span>Oferta elegible</span><span>{o.eligible!.numerator} de {o.eligible!.denominator}</span></div>
          <div className="stat"><span>La vieron</span><span>{o.viewed!.numerator} de {o.viewed!.denominator}</span></div>
          <div className="stat"><span>Interés declarado</span><span>{o.interested!.numerator} de {o.interested!.denominator}</span></div></>); })()}
        {alfa && (() => { const f = (alfa as unknown as { funnel?: { splashViewed: Ratio; steps: Record<string, Ratio>; [k: string]: unknown } }).funnel; if (!f) return null;
          const rows: [string, Ratio][] = [["Vieron el inicio", f.splashViewed], ...Object.entries(f.steps).map(([k, r]): [string, Ratio] => [`Paso «${k}»`, r]), ["Onboarding completo", f.onboardingCompleted as Ratio], ["Vieron su plan", f.planViewed as Ratio], ["Primera sesión iniciada", f.firstSessionStarted as Ratio], ["Primera sesión cerrada", f.firstSessionCompleted as Ratio], ["Primer plato guardado", f.firstPlateSaved as Ratio], ["Primer mensaje al coach", f.coachFirstMessage as Ratio], ["Revisión cerrada", f.weeklyReviewCompleted as Ratio]];
          return <div data-testid="funnel"><p className="label">Embudo</p>{rows.map(([l, r]) => <div key={l} className="stat" title={r.definition}><span>{l}</span><span>{r.numerator} de {r.denominator} · {pct(r)}</span></div>)}</div>; })()}
        {alfa && (() => { const c = (alfa as unknown as { coachCost?: { assumption: string; totalUsd: number; dailyCap: number; perUser: { user: string; calls: number; usd: number }[] } }).coachCost; if (!c) return null;
          return <div data-testid="coach-cost"><p className="label">Costo del coach</p><div className="stat"><span>Total estimado</span><span>USD {c.totalUsd.toFixed(3).replace(".", ",")}</span></div><div className="stat"><span>Límite diario por persona</span><span>{c.dailyCap} mensajes</span></div>
            {c.perUser.map((u) => <div key={u.user} className="stat"><span>{u.user}</span><span>{u.calls} llamadas · USD {u.usd.toFixed(3).replace(".", ",")}</span></div>)}<p className="hint">{c.assumption}</p></div>; })()}
        {coach && (
          <div data-testid="coach-health"><p className="label">Coach</p>
            <div className="stat"><span>Qué coach usa</span><span>{coach.mode === "real" ? "El real (modelo de IA)" : coach.mode === "muestra" ? "El de muestra" : "Apagado"}</span></div>
            <div className="stat"><span>Turnos de hoy con el coach de muestra por un fallo</span><span>{coach.fallbackToday}</span></div>
            <div className="stat"><span>Última respuesta del coach real</span><span>{coach.lastRealAt ? new Date(coach.lastRealAt).toLocaleString("es-EC") : "ninguna todavía"}</span></div>
            <div className="stat"><span>Último error del relevo</span><span>{coach.lastError ? `${coach.lastError.code} · ${new Date(coach.lastError.at).toLocaleString("es-EC")}` : "ninguno"}</span></div>
          </div>
        )}
        <div data-testid="missing-items"><p className="label">Partes que la gente no encontró</p>
          {missing.length === 0 ? <p className="hint">Todavía nadie ha pedido una parte que no tengamos.</p> : missing.map((m) => <div key={m.name} className="stat"><span>{m.name}</span><span>{m.people} {m.people === 1 ? "persona" : "personas"}</span></div>)}</div>
        {alfa && (() => { const ins = (alfa as unknown as { install?: { promptShown: number; accepted: number; standaloneOpens: number; standalonePeople: number } }).install; if (!ins) return null;
          return <div data-testid="install-admin"><p className="label">App instalada (conteos, sin datos personales)</p><div className="stat"><span>Invitaciones mostradas</span><span>{ins.promptShown}</span></div><div className="stat"><span>Instalaciones aceptadas</span><span>{ins.accepted}</span></div>
            <div className="stat"><span>Aperturas desde la app instalada</span><span>{ins.standaloneOpens}</span></div><div className="stat"><span>Personas que la abren instalada</span><span>{ins.standalonePeople}</span></div></div>; })()}
        {alfa && (() => { const ps = (alfa as unknown as { priceSurvey?: { answered: number; skipped: number; medians: Record<"tooCheap" | "cheap" | "expensive" | "tooExpensive", number | null> } }).priceSurvey; if (!ps) return null;
          const f = (n: number | null) => (n === null ? "—" : `USD ${n.toFixed(2).replace(".", ",")}`);
          return <div data-testid="price-survey-admin"><p className="label">Encuesta de precio (medianas)</p><div className="stat"><span>Respondieron / omitieron</span><span>{ps.answered} / {ps.skipped}</span></div>
            <div className="stat"><span>Tan barato que dudaría</span><span>{f(ps.medians.tooCheap)}</span></div><div className="stat"><span>Barato, buen valor</span><span>{f(ps.medians.cheap)}</span></div>
            <div className="stat"><span>Caro, pero lo consideraría</span><span>{f(ps.medians.expensive)}</span></div><div className="stat"><span>Tan caro que no lo pagaría</span><span>{f(ps.medians.tooExpensive)}</span></div></div>; })()}
        {alfa && (() => { const bp = (alfa.offer as unknown as { byPrice?: Record<string, { viewed: number; interested: number }> }).byPrice; return bp ? (
          <div aria-label="Prueba de precio" data-testid="price-test"><p className="label">Prueba de precio</p>
            {Object.entries(bp).map(([price, v]) => <div key={price} className="stat"><span>USD {price.replace(".", ",")}</span><span>{v.interested} de {v.viewed} interesadas</span></div>)}</div>) : null; })()}
        <p className="hint">Pasa el cursor por cada fila para ver la definición. Un clic de interés no es un pago.</p>
      </section>

      <section className="card" aria-label="Invitar"><h3>Invitar personas</h3>
        <div className="field"><label htmlFor="ad-emails">Correos (separados por coma o espacio)</label><textarea id="ad-emails" value={emails} onChange={(e) => setEmails(e.target.value)} /></div>
        <div className="field"><label htmlFor="ad-cohort">Etiqueta de cohorte (opcional)</label><input id="ad-cohort" value={cohort} maxLength={30} onChange={(e) => setCohort(e.target.value)} /></div>
        <button className="btn primary" disabled={emailList.length === 0} onClick={() => act(async () => { const r = await adminApi<{ added: number; alreadyInvited: number }>(key, "/admin/invitations", "POST", { emails: emailList, ...(cohort ? { cohort } : {}) }); setEmails(""); return `Invitaciones nuevas: ${r.added}. Ya estaban: ${r.alreadyInvited}.`; }, "Listo.")}>Invitar</button>
      </section>

      <section className="card" aria-label="Cohorte"><h3>Cohorte ({rows.length})</h3>
        {rows.length === 0 && <p className="hint">Sin personas invitadas todavía. {/* lint-lang-allow: why */}</p>}
        {rows.map((r) => (
          <div key={r.email} className="stat" style={{ flexDirection: "column", gap: 4 }}>
            <span><strong>{r.email}</strong> {r.cohort ? `· ${r.cohort}` : ""} · {r.entered ? `entró · última actividad ${day(r.lastActivity)}` : `invitada ${day(r.invitedAt)}`}</span>
            {r.steps && <span className="hint">{Object.entries(r.steps).map(([k, v]) => `${v ? "✓" : "·"} ${k}`).join("  ")}</span>}
            <button className="btn ghost" style={{ minHeight: 36 }} onClick={() => { if (confirm(`¿Revocar el acceso de ${r.email}? No se borran sus datos.`)) void act(() => adminApi(key, `/admin/invitations/${encodeURIComponent(r.email)}`, "DELETE"), "Acceso revocado."); }}>Revocar acceso</button>
          </div>
        ))}
      </section>

      <section className="card" aria-label="Reportes"><h3>Reportes abiertos ({reports.length})</h3>
        {reports.length === 0 && <p className="hint">Sin reportes abiertos.</p>}
        {reports.map((r) => (
          <div key={r.id} className="stat" style={{ flexDirection: "column", gap: 4 }}>
            <span><strong>{CATEGORY_LABEL[r.category]}</strong> · {SCREEN_LABEL[r.screen]} · {day(r.createdAt)} {r.contact ? `· puedes escribir a ${r.contact}` : "· sin contacto"}</span>
            <button className="btn ghost" style={{ minHeight: 36 }} onClick={() => void act(() => adminApi(key, `/admin/reports/${r.id}/close`, "POST"), "Reporte cerrado.")}>Cerrar</button>
          </div>
        ))}
      </section>

      <section className="card" aria-label="Protecciones"><h3>Personas en acompañamiento ({prot.length})</h3>
        {prot.length === 0 && <p className="hint">Nadie está en modo de acompañamiento.</p>}
        {prot.map((p) => (
          <div key={p.userId} className="stat" style={{ flexDirection: "column", gap: 4 }}>
            <span>{p.userId.slice(0, 8)} · {p.mode} · desde {day(p.since)}</span>
            <button className="btn ghost" style={{ minHeight: 36 }} onClick={() => { if (confirm("Resuelve solo tras revisar la situación con la persona. ¿Continuar?")) void act(() => adminApi(key, `/admin/protection/${p.userId}/resolve`, "POST"), "Resuelto."); }}>Resolver tras revisar</button>
          </div>
        ))}
      </section>
      <section className="card" aria-label="Fichas de ejercicio" data-testid="admin-fichas">
        <h3>Fichas de ejercicio ({sheets.filter((x) => x.approved).length} de {sheets.length} aprobadas)</h3>
        <p className="hint">La sesión solo muestra las fichas aprobadas. Revisa el texto y los dos dibujos de cada una antes de aprobarla.</p>
        {sheets.map((x) => (
          <details key={x.id} data-testid={`ficha-${x.id}`}>
            <summary>{x.name} · {x.approved ? "aprobada" : "pendiente"}</summary>
            <ExerciseSheetView sheet={x} />
            <button type="button" className={x.approved ? "btn ghost" : "btn select"} onClick={() => act(() => adminApi(key, `/admin/exercise-sheets/${x.id}/${x.approved ? "revoke" : "approve"}`, "POST"), x.approved ? "Ficha retirada." : "Ficha aprobada.")}>{x.approved ? "Quitar aprobación" : "Aprobar esta ficha"}</button>
          </details>
        ))}
      </section>
    </main>
  );
}
