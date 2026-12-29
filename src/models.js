// People, hats, glasses and stools. A person is one skin over thirteen bones, and the bones follow the sixteen points
// of the body in body.js, so whatever the physics does to somebody, the trousers come along.
import { T, tex, canvas } from './gfx.js';
import { paint, ball, box, cyl, rod, ring, lathe, merge, move } from './geo.js';
import { HATS } from './data.js';
import { clamp, damp, lerp, wob } from './util.js';
import { PE, CH, NK, HD, SL, EL, HL, SR, ER, HR, JL, KL, FL, JR, KR, FR, Body } from './body.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), a = V(), b = V(), c = V(), d = V(), X = V(), Y = V(), Z = V(), fw = V(), up = V(), rt = V();
export const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0 }), shiny = new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .1 });

// ---- Hat --------------------------------------------------------------------------------------------------------
const hatTex = HATS.map(h => tex(512, 256, (g, w, H) => {
  g.fillStyle = h.mesh; g.fillRect(0, 0, w, H); g.fillStyle = '#0005'; for (let y = 0; y < H; y += 9) for (let x = 256 + (y / 9 % 2) * 5; x < w; x += 10) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  g.fillStyle = h.front; g.fillRect(0, 0, 256, H); g.strokeStyle = h.brim; g.lineWidth = 9; g.fillStyle = h.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(128, 0);
  if (h.id === 'diesel') { g.fillStyle = h.brim; g.fillRect(-82, 66, 98, 50); g.fillRect(20, 82, 42, 34); g.fillStyle = h.ink; for (const x of [-58, -20, 42]) { g.beginPath(); g.arc(x, 121, 13, 0, 7); g.fill(); } }
  if (h.id === 'haring') { g.fillStyle = h.mesh; g.beginPath(); g.ellipse(-6, 92, 62, 23, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(44, 92); g.lineTo(84, 66); g.lineTo(84, 118); g.fill(); g.fillStyle = h.front; g.beginPath(); g.arc(-44, 86, 6, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = h.front; for (const x of [-16, 2, 20]) { g.beginPath(); g.arc(x - 12, 92, 18, -.8, .8); g.stroke(); } }
  if (h.id === 'tulp') { g.fillStyle = h.brim; g.beginPath(); g.moveTo(-34, 58); g.quadraticCurveTo(-46, 116, 0, 116); g.quadraticCurveTo(46, 116, 34, 58); g.lineTo(16, 80); g.lineTo(0, 50); g.lineTo(-16, 80); g.fill(); g.strokeStyle = h.mesh; g.beginPath(); g.moveTo(0, 116); g.lineTo(0, 134); g.stroke(); }
  if (h.id === 'kroket') { g.fillStyle = '#b5651d'; g.save(); g.translate(0, 90); g.rotate(-.35); g.beginPath(); g.roundRect(-62, -23, 124, 46, 23); g.fill(); g.fillStyle = '#8a4510'; for (let i = 0; i < 26; i++) g.fillRect(-50 + (i * 37) % 100, -16 + (i * 23) % 32, 5, 4); g.restore(); }
  g.fillStyle = h.ink; g.font = `900 ${h.word.length > 5 ? 50 : 62}px "Alegreya Sans", sans-serif`; g.fillText(h.word, 0, 178, 158); g.restore();
}, false));
const hatMats = hatTex.map(t => new T.MeshStandardMaterial({ map: t, roughness: .8, side: T.DoubleSide, vertexColors: true }));
const hatGeo = (() => { // measured from the middle of the brow band, forward is +z
  const P = [], N = 32, M = 8; const at = (i, j) => { const t = i / N * Math.PI * 2, h = j / M, front = Math.cos(t), f = clamp((front - .28) * 3), A = h * 1.5707, R = .103 * Math.pow(Math.max(0, Math.cos(A)), .5), y = Math.pow(Math.sin(A), .9) * (.094 + .022 * f), bulge = 1 + f * .05 * Math.sin(h * 3.1); return [Math.sin(t) * R * .93 * bulge, y, Math.cos(t) * R * 1.12 * bulge, front]; };
  const pos = [], uv = [], colr = [], put = (i, j) => { const q = at(i, j), t = ((i / N + .5) % 1 - .5) * 2, f = Math.abs(t) < .36; pos.push(q[0], q[1], q[2]); return [t, j / M]; };
  for (let i = 0; i < N; i++) { const mid = ((i + .5) / N + .5) % 1 - .5, f = Math.abs(mid * 2) < .37; for (let j = 0; j < M; j++) for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const [t, h] = put(i + p, j + q); let s = ((i + p) / N + .5) - Math.floor((i + .5) / N + .5) - .5; uv.push(f ? .25 + s * 2 / .75 * .5 : .52 + ((s * 4) % .46 + .46) % .46, h * .98 + .01); colr.push(1, 1, 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.computeVertexNormals();
  const B = new T.PlaneGeometry(1, 1, 14, 6), p = B.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + .5, t = u * .86, R = .103 + v * .08 * Math.sqrt(1 - u * u * .72); p.setXYZ(i, Math.sin(t) * R * .95, .008 - v * .022 - u * u * .024 * (.4 + v), Math.cos(t) * R * 1.12); B.attributes.uv.setXY(i, .515, .02); } B.computeVertexNormals(); paint(B, '#fff');
  const btn = ball(0, .1, 0, .011, .006, .011, '#fff', 8); for (let i = 0; i < btn.attributes.uv.count; i++) btn.attributes.uv.setXY(i, .515, .02); return merge([g, B, btn]);
})();
export function hat(team) { const m = new T.Mesh(hatGeo, hatMats[team]); m.castShadow = true; return m; }

// ---- Skin over the bones ------------------------------------------------------------------------------------------
class Skin {
  constructor() { this.n = []; this.p = []; this.c = []; this.i = []; this.w = []; this.x = []; }
  // rings: [centre, x axis, y axis, rx, ry, colour(k) or colour, bone, bone2, weight of bone2]
  tube(rings, n = 14, caps = 3) {
    const start = this.p.length / 3, turn = rings[rings.length - 1][0].y < rings[0][0].y; rings.forEach(r => { for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, s = Math.sin(t) * r[3], q = Math.cos(t) * r[4], C = new T.Color(typeof r[5] === 'function' ? r[5](k, n) : r[5]); this.p.push(r[0].x + r[1].x * s + r[2].x * q, r[0].y + r[1].y * s + r[2].y * q, r[0].z + r[1].z * s + r[2].z * q); this.c.push(C.r, C.g, C.b); this.i.push(r[6], r[7] ?? r[6], 0, 0); this.w.push(1 - (r[8] || 0), r[8] || 0, 0, 0); } });
    for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < n; k++) { const A = start + j * n + k, B = start + j * n + (k + 1) % n, C = A + n, D = B + n; if (turn) this.x.push(A, D, B, A, C, D); else this.x.push(A, B, D, A, D, C); }
    const cap = (j, flip) => { const m = this.p.length / 3, r = rings[j], C = new T.Color(typeof r[5] === 'function' ? r[5](0, n) : r[5]); this.p.push(r[0].x, r[0].y, r[0].z); this.c.push(C.r, C.g, C.b); this.i.push(r[6], r[7] ?? r[6], 0, 0); this.w.push(1 - (r[8] || 0), r[8] || 0, 0, 0); for (let k = 0; k < n; k++) { const A = start + j * n + k, B = start + j * n + (k + 1) % n; if (flip !== turn) this.x.push(m, A, B); else this.x.push(m, B, A); } };
    if (caps & 1) cap(0, false); if (caps & 2) cap(rings.length - 1, true);
  }
  add(g, bone) { const s = this.p.length / 3, G = g.index ? g : g, P = G.attributes.position, C = G.attributes.color; for (let i = 0; i < P.count; i++) { this.n.push([this.p.length, G.attributes.normal.getX(i), G.attributes.normal.getY(i), G.attributes.normal.getZ(i)]); this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.c.push(C.getX(i), C.getY(i), C.getZ(i)); this.i.push(bone, 0, 0, 0); this.w.push(1, 0, 0, 0); } if (G.index) for (let i = 0; i < G.index.count; i++) this.x.push(s + G.index.getX(i)); else for (let i = 0; i < P.count; i++) this.x.push(s + i); }
  build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.i, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.w, 4)); g.setIndex(this.x); g.computeVertexNormals(); const N = g.attributes.normal.array; for (const [i, x, y, z] of this.n) { N[i] = x; N[i + 1] = y; N[i + 2] = z; } return g; }
}
const mul = (hex, k) => '#' + new T.Color(hex).multiplyScalar(k).getHexString(), blend = (h, i, k) => '#' + new T.Color(h).lerp(new T.Color(i), k).getHexString();

