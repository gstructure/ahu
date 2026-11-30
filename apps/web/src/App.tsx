import { NavLink, Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { tokenStore } from "./api";
import { useAssessment, useMeta } from "./hooks";
import { Loading } from "./ui";
import Login from "./pages/Login";
import Onboarding from "./pages/Onboarding";
import Today from "./pages/Today";
import AssessmentPage from "./pages/Assessment";
import Proposal from "./pages/Proposal";
import SessionPage from "./pages/Session";
import History from "./pages/History";
import CoachPage from "./pages/Coach";
import Food from "./pages/Food";

function Shell() {
  const meta = useMeta();
  const nav = useNavigate();
  const qc = useQueryClient();
  return (
    <div className="app">
      {meta.data?.demoContent && <div className="banner" role="note">Datos de demostración: las fichas aún no tienen recursos visuales revisados.</div>}
      <header className="topbar">
        <a className="logo" href="/" aria-label="Ahú, inicio">ahú</a>
        <nav className="nav" aria-label="Principal">
          <NavLink to="/" end>Hoy</NavLink>
          <NavLink to="/comida">Comida</NavLink>
          <NavLink to="/coach">Coach</NavLink>
          <NavLink to="/historial">Historial</NavLink>
          <a href="#salir" onClick={(e) => { e.preventDefault(); tokenStore.clear(); qc.clear(); nav("/entrar"); }}>Salir</a>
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
  if (a.isLoading) return <main className="shell"><Loading /></main>;
  const d = a.data?.data;
  const onboarded = !!(d?.ageYears && d.place && d.whoCooks && d.daysPerWeek && d.minutes);
  if (needOnboarded && !onboarded) return <Navigate to="/onboarding" replace />;
  return <Shell />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/entrar" element={<Login />} />
      <Route element={<Guard needOnboarded={false} />}><Route path="/onboarding" element={<Onboarding />} /></Route>
      <Route element={<Guard />}>
        <Route path="/" element={<Today />} />
        <Route path="/evaluacion" element={<AssessmentPage />} />
        <Route path="/propuesta" element={<Proposal />} />
        <Route path="/sesion" element={<SessionPage />} />
        <Route path="/comida" element={<Food />} />
        <Route path="/coach" element={<CoachPage />} />
        <Route path="/historial" element={<History />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
