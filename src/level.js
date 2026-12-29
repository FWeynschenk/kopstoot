// The two places, as collision data. world.js draws exactly these boxes, posts and props.
// box: x0 x1 y0 y1 z0 z1, m = what your head meets. brk: breaks when a body lands on it. win: a window pane.
const box = (kind, x0, x1, y0, y1, z0, z1, m, more) => ({ kind, x0, x1, y0, y1, z0, z1, m, ...more });
const post = (kind, x, z, r, h, m) => ({ kind, x, z, r, h, m });

function cafe() {
  const I = .15; // floor and pavement lie one kerb above the street
  const table = (x, z, w = .5, d = .5) => box('table', x - w, x + w, I + .66, I + .76, z - d, z + d, 'wood', { brk: true });
  const boxes = [
    box('wall', -8.2, 8.2, 0, 3.4, -9.2, -9, 'wood'), box('wall', -8.2, -8, 0, 3.4, -9.2, 0, 'wood'), box('wall', 8, 8.2, 0, 3.4, -9.2, 0, 'wood'),
    // front: two windows with a sill, a door in the middle
    box('front', -8.2, -6.4, 0, 3.4, -.12, .12, 'wood'), box('front', -2.4, -1, 0, 3.4, -.12, .12, 'wood'), box('front', 1, 2.4, 0, 3.4, -.12, .12, 'wood'), box('front', 6.4, 8.2, 0, 3.4, -.12, .12, 'wood'),
    box('sill', -6.4, -2.4, 0, .62, -.12, .12, 'wood'), box('sill', 2.4, 6.4, 0, .62, -.12, .12, 'wood'),
    box('pane', -6.4, -2.4, .62, 2.6, -.04, .04, 'glass', { brk: true, win: true }), box('pane', 2.4, 6.4, .62, 2.6, -.04, .04, 'glass', { brk: true, win: true }),
    box('lintel', -6.4, 6.4, 2.6, 3.4, -.12, .12, 'wood'),
    box('leaf', .9, 1.02, 0, 2.5, .12, 1.05, 'wood'), // the door itself, standing open
    box('bar', -7, 1.6, 0, 1.2, -7.4, -6.7, 'wood'), box('shelf', -7.6, 2, 0, 2.7, -9, -8.55, 'glass'),
    box('pool', 3.3, 6.1, I + .55, I + .82, -6.6, -5.1, 'felt'), box('poolleg', 3.45, 5.95, I, I + .55, -6.45, -5.25, 'wood'),
    box('jukebox', 7.2, 7.95, 0, 1.75, -3.4, -2.4, 'glass'),
    table(-5.6, -2, .55, .45), table(5, -1.9, .55, .45), table(-6.8, -4.6, .45, .45),
    table(-5, 1.55, .42, .42), table(4.6, 1.6, .42, .42), table(7.8, 1.5, .42, .42),
    box('bench', -7.4, -2.9, I, I + .45, .16, .5, 'wood'),
    box('bike', -11.6, -9.8, I, I + .95, 1.9, 2.2, 'iron'), box('bike', -11.6, -9.8, I, I + .95, 2.4, 2.7, 'iron'),
    box('house', -16, -8.2, 0, 9, -.12, .12, 'brick'), box('house', 8.2, 16, 0, 9, -.12, .12, 'brick')
  ];
  const posts = [-9, -6, -3, 3, 6, 9, 12].map(x => post('amsterdammer', x, 2.85, .11, 1.02, 'iron'));
  posts.push(post('lamp', -.2, 8.9, .1, 4.2, 'iron'), post('lamp', 10.5, 8.9, .1, 4.2, 'iron'), post('lamp', -10.5, 8.9, .1, 4.2, 'iron'), post('tree', 5.2, 8.95, .22, 5, 'wood'), post('tree', -5.4, 8.95, .22, 5, 'wood'),
    post('bollard', 2.4, 9.45, .13, .5, 'iron'), post('bollard', -3, 9.45, .13, .5, 'iron'), post('bollard', 8.4, 9.45, .13, .5, 'iron'));
  const props = [];
  for (let x = -6.2; x < 1.5; x += 1.25) props.push({ type: 'stool', x, z: -6.1 });
  for (const [x, z] of [[-5.6, -1.2], [-5.6, -2.9], [5, -1.1], [5, -2.8], [-6.8, -3.8], [-5.8, 1.6], [-4.2, 1.5], [3.8, 1.6], [5.4, 1.65], [7, 1.5]]) props.push({ type: 'stool', x, z });
  for (const [x, z, y] of [[-5.2, -7, 1.2], [-3.4, -7.05, 1.2], [-1.2, -6.95, 1.2], [.6, -7, 1.2], [-5.4, -2.1, I + .76], [5.2, -1.8, I + .76], [-6.7, -4.5, I + .76], [-5, 1.5, I + .76], [4.6, 1.6, I + .76], [7.8, 1.4, I + .76], [3.7, -5.3, I + .82], [-5.2, 8.7, .12]]) props.push({ type: 'pint', x, z, y });
  for (const [x, z, y] of [[-4.4, -7, 1.2], [-.4, -7.05, 1.2], [-5.9, -1.8, I + .76], [4.8, -2.1, I + .76], [7.6, 1.6, I + .76], [2, 8.7, .12]]) props.push({ type: 'bottle', x, z, y });
  return {
    id: 'cafe', name: 'Café De Laatste Ronde', boxes, posts, props, x0: -14.5, x1: 14.5, z0: -9, z1: 13,
    ground: (x, z) => z < 3.2 ? I : z < 8.4 ? 0 : z < 9.8 ? .12 : -1.3,
    surf(x, z) {
      if (z >= 9.8) return 'water';
      if (z > 9.58) return 'kerb'; if (Math.abs(z - 8.4) < .13 || Math.abs(z - 3.2) < .17) return 'kerb';
      if (z > 8.4) return 'pavement'; if (z > 3.2) return 'brick'; if (z > 0) return 'pavement';
      return ((x + 1.6) / 2.6) ** 2 + ((z + 3.4) / 1.6) ** 2 < 1 ? 'rug' : 'boards';
    },
    inside: (x, z) => z < 0 && Math.abs(x) < 8.1,
    door: { x: 0, z: 0 }, water: 9.8,
    zones: { bar: { x: -1.2, z: -3.3, w: 1.5 }, terrace: { x: 0, z: 1.9, w: 1.1 }, quay: { x: 0, z: 6, w: 1.6 } },
    keeper: { x: -2.6, z: -8, yaw: 0 }
  };
}

