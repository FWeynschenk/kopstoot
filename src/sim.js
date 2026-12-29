// The whole fight without any graphics: who stands where, who hits whom, and what the head lands on.
// main.js draws `fighters` and `props` and plays `events`; tools/bots.mjs runs it in Node.
import { clamp, damp, ease, lerp, wrap, wob, rng, pick, TAU } from './util.js';
import { STYLES, STRIKES, HEADBUTT, STOOLHIT, TOSS, HARD, SKULL, FIGHTERS, REGULARS } from './data.js';
import { Body, pose, mirror, mix, flipLimb, PART, PE, CH, HD, HL, HR, FL, FR, KL, KR, SL, SR, NK, N } from './body.js';
import { makeLevel } from './level.js';
import { think } from './ai.js';

export const LIGHT = 0, HEAVY = 1, DODGE = 2, GRAB = 3, BUTT = 4, SIG = 5, USE = 6, YELL = 7, BUTTONS = 8;
export const NEED = { h: 'h', l: 'r', r: 'l' }; // the side to guard against a blow from their h, l or r
const DT = 1 / 120, UP = new Set(['idle', 'attack', 'dodge', 'grab', 'hold', 'held', 'hit', 'drink', 'hug', 'hugged', 'yell', 'catch', 'counter', 'charge']);
const POSES = new Map();
function strikePoses(style, name) {
  const key = style.name + name; let e = POSES.get(key); if (e) return e;
  const flip = name[0] === '-', s = STRIKES[flip ? name.slice(1) : name], g = guardPose(style), base = flip ? mirror(g) : g, wind = pose(s.wind, base), hit = pose(s.hit, base);
  e = { s, wind: flip ? mirror(wind) : wind, hit: flip ? mirror(hit) : hit, limb: PART[flip ? flipLimb(s.limb) : s.limb], side: flip ? -1 : 1 }; POSES.set(key, e); return e;
}
function guardPose(style) { return style.pose ??= pose(style.guard); }
const REACHOUT = pose({ hl: [-.2, .1, .55], hr: [.2, .1, .55], bf: .3, pz: .1 }), HOLD = pose({ hl: [-.16, .08, .44], hr: [.16, .08, .44], bf: .16, ph: -.08 }), HELD = pose({ hl: [-.2, -.05, .35], hr: [.2, -.05, .35], bf: -.12, ph: -.04 }),
  HUG = pose({ hl: [.04, .08, .4], hr: [-.04, -.05, .42], bf: .12, pz: .05 }), KNEEL = pose({ hl: [-.25, -.45, .32], hr: [.25, -.45, .32], bf: 1.0, ph: -.52 }), SQUAT = pose({ hl: [-.2, -.25, .3], hr: [.2, -.25, .3], bf: .75, ph: -.3 }),
  DRINK = pose({ hl: [-.2, -.2, .15], hr: [.02, .3, .28], bf: -.28 }), YELLP = pose({ hl: [-.5, .3, .1], hr: [.5, .3, .1], bf: -.22, ph: .02 }), DUCK = pose({ hl: [-.14, .16, .3], hr: [.14, .16, .28], bf: .45, ph: -.24 }),
  CATCH = pose({ hl: [-.15, -.35, .5], hr: [.15, -.35, .5], bf: .85, ph: -.42 }), CHARGE = pose({ hl: [-.2, .05, .5], hr: [.2, .05, .5], bf: .75, ph: -.22 }), WAIT = pose({ hl: [-.22, .15, .5], hr: [.24, .1, .48], bf: .02, ph: -.1 }),
  HURT = pose({ hl: [-.2, .05, .25], hr: [.2, .1, .22], bf: .1, ph: -.05 }), REST = pose({ hl: [-.24, -.5, .06], hr: [.24, -.5, .06], bf: .02 });

export class Sim {
  constructor(o) {
    this.o = o; this.L = makeLevel(o.map); this.r = rng(o.seed ?? Math.random() * 1e9); this.t = 0; this.acc = 0; this.slow = 1; this.events = []; this.mode = o.mode || 'last'; this.over = null; this.score = [0, 0, 0, 0]; this.goal = o.goal || 7; this.go = o.wait ? 1e9 : 0;
    const Z = this.L.zones[o.zone] || Object.values(this.L.zones)[0], teams = [...new Set(o.fighters.map(f => f.team))]; this.Z = Z;
    this.fighters = o.fighters.map((d, i) => {
      const T = teams.indexOf(d.team), mine = o.fighters.filter(e => e.team === d.team), n = mine.indexOf(d), a = teams.length > 2 ? T / teams.length * TAU + .6 : T ? 0 : Math.PI, r = teams.length > 2 ? 2.3 : 1.5, off = (n - (mine.length - 1) / 2) * 1.15;
      return this.spawn(d, i, Z.x + Math.cos(a) * r - Math.sin(a) * off * .3, clamp(Z.z + Math.sin(a) * Math.min(r, Z.w) + off * (teams.length > 2 ? .6 : 1) * Math.min(1, Z.w / Math.max(1, (mine.length - 1) * .6)), this.L.z0 + .5, 9), a + Math.PI);
    });
    this.props = this.L.props.map((p, i) => ({ id: i, type: p.type, x: p.x, y: p.y ?? this.L.ground(p.x, p.z), z: p.z, vx: 0, vy: 0, vz: 0, rx: 0, ry: this.r() * 6, rz: 0, wx: 0, wz: 0, rest: true }));
    for (const f of this.fighters) { f.tgt = this.nearest(f)?.id ?? -1; const e = this.fighters[f.tgt]; if (e) f.yaw = Math.atan2(e.x - f.x, e.z - f.z); this.plant(f); this.act(f, 0); f.body.want(f.pose, f); f.body.snap(); }
  }
  spawn(d, id, x, z, ang) {
    const style = STYLES[d.def.style], y = this.L.ground(x, z);
    return { id, def: d.def, name: d.name || d.def.name, look: d.look || d.def.look, style, team: d.team, hat: d.hat ?? d.def.hat, human: !!d.human, player: d.player ?? -1, skill: d.skill ?? .5, perks: new Set(d.perks || []), body: new Body(d.look || d.def.look), x, z, y, yaw: Math.PI / 2 - ang, vx: 0, vz: 0, lx: 0, lz: 0, lvx: 0, lvz: 0, feet: [{}, {}], spin: 0,
      lights: d.lights ?? 100, wind: 100, dr: d.dr ?? 1.2, state: 'idle', st: 0, dur: 0, m: 1, guard: 'h', att: null, tgt: -1, hats: (d.hat ?? d.def.hat) >= 0 ? [d.hat ?? d.def.hat] : [], item: null, last: null, out: '', dead: false, parry: 0, cool: 0, breath: 0, combo: 0, slipT: 3 + this.r() * 5, seed: this.r() * 100, danger: 0, buf: -1, bufT: 0, cradle: -1, hold: -1, headT: 0, tuck: 0, saidT: 0,
      in: { mx: 0, mz: 0, run: 0, aim: 'h', aimN: 0, c: new Uint8Array(BUTTONS), want: -1 }, seen: new Uint8Array(BUTTONS), aimSeen: 0, pose: guardPose(style).slice(), stat: { hits: 0, dealt: 0, parry: 0, falls: 0, catches: 0, hugs: 0, hats: 0, pints: 0, helps: 0, kos: 0 }, ai: {} };
  }
  place(f, x, z, yaw) { f.x = x; f.z = z; f.y = this.L.ground(x, z); f.yaw = yaw; this.plant(f); this.act(f, 0); f.body.want(f.pose, f); f.body.snap(); }
  plant(f) { for (const s of [0, 1]) { const [x, z] = this.footAt(f, s); f.feet[s] = { x, z, y: this.L.ground(x, z), t: 1 }; } }
  footAt(f, s) { const w = f.style.wide, k = s ? 1 : -1, g = f.style.ginga && f.state === 'idle' ? Math.sin(this.t * 3.2 + f.seed) : 0, a = k * .13 * w + g * .1, b = -k * .17 * (1 + g * k * .9) * Math.sqrt(w); return [f.x - Math.cos(f.yaw) * a + Math.sin(f.yaw) * b, f.z + Math.sin(f.yaw) * a + Math.cos(f.yaw) * b]; }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  say(f, kind, chance = 1) { if (this.r() < chance && this.t > f.saidT) { f.saidT = this.t + 3; this.emit('say', { id: f.id, kind, n: Math.floor(this.r() * 997) }); } }
  foes(f) { return this.fighters.filter(e => e.team !== f.team && !e.out); }
  nearest(f) { let b = null, m = 1e9; for (const e of this.foes(f)) { const d = Math.hypot(e.x - f.x, e.z - f.z) + (this.up(e) ? 0 : 2) + (e.id === f.tgt ? -.6 : 0); if (d < m) { m = d; b = e; } } return b; }
  up(f) { return UP.has(f.state); }
  busy(f) { return f.state !== 'idle'; }
  groggy(f) { return !f.out && f.lights < 24; }

