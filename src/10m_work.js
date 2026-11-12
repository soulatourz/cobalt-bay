// ============================================================
// The working city. Office towers fill up through the morning and empty out after five: people turn in at the
// lobby doors under the canopies with their coffees, come out for lunch and pour out in the evening, and someone is
// usually out front on a break, on the phone (behind the glass, people at their desks: see the office rooms in
// 04b). Pairs of officers walk the beat downtown, in the old town and along the beach; they see what you do, and
// join in when you're wanted. Mornings, a garbage truck works the streets near you, a crew member slinging the
// bags from the bins into the back. Parcel vans double-park outside the shops with their hazards going while the
// driver runs a parcel in. And on the empty lots, in working hours, a building crew: a jackhammer going, a
// wheelbarrow back and forth, two of them standing over the plans. Gunfire close by sends them all running.
// ============================================================

// in the middle of a story job (past the first test drive): the job is balanced for its own police and crews, so the
// beat, the work vehicles and the bodyguards keep out of it
function storyBusy() { return !!(Missions.active && Missions.active.story > 0); }
// a sound that's safe to make before the audio has started (and quieter with distance)
function workNoise(x, z, dur, vol, type, freq, q = 1, to = null) {
  if (!Audio.ready || !Audio.ctx || Game.state !== 'play') return;
  const k = Audio.att(x, z);
  if (k > 0.002) Audio.noise(Audio.ctx.currentTime, dur, vol * k, type, freq, q, to);
}
// where a work vehicle stops for something by the road: on the nearest road, part-way along the block and well
// clear of the junctions (and their crosswalks) at either end
function workStop(x, z) {
  const m = HR + 16;
  const tryAxis = ns => {
    if (ns) {
      const i = Math.round(x / P), j0 = Math.floor(z / P), j1 = j0 + 1;
      if (!nodeValid(i, j0) || !nodeValid(i, j1)) return null;
      return { x: i * P, z: clamp(z, j0 * P + m, j1 * P - m), A: [i, j0], B: [i, j1], d: Math.abs(x - i * P) };
    }
    const j = Math.round(z / P), i0 = Math.floor(x / P), i1 = i0 + 1;
    if (!nodeValid(i0, j) || !nodeValid(i1, j)) return null;
    return { x: clamp(x, i0 * P + m, i1 * P - m), z: j * P, A: [i0, j], B: [i1, j], d: Math.abs(z - j * P) };
  };
  const a = tryAxis(true), b = tryAxis(false);
  return a && b ? (a.d < b.d ? a : b) : a || b;
}
// a work vehicle sets off from somewhere out of sight, routed to one end of the stop's block and on along it
function workDispatch(type, st, cruise, look) {
  for (let k = 0; k < 12; k++) {
    const a = rand(0, TAU), r = rand(95, 165);
    const n = nearestNode(st.x + Math.cos(a) * r, st.z + Math.sin(a) * r);
    if (!n) continue;
    const x = n[0] * P, z = n[1] * P, dp = d2(x, z, Player.x, Player.z);
    if (dp < 80 * 80 || dp > 215 * 215) continue;
    if (Traffic.visible(x, z, 0.35) && lineOfSight(camera.position.x, camera.position.z, x, z)) continue;
    if (Vehicles.list.some(o => d2(o.x, o.z, x, z) < 14 * 14)) continue;
    const ra = gridRoute(n, st.A), rb = gridRoute(n, st.B);
    let route = null;
    if (ra && (!rb || ra.length <= rb.length)) route = ra.concat([st.B]);
    else if (rb) route = rb.concat([st.A]);
    if (!route || route.length < 2) continue;
    // (not doubling back on itself at the end)
    const m = route.length;
    if (m >= 3 && route[m - 3][0] === route[m - 1][0] && route[m - 3][1] === route[m - 1][1]) route.splice(m - 2, 1);
    const v = Vehicles.spawn(type, x, z, Math.atan2(route[1][0] * P - x, route[1][1] * P - z));
    Traffic.makeRouteAI(v, route, cruise, look);
    return v;
  }
  return null;
}
// pulling up at the stop: brake once it's on the right block and closing on the spot (round anything blocking the
// lane by going down the middle for a bit); true once it has stopped
function workPullUp(v, J, st, dt, near) {
  const ai = v.ai;
  if (!ai) return false;
  if (!ai.arrived) {
    J.slowT = v.speed < 0.6 ? (J.slowT || 0) + dt : 0;
    if (J.slowT > 3 && !J.mid) { J.mid = 6; ai.offset = 0.6; ai.path = buildLanePath(ai.route, 0.6); }
    if (J.mid && (J.mid -= dt) <= 0) { J.mid = 0; ai.offset = v.t.Wd > 2.1 ? 2.75 : LANE; ai.path = buildLanePath(ai.route, ai.offset); }
    const ns = st.A[0] === st.B[0], onBlock = ns ? Math.abs(v.x - st.A[0] * P) < HR + 1 : Math.abs(v.z - st.A[1] * P) < HR + 1;
    // (and out of the junction and past its crosswalk before it starts to brake)
    const clear = d2(v.x, v.z, st.A[0] * P, st.A[1] * P) > (HR + 7) * (HR + 7) && d2(v.x, v.z, st.B[0] * P, st.B[1] * P) > (HR + 7) * (HR + 7);
    if ((onBlock && clear && d2(v.x, v.z, st.x, st.z) < near * near) || J.t > 110) ai.arrived = true;
  }
  return ai.arrived && v.speed < 0.6;
}
// on its way again as ordinary traffic (keeping its own driver)
function workLeave(v, st, cruise) {
  if (v.removed || v.dead || v.isPlayer || v.driver === 'player') return;
  const look = v.ai && v.ai.look;
  Traffic.makeTrafficAI(v, [st.A, st.B]);
  Traffic.reroute(v);
  if (look) v.ai.look = look;
  if (cruise) v.ai.cruise = cruise;
  v.hazard = false; v.hideDriver = false; v.traffic = true;
}
// a point in a vehicle's own frame (the inverse of Vehicle.local)
function vehLocal(v, x, z) {
  const sh = Math.sin(v.h), ch = Math.cos(v.h), dx = x - v.x, dz = z - v.z;
  return [dx * ch - dz * sh, dx * sh + dz * ch - v.t.mo];
}
// walk to a spot by a vehicle (given in its own frame), round its corners rather than through it; true once there
function walkRound(p, v, lx1, lz1, sp, dt) {
  const [tx, tz] = v.local(lx1, lz1);
  // (a new target: start afresh; and if a corner can't be got round, after a while go straight there)
  if (p._wrX === undefined || Math.abs(p._wrX - tx) + Math.abs(p._wrZ - tz) > 1) { p._wrX = tx; p._wrZ = tz; p._wrT = 0; }
  p._wrT += dt;
  const [lx0, lz0] = vehLocal(v, p.x, p.z), hw = v.t.Wd / 2 + 0.7, hl = v.t.L / 2 + 0.7;
  const beside0 = Math.abs(lz0) < hl - 0.3, beside1 = Math.abs(lz1) < hl - 0.3;
  let wx = null, wz = null;
  // (from its side to an end: along the side to that corner first)
  if (beside0 && !beside1 && Math.abs(lx0) < hw + 0.6) { wx = Math.sign(lx0 || 1) * hw; wz = Math.sign(lz1) * hl; }
  // (from an end to its side: round the corner on that side)
  else if (!beside0 && beside1 && Math.abs(lx0) < hw - 0.2) { wx = Math.sign(lx1 || 1) * hw; wz = Math.sign(lz0) * hl; }
  // (to the other side: round whichever end is nearer)
  else if (beside0 && beside1 && Math.sign(lx0) !== Math.sign(lx1) && Math.abs(lx1) > 0.3) { wx = Math.sign(lx0 || 1) * hw; wz = (lz0 > 0 ? 1 : -1) * hl; }
  if (wx === null || p._wrT > 7) { const there = Emergency.walkTo(p, tx, tz, sp, dt); if (there) p._wrX = undefined; return there; }
  const [cx, cz] = v.local(wx, wz);
  if (Emergency.walkTo(p, cx, cz, sp, dt)) p._wk = undefined;
  return false;
}
// someone at work, let go: an ordinary person in the street again
function workRelease(p) {
  if (!p || p.removed || p.dead) return;
  p.job = null; p.tag = null; p.look.carry = null; p.crouched = false;
  p.anim.jackW = 0; p.anim.pushW = 0;
  if (p.state === 'ems' || p.state === 'work') p.attachToRing();
}