function truck() {
  const table = (x, z) => [box('table', x - .9, x + .9, .66, .75, z - .38, z + .38, 'wood', { brk: true }), box('bench', x - .9, x + .9, .38, .45, z - .85, z - .6, 'wood'), box('bench', x - .9, x + .9, .38, .45, z + .6, z + .85, 'wood')];
  const boxes = [
    box('truck', -11, -3.2, .5, 3.9, -7.6, -5.1, 'steel'), box('cab', -3, -.9, .35, 3.1, -7.55, -5.15, 'steel'), box('wheels', -10.4, -1.2, 0, 1, -7.5, -5.2, 'steel'),
    box('truck2', 9.2, 11.7, .5, 3.9, -8, 2.2, 'steel'), box('cab', 9.25, 11.65, .35, 3.1, 2.4, 4.4, 'steel'), box('wheels', 9.35, 11.55, 0, 1, -7.4, 4, 'steel'),
    box('kiosk', 2.2, 7, 0, 2.9, -8.4, -5.6, 'steel'), box('counter', 2.4, 6.8, .95, 1.05, -5.6, -5.15, 'steel'),
    ...table(3, -2.6), ...table(6.4, -1.2),
    box('stop', -9, -7.2, 0, .13, -.1, .12, 'kerb'), box('stop', -6, -4.2, 0, .13, -.1, .12, 'kerb'), box('stop', -3, -1.2, 0, .13, -.1, .12, 'kerb'),
    box('pallet', -8.4, -7.2, 0, .5, 4.6, 5.8, 'wood', { brk: true }), box('rail', -14, 14, .45, .75, 8.6, 8.7, 'steel')
  ];
  const posts = [post('lamp', -3.4, 6.9, .11, 6, 'iron'), post('lamp', 7.4, 6.4, .11, 6, 'iron'), post('drum', 1.4, -5.5, .3, .9, 'steel'), post('drum', .8, -5.9, .3, .9, 'steel'), post('bin', 7.8, -5, .28, .95, 'steel'), post('sign', -9.8, 7.4, .12, 5, 'iron')];
  const props = [];
  for (const [x, z] of [[1.6, -3.4], [4.8, -3.6], [.4, 3.2], [-5, 3.8], [-2.2, -3.6]]) props.push({ type: 'stool', x, z });
  for (const [x, z, y] of [[2.6, -2.5, .75], [3.5, -2.7, .75], [6.1, -1.1, .75], [6.8, -1.3, .75], [3.2, -5.4, 1.05], [5.8, -5.4, 1.05], [-7.8, 5.1, .5]]) props.push({ type: 'pint', x, z, y });
  for (const [x, z, y] of [[3.1, -2.4, .75], [6.5, -1.0, .75], [4.6, -5.4, 1.05], [-7.5, 5.5, .5], [1.4, -5.5, .9]]) props.push({ type: 'bottle', x, z, y });
  return {
    id: 'truck', name: 'Truck stop De Meerpaal', boxes, posts, props, x0: -13, x1: 9.1, z0: -8, z1: 11,
    ground: () => 0,
    surf: (x, z) => z > 6.2 ? 'grass' : 'tarmac',
    inside: () => false, door: null, water: 99,
    zones: { lot: { x: -1, z: 1.8, w: 2.2 } }, keeper: { x: 4.6, z: -6.4, yaw: 0 }
  };
}

