// ============================================================
// V219: the freight line. The Cobalt & Coyote Railroad runs one track from the hills to the port. Out of a tunnel in
// a grassy knoll at the west end of the strip between Crestline Dr and the sound wall, east along that strip beside
// the Bay Loop, round the corner at the north-east and down the east quay (a passing loop beside the main there, and
// a siding of cars standing waiting), then west off the quay: across the quay road under the freeway and the three
// avenues through the container yards of the Port of Cobalt Bay, into a covered cut at the Port Avenue end and the
// tunnel on to the Foundry Row works. Ballast, sleepers and rails out on the strip; in the port the rails are set in concrete.
// Four level crossings, each with crossbucks, flashing lights, a bell and gates that come down before a train and go
// up after it; the traffic and the people on the sidewalks wait for them.
// The trains: a diesel (one or two) and 8 to 20 cars of mixed kinds (boxcars, tank cars, covered hoppers, flatcars
// with containers, well cars with two stacked), two trains on the line, each running through to the far tunnel,
// waiting a while out of town and coming back the other way with a new string of cars. Fast along the strip, slow
// through the port; they meet at the passing loop. The horn sounds for each crossing (two long, a short, a long),
// the wheels clack, the headlight and ditch lights are on, and the ditch lights flash with the horn.
// A train is solid: it's deadly on foot, and a car on the crossing is smashed and shoved aside. A car left on the
// track makes the engineer brake hard, horn going, if he sees it in time (and after a while he shoves it). Climb onto
// a slow train (E by a flatcar, the ladder of a boxcar or hopper, a tank car's platform) and ride it; E to jump off.
// Pull the engineer out of a stopped locomotive and drive it: W for more throttle, S to brake, Space the horn, E to
// climb down; the signals stop you at the tunnels, and a new crew takes it on once you've gone.
// Laid out at boot (Freight.layout, before the collision is indexed: the line's ground has to be clear of the city's
// props, and kept clear of what's put down while the city is dressed); drawn and run from Freight.init and
// Freight.update. The trains and the line's scenery are only drawn within FREIGHT.drawR of the camera.
// ============================================================
const FREIGHT = {
  name: 'Cobalt & Coyote', mark: 'C&C',
  stripZ: -40, quayX: 2905, bandZ: 617,
  ne: { x: 2855, z: 10, r: 50 }, pc: { x: 2860, z: 572, r: 45 },   // the curve onto the quay, the curve off it
  west: 1000, east: 1990,                    // the line's ends, out of sight in the tunnels
  portalW: 1592, portalE: 2624,              // the tunnel mouths
  dark: 28,                                  // a car whose middle is this far into a tunnel is gone
  // the passing loop beside the main on the quay (6 m to the east: the westbound trains take it) and the siding with
  // cars standing on it (6 m to the west); in z along the quay, the S-curves at each end `ramp` long
  loop: { z0: 60, z1: 562, off: -6, ramp: 55, foulN: 93, foulS: 529 },
  store: { z0: 48, z1: 470, off: 6, ramp: 52 },
  half: 1.6,                                 // half a car's width
  ballast: 0.52,                             // the rails stand this much higher on ballast than set in concrete
  v: { line: 22, ne: 9, quay: 11, turn: 7, port: 6.5, portal: 12 },
  acc: 0.32, brake: 0.55, emerg: 1.15,
  drawR: 800,                                // the trains and the line's scenery are drawn this near the camera
  sight: 230, boardV: 7,                     // how far ahead the engineer sees a car on the line; the fastest you can climb on
  cars: [8, 20], turn: [55, 120],
  warn: 22,                                  // seconds of warning a crossing gives a train coming at line speed
};
// the kinds of car: length over the couplers, width, height, the bogies' half spacing
const FRT_KINDS = {
  loco: { L: 22.4, W: 3.12, H: 4.75, bc: 7.3, name: 'locomotive' },
  box: { L: 16.6, W: 3.08, H: 4.62, bc: 6.1, name: 'boxcar' },
  tank: { L: 17.8, W: 3.0, H: 4.45, bc: 6.6, name: 'tank car' },
  hopper: { L: 17.6, W: 3.1, H: 4.6, bc: 6.4, name: 'hopper' },
  flat: { L: 15.8, W: 2.9, H: 4.0, bc: 5.7, name: 'flatcar' },
  well: { L: 21.0, W: 3.0, H: 6.1, bc: 8.4, name: 'well car' },
};
const FRT_PAINT = {
  box: ['#8a3324', '#2f5d7c', '#b8862b', '#3f6b3a', '#6e7178', '#7a2e2a', '#355a8a'],
  tank: ['#16181b', '#d8d8d4', '#8a8d92', '#2b4a35', '#1d1f24'],
  hopper: ['#a8a39a', '#9a6a3c', '#c9b48a', '#8f9296'],
  flat: ['#3a3d42', '#5b3a2a', '#2c4a6a'],
  well: ['#3a3d42', '#6a4a2a', '#4a5560'],
  ctr: ['#b5432f', '#2f6aa8', '#d1a12f', '#3b7a4a', '#7a3b6e', '#e2e2dc', '#2c2f33', '#c25f1f', '#4d8fa3', '#8a1f24', '#e8c32a'],
};
const _frtM = new THREE.Matrix4(), _frtQ = new THREE.Quaternion(), _frtE = new THREE.Euler(0, 0, 0, 'YXZ'), _frtV = new THREE.Vector3(), _frtS = new THREE.Vector3(1, 1, 1), _frtC = new THREE.Color();
const _frtCells = [], _frtPeds = [];