  update(dt) { this.acc += Math.min(dt, .1) * this.slow; let n = 0; while (this.acc >= DT && n++ < 14) { this.acc -= DT; this.step(); } if (n > 13) this.acc = 0; }

  step() {
    this.t += DT; const run = this.t > this.go;
    for (const f of this.fighters) {
      if (!f.human && !f.dummy && run) think(this, f, DT);
      if (!run) { f.in.mx = f.in.mz = 0; f.seen.set(f.in.c); }
      this.control(f); this.move(f);
    }
    this.crowd();
    let danger = 0;
    for (const f of this.fighters) {
      this.act(f, DT); const up = this.up(f), b = f.body;
      if (up || f.state === 'rise') b.want(f.pose, f, f.aim);
      else if (f.state === 'fall') { f.x = b.p[0]; f.z = b.p[2]; f.y = this.L.ground(f.x, f.z); b.t.set(b.p); }
      b.step(DT, f.m, this.L, f.att?.live ? f.att.e.limb : -1, f.state === 'rise' ? 1 : 0);
      if (!up && f.state !== 'rise') this.tumble(f); danger = Math.max(danger, f.danger);
    }
    for (const p of this.props) if (!p.gone) this.fly(p);
    this.slow = damp(this.slow, danger ? .28 : 1, danger ? 30 : 6, DT);
    if (!this.over) this.judge(); else this.over.t += DT;
  }

  // ---- What the hands on the keyboard (or the bot) want ----------------------------------------------------------
  control(f) {
    const I = f.in, dt = DT; f.st += dt; f.bufT -= dt; f.parry -= dt; f.cool -= dt; f.breath -= dt; f.headT -= dt; f.tuck -= dt;
    if (I.aimN !== f.aimSeen) { f.aimSeen = I.aimN; f.guard = I.aim; f.slipT = Math.max(f.slipT, 1.2); }
    // Drunk hands wander off the side they should guard
    if (f.state === 'idle' && f.dr > 1 && !f.perks.has('alert') && this.t > this.go) { f.slipT -= dt * (f.dr - .8) * .6; if (f.slipT < 0) { f.slipT = 3 + this.r() * 6; f.guard = pick(['h', 'l', 'r'].filter(g => g !== f.guard), this.r); this.emit('slip', { id: f.id }); } }
    for (let b = 0; b < BUTTONS; b++) if (I.c[b] !== f.seen[b]) { f.seen[b] = I.c[b]; if (this.over) continue; f.buf = b; f.bufT = b === USE ? .25 : .38; if (b === DODGE && f.state === 'fall' && f.tuck < -.5) { f.tuck = .34 - f.dr * .035; this.emit('tuck', { id: f.id }); } }
    if (I.want >= 0 && this.fighters[I.want] && !this.fighters[I.want].out) f.tgt = I.want;
    const T = this.fighters[f.tgt]; if (!T || T.out || T.team === f.team) f.tgt = this.nearest(f)?.id ?? -1;
    if (!f.out) {
      f.dr = Math.max(0, f.dr - .006 * dt); if (f.state === 'idle' && f.breath < 0) f.wind = Math.min(100, f.wind + (f.perks.has('wind') ? 27 : 20) * dt);
      if (f.lights < 40 && f.lights > 0 && f.state === 'idle') f.lights += 1.6 * dt;
      if (f.dr >= 4.2 && this.up(f)) { this.emit('blackout', { id: f.id }); this.ko(f, 'drink'); }
    }
    if (f.bufT > 0 && !f.out) this.press(f, f.buf);
  }
  press(f, b) {
    const S = f.style, T = this.fighters[f.tgt], used = () => { f.bufT = 0; f.buf = -1; }, A = f.att;
    if (b === USE && this.use(f)) return used();
    if (f.state === 'held' && b === GRAB) { const h = this.fighters[f.hold]; if (h && f.st < .5 && !h.perks.has('grip')) { this.emit('break', { id: f.id }); this.letGo(h); for (const [a, c] of [[f, h], [h, f]]) { this.state(a, 'hit', .4); this.tip(a, a.x - c.x, a.z - c.z, 1.1); } } return used(); }
    if (f.state === 'hold') { if (b === GRAB || b === LIGHT) { this.toss(f, S.throw); return used(); } if (b === HEAVY && !f.kneed) { f.kneed = true; const v = this.fighters[f.hold]; this.hurt(f, v, 9, CH); this.tip(v, v.x - f.x, v.z - f.z, .5); this.emit('hit', { id: v.id, by: f.id, heavy: true, part: 'body' }); return used(); } return; }
    if (f.state === 'attack' && A) {
      if (b === DODGE && !A.m.light && A.t < A.W * .72) { f.att = null; this.state(f, 'idle'); f.wind -= 6; this.emit('feint', { id: f.id }); return used(); }
      if (b === GRAB && !A.m.light && A.t < A.W * .6) { f.att = null; this.state(f, 'grab', .42); return used(); }
      if (b === LIGHT && A.t > A.W + A.A && A.m.light && A.hit && f.combo < S.combo) { f.combo++; f.att = null; this.swing(f, S.light[f.guard], f.guard, .8); return used(); }
      if (b === HEAVY && A.t > A.W + A.A && A.m.light && A.hit && f.combo < S.combo) { f.combo = 9; f.att = null; this.swing(f, S.heavy[f.guard], f.guard, .85); return used(); }
      return;
    }
    if (f.state !== 'idle') return;
    f.combo = 1;
    if (b === LIGHT) { if (f.item === 'bottle') this.swing(f, TOSS, 'h'); else this.swing(f, S.light[f.guard], f.guard); return used(); }
    if (b === HEAVY) {
      if (T?.att && !T.att.m.unblock && T.tgt === f.id) { const left = T.att.W - T.att.t; if (left < .3 && left > -.05 && NEED[T.att.dir] === f.guard) { f.parry = left + .14; this.state(f, 'idle'); return used(); } }
      if (f.item === 'stool') this.swing(f, STOOLHIT, 'h'); else this.swing(f, S.heavy[f.guard], f.guard); return used();
    }
    if (b === BUTT) { this.swing(f, HEADBUTT, 'h'); return used(); }
    if (b === GRAB) { this.pay(f, 10); this.state(f, 'grab', .4); this.emit('swing', { id: f.id, kind: 'grab' }); return used(); }
    if (b === DODGE) {
      const I = f.in, l = Math.hypot(I.mx, I.mz), dx = l > .2 ? I.mx / l : -Math.sin(f.yaw), dz = l > .2 ? I.mz / l : -Math.cos(f.yaw); this.pay(f, 13); this.state(f, 'dodge', .46); f.ddx = dx; f.ddz = dz; const sp = 4.6 * (S.slip || 1); f.vx = dx * sp; f.vz = dz * sp;
      f.lvx += dx * (.25 + f.dr * .42) * (S.drunk ? .3 : 1); f.lvz += dz * (.25 + f.dr * .42) * (S.drunk ? .3 : 1); this.emit('dodge', { id: f.id }); return used();
    }
    if (b === SIG) {
      if (f.cool > 0 || f.wind < 25) { this.emit('nope', { id: f.id }); return used(); } f.cool = 9; this.pay(f, 32); const G = S.sig; this.emit('sig', { id: f.id, name: G.name });
      if (G.kind === 'strike') this.swing(f, { s: G.s, dmg: G.dmg, w: G.w, a: .12, r: .5, push: G.push, unblock: true, trip: G.trip, sig: true }, G.dir); else if (G.kind === 'grab') { this.state(f, 'grab', G.w); f.sigToss = G.toss; } else if (G.kind === 'counter') this.state(f, 'counter', G.w); else if (G.kind === 'charge') { this.state(f, 'charge', 1.35); f.ran = []; }
      else if (G.kind === 'fall') { const d = T ? Math.atan2(T.x - f.x, T.z - f.z) : f.yaw; this.drop(f, Math.sin(d) * 3.6, 2.2, Math.cos(d) * 3.6); f.diving = .9; }
      return used();
    }
    if (b === YELL) { this.state(f, 'yell', .9); this.say(f, 'yell'); this.emit('yell', { id: f.id }); f.wind = Math.min(100, f.wind + 15); if (f.perks.has('loud')) for (const e of this.foes(f)) if (this.up(e) && Math.hypot(e.x - f.x, e.z - f.z) < 3) { this.tip(e, e.x - f.x, e.z - f.z, 1.6); e.last = { id: f.id, t: this.t }; } return used(); }
  }
  pay(f, n) { f.wind = Math.max(0, f.wind - n); f.breath = .7; }
  state(f, s, dur = 0) { if (f.state === 'grab' || f.state === 'attack') { if (s !== 'attack') f.att = null; } if (s !== 'grab') f.sigToss = null; f.state = s; f.st = 0; f.dur = dur; f.kneed = false; }

