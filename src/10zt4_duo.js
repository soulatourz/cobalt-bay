// ============================================================
// V126: two of you. Ash (the one you've been playing: your look, your wardrobe, your haircut) and Cass, your partner.
//  - Cass is in your phone (I): come and meet me, wait here, go home.
//  - With you, Cass walks at your side, rides beside you and deals with trouble: a gun for a gun, fists for fists.
//    At three bars, when the police are shooting, Cass shoots back.
//  - O switches who you play. Side by side it's instant; in a car the other one takes the wheel; apart, the city
//    cuts across to wherever they are (not with the police after you, and not in the middle of a story job). Each
//    keeps their own clothes, hair, ink, the cash on them and how hurt they are; the bank account, the cars, the
//    guns and the bars are shared.
//  - In on the job: in a hold-up Cass keeps the customers on the floor (nobody calls it in) and leans on the clerk
//    (the safe opens faster); in a chase Cass leans out of the window and shoots out the pursuers' tyres.
//  - Down: the ambulance takes Cass to the hospital, out of it for six hours.
// ============================================================
const DUO = { names: ['Ash', 'Cass'], hp: 160, down: 6, near: 25, tyreR: 42, waitR: 150 };
const DUO_SAY = {
  hello: ['There you are.', 'Miss me?', 'Right, what are we doing?'],
  threat: ['Gun! Get down!', 'I see him.', 'Behind the car!'],
  fist: ['Want some?', 'Back off him.', 'Walk away.'],
  clear: ['Clear.', 'That\'s done.', 'You good?'],
  cops: ['They\'re shooting!', 'Keep your head down.', 'I\'ve got the left.'],
  tyres: ['Hold it steady!', 'Got his tyre!', 'Go, go!'],
  room: ['Everybody down! Phones on the floor!', 'Nobody moves, nobody gets hurt.', 'Hands where I can see them.'],
};
// the parts of a look that are who someone is (they stay with them through any change of clothes)
const DUO_IDENT = ['fem', 'skin', 'hair', 'hairStyle', 'eyes', 'face', 'shape', 'height', 'build', 'age', 'beard', 'beardAmt', 'beardStyle', 'tat', 'fade', 'fadeSkin', 'hairDesign', 'style'];
const Duo = {
  p: null, gCar: null, fireT: 0, saidT: -99, tgt: null, gT: 0, gHit: 0, gFire: 0, prog: null, helloT: 0, vert: 0, gun: null,
  S() { return Save.d.duo || (Save.d.duo = { mode: 'home', me: 0, other: null, down: 0, wait: null, met: false }); },
  me() { return DUO.names[this.S().me]; },
  them() { return DUO.names[1 - this.S().me]; },
  // the one you're not playing: their look, their cash, how they are, their wardrobe
  other() {
    const S = this.S();
    if (!S.other) {
      const fem = !(Player.look && Player.look.fem);
      const look = fillLook(Object.assign({}, LOOK_PLAYER, { fem, age: 0.22, shirt: '#ece6da', jacket: true, jacketCol: '#6e2b2b', pants: '#202329', hat: false, glasses: false, shorts: false, beard: false, hairStyle: fem ? 'long' : 'short', hair: '#2a1a12', skin: '#b67a52', seed: 7317, height: fem ? 0.97 : 1.03 }));
      const style = {}, mine = {};
      for (const k of Object.keys(look)) (DUO_IDENT.includes(k) ? style : mine)[k] = look[k];
      S.other = { look, cash: 150, hp: 100, outfit: 'mine', mine, style };
    }
    return S.other;
  },
  down() { return this.S().down > Heist.hours(); },
  reset() { this.drop(); this.gCar = null; },
  drop() { if (this.p && !this.p.removed) { this.keepHp(); this.p.remove(); } this.p = null; },
  keepHp() { const g = this.p; if (g && !g.dead) this.other().hp = clamp(Math.round(g.hp / g.maxHp * 100), 1, 100); },
  // with you right now (close, on foot or in the seat beside you)
  withYou() {
    const g = this.p, P = Player, v = P.vehicle;
    if (v && this.gCar === v && v.paxLook === this.other().look) return true;
    return !!(g && !g.removed && !g.dead && !g.rag && this.S().mode === 'follow' && d2(g.x, g.z, P.x, P.z) < 12 * 12);
  },
  // ---------- the partner on foot ----------
  spawn(x, z, h, y) {
    const O = this.other();
    const g = Peds.spawnAt(x, z, { look: O.look, tag: 'partner', noMind: true, state: 'guard', h });
    g.maxHp = DUO.hp; g.hp = DUO.hp * clamp(O.hp, 10, 100) / 100; g.tough = true; g.myGuard = true; g.partner = true; g.guardName = this.them(); g.onSlabs = true;
    if (y !== undefined) g.y = y;
    this.p = g; this.tgt = null; this.prog = null; this.vert = 0;
    return g;
  },
  spawnNear(walkUp) {
    const P = Player;
    let { x, z } = Staff.nearSpot();
    if (walkUp) for (let k = 0; k < 14; k++) { const q = Missions.ringPointAround(P.x, P.z, 16, 30); if (q && q.b && Shots.clear(q.x, P.y + 1, q.z, P.x, P.y + 1, P.z)) { x = q.x; z = q.z; break; } }
    const g = this.spawn(x, z, Math.atan2(P.x - x, P.z - z), walkUp ? undefined : (P.state === 'swim' ? groundHeight(x, z) : P.y));
    if (walkUp) this.helloT = Game.time;
    return g;
  },
  // where they walk: at your left shoulder, half a step back
  spot() {
    const P = Player, fx = Math.sin(P.h), fz = Math.cos(P.h);
    if (Dating.date) return { x: P.x - fx * 4.2 + fz * 1.2, z: P.z - fz * 4.2 - fx * 1.2 };
    return { x: P.x - fx * 0.55 - fz * 1.05, z: P.z - fz * 0.55 + fx * 1.05 };
  },
  say(list, mood = 'calm', gap = 5) { const g = this.p; if (!g || Game.time - this.saidT < gap) return; this.saidT = Game.time; Brain.bark(g, pick(list), 2.2, mood); },
  // who's coming at you (the bodyguard's eye for it), and at three bars the police shooting at you
  threat() {
    const t = Staff.threat();
    if (t) return t;
    if (Police.heatLevel < 3) return null;
    const g = this.p; let best = null, bd = 34 * 34;
    for (const p of Peds.list) {
      if (!p.cop || p.dead || p.removed || p.rag || p.ko || !p.gunType) continue;
      const dd = d2(p.x, p.z, g.x, g.z);
      if (dd < bd && Shots.clear(g.x, g.y + 1.4, g.z, p.x, p.y + 1.2, p.z)) { bd = dd; best = p; }
    }
    return best;
  },
  footTick(dt) {
    const S = this.S(), P = Player;
    let g = this.p;
    // (on a date: Cass gives you two some room, and catches you up after)
    if (Dating.date) { if (g) { Brain.bark(g, 'I\'ll leave you to it.', 2, 'calm'); this.drop(); } return; }
    if (!g || g.removed) { g = this.spawnNear(false); }
    if (g.state === 'leavecar') return;
    if (g.state !== 'guard') { if (g.state === 'fly' || g.state === 'down' || g.state === 'getup' || g.rag) return; g.state = 'guard'; }
    const d = Math.hypot(g.x - P.x, g.z - P.z);
    if (d > 60 && P.state !== 'swim') { this.drop(); this.spawnNear(false); return; }
    if (Math.abs(g.y - P.y) > 2.6 && P.state === 'foot') { if ((this.vert += dt) > 1.5) { this.drop(); this.spawnNear(false); return; } } else this.vert = 0;
    if (this.helloT && Game.time - this.helloT > 1 && d < 4) { this.helloT = 0; Brain.bark(g, pick(DUO_SAY.hello), 2.4, 'calm'); g.waveT = 1; }
    // a hold-up on: the room's theirs
    const J = typeof StoreRob !== 'undefined' && StoreRob.job;
    if (J && Interiors.inside === J.s && !J.safeDone) { this.holdRoom(g, J, dt); return; }
    // (the casino: gun on the guards)
    const CJ = typeof Casino !== 'undefined' && Casino.job;
    if (CJ && CJ.crew && Casino.inside && Casino.inside()) {
      let gd = null, bd = 30 * 30;
      for (const q of (ResortLife.people || [])) if (q.staff === 'guard' && !q.dead && !q.removed) { const dd = d2(q.x, q.z, g.x, g.z); if (dd < bd) { bd = dd; gd = q; } }
      if (!g.gunType) g.arm('pistol', { acc: 1.1, dmg: 0.6 });
      if (gd) { g.wantH = Math.atan2(gd.x - g.x, gd.z - g.z); g.aimW = 1; g.aimX = gd.x; g.aimY = gd.y + 1.2; g.aimZ = gd.z; gd.handsUpT = 2; }
      const s = this.spot(); Staff.gMove(g, s.x, s.z, dt, g.wantH);
      this.say(DUO_SAY.room, 'angry', 7);
      return;
    }
    // (a bank: the lobby)
    const BJ = typeof Banks !== 'undefined' && Banks.job;
    if (BJ && Interiors.inside === BJ.s && BJ.rec) { this.holdRoom(g, { s: BJ.s, rec: BJ.rec, x: P.x, z: P.z }, dt); return; }
    this.gT -= dt;
    if (this.gT <= 0) { this.gT = 0.25; this.tgt = this.threat(); }
    const t = this.tgt;
    if (t && (t.dead || t.removed || t.rag || t.ko)) { this.tgt = null; if (g.gunType) g.disarm(); g.aimW = 0; this.say(DUO_SAY.clear, 'calm', 4); return; }
    if (t) { this.engage(g, t, dt); return; }
    if (g.gunType) { g.disarm(); g.aimW = 0; }
    const s = this.spot();
    if (P.state === 'swim' || Staff.wet(s.x, s.z)) { g.wantH = Math.atan2(P.x - g.x, P.z - g.z); this.prog = null; return; }
    if (d > 4) {
      if (!this.prog || d < this.prog.d - 0.6) this.prog = { d, t: Game.time };
      else if (Game.time - this.prog.t > 2.5) { this.prog = null; this.drop(); this.spawnNear(false); return; }
    } else this.prog = null;
    Staff.gMove(g, s.x, s.z, dt, d < 3.5 ? P.h : undefined);
  },
  // a gun for a gun (from beside you, never through you), fists for fists
  engage(g, t, dt) {
    const P = Player, dx = t.x - g.x, dz = t.z - g.z, d = Math.hypot(dx, dz) || 1, armed = !!t.gunType || (Money.mug && Money.mug.p === t);
    this.say(t.cop ? DUO_SAY.cops : armed ? DUO_SAY.threat : DUO_SAY.fist, 'alarm', 6);
    if (armed) {
      if (!g.gunType) g.arm('pistol', { acc: 1.1, dmg: 0.6 });
      const ux = t.x - P.x, uz = t.z - P.z, ul = Math.hypot(ux, uz) || 1;
      Staff.gMove(g, P.x - uz / ul * 1.4 + ux / ul * 0.6, P.z + ux / ul * 1.4 + uz / ul * 0.6, dt, Math.atan2(dx, dz));
      g.wantH = Math.atan2(dx, dz);
      g.aimW = 1; g.aimX = t.x; g.aimY = t.y + 1.25; g.aimZ = t.z;
      this.gFire -= dt;
      if (this.gFire <= 0 && d < 32) {
        const my = g.y + 1.45, mx = g.x + Math.sin(g.h) * 0.4, mz = g.z + Math.cos(g.h) * 0.4;
        const sx = t.x - mx, sz = t.z - mz, L2 = sx * sx + sz * sz || 1, u = ((P.x - mx) * sx + (P.z - mz) * sz) / L2;
        const inLine = !P.vehicle && u > -0.05 && u < 1 && d2(mx + sx * u, mz + sz * u, P.x, P.z) < 0.8 * 0.8;
        if (!inLine && Shots.clear(g.x, my, g.z, t.x, t.y + 1.2, t.z)) { this.gFire = rand(0.5, 0.85); Shots.fire(g, WEAPONS.pistol, mx, my, mz, t.x, t.y + 1.15, t.z, 0.035, { dmgScale: 0.65 }); }
        else this.gFire = 0.12;
      }
      return;
    }
    if (g.gunType) { g.disarm(); g.aimW = 0; }
    if (d > 1.25) { Staff.gMove(g, t.x - dx / d * 0.9, t.z - dz / d * 0.9, dt, Math.atan2(dx, dz)); return; }
    g.wantH = Math.atan2(dx, dz);
    this.gHit -= dt;
    if (this.gHit <= 0) {
      this.gHit = rand(0.7, 1.0);
      const name = pick(['cross', 'hook', 'jab']), A = ATTACKS[name], fx = Math.sin(g.wantH), fz = Math.cos(g.wantH);
      g.anim.attack(name); g.atkHit = true;
      const AH = Object.assign({}, A, { dmg: A.dmg * 1.5 });
      Game.later(A.hit, () => { if (!t.removed && !t.dead && !t.rag && this.p === g && d2(t.x, t.z, g.x, g.z) < 1.9 * 1.9) Fight.land(g, t, AH, fx, fz); });
    }
  },
  // in a hold-up: by the door, gun on the customers
  holdRoom(g, J, dt) {
    if (!g.gunType) g.arm('pistol', { acc: 1.1, dmg: 0.6 });
    const door = J.s.door, P = Player;
    const tx = door.x + (P.x - door.x) * 0.35, tz = door.z + (P.z - door.z) * 0.35;
    // (the nearest of the customers, or the room)
    let aim = null, bd = 12 * 12;
    for (const q of J.rec.peds) if (!q.staff && !q.dead && !q.removed) { const dd = d2(q.x, q.z, g.x, g.z); if (dd < bd) { bd = dd; aim = q; } }
    const ax = aim ? aim.x : J.x, az = aim ? aim.z : J.z, ay = aim ? aim.y + 1.1 : P.y + 1.0;
    Staff.gMove(g, tx, tz, dt, Math.atan2(ax - g.x, az - g.z));
    g.wantH = Math.atan2(ax - g.x, az - g.z);
    g.aimW = 1; g.aimX = ax; g.aimY = ay; g.aimZ = az;
    if (aim) { aim.handsUpT = 2; if (aim.state !== 'cower' && aim.state !== 'handsup') aim.state = 'idle'; aim.timer = 1e9; }
    this.say(DUO_SAY.room, 'angry', 7);
  },
  // ---------- in the car ----------
  carTick(dt) {
    const P = Player, v = P.vehicle, O = this.other();
    const g = this.p;
    // (getting in with you: the seat beside you; a bike, a plane, a boat, a two-seater with someone in it: they
    // catch you up after)
    if (g && !g.removed && this.gCar !== v && d2(g.x, g.z, P.x, P.z) < 30 * 30) {
      const seat = !Dating.date && !v.t.moto && !v.t.air && !v.t.boat && !v.t.tracked && !v.turret && !v.towJob && v.t.L < 6.4 && (!v.paxLook || v.paxLook === Staff.gLook);
      if (seat) { if (v.paxLook === Staff.gLook) { v.clearPassenger(); Staff.gCar = 'own'; } v.setPassenger(O.look); this.gCar = v; }
      else this.gCar = 'own';
      this.drop();
    }
    if (this.gCar !== v || v.paxLook !== O.look) { if (v.gunner && v.gunner.mine) v.gunner = null; return; }
    if (Dating.date) { v.clearPassenger(); this.gCar = 'own'; return; }
    this.tyres(v, dt);
  },
  // a chase: out of the window at the pursuers' tyres
  tyres(v, dt) {
    let G = v.gunner && v.gunner.mine ? v.gunner : null;
    let t = this.tgt && !this.tgt.dead && !this.tgt.removed && this.tgt.policeUnit ? this.tgt : null;
    this.gT -= dt;
    if (this.gT <= 0) {
      this.gT = 0.35; t = null;
      if (Police.heatLevel > 0 && v.t.L < 6.4) {
        let bd = DUO.tyreR * DUO.tyreR;
        for (const u of Police.units()) {
          if (u.t.air || u.t.boat || u.t.tracked || !Wear.uses(u) || Wear.runFlat(u)) continue;
          const dd = d2(u.cx, u.cz, v.cx, v.cz);
          if (dd < bd && dd > 9 && Shots.clear(v.cx, v.y + 1.3, v.cz, u.cx, u.y + 0.5, u.cz)) { bd = dd; t = u; }
        }
      }
      this.tgt = t;
    }
    if (!t) { if (G) { G.aimW = damp(G.aimW, 0, 5, dt); if (G.aimW < 0.05) v.gunner = null; } return; }
    if (!G) G = v.gunner = { side: -1, gun: 'pistol', aimW: 0, mine: true, tx: t.cx, ty: t.y + 0.4, tz: t.cz };
    // (at a front wheel: its tyre)
    const wi = t.model && t.model.wheels && t.model.wheels.length ? (G.wi !== undefined && G.wt === t ? G.wi : (G.wi = Math.random() < 0.5 ? 0 : 1, G.wt = t, G.wi)) : -1;
    const w = wi >= 0 ? Wear.wheelXZ(t, wi) : [t.cx, t.cz];
    G.tx = w[0]; G.ty = t.y + 0.3; G.tz = w[1];
    G.aimW = damp(G.aimW, 1, 5, dt);
    this.fireT -= dt;
    if (G.aimW > 0.8 && this.fireT <= 0) {
      this.fireT = rand(0.55, 1.0);
      let mx, my, mz;
      if (G.muzzle && v.pax && v.pax.gunType) { mx = G.muzzle.x; my = G.muzzle.y; mz = G.muzzle.z; }
      else { const m = v.local(-(v.t.Wd / 2 + 0.3), v.model.seat[2] + 0.3); mx = m[0]; my = v.y + 1.2; mz = m[1]; }
      // (aimed shots at a tyre: a moving car's harder)
      const spread = 0.012 + Math.abs(v.speed - t.speed) * 0.0012 + v.speed * 0.0006;
      Shots.fire({ x: v.cx, z: v.cz, car: v, duo: true }, WEAPONS.pistol, mx, my, mz, G.tx, G.ty, G.tz, spread, { dmgScale: 0.3, fromCar: v });
      if (v.pax) v.pax.rec = Math.min(1.2, (v.pax.rec || 0) + 0.8);
      this.say(DUO_SAY.tyres, 'alarm', 6);
    }
  },
  // out of the car: out with you (or along in a minute)
  outTick() {
    const P = Player, c = this.gCar, O = this.other();
    if (!c) return;
    if (c !== 'own' && !c.removed && c.paxLook === O.look && d2(c.cx, c.cz, P.x, P.z) < 20 * 20) {
      if (c.gunner && c.gunner.mine) c.gunner = null;
      const g = Peds.fromCar(c, -1, O.look, 'guard', { tag: 'partner', noMind: true });
      g.maxHp = DUO.hp; g.hp = DUO.hp * clamp(O.hp, 10, 100) / 100; g.tough = true; g.myGuard = true; g.partner = true; g.guardName = this.them(); g.onSlabs = true;
      this.p = g;
    } else { if (c !== 'own' && !c.removed && c.paxLook === O.look) c.clearPassenger(); this.spawnNear(false); }
    this.gCar = null;
  },
  // ---------- each frame ----------
  update(dt) {
    if (Game.state !== 'play' || !Game.started) return;
    const S = this.S(), P = Player;
    // (a minute in: Cass is in your phone)
    if (!S.met && Game.time > 90 && !this.told) { this.told = true; HUD.hint('duoIntro', `${this.them()}, your partner, is in your phone (I): call them over. O switches who you play.`); }
    const g = this.p;
    // down: the ambulance takes them
    if (g && g.dead) {
      S.down = Heist.hours() + DUO.down; S.mode = 'home'; this.other().hp = 100; this.p = null;
      HUD.toast(`${this.them()} is down. The ambulance takes them to Cobalt General: out in six hours.`);
      Save.write(); return;
    }
    if (S.mode === 'follow' && this.down()) S.mode = 'home';
    if (S.mode === 'follow') {
      if (P.vehicle && P.state === 'car') { this.carTick(dt); return; }
      if (Staff.ride) { this.drop(); this.gCar = 'own'; return; }
      if (Acts.cur && !this.p) return;
      if (this.gCar) this.outTick();
      this.footTick(dt);
      return;
    }
    // (in the car with you, and you've told them to wait: out they get)
    if (this.gCar && this.gCar !== 'own' && !this.gCar.removed && this.gCar.paxLook === this.other().look) { this.gCar.clearPassenger(); }
    this.gCar = null;
    if (S.mode === 'wait' && S.wait) {
      const d = Math.hypot(S.wait.x - P.x, S.wait.z - P.z);
      if (!this.p && d < DUO.waitR) this.spawn(S.wait.x, S.wait.z, S.wait.h, S.wait.y);
      else if (this.p && d > DUO.waitR + 30) this.drop();
      if (this.p && this.p.state === 'guard') {
        const t = (this.gT -= dt) <= 0 ? (this.gT = 0.3, this.tgt = d < 30 ? Staff.threat() : null) : this.tgt;
        if (t && !t.dead && !t.removed) this.engage(this.p, t, dt);
        else { if (this.p.gunType) { this.p.disarm(); this.p.aimW = 0; } Staff.gMove(this.p, S.wait.x, S.wait.z, dt, d < 12 ? Math.atan2(P.x - this.p.x, P.z - this.p.z) : S.wait.h); }
      }
    } else if (this.p) this.drop();
  },
  // ---------- switching (O) ----------
  canSwitch() {
    const S = this.S();
    if (this.down()) return `${this.them()} is in the hospital till ${Staff.until(S.down)}.`;
    if (Game.over || Game.state !== 'play') return 'Not now.';
    if (Missions.active && !Missions.active.def.auto) return 'Not in the middle of a job.';
    if (Acts.cur || Staff.ride || HUD.shopOpen || Outfitter.session || Interiors.session) return 'Not now.';
    const together = this.withYou();
    if (!together && Police.heatLevel > 0) return `Not with the police after you: get ${this.them()} beside you, or lose them first.`;
    if (!together && (Player.vehicle || Player.state !== 'foot')) return 'Get out of the car first.';
    if (Player.state !== 'foot' && Player.state !== 'car') return 'Not now.';
    return null;
  },
  switchKey() {
    const why = this.canSwitch();
    if (why) { HUD.toast(why); Audio.dry && Audio.dry(); return false; }
    const P = Player, v = P.vehicle, g = this.p;
    if (v && this.gCar === v && v.paxLook === this.other().look) {
      // (in the car: the other one takes the wheel)
      const old = this.swapPersona();
      if (v.gunner && v.gunner.mine) v.gunner = null;
      v.clearPassenger(); v.setPassenger(old.look);
      HUD.toast(`${this.me()} takes the wheel.`);
      return true;
    }
    if (g && !g.removed && this.withYou()) {
      // (side by side: you're them now, and they're beside you)
      const gx = g.x, gz = g.z, gh = g.h, gy = g.y, px = P.x, pz = P.z, ph = P.h, py = P.y;
      Game.fade(0.45);
      Game.later(0.2, () => {
        this.keepHp();
        if (!g.removed) g.remove(); this.p = null;
        const old = this.swapPersona();
        P.place(gx, gz, gh, gy);
        CameraRig.yaw = gh + Math.PI; CameraRig.init = false;
        this.spawn(px, pz, ph, py);
        HUD.toast(`You're ${this.me()} now.`);
      });
      return true;
    }
    // (apart: the city cuts across to wherever they are)
    const S = this.S();
    const at = S.mode === 'wait' && S.wait ? S.wait : City.places.safehouse;
    const px = P.x, pz = P.z, ph = P.h, py = P.y;
    Game.fade(1.2);
    Game.later(0.55, () => {
      this.drop();
      const old = this.swapPersona();
      P.place(at.x, at.z, at.h || 0, at.y);
      CameraRig.yaw = (at.h || 0) + Math.PI; CameraRig.init = false;
      // (the one you were waits where you left them)
      S.mode = 'wait'; S.wait = { x: px, z: pz, h: ph, y: py };
      HUD.toast(`You're ${this.me()} now. ${this.them()}'s waiting where you left them: call them from the phone.`);
    });
    return true;
  },
  // who's who: the one you're playing out, the other in
  swapPersona() {
    const S = this.S(), H = Save.d.home, P = Player, O = this.other();
    const was = { look: P.look, cash: Save.d.cash, hp: Math.round(P.health), outfit: H.outfit, mine: H.mine, style: H.style, marked: Save.d.marked || 0 };
    H.outfit = O.outfit; H.mine = O.mine; H.style = O.style;
    Save.d.cash = O.cash || 0; Save.d.marked = O.marked || 0;
    P.health = clamp(O.hp || 100, 20, 100);
    if (P.slot >= 0) Humans.release(P.slot);
    P.look = O.look; P.slot = Humans.alloc(O.look);
    if (typeof Mask !== 'undefined' && Mask.sync) Mask.sync();
    S.other = was; S.me = 1 - S.me;
    // (each slings their own long gun: V129)
    const c1 = Save.d.carry; Save.d.carry = Save.d.carry2 || null; Save.d.carry2 = c1 || null; Arsenal.fix();
    if (HUD.cashShown !== undefined) HUD.cashShown = Save.d.cash;
    Save.write();
    return was;
  },
  // ---------- the phone ----------
  phoneRow(D, P, opt) { opt({ text: this.them(), fn: () => { P.view = 'duo'; D.renderPhone(); } }, this.down() ? 'In the hospital' : this.S().mode === 'follow' ? 'With you' : this.S().mode === 'wait' ? 'Waiting where you left them' : 'At home'); },
  phoneView(D, P, add, opt) {
    const S = this.S(), n = this.them();
    add('phH', n);
    add('phDs', this.down() ? `In the hospital till ${Staff.until(S.down)}.` : 'Your partner in all of it. O switches who you play.');
    if (!this.down()) {
      if (S.mode !== 'follow') opt({ text: 'Come and meet me', fn: () => { this.call(); D.closePhone(); } }, `${n} comes to you`);
      else {
        opt({ text: 'Wait here', fn: () => { this.wait(); D.closePhone(); } }, `${n} stays where they are`);
        opt({ text: 'Go home', fn: () => { this.home(); D.closePhone(); } }, 'For now');
      }
      opt({ text: `Switch to ${n} (O)`, fn: () => { D.closePhone(); this.switchKey(); } }, 'Play as them');
    }
    opt({ text: 'Back', fn: () => D.phBack() });
  },
  call() {
    const S = this.S();
    if (S.mode === 'follow') return;
    S.mode = 'follow'; S.met = true; this.drop();
    if (!Player.vehicle) this.spawnNear(true); else this.gCar = 'own';
    HUD.toast(`${this.them()}: "On my way."`);
    HUD.hint('duo', `${this.them()}'s with you: they ride beside you and deal with trouble. O switches who you play.`);
  },
  wait() { const S = this.S(), g = this.p; if (!g) return; S.mode = 'wait'; S.wait = { x: g.x, z: g.z, h: g.h, y: g.y }; Brain.bark(g, 'I\'ll be here.', 2, 'calm'); },
  home() { const S = this.S(), g = this.p; S.mode = 'home'; if (g) Brain.bark(g, 'Call me.', 2, 'calm'); this.keepHp(); if (g) { g.state = 'walk'; g.speed = 1.3; g.tag = 'gone'; g.partner = false; g.myGuard = false; } this.p = null; },
  blips() {
    const S = this.S(), out = [];
    if (S.mode === 'wait' && S.wait && !this.down()) out.push({ x: S.wait.x, z: S.wait.z, color: '#f29ac0', small: true, name: this.them(), desc: 'Waiting for you: O switches to them' });
    return out;
  },
  prompt(key) { return null; },
};
