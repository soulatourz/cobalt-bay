// ============================================================
// Road decks: road surfaces up in the air, for vehicles to drive on and people to walk on (V65, the groundwork for
// the Bay Loop freeway, docs/v65-plan.md §4). Pure data here: the pieces of deck (flat spans and sloping ramps), the
// piers under them, what's walkable (City.slabs, for people: see floorAt) and what's solid. The deck and its parapets
// are boxes with a bottom (y0), so whatever is lower passes under them; the piers, and the fill under the low end of
// a ramp, stand on the ground. deckAt is the drivable surface under a point, looked up by cell, and groundAt
// (03_collision.js) the ground a vehicle stands on: the street, or a deck within a step of its wheels.
// For now one test viaduct stands on the airfield at Fort Arroyo (HWY_TEST); the freeway proper will be laid out with
// the same builder from its own list of points. Drawn in 04v_highway.js.
// ============================================================
// the test viaduct on the airfield: false leaves it out (its layout, its collision and its art)
// (only when a test asks for it, before the page starts: INITJS='window.__cbHwyTest=1' for test/highway.mjs)
const HWY_TEST = typeof window !== 'undefined' && !!window.__cbHwyTest;
const DECK = {
  top: 9.0, thick: 1.0,        // the freeway's deck: the road 9 m up, the underside a metre under it (8 m: room for the signal arms)
  w: 18,                       // the whole width: two lanes each way, the shoulders and the parapets
  rail: 1.1, railW: 0.5,       // the parapets: how high they stand over the road, how wide they are at the foot
  // a deck counts as the ground for whatever is at most this far under its surface: wheels climbing a ramp, a car
  // landing on it. More than that and it's overhead: a car on the street under a viaduct never "feels" it
  step: 0.6,
  clear: 5.0,                  // a ramp is solid fill between retaining walls wherever there'd be less room than this under it
  pierEvery: 27,               // pier pairs about this far apart under the open stretches
  pierOff: 6.0, pierR: 0.6,    // each column this far either side of the centre line (in the parking lanes over a street)
  capH: 1.0, capW: 1.2,        // the cap beam across the pair, under the deck
  seg: 4,                      // a ramp's collision is cut into pieces this long (boxes are flat: their tops step up the slope)
  // the deck's own boxes stop this far under the road: something driving on a ramp is lower at its tail than the box
  // just ahead of it is at its start (a 12 m bus on 6% by about 0.35 m), and must never catch on it
  gap: 0.35,
  level: 4,                    // two things further apart in height than this are on different levels: the deck and the street under it
  cell: 32,                    // deckAt looks pieces up in cells this size
  joint: 0.05,                 // pieces overlap this much at their joints, so a wheel never finds a crack between them
};

const Decks = {
  pieces: [], piers: [], runs: [], cells: new Map(),
  // the box round all of them: deckAt is asked about every vehicle many times a frame, nearly always far from any deck
  bx0: Infinity, bx1: -Infinity, bz0: Infinity, bz1: -Infinity,
  key(i, j) { return (i + 2048) * 4096 + (j + 2048); },
  // the road's height at u metres along a piece
  yAt(p, u) { return p.ya + (p.yb - p.ya) * (u <= 0 ? 0 : u >= p.len ? 1 : u / p.len); },
  // a rectangle in a piece's own frame (u along it, v across it) as an x/z box
  rect(p, u0, u1, v0, v1) {
    const xa = p.ax + p.fx * u0 + p.rx * v0, xb = p.ax + p.fx * u1 + p.rx * v1, za = p.az + p.fz * u0 + p.rz * v0, zb = p.az + p.fz * u1 + p.rz * v1;
    return { x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: Math.min(za, zb), z1: Math.max(za, zb) };
  },
  index(p) {
    const C = DECK.cell;
    for (let i = Math.floor(p.x0 / C); i <= Math.floor(p.x1 / C); i++)
      for (let j = Math.floor(p.z0 / C); j <= Math.floor(p.z1 / C); j++) {
        const k = this.key(i, j);
        let L = this.cells.get(k);
        if (!L) this.cells.set(k, L = []);
        L.push(p);
      }
    this.bx0 = Math.min(this.bx0, p.x0); this.bx1 = Math.max(this.bx1, p.x1); this.bz0 = Math.min(this.bz0, p.z0); this.bz1 = Math.max(this.bz1, p.z1);
  },
};

