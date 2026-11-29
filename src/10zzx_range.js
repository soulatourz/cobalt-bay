// ============================================================
// V191: the Ridge Gun Club. A covered firing line at the foot of Coyote Ridge, just up from the landing, shooting
// uphill into the slope: steel plates on a rack at twelve metres, pop-up targets out to sixty, a trap house off to
// the right for clays. By day the range officer by the hut runs three challenges ($50 each, the gun lent you, the
// ammo too): PLATES with a pistol (eight down, against the clock), LONG GUNCLUB with a rifle (six targets popping up
// one at a time, three seconds each) and CLAYS with a shotgun (ten thrown across in front of you). Bronze, silver,
// gold: each medal pays the first time you get it, and the shooting skill goes up. Shots on the range don't bring
// the police. Walk off the line and the challenge is over.
// ============================================================
const GUNCLUB = {
  x: -621, z: 1392, fee: 50, hours: [8, 19], pay: [0, 100, 250, 500],
  list: [
    { k: 'plates', name: 'Plates', gun: 'pistol', ammo: 40, desc: 'eight steel plates against the clock', medals: [18, 12, 8], time: true, limit: 30 },
    { k: 'long', name: 'Long range', gun: 'rifle', ammo: 30, desc: 'six targets out to sixty metres, three seconds each', medals: [4, 5, 6] },
    { k: 'clays', name: 'Clays', gun: 'shotgun', ammo: 30, desc: 'ten clays thrown across the range', medals: [5, 7, 9] },
  ],
};
const GC_MEDALS = ['', 'bronze', 'silver', 'gold'];
const GunClub = {
  on: null, officer: null, mesh: null, items: [],
  S() { return Save.d.range || (Save.d.range = { best: {}, runs: 0, earned: 0 }); },
  open() { const h = Time.hour; return h >= GUNCLUB.hours[0] && h < GUNCLUB.hours[1]; },
  gy(x, z) { return groundHeight(x, z); },
  init() {
    if (typeof RIDGE === 'undefined') return;
    const X = GUNCLUB.x, Z = GUNCLUB.z, B = new PBRBuilder(), wood = _c('#7a5a3a'), dark = _c('#3a2e24'), roof = _c('#5a5e62'), steel = _c('#8a8e92');
    const y0 = this.gy(X, Z);
    // the firing line: a counter in front of five places, a roof on posts over it
    B.box(X - 10, X + 10, y0 - 0.3, y0 + 1.0, Z - 0.5, Z - 0.1, wood, RM.wood);
    for (const x of [X - 10, X - 5, X, X + 5, X + 10]) for (const z of [Z - 0.3, Z + 3.4]) B.box(x - 0.08, x + 0.08, this.gy(x, z) - 0.3, y0 + 3.0, z - 0.08, z + 0.08, dark, RM.wood);
    B.box(X - 10.6, X + 10.6, y0 + 3.0, y0 + 3.15, Z - 0.9, Z + 3.9, roof, RM.metal);
    for (let k = -2; k <= 2; k++) B.box(X + k * 4 - 0.02, X + k * 4 + 0.02, y0 + 1.0, y0 + 2.4, Z - 0.35, Z - 0.25, dark, RM.wood);
    // the range officer's hut to the right, the sign on its roof
    const hx = X + 13, hz = Z + 2.5, hy = this.gy(hx, hz);
    B.box(hx - 1.4, hx + 1.4, hy - 0.3, hy + 2.5, hz - 1.2, hz + 1.2, _c('#c8b89a'), RM.wood);
    B.box(hx - 1.6, hx + 1.6, hy + 2.5, hy + 2.65, hz - 1.4, hz + 1.4, roof, RM.metal);
    B.box(hx - 1.5, hx + 1.5, hy + 2.65, hy + 3.3, hz - 0.05, hz + 0.05, _c('#1f3a2a'), RM.paint);
    // the plate rack at 12 m: a bar on two legs
    const pz = Z - 12, py = this.gy(X, pz);
    B.box(X - 4.4, X + 4.4, py + 0.82, py + 0.9, pz - 0.05, pz + 0.05, steel, RM.metal);
    for (const x of [X - 4.3, X + 4.3]) B.box(x - 0.04, x + 0.04, py - 0.2, py + 0.9, pz - 0.04, pz + 0.04, steel, RM.metal);
    // the trap house for the clays, off to the right front
    this.trap = { x: X + 14, z: Z - 18 }; const ty = this.gy(this.trap.x, this.trap.z);
    B.box(this.trap.x - 1.0, this.trap.x + 1.0, ty - 0.3, ty + 1.2, this.trap.z - 1.0, this.trap.z + 1.0, _c('#6a6e4a'), RM.paint);
    const m = this.mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'range' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // (the sign's words)
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#1f3a2a'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#f2e6c8'; g.font = '800 58px "Barlow Semi Condensed", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RIDGE GUN CLUB', 256, 66);
    const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.62), new THREE.MeshBasicMaterial({ map: st })); sign.position.set(hx, hy + 2.97, hz + 0.06); scene.add(sign);
    const sign2 = sign.clone(); sign2.rotation.y = Math.PI; sign2.position.z = hz - 0.06; scene.add(sign2);
    for (const b of [{ x0: X - 10, x1: X + 10, z0: Z - 0.5, z1: Z - 0.1, h: y0 + 1.0 }, { x0: hx - 1.4, x1: hx + 1.4, z0: hz - 1.2, z1: hz + 1.2, h: hy + 2.5 }, { x0: this.trap.x - 1, x1: this.trap.x + 1, z0: this.trap.z - 1, z1: this.trap.z + 1, h: ty + 1.2 }]) {
      const o = Object.assign(b, { kind: 'solid', isBox: true }); City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1);
    }
    this.askAt = { x: hx - 1.2, z: Z - 0.9 };
    // the targets: plates, pop-ups, clays (made once, shown as needed)
    const plateM = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5, metalness: 0.4 }), hitM = new THREE.MeshStandardMaterial({ color: 0xc8402e, roughness: 0.5, metalness: 0.4 });
    this.plates = [];
    for (let k = 0; k < 8; k++) {
      const x = X - 3.5 + k, g2 = new THREE.Group(), disc = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 20).rotateX(Math.PI / 2).translate(0, -0.18, 0), plateM);
      g2.add(disc); g2.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.02).translate(0, -0.06, 0), plateM)); g2.position.set(x, py + 0.9, pz); scene.add(g2);
      this.plates.push({ x, y: py + 0.9 - 0.18, z: pz, r: 0.15, g: g2, disc, down: false, fall: 0, plateM, hitM });
    }
    const pt = this.paperTex();
    this.pops = [[-5, 35], [4, 40], [-1, 47], [6, 52], [-7, 55], [1, 60]].map(([dx, d]) => {
      const x = X + dx, z = Z - d, y = this.gy(x, z), g2 = new THREE.Group();
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9).translate(0, 0.45, 0), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9, side: THREE.DoubleSide }));
      g2.add(face); g2.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08).translate(0, -0.25, 0), new THREE.MeshStandardMaterial({ color: 0x3a2e24 })));
      g2.position.set(x, y + 0.5, z); g2.rotation.x = -Math.PI / 2; scene.add(g2);
      return { x, y: y + 0.5 + 0.45, z, r: 0.4, g: g2, up: 0, want: 0, hit: false };
    });
    this.clayGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.03, 14); this.clayMat = new THREE.MeshStandardMaterial({ color: 0xf26a1a, roughness: 0.6 });
    this.clays = [];
  },
  paperTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, 128, 160);
    for (const [r, col] of [[56, '#1a1a1a'], [44, '#e8dcc0'], [32, '#1a1a1a'], [20, '#e8dcc0'], [9, '#c8402e']]) { g.fillStyle = col; g.beginPath(); g.arc(64, 80, r, 0, TAU); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  // ---------- the officer at the hut ----------
  update(dt) {
    if (!this.mesh) return;
    const P = Player, near = d2(P.x, P.z, GUNCLUB.x, GUNCLUB.z) < 200 * 200;
    const want = near && this.open();
    if (want && (!this.officer || this.officer.removed)) {
      this.officer = Peds.spawnAt(this.askAt.x + 0.9, this.askAt.z - 0.3, { tag: 'range', noMind: true, force: true, h: -Math.PI / 2, look: fillLook({ shirt: '#c86a2a', pants: '#3a3a2a', hat: 'cap', jacket: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (this.officer) this.officer.state = 'guard';
    } else if (!want && this.officer && !this.on) { if (!this.officer.removed) this.officer.remove(); this.officer = null; }
    if (this.on) this.tick(dt);
    this.animate(dt);
  },
  next() { const S = this.S(); return GUNCLUB.list.find(c => !(S.best[c.k] && S.best[c.k].medal >= 3)) || GUNCLUB.list[(S.runs || 0) % 3]; },
  atHut() { const P = Player; return this.askAt && !this.on && this.open() && !P.vehicle && P.state === 'foot' && d2(P.x, P.z, this.askAt.x, this.askAt.z) < 2.2 * 2.2; },
  prompt(key) {
    if (!this.atHut()) return null;
    const C = this.next(), b = this.S().best[C.k];
    return `${key('E')} Ridge Gun Club: ${C.name}, ${C.desc} (${fmtMoney(GUNCLUB.fee)}, a ${WEAPONS[C.gun].name.toLowerCase()} lent you)${b && b.medal ? ` · your best: ${GC_MEDALS[b.medal]}` : ''}`;
  },
  interact() {
    if (!this.atHut()) return false;
    if (!Money.can(GUNCLUB.fee)) { HUD.toast(`It's ${fmtMoney(GUNCLUB.fee)} a go: you don't have it`); return true; }
    this.start(this.next());
    return true;
  },
  start(C) {
    Money.pay(GUNCLUB.fee);
    // (the club's gun, for now: what you had goes back after)
    const k = C.gun, a = Save.d.arms[k];
    const keep = { k, arm: { ...a }, carry: Save.d.carry, cur: Arsenal.cur, mag: Arsenal.mag[k] };
    a.own = true; a.ammo = C.ammo; Arsenal.mag[k] = Math.min(GunMods.mag(k), C.ammo);
    if (Arsenal.long(k)) Save.d.carry = k;
    Arsenal.cur = k; Player.onSwitch(); HUD.weaponStrip();
    const P = Player; P.place(GUNCLUB.x, GUNCLUB.z + 0.6, Math.PI); CameraRig.yaw = 0; CameraRig.pitch = 0.05;
    this.on = { C, keep, t: -3.01, hits: 0, shots: 0, done: false, hud: 0, i: 0, next: 0, thrown: 0 };
    // (everything reset: plates up, pop-ups down)
    for (const p of this.plates) { p.down = false; p.fall = 0; p.disc.material = p.plateM; }
    for (const q of this.pops) { q.want = 0; q.hit = false; q.shown = false; }
    for (const c of this.clays) scene.remove(c.m); this.clays.length = 0;
    this.order = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
    HUD.mission('Ridge Gun Club', `${C.name}: get ready`);
  },
  tick(dt) {
    const R = this.on, C = R.C, P = Player;
    if (P.vehicle || P.state !== 'foot' || d2(P.x, P.z, GUNCLUB.x, GUNCLUB.z + 0.6) > 6 * 6) { this.end('You left the line'); return; }
    const t0 = R.t; R.t += dt;
    if (t0 < 0) {
      const c0 = Math.ceil(-t0), c1 = Math.ceil(-R.t);
      if (c1 !== c0) { if (R.t < 0) { HUD.big(String(c1), C.name, ''); Audio.beep && Audio.beep(false); } else { HUD.big('GO', C.desc, 'good'); Audio.beep && Audio.beep(true); } }
      return;
    }
    if (R.done) { if ((R.doneT -= dt) <= 0) this.end(null); return; }
    if (C.k === 'plates') {
      const left = this.plates.filter(p => !p.down).length;
      if (!left) this.finish(R.t); else if (R.t > C.limit) this.finish(null);
    } else if (C.k === 'long') {
      // one at a time: up for three seconds, a breath between
      R.next -= dt;
      const cur = this.pops[this.order[R.i]];
      if (R.i < 6 && R.next <= 0) {
        if (cur.want === 0 && !cur.shown) { cur.want = 1; cur.shown = true; cur.hit = false; R.next = 3; }
        else { cur.want = 0; R.i++; R.next = 0.7; }
      }
      if (R.i >= 6 && R.next <= 0) this.finish(R.hits);
    } else if (C.k === 'clays') {
      R.next -= dt;
      if (R.thrown < 10 && R.next <= 0) { R.next = 2.3; R.thrown++; this.throwClay(); }
      if (R.thrown >= 10 && !this.clays.some(c => !c.done)) this.finish(R.hits);
    }
    if ((R.hud -= dt) <= 0) {
      R.hud = 0.1;
      const g = C.medals[2];
      HUD.mission(`Ridge Gun Club · ${C.name}`, C.k === 'plates' ? `${8 - this.plates.filter(p => !p.down).length} of 8 down · ${R.t.toFixed(1)} s · gold under ${g} s` : C.k === 'long' ? `${R.hits} hit · target ${Math.min(6, R.i + 1)} of 6 · gold ${g}` : `${R.hits} of ${R.thrown} · gold ${g} of 10`);
    }
  },
  throwClay() {
    const T = this.trap, y = this.gy(T.x, T.z) + 1.3, m = new THREE.Mesh(this.clayGeo, this.clayMat);
    m.castShadow = true; scene.add(m);
    this.clays.push({ x: T.x - 0.8, y, z: T.z, vx: rand(-15, -12), vy: rand(7.5, 9.5), vz: rand(-2.5, 1.5), m, done: false, hit: false, spin: rand(8, 14) });
    Audio.hit && Audio.hit(0.08, T.x, T.z);
  },
  // the targets moving: plates falling, pop-ups turning up and down, clays in the air
  animate(dt) {
    for (const p of this.plates) { if (p.down && p.fall < 1) { p.fall = Math.min(1, p.fall + dt * 4); p.g.rotation.x = p.fall * 1.4; } else if (!p.down) p.g.rotation.x = 0; }
    for (const q of this.pops) { q.up = damp(q.up, q.want && !q.hit ? 1 : 0, 9, dt); q.g.rotation.x = -Math.PI / 2 * (1 - q.up); q.g.visible = q.up > 0.02 || !!this.on; }
    for (let i = this.clays.length - 1; i >= 0; i--) {
      const c = this.clays[i];
      if (!c.done) {
        c.vy -= 9.8 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
        c.m.position.set(c.x, c.y, c.z); c.m.rotation.set(0.3, (c.rot = (c.rot || 0) + c.spin * dt), 0.2);
        if (c.y < this.gy(c.x, c.z) + 0.05) { c.done = true; c.gone = 1.5; }
      } else if ((c.gone -= dt) <= 0) { scene.remove(c.m); this.clays.splice(i, 1); }
    }
  },
  // a shot down the range (07c_weapons.js asks): the first target the ray meets, before whatever else it hits
  ray(ox, oy, oz, dx, dy, dz, maxT) {
    if (!this.on || this.on.t < 0) return null;
    let best = null, bt = maxT;
    const test = (x, y, z, r, o) => {
      const lx = x - ox, ly = y - oy, lz = z - oz, t = lx * dx + ly * dy + lz * dz;
      if (t < 0 || t > bt) return;
      const qx = lx - dx * t, qy = ly - dy * t, qz = lz - dz * t;
      if (qx * qx + qy * qy + qz * qz < r * r) { bt = t; best = { o, t }; }
    };
    const k = this.on.C.k;
    if (k === 'plates') for (const p of this.plates) if (!p.down) test(p.x, p.y, p.z, p.r, p);
    if (k === 'long') for (const q of this.pops) if (q.want && !q.hit && q.up > 0.6) test(q.x, q.y, q.z, q.r, q);
    if (k === 'clays') for (const c of this.clays) if (!c.done) test(c.x, c.y, c.z, 0.16, c);
    return best;
  },
  hit(A) {
    const o = A.o, R = this.on; if (!R) return;
    if (this.plates.includes(o)) { o.down = true; o.disc.material = o.hitM; Audio.hit && Audio.hit(0.12, o.x, o.z); FX.sparks && FX.sparks(o.x, o.y, o.z + 0.05, 4); }
    else if (this.pops.includes(o)) { o.hit = true; R.hits++; FX.dust(o.x, o.y, o.z, 4, [0.85, 0.8, 0.7]); }
    else { o.done = true; o.gone = 0; o.m.visible = false; R.hits++; FX.dust(o.x, o.y, o.z, 10, [0.95, 0.42, 0.1]); }
    Skills.add('shooting', 0.15);
  },
  finish(score) {
    const R = this.on, C = R.C, S = this.S(); if (R.done) return;
    R.done = true; R.doneT = 2.2;
    // the medal: for plates by the time (all eight down), for the others by hits
    let medal = 0;
    if (C.time) { if (score !== null) medal = score <= C.medals[2] ? 3 : score <= C.medals[1] ? 2 : score <= C.medals[0] ? 1 : 0; }
    else medal = score >= C.medals[2] ? 3 : score >= C.medals[1] ? 2 : score >= C.medals[0] ? 1 : 0;
    const prev = S.best[C.k] || { medal: 0, score: null };
    const pay = GUNCLUB.pay[medal] - GUNCLUB.pay[prev.medal] > 0 ? GUNCLUB.pay[medal] - GUNCLUB.pay[prev.medal] : 0;
    const better = C.time ? score !== null && (prev.score === null || score < prev.score) : score > (prev.score || 0);
    S.best[C.k] = { medal: Math.max(medal, prev.medal), score: better ? (C.time ? +score.toFixed(2) : score) : prev.score };
    S.runs = (S.runs || 0) + 1;
    if (pay) { Game.addCash(pay); S.earned += pay; }
    Skills.add('shooting', 1 + medal);
    const what = C.time ? (score === null ? 'Out of time' : `${score.toFixed(2)} s`) : `${score} of ${C.k === 'long' ? 6 : 10}`;
    HUD.big(medal ? `${GC_MEDALS[medal][0].toUpperCase()}${GC_MEDALS[medal].slice(1)}` : 'No medal', `${C.name}: ${what}${pay ? ` · +${fmtMoney(pay)}` : ''}`, medal ? 'good' : 'bad');
    if (medal === 3 && prev.medal < 3 && GUNCLUB.list.every(c => (S.best[c.k] || {}).medal >= 3) && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: 'Gold on all three at the Ridge Gun Club 🎯🥇', likes: 110 });
  },
  end(msg) {
    const R = this.on; if (!R) return;
    this.on = null; HUD.mission(null);
    if (msg) HUD.toast(msg);
    for (const q of this.pops) { q.want = 0; q.shown = false; }
    // (the club's gun back over the counter; yours as it was)
    const K = R.keep; Save.d.arms[K.k] = K.arm; Save.d.carry = K.carry; Arsenal.mag[K.k] = K.mag || 0;
    Arsenal.cur = Arsenal.owned(K.cur) ? K.cur : 'fists'; Arsenal.fix(); Player.onSwitch(); HUD.weaponStrip();
  },
  blips() { return this.mesh && this.open() ? [{ x: GUNCLUB.x + 12, z: GUNCLUB.z + 2, glyph: '🎯', color: '#c8402e', small: true, name: 'Ridge Gun Club', desc: `By day: plates, long range and clays (${fmtMoney(GUNCLUB.fee)} a go, the gun lent you)` }] : []; },
};
