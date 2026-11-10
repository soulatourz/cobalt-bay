// ============================================================
// V89: horseback riding on Sandline beach. At the beach's west end, the Sandline Stables: a rail paddock on the
// sand with a little barn, three horses (a bay, a chestnut, a grey) saddled and tied at the rail, and Rosa, who
// runs the rides. E at the paddock gate ($60 for an hour's ride, 8 in the morning till 8 at night) and you're up on
// one, Rosa alongside on hers.
// Riding: W walks on, Shift picks it up to a trot and then a canter, S slows and stops, A and D steer. The whole
// beach is yours, along the sand or splashing through the shallows, east as far as the pier. Rosa keeps up beside
// you. Ride back to the paddock and E to get down. At sunset it's the best thing in the city.
// ============================================================
const HORSE = { price: 60, open: [8, 20], x: -22, z: BEACH_Z0 + 6, speeds: [0, 1.6, 4.2, 8.5], east: 790, west: -48 };
const Horses = {
  ride: null, herd: [],
  init() {
    const y0 = groundHeight(HORSE.x, HORSE.z), B = new PBRBuilder(), wood = _c('#8a6a4a'), white = _c('#f2efe6');
    this.y0 = y0;
    // the paddock: a post-and-rail fence on the sand, its gate on the east side
    const px0 = HORSE.x - 12, px1 = HORSE.x + 10, pz0 = BEACH_Z0 + 1, pz1 = BEACH_Z0 + 12;
    const rail = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2.5); for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; B.box(x - 0.08, x + 0.08, y0, y0 + 1.3, z - 0.08, z + 0.08, white, RM.wood); } for (const h of [0.6, 1.15]) B.box(Math.min(ax, bx) - 0.04, Math.max(ax, bx) + 0.04, y0 + h, y0 + h + 0.1, Math.min(az, bz) - 0.04, Math.max(az, bz) + 0.04, white, RM.wood); };
    rail(px0, pz0, px1, pz0); rail(px0, pz1, px1, pz1); rail(px0, pz0, px0, pz1); rail(px1, pz0, px1, pz0 + 4); rail(px1, pz1 - 3, px1, pz1);
    // the barn at the back, a hay bale or two, a water trough
    B.box(px0 + 0.5, px0 + 6.5, y0, y0 + 3.2, pz0 + 0.3, pz0 + 5, _c('#9a3a2a'), RM.wood);
    { const A = [[px0 + 0.2, y0 + 3.2, pz0], [px0 + 6.8, y0 + 3.2, pz0], [px0 + 6.8, y0 + 3.2, pz0 + 5.3], [px0 + 0.2, y0 + 3.2, pz0 + 5.3]], T0 = [px0 + 0.2, y0 + 4.6, pz0 + 2.65], T1 = [px0 + 6.8, y0 + 4.6, pz0 + 2.65]; B.quad(A[1], A[0], T0, T1, _c('#4a4a4e'), RM.metal); B.quad(A[3], A[2], T1, T0, _c('#4a4a4e'), RM.metal); }
    B.box(px0 + 2.2, px0 + 4.8, y0, y0 + 2.4, pz0 + 5, pz0 + 5.05, white, RM.wood);
    for (const [hx, hz] of [[px0 + 8, pz0 + 1.5], [px0 + 9.4, pz0 + 1.6]]) B.box(hx - 0.6, hx + 0.6, y0, y0 + 0.5, hz - 0.4, hz + 0.4, _c('#d8b86a'), RM.fabric);
    B.box(px1 - 4, px1 - 1.6, y0, y0 + 0.5, pz1 - 1.2, pz1 - 0.6, _c('#6a6e72'), RM.metal);
    // a sign at the gate
    B.box(px1 + 0.4, px1 + 0.5, y0, y0 + 2.3, pz0 + 4.3, pz0 + 4.4, wood, RM.wood);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'stables' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const c = document.createElement('canvas'); c.width = 256; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#f2efe6'; g.font = '800 30px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SANDLINE STABLES', 128, 34, 240); g.font = '600 20px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('BEACH RIDES · 8AM – 8PM', 128, 70, 240);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    for (const s of [-1, 1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 })); sg.position.set(px1 + 0.45 + s * 0.06, y0 + 2.0, pz0 + 4.35); sg.rotation.y = s * Math.PI / 2; scene.add(sg); }
    // collision: the barn and the rails (not the gate)
    const add = (x0, x1, z0, z1, h) => { const o = { x0, x1, z0, z1, h: y0 + h, kind: 'solid', isBox: true }; City.boxes.push(o); Grid.add(o, x0, z0, x1, z1); };
    add(px0 + 0.5, px0 + 6.5, pz0 + 0.3, pz0 + 5, 3.2);
    add(px0 - 0.1, px1 + 0.1, pz0 - 0.1, pz0 + 0.1, 1.3); add(px0 - 0.1, px1 + 0.1, pz1 - 0.1, pz1 + 0.1, 1.3); add(px0 - 0.1, px0 + 0.1, pz0, pz1, 1.3);
    add(px1 - 0.1, px1 + 0.1, pz0, pz0 + 4, 1.3); add(px1 - 0.1, px1 + 0.1, pz1 - 3, pz1, 1.3);
    this.gate = { x: px1 + 1.2, z: pz0 + 5.6 };
    this.pad = { x0: px0, x1: px1, z0: pz0, z1: pz1 };
    // the horses at the rail
    const coats = [['#6a3a1e', '#1c1410'], ['#a8582a', '#c8884a'], ['#c8c4bc', '#8a8680']];
    this.herd = coats.map(([coat, mane], i) => { const H = this.makeHorse(coat, mane); H.x = px0 + 8 + i * 2.6; H.z = pz1 - 1.6; H.h = Math.PI; H.v = 0; H.ph = Math.random() * 10; H.home = { x: H.x, z: H.z, h: H.h }; this.placeHorse(H, 0.016); return H; });
    this.rosa = null;
  },
  // ---------- a horse: body, neck and head, mane and tail, four legs that move with the gait ----------
  makeHorse(coat, mane) {
    const g = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: coat, roughness: 0.75 }), mm = new THREE.MeshStandardMaterial({ color: mane, roughness: 0.9 }), hoof = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.6 }), tack = new THREE.MeshStandardMaterial({ color: 0x4a2a16, roughness: 0.55 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; parent.add(m); return m; };
    // (facing +z; the back about 1.55 m up)
    add(new THREE.SphereGeometry(1, 16, 10).scale(0.42, 0.45, 0.95), cm, 0, 1.3, 0);
    add(new THREE.SphereGeometry(1, 12, 8).scale(0.4, 0.42, 0.45), cm, 0, 1.33, 0.62);
    add(new THREE.SphereGeometry(1, 12, 8).scale(0.4, 0.44, 0.45), cm, 0, 1.34, -0.62);
    const neck = new THREE.Group(); neck.position.set(0, 1.5, 0.82); neck.rotation.x = -0.75; g.add(neck);
    add(new THREE.CylinderGeometry(0.17, 0.27, 0.95, 10), cm, 0, 0.42, 0, 0, 0, 0, neck);
    add(new THREE.BoxGeometry(0.06, 0.16, 0.9), mm, 0, 0.42, -0.2, 0, 0, 0, neck).position.set(0, 0.45, -0.17);
    const head = new THREE.Group(); head.position.set(0, 0.92, 0.05); head.rotation.x = 1.45; neck.add(head);
    add(new THREE.BoxGeometry(0.22, 0.24, 0.62), cm, 0, 0, 0.22, 0, 0, 0, head);
    add(new THREE.BoxGeometry(0.17, 0.18, 0.2), cm, 0, -0.03, 0.55, 0, 0, 0, head);
    for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.04, 0.14, 5), cm, s * 0.07, 0.16, -0.04, -0.2, 0, 0, head);
    add(new THREE.BoxGeometry(0.24, 0.03, 0.03), tack, 0, -0.02, 0.45, 0, 0, 0, head);
    // the tail
    const tail = new THREE.Group(); tail.position.set(0, 1.45, -1.0); tail.rotation.x = 0.35; g.add(tail);
    add(new THREE.CylinderGeometry(0.03, 0.08, 0.75, 6), mm, 0, -0.38, -0.05, 0, 0, 0, tail);
    // the saddle and its cloth
    add(new THREE.BoxGeometry(0.62, 0.05, 0.75), new THREE.MeshStandardMaterial({ color: 0x2a3a6a, roughness: 0.8 }), 0, 1.72, 0.05);
    add(new THREE.BoxGeometry(0.4, 0.12, 0.55), tack, 0, 1.79, 0.05);
    // the legs: a thigh from the body, a cannon below the knee, the hoof; front pair and hind pair
    g.legs = [];
    for (const [x, z, front] of [[-0.2, 0.62, true], [0.2, 0.62, true], [-0.2, -0.65, false], [0.2, -0.65, false]]) {
      const hip = new THREE.Group(); hip.position.set(x, 1.15, z); g.add(hip);
      add(new THREE.CylinderGeometry(0.07, 0.12, 0.55, 8), cm, 0, -0.27, 0, 0, 0, 0, hip);
      const knee = new THREE.Group(); knee.position.set(0, -0.55, 0); hip.add(knee);
      add(new THREE.CylinderGeometry(0.045, 0.06, 0.5, 6), cm, 0, -0.25, 0, 0, 0, 0, knee);
      add(new THREE.CylinderGeometry(0.07, 0.075, 0.08, 8), hoof, 0, -0.52, 0.01, 0, 0, 0, knee);
      g.legs.push({ hip, knee, front });
    }
    g.neck = neck; g.tail = tail;
    scene.add(g);
    return { g };
  },
  // the legs through the stride: walk (four beats), trot (diagonals), canter (rocking)
  placeHorse(H, dt) {
    const v = Math.abs(H.v), gait = v < 0.2 ? 0 : v < 3 ? 1 : v < 6.5 ? 2 : 3;
    const freq = [0, 1.0, 1.45, 1.75][gait];
    H.ph += dt * freq * TAU * (gait ? 1 : 0);
    const off = gait === 1 ? [0, 0.5, 0.75, 0.25] : gait === 2 ? [0, 0.5, 0.5, 0] : [0, 0.12, 0.55, 0.45];
    const amp = [0, 0.35, 0.5, 0.75][gait];
    H.g.legs.forEach((L, i) => {
      const p = H.ph + off[i] * TAU, s = Math.sin(p);
      L.hip.rotation.x = s * amp * (L.front ? 1 : 0.9);
      L.knee.rotation.x = (L.front ? -1 : 1) * Math.max(0, Math.cos(p)) * amp * 1.3;
    });
    const bob = gait === 3 ? Math.sin(H.ph) * 0.07 : gait === 2 ? Math.abs(Math.sin(H.ph * 2)) * 0.05 : gait === 1 ? Math.sin(H.ph * 2) * 0.015 : 0;
    const pitch = gait === 3 ? Math.cos(H.ph) * 0.05 : 0;
    H.bob = bob;
    H.g.position.set(H.x, groundHeight(H.x, H.z) + bob, H.z);
    H.g.rotation.set(pitch, H.h, 0, 'YXZ');
    // (the head nods with the walk; the tail swishes now and then)
    H.g.neck.rotation.x = -0.75 + (gait === 1 ? Math.sin(H.ph * 2) * 0.06 : gait === 3 ? Math.cos(H.ph) * 0.12 : Math.sin(Game.time * 0.3 + H.x) * 0.05);
    H.g.tail.rotation.z = Math.sin(Game.time * (gait ? 3 : 0.8) + H.x) * (gait ? 0.25 : 0.12);
    // (in the shallows: splashes from the hooves)
    if (v > 3 && groundHeight(H.x, H.z) < WATER_Y + 0.05 && Math.random() < dt * v * 1.5) FX.splash(H.x + rand(-0.5, 0.5), WATER_Y, H.z + rand(-0.5, 0.5), 0.8);
  },
  isOpen() { const h = Time.hour; return h >= HORSE.open[0] && h < HORSE.open[1]; },
  update(dt) {
    if (!this.herd.length) return;
    const near = Math.hypot(Player.x - HORSE.x, Player.z - HORSE.z) < 300 || !!this.ride;
    for (const H of this.herd) if (H.g.visible !== near) H.g.visible = near;
    if (!near) return;
    // Rosa: there at the gate in the day, on her horse when you ride
    if (this.isOpen() && !this.rosa) { const p = Peds.spawnAt(this.gate.x + 1, this.gate.z + 1.5, { state: 'stand', tag: 'stables', noMind: true, h: -Math.PI / 2, look: fillLook({ fem: true, shirt: '#e8e2d2', pants: '#3a3a42', jacket: false, hat: 'cap', carry: null, phone: false, backpack: false, wealth: 1 }) }); if (p) { p.standH = p.h; p.timer = 1e9; p.keepOver = true; this.rosa = p; } }
    if (!this.isOpen() && this.rosa && !this.ride) { if (!this.rosa.removed) this.rosa.remove(); this.rosa = null; }
    for (const H of this.herd) if (!H.rider) { H.v = 0; this.placeHorse(H, dt); }
  },
  atGate() { return this.gate && !this.ride && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - this.gate.x, Player.z - this.gate.z) < 2.2; },
  prompt(key) {
    if (!this.atGate()) return null;
    if (!this.isOpen()) return 'Sandline Stables: beach rides 8 in the morning till 8 at night';
    return `${key('E')} A ride on the beach with Rosa, an hour ($${HORSE.price})`;
  },
  interact() {
    if (!this.atGate() || !this.isOpen()) return false;
    if (!Money.pay(HORSE.price)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    this.mount();
    return true;
  },
  mount() {
    const me = this.herd[0], guide = this.herd[1];
    me.x = this.gate.x + 2.5; me.z = this.gate.z + 1.0; me.h = Math.PI / 2; me.v = 0; me.rider = 'you';
    guide.x = this.gate.x + 2.5; guide.z = this.gate.z + 3.2; guide.h = Math.PI / 2; guide.v = 0; guide.rider = 'rosa';
    const R = this.ride = { me, guide, t: 0, gait: 0, gaitT: 0 };
    if (this.rosa && !this.rosa.removed) { this.rosa.state = 'sky'; this.rosa.keepOver = true; }
    Acts.start({ name: 'Horse riding', smooth: true, cutIn: true, end: { x: this.gate.x, z: this.gate.z + 0.5, h: -Math.PI / 2 }, steps: [{
      label: 'Riding', dur: 1e9, x: me.x, z: me.z, h: me.h, y: groundHeight(me.x, me.z) + 1.75,
      enter: () => { HUD.say('Rosa', 'Heels down, reins loose. She knows the way, just tell her where. W to walk on, Shift for more.', 4.5); },
      drive: (a, dt) => this.drive(a, dt),
      prompt: (key) => this.atPaddock() ? `${key('E')} Get down` : `Riding · ${['standing', 'walking', 'trotting', 'cantering'][R.gait]} · W walk on, Shift faster, S slow, A/D steer · back to the paddock to get down`,
      noSkip: () => !this.atPaddock(),
    }], done: () => this.dismount() });
  },
  atPaddock() { const R = this.ride; return !!R && Math.hypot(R.me.x - this.gate.x, R.me.z - this.gate.z) < 7; },
  drive(a, dt) {
    const R = this.ride, I = Input.state, H = R.me;
    R.t += dt;
    // the gait: W walks on, Shift (held) asks for more, S for less; the speed follows the gait
    R.gaitT -= dt;
    if (I.moveY > 0.3 && R.gait === 0) R.gait = 1;
    if (I.sprint && I.moveY > 0.3 && R.gait < 3 && R.gaitT <= 0) { R.gait++; R.gaitT = 1.2; if (R.gait === 3) this.snort(); }
    if (!I.sprint && R.gait > 1 && R.gaitT <= 0 && I.moveY > 0.3) { R.gait--; R.gaitT = 1.0; }
    if (I.moveY < -0.3 && R.gaitT <= 0) { R.gait = Math.max(0, R.gait - 1); R.gaitT = 0.6; }
    if (I.moveY <= 0.3 && I.moveY >= -0.3 && R.gait === 1 && R.gaitT <= -2) { /* (keeps walking on a loose rein) */ }
    const vt = HORSE.speeds[R.gait];
    H.v += clamp(vt - H.v, -3.5 * dt, 2.2 * dt);
    const turn = I.moveX || 0;
    H.h = wrapAngle(H.h - turn * (1.4 - H.v * 0.08) * dt * (H.v > 0.1 ? 1 : 0.6));
    if (H.v < 0.1 && Math.abs(turn) > 0.1) H.ph += dt * 3;
    this.move(H, dt);
    // Rosa alongside, on your left, a length off when you're quick
    const G = R.guide, side = { x: Math.cos(H.h) * 2.2, z: -Math.sin(H.h) * 2.2 }, tx = H.x + side.x - Math.sin(H.h) * (H.v > 5 ? 1.5 : 0.4), tz = H.z + side.z - Math.cos(H.h) * (H.v > 5 ? 1.5 : 0.4);
    const dx = tx - G.x, dz = tz - G.z, dl = Math.hypot(dx, dz);
    const gv = clamp(H.v + (dl - 0.3) * 0.8, 0, 9);
    G.v = damp(G.v, dl > 0.4 ? gv : 0, 3, dt);
    if (dl > 0.4) G.h = dampAngle(G.h, Math.atan2(dx, dz), 3, dt); else G.h = dampAngle(G.h, H.h, 3, dt);
    this.move(G, dt);
    for (const X of [H, G]) this.placeHorse(X, dt);
    // you, in the saddle
    const y = groundHeight(H.x, H.z) + (H.bob || 0) + 1.66;
    Player.x = H.x - Math.sin(H.h) * 0.05; Player.z = H.z - Math.cos(H.h) * 0.05; Player.y = y; Player.h = H.h;
    a.over = POSES.horse; a.overW = 1;
    const rosa = this.rosa;
    if (rosa && !rosa.removed) { rosa.x = G.x; rosa.z = G.z; rosa.fixY = rosa.y = groundHeight(G.x, G.z) + (G.bob || 0) + 1.66; rosa.h = rosa.wantH = G.h; rosa.anim.over = POSES.horse; rosa.anim.overW = 1; }
    // hooves on the sand
    if (H.v > 0.5) { R.hoofT = (R.hoofT || 0) - dt; if (R.hoofT <= 0) { R.hoofT = [0, 0.5, 0.3, 0.22][R.gait]; if (Audio.ready && Audio.ctx) Audio.noise(Audio.ctx.currentTime, 0.05, 0.03, 'lowpass', 350, 1); } }
    return H.v;
  },
  // along the beach: the sand and the shallows, the stables to the pier
  move(H, dt) {
    let x = H.x + Math.sin(H.h) * H.v * dt, z = H.z + Math.cos(H.h) * H.v * dt;
    const zMin = BEACH_Z0 + 0.6, zMax = SHORE_Z + 7;
    if (x < HORSE.west || x > HORSE.east) { x = clamp(x, HORSE.west, HORSE.east); H.v *= 0.9; }
    if (z < zMin || z > zMax) { z = clamp(z, zMin, zMax); H.v *= 0.9; }
    // (round the paddock's rails and the barn, not through them)
    const st = Vehicles._st; st.x = x; st.z = z;
    if (resolveCircle(st, 0.7, groundHeight(x, z), null)) { x = st.x; z = st.z; H.v *= 0.85; }
    H.x = x; H.z = z;
  },
  dismount() {
    const R = this.ride;
    this.ride = null;
    if (!R) return;
    for (const H of [R.me, R.guide]) { H.rider = null; H.v = 0; H.x = H.home.x; H.z = H.home.z; H.h = H.home.h; this.placeHorse(H, 0.016); }
    const rosa = this.rosa;
    if (rosa && !rosa.removed) { rosa.state = 'stand'; rosa.fixY = undefined; rosa.anim.over = null; rosa.anim.overW = 0; rosa.x = this.gate.x + 1; rosa.z = this.gate.z + 1.5; rosa.standH = rosa.h = -Math.PI / 2; }
    const S = Save.d.horses = (Save.d.horses || 0) + 1; Save.write(); void S;
    HUD.toast(`Back at the paddock after ${Math.max(1, Math.round(R.t / 60 * 60 / 60))} minutes in the saddle. Rosa takes the reins`);
    HUD.say('Rosa', pick(['You\'re a natural. Come back at sunset, it\'s magic.', 'She liked you, I can tell.', 'Good ride! Same time next week?']), 3.5);
  },
  // the view: behind and above you in the saddle, the mouse to look round
  camera(dt) {
    const R = this.ride;
    if (!R) return false;
    R.yaw = (R.yaw || 0) - Input.mdx * 0.0026 * Save.d.settings.sens;
    R.pitch = clamp((R.pitch === undefined ? 0.28 : R.pitch) - Input.mdy * 0.0022 * Save.d.settings.sens, -0.1, 1.0);
    Input.mdx = 0; Input.mdy = 0;
    const H = R.me, c = camera.position, a = H.h + Math.PI + R.yaw, d = 6.5, hy = Player.y + 0.9;
    const tx = H.x + Math.sin(a) * Math.cos(R.pitch) * d, ty = hy + Math.sin(R.pitch) * d, tz = H.z + Math.cos(a) * Math.cos(R.pitch) * d;
    if (!R.camInit) { c.set(tx, ty, tz); R.camInit = true; }
    const k = 1 - Math.exp(-5 * dt); c.x += (tx - c.x) * k; c.y += (Math.max(ty, groundHeight(c.x, c.z) + 0.5) - c.y) * k; c.z += (tz - c.z) * k;
    camera.lookAt(H.x + Math.sin(H.h) * 2, hy, H.z + Math.cos(H.h) * 2);
    CameraRig.tx = Player.x; CameraRig.ty = Player.y + 1; CameraRig.tz = Player.z;
    if (Math.abs(camera.fov - 60) > 0.05) { camera.fov = 60; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    return true;
  },
  snort() { if (!Audio.ready || !Audio.ctx) return; Audio.noise(Audio.ctx.currentTime, 0.4, 0.04, 'bandpass', 600, 1.5, 300); },
};
