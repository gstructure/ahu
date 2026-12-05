import { Suspense, lazy, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { PREVIEW, resetPreview, setTestMode, testModeOn } from "@ahu-preview";
import { tokenStore, trackEvent } from "./api";
import { useAssessment, useMeta } from "./hooks";
import { Loading } from "./ui";
import { Loader } from "./loader";
import { Splash } from "./splash";
import { BottomNav, BottomSheet, showNav } from "./chrome";
import { OfflineScreen, UpdateNotice, useOffline } from "./pwa/Shell";
import Login from "./pages/Login";
const Onboarding = lazy(() => import("./pages/Onboarding"));
import Today from "./pages/Today";
const Proposal = lazy(() => import("./training/TrainingPlanReview"));
const FirstWeek = lazy(() => import("./pages/FirstWeek"));
const SessionPage = lazy(() => import("./pages/Session"));
const CoachPage = lazy(() => import("./pages/Coach"));
const Food = lazy(() => import("./pages/Food"));
const Revision = lazy(() => import("./pages/Revision"));
const Perfil = lazy(() => import("./pages/Perfil"));
const Semana = lazy(() => import("./pages/Semana"));
const Platos = lazy(() => import("./pages/Platos"));
const Privacidad = lazy(() => import("./pages/Privacidad"));
const Acerca = lazy(() => import("./pages/Acerca"));
const PlanOffer = lazy(() => import("./pages/Plan"));
const Admin = lazy(() => import("./pages/Admin"));

/** Alias viejos: conservan los parámetros de la dirección (por ejemplo ?plato=…). */
function RedirectKeepQuery({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

/** Solo en la vista previa de Amplify: una píldora que abre «Acerca de esta prueba» (alcance, datos y empezar de cero). */
function PreviewPill() {
  const qc = useQueryClient();
  const relay = useMeta().data?.coachRelay === true;
  const [open, setOpen] = useState(false); const [test, setTest] = useState(() => testModeOn?.() === true);
  if (!PREVIEW) return null;
  const reset = async () => { if (!confirm("Esto borra a la persona de muestra y todo lo que hiciste en este navegador. ¿Empezar de cero?")) return; await resetPreview?.(); location.assign(location.pathname); };
  return (
    <>
      <div className="preview-row"><button type="button" className="preview-pill" data-testid="preview-banner" aria-haspopup="dialog" onClick={() => setOpen(true)}>Vista previa</button></div>
      {open && (
        <BottomSheet title="Acerca de esta prueba" onClose={() => setOpen(false)}>
          <p>Esto es una vista previa de Ahú con una persona de muestra. Todo corre en tu navegador{relay ? ", salvo los mensajes que le escribes al coach, que se envían a un servicio de IA (Amazon Bedrock) para responderte." : " y no se envía a ningún servidor; el coach responde con textos de muestra."}</p>
          <p>Tus datos de la prueba viven en este teléfono o navegador. Si abres la prueba en otro lugar, empiezas de cero.</p>
          <p data-testid="about-install">Si instalas Ahú en tu pantalla de inicio, la app instalada guarda sus propios datos: empieza de cero, aparte de lo que hiciste en el navegador.</p>
          <label className="choice" data-testid="modo-prueba"><input type="checkbox" checked={test} onChange={(e) => { setTest(e.target.checked); setTestMode?.(e.target.checked); qc.invalidateQueries(); }} /><span>Modo de prueba: poder hacer la revisión de la semana cualquier día (solo para probar; en la app real la revisión es el domingo).</span></label>
          <button type="button" className="btn ghost" onClick={reset}>Empezar de cero</button>
          <button type="button" className="btn primary" onClick={() => setOpen(false)}>Entendido</button>
        </BottomSheet>
      )}
    </>
  );
}

function Shell() {
  const path = useLocation().pathname;
  const offline = useOffline();
  if (offline) return <div className="app"><OfflineScreen /></div>;
  return (
    <div className={`app${showNav(path) ? " has-nav" : ""}`}>
      <PreviewPill />
      <UpdateNotice />
      <Suspense fallback={<Loader size="screen" label="Un momento" />}><Outlet /></Suspense>
      <BottomNav />
    </div>
  );
}

/** Exige sesión y onboarding completo (objetivo → contexto → frecuencia y minutos). */
function Guard({ needOnboarded = true }: { needOnboarded?: boolean }) {
  const a = useAssessment();
  useEffect(() => { if (tokenStore.current()) trackEvent({ name: "splash_viewed" }); }, []);
  if (!tokenStore.current()) return <Navigate to="/entrar" replace />;
  if (a.isLoading) return <Loader size="screen" label="Un momento" />;
  const d = a.data?.data;
  const onboarded = !!(d?.name && d.ageYears && d.place && d.whoCooks && d.daysPerWeek && d.minutes);
  if (needOnboarded && !onboarded) return <Navigate to="/onboarding" replace />;
  return <Shell />;
}

/** Splash de marca: dura lo que tarde en cargar la app (mínimo 0,7 s para que se vea, máximo 1,5 s). */
function useSplash(): boolean {
  const a = useAssessment();
  const [minDone, setMin] = useState(false); const [maxDone, setMax] = useState(false);
  useEffect(() => { const t1 = setTimeout(() => setMin(true), 700); const t2 = setTimeout(() => setMax(true), 1500); return () => { clearTimeout(t1); clearTimeout(t2); }; }, []);
  const loaded = !tokenStore.current() || !a.isLoading;
  return !(maxDone || (minDone && loaded));
}

export default function App() {
  const splash = useSplash();
  if (splash) return <Splash />;
  return (
    <Suspense fallback={<Loader size="screen" label="Un momento" />}>
    <Routes>
      <Route path="/entrar" element={<Login />} />
      <Route path="/admin" element={<Admin />} />
      <Route element={<Guard needOnboarded={false} />}><Route path="/onboarding" element={<Onboarding />} /></Route>
      <Route element={<Guard />}>
        <Route path="/" element={<Today />} />
        <Route path="/evaluacion" element={<Navigate to="/onboarding" replace />} />
        <Route path="/propuesta" element={<Proposal />} />
        <Route path="/primera-semana" element={<FirstWeek />} />
        <Route path="/sesion" element={<SessionPage />} />
        <Route path="/comer" element={<Food />} />
        <Route path="/comida" element={<RedirectKeepQuery to="/comer" />} />
        <Route path="/coach" element={<CoachPage />} />
        <Route path="/historial" element={<Navigate to="/yo" replace />} />
        <Route path="/revision" element={<Revision />} />
        <Route path="/yo" element={<Perfil />} />
        <Route path="/yo/semana" element={<Semana />} />
        <Route path="/comer/platos" element={<Platos />} />
        <Route path="/yo/platos" element={<Navigate to="/comer/platos" replace />} />
        <Route path="/yo/privacidad" element={<Privacidad />} />
        <Route path="/yo/acerca" element={<Acerca />} />
        <Route path="/progreso" element={<Navigate to="/yo" replace />} />
        <Route path="/perfil" element={<Navigate to="/yo" replace />} />
        <Route path="/plan" element={<PlanOffer />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
