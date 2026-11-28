// ============================================================
// V154: alligators in the Glades. Basking on the channels' muddy banks (some with their jaws hanging open to cool
// off), cruising the channels with only the eyes, the snout and the ridge of the back above the water, sinking out of
// sight and coming up somewhere else. Get close on foot and one slides off into the water; corner one and it hisses,
// mouth wide, and lunges; swim near one and it comes for you. An airboat roaring up sends them under. They take a lot
// of shooting.
// Drawn as ten instanced parts (body, head, jaw, three tail segments, four legs) posed every frame from each gator's
// state: one draw per part however many there are.
// ============================================================
const GATOR = { N: 16, R: 240, Lref: 3.2 };
const Gators = {
  list: [], parts: null, banks: [], waters: [], t: 0, spawnT: 0,
  init() {
    if (typeof GL === 'undefined') return;
    if (!GL.ready) gladesBuild();
    this.buildParts();
    // where they bask (the muddy edge of a channel or a lake, facing the water) and where they swim
    const S = GL.S, nx = GL.nx, nz = GL.nz, h = GL.h, K = GL.cutK;
    for (let j = 2; j < nz - 2; j += 2) for (let i = 2; i < nx - 2; i += 2) {
      const c = j * nx + i, y = h[c], x = GL.x0 + i * S, z = GL.z0 + j * S;
      if (y > WATER_Y - 0.12 && y < WATER_Y + 0.45 && GL.o[c] < 0.5) {
        // (a bank: deep water within a few metres; it lies facing up the bank, its tail to the water)
        let best = 0, bx = 0, bz = 0;
        for (let dj = -2; dj <= 2; dj += 2) for (let di = -2; di <= 2; di += 2) { if (!di && !dj) continue; const dep = WATER_Y - h[c + dj * nx + di]; if (dep > best) { best = dep; bx = di; bz = dj; } }
        if (best > 0.8) this.banks.push({ x, z, h: Math.atan2(bx, bz) });
      } else if (y < WATER_Y - 1.0 && K[c] > 0.9 && GL.o[c] < 0.3) this.waters.push({ x, z });
    }
  },
  // ---------- the model ----------
  buildParts() {
    // a scaly hide: rows of square scutes on the back, a finer pebbling on the flanks, as a normal map
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d'), hgt = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * 8, v = y / N * 16, fu = u - Math.floor(u), fv = v - Math.floor(v);
      const sq = Math.min(fu, 1 - fu, fv, 1 - fv);
      const bump = smooth01(sq / 0.18) * (0.6 + 0.4 * hash2(Math.floor(u), Math.floor(v)));
      const peb = 0.5 + 0.5 * Math.sin(x * 0.9) * Math.sin(y * 0.8 + Math.sin(x * 0.3));
      hgt[y * N + x] = bump * 0.8 + peb * 0.2;
    }
    const im = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const H = (a, b) => hgt[((b + N) % N) * N + ((a + N) % N)];
      const dx = (H(x + 1, y) - H(x - 1, y)) * 2.2, dy = (H(x, y + 1) - H(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1), k = (y * N + x) * 4;
      im.data[k] = (-dx / l * 0.5 + 0.5) * 255; im.data[k + 1] = (-dy / l * 0.5 + 0.5) * 255; im.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const nmap = new THREE.CanvasTexture(cv); nmap.wrapS = nmap.wrapT = THREE.RepeatWrapping; nmap.colorSpace = THREE.NoColorSpace;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, normalMap: nmap, normalScale: new THREE.Vector2(1.1, 1.1) });
    const top = new THREE.Color(0.075, 0.08, 0.06), belly = new THREE.Color(0.52, 0.5, 0.38), tooth = new THREE.Color(0.85, 0.82, 0.7), mouth = new THREE.Color(0.7, 0.6, 0.45), eye = new THREE.Color(0.55, 0.5, 0.18);
    // (a loft through cross-sections along z: dark on top, the pale belly underneath; uv round and along for the scutes)
    const loft = (secs, n, extra) => {
      const P = [], C = [], U = [], I = [], col = new THREE.Color();
      secs.forEach((s, si) => {
        for (let k = 0; k <= n; k++) {
          const a = k / n * TAU, c = Math.cos(a), sn = Math.sin(a);
          const x = s.w * Math.sign(sn) * Math.pow(Math.abs(sn), 0.8), y = (s.yc || 0) + s.h * Math.sign(c) * Math.pow(Math.abs(c), c > 0 ? 0.75 : 0.6);
          P.push(x, y, s.z);
          col.copy(top).lerp(belly, smooth01((-c - 0.15) / 0.5));
          if (s.lip && c < -0.1) col.copy(mouth);
          C.push(col.r, col.g, col.b); U.push(k / n, s.z * 1.6);
        }
      });
      const r = n + 1;
      for (let si = 0; si < secs.length - 1; si++) for (let k = 0; k < n; k++) { const a = si * r + k, b = a + r; I.push(a, b, a + 1, a + 1, b, b + 1); }
      // (the ends closed)
      for (const [si, flip] of [[0, true], [secs.length - 1, false]]) {
        const base = P.length / 3, s = secs[si]; P.push(0, s.yc || 0, s.z); C.push(top.r, top.g, top.b); U.push(0.5, s.z);
        for (let k = 0; k < n; k++) { const a = si * r + k; if (flip) I.push(base, a + 1, a); else I.push(base, a, a + 1); }
      }
      if (extra) extra(P, C, U, I);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      geo.setIndex(I); geo.computeVertexNormals();
      return geo;
    };
    // small solids added to a part: a cone (a tooth, a scute on the crest), a ball (an eye)
    const addCone = (P, C, U, I, x, y, z, r, hgt, dir, col) => {
      const base = P.length / 3, n = 4;
      for (let k = 0; k < n; k++) { const a = k / n * TAU; P.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r); C.push(col.r, col.g, col.b); U.push(0, 0); }
      P.push(x, y + hgt * dir, z); C.push(col.r, col.g, col.b); U.push(0, 0);
      for (let k = 0; k < n; k++) { if (dir > 0) I.push(base + k, base + n, base + (k + 1) % n); else I.push(base + (k + 1) % n, base + n, base + k); }
    };
    const addBall = (P, C, U, I, x, y, z, r, col) => {
      const sg = new THREE.SphereGeometry(r, 8, 6), base = P.length / 3, ps = sg.attributes.position;
      for (let k = 0; k < ps.count; k++) { P.push(x + ps.getX(k), y + ps.getY(k), z + ps.getZ(k)); C.push(col.r, col.g, col.b); U.push(0, 0); }
      for (let k = 0; k < sg.index.count; k++) I.push(base + sg.index.getX(k));
    };
    // the body: hips to shoulders, the neck, flat and broad; the rows of raised scutes down the back
    const body = loft([{ z: -0.28, w: 0.17, h: 0.15, yc: 0.17 }, { z: -0.05, w: 0.27, h: 0.19, yc: 0.2 }, { z: 0.35, w: 0.31, h: 0.2, yc: 0.21 }, { z: 0.72, w: 0.25, h: 0.17, yc: 0.2 }, { z: 0.95, w: 0.18, h: 0.13, yc: 0.2 }, { z: 1.08, w: 0.15, h: 0.11, yc: 0.2 }], 14, (P, C, U, I) => {
      for (let z = -0.2; z < 0.95; z += 0.11) for (const sx of [-0.13, -0.05, 0.05, 0.13]) { const w = 0.3 * (1 - Math.pow((z - 0.35) / 0.75, 2)) + 0.12; if (Math.abs(sx) < w * 0.55) addCone(P, C, U, I, sx * (w / 0.3), 0.37 + 0.03 * (1 - Math.abs(sx) * 4), z, 0.028, 0.035, 1, top); }
    });
    // the head: the long flat snout, eyes and nostrils standing up out of it, a row of teeth along the upper jaw
    const head = loft([{ z: 0, w: 0.15, h: 0.1, yc: 0.03 }, { z: 0.12, w: 0.145, h: 0.095, yc: 0.035 }, { z: 0.28, w: 0.105, h: 0.06, yc: 0.005, lip: 1 }, { z: 0.46, w: 0.085, h: 0.045, yc: -0.005, lip: 1 }, { z: 0.56, w: 0.075, h: 0.035, yc: -0.005, lip: 1 }, { z: 0.6, w: 0.05, h: 0.025, yc: -0.005 }], 12, (P, C, U, I) => {
      for (const sx of [-1, 1]) { addBall(P, C, U, I, sx * 0.07, 0.115, 0.1, 0.035, top); addBall(P, C, U, I, sx * 0.078, 0.128, 0.115, 0.018, eye); }
      addBall(P, C, U, I, 0, 0.025, 0.56, 0.035, top);
      for (let z = 0.08; z < 0.56; z += 0.045) { const w = lerp(0.135, 0.07, z / 0.56); for (const sx of [-1, 1]) addCone(P, C, U, I, sx * w, -0.035, z, 0.009, 0.04, -1, tooth); }
    });
    // the lower jaw: hinged under the back of the skull, its own teeth, the pale throat
    const jaw = loft([{ z: -0.02, w: 0.13, h: 0.045, yc: -0.06 }, { z: 0.2, w: 0.11, h: 0.035, yc: -0.055, lip: 1 }, { z: 0.45, w: 0.08, h: 0.028, yc: -0.05, lip: 1 }, { z: 0.57, w: 0.06, h: 0.022, yc: -0.05 }], 10, (P, C, U, I) => {
      for (let z = 0.06; z < 0.55; z += 0.05) { const w = lerp(0.115, 0.06, z / 0.57); for (const sx of [-1, 1]) addCone(P, C, U, I, sx * w, -0.03, z, 0.008, 0.035, 1, tooth); }
    });
    // (the jaw's local origin at the hinge)
    jaw.translate(0, 0.03, -0.02);
    // the tail in three pieces, flattened side to side, the double crest of scutes running down to a single one
    const tailSeg = (w0, h0, w1, h1, crest) => loft([{ z: 0, w: w0, h: h0, yc: 0 }, { z: -0.3, w: (w0 + w1) / 2, h: (h0 + h1) / 2, yc: 0 }, { z: -0.58, w: w1, h: h1, yc: 0 }], 12, (P, C, U, I) => {
      for (let z = -0.04; z > -0.56; z -= 0.07) { const t = -z / 0.58, hh = lerp(h0, h1, t); for (const sx of crest > 1 ? [-0.035, 0.035] : [0]) addCone(P, C, U, I, sx * lerp(w0, w1, t) * 6, hh * 0.9, z, 0.02, 0.05 + hh * 0.15, 1, top); }
    });
    const tails = [tailSeg(0.16, 0.15, 0.11, 0.13, 2), tailSeg(0.11, 0.13, 0.055, 0.1, 2), tailSeg(0.055, 0.1, 0.012, 0.035, 1)];
    // a leg: out from the body, a bend, down to a splayed foot (one side; the other mirrored)
    const legGeo = (L, side) => {
      const P = [], C = [], U = [], I = [];
      const seg = (a, b, r0, r1) => {
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
        const cg = new THREE.CylinderGeometry(r1, r0, len, 7, 1); cg.translate(0, len / 2, 0);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
        cg.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), q, new THREE.Vector3(1, 1, 1)));
        const base = P.length / 3, ps = cg.attributes.position;
        for (let k = 0; k < ps.count; k++) { P.push(ps.getX(k), ps.getY(k), ps.getZ(k)); C.push(top.r, top.g, top.b); U.push(0, 0); }
        for (let k = 0; k < cg.index.count; k++) I.push(base + cg.index.getX(k));
      };
      const knee = [0.17 * L, -0.03, 0.02], foot = [0.22 * L, -0.15, 0.05 * L];
      seg([0, 0, 0], knee, 0.06 * L, 0.045 * L); seg(knee, foot, 0.042 * L, 0.035 * L);
      for (let k = -2; k <= 2; k++) seg(foot, [foot[0] + 0.03 + Math.abs(k) * 0.01, -0.165, foot[2] + 0.08 * Math.cos(k * 0.45) + 0.02, foot[2]], 0.016, 0.008);
      for (let k = -2; k <= 2; k++) { const e = P.length; seg(foot, [foot[0] + Math.sin(k * 0.42) * 0.09, -0.165, foot[2] + Math.cos(k * 0.42) * 0.09], 0.016, 0.008); void e; }
      if (side < 0) { for (let k = 0; k < P.length; k += 3) P[k] = -P[k]; for (let k = 0; k < I.length; k += 3) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      geo.setIndex(I); geo.computeVertexNormals();
      return geo;
    };
    const geos = [body, head, jaw, ...tails, legGeo(1, 1), legGeo(1, -1), legGeo(1.25, 1), legGeo(1.25, -1)];
    this.parts = geos.map(gg => { const m = new THREE.InstancedMesh(gg, mat, GATOR.N); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; });
  },
  // ---------- the gators ----------
  update(dt) {
    if (!this.parts) return;
    this.t += dt;
    const P = Player, inG = nearGlades(P.x, P.z, 200);
    // keep a few about you while you're out there: spawned where you can't see them arrive
    if (inG && (this.spawnT -= dt) <= 0) {
      this.spawnT = 0.7;
      if (this.list.length < GATOR.N) this.spawn();
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const g = this.list[i];
      const d = Math.hypot(g.x - P.x, g.z - P.z);
      if (!inG || (d > GATOR.R + 60 && !Traffic.visible(g.x, g.z, 2))) { this.list.splice(i, 1); continue; }
      this.think(g, dt, d);
    }
    this.draw();
  },
  spawn() {
    const P = Player, bank = Math.random() < 0.6, L = bank ? this.banks : this.waters;
    if (!L.length) return;
    for (let k = 0; k < 12; k++) {
      const s = L[Math.floor(Math.random() * L.length)], d = Math.hypot(s.x - P.x, s.z - P.z);
      if (d < 45 || d > GATOR.R) continue;
      if (d < 140 && Traffic.visible(s.x, s.z, 2)) continue;
      if (this.list.some(o => Math.hypot(o.x - s.x, o.z - s.z) < 14)) continue;
      const len = rand(2.2, 4.0);
      const g = { x: s.x, z: s.z, h: bank ? s.h + Math.PI + rand(-0.6, 0.6) : rand(0, TAU), y: WATER_Y, L: len, sc: len / GATOR.Lref, state: bank ? 'bask' : 'swim', t: rand(0, 20), sub: bank ? 0 : 0.35,
        jaw: 0, jawW: 0, gape: bank && Math.random() < 0.3, ph: rand(0, TAU), walk: 0, speed: 0, tuck: bank ? 0 : 1, hp: 60 + len * 25, curl: rand(-0.4, 0.4), headY: 0, wantH: 0, cool: 0, pitch: 0, roll: 0, dead: false };
      g.wantH = g.h;
      this.list.push(g);
      return;
    }
  },
  // the water's depth at a point (the marsh's ground under it)
  depth(x, z) { return WATER_Y - groundHeight(x, z); },
  think(g, dt, dP) {
    const P = Player, pv = P.vehicle, onFoot = !pv && P.state !== 'car';
    g.t += dt; g.cool -= dt;
    const dep = this.depth(g.x, g.z);
    let want = 0;
    // what's coming: you on foot, a boat roaring up
    const loud = pv && pv.t.boat && Math.hypot(pv.vx, pv.vz) > 5 && Math.hypot(pv.x - g.x, pv.z - g.z) < (pv.t.airboat ? 30 : 18);
    const swimming = P.state === 'swim';
    if (g.dead) {
      g.speed = damp(g.speed, 0, 3, dt); g.roll = damp(g.roll, 2.7, 2, dt); g.jawW = 0.3; g.tuck = 0.5;
      g.sub = dep > 0.4 ? 0.15 : 0;
    } else if (g.state === 'bask') {
      // lying out, now and then the jaws open wide to cool off and stay that way a while
      if (Math.random() < dt * 0.02) g.gape = !g.gape;
      g.jawW = g.gape ? 0.55 : 0;
      g.headY = Math.sin(g.t * 0.07 + g.ph) * 0.12;
      g.tuck = damp(g.tuck, 0, 2, dt);
      if (onFoot && dP < 4.2 && g.cool <= 0) { g.state = 'threat'; g.t = 0; Audio.hiss && Audio.hiss(g.x, g.z); }
      else if ((onFoot && dP < 11) || loud) { g.state = 'slide'; g.t = 0; }
    } else if (g.state === 'threat') {
      // mouth wide, up on its legs, hissing at you; still there after a second and it lunges
      g.jawW = 1.0; g.wantH = Math.atan2(P.x - g.x, P.z - g.z); g.headY = 0;
      if (g.t > 1.3) { if (onFoot && dP < 4.5) { g.state = 'lunge'; g.t = 0; } else { g.state = 'slide'; g.t = 0; } }
    } else if (g.state === 'lunge') {
      g.jawW = g.t < 0.35 ? 1.0 : 0; want = g.t < 0.4 ? 7 : 0;
      g.wantH = Math.atan2(P.x - g.x, P.z - g.z);
      if (!g.bit && g.t > 0.25 && dP < 1.2 + g.L * 0.55) {
        g.bit = true; Audio.hit && Audio.hit(0.6, g.x, g.z);
        if (onFoot || swimming) { P.hurt(rand(22, 34), 'gator'); if (P.knock && onFoot) P.knock(Math.sin(g.h) * 3, Math.cos(g.h) * 3, 1.5); FX.shake = Math.max(FX.shake, 0.4); }
      }
      if (g.t > 1.0) { g.bit = false; g.cool = 6; g.state = dep > 0.5 ? 'swim' : 'slide'; g.t = 0; }
    } else if (g.state === 'slide') {
      // off the bank and into the water, quick, and under
      if (!g.toWater) g.toWater = this.nearestWater(g.x, g.z);
      const T = g.toWater;
      if (T) g.wantH = Math.atan2(T.x - g.x, T.z - g.z);
      want = 2.6;
      if (dep > 0.7 || g.t > 6) { g.state = 'swim'; g.t = 0; g.toWater = null; g.sink = rand(6, 16); }
    } else if (g.state === 'swim') {
      // cruising: legs folded back, the tail sweeping it along, only the eyes and the back's ridge out of the water
      g.tuck = damp(g.tuck, 1, 3, dt); g.jawW = 0;
      want = g.sink > 0 ? 0.9 : 0.55;
      if ((g.sink = (g.sink || 0) - dt) > 0) g.sub = damp(g.sub, 1, 1.2, dt); else g.sub = damp(g.sub, 0.35, 0.8, dt);
      if (loud && g.sink <= 0) g.sink = rand(8, 20);
      // (it comes for you in the water)
      if (swimming && dP < 9 && g.cool <= 0) { g.wantH = Math.atan2(P.x - g.x, P.z - g.z); want = 2.4; g.sink = 0; if (dP < 2.6) { g.state = 'lunge'; g.t = 0; } }
      else {
        // (steer clear of the shallows: look ahead, turn away)
        const ax = g.x + Math.sin(g.h) * (3 + g.L), az = g.z + Math.cos(g.h) * (3 + g.L);
        if (this.depth(ax, az) < 0.8) g.wantH = g.h + (Math.sin(g.ph + g.t * 0.1) > 0 ? 1 : -1) * 1.2;
        else if (Math.random() < dt * 0.15) g.wantH = g.h + rand(-0.8, 0.8);
      }
      // (now and then it hauls out on a bank near by)
      if (g.t > 40 && Math.random() < dt * 0.02 && g.sink <= 0) { const b = this.nearestBank(g.x, g.z); if (b && Math.hypot(b.x - g.x, b.z - g.z) < 25) { g.bankTo = b; g.state = 'haul'; g.t = 0; } }
    } else if (g.state === 'haul') {
      const b = g.bankTo; g.wantH = Math.atan2(b.x - g.x, b.z - g.z); want = 0.7; g.sub = damp(g.sub, 0, 1, dt);
      if (Math.hypot(b.x - g.x, b.z - g.z) < 1 || g.t > 40) { g.state = 'bask'; g.t = 0; g.h += Math.PI * 0.85; g.wantH = g.h; }
      if ((onFoot && dP < 11) || loud) { g.state = 'swim'; g.t = 0; g.sink = rand(6, 14); }
    }
    // move
    let dh = wrapAngle(g.wantH - g.h);
    g.h = wrapAngle(g.h + clamp(dh, -1.4 * dt, 1.4 * dt));
    g.speed = damp(g.speed, want, want > g.speed ? 3 : 2, dt);
    g.x += Math.sin(g.h) * g.speed * dt; g.z += Math.cos(g.h) * g.speed * dt;
    g.ph += dt * (0.8 + g.speed * 2.2);
    g.walk = damp(g.walk, g.speed > 0.15 && g.tuck < 0.5 ? 1 : 0, 4, dt);
    g.jaw = damp(g.jaw, g.jawW, g.jawW > g.jaw ? 9 : 4, dt);
    // its height: on the ground, or floating with the top of the head at the surface (lower as it sinks)
    const gy = groundHeight(g.x, g.z), float = WATER_Y - 0.22 * g.sc - g.sub * 0.55;
    g.y = damp(g.y, Math.max(gy, dep > 0.35 ? float : gy), 4, dt);
  },
  nearestWater(x, z) {
    let best = null, bd = 1e9;
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; for (const r of [4, 8, 13]) { const qx = x + Math.sin(a) * r, qz = z + Math.cos(a) * r; if (this.depth(qx, qz) > 0.9 && r < bd) { bd = r; best = { x: qx, z: qz }; } } }
    return best;
  },
  nearestBank(x, z) {
    let best = null, bd = 1e9;
    for (const b of this.banks) { const d = Math.abs(b.x - x) + Math.abs(b.z - z); if (d < bd) { bd = d; best = b; } }
    return best;
  },
  // ---------- posing the parts ----------
  draw() {
    const M = this.parts, n = this.list.length, m0 = _gM0, m1 = _gM1, m2 = _gM2, q = _gQ, e = _gE, v = _gV, s = _gS;
    for (const p of M) p.count = n;
    for (let i = 0; i < n; i++) {
      const g = this.list[i], sc = g.sc, wv = g.walk, tk = g.tuck;
      // the whole animal: where it is, which way it faces, rolled over when it's dead
      e.set(g.pitch, g.h, g.roll, 'YXZ'); q.setFromEuler(e); v.set(g.x, g.y, g.z); s.set(sc, sc, sc);
      m0.compose(v, q, s);
      // (a wave down the body as it swims or walks)
      const sw = Math.sin(g.ph) * (0.08 + 0.12 * tk) * Math.min(1, g.speed + 0.15), bodyYaw = sw * 0.35;
      m1.makeRotationY(bodyYaw); _gB.multiplyMatrices(m0, m1);
      M[0].setMatrixAt(i, _gB);
      // the head turns a little, lifts when it hisses
      e.set(-(g.state === 'threat' ? 0.18 : 0.04) , g.headY - bodyYaw * 0.6, 0, 'YXZ'); q.setFromEuler(e); v.set(0, 0.2, 1.06); s.set(1, 1, 1);
      m1.compose(v, q, s); _gH.multiplyMatrices(_gB, m1); M[1].setMatrixAt(i, _gH);
      m2.makeRotationX(g.jaw * 0.75); m1.multiplyMatrices(_gH, m2); M[2].setMatrixAt(i, m1);
      // the tail: three joints, each swinging further than the last, a lazy curl when it lies still
      _gT.copy(_gB); v.set(0, 0.17, -0.26);
      for (let k = 0; k < 3; k++) {
        const a = g.curl * (1 - wv) * (1 - tk) * 0.5 + Math.sin(g.ph - k * 0.9) * (0.1 + 0.3 * tk + 0.12 * wv) * Math.min(1, g.speed * 1.5 + 0.15);
        m2.makeRotationY(a); m2.setPosition(v); m1.multiplyMatrices(_gT, m2); M[3 + k].setMatrixAt(i, m1); _gT.copy(m1); v.set(0, 0, -0.56);
      }
      // the legs: planted out to the sides, stepping in diagonal pairs as it walks; folded back along it in the water
      const legs = [[0.2, 0.13, 0.78, 1, 0], [-0.2, 0.13, 0.78, -1, Math.PI], [0.22, 0.14, -0.12, 1, Math.PI], [-0.22, 0.14, -0.12, -1, 0]];
      for (let k = 0; k < 4; k++) {
        const L = legs[k], step = Math.sin(g.ph + L[4]) * 0.55 * wv;
        e.set(0, L[3] * (step - tk * 1.25) + (k > 1 ? 0.25 * L[3] : -0.1 * L[3]) * (1 - tk), L[3] * (0.1 + tk * 0.55 - Math.max(0, Math.cos(g.ph + L[4])) * 0.25 * wv), 'YXZ');
        q.setFromEuler(e); v.set(L[0], L[1], L[2]); s.set(1, 1, 1); m1.compose(v, q, s); m2.multiplyMatrices(_gB, m1); M[6 + k].setMatrixAt(i, m2);
      }
    }
    for (const p of M) p.instanceMatrix.needsUpdate = true;
  },
  // (a bullet: the nearest gator along it, if one's nearer than what it hit)
  ray(ox, oy, oz, dx, dy, dz, maxT) {
    let best = null, bt = maxT;
    for (const g of this.list) {
      if (g.dead) continue;
      // (a capsule down its body and head)
      const hx = Math.sin(g.h), hz = Math.cos(g.h), ax = g.x - hx * 0.3 * g.sc, az = g.z - hz * 0.3 * g.sc, bx = g.x + hx * 1.6 * g.sc, bz = g.z + hz * 1.6 * g.sc, cy = g.y + 0.2 * g.sc;
      const t = rayCapsule(ox, oy, oz, dx, dy, dz, ax, cy, az, bx, cy, bz, 0.3 * g.sc, bt);
      if (t >= 0 && t < bt) { bt = t; best = g; }
    }
    return best ? { g: best, t: bt } : null;
  },
  shot(g, dmg, shooter) {
    g.hp -= dmg;
    FX.bodyHit && FX.bodyHit(g.x, g.y + 0.3, g.z, 0, 0);
    if (g.hp <= 0 && !g.dead) { g.dead = true; g.state = 'dead'; g.t = 0; Audio.splash(g.x, g.z, 0.6); return 2; }
    // hit and alive: under, and away (or, close up on land, straight at you)
    if (g.state === 'bask' || g.state === 'haul') { g.state = 'slide'; g.t = 0; }
    else if (g.state === 'swim') g.sink = rand(10, 20);
    void shooter;
    return 1;
  },
};
const _gM0 = new THREE.Matrix4(), _gM1 = new THREE.Matrix4(), _gM2 = new THREE.Matrix4(), _gB = new THREE.Matrix4(), _gH = new THREE.Matrix4(), _gT = new THREE.Matrix4();
const _gQ = new THREE.Quaternion(), _gE = new THREE.Euler(), _gV = new THREE.Vector3(), _gS = new THREE.Vector3();
