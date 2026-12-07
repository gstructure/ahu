import { Link } from "react-router-dom";
import { useDay, type DayView } from "../hooks";

const fmt = (n: number) => n.toLocaleString("es-EC", { maximumFractionDigits: 0 });
const MOMENT_NAME: Record<string, string> = { desayuno: "Desayuno", almuerzo: "Almuerzo", merienda: "Merienda", piqueo: "Piqueo" };
const half = (n: number) => String(n).replace(".", ",");
/** «1 palma», «1,5 palmas». */
export const handWord = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** Lista corta de lo ya anotado: «Desayuno y almuerzo». */
export function momentsText(moments: string[]): string {
  const names = moments.map((m) => MOMENT_NAME[m]!);
  const [first, ...rest] = names;
  if (!first) return "";
  if (!rest.length) return first;
  const all = [first, ...rest.map((x) => x.toLowerCase())];
  return all.length === 2 ? `${all[0]} y ${all[1]}` : `${all.slice(0, -1).join(", ")} y ${all[all.length - 1]}`;
}

export function Ring({ pct, size = 64, track = "#2A332E", color = "#FFB547", width = 9 }: { pct: number; size?: number; track?: string; color?: string; width?: number }) {
  const r = (size - width) / 2; const c = 2 * Math.PI * r; const p = Math.max(0, Math.min(1, pct));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false" style={{ flex: "none" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={width} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

export function dayParts(d: DayView): { big: string; small: string; pct: number } {
  const empty = d.entries.every((e) => !e.eaten);
  if (d.mode === "numeros") {
    return {
      big: `${fmt(d.eaten.kcal)} de ${fmt(d.target.kcal)} kcal`,
      small: empty ? "Anota tu primera comida" : `Proteína ${fmt(d.eaten.proteinG)} de ${fmt(d.target.proteinG)} g · ${momentsText(d.moments)}`,
      pct: d.target.kcal ? d.eaten.kcal / d.target.kcal : 0,
    };
  }
  return {
    big: `${half(d.eaten.palmas)} de ${half(d.goal.palmas)} ${handWord(d.goal.palmas, "palma", "palmas")} de proteína hoy`,
    small: empty ? "Anota tu primera comida" : momentsText(d.moments),
    pct: d.goal.palmas ? d.eaten.palmas / d.goal.palmas : 0,
  };
}

/** «TU COMIDA DE HOY»: el avance del día con un toque a Comer. Reemplaza los dos accesos de abajo de Hoy. */
export function ComidaHoy() {
  const day = useDay();
  const d = day.data;
  const parts = d ? dayParts(d) : null;
  return (
    <Link to="/comer" className="comida-hoy" data-testid="comida-hoy">
      <Ring pct={parts?.pct ?? 0} size={64} />
      <span className="grow">
        <span className="comida-hoy-rotulo">TU COMIDA DE HOY</span>
        <strong data-testid="comida-hoy-total">{parts?.big ?? "Cargando…"}</strong>
        <small>{parts?.small ?? ""}</small>
      </span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7" /></svg>
    </Link>
  );
}
