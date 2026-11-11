// ============================================================
// V77: surfing at the Point, Sandline beach. Out past the shallows between the volleyball court and the jet ski
// hut the swell comes in in sets: a wave every few seconds, rising as it nears the beach and breaking from its
// west end, the white water peeling along it. Locals sit out the back on their boards and ride the good ones.
// The surf shack on the sand ($25) lends you a board for the session. You: paddle out (lying on the board, the
// movement keys; Shift harder), turn for the beach as a wave comes up behind you and paddle with it (W), and when
// it lifts you, Space pops you up. Then you're riding: W runs you along the shoulder ahead of the white water, S
// stalls so the curl catches you up (the closer to it the better), A and D take you up and down the face, until it runs out by the beach or the
// white water gets you. Each ride is scored (time on your feet, how far, how close to the curl); your best is kept.
// E hands the board back. Open 7 till 7 when it's not stormy.
// ============================================================
const SURFING = { shack: { x: 468, z: BEACH_Z0 + 3 }, x0: 410, x1: 560, waveL: 90, speed: 5.2, every: [7, 11], H: 2.3, price: 25, open: [7, 19] };
POSES.surfProne = mkPose({ bodyPitch: 1.45, nX: -0.9, aFl0: -0.6, aAb0: 0.35, eFl0: -0.6, aFl1: -0.6, aAb1: 0.35, eFl1: -0.6, lFl0: 0.05, lFl1: 0.05, kFl0: 0.2, kFl1: 0.25 });
POSES.surfPaddle = mkPose({ bodyPitch: 1.45, nX: -0.9, aFl0: -2.4, aAb0: 0.2, eFl0: -0.2, aFl1: 0.1, aAb1: 0.25, eFl1: -0.4, lFl0: 0.05, lFl1: 0.05, kFl0: 0.2, kFl1: 0.25 });
// (the stance: the body's turned side-on to the board by the ride code, so the feet go wide along it; knees bent,
// low, leaning into the wave, the arms out for balance, the leading one forward)
POSES.surfStand = mkPose({ hipY: -0.3, bodyPitch: 0.28, bodyRoll: 0.08, kFl0: 1.0, kFl1: 0.85, lFl0: -0.6, lFl1: -0.45, lAb0: 0.5, lAb1: 0.45, aFl0: -0.85, aAb0: 1.15, eFl0: -0.25, aFl1: 0.35, aAb1: 0.95, eFl1: -0.35, nX: 0.1 });
POSES.surfWipe = mkPose({ bodyPitch: -1.2, nX: 0.6, aFl0: -2.8, aAb0: 0.9, eFl0: -0.2, aFl1: -2.6, aAb1: 1.0, eFl1: -0.4, lFl0: -1.2, kFl0: 1.0, lFl1: -0.6, kFl1: 0.4 });

