// ============================================================
// Fuel. Every car and bike you drive has a tank: it drains with distance, harder with your foot down; a full one
// lasts half an hour or so of city driving. Low, and the gauge goes amber and you're told where the nearest station
// is; nearly empty it stutters; empty, the engine dies and the car rolls to a stop (the brakes still work). At a
// station, stop beside a pump and press T: your guy gets out, puts the nozzle in the filler and the numbers run
// (E skips), pays and gets back in. A gas can from a mini mart gets an empty car to the next station.
// And other drivers fill up too: a car turns in off the avenue, stops at a free pump, the driver gets out and
// stands by it with the hose in, then drives on.
// ============================================================
const FUEL = { kmPerGal: 1.86, idleGal: 0.0006, low: 0.22, crit: 0.07, galPerSec: 2.2, canGal: 2.5, canPrice: 25 };
const Fuel = {
  sputT: 0, sput: 0, warnT: 0, npcT: 12, npcs: [], hoses: [], live: null,
  // (aircraft, boats and the army's armour keep their own tanks)
  uses(v) { return !!v && !v.t.air && !v.t.boat && !v.t.mil && !v.t.pedal && !v.t.scoot && !v.turret && !v.dead; },
  tankGal(v) { return v.t.moto ? 4.2 : v.t.bus ? 60 : clamp(v.t.L * 3.1, 11, 34); },
  // how far a gallon goes, against an ordinary car's
  eff(v) { return v.t.moto ? 3 : v.t.bus ? 0.4 : 1; },
  ensure(v) { if (v.fuel === undefined) v.fuel = v.missionCar || v.owned ? 1 : v.parked ? rand(0.3, 0.95) : rand(0.45, 1); return v.fuel; },
  // ---------- each frame ----------
  update(dt) {
    const v = Player.vehicle;
    if (v && this.uses(v) && Player.state === 'car' && !Game.over) {
      this.ensure(v);
      const gal = FUEL.idleGal * dt + v.speed * dt * (0.45 + 0.75 * Math.max(0, v.throttle)) / (FUEL.kmPerGal * 1000 * this.eff(v));
      const was = v.fuel;
      v.fuel = Math.max(0, v.fuel - gal / this.tankGal(v));
      if (was >= FUEL.low && v.fuel < FUEL.low) this.warnLow(v);
      if (was >= FUEL.crit && v.fuel < FUEL.crit) HUD.toast('Running on fumes: get gas soon');
      if (was > 0 && v.fuel <= 0) this.outOfGas(v);
      // your own cars keep what's in their tanks
      if (v.owned && (this.saveT = (this.saveT || 0) - dt) <= 0) { this.saveT = 2; const c = Save.d.home.cars.find(k => k.id === v.owned); if (c) c.fuel = +v.fuel.toFixed(4); }
      // nearly empty: the engine coughs now and then
      this.sputT -= dt; this.sput = Math.max(0, this.sput - dt);
      if (v.fuel > 0 && v.fuel < FUEL.crit * 0.6 && this.sputT <= 0) { this.sputT = rand(0.8, 2.6) * (0.4 + v.fuel / (FUEL.crit * 0.6)); this.sput = rand(0.18, 0.4); }
    }
    this.npcTick(dt);
  },
  // the controls: no fuel, no power; nearly empty, it stutters
  throttle(v, thr) {
    if (!this.uses(v) || v.fuel === undefined) return thr;
    if (v.fuel <= 0) return v.fwd > 0.8 ? Math.min(0, thr) : 0;
    if (this.sput > 0 && thr > 0) return thr * 0.12;
    return thr;
  },
  dead(v) { return this.uses(v) && v.fuel !== undefined && v.fuel <= 0; },
  warnLow(v) {
    const n = this.nearest(Player.x, Player.z);
    HUD.toast(n ? `Low on fuel. Nearest gas: ${n.label}, ${Units.dist(n.d)}` : 'Low on fuel');
    HUD.hint('fuel', 'Low on fuel: gas stations are the ⛽ on the map. Stop beside a pump and press T to fill up.');
  },
  outOfGas(v) {
    HUD.big('Out of gas', Save.d.gasCans ? 'You have a gas can: press T to pour it in' : 'Walk to a station (a mini mart sells gas cans), or find another car', 'bad');
    Audio.click && Audio.click(0.6, 0.5);
  },
  // the nearest station, with a name for it: the brand and the avenue its mart is on
  nearest(x, z) {
    let best = null, bd = Infinity;
    for (const st of City.stations) { const d = Math.hypot(st.cx - x, st.cz - z); if (d < bd) { bd = d; best = st; } }
    return best ? { st: best, d: bd, label: this.label(best) } : null;
  },
  label(st) { return `${FUEL_BRANDS[st.brand].name} on ${STREET_NAMES_X[st.bi + 1] || 'the avenue'}`; },
  price(st) { return FUEL_PRICE[st.brand][0]; },
  // ---------- at the pump ----------
  // the pump a stopped car is beside: the lane it's in, the nearer pump along it, the island on that side
  bayFor(v) {
    if (!v || !this.uses(v) || v.speed > 0.6) return null;
    for (const st of City.stations) {
      const c = st.canopy;
      if (v.cx < c.x0 - 1 || v.cx > c.x1 + 1 || v.cz < c.z0 || v.cz > c.z1) continue;
      let lane = null;
      for (const L of st.lanes) if (Math.abs(v.cz - L) < 1.9) lane = L;
      if (lane === null) return null;
      let pump = null, pd = 4.6;
      for (const p of st.pumps) { const d = Math.abs(p.x - v.cx); if (Math.abs(p.z - lane) < 4 && (d < pd || (d === pd && pump && Math.abs(p.z - v.cz) < Math.abs(pump.z - v.cz)))) { pd = d; pump = p; } }
      if (!pump) return null;
      // (the middle lane has an island on both sides: the nearer one)
      const isl = st.pumps.filter(p => p.x === pump.x && Math.abs(p.z - lane) < 4).sort((a, b) => Math.abs(a.z - v.cz) - Math.abs(b.z - v.cz))[0];
      return { st, lane, pump: isl };
    }
    return null;
  },
  // where the filler is (on the car's side facing the pump), where to stand to fill it, which way is out
  fillGeom(v, pump) {
    const h = v.h, lx = Math.cos(h), lz = -Math.sin(h), fx = Math.sin(h), fz = Math.cos(h);
    const side = lz * (pump.z - v.cz) + lx * (pump.x - v.cx) > 0 ? 1 : -1;
    const [px, pz] = v.local(side * (v.t.Wd / 2 + 0.02), -v.t.L / 2 + 0.9);
    const ox = lx * side, oz = lz * side;
    const fy = (v.y || CURB) + (v.t.moto ? 0.75 : 0.88);
    return { x: px, z: pz, y: fy, ox, oz, side, sx: px + ox * 0.72 + fx * 0.2, sz: pz + oz * 0.72 + fz * 0.2 };
  },
  prompt(key) {
    const v = Player.vehicle;
    if (!v || Player.state !== 'car' || Acts.cur) return null;
    const b = this.bayFor(v);
    if (b) {
      this.ensure(v);
      const gal = (1 - v.fuel) * this.tankGal(v), cost = gal * this.price(b.st);
      if (gal < 0.3) return `Tank's full (${FUEL_BRANDS[b.st.brand].name} $${this.price(b.st).toFixed(2)} a gallon)`;
      return `${key('T')} Fill up · ${gal.toFixed(1)} gal · $${Math.ceil(cost)}`;
    }
    if (this.uses(v) && v.fuel !== undefined && v.fuel < FUEL.low && (Save.d.gasCans || 0) > 0 && v.speed < 0.6) return `${key('T')} Pour in your gas can (+${FUEL.canGal} gal)`;
    return null;
  },
  tryFill() {
    const v = Player.vehicle;
    if (!v || Player.state !== 'car' || Acts.cur || Game.over || Game.holdControls) return false;
    const b = this.bayFor(v);
    if (b) {
      this.ensure(v);
      const price = this.price(b.st);
      let gal = (1 - v.fuel) * this.tankGal(v);
      if (gal < 0.3) { HUD.toast("The tank's full"); return true; }
      if (Money.total() < price) { HUD.toast("You can't pay for any gas"); return true; }
      gal = Math.min(gal, Money.total() / price);
      this.fill(v, b, gal, price);
      return true;
    }
    if (this.uses(v) && v.fuel !== undefined && v.fuel < FUEL.low && (Save.d.gasCans || 0) > 0 && v.speed < 0.6) { this.fill(v, null, Math.min(FUEL.canGal, (1 - v.fuel) * this.tankGal(v)), 0); return true; }
    return false;
  },
  // out by the filler with the nozzle in (or the can tipped up), the numbers running; back in the car after
  fill(v, bay, gal, price) {
    const tank = this.tankGal(v), from = v.fuel, to = Math.min(1, from + gal / tank);
    const can = !bay;
    const g = this.fillGeom(v, can ? { x: v.cx + Math.cos(v.h) * 3, z: v.cz - Math.sin(v.h) * 3 } : bay.pump);
    const dur = can ? 5 : clamp(gal / FUEL.galPerSec, 2.5, 9);
    Game.holdControls = true; v.handbrake = true;
    Acts.fade(1);
    Game.later(0.62, () => {
      Game.holdControls = false;
      if (Player.vehicle !== v || v.dead) { Acts.fade(0); return; }
      Game.exitVehicle(true);
      v.handbrake = true;
      const hf = Math.atan2(g.x - g.sx, g.z - g.sz);
      let hose = null, paid = false;
      const settle = (k) => {
        if (paid) return;
        paid = true;
        const got = gal * k, cost = Math.round(got * price * 100) / 100;
        v.fuel = from + (to - from) * k;
        if (can) { Save.d.gasCans = Math.max(0, (Save.d.gasCans || 0) - 1); HUD.toast(`${got.toFixed(1)} gallons from the can. Get to a station.`); }
        else { Money.pay(cost); Save.d.stats.gallons = (Save.d.stats.gallons || 0) + got; HUD.toast(`${got.toFixed(1)} gallons · $${cost.toFixed(2)}`); Audio.cash && Audio.cash(); }
        v.fuelWarn = 0;
      };
      const ok = Acts.start({
        name: can ? 'Gas can' : 'Filling up', cutIn: true,
        steps: [{
          label: can ? 'Pouring' : 'Filling up', dur, x: g.sx, z: g.sz, h: hf,
          cam: v.h + Math.PI + g.side * 0.55, pitch: 0.2, view: { dist: 4.4, ty: 1.15, side: 0, at: [(g.x + g.sx) / 2, (g.z + g.sz) / 2] },
          enter: () => { hose = can ? this.showCan(g) : this.showHose(bay.st, bay.pump, g); },
          drive: (a, dt, A) => { v.fuel = from + (to - from) * clamp(A.t / dur, 0, 1); return 0; },
          ik: (rig) => { const nz = hose && hose.grip; if (nz) rig.armIK(1, nz.x, nz.y, nz.z, g.ox * 0.4, -0.85, g.oz * 0.4); },
          prompt: (key, A) => {
            const k = clamp(A.t / dur, 0, 1), got = gal * k;
            return can ? `Pouring in the gas can &nbsp; ${key('E')} Skip` : `Filling up · ${got.toFixed(2)} gal · $${(got * price).toFixed(2)} &nbsp; ${key('E')} Skip`;
          },
          done: () => settle(1),
          leave: () => { if (hose) this.hideHose(hose); hose = null; },
        }],
        done: () => { this.backIn(v); },
        cancel: () => { if (hose) this.hideHose(hose); hose = null; settle(0.5); },
      });
      if (!ok) { Acts.fade(0); Game.enterVehicle(v); }
    });
  },
  backIn(v) {
    if (v.removed || v.dead || Player.vehicle) return;
    Game.enterVehicle(v);
    v.handbrake = false;
    CameraRig.yaw = v.h + Math.PI; CameraRig.init = false;
  },
  // ---------- the hose and the nozzle (and the can) ----------
  hoseMat() { return this._hm || (this._hm = new THREE.MeshStandardMaterial({ color: 0x151618, roughness: 0.55, metalness: 0.05 })); },
  // the pump's hose run from its top on the side facing the lane down to the nozzle in the filler
  showHose(st, pump, g) {
    let H = this.hoses.find(h => !h.busy);
    if (!H) {
      const grp = new THREE.Group();
      const noz = new THREE.Group();
      const hm = this.hoseMat(), steel = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.3, metalness: 0.9 });
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.13, 0.24), hm); handle.position.set(0, -0.02, -0.12);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.16, 8), steel); spout.rotation.x = Math.PI / 2; spout.position.set(0, 0.02, 0.06);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.16), steel); lever.position.set(0, -0.09, -0.1);
      noz.add(handle, spout, lever);
      grp.add(noz);
      var parts = [handle, lever];
      const tube = new THREE.Mesh(new THREE.BufferGeometry(), hm); tube.castShadow = true;
      grp.add(tube);
      scene.add(grp);
      H = { grp, noz, tube, parts, busy: false };
      this.hoses.push(H);
    }
    H.busy = true; H.grp.visible = true; H.tube.visible = !!st;
    for (const p of H.parts) p.visible = !!st;
    // the nozzle: just out from the filler, the spout in it, tipped down a little
    const nx = g.x + g.ox * 0.17, nz = g.z + g.oz * 0.17, ny = g.y + 0.05;
    H.noz.position.set(nx, ny, nz);
    H.noz.lookAt(g.x - g.ox * 0.05, g.y - 0.06, g.z - g.oz * 0.05);
    H.grip = { x: nx + g.ox * 0.11, y: ny - 0.04, z: nz + g.oz * 0.11 };
    if (st) {
      const sd = Math.sign(g.z - pump.z) || 1, Y = CURB + 0.2;
      const a = new THREE.Vector3(pump.x, Y + 1.66, pump.z + sd * 0.33);
      const e = new THREE.Vector3(nx + g.ox * 0.2, ny - 0.02, nz + g.oz * 0.2);
      const m1 = new THREE.Vector3(pump.x + (e.x - pump.x) * 0.25, Y + 0.9, a.z + sd * 0.25);
      const m2 = new THREE.Vector3((a.x + e.x) / 2, Math.max(CURB + 0.12, Math.min(a.y, e.y) - 0.75), (a.z + e.z) / 2 + sd * 0.15);
      const curve = new THREE.CatmullRomCurve3([a, m1, m2, e]);
      H.tube.geometry.dispose();
      H.tube.geometry = new THREE.TubeGeometry(curve, 28, 0.022, 6, false);
    }
    return H;
  },
  // a red gas can tipped into the filler
  showCan(g) {
    const H = this.showHose(null, null, g);
    if (!H.can) {
      H.can = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.3), new THREE.MeshStandardMaterial({ color: 0xc8261e, roughness: 0.45 }));
      body.position.set(0, 0.06, -0.24); body.rotation.x = -0.6;
      H.can.add(body);
      H.noz.add(H.can);
    }
    H.can.visible = true;
    return H;
  },
  hideHose(H) { H.busy = false; H.grp.visible = false; if (H.can) H.can.visible = false; },
  // ---------- other drivers filling up ----------
  npcTick(dt) {
    for (const N of [...this.npcs]) this.npcStep(N, dt);
    if ((this.npcT -= dt) > 0 || !City.stations.length) return;
    this.npcT = rand(14, 32);
    for (const st of City.stations) {
      const d = Math.hypot(st.cx - Player.x, st.cz - Player.z);
      if (d > 190 || this.npcs.filter(N => N.st === st).length >= 2) continue;
      const v = this.pickCar(st);
      if (v) { this.startNpc(v, st); break; }
    }
  },
  // a car coming down an avenue toward one of the driveways, in the lane by the curb, far enough back to turn in
  pickCar(st) {
    const ex = (st.bi + 1) * P - LANE, wx = st.bi * P + LANE;
    for (const v of Vehicles.list) {
      if (!v.ai || v.ai.mode !== 'traffic' || !v.traffic || v.dead || v.isPlayer || v.policeUnit || v.t.bus || v.t.police || v.t.taxi || v.missionCar || v.ai.parkTarget || v.ai.panic > 0 || v.speed < 3) continue;
      // southbound on the east avenue (turns right, west, into the east driveway), or northbound on the west one
      if (Math.abs(v.x - ex) < 1.3 && Math.abs(wrapAngle(v.h)) < 0.3 && v.z > st.cz - 70 && v.z < st.cz - 26) return v;
      if (Math.abs(v.x - wx) < 1.3 && Math.abs(wrapAngle(v.h - Math.PI)) < 0.3 && v.z < st.cz + 70 && v.z > st.cz + 26) return v;
    }
    return null;
  },
  // which pump: heading west the island's on the left (south) of lanes 0 and 1; heading east, north of lanes 1 and 2
  freeBay(st, dir) {
    const opts = [];
    const lanes = dir < 0 ? [[st.lanes[0], st.islands[0].z], [st.lanes[1], st.islands[1].z]] : [[st.lanes[1], st.islands[0].z], [st.lanes[2], st.islands[1].z]];
    for (const [L, iz] of lanes) {
      // a lane with anyone in it under the canopy, or a car coming through it the other way, is no good
      if (this.npcs.some(N => N.st === st && N.lane === L)) continue;
      if (Vehicles.list.some(o => !o.dead && Math.abs(o.cz - L) < 2.2 && o.cx > st.canopy.x0 - 6 && o.cx < st.canopy.x1 + 6)) continue;
      for (const p of st.pumps) if (Math.abs(p.z - iz) < 0.1) opts.push({ lane: L, pump: p });
    }
    return opts.length ? opts[Math.floor(Math.random() * opts.length)] : null;
  },
  startNpc(v, st) {
    const dir = Math.abs(wrapAngle(v.h)) < 1.5 ? -1 : 1;   // southbound turns west (-1); northbound turns east (+1)
    const bay = this.freeBay(st, dir);
    if (!bay) return;
    const L = bay.lane, ex = (st.bi + 1) * P - LANE, wx = st.bi * P + LANE, half = v.t.L / 2 - 0.9;
    const stopX = dir < 0 ? bay.pump.x - half : bay.pump.x + half;
    let inPath, outPath, rejoin;
    if (dir < 0) {
      inPath = [{ x: v.x, z: v.z, turn: 0 }, { x: ex, z: L - 9, turn: 0 }, { x: ex - 0.4, z: L - 3.5, turn: 1 }, { x: ex - 2.6, z: L - 0.6, turn: 0 }, { x: ex - 6.5, z: L, turn: 0 }, { x: stopX, z: L, turn: 0 }];
      outPath = [{ x: stopX, z: L, turn: 0 }, { x: wx + 6.5, z: L, turn: 0 }, { x: wx + 2.6, z: L - 0.6, turn: 1 }, { x: wx + 0.4, z: L - 3.5, turn: 0 }, { x: wx, z: L - 9, turn: 0 }, { x: wx, z: L - 26, turn: 0 }];
      rejoin = [[st.bi, st.bj + 1], [st.bi, st.bj]];
    } else {
      inPath = [{ x: v.x, z: v.z, turn: 0 }, { x: wx, z: L + 9, turn: 0 }, { x: wx + 0.4, z: L + 3.5, turn: 1 }, { x: wx + 2.6, z: L + 0.6, turn: 0 }, { x: wx + 6.5, z: L, turn: 0 }, { x: stopX, z: L, turn: 0 }];
      outPath = [{ x: stopX, z: L, turn: 0 }, { x: ex - 6.5, z: L, turn: 0 }, { x: ex - 2.6, z: L + 0.6, turn: 1 }, { x: ex - 0.4, z: L + 3.5, turn: 0 }, { x: ex, z: L + 9, turn: 0 }, { x: ex, z: L + 26, turn: 0 }];
      rejoin = [[st.bi + 1, st.bj], [st.bi + 1, st.bj + 1]];
    }
    const look = v.ai.look;
    v.ai = { mode: 'fuel', path: inPath, seg: 0, off: 0, tx: v.x, tz: v.z, stuck: 0, rev: 0, look, leg: 'in', onDamaged: Traffic.onDamaged };
    v.indicate = 1;
    this.ensure(v);
    const N = { v, st, dir, lane: L, pump: bay.pump, outPath, rejoin, t: 0, ph: 'in', ped: null, hose: null, look };
    v.fuelNpc = N;
    this.npcs.push(N);
  },
  // the car's driving while it's in the station: along its path, slow round the corners, to a stop at the pump
  drive(v, ai, dt) {
    const N = v.fuelNpc;
    if (!N) { Traffic.reroute(v); ai.mode = 'traffic'; return; }
    pathFollow(v, ai, 4.2 + Math.abs(v.fwd) * 0.35);
    const st = steerToward(v, ai.tx, ai.tz, 2.4);
    v.steer = st.steer;
    const end = ai.path[ai.path.length - 1], dEnd = Math.hypot(end.x - v.cx, end.z - v.cz);
    let target = ai.leg === 'in' ? 7.5 : 8;
    if (ai.turnType) target = Math.min(target, Math.sqrt(4.2 * 4.2 + 2 * 2.6 * Math.max(0, ai.turnDist - 4)));
    if (Math.abs(st.diff) > 0.6) target = Math.min(target, 4);
    if (ai.leg === 'in') target = Math.min(target, Math.sqrt(2 * 2.0 * Math.max(0, dEnd - 0.25)));
    const dl = Math.hypot(ai.tx - v.x, ai.tz - v.z) || 1;
    const ob = obstacleAhead(v, (ai.tx - v.x) / dl, (ai.tz - v.z) / dl, 6 + v.speed * 1.2);
    if (ob) target = Math.min(target, Math.max(0, (ob.d - 5.2) * 0.8));
    speedControl(v, target);
    v.indicate = ai.leg === 'in' ? 1 : (ai.turnType && ai.turnDist < 20 ? 1 : 0);
    if (target > 1.5 && v.speed < 0.3) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt);
  },
  npcStep(N, dt) {
    const v = N.v;
    N.t += dt;
    // stolen, wrecked, gone: let it go (a driver out at the pump runs for it)
    if (v.removed || v.dead || v.isPlayer || !v.ai || v.ai.mode !== 'fuel') {
      if (N.hose) { this.hideHose(N.hose); N.hose = null; }
      if (N.ped && !N.ped.removed && !N.ped.dead) { N.ped.state = 'flee'; N.ped.timer = rand(6, 10); if (N.ped.flee) { N.ped.flee.x = Player.x; N.ped.flee.z = Player.z; } N.ped.tag = null; }
      if (!v.removed && !v.dead && !v.isPlayer && v.ai && v.ai.mode === 'fuel') v.ai = null;
      if (!v.removed && !v.isPlayer) v.hideDriver = false;
      v.fuelNpc = null;
      this.npcs.splice(this.npcs.indexOf(N), 1);
      return;
    }
    const ai = v.ai;
    if (N.ph === 'in') {
      const end = ai.path[ai.path.length - 1];
      if (Math.hypot(end.x - v.cx, end.z - v.cz) < 0.9 && v.speed < 0.4) {
        // at the pump: the driver gets out and goes round to the filler
        N.ph = 'fill'; N.t = 0; v.indicate = 0; v.throttle = 0; v.handbrake = true;
        const g = N.g = this.fillGeom(v, N.pump);
        N.ped = Peds.fromCar(v, 1, N.look || randomLook(), 'goto', { hide: true, tag: 'fuel' });
        N.ped.timer = 1e9; N.ped.speed = 1.2;
        N.ped.target = { x: g.sx, z: g.sz, then: 'stand' };
        N.dur = rand(16, 30);
      } else if (N.t > 40 || ai.stuck > 6) this.giveUp(N);
      return;
    }
    if (N.ph === 'fill') {
      const p = N.ped;
      if (!p || p.removed || p.dead || p.rag) { this.abandon(N); return; }
      if (!N.hose && p.state === 'stand') { N.hose = this.showHose(N.st, N.pump, N.g); p.wantH = p.standH = Math.atan2(N.g.x - p.x, N.g.z - p.z); N.t = 0; }
      if (N.hose && N.t > N.dur) {
        this.hideHose(N.hose); N.hose = null;
        N.ph = 'back'; N.t = 0;
        const [dx, dz] = doorSpot(v, 1);
        p.state = 'goto'; p.target = { x: dx, z: dz, then: 'stand' };
        v.fuel = 1;
      } else if (!N.hose && N.t > 25) { p.x = N.g.sx; p.z = N.g.sz; p.state = 'stand'; }
      return;
    }
    if (N.ph === 'back') {
      const p = N.ped;
      if (!p || p.removed || p.dead || p.rag) { this.abandon(N); return; }
      const [dx, dz] = doorSpot(v, 1);
      if (Math.hypot(p.x - dx, p.z - dz) < 0.6 || N.t > 14) {
        p.remove(); N.ped = null;
        v.hideDriver = false; v.handbrake = false;
        ai.path = N.outPath; ai.seg = 0; ai.leg = 'out'; ai.stuck = 0;
        N.ph = 'out'; N.t = 0;
      }
      return;
    }
    if (N.ph === 'out') {
      const end = ai.path[ai.path.length - 1];
      if (Math.hypot(end.x - v.cx, end.z - v.cz) < 5 || N.t > 40 || ai.stuck > 6) this.giveUp(N);
    }
  },
  // back to traffic from wherever it got to
  giveUp(N) {
    const v = N.v;
    if (N.hose) { this.hideHose(N.hose); N.hose = null; }
    if (N.ped && !N.ped.removed) N.ped.remove();
    v.hideDriver = false; v.fuelNpc = null;
    this.npcs.splice(this.npcs.indexOf(N), 1);
    const look = v.ai && v.ai.look;
    Traffic.makeTrafficAI(v, N.ph === 'out' ? N.rejoin : [nearestNode(v.x, v.z), nearestNode(v.x, v.z)]);
    Traffic.reroute(v);
    v.ai.look = look || v.ai.look; v.traffic = true; v.indicate = 0;
  },
  // the driver's gone (knocked down, run off): the car's just left there
  abandon(N) {
    const v = N.v;
    if (N.hose) { this.hideHose(N.hose); N.hose = null; }
    v.ai = null; v.driver = null; v.hideDriver = false; v.traffic = false; v.handbrake = true; v.fuelNpc = null;
    this.npcs.splice(this.npcs.indexOf(N), 1);
  },
  reset() { for (const N of [...this.npcs]) this.giveUp(N); },
  // ---------- the map ----------
  blips() {
    const v = Player.vehicle, low = v && this.uses(v) && v.fuel !== undefined && v.fuel < FUEL.low;
    const n = low ? this.nearest(Player.x, Player.z) : null;
    return City.stations.map(st => ({ x: st.cx, z: st.cz, glyph: '⛽', color: n && n.st === st ? '#ffb547' : '#9aa4b2', small: !(n && n.st === st), name: `${FUEL_BRANDS[st.brand].name} gas`, desc: `${this.label(st)} · $${this.price(st).toFixed(2)} a gallon · mini mart open 24 hours${st.wash ? ' · car wash' : ''}` }));
  },
};