const Freight = {
  path: [], L: 0, cells: new Map(), crossings: [], trains: [], tok: { S1: null, S3: null }, laid: false, built: false,
  hornLog: [], hits: [], ride: null, drive: null,

  // ================= the line =================
  buildPath() {
    const F = FREIGHT, pts = [[F.west, F.stripZ], [F.ne.x, F.stripZ]];
    for (let k = 1; k <= 40; k++) { const t = k / 40 * Math.PI / 2; pts.push([F.ne.x + Math.sin(t) * F.ne.r, F.ne.z - Math.cos(t) * F.ne.r]); }
    pts.push([F.quayX, F.pc.z]);
    for (let k = 1; k <= 36; k++) { const t = k / 36 * Math.PI / 2; pts.push([F.pc.x + Math.cos(t) * F.pc.r, F.pc.z + Math.sin(t) * F.pc.r]); }
    pts.push([F.east, F.bandZ]);
    this.path = []; let s = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      this.path.push({ x: pts[i][0], z: pts[i][1], s });
    }
    this.L = s;
    // where things are along it (s: metres from the hidden west end)
    this.sPW = F.portalW - F.west;
    this.sQ0 = (F.ne.x - F.west) + Math.PI / 2 * F.ne.r;          // the quay's start (the end of the curve onto it)
    this.sQ1 = this.sQ0 + (F.pc.z - F.ne.z);                         // the start of the curve off it
    this.sB0 = this.sQ1 + Math.PI / 2 * F.pc.r;                      // the start of the straight through the port
    this.sPE = this.sB0 + (F.pc.x - F.portalE);
    this.fA = this.sQz(F.loop.foulN); this.fB = this.sQz(F.loop.foulS);
    // a cell index of the segments, for finding the nearest point of the line to anything
    this.cells.clear();
    for (let i = 0; i < this.path.length - 1; i++) {
      const a = this.path[i], b = this.path[i + 1];
      for (let cx = Math.floor((Math.min(a.x, b.x) - 12) / 20); cx <= Math.floor((Math.max(a.x, b.x) + 12) / 20); cx++)
        for (let cz = Math.floor((Math.min(a.z, b.z) - 12) / 20); cz <= Math.floor((Math.max(a.z, b.z) + 12) / 20); cz++) {
          const k = cx * 65536 + cz; let L = this.cells.get(k); if (!L) this.cells.set(k, L = []); L.push(i);
        }
    }
  },
  sQz(z) { return this.sQ0 + (z - FREIGHT.ne.z); },
  // a point of the line at s: where, the way along (fx, fz) and to its right (rx, rz), the heading
  at(s, o = {}) {
    const L = this.path; s = clamp(s, 0, this.L);
    let lo = 0, hi = L.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m].s <= s) lo = m; else hi = m; }
    const a = L[lo], b = L[hi], l = (b.s - a.s) || 1, t = (s - a.s) / l, fx = (b.x - a.x) / l, fz = (b.z - a.z) / l;
    o.x = a.x + (b.x - a.x) * t; o.z = a.z + (b.z - a.z) * t; o.fx = fx; o.fz = fz; o.rx = -fz; o.rz = fx; o.h = Math.atan2(fx, fz);
    return o;
  },
  // the nearest point of the line: s, and how far to its right (d) and off it (ad). Null well away from it
  project(x, z) {
    const L = this.cells.get(Math.floor(x / 20) * 65536 + Math.floor(z / 20));
    if (!L) return null;
    let best = null, bd = Infinity;
    for (const i of L) {
      const a = this.path[i], b = this.path[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
      const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1), px = a.x + dx * t, pz = a.z + dz * t, dd = (x - px) ** 2 + (z - pz) ** 2;
      if (dd < bd) { bd = dd; const l = Math.sqrt(l2); best = { s: a.s + t * l, d: ((x - a.x) * -dz + (z - a.z) * dx) / l, ad: Math.sqrt(dd) }; }
    }
    return best;
  },
  // how far across from the main a track is at s: the loop (westbound trains), the siding with the standing cars
  loopOff(s) {
    const F = FREIGHT.loop, z = FREIGHT.ne.z + (s - this.sQ0);
    if (s < this.sQ0 || s > this.sQ1 || z <= F.z0 || z >= F.z1) return 0;
    const k = z < F.z0 + F.ramp ? (z - F.z0) / F.ramp : z > F.z1 - F.ramp ? (F.z1 - z) / F.ramp : 1;
    return F.off * (1 - Math.cos(Math.PI * k)) / 2;
  },
  storeOff(s) {
    const F = FREIGHT.store, z = FREIGHT.ne.z + (s - this.sQ0);
    if (s < this.sQ0 || s > this.sQ1 || z <= F.z0 || z > F.z1) return 0;
    const k = z < F.z0 + F.ramp ? (z - F.z0) / F.ramp : 1;
    return F.off * (1 - Math.cos(Math.PI * k)) / 2;
  },
  laneOf(dir, s) { return dir < 0 ? this.loopOff(s) : 0; },
  // the ground under the line and the height of the rails' tops (on the ballast out on the strip, flush in the port)
  ballastK(s) { return 1 - smooth01((s - (this.sQ0 - 26)) / 22); },
  railY(s) {
    const Y = this.Y; if (!Y) return CURB;
    const f = clamp(s, 0, this.L - 1e-3), i = Math.floor(f), t = f - i;
    return Y[i] + (Y[Math.min(i + 1, Y.length - 1)] - Y[i]) * t;
  },
  buildRailY() {
    const n = Math.ceil(this.L) + 1, G = new Float32Array(n), Y = new Float32Array(n), p = {};
    for (let i = 0; i < n; i++) {
      const s = Math.min(i, this.L);
      // (in the tunnels: as at the mouth)
      this.at(clamp(s, this.sPW + 1, this.sPE - 1), p);
      G[i] = groundHeight(p.x, p.z);
    }
    for (let i = 0; i < n; i++) {
      let a = 0, c = 0;
      for (let k = -3; k <= 3; k++) { const j = i + k; if (j < 0 || j >= n) continue; a += G[j]; c++; }
      Y[i] = a / c + 0.035 + FREIGHT.ballast * this.ballastK(i);
    }
    this.G = G; this.Y = Y;
  },
  // ================= at boot: the route, its crossings, clearing the way, what's solid =================
  layout() {
    if (this.laid) return;
    this.laid = true;
    this.buildPath();
    this.buildRailY();
    this.findCrossings();
    this.clearWay();
    this.yard();
    this.solids();
  },
  // within pad metres of a track that's out in the open (the main, the loop, the siding)
  near(x, z, pad) {
    const q = this.project(x, z);
    if (!q || q.s < this.sPW - 2 || q.s > this.sPE + 2) return false;
    if (Math.abs(q.d) < pad) return true;
    const lo = this.loopOff(q.s), so = this.storeOff(q.s);
    return (lo && Math.abs(q.d - lo) < pad) || (so && Math.abs(q.d - so) < pad);
  },
  // where the line crosses a street: the stretch of it on the road, the street, and each lane's gate
  findCrossings() {
    this.crossings = [];
    const p = {};
    let run = null;
    for (let s = this.sPW; s <= this.sPE; s += 0.25) {
      this.at(s, p);
      const r = onRoad(p.x, p.z);
      if (r && !run) run = { s0: s };
      if (!r && run) { run.s1 = s; this.addCrossing(run); run = null; }
    }
  },
  addCrossing(run) {
    const sc = (run.s0 + run.s1) / 2, p = this.at(sc), i = Math.round(p.x / P), j = Math.round(p.z / P);
    const ns = Math.abs(p.x - i * P) < HR;
    // along the road (ux, uz), across it (vx, vz); the road's middle line
    const C = { id: this.crossings.length, s0: run.s0, s1: run.s1, sc, x: p.x, z: p.z, ns, X: ns ? i * P : null, Z: ns ? null : j * P,
      ux: ns ? 0 : 1, uz: ns ? 1 : 0, vx: ns ? 1 : 0, vz: ns ? 0 : 1, on: false, onT: 0, offT: 9, gate: 0, flash: 0, bellT: 0, gates: [] };
    const m0x = ns ? i * P : p.x, m0z = ns ? p.z : j * P;   // a point on the road's middle line near the crossing
    // each lane: traffic heading +u keeps to its right (rightOf(u) * LANE), heading -u to the other side
    for (const sg of [1, -1]) {
      const hx = C.ux * sg, hz = C.uz * sg, rx = -hz, rz = hx;
      const lx = m0x + rx * LANE, lz = m0z + rz * LANE;
      // where the lane meets the line, then back along it (the way the traffic comes from) to clear of the train
      let tt = 0, bestD = Infinity;
      for (let t = -30; t <= 30; t += 0.25) { const q = this.project(lx + hx * t, lz + hz * t); if (q && Math.abs(q.d) < bestD) { bestD = Math.abs(q.d); tt = t; } }
      let g = tt;
      const clearAt = (t) => { for (let k = 0; k <= 8; k++) { const a = -0.3 + k / 8 * (HR + 0.6), q = this.project(m0x + hx * t + rx * a, m0z + hz * t + rz * a); if (q && Math.abs(q.d) < 4.1) return false; } return true; };
      while (g > tt - 16 && !clearAt(g)) g -= 0.25;
      const gx = m0x + hx * g, gz = m0z + hz * g;
      C.gates.push({
        sg, hx, hz,                                            // the way the traffic it stops is heading
        x: gx, z: gz,                                          // on the road's middle line, where the arm reaches
        mx: gx + rx * (HR + 0.85), mz: gz + rz * (HR + 0.85),  // the mast, on the sidewalk to the traffic's right
        ax: -rx, az: -rz, len: HR + 0.85 - 0.45,               // the arm: from the mast back across the lane
        stop: g - 1.4,                                         // where a car's front stops (along +h from m0)
        tc: tt,
      });
    }
    C.m0x = m0x; C.m0z = m0z;
    this.crossings.push(C);
  },
  // the line's ground cleared of what the city put there: street lights moved along the curb, trees, benches, bins,
  // parked cars and containers taken away
  clearWay() {
    const removeCircle = (ref) => { const k = City.circles.findIndex(c => c.ref === ref); if (k >= 0) City.circles.splice(k, 1); };
    const onCrossingWalk = (x, z) => this.crossings.find(C => C.ns ? Math.abs(x - C.X) < HR + SW + 0.5 && Math.abs(z - C.z) < 30 : Math.abs(z - C.Z) < HR + SW + 0.5 && Math.abs(x - C.x) < 30);
    // parked cars on the line and at the curbs either side of a crossing
    for (let i = City.parking.length - 1; i >= 0; i--) {
      const q = City.parking[i];
      const byX = this.crossings.some(C => C.ns ? Math.abs(q.x - C.X) < HR + 1 && Math.abs(q.z - C.z) < 16 : Math.abs(q.z - C.Z) < HR + 1 && Math.abs(q.x - C.x) < 16);
      if (byX || this.near(q.x, q.z, 5.2) || this.inPortal(q.x, q.z, 3)) City.parking.splice(i, 1);
    }
    // the street lights: moved along the sidewalk, away from the line (or gone, off a sidewalk)
    for (let i = City.lamps.length - 1; i >= 0; i--) {
      const l = City.lamps[i];
      if (!this.near(l.x, l.z, 4.2) && !this.inPortal(l.x, l.z, 2)) continue;
      const C = onCrossingWalk(l.x, l.z), c = City.circles.find(o => o.ref === l);
      if (C) {
        if (C.ns) l.z = C.z + Math.sign(l.z - C.z || 1) * 11; else l.x = C.x + Math.sign(l.x - C.x || 1) * 11;
        if (c) { c.x = l.x; c.z = l.z; }
      } else { City.lamps.splice(i, 1); if (c) City.circles.splice(City.circles.indexOf(c), 1); }
    }
    for (let i = City.trees.length - 1; i >= 0; i--) { const t = City.trees[i]; if (this.near(t.x, t.z, 3.6) || this.hillH(t.x, t.z) > 1.5 || this.inPortal(t.x, t.z, 2)) { City.trees.splice(i, 1); removeCircle(t); } }
    // benches by a crossing (a bus would stop on it), and anything small on the line
    for (let i = City.small.length - 1; i >= 0; i--) {
      const o = City.small[i];
      const bus = o.kind === 'bench' && this.crossings.some(C => Math.hypot(o.x - C.x, o.z - C.z) < 20);
      if (bus || this.near(o.x, o.z, 3.0) || this.inPortal(o.x, o.z, 1.5)) { City.small.splice(i, 1); if (o.col) { const k = City.circles.indexOf(o.col); if (k >= 0) City.circles.splice(k, 1); } }
    }
    for (let i = City.junk.length - 1; i >= 0; i--) { const o = City.junk[i]; if (this.near(o.x, o.z, 3.0)) City.junk.splice(i, 1); }
    if (City.shrubs) for (let i = City.shrubs.length - 1; i >= 0; i--) { const o = City.shrubs[i]; if (this.near(o.x, o.z, 3.0)) City.shrubs.splice(i, 1); }
    // containers on the line (and their boxes)
    for (let i = City.containers.length - 1; i >= 0; i--) {
      const c = City.containers[i], hl = c.len / 2, x0 = c.rot ? c.x - 1.25 : c.x - hl, x1 = c.rot ? c.x + 1.25 : c.x + hl, z0 = c.rot ? c.z - hl : c.z - 1.25, z1 = c.rot ? c.z + hl : c.z + 1.25;
      if (!this.boxNear(x0, x1, z0, z1, 2.4)) continue;
      City.containers.splice(i, 1);
      const k = City.boxes.findIndex(b => b.kind === 'container' && b.x0 <= x1 && b.x1 >= x0 && b.z0 <= z1 && b.z1 >= z0);
      if (k >= 0) City.boxes.splice(k, 1);
    }
    // whatever else small and solid is standing on it
    for (let i = City.circles.length - 1; i >= 0; i--) {
      const c = City.circles[i];
      if ((c.kind === 'prop' || c.kind === 'lamp' || c.kind === 'solid') && c.r < 1.2 && !Decks.pierCircles.has(c) && this.near(c.x, c.z, 2.4 + c.r)) City.circles.splice(i, 1);
    }
  },
  // does a box come within pad of a track (sampled round its edge and middle)
  boxNear(x0, x1, z0, z1, pad) {
    const nx = Math.max(1, Math.ceil((x1 - x0) / 1.5)), nz = Math.max(1, Math.ceil((z1 - z0) / 1.5));
    for (let a = 0; a <= nx; a++) for (let b = 0; b <= nz; b++) if (this.near(x0 + (x1 - x0) * a / nx, z0 + (z1 - z0) * b / nz, pad)) return true;
    return false;
  },
  // the knoll the west tunnel goes into: its height over the ground (0 in front of the cut face at the mouth)
  hillH(x, z) {
    const F = FREIGHT;
    if (x < 1430 || x > 1640 || z < -100 || z > -12) return 0;
    if (x > F.portalW && z > -58.5) return 0;
    const ax = x <= F.portalW ? smooth01((x - 1440) / 60) * (1 - 0.42 * smooth01((x - 1560) / 32)) : 0.58 * (1 - smooth01((x - F.portalW) / 36));
    const bz = smooth01((-14 - z) / 18) * smooth01((z + 98) / 26);
    return 18 * ax * bz;
  },
  // the cover over the east tunnel, a wedge of earth on concrete walls: its top over the ground
  wedgeTop(x) { const F = FREIGHT; if (x > F.portalE + 1.2 || x < 2572) return 0; return x >= 2590 ? 8.6 : 8.6 * (x - 2572) / 18; },
  wedgeZ: [607.6, 626.4],
  inPortal(x, z, pad = 0) {
    if (this.hillH(x, z) > 0.4) return true;
    if (Math.abs(x - FREIGHT.portalW) < 1.5 + pad && z > -59 && z < -14) return true;
    return x > 2571 - pad && x < FREIGHT.portalE + 1.5 + pad && z > this.wedgeZ[0] - 1 - pad && z < this.wedgeZ[1] + 1 + pad;
  },
  // what's solid: the knoll and the wedge (open into the tunnel mouths, with a stop a little way in), the crossing
  // masts; low marks along the line itself that nobody trips on but that keep anything later from being put there;
  // the ballast walkable on the strip
  solids() {
    const F = FREIGHT, B = (x0, x1, z0, z1, h, kind = 'solid', y0) => { const b = { x0, x1, z0, z1, h, kind }; if (y0 !== undefined) b.y0 = y0; City.boxes.push(b); return b; };
    const tz0 = F.stripZ - 3.4, tz1 = F.stripZ + 3.4, top = 7.3;
    // the knoll (the city side of the sound wall), cell by cell, the tunnel through it
    for (let x = 1436; x < F.portalW; x += 4) for (let z = -60; z < -12; z += 4) {
      let hm = 0; for (const [a, b] of [[0, 0], [4, 0], [0, 4], [4, 4], [2, 2]]) hm = Math.max(hm, this.hillH(Math.min(x + a, F.portalW - 0.01), z + b));
      if (hm < 0.7) continue;
      const x1 = Math.min(x + 4, F.portalW), z1 = Math.min(z + 4, -12);
      if (x1 > F.portalW - 44 && z1 > tz0 && z < tz1) {
        if (z < tz0) B(x, x1, z, tz0, CURB + hm);
        if (z1 > tz1) B(x, x1, tz1, z1, CURB + hm);
        if (hm > top + 0.3) B(x, x1, Math.max(z, tz0), Math.min(z1, tz1), CURB + hm, 'solid', top);
      } else B(x, x1, z, z1, CURB + hm);
    }
    // the headwall at the mouth (open over the track), and a stop a way into the dark
    { const x0 = F.portalW, x1 = F.portalW + 1.2;
      for (let z = -58.5; z < -14; z += 2) {
        const z1 = Math.min(z + 2, -14), h = Math.max(this.hillH(F.portalW - 0.05, z), this.hillH(F.portalW - 0.05, z1)) + 0.4;
        if (h < 0.6) continue;
        if (z1 <= tz0 + 0.6 || z >= tz1 - 0.6) B(x0, x1, z, z1, CURB + h);
        else B(x0, x1, z, z1, CURB + h, 'solid', top);
      }
      B(F.portalW - 22, F.portalW - 20.5, tz0, tz1, CURB + 9);
    }
    // the east tunnel's wedge, the headwall, the stop inside
    { const [w0, w1] = this.wedgeZ, e0 = F.bandZ - 3.4, e1 = F.bandZ + 3.4;
      for (let x = 2572; x < F.portalE; x += 2) {
        const h = this.wedgeTop(x + 2);
        if (x + 2 > F.portalE - 40) { B(x, x + 2, w0, e0, CURB + h); B(x, x + 2, e1, w1, CURB + h); if (h > top + 0.3) B(x, x + 2, e0, e1, CURB + h, 'solid', top); }
        else B(x, x + 2, w0, w1, CURB + h);
      }
      B(F.portalE, F.portalE + 1.2, w0 - 1, e0, CURB + 9.2); B(F.portalE, F.portalE + 1.2, e1, w1 + 1, CURB + 9.2); B(F.portalE, F.portalE + 1.2, e0, e1, CURB + 9.2, 'solid', top);
      B(F.portalE - 22, F.portalE - 20.5, e0, e1, CURB + 9);
    }
    // the crossing masts and their gate machinery
    for (const C of this.crossings) for (const g of C.gates) {
      City.circles.push({ x: g.mx, z: g.mz, r: 0.26, h: CURB + 4.8, kind: 'solid', ref: null });
      const bx = g.mx - g.hx * 0.75, bz = g.mz - g.hz * 0.75;
      B(bx - 0.35, bx + 0.35, bz - 0.35, bz + 0.35, CURB + 1.3, 'solid');
      g.bx = bx; g.bz = bz;
    }
    // the buffer stop at the end of the siding
    { const p = this.at(this.sQz(FREIGHT.store.z1)), x = p.x + p.rx * FREIGHT.store.off; B(x - 1.5, x + 1.5, p.z + 0.5, p.z + 1.6, CURB + 1.4); this.bufferAt = { x, z: p.z + 1.05 }; }
    // the low marks along the line, off the road itself: while the city is being dressed (street furniture, clutter,
    // balconies' air-conditioners), nothing is put down on the line; they're cleared away once it's built (init)
    const p = {};
    this.marks = [];
    const mark = (s0, s1, off) => {
      for (let s = s0; s < s1; s += 2) {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, ok = true;
        for (const ss of [s, Math.min(s + 2, s1)]) {
          this.at(ss, p); const o = off(ss), cx = p.x + p.rx * o, cz = p.z + p.rz * o;
          for (const sd of [-2.1, 0, 2.1]) { const x = cx + p.rx * sd, z = cz + p.rz * sd; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); if (onRoad(x, z)) ok = false; }
        }
        if (ok) this.marks.push(B(x0, x1, z0, z1, CURB + 0.2, 'railbed'));
      }
    };
    mark(this.sPW + 1, this.sPE - 1, () => 0);
    mark(this.sQz(FREIGHT.loop.z0), this.sQz(FREIGHT.loop.z1), (s) => this.loopOff(s));
    mark(this.sQz(FREIGHT.store.z0), this.sQz(FREIGHT.store.z1), (s) => this.storeOff(s));
    // up on the ballast out on the strip: walkable (the sleepers' tops)
    City.slabs.push({ x0: F.portalW + 1.3, x1: F.ne.x, z0: F.stripZ - 1.35, z1: F.stripZ + 1.35, y: CURB + 0.40, rail: true });
    for (let s = this.sPW + (F.ne.x - F.portalW); s < this.sQ0 - 14; s += 2) { this.at(s + 1, p); City.slabs.push({ x0: p.x - 0.95, x1: p.x + 0.95, z0: p.z - 0.95, z1: p.z + 0.95, y: CURB + 0.40 * this.ballastK(s + 1), rail: true }); }
  },
};

