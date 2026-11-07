// ============================================================
// The Bay Loop (V66): an elevated freeway round the new half of the city, 9 m up over the four streets that frame it:
// Tamarind Ave along the bay (i = 18), the south coast road (j = 24), the east quay road (i = 36) and Crestline Dr
// under the hills (j = 0). Two lanes each way either side of a concrete barrier, parapets, the deck on pairs of piers
// standing in the parking lanes; the corners are curves of 40 m radius over the corner blocks. One interchange on each
// side, each with four slip ramps (4.5 m wide) from the deck down to its cross street at the block's edge, over the
// next street at 4.5 to 5.5 m. Clockwise traffic (eastbound on the north side, southbound on the east) keeps to the
// inland half, counter-clockwise traffic to the coast's half; each side's ramps are on its right.
// Pure data, laid out at boot (Highway.layout, before the collision is indexed): the deck pieces (02v_highway.js), what
// has to make room (street lights cut down under the deck, no curb parking there, trees and the rest out of the ramps'
// way), the lanes' polylines with their speeds and the ramps' paths, for the traffic and the routes (08b_freeway.js).
// Drawn in 04v_highway.js.
// ============================================================
const BAYLOOP = {
  on: true,
  x0: 18 * P, x1: 36 * P, z0: 0, z1: 24 * P,   // the four streets under it
  r: 40,                                         // the corners' radius, on the centre line
  // the bay side's deck stands 2 m east of its street's middle: its west edge on the street's west curb, clear of the
  // V28 sidewalk trees there (two of them tall fan palms; they're pinned, so they stay) and of the dealership
  shiftW: 2,
  lanes: [6.05, 2.55],                           // the lanes' middles from the barrier's: 0 the right lane, 1 the left
  // one interchange on each side: [side, the cross street]. (The plan's j = 4 and 9 on the bay side have the east side's
  // V28 buildings in the ramps' way, and those stay exactly as they were: the bay's quay apron at j = 20 is clear.)
  // (a ramp's own taper where something stands at the end of the usual one: on the bay side, the clockwise on-ramp's
  // would reach a tower at z 1373..1413)
  exits: [['N', 25], ['E', 13], ['S', 24], ['W', 20, { cwOn: 20 }]],
  // the slip ramps: their middle this far out from the freeway's, half as wide; up from the block's edge at 7.5% for
  // 80 m (over the next street at 4.5 to 5.5 m), then 4% to the deck, then level beside it (the taper) to where it
  // joins. Out at 10 m, clear of the sidewalk's walking line (2.2 m in from the curb).
  ramp: { n: 12.25, hw: 2.25, foot: HR + SW, g1: 0.075, l1: 80, g2: 0.04, taper: 40, thick: 0.8, clear: 2.4 },
  // speeds along the lanes (m/s): the freeway, the taper, the ramp, its foot, the turns at the foot (near and far side)
  v: { main: 29, taper: 21, ramp: 16, low: 9, near: 5.5, far: 7.5, street: 10 },
  latA: 4.2,                     // m/s²: how hard the traffic takes the curves (its speed there: the square root of this times the radius)
};

