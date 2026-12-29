// A body is sixteen points held together by sticks. While somebody is awake, muscles pull every point towards the
// pose they want to be in. Out cold there are no muscles, and what remains is weight, sticks and the pavement.
import { clamp, lerp, ease, wob, TAU } from './util.js';

export const PE = 0, CH = 1, NK = 2, HD = 3, SL = 4, EL = 5, HL = 6, SR = 7, ER = 8, HR = 9, JL = 10, KL = 11, FL = 12, JR = 13, KR = 14, FR = 15, N = 16;
export const PART = { hl: HL, hr: HR, el: EL, er: ER, fl: FL, fr: FR, kl: KL, kr: KR, hd: HD };
export const RAD = [.14, .15, .08, .115, .09, .06, .06, .09, .06, .06, .1, .07, .06, .1, .07, .06];
const WEIGHT = [1, 1, 1.4, 1.1, 1.6, 2.4, 3, 1.6, 2.4, 3, 1.3, 1.8, 2.4, 1.3, 1.8, 2.4]; // inverse mass

// ---- Poses ------------------------------------------------------------------------------------------------------
// One flat list of numbers, so blending is one loop.
const KEYS = { hl: 0, hr: 3, fl: 6, fr: 9, px: 12, ph: 13, pz: 14, tw: 15, bf: 16, bs: 17, ht: 18, nod: 19 }, PN = 20;
const FOOT = -9; // a foot at this height stays where it was put down
export function pose(o, base) {
  const p = base ? base.slice() : new Float32Array(PN); if (!base) { p[7] = FOOT; p[10] = FOOT; }
  for (const k in o) if (k in KEYS) { const v = o[k]; if (Array.isArray(v)) for (let i = 0; i < 3; i++) p[KEYS[k] + i] = v[i]; else p[KEYS[k]] = v; }
  return p;
}
const swap3 = (p, a, b) => { for (let i = 0; i < 3; i++) { const t = p[a + i]; p[a + i] = p[b + i]; p[b + i] = t; } p[a] *= -1; p[b] *= -1; };
export function mirror(p) { p = p.slice(); swap3(p, 0, 3); swap3(p, 6, 9); p[12] *= -1; p[15] *= -1; p[17] *= -1; p[18] *= -1; return p; }
export const flipLimb = k => k === 'hd' ? k : k[0] + (k[1] === 'l' ? 'r' : 'l');
export function mix(out, a, b, t) {
  for (let i = 0; i < PN; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  for (const f of [7, 10]) { const A = a[f] === FOOT, B = b[f] === FOOT; if (A && B) out[f] = FOOT; else if (A || B) { // lifting or landing a planted foot
    const s = A ? b : a, w = A ? t : 1 - t; out[f - 1] = s[f - 1]; out[f + 1] = s[f + 1] * w; out[f] = w < .02 ? FOOT : s[f] * w; } }
  return out;
}

// Middle joint of a limb with lengths a and b between two points, bending towards the pole. Pulls the end into reach.
function joint(T, i0, i1, i2, a, b, px, py, pz) {
  let dx = T[i2] - T[i0], dy = T[i2 + 1] - T[i0 + 1], dz = T[i2 + 2] - T[i0 + 2], d = Math.hypot(dx, dy, dz) || 1e-6; const max = (a + b) * .995;
  dx /= d; dy /= d; dz /= d; if (d > max) { d = max; T[i2] = T[i0] + dx * d; T[i2 + 1] = T[i0 + 1] + dy * d; T[i2 + 2] = T[i0 + 2] + dz * d; } if (d < .12) d = .12;
  const u = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - u * u)), k = px * dx + py * dy + pz * dz; px -= dx * k; py -= dy * k; pz -= dz * k; const l = Math.hypot(px, py, pz) || 1;
  T[i1] = T[i0] + dx * u + px / l * h; T[i1 + 1] = T[i0 + 1] + dy * u + py / l * h; T[i1 + 2] = T[i0 + 2] + dz * u + pz / l * h;
}