// ---------- offices ----------
const Offices = {
  doors: [], t: 0, breaks: [], inited: false, stats: { in: 0, out: 0, breaks: 0 },
  init() {
    this.inited = true; this.doors.length = 0;
    for (const b of City.bldg) {
      if (b.mat !== 'glass' || !b.tiers || b.tiers[0].y1 < 20) continue;
      const t0 = b.tiers[0], cx = (t0.x0 + t0.x1) / 2, cz = (t0.z0 + t0.z1) / 2;
      for (const [mx, mz, nx, nz] of [[cx, t0.z1, 0, 1], [t0.x1, cz, 1, 0], [cx, t0.z0, 0, -1], [t0.x0, cz, -1, 0]]) {
        // (the doors are in the middle of each street wall, under its canopy; none on a wall against the next building)
        if (neighbourHeight(b, mx + nx * 0.4, mz + nz * 0.4) > 0) continue;
        const x = mx + nx * 1.6, z = mz + nz * 1.6, bk = blockAt(x, z);
        if (!bk || !pointFree(x + nx * 0.5, z + nz * 0.5, 0.6)) continue;
        // (and the sidewalk just outside: the block's walking ring runs along that side)
        const gap = nz > 0 ? bk.rz1 - mz : nz < 0 ? mz - bk.rz0 : nx > 0 ? bk.rx1 - mx : mx - bk.rx0;
        if (gap < 1 || gap > 14) continue;
        const s = ringProject(bk, x, z);
        ringPos(bk, s, _rp);
        this.doors.push({ b, x, z, nx, nz, h: Math.atan2(nx, nz), inn: { x: mx - nx * 1.1, z: mz - nz * 1.1 }, bk, s, rx: _rp.x, rz: _rp.z });
      }
    }
  },
  // how strongly people are going in, and coming out, at this hour
  flows(h) {
    const inn = h > 7.2 && h < 9.5 ? 0.6 : h > 12.9 && h < 13.6 ? 0.3 : h > 9.5 && h < 16.8 ? 0.05 : 0;
    const out = h > 16.8 && h < 19 ? 0.6 : h > 11.9 && h < 12.6 ? 0.3 : h > 9.5 && h < 16.8 ? 0.05 : h > 19 && h < 21.5 ? 0.08 : 0;
    return [inn, out];
  },
  // office clothes: a shirt with a collar or a blazer, trousers or a skirt, dress shoes; a coffee in the morning
  commuterLook(h) {
    const R = Math.random, fem = R() < 0.46;
    const look = { wealth: 2, fem, shorts: false, hat: false, glasses: R() < 0.15, phone: R() < 0.25 };
    if (R() < 0.4) { look.jacket = true; look.jacketCol = pick(['#1f2329', '#2a3a5a', '#3a3f47', '#4a4038', '#16171a', '#5a5048']); }
    else { look.collar = true; look.topKind = 1; look.neck = 3.08; look.shirt = pick(['#f2f0ea', '#dfe6f0', '#cfd9e8', '#e8e0d0', '#f4f4f4', '#b8c8dc', '#e8d8dc']); }
    look.pants = pick(['#1f2329', '#2a2b30', '#3a3f47', '#2a3040', '#4a4038', '#5a5a58']);
    look.shoe = fem ? pick(['flat', 'dress']) : 'dress';
    if (fem && R() < 0.35) { look.skirt = 'knee'; look.skirtCol = pick(['#1f2329', '#2a3040', '#3a3f47', '#4a4038']); look.pantLen = -1; look.hemY = 1.0; }
    else look.skirt = null;
    look.carry = h < 10.5 && R() < 0.45 ? 'cup' : null;
    look.backpack = !look.carry && !look.jacket && R() < 0.2;
    return look;
  },
  update(dt) {
    if (!this.inited) this.init();
    if ((this.t -= dt) > 0) return;
    this.t = 0.5;
    if (Game.over || Game.state !== 'play') return;
    const h = Time.hour, [fin, fout] = this.flows(h), px = Player.x, pz = Player.z, wet = Weather.rain > 0.2;
    const street = Peds.target() * 1.25 + 30;   // (busy, but the street's thinning takes the farthest walkers off)
    // people walking to work: they turn in when they reach their door
    let flowing = 0;
    for (const p of Peds.list) {
      // (out of the doors and onto the sidewalk: their own day from here)
      if (p.officeOut && p.state !== 'goto') { p.officeOut = false; if (p.mind) p.mind.managed = false; }
      const D = p.office;
      if (!D) continue;
      flowing++;
      if (p.removed || p.dead || Game.time > p.officeT || (p.state === 'walk' && p.block !== D.bk)) { p.office = null; if (p.mind && !p.tag) p.mind.managed = false; continue; }
      if (p.state === 'walk' && d2(p.x, p.z, D.rx, D.rz) < 2.2 * 2.2) {
        p.office = null; p.state = 'goto'; this.stats.in++;
        p.target = { x: D.x, z: D.z, next: { x: D.inn.x, z: D.inn.z, ghost: true, then: 'remove' } };
      }
    }
    this.breaks = this.breaks.filter(p => !p.removed && p.onBreak);
    for (const D of this.doors) {
      const dd = d2(D.x, D.z, px, pz);
      if (dd > 110 * 110) continue;
      // going in: someone walking this way turns in at the door, or a commuter comes round the corner (with
      // everyone's brain on, the office workers' own days bring most of them in: Brain.goWork; a few more here,
      // near you, so the rush shows)
      if (fin > 0 && Math.random() < fin * 0.3) {
        const w = this.walkerFor(D);
        if (w) { w.office = D; w.officeT = Game.time + 60; }
        else if (flowing < (Brain.on ? 5 : 12) && CityLife.room()) { if (this.commuter(D, h)) flowing++; }
      }
      // coming out, through the doors and off along the street
      if (fout > 0 && Math.random() < fout * 0.18 && Humans.free.length > 20 && CityLife.civCount() < street) this.leaver(D, h);
      // out front on a break: a call, a coffee
      if (h > 9.6 && h < 16.6 && !wet && this.breaks.length < 4 && dd < 70 * 70 && Math.random() < 0.015 && CityLife.room()) this.takeBreak(D);
    }
    // breaks over: back inside
    for (const p of this.breaks) {
      const B = p.onBreak;
      if (p.state === 'stand' && Game.time > B.until) { p.state = 'goto'; p.target = { x: B.D.x, z: B.D.z, next: { x: B.D.inn.x, z: B.D.inn.z, ghost: true, then: 'remove' } }; p.onBreak = null; }
      else if (p.state !== 'stand' && p.state !== 'goto') { p.onBreak = null; if (p.mind) p.mind.managed = false; }
    }
  },
  // someone on this block already walking toward the door
  walkerFor(D) {
    let best = null, bd = 30;
    const per = D.bk.per;
    for (const p of Peds.list) {
      if (p.block !== D.bk || p.state !== 'walk' || p.tag || p.cop || p.partner || p.jogger || p.group || p.office || p.beat || p.onBreak || (p.mind && Brain.on)) continue;
      const ahead = ((((D.s - p.s) * p.dir) % per) + per) % per;
      if (ahead > 4 && ahead < bd) { bd = ahead; best = p; }
    }
    return best;
  },
  // a commuter coming along the sidewalk from out of sight
  commuter(D, h) {
    for (let k = 0; k < 3; k++) {
      const dir = Math.random() < 0.5 ? 1 : -1, per = D.bk.per, s = ((((D.s - dir * rand(18, 34)) % per) + per) % per);
      ringPos(D.bk, s, _rp);
      if (!CityLife.hidden(_rp.x, _rp.z, 28)) continue;
      const p = Peds.spawnAt(_rp.x, _rp.z, { h: _rp.h + (dir < 0 ? Math.PI : 0), look: this.commuterLook(h), managed: true });
      p.block = D.bk; p.s = s; p.dir = dir; p.state = 'walk';
      p.office = D; p.officeT = Game.time + 60;
      return p;
    }
    return null;
  },
  // out through the doors (from inside, where you can't see them appear) and off along the sidewalk
  leaver(D, h) {
    const p = Peds.spawnAt(D.inn.x, D.inn.z, { h: D.h, look: this.commuterLook(h), state: 'goto', managed: true });
    p.target = { x: D.x, z: D.z, ghost: true, next: { x: D.rx + rand(-0.6, 0.6), z: D.rz + rand(-0.6, 0.6), then: 'walk' } };
    p.officeOut = true;
    this.stats.out++;
    return p;
  },
  takeBreak(D) {
    const sd = Math.random() < 0.5 ? 1 : -1, off = rand(2.6, 4.8);
    const sx = D.x - D.nz * sd * off + D.nx * rand(0.1, 1.2), sz = D.z + D.nx * sd * off + D.nz * rand(0.1, 1.2);
    if (!pointFree(sx, sz, 0.4)) return;
    const look = this.commuterLook(12); look.carry = Math.random() < 0.45 ? 'cup' : null; look.phone = true; look.backpack = false;
    const p = Peds.spawnAt(D.inn.x, D.inn.z, { h: D.h, look, state: 'goto', managed: true });
    p.target = { x: D.x, z: D.z, ghost: true, next: { x: sx, z: sz, then: 'stand' } };
    p.standH = D.h + rand(-0.9, 0.9); p.onBreak = { D, until: Game.time + rand(45, 110) };
    p.phoneMode = Math.random() < 0.55 ? 'call' : 'text'; p.phoneT = 999;
    this.breaks.push(p); this.stats.breaks++;
  },
};

