// ============================================================
// V71: skydiving over Sandline beach. At the west end of the sand a drop zone, open 9 till 6 in fair weather: a
// tent with a counter, a windsock, and the landing target out on the sand (rings round a bull's-eye).
// E at the counter ($249): the kit and the briefing, and the climb in the helicopter (half an hour goes by), and
// you're sitting in its open door 1,500 m over the sea off the beach, with your instructor and the camera flyer.
// E: out you go. The freefall: belly to the earth at about 190 km/h, the wind roaring, the movement keys track you
// across the sky, the instructor and the camera flyer falling with you; the altimeter on the screen. Space pulls
// the ripcord (at 1,000 m the instructor signals; at 220 m the reserve's automatic opener does it for you). Under
// the canopy: steer for the target with the movement keys, the wind drifting you; hold Space to flare just before
// the sand and you touch down on your feet. How close you landed is scored, and your jump video is waiting at the
// counter ($60). Every jump is counted, and the closest landing kept.
// ============================================================
const SKY = {
  hut: { x: 26, z: BEACH_Z0 + 3.5 },
  target: { x: 74, z: BEACH_Z0 + 8.5, r: 7 },
  open: [9, 18], price: 249, video: 60,
  alt: 1500, signal: 1000, aad: 220, term: 54,
  // the helicopter waits upwind of the target, out over the water
  heli: { dx: -260, dz: 360 },
  wind: { x: 1.1, z: -0.7 },
};
POSES.skyArch = mkPose({ bodyPitch: 1.35, nX: -0.9, aFl0: -1.45, aAb0: 1.15, eFl0: -1.3, aFl1: -1.45, aAb1: 1.15, eFl1: -1.3, lFl0: 0.1, lAb0: 0.25, kFl0: 1.0, lFl1: 0.1, lAb1: 0.25, kFl1: 1.0 });
POSES.skyDoor = mkPose({ ground: 0, hipY: 0.05, bodyPitch: -0.05, lFl0: -1.35, kFl0: 1.2, lFl1: -1.35, kFl1: 1.2, aFl0: -0.3, aAb0: 0.4, eFl0: -0.3, aFl1: -0.3, aAb1: 0.4, eFl1: -0.3, nX: 0.35 });
POSES.skyHang = mkPose({ aFl0: -2.6, aAb0: 0.4, eFl0: -0.5, aFl1: -2.6, aAb1: 0.4, eFl1: -0.5, lFl0: -0.25, lFl1: -0.2, kFl0: 0.25, kFl1: 0.2 });
POSES.skyFlare = mkPose({ aFl0: -0.9, aAb0: 0.35, eFl0: -0.2, aFl1: -0.9, aAb1: 0.35, eFl1: -0.2, lFl0: -0.6, lFl1: -0.6, kFl0: 0.4, kFl1: 0.4 });

