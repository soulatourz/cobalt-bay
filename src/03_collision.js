// ============================================================
// Static collision: spatial hash of boxes & circles, ground height, raycasts
// ============================================================
const Grid = {
  cell: 16, map: new Map(), stamp: 1,
  k(ix, iz) { return (ix + 1024) * 8192 + (iz + 1024); },
  add(o, x0, z0, x1, z1) {
    const c = this.cell;
    for (let ix = Math.floor(x0 / c); ix <= Math.floor(x1 / c); ix++)
      for (let iz = Math.floor(z0 / c); iz <= Math.floor(z1 / c); iz++) {
        const key = this.k(ix, iz);
        let a = this.map.get(key);
        if (!a) this.map.set(key, a = []);
        a.push(o);
      }
  },
  query(x0, z0, x1, z1, out) {
    out.length = 0;
    const s = ++this.stamp, c = this.cell;
    const ix0 = Math.floor(x0 / c), ix1 = Math.floor(x1 / c), iz0 = Math.floor(z0 / c), iz1 = Math.floor(z1 / c);
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const a = this.map.get(this.k(ix, iz));
      if (!a) continue;
      for (let i = 0; i < a.length; i++) { const o = a[i]; if (o._s === s) continue; o._s = s; out.push(o); }
    }
    return out;
  },
};
function buildCollision() {
  indexPools();
  for (const b of City.boxes) { b.isBox = true; Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
  for (const c of City.circles) { c.isBox = false; Grid.add(c, c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r); }
}

const _cand = [];
// Resolve a circle against static geometry. Moves (s.x, s.z) out of overlaps.
// Returns accumulated push in s.px/s.pz and the hardest hit collider in s.hit.
// Boxes are columns from the ground up to h, unless they have a bottom (y0): the upper floors over a shop,
// the lintel over a door. Whatever passes wholly under the bottom (its top below y0) goes underneath.
function resolveCircle(s, r, yBottom, onHit, yTop) {
  s.px = 0; s.pz = 0; s.hit = null;
  Grid.query(s.x - r - 0.1, s.z - r - 0.1, s.x + r + 0.1, s.z + r + 0.1, _cand);
  let best = 0;
  const top = yTop !== undefined ? yTop : yBottom + 1.9;
  for (let i = 0; i < _cand.length; i++) {
    const c = _cand[i];
    if (c.dead) continue;
    if (c.h < yBottom + 0.25) continue;
    if (c.y0 !== undefined && top < c.y0) continue;
    let px = 0, pz = 0, pen = 0;
    if (c.isBox) {
      const qx = clamp(s.x, c.x0, c.x1), qz = clamp(s.z, c.z0, c.z1);
      const dx = s.x - qx, dz = s.z - qz, dd = dx * dx + dz * dz;
      if (dd >= r * r) continue;
      // (a pane of glass hit hard enough goes: smashed through)
      if (onHit && c.kind === 'glass' && onHit(c)) continue;
      if (dd > 1e-9) {
        const d = Math.sqrt(dd); pen = r - d; px = dx / d * pen; pz = dz / d * pen;
      } else {
        const l = s.x - c.x0, rt = c.x1 - s.x, t = s.z - c.z0, b = c.z1 - s.z;
        const m = Math.min(l, rt, t, b);
        if (m === l) { px = -(l + r); } else if (m === rt) { px = rt + r; } else if (m === t) { pz = -(t + r); } else { pz = b + r; }
        pen = m + r;
      }
    } else {
      const dx = s.x - c.x, dz = s.z - c.z, rr = r + c.r, dd = dx * dx + dz * dz;
      if (dd >= rr * rr) continue;
      if (onHit && c.kind !== 'solid' && c.kind !== 'tree' && onHit(c)) continue; // breakable: smashed through
      const d = Math.sqrt(dd) || 1e-4; pen = rr - d; px = dx / d * pen; pz = dz / d * pen;
    }
    s.x += px; s.z += pz; s.px += px; s.pz += pz;
    if (pen > best) { best = pen; s.hit = c; }
  }
  return s.hit !== null;
}

// ---------- swimming pools: real water, a shallow end and a deep end ----------
// Each pool's floor slopes along its long side from about a metre at the shallow end to two at the deep end (the
// small backyard ones only get to about one and a half). A low wall round each basin keeps whoever is in the water
// in it (stepping off the edge from the deck still drops you in).
const POOL_CELL = 40, PoolGrid = new Map();
const poolKey = (i, j) => (i + 512) * 4096 + (j + 512);
function indexPools() {
  PoolGrid.clear();
  for (const p of City.pools) {
    p.long = p.x1 - p.x0 >= p.z1 - p.z0 ? 'x' : 'z';
    const len = p.long === 'x' ? p.x1 - p.x0 : p.z1 - p.z0;
    p.dShallow = 1.05; p.dDeep = len >= 9 ? 2.0 : 1.55;
    p.wy = CURB - 0.12;
    for (let i = Math.floor(p.x0 / POOL_CELL); i <= Math.floor(p.x1 / POOL_CELL); i++)
      for (let j = Math.floor(p.z0 / POOL_CELL); j <= Math.floor(p.z1 / POOL_CELL); j++) {
        const k = poolKey(i, j);
        if (!PoolGrid.has(k)) PoolGrid.set(k, []);
        PoolGrid.get(k).push(p);
      }
    if (!p.walled) {
      p.walled = true;
      const t = 0.3, h = CURB;
      City.boxes.push({ x0: p.x0 - t, x1: p.x1 + t, z0: p.z0 - t, z1: p.z0, h, kind: 'pool' }, { x0: p.x0 - t, x1: p.x1 + t, z0: p.z1, z1: p.z1 + t, h, kind: 'pool' },
        { x0: p.x0 - t, x1: p.x0, z0: p.z0, z1: p.z1, h, kind: 'pool' }, { x0: p.x1, x1: p.x1 + t, z0: p.z0, z1: p.z1, h, kind: 'pool' });
    }
  }
  // the estate's infinity pool
  const E = EST.pool;
  if (!E.walled) {
    E.walled = true;
    const t = 0.3, h = EST.y;
    City.boxes.push({ x0: E.x0 - t, x1: E.x1 + t, z0: E.z0 - t, z1: E.z0, h, kind: 'pool' }, { x0: E.x0 - t, x1: E.x1 + t, z0: E.z1, z1: E.z1 + t, h, kind: 'pool' },
      { x0: E.x0 - t, x1: E.x0, z0: E.z0, z1: E.z1, h, kind: 'pool' }, { x0: E.x1, x1: E.x1 + t, z0: E.z0, z1: E.z1, h, kind: 'pool' });
  }
}
function poolAt(x, z) {
  const L = PoolGrid.get(poolKey(Math.floor(x / POOL_CELL), Math.floor(z / POOL_CELL)));
  if (!L) return null;
  for (let i = 0; i < L.length; i++) { const p = L[i]; if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return p; }
  return null;
}
function poolDepth(p, x, z) {
  const t = p.long === 'x' ? (x - p.x0) / (p.x1 - p.x0) : (z - p.z0) / (p.z1 - p.z0);
  return lerp(p.dShallow, p.dDeep, smooth01((t - 0.35) / 0.35));
}
// the sea floor: the beach shelves to two and a half metres, then drops away to eight a little further out
const SEA_DEEP = 8, SEA_SHELF = 120;
function seaFloor(z) {
  if (z < BEACH_Z1) return -BEACH_DEPTH * clamp((z - BEACH_Z0) / (BEACH_Z1 - BEACH_Z0), 0, 1);
  return -BEACH_DEPTH - (SEA_DEEP - BEACH_DEPTH) * smooth01((z - BEACH_Z1) / SEA_SHELF);
}

// ground height: the streets are at 0, everything else (sidewalks, blocks, verges, quays) is up one curb;
// then the beach slope, the pond bowl, the pools and the stunt ramps
function groundBase(x, z) {
  if (z < EST.dzFlat && z > EST.z0 && x > EST.x0 && x < EST.x1) { const e = estateHeight(x, z); if (e !== undefined) return e; }
  if (onRoad(x, z)) return 0;
  // a gas station's driveways ramp up from the gutter
  if (City.drives.length) { const dr = stationDriveAt(x, z); if (dr) return driveHeight(dr, x); }
  // the gate road to Fort Arroyo ramps up from the avenue over the kerb line
  if (x < -7 && x > -11.5 && z > BASE.gateZ0 && z < BASE.gateZ1) return CURB * clamp((-7 - x) / 4.5, 0, 1);
  // (the marina's pontoons and its gangway)
  if (z > 999.0 && z < 1063.5 && x > 883.5 && x < 1049.5) { const my = marinaDeckY(x, z); if (my !== undefined) return my; }
  // (the pier's deck: ground over the sand and the sea)
  if (z > 990.0 && z < 1084.0 && x > 804.0 && x < 859.0) { const py = pierDeckY(x, z); if (py !== undefined) return py; }
  // (V171: the Serenity, at anchor off Palm Key: its decks)
  if (z > 3150 && z < 3190 && x > -40 && x < 30) { const yh = yachtHeight(x, z); if (yh !== undefined) return yh; }
  // (V86: Palm Key, out at sea: its sand, its hill, its lagoon and its jetty)
  if (z > 2500) { const pk = palmKeyHeight(x, z); if (pk !== undefined) return pk; }
  // (V156: Coyote Ridge, the walkable hills above the Glades)
  if (x < -360 && z > 975 && z < 1480) { const D = RIDGE.deck; if (D && x > D.x0 && x < D.x1 && z > D.z0 && z < D.z1) return D.y; const rg = ridgeHeight(x, z); if (rg !== undefined) return rg; }
  // (V153: the Glades, the wetland out past the western hills)
  if (x < -100 && z > 1400) { const gl = gladesHeight(x, z); if (gl !== undefined) return gl; }
  if (x < JX0 && z > BEACH_Z0) return seaFloor(z);
  // (V165: Pelican Key, halfway out along the causeway)
  if (z > 2190 && z < 2540 && x > 1480 && x < 1730) { const pe = pelicanHeight(x, z); if (pe !== undefined) return pe; }
  // (V161: the open sea south of the south coast's quay, under the Palm Key causeway: deep water, not the quay's floor)
  if (z > QUAY_S2 + 4) return -BEACH_DEPTH - (SEA_DEEP - BEACH_DEPTH) * smooth01((z - QUAY_S2 - 4) / 60);
  if (PoolGrid.size) { const pl = poolAt(x, z); if (pl) return CURB - poolDepth(pl, x, z); }
  return CURB;
}
function groundHeight(x, z) {
  let g = groundBase(x, z);
  const pdx = x - POND.x, pdz = z - POND.z;
  if (pdx * pdx + pdz * pdz < POND.r * POND.r) {
    const pd = Math.sqrt(pdx * pdx + pdz * pdz);
    g = Math.min(g, CURB - (CURB + 2.3) * smooth01((POND.r - pd) / 6));
  }
  for (let i = 0; i < City.ramps.length; i++) {
    const r = City.ramps[i];
    const dx = x - r.x, dz = z - r.z;
    if (dx > 9 || dx < -9 || dz > 9 || dz < -9) continue;
    const sh = Math.sin(r.h), ch = Math.cos(r.h);
    const along = dx * sh + dz * ch, side = -dx * ch + dz * sh;
    if (r.base === undefined) r.base = groundBase(r.x, r.z);
    if (Math.abs(side) < r.wid / 2 && Math.abs(along) < r.len / 2) g = Math.max(g, r.base + r.ht * (along + r.len / 2) / r.len);
  }
  return g;
}
// the floor under someone standing at height y, from the walkable floors above the ground (City.slabs): flat slabs
// { x0, x1, z0, z1, y } and stair runs { ..., ya, yb, axis } rising from ya at the low-coordinate end to yb at the
// other. Only a floor within a step of the feet counts (so you walk under a slab, and up a stair). -Infinity: none
// (asked for everyone on a floor every frame: the slabs are listed by 16 m cell, each in every cell it covers, made
// again whenever the list grows; heights are read as they are, since some floors move, like the hotel's)
const SlabCells = { list: null, n: 0, map: new Map(), all: [] };
function floorAt(x, z, y) {
  const S = SlabCells;
  if (S.list !== City.slabs || S.n !== City.slabs.length) {
    S.list = City.slabs; S.n = City.slabs.length; S.map.clear(); S.all = [];
    for (const s of City.slabs) {
      const i0 = Math.floor(s.x0 / 16), i1 = Math.floor(s.x1 / 16), j0 = Math.floor(s.z0 / 16), j1 = Math.floor(s.z1 / 16);
      // (one too big to list, or with no edges, is checked every time)
      if (!((i1 - i0 + 1) * (j1 - j0 + 1) <= 4096)) { S.all.push(s); continue; }
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 65536 + j; let a = S.map.get(k); if (!a) S.map.set(k, a = []); a.push(s); }
    }
  }
  let best = -Infinity;
  const L = S.map.get(Math.floor(x / 16) * 65536 + Math.floor(z / 16));
  if (L) for (let i = 0; i < L.length; i++) { const t = slabTop(L[i], x, z); if (t <= y + 0.5 && t > best) best = t; }
  for (let i = 0; i < S.all.length; i++) { const t = slabTop(S.all[i], x, z); if (t <= y + 0.5 && t > best) best = t; }
  return best;
}
// a slab's top at (x, z), or NaN off it
function slabTop(s, x, z) {
  if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return NaN;
  return s.axis ? lerp(s.ya, s.yb, s.axis === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0)) : s.y;
}
function waterSurfaceAt(x, z) {
  { const P0 = EST.pool; if (x > P0.x0 && x < P0.x1 && z > P0.z0 && z < P0.z1) return EST.y - 0.1; }
  if (PoolGrid.size) { const pl = poolAt(x, z); if (pl) return pl.wy; }
  const pdx = x - POND.x, pdz = z - POND.z;
  if (pdx * pdx + pdz * pdz < POND.r * POND.r) return -0.12;
  if (x < JX0 && z > BEACH_Z0) return z > 990.0 && z < 1084.0 && x > 804.0 && x < 859.0 && pierDeckY(x, z) !== undefined ? -99 : WATER_Y + seaLiftAt(z);
  if (z > QUAY_S2 + 4) return WATER_Y + seaLiftAt(z);
  return -99;
}
function rampAt(x, z, pad = 0) {
  for (const r of City.ramps) {
    const dx = x - r.x, dz = z - r.z;
    const sh = Math.sin(r.h), ch = Math.cos(r.h);
    const along = dx * sh + dz * ch, side = -dx * ch + dz * sh;
    if (Math.abs(side) < r.wid / 2 + pad && Math.abs(along) < r.len / 2 + pad) return r;
  }
  return null;
}

