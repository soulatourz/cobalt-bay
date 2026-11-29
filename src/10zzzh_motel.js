// ============================================================
// V209: motel rooms. Three roadside motor inns in the cheaper parts of town (one on a Calder Flats shopping strip, one
// among the Ironworks' yards, one on another poor street), each on a free stretch of a block along a street, picked
// when the game starts from what's already there, so the rest of the city comes out the same. Each is a two-storey
// row of numbered rooms along an open walkway (a balcony rail upstairs, the stairs at the end, an ice machine and a
// soda machine against the end wall), the office at the other end with its night window, OFFICE over the door and the
// clerk behind the counter, a tall sign by the road with the inn's name, its emblem and VACANCY in neon, a little
// parking lot in front with a couple of old cars in it. At night the neon, the door lamps and the office are lit
// (glowing materials and additive sprites only).
// Rent at the office window: a night ($60) or a week ($300), saved; a rented room shows on the map like a safehouse.
// At your door: sleep (as at home: time passes, health back, the game saved), change clothes (your outfits), or, with
// one or two bars and nobody watching, duck in and lie low till they give up. Seen going in, or three bars or more,
// and they're at the door.
// ============================================================
const MOTELS = {
  night: 60, week: 300, checkout: 11,
  // the layout, in metres along the street (u) and in from the sidewalk (v): the stairs, the rooms, the office
  rw: 3.8, s0: 5.2, offW: 7.0, depth: 24, walk: [14, 16], rooms: [16, 23.5], fh: 3.0, top: 6.1,
  lowT: 5, near: 170, far: 260,
  defs: [
    { id: 'starlite', name: 'Starlite Motor Inn', line1: 'Starlite', line2: 'MOTOR INN', wall: '#ece4d2', trim: '#2b7f86', door: '#c4432f', roof: '#6e3f2c', face: '#1d4e5a', paint: '#ff6a5a', neon: '#ff3d6e', neon2: '#46e3ff', motif: 'star' },
    { id: 'drift', name: 'Driftwood Motor Lodge', line1: 'Driftwood', line2: 'MOTOR LODGE', wall: '#eedfae', trim: '#7e4524', door: '#c9702a', roof: '#553626', face: '#3a2418', paint: '#ffb43a', neon: '#ffae2a', neon2: '#ff4a3a', motif: 'wave' },
    { id: 'palm', name: 'Palm Court Motel', line1: 'Palm Court', line2: 'MOTEL', wall: '#efc8b2', trim: '#23867a', door: '#1d6a86', roof: '#2f5a4e', face: '#f2e8d4', paint: '#1d7a6a', neon: '#3dffb0', neon2: '#ff6ec7', motif: 'palm' },
  ],
};
const Motels = {
  list: [], ready: false, t: 0, kLast: -1, mats: null, lit: null, _cand: [],
  S() { return Save.d.motels || (Save.d.motels = { rooms: {}, nights: 0, low: 0 }); },
  now() { return (Save.d.day || 0) * 24 + Time.hour; },
  width(n) { const C = MOTELS; return C.s0 + n * C.rw + 0.2 + C.offW + 0.3; },
  // a local spot (u along the street, v in from it) in the world
  W(M, u, v) { const F = M.F || M; return [F.ox + F.tx * u + F.nx * v, F.oz + F.tz * u + F.nz * v]; },
  aabb(F, u0, u1, v0, v1) { const ax = F.ox + F.tx * u0 + F.nx * v0, az = F.oz + F.tz * u0 + F.nz * v0, bx = F.ox + F.tx * u1 + F.nx * v1, bz = F.oz + F.tz * u1 + F.nz * v1; return { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) }; },
  init() {
    const sites = this.findSites();
    this.mats = this.makeMats();
    sites.forEach((s, i) => {
      const M = Object.assign(s, MOTELS.defs[i], { i, cars: [], clerk: null, sprites: [], pools: [] });
      this.layout(M); this.draw(M); this.list.push(M);
    });
    // (the room you're in, its window lit from inside)
    const lm = this.lit = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.06), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f0b060').multiplyScalar(1.05), toneMapped: true }));
    lm.visible = false; scene.add(lm);
    // (the grass's mask of what's paved is made the first time it's needed: again, with the lots in it)
    if (typeof Grass !== 'undefined' && Grass.cs) { Grass.cs = null; Grass.cx = 1e9; }
    this.ready = true;
  },
  // ---------- where: a free stretch of a block in a cheap district, along a street ----------
  findSites() {
    const rank = { L: 0, I: 1, K: 2 }, taken = new Set(), cands = [];
    const key = (x, z) => Math.floor(x / P) + ',' + Math.floor(z / P);
    // (yards somebody already has: the impound, fight night, the karts, the thrill park, the mini golf, the depots)
    if (typeof IMPOUND !== 'undefined' && IMPOUND.lot) taken.add(IMPOUND.lot.bi + ',' + IMPOUND.lot.bj);
    if (typeof FightNight !== 'undefined' && FightNight.site) taken.add(key(FightNight.site.x, FightNight.site.z));
    for (const S of [typeof Karting !== 'undefined' && Karting.site, typeof Thrill !== 'undefined' && Thrill.site, typeof MiniGolf !== 'undefined' && MiniGolf.site]) if (S && S.bi !== undefined) taken.add(S.bi + ',' + S.bj);
    if (typeof CityJobs !== 'undefined' && CityJobs.depots) for (const D of CityJobs.depots) for (const s of D.spots) taken.add(key(s.x, s.z));
    for (const st of [...(City.stations || []), ...(City.driveThrus || []), ...(City.markets || [])]) if (st.bi !== undefined) taken.add(st.bi + ',' + st.bj);
    for (const B of City.blocks) {
      if (B.cells || rank[B.d] === undefined || taken.has(B.bi + ',' + B.bj)) continue;
      const x0 = B.x0 + SW, x1 = B.x1 - SW, z0 = B.z0 + SW, z1 = B.z1 - SW;
      // what's on the block that a collision box doesn't show: parking, junk, lots, courts, pools, floors, bushes
      const inB = (x, z) => x > B.x0 - 2 && x < B.x1 + 2 && z > B.z0 - 2 && z < B.z1 + 2;
      const L = {
        parking: City.parking.filter(s => inB(s.x, s.z)),
        pts: [...City.junk, ...(City.shrubs || []), ...(City.bougs || []), ...(City.cyls || []), ...(City.ramps || [])].filter(j => inB(j.x, j.z)),
        rects: [...City.lots, ...City.courts, ...City.pools, ...(City.drives || []), ...(City.slabs || [])].filter(r => r.x1 > B.x0 && r.x0 < B.x1 && r.z1 > B.z0 && r.z0 < B.z1),
      };
      // the four sides: where the block's ground starts, the way along, the way in (each a turn of the first)
      const edges = [
        { ox: x0, oz: z0, tx: 1, tz: 0, nx: 0, nz: 1, len: x1 - x0 },
        { ox: x1, oz: z1, tx: -1, tz: 0, nx: 0, nz: -1, len: x1 - x0 },
        { ox: x0, oz: z1, tx: 0, tz: -1, nx: 1, nz: 0, len: z1 - z0 },
        { ox: x1, oz: z0, tx: 0, tz: 1, nx: -1, nz: 0, len: z1 - z0 },
      ];
      edges.forEach((e, ei) => {
        // (a street along it)
        for (const k of [0.15, 0.5, 0.85]) { const u = e.len * k; if (!onRoad(e.ox + e.tx * u - e.nx * (SW + 3), e.oz + e.tz * u - e.nz * (SW + 3))) return; }
        for (const n of [6, 5, 4]) {
          const Wd = this.width(n);
          if (Wd > e.len - 1) continue;
          const offs = [];
          for (let o = 0.5; o <= e.len - Wd - 0.5; o += 1.5) offs.push(o);
          offs.sort((a, b) => Math.abs(a - (e.len - Wd) / 2) - Math.abs(b - (e.len - Wd) / 2));
          for (const off of offs) {
            const F = { ox: e.ox + e.tx * off, oz: e.oz + e.tz * off, tx: e.tx, tz: e.tz, nx: e.nx, nz: e.nz };
            if (this.free(F, Wd, L)) { cands.push({ B, ei, n, Wd, F, rank: rank[B.d] }); return; }
          }
        }
      });
    }
    // the best of them (the most rooms), each far from the others and each in a part of town of its own: one on a
    // Calder Flats strip, one by the Ironworks' yards, one on another poor street (then whatever's left)
    cands.sort((a, b) => b.n - a.n || a.rank - b.rank || a.B.bj - b.B.bj || a.B.bi - b.B.bi || a.ei - b.ei);
    for (const c of cands) { [c.x, c.z] = this.W(c, c.Wd / 2, MOTELS.depth / 2); c.hood = districtName(c.x, c.z); }
    const out = [];
    for (const want of ['L', 'I', 'L', 'K', 'I', 'L']) {
      if (out.length >= MOTELS.defs.length) break;
      const c = cands.find(c => c.B.d === want && !out.some(o => o.hood === c.hood || d2(o.x, o.z, c.x, c.z) < 480 * 480));
      if (c) out.push({ F: c.F, n: c.n, Wd: c.Wd, x: c.x, z: c.z, d: c.B.d, hood: c.hood, bi: c.B.bi, bj: c.B.bj });
    }
    this.cands = {};
    for (const c of cands) { const k = c.B.d + c.n; this.cands[k] = (this.cands[k] || 0) + 1; }
    return out;
  },
  // is this stretch free: nothing solid, no parking but a yard's own, no junk, no lot, court, pool or floor, flat ground
  free(F, Wd, L) {
    const A = this.aabb(F, -0.4, Wd + 0.4, 0, MOTELS.depth + 0.6), C = this._cand;
    Grid.query(A.x0, A.z0, A.x1, A.z1, C);
    for (const c of C) {
      if (c.dead) continue;
      if (c.isBox) { if (c.x0 < A.x1 && c.x1 > A.x0 && c.z0 < A.z1 && c.z1 > A.z0) return false; }
      else { const qx = clamp(c.x, A.x0, A.x1), qz = clamp(c.z, A.z0, A.z1); if (d2(qx, qz, c.x, c.z) < c.r * c.r) return false; }
    }
    const inA = (x, z, m) => x > A.x0 - m && x < A.x1 + m && z > A.z0 - m && z < A.z1 + m;
    for (const s of L.parking) if (inA(s.x, s.z, 1.5) && (s.tag || s.kind !== 'lot')) return false;
    for (const j of L.pts) if (inA(j.x, j.z, 1.5)) return false;
    for (const r of L.rects) if (r.x0 < A.x1 + 1 && r.x1 > A.x0 - 1 && r.z0 < A.z1 + 1 && r.z1 > A.z0 - 1) return false;
    const g0 = groundHeight((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2);
    if (Math.abs(g0 - CURB) > 0.2) return false;
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5], [0.25, 0.25], [0.75, 0.75]]) if (Math.abs(groundHeight(lerp(A.x0, A.x1, a), lerp(A.z0, A.z1, b)) - g0) > 0.05) return false;
    if (typeof inEstate === 'function' && inEstate((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2)) return false;
    return true;
  },
  // ---------- the plan of one: where everything is, and what's solid ----------
  layout(M) {
    const C = MOTELS, n = M.n, F = M.F;
    M.y = groundHeight(M.x, M.z);
    M.s1 = C.s0 + n * C.rw; M.of0 = M.s1 + 0.2; M.of1 = M.of0 + C.offW;
    M.fx = -F.nx; M.fz = -F.nz;   // (the way the fronts face: out to the street)
    // the yard's own parking goes (it's the motel's lot now)
    const A = this.aabb(F, -0.5, M.Wd + 0.5, -0.5, C.depth + 0.8);
    for (let i = City.parking.length - 1; i >= 0; i--) { const s = City.parking[i]; if (s.x > A.x0 && s.x < A.x1 && s.z > A.z0 && s.z < A.z1) City.parking.splice(i, 1); }
    M.area = A;
    const y = M.y, solid = (u0, u1, v0, v1, h, o = {}) => {
      const r = this.aabb(F, u0, u1, v0, v1), b = Object.assign({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, h: y + h, kind: o.kind || 'bldg', isBox: true }, o.y0 !== undefined ? { y0: y + o.y0 } : {}, o.noCam ? { noCam: true } : {});
      City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); return b;
    };
    const circ = (u, v, r, h) => { const [x, z] = this.W(M, u, v), c = { x, z, r, h: y + h, kind: 'solid', ref: null, isBox: false }; City.circles.push(c); Grid.add(c, x - r, z - r, x + r, z + r); };
    const [w0, w1] = C.walk, [r0, r1] = C.rooms, fh = C.fh;
    // the rooms, both floors, one block
    solid(C.s0, M.s1, r0, r1, C.top + 0.4);
    // the walkway's posts (the camera looks past them), the rail upstairs and at its end (overhead: walk under it)
    for (let k = 0; k <= n; k++) { const u = C.s0 + k * C.rw; solid(u - 0.12, u + 0.12, w0 + 0.05, w0 + 0.29, C.top, { kind: 'solid', noCam: true }); }
    solid(C.s0, M.s1, w0 - 0.02, w0 + 0.1, fh + 1.05, { kind: 'solid', y0: fh - 0.2, noCam: true });
    solid(M.s1 - 0.1, M.s1, w0, w1, fh + 1.05, { kind: 'solid', y0: fh - 0.2, noCam: true });
    // the stairs: up along the street from the end of the lot to the walkway; rails either side, closed under the top
    const st = M.stair = { u0: 0.4, u1: C.s0, v0: w0 + 0.15, v1: w0 + 1.6 };
    const stairY = u => clamp((u - st.u0) / (st.u1 - st.u0), 0, 1) * fh;
    for (let k = 0; k < 6; k++) {
      const ua = lerp(st.u0, st.u1, k / 6), ub = lerp(st.u0, st.u1, (k + 1) / 6), h = stairY(ub) + 1.0;
      solid(ua, ub, st.v0 - 0.1, st.v0, h, { kind: 'solid', noCam: true }); solid(ua, ub, st.v1, st.v1 + 0.1, h, { kind: 'solid', noCam: true });
    }
    solid(st.u1 - 0.15, st.u1, st.v0, st.v1, 2.2, { kind: 'solid', noCam: true });
    // the floors you walk on: the walkway below (a step up), the one upstairs, the stairs between
    const ga = this.aabb(F, C.s0, M.s1, w0, r0), ua = this.aabb(F, C.s0 - 0.05, M.s1, w0, r0), sa = this.aabb(F, st.u0, st.u1, st.v0, st.v1);
    City.slabs.push({ x0: ga.x0, x1: ga.x1, z0: ga.z0, z1: ga.z1, y: y + 0.1 });
    City.slabs.push({ x0: ua.x0, x1: ua.x1, z0: ua.z0, z1: ua.z1, y: y + fh });
    const up = F.tx + F.tz > 0;   // (the stairs climb toward the higher coordinate)
    City.slabs.push({ x0: sa.x0, x1: sa.x1, z0: sa.z0, z1: sa.z1, ya: y + (up ? 0 : fh), yb: y + (up ? fh : 0), axis: F.tx !== 0 ? 'x' : 'z' });
    // the ice and soda machines against the end wall, by the stairs
    M.ice = { u0: C.s0 - 0.8, u1: C.s0, v0: 17.0, v1: 17.95 }; M.soda = { u0: C.s0 - 0.85, u1: C.s0, v0: 18.3, v1: 19.25 };
    solid(M.ice.u0, M.ice.u1, M.ice.v0, M.ice.v1, 1.7, { kind: 'solid' }); solid(M.soda.u0, M.soda.u1, M.soda.v0, M.soda.v1, 1.85, { kind: 'solid' });
    // the office: four walls round a front room (the counter inside the window, a wall behind the clerk)
    const o0 = M.of0, o1 = M.of1, ov0 = 11.0, ov1 = 19.0;
    M.off = { u0: o0, u1: o1, v0: ov0, v1: ov1, h: 3.4 };
    solid(o0, o1, ov0, ov0 + 0.2, 3.4); solid(o0, o1, ov1 - 0.2, ov1, 3.4); solid(o0, o0 + 0.2, ov0, ov1, 3.4); solid(o1 - 0.2, o1, ov0, ov1, 3.4);
    solid(o0 + 0.2, o1 - 0.2, 14.5, 14.65, 3.4);
    solid(o0 + 0.4, o0 + 3.6, 11.3, 11.85, 1.05, { kind: 'solid' });
    M.win = { u: o0 + 2.0, v: 10.4 };
    M.desk = { u: o0 + 2.0, v: 12.55 };
    // the sign by the road (its two poles), the lamp post at the other corner
    M.sign = { u: 1.45, v0: 0.7, v1: 5.1 };
    circ(M.sign.u, 1.55, 0.2, 9); circ(M.sign.u, 4.25, 0.2, 9);
    M.post = { u: M.Wd - 1.0, v: 1.0 }; circ(M.post.u, M.post.v, 0.16, 6.5);
    // the stalls, one a room, nose in to the walkway
    M.stalls = [];
    for (let k = 0; k < n; k++) { const [x, z] = this.W(M, C.s0 + (k + 0.5) * C.rw, 11.3); M.stalls.push({ x, z, h: Math.atan2(F.nx, F.nz), k, car: null }); }
    // (for the grass: the paved ground, nothing solid)
    City.boxes.push({ x0: A.x0, x1: A.x1, z0: A.z0, z1: A.z1, h: y + 0.03, kind: 'paved', dead: true });
  },
  // room r's door (r from 1, the ground floor): the spot outside it on the walkway, a step inside it
  door(M, r) {
    const C = MOTELS, u = C.s0 + (r - 1) * C.rw + 1.02;
    const [x, z] = this.W(M, u, C.rooms[0]), [ox, oz] = this.W(M, u, C.walk[0] + 1.1), [ix, iz] = this.W(M, u, C.rooms[0] + 1.6);
    return { x, z, ox, oz, ix, iz, u };
  },
  // ---------- the look ----------
  makeMats() {
    const T = typeof Tex !== 'undefined' ? Tex : {};
    const rad = this.radial();
    return {
      shell: pbrMaterial(Object.assign({ key: 'motelShell', lampLit: true }, T.stucco_c ? { map: T.stucco_c, normalMap: T.stucco_n, ns: 0.4 } : {})),
      plain: pbrMaterial({ key: 'motelPlain', lampLit: true }),
      // what lights up at night: the neon (bright), the lamps, the curtains of the rooms with someone in, the office
      neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      inside: new THREE.MeshBasicMaterial({ vertexColors: true }),
      glass: new THREE.MeshStandardMaterial({ color: 0x9fb8c0, metalness: 0.7, roughness: 0.06, transparent: true, opacity: 0.25, depthWrite: false }),
      nums: pbrMaterial({ key: 'motelNums', map: this.numbers() }),
      rad,
      pool: new THREE.MeshBasicMaterial({ map: rad, color: 0xffc98a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, opacity: 0 }),
      sprites: [], signs: [],
    };
  },
  radial() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  },
  // the room numbers: brass on a dark plate, sixteen in a row
  numbers() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d');
    for (let i = 0; i < 16; i++) {
      const x = i * 64;
      g.fillStyle = '#1c1a17'; g.beginPath(); g.ellipse(x + 32, 32, 29, 29, 0, 0, TAU); g.fill();
      g.strokeStyle = '#b8964a'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#e0bf6a'; g.font = '700 38px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), x + 32, 34);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  // a sign face: what it looks like by day (painted) and what lights up at night (its neon), one canvas each
  face(w, h, paint) {
    const mk = glow => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); paint(g, glow); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const day = mk(false), night = mk(true);
    const m = new THREE.MeshStandardMaterial({ map: day, emissive: 0xffffff, emissiveMap: night, emissiveIntensity: 0.1, roughness: 0.55, metalness: 0.05 });
    this.mats.signs.push(m);
    return m;
  },
  // a long box between two points (a rail, a stringer, a palm's trunk)
  beam(B, a, b, w, h, col, rm) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, d = [dx / L, dy / L, dz / L];
    let sx = -d[2], sz = d[0]; const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;
    const s = [sx, 0, sz], u = [-sz * d[1], sz * d[0] - sx * d[2], sx * d[1]];
    const Pt = (p, ks, ku) => [p[0] + s[0] * ks * w / 2 + u[0] * ku * h / 2, p[1] + u[1] * ku * h / 2, p[2] + s[2] * ks * w / 2 + u[2] * ku * h / 2];
    const neg = v => [-v[0], -v[1], -v[2]];
    B.quadOut(Pt(a, 1, -1), Pt(b, 1, -1), Pt(b, 1, 1), Pt(a, 1, 1), col, rm, s);
    B.quadOut(Pt(a, -1, -1), Pt(b, -1, -1), Pt(b, -1, 1), Pt(a, -1, 1), col, rm, neg(s));
    B.quadOut(Pt(a, -1, 1), Pt(b, -1, 1), Pt(b, 1, 1), Pt(a, 1, 1), col, rm, u);
    B.quadOut(Pt(a, -1, -1), Pt(b, -1, -1), Pt(b, 1, -1), Pt(a, 1, -1), col, rm, neg(u));
  },
  draw(M) {
    const C = MOTELS, n = M.n, F = M.F, y = M.y, fh = C.fh, top = C.top, [w0, w1] = C.walk, [r0, r1] = C.rooms;
    const Bs = new PBRBuilder(), Bp = new PBRBuilder(), Bn = new PBRBuilder(), Bg = new PBRBuilder(), Bi = new PBRBuilder(), Bw = new PBRBuilder(), Bu = new PBRBuilder();
    const R = mulberry32(9209 + M.i * 77 + M.bi * 13 + M.bj);
    const wall = _c(M.wall), trim = _c(M.trim), door = _c(M.door), roof = _c(M.roof), conc = _c('#bdb8ad'), asph = _c('#3a3b3e'), paintW = _c('#e9e6dc'), steel = _c('#e6e4dc'), dark = _c('#26272a'), grey = _c('#9a9c9e'), wood = _c('#7a5636');
    const bx = (B, u0, u1, v0, v1, y0, y1, col, rm) => { const A = this.aabb(F, u0, u1, v0, v1); B.box(A.x0, A.x1, y + y0, y + y1, A.z0, A.z1, col, rm); };
    const pt = (u, v, h) => { const [x, z] = this.W(M, u, v); return [x, y + h, z]; };
    const fx = M.fx, fz = M.fz, rx = fz, rz = -fx;   // (out to the street; to the right as you look at the front)
    // a flat picture on the front face at (u, v), facing the street: one cell of the numbers' strip
    const plate = (B, u, v, hc, s, cell) => {
      const [cx, cz] = this.W(M, u, v), w = s / 2, a = [cx - rx * w, y + hc - w, cz - rz * w], b = [cx + rx * w, y + hc - w, cz + rz * w], c = [cx + rx * w, y + hc + w, cz + rz * w], d = [cx - rx * w, y + hc + w, cz - rz * w];
      const u0 = cell / 16, u1 = (cell + 1) / 16, col = _c('#ffffff');
      B.tri(a, b, c, col, RM.metal, [u0, 0], [u1, 0], [u1, 1]); B.tri(a, c, d, col, RM.metal, [u0, 0], [u1, 1], [u0, 1]);
    };
    // ----- the ground: the lot's asphalt, its stalls, the walkway's concrete -----
    bx(Bp, -0.2, M.Wd + 0.2, 0.25, w0, 0, 0.02, asph, [0.92, 0]);
    bx(Bp, -0.2, M.Wd + 0.2, w0, C.depth + 0.4, 0, 0.015, _c('#6d6a62'), [0.95, 0]);
    bx(Bs, C.s0, M.s1, w0, r0, 0, 0.1, conc, RM.conc);
    for (let k = 0; k <= n; k++) { const u = C.s0 + k * C.rw; bx(Bp, u - 0.06, u + 0.06, 8.6, 13.8, 0.02, 0.026, paintW, [0.6, 0]); }
    for (let k = 0; k < n; k++) { const u = C.s0 + (k + 0.5) * C.rw; bx(Bp, u - 0.8, u + 0.8, 13.15, 13.35, 0.02, 0.14, conc, RM.conc); }
    bx(Bp, 1.0, M.Wd - 1.0, 0.3, 0.42, 0.02, 0.026, _c('#d8b83a'), [0.6, 0]);
    // ----- the rooms: the walls, a band between the floors, the roof and its fascia -----
    bx(Bs, C.s0, M.s1, r0, r1, 0, top, wall, RM.stucco);
    bx(Bs, C.s0 - 0.3, M.s1 + 0.3, w0 - 0.45, r1 + 0.3, top, top + 0.22, roof, RM.paint);
    bx(Bs, C.s0 - 0.3, M.s1 + 0.3, w0 - 0.5, w0 - 0.3, top - 0.45, top + 0.38, trim, RM.paint);
    bx(Bs, C.s0, M.s1, w0, r0, fh - 0.24, fh, conc, RM.conc);
    bx(Bs, C.s0, M.s1, w0 - 0.06, w0 + 0.04, fh - 0.34, fh + 0.05, trim, RM.paint);
    bx(Bs, C.s0 - 0.02, M.s1 + 0.02, r0 - 0.03, r1, top - 0.12, top, trim, RM.paint);
    // the posts, the rail upstairs (pickets between a top and a bottom rail), its end
    for (let k = 0; k <= n; k++) { const u = C.s0 + k * C.rw; bx(Bp, u - 0.09, u + 0.09, w0 + 0.08, w0 + 0.26, 0, top, steel, RM.paint); }
    bx(Bp, C.s0, M.s1, w0 + 0.0, w0 + 0.09, fh + 0.94, fh + 1.02, steel, RM.paint);
    bx(Bp, C.s0, M.s1, w0 + 0.01, w0 + 0.08, fh + 0.1, fh + 0.15, steel, RM.paint);
    for (let u = C.s0 + 0.15; u < M.s1 - 0.05; u += 0.16) bx(Bp, u - 0.018, u + 0.018, w0 + 0.025, w0 + 0.065, fh + 0.15, fh + 0.94, steel, RM.paint);
    bx(Bp, M.s1 - 0.09, M.s1, w0, r0, fh + 0.94, fh + 1.02, steel, RM.paint);
    for (let v = w0 + 0.15; v < r0 - 0.05; v += 0.16) bx(Bp, M.s1 - 0.065, M.s1 - 0.025, v - 0.018, v + 0.018, fh + 0.15, fh + 0.94, steel, RM.paint);
    // the doors and windows, both floors: a door with its frame, its number and its lamp; the window, curtains drawn
    // (lit in some of them at night), the air-conditioner under it
    const curtains = ['#d8b88a', '#c89a7a', '#b8c0a0', '#d8c8a8', '#c0a890'];
    M.wins = [];
    for (let f = 0; f < 2; f++) for (let k = 0; k < n; k++) {
      const uL = C.s0 + k * C.rw, yb = f * fh + (f ? 0 : 0.1), no = f * n + k + 1;
      bx(Bp, uL + 0.45, uL + 1.6, r0 - 0.03, r0, yb, yb + 2.24, trim, RM.paint);
      bx(Bp, uL + 0.53, uL + 1.52, r0 - 0.06, r0, yb, yb + 2.16, door, RM.paint);
      bx(Bp, uL + 1.35, uL + 1.43, r0 - 0.11, r0 - 0.06, yb + 1.0, yb + 1.06, _c('#c8b070'), RM.metal);
      plate(Bu, uL + 1.025, r0 - 0.065, yb + 1.78, 0.22, no - 1);
      bx(Bp, uL + 1.78, uL + 1.92, r0 - 0.12, r0, yb + 2.0, yb + 2.24, dark, RM.paint);
      bx(Bg, uL + 1.795, uL + 1.905, r0 - 0.13, r0 - 0.11, yb + 2.02, yb + 2.2, _c('#ffe0a8'), RM.paint);
      bx(Bp, uL + 2.0, uL + 3.42, r0 - 0.05, r0, yb + 0.88, yb + 2.0, trim, RM.paint);
      const lit = R() < 0.35, cur = _c(curtains[Math.floor(R() * curtains.length)]);
      M.wins.push({ f, k, no, u: uL + 2.71, y: yb + 1.44 });
      if (lit) bx(Bg, uL + 2.06, uL + 3.36, r0 - 0.07, r0 - 0.05, yb + 0.94, yb + 1.94, cur.clone().lerp(_c('#e8a860'), 0.35).multiplyScalar(0.8), RM.paint);
      else bx(Bp, uL + 2.06, uL + 3.36, r0 - 0.07, r0 - 0.05, yb + 0.94, yb + 1.94, cur.clone().multiplyScalar(0.62), [0.85, 0]);
      bx(Bp, uL + 2.06, uL + 3.36, r0 - 0.085, r0 - 0.065, yb + 1.42, yb + 1.46, trim, RM.paint);
      bx(Bp, uL + 2.38, uL + 3.06, r0 - 0.4, r0, yb + 0.3, yb + 0.78, _c('#d6d4cc'), [0.5, 0.2]);
      for (let g = 0; g < 4; g++) bx(Bp, uL + 2.44, uL + 3.0, r0 - 0.41, r0 - 0.4, yb + 0.38 + g * 0.1, yb + 0.42 + g * 0.1, grey, RM.metal);
    }
    // the downlights under the walkway and the roof
    for (let k = 0; k < n; k++) for (const hy of [fh - 0.25, top - 0.45]) { const u = C.s0 + (k + 0.5) * C.rw; bx(Bg, u - 0.18, u + 0.18, w0 + 0.7, w0 + 1.1, hy - 0.03, hy, _c('#fff0d0'), RM.paint); }
    // ----- the stairs: treads on two stepped stringers, a sloped handrail each side, posts at the top -----
    const S = M.stair, nst = 16;
    for (let i = 0; i < nst; i++) {
      const ua = lerp(S.u0, S.u1, i / nst), ub = lerp(S.u0, S.u1, (i + 1) / nst), ht = (i + 0.6) / nst * fh;
      bx(Bs, ua, ub + 0.02, S.v0, S.v1, ht - 0.06, ht, conc, RM.conc);
      for (const v of [S.v0 - 0.08, S.v1]) bx(Bp, ua, ub, v, v + 0.08, Math.max(0, ht - 0.42), ht + 0.04, steel, RM.paint);
    }
    for (const v of [S.v0 - 0.04, S.v1 + 0.04]) {
      this.beam(Bp, pt(S.u0, v, 0.95), pt(S.u1, v, fh + 0.95), 0.06, 0.06, steel, RM.paint);
      for (let i = 0; i <= 4; i++) { const u = lerp(S.u0 + 0.1, S.u1 - 0.1, i / 4), h0 = (u - S.u0) / (S.u1 - S.u0) * fh; bx(Bp, u - 0.025, u + 0.025, v - 0.025, v + 0.025, h0, h0 + 0.95, steel, RM.paint); }
    }
    for (const v of [S.v0 - 0.04, S.v1 + 0.04]) bx(Bp, S.u1 - 0.3, S.u1 - 0.12, v - 0.08, v + 0.08, 0, fh, steel, RM.paint);
    // the ice machine and the soda machine against the end wall
    { const I = M.ice, D = M.soda;
      bx(Bp, I.u0, I.u1, I.v0, I.v1, 0, 1.7, _c('#e8eaec'), [0.35, 0.3]); bx(Bp, I.u0 - 0.02, I.u0, I.v0 + 0.1, I.v1 - 0.1, 0.95, 1.5, _c('#2a6aa8'), RM.paint);
      bx(Bp, I.u0 - 0.03, I.u0, I.v0 + 0.25, I.v1 - 0.25, 0.4, 0.75, grey, RM.metal);
      bx(Bp, D.u0, D.u1, D.v0, D.v1, 0, 1.85, _c('#b8262a'), [0.4, 0.1]);
      bx(Bg, D.u0 - 0.02, D.u0, D.v0 + 0.1, D.v0 + 0.62, 0.55, 1.7, _c('#f0e8e0'), RM.paint);
      bx(Bp, D.u0 - 0.03, D.u0, D.v0 + 0.7, D.v1 - 0.08, 0.9, 1.3, dark, RM.paint); }
    // ----- the office: the walls (the window and the glass door in front), the roof out over the front, the counter
    // and the wall behind it inside, the clerk's lamp -----
    { const O = M.off, u0 = O.u0, u1 = O.u1, v0 = O.v0, v1 = O.v1, H = O.h;
      const wa = u0 + 0.6, wb = u0 + 3.4, da = u0 + 4.2, db = u0 + 5.3;
      bx(Bs, u0, wa, v0, v0 + 0.2, 0, H, wall, RM.stucco); bx(Bs, wb, da, v0, v0 + 0.2, 0, H, wall, RM.stucco); bx(Bs, db, u1, v0, v0 + 0.2, 0, H, wall, RM.stucco);
      bx(Bs, wa, wb, v0, v0 + 0.2, 0, 0.92, wall, RM.stucco); bx(Bs, wa, wb, v0, v0 + 0.2, 2.4, H, wall, RM.stucco); bx(Bs, da, db, v0, v0 + 0.2, 2.3, H, wall, RM.stucco);
      bx(Bp, wa - 0.05, wb + 0.05, v0 - 0.08, v0 + 0.02, 0.86, 0.94, trim, RM.paint);
      bx(Bp, wa + 1.0, wa + 2.0, v0 - 0.22, v0, 0.94, 0.98, grey, RM.metal);
      // (the door: its frame, a kick panel, glass above; the window's frame)
      for (const [a, b] of [[da - 0.08, da], [db, db + 0.08]]) bx(Bp, a, b, v0 - 0.04, v0 + 0.2, 0, 2.38, trim, RM.paint);
      bx(Bp, da - 0.08, db + 0.08, v0 - 0.04, v0 + 0.2, 2.3, 2.38, trim, RM.paint); bx(Bp, da, db, v0 + 0.06, v0 + 0.12, 0, 0.75, trim, RM.paint);
      for (const [a, b] of [[wa - 0.06, wa], [wb, wb + 0.06]]) bx(Bp, a, b, v0 - 0.04, v0 + 0.2, 0.86, 2.46, trim, RM.paint);
      bx(Bp, wa - 0.06, wb + 0.06, v0 - 0.04, v0 + 0.2, 2.4, 2.46, trim, RM.paint); bx(Bp, wa + 1.38, wa + 1.42, v0 + 0.04, v0 + 0.16, 0.92, 2.4, trim, RM.paint);
      bx(Bw, wa, wb, v0 + 0.08, v0 + 0.12, 0.92, 2.4, grey, RM.glass); bx(Bw, da, db, v0 + 0.08, v0 + 0.12, 0.05, 2.3, grey, RM.glass);
      bx(Bp, da + 0.85, da + 0.92, v0 - 0.02, v0 + 0.06, 0.95, 1.25, _c('#c8b070'), RM.metal);
      bx(Bs, u0, u0 + 0.2, v0, v1, 0, H, wall, RM.stucco); bx(Bs, u1 - 0.2, u1, v0, v1, 0, H, wall, RM.stucco); bx(Bs, u0, u1, v1 - 0.2, v1, 0, H, wall, RM.stucco);
      bx(Bs, u0 - 0.25, u1 + 0.25, v0 - 1.1, v1 + 0.2, H, H + 0.24, roof, RM.paint);
      bx(Bs, u0 - 0.25, u1 + 0.25, v0 - 1.15, v0 - 0.95, H - 0.42, H + 0.3, trim, RM.paint);
      // inside: the floor, the walls, the counter, the wall behind with its key board, a door through, a clock
      bx(Bi, u0 + 0.2, u1 - 0.2, v0 + 0.2, 14.5, 0, 0.03, _c('#a8a090'), RM.tile);
      bx(Bi, u0 + 0.2, u1 - 0.2, v0 + 0.2, 14.5, H - 0.05, H, _c('#efe9dc'), RM.paint);
      bx(Bi, u0 + 0.2, u1 - 0.2, 14.5, 14.65, 0, H, _c('#d9cbb0'), RM.paint);
      bx(Bi, u0 + 0.2, u0 + 0.24, v0 + 0.2, 14.5, 0, H, _c('#e2d6bc'), RM.paint); bx(Bi, u1 - 0.24, u1 - 0.2, v0 + 0.2, 14.5, 0, H, _c('#e2d6bc'), RM.paint);
      bx(Bi, u0 + 0.4, u0 + 3.6, 11.3, 11.85, 0, 1.0, wood, RM.wood); bx(Bi, u0 + 0.35, u0 + 3.65, 11.25, 11.9, 1.0, 1.06, _c('#c8b89a'), RM.wood);
      bx(Bi, u0 + 0.8, u0 + 2.6, 14.44, 14.5, 1.2, 2.2, _c('#5a3a24'), RM.wood);
      for (let i = 0; i < 12; i++) bx(Bi, u0 + 0.95 + (i % 6) * 0.27, u0 + 1.02 + (i % 6) * 0.27, 14.4, 14.44, 1.85 - Math.floor(i / 6) * 0.42, 1.95 - Math.floor(i / 6) * 0.42, _c('#e0c070'), RM.metal);
      bx(Bi, u0 + 4.2, u0 + 5.2, 14.44, 14.5, 0, 2.1, _c('#3a2c22'), RM.wood);
      bx(Bi, u0 + 3.0, u0 + 3.3, 14.44, 14.5, 2.45, 2.75, _c('#f4f0e6'), RM.paint);
      bx(Bg, u0 + 1.2, u0 + 3.2, 12.6, 13.2, H - 0.08, H - 0.05, _c('#fff4dc'), RM.paint);
      bx(Bi, u0 + 2.9, u0 + 3.4, 11.4, 11.7, 1.06, 1.36, _c('#2a2a2e'), RM.paint);
    }
    // ----- the sign by the road: two poles, the cabinet (the name both ways along the street), VACANCY under it, the
    // emblem in neon on top; a lamp post at the far corner -----
    const G = M.sign, gu = G.u, gv = (G.v0 + G.v1) / 2;
    for (const v of [1.55, 4.25]) bx(Bp, gu - 0.14, gu + 0.14, v - 0.14, v + 0.14, 0, 8.5, _c('#d8d6d0'), RM.paint);
    bx(Bp, gu - 0.27, gu + 0.27, G.v0, G.v1, 5.6, 8.4, _c(M.face), RM.paint);
    bx(Bp, gu - 0.3, gu + 0.3, G.v0 - 0.06, G.v1 + 0.06, 8.4, 8.5, trim, RM.paint); bx(Bp, gu - 0.3, gu + 0.3, G.v0 - 0.06, G.v1 + 0.06, 5.5, 5.6, trim, RM.paint);
    bx(Bp, gu - 0.17, gu + 0.17, 1.0, 4.8, 4.55, 5.3, dark, RM.paint);
    bx(Bp, gu - 0.1, gu + 0.1, 1.2, 4.6, 0, 0.6, _c('#8a8a84'), RM.conc);
    for (const v of [gv - 0.8, gv + 0.8]) bx(Bp, gu - 0.04, gu + 0.04, v - 0.04, v + 0.04, 8.5, 9.1, steel, RM.metal);
    { const P0 = M.post; bx(Bp, P0.u - 0.09, P0.u + 0.09, P0.v - 0.09, P0.v + 0.09, 0, 6.4, grey, RM.metal); bx(Bp, P0.u - 0.35, P0.u + 0.35, P0.v - 0.25, P0.v + 0.25, 6.3, 6.5, dark, RM.paint); bx(Bg, P0.u - 0.3, P0.u + 0.3, P0.v - 0.2, P0.v + 0.2, 6.28, 6.3, _c('#fff2d8'), RM.paint); }
    // the neon: a line of it along the roof's edge and the office's, the emblem on the sign
    const nc = _c(M.neon), nc2 = _c(M.neon2);
    bx(Bn, C.s0 - 0.3, M.s1 + 0.3, w0 - 0.56, w0 - 0.5, top + 0.3, top + 0.35, nc2, RM.paint);
    bx(Bn, M.off.u0 - 0.25, M.off.u1 + 0.25, M.off.v0 - 1.2, M.off.v0 - 1.15, M.off.h + 0.22, M.off.h + 0.27, nc, RM.paint);
    bx(Bn, M.off.u0 - 0.25, M.off.u1 + 0.25, M.off.v0 - 1.2, M.off.v0 - 1.15, M.off.h - 0.38, M.off.h - 0.33, nc, RM.paint);
    this.emblem(Bn, M, pt, gu, gv, nc, nc2);
    // ----- the meshes -----
    const add = (B, m, shadow) => { const g = B.build(); if (!g.attributes.position.count) return null; const me = new THREE.Mesh(g, m); me.castShadow = !!shadow; me.receiveShadow = true; scene.add(me); return me; };
    add(Bs, this.mats.shell, true); add(Bp, this.mats.plain, true); add(Bn, this.mats.neon); add(Bg, this.mats.glow); add(Bi, this.mats.inside); add(Bu, this.mats.nums);
    const gm = add(Bw, this.mats.glass); if (gm) gm.renderOrder = 2;
    // the sign's faces (both ways along the street), VACANCY, OFFICE, ICE
    const face = this.signFace(M), vac = this.vacancyFace(), off = this.officeFace(M), ice = this.iceFace();
    const plane = (mat, w, h, u, v, hc, ax, az) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), [x, z] = this.W(M, u, v); p.position.set(x, y + hc, z); p.rotation.y = Math.atan2(ax, az); scene.add(p); return p; };
    for (const s of [1, -1]) {
      plane(face, G.v1 - G.v0 - 0.12, 2.68, gu + s * 0.28, gv, 7.0, F.tx * s, F.tz * s);
      plane(vac, 3.6, 0.7, gu + s * 0.18, 2.9, 4.92, F.tx * s, F.tz * s);
    }
    plane(off, 3.2, 0.46, M.off.u0 + 3.5, M.off.v0 - 1.17, M.off.h + 0.0, fx, fz);
    plane(ice, 0.5, 0.26, M.ice.u0 - 0.035, (M.ice.v0 + M.ice.v1) / 2, 1.58, -F.tx, -F.tz);
    // the glow round the neon at night, and the light it throws on the ground
    const spr = (u, v, h, s, col, k = 1) => { const sm = new THREE.SpriteMaterial({ map: this.mats.rad, color: new THREE.Color(col), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }); const sp = new THREE.Sprite(sm), [x, z] = this.W(M, u, v); sp.position.set(x, y + h, z); sp.scale.set(s, s, 1); sp.visible = false; sp.userData.k = k; scene.add(sp); M.sprites.push(sp); this.mats.sprites.push(sp); };
    spr(gu, gv, 7.0, 6.0, M.neon, 0.3); spr(gu, gv, 9.6, 3.6, M.neon2, 0.4); spr(gu, 2.9, 4.95, 3.4, '#ff3030', 0.35);
    spr(M.off.u0 + 3.5, M.off.v0 - 1.3, M.off.h, 5.0, M.neon, 0.3); spr(M.post.u, M.post.v, 6.2, 3.0, '#ffe8c0', 0.7);
    for (let k = 0; k < n; k++) spr(C.s0 + k * C.rw + 1.85, r0 - 0.25, 2.25, 0.9, '#ffd8a0', 0.8);
    spr(M.soda.u0 - 0.2, M.soda.v0 + 0.36, 1.1, 1.4, '#ff5040', 0.5);
    const pool = (u0, u1, v0, v1, h, rep) => {
      const A = this.aabb(F, u0, u1, v0, v1), mat = rep ? this.mats.pool.clone() : this.mats.pool;
      if (rep) { const t = this.mats.rad.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (F.tx !== 0) t.repeat.set(rep, 1); else t.repeat.set(1, rep); t.needsUpdate = true; mat.map = t; this.mats.poolExtra = (this.mats.poolExtra || []).concat([mat]); }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(A.x1 - A.x0, A.z1 - A.z0).rotateX(-Math.PI / 2), mat);
      m.position.set((A.x0 + A.x1) / 2, y + h, (A.z0 + A.z1) / 2); m.visible = false; scene.add(m); M.pools.push(m);
    };
    pool(C.s0, M.s1, w0 - 1.4, r0 + 0.2, 0.13, n); pool(C.s0, M.s1, w0 + 0.05, r0, fh + 0.02, n);
    pool(M.post.u - 5, M.post.u + 5, M.post.v - 1, M.post.v + 9, 0.04); pool(M.off.u0 + 0.5, M.off.u0 + 4.5, M.off.v0 - 3.6, M.off.v0, 0.05);
  },
  // the emblem on top of the sign in neon tubes: a star with its rays, a palm, a wave under a sun
  emblem(B, M, pt, gu, gv, nc, nc2) {
    const tube = (a, b, col) => this.beam(B, pt(gu, a[0], a[1]), pt(gu, b[0], b[1]), 0.09, 0.09, col, RM.paint);
    const poly = (ps, col, close) => { for (let i = 0; i < ps.length - (close ? 0 : 1); i++) tube(ps[i], ps[(i + 1) % ps.length], col); };
    const base = 8.5;
    if (M.motif === 'star') {
      // (a shooting star: the star, three streaks trailing off it)
      const cx = gv + 0.4, cy = base + 1.3, ps = [];
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 0.4 : 0.95; ps.push([cx + Math.sin(a) * r, cy + Math.cos(a) * r]); }
      poly(ps, nc, true);
      for (let i = 0; i < 3; i++) tube([cx - 0.7, cy - 0.3 + i * 0.28], [cx - 2.1 + i * 0.25, cy - 0.75 + i * 0.32], nc2);
    } else if (M.motif === 'palm') {
      const tx = gv - 0.2, ps = [[tx, base], [tx + 0.12, base + 0.7], [tx + 0.32, base + 1.4], [tx + 0.6, base + 2.0]];
      poly(ps, nc2, false);
      const top = ps[3];
      for (const [dx, dy] of [[-1.1, -0.2], [-0.8, 0.45], [0.1, 0.75], [0.9, 0.35], [1.15, -0.35], [0.5, -0.6]]) {
        const m = [top[0] + dx * 0.55, top[1] + dy * 0.55 + 0.25];
        tube(top, m, nc); tube(m, [top[0] + dx, top[1] + dy], nc);
      }
    } else {
      const cx = gv, cy = base + 0.2, ps = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14; ps.push([cx - 1.6 + t * 3.2, cy + 0.35 + Math.sin(t * TAU * 1.5) * 0.28]); }
      poly(ps, nc2, false);
      const sun = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; sun.push([cx + Math.sin(a) * 0.85, cy + 0.85 + Math.cos(a) * 0.85]); }
      poly(sun, nc, false);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i + 0.5) / 5 * Math.PI; tube([cx + Math.sin(a) * 1.05, cy + 0.85 + Math.cos(a) * 1.05], [cx + Math.sin(a) * 1.4, cy + 0.85 + Math.cos(a) * 1.4], nc); }
    }
  },
  signFace(M) {
    return this.face(512, 320, (g, glow) => {
      g.fillStyle = glow ? '#000' : M.face; g.fillRect(0, 0, 512, 320);
      // (the frame: a line of neon round the edge)
      g.strokeStyle = glow ? M.neon2 : M.trim; g.lineWidth = glow ? 7 : 10; g.strokeRect(14, 14, 484, 292);
      if (glow) { g.shadowColor = M.neon; g.shadowBlur = 18; }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = glow ? M.neon : M.paint; g.font = 'italic 800 104px "Barlow Semi Condensed", Georgia, serif'; g.fillText(M.line1, 256, 118, 470);
      if (glow) g.shadowColor = M.neon2;
      g.fillStyle = glow ? M.neon2 : '#f4efe2'; g.font = '800 56px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(M.line2, 256, 205, 450);
      g.shadowBlur = 0;
      g.fillStyle = glow ? '#3a2a18' : '#f4efe2'; g.font = '700 26px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(`COLOR TV · AIR COND. · ${fmtMoney(MOTELS.night)} A NIGHT`, 256, 268, 460);
    });
  },
  vacancyFace() {
    if (this.mats.vac) return this.mats.vac;
    return (this.mats.vac = this.face(512, 100, (g, glow) => {
      g.fillStyle = glow ? '#000' : '#1e1d1c'; g.fillRect(0, 0, 512, 100);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 64px "Barlow Semi Condensed", Arial, sans-serif';
      g.fillStyle = glow ? '#000' : '#4a3a38'; g.fillText('NO', 92, 52);
      if (glow) { g.shadowColor = '#ff2a2a'; g.shadowBlur = 16; }
      g.fillStyle = glow ? '#ff3a30' : '#c83a30'; g.fillText('VACANCY', 310, 52);
    }));
  },
  officeFace(M) {
    return this.face(512, 72, (g, glow) => {
      g.fillStyle = glow ? '#000' : M.trim; g.fillRect(0, 0, 512, 72);
      if (glow) { g.shadowColor = '#fff0d0'; g.shadowBlur = 12; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 54px "Barlow Semi Condensed", Arial, sans-serif';
      g.fillStyle = glow ? '#fff4dc' : '#f6f1e4'; g.fillText('O F F I C E', 256, 38);
    });
  },
  iceFace() {
    if (this.mats.ice) return this.mats.ice;
    return (this.mats.ice = this.face(128, 64, (g, glow) => {
      g.fillStyle = glow ? '#000' : '#2a6aa8'; g.fillRect(0, 0, 128, 64);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 44px "Barlow Semi Condensed", Arial, sans-serif';
      g.fillStyle = glow ? '#6ab8ff' : '#f4f6f8'; g.fillText('ICE', 64, 34);
    }));
  },
  // ---------- night and day ----------
  setNight(k) {
    const Mt = this.mats; this.kLast = k;
    Mt.neon.color.setScalar(lerp(0.85, 2.6, k));
    Mt.glow.color.setScalar(lerp(0.55, 1.35, k));
    Mt.inside.color.setScalar(lerp(0.62, 1.05, k));
    for (const m of Mt.signs) m.emissiveIntensity = 0.08 + k * 2.2;
    for (const s of Mt.sprites) { s.visible = k > 0.02; s.material.opacity = k * s.userData.k; }
    for (const M of this.list) for (const p of M.pools) { p.visible = k > 0.02; p.material.opacity = k * 0.55; }
  },
  // ---------- per frame ----------
  update(dt) {
    if (!this.ready || !this.list.length) return;
    const k = World.lampOn || 0;
    if (Math.abs(k - this.kLast) > 0.004) this.setNight(k);
    if (Game.state !== 'play') return;
    if ((this.t -= dt) > 0) return;
    this.t = 0.5;
    const P = Player, px = P.vehicle ? P.vehicle.x : P.x, pz = P.vehicle ? P.vehicle.z : P.z;
    this.expire();
    for (const M of this.list) {
      const dd = d2(px, pz, M.x, M.z);
      if (dd < MOTELS.near * MOTELS.near) this.populate(M, dd);
      else if (dd > MOTELS.far * MOTELS.far) this.empty(M);
    }
  },
  // the clerk at the desk, a couple of cars in the lot (put there out of sight)
  populate(M, dd) {
    if (!M.clerk || M.clerk.removed || M.clerk.dead) {
      if (M.clerk && M.clerk.dead) { if (dd > 120 * 120) M.clerk = null; }
      else {
        const [x, z] = this.W(M, M.desk.u, M.desk.v), R = mulberry32(31 + M.i * 7 + (Save.d.day || 0) * 3);
        const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'motel', noMind: true, force: true, h: Math.atan2(M.fx, M.fz), look: fillLook({ fem: R() < 0.5, wealth: 0, glasses: R() < 0.4, jacket: false, hat: false, phone: false, backpack: false, carry: null }) });
        if (p) { p.standH = Math.atan2(M.fx, M.fz); p.wantH = p.standH; p.curious = false; M.clerk = p; }
      }
    }
    const want = 2 + (M.i % 2);
    let have = M.stalls.filter(s => s.car).length;
    for (const s of M.stalls) {
      const c = s.car;
      if (c && (c.removed || c.dead || c.driver || d2(c.x, c.z, s.x, s.z) > 16 * 16)) s.car = null;
    }
    have = M.stalls.filter(s => s.car).length;
    if (have >= want) return;
    const R = mulberry32(77 + M.i * 19 + (Save.d.day || 0));
    const order = M.stalls.map(s => [R(), s]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    for (const s of order) {
      if (have >= want) break;
      if (s.car) continue;
      const d = d2(s.x, s.z, Player.x, Player.z);
      if (d < 50 * 50 || (d < 120 * 120 && Traffic.visible(s.x, s.z, 0.35))) continue;
      if (Vehicles.list.some(o => d2(o.x, o.z, s.x, s.z) < 9)) continue;
      const type = Traffic.pickType('L'), v = Vehicles.spawn(type === 'taxi' || type === 'cab' ? 'sedan' : type, s.x, s.z, s.h, { parked: true, color: Traffic.FADED[Math.floor(R() * Traffic.FADED.length)] });
      if (R() < 0.6 && Traffic.beater) Traffic.beater(v);
      v.alarm = R() < 0.2; v.motelCar = true; s.car = v; M.cars.push(v); have++;
    }
  },
  empty(M) {
    if (M.clerk && !M.clerk.removed) M.clerk.remove();
    M.clerk = null;
    for (const s of M.stalls) { if (s.car && !s.car.removed && !s.car.isPlayer && !s.car.driver) s.car.remove(); s.car = null; }
    M.cars = [];
  },
  // the rooms that are up: checkout's at eleven
  expire() {
    const S = this.S(), t = this.now();
    for (const id of Object.keys(S.rooms)) {
      const r = S.rooms[id];
      if (t >= r.until) { delete S.rooms[id]; const M = this.list.find(m => m.id === id); if (M) HUD.toast(`Checkout time: your room at the ${M.name} is gone`); }
    }
  },
  room(M) { const r = this.S().rooms[M.id]; return r && this.now() < r.until ? r : null; },
  till(r) { const d = Math.floor(r.until / 24), h = r.until - d * 24; return `${Time.weekday(d).slice(0, 3)} ${String(Math.floor(h)).padStart(2, '0')}:00`; },
  // ---------- where you are ----------
  onFoot() { const P = Player; return !P.vehicle && P.state === 'foot' && !Acts.cur; },
  atOffice() {
    if (!this.onFoot()) return null;
    for (const M of this.list) { const [x, z] = this.W(M, M.win.u, M.win.v); if (d2(x, z, Player.x, Player.z) < 1.7 * 1.7 && Player.y < M.y + 1.5) return M; }
    return null;
  },
  atDoor() {
    if (!this.onFoot()) return null;
    for (const M of this.list) {
      const r = this.room(M); if (!r) continue;
      const D = this.door(M, r.n);
      if (d2(D.ox, D.oz, Player.x, Player.z) < 1.4 * 1.4 && Player.y < M.y + 1.5) return { M, r, D };
    }
    return null;
  },
  promptE(key) {
    if (!this.ready) return null;
    const d = this.atDoor();
    if (d) return Police.heatLevel > 0 ? `${key('E')} Duck into room ${d.r.n} and lie low` : `${key('E')} Room ${d.r.n}: sleep, change clothes`;
    const M = this.atOffice();
    if (M) return `${key('E')} ${M.name}: ${this.room(M) ? 'another night' : 'rent a room'}`;
    return null;
  },
  interact() {
    if (!this.ready) return false;
    const d = this.atDoor();
    if (d) { if (Police.heatLevel > 0) this.lieLow(d.M, d.r); else this.roomMenu(d.M, d.r); return true; }
    const M = this.atOffice();
    if (!M) return false;
    this.office(M);
    return true;
  },
  // ---------- the office window ----------
  office(M) {
    if (Police.heatLevel > 0) { HUD.toast('The clerk shakes their head: "Not with the cops on you. Come back clean."'); return; }
    const r = this.room(M), C = MOTELS;
    HUD.openShop('custom', {
      title: M.name,
      sub: r ? `You're in room ${r.n} till ${this.till(r)}. "Staying on?"` : '"Up front, cash or card. Checkout\'s eleven."',
      items: () => [
        { id: 'night', name: r ? 'Another night' : 'A room for the night', price: C.night, keepOpen: false, desc: r ? `Room ${r.n}, one more night` : 'A ground-floor room till eleven tomorrow: sleep, change, keep your head down', custom: () => this.rent(M, 1) },
        { id: 'week', name: r ? 'Another week' : 'A room for the week', price: C.week, keepOpen: false, desc: `Seven nights for the price of five${r ? `, on top of what you have` : ''}`, custom: () => this.rent(M, 7) },
      ],
    });
  },
  rent(M, nights) {
    const S = this.S(), t = this.now(), C = MOTELS;
    let r = this.room(M);
    if (r) r.until += nights * 24;
    else {
      // checkout at eleven: the first eleven o'clock at least six hours off, and the nights after it
      const d = Save.d.day || 0;
      let until = d * 24 + C.checkout; while (until <= t + 6) until += 24;
      until += (nights - 1) * 24;
      const n = 1 + Math.floor(mulberry32(d * 31 + M.i * 7 + 3)() * M.n);
      r = S.rooms[M.id] = { n, until, since: t };
    }
    S.rented = (S.rented || 0) + 1;
    Save.write();
    HUD.big(nights > 1 ? 'A week at the ' + M.name : 'Room ' + r.n, `${M.name} · room ${r.n} till ${this.till(r)} · it's on your map`, 'good');
    if (typeof Feed !== 'undefined' && Feed.post && S.rented === 1) Feed.post({ mine: true, text: 'Checked into a motel off the strip. Ice machine works, that\'s something 🧊', likes: 64 });
  },
  // ---------- your room ----------
  roomMenu(M, r) {
    HUD.openShop('custom', {
      title: `Room ${r.n}`,
      sub: `${M.name} · yours till ${this.till(r)}`,
      items: () => [
        { id: 'sleep', name: 'Sleep', price: 0, btnText: 'Sleep', keepOpen: false, desc: 'Till morning (or six hours in the day): health back, the game saved', ok: Police.heatLevel === 0, custom: () => this.sleep(M, r) },
        { id: 'clothes', name: 'Change clothes', price: 0, btnText: 'Change', keepOpen: true, desc: 'The outfits you keep at home', custom: () => this.wardrobe(M, r) },
      ],
    });
  },
  wardrobe(M, r) {
    HUD.openShop('custom', { title: `Room ${r.n}: your clothes`, sub: 'A change of clothes in the closet', items: () => Homes.wardrobeItems().filter(i => i.kind === 'outfit') });
  },
  // in through the door: the screen dips, you're inside (the camera out in the lot, the door shut, the light on behind
  // the curtains or not), and out again
  enter(M, r, o) {
    const D = this.door(M, r.n), fy = Math.atan2(M.fx, M.fz);
    const ok = Acts.start({
      name: `Room ${r.n}`,
      steps: [{ label: o.label, dur: o.dur, x: D.ix, z: D.iz, h: fy + Math.PI, y: M.y, cam: fy + 0.38, pitch: 0.1, view: { dist: 8.5, ty: 1.3, at: [D.ox, D.oz] },
        enter: () => { this.inside = { M, r }; this.light(M, r, o.lit); Audio.door && Audio.door(true, D.x, D.z); if (o.enter) o.enter(); },
        // (the light on as you come in; off again to sleep, or to sit in the dark)
        drive: (a, dt, A) => { if (o.litFor && this.lit) this.lit.visible = A.t < o.litFor; return 0; },
        leave: () => { this.light(null); } }],
      end: { x: D.ox, z: D.oz, h: fy, y: M.y + 0.1 },
      done: skipped => { this.inside = null; Audio.door && Audio.door(false, D.x, D.z); o.done(skipped); },
      cancel: () => { this.inside = null; this.light(null); },
    });
    return ok;
  },
  light(M, r, on) {
    const L = this.lit; if (!L) return;
    if (!M || !on) { L.visible = false; return; }
    const w = M.wins.find(q => q.f === 0 && q.no === r.n); if (!w) return;
    const [x, z] = this.W(M, w.u, MOTELS.rooms[0] - 0.075);
    L.position.set(x, M.y + w.y, z); L.rotation.y = Math.atan2(M.fx, M.fz); L.visible = true;
  },
  sleep(M, r) {
    if (Police.heatLevel > 0) { HUD.toast('You can\'t sleep with the police after you'); return; }
    this.enter(M, r, { label: 'Asleep', dur: 3.2, lit: true, litFor: 1.3, done: () => {
      const S = this.S(); S.nights = (S.nights || 0) + 1;
      // (the same as a night at home: the time, your health, the save)
      Homes.sleep();
      HUD.big('Slept', `${M.name}, room ${r.n} · ${Time.weekday()} ${String(Math.floor(Time.hour)).padStart(2, '0')}:${String(Math.round(Time.hour % 1 * 60) % 60).padStart(2, '0')} · saved`, 'good');
    } });
  },
  // one or two bars and nobody saw you go in: they lose you. Three or more, or seen: they're at the door
  lieLow(M, r) {
    const L = Police.heatLevel, seen = !!(Police.seen || Police.saw), ok = L > 0 && L <= 2 && !seen, D = this.door(M, r.n);
    this.enter(M, r, { label: ok ? 'Lying low' : 'Holding your breath', dur: ok ? MOTELS.lowT : 1.8, lit: true, litFor: 0.5,
      enter: () => { if (!ok && Audio.thud) for (let i = 0; i < 3; i++) Game.later(0.7 + i * 0.22, () => Audio.thud(D.x, D.z)); },
      done: () => {
        if (ok && Police.heatLevel > 0 && Police.heatLevel <= 2) {
          Police.reset(); Time.addHours(1);
          const S = this.S(); S.low = (S.low || 0) + 1;
          Audio.evaded && Audio.evaded();
          HUD.big('Laid low', `${M.name}, room ${r.n} · an hour behind the curtains and they've lost you`, 'good');
        } else if (Police.heatLevel > 0) {
          const Pl = Police; Pl.lastKnown.x = D.ox; Pl.lastKnown.z = D.oz; Pl.saw = true; Pl.grace = 1.5; Pl.seen = true; Pl.unseenT = 0; Pl.evadeT = 0;
          HUD.big('They\'re at the door', seen ? 'They saw you go in. Get out of here' : `${Pl.heatLevel} bars: they're knocking on every door on the strip`, 'bad');
        }
      } });
  },
  // ---------- the map ----------
  blips() {
    if (!this.ready) return [];
    return this.list.map(M => {
      const r = this.room(M), [x, z] = this.W(M, M.Wd / 2, 12);
      if (r) return { x, z, glyph: '', house: true, color: '#7be093', name: `${M.name} · room ${r.n}`, desc: `Your motel room till ${this.till(r)}: sleep (saves the game), change clothes, or duck in and lie low with one or two bars` };
      return { x, z, glyph: '', bed: true, small: true, color: '#e8a33a', name: M.name, desc: `A roadside motel: ${fmtMoney(MOTELS.night)} a night, ${fmtMoney(MOTELS.week)} a week at the office window. A room's a safehouse: sleep, change, lie low` };
    });
  },
};
