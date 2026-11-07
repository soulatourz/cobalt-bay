// ============================================================
// The Bay Loop's traffic and routes (V66). Cars on the freeway follow its lanes (02w_bayloop.js) at their own speed,
// slowing ahead of the curves and the ramps, keeping their distance from what's in front of them on their level (the
// street under the deck doesn't count); in the right lane one in four takes an exit, down its ramp to the cross street,
// where the street's traffic driving takes over (Traffic.makeTrafficAI). Now and then a car on a cross street heading
// for the freeway takes an on-ramp instead of turning at the end. Near the freeway some of the new traffic starts on it.
// The routes the GPS draws and the police chase along count the freeway: a Dijkstra over the street grid and the
// freeway's own graph (its ramps' joins), each street block at street speed, the freeway at its own. Where the freeway
// doesn't come into it, the streets are routed exactly as before (gridRoute).
// ============================================================
const FREEWAY = {
  near: 260,                 // m: the player this near the loop, some of the new traffic starts on it
  share: 0.45, shareOn: 0.75,// how much of it (more with the player up on the deck)
  exitP: 0.25,               // a car in the right lane takes an exit
  enterP: 0.3,               // a car on a cross street heading for the freeway takes a ramp
  brake: 3.5,                // m/s²: how hard the freeway's traffic slows for a curve or a ramp ahead
  look: 150,                 // m: how far ahead it looks for one
  streetV: 10.5,             // m/s: what a street block counts for in a route, crossings and all
};