// ================= drawn: the cars and engines, the track, the crossings, the tunnel mouths =================
const _frtBX = (B, x0, x1, y0, y1, z0, z1, c, rm, bottom) => B.box(Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1), Math.max(y0, y1), Math.min(z0, z1), Math.max(z0, z1), c, rm, bottom);
Object.assign(Freight, {
  // a horizontal cylinder along z (a tank's shell), a shallow dome on its end, a wheel seen from the side
  hcyl(B, z0, z1, yc, r, col, rm, seg = 16) {
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, am = (a0 + a1) / 2, c0 = Math.cos(a0) * r, s0 = Math.sin(a0) * r, c1 = Math.cos(a1) * r, s1 = Math.sin(a1) * r;
      B.quadOut([c0, yc + s0, z0], [c1, yc + s1, z0], [c1, yc + s1, z1], [c0, yc + s0, z1], col, rm, [Math.cos(am), Math.sin(am), 0]);
    }
  },
  hcap(B, z, dz, yc, r, col, rm, seg = 16) {
    for (let k = 0; k < seg; k++) { const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU; B.triOut([Math.cos(a0) * r, yc + Math.sin(a0) * r, z], [Math.cos(a1) * r, yc + Math.sin(a1) * r, z], [0, yc, z + dz], col, rm, [0, 0, Math.sign(dz)]); }
  },
  disc(B, x, y, z, r, col, rm, sx, seg = 10) {
    for (let k = 0; k < seg; k++) { const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU; B.triOut([x, y, z], [x, y + Math.sin(a0) * r, z + Math.cos(a0) * r], [x, y + Math.sin(a1) * r, z + Math.cos(a1) * r], col, rm, [sx, 0, 0]); }
  },
  // a bogie: its wheels (two or three axles), the side frames, the bolster across
  truck(B, zc, axles, r) {
    const dk = _c('#1c1d20'), st = _c('#34353a'), sp = axles === 3 ? 1.9 : 0.9, half = axles === 3 ? 2.75 : 1.4;
    for (const z of axles === 3 ? [zc - sp, zc, zc + sp] : [zc - sp, zc + sp]) for (const sx of [-1, 1]) this.disc(B, sx * 0.8, r, z, r, dk, RM.metal, sx);
    for (const sx of [-1, 1]) _frtBX(B, sx * 0.9, sx * 1.04, r - 0.22, r + 0.3, zc - half, zc + half, st, RM.dark);
    _frtBX(B, -1.05, 1.05, r + 0.18, r + 0.42, zc - 0.32, zc + 0.32, st, RM.dark);
  },
  couplers(B, L) { const dk = _c('#26272a'); for (const sg of [-1, 1]) _frtBX(B, -0.17, 0.17, 0.78, 1.0, sg * (L / 2 - 0.75), sg * L / 2, dk, RM.metal); },
  // a ladder up a car's side (x: the side's face), rungs standing out from it
  ladder(B, x, z0, z1, y0, y1, col) {
    const sx = Math.sign(x) || 1;
    for (let y = y0; y <= y1 + 1e-3; y += 0.42) _frtBX(B, x, x + sx * 0.09, y, y + 0.04, z0, z1, col, RM.metal);
    for (const z of [z0, z1]) _frtBX(B, x, x + sx * 0.11, y0 - 0.05, y1 + 0.1, z - 0.03, z + 0.03, col, RM.metal);
  },
  // ribs standing out from a face along z (sx: which side), only their outer face and edges
  ribs(B, x, z0, z1, every, y0, y1, w, col, rm, skip) {
    const sx = Math.sign(x) || 1, o = x + sx * 0.04;
    for (let z = z0; z <= z1 + 1e-3; z += every) {
      if (skip && skip(z)) continue;
      B.quadOut([o, y0, z - w], [o, y0, z + w], [o, y1, z + w], [o, y1, z - w], col, rm, [sx, 0, 0]);
      for (const e of [-w, w]) B.quadOut([x, y0, z + e], [o, y0, z + e], [o, y1, z + e], [x, y1, z + e], col, rm, [0, 0, Math.sign(e)]);
    }
  },
  mkBox() {
    const K = FRT_KINDS.box, P0 = new PBRBuilder(), X = new PBRBuilder(), bl = K.L / 2 - 0.55, w = 1.54;
    const W1 = _c('#ffffff'), W9 = _c('#e2e2e2'), W8 = _c('#c8c8c8'), dk = _c('#232427'), lad = _c('#d9d6cc');
    P0.box(-w, w, 1.22, 4.45, -bl, bl, W1, RM.paint, true);
    P0.box(-w - 0.03, w + 0.03, 4.45, 4.6, -bl - 0.05, bl + 0.05, W8, RM.paint);
    for (const sx of [-1, 1]) {
      this.ribs(P0, sx * w, -bl + 0.45, bl - 0.3, 0.92, 1.25, 4.42, 0.05, W9, RM.paint, z => Math.abs(z) < 2.05);
      _frtBX(P0, sx * w, sx * (w + 0.07), 1.32, 4.25, -1.85, 1.85, W8, RM.paint);
      _frtBX(X, sx * w, sx * (w + 0.1), 4.27, 4.37, -2.0, 3.9, dk, RM.metal);
      _frtBX(X, sx * w, sx * (w + 0.1), 1.22, 1.32, -2.0, 3.9, dk, RM.metal);
      this.ladder(X, sx * w, bl - 0.62, bl - 0.12, 1.4, 3.9, lad);
      this.ladder(X, sx * w, -bl + 0.12, -bl + 0.62, 1.4, 3.9, lad);
    }
    for (const sz of [-1, 1]) for (let y = 1.7; y < 4.3; y += 0.62) _frtBX(P0, -w + 0.1, w - 0.1, y, y + 0.22, sz * bl, sz * (bl + 0.06), W9, RM.paint);
    _frtBX(X, -0.32, 0.32, 0.82, 1.22, -bl, bl, dk, RM.dark);
    this.truck(X, K.bc, 2, 0.46); this.truck(X, -K.bc, 2, 0.46);
    this.couplers(X, K.L);
    return { paint: P0.build(), fixed: X.build() };
  },
  mkTank() {
    const K = FRT_KINDS.tank, P0 = new PBRBuilder(), X = new PBRBuilder(), r = 1.45, yc = 2.62, z1 = 7.4;
    const W1 = _c('#ffffff'), W8 = _c('#cfcfcf'), dk = _c('#232427'), grey = _c('#55585e'), lad = _c('#d9d6cc');
    this.hcyl(P0, -z1, z1, yc, r, W1, [0.45, 0.1]);
    this.hcap(P0, z1, 0.55, yc, r, W1, [0.45, 0.1]); this.hcap(P0, -z1, -0.55, yc, r, W1, [0.45, 0.1]);
    for (const z of [-4.6, 4.6]) this.hcyl(P0, z - 0.07, z + 0.07, yc, r + 0.025, W8, RM.paint);
    X.cyl(0, 0, 0.46, 0.4, yc + r - 0.12, yc + r + 0.3, grey, RM.metal, 12);
    _frtBX(X, -1.55, 1.55, 1.42, 1.5, -0.9, 0.9, grey, RM.metal);
    for (const sx of [-1, 1]) { this.ladder(X, sx * 1.5, -0.3, 0.3, 1.55, 3.4, lad); _frtBX(X, sx * 1.5, sx * 1.55, 1.5, 2.45, -0.88, -0.82, lad, RM.metal); _frtBX(X, sx * 1.5, sx * 1.55, 1.5, 2.45, 0.82, 0.88, lad, RM.metal); }
    for (const sz of [-1, 1]) {
      _frtBX(X, -0.32, 0.32, 0.84, 1.2, sz * 5.0, sz * (K.L / 2 - 0.6), dk, RM.dark);
      _frtBX(X, -1.08, 1.08, 1.12, 1.4, sz * (K.bc - 0.55), sz * (K.bc + 0.55), dk, RM.dark);
      _frtBX(X, -1.5, 1.5, 1.12, 1.2, sz * (K.L / 2 - 1.15), sz * (K.L / 2 - 0.55), grey, RM.metal);
    }
    this.truck(X, K.bc, 2, 0.46); this.truck(X, -K.bc, 2, 0.46);
    this.couplers(X, K.L);
    return { paint: P0.build(), fixed: X.build() };
  },
  mkHopper() {
    const K = FRT_KINDS.hopper, P0 = new PBRBuilder(), X = new PBRBuilder(), bl = 7.9, w = 1.55, yb = 2.0, yt = 4.42;
    const W1 = _c('#ffffff'), W9 = _c('#e0e0e0'), W8 = _c('#c4c4c4'), dk = _c('#232427'), grey = _c('#6a6d72'), lad = _c('#d9d6cc');
    P0.box(-w, w, yb, yt, -bl, bl, W1, RM.paint, true);
    P0.box(-w - 0.02, w + 0.02, yt, yt + 0.1, -bl - 0.03, bl + 0.03, W8, RM.paint);
    _frtBX(X, -0.42, 0.42, yt + 0.1, yt + 0.24, -7.3, 7.3, grey, RM.metal);
    for (const sx of [-1, 1]) this.ribs(P0, sx * w, -bl + 0.5, bl - 0.4, 1.15, yb + 0.05, yt - 0.05, 0.05, W9, RM.paint);
    // three hopper bays under the body, each narrowing to its gate
    for (const zb of [-3.85, 0, 3.85]) {
      const a = 1.8, b = 0.38, y0 = 0.8, T = [[-w, yb, zb - a], [w, yb, zb - a], [w, yb, zb + a], [-w, yb, zb + a]], Bm = [[-0.5, y0, zb - b], [0.5, y0, zb - b], [0.5, y0, zb + b], [-0.5, y0, zb + b]];
      P0.quadOut(T[0], T[1], Bm[1], Bm[0], W8, RM.paint, [0, -0.6, -1]); P0.quadOut(T[2], T[3], Bm[3], Bm[2], W8, RM.paint, [0, -0.6, 1]);
      P0.quadOut(T[1], T[2], Bm[2], Bm[1], W9, RM.paint, [1, -0.4, 0]); P0.quadOut(T[3], T[0], Bm[0], Bm[3], W9, RM.paint, [-1, -0.4, 0]);
      _frtBX(X, -0.55, 0.55, y0 - 0.18, y0, zb - 0.45, zb + 0.45, dk, RM.metal);
    }
    _frtBX(X, -0.3, 0.3, 0.9, yb, -bl, bl, dk, RM.dark);
    for (const sz of [-1, 1]) { _frtBX(X, -1.45, 1.45, 1.1, 1.18, sz * bl, sz * (K.L / 2 - 0.5), grey, RM.metal); for (const sx of [-1, 1]) this.ladder(X, sx * w, sz * (bl - 0.15), sz * (bl - 0.65), 2.1, 4.1, lad); }
    this.truck(X, K.bc, 2, 0.46); this.truck(X, -K.bc, 2, 0.46);
    this.couplers(X, K.L);
    return { paint: P0.build(), fixed: X.build() };
  },
  mkFlat() {
    const K = FRT_KINDS.flat, P0 = new PBRBuilder(), X = new PBRBuilder(), bl = K.L / 2 - 0.4;
    const W1 = _c('#ffffff'), wood = _c('#4b3a2b'), dk = _c('#232427');
    _frtBX(X, -1.45, 1.45, 1.06, 1.22, -bl, bl, wood, RM.wood);
    for (const sx of [-1, 1]) { _frtBX(P0, sx * 1.36, sx * 1.47, 0.95, 1.22, -bl, bl, W1, RM.paint); _frtBX(P0, sx * 1.36, sx * 1.47, 0.6, 0.95, -4.4, 4.4, W1, RM.paint); }
    _frtBX(X, -0.26, 0.26, 0.68, 1.06, -bl, bl, dk, RM.dark);
    this.truck(X, K.bc, 2, 0.46); this.truck(X, -K.bc, 2, 0.46);
    this.couplers(X, K.L);
    return { paint: P0.build(), fixed: X.build() };
  },
  mkWell() {
    const K = FRT_KINDS.well, P0 = new PBRBuilder(), X = new PBRBuilder(), bl = 7.6;
    const W1 = _c('#ffffff'), W8 = _c('#cfcfcf'), dk = _c('#232427');
    for (const sx of [-1, 1]) _frtBX(P0, sx * 1.36, sx * 1.5, 0.42, 1.74, -bl, bl, W1, RM.paint);
    _frtBX(X, -1.36, 1.36, 0.42, 0.52, -bl, bl, dk, RM.dark);
    for (const sz of [-1, 1]) _frtBX(P0, -1.5, 1.5, 0.95, 1.36, sz * bl, sz * (K.L / 2 - 0.6), W8, RM.paint, true);
    this.truck(X, K.bc, 2, 0.46); this.truck(X, -K.bc, 2, 0.46);
    this.couplers(X, K.L);
    return { paint: P0.build(), fixed: X.build() };
  },
  // a shipping container (40 or 20 feet), corrugated, the doors at one end
  mkCtr(len) {
    const P0 = new PBRBuilder(), w = 1.22, h = 2.59, hl = len / 2, W1 = _c('#ffffff'), W9 = _c('#d8d8d8'), W7 = _c('#a9a9a9');
    P0.box(-w, w, 0, h, -hl, hl, W1, [0.65, 0.2], true);
    for (const sx of [-1, 1]) this.ribs(P0, sx * w, -hl + 0.35, hl - 0.35, 0.56, 0.12, h - 0.12, 0.09, W9, [0.65, 0.2]);
    for (const x of [-0.75, -0.3, 0.3, 0.75]) _frtBX(P0, x - 0.03, x + 0.03, 0.15, h - 0.15, hl, hl + 0.05, W7, RM.metal);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) _frtBX(P0, sx * (w - 0.12), sx * (w + 0.01), 0, h, sz * (hl - 0.12), sz * (hl + 0.01), W7, [0.65, 0.2]);
    return P0.build();
  },
  // the diesel: a wide-nose cab at the front, the long hood behind it, the walkways and their rails, three-axle
  // trucks either side of the fuel tank. In the railroad's cobalt blue with an orange band and nose
  mkLoco() {
    const K = FRT_KINDS.loco, X = new PBRBuilder(), L2 = K.L / 2;
    const blue = _c('#173a8c'), blueD = _c('#112b68'), org = _c('#f0a531'), dk = _c('#1e1f22'), grey = _c('#3a3c40'), rail = _c('#e8e4da'), glass = _c('#0d141b'), roofC = _c('#272a30');
    const fz0 = -L2 + 0.75, fz1 = L2 - 0.75;
    X.box(-1.56, 1.56, 1.32, 1.56, fz0, fz1, dk, RM.dark, true);
    for (const sx of [-1, 1]) _frtBX(X, sx * 1.56, sx * 1.585, 1.34, 1.54, fz0, fz1, org, RM.paint);
    for (const sz of [-1, 1]) { _frtBX(X, -1.5, 1.5, 0.35, 1.32, sz * fz1, sz * (L2 - 0.3), org, RM.paint); _frtBX(X, -1.52, 1.52, 1.0, 1.1, sz * (L2 - 0.3), sz * (L2 - 0.27), dk, RM.paint); }
    this.truck(X, K.bc, 3, 0.52); this.truck(X, -K.bc, 3, 0.52);
    X.box(-1.32, 1.32, 0.52, 1.32, -4.3, 4.3, dk, RM.dark, true);
    // the long hood, the radiators and fans at its back end, the exhaust, the dynamic brake
    X.box(-1.12, 1.12, 1.56, 4.28, -L2 + 1.1, 5.9, blue, RM.paint);
    X.box(-1.2, 1.2, 1.56, 4.38, -L2 + 1.0, -L2 + 4.6, blue, RM.paint);
    for (const sx of [-1, 1]) {
      _frtBX(X, sx * 1.2, sx * 1.215, 2.7, 4.2, -L2 + 1.3, -L2 + 4.3, dk, RM.metal);
      for (let z = -L2 + 5.2; z < 5.6; z += 1.25) _frtBX(X, sx * 1.12, sx * 1.128, 1.75, 4.1, z - 0.015, z + 0.015, blueD, RM.paint);
    }
    for (const z of [-L2 + 1.95, -L2 + 3.65]) X.cyl(0, z, 0.56, 0.56, 4.38, 4.43, dk, RM.metal, 12);
    X.box(-0.28, 0.28, 4.28, 4.64, 1.6, 2.5, dk, RM.dark);
    X.box(-1.16, 1.16, 4.28, 4.48, -2.4, 0.6, blueD, RM.paint);
    // the cab: windows, an orange band under them, the roof, the horn
    X.box(-1.56, 1.56, 1.56, 4.55, 5.9, 9.3, blue, RM.paint);
    X.box(-1.5, 1.5, 4.55, 4.7, 5.95, 9.25, roofC, RM.paint);
    for (const sx of [-1, 1]) {
      _frtBX(X, sx * 1.56, sx * 1.575, 2.5, 2.82, 5.9, 9.3, org, RM.paint);
      _frtBX(X, sx * 1.56, sx * 1.572, 3.15, 4.15, 6.3, 7.5, glass, [0.05, 0.6]);
      _frtBX(X, sx * 1.56, sx * 1.572, 3.15, 4.15, 7.7, 8.9, glass, [0.05, 0.6]);
    }
    X.box(-1.35, -0.1, 3.55, 4.35, 9.3, 9.32, glass, [0.05, 0.6]); X.box(0.1, 1.35, 3.55, 4.35, 9.3, 9.32, glass, [0.05, 0.6]);
    X.box(-1.12, 1.12, 3.4, 3.62, 5.85, 5.9, glass, [0.05, 0.6]);
    X.cyl(0.45, 8.3, 0.06, 0.06, 4.7, 4.92, dk, RM.metal, 6); X.box(0.15, 0.85, 4.88, 5.0, 8.2, 8.4, grey, RM.metal);
    // the nose: orange low down, blue above, the headlight's housing
    X.box(-1.5, 1.5, 1.56, 3.35, 9.3, 10.65, blue, RM.paint);
    X.box(-1.5, 1.5, 3.35, 3.5, 9.3, 10.3, blue, RM.paint);
    X.box(-1.505, 1.505, 1.56, 2.45, 10.0, 10.68, org, RM.paint);
    X.box(-0.42, 0.42, 2.7, 3.15, 10.65, 10.72, dk, RM.dark);
    _frtBX(X, -0.42, 0.42, 3.5, 3.9, -L2 + 1.0, -L2 + 1.06, dk, RM.dark);
    // walkway rails along both sides and across the ends; the steps at the corners
    for (const sx of [-1, 1]) {
      for (let z = -L2 + 1.2; z <= 5.7; z += 2.25) _frtBX(X, sx * 1.46, sx * 1.51, 1.56, 2.62, z - 0.025, z + 0.025, rail, RM.metal);
      _frtBX(X, sx * 1.455, sx * 1.515, 2.56, 2.63, -L2 + 1.2, 5.7, rail, RM.metal);
      _frtBX(X, sx * 1.455, sx * 1.515, 2.05, 2.1, -L2 + 1.2, 5.7, rail, RM.metal);
      for (const sz of [-1, 1]) for (let y = 0.55; y < 1.3; y += 0.36) _frtBX(X, sx * 1.15, sx * 1.52, y, y + 0.05, sz * (fz1 - 0.65), sz * (fz1 - 0.05), org, RM.metal);
    }
    _frtBX(X, -1.5, 1.5, 2.56, 2.63, -fz1 + 0.05, -fz1 + 0.11, rail, RM.metal);
    this.couplers(X, K.L);
    return { fixed: X.build() };
  },
  // the lettering down the long hood: the railroad's name and a coyote's head
  decalTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 80;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 1024, 80);
    g.fillStyle = '#f0a531';
    g.beginPath(); g.moveTo(14, 66); g.lineTo(30, 10); g.lineTo(44, 34); g.lineTo(60, 34); g.lineTo(74, 10); g.lineTo(86, 66); g.lineTo(50, 76); g.closePath(); g.fill();
    g.fillStyle = '#173a8c'; g.beginPath(); g.arc(38, 46, 4, 0, TAU); g.arc(62, 46, 4, 0, TAU); g.fill();
    g.fillStyle = '#ffffff'; g.font = '800 54px "Big Shoulders Display", Impact, Arial Black, sans-serif'; g.textBaseline = 'middle';
    g.fillText('COBALT & COYOTE', 112, 44, 880);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  },
  // ---- the meshes: one instanced mesh for each kind's paint and its fixed parts, the containers, the lamps ----
  makeStock() {
    const S = this.stock = {}, cap = { loco: 8, box: 90, tank: 90, hopper: 90, flat: 90, well: 90, ctr40: 160, ctr20: 100, decal: 8, lamp: 24 };
    const paintMat = this.paintMat = pbrMaterial({ key: 'frtPaint' }), fixedMat = this.fixedMat = pbrMaterial({ key: 'frtFixed' });
    // (each drawn only when some of it is in view: its bounds are worked out again whenever the cars move)
    const mk = (geo, mat, n, shadow = true) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, _frtC.setRGB(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.visible = false; m.castShadow = shadow; m.receiveShadow = true;
      scene.add(m); if (shadow && typeof Cascades !== 'undefined') Cascades.cap(m, 'mid');
      return m;
    };
    const G = { loco: this.mkLoco(), box: this.mkBox(), tank: this.mkTank(), hopper: this.mkHopper(), flat: this.mkFlat(), well: this.mkWell() };
    for (const k of Object.keys(G)) S[k] = { paint: G[k].paint ? mk(G[k].paint, paintMat, cap[k]) : null, fixed: mk(G[k].fixed, fixedMat, cap[k]), n: 0, cap: cap[k] };
    S.ctr40 = { paint: mk(this.mkCtr(12.19), paintMat, cap.ctr40), fixed: null, n: 0, cap: cap.ctr40 };
    S.ctr20 = { paint: mk(this.mkCtr(6.06), paintMat, cap.ctr20), fixed: null, n: 0, cap: cap.ctr20 };
    // the lettering on the engines
    const dg = new THREE.BufferGeometry(), L2 = FRT_KINDS.loco.L / 2, z0 = -L2 + 5.0, z1 = 4.9, y0 = 2.55, y1 = 3.55, x = 1.126;
    dg.setAttribute('position', new THREE.Float32BufferAttribute([x, y0, z1, x, y0, z0, x, y1, z0, x, y0, z1, x, y1, z0, x, y1, z1, -x, y0, z0, -x, y0, z1, -x, y1, z1, -x, y0, z0, -x, y1, z1, -x, y1, z0], 3));
    dg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    dg.computeVertexNormals();
    this.decalMat = new THREE.MeshStandardMaterial({ map: this.decalTex(), transparent: true, alphaTest: 0.4, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 });
    S.decal = { paint: null, fixed: mk(dg, this.decalMat, cap.decal, false), n: 0, cap: cap.decal };
    // the lamps: headlights, ditch lights, the red light on the last car (their colour each frame)
    this.lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    S.lamp = { paint: null, fixed: mk(new THREE.BoxGeometry(1, 1, 1), this.lampMat, cap.lamp, false), n: 0, cap: cap.lamp };
    S.lamp.fixed.receiveShadow = false;
    // the headlights' glow on the track ahead at night (as the cars' beams)
    this.beams = [0, 1, 2].map(() => { const b = new THREE.Mesh(Vehicles.beamGeo, Mats.carBeam); b.visible = false; b.scale.set(1.5, 1, 2.6); scene.add(b); return b; });
  },
  // a piece of the line's scenery: hidden whenever it's well out of reach of the camera (drawFrame)
  addS(o) {
    scene.add(o);
    const b = new THREE.Box3().setFromObject(o), sp = b.isEmpty() ? new THREE.Sphere(o.position.clone(), 10) : b.getBoundingSphere(new THREE.Sphere());
    (this.statics || (this.statics = [])).push({ o, c: sp.center, r: sp.radius });
    return o;
  },
  // ---- the track: ballast and sleepers out on the strip, rails set in concrete on the quay and through the port ----
  drawTrack() {
    const F = FREIGHT, CH = 180, chunks = new Map(), p = {}, q = {};
    const get = (s) => { const k = Math.floor(s / CH); let B = chunks.get(k); if (!B) chunks.set(k, B = new PBRBuilder()); return B; };
    const ballastC = _c('#8a857c'), ballastD = _c('#6f6a62'), tie = _c('#837b70'), railC = _c('#5e5955'), railTop = _c('#b9b4ae'), conc = _c('#a19c93'), groove = _c('#2a2826');
    const s0 = this.sPW - 34, s1 = this.sPE + 34;
    // the tracks: the main, the loop, the siding (the offset from the main as a function of s, and the range)
    const tracks = [[() => 0, s0, s1], [(s) => this.loopOff(s), this.sQz(F.loop.z0) + 0.5, this.sQz(F.loop.z1) - 0.5], [(s) => this.storeOff(s), this.sQz(F.store.z0) + 0.5, this.sQz(F.store.z1) + 1.0]];
    const zs = (z0, z1) => [this.sQz(z0) - 2, this.sQz(z1) + 2];
    const bends = [[this.sPW + (F.ne.x - F.portalW) - 2, this.sQ0 + 2], [this.sQ1 - 2, this.sB0 + 2], zs(F.loop.z0, F.loop.z0 + F.loop.ramp), zs(F.loop.z1 - F.loop.ramp, F.loop.z1), zs(F.store.z0, F.store.z0 + F.store.ramp)];
    const curveAt = (s) => bends.some(([a, b]) => s > a && s < b);
    const pt = (s, off, o) => { this.at(s, o); o.x += o.rx * off; o.z += o.rz * off; return o; };
    const Pt = (o, v, y) => [o.x + o.rx * v, y, o.z + o.rz * v];
    // ballast (a bank either side of the sleepers, down to the ground), and the concrete band under every track
    for (let s = s0; s < s1;) {
      const st = curveAt(s) ? 2 : 6, e = Math.min(s1, s + st), B = get((s + e) / 2), K = this.ballastK((s + e) / 2);
      this.at(s, p); this.at(e, q);
      const Ya = this.railY(s), Yb = this.railY(e), Ga = this.G[clamp(Math.round(s), 0, this.G.length - 1)], Gb = this.G[clamp(Math.round(e), 0, this.G.length - 1)];
      if (K > 0.02) {
        const ta = Ya - 0.22, tb = Yb - 0.22, wa = 1.9 + (ta - Ga) * 1.7, wb = 1.9 + (tb - Gb) * 1.7;
        B.quadOut(Pt(p, -1.9, ta), Pt(q, -1.9, tb), Pt(q, 1.9, tb), Pt(p, 1.9, ta), ballastC, [0.95, 0], [0, 1, 0]);
        for (const sd of [-1, 1]) B.quadOut(Pt(p, sd * 1.9, ta), Pt(q, sd * 1.9, tb), Pt(q, sd * wb, Gb - 0.04), Pt(p, sd * wa, Ga - 0.04), ballastD, [0.95, 0], [p.rx * sd, 0.6, p.rz * sd]);
      }
      if (K < 0.98) {
        let lo = -1.7, hi = 1.7;
        for (const [off, a, b] of tracks.slice(1)) if (s >= a && s <= b) { const o = off(s); lo = Math.min(lo, o - 1.7); hi = Math.max(hi, o + 1.7); }
        B.quadOut(Pt(p, lo, Ya - 0.016), Pt(q, lo, Yb - 0.016), Pt(q, hi, Yb - 0.016), Pt(p, hi, Ya - 0.016), conc, [0.9, 0], [0, 1, 0]);
      }
      s = e;
    }
    // sleepers on the ballast
    for (let s = this.sPW - 30; s < this.sQ0; s += 0.62) {
      if (this.ballastK(s) < 0.35) continue;
      this.at(s, p); const Y = this.railY(s);
      get(s).obox(p.x, p.z, 2.6, 0.26, Y - 0.37, Y - 0.16, p.h, tie, RM.conc);
    }
    // the rails: the head and web on the ballast, just the head and the groove beside it in the concrete
    for (const [off, a, b] of tracks) {
      for (let s = a; s < b;) {
        const st = curveAt(s) ? 2 : 4, e = Math.min(b, s + st), B = get((s + e) / 2), K = this.ballastK((s + e) / 2), Y = (this.railY(s) + this.railY(e)) / 2;
        for (const g of [-0.7175, 0.7175]) {
          pt(s, off(s) + g, p); pt(e, off(e) + g, q);
          const cx = (p.x + q.x) / 2, cz = (p.z + q.z) / 2, len = Math.hypot(q.x - p.x, q.z - p.z) + 0.03, h = Math.atan2(q.x - p.x, q.z - p.z);
          if (K > 0.3) B.obox(cx, cz, 0.075, len, Y - 0.17, Y - 0.012, h, railC, RM.metal);
          else { const sg = Math.sign(g); B.obox(cx - p.rx * sg * 0.075, cz - p.rz * sg * 0.075, 0.05, len, Y - 0.014, Y - 0.011, h, groove, RM.dark); }
          B.obox(cx, cz, 0.068, len, Y - 0.012, Y, h, railTop, [0.3, 0.9]);
        }
        s = e;
      }
    }
    // the buffer stop at the end of the siding
    { const b = this.bufferAt, B = get(this.sQz(F.store.z1)), Y = this.railY(this.sQz(F.store.z1));
      B.box(b.x - 1.45, b.x + 1.45, Y, Y + 1.15, b.z - 0.5, b.z + 0.5, _c('#c23a2a'), RM.paint);
      B.box(b.x - 1.0, b.x + 1.0, Y + 0.55, Y + 0.95, b.z - 0.9, b.z - 0.5, _c('#e6c12c'), RM.paint); }
    this.trackMat = pbrMaterial({ key: 'frtTrack' });
    for (const B of chunks.values()) { const m = new THREE.Mesh(B.build(), this.trackMat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); this.addS(m); }
  },
  // ---- the crossings: masts with the crossbucks, the lights and the bell; the gates; stop lines on the road ----
  drawCrossings() {
    const pole = new PBRBuilder(), grey = _c('#c4c6c8'), dk = _c('#202124'), white = _c('#f2f2ee');
    const bucks = new PBRBuilder(), lines = new PBRBuilder();
    this.lampOn = new THREE.MeshBasicMaterial({ color: 0xff2a14, toneMapped: false });
    this.lampOff = new THREE.MeshBasicMaterial({ color: 0x3a0806 });
    // the crossbuck's two boards (one word each): white with a black edge
    { const c = document.createElement('canvas'); c.width = 512; c.height = 144; const g = c.getContext('2d');
      for (const [i, w] of [[0, 'RAILROAD'], [1, 'CROSSING']]) {
        g.fillStyle = '#111'; g.fillRect(0, i * 72, 512, 72); g.fillStyle = '#f4f4f0'; g.fillRect(5, i * 72 + 5, 502, 62);
        g.fillStyle = '#111'; g.font = '800 40px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, 256, i * 72 + 38, 480);
      }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      this.buckMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, side: THREE.DoubleSide }); }
    for (const C of this.crossings) {
      const L = new PBRBuilder(), R = new PBRBuilder();
      for (const g of C.gates) {
        const y0 = CURB, nx = -g.hx, nz = -g.hz, bxx = -nz, bzz = nx, bh = Math.atan2(bxx, bzz);   // facing the traffic it stops; the bar's direction
        pole.cyl(g.mx, g.mz, 0.13, 0.11, y0, y0 + 4.55, grey, RM.metal, 8);
        pole.cyl(g.mx, g.mz, 0.32, 0.32, y0, y0 + 0.12, grey, RM.metal, 8);
        pole.cyl(g.mx, g.mz, 0.02, 0.26, y0 + 4.62, y0 + 4.86, dk, RM.metal, 10);
        pole.cyl(g.mx, g.mz, 0.26, 0.26, y0 + 4.55, y0 + 4.62, dk, RM.metal, 10);
        pole.obox(g.mx, g.mz, 0.1, 1.7, y0 + 2.85, y0 + 2.98, bh, dk, RM.metal);
        for (const sd of [-1, 1]) {
          const lx = g.mx + bxx * sd * 0.62, lz = g.mz + bzz * sd * 0.62;
          pole.obox(lx, lz, 0.42, 0.5, y0 + 2.62, y0 + 3.2, bh, dk, RM.dark);
          for (const f of [1, -1]) {
            const cx = lx + nx * f * 0.215, cz = lz + nz * f * 0.215, M = (sd > 0) === (f > 0) ? L : R, r = 0.17, yc = y0 + 2.91;
            for (let k = 0; k < 12; k++) { const a0 = k / 12 * TAU, a1 = (k + 1) / 12 * TAU; M.triOut([cx, yc, cz], [cx + bxx * Math.cos(a0) * r, yc + Math.sin(a0) * r, cz + bzz * Math.cos(a0) * r], [cx + bxx * Math.cos(a1) * r, yc + Math.sin(a1) * r, cz + bzz * Math.cos(a1) * r], white, [0, 0], [nx * f, 0, nz * f]); }
            pole.obox(cx + nx * f * 0.1, cz + nz * f * 0.1, 0.2, 0.44, y0 + 3.08, y0 + 3.12, bh, dk, RM.dark);
          }
        }
        // the crossbuck: two boards crossed, a face each way
        for (const [ang, v0, v1] of [[Math.PI / 4, 0.5, 1], [-Math.PI / 4, 0, 0.5]]) {
          const ca = Math.cos(ang) * 1.12, sa = Math.sin(ang) * 1.12, ha = Math.cos(ang) * 0.15, hb = Math.sin(ang) * 0.15, yc = y0 + 3.95;
          const A = (u, v, f) => [g.mx + bxx * u + nx * f, yc + v, g.mz + bzz * u + nz * f];
          for (const f of [0.16, -0.16]) bucks.quad(A(-ca + hb, -sa - ha, f), A(ca + hb, sa - ha, f), A(ca - hb, sa + ha, f), A(-ca - hb, -sa + ha, f), white, [0.5, 0], [0, v0], [1, v0], [1, v1], [0, v1]);
        }
        // the gate's machinery, and its arm on a pivot on the side toward the road
        pole.box(g.bx - 0.33, g.bx + 0.33, y0, y0 + 1.3, g.bz - 0.33, g.bz + 0.33, _c('#3a3d42'), RM.metal);
        const arm = new PBRBuilder(), len = g.len + 0.35;
        for (let u = 0, k = 0; u < len; u += 0.6, k++) arm.box(-0.05, 0.05, -0.06, 0.06, u, Math.min(len, u + 0.6), _c(k % 2 ? '#d22a1e' : '#f4f2ec'), RM.paint);
        arm.box(-0.09, 0.09, -0.12, 0.12, -0.9, 0, dk, RM.metal);
        for (const u of [len * 0.35, len * 0.7, len - 0.12]) arm.box(-0.07, 0.07, 0.06, 0.18, u - 0.07, u + 0.07, _c('#ff3b2a'), [0.3, 0]);
        const grp = new THREE.Group(), am = new THREE.Mesh(arm.build(), this.armMat || (this.armMat = pbrMaterial({ key: 'frtArm' })));
        am.castShadow = true; grp.add(am);
        grp.position.set(g.bx + g.ax * 0.42, y0 + 1.05, g.bz + g.az * 0.42); grp.rotation.order = 'YXZ'; grp.rotation.y = Math.atan2(g.ax, g.az); grp.rotation.x = -Math.PI / 2 * 0.97;
        this.addS(grp); g.arm = grp;
        // the stop line across the lane
        const s = g.stop + 0.35, rx = -g.hz, rz = g.hx, ox = C.m0x + g.hx * s, oz = C.m0z + g.hz * s;
        const Q = (a, b) => [ox + rx * a + g.hx * b, 0.012, oz + rz * a + g.hz * b];
        lines.quadOut(Q(0.2, -0.25), Q(0.2, 0.25), Q(HR - 0.4, 0.25), Q(HR - 0.4, -0.25), white, [0.8, 0], [0, 1, 0]);
      }
      const lm = (B) => { const m = new THREE.Mesh(B.build(), this.lampOff); this.addS(m); return m; };
      C.lampL = lm(L); C.lampR = lm(R);
    }
    const pm = new THREE.Mesh(pole.build(), pbrMaterial({ key: 'frtPole' })); pm.castShadow = true; pm.receiveShadow = true; this.addS(pm);
    this.addS(new THREE.Mesh(bucks.build(), this.buckMat));
    this.addS(new THREE.Mesh(lines.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  },
  // ---- the tunnel mouths: the knoll in the west, the covered cut in the east; dark linings a way in ----
  drawPortals() {
    const F = FREIGHT, conc = _c('#b9b2a5'), concD = _c('#8f887c'), wall = new PBRBuilder(), wallE = new PBRBuilder();
    // the knoll: a smooth mound of dry grass over the tunnel (and on over the sound wall behind)
    const knoll = (x0, x1, z0, z1, sx, sz) => {
      const Wd = x1 - x0, D = z1 - z0, geo = new THREE.PlaneGeometry(Wd, D, sx, sz).rotateX(-Math.PI / 2), pos = geo.attributes.position, col = [];
      const R = mulberry32(2190 + sx);
      for (let i = 0; i < pos.count; i++) {
        const x = x0 + Wd / 2 + pos.getX(i), z = z0 + D / 2 + pos.getZ(i), h = this.hillH(x1 <= F.portalW ? Math.min(x, F.portalW - 0.01) : x, z);
        pos.setY(i, CURB + h - 0.06);
        const k = clamp(h / 14, 0, 1), n = R() * 0.08;
        col.push(0.42 + 0.18 * k + n, 0.42 + 0.08 * k + n, 0.22 + n * 0.5);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, this.knollMat || (this.knollMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 })));
      m.position.set(x0 + Wd / 2, 0, z0 + D / 2); m.castShadow = true; m.receiveShadow = true; this.addS(m);
    };
    knoll(1428, F.portalW, -100, -12, 54, 29);
    knoll(F.portalW, 1642, -100, -60.5, 17, 13);
    // the west headwall, following the hill's face, open over the track up to the tunnel's top
    const top = 7.3 + CURB, tz0 = F.stripZ - 3.4, tz1 = F.stripZ + 3.4;
    for (let z = -58.5; z < -14; z += 1.5) {
      const z1 = Math.min(z + 1.5, -14), h = CURB + Math.max(this.hillH(F.portalW - 0.05, z), this.hillH(F.portalW - 0.05, z1)) + 0.5;
      if (h < CURB + 0.7) continue;
      if (z1 <= tz0 || z >= tz1) wall.box(F.portalW, F.portalW + 1.2, CURB, h, z, z1, conc, RM.conc);
      else if (h > top) wall.box(F.portalW, F.portalW + 1.2, top, h, Math.max(z, tz0), Math.min(z1, tz1), conc, RM.conc);
    }
    wall.box(F.portalW + 1.2, F.portalW + 1.5, top, top + 0.5, tz0 - 0.6, tz1 + 0.6, concD, RM.conc);
    // the east cut: retaining walls, the earth over it, the headwall with the railroad's name
    { const [w0, w1] = this.wedgeZ, e0 = F.bandZ - 3.4, e1 = F.bandZ + 3.4, xe = F.portalE;
      for (let x = 2572; x < xe; x += 2) {
        const ha = CURB + this.wedgeTop(x), hb = CURB + this.wedgeTop(x + 2);
        for (const [z, n] of [[w0, -1], [w1, 1]]) wallE.quadOut([x, CURB, z], [x + 2, CURB, z], [x + 2, hb, z], [x, ha, z], conc, RM.conc, [0, 0, n]);
        wallE.quadOut([x, ha + 0.05, w0 + 0.3], [x + 2, hb + 0.05, w0 + 0.3], [x + 2, hb + 0.05, w1 - 0.3], [x, ha + 0.05, w1 - 0.3], _c('#7d7a45'), [0.95, 0], [0, 1, 0]);
        if (hb > CURB + 1) for (const z of [w0, w1 - 0.3]) wallE.box(x, x + 2, Math.min(ha, hb), Math.max(ha, hb) + 0.3, z, z + 0.3, concD, RM.conc);
      }
      const hT = CURB + 8.6 + 0.6;
      wallE.box(xe, xe + 1.2, CURB, hT, w0 - 1, e0, conc, RM.conc); wallE.box(xe, xe + 1.2, CURB, hT, e1, w1 + 1, conc, RM.conc);
      wallE.box(xe, xe + 1.2, top, hT, e0, e1, conc, RM.conc);
      wallE.box(xe + 1.2, xe + 1.5, top, top + 0.5, e0 - 0.6, e1 + 0.6, concD, RM.conc);
      const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d');
      g.fillStyle = '#173a8c'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#f0a531'; g.fillRect(0, 54, 512, 10);
      g.fillStyle = '#fff'; g.font = '800 40px "Big Shoulders Display", Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COBALT & COYOTE RAILROAD', 256, 29, 490);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
      sign.position.set(xe + 1.53, top + 1.4, F.bandZ); sign.rotation.y = Math.PI / 2; this.addS(sign);
    }
    // inside: dark walls and roof for the first stretch, then black
    for (const [x0, x1, zc, endX, nx] of [[F.portalW - 34, F.portalW, F.stripZ, F.portalW - 34, 1], [F.portalE - 34, F.portalE, F.bandZ, F.portalE - 34, 1]]) {
      const inner = new PBRBuilder();
      for (const z of [zc - 3.45, zc + 3.45]) inner.quadOut([x0, CURB - 0.1, z], [x1, CURB - 0.1, z], [x1, top, z], [x0, top, z], _c('#2a2826'), [0.9, 0], [0, 0, z < zc ? 1 : -1]);
      inner.quadOut([x0, top, zc - 3.45], [x1, top, zc - 3.45], [x1, top, zc + 3.45], [x0, top, zc + 3.45], _c('#1d1c1a'), [0.9, 0], [0, -1, 0]);
      inner.quadOut([endX, CURB - 0.1, zc - 3.45], [endX, CURB - 0.1, zc + 3.45], [endX, top, zc + 3.45], [endX, top, zc - 3.45], _c('#050505'), [1, 0], [nx, 0, 0]);
      this.addS(new THREE.Mesh(inner.build(), this.innerMat || (this.innerMat = new THREE.MeshBasicMaterial({ vertexColors: true }))));
    }
    this.wallMat = pbrMaterial({ key: 'frtWall' });
    for (const B of [wall, wallE]) { const wm = new THREE.Mesh(B.build(), this.wallMat); wm.castShadow = true; wm.receiveShadow = true; this.addS(wm); }
  },
  // on the map: the line, the loop and the siding (out of the tunnels)
  drawMap(g) {
    if (!this.path.length) return;
    const F = FREIGHT, p = {};
    const line = (off, a, b) => { g.beginPath(); for (let s = a, k = 0; s <= b + 0.01; s += 6, k++) { this.at(Math.min(s, b), p); const o = off(Math.min(s, b)); const x = p.x + p.rx * o, z = p.z + p.rz * o; k ? g.lineTo(x, z) : g.moveTo(x, z); } g.stroke(); };
    const all = (w, col, dash) => {
      g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'round'; g.setLineDash(dash || []);
      line(() => 0, this.sPW, this.sPE);
      line((s) => this.loopOff(s), this.sQz(F.loop.z0), this.sQz(F.loop.z1));
      line((s) => this.storeOff(s), this.sQz(F.store.z0), this.sQz(F.store.z1));
    };
    all(5, '#4a3f35'); all(3.2, '#c9b48e', [2, 3]);
    g.setLineDash([]);
  },
});

