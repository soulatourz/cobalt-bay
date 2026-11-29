// ============================================================
// V154: wading birds in the Glades. Great egrets, great blue herons, roseate spoonbills, white ibis in little bands,
// wood storks: standing in the shallows and along the banks, stalking slowly with the neck out, striking down at
// something in the water, preening. Come near on foot, or roar up in an airboat, or fire a shot, and they lift off
// with slow deep wingbeats (the herons and egrets with their necks folded back, the ibis, storks and spoonbills with
// theirs stretched out, legs trailing) and settle again further off. Now and then a band of ibis goes over high.
// Drawn as instanced parts (body, two neck joints, head, three kinds of bill, the wings, the legs), each bird's
// colours on its instances.
// ============================================================
const WADER_KINDS = [
  { key: 'egret', name: 'Great egret', h: 1.0, body: '#f2f1ea', head: '#f2f1ea', bill: '#e8b020', legs: '#1c1c1a', bl: 'S', foldNeck: true, n: 3 },
  { key: 'heron', name: 'Great blue heron', h: 1.22, body: '#6e7884', head: '#d8d8d0', bill: '#c8a040', legs: '#6a6050', bl: 'S', foldNeck: true, n: 2 },
  { key: 'spoon', name: 'Roseate spoonbill', h: 0.8, body: '#ec8aa4', head: '#e8e0d0', bill: '#8a9a88', legs: '#b04a50', bl: 'P', foldNeck: false, n: 2 },
  { key: 'ibis', name: 'White ibis', h: 0.62, body: '#f4f2ec', head: '#f4f2ec', bill: '#e8683a', legs: '#e8683a', bl: 'C', foldNeck: false, n: 4, band: true },
  { key: 'stork', name: 'Wood stork', h: 1.02, body: '#eeece6', head: '#5e5a52', bill: '#4e4a42', legs: '#3a3a36', bl: 'S', foldNeck: false, n: 1 },
  // (V170: flamingos, in little flocks out on the open water)
  { key: 'flamingo', name: 'American flamingo', h: 1.28, body: '#f07c6e', head: '#f2866e', bill: '#2a2420', legs: '#e47a7e', bl: 'C', foldNeck: false, n: 3, flock: true },
];
const WADE = { N: 44, R: 210 };
const Waders = {
  list: [], parts: null, spots: [], t: 0, spawnT: 0, band: null,
  init() {
    if (typeof GL === 'undefined') return;
    if (!GL.ready) gladesBuild();
    this.build();
    // where they stand: the shallow flats and the banks (not too deep for their legs, not up on dry land)
    const S = GL.S, nx = GL.nx, nz = GL.nz, h = GL.h;
    for (let j = 3; j < nz - 3; j += 3) for (let i = 3; i < nx - 3; i += 3) {
      const c = j * nx + i, y = h[c];
      if (y > WATER_Y - 0.32 && y < WATER_Y + 0.08 && GL.o[c] < 0.5) this.spots.push({ x: GL.x0 + i * S, z: GL.z0 + j * S });
    }
  },
  build() {
    const white = new THREE.Color(1, 1, 1);
    const mkGeo = (g) => { g.computeVertexNormals(); return g; };
    // (a unit bird about a metre tall: y up, z forward; each part with its pivot at its own origin)
    const body = new THREE.SphereGeometry(1, 14, 10); body.scale(0.13, 0.12, 0.27);
    { const p = body.attributes.position; for (let k = 0; k < p.count; k++) { const z = p.getZ(k); if (z < -0.12) { p.setY(k, p.getY(k) * 0.7 + (z + 0.12) * 0.25); } } }
    const tail = new THREE.ConeGeometry(0.07, 0.16, 6); tail.rotateX(-Math.PI / 2 - 0.25); tail.translate(0, -0.03, -0.3);
    const bodyG = wMergeGeos([body, tail]);
    const neck = (len, r0, r1) => { const g = new THREE.CylinderGeometry(r1, r0, len, 7, 2); g.translate(0, len / 2, 0); return g; };
    const head = new THREE.SphereGeometry(0.045, 10, 8); head.scale(1, 1, 1.25);
    const billS = new THREE.ConeGeometry(0.016, 0.16, 6); billS.rotateX(Math.PI / 2); billS.translate(0, -0.005, 0.12);
    const billP = wMergeGeos([(() => { const g = new THREE.CylinderGeometry(0.008, 0.012, 0.12, 6); g.rotateX(Math.PI / 2); g.translate(0, -0.005, 0.1); return g; })(), (() => { const g = new THREE.SphereGeometry(0.03, 8, 6); g.scale(1, 0.25, 1.3); g.translate(0, -0.008, 0.18); return g; })()]);
    const billC = (() => { const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0.03), new THREE.Vector3(0, 0, 0.11), new THREE.Vector3(0, -0.06, 0.16)), 8, 0.009, 5, false); return g; })();
    // a wing: broad at the body, long and narrowing to the tip, a little camber; spread along +x (the other mirrored)
    const wing = (side) => {
      const P = [], C = [], I = [];
      const pts = [[0, 0, 0.1], [0.28, 0.02, 0.1], [0.62, 0.0, 0.02], [0.78, -0.02, -0.12], [0.5, 0, -0.14], [0.2, 0, -0.16], [0, 0, -0.12]];
      for (const p of pts) { P.push(p[0] * side, p[1], p[2]); const tip = smooth01((p[0] - 0.45) / 0.3); C.push(1 - tip * 0.3, 1 - tip * 0.3, 1 - tip * 0.3); }
      const tris = [[0, 1, 6], [1, 5, 6], [1, 2, 5], [2, 4, 5], [2, 3, 4]];
      for (const t of tris) side > 0 ? I.push(t[0], t[1], t[2]) : I.push(t[0], t[2], t[1]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
      return mkGeo(g);
    };
    const leg = (() => { const g = new THREE.CylinderGeometry(0.008, 0.01, 0.5, 5); g.translate(0, -0.25, 0); const f = new THREE.BoxGeometry(0.07, 0.006, 0.09); f.translate(0, -0.5, 0.02); return wMergeGeos([g, f]); })();
    const geos = { body: bodyG, n1: neck(0.2, 0.035, 0.028), n2: neck(0.2, 0.028, 0.022), head, billS, billP, billC, wingL: wing(1), wingR: wing(-1), legL: leg, legR: leg };
    this.parts = {};
    for (const [k, g] of Object.entries(geos)) {
      if (!g.attributes.color) { const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, side: k.startsWith('wing') ? THREE.DoubleSide : THREE.FrontSide }), WADE.N + 20);
      m.count = 0; m.frustumCulled = false; m.castShadow = k === 'body' || k.startsWith('wing'); m.receiveShadow = true;
      m.setColorAt(0, white); scene.add(m);
      this.parts[k] = m;
    }
    this.cols = WADER_KINDS.map(K => ({ body: new THREE.Color(K.body), head: new THREE.Color(K.head), bill: new THREE.Color(K.bill), legs: new THREE.Color(K.legs) }));
  },
  // ---------- the birds ----------
  scare(x, z, r) { for (const b of this.list) if (b.state !== 'fly' && Math.hypot(b.x - x, b.z - z) < r) this.flush(b, x, z); },
  flush(b, fx, fz) {
    const a = Math.atan2(b.x - fx, b.z - fz) + rand(-0.7, 0.7), d = rand(90, 220);
    let tx = b.x + Math.sin(a) * d, tz = b.z + Math.cos(a) * d;
    // (somewhere it can stand, if there's one near where it was heading)
    const sp = this.spotNear(tx, tz); if (sp) { tx = sp.x; tz = sp.z; }
    b.state = 'fly'; b.t = 0; b.fx = b.x; b.fz = b.z; b.tx = tx; b.tz = tz; b.fd = Math.hypot(tx - b.x, tz - b.z); b.alt = rand(8, 22);
    b.h = Math.atan2(tx - b.x, tz - b.z);
    if (Math.random() < 0.5) Audio.croak && Audio.croak(b.x, b.z, WADER_KINDS[b.k].h);
  },
  spotNear(x, z) {
    let best = null, bd = 60 * 60;
    for (let k = 0; k < 40; k++) { const s = this.spots[Math.floor(Math.random() * this.spots.length)]; const d = d2(s.x, s.z, x, z); if (d < bd) { bd = d; best = s; } }
    return best;
  },
  spawnGroup() {
    const P = Player;
    for (let k = 0; k < 10; k++) {
      const s = this.spots[Math.floor(Math.random() * this.spots.length)], d = Math.hypot(s.x - P.x, s.z - P.z);
      if (d < 50 || d > WADE.R) continue;
      if (d < 120 && Traffic.visible(s.x, s.z, 1)) continue;
      const kw = WADER_KINDS.map(K => K.n), tot = kw.reduce((a, b) => a + b, 0);
      let r = Math.random() * tot, ki = 0; while (r > kw[ki]) { r -= kw[ki]; ki++; }
      const K = WADER_KINDS[ki], n = K.band || K.flock ? 3 + (Math.random() * 6 | 0) : Math.random() < 0.6 ? 1 : 2 + (Math.random() * 2 | 0);
      for (let i = 0; i < n && this.list.length < WADE.N; i++) {
        const x = s.x + rand(-6, 6) * (i ? 1 : 0), z = s.z + rand(-6, 6) * (i ? 1 : 0);
        this.list.push({ k: ki, x, z, y: groundHeight(x, z), h: rand(0, TAU), s: K.h * rand(0.92, 1.08), state: 'stand', t: rand(0, 6), next: rand(2, 8), ph: rand(0, TAU), neck: 0, strike: 0, walk: 0, wing: 0 });
      }
      return;
    }
  },
  update(dt) {
    if (!this.parts) return;
    this.t += dt;
    const P = Player, inG = nearGlades(P.x, P.z, 200);
    if (inG && (this.spawnT -= dt) <= 0) { this.spawnT = 1.2; if (this.list.length < WADE.N - 6) this.spawnGroup(); }
    const pv = P.vehicle, loudV = pv && Math.hypot(pv.vx, pv.vz) > 4 ? pv : null;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i], K = WADER_KINDS[b.k], d = Math.hypot(b.x - P.x, b.z - P.z);
      if (!inG || (d > WADE.R + 60 && b.state !== 'fly' && !Traffic.visible(b.x, b.z, 1))) { this.list.splice(i, 1); continue; }
      b.t += dt;
      if (b.state !== 'fly') {
        // flushed: you close on foot, a boat coming fast
        if ((!pv && d < 13) || (loudV && Math.hypot(b.x - loudV.x, b.z - loudV.z) < (loudV.t.airboat ? 40 : 26))) { this.flush(b, pv ? pv.x : P.x, pv ? pv.z : P.z); continue; }
        b.wing = damp(b.wing, 0, 6, dt);
        if (b.t > b.next) {
          b.t = 0; const r = Math.random();
          b.state = r < 0.4 ? 'stand' : r < 0.75 ? 'stalk' : r < 0.9 ? 'strike' : 'preen';
          b.next = b.state === 'strike' ? 0.9 : b.state === 'preen' ? rand(2, 5) : rand(3, 9);
          if (b.state === 'stalk') b.h += rand(-1, 1);
        }
        const stalk = b.state === 'stalk';
        b.walk = damp(b.walk, stalk ? 1 : 0, 3, dt);
        if (stalk) { const sp = 0.18 * K.h; const nx2 = b.x + Math.sin(b.h) * sp * dt, nz2 = b.z + Math.cos(b.h) * sp * dt, gy = groundHeight(nx2, nz2); if (gy > WATER_Y - 0.4 && gy < WATER_Y + 0.5) { b.x = nx2; b.z = nz2; } else b.h += 1.5 * dt; b.ph += dt * 3.2; }
        b.neck = damp(b.neck, stalk ? 0.7 : b.state === 'preen' ? -1 : 0, 3, dt);
        b.strike = b.state === 'strike' ? Math.max(0, Math.sin(Math.min(1, b.t / 0.6) * Math.PI)) : damp(b.strike, 0, 8, dt);
        b.y = damp(b.y, groundHeight(b.x, b.z), 6, dt);
      } else {
        // the flight: up with heavy beats, a long low glide, down onto its legs
        const f = clamp(b.t * 7 / Math.max(30, b.fd), 0, 1), sp = 7;
        b.fp = Math.min(1, (b.fp || 0) + sp * dt / Math.max(20, b.fd));
        const p = b.fp, ease = p;
        b.x = lerp(b.fx, b.tx, ease); b.z = lerp(b.fz, b.tz, ease);
        const gy = groundHeight(b.x, b.z);
        b.y = Math.max(gy, lerp(groundHeight(b.fx, b.fz), groundHeight(b.tx, b.tz), p) + b.alt * Math.sin(p * Math.PI) * (p < 0.5 ? smooth01(p / 0.15) : 1));
        b.wing = p < 0.88 ? 1 : 1 - (p - 0.88) / 0.12;
        b.ph += dt * (K.h > 0.9 ? 11 : 15) * (p < 0.2 || p > 0.75 ? 1.25 : (Math.sin(b.t * 0.7) > 0.3 ? 0.15 : 1));
        if (p >= 1) { b.state = 'stand'; b.t = 0; b.fp = 0; b.next = rand(3, 8); }
        void f;
      }
    }
    // a band of ibis going over, high
    this.bandTick(dt, inG);
    this.draw();
  },
  bandTick(dt, inG) {
    if (!inG) { this.band = null; return; }
    if (!this.band && Math.random() < dt / 90) {
      const a = rand(0, TAU), P = Player, n = 8 + (Math.random() * 12 | 0), birds = [];
      for (let i = 0; i < n; i++) birds.push({ dx: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * rand(2.5, 3.5), dz: -Math.ceil(i / 2) * rand(2, 3), dy: rand(-1, 1), ph: rand(0, TAU) });
      this.band = { x: P.x - Math.sin(a) * 260, z: P.z - Math.cos(a) * 260, h: a + rand(-0.3, 0.3), y: rand(30, 55), t: 0, birds };
    }
    const B = this.band;
    if (B) { B.t += dt; B.x += Math.sin(B.h) * 11 * dt; B.z += Math.cos(B.h) * 11 * dt; if (B.t > 50) this.band = null; }
  },
  // ---------- posing ----------
  draw() {
    const M = this.parts, c = this.cols, cnt = { body: 0, n1: 0, n2: 0, head: 0, billS: 0, billP: 0, billC: 0, wingL: 0, wingR: 0, legL: 0, legR: 0 };
    const put = (k, mat, col) => { const i = cnt[k]++; if (i >= M[k].instanceMatrix.count) return; M[k].setMatrixAt(i, mat); M[k].setColorAt(i, col); };
    const one = (b, K, C, x, y, z, h, fly, wingA, s) => {
      // the body: level in the air, a little nose-up standing; up on its legs
      const legH = 0.5 * s, by = fly ? y : y + legH;
      _wE.set(fly ? 0 : -0.15 + b.strike * 0.35, h, 0, 'YXZ'); _wQ.setFromEuler(_wE); _wV.set(x, by + 0.06 * s, z); _wS.set(s, s, s);
      _wB.compose(_wV, _wQ, _wS); put('body', _wB, C.body);
      // the neck in two joints: an S standing, stretched forward stalking, down to the water striking, folded back
      // in the air for the herons and egrets, stretched out for the rest
      let a1, a2;
      if (fly) { if (K.foldNeck) { a1 = -0.5; a2 = 1.9; } else { a1 = 1.35; a2 = 0.05; } }
      else { a1 = lerp(-0.1, 0.75, b.neck > 0 ? b.neck : 0) + b.strike * 1.5 - (b.neck < 0 ? 0.6 : 0); a2 = lerp(0.6, 0.35, Math.max(0, b.neck)) + b.strike * 0.4 + (b.neck < 0 ? -2.2 : 0); }
      const nl = K.foldNeck ? 1 : 0.8;
      _wM.makeRotationX(a1); _wM.setPosition(0, 0.05, 0.2); _wN1.multiplyMatrices(_wB, _wM); _wM2.makeScale(1, nl, 1); _wT.multiplyMatrices(_wN1, _wM2); put('n1', _wT, C.body);
      _wM.makeRotationX(a2 - a1 * 0.0); _wM.setPosition(0, 0.2 * nl, 0); _wN2.multiplyMatrices(_wN1, _wM); _wT.multiplyMatrices(_wN2, _wM2); put('n2', _wT, C.body);
      // the head level-ish whatever the neck does, the bill out in front
      _wM.makeRotationX(-(a1 + a2) + b.strike * 1.3); _wM.setPosition(0, 0.2 * nl, 0); _wH.multiplyMatrices(_wN2, _wM);
      put('head', _wH, C.head); put(K.bl === 'P' ? 'billP' : K.bl === 'C' ? 'billC' : 'billS', _wH, C.bill);
      // the wings: folded along its sides, or beating
      const flap = fly ? Math.sin(b.ph) * 0.75 * wingA + 0.1 : 0;
      for (const sd of [1, -1]) {
        if (fly) { _wE.set(0, 0, sd * flap); _wQ.setFromEuler(_wE); _wV.set(sd * 0.08, 0.04, 0.04); _wS.set(1, 1, 1); _wM.compose(_wV, _wQ, _wS); }
        else {
          // (folded: its length laid back along the body's side, its width standing up against it)
          if (sd > 0) _wM.makeBasis(_wAx.set(0, 0, -1), _wAy.set(-1, 0, 0), _wAz.set(0, 1, 0)); else _wM.makeBasis(_wAx.set(0, 0, 1), _wAy.set(1, 0, 0), _wAz.set(0, 1, 0));
          _wM2.makeScale(0.42, 1, 0.9); _wM.multiply(_wM2); _wM.setPosition(sd * 0.115, 0.0, 0.08);
        }
        _wT.multiplyMatrices(_wB, _wM);
        put(sd > 0 ? 'wingL' : 'wingR', _wT, C.body);
      }
      // the legs: stepping when it walks; trailing straight back in the air
      for (const sd of [1, -1]) {
        const stp = Math.sin(b.ph + (sd > 0 ? 0 : Math.PI)) * 0.25 * b.walk;
        _wE.set(fly ? -1.45 : stp, 0, 0); _wQ.setFromEuler(_wE); _wV.set(sd * 0.04, -0.04, fly ? -0.12 : -0.02); _wS.set(1, 1, 1); _wM.compose(_wV, _wQ, _wS); _wT.multiplyMatrices(_wB, _wM);
        put(sd > 0 ? 'legL' : 'legR', _wT, C.legs);
      }
    };
    for (const b of this.list) { const K = WADER_KINDS[b.k]; one(b, K, this.cols[b.k], b.x, b.y, b.z, b.h, b.state === 'fly', b.wing, b.s); }
    const B = this.band;
    if (B) { const K = WADER_KINDS[3], ch = Math.cos(B.h), sh = Math.sin(B.h); for (const q of B.birds) { const fake = { strike: 0, neck: 0, walk: 0, ph: B.t * 14 + q.ph }; one(fake, K, this.cols[3], B.x + q.dx * ch + q.dz * sh, B.y + q.dy, B.z - q.dx * sh + q.dz * ch, B.h, true, 1, K.h); } }
    for (const [k, m] of Object.entries(M)) { m.count = Math.min(cnt[k], m.instanceMatrix.count); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  },
};
const _wAx = new THREE.Vector3(), _wAy = new THREE.Vector3(), _wAz = new THREE.Vector3();
const _wE = new THREE.Euler(), _wQ = new THREE.Quaternion(), _wV = new THREE.Vector3(), _wS = new THREE.Vector3();
const _wB = new THREE.Matrix4(), _wM = new THREE.Matrix4(), _wM2 = new THREE.Matrix4(), _wN1 = new THREE.Matrix4(), _wN2 = new THREE.Matrix4(), _wH = new THREE.Matrix4(), _wT = new THREE.Matrix4();
// several geometries into one (positions, normals, and colours if they have them; indexed or not)
function wMergeGeos(list) {
  const P = [], N = [], C = [], I = [];
  for (const g0 of list) {
    const g = g0.index ? g0 : g0, base = P.length / 3, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    for (let k = 0; k < p.count; k++) { P.push(p.getX(k), p.getY(k), p.getZ(k)); if (n) N.push(n.getX(k), n.getY(k), n.getZ(k)); else N.push(0, 1, 0); if (c) C.push(c.getX(k), c.getY(k), c.getZ(k)); else C.push(1, 1, 1); }
    if (g.index) for (let k = 0; k < g.index.count; k++) I.push(base + g.index.getX(k)); else for (let k = 0; k < p.count; k++) I.push(base + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return g;
}
