// ============================================================
// The drive-thru, run (02o_drivethru.js lays it out, 04o_drivethru.js draws it). Cars come through the lane all day
// (a queue at lunch and dinner, the odd one late at night): each stops at the menu board, orders, rolls up to the
// window, waits for its bag and drives out onto the avenue. You join the line like anyone else: stop at the board
// and T orders (the speaker reads it back), pull up to the window, pay, and the worker leans out with your bag. It
// rides on the passenger seat till you stop somewhere and T has you eat it in the car (watched through the side
// glass from just outside the door; T again, or driving off, finishes it).
// ============================================================
const DTRU = { crawl: 3.0, out: 5.5, acc: 2.6, gap: 1.1, board: [5, 9], win: [6, 11], near: 150, spawnT: [10, 28] };
const DriveThru = {
  q: [], order: null, bag: null, eat: null, hand: null, att: null, spawnT: 4,
  // ---------- where things are ----------
  D() { return City.driveThrus[0] || null; },
  // the driver's head of a car, across the lane (x) and the car's place along it (its middle)
  driverX(v) { const s = v.model.seat; return v.local(s[0], s[2])[0]; },
  inLane(v, D) { return Math.abs(v.cz - D.zl) < 1.9 && v.cx > D.x0 - SW && v.cx < D.x1 + SW + 1 && Math.abs(wrapAngle(v.h + Math.PI / 2)) < 0.8; },
  // a queued car's middle when its driver's at x
  stopFor(c, x) { return x + c.v.model.seat[2]; },
  // how many come through, by the hour (closed from one till six)
  wanted() {
    const h = Time.hour;
    if (!shopOpenAt(DRIVE_SIGN, h)) return 0;
    if ((h >= 11.5 && h < 14) || (h >= 17.5 && h < 20.5)) return 4;
    if (h >= 22 || h < 6.5) return 1;
    return 2;
  },
  // ---------- every frame ----------
  update(dt) {
    const D = this.D(); if (!D) return;
    const near = d2((D.x0 + D.x1) / 2, D.zl, Player.x, Player.z) < DTRU.near * DTRU.near;
    this.worker(D, near);
    // the queue: arrivals at the entry, everyone moving up, the ones done driving off
    if (near && (this.spawnT -= dt) <= 0) { this.spawnT = rand(...DTRU.spawnT); if (this.q.length < this.wanted()) this.arrive(D); }
    this.queue(D, dt);
    if (!near && this.q.length && d2((D.x0 + D.x1) / 2, D.zl, Player.x, Player.z) > 260 * 260) { for (const c of this.q) if (!c.v.removed) c.v.remove(); this.q = []; }
    this.handTick(D, dt);
    this.eatTick(dt);
    // (the first time into the lane: how it works)
    if (Player.vehicle && this.inLane(Player.vehicle, D) && Player.vehicle.cx < D.x1 - 1) HUD.hint('drivethru', 'The drive-thru: stop at the menu board and press T to order, then pull up to the window to pay and pick it up.');
    // (the bag goes with the car it's in)
    if (this.bag && (this.bag.v.removed || this.bag.v.dead)) this.bag = null;
  },
  // a car turns in at the entry (nobody watching it appear)
  arrive(D) {
    const x = D.lane.entry - 1.5, z = D.zl;
    if (Traffic.visible(x, z, 0.2) && d2(x, z, camera.position.x, camera.position.z) < 90 * 90) return;
    if (Vehicles.list.some(o => Math.abs(o.cz - z) < 2.2 && Math.abs(o.cx - x) < 6)) return;
    const type = pick(['sedan', 'compact', 'suv', 'sedan', 'compact', 'pickup', 'ssedan', 'coupe', 'van', 'muscle']);
    if (!VTYPES[type]) return;
    const T = VTYPES[type], h = -Math.PI / 2;
    const v = Vehicles.spawn(type, x - Math.sin(h) * T.mo, z - Math.cos(h) * T.mo, h, {});
    v.driver = 'npc'; v.asleep = true; v.dtCar = true; v.drvLook = randomLook();
    if (Math.random() < 0.3) v.paxLook = randomLook();
    this.q.push({ v, s: v.cx, sp: 0, st: 'q', t: 0, dwell: 0 });
  },
  // everyone in the lane moves up toward their next stop, a car's length behind whoever's in front (you included)
  queue(D, dt) {
    for (const c of [...this.q]) if (c.v.removed || c.v.dead || c.v.isPlayer) { this.q.splice(this.q.indexOf(c), 1); if (!c.v.removed && !c.v.dead && !c.v.isPlayer) this.release(c); }
    // (front of the line first: the furthest along, west)
    const cars = this.q.slice().sort((a, b) => a.s - b.s);
    const pv = Player.vehicle && this.inLane(Player.vehicle, D) ? Player.vehicle : null;
    const boardX = D.board.x, winX = D.win.x;
    for (const c of cars) {
      const v = c.v, L = v.t.L;
      c.t += dt;
      // the stop it's making for
      let target;
      if (c.st === 'q') target = this.stopFor(c, boardX);
      else if (c.st === 'board') target = c.s;
      else if (c.st === 'q2') target = this.stopFor(c, winX);
      else if (c.st === 'win') target = c.s;
      else target = D.lane.exit;
      // a car's length behind the one in front (the queue, and you)
      let ahead = -Infinity;
      for (const o of cars) if (o !== c && o.s < c.s - 0.05) ahead = Math.max(ahead, o.s + o.v.t.L / 2);
      if (pv && pv.cx < c.s - 0.05) ahead = Math.max(ahead, pv.cx + pv.t.L / 2);
      if (ahead > -Infinity) target = Math.max(target, ahead + DTRU.gap + L / 2);
      // (stuck behind you a while, and you're not ordering or picking up: a tap on the horn)
      const blockedByYou = pv && pv.cx < c.s && Math.abs(pv.cx + pv.t.L / 2 + DTRU.gap + L / 2 - target) < 0.3 && !this.at(D, pv);
      c.wait = blockedByYou && c.sp < 0.05 ? (c.wait || 0) + dt : 0;
      if (c.wait > 9 && (c.honkT = (c.honkT || 0) - dt) <= 0) { c.honkT = rand(6, 11); Audio.horn && Audio.horn(v.x, v.z, 0.35); }
      // move toward it: speed up to a crawl (out on the road, faster), ease to a stop on the mark
      const dist = c.s - target, vmax = c.st === 'out' ? DTRU.out : DTRU.crawl;
      const want = dist > 0.02 ? Math.min(vmax, Math.sqrt(2 * DTRU.acc * dist)) : 0;
      c.sp = want > c.sp ? Math.min(want, c.sp + DTRU.acc * dt) : want;
      const ds = Math.min(dist > 0 ? dist : 0, c.sp * dt);
      c.s -= ds;
      this.place(c, D, ds);
      // arrived: order, wait, drive off
      const stopped = c.sp < 0.05 && Math.abs(c.s - target) < 0.08;
      if (c.st === 'q' && stopped && Math.abs(this.driverX(v) - boardX) < 0.25) { c.st = 'board'; c.t = 0; c.dwell = rand(...DTRU.board); }
      else if (c.st === 'board' && c.t > c.dwell) { c.st = 'q2'; c.t = 0; }
      else if (c.st === 'q2' && stopped && Math.abs(this.driverX(v) - winX) < 0.25) { c.st = 'win'; c.t = 0; c.dwell = rand(...DTRU.win); }
      else if (c.st === 'win' && c.t > c.dwell) { c.st = 'out'; c.t = 0; }
      else if (c.st === 'out' && c.s < D.x0 - SW + 1) { this.q.splice(this.q.indexOf(c), 1); this.release(c); }
    }
  },
  // where a queued car is: square in the lane, its wheels turning as it rolls
  place(c, D, ds) {
    const v = c.v, h = -Math.PI / 2;
    v.h = h; v.x = c.s - Math.sin(h) * v.t.mo; v.z = D.zl - Math.cos(h) * v.t.mo;
    v.vx = v.vz = v.w = 0; v.asleep = true; v.y = groundHeight(v.x, v.z);
    v.wheelSpin = (v.wheelSpin || 0) + ds / v.t.wr;
    v.brakeOn = c.sp < 0.3;
  },
  // out of the lane and onto the avenue, turning right into the northbound lane, like any other car
  release(c) {
    const v = c.v, D = this.D();
    v.asleep = false; v.vx = Math.sin(v.h) * Math.max(2.5, c.sp); v.vz = Math.cos(v.h) * Math.max(2.5, c.sp);
    const n0 = [D.bi, D.bj + 1], n1 = [D.bi, D.bj];
    if (nodeValid(n0[0], n0[1]) && nodeValid(n1[0], n1[1])) { Traffic.makeTrafficAI(v, [n0, n1]); if (v.drvLook) v.ai.look = v.drvLook; v.traffic = true; }
  },
  // ---------- the worker at the window ----------
  worker(D, near) {
    const a = this.att;
    if (a && (a.removed || a.dead)) { this.att = null; return; }
    if (!a && near && shopOpenAt(DRIVE_SIGN, Time.hour)) {
      const Br = DRIVE_BRANDS[D.brand];
      const look = fillLook({ shirt: Br.a, pants: '#1e2024', jacket: false, hat: 'cap', hatCol: Br.a, carry: null, phone: false, wealth: 1, apron: false });
      this.att = Peds.spawnAt(D.win.x, D.win.z + 0.72, { look, h: Math.PI, state: 'idle', tag: 'drive', noMind: true });
      this.att.timer = 1e9;
    } else if (a && (!near || !shopOpenAt(DRIVE_SIGN, Time.hour))) { a.remove(); this.att = null; }
    else if (a && a.state === 'idle') {
      // (turned to the window when there's a car at it, back to the kitchen now and then)
      const atWin = this.q.some(c => c.st === 'win') || (this.hand && this.hand.ph !== 'done');
      a.wantH = a.standH = atWin || Math.sin(Game.time * 0.35) > -0.3 ? Math.PI : 0;
      a.anim.gest = this.hand && this.hand.ph === 'out' ? 0.8 : atWin ? 0.3 : 0;
    }
  },
  // ---------- you ----------
  // where your car is in the lane: at the board, at the window
  at(D, v) {
    if (!v || v.t.moto || v.t.air || v.t.boat || !this.inLane(v, D) || v.speed > 0.8) return null;
    const dx = this.driverX(v);
    if (Math.abs(dx - D.board.x) < 1.4) return 'board';
    if (Math.abs(dx - D.win.x) < 1.2) return 'win';
    return null;
  },
  // T in the car: order at the board; with the bag, eat it (stopped anywhere); while eating, finish it
  tryT() {
    const D = this.D(), v = Player.vehicle;
    if (!v) return false;
    if (this.eat) { this.finishEat(); return true; }
    const where = D && this.at(D, v);
    if (where === 'board') { this.menu(D); return true; }
    if (this.bag && this.bag.v === v && v.speed < 0.5 && !this.hand) { this.startEat(); return true; }
    return false;
  },
  prompt(key) {
    const D = this.D(), v = Player.vehicle;
    if (!v) return null;
    if (this.eat) return `${key('T')} Finish eating`;
    if (this.hand) return null;
    const where = D && this.at(D, v);
    if (where === 'board') {
      if (!shopOpenAt(DRIVE_SIGN, Time.hour)) return 'Comet Burger: closed (open six till one)';
      return this.order ? `${key('T')} Change your order (${this.order.it.name})` : `${key('T')} Order at the speaker`;
    }
    if (where === 'win') return this.order ? 'At the window...' : 'Order at the board first';
    if (this.bag && this.bag.v === v && v.speed < 0.5 && !v.t.moto) return `${key('T')} Eat in the car (${this.bag.it.name.replace(/^#\d /, '')})`;
    return null;
  },
  // the menu, read off the board: pick one, the speaker reads it back
  menu(D) {
    if (!shopOpenAt(DRIVE_SIGN, Time.hour)) { HUD.toast('Nobody on the speaker. Comet Burger opens at six.'); return; }
    Audio.ui && Audio.ui();
    HUD.openShop('custom', {
      title: 'Comet Burger',
      sub: '"Welcome to Comet Burger, what can I get you?" Pay at the window.',
      items: () => DRIVE_MENU.filter(it => !it.head).map(it => ({ id: 'dt' + it.id, name: it.name, desc: it.meal === 'burger' ? 'In the bag with a drink' + (it.id[0] === 'c' ? ' and fries' : '') : it.meal === 'fries' ? 'Hot and salty' : 'With a straw', price: 0, btnText: '$' + it.price.toFixed(2), custom: () => this.place2(D, it) })),
    });
  },
  place2(D, it) {
    this.order = { D, it };
    HUD.say('Speaker', `"One ${it.name.replace(/^#\d /, '')}. That'll be $${it.price.toFixed(2)}, please pull up to the window."`, 4);
  },
  // at the window: pay, and the bag comes out (the worker leans out with it)
  handTick(D, dt) {
    const v = Player.vehicle, H = this.hand;
    if (!H) {
      if (this.order && v && this.at(D, v) === 'win' && this.att) {
        const it = this.order.it;
        if (!Money.pay(it.price)) { HUD.toast('"Card declined. Sorry." (not enough money)'); this.order = null; return; }
        Audio.cash && Audio.cash();
        this.hand = { ph: 'out', t: 0, it, v, mesh: this.bagMesh(D) };
        scene.add(this.hand.mesh);
      }
      return;
    }
    H.t += dt;
    const m = H.mesh, w = D.win, [hx, hz] = H.v.local(H.v.model.seat[0] + 0.5, H.v.model.seat[2]);
    if (H.ph === 'out') {
      // from the counter, out of the window and in at your window
      const k = smooth01(Math.min(1, H.t / 1.3));
      m.position.set(lerp(w.x, hx, k), CURB + 1.05 + Math.sin(k * Math.PI) * 0.15, lerp(w.z + 0.35, hz, k));
      if (H.t > 1.7) { H.ph = 'done'; scene.remove(m); this.order = null; this.giveBag(H.v, H.it); this.hand = null; HUD.toast('"Here you go. Enjoy!"'); HUD.hint('carmeal', 'The bag rides on the passenger seat. Stop anywhere and press T to eat in the car.'); }
    }
    if (v !== H.v) { scene.remove(m); this.hand = null; }
  },
  // the bag on the passenger seat
  giveBag(v, it) {
    this.dropBag();
    const m = this.bagMesh(this.D()), s = v.model.seat;
    m.position.set(-s[0], s[1] + 0.32, s[2]);
    v.body.add(m);
    this.bag = { it, v, mesh: m };
    Save.d.stats.driveThru = (Save.d.stats.driveThru || 0) + 1;
  },
  dropBag() { if (this.bag && this.bag.mesh && this.bag.mesh.parent) this.bag.mesh.parent.remove(this.bag.mesh); this.bag = null; },
  bagMesh(D) {
    const g = new THREE.Group(), M = this.mats();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.17), M.bag); b.position.y = 0.15; g.add(b);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.262, 0.05, 0.12), M.bag); top.position.y = 0.32; g.add(top);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), M.sticker); st.position.set(0, 0.16, 0.0855); g.add(st);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  },
  mats() {
    if (this.M) return this.M;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d'), Br = DRIVE_BRANDS.comet;
    g.fillStyle = Br.a; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
    DriveGfx.comet(g, Br, 74, 60, 34);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    this.M = {
      bag: new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.92 }),
      sticker: new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, transparent: true }),
      cup: new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.6 }),
      band: new THREE.MeshStandardMaterial({ color: new THREE.Color(Br.a), roughness: 0.6 }),
      lid: new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.35 }),
      straw: new THREE.MeshStandardMaterial({ color: new THREE.Color(Br.c), roughness: 0.5 }),
      fries: new THREE.MeshStandardMaterial({ color: 0xf2c050, roughness: 0.7 }),
      carton: new THREE.MeshStandardMaterial({ color: 0xc8281e, roughness: 0.6 }),
    };
    return this.M;
  },
  // what you hold: the burger, the fries in their carton, a cup with a lid and a straw
  prop(meal) {
    const M = this.mats();
    if (meal === 'burger') return MealProps.burger();
    const g = new THREE.Group();
    if (meal === 'fries') {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.04), M.carton); c.position.y = 0.0; g.add(c);
      for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.008), M.fries); f.position.set(-0.026 + (k % 5) * 0.013, 0.06 + (k % 3) * 0.008, -0.01 + Math.floor(k / 5) * 0.018); f.rotation.z = (k % 3 - 1) * 0.15; g.add(f); }
      return g;
    }
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.15, 16), M.cup); g.add(cup);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0455, 0.041, 0.05, 16, 1, true), M.band); band.position.y = 0.01; g.add(band);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.012, 16), M.lid); lid.position.y = 0.081; g.add(lid);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), M.straw); straw.position.set(0.012, 0.13, 0); straw.rotation.z = -0.15; g.add(straw);
    return g;
  },
  blips() {
    const D = this.D(); if (!D) return [];
    return [{ x: D.x1 - 2, z: D.zl, glyph: '\u{1F354}', color: '#f28a22', small: true, name: 'Comet Burger', desc: shopOpenAt(DRIVE_SIGN, Time.hour) ? 'Drive-thru: order at the board, pick up at the window' : 'Drive-thru: closed (open six till one)' }];
  },
  // ---------- eating in the car ----------
  startEat() {
    const B = this.bag, v = Player.vehicle; if (!B || !v) return;
    const meal = B.it.meal;
    if (B.mesh && B.mesh.parent) B.mesh.parent.remove(B.mesh);
    const held = this.prop(meal);
    scene.add(held);
    // (a combo: the burger, a sip of the drink in between; on its own, just the thing)
    this.eat = { it: B.it, v, t: 0, dur: meal === 'burger' ? 14 : 9, held, bites: 0, face: null, cup: B.it.id[0] === 'c' ? this.prop('drink') : null };
    if (this.eat.cup) { scene.add(this.eat.cup); this.eat.cup.visible = false; }
    this.bag = null;
  },
  eatTick(dt) {
    const E = this.eat; if (!E) return;
    E.t += dt;
    const v = Player.vehicle;
    if (v !== E.v || v.speed > 1.2 || E.t > E.dur) this.finishEat();
  },
  finishEat() {
    const E = this.eat; if (!E) return;
    scene.remove(E.held); if (E.cup) scene.remove(E.cup);
    this.eat = null;
    const P = Player, it = E.it;
    P.health = Math.min(P.maxHealth, P.health + it.heal);
    HUD.toast(`${it.meal === 'burger' ? (it.id[0] === 'c' ? 'A ' + it.name.replace(/^#\d /, '').replace(' combo', '') + ', fries and a soda, in the car. Just what you needed.' : 'A cheeseburger in the car. Just right.') : it.meal === 'fries' ? 'Hot fries, straight from the bag.' : it.meal === 'shake' ? 'A chocolate shake, through the straw.' : 'An iced coffee. Better already.'}  +${it.heal} health`);
    Game.stat && Game.stat('meals');
    Physique.ate('fast');
  },
  // the hands while you eat (after the seat's pose): the right one brings the food up for a bite every few seconds,
  // a sip from the cup in the left between bites; the face chews
  eatIK(P, v, dt) {
    const E = this.eat; if (!E || v !== E.v) return;
    const rig = P.rig, W = rig.w, t = E.t, h = v.h;
    const fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
    const mouth = _dtv.set(0, 0.075, 0.1).applyMatrix4(W[2]);
    const J = rig.pts, shY = (J[J_SHL * 3 + 1] + J[J_SHR * 3 + 1]) / 2, shX = (J[J_SHL * 3] + J[J_SHR * 3]) / 2, shZ = (J[J_SHL * 3 + 2] + J[J_SHR * 3 + 2]) / 2;
    // (between bites the food's held low over the lap, the cup in the other hand)
    const R = [shX + fx * 0.32 - lx * 0.1, shY - 0.3, shZ + fz * 0.32 - lz * 0.1], Lr = [shX + fx * 0.32 + lx * 0.14, shY - 0.32, shZ + fz * 0.32 + lz * 0.14];
    const M = [mouth.x + fx * 0.05, mouth.y - 0.025, mouth.z + fz * 0.05];
    const ease = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
    let rh = R, lh = Lr, bite = 0, chew = 0, sip = 0;
    const u = (t - 0.5) % 3.6, cyc = Math.floor((t - 0.5) / 3.6);
    if (t < 0.5) rh = R;
    else if (u < 0.5) rh = ease(R, M, smooth01(u / 0.5));
    else if (u < 0.95) { rh = M; bite = Math.sin((u - 0.5) / 0.45 * Math.PI); }
    else if (u < 1.45) rh = ease(M, R, smooth01((u - 0.95) / 0.5));
    if (u >= 0.95 && u < 2.4) chew = 1;
    if (u >= 0.55 && E.lastBite !== cyc && t > 0.5) { E.lastBite = cyc; E.bites++; Meals.munch && Meals.munch(P.x, P.z); }
    if (E.cup && cyc % 2 === 1 && u > 2.0 && u < 3.4) {
      const k = u - 2.0;
      if (k < 0.4) lh = ease(Lr, M, smooth01(k / 0.4)); else if (k < 1.0) { lh = M; sip = 1; } else lh = ease(M, Lr, smooth01((k - 1.0) / 0.4));
    }
    rig.armIK(1, rh[0], rh[1], rh[2], -lx * 0.55, -0.8, -lz * 0.55);
    if (E.cup) rig.armIK(0, lh[0], lh[1], lh[2], lx * 0.55, -0.8, lz * 0.55);
    rig.updatePoints();
    E.face = [0.15, Math.max(bite * 0.4, chew * (0.05 + 0.1 * Math.abs(Math.sin(t * 9))), sip * 0.08), 0];
    const fist = rig.fist;
    if (E.held) { const k = E.it.meal === 'burger' ? Math.max(0.3, 1 - E.bites * 0.2) : 1; E.held.position.set(fist[1].x - lx * 0.01, fist[1].y + 0.015, fist[1].z - lz * 0.01); E.held.rotation.set(0, h + Math.PI / 2, 0); E.held.scale.setScalar(k); }
    if (E.cup) { E.cup.visible = true; E.cup.position.set(fist[0].x, fist[0].y - 0.04, fist[0].z); E.cup.rotation.set(0, h, 0); }
  },
  // watching you eat: just outside the driver's door and a little ahead, looking in at you through the side glass,
  // drifting slowly
  camera(dt) {
    const E = this.eat; if (!E) return false;
    const v = E.v, s = v.model.seat, [hx, hz] = v.local(s[0], s[2]);
    const k = Math.min(1, E.t / 1.2), drift = Math.sin(E.t * 0.3) * 0.18;
    const [cx, cz] = v.local(v.t.Wd / 2 + 0.75, s[2] + 1.15 + drift);
    const C = this.cam || (this.cam = { pos: camera.position.clone(), look: new THREE.Vector3(hx, v.y + 1.2, hz) });
    if (E.t < dt * 1.5) { C.pos.copy(camera.position); C.look.set(hx, v.y + 1.2, hz); }
    C.pos.x = damp(C.pos.x, cx, 2.6, dt); C.pos.y = damp(C.pos.y, v.y + s[1] + 1.05, 2.6, dt); C.pos.z = damp(C.pos.z, cz, 2.6, dt);
    C.look.x = damp(C.look.x, hx, 4, dt); C.look.y = damp(C.look.y, v.y + s[1] + 0.95, 4, dt); C.look.z = damp(C.look.z, hz, 4, dt);
    camera.position.copy(C.pos); camera.lookAt(C.look);
    if (Math.abs(camera.fov - 50) > 0.05) { camera.fov = damp(camera.fov, 50, 4, dt); camera.updateProjectionMatrix(); FX.resize(); }
    void k;
    return true;
  },
};
const _dtv = new THREE.Vector3();