export function makeLevel(id) {
  const L = id === 'truck' ? truck() : cafe();
  // Walls you cannot step over stop your feet; low things trip you.
  for (const b of L.boxes) { b.solid = b.y0 < 1.1 && b.y1 - L.ground((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) > .3; b.low = !b.solid && b.y0 < .3; }
  // A coarse grid to find the way around walls and through the door.
  const S = .4, nx = Math.ceil((L.x1 - L.x0) / S), nz = Math.ceil((Math.min(L.z1, L.water) - L.z0) / S), cell = (x, z) => [Math.min(nx - 1, Math.max(0, Math.floor((x - L.x0) / S))), Math.min(nz - 1, Math.max(0, Math.floor((z - L.z0) / S)))];
  let shut;
  L.regrid = () => {
    shut = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = L.x0 + (i + .5) * S, z = L.z0 + (j + .5) * S, r = .3;
      if (z > L.water - .5 || L.boxes.some(b => b.solid && !b.gone && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) || L.posts.some(p => Math.hypot(p.x - x, p.z - z) < p.r + r)) shut[j * nx + i] = 1;
    }
  };
  L.regrid();
  L.clear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .2); for (let k = 1; k < n; k++) { const [i, j] = cell(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (shut[j * nx + i]) return false; } return true; };
  // Next point to walk to on the way from a to b.
  L.route = (ax, az, bx, bz) => {
    if (L.clear(ax, az, bx, bz)) return [bx, bz];
    const [si, sj] = cell(ax, az), [ei, ej] = cell(bx, bz), from = new Int32Array(nx * nz).fill(-1), start = sj * nx + si, end = ej * nx + ei, list = [end]; from[end] = end;
    for (let q = 0; q < list.length && from[start] < 0; q++) { const c = list[q], i = c % nx, j = (c - i) / nx; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + u, b = j + v, n = b * nx + a; if (a < 0 || b < 0 || a >= nx || b >= nz || from[n] >= 0 || shut[n] && n !== start) continue; from[n] = c; list.push(n); } }
    if (from[start] < 0) return [bx, bz];
    let c = start, x = bx, z = bz; for (let k = 0; k < 14 && c !== end; k++) { c = from[c]; const px = L.x0 + (c % nx + .5) * S, pz = L.z0 + (Math.floor(c / nx) + .5) * S; if (k > 1 && !L.clear(ax, az, px, pz)) break; x = px; z = pz; }
    return [x, z];
  };
  return L;
}
