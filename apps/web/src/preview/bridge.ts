export const PREVIEW = true as boolean;
export { previewFetch } from "./fetch";
/** El servidor de la vista previa (y PGlite) se carga en un trozo aparte, después de pintar la pantalla de inicio. */
export const resetPreview = async (): Promise<void> => (await import("./server")).resetPreview();
export { testModeOn, setTestMode } from "./test-mode";