// ---------- officers on the beat ----------
// Downtown, in the old town, on the Green, along the beach and in the Flats by day (and downtown at night), a pair
// of officers walks the sidewalks. They're police like any other: they see what you do within forty metres, and
// when you're wanted and on foot where they can see you, they come after you.
const BeatCops = {
  list: [], t: 3,
  want(h, dist, L) {
    if (L >= 3) return 0;
    const day = h > 7.5 && h < 21;
    if (dist === 'D' || dist === 'O') return day ? 2 : 1;
    if (dist === 'S' || dist === 'G' || dist === 'L') return day ? 1 : 0;
    return 0;
  },
  update(dt) {
    if ((this.t -= dt) > 0) return;
    this.t = 1;
    this.list = this.list.filter(p => !p.removed && !p.dead && p.cop);
    if (Game.over || Game.state !== 'play') return;
    if (storyBusy()) { for (const p of this.list) if (p.state === 'walk' && CityLife.hidden(p.x, p.z, 40)) p.remove(); return; }
    const px = Player.x, pz = Player.z, L = Police.heatLevel;
    for (const p of this.list) {
      if (p.state === 'walk' && L > 0 && Player.state !== 'car') {
        const d = Math.hypot(p.x - px, p.z - pz);
        if (d < 45 && lineOfSight(p.x, p.z, px, pz)) {
          for (const q of [p, p.partner]) {
            if (!q || q.removed || q.dead || q.state !== 'walk') continue;
            q.offDuty = false; q.state = 'cop'; q.aggro = L >= 2 ? 6 : 0;
          }
          if (p.partner) p.partner.partner = null;
          p.partner = null;
        }
      }
      // far off and out of sight: off the edge of the picture
      if (p.state === 'walk' && d2(p.x, p.z, px, pz) > 190 * 190 && CityLife.hidden(p.x, p.z, 120)) p.remove();
    }
    const want = this.want(Time.hour, districtAt(px, pz), L);
    if (this.list.filter(p => !p.removed).length >= want * 2 || Humans.free.length < 16) return;
    // a pair, coming round a corner a block or so away
    for (let k = 0; k < 6; k++) {
      const a = rand(0, TAU), r = rand(55, 110), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
      const b = blockAt(x, z);
      if (!b) continue;
      const s = ringProject(b, x, z), dir = Math.random() < 0.5 ? 1 : -1, sp = rand(1.0, 1.2);
      ringPos(b, s, _rp);
      if (!CityLife.hidden(_rp.x, _rp.z, 50) || d2(_rp.x, _rp.z, px, pz) < 50 * 50) continue;
      const pair = [];
      for (const side of [-1, 1]) {
        const p = new Ped(_rp.x, _rp.z, { h: _rp.h + (dir < 0 ? Math.PI : 0), cop: true, state: 'walk' });
        p.block = b; p.s = s; p.dir = dir; p.speed = sp; p.pairSide = side; p.latR = 0.3 + side * 0.34; p.state = 'walk';
        p.offDuty = true; p.beat = true;
        pair.push(p); this.list.push(p);
      }
      pair[0].partner = pair[1]; pair[1].partner = pair[0]; pair[0].pairT = rand(1, 3);
      return;
    }
  },
};