const Surf = {
  waves: [], nextT: 3, on: false, me: null, locals: [], built: false,
  isOpen() { const h = Time.hour; return h >= SURFING.open[0] && h < SURFING.open[1] && Weather.rain < 0.5; },
  init() {
    const S = SURFING.shack, y0 = groundHeight(S.x, S.z), B = new PBRBuilder();
    const wood = _c('#c8a878'), teal = _c('#1aa8a8'), white = _c('#f2efe6');
    B.box(S.x - 2.2, S.x + 2.2, y0, y0 + 2.5, S.z - 2.0, S.z - 1.8, wood, RM.wood);
    for (const sx of [-2.1, 2.1]) for (const sz of [-1.9, 0.6]) B.box(S.x + sx - 0.07, S.x + sx + 0.07, y0, y0 + 2.6, S.z + sz - 0.07, S.z + sz + 0.07, wood, RM.wood);
    B.box(S.x - 2.4, S.x + 2.4, y0 + 2.6, y0 + 2.75, S.z - 2.2, S.z + 0.9, teal, RM.paint);
    B.box(S.x - 1.8, S.x + 1.8, y0, y0 + 1.0, S.z + 0.2, S.z + 0.6, wood, RM.wood);
    // boards on a rack against the back wall
    const cols = ['#f2c12e', '#e8502a', '#2a8aff', '#f2efe6', '#3ad88a', '#ff7ab8'];
    for (let k = 0; k < 6; k++) B.box(S.x - 1.9 + k * 0.65, S.x - 1.45 + k * 0.65, y0 + 0.2, y0 + 2.3, S.z - 1.78, S.z - 1.7, _c(cols[k]), RM.plastic);
    B.box(S.x - 1.4, S.x + 1.4, y0 + 2.8, y0 + 3.35, S.z + 0.88, S.z + 0.92, white, RM.paint);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'surfshack' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#f2efe6'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#1aa8a8'; g.font = '800 54px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THE POINT SURFING SHACK', 256, 50, 500);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.52), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 })); sg.position.set(S.x, y0 + 3.08, S.z + 0.93); scene.add(sg);
    for (const b of [{ x0: S.x - 1.8, x1: S.x + 1.8, z0: S.z + 0.2, z1: S.z + 0.6, h: y0 + 1.0 }, { x0: S.x - 2.2, x1: S.x + 2.2, z0: S.z - 2.0, z1: S.z - 1.8, h: y0 + 2.5 }]) { b.kind = 'solid'; b.isBox = true; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
    this.askAt = { x: S.x, z: S.z + 1.6 }; this.staffAt = { x: S.x, z: S.z - 0.6 };
    // a surfboard: a long rounded slab (yours and the locals')
    const bg = new THREE.CylinderGeometry(0.28, 0.28, 2.1, 14, 1).rotateX(Math.PI / 2); bg.scale(1, 0.12, 1);
    this.boardGeo = bg;
    this.boardMats = cols.map(cc => new THREE.MeshStandardMaterial({ color: cc, roughness: 0.4 }));
    this.myBoard = new THREE.Mesh(bg, this.boardMats[1]); this.myBoard.visible = false; this.myBoard.castShadow = true; scene.add(this.myBoard);
    // the waves: a strip of water each, shaped every frame
    // (the colour has an alpha too: the strip fades into the sea round its edges)
    this.waveMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.0, transparent: true, depthWrite: false });
  },
  // ---------- the swell ----------
  makeWave() {
    const NX = 46, NZ = 14, L = SURFING.waveL, D = 22;
    const g = new THREE.PlaneGeometry(L, D, NX - 1, NZ - 1).rotateX(-Math.PI / 2);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(NX * NZ * 4), 4));
    const mesh = new THREE.Mesh(g, this.waveMat); mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh);
    const cx = (SURFING.x0 + SURFING.x1) / 2 + rand(-15, 15);
    return { mesh, g, NX, NZ, L, D, x0: cx - L / 2, z: SHORE_Z + 140, t: 0, peel: cx - L / 2, H: SURFING.H * rand(0.75, 1.2), dead: false };
  },
  // the wave's height above the sea at a point: rising from deep water, a steep face toward the beach, broken
  // (white water, lower) west of where it's peeled to
  height(w, x, z) {
    if (x < w.x0 - 6 || x > w.x0 + w.L + 6) return 0;
    const near = clamp(1 - (w.z - SHORE_Z - 20) / 120, 0.15, 1), d = z - w.z;
    const edge = smooth01(clamp((x - w.x0) / 8, 0, 1)) * smooth01(clamp((w.x0 + w.L - x) / 8, 0, 1));
    // (breaking: the face stands up just ahead of the white water, then softens out along the shoulder)
    const steep = w.z < SHORE_Z + 80 && x >= w.peel ? clamp(1 - (x - w.peel) / 30, 0, 1) : 0;
    const front = 3.2 - 1.6 * steep;
    const prof = d < 0 ? Math.exp(-((d / front) ** 2)) : Math.exp(-((d / 8) ** 2));
    const broken = x < w.peel ? 0.42 + 0.08 * Math.sin(x * 1.7 + w.t * 6) : 1 + 0.25 * steep;
    return w.H * near * prof * edge * broken;
  },
  updateWave(w, dt) {
    w.t += dt;
    w.z -= SURFING.speed * dt;
    // it breaks once it's in close, peeling from the west end along to the east
    if (w.z < SHORE_Z + 75) w.peel += 4.3 * dt;
    if (w.z < SHORE_Z + 6) w.dead = true;
    const p = w.g.attributes.position, col = w.g.attributes.color, C = _surfC;
    for (let i = 0; i < p.count; i++) {
      const ix = i % w.NX, iz = Math.floor(i / w.NX);
      const x = w.x0 + ix / (w.NX - 1) * w.L, z = w.z - w.D * 0.45 + iz / (w.NZ - 1) * w.D;
      const h = this.height(w, x, z);
      p.setXYZ(i, x - (w.x0 + w.L / 2), WATER_Y + 0.02 + h, z - w.z);
      // colour: sea blue-green, lighter up the face, white where it's broken or at the lip
      const lip = x >= w.peel && x < w.peel + 10 && Math.abs(z - w.z) < 0.9 && h > w.H * 0.7 && w.z < SHORE_Z + 80;
      const foam = x < w.peel ? clamp(h / (w.H * 0.3), 0, 1) * (0.75 + 0.25 * Math.sin(x * 3.1 + z * 2.3)) : lip ? 0.85 : 0;
      const k = clamp(h / (w.H * 1.1), 0, 1), front = z < w.z;
      C.setRGB(0.02 + 0.03 * k, 0.11 + 0.2 * k * (front ? 1 : 0.6), 0.13 + 0.12 * k).lerp(_surfW, foam);
      const ex = Math.min(ix, w.NX - 1 - ix) / 4, ez = Math.min(iz, w.NZ - 1 - iz) / 3;
      col.setXYZW(i, C.r, C.g, C.b, clamp(Math.min(ex, ez), 0, 1) * clamp(0.35 + h / (w.H * 0.6), 0, 1));
    }
    p.needsUpdate = true; col.needsUpdate = true; w.g.computeVertexNormals();
    // (spray and foam thrown up where it's breaking, and tumbling along the white water behind)
    if (w.z < SHORE_Z + 80 && w.peel > w.x0 && w.peel < w.x0 + w.L && Math.hypot(Player.x - w.peel, Player.z - w.z) < 160) {
      for (let k = 0; k < 2; k++) FX.smokeSys.emit(w.peel + rand(-1.5, 0.5), WATER_Y + w.H * 1.1, w.z + rand(-0.6, 0.6), rand(-1, 0.5), rand(0.8, 2), rand(-1.6, -0.4), rand(0.6, 1.1), 0.5, 1.6, 0.95, 0.97, 0.98, 0.55, 1, 3);
      if (Math.random() < 0.5) FX.smokeSys.emit(rand(w.x0 + 4, w.peel), WATER_Y + 0.6, w.z + rand(-1, 1), 0, rand(0.3, 0.8), -1, rand(0.5, 0.9), 0.6, 1.4, 0.92, 0.95, 0.96, 0.4, 1, 2);
    }
    w.mesh.position.set(w.x0 + w.L / 2, 0, w.z);
  },
  // the sea's height where you are (the waves on top of the flat sea)
  seaAt(x, z) { let h = 0; for (const w of this.waves) h = Math.max(h, this.height(w, x, z)); return WATER_Y + h; },
  // ---------- every frame ----------
  update(dt) {
    if (!this.waveMat) return;
    const P = Player, near = Math.hypot(P.x - (SURFING.x0 + SURFING.x1) / 2, P.z - (SHORE_Z + 60)) < 320;
    const on = near && (this.isOpen() || this.me);
    if (on) {
      if ((this.nextT -= dt) <= 0) { this.nextT = rand(SURFING.every[0], SURFING.every[1]); this.waves.push(this.makeWave()); }
      for (const w of this.waves) this.updateWave(w, dt);
      for (let i = this.waves.length - 1; i >= 0; i--) if (this.waves[i].dead) { scene.remove(this.waves[i].mesh); this.waves[i].g.dispose(); this.waves.splice(i, 1); }
    } else if (this.waves.length) { for (const w of this.waves) { scene.remove(w.mesh); w.g.dispose(); } this.waves = []; }
    // the shack's staff and the locals out the back
    if (on && this.isOpen() && !this.staff) {
      const p = Peds.spawnAt(this.staffAt.x, this.staffAt.z, { state: 'stand', tag: 'surf', noMind: true, h: 0, look: fillLook({ shirt: '#1aa8a8', shorts: true, jacket: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (p) { p.standH = 0; p.timer = 1e9; p.curious = false; this.staff = p; }
    } else if (this.staff && (!on || this.staff.removed)) { if (!this.staff.removed) this.staff.remove(); this.staff = null; }
    this.localsTick(dt, on);
  },
  // two or three locals: sitting out the back, riding a wave in, paddling back out
  localsTick(dt, on) {
    if (!on || !this.isOpen()) { for (const L of this.locals) { if (!L.p.removed) L.p.remove(); scene.remove(L.board); } this.locals = []; return; }
    while (this.locals.length < 3 && Humans.free.length > 14) {
      const x = rand(SURFING.x0 + 10, SURFING.x1 - 10), z = SHORE_Z + rand(85, 110);
      const p = Peds.spawnAt(x, z, { state: 'sky', tag: 'surf', noMind: true, h: Math.PI, look: fillLook({ shirt: pick(['#16171a', '#1d2433']), shorts: true, jacket: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (!p) break;
      p.keepOver = true; p.noSep = true; p.timer = 1e9;
      const board = new THREE.Mesh(this.boardGeo, pick(this.boardMats)); board.castShadow = true; scene.add(board);
      this.locals.push({ p, board, mode: 'wait', w: null, x, z, h: Math.PI, t: 0 });
    }
    for (const L of this.locals) {
      const p = L.p; L.t += dt;
      if (L.mode === 'wait') {
        // a good one coming: take it
        const w = this.waves.find(w => !w.taken && w.z > L.z && w.z - L.z < 4 && L.x > w.peel + 4 && L.x < w.x0 + w.L - 6);
        if (w && Math.random() < 0.6) { w.taken = true; L.mode = 'ride'; L.w = w; L.t = 0; }
      } else if (L.mode === 'ride') {
        const w = L.w;
        if (!w || w.dead || L.x < w.peel - 2 || L.x > w.x0 + w.L - 3) { L.mode = 'back'; L.t = 0; }
        else { L.z = w.z - 2.2; L.x += 3.5 * dt; L.h = Math.PI * 0.62; }
      } else {
        // paddling back out
        L.z += 1.3 * dt; L.h = 0;
        if (L.z > SHORE_Z + rand(85, 100)) { L.mode = 'wait'; L.h = Math.PI; }
      }
      const y = this.seaAt(L.x, L.z);
      p.x = L.x; p.z = L.z; p.wantH = p.h = L.mode === 'ride' ? L.h - Math.PI / 2 : L.h;
      const ride = L.mode === 'ride';
      p.fixY = p.y = y + (ride ? 0.12 : -0.05);
      p.anim.over = ride ? POSES.surfStand : L.mode === 'back' ? (Math.sin(L.t * 3) > 0 ? POSES.surfPaddle : POSES.surfProne) : POSES.surfProne; p.anim.overW = 1;
      L.board.position.set(L.x, y + 0.05, L.z); L.board.rotation.set(0, L.h, 0);
    }
  },
  // ---------- the shack ----------
  atShack() { const A = this.askAt; return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 2; },
  prompt(key) {
    if (!this.atShack()) return null;
    if (!this.isOpen()) return 'The Point Surf Shack: 7 till 7';
    return `${key('E')} Rent a surfboard for the session ($${SURFING.price})`;
  },
  interact() {
    if (!this.atShack()) return false;
    if (!this.isOpen()) { HUD.toast('The surf shack\'s open 7 till 7'); return true; }
    if (!Money.pay(SURFING.price)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    this.start();
    return true;
  },
  rec() { return (Save.d.surf = Save.d.surf || { rides: 0, best: 0, longest: 0 }); },
  // out on the board: an activity you steer yourself, until E hands it back
  start() {
    const x = SURFING.shack.x + 2, z = SHORE_Z + 8;
    const M = this.me = { x, z, h: 0, v: 0, mode: 'paddle', t: 0, ride: null, wave: null, pop: 0, vx: 0 };
    this.myBoard.visible = true;
    Acts.start({ name: 'Surfing', smooth: true, cutIn: true, end: { x: SURFING.shack.x + 3, z: SURFING.shack.z + 4, h: 0 }, steps: [{
      label: 'Surfing', dur: 1e9, x, z, h: 0, y: WATER_Y, cam: Math.PI, pitch: 0.28,
      enter: () => { HUD.toast('A board under your arm and out through the shallows. Paddle out past where they break'); HUD.hint('surf', 'Paddle with the movement keys (Shift harder). Face the beach as a wave comes up behind you, paddle with it, and press Space when it lifts you. Then A and D carve along it. E hands the board back.'); },
      drive: (a, dt) => this.drive(a, dt),
      prompt: (key) => this.promptOut(key),
    }], done: () => this.stop() });
  },
  promptOut(key) {
    const M = this.me;
    if (!M) return null;
    if (M.mode === 'ride') return `Riding! W along the wave, S stall for the curl, A / D up and down the face · ${Math.round(M.ride.t)} s`;
    if (M.mode === 'wipe') return 'Wiped out!';
    if (M.catchable) return `Space: pop up!`;
    return `Paddling · ${key('E')} Hand the board back`;
  },
  drive(a, dt) {
    const M = this.me, P = Player, I = Input.state;
    if (!M) return 0;
    M.t += dt;
    const yaw = CameraRig.yaw;
    if (M.mode === 'paddle') {
      // paddling: the keys move you on the water, relative to the camera
      const mx = I.moveX, my = I.moveY, l = Math.hypot(mx, my);
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      // (the camera's own convention: it looks along yaw + PI)
      const wx = fx * my + rx * mx, wz = fz * my + rz * mx;
      const top = I.sprint ? 2.4 : 1.4;
      M.vxw = damp(M.vxw || 0, l > 0.1 ? wx / Math.max(1, l) * top : 0, 1.6, dt);
      M.vzw = damp(M.vzw || 0, l > 0.1 ? wz / Math.max(1, l) * top : 0, 1.6, dt);
      M.x += M.vxw * dt; M.z += M.vzw * dt;
      if (Math.hypot(M.vxw, M.vzw) > 0.2) M.h = dampAngle(M.h, Math.atan2(M.vxw, M.vzw), 3, dt);
      // the waves lift you as they pass
      M.catchable = false;
      for (const w of this.waves) {
        const d = w.z - M.z;
        if (d > -1 && d < 3.5 && M.x > w.peel + 2 && M.x < w.x0 + w.L - 3 && w.z < SHORE_Z + 90 && this.height(w, M.x, M.z) > w.H * 0.35) {
          const facing = Math.cos(M.h - Math.PI) > 0.6, paddling = I.moveY > 0.3 || l > 0.3;
          if (facing && paddling) { M.catchable = true; M.wave = w; }
        }
        // caught inside, in the white water: pushed shoreward
        if (M.x < w.peel && Math.abs(w.z - M.z) < 2.5 && this.height(w, M.x, M.z) > 0.3) { M.z -= 2.5 * dt; }
      }
      if (M.catchable && I.jumpPressed) { M.fz = 2; M.mode = 'ride'; M.ride = { t: 0, x0: M.x, z0: M.z, score: 0, curl: 0 }; M.vx = 2.5; HUD.toast('Up!'); }
      a.over = l > 0.1 && Math.sin(M.t * 4) > 0 ? POSES.surfPaddle : POSES.surfProne; a.overW = 1;
    } else if (M.mode === 'ride') {
      const w = M.wave, R = M.ride;
      R.t += dt;
      // W: along the open shoulder, ahead of the white water; S: stall, let the curl catch you up (more points, more risk)
      const carve = I.moveY;
      M.vx = damp(M.vx, carve > 0.1 ? 7.5 : carve < -0.1 ? 1.2 : 4.2, 2.5, dt);
      M.x += M.vx * dt;
      // down the face and up it, as you carve
      // (A and D: up the face and down it)
      M.fz = clamp((M.fz === undefined ? 2 : M.fz) + I.moveX * 2.2 * dt, 0.8, 3.4);
      const face = M.fz + Math.sin(R.t * 1.7) * 0.25;
      M.z = damp(M.z, w.z - face, 4, dt);
      M.h = Math.atan2(M.vx, -SURFING.speed);
      const curl = M.x - w.peel;
      R.curl = curl;
      R.score += dt * (10 + 30 * clamp(1 - curl / 15, 0, 1));
      a.over = POSES.surfStand; a.overW = 1;
      // the end of it: the white water catches you, off the end of the wave, or into the shallows
      if (curl < -0.5) { this.wipe('The white water caught you'); }
      else if (M.x > w.x0 + w.L - 2 || w.dead || w.z < SHORE_Z + 10) this.endRide(false);
    } else if (M.mode === 'wipe') {
      a.over = POSES.surfWipe; a.overW = clamp(1 - (M.t - M.wipeT) * 0.6, 0.3, 1);
      M.z -= 1.2 * dt;
      if (M.t - M.wipeT > 2.2) { M.mode = 'paddle'; }
    }
    // keep to the surf (not up the beach, not out to sea)
    M.z = clamp(M.z, SHORE_Z + 3, SHORE_Z + 150); M.x = clamp(M.x, SURFING.x0 - 40, SURFING.x1 + 40);
    const y = this.seaAt(M.x, M.z);
    P.x = M.x; P.z = M.z; P.h = M.mode === 'ride' ? M.h - Math.PI / 2 : M.h; P.y = y + (M.mode === 'ride' ? 0.14 : -0.02);
    if (M.mode === 'ride' && M.vx > 3 && Math.random() < dt * 14) FX.spray && FX.spray(M.x - Math.sin(M.h) * 0.9, y + 0.1, M.z - Math.cos(M.h) * 0.9, 0.6);
    this.myBoard.position.set(M.x, y + 0.04, M.z); this.myBoard.rotation.set(M.mode === 'wipe' ? 0.8 : 0, M.h, M.mode === 'ride' ? -clamp(M.vx * 0.04, -0.3, 0.3) : 0);
    Skydive.windLevel = M.mode === 'ride' ? 0.25 : 0;
    // the camera: behind you toward the sea while you paddle, out on the shoulder while you ride
    if (M.mode === 'ride') CameraRig.yaw = dampAngle(CameraRig.yaw, -Math.PI * 0.5 + 0.35, 2, dt);
    return 0;
  },
  wipe(why) {
    const M = this.me;
    if (M.ride) this.score(M.ride, true);
    M.mode = 'wipe'; M.wipeT = M.t; M.ride = null;
    HUD.toast(why);
    if (Audio.ready) FX.splash(M.x, WATER_Y, M.z, 1.2);
  },
  endRide() {
    const M = this.me, R = M.ride;
    if (R) this.score(R, false);
    M.mode = 'paddle'; M.ride = null;
  },
  score(R, wiped) {
    const S = this.rec(), dist = Math.round(Math.hypot(this.me.x - R.x0, this.me.z - R.z0)), sc = Math.round(R.score);
    if (R.t < 1.5) return;
    S.rides++; S.best = Math.max(S.best, sc); S.longest = Math.max(S.longest, Math.round(R.t)); Save.write();
    HUD.big && HUD.big(`${sc} points`, `${R.t.toFixed(1)} s on your feet, ${dist} m${wiped ? ', and the white water got you' : ''}`, wiped ? '' : 'ok');
  },
  stop() {
    this.me = null; this.myBoard.visible = false; Skydive.windLevel = 0;
    HUD.toast('Board handed back at the shack');
  },
};
const _surfC = new THREE.Color(), _surfW = new THREE.Color(0.92, 0.95, 0.96);
