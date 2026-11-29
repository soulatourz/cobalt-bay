// ============================================================
// V143: the sky over a big city.
//  - Red warning lights on the tall buildings: on the corners of the roof of anything over 50 m, the tallest with a
//    beacon on top too; at night they glow, and most of them flash together, slow, the way a skyline's do.
//  - Airliners: one or two at a time coming in low over the city toward the airport off to the north-east, a kilometre
//    up, landing lights on at night, the red and green at the wingtips and the white strobe flashing.
//  - High up by day, a jet now and then drawing a contrail across the blue, spreading and fading behind it.
// ============================================================
const SKYL = { tall: 50, planes: 2, highJets: 1, airport: [3600, -2600] };
const _skE = new THREE.Euler(0, 0, 0, 'YXZ'), _skQ = new THREE.Quaternion(), _skM = new THREE.Matrix4(), _skV = new THREE.Vector3(), _skS = new THREE.Vector3(1, 1, 1);
const SkyLife = {
  planes: [], uT: { value: 0 }, uN: { value: 0 },
  init() {
    this.beacons();
    this.initPlanes();
  },
  // ---------- glowing points (the building lights and the planes' lights): a size in pixels, a colour, a flash ----------
  // mode: 0 steady, 1 slow flash (the buildings), 2 strobe (a plane's white), 3 beacon (a plane's red, slower)
  pointsMat(sz = 2600) {
    return new THREE.ShaderMaterial({
      uniforms: { uT: this.uT, uN: this.uN, uSz: { value: sz } },
      vertexShader: `
        attribute vec3 aCol; attribute vec2 aMode;
        uniform float uT, uN, uSz;
        varying vec3 vCol; varying float vA;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float d = -mv.z;
          float m = aMode.x, ph = aMode.y, on = 1.0;
          if (m > 0.5 && m < 1.5) on = step(0.5, fract(uT * 0.5 + ph)) * 0.85 + 0.15;
          else if (m > 1.5 && m < 2.5) on = step(0.93, fract(uT * 0.9 + ph));
          else if (m > 2.5) on = 0.25 + 0.75 * step(0.55, fract(uT * 0.75 + ph));
          vA = on * (m > 1.5 ? 1.0 : uN);
          vCol = aCol;
          gl_PointSize = clamp(uSz / d, 2.0, 9.0) * (m > 1.5 ? 1.0 : 1.2);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying vec3 vCol; varying float vA;
        void main() {
          vec2 q = gl_PointCoord - 0.5; float r = dot(q, q) * 4.0;
          float a = vA * exp(-r * 3.5);
          if (a < 0.01) discard;
          gl_FragColor = vec4(vCol * a * 3.0, 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    });
  },
  beacons() {
    const P = [], C = [], M = [];
    for (const b of City.bldg) {
      const t = b.tiers && b.tiers[b.tiers.length - 1]; if (!t || t.y1 < SKYL.tall) continue;
      const y = t.y1 + (b.mat === 'glass' ? 1.6 : 1.1), ph = b.seed * 0.13 % 0.06, flash = (b.seed * 7.3 % 1) < 0.75 ? 1 : 0;
      for (const [x, z] of [[t.x0 + 0.4, t.z0 + 0.4], [t.x1 - 0.4, t.z0 + 0.4], [t.x0 + 0.4, t.z1 - 0.4], [t.x1 - 0.4, t.z1 - 0.4]]) { P.push(x, y, z); C.push(1, 0.08, 0.04); M.push(flash, ph); }
      if (t.y1 > 110) { P.push((t.x0 + t.x1) / 2, y + 6, (t.z0 + t.z1) / 2); C.push(1, 0.06, 0.03); M.push(1, ph); }
    }
    if (!P.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aMode', new THREE.Float32BufferAttribute(M, 2));
    const pts = new THREE.Points(g, this.pointsMat());
    pts.frustumCulled = false; pts.renderOrder = 3;
    scene.add(pts); this.beaconPts = pts; this.beaconN = P.length / 3;
  },
  // ---------- the planes ----------
  planeGeo() {
    const G = (geo, mat, col) => ({ geo, mat, col }), c = h => new THREE.Color(h), w = c('#e8ebee'), gy = c('#9aa2aa'), dk = c('#3a4048');
    return mergeGeos([
      G(new THREE.CylinderGeometry(1.9, 1.9, 30, 10), M4(0, 0, 0, Math.PI / 2, 0, 0), w),
      G(new THREE.ConeGeometry(1.9, 4, 10), M4(0, 0, 17, Math.PI / 2, 0, 0), w),
      G(new THREE.ConeGeometry(1.9, 7, 10), M4(0, 0.4, -18.5, -Math.PI / 2, 0, 0), w),
      G(new THREE.BoxGeometry(34, 0.5, 5.5), M4(0, -0.6, 1, 0, 0, 0), gy),
      G(new THREE.BoxGeometry(11, 0.35, 3), M4(0, 0.6, -19, 0, 0, 0), gy),
      G(new THREE.BoxGeometry(0.4, 7, 4.5), M4(0, 4.2, -19, 0, 0, 0), w),
      G(new THREE.CylinderGeometry(1.1, 1.1, 4, 8), M4(6.5, -1.8, 2.5, Math.PI / 2, 0, 0), dk),
      G(new THREE.CylinderGeometry(1.1, 1.1, 4, 8), M4(-6.5, -1.8, 2.5, Math.PI / 2, 0, 0), dk),
    ]);
  },
  initPlanes() {
    const N = SKYL.planes + SKYL.highJets;
    const im = new THREE.InstancedMesh(this.planeGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, fog: false }), N);
    im.count = 0; im.frustumCulled = false; scene.add(im); this.im = im;
    // five lights a plane: left wingtip red, right green, the white strobe on the tail, the red beacon underneath, and
    // at night the landing lights in the nose (bright: what you see first of one coming in)
    this.lp = new Float32Array(N * 5 * 3);
    const C = [], Md = [];
    for (let i = 0; i < N; i++) { C.push(1, 0.08, 0.05, 0.1, 1, 0.2, 1, 1, 1, 1, 0.06, 0.03, 1.6, 1.55, 1.4); Md.push(0, 0, 0, 0, 2, i * 0.37, 3, i * 0.21, 0, 0); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.lp, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aMode', new THREE.Float32BufferAttribute(Md, 2));
    const pts = new THREE.Points(g, this.pointsMat(7000));
    // (a plane's lights show day and night: uN only dims the buildings' ones; a steady wing light is kept for night)
    pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts); this.planePts = pts;
    // the contrails: a strip behind each high jet, turned to face you, widening and fading
    const cg = new THREE.PlaneGeometry(2, 1, 1, 16), cp = cg.attributes.position, uv = new Float32Array(cp.count * 2);
    for (let i = 0; i < cp.count; i++) { uv[i * 2] = cp.getX(i); uv[i * 2 + 1] = cp.getY(i) + 0.5; }
    cg.setAttribute('aUV', new THREE.BufferAttribute(uv, 2));
    const cm = new THREE.ShaderMaterial({
      uniforms: { uDay: { value: 1 } },
      vertexShader: `
        attribute vec2 aUV; varying vec2 vUV;
        void main() {
          mat4 M = modelMatrix * instanceMatrix;
          vec3 o = (M * vec4(0.0, 0.0, 0.0, 1.0)).xyz, e = (M * vec4(0.0, 0.0, 1.0, 1.0)).xyz;
          float R = length(M[0].xyz);
          vec3 P = mix(o, e, aUV.y);
          vec3 side = normalize(cross(e - o, cameraPosition - P) + vec3(1e-5, 0.0, 0.0));
          vUV = aUV;
          gl_Position = projectionMatrix * viewMatrix * vec4(P + side * aUV.x * R * (0.15 + 1.6 * aUV.y), 1.0);
        }`,
      fragmentShader: `
        uniform float uDay; varying vec2 vUV;
        void main() {
          float a = exp(-vUV.x * vUV.x * 3.0) * smoothstep(0.0, 0.02, vUV.y) * pow(1.0 - vUV.y, 1.4) * 0.55 * uDay;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vec3(0.96, 0.97, 1.0), a);
        }`,
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    });
    this.trails = new THREE.InstancedMesh(cg, cm, Math.max(1, SKYL.highJets));
    this.trails.count = 0; this.trails.frustumCulled = false; this.trails.renderOrder = 1; scene.add(this.trails);
    for (let i = 0; i < N; i++) { const p = { i, high: i >= SKYL.planes }; this.spawn(p, true); this.planes.push(p); }
  },
  // a new flight: the low ones on the approach toward the airport over the city, the high ones straight across
  spawn(p, first) {
    const cx = 1400, cz = 900;
    if (!p.high) {
      const a = rand(-0.5, 0.5) + Math.atan2(SKYL.airport[0] - cx, SKYL.airport[1] - cz) + Math.PI, d = 7000;
      const sx = cx + Math.sin(a) * d, sz = cz + Math.cos(a) * d;
      p.x = sx; p.z = sz; p.h = Math.atan2(SKYL.airport[0] - sx, SKYL.airport[1] - sz); p.y = rand(1100, 1500); p.v = rand(75, 85); p.sink = 1.8;
    } else {
      // (kept inside the camera's reach, 9 km: they fly a little lower and nearer than real ones would)
      const a = rand(0, TAU), d = 5500;
      p.x = cx + Math.sin(a) * d; p.z = cz + Math.cos(a) * d; p.h = a + Math.PI + rand(-0.35, 0.35); p.y = rand(6200, 7200); p.v = 210; p.sink = 0;
    }
    if (first) { const k = rand(0.1, 0.6) * (p.high ? 11000 : 9000); p.x += Math.sin(p.h) * k; p.z += Math.cos(p.h) * k; }
    p.wait = first ? 0 : rand(20, 70);
  },
  update(dt) {
    if (!this.im) return;
    const T = Game.time || 0; this.uT.value = T; this.uN.value = THREE.MathUtils.smoothstep(Time.night, 0.15, 0.6);
    this.trails.material.uniforms.uDay.value = 1 - Time.night * 0.85 - (typeof Weather !== 'undefined' ? Weather.over * 0.9 : 0);
    let n = 0, nt = 0;
    for (const p of this.planes) {
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt; p.y = Math.max(400, p.y - p.sink * dt);
      const out = p.high ? Math.hypot(p.x - 1400, p.z - 900) > 5600 : Math.hypot(p.x - SKYL.airport[0], p.z - SKYL.airport[1]) < 900;
      if (out) { this.spawn(p, false); continue; }
      const bank = p.high ? 0 : Math.sin(T * 0.05 + p.i) * 0.04;
      _skE.set(p.high ? 0 : 0.035, p.h, bank); _skQ.setFromEuler(_skE);
      // (the high ones drawn bigger than they are, or they'd be lost: at 10 km a real one is only a glint)
      const sc = p.high ? 2.2 : 1;
      _skM.compose(_skV.set(p.x, p.y, p.z), _skQ, _skS.set(sc, sc, sc)); this.im.setMatrixAt(n, _skM);
      // its lights, in the plane's frame
      const L = [[-17 * sc, -0.6, 1], [17 * sc, -0.6, 1], [0, 6.5 * sc, -21 * sc], [0, -2.2 * sc, 0], [0, p.high ? -1e5 : -1.6, 17]];
      for (let k = 0; k < 5; k++) { _skV.set(L[k][0], L[k][1], L[k][2]).applyQuaternion(_skQ); this.lp[(n * 5 + k) * 3] = p.x + _skV.x; this.lp[(n * 5 + k) * 3 + 1] = p.y + _skV.y; this.lp[(n * 5 + k) * 3 + 2] = p.z + _skV.z; }
      if (p.high) {
        // (the trail back along its path, 3 km, from just behind the tail)
        const bx = -Math.sin(p.h), bz = -Math.cos(p.h);
        _skE.set(0, p.h + Math.PI, 0); _skQ.setFromEuler(_skE);
        _skM.compose(_skV.set(p.x + bx * 60, p.y, p.z + bz * 60), _skQ, _skS.set(26, 1, 3000)); this.trails.setMatrixAt(nt++, _skM);
      }
      n++;
    }
    this.im.count = n; this.im.instanceMatrix.needsUpdate = true;
    this.planePts.geometry.setDrawRange(0, n * 5); this.planePts.geometry.attributes.position.needsUpdate = true;
    this.trails.count = nt; this.trails.instanceMatrix.needsUpdate = true;
  },
};
// ============================================================
// V152: a helicopter over the city. At night a police helicopter now and then circles a few blocks somewhere off from
// you, a hundred-odd metres up, its searchlight sweeping the streets under it (it's after someone else); by day now
// and then a news helicopter hangs over downtown. Its beat comes and goes with the distance. Never while the police
// have one of their own after you.
// ============================================================
const SkyHeli = {
  h: null, t: 0, on: false, next: 20, list: [],
  ensure() { if (!this.h) { const m = Heli.build(); scene.add(m.g); this.h = { m, x: 0, y: 140, z: 0, a: 0, rot: 0, t: 0, cx: 0, cz: 0, r: 120, sx: 0, sz: 0, night: false }; } return this.h; },
  start() {
    const P = Player, night = Time.night > 0.4, h = this.ensure();
    if (night) {
      // (somewhere a few blocks off, in the streets)
      let c = null; for (let k = 0; k < 12 && !c; k++) { const q = Missions.ringPointAround(P.x, P.z, 350, 900); if (q) c = q; }
      if (!c) return false;
      h.cx = c.x; h.cz = c.z; h.r = rand(90, 150); h.y = rand(110, 160);
    } else { h.cx = 700 + rand(-120, 120); h.cz = 420 + rand(-120, 120); h.r = rand(30, 60); h.y = rand(220, 280); }
    h.night = night; h.a = rand(0, TAU); h.t = 0;
    this.on = true; this.left = rand(150, 260);
    return true;
  },
  update(dt) {
    if (typeof Heli === 'undefined') return;
    const busy = Heli.list.length > 0 || (World.indoor || 0) > 0.5 || (typeof News !== 'undefined' && !!News.list.length);
    if (!this.on) {
      this.list.length = 0;
      if ((this.next -= dt) <= 0) { this.next = rand(90, 240); const want = Time.night > 0.4 ? Math.random() < 0.7 : Math.random() < 0.35; if (want && !busy) this.start(); }
      if (this.h) { this.h.m.g.visible = false; this.h.m.beam.visible = this.h.m.pool.visible = false; }
      return;
    }
    const h = this.h, m = h.m;
    if (busy || (this.left -= dt) <= 0) { this.on = false; m.g.visible = false; m.beam.visible = m.pool.visible = false; this.list.length = 0; return; }
    h.t += dt;
    const w = (h.night ? 22 : 9) / h.r;
    h.a += w * dt;
    h.x = h.cx + Math.cos(h.a) * h.r; h.z = h.cz + Math.sin(h.a) * h.r;
    const yaw = Math.atan2(-Math.sin(h.a), Math.cos(h.a));
    m.g.visible = true; m.g.position.set(h.x, h.y + Math.sin(h.t * 0.4) * 2, h.z); m.g.rotation.set(0.06, yaw, -0.18, 'YXZ');
    h.rot += dt * 26; m.rotor.rotation.y = h.rot; m.tail.rotation.x = h.rot * 1.6;
    m.red.visible = (h.t * 1.1) % 1 < 0.5; m.strobe.visible = (h.t * 1.7) % 1 < 0.08;
    const night = Time.night, show = h.night && night > 0.2;
    m.beam.visible = m.pool.visible = show;
    if (show) {
      // (the light sweeps round the streets under it, hunting)
      h.sx = h.cx + Math.sin(h.t * 0.23) * 45 + Math.sin(h.t * 0.61) * 18; h.sz = h.cz + Math.cos(h.t * 0.19) * 45 + Math.cos(h.t * 0.53) * 18;
      const lx = h.x, ly = h.y - 0.2, lz = h.z, gy = groundHeight(h.sx, h.sz) + 0.06;
      const bx = h.sx - lx, by = gy - ly, bz = h.sz - lz, bl = Math.hypot(bx, by, bz) || 1;
      m.beam.position.set(lx, ly, lz); m.beam.scale.set(1, bl, 1);
      m.beam.quaternion.setFromUnitVectors(_heliUp.set(0, -1, 0), _heliDir.set(bx / bl, by / bl, bz / bl));
      m.beam.material.opacity = 0.035 * night; m.pool.position.set(h.sx, gy, h.sz); m.pool.material.opacity = 0.2 * night;
    }
    this.list.length = 0; this.list.push(h);
    // (its beat, with whatever else is flying: the police's own update does the same when it runs)
    if (typeof Audio !== 'undefined' && Audio.heliTick) Audio.heliTick(this.list.concat(Aircraft.list.filter(a => a.t.air === 'heli' && a.spool > 0.25 && !a.removed)));
  },
};