const Skydive = {
  built: false, run: null, staff: null, said: 0,
  isOpen() { const h = Time.hour; return h >= SKY.open[0] && h < SKY.open[1] && Weather.rain < 0.2; },
  rec() { return (Save.d.sky = Save.d.sky || { jumps: 0, best: null, videos: 0, pending: false }); },
  // ---------- the drop zone ----------
  init() {
    const H = SKY.hut, T = SKY.target, y0 = groundHeight(H.x, H.z);
    const B = new PBRBuilder();
    const white = _c('#f2efe6'), blue = _c('#1f5fb8'), orange = _c('#f07a1a'), steel = _c('#a8adb4'), wood = _c('#b8956a'), rm = RM.fabric;
    // the tent: four poles, a peaked white roof with a blue edge, a counter, a packing table, rigs on a rack
    for (const sx of [-3, 3]) for (const sz of [-2.5, 2.5]) B.box(H.x + sx - 0.06, H.x + sx + 0.06, y0, y0 + 2.5, H.z + sz - 0.06, H.z + sz + 0.06, steel, RM.metal);
    B.quadOut([H.x - 3.2, y0 + 2.5, H.z - 2.7], [H.x + 3.2, y0 + 2.5, H.z - 2.7], [H.x + 3.2, y0 + 3.4, H.z], [H.x - 3.2, y0 + 3.4, H.z], white, rm, [0, 1, -1]);
    B.quadOut([H.x - 3.2, y0 + 3.4, H.z], [H.x + 3.2, y0 + 3.4, H.z], [H.x + 3.2, y0 + 2.5, H.z + 2.7], [H.x - 3.2, y0 + 2.5, H.z + 2.7], white, rm, [0, 1, 1]);
    for (const sz of [-2.7, 2.7]) B.box(H.x - 3.2, H.x + 3.2, y0 + 2.3, y0 + 2.5, H.z + sz - 0.03, H.z + sz + 0.03, blue, rm);
    B.box(H.x - 2.2, H.x + 2.2, y0, y0 + 1.05, H.z + 1.5, H.z + 2.1, blue, RM.paint);
    B.box(H.x - 2.3, H.x + 2.3, y0 + 1.05, y0 + 1.12, H.z + 1.4, H.z + 2.2, white, RM.plastic);
    B.box(H.x - 2.8, H.x - 0.6, y0, y0 + 0.85, H.z - 2.0, H.z - 0.9, wood, RM.wood);
    for (let k = 0; k < 4; k++) B.box(H.x + 0.6 + k * 0.55, H.x + 1.0 + k * 0.55, y0 + 0.9, y0 + 1.6, H.z - 2.3, H.z - 2.05, [orange, blue, _c('#16171a'), orange][k], rm);
    B.box(H.x + 0.4, H.x + 2.8, y0 + 1.62, y0 + 1.66, H.z - 2.35, H.z - 2.25, steel, RM.metal);
    // the sign over the counter
    B.box(H.x - 2.0, H.x + 2.0, y0 + 2.55, y0 + 3.2, H.z + 2.65, H.z + 2.72, blue, RM.paint);
    // the windsock: a pole, and the sock on a ring at the top (swung by the wind in update)
    const wx = T.x + 12, wz = T.z - 4.5;
    B.cyl(wx, wz, 0.05, 0.05, groundHeight(wx, wz), groundHeight(wx, wz) + 6, steel, RM.metal, 6);
    const mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'skydz' }));
    mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    const sockG = new THREE.ConeGeometry(0.32, 2.0, 12, 1, true).rotateZ(-Math.PI / 2).translate(1.0, 0, 0);
    const sc = sockG.attributes.position, cols = [];
    for (let i = 0; i < sc.count; i++) { const band = Math.floor(sc.getX(i) / 0.4) % 2; cols.push(...(band ? [0.95, 0.95, 0.92] : [0.95, 0.35, 0.08])); }
    sockG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.sock = new THREE.Mesh(sockG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
    this.sock.position.set(wx, groundHeight(wx, wz) + 5.8, wz); this.sock.castShadow = true; scene.add(this.sock);
    // the sign's words
    const c = document.createElement('canvas'); c.width = 512; c.height = 84;
    const g = c.getContext('2d'); g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, 512, 84); g.fillStyle = '#f2efe6'; g.font = '700 50px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SKYDIVE SANDLINE', 256, 45);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 0.62), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 }));
    sign.position.set(H.x, y0 + 2.875, H.z + 2.73); scene.add(sign);
    // the landing target on the sand: rings round a bull's-eye, following the slope of the beach
    const tg = new THREE.CircleGeometry(T.r, 48).rotateX(-Math.PI / 2), tp = tg.attributes.position;
    for (let i = 0; i < tp.count; i++) tp.setY(i, groundHeight(T.x + tp.getX(i), T.z + tp.getZ(i)) + 0.04);
    tg.computeVertexNormals();
    const tc = document.createElement('canvas'); tc.width = tc.height = 256;
    const t2 = tc.getContext('2d');
    for (let k = 0; k < 7; k++) { t2.fillStyle = k % 2 ? '#f2efe6' : '#f07a1a'; t2.beginPath(); t2.arc(128, 128, 128 - k * 18, 0, TAU); t2.fill(); }
    t2.fillStyle = '#f2efe6'; t2.fillRect(122, 20, 12, 216); t2.fillRect(20, 122, 216, 12);
    const ttex = new THREE.CanvasTexture(tc); ttex.colorSpace = THREE.SRGBColorSpace;
    const tm = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: ttex, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }));
    tm.position.set(T.x, 0, T.z); tm.receiveShadow = true; scene.add(tm);
    this.targetMesh = tm;
    // (solid: the counter, the packing table)
    for (const b of [{ x0: H.x - 2.2, x1: H.x + 2.2, z0: H.z + 1.5, z1: H.z + 2.1, h: y0 + 1.12, kind: 'solid' }, { x0: H.x - 2.8, x1: H.x - 0.6, z0: H.z - 2.0, z1: H.z - 0.9, h: y0 + 0.85, kind: 'solid' }]) { b.isBox = true; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
    this.staffAt = { x: H.x, z: H.z + 0.9 };
    this.askAt = { x: H.x, z: H.z + 3.3 };
  },
  atCounter() { const A = this.askAt; return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 2.3; },
  prompt(key) {
    if ((this.run && this.run.phase !== 'down') || !this.atCounter()) return null;
    const R = this.rec();
    if (!this.isOpen()) return `Skydive Sandline: jumps 9 till 6, in fair weather`;
    if (R.pending) return `${key('E')} Your jump video ($${SKY.video})  ·  ${key('T')} No thanks`;
    return `${key('E')} Make a skydive: the helicopter to 1,500 m ($${SKY.price})`;
  },
  interact() {
    if ((this.run && this.run.phase !== 'down') || !this.atCounter()) return false;
    const R = this.rec();
    if (!this.isOpen()) { HUD.toast('Closed: jumps from 9 till 6, when the weather\'s fair'); return true; }
    if (R.pending) {
      if (!Money.pay(SKY.video)) { HUD.toast('Not enough money for the video'); return true; }
      R.pending = false; R.videos++; Save.write();
      Audio.cash && Audio.cash();
      HUD.toast('Your jump video: out of the door, the freefall, the canopy and the landing, with music. Yours to keep');
      return true;
    }
    if (Police.heatLevel > 0) { HUD.toast('Not with the police after you'); return true; }
    if (!Money.pay(SKY.price)) { HUD.toast(`Not enough money: a jump is $${SKY.price}`); return true; }
    Audio.cash && Audio.cash();
    if (this.run) this.cleanup();
    this.board();
    return true;
  },
  tryNo(key) { if (key === 'KeyT' && this.atCounter() && this.rec().pending) { this.rec().pending = false; Save.write(); HUD.toast('No video this time'); return true; } return false; },
  // ---------- up in the helicopter ----------
  board() {
    const T = SKY.target, hx = T.x + SKY.heli.dx, hz = T.z + SKY.heli.dz, alt = groundHeight(T.x, T.z) + SKY.alt;
    const R = this.run = { phase: 'door', x: hx, z: hz, alt, t: 0, peds: [], canopies: [], v: null, best: null };
    const h = Math.atan2(T.x - hx, T.z - hz);
    const v = Vehicles.spawn('privheli', hx, hz, h, {});
    v.missionCar = true; v.locked = true; v.y = alt; v.onGround = false; v.spool = 1; v.driver = 'npc'; v.skyHeli = true;
    R.v = v; R.h = h;
    // the door: on the right side, you sitting in it with your legs out
    // (the cabin floor is 0.75 m over the skids; the door's at the cabin's right side, a little ahead of the mast)
    const side = h - Math.PI / 2, dx = Math.sin(side), dz = Math.cos(side);
    const [sx, sz] = v.local(-0.95, 0.35), fy = alt + 0.76;
    R.door = { x: sx, z: sz, h: side, dx, dz };
    // the instructor and the camera flyer, crouched in the cabin beside you
    const look = (i) => fillLook({ seed: 4400 + i * 31, shirt: i ? '#16171a' : '#f07a1a', pants: '#1d2433', jacket: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1, fem: i === 1 });
    for (let i = 0; i < 2; i++) {
      const [px, pz] = v.local(i ? 0.25 : -0.35, i ? -0.45 : 1.35);
      const p = Peds.spawnAt(px, pz, { state: 'sky', tag: 'sky', noMind: true, h: side, look: look(i) });
      if (!p) continue;
      p.sky = { role: i ? 'cam' : 'ins', off: i ? { r: 4.2, a: 1.6, up: 0.6 } : { r: 2.6, a: -1.3, up: 0 }, y: fy, out: false, chute: null };
      p.fixY = fy; p.y = fy; p.keepOver = true; p.curious = false; p.noSep = true;
      p.anim.over = POSES.skyDoor; p.anim.overW = 1;
      R.peds.push(p);
    }
    const A = Acts.start({ name: 'Skydive', smooth: true, cutIn: true, steps: [{
      label: 'In the door', dur: 1e9, x: sx, z: sz, h: side, y: fy, cam: side + 0.6, pitch: 0.3,
      enter: () => { Time.addHours(0.5); HUD.toast('The kit, the briefing and the climb: half an hour later you\'re at 1,500 metres'); HUD.say('Instructor', 'Sit in the door, feet out. When you\'re ready, go. Arch!', 4.5); },
      drive: (a) => { a.over = POSES.skyDoor; a.overW = 1; return 0; },
      prompt: (key) => `1,500 m over Sandline beach. ${key('E')} Jump`,
    }], done: () => this.jump() });
    if (!A) { this.cleanup(); return; }
  },
  // ---------- out of the door ----------
  jump() {
    const R = this.run, P = Player;
    if (!R) return;
    R.phase = 'free'; R.t = 0; R.pulled = false; R.signal = false;
    P.state = 'foot'; P.onGround = false; P.freefall = true; P.chuteOK = false;
    P.y = R.alt + 0.5; P.vx = R.door.dx * 2.2; P.vz = R.door.dz * 2.2; P.vy = 0;
    P.h = R.h;
    CameraRig.yaw = R.h; CameraRig.pitch = 0.6;
    for (const p of R.peds) { p.sky.out = true; p.sky.vy = 0; p.sky.drift = rand(-0.6, 0.6); }
    HUD.hint('skyfree', 'The movement keys move you across the sky. Space pulls the ripcord: the instructor signals at 1,000 m.');
    Audio.hit && Audio.hit(0.25, P.x, P.z);
  },
  pull() {
    const R = this.run, P = Player;
    if (!R || R.pulled) return;
    R.pulled = true; R.phase = 'canopy'; R.pullAlt = P.y - groundHeight(P.x, P.z);
    P.freefall = false; P.chuteOK = true; P.skyChute = true;
    // (a sport canopy: the square ram-air wing, not the round one out of the aircraft)
    if (!this.ram) { this.ram = makeRamAir(['#f07a1a', '#f2efe6', '#1f5fb8']); this.ram.visible = false; scene.add(this.ram); }
    if (Chute.g !== this.ram) { this.roundG = Chute.g; Chute.g = this.ram; }
    Chute.open(P);
    HUD.hint('skycanopy', 'Steer for the target with the movement keys. Hold Space to flare just before the sand.');
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.sock) return;
    // the windsock: into the wind, filling as it blows
    const w = SKY.wind, wa = Math.atan2(-w.z, w.x);
    this.sock.rotation.set(0, wa + Math.sin(Game.time * 1.3) * 0.12, -0.18 + Math.sin(Game.time * 2.1) * 0.05);
    // the person at the counter, while it's open and you're near
    const H = SKY.hut, near = Math.hypot(Player.x - H.x, Player.z - H.z) < 200;
    if (near && this.isOpen() && !this.staff) {
      const p = Peds.spawnAt(this.staffAt.x, this.staffAt.z, { state: 'stand', tag: 'skystaff', noMind: true, h: 0, look: fillLook({ shirt: '#1f5fb8', pants: '#2a2c30', jacket: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (p) { p.standH = 0; p.timer = 1e9; p.curious = false; this.staff = p; }
    } else if (this.staff && (!near || !this.isOpen() || this.staff.removed)) { if (!this.staff.removed) this.staff.remove(); this.staff = null; }
    this.windTick();
    const R = this.run;
    if (!R) { this.camOn = false; return; }
    R.t += dt;
    const P = Player;
    // (the helicopter holds its hover over the sea until you're well away, then goes home)
    if (R.v && !R.v.removed) {
      const v = R.v;
      if (R.phase === 'door' || R.t < 6) { v.x = R.x; v.z = R.z; v.y = R.alt; v.vx = v.vz = v.vy = 0; v.h = R.h; v.spool = 1; v.onGround = false; }
      else { v.removed || v.remove(); R.v = null; }
    }
    if (R.phase === 'door') { if (!Acts.cur) { if (P.state === 'foot' && !P.freefall) this.cleanup(); } return; }
    const agl = P.y - groundHeight(P.x, P.z);
    if (R.phase === 'free') {
      if (P.state !== 'foot' || P.onGround) { this.land(); return; }
      // the instructor's signal, the ripcord, the automatic opener
      if (!R.signal && agl < SKY.signal) { R.signal = true; HUD.say('Instructor', 'Pull! (Space)', 3); }
      if (Input.state.jumpPressed && agl < SKY.alt - 60) this.pull();
      else if (agl < SKY.aad) { this.pull(); HUD.toast('Your reserve\'s automatic opener fired it for you'); }
      P.anim.over = POSES.skyArch; P.anim.overW = 1;
      // the wind roaring
      this.windLevel = clamp(-P.vy / SKY.term, 0, 1);
      HUD.objective && HUD.objective(`Altitude ${Math.round(agl).toLocaleString()} m · ${Math.round(Math.hypot(P.vx, P.vy, P.vz) * 3.6)} km/h`);
    } else if (R.phase === 'canopy') {
      if (!P.chute || P.onGround) { this.land(); return; }
      // flaring: both toggles down just before the ground
      const flare = Input.state.handbrake;
      // (the sink rate wanted; gravity keeps pulling against the canopy's drag, hence the GRAV / 3.5)
      P.skyVy = (flare ? (agl < 8 ? -1.2 : -3.0) : agl > 120 ? -7.5 : -4.6) + GRAV / 3.5;
      P.skyFlare = flare;
      P.anim.over = flare ? POSES.skyFlare : POSES.skyHang; P.anim.overW = 1;
      this.windLevel = 0.15;
      const T = SKY.target, td = Math.hypot(P.x - T.x, P.z - T.z);
      HUD.objective && HUD.objective(`Altitude ${Math.round(agl)} m · the target ${Math.round(td)} m away`);
      R.lastVy = P.vy;
    }
    // the others: falling with you, then under their own canopies
    for (const p of R.peds) this.flyer(p, dt, R);
  },
  // the instructor and the camera flyer, around you in the sky
  flyer(p, dt, R) {
    const s = p.sky, P = Player;
    if (!s || !s.out || p.removed) return;
    const a = p.anim;
    if (!s.chute) {
      // holding station on you: the instructor beside, the camera flyer out in front, a little above
      // (held relative to you, easing into place: they fall as fast as you do)
      const ang = CameraRig.yaw + s.off.a;
      if (s.rx === undefined) { s.rx = p.x - P.x; s.rz = p.z - P.z; s.ry = s.y - P.y; }
      s.rx = damp(s.rx, Math.sin(ang) * s.off.r, 1.2, dt); s.rz = damp(s.rz, Math.cos(ang) * s.off.r, 1.2, dt);
      s.ry = damp(s.ry, s.off.up + Math.sin(Game.time * 0.9 + s.drift) * 0.4, 1.5, dt);
      if (R.phase === 'free') { p.x = P.x + s.rx; p.z = P.z + s.rz; s.y = P.y + s.ry; } else s.y -= SKY.term * dt;
      p.wantH = s.role === 'cam' ? Math.atan2(P.x - p.x, P.z - p.z) : P.h;
      a.over = POSES.skyArch; a.overW = 1;
      // (they open a little after you, or at 900 m)
      const agl = s.y - groundHeight(p.x, p.z);
      if ((R.phase === 'canopy' && R.t > 0) || agl < 900) {
        if (R.phase === 'canopy' || agl < 900) { s.chute = makeRamAir(s.role === 'cam' ? ['#16171a', '#e8c43a', '#16171a'] : ['#c8302a', '#f2efe6', '#c8302a']); scene.add(s.chute); s.chT = 0; s.vy = -5; }
      }
    } else {
      // under canopy: down to the target ahead of you
      s.chT += dt;
      const T = SKY.target, dx = T.x - p.x + (s.role === 'cam' ? 6 : -5), dz = T.z - p.z, dl = Math.hypot(dx, dz) || 1;
      const agl = s.y - groundHeight(p.x, p.z);
      if (agl > 0.05) {
        p.x += (dx / dl * Math.min(6, dl * 0.2) + SKY.wind.x) * dt; p.z += (dz / dl * Math.min(6, dl * 0.2) + SKY.wind.z) * dt;
        s.y -= (agl > 120 ? 7.8 : 4.5) * dt;
        p.wantH = Math.atan2(dx, dz);
        a.over = POSES.skyHang; a.overW = 1;
      } else {
        s.y = groundHeight(p.x, p.z);
        if (s.chute) { scene.remove(s.chute); s.chute = null; s.landed = true; }
        a.overW = 0; p.state = 'stand'; p.standH = Math.atan2(P.x - p.x, P.z - p.z); p.timer = 1e9; p.fixY = undefined;
        return;
      }
      if (s.chute) {
        const k = Math.min(1, s.chT * 2.5);
        s.chute.position.set(p.x, s.y, p.z); s.chute.rotation.set(Math.sin(s.chT * 0.9) * 0.05, p.h, 0); s.chute.scale.setScalar(0.3 + 0.7 * k);
      }
    }
    p.fixY = s.y; p.y = s.y;
  },
  // ---------- down ----------
  land() {
    const R = this.run, P = Player;
    if (!R) return;
    const T = SKY.target, d = Math.hypot(P.x - T.x, P.z - T.z), wet = P.y < WATER_Y + 0.2 || P.z > SHORE_Z + 1;
    const soft = R.phase === 'canopy' && (R.lastVy === undefined || R.lastVy > -3.2);
    P.freefall = false; P.skyChute = false; P.skyVy = undefined; P.skyFlare = false; P.anim.overW = 0;
    this.restoreChute();
    this.windLevel = 0;
    HUD.objective && HUD.objective('');
    const S = this.rec();
    S.jumps++;
    if (!wet && (S.best === null || d < S.best)) S.best = +d.toFixed(1);
    S.pending = true;
    Save.write();
    const where = wet ? 'In the sea, short of the beach: you swim in' : d < 1.5 ? `Dead centre: ${d.toFixed(1)} m from the bull's-eye` : d < SKY.target.r ? `On the target, ${d.toFixed(1)} m from the centre` : `${Math.round(d)} m from the target`;
    HUD.big && HUD.big(where, soft ? 'A soft landing, on your feet' : R.phase === 'canopy' ? 'A bit of a thump: flare a moment before the sand' : '', soft ? 'ok' : '');
    HUD.say('Instructor', wet ? 'Well, you\'ll remember that one.' : soft ? 'Beautiful! How was that?' : 'Down safe. Flare a little earlier next time.', 4);
    HUD.toast(`Jump ${S.jumps}${S.best !== null ? ` · your closest landing: ${S.best} m` : ''}. Your video's at the counter`);
    R.phase = 'down';
    // (the others land beside you and walk back; tidied away once you've gone)
    Game.later(40, () => { if (this.run === R) this.cleanup(); });
  },
  cleanup() {
    const R = this.run;
    if (!R) return;
    for (const p of R.peds) { if (p.sky && p.sky.chute) scene.remove(p.sky.chute); if (!p.removed) p.remove(); }
    if (R.v && !R.v.removed) R.v.remove();
    if (Player.freefall || Player.skyChute) { Player.freefall = false; Player.skyChute = false; Player.skyVy = undefined; }
    if (Player.chute && Chute.g === this.ram) Chute.close(Player);
    this.restoreChute();
    this.windLevel = 0;
    this.run = null;
  },
  restoreChute() { if (this.ram && Chute.g === this.ram) { this.ram.visible = false; Chute.g = this.roundG || null; } },
  // the wind past your ears: loud in freefall, a breath under the canopy
  windTick() {
    if (!Audio.ready || !Audio.ctx) return;
    const c = Audio.ctx, t = c.currentTime;
    if (!this.wb) {
      const g = c.createGain(); g.gain.value = 0; g.connect(Audio.sfx);
      const s = c.createBufferSource(); s.buffer = Audio.noiseBuf; s.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.5;
      s.connect(bp); bp.connect(g); s.start(t);
      this.wb = { g, bp };
    }
    const L = Game.state === 'play' ? (this.windLevel || 0) : 0;
    this.wb.g.gain.setTargetAtTime(L * 0.5, t, 0.2);
    this.wb.bp.frequency.setTargetAtTime(500 + L * 900 + Math.sin(t * 1.7) * 120, t, 0.3);
  },
  // the camera in freefall: above and behind you, looking down past you at the ground
  camera(dt) {
    const R = this.run;
    if (!R || R.phase !== 'free') return false;
    const P = Player, c = camera.position;
    CameraRig.yaw -= Input.mdx * 0.0026 * Save.d.settings.sens; Input.mdx = 0; Input.mdy = 0;
    const yaw = CameraRig.yaw, back = 7.5, up = 4.2;
    const ex = P.x - Math.sin(yaw) * back, ez = P.z - Math.cos(yaw) * back, ey = P.y + up;
    const k = 1 - Math.exp(-8 * dt);
    if (!this.camOn) { c.set(ex, ey, ez); this.camOn = true; } else { c.x += (ex - c.x) * k; c.y = ey; c.z += (ez - c.z) * k; }
    camera.lookAt(P.x + Math.sin(yaw) * 6, P.y - 6, P.z + Math.cos(yaw) * 6);
    CameraRig.tx = P.x; CameraRig.ty = P.y + 1.4; CameraRig.tz = P.z;
    return true;
  },
};

// ---------- the bungee tower: a 50 m jump off a steel tower on the sand, onto a cord, over an airbag ----------
// E at the booth at its foot ($89): the harness and the cord at your ankles, the lift up, and you're standing on
// the edge of the platform looking down at the sand. E: you dive. The cord catches you head down a few metres
// over the airbag and throws you back up, three or four times, then they lower you onto the airbag. Counted.
const BUNGEE = { x: 116, z: BEACH_Z0 + 7, h: 50, cord: 26, price: 89, k: 2.0, open: [10, 19] };
POSES.bungeeDive = mkPose({ bodyPitch: 1.4, nX: -0.6, aFl0: -2.9, aAb0: 0.25, eFl0: -0.1, aFl1: -2.9, aAb1: 0.25, eFl1: -0.1, lFl0: 0.05, lFl1: 0.05 });
POSES.bungeeHang = mkPose({ bodyPitch: 2.9, nX: -0.4, aFl0: -2.6, aAb0: 0.6, eFl0: -0.2, aFl1: -2.6, aAb1: 0.6, eFl1: -0.2, lFl0: 0.1, lAb0: 0.08, lFl1: 0.1, lAb1: 0.08 });
POSES.bungeeEdge = mkPose({ aFl0: -0.6, aAb0: 0.9, eFl0: -0.3, aFl1: -0.6, aAb1: 0.9, eFl1: -0.3, kFl0: 0.12, kFl1: 0.12, nX: 0.45 });
const Bungee = {
  init() {
    const T = BUNGEE, y0 = groundHeight(T.x, T.z), top = y0 + T.h, B = new PBRBuilder();
    const red = _c('#c8302a'), white = _c('#f2efe6'), steel = _c('#8a8f96'), yellow = _c('#f2c12e'), blue = _c('#1f5fb8');
    // the tower: four legs, cross braces every 5 m, a ladder of a lift on one side
    const w = 2.2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(T.x + sx * w - 0.18, T.x + sx * w + 0.18, y0, top, T.z - 6 + sz * w - 0.18, T.z - 6 + sz * w + 0.18, red, RM.metal);
    for (let y = y0 + 4; y < top; y += 5) {
      for (const sz of [-1, 1]) B.box(T.x - w, T.x + w, y - 0.1, y + 0.1, T.z - 6 + sz * w - 0.08, T.z - 6 + sz * w + 0.08, white, RM.metal);
      for (const sx of [-1, 1]) B.box(T.x + sx * w - 0.08, T.x + sx * w + 0.08, y - 0.1, y + 0.1, T.z - 6 - w, T.z - 6 + w, white, RM.metal);
    }
    // the platform at the top, sticking out over the airbag, with a rail on three sides and a gate at the end
    B.box(T.x - 1.3, T.x + 1.3, top - 0.25, top, T.z - 6 - w, T.z + 0.6, steel, RM.metal);
    for (const sx of [-1, 1]) B.box(T.x + sx * 1.25 - 0.04, T.x + sx * 1.25 + 0.04, top, top + 1.1, T.z - 6 - w, T.z + 0.6, yellow, RM.metal);
    B.box(T.x - 1.3, T.x + 1.3, top + 1.05, top + 1.12, T.z - 6 - w - 0.04, T.z - 6 - w + 0.04, yellow, RM.metal);
    // the lift cage up the side
    B.box(T.x + w + 0.2, T.x + w + 1.6, y0, y0 + 2.4, T.z - 7.2, T.z - 4.8, steel, RM.metal);
    // the airbag on the sand under the platform
    B.box(T.x - 4, T.x + 4, y0, y0 + 1.6, T.z - 3.5, T.z + 4.5, blue, RM.fabric);
    B.box(T.x - 3.6, T.x + 3.6, y0 + 1.6, y0 + 1.7, T.z - 3.1, T.z + 4.1, yellow, RM.fabric);
    // the booth
    B.box(T.x - 6.5, T.x - 4.5, y0, y0 + 1.05, T.z - 9.5, T.z - 8.5, red, RM.paint);
    B.box(T.x - 6.6, T.x - 4.4, y0 + 2.5, y0 + 2.6, T.z - 10.6, T.z - 8.2, white, RM.fabric);
    for (const sx of [-6.5, -4.5]) for (const sz of [-10.5, -8.4]) B.box(T.x + sx - 0.05, T.x + sx + 0.05, y0, y0 + 2.5, T.z + sz - 0.05, T.z + sz + 0.05, steel, RM.metal);
    const mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'bungee' }));
    mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    // the cord: a line from the end of the platform to your ankles while you're on it
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -1, 0], 3));
    this.cord = new THREE.Line(cg, new THREE.LineBasicMaterial({ color: 0x2a2a2a })); this.cord.visible = false; this.cord.frustumCulled = false; scene.add(this.cord);
    // the sign
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#c8302a'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#f2efe6'; g.font = '800 58px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BUNGEE 50 M', 256, 52);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    for (const sd of [-1, 1]) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 }));
      s.position.set(T.x, top - 2.5, T.z - 6 + sd * (w + 0.25)); s.rotation.y = sd > 0 ? 0 : Math.PI; scene.add(s);
    }
    for (const b of [{ x0: T.x - 4, x1: T.x + 4, z0: T.z - 3.5, z1: T.z + 4.5, h: y0 + 1.7 }, { x0: T.x - 2.4, x1: T.x + 2.4, z0: T.z - 8.4, z1: T.z - 3.6, h: top }, { x0: T.x - 6.5, x1: T.x - 4.5, z0: T.z - 9.5, z1: T.z - 8.5, h: y0 + 1.05 }]) { b.kind = 'solid'; b.isBox = true; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
    this.y0 = y0; this.top = top;
    this.askAt = { x: T.x - 5.5, z: T.z - 7.4 };
    this.anchor = { x: T.x, y: top + 0.2, z: T.z + 0.4 };
  },
  isOpen() { const h = Time.hour; return h >= BUNGEE.open[0] && h < BUNGEE.open[1] && Weather.rain < 0.3; },
  atBooth() { const A = this.askAt; return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 2.2; },
  prompt(key) {
    if (!this.atBooth()) return null;
    if (!this.isOpen()) return 'Bungee: jumps 10 till 7, in fair weather';
    return `${key('E')} A bungee jump from 50 m ($${BUNGEE.price})`;
  },
  interact() {
    if (!this.atBooth()) return false;
    if (!this.isOpen()) { HUD.toast('Closed: jumps from 10 till 7'); return true; }
    if (Police.heatLevel > 0) { HUD.toast('Not with the police after you'); return true; }
    if (!Money.pay(BUNGEE.price)) { HUD.toast(`Not enough money: a jump is $${BUNGEE.price}`); return true; }
    Audio.cash && Audio.cash();
    this.start();
    return true;
  },
  start() {
    const T = BUNGEE, A = this.anchor, ex = A.x, ez = A.z - 0.25;
    const J = this.j = { y: this.top, vy: 0, t: 0, bounces: 0, last: 0, low: 1e9, rest: false };
    const lowY = this.y0 + 1.7;
    Acts.start({ name: 'Bungee', smooth: true, cutIn: true, end: { x: T.x + 5.5, z: T.z + 1, h: -Math.PI / 2 }, steps: [
      { label: 'On the edge', dur: 1e9, x: ex, z: ez, h: 0, y: this.top, cam: Math.PI + 0.35, pitch: 1.05, skipTo: 1,
        enter: () => { this.cord.visible = true; HUD.toast('The harness, the cord round your ankles, the lift up: 50 metres'); HUD.say('Jump master', 'Toes over the edge. Arms out. Three, two, one...', 4); },
        drive: (a) => { a.over = POSES.bungeeEdge; a.overW = 1; this.cordTo(ex, this.top + 0.1, ez); return 0; },
        prompt: (key) => `50 m above the sand. ${key('E')} Jump` },
      { label: 'Bungee!', dur: 1e9, noSkip: () => true, prompt: () => null, drive: (a, dt) => this.fall(a, dt, ex, ez, lowY) },
      { label: 'Lowered down', dur: 6.5, noSkip: () => true, prompt: () => 'Being lowered onto the airbag', drive: (a, dt) => { J.y = Math.max(lowY + 0.1, J.y - dt * 4); Player.y = J.y; a.over = POSES.bungeeHang; a.overW = 1; this.cordTo(ex, J.y + 0.9, ez); return 0; } },
    ], done: () => this.done(), cancel: () => { this.cord.visible = false; this.j = null; } });
  },
  // the fall: free, then the cord stretching (a spring with some give), back up, again, until it settles
  fall(a, dt, x, z, lowY) {
    const J = this.j, A = this.anchor, L = A.y - BUNGEE.cord;
    J.t += dt;
    const n = 4, h = dt / n;
    for (let i = 0; i < n; i++) {
      let acc = -GRAV;
      const st = L - J.y;
      if (st > 0) acc += BUNGEE.k * st - 0.55 * J.vy;
      J.vy += acc * h; J.y += J.vy * h;
    }
    if (J.vy > 0 && J.last <= 0 && J.t > 1) J.bounces++;
    J.last = J.vy;
    J.low = Math.min(J.low, J.y);
    Player.y = Math.max(lowY, J.y);
    a.over = J.t < 1.0 ? POSES.bungeeDive : POSES.bungeeHang; a.overW = 1;
    Skydive.windLevel = clamp(-J.vy / 25, 0, 1) * 0.8;
    this.cordTo(x, Player.y + 0.9, z);
    if (J.t > 1.2 && J.t < 1.4 && !J.screamed) { J.screamed = true; }
    // (settled: on to being lowered)
    if (J.t > 6 && Math.abs(J.vy) < 1.2 && Math.abs(J.y - (L - GRAV / BUNGEE.k)) < 2) { Skydive.windLevel = 0; Acts.cur.endAt = 0; }
    return 0;
  },
  cordTo(x, y, z) {
    const p = this.cord.geometry.attributes.position, A = this.anchor;
    p.setXYZ(0, A.x, A.y, A.z); p.setXYZ(1, x, y, z); p.needsUpdate = true;
  },
  done() {
    this.cord.visible = false;
    const S = Skydive.rec();
    S.bungee = (S.bungee || 0) + 1;
    Save.write();
    const J = this.j;
    HUD.big && HUD.big('You jumped!', `50 m, ${J ? Math.round(this.top - J.low) : 45} m of it falling`, 'ok');
    HUD.say('Jump master', pick(['How was that?', 'Your face on the way down!', 'Again?']), 3.5);
    this.j = null;
  },
};

// a ram-air canopy: nine cells in an arc, the lines down to the jumper's shoulders (origin at the jumper's feet,
// flying toward +z)
function makeRamAir(cols) {
  const g = new THREE.Group(), n = 9, span = 8.4, chord = 2.9, R = 13, H = 6.6, cw = span / n;
  const mats = cols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
  const box = new THREE.BoxGeometry(cw * 1.02, 0.42, chord);
  const lp = [];
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * (cw / R), m = new THREE.Mesh(box, mats[i % mats.length]);
    m.position.set(Math.sin(a) * R, H + (Math.cos(a) - 1) * R, 0); m.rotation.z = -a; m.castShadow = true;
    g.add(m);
    if (i % 2 === 0) for (const z of [chord * 0.4, -chord * 0.35]) lp.push(m.position.x, m.position.y - 0.21, z, i < n / 2 ? -0.22 : 0.22, 1.55, 0);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0.7 })));
  return g;
}
