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
  const opts = nodeNeighbors(cur[0], cur[1]).filter(n => !(n[0] === prev[0] && n[1] === prev[1]));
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
function speedControl(v, target) {
  const sp = v.fwd;
  if (target < 0.2 && sp < 0.6) { v.throttle = 0; v.handbrake = true; return; }
  v.handbrake = false;
  if (sp < target - 0.3) v.throttle = clamp((target - sp) * 0.45, 0.2, 1);
  else if (sp > target + 0.8) v.throttle = -clamp((sp - target) * 0.3, 0.15, 1);
  else v.throttle = 0.05;
}
// nearest thing in the driving corridor ahead
function obstacleAhead(v, dirx, dirz, maxD) {
  let best = maxD, what = null;
  const rx = -dirz, rz = dirx, hw = v.t.Wd / 2;
  const test = (ox, oz, ow, obj) => {
    const dx = ox - v.x, dz = oz - v.z;
    const ahead = dx * dirx + dz * dirz;
    if (ahead < 0.5 || ahead > best) return;
    const lat = Math.abs(dx * rx + dz * rz);
    if (lat < hw + ow + 0.45) { best = ahead; what = obj; }
  };
  for (const o of Vehicles.list) if (o !== v) test(o.x, o.z, o.t.Wd / 2 + 0.2, o);
  for (const p of Peds.list) if (p.state !== 'walk' || onRoad(p.x, p.z)) test(p.x, p.z, 0.4, p);
  if (!Player.vehicle) test(Player.x, Player.z, 0.4, Player);
  return what ? { d: best, o: what } : null;
}

