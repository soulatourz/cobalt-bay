// ============================================================
// V134: birds. The city's sky and sidewalks have life in them:
//  - gulls over the coast: wheeling over Sandline beach, the pier, the marina and Palm Key, gliding and banking, a few
//    beats of the wings now and then, some low over the water, some high;
//  - pigeons on the sidewalks and plazas: a dozen or so pecking about, bobbing and hopping. Run at them, drive past
//    fast, fire a gun or set something off and they burst up together, clatter off over the roofs, and come down again
//    somewhere along the street a while later.
// One instanced mesh of a simple bird (a body and two wings that flap in the vertex shader), a few dozen in all near
// you. Day only for the gulls (they roost at night); pigeons from dawn to dusk.
// ============================================================
const BIRDS = { gullN: 26, pigeonN: 48, gullR: 520, pigeonR: 70 };
const _bE = new THREE.Euler(0, 0, 0, 'YXZ'), _bQ = new THREE.Quaternion(), _bM = new THREE.Matrix4(), _bV = new THREE.Vector3(), _bS = new THREE.Vector3();
const Birds = {
  list: [], im: null, flocks: [], groups: [], t: 0,
  mesh() {
    // a bird along +z: a slim body and two wings out along x (the wing's 'w' attribute: how far out it is, for the flap)
    const P = [], W = [], C = [];
    const tri = (a, b, c, wa, wb, wc, col) => { P.push(...a, ...b, ...c); W.push(wa, wb, wc); for (let i = 0; i < 3; i++) C.push(...col); };
    const body = [0.9, 0.9, 0.88], dark = [0.32, 0.33, 0.36], wing = [0.82, 0.83, 0.85];
    // body: a double cone, nose to tail
    const n = [0, 0, 0.22], t = [0, 0.01, -0.24], s = 0.045;
    const ring = [[s, 0, 0], [0, s, 0.01], [-s, 0, 0], [0, -s * 0.8, 0]];
    for (let i = 0; i < 4; i++) { const a = ring[i], b = ring[(i + 1) % 4]; tri(n, a, b, 0, 0, 0, body); tri(t, b, a, 0, 0, 0, i === 1 ? dark : body); }
    // tail fan
    tri([0, 0.01, -0.2], [0.05, 0.01, -0.3], [-0.05, 0.01, -0.3], 0, 0, 0, dark);
    // wings: an inner and an outer panel each side, the tip dark
    for (const sx of [1, -1]) {
      const r0 = [sx * 0.03, 0.01, 0.06], r1 = [sx * 0.03, 0.01, -0.07], m0 = [sx * 0.24, 0.02, 0.05], m1 = [sx * 0.24, 0.02, -0.08], tp = [sx * 0.46, 0.02, -0.04], tb = [sx * 0.42, 0.02, -0.12];
      const f = sx > 0 ? (a, b, c, wa, wb, wc, col) => tri(a, b, c, wa, wb, wc, col) : (a, b, c, wa, wb, wc, col) => tri(a, c, b, wa, wc, wb, col);
      f(r0, m0, r1, 0, 0.5, 0, wing); f(r1, m0, m1, 0, 0.5, 0.5, wing);
      f(m0, tp, m1, 0.5, 1, 0.5, dark); f(m1, tp, tb, 0.5, 1, 1, dark);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aWing', new THREE.Float32BufferAttribute(W, 1));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    return g;
  },
  init() {
    const N = BIRDS.gullN + BIRDS.pigeonN, geo = this.mesh();
    this.phase = new Float32Array(N); this.flap = new Float32Array(N); this.tint = new Float32Array(N * 3); this.girth = new Float32Array(N);
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(this.phase, 1));
    geo.setAttribute('aGirth', new THREE.InstancedBufferAttribute(this.girth, 1));
    geo.setAttribute('aFlap', new THREE.InstancedBufferAttribute(this.flap, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(this.tint, 3));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    mat.userData.noWet = true;
    this.uT = { value: 0 };
    mat.onBeforeCompile = sh => {
      sh.uniforms.uBirdT = this.uT;
      sh.vertexShader = 'attribute float aWing, aPhase, aFlap, aGirth; attribute vec3 aTint; uniform float uBirdT; varying vec3 vTint;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          // (the wings beat up and down from the shoulder, more toward the tip; folded flat when gliding)
          // (aFlap below zero: on the ground, the wings folded along the back to the tail)
          float fold = clamp(-aFlap, 0.0, 1.0), fa = max(aFlap, 0.0);
          float fl = sin(uBirdT * mix(9.0, 15.0, fract(aPhase * 7.1)) + aPhase * 6.283) * fa;
          transformed.y += aWing * (fl * 0.22 + (1.0 - fa) * 0.03 * (1.0 - fold));
          transformed.x *= 1.0 - aWing * abs(fl) * 0.12;
          if (fold > 0.0 && aWing > 0.0) { float ax = abs(transformed.x); transformed.z -= (ax - 0.03) * 0.6 * fold; transformed.x = sign(transformed.x) * mix(ax, 0.035 + ax * 0.06, fold); transformed.y += 0.022 * fold; }
          // (a plump body: a pigeon's much rounder than its wings suggest; the wings near the body go with it)
          if (abs(transformed.x) < 0.09) { transformed.x *= aGirth; } transformed.y *= mix(aGirth, 1.0, clamp(aWing * 2.0, 0.0, 1.0));
          vTint = aTint;`);
      sh.fragmentShader = 'varying vec3 vTint;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint;');
    };
    const im = new THREE.InstancedMesh(geo, mat, N);
    im.count = 0; im.frustumCulled = false; im.castShadow = true;
    scene.add(im); this.im = im;
    for (let i = 0; i < N; i++) {
      const gull = i < BIRDS.gullN;
      const tint = gull ? [1, 1, 1] : pick([[0.24, 0.25, 0.3], [0.19, 0.2, 0.23], [0.32, 0.3, 0.29], [0.13, 0.13, 0.15], [0.42, 0.4, 0.38]]);
      this.list.push({ i, gull, on: false, x: 0, y: 0, z: 0, h: 0, bank: 0, pitch: 0, s: gull ? rand(1.45, 1.7) : rand(0.62, 0.72), st: 'off', phase: Math.random(), flap: 0, tint, girth: gull ? 1.3 : 1.9 });
    }
    // where the gulls are: over the beach, the pier, the marina, Palm Key, the port
    const bz = typeof BEACH_Z0 !== 'undefined' ? BEACH_Z0 + 20 : 960;
    this.coast = [[180, bz], [430, bz + 10], [680, bz], [831, 1045], [930, 1010]];
    if (typeof PK !== 'undefined') this.coast.push([PK.x, PK.z]);
    for (const P of this.coast) this.flocks.push({ x: P[0], z: P[1], r: rand(25, 55) });
  },
  // ---------- the gulls ----------
  gulls(dt) {
    const cx = camera.position.x, cz = camera.position.z, day = 1 - Time.night;
    const live = day > 0.25 && !(Weather.rain > 0.6);
    let k = 0;
    for (const b of this.list) {
      if (!b.gull) continue;
      const F = this.flocks[k % this.flocks.length]; k++;
      const near = live && Math.hypot(F.x - cx, F.z - cz) < BIRDS.gullR;
      if (!near) { b.on = false; continue; }
      if (!b.on) {
        b.on = true; b.a = Math.random() * TAU; b.rad = F.r * rand(0.6, 1.5); b.alt = rand(8, 42); b.w = rand(0.18, 0.32) * (Math.random() < 0.5 ? 1 : -1);
        b.cx = F.x + rand(-40, 40); b.cz = F.z + rand(-30, 30); b.glide = rand(1, 4);
      }
      // wheeling round a slowly wandering centre, rising and sinking; a few beats, then a long glide
      b.a += b.w * dt;
      b.cx += Math.sin(Game.time * 0.05 + b.i) * dt * 1.2; b.cz += Math.cos(Game.time * 0.04 + b.i * 2) * dt * 1.2;
      const nx = b.cx + Math.cos(b.a) * b.rad, nz = b.cz + Math.sin(b.a) * b.rad, ny = b.alt + Math.sin(Game.time * 0.3 + b.i) * 4;
      b.h = Math.atan2(nx - b.x, nz - b.z) || b.h;
      b.x = nx; b.z = nz; b.y = ny;
      b.bank = -Math.sign(b.w) * 0.45;
      b.glide -= dt;
      if (b.glide < 0) { b.flap = 1; if (b.glide < -1.2) b.glide = rand(2, 6); } else b.flap = 0;
    }
  },
  // ---------- the pigeons ----------
  pigeons(dt) {
    const P = Player, day = Time.night < 0.4 && !(Weather.rain > 0.5) && (World.indoor || 0) < 0.5;
    const cx = P.x, cz = P.z;
    // (a few groups on the sidewalks round you, the far ones let go)
    this.groups = this.groups.filter(G => Math.hypot(G.x - cx, G.z - cz) < BIRDS.pigeonR + 30 || G.flying);
    if (day && this.groups.length < 3 && Math.random() < dt * 0.8) {
      const q = Missions.ringPointAround(cx, cz, 18, BIRDS.pigeonR);
      if (q && q.b && !(typeof onRoad === 'function' && onRoad(q.x, q.z))) this.groups.push({ x: q.x, z: q.z, n: randi(6, 14), flying: false, members: [] });
    }
    // hand out the birds to the groups
    const free = this.list.filter(b => !b.gull && !b.grp);
    for (const G of this.groups) {
      while (G.members.length < G.n && free.length) {
        const b = free.pop(); b.grp = G; G.members.push(b);
        const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 2.4;
        b.x = G.x + Math.cos(a) * r; b.z = G.z + Math.sin(a) * r; b.y = groundHeight(b.x, b.z) + 0.03; b.h = Math.random() * TAU; b.st = 'ground'; b.on = true; b.t = rand(0, 2); b.hop = 0;
      }
    }
    for (const b of this.list) {
      if (b.gull) continue;
      const G = b.grp;
      if (!G || !this.groups.includes(G)) { b.on = false; b.grp = null; continue; }
      if (b.st === 'ground') {
        b.flap = -1;
        // (pecking about: a step or a hop now and then, the head down)
        b.t -= dt;
        if (b.t < 0) { b.t = rand(0.6, 2.2); b.h += rand(-1.4, 1.4); b.hop = 0.25; }
        if (b.hop > 0) { b.hop -= dt; const sp = 0.9 * dt; const nx = b.x + Math.sin(b.h) * sp, nz = b.z + Math.cos(b.h) * sp; if (Math.hypot(nx - G.x, nz - G.z) < 3) { b.x = nx; b.z = nz; } }
        b.y = groundHeight(b.x, b.z) + 0.06 + (b.hop > 0 ? Math.abs(Math.sin(b.hop * 12)) * 0.04 : 0);
        b.pitch = b.hop > 0 ? 0 : 0.35 * (0.5 + 0.5 * Math.sin(Game.time * 6 + b.i));
        b.bank = 0;
      } else if (b.st === 'up') {
        // (up together and away over the roofs, then down along the street)
        b.flap = 1;
        b.t += dt;
        const k = Math.min(1, b.t / 4);
        b.y += dt * (b.t < 2.5 ? 5.5 : 0.8);
        b.x += Math.sin(b.h) * dt * 7; b.z += Math.cos(b.h) * dt * 7;
        b.h += b.turn * dt;
        b.pitch = -0.35 * (1 - k); b.bank = b.turn * 0.4;
        if (b.t > b.land) { b.st = 'down'; b.t = 0; }
      } else if (b.st === 'down') {
        b.flap = 0.5;
        const gy = groundHeight(b.x, b.z) + 0.03;
        b.y = Math.max(gy, b.y - dt * 4); b.x += Math.sin(b.h) * dt * 4.5; b.z += Math.cos(b.h) * dt * 4.5;
        b.pitch = 0.2;
        if (b.y <= gy + 0.01) { b.st = 'ground'; b.t = rand(0.5, 2); }
      }
    }
    // (when they're all back down, wherever they came down is where the group is now)
    for (const G of this.groups) if (G.flying && G.members.every(b => b.st === 'ground')) { G.flying = false; let sx = 0, sz = 0; for (const b of G.members) { sx += b.x; sz += b.z; } G.x = sx / G.members.length; G.z = sz / G.members.length; }
    // what sends them up: you running at them, a car going by fast
    for (const G of this.groups) {
      if (G.flying) continue;
      const d = Math.hypot(G.x - P.x, G.z - P.z);
      const v = P.vehicle;
      if ((d < 3.2 && (P.sprinting || (P.speed || 0) > 2.5)) || (v && d < 7 && Math.abs(v.speed) > 9) || d < 1.2) this.scareGroup(G, P.x, P.z);
    }
  },
  scareGroup(G, x, z) {
    if (G.flying) return;
    G.flying = true;
    const away = Math.atan2(G.x - x, G.z - z);
    for (const b of G.members) { b.st = 'up'; b.t = -Math.random() * 0.25; b.h = away + rand(-0.7, 0.7); b.turn = rand(-0.5, 0.5); b.land = rand(5, 9); }
    if (typeof Audio !== 'undefined' && Audio.flutter) Audio.flutter(G.x, G.z);
  },
  // a shot, a bang: everything near takes off
  scare(x, z, r = 40) { for (const G of this.groups) if (Math.hypot(G.x - x, G.z - z) < r) this.scareGroup(G, x, z); },
  update(dt) {
    if (!this.im) return;
    this.uT.value = Game.time || 0;
    this.gulls(dt); this.pigeons(dt);
    let n = 0;
    const cx = camera.position.x, cz = camera.position.z;
    for (const b of this.list) {
      if (!b.on) continue;
      if ((b.x - cx) ** 2 + (b.z - cz) ** 2 > 700 * 700) continue;
      _bE.set(b.pitch || 0, b.h, b.bank || 0); _bQ.setFromEuler(_bE); _bM.compose(_bV.set(b.x, b.y, b.z), _bQ, _bS.set(b.s, b.s, b.s)); this.im.setMatrixAt(n, _bM);
      // (each slot's own phase, flap and tint)
      this.phase[n] = b.phase; this.flap[n] = b.flap; this.girth[n] = b.girth; this.tint[n * 3] = b.tint[0]; this.tint[n * 3 + 1] = b.tint[1]; this.tint[n * 3 + 2] = b.tint[2];
      n++;
    }
    this.im.count = n; this.im.instanceMatrix.needsUpdate = true;
    const g = this.im.geometry;
    g.attributes.aPhase.needsUpdate = true; g.attributes.aGirth.needsUpdate = true; g.attributes.aFlap.needsUpdate = true; g.attributes.aTint.needsUpdate = true;
  },
};