const BayLoop = {
  L: 0, segs: [], legs: [], arcs: [], ics: [], ramps: [], lanes: null, run: null, conflicts: [], ready: false,
  // ---------- the centre line: four straights and four quarter circles, s metres round from the north side's start ----------
  geom() {
    const B = BAYLOOP, r = B.r, X0 = B.x0 + B.shiftW;
    // (n0: where the street's own middle is, across the deck: the piers stand in the street's parking lanes)
    const legs = [
      { id: 'N', ax: X0 + r, az: B.z0, bx: B.x1 - r, bz: B.z0, fx: 1, fz: 0, n0: 0 },
      { id: 'E', ax: B.x1, az: B.z0 + r, bx: B.x1, bz: B.z1 - r, fx: 0, fz: 1, n0: 0 },
      { id: 'S', ax: B.x1 - r, az: B.z1, bx: X0 + r, bz: B.z1, fx: -1, fz: 0, n0: 0 },
      { id: 'W', ax: X0, az: B.z1 - r, bx: X0, bz: B.z0 + r, fx: 0, fz: -1, n0: -B.shiftW },
    ];
    const arcs = [
      { id: 'NE', cx: B.x1 - r, cz: B.z0 + r, t0: -Math.PI / 2 }, { id: 'SE', cx: B.x1 - r, cz: B.z1 - r, t0: 0 },
      { id: 'SW', cx: X0 + r, cz: B.z1 - r, t0: Math.PI / 2 }, { id: 'NW', cx: X0 + r, cz: B.z0 + r, t0: Math.PI },
    ];
    this.segs = [];
    let s = 0;
    for (let k = 0; k < 4; k++) {
      const g = legs[k]; g.rx = -g.fz; g.rz = g.fx; g.len = Math.hypot(g.bx - g.ax, g.bz - g.az); g.s0 = s; s += g.len; this.segs.push(g);
      const a = arcs[k]; a.arc = true; a.t1 = a.t0 + Math.PI / 2; a.len = r * Math.PI / 2; a.s0 = s; s += a.len; this.segs.push(a);
    }
    this.L = s; this.legs = legs; this.arcs = arcs;
  },
  // the centre line at s: where it is, the way the clockwise traffic goes (fx, fz) and its right (rx, rz: inland)
  at(s, o = {}) {
    s = ((s % this.L) + this.L) % this.L;
    let g = this.segs[this.segs.length - 1];
    for (const q of this.segs) if (s < q.s0 + q.len) { g = q; break; }
    const u = s - g.s0;
    if (!g.arc) { o.x = g.ax + g.fx * u; o.z = g.az + g.fz * u; o.fx = g.fx; o.fz = g.fz; }
    else { const t = g.t0 + u / BAYLOOP.r; o.x = g.cx + Math.cos(t) * BAYLOOP.r; o.z = g.cz + Math.sin(t) * BAYLOOP.r; o.fx = -Math.sin(t); o.fz = Math.cos(t); }
    o.rx = -o.fz; o.rz = o.fx; o.seg = g; o.s = s;
    return o;
  },
  // the nearest point of the centre line: s, how far to the right (n: + inland, - toward the coast) and how far off
  nearest(x, z) {
    let best = null;
    for (const g of this.segs) {
      let s, px, pz;
      if (!g.arc) { const u = clamp((x - g.ax) * g.fx + (z - g.az) * g.fz, 0, g.len); px = g.ax + g.fx * u; pz = g.az + g.fz * u; s = g.s0 + u; }
      else {
        let t = Math.atan2(z - g.cz, x - g.cx);
        if (t < g.t0 - 1) t += TAU;
        t = clamp(t, g.t0, g.t1);
        px = g.cx + Math.cos(t) * BAYLOOP.r; pz = g.cz + Math.sin(t) * BAYLOOP.r; s = g.s0 + (t - g.t0) * BAYLOOP.r;
      }
      const d = Math.hypot(x - px, z - pz);
      if (!best || d < best.d) best = { s, d, px, pz };
    }
    const q = this.at(best.s);
    best.n = (x - best.px) * q.rx + (z - best.pz) * q.rz;
    return best;
  },
  // over the freeway's deck (pad metres more either side), and on it (its road, from the barrier to the parapets)
  under(x, z, pad = 0) {
    if (!this.L || x < BAYLOOP.x0 - 30 || x > BAYLOOP.x1 + 30 || z < BAYLOOP.z0 - 30 || z > BAYLOOP.z1 + 30) return false;
    const q = this.nearest(x, z);
    return Math.abs(q.n) < DECK.w / 2 + pad && q.d < DECK.w / 2 + pad + 0.5;
  },
  onLoop(x, z) { return this.under(x, z, 0); },

  // ---------- at boot ----------
  layout() {
    this.geom();
    const B = BAYLOOP;
    this.run = Highway.newRun('loop', DECK.w / 2);
    // the interchanges and their ramps (where they are first: the main deck leaves its parapets open where they join)
    this.ics = []; this.ramps = [];
    B.exits.forEach(([legId, k, opt], n) => this.interchange(n + 1, this.legs.find(g => g.id === legId), k, opt || {}));
    // the main deck: each straight in pieces from crossing to crossing, then the curve
    for (let k = 0; k < 4; k++) { this.legDeck(this.legs[k]); this.arcDeck(this.arcs[k]); }
    // the ramps
    for (const rp of this.ramps) this.rampDeck(rp);
    // what has to make room, then the lanes the traffic follows
    this.makeRoom();
    this.buildLanes();
    this.ready = true;
  },
  // the crossings along a straight (centre lines of the cross streets that meet it): along-distances from its start
  crossings(g) {
    const out = [], a0 = Math.min(g.fx ? g.ax : g.az, g.fx ? g.bx : g.bz), a1 = Math.max(g.fx ? g.ax : g.az, g.fx ? g.bx : g.bz);
    for (let k = Math.floor(a0 / P) - 1; k <= Math.ceil(a1 / P) + 1; k++) {
      const c = k * P, u = (g.fx ? (c - g.ax) * g.fx : (c - g.az) * g.fz);
      out.push(u);
    }
    return out.sort((a, b) => a - b);
  },
  // the straight's deck: pieces between the crossings, the barrier down the middle, parapets but where a ramp's taper
  // joins; pier pairs in the parking lanes, three to a block (none in a crossing), as the Bay Line's
  legDeck(g) {
    const D = DECK, cr = this.crossings(g), cuts = [0, ...cr.filter(u => u > 0.5 && u < g.len - 0.5), g.len];
    const gaps = { l: [], r: [] };
    for (const rp of this.ramps) if (rp.ic.leg === g) gaps[rp.side > 0 ? 'r' : 'l'].push([rp.tA0 + rp.ic.u, rp.tA1 + rp.ic.u]);
    for (let i = 1; i < cuts.length; i++) {
      const u0 = cuts[i - 1], u1 = cuts[i];
      const sub = s => s.map(([a, b]) => [a - u0, b - u0]).filter(([a, b]) => b > 0 && a < u1 - u0);
      Highway.piece(g.ax + g.fx * u0, g.az + g.fz * u0, g.ax + g.fx * u1, g.az + g.fz * u1, D.top, D.top, D.w / 2, this.run,
        { kind: 'loop', median: true, pier: 'none', gaps: { l: sub(gaps.l), r: sub(gaps.r) } });
    }
    // piers: each block between two cross streets, at its middle and 26 m either side, wherever that's on the straight
    for (let i = 1; i < cr.length; i++) {
      const m = (cr[i - 1] + cr[i]) / 2;
      for (const d of [-26, 0, 26]) {
        const u = m + d;
        if (u < -0.5 || u > g.len + 0.5) continue;
        const q = this.legPt(g, u, g.n0);
        Highway.pierPair(q.x, q.z, g.rx, g.rz, D.top - D.thick, D.pierOff, -1);
      }
    }
  },
  // a corner: one curved piece, a pier pair halfway round (across the curve: one column in the corner block, one on the
  // corner of its sidewalk)
  arcDeck(a) {
    const D = DECK;
    Highway.arcPiece(a.cx, a.cz, BAYLOOP.r, a.t0, a.t1, D.top, D.w / 2, this.run, { kind: 'loop', median: true });
    const t = (a.t0 + a.t1) / 2, cx = Math.cos(t), cz = Math.sin(t);
    Highway.pierPair(a.cx + cx * BAYLOOP.r, a.cz + cz * BAYLOOP.r, cx, cz, D.top - D.thick, D.pierOff, -1);
  },

  // ---------- the interchanges ----------
  // the crossing's frame: J where the cross street's centre line meets the freeway's, a along the clockwise way, n to the
  // right (inland); the grid's crossing under it (Nc) and the next one inland (Nin), where the ramps' traffic comes from
  // and goes to
  interchange(num, g, k, opt) {
    const J = g.fx ? { x: k * P, z: g.az } : { x: g.ax, z: k * P };
    const u = (J.x - g.ax) * g.fx + (J.z - g.az) * g.fz;
    const Nc = [Math.round(J.x / P), Math.round(J.z / P)], Nin = [Nc[0] + g.rx, Nc[1] + g.rz];
    const ic = { num, leg: g, k, J, u, sc: g.s0 + u, fx: g.fx, fz: g.fz, rx: g.rx, rz: g.rz, Nc, Nin, ramps: {} };
    ic.name = districtName(J.x + g.rx * 50 + g.fx * 20, J.z + g.rz * 50 + g.fz * 20);
    this.ics.push(ic);
    // [carriageway, off or on, which side, which way from the crossing it runs]
    for (const [c, kind, side, dir] of [['cw', 'off', 1, -1], ['cw', 'on', 1, 1], ['ccw', 'off', -1, 1], ['ccw', 'on', -1, -1]]) {
      const R = BAYLOOP.ramp, l2 = (DECK.top - (CURB_Y + R.g1 * R.l1)) / R.g2, slope = R.l1 + l2;
      const rp = { id: this.ramps.length, ic, c, kind, side, dir, slope, foot: R.foot, taper: opt[c + (kind === 'off' ? 'Off' : 'On')] || R.taper };
      // along-distances (from J) of its foot, the top of the slope (the gore) and where it joins the freeway's lane
      rp.aFoot = dir * R.foot; rp.aGore = dir * (R.foot + slope); rp.aEnd = dir * (R.foot + slope + rp.taper);
      rp.tA0 = Math.min(rp.aGore, rp.aEnd); rp.tA1 = Math.max(rp.aGore, rp.aEnd);
      rp.sMain = ((ic.sc + rp.aEnd) % this.L + this.L) % this.L;
      ic.ramps[c + (kind === 'off' ? 'Off' : 'On')] = rp;
      this.ramps.push(rp);
    }
  },
  // a point of an interchange's frame in the world
  icPt(ic, a, n) { return { x: ic.J.x + ic.fx * a + ic.rx * n, z: ic.J.z + ic.fz * a + ic.rz * n }; },
  // the ramp's road at d metres up it from the foot
  rampY(rp, d) {
    const R = BAYLOOP.ramp;
    if (d <= 0) return CURB_Y;
    if (d <= R.l1) return CURB_Y + R.g1 * d;
    return Math.min(DECK.top, CURB_Y + R.g1 * R.l1 + R.g2 * (d - R.l1));
  },
  // the ramp's deck: up from the foot (A, B), then level beside the freeway (the taper, a little wider: from the main
  // deck's edge, its parapet on that side left out, as the main deck's is); a nose of concrete where the two part
  rampDeck(rp) {
    const ic = rp.ic, R = BAYLOOP.ramp, D = DECK, n = rp.side * R.n;
    const run = Highway.newRun('ramp' + rp.id, R.hw);
    const ok = (x, z) => !onRoad(x, z) && !onRoad(x + 2.5, z) && !onRoad(x - 2.5, z) && !onRoad(x, z + 2.5) && !onRoad(x, z - 2.5);
    const o = { kind: 'ramp', thick: R.thick, clear: R.clear, pier: 'single', pierEvery: 24, pierOk: ok, ramp: rp.id };
    const piece = (a0, a1, nn, hw, y0, y1, extra = {}) => {
      const p0 = this.icPt(ic, a0, nn), p1 = this.icPt(ic, a1, nn);
      return Highway.piece(p0.x, p0.z, p1.x, p1.z, y0, y1, hw, run, Object.assign({}, o, extra));
    };
    const aL = rp.dir * (R.foot + R.l1), yL = this.rampY(rp, R.l1);
    rp.pieces = [
      // (no parapets the first 4 m from the foot, where the deck is still within a step of the ground: a car turning in
      // off the cross street, or out onto it, clipped their ends)
      piece(rp.aFoot, aL, n, R.hw, CURB_Y, yL, { gaps: { l: [[-1, 4]], r: [[-1, 4]] } }),
      piece(aL, rp.aGore, n, R.hw, yL, D.top),
    ];
    // (the taper's inner side, toward the freeway, is the piece's right where its way and the ramp's side agree)
    const inner = rp.dir * -rp.side > 0 ? 'r' : 'l', tn = rp.side * (D.w / 2 + R.n + R.hw) / 2, thw = (R.n + R.hw - D.w / 2) / 2;
    rp.pieces.push(piece(rp.aGore, rp.aEnd, tn, thw, D.top, D.top, { gaps: { [inner]: [[0, 1e9]] } }));
    // the gore's nose: closing the slot between the freeway's parapet and the ramp's where they part
    const g0 = this.icPt(ic, rp.aGore - rp.dir * 2.5, rp.side * (D.w / 2 - D.railW)), g1 = this.icPt(ic, rp.aGore + rp.dir * 0.3, rp.side * (R.n - R.hw + D.railW));
    rp.nose = { x0: Math.min(g0.x, g1.x), x1: Math.max(g0.x, g1.x), z0: Math.min(g0.z, g1.z), z1: Math.max(g0.z, g1.z), y0: D.top - R.thick, y1: D.top + D.rail };
    City.boxes.push({ x0: rp.nose.x0, x1: rp.nose.x1, z0: rp.nose.z0, z1: rp.nose.z1, h: rp.nose.y1, y0: rp.nose.y0, kind: 'deckRail', deck: rp.pieces[1].id });
  },

  // ---------- making room ----------
  // Under the deck: street lights cut down (as under the Bay Line), no parking, nothing tall. Along the ramps and
  // where their traffic turns in and out at the foot, and round every pier: nothing at all (lights, trees, furniture,
  // parking, containers, fences); a warehouse or shed reaching into a ramp's strip is cut back from it. What can't be
  // moved (anything of the old city or V28's east side, which must stay as it was; a shop) is noted in conflicts.
  makeRoom() {
    const B = BAYLOOP, D = DECK, R = B.ramp, regs = [];
    const rectR = (x0, x1, z0, z1, kind, extra) => regs.push(Object.assign({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), kind }, extra || {}));
    // under the straights and the curves
    for (const g of this.legs) { const a = this.legPt(g, -2, -D.w / 2 - 0.5), b = this.legPt(g, g.len + 2, D.w / 2 + 0.5); rectR(a.x, b.x, a.z, b.z, 'under'); }
    for (const a of this.arcs) { const bb = Decks.arcRect({ cx: a.cx, cz: a.cz }, a.t0, a.t1, B.r - D.w / 2 - 0.5, B.r + D.w / 2 + 0.5); regs.push(Object.assign(bb, { kind: 'under', arc: a, r0: B.r - D.w / 2 - 0.5, r1: B.r + D.w / 2 + 0.5 })); }
    for (const rp of this.ramps) {
      const ic = rp.ic, o = rp.side;
      // the ramp's strip from the cross street's curb, and its cut line (where buildings are cut back to)
      const p0 = this.icPt(ic, rp.dir * (R.foot - 4.5), o * (D.w / 2 + 0.5)), p1 = this.icPt(ic, rp.aEnd + rp.dir * 0.5, o * (R.n + R.hw + 0.7));
      rectR(p0.x, p1.x, p0.z, p1.z, 'clear', { rp, cut: o * (R.n + R.hw + 0.7) });
    }
    for (const ic of this.ics) {
      // the far side's turns, across the outer sidewalk and the quay or verge behind it
      const p0 = this.icPt(ic, -16, -6.5), p1 = this.icPt(ic, 16, -17);
      rectR(p0.x, p1.x, p0.z, p1.z, 'clear');
    }
    for (const q of Decks.piers) for (const sd of (q.half ? [-1, 1] : [0])) { const x = q.x + q.ax * q.half * sd, z = q.z + q.az * q.half * sd; rectR(x - 1.6, x + 1.6, z - 1.6, z + 1.6, 'clear'); }
    // (the regions by 64 m cells)
    const C = 64, cells = new Map(), key = (i, j) => i * 65536 + j;
    regs.forEach((r, n) => { for (let i = Math.floor(r.x0 / C); i <= Math.floor(r.x1 / C); i++) for (let j = Math.floor(r.z0 / C); j <= Math.floor(r.z1 / C); j++) { const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(n); } });
    const inArc = (r, x, z) => { if (!r.arc) return true; const dx = x - r.arc.cx, dz = z - r.arc.cz, d = Math.hypot(dx, dz); if (d < r.r0 || d > r.r1) return false; let t = Math.atan2(dz, dx); if (t < r.arc.t0 - 1) t += TAU; return t >= r.arc.t0 - 0.05 && t <= r.arc.t1 + 0.05; };
    // the regions a point (or a box) is in: the strongest wins ('clear' over 'under')
    const at = (x0, x1, z0, z1) => {
      let hit = null;
      for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) {
        const L = cells.get(key(i, j));
        if (L) for (const n of L) { const r = regs[n]; if (x1 > r.x0 && x0 < r.x1 && z1 > r.z0 && z0 < r.z1 && inArc(r, (x0 + x1) / 2, (z0 + z1) / 2) && (!hit || r.kind === 'clear')) { hit = r; if (r.kind === 'clear') return hit; } }
      }
      return hit;
    };
    const pinned = x => x <= V28_NX * P + 1e-6;   // the old city and V28's east side (test/layoutcheck.mjs pins them)
    const note = (what, x, z, why) => this.conflicts.push({ what, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, why });
    const keep = (arr, f) => { let n = 0; for (let i = 0; i < arr.length; i++) if (f(arr[i])) arr[n++] = arr[i]; arr.length = n; };
    const dropRefs = new Set(), dropBoxes = new Set();
    // street lights: cut down under the deck, gone from the ramps' way
    keep(City.lamps, l => { const r = at(l.x, l.x, l.z, l.z); if (!r) return true; if (r.kind === 'under') { l.low = true; return true; } dropRefs.add(l); return false; });
    // trees: out (but the pinned ones, which can only be noted)
    keep(City.trees, t => { const r = at(t.x - 0.4, t.x + 0.4, t.z - 0.4, t.z + 0.4); if (!r) return true; if (pinned(t.x)) { note('tree' + t.kind, t.x, t.z, r.kind); return true; } dropRefs.add(t); return false; });
    // street furniture: out of the ramps' way (under the deck it stays: a bench or a bin fits under 8 m)
    keep(City.small, s => { const r = at(s.x, s.x, s.z, s.z); if (!r || r.kind === 'under') return true; dropRefs.add(s); return false; });
    // parking: none under the deck, nor in the ramps' way
    keep(City.parking, p => !at(p.x, p.x, p.z, p.z));
    // containers: out of the ramps' way, and any stack under the deck tall enough to reach it
    keep(City.containers, c => { const hx = c.rot ? 1.25 : c.len / 2, hz = c.rot ? c.len / 2 : 1.25, r = at(c.x - hx, c.x + hx, c.z - hz, c.z + hz); return !r || (r.kind === 'under' && c.y + 2.6 < D.top - D.thick - 0.4); });
    for (const b of City.boxes) {
      if (b.deck !== undefined) continue;
      const r = at(b.x0, b.x1, b.z0, b.z1);
      if (!r) continue;
      if (b.kind === 'container') { if (r.kind === 'clear' || b.h > D.top - D.thick - 0.4) dropBoxes.add(b); continue; }
      if (r.kind === 'clear' && b.kind === 'prop') dropBoxes.add(b);
      else if (r.kind === 'clear' && b.h > 1 && !['bldg', 'house', 'fence', 'wall', 'over', 'door', 'glass'].includes(b.kind)) note('box:' + b.kind, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, r.kind);
    }
    // fences: cut where they cross a ramp's way (their boxes with them)
    const fences = City.fences.slice(); City.fences.length = 0;
    for (const f of fences) {
      const r = at(Math.min(f.ax, f.bx), Math.max(f.ax, f.bx), Math.min(f.az, f.bz), Math.max(f.az, f.bz));
      if (!r || r.kind !== 'clear') { City.fences.push(f); continue; }
      // (the parts outside the region; a fence's own box goes, and the parts get theirs)
      const len = Math.hypot(f.bx - f.ax, f.bz - f.az), tx = (f.bx - f.ax) / len, tz = (f.bz - f.az) / len, t = 0.07;
      for (const bx of City.boxes) if (bx.kind === 'fence' && Math.abs(bx.x0 - (Math.min(f.ax, f.bx) - t)) < 1e-6 && Math.abs(bx.z0 - (Math.min(f.az, f.bz) - t)) < 1e-6 && Math.abs(bx.x1 - (Math.max(f.ax, f.bx) + t)) < 1e-6) dropBoxes.add(bx);
      const ins = u => { const x = f.ax + tx * u, z = f.az + tz * u; return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1; };
      let u0 = null;
      const N = Math.max(2, Math.ceil(len / 0.25));
      for (let k = 0; k <= N; k++) {
        const u = len * k / N, inside = ins(u);
        if (!inside && u0 === null) u0 = u;
        if ((inside || k === N) && u0 !== null) {
          const u1 = inside ? len * (k - 1) / N : u;
          if (u1 - u0 > 0.3) {
            const nf = { ax: f.ax + tx * u0, az: f.az + tz * u0, bx: f.ax + tx * u1, bz: f.az + tz * u1, h: f.h, kind: f.kind };
            City.fences.push(nf);
            City.boxes.push({ x0: Math.min(nf.ax, nf.bx) - t, x1: Math.max(nf.ax, nf.bx) + t, z0: Math.min(nf.az, nf.bz) - t, z1: Math.max(nf.az, nf.bz) + t, h: CURB_Y + f.h, kind: 'fence' });
          }
          u0 = null;
        }
      }
    }
    // buildings: under the deck nothing taller than its underside; in a ramp's strip, a warehouse or shed is cut back
    // to the strip's edge (one of V66's, not a shop: anything else is noted)
    const shopB = new Set(Shops.list.map(s => s.b).filter(Boolean));
    const cutDetails = [];
    for (const b of City.bldg) {
      const r = at(b.x0, b.x1, b.z0, b.z1);
      if (!r || (r.kind === 'under' && b.h < D.top - D.thick - 0.3)) continue;
      if (r.kind === 'under' || !r.rp || pinned(b.x0) || shopB.has(b) || b.tiers.length > 1) { note('building', (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, r.kind + (shopB.has(b) ? ' shop' : '')); continue; }
      // the cut line: along x (a ramp beside a street running along z) or along z
      const ic = r.rp.ic, cutAt = this.icPt(ic, 0, r.cut), alongZ = ic.fz !== 0;
      const before = [b.x0, b.x1, b.z0, b.z1];
      if (alongZ) { if (ic.rx * r.rp.side > 0) b.x0 = Math.max(b.x0, cutAt.x); else b.x1 = Math.min(b.x1, cutAt.x); }
      else { if (ic.rz * r.rp.side > 0) b.z0 = Math.max(b.z0, cutAt.z); else b.z1 = Math.min(b.z1, cutAt.z); }
      if (b.x1 - b.x0 < 4 || b.z1 - b.z0 < 4) { [b.x0, b.x1, b.z0, b.z1] = before; note('building', (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 'too small to cut'); continue; }
      const T = b.tiers[0]; T.x0 = b.x0; T.x1 = b.x1; T.z0 = b.z0; T.z1 = b.z1;
      if (b.box) { b.box.x0 = b.x0; b.box.x1 = b.x1; b.box.z0 = b.z0; b.box.z1 = b.z1; }
      b.hwyCut = true;
      cutDetails.push([before, b]);
    }
    // (the rooftop clutter off a cut roof goes with the part cut off)
    if (cutDetails.length) keep(City.details, d => !cutDetails.some(([o, b]) => d.x1 > o[0] && d.x0 < o[1] && d.z1 > o[2] && d.z0 < o[3] && (d.x0 < b.x0 || d.x1 > b.x1 || d.z0 < b.z0 || d.z1 > b.z1)));
    // houses and anything else solid and tall in the way: noted
    for (const h of City.houses) { const r = at(h.x0, h.x1, h.z0, h.z1); if (r && (r.kind === 'clear' || h.wallH + (h.roofH || 0) > D.top - D.thick - 0.3)) note('house', (h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2, r.kind); }
    // the colliders of what went
    keep(City.circles, c => {
      if (c.ref && dropRefs.has(c.ref)) return false;
      if (c.ref || c.kind === 'tree' || c.kind === 'lamp') return true;
      const r = at(c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r);
      if (!r || r.kind !== 'clear') { if (r && c.h > D.top - D.thick - 0.3 && c.kind !== 'solid') note('circle:' + c.kind, c.x, c.z, r.kind); return true; }
      // (a pier of the freeway's own stays: they're why the region is there)
      return Decks.pierCircles.has(c);
    });
    keep(City.boxes, b => !dropBoxes.has(b));
  },
  // a point of a straight's frame (u along it from its start, n to the right)
  legPt(g, u, n) { return { x: g.ax + g.fx * u + g.rx * n, z: g.az + g.fz * u + g.rz * n }; },

  // ---------- the lanes: the polylines the freeway's traffic follows, with the speed for each point ----------
  buildLanes() {
    const B = BAYLOOP, V = B.v;
    // the samples along the centre line, each side's ramp joins among them (so its lanes have a point exactly there)
    const base = [];
    for (const g of this.segs) { const d = g.arc ? 2 : 5, n = Math.ceil(g.len / d); for (let k = 0; k < n; k++) base.push({ s: g.s0 + g.len * k / n }); }
    this.lanes = { cw: [], ccw: [] };
    for (const c of ['cw', 'ccw']) for (let k = 0; k < 2; k++) {
      const S = base.concat(this.ramps.filter(rp => rp.c === c).map(rp => ({ s: rp.sMain, rp }))).sort((a, b) => a.s - b.s), S2 = [];
      for (const q of S) { const prev = S2[S2.length - 1]; if (prev && q.s - prev.s < 1.0) { if (q.rp) S2[S2.length - 1] = q; continue; } S2.push(q); }
      const off = (c === 'cw' ? 1 : -1) * B.lanes[k];
      const pts = S2.map(q => {
        const p = this.at(q.s), rad = p.seg.arc ? B.r - off : 0;
        return { x: p.x + p.rx * off, z: p.z + p.rz * off, y: DECK.top, s: q.s, v: p.seg.arc ? Math.sqrt(B.latA * rad) : V.main, turn: 0, rp: q.rp || null };
      });
      if (c === 'ccw') pts.reverse();
      // (time along the lane, from its first point: what the routes count)
      let t = 0;
      pts.forEach((p, i) => { if (i) t += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) / Math.min(p.v, 26); p.t = t; });
      const lane = { c, k, pts, T: t + Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].z - pts[pts.length - 1].z) / 26 };
      this.lanes[c].push(lane);
      if (k === 0) pts.forEach((p, i) => { if (p.rp) p.rp.mainIdx = i; });
    }
    for (const rp of this.ramps) rp.path = this.rampPath(rp);
  },
  // a ramp's path, in its interchange's frame, from where it leaves the freeway's right lane (off) or from the cross
  // street a block inland (on), to the cross street a little inland (off: where the street's traffic takes over) or
  // where it joins the right lane (on)
  rampPath(rp) {
    const B = BAYLOOP, V = B.v, R = B.ramp, ic = rp.ic, side = rp.side, lane = side * B.lanes[0], out = [];
    const put = (a, n, y, v) => { const p = this.icPt(ic, a, n); out.push({ x: p.x, z: p.z, y, v, turn: 0 }); };
    const slopeLine = (aFrom, aTo) => {
      const n = Math.ceil(Math.abs(aTo - aFrom) / 4);
      for (let k = 0; k <= n; k++) { const a = lerp(aFrom, aTo, k / n), d = Math.abs(a) - R.foot; put(a, side * R.n, this.rampY(rp, d), d < 35 ? V.low : V.ramp); }
    };
    const taper = (aFrom, aTo, nFrom, nTo) => { const n = Math.ceil(Math.abs(aTo - aFrom) / 4); for (let k = 0; k <= n; k++) put(lerp(aFrom, aTo, k / n), lerp(nFrom, nTo, smooth01(k / n)), DECK.top, V.taper); };
    // the turn at the foot: a quarter circle round (ca, cn) of radius rad, from angle t0 to t1 (a = ca + cos t * rad...)
    const turn = (ca, cn, rad, t0, t1, v) => { for (let k = 1; k < 8; k++) { const t = lerp(t0, t1, k / 8); put(ca + Math.cos(t) * rad, cn + Math.sin(t) * rad, CURB_Y, v); } };
    const street = (a, n0, n1) => { const n = Math.ceil(Math.abs(n1 - n0) / 4); for (let k = 0; k <= n; k++) put(a, lerp(n0, n1, k / n), 0, V.street); };
    const rN = R.foot - LANE, rF = R.foot + LANE;   // the turns' radii at the foot: 7.8 m on the near side, 14.2 m on the far
    if (rp.c === 'cw' && rp.kind === 'off') {
      taper(rp.aEnd, rp.aGore, lane, side * R.n);
      slopeLine(rp.aGore, rp.aFoot);
      // right, into the cross street inland: round (-foot, n + rN)
      turn(-R.foot, R.n + rN, rN, -Math.PI / 2, 0, V.near);
      street(-LANE, R.n + rN, R.n + rN + 16);
    } else if (rp.c === 'cw' && rp.kind === 'on') {
      street(LANE, P - 6, R.n + rN);
      turn(R.foot, R.n + rN, rN, Math.PI, Math.PI * 1.5, V.near);
      slopeLine(rp.aFoot, rp.aGore);
      taper(rp.aGore, rp.aEnd, side * R.n, lane);
    } else if (rp.c === 'ccw' && rp.kind === 'off') {
      taper(rp.aEnd, rp.aGore, lane, side * R.n);
      slopeLine(rp.aGore, rp.aFoot);
      // left, across under the freeway and into the cross street inland: round (foot, -n + rF)
      turn(R.foot, -R.n + rF, rF, -Math.PI / 2, -Math.PI, V.far);
      street(-LANE, -R.n + rF, -R.n + rF + 30);
    } else {
      street(LANE, P - 6, -R.n + rF);
      turn(-R.foot, -R.n + rF, rF, 0, -Math.PI / 2, V.far);
      slopeLine(rp.aFoot, rp.aGore);
      taper(rp.aGore, rp.aEnd, side * R.n, lane);
    }
    // (no doubled points)
    const P2 = [out[0]];
    for (let i = 1; i < out.length; i++) if (Math.hypot(out[i].x - P2[P2.length - 1].x, out[i].z - P2[P2.length - 1].z) > 0.3) P2.push(out[i]);
    let t = 0;
    P2.forEach((p, i) => { if (i) t += Math.hypot(p.x - P2[i - 1].x, p.z - P2[i - 1].z) / p.v; p.t = t; });
    rp.time = t;
    return P2;
  },

  // ---------- where on the freeway ----------
  // a point on the deck (at height y): on the main deck ({ c, s, lane }) or a ramp ({ rp, i: the nearest point of its
  // path }); null if it isn't up there
  locate(x, z, y) {
    if (!this.ready || deckAt(x, z, y + 0.5) < 0.5) return null;
    const q = this.nearest(x, z);
    if (Math.abs(q.n) <= DECK.w / 2 + 0.3 && q.d < DECK.w / 2 + 1) {
      const c = q.n >= 0 ? 'cw' : 'ccw', lane = Math.abs(q.n) > (BAYLOOP.lanes[0] + BAYLOOP.lanes[1]) / 2 ? 0 : 1;
      return { c, lane, s: q.s, i: this.laneIdx(c, lane, q.s) };
    }
    let best = null;
    for (const rp of this.ramps) {
      const P2 = rp.path;
      for (let i = 0; i < P2.length; i++) { const d = Math.hypot(P2[i].x - x, P2[i].z - z); if (d < 6 && (!best || d < best.d)) best = { rp, i, d }; }
    }
    return best ? { rp: best.rp, i: best.i } : null;
  },
  // the index of a lane's point at (or just after, the way its traffic goes) s round the loop
  laneIdx(c, k, s) {
    const pts = this.lanes[c][k].pts, n = pts.length;
    // (a binary search on s: increasing for cw, decreasing for ccw)
    let lo = 0, hi = n - 1;
    if (c === 'cw') { while (lo < hi) { const m = (lo + hi) >> 1; if (pts[m].s < s) lo = m + 1; else hi = m; } return pts[lo].s >= s ? lo : 0; }
    while (lo < hi) { const m = (lo + hi) >> 1; if (pts[m].s > s) lo = m + 1; else hi = m; }
    return pts[lo].s <= s ? lo : 0;
  },

  // ---------- on the map (11_hud.js): the freeway as a wide pale band, its ramps narrower ----------
  drawMap(g) {
    if (!this.ready) return;
    const line = () => { g.beginPath(); for (let s = 0; s <= this.L; s += 4) { const p = this.at(s); s ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z); } g.closePath(); };
    g.lineJoin = 'round'; g.lineCap = 'butt';
    g.strokeStyle = '#3a3f47'; g.lineWidth = DECK.w + 4; line(); g.stroke();
    g.fillStyle = '#d9d2bf';
    for (const rp of this.ramps) for (const p of rp.pieces) { const R2 = Decks.rect(p, 0, p.len, -p.hw, p.hw); g.fillRect(R2.x0, R2.z0, R2.x1 - R2.x0, R2.z1 - R2.z0); }
    g.strokeStyle = '#d9d2bf'; g.lineWidth = DECK.w; line(); g.stroke();
    g.strokeStyle = '#b8ae94'; g.lineWidth = 1.2; line(); g.stroke();
  },
};
// the sidewalks' and blocks' ground height (04c_buildings.js has CURB, later in the page: this is read at boot)
const CURB_Y = 0.15;