  swing(f, m, dir, quick = 1) {
    const e = strikePoses(f.style, m.s), S = f.style, tired = f.wind < 8 ? 1.35 : 1, k = quick * tired * (1 + (S.drunk ? 0 : f.dr * .035)) / S.speed;
    this.state(f, 'attack'); f.att = { m, e, dir, t: 0, W: m.w * k, A: m.a, R: m.r * (tired > 1 ? 1.3 : 1), live: false, hit: false, done: false, err: [wob(this.t * 9, f.seed) * .06 * f.dr, wob(this.t * 8, f.seed + 3) * .05 * f.dr, wob(this.t * 7, f.seed + 5) * .06 * f.dr] };
    this.pay(f, m.light ? 7 : m.sig ? 0 : 15); f.parry = 0; this.emit('swing', { id: f.id, kind: m.toss ? 'toss' : m.light ? 'light' : 'heavy' });
  }

  // ---- E: catch, help up, pick up, drink --------------------------------------------------------------------------
  catchable(f) { let b = null, m = 2.5; for (const e of this.fighters) if (e !== f && e.state === 'fall' && e.cradle < 0 && !e.dead && e.st < 1.2) { const h = e.body.at(HD), g = h.y - this.L.ground(h.x, h.z); if (g < .3 || h.z > this.L.water) continue; const d = Math.hypot(h.x - f.x, h.z - f.z); if (d < m) { m = d; b = e; } } return b; }
  usable(f) { // what E would do now, for the prompt on screen
    if (!this.up(f) || f.out) return null; const c = this.catchable(f); if (c && ['idle', 'attack', 'dodge', 'hit', 'hold'].includes(f.state)) return { do: 'catch', id: c.id };
    if (f.state !== 'idle') return null;
    for (const e of this.fighters) if (e !== f && e.team === f.team && e.state === 'fall' && !e.out && e.st > .7 && Math.hypot(e.x - f.x, e.z - f.z) < 1.3) return { do: 'help', id: e.id };
    let b = null, m = 1.25; for (const p of this.props) if (!p.gone && !(p.type === 'hat' && p.team === f.hat && f.hats.includes(f.hat)) && Math.abs(p.y - f.y) < 1.4 && !(f.item && p.type !== 'hat' && p.type !== 'pint') && !(p.type === 'pint' && p.spilt)) { const d = Math.hypot(p.x - f.x, p.z - f.z) * (p.type === 'hat' ? .8 : p.type === 'pint' ? .6 : 1); if (d < m) { m = d; b = p; } }
    return b ? { do: b.type, prop: b } : null;
  }
  use(f) {
    const u = this.usable(f); if (!u) return false;
    if (u.do === 'catch') { const e = this.fighters[u.id]; if (f.state === 'hold') this.letGo(f); f.att = null; this.state(f, 'catch', 1.1); e.cradle = f.id; f.hold = e.id; f.stat.catches++; this.emit('catch', { id: f.id, of: e.id, save: e.danger > 0 }); this.say(f, 'caught', .8); return true; }
    if (u.do === 'help') { const e = this.fighters[u.id]; this.rise(e, .7); this.state(f, 'catch', .7); f.hold = e.id; f.stat.helps++; this.emit('help', { id: f.id, of: e.id }); return true; }
    const p = u.prop; p.gone = true; f.yaw = Math.atan2(p.x - f.x, p.z - f.z);
    if (p.type === 'hat') { f.hats.push(p.team); f.stat.hats++; f.lights = Math.min(100, f.lights + 6); if (p.team !== f.hat) this.score[f.team]++; this.emit('hat', { id: f.id, team: p.team }); }
    else if (p.type === 'pint') { this.state(f, 'drink', 1.15); f.gulp = false; this.emit('pick', { id: f.id, what: 'pint' }); } else { f.item = p.type; this.emit('pick', { id: f.id, what: p.type }); }
    return true;
  }