export class Body {
  constructor(look) {
    const s = this.s = look.h, w = this.w = lerp(1, look.w, .7);
    this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.t = new Float32Array(N * 3); this.o = new Float32Array(N * 3);
    this.d = { spine: .43 * s, neck: .17 * s, head: .17 * s, shw: .19 * w, shy: .065 * s, arm: .29 * s, fore: .3 * s, hip: .095 * w, thigh: .45 * s, shin: .45 * s, stand: .93 * s };
    const D = this.d, c = this.c = [], add = (a, b, l, k = 1) => c.push(a * 3, b * 3, l, k, 0), keep = (a, b, l) => c.push(a * 3, b * 3, l, 1, 1), hy = (a, b) => Math.hypot(a, b);
    add(PE, CH, D.spine); add(CH, NK, D.neck); add(NK, HD, D.head); add(CH, HD, D.neck + D.head - .02, .25);
    for (const [S, E, H, J, K, F] of [[SL, EL, HL, JL, KL, FL], [SR, ER, HR, JR, KR, FR]]) {
      add(CH, S, hy(D.shw, D.shy)); add(NK, S, hy(D.shw, D.neck - D.shy)); add(S, E, D.arm); add(E, H, D.fore); add(PE, J, D.hip); add(J, K, D.thigh); add(K, F, D.shin); add(CH, J, hy(D.spine, D.hip), .5);
      keep(H, S, .16); keep(F, J, .3); keep(HD, S, .2); keep(H, CH, .2); keep(K, CH, .34); keep(E, PE, .24); keep(H, HD, .17);
    }
    add(SL, SR, D.shw * 2); add(JL, JR, D.hip * 2); keep(SL, JR, D.spine * .9); keep(SR, JL, D.spine * .9); keep(HD, PE, D.spine + .2); keep(KL, KR, .16); keep(FL, FR, .13);
    this.touch = []; this.wet = false; // what the points ran into this step
  }

  // Works out where every point wants to be. f: x z y yaw lean, feet; aim = [index, x, y, z, weight]
  want(q, f, aim) {
    const T = this.t, D = this.d, yaw = f.yaw + (f.spin || 0), sy = Math.sin(yaw), cy = Math.cos(yaw), y0 = f.y, set = (i, x, y, z) => { i *= 3; T[i] = x; T[i + 1] = y; T[i + 2] = z; };
    // pelvis: right is (-cos, sin), forward is (sin, cos)
    const lx = f.lx, lz = f.lz, ph = D.stand + q[13] * this.s, px = f.x - cy * q[12] + sy * q[14] + lx * ph * .55, pz = f.z + sy * q[12] + cy * q[14] + lz * ph * .55, py = y0 + ph - (lx * lx + lz * lz) * .5;
    set(PE, px, py, pz);
    const hy = yaw + q[18], hs = Math.sin(hy), hc = Math.cos(hy); set(JL, px + hc * D.hip, py - .02, pz - hs * D.hip); set(JR, px - hc * D.hip, py - .02, pz + hs * D.hip);
    // spine: bend forward and sideways, plus the lean of the whole body
    const sb = Math.sin(q[16]), cb = Math.cos(q[16]), ss = Math.sin(q[17]); let ux = sy * sb - cy * ss + lx * .5, uy = cb, uz = cy * sb + sy * ss + lz * .5, l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l;
    const tx = yaw + q[15]; let fx = Math.sin(tx), fy = 0, fz = Math.cos(tx); const k = fx * ux + fz * uz; fx -= ux * k; fy -= uy * k; fz -= uz * k; l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l;
    const rx = fy * uz - fz * uy, ry = fz * ux - fx * uz, rz = fx * uy - fy * ux; // right = forward x up
    const cx = px + ux * D.spine, chy = py + uy * D.spine, cz = pz + uz * D.spine; set(CH, cx, chy, cz);
    const nx = cx + ux * D.neck, ny = chy + uy * D.neck, nz = cz + uz * D.neck; set(NK, nx, ny, nz);
    const hf = .22 + q[19] * 4, hu = 1; l = Math.hypot(ux * hu + fx * hf, uy * hu + .35 + fy * hf, uz * hu + fz * hf); set(HD, nx + (ux * hu + fx * hf) / l * D.head, ny + (uy * hu + .35 + fy * hf) / l * D.head, nz + (uz * hu + fz * hf) / l * D.head);
    for (const [S, H, side, a] of [[SL, HL, -1, 0], [SR, HR, 1, 3]]) {
      set(S, cx + ux * D.shy + rx * D.shw * side, chy + uy * D.shy + ry * D.shw * side, cz + uz * D.shy + rz * D.shw * side);
      set(H, cx + rx * q[a] + ux * q[a + 1] + fx * q[a + 2], chy + ry * q[a] + uy * q[a + 1] + fy * q[a + 2], cz + rz * q[a] + uz * q[a + 1] + fz * q[a + 2]);
    }
    for (const [F, side, a] of [[FL, 0, 6], [FR, 1, 9]]) if (q[a + 1] === FOOT) { const s = f.feet[side]; set(F, s.x, s.y + .06, s.z); } else set(F, f.x - cy * q[a] + sy * q[a + 2], y0 + .06 + q[a + 1] * this.s, f.z + sy * q[a] + cy * q[a + 2]);
    if (aim && aim[4] > 0) {
      const i = aim[0] * 3, w = aim[4]; T[i] = lerp(T[i], aim[1], w); T[i + 1] = lerp(T[i + 1], aim[2], w); T[i + 2] = lerp(T[i + 2], aim[3], w);
      if (aim[0] === EL || aim[0] === ER) { const h = aim[0] === EL ? HL : HR; joint(T, (aim[0] - 1) * 3, i, h * 3, D.arm, D.fore, rx * (aim[0] === EL ? -1 : 1), .1, rz * (aim[0] === EL ? -1 : 1)); }
    }
    for (const [S, E, H, side] of [[SL, EL, HL, -1], [SR, ER, HR, 1]]) joint(T, S * 3, E * 3, H * 3, D.arm, D.fore, rx * side * .42 - ux - fx * .2, ry * side * .42 - uy, rz * side * .42 - uz - fz * .2);
    const kf = [Math.sin(hy), Math.cos(hy)];
    for (const [J, K, F, side] of [[JL, KL, FL, 1], [JR, KR, FR, -1]]) joint(T, J * 3, K * 3, F * 3, D.thigh, D.shin, kf[0] + hc * side * .35, .15, kf[1] - hs * side * .35);
    this.f = [fx, fy, fz];
  }
  snap() { this.p.set(this.t); this.v.fill(0); }

