// Shapes with colour in the corners, collected into one mesh per material.
import * as T from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export function paint(g, c, f) { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new T.Color(c), p = g.attributes.position; for (let i = 0; i < n; i++) { let m = 1; if (f) m = f(p.getX(i), p.getY(i), p.getZ(i)); a[i * 3] = k.r * m; a[i * 3 + 1] = k.g * m; a[i * 3 + 2] = k.b * m; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
// A box between corners; the texture lies in world metres so planks and bricks keep their size.
export function box(x0, x1, y0, y1, z0, z1, c = '#fff', s = 1) {
  const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const X = Math.abs(n.getX(i)), Y = Math.abs(n.getY(i)); if (Y > .5) u.setXY(i, p.getX(i) * s, p.getZ(i) * s); else if (X > .5) u.setXY(i, p.getZ(i) * s, p.getY(i) * s); else u.setXY(i, p.getX(i) * s, p.getY(i) * s); }
  return paint(g, c);
}
export function cyl(x, y0, y1, z, r0, r1 = r0, c = '#fff', n = 12) { const g = new T.CylinderGeometry(r1, r0, y1 - y0, n); g.translate(x, (y0 + y1) / 2, z); return paint(g, c); }
export function ball(x, y, z, rx, ry, rz, c, n = 12) { const g = new T.SphereGeometry(1, n, Math.max(6, n * .7 | 0)); g.scale(rx, ry, rz); g.translate(x, y, z); return paint(g, c); }
export function rod(a, b, r, c, n = 6) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), g = new T.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return paint(g, c); }
export const lathe = (pts, c, n = 16) => paint(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n), c);
export const ring = (x, y, z, R, r, c, ax = 'y') => { const g = new T.TorusGeometry(R, r, 6, 20); if (ax === 'y') g.rotateX(Math.PI / 2); if (ax === 'x') g.rotateY(Math.PI / 2); g.translate(x, y, z); return paint(g, c); };
export const move = (g, x, y, z, ry = 0, rx = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
export const merge = list => { const l = list.map(g => g.index ? g.toNonIndexed() : g); for (const g of l) for (const k in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return mergeGeometries(l); };
export class Batch { constructor() { this.m = new Map(); } add(k, ...g) { if (!this.m.has(k)) this.m.set(k, []); this.m.get(k).push(...g.flat()); } build(scene, mats, shadow = true) { for (const [k, l] of this.m) { const m = new T.Mesh(merge(l), mats[k]); m.castShadow = shadow && !mats[k].noCast; m.receiveShadow = true; m.name = k; scene.add(m); } } }