function headGeo(L) { // around the middle of the head, face towards +z
  const s = L.skin, red = blend(s, '#c23a28', .5), pink = blend(s, '#cf4a38', .28), g = [];
  g.push(paint(move(new T.SphereGeometry(1, 24, 18).scale(.082, .108, .098), 0, .012, -.004), s)); // skull
  const jaw = ball(0, -.055, .02, .066, .062, .07, s, 18); g.push(jaw); g.push(ball(0, -.098, .058, .026, .018, .02, s, 10));
  g.push(ball(-.042, -.03, .062, .027, .023, .024, pink, 10), ball(.042, -.03, .062, .027, .023, .024, pink, 10)); // cheeks
  g.push(ball(0, -.012, .104, .0165, .02, .021, red, 10), rod([0, .028, .084], [0, -.008, .108], .0105, s, 8), ball(-.013, -.018, .096, .0095, .009, .011, red, 8), ball(.013, -.018, .096, .0095, .009, .011, red, 8)); // the nose has been here before
  for (const k of [-1, 1]) { g.push(ball(k * .083, -.004, -.002, .011, .026, .017, pink, 8)); g.push(ball(k * .033, .021, .073, .0165, .0135, .013, '#e2d4ba', 12)); g.push(ball(k * .031, .019, .0842, .0072, .0075, .004, '#2a2018', 8)); const br = rod([k * .013, .04, .092], [k * .054, .043, .075], .0068, mul(L.hair, .8), 6); g.push(br); }
  g.push(rod([-.02, -.064, .0845], [.02, -.064, .0845], .0055, blend(s, '#8a2a20', .55), 6));
  const H = L.hair, cap = (rx, ry, rz, y, z, from = 0) => { const q = new T.SphereGeometry(1, 22, 14, 0, Math.PI * 2, 0, Math.PI * .56); q.rotateX(-.42 - from); q.scale(rx, ry, rz); q.translate(0, y, z); return paint(q, H, (x, Y, z) => .75 + .35 * Math.abs(Math.sin(Math.atan2(x, z) * 9))); };
  if (L.cut !== 'bald' && L.cut !== 'ring') g.push(cap(.09, .117, .107, .014, -.008));
  if (L.cut === 'ring') for (let i = 0; i < 9; i++) { const t = Math.PI * (.32 + i * .17); g.push(ball(Math.sin(t) * .079, -.005, Math.cos(t) * .09 - .004, .017, .03, .017, H, 7)); }
  if (L.cut === 'long') { for (let i = 0; i < 9; i++) { const t = Math.PI * (.42 + i * .145); g.push(ball(Math.sin(t) * .083, -.06 - (i % 2) * .01, Math.cos(t) * .088 - .01, .024, .085, .024, mul(H, .85 + (i % 3) * .1), 7)); } }
  if (L.cut === 'tail') { g.push(ball(0, .03, -.115, .024, .024, .024, H, 8), ball(0, -.03, -.135, .022, .062, .022, H, 8), ball(.004, -.09, -.125, .014, .036, .014, H, 8)); }
  if (L.cut === 'bun') { g.push(ball(0, .015, -.12, .036, .034, .034, H, 10)); for (const k of [-1, 1]) g.push(ball(k * .08, .0, .02, .016, .036, .026, H, 8)); }
  if (L.beard === 'full') { const q = new T.SphereGeometry(1, 20, 12, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5); q.scale(.079, .1, .085); q.translate(0, -.038, .014); g.push(paint(q, H, (x, y, z) => .8 + .3 * Math.abs(Math.sin(x * 160 + y * 90)))); g.push(rod([-.036, -.05, .083], [.036, -.05, .083], .0115, H, 8)); }
  if (L.beard === 'tash') g.push(ball(-.021, -.045, .09, .024, .0115, .013, H, 8), ball(.021, -.045, .09, .024, .0115, .013, H, 8), ball(-.045, -.056, .078, .011, .014, .01, H, 6), ball(.045, -.056, .078, .011, .014, .01, H, 6));
  if (L.beard === 'goat') g.push(ball(0, -.105, .07, .019, .032, .017, H, 8)); if (L.beard === 'stub') g.push(ball(0, -.058, .0225, .0672, .0625, .0702, blend(s, H, .3), 16));
  if (L.glasses) { for (const k of [-1, 1]) g.push(ring(k * .034, .019, .097, .024, .0036, '#3a2412', 'z'), rod([k * .058, .022, .09], [k * .083, .018, .0], .0032, '#3a2412', 4)); g.push(rod([-.011, .022, .1], [.011, .022, .1], .0032, '#3a2412', 4)); }
  return merge(g);
}
const lidGeo = new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);

