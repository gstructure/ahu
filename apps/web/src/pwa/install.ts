import { useEffect, useState, useSyncExternalStore } from "react";
import { PREVIEW } from "@ahu-preview";
import { api } from "../api";

/** Cuándo se puede invitar a instalar la app: nunca si ya está instalada; «Ahora no» = 14 días de silencio y como máximo 3 veces en total. */
export const COOLDOWN_DAYS = 14;
export const MAX_DISMISSALS = 3;
export interface InviteState { dismissals: number; lastDismissAt: string | null }
export const EMPTY_INVITE: InviteState = { dismissals: 0, lastDismissAt: null };

export function inviteAllowed(s: InviteState, now: Date, standalone: boolean): boolean {
  if (standalone) return false;
  if (s.dismissals >= MAX_DISMISSALS) return false;
  if (!s.lastDismissAt) return true;
  return now.getTime() - new Date(s.lastDismissAt).getTime() >= COOLDOWN_DAYS * 86_400_000;
}

export type Platform = "ios" | "android" | "other";
export const platformOf = (ua: string, maxTouchPoints = 0): Platform => {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1)) return "ios"; // iPad con «sitio de escritorio» también
  if (/Android/i.test(ua)) return "android";
  return "other";
};

export const isStandalone = (): boolean => {
  try { return window.matchMedia?.("(display-mode: standalone)").matches === true || (navigator as unknown as { standalone?: boolean }).standalone === true; } catch { return false; }
};

const KEY = "ahu.install";
export const readInvite = (): InviteState => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); return v && typeof v.dismissals === "number" ? { dismissals: v.dismissals, lastDismissAt: typeof v.lastDismissAt === "string" ? v.lastDismissAt : null } : EMPTY_INVITE; } catch { return EMPTY_INVITE; } };
const writeInvite = (s: InviteState) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin almacenamiento: la invitación queda solo por esta visita */ } };

// ---- evento de Chrome/Android: se captura una vez, al arrancar ----
interface DeferredPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
let deferred: DeferredPrompt | null = null; const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const send = (name: "install_prompt_shown" | "install_accepted" | "app_opened_standalone") => { api("/events", { method: "POST", body: { name } }).catch(() => undefined); };

/** Se llama una vez al arrancar: guarda el aviso del sistema, escucha la instalación y, si la app se abrió instalada, lo cuenta (sin datos personales). */
export function startInstallWatch(): void {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as DeferredPrompt; notify(); });
  window.addEventListener("appinstalled", () => { deferred = null; send("install_accepted"); notify(); });
  if (isStandalone()) {
    send("app_opened_standalone");
    // Que el sistema no borre los datos de la vista previa (viven en este navegador/app).
    if (PREVIEW) navigator.storage?.persist?.().catch(() => undefined);
  }
}

export function useInstall() {
  const sub = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
  const hasPrompt = useSyncExternalStore(sub, () => deferred !== null, () => false);
  const [invite, setInvite] = useState<InviteState>(readInvite);
  const [standalone] = useState(isStandalone);
  const platform = platformOf(navigator.userAgent, navigator.maxTouchPoints);
  const canInstall = !standalone && (hasPrompt || platform === "ios"); // en otros navegadores no hay botón del sistema: se explica el menú
  const dismiss = () => { const n: InviteState = { dismissals: invite.dismissals + 1, lastDismissAt: new Date().toISOString() }; writeInvite(n); setInvite(n); };
  /** Android/Chrome: abre el diálogo del sistema. iPhone y otros: quien llama muestra los pasos. */
  const install = async (): Promise<"accepted" | "dismissed" | "steps"> => {
    if (!deferred) return "steps";
    const p = deferred; deferred = null; notify();
    await p.prompt(); const r = await p.userChoice;
    if (r.outcome === "accepted") send("install_accepted"); else dismiss();
    return r.outcome;
  };
  return { standalone, platform, canInstall, hasPrompt, invite, allowed: canInstall && inviteAllowed(invite, new Date(), standalone), install, dismiss, markShown: () => { try { if (sessionStorage.getItem("ahu.install.shown")) return; sessionStorage.setItem("ahu.install.shown", "1"); } catch { /* */ } send("install_prompt_shown"); } };
}

/** ¿Hay conexión? (la pantalla «sin conexión» solo se usa con servidor real). */
export function useOnline(): boolean {
  const [on, setOn] = useState(() => navigator.onLine);
  useEffect(() => { const a = () => setOn(true), b = () => setOn(false); window.addEventListener("online", a); window.addEventListener("offline", b); return () => { window.removeEventListener("online", a); window.removeEventListener("offline", b); }; }, []);
  return on;
}
