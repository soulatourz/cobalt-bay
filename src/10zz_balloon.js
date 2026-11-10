// ============================================================
// V79: a hot-air balloon flight from Mirador Park, at sunrise (6 till 8) and before sunset (5 till 7) when the
// air's calm and dry. The balloon stands inflated on the plaza by the fountain, tethered, its burner roaring now
// and then. E at the basket ($150): you climb in with the pilot, the ropes come off, and up you go, the burner
// firing; out over the city at three hundred metres, drifting with the wind on a long slow loop (the camera's
// yours: look about), and down again onto the plaza. About three minutes, half an hour on the clock.
// ============================================================
const BALLOON = { tz: 1, hours: [[6, 8], [17, 19]], price: 150, top: 300, dur: 190 };
const Balloon = {
  built: false, ride: null,
  site() { const M = SUPERS.find(s => s.id === 'mirador'); return M ? { x: M.cx + 14, z: M.cz, M } : null; },
  isOpen() { const h = Time.hour; return Weather.rain < 0.2 && BALLOON.hours.some(([a, b]) => h >= a && h < b); },
  init() {
    const S = this.site();
    if (!S) return;
    this.S = S; this.y0 = groundHeight(S.x, S.z);
    const g = this.g = new THREE.Group();
    // the envelope: a teardrop of coloured gores, the mouth at the bottom
    const pts = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * Math.PI; const r = Math.sin(a) * (t < 0.55 ? 1 : 1 - (t - 0.55) * 0.9) * 8.5 + (t > 0.9 ? 1.2 : 0); pts.push(new THREE.Vector2(Math.max(1.4, r), 26 - t * 22)); }
    const env = new THREE.LatheGeometry(pts, 24);
    const cols = [], pos = env.attributes.position, gc = [new THREE.Color('#d8323a'), new THREE.Color('#f2c12e'), new THREE.Color('#1f5fb8'), new THREE.Color('#f2efe6')];
    for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)), k = Math.floor((a + Math.PI) / (2 * Math.PI) * 12) % 4; const c = gc[k]; cols.push(c.r, c.g, c.b); }
    env.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const em = new THREE.Mesh(env, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }));
    em.castShadow = true; g.add(em);
    // the basket, the frame, the burner, the ropes
    const wicker = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.9 });
    const basket = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.6), wicker); basket.position.y = 0.55; basket.castShadow = true; g.add(basket);
    const steel = new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.7, roughness: 0.3 });
    for (const sx of [-0.75, 0.75]) for (const sz of [-0.75, 0.75]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.6, 4), steel); r.position.set(sx, 2.4, sz); g.add(r); }
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.35, 10), steel); burner.position.y = 3.6; g.add(burner);
    const flame = this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 10), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85 }));
    flame.position.y = 4.6; flame.visible = false; g.add(flame);
    const lp = [];
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; lp.push(Math.cos(a) * 0.8, 3.7, Math.sin(a) * 0.8, Math.cos(a) * 1.8, 4.6, Math.sin(a) * 1.8); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3a3a3a })));
    g.position.set(S.x, this.y0, S.z); g.visible = false; scene.add(g);
    // (tethered: a rope to a stake each side)
    const tp = [S.x - 4, this.y0 + 0.05, S.z, S.x, this.y0 + 1.0, S.z, S.x + 4, this.y0 + 0.05, S.z, S.x, this.y0 + 1.0, S.z];
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
    this.tether = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: 0x3a3a3a })); this.tether.visible = false; scene.add(this.tether);
    this.askAt = { x: S.x - 1.6, z: S.z + 1.8 };
    this.box = { x0: S.x - 0.8, x1: S.x + 0.8, z0: S.z - 0.8, z1: S.z + 0.8, h: -50, kind: 'solid', isBox: true };
    City.boxes.push(this.box); Grid.add(this.box, this.box.x0, this.box.z0, this.box.x1, this.box.z1);
  },
  update(dt) {
    if (!this.g) return;
    const S = this.S, near = Math.hypot(Player.x - S.x, Player.z - S.z) < 600;
    const show = (near && this.isOpen()) || !!this.ride;
    if (show !== this.built) {
      this.built = show; this.g.visible = show; this.tether.visible = show && !this.ride; this.box.h = show && !this.ride ? this.y0 + 1.1 : -50;
      if (show && !this.pilot) { const p = Peds.spawnAt(S.x + 1.4, S.z - 1.4, { state: 'sky', tag: 'balloon', noMind: true, h: -Math.PI / 2, look: fillLook({ shirt: '#f2efe6', jacket: true, jacketCol: '#2a3a6a', carry: null, phone: false, backpack: false, wealth: 1 }) }); if (p) { p.fixY = p.y = this.y0; p.wantH = Math.PI; this.pilot = p; } }
      if (!show && this.pilot) { if (!this.pilot.removed) this.pilot.remove(); this.pilot = null; }
    }
    if (!this.built) return;
    // the burner: a roar now and then on the ground, often in the air going up
    this.burnT = (this.burnT || 0) - dt;
    const R = this.ride;
    if (this.burnT <= 0) { this.burnT = R ? (R.climb ? rand(1.2, 2.5) : rand(4, 8)) : rand(6, 14); this.fireT = R && R.climb ? 1.4 : 0.9; this.roar(); }
    this.fireT = Math.max(0, (this.fireT || 0) - dt);
    this.flame.visible = this.fireT > 0; this.flame.scale.set(1, 0.8 + Math.random() * 0.4, 1);
    // the envelope sways a little
    this.g.rotation.z = Math.sin(Game.time * 0.4) * 0.02; this.g.rotation.x = Math.sin(Game.time * 0.33) * 0.02;
  },
  roar() {
    if (!Audio.ready || !Audio.ctx) return;
    const t = Audio.ctx.currentTime, v = Audio.att ? Audio.att(this.g.position.x, this.g.position.z) : 0.5;
    Audio.noise(t, 1.3, 0.22 * v, 'lowpass', 900, 0.7, 500);
    Audio.noise(t, 1.3, 0.08 * v, 'bandpass', 2400, 0.8);
  },
  atBasket() { return this.built && !this.ride && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - this.askAt.x, Player.z - this.askAt.z) < 2.2; },
  prompt(key) {
    if (!this.atBasket()) return null;
    return `${key('E')} A balloon flight over the city, about half an hour ($${BALLOON.price})`;
  },
  interact() {
    if (!this.atBasket()) return false;
    if (!Money.pay(BALLOON.price)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    this.fly();
    return true;
  },
  // the flight: up, a long loop downwind and back, down
  fly() {
    const S = this.S, R = this.ride = { t: 0, climb: true, x: S.x, z: S.z, y: this.y0, h0: Time.hour };
    this.tether.visible = false; this.box.h = -50;
    const P = this.pilot;
    Acts.start({ name: 'Balloon', smooth: true, cutIn: true, end: { x: S.x - 2.5, z: S.z + 2.5, h: 0 }, steps: [{
      label: 'Flying', dur: BALLOON.dur, x: S.x - 0.4, z: S.z + 0.3, h: Math.PI / 2, y: this.y0 + 0.25, cam: Math.PI * 0.75, pitch: 0.2,
      enter: () => { HUD.toast('Into the basket. The ropes come off, a long roar from the burner, and the ground falls away'); HUD.say('Pilot', 'Hold on to the edge, and enjoy it. Nothing to do but look.', 4); },
      drive: (a, dt) => this.drift(a, dt),
      prompt: (key) => `Ballooning · ${Math.round(R.y - this.y0)} m up · ${key('E')} Skip to the landing`,
    }], done: (skipped) => this.landed(skipped) });
  },
  drift(a, dt) {
    const R = this.ride, S = this.S, T = BALLOON.dur;
    R.t += dt;
    const u = clamp(R.t / T, 0, 1);
    // height: up over the first fifth, hold, down over the last fifth
    const hgt = u < 0.2 ? smooth01(u / 0.2) : u > 0.8 ? 1 - smooth01((u - 0.8) / 0.2) : 1;
    R.climb = u < 0.2;
    // a long loop out over the city and back
    const ang = u * Math.PI * 2, rx = 520, rz = 380;
    const ox = Math.sin(ang) * rx * (u < 0.5 ? 1 : 1), oz = (1 - Math.cos(ang)) * rz * 0.5;
    R.x = S.x - ox; R.z = S.z - oz; R.y = this.y0 + hgt * BALLOON.top;
    this.g.position.set(R.x, R.y, R.z);
    Player.x = R.x - 0.4; Player.z = R.z + 0.3; Player.y = R.y + 0.25;
    if (this.pilot && !this.pilot.removed) { this.pilot.x = R.x + 0.45; this.pilot.z = R.z - 0.35; this.pilot.fixY = this.pilot.y = R.y + 0.25; }
    // the clock: about half an hour over the flight
    Time.addHours(dt * 0.5 / T);
    a.over = null; a.overW = 0;
    return 0;
  },
  landed(skipped) {
    const S = this.S, R = this.ride;
    // (skipped: the rest of the flight's time goes by too)
    if (R) Time.addHours(Math.max(0, 0.5 * (1 - R.t / BALLOON.dur)));
    this.ride = null;
    this.g.position.set(S.x, this.y0, S.z);
    if (this.pilot && !this.pilot.removed) { this.pilot.x = S.x + 1.4; this.pilot.z = S.z - 1.4; this.pilot.fixY = this.pilot.y = this.y0; }
    this.tether.visible = true; this.box.h = this.y0 + 1.1;
    const B = Save.d.balloon = (Save.d.balloon || 0) + 1; Save.write();
    HUD.toast(skipped ? 'The rest of the flight, and a gentle landing back on the plaza' : 'A gentle bump, and you\'re down on the plaza');
    HUD.say('Pilot', pick(['Welcome back to earth!', 'Best view in Cobalt Bay, right?', 'Not a bad way to start a day.']), 3.5);
    void B;
  },
};