const Traffic = {
  spawnT: 0, parkT: 0,
  target() { return Save.d.settings.quality === 'high' ? 26 : 16; },
  makeTrafficAI(v, route) {
    v.ai = { mode: 'traffic', route, path: buildLanePath(route, LANE), seg: 0, cruise: rand(10.5, 14.5), stuck: 0, rev: 0, honk: 0, wait: 0, panic: 0, look: randomLook(), off: 0, tx: v.x, tz: v.z, onDamaged: Traffic.onDamaged };
    this.extend(v.ai);
    v.driver = 'npc';
    v.asleep = false;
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
    if (ai.mode === 'traffic' || ai.mode === 'patrol' || ai.mode === 'leave') this.driveTraffic(v, ai, dt);
    else if (ai.mode === 'pursuit') Police.drivePursuit(v, ai, dt);
    else if (ai.mode === 'flee') this.driveFlee(v, ai, dt);
    else if (ai.mode === 'idle') { v.throttle = 0; v.handbrake = true; v.steer = 0; }
  },
  driveTraffic(v, ai, dt) {
    ai.panic = Math.max(0, ai.panic - dt);
    if (ai.panic <= 0 && ai.cruise > 16) ai.cruise = rand(10.5, 14.5);
    const sp = v.speed;
    pathFollow(v, ai, 5.5 + Math.abs(v.fwd) * 0.42);
    if (ai.seg >= 1) {
      ai.route.shift(); ai.seg = Math.max(0, ai.seg - 1);
      this.extend(ai);
    }
    if (ai.off > 16) this.reroute(v);
    // reversing out of trouble
    if (ai.rev > 0) {
      ai.rev -= dt;
      v.throttle = -0.7; v.handbrake = false;
      const st = steerToward(v, ai.tx, ai.tz);
      v.steer = -st.steer;
      return;
    }
    const st = steerToward(v, ai.tx, ai.tz);
    v.steer = st.steer;
    let target = ai.cruise;
    if (ai.turnType) {
      const vt = ai.turnType === 1 ? 6.5 : 8.5;
      target = Math.min(target, Math.sqrt(vt * vt + 2 * 3.2 * Math.max(0, ai.turnDist - 5)));
    }
    if (Math.abs(st.diff) > 0.6) target = Math.min(target, 7);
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
        for (const o of Vehicles.list) {
          if (o === v || o.dead) continue;
          if (Math.abs(o.x - nx) < HR - 0.5 && Math.abs(o.z - nz) < HR - 0.5 && o.speed > 0.5) {
            const ofw = (o.vx * (nx - v.x) + o.vz * (nz - v.z));
            if (ofw < 0 || Math.abs(Math.sin(o.h - v.h)) > 0.5) { target = Math.min(target, Math.max(0, (dN - HR - 1.5) * 0.8)); blocked = true; break; }
          }
        }
      }
    }
    speedControl(v, target);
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
  pickType(d) {
    const r = Math.random();
    if (d === 'I' || d === 'K') return r < 0.35 ? 'van' : r < 0.6 ? 'pickup' : r < 0.85 ? 'sedan' : 'compact';
    if (d === 'D') return r < 0.22 ? 'taxi' : r < 0.36 ? 'sports' : r < 0.7 ? 'sedan' : r < 0.85 ? 'compact' : 'van';
    if (d === 'N') return r < 0.3 ? 'compact' : r < 0.6 ? 'sedan' : r < 0.78 ? 'pickup' : r < 0.9 ? 'muscle' : 'sports';
    if (d === 'S') return r < 0.25 ? 'sports' : r < 0.45 ? 'muscle' : r < 0.7 ? 'sedan' : r < 0.85 ? 'taxi' : 'compact';
    return r < 0.15 ? 'taxi' : r < 0.4 ? 'compact' : r < 0.72 ? 'sedan' : r < 0.82 ? 'muscle' : r < 0.9 ? 'van' : 'pickup';
  },
  visible(x, z, margin = 0.45) {
    const dx = x - camera.position.x, dz = z - camera.position.z, dd = Math.hypot(dx, dz) || 1;
    const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion);
    return (dx * fw.x + dz * fw.z) / dd > margin;
  },
  trySpawn() {
    const px = Player.x, pz = Player.z;
    const a = Math.random() * TAU, r = rand(110, 210);
    const n = nearestNode(px + Math.cos(a) * r, pz + Math.sin(a) * r);
    if (!n) return;
    const nbs = nodeNeighbors(n[0], n[1]);
    if (!nbs.length) return;
    const nb = pick(nbs);
    const d = segDir(n, nb), rt = rightOf(d);
    const t = rand(0.3, 0.7);
    const x = (n[0] + (nb[0] - n[0]) * t) * P + rt.x * LANE, z = (n[1] + (nb[1] - n[1]) * t) * P + rt.z * LANE;
    const dist = Math.hypot(x - px, z - pz);
    if (dist < 95) return;
    if (dist < 160 && this.visible(x, z)) return;
    for (const o of Vehicles.list) if (d2(o.x, o.z, x, z) < 14 * 14) return;
    const dch = districtAt(x, z);
    if (Math.random() > (DIST[dch] || DIST.O).traffic) return;
    let type = this.pickType(dch);
    let patrol = false;
    if (Math.random() < 0.06 && Police.heatLevel === 0) { type = 'police'; patrol = true; }
    const v = Vehicles.spawn(type, x, z, Math.atan2(d.x, d.z));
    v.vx = Math.sin(v.h) * 9; v.vz = Math.cos(v.h) * 9;
    this.makeTrafficAI(v, [n, nb]);
    if (patrol) { v.ai.mode = 'patrol'; v.policeUnit = true; }
    v.traffic = true;
  },
  update(dt) {
    const px = Player.x, pz = Player.z;
    this.spawnT -= dt;
    const live = Vehicles.list.filter(v => v.traffic && !v.dead).length;
    if (this.spawnT <= 0 && live < this.target()) { this.spawnT = 0.12; this.trySpawn(); }
    for (let i = Vehicles.list.length - 1; i >= 0; i--) {
      const v = Vehicles.list[i];
      if (v.isPlayer || v.missionCar) continue;
      const dd = d2(v.x, v.z, px, pz);
      if (v.traffic || v.ai) {
        const far = dd > 330 * 330 || (dd > 240 * 240 && !this.visible(v.x, v.z, 0.2));
        const stuckGone = v.ai && v.ai.stuckCount > 3 && dd > 60 * 60 && !this.visible(v.x, v.z, 0.2);
        if ((far || stuckGone) && !(v.ai && v.ai.mode === 'pursuit')) { v.remove(); continue; }
      }
      if (v.parkedSpot && dd > 230 * 230) { v.parkedSpot.car = null; v.remove(); continue; }
      if (!v.ai && !v.parkedSpot && !v.traffic && dd > 300 * 300) { v.remove(); continue; }
    }
    for (const v of Vehicles.list) if (v.ai && !v.isPlayer) this.drive(v, dt);
    // parked cars near the player
    this.parkT -= dt;
    if (this.parkT <= 0) {
      this.parkT = 0.4;
      let parked = 0;
      for (const v of Vehicles.list) if (v.parkedSpot) parked++;
      const cap = Save.d.settings.quality === 'high' ? 42 : 26;
      for (let k = 0; k < 40 && parked < cap; k++) {
        const sp = City.parking[(Math.random() * City.parking.length) | 0];
        if (sp.car) continue;
        const dd = d2(sp.x, sp.z, px, pz);
        if (dd > 165 * 165 || dd < 40 * 40) continue;
        if (dd < 120 * 120 && this.visible(sp.x, sp.z, 0.5)) continue;
        if (Math.random() < 0.45) { sp.car = 'skip'; setTimeout(() => { if (sp.car === 'skip') sp.car = null; }, 20000); continue; }
        let blocked = false;
        for (const o of Vehicles.list) if (d2(o.x, o.z, sp.x, sp.z) < 25) { blocked = true; break; }
        if (blocked) continue;
        const type = sp.tag === 'taxi' ? 'taxi' : this.pickType(sp.d);
        const v = Vehicles.spawn(type, sp.x, sp.z, sp.h, { parked: true });
        v.parkedSpot = sp; sp.car = v;
        v.alarm = Math.random() < 0.15;
        parked++;
      }
    }
  },
};
