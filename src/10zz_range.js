// ============================================================
// V76: a zip line and a driving range at the beach.
// The zip line runs from the top of the bungee tower on Sandline beach down a steel cable to a landing deck on
// the sand 160 m east: E at the bungee booth's other window ($35), up the lift, clipped on, and away: hanging
// under the trolley, quicker and quicker (about 70 km/h at the bottom), the brake catching you at the deck.
// The Seaside Range, on the sand west of the pier: five hitting mats in a row facing the sea, floating target
// greens out on the water at 50, 100, 150 and 200 m with their flags. E at the hut buys a bucket of 20 balls
// ($15); stand on a mat and hold E to swing (the meter on the screen fills and falls back: let go at the top for
// a full shot), aiming where you're looking. The ball flies, splashes into the sea or lands on a green. Your
// longest drive and how many greens you hit are kept.
// ============================================================
// (from the bungee tower's platform, BUNGEE in 10zz_skydive.js: x 116, z BEACH_Z0 + 7, its legs 6 m back from that)
const ZIP = { x0: 117.6, z0: BEACH_Z0 + 1, x1: 266, z1: BEACH_Z0 + 5, deckH: 4.2, price: 35, open: [10, 19] };
const GOLF = { x: 760, z: BEACH_Z0 + 4, mats: 5, gap: 3.4, price: 15, balls: 20, open: [8, 20], greens: [50, 100, 150, 200] };
POSES.zipHang = mkPose({ aFl0: -2.75, aAb0: 0.25, eFl0: -0.25, aFl1: -2.75, aAb1: 0.25, eFl1: -0.25, lFl0: -0.5, lFl1: -0.4, kFl0: 0.6, kFl1: 0.5, bodyPitch: -0.1 });
POSES.golfAddress = mkPose({ bodyPitch: 0.5, nX: 0.35, kFl0: 0.25, kFl1: 0.25, lFl0: -0.2, lFl1: -0.2, lAb0: 0.12, lAb1: 0.12, aFl0: -0.55, aAb0: -0.3, eFl0: -0.1, aFl1: -0.55, aAb1: -0.3, eFl1: -0.15 });
POSES.golfTop = mkPose({ bodyPitch: 0.4, nX: 0.4, kFl0: 0.3, kFl1: 0.2, lFl0: -0.2, lFl1: -0.2, lAb0: 0.12, lAb1: 0.12, aFl0: -2.4, aAb0: 0.6, eFl0: -1.2, aFl1: -2.2, aAb1: -0.2, eFl1: -1.6 });
POSES.golfFinish = mkPose({ bodyPitch: -0.1, nX: -0.2, kFl0: 0.1, kFl1: 0.35, lFl0: -0.1, lFl1: -0.3, aFl0: -2.5, aAb0: -0.4, eFl0: -1.4, aFl1: -2.6, aAb1: 0.5, eFl1: -1.0 });

