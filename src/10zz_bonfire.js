// ============================================================
// V93: bonfire nights on Sandline beach, Fridays from 8 till midnight. A big driftwood fire on the sand toward the
// east end, logs round it to sit on, people on them in the firelight (a dozen or so, coming and going), someone
// playing guitar and the others singing along now and then, sparks going up into the dark. E on a free log: sit
// down by the fire and the evening goes by (toasted marshmallows, the guitar, the sea in the dark beyond). With a
// date beside you, it's one of the good ones.
// ============================================================
const BONFIRE = { day: 4, open: [20, 24], x: 545, z: BEACH_Z0 + 8.5, r: 3.3 };
const Bonfire = {
  built: false, peds: [], logs: [], sit: null,
  isOn() { const d = ((Save.d.day || 0) % 7 + 7) % 7, h = Time.hour; return d === BONFIRE.day && h >= BONFIRE.open[0] && h < BONFIRE.open[1] && Weather.rain < 0.2; },
  init() {
    const x = BONFIRE.x, z = BONFIRE.z, y0 = this.y0 = groundHeight(x, z), B = new PBRBuilder(), wood = _c('#6a4a32'), ash = _c('#3a3634');
    // the fire pit: a ring of stones, the stacked driftwood
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; B.geo(new THREE.IcosahedronGeometry(0.22, 0), new THREE.Matrix4().makeTranslation(x + Math.cos(a) * 0.95, y0 + 0.08, z + Math.sin(a) * 0.95), _c('#7a7470'), RM.conc); }
    B.cyl(x, z, 0.85, 0.85, y0 + 0.005, y0 + 0.03, ash, RM.conc, 14);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; const m = new THREE.Matrix4().makeRotationZ(0.55).premultiply(new THREE.Matrix4().makeRotationY(a)); m.setPosition(x + Math.cos(a) * 0.35, y0 + 0.35, z + Math.sin(a) * 0.35); B.geo(new THREE.CylinderGeometry(0.06, 0.08, 1.0, 6), m, wood, RM.wood); }
    // the logs to sit on, in a ring
    this.logs = [];
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + 0.3, lx = x + Math.cos(a) * BONFIRE.r, lz = z + Math.sin(a) * BONFIRE.r, h = a + Math.PI / 2;
      const m = new THREE.Matrix4().makeRotationZ(Math.PI / 2).premultiply(new THREE.Matrix4().makeRotationY(-a)); m.setPosition(lx, y0 + 0.2, lz);
      B.geo(new THREE.CylinderGeometry(0.2, 0.22, 2.2, 8), m, wood, RM.wood);
      // (two seats on each, facing the fire)
      for (const s of [-0.55, 0.55]) this.logs.push({ x: lx + Math.cos(h) * s, z: lz + Math.sin(h) * s, h: Math.atan2(x - lx, z - lz), y: y0 + 0.38 - 0.5 });
    }
    this.mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'bonfire' })); this.mesh.castShadow = true; this.mesh.visible = false; scene.add(this.mesh);
    // the glow on the sand round the fire
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const g2 = gc.getContext('2d'), rg = g2.createRadialGradient(64, 64, 4, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = rg; g2.fillRect(0, 0, 128, 128);
    const gm = new THREE.Mesh(new THREE.CircleGeometry(7, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8a3a, map: new THREE.CanvasTexture(gc), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
    gm.position.set(x, y0 + 0.04, z); gm.visible = false; scene.add(gm); this.glow = gm;
  },
  update(dt) {
    this.washOn = false;
    if (!this.mesh) return;
    const near = Math.hypot(Player.x - BONFIRE.x, Player.z - BONFIRE.z) < 250, on = (near && this.isOn()) || !!this.sit;
    if (on !== this.built) { this.built = on; this.mesh.visible = this.glow.visible = on; if (on) this.spawn(); else this.clear(); }
    if (!this.built) return;
    // the flames, the sparks, the smoke
    // (flames licking up off the logs, not a ball of light: a few at a time, smaller near the edge)
    for (let i = 0; i < 2; i++) { const a = rand(0, TAU), r = rand(0, 0.35); FX.fire(BONFIRE.x + Math.cos(a) * r, this.y0 + 0.25 + rand(0, 0.25), BONFIRE.z + Math.sin(a) * r, 0.75 - r * 0.8); }
    // the firelight: the one shared spotlight, hung over the fire, flickering warm on the faces round it
    this.washOn = false;
    if (Math.hypot(Player.x - BONFIRE.x, Player.z - BONFIRE.z) < 60 && !Player.vehicle && (typeof Concert === 'undefined' || !Concert.washOn) && (typeof Karaoke === 'undefined' || !Karaoke.washOn)) {
      const sp = Vehicles.spot; sp.position.set(BONFIRE.x, this.y0 + 1.1, BONFIRE.z); sp.target.position.set(BONFIRE.x, this.y0 - 3, BONFIRE.z); sp.target.updateMatrixWorld();
      sp.angle = 1.45; sp.penumbra = 0.9; sp.distance = 14; sp.decay = 1.4; sp.color.setRGB(1, 0.55, 0.22);
      sp.intensity = 14 + Math.sin(Game.time * 11) * 2.5 + Math.sin(Game.time * 27) * 1.5 + rand(-1, 1); this.washOn = true;
    }
    if (Math.random() < dt * 6) FX.sparks(BONFIRE.x, this.y0 + 1.2, BONFIRE.z, 3);
    if (Math.random() < dt * 3) FX.smokeSys.emit(BONFIRE.x + rand(-0.3, 0.3), this.y0 + 1.6, BONFIRE.z + rand(-0.3, 0.3), rand(-0.2, 0.2), rand(0.8, 1.4), rand(-0.2, 0.2), rand(3, 5), 0.8, 3, 0.22, 0.2, 0.2, 0.3, 0.3, -0.1);
    this.glow.material.opacity = 0.18 + Math.sin(Game.time * 9) * 0.03 + Math.sin(Game.time * 23) * 0.02;
    // the guitar: a few chords now and then, the crackle of the fire
    if (Audio.ready && Audio.ctx) {
      const d = Math.hypot(Player.x - BONFIRE.x, Player.z - BONFIRE.z), v = clamp(1 - d / 40, 0, 1);
      if (v > 0 && (this.crackT = (this.crackT || 0) - dt) <= 0) { this.crackT = rand(0.08, 0.4); Audio.noise(Audio.ctx.currentTime, 0.03, 0.03 * v, 'highpass', 2500, 0.7); }
      if (v > 0 && (this.gtrT = (this.gtrT || 0) - dt) <= 0) {
        this.gtrT = 2.4;
        const prog = [[52, 59, 64, 67, 71], [48, 55, 60, 64, 67], [43, 50, 55, 59, 62], [50, 57, 62, 66, 69]], ch = prog[(this.chord = ((this.chord || 0) + 1) % 4)], t = Audio.ctx.currentTime;
        for (let s = 0; s < 2; s++) ch.forEach((m, i) => Audio.tone(t + s * 1.2 + i * 0.025, 440 * Math.pow(2, (m - 69) / 12), 1.1, 0.012 * v, 'triangle', null, 0.004));
      }
    }
    for (const p of this.peds) if (!p.removed && p.bfSeat) { p.anim.over = p.bfGtr ? POSES.gigGtr || POSES.dine : POSES.dine; p.anim.overW = 1; }
  },
  spawn() {
    this.peds = [];
    const mine = this.myLog();
    this.logs.forEach((L, i) => {
      if (L === mine || Math.random() < 0.2) return;
      const p = Peds.spawnAt(L.x, L.z, { state: 'sky', tag: 'bonfire', noMind: true, h: L.h, look: fillLook({ jacket: Math.random() < 0.5, hat: false, carry: Math.random() < 0.3 ? 'cup' : null, phone: false, backpack: false, shorts: Math.random() < 0.4 }) });
      if (p) { p.fixY = L.y; p.wantH = L.h; p.keepOver = true; p.curious = false; p.bfSeat = L; p.bfGtr = i === 3; this.peds.push(p); }
    });
  },
  clear() { for (const p of this.peds) if (!p.removed) p.remove(); this.peds = []; },
  // (the log nearest the sea on the west side is kept free for you)
  myLog() { return this.logs[1]; },
  atLog() { const L = this.myLog(); return this.built && !this.sit && L && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - L.x, Player.z - L.z) < 1.6; },
  prompt(key) { return this.atLog() ? `${key('E')} Sit down by the fire` : null; },
  interact() {
    if (!this.atLog()) return false;
    const L = this.myLog();
    this.sit = { t: 0 };
    Acts.start({ name: 'By the fire', smooth: true, steps: [{ label: 'By the fire', dur: 1e9, x: L.x, z: L.z, h: L.h, y: L.y, cam: L.h + Math.PI * 0.85, pitch: 0.16, view: { dist: 3.6, ty: 1.0 },
      drive: (a, dt) => { a.over = POSES.dine; a.overW = 1; this.sit.t += dt; Time.addHours(dt / 60 * 3); Player.health = Math.min(Player.maxHealth || 100, Player.health + dt * 0.5); if (!this.isOn() && this.sit.t > 3) Acts.cur.endAt = 0; return 0; },
      prompt: (key) => `By the fire · marshmallows, the guitar, the sea in the dark · ${key('E')} Get up`,
    }], done: () => this.up() });
    HUD.toast(pick(['Someone passes you a stick with a marshmallow on it', 'They budge up to make room for you', 'The guitar starts up again']));
    // (with a date beside you)
    if (typeof Dating !== 'undefined' && Dating.date && Dating.date.p && !Dating.date.p.removed && Math.hypot(Dating.date.p.x - L.x, Dating.date.p.z - L.z) < 12 && !Dating.date.bfWow) { const D = Dating.date; D.bfWow = true; D.mood = Math.min(100, (D.mood || 50) + 14); D.fun = (D.fun || 0) + 10; Game.later(3, () => { if (Dating.date === D) Dating.herSay(pick(['I love this. Just this, with you.', 'This is perfect. Don\'t move.', 'Can we come every Friday?']), 3.5); }); }
    return true;
  },
  up() {
    const m = Math.round((this.sit ? this.sit.t : 0) * 3);
    this.sit = null;
    const S = Save.d.bonfire = (Save.d.bonfire || 0) + 1; Save.write(); void S;
    HUD.toast(m > 10 ? `${m} minutes by the fire. You smell of woodsmoke and you don't mind` : 'You get up from the fire');
  },
};