  // ---- Walking, leaning, stumbling --------------------------------------------------------------------------------
  move(f) {
    const dt = DT, L = this.L, I = f.in, S = f.style; if (!this.up(f)) { if (f.state === 'rise') { f.vx = f.vz = 0; } return; }
    const T = this.fighters[f.tgt], D = S.drunk ? f.dr * .5 : f.dr, idle = f.state === 'idle', st = f.state;
    let sp = idle ? (I.run ? 3.7 : 2.05) * (.75 + S.speed * .25) : st === 'attack' && f.att?.t < f.att.W ? .8 : st === 'yell' || st === 'drink' ? .8 : st === 'hold' ? 1.25 : 0; if (this.groggy(f)) sp *= .7;
    const l = Math.hypot(I.mx, I.mz), a = l > .1 ? Math.atan2(I.mx, I.mz) + wob(this.t * .9, f.seed) * .16 * D : 0; let wx = l > .1 ? Math.sin(a) * sp * Math.min(1, l) : 0, wz = l > .1 ? Math.cos(a) * sp * Math.min(1, l) : 0;
    if (st === 'dodge') { const k = clamp(1 - f.st / f.dur); wx = f.ddx * 4.6 * (S.slip || 1) * k; wz = f.ddz * 4.6 * (S.slip || 1) * k; }
    if (st === 'charge') { const k = f.st < f.style.sig.w ? 0 : 5.6; wx = Math.sin(f.yaw) * k; wz = Math.cos(f.yaw) * k; }
    if (st === 'attack' && f.att && T && !f.att.m.toss) { // step into the blow
      const A = f.att, d = Math.hypot(T.x - f.x, T.z - f.z) || 1, want = A.e.s.reach * .8, left = A.W + A.A * .6 - A.t; if (A.t > A.W * .4 && left > 0) { const v = clamp((d - want) / Math.max(left, .08), -1.2, d < 2.9 ? 4.4 : 1.6); wx += (T.x - f.x) / d * v; wz += (T.z - f.z) / d * v; }
    }
    if (st === 'grab' && T && f.st > .12) { const d = Math.hypot(T.x - f.x, T.z - f.z) || 1, v = clamp((d - .7) * 5, 0, 3.4); wx += (T.x - f.x) / d * v; wz += (T.z - f.z) / d * v; }
    if (st === 'catch') { const e = this.fighters[f.hold]; if (e) { const h = e.body.at(HD), dx = h.x - f.x, dz = h.z - f.z, d = Math.hypot(dx, dz), v = clamp((d - .55) * 9, 0, 7); wx = dx / (d || 1) * v; wz = dz / (d || 1) * v; f.yaw = Math.atan2(dx, dz); } }
    const grip = st === 'dodge' || st === 'catch' || st === 'attack' ? 16 : 11 - Math.min(6.5, D * 2), ox = f.vx, oz = f.vz; f.vx = damp(f.vx, wx, grip, dt); f.vz = damp(f.vz, wz, grip, dt);
    // The lean. Muscles pull it upright, weight pulls it over, drink weakens the first.
    const K = (22 - Math.min(13.5, D * 3.7)) * S.steady * (f.perks.has('steady') ? 1.25 : 1) * (this.groggy(f) ? .8 : 1) * (idle || st === 'hug' ? 1 : .92), len = Math.hypot(f.lx, f.lz), kk = len > .001 ? K * Math.min(len, .34) / len - 9 : K - 9, damping = 5.2 - Math.min(2.4, D * .6);
    let ax = -f.lx * kk - f.lvx * damping + wob(this.t * 1.7, f.seed) * D * .62 - (f.vx - ox) / dt * .035 * D, az = -f.lz * kk - f.lvz * damping + wob(this.t * 1.55, f.seed + 9) * D * .62 - (f.vz - oz) / dt * .035 * D;
    if (l > .1 && len > .12 && idle) { const u = (I.mx * f.lx + I.mz * f.lz) / (l * len); if (u > 0) { ax -= f.lx / len * u * 4.2; az -= f.lz / len * u * 4.2; } } // walk after your own head and you stay up
    f.lvx += ax * dt; f.lvz += az * dt; f.lx += f.lvx * dt; f.lz += f.lvz * dt;
    let mx = f.vx, mz = f.vz; if (len > .24 && st !== 'held') { const k = (len - .2) * 6.5 / len; mx += f.lx * k; mz += f.lz * k; }
    if (len > .8 && st !== 'hug' && st !== 'hugged') { if (st === 'held' || st === 'hold') this.letGo(f); this.say(f, 'fall', .5); this.drop(f, f.lvx * .5 + mx * .5, 0, f.lvz * .5 + mz * .5); return; }
    f.x += mx * dt; f.z += mz * dt; this.block(f, mx, mz);
    // Steps, kerbs and things on the floor
    const gy = L.ground(f.x, f.z), v = Math.hypot(mx, mz);
    if (f.z > L.water - .1) { this.drop(f, mx * .6, .4, Math.max(1.6, mz)); return; }
    if (Math.abs(gy - f.y) > .07 && !f.stepping) { f.stepping = true; if (v > 1.2) { const k = (.25 + D * .42) * Math.min(1.6, v / 2.2); f.lvx += mx / v * k; f.lvz += mz / v * k; if (D > 1) this.emit('trip', { id: f.id }); } } else if (Math.abs(gy - f.y) < .02) f.stepping = false;
    f.y = damp(f.y, gy, 14, dt);
    for (const b of L.boxes) if (b.low && !b.gone) { const on = f.x > b.x0 - .1 && f.x < b.x1 + .1 && f.z > b.z0 - .1 && f.z < b.z1 + .1; if (on && f.on !== b && v > 1) { f.on = b; f.lvx += mx / v * (.5 + D * .5); f.lvz += mz / v * (.5 + D * .5); this.emit('trip', { id: f.id }); } else if (!on && f.on === b) f.on = null; }
    // Face the other one, or the way you run
    if (st !== 'catch' && st !== 'charge' || st === 'charge' && f.st < f.style.sig.w + .1) { const run = I.run && idle && l > .1, want = run ? Math.atan2(I.mx, I.mz) : T && !(st === 'attack' && f.att?.t > f.att?.W) ? Math.atan2(T.x - f.x, T.z - f.z) : f.yaw; if (T || run) f.yaw += clamp(wrap(want + wob(this.t * 1.3, f.seed + 2) * .05 * D - f.yaw), -9 * dt, 9 * dt); }
    this.walk(f, mx, mz);
  }
  walk(f, vx, vz) { // feet stay planted until the body has moved away from them
    const [A, B] = f.feet; for (const s of [0, 1]) {
      const F = f.feet[s], O = s ? A : B, [hx, hz] = this.footAt(f, s), tx = hx + vx * .13 + f.lx * .75, tz = hz + vz * .13 + f.lz * .75;
      if (F.t >= 1) { const d = Math.hypot(tx - F.x, tz - F.z); if (d > (f.style.ginga ? .12 : .2) && O.t >= .55 && (O.t >= 1 || d > .5)) { F.t = 0; F.sx = F.x; F.sz = F.z; } else { F.y = this.L.ground(F.x, F.z); continue; } }
      const v = Math.hypot(vx, vz); F.t += DT / clamp(.27 - v * .03, .15, .27); const u = ease(clamp(F.t)), j = f.dr * .02; F.x = lerp(F.sx, tx + wob(this.t * 3, f.seed + s) * j, u); F.z = lerp(F.sz, tz + wob(this.t * 3.3, f.seed + s + 4) * j, u); F.y = this.L.ground(F.x, F.z) + Math.sin(u * Math.PI) * (.07 + v * .03); if (F.z > this.L.water - .1) F.y = f.y;
      if (F.t >= 1) this.emit('step', { id: f.id, x: F.x, z: F.z });
    }
  }
  block(f, vx, vz) {
    const L = this.L, r = .27; let hit = null, nx = 0, nz = 0; f.x = clamp(f.x, L.x0 + .3, L.x1 - .3); f.z = Math.max(f.z, L.z0 + .3);
    for (const b of L.boxes) { if (!b.solid || b.gone) continue; const cx = clamp(f.x, b.x0, b.x1), cz = clamp(f.z, b.z0, b.z1); let dx = f.x - cx, dz = f.z - cz, d = Math.hypot(dx, dz); if (d >= r) continue; if (d < 1e-4) { const e = [f.x - b.x0, b.x1 - f.x, f.z - b.z0, b.z1 - f.z], k = e.indexOf(Math.min(...e)); dx = k === 0 ? -1 : k === 1 ? 1 : 0; dz = k === 2 ? -1 : k === 3 ? 1 : 0; d = -e[k]; } else { dx /= d; dz /= d; } f.x += dx * (r - d); f.z += dz * (r - d); hit = b; nx = dx; nz = dz; }
    for (const p of L.posts) { let dx = f.x - p.x, dz = f.z - p.z; const d = Math.hypot(dx, dz) || 1e-4, R = r + p.r; if (d < R) { dx /= d; dz /= d; f.x += dx * (R - d); f.z += dz * (R - d); hit = p; nx = dx; nz = dz; } }
    if (hit) { const into = -(vx * nx + vz * nz); if (into > 0) { f.vx += nx * into * .9; f.vz += nz * into * .9; }
      const lean = -(f.lx * nx + f.lz * nz), low = (hit.y1 ?? hit.h) < 1.35; if (into > 2 && low && lean > .1) { f.lvx -= nx * .3 * into; f.lvz -= nz * .3 * into; } // over the table you go
      else if (lean > 0 && !low) { f.lx += nx * lean; f.lz += nz * lean; f.lvx *= .5; f.lvz *= .5; } }
    for (const p of this.props) if (p.type === 'stool' && !p.gone && Math.abs(p.y - f.y) < .6) { let dx = p.x - f.x, dz = p.z - f.z; const d = Math.hypot(dx, dz) || 1e-4; if (d < .42) { dx /= d; dz /= d; const v = Math.hypot(vx, vz); if (p.rest) { p.rest = false; if (v > .5) this.emit('scrape', { x: p.x, z: p.z }); } p.vx = dx * Math.max(v, .8) * 1.1; p.vz = dz * Math.max(v, .8) * 1.1; if (v > 2.4) { p.vy = 1; p.wx = 6 * dz; p.wz = -6 * dx; p.tip = true; f.lvx += vx * .12 * f.dr; f.lvz += vz * .12 * f.dr; } } }
  }
  crowd() {
    const F = this.fighters; for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j], ua = this.up(a), ub = this.up(b); if (!ua && !ub) continue; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < .02) { dx = Math.sin(this.t * 9) * .02; dz = Math.cos(this.t * 9) * .02; d = .02; } // squeezed onto the same spot
      if (ua && ub) { const near = a.state === 'hold' || b.state === 'hold' || a.state === 'hug' || b.state === 'hug' ? .5 : a.att?.m === HEADBUTT || b.att?.m === HEADBUTT ? .42 : .58; if (d < near) { const k = (near - d) / d / 2, wa = b.style.steady / (a.style.steady + b.style.steady) * 2; a.x -= dx * k * wa; a.z -= dz * k * wa; b.x += dx * k * (2 - wa); b.z += dz * k * (2 - wa); }
      } else { const u = ua ? a : b, dn = ua ? b : a, v = Math.hypot(u.vx, u.vz); if (d < .4 && v > 1.6 && u.state === 'idle' && u.over !== dn.id) { u.over = dn.id; u.lvx += u.vx / v * (.4 + u.dr * .3); u.lvz += u.vz / v * (.4 + u.dr * .3); this.emit('trip', { id: u.id }); } else if (d > .7 && u.over === dn.id) u.over = -1; }
    }
    for (const f of F) if (f.state === 'hold') { const v = F[f.hold]; if (!v || v.state !== 'held') { this.state(f, 'idle'); f.hold = -1; continue; } const tx = f.x + Math.sin(f.yaw) * .56, tz = f.z + Math.cos(f.yaw) * .56; v.x = damp(v.x, tx, 14, DT); v.z = damp(v.z, tz, 14, DT); this.block(v, 0, 0); if (v.z > this.L.water - .1) { this.letGo(f); } }
  }

  // ---- What the body does with it: poses, blows, throws -----------------------------------------------------------
  act(f, dt) {
    const S = f.style, st = f.state, g = guardPose(S), P = f.pose, T = this.fighters[f.tgt], D = f.dr; f.aim = null; f.spin = 0;
    let goal = g, k = 14; const G = f.G ??= g.slice(); G.set(g);
    const side = f.guard === 'l' ? -1 : f.guard === 'r' ? 1 : 0; if (side) { G[0] += side * .16; G[3] += side * .16; G[1] += .04; G[15] -= side * .28; G[17] += side * .1; } else { G[1] += .09; G[4] += .09; G[16] += .05; }
    const w = S.sway ? 1.7 : 1, tm = this.t + f.seed; G[17] += wob(tm * .8, 1) * .07 * D * w; G[16] += wob(tm * .7, 2) * .06 * D * w; G[15] += wob(tm * .6, 3) * .07 * D; G[1] += Math.sin(tm * 2.2) * .012 + wob(tm, 5) * .02 * D; G[4] += Math.sin(tm * 2.2 + .5) * .012 + wob(tm, 6) * .02 * D; G[13] += Math.sin(tm * 2.2) * .008 - Math.abs(wob(tm * .5, 8)) * .02 * D;
    if (S.ginga) { const u = Math.sin(this.t * 3.2 + f.seed); G[12] += u * .16; G[17] -= u * .12; G[15] += u * .4; G[13] -= .05 * Math.abs(u); } if (this.groggy(f)) { G[1] -= .22; G[4] -= .25; G[16] += .18 + Math.sin(tm * 2.6) * .08; G[17] += Math.sin(tm * 1.9) * .16; G[13] -= .05; }
    if (this.over && !f.out) { G.set(REST); G[17] += wob(tm * .8, 1) * .06 * D; } else if (f.item && st !== 'attack') { G[3] = .3; G[4] = .3; G[5] = .12; }
    goal = G;
    if (st === 'idle') { f.m = damp(f.m, 1, 7, dt); if (f.parry > 0) { goal = pose({ hl: [side * .2 - .1, .3, .5], hr: [side * .2 + .1, .28, .5], tw: -side * .4 }, G); k = 30; } }
    else if (st === 'attack' && f.att) { this.strike(f, dt); return; }
    else if (st === 'dodge') { goal = DUCK; k = 22; f.m = 1; if (f.st > f.dur) this.state(f, 'idle'); }
    else if (st === 'hit') { goal = HURT; f.m = damp(f.m, 1, 5, dt); if (f.st > f.dur) this.state(f, 'idle'); }
    else if (st === 'yell') { goal = YELLP; if (f.st > f.dur) this.state(f, 'idle'); }
    else if (st === 'drink') { goal = DRINK; k = 10; if (f.st > .55 && !f.gulp) { f.gulp = true; f.dr += .42; f.lights = Math.min(100, f.lights + 17); f.wind = Math.min(100, f.wind + 40); f.stat.pints++; this.emit('gulp', { id: f.id }); this.say(f, 'drink', .4); } if (f.st > f.dur) this.state(f, 'idle'); }
    else if (st === 'counter') { goal = WAIT; if (f.st > f.dur) this.state(f, 'hit', .3); }
    else if (st === 'charge') {
      goal = CHARGE; if (f.st > S.sig.w) for (const e of this.fighters) if (e !== f && this.up(e) && !f.ran.includes(e.id) && Math.hypot(e.x - f.x, e.z - f.z) < .75) { f.ran.push(e.id); if (e.state === 'dodge' && e.st < .34) continue; this.hurt(f, e, S.sig.dmg, CH); this.tip(e, Math.sin(f.yaw) + (e.x - f.x) * .4, Math.cos(f.yaw) + (e.z - f.z) * .4, S.sig.push); this.stagger(e, .5); this.emit('hit', { id: e.id, by: f.id, heavy: true, part: 'body' }); }
      if (f.st > f.dur) { this.state(f, 'hit', .35); if (!f.ran.length) { f.lvx += Math.sin(f.yaw) * (.8 + D * .5); f.lvz += Math.cos(f.yaw) * (.8 + D * .5); } }
    }
    else if (st === 'grab') {
      goal = REACHOUT; k = 16; if (f.st > f.dur) {
        const grip = (S.grip || 1), ok = T && this.up(T) && Math.hypot(T.x - f.x, T.z - f.z) < 1.02 * Math.min(grip, 1.15) && !(T.state === 'dodge' && T.st < .34) && !(T.state === 'attack' && T.att?.live);
        if (!ok) { this.emit('miss', { id: f.id }); this.state(f, 'hit', .42); f.lvx += Math.sin(f.yaw) * (.5 + D * .4); f.lvz += Math.cos(f.yaw) * (.5 + D * .4); }
        else if (T.state === 'counter') { this.reverse(T, f); }
        else {
          const toss = f.sigToss; if (T.state === 'hold' || T.state === 'hug') this.letGo(T); T.att = null; T.last = { id: f.id, t: this.t };
          if (this.groggy(T) && !toss) { this.state(f, 'hug', 1.8); this.state(T, 'hugged', 1.8); f.hold = T.id; T.hold = f.id; this.emit('hug', { id: f.id, of: T.id }); this.say(f, 'hug'); }
          else { this.state(f, 'hold', 1.5 * grip * (f.perks.has('grip') ? 1.4 : 1)); this.state(T, 'held', 9); f.hold = T.id; T.hold = f.id; this.emit('hold', { id: f.id, of: T.id }); if (toss) f.auto = toss; }
        }
      }
    }
    else if (st === 'hold') { goal = HOLD; if (f.auto && f.st > .32) { const a = f.auto; f.auto = null; this.toss(f, a); } else if (f.st > f.dur) { f.auto = null; this.letGo(f); } }
    else if (st === 'held') { goal = HELD; const h = this.fighters[f.hold]; if (!h || h.state !== 'hold') this.state(f, 'idle'); }
    else if (st === 'hug' || st === 'hugged') {
      goal = HUG; f.m = damp(f.m, 1, 7, dt); const o = this.fighters[f.hold]; if (!o || o.state !== (st === 'hug' ? 'hugged' : 'hug')) this.state(f, 'idle'); else { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d > .36) { f.x += (o.x - f.x) / d * dt * .8; f.z += (o.z - f.z) / d * dt * .8; } f.lvx *= .97; f.lvz *= .97; f.lx *= .985; f.lz *= .985;
        if (st === 'hug' && f.st > f.dur) { f.stat.hugs++; f.lights = Math.min(100, f.lights + 12); this.emit('hugged', { id: f.id, of: o.id }); o.out = 'hug'; o.last = { id: f.id, t: this.t }; this.drop(o, 0, 0, 0, true); o.cradle = f.id; this.state(f, 'catch', 1); } }
    }
    else if (st === 'catch') { goal = CATCH; k = 24; f.m = 1; const e = this.fighters[f.hold]; if (e) { const h = e.body.at(HD); f.aim = [HR, h.x, h.y - .1, h.z, .9]; } if (f.st > f.dur) { f.hold = -1; this.state(f, 'idle'); } }
    else if (st === 'rise') { const u = f.st / f.dur; goal = u < .45 ? KNEEL : u < .7 ? SQUAT : G; k = 9; f.m = clamp(.12 + u * 1.1, 0, 1); if (u >= 1) { f.m = 1; this.state(f, 'idle'); } }
    mix(P, P, goal, 1 - Math.exp(-k * dt));
  }

  strike(f, dt) {
    const A = f.att, e = A.e, T = this.fighters[f.tgt], P = f.pose; A.t += dt; f.m = Math.max(f.m, .9); f.m = damp(f.m, 1, 10, dt); const { W, A: Q, R } = A;
    if (A.t < W) { mix(P, P, e.wind, 1 - Math.exp(-dt * (3.4 / W + 3))); if (e.s.spin) { const u = clamp((A.t - W * .5) / (W * .5 + Q * .5)); f.spin = e.side * TAU * ease(u); } }
    else if (A.t < W + Q && !A.done) {
      A.live = true; const u = (A.t - W) / Q; mix(P, P, e.hit, 1 - Math.exp(-dt * 42)); if (e.s.spin) f.spin = e.side * TAU * ease(clamp((A.t - W * .5) / (W * .5 + Q * .5)));
      if (A.m.toss) { if (u > .5 && f.item) { const p = { id: this.props.length, type: 'bottle', ...f.body.at(HR), rx: 0, ry: 0, rz: 0, wx: 14, wz: 3, by: f.id, thrown: true, rest: false }; const t = T ? T.body.at(CH) : { x: f.x + Math.sin(f.yaw) * 5, y: 1.2, z: f.z + Math.cos(f.yaw) * 5 }, d = Math.hypot(t.x - p.x, t.z - p.z) || 1, v = 11, s = .05 * f.dr; p.vx = (t.x - p.x) / d * v + (this.r() - .5) * s * v; p.vz = (t.z - p.z) / d * v + (this.r() - .5) * s * v; p.vy = (t.y + .2 - p.y) / (d / v) + 4.9 * d / v; this.props.push(p); f.item = null; A.done = true; } return; }
      if (T && this.up(T)) { const c = T.body.at(e.s.at === 'head' ? HD : e.s.at === 'leg' ? (this.r() < .5 ? KL : KR) : CH); if (e.s.at === 'body') c.y -= .12; f.aim = [e.limb, c.x + A.err[0], c.y + A.err[1], c.z + A.err[2], clamp(u * 1.6)]; }
      this.sweep(f, A, u);
    } else {
      if (A.live) { A.live = false; if (!A.hit) { this.emit('miss', { id: f.id }); this.say(f, 'miss', .12); const k = (A.m.light ? .3 : .75) + f.dr * (f.style.drunk ? .1 : A.m.light ? .14 : .34); f.lvx += Math.sin(f.yaw) * k; f.lvz += Math.cos(f.yaw) * k; A.R *= 1.25; } }
      const u = (A.t - W - Q) / R; mix(P, P, guardPose(f.style), 1 - Math.exp(-dt * 9)); if (u >= 1) { f.att = null; this.state(f, 'idle'); }
    }
  }
  sweep(f, A, u) {
    const e = A.e, b = f.body, j = e.limb * 3, px = b.p[j], py = b.p[j + 1], pz = b.p[j + 2], T = this.fighters[f.tgt];
    if (u < .3) return; const parts = e.s.at === 'leg' ? [KL, KR, PE] : [HD, CH, PE];
    for (const o of this.fighters) { // mates get hit too if they stand in the way
      if (o === f || !this.up(o)) continue; if (o.team === f.team && u < .55) continue; const R = o === T ? .34 : .2; let part = -1, m = R; for (const i of parts) { const k = i * 3, d = Math.hypot(o.body.p[k] - px, o.body.p[k + 1] - py, o.body.p[k + 2] - pz); if (d < m) { m = d; part = i; } }
      if (part < 0 && o === T && u > .85) { const d = Math.hypot(o.x - f.x, o.z - f.z), a = Math.abs(wrap(Math.atan2(o.x - f.x, o.z - f.z) - f.yaw)); if (d < e.s.reach + .12 && (a < .6 || e.s.spin)) part = parts[0]; }
      if (part >= 0) { A.done = true; A.hit = this.land(f, o, A, part); return; }
    }
  }

  land(f, o, A, part) {
    const m = A.m, heavy = !m.light, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d;
    if (o.state === 'dodge' && o.st < .32) { this.emit('dodged', { id: o.id, by: f.id }); return false; }
    if (o.state === 'counter' && !m.unblock) { this.reverse(o, f); return false; }
    const face = Math.abs(wrap(Math.atan2(-dx, -dz) - o.yaw)) < 1.25, right = NEED[A.dir] === o.guard, spot = o.body.at(part);
    if (!m.unblock && face && right && o.state === 'idle') {
      if (o.parry > 0) { o.parry = 0; o.stat.parry++; o.wind = Math.min(100, o.wind + 15); this.emit('parry', { id: o.id, by: f.id, ...spot }); this.say(o, 'parry', .3); this.stagger(f, .85); this.pay(f, 12); this.tip(f, nx * .6 + (A.dir === 'l' ? .6 : -.6) * nz, nz * .6, 1.9); f.last = { id: o.id, t: this.t }; return false; }
      this.pay(o, m.light ? 5 : 13); this.tip(o, nx, nz, m.push * (o.wind < 5 ? .8 : .32)); o.body.kick(HL, nx * 3, 0, nz * 3); o.body.kick(HR, nx * 3, 0, nz * 3); this.emit('block', { id: o.id, by: f.id, heavy, ...spot }); this.say(o, 'block', .06); if (heavy) this.stagger(f, .3); if (m.stool) { f.item = null; this.emit('smash', spot); } return false;
    }
    if (m.self && !f.perks.has('butt')) { f.lights = Math.max(1, f.lights - m.self); this.tip(f, -nx, -nz, 1); }
    const perk = (heavy && f.perks.has('heavy') ? 1.2 : 1) * (m === HEADBUTT && f.perks.has('butt') ? 1.5 : 1), where = part === HD ? 1 : part === CH || part === PE ? .85 : .7, sx = A.dir === 'l' ? 1 : A.dir === 'r' ? -1 : 0; // a hook also pushes sideways
    if (m.stool) { f.item = null; this.emit('smash', spot); }
    o.last = { id: f.id, t: this.t }; const px = nx + -nz * sx * .45, pz = nz + nx * sx * .45, K = m.dmg * .32;
    o.body.kick(part, px * K, K * .15, pz * K); o.body.kick(part === HD ? NK : PE, px * K * .5, 0, pz * K * .5);
    f.stat.hits++; if (o.team === f.team) this.emit('oops', { id: f.id, of: o.id });
    this.emit('hit', { id: o.id, by: f.id, heavy, part: part === HD ? 'head' : part === KL || part === KR ? 'leg' : 'body', butt: m === HEADBUTT, dmg: m.dmg, ...spot });
    if (part === HD && (heavy ? this.r() < .55 : this.r() < .1)) this.unhat(o, px * 2.5, pz * 2.5);
    this.tip(o, px, pz, m.push); const was = o.lights; this.hurt(f, o, m.dmg * perk * where, part); if (o.out) { o.body.kick(HD, px * 2.2, .4, pz * 2.2); return true; }
    if (m.trip) { this.release(o); this.drop(o, nx * -.4, .3, nz * -.4); for (const i of [FL, FR, KL, KR]) o.body.kick(i, -nx * 3.2 + nz * 1.5, 1.4, -nz * 3.2 - nx * 1.5); o.body.kick(HD, nx * 1.2, 0, nz * 1.2); return true; }
    this.stagger(o, m.light ? .3 : .55); o.m = Math.min(o.m, m.light ? .62 : .42); if (was >= 24 && o.lights < 24) this.emit('groggy', { id: o.id }); this.say(o, 'hurt', heavy ? .22 : .05); return true;
  }
  release(o) { if (o.state === 'hold' || o.state === 'held' || o.state === 'hug' || o.state === 'hugged') this.letGo(o); }
  stagger(o, dur) { this.release(o); if (!this.up(o) || o.out) return; o.att = null; this.state(o, 'hit', dur); if (o.item && dur > .4) { const h = o.body.at(HR); this.props.push({ id: this.props.length, type: o.item, ...h, vx: this.r() - .5, vy: 1, vz: this.r() - .5, rx: 0, ry: 0, rz: 0, wx: 3, wz: 3, rest: false, tip: true }); o.item = null; } }
  tip(o, x, z, k) { const l = Math.hypot(x, z) || 1, q = k / Math.sqrt(o.style.steady); o.lvx += x / l * q; o.lvz += z / l * q; }
  hurt(f, o, dmg) { if (this.over) return; const n = dmg * (1 + (f ? f.dr * (f.style.drunk ? .08 : .05) : 0)) * (1 - Math.min(.32, o.dr * .08)); if (f) { f.stat.dealt += n; if (o.team !== f.team) o.last = { id: f.id, t: this.t }; } o.lights -= n; if (o.lights <= 0) { this.release(o); this.ko(o, 'blow'); if (f) f.stat.kos++; } }
  reverse(o, f) { this.release(f); f.att = null; this.state(o, 'hold', 1); this.state(f, 'held', 9); o.hold = f.id; f.hold = o.id; o.auto = o.style.sig.toss || 'hip'; f.last = { id: o.id, t: this.t }; o.stat.parry++; this.emit('hold', { id: o.id, of: f.id, counter: true }); }
  letGo(f) { const o = this.fighters[f.hold]; f.hold = -1; f.auto = null; if (['hold', 'held', 'hug', 'hugged'].includes(f.state)) this.state(f, 'idle'); if (o && ['hold', 'held', 'hug', 'hugged'].includes(o.state)) { o.hold = -1; o.auto = null; this.state(o, 'idle'); } }

  toss(f, kind) {
    const v = this.fighters[f.hold]; if (!v) return this.letGo(f); const I = f.in, l = Math.hypot(I.mx, I.mz), far = f.perks.has('grip') ? 1.25 : 1; let dx = l > .2 ? I.mx / l : Math.sin(f.yaw), dz = l > .2 ? I.mz / l : Math.cos(f.yaw); if (kind === 'suplex' && l < .2) { dx *= -1; dz *= -1; }
    this.letGo(f); f.hold = -1; v.last = { id: f.id, t: this.t }; this.emit('throw', { id: f.id, of: v.id, kind }); this.state(f, 'hit', .45); const b = v.body;
    if (kind === 'shove') { this.hurt(f, v, 4); if (v.out) return; this.state(v, 'hit', .7); v.m = .6; v.vx = dx * 5.4 * far; v.vz = dz * 5.4 * far; this.tip(v, dx, dz, 4.4 * far); return; }
    this.hurt(f, v, 5); if (v.out) return;
    if (kind === 'trip') { this.drop(v, dx * 1.5 * far, .6, dz * 1.5 * far); for (const i of [HD, NK, SL, SR, CH]) b.kick(i, dx * 2.2 * far, 0, dz * 2.2 * far); for (const i of [FL, FR, KL, KR]) b.kick(i, -dx * 2.6, 1.3, -dz * 2.6); }
    else { const up = kind === 'suplex' ? 3.7 : 3.1, s = kind === 'suplex' ? 3.3 : 2.7; this.drop(v, dx * s * far, up, dz * s * far); for (const i of [HD, NK, SL, SR]) b.kick(i, dx * 1.6, -.3, dz * 1.6); for (const i of [FL, FR, KL, KR]) b.kick(i, -dx * .8, 1.6, -dz * .8); if (kind === 'suplex') { this.drop(f, dx * 1.4, .8, dz * 1.4); f.tuck = 1; } }
  }
  unhat(o, x, z) { if (!o.hats.length) return; const team = o.hats.pop(), h = o.body.at(HD); this.props.push({ id: this.props.length, type: 'hat', team, x: h.x, y: h.y + .12, z: h.z, vx: x + this.r() - .5, vy: 2.6 + this.r(), vz: z + this.r() - .5, rx: 0, ry: this.r() * 6, rz: 0, wx: this.r() * 14 - 7, wz: this.r() * 14 - 7, rest: false }); this.emit('unhat', { id: o.id, team }); this.say(o, 'hat', .35); }

  // ---- Falling, and what the head lands on ------------------------------------------------------------------------
  drop(f, x, y, z, soft) { this.release(f); f.att = null; f.stat.falls++; this.state(f, 'fall'); f.m = 0; f.cradle = -1; f.low = 0; f.wetT = 0; f.body.all(x, y, z); f.lx = f.lz = f.lvx = f.lvz = 0; if (!soft) this.emit('drop', { id: f.id }); }
  ko(f, how) { if (f.out) return; f.lights = 0; f.out = how; f.outT = this.t; const x = f.vx * .6 + f.lvx * .5, z = f.vz * .6 + f.lvz * .5, was = f.state; if (was !== 'fall') this.drop(f, x, 0, z, true); this.emit('ko', { id: f.id, how, by: f.last && this.t - f.last.t < 5 ? f.last.id : -1 }); }
  guards(f) { return (f.out ? 1 : .8) * (f.tuck > 0 ? .45 : 1) * (f.perks.has('padded') ? .67 : 1) * (f.style.ukemi && !f.out ? f.style.ukemi : 1) * (f.cradle >= 0 ? .12 : 1); }
  tumble(f) {
    const b = f.body, L = this.L, h = b.at(HD), v = b.v, hv = v[HD * 3 + 1], hy = h.y - L.ground(h.x, h.z) - .11; f.diving = (f.diving || 0) - DT;
    f.m = 0;
    if (f.state === 'fall' && !f.out) { // awake: chin to the chest and hands towards the ground, the rest is luggage
      const c = CH * 3, q = HD * 3, n = NK * 3, k = 60 * DT, d = 7 * DT; let ux = b.p[n] - b.p[c], uy = b.p[n + 1] - b.p[c + 1], uz = b.p[n + 2] - b.p[c + 2]; const rx = b.p[SR * 3] - b.p[SL * 3], rz = b.p[SR * 3 + 2] - b.p[SL * 3 + 2], ry = b.p[SR * 3 + 1] - b.p[SL * 3 + 1]; // forward = up x right
      const X = uy * rz - uz * ry, Y = uz * rx - ux * rz, Z = ux * ry - uy * rx, l = Math.hypot(X, Y, Z) || 1, t = [b.p[n] + ux * .7 + X / l * .13, b.p[n + 1] + uy * .7 + Y / l * .13, b.p[n + 2] + uz * .7 + Z / l * .13];
      for (let a = 0; a < 3; a++) v[q + a] += (t[a] - b.p[q + a]) * k * 2 + (v[c + a] - v[q + a]) * d;
      for (const i of [HL, HR]) { const j = i * 3, y = L.ground(b.p[j], b.p[j + 2]); if (b.p[c + 1] > y + .3) v[j + 1] -= 6 * DT; for (let a = 0; a < 3; a += 2) v[j + a] += v[c + a] * 2 * DT; }
    }
    if (f.cradle >= 0 && f.st < 1.5) { const j = HD * 3; if (v[j + 1] < -1.1) v[j + 1] = -1.1; for (const i of [NK, SL, SR, CH]) if (v[i * 3 + 1] < -1.6) v[i * 3 + 1] = -1.6; }
    // Is this going to end badly? Time slows down so somebody can do something about it.
    const down = Math.sqrt(Math.max(0, hv < 0 ? hv * hv : 0) + 19.6 * Math.max(0, hy)), ft = down / 9.81 * .6, hard = HARD[L.surf(h.x + v[HD * 3] * ft, h.z + v[HD * 3 + 2] * ft)] ?? 0;
    f.danger = !f.dead && !this.over && f.cradle < 0 && hv < -1.6 && hy > .22 && down * hard * this.guards(f) > SKULL * .8 ? down * hard : 0;
    const T = b.touch; for (let i = 0; i < T.length; i += 4) { let [p, n, surf, box] = [T[i], T[i + 1], T[i + 2], T[i + 3]]; if (typeof surf !== 'string') continue;
      if (box?.brk && n > (box.win ? 1.6 : 2.1)) this.wreck(box);
      if (p === HD) this.head(f, n, surf); else if (n > 1.6) { if (this.t > (f.thudT || 0)) { f.thudT = this.t + .16; this.emit('thud', { id: f.id, n, surf, ...b.at(p) }); if (p === CH || p === PE) this.bruise(f, n); } } }
    // Falling immortal: whoever is underneath is the mattress
    if (f.diving > 0) for (const e of this.fighters) if (e !== f && this.up(e) && Math.hypot(e.x - b.p[CH * 3], e.z - b.p[CH * 3 + 2]) < .62) { f.diving = 0; f.tuck = 1; if (e.state === 'dodge' && e.st < .34) continue; const G = f.style.sig; this.emit('hit', { id: e.id, by: f.id, heavy: true, part: 'body', ...b.at(CH) }); this.hurt(f, e, G.dmg); if (!e.out) { this.tip(e, v[CH * 3], v[CH * 3 + 2], G.push); this.stagger(e, .5); } b.all(-v[CH * 3] * .5, 0, -v[CH * 3 + 2] * .5); }
    if (b.wet) { if (!f.wetT) { this.emit('splash', { id: f.id, x: h.x, z: h.z }); this.unhat(f, 0, 0); } f.wetT += DT; f.diving = 0; for (let i = 0; i < N; i++) { const j = i * 3, y = -1.35 + (i === HD ? .22 : i === NK || i === CH ? .02 : -.12); v[j + 1] += (y - b.p[j + 1]) * 30 * DT; v[j] *= .985; v[j + 1] *= .95; v[j + 2] *= .985; } if (f.z < L.water + .7) for (let i = 0; i < N; i++) v[i * 3 + 2] += .6 * DT; if (!f.out) { f.out = 'canal'; f.outT = this.t; this.emit('swim', { id: f.id, by: f.last && this.t - f.last.t < 5 ? f.last.id : -1 }); } return; }
    if (f.out) return; const sp = Math.hypot(v[0], v[1], v[2]) + Math.hypot(v[HD * 3], v[HD * 3 + 1], v[HD * 3 + 2]); f.low = sp < 1.4 ? f.low + DT : 0; if (f.st > .8 && f.low > .25 + f.dr * .09 + (this.groggy(f) ? .5 : 0) || f.st > 4) this.rise(f);
  }
  bruise(f, n) { if (f.out || this.over) return; f.lights -= Math.max(0, n - 2.4) * 1.5 * (f.style.ukemi || 1); if (f.lights <= 0) this.ko(f, 'fall'); }
  head(f, n, surf) {
    if (f.headT > 0 || f.dead) return; const hard = HARD[surf] ?? .8, s = n * hard * this.guards(f); if (n < 1.3) return; f.headT = .2; const by = f.last && this.t - f.last.t < 6 ? f.last.id : -1, spot = f.body.at(HD); f.worst = Math.max(f.worst || 0, s);
    this.emit('head', { id: f.id, n, sev: s, surf, tuck: f.tuck > 0, caught: f.cradle >= 0, by, ...spot }); if (s > 2.2 && f.hats.length) this.unhat(f, f.body.v[HD * 3], f.body.v[HD * 3 + 2]);
    if (this.over || f.cradle >= 0) return;
    if (s > SKULL) { f.dead = true; f.lights = 0; f.out = 'dead'; f.outT = this.t; this.emit('dead', { id: f.id, by, surf, ...spot }); this.over = { t: 0, dead: f.id, blame: by >= 0 && by !== f.id ? by : -1, surf, team: -1, why: 'dead' }; return; }
    f.lights -= Math.max(0, s - 1.4) * 8.5; if (f.lights <= 0 && !f.out) this.ko(f, 'floor');
  }
  rise(f, quick) { const b = f.body, h = b.at(HD); f.x = b.p[0]; f.z = b.p[2]; f.y = this.L.ground(f.x, f.z); f.lx = f.lz = f.lvx = f.lvz = f.vx = f.vz = 0; f.yaw = Math.atan2(h.x - f.x, h.z - f.z); f.pose.set(KNEEL); this.block(f, 0, 0); this.state(f, 'rise', quick || .95 + f.dr * .12); this.plant(f); f.spin = 0; f.cradle = -1; f.danger = 0; }
  wreck(b) { if (b.gone) return; b.gone = true; this.emit('wreck', { box: this.L.boxes.indexOf(b) }); this.L.regrid(); if (!b.win) for (const p of this.props) if (!p.gone && p.type !== 'hat' && p.x > b.x0 - .1 && p.x < b.x1 + .1 && p.z > b.z0 - .1 && p.z < b.z1 + .1 && p.y > b.y1 - .1) { p.rest = false; p.vx = this.r() * 2 - 1; p.vz = this.r() * 2 - 1; p.vy = 1.5; p.wx = 5; p.tip = true; } }

  fly(p) {
    if (p.rest) return; const dt = DT, L = this.L; p.vy -= 9.81 * dt * (p.type === 'hat' ? .55 : 1); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.rz += p.wz * dt; if (p.type === 'hat') { p.vx *= .995; p.vz *= .995; }
    const g = L.ground(p.x, p.z); p.x = clamp(p.x, L.x0 + .1, L.x1 - .1); p.z = Math.max(p.z, L.z0 + .1);
    if (p.thrown) for (const e of this.fighters) if (e.id !== p.by && this.up(e)) { const c = e.body.at(CH), h = e.body.at(HD); if (Math.hypot(p.x - c.x, p.z - c.z) < .3 && p.y > c.y - .5 && p.y < h.y + .15) { if (e.state === 'dodge' && e.st < .34) continue; const by = this.fighters[p.by]; this.emit('hit', { id: e.id, by: p.by, heavy: false, part: 'body', x: p.x, y: p.y, z: p.z }); this.tip(e, p.vx, p.vz, 1.7); this.hurt(by, e, 11); if (!e.out) this.stagger(e, .4); by.stat.hits++; p.gone = true; this.emit('glass', { x: p.x, y: p.y, z: p.z }); return; } }
    for (const b of L.boxes) { if (b.gone) continue; const r = .09; if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r || p.y < b.y0 - r || p.y > b.y1 + .02) continue; if (p.vy <= 0 && p.y > b.y1 - .15) { p.y = b.y1; this.lay(p, b.y1); } else { if (p.thrown && b.win) { this.wreck(b); continue; } if (p.thrown || p.type !== 'hat' && p.type !== 'stool' && Math.hypot(p.vx, p.vz) > 4) { p.gone = true; this.emit('glass', { x: p.x, y: p.y, z: p.z }); return; } const e = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], k = e.indexOf(Math.min(...e)); if (k < 2) { p.x += k ? e[1] + r : -e[0] - r; p.vx *= -.3; } else { p.z += k === 3 ? e[3] + r : -e[2] - r; p.vz *= -.3; } } }
    if (p.y <= g) { p.y = g; if (L.surf(p.x, p.z) === 'water') { p.vx *= .97; p.vz *= .97; p.vy = 0; p.wx *= .9; p.wz *= .9; p.wet = true; if (p.type !== 'hat' && p.type !== 'stool') p.gone = true; return; } this.lay(p, g); }
  }
  lay(p) { // hits a surface
    const glass = p.type === 'pint' || p.type === 'bottle'; if (glass && (p.vy < -2.6 || p.thrown)) { p.gone = true; this.emit('glass', { x: p.x, y: p.y, z: p.z, beer: p.type === 'pint' }); return; }
    if (p.vy < -1) { p.vy *= -.28; this.emit('clatter', { what: p.type, x: p.x, z: p.z }); } else p.vy = 0; p.vx *= p.vy ? .7 : .93; p.vz *= p.vy ? .7 : .93; p.wx *= .8; p.wz *= .8;
    if (!p.vy) { const side = p.type === 'stool' && p.tip ? Math.PI / 2 : 0, to = a => Math.round((a - side) / Math.PI) * Math.PI + side; p.rx = damp(p.rx, p.type === 'hat' ? Math.round(p.rx / TAU) * TAU : to(p.rx), 16, DT); p.rz = damp(p.rz, Math.round(p.rz / TAU) * TAU, 16, DT); if (Math.hypot(p.vx, p.vz) < .06) { p.rest = true; p.vx = p.vz = 0; } }
  }

  // ---- Who won ------------------------------------------------------------------------------------------------------
  judge() {
    if (this.o.free) return; if (this.mode === 'hats') {
      for (const f of this.fighters) if (f.out && f.out !== 'dead' && this.t - f.outT > 7) this.back(f);
      const T = this.score.findIndex(s => s >= this.goal); if (T >= 0) this.over = { t: 0, dead: -1, blame: -1, team: T, why: 'hats' }; return;
    }
    const left = [...new Set(this.fighters.filter(f => !f.out).map(f => f.team))]; if (left.length > 1) return; const still = this.fighters.filter(f => f.out && f.state === 'fall' && !f.wetT && f.cradle < 0 && this.t - f.outT < 2.2); if (still.length) return; // the last one has not landed yet
    const lastOut = this.fighters.filter(f => f.out).sort((a, b) => b.outT - a.outT)[0]; this.over = { t: 0, dead: -1, blame: -1, team: left[0] ?? -1, why: lastOut?.out || 'blow', last: lastOut?.id ?? -1, by: lastOut?.last?.id ?? -1 }; for (const f of this.fighters) if (!f.out && this.r() < .7) this.say(f, 'win');
  }
  back(f) { // out of the toilet and back into the fight
    const Z = this.Z, a = this.r() * TAU, n = this.spawn({ def: f.def, name: f.name, look: f.look, team: f.team, hat: f.hat, human: f.human, player: f.player, skill: f.skill, perks: [...f.perks], dr: Math.min(2.6, f.dr) }, f.id, clamp(Z.x + Math.cos(a) * 3, this.L.x0 + 1, this.L.x1 - 1), clamp(Z.z + Math.sin(a) * Z.w, this.L.z0 + 1, 8), a); n.stat = f.stat; n.in = f.in; n.seen.set(f.in.c); n.aimSeen = f.in.aimN; n.body.p = f.body.p; n.body.v = f.body.v; for (const k in n) f[k] = n[k]; this.block(f, 0, 0); this.plant(f); this.act(f, 0); f.body.want(f.pose, f); f.body.snap(); this.emit('back', { id: f.id });
  }
}

