// ============================================================
// City layout (pure data). +x is east, +z is south, y is up.
// ============================================================
const P = 80;          // block pitch (road centre to road centre)
const HR = 7;          // half road width
const SW = 4;          // sidewalk width
const NX = 14, NZ = 12;
const W = NX * P, H = NZ * P;
const LANE = 3.2;      // lane centre offset from road centre
const JX0 = 11 * P - HR - 8, JX1 = JX0 + 8;   // jetty strip
const BEACH_Z0 = H + 30, BEACH_Z1 = H + 80, BEACH_DEPTH = 2.5, WATER_Y = -0.8;
const SHORE_Z = BEACH_Z0 + (-WATER_Y / BEACH_DEPTH) * (BEACH_Z1 - BEACH_Z0);
const QUAY_S = H + 40, QUAY_E = W + 40, JETTY_END = H + 130;
const WALL_W = -60, WALL_N = -60, WALL_BEACH = H + 62;
const PARK = { x0: 4 * P + HR, z0: 4 * P + HR, x1: 6 * P - HR, z1: 6 * P - HR, cx: 5 * P, cz: 5 * P };
const POND = { x: 5 * P + 25, z: 5 * P - 25, r: 16 };

const DMAP = [
  'NNNNNNNNNNNNNN',
  'NNNNNNNNNNNNNN',
  'IINNNOOOONNNNN',
  'IIIOOOOOOOOOON',
  'IIIOGGODDDOOOO',
  'IIIOGGODDDDOOO',
  'IIIOOODDDDDOOK',
  'IIIOOOODDDOOKK',
  'IIIOOOOOOOOKKK',
  'IIOSSSSSSSOKKK',
  'IISSSSSSSSSKKK',
  'IISSSSSSSSSKKK',
];
const DIST = {
  N: { name: 'Northridge', ground: 1, peds: 0.55, traffic: 0.7 },
  O: { name: 'Old Quarter', ground: 0, peds: 1.0, traffic: 1.0 },
  D: { name: 'Downtown', ground: 6, peds: 1.2, traffic: 1.1 },
  G: { name: 'Central Green', ground: 2, peds: 0.8, traffic: 0.8 },
  I: { name: 'Ironworks', ground: 3, peds: 0.3, traffic: 0.6 },
  S: { name: 'Sandline', ground: 4, peds: 1.0, traffic: 0.85 },
  K: { name: 'Cobalt Docks', ground: 5, peds: 0.25, traffic: 0.55 },
};
function districtAt(x, z) {
  if (z > H + HR) return x > JX0 ? 'K' : 'S';
  if (x > W + HR) return z > 5 * P ? 'K' : 'O';
  if (x < -HR) return z < 2.5 * P ? 'N' : 'I';
  if (z < -HR) return 'N';
  const bi = clamp(Math.floor(x / P), 0, NX - 1), bj = clamp(Math.floor(z / P), 0, NZ - 1);
  return DMAP[bj][bi];
}

// ---------- road graph ----------
const NW = NX + 1, NH = NZ + 1;
const nodeRemoved = (i, j) => i === 5 && j === 5;
const nodeValid = (i, j) => i >= 0 && i <= NX && j >= 0 && j <= NZ && !nodeRemoved(i, j);
const NODE_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function nodeNeighbors(i, j) {
  const out = [];
  for (const [di, dj] of NODE_DIRS) if (nodeValid(i + di, j + dj)) out.push([i + di, j + dj]);
  return out;
}
function nearestNode(x, z) {
  let i = clamp(Math.round(x / P), 0, NX), j = clamp(Math.round(z / P), 0, NZ);
  if (nodeRemoved(i, j)) {
    let best = null, bd = Infinity;
    for (const [a, b] of [[4, 5], [6, 5], [5, 4], [5, 6]]) {
      const dd = d2(x, z, a * P, b * P); if (dd < bd) { bd = dd; best = [a, b]; }
    }
    return best;
  }
  return [i, j];
}
// Breadth-first route over the grid; returns list of [i,j] from a to b (inclusive).
function gridRoute(a, b) {
  if (!a || !b) return null;
  const key = (i, j) => i + j * NW;
  const prev = new Int32Array(NW * NH).fill(-2);
  const q = [key(a[0], a[1])];
  prev[q[0]] = -1;
  const target = key(b[0], b[1]);
  for (let qi = 0; qi < q.length; qi++) {
    const k = q[qi];
    if (k === target) break;
    const i = k % NW, j = (k / NW) | 0;
    for (const [di, dj] of NODE_DIRS) {
      const ni = i + di, nj = j + dj;
      if (!nodeValid(ni, nj)) continue;
      const nk = key(ni, nj);
      if (prev[nk] !== -2) continue;
      prev[nk] = k; q.push(nk);
    }
  }
  if (prev[target] === -2) return null;
  const path = [];
  for (let k = target; k !== -1; k = prev[k]) path.push([k % NW, (k / NW) | 0]);
  return path.reverse();
}
// Is (x,z) on a drivable road surface?
function onRoad(x, z) {
  if (x > PARK.x0 && x < PARK.x1 && z > PARK.z0 && z < PARK.z1) return false;
  const lx = Math.round(x / P), lz = Math.round(z / P);
  const dx = Math.abs(x - lx * P), dz = Math.abs(z - lz * P);
  const rx = dx < HR && lx >= 0 && lx <= NX && z > -HR && z < H + HR;
  const rz = dz < HR && lz >= 0 && lz <= NZ && x > -HR && x < W + HR;
  return rx || rz;
}

