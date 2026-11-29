// ============================================================
// V86: Palm Key, a small tropical island two kilometres out to sea south of Sandline (reached by seaplane from
// Lighthouse Marina: 10zz_palmkey.js). About 350 m across: white sand all round, a low green hill in the middle
// with palms everywhere, a turquoise lagoon. On the north beach, facing home, the Palm Key Lodge (an open-sided
// thatched pavilion with its bar), the seaplane jetty out into the lagoon, loungers and umbrellas along the sand;
// off the west beach a boardwalk out over the water to eight over-water bungalows, one of them yours for the night
// if you book it; hammocks between the palms.
// Pure layout data and the ground's shape here (groundBase asks palmKeyHeight); drawn and run in 10zz_palmkey.js.
// ============================================================
const PK = {
  x: 430, z: 3000, r0: 150, deck: 0.85,
  // the jetty north from the north beach, its floating end where the seaplane ties up
  jetty: { x0: 0, x1: 0, z0: 0, z1: 0, w: 3.2 },
  // the boardwalk west from the west beach, the cross walk at its end, the bungalows along it
  walk: null, cross: null, bungalows: [],
  lodge: null, loungers: [], hammocks: [], trees: [],
  // (V161: the causeway's turning circle and parking, cut into the slope behind the east beach: 02vc_causeway.js)
  pad: { x0: 556, x1: 592, z0: 2982, z1: 3018, y: 1.4 },
};
// the coast: how far out the sand meets the water, by direction (an irregular round)
function pkCoast(th) { return PK.r0 + 26 * Math.sin(3 * th + 0.7) + 14 * Math.sin(5 * th + 2.1) + 7 * Math.sin(7 * th + 0.3); }
// a point at direction th, d metres inside the coast (negative: out on the water)
function pkAt(th, d) { const r = pkCoast(th) - d; return { x: PK.x + Math.cos(th) * r, z: PK.z + Math.sin(th) * r }; }
const nearPalmKey = (x, z, m = 0) => Math.abs(x - PK.x) < 480 + m && Math.abs(z - PK.z) < 480 + m;
// the decks over the water (the jetty, the boardwalk and the bungalows' own decks): their height, or undefined
function pkDeckAt(x, z) {
  for (const R of PK.decks) if (x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1) return PK.deck;
  return undefined;
}
// the ground: the decks; the island (the beach rising from the water's edge, the hill); the lagoon's floor going
// down to six metres, then to the sea's eight
function palmKeyHeight(x, z) {
  if (!nearPalmKey(x, z)) return undefined;
  const dk = pkDeckAt(x, z);
  if (dk !== undefined) return dk;
  // (V161: the causeway's pad, level, the ground easing into it over 14 m)
  const pd = PK.pad, ex = Math.max(pd.x0 - x, x - pd.x1, 0), ez = Math.max(pd.z0 - z, z - pd.z1, 0);
  if (ex < 14 && ez < 14) { const e = Math.hypot(ex, ez), h = pkNatural(x, z); return e >= 14 || h === undefined ? h : lerp(pd.y, h, smooth01(e / 14)); }
  return pkNatural(x, z);
}
function pkNatural(x, z) {
  const dx = x - PK.x, dz = z - PK.z, d = Math.hypot(dx, dz), th = Math.atan2(dz, dx), dIn = pkCoast(th) - d;
  if (dIn >= 0) {
    if (dIn < 28) return WATER_Y + 2.0 * smooth01(dIn / 28);
    return WATER_Y + 2.0 + 9 * smooth01((dIn - 28) / 90) + 0.6 * Math.sin(x * 0.05) * Math.sin(z * 0.06) * smooth01((dIn - 28) / 30);
  }
  const o = -dIn;
  if (o > 230) return undefined;
  const lag = WATER_Y - 1.7 * smooth01(o / 40) - 3.5 * smooth01((o - 40) / 80);
  return lerp(lag, -SEA_DEEP, smooth01((o - 130) / 100));
}
// ---------- the layout ----------
{
  const N = -Math.PI / 2, Wd = Math.PI;
  // the jetty: from the north beach's water's edge, out 70 m
  const j0 = pkAt(N, 6), j1 = pkAt(N, -70);
  PK.jetty = { x0: j0.x - PK.jetty.w / 2, x1: j0.x + PK.jetty.w / 2, z0: j1.z, z1: j0.z + 0.5, w: PK.jetty.w, x: j0.x };
  PK.float = { x0: PK.jetty.x - 9, x1: PK.jetty.x + 3, z0: j1.z - 4, z1: j1.z + 0.5 };
  PK.planeAt = { x: PK.jetty.x - 7.5, z: j1.z + 6, h: Math.PI };
  // the boardwalk west from the west beach, out 48 m, then the cross walk; four bungalows each side of it
  const w0 = pkAt(Wd, 5), w1 = pkAt(Wd, -48);
  PK.walk = { x0: w1.x, x1: w0.x + 0.5, z0: w0.z - 1.4, z1: w0.z + 1.4 };
  PK.cross = { x0: w1.x - 2.8, x1: w1.x, z0: w0.z - 34, z1: w0.z + 34 };
  for (let k = 0; k < 8; k++) {
    const side = k < 4 ? -1 : 1, i = k % 4, bz = w0.z + side * (9 + i * 8), bx = w1.x - 2.8;
    // (each on its stilts west of the cross walk, its own deck, its door facing the walk)
    PK.bungalows.push({ k, x: bx - 6.5, z: bz, x0: bx - 11, x1: bx - 2, z0: bz - 3, z1: bz + 3, deck: { x0: bx - 2.1, x1: bx, z0: bz - 1.8, z1: bz + 1.8 }, door: { x: bx - 1.2, z: bz } });
  }
  PK.decks = [PK.jetty, PK.float, PK.walk, PK.cross, ...PK.bungalows.map(b => b.deck), ...PK.bungalows.map(b => ({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }))];
  // the lodge: a thatched pavilion just up the north beach, east of the jetty, its bar along the back
  const L = pkAt(N + 0.12, 34);
  PK.lodge = { x: L.x, z: L.z, w: 16, d: 11, bar: { x0: L.x - 5, x1: L.x + 5, z0: L.z - 4.6, z1: L.z - 3.6 } };
  // loungers in pairs under umbrellas along the north and north-west beach
  for (let a = N - 0.75; a < N + 0.6; a += 0.075) { if (Math.abs(a - N) < 0.05) continue; const p = pkAt(a, 14), q = pkAt(a, 15); PK.loungers.push({ x: p.x, z: p.z, h: Math.atan2(q.x - p.x, q.z - p.z) + Math.PI, th: a }); }
  // hammocks between palms back from the east beach
  for (const a of [-0.45, 0.35, 0.6]) { const p = pkAt(a, 30); PK.hammocks.push({ x: p.x, z: p.z, h: a + Math.PI / 2 }); }
  // the palms: thick along the beach's top, scattered over the hill (not on the lodge, the paths, the hammocks)
  const R = mulberry32(8812);
  for (let i = 0; i < 520; i++) {
    const a = R() * TAU, d = R() < 0.6 ? 22 + R() * 22 : 40 + R() * 120, p = pkAt(a, d);
    if (Math.hypot(p.x - PK.x, p.z - PK.z) < 6) continue;
    if (Math.abs(p.x - PK.lodge.x) < 14 && Math.abs(p.z - PK.lodge.z) < 11) continue;
    if (Math.abs(p.x - PK.jetty.x) < 5 && p.z < PK.lodge.z + 12) continue;
    if (PK.hammocks.some(h => Math.hypot(p.x - h.x, p.z - h.z) < 4)) continue;
    if (p.x > PK.pad.x0 - 10 && Math.abs(p.z - (PK.pad.z0 + PK.pad.z1) / 2) < (PK.pad.z1 - PK.pad.z0) / 2 + 10) continue;
    if (PK.trees.some(t => Math.hypot(p.x - t.x, p.z - t.z) < 5)) continue;
    PK.trees.push({ x: p.x, z: p.z, kind: 1 });
  }
  // (the hammocks hang between two of them)
  for (const h of PK.hammocks) for (const s of [-1, 1]) PK.trees.push({ x: h.x + Math.sin(h.h) * 2.4 * s, z: h.z + Math.cos(h.h) * 2.4 * s, kind: 1 });
}
