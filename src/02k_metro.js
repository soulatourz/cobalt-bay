// ============================================================
// The Bay Line: an elevated railway on twin piers over Ibarra St (avenue 8) from the beach north to Del Sol Blvd,
// round the corner and east over Del Sol to the stadium in Eastgate. Two tracks (trains keep right), seven stations
// with side platforms (one platform at each end of the line, where a crossover just past it takes the trains from
// one track to the other on their way back), stairs from the street up to every platform. Pure data here: the
// track's path, where a train runs across the deck, the stations, the piers, what's walkable (City.slabs) and what's
// solid (the piers; the deck, the platforms and their rails overhead). Drawn in 04o_metro.js, run in 10x_metro.js.
// ============================================================
const METRO = {
  ave: 8, street: 5,                 // over avenue 8 (x = 640) and street 5 (z = 400)
  south: 868, east: 1348,            // the line's two ends: z on the avenue, x on the street
  r: 13,                             // the curve at the corner
  deck0: 6.8, deck1: 7.6, rail: 7.75, floor: 8.8,   // the deck's underside and top, the rails, the cars' floor (= the platforms)
  gauge: 2.05,                       // the tracks' centres either side of the line
  deckHalf: 4.0, platIn: 3.6, platOut: 7.0, platHalf: 16, stairRun: 15.5,
  cars: 2, carL: 15, carW: 2.9, carH: 2.9,
  trains: 4, speed: 16, acc: 1.0, dec: 1.1, dwell: 15, fare: 2.5,
  curveV: 4.5,                       // round the tight corner, the whole train at a crawl
  xover: 34,                         // the crossovers' length
};
// the stops, by where they are along the avenue (z) or the street (x); the stairs go down at one end of the platform
// (stair: +1 at the end further along the line); `only`: the side the one platform at an end of the line is on
const METRO_STOPS = [
  { name: 'Beach', axis: 'z', at: 844, stair: 1, only: -1 },
  { name: 'Sandline', axis: 'z', at: 684, stair: 1 },
  { name: 'Civic Center', axis: 'z', at: 524, stair: 1 },
  { name: 'Cobalt Tower', axis: 'z', at: 444, stair: 1 },
  { name: 'Old Quarter', axis: 'x', at: 836, stair: 1 },
  { name: 'Olivos', axis: 'x', at: 1076, stair: 1 },
  { name: 'Eastgate Stadium', axis: 'x', at: 1324, stair: -1, only: 1 },
];
const Metro = {
  path: [], len: 0, stops: [], piers: [],
  // the track's centreline as a polyline from the beach end to the east end (s: metres along it)
  buildPath() {
    const M = METRO, ax = M.ave * P, sz = M.street * P, pts = [];
    pts.push([ax, M.south]);
    pts.push([ax, sz + M.r]);
    for (let k = 1; k <= 12; k++) { const a = Math.PI - k / 12 * Math.PI / 2; pts.push([ax + M.r + Math.cos(a) * M.r, sz + M.r - Math.sin(a) * M.r]); }
    pts.push([M.east, sz]);
    this.path = []; let s = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      this.path.push({ x: pts[i][0], z: pts[i][1], s });
    }
    this.len = s;
    this.curveS = [M.south - (sz + M.r), M.south - (sz + M.r) + Math.PI / 2 * M.r];
  },
  // a point (and the heading, and the across direction to the right) at s along the line
  at(s) {
    const L = this.path; s = clamp(s, 0, this.len);
    let i = 1; while (i < L.length - 1 && L[i].s < s) i++;
    const a = L[i - 1], b = L[i], t = (s - a.s) / ((b.s - a.s) || 1);
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    return { x: a.x + dx * t, z: a.z + dz * t, h: Math.atan2(dx, dz), fx: dx / l, fz: dz / l, rx: -dz / l, rz: dx / l };
  },
  // where along the line a point on one of the straight parts is
  sOf(axis, at) {
    const M = METRO, sz = M.street * P;
    if (axis === 'z') return M.south - at;   // from the south end northward
    return (M.south - (sz + M.r)) + Math.PI / 2 * M.r + (at - (M.ave * P + M.r));
  },
  // the crossovers: just past the beach's platform (leaving it a train crosses from the southbound track to the
  // northbound one) and just short of the stadium's (leaving it, from the eastbound to the westbound)
  xoverA() { return this.stops[0].s + METRO.platHalf + 2; },
  xoverB() { return this.stops[this.stops.length - 1].s - METRO.platHalf - 2; },
  // which track a train is on at s going in direction dir, as -1..1 across the deck (+1: the right of the line's
  // direction, which is where the trains going that way run); in between over the crossovers
  laneAt(s, dir) {
    const X = METRO.xover;
    if (dir > 0) { const a = this.xoverA(); if (s <= a) return -1; if (s >= a + X) return 1; return -Math.cos(Math.PI * (s - a) / X); }
    const b = this.xoverB(); if (s >= b) return 1; if (s <= b - X) return -1; return Math.cos(Math.PI * (b - s) / X);
  },
  // whether a spot on the street is under the line (between its piers, which stand in the parking lanes)
  under(x, z, pad = 0) {
    if (!this.path.length) return false;
    const M = METRO, ax = M.ave * P, sz = M.street * P;
    return (Math.abs(x - ax) < HR + pad && z > sz - HR - pad && z < M.south + 12) || (Math.abs(z - sz) < HR + pad && x > ax - HR - pad && x < M.east + 12);
  },
  layout() {
    this.buildPath();
    const M = METRO, ax = M.ave * P, sz = M.street * P;
    this.stops = METRO_STOPS.map((d, i) => {
      const s = this.sOf(d.axis, d.at), p = this.at(s);
      return Object.assign({ i, s, x: p.x, z: p.z, h: p.h, fx: p.fx, fz: p.fz, rx: p.rx, rz: p.rz, sides: d.only ? [d.only] : [-1, 1] }, d);
    });
    // the line's footprint: no parking along the curbs under it; the street lights along it cut down to stand under the
    // deck (their heads would be up beside the trains)
    const under = (x, z, pad) => this.under(x, z, pad);
    for (let i = City.parking.length - 1; i >= 0; i--) { const p = City.parking[i]; if (p.kind === 'curb' && under(p.x, p.z, 0)) City.parking.splice(i, 1); }
    for (const l of City.lamps) if (under(l.x, l.z, SW + 0.5)) l.low = true;
    // the trees on the sidewalks next to a station would grow into the platforms
    for (let i = City.trees.length - 1; i >= 0; i--) {
      const t = City.trees[i];
      for (const st of this.stops) {
        const u = (t.x - st.x) * st.fx + (t.z - st.z) * st.fz, v = (t.x - st.x) * st.rx + (t.z - st.z) * st.rz;
        if (Math.abs(u) < M.platHalf + M.stairRun + 3 && Math.abs(v) < HR + SW + 1) { const k = City.circles.findIndex(c => c.ref === t); if (k >= 0) City.circles.splice(k, 1); City.trees.splice(i, 1); break; }
      }
    }
    // the piers: a pair of columns at the curbs (in the parking lanes) every 26 m along each block, none in the
    // crossings, none where a station's stairs come down
    this.piers = [];
    const segs = [];
    for (let j = M.street + 1; j * P - P + HR < M.south; j++) segs.push({ axis: 'z', mid: j * P - P / 2 });
    for (let i = M.ave + 1; i * P - P + HR < M.east; i++) segs.push({ axis: 'x', mid: i * P - P / 2 });
    for (const g of segs) {
      const st = this.stops.find(s => s.axis === g.axis && Math.abs(s.at - g.mid) < 8);
      // (along the line from the block's middle: the stairs are at the station's +stair end)
      const dirU = g.axis === 'z' ? -1 : 1;   // +u along the line is -z on the avenue, +x on the street
      const us = st ? (st.stair > 0 ? [-26, -8, 8] : [-8, 8, 26]) : [-26, 0, 26];
      for (const u of us) {
        const c = g.axis === 'z' ? { x: ax, z: g.mid + u * dirU } : { x: g.mid + u * dirU, z: sz };
        if (g.axis === 'z' && c.z > M.south - 2) continue;
        if (g.axis === 'x' && c.x > M.east - 2) continue;
        const rx = g.axis === 'z' ? 1 : 0, rz = g.axis === 'z' ? 0 : 1;
        this.piers.push({ x: c.x, z: c.z, rx, rz });
        for (const sd of [-1, 1]) City.circles.push({ x: c.x + rx * 6.0 * sd, z: c.z + rz * 6.0 * sd, r: 0.5, h: M.deck0, kind: 'solid', ref: null });
      }
    }
    // overhead: the deck all along (in pieces), the stations' platforms; up there, rails to stop you falling off
    const Y = M.floor, wall = (x0, x1, z0, z1, y0, y1, kind = 'over') => City.boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h: y1, y0, kind });
    // (in 2 m pieces round the corner, 6 m along the straights, each no wider than the deck)
    const c0s = this.sOf('z', sz + M.r), c1s = c0s + Math.PI / 2 * M.r;
    for (let s = 0; s < this.len;) {
      const curve = s > c0s - 1 && s < c1s + 1, step = curve ? 2 : 6;
      const p = this.at(s + step / 2), hw = M.deckHalf + 0.2, ha = step / 2 + 0.1;
      const hx = curve ? hw : Math.abs(p.fx) > 0.7 ? ha : hw, hz = curve ? hw : Math.abs(p.fz) > 0.7 ? ha : hw;
      wall(p.x - hx, p.x + hx, p.z - hz, p.z + hz, M.deck0, M.deck1, 'over');
      s += step;
    }
    for (const st of this.stops) {
      const F = (u, v) => [st.x + st.fx * u + st.rx * v, st.z + st.fz * u + st.rz * v];
      for (const sd of st.sides) {
        // the platform: walkable on top, solid underneath to the deck
        const a = F(-M.platHalf, sd * M.platIn), b = F(M.platHalf, sd * M.platOut);
        City.slabs.push({ x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]), y: Y, metro: st });
        wall(a[0], b[0], a[1], b[1], M.deck0, Y - 0.05, 'over');
        // the screen doors along the edge by the track (a little back from it), and the outer rail
        const e0 = F(-M.platHalf, sd * (M.platIn + 0.1)), e1 = F(M.platHalf, sd * (M.platIn + 0.2));
        wall(e0[0], e1[0], e0[1], e1[1], Y - 0.3, Y + 1.4, 'metroRail');
        const o0 = F(-M.platHalf, sd * (M.platOut - 0.08)), o1 = F(M.platHalf, sd * (M.platOut + 0.02));
        wall(o0[0], o1[0], o0[1], o1[1], Y - 0.3, Y + 1.2, 'metroRail');
        // the closed end of the platform, and the open end either side of the stairs down
        const c0 = F(-st.stair * M.platHalf - 0.05, sd * M.platIn), c1 = F(-st.stair * M.platHalf + 0.05, sd * M.platOut);
        wall(c0[0], c1[0], c0[1], c1[1], Y - 0.3, Y + 1.2, 'metroRail');
        for (const [v0, v1] of [[M.platIn, 5.25], [6.95, M.platOut]]) { const q0 = F(st.stair * M.platHalf - 0.05, sd * v0), q1 = F(st.stair * M.platHalf + 0.05, sd * v1); wall(q0[0], q1[0], q0[1], q1[1], Y - 0.3, Y + 1.2, 'metroRail'); }
        // the stairs: down from the platform's open end over the parking lane to the street, walls both sides, and
        // solid under the high part (nobody walks in under the steps)
        const u0 = st.stair * M.platHalf, u1 = st.stair * (M.platHalf + M.stairRun);
        const s0 = F(u0, sd * 5.3), s1 = F(u1, sd * 6.9);
        const sl = { x0: Math.min(s0[0], s1[0]), x1: Math.max(s0[0], s1[0]), z0: Math.min(s0[1], s1[1]), z1: Math.max(s0[1], s1[1]), axis: st.axis, metro: st, stair: true };
        // (ya at the low-coordinate end of the run, yb at the high one: the top is where the platform is)
        const topLow = st.axis === 'z' ? s0[1] < s1[1] : s0[0] < s1[0];
        if (topLow) { sl.ya = Y; sl.yb = 0.02; } else { sl.ya = 0.02; sl.yb = Y; }
        City.slabs.push(sl);
        for (const v of [5.25, 6.95]) { const r0 = F(u0, sd * (v - 0.05)), r1 = F(u1, sd * (v + 0.05)); wall(r0[0], r1[0], r0[1], r1[1], 0.7, Y + 1.1, 'metroRail'); }
        { const b0 = F(u0, sd * 5.3), b1 = F(u0 + (u1 - u0) * 0.68, sd * 6.9); wall(b0[0], b1[0], b0[1], b1[1], undefined, 2.0, 'metroRail'); }
        st['stair' + (sd > 0 ? 'R' : 'L')] = { top: F(u0, sd * 6.1), bottom: F(u1 + st.stair * 0.6, sd * 6.1) };
        // the "M" totem on the sidewalk at the foot of the stairs
        { const t = F(u1 + st.stair * 0.4, sd * 7.3); City.circles.push({ x: t[0], z: t[1], r: 0.36, h: 3.4, kind: 'solid', ref: null }); }
      }
    }
  },
};
