import { Suspense, lazy, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { tokenStore, trackEvent } from "./api";
import { useAssessment, useMeta } from "./hooks";
import { Loading } from "./ui";
import { Loader } from "./loader";
import { Splash } from "./splash";
import { BottomNav, showNav } from "./chrome";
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
const TuPlan = lazy(() => import("./pages/TuPlan"));
const Platos = lazy(() => import("./pages/Platos"));
const Privacidad = lazy(() => import("./pages/Privacidad"));
const Acerca = lazy(() => import("./pages/Acerca"));
const Ajustes = lazy(() => import("./pages/Ajustes"));
const MedidasMeta = lazy(() => import("./pages/MedidasMeta"));
const PlanOffer = lazy(() => import("./pages/Plan"));
const Admin = lazy(() => import("./pages/Admin"));

/** Alias viejos: conservan los parámetros de la dirección (por ejemplo ?plato=…). */
function RedirectKeepQuery({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function Shell() {
  const path = useLocation().pathname;
  const offline = useOffline();
  if (offline) return <div className="app"><OfflineScreen /></div>;
  return (
    <div className={`app${showNav(path) ? " has-nav" : ""}`}>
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
  const onboarded = !!(d?.name && d.ageYears && d.place && d.daysPerWeek && d.minutes);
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
        <Route path="/comer/armar" element={<Food />} />
        <Route path="/comer/plato" element={<Food />} />
        <Route path="/comer/aprende" element={<Food />} />
        <Route path="/comida" element={<RedirectKeepQuery to="/comer" />} />
        <Route path="/coach" element={<CoachPage />} />
        <Route path="/historial" element={<Navigate to="/yo" replace />} />
        <Route path="/revision" element={<Revision />} />
        <Route path="/yo" element={<Perfil />} />
        <Route path="/yo/semana" element={<Semana />} />
        <Route path="/yo/plan" element={<TuPlan />} />
        <Route path="/comer/platos" element={<Platos />} />
        <Route path="/yo/platos" element={<Navigate to="/comer/platos" replace />} />
        <Route path="/yo/privacidad" element={<Privacidad />} />
        <Route path="/yo/acerca" element={<Acerca />} />
        <Route path="/yo/ajustes" element={<Ajustes />} />
        <Route path="/yo/medidas" element={<MedidasMeta />} />
        <Route path="/progreso" element={<Navigate to="/yo" replace />} />
        <Route path="/perfil" element={<Navigate to="/yo" replace />} />
        <Route path="/plan" element={<PlanOffer />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