const Zipline = {
  init() {
    const Z = ZIP, y0 = groundHeight(Z.x1, Z.z1), top = Bungee.top;
    this.a = { x: Z.x0, y: top + 2.6, z: Z.z0 }; this.b = { x: Z.x1, y: y0 + Z.deckH + 2.4, z: Z.z1 };
    const B = new PBRBuilder(), wood = _c('#a8845a'), steel = _c('#8a8f96'), red = _c('#c8302a');
    // the landing deck: a timber platform on posts, steps down to the sand, the cable's end on an A-frame
    const dx = Z.x1, dz = Z.z1, dh = y0 + Z.deckH;
    B.box(dx - 2, dx + 4, dh - 0.2, dh, dz - 2, dz + 2, wood, RM.wood);
    for (const sx of [-1.8, 3.8]) for (const sz of [-1.8, 1.8]) B.box(dx + sx - 0.12, dx + sx + 0.12, y0, dh, dz + sz - 0.12, dz + sz + 0.12, wood, RM.wood);
    for (let k = 0; k < 8; k++) B.box(dx + 4 + k * 0.5, dx + 4.5 + k * 0.5, y0, dh - k * (Z.deckH / 8), dz - 0.6, dz + 0.6, wood, RM.wood);
    for (const sz of [-1.6, 1.6]) B.box(dx + 1.0 - 0.12, dx + 1.0 + 0.12, dh, dh + 4.0, dz + sz - 0.12, dz + sz + 0.12, steel, RM.metal);
    B.box(dx + 0.8, dx + 1.2, dh + 3.8, dh + 4.1, dz - 1.7, dz + 1.7, steel, RM.metal);
    // the brake: a red block on the cable before the deck
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'zipdeck' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // the cable (sagging a little in the middle)
    const pts = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24, p = this.at(u); pts.push(new THREE.Vector3(p.x, p.y, p.z)); }
    this.cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x2a2a2a }));
    this.cable.frustumCulled = false; scene.add(this.cable);
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.3), new THREE.MeshStandardMaterial({ color: 0xc8302a }));
    const bp = this.at(0.93); brake.position.set(bp.x, bp.y, bp.z); scene.add(brake);
    this.trolley = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.2, 0.18), new THREE.MeshStandardMaterial({ color: 0xf2c12e, metalness: 0.4, roughness: 0.4 }));
    this.trolley.visible = false; scene.add(this.trolley);
    for (const b of [{ x0: dx - 2, x1: dx + 4, z0: dz - 2, z1: dz + 2, h: dh }]) { b.kind = 'solid'; b.isBox = true; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
    this.y0 = y0; this.deckY = dh;
    this.askAt = { x: Bungee.askAt.x, z: Bungee.askAt.z + 2.4 };
  },
  // a point on the cable, u from the tower (0) to the deck (1), with the sag
  at(u) { const A = this.a, B = this.b; return { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u - Math.sin(Math.PI * u) * 3.2, z: A.z + (B.z - A.z) * u }; },
  isOpen() { const h = Time.hour; return h >= ZIP.open[0] && h < ZIP.open[1] && Weather.rain < 0.3; },
  atBooth() { const A = this.askAt; return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 1.6; },
  prompt(key) {
    if (!this.atBooth()) return null;
    if (!this.isOpen()) return 'Zip line: 10 till 7';
    return `${key('E')} The zip line, 160 m down to the deck ($${ZIP.price})`;
  },
  interact() {
    if (!this.atBooth()) return false;
    if (!this.isOpen()) { HUD.toast('The zip line\'s open 10 till 7'); return true; }
    if (!Money.pay(ZIP.price)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    this.ride();
    return true;
  },
  ride() {
    const L = Math.hypot(this.b.x - this.a.x, this.b.z - this.a.z), h = Math.atan2(this.b.x - this.a.x, this.b.z - this.a.z);
    const R = this.r = { u: 0, v: 0, L, h, max: 0 };
    const p0 = this.at(0);
    Acts.start({ name: 'Zip line', smooth: true, cutIn: true, end: { x: ZIP.x1 + 1, z: ZIP.z1, h, y: this.deckY }, steps: [
      { label: 'Clipped on', dur: 1e9, x: p0.x, z: p0.z, h, y: p0.y - 2.15, cam: h + Math.PI + 0.4, pitch: 0.35, skipTo: 1,
        enter: () => { this.trolley.visible = true; HUD.toast('Harness, helmet, the lift up the tower, clipped onto the cable'); },
        drive: (a) => { a.over = POSES.zipHang; a.overW = 1; this.place(0); return 0; },
        prompt: (key) => `${key('E')} Go` },
      { label: 'Zip!', dur: 1e9, noSkip: () => true, prompt: () => null, drive: (a, dt) => this.fly(a, dt) },
    ], done: () => this.done() });
  },
  place(u) {
    const p = this.at(u), d = 0.02, q = this.at(Math.min(1, u + d));
    this.trolley.position.set(p.x, p.y, p.z); this.trolley.rotation.y = this.r.h + Math.PI / 2;
    Player.x = p.x; Player.z = p.z; Player.y = p.y - 2.15; void q;
  },
  fly(a, dt) {
    const R = this.r, L = R.L;
    // along the cable: gravity down the slope, air and the wheels holding it back, the brake at the end
    const p = this.at(R.u), q = this.at(Math.min(1, R.u + 0.01)), slope = (p.y - q.y) / (L * 0.01);
    let acc = 9.8 * slope / Math.sqrt(1 + slope * slope) - 0.012 * R.v * R.v - 0.3;
    if (R.u > 0.93) acc = -Math.max(6, R.v * R.v / (2 * Math.max(0.5, (1 - R.u) * L - 1)));
    R.v = Math.max(R.u > 0.9 ? 0.6 : 0, R.v + acc * dt);
    R.max = Math.max(R.max, R.v);
    R.u = Math.min(1, R.u + R.v * dt / L);
    this.place(R.u);
    a.over = POSES.zipHang; a.overW = 1;
    Skydive.windLevel = clamp(R.v / 22, 0, 1) * 0.7;
    CameraRig.yaw = dampAngle(CameraRig.yaw, R.h + Math.PI, 2, dt);
    if (R.u >= 0.995 || (R.u > 0.96 && R.v < 0.7)) { Skydive.windLevel = 0; Acts.cur.endAt = 0; }
    return 0;
  },
  done() {
    this.trolley.visible = false; Skydive.windLevel = 0;
    const R = this.r;
    const S = Skydive.rec(); S.zips = (S.zips || 0) + 1; Save.write();
    HUD.toast(`160 metres, ${Units.speed(R ? R.max : 0)} ${Units.speedLabel().toLowerCase()} at the fastest`);
    HUD.say('Staff', pick(['Brilliant! Down the steps when you\'re ready.', 'How was that?', 'Unclipping you now.']), 3);
  },
};