// Line-ups ------------------------------------------------------------------------------------------------------------
const TOPS = ['#7a2f28', '#38506e', '#5d6b3e', '#8a6a34', '#6a4a72', '#c9bfa8', '#33383d', '#a35a34'], SKINS = ['#e2a688', '#d99a78', '#b87f58', '#8a5a3c', '#e8b598', '#c98f6c'], HAIRS = ['#3a2718', '#6b4a2c', '#17130f', '#b9a27a', '#a99c88', '#8f3a1c'];
export function regular(hat, r, n) { const base = pick(FIGHTERS.filter(f => f.hat === hat), r), tall = .93 + r() * .16; return { def: base, hat, name: REGULARS[n % REGULARS.length], look: { ...base.look, h: tall, w: clamp(base.look.w + r() * .3 - .15, .85, 1.35), belly: clamp(r() * 1.1 - .1), skin: pick(SKINS, r), hair: pick(HAIRS, r), cut: pick(['short', 'long', 'bald', 'ring', 'bun', 'tail'], r), beard: pick([null, null, 'full', 'tash', 'stub', 'goat'], r), glasses: r() < .25 ? 1 : 0, top: pick(TOPS, r), apron: null, stripe: null, plaid: r() < .3 ? '#1c1512' : null } }; }
export function side(hat, count, r, not = []) { const own = FIGHTERS.filter(f => f.hat === hat && !not.includes(f.id)).map(def => ({ def, hat })), out = own.slice(0, count); let k = Math.floor(r() * REGULARS.length); while (out.length < count) out.push(regular(hat, r, k++)); return out; }
