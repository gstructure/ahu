import { useEffect, useRef, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";

/** Íconos de las cuatro puertas (SVG propio, sin dependencias). Decorativos: la palabra va siempre al lado. */
export function Icon({ name }: { name: "hoy" | "comer" | "coach" | "yo" }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" } as const;
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {name === "hoy" && <g {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></g>}
      {name === "comer" && <g {...p}><path d="M3 12h18a9 9 0 0 1-18 0zM9 3c0 2 2 2 2 4M13 3c0 2 2 2 2 4" /></g>}
      {name === "coach" && <g {...p} strokeLinejoin="round"><path d="M4 5h16v11H10l-6 4z" /></g>}
      {name === "yo" && <g {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></g>}
    </svg>
  );
}

/** Pantallas guiadas y de una sola tarea: sin barra inferior. */
const NO_NAV = ["/onboarding", "/sesion", "/propuesta", "/primera-semana", "/entrar", "/admin", "/comer/armar", "/comer/plato", "/comer/aprende", "/yo/medidas"];
export const showNav = (path: string) => !NO_NAV.some((p) => path === p || path.startsWith(`${p}/`));

export function BottomNav() {
  const path = useLocation().pathname;
  if (!showNav(path)) return null;
  const items: { to: string; label: string; icon: "hoy" | "comer" | "coach" | "yo"; end?: true }[] = [
    { to: "/", label: "Hoy", icon: "hoy", end: true }, { to: "/comer", label: "Comer", icon: "comer" },
    { to: "/coach", label: "Coach", icon: "coach" }, { to: "/yo", label: "Yo", icon: "yo" },
  ];
  return (
    <nav className="bottom-nav" aria-label="Principal">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} {...(i.end ? { end: true } : {})}><Icon name={i.icon} /><span>{i.label}</span></NavLink>
      ))}
    </nav>
  );
}

/** Hoja desde abajo: foco atrapado, Escape y toque fuera para cerrar; devuelve el foco a quien la abrió. */
export function BottomSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const box = ref.current!;
    const focusable = () => [...box.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter((e) => !e.hasAttribute("disabled"));
    (focusable()[0] ?? box).focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
      if (e.key !== "Tab") return;
      const f = focusable(); if (f.length === 0) return;
      const first = f[0]!; const last = f[f.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); opener?.focus?.(); };
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="bottom-sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-head">
          <h2 className="sheet-title">{title}</h2>
          <button type="button" className="sheet-close" aria-label="Cerrar" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
