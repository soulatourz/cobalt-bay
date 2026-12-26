// ============================================================
// The Bay Line running: four trains round the line all day and night, spaced out evenly: up to speed between
// stations, braking into each platform, the doors open (a chime), people get off and on, the doors close, away; at
// each end of the line the train waits at the one platform there and goes back over the crossover on the other
// track. Ride it: up the stairs to a platform; the board says where the next train goes and when it's due (E waits
// for it). When one stops on your side, E boards it ($2.50, by card if you have one). You stand in the car with the
// city going by under the windows; at any stop, E gets you off. People wait on the platforms near you and get on;
// others get off and go down the stairs.
// ============================================================
const MetroRun = {
  trains: [], ride: null, plat: new Map(), etaC: null, rt: 0,
  init() {
    if (!Metro.path.length) return;
    const S = Metro.stops, n = METRO.trains;
    // every train starts as if it had just come in to the beach; the round trip, from running one round once
    const fresh = () => ({ s: S[0].s, dir: -1, v: 0, ph: 'dwell', t: METRO.dwell, at: 0, to: 0, doors: 1, side: -1 });
    const probe = fresh();
    let rt = 0;
    for (; rt < 5000; rt += 0.1) if (this.step(probe, 0.1) && probe.at === 0) break;
    this.rt = rt;
    this.trains = [];
    for (let k = 0; k < n; k++) {
      const T = Object.assign(fresh(), { id: k, cars: [] });
      for (let t = 0, until = k / n * rt + 9; t < until; t += 0.1) this.step(T, 0.1);
      for (let c = 0; c < METRO.cars; c++) T.cars.push(MetroGfx.makeCar());
      this.trains.push(T);
      this.place(T);
    }
  },
  // the next stop in the direction of travel (turning back at the ends)
  nextStop(T) {
    const S = Metro.stops;
    let i = T.at + T.dir;
    if (i < 0 || i >= S.length) { T.dir = -T.dir; i = T.at + T.dir; }
    return i;
  },
  // where a train will go from the stop it's at: the far end of the line
  destOf(T) {
    const last = Metro.stops.length - 1;
    const dir = T.at === 0 ? 1 : T.at === last ? -1 : T.dir;
    return dir > 0 ? last : 0;
  },
  // one train, dt on: waiting at a platform (the doors open, then close), or running to the next stop at the line's
  // speed, braking to stop at the platform's middle. True when it has just come in to a stop
  step(T, dt) {
    const M = METRO;
    if (T.ph === 'dwell') {
      T.t -= dt;
      T.doors = T.t > 2.2 && T.t < M.dwell - 0.8 ? Math.min(1, T.doors + dt / 1.4) : Math.max(0, T.doors - dt / 1.6);
      if (T.t <= 0) { T.ph = 'run'; T.to = this.nextStop(T); T.doors = 0; }
      return false;
    }
    const target = Metro.stops[T.to].s, dist = (target - T.s) * T.dir;
    let vmax = Math.min(M.speed, Math.sqrt(Math.max(0, 2 * M.dec * (dist - 0.05))));
    // slow round the corner: from the front of the train reaching it until the back has left it
    const half = M.cars * (M.carL + 0.4) / 2, za = Metro.curveS[0] - half, zb = Metro.curveS[1] + half;
    if (T.s > za && T.s < zb) vmax = Math.min(vmax, M.curveV);
    else { const ahead = T.dir > 0 ? za - T.s : T.s - zb; if (ahead > 0) vmax = Math.min(vmax, Math.sqrt(M.curveV * M.curveV + 2 * M.dec * ahead)); }
    T.v = T.v < vmax ? Math.min(vmax, T.v + M.acc * dt) : vmax;
    T.s += T.dir * T.v * dt;
    if (dist < 0.08 || (target - T.s) * T.dir < 0) {
      T.s = target; T.v = 0; T.ph = 'dwell'; T.t = M.dwell; T.at = T.to; T.doors = 0;
      T.side = Math.sign(Metro.laneAt(T.s, T.dir)) || 1;
      return true;
    }
    return false;
  },
  update(dt) {
    if (!this.trains.length) return;
    for (const T of this.trains) { if (this.step(T, dt)) this.arrive(T); this.place(T); }
    this.screenDoors();
    this.updatePlatforms(dt);
    this.sound(dt);
  },
  // the cars along the track (the first car at the far end of the line's direction): on the track the train is on
  // there, turned along it over the crossovers; the doors on the platform's side slide open; lights at the ends
  place(T) {
    const M = METRO, n = T.cars.length;
    T.cars.forEach((g, k) => {
      const s = T.s + ((n - 1) / 2 - k) * (M.carL + 0.4);
      const p = Metro.at(s), off = Metro.laneAt(s, T.dir) * M.gauge, slope = (Metro.laneAt(s + 0.5, T.dir) - Metro.laneAt(s - 0.5, T.dir)) * M.gauge;
      g.position.set(p.x + p.rx * off, M.floor, p.z + p.rz * off);
      g.rotation.y = p.h - Math.atan(slope);
      const U = g.userData, moving = T.doors > 0.001;
      U.closed.visible = !moving;
      for (const m of U.leaves) {
        m.visible = moving;
        if (moving) m.position.z = m.userData.z0 + m.userData.k * 0.62 * (m.userData.sg === -T.side ? T.doors : 0);
      }
      // head lights at the front, tail lights at the back; none between the cars
      U.lamp1.visible = k === 0; U.lamp0.visible = k === n - 1;
      U.lamp1.material = T.dir > 0 ? MetroGfx.headMat : MetroGfx.tailMat;
      U.lamp0.material = T.dir > 0 ? MetroGfx.tailMat : MetroGfx.headMat;
    });
  },
  // the platforms' glass doors open with a train's
  screenDoors() {
    for (const st of Metro.stops) for (const sd of st.sides) {
      const D = st.sdoors && st.sdoors[sd];
      if (!D || !D.shut.isMesh) continue;
      const open = this.trains.some(T => T.ph === 'dwell' && T.at === st.i && T.side === sd && T.doors > 0.35);
      D.shut.visible = !open; D.open.visible = open;
    }
  },
  // in at a platform: a chime, and a few people get off
  arrive(T) {
    const st = Metro.stops[T.at], d = Math.hypot(st.x - Player.x, st.z - Player.z);
    if (d < 120) Audio.metroChime(st.x, st.z);
    if (this.ride && this.ride.T === T) HUD.toast(`${st.name}${T.at === 0 || T.at === Metro.stops.length - 1 ? ' · end of the line' : ''}`);
    if (d < 70) Game.later(1.2, () => this.alight(T, st));
  },
  // where the doors on the platform side of each car are: just outside (x, z), just inside (inX, inZ), facing in (h)
  doorSpots(T) {
    const out = [], M = METRO;
    for (const g of T.cars) {
      const h = g.rotation.y, fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
      for (const dz of MetroGfx.car.doorsZ) {
        const ox = -lx * T.side * (M.carW / 2 + 0.9), oz = -lz * T.side * (M.carW / 2 + 0.9);
        const cx = g.position.x + fx * dz, cz = g.position.z + fz * dz;
        out.push({ x: cx + ox, z: cz + oz, inX: cx + ox * 0.25, inZ: cz + oz * 0.25, h: Math.atan2(-ox, -oz) });
      }
    }
    return out;
  },
  // ---------- riding ----------
  // the platform someone is on (and which side of the line)
  platformAt(x, z, y) {
    const M = METRO;
    if (y < M.floor - 0.6) return null;
    for (const st of Metro.stops) {
      const u = (x - st.x) * st.fx + (z - st.z) * st.fz, v = (x - st.x) * st.rx + (z - st.z) * st.rz;
      if (Math.abs(u) < M.platHalf + 0.5 && Math.abs(v) > M.platIn - 0.3 && Math.abs(v) < M.platOut + 0.3 && st.sides.includes(Math.sign(v))) return { st, side: Math.sign(v) };
    }
    return null;
  },
  trainAt(st, side) { return this.trains.find(T => T.ph === 'dwell' && T.at === st.i && T.side === side && T.doors > 0.6 && T.t > 2.5); },
  // when the next train will be in at a platform, and where it goes: each train run on (a copy) until it's there
  eta(st, side) {
    let best = Infinity, dest = null;
    for (const T of this.trains) {
      const c = { s: T.s, dir: T.dir, v: T.v, ph: T.ph, t: T.t, at: T.at, to: T.to, doors: T.doors, side: T.side };
      for (let tt = 0; tt < best && tt < 1500; tt += 0.5) {
        if (c.ph === 'dwell' && c.at === st.i && c.side === side && c.t > 2.5) { best = tt + (c.doors < 0.6 ? 1 : 0); dest = this.destOf(c); break; }
        this.step(c, 0.5);
      }
    }
    return best < Infinity ? { t: best, dest } : null;
  },
  etaFor(st, side) {
    const C = this.etaC;
    if (!C || C.st !== st || C.side !== side || Game.time - C.at > 3) {
      const e = this.eta(st, side);
      this.etaC = e ? { st, side, at: Game.time, t: e.t, dest: e.dest } : null;
    }
    return this.etaC ? { t: Math.max(0, this.etaC.t - (Game.time - this.etaC.at)), dest: this.etaC.dest } : null;
  },
  prompt(key) {
    if (this.ride || Player.vehicle || Player.state !== 'foot') return null;
    const pl = this.platformAt(Player.x, Player.z, Player.y);
    if (!pl) return null;
    const T = this.trainAt(pl.st, pl.side);
    if (T) return `${key('E')} Board the train to ${Metro.stops[this.destOf(T)].name} ($${METRO.fare.toFixed(2)})`;
    const e = this.etaFor(pl.st, pl.side);
    if (!e) return null;
    const m = Math.floor(e.t / 60), s = Math.floor(e.t % 60);
    return `Bay Line to ${Metro.stops[e.dest].name}: next train ${e.t < 15 ? 'arriving' : `in ${m}:${String(s).padStart(2, '0')}`} &nbsp; ${key('E')} Wait for it`;
  },
  interact() {
    if (this.ride || Player.vehicle || Player.state !== 'foot') return false;
    const pl = this.platformAt(Player.x, Player.z, Player.y);
    if (!pl) return false;
    const T = this.trainAt(pl.st, pl.side);
    if (!T) { this.wait(pl.st, pl.side); return true; }
    if (Police.heatLevel > 0) { HUD.toast('Not with the police after you'); return true; }
    if (!Money.pay(METRO.fare)) { HUD.toast("You can't pay the fare"); return true; }
    this.board(T);
    return true;
  },
  // waiting for the next train: a dip to black, and it's pulling in (the clock moves on by the wait)
  wait(st, side) {
    const P = Player;
    Acts.start({
      name: 'Bay Line', smooth: true, cutIn: true,
      steps: [{ label: 'Waiting for the train', dur: 0.4, x: P.x, z: P.z, h: P.h, y: P.y, enter: () => this.fastForward(st, side) }],
    });
  },
  fastForward(st, side) {
    let t = 0;
    while (t < 1500 && !this.trainAt(st, side)) { for (const T of this.trains) this.step(T, 0.1); t += 0.1; }
    for (const T of this.trains) this.place(T);
    this.screenDoors();
    Time.addHours(t * Time.speed);
    this.etaC = null;
    return t;
  },
  // on board: in the car nearest you, standing by a pole; the camera rides alongside, turning with the train
  board(T) {
    const P = Player;
    let best = 0, bd = Infinity;
    T.cars.forEach((g, k) => { const d = Math.hypot(g.position.x - P.x, g.position.z - P.z); if (d < bd) { bd = d; best = k; } });
    const g = T.cars[best], dep = this.destOf(T) > T.at ? 1 : -1;
    const R = this.ride = { T, car: best, z: (Math.random() < 0.5 ? -1.6 : 1.6) + rand(-0.25, 0.25), x: (Math.random() < 0.5 ? -0.32 : 0.32), board: T.at, t0: Game.time, lastH: g.rotation.y };
    // (the camera behind and out to the side, the city beyond)
    const behind = g.rotation.y + (dep > 0 ? Math.PI : 0), outer = g.rotation.y - Math.PI / 2 * T.side;
    const cam = behind + wrapAngle(outer - behind) * 0.55;
    Audio.metroDoors && Audio.metroDoors();
    Acts.start({
      name: 'Bay Line',
      steps: [{
        label: 'Riding', dur: 1e9, x: g.position.x, z: g.position.z, h: g.rotation.y, y: METRO.floor,
        cam, pitch: 0.14, view: { dist: 9.5, ty: 1.5, side: 0 },
        enter: () => { R.lastH = g.rotation.y; this.keepIn(); },
        drive: () => { this.keepIn(); return 0; },
        noSkip: () => Game.time - R.t0 < 1.2 || !(T.ph === 'dwell' && T.doors > 0.5 && T.t > 2.2),
        prompt: (key) => {
          const st = Metro.stops[T.at];
          if (T.ph === 'dwell' && T.doors > 0.5 && T.t > 2.2) return `${st.name}${T.at === 0 || T.at === Metro.stops.length - 1 ? ' · end of the line' : ''} &nbsp; ${key('E')} Get off`;
          return `Bay Line to ${Metro.stops[this.destOf(T)].name} · next stop: ${Metro.stops[T.ph === 'run' ? T.to : T.at].name}`;
        },
      }],
      done: () => this.getOff(),
      cancel: () => { this.ride = null; },
    });
  },
  // each frame: you're where your spot in the car is now (and the camera turns as the car does)
  keepIn() {
    const R = this.ride;
    if (!R) return;
    const g = R.T.cars[R.car], h = g.rotation.y, fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
    const P = Player;
    P.x = g.position.x + fx * R.z + lx * R.x; P.z = g.position.z + fz * R.z + lz * R.x; P.y = METRO.floor + 0.02; P.h = h + Math.PI / 2 * (R.x > 0 ? -1 : 1);
    CameraRig.yaw += wrapAngle(h - R.lastH); R.lastH = h;
  },
  // off at the platform, by the nearest door
  getOff() {
    const R = this.ride;
    this.ride = null;
    if (!R) return;
    const T = R.T, st = Metro.stops[T.at];
    const doors = this.doorSpots(T);
    let best = doors[0], bd = Infinity;
    for (const d of doors) { const dd = Math.hypot(d.x - Player.x, d.z - Player.z); if (dd < bd) { bd = dd; best = d; } }
    // facing along the platform toward its stairs, the camera behind you (not in the train)
    const stair = T.side > 0 ? st.stairR : st.stairL, h = stair ? Math.atan2(stair.top[0] - best.x, stair.top[1] - best.z) : best.h + Math.PI;
    Player.place(best.x, best.z, h, METRO.floor);
    CameraRig.yaw = h + Math.PI; CameraRig.pitch = 0.22; CameraRig.init = false;
    const dx = st.fx * st.stair, dz = st.fz * st.stair, way = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'east' : 'west') : (dz > 0 ? 'south' : 'north');
    HUD.toast(`${st.name} station · the stairs down are at the ${way} end`);
    Save.d.stats.metro = (Save.d.stats.metro || 0) + 1;
  },
  // ---------- people on the platforms near you ----------
  updatePlatforms(dt) {
    this.platT = (this.platT || 0) - dt;
    if (this.platT > 0) return;
    this.platT = 0.5;
    const M = METRO;
    for (const st of Metro.stops) {
      const d = Math.hypot(st.x - Player.x, st.z - Player.z);
      let L = this.plat.get(st.i);
      if (d > 110) { if (L) { for (const p of L) if (!p.removed) p.remove(); this.plat.delete(st.i); } continue; }
      const busy = Time.hour > 6 && Time.hour < 23 ? 1 : 0.35;
      // (coming up to a station: a few people already waiting on each platform)
      if (!L) { L = []; this.plat.set(st.i, L); for (const sd of st.sides) for (let k = Math.round(rand(0.6, 3.4) * busy); k > 0; k--) this.waiter(st, sd, L, d); }
      for (let k = L.length - 1; k >= 0; k--) if (L[k].removed || L[k].dead) L.splice(k, 1);
      // someone comes up the stairs now and then, up to a few a side (more by day than late at night)
      if (L.filter(p => p.metroWait).length < 4 * st.sides.length && Math.random() < 0.1 * busy) this.waiter(st, st.sides[Math.floor(Math.random() * st.sides.length)], L, d);
      // a train in on a side: those waiting there get on
      for (const T of this.trains) {
        if (T.ph !== 'dwell' || T.at !== st.i || T.doors < 0.9 || T.t > M.dwell - 3 || T.t < 3.5) continue;
        const doors = this.doorSpots(T);
        for (const p of L) {
          if (p.metroWait !== T.side || p.metroGo || p.state !== 'stand' || p.y < M.floor - 0.3) continue;
          let best = doors[0], bd = Infinity;
          for (const dd of doors) { const q = Math.hypot(dd.x - p.x, dd.z - p.z); if (q < bd) { bd = q; best = dd; } }
          p.metroGo = true; p.state = 'goto'; p.speed = rand(1.2, 1.5);
          p.target = { x: best.x, z: best.z, ghost: true, next: { x: best.inX, z: best.inZ, then: 'remove', ghost: true } };
        }
      }
    }
  },
  // someone waiting on a platform, facing the track: already there when you're a way off; with you close by, they
  // come up the stairs from the street to a spot on the platform
  waiter(st, sd, L, d) {
    const M = METRO, u = rand(-M.platHalf + 3, M.platHalf - 3), v = sd * rand(M.platIn + 0.9, M.platOut - 0.8);
    const x = st.x + st.fx * u + st.rx * v, z = st.z + st.fz * u + st.rz * v;
    const h = Math.atan2(-st.rx * sd, -st.rz * sd) + rand(-0.5, 0.5), stair = sd > 0 ? st.stairR : st.stairL;
    let p;
    if (d > 30 || !stair) {
      if (d < 30 && this.seen(x, z)) return null;
      p = Peds.spawnAt(x, z, { look: randomLook(), tag: 'metro', h, state: 'stand', noMind: true });
      p.y = M.floor;
    } else {
      const [bx, bz] = stair.bottom;
      if (Player.y < 3 && Math.hypot(bx - Player.x, bz - Player.z) < 40 && this.seen(bx, bz)) return null;
      p = Peds.spawnAt(bx, bz, { look: randomLook(), tag: 'metro', h: Math.atan2(stair.top[0] - bx, stair.top[1] - bz), state: 'goto', noMind: true });
      p.speed = rand(1.1, 1.4);
      p.target = { x: stair.top[0], z: stair.top[1], ghost: true, next: { x, z, ghost: true, then: 'stand' } };
    }
    p.onSlabs = true; p.timer = 1e9; p.metroWait = sd; p.standH = h;
    L.push(p);
    return p;
  },
  // getting off: a few step out of the doors and go down the stairs to the street
  alight(T, st) {
    if (!(T.ph === 'dwell' && T.at === st.i)) return;
    const L = this.plat.get(st.i);
    if (!L) return;
    const doors = this.doorSpots(T), n = Math.floor(rand(0, 3.6));
    const stair = T.side > 0 ? st.stairR : st.stairL;
    for (let k = 0; k < n && stair; k++) {
      const d = doors[Math.floor(Math.random() * doors.length)];
      const p = Peds.spawnAt(d.inX, d.inZ, { look: randomLook(), tag: 'metro', h: d.h + Math.PI, state: 'goto', noMind: true });
      p.onSlabs = true; p.y = METRO.floor; p.timer = 1e9; p.speed = rand(1.1, 1.4);
      p.target = { x: d.x, z: d.z, ghost: true, next: { x: stair.top[0], z: stair.top[1], ghost: true, next: { x: stair.bottom[0], z: stair.bottom[1], ghost: true, then: 'walk' } } };
      L.push(p);
    }
  },
  // can you see that spot (so nobody appears out of thin air in front of you)
  seen(x, z) { const dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz) || 1; return (dx * -Math.sin(CameraRig.yaw) + dz * -Math.cos(CameraRig.yaw)) / d > 0.3; },
  // the trains heard from below and beside: a rumble that swells as one passes, the wheels' beat over the joints
  sound(dt) {
    let lvl = 0, sp = 0;
    for (const T of this.trains) for (const g of T.cars) {
      const d = Math.hypot(g.position.x - camera.position.x, g.position.y - camera.position.y, g.position.z - camera.position.z);
      const k = clamp(1 - d / 140, 0, 1) ** 2 * (0.15 + 0.85 * T.v / METRO.speed);
      if (k > lvl) { lvl = k; sp = T.v; }
    }
    if (this.ride) { lvl = Math.max(lvl, 0.3 + 0.4 * this.ride.T.v / METRO.speed); sp = this.ride.T.v; }
    Audio.metroTick(lvl, sp, dt);
  },
  blips() { return Metro.stops.map(st => ({ x: st.x, z: st.z, glyph: 'M', color: '#6fa8ff', small: true, name: `${st.name} station`, desc: `Bay Line · $${METRO.fare.toFixed(2)} a ride · a train every few minutes` })); },
  reset() { if (this.ride && Acts.cur) Acts.abort(); this.ride = null; },
};