// ---------- generated content ----------
const City = {
  bldg: [], houses: [], boxes: [], circles: [], lamps: [], trees: [], small: [],
  containers: [], tanks: [], chimneys: [], pools: [], cranes: [], details: [], cyls: [],
  ramps: [], parking: [], blocks: [], places: {}, tapes: [], races: [], beacons: [],
};

const PAL = {
  brick: ['#c9a27e', '#b5654a', '#d8c3a5', '#9c5b47', '#e3d5b8', '#a7746a', '#c4b39a', '#8f6e5a', '#d9b48f', '#b08d6e', '#c98f6b', '#7f8a96'],
  stucco: ['#f2efe6', '#f5e3c8', '#e8f0ef', '#f3d6cf', '#dde8f0', '#f0e6b8', '#e6dccf', '#d7ece3'],
  glass: ['#6f9ab3', '#4f7392', '#8099aa', '#45667e', '#91a8b4', '#6b8796', '#5a7486', '#7a8fa8', '#a39579'],
  house: ['#e9e2d0', '#d6e2e6', '#efd9c4', '#dfe8d4', '#f1e4b8', '#e3d3dd', '#cfd8dc', '#f4efe4', '#d9c7b0'],
  roof: ['#8c4a3a', '#5b5f66', '#6e4b3a', '#3f4a55', '#9a5a44', '#4d5a4a'],
  ware: ['#8b9298', '#7d8a7a', '#a39a8a', '#6f7f8c', '#9b8f7c', '#7a8590', '#a8a49a', '#6d7378'],
  box: ['#c2452d', '#2b5f8a', '#2e7d4f', '#d29a2b', '#6b4a8a', '#b23a48', '#3a7d8c', '#d06f2a', '#555e66', '#e0d6c2'],
};
const hex = s => parseInt(s.slice(1), 16);

