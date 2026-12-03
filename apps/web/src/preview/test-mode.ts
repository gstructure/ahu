/** Modo de prueba (rotulado en «Acerca de esta prueba»): deja revisar la semana cualquier día. Apagado en la vista previa normal. */
const KEY = "ahu.preview.testmode";
export const testModeOn = (): boolean => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
export function setTestMode(on: boolean): void { try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* sin almacenamiento */ } }
