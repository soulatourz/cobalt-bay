// ============================================================
// Weather. Most days are clear; now and then cloud comes over, it rains for an hour or two of game time, and
// once in a while a thunderstorm rolls in off the sea. Rain darkens the sky and the light, soaks every surface
// outdoors (darker, glossier, puddles in the low spots that ring with the drops: see the wet chunk in 04a), falls
// in streaks around you and drums on everything; in a storm lightning lights up the clouds and the thunder
// follows it in. People put up umbrellas or hurry along, the beach and the café tables empty, fewer people are
// out at all, drivers put their lights on and slow down, and the roads get slippery.
// Settings > Display > Weather: changing (the default), always clear, always raining, always stormy.
// ============================================================
// over: cloud cover; rain: how hard; storm: lightning; wind: how much the rain slants; p: how often (when the
// weather changes, from a clear spell); h: how long it lasts, in game hours
const WX = {
  clear: { over: 0, rain: 0, storm: 0, wind: 0.15, p: 0.5, h: [3, 8] },
  cloudy: { over: 0.72, rain: 0, storm: 0, wind: 0.35, p: 0.22, h: [1.5, 4] },
  rain: { over: 0.94, rain: 0.55, storm: 0, wind: 0.4, p: 0.19, h: [1.2, 3.5] },
  storm: { over: 1, rain: 1, storm: 1, wind: 0.9, p: 0.09, h: [1, 2.2] },
  // (V150) the marine layer: a low grey fog in off the sea, in the early morning; it burns off by late morning
  fog: { over: 0.8, rain: 0, storm: 0, wind: 0.05, fog: 1, p: 0, h: [2, 4] },
};
const WX_NAMES = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', storm: 'Thunderstorm', fog: 'Fog' };
const _wxc = new THREE.Color();
const Weather = {
  kind: 'clear', left: 6, over: 0, rain: 0, storm: 0, fog: 0, wind: 0.15, wet: 0, flash: 0, flashT: -1, boltT: 8,
  windA: 0.6, gloom: 0,
  init() {
    const W = Save.d.weather;
    if (W && WX[W.kind]) { this.kind = W.kind; this.left = W.left || 2; }
    const K = WX[this.mode()] || WX.clear;
    // (start already in it: no slow fade in at the start of a session)
    this.over = K.over; this.rain = K.rain; this.storm = K.storm; this.fog = K.fog || 0; this.wind = K.wind; this.wet = K.rain > 0 ? 1 : 0;
    this.initRain();
    this.initBolt();
    Umbrellas.init();
  },
  // what the sky is doing: the schedule's weather, or the one picked in Settings
  mode() { const s = Save.d.settings.weather || 'live'; return s === 'live' ? this.kind : s; },
  set(kind) {
    this.kind = kind;
    const K = WX[kind];
    this.left = lerp(K.h[0], K.h[1], Quantum.luck());
    this.windA = Quantum.luck() * TAU;
    Save.d.weather = { kind, left: this.left };
  },
  // what comes next: after rain it clears up; out of a clear spell, anything
  next() {
    // (V230: as one quantum state, measured now: 05c_quantum)
    const k = this.kind, Q = Quantum;
    if (k === 'hurricane') return typeof Hurricane !== 'undefined' && Hurricane.on ? 'hurricane' : 'cloudy';
    if (k === 'rain' || k === 'storm') return Q.weather({ cloudy: 0.6, clear: 0.4 });
    if (k === 'cloudy') return Q.weather({ clear: 0.42, rain: 0.4, storm: 0.18 });
    if (k === 'fog') return Q.weather({ clear: 0.75, cloudy: 0.25 });
    // (the marine layer rolls in before dawn: a clear night turning over between three and seven, now and then)
    if (k === 'clear' && Time.hour > 3 && Time.hour < 7) return Q.weather({ fog: 0.3, clear: 0.2, cloudy: 0.22, rain: 0.19, storm: 0.09 });
    const odds = {}; for (const n in WX) if (WX[n].p > 0) odds[n] = WX[n].p;
    return Q.weather(odds);
  },
  // straight to a kind of weather (tests, and the setting): no build-up
  force(kind) {
    const K = WX[kind] || WX.clear;
    this.set(kind);
    this.over = K.over; this.rain = K.rain; this.storm = K.storm; this.fog = K.fog || 0; this.wind = K.wind; this.wet = K.rain > 0 ? 1 : this.wet * 0.3;
  },
  // grip on a wet road (the tyres' share of the surface's grip)
  gripK() { return 1 - 0.22 * this.wet; },
  // how much like night the lights should behave (headlights, street lamps)
  lightsK() { return Math.max(Time.night, this.gloom); },
  update(dt) {
    if (!this.rainMesh) this.init();
    if ((Save.d.settings.weather || 'live') === 'live') {
      this.left -= dt * Time.speed;
      if (this.left <= 0) this.set(this.next());
      else if (Save.d.weather) Save.d.weather.left = this.left;
    }
    const K = WX[this.mode()] || WX.clear, m = this.mode();
    // (picked in Settings: it changes in a few seconds rather than rolling in)
    if (this.lastMode !== undefined && m !== this.lastMode && (Save.d.settings.weather || 'live') !== 'live') this.fastT = 10;
    this.lastMode = m;
    const fast = (this.fastT = Math.max(0, (this.fastT || 0) - dt)) > 0 ? 8 : m === 'hurricane' ? 3 : 1;
    // the cloud builds first and the rain follows it in (and stops before the sky clears)
    const kO = 1 - Math.exp(-dt * 0.045 * fast), kR = 1 - Math.exp(-dt * 0.07 * fast);
    this.over += (K.over - this.over) * kO;
    this.rain += ((this.over > K.over * 0.85 || (m === 'hurricane' && this.over > 0.6) ? K.rain : 0) - this.rain) * kR;
    this.storm += ((this.rain > 0.5 ? K.storm : 0) - this.storm) * kR;
    this.wind += (K.wind - this.wind) * kO;
    // (the fog burns off as the sun gets up: by late morning it's going whatever the forecast says)
    const fogTo = (K.fog || 0) * (Time.hour > 10.5 && Time.hour < 20 ? Math.max(0, 1 - (Time.hour - 10.5) / 1.5) : 1);
    this.fog += (fogTo - this.fog) * kO; if (this.fog < 0.002) this.fog = 0;
    if (this.rain < 0.002) this.rain = 0;
    // soaked in a minute of rain, dry again a few minutes after it stops (quicker in sunshine)
    if (this.rain > 0.05) this.wet = Math.min(1, this.wet + dt * 0.035 * (0.4 + this.rain));
    else this.wet = Math.max(0, this.wet - dt * (0.003 + 0.006 * (1 - this.over) * (1 - Time.night)) * (fast > 1 ? 4 : 1));
    // lightning, now and then in a storm: the flash, the bolt, and the thunder after it
    if (this.storm > 0.4) {
      this.boltT -= dt;
      if (this.boltT <= 0) { this.boltT = rand(6, 20) / this.storm; this.strike(); }
    }
    if (this.flashT >= 0) {
      this.flashT += dt;
      const t = this.flashT, F = [[0, 1], [0.06, 0.12], [0.11, 0.85], [0.16, 0.08], [0.28, 0.45], [0.36, 0]];
      let f = 0;
      for (let i = 0; i < F.length - 1; i++) if (t >= F[i][0] && t < F[i + 1][0]) { f = lerp(F[i][1], F[i + 1][1], (t - F[i][0]) / (F[i + 1][0] - F[i][0])); break; }
      this.flash = f * this.flashK;
      if (t > 0.36) { this.flashT = -1; this.flash = 0; }
      if (this.bolt) this.bolt.visible = t < 0.2 && f > 0.3;
    }
    if (this.thunderT > 0) { this.thunderT -= dt; if (this.thunderT <= 0) Audio.thunder(this.thunderK); }
    // the shared uniforms (nothing gets rained on indoors)
    const U = Atmos.U;
    U.uWet.value = this.wet; U.uRain.value = (World.indoor || 0) > 0.5 ? 0 : this.rain; U.uTimeR.value = Game.time || 0;
    this.updateRain();
    Umbrellas.update();
    Audio.rain(this.rain, (World.indoor || 0) > 0.5 || (typeof Underwater !== 'undefined' && Underwater.on), !!Player.vehicle);
    if (Audio.gale) Audio.gale(this.wind, typeof Hurricane !== 'undefined' ? Hurricane.gust || 1 : 1, (World.indoor || 0) > 0.5, !!Player.vehicle);
  },
  // called from updateTimeOfDay with the clear-sky colours already set: grey them over, dim the sun, thicken the
  // haze, flash with the lightning. Returns the gloom (0..1: how dark it is for the lamps)
  atmos() {
    const o = this.over, r = this.rain, st = this.storm, f = this.flash;
    const U = Sky.uniforms, A = Atmos.U;
    U.uOver.value = o; U.uRainS.value = r; U.uFlash.value = f;
    if (o < 0.002 && f < 0.002 && this.fog < 0.002) { this.gloom = 0; return 0; }
    const grey = (c, k, dark) => { const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.lerp(_wxc.setRGB(l * 0.93, l * 0.96, l), k).multiplyScalar(1 - dark); };
    grey(U.uZen.value, o * 0.85, r * 0.35); grey(U.uHor.value, o * 0.8, r * 0.3); grey(U.uHaze.value, o * 0.9, r * 0.3);
    grey(scene.fog.color, o * 0.8, r * 0.35);
    A.uFogSunCol.value.lerp(scene.fog.color, o * 0.9);
    A.uFogP.value.x *= 1 + o * 0.6 + r * 2.4 + st * 0.8 + (typeof Hurricane !== 'undefined' ? Hurricane.k * 3.5 : 0);
    // (V150) the marine layer: thick near the ground and thinning fast with height, so the street's lost in it a couple of
    // hundred metres off while the tops of the towers stand clear above it; the haze goes a soft pearl grey
    const fg = this.fog;
    if (fg > 0.002) {
      A.uFogP.value.x = lerp(A.uFogP.value.x, 0.0105, fg); A.uFogP.value.y = lerp(1 / 420, 1 / 95, fg);
      const pl = 0.78 * (1 - 0.8 * Time.night);
      scene.fog.color.lerp(_wxc.setRGB(pl * 0.97, pl, pl * 1.02), fg * 0.8); A.uFogSunCol.value.lerp(_wxc.setRGB(pl * 1.04, pl * 1.02, pl * 0.98), fg * 0.7);
      U.uSunVis.value *= 1 - 0.7 * fg; World.sun.intensity *= 1 - 0.55 * fg;
    } else A.uFogP.value.y = 1 / 420;
    U.uSunVis.value *= 1 - o * 0.97;
    U.uMoonVis.value *= 1 - o * 0.97;
    Sky.stars.material.opacity *= 1 - o;
    World.sun.intensity *= Math.max(0.04, 1 - 0.84 * o - 0.1 * r);
    // (a camera opens up under cloud: the picture doesn't go as dark as the light does)
    World.exposure *= 1 + 0.3 * o * (1 - Time.night);
    if (typeof Hurricane !== 'undefined' && Hurricane.k > 0) { World.exposure *= 1 - 0.38 * Hurricane.k; World.hemi.intensity *= 1 - 0.3 * Hurricane.k; }
    // lightning: everything lit blue-white for an instant
    World.hemi.intensity += f * 2.8;
    this.gloom = o * 0.42 + r * 0.25 + st * 0.2 + this.fog * 0.15 + (typeof Hurricane !== 'undefined' ? Hurricane.k * 0.25 : 0);
    return this.gloom;
  },
  // ---------- rain ----------
  // streaks in a box that travels with the camera; each drop falls and wraps round, all in the vertex shader
  initRain() {
    // (one plain geometry: four corners per drop, each carrying the drop's own random numbers)
    const N = 7000, base = new THREE.BufferGeometry(), R = mulberry32(77);
    const pos = new Float32Array(N * 12), d = new Float32Array(N * 16), idx = new Uint32Array(N * 6);
    const corner = [[-1, 0], [1, 0], [-1, 1], [1, 1]];
    for (let i = 0; i < N; i++) {
      const r = [R(), R(), R(), R()];
      for (let c = 0; c < 4; c++) { pos.set([corner[c][0], corner[c][1], 0], (i * 4 + c) * 3); d.set(r, (i * 4 + c) * 4); }
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    }
    base.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    base.setAttribute('aDrop', new THREE.BufferAttribute(d, 4));
    base.setIndex(new THREE.BufferAttribute(idx, 1));
    this.rainU = { uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uAmt: { value: 0 }, uWind: { value: new THREE.Vector2() }, uLen: { value: 1 }, uCol: { value: new THREE.Color(0.8, 0.83, 0.88) }, uA: { value: 0.3 } };
    const m = new THREE.ShaderMaterial({
      // (the streaks are turned to face the camera in the shader: either winding can come out)
      uniforms: this.rainU, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aDrop; uniform vec3 uCam; uniform float uT, uAmt, uLen; uniform vec2 uWind; varying float vA;
        const vec3 BOX = vec3(46.0, 28.0, 46.0);
        void main() {
          float e = position.y, s = position.x;
          float sp = 8.5 + aDrop.w * 3.5;
          vec3 p = aDrop.xyz * BOX;
          p.y -= uT * sp; p.xz += uWind * uT;
          vec3 w = uCam + mod(p - uCam + BOX * 0.5, BOX) - BOX * 0.5;
          vec3 dir = normalize(vec3(uWind.x, -sp, uWind.y));
          // (shorter close to the camera, where a long streak would fill the view)
          float dw = length(cameraPosition - w);
          vec3 a = w - dir * (0.3 + aDrop.w * 0.4) * uLen * clamp(dw / 7.0, 0.3, 1.0) * e;
          vec3 toC = cameraPosition - a; float dc = length(toC);
          a += normalize(cross(dir, toC / max(dc, 1e-3))) * s * 0.0055 * (1.0 + dc * 0.07);
          vA = step(fract(aDrop.w * 7.13 + aDrop.x * 3.1), uAmt) * smoothstep(1.2, 3.5, dc) * (1.0 - smoothstep(15.0, 22.0, dc)) * mix(0.2, 1.0, e);
          gl_Position = projectionMatrix * viewMatrix * vec4(a, 1.0);
        }`,
      fragmentShader: 'uniform vec3 uCol; uniform float uA; varying float vA; void main() { if (vA < 0.01) discard; gl_FragColor = vec4(uCol, vA * uA); }',
    });
    this.rainMesh = new THREE.Mesh(base, m);
    this.rainMesh.frustumCulled = false; this.rainMesh.renderOrder = 5; this.rainMesh.visible = false;
    scene.add(this.rainMesh);
  },
  updateRain() {
    const U = this.rainU, cp = camera.position;
    const inside = (World.indoor || 0) > 0.5 || (typeof Underwater !== 'undefined' && Underwater.on);
    this.rainMesh.visible = this.rain > 0.01 && !inside;
    if (!this.rainMesh.visible) return;
    U.uCam.value.copy(cp); U.uT.value = Game.time || 0;
    U.uAmt.value = clamp(this.rain * 1.1, 0, 1);
    const ws = this.wind * 4.5 * (this.wind > 1 ? 1.5 : 1);
    U.uWind.value.set(Math.cos(this.windA) * ws, Math.sin(this.windA) * ws);
    // lighter against a dark night sky, and lit up by the lightning
    const n = Time.night;
    U.uCol.value.setRGB(0.74, 0.78, 0.84).multiplyScalar(lerp(1, 0.45, n) + this.flash * 1.5);
    U.uA.value = lerp(0.3, 0.24, n);
    // (V155: a hurricane's rain is driven nearly flat, long streaks, sheets of it)
    const hk = typeof Hurricane !== 'undefined' ? Hurricane.k : 0;
    U.uLen.value = 1 + hk * 1.4; U.uA.value *= 1 + hk * 0.6;
  },
  // ---------- lightning ----------
  initBolt() {
    this.boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.8), transparent: true, opacity: 0.95, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false });
  },
  strike() {
    // somewhere out over the city or the sea, a few hundred metres off
    const a = rand(0, TAU), dist = rand(280, 950), cp = camera.position;
    const x = cp.x + Math.cos(a) * dist, z = cp.z + Math.sin(a) * dist;
    this.flashT = 0; this.flashK = clamp(1.25 - dist / 1400, 0.45, 1);
    // the bolt: a jagged ribbon from the cloud base to the ground, with a branch or two
    if (this.bolt) { scene.remove(this.bolt); this.bolt.geometry.dispose(); }
    const pos = [], seg = (x0, y0, z0, x1, y1, z1, w) => {
      const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, ox = -dz / l * w, oz = dx / l * w;
      // (facing the camera well enough from this far away: widen across the view direction)
      const vx = cp.x - (x0 + x1) / 2, vz = cp.z - (z0 + z1) / 2, vl = Math.hypot(vx, vz) || 1, sx = -vz / vl * w, sz = vx / vl * w;
      pos.push(x0 - sx, y0, z0 - sz, x0 + sx, y0, z0 + sz, x1 + sx, y1, z1 + sz, x0 - sx, y0, z0 - sz, x1 + sx, y1, z1 + sz, x1 - sx, y1, z1 - sz);
    };
    const run = (x0, y0, z0, y1, w, n, branch) => {
      let px = x0, py = y0, pz = z0;
      for (let i = 1; i <= n; i++) {
        const ny = lerp(y0, y1, i / n), nx = px + rand(-14, 14), nz = pz + rand(-14, 14);
        seg(px, py, pz, nx, ny, nz, w);
        if (branch && Math.random() < 0.18) run(nx, ny, nz, ny - rand(40, 110), w * 0.5, 4, false);
        px = nx; py = ny; pz = nz;
      }
    };
    run(x, 420, z, 0, 1.6, 16, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.bolt = new THREE.Mesh(g, this.boltMat); this.bolt.frustumCulled = false; this.bolt.renderOrder = -8;
    scene.add(this.bolt);
    // sound travels about a third of a kilometre a second
    this.thunderT = dist / 340; this.thunderK = clamp(1.2 - dist / 1100, 0.25, 1);
  },
};

// ---------- umbrellas ----------
// Up over the heads of the people out walking in the rain, held in the right hand (see the umbrella arm in
// 07a and umbW in 07b). The canopies and the shafts are two instanced meshes, placed each frame from the rigs.
const UMB_COLS = [0x16171a, 0x16171a, 0x16171a, 0x1c2a4a, 0x7a1820, 0x1f3a2a, 0x4a4e56, 0xc8b04a, 0x3a2a4a, 0xd84a6a, 0x2a6ab8];
const _ua = new THREE.Vector3(), _ub = new THREE.Vector3(), _uq = new THREE.Quaternion(), _us = new THREE.Vector3(), _um = new THREE.Matrix4(), _uup = new THREE.Vector3(0, 1, 0), _uc = new THREE.Color();
const Umbrellas = {
  max: 64,
  init() {
    // eight panels on their ribs, a tip on top; the shaft from the hand up into it
    const cg = new THREE.ConeGeometry(0.56, 0.24, 8, 1, true).translate(0, -0.12, 0);
    const tip = new THREE.CylinderGeometry(0.006, 0.006, 0.12, 4).translate(0, 0.05, 0);
    const canopy = mergeGeos([{ geo: cg }, { geo: tip }]);
    this.canopy = new THREE.InstancedMesh(canopy, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide }), this.max);
    this.shaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.4, metalness: 0.6 }), this.max);
    for (const m of [this.canopy, this.shaft]) { m.count = 0; m.frustumCulled = false; m.castShadow = true; Cascades.cap(m, 'mid'); scene.add(m); }
    this.canopy.setColorAt(0, _uc.setHex(0)); // (makes the colour buffer)
  },
  update() {
    let i = 0;
    const cp = camera.position;
    for (const p of Peds.list) {
      if (i >= this.max) break;
      const a = p.anim, w = a ? a.umbW || 0 : 0;
      if (w < 0.2 || p.slot < 0 || p.removed || p.dead) continue;
      if (d2(p.x, p.z, cp.x, cp.z) > 95 * 95) continue;
      const J = p.rig.pts, S = p.rig.S;
      // the grip a hand's width past the wrist, the canopy over the head (a little toward the hand)
      const wx = J[J_WRR * 3], wy = J[J_WRR * 3 + 1], wz = J[J_WRR * 3 + 2];
      const ex = J[J_ELR * 3], ey = J[J_ELR * 3 + 1], ez = J[J_ELR * 3 + 2];
      const fl = Math.hypot(wx - ex, wy - ey, wz - ez) || 1;
      _ua.set(wx + (wx - ex) / fl * 0.07, wy + (wy - ey) / fl * 0.07, wz + (wz - ez) / fl * 0.07);
      const hx = J[J_HEAD * 3], hy = J[J_HEAD * 3 + 1], hz = J[J_HEAD * 3 + 2];
      _ub.set(hx + (_ua.x - hx) * 0.3, hy + 0.5 * S, hz + (_ua.z - hz) * 0.3);
      _us.subVectors(_ub, _ua);
      const len = _us.length();
      if (len < 0.2) continue;
      _uq.setFromUnitVectors(_uup, _us.divideScalar(len));
      _um.compose(_ua, _uq, _us.set(1, len + 0.04, 1));
      this.shaft.setMatrixAt(i, _um);
      const open = smooth01((w - 0.2) / 0.8);
      _um.compose(_ub, _uq, _us.set(0.2 + 0.8 * open, 0.6 + 0.4 * open, 0.2 + 0.8 * open).multiplyScalar(S));
      this.canopy.setMatrixAt(i, _um);
      if (p.umbCol === undefined) p.umbCol = UMB_COLS[p.id % UMB_COLS.length];
      this.canopy.setColorAt(i, _uc.setHex(p.umbCol));
      i++;
    }
    this.canopy.count = this.shaft.count = i;
    if (i) { this.canopy.instanceMatrix.needsUpdate = true; this.shaft.instanceMatrix.needsUpdate = true; this.canopy.instanceColor.needsUpdate = true; }
  },
};
