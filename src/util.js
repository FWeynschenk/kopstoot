export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t);
export const TAU = Math.PI * 2;
export const wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const pick = (list, r = Math.random) => list[Math.floor(r() * list.length)];
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Smooth noise in one dimension, about -1 to 1. Used for every drunken wobble.
export const wob = (t, s = 0) => (Math.sin(t * 1.13 + s * 7.1) + Math.sin(t * .71 + s * 3.7) * .8 + Math.sin(t * 2.31 + s * 1.9) * .45) / 2.25;
export const shuffle = (list, r = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