const D0 = V(), hold = new T.Matrix4();
function frame(m, o, dir, hint) { Y.copy(dir).normalize(); Z.copy(hint).addScaledVector(Y, -hint.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(.01, 0, 1); Z.normalize(); X.crossVectors(Y, Z); m.makeBasis(X, Y, Z); m.setPosition(o); return m; }
// Matrices of all bones from the sixteen points. face: where somebody awake looks, or null.
function bones(p, out, face) {
  const g = (i, v) => v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); g(PE, a); g(CH, b); g(NK, c);
  g(SR, rt).sub(g(SL, d)); up.copy(b).sub(a).normalize(); fw.crossVectors(up, rt).normalize(); const cf = fw.clone(), cu = up.clone(), hr = V(p[JR * 3] - p[JL * 3], p[JR * 3 + 1] - p[JL * 3 + 1], p[JR * 3 + 2] - p[JL * 3 + 2]), hf = V().crossVectors(up, hr).normalize();
  frame(out[0], a, up, hf); D0.copy(c).sub(b); frame(out[1], b, D0.lerp(up, .5), cf);
  const h = V(p[HD * 3], p[HD * 3 + 1], p[HD * 3 + 2]), hu = h.clone().sub(c).normalize(); const look = cf.clone(); if (face) look.lerp(face, .75); frame(out[2], h, hu.addScaledVector(cf, -.12), look);
  const limb = (k, i, j, n, h1) => { const A = V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), B = V(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]), C = V(p[n * 3], p[n * 3 + 1], p[n * 3 + 2]); frame(out[k], A, V().subVectors(B, A), h1); frame(out[k + 2], B, V().subVectors(C, B), h1); };
  const ah = cu.clone().sub(cf), lh = hf.clone().add(cu); limb(3, SL, EL, HL, ah); limb(4, SR, ER, HR, ah); limb(7, JL, KL, FL, lh); limb(8, JR, KR, FR, lh);
  for (const [k, K, F] of [[11, KL, FL], [12, KR, FR]]) { const f = V(p[F * 3], p[F * 3 + 1], p[F * 3 + 2]), s = V(p[K * 3], p[K * 3 + 1], p[K * 3 + 2]).sub(f).normalize(); const flat = clamp((s.y - .35) * 2.2); s.lerp(V(0, 1, 0), flat * .75); frame(out[k], f, s, hf.clone().addScaledVector(V(0, 1, 0), (1 - flat) * .8)); }
}

