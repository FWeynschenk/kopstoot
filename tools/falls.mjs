// Drops people in every way the game knows and prints how hard the head lands (above SKULL is fatal).
import { Sim } from '../src/sim.js';
import { FIGHTERS, SKULL } from '../src/data.js';
const ways = {
  'knocked out standing': (S, v, f) => { S.tip(v, v.x - f.x, v.z - f.z, 2.1); v.last = { id: f.id, t: 0 }; S.ko(v, 'blow'); },
  'KO by hook': (S, v, f) => { S.ko(v, 'blow'); v.body.kick(3, 6, 1, 2); v.body.kick(2, 3, 0, 1); },
  'tipped over, awake': (S, v, f) => S.tip(v, v.x - f.x, v.z - f.z, 9),
  trip: (S, v, f) => { S.state(f, 'hold', 2); S.state(v, 'held', 2); f.hold = v.id; v.hold = f.id; S.toss(f, 'trip'); }, hip: (S, v, f) => { S.state(f, 'hold', 2); S.state(v, 'held', 2); f.hold = v.id; v.hold = f.id; S.toss(f, 'hip'); }, suplex: (S, v, f) => { S.state(f, 'hold', 2); S.state(v, 'held', 2); f.hold = v.id; v.hold = f.id; S.toss(f, 'suplex'); },
  shove: (S, v, f) => { S.state(f, 'hold', 2); S.state(v, 'held', 2); f.hold = v.id; v.hold = f.id; S.toss(f, 'shove'); }
};
for (const [zone, map] of [['bar', 'cafe'], ['terrace', 'cafe'], ['lot', 'truck']]) { console.log(zone, 'fatal above', SKULL);
  for (const w in ways) { const out = []; let falls = 0; for (let i = 0; i < 40; i++) { const S = new Sim({ map, zone, seed: i, free: true, fighters: [{ def: FIGHTERS[i % 8], team: 0, dr: 2, human: true }, { def: FIGHTERS[(i * 3 + 1) % 8], team: 1, dr: 2, human: true }] }), [f, v] = S.fighters; f.x = v.x - .8 * Math.cos(i); f.z = v.z - .8 * Math.sin(i); for (let k = 0; k < 40; k++) S.step(); S.events.length = 0; ways[w](S, v, f); let m = 0; for (let k = 0; k < 260; k++) S.step(); for (const e of S.events) if (e.id === v.id) { if (e.type === 'head') m = Math.max(m, e.sev); if (e.type === 'drop' || e.type === 'ko') falls = falls + 1; } out.push(m); }
    out.sort((a, b) => a - b); console.log('  ' + w.padEnd(22), 'median', out[20].toFixed(1), '90%', out[36].toFixed(1), 'max', out[39].toFixed(1), 'fatal', out.filter(x => x > SKULL).length + '/40', 'fell', falls); } }
