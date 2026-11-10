// ============================================================
// V84: Bayside Karting, an outdoor kart track in the Ironworks (block 1,9, what were yards and a warehouse). A
// twisty 235 m circuit fills the block behind a fence: grey asphalt, red-and-white kerbs on the corners, walls of
// tyres along both sides, the start gantry with its lights over the long straight, a booth at the corner on the
// street. Open 10 in the morning till 10 at night.
// E at the booth ($25): a helmet, a kart, and a race against five others, four laps. You start at the back of the
// grid. The lights go red, red, red, green, and it's flat out: W to go, S to brake, A and D to steer. Tyres bounce
// you back if you hit them (and cost you speed), so do the others if you bump them. Overtake where you can; the
// tight hairpin on the left is the place. Lap times on the screen, your place, and at the end the result and your
// best lap, which is kept. While you race the clock goes by slower.
// ============================================================
const KART_SITES = { '1,9': true };
const KART = { price: 25, laps: 4, open: [10, 22], hw: 3.0, wall: 2.8, n: 6, top: 15.5, acc: 6.2, brake: 11, grip: 13, L: 1.05 };
// the circuit, from the block's inside corner (x0, z0): a closed curve through these points
const KART_PTS = [[9, 52], [30, 53], [47, 51.5], [53, 45], [51, 37], [42, 34], [32, 37], [24, 39.5], [17.5, 34], [19.5, 25], [28, 21], [42, 24], [51, 17], [49, 8], [40, 5.5], [24, 6], [11, 7.5], [5.5, 17], [5.5, 40]];
POSES.kartSit = mkPose({ ground: 0, hipY: 0.13, bodyPitch: -0.38, nX: 0.32, lFl0: -1.42, lAb0: 0.1, kFl0: 0.22, fFl0: 0.3, lFl1: -1.42, lAb1: 0.1, kFl1: 0.22, fFl1: 0.3,
  aFl0: -0.75, aAb0: 0.14, eFl0: -0.35, aFl1: -0.75, aAb1: 0.14, eFl1: -0.35 });