export class Person {
  constructor(look, team, scene) {
    this.look = look; this.team = team; const B = new Body(look), D = B.d, S = look.h, w = lerp(1, look.w, .75), be = look.belly;
    // bind pose: standing, arms down, facing +z, so their right is -x
    const p = B.p, put = (i, x, y, z = 0) => { p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; }, y0 = D.stand, yc = y0 + D.spine, yn = yc + D.neck; put(PE, 0, y0); put(CH, 0, yc); put(NK, 0, yn); put(HD, 0, yn + D.head, .02);
    for (const [k, S_, E, H, J, K, F] of [[1, SL, EL, HL, JL, KL, FL], [-1, SR, ER, HR, JR, KR, FR]]) { const sx = k * D.shw, sy = yc + D.shy; put(S_, sx, sy); put(E, sx + k * .05, sy - D.arm * .985); put(H, sx + k * .07, sy - (D.arm + D.fore) * .985, .02); put(J, k * D.hip, y0 - .02); put(K, k * D.hip * 1.05, y0 - .02 - D.thigh * .99, .01); put(F, k * D.hip * 1.1, y0 - .02 - (D.thigh + D.shin) * .985); }
    const inv = Array.from({ length: 13 }, () => new T.Matrix4()); bones(p, inv, null); this.bindHead = inv[2].clone(); for (const m of inv) m.invert();
    const G = new Skin(), sx = V(1, 0, 0), sz = V(0, 0, 1), leg = look.leg, top = look.top, skin = look.skin, o = (x, y, z = 0) => V(x, y, z);
    const shirt = (y, k, n) => { const f = k / n; if (look.apron && (f < .2 || f > .8) && y < .36) return look.apron; if (look.apron && y >= .36 && (Math.abs(f - .12) < .03 || Math.abs(f - .88) < .03)) return look.apron; if (look.stripe) return Math.floor(y / .045) % 2 ? look.stripe : top; if (look.plaid) return (Math.floor(y / .05) % 3 === 0) !== (k % 4 === 0) ? blend(top, look.plaid, .6) : top; return y < .1 ? mul(top, .85) : top; };
    const rows = []; for (const [y, rx, rz, z, kind] of [[-.13, .06, .07, 0, 0], [-.1, .135, .11, 0, 0], [-.04, .165, .128, -.008, 0], [.02, .165, .128, 0, 0], [.035, .166, .13, 0, 2], [.055, .166, .13, 0, 2], [.05, .172 + be * .02, .134 + be * .03, be * .025, 1], [.09, .172 + be * .035, .134 + be * .06, be * .05, 1], [.14, .17 + be * .04, .132 + be * .075, be * .06, 1], [.19, .168 + be * .032, .13 + be * .07, be * .055, 1], [.24, .168 + be * .02, .128 + be * .052, be * .04, 1], [.29, .172 + be * .008, .128 + be * .032, be * .025, 1], [.34, .178, .13 + be * .014, .012, 1], [.39, .183, .13, .01, 1], [.44, .182, .124, .004, 1], [.49, .168, .11, 0, 1], [.53, .136, .092, -.004, 1], [.56, .095, .074, -.004, 1], [.575, .068, .064, 0, 1]]) { const W = Math.max(1, w), t = clamp((y - .04) / .3); rows.push([o(0, y0 + y * S, z), sx, sz, rx * W, rz * lerp(1, W, .7), kind === 0 ? leg : kind === 2 ? '#1c1410' : (k, n) => shirt(y, k, n), 0, 1, t]); }
    G.tube(rows, 28);
    G.tube([[o(0, yn - .05, -.004), sx, sz, .056, .058, skin, 1], [o(0, yn, 0), sx, sz, .051, .054, skin, 1, 2, .3], [o(0, yn + .05, .006), sx, sz, .05, .054, skin, 1, 2, .7], [o(0, yn + .11, .01), sx, sz, .05, .055, skin, 2]], 14);
    for (const [k, i, u, f, th, sh, ft] of [[1, SL, 3, 5, 7, 9, 11], [-1, SR, 4, 6, 8, 10, 12]]) {
      const q = n => V(p[n * 3], p[n * 3 + 1], p[n * 3 + 2]), A = q(i), E = q(i + 1), H = q(i + 2), arm = [], M = lerp(1, w, .7), long = look.plaid || look.stripe || look.apron ? .78 : .45, J = q(k > 0 ? JL : JR), K = q(k > 0 ? KL : KR), F = q(k > 0 ? FL : FR);
      for (const [t, r] of [[-.13, .035], [-.1, .055], [-.02, .067], [.1, .066], [.25, .061], [.4, .055], [.47, .053], [.53, .05], [.6, .052], [.7, .049], [.8, .043], [.9, .036], [1, .032]]) { const c1 = t < .5 ? A.clone().lerp(E, t * 2) : E.clone().lerp(H, t * 2 - 1), cl = t < long, R = r * M + (cl ? .006 : 0); arm.push([c1, sx, sz, R, R, cl ? (kk, n) => shirt(look.stripe ? c1.y - y0 : .3 + t, kk + 3, n) : skin, u, f, clamp((t - .42) / .16)]); if (cl && t + .13 > long) arm.push([c1.clone(), sx, sz, R * .86, R * .86, skin, u, f, clamp((t - .42) / .16)]); }
      G.tube(arm, 12); const hx = H.x, hy = H.y - .035, hz = H.z; G.add(merge([ball(hx, hy, hz, .036 * M, .05, .044 * M, skin, 12), ball(hx, hy - .022, hz + .02, .033 * M, .026, .03 * M, skin, 10), ball(hx - k * .012, hy + .004, hz + .042, .0145, .027, .0145, blend(skin, '#c23a28', .12), 8)]), f);
      const l = []; for (const [t, r] of [[-.06, .09], [.05, .096], [.18, .089], [.32, .077], [.43, .068], [.5, .064], [.57, .062], [.68, .062], [.8, .056], [.9, .054], [.97, .058]]) { const c1 = t < .5 ? J.clone().lerp(K, t * 2) : K.clone().lerp(F, t * 2 - 1); l.push([c1, sx, sz, r * lerp(1, w, .6), r * lerp(1, w, .5), t > .94 ? mul(leg, .7) : k * t % .3 > .28 ? mul(leg, .85) : leg, th, sh, clamp((t - .42) / .16)]); } G.tube(l, 14);
      const shoe = new T.SphereGeometry(1, 16, 12), P = shoe.attributes.position; for (let n = 0; n < P.count; n++) { let x = P.getX(n), y = P.getY(n), z = P.getZ(n); const toe = clamp(z), h = z > 0 ? 1 - toe * .42 : 1; y = Math.max(y * h, -.62); P.setXYZ(n, x * (.046 + toe * .008), y * .062, z * .135 + .045); } shoe.computeVertexNormals(); const sc = new T.Color(look.shoe); G.add(paint(move(shoe, F.x, F.y - .018, F.z), '#fff', (x, y) => 1), ft); const start = G.c.length - P.count * 3; for (let n = 0; n < P.count; n++) { const s = P.getY(n) < F.y - .046; G.c[start + n * 3] = s ? .55 : sc.r; G.c[start + n * 3 + 1] = s ? .5 : sc.g; G.c[start + n * 3 + 2] = s ? .4 : sc.b; }
    }
    this.B = Array.from({ length: 13 }, () => new T.Bone()); for (const n of this.B) n.matrixAutoUpdate = false; const mesh = this.mesh = new T.SkinnedMesh(G.build(), cloth); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; this.sk = new T.Skeleton(this.B, inv); this.g = new T.Group(); this.g.add(mesh, ...this.B); mesh.bind(this.sk, new T.Matrix4());
    this.head = new T.Group(); this.head.matrixAutoUpdate = false; const hm = new T.Mesh(headGeo(look), cloth); hm.castShadow = true; hm.receiveShadow = true; this.head.add(hm);
    const lm = new T.MeshStandardMaterial({ color: blend(look.skin, '#b04a3a', .22), roughness: .8, side: T.DoubleSide }); this.lids = [-1, 1].map(k => { const m = new T.Mesh(lidGeo, lm); m.scale.set(.0185, .0155, .015); m.position.set(k * .033, .021, .073); this.head.add(m); return m; });
    this.mouth = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshStandardMaterial({ color: '#4a100c', roughness: .6 })); this.mouth.position.set(0, -.066, .082); this.mouth.scale.set(.018, .003, .008); this.head.add(this.mouth); this.hats = new T.Group(); this.hats.position.set(0, .064, -.006); this.hats.rotation.x = -.26; this.head.add(this.hats); this.g.add(this.head);
    this.M = Array.from({ length: 13 }, () => new T.Matrix4()); this.open = 0; this.lid = .5; this.key = ''; this.item = null; scene.add(this.g); this.scene = scene; this.f = V(); this.s = lerp(1, S, .5) * 1.06;
  }
  // p: points. o: { face, eyes 0..1 open, mouth 0..1, hats, item, dt, t }
  set(p, o) {
    bones(p, this.M, o.face); for (let i = 0; i < 13; i++) { this.B[i].matrix.copy(this.M[i]); this.B[i].matrixWorldNeedsUpdate = true; }
    this.head.matrix.copy(this.M[2]).scale(D0.set(this.s, this.s, this.s)); this.head.matrixWorldNeedsUpdate = true;
    this.open = damp(this.open, o.mouth, 14, o.dt); this.mouth.scale.set(.014 + this.open * .008, .002 + this.open * .02, .009); this.lid = damp(this.lid, o.eyes, 12, o.dt); const blink = (o.t * .37 + p[0] * 0 + this.team * .21 + this.look.h * 9) % 1 < .03 ? 0 : 1; for (let i = 0; i < 2; i++) this.lids[i].rotation.x = lerp(1.62, .15, this.lid * blink * (i ? 1 : .92));
    const key = o.hats.join(); if (key !== this.key) { this.key = key; this.hats.clear(); o.hats.forEach((h, i) => { const m = hat(h); m.position.set(((i * 7) % 3 - 1) * .006, i * .046, i * .004); m.rotation.set(0, i ? ((i * 37) % 10 - 5) * .06 : .08, i ? ((i * 53) % 10 - 5) * .025 : 0); this.hats.add(m); }); }
    if (o.item !== this.itemK) { this.itemK = o.item; if (this.item) { this.g.remove(this.item); this.item = null; } if (o.item) { this.item = prop(o.item); this.item.matrixAutoUpdate = false; this.g.add(this.item); } }
    if (this.item) { hold.makeRotationX(o.item === 'stool' ? 1.7 : o.item === 'pint' ? 1.45 : 2.0).setPosition(0, .09, o.item === 'stool' ? .05 : .04); this.item.matrix.copy(this.M[6]).setPosition(p[HR * 3], p[HR * 3 + 1], p[HR * 3 + 2]).multiply(hold); this.item.matrixWorldNeedsUpdate = true; }
  }
  remove() { this.scene.remove(this.g); this.mesh.geometry.dispose(); this.sk.dispose(); this.head.children[0].geometry.dispose(); }
}

