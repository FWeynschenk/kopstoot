// Drawn over the picture: guards, warnings, bulbs, the glass, the bubble level, and what people think they are saying.
import { clamp, lerp } from './util.js';
import { CH, HD } from './body.js';
import { HATS, SKULL, TALK, GROUND } from './data.js';
import { NEED } from './sim.js';

const CREAM = '#f4e8cc', GOLD = '#e6c16a', RED = '#ff5038', DARK = 'rgba(18,14,10,.78)', FONT = '"Alegreya Sans", sans-serif', SWASH = '"Berkshire Swash", serif';
export class Hud {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); this.pop = []; this.talk = []; this.size(); addEventListener('resize', () => this.size()); this.glass = 0; this.lx = 0; this.lz = 0; }
  size() { const d = Math.min(2, devicePixelRatio || 1); this.d = d; this.c.width = innerWidth * d; this.c.height = innerHeight * d; this.w = innerWidth; this.h = innerHeight; this.k = clamp(innerHeight / 800, .8, 1.35); }
  say(id, kind, n) { const l = TALK[kind]; if (!l) return ''; const text = l[n % l.length]; this.talk = this.talk.filter(b => b.id !== id); this.talk.push({ id, text, t: 0, loud: kind === 'yell' }); return text; }
  float(text, x, y, z, c = CREAM, big = 1) { this.pop.push({ text, x, y, z, c, big, t: 0 }); if (this.pop.length > 14) this.pop.shift(); }
  text(s, x, y, px, c = CREAM, al = 'center', font = `800 ${px}px ${FONT}`) { const g = this.g; g.font = font; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * .24; g.strokeStyle = 'rgba(14,10,7,.8)'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
  arc(x, y, r, side, w, c) { const g = this.g, m = side === 'h' ? -Math.PI / 2 : side === 'l' ? Math.PI * .86 : Math.PI * .14; g.beginPath(); g.arc(x, y, r, m - .5, m + .5); g.lineWidth = w + 4; g.strokeStyle = 'rgba(12,9,6,.6)'; g.lineCap = 'butt'; g.stroke(); g.beginPath(); g.arc(x, y, r, m - .47, m + .47); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }

  // V: the fight, me: my fighter or null, at(x, y, z): place on screen
  draw(V, me, at, dt, o) {
    const g = this.g, K = this.k, W = this.w, H = this.h; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, W, H); if (o.off) return;
    const spot = (f, i, up = 0) => at(f.body.p[i * 3], f.body.p[i * 3 + 1] + up, f.body.p[i * 3 + 2]);
    const T = me && V.fighters[me.tgt];
    for (const f of V.fighters) {
      if (f === me || f.dead) continue; const p = spot(f, HD, .36); if (!p || f.out) continue; const mate = me && f.team === me.team, near = f === T, c = HATS[f.hat]?.css || CREAM, s = clamp(3.4 / p.d, .45, 1.25) * K;
      if (near || mate || p.d < 7) { this.text(f.name, p.x, p.y - 13 * s, Math.max(13, 17 * s), mate ? c : CREAM); this.bulbs(p.x, p.y + 3 * s, f.lights, 5, 10 * s, 3.6 * s); if (f.lights < 24 && f.state !== 'fall') this.text('seeing stars', p.x, p.y + 17 * s, Math.max(13, 14 * s), GOLD); }
      if (V.over || mate || !me || me.out) continue;
      const q = spot(f, CH, .02), A = f.att, mine = A && f.tgt === me.id; if (!q) continue; const r = clamp(150 / q.d, 26, 78) * K;
      if (near) for (const d of ['h', 'l', 'r']) { const shows = NEED[d]; this.arc(q.x, q.y, r, d, 5 * K, f.guard === shows && f.state === 'idle' ? 'rgba(244,232,204,.95)' : 'rgba(244,232,204,.3)'); } // their hands, seen from the front
      if (mine && !A.done && A.t < A.W + .1) { const u = clamp(A.t / A.W), hot = A.W - A.t < .3; if (A.m.unblock) { g.beginPath(); g.arc(q.x, q.y, r * lerp(1.7, 1, u), 0, 7); g.lineWidth = 7 * K; g.strokeStyle = '#ff9a2e'; g.stroke(); this.text('dodge!', q.x, q.y - r - 16 * K, 19 * K, '#ffb45e'); } else this.arc(q.x, q.y, r + lerp(16, 0, u) * K, NEED[A.dir], (A.m.light ? 8 : 13) * K, hot && !A.m.light ? '#fff6e0' : RED); }
    }
    for (const f of V.fighters) if (f.danger && !V.over) { const p = spot(f, HD); if (!p) continue; const r = (30 + Math.sin(V.t * 40) * 5) * K; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.lineWidth = 5; g.strokeStyle = RED; g.stroke(); if (f === me) this.text('SPACE  tuck your chin!', p.x, p.y - r - 18 * K, 26 * K, '#fff'); else if (o.use?.do === 'catch') this.text('E  catch the head!', p.x, p.y - r - 18 * K, 28 * K, '#fff'); else this.text('that will hurt', p.x, p.y - r - 14 * K, 17 * K, RED); }
    if (me && !me.out && !V.over) {
      const q = spot(me, CH, .05); if (q && ['idle', 'attack', 'hit', 'dodge'].includes(me.state)) for (const d of ['h', 'l', 'r']) this.arc(q.x, q.y, 54 * K, d, 6 * K, me.guard === d ? GOLD : 'rgba(244,232,204,.28)');
      if (o.use && o.use.do !== 'catch') { const t = { help: 'help up', hat: 'take the hat', pint: 'drink', bottle: 'take the bottle', stool: 'take the stool' }[o.use.do], p = o.use.prop ? at(o.use.prop.x, o.use.prop.y + .3, o.use.prop.z) : spot(V.fighters[o.use.id], HD, .3); if (p) this.text('E  ' + t, p.x, p.y, 17 * K, GOLD); }
      if (T && T.lights < 24 && !T.out && T.state !== 'fall' && T.state !== 'hugged' && Math.hypot(T.x - me.x, T.z - me.z) < 2.2 && me.state === 'idle') this.text('F  hug it out', W / 2, H * .7, 24 * K, GOLD);
      if (me.state === 'held' && me.st < .5) this.text('F  break free!', W / 2, H * .7, 28 * K, '#fff'); if (me.state === 'hold') this.text('W A S D + F  throw,  right click  knee', W / 2, H * .72, 20 * K, CREAM);
      if (me.item) this.text(me.item === 'stool' ? 'right click  swing the stool' : 'click  throw the bottle', W / 2, H * .78, 18 * K, CREAM);
    }
    if (me) this.vitals(me, dt, o); this.sides(V, me);
    for (const b of this.talk) { b.t += dt; const f = V.fighters[b.id], p = f && spot(f, HD, .5); if (!p || b.t > 2.3) continue; const s = (b.loud ? 21 : 17) * K, y = p.y - 30 * K - Math.min(b.t * 40, 10); g.font = `800 ${s}px ${FONT}`; const w = g.measureText(b.text).width / 2 + 11; g.globalAlpha = clamp((2.3 - b.t) * 3); g.fillStyle = CREAM; g.beginPath(); g.roundRect(p.x - w, y - s * .78, w * 2, s * 1.5, 9); g.moveTo(p.x - 7, y + s * .7); g.lineTo(p.x + 7, y + s * .7); g.lineTo(p.x, y + s * .7 + 10); g.fill(); g.fillStyle = '#231710'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, p.x, y); g.globalAlpha = 1; } this.talk = this.talk.filter(b => b.t < 2.3);
    for (const b of this.pop) { b.t += dt; const p = at(b.x, b.y + b.t * .45, b.z); if (!p) continue; g.globalAlpha = clamp((1.7 - b.t) * 2.5); this.text(b.text, p.x, p.y, 19 * K * b.big, b.c); g.globalAlpha = 1; } this.pop = this.pop.filter(b => b.t < 1.7);
  }
  bulbs(x, y, v, n, gap, r) { const g = this.g; for (let i = 0; i < n; i++) { const on = clamp(v / 100 * n - i), px = x + (i - (n - 1) / 2) * gap; g.beginPath(); g.arc(px, y, r + 1.6, 0, 7); g.fillStyle = 'rgba(14,10,7,.8)'; g.fill(); g.beginPath(); g.arc(px, y, r, 0, 7); g.fillStyle = on > .05 ? `rgb(${120 + 135 * on},${90 + 124 * on},${50 + 70 * on})` : '#3a3028'; g.fill(); } }
  vitals(f, dt, o) {
    const g = this.g, K = this.k, x = 26 * K, y = this.h - 122 * K, W = this.w; g.save();
    // the glass: how drunk you are
    this.glass += (f.dr - this.glass) * Math.min(1, dt * 4); const gx = x + 2, gy = y - 12 * K, gw = 58 * K, gh = 104 * K, fill = clamp(this.glass / 4.2), slosh = Math.sin(o.t * 3) * (2 + f.dr * 2); const wall = u => lerp(gw * .36, gw * .5, u), cx = gx + gw / 2;
    g.beginPath(); g.moveTo(cx - wall(1), gy); g.lineTo(cx - wall(0), gy + gh); g.lineTo(cx + wall(0), gy + gh); g.lineTo(cx + wall(1), gy); g.closePath(); g.fillStyle = 'rgba(20,16,12,.62)'; g.fill(); const ly = gy + gh - 5 - (gh - 14) * fill; g.save(); g.clip(); g.beginPath(); g.moveTo(cx - gw, ly - slosh); g.quadraticCurveTo(cx, ly + slosh * .6, cx + gw, ly + slosh); g.lineTo(cx + gw, gy + gh); g.lineTo(cx - gw, gy + gh); g.fillStyle = f.dr > 3.4 ? '#c2561c' : '#d9921f'; g.fill(); g.fillStyle = '#f7ecd2'; g.beginPath(); g.moveTo(cx - gw, ly - slosh - 9 * K); g.quadraticCurveTo(cx, ly + slosh * .6 - 11 * K, cx + gw, ly + slosh - 9 * K); g.lineTo(cx + gw, ly + slosh); g.quadraticCurveTo(cx, ly + slosh * .6, cx - gw, ly - slosh); g.fill(); g.restore(); g.beginPath(); g.moveTo(cx - wall(1), gy); g.lineTo(cx - wall(0), gy + gh); g.lineTo(cx + wall(0), gy + gh); g.lineTo(cx + wall(1), gy); g.lineWidth = 3; g.strokeStyle = 'rgba(244,232,204,.85)'; g.stroke();
    this.text(f.dr.toFixed(1) + '‰', cx, gy + gh * .62, 21 * K, '#fff'); if (f.dr > 3.6 && Math.sin(o.t * 9) > 0) this.text('one more and you pass out', cx + gw * .7, gy - 16 * K, 16 * K, RED, 'left');
    // lights and breath
    const bx = x + gw + 26 * K; g.textAlign = 'left'; for (let i = 0; i < 10; i++) { const on = clamp(f.lights / 10 - i), px = bx + 10 * K + i * 23 * K, py = y + 30 * K + Math.sin(i / 9 * Math.PI) * 8 * K; if (i) { const qx = px - 23 * K, qy = y + 30 * K + Math.sin((i - 1) / 9 * Math.PI) * 8 * K; g.beginPath(); g.moveTo(qx, qy - 9 * K); g.lineTo(px, py - 9 * K); g.lineWidth = 3; g.strokeStyle = '#14100c'; g.stroke(); } const fl = f.lights < 24 && Math.sin(o.t * 23 + i) > .4 ? .4 : 1; if (on > .05) { const q = g.createRadialGradient(px, py, 0, px, py, 19 * K); q.addColorStop(0, `rgba(255,214,130,${.55 * on * fl})`); q.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = q; g.fillRect(px - 20 * K, py - 20 * K, 40 * K, 40 * K); } g.fillStyle = '#14100c'; g.fillRect(px - 4 * K, py - 13 * K, 8 * K, 7 * K); g.beginPath(); g.arc(px, py, 8 * K, 0, 7); g.fillStyle = on > .05 ? `rgb(${lerp(110, 255, on * fl)},${lerp(80, 224, on * fl)},${lerp(40, 150, on * fl)})` : '#3d342b'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#14100c'; g.stroke(); }
    const wy = y + 60 * K, ww = 226 * K; g.fillStyle = 'rgba(20,16,12,.75)'; g.beginPath(); g.roundRect(bx, wy, ww, 13 * K, 6); g.fill(); g.fillStyle = f.wind < 20 ? '#c2561c' : '#a9c7c4'; g.beginPath(); g.roundRect(bx + 2, wy + 2, Math.max(4, (ww - 4) * f.wind / 100), 13 * K - 4, 4); g.fill(); this.text('breath', bx + 6 * K, wy + 25 * K, 15 * K, CREAM, 'left');
    const G = f.style.sig, ready = f.cool <= 0; this.text(`R  ${G.name}${ready ? '' : '  ' + Math.ceil(f.cool)}`, bx + ww, wy + 25 * K, 16 * K, ready ? GOLD : '#a89a80', 'right');
    // bubble level: where you are about to fall. Up on the dial is away from the camera.
    const R = 40 * K, X = W / 2, Y = this.h - 62 * K, c = Math.cos(o.yaw), s = Math.sin(o.yaw); this.lx = lerp(this.lx, -(f.lx * c - f.lz * s), .3); this.lz = lerp(this.lz, f.lx * s + f.lz * c, .3); const m = Math.hypot(this.lx, this.lz) / .62, bad = m > .55; g.beginPath(); g.arc(X, Y, R + 5 * K, 0, 7); g.fillStyle = '#b98a3a'; g.fill(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.fillStyle = bad ? '#8f3a1c' : '#6f7f2a'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(14,10,7,.7)'; for (const q of [.36, .68]) { g.beginPath(); g.arc(X, Y, R * q, 0, 7); g.stroke(); } const u = Math.min(1, m) / (m || 1) / .62 * R * .8; const px = X + this.lx * u, py = Y - this.lz * u; g.beginPath(); g.ellipse(px, py, 11 * K, 10 * K, 0, 0, 7); g.fillStyle = '#eef0c4'; g.fill(); g.beginPath(); g.arc(px - 3 * K, py - 3 * K, 3 * K, 0, 7); g.fillStyle = '#fff'; g.fill(); if (bad && f.state !== 'fall') this.text('walk after your head!', X, Y - R - 20 * K, 17 * K, '#fff'); g.restore();
  }
  sides(V, me) {
    const K = this.k, teams = [...new Set(V.fighters.map(f => f.team))]; if (V.fighters.length < 2) return; const n = teams.length; teams.forEach((t, i) => { const F = V.fighters.filter(f => f.team === t), c = HATS[F[0].hat]?.css || CREAM, x = this.w / 2 + (i - (n - 1) / 2) * 190 * K, y = 26 * K; if (V.mode === 'hats') { this.text(HATS[F[0].hat]?.name || F[0].name, x, y, 19 * K, c); this.text(`${V.score[t]} of ${V.goal}`, x, y + 25 * K, 23 * K); return; } if (F.length === 1 && n === 2) return; this.text(HATS[F[0].hat]?.name || F[0].name, x, y, 19 * K, c); F.forEach((f, k) => { const px = x + (k - (F.length - 1) / 2) * 20 * K, g = this.g; g.beginPath(); g.arc(px, y + 23 * K, 7 * K, 0, 7); g.fillStyle = f.dead ? '#111' : f.out ? '#4a4038' : c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#14100c'; g.stroke(); }); });
  }
}
export const blow = (surf, sev) => `${(GROUND[surf] || surf).replace(/^(the|an|a) /, '')} ${sev.toFixed(1)}`;
export { SKULL };
