// ============================================================
// Traffic police. A patrol car that sees you speeding (well over the limit) or running a red light lights up and
// comes after you: pull over and stop, and the officer walks up to your window, writes you a ticket and goes; drive
// on, and it's a chase (one star). And now and then you'll see them do it to someone else: a car pulled over with a
// cruiser behind it, lights going, an officer at the driver's window.
// ============================================================
const TSTOP = {
  speed: 29,                 // m/s: about 65 mph, 105 km/h, on city streets
  hwySpeed: 37,              // m/s: about 83 mph, 133 km/h, on the Bay Loop (its limit is 100 km/h)
  sight: 60, close: 24,      // how far a patrol car sees an offence (with a clear line), and sees it regardless
  pullTime: 16,              // seconds to stop once the lights come on
  cool: 150,                 // after a ticket, a while before the next
};

const TrafficStops = {
  cur: null, cool: 0, checkT: 0, inX: null, npc: null, npcT: 60,
  // ---------- spotting an offence ----------
  update(dt) {
    this.cool -= dt;
    if (Game.over) return;
    this.tickNpc(dt);
    if (this.cur) { this.tick(dt); return; }
    const v = Player.vehicle;
    if (this.cool > 0 || Police.heatLevel > 0 || Game.over || !v || v.policeUnit || v.t.air || v.t.boat || (Missions.active && Missions.active.def && !Missions.active.def.auto)) { this.inX = null; return; }
    if ((this.checkT -= dt) > 0) return;
    this.checkT = 0.2;
    const off = this.offence(v);
    if (!off) return;
    const u = this.witness(v);
    if (u) this.begin(u, off);
  },
  // how fast is too fast here: on the Bay Loop's deck, its own (V66)
  limitFor(v) { return typeof BayLoop !== 'undefined' && v.onDeck && BayLoop.onLoop(v.x, v.z) ? TSTOP.hwySpeed : TSTOP.speed; },
  offence(v) {
    const sp = v.speed, lim = this.limitFor(v);
    // speeding
    // (V75: and no driving licence on top, until you've passed your test)
    const nl = Save.d.licence ? 0 : 200, nlw = Save.d.licence ? '' : ', and no licence';
    if (sp > lim) return { kind: 'speeding', what: `Speeding, ${Units.speed(sp)} ${Units.speedLabel().toLowerCase()}${nlw}`, fine: 150 + Math.round((sp - lim) * 2) * 25 + nl };
    // through a red light: into a signalled crossing while it shows red your way
    const i = Math.round(v.x / P), j = Math.round(v.z / P), n = Signals.control(i, j);
    const inside = !!n && n.type === 'signal' && Math.abs(v.x - i * P) < HR - 1 && Math.abs(v.z - j * P) < HR - 1;
    const key = inside ? i + ',' + j : null, entered = inside && this.inX !== key;
    this.inX = key;
    if (entered && sp > 6) {
      const axis = Math.abs(v.vx) > Math.abs(v.vz) ? 'x' : 'z';
      if (Signals.state(n, axis) === 2) return { kind: 'red', what: 'Running a red light' + nlw, fine: 250 + nl };
    }
    return null;
  },
  // a patrol car that saw it (not one already busy)
  witness(v) {
    let best = null, bd = 1e9;
    for (const u of Vehicles.list) {
      if (!u.ai || u.ai.mode !== 'patrol' || u.dead || u.removed || u === v || u.tstop) continue;
      const d = Math.hypot(u.x - v.x, u.z - v.z);
      if (d > TSTOP.sight || d > bd) continue;
      if (d > TSTOP.close && !lineOfSight(u.x, u.z, v.x, v.z)) continue;
      best = u; bd = d;
    }
    return best;
  },
  // ---------- your stop ----------
  begin(u, off) {
    Police.makePursuit(u);
    u.tstop = true;
    this.cur = { u, off, ph: 'pull', t: 0, still: 0, car: Player.vehicle };
    Audio.spotted && Audio.spotted();
    HUD.toast(`${off.what}: pull over and stop`);
    HUD.hint && HUD.hint('tstop', 'A patrol car wants you to pull over. Stop the car and wait for the officer, or drive off and it\'s a chase.');
  },
  // the stop's over: the patrol car back to its rounds
  release(u) {
    if (!u || u.dead || u.removed) return;
    u.tstop = false; u.siren = false; u.hideDriver = false;
    const look = u.ai && u.ai.look, n = nearestNode(u.x, u.z), nb = nodeNeighbors(n[0], n[1])[0];
    Traffic.makeTrafficAI(u, [n, nb || n]);
    Traffic.reroute(u);
    u.ai.mode = 'patrol'; u.ai.look = look || fillLook(LOOK_COP); u.traffic = true;
  },
  // drove off, got out and ran, or worse: a chase, one star
  fail(why) {
    const c = this.cur;
    this.cur = null;
    if (c.cop && !c.cop.removed && !c.cop.dead) { c.cop.state = 'cop'; c.cop.offDuty = false; c.cop.aggro = 2; c.cop.unit = c.u; }
    if (c.u) c.u.tstop = false;
    Police.addHeat(1.0, 1);
    HUD.toast(why);
  },
  tick(dt) {
    const c = this.cur, u = c.u, v = Player.vehicle;
    c.t += dt;
    if (!u || u.dead || u.removed) { this.cur = null; return; }
    // something bigger came up: the pursuit takes over (an officer on foot joins it)
    if (Police.heatLevel > 0) {
      this.cur = null; u.tstop = false;
      if (c.cop && !c.cop.removed && !c.cop.dead) { c.cop.state = 'cop'; c.cop.offDuty = false; c.cop.unit = u; }
      return;
    }
    // out of the car: fine while you stand by it; walking or running off is fleeing
    const near = this.near(c);
    if (c.ph === 'pull') {
      u.siren = true;
      if (!v && !near) { if (Math.hypot(u.x - Player.x, u.z - Player.z) < 60) this.fail('Fled a traffic stop'); else { this.release(u); this.cur = null; } return; }
      const ref = v || Player;
      c.still = (v ? v.speed : Player.speed) < 1 ? c.still + dt : 0;
      if (c.still > 1.2 && Math.hypot(u.x - ref.x, u.z - ref.z) < 28 && u.speed < 2) {
        // the officer gets out and walks up to your window (or up to you)
        c.ph = 'walk'; c.t = 0;
        u.ai.mode = 'idle'; u.siren = true;
        const cop = c.cop = Peds.fromCar(u, 1, u.ai.look || fillLook(LOOK_COP), 'goto', { cop: true, hide: true, tag: 'tstop' });
        cop.offDuty = true; cop.speed = 1.3; cop.timer = 1e9;
        cop.target = this.spot(v, cop);
      } else if (c.t > TSTOP.pullTime) this.fail('Failed to stop for the police');
      // still flooring it a few seconds after the lights came on, or pulling away from them: that's running
      else if (v && c.t > 7 && v.speed > this.limitFor(v)) this.fail('Failed to stop for the police');
      else if (c.t > 5 && Math.hypot(u.x - ref.x, u.z - ref.z) > 110) this.fail('Fled from the police');
      return;
    }
    const cop = c.cop;
    if (!cop || cop.removed || cop.dead || cop.rag) { this.fail('Assaulting an officer'); return; }
    if (c.ph === 'walk' || c.ph === 'ticket') {
      // driving off, or walking away, before it's done
      if (v && v.speed > 4) { this.fail('Drove off from a traffic stop'); return; }
      if (!v && !near) { this.fail('Fled a traffic stop'); return; }
      if (!v && !c.out && c.t > 0.5) { c.out = true; Brain.bark && Brain.bark(cop, 'Stay right there for me.', 2.2); }
      const ref = v || Player;
      if (c.ph === 'walk') {
        const w = this.spot(v, cop);
        cop.target = w;
        if (Math.hypot(cop.x - w.x, cop.z - w.z) < 0.6 || c.t > 20) {
          c.ph = 'ticket'; c.t = 0;
          cop.state = 'stand'; cop.wantH = Math.atan2(ref.x - cop.x, ref.z - cop.z); cop.standH = cop.wantH;
          Brain.bark && Brain.bark(cop, c.off.kind === 'red' ? 'You went through a red back there. License and registration.' : 'Do you know how fast you were going? License and registration.', 3.2);
        }
      } else {
        cop.wantH = cop.standH = Math.atan2(ref.x - cop.x, ref.z - cop.z);
        if (c.t > 4.5) {
          const fine = c.off.fine;
          Money.take(fine);
          Brain.bark && Brain.bark(cop, 'Here\'s your ticket. Drive safe.', 2.4);
          HUD.big('Ticket', `${c.off.what} · $${fine.toLocaleString()} fine`, 'bad');
          Save.d.stats.tickets = (Save.d.stats.tickets || 0) + 1;
          c.ph = 'back'; c.t = 0;
          cop.state = 'goto'; cop.target = this.door(u);
        }
      }
      return;
    }
    if (c.ph === 'back') {
      const d = this.door(u);
      cop.target = d;
      if (Math.hypot(cop.x - d.x, cop.z - d.z) < 1.2 || c.t > 15) {
        cop.remove();
        this.release(u);
        this.cur = null; this.cool = TSTOP.cool;
      }
    }
  },
  // standing by your stopped car (you got out)
  near(c) { const car = c.car; return !!car && !car.removed && !car.dead && Math.hypot(Player.x - car.x, Player.z - car.z) < 9 && car.speed < 1.5; },
  // where the officer talks to you: at your window, or a step from you if you're on foot
  spot(v, cop) {
    if (v) return this.window(v);
    let dx = cop.x - Player.x, dz = cop.z - Player.z;
    const l = Math.hypot(dx, dz) || 1;
    return { x: Player.x + dx / l * 1.3, z: Player.z + dz / l * 1.3, then: 'stand' };
  },
  // by the driver's window of a car (the left side), and by a car's driver door to get back in
  window(v) { const s = 1.45; return { x: v.cx + Math.cos(v.h) * s + Math.sin(v.h) * 0.3, z: v.cz - Math.sin(v.h) * s + Math.cos(v.h) * 0.3, then: 'stand' }; },
  door(u) { const s = 1.4; return { x: u.cx + Math.cos(u.h) * s, z: u.cz - Math.sin(u.h) * s, then: 'stand' }; },
  // ---------- someone else's stop ----------
  // every minute or two, a patrol car in view of you pulls over a car in front of it
  tickNpc(dt) {
    const s = this.npc;
    if (s) {
      s.t += dt;
      const bad = !s.u || s.u.dead || s.u.removed || !s.v || s.v.dead || s.v.removed || s.v.isPlayer || Police.heatLevel > 0;
      if (bad || s.t > 70) { this.endNpc(); return; }
      s.u.siren = true;
      if (s.ph === 'pull') {
        // over into the parking lane, then both stop there, the cruiser behind
        if (s.held || s.t > 9 || (s.t > 2.5 && s.v.ai.off < 0.45)) { s.v.ai.hold = 1; s.held = true; } else s.v.ai.cruise = 5;
        const d = Math.hypot(s.u.x - s.v.x, s.u.z - s.v.z);
        s.u.ai.mode = 'pursuit';
        if (d < 12 && s.u.speed < 1.5) {
          s.ph = 'walk'; s.u.ai.mode = 'idle';
          s.cop = Peds.fromCar(s.u, 1, s.u.ai.look || fillLook(LOOK_COP), 'goto', { cop: true, hide: true, tag: 'tstop' });
          s.cop.offDuty = true; s.cop.speed = 1.25; s.cop.timer = 1e9; s.cop.target = this.window(s.v); s.t2 = 0;
        }
      } else {
        s.v.ai.hold = 1;
        const cop = s.cop;
        if (!cop || cop.removed || cop.dead || cop.rag) { this.endNpc(); return; }
        s.t2 += dt;
        if (s.ph === 'walk') { cop.target = this.window(s.v); if (Math.hypot(cop.x - cop.target.x, cop.z - cop.target.z) < 0.7 || s.t2 > 20) { s.ph = 'talk'; s.t2 = 0; cop.state = 'stand'; cop.wantH = cop.standH = Math.atan2(s.v.x - cop.x, s.v.z - cop.z); cop.busyGest = 0.4; } }
        else if (s.ph === 'talk') { if (s.t2 > 11) { s.ph = 'back'; s.t2 = 0; cop.busyGest = 0; cop.state = 'goto'; cop.target = this.door(s.u); } }
        else if (s.ph === 'back') { cop.target = this.door(s.u); if (Math.hypot(cop.x - cop.target.x, cop.z - cop.target.z) < 1.2 || s.t2 > 15) { this.endNpc(); return; } }
      }
      return;
    }
    if ((this.npcT -= dt) > 0 || this.cur || Police.heatLevel > 0) return;
    this.npcT = rand(50, 100);
    // a patrol car within sight of you, with a car not far in front of it in the same lane
    for (const u of Vehicles.list) {
      if (!u.ai || u.ai.mode !== 'patrol' || u.dead || u.tstop) continue;
      const du = Math.hypot(u.x - Player.x, u.z - Player.z);
      if (du > 140 || du < 25) continue;
      const fx = Math.sin(u.h), fz = Math.cos(u.h);
      for (const v of Vehicles.list) {
        if (v === u || !v.ai || v.ai.mode !== 'traffic' || v.dead || v.isPlayer || v.policeUnit || v.t.moto || v.t.bus) continue;
        const dx = v.x - u.x, dz = v.z - u.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
        if (ahead < 8 || ahead > 30 || side > 2 || Math.abs(wrapAngle(v.h - u.h)) > 0.4) continue;
        // (not under the elevated line: its piers stand along the curb, and a car stopped short of them would block
        // the lane, with the officer walking up through the traffic queuing behind it)
        if (typeof Metro !== 'undefined' && (Metro.under(v.x, v.z, 4) || Metro.under(v.x + fx * 30, v.z + fz * 30, 4))) continue;
        // (V66: nor under the Bay Loop, for the same reason)
        if (typeof BayLoop !== 'undefined' && BayLoop.ready && (BayLoop.under(v.x, v.z, 4) || BayLoop.under(v.x + fx * 30, v.z + fz * 30, 4))) continue;
        this.npc = { u, v, ph: 'pull', t: 0, cruise: v.ai.cruise };
        // (over to the curb)
        if (v.ai.route) { v.ai.offset = 5.6; v.ai.path = buildLanePath(v.ai.route, 5.6); }
        u.tstop = true;
        Police.makePursuit(u);
        // (the pursuit driver closes on the player: this one is steered at the stopped car instead)
        u.ai.npcStop = v;
        return;
      }
    }
  },
  endNpc() {
    const s = this.npc;
    this.npc = null;
    if (!s) return;
    if (s.cop && !s.cop.removed) s.cop.remove();
    if (s.v && !s.v.removed && s.v.ai) { s.v.ai.hold = 0; s.v.ai.cruise = s.cruise || 12; if (s.v.ai.route) { s.v.ai.offset = LANE; s.v.ai.path = buildLanePath(s.v.ai.route, LANE); } }
    this.release(s.u);
  },
  // ---------- the record ----------
  reset() { if (this.cur) { this.release(this.cur.u); if (this.cur.cop && !this.cur.cop.removed) this.cur.cop.remove(); } this.cur = null; this.endNpc(); },
};
