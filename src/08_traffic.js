// ============================================================
// Traffic & driving AI (lane following on the street grid), parked cars
// ============================================================
const sgn = v => (v > 0 ? 1 : v < 0 ? -1 : 0);
function segDir(a, b) { return { x: sgn(b[0] - a[0]), z: sgn(b[1] - a[1]) }; }
const rightOf = d => ({ x: -d.z, z: d.x });

// lane polyline through a list of grid nodes (offset = lane offset; 0 = road centre)
function buildLanePath(route, offset) {
  const pts = [];
  const n0 = route[0], n1 = route[1];
  const d0 = segDir(n0, n1), r0 = rightOf(d0);
  pts.push({ x: n0[0] * P + r0.x * offset, z: n0[1] * P + r0.z * offset, turn: 0 });
  for (let i = 1; i < route.length - 1; i++) {
    const a = route[i - 1], b = route[i], c = route[i + 1];
    const d1 = segDir(a, b), d2 = segDir(b, c), r1 = rightOf(d1), r2 = rightOf(d2);
    const bx = b[0] * P, bz = b[1] * P;
    if (d1.x === d2.x && d1.z === d2.z) pts.push({ x: bx + r1.x * offset, z: bz + r1.z * offset, turn: 0 });
    else {
      const right = d2.x === r1.x && d2.z === r1.z;
      pts.push({ x: bx + (r1.x + r2.x) * offset, z: bz + (r1.z + r2.z) * offset, turn: right ? 1 : 2 });
    }
  }
  const a = route[route.length - 2], b = route[route.length - 1];
  const dl = segDir(a, b), rl = rightOf(dl);
  pts.push({ x: b[0] * P + rl.x * offset, z: b[1] * P + rl.z * offset, turn: 0 });
  return pts;
}
function chooseNext(prev, cur) {
  // (V226: not onto the boulevard while the parade's on it: 10zzzy_parade.js)
  const opts = nodeNeighbors(cur[0], cur[1]).filter(n => !(n[0] === prev[0] && n[1] === prev[1]) && !(typeof Parade !== 'undefined' && Parade.closed && Parade.closedEdge(cur, n)));
  if (!opts.length) return prev;
  const d = segDir(prev, cur);
  const weights = opts.map(n => { const d2 = segDir(cur, n); return d2.x === d.x && d2.z === d.z ? 2.2 : 1; });
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < opts.length; i++) { r -= weights[i]; if (r <= 0) return opts[i]; }
  return opts[opts.length - 1];
}
// closest point on the polyline (searching forward from ai.seg), then a look-ahead point
function pathFollow(v, ai, look) {
  const path = ai.path;
  let bestD = Infinity, bestSeg = ai.seg, bestT = 0;
  const last = Math.min(ai.seg + 3, path.length - 1);
  for (let s = Math.max(0, ai.seg); s < last; s++) {
    const a = path[s], b = path[s + 1];
    const abx = b.x - a.x, abz = b.z - a.z, l2 = abx * abx + abz * abz || 1;
    const t = clamp(((v.x - a.x) * abx + (v.z - a.z) * abz) / l2, 0, 1);
    const px = a.x + abx * t, pz = a.z + abz * t, dd = (v.x - px) ** 2 + (v.z - pz) ** 2;
    if (dd < bestD) { bestD = dd; bestSeg = s; bestT = t; }
  }
  ai.seg = bestSeg; ai.off = Math.sqrt(bestD);
  let s = bestSeg, t = bestT, remain = look;
  for (;;) {
    const a = path[s], b = path[s + 1];
    const sl = Math.hypot(b.x - a.x, b.z - a.z) || 0.01;
    const left = sl * (1 - t);
    if (remain <= left || s + 2 >= path.length) { const tt = Math.min(1, t + remain / sl); ai.tx = lerp(a.x, b.x, tt); ai.tz = lerp(a.z, b.z, tt); break; }
    remain -= left; s++; t = 0;
  }
  // distance to the next turning corner
  ai.turnDist = Infinity; ai.turnType = 0;
  let acc = 0;
  for (let k = bestSeg + 1; k < path.length && k <= bestSeg + 3; k++) {
    const a = k === bestSeg + 1 ? { x: v.x, z: v.z } : path[k - 1];
    acc += Math.hypot(path[k].x - a.x, path[k].z - a.z);
    if (path[k].turn) { ai.turnDist = acc; ai.turnType = path[k].turn; break; }
  }
}
function steerToward(v, tx, tz, gain = 2.2) {
  const want = Math.atan2(tx - v.x, tz - v.z);
  let diff = wrapAngle(want - v.h);
  if (v.fwd < -1) diff = wrapAngle(diff + Math.PI) * -1;
  return { steer: clamp(-diff * gain, -1, 1), diff };
}
// gas & brake like a calm driver: hold speed against drag, squeeze the pedals in proportion to the error
function speedControl(v, target) {
  const sp = v.fwd;
  if (target < 0.2 && sp < 1.2) { v.throttle = 0; v.handbrake = true; return; }
  v.handbrake = false;
  const err = target - sp;
  if (err < -0.6) v.throttle = clamp(err * 0.22, -1, -0.08);
  else v.throttle = clamp(0.07 + target * 0.007 + err * 0.32, 0, 1);
}
// nearest thing in the driving corridor ahead
function obstacleAhead(v, dirx, dirz, maxD) {
  let best = maxD, what = null;
  const rx = -dirz, rz = dirx, hw = v.t.Wd / 2;
  // (V65: anything on another level, up on a road deck or down on the street under it, isn't in the way: DECK.level.
  // V66: and where a ramp's low stretch runs beside the street, two things more than 1.8 m apart in height, one on the
  // deck and one on the ground, aren't either: a car 4 m up the ramp and one on the street beside it can't touch)
  const vDeck = !!v.onDeck;
  const test = (ox, oz, ow, obj, oy, oDeck) => {
    const dy = Math.abs(oy - v.y);
    if (dy > DECK.level || (dy > 1.8 && oDeck !== vDeck)) return;
    const dx = ox - v.x, dz = oz - v.z;
    const ahead = dx * dirx + dz * dirz;
    if (ahead < 0.5 || ahead > best) return;
    const lat = Math.abs(dx * rx + dz * rz);
    if (lat < hw + ow + 0.45) { best = ahead; what = obj; }
  };
  // (only what's binned over the corridor's box: Bins)
  const ex = v.x + dirx * maxD, ez = v.z + dirz * maxD;
  const bx0 = Math.min(v.x, ex), bx1 = Math.max(v.x, ex), bz0 = Math.min(v.z, ez), bz1 = Math.max(v.z, ez);
  let cells = Bins.carsBox(bx0 - hw - 2.4, bz0 - hw - 2.4, bx1 + hw + 2.4, bz1 + hw + 2.4, _obCells);
  for (let ci = 0; ci < cells.length; ci++) for (const o of cells[ci]) if (o !== v && !o.removed) test(o.x, o.z, o.t.Wd / 2 + 0.2, o, o.y, !!o.onDeck);
  cells = Bins.pedsBox(bx0 - hw - 1.2, bz0 - hw - 1.2, bx1 + hw + 1.2, bz1 + hw + 1.2, _obCells);
  const pl = hw + 0.85;
  for (let ci = 0; ci < cells.length; ci++) for (const p of cells[ci]) {
    // (people are on the ground: from a deck, only those within 1.8 m of the car's height)
    const pdy = Math.abs(p.y - v.y);
    if (p.removed || pdy > DECK.level || (pdy > 1.8 && vDeck)) continue;
    // (the cheap test first: whether a walker is on the road only matters if they're in the way)
    const dx = p.x - v.x, dz = p.z - v.z, ahead = dx * dirx + dz * dirz;
    if (ahead < 0.5 || ahead > best || Math.abs(dx * rx + dz * rz) >= pl) continue;
    if (p.state === 'walk' && !onRoad(p.x, p.z)) continue;
    best = ahead; what = p;
  }
  if (!Player.vehicle && !Player.riding) test(Player.x, Player.z, 0.4, Player, Player.y, onDeckAt(Player.x, Player.z, Player.y));
  return what ? { d: best, o: what } : null;
}
const _obCells = [], _boxCells = [];

