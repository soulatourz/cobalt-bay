// ============================================================
// Beacon Pier, run (02t_pier.js lays it out, 04y_pier.js draws it). Open from ten in the morning till midnight.
// The rides: pay the operator at the gate (E) and you're on: the Beacon Wheel (round once, a stop at the top), the
// carousel (up on a horse), the Sea Swings (out over the deck as it spins up); each one plays out, E gets you off.
// The games: ring toss, hoops, the high striker: a timing meter (E at the right moment) and a prize if you win,
// carried while you're on the pier (the save keeps the count). The stands: corn dogs and lemonade, funnel cakes and
// churros, cotton candy and soft serve. People: the crowd strolling the midway, at the stands and the booths, along
// the rails; riders on the rides; the operators, the booth attendants calling people over, the vendors; people
// fishing off the end. The rides keep going on their own: the wheel loading a car at a time then going round, the
// carousel and the swings running and stopping to load.
// ============================================================
POSES.horse = mkPose({ ground: 0, hipY: 0.0, bodyPitch: -0.04, sX: 0.12, nX: 0.04, lFl0: -0.42, lAb0: 0.5, lYw0: 0.1, kFl0: 1.25, fFl0: 0.35, lFl1: -0.42, lAb1: 0.5, lYw1: -0.1, kFl1: 1.25, fFl1: 0.35, aFl0: -1.05, aAb0: 0.1, aYw0: 0.25, eFl0: -0.95, aFl1: -1.05, aAb1: 0.1, aYw1: 0.25, eFl1: -0.95 });
POSES.swingSit = mkPose({ ground: 0, hipY: 0.5, bodyPitch: -0.12, sX: 0.04, nX: 0.0, lFl0: -1.3, lAb0: 0.12, kFl0: 0.55, fFl0: 0.4, lFl1: -1.25, lAb1: 0.1, kFl1: 0.65, fFl1: 0.4, aFl0: -0.55, aAb0: 0.55, aYw0: 0.1, eFl0: -1.6, aFl1: -0.55, aAb1: 0.55, aYw1: 0.1, eFl1: -1.6 });
POSES.fishHold = mkPose({ sX: 0.08, nX: 0.12, aFl0: -0.85, aAb0: 0.12, aYw0: 0.35, eFl0: -0.7, aFl1: -0.7, aAb1: 0.1, aYw1: 0.3, eFl1: -0.9 });
// the games: holding a ring out, a ball up for the shot, the mallet over your head and down on the pad
POSES.prRing = mkPose({ sX: 0.06, aFl1: -1.05, aAb1: 0.12, aYw1: 0.1, eFl1: -0.55, aFl0: 0.05, aAb0: 0.15, eFl0: -0.3 });
POSES.prRingGo = mkPose({ sX: 0.14, aFl1: -1.65, aAb1: 0.1, aYw1: 0.05, eFl1: -0.08, aFl0: 0.05, aAb0: 0.15, eFl0: -0.3 });
POSES.prSet = mkPose({ sX: 0.0, nX: -0.12, aFl0: -2.1, aAb0: 0.3, aYw0: 0.55, eFl0: -1.95, aFl1: -2.1, aAb1: 0.3, aYw1: 0.55, eFl1: -1.95 });
POSES.prShot = mkPose({ sX: -0.04, nX: -0.2, aFl0: -2.75, aAb0: 0.18, aYw0: 0.25, eFl0: -0.25, aFl1: -2.75, aAb1: 0.18, aYw1: 0.25, eFl1: -0.25, kFl0: 0.18, kFl1: 0.18 });
POSES.prMalletUp = mkPose({ sX: -0.18, nX: -0.1, aFl0: -2.95, aAb0: 0.05, aYw0: 0.55, eFl0: -0.55, aFl1: -2.95, aAb1: 0.05, aYw1: 0.55, eFl1: -0.55 });
POSES.prMalletDown = mkPose({ sX: 0.55, nX: 0.25, kFl0: 0.35, kFl1: 0.35, lFl0: -0.3, lFl1: -0.3, aFl0: -0.85, aAb0: 0.05, aYw0: 0.6, eFl0: -0.15, aFl1: -0.85, aAb1: 0.05, aYw1: 0.6, eFl1: -0.15 });
// (the foods you can only get here, in the hand)
Object.assign(MealProps.more, {
  corndog() { const M = this.mats(), g = new THREE.Group(), d = this.mesh(new THREE.CapsuleGeometry(0.03, 0.11, 4, 10), M.pastry); d.rotation.z = Math.PI / 2; g.add(d); const st = this.mesh(this.cyl(0.004, 0.004, 0.14, 5), M.napkin, -0.12, 0, 0); st.rotation.z = Math.PI / 2; g.add(st); g.add(this.mesh(new THREE.BoxGeometry(0.1, 0.004, 0.012), M.mustard, 0.01, 0.031, 0)); return g; },
  cotton() { const g = new THREE.Group(), M = this.mats(); if (!M.cotton) M.cotton = new THREE.MeshStandardMaterial({ color: 0xf8a8d0, roughness: 1 }); const c = this.mesh(new THREE.SphereGeometry(0.075, 12, 10), M.cotton, 0.07, 0, 0); c.scale.set(1.2, 1, 1); g.add(c); const st = this.mesh(new THREE.ConeGeometry(0.012, 0.16, 6), M.napkin, -0.05, 0, 0); st.rotation.z = Math.PI / 2; g.add(st); return g; },
  churro() { const M = this.mats(), g = new THREE.Group(), c = this.mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8), M.pastry); c.rotation.z = Math.PI / 2 - 0.2; g.add(c); return g; },
  funnel() { const M = this.mats(), g = new THREE.Group(); g.add(this.mesh(this.cyl(0.09, 0.08, 0.008, 16), M.napkin, 0, -0.01, 0)); const t = this.mesh(new THREE.TorusGeometry(0.05, 0.022, 6, 14), M.pastry, 0, 0.012, 0); t.rotation.x = Math.PI / 2; g.add(t); g.add(this.mesh(this.cyl(0.06, 0.06, 0.006, 14), M.cream, 0, 0.034, 0)); return g; },
  snocone() { const M = this.mats(), g = new THREE.Group(); if (!M.sno) M.sno = new THREE.MeshStandardMaterial({ color: 0x3ab8ff, roughness: 0.6 }); g.add(this.mesh(new THREE.ConeGeometry(0.034, 0.1, 12).rotateX(Math.PI), M.napkin, 0, -0.03, 0), this.mesh(new THREE.SphereGeometry(0.04, 12, 8), M.sno, 0, 0.03, 0)); return g; },
});
const PIER_HOURS = [10, 24];
// (lemonade: pale and cloudy in a tumbler)
{ const mm = MealProps.mats; MealProps.mats = function () { const M = mm.call(this); if (!M.lemonade) M.lemonade = new THREE.MeshStandardMaterial({ color: 0xf6eca0, roughness: 0.2, transparent: true, opacity: 0.88 }); return M; }; }
const PIER_RIDES = { wheel: { name: 'the Beacon Wheel', price: 10 }, carousel: { name: 'the carousel', price: 5 }, swings: { name: 'the Sea Swings', price: 6 } };
const PIER_GAMES = { rings: { name: 'Ring toss', price: 5, n: 3 }, hoops: { name: 'Hoops', price: 5, n: 3 }, striker: { name: 'The high striker', price: 3, n: 1 } };
const PIER_PRIZES = { small: { name: 'a little plush crab', col: 0xff6a4a, s: 0.2 }, medium: { name: 'a plush dolphin', col: 0x4aa8ff, s: 0.32 }, large: { name: 'the giant bear', col: 0xc8885a, s: 0.62 } };
const PIER_FOOD = {
  corndog: { title: 'Corn Dogs & Lemonade', op: 'corndogOp', say: '"Corn dog? Fresh out of the fryer."', items: [
    { id: 'pf1', name: 'A corn dog', price: 6, meal: { hand: 'corndog', heal: 18, text: 'A corn dog on the pier. Mustard on the lot.' } },
    { id: 'pf2', name: 'A fresh lemonade', price: 5, meal: { drink: 'lemonade', heal: 8, text: 'Fresh lemonade, sharp and cold.' } },
    { id: 'pf3', name: 'The combo: a corn dog and a lemonade', price: 10, meal: { hand: 'corndog', drink: 'lemonade', heal: 26, text: 'A corn dog and a lemonade by the sea.' } }] },
  funnel: { title: 'Funnel Cakes & Churros', op: 'funnelOp', say: '"Powdered sugar\'s on the house."', items: [
    { id: 'pf4', name: 'A funnel cake', price: 9, meal: { hand: 'funnel', heal: 20, text: 'A funnel cake. Sugar everywhere. Worth it.' } },
    { id: 'pf5', name: 'Churros', price: 6, meal: { hand: 'churro', heal: 14, text: 'Hot churros, cinnamon and sugar.' } },
    { id: 'pf6', name: 'A coffee', price: 3, meal: { drink: 'coffee', heal: 5, text: 'A paper cup of coffee at the rail.' } }] },
  cotton: { title: 'Cotton Candy & Soft Serve', op: 'cottonOp', say: '"Pink or blue? Kidding, it\'s pink."', items: [
    { id: 'pf7', name: 'Cotton candy', price: 5, meal: { hand: 'cotton', heal: 8, text: 'Cotton candy. Gone in ten bites.' } },
    { id: 'pf8', name: 'A soft serve cone', price: 5, meal: { hand: 'cone', heal: 10, text: 'Soft serve, melting faster than you can eat it.' } },
    { id: 'pf9', name: 'A sno-cone', price: 4, meal: { hand: 'snocone', heal: 6, text: 'Blue raspberry, whatever that is.' } }] },
};
const PIER_TALK = {
  rings: ['Step right up! Three rings, five bucks!', 'Ring a bottle, win a prize!', 'Easy as it looks, folks!', 'You look like a winner!'],
  hoops: ['Three shots, five dollars!', 'Sink two, take one home!', 'Nothing but net, my friend!', 'Who\'s got the touch?'],
  striker: ['Test your strength! Ring the bell!', 'Swing for the bell, win a dolphin!', 'Come on, big shot!'],
  op: ['Hold on to your hats!', 'Next ride, step on up!', 'Keep your hands inside, folks.', 'Enjoy the ride!'],
  win: ['We have a winner!', 'Look at that! Pick your prize!', 'Winner winner!'],
  lose: ['So close! Again?', 'Ooh, next time!', 'Almost had it!'],
  crowd: ['Let\'s do the wheel!', 'I want cotton candy.', 'Look at the lights!', 'One more go.', 'The view from up there!', 'Smell the corn dogs?'],
};
const Pier = {
  near: false, tick: 0, ride: null, game: null, prize: null, said: -100,
  crowd: [], sitters: [], riders: [], staff: [], fishers: [], rods: [],
  // the rides' own motion: the wheel loading a car at a time then going round; the carousel and the swings running
  // and stopping to load
  W: { m: 0, ph: 'load', t: 0, loads: 0, a: 0 }, C: { ph: 'load', t: 0, a: 0, w: 0 }, S: { ph: 'load', t: 0, a: 0, w: 0, tilt: 0, lift: 0 },
  stats() { return Save.d.pier || (Save.d.pier = { rides: { wheel: 0, carousel: 0, swings: 0 }, games: 0, wins: 0, prizes: { small: 0, medium: 0, large: 0 }, ate: 0 }); },
  open(h = Time.hour) { return h >= PIER_HOURS[0] && h < PIER_HOURS[1]; },
  busy(h = Time.hour) { return h < 6 ? 0.08 : h < 10 ? 0.25 : h < 12 ? 0.55 : h < 17 ? 0.8 : h < 22 ? 1.0 : 0.6; },
  // ---------- every frame ----------
  update(dt) {
    if (!PierArt.built) return;
    const P = Player, cp = camera.position;
    const near = nearPier(P.x, P.z, 40) || nearPier(cp.x, cp.z, 40);
    if (near !== this.near) { this.near = near; if (!near) this.dropAll(); }
    const open = this.open();
    this.wheelStep(dt, open); this.carStep(dt, open); this.swingStep(dt, open);
    PierArt.setWheel(this.W.a, this.W.sway || 0); PierArt.setCarousel(this.C.a); PierArt.setSwings(this.S.a, this.S.tilt, this.S.lift);
    if (this.ride) this.rideStep(dt);
    if (this.game) this.gameStep(dt);
    this.strikerStep(dt);
    this.ridersStep(dt);
    this.organ();
    this.heldStep();
    this.tick -= dt;
    if (this.tick <= 0) { this.tick = 0.5; this.peopleUp(near); }
    // the attendants call you over
    if (near && open && P.state === 'foot' && (Game.time || 0) - this.said > 11 && onPier(P.x, P.z)) {
      for (const [role, k] of [['ringsOp', 'rings'], ['hoopsOp', 'hoops'], ['strikerOp', 'striker']]) {
        const at = PIER.places[role]; if (d2(at.x, at.z, P.x, P.z) > 9 * 9 || this.game) continue;
        this.said = Game.time || 0; this.say(role, pick(PIER_TALK[k])); break;
      }
    }
  },
  say(role, t) { const s = this.staff.find(q => q.role === role); if (s && !s.p.removed) Brain.bark(s.p, t, 2.6); else HUD.toast(t); },
  serve(role) { const s = this.staff.find(q => q.role === role); if (s && s.p.job) s.p.job.serve = 1.6; return s; },
  // ---------- the wheel: a car at a time (stopping with one at the platform), then round twice ----------
  wheelStep(dt, open) {
    const W = this.W, n = PIER.wheel.n, st = TAU / n, base = m => -Math.PI / 2 + m * st;
    if (W.ph === 'player') return;
    W.t += dt;
    if (!open) { W.ph = 'load'; W.t = 0; W.a = base(W.m); W.sway = damp(W.sway || 0, 0, 1, dt); return; }
    if (W.ph === 'load') {
      W.a = base(W.m) + st * smooth01(clamp(W.t / 5, 0, 1)); W.sway = W.t < 5 ? 0.04 : damp(W.sway || 0, 0, 1.5, dt);
      if (W.t >= 9) { W.m = (W.m + 1) % n; W.t = 0; W.loads++; W.a = base(W.m); if (W.loads >= 6) { W.loads = 0; W.ph = 'run'; } }
      else if (W.t >= 5.6 && !W.swapped) { W.swapped = true; this.wheelSwap(((n - (W.m + 1)) % n + n) % n); }
      if (W.t < 1) W.swapped = false;
      return;
    }
    // (round twice: up to speed, round, and down to a stop with a car at the platform)
    const v = TAU / 45, r = 6, D = 2 * TAU, T = D / v + r, t = W.t;
    const s = t < r ? 0.5 * v * t * t / r : t < T - r ? 0.5 * v * r + v * (t - r) : D - 0.5 * v * (T - t) * (T - t) / r;
    W.a = base(W.m) + Math.min(s, D); W.sway = 0.03;
    if (t >= T) { W.ph = 'load'; W.t = 0; W.a = base(W.m); }
  },
  // ---------- the carousel: load, run a few minutes, slow to a stop ----------
  carStep(dt, open) {
    const C = this.C, top = TAU / 15;
    if (C.ph === 'player') return;
    C.t += dt;
    if (!open) { C.w = damp(C.w, 0, 1, dt); C.a += C.w * dt; C.ph = 'load'; C.t = 0; return; }
    if (C.ph === 'load') { C.w = damp(C.w, 0, 2, dt); if (C.t > 14) { C.ph = 'run'; C.t = 0; } }
    else { C.w = C.t < 5 ? top * smooth01(C.t / 5) : C.t < 50 ? top : top * (1 - smooth01((C.t - 50) / 6)); if (C.t > 56) { C.ph = 'load'; C.t = 0; C.w = 0; } }
    C.a += C.w * dt;
  },
  // ---------- the swings: up to speed (the crown rising), round, down, load ----------
  swingStep(dt, open) {
    const S = this.S;
    if (S.ph === 'player') return;
    S.t += dt;
    if (!open) { S.w = damp(S.w, 0, 0.8, dt); S.lift = damp(S.lift, 0, 0.6, dt); }
    else if (S.ph === 'load') { S.w = 0; if (S.t > 22) { S.ph = 'run'; S.t = 0; } }
    else { const k = this.swingK(S.t, 42); S.w = k * TAU / 5.2; S.lift = 4.4 * smooth01(clamp(S.t / 9, 0, 1)) * (S.t > 36 ? 1 - smooth01((S.t - 36) / 10) : 1); if (S.t > 48) { S.ph = 'load'; S.t = 0; } }
    this.swingPhys(dt);
  },
  // (how fast, through a ride of length L: up over ten seconds, down over the last ten)
  swingK(t, L) { return t < 10 ? smooth01(t / 10) : t < L - 10 ? 1 : 1 - smooth01((t - (L - 10)) / 10); },
  swingPhys(dt) {
    const S = this.S, g = 9.81, r0 = 4.3, L = 4.62;
    S.a += S.w * dt;
    // (the chains find the angle where the swing outward balances their weight)
    let eq = 0; for (let i = 0; i < 4; i++) eq = Math.atan(S.w * S.w * (r0 + L * Math.sin(eq)) / g);
    S.tilt = damp(S.tilt, eq, 1.6, dt);
  },
  // ---------- where you are, what E does there ----------
  spot() {
    const P = Player;
    if (!PierArt.built || P.vehicle || P.state !== 'foot' || Acts.cur || !onPier(P.x, P.z)) return null;
    const L = PIER.places, at = (k, r = 1.3) => d2(P.x, P.z, L[k].x, L[k].z) < r * r;
    if (at('wheelGate', 1.6)) return 'wheel';
    if (at('carouselGate', 1.5)) return 'carousel';
    if (at('swingGate', 1.5)) return 'swings';
    if (at('rings', 1.4)) return 'rings';
    if (at('hoops', 1.4)) return 'hoops';
    if (at('striker', 1.3)) return 'striker';
    for (const k of ['corndog', 'funnel', 'cotton']) if (at(k, 1.5)) return k;
    return null;
  },
  prompt(key) {
    const k = this.spot(); if (!k) return null;
    if (!this.open()) return k in PIER_FOOD ? 'Closed for the night (open ten till midnight)' : 'Closed for the night: the rides and games open at ten';
    if (PIER_RIDES[k]) return `${key('E')} Ride ${PIER_RIDES[k].name} · $${PIER_RIDES[k].price}`;
    if (PIER_GAMES[k]) return `${key('E')} ${PIER_GAMES[k].name} · ${k === 'striker' ? 'one swing' : '3 goes'} $${PIER_GAMES[k].price}`;
    if (PIER_FOOD[k]) return `${key('E')} ${PIER_FOOD[k].title}`;
    return null;
  },
  interact() {
    const k = this.spot(); if (!k) return false;
    if (!this.open()) { HUD.toast('Closed for the night. Beacon Pier opens at ten.'); return true; }
    if (PIER_RIDES[k]) { this.rideStart(k); return true; }
    if (PIER_GAMES[k]) { this.play(k); return true; }
    if (PIER_FOOD[k]) { this.stand(k); return true; }
    return false;
  },
  // ---------- the food stands ----------
  stand(k) {
    const F = PIER_FOOD[k];
    Audio.ui && Audio.ui();
    this.serve(F.op);
    const items = F.items.map(it => ({ id: it.id, name: it.name, desc: `$${it.price}`, price: it.price, custom: () => { this.serve(F.op); this.stats().ate++; Meals.standEat(it.meal); } }));
    HUD.openShop('custom', { title: F.title, sub: () => F.say, items: () => items });
  },
  // ---------- the rides ----------
  rideStart(k) {
    if (!payOr(PIER_RIDES[k].price)) return;
    this.say(k === 'wheel' ? 'wheelOp' : k === 'carousel' ? 'carouselOp' : 'swingOp', pick(PIER_TALK.op));
    if (k === 'wheel') this.rideWheel(); else if (k === 'carousel') this.rideCarousel(); else this.rideSwings();
  },
  // (off at the gate, facing back out into the pier)
  gateEnd(k) { const g = PIER.places[k]; return { x: g.x - Math.sin(g.h) * 0.9, z: g.z - Math.cos(g.h) * 0.9, h: g.h + Math.PI, y: PIER.y }; },
  rideWheel() {
    const W = this.W, n = PIER.wheel.n, st = TAU / n;
    // (behind the dip: the wheel stops with a car at the platform; that's yours)
    const R = this.ride = { kind: 'wheel', t: 0, k: 0, a0: 0 };
    const S = this.stats();
    Acts.start({
      name: 'The Beacon Wheel', steps: [{
        label: 'Going round', dur: 66, x: PIER.wheel.x, z: PIER.wheel.z + 0.56, h: Math.PI, y: PIER.y + 0.3,
        view: { dist: 4.6, ty: 1.2, side: 0 }, cam: 0, pitch: 0.32,
        enter: () => {
          W.m = ((Math.round((W.a + Math.PI / 2) / st) % n) + n) % n; W.ph = 'player'; W.t = 0; W.a = -Math.PI / 2 + W.m * st; W.sway = 0;
          R.k = ((n - W.m) % n + n) % n; R.a0 = W.a; this.clearGondola(R.k);
          this.seatWheel();
        },
        drive: (a, dt, A) => { R.t = A.t; a.over = POSES.bench; a.overW = 1; this.seatWheel(); return 0; },
        prompt: (key, A) => `The Beacon Wheel · ${A.t < 4 ? 'getting going' : A.t < 29 ? 'going up' : A.t < 37 ? 'at the top' : A.t < 61 ? 'coming down' : 'back at the bottom'} &nbsp; ${key('E')} Get off`,
      }],
      end: this.gateEnd('wheelGate'),
      done: (sk) => { this.rideOff('wheel'); S.rides.wheel++; if (!sk) HUD.toast('Round the Beacon Wheel. What a view.'); Save.write(); },
      cancel: () => this.rideOff('wheel'),
    });
  },
  // your car's angle: a stop, up to the top, a stop there, down the other side, a stop
  seatWheel() {
    const R = this.ride; if (!R) return;
    const W = this.W, t = R.t, half = Math.PI;
    W.a = R.a0 + (t < 4 ? 0 : t < 29 ? half * smooth01((t - 4) / 25) : t < 37 ? half : t < 62 ? half + half * smooth01((t - 37) / 25) : TAU);
    W.sway = t > 4 && t < 62 ? 0.03 : 0.0;
    PierArt.setWheel(W.a, W.sway);
    const g = PierArt.gondola(R.k), P = Player;
    P.x = g.x; P.z = g.z + 0.56; P.y = g.y - 2.25; P.h = Math.PI; P.vx = P.vz = P.vy = 0;
  },
  rideCarousel() {
    const C = this.C, slots = PierArt.carSlots.filter(s => !s.chariot && s.r > 5 && !this.riders.some(q => q.slot === s));
    const slot = slots.length ? slots.reduce((b, s) => (PierArt.carSlot(s).x < PierArt.carSlot(b).x ? s : b)) : PierArt.carSlots[0];
    const R = this.ride = { kind: 'carousel', t: 0, slot, a: C.a };
    const S = this.stats(), sp = PierArt.carSlot(slot);
    Acts.start({
      name: 'The carousel', steps: [{
        label: 'Round and round', dur: 54, x: sp.x, z: sp.z, h: sp.h, y: sp.y + 0.1,
        view: { dist: 3.3, ty: 1.35, side: 0.3 }, cam: sp.h + Math.PI + 0.35, pitch: 0.14,
        enter: () => { C.ph = 'player'; C.t = 0; C.w = 0; R.a = C.a; this.seatCarousel(); },
        drive: (a, dt, A) => {
          R.t = A.t; const top = TAU / 15;
          C.w = A.t < 3 ? 0 : A.t < 8 ? top * smooth01((A.t - 3) / 5) : A.t < 45 ? top : top * (1 - smooth01((A.t - 45) / 6));
          C.a += C.w * dt; PierArt.setCarousel(C.a);
          CameraRig.yaw += C.a - R.a; R.a = C.a;
          a.over = POSES.horse; a.overW = 1; this.seatCarousel(); return 0;
        },
        prompt: (key, A) => `The carousel · ${A.t < 8 ? 'off we go' : A.t < 45 ? 'round and round' : 'slowing down'} &nbsp; ${key('E')} Get off`,
      }],
      end: this.gateEnd('carouselGate'),
      done: (sk) => { this.rideOff('carousel'); S.rides.carousel++; if (!sk) HUD.toast('Three minutes on a painted horse. Perfect.'); Save.write(); },
      cancel: () => this.rideOff('carousel'),
    });
  },
  seatCarousel() { const R = this.ride; if (!R) return; const s = PierArt.carSlot(R.slot), P = Player; P.x = s.x; P.z = s.z; P.y = s.y + 0.1; P.h = s.h; P.vx = P.vz = P.vy = 0; },
  rideSwings() {
    const S = this.S, n = PIER.swings.n;
    // (the free chair nearest the gate)
    let k = 0, bd = Infinity;
    for (let i = 0; i < n; i++) { if (this.riders.some(q => q.chair === i)) continue; const c = PierArt.swingSeat(i); const d = d2(c.x, c.z, PIER.places.swingGate.x, PIER.places.swingGate.z); if (d < bd) { bd = d; k = i; } }
    const R = this.ride = { kind: 'swings', t: 0, k, a: S.a, pose: Object.assign({}, POSES.swingSit) };
    const st = this.stats(), c0 = PierArt.swingSeat(k);
    Acts.start({
      name: 'The Sea Swings', steps: [{
        label: 'Swinging', dur: 52, x: c0.x, z: c0.z, h: c0.h, y: c0.y - 0.44,
        view: { dist: 2.9, ty: 1.0, side: 0 }, cam: c0.h + Math.PI + 0.55, pitch: 0.12,
        enter: () => { S.ph = 'player'; S.t = 0; S.w = 0; S.lift = 0; S.tilt = 0; R.a = S.a; this.seatSwing(); },
        drive: (a, dt, A) => {
          R.t = A.t; const t = A.t - 3, k2 = t < 0 ? 0 : this.swingK(t, 46);
          S.w = k2 * TAU / 5.2; S.lift = 4.4 * smooth01(clamp(t / 9, 0, 1)) * (t > 40 ? 1 - smooth01((t - 40) / 8) : 1);
          this.swingPhys(dt); PierArt.setSwings(S.a, S.tilt, S.lift);
          CameraRig.yaw += S.a - R.a; R.a = S.a;
          R.pose.bodyRoll = PR_ROLL * S.tilt * 0.85; a.over = R.pose; a.overW = 1; this.seatSwing(); return 0;
        },
        prompt: (key, A) => `The Sea Swings · ${A.t < 12 ? 'up we go' : A.t < 41 ? 'flying' : 'coming down'} &nbsp; ${key('E')} Get off`,
      }],
      end: this.gateEnd('swingGate'),
      done: (sk) => { this.rideOff('swings'); st.rides.swings++; if (!sk) HUD.toast('The Sea Swings. Your stomach\'s still up there.'); Save.write(); },
      cancel: () => this.rideOff('swings'),
    });
  },
  seatSwing() { const R = this.ride; if (!R) return; const c = PierArt.swingSeat(R.k), P = Player; P.x = c.x; P.z = c.z; P.y = c.y - 0.44; P.h = c.h; P.vx = P.vz = P.vy = 0; },
  rideStep() {},
  rideOff(kind) {
    this.ride = null;
    if (kind === 'wheel') { this.W.ph = 'load'; this.W.t = 0; this.W.loads = 0; const n = PIER.wheel.n, st = TAU / n; this.W.m = ((Math.round((this.W.a + Math.PI / 2) / st) % n) + n) % n; this.W.a = -Math.PI / 2 + this.W.m * st; }
    if (kind === 'carousel') { this.C.ph = 'load'; this.C.t = 0; }
    if (kind === 'swings') { this.S.ph = 'load'; this.S.t = 0; this.S.w = 0; }
  },
  // ---------- the games: the meter, the throw, the prize ----------
  play(k) {
    const Gm = PIER_GAMES[k];
    if (!payOr(Gm.price)) return;
    const L = PIER.places, at = L[k];
    const G = this.game = { kind: k, left: Gm.n, made: 0, ph: 'aim', t: 0, v: 0, dir: 1, fly: null, res: null, n: 0 };
    this.serve(k + 'Op');
    this.stats().games++;
    const view = k === 'striker' ? { dist: 3.4, ty: 1.6, side: 0.55 } : { dist: 2.4, ty: 1.55, side: 0.42 };
    Acts.start({
      name: Gm.name, steps: [{
        label: 'Playing', dur: Infinity, x: at.x, z: at.z, h: at.h, y: PIER.y, view, cam: at.h + Math.PI + (k === 'striker' ? 0.75 : 0.18), pitch: k === 'striker' ? 0.12 : 0.2,
        noSkip: () => true,
        drive: (a, dt) => { this.gamePose(a, dt); return 0; },
        prompt: (key) => this.gamePrompt(key),
      }],
      end: { x: at.x - Math.sin(at.h) * 0.6, z: at.z - Math.cos(at.h) * 0.6, h: at.h + Math.PI, y: PIER.y },
      done: () => this.gameEnd(), cancel: () => this.gameEnd(),
    });
    this.meter(true);
    HUD.hint('pierGame', 'Press E when the marker is in the gold zone. Q to walk away.');
  },
  gamePrompt(key) {
    const G = this.game; if (!G) return null;
    const left = G.kind === 'striker' ? '' : ` · ${G.left} left${G.made ? `, ${G.made} in` : ''}`;
    if (G.ph === 'aim') return `${PIER_GAMES[G.kind].name}${left} &nbsp; ${key('E')} ${G.kind === 'striker' ? 'Swing' : 'Throw'} &nbsp; ${key('Q')} Walk away`;
    return `${PIER_GAMES[G.kind].name}${left}`;
  },
  // (Q walks away; E throws when the marker's where you want it)
  key(code) {
    const G = this.game; if (!G || !Acts.cur) return false;
    if (code === 'KeyQ') { Acts.finish(false); return true; }
    if (code === 'KeyE' || code === 'Space') { if (G.ph === 'aim' && G.t > 0.25) this.release(); return true; }
    return false;
  },
  // the sweet spot for each game (where the marker has to be) and how wide it is
  zone(k) { return k === 'rings' ? [0.62, 0.055] : k === 'hoops' ? [0.55, 0.065] : [0.96, 0.05]; },
  release(force) {
    const G = this.game, P = Player, L = PIER.places;
    const v = force !== undefined ? force : G.v, [c, w] = this.zone(G.kind), dv = v - c;
    G.ph = 'throw'; G.t = 0; G.v = v; G.dv = dv; G.n++;
    this.meter(false);
    const fx = Math.sin(P.h), fz = Math.cos(P.h), rx = -Math.cos(P.h), rz = Math.sin(P.h);
    if (G.kind === 'rings') {
      const B = PIER.booths[0], tb = B.table, depth = clamp(0.15 + v * 0.95, 0, 1);
      const x = lerp(tb.x1 - 0.25, tb.x0 + 0.25, depth), z = P.z + rand(-0.5, 0.5);
      let best = B.bottles[0], bd = Infinity; for (const b of B.bottles) { const d = d2(b.x, b.z, x, z); if (d < bd && !(G.on || []).includes(b)) { bd = d; best = b; } }
      G.res = Math.abs(dv) <= w ? 'on' : Math.abs(dv) < w * 2.4 ? 'clink' : 'flat';
      const ring = PierArt.rings[(G.n - 1) % 3];
      G.fly = { m: ring, p0: [P.x + fx * 0.45 + rx * 0.22, P.y + 1.35, P.z + fz * 0.45 + rz * 0.22], p1: [best.x, best.y + 0.42, best.z], T: 0.75, arc: 0.5, b: best, spin: rand(8, 12) };
    } else if (G.kind === 'hoops') {
      const B = PIER.booths[1], hp = B.hoopsAt.reduce((b, h) => (Math.abs(h.z - P.z) < Math.abs(b.z - P.z) ? h : b));
      G.res = Math.abs(dv) <= w ? 'swish' : Math.abs(dv) < w * 2 ? (Math.random() < 0.4 ? 'rimin' : 'rimout') : dv < 0 ? 'short' : 'long';
      const off = G.res === 'short' ? 0.55 : G.res === 'long' ? -0.35 : G.res === 'rimout' ? 0.16 : 0;
      G.fly = { m: PierArt.ball, p0: [P.x + fx * 0.35, P.y + 2.0, P.z + fz * 0.35], p1: [hp.x + off, hp.y + 0.12, hp.z + (G.res === 'rimout' ? 0.05 : 0)], T: 0.95, arc: 0.85, hp };
    } else {
      G.res = dv >= -w ? 'bell' : v > 0.72 ? 'mighty' : v > 0.5 ? 'strong' : v > 0.3 ? 'notbad' : 'weak';
      G.fly = null;
    }
  },
  gamePose(a, dt) {
    const G = this.game; if (!G) return;
    const k = G.kind;
    const go = G.ph === 'throw' || G.ph === 'fly' || G.ph === 'land' || G.ph === 'over' || G.ph === 'done';
    if (k === 'rings') { a.over = go ? POSES.prRingGo : POSES.prRing; a.overW = 1; }
    else if (k === 'hoops') { a.over = go ? POSES.prShot : POSES.prSet; a.overW = 1; }
    else { a.over = go && !(G.ph === 'throw' && G.t < 0.1) ? POSES.prMalletDown : POSES.prMalletUp; a.overW = 1; }
  },
  gameStep(dt) {
    const G = this.game, P = Player; if (!G) return;
    G.t += dt;
    if (G.ph === 'aim') {
      // the marker sweeps up and down the bar (faster for the striker)
      const sp = G.kind === 'striker' ? 1.9 : 1.15;
      G.v += G.dir * sp * dt; if (G.v > 1) { G.v = 2 - G.v; G.dir = -1; } else if (G.v < 0) { G.v = -G.v; G.dir = 1; }
      this.meterDraw(G.v);
      this.heldGameProp(G);
      return;
    }
    if (G.kind === 'striker') { this.strikeStep(G, dt); this.heldGameProp(G); return; }
    // in the air
    const F = G.fly;
    if (F && G.ph === 'throw' && G.t > 0.22) { G.ph = 'fly'; G.t = 0; F.m.visible = true; }
    if (G.ph === 'throw') { this.heldGameProp(G); return; }
    if (G.ph === 'fly') {
      const u = clamp(G.t / F.T, 0, 1), p = [lerp(F.p0[0], F.p1[0], u), lerp(F.p0[1], F.p1[1], u) + F.arc * 4 * u * (1 - u), lerp(F.p0[2], F.p1[2], u)];
      F.m.position.set(p[0], p[1], p[2]);
      if (G.kind === 'rings') { F.m.rotation.set(Math.PI / 2 + Math.sin(G.t * F.spin) * 0.3, G.t * F.spin, 0); }
      else F.m.rotation.x += dt * 9;
      if (u >= 1) { G.ph = 'land'; G.t = 0; this.landSound(G); }
      return;
    }
    if (G.ph === 'land') {
      if (G.kind === 'rings') {
        const b = F.b;
        if (G.res === 'on') { F.m.position.set(b.x, b.y + 0.226 + Math.max(0, 0.2 - G.t * 0.9), b.z); F.m.rotation.set(Math.PI / 2, 0, 0); }
        else { const u = clamp(G.t / 0.5, 0, 1), dx = (G.res === 'clink' ? 0.16 : 0.08) * u; F.m.position.set(b.x + dx, lerp(b.y + 0.42, b.y + 0.02, u) + (G.res === 'clink' ? Math.sin(u * Math.PI) * 0.15 : 0), b.z + dx * 0.6); F.m.rotation.set(Math.PI / 2 + u * 0.4, 0, 0); }
      } else {
        const hp = F.hp, u = clamp(G.t / 0.9, 0, 1);
        if (G.res === 'swish' || G.res === 'rimin') F.m.position.set(hp.x + (G.res === 'rimin' ? Math.sin(G.t * 20) * 0.06 * (1 - u) : 0), hp.y + 0.12 - u * 1.3, hp.z);
        else F.m.position.set(F.p1[0] + (G.res === 'short' ? 0.2 : 0.6) * u, F.p1[1] - u * u * 1.4 + Math.sin(u * Math.PI) * 0.35, F.p1[2] + 0.3 * u);
      }
      if (G.t > 1.1) this.scored(G);
    }
  },
  landSound(G) {
    const A = Audio; if (!A.ready || !A.ctx) return; const t = A.ctx.currentTime;
    if (G.kind === 'rings') { if (G.res !== 'flat') A.tone(t, 1900, 0.25, 0.035, 'triangle', null, 0.002); A.tone(t + 0.05, 2400, 0.18, G.res === 'on' ? 0.03 : 0.015, 'triangle', null, 0.002); }
    else if (G.res === 'swish') A.noise(t, 0.25, 0.08, 'highpass', 2500, 0.7);
    else A.noise(t, 0.12, 0.12, 'lowpass', 600, 1.2);
  },
  // a throw done: count it, the next one or the end of the game
  scored(G) {
    const F = G.fly; if (F && F.m) F.m.visible = G.kind === 'rings' && G.res === 'on';
    if (G.kind === 'rings' && G.res === 'on') { G.made++; (G.on = G.on || []).push(F.b); }
    if (G.kind === 'hoops' && (G.res === 'swish' || G.res === 'rimin')) G.made++;
    G.left--; G.fly = null;
    if (G.left > 0) { G.ph = 'aim'; G.t = 0; G.v = 0; G.dir = 1; this.meter(true); return; }
    this.finishGame(G);
  },
  finishGame(G) {
    const won = G.kind === 'rings' ? (G.made >= 2 ? 'medium' : G.made >= 1 ? 'small' : null) : G.kind === 'hoops' ? (G.made >= 3 ? 'large' : G.made >= 2 ? 'medium' : null) : G.res === 'bell' ? 'medium' : null;
    G.ph = 'over'; G.t = 0; G.won = won;
    const op = G.kind + 'Op';
    if (won) {
      const Pz = PIER_PRIZES[won], S = this.stats(); S.wins++; S.prizes[won]++;
      this.say(op, pick(PIER_TALK.win));
      HUD.big('Winner!', `You won ${Pz.name}`, 'good');
      Game.later(1.2, () => { this.giveHeld(won); });
      Save.write();
    } else {
      this.say(op, pick(PIER_TALK.lose));
      HUD.toast(G.kind === 'rings' ? 'No ringers. The bottles win again.' : G.kind === 'hoops' ? `${G.made} of 3. Not this time.` : 'Not quite the bell. Again?');
    }
    Game.later(2.2, () => { if (this.game === G && Acts.cur) Acts.finish(false); });
  },
  gameEnd() {
    const G = this.game; this.game = null; this.meter(false);
    if (PierArt.mallet) PierArt.mallet.visible = false;
    if (PierArt.ball) PierArt.ball.visible = false;
    // (the rings on the bottles stay a little while, then the attendant takes them back)
    Game.later(4, () => { if (!this.game) for (const r of PierArt.rings || []) r.visible = false; });
    void G;
  },
  // the ring in your hand, the ball, the mallet over your shoulder
  heldGameProp(G) {
    const P = Player, fx = Math.sin(P.h), fz = Math.cos(P.h), rx = -Math.cos(P.h), rz = Math.sin(P.h);
    if (G.kind === 'rings' && G.ph === 'aim') { const m = PierArt.rings[(G.n) % 3]; m.visible = true; m.position.set(P.x + fx * 0.48 + rx * 0.2, P.y + 1.32, P.z + fz * 0.48 + rz * 0.2); m.rotation.set(Math.PI / 2 - 0.4, P.h, 0); }
    if (G.kind === 'hoops' && (G.ph === 'aim' || (G.ph === 'throw' && G.t < 0.22))) { const m = PierArt.ball; m.visible = true; m.position.set(P.x + fx * 0.3, P.y + 1.86 + (G.ph === 'throw' ? G.t * 0.8 : 0), P.z + fz * 0.3); }
    if (G.kind === 'striker') {
      const m = PierArt.mallet; m.visible = true;
      const down = G.ph === 'aim' ? 0 : G.ph === 'throw' ? smooth01(clamp((G.t - 0.05) / 0.22, 0, 1)) : 1;
      // (the grip goes from over your head to out in front of you; the head swings from behind you down onto the pad)
      const gf = lerp(0.05, 0.5, down), gy = lerp(1.78, 1.05, down), pitch = lerp(-0.55, 2.2, down);
      m.position.set(P.x + fx * gf, P.y + gy, P.z + fz * gf); m.rotation.order = 'YXZ'; m.rotation.set(pitch, P.h, 0);
    }
  },
  // the striker: the swing comes down, the puck flies up the wire as high as you hit it, maybe the bell
  strikeStep(G, dt) {
    if (G.ph === 'throw' && G.t > 0.28 && !G.hit) {
      G.hit = true; G.ph = 'fly'; G.t = 0;
      const top = 5.85, v = G.v, hgt = G.res === 'bell' ? top : clamp(Math.pow(v, 1.15), 0.05, 0.97) * top * 0.98;
      this.puck = { y: 0, v: Math.sqrt(2 * 9.81 * hgt) * 1.0, max: hgt, bell: G.res === 'bell' };
      const A = Audio; if (A.ready && A.ctx) A.noise(A.ctx.currentTime, 0.1, 0.3, 'lowpass', 300, 1.5);
    }
    if (G.ph === 'fly' && this.puck && this.puck.done) { G.ph = 'land'; G.t = 0; }
    if (G.ph === 'land' && G.t > 0.8) { G.ph = 'done'; G.left = 0; this.finishGame(G); }
  },
  strikerStep(dt) {
    const K = PIER.striker, Pk = this.puck;
    if (!PierArt.puck) return;
    if (Pk) {
      Pk.y += Pk.v * dt; Pk.v -= 9.81 * dt;
      if (Pk.y >= Pk.max && Pk.bell && !Pk.rang) { Pk.rang = true; Pk.v = -Math.abs(Pk.v) * 0.2; this.bell(); }
      if (Pk.y <= 0 && Pk.v < 0) { Pk.y = 0; Pk.done = true; Pk.v = 0; }
      PierArt.puck.position.y = PIER.y + 0.7 + Math.max(0, Pk.y);
      // (the bulbs light up as far as it got)
      Pk.lit = Math.max(Pk.lit || 0, Pk.y);
      this.strikeLights(Pk.lit, Pk.rang);
      if (Pk.done && !this.game) { Pk.fade = (Pk.fade || 0) + dt; if (Pk.fade > 2) { this.puck = null; this.strikeLights(0, false); } }
    }
    void K;
  },
  strikeLights(h, rang) {
    const M = PierArt.strikeBulbs; if (!M) return;
    const n = PierArt.strikeN, c = new THREE.Color();
    for (let i = 0; i < n; i++) { const k = Math.floor(i / 2), y = 0.2 + k * 0.32; c.set(rang ? (k % 2 ? '#ff3a3a' : '#ffffff') : y <= h ? '#ff8a2a' : '#ffe6b0'); M.setColorAt(i, c); }
    M.instanceColor.needsUpdate = true;
  },
  // ---------- the carousel's band organ: a little waltz while it goes round, louder as you get near ----------
  organ() {
    const A = Audio; if (!A.ready || !A.ctx) return;
    const C = this.C, Cr = PIER.carousel, P = Player, d = Math.hypot(P.x - Cr.x, P.z - Cr.z), run = C.w > 0.12;
    if (!run || d > 55 || !this.near) { this.mus = null; return; }
    const t = A.ctx.currentTime, M = this.mus || (this.mus = { b: 0, next: t + 0.05 }), bt = 0.4, v = 0.032 * Math.pow(1 - d / 55, 2);
    // (the tune: eight bars and eight more, in three-four; the bass on one, the chord on two and three)
    const N = n => 261.63 * Math.pow(2, n / 12);
    const mel = [[4, 2], [7, 1], [12, 2], [11, 1], [9, 1], [7, 1], [4, 1], [7, 3], [5, 2], [9, 1], [14, 2], [12, 1], [11, 1], [9, 1], [5, 1], [7, 3],
      [4, 2], [7, 1], [12, 2], [16, 1], [14, 1], [12, 1], [9, 1], [7, 3], [5, 1], [9, 1], [12, 1], [11, 2], [14, 1], [12, 1], [7, 1], [4, 1], [12, 3]];
    if (!this._mel) { this._mel = []; let b = 0; for (const [n, l] of mel) { this._mel.push([b, n, l]); b += l; } this._melLen = b; }
    const bass = [-12, -15, -19, -12, -19, -10, -17, -12, -12, -15, -10, -17, -19, -17, -12, -12], chord = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [0, 4, 7], [-7, -3, 0], [-10, -7, -3], [-5, -1, 2], [0, 4, 7]];
    while (M.next < t + 0.25) {
      const b = M.b % this._melLen, bar = Math.floor(b / 3), beat = b % 3, tt = M.next;
      for (const [b0, n, l] of this._mel) if (b0 === b) { A.tone(tt, N(n + 12), l * bt * 0.95, v, 'triangle', null, 0.01); A.tone(tt, N(n), l * bt * 0.9, v * 0.35, 'square', null, 0.01); }
      if (beat === 0) A.tone(tt, N(bass[bar % 16]), bt * 0.9, v * 0.9, 'triangle', null, 0.01);
      else for (const c of chord[bar % 8]) A.tone(tt, N(c), bt * 0.5, v * 0.18, 'square', null, 0.005);
      M.b++; M.next += bt;
    }
  },
  bell() { const A = Audio; if (!A.ready || !A.ctx) return; const t = A.ctx.currentTime; for (const [f, v] of [[1568, 0.08], [2349, 0.05], [3136, 0.03]]) A.tone(t, f, 1.6, v, 'sine', null, 0.002); },
  // ---------- the meter (a bar with the gold zone, the marker sweeping) ----------
  meter(on) {
    let el = this.mEl;
    if (!el && on) {
      el = this.mEl = document.createElement('div'); el.id = 'prMeter';
      el.style.cssText = 'position:fixed;left:50%;bottom:118px;transform:translateX(-50%);width:420px;max-width:80vw;height:30px;border-radius:15px;background:linear-gradient(90deg,#2a3448,#3a4a66);box-shadow:0 0 0 3px rgba(255,255,255,.85),0 6px 18px rgba(0,0,0,.45);z-index:30;pointer-events:none;overflow:hidden';
      el.innerHTML = '<div id="prZone" style="position:absolute;top:0;bottom:0;background:linear-gradient(90deg,#f2b81e,#ffe27a,#f2b81e)"></div><div id="prMark" style="position:absolute;top:-4px;bottom:-4px;width:6px;margin-left:-3px;background:#fff;border-radius:3px;box-shadow:0 0 8px #fff"></div>';
      document.body.appendChild(el);
    }
    if (!el) return;
    el.hidden = !on;
    if (on && this.game) { const [c, w] = this.zone(this.game.kind), z = el.querySelector('#prZone'); z.style.left = ((c - w) * 100) + '%'; z.style.width = (w * 200) + '%'; }
  },
  meterDraw(v) { if (this.mEl && !this.mEl.hidden) this.mEl.querySelector('#prMark').style.left = (v * 100) + '%'; },
  // ---------- a prize: carried under your arm while you're on the pier ----------
  giveHeld(kind) {
    this.prize = kind;
    const m = PierArt.held, Pz = PIER_PRIZES[kind]; if (!m) return;
    m.material.color.setHex(Pz.col); m.scale.setScalar(Pz.s); m.visible = true;
    HUD.toast(`You carry ${Pz.name} off the booth. ${kind === 'large' ? 'People stare. Fair enough.' : ''}`);
  },
  heldStep() {
    const m = PierArt.held, P = Player; if (!m) return;
    if (!this.prize) { m.visible = false; return; }
    if (P.vehicle || !nearPier(P.x, P.z, 20) || Arsenal.cur !== 'fists') { this.dropHeld(false); return; }
    const big = this.prize === 'large', fx = Math.sin(P.h), fz = Math.cos(P.h), rx = -Math.cos(P.h), rz = Math.sin(P.h);
    m.visible = !Acts.cur && P.state === 'foot';
    m.position.set(P.x - rx * (big ? 0.42 : 0.3) + fx * (big ? 0.12 : 0.15), P.y + (big ? 0.25 : 0.82), P.z - rz * (big ? 0.42 : 0.3) + fz * (big ? 0.12 : 0.15));
    m.rotation.set(0, P.h + (big ? 0.6 : 0.3), 0);
  },
  dropHeld(quiet) {
    if (!this.prize) return;
    const Pz = PIER_PRIZES[this.prize]; this.prize = null;
    if (PierArt.held) PierArt.held.visible = false;
    if (!quiet) HUD.toast(`${Pz.name[0].toUpperCase() + Pz.name.slice(1)} goes home with you (${this.prizeCount()} won at Beacon Pier so far).`);
  },
  prizeCount() { const p = this.stats().prizes; return p.small + p.medium + p.large; },
  // ---------- people ----------
  hidden(x, y, z) {
    const c = camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz);
    if (d > 80) return true; if (d < 6) return false;
    const f = _prV.set(0, 0, -1).applyQuaternion(camera.quaternion);
    return (dx * f.x + dy * f.y + dz * f.z) / d < 0.45;
  },
  peopleUp(near) {
    if (!near) return;
    this.crowd = this.crowd.filter(c => !c.p.removed && !c.p.dead);
    this.sitters = this.sitters.filter(c => !c.p.removed && !c.p.dead);
    this.riders = this.riders.filter(c => !c.p.removed && !c.p.dead);
    this.staffUp();
    this.fishUp();
    if (Peds.list.length > 172) return;
    const b = this.busy(), open = this.open();
    // the crowd on the deck: walking in from the promenade, or already about (out of sight)
    // (fewer when you're only looking on from the promenade or the boulevard)
    const on = onPier(Player.x, Player.z) ? 1 : 0.7, want = Math.round(26 * b * on);
    if (this.crowd.length < want && Math.random() < 0.5) this.spawnStroller();
    if (this.sitters.length < Math.round(5 * b * on) && Math.random() < 0.3) this.spawnSitter();
    for (const s of this.sitters) if ((s.t -= 0.5) <= 0 && this.hidden(s.p.x, s.p.y + 1, s.p.z)) { s.p.remove(); }
    // riders on the rides
    if (open) {
      this.ridersUp('wheel', Math.round(6 * b)); this.ridersUp('carousel', Math.round(6 * b * on)); this.ridersUp('swings', Math.round(7 * b * on));
    } else for (const r of this.riders) if (this.hidden(r.p.x, r.p.y + 1, r.p.z)) r.p.remove();
  },
  look(o = {}) { const L = fillLook(Object.assign({ wealth: Math.random() < 0.3 ? 2 : 1 }, o)); L.backpack = Math.random() < 0.15; return L; },
  staffUp() {
    this.staff = this.staff.filter(s => !s.p.removed && !s.p.dead);
    const open = this.open(), L = PIER.places;
    if (!open) { for (const s of this.staff) if (this.hidden(s.p.x, s.p.y + 1, s.p.z)) s.p.remove(); return; }
    const base = { collar: true, topKind: 1, shorts: false, skirt: null, dress: false, carry: null, phone: false, backpack: false, jacket: false };
    const put = (role, look) => {
      if (this.staff.find(s => s.role === role)) return;
      const at = L[role]; if (!this.hidden(at.x, PIER.y + 1, at.z) && d2(at.x, at.z, Player.x, Player.z) < 30 * 30) return;
      const p = Peds.spawnAt(at.x, at.z, { h: at.h, look: fillLook(Object.assign({ wealth: 1 }, base, look)), state: 'ems', tag: 'pier', noMind: true }); if (!p) return;
      p.job = { pier: true, kind: 'staff', at, role }; p.timer = 1e9; p.noSep = true; p.curious = false;
      this.staff.push({ p, role, at });
    };
    const ride = { shirt: '#16264a', pants: '#2a2a30', hat: true, hatCol: '#d8263a', topKind: 0, collar: false };
    put('wheelOp', ride); put('carouselOp', ride); put('swingOp', ride);
    put('ringsOp', { shirt: '#f6f2ea', pants: '#2a2a30', vest: true, vestCol: '#d8263a' }); put('hoopsOp', { shirt: '#f6f2ea', pants: '#2a2a30', vest: true, vestCol: '#1f5fd8' });
    put('strikerOp', { shirt: '#f6f2ea', pants: '#3a2a1e', vest: true, vestCol: '#f2a21e', hat: true, hatCol: '#2a2a30' });
    const food = { shirt: '#f6f2ea', pants: '#2a2a30', hat: true, hatCol: '#f6f2ea', topKind: 0, collar: false };
    put('corndogOp', food); put('funnelOp', food); put('cottonOp', Object.assign({}, food, { shirt: '#f8b8d8' }));
  },
  fishUp() {
    this.fishers = this.fishers.filter(f => !f.p.removed && !f.p.dead);
    const h = Time.hour, want = h > 5 && h < 22 ? 3 : h < 2 ? 1 : 0;
    for (const f of this.fishers) if (this.fishers.length > want && this.hidden(f.p.x, f.p.y + 1, f.p.z)) { f.p.remove(); f.rod.visible = false; }
    this.fishers = this.fishers.filter(f => !f.p.removed);
    if (this.fishers.length >= want) return;
    const free = PIER.fish.filter(s => !this.fishers.some(f => f.at === s) && this.hidden(s.x, PIER.y + 1, s.z));
    if (!free.length) return;
    const at = pick(free);
    const p = Peds.spawnAt(at.x, at.z, { h: at.h, look: this.look({ wealth: 0, hat: Math.random() < 0.6, hatCol: pick(['#3a4a2a', '#2a2a30', '#8a7a5a']) }), state: 'ems', tag: 'pier', noMind: true }); if (!p) return;
    p.job = { pier: true, kind: 'fish', at }; p.timer = 1e9; p.noSep = true; p.curious = false;
    p.anim.over = POSES.fishHold; p.anim.overW = 1; p.keepOver = true;
    this.fishers.push({ p, at, rod: this.rod(at) });
  },
  // a rod over the rail and its line down to the water (the marina's fisher has one of his own: list, Y)
  rod(at, list = this.rods, Y = PIER.y) {
    let m = list.find(r => !r.visible);
    if (!m) {
      m = new THREE.Group();
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.014, 2.8, 5).translate(0, 1.4, 0), new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.4 }));
      rod.rotation.x = 0.95; m.add(rod);
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 1, 3).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0xd8d8d8 }));
      line.name = 'line'; m.add(line); scene.add(m); list.push(m);
    }
    m.visible = true;
    const fx = Math.sin(at.h), fz = Math.cos(at.h);
    m.position.set(at.x + fx * 0.32, Y + 0.95, at.z + fz * 0.32); m.rotation.set(0, at.h, 0);
    const tipF = Math.sin(0.95) * 2.8, tipY = Math.cos(0.95) * 2.8, line = m.getObjectByName('line');
    const drop = Y + 0.95 + tipY - (WATER_Y + 0.05);
    line.position.set(0, tipY, tipF); line.scale.set(1, drop, 1);
    return m;
  },
  spawnStroller() {
    const N = PIER.nodes, P = Player;
    // (in from the promenade, or somewhere on the deck out of sight)
    let start = 0, x, z;
    if (Math.random() < 0.45 || !onPier(P.x, P.z)) { x = N[0][0] + rand(-4, 4); z = N[0][1] - 6; if (d2(x, z, P.x, P.z) < 5 * 5) return; }
    else {
      const cands = N.map((n, i) => i).filter(i => i > 1 && this.hidden(N[i][0], PIER.y + 1, N[i][1]) && d2(N[i][0], N[i][1], P.x, P.z) > 8 * 8);
      if (!cands.length) return; start = pick(cands); x = N[start][0] + rand(-1, 1); z = N[start][1] + rand(-1, 1);
    }
    const p = Peds.spawnAt(x, z, { h: 0, look: this.look(), state: 'ems', tag: 'pier', noMind: true }); if (!p) return;
    // a few stops (the stands, the booths, watching the rides, the rail), then off the pier
    const stops = [], n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) stops.push(pick(PIER.spots));
    p.job = { pier: true, kind: 'stroll', node: start, path: [], stops, ph: 'go', sp: rand(1.05, 1.45) };
    p.timer = 1e9; p.curious = false;
    this.crowd.push({ p });
    if (start === 0) p.job.path = [[N[0][0] + rand(-2, 2), N[0][1]]];
  },
  spawnSitter() {
    const free = PIER.benches.filter(s => s.alive && (s.sitters || 0) === 0 && this.hidden(s.x, PIER.y + 1, s.z) && d2(s.x, s.z, Player.x, Player.z) > 6 * 6);
    if (!free.length) return;
    const b = pick(free), h = b.rot, two = Math.random() < 0.45, made = [];
    for (const lx of two ? [-0.45, 0.45] : [rand(-0.4, 0.4)]) {
      const x = b.x + Math.cos(h) * lx + Math.sin(h) * -0.06, z = b.z - Math.sin(h) * lx + Math.cos(h) * -0.06;
      const p = Peds.spawnAt(x, z, { h, look: this.look(), state: 'sit', tag: 'pier', noMind: true }); if (!p) continue;
      p.state = 'sit'; p.bench = { s: b, x, z, h }; p.anim.benchW = 1; p.timer = 1e9; p.sitY = PIER.y; p.y = PIER.y; p.job = null; p.curious = false;
      if (Math.random() < 0.4) p.busyGest = 0.6;
      made.push(p);
    }
    b.sitters = made.length;
    for (const p of made) this.sitters.push({ p, b, t: rand(50, 160) });
  },
  // ---------- riders: in the gondolas, on the horses, in the swings ----------
  ridersUp(kind, want) {
    const have = this.riders.filter(r => r.kind === kind);
    if (have.length >= want) return;
    const ok = kind === 'wheel' ? true : kind === 'carousel' ? this.C.ph === 'load' || this.hidden(PIER.carousel.x, PIER.y + 2, PIER.carousel.z) : this.S.ph === 'load' || this.hidden(PIER.swings.x, PIER.y + 5, PIER.swings.z);
    if (!ok || Math.random() < 0.5) return;
    if (kind === 'wheel') {
      const n = PIER.wheel.n, used = new Set(have.map(r => r.k)); if (this.ride && this.ride.kind === 'wheel') used.add(this.ride.k);
      const free = []; for (let k = 0; k < n; k++) { const g = PierArt.gondola(k); if (!used.has(k) && g && this.hidden(g.x, g.y - 1, g.z)) free.push(k); }
      if (!free.length) return; this.addRider('wheel', { k: pick(free), side: Math.random() < 0.5 ? 1 : -1 });
      return;
    }
    if (kind === 'carousel') {
      const free = PierArt.carSlots.filter(s => !have.some(r => r.slot === s) && !(this.ride && this.ride.slot === s));
      if (free.length) this.addRider('carousel', { slot: pick(free) });
      return;
    }
    const used = new Set(have.map(r => r.chair)); if (this.ride && this.ride.kind === 'swings') used.add(this.ride.k);
    const free = []; for (let k = 0; k < PIER.swings.n; k++) if (!used.has(k)) free.push(k);
    if (free.length) this.addRider('swings', { chair: pick(free) });
  },
  addRider(kind, o) {
    const p = Peds.spawnAt(PIER.places.entry.x, PIER.places.entry.z, { h: 0, look: this.look(), state: 'sit', tag: 'pier', noMind: true, noBrain: true }); if (!p) return null;
    p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: p.x, z: p.z, h: 0 }; p.anim.benchW = 1; p.timer = 1e9; p.job = null; p.curious = false; p.noSep = true;
    const r = Object.assign({ p, kind }, o);
    if (kind === 'carousel') p.anim.seatPose = o.slot.chariot ? POSES.bench : POSES.horse;
    if (kind === 'swings') { r.pose = Object.assign({}, POSES.swingSit); p.anim.seatPose = r.pose; }
    this.riders.push(r);
    this.riderPlace(r, 0);
    p.y = p.sitY; p.x = p.bench.x; p.z = p.bench.z; p.h = p.wantH = p.bench.h;
    return r;
  },
  riderPlace(r, dt) {
    const p = r.p, B = p.bench; let x, y, z, h;
    if (r.kind === 'wheel') { const g = PierArt.gondola(r.k); if (r.dx === undefined) r.dx = rand(-0.35, 0.35); x = g.x + r.dx; z = g.z + r.side * 0.56; y = g.y - 2.25; h = r.side > 0 ? Math.PI : 0; }
    else if (r.kind === 'carousel') { const s = PierArt.carSlot(r.slot); x = s.x; z = s.z; y = r.slot.chariot ? s.y - 0.02 : s.y + 0.1; h = s.h; }
    else { const c = PierArt.swingSeat(r.chair); x = c.x; z = c.z; y = c.y - 0.44; h = c.h; r.pose.bodyRoll = PR_ROLL * c.roll * 0.85; }
    // (a little ahead of where it's going: the body follows its seat with a lag)
    const vy = dt > 0 && r.ly !== undefined ? (y - r.ly) / dt : 0; r.ly = y;
    B.x = x; B.z = z; B.h = h; p.sitY = y + vy / 12; p.x = x; p.z = z;
  },
  ridersStep(dt) { for (const r of this.riders) if (!r.p.removed) this.riderPlace(r, dt); },
  // the car at the platform: whoever's in it gets off (and walks away), and maybe someone gets on
  wheelSwap(k) {
    if (this.ride && this.ride.kind === 'wheel' && this.ride.k === k) return;
    const L = PIER.places;
    for (const r of this.riders.filter(q => q.kind === 'wheel' && q.k === k)) {
      const p = r.p; r.p = null; this.riders = this.riders.filter(q => q !== r);
      if (p.removed) continue;
      p.state = 'ems'; p.anim.benchW = 0; p.anim.seatPose = null; p.bench = null; p.noSep = false;
      p.x = PIER.wheel.x + rand(-0.5, 0.5); p.z = PIER.wheel.pen.z0 + 0.4; p.y = PIER.y;
      p.job = { pier: true, kind: 'stroll', node: 14, path: [[L.wheelGate.x, L.wheelGate.z - 1.2]], stops: [pick(PIER.spots)], ph: 'go', sp: rand(1.05, 1.35) };
      this.crowd.push({ p });
    }
    if (Math.random() < 0.6 && this.riders.filter(q => q.kind === 'wheel').length < Math.round(6 * this.busy())) this.addRider('wheel', { k, side: Math.random() < 0.5 ? 1 : -1 });
  },
  clearGondola(k) { for (const r of this.riders.filter(q => q.kind === 'wheel' && q.k === k)) r.p.remove(); this.riders = this.riders.filter(q => !(q.kind === 'wheel' && q.k === k)); },
  // ---------- the ways people go about (10l's ems state hands them here) ----------
  route(from, to) {
    if (!this._next) {
      // (all the shortest ways through the little graph, once)
      const N = PIER.nodes, n = N.length, D = [], nx = [];
      for (let i = 0; i < n; i++) { D.push(new Array(n).fill(Infinity)); nx.push(new Array(n).fill(-1)); D[i][i] = 0; nx[i][i] = i; }
      for (const [a, b] of PIER.edges) { const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); D[a][b] = D[b][a] = d; nx[a][b] = b; nx[b][a] = a; }
      for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (D[i][k] + D[k][j] < D[i][j]) { D[i][j] = D[i][k] + D[k][j]; nx[i][j] = nx[i][k]; }
      this._next = nx;
    }
    const out = []; let c = from;
    for (let g = 0; g < 40 && c !== to && c >= 0; g++) { c = this._next[c][to]; if (c < 0) break; out.push([PIER.nodes[c][0], PIER.nodes[c][1]]); }
    return out;
  },
  crew(p, J, dt) {
    const a = p.anim;
    if (J.kind === 'staff') {
      p.timer = 1e9;
      if (Emergency.walkTo(p, J.at.x, J.at.z, 1.1, dt) === false && d2(p.x, p.z, J.at.x, J.at.z) > 0.04) return;
      p.wantH = J.at.h;
      if (J.serve > 0) { J.serve -= dt; a.reach = Math.max(0, Math.sin((1.6 - J.serve) * 2.4)) * 0.8; if (J.serve <= 0) a.reach = 0; }
      // (the ride operators at their levers; the barkers wave people over)
      else if (J.role === 'ringsOp' || J.role === 'hoopsOp' || J.role === 'strikerOp') { J.w = (J.w || 0) + dt; p.busyGest = Math.sin(J.w * 0.7) > 0.6 ? 0.8 : 0; }
      return;
    }
    if (J.kind === 'fish') { p.timer = 1e9; p.x = J.at.x; p.z = J.at.z; p.wantH = J.at.h; a.over = POSES.fishHold; a.overW = 1; return; }
    if (J.kind === 'stroll') {
      if (J.ph === 'wait') {
        J.t -= dt; p.wantH = J.h;
        if (J.t <= 0) { J.ph = 'go'; if (Math.random() < 0.18) Brain.bark(p, pick(PIER_TALK.crowd), 2.2); }
        return;
      }
      if (J.path.length) { const q = J.path[0]; if (Emergency.walkTo(p, q[0], q[1], J.sp, dt)) J.path.shift(); return; }
      // (at a stop: stand there a while; then on to the next, or off the pier)
      if (J.at) { J.ph = 'wait'; J.t = J.at.kind === 'rail' ? rand(12, 30) : J.at.kind === 'food' ? rand(6, 12) : rand(8, 20); J.h = J.at.h; J.node = J.at.n; J.at = null; return; }
      const nx = J.stops.shift();
      if (nx) { J.path = this.route(J.node, nx.n); J.path.push([nx.x + rand(-0.2, 0.2), nx.z + rand(-0.2, 0.2)]); J.at = nx; return; }
      if (!J.leaving) { J.leaving = true; J.path = this.route(J.node, 0); J.path.push([PIER.nodes[0][0] + rand(-3, 3), PIER.nodes[0][1] - 8]); return; }
      p.job = null; p.tag = null; p.noSep = false; p.state = 'walk'; if (p.attachToRing) p.attachToRing(); else p.remove();
    }
  },
  dropAll() {
    for (const L of [this.crowd, this.sitters, this.riders, this.staff, this.fishers]) for (const c of L) if (c.p && !c.p.removed) c.p.remove();
    for (const b of PIER.benches) b.sitters = 0;
    for (const r of this.rods) r.visible = false;
    this.crowd = []; this.sitters = []; this.riders = []; this.staff = []; this.fishers = [];
  },
  reset() { if (this.ride && Acts.cur) Acts.abort(); this.ride = null; this.game = null; this.meter(false); this.prize = null; },
  blips() { return PierArt.built ? [{ x: PIER.places.arch.x, z: PIER.places.arch.z - 2, wheel: true, color: '#ff7ab0', name: 'Beacon Pier', desc: 'The amusement pier: the Beacon Wheel, the carousel, the Sea Swings, games for prizes, corn dogs and cotton candy. Ten till midnight.' }] : []; },
};
// (which way a swing rider leans as the chair swings out: toward the middle)
const PR_ROLL = 1;