// first hit fraction (0..1) of segment against tall boxes; 1 = clear
function raycastStatic(x0, y0, z0, x1, y1, z1) {
  const minX = Math.min(x0, x1), maxX = Math.max(x0, x1), minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
  Grid.query(minX, minZ, maxX, maxZ, _cand);
  const dx = x1 - x0, dz = z1 - z0;
  let tBest = 1;
  for (let i = 0; i < _cand.length; i++) {
    const c = _cand[i];
    if (!c.isBox || c.dead || c.h < 2.2 || c.noCam) continue;
    if (c.y0 !== undefined && Math.max(y0, y1) < c.y0) continue;
    let tmin = 0, tmax = tBest;
    if (Math.abs(dx) < 1e-9) { if (x0 < c.x0 || x0 > c.x1) continue; }
    else {
      let ta = (c.x0 - x0) / dx, tb = (c.x1 - x0) / dx;
      if (ta > tb) { const t = ta; ta = tb; tb = t; }
      tmin = Math.max(tmin, ta); tmax = Math.min(tmax, tb);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dz) < 1e-9) { if (z0 < c.z0 || z0 > c.z1) continue; }
    else {
      let ta = (c.z0 - z0) / dz, tb = (c.z1 - z0) / dz;
      if (ta > tb) { const t = ta; ta = tb; tb = t; }
      tmin = Math.max(tmin, ta); tmax = Math.min(tmax, tb);
      if (tmin > tmax) continue;
    }
    const yAt = y0 + (y1 - y0) * tmin;
    if (c.y0 !== undefined) {
      // a box with a bottom: hit only where the segment is between its bottom and top inside it
      const yB = y0 + (y1 - y0) * tmax, lo = Math.min(yAt, yB), hi = Math.max(yAt, yB);
      if (hi < c.y0 || lo > c.h) continue;
      if (yAt >= c.y0 && yAt < c.h) { if (tmin < tBest) tBest = tmin; continue; }
      const tc = (c.y0 - y0) / ((y1 - y0) || 1e-9);
      if (tc >= tmin && tc <= tmax && tc < tBest) tBest = tc;
      continue;
    }
    if (yAt < c.h && tmin < tBest) tBest = tmin;
  }
  return tBest;
}
function lineOfSight(ax, az, bx, bz) { return raycastStatic(ax, 1.6, az, bx, 1.6, bz) >= 0.999; }