const Golf = {
  balls: 0, flying: [], swing: null, staff: null,
  init() {
    const G = GOLF, y0 = groundHeight(G.x, G.z), B = new PBRBuilder();
    const turf = _c('#4f8a3a'), white = _c('#f2efe6'), green = _c('#2a7a3a'), wood = _c('#a8845a'), blue = _c('#1f5fb8');
    // the mats in a row, dividers between them, a sign hut with a ball dispenser at the west end
    this.mats = [];
    for (let i = 0; i < G.mats; i++) {
      const x = G.x + i * G.gap;
      B.box(x - 1.2, x + 1.2, y0, y0 + 0.04, G.z - 1.0, G.z + 1.4, turf, RM.fabric);
      this.mats.push({ x, z: G.z + 0.6, y: y0 + 0.04 });
      if (i < G.mats - 1) B.box(x + G.gap / 2 - 0.04, x + G.gap / 2 + 0.04, y0, y0 + 1.1, G.z - 1.0, G.z + 0.6, white, RM.plastic);
    }
    const hx = G.x - 5.5;
    B.box(hx - 1.6, hx + 1.6, y0, y0 + 1.05, G.z - 0.6, G.z + 0.2, blue, RM.paint);
    B.box(hx - 1.7, hx + 1.7, y0 + 1.05, y0 + 1.12, G.z - 0.7, G.z + 0.3, white, RM.plastic);
    B.box(hx - 1.6, hx + 1.6, y0, y0 + 2.6, G.z - 2.2, G.z - 2.05, blue, RM.paint);
    for (const sx of [-1.55, 1.55]) for (const sz of [-2.1, 0.15]) B.box(hx + sx - 0.05, hx + sx + 0.05, y0, y0 + 2.7, G.z + sz - 0.05, G.z + sz + 0.05, white, RM.metal);
    B.box(hx - 1.8, hx + 1.8, y0 + 2.7, y0 + 2.82, G.z - 2.3, G.z + 0.5, white, RM.fabric);
    B.box(hx - 1.2, hx + 1.2, y0 + 2.9, y0 + 3.55, G.z + 0.48, G.z + 0.52, blue, RM.paint);
    // the distance boards along the beach edge
    const mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'golf' })); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#f2efe6'; g.font = '800 54px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SEASIDE RANGE', 256, 50);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.65), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 }));
    sg.position.set(hx, y0 + 3.22, G.z + 0.53); scene.add(sg);
    // the floating greens out on the water: a green disc on a float, a flag with its distance
    this.greens = [];
    const cx = G.x + (G.mats - 1) * G.gap / 2;
    G.greens.forEach((d, i) => {
      const r = 5 + i * 1.5, x = cx + (i % 2 ? 8 : -8), z = G.z + 0.6 + d;
      const grp = new THREE.Group();
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.5, 28), new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.6 }));
      const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.06, 28), new THREE.MeshStandardMaterial({ color: 0x3f9a3a, roughness: 0.9 }));
      top.position.y = 0.28; grp.add(fl, top);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0xf2efe6 })); pole.position.y = 1.55; grp.add(pole);
      const fc = document.createElement('canvas'); fc.width = 128; fc.height = 80; const f2 = fc.getContext('2d');
      f2.fillStyle = ['#e8323a', '#f2c12e', '#2a8aff', '#ffffff'][i]; f2.fillRect(0, 0, 128, 80); f2.fillStyle = i === 3 ? '#16171a' : '#ffffff'; f2.font = '800 48px Arial, sans-serif'; f2.textAlign = 'center'; f2.textBaseline = 'middle'; f2.fillText(String(d), 64, 42);
      const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.75), new THREE.MeshBasicMaterial({ map: ft, side: THREE.DoubleSide, color: 0xdddddd })); flag.position.set(0.6, 2.45, 0); grp.add(flag);
      grp.position.set(x, WATER_Y + 0.05, z); grp.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(grp);
      this.greens.push({ x, z, r, d, grp, y: WATER_Y + 0.33 });
    });
    this.ballGeo = new THREE.SphereGeometry(0.06, 10, 8); this.ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    this.club = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 5).translate(0, -0.55, 0), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.7, roughness: 0.3 }));
    this.club.visible = false; scene.add(this.club);
    for (const b of [{ x0: hx - 1.6, x1: hx + 1.6, z0: G.z - 0.6, z1: G.z + 0.2, h: y0 + 1.12 }, { x0: hx - 1.6, x1: hx + 1.6, z0: G.z - 2.2, z1: G.z - 2.05, h: y0 + 2.6 }]) { b.kind = 'solid'; b.isBox = true; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
    this.askAt = { x: hx, z: G.z + 1.4 }; this.staffAt = { x: hx, z: G.z - 1.3 };
  },
  isOpen() { const h = Time.hour; return h >= GOLF.open[0] && h < GOLF.open[1] && Weather.rain < 0.3; },
  rec() { return (Save.d.golf = Save.d.golf || { buckets: 0, best: 0, greens: 0 }); },
  atHut() { const A = this.askAt; return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 1.8; },
  matAt() { if (Player.vehicle || Player.state !== 'foot') return null; for (const m of this.mats) if (Math.hypot(Player.x - m.x, Player.z - m.z) < 1.1) return m; return null; },
  prompt(key) {
    if (this.swing) return null;
    if (this.atHut()) return this.isOpen() ? `${key('E')} A bucket of ${GOLF.balls} balls ($${GOLF.price})${this.balls ? ` · ${this.balls} left` : ''}` : 'Seaside Range: 8 till 8';
    const m = this.matAt();
    if (m && this.balls > 0) return `Hold ${key('E')} to swing, let go at the top · ${this.balls} ball${this.balls > 1 ? 's' : ''} left`;
    if (m) return 'A bucket of balls from the hut first';
    return null;
  },
  interact() {
    if (this.atHut()) {
      if (!this.isOpen()) { HUD.toast('The range is open 8 till 8'); return true; }
      if (!Money.pay(GOLF.price)) { HUD.toast('Not enough money'); return true; }
      this.balls += GOLF.balls; this.rec().buckets++; Save.write();
      Audio.cash && Audio.cash();
      HUD.toast(`A bucket of ${GOLF.balls} balls and a driver. Pick a mat`);
      HUD.hint('golf', 'On a mat: hold E, let go when the meter\'s at the top for a full shot. You hit where you\'re looking.');
      return true;
    }
    const m = this.matAt();
    if (m && this.balls > 0 && !this.swing) { this.swing = { m, t: 0, power: 0, phase: 'meter' }; return true; }
    return false;
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.mats) return;
    const near = Math.hypot(Player.x - (GOLF.x - 5.5), Player.z - GOLF.z) < 150;
    if (near && this.isOpen() && !this.staff) {
      const p = Peds.spawnAt(this.staffAt.x, this.staffAt.z, { state: 'stand', tag: 'golf', noMind: true, h: 0, look: fillLook({ shirt: '#1f5fb8', collar: true, pants: '#c9b896', jacket: false, hat: 'cap', hatCol: '#f2efe6', carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (p) { p.standH = 0; p.timer = 1e9; p.curious = false; this.staff = p; }
    } else if (this.staff && (!near || this.staff.removed)) { if (!this.staff.removed) this.staff.remove(); this.staff = null; }
    const S = this.swing, P = Player;
    if (S) {
      S.t += dt;
      const a = P.anim;
      if (S.phase === 'meter') {
        // holding E: the meter rises to the top and falls back
        const held = Input.keys.has('KeyE') || Input.state.enterPressed || (Input.held && Input.held.E);
        const u = (S.t * 0.9) % 2, pw = u < 1 ? u : 2 - u;
        S.power = pw;
        if (!HUD.el.mProg || HUD.el.mProg.hidden) HUD.mission('Seaside Range', 'Let go at the top');
        HUD.progress(pw);
        a.over = POSES.golfTop; a.overW = 0.3 + 0.7 * pw;
        P.h = CameraRig.yaw + Math.PI;
        this.clubTo(P, 0.3 + pw);
        if (!held && S.t > 0.12) { S.phase = 'hit'; S.t = 0; this.hit(S.m, S.power); }
      } else {
        a.over = S.t < 0.12 ? POSES.golfAddress : POSES.golfFinish; a.overW = clamp(1.6 - S.t, 0, 1);
        this.clubTo(P, S.t < 0.12 ? 0 : -1);
        if (S.t > 1.6) { this.swing = null; a.overW = 0; this.club.visible = false; HUD.progress(null); HUD.mission(null); }
      }
    }
    // the balls in the air
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const b = this.flying[i];
      const n = 4, h = dt / n;
      for (let k = 0; k < n && !b.done; k++) {
        const sp = Math.hypot(b.vx, b.vy, b.vz), drag = 0.006 * sp, lift = b.spin * 0.0028 * sp;
        b.vx -= b.vx * drag * h; b.vz -= b.vz * drag * h; b.vy += (-9.8 + lift - b.vy * drag) * h;
        b.spin *= 1 - 0.15 * h;
        b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
        const G = this.greens.find(g => Math.hypot(b.x - g.x, b.z - g.z) < g.r && b.y < g.y + 0.1 && b.vy < 0);
        if (G) { this.land(b, G); break; }
        const floor = b.z > SHORE_Z ? WATER_Y : groundHeight(b.x, b.z);
        if (b.y < floor + 0.05 && b.vy < 0) { this.land(b, null, b.z > SHORE_Z); break; }
      }
      b.mesh.position.set(b.x, b.y, b.z);
      if (b.done) { if ((b.fade -= dt) <= 0) { scene.remove(b.mesh); this.flying.splice(i, 1); } }
    }
  },
  clubTo(P, k) {
    const c = this.club; c.visible = true;
    c.position.set(P.x + Math.sin(P.h) * 0.25, P.y + 0.95, P.z + Math.cos(P.h) * 0.25);
    c.rotation.set(0, P.h, 0); c.rotateX(k > 0 ? -0.3 - k * 2.4 : k < 0 ? 2.2 : -0.35);
  },
  hit(m, power) {
    this.balls--;
    // a full swing at the top of the meter; past it or short of it, less (and a bit off line)
    const P = Player, q = 1 - Math.abs(1 - power) * 0.0, pw = clamp(power, 0.05, 1), yaw = CameraRig.yaw + Math.PI;
    const off = (1 - pw) > 0.15 ? rand(-0.08, 0.08) : rand(-0.025, 0.025);
    const speed = 22 + 46 * pw, la = 0.21, dir = yaw + off;
    const b = { x: m.x + Math.sin(P.h) * 0.4, y: m.y + 0.05, z: m.z + Math.cos(P.h) * 0.4, vx: Math.sin(dir) * Math.cos(la) * speed, vy: Math.sin(la) * speed, vz: Math.cos(dir) * Math.cos(la) * speed, spin: 50 * pw, sx: m.x, sz: m.z, done: false, fade: 3 };
    b.mesh = new THREE.Mesh(this.ballGeo, this.ballMat); b.mesh.castShadow = true; scene.add(b.mesh);
    this.flying.push(b);
    this.last = b;
    if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime; Audio.noise(t, 0.05, 0.25 * pw + 0.05, 'bandpass', 2600, 1.5); Audio.tone(t, 900, 0.06, 0.08, 'triangle', null, 0.001, 500); }
    void q;
  },
  land(b, G, wet) {
    b.done = true;
    const carry = Math.round(Math.hypot(b.x - b.sx, b.z - b.sz)), R = this.rec();
    if (G) { b.y = G.y; R.greens++; HUD.toast(`On the ${G.d}! ${carry} m`); if (Audio.ready) Audio.cash && Audio.cash(); }
    else if (wet) { FX.splash(b.x, WATER_Y, b.z, 0.4); b.mesh.visible = false; HUD.toast(`${carry} m, into the sea`); }
    else HUD.toast(`${carry} m`);
    if (carry > R.best && (G || wet)) { R.best = carry; HUD.toast(`${carry} m: your longest yet`); }
    Save.write();
  },
};
