// ============================================================
// V156: Coyote Ridge, the hills above the Glades. Where the western range comes down to the sea, its lower slopes
// are open country you can walk: golden grass, dark scrub in the folds, oaks in the gullies, boulders, a trail up
// from a little landing on the shore to a lookout. Deer, wild boar, coyotes and jackrabbits live here (05m_game.js);
// hunting is allowed with a licence from Gator Hole Camp.
// The ground here is the backdrop hills' own shape (hillHeight), worked out finer: a grid three metres apart that
// takes over from the backdrop's 30 m one inside this rectangle (whose edges are on that one's lines, and where the
// two meet the fine one follows the coarse one's triangles exactly, so there's no crack), with gullies, rocky knolls
// and the trail added in.
// ============================================================
const RIDGE = {
  // (on the backdrop's 30 m lines: -1360 + 30i, -1360 + 30j)
  x0: -1030, x1: -370, z0: 980, z1: 1460, S: 3, blend: 60,
  nx: 0, nz: 0, h: null, ready: false,
  landing: { x: -560, z: 1428 }, lookout: null, trail: [], rocks: [], trees: [],
};
const nearRidge = (x, z, m = 0) => x > RIDGE.x0 - m && x < RIDGE.x1 + m && z > RIDGE.z0 - m && z < RIDGE.z1 + m;
// the backdrop's own surface: its 30 m grid's triangles (split corner to corner the way Backdrop.hills splits them)
function ridgeCoarse(x, z) {
  const G = 30, X0 = -1360, Z0 = -1360, fi = (x - X0) / G, fj = (z - Z0) / G, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
  const xa = X0 + i * G, za = Z0 + j * G;
  const a = hillHeight(xa, za), b = hillHeight(xa + G, za), c = hillHeight(xa, za + G), d = hillHeight(xa + G, za + G);
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
function ridgeBuild() {
  if (RIDGE.ready) return;
  RIDGE.ready = true;
  const S = RIDGE.S, nx = RIDGE.nx = Math.round((RIDGE.x1 - RIDGE.x0) / S) + 1, nz = RIDGE.nz = Math.round((RIDGE.z1 - RIDGE.z0) / S) + 1;
  const h = RIDGE.h = new Float32Array(nx * nz);
  // the trail: from the landing up the slope in long zigzags to a lookout on a knoll
  const L = RIDGE.landing, pts = [[L.x, L.z], [-600, 1380], [-540, 1330], [-640, 1280], [-600, 1220], [-700, 1170], [-660, 1110], [-760, 1060]];
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
  const tp = curve.getSpacedPoints(Math.round(curve.getLength() / 3));
  RIDGE.trail = tp.map(p => ({ x: p.x, z: p.z }));
  RIDGE.lookout = { x: -760, z: 1060 };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = RIDGE.x0 + i * S, z = RIDGE.z0 + j * S;
    const coarse = ridgeCoarse(x, z);
    // (the detail: the true surface, gullies cut down the slope, lumps and rocky knolls; none at the edges)
    const base = hillHeight(x, z), dEdge = Math.min(x - RIDGE.x0, RIDGE.x1 - x, z - RIDGE.z0, RIDGE.z1 - z), w = smooth01(dEdge / RIDGE.blend);
    const gul = 1 - Math.abs(glN(x / 70 + 2.1, z / 140 - 1.3, 3) * 2 - 1), slopeK = clamp((base + 2) / 30, 0, 1);
    let det = base - 2.6 * smooth01((gul - 0.72) / 0.2) * slopeK + 1.4 * (glN(x / 22 + 9.1, z / 22 + 4.4, 3) - 0.5) * slopeK;
    h[j * nx + i] = lerp(coarse, det, w);
  }
  // the trail's bed: eased into the slope a little, flatter across
  for (const p of RIDGE.trail) {
    const i0 = Math.round((p.x - RIDGE.x0) / S), j0 = Math.round((p.z - RIDGE.z0) / S);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = i0 + di, j = j0 + dj; if (i < 1 || j < 1 || i >= nx - 1 || j >= nz - 1) continue; const c = j * nx + i; h[c] = lerp(h[c], (h[c - 1] + h[c + 1] + h[c - nx] + h[c + nx]) / 4, 0.6); }
  }
  // boulders, the oaks in the gullies, scrub on the slopes
  const R = mulberry32(6161);
  for (let k = 0; k < 520; k++) {
    const x = RIDGE.x0 + 20 + R() * (RIDGE.x1 - RIDGE.x0 - 40), z = RIDGE.z0 + 20 + R() * (RIDGE.z1 - RIDGE.z0 - 60), y = ridgeGround(x, z);
    if (y < WATER_Y + 1.5) continue;
    if (RIDGE.trail.some(p => Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 3)) continue;
    const gul = 1 - Math.abs(glN(x / 70 + 2.1, z / 140 - 1.3, 3) * 2 - 1), rk = glN(x / 90 + 6, z / 90 + 1, 2);
    // (V191: the gun club's range kept clear: 10zzx_range.js; the stream drawn the same either way)
    const keep = !(x > -637 && x < -602 && z > 1327 && z < 1399);
    if (rk > 0.62 && R() < 0.8) { const o = { x, z, y, s: 0.6 + R() * 1.8, r: R() * TAU }; if (keep) RIDGE.rocks.push(o); }
    else if (gul > 0.75 && R() < 0.85) { const o = { x, z, kind: 9, s: 0.8 + R() * 0.6 }; if (keep) RIDGE.trees.push(o); }
    else if (R() < 0.55) { const o = { x, z, kind: 5, s: 1.2 + R() * 1.4 }; if (keep) RIDGE.trees.push(o); }
  }
}
function ridgeGround(x, z) {
  if (!RIDGE.ready) ridgeBuild();
  const fx = clamp((x - RIDGE.x0) / RIDGE.S, 0, RIDGE.nx - 1.001), fz = clamp((z - RIDGE.z0) / RIDGE.S, 0, RIDGE.nz - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, c = j * RIDGE.nx + i, h = RIDGE.h, nx = RIDGE.nx;
  return (h[c] * (1 - u) + h[c + 1] * u) * (1 - v) + (h[c + nx] * (1 - u) + h[c + nx + 1] * u) * v;
}
// the ground for groundBase: undefined outside, and out on the water off the shore (the sea's floor takes over)
function ridgeHeight(x, z) {
  if (!nearRidge(x, z)) return undefined;
  const y = ridgeGround(x, z);
  return y < -2.5 ? undefined : y;
}
