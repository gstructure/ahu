import { useEffect, useState } from "react";
import { NavLink, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { PREVIEW, resetPreview } from "@ahu-preview";
import { tokenStore } from "./api";
import { useAssessment, useMeta } from "./hooks";
import { Loading } from "./ui";
import { Loader } from "./loader";
import { Splash } from "./splash";
import Login from "./pages/Login";
import Onboarding from "./pages/Onboarding";
import Today from "./pages/Today";
import Proposal from "./pages/Proposal";
import SessionPage from "./pages/Session";
import CoachPage from "./pages/Coach";
import Food from "./pages/Food";
import Revision from "./pages/Revision";
import Perfil from "./pages/Perfil";
import PlanOffer from "./pages/Plan";
import Admin from "./pages/Admin";

/** Solo en la vista previa de Amplify: aclara que no hay servidor y permite empezar de cero. */
function PreviewBanner() {
  if (!PREVIEW) return null;
  const reset = async () => { if (!confirm("Esto borra a la persona de muestra y todo lo que hiciste en este navegador. ¿Empezar de cero?")) return; await resetPreview?.(); location.assign(location.pathname); };
  return (
    <div className="banner" role="note" data-testid="preview-banner">
      Vista previa · datos de muestra: todo corre en tu navegador y no se envía a ningún servidor. <button className="btn ghost" style={{ minHeight: 32, padding: "0 10px", marginLeft: 6 }} onClick={() => void reset()}>Empezar de cero</button>
    </div>
  );
}

function Shell() {
  const meta = useMeta();
  return (
    <div className="app">
      <PreviewBanner />
      <div className="banner" role="note">Alfa de prueba</div>
      <header className="topbar">
        <a className="logo" href="/" aria-label="Ahú, inicio">ahú</a>
        <nav className="nav" aria-label="Principal">
          <NavLink to="/" end>Hoy</NavLink>
          <NavLink to="/comida">Comida</NavLink>
          <NavLink to="/coach">Coach</NavLink>
          <NavLink to="/progreso">Progreso</NavLink>
        </nav>
      </header>
      <Outlet />
    </div>
  );
}

/** Exige sesión y onboarding completo (objetivo → contexto → frecuencia y minutos). */
function Guard({ needOnboarded = true }: { needOnboarded?: boolean }) {
  const a = useAssessment();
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
    <Routes>
      <Route path="/entrar" element={<Login />} />
      <Route path="/admin" element={<Admin />} />
      <Route element={<Guard needOnboarded={false} />}><Route path="/onboarding" element={<Onboarding />} /></Route>
      <Route element={<Guard />}>
        <Route path="/" element={<Today />} />
        <Route path="/evaluacion" element={<Navigate to="/onboarding" replace />} />
        <Route path="/propuesta" element={<Proposal />} />
        <Route path="/sesion" element={<SessionPage />} />
        <Route path="/comida" element={<Food />} />
        <Route path="/coach" element={<CoachPage />} />
        <Route path="/historial" element={<Navigate to="/progreso" replace />} />
        <Route path="/revision" element={<Revision />} />
        <Route path="/progreso" element={<Perfil />} />
        <Route path="/perfil" element={<Navigate to="/progreso" replace />} />
        <Route path="/plan" element={<PlanOffer />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
