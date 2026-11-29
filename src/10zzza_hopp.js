// ============================================================
// V202: Hopp, the rideshare app. In any car with a passenger seat, open the phone (I) and go online: requests
// come in (a name, their rating, how far, what it pays), T takes one. Pull up where they're waiting, they get in
// beside you, and it's across town to wherever they're going: no meter, no clock, but they notice how you drive.
// A crash, slamming on the brakes, flying along, getting air: it all costs you stars. A smooth ride gets five and
// a tip. The police after you and they want out (one star, nothing paid). Your rating is the average of your last
// twenty: let it drop under 4.2 and Hopp takes you off the app till tomorrow. Busier and dearer at night and in
// the rain.
// ============================================================
const HOPP = { base: 6, per100: 1.15, waitReq: [6, 16], reqFor: 14, min: 4.2, keep: 20, fast: 31, names: ['Dana', 'Marcus', 'Priya', 'Leon', 'Sofia', 'Tariq', 'Bea', 'Hugo', 'Imani', 'Wes', 'Nadia', 'Cole', 'Yara', 'Ezra', 'Lupe', 'Otis', 'Mei', 'Rafa', 'Jun', 'Greta'] };
const HOPP_SAY = {
  hello: ['Hey! Thanks for picking me up.', 'Hi. You found me.', 'Evening. Long day.', 'Hey, sorry, I was on a call.', 'Oh good, you\'re here.'],
  chat: ['So how long have you been driving for Hopp?', 'Nice car. Is it yours?', 'This city never sleeps, huh.', 'I\'m late for something, but it\'s fine. It\'s fine.', 'Do you get a lot of weird ones?', 'I love this song. Or, I would, if it were on.'],
  crash: ['Whoa! What was that?!', 'Are you okay? Am I okay?', 'Watch where you\'re going!', 'Oh my God.'],
  brake: ['Easy on the brakes!', 'Whoa, okay.', 'I nearly ate the dashboard.'],
  fast: ['Can you slow down a bit?', 'We\'re not in a hurry. Well. Not THAT much.', 'This feels illegal.'],
  air: ['ARE YOU INSANE?!', 'Did we just FLY?', 'I want to live!'],
  bail: ['Are those sirens for US? Let me out. Let me out!', 'Nope. I\'m out. I\'m not doing this.'],
  bye: { 5: ['That was great, thank you!', 'Smoothest ride I\'ve had all week.', 'Five stars, easy.'], 4: ['Thanks.', 'Cheers, have a good one.'], 3: ['...Thanks, I guess.', 'Well, I\'m alive.'], 2: ['Never again.', 'I\'m reporting this.'], 1: ['You should not be driving.', 'I\'m shaking.'] },
};
const Hopp = {
  on: false, req: null, ride: null, reqT: 0, away: 0,
  S() { return Save.d.hopp || (Save.d.hopp = { rides: 0, earned: 0, ratings: [], banDay: -1 }); },
  rating() { const R = this.S().ratings; return R.length ? R.reduce((a, b) => a + b, 0) / R.length : 5; },
  carOk(v) { return !!v && !v.dead && !v.t.moto && !v.t.boat && !v.t.air && !v.t.bus && !v.t.tracked && !v.t.police && !v.policeUnit && !v.t.mil && !v.t.armor && !v.t.extras && !v.t.ems; },
  surge() { const h = Time.hour; return (h >= 22 || h < 4 ? 1.4 : h >= 7 && h < 9 || h >= 17 && h < 19 ? 1.2 : 1) * (Weather.rain > 0.3 ? 1.25 : 1); },
  banned() { return this.S().banDay === (Save.d.day || 0); },
  // ---------- the phone ----------
  phoneRow(D, P, opt) {
    const v = Player.vehicle, heat = Police.heatLevel > 0, busy = !!(Missions.active || Missions.job);
    if (this.on) { opt({ text: 'Hopp: go offline', fn: () => { this.stop('offline'); D.closePhone(); }, dis: !!this.ride }, this.ride ? 'Finish this ride first' : `★ ${this.rating().toFixed(2)} · ${this.S().rides} rides`); return; }
    const why = this.banned() ? 'Off the app till tomorrow' : heat ? 'Not with the police after you' : busy ? 'You\'re busy' : !this.carOk(v) ? 'In a car, with a seat beside you' : `★ ${this.rating().toFixed(2)} · ${this.S().rides} rides`;
    opt({ text: 'Hopp: drive (go online)', fn: () => { this.start(); D.closePhone(); }, dis: this.banned() || heat || busy || !this.carOk(v) }, why);
  },
  start() {
    if (this.on || !this.carOk(Player.vehicle) || this.banned()) return;
    this.on = true; this.reqT = rand(HOPP.waitReq[0], HOPP.waitReq[1]) * 0.6; this.away = 0;
    HUD.mission('Hopp', `★ ${this.rating().toFixed(2)}`); HUD.objective('Online: waiting for a request…');
    HUD.toast(`Hopp: you're online${this.surge() > 1 ? ` · busy, fares ×${this.surge().toFixed(1)}` : ''}`);
  },
  stop(why) {
    if (!this.on) return;
    const R = this.ride;
    if (R) this.endRide(why === 'bail' ? 'bail' : 'dumped');
    this.on = false; this.req = null;
    Markers.clearPrefix('hopp');
    if (Game.waypoint && Game.waypoint.hopp) Game.waypoint = null;
    if (!Missions.active && !Missions.job) { HUD.mission(null); HUD.objective(''); }
    if (why && why !== 'quiet') HUD.toast(why === 'offline' ? `Hopp: offline · ${fmtMoney(this.S().earned)} earned all told` : why);
  },
  // ---------- requests ----------
  newReq() {
    const P = Player, v = P.vehicle;
    const p = Missions.ringPointAround(v.x, v.z, 90, 260);
    if (!p || !p.b) return;
    const d = Math.hypot(p.x - v.x, p.z - v.z);
    const q = Missions.ringPointAround(p.x, p.z, 380, 1000);
    if (!q || !q.b) return;
    const dist = Math.abs(q.x - p.x) + Math.abs(q.z - p.z), fare = Math.round((HOPP.base + dist / 100 * HOPP.per100) * this.surge());
    this.req = { x: p.x, z: p.z, dest: { x: q.x, z: q.z }, dist, fare, name: pick(HOPP.names), stars: +rand(4.55, 5).toFixed(2), t: HOPP.reqFor, away: d };
    Audio.ui && Audio.ui();
    HUD.toast(`Hopp request: ${this.req.name} ★${this.req.stars.toFixed(1)} · ${Units.short(d)} away · ${fmtMoney(fare)}`);
  },
  prompt(key) {
    if (!this.on) return null;
    if (this.req) return `${key('T')} Hopp: take ${this.req.name}'s ride (${fmtMoney(this.req.fare)}, ${Units.short(this.req.dist)})`;
    return null;
  },
  tryT() {
    if (!this.on || !this.req || this.ride) return false;
    this.accept();
    return true;
  },
  accept() {
    const r = this.req, P = Player;
    this.req = null;
    const look = fillLook({ phone: true, wealth: rand(0, 1) < 0.3 ? 2 : 1 });
    const p = Peds.spawnAt(r.x, r.z, { state: 'wait', tag: 'hopp', look, noMind: true, force: true });
    if (!p) return;
    p.timer = 1e9;
    this.ride = { r, p, look, stage: 'pickup', score: 5, t: 0, notes: {}, hp: P.vehicle.health, v: P.vehicle, lastSp: P.vehicle.speed, chat: rand(14, 26), airT: 0, fastT: 0, brakeT: 0 };
    Markers.add('hopp-pick', r.x, r.z, 0xff4fa3, 2.6, 2.6);
    Game.waypoint = { x: r.x, z: r.z, name: r.name, hopp: true };
    HUD.objective(`Pick up ${r.name}.`);
    HUD.toast(`Hopp: ${r.name} is waiting, it's on your map`);
  },
  // ---------- the ride ----------
  update(dt) {
    if (!this.on) return;
    const P = Player, v = P.vehicle, R = this.ride;
    // (out of the car: a little while, then you're offline; with them in it, they're not impressed)
    if (!v || v.dead || (R && R.stage === 'ride' && v !== R.v)) {
      this.away += dt;
      if (this.away > (R && R.stage === 'ride' ? 6 : 15) || (v && v.dead)) this.stop('Hopp: you went offline');
      return;
    }
    if (!this.carOk(v)) { this.stop('Hopp: not in that'); return; }
    this.away = 0;
    if (Missions.active) { this.stop('quiet'); return; }
    // the police after you
    if (Police.heatLevel > 0) {
      if (R && R.stage === 'ride') { this.endRide('bail'); return; }
      if (R) { this.cancelPickup('Hopp: the rider cancelled'); }
      this.req = null;
      HUD.objective('Online: no requests while the police are after you');
      return;
    }
    if (!R) {
      if (this.req) { this.req.t -= dt; if (this.req.t <= 0) { HUD.toast(`Hopp: ${this.req.name}'s ride went to another driver`); this.req = null; this.reqT = rand(HOPP.waitReq[0], HOPP.waitReq[1]); } else HUD.objective(`Request: ${this.req.name} ★${this.req.stars.toFixed(1)} · ${Units.short(this.req.dist)} · ${fmtMoney(this.req.fare)} · T to take it`); }
      else { this.reqT -= dt * (this.surge() > 1 ? 1.4 : 1); HUD.objective('Online: waiting for a request…'); if (this.reqT <= 0) { this.reqT = rand(HOPP.waitReq[0], HOPP.waitReq[1]); this.newReq(); } }
      return;
    }
    const p = R.p;
    if (R.stage === 'pickup') {
      if (!p || p.removed || p.dead || p.rag) { this.cancelPickup('Hopp: the rider cancelled'); return; }
      HUD.objective(`Pick up ${R.r.name}.`);
      if (p.state === 'wait' && d2(v.x, v.z, p.x, p.z) < 11 * 11 && v.speed < 2.5) { p.state = 'goto'; p.target = { x: v.x, z: v.z, then: 'wait', run: false }; }
      if (p.state === 'goto' && p.target) {
        const [dx, dz] = doorSpot(v, -1); p.target.x = dx; p.target.z = dz;
        if (d2(v.x, v.z, p.x, p.z) > 16 * 16) { p.state = 'wait'; p.target = null; }
        else if (d2(p.x, p.z, dx, dz) < 1.2 * 1.2 || d2(p.x, p.z, v.x, v.z) < (v.radius + 0.5) ** 2) this.board(v);
      }
      return;
    }
    // riding: how you drive
    R.t += dt;
    const sp = v.speed, acc = (sp - R.lastSp) / Math.max(dt, 1e-3); R.lastSp = sp;
    const hit = R.hp - v.health; R.hp = v.health;
    if (hit >= 8) this.ding(hit >= 60 ? 1.2 : hit >= 25 ? 0.8 : 0.4, 'crash');
    if (acc < -8.5 && sp > 2) { R.brakeT += dt; if (R.brakeT > 0.15) { R.brakeT = -1.5; this.ding(0.25, 'brake'); } } else if (R.brakeT > 0) R.brakeT = 0; else R.brakeT = Math.min(0, R.brakeT + dt);
    if (sp > HOPP.fast) { R.fastT += dt; if (R.fastT > 3.5) { R.fastT = 0; this.ding(0.3, 'fast'); } } else R.fastT = Math.max(0, R.fastT - dt * 0.5);
    if (!v.onGround) { R.airT += dt; if (R.airT > 0.6 && !R.airDone) { R.airDone = true; this.ding(1.0, 'air'); } } else { R.airT = 0; R.airDone = false; }
    R.chat -= dt;
    if (R.chat <= 0) { R.chat = rand(30, 55); if (R.score >= 4) HUD.say(R.r.name, pick(HOPP_SAY.chat), 3.5); }
    HUD.mission('Hopp', `${R.r.name} · ride ★ ${Math.max(1, Math.round(R.score))}`);
    HUD.objective(`Take ${R.r.name} to the marker.`);
    if (d2(v.x, v.z, R.r.dest.x, R.r.dest.z) < 9 * 9 && sp < 2.5) this.endRide('done');
  },
  ding(k, kind) {
    const R = this.ride; R.score -= k;
    const n = R.notes[kind] = (R.notes[kind] || 0) + 1;
    if (n <= 2 || kind === 'crash' || kind === 'air') HUD.say(R.r.name, pick(HOPP_SAY[kind]), 2.6);
  },
  board(v) {
    const R = this.ride, p = R.p;
    v.setPassenger(R.look); Audio.door(false, v.x, v.z);
    p.remove(); R.p = null;
    R.stage = 'ride'; R.v = v; R.hp = v.health; R.lastSp = v.speed; R.t = 0;
    // (how long it should take, about: quicker than that and it counts for you)
    R.par = R.r.dist / 10.5 + 20;
    Markers.remove('hopp-pick'); Markers.add('hopp-drop', R.r.dest.x, R.r.dest.z, 0xff4fa3, 3.2, 3);
    Game.waypoint = { x: R.r.dest.x, z: R.r.dest.z, name: `${R.r.name}'s stop`, hopp: true };
    HUD.say(R.r.name, pick(HOPP_SAY.hello), 3);
  },
  cancelPickup(msg) {
    const R = this.ride; this.ride = null;
    if (R && R.p && !R.p.removed) { R.p.tag = null; R.p.state = 'idle'; R.p.timer = 2; R.p.attachToRing && R.p.attachToRing(); }
    Markers.clearPrefix('hopp');
    if (Game.waypoint && Game.waypoint.hopp) Game.waypoint = null;
    this.reqT = rand(HOPP.waitReq[0], HOPP.waitReq[1]);
    if (msg) HUD.toast(msg);
  },
  endRide(how) {
    const R = this.ride, S = this.S(), v = R.v;
    this.ride = null; this.reqT = rand(HOPP.waitReq[0], HOPP.waitReq[1]);
    Markers.clearPrefix('hopp');
    if (Game.waypoint && Game.waypoint.hopp) Game.waypoint = null;
    if (R.stage === 'pickup') { if (R.p && !R.p.removed) R.p.remove(); return; }
    let stars, pay = 0, tip = 0;
    if (how === 'done') {
      if (R.t < R.par) R.score += 0.25;
      stars = clamp(Math.round(R.score), 1, 5);
      pay = R.r.fare;
      tip = stars >= 5 ? Math.round(pay * rand(0.15, 0.3)) : stars === 4 ? Math.round(pay * rand(0, 0.1)) : 0;
      Game.addCash(pay + tip); S.earned += pay + tip; S.rides++; Audio.cash && Audio.cash();
      HUD.say(R.r.name, pick(HOPP_SAY.bye[stars]), 3);
      HUD.toast(`Hopp: ${R.r.name} rated you ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)} · ${fmtMoney(pay)}${tip ? ` + ${fmtMoney(tip)} tip` : ''}`, 'money');
    } else {
      stars = 1;
      HUD.say(R.r.name, pick(how === 'bail' ? HOPP_SAY.bail : HOPP_SAY.bye[1]), 3);
      HUD.toast(`Hopp: ${R.r.name} got out and rated you ★☆☆☆☆ · nothing paid`);
    }
    S.ratings.push(stars); if (S.ratings.length > HOPP.keep) S.ratings.shift();
    this.lastStars = stars;
    // out they get (and off they go)
    if (v && !v.removed) { const look = v.clearPassenger() || R.look; if (v.speed < 4) Peds.fromCar(v, -1, look, how === 'done' ? 'walk' : 'flee'); }
    if (this.on) HUD.mission('Hopp', `★ ${this.rating().toFixed(2)}`);
    // (too low, and the app takes you off it)
    if (S.ratings.length >= 5 && this.rating() < HOPP.min) { S.banDay = Save.d.day || 0; this.on && this.stop(`Hopp: your rating's down to ${this.rating().toFixed(2)}. You're off the app till tomorrow.`); }
  },
  blips() {
    const R = this.ride, q = this.req, out = [];
    if (q) out.push({ x: q.x, z: q.z, glyph: '●', color: '#ff4fa3', small: true, name: `Hopp request: ${q.name}`, desc: `${fmtMoney(q.fare)} · T to take it` });
    if (R && R.stage === 'pickup') out.push({ x: R.r.x, z: R.r.z, glyph: '●', color: '#ff4fa3', name: `${R.r.name}, waiting`, desc: 'Your Hopp pickup' });
    if (R && R.stage === 'ride') out.push({ x: R.r.dest.x, z: R.r.dest.z, glyph: '⚑', color: '#ff4fa3', name: `${R.r.name}'s stop`, desc: 'Drop them off here' });
    return out;
  },
};