// The drivable deck surface under (x, z) for something at height y: the highest deck road no more than DECK.step
// above y (so a deck overhead doesn't count, and one just under the wheels does). -Infinity: none.
function deckAt(x, z, y) {
  const D = Decks;
  if (x < D.bx0 || x > D.bx1 || z < D.bz0 || z > D.bz1) return -Infinity;
  const L = D.cells.get(D.key(Math.floor(x / DECK.cell), Math.floor(z / DECK.cell)));
  if (!L) return -Infinity;
  const lim = y + DECK.step, J = DECK.joint;
  let best = -Infinity;
  for (let i = 0; i < L.length; i++) {
    const p = L[i];
    if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
    // (in the piece's own frame: works for a piece at any angle, ready for the freeway's curves)
    const ex = x - p.ax, ez = z - p.az, u = ex * p.fx + ez * p.fz;
    if (u < -J || u > p.len + J || Math.abs(ex * p.rx + ez * p.rz) > p.hw) continue;
    const top = D.yAt(p, u);
    if (top <= lim && top > best) best = top;
  }
  return best;
}
// whether something at height y here (someone's eyes, a car's roof) is up on a deck: a deck road within 2.5 m under it
function onDeckAt(x, z, y) { const d = deckAt(x, z, y - DECK.step); return d > -Infinity && y - d < 2.5; }
// can someone getting out of car v stand at (x, z)? Up on a deck, only on the deck (not over the parapet, out in the
// air) and only if it's clear at the deck's level
function exitFree(v, x, z, r) {
  if (!v.onDeck) return pointFree(x, z, r);
  return deckAt(x, z, v.y) > v.y - DECK.step && pointFree(x, z, r, v.y);
}

