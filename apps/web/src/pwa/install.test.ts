import { describe, expect, it } from "vitest";
import { EMPTY_INVITE, inviteAllowed, platformOf } from "./install";

const day = (n: number) => new Date(Date.UTC(2026, 11, 3) + n * 86_400_000);
describe("invitación a instalar", () => {
  it("nunca aparece si la app ya está instalada", () => { expect(inviteAllowed(EMPTY_INVITE, day(0), true)).toBe(false); });
  it("la primera vez sí", () => { expect(inviteAllowed(EMPTY_INVITE, day(0), false)).toBe(true); });
  it("«Ahora no»: no vuelve en 14 días y luego sí", () => {
    const s = { dismissals: 1, lastDismissAt: day(0).toISOString() };
    expect(inviteAllowed(s, day(1), false)).toBe(false); expect(inviteAllowed(s, day(13), false)).toBe(false);
    expect(inviteAllowed(s, day(14), false)).toBe(true);
  });
  it("como máximo tres veces en total", () => {
    expect(inviteAllowed({ dismissals: 2, lastDismissAt: day(0).toISOString() }, day(30), false)).toBe(true);
    expect(inviteAllowed({ dismissals: 3, lastDismissAt: day(0).toISOString() }, day(400), false)).toBe(false);
  });
});
describe("plataforma", () => {
  it("reconoce iPhone, iPad (incluso en modo escritorio) y Android", () => {
    expect(platformOf("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Safari")).toBe("ios");
    expect(platformOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit Safari", 5)).toBe("ios");
    expect(platformOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit Safari", 0)).toBe("other");
    expect(platformOf("Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile")).toBe("android");
  });
});
