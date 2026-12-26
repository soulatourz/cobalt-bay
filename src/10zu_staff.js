// ============================================================
// (V62) People you hire. Sterling Protective, in your phone (I): a bodyguard at $2,500 a day, and a driver with his
// own car at $1,500 a day.
//  - Your bodyguard walks a step behind you and to the side. He gets in beside you when you drive (or follows in his
//    own car when the seat's taken: a date, a bike, a helicopter), steps between you and anyone crowding you, and
//    when someone comes at you (a mugger, someone squaring up, anyone with a gun on you) he draws and deals with it:
//    his fists for a fist fight, his pistol for a gun. Not the police: he doesn't do cops. Y to talk to him: wait
//    here, come with me, how's it looking, call it a day.
//  - Your driver brings his car round (a black Nordwerk Falke) and waits at the curb. E at it: where to (the
//    waypoint on your map, home, the places you go), and he drives you there through the traffic, you beside him:
//    sit back and watch the city go by, E to skip ahead, Y to be let out where you are. He waits wherever he dropped
//    you; call him round from the phone when you've walked off somewhere else.
// The day runs from when you hire them; another day from the phone, or they go home.
// ============================================================
const STAFF = {
  guardDay: 2500, driverDay: 1500, day: 24,
  guards: [['Marcus', false], ['Dana', true], ['Viktor', false], ['Rhea', true], ['Andre', false], ['Simone', true]],
  drivers: [['Walter', false], ['Ines', true], ['Theo', false], ['Gloria', true], ['Frank', false]],
  car: 'ssedan', carCol: '#141518', cruise: 12.5,
  say: {
    hello: ['Boss. I\'ve got you.', 'Sterling sent me. I\'m with you today.', 'Ready when you are.'],
    threat: ['Get behind me!', 'Back off! Now!', 'Stay down!', 'Drop it!'],
    fist: ['Not today, pal.', 'Walk away. Last chance.', 'Easy. Back up.'],
    clear: ['Clear.', 'We\'re good.', 'All clear, boss.'],
    crowd: ['Step back, please.', 'That\'s close enough.', 'Give us some room.'],
    cops: ['I don\'t do cops, boss. I\'ll be close.', 'Police. That\'s on you. I\'ll keep out of it.'],
    wait: ['I\'ll be right here.', 'Holding here.'],
    come: ['On you.', 'Right behind you.'],
    bye: ['Call Sterling when you need me.', 'Stay safe, boss.'],
    look: ['Quiet so far.', 'Two guys back there were watching you. They\'ve gone.', 'Nobody I don\'t like the look of.', 'All good. Keep walking.'],
    drvHello: ['Where to, boss?', 'Evening. Where are we going?', 'Morning. Where to?'],
    drvArrive: ['Here we are.', 'This is you.', 'Door to door.'],
    drvWait: ['I\'ll wait here.', 'Call me when you need me.'],
  },
};
const Staff = {
  g: null, gMode: 'follow', gCar: null, gWait: null, gT: 0, gTarget: null, gFire: 0, gSaid: -99, gHit: 0, crowd: null, gProg: null, homeSaid: false, gVert: 0,
  car: null, ride: null, latch: false,
  init() {},
  reset() {
    if (this.ride) this.endRide(true);
    if (this.g && !this.g.removed) this.g.remove();
    if (this.car && !this.car.removed && !this.car.isPlayer) this.car.remove();
    this.g = null; this.gMode = 'follow'; this.gCar = null; this.gWait = null; this.car = null; this.ride = null; this.crowd = null; this.gTarget = null;
  },
  S() { return Save.d.staff || (Save.d.staff = { guard: null, driver: null }); },
  now() { return Heist.hours(); },
  until(h) { return `${Time.weekday(Math.floor(h / 24))} ${Dating.hhmm(h % 24)}`; },
  // ---------- hiring, from the phone ----------
  hireGuard() {
    const S = this.S();
    if (!Money.can(STAFF.guardDay)) { HUD.toast(`Not enough in your account (${fmtMoney(STAFF.guardDay)})`); Audio.dry(); return false; }
    Money.pay(STAFF.guardDay);
    const [name, fem] = pick(STAFF.guards);
    S.guard = { name, fem, seed: Math.floor(Math.random() * 1e6), until: this.now() + STAFF.day };
    Save.d.stats.guards = (Save.d.stats.guards || 0) + 1;
    HUD.toast(`Sterling: "${name} is on the way. A minute, no more."`);
    HUD.hint('guard', 'Your bodyguard follows you, rides with you, and deals with anyone who comes at you (not the police). Y to talk to them: wait here, come with me, call it a day.');
    this.gMode = 'follow'; this.gWait = null;
    this.spawnGuard(true);
    Save.write();
    return true;
  },
  hireDriver() {
    const S = this.S();
    if (!Money.can(STAFF.driverDay)) { HUD.toast(`Not enough in your account (${fmtMoney(STAFF.driverDay)})`); Audio.dry(); return false; }
    Money.pay(STAFF.driverDay);
    const [name, fem] = pick(STAFF.drivers);
    S.driver = { name, fem, seed: Math.floor(Math.random() * 1e6), until: this.now() + STAFF.day };
    Save.d.stats.drivers = (Save.d.stats.drivers || 0) + 1;
    HUD.hint('driver', 'Your driver waits at the curb (on the map). Walk up to the car and press E: where to, and they drive you there. E skips ahead; Y lets you out where you are.');
    this.callDriver(true);
    Save.write();
    return true;
  },
  extend(who) {
    const S = this.S(), R = S[who], cost = who === 'guard' ? STAFF.guardDay : STAFF.driverDay;
    if (!R) return;
    if (!Money.can(cost)) { HUD.toast(`Not enough in your account (${fmtMoney(cost)})`); Audio.dry(); return; }
    Money.pay(cost);
    R.until = Math.max(R.until, this.now()) + STAFF.day;
    HUD.toast(`${R.name}: another day. Till ${this.until(R.until)}.`);
    Save.write();
  },
  dismiss(who, quiet) {
    const S = this.S(), R = S[who];
    if (!R) return;
    if (who === 'guard') {
      const g = this.g;
      if (g && !g.removed) { if (!quiet) Brain.bark(g, pick(STAFF.say.bye), 2.4, 'calm'); g.tag = null; g.myGuard = false; if (g.gunType) g.disarm(); g.state = 'walk'; g.attachToRing && g.attachToRing(); }
      if (this.gCar && this.gCar.paxLook && this.gCar.paxLook === this.gLook) this.gCar.clearPassenger();
      this.g = null; this.gCar = null; this.gMode = 'follow';
    } else {
      if (this.ride) this.endRide(true);
      const v = this.car;
      if (v && !v.removed && !v.isPlayer) { v.staffCar = false; v.driver = null; v.remove(); }
      this.car = null;
    }
    S[who] = null;
    if (!quiet) HUD.toast(`${R.name} has gone home.`);
    Save.write();
  },
  // ---------- the bodyguard ----------
  gLookOf(R) {
    const RR = mulberry32(R.seed || 1);
    // (a suit for the job: trousers, no skirt)
    return fillLook({ fem: !!R.fem, age: 0.22 + RR() * 0.2, wealth: 2, jacket: true, jacketCol: '#141518', shirt: '#f2f2ee', pants: '#141518', skirt: null, shorts: false, glasses: true, hat: false, carry: null, phone: false, noPhone: true, backpack: false, shoe: 'dress', height: R.fem ? 1.02 : 1.07, seed: R.seed || 1 });
  },
  spawnGuard(walkUp) {
    const R = this.S().guard; if (!R) return;
    const P = Player, look = this.gLook = this.gLookOf(R);
    let { x, z } = this.nearSpot();
    // (walking up from down the street: somewhere with a clear way to you)
    if (walkUp) for (let k = 0; k < 14; k++) { const q = Missions.ringPointAround(P.x, P.z, 18, 34); if (q && q.b && Shots.clear(q.x, P.y + 1, q.z, P.x, P.y + 1, P.z)) { x = q.x; z = q.z; break; } }
    const g = Peds.spawnAt(x, z, { look, tag: 'myguard', noMind: true, state: 'guard', h: Math.atan2(P.x - x, P.z - z) });
    g.maxHp = g.hp = 170; g.tough = true; g.myGuard = true; g.guardName = R.name; g.onSlabs = true;
    // (by you: on your floor, a deck, a platform; on the sand if you're swimming)
    if (!walkUp) g.y = (P.state === 'swim') ? groundHeight(x, z) : P.y;
    this.g = g; this.gTarget = null; this.gVert = 0;
    if (walkUp) this.helloT = Game.time;
  },
  // where they stand: a step behind you and to your right; with someone crowding you, between you and them
  gSpot() {
    const P = Player, fx = Math.sin(P.h), fz = Math.cos(P.h);
    // (out with someone: further back, on the other side, out of earshot)
    if (Dating.date) return { x: P.x - fx * 3.6 - fz * 0.9, z: P.z - fz * 3.6 + fx * 0.9 };
    return { x: P.x - fx * 1.7 + fz * 0.65, z: P.z - fz * 1.7 - fx * 0.65 };
  },
  // in your house: that's yours; they wait outside the front door
  homePost() {
    if (typeof EST === 'undefined') return null;
    const P = Player, H = EST.house;
    if (!(P.x > H.x0 && P.x < H.x1 && P.z > H.z0 && P.z < H.z1)) return null;
    return { x: EST.front.x + 1.7, z: EST.front.z + 1.3, h: EST.front.h };
  },
  gMove(g, tx, tz, dt, face, hurry) {
    // (round you, not through you: if you're in the way, by your shoulder first)
    const P = Player, D = Math.hypot(tx - g.x, tz - g.z);
    if (!P.vehicle && P.state === 'foot') {
      const sx = tx - g.x, sz = tz - g.z, L2 = sx * sx + sz * sz;
      if (L2 > 0.25) {
        const u = ((P.x - g.x) * sx + (P.z - g.z) * sz) / L2;
        if (u > 0 && u < 1) {
          const cx = g.x + sx * u - P.x, cz = g.z + sz * u - P.z;
          if (cx * cx + cz * cz < 0.95 * 0.95) {
            const L = Math.sqrt(L2), nx = -sz / L, nz = sx / L, c = cx * nx + cz * nz, s = c > 0.03 ? 1 : c < -0.03 ? -1 : (g.id % 2 ? 1 : -1);
            tx = P.x + nx * s * 1.15; tz = P.z + nz * s * 1.15;
          }
        }
      }
    }
    const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
    if (d > 0.18) {
      // (the pace from how far they've really got to go, round you or not; and more than a step off while you're on the
      // move, a little quicker than you are: a jog would leave them five metres back once you run, V63's 5.4 m/s)
      // (hurry: stepping in front of someone in your face, briskly, not at a stroll round you)
      const fast = Math.max(!P.vehicle && P.state === 'foot' && D > 1.2 ? P.speed * 1.12 : 0, hurry ? 3.4 : 0);
      const stp = Math.min(Math.max(d, D) * 2.4, Math.max(D > 9 ? 9.3 : D > 5 ? 6.2 : D > 2 ? 3.8 : 1.6, fast)) * dt;
      let mx = dx / d, mz = dz / d;
      const st = Vehicles._st; st.x = g.x + mx * stp; st.z = g.z + mz * stp;
      // (a wall in the way: along it at the same pace, the way that's nearer where they're going: to the door)
      if (resolveCircle(st, 0.32, g.y, null) && (st.px || st.pz)) {
        const pl = Math.hypot(st.px, st.pz), nx = st.px / pl, nz = st.pz / pl;
        let ax = -nz, az = nx;
        const k = ax * mx + az * mz;
        if (Math.abs(k) < 0.12) { const sd = g.id % 2 ? 1 : -1; ax *= sd; az *= sd; } else if (k < 0) { ax = -ax; az = -az; }
        st.x = g.x + ax * stp; st.z = g.z + az * stp;
        resolveCircle(st, 0.32, g.y, null);
        mx = ax; mz = az;
      }
      g.x = st.x; g.z = st.z;
      // (V64: the stride is timed from how far someone moves inside Ped.update, and they're moved here: give it the
      // pace, ahead of its damping, or they glide)
      g.gs = Math.min(stp / Math.max(dt, 1e-4), 9) * Math.exp(12 * dt);
      g.wantH = d > 0.5 ? Math.atan2(mx, mz) : (face !== undefined ? face : g.wantH);
    } else if (face !== undefined) g.wantH = face;
    return d;
  },
  // water there (not a deck or a pier over it)?
  wet(x, z, y = Player.y) { return Math.max(groundHeight(x, z), floorAt(x, z, y + 0.3)) < WATER_Y + 0.15; },
  // a clear spot by you (behind you if there's room, else to the side), out of any wall, in sight of you
  nearSpot() {
    const P = Player, st = Vehicles._st;
    for (const [a, r] of [[Math.PI, 1.9], [Math.PI * 0.75, 1.9], [-Math.PI * 0.75, 1.9], [Math.PI / 2, 1.5], [-Math.PI / 2, 1.5], [Math.PI, 3], [0.6, 1.6], [-0.6, 1.6]]) {
      const x = P.x + Math.sin(P.h + a) * r, z = P.z + Math.cos(P.h + a) * r;
      st.x = x; st.z = z;
      if (resolveCircle(st, 0.34, P.y, null) && Math.hypot(st.px, st.pz) > 0.05) continue;
      if (this.wet(x, z)) continue;
      if (!Shots.clear(P.x, P.y + 1, P.z, x, P.y + 1, z)) continue;
      return { x, z };
    }
    // (you in the water, or boxed in: the nearest dry, open ground)
    for (let r = 4; r <= 40; r += 3) for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
      if (this.wet(x, z)) continue;
      st.x = x; st.z = z;
      if (resolveCircle(st, 0.34, Math.max(groundHeight(x, z), P.y), null) && Math.hypot(st.px, st.pz) > 0.05) continue;
      return { x, z };
    }
    return { x: P.x - Math.sin(P.h) * 1.2, z: P.z - Math.cos(P.h) * 1.2 };
  },
  // who's coming at you: a mugger with his gun on you, anyone shooting at you, anyone squaring up to you; not the police
  threat() {
    const P = Player, M = Money.mug;
    if (M && M.p && !M.p.removed && !M.p.dead && !M.p.rag && (M.ph === 'demand' || M.ph === 'shoot')) return M.p;
    let best = null, bd = 32 * 32;
    for (const p of Peds.list) {
      if (p === this.g || p.dead || p.removed || p.rag || p.cop || p.myGuard || p.ko) continue;
      const gun = p.gunType && (p.hostile || p.state === 'gunfight'), fist = p.state === 'fight' && (p.aggro || 0) > 0;
      if (!gun && !fist) continue;
      const dd = d2(p.x, p.z, P.x, P.z);
      if (!gun && dd > 12 * 12) continue;
      if (dd < bd) { bd = dd; best = p; }
    }
    return best;
  },
  guardTick(dt) {
    const S = this.S(), R = S.guard, P = Player;
    if (!R) return;
    // the day's up
    if (this.now() >= R.until) { const g = this.g; if (g && !g.removed && !g.dead) Brain.bark(g, 'That\'s my day, boss. Call Sterling when you need me.', 3, 'calm'); this.dismiss('guard', true); HUD.toast(`${R.name}'s day is up.`); return; }
    let g = this.g;
    // down for good: Sterling calls it off
    if (g && g.dead) { this.g = null; S.guard = null; HUD.toast(`Sterling: "We lost ${R.name}. The contract's off."`); Save.write(); return; }
    // in a car with you, or following in their own
    const v = P.vehicle;
    if (v && P.state === 'car') {
      if (g && !g.removed && this.gMode !== 'wait' && d2(g.x, g.z, P.x, P.z) < 30 * 30) {
        const seat = !Dating.date && !v.paxLook && !v.t.moto && !v.t.air && !v.t.boat && !v.t.tracked && !v.turret && !v.towJob && v.t.L < 6.4;
        if (seat) { v.setPassenger(this.gLook); this.gCar = v; }
        else this.gCar = 'own';
        g.remove(); this.g = null;
      }
      // (a date's coming along: out of the seat, and on in their own car)
      if (this.gCar === v && Dating.date && v.paxLook === this.gLook) { v.clearPassenger(); this.gCar = 'own'; }
      return;
    }
    // riding with your driver: in the back
    if (this.ride) { if (g && !g.removed) { g.remove(); this.g = null; this.gCar = 'own'; } return; }
    if (Acts.cur && !g) return;
    // out of the car: out with you (or pulling up behind)
    if (!g && this.gCar) {
      const c = this.gCar;
      if (c !== 'own' && !c.removed && c.paxLook === this.gLook && d2(c.cx, c.cz, P.x, P.z) < 20 * 20) {
        g = this.g = Peds.fromCar(c, -1, this.gLook, 'guard', { tag: 'myguard', noMind: true });
        g.maxHp = g.hp = 170; g.tough = true; g.myGuard = true; g.guardName = R.name; g.onSlabs = true;
      } else { if (c !== 'own' && !c.removed && c.paxLook === this.gLook) c.clearPassenger(); this.spawnGuard(false); g = this.g; if (g && c === 'own') Brain.bark(g, pick(['Right behind you, boss.', 'Parked up. I\'m here.']), 2.2, 'calm'); }
      this.gCar = null;
    }
    if (!g || g.removed) { if (this.gMode !== 'wait' || !this.gWait) this.spawnGuard(false); g = this.g; if (!g) return; }
    if (g.state === 'leavecar') return;
    // (talking to them: hold still)
    if (Dating.talk && Dating.talk.p === g) return;
    if (g.state !== 'guard' && g.state !== 'leavecar') { if (g.state === 'fly' || g.state === 'down' || g.state === 'getup' || g.rag) return; g.state = 'guard'; }
    const d = Math.hypot(g.x - P.x, g.z - P.z);
    // far off (a teleport, a ride, the metro): at your side again
    if (d > 60 && this.gMode !== 'wait' && !(P.state === 'swim')) { g.remove(); this.g = null; this.spawnGuard(false); return; }
    // (a floor apart: the lift, a fall; on your floor again)
    if (Math.abs(g.y - P.y) > 2.6 && this.gMode !== 'wait' && P.state === 'foot' && !(P.state === 'swim')) { if ((this.gVert += dt) > 1.5) { g.remove(); this.g = null; this.spawnGuard(false); return; } } else this.gVert = 0;
    if (this.helloT && Game.time - this.helloT > 1 && d < 4) { this.helloT = 0; Brain.bark(g, pick(STAFF.say.hello), 2.6, 'calm'); g.waveT = 1; }
    // something to deal with
    this.gT -= dt;
    if (this.gT <= 0) { this.gT = 0.2; this.gTarget = this.threat(); if (Police.heatLevel > 0 && !this.copSaid && Peds.list.some(q => q.cop && !q.dead && d2(q.x, q.z, P.x, P.z) < 30 * 30)) { this.copSaid = true; Brain.bark(g, pick(STAFF.say.cops), 2.8, 'calm'); } }
    if (Police.heatLevel === 0) this.copSaid = false;
    const t = this.gTarget;
    if (t && (t.dead || t.removed || t.rag || t.ko)) { this.gTarget = null; if (g.gunType) g.disarm(); g.aimW = 0; if (Game.time - this.gSaid > 4) { this.gSaid = Game.time; Brain.bark(g, pick(STAFF.say.clear), 2, 'calm'); } return; }
    if (t) { this.engage(g, t, dt); return; }
    if (g.gunType) { g.disarm(); g.aimW = 0; }
    // waiting where you left them
    if (this.gMode === 'wait' && this.gWait) { this.gMove(g, this.gWait.x, this.gWait.z, dt, Math.atan2(P.x - g.x, P.z - g.z)); return; }
    // home: out front till you come out
    const post = this.homePost();
    if (post) {
      const H = EST.house, inside = g.x > H.x0 && g.x < H.x1 && g.z > H.z0 && g.z < H.z1;
      if (d2(g.x, g.z, post.x, post.z) > 4 * 4 && (inside || d2(g.x, g.z, post.x, post.z) > 30 * 30)) { g.x = post.x; g.z = post.z; g.h = g.wantH = post.h; }
      this.gMove(g, post.x, post.z, dt, post.h);
      if (!this.homeSaid) { this.homeSaid = true; Brain.bark(g, 'I\'ll be out front, boss.', 2.4, 'calm'); }
      this.gProg = null;
      return;
    }
    this.homeSaid = false;
    // someone right up in your face (not one of yours): step in between, and stay there till they've backed off
    let crowd = this.crowd;
    if (crowd && (crowd.removed || crowd.dead || crowd.rag || crowd.state === 'sit' || P.state !== 'foot' || Dating.talk || d2(crowd.x, crowd.z, P.x, P.z) > 2.3 * 2.3)) crowd = this.crowd = null;
    // (the nearest of them, not whoever comes first in the list, and someone nearer than the one they're on takes over:
    // on a busy sidewalk someone just passing close behind you can be in the list before the one in your face)
    if (P.state === 'foot' && !Dating.talk) { let bd = crowd ? Math.min(d2(crowd.x, crowd.z, P.x, P.z), 1.6 * 1.6) : 1.6 * 1.6; for (const p of Peds.list) { if (p === g || p === crowd || p.dead || p.rag || p.removed || p.cop || p.tag === 'date' || p.myGuard || p.staff) continue; const dq = d2(p.x, p.z, P.x, P.z); if (dq < bd && p.state !== 'sit' && p.state !== 'flee') { bd = dq; crowd = this.crowd = p; } } }
    if (crowd) {
      const ux = crowd.x - P.x, uz = crowd.z - P.z, ul = Math.hypot(ux, uz) || 1, side = ((g.x - P.x) * uz - (g.z - P.z) * ux) >= 0 ? 1 : -1;
      this.gMove(g, P.x + ux / ul * 0.82 + uz / ul * side * 0.3, P.z + uz / ul * 0.82 - ux / ul * side * 0.3, dt, Math.atan2(ux, uz), true);
      if (Game.time - this.gSaid > 10) { this.gSaid = Game.time; Brain.bark(g, pick(STAFF.say.crowd), 2.2, 'angry'); }
      return;
    }
    // (you in the water: they wait at the edge)
    const s = this.gSpot();
    if ((P.state === 'swim') || this.wet(s.x, s.z)) { g.wantH = Math.atan2(P.x - g.x, P.z - g.z); this.gProg = null; return; }
    // (held up behind something on the way to you: round the corner, and at your side again)
    if (d > 4) {
      if (!this.gProg || d < this.gProg.d - 0.6) this.gProg = { d, t: Game.time };
      else if (Game.time - this.gProg.t > 2.5) { this.gProg = null; g.remove(); this.g = null; this.spawnGuard(false); return; }
    } else this.gProg = null;
    this.gMove(g, s.x, s.z, dt, d < 3.5 ? P.h : undefined);
  },
  // dealing with it: a gun gets a gun, a fist fight gets their fists
  engage(g, t, dt) {
    const P = Player, dx = t.x - g.x, dz = t.z - g.z, d = Math.hypot(dx, dz) || 1, armed = !!t.gunType || (Money.mug && Money.mug.p === t);
    if (Game.time - this.gSaid > 6) { this.gSaid = Game.time; Brain.bark(g, pick(armed ? STAFF.say.threat : STAFF.say.fist), 2, 'alarm'); }
    if (armed) {
      if (!g.gunType) g.arm('pistol', { acc: 1.1, dmg: 0.6 });
      // between you and them, a little to the side
      const ux = (t.x - P.x), uz = (t.z - P.z), ul = Math.hypot(ux, uz) || 1;
      this.gMove(g, P.x + ux / ul * 1.6 + uz / ul * 0.7, P.z + uz / ul * 1.6 - ux / ul * 0.7, dt, Math.atan2(dx, dz));
      g.wantH = Math.atan2(dx, dz);
      g.aimW = 1; g.aimX = t.x; g.aimY = t.y + 1.25; g.aimZ = t.z;
      this.gFire -= dt;
      if (this.gFire <= 0 && d < 30) {
        const my = g.y + 1.45, mx = g.x + Math.sin(g.h) * 0.4, mz = g.z + Math.cos(g.h) * 0.4;
        // (never through you: he holds it till you're out of the line)
        const sx = t.x - mx, sz = t.z - mz, L2 = sx * sx + sz * sz || 1, u = ((P.x - mx) * sx + (P.z - mz) * sz) / L2;
        const inLine = !P.vehicle && u > -0.05 && u < 1 && d2(mx + sx * u, mz + sz * u, P.x, P.z) < 0.8 * 0.8;
        if (!inLine && Shots.clear(g.x, my, g.z, t.x, t.y + 1.2, t.z)) { this.gFire = rand(0.45, 0.75); Shots.fire(g, WEAPONS.pistol, mx, my, mz, t.x, t.y + 1.15, t.z, 0.03, { dmgScale: 0.7 }); }
        else this.gFire = 0.1;
      }
      return;
    }
    // hands on: up close, and a heavy hand every so often
    if (g.gunType) { g.disarm(); g.aimW = 0; }
    if (d > 1.25) { this.gMove(g, t.x - dx / d * 0.9, t.z - dz / d * 0.9, dt, Math.atan2(dx, dz)); return; }
    g.wantH = Math.atan2(dx, dz);
    this.gHit -= dt;
    if (this.gHit <= 0) {
      this.gHit = rand(0.65, 0.95);
      const name = pick(['cross', 'hook', 'jab']), A = ATTACKS[name], fx = Math.sin(g.wantH), fz = Math.cos(g.wantH);
      g.anim.attack(name); g.atkHit = true;
      // (a professional: their hands land heavier than a man on the street's)
      const AH = Object.assign({}, A, { dmg: A.dmg * 1.8 });
      Game.later(A.hit, () => { if (!t.removed && !t.dead && !t.rag && this.g === g && d2(t.x, t.z, g.x, g.z) < 1.9 * 1.9) Fight.land(g, t, AH, fx, fz); });
    }
  },
  // at your side right now (a mugger thinks twice)
  withYou() { const g = this.g, P = Player; return !!(g && !g.removed && !g.dead && this.gMode !== 'wait' && d2(g.x, g.z, P.x, P.z) < 12 * 12); },
  // ---------- talking to your bodyguard (Y) ----------
  gNear() {
    const g = this.g, P = Player;
    if (!g || g.removed || g.dead || g.rag || g.state === 'leavecar' || Dating.talk || P.vehicle || P.state !== 'foot' || Acts.cur || P.raised) return null;
    return d2(g.x, g.z, P.x, P.z) < 2.8 * 2.8 ? g : null;
  },
  prompt(key) { const g = this.gNear(); if (!g) return null; return IS_TOUCH ? `Tap here: talk to ${g.guardName}` : `${key('Y')} Talk to ${g.guardName}`; },
  talk(g) {
    const R = this.S().guard; if (!R) return false;
    if (!Dating.startTalk(g, { mode: 'meet', enc: { kind: 'staff' }, opener: pick(['Boss.', 'All quiet.', 'What do you need?']), named: true })) return false;
    const T = Dating.talk;
    T.W = Object.assign({}, T.W, { name: R.name, fem: !!R.fem, years: 30 + (R.seed % 15), job: { job: `your bodyguard, till ${this.until(R.until)}` }, workLine: null, funLine: null });
    T.knowName = true;
    Dating.renderTalk();
    return true;
  },
  talkOptions(T) {
    const o = [], line = (you, them, fn) => () => Dating.you(you, () => { if (them) Dating.say(them); if (fn) fn(); Dating.renderTalk(); });
    if (this.gMode === 'wait') o.push({ text: 'Come with me', fn: line('Come on, with me.', pick(STAFF.say.come), () => { this.gMode = 'follow'; this.gWait = null; }) });
    else o.push({ text: 'Wait here', fn: line('Wait here for me.', pick(STAFF.say.wait), () => { const g = this.g; this.gMode = 'wait'; this.gWait = g ? { x: g.x, z: g.z } : null; }) });
    o.push({ text: 'How\'s it looking?', fn: line('How\'s it looking?', pick(STAFF.say.look)) });
    o.push({ text: 'That\'s all for today', fn: line('That\'s all for today. Thanks.', pick(STAFF.say.bye), () => { T.done = 1.6; T.after = () => this.dismiss('guard', true); }) });
    o.push({ text: 'Bye', fn: () => Dating.endTalk() });
    return o;
  },
  // ---------- the driver ----------
  dLook(R) { return fillLook({ fem: !!R.fem, age: 0.35 + (R.seed % 100) / 400, jacket: true, jacketCol: '#1c1d22', shirt: '#f2f2ee', pants: '#1c1d22', skirt: null, shorts: false, hat: R.fem ? false : 'cap', hatCol: '#141518', glasses: false, carry: null, phone: false, backpack: false, shoe: 'dress', seed: R.seed || 2 }); },
  // round to you: a curb spot a little way off (out of sight if there is one), or right by you
  callDriver(fresh) {
    const R = this.S().driver; if (!R) return;
    if (this.ride) return;
    const P = Player;
    let best = null, bs = Infinity;
    // (the spaces up to 71 m off, in the list's order: the same ones, and the same pick, as going through them all)
    for (const s of Parking.near(P.x, P.z, 71)) {
      if (s.kind !== 'curb' || s.car) continue;
      const d = Math.hypot(s.x - P.x, s.z - P.z);
      if (d < 14 || d > 70) continue;
      const sc = Math.abs(d - 30) + (Traffic.visible(s.x, s.z, 0.3) ? 0 : -8) + Math.random() * 6;
      if (sc < bs) { bs = sc; best = s; }
    }
    const old = this.car;
    if (old && !old.removed && !old.isPlayer) old.remove();
    let x, z, h;
    if (best) { const T = VTYPES[STAFF.car]; h = best.h; x = best.x - Math.sin(h) * T.mo; z = best.z - Math.cos(h) * T.mo; }
    else { const n = nearestNode(P.x, P.z); x = n[0] * P + LANE + 6; z = n[1] * P + 6; h = 0; }
    for (const o of [...Vehicles.list]) if (!o.isPlayer && !o.staffCar && d2(o.x, o.z, x, z) < 6 * 6) o.remove();
    const v = Vehicles.spawn(STAFF.car, x, z, h, { parked: true, color: STAFF.carCol });
    this.dress(v, R);
    this.car = v;
    R.at = { x: v.x, z: v.z, h: v.h };
    if (!fresh) HUD.toast(`${R.name}: "Round the corner, boss. I'll wait."`);
    else HUD.toast(`Sterling: "${R.name} is waiting for you at the curb, in the black Falke." It's on the map.`);
    Save.write();
  },
  dress(v, R) {
    v.staffCar = true; v.driver = 'npc'; v.drvLook = this.dLook(R); v.hideDriver = false; v.alarm = false; v.parked = true; v.traffic = false; v.ai = null;
  },
  // (after a reload: back where you left them)
  driverTick(dt) {
    const S = this.S(), R = S.driver, P = Player;
    if (!R) return;
    if (this.now() >= R.until && !this.ride) { HUD.toast(`${R.name}'s day is up: "Call Sterling when you need a driver."`); this.dismiss('driver', true); return; }
    let v = this.car;
    // (taken from them: your car now; they get a cab back)
    if (v && (v.isPlayer || v.driver === 'player')) { v.staffCar = false; this.car = null; HUD.toast(`${R.name}: "Hey! ...Fine. I'll get a cab. Call me when you want the car back."`); return; }
    if (v && (v.removed || v.dead)) { this.car = null; v = null; if (!this.ride && R.at) { R.at = null; } }
    if (!v && R.at && !this.ride && d2(R.at.x, R.at.z, P.x, P.z) < 200 * 200) {
      const nv = Vehicles.spawn(STAFF.car, R.at.x, R.at.z, R.at.h, { parked: true, color: STAFF.carCol });
      this.dress(nv, R); this.car = v = nv;
    }
    if (this.ride) this.rideTick(dt);
  },
  // at the passenger door
  atCar() {
    const v = this.car, P = Player;
    if (!v || v.removed || v.dead || this.ride || P.vehicle || P.state !== 'foot' || Acts.cur) return false;
    const [x, z] = v.local(-(v.t.Wd / 2 + 0.7), 0.2);
    return d2(x, z, P.x, P.z) < 2.6 * 2.6 || d2(v.cx, v.cz, P.x, P.z) < 2.4 * 2.4;
  },
  promptE(key) { if (!this.atCar()) return null; const R = this.S().driver; return `${key('E')} Get in: ${R.name} drives`; },
  interact() {
    if (!this.atCar()) return false;
    if (Police.heatLevel > 0) { HUD.toast(`${this.S().driver.name}: "Not with the police after you. Lose them first."`); Audio.dry(); return true; }
    this.pickDest();
    return true;
  },
  dests() {
    const out = [], P = Player, W = Game.waypoint;
    if (W && Math.hypot(W.x - P.x, W.z - P.z) > 60) out.push({ name: W.name ? `The waypoint: ${W.name}` : 'The waypoint on your map', to: W.name ? `to ${W.name}` : 'to your waypoint', x: W.x, z: W.z });
    if (typeof EST !== 'undefined') out.push({ name: 'Home', to: 'home', x: (EST.dx0 + EST.dx1) / 2, z: EST.dzFlat + 6 });
    const C = City.places;
    const add = (name, p) => { if (p && Math.hypot(p.x - P.x, p.z - P.z) > 80) out.push({ name, to: `to ${name.replace(/^The /, 'the ')}`, x: p.x, z: p.z }); };
    add('Downtown', C.tower);
    add('Lighthouse Marina', C.marina);
    add('The hotel', C.hotel);
    add(DEALER.name, DEALER.handover);
    add('Marlow Motors', C.garage);
    if (typeof CHOP !== 'undefined') add('Bayside Auto Salvage', CHOP.yard);
    add('The hospital', C.hospital);
    return out.slice(0, 9);
  },
  pickDest() {
    const R = this.S().driver;
    HUD.openShop('custom', { title: `${R.name}: where to?`, sub: pick(STAFF.say.drvHello), items: () => this.dests().map(d => ({ id: 'dest', name: d.name, desc: `${Units.dist(Math.hypot(d.x - Player.x, d.z - Player.z) * 1.25)} by road`, price: 0, btnText: 'Go', custom: () => this.startRide(d) })) });
  },
  startRide(dest) {
    const v = this.car, P = Player, R = this.S().driver;
    if (!v || v.removed || this.ride) return;
    // which way along the street it's parked on: toward whichever end is the shorter way there (a U-turn if need be)
    const dn = nearestNode(dest.x, dest.z), st = Emergency.stopPoint(v.cx, v.cz);
    let route = null;
    if (st && dn) {
      const rA = gridRoute(st.A, dn), rB = gridRoute(st.B, dn);
      const goB = (rB ? rB.length : 1e9) <= (rA ? rA.length : 1e9), rest = goB ? rB : rA;
      if (rest) route = [goB ? st.A : st.B].concat(rest);
    }
    if (!route) { const fx = Math.sin(v.h), fz = Math.cos(v.h), a = nearestNode(v.cx + fx * 14, v.cz + fz * 14); route = gridRoute(a, dn); }
    if (!route || route.length < 2 || Math.hypot(dest.x - Player.x, dest.z - Player.z) < 40) { HUD.toast(`${R.name}: "We're here already, boss."`); return; }
    if (!Acts.start({ name: 'Riding', smooth: true, cutIn: true, steps: [{
      label: `${R.name} drives`, dur: 1e6, x: v.cx, z: v.cz, h: v.h, cam: v.h + Math.PI, pitch: 0.2, view: { dist: 9.5, ty: 1.9, side: 0 },
      enter: () => { if (P.slot >= 0) { Humans.release(P.slot); P.slot = -1; } },
      drive: (an, dt) => { an.seat = 1; return 0; },
      prompt: (key) => `${R.name} is driving you ${dest.to || 'there'} &nbsp; ${key('E')} Skip ahead &nbsp; ${key('Y')} Let me out here`,
      done: (A, skipped) => { if (skipped) this.skipTo(); },
    }], done: () => this.endRide(false), cancel: () => this.endRide(true) })) return;
    Traffic.makeRouteAI(v, route, STAFF.cruise, v.drvLook);
    v.driver = 'npc'; v.parked = false; v.asleep = false; v.staffCar = true; v.handbrake = false;
    // (while the screen's dark as you get in: out of the parking space and into the lane, facing the way it's going)
    const path = v.ai.path;
    let bi = 0, bd = Infinity;
    for (let i = 0; i < Math.min(path.length - 1, 40); i++) { const dd = d2(path[i].x, path[i].z, v.cx, v.cz); if (dd < bd) { bd = dd; bi = i; } }
    if (bd < 14 * 14) {
      const pa = path[bi], pb = path[bi + 1], hh = Math.atan2(pb.x - pa.x, pb.z - pa.z);
      for (const o of [...Vehicles.list]) if (o !== v && !o.isPlayer && !o.staffCar && d2(o.x, o.z, pa.x, pa.z) < 5 * 5 && !o.policeUnit) o.remove();
      v.x = pa.x - Math.sin(hh) * v.t.mo; v.z = pa.z - Math.cos(hh) * v.t.mo; v.h = hh; v.vx = v.vz = 0;
    }
    v.setPassenger(P.look);
    this.ride = { v, dest, route, t: 0, stuck: 0, last: { x: v.cx, z: v.cz } };
    Player.riding = v;
    Save.d.stats.rides = (Save.d.stats.rides || 0) + 1;
  },
  rideTick(dt) {
    const Rd = this.ride, v = Rd && Rd.v, P = Player;
    if (!Rd) return;
    if (!v || v.removed || v.dead) { if (Acts.cur) Acts.finish(true); else this.endRide(true); return; }
    Rd.t += dt;
    // you, with the car: the camera comes round behind it
    P.x = v.cx; P.z = v.cz; P.y = v.y; P.h = v.h;
    CameraRig.yaw = dampAngle(CameraRig.yaw, v.h + Math.PI, 1.6, dt);
    // there: a stop at the end of the route (or it's been sat there: on foot from here)
    const end = Rd.route[Rd.route.length - 1], ex = end[0] * 80, ez = end[1] * 80;
    const moved = Math.hypot(v.cx - Rd.last.x, v.cz - Rd.last.z);
    if (Rd.t > 1 && moved < 0.05 * dt * 60) Rd.stuck += dt; else Rd.stuck = 0;
    Rd.last.x = v.cx; Rd.last.z = v.cz;
    if ((v.ai && v.ai.arrived) || (Math.hypot(v.cx - ex, v.cz - ez) < 16 && Math.abs(v.speed) < 1) || Rd.stuck > 25) { if (Acts.cur) Acts.finish(false); else this.endRide(false); }
  },
  // E: skip ahead: the car at the end of its route, pulled in, you getting out
  skipTo() {
    const Rd = this.ride; if (!Rd) return;
    const v = Rd.v, n = Rd.route.length, end = Rd.route[n - 1], prev = Rd.route[n - 2] || end;
    const h = Math.atan2((end[0] - prev[0]) * 80, (end[1] - prev[1]) * 80) || 0, fx = Math.sin(h), fz = Math.cos(h);
    // (in the lane, short of the junction)
    const x = end[0] * 80 - fx * 14 + fz * LANE, z = end[1] * 80 - fz * 14 - fx * LANE;
    for (const o of [...Vehicles.list]) if (o !== v && !o.isPlayer && d2(o.x, o.z, x, z) < 7 * 7) o.remove();
    // (the time the rest of the drive takes: city streets, the lights, ~9 m/s door to door)
    const secs = Math.hypot(x - v.cx, z - v.cz) * 1.25 / 9;
    v.x = x; v.z = z; v.h = h; v.vx = v.vz = 0;
    Time.addHours(Math.min(1.5, secs * Time.speed));
  },
  // Y: let me out here
  letOut() { if (!this.ride) return false; const v = this.ride.v; if (v.ai) { v.ai = null; v.throttle = 0; v.handbrake = true; } if (Acts.cur) Acts.finish(false); else this.endRide(false); return true; },
  endRide(abort) {
    const Rd = this.ride, P = Player, R = this.S().driver;
    if (!Rd) return;
    this.ride = null; Player.riding = null;
    const v = Rd.v;
    if (P.slot < 0) P.slot = Humans.alloc(P.look);
    if (v && !v.removed) {
      if (v.paxLook === P.look) v.clearPassenger();
      v.ai = null; v.throttle = 0; v.handbrake = true; v.vx = v.vz = 0;
      this.dress(v, R || { seed: 2 });
      // out on the passenger side, onto the sidewalk
      const [x, z] = v.local(-(v.t.Wd / 2 + 0.75), 0.3);
      P.place(x, z, v.h + Math.PI / 2);
      CameraRig.yaw = v.h + Math.PI / 2 + Math.PI; CameraRig.pitch = 0.18;
      if (R) R.at = { x: v.x, z: v.z, h: v.h };
      if (!abort && R) HUD.toast(`${R.name}: "${pick(STAFF.say.drvArrive)} ${pick(STAFF.say.drvWait)}"`);
    } else P.state = 'foot';
    Save.write();
  },
  // ---------- the phone: Sterling Protective ----------
  phoneRow(D, P, opt) { opt({ text: 'Sterling Protective', fn: () => { P.view = 'staff'; D.renderPhone(); } }, 'Bodyguards and drivers, by the day'); },
  phoneView(D, P, add, opt) {
    const S = this.S();
    add('phH', 'Sterling Protective');
    add('phDs', 'Discreet, armed, on time. By the day.');
    if (S.guard) {
      opt({ text: `${S.guard.name}: another day (${fmtMoney(STAFF.guardDay)})`, fn: () => { this.extend('guard'); D.renderPhone(); } }, `Your bodyguard till ${this.until(S.guard.until)}`);
      opt({ text: `Let ${S.guard.name} go`, fn: () => { this.dismiss('guard'); D.renderPhone(); } }, 'No refunds');
    } else opt({ text: `Hire a bodyguard (${fmtMoney(STAFF.guardDay)} a day)`, fn: () => { if (this.hireGuard()) D.closePhone(); }, dis: !Money.can(STAFF.guardDay) }, 'With you in a minute. Follows you, rides with you, deals with trouble');
    if (S.driver) {
      opt({ text: `Call ${S.driver.name} round`, fn: () => { this.callDriver(); D.closePhone(); }, dis: !!this.ride }, 'The car, at a curb near you');
      opt({ text: `${S.driver.name}: another day (${fmtMoney(STAFF.driverDay)})`, fn: () => { this.extend('driver'); D.renderPhone(); } }, `Your driver till ${this.until(S.driver.until)}`);
      opt({ text: `Let ${S.driver.name} go`, fn: () => { this.dismiss('driver'); D.renderPhone(); } }, 'No refunds');
    } else opt({ text: `Hire a driver (${fmtMoney(STAFF.driverDay)} a day)`, fn: () => { if (this.hireDriver()) D.closePhone(); }, dis: !Money.can(STAFF.driverDay) }, 'With their own car: they drive you where you want to go');
    opt({ text: 'Back', fn: () => D.phBack() });
  },
  // ---------- on the map ----------
  blips() {
    const out = [], v = this.car, R = this.S().driver;
    if (R && v && !v.removed && !this.ride) out.push({ x: v.cx, z: v.cz, car: true, color: '#9ab8d8', small: true, name: `${R.name}, your driver`, desc: 'Waiting at the curb: walk up and press E' });
    return out;
  },
  // ---------- each frame ----------
  update(dt) {
    if (Game.state !== 'play' || !Game.started) return;
    this.guardTick(dt);
    this.driverTick(dt);
  },
};
