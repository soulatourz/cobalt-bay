// ============================================================
// V75: the driving test. A test centre booth on the sidewalk west of the Central Green (DRIVER LICENSING), open
// weekdays 9 till 5, with the test car parked at the curb (a white compact with STUDENT DRIVER on the roof).
// E at the booth ($45): the written test first, five questions on the rules of the road. Four right and you go on to
// the road test: the examiner sits beside you with a clipboard and takes you round a few blocks, telling you
// where to turn at each crossing (the route's on the map). The limit's 50 km/h. Over it, up on the sidewalk, or a
// bump with anything and it's marked against you (three is the most you can have and pass); through a red light,
// or a real crash, and the test's over there and then. Bring it back and stop by the booth: pass and the licence
// is yours (no more "and no licence" on top of a traffic ticket).
// ============================================================
const DMV = { price: 45, limit: 13.9, over: 16.2, days: [0, 1, 2, 3, 4], hours: [9, 17], maxFaults: 3 };
const DMV_QS = [
  ['The light ahead turns yellow as you reach the line. What do you do?', ['Speed up to make it', 'Stop if you safely can', 'Sound the horn and go'], 1],
  ['What\'s the speed limit on the city\'s streets, unless a sign says otherwise?', ['50 km/h (30 mph)', '80 km/h (50 mph)', 'Whatever the traffic is doing'], 0],
  ['A police car behind you puts its lights on. What do you do?', ['Keep going to the next block', 'Pull over to the side and stop', 'Stop in the middle of the lane'], 1],
  ['At a crossing with no lights, who goes first?', ['Whoever is fastest', 'The car on the left', 'Whoever got there first'], 2],
  ['You\'re turning and someone is crossing the street you\'re turning into. What do you do?', ['Wait for them to cross', 'Honk so they hurry', 'Go round them'], 0],
  ['Before you change lanes you should...', ['Change quickly and hope', 'Check your mirrors and over your shoulder', 'Slow right down first'], 1],
  ['When can you drive on the sidewalk?', ['Never', 'When the road is busy', 'When you\'re parking quickly'], 0],
  ['A red light, and nobody\'s coming either way. Can you go?', ['Yes, carefully', 'Only at night', 'No, wait for green'], 2],
  ['You\'ve had a few drinks. What do you do?', ['Drive slowly', 'Get a ride or a taxi', 'Drive with the windows down'], 1],
  ['An ambulance with its siren on comes up behind you. You...', ['Pull over and let it by', 'Speed up to keep ahead', 'Stop where you are'], 0],
];
const DrivingTest = {
  site: null, run: null, staff: null,
  isOpen() { const d = ((Save.d.day || 0) % 7 + 7) % 7, h = Time.hour; return DMV.days.includes(d) && h >= DMV.hours[0] && h < DMV.hours[1]; },
  // the booth: at a curb spot west of the park
  init() {
    const want = { x: PARK.x0 - 50, z: PARK.cz };
    let best = null, bd = 1e9;
    for (const s of City.parking || []) {
      if (s.kind !== 'curb') continue;
      const d = Math.hypot(s.x - want.x, s.z - want.z);
      if (d < bd) { bd = d; best = s; }
    }
    if (!best) return;
    // the sidewalk side: away from the middle of the street the spot's on
    const i = Math.round(best.x / P), j = Math.round(best.z / P), nx = Math.abs(best.x - i * P) < Math.abs(best.z - j * P) ? Math.sign(best.x - i * P) || 1 : 0, nz = nx ? 0 : Math.sign(best.z - j * P) || 1;
    const bx = best.x + nx * 3.2, bz = best.z + nz * 3.2, y0 = groundHeight(bx, bz);
    // (the window and where you ask: on the booth's side along the sidewalk, away from the test car at the curb)
    const fx = nz, fz = -nx;
    this.site = { car: best, x: bx, z: bz, nx, nz, fx, fz, y0, ask: { x: bx - fx * 1.3, z: bz - fz * 1.3 } };
    best.tag = 'dmv';   // (kept free: the parked cars leave tagged spots alone)
    const B = new PBRBuilder(), white = _c('#f2efe6'), blue = _c('#1f4aa8'), grey = _c('#8a8e94'), dark = _c('#2a2c30');
    // (in the booth's own terms: a out through the window side, b along it)
    const sx = fz, sz = -fx;
    const lb = (a0, a1, b0, b1, y1, y2, c, rm) => { const xs = [bx - fx * a0 + sx * b0, bx - fx * a1 + sx * b1], zs = [bz - fz * a0 + sz * b0, bz - fz * a1 + sz * b1]; B.box(Math.min(...xs), Math.max(...xs), y0 + y1, y0 + y2, Math.min(...zs), Math.max(...zs), c, rm); };
    // the walls, the window cut out of the front one (a counter under it, the glass in it), the roof
    lb(-0.8, 0.8, -0.8, -0.72, 0, 2.4, white, RM.paint); lb(-0.8, 0.8, 0.72, 0.8, 0, 2.4, white, RM.paint); lb(-0.8, -0.72, -0.8, 0.8, 0, 2.4, white, RM.paint);
    lb(0.72, 0.8, -0.8, 0.8, 0, 1.0, white, RM.paint); lb(0.72, 0.8, -0.8, 0.8, 1.9, 2.4, white, RM.paint); lb(0.72, 0.8, -0.8, -0.5, 1.0, 1.9, white, RM.paint); lb(0.72, 0.8, 0.5, 0.8, 1.0, 1.9, white, RM.paint);
    lb(-0.9, 0.9, -0.9, 0.9, 2.4, 2.55, blue, RM.paint);
    lb(0.8, 0.98, -0.55, 0.55, 0.95, 1.0, blue, RM.paint);
    // inside: a desk, a monitor, papers; a light in the ceiling
    lb(0.35, 0.7, -0.6, 0.6, 0.72, 0.76, _c('#a8845a'), RM.wood); lb(0.5, 0.55, -0.15, 0.25, 0.76, 1.08, dark, RM.plastic); lb(0.45, 0.6, 0.3, 0.55, 0.76, 0.77, white, RM.paper || RM.paint);
    lb(-0.72, 0.72, -0.72, 0.72, 0, 0.02, grey, RM.conc);
    // a little queue rope on two posts along the sidewalk, and the hours on a board by the window
    for (const bb of [-1.6, -0.9]) { const xs = bx - fx * 1.7 + sx * bb, zs = bz - fz * 1.7 + sz * bb; B.cyl(xs, zs, 0.03, 0.03, y0, y0 + 0.95, _c('#c8a040'), RM.metal, 6); B.cyl(xs, zs, 0.14, 0.16, y0, y0 + 0.04, dark, RM.metal, 10); }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'dmv' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // the glass in the window (you see the examiner at the desk through it), the screen's glow, the rope between the posts
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.9), new THREE.MeshStandardMaterial({ color: 0xc8dce8, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.3, depthWrite: false }));
    gl.position.set(bx - fx * 0.76, y0 + 1.45, bz - fz * 0.76); gl.rotation.y = Math.atan2(-fx, -fz); scene.add(gl);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.26), new THREE.MeshBasicMaterial({ color: 0x8ab8e8 })); scr.position.set(bx - fx * 0.495, y0 + 0.93, bz - fz * 0.495 + 0); scr.position.x += sx * 0.05; scr.position.z += sz * 0.05; scr.rotation.y = Math.atan2(-fx, -fz); scene.add(scr);
    { const p0 = [bx - fx * 1.7 + sx * -1.6, y0 + 0.88, bz - fz * 1.7 + sz * -1.6], p1 = [bx - fx * 1.7 + sx * -0.9, y0 + 0.88, bz - fz * 1.7 + sz * -0.9], d = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, d, 6), new THREE.MeshStandardMaterial({ color: 0x8a1c26, roughness: 0.7 })); rope.position.set((p0[0] + p1[0]) / 2, y0 + 0.85, (p0[2] + p1[2]) / 2); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p1[0] - p0[0], 0, p1[2] - p0[2]).normalize()); scene.add(rope); }
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#1f4aa8'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#f2efe6'; g.font = '800 52px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DRIVER LICENSING', 256, 50);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.33), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 }));
    sg.position.set(bx - fx * 0.92, y0 + 2.2, bz - fz * 0.92); sg.rotation.y = Math.atan2(-fx, -fz); scene.add(sg);
    const b = { x0: bx - 0.8, x1: bx + 0.8, z0: bz - 0.8, z1: bz + 0.8, h: y0 + 2.55, kind: 'solid', isBox: true };
    City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1);
  },
  hasLicence() { return !!Save.d.licence; },
  // the test car at the curb, and the examiner in the booth, while it's open and you're near
  update(dt) {
    const S = this.site;
    if (!S) return;
    const near = Math.hypot(Player.x - S.x, Player.z - S.z) < 160, open = this.isOpen();
    if (near && open && !this.staff) {
      const p = Peds.spawnAt(S.x, S.z, { state: 'stand', tag: 'dmv', noMind: true, h: Math.atan2(-S.fx, -S.fz), look: fillLook({ shirt: '#e8e6e0', pants: '#2a2c30', collar: true, jacket: false, glasses: true, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (p) { p.standH = Math.atan2(-S.fx, -S.fz); p.timer = 1e9; p.curious = false; this.staff = p; }
    } else if (this.staff && (!near || this.staff.removed) && !this.run) { if (!this.staff.removed) this.staff.remove(); this.staff = null; }
    if (near && !this.car && !this.run) {
      const C = S.car, v = Vehicles.spawn('compact', C.x, C.z, C.h, { parked: true, color: '#f2f2ee' });
      v.missionCar = true; v.parked = true; v.locked = true; v.dmvCar = true;
      this.car = v; this.carSign(v);
    } else if (this.car && !near && !this.run) { if (!this.car.removed) this.car.remove(); this.car = null; }
    if (this.run) this.tick(dt); else this.frameSign();
  },
  // STUDENT DRIVER on the roof
  carSign(v) {
    if (!this.signMesh) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64;
      const g = c.getContext('2d'); g.fillStyle = '#f2c12e'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#16171a'; g.font = '800 30px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STUDENT DRIVER', 128, 34);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.BoxGeometry(0.9, 0.24, 0.12), mats = [new THREE.MeshStandardMaterial({ color: 0xf2c12e }), new THREE.MeshStandardMaterial({ color: 0xf2c12e }), new THREE.MeshStandardMaterial({ color: 0xf2c12e }), new THREE.MeshStandardMaterial({ color: 0xf2c12e }), new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshBasicMaterial({ map: tex })];
      this.signMesh = new THREE.Mesh(geo, mats); scene.add(this.signMesh);
    }
    this.signFor = v;
  },
  frameSign() {
    const m = this.signMesh, v = this.signFor;
    if (!m) return;
    m.visible = !!(v && !v.removed && !v.dead);
    if (!m.visible) return;
    m.position.set(v.cx !== undefined ? v.cx : v.x, v.y + 1.62, v.cz !== undefined ? v.cz : v.z); m.rotation.set(0, v.h + Math.PI / 2, 0);
  },
  atBooth() { const S = this.site; return S && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - S.ask.x, Player.z - S.ask.z) < 2.0; },
  prompt(key) {
    if (!this.atBooth() || this.run) return null;
    if (!this.isOpen()) return 'Driver licensing: weekdays 9 till 5';
    if (this.hasLicence()) return 'Driver licensing: you\'ve passed your test';
    return `${key('E')} Take your driving test ($${DMV.price})`;
  },
  interact() {
    if (!this.atBooth() || this.run) return false;
    if (!this.isOpen()) { HUD.toast('Closed: weekdays 9 till 5'); return true; }
    if (this.hasLicence()) { HUD.toast('You\'ve already got your licence'); return true; }
    if (!Money.pay(DMV.price)) { HUD.toast(`Not enough money: the test is $${DMV.price}`); return true; }
    Audio.cash && Audio.cash();
    this.written();
    return true;
  },
  // ---------- the written test ----------
  written() {
    const qs = DMV_QS.slice().sort(() => Math.random() - 0.5).slice(0, 5);
    const W = this.paper = { qs, i: 0, right: 0 };
    const items = () => {
      const q = W.qs[W.i];
      if (!q) return [];
      return q[1].map((a, k) => ({ name: a, desc: '', price: 0, btnText: 'Answer', keepOpen: W.i < W.qs.length - 1, custom: () => { if (k === q[2]) W.right++; W.i++; if (W.i >= W.qs.length) this.marked(); } }));
    };
    HUD.openShop('custom', { title: 'The written test', sub: () => W.qs[W.i] ? `Question ${W.i + 1} of ${W.qs.length}: ${W.qs[W.i][0]}` : 'Done', items });
  },
  marked() {
    const W = this.paper;
    if (W.right >= 4) { HUD.toast(`${W.right} out of ${W.qs.length}: a pass. Now the road test`); Game.later(1.2, () => this.road()); }
    else { HUD.big && HUD.big('Not this time', `${W.right} out of ${W.qs.length} on the written test: you need 4`, ''); }
  },
  // ---------- the road test ----------
  road() {
    const S = this.site, v = this.car;
    if (!v || v.removed) { HUD.toast('The test car isn\'t here'); return; }
    // a route: out a few blocks and back
    const start = nearestNode(v.x, v.z);
    let far = start, best = null;
    for (let tries = 0; tries < 30 && !best; tries++) {
      let n = start;
      for (let k = 0; k < 4; k++) { const nb = nodeNeighbors(n[0], n[1]); if (!nb.length) break; n = pick(nb); }
      if (Math.abs(n[0] - start[0]) + Math.abs(n[1] - start[1]) >= 2) best = n;
    }
    far = best || start;
    const out = gridRoute(start, far) || [], back = gridRoute(far, start) || [];
    const nodes = out.concat(back.slice(1));
    if (nodes.length < 3) { HUD.toast('No route for the test today'); return; }
    const cps = nodes.slice(1).map(n => ({ x: n[0] * P, z: n[1] * P }));
    cps.push({ x: v.x, z: v.z, end: true });
    this.run = { v, cps, i: 0, faults: [], t: 0, overT: 0, walkT: 0, inX: null, hp: v.health, fail: null, said: '' };
    Acts.fade(1);
    Game.later(0.5, () => {
      const R = this.run;
      if (!R) return;
      const [ex, ez] = doorSpot(v, 1);
      Player.place(ex, ez, v.h);
      v.locked = false; v.parked = false;
      Game.enterVehicle(v);
      v.setPassenger(this.staff ? this.staff.look : fillLook({ shirt: '#e8e6e0', glasses: true }));
      if (this.staff && !this.staff.removed) { this.staff.remove(); this.staff = null; }
      Acts.fade(0);
      HUD.mission('The road test', `Faults 0 of ${DMV.maxFaults} · follow the examiner`);
      HUD.say('Examiner', 'When you\'re ready, pull out and follow my directions. Keep to fifty.', 4);
      this.showCp();
    });
  },
  showCp() {
    const R = this.run, c = R.cps[R.i], n = R.cps[R.i + 1];
    Markers.clearPrefix('dmv-');
    if (!c) return;
    Markers.add('dmv-cp', c.x, c.z, c.end ? 0x7be093 : 0x5b8cff, c.end ? 4 : 6, 2.5);
    HUD.setWaypoint({ x: c.x, z: c.z });
    // the direction at the next crossing
    const prev = R.i > 0 ? R.cps[R.i - 1] : { x: R.v.x, z: R.v.z };
    if (c.end) { this.say('Pull in by the booth and stop.'); return; }
    if (!n) return;
    const ax = c.x - prev.x, az = c.z - prev.z, bx = n.x - c.x, bz = n.z - c.z, cr = ax * bz - az * bx;
    this.say(Math.abs(cr) < 1 ? 'Straight on at the next crossing.' : cr > 0 ? 'At the next crossing, turn left.' : 'At the next crossing, turn right.');
  },
  say(line) { const R = this.run; if (R.said === line && R.i === R.saidI) return; R.said = line; R.saidI = R.i; HUD.say('Examiner', line, 3.5); },
  fault(what, serious) {
    const R = this.run;
    if (serious) { this.end(false, what); return; }
    R.faults.push(what);
    HUD.toast(`Marked: ${what} (${R.faults.length} of ${DMV.maxFaults})`);
    HUD.mission('The road test', `Faults ${R.faults.length} of ${DMV.maxFaults} · follow the examiner`);
    if (R.faults.length > DMV.maxFaults) this.end(false, 'Too many faults');
  },
  tick(dt) {
    const R = this.run, v = R.v;
    this.frameSign();
    if (Player.vehicle !== v) { if (R.t > 1) this.end(false, 'You got out of the car'); return; }
    R.t += dt;
    if (v.dead || v.health < R.hp - 120) { this.end(false, 'A crash'); return; }
    if (v.health < R.hp - 8) { R.hp = v.health; this.fault('A bump'); }
    R.hp = Math.min(R.hp, v.health);
    // speed
    if (v.speed > DMV.over) { R.overT += dt; if (R.overT > 1.2) { R.overT = -4; this.fault(`Speeding, ${Units.speed(v.speed)} ${Units.speedLabel().toLowerCase()}`); } }
    else if (R.overT > 0) R.overT = 0; else R.overT = Math.min(0, R.overT + dt);
    // up on the sidewalk
    if (!onRoad(v.x, v.z) && v.speed > 1.5) { R.walkT += dt; if (R.walkT > 0.6) { R.walkT = -5; this.fault('Up on the sidewalk'); } }
    else if (R.walkT > 0) R.walkT = 0; else R.walkT = Math.min(0, R.walkT + dt);
    // through a red light
    const i = Math.round(v.x / P), j = Math.round(v.z / P), n = Signals.control(i, j);
    const inside = !!n && n.type === 'signal' && Math.abs(v.x - i * P) < HR - 1 && Math.abs(v.z - j * P) < HR - 1;
    const key = inside ? i + ',' + j : null, entered = inside && R.inX !== key;
    R.inX = key;
    if (entered && v.speed > 4) { const axis = Math.abs(v.vx) > Math.abs(v.vz) ? 'x' : 'z'; if (Signals.state(n, axis) === 2) { this.end(false, 'Through a red light'); return; } }
    if (!this.run) return;
    // the route
    const c = R.cps[R.i];
    if (c && Math.hypot(v.x - c.x, v.z - c.z) < (c.end ? 6 : 11)) {
      if (c.end) { if (v.speed < 0.6) this.end(true); }
      else { R.i++; this.showCp(); }
    }
    if (R.t > 360) this.end(false, 'Out of time');
  },
  end(pass, why) {
    const R = this.run;
    if (!R) return;
    this.run = null;
    Markers.clearPrefix('dmv-'); HUD.setWaypoint(null); HUD.mission(null);
    const v = R.v;
    if (v && !v.removed) v.clearPassenger();
    if (pass) {
      Save.d.licence = { day: Save.d.day || 0, faults: R.faults.length };
      Save.write();
      HUD.big && HUD.big('You passed!', R.faults.length ? `${R.faults.length} minor fault${R.faults.length > 1 ? 's' : ''}. Your driving licence comes in the post` : 'Not a single fault. Your driving licence comes in the post', 'ok');
      HUD.say('Examiner', 'Congratulations. Drive safe.', 3);
    } else {
      HUD.big && HUD.big('Test over', `${why}. You can book again any weekday`, '');
      HUD.say('Examiner', 'That\'s the end of the test, I\'m afraid.', 3);
    }
    if (v && !v.removed) { v.missionCar = true; this.car = v; }
  },
};