const _fwCells = [];
const Freeway = {
  get ready() { return typeof BayLoop !== 'undefined' && BayLoop.ready; },
  // ---------- the traffic ----------
  newAI(v, c, k, old) {
    v.ai = { mode: 'hwy', c, k, mi: 0, path: [], seg: 0, cruise: rand(23, 28.5), stuck: 0, rev: 0, honk: 0, wait: 0, panic: 0, off: 0, tx: v.x, tz: v.z,
      look: (old && old.look) || randomLook(), onDamaged: Freeway.onDamaged, end: null };
    v.driver = 'npc'; v.asleep = false;
    return v.ai;
  },
  // on lane k of carriageway c, from its point i on
  start(v, c, k, i, old) { const ai = this.newAI(v, c, k, old); ai.mi = i; this.extend(ai); ai.seg = 0; return ai; },
  // up an on-ramp from the cross street (the car is on its way along the street to the ramp)
  enter(v, rp) {
    const old = v.ai, ai = this.newAI(v, rp.c, 0, old);
    ai.path = rp.path.slice();
    let best = 0, bd = Infinity;
    for (let i = 0; i < ai.path.length; i++) { const d = d2(ai.path[i].x, ai.path[i].z, v.x, v.z); if (d < bd) { bd = d; best = i; } }
    ai.seg = Math.max(0, Math.min(best, ai.path.length - 2));
    ai.mi = (rp.mainIdx + 1) % BayLoop.lanes[rp.c][0].pts.length;
    ai.cruise = rand(23, 28.5);
    this.extend(ai);
  },
  // more path ahead: the lane's points, and at a ramp leaving the right lane, now and then the ramp instead
  extend(ai) {
    const P = ai.path;
    if (ai.seg > 60) { P.splice(0, ai.seg - 2); ai.seg = 2; }
    let ahead = 0;
    for (let i = Math.max(1, ai.seg + 1); i < P.length; i++) ahead += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    const L = BayLoop.lanes[ai.c][ai.k].pts, n = L.length;
    while (ahead < 320 && !ai.end) {
      const q = L[ai.mi];
      if (ai.k === 0 && q.rp && q.rp.kind === 'off' && ai.noExit !== q.rp && Math.random() < FREEWAY.exitP) {
        for (const p of q.rp.path) { const l = P[P.length - 1]; if (l) ahead += Math.hypot(p.x - l.x, p.z - l.z); P.push(p); }
        ai.end = q.rp;
        break;
      }
      const l = P[P.length - 1];
      if (l) ahead += Math.hypot(q.x - l.x, q.z - l.z);
      P.push(q); ai.mi = (ai.mi + 1) % n;
    }
  },
  // the speed the path ahead allows: each point's own, and slowing for it in time
  pathSpeed(ai, v, k = 1) {
    const P = ai.path;
    if (!P) return Infinity;
    let d = 0, px = v.x, pz = v.z, best = Infinity;
    for (let i = (ai.seg || 0) + 1; i < P.length && d < FREEWAY.look; i++) {
      const p = P[i]; d += Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z;
      if (p.v === undefined) continue;
      const a = Math.sqrt((p.v * k) * (p.v * k) + 2 * FREEWAY.brake * d);
      if (a < best) best = a;
    }
    return best;
  },
  // the speed the freeway ahead of a car allows (its curves, its ramps' turns), for one not on a path of its own: a
  // police car driving straight at you up there (09_police.js)
  aheadSpeed(v, k = 1) {
    const L = BayLoop.locate(v.x, v.z, v.y);
    if (!L) return Infinity;
    const P = L.c ? BayLoop.lanes[L.c][L.lane].pts : L.rp.path, n = P.length;
    let d = 0, px = v.x, pz = v.z, best = Infinity;
    for (let m = 1; m < 45 && d < FREEWAY.look; m++) {
      const idx = L.c ? (L.i + m) % n : L.i + m;
      if (idx >= n) break;
      const p = P[idx]; d += Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z;
      if (p.v !== undefined) best = Math.min(best, Math.sqrt((p.v * k) * (p.v * k) + 2 * FREEWAY.brake * d));
    }
    return best;
  },
  onDamaged(v, amount, src) {
    const ai = v.ai;
    if (ai && src && src.isPlayer) { ai.panic = 8; ai.cruise = Math.min(32, ai.cruise + 4); }
  },
  drive(v, ai, dt) {
    if (v.dead) { v.throttle = 0; v.handbrake = true; return; }
    // someone opening the door, or the driver out: stop
    if (ai.hold > 0 || v.hideDriver) { ai.hold = Math.max(0, (ai.hold || 0) - dt); speedControl(v, 0); v.steer *= 0.9; return; }
    this.extend(ai);
    pathFollow(v, ai, 6 + Math.abs(v.fwd) * 0.45);
    // down the exit ramp and into the cross street: the street's traffic driving takes over
    // (ai.pilot: a test's autopilot on the player's car, which is never handed over: it stops at the end)
    if (ai.end && ai.seg >= ai.path.length - 3) { if (ai.pilot) { speedControl(v, 0); return; } const look = ai.look, rp = ai.end; Traffic.makeTrafficAI(v, [rp.ic.Nc, rp.ic.Nin]); v.ai.look = look; return; }
    // knocked off its lane: back onto the nearest one (up on the deck), or the streets' driving (down off it)
    if (ai.off > 14 && !ai.pilot) { this.relocate(v, ai); return; }
    ai.panic = Math.max(0, ai.panic - dt);
    if (ai.rev > 0) { ai.rev -= dt; v.throttle = -0.6; v.handbrake = false; v.steer = -steerToward(v, ai.tx, ai.tz).steer; return; }
    const st = steerToward(v, ai.tx, ai.tz, 2.0);
    v.steer = st.steer;
    let target = Math.min(this.pathSpeed(ai, v, ai.panic > 0 ? 1.15 : 1), ai.cruise * (1 - 0.12 * Weather.wet));
    if (Math.abs(st.diff) > 0.6) target = Math.min(target, 7);
    // whatever is ahead on this level
    const dl = Math.hypot(ai.tx - v.x, ai.tz - v.z) || 1;
    const dx = (ai.tx - v.x) / dl, dz = (ai.tz - v.z) / dl, ob = obstacleAhead(v, dx, dz, 10 + v.speed * 1.8);
    // (a person on foot is dealt with below)
    const obPed = !!ob && !ob.o.t && ob.o !== Player;
    let blocked = false;
    if (ob && !obPed) {
      target = Math.min(target, Math.max(0, (ob.d - 7) * 0.75));
      blocked = ob.d < 10;
      if (blocked && (ob.o === Player || ob.o.isPlayer)) { ai.honk += dt; if (ai.honk > 1.2) { ai.honk = -rand(1.5, 4); Audio.horn(v.x, v.z, 0.35); } }
    }
    // people on foot: down at a ramp's foot the car crosses a sidewalk, like a driveway, so those walking along it are
    // in the way too (obstacleAhead lets a walker on the sidewalk be: the street's cars keep off it); someone stood there
    // gets a honk, and held up a few seconds the car edges through at a walk (a nudge, not a hit: Body.carContact)
    const pd = v.y < 1.2 ? this.pedAhead(v, dx, dz, 10) : obPed ? { d: ob.d, p: ob.o } : null;
    if (pd && (!ob || obPed || pd.d < ob.d + 0.5)) {
      target = Math.min(target, Math.max(0, (pd.d - 3.5) * 0.8));
      if (pd.d < 6.5) {
        blocked = true;
        ai.pedWait = (ai.pedWait || 0) + dt;
        if (ai.pedWait > 1.5 && ai.honk >= 0) { ai.honk = -rand(2.5, 4); Audio.horn(v.x, v.z, 0.3); }
        if (ai.pedWait > 4 && (!ob || obPed || ob.d > 7.5)) { target = Math.max(target, 1.4); blocked = false; }
      }
    } else ai.pedWait = Math.max(0, (ai.pedWait || 0) - dt * 2);
    if (ai.honk < 0 && !(ob && !obPed && blocked)) ai.honk = Math.min(0, ai.honk + dt);
    speedControl(v, target);
    ai.lastTarget = target;
    if (target > 2 && v.speed < 0.4 && !blocked) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt);
    if (ai.stuck > 2.5) { ai.rev = 1.0; ai.stuck = 0; ai.stuckCount = (ai.stuckCount || 0) + 1; }
  },
  // the nearest person on foot ahead (dir) within d, in the car's way: walking or not, on the road or not
  pedAhead(v, dirx, dirz, d) {
    const rx = -dirz, rz = dirx, pl = v.t.Wd / 2 + 0.85, ex = v.x + dirx * d, ez = v.z + dirz * d;
    const cells = Bins.pedsBox(Math.min(v.x, ex) - pl, Math.min(v.z, ez) - pl, Math.max(v.x, ex) + pl, Math.max(v.z, ez) + pl, _fwCells);
    let best = null;
    for (let ci = 0; ci < cells.length; ci++) for (const p of cells[ci]) {
      // (people are on the ground: from a deck, only those within 1.8 m of the car's height: see obstacleAhead)
      const pdy = Math.abs(p.y - v.y);
      if (p.removed || p.rag || pdy > DECK.level || (pdy > 1.8 && v.onDeck)) continue;
      const dx = p.x - v.x, dz = p.z - v.z, ahead = dx * dirx + dz * dirz;
      if (ahead < 0.5 || ahead > d || Math.abs(dx * rx + dz * rz) >= pl || (best && ahead >= best.d)) continue;
      best = { d: ahead, p };
    }
    return best;
  },
  relocate(v, ai) {
    const L = BayLoop.locate(v.x, v.z, v.y);
    if (L && L.c) { this.start(v, L.c, L.lane, (L.i + 2) % BayLoop.lanes[L.c][L.lane].pts.length, ai); return; }
    if (L && L.rp) { if (L.rp.kind === 'on') this.enter(v, L.rp); else { const a = this.newAI(v, L.rp.c, 0, ai); a.path = L.rp.path.slice(L.i); a.end = L.rp; } return; }
    // down on the street: the street's driving, from the nearest crossing
    const look = ai.look, n = nearestNode(v.x, v.z);
    Traffic.makeTrafficAI(v, [n, nodeNeighbors(n[0], n[1])[0]]);
    Traffic.reroute(v);
    v.ai.look = look;
  },
  // how much of the new traffic starts on the freeway, with the player where they are
  share() {
    if (!this.ready) return 0;
    const pv = Player.vehicle, x = pv ? pv.x : Player.x, z = pv ? pv.z : Player.z, y = pv ? pv.y : Player.y;
    if (BayLoop.locate(x, z, y)) return FREEWAY.shareOn;
    return BayLoop.nearest(x, z).d < FREEWAY.near ? FREEWAY.share : 0;
  },
  // a car on the freeway 115 to 175 m ahead of or behind the player along it, not on a curve or where a ramp joins
  trySpawn() {
    const px = Player.x, pz = Player.z, q = BayLoop.nearest(px, pz);
    if (q.d > FREEWAY.near) return false;
    const c = Math.random() < 0.5 ? 'cw' : 'ccw', k = Math.random() < 0.55 ? 0 : 1, L = BayLoop.lanes[c][k].pts;
    const i = BayLoop.laneIdx(c, k, q.s + (Math.random() < 0.5 ? -1 : 1) * rand(115, 175)), p = L[i], nx = L[(i + 1) % L.length];
    if (p.v < BAYLOOP.v.main - 0.1 || nx.v < BAYLOOP.v.main - 0.1) return false;
    const dist = Math.hypot(p.x - px, p.z - pz);
    if (dist < 100 || dist > 210) return false;
    if (BayLoop.ramps.some(rp => rp.c === c && Math.abs(rp.mainIdx - this.idxOn(c, k, p)) < 16)) return false;
    for (const o of Vehicles.list) if (d2(o.x, o.z, p.x, p.z) < 24 * 24 && Math.abs(o.y - p.y) < 3) return false;
    let type = Traffic.pickType(districtAt(p.x, p.z));
    if (type === 'bus') type = 'sedan';
    const h = Math.atan2(nx.x - p.x, nx.z - p.z), v = Vehicles.spawn(type, p.x, p.z, h, { y: p.y });
    const sp = rand(19, 25); v.vx = Math.sin(h) * sp; v.vz = Math.cos(h) * sp;
    this.start(v, c, k, (i + 1) % L.length);
    v.traffic = true;
    return true;
  },
  // (the index of a lane point on lane 0 of c, for one on lane k: they're sampled the same way, but for the ramps' joins)
  idxOn(c, k, p) { return k === 0 ? BayLoop.lanes[c][0].pts.indexOf(p) : BayLoop.laneIdx(c, 0, p.s); },
  // a street car about to drive the block toward the freeway at an interchange: now and then an on-ramp instead
  maybeEnter(v, ai) {
    if (v.t.bus || v.policeUnit || v.emsUnit || ai.parkTarget || ai.fixed || v.missionCar) return;
    const a = ai.route[0], b = ai.route[1];
    if (!a || !b) return;
    const key = a[0] + ',' + a[1] + '>' + b[0] + ',' + b[1];
    if (ai.hwyKey === key) return;
    ai.hwyKey = key;
    const ic = this.graph().onAt.get(key);
    if (!ic || Math.random() > FREEWAY.enterP) return;
    this.enter(v, Math.random() < 0.5 ? ic.ramps.cwOn : ic.ramps.ccwOn);
  },

  // ---------- routes ----------
  // the graph: every crossing, every ramp's join with the freeway; streets both ways a block at street speed, the
  // freeway's lanes from join to join, the off-ramps from their join to the crossing a block inland, the on-ramps from
  // that crossing to their join
  G: null,
  graph() {
    if (this.G) return this.G;
    const NWd = NX + 1, NHd = NZ + 1, G0 = NWd * NHd, adj = [], onAt = new Map();
    const add = (a, b, cost, how) => (adj[a] = adj[a] || []).push({ b, cost, how });
    const gid = (i, j) => i + j * NWd;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      if (!nodeValid(i, j)) continue;
      for (const [a, b] of nodeNeighbors(i, j)) add(gid(i, j), gid(a, b), P / FREEWAY.streetV, null);
    }
    for (const c of ['cw', 'ccw']) {
      const ev = BayLoop.ramps.filter(rp => rp.c === c).sort((a, b) => a.mainIdx - b.mainIdx);
      for (let k = 0; k < ev.length; k++) {
        const a = ev[k], b = ev[(k + 1) % ev.length];
        add(G0 + a.id, G0 + b.id, this.laneTime(c, a.mainIdx, b.mainIdx), { main: c, from: a.mainIdx, to: b.mainIdx });
      }
    }
    for (const rp of BayLoop.ramps) {
      const nin = gid(rp.ic.Nin[0], rp.ic.Nin[1]);
      if (rp.kind === 'off') add(G0 + rp.id, nin, rp.time + (P - 30) / FREEWAY.streetV, { off: rp });
      else { add(nin, G0 + rp.id, rp.time, { on: rp }); onAt.set(rp.ic.Nin.join(',') + '>' + rp.ic.Nc.join(','), rp.ic); }
    }
    this.G = { adj, G0, gid, onAt, N: G0 + BayLoop.ramps.length + 2 };
    return this.G;
  },
  // time along lane 0 of c from its point i to its point j (round the loop if j comes before i)
  laneTime(c, i, j) { const L = BayLoop.lanes[c][0]; let t = L.pts[j].t - L.pts[i].t; if (t < 0) t += L.T; return t; },
  // Dijkstra from start to goal. start/goal: { node: [i, j] } a crossing, { lane: { c, i } } a point of a lane (its right
  // lane's numbering), start also { ramp, i }. Returns the steps (each { node } or an edge's how) or null.
  route(start, goal) {
    const G = this.graph(), S = G.N - 2, T = G.N - 1, extra = [];
    const xadd = (a, b, cost, how) => (extra[a] = extra[a] || []).push({ b, cost, how });
    const evs = c => BayLoop.ramps.filter(rp => rp.c === c);
    // where it starts
    if (start.node) { if (!nodeValid(start.node[0], start.node[1])) return null; xadd(S, G.gid(start.node[0], start.node[1]), 0, null); }
    if (start.lane) { const { c, i } = start.lane; for (const rp of evs(c)) xadd(S, G.G0 + rp.id, this.laneTime(c, i, rp.mainIdx), { main: c, from: i, to: rp.mainIdx }); }
    if (start.ramp) { const rp = start.ramp, rest = rp.time - (rp.path[start.i] ? rp.path[start.i].t : 0); if (rp.kind === 'on') xadd(S, G.G0 + rp.id, rest, { onPart: rp, i: start.i }); else xadd(S, G.gid(rp.ic.Nin[0], rp.ic.Nin[1]), rest + (P - 30) / FREEWAY.streetV, { offPart: rp, i: start.i }); }
    // (alongside an exit's taper: down it from here is one way to go too)
    if (start.offRamp) { const rp = start.offRamp.rp, i = start.offRamp.i; xadd(S, G.gid(rp.ic.Nin[0], rp.ic.Nin[1]), rp.time - (rp.path[i] ? rp.path[i].t : 0) + (P - 30) / FREEWAY.streetV, { offPart: rp, i }); }
    // (on the street into an on-ramp, heading for it: up it from here is one way to go too)
    if (start.onRamp) { const rp = start.onRamp.rp, i = start.onRamp.i; xadd(S, G.G0 + rp.id, rp.time - (rp.path[i] ? rp.path[i].t : 0), { onPart: rp, i }); }
    // where it ends
    if (goal.node) { if (!nodeValid(goal.node[0], goal.node[1])) return null; xadd(G.gid(goal.node[0], goal.node[1]), T, 0, null); }
    else {
      // (a goal just behind a join, alongside a ramp's taper, is there already: not round the loop to it)
      const { c, i } = goal.lane, LT = BayLoop.lanes[c][0].T;
      for (const rp of evs(c)) { const t = this.laneTime(c, rp.mainIdx, i), near = LT - t < 2; xadd(G.G0 + rp.id, T, near ? 0 : t, { main: c, from: rp.mainIdx, to: near ? rp.mainIdx : i }); }
    }
    // (both on the same side of the freeway with nothing to join between them: straight along it)
    if (start.lane && goal.lane && start.lane.c === goal.lane.c) {
      const c = start.lane.c, t = this.laneTime(c, start.lane.i, goal.lane.i);
      if (t < 60 && !evs(c).some(rp => this.laneTime(c, start.lane.i, rp.mainIdx) < t)) xadd(S, T, t, { main: c, from: start.lane.i, to: goal.lane.i });
    }
    // (a small binary heap)
    const dist = new Float64Array(G.N).fill(Infinity), prev = new Int32Array(G.N).fill(-1), how = new Array(G.N), heap = [];
    const push = (d, n) => { heap.push([d, n]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    dist[S] = 0; push(0, S);
    while (heap.length) {
      const [d, a] = pop();
      if (d > dist[a]) continue;
      if (a === T) break;
      for (const L of [G.adj[a], extra[a]]) if (L) for (const e of L) {
        const nd = d + e.cost;
        if (nd < dist[e.b]) { dist[e.b] = nd; prev[e.b] = a; how[e.b] = e.how; push(nd, e.b); }
      }
    }
    if (dist[T] === Infinity) return null;
    const steps = [];
    // (back from the goal: each node, then the edge that led to it, so that reversed the edge comes first)
    for (let n = T; n !== S && n >= 0; n = prev[n]) {
      if (n < G.G0) steps.push({ node: [n % (NX + 1), Math.floor(n / (NX + 1))] });
      if (how[n]) steps.push(how[n]);
    }
    steps.reverse();
    steps.time = dist[T];
    steps.usesHwy = steps.some(s => !s.node);
    return steps;
  },
  // the route as a polyline: the streets' lanes (offset from the middle: 0 for the police and the GPS, as before),
  // the freeway's right lane, the ramps' paths
  pathFor(steps, offset) {
    const out = [], run = [];
    const flush = () => { if (run.length >= 2) for (const p of buildLanePath(run, offset)) out.push(p); else if (run.length === 1) out.push({ x: run[0][0] * P, z: run[0][1] * P, turn: 0 }); run.length = 0; };
    const lane = (c, i, j) => { const L = BayLoop.lanes[c][0].pts, n = L.length; for (let k = i; ; k = (k + 1) % n) { out.push(L[k]); if (k === j) break; } };
    for (let k = 0; k < steps.length; k++) {
      const s = steps[k];
      if (s.node) { run.push(s.node); continue; }
      flush();
      if (s.main) lane(s.main, s.from, s.to);
      else if (s.on) for (const p of s.on.path) out.push(p);
      else if (s.off) { for (const p of s.off.path) out.push(p); run.push(s.off.ic.Nc); }
      else if (s.onPart) for (const p of s.onPart.path.slice(s.i)) out.push(p);
      else if (s.offPart) { for (const p of s.offPart.path.slice(s.i)) out.push(p); run.push(s.offPart.ic.Nc); }
    }
    flush();
    // (no doubled points: they make zero-length segments)
    const P2 = [];
    for (const p of out) { const l = P2[P2.length - 1]; if (!l || Math.hypot(p.x - l.x, p.z - l.z) > 0.3) P2.push(p); }
    return P2;
  },
  // where someone (at x, z, height y) is, as a route's start: on the freeway (its lane or a ramp) or the crossing ahead
  startAt(x, z, y, h) {
    const L = BayLoop.locate(x, z, y);
    if (L && L.c) {
      const i = BayLoop.laneIdx(L.c, 0, L.s), st = { lane: { c: L.c, i } };
      // (alongside an exit's taper, just past where it leaves the lane: down it is still a way to go)
      for (const rp of BayLoop.ramps) {
        if (rp.kind !== 'off' || rp.c !== L.c || this.laneTime(L.c, rp.mainIdx, i) > 1.6) continue;
        let bi = -1, bd = 36;
        for (let k = 0; k < Math.min(rp.path.length, 20); k++) { const d = d2(rp.path[k].x, rp.path[k].z, x, z); if (d < bd) { bd = d; bi = k; } }
        if (bi >= 0) st.offRamp = { rp, i: Math.min(bi + 2, rp.path.length - 1) };
      }
      return st;
    }
    if (L && L.rp) return { ramp: L.rp, i: L.i };
    const fx = Math.sin(h), fz = Math.cos(h), st = { node: nearestNode(x + fx * 18, z + fz * 18) };
    // (on the street that leads into an on-ramp, heading its way, short of the ramp: up it is a way to go too, the
    // crossing ahead being the one past it)
    for (const rp of BayLoop.ramps) {
      if (rp.kind !== 'on' || d2(rp.path[0].x, rp.path[0].z, x, z) > 90 * 90) continue;
      for (let i = 0; i + 1 < rp.path.length && !(rp.path[i].y > 0.3); i++) {
        const p = rp.path[i], q = rp.path[i + 1];
        if (d2(p.x, p.z, x, z) > 4 * 4) continue;
        const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
        if ((dx * fx + dz * fz) / l > 0.6) { st.onRamp = { rp, i }; return st; }
      }
    }
    return st;
  },
  // the GPS's line (11_hud.js), when the route takes the freeway (or you're on it); null and the streets as before
  gps(a, b, obj) {
    const P0 = Player, pv = P0.vehicle, x = pv ? pv.x : P0.x, z = pv ? pv.z : P0.z, y = pv ? pv.y : P0.y, h = pv ? pv.h : P0.h;
    const st = this.startAt(x, z, y, h), steps = this.route(st.node ? { node: a, onRamp: st.onRamp } : st, { node: b });
    if (!steps || (st.node && !steps.usesHwy)) return null;
    const path = this.pathFor(steps, 0), pts = [{ x, z }];
    // (from the point of the route nearest you on, every 10 m or so)
    let i0 = 0, bd = Infinity;
    for (let i = 0; i < Math.min(path.length, 60); i++) { const d = d2(path[i].x, path[i].z, x, z); if (d < bd) { bd = d; i0 = i; } }
    let last = pts[0];
    for (let i = i0; i < path.length; i++) { const p = path[i]; if (Math.hypot(p.x - last.x, p.z - last.z) > 10 || i === path.length - 1) { pts.push({ x: p.x, z: p.z }); last = p; } }
    pts.push({ x: obj.x, z: obj.z });
    return pts;
  },
  // a police car's path to (tx, tz) (height ty): when the freeway comes into it (either of them on it, or it's the
  // quicker way); null and the streets as before
  pursuitPath(v, tx, tz, ty) {
    const st = this.startAt(v.x, v.z, v.y, v.h);
    const gl = ty > 0.4 ? BayLoop.locate(tx, tz, ty) : null;
    // (on the freeway: to their lane; up an on-ramp: after them, to where it joins; down an exit: to where it leads)
    const goal = gl && gl.c ? { lane: { c: gl.c, i: BayLoop.laneIdx(gl.c, 0, gl.s) } }
      : gl && gl.rp ? (gl.rp.kind === 'on' ? { lane: { c: gl.rp.c, i: gl.rp.mainIdx } } : { node: gl.rp.ic.Nin })
      : { node: nearestNode(tx, tz) };
    const steps = this.route(st, goal);
    if (!steps || (st.node && goal.node && !steps.usesHwy)) return null;
    return this.pathFor(steps, 0);
  },
  // whether a police car may drive straight at its target (at tx, tz, height ty): on the same level, and where either
  // of them is on the freeway, only both on the same side of it (or the same ramp) and close, 15 m (beyond that the
  // lanes go round the curves, and the ramps have walls: straight at you would be through a parapet)
  losOk(v, tx, tz, ty, dist) {
    if (Math.abs(v.y - ty) >= 3) return false;
    if (v.y < 0.4 && ty < 0.4) return true;
    const a = BayLoop.locate(v.x, v.z, v.y), b = BayLoop.locate(tx, tz, ty);
    if (!a && !b) return true;
    return !!a && !!b && dist < 15 && (a.c ? a.c === b.c : a.rp === b.rp);
  },
};
// (for the tests: test/freeway.mjs)
if (typeof window !== 'undefined') Object.assign(window.__cbHwy || (window.__cbHwy = {}), { BayLoop, BAYLOOP, Freeway, FREEWAY, obstacleAhead });
