/** Textos ligados a códigos de decisión del motor. El texto solo describe la decisión; no la toma. */
import type { PlannedEx, Selection } from "./api";

export { CONSENT_TEXT } from "@ahu/content";

export const NO_EQUIPMENT_NOTICE = "Con el equipo que marcaste no alcanza para armar la fuerza completa.";

export function doseText(d: PlannedEx["dose"]): string {
  return `${d.sets} ${d.sets === 1 ? "serie" : "series"} de ${d.repMin}–${d.repMax} repeticiones`;
}
export function restText(r: [number, number]): string {
  const f = (s: number) => (s >= 60 ? `${Math.round(s / 60)} min` : `${s} s`);
  return `Descanso: ${f(r[0])}–${f(r[1])}, o el que necesites`;
}
export const stageText = (s: "A0" | "A1" | "I1") => (s === "A0" ? "Técnica primero" : s === "A1" ? "Consolidación" : "Intermedio");

/** Explicación por código de razón (plantilla; el coach con IA llegará después, sobre las mismas decisiones). */
export function reasonText(code: string): string {
  const pattern = code.replace(/^SLOT_[AB]_/, "");
  const map: Record<string, string> = {
    KNEE: "Un movimiento de piernas compatible con tu equipo y lo que ya conoces.",
    HIP: "Un movimiento de cadera; solo aparece si ya lo conoces y tienes el equipo.",
    PUSH: "Un empuje con el equipo que tienes disponible.",
    PULL: "Una tracción con el equipo que tienes disponible.",
    CALF: "Un complemento de pantorrillas con apoyo estable.",
    ARMS: "Un complemento de brazos, opcional según tu tiempo.",
    SHOULDER: "Un complemento de hombros para equilibrar el empuje.",
    CORE: "Un ejercicio de core sin carga, para sostener todo lo demás.",
  };
  return map[pattern] ?? "Elegido según tu equipo, tu tiempo y lo que contaste.";
}

export interface Notice { title: string; body: string; urgent?: boolean }

/** Mensaje humano para cada ruta retenida. Nunca "apto médicamente" ni "sin riesgo". */
export function heldNotice(sel: Selection): Notice {
  const r = sel.screening.route;
  if (sel.status === "not_covered") {
    return sel.reason === "NO_EQUIPMENT_STRENGTH"
      ? { title: "Revisemos tu equipo", body: `${NO_EQUIPMENT_NOTICE} Cuéntame qué tienes a mano y lo ajustamos; mientras tanto puedes seguir con lo demás de la app.` }
      : { title: "Revisemos tu equipo", body: "Con lo que tienes disponible no alcanza para una sesión completa y segura. Cuéntame qué equipo hay a tu alcance y lo ajustamos." };
  }
  switch (r) {
    case "E2": return { title: "Nos faltan algunos datos", body: "Para proponerte un plan necesitamos completar las respuestas pendientes. Puedes corregirlas o completarlas ahora; lo ya contestado se conserva." };
    case "E3": if (sel.screening.codes.some((c) => c === "CURRENT_PAIN" || c === "ACTIVE_INJURY") && !sel.screening.codes.some((c) => c === "SYMPTOMS_REPORTED" || c === "CONDITION_OR_RESTRICTION")) return { title: "Con ese dolor, primero que lo vea un profesional", body: "Un dolor punzante, de articulación, con hinchazón, que empeora o una lesión sin alta merece una valoración antes de armarte un programa. No es un «no» para siempre: cuando lo hayan visto, o si el dolor cambia, revisa tus respuestas y armamos tu plan. Mientras tanto puedes contarle al coach cómo vas." };
      return { title: "Antes de entrenar, conviene una valoración", body: "Por lo que nos contaste, no te asignamos un programa automático. Te sugerimos consultar con un profesional de la salud o del ejercicio que conozca tu caso. Aceptar el aviso no cambia esto." };
    case "E4": return { title: "Busca atención urgente", body: "Lo que describes necesita atención ahora. Acude a un servicio de urgencias o pide a alguien que te acompañe. Ahú no puede evaluar ni atender esta situación.", urgent: true };
    case "E5": return { title: "Por ahora estás fuera del alcance del piloto", body: "El piloto cubre adultos con un catálogo general. Tu situación necesita una programación específica que no ofrecemos, y no vamos a simular una." };
    default: return { title: "Plan en pausa", body: "Necesitamos revisar algo antes de proponerte un plan." };
  }
}

export const MISSING_LABELS: Record<string, string> = {
  ageYears: "Tu edad", pregnancyOrPostpartum: "Embarazo, posparto o lactancia", concerningSymptoms: "Síntomas con el esfuerzo",
  knownConditionOrProfessionalRestriction: "Condiciones o indicaciones profesionales", currentPain: "Dolor actual",
  pastInjuryStatus: "Lesiones previas", experience: "Experiencia reciente", place: "Dónde entrenas",
  daysPerWeek: "Días por semana", minutes: "Minutos por sesión",
};
