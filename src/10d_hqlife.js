// ============================================================
// Life at Police HQ: the fleet parked out back (and the two units up on the lifts), the people at work
// (the desk sergeant, detectives at their screens, the watch commander, someone in a cell, officers in the
// locker room and the break room, the armorer, mechanics in the garage, roll call at each change of watch),
// patrol cars heading out through the gate, doors and gates that open for whoever is allowed through,
// and what happens when you're not: a warning, a last warning, then they deal with you.
// At the front desk you can sign on as a reserve officer: a uniform, the run of the building, the armory
// window and any car in the lot, and dispatch sends calls your way.
// ============================================================
const HQ_C = { x: 280, z: 441 };
const HQLife = {
  fleet: [], staff: [], pop: false, scanT: 0, tres: { t: 0, stage: 0 }, departT: 40, callT: 25,
  init() {
    Save.d.hq = Save.d.hq || { duty: false };
    for (const b of PHQ.bays) this.fleet.push({ bay: b, v: null, gone: 0 });
    for (const l of PHQ.liftCars) this.fleet.push({ bay: Object.assign({ lift: true }, l), v: null, gone: 0 });
    // the helicopter on its pad
    this.fleet.push({ bay: { x: PHQ.pad.cx, z: PHQ.pad.cz, h: -Math.PI / 2, type: 'pheli', row: 'pad' }, v: null, gone: 0 });
  },
  get duty() { return !!(Save.d.hq && Save.d.hq.duty); },
  // ---------- the fleet ----------
  spawnBay(r) {
    const b = r.bay, T = VTYPES[b.type];
    const x = b.x - Math.sin(b.h) * T.mo, z = b.z - Math.cos(b.h) * T.mo;
    const v = Vehicles.spawn(b.type, x, z, b.h, { parked: true });
    v.hqFleet = r; v.alarm = false; v.siren = false; v.policeUnit = true;
    if (b.lift) { v.lifted = true; v.y = CURB + 1.86; v.asleep = true; v.syncVisual(0); }
    r.v = v;
  },
  updateFleet(dt, d) {
    for (const r of this.fleet) {
      const v = r.v;
      if (v && (v.removed || v.dead)) { r.v = null; r.gone = 150; continue; }
      if (v && v.flight) { if (v.isPlayer) v.flight = false; else if (v.ai && v.ai.done) { v.ai = null; v.driver = null; v.flight = false; } continue; }
      if (v && !v.isPlayer && v.hqFleet === r && d2(v.cx, v.cz, r.bay.x, r.bay.z) > 6 * 6) { v.hqFleet = null; r.v = null; r.gone = 150; }
      if (v && v.isPlayer) continue;
      if (!v) r.gone = Math.max(0, r.gone - dt);
    }
    if (d > 290) {
      for (const r of this.fleet) if (r.v && !r.v.isPlayer && !r.v.driver && !r.v.flight && r.v.hqFleet === r) { r.v.remove(); r.v = null; }
      return;
    }
    if (d < 230) {
      // fill one empty bay a frame (never in plain sight of the player once they're close)
      for (const r of this.fleet) {
        if (r.v || r.gone > 0) continue;
        const b = r.bay, dd = d2(b.x, b.z, Player.x, Player.z);
        if (dd < 30 * 30 && !r.first) continue;
        let blocked = false;
        for (const o of Vehicles.list) if (!o.removed && d2(o.cx, o.cz, b.x, b.z) < 9) { blocked = true; break; }
        if (blocked) continue;
        r.first = true;
        this.spawnBay(r);
        break;
      }
    }
    // keep the lift cars up on their lifts
    for (const r of this.fleet) if (r.bay.lift && r.v && !r.v.removed) { r.v.y = CURB + 1.86; r.v.vx = r.v.vz = 0; r.v.asleep = true; }
  },
  onEnter(v) {
    if (this.duty) { HUD.toast(`Unit ${v.t.name} signed out to you`); return; }
    if (!v.hqStolen) { v.hqStolen = true; Police.crime('stealCop', v.x, v.z); HUD.toast('You stole a police vehicle'); }
  },
  // a patrol unit heads out: reverse out of the bay, through the east gate, into traffic
  depart() {
    const cands = this.fleet.filter(r => r.v && !r.v.removed && !r.v.isPlayer && r.bay.row === 'A' && ['police', 'psuv', 'interceptor', 'k9'].includes(r.bay.type) && !r.v.driver);
    if (!cands.length) return;
    const r = pick(cands), v = r.v;
    if (d2(v.x, v.z, Player.x, Player.z) < 8 * 8) return;
    v.asleep = false; v.parked = false; v.driver = 'npc'; v.hqFleet = null; r.v = null; r.gone = 200;
    v.ai = { mode: 'hqOut', phase: 0, t: 0, look: fillLook(Object.assign({}, LOOK_COP, { fem: Math.random() < 0.3, skin: undefined, hat: !v.t.moto })), path: null, seg: 0, rev: 0, stuck: 0, off: 0, tx: v.x, tz: v.z };
    v.hqOut = true;
  },
  driveOut(v, dt) {
    const ai = v.ai;
    ai.t += dt;
    const G = PHQ.gateE;
    if (ai.phase === 0) {
      // back straight out of the bay, then swing the tail west so the nose comes round to the east
      v.throttle = -0.4; v.steer = 0; v.handbrake = false;
      if (v.z > 447.4 || ai.t > 4) { ai.phase = 0.5; ai.t = 0; }
      return true;
    }
    if (ai.phase === 0.5) {
      v.throttle = -0.35; v.steer = -1; v.handbrake = false;
      if (Math.abs(wrapAngle(v.h - Math.PI / 2)) < 0.22 || v.z > 452.6 || ai.t > 6) { ai.phase = 1; ai.t = 0; ai.pts = [[Math.min(305, v.x + 9), 451.0], [G.x + 2.5, 451.0], [316.8, 451.0]]; }
      return true;
    }
    const pts = ai.pts, tgt = pts[Math.min(2, ai.phase - 1)];
    const st = steerToward(v, tgt[0], tgt[1], 2.5);
    v.steer = st.steer; v.handbrake = false;
    speedControl(v, ai.phase >= 2 ? 5 : 7);
    if (d2(v.x, v.z, tgt[0], tgt[1]) < (ai.phase === 1 ? 4 : 2.2) ** 2) {
      ai.phase++;
      if (ai.phase >= 4) {
        // out on the street: join traffic as a patrol car heading south down the avenue
        const n = nearestNode(320, 480), nb = [n[0], n[1] - 1], look = ai.look;
        Traffic.makeTrafficAI(v, [nb, n]);
        v.ai.mode = 'patrol'; v.ai.look = look; v.policeUnit = true; v.traffic = true; v.hqOut = false;
      }
    }
    if (ai.t > 40 && v.ai === ai) { const look = ai.look; v.hqOut = false; Traffic.makeTrafficAI(v, [[4, 5], [4, 6]]); v.ai.mode = 'patrol'; v.ai.look = look; v.traffic = true; }
    return true;
  },
  // ---------- the people ----------
  copLook(extra) { return fillLook(Object.assign({}, LOOK_COP, { fem: Math.random() < 0.28, skin: undefined }, extra || {})); },
  plainLook() { return fillLook({ jacket: Math.random() < 0.7, jacketCol: pick(['#2a2d33', '#3a3f47', '#4a4038', '#1d2433']), shirt: pick(['#e8eef4', '#d8e4f0', '#f2efe6', '#c8d4e0']), pants: pick(['#2a2d33', '#3a3f47', '#4a4a4a']), wealth: 1, backpack: false, carry: null, phone: false }); },
  spawn(x, z, h, look, state, extra = {}) {
    const p = Peds.spawnAt(x, z, { h, look, state: state || 'idle', tag: 'hq' });
    p.timer = 1e9; p.speed = rand(1.1, 1.4); p.anim.stance = null; p.curious = true; p.hq = true;
    if (extra.cop) { p.cop = true; p.maxHp = p.hp = 120; p.hqCop = true; }
    if (state === 'sit') { p.bench = { s: { alive: true, sitters: 1 }, x, z, h }; p.anim.benchW = 1; }
    if (extra.gest) p.anim.gest = extra.gest;
    p.post = { x, z, h, state: state || 'idle' };
    this.staff.push(p);
    return p;
  },
  populate() {
    this.pop = true;
    const hr = Time.hour, S = (x, z, h, look, st, ex) => this.spawn(x, z, h, look, st, ex);
    const cop = () => this.copLook(), plain = () => this.plainLook();
    // the front desk: the sergeant at the counter, a clerk at a screen; people waiting in the lobby
    S(280, 421.0, Math.PI, cop(), 'idle', { cop: true });
    S(276, 421.68, 0, cop(), 'sit', { cop: true, gest: 0.2 });
    if (Math.random() < 0.7) S(284, 421.68, 0, plain(), 'sit');
    const lobbySeats = PHQ.seats.filter(s => s.room === 'lobby').sort(() => Math.random() - 0.5);
    const nWait = randi(1, 3);
    for (let i = 0; i < nWait; i++) { const s = lobbySeats[i]; S(s.x, s.z, s.h, fillLook({ wealth: randi(0, 1) }), 'sit'); }
    if (Math.random() < 0.6) S(279.4, 418.6, 0, fillLook({ wealth: 1 }), 'idle', { gest: 0.5 });
    // detectives at their desks, one on the phone by the case board
    const day = hr > 7 && hr < 20;
    for (const [x, z] of [[256, 416.8], [256, 420.2], [261.5, 416.8], [261.5, 420.2], [267, 416.8], [267, 420.2]]) {
      if (Math.random() < (day ? 0.55 : 0.2)) S(x - 0.81, z - 0.62, 0, plain(), 'sit', { gest: 0.15 });
      if (Math.random() < (day ? 0.45 : 0.15)) S(x + 0.81, z + 0.62, Math.PI, plain(), 'sit', { gest: 0.15 });
    }
    if (day) S(262, 422.0, Math.PI, plain(), 'idle', { gest: 0.4 });
    // the watch commander, the captain (days)
    S(293, 417.32, Math.PI, cop(), 'sit', { cop: true });
    if (day) S(300.4, 417.72, Math.PI, plain(), 'sit');
    // booking: an officer at the counter, someone being booked; a detainee in two of the cells
    S(263.85, 431.2, -Math.PI / 2, cop(), 'idle', { cop: true, gest: 0.3 });
    if (Math.random() < 0.6) S(261.4, 431.4, Math.PI / 2, fillLook({ wealth: randi(0, 1) }), 'idle');
    const cellSeats = PHQ.seats.filter(s => s.room && s.room.startsWith('cell') && s.room !== 'cell3').sort(() => Math.random() - 0.5);
    for (let i = 0; i < randi(1, 3); i++) { const s = cellSeats[i]; S(s.x, s.z, s.h, fillLook({ wealth: randi(0, 1), hat: false }), 'sit'); }
    // an interview going on; a detective watching through the glass
    if (Math.random() < 0.6) { S(270, 435.75, Math.PI, fillLook({ wealth: randi(0, 1) }), 'sit'); S(270, 433.45, 0, plain(), 'sit', { gest: 0.5 }); S(270.4, 431.2, 0, plain(), 'idle'); }
    // roll call at the change of watch: the room fills up; otherwise a couple of officers on their reports
    const rc = PHQ.seats.filter(s => s.room === 'rollcall');
    const shift = [6, 14, 22].some(h => Math.abs(hr - h + 0.25) < 0.6);
    const nRc = shift ? Math.min(rc.length, 16) : randi(0, 2);
    rc.sort(() => Math.random() - 0.5);
    for (let i = 0; i < nRc; i++) S(rc[i].x, rc[i].z, rc[i].h, cop(), 'sit', { cop: true });
    if (shift) S(280.6, 438.2, Math.PI, cop(), 'idle', { cop: true, gest: 0.7 });
    // lockers, the armory, the break room, the gym
    if (Math.random() < 0.7) S(290.3, 429.6 + rand(0, 4), -Math.PI / 2, cop(), 'idle', { cop: true });
    if (Math.random() < 0.5) { const s = pick(PHQ.seats.filter(q => q.room === 'lockers')); S(s.x, s.z, s.h, cop(), 'sit', { cop: true }); }
    S(297.3, 430.3, Math.PI, cop(), 'idle', { cop: true });
    const br = PHQ.seats.filter(s => s.room === 'break').sort(() => Math.random() - 0.5);
    for (let i = 0; i < randi(1, 2); i++) S(br[i].x, br[i].z, br[i].h, cop(), 'sit', { cop: true, gest: 0.3 });
    if (Math.random() < 0.6) S(303.0, 427.1, Math.PI, cop(), 'idle', { cop: true });
    if (Math.random() < 0.5) S(305.2, 435.2, Math.PI / 2, cop(), 'idle', { cop: true });
    // mechanics under the cars on the lifts
    for (const l of PHQ.lifts) if (Math.random() < 0.8) S(l.x + rand(-0.6, 0.6), l.z + rand(-0.4, 0.8), rand(0, TAU), fillLook({ shirt: '#3a4a5a', pants: '#3a4a5a', jacket: false, hat: false, fem: Math.random() < 0.15 }), 'idle', { gest: 0.6 });
    // officers out in the lot, walking between the building and the cars
    for (let i = 0; i < randi(1, 2); i++) { const p = S(288, 443.2, 0, cop(), 'idle', { cop: true }); p.hqWalker = { i: randi(0, 3), t: rand(0, 6) }; }
  },
  depopulate() {
    for (const p of this.staff) if (!p.removed && !p.dead) p.remove();
    this.staff.length = 0; this.pop = false;
  },
  updateStaff(dt, d) {
    if (!this.pop && d < 80 && Police.heatLevel === 0) this.populate();
    else if (this.pop && (d > 110 || (this.alarm && Police.heatLevel === 0 && d > 55))) { this.depopulate(); this.alarm = false; }
    if (!this.pop) return;
    this.staff = this.staff.filter(p => !p.removed);
    const heat = Police.heatLevel;
    for (const p of this.staff) {
      if (p.dead || p.rag) continue;
      // trouble in the building: the officers go to work
      if (heat > 0 && p.hqCop && p.state !== 'cop' && d2(p.x, p.z, Player.x, Player.z) < 45 * 45) { p.offDuty = false; p.bench = null; p.state = 'cop'; p.aggro = 4; this.alarm = true; continue; }
      if (p.hqWalker && p.state !== 'cop') {
        // between the back door and the cars: walk to a car, stand there a moment, walk back
        const W = p.hqWalker, spots = [[288, 443.0], [276.5, 448.6], [296.0, 448.6], [266.0, 448.6]];
        W.t -= dt;
        if ((p.state === 'idle' || p.state === 'wait') && W.t <= 0) { W.i = (W.i + 1 + randi(0, 2)) % spots.length; const [tx, tz] = spots[W.i]; p.state = 'goto'; p.target = { x: tx, z: tz, then: 'done' }; W.t = rand(4, 12); }
      }
    }
  },
  // ---------- who may go where ----------
  authorized() { return this.duty && Police.heatLevel === 0; },
  updateTrespass(dt) {
    const P = Player, zone = phqZone(P.x, P.z), T = this.tres;
    const inSecure = zone === 'secure' && !this.authorized() && Police.heatLevel === 0;
    if (inSecure) {
      T.t += dt;
      if (T.stage === 0 && T.t > 0.6) { T.stage = 1; HUD.say('Officer', P.vehicle ? 'This lot is for department vehicles. Turn around.' : 'Sir, this area is staff only. Back out to the lobby, please.', 4); }
      else if (T.stage === 1 && T.t > 10) { T.stage = 2; HUD.say('Officer', 'Last warning. Out. Now.', 3); }
      else if (T.stage === 2 && T.t > 16) { T.stage = 3; Police.addHeat(1.1, 1); HUD.toast('Trespassing at Police HQ'); }
    } else { T.t = Math.max(0, T.t - dt * 2); if (T.t === 0) T.stage = 0; }
    // a drawn gun inside the station is answered at once
    if ((inPHQBuilding(P.x, P.z) || inPHQLot(P.x, P.z)) && P.raised && !P.vehicle && Arsenal.armed && !this.authorized()) {
      if (!this.gunT || Game.time - this.gunT > 6) { this.gunT = Game.time; Police.addHeat(2.2, 2); HUD.say('Officer', 'GUN! Drop it, drop it now!', 3); }
    }
  },
  // ---------- doors and gates ----------
  doorTargets() {
    const doors = new Map(), gates = new Map(), P = Player;
    // whoever is on the move nearby (people sitting or standing at their posts don't hold doors open)
    const moving = p => p.state === 'goto' || p.state === 'walk' || p.state === 'cop' || p.state === 'flee' || p.state === 'cross';
    const near = (x, z, r) => { if (d2(P.x, P.z, x, z) < r * r) return true; for (const p of this.staff) if (!p.removed && !p.dead && moving(p) && d2(p.x, p.z, x, z) < r * r) return true; for (const p of Peds.list) if (!p.hq && !p.dead && moving(p) && d2(p.x, p.z, x, z) < r * r) return true; return false; };
    const D = PHQ;
    doors.set(D.entrance, near(D.entrance.x, D.entrance.z, 3.2) ? 1 : 0);
    doors.set(D.backDoor, near(D.backDoor.x, D.backDoor.z, 2.0) ? 1 : 0);
    doors.set(D.sallyDoor, near(D.sallyDoor.x, D.sallyDoor.z, 2.0) ? 1 : 0);
    // the secure door: only for staff and signed-on officers (and anyone already inside going out)
    const sd = D.secureDoor, okP = d2(P.x, P.z, sd.x, sd.z) < 2.2 * 2.2 && (this.authorized() || P.z > sd.z);
    let staffNear = false;
    for (const p of this.staff) if (!p.removed && !p.dead && p.hqCop && moving(p) && d2(p.x, p.z, sd.x, sd.z) < 1.8 * 1.8) staffNear = true;
    const openS = okP || staffNear;
    doors.set(sd, openS ? 1 : 0); sd.box.dead = openS;
    const ag = D.armoryGate, okA = d2(P.x, P.z, ag.x, ag.z) < 2 * 2 && (this.authorized() || P.z > ag.z);
    doors.set(ag, okA ? 1 : 0); ag.box.dead = okA;
    // the gates: for department vehicles coming or going, and the signed-on player on foot
    for (const g of D.gates) {
      let open = false;
      for (const v of Vehicles.list) {
        if (v.removed || v.dead || !v.policeUnit) continue;
        if (d2(v.x, v.z, g.x, g.z) < 14 * 14 && (v.speed > 0.5 || v.isPlayer || v.hqOut)) { open = true; break; }
      }
      if (!open && this.authorized() && d2(P.x, P.z, g.x, g.z) < 5 * 5) open = true;
      gates.set(g, open ? 1 : 0);
    }
    return { doors, gates };
  },
  // ---------- things to do ----------
  spot() {
    if (Player.vehicle || Player.state !== 'foot') return null;
    for (const s of PHQ.spots) if (d2(s.x, s.z, Player.x, Player.z) < s.r * s.r) {
      if (s.id === 'desk') return { s, text: this.duty ? 'Sign off duty' : 'Sign on as a reserve officer' };
      if (s.id === 'lockers' && this.authorized()) return { s, text: 'Change at your locker' };
      if (s.id === 'armory' && this.authorized()) return { s, text: 'Draw gear from the armory' };
    }
    return null;
  },
  prompt(key) { const s = this.spot(); return s ? `${key('E')} ${s.text}` : null; },
  interact() {
    const sp = this.spot();
    if (!sp) return false;
    const id = sp.s.id, H = Save.d.hq;
    if (id === 'desk') {
      if (!this.duty) {
        if (Police.heatLevel > 0) { HUD.say('Desk sergeant', 'You want to sign on? With half the department out looking for you? Get out of here.', 4); return true; }
        if (Missions.active) { HUD.say('Desk sergeant', 'Come back when you\'ve finished what you\'re doing.', 3); return true; }
        H.duty = true; H.civvies = { shirt: Player.look.shirt, pants: Player.look.pants, jacket: Player.look.jacket, jacketCol: Player.look.jacketCol, hat: Player.look.hat, cop: Player.look.cop, shoe: Player.look.shoe, shorts: Player.look.shorts, long: Player.look.long, hood: Player.look.hood };
        setPlayerLook({ shirt: LOOK_COP.shirt, pants: LOOK_COP.pants, jacket: false, hat: true, cop: true, shoe: 'dress', shorts: false, long: true, hood: false });
        HUD.say('Desk sergeant', 'Reserve officer, huh. Locker room\'s through the back, armory window\'s on your right. Take any car in the lot. Dispatch will call you.', 6);
        HUD.toast('On duty: the station is open to you');
        this.callT = 30;
      } else {
        H.duty = false;
        if (H.civvies) setPlayerLook(Object.assign({}, H.civvies));
        HUD.say('Desk sergeant', 'Off you go. Thanks for the help.', 3);
        HUD.toast('Off duty');
      }
      Save.write();
      return true;
    }
    if (id === 'lockers') { setPlayerLook({ shirt: LOOK_COP.shirt, pants: LOOK_COP.pants, jacket: false, hat: !Player.look.hat, cop: true }); return true; }
    if (id === 'armory') {
      if (H.armoryT && Game.time - H.armoryT < 240 && H.armoryT <= Game.time) { HUD.say('Armorer', 'You just drew a kit. Bring something back first.', 3); return true; }
      H.armoryT = Game.time;
      Arsenal.give('pistol', 60); Arsenal.give('shotgun', 24);
      Player.armor = 100;
      Audio.cash && Audio.cash();
      HUD.say('Armorer', 'Sidearm, shotgun, a fresh vest. Sign here. Don\'t lose them.', 4);
      Save.write();
      return true;
    }
    return false;
  },
  // ---------- dispatch: calls for the reserve officer ----------
  updateDuty(dt) {
    if (!this.duty) return;
    // committing crimes takes the badge off you
    if (Police.heatLevel > 0) {
      Save.d.hq.duty = false; if (Save.d.hq.civvies) setPlayerLook(Object.assign({}, Save.d.hq.civvies));
      HUD.toast('You\'re off the force'); return;
    }
    const v = Player.vehicle;
    if (!v || !v.policeUnit || Events.active || Missions.active || Missions.job) return;
    this.callT -= dt;
    if (this.callT <= 0) {
      this.callT = rand(35, 70);
      const kind = pick(['getaway', 'getaway', 'snatch', 'holdup', 'carthief']);
      if (Events.DEFS[kind] && (!Events.DEFS[kind].ok || Events.DEFS[kind].ok())) {
        const txt = { getaway: 'Dispatch: robbery suspects fleeing in a vehicle near your location. Stop them.', snatch: 'Dispatch: purse snatching in progress, nearby.', holdup: 'Dispatch: 211 in progress at a store near you.', carthief: 'Dispatch: vehicle theft in progress, nearby.' }[kind];
        HUD.say('Dispatch', txt, 5);
        Events.start && Events.start(kind);
        this.onCall = true;
      }
    }
  },
  // ---------- every frame ----------
  update(dt) {
    if (!PoliceHQ.ready) return;
    const d = Math.hypot(Player.x - HQ_C.x, Player.z - HQ_C.z);
    this.updateFleet(dt, d);
    this.updateStaff(dt, d);
    if (d < 120) this.updateTrespass(dt);
    this.updateDuty(dt);
    // patrol cars head out now and then
    this.departT -= dt;
    if (this.departT <= 0) { this.departT = rand(50, 110); if (d < 200 && Police.heatLevel === 0) this.depart(); }
    // and the helicopter goes up for a look round the city, then comes home to its pad
    this.heliT = (this.heliT === undefined ? rand(60, 140) : this.heliT) - dt;
    if (this.heliT <= 0) {
      this.heliT = rand(260, 420);
      const r = this.fleet.find(r => r.bay.type === 'pheli' && r.v && !r.v.removed && !r.v.isPlayer && !r.v.driver && !r.v.dead);
      if (r && d < 700 && Police.heatLevel === 0 && Time.night < 0.85) {
        const v = r.v, bx = r.bay.x, bz = r.bay.z;
        v.flight = true; v.driver = 'npc'; v.asleep = false; v.parked = false;
        v.ai = { mode: 'air', i: 0, look: fillLook(LOOK_COP), plan: [{ x: bx + 20, y: 40, z: bz + 20 }, { x: 640, y: 170, z: 300 }, { x: 900, y: 180, z: 560 }, { x: 620, y: 170, z: 860 }, { x: 240, y: 160, z: 760 }, { x: 160, y: 150, z: 380 }, { x: bx - 40, y: 45, z: bz + 30 }, { land: true, x: bx, y: 18, z: bz }] };
      }
    }
    for (const v of Vehicles.list) if (v.hqOut && v.ai && v.ai.mode === 'hqOut' && !v.isPlayer) this.driveOut(v, dt);
    if (d < 160) PoliceHQ.update(dt, this.doorTargets());
  },
};
