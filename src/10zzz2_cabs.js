// ============================================================
// V194: taking a cab. Cobalt Cabs is in your phone: call one and it pulls up at the curb near you (yellow, the light
// on its roof, on the map). E at it: where to (the waypoint on your map, home, the places you go), with the fare
// shown, and you ride in the back through the traffic: sit back and watch the city, E to skip ahead (the whole fare),
// Y to be let out where you are (what the meter says). The fare's $4 and $1.25 a hundred metres; short of it and the
// driver lets it go with a look. Not with the police after you. Then the cab goes off for its next fare.
// ============================================================
const CAB = { base: 4, per100: 1.25, cruise: 12.5 };
const CAB_NAMES = ['Ray', 'Marisol', 'Dev', 'Olu', 'Benny', 'Agnieszka', 'Tomas', 'Yusuf', 'Carmen', 'Lou'];
const Cabs = {
  car: null, ride: null, leaving: [],
  fare(m) { return Math.round(CAB.base + CAB.per100 * m / 100); },
  // (V194: in the phone, under the people you hire: 10zq_dating.js)
  phoneRow(D, P, opt) {
    const busy = !!this.ride, heat = Police.heatLevel > 0, inside = Player.vehicle || (World.indoor || 0) > 0.5;
    opt({ text: this.car && !this.car.removed ? 'Cobalt Cabs: your cab is waiting' : 'Cobalt Cabs: call a cab', fn: () => { this.call(); D.closePhone(); }, dis: busy || heat || inside }, heat ? 'Not with the police after you' : inside ? 'Outside, on foot' : `$${CAB.base} and $${CAB.per100} a hundred metres`);
  },
  call() {
    const P = Player;
    if (Police.heatLevel > 0 || P.vehicle || this.ride) return;
    if (this.car && !this.car.removed && !this.car.dead) { HUD.toast('Cobalt Cabs: "Your cab\'s already there, it\'s on the map."'); return; }
    // a curb space a little way off (out of sight if there's one), the cab pulled in at it
    let best = null, bs = Infinity;
    for (const s of Parking.near(P.x, P.z, 71)) {
      if (s.kind !== 'curb' || s.car) continue;
      const d = Math.hypot(s.x - P.x, s.z - P.z);
      if (d < 10 || d > 60) continue;
      const sc = Math.abs(d - 22) + Math.random() * 6;
      if (sc < bs) { bs = sc; best = s; }
    }
    const type = Traffic.cab(), T = VTYPES[type];
    let x, z, h;
    if (best) { h = best.h; x = best.x - Math.sin(h) * T.mo; z = best.z - Math.cos(h) * T.mo; }
    else { const n = nearestNode(P.x, P.z); x = n[0] * 80 + LANE + 6; z = n[1] * 80 + 6; h = 0; }
    for (const o of [...Vehicles.list]) if (!o.isPlayer && !o.staffCar && d2(o.x, o.z, x, z) < 6 * 6) o.remove();
    const v = Vehicles.spawn(type, x, z, h, { parked: true });
    v.staffCar = true; v.cab = true; v.driver = 'npc'; v.drvLook = fillLook(null); v.hideDriver = false; v.alarm = false; v.parked = true; v.traffic = false; v.ai = null; v.counted = true;
    v.cabName = pick(CAB_NAMES);
    this.car = v;
    HUD.toast(`Cobalt Cabs: "${v.cabName}'s pulling up at the curb for you." It's on the map`);
    Audio.beep && Audio.beep(true);
  },
  atCar() {
    const v = this.car, P = Player;
    if (!v || v.removed || v.dead || this.ride || P.vehicle || P.state !== 'foot' || Acts.cur) return false;
    const [x, z] = v.local(-(v.t.Wd / 2 + 0.7), -0.4);
    return d2(x, z, P.x, P.z) < 2.6 * 2.6 || d2(v.cx, v.cz, P.x, P.z) < 2.4 * 2.4;
  },
  promptE(key) { return this.atCar() ? `${key('E')} Get in the back: where to?` : null; },
  interact() {
    if (!this.atCar()) return false;
    if (Police.heatLevel > 0) { HUD.toast(`${this.car.cabName}: "No, no. Not with the cops on you."`); Audio.dry && Audio.dry(); return true; }
    const P = Player;
    HUD.openShop('custom', { title: `${this.car.cabName}: where to?`, sub: 'Cobalt Cabs · the meter starts when we go', items: () => Staff.dests().map(d => { const m = Math.hypot(d.x - P.x, d.z - P.z) * 1.25; return { id: 'dest', name: d.name, desc: `${Units.dist(m)} by road · about ${fmtMoney(this.fare(m))}`, price: 0, btnText: 'Go', custom: () => this.startRide(d) }; }) });
    return true;
  },
  startRide(dest) {
    const v = this.car, P = Player;
    if (!v || v.removed || this.ride) return;
    const dn = nearestNode(dest.x, dest.z), st = Emergency.stopPoint(v.cx, v.cz);
    let route = null;
    if (st && dn) {
      const rA = gridRoute(st.A, dn), rB = gridRoute(st.B, dn);
      const goB = (rB ? rB.length : 1e9) <= (rA ? rA.length : 1e9), rest = goB ? rB : rA;
      if (rest) route = [goB ? st.A : st.B].concat(rest);
    }
    if (!route) { const a = nearestNode(v.cx + Math.sin(v.h) * 14, v.cz + Math.cos(v.h) * 14); route = gridRoute(a, dn); }
    if (!route || route.length < 2 || Math.hypot(dest.x - P.x, dest.z - P.z) < 40) { HUD.toast(`${v.cabName}: "You can walk it from here."`); return; }
    if (!Acts.start({ name: 'Cab', smooth: true, cutIn: true, steps: [{
      label: 'In the cab', dur: 1e6, x: v.cx, z: v.cz, h: v.h, cam: v.h + Math.PI, pitch: 0.2, view: { dist: 9.5, ty: 1.9, side: 0 },
      enter: () => { if (P.slot >= 0) { Humans.release(P.slot); P.slot = -1; } },
      drive: (an) => { an.seat = 1; return 0; },
      prompt: (key) => `${v.cabName} is driving you ${dest.to || 'there'} · the meter: ${fmtMoney(this.fare(this.ride ? this.ride.m : 0))} &nbsp; ${key('E')} Skip ahead &nbsp; ${key('Y')} Let me out here`,
      done: (A, skipped) => { if (skipped) this.skipTo(); },
    }], done: () => this.endRide(false), cancel: () => this.endRide(true) })) return;
    Traffic.makeRouteAI(v, route, CAB.cruise, v.drvLook);
    v.driver = 'npc'; v.parked = false; v.asleep = false; v.handbrake = false;
    const path = v.ai.path;
    let bi = 0, bd = Infinity;
    for (let i = 0; i < Math.min(path.length - 1, 40); i++) { const dd = d2(path[i].x, path[i].z, v.cx, v.cz); if (dd < bd) { bd = dd; bi = i; } }
    if (bd < 14 * 14) {
      const pa = path[bi], pb = path[bi + 1], hh = Math.atan2(pb.x - pa.x, pb.z - pa.z);
      for (const o of [...Vehicles.list]) if (o !== v && !o.isPlayer && !o.staffCar && d2(o.x, o.z, pa.x, pa.z) < 5 * 5 && !o.policeUnit) o.remove();
      v.x = pa.x - Math.sin(hh) * v.t.mo; v.z = pa.z - Math.cos(hh) * v.t.mo; v.h = hh; v.vx = v.vz = 0;
    }
    v.setPassenger(P.look);
    this.ride = { v, dest, route, t: 0, stuck: 0, m: 0, last: { x: v.cx, z: v.cz }, full: Math.hypot(dest.x - v.cx, dest.z - v.cz) * 1.25 };
    Player.riding = v;
    Save.d.cabs = Save.d.cabs || { rides: 0, spent: 0 }; Save.d.cabs.rides++;
  },
  update(dt) {
    const Rd = this.ride, P = Player;
    // (the cab you called: given up on after a while if you never come)
    if (this.car && !Rd && (this.car.removed || this.car.dead || this.car.isPlayer || d2(this.car.x, this.car.z, P.x, P.z) > 300 * 300)) { if (this.car.isPlayer) this.car.staffCar = false; this.car = null; }
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const v = this.leaving[i];
      // (a moment at the curb, then off into the traffic)
      if (v.cabOff && Game.time >= v.cabOff.at && !v.removed && !v.isPlayer) { if (v.cabOff.r) Traffic.makeRouteAI(v, v.cabOff.r, CAB.cruise, v.drvLook); v.cabOff = null; }
      if (v.removed || v.isPlayer || (v.ai && v.ai.arrived) || d2(v.x, v.z, P.x, P.z) > 260 * 260) { if (!v.removed && !v.isPlayer) v.remove(); this.leaving.splice(i, 1); }
    }
    if (!Rd) return;
    const v = Rd.v;
    if (!v || v.removed || v.dead) { if (Acts.cur) Acts.finish(true); else this.endRide(true); return; }
    Rd.t += dt;
    const moved = Math.hypot(v.cx - Rd.last.x, v.cz - Rd.last.z);
    Rd.m += moved;
    P.x = v.cx; P.z = v.cz; P.y = v.y; P.h = v.h;
    CameraRig.yaw = dampAngle(CameraRig.yaw, v.h + Math.PI, 1.6, dt);
    const end = Rd.route[Rd.route.length - 1], ex = end[0] * 80, ez = end[1] * 80;
    if (Rd.t > 1 && moved < 0.05 * dt * 60) Rd.stuck += dt; else Rd.stuck = 0;
    Rd.last.x = v.cx; Rd.last.z = v.cz;
    if ((v.ai && v.ai.arrived) || (Math.hypot(v.cx - ex, v.cz - ez) < 16 && Math.abs(v.speed) < 1) || Rd.stuck > 25) { Rd.there = true; if (Acts.cur) Acts.finish(false); else this.endRide(false); }
  },
  // E: skip ahead to the end of the route (the whole fare, the time it would take)
  skipTo() {
    const Rd = this.ride; if (!Rd) return;
    const v = Rd.v, n = Rd.route.length, end = Rd.route[n - 1], prev = Rd.route[n - 2] || end;
    const h = Math.atan2((end[0] - prev[0]) * 80, (end[1] - prev[1]) * 80) || 0, fx = Math.sin(h), fz = Math.cos(h);
    const x = end[0] * 80 - fx * 14 + fz * LANE, z = end[1] * 80 - fz * 14 - fx * LANE;
    for (const o of [...Vehicles.list]) if (o !== v && !o.isPlayer && d2(o.x, o.z, x, z) < 7 * 7) o.remove();
    const left = Math.hypot(x - v.cx, z - v.cz) * 1.25;
    Rd.m += left; Rd.there = true;
    v.x = x; v.z = z; v.h = h; v.vx = v.vz = 0;
    Time.addHours(Math.min(1.5, left / 9 * Time.speed));
  },
  // Y: let me out here
  letOut() { if (!this.ride) return false; const v = this.ride.v; if (v.ai) { v.ai = null; v.throttle = 0; v.handbrake = true; } if (Acts.cur) Acts.finish(false); else this.endRide(false); return true; },
  endRide(abort) {
    const Rd = this.ride, P = Player;
    if (!Rd) return;
    this.ride = null; Player.riding = null;
    const v = Rd.v;
    if (P.slot < 0) P.slot = Humans.alloc(P.look);
    // the meter: the whole trip if you got there, what's on it if you got out early
    const fare = this.fare(Rd.there ? Math.max(Rd.m, Rd.full * 0.9) : Rd.m);
    if (v && !v.removed) {
      if (v.paxLook === P.look) v.clearPassenger();
      v.ai = null; v.throttle = 0; v.handbrake = true; v.vx = v.vz = 0;
      const [x, z] = v.local(-(v.t.Wd / 2 + 0.75), -0.4);
      P.place(x, z, v.h + Math.PI / 2);
      CameraRig.yaw = v.h + Math.PI / 2 + Math.PI; CameraRig.pitch = 0.18;
      // (and off for its next fare)
      const a = nearestNode(v.cx + Math.sin(v.h) * 30, v.cz + Math.cos(v.h) * 30), b = nearestNode(v.cx + Math.sin(v.h) * 420, v.cz + Math.cos(v.h) * 420), r = a && b ? gridRoute(a, b) : null;
      v.cabOff = { at: Game.time + 2.5, r: r && r.length > 1 ? r : null };
      this.leaving.push(v);
    } else P.state = 'foot';
    this.car = null;
    if (!abort) {
      const S = Save.d.cabs;
      if (Money.pay(fare)) { S.spent += fare; HUD.toast(`${fmtMoney(fare)} on the meter. "${pick(['Have a good one.', 'Take care now.', 'Mind how you go.', 'Here you are.'])}"`); }
      else { const c = Save.d.cash; if (c > 0) Money.pay(c); S.spent += c; HUD.toast(`${fmtMoney(fare)} on the meter and you're short. The driver lets it go with a look`); }
    }
    Save.write();
  },
};