// ---------- garbage collection ----------
// Mornings, a garbage truck works the streets near you: it pulls up by a bin, a crew member in a bright vest gets
// down, lifts the bag out, slings it into the hopper at the back (the packer grinds), climbs back in, and the truck
// rolls on to the next bin along the street.
function workerLook() {
  return fillLook({ shirt: '#c8e23a', pants: '#2a2f38', jacket: false, skirt: null, shorts: false, hoodie: false, collar: false, topKind: 0, hat: Math.random() < 0.5 ? 'cap' : false, hatCol: '#2c6a3c', carry: 'bag', bagCol: '#141416', phone: false, noPhone: true, backpack: false, glasses: false, shoe: 'boot', wealth: 0,
    // (a day on the back of the truck)
    grime: 0.25 + Math.random() * 0.35, sweat: Math.random() * 0.5, dirtSeed: Math.random() });
}
const Garbage = {
  truck: null, t: 8, binList: null,
  bins() { return this.binList || (this.binList = City.small.filter(s => s.kind === 'bin')); },
  fresh(s) { return s.alive && !(s.emptiedT && Game.time - s.emptiedT < 900); },
  update(dt) {
    if (this.truck) { this.run(this.truck, dt); return; }
    if ((this.t -= dt) > 0) return;
    this.t = 15;
    const h = Time.hour;
    if (h < 6 || h > 12 || Weather.storm > 0.5 || Police.heatLevel >= 2 || Game.over || Game.state !== 'play' || Humans.free.length < 14 || storyBusy()) return;
    // a bin near you that hasn't been emptied yet today
    const px = Player.x, pz = Player.z;
    const near = this.bins().filter(s => this.fresh(s) && d2(s.x, s.z, px, pz) < 100 * 100 && d2(s.x, s.z, px, pz) > 20 * 20);
    if (!near.length) return;
    const bin = pick(near), st = workStop(bin.x, bin.z);
    if (!st) return;
    const look = workerLook(), v = workDispatch('garbage', st, 8.5, workerLook());
    if (!v) return;
    v.setPassenger(look);
    this.truck = { v, look, bin, stop: st, st: 'drive', t: 0, n: 0 };
  },
  run(T, dt) {
    const v = T.v;
    T.t += dt;
    if (v.removed || v.dead || v.isPlayer || v.driver === 'player') { this.finish(T, true); return; }
    if (!T.crew && d2(v.x, v.z, Player.x, Player.z) > 240 * 240) { this.finish(T); return; }
    if (T.st === 'drive') {
      // to the first bin: pull up beside it, and once it's stopped the crew member gets down
      if (workPullUp(v, T, T.stop, dt, 11)) this.climbDown(T);
      return;
    }
    if (T.st === 'stop') {
      if (v.speed < 0.6 || T.t > 6) this.climbDown(T);
      return;
    }
    if (T.st === 'collect') {
      const p = T.crew;
      if (!p || p.removed) {
        // back aboard: on along the street to the next one (or, the round done, away)
        T.crew = null;
        if (T.n >= 6 || Time.hour > 12.5) { this.finish(T); return; }
        if (v.ai && v.ai.mode === 'route') workLeave(v, T.stop, 7.5);
        else if (v.ai) { v.ai.hold = 0; v.hazard = false; }
        T.st = 'cruise'; T.t = 0; T.look4 = 1.5;
      } else if (p.dead || !p.job || T.t > 90) { T.crew = null; this.finish(T, true); }   // (hurt, run off, or stuck)
      return;
    }
    if (T.st === 'cruise') {
      // rolling on: a bin coming up just ahead beside the street
      if ((T.look4 -= dt) > 0) return;
      T.look4 = 0.25;
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      // (not where it would stop in a junction)
      const ax = v.x + fx * 7, az = v.z + fz * 7, jx = Math.round(ax / P) * P, jz = Math.round(az / P) * P;
      if (d2(ax, az, jx, jz) < (HR + 10) * (HR + 10)) { if (T.t > 50) this.finish(T); return; }
      for (const s of this.bins()) {
        if (!this.fresh(s)) continue;
        const dx = s.x - v.x, dz = s.z - v.z;
        if (dx * dx + dz * dz > 20 * 20) continue;
        const ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
        if (ahead > 2 && ahead < 12 && side < 11) { T.bin = s; if (v.ai) v.ai.hold = 99; v.hazard = true; T.st = 'stop'; T.t = 0; return; }
      }
      if (T.t > 50) this.finish(T);
    }
  },
  climbDown(T) {
    const v = T.v;
    v.hazard = true;
    const p = Peds.fromCar(v, -1, T.look, 'ems', { tag: 'ems', noMind: true });
    p.look.carry = null;
    p.job = { garbage: T, ph: 'go', t: 0, st: 'ems' };
    T.crew = p; T.st = 'collect'; T.t = 0; T.n++;
    T.bin.emptiedT = Game.time;
  },
  finish(T, abort) {
    const v = T.v;
    if (T.crew) workRelease(T.crew);
    T.crew = null;
    if (!v.removed && !v.dead && !v.isPlayer && v.driver !== 'player') {
      if (v.ai) v.ai.hold = 0;
      if (!v.ai || v.ai.mode === 'route') workLeave(v, T.stop, 9);
      v.hazard = false; v.traffic = true;
      if (abort && v.ai) { v.ai.panic = 6; v.ai.cruise = 15; }
    }
    if (this.truck === T) this.truck = null;
    this.t = rand(40, 90);
  },
  // the crew member's errand (from Emergency.ai, which hands over jobs that aren't a call)
  crew(p, J, dt) {
    const T = J.garbage, v = T.v, bin = T.bin;
    J.t += dt;
    if (v.removed || v.dead || v.isPlayer || v.driver === 'player') { workRelease(p); return; }
    if (J.ph === 'go') {
      // over to the bin (from the truck's side of it)
      const k = 0.55 / (Math.hypot(v.x - bin.x, v.z - bin.z) || 1);
      if (Emergency.walkTo(p, bin.x + (v.x - bin.x) * k, bin.z + (v.z - bin.z) * k, 2.0, dt)) { J.ph = 'lift'; J.t = 0; }
      return;
    }
    if (J.ph === 'lift') {
      // the lid up, the bag out
      p.wantH = Math.atan2(bin.x - p.x, bin.z - p.z);
      p.crouched = J.t > 0.2 && J.t < 1.0;
      if (J.t > 1.2) { p.crouched = false; p.look.carry = 'bag'; J.ph = 'carry'; J.t = 0; }
      return;
    }
    if (J.ph === 'carry') {
      // round to the back of the truck
      if (walkRound(p, v, 0, -v.t.L / 2 - 1.0, 1.8, dt)) { J.ph = 'tip'; J.t = 0; }
      return;
    }
    if (J.ph === 'tip') {
      // slung into the hopper; the packer blade cycles
      p.wantH = v.h;
      if (J.t > 0.5 && p.look.carry) { p.look.carry = null; workNoise(v.x, v.z, 0.45, 0.12, 'lowpass', 700, 0.8, 200); }
      if (J.t > 1.3 && !J.packed) { J.packed = true; workNoise(v.x, v.z, 1.8, 0.09, 'bandpass', 320, 1.4, 150); }
      if (J.t > 2.0) { J.ph = 'board'; J.t = 0; }
      return;
    }
    if (J.ph === 'board') {
      const [lx, lz] = vehLocal(v, ...doorSpot(v, -1));
      if (walkRound(p, v, lx, lz, 2.0, dt)) { v.setPassenger(T.look); p.remove(); }
    }
  },
};

