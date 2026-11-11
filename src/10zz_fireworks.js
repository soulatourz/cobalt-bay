// ============================================================
// V83: fireworks over the bay, Saturday nights at half past nine. From about a quarter to nine people come down
// to Sandline beach and settle on the sand, sitting in twos and threes and standing about, all looking out to
// sea, where a barge is moored a couple of hundred metres out with its racks of mortars and its red lights. At
// 9:30 the first shells go up: a whistle, a thump from the water, a trail of sparks climbing, and the burst,
// the bang reaching you a moment after the light. Twenty minutes of it: peonies in every colour, gold willows
// that hang and drip, rings, palms, crossettes that split again, crackling glitter, now and then a heart, white
// salutes that you feel in your chest; the sky lights up with each one. A pause, and then the finale, everything
// at once, and the beach cheers and claps.
// E on the sand: sit down and watch (the camera's set for it, a few views; E to get up). With someone on a
// date beside you, it's about as good as a date gets. While the show's on and you're there, the clock goes by
// slower, so it lasts.
// ============================================================
const FWK = { day: 5, gather: 20.75, start: 21.5, len: 1 / 3, x: 430, z: SHORE_Z + 230, slow: 0.12, crowd: 70, x0: 250, x1: 620 };
POSES.fwSit = mkPose({ ground: 0, hipY: 0.13, bodyPitch: -0.42, sX: 0.12, nX: -0.5, lFl0: -1.45, lAb0: 0.12, kFl0: 0.25, fFl0: 0.5, lFl1: -1.2, lAb1: 0.05, kFl1: 1.25, fFl1: 0.35,
  aFl0: 0.75, aAb0: 0.25, aYw0: -0.2, eFl0: -0.05, aFl1: 0.75, aAb1: 0.25, aYw1: -0.2, eFl1: -0.05 });
