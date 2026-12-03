/**
 * «Se me complicó el día»: complicaciones comunes con una salida de un toque. Determinista: cada chip lleva a una acción real de la app;
 * nada reductivo (ni siquiera fuera de D10) y nada de compensar.
 */
export type LifeEventType = "tarde" | "sin_gym" | "calle" | "social" | "sin_ganas" | "descanso";
export const LIFE_EVENT_TYPES: readonly LifeEventType[] = ["tarde", "sin_gym", "calle", "social", "sin_ganas", "descanso"];
export const LIFE_EVENT_LABEL: Record<LifeEventType, string> = { tarde: "Salí tarde", sin_gym: "No hay gimnasio", calle: "Comí en la calle", social: "Fin de semana social", sin_ganas: "Estoy sin ganas", descanso: "Necesito descansar" };

export interface LifeAction {
  type: LifeEventType;
  /** Qué hace la app: sesión de 15 min, variante en casa, atajo a un plato, o descansar. */
  kind: "minimal_session" | "home_session" | "dish_shortcut" | "rest";
  /** Ruta de la app a la que lleva el botón. */
  to: string;
  cta: string;
  /** Una línea del coach (voz de Ahú, sin culpa). */
  line: string;
  /** «Cuenta como día cumplido» cuando corresponde. */
  countsAsDay: boolean;
  /** Segunda salida opcional (p. ej. «hoy cuenta como descanso»). */
  alt?: { kind: "rest"; cta: string; line: string };
}
export interface LifeContext { minimalSessionEnabled: boolean; hasSessionToday: boolean }

const REST_ALT = { kind: "rest" as const, cta: "Hoy cuenta como descanso", line: "Descansar también es parte del plan. Cuenta como día cumplido." };

export function lifeAction(type: LifeEventType, ctx: LifeContext): LifeAction {
  switch (type) {
    case "tarde":
      return ctx.minimalSessionEnabled
        ? { type, kind: "minimal_session", to: "/sesion?min=1", cta: "Hacer la versión de 15 minutos", line: "Pasa. Con 15 minutos ya cuentas el día: dos ejercicios y listo.", countsAsDay: true, alt: REST_ALT }
        : { type, kind: "rest", to: "/", cta: "Hoy cuenta como descanso", line: "Pasa. Hoy descansas y mañana seguimos con tu plan normal.", countsAsDay: true };
    case "sin_gym":
      return { type, kind: "home_session", to: "/sesion?casa=1", cta: "Entrenar en casa", line: "Sin gimnasio, hoy hacemos la sesión en casa con mancuernas o tu peso corporal.", countsAsDay: true, alt: REST_ALT };
    case "calle":
      return { type, kind: "dish_shortcut", to: "/comer?plato=ejecutivo", cta: "Registrar el plato más parecido", line: "Comer en la calle es parte de la vida. Elige el plato que más se parezca y listo.", countsAsDay: false };
    case "social":
      return { type, kind: "dish_shortcut", to: "/comer?plato=parrillada", cta: "Registrar lo del fin de semana", line: "El fin de semana fue fin de semana. Registra lo que quieras y el lunes seguimos, normal.", countsAsDay: false };
    case "descanso":
      return { type, kind: "rest", to: "/", cta: "Entendido", line: "Descansar también es parte del plan. Hoy cuenta como descanso y tu entreno pasa al siguiente día libre.", countsAsDay: true };
    case "sin_ganas":
      return { type, kind: "minimal_session", to: ctx.minimalSessionEnabled ? "/sesion?min=1" : "/", cta: ctx.minimalSessionEnabled ? "Probar 15 minutos" : "Hoy cuenta como descanso", line: "Sin ganas también pasa. Prueba 15 minutos; si no se da, hoy descansas y no pasa nada.", countsAsDay: true, alt: REST_ALT };
  }
}