  // One physics step. m: how awake the muscles are (1 standing, 0 out cold). quick: index of the limb that strikes.
  step(dt, m, L, quick = -1, hold = 0) {
    const { p, v, t, o, c } = this, g = 9.81 * (1 - clamp(m * 1.6)); this.touch.length = 0;
    for (let i = 0; i < N; i++) {
      const j = i * 3; o[j] = p[j]; o[j + 1] = p[j + 1]; o[j + 2] = p[j + 2]; v[j + 1] -= g * dt;
      if (m > 0) {
        const k = m * m * (i === quick ? 5200 : i === FL || i === FR ? 2600 : i === PE || i === JL || i === JR ? 1500 : i === HL || i === HR || i === EL || i === ER ? 620 : 900), d = 2 * Math.sqrt(k) * (i === HD ? .55 : .8), q = 1 / (1 + d * dt + k * dt * dt);
        for (let a = 0; a < 3; a++) v[j + a] = (v[j + a] + k * dt * (t[j + a] - p[j + a])) * q;
      } else { const f = 1 - .25 * dt; v[j] *= f; v[j + 1] *= f; v[j + 2] *= f; }
      for (let a = 0; a < 3; a++) { v[j + a] = clamp(v[j + a], -16, 16); p[j + a] += v[j + a] * dt; }
    }
    for (let n = 0; n < 7; n++) for (let i = 0; i < c.length; i += 5) {
      const a = c[i], b = c[i + 1], r = c[i + 2]; let x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2]; const l = Math.sqrt(x * x + y * y + z * z) || 1e-6; if (c[i + 4] && l >= r) continue;
      const wa = WEIGHT[a / 3], wb = WEIGHT[b / 3], k = (l - r) / l * c[i + 3] / (wa + wb); x *= k; y *= k; z *= k; p[a] += x * wa; p[a + 1] += y * wa; p[a + 2] += z * wa; p[b] -= x * wb; p[b + 1] -= y * wb; p[b + 2] -= z * wb;
    }
    // Knees bend forward and elbows backward, also when nobody is in charge of them
    if (m < .5) for (const [a, k, b, s] of [[JL, KL, FL, 1], [JR, KR, FR, 1], [SL, EL, HL, -1], [SR, ER, HR, -1]]) {
      const r = [p[SR * 3] - p[SL * 3], p[SR * 3 + 1] - p[SL * 3 + 1], p[SR * 3 + 2] - p[SL * 3 + 2]], u = [p[CH * 3] - p[PE * 3], p[CH * 3 + 1] - p[PE * 3 + 1], p[CH * 3 + 2] - p[PE * 3 + 2]];
      let X = u[1] * r[2] - u[2] * r[1], Y = u[2] * r[0] - u[0] * r[2], Z = u[0] * r[1] - u[1] * r[0]; const l = Math.hypot(X, Y, Z) || 1; X /= l; Y /= l; Z /= l; // forward = up x right
      const mx = p[k * 3] - (p[a * 3] + p[b * 3]) / 2, my = p[k * 3 + 1] - (p[a * 3 + 1] + p[b * 3 + 1]) / 2, mz = p[k * 3 + 2] - (p[a * 3 + 2] + p[b * 3 + 2]) / 2, e = (mx * X + my * Y + mz * Z) * s;
      if (e < .02) { const q = (.02 - e) * .5 * s; p[k * 3] += X * q; p[k * 3 + 1] += Y * q; p[k * 3 + 2] += Z * q; }
    }
    for (let j = 0; j < N * 3; j++) v[j] = (p[j] - o[j]) / dt;
    if (m < .98 || hold) this.collide(L, m); else for (const i of [FL, FR]) { const j = i * 3, y = L.ground(p[j], p[j + 2]) + .05; if (p[j + 1] < y) { p[j + 1] = y; if (v[j + 1] < 0) v[j + 1] = 0; } }
  }

  collide(L, m) {
    const { p, v } = this; this.wet = false;
    for (let i = 0; i < N; i++) {
      const j = i * 3, r = RAD[i], x = p[j], z = p[j + 2], gy = L.ground(x, z);
      if (p[j + 1] < gy + r) {
        const surf = L.surf(x, z), depth = gy + r - p[j + 1];
        if (surf === 'water') { this.wet = true; v[j] *= .9; v[j + 2] *= .9; v[j + 1] = v[j + 1] * .8 + .3; continue; }
        if (depth > .22 && z > L.water - .6 || depth > .5) { p[j + 2] += .03; continue; } // the side of the quay, not its top
        const n = -v[j + 1]; p[j + 1] = gy + r; if (n > 0) { if (n > .8) this.touch.push(i, n, surf); v[j + 1] = n > 1.5 ? n * .12 : 0; const f = Math.max(0, 1 - (i === HD ? .25 : .32) * (.3 + Math.min(n, 3) * .35)); v[j] *= f; v[j + 2] *= f; }
        else { v[j] *= .86; v[j + 2] *= .86; }
      }
      for (const b of L.boxes) {
        if (b.gone || x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue; const y = p[j + 1]; if (y < b.y0 - r || y > b.y1 + r) continue;
        const cx = clamp(x, b.x0, b.x1), cy = clamp(y, b.y0, b.y1), cz = clamp(z, b.z0, b.z1); let dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz), out;
        if (l > r) continue;
        if (l > 1e-5) { dx /= l; dy /= l; dz /= l; out = r - l; } else { // inside: leave by the nearest face
          const e = [x - b.x0, b.x1 - x, y - b.y0, b.y1 - y, z - b.z0, b.z1 - z]; let k = 0; for (let a = 1; a < 6; a++) if (e[a] < e[k]) k = a; dx = k === 0 ? -1 : k === 1 ? 1 : 0; dy = k === 2 ? -1 : k === 3 ? 1 : 0; dz = k === 4 ? -1 : k === 5 ? 1 : 0; out = e[k] + r; }
        this.push(j, dx, dy, dz, Math.min(out, .12), i, b.m, b);
      }
      for (const q of L.posts) { const dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz) || 1e-5, y = p[j + 1] - gy; if (l > q.r + r || y > q.h + r) continue; if (y > q.h) this.push(j, 0, 1, 0, q.h + r - y, i, q.m, q); else this.push(j, dx / l, 0, dz / l, q.r + r - l, i, q.m, q); }
    }
  }
  push(j, x, y, z, out, i, mat, b) {
    const { p, v } = this; p[j] += x * out; p[j + 1] += y * out; p[j + 2] += z * out; const n = -(v[j] * x + v[j + 1] * y + v[j + 2] * z);
    if (n > 0) { if (n > .8) this.touch.push(i, n, mat, b); const k = n * 1.1; v[j] += x * k; v[j + 1] += y * k; v[j + 2] += z * k; const f = .9; v[j] *= f; v[j + 1] *= f; v[j + 2] *= f; }
  }
  kick(i, x, y, z) { const j = i * 3; this.v[j] += x; this.v[j + 1] += y; this.v[j + 2] += z; }
  all(x, y, z) { for (let i = 0; i < N; i++) this.kick(i, x, y, z); }
  at(i) { const j = i * 3; return { x: this.p[j], y: this.p[j + 1], z: this.p[j + 2] }; }
}

export { ease, wob, TAU, FOOT };
