/**
 * Sustituto de `node:crypto` SOLO para la vista previa del navegador (el servidor real usa el de Node).
 * Implementa lo que usa la API: createHash("sha256"), randomBytes, timingSafeEqual.
 */
const primes = (n: number): number[] => { const p: number[] = []; for (let c = 2; p.length < n; c++) if (p.every((q) => c % q !== 0)) p.push(c); return p; };
const frac32 = (x: number) => Math.floor((x - Math.floor(x)) * 2 ** 32) >>> 0;
const K = Uint32Array.from(primes(64).map((p) => frac32(Math.cbrt(p))));
const H0 = Uint32Array.from(primes(8).map((p) => frac32(Math.sqrt(p))));
const rotr = (x: number, n: number) => ((x >>> n) | (x << (32 - n))) >>> 0;

export function sha256(msg: Uint8Array): Uint8Array {
  const l = msg.length;
  const padded = new Uint8Array(((l + 9 + 63) >> 6) << 6);
  padded.set(msg); padded[l] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, Math.floor((l * 8) / 2 ** 32)); dv.setUint32(padded.length - 4, (l * 8) >>> 0);
  const h = Uint32Array.from(H0); const w = new Uint32Array(64);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15]!, 7) ^ rotr(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3);
      const s1 = rotr(w[i - 2]!, 17) ^ rotr(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h as unknown as [number, number, number, number, number, number, number, number];
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25); const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i]! + w[i]!) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22); const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    [a, b, c, d, e, f, g, hh].forEach((v, i) => { h[i] = (h[i]! + v) >>> 0; });
  }
  const out = new Uint8Array(32); const odv = new DataView(out.buffer);
  h.forEach((v, i) => odv.setUint32(i * 4, v));
  return out;
}

const enc = new TextEncoder();
const toHex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
const toB64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const toB64Url = (b: Uint8Array) => toB64(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fmt = (b: Uint8Array, e?: string): string => (e === "hex" ? toHex(b) : e === "base64url" ? toB64Url(b) : toB64(b));

export function createHash(alg: string) {
  if (alg !== "sha256") throw new Error(`createHash(${alg}) no está disponible en la vista previa`);
  const parts: Uint8Array[] = [];
  const self = {
    update(d: string | Uint8Array) { parts.push(typeof d === "string" ? enc.encode(d) : d); return self; },
    digest(e?: string): string | Uint8Array {
      const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0;
      for (const p of parts) { all.set(p, o); o += p.length; }
      const out = sha256(all);
      return e ? fmt(out, e) : out;
    },
  };
  return self;
}
export function randomBytes(n: number) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Object.assign(b, { toString: (e?: string) => (e === "hex" ? toHex(b) : e === "base64url" ? toB64Url(b) : toB64(b)) });
}
export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a[i]! ^ b[i]!;
  return r === 0;
}
