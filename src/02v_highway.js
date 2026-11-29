// ============================================================
// Road decks: road surfaces up in the air, for vehicles to drive on and people to walk on (V65 and V66, the Bay Loop
// freeway, docs/v65-plan.md §4). Pure data here: the pieces of deck (straight spans, sloping ramps and flat curves),
// the piers under them, what's walkable (City.slabs, for people: see floorAt) and what's solid. The deck and its
// parapets are boxes with a bottom (y0), so whatever is lower passes under them; the piers, and the fill under the low
// end of a ramp, stand on the ground. deckAt is the drivable surface under a point, looked up by cell, and groundAt
// (03_collision.js) the ground a vehicle stands on: the street, or a deck within a step of its wheels.
// The Bay Loop is laid out with these pieces in 02w_bayloop.js; a test viaduct on the airfield at Fort Arroyo
// (HWY_TEST) is built only when a test asks for it. Drawn in 04v_highway.js.
// ============================================================
// the test viaduct on the airfield: false leaves it out (its layout, its collision and its art)
// (only when a test asks for it, before the page starts: INITJS='window.__cbHwyTest=1' for test/highway.mjs)
// (an exact value: test/layoutcheck.mjs runs the layout under Node with a stand-in window where anything is truthy)
const HWY_TEST = typeof window !== 'undefined' && [1, '1', true].includes(window.__cbHwyTest);
const DECK = {
  top: 9.0, thick: 1.0,        // the freeway's deck: the road 9 m up, the underside a metre under it (8 m: room for the signal arms)
  w: 18,                       // the whole width: two lanes each way, the shoulders and the parapets
  rail: 1.1, railW: 0.5,       // the parapets: how high they stand over the road, how wide they are at the foot
  median: 0.3, medianH: 0.85,  // the barrier down the middle of the freeway: half its width, its height over the road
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
  pieces: [], piers: [], runs: [], cells: new Map(), pierCircles: new Set(),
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
  // the box round a stretch of a curved piece, between two angles and two radii
  arcRect(p, t0, t1, r0, r1) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const add = (t, r) => { const x = p.cx + Math.cos(t) * r, z = p.cz + Math.sin(t) * r; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; };
    for (const r of [r0, r1]) { add(t0, r); add(t1, r); for (let q = Math.ceil(t0 / (Math.PI / 2)) * Math.PI / 2; q < t1; q += Math.PI / 2) add(q, r); }
    return { x0, x1, z0, z1 };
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
    let top;
    if (p.arc) {
      // a flat curve: between its two radii, and its two angles (a little past them, for the joints either end)
      const dx = x - p.cx, dz = z - p.cz, rr = dx * dx + dz * dz;
      if (rr < p.r0 * p.r0 || rr > p.r1 * p.r1) continue;
      let t = Math.atan2(dz, dx);
      if (t < p.th0 - 0.5) t += TAU;
      if (t < p.th0 - p.jth || t > p.th1 + p.jth) continue;
      top = p.ya;
    } else {
      // (in the piece's own frame: works for a piece at any angle)
      const ex = x - p.ax, ez = z - p.az, u = ex * p.fx + ez * p.fz;
      if (u < -J || u > p.len + J || Math.abs(ex * p.rx + ez * p.rz) > p.hw) continue;
      top = D.yAt(p, u);
    }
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
// the parts of [u0, u1] that no gap [g0, g1] covers
function spansOutside(u0, u1, gaps) {
  if (!gaps || !gaps.length) return [[u0, u1]];
  let L = [[u0, u1]];
  for (const [g0, g1] of gaps) {
    const N = [];
    for (const [a, b] of L) { if (g1 <= a || g0 >= b) { N.push([a, b]); continue; } if (g0 > a) N.push([a, g0]); if (g1 < b) N.push([g1, b]); }
    L = N;
  }
  return L.filter(([a, b]) => b - a > 0.05);
}

const Highway = {
  test: null,
  // Lay out a straight run of deck through a list of points [x, z, y], where y is the road's height there (left out:
  // the ground at that point). Each pair of points is one piece: flat where the two heights match, a ramp where they
  // don't. o.w is the width (DECK.w). A run is straight and runs along x or z, as the city's streets do; curves are
  // arc pieces (arcPiece), laid by the Bay Loop itself.
  run(pts, o = {}) {
    const hw = (o.w || DECK.w) / 2;
    const P = pts.map(([x, z, y]) => [x, z, y === undefined ? groundHeight(x, z) : y]);
    const run = this.newRun(o.name, hw);
    let f0 = null;
    for (let i = 1; i < P.length; i++) {
      const [ax, az, ya] = P[i - 1], [bx, bz, yb] = P[i];
      if (ax !== bx && az !== bz) throw new Error('Highway.run: pieces run along x or z');
      const fx = Math.sign(bx - ax), fz = Math.sign(bz - az);
      if (f0 && (fx !== f0[0] || fz !== f0[1])) throw new Error('Highway.run: a run is straight');
      f0 = [fx, fz];
      this.piece(ax, az, bx, bz, ya, yb, hw, run, o);
    }
    // an end left up in the air gets a parapet across it
    const first = run.pieces[0], last = run.pieces[run.pieces.length - 1];
    for (const [p, u, s] of [[first, 0, first.ya], [last, last.len, last.yb]]) {
      if (s - groundHeight(p.ax + p.fx * u, p.az + p.fz * u) < 1) continue;
      const out = u === 0 ? -1 : 1, b = Decks.rect(p, u, u + out * DECK.railW, -hw, hw);
      City.boxes.push(Object.assign(b, { h: s + DECK.rail, y0: s - DECK.thick, kind: 'deckRail', deck: p.id }));
      (p.ends = p.ends || []).push(u);
    }
    return run;
  },
  newRun(name, hw) { const run = { name: name || 'run' + Decks.runs.length, pieces: [], hw, len: 0 }; Decks.runs.push(run); return run; },
  // One straight piece from a to b (its centre line), the road from ya at a to yb at b, hw either side. Options:
  //   thick, clear: the deck's depth and the room under it below which it's solid fill (DECK.thick, DECK.clear)
  //   pier: 'pair' (the default: pairs at DECK.pierOff either side), 'single' (one column under the middle) or 'none'
  //   pierOk(x, z): where a pier may stand (a ramp's never in a street)
  //   gaps: { l, r }: stretches [u0, u1] with no parapet, on the left (-v) and right (+v) side: where a ramp leaves
  //   median: a barrier down the middle; slab: false leaves it unwalkable; kind: what it is, for the art ('loop', 'ramp')
  piece(ax, az, bx, bz, ya, yb, hw, run, o = {}) {
    const len = Math.hypot(bx - ax, bz - az), fx = (bx - ax) / len, fz = (bz - az) / len;
    const p = { id: Decks.pieces.length, ax, az, bx, bz, ya, yb, hw, len, fx, fz, rx: -fz, rz: fx, run: run.name, ru: run.len, segs: [] };
    p.o = o; p.thick = o.thick ?? DECK.thick; p.clear = o.clear ?? DECK.clear; p.kind = o.kind || 'deck';
    run.len += len; run.pieces.push(p);
    // its footprint (with the joint's overlap, which deckAt reads too)
    Object.assign(p, Decks.rect(p, -DECK.joint, len + DECK.joint, -hw, hw));
    Decks.pieces.push(p);
    Decks.index(p);
    this.solid(p);
    if (o.slab !== false) this.walkable(p);
    if ((o.pier || 'pair') !== 'none') this.piers(p);
    return p;
  },
  // what's solid: cut along the piece (a ramp into short pieces), the deck or the fill under it and the parapets
  solid(p) {
    const D = DECK, o = p.o, flat = p.ya === p.yb, n = flat ? Math.max(1, Math.ceil(p.len / 30)) : Math.ceil(p.len / D.seg);
    for (let k = 0; k < n; k++) {
      const u0 = p.len * k / n, u1 = p.len * (k + 1) / n;
      const s0 = Decks.yAt(p, u0), s1 = Decks.yAt(p, u1), lo = Math.min(s0, s1), hi = Math.max(s0, s1);
      // the ground under it (the highest of the stretch's ends and middle)
      let g = -Infinity;
      for (const u of [u0, (u0 + u1) / 2, u1]) g = Math.max(g, groundHeight(p.ax + p.fx * u, p.az + p.fz * u));
      const under = lo - p.thick, fill = under - g < p.clear;
      p.segs.push({ u0, u1, lo, hi, g, under, fill });
      const box = (ua, ub, v0, v1, h, kind, y0) => {
        if (h < g + 0.3) return;
        const b = Object.assign(Decks.rect(p, ua, ub, v0, v1), { h, kind, deck: p.id });
        if (y0 !== undefined) b.y0 = y0; else if (!fill) b.y0 = under;
        City.boxes.push(b);
      };
      // the deck itself (on the fill: everything under the road), its top kept a little under the road
      box(u0, u1, -p.hw, p.hw, lo - D.gap, fill ? 'deckFill' : 'deck');
      // the parapets either side (on the fill, the retaining walls under them as well), but where a ramp leaves
      for (const sd of [-1, 1]) {
        const v0 = sd < 0 ? -p.hw : p.hw - D.railW, v1 = sd < 0 ? -p.hw + D.railW : p.hw;
        for (const [a, b] of spansOutside(u0, u1, o.gaps && o.gaps[sd < 0 ? 'l' : 'r'])) box(a, b, v0, v1, hi + D.rail, 'deckRail');
      }
      if (o.median) box(u0, u1, -D.median, D.median, hi + D.medianH, 'deckRail', lo - D.gap);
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
  // the piers: about DECK.pierEvery apart under each open stretch (none under the fill), half a spacing in from the
  // stretch's ends, so a joint between two pieces never gets two side by side
  piers(p) {
    const S = p.segs, every = p.o.pierEvery || DECK.pierEvery;
    for (let i = 0; i < S.length;) {
      if (S[i].fill) { i++; continue; }
      let j = i;
      while (j + 1 < S.length && !S[j + 1].fill) j++;
      const o0 = S[i].u0, o1 = S[j].u1, m = Math.max(1, Math.round((o1 - o0) / every));
      for (let k = 0; k < m; k++) this.pier(p, o0 + (o1 - o0) * (k + 0.5) / m);
      i = j + 1;
    }
  },
  pier(p, u) {
    const D = DECK, x = p.ax + p.fx * u, z = p.az + p.fz * u, top = Decks.yAt(p, u) - p.thick;
    if (p.o.pierOk && !p.o.pierOk(x, z)) return;
    if (p.o.pier === 'single') {
      // one column under the middle, a short cap the width of the deck
      const cap = Decks.rect(p, u - D.capW / 2, u + D.capW / 2, -p.hw + 0.3, p.hw - 0.3);
      Decks.piers.push({ x, z, top, ax: p.rx, az: p.rz, half: 0, r: 0.5, capH: 0.7, caps: [cap], piece: p.id });
      const c = { x, z, r: 0.5, h: top, kind: 'solid', ref: null }; City.circles.push(c); Decks.pierCircles.add(c);
      City.boxes.push(Object.assign({}, cap, { h: top, y0: top - 0.7, kind: 'deck', deck: p.id }));
      return;
    }
    this.pierPair(x, z, p.rx, p.rz, top, D.pierOff, p.id);
  },
  // a pair of columns either side of (x, z) along (ax, az), and the cap beam across them under the deck at top
  pierPair(x, z, ax, az, top, half, pieceId) {
    const D = DECK, caps = [];
    if (Math.abs(ax) < 1e-6 || Math.abs(az) < 1e-6) {
      const hx = Math.abs(ax) * (half + 1) + Math.abs(az) * D.capW / 2, hz = Math.abs(az) * (half + 1) + Math.abs(ax) * D.capW / 2;
      caps.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz });
    } else for (let k = -1; k <= 1; k++) {
      // (across a curve: the cap in three short boxes, so none sticks far out of it)
      const cx = x + ax * k * (half + 1) * 2 / 3, cz = z + az * k * (half + 1) * 2 / 3, e = (half + 1) / 3 + D.capW / 2;
      caps.push({ x0: cx - Math.abs(ax) * e - 0.4, x1: cx + Math.abs(ax) * e + 0.4, z0: cz - Math.abs(az) * e - 0.4, z1: cz + Math.abs(az) * e + 0.4 });
    }
    Decks.piers.push({ x, z, top, ax, az, half, r: D.pierR, capH: D.capH, caps, piece: pieceId });
    for (const sd of [-1, 1]) { const c = { x: x + ax * half * sd, z: z + az * half * sd, r: D.pierR, h: top, kind: 'solid', ref: null }; City.circles.push(c); Decks.pierCircles.add(c); }
    for (const c of caps) City.boxes.push(Object.assign({}, c, { h: top, y0: top - D.capH, kind: 'deck', deck: pieceId }));
  },
  // A flat curve: round (cx, cz) at radius r (its centre line) from angle t0 to t1 (t1 > t0; a point is at
  // (cx + cos t * r, cz + sin t * r)), the road at y, hw either side. Its parapets, its median and its deck in short
  // boxes along the curve (boxes are square to the map: short ones stick out of the curve by very little); walkable in
  // short flat slabs. Piers: laid by whoever lays the curve (pierPair).
  arcPiece(cx, cz, r, t0, t1, y, hw, run, o = {}) {
    const p = { id: Decks.pieces.length, arc: true, cx, cz, r, th0: t0, th1: t1, r0: r - hw, r1: r + hw, ya: y, yb: y, hw, len: r * (t1 - t0), run: run.name, ru: run.len, segs: [], jth: 0.3 / r };
    p.o = o; p.thick = o.thick ?? DECK.thick; p.kind = o.kind || 'deck';
    run.len += p.len; run.pieces.push(p);
    Object.assign(p, Decks.arcRect(p, t0 - p.jth, t1 + p.jth, p.r0, p.r1));
    Decks.pieces.push(p);
    Decks.index(p);
    const D = DECK, add = (t0a, t1a, r0, r1, h, y0, kind) => City.boxes.push(Object.assign(Decks.arcRect(p, t0a, t1a, r0, r1), { h, y0, kind, deck: p.id }));
    const along = (rad, step, f) => { const n = Math.max(1, Math.ceil(rad * (t1 - t0) / step)); for (let k = 0; k < n; k++) f(t0 + (t1 - t0) * k / n, t0 + (t1 - t0) * (k + 1) / n); };
    along(r, 2, (a, b) => add(a, b, p.r0 + D.railW, p.r1 - D.railW, y - D.gap, y - p.thick, 'deck'));
    along(p.r0, 1, (a, b) => add(a, b, p.r0, p.r0 + D.railW, y + D.rail, y - p.thick, 'deckRail'));
    along(p.r1, 1, (a, b) => add(a, b, p.r1 - D.railW, p.r1, y + D.rail, y - p.thick, 'deckRail'));
    if (o.median) along(r, 1, (a, b) => add(a, b, r - D.median, r + D.median, y + D.medianH, y - D.gap, 'deckRail'));
    if (o.slab !== false) along(r, 4, (a, b) => City.slabs.push(Object.assign(Decks.arcRect(p, a, b, p.r0, p.r1), { y, deck: p.id })));
    return p;
  },
  // at boot, before the static collision is indexed (14_main.js)
  layout() {
    if (HWY_TEST) {
      // The test viaduct: on the grass between the runway and the post's west fence, out of the way of the training
      // flights, the apron and the runway's north end (where the V63 handling test drives). From the north, a ramp up
      // at 5.9% to the road 9 m up, a 120 m span on three pairs of piers and more, and a ramp back down to the south.
      const x = -401, T = DECK.top;
      this.test = this.run([[x, 460], [x, 610, T], [x, 730, T], [x, 880]], { name: 'test' });
    }
    // the freeway (02w_bayloop.js)
    if (typeof BayLoop !== 'undefined' && BAYLOOP.on) BayLoop.layout();
    // (V161: the causeway out to Palm Key: 02vc_causeway.js)
    if (typeof Causeway !== 'undefined') Causeway.layout();
  },
};
// (for the tests: test/highway.mjs and test/freeway.mjs; kept off the shared window.__cb line so the merges stay simple)
if (typeof window !== 'undefined') window.__cbHwy = { DECK, Decks, Highway, HWY_TEST, deckAt, onDeckAt, exitFree, groundAt, obstacleAhead };
