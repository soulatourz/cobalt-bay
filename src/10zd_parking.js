// ============================================================
// Parking. Where you leave a car matters, the way it does in a real city. Along the curb is fine; by a meter in
// the Old Quarter and downtown it's $2 an hour, eight till eight, Monday to Saturday (walk up to the meter and
// press E to feed it); and some places are towaway zones: in front of a hydrant, at a bus stop, by a corner,
// across a driveway, up on the sidewalk, or just left out in the traffic lane. Leave it there and a parking
// officer walks up and writes you a ticket (it's under the wiper when you get back, and it comes out of your
// account); leave it long enough in a towaway zone and the tow truck comes for it (10ze_tow.js). Lots, drives,
// yards and anywhere off the street, nobody minds.
// ============================================================
const PARKING = {
  rate: 2, feedHours: 2, hours: [8, 20],
  // the fine and what it's for, by zone; tow: a towaway zone; t: seconds after you've gone before the ticket
  // (and the tow truck's called)
  zones: {
    meter: { fine: 45, why: 'an expired meter', t: [75, 115] },
    hydrant: { fine: 90, why: 'parking at a hydrant', t: [45, 75], tow: [150, 210] },
    bus: { fine: 110, why: 'parking in a bus stop', t: [45, 75], tow: [150, 210] },
    corner: { fine: 65, why: 'parking too close to a corner', t: [50, 80], tow: [170, 230] },
    driveway: { fine: 80, why: 'blocking a driveway', t: [45, 75], tow: [150, 210] },
    sidewalk: { fine: 75, why: 'parking on the sidewalk', t: [40, 70], tow: [140, 200] },
    lane: { fine: 120, why: 'double parking', t: [30, 50], tow: [95, 135] },
  },
};
const Parking = {
  left: null, last: null, scanT: 0, officers: [],
  // ---------- the city's own parking ----------
  // nobody in town parks at a hydrant or in a bus stop: those curb spaces stay empty (the gap you'd find there)
  layout() {
    for (let i = City.parking.length - 1; i >= 0; i--) {
      const s = City.parking[i];
      if (s.kind !== 'curb') continue;
      const z = this.zoneAt(s.x, s.z, s.h);
      if (z && PARKING.zones[z] && PARKING.zones[z].tow) City.parking.splice(i, 1);
    }
    this.grid = null;
  },
  // ---------- where a car is ----------
  // the zone at a car's middle: null (off the street, or anywhere nobody minds), 'curb' (free), 'meter', or one of
  // the towaway zones
  zoneAt(x, z, h, v) {
    if (!landAt(x, z)) return null;
    // (V66: up on the Bay Loop or one of its ramps, or at a ramp's foot where its traffic comes down onto the cross
    // street: nobody tickets a car there, and no tow truck could reach one up on the deck)
    if ((v && v.onDeck) || this.rampFoot(x, z)) return null;
    if (typeof stationDriveAt === 'function' && stationDriveAt(x, z)) return 'driveway';
    const i = Math.round(x / P), j = Math.round(z / P), dx = x - i * P, dz = z - j * P;
    const onR = onRoad(x, z);
    if (!onR) {
      // up on the sidewalk (the ring inside each block's curb)
      const lx = x - Math.floor(x / P) * P, lz = z - Math.floor(z / P) * P;
      const sideX = (lx >= HR && lx < HR + SW) || (lx > P - HR - SW && lx <= P - HR), sideZ = (lz >= HR && lz < HR + SW) || (lz > P - HR - SW && lz <= P - HR);
      if ((sideX || sideZ) && x > 0 && z > 0 && x < W && z < H && !this.offStreet(x, z)) return 'sidewalk';
      return null;
    }
    // which road it's on: north-south (along z) or east-west
    const ns = Math.abs(dx) < HR && !(Math.abs(dz) < HR && Math.abs(dz) < Math.abs(dx));
    const across = ns ? dx : dz, along = ns ? dz : dx;
    // in the intersection itself, or close by it
    if (Math.abs(dx) < HR && Math.abs(dz) < HR) return 'corner';
    // at the curb: in the outside 2.4 m of the road, lined up with it
    const atCurb = Math.abs(across) > HR - 2.5 && Math.abs(Math.sin(ns ? h : h - Math.PI / 2)) < 0.42;
    if (!atCurb) return 'lane';
    if (Math.abs(along) < HR + 8) return 'corner';
    // the curb's things: a hydrant, a bus stop's bench, a meter (on this side of the road)
    const side = Math.sign(across), cx = ns ? i * P + side * (HR + 1.2) : x, cz = ns ? z : j * P + side * (HR + 1.2);
    let meter = false;
    for (const s of this.curbThings(cx, cz)) {
      const d = Math.hypot(s.x - cx, s.z - cz);
      if (s.kind === 'hydrant' && d < 5) return 'hydrant';
      if (s.kind === 'bench' && d < 9 && this.facesStreet(s, ns, side)) return 'bus';
      if (s.kind === 'meter' && d < 7) meter = true;
    }
    return meter ? 'meter' : 'curb';
  },
  // within 10 m of the foot of one of the Bay Loop's sixteen ramps (V66)
  rampFoot(x, z) {
    if (typeof BayLoop === 'undefined' || !BayLoop.ready) return false;
    for (const rp of BayLoop.ramps) { const f = BayLoop.icPt(rp.ic, rp.aFoot, rp.side * BAYLOOP.ramp.n); if (d2(x, z, f.x, f.z) < 100) return true; }
    return false;
  },
  // the city's parking spaces within r of (x, z), in City.parking's own order (so whoever goes through them finds the
  // same one first as when they went through the whole list). The spaces are listed by 80 m cell, made the first
  // time and again whenever the list changes (they don't move), so only the cells round the point are looked at
  // instead of every space in the city: the cars parking (Traffic, CityLife.tryPark) and the driver (Staff).
  near(x, z, r, out = []) {
    out.length = 0;
    const L = City.parking, C = 80, idx = this._ni || (this._ni = []), r2 = r * r;
    if (this._pl !== L || this._pn !== L.length) {
      this._pl = L; this._pn = L.length; const M = this._pc = new Map();
      L.forEach((s, n) => { const k = Math.floor(s.x / C) * 65536 + Math.floor(s.z / C); let a = M.get(k); if (!a) M.set(k, a = []); a.push(n); });
    }
    idx.length = 0;
    for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) {
      const a = this._pc.get(i * 65536 + j);
      if (a) for (const n of a) if (d2(x, z, L[n].x, L[n].z) < r2) idx.push(n);
    }
    if (idx.length > 1) idx.sort((p, q) => p - q);
    for (const n of idx) out.push(L[n]);
    return out;
  },
  // the street furniture near a point on the sidewalk (from a grid built once)
  curbThings(x, z) {
    if (!this.grid) {
      this.grid = new Map();
      for (const s of City.small) {
        if (s.kind !== 'hydrant' && s.kind !== 'bench' && s.kind !== 'meter') continue;
        const k = Math.floor(s.x / 20) + ',' + Math.floor(s.z / 20);
        (this.grid.get(k) || this.grid.set(k, []).get(k)).push(s);
      }
    }
    const out = [], gx = Math.floor(x / 20), gz = Math.floor(z / 20);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of this.grid.get((gx + a) + ',' + (gz + b)) || []) if (s.alive !== false) out.push(s);
    return out;
  },
  // a bench facing the street from this side (a bus stop), not one back in a plaza
  facesStreet(s, ns, side) { const fx = Math.sin(s.rot), fz = Math.cos(s.rot); return ns ? -side * fx > 0.7 : -side * fz > 0.7; },
  // driveways and forecourts, the estate, the dealer's lot: off the street
  offStreet(x, z) {
    if (typeof EST !== 'undefined' && EST.cx !== undefined && d2(x, z, EST.cx, EST.cz) < 70 * 70) return true;
    for (const st of City.stations || []) if (x > st.x0 - SW && x < st.x1 + SW && z > st.z0 && z < st.z1) return true;
    return false;
  },
  // the meters: $2 an hour, eight till eight, not on Sundays
  metered() { const h = Time.hour; return h >= PARKING.hours[0] && h < PARKING.hours[1] && Time.weekday() !== 'Sunday'; },
  hours() { return (Save.d.day || 0) * 24 + Time.hour; },
  // ---------- every frame ----------
  update(dt) {
    const P0 = Player;
    // in a car: nothing's pending (that's the one you left next)
    if (P0.vehicle) { this.last = P0.vehicle; if (this.left) this.back(); }
    // stopped a while somewhere: what kind of place it is (as good as the sign by the curb)
    const pv = P0.vehicle;
    if (pv && pv.speed < 0.5 && !pv.t.boat && !pv.t.air) { this.stopT = (this.stopT || 0) + dt; if ((this.zoneT = (this.zoneT || 0) - dt) <= 0) { this.zoneT = 0.5; this.carZone = this.zoneAt(pv.cx, pv.cz, pv.h, pv); } }
    else { this.stopT = 0; this.carZone = null; }
    let v = this.last;
    if (v && (v.removed || v.dead)) { this.last = v = null; if (this.left && !this.left.towing) this.back(); }
    // walked away from it: the clock starts (where is it?)
    if (v && !P0.vehicle && !this.left && !v.towed && v.speed < 0.5 && (d2(v.cx, v.cz, P0.x, P0.z) > 8 * 8 || Interiors.inside)) this.leave(v);
    const L = this.left;
    if (L) this.tick(L, dt);
    // a ticket under the wiper: found when you get back to it
    if (v && v.tickets && v.tickets.length && (P0.vehicle === v || d2(v.cx, v.cz, P0.x, P0.z) < 3.2 * 3.2)) this.found(v);
    this.officerTick(dt);
  },
  leave(v) {
    // (a job's car, a test drive, a boat or a plane: nobody tickets those)
    const exempt = v.missionCar || v.evCar || v.testDrive || v.t.boat || v.t.air || v.policeUnit;
    const zone = exempt ? null : this.zoneAt(v.cx, v.cz, v.h, v);
    const Z = PARKING.zones[zone];
    this.left = { v, zone, t: 0, ticketAt: Z ? rand(Z.t[0], Z.t[1]) : Infinity, towAt: Z && Z.tow ? rand(Z.tow[0], Z.tow[1]) : Infinity, ticketed: 0 };
    if (Z && zone !== 'meter') HUD.hint('towzone', 'That\'s a towaway zone. Leave a car at a hydrant, a bus stop, a corner, across a driveway, on the sidewalk or out in the lane and you\'ll get a ticket, and then a tow.');
    if (zone === 'meter' && this.metered()) HUD.hint('meter', 'Metered parking: $2 an hour, eight till eight. Walk up to the meter and press E to feed it, or there\'ll be a ticket.');
  },
  back() { this.left = null; },
  tick(L, dt) {
    const v = L.v;
    L.t += dt;
    // a meter: only while it's charging, and not with time on it
    if (L.zone === 'meter' && (!this.metered() || (v.meterTill || 0) > this.hours())) { L.ticketAt = Math.max(L.ticketAt, L.t + rand(20, 40)); return; }
    if (L.t >= L.ticketAt && !L.writing) {
      if (L.ticketed >= (L.zone === 'meter' ? 2 : 1)) L.ticketAt = Infinity;
      else this.ticketCar(L);
    }
    if (L.t >= L.towAt && !L.towCalled && typeof Tow !== 'undefined') { L.towCalled = true; Tow.call(v, L); }
  },
  // the ticket: an officer walks up and writes it if you're anywhere near (otherwise it's just there when you get back)
  ticketCar(L) {
    const v = L.v, Z = PARKING.zones[L.zone];
    const put = () => {
      L.writing = false; L.ticketed++;
      L.ticketAt = L.zone === 'meter' ? L.t + rand(200, 280) : Infinity;
      this.addTicket(v, Z.fine, Z.why);
    };
    if (d2(v.cx, v.cz, Player.x, Player.z) < 140 * 140 && !Interiors.inside) {
      const o = this.sendOfficer(v, put);
      if (o) { L.writing = true; return; }
    }
    put();
  },
  addTicket(v, fine, why) {
    (v.tickets || (v.tickets = [])).push({ fine, why });
    Save.d.stats.parkingTickets = (Save.d.stats.parkingTickets || 0) + 1;
    this.showTicket(v, true);
  },
  // the paper under the wiper, on the driver's side of the windscreen
  showTicket(v, on) {
    if (!on) { if (v.ticketMesh) v.ticketMesh.visible = false; return; }
    if (!v.ticketMesh) {
      const D = CAR_DESIGNS[v.t.style], top = v.model.top;
      if (!D || !D.win || !D.win.ws || !top) return;
      const u = D.win.ws[1] - 0.012, f = clamp(u, 0, 1) * 24, k = Math.min(23, Math.floor(f)), y = lerp(top[k], top[k + 1], f - k);
      const u2 = u - 0.04, f2 = clamp(u2, 0, 1) * 24, k2 = Math.min(23, Math.floor(f2)), y2 = lerp(top[k2], top[k2 + 1], f2 - k2);
      const slope = Math.atan2(y2 - y, 0.04 * v.t.L);
      const m = new THREE.Mesh(this.ticketGeo || (this.ticketGeo = new THREE.BoxGeometry(0.11, 0.004, 0.19)), this.ticketMat || (this.ticketMat = new THREE.MeshStandardMaterial({ color: 0xf6f3e6, roughness: 0.8 })));
      m.position.set(v.t.Wd * 0.18, y + 0.02, (u - 0.5) * v.t.L - 0.07);
      m.rotation.set(slope, 0.08, 0);
      v.body.add(m);
      v.ticketMesh = m;
    }
    v.ticketMesh.visible = true;
  },
  // back at the car with tickets on it: paid out of the account
  found(v) {
    const T = v.tickets; v.tickets = null;
    this.showTicket(v, false);
    const sum = T.reduce((a, t) => a + t.fine, 0);
    Money.take(sum);
    Save.d.stats.fines = (Save.d.stats.fines || 0) + sum;
    HUD.toast(T.length > 1 ? `${T.length} parking tickets under the wiper: ${fmtMoney(sum)}. Paid from your account.` : `A parking ticket under the wiper: ${fmtMoney(sum)} for ${T[0].why}. Paid from your account.`);
    Audio.dry && Audio.dry();
  },
  // ---------- the meters ----------
  // the nearest meter within reach, and the car of yours it's for
  meterNear() {
    const P0 = Player; if (P0.vehicle || P0.state !== 'foot') return null;
    let best = null, bd = 1.3 * 1.3;
    for (const s of this.curbThings(P0.x, P0.z)) if (s.kind === 'meter') { const d = d2(s.x, s.z, P0.x, P0.z); if (d < bd) { bd = d; best = s; } }
    if (!best) return null;
    // (your car, parked at a meter close by)
    const c = this.last, v = c && !c.removed && !c.dead && !Player.vehicle && d2(c.cx, c.cz, best.x, best.z) < 10 * 10 && this.zoneAt(c.cx, c.cz, c.h) === 'meter' ? c : null;
    return { s: best, v };
  },
  // (in the car, stopped: no parking here, or a meter; not at the lights, out in the lane or by a corner)
  carPrompt() {
    const z = this.carZone;
    if (!z || this.stopT < 2 || z === 'lane' || z === 'corner' || z === 'curb') return null;
    if (z === 'meter') return this.metered() ? `Metered parking: ${fmtMoney(PARKING.rate)} an hour till eight` : null;
    return { hydrant: 'No parking at the hydrant (towaway zone)', bus: 'No parking in the bus stop (towaway zone)', driveway: 'Don\'t block the driveway (towaway zone)', sidewalk: 'No parking on the sidewalk (towaway zone)' }[z] || null;
  },
  prompt(key) {
    const m = this.meterNear(); if (!m) return null;
    if (!this.metered()) return 'Parking meter: free till eight in the morning';
    if (!m.v) return `Parking meter: ${fmtMoney(PARKING.rate)} an hour, eight till eight`;
    const left = m.v ? (m.v.meterTill || 0) - this.hours() : 0;
    return `${key('E')} Feed the meter · ${fmtMoney(PARKING.rate * PARKING.feedHours)} for ${PARKING.feedHours} hours${left > 0 ? ` (${Math.round(left * 60)} min left)` : ''}`;
  },
  interact() {
    const m = this.meterNear(); if (!m || !this.metered() || !m.v) return false;
    const n = PARKING.rate * PARKING.feedHours;
    if (!Money.pay(n, true) && !Money.pay(n)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    m.v.meterTill = Math.max(m.v.meterTill || 0, this.hours()) + PARKING.feedHours;
    if (this.left) this.left.ticketAt = Math.max(this.left.ticketAt, this.left.t + 30);
    HUD.toast(`Paid ${fmtMoney(n)}: ${PARKING.feedHours} hours on the meter`);
    return true;
  },
  // ---------- the parking officers ----------
  // (a light shirt and dark trousers under a hi-vis jacket, the cap, the handheld)
  officerLook() { return fillLook({ shirt: '#a8bdd0', pants: '#1f2a3c', jacket: true, jacketCol: '#c9e03a', hat: 'cap', hatCol: '#1f2a3c', phone: true, carry: null, pattern: 0, collar: true, shoe: 'dress', wealth: 1, backpack: false }); },
  // one walks up from out of sight along the sidewalk, stands at the driver's window writing, and walks on
  sendOfficer(v, done) {
    // (from the sidewalk side, if the car's at the curb: out of the traffic)
    let [wx, wz] = v.local(v.t.Wd / 2 + 0.75, v.t.L * 0.12);
    const [ux, uz] = v.local(-(v.t.Wd / 2 + 0.75), v.t.L * 0.12);
    if (onRoad(wx, wz) && !onRoad(ux, uz)) { wx = ux; wz = uz; }
    // somewhere out of view 22-40 m along the sidewalk (either way), so it's a straight walk up to the car; failing
    // that, anywhere off the road round about
    let start = null;
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    for (let k = 0; k < 36 && !start; k++) {
      const r = rand(22, 40), along = k < 18, a = rand(0, TAU), sg = Math.random() < 0.5 ? 1 : -1;
      const x = along ? wx + fx * r * sg : wx + Math.sin(a) * r, z = along ? wz + fz * r * sg : wz + Math.cos(a) * r;
      if (onRoad(x, z) || !pointFree(x, z, 0.4)) continue;
      if (Traffic.visible(x, z, 0.3) && lineOfSight(camera.position.x, camera.position.z, x, z)) continue;
      if (along && raycastStatic(x, CURB + 1, z, wx, CURB + 1, wz) < 0.98) continue;
      start = { x, z };
    }
    if (!start) return null;
    const p = Peds.spawnAt(start.x, start.z, { look: this.officerLook(), state: 'goto', tag: 'parking', noMind: true });
    p.target = { x: wx, z: wz, then: 'stand' }; p.speed = 1.25; p.timer = 1e9; p.phoneMode = 'none'; p.phoneT = 1e9;
    const O = { p, v, done, ph: 'walk', t: 0, wx, wz };
    this.officers.push(O);
    return O;
  },
  officerTick(dt) {
    for (const O of [...this.officers]) {
      const p = O.p;
      O.t += dt;
      const gone = p.removed || p.dead || p.rag || p.state === 'flee' || p.state === 'fight';
      if (gone || O.v.removed) {
        if (O.ph !== 'off' && O.ph !== 'done') O.done();
        if (!p.removed && !p.dead && p.tag === 'parking') p.tag = null;
        this.officers.splice(this.officers.indexOf(O), 1); continue;
      }
      if (O.ph === 'walk') {
        // (can't get there: near enough)
        if (p.state === 'stand' || Math.hypot(p.x - O.wx, p.z - O.wz) < 0.5 || O.t > 40) {
          O.ph = 'write'; O.t = 0; p.state = 'idle'; p.timer = 1e9;
          p.wantH = p.standH = Math.atan2(O.v.cx - p.x, O.v.cz - p.z);
          p.phoneMode = 'text'; p.phoneT = 1e9;
          if (Brain.bark && Math.random() < 0.5) Brain.bark(p, pick(['Mm-hm.', 'Every time.', 'Plate number...']), 1.6);
        }
      } else if (O.ph === 'write') {
        p.wantH = Math.atan2(O.v.cx - p.x, O.v.cz - p.z);
        if (O.t > 4.2) {
          O.ph = 'off'; O.done();
          p.phoneMode = 'none';
          // and off along the sidewalk
          const a = O.v.h + (Math.random() < 0.5 ? 0 : Math.PI), x = p.x + Math.sin(a) * 60, z = p.z + Math.cos(a) * 60;
          p.state = 'goto'; p.target = { x, z, then: 'remove' }; O.t = 0;
        }
      } else if (O.ph === 'off') {
        if (O.t > 50 || p.state !== 'goto') { if (!p.removed) p.remove(); this.officers.splice(this.officers.indexOf(O), 1); }
      }
    }
  },
};