const Traffic = {
  spawnT: 0, parkT: 0,
  // cars on the move: the base number, the hour's rhythm (CityLife.carK) and the Crowds setting
  target() { return Math.round((Save.d.settings.quality === 'high' ? 26 : 16) * (typeof CityLife !== 'undefined' ? CityLife.carK : 1) * Crowds.carK()); },
  makeTrafficAI(v, route) {
    // wide vehicles (buses, trucks) keep a little nearer the centre line, clear of the cars parked at the curb
    const lane = v.t.Wd > 2.1 ? 2.75 : LANE;
    v.ai = { mode: 'traffic', route, path: buildLanePath(route, lane), offset: lane, seg: 0, cruise: rand(10.5, 14.5), stuck: 0, rev: 0, honk: 0, wait: 0, panic: 0, look: randomLook(), off: 0, tx: v.x, tz: v.z, onDamaged: Traffic.onDamaged };
    this.extend(v.ai);
    v.driver = 'npc';
    v.asleep = false;
  },
  // drive a fixed list of road nodes, then stop at the end (armored vans, convoys)
  makeRouteAI(v, route, cruise, look) {
    // (wide ones keep nearer the centre line, clear of the cars parked at the curb)
    const lane = v.t.Wd > 2.1 ? 2.75 : LANE;
    v.ai = { mode: 'route', fixed: true, dest: route[route.length - 1], route: route.slice(), path: buildLanePath(route, lane), offset: lane, seg: 0, cruise, cruise0: cruise, stuck: 0, rev: 0, honk: 0, wait: 0, panic: 0, look: look || randomLook(), off: 0, tx: v.x, tz: v.z, arrived: false };
    v.driver = 'npc'; v.asleep = false; v.parked = false; v.traffic = false;
  },
  extend(ai) {
    while (ai.route.length < 5) {
      const n = ai.route.length;
      ai.route.push(chooseNext(ai.route[n - 2], ai.route[n - 1]));
    }
    ai.path = buildLanePath(ai.route, ai.offset ?? LANE);
  },
  reroute(v) {
    const ai = v.ai;
    if (ai.fixed) {
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      const r = gridRoute(nearestNode(v.x + fx * 12, v.z + fz * 12), ai.dest);
      if (r && r.length >= 2) { ai.route = r; ai.path = buildLanePath(r, ai.offset ?? LANE); ai.seg = 0; }
      else ai.arrived = true;
      return;
    }
    const n = nearestNode(v.x, v.z);
    // pick the neighbour that best matches our heading
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    let best = null, bd = -2;
    for (const nb of nodeNeighbors(n[0], n[1])) {
      const dx = nb[0] - n[0], dz = nb[1] - n[1];
      const dot = dx * fx + dz * fz;
      if (dot > bd) { bd = dot; best = nb; }
    }
    // if we're already past the nearest node, start from it; else start from the node behind it
    ai.route = [n, best];
    this.extend(ai);
    ai.seg = 0;
  },
  onDamaged(v, amount, src) {
    const ai = v.ai;
    if (!ai) return;
    if (src && src.isPlayer && ai.mode === 'traffic') { ai.panic = 9; ai.cruise = 21; }
    if (v.health < 300 && ai.mode === 'traffic' && !v.dead && Math.random() < 0.6) Game.npcBail(v);
  },
  drive(v, dt) {
    const ai = v.ai;
    if (v.dead) { v.throttle = 0; v.handbrake = true; return; }
    // someone is opening the door, or the driver stepped out: stop
    if (ai.hold > 0 || v.hideDriver) { ai.hold = Math.max(0, (ai.hold || 0) - dt); speedControl(v, 0); v.steer *= 0.9; v.indicate = 0; return; }
    if (ai.parkTarget) { CityLife.drivePark(v, ai, dt); return; }
    if (ai.mode === 'traffic' || ai.mode === 'patrol' || ai.mode === 'leave' || ai.mode === 'route') this.driveTraffic(v, ai, dt);
    else if (ai.mode === 'pursuit' || ai.mode === 'hunt') Police.drivePursuit(v, ai, dt);
    else if (ai.mode === 'flee') this.driveFlee(v, ai, dt);
    else if (ai.mode === 'fuel') Fuel.drive(v, ai, dt);
    else if (ai.mode === 'idle') { v.throttle = 0; v.handbrake = true; v.steer = 0; }
    else if (ai.mode === 'air') Aircraft.autopilot(v, dt);
    // (V66: on the Bay Loop, along its lanes: 08b_freeway.js)
    else if (ai.mode === 'hwy') Freeway.drive(v, ai, dt);
    // (V161: out along the Palm Key causeway: 02vc_causeway.js)
    else if (ai.mode === 'cway') Causeway.drive(v, ai, dt);
    // (V68: racing at a street race meet: 10zy_srace.js)
    else if (ai.mode === 'srace') StreetRace.drive(v, ai, dt);
  },
  driveTraffic(v, ai, dt) {
    ai.panic = Math.max(0, ai.panic - dt);
    if (ai.panic <= 0 && ai.cruise > 16) ai.cruise = rand(10.5, 14.5);
    const sp = v.speed;
    if (ai.arrived) { speedControl(v, 0); v.steer *= 0.9; v.indicate = 0; return; }
    pathFollow(v, ai, 5.5 + Math.abs(v.fwd) * 0.42);
    if (ai.fixed) {
      if (ai.seg >= 1 && ai.route.length > 2) { ai.route.shift(); ai.seg = Math.max(0, ai.seg - 1); ai.path = buildLanePath(ai.route, ai.offset ?? LANE); }
      if (ai.route.length <= 2) { const e = ai.path[ai.path.length - 1]; if (d2(v.x, v.z, e.x, e.z) < 14 * 14) { ai.arrived = true; return; } }
    } else if (ai.seg >= 1) {
      ai.route.shift(); ai.seg = Math.max(0, ai.seg - 1);
      this.extend(ai);
    }
    // (V66: now and then a car heading for the Bay Loop takes an on-ramp: 08b_freeway.js)
    if (ai.mode === 'traffic' && typeof Freeway !== 'undefined' && Freeway.ready) { Freeway.maybeEnter(v, ai); if (v.ai !== ai) return; }
    if (ai.off > 16) this.reroute(v);
    v.indicate = ai.turnType && ai.turnDist < 34 && ai.panic <= 0 ? (ai.turnType === 1 ? 1 : -1) : 0;
    // reversing out of trouble
    if (ai.rev > 0) {
      ai.rev -= dt;
      v.throttle = -0.7; v.handbrake = false;
      const st = steerToward(v, ai.tx, ai.tz);
      v.steer = -st.steer;
      return;
    }
    // pull over for a siren coming up behind
    ai.yieldT = (ai.yieldT || 0) - dt;
    if (ai.yieldT < -0.5 && ai.mode === 'traffic') {
      ai.yieldT = 0;
      for (const u of Vehicles.list) {
        // (V65: not for a siren on another level, on a road deck over the street or under it)
        if (!u.siren || u.dead || u === v || Math.abs(u.y - v.y) > DECK.level) continue;
        const dx = u.x - v.x, dz = u.z - v.z, dd = dx * dx + dz * dz;
        if (dd > 32 * 32) continue;
        const behind = -(dx * Math.sin(v.h) + dz * Math.cos(v.h));
        if (behind > 2 && Math.abs(wrapAngle(u.h - v.h)) < 1.2) { ai.yieldT = 1.6; break; }
      }
    }
    let tx = ai.tx, tz = ai.tz;
    if (ai.yieldT > 0) { tx -= Math.cos(v.h) * 1.8; tz += Math.sin(v.h) * 1.8; }
    const st = steerToward(v, tx, tz);
    v.steer = st.steer;
    let target = ai.cruise * (1 - 0.15 * Weather.wet);
    if (ai.yieldT > 0) target = Math.min(target, 3.5);
    if (ai.turnType) {
      const vt = (ai.turnType === 1 ? 6.5 : 8.5) * (v.t.bus ? 0.62 : 1);
      target = Math.min(target, Math.sqrt(vt * vt + 2 * 3.2 * Math.max(0, ai.turnDist - 5)));
    }
    if (Math.abs(st.diff) > 0.6) target = Math.min(target, v.t.bus ? 4.5 : 7);
    // a bus pulls up at the stops
    if (v.t.bus && ai.mode === 'traffic') target = Math.min(target, Buses.stopSpeed(v, ai, dt));
    // look along the steering direction for anything in the way
    const dl = Math.hypot(ai.tx - v.x, ai.tz - v.z) || 1;
    const ob = obstacleAhead(v, (ai.tx - v.x) / dl, (ai.tz - v.z) / dl, 7 + sp * 1.3);
    let blocked = false;
    if (ob && ai.panic <= 0) {
      target = Math.min(target, Math.max(0, (ob.d - 5.5) * 0.85));
      blocked = ob.d < 9;
      if (blocked && (ob.o === Player || ob.o.isPlayer)) {
        ai.honk += dt;
        if (ai.honk > 1.4) { ai.honk = -rand(1.5, 4); Audio.horn(v.x, v.z, 0.35); }
      }
    } else if (ob && ob.d < 5) { target = 0; blocked = true; }
    // wait for the intersection box to clear
    if (ai.panic <= 0 && ai.mode !== 'leave') {
      const nxt = ai.route[1];
      const nx = nxt[0] * P, nz = nxt[1] * P;
      const dN = Math.max(Math.abs(v.x - nx), Math.abs(v.z - nz));
      if (dN > HR + 0.5 && dN < HR + 9) {
        const cells = Bins.carsBox(nx - HR, nz - HR, nx + HR, nz + HR, _boxCells);
        box: for (let ci = 0; ci < cells.length; ci++) for (const o of cells[ci]) {
          // (V65: a car up on a road deck over the crossing isn't in it)
          if (o === v || o.dead || o.removed || Math.abs(o.y - v.y) > DECK.level) continue;
          if (Math.abs(o.x - nx) < HR - 0.5 && Math.abs(o.z - nz) < HR - 0.5 && o.speed > 0.5) {
            const ofw = (o.vx * (nx - v.x) + o.vz * (nz - v.z));
            if (ofw < 0 || Math.abs(Math.sin(o.h - v.h)) > 0.5) { target = Math.min(target, Math.max(0, (dN - HR - 1.5) * 0.8)); blocked = true; break box; }
          }
        }
      }
    }
    speedControl(v, target);
    ai.lastTarget = target; ai.lastOb = ob;
    // stuck?
    if (target > 2 && sp < 0.4 && !blocked) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt);
    if (ai.stuck > 2.5) { ai.rev = 1.3; ai.stuck = 0; ai.stuckCount = (ai.stuckCount || 0) + 1; }
    if (blocked && sp < 0.3) ai.wait += dt; else ai.wait = 0;
  },
  driveFlee(v, ai, dt) {
    // drive fast away from the player along the grid
    pathFollow(v, ai, 7 + Math.abs(v.fwd) * 0.5);
    if (ai.seg >= 1) {
      ai.route.shift(); ai.seg = Math.max(0, ai.seg - 1);
      while (ai.route.length < 5) {
        const n = ai.route.length, cur = ai.route[n - 1], prev = ai.route[n - 2];
        const opts = nodeNeighbors(cur[0], cur[1]).filter(q => !(q[0] === prev[0] && q[1] === prev[1]));
        let best = opts[0] || prev, bd = -Infinity;
        for (const o of opts) { const dd = d2(o[0] * P, o[1] * P, Player.x, Player.z) + Math.random() * 900; if (dd > bd) { bd = dd; best = o; } }
        ai.route.push(best);
      }
      ai.path = buildLanePath(ai.route, 0);
    }
    if (ai.off > 18) { this.reroute(v); ai.path = buildLanePath(ai.route, 0); }
    if (ai.rev > 0) { ai.rev -= dt; v.throttle = -0.8; v.steer = -steerToward(v, ai.tx, ai.tz).steer; return; }
    const st = steerToward(v, ai.tx, ai.tz, 2.6);
    v.steer = st.steer;
    let target = 30;
    if (ai.turnType) target = Math.min(target, Math.sqrt(12 * 12 + 2 * 6 * Math.max(0, ai.turnDist - 6)));
    if (Math.abs(st.diff) > 0.7) target = Math.min(target, 9);
    speedControl(v, target);
    if (v.speed < 0.6 && target > 2) ai.stuck += dt; else ai.stuck = 0;
    if (ai.stuck > 1.5) { ai.rev = 1.1; ai.stuck = 0; }
  },
  // what drives (and parks) where: work vehicles in the Ironworks and docks, money in Northridge and along Sandline
  // (V113: most of the ordinary cars are now the artist-made ones, up close: the code-built saloons and hatchbacks
  // thinned out in their favour. Taxis, pickups, vans and work trucks are still code-built, having no model yet)
  MIX: {
    I: { van: 30, pickup: 25, sedan: 8, compact: 5, suv: 4, tow: 3, ridgeway: 7, shvan: 10, fairheaven: 6, lct: 10, toyama: 4, ace: 4 },
    K: { van: 30, pickup: 25, sedan: 8, compact: 5, suv: 4, tow: 2, ridgeway: 7, shvan: 10, fairheaven: 6, lct: 11, toyama: 4, ace: 4 },
    D: { taxi: 20, sedan: 8, ssedan: 4, suv: 4, compact: 4, sports: 4, coupe: 3, van: 6, super: 3, hyper: 2, ombra: 2, orafo: 1, solenne: 4, goblin: 3, gourami: 10, coupeo: 4, wedge: 2, toyama: 14, ridgeway: 11, lct: 2, ace: 9, shvan: 2, kiri: 2, moto: 4 },
    N: { compact: 5, sedan: 6, suv: 6, coupe: 5, ssedan: 4, pickup: 8, muscle: 3, sports: 3, super: 3, hyper: 3, ombra: 2, orafo: 2, gourami: 14, solenne: 3, goblin: 3, coupeo: 3, toyama: 13, ridgeway: 16, ace: 8, kiri: 3, phoenix: 2 },
    S: { sports: 8, muscle: 6, sedan: 6, taxi: 10, compact: 4, suv: 4, coupe: 4, super: 6, hyper: 4, ombra: 4, orafo: 3, solenne: 5, goblin: 5, gourami: 7, coupeo: 4, wedge: 3, buggy: 5, ssedan: 3, moto: 6, kiri: 8, phoenix: 7, toyama: 8, ace: 6, ridgeway: 5 },
    _: { taxi: 14, compact: 8, sedan: 9, suv: 4, muscle: 3, ssedan: 2, van: 6, pickup: 5, coupe: 2, moto: 3, tow: 1, gourami: 8, toyama: 16, shvan: 3, ace: 13, fairheaven: 8, ridgeway: 11, lct: 2, kiri: 4, phoenix: 4 },
    // Calder Flats: older, cheaper cars; the top of Northridge: the expensive ones
    L: { compact: 10, sedan: 9, pickup: 14, van: 9, muscle: 4, suv: 4, taxi: 5, moto: 3, fairheaven: 18, shvan: 6, ace: 12, phoenix: 8, kiri: 8, toyama: 4 },
    R: { suv: 8, ssedan: 6, coupe: 6, super: 12, sports: 6, hyper: 8, ombra: 6, orafo: 6, solenne: 9, goblin: 8, gourami: 14, coupeo: 6, wedge: 3, sedan: 2, compact: 2, ridgeway: 16, toyama: 5 },
  },

  // tired paint for the old cars on the poorer streets, and a few dents
  FADED: ['#9a8a78', '#8a8478', '#a89a88', '#6a6e6a', '#7a5a4a', '#5a6a7a', '#8a7a5a', '#b0a898', '#7a7a70', '#6a4a3a', '#8a9098', '#a8a090'],
  beater(v) {
    v.lastDent = 0; v.beater = true;
    const n = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) { v.lastDent = 0; const a = Math.random() * TAU; v.dentAt(v.cx + Math.sin(a) * 2.2, v.cz + Math.cos(a) * 2.2, 0.15 + Math.random() * 0.25); }
  },
  pickType(d) {
    const mix = this.MIX[d] || this.MIX._;
    let tot = 0; for (const k in mix) tot += mix[k];
    let r = Math.random() * tot;
    // (the artist-made car only once its model is in, 06z_realcar.js)
    for (const k in mix) { r -= mix[k]; if (r <= 0) { if (k === 'taxi') return this.cab(); return VTYPES[k] && VTYPES[k].real && !(typeof RealCar !== 'undefined' && RealCar.has(k)) ? VTYPES[k].standIn : k; } }
    return 'sedan';
  },
  // (V117) a cab: mostly the real-model one once it's in, now and then the code-built one
  cab() { return typeof RealCar !== 'undefined' && RealCar.has('cab') && Math.random() < 0.85 ? 'cab' : 'taxi'; },
  visible(x, z, margin = 0.45) {
    const dx = x - camera.position.x, dz = z - camera.position.z, dd = Math.hypot(dx, dz) || 1;
    const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion);
    return (dx * fw.x + dz * fw.z) / dd > margin;
  },
  // the traffic car farthest off and out of sight (driving about, nothing to do with anything) goes
  thin(px, pz) {
    let best = null, bd = 70 * 70;
    for (const v of Vehicles.list) {
      if (!v.traffic || v.dead || v.isPlayer || v.missionCar || v.policeUnit || v.emsUnit || !v.ai || v.ai.mode !== 'traffic' || v.ai.parkTarget) continue;
      const dd = d2(v.x, v.z, px, pz);
      if (dd <= bd || this.visible(v.x, v.z, 0.2)) continue;
      bd = dd; best = v;
    }
    if (best) best.remove();
  },
  trySpawn() {
    // (V161: out on the causeway, its own traffic)
    if (typeof Causeway !== 'undefined' && Causeway.near()) { Causeway.trySpawn(); return; }
    // (V66: near the Bay Loop some of the new traffic starts on it: 08b_freeway.js)
    if (typeof Freeway !== 'undefined' && Math.random() < Freeway.share() && Freeway.trySpawn()) return;
    const px = Player.x, pz = Player.z;
    // (on a road 55 to 150 m off, or almost half the time one ahead where the camera's looking, so the street
    // you see has its traffic too; never popping up in plain view closer than 110 m, only where a building
    // hides the spot)
    let sx, sz;
    if (Math.random() < 0.45) {
      const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion), ang = Math.atan2(fw.x, fw.z) + rand(-0.55, 0.55), r = rand(60, 150);
      sx = camera.position.x + Math.sin(ang) * r; sz = camera.position.z + Math.cos(ang) * r;
    } else { const a = Math.random() * TAU, r = rand(55, 150); sx = px + Math.cos(a) * r; sz = pz + Math.sin(a) * r; }
    const n = nearestNode(sx, sz);
    if (!n) return;
    const nbs = nodeNeighbors(n[0], n[1]);
    if (!nbs.length) return;
    const nb = pick(nbs);
    const d = segDir(n, nb), rt = rightOf(d);
    const t = rand(0.3, 0.7);
    const x = (n[0] + (nb[0] - n[0]) * t) * P + rt.x * LANE, z = (n[1] + (nb[1] - n[1]) * t) * P + rt.z * LANE;
    const dist = Math.hypot(x - px, z - pz);
    if (dist < 50) return;
    if (dist < 110 && this.visible(x, z) && (dist < 60 || lineOfSight(camera.position.x, camera.position.z, x, z))) return;
    for (const o of Vehicles.list) if (d2(o.x, o.z, x, z) < 14 * 14) return;
    const dch = districtAt(x, z);
    if (Math.random() > (DIST[dch] || DIST.O).traffic) return;
    let type = this.pickType(dch === 'N' && z < 2 * P ? 'R' : dch);
    let patrol = false;
    // now and then a bus on the line (never more than two about)
    if (!['I', 'K'].includes(dch) && Math.random() < 0.07 && Vehicles.list.filter(o => o.t.bus && !o.dead).length < 2) type = 'bus';
    // (a patrol now and then: as many about as ever, however busy the streets)
    if (Math.random() < 0.06 / Math.max(1, Crowds.carK()) && Police.heatLevel === 0) { type = pick(['police', 'police', 'psuv', 'psuv', 'interceptor', 'ppickup', 'pmoto']); patrol = true; }
    // (V178: now and then someone on a bike, keeping to the lane at their own pace; never many about)
    if (!patrol && type !== 'bus' && Math.random() < 0.05 && !['I', 'K'].includes(dch) && Vehicles.list.filter(o => o.t.pedal && o.traffic && !o.dead).length < 3) type = pick(['roadbike', 'roadbike', 'bmx']);
    const old = dch === 'L' && !patrol && type !== 'taxi' && Math.random() < 0.55;
    const v = Vehicles.spawn(type, x, z, Math.atan2(d.x, d.z), old ? { color: this.FADED[(Math.random() * this.FADED.length) | 0] } : undefined);
    if (old && Math.random() < 0.5) this.beater(v);
    v.vx = Math.sin(v.h) * 9; v.vz = Math.cos(v.h) * 9;
    this.makeTrafficAI(v, [n, nb]);
    if (type === 'bus') { v.ai.cruise = rand(8.5, 10.5); v.ai.look = fillLook({ shirt: '#3a5a8a', jacket: false, hat: false, carry: null, phone: false }); }
    // a patrol unit has an officer at the wheel; whoever rides a bike wears a helmet, not a hat
    if (patrol) { v.ai.mode = 'patrol'; v.policeUnit = true; v.ai.look = fillLook(Object.assign({}, LOOK_COP, { fem: Math.random() < 0.28, skin: undefined })); }
    if (v.t.moto) v.ai.look.hat = false;
    if (v.t.pedal) { v.ai.cruise = rand(5, 7.5); v.vx = Math.sin(v.h) * 5; v.vz = Math.cos(v.h) * 5; }
    v.traffic = true;
  },
  update(dt) {
    const px = Player.x, pz = Player.z;
    this.spawnT -= dt;
    let live = 0;
    for (const v of Vehicles.list) if (v.traffic && !v.dead) live++;
    const want = this.target();
    if (this.spawnT <= 0 && live < want) { this.spawnT = want - live > 25 ? 0.025 : want - live > 12 ? 0.05 : 0.12; this.trySpawn(); }
    // more cars about than the hour calls for: one out of sight turns off and is gone
    this.thinT = (this.thinT || 0) - dt;
    if (this.thinT <= 0 && live > want * 1.12 + 2) { this.thinT = 0.5; this.thin(px, pz); }
    for (let i = Vehicles.list.length - 1; i >= 0; i--) {
      const v = Vehicles.list[i];
      if (v.isPlayer || v.missionCar || v.staffCar) continue;
      const dd = d2(v.x, v.z, px, pz);
      if ((v.traffic || v.ai) && !(v.ai && v.ai.mode === 'air')) {
        // (gone once well out of sight, sooner when not in view: the traffic stays round the player)
        // (V61: not a tow truck on its way to a car: it sets off out of sight, up to 240 m off, and went at once; V215:
        // nor a Bayguard van on its rounds)
        const far = dd > 270 * 270 || (dd > 165 * 165 && !this.visible(v.x, v.z, 0.2) && !v.towJob && !v.bayguard);
        const stuckGone = v.ai && v.ai.stuckCount > 3 && dd > 60 * 60 && !this.visible(v.x, v.z, 0.2);
        if ((far || stuckGone) && !(v.ai && v.ai.mode === 'pursuit')) { v.remove(); continue; }
      }
      if (v.parkedSpot && dd > 210 * 210) { v.parkedSpot.car = null; v.remove(); continue; }
      if (!v.ai && !v.parkedSpot && !v.traffic && dd > 300 * 300) { v.remove(); continue; }
    }
    for (const v of Vehicles.list) if (v.ai && !v.isPlayer) this.drive(v, dt);
    // parked cars near the player
    this.parkT -= dt;
    if (this.parkT <= 0) {
      this.parkT = 0.4;
      let parked = 0;
      for (const v of Vehicles.list) if (v.parkedSpot) parked++;
      // (more along the curbs when the city is busier)
      const cap = Math.round((Save.d.settings.quality === 'high' ? 42 : 26) * clamp(0.7 + 0.3 * Crowds.lv()[1] * Crowds.auto, 0.8, 1.45));
      // (a few tries a tick among the spaces within reach: V66's city has three times the spaces, and 40 tries over
      // all of them came to under one useful try a tick, where the old city's came to two or three)
      const near = Parking.near(px, pz, 165, this._pkNear || (this._pkNear = []));
      for (let k = 0; k < 4 && parked < cap && near.length; k++) {
        const sp = near[(Math.random() * near.length) | 0];
        if (sp.car) continue;
        // (the depots' spots keep their own vehicles: CityJobs)
        if (sp.tag && sp.tag !== 'taxi') continue;
        const dd = d2(sp.x, sp.z, px, pz);
        if (dd > 165 * 165 || dd < 40 * 40) continue;
        if (dd < 120 * 120 && this.visible(sp.x, sp.z, 0.5)) continue;
        if (Math.random() < 0.45) { sp.car = 'skip'; setTimeout(() => { if (sp.car === 'skip') sp.car = null; }, 20000); continue; }
        let blocked = false;
        for (const o of Vehicles.list) if (d2(o.x, o.z, sp.x, sp.z) < 25) { blocked = true; break; }
        if (blocked) continue;
        const type = sp.tag === 'taxi' ? this.cab() : this.pickType(sp.d);
        const old = sp.d === 'L' && type !== 'taxi' && Math.random() < 0.7;
        const v = Vehicles.spawn(type, sp.x, sp.z, sp.h, old ? { parked: true, color: this.FADED[(Math.random() * this.FADED.length) | 0] } : { parked: true });
        if (old && Math.random() < 0.75) this.beater(v);
        v.parkedSpot = sp; sp.car = v;
        v.alarm = Math.random() < 0.15; v.oldCar = old;
        parked++;
      }
    }
  },
};