// ---------- deliveries ----------
// A parcel van double-parks outside a shop with its hazards going; the driver takes a parcel from the back, carries
// it in, comes back out without it and drives away.
const PARCEL_CO = { parcel: { shirt: '#5a3a1e', pants: '#4a3020', cap: '#5a3a1e' }, courier: { shirt: '#f2f0ea', pants: '#2a2b30', cap: '#b81e28' } };
function courierLook(kind) {
  const C0 = PARCEL_CO[kind];
  return fillLook({ shirt: C0.shirt, pants: C0.pants, collar: true, topKind: 1, neck: 3.08, jacket: false, skirt: null, hoodie: false, shorts: Math.random() < 0.35, hat: Math.random() < 0.4 ? 'cap' : false, hatCol: C0.cap, carry: 'bag', bagCol: '#a8845a', phone: false, noPhone: true, backpack: false, shoe: 'boot', wealth: 1 });
}
const Deliveries = {
  vans: [], left: [], t: 10,
  update(dt) {
    for (const D of this.vans) this.run(D, dt);
    this.vans = this.vans.filter(D => !D.done);
    // (a van left standing in the lane is towed away after a while, once you're not watching)
    for (const L of this.left) {
      const v = L.v;
      if (v.removed || v.dead || v.isPlayer || v.driver === 'player') { L.gone = true; continue; }
      if ((L.t -= dt) <= 0 && CityLife.hidden(v.x, v.z, 40)) { v.remove(); L.gone = true; }
    }
    this.left = this.left.filter(L => !L.gone);
    if ((this.t -= dt) > 0) return;
    this.t = rand(20, 40);
    const h = Time.hour;
    if (h < 7.5 || h > 19.5 || this.vans.length >= 2 || Police.heatLevel >= 2 || Game.over || Game.state !== 'play' || Weather.storm > 0.6 || Humans.free.length < 14 || storyBusy()) return;
    const shops = Shops.near(Player.x, Player.z, 110, []).filter(s => Shops.open(s) && s.kind !== 'bank' && s.out && s.inn && !this.vans.some(D => D.s === s) && d2(s.out.x, s.out.z, Player.x, Player.z) > 18 * 18);
    if (!shops.length) return;
    const s = pick(shops), st = workStop(s.out.x, s.out.z);
    if (!st) return;
    const kind = Math.random() < 0.55 ? 'parcel' : 'courier', look = courierLook(kind);
    const v = workDispatch(kind, st, 11, look);
    if (!v) return;
    this.vans.push({ v, s, stop: st, st: 'drive', t: 0, look });
  },
  run(D, dt) {
    const v = D.v;
    D.t += dt;
    if (v.removed || v.dead || v.isPlayer || v.driver === 'player') { this.finish(D, true); return; }
    if (D.st === 'drive') {
      if (workPullUp(v, D, D.stop, dt, 12)) {
        v.hazard = true;
        const p = Peds.fromCar(v, 1, D.look, 'ems', { tag: 'ems', noMind: true, hide: true });
        p.look.carry = null;
        p.job = { delivery: D, ph: 'in', t: 0, st: 'ems' };
        D.driver = p; D.st = 'drop'; D.t = 0;
      } else if (D.t > 150 || d2(v.x, v.z, Player.x, Player.z) > 250 * 250) this.finish(D);
      return;
    }
    if (D.st === 'drop') {
      const p = D.driver;
      if (!p || p.removed) { D.driver = null; this.finish(D); }
      // (the driver hurt, or run off: the van stays where it was left, hazards going, until it's towed)
      else if (p.dead || !p.job) { D.driver = null; D.done = true; this.left.push({ v, t: 60 }); }
      else if (D.t > 90) this.finish(D);
    }
  },
  finish(D, abort) {
    D.done = true;
    if (D.driver) workRelease(D.driver);
    D.driver = null;
    const v = D.v;
    if (v.removed || v.dead || v.isPlayer || v.driver === 'player') return;
    workLeave(v, D.stop, abort ? 15 : null);
  },
  crew(p, J, dt) {
    const D = J.delivery, v = D.v, s = D.s;
    J.t += dt;
    if (v.removed || v.dead || v.isPlayer || v.driver === 'player') { workRelease(p); return; }
    if (J.ph === 'in') {
      // round the back for the parcel, then over to the shop
      if (!J.got) { if (walkRound(p, v, 0, -v.t.L / 2 - 0.8, 1.9, dt)) { J.got = true; J.t = 0; } return; }
      if (J.t < 1.1) { p.wantH = v.h; if (J.t > 0.7) p.look.carry = 'bag'; return; }
      if (Emergency.walkTo(p, s.out.x, s.out.z, 1.9, dt)) { J.ph = 'inside'; J.t = 0; }
      return;
    }
    if (J.ph === 'inside') {
      // through the door, the parcel left at the counter
      if (!J.inDoor) { if (Emergency.walkTo(p, s.inn.x, s.inn.z, 1.5, dt)) { J.inDoor = true; J.t = 0; } return; }
      p.wantH = s.face;
      if (J.t > 1.6 && p.look.carry) p.look.carry = null;
      if (J.t > 3.6) { J.ph = 'back'; J.t = 0; }
      return;
    }
    if (J.ph === 'back') {
      // (held up somewhere between the counter and the van, for a long while: he's back in the cab, out of sight)
      if (J.t > 14 && Math.hypot(p.x - Player.x, p.z - Player.z) > 4) { v.hideDriver = false; if (v.doorTarget === 0) { v.openDoor(true); v.closeDoorIn(0.7); } p.remove(); return; }
      if (!J.outDoor) { if (Emergency.walkTo(p, s.out.x, s.out.z, 1.6, dt)) J.outDoor = true; return; }
      const [lx, lz] = vehLocal(v, ...doorSpot(v, 1));
      if (walkRound(p, v, lx, lz, 1.9, dt)) {
        v.hideDriver = false; if (v.doorTarget === 0) { v.openDoor(true); v.closeDoorIn(0.7); }
        p.remove();
      }
    }
  },
};

