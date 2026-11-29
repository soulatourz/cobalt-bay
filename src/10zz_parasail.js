// ============================================================
// V90: parasailing off Sandline beach. A striped flag and a little booth on the sand between the jet ski hut and
// the driving range (Sandline Parasail, 10 till 6, dry days), a speedboat with a winch on its stern deck moored
// in the shallows. E at the booth ($90) and you're out on the boat: strapped into the harness on the flight deck,
// the canopy (a big round one in rainbow stripes) filling behind you; the boat opens up, the winch pays out the
// line and you lift off the deck and up, up to fifty-odd metres behind and over the boat as it runs along the coast:
// the beach and the whole city on one side, nothing but sea on the other. Look about with the mouse. After a
// couple of long runs the winch brings you back down onto the deck, feet first. About ten minutes on the clock.
// ============================================================
const PARASAIL = { price: 90, open: [10, 18], x: 680, z: BEACH_Z0 + 4, line: 120, ang: 0.46, dur: 85 };
const Parasail = {
  ride: null,
  init() {
    const y0 = groundHeight(PARASAIL.x, PARASAIL.z), B = new PBRBuilder();
    // the booth: a counter under an awning, a flagpole with its striped flag
    const x = PARASAIL.x, z = PARASAIL.z;
    B.box(x - 1.2, x + 1.2, y0, y0 + 1.05, z - 0.5, z + 0.5, _c('#f2efe6'), RM.wood);
    for (const sx of [-1.1, 1.1]) B.cyl(x + sx, z - 0.4, 0.04, 0.04, y0, y0 + 2.4, _c('#8a8e92'), RM.metal, 5);
    const cols = ['#e8323a', '#f29a1a', '#f2d21a', '#2a9a4a', '#1f5fb8', '#8a3ab8'];
    for (let i = 0; i < 6; i++) B.box(x - 1.3 + i * 0.433, x - 1.3 + (i + 1) * 0.433, y0 + 2.4, y0 + 2.5, z - 0.9, z + 0.6, _c(cols[i]), RM.fabric);
    B.cyl(x + 2.2, z, 0.05, 0.04, y0, y0 + 5, _c('#f2efe6'), RM.metal, 6);
    for (let i = 0; i < 6; i++) B.box(x + 2.25, x + 2.27, y0 + 4.9 - i * 0.18, y0 + 5.08 - i * 0.18, z, z + 1.4, _c(cols[i]), RM.fabric);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'parasail' })); m.castShadow = true; scene.add(m);
    const o = { x0: x - 1.2, x1: x + 1.2, z0: z - 0.5, z1: z + 0.5, h: y0 + 1.05, kind: 'solid', isBox: true }; City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1);
    this.askAt = { x, z: z + 1.4 };
    // the boat, moored off the beach; the canopy, the harness lines and the tow line (only while flying)
    this.boat = this.makeBoat(); this.boat.position.set(x, WATER_Y, SHORE_Z + 22); this.boat.rotation.y = Math.PI / 2; scene.add(this.boat);
    this.canopy = this.makeCanopy(); this.canopy.visible = false; scene.add(this.canopy);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 24), 3));
    this.tow = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xe8e2d2 })); this.tow.frustumCulled = false; this.tow.visible = false; scene.add(this.tow);
  },
  makeBoat() {
    const B = new PBRBuilder(), wh = _c('#f2efe6'), bl = _c('#1f5fb8'), dk = _c('#2a2c30'), gr = _c('#9a9ea4');
    // (bow to +z): the hull in steps, the console, the stern flight deck, the winch
    const seg = [[-3.4, 1.15], [-1, 1.2], [1.4, 1.1], [2.6, 0.75], [3.4, 0.2]];
    for (let i = 0; i < seg.length - 1; i++) { const [z0, w0] = seg[i], [z1, w1] = seg[i + 1], w = (w0 + w1) / 2; B.box(-w, w, -0.2, 0.75, z0, z1, wh, RM.paint); B.box(-w - 0.01, w + 0.01, 0.3, 0.42, z0, z1, bl, RM.paint); }
    B.box(-1.05, 1.05, 0.75, 0.8, -3.3, 2.4, _c('#c8c2b4'), RM.wood);
    B.box(-0.6, 0.6, 0.8, 1.7, 0.4, 1.3, wh, RM.paint); B.box(-0.62, 0.62, 1.4, 1.9, 1.15, 1.35, _c('#3a5a6a'), RM.glass);
    B.box(-1.1, 1.1, 0.8, 0.95, -3.4, -2.0, gr, RM.metal);
    B.cyl(0, -2.6, 0.3, 0.3, 0.95, 1.4, dk, RM.metal, 10);
    B.box(-0.9, 0.9, 0.8, 1.1, -1.4, -0.9, _c('#c8c2b4'), RM.wood);
    const g = new THREE.Group(); const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'paraboat' })); m.castShadow = true; g.add(m);
    return g;
  },
  // a round parasail: a dome of rainbow gores, its rim lines gathered to the harness 7 m below
  makeCanopy() {
    const g = new THREE.Group(), R = 4.6, segs = 18;
    const geo = new THREE.SphereGeometry(R, segs, 8, 0, TAU, 0, Math.PI * 0.42);
    const cols = ['#e8323a', '#f29a1a', '#f2d21a', '#2a9a4a', '#1f5fb8', '#8a3ab8'].map(c => new THREE.Color(c)), cc = [];
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)), k = Math.floor((a + Math.PI) / TAU * segs) % cols.length; const c = cols[k]; cc.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    const dome = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
    dome.position.y = 7 - R * Math.cos(Math.PI * 0.42) + 0.0; dome.castShadow = true; g.add(dome);
    const rimY = dome.position.y + R * Math.cos(Math.PI * 0.42), rimR = R * Math.sin(Math.PI * 0.42), lp = [];
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; lp.push(Math.cos(a) * rimR, rimY, Math.sin(a) * rimR, 0, 0.3, 0); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0.7 })));
    // the harness: a spreader bar over your head where the lines meet, the risers down to the seat strap you sit in
    const web = new THREE.MeshStandardMaterial({ color: 0x1a2a4a, roughness: 0.8 }), steel = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.8, roughness: 0.3 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8), steel); bar.rotation.z = Math.PI / 2; bar.position.y = 2.1; g.add(bar);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.2, 0.02), web); st.position.set(s * 0.42, 1.5, 0); g.add(st); const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, rimY - 2.1, 4), new THREE.MeshBasicMaterial({ color: 0x3a3a3a })); ln.position.set(s * 0.42 * 0.5, (rimY + 2.1) / 2, 0); g.add(ln); }
    const seatS = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.3), web); seatS.position.y = 0.92; g.add(seatS);
    // (the canopy's lines run down to the bar's ends, not through you)
    { const A = lg.attributes.position.array; for (let i = 0; i < A.length; i += 6) { A[i + 3] = Math.cos(i / 6 / 12 * TAU) > 0 ? 0.45 : -0.45; A[i + 4] = 2.1; A[i + 5] = 0; } }
    lg.attributes.position.needsUpdate = true;
    return g;
  },
  isOpen() { const h = Time.hour; return h >= PARASAIL.open[0] && h < PARASAIL.open[1] && Weather.rain < 0.2; },
  atBooth() { return this.askAt && !this.ride && !(typeof WaterSki !== 'undefined' && WaterSki.ride) && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - this.askAt.x, Player.z - this.askAt.z) < 1.8; },
  prompt(key) {
    if (!this.atBooth()) return null;
    if (!this.isOpen()) return 'Sandline Parasail: 10 till 6, when it\'s dry';
    return `${key('E')} Parasailing: fifty metres up over the bay behind the boat ($${PARASAIL.price})${typeof WaterSki !== 'undefined' ? WaterSki.promptPart(key) : ''}`;
  },
  interact() {
    if (!this.atBooth() || !this.isOpen()) return false;
    if (!Money.pay(PARASAIL.price)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    this.fly();
    return true;
  },
  update(dt) {
    if (!this.boat) return;
    if (!this.ride && !(typeof WaterSki !== 'undefined' && WaterSki.ride)) { this.boat.position.y = WATER_Y + Math.sin(Game.time * 1.2) * 0.05; this.boat.rotation.z = Math.sin(Game.time * 0.9) * 0.02; }
    void dt;
  },
  fly() {
    const b = this.boat, R = this.ride = { t: 0, ph: 'deck', L: 0, x: b.position.x, z: b.position.z, h: Math.PI / 2, v: 0, yaw: 0, pitch: 0.15, h0: Time.hour };
    // (the driver at the console)
    const d = Peds.spawnAt(R.x, R.z, { state: 'sky', tag: 'parasail', noMind: true, h: R.h, look: fillLook({ shirt: '#f2efe6', pants: '#2a2c30', hat: 'cap', jacket: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
    if (d) { d.keepOver = true; R.driver = d; }
    this.canopy.visible = true; this.tow.visible = true;
    Acts.start({ name: 'Parasailing', smooth: true, cutIn: true, end: { x: this.askAt.x, z: this.askAt.z + 0.8, h: Math.PI }, steps: [{
      label: 'Parasailing', dur: 1e9, x: R.x, z: R.z, h: R.h, y: WATER_Y + 0.9,
      enter: () => HUD.say('Crew', 'Harness on, lean back, let it lift you. Enjoy the view up there.', 4),
      drive: (a, dt) => this.drive(a, dt),
      prompt: (key) => `Parasailing · ${Math.round(Math.max(0, this.seat().y - WATER_Y))} m up · look about with the mouse · ${key('E')} Skip to the end`,
    }], done: (skipped) => this.done(skipped) });
  },
  // the run: out from the moorings, a long run west along the coast, a wide turn, back east, and in
  drive(a, dt) {
    const R = this.ride, T = PARASAIL.dur;
    R.t += dt;
    const u = R.t / T;
    // the boat's course: a long oval out past the surf line
    const cx = PARASAIL.x - 260, cz = SHORE_Z + 150, rx = 300, rz = 75;
    const ang = -Math.PI / 2 + Math.min(1, u) * TAU * 1.0;
    const tx = cx + Math.sin(ang) * rx, tz = cz - Math.cos(ang) * rz;
    if (R.t < 4) { R.v = damp(R.v, 2, 1, dt); }
    else R.v = damp(R.v, 11, 0.4, dt);
    const dh = Math.atan2(tx - R.x, tz - R.z);
    R.h = dampAngle(R.h, dh, 0.6, dt);
    R.x += Math.sin(R.h) * R.v * dt; R.z += Math.cos(R.h) * R.v * dt;
    // the line: paid out after the start, in again for the last part
    const want = R.t < 5 ? 0 : u < 0.85 ? PARASAIL.line : PARASAIL.line * clamp((1 - u) / 0.15, 0, 1);
    R.L = damp(R.L, want, R.L < want ? 0.12 : 0.35, dt);
    const b = this.boat;
    b.position.set(R.x, WATER_Y + Math.sin(R.t * 2) * 0.06, R.z); b.rotation.set(0, R.h, Math.sin(R.t * 1.5) * 0.03);
    if (R.driver && !R.driver.removed) { R.driver.x = R.x + Math.sin(R.h) * 0.3; R.driver.z = R.z + Math.cos(R.h) * 0.3; R.driver.fixY = R.driver.y = WATER_Y + 0.8; R.driver.h = R.driver.wantH = R.h; }
    if (R.v > 6 && Math.random() < dt * 8) FX.splash(R.x - Math.sin(R.h) * 3.5 + rand(-1, 1), WATER_Y, R.z - Math.cos(R.h) * 3.5 + rand(-1, 1), 1.0);
    // you: on the deck, then up behind and over it on the line, swinging a little
    const S = this.seat();
    Player.x = S.x; Player.z = S.z; Player.y = S.y - 1.25; Player.h = R.h;
    a.over = R.L > 3 ? POSES.skyHang : POSES.stool; a.overW = 1;
    this.canopy.position.set(S.x, S.y - 1.2, S.z); this.canopy.rotation.set(-0.35 * clamp(R.L / 20, 0, 1), R.h, Math.sin(R.t * 0.7) * 0.06, 'YXZ');
    // the tow line, sagging a little, from the winch to your harness
    const p = this.tow.geometry.attributes.position, wx = R.x - Math.sin(R.h) * 2.6, wz = R.z - Math.cos(R.h) * 2.6, wy = WATER_Y + 1.4;
    for (let i = 0; i < 24; i++) { const k = i / 23, sag = Math.sin(k * Math.PI) * R.L * 0.04; p.setXYZ(i, wx + (S.x - wx) * k, wy + (S.y - 0.3 - wy) * k - sag, wz + (S.z - wz) * k); }
    p.needsUpdate = true;
    Time.addHours(dt * (10 / 60) / T);
    if (R.t > T + 2) Acts.cur.endAt = 0;
    // the wind up there
    if (Audio.ready && Audio.ctx && (R.windT = (R.windT || 0) - dt) <= 0) { R.windT = 1.2; const k = clamp(R.L / PARASAIL.line, 0, 1); Audio.noise(Audio.ctx.currentTime, 1.4, 0.03 * k + 0.01, 'bandpass', 500 + 400 * k, 0.6); }
    return 0;
  },
  // where your harness is: on the line, at its angle up behind the boat
  seat() {
    const R = this.ride, ang = PARASAIL.ang + 0.08 * Math.sin(R.t * 0.5);
    const back = Math.cos(ang) * R.L, up = Math.sin(ang) * R.L;
    return { x: R.x - Math.sin(R.h) * (2.6 + back), y: WATER_Y + 1.6 + up + Math.sin(R.t * 0.9) * 0.3 * clamp(R.L / 30, 0, 1), z: R.z - Math.cos(R.h) * (2.6 + back) };
  },
  camera(dt) {
    const R = this.ride;
    if (!R) return false;
    R.yaw = (R.yaw || 0) - Input.mdx * 0.0026 * Save.d.settings.sens;
    R.pitch = clamp(R.pitch - Input.mdy * 0.0022 * Save.d.settings.sens, -0.6, 1.0);
    Input.mdx = 0; Input.mdy = 0;
    const S = this.seat(), c = camera.position, a = R.h + Math.PI + 0.5 + R.yaw, d = 9;
    const tx = S.x + Math.sin(a) * Math.cos(R.pitch) * d, ty = S.y + 1 + Math.sin(R.pitch) * d, tz = S.z + Math.cos(a) * Math.cos(R.pitch) * d;
    if (!R.camInit) { c.set(tx, ty, tz); R.camInit = true; }
    const k = 1 - Math.exp(-4 * dt); c.x += (tx - c.x) * k; c.y += (Math.max(ty, WATER_Y + 0.8) - c.y) * k; c.z += (tz - c.z) * k;
    camera.lookAt(S.x, S.y - 0.5, S.z);
    CameraRig.tx = Player.x; CameraRig.ty = Player.y + 1; CameraRig.tz = Player.z;
    if (Math.abs(camera.fov - 62) > 0.05) { camera.fov = 62; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    return true;
  },
  done(skipped) {
    const R = this.ride;
    this.ride = null;
    if (!R) return;
    if (skipped) Time.addHours(Math.max(0, (10 / 60) * (1 - R.t / PARASAIL.dur)));
    if (R.driver && !R.driver.removed) R.driver.remove();
    this.canopy.visible = false; this.tow.visible = false;
    this.boat.position.set(PARASAIL.x, WATER_Y, SHORE_Z + 22); this.boat.rotation.set(0, Math.PI / 2, 0);
    const S = Save.d.parasail = (Save.d.parasail || 0) + 1; Save.write(); void S;
    HUD.toast('Back down on the deck, and back to the beach. Your face hurts from smiling');
  },
};
