import { PILOT_OWNER } from "./safety";

/**
 * Texto completo del aviso de participación (versión vigente en el servidor: CONSENT_TEXT_VERSION).
 * El servidor lo entrega en /consent-text; la web no guarda una copia propia.
 * Pendiente: aprobación del responsable del piloto del texto definitivo (encargo v5 §5).
 */
export const CONSENT_TEXT: readonly string[] = [
  "Ahú ofrece orientación de bienestar y ejercicio apoyada por IA. No presta diagnóstico, tratamiento médico ni rehabilitación, y no sustituye una valoración profesional. La evaluación se basa en lo que nos cuentas; no incluye examen físico ni supervisión presencial.",
  "Hacer ejercicio implica riesgos, incluidas lesiones, incluso con precauciones. No podemos garantizar resultados ni ausencia de lesiones. Informa con exactitud y actualiza dolor, lesiones, síntomas o restricciones; no ignores indicaciones de un profesional.",
  "Detén la actividad si aparece dolor o un síntoma preocupante. Si hay peligro inmediato, busca atención urgente; Ahú no es un servicio de emergencias ni vigila tu estado en tiempo real.",
  "Puedes detenerte, consultar dudas o no iniciar el programa. Este aviso no elimina tus derechos ni excluye responsabilidades que correspondan conforme a la ley.",
  `Ahú es un producto de MOAI (SUCOSTRUCT S.A.S. B.I.C.). Responsable del piloto: ${PILOT_OWNER.name}, ${PILOT_OWNER.role}. Soporte e incidentes: ${PILOT_OWNER.email}. Este Alfa no ofrece respuesta en tiempo real.`,
];