const Highway = {
  test: null,
  // Lay out a straight run of deck through a list of points [x, z, y], where y is the road's height there (left out:
  // the ground at that point). Each pair of points is one piece: flat where the two heights match, a ramp where they
  // don't. o.w is the width (DECK.w). For now a run is straight and runs along x or z, as the city's streets do: a
  // curve will be a chain of short pieces at angles, which deckAt already reads, but whose slabs and parapets need
  // the floors and boxes to turn first.
  run(pts, o = {}) {
    const hw = (o.w || DECK.w) / 2;
    const P = pts.map(([x, z, y]) => [x, z, y === undefined ? groundHeight(x, z) : y]);
    const run = { name: o.name || 'run' + Decks.runs.length, pieces: [], hw, len: 0 };
    let f0 = null;
    for (let i = 1; i < P.length; i++) {
      const [ax, az, ya] = P[i - 1], [bx, bz, yb] = P[i];
      if (ax !== bx && az !== bz) throw new Error('Highway.run: pieces run along x or z for now');
      const fx = Math.sign(bx - ax), fz = Math.sign(bz - az);
      if (f0 && (fx !== f0[0] || fz !== f0[1])) throw new Error('Highway.run: a run is straight for now (corners come with the freeway)');
      f0 = [fx, fz];
      const p = this.piece(ax, az, bx, bz, ya, yb, hw, run);
      run.pieces.push(p);
    }
    // an end left up in the air gets a parapet across it
    const first = run.pieces[0], last = run.pieces[run.pieces.length - 1];
    for (const [p, u, s] of [[first, 0, first.ya], [last, last.len, last.yb]]) {
      if (s - groundHeight(p.ax + p.fx * u, p.az + p.fz * u) < 1) continue;
      const out = u === 0 ? -1 : 1, b = Decks.rect(p, u, u + out * DECK.railW, -hw, hw);
      City.boxes.push(Object.assign(b, { h: s + DECK.rail, y0: s - DECK.thick, kind: 'deckRail', deck: p.id }));
      (p.ends = p.ends || []).push(u);
    }
    Decks.runs.push(run);
    return run;
  },
  // one straight piece from a to b (its centre line), the road from ya at a to yb at b, hw either side
  piece(ax, az, bx, bz, ya, yb, hw, run) {
    const len = Math.hypot(bx - ax, bz - az), fx = (bx - ax) / len, fz = (bz - az) / len;
    const p = { id: Decks.pieces.length, ax, az, bx, bz, ya, yb, hw, len, fx, fz, rx: -fz, rz: fx, run: run.name, ru: run.len, segs: [] };
    run.len += len;
    // its footprint (with the joint's overlap, which deckAt reads too)
    Object.assign(p, Decks.rect(p, -DECK.joint, len + DECK.joint, -hw, hw));
    Decks.pieces.push(p);
    Decks.index(p);
    this.solid(p);
    this.walkable(p);
    this.piers(p);
    return p;
  },
  // what's solid: cut along the piece (a ramp into short pieces), the deck or the fill under it and the parapets
  solid(p) {
    const D = DECK, flat = p.ya === p.yb, n = flat ? Math.max(1, Math.ceil(p.len / 30)) : Math.ceil(p.len / D.seg);
    for (let k = 0; k < n; k++) {
      const u0 = p.len * k / n, u1 = p.len * (k + 1) / n;
      const s0 = Decks.yAt(p, u0), s1 = Decks.yAt(p, u1), lo = Math.min(s0, s1), hi = Math.max(s0, s1);
      // the ground under it (the highest of the stretch's ends and middle)
      let g = -Infinity;
      for (const u of [u0, (u0 + u1) / 2, u1]) g = Math.max(g, groundHeight(p.ax + p.fx * u, p.az + p.fz * u));
      const under = lo - D.thick, fill = under - g < D.clear;
      p.segs.push({ u0, u1, lo, hi, g, under, fill });
      const box = (v0, v1, h, kind) => {
        if (h < g + 0.3) return;
        const b = Object.assign(Decks.rect(p, u0, u1, v0, v1), { h, kind, deck: p.id });
        if (!fill) b.y0 = under;
        City.boxes.push(b);
      };
      // the deck itself (on the fill: everything under the road), its top kept a little under the road
      box(-p.hw, p.hw, lo - D.gap, fill ? 'deckFill' : 'deck');
      // the parapets either side (on the fill, the retaining walls under them as well)
      box(-p.hw, -p.hw + D.railW, hi + D.rail, 'deckRail');
      box(p.hw - D.railW, p.hw, hi + D.rail, 'deckRail');
    }
  },
  // where people walk: the whole width, flat or sloping (floorAt reads a slope along x or z, rising from ya at the
  // low-coordinate end to yb at the other)
  walkable(p) {
    const s = Decks.rect(p, 0, p.len, -p.hw, p.hw);
    s.deck = p.id;
    if (p.ya === p.yb) s.y = p.ya;
    else {
      s.axis = Math.abs(p.fx) > 0.5 ? 'x' : 'z';
      const fwd = s.axis === 'x' ? p.fx > 0 : p.fz > 0;
      s.ya = fwd ? p.ya : p.yb; s.yb = fwd ? p.yb : p.ya;
    }
    City.slabs.push(s);
  },
  // the piers: pairs about DECK.pierEvery apart under each open stretch (none under the fill), half a spacing in from
  // the stretch's ends, so a joint between two pieces never gets two pairs side by side
  piers(p) {
    const S = p.segs;
    for (let i = 0; i < S.length;) {
      if (S[i].fill) { i++; continue; }
      let j = i;
      while (j + 1 < S.length && !S[j + 1].fill) j++;
      const o0 = S[i].u0, o1 = S[j].u1, m = Math.max(1, Math.round((o1 - o0) / DECK.pierEvery));
      for (let k = 0; k < m; k++) this.pier(p, o0 + (o1 - o0) * (k + 0.5) / m);
      i = j + 1;
    }
  },
  pier(p, u) {
    const D = DECK, x = p.ax + p.fx * u, z = p.az + p.fz * u, top = Decks.yAt(p, u) - D.thick;
    Decks.piers.push({ x, z, u, top, piece: p.id, fx: p.fx, fz: p.fz, rx: p.rx, rz: p.rz });
    for (const sd of [-1, 1]) City.circles.push({ x: x + p.rx * D.pierOff * sd, z: z + p.rz * D.pierOff * sd, r: D.pierR, h: top, kind: 'solid', ref: null });
    const cap = Decks.rect(p, u - D.capW / 2, u + D.capW / 2, -D.pierOff - 1, D.pierOff + 1);
    City.boxes.push(Object.assign(cap, { h: top, y0: top - D.capH, kind: 'deck', deck: p.id }));
  },
  // at boot, before the static collision is indexed (14_main.js)
  layout() {
    if (!HWY_TEST) return;
    // The test viaduct: on the grass between the runway and the post's west fence, out of the way of the training
    // flights, the apron and the runway's north end (where the V63 handling test drives). From the north, a ramp up
    // at 5.9% to the road 9 m up, a 120 m span on three pairs of piers and more, and a ramp back down to the south.
    const x = -401, T = DECK.top;
    this.test = this.run([[x, 460], [x, 610, T], [x, 730, T], [x, 880]], { name: 'test' });
  },
};
// (for the tests: test/highway.mjs; kept off the shared window.__cb line so the merges stay simple)
if (typeof window !== 'undefined') window.__cbHwy = { DECK, Decks, Highway, HWY_TEST, deckAt, onDeckAt, exitFree, groundAt, obstacleAhead };