// under a roof or a ceiling here (a box with a bottom over your head: the floors over a shop, a canopy, a lobby's
// ceiling, a stand's roof): whoever's deciding about an umbrella
const _covCand = [];
function coveredAt(x, y, z) {
  Grid.query(x - 0.05, z - 0.05, x + 0.05, z + 0.05, _covCand);
  for (const c of _covCand) {
    if (c.dead || !c.isBox || c.y0 === undefined) continue;
    if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && c.y0 > y + 1.0 && c.y0 < y + 60) return true;
  }
  return false;
}
// is a point free of static geometry (for spawning)?
// (y: someone standing at that height, upstairs: only what's at their level is in the way)
function pointFree(x, z, r, y) {
  Grid.query(x - r, z - r, x + r, z + r, _cand);
  for (const c of _cand) {
    if (c.dead) continue;
    if (y !== undefined) { if (c.h < y + 0.25 || (c.y0 !== undefined && c.y0 > y + 1.9)) continue; }
    if (c.isBox) { if (y === undefined && c.y0 !== undefined && c.y0 > 2) continue; if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) return false; }
    else if (d2(x, z, c.x, c.z) < (r + c.r) * (r + c.r)) return false;
  }
  return true;
}
// (V65) the ground under something at height y: the street, or a raised road deck within a step under it (deckAt,
// 02v_highway.js). What vehicles stand on: the street under a viaduct never lifts anything up onto it, and the deck
// never lets what's on it drop through. Away from the decks it's just groundHeight.
function groundAt(x, z, y) { const g = groundHeight(x, z), d = deckAt(x, z, y); return d > g ? d : g; }
