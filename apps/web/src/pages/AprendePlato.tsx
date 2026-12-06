import { useState } from "react";
import { HAND_REFERENCE, HAND_SCALE_NOTE } from "@ahu/content";
import { useFoodProfile } from "./FoodGuide";

type Tab = "mano" | "macros" | "calorias";
type Part = "pro" | "car" | "veg" | "fat";

// Textos y cifras de «Aprende a armar tu plato» (diseño v7.2). Las cifras de Macros y Calorías son de referencia para un plato normal: pending R-01 (REVISION_NUTRICION.md).
const P: Record<Part, { hand: string; color: string; mano: string; macros: string; kcal: string; tag: string; title: string; body: string; ex: string }> = {
  pro: { hand: "Palma", color: "#FF8FAE", mano: "1 palma", macros: `≈ ${HAND_REFERENCE.palma.g} g`, kcal: `≈ ${HAND_REFERENCE.palma.kcal}`, tag: "UN CUARTO · PROTEÍNA", title: "Una palma de proteína", body: "Del tamaño y grosor de la palma de tu mano, sin los dedos. Te ayuda a mantener el músculo mientras entrenas.", ex: "Pollo, carne, pescado, huevo, menestra." },
  car: { hand: "Puño", color: "#FFB547", mano: "1 puño", macros: `≈ ${HAND_REFERENCE.puño.g} g`, kcal: `≈ ${HAND_REFERENCE.puño.kcal}`, tag: "UN CUARTO · CARBOHIDRATO", title: "Un puño de carbohidrato", body: "Lo que cabe en tu puño cerrado. Es la energía para entrenar. No se elimina: se mide.", ex: "Arroz, papa, yuca, maduro, verde, pan." },
  veg: { hand: "Mano abierta", color: "#7CC6A0", mano: "Mitad", macros: "Fibra", kcal: `≈ ${HAND_REFERENCE.vegetales.kcal}`, tag: "LA MITAD · VEGETALES", title: "Medio plato de vegetales", body: "Llena la mitad del plato. Casi no suman energía y te dejan lleno más tiempo.", ex: "Ensalada, curtido, brócoli, vainita, tomate." },
  fat: { hand: "Pulgar", color: "#8FA7FF", mano: "1 pulgar", macros: `≈ ${HAND_REFERENCE.pulgar.g} g`, kcal: `≈ ${HAND_REFERENCE.pulgar.kcal}`, tag: "UN TOQUE · GRASA", title: "Un pulgar de grasa", body: "Del tamaño de tu dedo pulgar. Da sabor y es necesaria, pero suma rápido.", ex: "Aceite, aguacate, maní, queso." },
};
const ORDER: Part[] = ["pro", "car", "veg", "fat"];
const TABS: [Tab, string][] = [["mano", "Mano"], ["macros", "Macros"], ["calorias", "Calorías"]];

/** «Tu plato, con tu mano»: el plato de referencia que se toca. Sustituye a la guía de tres pasos. Con D10 o sin cifras solo existe la vista Mano. */
export default function AprendePlato({ onBack }: { onBack: () => void }) {
  const profile = useFoodProfile();
  const [tab, setTab] = useState<Tab>("mano");
  const [part, setPart] = useState<Part>("pro");
  const onlyHand = profile.data?.protected ?? true; // hasta saber si hay protección, solo la mano (nunca se muestra Macros/Calorías por un instante)
  const t: Tab = onlyHand ? "mano" : tab;
  const lab = (k: Part) => t === "mano" ? P[k].mano : t === "macros" ? P[k].macros : P[k].kcal;
  const op = (k: Part) => (part === k ? 1 : 0.35);
  const cur = P[part];
  const extra = t === "macros" ? " Los gramos son de referencia para un plato normal." : t === "calorias" ? " Las calorías son de referencia para un plato normal." : "";
  return (
    <main className="shell aprende" data-testid="aprende-plato">
      <div className="aprende-cab">
        <button type="button" className="armar-back" aria-label="Volver" onClick={onBack}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <h1>Tu plato, con tu mano</h1>
      </div>
      {!onlyHand && (
        <div className="aprende-tabs" role="group" aria-label="Cómo mirar tu plato">
          {TABS.map(([id, label]) => <button key={id} type="button" aria-pressed={t === id} onClick={() => setTab(id)}>{label}</button>)}
        </div>
      )}
      <div className="aprende-plato">
        <svg width="250" height="250" viewBox="0 0 250 250" role="img" aria-label="Plato dividido: mitad vegetales, un cuarto proteína, un cuarto carbohidrato">
          <circle cx="125" cy="125" r="122" fill="#F2F0EA" />
          <circle cx="125" cy="125" r="104" fill="#FFFFFF" />
          <path d="M125 125 L125 21 A104 104 0 0 0 125 229 Z" fill="#7CC6A0" opacity={op("veg")} />
          <path d="M125 125 L125 21 A104 104 0 0 1 229 125 Z" fill="#FF8FAE" opacity={op("pro")} />
          <path d="M125 125 L229 125 A104 104 0 0 1 125 229 Z" fill="#FFB547" opacity={op("car")} />
          <circle cx="206" cy="206" r="26" fill="#8FA7FF" opacity={op("fat")} />
        </svg>
        <span className="lb" style={{ left: 30, top: 114, width: 84 }}>{lab("veg")}</span>
        <span className="lb" style={{ left: 130, top: 66, width: 84 }}>{lab("pro")}</span>
        <span className="lb" style={{ left: 130, top: 158, width: 84 }}>{lab("car")}</span>
        <span className="lb fat" style={{ left: 176, top: 198, width: 60 }}>{t === "mano" ? "Pulgar" : lab("fat")}</span>
      </div>
      <div className="aprende-partes" role="group" aria-label="Partes del plato">
        {ORDER.map((k) => (
          <button key={k} type="button" aria-pressed={part === k} className={part === k ? "on" : ""} onClick={() => setPart(k)}>
            <span className="dot" style={{ background: P[k].color }} aria-hidden="true" /><span>{P[k].hand}</span>
          </button>
        ))}
      </div>
      <section className="aprende-card" data-testid="aprende-card" aria-live="polite">
        <p className="tag" style={{ color: cur.color }}>{cur.tag}</p>
        <h2>{cur.title}</h2>
        <p className="body">{cur.body + extra}</p>
        <p className="ex">{cur.ex}</p>
      </section>
      <p className="aprende-nota" data-testid="aprende-nota">{HAND_SCALE_NOTE}</p>
    </main>
  );
}