// ---------- construction ----------
// On some of the empty lots, in working hours, a crew is at work: one breaking up concrete with a jackhammer (the
// dust and the racket of it), one barrowing the rubble to the dumpster, two standing over the plans; cones along the
// front, a stack of timber, a pallet of blocks, a portable toilet, a cement mixer turning.
const Construction = {
  sites: null, t: 0,
  layout() {
    const R = mulberry32(5150);
    const burnt = City.junk.filter(j => j.kind === 'burnt');
    this.sites = (City.lots || [])
      .filter(l => (l.x1 - l.x0) > 9 && (l.z1 - l.z0) > 12 && !burnt.some(j => j.x > l.x0 - 1 && j.x < l.x1 + 1 && j.z > l.z0 - 1 && j.z < l.z1 + 1))
      .filter(() => R() < 0.7).slice(0, 8)
      .map((l, i) => {
        // the street side: the edge nearer a road
        const dz0 = Math.abs(l.z0 - Math.round(l.z0 / P) * P), dz1 = Math.abs(l.z1 - Math.round(l.z1 / P) * P);
        return { i, l, front: dz0 < dz1 ? -1 : 1, on: false, crew: [], props: null };
      });
  },
  update(dt) {
    if (!this.sites) this.layout();
    for (const S of this.sites) if (S.on && S.drum) S.drum.rotation.y += dt * 1.6;
    if ((this.t -= dt) > 0) return;
    this.t = 1;
    const h = Time.hour, hours = h > 7 && h < 16.5 && Weather.rain < 0.3 && Police.heatLevel < 3;
    let active = this.sites.filter(S => S.on).length;
    for (const S of this.sites) {
      const l = S.l, cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2, dd = d2(cx, cz, Player.x, Player.z);
      if (S.on && (dd > 170 * 170 || ((!hours || S.scattered) && CityLife.hidden(cx, cz, 45)))) { this.empty(S); active--; }
      else if (!S.on && hours && active < 2 && dd < 130 * 130 && CityLife.hidden(cx, cz, 35) && Humans.free.length > 18) { this.fill(S); active++; }
    }
  },
  fill(S) {
    const l = S.l, cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2, y = groundHeight(cx, cz);
    S.on = true; S.scattered = false;
    // (front: the street side's z edge; f: pointing in from it)
    const fz = S.front > 0 ? l.z1 : l.z0, f = -S.front;
    const gb = new GeoBuilder(), orange = C('#f26a1a'), white = C('#f2f0ea'), steel = C('#8a8e94');
    // cones along the inside of the fence
    for (let k = 0; k < 6; k++) { const x = l.x0 + 1.2 + k * ((l.x1 - l.x0 - 2.4) / 5), z = fz + f * 1.0; gb.cyl(x, z, 0.17, 0.03, y, y + 0.72, orange, 8); gb.cyl(x, z, 0.115, 0.085, y + 0.36, y + 0.47, white, 8, false); gb.box(x - 0.2, x + 0.2, y, y + 0.04, z - 0.2, z + 0.2, orange); }
    // a stack of timber and a pallet of blocks at the back
    const bz = fz + f * (l.z1 - l.z0 - 2.2);
    for (let k = 0; k < 7; k++) gb.box(l.x0 + 1, l.x0 + 4.6, y + k * 0.1, y + k * 0.1 + 0.09, bz - 0.4 + (k % 2) * 0.04, bz + 0.25, C('#c09a62'));
    gb.box(l.x1 - 3.2, l.x1 - 1.9, y, y + 0.12, bz - 0.6, bz + 0.6, C('#8a6a44'));
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) gb.box(l.x1 - 3.15 + a * 0.42, l.x1 - 2.77 + a * 0.42, y + 0.12 + b * 0.21, y + 0.12 + b * 0.21 + 0.2, bz - 0.5, bz + 0.5, C('#a8a8a2'));
    // the portable toilet by the fence
    const tz = fz + f * 2.6;
    gb.box(l.x1 - 1.7, l.x1 - 0.5, y, y + 2.3, tz - 0.6, tz + 0.6, C('#2a6ab8'));
    gb.box(l.x1 - 1.75, l.x1 - 0.45, y + 2.3, y + 2.4, tz - 0.65, tz + 0.65, white);
    // the dumpster for the rubble (an open steel box)
    const dz = fz + f * 4.8, dx0 = l.x0 + 0.9, dx1 = l.x0 + 3.3, rust = C('#b8562a');
    gb.box(dx0, dx1, y, y + 0.12, dz - 1.6, dz + 1.6, rust);
    gb.box(dx0, dx0 + 0.08, y, y + 1.4, dz - 1.6, dz + 1.6, rust); gb.box(dx1 - 0.08, dx1, y, y + 1.4, dz - 1.6, dz + 1.6, rust);
    gb.box(dx0, dx1, y, y + 1.4, dz - 1.6, dz - 1.52, rust); gb.box(dx0, dx1, y, y + 1.4, dz + 1.52, dz + 1.6, rust);
    gb.box(dx0 + 0.1, dx1 - 0.1, y + 0.12, y + 0.9, dz - 1.5, dz + 1.5, C('#8a8478'));
    // the plans on a board across two sawhorses
    const px0 = l.x1 - 3.6, pz0 = cz + f * 1.5;
    for (const s of [-0.55, 0.55]) gb.box(px0 + s - 0.05, px0 + s + 0.05, y, y + 0.85, pz0 - 0.35, pz0 + 0.35, C('#c09a62'));
    gb.box(px0 - 0.8, px0 + 0.8, y + 0.85, y + 0.89, pz0 - 0.45, pz0 + 0.45, C('#c09a62'));
    gb.box(px0 - 0.5, px0 + 0.4, y + 0.89, y + 0.9, pz0 - 0.3, pz0 + 0.32, C('#dfe8f2'));
    // broken concrete where the jackhammer is going
    const jx = cx - 1, jz = cz - f * 0.5;
    for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.6 + (k % 4) * 0.35, x = jx + Math.cos(a) * r, z = jz + Math.sin(a) * r, s = 0.12 + (k % 3) * 0.06; gb.box(x - s, x + s, y, y + s * 0.8, z - s, z + s * 0.7, C('#9a9a94')); }
    // the mixer's frame (its drum turns: a mesh of its own)
    const mx = l.x0 + 2.2, mz = cz + f * 2.0;
    gb.box(mx - 0.55, mx + 0.55, y, y + 0.5, mz - 0.3, mz + 0.3, C('#e8a01a'));
    gb.box(mx - 0.05, mx + 0.05, y + 0.5, y + 1.0, mz - 0.05, mz + 0.05, steel);
    const mat = this.mat || (this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
    const props = new THREE.Mesh(gb.build(), mat);
    props.castShadow = true; props.receiveShadow = true;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.95, 14).rotateZ(1.0), this.drumMat || (this.drumMat = new THREE.MeshStandardMaterial({ color: 0xe8a01a, roughness: 0.55, metalness: 0.2 })));
    drum.position.set(mx, y + 1.15, mz); drum.castShadow = true;
    S.props = new THREE.Group(); S.props.add(props, drum); S.drum = drum;
    scene.add(S.props);
    // the crew, in their vests
    const look = () => { const L = workerLook(); L.hat = 'cap'; L.hatCol = '#f2c81a'; L.carry = null; L.shirt = pick(['#f26a1a', '#c8e23a']); L.grime = 0.35 + Math.random() * 0.4; L.sweat = 0.2 + Math.random() * 0.5; return fillLook(L); };
    const jack = Peds.spawnAt(jx + 0.3, jz - 0.6, { h: rand(0, TAU), look: look(), state: 'work', tag: 'work', noMind: true });
    jack.job = { site: S, kind: 'jack', st: 'work', t: 0 }; S.crew.push(jack);
    S.hammer = Tools.add(jack, 'jackhammer');
    const barrow = Peds.spawnAt(cx + 1.5, cz, { h: 0, look: look(), state: 'work', tag: 'work', noMind: true });
    barrow.job = { site: S, kind: 'barrow', st: 'work', a: { x: jx + 2.0, z: jz }, b: { x: dx1 + 1.6, z: dz }, leg: 0 }; S.crew.push(barrow);
    S.barrow = Tools.add(barrow, 'barrow');
    for (const k of [0, 1]) {
      const p = Peds.spawnAt(px0 + (k ? 0.45 : -0.45), pz0 - f * 0.95, { h: f > 0 ? 0 : Math.PI, look: look(), state: 'work', tag: 'work', noMind: true });
      p.wantH = p.h + (k ? -0.35 : 0.35) * f;
      p.job = { site: S, kind: 'talk', st: 'work' }; S.crew.push(p);
    }
  },
  empty(S) {
    for (const p of S.crew) if (!p.removed) p.remove();
    for (const T of [S.hammer, S.barrow]) if (T) Tools.drop(T);
    if (S.props) { scene.remove(S.props); S.props.children[0].geometry.dispose(); S.props.children[1].geometry.dispose(); }
    S.crew = []; S.props = null; S.drum = null; S.on = false; S.hammer = S.barrow = null;
  },
  // gunfire close by: they drop everything and run
  scatter(S, x, z) {
    for (const p of S.crew) if (!p.removed && !p.dead) { workRelease(p); p.state = 'flee'; p.timer = rand(5, 9); p.flee.x = x; p.flee.z = z; }
    for (const T of [S.hammer, S.barrow]) if (T) Tools.leave(T);
    S.crew = []; S.scattered = true;
  },
  // the crew at work (from Ped.update, state 'work')
  ai(p, dt) {
    const J = p.job, a = p.anim;
    if (!J || !J.site || !J.site.on) { workRelease(p); if (p.state === 'work') { p.state = 'idle'; p.timer = 2; } return; }
    if (J.kind === 'jack') {
      // the hammer going in bursts, the dust and the noise with it
      J.t += dt;
      const on = (J.t % 6) < 4.2;
      a.jackW = damp(a.jackW || 0, 1, 5, dt); a.jackOn = on ? 1 : 0;
      if (on && Math.random() < dt * 8) FX.dust(p.x + Math.sin(p.h) * 0.5, groundHeight(p.x, p.z), p.z + Math.cos(p.h) * 0.5, 1, [0.78, 0.76, 0.72]);
      if (on && Math.random() < dt * 12 && d2(p.x, p.z, camera.position.x, camera.position.z) < 60 * 60) workNoise(p.x, p.z, 0.07, 0.08, 'bandpass', 900 + Math.random() * 700, 1.4, 500);
      return;
    }
    if (J.kind === 'barrow') {
      // back and forth between the broken concrete and the dumpster, a moment at each end
      a.pushW = damp(a.pushW || 0, 1, 5, dt);
      if (J.wait > 0) { J.wait -= dt; if (J.wait <= 0) J.leg = 1 - J.leg; return; }
      const tg = J.leg ? J.b : J.a;
      if (Emergency.walkTo(p, tg.x, tg.z, 1.0, dt)) J.wait = rand(2.5, 4);
      return;
    }
    // talking it over
    if (J.kind === 'talk') { a.talk = ((p.t + (p.id % 2) * 2.5) % 5) < 2.5; a.gest = damp(a.gest || 0, a.talk ? 0.45 : 0.1, 3, dt); }
  },
};
// tools in hand: a jackhammer, a wheelbarrow (placed from the people using them each frame, as the umbrellas are)
const Tools = {
  list: [],
  build() {
    const G = (geo, m, col) => ({ geo, mat: m, col: C(col) });
    this.geos = {
      // the hammer: the body, the chisel bit, the T handle with its grips (standing on its bit)
      jackhammer: mergeGeos([
        G(new THREE.CylinderGeometry(0.075, 0.085, 0.5, 12), M4(0, 0.45, 0), '#c8323a'),
        G(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), M4(0, 0.17, 0), '#2a2c30'),
        G(new THREE.CylinderGeometry(0.016, 0.012, 0.16, 6), M4(0, 0.07, 0), '#9a9fa6'),
        G(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 8), M4(0, 0.74, 0, 0, 0, Math.PI / 2), '#2a2c30'),
        G(new THREE.CylinderGeometry(0.03, 0.03, 0.13, 8), M4(0.23, 0.74, 0, 0, 0, Math.PI / 2), '#141416'),
        G(new THREE.CylinderGeometry(0.03, 0.03, 0.13, 8), M4(-0.23, 0.74, 0, 0, 0, Math.PI / 2), '#141416'),
      ]),
      // the barrow, its axle at the origin: the wheel, the tray behind it, the handles running back, two legs
      barrow: mergeGeos([
        G(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 14), M4(0, 0.18, 0, 0, 0, Math.PI / 2), '#141416'),
        G(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), M4(0, 0.18, 0, 0, 0, Math.PI / 2), '#9a9fa6'),
        G(new THREE.BoxGeometry(0.62, 0.05, 0.7), M4(0, 0.4, -0.45), '#2a6a3a'),
        G(new THREE.BoxGeometry(0.62, 0.26, 0.04), M4(0, 0.52, -0.8), '#2a6a3a'),
        G(new THREE.BoxGeometry(0.62, 0.3, 0.04), M4(0, 0.52, -0.1, -0.5, 0, 0), '#2a6a3a'),
        G(new THREE.BoxGeometry(0.04, 0.26, 0.72), M4(0.31, 0.52, -0.45), '#2a6a3a'),
        G(new THREE.BoxGeometry(0.04, 0.26, 0.72), M4(-0.31, 0.52, -0.45), '#2a6a3a'),
        G(new THREE.BoxGeometry(0.56, 0.08, 0.6), M4(0, 0.49, -0.45), '#8a8478'),
        G(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 6), M4(0.27, 0.36, -0.55, Math.PI / 2, 0, 0), '#9a9fa6'),
        G(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 6), M4(-0.27, 0.36, -0.55, Math.PI / 2, 0, 0), '#9a9fa6'),
        G(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6), M4(0.27, 0.36, -1.1, Math.PI / 2, 0, 0), '#141416'),
        G(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6), M4(-0.27, 0.36, -1.1, Math.PI / 2, 0, 0), '#141416'),
        G(new THREE.BoxGeometry(0.03, 0.3, 0.03), M4(0.25, 0.2, -0.75), '#9a9fa6'),
        G(new THREE.BoxGeometry(0.03, 0.3, 0.03), M4(-0.25, 0.2, -0.75), '#9a9fa6'),
      ]),
    };
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  },
  add(p, kind) {
    if (!this.geos) this.build();
    const m = new THREE.Mesh(this.geos[kind], this.mat); m.castShadow = true; scene.add(m);
    m.rotation.order = 'YXZ';
    const T = { p, m, kind, tilt: 0 }; this.list.push(T);
    return T;
  },
  drop(T) { scene.remove(T.m); this.list = this.list.filter(q => q !== T); },
  // let go of where it is (dropped when its user ran off): it stays there on the ground till the site is cleared
  leave(T) {
    T.p = null;
    if (T.kind === 'jackhammer') { T.m.rotation.set(Math.PI / 2 - 0.12, T.m.rotation.y, 0); T.m.position.y += 0.1; }
    else T.m.rotation.x = 0;
  },
  update(dt) {
    for (const T of this.list) {
      const p = T.p;
      if (!p || p.removed) continue;
      const fx = Math.sin(p.h), fz = Math.cos(p.h), y = groundHeight(p.x, p.z);
      if (T.kind === 'jackhammer') {
        const sh = p.anim.jackOn ? (Math.random() - 0.5) * 0.02 : 0;
        T.m.position.set(p.x + fx * 0.46 + sh, y + (p.anim.jackOn ? Math.random() * 0.01 : 0), p.z + fz * 0.46 + sh);
        T.m.rotation.set(0, p.h, 0);
      } else {
        // the handles up in the hands while it's moving, set down at each end
        const moving = !(p.job && p.job.wait > 0);
        T.tilt = damp(T.tilt, moving ? 0.3 : 0, 4, dt);
        T.m.position.set(p.x + fx * 1.38, y, p.z + fz * 1.38);
        T.m.rotation.set(T.tilt, p.h, 0);
      }
    }
  },
};