const KART_NAMES = ['Rossi', 'Okafor', 'Lindqvist', 'Marchetti', 'Tanaka', 'Duarte', 'Brennan', 'Kowal', 'Haddad'];
const KART_COLS = ['#e8323a', '#1f5fb8', '#f2c12e', '#2a9a4a', '#ff7a1a', '#8a3ab8'];
const Karting = {
  site: null, built: false, race: null,
  // ---------- the circuit ----------
  init() {
    const S = this.site;
    if (!S) return;
    const ox = S.x0, oz = S.z0, y0 = this.y0 = groundHeight((S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2);
    // the centre line, every half metre (Catmull-Rom through the points, closed)
    const raw = [], n = KART_PTS.length;
    for (let i = 0; i < n; i++) {
      const a = KART_PTS[(i - 1 + n) % n], b = KART_PTS[i], c = KART_PTS[(i + 1) % n], d = KART_PTS[(i + 2) % n];
      for (let t = 0; t < 1; t += 0.02) { const t2 = t * t, t3 = t2 * t; raw.push([0, 1].map(k => 0.5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t3))); }
    }
    let L = 0; const cum = [0];
    for (let i = 1; i <= raw.length; i++) { const p = raw[i - 1], q = raw[i % raw.length]; L += Math.hypot(q[0] - p[0], q[1] - p[1]); cum.push(L); }
    const N = Math.round(L / 0.5), X = new Float32Array(N), Z = new Float32Array(N);
    let j = 0;
    for (let i = 0; i < N; i++) {
      const s = i / N * L;
      while (cum[j + 1] < s) j++;
      const p = raw[j], q = raw[(j + 1) % raw.length], f = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
      X[i] = ox + p[0] + (q[0] - p[0]) * f; Z[i] = oz + p[1] + (q[1] - p[1]) * f;
    }
    // (start the count at the middle of the long straight, where the line is)
    const k0 = Math.round(N * 0.06);
    const T = this.T = { N, L, X: new Float32Array(N), Z: new Float32Array(N), H: new Float32Array(N), K: new Float32Array(N), V: new Float32Array(N) };
    for (let i = 0; i < N; i++) { T.X[i] = X[(i + k0) % N]; T.Z[i] = Z[(i + k0) % N]; }
    for (let i = 0; i < N; i++) { const a = (i + 1) % N, b = (i - 1 + N) % N; T.H[i] = Math.atan2(T.X[a] - T.X[b], T.Z[a] - T.Z[b]); }
    for (let i = 0; i < N; i++) { const a = T.H[(i + 4) % N], b = T.H[(i - 4 + N) % N]; T.K[i] = Math.abs(wrapAngle(a - b)) / 4; }
    // the speed each bit can be taken at (looking a little ahead), for the other drivers
    for (let i = 0; i < N; i++) { let v = KART.top; for (let k = 0; k < 24; k++) { const c = T.K[(i + k) % N] / 0.5; if (c > 1e-3) v = Math.min(v, Math.sqrt(KART.grip * 0.82 / c) + k * 0.12); } T.V[i] = v; }
    this.build(ox, oz, y0);
  },
  // the lateral normal at sample i (pointing to the left of the direction of travel)
  nrm(i) { const h = this.T.H[i]; return [Math.cos(h), -Math.sin(h)]; },
  build(ox, oz, y0) {
    const S = this.site, T = this.T, N = T.N, B = new PBRBuilder();
    // (flat pieces, always facing up, whichever way round the corners were given)
    const up = (a, b, c, d, col, rm) => { const cy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (cy >= 0) B.quad(a, b, c, d, col, rm); else B.quad(a, d, c, b, col, rm); };
    const asph = _c('#2f3033'), base = _c('#5c6460'), red = _c('#d8263a'), white = _c('#f2efe6'), grass = _c('#3d6b3a');
    // the ground: green inside and round it, the track on top, the kerbs on the corners
    B.box(S.x0, S.x1, y0 + 0.005, y0 + 0.02, S.z0, S.z1, grass, RM.fabric);
    const yT = y0 + 0.035, yK = y0 + 0.05;
    for (let i = 0; i < N; i++) {
      const a = i, b = (i + 1) % N, [nax, naz] = this.nrm(a), [nbx, nbz] = this.nrm(b), hw = KART.hw;
      const A = (k, nx, nz, w, y) => [T.X[k] + nx * w, y, T.Z[k] + nz * w];
      up(A(a, nax, naz, hw + 0.5, yT), A(b, nbx, nbz, hw + 0.5, yT), A(b, nbx, nbz, -hw - 0.5, yT), A(a, nax, naz, -hw - 0.5, yT), asph, RM.conc);
      if (T.K[i] > 0.05) for (const sd of [1, -1]) { const col = Math.floor(i / 3) % 2 ? red : white; up(A(a, nax, naz, sd * (hw - 0.55), yK), A(b, nbx, nbz, sd * (hw - 0.55), yK), A(b, nbx, nbz, sd * (hw + 0.05), yK), A(a, nax, naz, sd * (hw + 0.05), yK), col, RM.paint); }
    }
    // the start line, chequered, and the grid's boxes behind it
    { const [nx, nz] = this.nrm(0); for (let r = 0; r < 2; r++) for (let c = -6; c < 6; c++) { const w0 = c * 0.5, w1 = w0 + 0.5, s0 = r * 0.5, h = T.H[0], fx = Math.sin(h), fz = Math.cos(h), col = (r + c) % 2 ? white : _c('#16171a'); const P = (w, s) => [T.X[0] + nx * w + fx * s, yK + 0.002, T.Z[0] + nz * w + fz * s]; up(P(w0, s0), P(w0, s0 + 0.5), P(w1, s0 + 0.5), P(w1, s0), col, RM.paint); } }
    this.grid = [];
    for (let g = 0; g < KART.n; g++) { const i = (N - 8 - g * 7 + N) % N, [nx, nz] = this.nrm(i), w = g % 2 ? -1.3 : 1.3; this.grid.push({ i, x: T.X[i] + nx * w, z: T.Z[i] + nz * w, h: T.H[i] }); const h = T.H[i], fx = Math.sin(h), fz = Math.cos(h), gx = T.X[i] + nx * w, gz = T.Z[i] + nz * w; up([gx + nx * 0.8 + fx * 1.2, yK, gz + nz * 0.8 + fz * 1.2], [gx - nx * 0.8 + fx * 1.2, yK, gz - nz * 0.8 + fz * 1.2], [gx - nx * 0.8 + fx * 1.05, yK, gz - nz * 0.8 + fz * 1.05], [gx + nx * 0.8 + fx * 1.05, yK, gz + nz * 0.8 + fz * 1.05], white, RM.paint); }
    // the gantry over the line: two posts, the beam, the lights box (lit in update)
    { const [nx, nz] = this.nrm(0), x = T.X[0], z = T.Z[0], w = KART.hw + 1.2; for (const s of [1, -1]) B.cyl(x + nx * w * s, z + nz * w * s, 0.12, 0.12, y0, y0 + 4.2, _c('#3a3c40'), RM.metal, 8); B.obox(x, z, 0.4, w * 2 + 0.3, y0 + 3.9, y0 + 4.4, Math.atan2(nx, nz), _c('#16171a'), RM.metal); }
    // the fence round the block, the booth at the corner on the street, light poles at the corners
    const fc = _c('#6a6e72');
    for (let x = S.x0; x <= S.x1 + 0.01; x += 3) for (const z of [S.z0, S.z1]) B.cyl(x, z, 0.04, 0.04, y0, y0 + 2.2, fc, RM.metal, 5, false);
    for (let z = S.z0; z <= S.z1 + 0.01; z += 3) for (const x of [S.x0, S.x1]) B.cyl(x, z, 0.04, 0.04, y0, y0 + 2.2, fc, RM.metal, 5, false);
    const bx = S.x1 - 2.4, bz = S.z1 - 1.6;
    B.box(bx - 1.6, bx + 1.6, y0, y0 + 2.6, bz - 1.2, bz + 1.2, _c('#e8e2d2'), RM.stucco);
    B.box(bx - 1.9, bx + 1.9, y0 + 2.6, y0 + 2.8, bz - 1.5, bz + 1.6, _c('#d8263a'), RM.paint);
    B.box(bx - 1.2, bx + 1.2, y0 + 1.0, y0 + 1.06, bz + 1.2, bz + 1.6, _c('#8a6a4a'), RM.wood);
    for (const [px, pz] of [[S.x0 + 1, S.z0 + 1], [S.x1 - 1, S.z0 + 1], [S.x0 + 1, S.z1 - 1], [S.x0 + 29, S.z0 + 29]]) { B.cyl(px, pz, 0.12, 0.09, y0, y0 + 9, _c('#3a3c40'), RM.metal, 8); B.box(px - 0.5, px + 0.5, y0 + 9, y0 + 9.3, pz - 0.3, pz + 0.3, _c('#2a2c30'), RM.metal); }
    const m = this.mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'karting' })); m.receiveShadow = true; m.castShadow = true; scene.add(m);
    // the chain-link: see-through panels between the posts
    const fg = new THREE.BufferGeometry(), fp = [], H = y0 + 2.2;
    const panel = (ax, az, bx2, bz2) => fp.push(ax, y0, az, bx2, y0, bz2, bx2, H, bz2, ax, y0, az, bx2, H, bz2, ax, H, az);
    panel(S.x0, S.z0, S.x1, S.z0); panel(S.x1, S.z1, S.x0, S.z1); panel(S.x0, S.z1, S.x0, S.z0); panel(S.x1, S.z0, S.x1, S.z1);
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.computeVertexNormals();
    this.fence = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0x8a8e92, transparent: true, opacity: 0.28, roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide, depthWrite: false })); scene.add(this.fence);
    // the tyre walls: stacks along both sides of the track, black with a painted one now and then
    const pos = [];
    for (let i = 0; i < N; i++) for (const sd of [1, -1]) {
      const [nx, nz] = this.nrm(i), x = T.X[i] + nx * sd * (KART.hw + 0.85), z = T.Z[i] + nz * sd * (KART.hw + 0.85);
      // (not where the other side of the track's tyres already are)
      if (pos.some(p => Math.abs(p[0] - x) < 0.6 && Math.abs(p[1] - z) < 0.6)) continue;
      if (this.nearest(x, z).d < KART.hw + 0.85) continue;
      pos.push([x, z, i]);
    }
    const tg = new THREE.CylinderGeometry(0.3, 0.3, 0.62, 12); tg.translate(0, 0.31, 0);
    const tm = this.tyres = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), pos.length);
    const M4 = new THREE.Matrix4(), C = new THREE.Color();
    pos.forEach(([x, z, i], k) => { M4.makeTranslation(x, y0, z); tm.setMatrixAt(k, M4); C.set(k % 9 === 0 ? (T.K[i] > 0.05 ? '#d8263a' : '#1f5fb8') : k % 9 === 4 ? '#f2efe6' : '#1c1c1e'); tm.setColorAt(k, C); });
    tm.castShadow = true; tm.receiveShadow = true; scene.add(tm);
    // the sign on the fence over the booth, out to the street
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#16171a'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#d8263a'; g.fillRect(0, 0, 512, 10); g.fillRect(0, 86, 512, 10);
    g.fillStyle = '#f2efe6'; g.font = '800 54px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAYSIDE KARTING', 256, 50, 490);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: tex, color: 0xd0d0d0 }));
    sg.position.set(S.x1 - 10, y0 + 3.0, S.z1 + 0.05); scene.add(sg);
    // the start lights: five lamps in the box over the line
    this.lamps = [];
    { const [nx, nz] = this.nrm(0), h = T.H[0], fx = Math.sin(h), fz = Math.cos(h); for (let k = -2; k <= 2; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0x220808 })); l.position.set(T.X[0] + nx * k * 0.5 - fx * 0.22, y0 + 4.15, T.Z[0] + nz * k * 0.5 - fz * 0.22); scene.add(l); this.lamps.push(l); } }
    // the fence keeps cars and people out (thin walls, so you can be put inside it to race)
    for (const b of [[S.x0 - 0.1, S.x1 + 0.1, S.z0 - 0.1, S.z0 + 0.1], [S.x0 - 0.1, S.x1 + 0.1, S.z1 - 0.1, S.z1 + 0.1], [S.x0 - 0.1, S.x0 + 0.1, S.z0, S.z1], [S.x1 - 0.1, S.x1 + 0.1, S.z0, S.z1], [bx - 1.6, bx + 1.6, bz - 1.2, bz + 1.2]]) {
      const o = { x0: b[0], x1: b[1], z0: b[2], z1: b[3], h: y0 + 2.2, kind: 'solid', isBox: true };
      City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1);
    }
    this.askAt = { x: bx, z: S.z1 + 1.6 };
  },
  // the nearest bit of centre line to a point (searching round a guess, or everywhere): its index, the side
  // distance (left +) and the distance
  nearest(x, z, guess = -1, span = 40) {
    const T = this.T, N = T.N;
    let best = -1, bd = 1e18;
    if (guess < 0) { for (let i = 0; i < N; i++) { const d = (T.X[i] - x) ** 2 + (T.Z[i] - z) ** 2; if (d < bd) { bd = d; best = i; } } }
    else for (let k = -span; k <= span; k++) { const i = (guess + k + N) % N, d = (T.X[i] - x) ** 2 + (T.Z[i] - z) ** 2; if (d < bd) { bd = d; best = i; } }
    const [nx, nz] = this.nrm(best);
    return { i: best, lat: (x - T.X[best]) * nx + (z - T.Z[best]) * nz, d: Math.sqrt(bd) };
  },
  isOpen() { const h = Time.hour; return h >= KART.open[0] && h < KART.open[1]; },
  update(dt) {
    if (!this.T) return;
    const R = this.race;
    if (R) this.tick(dt);
  },
  // ---------- the booth ----------
  atBooth() { const A = this.askAt; return A && !this.race && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 2.0; },
  prompt(key) {
    if (!this.atBooth()) return null;
    if (!this.isOpen()) return 'Bayside Karting: open 10 till 10';
    const best = Save.d.karts && Save.d.karts.best;
    return `${key('E')} Race at Bayside Karting: four laps against five others ($${KART.price})${best ? ` · your best lap ${this.fmt(best)}` : ''}`;
  },
  interact() {
    if (!this.atBooth() || !this.isOpen()) return false;
    if (!Money.pay(KART.price)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    this.start();
    return true;
  },
  fmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; },
  // ---------- a kart ----------
  makeKart(col) {
    const B = new PBRBuilder(), c = _c(col), dk = _c('#1c1c1e'), mt = _c('#9a9ea4');
    // the frame and floor, the side pods, the nose and its bumper, the seat, the wheel, the engine at the back
    B.box(-0.5, 0.5, 0.08, 0.12, -0.75, 0.7, mt, RM.metal);
    for (const s of [-1, 1]) B.box(s * 0.48, s * 0.68, 0.1, 0.3, -0.35, 0.45, c, RM.plastic);
    B.box(-0.45, 0.45, 0.1, 0.28, 0.7, 0.98, c, RM.plastic);
    B.box(-0.3, 0.3, 0.28, 0.42, 0.55, 0.8, c, RM.plastic);
    B.box(-0.62, 0.62, 0.12, 0.2, -0.98, -0.9, dk, RM.plastic);
    B.box(-0.22, 0.22, 0.1, 0.24, -0.4, -0.05, dk, RM.plastic);
    B.box(-0.22, 0.22, 0.24, 0.62, -0.42, -0.32, dk, RM.plastic);
    B.cyl(0, 0.38, 0.03, 0.03, 0.2, 0.55, dk, RM.plastic, 6);
    B.obox(0, 0.33, 0.32, 0.06, 0.56, 0.6, 0, dk, RM.plastic);
    B.box(0.15, 0.45, 0.12, 0.42, -0.85, -0.5, _c('#5a5c60'), RM.metal);
    // the number board on the nose
    B.box(-0.18, 0.18, 0.42, 0.44, 0.6, 0.76, _c('#f2efe6'), RM.paint);
    const g = new THREE.Group();
    const body = new THREE.Mesh(B.build(), pbrMaterial({ key: 'kart' })); body.castShadow = true; g.add(body);
    const wg = this.wheelGeo || (this.wheelGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.2, 14).rotateZ(Math.PI / 2));
    const wm = this.wheelMat || (this.wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.8 }));
    g.wheels = [];
    for (const [x, z, w] of [[-0.64, 0.62, 0.17], [0.64, 0.62, 0.17], [-0.66, -0.68, 0.24], [0.66, -0.68, 0.24]]) { const m = new THREE.Mesh(wg, wm); m.scale.x = w / 0.2; m.position.set(x, 0.14, z); m.castShadow = true; g.add(m); g.wheels.push(m); }
    scene.add(g);
    return g;
  },
  // ---------- the race ----------
  start() {
    const T = this.T, R = this.race = { t: -4.2, karts: [], done: false, finishers: [], lit: 0, go: false };
    const names = KART_NAMES.slice().sort(() => Math.random() - 0.5);
    for (let k = 0; k < KART.n; k++) {
      const G = this.grid[k], you = k === KART.n - 1;
      const K = { x: G.x, z: G.z, h: G.h, v: 0, i: G.i, lap: 0, you, lane: G.i % 2 ? 1 : -1, skill: you ? 1 : rand(0.9, 0.985) - k * 0.004, name: you ? 'You' : names[k], col: you ? '#f2efe6' : KART_COLS[k % KART_COLS.length], lapT: 0, best: 0, steer: 0, spin: 0, laps: [], done: false };
      K.g = this.makeKart(K.col);
      K.helmet = Helmets.make(false);
      if (!you) {
        const p = Peds.spawnAt(K.x, K.z, { state: 'sky', tag: 'kart', noMind: true, h: K.h, look: fillLook({ jacket: true, jacketCol: K.col, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
        if (p) { p.fixY = this.y0 + 0.08; p.keepOver = true; p.curious = false; p.anim.over = POSES.kartSit; p.anim.overW = 1; K.p = p; }
      }
      R.karts.push(K);
      this.place(K);
    }
    R.me = R.karts[KART.n - 1]; this.camInit = false;
    const M = R.me;
    Acts.start({ name: 'Karting', smooth: false, cutIn: true, end: { x: this.askAt.x - 1.2, z: this.askAt.z + 0.6, h: 0 }, steps: [{
      label: 'Racing', dur: 1e9, x: M.x, z: M.z, h: M.h, y: this.y0 + 0.08,
      drive: (a) => { a.over = POSES.kartSit; a.overW = 1; Player.x = M.x - Math.sin(M.h) * 0.2; Player.z = M.z - Math.cos(M.h) * 0.2; Player.y = this.y0 + 0.08; Player.h = M.h; if (R.done && R.t > R.endAt) Acts.cur.endAt = 0; return 0; },
      prompt: (key) => R.done ? 'Back to the pits' : `${key('E')} Pull into the pits (retire)`,
    }], done: (skipped) => this.finish(skipped) });
    HUD.mission('Bayside Karting', 'Four laps. W to go, S to brake, A and D to steer');
    HUD.hint && HUD.hint('karts', 'W go, S brake, A/D steer. The tyre walls bounce you back and cost you speed.');
    this.engine(true);
  },
  place(K) {
    K.g.position.set(K.x, this.y0 + 0.02, K.z); K.g.rotation.set(0, K.h, 0);
    for (let w = 0; w < 4; w++) { K.g.wheels[w].rotation.x += K.v * 0.016 / 0.14; if (w < 2) K.g.wheels[w].rotation.y = K.steer * 0.5; }
    if (K.p && !K.p.removed) { K.p.x = K.x - Math.sin(K.h) * 0.2; K.p.z = K.z - Math.cos(K.h) * 0.2; K.p.h = K.p.wantH = K.h; }
  },
  tick(dt) {
    const R = this.race, T = this.T, N = T.N;
    R.t += dt;
    Time.slow = 0.12;
    // the lights: red, red, red, (the last two), green
    if (!R.go) {
      const lit = clamp(Math.floor((R.t + 4.2) / 0.9), 0, 5);
      if (lit !== R.lit) { R.lit = lit; this.lamps.forEach((l, k) => l.material.color.setHex(k < lit ? 0xff2010 : 0x220808)); this.beep(false); }
      if (R.t >= 0) { R.go = true; this.lamps.forEach(l => l.material.color.setHex(0x20ff40)); this.beep(true); HUD.toast('Go go go!'); Game.later(2, () => this.lamps.forEach(l => l.material.color.setHex(0x220808))); }
    }
    for (const K of R.karts) {
      if (R.go && !(K.done && K.v < 0.1)) (K.you && !K.done ? this.youDrive(K, dt) : this.aiDrive(K, dt));
      K.x += Math.sin(K.h) * K.v * dt; K.z += Math.cos(K.h) * K.v * dt;
      // the tyres: back onto the track, slower, turned along it
      const q = this.nearest(K.x, K.z, K.i);
      const di = q.i - K.i;
      if (di < -N / 2) K.lap++;
      else if (di > N / 2) K.lap--;
      K.i = q.i;
      if (Math.abs(q.lat) > KART.wall) {
        const [nx, nz] = this.nrm(q.i), s = Math.sign(q.lat), over = Math.abs(q.lat) - KART.wall;
        K.x -= nx * s * over; K.z -= nz * s * over;
        if (K.v > 2.5) { this.bump(K, K.v); K.v *= 0.55; }
        K.h = dampAngle(K.h, T.H[q.i] + (K.v < 0 ? Math.PI : 0), 6, dt) - s * 0.02;
      }
      // laps
      if (K.lap > (K.lapSeen || 0)) {
        K.lapSeen = K.lap;
        if (K.lap > 1) { const lt = R.t - K.lapT; K.laps.push(lt); if (!K.best || lt < K.best) K.best = lt; if (K.you && !K.done) HUD.toast(`Lap ${K.lap - 1}: ${this.fmt(lt)}${K.best === lt && K.lap > 2 ? ' (your best)' : ''}`); }
        K.lapT = R.t;
        if (K.lap > KART.laps && !K.done) { K.done = true; R.finishers.push(K); if (K.you) this.youFinished(); }
      }
    }
    // bumping each other
    const ks = R.karts;
    for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
      const A = ks[a], B2 = ks[b], dx = B2.x - A.x, dz = B2.z - A.z, d = Math.hypot(dx, dz);
      if (d < 1.4 && d > 1e-3) {
        const push = (1.4 - d) / 2, ux = dx / d, uz = dz / d;
        A.x -= ux * push; A.z -= uz * push; B2.x += ux * push; B2.z += uz * push;
        // (whoever's behind loses a little)
        const back = (Math.sin(A.h) * ux + Math.cos(A.h) * uz) > 0 ? A : B2;
        if (Math.abs(A.v - B2.v) > 2 || (A.you || B2.you)) { back.v *= 0.93; if ((A.you || B2.you) && (R.bumpT || 0) < R.t) { R.bumpT = R.t + 0.5; this.bump(back, 3); } }
      }
    }
    for (const K of ks) this.place(K);
    // the places, the screen
    const order = ks.slice().sort((a, b) => (b.done ? 1e6 - R.finishers.indexOf(b) * 1e3 : 0) - (a.done ? 1e6 - R.finishers.indexOf(a) * 1e3 : 0) || (b.lap * N + b.i) - (a.lap * N + a.i));
    const M = R.me, pos = order.indexOf(M) + 1;
    R.pos = pos;
    if (!R.done) {
      HUD.mission('Bayside Karting', R.go ? `Lap ${clamp(M.lap, 1, KART.laps)}/${KART.laps} · P${pos} of ${KART.n}${M.best ? ` · best ${this.fmt(M.best)}` : ''}` : 'Watch the lights...');
      HUD.timer && HUD.timer(Math.max(0, R.t), true);
    }
    this.engineTick(M);
  },
  // you: the keys
  youDrive(K, dt) {
    const I = Input.state, T = this.T;
    const thr = Math.max(0, I.moveY), brk = Math.max(0, -I.moveY);
    const steerIn = clamp(I.moveX || 0, -1, 1);
    K.steer = damp(K.steer, steerIn, 9, dt);
    if (thr > 0.1) K.v += KART.acc * (1 - Math.max(0, K.v) / KART.top) * thr * dt * 1.6;
    if (brk > 0.1) K.v = K.v > 0.3 ? Math.max(0, K.v - KART.brake * brk * dt) : Math.max(-3, K.v - 3 * brk * dt);
    if (thr < 0.1 && brk < 0.1) K.v = damp(K.v, 0, 0.5, dt);
    this.turn(K, -K.steer, dt);
    void T;
  },
  // turning: the steering angle as far as the grip allows, a little scrub when you ask for more
  turn(K, st, dt) {
    const v = Math.abs(K.v);
    let rate = v / KART.L * Math.tan(st * 0.55);
    const lim = KART.grip / Math.max(1, v);
    if (Math.abs(rate) > lim) { K.v *= 1 - (Math.abs(rate) - lim) / Math.max(1e-3, Math.abs(rate)) * dt * 0.9; rate = Math.sign(rate) * lim; }
    K.h = wrapAngle(K.h + rate * Math.sign(K.v || 1) * dt);
  },
  // the others: round the line, braking for the corners, a lane each, out round anyone slower
  aiDrive(K, dt) {
    const T = this.T, N = T.N, R = this.race;
    if (K.done) { K.v = damp(K.v, 3, 1, dt); }
    const look = Math.round((4 + Math.abs(K.v) * 0.45) / 0.5), j = (K.i + look) % N;
    // (round the one ahead if it's slower)
    let lane = K.lane * (T.K[K.i] > 0.04 ? 0.3 : 1.1);
    for (const O of R.karts) { if (O === K) continue; const dx = O.x - K.x, dz = O.z - K.z, ahead = dx * Math.sin(K.h) + dz * Math.cos(K.h); if (ahead > 0 && ahead < 6 && Math.abs(dx * Math.cos(K.h) - dz * Math.sin(K.h)) < 1.6 && O.v < K.v + 0.5) { const q = this.nearest(O.x, O.z, O.i, 10); lane = q.lat > 0 ? -1.4 : 1.4; } }
    K.laneNow = damp(K.laneNow || 0, lane, 1.5, dt);
    const [nx, nz] = this.nrm(j), tx = T.X[j] + nx * K.laneNow, tz = T.Z[j] + nz * K.laneNow;
    const want = Math.atan2(tx - K.x, tz - K.z), err = wrapAngle(want - K.h);
    K.steer = damp(K.steer, clamp(-err * 2.2, -1, 1), 8, dt);
    const vt = (K.done ? 3 : T.V[K.i] * K.skill) * (R.t < 1.5 ? 0.85 : 1);
    if (K.v < vt) K.v = Math.min(vt, K.v + KART.acc * (1 - K.v / KART.top) * dt * 1.6 * (0.94 + K.skill * 0.06));
    else K.v = Math.max(vt, K.v - KART.brake * 0.8 * dt);
    this.turn(K, -K.steer, dt);
  },
  youFinished() {
    const R = this.race, M = R.me, place = R.finishers.indexOf(M) + 1;
    R.done = true; R.endAt = R.t + 4.5;
    HUD.mission(null); HUD.timer && HUD.timer(null);
    const S = Save.d.karts = Save.d.karts || { races: 0, wins: 0, best: 0 };
    S.races++; if (place === 1) S.wins++;
    const pb = M.best && (!S.best || M.best < S.best);
    if (M.best && pb) S.best = +M.best.toFixed(2);
    Save.write();
    const th = place === 1 ? 'st' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th';
    HUD.big && HUD.big(`${place}${th} of ${KART.n}`, `Best lap ${M.best ? this.fmt(M.best) : '-'}${pb ? ', your fastest yet' : ''}. ${place === 1 ? 'You win! Top step of the podium' : place <= 3 ? 'On the podium' : 'Next time'}`, place <= 3 ? 'ok' : '');
    this.cheer(place);
  },
  finish(skipped) {
    const R = this.race;
    if (!R) return;
    if (skipped && !R.done) { HUD.toast('You pull into the pits and climb out'); HUD.mission(null); HUD.timer && HUD.timer(null); }
    for (const K of R.karts) { scene.remove(K.g); if (K.helmet) scene.remove(K.helmet); if (K.p && !K.p.removed) K.p.remove(); }
    this.race = null; Time.slow = 1;
    this.engine(false);
    this.lamps.forEach(l => l.material.color.setHex(0x220808));
  },
  // the camera: behind your kart, low, looking up the track
  camera(dt) {
    const R = this.race;
    if (!R) return false;
    const M = R.me, fx = Math.sin(M.h), fz = Math.cos(M.h), c = camera.position;
    const tx = M.x - fx * 3.9, ty = this.y0 + 1.8, tz = M.z - fz * 3.9;
    if (!this.camInit || R.t < -4) { c.set(tx, ty, tz); this.camInit = true; }
    const k = 1 - Math.exp(-7 * dt); c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.z += (tz - c.z) * k;
    camera.lookAt(M.x + fx * 5, this.y0 + 0.6, M.z + fz * 5);
    CameraRig.tx = Player.x; CameraRig.ty = Player.y + 1; CameraRig.tz = Player.z;
    CameraRig.yaw = M.h + Math.PI; CameraRig.pitch = 0.2;
    if (Math.abs(camera.fov - 68) > 0.05) { camera.fov = 68; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    // the helmets, on this frame's heads
    for (const K of R.karts) {
      const rig = K.you ? Player.rig : K.p && !K.p.removed ? K.p.rig : null;
      if (!rig || !K.helmet) continue;
      const J = rig.pts, i = J_HEAD * 3;
      K.helmet.position.set(J[i], J[i + 1] + 0.03, J[i + 2]); K.helmet.rotation.set(0.1, K.h, 0, 'YXZ');
    }
    Input.mdx = 0; Input.mdy = 0;
    return true;
  },
  // ---------- sound ----------
  engine(on) {
    if (!Audio.ready || !Audio.ctx) return;
    const ctx = Audio.ctx;
    if (on && !this.snd) {
      const mk = (type, vol) => { const o = ctx.createOscillator(); o.type = type; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = ctx.createGain(); g.gain.value = 0; o.connect(f); f.connect(g); g.connect(Audio.sfx); o.start(); return { o, f, g, vol }; };
      this.snd = { me: mk('sawtooth', 0.05), them: mk('sawtooth', 0.03) };
    } else if (!on && this.snd) { for (const s of Object.values(this.snd)) { try { s.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); s.o.stop(ctx.currentTime + 0.5); } catch (e) { /* (already stopped) */ } } this.snd = null; }
  },
  engineTick(M) {
    const S = this.snd;
    if (!S) return;
    const t = Audio.ctx.currentTime, v = Math.abs(M.v);
    S.me.o.frequency.setTargetAtTime(55 + v * 11 + Math.sin(t * 40) * 2, t, 0.05); S.me.g.gain.setTargetAtTime(S.me.vol * (0.5 + v / KART.top * 0.7), t, 0.08);
    let near = 0, vv = 0;
    for (const K of this.race.karts) { if (K.you) continue; const d = Math.hypot(K.x - M.x, K.z - M.z); if (d < 25) { const w = 1 - d / 25; near += w; vv += K.v * w; } }
    S.them.o.frequency.setTargetAtTime(58 + (near ? vv / near : 0) * 11, t, 0.08); S.them.g.gain.setTargetAtTime(S.them.vol * clamp(near, 0, 1.5), t, 0.1);
  },
  beep(go) { if (!Audio.ready || !Audio.ctx) return; Audio.tone(Audio.ctx.currentTime, go ? 880 : 440, go ? 0.6 : 0.25, 0.08, 'square'); },
  bump(K, v) { if (!Audio.ready || !Audio.ctx) return; const d = Math.hypot(K.x - Player.x, K.z - Player.z); if (d > 40) return; Audio.noise(Audio.ctx.currentTime, 0.18, 0.05 * clamp(v / 10, 0.3, 1) * (1 - d / 40), 'lowpass', 500, 0.8, 120); },
  cheer(place) { if (!Audio.ready || !Audio.ctx) return; const t = Audio.ctx.currentTime; Audio.noise(t, 2.5, place <= 3 ? 0.05 : 0.025, 'bandpass', 1200, 0.5); },
};
