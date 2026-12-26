// ============================================================
// Emergency services. Someone killed in the street: a little later an ambulance comes in with its lights and
// siren and pulls up, and two paramedics get out. They kneel and work on the victim (one doing compressions, the
// other on the radio), cover them, lift them onto a stretcher, wheel it to the back of the ambulance and drive
// away. A car that goes up in flames brings a fire engine: the crew get down, run hoses out, put the fire out,
// and pack up and go. They come in along the roads from out of sight, traffic pulls over for the siren, and
// gunfire close by sends them running.
// ============================================================
const MEDIC_LINES = {
  arrive: ['Paramedics! Coming through.', 'Make some room, please.', 'Okay, let\'s see what we\'ve got.'],
  check: ['Sir? Can you hear me?', 'No pulse. Starting compressions.', 'Stay with me, come on.'],
  radio: ['Medic four on scene. One down.', 'Dispatch, we\'re on scene.', 'We need the coroner at this location.'],
  cover: ['There\'s nothing more we can do.', 'Okay. Call it.', 'Get the stretcher.'],
  lift: ['On three. One, two, three.', 'Easy. Watch the curb.'],
};
const FIRE_LINES = {
  arrive: ['Fire department! Stand back!', 'Everybody back, please!', 'Get that line out!'],
  spray: ['Water on!', 'Hit the engine compartment!', 'Keep it on the base of the fire.'],
  out: ['Fire\'s out.', 'That\'s knocked down.', 'Okay, we\'re good here.'],
};
// the crews' clothes: paramedics in navy, firefighters in tan turnout gear with bright bands
function medicLook() { return fillLook({ shirt: '#1d2a44', pants: '#1d2a44', jacket: false, hat: false, carry: null, phone: false, noPhone: true, collar: true, pattern: 0, shoe: 'boot', wealth: 1 }); }
function fireLook() { return fillLook({ shirt: '#b89a52', pants: '#b89a52', jacket: true, jacketCol: '#b89a52', hat: false, carry: null, phone: false, noPhone: true, pattern: 0, shoe: 'boot', wealth: 1 }); }
const Emergency = {
  calls: [], gurneys: [], scanT: 2,
  update(dt) {
    if ((this.scanT -= dt) <= 0) { this.scanT = 1; this.scan(); }
    for (const C of this.calls) this.run(C, dt);
    for (let i = this.calls.length - 1; i >= 0; i--) if (this.calls[i].done) this.calls.splice(i, 1);
    this.updateGurneys(dt);
  },
  // anyone dead, or any car burning, near the player that nobody has called in yet
  scan() {
    if (Game.over || Game.state !== 'play') return;
    const px = Player.x, pz = Player.z;
    if (this.calls.filter(C => C.kind === 'medic').length < 2) {
      for (const p of Peds.list) {
        if (!p.dead || p.ems || p.removed || p.deadT < 5 || p.tag === 'mission') continue;
        if (d2(p.x, p.z, px, pz) > 130 * 130 || groundHeight(p.x, p.z) < WATER_Y - 0.3) continue;
        // (one call for everyone down in the same place)
        const vict = Peds.list.filter(q => q.dead && !q.ems && !q.removed && q.tag !== 'mission' && d2(q.x, q.z, p.x, p.z) < 16 * 16).slice(0, 3);
        for (const q of vict) { q.ems = true; q.emsHold = true; }
        this.calls.push({ kind: 'medic', x: p.x, z: p.z, victims: vict, wait: rand(12, 24), st: 'wait', crew: [] });
        break;
      }
    }
    if (this.calls.filter(C => C.kind === 'fire').length < 2) {
      for (const v of Vehicles.list) {
        if (!v.dead || v.ems || !(v.wreckFire > 8) || v.t.air || v.t.boat || v.isPlayer) continue;
        if (d2(v.x, v.z, px, pz) > 150 * 150 || groundHeight(v.x, v.z) < WATER_Y - 0.3) continue;
        v.ems = true;
        this.calls.push({ kind: 'fire', x: v.x, z: v.z, car: v, wait: rand(8, 16), st: 'wait', crew: [] });
        break;
      }
    }
  },
  // where to stop: on the road nearest the scene, part-way along the block (A..B: that stretch's junctions)
  stopPoint(x, z) {
    const tryAxis = (ns) => {
      if (ns) {
        const i = Math.round(x / P), j0 = Math.floor(z / P), j1 = j0 + 1;
        if (!nodeValid(i, j0) || !nodeValid(i, j1)) return null;
        return { x: i * P, z: clamp(z, j0 * P + HR + 5, j1 * P - HR - 5), A: [i, j0], B: [i, j1], d: Math.abs(x - i * P) };
      }
      const j = Math.round(z / P), i0 = Math.floor(x / P), i1 = i0 + 1;
      if (!nodeValid(i0, j) || !nodeValid(i1, j)) return null;
      return { x: clamp(x, i0 * P + HR + 5, i1 * P - HR - 5), z: j * P, A: [i0, j], B: [i1, j], d: Math.abs(z - j * P) };
    };
    const a = tryAxis(true), b = tryAxis(false);
    return a && b ? (a.d < b.d ? a : b) : a || b;
  },
  // the unit sets off from somewhere out of sight, routed to one end of the scene's block and on along it
  dispatch(C) {
    const st = this.stopPoint(C.x, C.z);
    if (!st) return false;
    const type = C.kind === 'fire' ? 'firetruck' : 'ambulance';
    for (let k = 0; k < 14; k++) {
      const a = rand(0, TAU), r = rand(130, 220);
      const n = nearestNode(C.x + Math.cos(a) * r, C.z + Math.sin(a) * r);
      if (!n) continue;
      const x = n[0] * P, z = n[1] * P;
      // (out of sight, but not so far out that the traffic clean-up takes it straight away)
      const dp = d2(x, z, Player.x, Player.z);
      if (dp < 95 * 95 || dp > 225 * 225) continue;
      if (Traffic.visible(x, z, 0.35) && lineOfSight(camera.position.x, camera.position.z, x, z)) continue;
      if (Vehicles.list.some(o => d2(o.x, o.z, x, z) < 14 * 14)) continue;
      // come along the block from whichever end is nearer
      const ra = gridRoute(n, st.A), rb = gridRoute(n, st.B);
      let route = null;
      if (ra && (!rb || ra.length <= rb.length)) route = ra.concat([st.B]);
      else if (rb) route = rb.concat([st.A]);
      if (!route) continue;
      if (route.length < 2) continue;
      // (the route mustn't double back on itself at the scene's block)
      const m = route.length;
      if (m >= 3 && route[m - 3][0] === route[m - 1][0] && route[m - 3][1] === route[m - 1][1]) route.splice(m - 2, 1);
      const v = Vehicles.spawn(type, x, z, Math.atan2(route[1][0] * P - x, route[1][1] * P - z));
      Traffic.makeRouteAI(v, route, type === 'firetruck' ? 13 : 16, C.kind === 'fire' ? fireLook() : medicLook());
      v.siren = true; v.emsCall = C; v.paxLook = C.kind === 'fire' ? fireLook() : medicLook();
      C.unit = v; C.st = 'drive'; C.t = 0; C.stop = st;
      return true;
    }
    return false;
  },
  run(C, dt) {
    C.t = (C.t || 0) + dt;
    const v = C.unit;
    // gone wrong: the unit wrecked, or taken (by you), or the scene left far behind
    if (v && (v.dead || v.removed || v.isPlayer || v.driver === 'player')) { this.end(C, true); return; }
    if (d2(C.x, C.z, Player.x, Player.z) > 260 * 260) { this.end(C, true); return; }
    if (C.st === 'wait') {
      // (they hold back while the shooting's still going on)
      if ((C.wait -= dt) > 0 || (Police.heatLevel >= 3 && d2(C.x, C.z, Player.x, Player.z) < 70 * 70)) return;
      if (C.kind === 'medic' && !C.victims.some(p => !p.removed)) { this.end(C); return; }
      if (C.kind === 'fire' && (C.car.removed || !(C.car.wreckFire > 0))) { this.end(C); return; }
      if (!this.dispatch(C)) C.wait = 3;
      return;
    }
    if (C.st === 'drive') {
      const s = C.stop, ai = v.ai;
      // (held up behind something: down the middle of the road for a bit, as emergency vehicles do)
      if (!ai.arrived) {
        C.slowT = v.speed < 0.6 ? (C.slowT || 0) + dt : 0;
        if (C.slowT > 3 && !C.mid) { C.mid = 6; ai.offset = 0.6; ai.path = buildLanePath(ai.route, 0.6); }
        if (C.mid && (C.mid -= dt) <= 0) { C.mid = 0; ai.offset = v.t.Wd > 2.1 ? 2.75 : LANE; ai.path = buildLanePath(ai.route, ai.offset); }
      }
      // pull up: brake once it's on the scene's block and closing on the spot (or it's been too long)
      const ns = s.A[0] === s.B[0], onBlock = ns ? Math.abs(v.x - s.A[0] * P) < HR + 1 : Math.abs(v.z - s.A[1] * P) < HR + 1;
      if (!v.ai.arrived && ((onBlock && d2(v.x, v.z, s.x, s.z) < 22 * 22) || C.t > 100)) { v.ai.arrived = true; v.siren = false; v.lightsOn = true; }
      // (and only climb down once it has stopped)
      if (v.ai.arrived && v.speed < 0.6) {
        v.siren = false; v.lightsOn = true;
        C.st = 'work'; C.t = 0;
        // the crew climb down
        const look1 = v.ai.look || (C.kind === 'fire' ? fireLook() : medicLook()), look2 = v.paxLook || look1;
        for (const [side, look] of [[1, look1], [-1, look2]]) {
          const p = Peds.fromCar(v, side, look, 'ems', { tag: 'ems', noMind: true, hide: true });
          p.job = { C, role: side > 0 ? 0 : 1, ph: 'go', t: 0 };
          C.crew.push(p);
        }
        if (C.kind === 'fire') { const p = Peds.fromCar(v, -1, fireLook(), 'ems', { tag: 'ems', noMind: true }); p.job = { C, role: 2, ph: 'go', t: 0 }; C.crew.push(p); }
      }
      return;
    }
    if (C.st === 'work') {
      C.crew = C.crew.filter(p => !p.removed);
      // everyone back aboard: off they go (no siren)
      if (!C.crew.length) {
        v.lightsOn = false; v.hideDriver = false;
        if (C.stop) Traffic.makeTrafficAI(v, [C.stop.A, C.stop.B]);
        Traffic.reroute(v);
        v.traffic = true; v.emsCall = null;
        C.done = true;
      }
    }
  },
  // the call's over (or called off): release whoever is left
  end(C, abort) {
    for (const p of C.victims || []) if (!p.removed) p.emsHold = false;
    for (const p of C.crew) if (!p.removed && p.state === 'ems') { p.state = 'flee'; p.timer = rand(5, 9); p.flee.x = Player.x; p.flee.z = Player.z; p.tag = null; }
    if (C.gurney) this.dropGurney(C.gurney);
    for (const h of C.hoses || []) scene.remove(h);
    if (C.unit && !C.unit.removed && !C.unit.isPlayer && C.unit.driver !== 'player') {
      C.unit.lightsOn = false;
      if (abort && C.unit.ai && !C.unit.dead) { C.unit.siren = false; C.unit.traffic = true; }
    }
    C.done = true;
  },
  // gunfire or an explosion close to a scene: the crews run for it
  heard(kind, x, z) {
    if (kind !== 'gunshot' && kind !== 'explosion' && kind !== 'marksman') return;
    for (const C of this.calls) if (C.st === 'work' && d2(C.x, C.z, x, z) < 45 * 45) this.end(C, true);
  },
  // ---------- the crews at work (from Ped.update, state 'ems') ----------
  ai(p, dt) {
    const J = p.job;
    // (the working city's crews borrow the same state: a garbage collector, a delivery driver)
    if (J && J.garbage) { Garbage.crew(p, J, dt); return; }
    if (J && J.delivery) { Deliveries.crew(p, J, dt); return; }
    // (back to their post after a fright, or over to a car worth a closer look: Brain)
    if (J && (J.back || J.admire)) { Brain.walkBack(p, J, dt); return; }
    if (J && J.cityjob) { CityJobs.crew(p, J, dt); return; }
    if (J && J.roadside) { Wear.crew(p, J, dt); return; }
    if (J && J.market) { Market.crew(p, J, dt); return; }
    if (J && J.barber) { Barber.crew(p, J, dt); return; }
    if (J && J.laundry) { Laundry.crew(p, J, dt); return; }
    if (J && J.cinema) { Cinema.crew(p, J, dt); return; }
    if (J && J.bowl) { Bowling.crew(p, J, dt); return; }
    if (J && J.hotel) { Hotel.crew(p, J, dt); return; }
    if (J && J.pier) { Pier.crew(p, J, dt); return; }
    if (J && J.marina) { Marina.crew(p, J, dt); return; }
    if (J && !J.C) { p.state = 'idle'; p.timer = 2; p.tag = null; p.job = null; return; }
    if (!J || J.C.done) { p.state = 'idle'; p.timer = 2; p.tag = null; return; }
    J.t += dt;
    const C = J.C, v = C.unit;
    if (C.kind === 'medic') this.medic(p, J, C, v, dt); else this.fire(p, J, C, v, dt);
  },
  // walk (or jog) toward a point; true once there
  walkTo(p, x, z, sp, dt) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    // (somewhere they can't quite reach, a parked car in the way say: near enough is good enough)
    if (p._wk === undefined || Math.abs(p._wkX - x) + Math.abs(p._wkZ - z) > 0.5) { p._wk = d; p._wkT = 0; p._wkX = x; p._wkZ = z; }
    if (d < p._wk - 0.05) { p._wk = d; p._wkT = 0; } else p._wkT += dt;
    if (d < 0.18 || (p._wkT > 1.5 && d < 3) || p._wkT > 6) { p._wk = undefined; return true; }
    const s = Math.min(d, sp * dt);
    p.x += dx / d * s; p.z += dz / d * s; p.wantH = Math.atan2(dx, dz);
    return false;
  },
  medic(p, J, C, v, dt) {
    const a = p.anim;
    const vic = C.victims.find(q => !q.removed && !q.covered) || null;
    if (J.ph === 'go') {
      p.crouched = false; a.cprW = damp(a.cprW || 0, 0, 6, dt);
      if (!vic) { J.ph = C.gurney ? 'wheel' : 'board'; return; }
      if (J.t < 0.1 && J.role === 0) Brain.bark(p, pick(MEDIC_LINES.arrive), 2.4, 'call');
      // kneel at the victim's side (the two of them either side)
      const pl = vic.rig.pts, vx = pl[J_PEL * 3], vz = pl[J_PEL * 3 + 2], hx = pl[J_HEAD * 3], hz = pl[J_HEAD * 3 + 2];
      const ax = hx - vx, az = hz - vz, al = Math.hypot(ax, az) || 1, sx = -az / al, sz = ax / al;
      const side = J.role === 0 ? 1 : -1, tx = vx + ax / al * 0.25 + sx * side * 0.62, tz = vz + az / al * 0.25 + sz * side * 0.62;
      if (this.walkTo(p, tx, tz, d2(p.x, p.z, tx, tz) > 25 ? 3.2 : 1.4, dt)) { J.ph = 'treat'; J.t = 0; J.vic = vic; J.face = Math.atan2(vx - p.x, vz - p.z); }
      return;
    }
    if (J.ph === 'treat') {
      p.crouched = true; p.wantH = J.face;
      // compressions, or kneeling on the radio
      // (the first of the crew still at work leads: compressions; the other kneels on the radio)
      const lead = C.crew.find(m => !m.removed && m.state === 'ems' && m.job && m.job.ph === 'treat') === p;
      if (lead) { a.cprW = damp(a.cprW || 0, J.t > 1.2 ? 1 : 0, 4, dt); a.call = 0; }
      else { a.call = 1; a.cprW = damp(a.cprW || 0, 0, 4, dt); }
      if (lead && J.t > 1.5 && !J.said) { J.said = true; Brain.bark(p, pick(MEDIC_LINES.check), 2.6, 'calm'); }
      if (!lead && J.t > 3.2 && !J.said) { J.said = true; Brain.bark(p, pick(MEDIC_LINES.radio), 2.8, 'calm'); }
      if (J.t > 11 && lead) {
        // nothing more to be done: covered, onto the stretcher
        Brain.bark(p, pick(MEDIC_LINES.cover), 2.4, 'calm');
        const q = J.vic;
        if (q && !q.removed) {
          q.covered = true;
          const pl = q.rig.pts;
          const g = this.makeGurney(pl[J_PEL * 3], pl[J_PEL * 3 + 2], Math.atan2(v.x - pl[J_PEL * 3], v.z - pl[J_PEL * 3 + 2]));
          C.gurney = C.gurney || g; if (C.gurney !== g) this.dropGurney(g);
          C.gurney.load = (C.gurney.load || 0) + 1;
          q.remove();
        }
        for (const m of C.crew) if (m.job) { m.job.ph = 'go'; m.job.t = 0.2; }
      }
      return;
    }
    if (J.ph === 'wheel') {
      p.crouched = false; a.cprW = damp(a.cprW || 0, 0, 6, dt); a.call = 0;
      const g = C.gurney;
      if (!g) { J.ph = 'board'; return; }
      // one at each end; the stretcher rolls to the back doors
      const [rx, rz] = v.local(0, -v.t.L / 2 - 1.6);
      const front = C.crew.find(m => !m.removed && m.state === 'ems' && m.job && m.job.ph === 'wheel') === p;
      if (front) {
        if (J.t > 0.4 && J.t < 0.5) Brain.bark(p, pick(MEDIC_LINES.lift), 2.2, 'calm');
        const dx = rx - g.x, dz = rz - g.z, d = Math.hypot(dx, dz);
        if (J.t > 1.2) {
          if (d > 0.3) { const s = Math.min(d, 1.25 * dt); g.x += dx / d * s; g.z += dz / d * s; g.h = dampAngle(g.h, Math.atan2(dx, dz), 4, dt); }
          else g.atDoor = true;
        }
      }
      const ex = Math.sin(g.h), ez = Math.cos(g.h), end = front ? 1.45 : -1.45;
      p.x = damp(p.x, g.x + ex * end, 8, dt); p.z = damp(p.z, g.z + ez * end, 8, dt);
      p.wantH = g.h;
      if (g.atDoor) {
        // into the back, and the doors shut
        g.slide = (g.slide || 0) + dt;
        g.x += Math.sin(v.h) * dt * 1.4; g.z += Math.cos(v.h) * dt * 1.4; g.h = dampAngle(g.h, v.h, 6, dt);
        if (g.slide > 1.6) { this.dropGurney(g); C.gurney = null; Audio.door(false, v.x, v.z); }
      }
      return;
    }
    if (J.ph === 'board') {
      a.cprW = 0; a.call = 0; p.crouched = false;
      const side = J.role === 0 ? 1 : -1, [sx, sz] = doorSpot(v, side);
      if (this.walkTo(p, sx, sz, 1.6, dt)) {
        if (side === 1) { v.hideDriver = false; if (v.doorTarget === 0) { v.openDoor(true); v.closeDoorIn(0.7); } }
        p.remove();
      }
    }
  },
  fire(p, J, C, v, dt) {
    const a = p.anim, car = C.car;
    const burning = car && !car.removed && car.wreckFire > 0;
    if (J.ph === 'go') {
      a.hoseW = damp(a.hoseW || 0, 0, 6, dt);
      if (!burning) { J.ph = 'board'; return; }
      if (J.t < 0.1 && J.role === 0) Brain.bark(p, pick(FIRE_LINES.arrive), 2.4, 'call');
      // a ring round the wreck, on the side the engine's on
      const ba = Math.atan2(v.x - car.x, v.z - car.z) + (J.role - 1) * 0.55, r = 5.5 + J.role * 0.4;
      const tx = car.x + Math.sin(ba) * r, tz = car.z + Math.cos(ba) * r;
      if (this.walkTo(p, tx, tz, 3.0, dt)) { J.ph = 'spray'; J.t = 0; this.layHose(C, p, v); }
      return;
    }
    if (J.ph === 'spray') {
      p.wantH = Math.atan2(car.x - p.x, car.z - p.z);
      a.hoseW = damp(a.hoseW || 0, 1, 4, dt);
      if (!burning) {
        if (!C.outSaid) { C.outSaid = true; Brain.bark(p, pick(FIRE_LINES.out), 2.4, 'calm'); FX.smoke(car.x, car.y + 1.2, car.z, 0.05, 1.6); }
        if (J.t > 2) { J.ph = 'board'; J.t = 0; }
        return;
      }
      J.t2 = (J.t2 || 0) + dt;
      if (J.role === 1 && J.t2 > 1.5 && !J.said) { J.said = true; Brain.bark(p, pick(FIRE_LINES.spray), 2.2, 'calm'); }
      if (a.hoseW > 0.6) {
        // the stream: an arc of spray from the nozzle onto the fire, and steam where it lands
        const S = p.rig.S, hx = p.x + Math.sin(p.h) * 0.75, hz = p.z + Math.cos(p.h) * 0.75, hy = p.y + 1.05 * S;
        const tx = car.x + rand(-0.8, 0.8), tz = car.z + rand(-0.8, 0.8), ty = car.y + 0.9;
        const d = Math.hypot(tx - hx, tz - hz), tf = Math.max(0.25, d / 15);
        for (let k = 0; k < 3; k++) FX.smokeSys.emit(hx, hy, hz, (tx - hx) / tf + rand(-0.4, 0.4), (ty - hy) / tf + 0.5 * 9 * tf + rand(-0.3, 0.3), (tz - hz) / tf + rand(-0.4, 0.4), tf * 1.05, 0.12, 0.7, 0.86, 0.92, 1, 0.55, 0.15, 9);
        if (Math.random() < 0.3) FX.smoke(car.x + rand(-1, 1), car.y + 1, car.z + rand(-1, 1), 0.02, 0.8);
        car.wreckFire -= dt * 2.5;
        if (Math.random() < dt * 2) Audio.noise(Audio.ctx ? Audio.ctx.currentTime : 0, 0.7, 0.05 * Audio.att(p.x, p.z), 'bandpass', 2400, 0.8, 1800);
      }
      return;
    }
    if (J.ph === 'board') {
      a.hoseW = damp(a.hoseW || 0, 0, 6, dt);
      if (C.hoses) { for (const h of C.hoses) scene.remove(h); C.hoses = null; }
      const side = J.role === 0 ? 1 : -1, [sx, sz] = doorSpot(v, side);
      if (this.walkTo(p, sx, sz, 1.7, dt)) {
        if (side === 1) { v.hideDriver = false; if (v.doorTarget === 0) { v.openDoor(true); v.closeDoorIn(0.7); } }
        p.remove();
      }
    }
  },
  // a hose from the pump panel to the nozzle, lying on the ground
  layHose(C, p, v) {
    const [sx, sz] = v.local((v.t.Wd / 2 + 0.1) * (p.job.role === 0 ? 1 : -1), v.t.L * 0.22);
    const y0 = groundHeight(sx, sz) + 0.06, y1 = groundHeight(p.x, p.z) + 0.06;
    const nx = p.x + Math.sin(p.h) * 0.6, nz = p.z + Math.cos(p.h) * 0.6;
    const pts = [new THREE.Vector3(sx, y0 + 0.9, sz), new THREE.Vector3(sx + (p.x - sx) * 0.15, y0, sz + (p.z - sz) * 0.15 + 0.4), new THREE.Vector3((sx + p.x) / 2 + rand(-1.5, 1.5), y0, (sz + p.z) / 2 + rand(-1.5, 1.5)), new THREE.Vector3(p.x - Math.sin(p.h) * 0.4, y1, p.z - Math.cos(p.h) * 0.4), new THREE.Vector3(nx, y1 + 0.95, nz)];
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 6), this.hoseMat || (this.hoseMat = new THREE.MeshStandardMaterial({ color: 0xd8c27a, roughness: 0.7 })));
    m.castShadow = true;
    scene.add(m);
    (C.hoses = C.hoses || []).push(m);
  },
  // ---------- the stretcher ----------
  makeGurney(x, z, h) {
    if (!this.gurneyGeo) {
      const g = new GeoBuilder(), alu = C(0xb8bcc2), dk = C(0x1a1b1e), pad = C(0x22325a), sheet = C(0xf2f0ea);
      // frame, legs and wheels, the mattress, and a sheet over the shape of someone lying on it
      g.box(-0.3, 0.3, 0.72, 0.78, -1.0, 1.0, alu);
      for (const [x0, z0] of [[-0.26, -0.85], [0.26, -0.85], [-0.26, 0.85], [0.26, 0.85]]) { g.box(x0 - 0.02, x0 + 0.02, 0.1, 0.72, z0 - 0.02, z0 + 0.02, alu); g.box(x0 - 0.03, x0 + 0.03, 0.0, 0.1, z0 - 0.06, z0 + 0.06, dk); }
      g.box(-0.29, 0.29, 0.78, 0.86, -0.98, 0.98, pad);
      g.box(-0.24, 0.24, 0.86, 1.04, -0.72, 0.55, sheet); g.box(-0.13, 0.13, 0.86, 1.06, 0.6, 0.86, sheet); g.box(-0.2, 0.2, 0.86, 0.98, -0.95, -0.7, sheet);
      for (const s of [-1, 1]) g.box(s * 0.3 - 0.015, s * 0.3 + 0.015, 0.78, 1.0, -0.9, 0.9, alu);
      this.gurneyGeo = g.build();
      this.gurneyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
    }
    const m = new THREE.Mesh(this.gurneyGeo, this.gurneyMat);
    m.castShadow = true;
    scene.add(m);
    const G = { m, x, z, h, slide: 0 };
    this.gurneys.push(G);
    return G;
  },
  dropGurney(G) { scene.remove(G.m); this.gurneys = this.gurneys.filter(g => g !== G); },
  updateGurneys() {
    for (const G of this.gurneys) { G.m.position.set(G.x, groundHeight(G.x, G.z) + (G.slide > 0 ? Math.min(0.35, G.slide * 0.6) : 0), G.z); G.m.rotation.y = G.h; }
  },
};