function genCity() {
  const R = mulberry32(20261011);
  const rr = (a, b) => a + R() * (b - a);
  const ri = (a, b) => Math.floor(rr(a, b + 1));
  const rp = arr => arr[Math.floor(R() * arr.length)];

  const box = (x0, x1, z0, z1, h, kind = 'bldg') => City.boxes.push({ x0, x1, z0, z1, h, kind });
  const circle = (x, z, r, h, kind = 'solid', ref = null) => { const c = { x, z, r, h, kind, ref }; City.circles.push(c); return c; };
  const detail = (x0, x1, y0, y1, z0, z1, c) => City.details.push({ x0, x1, y0, y1, z0, z1, c: typeof c === 'string' ? hex(c) : c });
  const cyl = (x, z, r, y0, y1, c, seg = 10, r2 = r) => City.cyls.push({ x, z, r, r2, y0, y1, c: typeof c === 'string' ? hex(c) : c, seg });
  const tree = (x, z, s = 1, kind = 0) => { const t = { x, z, s, kind, rot: R() * TAU }; City.trees.push(t); circle(x, z, 0.45 * s, 6, 'tree', t); };

  function building(o) {
    const b = Object.assign({ mat: 'brick', store: false, color: hex(rp(PAL.brick)), roof: 0x5d6168, seed: R() }, o);
    if (typeof b.color === 'string') b.color = hex(b.color);
    if (typeof b.roof === 'string') b.roof = hex(b.roof);
    if (!b.tiers) b.tiers = [{ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y0: 0, y1: b.h }];
    City.bldg.push(b);
    box(b.x0, b.x1, b.z0, b.z1, b.h);
    // rooftop clutter
    const top = b.tiers[b.tiers.length - 1];
    const tw = top.x1 - top.x0, td = top.z1 - top.z0;
    if (tw > 8 && td > 8 && b.mat !== 'ware') {
      const n = ri(1, 3);
      for (let k = 0; k < n; k++) {
        const sx = rr(1.5, 3.5), sz = rr(1.5, 3.5);
        const cx = rr(top.x0 + sx + 1, top.x1 - sx - 1), cz = rr(top.z0 + sz + 1, top.z1 - sz - 1);
        detail(cx - sx / 2, cx + sx / 2, top.y1, top.y1 + rr(1, 2.2), cz - sz / 2, cz + sz / 2, R() < 0.5 ? '#9aa0a6' : '#7d848c');
      }
      if (b.h > 40 && R() < 0.6) {
        const ax = (top.x0 + top.x1) / 2 + rr(-2, 2), az = (top.z0 + top.z1) / 2 + rr(-2, 2);
        detail(ax - 0.15, ax + 0.15, top.y1, top.y1 + rr(6, 14), az - 0.15, az + 0.15, '#c9ccd1');
      }
    }
    if (b.h > 55) City.beacons.push({ x: (top.x0 + top.x1) / 2, y: top.y1 + 1.2, z: (top.z0 + top.z1) / 2 });
    return b;
  }
  function house(o) {
    City.houses.push(o);
    box(o.x0, o.x1, o.z0, o.z1, o.wallH + o.roofH, 'house');
  }
  function parking(x, z, h, d, kind = 'curb', tag = null) { City.parking.push({ x, z, h, d, kind, tag }); }
  function small(x, z, kind, rot = 0) {
    const s = { x, z, kind, rot, alive: true, t: 0 };
    City.small.push(s);
    s.col = circle(x, z, kind === 'bench' ? 0.8 : 0.35, 1, 'prop', s);
    return s;
  }

  // ----- blocks -----
  for (let bj = 0; bj < NZ; bj++) for (let bi = 0; bi < NX; bi++) {
    const dch = DMAP[bj][bi];
    const bx0 = bi * P + HR, bx1 = (bi + 1) * P - HR, bz0 = bj * P + HR, bz1 = (bj + 1) * P - HR;
    const x0 = bx0 + SW, x1 = bx1 - SW, z0 = bz0 + SW, z1 = bz1 - SW;
    if (dch === 'G') {
      if (bi === 4 && bj === 4) City.blocks.push({ bi, bj, x0: PARK.x0, x1: PARK.x1, z0: PARK.z0, z1: PARK.z1, d: 'G' });
      continue;
    }
    City.blocks.push({ bi, bj, x0: bx0, x1: bx1, z0: bz0, z1: bz1, d: dch });
    const key = bi + ',' + bj;

    if (dch === 'N') {
      const lw = (x1 - x0) / 3;
      for (const side of [0, 1]) for (let k = 0; k < 3; k++) {
        const lx0 = x0 + k * lw, lx1 = lx0 + lw;
        if (R() < 0.07) { tree(lx0 + lw / 2, side === 0 ? z0 + 8 : z1 - 8, rr(0.9, 1.3)); continue; }
        const hw = rr(9.5, 12.5), hd = rr(8, 10);
        const cx = (lx0 + lx1) / 2 + rr(-1.2, 1.2);
        const sb = rr(5.5, 7.5);
        const hz0 = side === 0 ? z0 + sb : z1 - sb - hd;
        const floors = R() < 0.45 ? 2 : 1;
        const hs = { x0: cx - hw / 2, x1: cx + hw / 2, z0: hz0, z1: hz0 + hd, wallH: floors === 2 ? 6.2 : 3.3, roofH: rr(2, 2.8), color: hex(rp(PAL.house)), roof: hex(rp(PAL.roof)) };
        house(hs);
        const gl = hs.x0 - lx0, gr = lx1 - hs.x1;
        if (R() < 0.6 && Math.max(gl, gr) > 3.0) {
          const px = gr > gl ? hs.x1 + gr / 2 : lx0 + gl / 2;
          parking(px, side === 0 ? z0 + 3.0 : z1 - 3.0, side === 0 ? Math.PI : 0, 'N', 'drive');
        }
        if (R() < 0.22) {
          const pz = side === 0 ? hs.z1 + 2.5 : hs.z0 - 6.5;
          City.pools.push({ x0: cx - 3.5, x1: cx + 3.5, z0: pz, z1: pz + 4 });
        }
      }
      const nt = ri(2, 5);
      for (let k = 0; k < nt; k++) tree(rr(x0 + 4, x1 - 4), rr(z0 + 25, z1 - 25), rr(0.9, 1.4));
    }
    else if (dch === 'O') {
      let variant = R();
      if (key === '9,8') variant = 0.05;             // taxi depot: open lot
      if (key === '12,4' || key === '3,5') variant = 0.2; // hospital / police: plaza
      if (key === '5,7' || key === '7,3') variant = 0.9;  // safehouse / courier: terrace
      if (variant < 0.13) {
        // parking lot with a small building along the north edge
        const bw = rr(18, 26);
        building({ x0: x0, x1: x0 + bw, z0: z0, z1: z0 + 14, h: 4.5 + ri(1, 2) * 3.4, store: true });
        for (let r = 0; r < 2; r++) {
          const rz = r === 0 ? z0 + 25 : z1 - 5;
          for (let px = x0 + 3; px < x1 - 2; px += 3.4) parking(px, rz, r === 0 ? 0 : Math.PI, 'O', 'lot', key === '9,8' ? 'taxi' : null);
        }
        const lotLamp = { x: x0 + 29, z: z0 + 36, h: 0 };
        City.lamps.push(lotLamp);
        circle(lotLamp.x, lotLamp.z, 0.22, 6, 'lamp', lotLamp);
      } else if (variant < 0.26) {
        // plaza block with one civic building
        let o = { x0: x0 + 10, x1: x1 - 10, z0: z0 + 9, z1: z1 - 11, h: rr(20, 34), mat: 'brick', store: false, color: rp(PAL.stucco) };
        if (key === '12,4') o = Object.assign(o, { h: 30, color: '#eef3f1', mat: 'glass', name: 'Hospital' });
        if (key === '3,5') o = Object.assign(o, { h: 24, color: '#9fb0c8', mat: 'brick', name: 'Police HQ' });
        building(o);
        for (let k = 0; k < 4; k++) tree(rr(x0 + 3, x1 - 3), rr(z1 - 8, z1 - 3), rr(0.8, 1.1));
        small(x0 + 6, z1 - 6, 'bench'); small(x1 - 6, z1 - 6, 'bench');
      } else {
        const d = rr(14, 18);
        const strip = (ax0, ax1, az0, az1, axis) => {
          const len = axis === 'x' ? ax1 - ax0 : az1 - az0;
          let pos = 0;
          while (pos < len - 0.5) {
            let w = rr(11, 20); if (len - pos - w < 9) w = len - pos;
            const h = 4.5 + ri(2, 7) * 3.4;
            if (axis === 'x') building({ x0: ax0 + pos, x1: ax0 + pos + w, z0: az0, z1: az1, h, store: true });
            else building({ x0: ax0, x1: ax1, z0: az0 + pos, z1: az0 + pos + w, h, store: true });
            pos += w;
          }
        };
        strip(x0, x1, z0, z0 + d, 'x');
        strip(x0, x1, z1 - d, z1, 'x');
        strip(x0, x0 + d, z0 + d, z1 - d, 'z');
        strip(x1 - d, x1, z0 + d, z1 - d, 'z');
      }
    }
    else if (dch === 'D') {
      if (bi === 8 && bj === 5) {
        // Cobalt Tower: the landmark
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, s = 19;
        const tiers = [
          { x0: cx - s, x1: cx + s, z0: cz - s, z1: cz + s, y0: 0, y1: 120 },
          { x0: cx - s + 4, x1: cx + s - 4, z0: cz - s + 4, z1: cz + s - 4, y0: 120, y1: 180 },
          { x0: cx - s + 8, x1: cx + s - 8, z0: cz - s + 8, z1: cz + s - 8, y0: 180, y1: 222 },
        ];
        building({ x0: cx - s, x1: cx + s, z0: cz - s, z1: cz + s, h: 222, mat: 'glass', color: '#5c86d6', tiers, store: true, name: 'Cobalt Tower' });
        detail(cx - 0.6, cx + 0.6, 222, 268, cz - 0.6, cz + 0.6, '#d7dbe0');
        City.beacons.push({ x: cx, y: 268, z: cz });
        City.places.tower = { x: cx, z: cz };
        for (const [tx, tz] of [[x0 + 4, z0 + 4], [x1 - 4, z0 + 4], [x0 + 4, z1 - 4], [x1 - 4, z1 - 4]]) tree(tx, tz, 0.8);
      } else {
        const v = R();
        const tower = (tx0, tx1, tz0, tz1, h) => {
          const tiers = [{ x0: tx0, x1: tx1, z0: tz0, z1: tz1, y0: 0, y1: h }];
          if (h > 85 && Math.min(tx1 - tx0, tz1 - tz0) > 22) {
            tiers[0].y1 = Math.round(h * 0.62);
            tiers.push({ x0: tx0 + 2.5, x1: tx1 - 2.5, z0: tz0 + 2.5, z1: tz1 - 2.5, y0: tiers[0].y1, y1: Math.round(h * 0.86) });
            tiers.push({ x0: tx0 + 5, x1: tx1 - 5, z0: tz0 + 5, z1: tz1 - 5, y0: tiers[1].y1, y1: h });
          }
          building({ x0: tx0, x1: tx1, z0: tz0, z1: tz1, h, mat: 'glass', color: rp(PAL.glass), tiers, store: true, roof: '#4a4f57' });
        };
        if (v < 0.42) {
          const s = rr(28, 36), cx = (x0 + x1) / 2 + rr(-3, 3), cz = (z0 + z1) / 2 + rr(-3, 3);
          tower(cx - s / 2, cx + s / 2, cz - s / 2, cz + s / 2, rr(70, 150));
          for (let k = 0; k < 3; k++) tree(rr(x0 + 2, x1 - 2), R() < 0.5 ? z0 + 3 : z1 - 3, 0.75);
        } else if (v < 0.72) {
          const gap = 8;
          if (R() < 0.5) {
            const mid = (x0 + x1) / 2;
            tower(x0 + 2, mid - gap / 2, z0 + rr(3, 9), z1 - rr(3, 9), rr(55, 125));
            tower(mid + gap / 2, x1 - 2, z0 + rr(3, 9), z1 - rr(3, 9), rr(45, 110));
          } else {
            const mid = (z0 + z1) / 2;
            tower(x0 + rr(3, 9), x1 - rr(3, 9), z0 + 2, mid - gap / 2, rr(55, 125));
            tower(x0 + rr(3, 9), x1 - rr(3, 9), mid + gap / 2, z1 - 2, rr(45, 110));
          }
        } else {
          const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, g = 3.5;
          tower(x0 + 1, mx - g, z0 + 1, mz - g, rr(35, 90));
          tower(mx + g, x1 - 1, z0 + 1, mz - g, rr(35, 90));
          tower(x0 + 1, mx - g, mz + g, z1 - 1, rr(35, 90));
          tower(mx + g, x1 - 1, mz + g, z1 - 1, rr(35, 90));
        }
      }
    }
    else if (dch === 'I') {
      const garage = key === '1,6';
      const north = garage ? true : R() < 0.5;
      const wd = garage ? 22 : rr(22, 30);
      const bz = north ? z0 + 1 : z1 - 1 - wd;
      if (garage) {
        building({ x0: x0 + 6, x1: x1 - 6, z0: bz, z1: bz + wd, h: 10, mat: 'ware', color: '#3b4f7a', name: 'Marlow Motors' });
        detail(x0 + 14, x1 - 14, 7.2, 9.4, bz + wd, bz + wd + 0.3, '#ffb547');
        City.places.garage = { x: (x0 + x1) / 2, z: bz + wd + 9, h: Math.PI };
      } else {
        building({ x0: x0 + 1, x1: x1 - 1, z0: bz, z1: bz + wd, h: rr(9, 13.5), mat: 'ware', color: rp(PAL.ware) });
        if (R() < 0.4) {
          const cx = rr(x0 + 6, x1 - 6), cz = north ? bz + 3 : bz + wd - 3, ch = rr(24, 34);
          City.chimneys.push({ x: cx, z: cz, r: 1.4, h: ch });
          circle(cx, cz, 1.6, ch, 'solid');
        }
      }
      // yard
      const yz0 = north ? bz + wd + 4 : z0 + 2, yz1 = north ? z1 - 2 : bz - 4;
      const yv = garage ? -1 : R();
      if (yv < 0) { /* keep Dee's yard clear so cars can roll in */ }
      else if (yv < 0.4 && yz1 - yz0 > 9) {
        // container stacks in a row
        let cx = x0 + 3;
        const cz = (yz0 + yz1) / 2;
        while (cx < x1 - 9) {
          const stack = ri(1, 3);
          for (let s = 0; s < stack; s++) City.containers.push({ x: cx + 3.05, z: cz, y: s * 2.6, rot: 0, len: 6.06, color: hex(rp(PAL.box)) });
          box(cx, cx + 6.1, cz - 1.25, cz + 1.25, stack * 2.6, 'container');
          cx += rr(9, 14);
        }
      } else if (yv < 0.65 && yz1 - yz0 > 12) {
        const n = ri(1, 3);
        for (let k = 0; k < n; k++) {
          const tx = x0 + 9 + k * 14, tz = (yz0 + yz1) / 2;
          City.tanks.push({ x: tx, z: tz, r: 5, h: rr(7, 10) });
          circle(tx, tz, 5.1, 10, 'solid');
        }
      } else {
        for (let px = x0 + 4; px < x1 - 3; px += 5) if (R() < 0.6) parking(px, (yz0 + yz1) / 2, north ? Math.PI : 0, 'I', 'lot');
      }
    }
    else if (dch === 'S') {
      const v = R();
      if (v < 0.55) {
        const w = rr(28, 42), dd = rr(16, 22), cx = (x0 + x1) / 2 + rr(-4, 4), cz = (z0 + z1) / 2 + rr(-6, 6);
        building({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - dd / 2, z1: cz + dd / 2, h: rr(16, 48), mat: 'brick', color: rp(PAL.stucco), store: true });
        const pz = cz + dd / 2 + 3;
        if (pz + 6 < z1 - 2) City.pools.push({ x0: cx - 8, x1: cx + 8, z0: pz, z1: pz + 6 });
      } else {
        building({ x0: x0 + 2, x1: x0 + rr(22, 27), z0: z0 + rr(2, 8), z1: z1 - rr(14, 20), h: rr(12, 30), mat: 'brick', color: rp(PAL.stucco), store: true });
        building({ x0: x1 - rr(22, 27), x1: x1 - 2, z0: z0 + rr(14, 20), z1: z1 - rr(2, 8), h: rr(12, 30), mat: 'brick', color: rp(PAL.stucco), store: true });
      }
      const np = ri(3, 6);
      for (let k = 0; k < np; k++) {
        const px = rr(x0 + 2, x1 - 2), pz = rr(z0 + 2, z1 - 2);
        let clear = true;
        for (const b of City.bldg.slice(-2)) if (px > b.x0 - 2 && px < b.x1 + 2 && pz > b.z0 - 2 && pz < b.z1 + 2) clear = false;
        for (const pl of City.pools) if (px > pl.x0 - 1.5 && px < pl.x1 + 1.5 && pz > pl.z0 - 1.5 && pz < pl.z1 + 1.5) clear = false;
        if (clear) tree(px, pz, rr(0.9, 1.2), 1);
      }
    }
    else if (dch === 'K') {
      const sd = rr(17, 22);
      building({ x0: x0 + 1, x1: x1 - 1, z0: z0 + 1, z1: z0 + 1 + sd, h: rr(8, 11), mat: 'ware', color: rp(PAL.ware) });
      let cx = x0 + 2;
      const rows = [z0 + sd + 8, z1 - 6];
      for (const cz of rows) {
        cx = x0 + 2 + rr(0, 3);
        while (cx < x1 - 13) {
          const len = R() < 0.5 ? 12.2 : 6.06;
          const stack = ri(1, 3);
          for (let s = 0; s < stack; s++) City.containers.push({ x: cx + len / 2, z: cz, y: s * 2.6, rot: 0, len, color: hex(rp(PAL.box)) });
          box(cx, cx + len, cz - 1.25, cz + 1.25, stack * 2.6, 'container');
          cx += len + rr(4, 8);
        }
      }
    }
  }

  // ----- Central Green -----
  {
    const cx = PARK.cx, cz = PARK.cz;
    for (let k = 0; k < 70; k++) {
      const x = rr(PARK.x0 + 6, PARK.x1 - 6), z = rr(PARK.z0 + 6, PARK.z1 - 6);
      const rad = Math.hypot(x - cx, z - cz);
      if (Math.abs(x - cx) < 4 || Math.abs(z - cz) < 4) continue;          // cross paths
      if (Math.abs(rad - 58) < 4) continue;                                 // ring path
      if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 4) continue;         // pond
      if (Math.hypot(x - (cx - 25), z - (cz + 25)) < 9) continue;           // bandstand
      if (x < POND.x && Math.abs(z - (cz - 25)) < 8) continue; // ramp run-up & flight path
      tree(x, z, rr(0.9, 1.5));
    }
    // bandstand
    const bx = cx - 25, bz = cz + 25;
    cyl(bx, bz, 5.5, 0, 0.6, '#e9e4d8', 8);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; cyl(bx + Math.cos(a) * 4.8, bz + Math.sin(a) * 4.8, 0.18, 0.6, 3.6, '#f2efe6', 6); }
    cyl(bx, bz, 6, 3.6, 5.6, '#2f5d4f', 8, 0.2);
    circle(bx, bz, 5.6, 5, 'solid');
    for (let k = 0; k < 8; k++) small(cx + (k < 4 ? -1 : 1) * 3.2, cz + (k % 4 - 1.5) * 14 + (k % 4 < 2 ? -7 : 7), 'bench');
    for (const [lx, lz] of [[cx + 3, cz - 30], [cx - 3, cz + 30], [cx - 30, cz + 3], [cx + 30, cz - 3]]) { City.lamps.push({ x: lx, z: lz, h: 0 }); circle(lx, lz, 0.2, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
  }

  // ----- streetside furniture & curb parking -----
  const sideFurniture = (blk) => {
    const { x0: bx0, x1: bx1, z0: bz0, z1: bz1, d } = blk;
    const urban = d === 'O' || d === 'D' || d === 'S';
    const sides = [
      { ax: 1, az: 0, ox: bx0, oz: bz0 + 0.8, nx: 0, nz: -1, len: bx1 - bx0, lamp: Math.PI },
      { ax: 1, az: 0, ox: bx0, oz: bz1 - 0.8, nx: 0, nz: 1, len: bx1 - bx0, lamp: 0 },
      { ax: 0, az: 1, ox: bx0 + 0.8, oz: bz0, nx: -1, nz: 0, len: bz1 - bz0, lamp: -Math.PI / 2 },
      { ax: 0, az: 1, ox: bx1 - 0.8, oz: bz0, nx: 1, nz: 0, len: bz1 - bz0, lamp: Math.PI / 2 },
    ];
    for (const s of sides) {
      const at = t => [s.ox + s.ax * t, s.oz + s.az * t];
      const lampsAt = s.len > 100 ? [14, 52, 94, 132] : [14, 52];
      for (const t of lampsAt) {
        const [x, z] = at(t);
        const lamp = { x, z, h: s.lamp };
        City.lamps.push(lamp);
        lamp.col = circle(x, z, 0.22, 6, 'lamp', lamp);
      }
      if (s.len < 100) {
        if (urban || d === 'N' || d === 'G') {
          if (R() < (d === 'S' ? 0.85 : 0.7)) { const [x, z] = at(33); tree(x - s.nx * 0.2, z - s.nz * 0.2, d === 'D' ? 0.7 : 0.85, d === 'S' ? 1 : 0); }
        }
        if (R() < 0.28) { const [x, z] = at(22); small(x, z, 'hydrant'); }
        if (R() < 0.3) { const [x, z] = at(44); small(x, z, 'bin'); }
        if (urban && R() < 0.18) { const [x, z] = at(27); small(x - s.nx * 2.2, z - s.nz * 2.2, 'bench', Math.atan2(s.nx, s.nz)); }
      }
      // curb parking: in the road lane next to this curb, facing the lane's travel direction
      if (d === 'G') continue;
      const prob = { O: 0.42, D: 0.38, S: 0.32, I: 0.25, K: 0.22, N: 0.14 }[d] || 0.2;
      const lanePos = 1.0; // metres from the curb into the road
      for (let t = 13; t <= s.len - 13; t += 7.2) {
        if (R() > prob) continue;
        const [x, z] = at(t);
        const px = x + s.nx * (0.8 + lanePos), pz = z + s.nz * (0.8 + lanePos);
        // travel direction of the lane adjacent to this curb
        const h = s.nz === -1 ? Math.PI / 2 : s.nz === 1 ? -Math.PI / 2 : s.nx === -1 ? Math.PI : 0;
        parking(px, pz, h, d, 'curb');
      }
    }
  };
  for (const blk of City.blocks) sideFurniture(blk);

  // ----- outer edges: grass strips, promenade, quays -----
  for (let t = 20; t < W; t += 40) { City.lamps.push({ x: t, z: -HR - 0.8, h: 0 }); circle(t, -HR - 0.8, 0.22, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
  for (let t = 20; t < H; t += 40) { City.lamps.push({ x: -HR - 0.8, z: t, h: Math.PI / 2 }); circle(-HR - 0.8, t, 0.22, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
  for (let t = 20; t < W + 30; t += 30) {
    if (t > JX0 - 4 && t < JX1 + 4) continue;
    City.lamps.push({ x: t, z: H + HR + 0.8, h: Math.PI }); circle(t, H + HR + 0.8, 0.22, 6, 'lamp', City.lamps[City.lamps.length - 1]);
    if (t < JX0 - 10) tree(t + 15, H + HR + 1.2, 1.1, 1);
  }
  for (let t = 20; t < H; t += 40) { City.lamps.push({ x: W + HR + 0.8, z: t, h: -Math.PI / 2 }); circle(W + HR + 0.8, t, 0.22, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
  // pines on the grass strips (north & west)
  for (let k = 0; k < 90; k++) {
    let x, z;
    if (k % 2) { x = rr(-56, -16); z = rr(-56, H - 20); } else { x = rr(-56, W + 30); z = rr(-56, -16); }
    if (Math.abs(x + 35) < 6 && z > 4 * P && z < 7.5 * P) continue;
    if (Math.abs(z + 32) < 6 && x > 3 * P && x < 6 * P) continue;
    tree(x, z, rr(0.9, 1.5), 2);
  }
  // beach palms
  for (let k = 0; k < 26; k++) {
    const x = rr(-50, JX0 - 12), z = rr(H + 14, H + 26);
    if ((x > 2 * P - 30 && x < 2 * P + 95) || (x > 8 * P - 95 && x < 8 * P + 30)) continue; // jump lanes
    tree(x, z, rr(1, 1.35), 1);
  }
  // cranes on the quays
  for (let z = 8 * P + 10; z < H + 10; z += 70) City.cranes.push({ x: W + 25, z, dir: 0 });
  for (let x = 13 * P; x < W + 30; x += 70) City.cranes.push({ x, z: H + 24, dir: 1 });
  for (const c of City.cranes) {
    const legs = c.dir === 0 ? [[-9, -5], [9, -5], [-9, 5], [9, 5]] : [[-5, -9], [5, -9], [-5, 9], [5, 9]];
    for (const [lx, lz] of legs) circle(c.x + lx, c.z + lz, 0.8, 30, 'solid');
  }
  // quay containers
  for (let z = 8 * P + 40; z < H; z += 70) {
    for (let s = 0; s < 2; s++) City.containers.push({ x: W + 24, z, y: s * 2.6, rot: 1, len: 12.2, color: hex(rp(PAL.box)) });
    box(W + 22.75, W + 25.25, z - 6.1, z + 6.1, 5.2, 'container');
  }
  // lighthouse at the end of the jetty
  {
    const lx = (JX0 + JX1) / 2, lz = JETTY_END - 9;
    cyl(lx, lz, 3.2, 0, 1.2, '#8e9399', 10);
    for (let k = 0; k < 5; k++) cyl(lx, lz, 2.6 - k * 0.12, 1.2 + k * 3.6, 1.2 + (k + 1) * 3.6, k % 2 ? '#c8322c' : '#f4f1ea', 12, 2.6 - (k + 1) * 0.12);
    cyl(lx, lz, 2.6, 19.2, 19.6, '#2b2f36', 12);
    cyl(lx, lz, 1.5, 19.6, 22.2, '#ffe6a8', 10);
    cyl(lx, lz, 1.9, 22.2, 23.6, '#2b2f36', 10, 0.3);
    circle(lx, lz, 3.3, 24, 'solid');
    City.places.lighthouse = { x: lx, y: 20.9, z: lz };
    City.places.boat = { x: JX1 + 7, z: JETTY_END - 26 };
    City.places.pier = { x: lx, z: JETTY_END - 26 };
  }
  // bollards along quay edges
  for (let z = -40; z < QUAY_S; z += 12) cyl(QUAY_E - 1.2, z, 0.3, 0, 0.8, '#2a2d33', 6);
  for (let x = JX1 + 6; x < QUAY_E; x += 12) cyl(x, QUAY_S - 1.2, 0.3, 0, 0.8, '#2a2d33', 6);

  // ----- world boundary & water edges -----
  box(WALL_W - 4, WALL_W, -400, H + 400, 50, 'wall');
  box(-400, W + 400, WALL_N - 4, WALL_N, 50, 'wall');
  box(QUAY_E, QUAY_E + 4, -400, QUAY_S + 0.5, 50, 'wall');
  box(JX1, QUAY_E + 4, QUAY_S, QUAY_S + 4, 50, 'wall');
  box(JX0 - 4, JX0, BEACH_Z0, JETTY_END + 4, 50, 'wall');
  box(JX1, JX1 + 4, QUAY_S, JETTY_END + 4, 50, 'wall');
  box(JX0 - 4, JX1 + 4, JETTY_END, JETTY_END + 4, 50, 'wall');
  box(-400, JX0 - 4, WALL_BEACH, WALL_BEACH + 4, 50, 'wall');

  // ----- stunt ramps -----
  const ramp = (x, z, h, id) => City.ramps.push({ x, z, h, len: 12, wid: 6, ht: 2.6, id });
  ramp(PARK.cx - 32, PARK.cz - 25, Math.PI / 2, 'park');
  ramp(2 * P, H + 21, Math.PI / 2, 'beach-west');
  ramp(8 * P, H + 21, -Math.PI / 2, 'beach-east');
  ramp(W + 25, 7.2 * P, Math.PI, 'quay');
  ramp(-35, 6 * P, Math.PI, 'west-strip');
  ramp(4.5 * P, -32, Math.PI / 2, 'north-strip');
  ramp(12.6 * P, H + 25, -Math.PI / 2, 'south-quay');
  ramp((JX0 + JX1) / 2, H + 34, 0, 'jetty');

  // ----- places -----
  City.places.safehouse = { x: 5 * P + 33, z: 7 * P + HR + 2.2, h: Math.PI / 2 };
  City.places.hospital = { x: 12 * P + HR + 2.2, z: 4 * P + 40, h: Math.PI };
  City.places.police = { x: 3 * P + 40, z: 5 * P + HR + 2.2, h: Math.PI / 2 };
  City.places.taxi = { x: 9 * P + 40, z: 8 * P + HR + 2.5, h: Math.PI };
  City.places.courier = { x: 7 * P + 40, z: 3 * P + HR + 2.2, h: Math.PI };
  City.places.ivo = { x: 10 * P + 40, z: 2 * P + HR + 2.2, h: Math.PI };
  City.places.juno = { x: 6 * P + 40, z: 10 * P + HR + 2.2, h: Math.PI };
  City.places.jewel = { x: 9 * P + HR + 2.2, z: 3 * P + 40, h: -Math.PI / 2 };

  // ----- collectible cassettes -----
  const T = [
    [(JX0 + JX1) / 2, JETTY_END - 18], [PARK.cx - 25, PARK.cz + 25 - 8], [-45, H + 24], [W + 32, H + 30],
    [-48, -48], [W + 32, 2 * P], [8 * P + 12.5, 5 * P + 12.5], [13 * P + 9.2, 9.2],
    [2 * P + 9.2, 9 * P + 9.2], [PARK.cx + 40, PARK.cz + 40], [6 * P + 70.8, 11 * P + 70.8], [11 * P + 9.2, 6 * P + 9.2],
  ];
  T.forEach((t, i) => City.tapes.push({ id: i, x: t[0], z: t[1] }));

  // ----- sprint races (checkpoints on intersections) -----
  City.races.push({ id: 'harbor', name: 'Harbor Sprint', nodes: [[12, 6], [13, 6], [13, 9], [11, 9], [11, 12], [7, 12], [7, 10], [4, 10], [3, 12]] });
  City.races.push({ id: 'northridge', name: 'Northridge Loop', nodes: [[2, 3], [2, 0], [6, 0], [6, 2], [10, 2], [10, 0], [14, 0], [14, 3], [9, 3]] });
  City.races.push({ id: 'downtown', name: 'Downtown Dash', nodes: [[6, 3], [11, 3], [11, 6], [8, 6], [8, 4], [6, 4], [6, 8], [10, 8], [10, 7]] });
}
