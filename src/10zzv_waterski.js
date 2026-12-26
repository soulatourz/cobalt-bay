// ============================================================
// V188: water skiing off Sandline beach. The parasail booth does it too: T and $60, and you're on a pair of skis on
// an 18 m line behind the same speedboat as it runs its oval out past the surf line. A and D cut you out across the
// wake and back; hit the wake hard and it throws you up off the water, the faster the higher. In the air, Space and
// you spin a full turn (land it and it counts; still turning when you come down and you're in). Every jump scores
// by its air time, a spin's worth more, and jumps one after another build a combo. Lean too hard and you catch an
// edge: a wipeout ends the run. Your best run is kept. E lets go of the rope.
// ============================================================
const WSKI = { price: 60, dur: 75, L: 18, v: 14, maxS: 12.5, spin: 9.5 };
POSES.skiRide = mkPose({ hipY: -0.2, bodyPitch: -0.14, kFl0: 0.75, kFl1: 0.75, lFl0: -0.6, lFl1: -0.6, aFl0: -1.3, aFl1: -1.3, eFl0: -0.12, eFl1: -0.12, aAb0: -0.12, aAb1: -0.12, nX: 0.1 });
POSES.skiAir = mkPose({ hipY: -0.28, bodyPitch: 0.06, kFl0: 1.15, kFl1: 1.15, lFl0: -0.95, lFl1: -0.95, aFl0: -1.35, aFl1: -1.35, eFl0: -0.35, eFl1: -0.35 });
const WaterSki = {
  ride: null,
  S() { return Save.d.waterski || (Save.d.waterski = { runs: 0, best: 0, jumps: 0, spins: 0 }); },
  ok() { return typeof Parasail !== 'undefined' && Parasail.boat && Parasail.askAt && Parasail.isOpen() && !Parasail.ride && !this.ride && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - Parasail.askAt.x, Player.z - Parasail.askAt.z) < 1.8; },
  // (offered at the parasail booth: 10zz_parasail.js adds the line)
  promptPart(key) { return this.ok() ? ` · ${key('T')} Water-ski behind the boat ($${WSKI.price})` : ''; },
  tryT() {
    if (!this.ok()) return false;
    if (!Money.pay(WSKI.price)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    this.start();
    return true;
  },
  init() {
    // the skis (a pair, side by side), drawn under your feet while you ride
    const g = this.skis = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xe23a2a, roughness: 0.35, metalness: 0.1 });
    for (const sx of [-0.13, 0.13]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 1.65).translate(sx, 0.015, 0.12), m); s.castShadow = true; g.add(s); const tip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.22).translate(0, 0.06, 0.06).rotateX(-0.5).translate(sx, 0, 0.92), m); g.add(tip); }
    g.visible = false; scene.add(g);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 16), 3));
    this.rope = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xf2d21a })); this.rope.frustumCulled = false; this.rope.visible = false; scene.add(this.rope);
  },
  start() {
    const b = Parasail.boat, R = this.ride = { t: 0, x: b.position.x, z: b.position.z, h: Math.PI / 2, v: 0, s: 0, vs: 0, ya: 0, vy: 0, air: false, spin: null, score: 0, jumps: 0, spins: 0, combo: 0, lastLand: -9, fall: 0, sp: false, side: 0, camInit: false, wakeSide: 0 };
    const d = Peds.spawnAt(R.x, R.z, { state: 'sky', tag: 'waterski', noMind: true, h: R.h, look: fillLook({ shirt: '#f2efe6', pants: '#2a2c30', hat: 'cap', jacket: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
    if (d) { d.keepOver = true; R.driver = d; }
    this.skis.visible = true; this.rope.visible = true;
    const S0 = this.skier();
    Acts.start({ name: 'Water skiing', smooth: true, cutIn: true, end: { x: Parasail.askAt.x, z: Parasail.askAt.z + 0.8, h: Math.PI }, steps: [{
      label: 'Water skiing', dur: 1e9, x: S0.x, z: S0.z, h: R.h, y: WATER_Y,
      enter: () => HUD.say('Crew', 'Knees bent, arms straight, let the boat pull you up. Cut across the wake and it\'ll throw you.', 4),
      drive: (a, dt) => this.drive(a, dt),
      prompt: (key) => R.fall ? 'Wipeout' : `Water skiing · ${R.score} points${R.combo > 1 ? ` · combo ×${R.combo}` : ''} · ${key('A')}/${key('D')} cut across the wake · ${key('Space')} in the air: spin · ${key('E')} Let go`,
    }], done: (skipped) => this.done(skipped) });
    this.S().runs++;
  },
  // the boat's run: the parasail's oval out past the surf line, a bit quicker
  boatDrive(R, dt) {
    const u = R.t / WSKI.dur, cx = PARASAIL.x - 260, cz = SHORE_Z + 150, rx = 300, rz = 75;
    const ang = -Math.PI / 2 + Math.min(1, u) * TAU;
    const tx = cx + Math.sin(ang) * rx, tz = cz - Math.cos(ang) * rz;
    R.v = damp(R.v, R.t < 3 ? 4 : R.t > WSKI.dur ? 3 : WSKI.v, R.t < 3 ? 1 : 0.5, dt);
    R.h = dampAngle(R.h, Math.atan2(tx - R.x, tz - R.z), 0.6, dt);
    R.x += Math.sin(R.h) * R.v * dt; R.z += Math.cos(R.h) * R.v * dt;
    const b = Parasail.boat;
    b.position.set(R.x, WATER_Y + Math.sin(R.t * 2) * 0.06, R.z); b.rotation.set(-0.05 * clamp(R.v / 10, 0, 1), R.h, Math.sin(R.t * 1.5) * 0.03);
    if (R.driver && !R.driver.removed) { R.driver.x = R.x + Math.sin(R.h) * 0.3; R.driver.z = R.z + Math.cos(R.h) * 0.3; R.driver.fixY = R.driver.y = WATER_Y + 0.8; R.driver.h = R.driver.wantH = R.h; }
    if (R.v > 6 && Math.random() < dt * 8) FX.splash(R.x - Math.sin(R.h) * 3.5 + rand(-1, 1), WATER_Y, R.z - Math.cos(R.h) * 3.5 + rand(-1, 1), 1.0);
  },
  // where you are: s metres to the right of the boat's line, on the rope's arc behind the stern
  skier() {
    const R = this.ride, fx = Math.sin(R.h), fz = Math.cos(R.h), rx = -Math.cos(R.h), rz = Math.sin(R.h);
    const back = Math.sqrt(Math.max(1, WSKI.L * WSKI.L - R.s * R.s)), sx = R.x - fx * 3.3, sz = R.z - fz * 3.3;
    return { x: sx - fx * back + rx * R.s, z: sz - fz * back + rz * R.s, back, sx, sz };
  },
  // the wake: two ridges spreading out from the stern, this far either side of the line where you are
  wakeAt(back) { return 1.1 + back * 0.3; },
  key(code) {
    const R = this.ride; if (!R || R.fall) return false;
    if (code === 'Space') { this.trick(); return true; }
    return false;
  },
  trick() { const R = this.ride; if (R && R.air && !R.spin) R.spin = { a: 0 }; },
  drive(a, dt) {
    const R = this.ride, K = Input.keys, P = Player;
    R.t += dt;
    this.boatDrive(R, dt);
    // you: steered across behind the boat (the rope pulls you back in toward the middle a little)
    if (!R.fall) {
      const steer = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0);
      if (!R.air) { R.vs += (steer * 11 - R.s * 0.22) * dt * clamp(R.v / 8, 0.2, 1); R.vs *= Math.exp(-1.2 * dt); }
      R.s += R.vs * dt;
      if (Math.abs(R.s) > WSKI.maxS) { R.s = Math.sign(R.s) * WSKI.maxS; R.vs *= -0.2; }
      // (lean too hard on the edge and it bites: you're in)
      if (!R.air && Math.abs(R.vs) > 12.5) this.wipeout('Caught an edge');
      // over a wake ridge, going across it hard: up off the water
      const S = this.skier(), w = this.wakeAt(S.back), side = Math.abs(R.s) > w ? Math.sign(R.s) : 0;
      if (!R.air && side !== R.wakeSide && Math.abs(R.vs) > 2.6 && R.t > 4) { R.air = true; R.vy = 1.4 + 0.33 * Math.abs(R.vs); R.airT = 0; }
      R.wakeSide = side;
      if (R.air) {
        R.airT += dt; R.vy -= 9.8 * dt; R.ya += R.vy * dt;
        if (R.spin) { R.spin.a += WSKI.spin * dt; }
        if (R.ya <= 0 && R.vy < 0) this.land();
      }
    } else {
      // (in the water, the boat pulling away)
      R.fall += dt; R.s += R.vs * dt * 0.3; R.ya = 0;
      if (R.fall > 2.6 && Acts.cur) Acts.cur.endAt = 0;
    }
    const S = this.skier();
    let fx = S.x, fz = S.z;
    if (R.fall) { fx = R.fx; fz = R.fz; }
    const heading = R.h + Math.atan2(-R.vs, Math.max(4, R.v)) * 0.7 + (R.spin ? R.spin.a : 0);
    P.x = fx; P.z = fz; P.y = R.fall ? WATER_Y - 1.1 : WATER_Y + 0.05 + R.ya; P.h = heading;
    a.over = R.fall ? POSES.skyHang : R.air ? POSES.skiAir : POSES.skiRide; a.overW = 1;
    // the skis under your feet, the spray off them, the rope from the pylon to your hands
    this.skis.visible = !R.fall;
    this.skis.position.set(P.x, P.y + 0.02, P.z); this.skis.rotation.set(R.air ? -0.12 : 0, heading, clamp(-R.vs * 0.035, -0.35, 0.35), 'YXZ');
    if (!R.air && !R.fall && R.v > 6 && Math.random() < dt * (6 + Math.abs(R.vs) * 2)) FX.splash(P.x - Math.sin(heading) * 0.8 + rand(-0.3, 0.3), WATER_Y, P.z - Math.cos(heading) * 0.8 + rand(-0.3, 0.3), 0.4 + Math.abs(R.vs) * 0.05);
    const p = this.rope.geometry.attributes.position, wy = WATER_Y + 1.4, J = P.rig && P.rig.pts;
    const hx = J ? (J[J_WRL * 3] + J[J_WRR * 3]) / 2 : P.x + Math.sin(R.h) * 0.5, hy = J ? (J[J_WRL * 3 + 1] + J[J_WRR * 3 + 1]) / 2 : P.y + 1, hz = J ? (J[J_WRL * 3 + 2] + J[J_WRR * 3 + 2]) / 2 : P.z + Math.cos(R.h) * 0.5;
    const ex = R.fall ? S.sx - Math.sin(R.h) * 6 : hx, ey = R.fall ? WATER_Y : hy, ez = R.fall ? S.sz - Math.cos(R.h) * 6 : hz;
    for (let i = 0; i < 16; i++) { const k = i / 15, sag = Math.sin(k * Math.PI) * (R.fall ? 0.2 : 0.35); p.setXYZ(i, S.sx + (ex - S.sx) * k, wy + (ey - wy) * k - sag, S.sz + (ez - S.sz) * k); }
    p.needsUpdate = true;
    Time.addHours(dt * (8 / 60) / WSKI.dur);
    if (R.t > WSKI.dur + 3 && Acts.cur && !R.fall) Acts.cur.endAt = 0;
    return 0;
  },
  land() {
    const R = this.ride; R.air = false; R.ya = 0; R.vy = 0;
    if (R.spin && R.spin.a < TAU * 0.85) { this.wipeout('Came down mid-spin'); return; }
    const spun = !!R.spin; R.spin = null;
    R.combo = R.t - R.lastLand < 4 ? R.combo + 1 : 1; R.lastLand = R.t;
    const pts = Math.round((40 + R.airT * 120 + (spun ? 150 : 0)) * (1 + 0.25 * (R.combo - 1)));
    R.score += pts; R.jumps++; if (spun) R.spins++;
    FX.splash(Player.x, WATER_Y, Player.z, 1.0);
    HUD.toast(`${spun ? 'Spin! ' : 'Wake jump '}+${pts}${R.combo > 1 ? ` (combo ×${R.combo})` : ''}`);
  },
  wipeout(why) {
    const R = this.ride; if (R.fall) return;
    R.fall = 0.001; R.air = false; R.spin = null; R.vs *= 0.3;
    const S = this.skier(); R.fx = S.x; R.fz = S.z;
    FX.splash(S.x, WATER_Y, S.z, 2.2); Audio.hit && Audio.hit(0.2, S.x, S.z);
    HUD.toast(`Wipeout: ${why}`);
  },
  camera(dt) {
    const R = this.ride; if (!R) return false;
    const P = Player, fx = Math.sin(R.h), fz = Math.cos(R.h), c = camera.position;
    const tx = P.x - fx * 7.5, ty = Math.max(P.y, WATER_Y) + 3.2, tz = P.z - fz * 7.5;
    if (!R.camInit) { c.set(tx, ty, tz); R.camInit = true; }
    const k = 1 - Math.exp(-4 * dt); c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.z += (tz - c.z) * k;
    camera.lookAt(P.x + fx * 6, Math.max(P.y, WATER_Y) + 1.0, P.z + fz * 6);
    CameraRig.tx = P.x; CameraRig.ty = P.y + 1; CameraRig.tz = P.z;
    if (Math.abs(camera.fov - 62) > 0.05) { camera.fov = 62; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    return true;
  },
  done(skipped) {
    const R = this.ride; this.ride = null;
    if (!R) return;
    if (R.driver && !R.driver.removed) R.driver.remove();
    this.skis.visible = false; this.rope.visible = false;
    const b = Parasail.boat; b.position.set(PARASAIL.x, WATER_Y, SHORE_Z + 22); b.rotation.set(0, Math.PI / 2, 0);
    const S = this.S(), best = R.score > S.best; S.jumps += R.jumps; S.spins += R.spins; if (best) S.best = R.score;
    HUD.big(R.fall ? 'Wipeout' : 'Back to the beach', `${R.score} points${R.jumps ? ` · ${R.jumps} jump${R.jumps > 1 ? 's' : ''}${R.spins ? `, ${R.spins} spin${R.spins > 1 ? 's' : ''}` : ''}` : ''}${best && R.score > 0 ? ' · your best run' : ` · best ${S.best}`}`, R.score > 0 ? 'good' : '');
    if (best && R.score >= 1200 && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `Water skiing off Sandline: ${R.score} points, ${R.jumps} wake jumps 🌊🎿`, likes: 90 + R.spins * 20 });
    Save.write();
  },
};
