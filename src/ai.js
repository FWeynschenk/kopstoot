// The computer's drinkers. They only press the same buttons a player has, with slower eyes and wandering hands.
import { clamp, wrap, pick } from './util.js';
import { HD } from './body.js';
import { LIGHT, HEAVY, DODGE, GRAB, BUTT, SIG, USE, YELL, NEED } from './sim.js';

export function think(S, f, dt) {
  const A = f.ai, I = f.in, r = S.r, k = clamp(f.skill * (1 - f.dr * (f.style.drunk ? 0 : .04))), tap = b => { I.c[b]++; }, guard = g => { if (g !== f.guard) { I.aim = g; I.aimN++; } };
  I.run = 0;
  if (S.over) { // everyone stands around
    I.mx = I.mz = 0; if (S.over.dead >= 0 && !f.out && S.up(f)) { const h = S.fighters[S.over.dead].body.at(HD), dx = h.x - f.x, dz = h.z - f.z, d = Math.hypot(dx, dz); f.yaw += clamp(wrap(Math.atan2(dx, dz) - f.yaw), -2 * dt, 2 * dt); if (d > 1.5) { I.mx = dx / d * .4; I.mz = dz / d * .4; } } return;
  }
  if (f.out) return;
  if (f.state === 'fall') { if (!A.tuck && f.danger && r() < k * dt * 9) { A.tuck = true; tap(DODGE); } return; } A.tuck = false;
  A.t = (A.t ?? r() * .5) - dt; A.mood = (A.mood ?? 0) - dt; A.look = (A.look ?? 0) - dt;
  // Friends first: somebody's head is on its way down
  for (const e of S.fighters) if (e.state === 'fall' && e !== f && e.danger && e.cradle < 0 && A.sawFall !== e.id + e.stat.falls * 100) { A.sawFall = e.id + e.stat.falls * 100; A.save = r() < .22 + k * .3 ? .07 + r() * .16 : 0; }
  if (A.save > 0) { A.save -= dt; if (A.save <= 0) tap(USE); }
  let T = S.fighters[f.tgt]; if (!T || T.out) { I.mx = I.mz = 0; return; }
  if (A.look < 0) { // pick someone who is not already busy with two others
    A.look = 1.2 + r() * 1.5; let best = null, m = 1e9; for (const e of S.foes(f)) { const on = S.fighters.filter(o => o !== f && !o.out && o.tgt === e.id && o.team !== e.team).length, d = Math.hypot(e.x - f.x, e.z - f.z) + Math.max(0, on - 1) * 2.2 + (e.id === f.tgt ? -.7 : 0) + (S.up(e) ? 0 : 1.5); if (d < m) { m = d; best = e; } } if (best) { I.want = best.id; T = best; }
  }
  const dx = T.x - f.x, dz = T.z - f.z, d = Math.hypot(dx, dz) || 1e-3, nx = dx / d, nz = dz / d, go = (x, z, s = 1) => { const [px, pz] = S.L.route(f.x, f.z, x, z), l = Math.hypot(px - f.x, pz - f.z) || 1; I.mx = (px - f.x) / l * s; I.mz = (pz - f.z) / l * s; };

  // Defence: see the blow, think about it, move the hands
  const at = T.att, inc = at && T.tgt === f.id && !at.done && d < 2.7;
  if (inc && A.saw !== at) { A.saw = at; const slow = .3 - k * .16 + r() * .12; A.react = slow; A.plan = r() < .26 + k * .62 ? (at.m.unblock || r() < .12 ? 'dodge' : !at.m.light && r() < k * .5 ? 'parry' : 'block') : 'none'; if (at.m.toss) A.plan = r() < .3 ? 'dodge' : 'none'; }
  if (inc && A.saw === at && (A.react -= dt) < 0) {
    if (A.plan === 'block' || A.plan === 'parry') guard(NEED[at.dir]); const left = at.W - at.t;
    if (A.plan === 'parry' && left < .22 && left > .02) { tap(HEAVY); A.plan = 'done'; }
    if (A.plan === 'dodge' && left < .2) { const s = r() < .5 ? 1 : -1; I.mx = -nx * .4 + nz * s; I.mz = -nz * .4 - nx * s; tap(DODGE); A.plan = 'done'; }
  }
  if (f.state === 'held') { if (A.held !== T.id) { A.held = T.id; if (r() < .15 + k * .45) A.brk = .16 + r() * .22; } if (A.brk > 0 && (A.brk -= dt) <= 0) tap(GRAB); return; } A.held = -1;
  if (f.state === 'hold') { // choose where to put them: water is kind, iron is not
    if (A.t < 0) { A.t = 9; const dirs = []; for (let a = 0; a < 8; a++) { const x = Math.sin(a * .785), z = Math.cos(a * .785), s = S.L.surf(f.x + x * 2, f.z + z * 2); dirs.push([x, z, (s === 'water' ? 3 : s === 'kerb' ? -2 : s === 'rug' || s === 'boards' || s === 'grass' ? 1 : 0) + r()]); } dirs.sort((p, q) => q[2] - p[2]); A.dir = dirs[0]; A.toss = .25 + r() * .4; if (r() < .35) tap(HEAVY); }
    if (A.dir) { I.mx = A.dir[0]; I.mz = A.dir[1]; } if ((A.toss -= dt) < 0) { A.toss = 9; tap(GRAB); } return;
  }
  // Thirst, hats, help
  if (f.state === 'idle' && A.mood < 0) { A.mood = 1.5 + r() * 2; A.go = null; const calm = d > 2.2 || S.fighters.some(o => o !== f && !o.out && o.team !== T.team && o.tgt === T.id && S.up(o));
    const near = (t, m) => { let b = null; for (const p of S.props) if (!p.gone && t(p) && Math.abs(p.y - f.y) < 1.4) { const q = Math.hypot(p.x - f.x, p.z - f.z); if (q < m) { m = q; b = p; } } return b; };
    if (S.mode === 'hats') A.go = near(p => p.type === 'hat' && p.team !== f.hat && !p.wet, 7); A.go ??= f.lights < 45 && f.dr < 3 && calm ? near(p => p.type === 'pint', 5) : r() < .16 && !f.item && calm ? near(p => p.type === 'bottle' || p.type === 'stool' && r() < .4, 2.6) : r() < .3 ? near(p => p.type === 'hat' && !p.wet, 2.4) : null;
    if (calm && r() < .12) tap(YELL);
  }
  if (A.go && !A.go.gone && f.state === 'idle') { const q = Math.hypot(A.go.x - f.x, A.go.z - f.z); go(A.go.x, A.go.z); if (q < 1.05) { tap(USE); A.go = null; } return; }
  if (f.state === 'attack') { const a = f.att; if (a && a.hit && a.m.light && a.t > a.W + a.A && !A.chain) { A.chain = true; if (r() < .3 + k * .45) { guard(pick(['h', 'l', 'r'], r)); tap(r() < .3 ? HEAVY : LIGHT); } } if (a && !a.m.light && !a.m.unblock && !A.faked && a.t > a.W * .4) { A.faked = true; if (r() < k * .16) tap(DODGE); } return; } A.chain = false; A.faked = false;
  if (f.state !== 'idle') return;

  // Footwork: keep a pace of distance, circle, and stay away from the water
  const range = 1.45, wind = f.wind / 100; A.side = A.side && A.t > 0 ? A.side : r() < .5 ? 1 : -1;
  const back = wind < .22 || S.groggy(f) && !S.groggy(T) ? 1 : 0;
  if (d > 3.2 || !S.L.clear(f.x, f.z, T.x, T.z)) { go(T.x, T.z); I.run = d > 4.2 && f.dr < 2.4 ? 1 : 0; }
  else { const e = clamp((d - range - back * 1.1) * 1.6, -1, 1), s = .5 * A.side; I.mx = nx * e + nz * s; I.mz = nz * e - nx * s; if (f.z > S.L.water - 1.3) I.mz = Math.min(I.mz, -.6); const l = Math.hypot(f.lx, f.lz); if (l > .24 && r() < k) { I.mx = f.lx / l; I.mz = f.lz / l; } }
  if (!S.up(T)) { const e = clamp((d - 1.9) * 1.5, -1, 1); I.mx = nx * e; I.mz = nz * e; if (r() < dt * .1) tap(YELL); return; } // never when he is down
  if (A.t > 0 || d > 2.5 || inc) return;
  // Offence
  A.t = (.95 - k * .55) * (.5 + r()) + back * .6; if (wind < .15) return;
  if (S.groggy(T) && d < 1.7 && r() < (HARDUNDER(S, T) ? .24 : .11)) return tap(GRAB);
  if (f.item === 'bottle') return tap(LIGHT); if (f.item === 'stool' && d < 1.9) return tap(HEAVY);
  const roll = r(); if (d < 1.05 && roll < .1) return tap(BUTT); if (f.cool < 0 && roll < .2 + k * .06) return tap(SIG); if (d < 1.6 && roll < .36) return tap(GRAB);
  // hit where the hands are not, if sharp enough to see it
  const open = ['h', 'l', 'r'].filter(g => NEED[g] !== T.guard); guard(r() < .4 + k * .5 ? pick(open, r) : pick(['h', 'l', 'r'], r)); tap(roll < .68 ? LIGHT : HEAVY);
}
const HARDUNDER = (S, T) => ['pavement', 'kerb', 'brick', 'tarmac'].includes(S.L.surf(T.x, T.z));
