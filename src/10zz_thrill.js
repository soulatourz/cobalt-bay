// ============================================================
// V85: the Ironworks Thrill Park, in the yard south of the kart track (block 1,10): a steel roller coaster and a
// drop tower behind a fence, the coaster's red track and white supports over everything.
// The Ironclad: a 218 m steel coaster. Out of the station, round onto the lift hill and up the chain to 22 m (the
// clack-clack under you, the city opening out), a turn along the top, and the first drop at fifty degrees, then a
// loop, an airtime hill, a banked turn and the brakes. You ride in the front seat, the view from your seat (look
// about with the mouse); the track banks into the turns and turns you upside down in the loop. $15 at the booth
// by the station on the street.
// The Anvil: a 55 m drop tower in the corner. The ring of seats rises slowly to the top (the whole city and the sea
// in front of you), waits there a few seconds too long, and lets go: a free fall, about thirty metres, before the
// brakes catch it. $12 at its own booth on the north side.
// Open 10 in the morning till 11 at night.
// ============================================================
const THRILL_SITES = { '1,10': true };
const THRILL = { coaster: 15, drop: 12, open: [10, 23], ds: 0.25, lift: 3.2, cars: 3, carL: 2.7, top: 52, fall: 30 };
// the coaster's track, from the block's inside corner: [x, y, z, heading] to start, then S (straight, m), T (turn:
// radius, degrees, rise), V (up or down: radius, degrees), L (a loop: radius, sideways shift)
const COASTER_CMDS = [[26, 1.5, 54, Math.PI / 2], ['S', 14], ['T', 6, 90], ['V', 6, 35], ['S', 32], ['V', 6, -35], ['S', 1], ['T', 6, 90], ['S', 1], ['T', 6, 90], ['S', 1], ['V', 6, -50], ['S', 18], ['V', 9, 50], ['S', 1], ['L', 7, -4], ['S', 1], ['T', 6, -90], ['V', 7, 25], ['V', 7, -50], ['V', 7, 25], ['S', 1], ['T', 4, 180, -1.4], ['S', 15.7]];
POSES.coasterSit = mkPose({ ground: 0, hipY: 0.42, bodyPitch: -0.12, nX: -0.05, lFl0: -1.45, kFl0: 1.45, lFl1: -1.45, kFl1: 1.45, aFl0: -0.9, eFl0: -0.5, aFl1: -0.9, eFl1: -0.5 });
const Thrill = {
  site: null, ride: null, train: null, tower: null,
  init() {
    const S = this.site;
    if (!S) return;
    this.y0 = groundHeight((S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2);
    this.path();
    this.buildCoaster();
    this.buildTower();
    this.buildPark();
    this.train = { s: this.loadS, v: 0, ph: 'wait', t: rand(5, 20), ghost: true };
    this.tower = { y: 1.2, v: 0, ph: 'down', t: rand(5, 20) };
  },
  // ---------- the coaster's line ----------
  path() {
    const S = this.site, ds = THRILL.ds, C = COASTER_CMDS;
    let [x, y, z, h] = C[0], pt = 0;
    const X = [], Y = [], Z = [], H = [], PT = [], mark = [];
    const push = () => { X.push(x); Y.push(y); Z.push(z); H.push(h); PT.push(pt); };
    const step = (dh, dp, dy = 0, lat = 0) => { x += Math.sin(h) * Math.cos(pt) * ds + Math.cos(h) * lat; y += Math.sin(pt) * ds + dy; z += Math.cos(h) * Math.cos(pt) * ds - Math.sin(h) * lat; h += dh; pt += dp; push(); };
    push();
    for (let k = 1; k < C.length; k++) {
      const [kind, a, b, c] = C[k];
      mark[k] = X.length - 1;
      if (kind === 'S') for (let s = 0; s < a - 1e-6; s += ds) step(0, 0);
      else if (kind === 'T') { const n = Math.round(a * Math.abs(b) * Math.PI / 180 / ds); for (let i = 0; i < n; i++) step(b * Math.PI / 180 / n, 0, (c || 0) / n); }
      else if (kind === 'V') { const n = Math.round(a * Math.abs(b) * Math.PI / 180 / ds); for (let i = 0; i < n; i++) step(0, b * Math.PI / 180 / n); }
      else if (kind === 'L') { const n = Math.round(a * TAU / ds); for (let i = 0; i < n; i++) step(0, TAU / n, 0, (b || 4) / n); pt = 0; }
    }
    // (closed: what's left between the end and the start shared out over the last 20 m)
    X.pop(); Y.pop(); Z.pop(); H.pop(); PT.pop();
    const N = X.length, ex = x - C[0][0], ey = y - C[0][1], ez = z - C[0][2], m = 80;
    for (let i = N - m; i < N; i++) { const f = (i - (N - m)) / m; X[i] -= ex * f; Y[i] -= ey * f; Z[i] -= ez * f; }
    // the frames: forward, up (banked into the turns), side
    const T = this.T = { N, L: N * ds, P: [], F: [], U: [], R: [] };
    const top = Math.max(...Y);
    const v2 = Y.map(yy => Math.max(9, 9 + 2 * GRAV * (top - yy) * 0.85));
    const roll = new Float32Array(N), inside = [];
    for (let i = 0; i < N; i++) {
      const a = (i + 1) % N, b = (i - 1 + N) % N;
      const dh = wrapAngle(H[a] - H[b]) / (2 * ds), flat = Math.abs(Math.cos(PT[i])) > 0.75;
      // (no banking where the train only crawls: out of the station, up the chain and round the top)
      roll[i] = flat && i >= mark[11] ? Math.atan(v2[i] * Math.abs(dh) / GRAV) : 0;
      inside.push([Math.cos(H[i]) * Math.sign(dh), 0, -Math.sin(H[i]) * Math.sign(dh)]);
    }
    // (eased in and out, not all at once)
    const rs = new Float32Array(N);
    for (let i = 0; i < N; i++) { let s = 0; for (let k = -16; k <= 16; k++) s += roll[(i + k + N) % N]; rs[i] = Math.min(1.15, s / 33); }
    for (let i = 0; i < N; i++) {
      const p = new THREE.Vector3(S.x0 + X[i], this.y0 + Y[i], S.z0 + Z[i]);
      const a = (i + 1) % N, b = (i - 1 + N) % N;
      const f = new THREE.Vector3(X[a] - X[b], Y[a] - Y[b], Z[a] - Z[b]).normalize();
      const u = new THREE.Vector3(-Math.sin(H[i]) * Math.sin(PT[i]), Math.cos(PT[i]), -Math.cos(H[i]) * Math.sin(PT[i]));
      const ins = new THREE.Vector3(...inside[i]);
      u.multiplyScalar(Math.cos(rs[i])).addScaledVector(ins, Math.sin(rs[i]));
      u.addScaledVector(f, -u.dot(f)).normalize();
      const r = new THREE.Vector3().crossVectors(f, u).normalize();
      T.P.push(p); T.F.push(f); T.U.push(u); T.R.push(r);
    }
    // where things are along it: the seats loaded mid-station, the chain, the drop, the brakes
    this.loadS = 9;
    this.liftS = [mark[2] * ds, mark[11] * ds];
    this.climbS = [mark[3] * ds, mark[6] * ds];
    this.brakeS = mark[23] * ds;
  },
  // a point on the line at distance s: position, forward, up, right (interpolated)
  at(s, o) {
    const T = this.T, N = T.N, f = ((s / THRILL.ds) % N + N) % N, i = Math.floor(f), j = (i + 1) % N, k = f - i;
    o = o || { p: new THREE.Vector3(), f: new THREE.Vector3(), u: new THREE.Vector3(), r: new THREE.Vector3() };
    o.p.lerpVectors(T.P[i], T.P[j], k); o.f.lerpVectors(T.F[i], T.F[j], k).normalize(); o.u.lerpVectors(T.U[i], T.U[j], k).normalize(); o.r.crossVectors(o.f, o.u).normalize();
    return o;
  },
  buildCoaster() {
    const T = this.T, N = T.N, red = 0xc8202e;
    // the rails and the spine: tubes along the line
    const tube = (off, rr, col) => {
      const pts = [];
      for (let i = 0; i < N; i += 4) { const p = T.P[i], u = T.U[i], r = T.R[i]; pts.push(new THREE.Vector3(p.x + r.x * off[0] + u.x * off[1], p.y + r.y * off[0] + u.y * off[1], p.z + r.z * off[0] + u.z * off[1])); }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.round(N / 2), rr, 6, true), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.6 }));
      m.castShadow = true; scene.add(m);
      return m;
    };
    tube([0.55, 0], 0.07, 0xd8d8d8); tube([-0.55, 0], 0.07, 0xd8d8d8); tube([0, -0.42], 0.2, red);
    // the ties, every metre and a bit
    const tg = new THREE.BoxGeometry(1.2, 0.42, 0.1); tg.translate(0, -0.21, 0);
    const ties = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: red, roughness: 0.45, metalness: 0.5 }), Math.ceil(N / 5));
    const M4 = new THREE.Matrix4();
    let n = 0;
    for (let i = 0; i < N; i += 5) { const p = T.P[i]; M4.makeBasis(T.R[i], T.U[i], T.F[i]); M4.setPosition(p.x, p.y, p.z); ties.setMatrixAt(n++, M4); }
    ties.count = n; ties.castShadow = true; scene.add(ties);
    // the supports: white columns down to the ground, wherever the track's the right way up and off the ground
    const sp = [];
    for (let i = 0; i < N; i += 14) { const p = T.P[i], u = T.U[i]; if (u.y > 0.6 && p.y - this.y0 > 2.4) sp.push([p.x - u.x * 0.6, p.z - u.z * 0.6, p.y - u.y * 0.6 - this.y0]); }
    const cg = new THREE.CylinderGeometry(0.22, 0.28, 1, 8); cg.translate(0, 0.5, 0);
    const cols = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.5, metalness: 0.3 }), sp.length);
    sp.forEach(([x, z, h], k) => { M4.makeScale(1, h, 1); M4.setPosition(x, this.y0, z); cols.setMatrixAt(k, M4); });
    cols.castShadow = true; scene.add(cols);
    // the train: three cars, two rows of two, riders in them
    this.cars = [];
    for (let c = 0; c < THRILL.cars; c++) { const g = this.makeCar(c === 0, c); scene.add(g); this.cars.push(g); }
  },
  makeCar(front, k) {
    const B = new PBRBuilder(), body = _c(['#1f5fb8', '#f2c12e', '#2a9a4a'][k % 3]), dk = _c('#1c1c1e'), mt = _c('#9a9ea4');
    // (along +z, the car's middle at 0; the floor just over the rails)
    B.box(-0.7, 0.7, 0.15, 0.3, -1.15, 1.15, mt, RM.metal);
    for (const s of [-1, 1]) B.box(s * 0.62, s * 0.74, 0.3, 0.78, -1.15, 1.15, body, RM.plastic);
    B.box(-0.74, 0.74, 0.3, 0.8, -1.2, -1.1, body, RM.plastic);
    if (front) { B.box(-0.74, 0.74, 0.3, 0.72, 1.1, 1.25, body, RM.plastic); B.box(-0.6, 0.6, 0.3, 0.55, 1.25, 1.55, body, RM.plastic); }
    // the seats (two rows), their backs and headrests, the lap bars
    for (const zr of [0.35, -0.65]) {
      B.box(-0.6, 0.6, 0.3, 0.5, zr - 0.3, zr + 0.25, dk, RM.plastic);
      B.box(-0.6, 0.6, 0.5, 1.15, zr - 0.38, zr - 0.28, dk, RM.plastic);
      B.box(-0.62, 0.62, 0.78, 0.86, zr + 0.25, zr + 0.4, _c('#f2c12e'), RM.metal);
    }
    // riders (not in your seat: front car, front row, on the left; that one's filled when it's a ghost run)
    const g = new THREE.Group();
    const bodyG = new THREE.Mesh(B.build(), pbrMaterial({ key: 'coastercar' })); bodyG.castShadow = true; g.add(bodyG);
    g.riders = [];
    const skin = ['#e8c4a0', '#c8946a', '#8a5a3a', '#f0d0b0'], shirts = ['#e8323a', '#1f5fb8', '#f2efe6', '#2a2c30', '#ff7ab8', '#2a9a4a'];
    for (const zr of [0.35, -0.65]) for (const sx of [-0.3, 0.3]) {
      const R = new PBRBuilder(), sk = _c(pick(skin)), sh = _c(pick(shirts)), hair = _c(pick(['#1a1410', '#3a2a1a', '#8a6a3a', '#c8a060']));
      R.box(-0.2, 0.2, 0.5, 1.12, -0.13, 0.13, sh, RM.fabric);
      R.geo(new THREE.SphereGeometry(0.13, 10, 8), new THREE.Matrix4().makeTranslation(0, 1.27, 0.02), sk, RM.fabric);
      R.geo(new THREE.SphereGeometry(0.135, 10, 8, 0, TAU, 0, Math.PI * 0.5), new THREE.Matrix4().makeTranslation(0, 1.29, -0.01), hair, RM.fabric);
      // arms: up in the air (some), or holding the bar
      const up = Math.random() < 0.5;
      for (const s of [-1, 1]) { const m = new THREE.Matrix4().makeRotationX(up ? 0.15 : -1.2).premultiply(new THREE.Matrix4().makeRotationZ(s * (up ? -0.35 : 0.1))); m.setPosition(s * 0.25, 1.05, 0); const a = new THREE.BoxGeometry(0.09, 0.55, 0.09); a.translate(0, 0.27, 0); R.geo(a, m, up ? sk : sh, RM.fabric); }
      const rm = new THREE.Mesh(R.build(), pbrMaterial({ key: 'coasterrider' })); rm.position.set(sx, 0, zr - 0.05); rm.castShadow = true;
      g.add(rm);
      if (front && zr > 0 && sx < 0) g.mySeat = rm;
      g.riders.push(rm);
    }
    return g;
  },
  // ---------- the drop tower ----------
  buildTower() {
    const S = this.site, x = S.x0 + 10, z = S.z0 + 12, y0 = this.y0, B = new PBRBuilder();
    this.towerAt = { x, z };
    const dk = _c('#2a2c30'), red = _c('#c8202e'), wh = _c('#f2efe6');
    B.box(x - 0.9, x + 0.9, y0, y0 + 56, z - 0.9, z + 0.9, dk, RM.metal);
    for (let k = 0; k < 14; k++) B.box(x - 0.93, x + 0.93, y0 + 4 + k * 3.8, y0 + 4.6 + k * 3.8, z - 0.93, z + 0.93, k % 2 ? red : wh, RM.paint);
    B.box(x - 1.6, x + 1.6, y0 + 56, y0 + 57.2, z - 1.6, z + 1.6, red, RM.paint);
    B.cyl(x, z, 0.08, 0.04, y0 + 57.2, y0 + 60, wh, RM.metal, 6);
    B.cyl(x, z, 3.4, 3.4, y0, y0 + 0.3, _c('#5a5f66'), RM.conc, 20);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'droptower' })); m.castShadow = true; scene.add(m);
    // the carriage: a ring of twelve seats facing out
    const C = new PBRBuilder(), seat = _c('#1c1c1e'), gold = _c('#f2c12e');
    C.cyl(0, 0, 1.25, 1.25, 0, 0.5, red, RM.paint, 20);
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU, sx = Math.sin(a), sz = Math.cos(a), cx = sx * 1.75, cz = sz * 1.75;
      C.obox(cx, cz, 0.55, 0.5, 0, 0.12, a, seat, RM.plastic);
      C.obox(cx - sx * 0.22, cz - sz * 0.22, 0.55, 0.1, 0.1, 1.15, a, seat, RM.plastic);
      C.obox(cx + sx * 0.1, cz + sz * 0.1, 0.5, 0.08, 0.55, 0.65, a, gold, RM.metal);
      if (k !== 0 && Math.random() < 0.7) { const sh = _c(pick(['#e8323a', '#1f5fb8', '#f2efe6', '#2a2c30', '#ff7ab8'])); C.obox(cx - sx * 0.05, cz - sz * 0.05, 0.36, 0.24, 0.12, 0.72, a, sh, RM.fabric); C.geo(new THREE.SphereGeometry(0.12, 8, 6), new THREE.Matrix4().makeTranslation(cx - sx * 0.05, 0.86, cz - sz * 0.05), _c(pick(['#e8c4a0', '#c8946a', '#8a5a3a'])), RM.fabric); C.obox(cx + sx * 0.25, cz + sz * 0.25, 0.3, 0.45, -0.3, 0.1, a, _c('#2a2c30'), RM.fabric); }
    }
    this.ring = new THREE.Mesh(C.build(), pbrMaterial({ key: 'dropring' })); this.ring.castShadow = true; this.ring.position.set(x, y0 + 1.2, z); scene.add(this.ring);
  },
  // ---------- the rest: ground, station, fence, booths, sign ----------
  buildPark() {
    const S = this.site, y0 = this.y0, B = new PBRBuilder();
    B.box(S.x0, S.x1, y0 + 0.005, y0 + 0.02, S.z0, S.z1, _c('#8a8478'), RM.conc);
    // paths of red brick through it
    B.box(S.x0, S.x1, y0 + 0.02, y0 + 0.03, S.z1 - 3, S.z1 - 0.5, _c('#9a5a46'), RM.conc);
    B.box(S.x0 + 2, S.x0 + 5, y0 + 0.02, y0 + 0.03, S.z0 + 0.5, S.z1 - 3, _c('#9a5a46'), RM.conc);
    // the station: the platform beside the track, the roof over it
    const sx0 = S.x0 + 26, sx1 = S.x0 + 40, zt = S.z0 + 54;
    B.box(sx0, sx1, y0, y0 + 1.15, zt + 1.0, zt + 3.4, _c('#c8c2b4'), RM.conc);
    B.box(sx0, sx1, y0, y0 + 1.15, zt - 3.4, zt - 1.0, _c('#c8c2b4'), RM.conc);
    for (const px of [sx0 + 0.3, (sx0 + sx1) / 2, sx1 - 0.3]) for (const pz of [zt - 3.1, zt + 3.1]) B.cyl(px, pz, 0.12, 0.12, y0 + 1.15, y0 + 4.6, _c('#c8202e'), RM.metal, 8);
    B.box(sx0 - 0.5, sx1 + 0.5, y0 + 4.6, y0 + 4.9, zt - 3.6, zt + 3.6, _c('#c8202e'), RM.paint);
    // the fence round the block (posts; the mesh between them see-through), the booths
    const fc = _c('#6a6e72');
    for (let x = S.x0; x <= S.x1 + 0.01; x += 3) for (const z of [S.z0, S.z1]) B.cyl(x, z, 0.04, 0.04, y0, y0 + 2.2, fc, RM.metal, 5, false);
    for (let z = S.z0; z <= S.z1 + 0.01; z += 3) for (const x of [S.x0, S.x1]) B.cyl(x, z, 0.04, 0.04, y0, y0 + 2.2, fc, RM.metal, 5, false);
    const booth = (bx, bz, faceZ) => {
      B.box(bx - 1.4, bx + 1.4, y0, y0 + 2.6, bz - 1.1, bz + 1.1, _c('#e8e2d2'), RM.stucco);
      B.box(bx - 1.7, bx + 1.7, y0 + 2.6, y0 + 2.8, bz - 1.4, bz + 1.4, _c('#c8202e'), RM.paint);
      B.box(bx - 1.0, bx + 1.0, y0 + 1.0, y0 + 1.06, bz + faceZ * 1.1, bz + faceZ * 1.5, _c('#8a6a4a'), RM.wood);
    };
    this.cBooth = { x: S.x0 + 46, z: S.z1 - 1.4 }; booth(this.cBooth.x, this.cBooth.z, 1);
    this.tBooth = { x: S.x0 + 12, z: S.z0 + 1.4 }; booth(this.tBooth.x, this.tBooth.z, -1);
    // along the paths: lamp posts, benches, planters of flowers, bins, a snack cart under a striped umbrella
    const red = _c('#c8202e'), dk = _c('#2a2c30'), wood = _c('#8a6a4a');
    const RR = mulberry32(5521);
    for (let x = S.x0 + 8; x < S.x1 - 4; x += 9) { const z = S.z1 - 0.8; B.cyl(x, z, 0.06, 0.08, y0, y0 + 3.6, dk, RM.metal, 6); B.box(x - 0.18, x + 0.18, y0 + 3.6, y0 + 3.9, z - 0.18, z + 0.18, _c('#ffe8b0'), RM.plastic);
      if (Math.abs(x - this.cBooth.x) > 3) { B.box(x + 1.2, x + 2.8, y0 + 0.42, y0 + 0.47, z - 0.25, z + 0.15, wood, RM.wood); B.box(x + 1.2, x + 2.8, y0 + 0.47, y0 + 0.9, z + 0.1, z + 0.16, wood, RM.wood); for (const lx of [x + 1.3, x + 2.7]) B.box(lx - 0.04, lx + 0.04, y0, y0 + 0.42, z - 0.2, z + 0.1, dk, RM.metal); } }
    for (let z = S.z0 + 6; z < S.z1 - 6; z += 10) { const x = S.x0 + 1.2; B.box(x - 0.5, x + 0.5, y0, y0 + 0.5, z - 1.2, z + 1.2, _c('#7a7468'), RM.conc); for (let k = 0; k < 9; k++) B.geo(new THREE.SphereGeometry(0.16, 6, 4), new THREE.Matrix4().makeTranslation(x + (RR() - 0.5) * 0.7, y0 + 0.58, z + (RR() - 0.5) * 2.0), _c(['#e8323a', '#f2c12e', '#f27ab8', '#ffffff', '#3a8a3a'][k % 5]), RM.fabric); B.cyl(x + 1.0, z + 2.5, 0.25, 0.22, y0, y0 + 0.9, _c('#2a5a3a'), RM.plastic, 10); }
    { const cx = S.x0 + 16, cz = S.z1 - 1.7; B.box(cx - 0.9, cx + 0.9, y0 + 0.3, y0 + 1.1, cz - 0.5, cz + 0.5, _c('#f2efe6'), RM.paint); for (const wx of [cx - 0.6, cx + 0.6]) B.cyl(wx, cz + 0.5, 0.25, 0.25, y0, y0 + 0.5, dk, RM.rubber || RM.plastic, 10); B.cyl(cx, cz, 0.03, 0.03, y0 + 1.1, y0 + 2.6, dk, RM.metal, 5);
      for (let k = 0; k < 8; k++) { const a0 = k / 8 * TAU; B.geo(new THREE.ConeGeometry(1.3, 0.4, 8, 1, true, a0, TAU / 8), new THREE.Matrix4().makeTranslation(cx, y0 + 2.6, cz), k % 2 ? red : _c('#f2efe6'), RM.fabric); } this.cart = { x: cx, z: cz + 1.1 }; }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'thrillpark' })); m.receiveShadow = true; m.castShadow = true; scene.add(m);
    const fg = new THREE.BufferGeometry(), fp = [], H = y0 + 2.2;
    const panel = (ax, az, bx2, bz2) => fp.push(ax, y0, az, bx2, y0, bz2, bx2, H, bz2, ax, y0, az, bx2, H, bz2, ax, H, az);
    panel(S.x0, S.z0, S.x1, S.z0); panel(S.x1, S.z1, S.x0, S.z1); panel(S.x0, S.z1, S.x0, S.z0); panel(S.x1, S.z0, S.x1, S.z1);
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.computeVertexNormals();
    scene.add(new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0x8a8e92, transparent: true, opacity: 0.28, roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide, depthWrite: false })));
    // the sign over the station, out to the street
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#c8202e'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#f2c12e'; g.fillRect(0, 0, 512, 8); g.fillRect(0, 88, 512, 8);
    g.fillStyle = '#f2efe6'; g.font = '800 46px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IRONWORKS THRILL PARK', 256, 50, 490);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.9), new THREE.MeshBasicMaterial({ map: tex, color: 0xd0d0d0 }));
    sg.position.set(S.x0 + 33, y0 + 5.9, S.z1 + 0.05); scene.add(sg);
    for (const b of [[S.x0 - 0.1, S.x1 + 0.1, S.z0 - 0.1, S.z0 + 0.1], [S.x0 - 0.1, S.x1 + 0.1, S.z1 - 0.1, S.z1 + 0.1], [S.x0 - 0.1, S.x0 + 0.1, S.z0, S.z1], [S.x1 - 0.1, S.x1 + 0.1, S.z0, S.z1]]) {
      const o = { x0: b[0], x1: b[1], z0: b[2], z1: b[3], h: y0 + 2.2, kind: 'solid', isBox: true };
      City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1);
    }
    this.cAsk = { x: this.cBooth.x, z: S.z1 + 1.6 }; this.tAsk = { x: this.tBooth.x, z: S.z0 - 1.6 };
  },
  isOpen() { const h = Time.hour; return h >= THRILL.open[0] && h < THRILL.open[1]; },
  // ---------- the people: in line at both booths, wandering the paths, stopping to watch the coaster ----------
  crowd(dt, on) {
    this.peds = (this.peds || []).filter(p => !p.removed && !p.dead);
    if (!on) { if (this.peds.length) { for (const p of this.peds) p.remove(); this.peds = []; } return; }
    if (this.peds.length >= 26 || Humans.free.length < 14 || (this.spawnT = (this.spawnT || 0) - dt) > 0) return;
    this.spawnT = 0.12;
    const S = this.site, k = this.peds.length;
    // (the lines first: five at the coaster's booth, four at the tower's, out on the sidewalk)
    let x, z, h, w;
    if (k < 5) { x = this.cAsk.x - 0.9 * k - 0.3; z = this.cAsk.z + 0.2; h = Math.PI / 2; w = { q: 'c', i: k }; }
    else if (k < 9) { x = this.tAsk.x + 0.9 * (k - 5) + 0.3; z = this.tAsk.z - 0.2; h = -Math.PI / 2; w = { q: 't', i: k - 5 }; }
    else { const pt = this.pathPt(); x = pt.x; z = pt.z; h = rand(0, TAU); w = { t: rand(0, 6) }; }
    if (Math.hypot(x - Player.x, z - Player.z) < 3) return;
    const p = Peds.spawnAt(x, z, { state: 'thrill', tag: 'thrill', noMind: true, h, look: fillLook({ carry: Math.random() < 0.25 ? 'cup' : null, phone: Math.random() < 0.3, shorts: Math.random() < 0.5, hat: Math.random() < 0.2 ? 'cap' : false }) });
    if (!p) return;
    p.thr = Object.assign({ tx: x, tz: z }, w); p.speed = rand(1.0, 1.35); p.curious = true;
    this.peds.push(p);
  },
  // somewhere on the brick paths: the long one along the street, the one down the west side
  pathPt() { const S = this.site; return Math.random() < 0.6 ? { x: rand(S.x0 + 3, S.x1 - 3), z: rand(S.z1 - 2.7, S.z1 - 1.0) } : { x: rand(S.x0 + 2.5, S.x0 + 4.5), z: rand(S.z0 + 3, S.z1 - 3) }; },
  pedAi(p, dt) {
    const w = p.thr;
    if (!w) { p.state = 'idle'; return; }
    if (w.q) { p.wantH = w.q === 'c' ? Math.PI / 2 : -Math.PI / 2; if (Math.random() < dt * 0.02) { w.q = null; w.t = 0; } return; }
    const dx = w.tx - p.x, dz = w.tz - p.z, dd = Math.hypot(dx, dz);
    if (dd > 0.25) { const st = Math.min(dd, p.speed * dt) / dd; p.x += dx * st; p.z += dz * st; p.wantH = Math.atan2(dx, dz); p.anim.overW = 0; return; }
    // stopped: watching the coaster go round (and pointing at it), the tower drop, or just looking about
    const tr = this.cars && this.cars[0] && this.cars[0].matrix ? { x: this.cars[0].matrix.elements[12], z: this.cars[0].matrix.elements[14] } : null;
    if (w.watch && tr) p.wantH = Math.atan2(tr.x - p.x, tr.z - p.z);
    if ((w.t -= dt) > 0) return;
    const pt = this.pathPt(); w.tx = pt.x; w.tz = pt.z; w.t = rand(3, 12); w.watch = Math.random() < 0.5;
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.T) return;
    const near = Math.hypot(Player.x - (this.site.x0 + 29), Player.z - (this.site.z0 + 29)) < 400;
    // the train: round and round with people in it while it's open (yours when you ride)
    const tr = this.train, R = this.ride;
    if (R && R.kind === 'coaster') this.trainRun(tr, dt, true);
    else if (near && (this.isOpen() || tr.ph === 'run')) {
      if (tr.ph === 'wait') { tr.t -= dt; if (tr.t <= 0) { tr.ph = 'run'; tr.v = 1; } }
      else this.trainRun(tr, dt, false);
    }
    this.placeTrain(tr);
    this.crowd(dt, near && this.isOpen() && Math.hypot(Player.x - (this.site.x0 + 29), Player.z - (this.site.z0 + 29)) < 160);
    // the tower: up, wait, drop, brake, down; again
    const tw = this.tower;
    if (R && R.kind === 'tower') this.towerRun(tw, dt, true);
    else if (near && (this.isOpen() || tw.ph !== 'down')) this.towerRun(tw, dt, false);
    this.ring.position.y = this.y0 + tw.y;
  },
  trainRun(tr, dt, you) {
    const L = this.T.L;
    if (tr.ph === 'wait') return;
    const o = this._o = this.at(tr.s - THRILL.carL, this._o);
    const s = ((tr.s % L) + L) % L;
    const onLift = s >= this.liftS[0] && s < this.liftS[1], climbing = s >= this.climbS[0] && s < this.climbS[1];
    // gravity along the track (the train's middle), rolling resistance and air
    tr.v += (-GRAV * o.f.y - 0.12 - 0.0018 * tr.v * tr.v) * dt;
    if (climbing) tr.v = THRILL.lift;
    // (the tyres in the station push it out to the chain)
    else if (s < this.liftS[0] && !tr.lapped) tr.v = Math.max(tr.v, 2.5);
    else if (onLift) tr.v = Math.max(tr.v, THRILL.lift);
    // the brakes, then into the station and stop at the loading place
    if (s >= this.brakeS) tr.v = Math.max(2.4, tr.v - 9 * dt);
    if (s < this.loadS + 0.1 && tr.lapped) {
      const left = this.loadS - s;
      tr.v = Math.min(tr.v, Math.max(0, Math.sqrt(2 * 2.5 * Math.max(0, left))));
      if (left <= 0.05 || tr.v < 0.05) { tr.v = 0; tr.s = this.loadS; tr.ph = 'wait'; tr.t = you ? 1e9 : rand(12, 25); tr.lapped = false; if (you) this.rideOver(); return; }
    }
    tr.v = Math.max(tr.v, 0.8);
    const prev = s;
    tr.s += tr.v * dt;
    const s2 = ((tr.s % L) + L) % L;
    if (s2 < prev) tr.lapped = true;
    if (s > this.liftS[1] && !tr.lapped && s < this.brakeS) tr.out = true;
    // sound: the chain going up, the wind and the screams coming down
    if (you || Math.hypot(o.p.x - Player.x, o.p.z - Player.z) < 120) this.trainSound(tr, onLift, o, dt, you);
  },
  placeTrain(tr) {
    for (let c = 0; c < this.cars.length; c++) {
      const oc = this._ocs || (this._ocs = []), g = this.cars[c], o = oc[c] = this.at(tr.s - c * THRILL.carL, oc[c]);
      const M4 = this._m4 || (this._m4 = new THREE.Matrix4());
      M4.makeBasis(o.r.clone().negate(), o.u, o.f); M4.setPosition(o.p.x, o.p.y, o.p.z);
      g.matrixAutoUpdate = false; g.matrix.copy(M4); g.matrixWorldNeedsUpdate = true;
      if (g.mySeat) g.mySeat.visible = !(this.ride && this.ride.kind === 'coaster');
    }
  },
  towerRun(tw, dt, you) {
    const top = THRILL.top;
    tw.t -= dt;
    if (tw.ph === 'down') { tw.y = 1.2; if (tw.t <= 0) { tw.ph = 'rise'; this.towerSound('rise'); } }
    else if (tw.ph === 'rise') { tw.y = Math.min(top, tw.y + 3.6 * dt); if (tw.y >= top) { tw.ph = 'hold'; tw.t = rand(3, 6.5); } }
    else if (tw.ph === 'hold') { if (tw.t <= 0) { tw.ph = 'fall'; tw.v = 0; this.towerSound('fall'); } }
    else if (tw.ph === 'fall') { tw.v += GRAV * dt; tw.y -= tw.v * dt; if (tw.y <= top - THRILL.fall) { tw.ph = 'brake'; this.towerSound('brake'); } }
    else if (tw.ph === 'brake') { tw.v = Math.max(1.5, tw.v - 2.7 * GRAV * dt); tw.y -= tw.v * dt; if (tw.v <= 1.5) tw.ph = 'lower'; }
    else if (tw.ph === 'lower') { tw.y = Math.max(1.2, tw.y - 1.5 * dt); if (tw.y <= 1.2) { tw.ph = 'down'; tw.t = you ? 1e9 : rand(10, 20); if (you) this.rideOver(); } }
  },
  // ---------- the booths ----------
  atBooth(A) { return A && !this.ride && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 2.0; },
  prompt(key) {
    const c = this.atBooth(this.cAsk), t = !c && this.atBooth(this.tAsk);
    if (!c && !t) return null;
    if (!this.isOpen()) return 'Ironworks Thrill Park: open 10 till 11';
    if (c) return `${key('E')} Ride the Ironclad, the roller coaster: front seat ($${THRILL.coaster})`;
    return `${key('E')} Ride the Anvil, the 55 m drop tower ($${THRILL.drop})`;
  },
  interact() {
    const c = this.atBooth(this.cAsk), t = !c && this.atBooth(this.tAsk);
    if ((!c && !t) || !this.isOpen()) return false;
    if (!Money.pay(c ? THRILL.coaster : THRILL.drop)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    if (c) this.rideCoaster(); else this.rideTower();
    return true;
  },
  // ---------- riding ----------
  rideCoaster() {
    const tr = this.train;
    tr.s = this.loadS; tr.v = 0; tr.ph = 'wait'; tr.lapped = false;
    const R = this.ride = { kind: 'coaster', t: 0, yaw: 0, pitch: 0, go: 3.5 };
    this.startAct('The Ironclad', (key) => `The Ironclad · look about with the mouse · ${key('E')} Skip to the end`);
    HUD.toast('Front seat. The lap bar comes down with a clunk...');
    Game.later(3.5, () => { if (this.ride === R) { tr.ph = 'run'; tr.v = 1; this.clunk(); } });
  },
  rideTower() {
    const tw = this.tower;
    tw.y = 1.2; tw.v = 0; tw.ph = 'down'; tw.t = 3;
    this.ride = { kind: 'tower', t: 0, yaw: 0, pitch: 0 };
    this.startAct('The Anvil', (key) => `The Anvil · ${this.tower.ph === 'hold' ? 'any second now...' : 'look about with the mouse'} · ${key('E')} Skip to the end`);
    HUD.toast('Into the seat, the shoulder bar locked down. Your feet hang free');
  },
  startAct(name, prompt) {
    const S = this.site, R = this.ride;
    Acts.start({ name, smooth: true, cutIn: true, end: R.kind === 'coaster' ? { x: this.cAsk.x - 1.2, z: this.cAsk.z + 0.6, h: 0 } : { x: this.tAsk.x + 1.2, z: this.tAsk.z - 0.6, h: Math.PI }, steps: [{
      label: name, dur: 1e9, x: R.kind === 'coaster' ? S.x0 + 33 : this.towerAt.x, z: R.kind === 'coaster' ? S.z0 + 54 : this.towerAt.z + 2,
      drive: (a, dt) => {
        R.t += dt;
        a.over = POSES.coasterSit; a.overW = 1;
        const p = this.seatPos();
        Player.x = p.x; Player.z = p.z; Player.y = p.y - 0.4;
        if (Player.rig) Player.rig.fade = 0;
        if (R.over && R.t > R.over) Acts.cur.endAt = 0;
        return 0;
      },
      prompt,
    }], done: (skipped) => this.done(skipped) });
  },
  rideOver() { const R = this.ride; if (R && !R.over) R.over = R.t + 1.2; },
  done(skipped) {
    const R = this.ride;
    this.ride = null;
    if (Player.rig) Player.rig.fade = undefined;
    camera.up.set(0, 1, 0);
    if (R && R.kind === 'coaster') { this.train.ph = 'wait'; this.train.s = this.loadS; this.train.v = 0; this.train.t = rand(10, 20); }
    if (R && R.kind === 'tower') { this.tower.ph = 'down'; this.tower.y = 1.2; this.tower.t = rand(8, 15); }
    this.wind(0);
    const D = Save.d.thrill = Save.d.thrill || { coaster: 0, tower: 0 };
    if (R) D[R.kind]++;
    Save.write();
    HUD.toast(R && R.kind === 'coaster' ? (skipped ? 'Back in the station, legs a bit wobbly' : 'Back in the station. Your legs are jelly. Again?') : 'Back on the ground. Your stomach catches up a second later');
  },
  // your seat: front car, front row, on the left; or the drop tower's seat facing south, to the sea
  seatPos() {
    const R = this.ride;
    if (R.kind === 'coaster') { const o = this.at(this.train.s, this._os); this._os = o; return { x: o.p.x + o.r.x * 0.3 + o.f.x * 0.3 + o.u.x * 0.4, y: o.p.y + o.u.y * 0.4, z: o.p.z + o.r.z * 0.3 + o.f.z * 0.3 + o.u.z * 0.4, o }; }
    const T = this.towerAt;
    return { x: T.x, y: this.y0 + this.tower.y + 0.3, z: T.z + 1.75 };
  },
  // the view from your seat (the mouse looks about)
  camera(dt) {
    const R = this.ride;
    if (!R) return false;
    R.yaw = clamp(R.yaw - Input.mdx * 0.0026 * Save.d.settings.sens, -1.9, 1.9);
    R.pitch = clamp(R.pitch - Input.mdy * 0.0026 * Save.d.settings.sens, -1.1, 0.9);
    Input.mdx = 0; Input.mdy = 0;
    const c = camera.position, v = this._v || (this._v = new THREE.Vector3()), look = this._lk || (this._lk = new THREE.Vector3());
    if (R.kind === 'coaster') {
      const o = this.at(this.train.s, this._oc2); this._oc2 = o;
      c.copy(o.p).addScaledVector(o.u, 1.42).addScaledVector(o.r, 0.3).addScaledVector(o.f, 0.42);
      // looking ahead, turned by the mouse about the car's own up and side
      v.copy(o.f).applyAxisAngle(o.u, R.yaw); v.applyAxisAngle(o.r, R.pitch - 0.05);
      look.copy(c).add(v);
      camera.up.copy(o.u);
      camera.lookAt(look);
    } else {
      const T = this.towerAt, tw = this.tower, y = this.y0 + tw.y;
      c.set(T.x, y + 1.25, T.z + 2.0);
      const dip = tw.ph === 'fall' || tw.ph === 'brake' ? -0.75 : tw.ph === 'hold' ? -0.35 : -0.1;
      const yaw = R.yaw, pit = clamp(R.pitch + dip, -1.3, 1.0);
      look.set(c.x + Math.sin(yaw) * Math.cos(pit), c.y + Math.sin(pit), c.z + Math.cos(yaw) * Math.cos(pit));
      camera.up.set(0, 1, 0);
      camera.lookAt(look);
      // (shaking a little on the brakes)
      if (tw.ph === 'brake') { c.x += rand(-0.03, 0.03); c.y += rand(-0.03, 0.03); }
    }
    CameraRig.tx = Player.x; CameraRig.ty = Player.y + 1; CameraRig.tz = Player.z;
    if (Math.abs(camera.fov - 72) > 0.05) { camera.fov = 72; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    return true;
  },
  // ---------- sound ----------
  trainSound(tr, onLift, o, dt, you) {
    if (!Audio.ready || !Audio.ctx) return;
    const t = Audio.ctx.currentTime, d = you ? 0 : Math.hypot(o.p.x - camera.position.x, o.p.z - camera.position.z), k = clamp(1 - d / 120, 0, 1);
    // the chain: a clack every so often
    if (onLift && tr.v < 4) { tr.clk = (tr.clk || 0) + tr.v * dt; if (tr.clk > 0.5) { tr.clk = 0; Audio.noise(t, 0.03, 0.05 * k, 'bandpass', 1800, 2); Audio.noise(t, 0.05, 0.04 * k, 'lowpass', 300, 1); } }
    // the roar of the wheels and the wind
    if (you) this.wind(clamp((tr.v - 4) / 16, 0, 1));
    else if (tr.v > 8 && Math.random() < dt * 4) Audio.noise(t, 0.3, 0.03 * k * clamp(tr.v / 20, 0, 1), 'lowpass', 400, 0.8);
    // screams, going down the big ones
    if (tr.v > 14 && !tr.screamed && o.f.y < -0.4) { tr.screamed = true; this.scream(k); Game.later(5, () => { tr.screamed = false; }); }
  },
  wind(k) {
    if (!Audio.ready || !Audio.ctx) return;
    const ctx = Audio.ctx;
    if (!this.windN && k > 0) {
      const src = ctx.createBufferSource(); src.buffer = Audio.noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 0.6;
      const g = ctx.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(Audio.sfx); src.start();
      this.windN = { src, f, g };
    }
    if (!this.windN) return;
    const t = ctx.currentTime;
    this.windN.g.gain.setTargetAtTime(0.09 * k, t, 0.15); this.windN.f.frequency.setTargetAtTime(400 + 900 * k, t, 0.2);
    if (k <= 0 && !this.ride) { const N = this.windN; this.windN = null; try { N.src.stop(t + 0.5); } catch (e) { /* (already stopped) */ } }
  },
  scream(k) {
    if (!Audio.ready || !Audio.ctx) return;
    const t = Audio.ctx.currentTime;
    for (let i = 0; i < 5; i++) { const t0 = t + rand(0, 0.5), f = rand(900, 1500); Audio.tone(t0, f, rand(0.8, 1.6), 0.012 * k, 'sawtooth', null, 0.08, f * rand(0.7, 0.9)); Audio.noise(t0, rand(0.8, 1.4), 0.02 * k, 'bandpass', f * 1.6, 3); }
  },
  towerSound(ph) {
    if (!Audio.ready || !Audio.ctx) return;
    const d = Math.hypot(this.towerAt.x - camera.position.x, this.towerAt.z - camera.position.z), k = clamp(1 - d / 150, 0, 1) || (this.ride && this.ride.kind === 'tower' ? 1 : 0);
    const t = Audio.ctx.currentTime, you = this.ride && this.ride.kind === 'tower' ? 1 : k;
    if (ph === 'rise') Audio.tone(t, 70, 14, 0.04 * you, 'sawtooth', null, 0.5, 85);
    if (ph === 'fall') { Audio.noise(t, 2.6, 0.1 * you, 'bandpass', 700, 0.5, 1600); this.scream(you); }
    if (ph === 'brake') Audio.noise(t, 1.6, 0.08 * you, 'highpass', 2200, 0.7);
  },
  clunk() { if (!Audio.ready || !Audio.ctx) return; Audio.noise(Audio.ctx.currentTime, 0.12, 0.08, 'lowpass', 300, 1); },
};
