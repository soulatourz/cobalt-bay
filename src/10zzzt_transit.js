// ============================================================
// V221: driving for Bay Transit. Get behind the wheel of a city bus (one off the street, or ask Bay Transit on the
// phone and one's left for you at a curb nearby) and T starts a route: six stops round the neighbourhood, each a bus
// stop's bench, each with a time it's due. Pull in tight to the curb with the doors by the bench and stop: the doors
// open, people who've got where they're going step off the back, and whoever's waiting gets on at the front ($2.75
// a head). Drive like there are people standing in the aisle: slamming on the brakes, flying round corners and
// hitting things gets complaints, and the riders remember. At the end of the line: the fares, a bonus for keeping
// to the timetable, another for a smooth ride. The police after you, and the route's off.
// ============================================================
const TRANSIT = { stops: 6, fare: 2.75, gap: [140, 420], dwell: 2.2, speed: 8.5, early: 45, late: 60, onTime: 40, smooth: 60, hard: -6.5, corner: 4.2, door: 6 };
const TRANSIT_SAY = {
  brake: ['Whoa! People standing back here!', 'Easy on the brakes, driver!', 'My coffee!'],
  corner: ['Hold on to something...', 'Slow down round the corners!', 'Driver, please!'],
  crash: ['What was that?!', 'Is everyone okay?', 'Unbelievable.'],
  hi: ['Morning.', 'Thanks, driver.', 'Hi.', 'Does this go downtown?', 'Evening.'],
};
const Transit = {
  run: null, stopsAll: null,
  S() { return Save.d.transit || (Save.d.transit = { routes: 0, riders: 0, earned: 0, best: 0 }); },
  // ---------- the bus stops: a bench at the curb, facing the street ----------
  stopList() {
    if (this.stopsAll) return this.stopsAll;
    const L = this.stopsAll = [];
    for (const s of City.small) {
      if (s.kind !== 'bench') continue;
      const i = Math.round(s.x / P), j = Math.round(s.z / P), dx = s.x - i * P, dz = s.z - j * P;
      const ns = Math.abs(dx) < Math.abs(dz);
      const across = ns ? dx : dz, along = ns ? dz : dx;
      if (Math.abs(across) < HR || Math.abs(across) > HR + 4 || Math.abs(along) < HR + 10) continue;
      const side = Math.sign(across);
      if (!Parking.facesStreet(s, ns, side)) continue;
      const st = Emergency.stopPoint(s.x, s.z);
      if (!st || (st.A[0] === st.B[0]) !== ns) continue;
      L.push({ s, st, ns, side, x: s.x, z: s.z });
    }
    return L;
  },
  // which way along the block: the bench on the bus's right, the door side
  ends(o) {
    const right = o.ns ? o.side < 0 : o.side > 0;
    return right ? [o.st.A, o.st.B] : [o.st.B, o.st.A];
  },
  // a route: six stops, each a short hop on from the last
  plan(x, z) {
    const all = this.stopList(), out = [];
    let cx = x, cz = z;
    for (let k = 0; k < TRANSIT.stops; k++) {
      const C = all.filter(o => !out.includes(o) && !out.some(q => d2(q.x, q.z, o.x, o.z) < 90 * 90)).map(o => [o, Math.hypot(o.x - cx, o.z - cz)]).filter(([, d]) => d > TRANSIT.gap[0] && d < TRANSIT.gap[1]);
      if (!C.length) break;
      C.sort((a, b) => a[1] - b[1]);
      const [o] = C[Math.floor(Math.random() * Math.min(4, C.length))];
      out.push(o); cx = o.x; cz = o.z;
    }
    return out.length >= 3 ? out : null;
  },
  busy() { return !!(Missions.active || Missions.job || (typeof Hopp !== 'undefined' && Hopp.on) || Police.heatLevel > 0); },
  inBus() { const v = Player.vehicle; return !!(v && v.t.bus && Player.state === 'car' && !v.dead); },
  // ---------- the phone: a bus left for you ----------
  phoneRow(D, P0, opt) {
    const S = this.S();
    opt({ text: 'Bay Transit: drive a route', fn: () => { D.closePhone(); this.call(); } }, this.run ? 'On a route now' : S.routes ? `${S.routes} route${S.routes > 1 ? 's' : ''} driven · ${S.riders} riders` : 'A bus is left at a curb near you');
  },
  call() {
    if (this.run) { HUD.toast('You\'re on a route'); return; }
    if (this.inBus()) { HUD.toast('T starts a route'); return; }
    const PL = Player, spots = City.parking.filter(s => s.kind === 'curb' && !s.car && !s.tag && d2(s.x, s.z, PL.x, PL.z) > 60 * 60 && d2(s.x, s.z, PL.x, PL.z) < 220 * 220);
    for (const sp of spots.sort(() => Math.random() - 0.5)) {
      if (Vehicles.list.some(o => d2(o.x, o.z, sp.x, sp.z) < 14 * 14)) continue;
      const v = Vehicles.spawn('bus', sp.x, sp.z, sp.h, { parked: true });
      v.transitBus = true; sp.car = 'skip';
      Game.waypoint = { x: v.x, z: v.z, name: 'Bay Transit: your bus', transit: true };
      HUD.toast('Bay Transit: your bus is at the curb (marked on the map). Get in and T to start the route');
      this.bus = v;
      return v;
    }
    HUD.toast('Bay Transit: no bus free near you just now');
    return null;
  },
  // ---------- T in a bus ----------
  prompt(key) { return this.inBus() && !this.run ? `${key('T')} Bay Transit: start a route (${TRANSIT.stops} stops)` : null; },
  tryT() {
    if (!this.inBus() || this.run) return false;
    if (this.busy()) { HUD.toast(Police.heatLevel > 0 ? 'Not with the police after you' : 'Not now'); return true; }
    const v = Player.vehicle, R = this.plan(v.x, v.z);
    if (!R) { HUD.toast('No route from here: try nearer the middle of town'); return true; }
    const now = Game.time;
    let t = now, px = v.x, pz = v.z;
    const stops = R.map((o, k) => { t += Math.hypot(o.x - px, o.z - pz) * 1.35 / TRANSIT.speed + (k ? 25 : 10); px = o.x; pz = o.z; return { o, due: t, wait: [], done: false }; });
    this.run = { v, stops, i: 0, aboard: 0, riders: 0, fares: 0, score: 5, notes: {}, onTime: 0, lastSp: v.speed, hp: v.health, brakeT: 0, cornerT: 0, doors: 0, n: 1 + Math.floor(Math.random() * 90) };
    if (Game.waypoint && Game.waypoint.transit) Game.waypoint = null;
    this.mark();
    HUD.toast(`Route ${this.run.n}: ${stops.length} stops. Pull in tight by the bench and stop to open the doors`);
    return true;
  },
  mark() {
    Markers.clearPrefix && Markers.clearPrefix('transit');
    const R = this.run; if (!R) return;
    const S = R.stops[R.i]; if (!S) return;
    Markers.add('transit-stop', S.o.x, S.o.z, 0x58ade4, 2.2, 2.6);
    Game.waypoint = { x: S.o.x, z: S.o.z, name: `Bay Transit: stop ${R.i + 1} of ${R.stops.length}`, transit: true };
  },
  // ---------- every frame ----------
  update(dt) {
    const R = this.run;
    if (!R || Game.state !== 'play') return;
    const v = R.v;
    if (v.removed || v.dead || Player.vehicle !== v) { if (!R.leftT) R.leftT = Game.time; if (Game.time - R.leftT > 20 || v.dead || v.removed) this.end('You left the bus: the route\'s off'); return; }
    R.leftT = 0;
    if (Police.heatLevel > 0) { this.end('The police are after you: Bay Transit has pulled you off the route'); return; }
    const S = R.stops[R.i], o = S.o, sp = v.speed;
    // the next stop's riders, out at the bench as you come up
    if (!S.spawned && d2(v.x, v.z, o.x, o.z) < 140 * 140) this.spawnWaiting(S);
    // how you drive (only while moving: the doors shut)
    if (!R.doors) this.comfort(R, v, dt);
    // pulled in at the stop: lined up with the curb, the front door by the bench, stopped
    const fx = Math.sin(v.h), fz = Math.cos(v.h), [door0, door1] = this.ends(o), dx = door1[0] - door0[0], dz = door1[1] - door0[1];
    const [fdx, fdz] = this.frontDoor(v), lat = o.ns ? Math.abs(v.x - o.st.A[0] * P) : Math.abs(v.z - o.st.A[1] * P);
    const at = fx * dx + fz * dz > 0.9 && lat > 1.8 && lat < HR - 0.6 && d2(fdx, fdz, o.x, o.z) < TRANSIT.door * TRANSIT.door;
    if (!R.doors && at && sp < 0.4) this.openDoors(R, S, v);
    if (R.doors) this.dwell(R, S, v, dt);
    const due = Math.round(S.due - Game.time);
    HUD.mission(`Bay Transit · Route ${R.n}`, `Stop ${R.i + 1} of ${R.stops.length} · ${due >= 0 ? `due in ${due} s` : `${-due} s late`} · ${R.aboard} aboard · ${fmtMoney(R.fares)} · ride ★ ${Math.max(1, Math.round(R.score))}`);
  },
  frontDoor(v) { return v.local(-(v.t.Wd / 2 + 0.6), v.t.L / 2 - 1.4); },
  backDoor(v) { return v.local(-(v.t.Wd / 2 + 0.6), -0.6); },
  spawnWaiting(S) {
    S.spawned = true;
    const o = S.o, n = 1 + Math.floor(Math.random() * 4);
    for (let k = 0; k < n; k++) {
      const a = o.s.rot + Math.PI / 2, off = (k - (n - 1) / 2) * 0.9, x = o.x + Math.sin(a) * off + Math.sin(o.s.rot) * 0.9, z = o.z + Math.cos(a) * off + Math.cos(o.s.rot) * 0.9;
      const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'transit', noMind: true, force: true, h: o.s.rot });
      if (!p) continue;
      p.standH = o.s.rot; p.wantH = p.standH; p.curious = false;
      S.wait.push(p);
    }
  },
  openDoors(R, S, v) {
    R.doors = 1; R.doorT = 0;
    Audio.door && Audio.door(true, v.x, v.z);
    // off at the back: some of whoever's aboard
    const off = R.i === R.stops.length - 1 ? R.aboard : Math.floor(Math.random() * (R.aboard + 1));
    R.aboard -= off;
    for (let k = 0; k < off; k++) {
      const [bx, bz] = this.backDoor(v), a = rand(0, TAU);
      const p = Peds.spawnAt(bx + Math.cos(a) * 0.3, bz + Math.sin(a) * 0.3, { state: 'goto', force: true, h: v.h - Math.PI / 2 });
      if (p) p.target = { x: S.o.x + rand(-6, 6), z: S.o.z + rand(-6, 6), then: 'walk' };
    }
    // on at the front: whoever's waiting
    for (const p of S.wait) if (!p.removed && !p.dead) { p.state = 'goto'; p.target = { x: 0, z: 0, then: 'stand' }; }
    S.late = Game.time - S.due;
  },
  dwell(R, S, v, dt) {
    R.doorT += dt;
    const [fx, fz] = this.frontDoor(v);
    for (const p of S.wait) {
      if (p.removed || p.dead) continue;
      if (p.state === 'goto' && p.target) { p.target.x = fx; p.target.z = fz; }
      if (d2(p.x, p.z, fx, fz) < 1.1 * 1.1 || (p.state === 'goto' && R.doorT > 14)) {
        p.remove(); R.aboard++; R.riders++; R.fares += TRANSIT.fare;
        if (Math.random() < 0.35) HUD.say('Rider', pick(TRANSIT_SAY.hi), 1.8);
      }
    }
    S.wait = S.wait.filter(p => !p.removed && !p.dead);
    // everyone on (or a moment longer): the doors shut, on to the next
    if (R.doorT > TRANSIT.dwell && !S.wait.length) {
      R.doors = 0; S.done = true;
      const late = S.late;
      if (late > -TRANSIT.early && late < TRANSIT.late) R.onTime++;
      HUD.toast(late < -TRANSIT.early ? `Stop ${R.i + 1}: early by ${Math.round(-late)} s` : late > TRANSIT.late ? `Stop ${R.i + 1}: late by ${Math.round(late)} s` : `Stop ${R.i + 1}: on time`);
      R.i++;
      if (R.i >= R.stops.length) { this.finish(); return; }
      this.mark();
    }
  },
  // the ride: hard braking, flying round corners, crashes
  comfort(R, v, dt) {
    const sp = v.speed, acc = (sp - R.lastSp) / Math.max(dt, 1e-3); R.lastSp = sp;
    const hit = R.hp - v.health; R.hp = v.health;
    if (hit >= 8) this.ding(R, hit >= 40 ? 1.0 : 0.5, 'crash');
    if (acc < TRANSIT.hard && sp > 2) { R.brakeT += dt; if (R.brakeT > 0.2) { R.brakeT = -2; this.ding(R, 0.3, 'brake'); } } else if (R.brakeT > 0) R.brakeT = 0; else R.brakeT = Math.min(0, R.brakeT + dt);
    const lat = Math.abs(v.w || 0) * sp;
    if (lat > TRANSIT.corner && sp > 4) { R.cornerT += dt; if (R.cornerT > 0.35) { R.cornerT = -2.5; this.ding(R, 0.3, 'corner'); } } else if (R.cornerT > 0) R.cornerT = 0; else R.cornerT = Math.min(0, R.cornerT + dt);
  },
  ding(R, k, kind) {
    R.score = Math.max(0, R.score - k);
    const n = R.notes[kind] = (R.notes[kind] || 0) + 1;
    if (R.aboard > 0 && (n <= 2 || kind === 'crash')) HUD.say('Rider', pick(TRANSIT_SAY[kind]), 2.4);
  },
  finish() {
    const R = this.run, S = this.S();
    const fares = Math.round(R.fares), timely = R.onTime * TRANSIT.onTime, smooth = R.score >= 4.5 ? TRANSIT.smooth : R.score >= 3.5 ? Math.round(TRANSIT.smooth / 2) : 0;
    const pay = fares + timely + smooth;
    Game.addCash(pay); Audio.cash && Audio.cash();
    S.routes++; S.riders += R.riders; S.earned += pay; S.best = Math.max(S.best, pay);
    HUD.big('End of the line', `${R.riders} riders · fares ${fmtMoney(fares)} · on time at ${R.onTime} of ${R.stops.length} (+${fmtMoney(timely)}) · ride ★ ${Math.max(1, Math.round(R.score))}${smooth ? ` (+${fmtMoney(smooth)})` : ''} · ${fmtMoney(pay)}`, 'good');
    this.clear();
    return pay;
  },
  end(why) { if (why) HUD.toast(why); this.clear(); },
  clear() {
    const R = this.run;
    if (R) for (const S of R.stops) for (const p of S.wait) if (!p.removed && !p.dead) { p.tag = null; p.state = 'flee'; p.timer = 0.1; p.remove(); }
    this.run = null; HUD.mission(null);
    Markers.remove('transit-stop');
    if (Game.waypoint && Game.waypoint.transit) Game.waypoint = null;
  },
  blips() {
    const R = this.run;
    if (R) return R.stops.slice(R.i).map((S, k) => ({ x: S.o.x, z: S.o.z, glyph: k ? '' : '🚌', color: '#58ade4', small: !!k, target: !k, name: `Bay Transit: stop ${R.i + k + 1}` }));
    const b = this.bus;
    return b && !b.removed && !b.isPlayer && Player.vehicle !== b ? [{ x: b.x, z: b.z, glyph: '🚌', color: '#58ade4', small: true, name: 'Your Bay Transit bus' }] : [];
  },
};
