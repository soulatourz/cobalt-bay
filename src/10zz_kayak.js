// ============================================================
// V88: kayaks and paddleboards on Palm Key's lagoon. A rack of bright sit-on-top kayaks and boards on the sand
// by the snorkel hut: E there ($15 for the hour) and pick one. In a kayak you sit low with a double paddle, the
// blades dipping left, right, left; on a board you stand and paddle one side then the other. W paddles you
// forward (Shift harder), S back-paddles, A and D turn. Round the lagoon at your own pace: out past the coral,
// along the over-water bungalows, all the way round the island if you like. Run it up on the sand and E to get
// off; it goes back on the rack.
// ============================================================
const KAYAK = { price: 15, kayak: { sp: 2.6, fast: 3.6 }, board: { sp: 1.9, fast: 2.6 } };
POSES.kayakSit = mkPose({ ground: 0, hipY: 0.12, bodyPitch: -0.08, lFl0: -1.5, kFl0: 0.35, lFl1: -1.5, kFl1: 0.35, lAb0: 0.18, lAb1: 0.18, aFl0: -1.1, aAb0: 0.35, eFl0: -0.6, aFl1: -1.1, aAb1: 0.35, eFl1: -0.6 });
POSES.kayakL = mkPose({ ground: 0, hipY: 0.12, bodyPitch: 0.05, bodyRoll: 0.08, lFl0: -1.5, kFl0: 0.35, lFl1: -1.5, kFl1: 0.35, lAb0: 0.18, lAb1: 0.18, aFl0: -0.6, aAb0: 0.55, eFl0: -0.25, aFl1: -1.5, aAb1: 0.1, eFl1: -1.0 });
POSES.kayakR = mkPose({ ground: 0, hipY: 0.12, bodyPitch: 0.05, bodyRoll: -0.08, lFl0: -1.5, kFl0: 0.35, lFl1: -1.5, kFl1: 0.35, lAb0: 0.18, lAb1: 0.18, aFl0: -1.5, aAb0: 0.1, eFl0: -1.0, aFl1: -0.6, aAb1: 0.55, eFl1: -0.25 });
POSES.supL = mkPose({ hipY: -0.06, bodyPitch: 0.35, kFl0: 0.25, kFl1: 0.25, lFl0: -0.25, lFl1: -0.25, lAb0: 0.12, lAb1: 0.12, aFl0: -0.9, aAb0: 0.3, eFl0: -0.2, aFl1: -1.9, aAb1: 0.2, eFl1: -0.6 });
POSES.supR = mkPose({ hipY: -0.06, bodyPitch: 0.35, kFl0: 0.25, kFl1: 0.25, lFl0: -0.25, lFl1: -0.25, lAb0: 0.12, lAb1: 0.12, aFl0: -1.9, aAb0: 0.2, eFl0: -0.6, aFl1: -0.9, aAb1: 0.3, eFl1: -0.2 });
const Kayak = {
  ride: null,
  init() {
    if (typeof PK === 'undefined') return;
    // the rack on the sand by the snorkel hut, three kayaks and two boards on it
    const rp = pkAt(-Math.PI / 2 - 0.16, 17), ry = palmKeyHeight(rp.x, rp.z), B = new PBRBuilder();
    this.rackAt = { x: rp.x, z: rp.z };
    for (const s of [-1, 1]) for (const zz of [-0.8, 0.8]) B.box(rp.x + s * 2.2 - 0.05, rp.x + s * 2.2 + 0.05, ry, ry + 1.6, rp.z + zz - 0.05, rp.z + zz + 0.05, _c('#8a6a4a'), RM.wood);
    for (const yy of [0.5, 1.0, 1.5]) for (const zz of [-0.8, 0.8]) B.box(rp.x - 2.3, rp.x + 2.3, ry + yy - 0.04, ry + yy, rp.z + zz - 0.05, rp.z + zz + 0.05, _c('#8a6a4a'), RM.wood);
    const cols = ['#f2c12e', '#e8323a', '#2a7ae8', '#f2efe6', '#1aa8a0'];
    for (let k = 0; k < 5; k++) { const yy = [0.55, 1.05, 1.55, 0.55, 1.05][k], kay = k < 3, x0 = kay ? -1.8 : 0.6; B.box(rp.x + x0, rp.x + x0 + (kay ? 3.2 : 2.9), ry + yy, ry + yy + (kay ? 0.28 : 0.1), rp.z - (kay ? 0.38 : 0.36) + (kay ? 0 : 0), rp.z + (kay ? 0.38 : 0.36), _c(cols[k]), RM.plastic); }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'kayakrack' })); m.castShadow = true; scene.add(m);
    // the craft you take out
    this.kay = this.makeKayak('#f2c12e'); this.kay.visible = false; scene.add(this.kay);
    this.board = this.makeBoard('#1aa8a0'); this.board.visible = false; scene.add(this.board);
    this.paddle = this.makePaddle(); this.paddle.visible = false; scene.add(this.paddle);
    this.supPaddle = this.makeSupPaddle(); this.supPaddle.visible = false; scene.add(this.supPaddle);
  },
  makeKayak(col) {
    // a sit-on-top: a smooth hull pointed at both ends (bow to +z), the deck a little proud, the seat well, the deck lines
    const g = new THREE.Group(), c = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.05 }), dk = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.7 });
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12).scale(0.36, 0.2, 1.72), c); hull.position.y = 0.16; hull.castShadow = true; g.add(hull);
    const deck = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, Math.PI / 2).scale(0.33, 0.1, 1.6), c); deck.position.y = 0.2; g.add(deck);
    const well = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.05, 20).scale(0.24, 1, 0.5), dk); well.position.set(0, 0.29, -0.15); g.add(well);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.05), dk); back.position.set(0, 0.42, -0.6); back.rotation.x = -0.25; g.add(back);
    for (const z of [0.7, -1.05]) for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 4), dk); l.rotation.set(Math.PI / 2, 0, s * 0.5); l.position.set(0, 0.31, z); g.add(l); }
    for (const z of [1.68, -1.68]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 6, 10), dk); h.position.set(0, 0.24, z); g.add(h); }
    return g;
  },
  makeBoard(col) {
    // a paddleboard: a long rounded outline, a pointed nose, a square-ish tail, the deck pad and the fin underneath
    const sh = new THREE.Shape(); sh.moveTo(0, 1.6);
    sh.bezierCurveTo(0.22, 1.5, 0.38, 1.0, 0.39, 0.3); sh.bezierCurveTo(0.4, -0.6, 0.34, -1.3, 0.22, -1.5); sh.lineTo(-0.22, -1.5);
    sh.bezierCurveTo(-0.34, -1.3, -0.4, -0.6, -0.39, 0.3); sh.bezierCurveTo(-0.38, 1.0, -0.22, 1.5, 0, 1.6);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 16 }).rotateX(Math.PI / 2);
    const g = new THREE.Group(), m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })); m.position.y = 0.11; m.castShadow = true; g.add(m);
    const padShape = new THREE.Shape(); padShape.moveTo(-0.28, -0.75); padShape.lineTo(0.28, -0.75); padShape.lineTo(0.3, 0.45); padShape.lineTo(-0.3, 0.45); padShape.lineTo(-0.28, -0.75);
    const pad = new THREE.Mesh(new THREE.ShapeGeometry(padShape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.95 })); pad.position.y = 0.145; g.add(pad);
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.5 })); stripe.position.set(0, 0.146, 0.95); g.add(stripe);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.18, 0.22), new THREE.MeshStandardMaterial({ color: 0x1c1c1e })); fin.position.set(0, -0.06, -1.3); g.add(fin);
    return g;
  },
  makePaddle() {
    // the kayak's double paddle: a shaft, an oval blade at each end, turned a little to each other
    const g = new THREE.Group(), sh = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.4, roughness: 0.4 }), bl = new THREE.MeshStandardMaterial({ color: 0xf2c12e, roughness: 0.45, side: THREE.DoubleSide });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.2, 8), sh); g.add(shaft);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CircleGeometry(1, 16).scale(0.09, 0.24, 1), bl); b.position.y = s * 1.3; b.rotation.y = s * 0.3; g.add(b); }
    return g;
  },
  makeSupPaddle() {
    // the board's paddle: a T-grip on top, the long shaft, the blade at the bottom (its origin at the grip)
    const g = new THREE.Group(), sh = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.4, roughness: 0.4 }), bl = new THREE.MeshStandardMaterial({ color: 0xf2c12e, roughness: 0.45, side: THREE.DoubleSide });
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), sh); grip.rotation.z = Math.PI / 2; g.add(grip);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 1.55, 8), sh); shaft.position.y = -0.78; g.add(shaft);
    const b = new THREE.Mesh(new THREE.CircleGeometry(1, 16).scale(0.1, 0.24, 1), bl); b.position.y = -1.72; g.add(b);
    return g;
  },
  atRack() { return this.rackAt && !this.ride && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - this.rackAt.x, Player.z - (this.rackAt.z - 1.6)) < 2.4; },
  prompt(key) { if (!this.atRack()) return null; return `${key('E')} A kayak or a paddleboard for the lagoon ($${KAYAK.price})`; },
  interact() {
    if (!this.atRack()) return false;
    Audio.ui && Audio.ui();
    HUD.openShop('custom', { title: 'Kayaks and paddleboards', sub: () => `For the hour, $${KAYAK.price}. Run it up on the sand to get off`, items: () => [
      { name: 'A kayak', desc: 'Sit-on-top, a double paddle. Quicker', price: KAYAK.price, btnText: `$${KAYAK.price}`, custom: () => this.hire('kayak') },
      { name: 'A paddleboard', desc: 'Stand up, one paddle. You see more', price: KAYAK.price, btnText: `$${KAYAK.price}`, custom: () => this.hire('board') },
    ] });
    return true;
  },
  hire(kind) {
    if (!Money.pay(KAYAK.price)) { HUD.toast('Not enough money'); return; }
    Audio.cash && Audio.cash();
    HUD.closeShop && HUD.closeShop();
    // (in the water at the edge of the sand in front of the rack, nose out)
    const th = -Math.PI / 2 - 0.16, p = pkAt(th, -12), q = pkAt(th, -20);
    const R = this.ride = { kind, x: p.x, z: p.z, h: Math.atan2(q.x - p.x, q.z - p.z), v: 0, w: 0, t: 0, stroke: 0 };
    const g = kind === 'kayak' ? this.kay : this.board; g.visible = true; this.paddle.visible = kind === 'kayak'; this.supPaddle.visible = kind !== 'kayak'; R.g = g;
    const S = Save.d.palmkey = Save.d.palmkey || { trips: 0, nights: 0 }; S.paddle = (S.paddle || 0) + 1; Save.write();
    Acts.start({ name: kind === 'kayak' ? 'Kayaking' : 'Paddleboarding', smooth: true, cutIn: true, end: null, steps: [{
      label: 'On the lagoon', dur: 1e9, x: R.x, z: R.z, h: R.h, y: WATER_Y + 0.1, cam: R.h + Math.PI, pitch: 0.25,
      drive: (a, dt) => this.drive(a, dt),
      prompt: (key) => this.ashore() ? `${key('E')} Get off here` : `${kind === 'kayak' ? 'Kayaking' : 'Paddleboarding'} · W paddle, A/D turn, S back · run it up on the sand to get off`,
      noSkip: () => !this.ashore(),
    }], done: () => this.done() });
  },
  // close enough to the sand to step off
  ashore() { const R = this.ride; if (!R) return false; const fx = Math.sin(R.h), fz = Math.cos(R.h); const g = groundHeight(R.x + fx * 1.8, R.z + fz * 1.8); return g > WATER_Y - 0.25 || groundHeight(R.x, R.z) > WATER_Y - 0.45; },
  drive(a, dt) {
    const R = this.ride, I = Input.state, K = KAYAK[R.kind];
    R.t += dt;
    const fwd = I.moveY, turn = I.moveX || 0, top = I.sprint ? K.fast : K.sp;
    // paddling: forward, back, the turn (paddling on one side turns you, even when you're stopped)
    const want = fwd > 0.1 ? top * fwd : fwd < -0.1 ? -0.8 * -fwd : 0;
    R.v += clamp(want - R.v, -1.2 * dt, 0.9 * dt);
    R.w = damp(R.w, -turn * (R.kind === 'kayak' ? 0.9 : 0.7), 3, dt);
    R.h = wrapAngle(R.h + R.w * dt);
    let nx = R.x + Math.sin(R.h) * R.v * dt, nz = R.z + Math.cos(R.h) * R.v * dt;
    // (the sand stops you; so do the decks' stilts)
    const g = groundHeight(nx, nz);
    if (g > WATER_Y - 0.06 || pkDeckAt(nx, nz) !== undefined) { R.v = 0; nx = R.x; nz = R.z; }
    R.x = nx; R.z = nz;
    // the swell rocking you a little
    const bob = Math.sin(R.t * 1.4) * 0.03, roll = Math.sin(R.t * 1.1) * 0.03;
    const stroking = Math.abs(fwd) > 0.1 || Math.abs(turn) > 0.1;
    if (stroking) R.stroke += dt * (I.sprint ? 1.7 : 1.2);
    const side = Math.sin(R.stroke * Math.PI) > 0;
    R.g.position.set(R.x, WATER_Y + (R.kind === 'kayak' ? 0.02 : -0.05) + bob, R.z); R.g.rotation.set(0, R.h, roll);
    const y = WATER_Y + bob + (R.kind === 'kayak' ? 0.19 : 0.08);
    Player.x = R.x - Math.sin(R.h) * (R.kind === 'kayak' ? 0.25 : 0); Player.z = R.z - Math.cos(R.h) * (R.kind === 'kayak' ? 0.25 : 0); Player.y = y; Player.h = R.h;
    if (R.kind === 'kayak') a.over = stroking ? (side ? POSES.kayakL : POSES.kayakR) : POSES.kayakSit;
    else a.over = stroking ? (side ? POSES.supL : POSES.supR) : null;
    a.overW = 1;
    // the paddle: across your hands, dipping on the stroke side
    const P = this.paddle, sw = stroking ? (side ? 1 : -1) : 0;
    if (R.kind === 'kayak') { P.position.set(Player.x + Math.sin(R.h) * 0.45, y + 0.72 - Math.abs(sw) * 0.08, Player.z + Math.cos(R.h) * 0.45); P.rotation.set(0, R.h, 0); P.rotateZ(Math.PI / 2 + sw * 0.45); }
    else {
      // (the grip in the top hand, the blade in the water on the stroke side, pulled from ahead of you to beside your feet)
      const S2 = this.supPaddle, sd = sw || 1, ph = stroking ? (R.stroke % 1) : 0.5, lean = stroking ? 0.5 - ph * 0.9 : 0.15;
      const ox = Math.cos(R.h) * -0.3 * sd, oz = -Math.sin(R.h) * -0.3 * sd;
      S2.position.set(Player.x + Math.sin(R.h) * 0.25 + ox, y + 1.62, Player.z + Math.cos(R.h) * 0.25 + oz); S2.rotation.set(0, R.h, 0); S2.rotateX(-lean); S2.rotateZ(sd * 0.12);
    }
    if (stroking && Math.floor(R.stroke * 2) !== R.lastSplash) { R.lastSplash = Math.floor(R.stroke * 2); if (Audio.ready && Audio.ctx) Audio.noise(Audio.ctx.currentTime, 0.25, 0.025, 'bandpass', 900, 0.8); }
    return 0;
  },
  done() {
    const R = this.ride;
    this.ride = null;
    if (!R) return;
    R.g.visible = false; this.paddle.visible = false; this.supPaddle.visible = false;
    // (out onto the sand ahead)
    const fx = Math.sin(R.h), fz = Math.cos(R.h);
    let x = R.x, z = R.z;
    for (let k = 0; k < 20 && groundHeight(x, z) < WATER_Y + 0.05; k++) { x += fx * 0.5; z += fz * 0.5; }
    Player.place(x, z, R.h);
    HUD.toast(`Up on the sand. ${Math.round(R.t / 60 * 8)} minutes out on the lagoon`);
  },
};
