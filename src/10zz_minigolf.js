// ============================================================
// V92: Coconut Cove Mini Golf, in the Ironworks yard west of the thrill park (block 0,10): nine holes of green felt
// with wooden borders behind a fence, lit at night. A straight one to start, a dogleg, bumpers, the windmill (its
// blades turning across the gap), a zigzag, a little bridge over a pond, a funnel, a long L, and the volcano to
// finish (the cup on top: too soft and it rolls back down). $12 a round at the hut, 10 in the morning till 11 at
// night; a good one for a date (they play too, and they love it).
// Putting: look where you want it to go (the arrow on the felt shows the line), hold E and let go when the meter's
// where you want it; the ball rolls, bounces off the boards, drops in. Six strokes at most on a hole. Your best
// round's kept.
// ============================================================
const MINIGOLF_SITES = { '0,10': true };
const MGOLF = { price: 12, open: [10, 23], max: 6, cup: 0.075, r: 0.03 };
// the holes, in a 15 m square each: the felt (rectangles), the walls (closed outlines, then single boards), the tee,
// the cup, par, and what's on it
const MG_HOLES = [
  { name: 'Straight in', felt: [[5.5, 9.5, 1, 14]], outline: [[5.5, 14], [9.5, 14], [9.5, 1], [5.5, 1]], tee: [7.5, 13], cup: [7.5, 2.5], par: 2 },
  { name: 'The dogleg', felt: [[2, 6, 1, 14], [2, 13, 1, 5]], outline: [[2, 14], [6, 14], [6, 5], [13, 5], [13, 1], [2, 1]], tee: [4, 13], cup: [11.5, 3], par: 3 },
  { name: 'Bumpers', felt: [[4.5, 10.5, 1, 14]], outline: [[4.5, 14], [10.5, 14], [10.5, 1], [4.5, 1]], bumpers: [[6, 8, 0.45], [9, 6.2, 0.45], [7.4, 4.6, 0.35]], tee: [7.5, 13], cup: [7.5, 2.2], par: 2 },
  { name: 'The windmill', felt: [[5, 10, 1, 14]], outline: [[5, 14], [10, 14], [10, 1], [5, 1]], boards: [[[5, 7.4], [7.05, 7.4]], [[7.95, 7.4], [10, 7.4]]], mill: [7.5, 7.4], tee: [7.5, 13], cup: [7.5, 2.5], par: 3 },
  { name: 'Zigzag', felt: [[3, 12, 1, 14]], outline: [[3, 14], [12, 14], [12, 1], [3, 1]], boards: [[[3, 10], [9, 10]], [[6, 6], [12, 6]]], tee: [4.5, 12.8], cup: [4.5, 2.5], par: 3 },
  { name: 'The bridge', felt: [[4, 11, 1, 6], [6.8, 8.2, 6, 8.5], [4, 11, 8.5, 14]], outline: [[4, 14], [11, 14], [11, 8.5], [8.2, 8.5], [8.2, 6], [11, 6], [11, 1], [4, 1], [4, 6], [6.8, 6], [6.8, 8.5], [4, 8.5]], pond: [4, 11, 6, 8.5], tee: [7.5, 13], cup: [7.5, 2.5], par: 3 },
  { name: 'The funnel', felt: [[3.5, 11.5, 1, 14]], outline: [[3.5, 14], [11.5, 14], [11.5, 1], [3.5, 1]], boards: [[[3.5, 8.5], [6.7, 4.3]], [[11.5, 8.5], [8.3, 4.3]]], tee: [7.5, 13], cup: [7.5, 3], par: 2 },
  { name: 'The long L', felt: [[9, 13, 1, 14], [2, 13, 10, 14]], outline: [[2, 14], [13, 14], [13, 1], [9, 1], [9, 10], [2, 10]], tee: [3.5, 12], cup: [11, 2.5], par: 3 },
  { name: 'The volcano', felt: [[3, 12, 1, 14]], outline: [[3, 14], [12, 14], [12, 1], [3, 1]], volcano: [7.5, 4.6, 1.7], tee: [7.5, 13], cup: [7.5, 4.6], par: 3 },
];
const MiniGolf = {
  site: null, round: null,
  init() {
    const S = this.site;
    if (!S) return;
    const y0 = this.y0 = groundHeight((S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2), B = new PBRBuilder();
    B.box(S.x0, S.x1, y0 + 0.005, y0 + 0.02, S.z0, S.z1, _c('#c8b890'), RM.conc);
    const felt = _c('#2a8a3a'), wood = _c('#8a5a32'), FY = y0 + 0.08;
    this.FY = FY;
    this.holes = MG_HOLES.map((H, k) => {
      const ox = S.x0 + 3 + (k % 3) * 18.5, oz = S.z0 + 3 + Math.floor(k / 3) * 18.5, P = (p) => ({ x: ox + p[0], z: oz + p[1] });
      // the felt, raised a little on its base, the boards round it
      for (const [a, b, c, d] of H.felt) { B.box(ox + a, ox + b, y0, FY, oz + c, oz + d, felt, RM.fabric); }
      const segs = [];
      const pts = H.outline.map(P);
      for (let i = 0; i < pts.length; i++) segs.push([pts[i], pts[(i + 1) % pts.length]]);
      for (const [a, b] of H.boards || []) segs.push([P(a), P(b)]);
      for (const [a, b] of segs) { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); B.obox((a.x + b.x) / 2, (a.z + b.z) / 2, 0.12, L + 0.12, y0, FY + 0.12, Math.atan2(dx, dz), wood, RM.wood); }
      const bump = (H.bumpers || []).map(([x, z, r]) => { const c = P([x, z]); B.cyl(c.x, c.z, r, r, FY, FY + 0.3, _c('#e8323a'), RM.plastic, 12); return { x: c.x, z: c.z, r }; });
      // the cup and its flag
      const cup = P(H.cup);
      const cupY = H.volcano ? FY + 0.35 : FY;
      B.cyl(cup.x, cup.z, MGOLF.cup, MGOLF.cup, cupY + 0.001, cupY + 0.004, _c('#101010'), RM.plastic, 14);
      B.cyl(cup.x, cup.z, 0.012, 0.012, cupY, cupY + 1.1, _c('#f2efe6'), RM.metal, 5);
      B.box(cup.x, cup.x + 0.3, cupY + 0.85, cupY + 1.08, cup.z - 0.01, cup.z + 0.01, _c(['#e8323a', '#f2c12e', '#1f5fb8'][k % 3]), RM.fabric);
      // the tee mat
      const tee = P(H.tee);
      B.box(tee.x - 0.3, tee.x + 0.3, FY, FY + 0.006, tee.z - 0.3, tee.z + 0.3, _c('#1a5a2a'), RM.fabric);
      // the pond under the bridge, the volcano's cone, the windmill's tower
      let pond = null, volc = null, mill = null;
      if (H.pond) { const [a, b, c, d] = H.pond; pond = { x0: ox + a, x1: ox + b, z0: oz + c, z1: oz + d }; B.box(pond.x0, pond.x1, y0, y0 + 0.04, pond.z0, pond.z1, _c('#2a7ab8'), RM.glass); }
      if (H.volcano) { const [x, z, r] = H.volcano, c = P([x, z]); volc = { x: c.x, z: c.z, r }; B.cyl(c.x, c.z, r, 0.25, FY, FY + 0.35, _c('#6a4a3a'), RM.fabric, 18); B.cyl(c.x, c.z, 0.25, 0.25, FY + 0.35, FY + 0.351, felt, RM.fabric, 12); }
      if (H.mill) { const c = P(H.mill); mill = { x: c.x, z: c.z }; B.box(c.x - 0.5, c.x + 0.5, FY, FY + 1.8, c.z - 0.45, c.z - 0.05, _c('#f2efe6'), RM.stucco); B.box(c.x - 0.6, c.x + 0.6, FY + 1.8, FY + 2.1, c.z - 0.5, c.z, _c('#c8302a'), RM.paint); }
      // (the volcano for real: a rock cone beside the hole, lava down its sides, smoking)
      if (H.volcano) { const vc = P([13.6, 4.6]); volc.deco = { x: vc.x, z: vc.z, y: y0 + 3.0 }; B.cyl(vc.x, vc.z, 1.3, 0.35, y0, y0 + 3.0, _c('#4a3a32'), RM.conc, 14); B.cyl(vc.x, vc.z, 0.36, 0.3, y0 + 3.0, y0 + 3.02, _c('#ff5a1a'), RM.plastic, 10); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.4; B.obox(vc.x + Math.cos(a) * 0.82, vc.z + Math.sin(a) * 0.82, 0.14, 0.06, y0 + 0.4, y0 + 2.9, -a + Math.PI / 2, _c('#ff6a1a'), RM.plastic); } B.cyl(volc.x, volc.z, volc.r * 0.7, 0.3, FY + 0.18, FY + 0.32, _c('#7a5a44'), RM.fabric, 18); }
      // rocks at the corners of the hole, flowers along its sides
      const RR = mulberry32(k * 97 + 11);
      for (const [cx, cz] of [[0.6, 0.6], [14.4, 0.6], [0.6, 14.4], [14.4, 14.4]]) { const q = P([cx, cz]); for (let n = 0; n < 3; n++) B.geo(new THREE.IcosahedronGeometry(0.25 + RR() * 0.3, 0), new THREE.Matrix4().makeRotationY(RR() * 3).setPosition(q.x + (RR() - 0.5) * 0.9, y0 + 0.15, q.z + (RR() - 0.5) * 0.9), _c(['#8a8478', '#6a645c', '#a09888'][n]), RM.conc); }
      for (let n = 0; n < 10; n++) { const q = P([[0.6, 14.4][n % 2], 4 + (n >> 1) * 1.6]); B.geo(new THREE.SphereGeometry(0.12, 6, 4), new THREE.Matrix4().makeTranslation(q.x + (RR() - 0.5) * 0.3, y0 + 0.12, q.z + (RR() - 0.5) * 0.4), _c(['#e8323a', '#f2c12e', '#f27ab8', '#ffffff'][n % 4]), RM.fabric); }
      // the hole's number on a little post by the tee
      B.box(tee.x + 0.6, tee.x + 0.66, y0, y0 + 0.9, tee.z + 0.3, tee.z + 0.36, wood, RM.wood);
      return { k, H, ox, oz, segs, bump, cup, cupY, tee, pond, volc, mill };
    });
    // the hut by the gate on the street, the fence, the lights
    const hx = S.x1 - 4, hz = S.z1 - 1.8;
    B.box(hx - 1.6, hx + 1.6, y0, y0 + 2.6, hz - 1.2, hz + 1.2, _c('#f2c12e'), RM.wood);
    B.box(hx - 1.9, hx + 1.9, y0 + 2.6, y0 + 2.8, hz - 1.5, hz + 1.6, _c('#2a8a3a'), RM.paint);
    B.box(hx - 1.0, hx + 1.0, y0 + 1.0, y0 + 1.06, hz + 1.2, hz + 1.6, _c('#8a5a32'), RM.wood);
    for (let x = S.x0; x <= S.x1 + 0.01; x += 3) for (const z of [S.z0, S.z1]) B.cyl(x, z, 0.04, 0.04, y0, y0 + 1.6, _c('#6a6e72'), RM.metal, 5, false);
    for (let z = S.z0; z <= S.z1 + 0.01; z += 3) for (const x of [S.x0, S.x1]) B.cyl(x, z, 0.04, 0.04, y0, y0 + 1.6, _c('#6a6e72'), RM.metal, 5, false);
    for (const [px, pz] of [[S.x0 + 20.5, S.z0 + 20.5], [S.x0 + 39, S.z0 + 20.5], [S.x0 + 20.5, S.z0 + 39], [S.x0 + 39, S.z0 + 39]]) { B.cyl(px, pz, 0.08, 0.06, y0, y0 + 6, _c('#3a3c40'), RM.metal, 6); B.box(px - 0.3, px + 0.3, y0 + 6, y0 + 6.2, pz - 0.2, pz + 0.2, _c('#ffe8b0'), RM.plastic); }
    // tiki torches along the walks between the holes, lit at dusk
    this.torches = [];
    for (const tx of [S.x0 + 18.4, S.x0 + 36.9]) for (const tz of [S.z0 + 3, S.z0 + 15, S.z0 + 33, S.z0 + 51]) { B.cyl(tx, tz, 0.05, 0.06, y0, y0 + 1.7, _c('#7a5a32'), RM.wood, 6); B.cyl(tx, tz, 0.11, 0.07, y0 + 1.7, y0 + 1.95, _c('#5a4026'), RM.wood, 8); this.torches.push({ x: tx, z: tz, y: y0 + 2.0 }); }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'minigolf' })); m.receiveShadow = true; m.castShadow = true; scene.add(m);
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#2a8a3a'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#f2c12e'; g.font = '800 46px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COCONUT COVE MINI GOLF', 256, 50, 490);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 })); sg.position.set(S.x1 - 12, y0 + 2.6, S.z1 + 0.05); scene.add(sg);
    for (const b of [[S.x0 - 0.1, S.x1 + 0.1, S.z0 - 0.1, S.z0 + 0.1], [S.x0 - 0.1, S.x1 + 0.1, S.z1 - 0.1, S.z1 + 0.1], [S.x0 - 0.1, S.x0 + 0.1, S.z0, S.z1], [S.x1 - 0.1, S.x1 + 0.1, S.z0, S.z1], [hx - 1.6, hx + 1.6, hz - 1.2, hz + 1.2]]) {
      const o = { x0: b[0], x1: b[1], z0: b[2], z1: b[3], h: y0 + 1.6, kind: 'solid', isBox: true }; City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1);
    }
    this.askAt = { x: hx, z: S.z1 + 1.6 };
    // the windmill's blades, the ball, the aiming arrow
    this.blades = new THREE.Group();
    for (let i = 0; i < 4; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.03), new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.7 })); bl.position.y = 0.58; const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; arm.add(bl); this.blades.add(arm); }
    const M = this.holes[3].mill; this.blades.position.set(M.x, FY + 1.5, M.z + 0.05); scene.add(this.blades);
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); this.ball.castShadow = true; this.ball.visible = false; scene.add(this.ball);
    this.arrow = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); this.arrow.visible = false; scene.add(this.arrow);
    // the putter: a grip, a thin shaft and a flat blade at the bottom (its origin at the hands, down -y)
    this.putter = new THREE.Group();
    this.putter.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.25, 8).translate(0, -0.08, 0), new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.8 })));
    this.putter.add(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.62, 6).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.85, roughness: 0.25 })));
    this.putterHead = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.03).translate(0, -0.82, 0), new THREE.MeshStandardMaterial({ color: 0x6a6e74, metalness: 0.8, roughness: 0.3 })); this.putter.add(this.putterHead);
    this.putter.traverse(o => { if (o.isMesh) o.castShadow = true; });
    this.putter.visible = false; scene.add(this.putter);
  },
  isOpen() { const h = Time.hour; return h >= MGOLF.open[0] && h < MGOLF.open[1]; },
  update(dt) {
    if (!this.blades) return;
    const d = Math.hypot(Player.x - this.blades.position.x, Player.z - this.blades.position.z);
    if (d < 200) this.blades.rotation.z += dt * 1.1;
    if (d < 120) {
      // the volcano smokes; the torches burn after dark
      const V = this.holes[8].volc && this.holes[8].volc.deco;
      if (V && Math.random() < dt * 4) FX.smokeSys.emit(V.x + rand(-0.15, 0.15), V.y + 0.1, V.z + rand(-0.15, 0.15), rand(-0.1, 0.1), rand(0.6, 1.1), rand(-0.1, 0.1), rand(2.5, 4), 0.25, 1.6, 0.55, 0.52, 0.5, 0.3, 0.3, -0.05);
      if (Time.night > 0.3 && this.isOpen()) for (const T of this.torches) if (Math.random() < 0.6) FX.fire(T.x + rand(-0.04, 0.04), T.y, T.z + rand(-0.04, 0.04), 0.35);
    }
    if (this.round) this.tick(dt);
  },
  // (the windmill's blade, down across the gap or not)
  millBlocks() { const a = ((this.blades.rotation.z % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2); return a < 0.42 || a > Math.PI / 2 - 0.42; },
  atHut() { return this.askAt && !this.round && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - this.askAt.x, Player.z - this.askAt.z) < 2; },
  prompt(key) {
    if (!this.atHut()) return null;
    if (!this.isOpen()) return 'Coconut Cove Mini Golf: 10 till 11';
    const D = typeof Dating !== 'undefined' && Dating.date && Dating.date.p && !Dating.date.p.removed && Math.hypot(Dating.date.p.x - Player.x, Dating.date.p.z - Player.z) < 15 ? Dating.date : null;
    return `${key('E')} A round of mini golf, nine holes ($${MGOLF.price * (D ? 2 : 1)}${D ? ' for two' : ''})`;
  },
  interact() {
    if (!this.atHut() || !this.isOpen()) return false;
    const D = typeof Dating !== 'undefined' && Dating.date && Dating.date.p && !Dating.date.p.removed && Math.hypot(Dating.date.p.x - Player.x, Dating.date.p.z - Player.z) < 15 ? Dating.date : null;
    if (!Money.pay(MGOLF.price * (D ? 2 : 1))) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    this.start(D);
    return true;
  },
  // ---------- a round ----------
  start(D) {
    const R = this.round = { hole: 0, strokes: 0, cards: [], them: D ? [] : null, D, ball: null, aim: null, swing: null };
    this.ball.visible = true; this.arrow.visible = true; this.putter.visible = true;
    this.teeUp();
    Acts.start({ name: 'Mini golf', smooth: true, cutIn: true, end: { x: this.askAt.x - 1, z: this.askAt.z + 0.5, h: 0 }, steps: [{
      label: 'Mini golf', dur: 1e9, x: R.ball.x, z: R.ball.z + 0.5, h: Math.PI, y: this.FY,
      drive: (a, dt) => this.drive(a, dt),
      prompt: (key) => R.ball.moving ? `Hole ${R.hole + 1} · rolling...` : R.swing ? 'Let go of E to putt' : `Hole ${R.hole + 1}, ${MG_HOLES[R.hole].name} · par ${MG_HOLES[R.hole].par} · look to aim · hold ${key('E')} to putt · ${key('Q')} stop`,
      noSkip: () => true,
    }], done: () => this.finish() });
    HUD.hint && HUD.hint('minigolf', 'Look where you want it to go. Hold E: the meter rises and falls. Let go for the strength you want.');
  },
  teeUp() {
    const R = this.round, Hh = this.holes[R.hole];
    R.ball = { x: Hh.tee.x, z: Hh.tee.z, vx: 0, vz: 0, moving: false, y: this.FY + 0.045 };
    R.strokes = 0;
    CameraRig.yaw = Math.atan2(Hh.cup.x - Hh.tee.x, Hh.cup.z - Hh.tee.z) + Math.PI; CameraRig.pitch = 0.35;
    HUD.mission('Coconut Cove Mini Golf', `Hole ${R.hole + 1}: ${MG_HOLES[R.hole].name} · par ${MG_HOLES[R.hole].par}`);
  },
  drive(a, dt) {
    const R = this.round, b = R.ball, P = Player;
    if (!R) return 0;
    // you: beside the ball, facing the line
    const yaw = CameraRig.yaw + Math.PI, fx = Math.sin(yaw), fz = Math.cos(yaw);
    if (!b.moving) { P.x = b.x - fx * 0.12 + fz * 0.38; P.z = b.z - fz * 0.12 - fx * 0.38; P.y = this.FY; P.h = yaw - Math.PI / 2; }
    // the putt: hold E, the meter; let go
    const held = Input.keys.has('KeyE') || (Input.held && Input.held.E);
    if (!b.moving && !R.wait) {
      if (!R.swing && held) R.swing = { t: 0 };
      if (R.swing) {
        R.swing.t += dt;
        const u = (R.swing.t * 0.8) % 2, pw = u < 1 ? u : 2 - u;
        R.swing.pw = pw; HUD.progress(pw);
        a.over = POSES.golfAddress; a.overW = 1;
        if (!held && R.swing.t > 0.1) {
          const sp = 0.5 + 6.2 * pw * pw;
          b.vx = fx * sp; b.vz = fz * sp; b.moving = true; R.strokes++; R.swing = null; HUD.progress(null);
          if (Audio.ready && Audio.ctx) Audio.tone(Audio.ctx.currentTime, 1200, 0.04, 0.05, 'triangle', null, 0.001, 700);
        }
      } else { a.over = POSES.golfAddress; a.overW = 0.8; }
    } else { a.over = POSES.golfFinish; a.overW = 0.5; }
    // the putter in your hands, the arrow on the line
    // (held in both hands, the blade behind the ball, swinging back like a pendulum as the meter rises)
    const J = P.rig && P.rig.pts;
    if (J) {
      const gx = (J[J_WRL * 3] + J[J_WRR * 3]) / 2, gy = (J[J_WRL * 3 + 1] + J[J_WRR * 3 + 1]) / 2, gz = (J[J_WRL * 3 + 2] + J[J_WRR * 3 + 2]) / 2;
      const back = R.swing ? 0.06 + R.swing.pw * 0.45 : b.moving ? -0.25 : 0.06;
      const tx = b.x - fx * back, tz = b.z - fz * back, ty = this.FY + 0.02;
      const d = new THREE.Vector3(tx - gx, ty - gy, tz - gz), L = d.length(); d.normalize();
      this.putter.position.set(gx, gy, gz); this.putter.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
      this.putter.scale.set(1, clamp(L / 0.84, 0.8, 1.3), 1);
    }
    this.arrow.visible = !b.moving;
    this.arrow.position.set(b.x, this.FY + 0.01, b.z); this.arrow.rotation.set(0, yaw, 0); this.arrow.scale.set(1, 1, 0.6 + (R.swing ? R.swing.pw : 0.3) * 2.4);
    return 0;
  },
  tick(dt) {
    const R = this.round, b = R.ball, Hh = this.holes[R.hole];
    if (b.moving) {
      const n = 10, h = dt / n;
      for (let k = 0; k < n && b.moving; k++) {
        const sp = Math.hypot(b.vx, b.vz);
        // the felt slows it
        const dec = 1.15 * h;
        if (sp <= dec) { b.vx = b.vz = 0; b.moving = false; break; }
        b.vx -= b.vx / sp * dec; b.vz -= b.vz / sp * dec;
        // the volcano: up the cone it loses speed fast, and rolls back down if it hasn't the legs
        if (Hh.volc) { const dx = b.x - Hh.volc.x, dz = b.z - Hh.volc.z, d = Math.hypot(dx, dz); if (d < Hh.volc.r && d > 0.2) { const slope = 2.6 * h; b.vx += dx / d * slope; b.vz += dz / d * slope; } }
        b.x += b.vx * h; b.z += b.vz * h;
        // the boards
        for (const [p, q] of Hh.segs) this.bounce(b, p, q);
        if (Hh.mill && this.millBlocks() && Math.abs(b.z - Hh.mill.z) < 0.1 && Math.abs(b.x - Hh.mill.x) < 0.5) { b.vz = -b.vz * 0.6; b.z = Hh.mill.z + Math.sign(b.vz || 1) * 0.1; this.knock(0.5); }
        for (const c of Hh.bump) { const dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz), m = c.r + MGOLF.r; if (d < m) { const nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 1.8 * vn * nx; b.vz -= 1.8 * vn * nz; this.knock(Math.abs(vn) / 4); } b.x = c.x + nx * m; b.z = c.z + nz * m; } }
        // in the pond: a stroke, and back to the tee
        if (Hh.pond && b.x > Hh.pond.x0 && b.x < Hh.pond.x1 && b.z > Hh.pond.z0 && b.z < Hh.pond.z1 && !(b.x > Hh.ox + 6.8 && b.x < Hh.ox + 8.2)) { FX.splash(b.x, this.FY, b.z, 0.3); R.strokes++; b.x = Hh.tee.x; b.z = Hh.tee.z; b.vx = b.vz = 0; b.moving = false; HUD.toast('In the water! A stroke, and back to the tee'); break; }
        // the cup: in if it's not going too fast over it
        const dc = Math.hypot(b.x - Hh.cup.x, b.z - Hh.cup.z);
        if (dc < MGOLF.cup && Math.hypot(b.vx, b.vz) < 2.4) { b.moving = false; b.x = Hh.cup.x; b.z = Hh.cup.z; this.holed(); break; }
      }
    }
    const onVolc = Hh.volc && Math.hypot(b.x - Hh.volc.x, b.z - Hh.volc.z) < Hh.volc.r;
    b.y = this.FY + 0.045 + (onVolc ? 0.35 * clamp(1 - (Math.hypot(b.x - Hh.volc.x, b.z - Hh.volc.z) - 0.25) / (Hh.volc.r - 0.25), 0, 1) : 0) - (R.sunk ? 0.06 : 0);
    this.ball.position.set(b.x, b.y, b.z);
    // too many: pick it up
    if (!b.moving && !R.wait && R.strokes >= MGOLF.max) { R.strokes = MGOLF.max + 1; HUD.toast('Six and out: pick it up'); this.holed(true); }
  },
  bounce(b, p, q) {
    const ex = q.x - p.x, ez = q.z - p.z, L2 = ex * ex + ez * ez;
    let t = ((b.x - p.x) * ex + (b.z - p.z) * ez) / L2; t = clamp(t, 0, 1);
    const cx = p.x + ex * t, cz = p.z + ez * t, dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz), m = MGOLF.r + 0.06;
    if (d < m && d > 1e-6) {
      const nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz;
      if (vn < 0) { b.vx -= 1.75 * vn * nx; b.vz -= 1.75 * vn * nz; this.knock(Math.abs(vn) / 4); }
      b.x = cx + nx * m; b.z = cz + nz * m;
    }
  },
  holed(pick) {
    const R = this.round, Hh = this.holes[R.hole];
    R.wait = true; R.sunk = !pick;
    if (!pick && Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime; Audio.tone(t, 500, 0.08, 0.06, 'triangle', null, 0.002, 300); Audio.tone(t + 0.1, 380, 0.08, 0.05, 'triangle', null, 0.002, 250); }
    const s = Math.min(R.strokes, MGOLF.max + 1), par = Hh.H.par, rel = s - par;
    R.cards.push(s);
    if (!pick) HUD.toast(s === 1 ? 'A hole in one!' : rel <= -1 ? `Birdie! ${s}` : rel === 0 ? `Par, ${s}` : rel === 1 ? `Bogey, ${s}` : `${s} on that one`);
    // (your date's go: they're good some days, not others)
    if (R.them) { const t = clamp(par + Math.round(rand(-1.2, 1.6)), 1, MGOLF.max); R.them.push(t); if (R.D && R.D.p && !R.D.p.removed && Math.random() < 0.5) Brain.bark && Brain.bark(R.D.p, t < par ? pick(['Yes! Did you see that?', 'Under par, baby!']) : t > par + 1 ? pick(['Oh, come on!', 'This hole hates me.']) : pick(['Not bad!', 'Your go.']), 2, 'calm'); }
    Game.later(1.6, () => {
      if (this.round !== R) return;
      R.sunk = false;
      if (R.hole >= MG_HOLES.length - 1) { this.cardOut(); return; }
      Acts.fade && Acts.fade(1);
      Game.later(0.45, () => { if (this.round !== R) return; R.hole++; this.teeUp(); R.wait = false; Acts.fade && Acts.fade(0); });
    });
  },
  cardOut() {
    const R = this.round;
    const tot = R.cards.reduce((a, b) => a + b, 0), par = MG_HOLES.reduce((a, h) => a + h.par, 0), rel = tot - par;
    const Sv = Save.d.minigolf = Save.d.minigolf || { rounds: 0, best: 0, aces: 0 };
    Sv.rounds++; if (!Sv.best || tot < Sv.best) Sv.best = tot; Sv.aces += R.cards.filter(s => s === 1).length; Save.write();
    let sub = `${tot} (${rel === 0 ? 'level par' : rel > 0 ? `${rel} over par` : `${-rel} under par`})${Sv.best === tot ? ', your best round' : ''}`;
    if (R.them) { const tt = R.them.reduce((a, b) => a + b, 0); sub += `. ${R.D && R.D.c ? R.D.c.name : 'They'}: ${tt}. ${tot < tt ? 'You win!' : tot > tt ? 'They win (and won\'t let you forget it)' : 'A tie!'}`; if (R.D && !R.D.mgDone) { R.D.mgDone = true; R.D.mood = Math.min(100, (R.D.mood || 50) + 12); R.D.fun = (R.D.fun || 0) + 10; } }
    HUD.big('Nine holes', sub, rel <= 0 ? 'ok' : '');
    R.over = true;
    Game.later(2.5, () => { if (Acts.cur && Acts.cur.def.name === 'Mini golf') Acts.finish(true); });
  },
  finish() {
    const R = this.round;
    this.round = null;
    this.ball.visible = false; this.arrow.visible = false; this.putter.visible = false;
    HUD.mission(null); HUD.progress(null);
    if (R && !R.over) HUD.toast('You hand the putter back');
  },
  // (E's the putt, held; Q walks off the course)
  key(code) {
    if (!this.round || !Acts.cur) return false;
    if (code === 'KeyQ') { Acts.finish(false); return true; }
    if (code === 'KeyE') return true;
    return false;
  },
  knock(k) { if (!Audio.ready || !Audio.ctx || k < 0.05) return; Audio.tone(Audio.ctx.currentTime, 700, 0.03, Math.min(0.06, 0.02 + k * 0.05), 'square', null, 0.001, 400); },
};
