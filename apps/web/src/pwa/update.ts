import { useSyncExternalStore } from "react";

/** Service worker: solo en la versión publicada (no en desarrollo). Avisa cuando hay versión nueva; nunca recarga solo. */
let needRefresh = false; let applyUpdate: ((reload?: boolean) => Promise<void>) | null = null; const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());

export async function startServiceWorker(): Promise<void> {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  try {
    const { registerSW } = await import("virtual:pwa-register");
    applyUpdate = registerSW({ immediate: true, onNeedRefresh() { needRefresh = true; emit(); } });
  } catch { /* sin service worker la app funciona igual, solo sin modo sin conexión */ }
}

export function useUpdate() {
  const need = useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => needRefresh, () => false);
  return { need, update: () => { void applyUpdate?.(true); } };
}
