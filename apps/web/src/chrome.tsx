import { useEffect, useRef, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";

/** Íconos de las cuatro puertas (SVG propio, sin dependencias). Decorativos: la palabra va siempre al lado. */
export function Icon({ name }: { name: "hoy" | "comer" | "coach" | "yo" }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {name === "hoy" && <g {...p}><circle cx="12" cy="12" r="4.2" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></g>}
      {name === "comer" && <g {...p}><path d="M4 11h16a8 8 0 0 1-16 0Z" /><path d="M9 7c0-1.5 1.5-1.5 1.5-3M14 7c0-1.5 1.5-1.5 1.5-3" /></g>}
      {name === "coach" && <g {...p}><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5Z" /></g>}
      {name === "yo" && <g {...p}><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></g>}
    </svg>
  );
}

/** Pantallas guiadas y de una sola tarea: sin barra inferior. */
const NO_NAV = ["/onboarding", "/sesion", "/propuesta", "/primera-semana", "/entrar", "/admin"];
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
        <h2 className="sheet-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}
