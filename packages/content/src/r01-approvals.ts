/**
 * Respuestas del Revisor externo R-01 al paquete final (`docs/fuentes/para_R01/paquete_final.md`).
 * Lo reescribe `pnpm r01:aplicar <archivo>` a partir de las marcas «Aprobado» del paquete devuelto; no se edita a mano.
 * Claves: `seg:<clave del texto de seguridad>` (aprueba su última versión) y `ej:<AHU-Exx>` (aprueba la ficha y sus dibujos).
 */
export interface R01Approval { reviewedAt: string }
export const R01_APPROVALS: Readonly<Record<string, R01Approval>> = {
};
