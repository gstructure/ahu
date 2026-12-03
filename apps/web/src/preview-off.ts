// Versión de PRODUCCIÓN del puente con la vista previa: no hace nada y no arrastra el servidor del navegador al paquete.
// La vista previa (VITE_PREVIEW=1) sustituye este módulo por src/preview/bridge.ts (ver vite.config.ts).
export const PREVIEW = false as boolean;
export const previewFetch: ((url: string, init?: RequestInit) => Promise<Response>) | undefined = undefined;
export const resetPreview: (() => Promise<void>) | undefined = undefined;
export const testModeOn: (() => boolean) | undefined = undefined;
export const setTestMode: ((on: boolean) => void) | undefined = undefined;
