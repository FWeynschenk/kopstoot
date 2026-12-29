// Lets the computer fight itself and prints what happened: who wins, how long it takes, how people end up.
// node tools/bots.mjs [fights per pair] [zone]
import { Sim, side } from '../src/sim.js';
import { FIGHTERS, byId } from '../src/data.js';
import { rng } from '../src/util.js';
import { spawn } from 'node:child_process';

export function fight(o) { const S = new Sim(o), seen = {}; let bad = 0; while (S.t < (o.max || 180) && !(S.over && S.over.t > .5)) { S.step(); for (const e of S.events) { seen[e.type] = (seen[e.type] || 0) + 1; if (e.type === 'head') (seen.sev ??= []).push([e.surf, +e.sev.toFixed(1), S.fighters[e.id].out]); } S.events.length = 0; for (const f of S.fighters) if (!Number.isFinite(f.body.p[0] + f.x + f.lights)) bad++; if (bad) throw new Error('not a number at ' + S.t); } return { S, seen }; }
const ZONES = ['bar', 'terrace', 'quay', 'lot'], n = +process.argv[2] || 3, zone = process.argv[3];
if (process.argv[1].endsWith('bots.mjs')) {
  if (!zone) { // one process per place, then add up the wins
    const t = Date.now(), win = {}; await Promise.all(ZONES.map(z => new Promise(done => { let out = ''; const p = spawn(process.execPath, [process.argv[1], n, z], { stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', d => out += d); p.on('close', c => { if (c) process.exitCode = 1; const [text, w] = out.split('#WINS'); console.log(text.trim()); for (const [k, [a, b]] of Object.entries(JSON.parse(w || '{}'))) { win[k] ??= [0, 0]; win[k][0] += a; win[k][1] += b; } done(); }); })));
    console.log('wins:', Object.entries(win).map(([k, [a, b]]) => `${byId(k).style} ${Math.round(a / b * 100)}%`).join(', '), `(${((Date.now() - t) / 1000).toFixed(0)}s)`);
  } else {
    const why = {}, sum = {}, sev = [], win = {}; let time = 0, k = 0;
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (let i = 0; i < n; i++) {
      const A = FIGHTERS[a], B = FIGHTERS[b], { S, seen } = fight({ map: zone === 'lot' ? 'truck' : 'cafe', zone, seed: a * 1000 + b * 100 + i + 7, fighters: [{ def: A, team: 0, dr: 1.8, skill: .5 }, { def: B, team: 1, dr: 1.8, skill: .5 }] });
      time += S.t; k++; const w = S.over ? S.over.why : 'time'; why[w] = (why[w] || 0) + 1; for (const e in seen) if (e === 'sev') sev.push(...seen.sev); else sum[e] = (sum[e] || 0) + seen[e];
      for (const [x, t] of [[A, 0], [B, 1]]) { win[x.id] ??= [0, 0]; win[x.id][1]++; if (S.over?.team === t) win[x.id][0]++; }
    }
    for (const e in sum) sum[e] = +(sum[e] / k).toFixed(1); for (const e of ['step', 'say', 'clatter', 'scrape', 'nope']) delete sum[e]; sev.sort((p, q) => q[1] - p[1]);
    console.log(`${zone}: ${k} fights of ${(time / k).toFixed(0)}s, ended by ${JSON.stringify(why)}\n  per fight ${JSON.stringify(sum)}\n  head blows ${sev.length}, worst ${JSON.stringify(sev.slice(0, 5))}, median ${sev[sev.length >> 1]?.[1]}`); console.log('#WINS' + JSON.stringify(win));
  }
}
