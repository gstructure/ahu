import type { ExerciseSheet, Pose, Prop } from "@ahu/content";

const line = (a: readonly [number, number], b: readonly [number, number]) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
const limb = (pts: readonly (readonly [number, number])[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join("");

function PropArt({ p }: { p: Prop }) {
  if (p.k === "db") return <g stroke="var(--tinta)" strokeWidth="3" strokeLinecap="round"><path d={line([p.at[0] - 4, p.at[1]], [p.at[0] + 4, p.at[1]])} /><path d={line([p.at[0] - 4, p.at[1] - 3], [p.at[0] - 4, p.at[1] + 3])} /><path d={line([p.at[0] + 4, p.at[1] - 3], [p.at[0] + 4, p.at[1] + 3])} /></g>;
  if (p.k === "block") return <rect x={p.at[0]} y={p.at[1]} width={p.w} height={p.h} rx="1.5" fill="var(--arcilla)" stroke="var(--tinta-2)" strokeWidth="0.8" />;
  return <path d={line(p.from, p.to)} stroke="var(--tinta-2)" strokeWidth="2" strokeLinecap="round" />;
}

/** Un muñeco de palitos (vista de lado, o de frente en la elevación lateral). Decorativo: la descripción va en texto. */
export function PoseFigure({ pose }: { pose: Pose }) {
  const toe = (l: Pose["leg"]) => l[2] ?? ([l[1][0] + 7, 72] as const);
  const stroke = { stroke: "var(--selva)", strokeWidth: 3.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <svg viewBox="0 0 120 80" width="100%" role="presentation" aria-hidden="true" focusable="false" style={{ display: "block", maxWidth: 220 }}>
      <path d="M2 72H118" stroke="var(--linea)" strokeWidth="1.5" />
      {(pose.props ?? []).map((p, i) => <PropArt key={i} p={p} />)}
      {pose.leg2 && <path d={limb([pose.hip, ...pose.leg2.slice(0, 2).map((x) => x as readonly [number, number]), toe(pose.leg2)])} {...stroke} opacity={0.45} />}
      {pose.arm2 && <path d={limb([pose.neck, ...pose.arm2])} {...stroke} opacity={0.45} />}
      <path d={line(pose.neck, pose.hip)} {...stroke} />
      <path d={limb([pose.hip, pose.leg[0], pose.leg[1], toe(pose.leg)])} {...stroke} />
      <path d={limb([pose.neck, ...pose.arm])} {...stroke} />
      <circle cx={pose.head[0]} cy={pose.head[1]} r="5.5" fill="var(--papel)" stroke="var(--selva)" strokeWidth="3" />
    </svg>
  );
}

/** Inicio y final lado a lado, con su rótulo. */
export function ExerciseFigures({ sheet }: { sheet: ExerciseSheet }) {
  return (
    <div className="figures" data-testid="ficha-dibujos">
      {([["Inicio", sheet.poses.start], ["Final", sheet.poses.end]] as const).map(([label, pose]) => (
        <figure key={label} style={{ margin: 0, flex: 1 }}><PoseFigure pose={pose} /><figcaption className="hint" style={{ textAlign: "center" }}>{label}</figcaption></figure>
      ))}
    </div>
  );
}

/** La ficha completa (solo aprobadas en la sesión; en /admin, todas). */
export function ExerciseSheetView({ sheet }: { sheet: ExerciseSheet }) {
  return (
    <div data-testid="ficha-ejercicio">
      <ExerciseFigures sheet={sheet} />
      <p style={{ margin: "8px 0 4px" }}><strong>Prepara:</strong> {sheet.setup}</p>
      <ul style={{ margin: "4px 0", paddingLeft: 20 }}>{sheet.cues.map((c) => <li key={c}>{c}</li>)}</ul>
      <p style={{ margin: "8px 0 4px" }}><strong>Cuida:</strong> {sheet.mistakes.join(" · ")}</p>
      <p className="hint" style={{ margin: "4px 0 0" }}>Se siente: {sheet.feel}</p>
    </div>
  );
}