// ================= the trains, the crossings, riding and driving =================
const _frtPa = {}, _frtPb = {}, _frtM2 = new THREE.Matrix4(), _frtT = new THREE.Matrix4(), _frtW = new THREE.Color(1, 1, 1);
Object.assign(Freight, {
  // ---- the cars ----
  pickCar(R, k) {
    const K = FRT_KINDS[k], pk = (a) => a[Math.floor(R() * a.length)];
    const c = { k, L: K.L, W: K.W, H: K.H, bc: K.bc, col: new THREE.Color(pk(FRT_PAINT[k] || ['#ffffff'])), ctrs: [], x: 0, y: 0, z: 0, h: 0, pitch: 0, sc: 0, vis: false };
    const ctr = (big, lz, ly) => c.ctrs.push({ big, lz, ly, col: new THREE.Color(pk(FRT_PAINT.ctr)) });
    if (k === 'flat') { const v = R(); if (v < 0.5) ctr(true, 0, 1.22); else if (v < 0.85) { ctr(false, -3.12, 1.22); ctr(false, 3.12, 1.22); } }
    if (k === 'well') { ctr(true, 0, 0.52); if (R() < 0.75) ctr(true, 0, 3.12); }
    return c;
  },
  pickKind(R) {
    const W = [['box', 0.26], ['tank', 0.2], ['hopper', 0.2], ['flat', 0.14], ['well', 0.2]];
    let r = R(), j = 0; while (j < W.length - 1 && (r -= W[j][1]) > 0) j++;
    return W[j][0];
  },
  // a train's string of cars: one or two engines, then 8 to 20 cars in runs of a kind, no longer than the loop takes
  consist(R, kinds) {
    const cars = [];
    if (kinds) for (const k of kinds) cars.push(this.pickCar(R, k));
    else {
      const nl = R() < 0.4 ? 2 : 1;
      for (let i = 0; i < nl; i++) cars.push(this.pickCar(R, 'loco'));
      const n = FREIGHT.cars[0] + Math.floor(R() * (FREIGHT.cars[1] - FREIGHT.cars[0] + 1));
      let k = null, run = 0;
      for (let i = 0; i < n; i++) { if (run <= 0) { k = this.pickKind(R); run = 1 + Math.floor(R() * 5); } cars.push(this.pickCar(R, k)); run--; }
      let len = 0; for (const c of cars) len += c.L;
      while (len > 400 && cars.length > nl + FREIGHT.cars[0]) len -= cars.pop().L;
    }
    let o = 0; for (const c of cars) { c.o = o + c.L / 2; o += c.L; }
    return { cars, len: o };
  },
  newTrain(id, dir, R, kinds) {
    const C = this.consist(R, kinds);
    return { id, dir, s: 0, v: 0, cars: C.cars, len: C.len, ph: 'run', t: 0, res: { W: false, E: false }, horned: new Set(), xed: new Set(), hp: null, hornOn: false, ditch: 0,
      obs: null, obsT: 0, creep: false, emergOn: false, driver: 'crew', crewT: 0, notch: 0, waitFor: null, clackD: 0, snd: null };
  },
  lo(T) { return Math.min(T.s, T.s - T.dir * T.len); },
  hi(T) { return Math.max(T.s, T.s - T.dir * T.len); },
  // the cars at rest in the yard, on the siding from the buffer stop northward (solid where they stand)
  yard() {
    const R = mulberry32(2191), F = FREIGHT, out = this.stored = [];
    let z = F.store.z1 - 1.8;
    for (;;) {
      const c = this.pickCar(R, this.pickKind(R));
      if (z - c.L < 95) break;
      this.poseAt(c, this.sQz(z - c.L / 2), 1, (s) => this.storeOff(s)); c.vis = true; c.store = true;
      out.push(c);
      City.boxes.push({ x0: c.x - c.W / 2, x1: c.x + c.W / 2, z0: c.z - c.L / 2 + 0.4, z1: c.z + c.L / 2 - 0.4, h: c.y + c.H, kind: 'solid' });
      z -= c.L + 0.05;
      if (R() < 0.12) z -= 8 + R() * 16;
    }
  },
  // a car's pose: its two trucks on the track (off: how far across from the main), the body between them
  poseAt(c, sc, dir, off) {
    const sa = sc + dir * c.bc, sb = sc - dir * c.bc, pa = this.at(sa, _frtPa), pb = this.at(sb, _frtPb), oa = off(sa), ob = off(sb);
    const xa = pa.x + pa.rx * oa, za = pa.z + pa.rz * oa, xb = pb.x + pb.rx * ob, zb = pb.z + pb.rz * ob, ya = this.railY(sa), yb = this.railY(sb);
    c.x = (xa + xb) / 2; c.z = (za + zb) / 2; c.y = (ya + yb) / 2; c.h = Math.atan2(xa - xb, za - zb); c.pitch = -Math.atan2(ya - yb, 2 * c.bc); c.sc = sc;
  },
  poseTrain(T) {
    const lane = T.dir < 0 ? (s) => this.loopOff(s) : () => 0, D = FREIGHT.dark;
    for (const c of T.cars) {
      const sc = T.s - T.dir * c.o;
      c.vis = T.ph !== 'wait' && sc > this.sPW - D && sc < this.sPE + D;
      if (c.vis) this.poseAt(c, sc, T.dir, lane); else c.sc = sc;
    }
  },
  // where a spot on a car (x across, y up, z along it) is in the world
  worldOf(c, lx, ly, lz) { const sh = Math.sin(c.h), ch = Math.cos(c.h); return [c.x + lx * ch + lz * sh, c.y + ly, c.z - lx * sh + lz * ch]; },

  // ---- running them ----
  zones() {
    if (this._z) return this._z;
    const F = FREIGHT, V = F.v, neS = this.sPW + (F.ne.x - F.portalW);
    return (this._z = [[-1e9, this.sPW - 120, 18], [neS, this.sQ0, V.ne], [this.sQ0, this.sQ1, V.quay], [this.sQ1, this.sB0, V.turn], [this.sB0, this.sPE, V.port], [this.sPE, 1e9, 10]]);
  },
  // the fastest the whole train may go now: each limit it's in, and each one ahead it must be down to by then
  limit(T) {
    const lo = this.lo(T), hi = this.hi(T), br = FREIGHT.brake;
    let v = FREIGHT.v.line;
    for (const [a, b, vz] of this.zones()) {
      if (b > lo && a < hi) { v = Math.min(v, vz); continue; }
      const d = T.dir > 0 ? a - T.s : T.s - b;
      if (d > 0) v = Math.min(v, Math.sqrt(vz * vz + 2 * br * d));
    }
    return v;
  },
  // the single track at each end: W (the west end to the loop's north end), E (the loop's south end to the east end)
  blockFree(k, me) {
    const a = k === 'W' ? -1e9 : this.fB - 1, b = k === 'W' ? this.fA + 1 : 1e9;
    for (const O of this.trains) { if (O === me) continue; if (O.res[k]) return false; if (!O.parked && this.hi(O) > a && this.lo(O) < b) return false; }
    return true;
  },
  laneAt(T, s) { return T.dir < 0 ? this.loopOff(s) : 0; },
  // the nearest point ahead where another train is on the same track (Infinity: none)
  trainAhead(T) {
    let best = Infinity;
    for (const O of this.trains) {
      if (O === T || O.ph === 'wait' && (O.s < this.sPW - 200 || O.s > this.sPE + 200)) continue;
      const lo = this.lo(O), hi = this.hi(O), n = Math.ceil((hi - lo) / 5);
      for (let i = 0; i <= n; i++) {
        const sc = T.dir > 0 ? Math.min(hi, lo + i * 5) : Math.max(lo, hi - i * 5), d = (sc - T.s) * T.dir;
        if (d < -0.5 || d > best) continue;
        if (Math.abs(this.laneAt(T, sc) - this.laneAt(O, sc)) < 3.4) { best = Math.max(0, d); break; }
      }
    }
    return best;
  },
  // a vehicle stopped on the line ahead, within the engineer's sight: how far to its near side
  vehicleAhead(T) {
    let best = null;
    for (const o of Vehicles.list) {
      if (o.removed || o.t.air || o.t.boat || (o.speed > 2 && !o.dead)) continue;
      const q = this.project(o.cx, o.cz);
      if (!q) continue;
      const dist = (q.s - T.s) * T.dir;
      if (dist < -3 || dist > FREIGHT.sight + 10 || Math.abs(o.y - this.railY(q.s)) > 3) continue;
      const rel = o.h - this.at(q.s, _frtPa).h, ext = Math.abs(Math.cos(rel)) * o.t.Wd / 2 + Math.abs(Math.sin(rel)) * o.t.L / 2;
      if (Math.abs(q.d - this.laneAt(T, q.s)) > FREIGHT.half + ext + 0.3) continue;
      const d = dist - (Math.abs(Math.sin(rel)) * o.t.Wd / 2 + Math.abs(Math.cos(rel)) * o.t.L / 2);
      if (d < FREIGHT.sight && (!best || d < best.d)) best = { o, d };
    }
    return best;
  },
  drive(T, dt) {
    const F = FREIGHT;
    if (T.ph === 'wait') { T.v = 0; T.notch = 0.2; if ((T.t -= dt) <= 0) this.turn(T); return; }
    const dir = T.dir, head = T.s, tail = head - dir * T.len, stopAt = (d, a = F.brake) => Math.sqrt(2 * a * Math.max(0, d));
    if (dir > 0 && T.res.W && tail > this.fA + 1) T.res.W = false;
    if (dir < 0 && T.res.E && tail < this.fB - 1) T.res.E = false;
    const dEnd = ((dir > 0 ? this.L : 0) - head) * dir;
    let vmax;
    T.waitFor = null;
    if (T.driver === 'player') {
      // you drive: W opens the throttle, S brakes; the signals stop you at the tunnels
      const inp = Input.state, lim = dir > 0 ? this.sPE + 6 - head : head - (this.sPW - 6);
      T.notch = inp.moveY > 0.3 ? 1 : 0;
      vmax = inp.moveY > 0.3 ? 25 : inp.moveY < -0.3 ? 0 : T.v - 0.05 * dt;
      if (T.v > stopAt(lim, 1.3) + 0.2 && !T.sigT) { T.sigT = 1; HUD.toast('The signal at the tunnel is red: the brakes go on by themselves'); }
      vmax = Math.min(vmax, stopAt(lim, 1.3));
      const ta = this.trainAhead(T);
      if (ta < 0.8 && T.v > 0.5) { Audio.hit(1, T.cars[0].x, T.cars[0].z); FX.shake = Math.max(FX.shake, 0.7); T.v = 0; HUD.toast('Crunch: you ran into the other train'); }
      if (ta < 0.8) vmax = 0;
      const a = inp.moveY > 0.3 ? 0.55 : 0, br = inp.moveY < -0.3 ? 1.1 : 1.3;
      if (T.v < vmax) T.v = Math.min(vmax, T.v + a * dt); else T.v = Math.max(vmax, T.v - br * dt);
      T.emergOn = false; T.obs = null;
      T.s += dir * T.v * dt;
      return;
    }
    T.sigT = 0;
    vmax = Math.min(this.limit(T), stopAt(dEnd - 0.3));
    if (T.driver === 'none') vmax = 0;
    if (dir > 0 && !T.res.E && head > this.fB - 450) { if (this.blockFree('E', T)) T.res.E = true; else { vmax = Math.min(vmax, stopAt(this.fB - 6 - head)); T.waitFor = 'E'; } }
    if (dir < 0 && !T.res.W && head < this.fA + 450) { if (this.blockFree('W', T)) T.res.W = true; else { vmax = Math.min(vmax, stopAt(head - this.fA - 6)); T.waitFor = 'W'; } }
    const ta = this.trainAhead(T); if (ta < 700) vmax = Math.min(vmax, stopAt(ta - 25));
    // a car on the line: the engineer brakes (as hard as it takes, if he must), sounds the horn, and waits; after
    // a while he eases forward and shoves it off
    const ob = T.obs = this.vehicleAhead(T);
    T.clearT = ob ? 0 : (T.clearT || 0) + dt;
    // (shoving: at a walk until the line's been clear a few seconds)
    if (T.creep) { vmax = Math.min(vmax, ob && ob.d < -1.2 ? 0 : 1.2); if (ob && ob.d < 2.2 && T.cars[0].vis) this.shove(ob.o, T.cars[0], T.v, dt); if (T.clearT > 4) { T.creep = false; T.obsT = 0; } }
    else if (ob) {
      const vs = stopAt(ob.d - 4.5, F.brake * 1.2), ve = stopAt(ob.d - 4.5, F.emerg);
      if (!T.emergOn && T.v <= vs + 0.25) vmax = Math.min(vmax, vs);
      else { vmax = Math.min(vmax, ve); T.emergOn = true; }
      if (T.v < 0.2 && ob.d < 40) { T.obsT += dt; if (T.obsT > 15) { T.creep = true; if (Player.vehicle === ob.o) HUD.toast('The engineer gives up waiting and shoves your car off the line'); } }
    } else if (T.clearT > 4) T.obsT = 0;
    if (T.emergOn && (T.v < 0.2 || !ob)) T.emergOn = false;
    const br = T.emergOn ? F.emerg : F.brake * 1.25;
    if (T.v < vmax - 0.05) { T.v = Math.min(vmax, T.v + F.acc * dt); T.notch = 1; }
    else { T.v = Math.max(vmax, T.v - br * dt); T.notch = T.v > vmax + 0.01 ? 0 : 0.35; }
    T.squeal = T.emergOn && T.v > 1;
    T.s += dir * T.v * dt;
    if (dEnd < 1 && T.v < 0.3) { T.ph = 'wait'; T.v = 0; T.t = rand(FREIGHT.turn[0], FREIGHT.turn[1]); }
  },
  // in the tunnel at the end of the line: a new string of cars, back the other way
  turn(T, kinds) {
    const C = this.consist(Math.random, kinds);
    T.cars = C.cars; T.len = C.len; T.dir = -T.dir; T.v = 0; T.ph = 'run'; T.parked = false; T.horned.clear(); T.xed.clear(); T.hp = null; T.creep = false; T.obsT = 0; T.emergOn = false;
    T.s = T.dir < 0 ? this.L - T.len : T.len;
  },
  // (for the tests, and putting things right) a train placed at s heading dir at speed v, with its own cars if given;
  // its claims on the single track worked out again from where it is
  put(T, s, dir, v, kinds) {
    if (kinds) { const C = this.consist(Math.random, kinds); T.cars = C.cars; T.len = C.len; }
    T.s = s; T.dir = dir; T.v = v; T.ph = 'run'; T.parked = false; T.clearT = 9; T.horned.clear(); T.xed.clear(); T.hp = null; T.creep = false; T.obsT = 0; T.emergOn = false; T.driver = 'crew';
    const lo = this.lo(T), hi = this.hi(T);
    T.res.W = lo < this.fA + 1; T.res.E = hi > this.fB - 1;
    this.poseTrain(T);
    return T;
  },
  // out of the way: waiting in the tunnel at the far end, out of service (it holds no track)
  park(T, wait = 1e9) {
    T.dir = T.dir || 1; T.ph = 'wait'; T.parked = true; T.t = wait; T.v = 0; T.res.W = T.res.E = false;
    T.s = T.dir > 0 ? this.L : 0; T.cars.forEach(c => { c.vis = false; });
    return T;
  },
  // the two trains stuck facing each other for a long while (after you've driven one): put back where they start
  unstick(dt) {
    const stuck = this.trains.every(T => T.ph === 'run' && T.v < 0.05) && !this.ride && !this.drv;
    this.stuckT = stuck ? (this.stuckT || 0) + dt : 0;
    if (this.stuckT < 300) return;
    for (const T of this.trains) for (const c of T.cars) if (c.vis && d2(c.x, c.z, Player.x, Player.z) < 300 * 300) return;
    this.stuckT = 0;
    // (as at the start: one at each end, each about to turn and set off)
    this.trains.forEach((T, i) => { T.driver = 'crew'; T.dir = i ? 1 : -1; this.park(T, 20 + i * 30); T.res.W = i === 0; T.res.E = i === 1; });
  },

  // ---- the crossings: the warning, the gates, the bell; the traffic and the people wait ----
  crossingsTick(dt) {
    const ph = Math.floor(Game.time * 1.8) % 2, cam = camera.position;
    for (const C of this.crossings) {
      let on = false;
      for (const T of this.trains) {
        if (T.ph === 'wait') continue;
        const lo = this.lo(T), hi = this.hi(T);
        if (hi > C.s0 - 3 && lo < C.s1 + 3) {
          on = true;
          if (!T.xed.has(C.id) && hi > C.s0 && lo < C.s1) { T.xed.add(C.id); C.log.push({ ev: 'train', t: Game.time, gate: +C.gate.toFixed(2), flash: C.flashing, train: T.id }); }
          continue;
        }
        const dA = T.dir > 0 ? C.s0 - T.s : T.s - C.s1;
        if (dA < 0) continue;
        const moving = T.v > 0.3 || (!T.waitFor && !T.obs && T.driver === 'crew');
        if (dA < Math.max(T.v, moving ? 4 : 0) * FREIGHT.warn + 12) on = true;
      }
      if (on) {
        if (!C.on) { C.on = true; C.onT = 0; C.log.push({ ev: 'on', t: Game.time }); }
        C.onT += dt;
        if (C.onT > 4 && C.gate < 1) { C.gate = Math.min(1, C.gate + dt / 8); if (C.gate === 1) C.log.push({ ev: 'down', t: Game.time }); }
      } else {
        if (C.on) { C.on = false; C.log.push({ ev: 'off', t: Game.time }); }
        if (C.gate > 0) { C.gate = Math.max(0, C.gate - dt / 6); if (C.gate === 0) C.log.push({ ev: 'up', t: Game.time }); }
      }
      if (C.log.length > 30) C.log.splice(0, C.log.length - 30);
      C.flashing = C.on || C.gate > 0.03;
      if (C.lampL) { C.lampL.material = C.flashing && ph === 0 ? this.lampOn : this.lampOff; C.lampR.material = C.flashing && ph === 1 ? this.lampOn : this.lampOff; }
      for (const g of C.gates) if (g.arm) g.arm.rotation.x = -Math.PI / 2 * 0.97 * (1 - smooth01(C.gate));
      // the bell
      if (C.flashing) {
        C.bellT -= dt;
        if (C.bellT <= 0) {
          C.bellT = 0.46; C.rings = (C.rings || 0) + 1;
          const d = Math.hypot(C.x - cam.x, C.z - cam.z);
          if (Audio.ready && d < 260) { const v = 0.1 * (1 - d / 260) ** 2, t = Audio.ctx.currentTime; Audio.tone(t, 1340, 0.42, v, 'triangle'); Audio.tone(t, 3350, 0.2, v * 0.35, 'sine'); }
        }
        this.holdTraffic(C); this.holdPeds(C);
      }
    }
  },
  // the cars coming up to a crossing that's flashing stop at the line (not one too close to stop, before the gates
  // are down); the ones behind queue behind them
  holdTraffic(C) {
    const cells = Bins.carsBox(C.x - 60, C.z - 60, C.x + 60, C.z + 60, _frtCells);
    for (const cell of cells) for (const o of cell) {
      if (o.removed || o.dead || o.isPlayer || !o.ai || o.driver !== 'npc' || o.siren || o.y > 3) continue;
      const m = o.ai.mode; if (m !== 'traffic' && m !== 'route' && m !== 'patrol' && m !== 'leave') continue;
      const fx = Math.sin(o.h), fz = Math.cos(o.h);
      for (const g of C.gates) {
        if (fx * g.hx + fz * g.hz < 0.6) continue;
        const ex = o.x - C.m0x, ez = o.z - C.m0z, t = ex * g.hx + ez * g.hz, lat = -ex * g.hz + ez * g.hx;
        if (lat < 0.3 || lat > HR + 1) continue;
        const gap = g.stop - (t + o.t.mo + o.t.L / 2), sp = o.speed;
        if (gap < -0.5 || gap > 55) continue;
        if (gap < sp * sp / 16 - 0.5 && C.gate < 0.5) continue;
        if (gap < 2.5 + sp * sp / 12) { o.ai.hold = Math.max(o.ai.hold || 0, 0.3); o.frtHeld = Game.time; }
      }
    }
  },
  // the people walking up to it wait on the sidewalk
  holdPeds(C) {
    const cells = Bins.pedsBox(C.x - 16, C.z - 16, C.x + 16, C.z + 16, _frtPeds);
    for (const cell of cells) for (const p of cell) {
      if (p.removed || p.rag || p.remote || (p.tag && p.tag !== 'life')) continue;
      if (p.state !== 'walk' && !(p.frtWait && p.state === 'idle')) continue;
      const q = this.project(p.x, p.z);
      if (!q || Math.abs(q.d) < 2.0 || Math.abs(q.d) > 7.5) continue;
      const a = this.at(q.s, _frtPa), toward = -(Math.sin(p.h) * a.rx + Math.cos(p.h) * a.rz) * Math.sign(q.d);
      if (p.state === 'walk' && toward < 0.25) continue;
      p.state = 'idle'; p.timer = 0.5; p.frtWait = true;
    }
  },

  // a car in front of the engine c shoved off to one side (the side with room: never into the cars standing in the
  // yard, or a wall): knocked sideways, and slid across by the engine's nose however its tyres grip, turning
  shove(o, c, vt, dt) {
    const lx = Math.cos(c.h), lz = -Math.sin(c.h);
    if (!o.frtSide || Game.time - (o.frtSideT || -9) > 3) {
      const w0 = (o.cx - c.x) * lx + (o.cz - c.z) * lz, free = (s) => pointFree(o.cx + lx * s * 3.4, o.cz + lz * s * 3.4, 1.0);
      const pref = Math.abs(w0) > 0.15 ? Math.sign(w0) : (o.id % 2 ? 1 : -1);
      o.frtSide = free(pref) || !free(-pref) ? pref : -pref;
    }
    o.frtSideT = Game.time; o.asleep = false;
    const sg = o.frtSide, kick = Math.min(7, 1.2 + vt * 0.45), lat = (o.vx * lx + o.vz * lz) * sg;
    if (lat < kick) { o.vx += lx * sg * (kick - lat); o.vz += lz * sg * (kick - lat); }
    const nud = (0.9 + vt * 0.3) * dt; o.x += lx * sg * nud; o.z += lz * sg * nud; o.h += sg * 0.3 * dt;
    return sg;
  },
  // ---- solid: cars shoved aside and smashed, people knocked flying ----
  collide(T, dt) {
    const PL = Player, vt = T.v;
    for (let ci = 0; ci < T.cars.length; ci++) {
      const c = T.cars[ci];
      if (!c.vis || c.sc < this.sPW - 20 || c.sc > this.sPE + 20 || d2(c.x, c.z, PL.x, PL.z) > 350 * 350) continue;
      const fx = Math.sin(c.h), fz = Math.cos(c.h), lx = Math.cos(c.h), lz = -Math.sin(c.h), hl = c.L / 2 - 0.15, hw = c.W / 2, Vx = fx * vt, Vz = fz * vt, front = ci === 0;
      const cells = Bins.carsNear(c.x, c.z, hl + 4, _frtCells);
      for (const cell of cells) for (const o of cell) {
        if (o.removed || o.remote || o.t.air || o.t.boat || Math.abs(o.y - c.y) > 2.6) continue;
        const sh = Math.sin(o.h), ch = Math.cos(o.h);
        let best = 0, nx = 0, nz = 0, cpx = 0, cpz = 0, frontal = false;
        for (const off of o.cOff) {
          const px = o.x + sh * (o.t.mo + off), pz = o.z + ch * (o.t.mo + off), ex = px - c.x, ez = pz - c.z, u = ex * fx + ez * fz, w = ex * lx + ez * lz;
          const pu = hl + o.cr - Math.abs(u), pw = hw + o.cr - Math.abs(w);
          if (pu <= 0 || pw <= 0) continue;
          const atFront = front && u > hl - 0.8 && pu < pw, dep = atFront ? pu : pw;
          if (dep > best) { best = dep; frontal = atFront; if (atFront) { nx = fx; nz = fz; } else { const sg = w >= 0 ? 1 : -1; nx = lx * sg; nz = lz * sg; } cpx = px; cpz = pz; }
        }
        if (best <= 0) continue;
        o.x += nx * best; o.z += nz * best; o.asleep = false;
        const vn = (o.vx - Vx) * nx + (o.vz - Vz) * nz;
        // (bounced off the side; one in front of the engine is carried along at the engine's speed, no faster)
        if (vn < 0) { const e = frontal ? 1 : 1.25; o.vx -= vn * nx * e; o.vz -= vn * nz * e; }
        const imp = -vn;
        if (frontal && vt > 0.3) { const sg = this.shove(o, c, vt, dt); if (imp > 1) o.w = clamp(o.w + sg * Math.min(3, 0.4 + vt * 0.15), -6, 6); }
        if (imp > 1.2 && Game.time - (o.frtHitT ?? -9) > 0.6) {
          o.frtHitT = Game.time;
          o.damage(imp * imp * 16 + 40, null);
          o.dentAt(cpx - nx * o.cr, cpz - nz * o.cr, clamp(imp / 9, 0.25, 1), nx, nz);
          if (imp > 4) o.dentAt(cpx - nx * o.cr + lx, cpz - nz * o.cr + lz, clamp(imp / 12, 0.2, 1), nx, nz);
          FX.sparks(cpx, o.y + 0.6, cpz, Math.min(20, 4 + imp * 2)); Audio.hit(Math.min(1, 0.3 + imp / 8), cpx, cpz);
          if (o.isPlayer) FX.shake = Math.max(FX.shake, Math.min(0.9, imp / 10));
          this.hits.push({ v: o.id, type: o.type, imp: +imp.toFixed(1), front: frontal, t: Game.time, train: T.id });
          if (this.hits.length > 40) this.hits.shift();
        }
      }
      // people
      const pc = Bins.pedsNear(c.x, c.z, hl + 1.5, _frtPeds);
      for (const cell of pc) for (const p of cell) {
        if (p.removed || p.rag || p.remote || p.state === 'leavecar' || Math.abs(p.y - c.y) > 2.2) continue;
        const ex = p.x - c.x, ez = p.z - c.z, u = ex * fx + ez * fz, w = ex * lx + ez * lz, pu = hl + 0.3 - Math.abs(u), pw = hw + 0.3 - Math.abs(w);
        if (pu <= 0 || pw <= 0) continue;
        const sg = w >= 0 ? 1 : -1;
        if (vt > 1.5) {
          Body.ragdoll(p, Vx * 1.05 + lx * sg * 2.5, 1.2 + vt * 0.1, Vz * 1.05 + lz * sg * 2.5, 1);
          p.state = 'fly'; p.hp -= 60 + vt * 12; if (p.hp <= 0) p.ko = true;
          Audio.thud(p.x, p.z); Peds.scare(p.x, p.z, 25, 6);
          this.hits.push({ ped: true, t: Game.time, train: T.id });
        } else { p.x += lx * sg * pw; p.z += lz * sg * pw; }
      }
      // you, on foot: a moving train is the end of you
      if (!PL.vehicle && !PL.rag && PL.state !== 'act' && Math.abs(PL.y - c.y) < 2.4) {
        const ex = PL.x - c.x, ez = PL.z - c.z, u = ex * fx + ez * fz, w = ex * lx + ez * lz, pu = hl + 0.34 - Math.abs(u), pw = hw + 0.34 - Math.abs(w);
        if (pu > 0 && pw > 0) {
          const sg = w >= 0 ? 1 : -1;
          if (vt > 1.2) { PL.knock(Vx * 1.1 + lx * sg * 3, Vz * 1.1 + lz * sg * 3, 1.5 + vt * 0.1); this.playerHit = { t: Game.time, v: vt }; PL.hurt(vt > 4 ? 999 : 30 + vt * 10, 'train'); }
          else { PL.x += lx * sg * pw; PL.z += lz * sg * pw; }
        }
      }
    }
  },

  // ---- the horn: for each crossing two long, a short and a long held till the engine's on it; blasts for a car on
  // the line ----
  hornTick(T, dt) {
    if (T.ph === 'run' && T.driver === 'crew') for (const C of this.crossings) {
      if (T.horned.has(C.id)) continue;
      const dA = T.dir > 0 ? C.s0 - T.s : T.s - C.s1;
      if (dA < 0 || dA > Math.max(45, T.v * 16) || (T.v < 0.5 && dA > 25)) continue;
      T.horned.add(C.id); T.hp = { k: 'x', C, t: 0 };
      this.hornLog.push({ train: T.id, x: C.id, t: Game.time, d: +dA.toFixed(1), v: +T.v.toFixed(1) });
      if (this.hornLog.length > 40) this.hornLog.shift();
    }
    if (T.obs && T.driver === 'crew' && !T.creep && (!T.hp || T.hp.k !== 'alarm') && (T.v > 0.5 || T.obsT < 1)) { T.hp = { k: 'alarm', t: 0 }; this.hornLog.push({ train: T.id, alarm: true, t: Game.time, d: +T.obs.d.toFixed(1), v: +T.v.toFixed(1) }); }
    const H = T.hp;
    let on = false;
    if (H) {
      H.t += dt;
      if (H.k === 'x') {
        const seq = [1.6, 0.35, 1.6, 0.35, 0.6, 0.35];
        let t = H.t, i = 0; while (i < seq.length && t > seq[i]) { t -= seq[i]; i++; }
        if (i < seq.length) on = i % 2 === 0;
        else { const over = T.dir > 0 ? T.s > H.C.s0 : T.s < H.C.s1; on = !(over && t > 1.6) && t < 14; if (!on) T.hp = null; }
      } else { on = H.t % 1.6 < 1.15; if ((!T.obs && H.t > 2) || H.t > 25 || T.creep) T.hp = null; }
    }
    if (T.driver === 'player') on = !!Input.state.handbrake;   // (Space: the horn, when you're driving)
    T.hornOn = on && T.ph === 'run';
    if (T.hornOn) T.ditch = 10;
    T.ditch = Math.max(0, T.ditch - dt);
  },

  // ---- riding: a ladder, the end platform or the deck of a flatcar ----
  spots(c) {
    const hl = c.L / 2;
    switch (c.k) {
      case 'flat': return c.ctrs.length === 1 ? [[0, 1.24, hl - 0.95], [0, 1.24, -hl + 0.95]] : c.ctrs.length ? [[0, 1.24, hl - 0.75], [0, 1.24, -hl + 0.75]] : [[0, 1.24, 3], [0, 1.24, -3]];
      case 'well': return [[0, 1.38, hl - 1.3], [0, 1.38, -hl + 1.3]];
      case 'box': return [[1.9, 1.62, hl - 0.92], [-1.9, 1.62, hl - 0.92], [1.9, 1.62, -hl + 0.92], [-1.9, 1.62, -hl + 0.92]];
      case 'hopper': return [[0.95, 1.2, hl - 0.85], [-0.95, 1.2, hl - 0.85], [0.95, 1.2, -hl + 0.85], [-0.95, 1.2, -hl + 0.85]];
      case 'tank': return [[1.3, 1.52, 0], [-1.3, 1.52, 0]];
    }
    return [];
  },
  boardable() {
    const PL = Player;
    let best = null, bd = 3.3;
    for (const T of this.trains) {
      if (T.ph !== 'run' || T.v > FREIGHT.boardV) continue;
      for (const c of T.cars) {
        if (!c.vis || c.k === 'loco' || d2(c.x, c.z, PL.x, PL.z) > 16 * 16 || Math.abs(PL.y - c.y) > 2) continue;
        if (c.sc < this.sPW + 12 || c.sc > this.sPE - 12) continue;
        for (const sp of this.spots(c)) {
          const w = this.worldOf(c, sp[0] ? sp[0] + Math.sign(sp[0]) * 0.4 : (((PL.x - c.x) * Math.cos(c.h) - (PL.z - c.z) * Math.sin(c.h)) > 0 ? 1 : -1) * (c.W / 2 + 0.5), 0, sp[2]), d = Math.hypot(w[0] - PL.x, w[2] - PL.z);
          if (d < bd) { bd = d; best = { T, c, sp }; }
        }
      }
    }
    return best;
  },
  board(b) {
    const { T, c, sp } = b, PL = Player;
    const side = sp[0] ? Math.sign(sp[0]) : (((PL.x - c.x) * Math.cos(c.h) - (PL.z - c.z) * Math.sin(c.h)) > 0 ? 1 : -1);
    const R = { T, c, sp, side, lastH: c.h, t0: Game.time };
    const w = this.worldOf(c, sp[0], sp[1], sp[2]);
    const ok = Acts.start({
      name: 'Freight', smooth: true,
      steps: [{
        label: 'Riding', dur: 1e9, x: w[0], z: w[2], h: c.h, y: w[1], cam: c.h + side * (Math.PI / 2 + 0.55), pitch: 0.3, view: { dist: 9.5, ty: 1.0, side: 0 },
        enter: () => { R.lastH = c.h; this.keepOn(); },
        drive: (a) => { this.keepOn(); if (c.k === 'flat' || c.k === 'well') a.crouch = 0.4; return 0; },
        noSkip: () => Game.time - R.t0 < 0.8,
        prompt: (key) => `Riding a ${FRT_KINDS[c.k].name} · ${Math.round(T.v * 3.6)} km/h &nbsp; ${key('E')} Jump off`,
      }],
      done: () => this.jumpOff(),
      cancel: () => { this.ride = null; },
    });
    if (!ok) return false;
    this.ride = R;
    Audio.clank(w[0], w[2]);
    HUD.toast(T.v > 0.5 ? `You grab hold and swing aboard` : `You climb aboard`);
    Save.d.stats.freight = (Save.d.stats.freight || 0) + 1;
    return true;
  },
  keepOn() {
    const R = this.ride; if (!R) return;
    const c = R.c, w = this.worldOf(c, R.sp[0], R.sp[1], R.sp[2]), PL = Player;
    PL.x = w[0]; PL.y = w[1]; PL.z = w[2]; PL.vx = PL.vz = PL.vy = 0;
    PL.h = R.sp[0] ? c.h - Math.PI / 2 * Math.sign(R.sp[0]) : c.h;
    CameraRig.yaw += wrapAngle(c.h - R.lastH); R.lastH = c.h;
  },
  // off: down beside the car (rolling, and hurt, off a fast one)
  jumpOff() {
    const R = this.ride; this.ride = null;
    if (!R) return;
    const c = R.c, T = R.T, h = c.h;
    let spot = null;
    for (const sg of [R.side, -R.side]) { const w = this.worldOf(c, sg * (c.W / 2 + 1.4), 0, R.sp[2]); if (pointFree(w[0], w[2], 0.4)) { spot = { x: w[0], z: w[2], sg }; break; } }
    if (!spot) { const w = this.worldOf(c, R.side * (c.W / 2 + 1.4), 0, R.sp[2]); spot = { x: w[0], z: w[2], sg: R.side }; }
    Player.place(spot.x, spot.z, h);
    CameraRig.yaw = h + Math.PI; CameraRig.init = false;
    this.lastOff = { t: Game.time, v: T.v, x: spot.x, z: spot.z };
    if (T.v > 8) {
      const lx = Math.cos(h) * spot.sg, lz = -Math.sin(h) * spot.sg;
      Player.knock(Math.sin(h) * T.v * 0.55 + lx * 2, Math.cos(h) * T.v * 0.55 + lz * 2, 1.4);
      Player.hurt(Math.min(60, 8 + (T.v - 8) * 3.5), 'fall');
      HUD.toast(R.msg || 'You jump and hit the ground rolling');
    } else if (R.msg) HUD.toast(R.msg);
  },
  // ---- driving the engine: pull the engineer out of a stopped one ----
  cab() {
    const PL = Player;
    for (const T of this.trains) {
      const c = T.cars[0];
      if (!c || !c.vis || c.k !== 'loco' || T.driver !== 'crew' || T.v > 0.4 || T.ph !== 'run') continue;
      for (const sx of [-1, 1]) { const w = this.worldOf(c, sx * 2.3, 0, 7.6); if (Math.hypot(w[0] - PL.x, w[2] - PL.z) < 3.2 && Math.abs(PL.y - c.y) < 2) return { T, c, sx }; }
    }
    return null;
  },
  takeCab(k) {
    const { T, c, sx } = k, w = this.worldOf(c, sx * 2.0, 0, 7.6), lx = Math.cos(c.h) * sx, lz = -Math.sin(c.h) * sx;
    const ok = Acts.start({
      name: 'Locomotive', smooth: true,
      steps: [{
        label: 'Driving', dur: 1e9, x: c.x, z: c.z, h: c.h, y: c.y + 1.6, cam: c.h + Math.PI, pitch: 0.16, view: { dist: 17, ty: 3.6, side: 0 },
        enter: () => { this.keepCab(); },
        drive: () => { this.keepCab(); return 0; },
        noSkip: () => !this.drv || Game.time - this.drv.t0 < 1 || T.v > 3,
        prompt: (key) => `${FREIGHT.name} locomotive · ${Math.round(T.v * 3.6)} km/h &nbsp; ${key('W')} Throttle &nbsp; ${key('S')} Brake &nbsp; ${key('Space')} Horn${T.v <= 3 ? ` &nbsp; ${key('E')} Climb down` : ''}`,
      }],
      done: () => this.leaveCab(),
      cancel: () => this.leaveCab(true),
    });
    if (!ok) return false;
    this.drv = { T, c, sx, lastH: c.h, t0: Game.time };
    T.driver = 'player'; T.crewT = 0;
    // the engineer, pulled down out of the cab
    const p = Peds.spawnAt(w[0], w[2], { look: fillLook({ hat: 'cap', wealth: 0 }), h: c.h + Math.PI / 2 * sx, state: 'stand' });
    if (p) { p.knock(lx * 3, lz * 3, 1.2); this.engineer = p; }
    Police.crime('carjack', w[0], w[2]);
    HUD.toast('You haul the engineer out of the cab');
    return true;
  },
  keepCab() {
    const D = this.drv; if (!D) return;
    const c = D.c, w = this.worldOf(c, 0.75, 1.58, 7.6), PL = Player;
    PL.x = w[0]; PL.y = w[1]; PL.z = w[2]; PL.h = c.h; PL.vx = PL.vz = PL.vy = 0;
    CameraRig.yaw += wrapAngle(c.h - D.lastH); D.lastH = c.h;
  },
  leaveCab(gone) {
    const D = this.drv; this.drv = null;
    if (!D) return;
    D.T.driver = 'none'; D.T.crewT = 0;
    if (gone) return;
    const w = this.worldOf(D.c, D.sx * 2.5, 0, 7.6);
    Player.place(w[0], w[2], D.c.h); CameraRig.yaw = D.c.h + Math.PI; CameraRig.init = false;
    HUD.toast('You climb down from the cab');
  },
  promptE(key) {
    if (this.ride || this.drv || !this.built) return null;
    const PL = Player;
    if (PL.vehicle || PL.state !== 'foot') return null;
    if (this.cab()) return `${key('E')} Pull the engineer out of the cab`;
    const b = this.boardable();
    return b ? `${key('E')} Climb onto the ${FRT_KINDS[b.c.k].name}` : null;
  },
  interact() {
    if (this.ride || this.drv || !this.built) return false;
    const PL = Player;
    if (PL.vehicle || PL.state !== 'foot') return false;
    const k = this.cab(); if (k) return this.takeCab(k);
    const b = this.boardable(); if (b) return this.board(b);
    return false;
  },

  // ================= every frame =================
  init() {
    if (!this.laid || this.built) return;
    this.built = true;
    this.makeStock(); this.drawTrack(); this.drawCrossings(); this.drawPortals();
    for (const C of this.crossings) { C.log = []; C.bellT = 0; }
    // (the city's dressed now: the marks that kept things off the line go, so nothing ever stands on them)
    for (const b of this.marks || []) b.dead = true;
    // one eastbound out on the strip, one in the east tunnel about to come back (waiting at an end, a train is
    // pointing the way it came: it turns round as it sets off)
    const R = mulberry32(219), A = this.newTrain(0, 1, R), B = this.newTrain(1, 1, R);
    A.s = this.sPW + 520; A.v = 18; A.res.W = true;
    B.s = this.L; B.ph = 'wait'; B.t = 45; B.res.E = true;
    this.trains = [A, B];
    for (const T of this.trains) this.poseTrain(T);
  },
  update(dt) {
    if (!this.built || Game.state !== 'play') return;
    for (const T of this.trains) { this.drive(T, dt); this.poseTrain(T); this.hornTick(T, dt); }
    this.crossingsTick(dt);
    for (const T of this.trains) if (T.ph === 'run') this.collide(T, dt);
    // the crew back in a train you left, once you're well away
    for (const T of this.trains) if (T.driver === 'none') { T.crewT += dt; const c = T.cars[0]; if (T.crewT > 20 && T.v < 0.1 && (!c.vis || d2(c.x, c.z, Player.x, Player.z) > 40 * 40)) { T.driver = 'crew'; T.res.W = this.lo(T) < this.fA + 1; T.res.E = this.hi(T) > this.fB - 1; } }
    // riding: off before a tunnel, or if the car's gone
    const R = this.ride;
    if (R && !Acts.cur) this.ride = null;
    else if (R) {
      const c = R.c;
      if (!R.T.cars.includes(c) || !c.vis || (R.T.dir < 0 && c.sc < this.sPW + 10) || (R.T.dir > 0 && c.sc > this.sPE - 10)) { R.msg = 'You jump clear before the tunnel'; Acts.finish(true); }
    }
    if (this.drv && !Acts.cur) this.leaveCab(true);
    this.unstick(dt);
    this.drawFrame();
    this.sound(dt);
  },
  // the instances: every car in view, the cars in the yard, their loads and lamps; the beams ahead at night
  drawFrame() {
    const S = this.stock, cam = camera.position, n = Weather.lightsK(), far = FREIGHT.drawR * FREIGHT.drawR;
    for (const q of this.statics) q.o.visible = Math.hypot(q.c.x - cam.x, q.c.y - cam.y, q.c.z - cam.z) - q.r < FREIGHT.drawR;
    for (const k in S) S[k].n = 0;
    const add = (key, m, col) => {
      const s = S[key], i = s.n; if (i >= s.cap) return; s.n++;
      if (s.paint) { s.paint.setMatrixAt(i, m); s.paint.setColorAt(i, col || _frtW); }
      if (s.fixed) { s.fixed.setMatrixAt(i, m); s.fixed.setColorAt(i, s.paint ? _frtW : (col || _frtW)); }
    };
    const lamp = (m, x, y, z, sx, sy, col) => { _frtM2.copy(m).multiply(_frtT.makeTranslation(x, y, z)).multiply(_frtT.makeScale(sx, sy, 0.05)); add('lamp', _frtM2, col); };
    const car = (c) => {
      if (!c.vis || d2(c.x, c.z, cam.x, cam.z) > far) return null;
      _frtE.set(c.pitch, c.h, 0); _frtQ.setFromEuler(_frtE); _frtV.set(c.x, c.y, c.z); _frtM.compose(_frtV, _frtQ, _frtS);
      add(c.k, _frtM, c.col);
      if (c.k === 'loco') add('decal', _frtM);
      for (const q of c.ctrs) { _frtM2.copy(_frtM).multiply(_frtT.makeTranslation(0, q.ly, q.lz)); add(q.big ? 'ctr40' : 'ctr20', _frtM2, q.col); }
      return _frtM;
    };
    let bi = 0;
    for (const T of this.trains) {
      T.cars.forEach((c, i) => {
        const m = car(c);
        if (!m) return;
        if (i === 0 && c.k === 'loco') {
          const hl = 0.7 + 1.7 * n, fl = T.ditch > 0 ? Math.floor(Game.time * 3) % 2 : -1;
          lamp(m, 0, 2.93, 10.76, 0.62, 0.3, _frtC.setRGB(hl, hl * 0.93, hl * 0.74));
          for (const sd of [-1, 1]) { const k = fl < 0 || (fl === 0) === (sd < 0) ? 0.6 + 1.5 * n : 0.08; lamp(m, sd * 1.2, 1.05, 10.94, 0.22, 0.22, _frtC.setRGB(k, k * 0.95, k * 0.8)); }
          if (n > 0.05 && bi < this.beams.length) {
            const b = this.beams[bi++], s = c.sc + T.dir * (c.L / 2 + 15), p = this.at(s, _frtPa), off = this.laneAt(T, s);
            b.visible = true; b.position.set(p.x + p.rx * off, this.railY(s) + 0.05, p.z + p.rz * off); b.rotation.y = Math.atan2(p.fx * T.dir, p.fz * T.dir);
          }
        }
        if (i === T.cars.length - 1) { const k = Math.floor(Game.time * 1.2) % 2 ? 1.4 : 0.15; lamp(m, 0, 1.55, -c.L / 2 - 0.03, 0.18, 0.26, _frtC.setRGB(k, k * 0.08, k * 0.04)); }
      });
    }
    for (; bi < this.beams.length; bi++) this.beams[bi].visible = false;
    for (const c of this.stored) car(c);
    for (const k in S) for (const m of [S[k].paint, S[k].fixed]) {
      if (!m) continue;
      m.count = S[k].n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.visible = S[k].n > 0; if (S[k].n) m.computeBoundingSphere();
    }
  },
  // ---- the sounds: the engine's beat, the rumble and the wheels' clack over the joints, the horn, the brakes ----
  makeSnd() {
    const c = Audio.ctx, t = c.currentTime, out = Audio.sfx;
    const roll = c.createGain(); roll.gain.value = 0; roll.connect(out);
    const ns = c.createBufferSource(); ns.buffer = Audio.noiseBuf; ns.loop = true; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; ns.connect(lp); lp.connect(roll); ns.start(t, Math.random());
    const eng = c.createGain(); eng.gain.value = 0; eng.connect(out);
    const eo = c.createOscillator(); eo.type = 'sawtooth'; eo.frequency.value = 34; const ef = c.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 240; eo.connect(ef); ef.connect(eng); eo.start(t);
    const horn = c.createGain(); horn.gain.value = 0; const hf = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 2400; horn.connect(hf); hf.connect(out);
    for (const f of [311, 370, 440, 554]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.006); const g = c.createGain(); g.gain.value = 0.2; o.connect(g); g.connect(horn); o.start(t); }
    const sq = c.createGain(); sq.gain.value = 0; sq.connect(out);
    const sn = c.createBufferSource(); sn.buffer = Audio.noiseBuf; sn.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3300; bp.Q.value = 9; sn.connect(bp); bp.connect(sq); sn.start(t, Math.random());
    return { roll, eng, eo, horn, sq };
  },
  sound(dt) {
    if (!Audio.ready || !Audio.ctx) return;
    const t = Audio.ctx.currentTime, cam = camera.position;
    for (const T of this.trains) {
      const S = T.snd || (T.snd = this.makeSnd());
      let dm = Infinity, dl = Infinity;
      for (const c of T.cars) if (c.vis) { const d = Math.hypot(c.x - cam.x, c.y - cam.y, c.z - cam.z); if (d < dm) dm = d; }
      const lead = T.cars[0]; if (lead && lead.vis) dl = Math.hypot(lead.x - cam.x, lead.y - cam.y, lead.z - cam.z);
      if ((this.ride && this.ride.T === T) || (this.drv && this.drv.T === T)) dm = Math.min(dm, 3);
      if (this.drv && this.drv.T === T) dl = Math.min(dl, 3);
      const roll = clamp(1 - dm / 320, 0, 1) ** 2 * (0.1 + 0.9 * Math.min(1, T.v / 18));
      const eng = clamp(1 - dl / 380, 0, 1) ** 2 * (0.4 + 0.6 * T.notch);
      S.roll.gain.setTargetAtTime(roll * 0.22, t, 0.25);
      S.eng.gain.setTargetAtTime(T.ph === 'run' ? eng * 0.13 : 0, t, 0.3);
      S.eo.frequency.setTargetAtTime(30 + 24 * T.notch + T.v * 0.4, t, 0.6);
      S.horn.gain.setTargetAtTime(T.hornOn ? 0.24 * clamp(1 - dl / 900, 0, 1) ** 1.5 : 0, t, 0.04);
      S.sq.gain.setTargetAtTime(T.squeal ? 0.05 * clamp(1 - dm / 300, 0, 1) ** 2 : 0, t, 0.1);
      // the clack: each car's two trucks over a rail joint, da-dum ... da-dum
      if (roll > 0.01 && T.v > 1.2) {
        T.clackD += T.v * dt;
        if (T.clackD > 17) {
          T.clackD %= 17; T.clacks = (T.clacks || 0) + 1;
          for (const o of [0, 1.8, 12.2, 14.0]) Audio.noise(t + o / T.v, 0.05, 0.12 * roll, 'bandpass', 800 + Math.random() * 300, 1.6);
        }
      }
    }
  },
  blips() {
    const out = [];
    for (const T of this.trains) {
      const c = T.cars[0];
      if (!c || !c.vis || d2(c.x, c.z, Player.x, Player.z) > 500 * 500) continue;
      out.push({ x: c.x, z: c.z, glyph: '🚂', color: '#f0a531', small: true, name: `${FREIGHT.name} freight`, desc: `${T.cars.filter(q => q.k !== 'loco').length} cars, ${T.dir > 0 ? 'bound for the port' : 'heading out of town'} · ${Math.round(T.v * 3.6)} km/h` });
    }
    return out;
  },
});