POSES.fwLook = mkPose({ nX: -0.55, aFl0: 0.05, aFl1: 0.05 });
POSES.fwPoint = mkPose({ nX: -0.55, aFl1: -2.3, aAb1: 0.15, eFl1: -0.1 });
POSES.fwClap = mkPose({ nX: -0.4, aFl0: -1.2, aAb0: -0.45, eFl0: -1.3, aFl1: -1.2, aAb1: -0.45, eFl1: -1.3 });
// (the bursts: how much bigger than they're written below, in speed and in the size of the stars)
const FW_V = 2.8, FW_SZ = 1.9;
const FW_COLS = [[1, 0.25, 0.25], [1, 0.75, 0.25], [0.3, 0.6, 1], [0.45, 1, 0.45], [1, 0.4, 0.85], [0.75, 0.45, 1], [1, 1, 1], [0.3, 1, 0.95]];
const Fireworks = {
  built: false, peds: [], shells: [], later: [], flash: 0, show: null, watch: null, shot: 0, shotT: 0,
  isNight() { return ((Save.d.day || 0) % 7 + 7) % 7 === FWK.day; },
  init() {
    // the fireworks themselves: their own particles, big and seen from far off
    this.sys = new ParticleSystem(12000, true);
    this.sys.uniforms.uFogFar.value = 4000;
    // the barge: a dark flat hull, the mortar racks, red lights at the corners
    const B = new PBRBuilder(), y = WATER_Y, x = FWK.x, z = FWK.z;
    B.box(x - 14, x + 14, y - 0.6, y + 0.9, z - 5, z + 5, _c('#2a2c30'), RM.metal);
    for (let i = -3; i <= 3; i++) B.box(x + i * 3.6 - 1.2, x + i * 3.6 + 1.2, y + 0.9, y + 1.7, z - 2.5, z + 2.5, _c('#5a4a3a'), RM.wood);
    B.box(x + 9, x + 12.5, y + 0.9, y + 3.2, z - 3.5, z - 0.5, _c('#d8d8d0'), RM.plastic);
    this.barge = new THREE.Mesh(B.build(), pbrMaterial({ key: 'fwbarge' })); this.barge.visible = false; scene.add(this.barge);
    const lm = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
    this.lamps = new THREE.Group();
    for (const sx of [-13.5, 13.5]) for (const sz of [-4.5, 4.5]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), lm); l.position.set(x + sx, y + 1.5, z + sz); this.lamps.add(l); }
    this.lamps.visible = false; scene.add(this.lamps);
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.sys) return;
    this.sys.uniforms.uScale.value = FX.smokeSys.uniforms.uScale.value;
    // (nothing in the sky and no show tonight: nothing to move)
    if (this.built || this.shells.length || this.later.length || this.sys.alive) this.sys.update(dt);
    this.flash = Math.max(0, this.flash - dt * 5);
    if (this.refl) { const o = this.refl.material; o.opacity = Math.max(0, o.opacity - dt * 1.4); this.refl.visible = o.opacity > 0.01; }
    const h = Time.hour, P = Player, dBeach = Math.hypot(P.x - FWK.x, P.z - (BEACH_Z0 + 8));
    const on = this.isNight() && h >= FWK.gather && h < FWK.start + FWK.len + 0.3 && dBeach < 1600;
    if (on !== this.built) { this.built = on; this.barge.visible = this.lamps.visible = on; if (!on) this.clear(); }
    for (let i = this.later.length - 1; i >= 0; i--) { const L = this.later[i]; if ((L.t -= dt) <= 0) { this.later.splice(i, 1); L.fn(); } }
    this.tickShells(dt);
    if (!this.built) return;
    // the crowd coming down to the sand (only near enough to see them)
    if (dBeach < 420 && h < FWK.start + FWK.len + 0.1 && this.peds.length < FWK.crowd && Humans.free.length > 18 && (this.spT = (this.spT || 0) - dt) <= 0) { this.spT = 0.15; this.spawnWatcher(); }
    this.crowdTick(dt);
    // the show
    const u = (h - FWK.start) / FWK.len;
    if (u >= 0 && u < 1.15) {
      const S = this.show || (this.show = { t: 0, next: 0, fin: false, cheered: false });
      // (slower on the clock while you're down here for it)
      const here = dBeach < 700 || !!this.watch;
      if (here && u < 1.02) { Time.slow = FWK.slow; this.slowed = true; } else if (this.slowed) { Time.slow = 1; this.slowed = false; }
      S.t += dt;
      if (u < 1 && (S.next -= dt) <= 0) this.fire(u, S);
      if (u >= 1 && !S.cheered) { S.cheered = true; this.cheer(1); this.dateWow(); if (this.watch) HUD.toast('The last of the smoke drifts off over the water. The whole beach is clapping'); }
    } else if (this.slowed) { Time.slow = 1; this.slowed = false; }
  },
  clear() {
    for (const p of this.peds) if (!p.removed) p.remove();
    this.peds = []; this.show = null;
    if (this.slowed) { Time.slow = 1; this.slowed = false; }
  },
  // after the sky's been lit: the hemisphere light up with each burst (called after the time of day sets it)
  light() { if (this.flash > 0.01 && World.hemi) World.hemi.intensity += this.flash * 0.9 * Time.night; },
  // ---------- the running order ----------
  fire(u, S) {
    const big = u < 0.06 || u > 0.86, lull = u > 0.78 && u < 0.86;
    if (lull) { S.next = 0.4; return; }
    if (u < 0.06) { this.launch(pick(['willow', 'salute', 'peony'])); S.next = rand(1.4, 2.2); return; }
    if (u > 0.86) {
      // the finale: three, four at once, quicker and quicker
      if (!S.fin) { S.fin = true; if (this.watch) HUD.toast('The finale!'); }
      const k = clamp((u - 0.86) / 0.14, 0, 1), n = 4 + Math.floor(Math.random() * 3) + Math.round(k * 3);
      for (let i = 0; i < n; i++) this.later.push({ t: i * rand(0.04, 0.16), fn: () => this.launch(pick(['peony', 'peony', 'peony2', 'willow', 'crackle', 'ring', 'palm', 'salute', 'crossette'])) });
      S.next = rand(0.25, 0.45) * (1 - 0.4 * k);
      return;
    }
    const kind = pick(['peony', 'peony', 'peony', 'willow', 'ring', 'palm', 'crossette', 'crackle', 'salute', 'heart', 'peony2', 'peony2']);
    this.launch(kind);
    // (rarely just the one: a second and a third close behind, matched pairs either side now and then)
    if (Math.random() < 0.6) this.later.push({ t: rand(0.15, 0.5), fn: () => this.launch(pick(['peony', 'ring', 'peony2', 'willow'])) });
    if (Math.random() < 0.3) { const kk = pick(['peony', 'palm', 'ring']); this.later.push({ t: 0.6, fn: () => { this.launch(kk, -28); this.launch(kk, 28); } }); }
    S.next = big ? rand(0.6, 1.0) : rand(0.8, 1.6);
  },
  // up from the barge: a thump, a climbing trail, and at the top the burst
  launch(kind, at) {
    const x = FWK.x + (at !== undefined ? at : rand(-40, 40)), z = FWK.z + rand(-2, 2), top = rand(115, 170) * (kind === 'salute' ? 0.85 : 1);
    const vy = Math.sqrt(2 * 9.8 * top) * 1.05, c = pick(FW_COLS);
    this.shells.push({ x, y: WATER_Y + 1.5, z, vx: rand(-2, 2), vy, vz: rand(-2, 1), kind, c, c2: pick(FW_COLS), tb: vy / 9.8 * rand(0.9, 0.97), t: 0, whistle: Math.random() < 0.3 });
    this.boom(x, z, 'thump');
  },
  tickShells(dt) {
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.t += dt; s.vy -= 9.8 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      // the trail: a few sparks dropping behind
      for (let k = 0; k < 3; k++) this.sys.emit(s.x + rand(-0.3, 0.3), s.y - k * s.vy * 0.005, s.z + rand(-0.3, 0.3), rand(-0.8, 0.8), rand(-3, 0), rand(-0.8, 0.8), rand(0.5, 0.9), 1.6, 0.3, 1, 0.75, 0.4, 0.9, 1, 4, 0.8, 0.3, 0.1);
      if (s.whistle && !s.wh) { s.wh = true; this.whistle(s); }
      if (s.t >= s.tb) { this.shells.splice(i, 1); this.burst(s); }
    }
  },
  // one star of a burst: a streak (a few particles at slightly less speed, so it draws a line out from the centre)
  star(x, y, z, vx, vy, vz, c, life, sz, drag, grav, c2, k = 3) {
    for (let j = 0; j < k; j++) {
      const f = (1 - j * 0.06) * FW_V, s = sz * FW_SZ;
      this.sys.emit(x, y, z, vx * f, vy * f, vz * f, life * (1 - j * 0.12), s * (1 - j * 0.2), s * 0.25, c[0], c[1], c[2], 1 - j * 0.25, drag, grav, c2[0], c2[1], c2[2]);
    }
  },
  burst(s) {
    const { x, y, z, c } = s, ember = [c[0] * 0.9, c[1] * 0.45, c[2] * 0.25], R = this.sys;
    let flash = 0.7;
    const sphere = (n, v0, v1, cc, life, sz, drag, grav, c2, k) => {
      for (let i = 0; i < n; i++) { const u = rand(-1, 1), t = rand(0, TAU), q = Math.sqrt(1 - u * u), v = rand(v0, v1); this.star(x, y, z, Math.cos(t) * q * v, u * v, Math.sin(t) * q * v, cc, life * rand(0.85, 1.1), sz, drag, grav, c2, k); }
    };
    switch (s.kind) {
      case 'peony': sphere(90, 24, 27, c, 2.1, 2.2, 1.3, 3.5, ember, 3); break;
      case 'peony2': sphere(60, 24, 27, c, 2.1, 2.2, 1.3, 3.5, ember, 3); sphere(40, 12, 14, s.c2, 1.8, 2.0, 1.3, 3.5, s.c2, 2); break;
      case 'willow': { const g = [1, 0.72, 0.32]; sphere(90, 17, 20, g, 4.2, 1.8, 1.5, 5, [0.6, 0.3, 0.08], 4); flash = 0.5; break; }
      case 'ring': {
        // a ring, tilted at random
        const a = rand(-0.9, 0.9), b = rand(0, TAU);
        for (let i = 0; i < 64; i++) { const t = i / 64 * TAU, v = 25; let vx = Math.cos(t) * v, vy = Math.sin(t) * v, vz = 0; const vy2 = vy * Math.cos(a), vz2 = vy * Math.sin(a); const vx3 = vx * Math.cos(b) - vz2 * Math.sin(b), vz3 = vx * Math.sin(b) + vz2 * Math.cos(b); this.star(x, y, z, vx3, vy2, vz3, c, 2.0, 2.2, 1.3, 3, ember, 3); }
        sphere(16, 4, 6, s.c2, 1.6, 2, 1.2, 3, s.c2, 1);
        break;
      }
      case 'palm': {
        const g = [1, 0.8, 0.4];
        for (let a = 0; a < 7; a++) { const t = a / 7 * TAU + rand(-0.2, 0.2), up = rand(0.1, 0.5); for (let j = 0; j < 14; j++) { const v = 10 + j * 1.3; this.star(x, y, z, Math.cos(t) * v, up * v + 4, Math.sin(t) * v, g, 3.2, 2.4, 1.2, 6, [0.7, 0.3, 0.05], 1); } }
        break;
      }
      case 'crossette': {
        // a dozen stars that fly out and each split into four
        for (let i = 0; i < 12; i++) {
          const u = rand(-0.6, 0.9), t = rand(0, TAU), q = Math.sqrt(1 - u * u), v = 20, vx = Math.cos(t) * q * v, vy = u * v, vz = Math.sin(t) * q * v;
          this.star(x, y, z, vx, vy, vz, c, 1.0, 2.4, 1.3, 3, c, 3);
          this.later.push({ t: 0.9, fn: () => { const px = x + vx * 0.53 * FW_V, py = y + vy * 0.53 * FW_V - 3, pz = z + vz * 0.53 * FW_V; for (let k = 0; k < 4; k++) { const tt = k / 4 * TAU + t; this.star(px, py, pz, Math.cos(tt) * 11, rand(-3, 6), Math.sin(tt) * 11, c, 1.4, 1.8, 1.4, 4, ember, 3); } } });
        }
        this.later.push({ t: 0.9 + 200 / 340, fn: () => this.boom(x, z, 'crackle', y) });
        break;
      }
      case 'crackle': {
        sphere(50, 20, 23, [1, 0.85, 0.6], 1.2, 1.6, 1.4, 3, [1, 0.6, 0.3], 2);
        // and then the glitter: little white pops all over where it was
        for (let w = 0; w < 6; w++) this.later.push({ t: 1.0 + w * 0.12, fn: () => { for (let i = 0; i < 30; i++) R.emit(x + rand(-28, 28), y + rand(-28, 20), z + rand(-28, 28), 0, -1, 0, rand(0.08, 0.2), 2.6, 0.6, 1, 1, 0.95, 1, 1, 2); } });
        this.later.push({ t: 1.0 + 200 / 340, fn: () => this.boom(x, z, 'crackle', y) });
        break;
      }
      case 'heart': {
        // a heart, drawn upright and facing the beach
        const pk = [1, 0.25, 0.45];
        for (let i = 0; i < 80; i++) { const t = i / 80 * TAU, hx = 16 * Math.pow(Math.sin(t), 3), hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); this.star(x, y, z, hx * 1.2, hy * 1.2 + 2, rand(-0.5, 0.5), pk, 2.0, 2.2, 1.4, 1.2, [0.7, 0.1, 0.3], 2); }
        break;
      }
      case 'salute': R.emit(x, y, z, 0, 0, 0, 0.12, 22, 34, 1, 1, 1, 1, 0, 0); for (let i = 0; i < 60; i++) { const u = rand(-1, 1), t = rand(0, TAU), q = Math.sqrt(1 - u * u), v = rand(60, 80); R.emit(x, y, z, Math.cos(t) * q * v, u * v, Math.sin(t) * q * v, rand(0.15, 0.3), 1.5, 0.5, 1, 1, 0.9, 1, 3, 0); } flash = 1.2; break;
    }
    // the glow in the sky, the light on everything, and the smoke left hanging
    R.emit(x, y, z, 0, 0, 0, 0.3, 50, 70, c[0], c[1], c[2], 0.13, 0, 0);
    this.flash = Math.min(1.6, this.flash + flash);
    // (the burst again, broken up in the water below it)
    if (!this.refl) { const rc = document.createElement('canvas'); rc.width = rc.height = 128; const g = rc.getContext('2d'), rg = g.createRadialGradient(64, 64, 2, 64, 64, 64); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
      this.refl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(rc), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffffff })); this.refl.position.y = WATER_Y + 0.05; scene.add(this.refl); }
    this.refl.material.color.setRGB(c[0], c[1], c[2]); this.refl.position.x = x; this.refl.position.z = z - 40; this.refl.scale.set(90, 1, 260); this.refl.material.opacity = Math.min(0.55, this.refl.material.opacity + 0.35 * flash);
    for (let i = 0; i < 4; i++) FX.smokeSys.emit(x + rand(-14, 14), y + rand(-10, 10), z + rand(-14, 14), rand(-0.5, 0.5), rand(-0.2, 0.3), rand(-0.5, 0.5), rand(6, 10), 14, 26, 0.3, 0.3, 0.32, 0.1, 0.3, 0);
    this.boom(x, z, s.kind === 'salute' ? 'salute' : 'burst', y);
    if (s.kind === 'heart' || s.kind === 'salute' || (Math.random() < 0.15)) this.later.push({ t: 1.2, fn: () => this.cheer(0.4) });
  },
  // ---------- the sound, arriving after the light ----------
  boom(x, z, kind, y = 0) {
    if (!Audio.ready || !Audio.ctx) return;
    const d = Math.hypot(x - camera.position.x, z - camera.position.z, y - camera.position.y);
    if (d > 2500) return;
    const t = Audio.ctx.currentTime + d / 340, v = clamp(1 - d / 2500, 0, 1) * (d < 600 ? 1 : 0.6);
    if (kind === 'thump') { Audio.noise(t, 0.35, 0.12 * v, 'lowpass', 220, 0.8, 50); return; }
    if (kind === 'crackle') { for (let i = 0; i < 26; i++) Audio.noise(t + rand(0, 0.8), 0.03, 0.05 * v, 'highpass', 2500, 0.8); return; }
    const s = kind === 'salute' ? 1.7 : 1;
    Audio.noise(t, 1.2 * s, 0.26 * v * s, 'lowpass', 700, 0.8, 60);
    Audio.noise(t, 0.25, 0.1 * v, 'bandpass', 1600, 0.7, 300);
  },
  whistle(s) {
    if (!Audio.ready || !Audio.ctx) return;
    const d = Math.hypot(s.x - camera.position.x, s.z - camera.position.z);
    if (d > 900) return;
    const v = clamp(1 - d / 900, 0, 1), t = Audio.ctx.currentTime + d / 340;
    Audio.tone(t, 2400, s.tb * 0.9, 0.035 * v, 'sine', null, 0.05, 900);
  },
  cheer(k) {
    if (!Audio.ready || !Audio.ctx || !this.built) return;
    const d = Math.hypot(Player.x - FWK.x, Player.z - (BEACH_Z0 + 8));
    if (d > 500) return;
    const v = clamp(1 - d / 500, 0, 1) * k, t = Audio.ctx.currentTime;
    Audio.noise(t, 2.5 + k * 2, 0.08 * v, 'bandpass', 1100, 0.5);
    for (let i = 0; i < 40 * k; i++) Audio.noise(t + rand(0, 3 * k), 0.04, 0.025 * v, 'bandpass', rand(1500, 2600), 1.2);
    this.clapT = 3 + k * 3;
  },
  // ---------- the people on the sand ----------
  spawnWatcher() {
    const x = rand(FWK.x0, FWK.x1), z = rand(BEACH_Z0 + 1.5, SHORE_Z - 2.5);
    if (Math.hypot(x - Player.x, z - Player.z) < 3) return;
    if (this.peds.some(p => Math.abs(p.x - x) < 1.3 && Math.abs(p.z - z) < 1.3)) return;
    const st = Vehicles._st; st.x = x; st.z = z;
    if (resolveCircle(st, 0.6, groundHeight(x, z), null)) return;
    const n = Math.random() < 0.55 ? 2 : Math.random() < 0.5 ? 1 : 3, sit = Math.random() < 0.65;
    for (let i = 0; i < n; i++) {
      const px = x + i * 0.75, pz = z + rand(-0.2, 0.2), hh = Math.atan2(FWK.x - px, FWK.z - pz);
      const p = Peds.spawnAt(px, pz, { state: 'sky', tag: 'fw', noMind: true, h: hh, look: fillLook({ jacket: Math.random() < 0.4, hat: false, carry: Math.random() < 0.1 ? 'cup' : null, phone: Math.random() < 0.3, backpack: false }) });
      if (!p) return;
      p.fixY = groundHeight(px, pz); p.wantH = hh; p.keepOver = true; p.curious = false;
      p.fw = { sit, k: rand(0, 6), pose: sit ? 'fwSit' : 'fwLook' };
      this.peds.push(p);
    }
  },
  crowdTick(dt) {
    this.clapT = Math.max(0, (this.clapT || 0) - dt);
    for (const p of this.peds) {
      if (p.removed) continue;
      const f = p.fw;
      if (!f) continue;
      f.k += dt;
      let pose = f.pose;
      if (!f.sit && this.clapT > 0 && Math.sin(f.k * 3) > -0.2) pose = 'fwClap';
      else if (!f.sit && this.show && Math.sin(f.k * 0.37) > 0.92) pose = 'fwPoint';
      p.anim.over = POSES[pose]; p.anim.overW = damp(p.anim.overW || 0, 1, 4, dt);
    }
  },
  // with a date beside you: the night's made
  dateWow() {
    if (typeof Dating === 'undefined' || !Dating.date) return;
    const D = Dating.date, q = D.p;
    if (!q || q.removed || Math.hypot(q.x - Player.x, q.z - Player.z) > 12 || D.fwWow) return;
    D.fwWow = true; D.mood = Math.min(100, D.mood + 18); D.fun = (D.fun || 0) + 12;
    Game.later(1.5, () => { if (Dating.date === D) Dating.herSay(pick(['That was amazing. I\'m so glad I saw that with you.', 'Wow. Just... wow. Thank you for this.', 'Best Saturday night in ages.']), 3.5); });
  },
  // ---------- you: sit and watch ----------
  onSand() { const P = Player; return P.x > FWK.x0 - 120 && P.x < FWK.x1 + 120 && P.z > BEACH_Z0 - 2 && P.z < SHORE_Z - 0.5; },
  canWatch() { const h = Time.hour; return this.built && !this.watch && !Player.vehicle && Player.state === 'foot' && this.onSand() && h >= FWK.gather && h < FWK.start + FWK.len; },
  prompt(key) {
    if (!this.canWatch()) return null;
    const h = Time.hour, m = Math.round((FWK.start - h) * 60);
    return h < FWK.start ? `${key('E')} Sit down on the sand for the fireworks (in ${m} min)` : `${key('E')} Sit down on the sand and watch the fireworks`;
  },
  interact() {
    if (!this.canWatch()) return false;
    const P = Player, hh = Math.atan2(FWK.x - P.x, FWK.z - P.z);
    this.watch = { t: 0 }; this.shot = 0; this.shotT = 0; this.camInit = false;
    Acts.start({ name: 'Fireworks', smooth: true, steps: [{
      label: 'The fireworks', dur: 1e9, x: P.x, z: P.z, h: hh,
      drive: (a, dt) => {
        this.watch.t += dt; a.over = POSES.fwSit; a.overW = 1;
        // (before the start: the wait goes by)
        if (Time.hour < FWK.start - 0.01) Time.addHours(Math.min(dt * 0.05, FWK.start - Time.hour));
        if (Time.hour >= FWK.start + FWK.len + 0.03 && this.watch.t > 3) Acts.cur.endAt = 0;
        return 0;
      },
      prompt: (key) => `${Time.hour < FWK.start ? 'Waiting for the fireworks' : 'Fireworks over the bay'} · ${key('E')} Get up`,
    }], done: () => this.stopWatch() });
    HUD.toast(Time.hour < FWK.start ? 'You find a spot on the sand. Not long now' : 'You sit down on the sand to watch');
    return true;
  },
  stopWatch() {
    this.watch = null;
    CameraRig.yaw = Math.atan2(FWK.x - Player.x, FWK.z - Player.z) - Math.PI; CameraRig.pitch = 0.2;
    const W = Save.d.fireworks = (Save.d.fireworks || 0) + 1; Save.write(); void W;
  },
  // the views while you watch: over your shoulder, low on the sand along the crowd, and from up the beach
  camera(dt) {
    if (!this.watch) return false;
    this.shotT -= Game.rawDt || dt;
    if (this.shotT <= 0) { this.shot = (this.shot + 1) % 3; this.shotT = rand(7, 10); this.camInit = false; }
    const P = Player, tx = FWK.x, ty = WATER_Y + 118, tz = FWK.z, c = camera.position;
    const dx = tx - P.x, dz = tz - P.z, dl = Math.hypot(dx, dz), fx = dx / dl, fz = dz / dl;
    let s;
    const yS = groundHeight(P.x, SHORE_Z - 1);
    // (just in front of you, low, looking up; along the water's edge with the people in profile; out over the water)
    if (this.shot === 0) s = [P.x + fx * 1.4 + fz * 0.5, P.y + 1.0, P.z + fz * 1.4 - fx * 0.5, tx, ty * 0.92, tz];
    else if (this.shot === 1) s = [P.x + 14, yS + 1.5, SHORE_Z - 1.5, tx - 40, ty * 0.6, tz];
    else s = [P.x - 60, WATER_Y + 7, SHORE_Z + 12, tx, ty * 0.8, tz];
    if (!this.camInit) { c.set(s[0], s[1], s[2]); this.camInit = true; }
    else { const k = 1 - Math.exp(-2 * dt); c.x += (s[0] - c.x) * k; c.y += (s[1] - c.y) * k; c.z += (s[2] - c.z) * k; }
    camera.lookAt(s[3], s[4], s[5]);
    CameraRig.tx = P.x; CameraRig.ty = P.y + 1.2; CameraRig.tz = P.z;
    const fov = this.shot === 2 ? 55 : 58;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    Input.mdx = 0; Input.mdy = 0;
    return true;
  },
};