// ---------- gunfire close by ----------
// (from Brain.hear: the crews drop what they're doing and run; the vehicles get out of there)
const WorkCity = {
  heard(kind, x, z) {
    if (kind !== 'gunshot' && kind !== 'explosion' && kind !== 'marksman') return;
    const near = (px, pz) => d2(px, pz, x, z) < 45 * 45;
    const run = p => { if (!p || p.removed || p.dead) return; workRelease(p); p.state = 'flee'; p.timer = rand(5, 9); p.flee.x = x; p.flee.z = z; };
    const T = Garbage.truck;
    if (T && (near(T.v.x, T.v.z) || (T.crew && near(T.crew.x, T.crew.z)))) { const c = T.crew; T.crew = null; run(c); Garbage.finish(T, true); }
    for (const D of Deliveries.vans) {
      if (D.done || !(near(D.v.x, D.v.z) || (D.driver && near(D.driver.x, D.driver.z)))) continue;
      if (D.st === 'drop' && D.driver) { const p = D.driver; D.driver = null; D.done = true; run(p); Deliveries.left.push({ v: D.v, t: 60 }); }
      else if (D.st === 'drive') Deliveries.finish(D, true);
    }
    for (const S of Construction.sites || []) if (S.on && S.crew.some(p => !p.removed && near(p.x, p.z))) Construction.scatter(S, x, z);
  },
};
