// ============================================================
// V153: the Glades, a wide wetland south-west of the city, past where the western hills come down to the sea (about
// 1.3 km by 0.9). A river of sawgrass standing in a hand's depth of tea-dark water, long open sloughs running with the
// flow, tree islands of hardwoods and cabbage palms, domes of cypress standing in the water, and towards the open sea
// the marsh breaking up into a maze of mangrove islands. Winding channels deep enough for any boat run through it to
// the sea on three sides; an airboat skims over the grass anywhere. Gator Hole Camp sits on a low island beside the
// main channel near the north-east entrance: a bait shop and bar, a dock, airboats for hire.
// Pure layout data and the ground's shape here (groundBase asks gladesHeight). The ground is worked out once into a
// grid of heights three metres apart (the first time anything asks), and read back from it: the same numbers draw it
// (04zg_glades.js) and carry you over it. Drawn and run in 04zg_glades.js.
// ============================================================
const GL = {
  x0: -1460, x1: -150, z0: 1460, z1: 2340, S: 3,
  // (the marsh's rough oval: its middle and half-widths)
  ox: -800, oz: 1880, orx: 700, orz: 470,
  nx: 0, nz: 0, h: null, o: null, cutK: null, ready: false,
  // the camp: its island's middle and its ground's height (set when the grid is made)
  camp: { x: -405, z: 1604, r: 26, y: WATER_Y + 0.7 },
  deckY: WATER_Y + 0.55,
  // the channels' centre lines (sampled every 2 m once worked out) and the lakes
  chans: [], lakes: [], trees: [], decks: [],
};
const nearGlades = (x, z, m = 0) => x > GL.x0 - m && x < GL.x1 + m && z > GL.z0 - m && z < GL.z1 + m;
// a few octaves of the hills' value noise
function glN(x, z, o = 3) { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < o; i++) { s += a * vnoise2(x * f, z * f); t += a; f *= 2.03; a *= 0.5; } return s / t; }
// the channels: [control points], half width, depth below the water. The main one comes in from the bay at the
// north-east, past the camp, and out to the sea at the south-west; the others branch off it
const GL_CHANS = [
  { w: 8, d: 2.3, main: true, pts: [[-60, 1400], [-180, 1470], [-280, 1560], [-338, 1640], [-470, 1644], [-560, 1700], [-700, 1800], [-860, 1890], [-1000, 2010], [-1150, 2130], [-1300, 2230], [-1540, 2340]] },
  { w: 6, d: 1.8, pts: [[-560, 1700], [-700, 1640], [-860, 1600], [-1040, 1585], [-1220, 1560], [-1380, 1530], [-1560, 1520]] },
  { w: 6, d: 1.8, pts: [[-860, 1890], [-820, 2000], [-760, 2120], [-700, 2240], [-640, 2420]] },
  { w: 5, d: 1.6, pts: [[-1150, 2130], [-1220, 2000], [-1270, 1880], [-1290, 1790]] },
  { w: 5, d: 1.6, pts: [[-338, 1640], [-290, 1760], [-262, 1880], [-250, 2000], [-215, 2140], [-170, 2280], [-140, 2420]] },
  { w: 5, d: 1.6, pts: [[-1000, 2010], [-930, 2120], [-892, 2196]] },
  { w: 4, d: 1.4, pts: [[-700, 1800], [-640, 1860], [-600, 1920], [-566, 1956]] },
];
const GL_LAKES = [{ x: -1290, z: 1740, r: 55 }, { x: -880, z: 2232, r: 40 }, { x: -556, z: 1984, r: 32 }];
// work the ground out (once)
function gladesBuild() {
  if (GL.ready) return;
  GL.ready = true;
  const S = GL.S, nx = GL.nx = Math.ceil((GL.x1 - GL.x0) / S) + 1, nz = GL.nz = Math.ceil((GL.z1 - GL.z0) / S) + 1;
  const h = GL.h = new Float32Array(nx * nz), o = GL.o = new Float32Array(nx * nz);
  const cutK = GL.cutK = new Float32Array(nx * nz), cutD = new Float32Array(nx * nz);
  // the channels: a smooth line through the points, wandering from side to side (less where it starts and ends, so
  // a branch meets its river, and none by the camp's dock), stamped into the grid as a bed with sloping banks
  const C = GL.camp, dockAt = { x: -405, z: 1642 };
  const stamp = (x, z, w, d, fade) => {
    const R = w + fade, i0 = Math.max(0, Math.floor((x - R - GL.x0) / S)), i1 = Math.min(nx - 1, Math.ceil((x + R - GL.x0) / S));
    const j0 = Math.max(0, Math.floor((z - R - GL.z0) / S)), j1 = Math.min(nz - 1, Math.ceil((z + R - GL.z0) / S));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dd = Math.hypot(GL.x0 + i * S - x, GL.z0 + j * S - z);
      if (dd > R) continue;
      const k = smooth01((R - dd) / fade), c = j * nx + i;
      if (k > cutK[c]) { cutK[c] = k; cutD[c] = d; } else if (k === 1 && d > cutD[c]) cutD[c] = d;
    }
  };
  for (const ch of GL_CHANS) {
    const curve = new THREE.CatmullRomCurve3(ch.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
    const len = curve.getLength(), n = Math.max(2, Math.round(len / 2)), pts = curve.getSpacedPoints(n), line = [];
    const A = ch.w * 1.7, lam = 110 + ch.w * 7, ph = ch.pts[0][0] * 0.013;
    for (let k = 0; k <= n; k++) {
      const p = pts[k], q = pts[Math.min(n, k + 1)], r0 = pts[Math.max(0, k - 1)];
      let tx = q.x - r0.x, tz = q.z - r0.z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const s = k / n * len;
      let off = A * Math.sin(s / lam * TAU + ph) + A * 0.35 * Math.sin(s / lam * 2.7 * TAU + ph * 1.7);
      off *= smooth01(s / 70) * smooth01((len - s) / 70) * smooth01((Math.hypot(p.x - dockAt.x, p.z - dockAt.z) - 60) / 70);
      const x = p.x - tz * off, z = p.z + tx * off;
      line.push({ x, z });
      stamp(x, z, ch.w, ch.d, 6);
    }
    GL.chans.push({ w: ch.w, d: ch.d, main: !!ch.main, line });
  }
  for (const L of GL_LAKES) { GL.lakes.push(L); stamp(L.x, L.z, L.r, 2.0, 10); }
  // the marsh
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = GL.x0 + i * S, z = GL.z0 + j * S, c = j * nx + i;
    const nb = glN(x / 240 + 11.3, z / 240 - 4.7), nf = glN(x / 34 + 2.2, z / 34 + 9.1);
    // the sawgrass flats: a hand's depth of water over the peat here, the mud just showing there
    let y = clamp(WATER_Y + 0.03 + (nf - 0.5) * 1.0 + (nb - 0.5) * 0.7, WATER_Y - 0.45, WATER_Y + 0.28);
    // sloughs: long open water, running north to south with the flow
    const ns = glN(x / 80 - 3.3, z / 190 + 6.1);
    if (ns > 0.62) y = Math.min(y, lerp(y, WATER_Y - 1.0, smooth01((ns - 0.62) / 0.07)));
    // tree islands, drawn out along the flow
    const nh = glN(x / 95 + 5.5, z / 210 + 1.7);
    if (nh > 0.64) y = Math.max(y, WATER_Y + 0.35 + 1.4 * smooth01((nh - 0.64) / 0.12));
    // the edges: towards the open sea the marsh breaks up into mangrove islands, fewer and smaller the further out,
    // then deep water (the north edge, under the hills, ends quickly)
    // (the outline: a rough oval, its edge wandering in and out, and always open water at the box's own edge)
    const ex = (x - GL.ox) / GL.orx, ez = (z - GL.oz) / GL.orz, ang = Math.atan2(ez, ex);
    const re = Math.pow(Math.pow(Math.abs(ex), 2.6) + Math.pow(Math.abs(ez), 2.6), 1 / 2.6);
    const wob = 0.3 * (glN(Math.cos(ang) * 1.6 + 5.2, Math.sin(ang) * 1.6 + 9.1) - 0.5) + 0.05 * Math.sin(ang * 5 + 1.3) + 0.16 * (glN(x / 130 + 1.1, z / 130 + 7.7) - 0.5);
    const dEdge = Math.min(x - GL.x0, GL.x1 - x, z - GL.z0, GL.z1 - z);
    const oo = Math.max(smooth01((re - 0.74 - wob) / 0.3), 1 - smooth01(dEdge / 90));
    if (oo > 0) {
      const ni = glN(x / 26 + 4.4, z / 26 - 8.8);
      const out = ni > 0.47 + oo * 0.25 ? WATER_Y + 0.1 + (ni - 0.5) * 0.3 : WATER_Y - 0.5 - 7.5 * smooth01(oo * 1.3 - 0.15);
      y = lerp(y, out, smooth01(oo / 0.4));
    }
    o[c] = oo;
    // the camp's island: low and flat, a little longer east to west
    const cd = Math.hypot((x - C.x) / 1.3, z - C.z);
    if (cd < C.r + 10) y = Math.max(y, lerp(y, C.y, smooth01((C.r + 10 - cd) / 10)));
    // the channels and lakes cut through all of it
    if (cutK[c] > 0) y = lerp(y, WATER_Y - cutD[c], cutK[c]);
    h[c] = y;
  }
  // the camp's dock: a walk from the island out over the bank, a long landing stage along the channel
  GL.decks.push({ x0: -407, x1: -403, z0: 1622, z1: 1637, y: GL.deckY }, { x0: -432, x1: -378, z0: 1635, z1: 1638.5, y: GL.deckY });
  gladesTrees();
}
// the bare ground (no decks): read back from the grid
function gladesGround(x, z) {
  if (!GL.ready) gladesBuild();
  const fx = clamp((x - GL.x0) / GL.S, 0, GL.nx - 1.001), fz = clamp((z - GL.z0) / GL.S, 0, GL.nz - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, c = j * GL.nx + i, h = GL.h;
  return (h[c] * (1 - u) + h[c + 1] * u) * (1 - v) + (h[c + GL.nx] * (1 - u) + h[c + GL.nx + 1] * u) * v;
}
function gladesAt(arr, x, z) {
  const i = clamp(Math.round((x - GL.x0) / GL.S), 0, GL.nx - 1), j = clamp(Math.round((z - GL.z0) / GL.S), 0, GL.nz - 1);
  return arr[j * GL.nx + i];
}
function gladesDeckAt(x, z) {
  for (const D of GL.decks) if (x > D.x0 && x < D.x1 && z > D.z0 && z < D.z1) return D.y;
  return undefined;
}
// the ground for groundBase: undefined outside, else the deck or the marsh
function gladesHeight(x, z) {
  if (!nearGlades(x, z)) return undefined;
  if (!GL.ready) gladesBuild();
  const dk = gladesDeckAt(x, z);
  if (dk !== undefined) return dk;
  return gladesGround(x, z);
}
// ---------- the trees: what grows where ----------
// (kinds for the flora: 6 a red mangrove on its arching roots, 7 a bald cypress, 8 a cabbage palm, 9 a hardwood (live
// oak, gumbo limbo) on a tree island)
function gladesTrees() {
  const R = mulberry32(5150), S = 6, C = GL.camp;
  for (let z = GL.z0 + 3; z < GL.z1; z += S) for (let x = GL.x0 + 3; x < GL.x1; x += S) {
    const px = x + (R() - 0.5) * 4.5, pz = z + (R() - 0.5) * 4.5, r = R(), r2 = R();
    if (Math.hypot((px - C.x) / 1.3, pz - C.z) < C.r + 12) continue;
    const y = gladesGround(px, pz), oo = gladesAt(GL.o, px, pz), ck = gladesAt(GL.cutK, px, pz);
    if (y < WATER_Y - 0.5 || ck > 0.6) continue;
    let kind = -1, s = 0.85 + r2 * 0.4;
    if (y > WATER_Y + 0.5) {
      // a tree island: hardwoods and palms, a cypress or two at its wet edge
      if (r < 0.6) { const q = R(); kind = q < 0.32 ? 8 : q < 0.88 ? 9 : 7; if (kind === 9) s = 0.9 + r2 * 0.55; }
    } else if (oo > 0.12 && y > WATER_Y - 0.3 && y < WATER_Y + 0.45) {
      // the mangrove fringe: thick on its islands
      if (r < 0.72) kind = 6;
    } else if (y < WATER_Y + 0.35) {
      // cypress domes: tallest in the middle, standing in the water
      const nc = glN(px / 70 + 8, pz / 70 - 2);
      if (nc > 0.68 && r < 0.62) { kind = 7; s = 0.7 + 0.7 * smooth01((nc - 0.68) / 0.09) + r2 * 0.2; }
      else if (ck > 0.05 && r < 0.05) kind = oo > 0.05 || px < -900 ? 6 : 7;
      else if (r < 0.0035) kind = r2 < 0.5 ? 8 : 7;
    }
    if (kind >= 0) GL.trees.push({ x: px, z: pz, kind, s });
  }
  // a few palms on the camp's island, round the edge
  for (const a of [0.3, 1.1, 2.0, 2.6, 3.5, 4.4, 5.6]) GL.trees.push({ x: C.x + Math.cos(a) * C.r * 1.25, z: C.z + Math.sin(a) * C.r * 0.95 - 4, kind: 8, s: 0.9 + 0.2 * Math.sin(a * 3) });
}