// ---- Things ---------------------------------------------------------------------------------------------------------
const glassM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: 0, emissive: '#c8731a', emissiveIntensity: .16 });
const GEO = {
  pint: merge([lathe([[0, 0], [.031, 0], [.037, .06], [.04, .115], [0, .115]], '#d98a1c', 14), lathe([[0, .115], [.041, .115], [.043, .14], [.034, .152], [0, .156]], '#f7ecd2', 14)]),
  bottle: merge([lathe([[0, 0], [.032, 0], [.034, .01], [.034, .13], [.026, .165], [.0125, .195], [.0125, .24], [.015, .245], [.015, .255], [0, .255]], '#2f5a2a', 14), lathe([[.0345, .04], [.0348, .11]], '#e8dcc0', 14)]),
  stool: merge([cyl(0, .66, .71, 0, .17, .175, '#6b2418', 18), cyl(0, .63, .66, 0, .16, .16, '#4a2c16', 18), ...[0, 1, 2, 3].map(i => { const t = i * Math.PI / 2 + .78; return rod([Math.cos(t) * .19, 0, Math.sin(t) * .19], [Math.cos(t) * .12, .64, Math.sin(t) * .12], .0165, '#5a3418', 7); }), ring(0, .24, 0, .165, .01, '#4a2a14')])
};
export function prop(type) { const m = new T.Mesh(GEO[type], type === 'stool' ? cloth : glassM); m.castShadow = true; m.receiveShadow = true; return m; }
export const hatPicture = (() => { // hats for the menus, photographed once
  let done; return () => done ??= (() => { const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(240, 190); const s = new T.Scene(), k = new T.PerspectiveCamera(22, 240 / 190, .1, 5); k.position.set(.28, .26, .86); k.lookAt(0, .055, .02); s.add(new T.HemisphereLight('#fff2d8', '#5a4030', 1.6)); const l = new T.DirectionalLight('#ffe2b0', 3); l.position.set(-1, 1.6, 1.4); s.add(l); const out = HATS.map((_, i) => { const m = hat(i); m.rotation.y = -.12; s.add(m); r.render(s, k); s.remove(m); return r.domElement.toDataURL(); }); r.dispose(); r.forceContextLoss(); return out; })();
})();
