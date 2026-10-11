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
  for (const b of City.boxes) { b.isBox = true; Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
  for (const c of City.circles) { c.isBox = false; Grid.add(c, c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r); }
}

const _cand = [];
// Resolve a circle against static geometry. Moves (s.x, s.z) out of overlaps.
// Returns accumulated push in s.px/s.pz and the hardest hit collider in s.hit.
function resolveCircle(s, r, yBottom, onHit) {
  s.px = 0; s.pz = 0; s.hit = null;
  Grid.query(s.x - r - 0.1, s.z - r - 0.1, s.x + r + 0.1, s.z + r + 0.1, _cand);
  let best = 0;
  for (let i = 0; i < _cand.length; i++) {
    const c = _cand[i];
    if (c.dead) continue;
    if (c.h < yBottom + 0.25) continue;
    let px = 0, pz = 0, pen = 0;
    if (c.isBox) {
      const qx = clamp(s.x, c.x0, c.x1), qz = clamp(s.z, c.z0, c.z1);
      const dx = s.x - qx, dz = s.z - qz, dd = dx * dx + dz * dz;
      if (dd >= r * r) continue;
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

// ground height (beach slope, pond bowl, stunt ramps)
function groundHeight(x, z) {
  let g = 0;
  if (x < JX0 && z > BEACH_Z0) g = -BEACH_DEPTH * clamp((z - BEACH_Z0) / (BEACH_Z1 - BEACH_Z0), 0, 1);
  const pdx = x - POND.x, pdz = z - POND.z;
  if (pdx * pdx + pdz * pdz < POND.r * POND.r) {
    const pd = Math.sqrt(pdx * pdx + pdz * pdz);
    g = Math.min(g, -0.75 * smooth01((POND.r - pd) / 5));
  }
  for (let i = 0; i < City.ramps.length; i++) {
    const r = City.ramps[i];
    const dx = x - r.x, dz = z - r.z;
    if (dx > 9 || dx < -9 || dz > 9 || dz < -9) continue;
    const sh = Math.sin(r.h), ch = Math.cos(r.h);
    const along = dx * sh + dz * ch, side = -dx * ch + dz * sh;
    if (Math.abs(side) < r.wid / 2 && Math.abs(along) < r.len / 2) g = Math.max(g, r.ht * (along + r.len / 2) / r.len);
  }
  return g;
}
function waterSurfaceAt(x, z) {
  const pdx = x - POND.x, pdz = z - POND.z;
  if (pdx * pdx + pdz * pdz < POND.r * POND.r) return -0.12;
  if (x < JX0 && z > BEACH_Z0) return WATER_Y;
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
    if (!c.isBox || c.dead || c.h < 2.2) continue;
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
    if (yAt < c.h && tmin < tBest) tBest = tmin;
  }
  return tBest;
}
function lineOfSight(ax, az, bx, bz) { return raycastStatic(ax, 1.6, az, bx, 1.6, bz) >= 0.999; }

// is a point free of static geometry (for spawning)?
function pointFree(x, z, r) {
  Grid.query(x - r, z - r, x + r, z + r, _cand);
  for (const c of _cand) {
    if (c.dead) continue;
    if (c.isBox) { if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) return false; }
    else if (d2(x, z, c.x, c.z) < (r + c.r) * (r + c.r)) return false;
  }
  return true;
}
