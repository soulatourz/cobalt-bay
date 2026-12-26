// ============================================================
// The tow truck. Leave a car long enough in a towaway zone (10zd_parking.js) and a wrecker is sent for it: it
// comes in along the streets, pulls up in front of the car, the driver gets down and works the controls at the
// back, the wheel-lift slides out under the car's front wheels and lifts them, and off it goes with the car rolling
// along behind on its back wheels, to the city impound lot in the Ironworks (02n_impound.js). Far from it when the
// time comes and you'll just find it gone. Get back in before it's lifted and the driver lets it go.
// At the lot, the attendant's window: the tow, a day's storage and any tickets, and the keys are yours (drive an
// impounded car out without paying and that's stealing it). Your own cars wait there instead of at home until you
// do. And the wreckers work the city anyway: now and then one goes by in traffic with somebody's car behind it.
// ============================================================
const TOW = { fee: 185, perDay: 25, keep: 8, reach: 1.45, near: 170, far: 230 };
const Tow = {
  jobs: [], lotCars: [], t: 0,
  // ---------- the wrecker's gear (any 'tow' vehicle) ----------
  // the boom on its A-frame over the bed, toolboxes along the sides, the light bar, and the wheel-lift under the
  // tail (a group that slides out and tilts up)
  equip(v) {
    const T = v.t, L = T.L, pb = new PBRBuilder(), dark = _c('#2a2c30'), steel = _c('#8a8f94');
    // (the boom yellow, or gunmetal on a yellow truck)
    const yel = /f2c21c/i.test(String(v.color || '')) ? _c('#34373c') : _c('#e6b62c');
    const zb0 = -L / 2 + 0.2, zb1 = (CAR_DESIGNS[T.style].bed[1] - 0.5) * L;
    // toolboxes making the bed's sides, a deck between them
    for (const s of [-1, 1]) pb.box(s * 0.55, s * (T.Wd / 2 - 0.04), 0.95, 1.36, zb0 + 0.25, zb1 - 0.08, dark, [0.45, 0.4]);
    pb.box(-0.55, 0.55, 0.95, 1.0, zb0 + 0.25, zb1 - 0.08, steel, RM.metal);
    // the A-frame behind the cab and the boom back over the bed
    const za = zb1 - 0.25;
    for (const s of [-1, 1]) pb.box(s * 0.36 - 0.07, s * 0.36 + 0.07, 1.0, 2.3, za - 0.07, za + 0.07, yel, [0.45, 0.2]);
    pb.box(-0.43, 0.43, 2.2, 2.34, za - 0.09, za + 0.09, yel, [0.45, 0.2]);
    tubeSeg(pb, [0, 2.27, za], [0, 1.55, zb0 + 0.15], 0.085, yel);
    // the winch drum, the hook and a chain off the boom's end
    pb.cyl(0, za - 0.3, 0.14, 0.14, 1.36, 1.5, dark, RM.metal, 10);
    tubeSeg(pb, [0, 1.55, zb0 + 0.15], [0, 1.0, zb0 + 0.05], 0.018, dark);
    pb.box(-0.06, 0.06, 0.9, 1.0, zb0, zb0 + 0.1, steel, RM.metal);
    // the light bar
    const D = CAR_DESIGNS[T.style], ru = (D.win.ws[0] + 0.5 * (D.win.rw ? D.win.rw[1] : 0.45)) / 1.5, rz = (0.55 - 0.5) * L, ry = v.model.roofY;
    pb.box(-0.62, 0.62, ry, ry + 0.07, rz - 0.13, rz + 0.13, dark, [0.5, 0.3]);
    const m = new THREE.Mesh(pb.build(), this.gearMat());
    m.castShadow = true;
    v.body.add(m);
    const lens = new THREE.MeshBasicMaterial({ color: 0x3a2400 });
    const lb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 0.2), lens); lb.position.set(0, ry + 0.115, rz); v.body.add(lb);
    // the wheel-lift: its arm out back from under the bumper, the crossbar and the two wheel forks
    const S = new THREE.Group(), arm = new THREE.Mesh(this.unitBox(), this.gearMat2());
    arm.scale.set(0.16, 0.12, 1); arm.position.z = -0.5;
    const bar = new THREE.Group();
    const cross = new THREE.Mesh(this.unitBox(), this.gearMat2()); cross.scale.set(2.1, 0.1, 0.14);
    bar.add(cross);
    // (a pair of forks either side of each front tyre)
    for (const s of [-1, 1]) for (const x of [0.58, 1.0]) { const f = new THREE.Mesh(this.unitBox(), this.gearMat2()); f.scale.set(0.08, 0.08, 0.72); f.position.set(s * x, 0.02, 0); bar.add(f); }
    S.add(arm, bar);
    S.position.set(0, 0.42, zb0 + 0.1);
    v.body.add(S);
    v.tow = { S, arm, bar, lens, ext: 0, lift: 0, z0: zb0 + 0.1 };
    this.setLift(v, 0, 0);
  },
  gearMat() { return this._gm || (this._gm = pbrMaterial({ key: 'tow', lampLit: true })); },
  gearMat2() { return this._gm2 || (this._gm2 = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.55, metalness: 0.45 })); },
  unitBox() { return this._ub || (this._ub = new THREE.BoxGeometry(1, 1, 1)); },
  // the wheel-lift out (ext 0..1) and up (lift 0..1): stowed level under the bumper, it drops to the road as it
  // starts out, slides under the wheels along the ground, and lifts them
  forkY(G) { return lerp(lerp(0.42, 0.12, Math.min(1, G.ext * 3)), 0.62, G.lift); },
  setLift(v, ext, lift) {
    const G = v.tow; if (!G) return;
    G.ext = ext; G.lift = lift;
    const len = 0.3 + ext * (TOW.reach - 0.3), dy = this.forkY(G) - 0.42, L2 = Math.hypot(len, dy);
    G.arm.scale.z = L2; G.arm.position.z = -L2 / 2;
    G.bar.position.set(0, 0, -L2);
    G.bar.rotation.x = -Math.atan2(dy, len);
    G.S.rotation.x = Math.atan2(dy, len);
  },
  // where the wheel-lift's crossbar is, in the world (x, y, z): y is the height of the forks (under the tyres)
  hitch(v) {
    const G = v.tow, len = 0.3 + G.ext * (TOW.reach - 0.3);
    const [x, z] = v.local(0, G.z0 - len);
    return { x, y: (v.y || 0) + this.forkY(G), z };
  },
  // ---------- a car behind a wrecker ----------
  // its front wheels in the forks (k: how far it's been lifted, 0 on the ground), its back wheels rolling behind
  carry(J, k) {
    const c = J.car, T = c.t, H = this.hitch(J.truck), wb = T.wbase;
    if (!J.rear) { const [rx, rz] = c.local(0, -(T.L / 2 - T.ohR)); J.rear = { x: rx, z: rz }; }
    // (the front axle where the forks are; the back axle trails behind it)
    const fA = c.local(0, T.L / 2 - T.ohF);
    const fx = lerp(fA[0], H.x, k), fz = lerp(fA[1], H.z, k);
    let dx = fx - J.rear.x, dz = fz - J.rear.z;
    const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    J.rear.x = fx - dx * wb; J.rear.z = fz - dz * wb;
    const h = Math.atan2(dx, dz), cx = J.rear.x + dx * (T.L / 2 - T.ohR), cz = J.rear.z + dz * (T.L / 2 - T.ohR);
    const moved = Math.hypot(cx - c.cx, cz - c.cz);
    c.h = h; c.x = cx - Math.sin(h) * T.mo; c.z = cz - Math.cos(h) * T.mo;
    // nose up: the front axle lifted, the back wheels still on the road
    const g = groundHeight(c.x, c.z), up = Math.max(0, H.y - g - 0.1), pitch = Math.atan2(up, wb);
    c.slope = -pitch; c.onGround = true; c.y = g + T.b * Math.sin(pitch);
    c.vx = c.vz = c.w = 0; c.asleep = true;
    c.wheelSpin = (c.wheelSpin || 0) + moved / T.wr;
    c.syncVisual(0);
  },
  // ---------- called out (Parking: a car left in a towaway zone) ----------
  call(v, L) {
    if (this.jobs.some(J => J.car === v && J.ph !== 'giveup')) return;
    // far off: it's just gone when you get back; near: a truck comes for it (or tries again in a bit)
    if (d2(v.cx, v.cz, Player.x, Player.z) > 200 * 200) { this.impound(v, L); v.remove(); if (L && Parking.left === L) Parking.left = null; return; }
    if (!this.dispatch(v, L) && L) { L.towCalled = false; L.towAt = L.t + 15; }
  },
  // the truck sets off from out of sight, routed along the car's street toward the way it's facing
  dispatch(v, L) {
    if (!CAR_DESIGNS[v.t.style] || v.t.bus || v.t.mil || v.t.L > 6.4) return false;
    const st = Emergency.stopPoint(v.cx, v.cz);
    if (!st) return false;
    // which end of its block it's facing
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    const ax = st.A[0] * P, az = st.A[1] * P, bx = st.B[0] * P, bz = st.B[1] * P;
    const toB = (bx - ax) * fx + (bz - az) * fz > 0, from = toB ? st.A : st.B, to = toB ? st.B : st.A;
    // (every junction a drive away from it and out of your sight, tried in a random order)
    const cands = [];
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
      if (!nodeValid(i, j)) continue;
      const x = i * P, z = j * P, dp = d2(x, z, Player.x, Player.z), dc = d2(x, z, v.cx, v.cz);
      if (dp < 90 * 90 || dp > 240 * 240 || dc < 100 * 100 || dc > 260 * 260) continue;
      cands.push([i, j, Math.random()]);
    }
    cands.sort((a, b) => a[2] - b[2]);
    for (const [ci, cj] of cands) {
      const n = [ci, cj], x = ci * P, z = cj * P;
      if (Traffic.visible(x, z, 0.35) && lineOfSight(camera.position.x, camera.position.z, x, z)) continue;
      if (Vehicles.list.some(o => d2(o.x, o.z, x, z) < 14 * 14)) continue;
      const r0 = gridRoute(n, from);
      if (!r0) continue;
      const route = r0.concat([to]);
      if (route.length < 2) continue;
      const m = route.length;
      if (m >= 3 && route[m - 3][0] === route[m - 1][0] && route[m - 3][1] === route[m - 1][1]) continue;
      const tr = Vehicles.spawn('tow', x, z, Math.atan2(route[1][0] * P - x, route[1][1] * P - z));
      Traffic.makeRouteAI(tr, route, 11, this.driverLook());
      tr.towJob = true; tr.drvLook = tr.ai.look;
      const J = { truck: tr, car: v, L, ph: 'drive', t: 0, look: tr.ai.look, from, to, loops: 0 };
      v.towing = J; if (L) L.towing = J;
      this.jobs.push(J);
      return true;
    }
    return false;
  },
  driverLook() { return fillLook({ shirt: pick(['#2a3a5a', '#3a3d42', '#5a2a22']), pants: '#2a2c30', jacket: Math.random() < 0.4, jacketCol: '#f2a020', hat: Math.random() < 0.5 ? 'cap' : false, hatCol: '#1a1a1e', phone: false, carry: null, shoe: 'boot', wealth: 0 }); },
  // the truck's spot: square in front of the car, the forks under its front wheels when they're out
  pose(J) {
    const c = J.car, tr = J.truck, fx = Math.sin(c.h), fz = Math.cos(c.h);
    const [ax, az] = c.local(0, c.t.L / 2 - c.t.ohF);
    // (the wheel-lift's crossbar ends up at the front axle: the truck's middle is this far ahead of it)
    const reachZ = TOW.reach - tr.tow.z0;
    return { cx: ax + fx * reachZ, cz: az + fz * reachZ, h: c.h };
  },
  // ---------- every frame (after the cars have moved) ----------
  update(dt) {
    for (const J of [...this.jobs]) this.tick(J, dt);
    this.lotTick(dt);
    this.attendant();
    if ((this.t -= dt) <= 0) { this.t = 1; this.trafficTick(); }
  },
  tick(J, dt) {
    const tr = J.truck, c = J.car;
    J.t += dt;
    // the truck wrecked, or you took it: whatever it had drops where it is (and the driver, if he's out, runs)
    if (tr.dead || tr.isPlayer || tr.driver === 'player') { this.drop(J); return; }
    // let go: the driver walking back to his cab
    if (J.ph === 'giveup') { this.giveUp(J); return; }
    // you got back in before it was gone: the driver lets it go
    if (!c.removed && !c.dead && (Player.vehicle === c || c.isPlayer)) { this.letGo(J); return; }
    // gone from the world (out of range, or cleared away), or the car wrecked
    if (tr.removed || c.removed || c.dead) { this.lost(J); return; }
    if (J.ph === 'drive') {
      const P0 = this.pose(J), fx = Math.sin(c.h), fz = Math.cos(c.h);
      const along = (tr.cx - P0.cx) * fx + (tr.cz - P0.cz) * fz, lat = Math.abs((tr.cx - P0.cx) * fz - (tr.cz - P0.cz) * fx);
      const lined = lat < 13 && Math.abs(wrapAngle(tr.h - c.h)) < 0.6;
      // (slowing as it comes up the street; whoever's parked where it wants to stop pulls out)
      if (tr.ai) tr.ai.cruise = lined && along > -70 && along < 0 ? 6.5 : (tr.ai.cruise0 || 11);
      if (lined && along > -70 && !J.cleared) { J.cleared = true; this.clearSpot(J, P0); }
      // on the car's street, behind it and coming up on it: it pulls in (the last stretch by hand); come on it
      // late (round the corner just behind it), it stops past it and backs in
      // (with room enough to make it across from the lane without a sharp turn: the further over the car is, the
      // more room it wants)
      const room = Math.max(6, lat * 1.1);
      if (lined && along > -26 && along < -room) { this.pullIn(J, P0); return; }
      if (lined && along >= -room && along < 14 && tr.ai) { J.ph = 'stop'; J.t = 0; J.stopAt = clamp(4 + lat * 1.1, 8, 16); return; }
      // missed it altogether: round the block and try again
      if (tr.ai && tr.ai.arrived && J.loops < 2 && this.loop(J)) return;
      if (J.t > 75 || (tr.ai && tr.ai.arrived)) { if (!Traffic.visible(tr.x, tr.z, 0.3) || d2(tr.x, tr.z, Player.x, Player.z) > 160 * 160) this.pullIn(J, P0, true); }
      return;
    }
    if (J.ph === 'stop') {
      // on past its spot at a crawl, far enough to back in on a gentle curve, then stop
      const P0 = this.pose(J), along = (tr.cx - P0.cx) * Math.sin(c.h) + (tr.cz - P0.cz) * Math.cos(c.h);
      if (tr.ai) { if (along < J.stopAt) { tr.ai.hold = 0; tr.ai.cruise = 4; } else tr.ai.hold = 1; }
      // (stopped short of its spot: on in; past it: back in)
      if ((tr.speed < 0.4 && along >= J.stopAt - 4) || J.t > 12) this.pullIn(J, P0, false, along > -1);
      return;
    }
    if (J.ph === 'pull') {
      // along a curve from where it was to its spot, slowing to a stop (or backing in from a standstill)
      const G = J.glide, k = Math.min(1, J.t / G.T), e = G.rev ? smooth01(k) : 1 - (1 - k) * (1 - k);
      const p = this.bez(G, e), q = this.bez(G, Math.min(1, e + 0.01));
      let h = G.h;
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-4) { h = Math.atan2(q[0] - p[0], q[1] - p[1]); if (G.rev) h += Math.PI; }
      tr.h = h; tr.x = p[0] - Math.sin(h) * tr.t.mo; tr.z = p[1] - Math.cos(h) * tr.t.mo;
      tr.vx = tr.vz = tr.w = 0; tr.asleep = true;
      tr.wheelSpin = (tr.wheelSpin || 0) + (G.rev ? -1 : 1) * G.len * (e - (J.e || 0)) / tr.t.wr; J.e = e;
      if (k >= 1) { tr.h = G.h; J.ph = 'out'; J.t = 0; tr.lightsOn = true; this.crewOut(J); }
      return;
    }
    if (J.ph === 'tow') {
      this.carry(J, 1);
      if (J.cruise) return;
      tr.tow.lens.color.setHex(0x3a2400);
      const Lot = IMPOUND.lot, dp = d2(tr.x, tr.z, Player.x, Player.z);
      // at the lot (you followed it all the way: it's in through the gate once you look away), or far off: it's
      // impounded
      if (Lot && d2(tr.cx, tr.cz, (Lot.gate.x0 + Lot.gate.x1) / 2, Lot.gate.z) < 30 * 30) {
        J.gateT = (J.gateT || 0) + dt;
        if (!Traffic.visible(tr.x, tr.z, 0.25) || J.gateT > 45) { this.impound(c, J.L); this.carGone(J); c.remove(); this.free(J); }
        return;
      }
      if (dp > TOW.far * TOW.far || (J.t > 240 && !Traffic.visible(tr.x, tr.z, 0.3))) { this.impound(c, J.L); this.carGone(J); this.end(J); c.remove(); tr.remove(); }
      return;
    }
    tr.vx = tr.vz = tr.w = 0; tr.asleep = true; tr.handbrake = true;
    // (the light bar going round while it works)
    if (tr.tow) tr.tow.lens.color.setHex((Game.time * 3.2) % 1 < 0.5 ? 0xffa21a : 0x3a2400);
    // the driver hurt, run off or picking a fight: the truck stays where it is
    const p = J.ped;
    if (p && (p.removed || p.dead || p.rag || p.state === 'flee' || p.state === 'fight' || p.state === 'fly')) { this.abandon(J); return; }
    if (J.ph === 'out') {
      // the driver walks round to the controls at the back
      if (!p) { J.ph = 'lift'; J.t = 0; return; }
      if (p.state === 'stand' || J.t > 12) { J.ph = 'lift'; J.t = 0; p.state = 'idle'; p.timer = 1e9; p.anim.gest = 0.5; Audio.hydro && Audio.hydro(tr.x, tr.z, 0.6); }
      return;
    }
    if (J.ph === 'lift') {
      if (p) p.wantH = p.standH = Math.atan2(c.cx - p.x, c.cz - p.z);
      // out under the wheels, then up
      const ext = clamp(J.t / 2.2, 0, 1), lift = clamp((J.t - 2.4) / 2.4, 0, 1);
      this.setLift(tr, ext, lift);
      if (J.t > 2.2) { c.towed = tr; this.carry(J, smooth01(lift)); }
      if (J.t > 5.2) {
        J.ph = 'back'; J.t = 0;
        if (p) { const [dx, dz] = doorSpot(tr, 1); p.anim.gest = 0; p.state = 'goto'; p.target = { x: dx, z: dz, then: 'stand' }; }
      }
      return;
    }
    if (J.ph === 'back') {
      this.carry(J, 1);
      if (this.boarded(J) || J.t > 14) this.leave(J);
      return;
    }
  },
  // the driver at his door: in he gets (true when he's in)
  boarded(J) {
    const tr = J.truck, p = J.ped;
    if (!p) return true;
    const [dx, dz] = doorSpot(tr, 1);
    if (Math.hypot(p.x - dx, p.z - dz) > 0.6 && J.t <= 14) return false;
    if (!p.removed) p.remove();
    J.ped = null; tr.hideDriver = false;
    if (tr.doorTarget === 0) { tr.openDoor(true); tr.closeDoorIn(0.7); }
    return true;
  },
  // round the block (right turns, or left ones at the edge of town) and back along the car's street
  loop(J) {
    const tr = J.truck, f = J.from, t = J.to, dx = t[0] - f[0], dz = t[1] - f[1];
    for (const s of [1, -1]) {
      const rx = -dz * s, rz = dx * s, a = [t[0] + rx, t[1] + rz], b = [f[0] + rx, f[1] + rz];
      if (!nodeValid(a[0], a[1]) || !nodeValid(b[0], b[1])) continue;
      Traffic.makeRouteAI(tr, [t, a, b, f, t], 9, J.look);
      J.loops++;
      return true;
    }
    return false;
  },
  bez(G, t) { const u = 1 - t; return [u * u * u * G.p0[0] + 3 * u * u * t * G.p1[0] + 3 * u * t * t * G.p2[0] + t * t * t * G.p3[0], u * u * u * G.p0[1] + 3 * u * u * t * G.p1[1] + 3 * u * t * t * G.p2[1] + t * t * t * G.p3[1]]; },
  // the last few metres by hand: a curve in to the curb, square in front of the car (rev: backing in to it)
  // the cars parked where the truck's going to stop: nobody watching, they were never there; otherwise somebody
  // gets in and drives off
  clearSpot(J, P0, quiet) {
    const tr = J.truck, fx = Math.sin(P0.h), fz = Math.cos(P0.h);
    for (const o of [...Vehicles.list]) {
      if (o === tr || o === J.car || o.isPlayer || !o.parkedSpot || o.dead || o.removed) continue;
      const dx = o.cx - P0.cx, dz = o.cz - P0.cz, al = dx * fx + dz * fz, la = dx * fz - dz * fx;
      if (Math.abs(al) > tr.t.L / 2 + o.t.L / 2 + 0.3 || Math.abs(la) > (tr.t.Wd + o.t.Wd) / 2 + 0.2) continue;
      const vis = Traffic.visible(o.x, o.z, 0.2);
      if (quiet && vis) continue;
      o.parkedSpot.car = null; o.parkedSpot = null;
      if (!vis) { o.remove(); continue; }
      o.parked = false; o.asleep = false; o.handbrake = false;
      Traffic.makeTrafficAI(o, [nearestNode(o.x, o.z), nearestNode(o.x + Math.sin(o.h) * 40, o.z + Math.cos(o.h) * 40)]);
      Traffic.reroute(o); o.traffic = true;
    }
  },
  pullIn(J, P0, jump, rev) {
    const tr = J.truck, fx = Math.sin(P0.h), fz = Math.cos(P0.h);
    this.clearSpot(J, P0, true);
    let v0 = Math.max(2, tr.speed || 0);
    if (jump) { const bx = P0.cx - fx * 12, bz = P0.cz - fz * 12; tr.h = P0.h; tr.x = bx - fx * tr.t.mo; tr.z = bz - fz * tr.t.mo; v0 = 5; }
    const p0 = [tr.cx, tr.cz], p3 = [P0.cx, P0.cz], len = Math.max(0.5, Math.hypot(p3[0] - p0[0], p3[1] - p0[1]));
    const f0 = [Math.sin(tr.h), Math.cos(tr.h)], s = rev ? -1 : 1;
    J.glide = { p0, p1: [p0[0] + s * f0[0] * len / 3, p0[1] + s * f0[1] * len / 3], p2: [p3[0] - s * fx * len / 3, p3[1] - s * fz * len / 3], p3, h: P0.h, len, rev: !!rev, T: rev ? Math.max(3, len / 2.2) : clamp(2 * len / v0, 2.5, 9) };
    tr.ai = null; tr.driver = 'npc'; tr.asleep = true; tr.vx = tr.vz = 0; tr.indicate = rev ? 0 : 1;
    J.ph = 'pull'; J.t = 0; J.e = 0;
  },
  crewOut(J) {
    const tr = J.truck, [cx, cz] = tr.local(tr.t.Wd / 2 + 0.6, tr.tow.z0 + 0.55);
    const p = Peds.fromCar(tr, 1, J.look || this.driverLook(), 'goto', { hide: true, tag: 'tow', noMind: true });
    p.target = { x: cx, z: cz, then: 'stand' }; p.timer = 1e9; p.speed = 1.3;
    J.ped = p; tr.indicate = 0;
    const zl = { hydrant: 'Hydrant. Every time.', bus: 'In the bus stop. Sure.', corner: 'Right on the corner.', driveway: 'Across a driveway. Nice.', sidewalk: 'On the sidewalk. Really.', lane: 'Double parked. Okay.' }[J.L && J.L.zone];
    if (Brain.bark && Math.random() < 0.7) setTimeout(() => { if (!p.removed) Brain.bark(p, pick(['Another one.', 'Okay, let\'s get you hooked up.', zl || 'Another one.']), 1.8); }, 1200);
  },
  // hooked up: off it goes (to the lot if there is one), the car rolling behind
  leave(J) {
    const tr = J.truck, Lot = IMPOUND.lot;
    if (J.ped) this.boarded(Object.assign(J, { t: 99 }));
    tr.hideDriver = false; tr.handbrake = false; tr.asleep = false;
    const n0 = nearestNode(tr.x + Math.sin(tr.h) * 12, tr.z + Math.cos(tr.h) * 12);
    const dest = Lot ? nearestNode((Lot.gate.x0 + Lot.gate.x1) / 2, Lot.gate.z + Lot.gate.out * 12) : null;
    const r = dest ? gridRoute(n0, dest) : null;
    if (r && r.length >= 2) Traffic.makeRouteAI(tr, r, 9.5, J.look);
    else { Traffic.makeTrafficAI(tr, [nearestNode(tr.x, tr.z), n0]); tr.ai.cruise = 9.5; tr.ai.look = J.look; }
    tr.lightsOn = false;
    J.ph = 'tow'; J.t = 0;
    if (J.L) J.L.towed = true;
  },
  // you got there first: the forks come out and the driver goes back to his cab and drives off without it
  letGo(J) {
    const tr = J.truck, c = J.car;
    if (c.towed) this.setDown(J);
    this.setLift(tr, 0, 0);
    if (J.ph !== 'drive' && J.ph !== 'stop') HUD.toast('The tow truck driver shrugs, and drives off without it.');
    if (c.tickets && c.tickets.length) Parking.showTicket(c, true);
    this.carGone(J, true);
    const p = J.ped;
    if (p && !p.removed && !p.dead) {
      const [dx, dz] = doorSpot(tr, 1);
      p.anim.gest = 0; p.state = 'goto'; p.target = { x: dx, z: dz, then: 'stand' };
      J.ph = 'giveup'; J.t = 0;
      return;
    }
    J.ped = null;
    this.end(J); this.free(J);
  },
  giveUp(J) {
    const tr = J.truck, p = J.ped;
    tr.vx = tr.vz = tr.w = 0; tr.asleep = true; tr.handbrake = true;
    if (!tr.removed && p && (p.removed || p.dead || p.rag || p.state === 'flee' || p.state === 'fight' || p.state === 'fly')) { this.abandon(J); return; }
    if (tr.removed || this.boarded(J)) { this.end(J); this.free(J); }
  },
  // the car back on its own wheels
  setDown(J) {
    const c = J.car;
    c.towed = null; c.slope = 0; c.y = groundHeight(c.x, c.z); c.asleep = false; c.onGround = true;
    c.syncVisual(0);
  },
  drop(J) {
    const c = J.car, tr = J.truck;
    if (!c.removed && c.towed) this.setDown(J);
    if (!tr.removed && !tr.dead) { this.setLift(tr, 0, 0); tr.lightsOn = false; if (tr.tow) tr.tow.lens.color.setHex(0x3a2400); }
    tr.towJob = false; tr.towChecked = true;
    if (J.cruise) { this.end(J); return; }
    // (the driver, out at the controls when you took his truck: he runs for it)
    const p = J.ped;
    if (p && !p.removed && !p.dead) { p.state = 'flee'; p.timer = rand(6, 10); p.tag = null; p.flee.x = Player.x; p.flee.z = Player.z; }
    J.ped = null;
    this.end(J);
    this.retow(J, 60);
  },
  // the driver gone (hurt, run off): the truck just sits there
  abandon(J) {
    const tr = J.truck, c = J.car;
    if (!c.removed && c.towed) this.setDown(J);
    const p = J.ped; if (p && !p.removed && !p.dead && p.tag === 'tow') p.tag = null;
    J.ped = null;
    tr.ai = null; tr.driver = null; tr.hideDriver = false; tr.asleep = true; tr.handbrake = true; tr.towJob = false; tr.towChecked = true; tr.lightsOn = false;
    if (tr.tow) tr.tow.lens.color.setHex(0x3a2400);
    this.end(J);
    this.retow(J, 60);
  },
  // out of the world: a cruising truck's car goes with it; a truck that never made it is sent again (you're
  // about); otherwise the car's gone with it, on the lot's books
  lost(J) {
    const tr = J.truck, c = J.car;
    // the car wrecked: the wreck stays where it is, and the truck goes back to work (its driver back in first)
    if (c.dead) { if (!c.removed && c.towed) this.setDown(J); this.end(J); if (!tr.removed) this.giveUpAfterWreck(J); return; }
    if (J.cruise) { if (!c.removed) c.remove(); this.end(J); if (!tr.removed) this.free(J); return; }
    if (tr.removed && !c.removed && (J.ph === 'drive' || J.ph === 'stop') && J.L && d2(c.cx, c.cz, Player.x, Player.z) < 200 * 200) {
      this.end(J); J.L.towCalled = false; J.L.towAt = J.L.t + 10; return;
    }
    if (J.ped && !J.ped.removed) J.ped.remove();
    J.ped = null;
    this.impound(c, J.L);
    this.carGone(J); this.end(J);
    if (!c.removed) c.remove();
    if (!tr.removed) tr.remove();
  },
  // (the car it came for burnt out: the driver gets back in, and off he goes)
  giveUpAfterWreck(J) {
    const tr = J.truck, p = J.ped;
    this.setLift(tr, 0, 0);
    if (!p || p.removed || p.dead) { J.ped = null; this.free(J); return; }
    const [dx, dz] = doorSpot(tr, 1);
    p.anim.gest = 0; p.state = 'goto'; p.target = { x: dx, z: dz, then: 'stand' };
    J.ph = 'giveup'; J.t = 0; this.jobs.push(J);
  },
  // (the car's still where it was: another truck in a while, if it's still somewhere it shouldn't be)
  retow(J, delay) {
    const L = J.L, c = J.car;
    if (J.ph === 'giveup' || !L || Parking.left !== L || c.removed) return;
    const z = Parking.zoneAt(c.cx, c.cz, c.h, c), Z = PARKING.zones[z];
    L.zone = z; L.towCalled = false; L.towed = false; L.towAt = Z && Z.tow ? L.t + delay : Infinity;
  },
  // the job's done with the car (its record in Parking too, if it was the one you left)
  carGone(J, keep) {
    if (J.L && Parking.left === J.L && !keep) Parking.left = null;
    J.car.towing = null; if (J.L) J.L.towing = null;
  },
  end(J) {
    const i = this.jobs.indexOf(J); if (i >= 0) this.jobs.splice(i, 1);
    if (J.car) J.car.towing = null; if (J.L) J.L.towing = null;
  },
  // the truck back to work in traffic (the same driver at the wheel)
  free(J) {
    const tr = J.truck;
    const i = this.jobs.indexOf(J); if (i >= 0) this.jobs.splice(i, 1);
    if (tr.removed || tr.dead || tr.isPlayer || tr.driver === 'player') return;
    this.setLift(tr, 0, 0);
    tr.asleep = false; tr.handbrake = false; tr.lightsOn = false; tr.hideDriver = false; tr.indicate = 0;
    tr.towJob = false; tr.towChecked = true;
    if (tr.tow) tr.tow.lens.color.setHex(0x3a2400);
    Traffic.makeTrafficAI(tr, [nearestNode(tr.x, tr.z), nearestNode(tr.x + Math.sin(tr.h) * 40, tr.z + Math.cos(tr.h) * 40)]);
    Traffic.reroute(tr);
    if (J.look) { tr.ai.look = J.look; tr.drvLook = J.look; }
    tr.traffic = true;
  },
  // ---------- the impound ----------
  // the car's on the lot's books: what it is (and whose), what it'll cost
  impound(v, L) {
    const D = Save.d, list = D.impound || (D.impound = []);
    const Z = L && PARKING.zones[L.zone];
    const tickets = (v.tickets || []).reduce((a, t) => a + t.fine, 0);
    const rec = { id: (D.impoundN = (D.impoundN || 0) + 1), type: v.type, color: (v.mods && v.mods.color0) || v.color, mods: v.mods ? JSON.parse(JSON.stringify(v.mods)) : null, owned: v.owned || null, at: +Parking.hours().toFixed(2), why: Z ? Z.why : 'parking where you shouldn\'t', tickets, dirt: v.dirt || 0 };
    list.push(rec);
    // (old ones that weren't yours get crushed, so the lot doesn't fill up)
    while (list.length > TOW.keep) { const k = list.findIndex(r => !r.owned); list.splice(k >= 0 ? k : 0, 1); }
    if (v.owned) { const c = D.home.cars.find(k => k.id === v.owned); if (c) c.impound = rec.id; if (Homes.cars) Homes.cars.delete(v.owned); }
    Save.d.stats.towed = (Save.d.stats.towed || 0) + 1;
    HUD.toast(`Your ${v.t.name} has been towed: it's at the city impound lot in the Ironworks (on the map).`);
    HUD.hint('impound', 'Towed cars go to the city impound lot in the Ironworks. Pay at the attendant\'s window by the gate: the tow, storage by the day and any tickets.');
    Save.write();
    return rec;
  },
  cost(rec) { const days = Math.max(0, Math.floor((Parking.hours() - rec.at) / 24)); return { tow: TOW.fee, store: days * TOW.perDay, tickets: rec.tickets || 0, total: TOW.fee + days * TOW.perDay + (rec.tickets || 0), days }; },
  // the lot's cars, while you're near it
  lotTick(dt) {
    const Lot = IMPOUND.lot; if (!Lot) return;
    const list = Save.d.impound || [], cx = (Lot.x0 + Lot.x1) / 2, cz = Lot.row, dd = d2(cx, cz, Player.x, Player.z);
    for (const s of Lot.spots) if (s.v && (s.v.removed || s.v.dead)) s.v = null;
    if (dd > TOW.far * TOW.far) { for (const s of Lot.spots) if (s.v && !s.v.isPlayer && s.v.impound) { s.v.remove(); s.v = null; } return; }
    if (dd < TOW.near * TOW.near) for (const rec of list) {
      if (Lot.spots.some(s => s.v && s.v.impound === rec.id)) continue;
      const s = Lot.spots.find(q => !q.v); if (!s) break;
      if (Vehicles.list.some(o => d2(o.x, o.z, s.x, s.z) < 2.5 * 2.5)) continue;
      const v = Vehicles.spawn(rec.type, s.x, s.z, s.h, { parked: true, color: rec.color });
      if (rec.mods && typeof Mods !== 'undefined') Mods.apply(v, JSON.parse(JSON.stringify(rec.mods)));
      v.impound = rec.id; v.alarm = false; v.missionCar = true; v.dirt = rec.dirt || 0; v.mud = 0;
      s.v = v;
    }
    // into one you haven't paid for: that's stealing it back
    const pv = Player.vehicle;
    if (pv && pv.impound) {
      const i = list.findIndex(r => r.id === pv.impound);
      pv.impound = null; pv.missionCar = false;
      if (i >= 0) { const rec = list[i]; list.splice(i, 1); if (rec.owned) { const c = Save.d.home.cars.find(k => k.id === rec.owned); if (c) { c.impound = null; Homes.own(pv, c); } } }
      Police.addHeat(2, 2, { x: pv.x, z: pv.z });
      HUD.toast('Driving it out without paying: the attendant\'s on the phone to the police.');
    }
  },
  // the attendant, at the window while you're about
  attendant() {
    const Lot = IMPOUND.lot; if (!Lot) return;
    const d = d2(Lot.window.x, Lot.window.z, Player.x, Player.z), a = this.att;
    // (hurt or run off: nobody's at the window till you've been away a while)
    if (a && (a.removed || a.dead || a.rag || (a.state !== 'idle' && a.state !== 'stand'))) { if (!a.removed && !a.dead && a.tag === 'impound') a.tag = null; this.att = null; this.attGone = true; return; }
    if (this.attGone && d > 150 * 150) this.attGone = false;
    if (!a && !this.attGone && d < 120 * 120) {
      const out = Lot.gate.out, b = Lot.booth, wz = out > 0 ? b.z1 : b.z0;
      const look = fillLook({ shirt: pick(['#3a5a8a', '#5a5f66', '#7a8a9a']), jacket: false, hat: Math.random() < 0.4 ? 'cap' : false, hatCol: '#1a2a4a', carry: null, phone: false, wealth: 1 });
      this.att = Peds.spawnAt(Lot.window.x, wz - out * 0.95, { look, h: Lot.window.h + Math.PI, state: 'idle', tag: 'impound', noMind: true });
      this.att.timer = 1e9;
    } else if (a && d > 200 * 200) { a.remove(); this.att = null; }
    else if (a && a.state === 'idle') a.wantH = a.standH = Lot.window.h + Math.PI;
  },
  // the attendant's window
  windowNear() { const Lot = IMPOUND.lot; if (!Lot || Player.vehicle || Player.state !== 'foot') return false; return d2(Lot.window.x, Lot.window.z, Player.x, Player.z) < 1.7 * 1.7; },
  prompt(key) {
    if (!this.windowNear()) return null;
    if (!this.att) return 'City impound: nobody at the window';
    const n = (Save.d.impound || []).length;
    return n ? `${key('E')} City impound: get your car back (${n} here)` : 'City impound: nothing of yours here';
  },
  interact() {
    if (!this.windowNear() || !this.att) return false;
    const list = Save.d.impound || [];
    if (!list.length) { HUD.toast('"Nothing under your name. Have a nice day."'); return true; }
    HUD.openShop('custom', {
      title: 'City impound',
      sub: 'The tow, storage by the day, and any tickets on it. Pay and the keys are yours; the car\'s in the lot.',
      items: () => (Save.d.impound || []).map(rec => { const C = this.cost(rec); return { id: 'imp' + rec.id, name: `${VTYPES[rec.type] ? VTYPES[rec.type].name : rec.type}${rec.owned ? ' (yours, from home)' : ''}`, desc: `Towed for ${rec.why}: tow ${fmtMoney(C.tow)}${C.days ? ` + ${C.days} day${C.days > 1 ? 's' : ''} storage ${fmtMoney(C.store)}` : ''}${C.tickets ? ` + tickets ${fmtMoney(C.tickets)}` : ''}`, price: C.total, keepOpen: true, custom: () => this.pay(rec) }; }),
    });
    return true;
  },
  pay(rec) {
    const list = Save.d.impound || [], i = list.indexOf(rec);
    if (i < 0) return;
    list.splice(i, 1);
    Save.d.stats.impoundPaid = (Save.d.stats.impoundPaid || 0) + 1;
    const Lot = IMPOUND.lot, s = Lot.spots.find(q => q.v && q.v.impound === rec.id);
    let v = s ? s.v : null;
    if (!v) { const q = Lot.spots.find(q => !q.v) || Lot.spots[0]; v = Vehicles.spawn(rec.type, q.x, q.z, q.h, { parked: true, color: rec.color }); if (rec.mods && typeof Mods !== 'undefined') Mods.apply(v, JSON.parse(JSON.stringify(rec.mods))); v.dirt = rec.dirt || 0; q.v = v; }
    v.impound = null; v.missionCar = false; v.alarm = false;
    if (rec.owned) { const c = Save.d.home.cars.find(k => k.id === rec.owned); if (c) { c.impound = null; Homes.own(v, c); } }
    HUD.toast(`Here are your keys. The ${v.t.name} is in the lot.`);
    Save.write();
  },
  blips() {
    const Lot = IMPOUND.lot, n = (Save.d.impound || []).length;
    if (!Lot || !n) return [];
    return [{ x: Lot.window.x, z: Lot.window.z, glyph: 'P', color: '#f2a020', name: 'City impound', desc: `${n} of your cars here: pay at the window by the gate` }];
  },
  // ---------- wreckers at work round the city ----------
  // a wrecker that turns up in traffic sometimes has somebody's car behind it already
  trafficTick(force) {
    for (const v of Vehicles.list) {
      if (v.type !== 'tow' || v.towJob || v.towChecked || !v.traffic || v.dead) continue;
      v.towChecked = true;
      if (!force && (Math.random() > 0.55 || Traffic.visible(v.x, v.z, 0.3))) continue;
      const type = pick(['sedan', 'compact', 'suv', 'coupe', 'sedan', 'muscle', 'pickup']), T = VTYPES[type];
      const [bx, bz] = v.local(0, v.tow.z0 - TOW.reach - (T.L / 2 - T.ohF) - T.mo);
      const c = Vehicles.spawn(type, bx, bz, v.h, { parked: true });
      c.dirt = Math.round(rand(0, 0.8) * 5) / 5;
      const J = { truck: v, car: c, L: null, ph: 'tow', t: 0, look: v.ai && v.ai.look, cruise: true };
      this.setLift(v, 1, 1);
      c.towed = v; c.towing = J; v.towJob = true;
      this.jobs.push(J);
      this.carry(J, 1);
    }
  },
  // ---------- the lot, drawn ----------
  // the attendant's booth (a window on the street side, a sign over it), the sign on the fence by the gate, two
  // flood lights on poles
  initGfx() {
    const Lot = IMPOUND.lot; if (!Lot) return;
    const pb = new PBRBuilder(), gl = new PBRBuilder(), b = Lot.booth, Y = CURB, out = Lot.gate.out, wz = out > 0 ? b.z1 : b.z0, bz = out > 0 ? b.z0 : b.z1;
    const white = _c('#e8e6de'), dark = _c('#2a2c30'), floor = _c('#8a8478'), wood = _c('#7a5a3a');
    const t = 0.12, wx = Lot.window.x, w0 = wx - 0.65, w1 = wx + 0.65, sy0 = Y + 1.08, sy1 = Y + 1.98, zz = (a, c) => [Math.min(a, c), Math.max(a, c)];
    // the walls: the street side round its window, the back round its door, the ends
    const [sz0, sz1] = zz(wz, wz - out * t), [kz0, kz1] = zz(bz, bz + out * t);
    pb.box(b.x0, b.x1, Y, sy0, sz0, sz1, white, RM.stucco, true); pb.box(b.x0, b.x1, sy1, b.h, sz0, sz1, white, RM.stucco);
    pb.box(b.x0, w0, sy0, sy1, sz0, sz1, white, RM.stucco); pb.box(w1, b.x1, sy0, sy1, sz0, sz1, white, RM.stucco);
    pb.box(b.x0, b.door.x0, Y, b.h, kz0, kz1, white, RM.stucco, true); pb.box(b.door.x1, b.x1, Y, b.h, kz0, kz1, white, RM.stucco, true);
    pb.box(b.door.x0, b.door.x1, Y + 2.1, b.h, kz0, kz1, white, RM.stucco);
    pb.box(b.x0, b.x0 + t, Y, b.h, b.z0, b.z1, white, RM.stucco, true); pb.box(b.x1 - t, b.x1, Y, b.h, b.z0, b.z1, white, RM.stucco, true);
    // the roof over it, the floor, the counter inside the window and the little shelf outside it
    pb.box(b.x0 - 0.2, b.x1 + 0.2, b.h, b.h + 0.18, b.z0 - 0.2, b.z1 + 0.2, dark, [0.5, 0.3], true);
    pb.box(b.x0 + t, b.x1 - t, Y, Y + 0.03, b.z0 + 0.05, b.z1 - 0.05, floor, [0.8, 0]);
    pb.box(w0 - 0.2, w1 + 0.2, Y + 0.98, Y + 1.04, ...zz(wz - out * t, wz - out * 0.62), wood, [0.6, 0]);
    pb.box(w0 - 0.2, w1 + 0.2, Y + 0.08, Y + 0.98, ...zz(wz - out * 0.5, wz - out * 0.6), wood, [0.7, 0]);
    pb.box(w0 - 0.05, w1 + 0.05, sy0 - 0.04, sy0, ...zz(wz, wz + out * 0.3), dark, [0.5, 0.3]);
    // a light panel in the ceiling
    gl.box(b.x0 + 0.5, b.x1 - 0.5, b.h - 0.04, b.h - 0.02, ...zz(wz - out * 0.4, wz - out * 1.4), _c('#fff4dc'), [0, 0]);
    // the glass in the window
    const gm = new THREE.MeshStandardMaterial({ color: 0x9ab0b8, transparent: true, opacity: 0.18, roughness: 0.04, metalness: 0.2, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(w1 - w0, sy1 - sy0), gm); gp.position.set(wx, (sy0 + sy1) / 2, wz - out * t / 2); scene.add(gp);
    // the flood lights on their poles at the lot's corners
    for (const x of [Lot.x0 + 0.6, Lot.x1 - 0.6]) { const z = out > 0 ? Lot.z0 + 0.6 : Lot.z1 - 0.6; pb.cyl(x, z, 0.09, 0.07, Y, Y + 6.5, dark, RM.metal, 8); pb.box(x - 0.35, x + 0.35, Y + 6.4, Y + 6.7, z - 0.18, z + 0.18, dark, RM.metal); gl.box(x - 0.3, x + 0.3, Y + 6.38, Y + 6.4, z - 0.14, z + 0.14, _c('#fff4dc'), [0, 0]); }
    const add = (B, mat) => { const m = new THREE.Mesh(B.build(), mat); m.castShadow = mat !== this.glowMat(); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); };
    add(pb, this.gearMat()); add(gl, this.glowMat());
    // the sign over the window, and one on the fence by the gate
    const tex = this.signTex();
    const sm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.15 });
    if (StationsGfx.signMats) StationsGfx.signMats.push(sm);
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.58), sm); s1.position.set((b.x0 + b.x1) / 2, b.h - 0.38, wz + out * 0.015); s1.rotation.y = out > 0 ? 0 : Math.PI; scene.add(s1);
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.86), sm); s2.position.set(Lot.gate.x0 - 2.4, Y + 1.7, Lot.gate.z + out * 0.06); s2.rotation.y = out > 0 ? 0 : Math.PI; scene.add(s2);
    LampMap.fronts.push([Lot.x0 + 1, out > 0 ? Lot.z0 + 0.5 : Lot.z1 - 0.5, Lot.x1 - 1, out > 0 ? Lot.z0 + 0.5 : Lot.z1 - 0.5, 0, out, 2]);
  },
  glowMat() { return this._glow || (this._glow = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff })); },
  signTex() {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = '#f2efe4'; g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#1a3a6a'; g.fillRect(0, 0, 512, 16); g.fillRect(0, 112, 512, 16);
    g.fillStyle = '#1a3a6a'; g.font = '800 54px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CITY IMPOUND', 256, 54);
    g.fillStyle = '#a8261e'; g.font = '700 22px "Oswald", Arial, sans-serif'; g.fillText('TOWED VEHICLES · PAY AT WINDOW', 256, 92);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
};
