// ============================================================
// V169: the Rust Saints MC. Every few minutes a pack of them rides through: three to five on Ironhorse choppers,
// black leather, single file down the avenue at a steady thunder, a road captain out in front. Leave them be and
// they roll on by. Hit one, run one off the road, or put a bullet anywhere near them, and the whole pack pulls over,
// gets off and comes for you, guns out. Take them down and their bikes are yours for the taking. The radio's news
// notices them too.
// ============================================================
const BIKERS = {
  every: [140, 260],         // seconds between packs
  size: [3, 5],
  cruise: 12.5,              // m/s: their steady pace
  near: [130, 190],          // how far off a pack turns up (ahead of where you're looking, round a corner)
  gone: 420,                 // a pack this far off is gone
  colors: ['#141416', '#5a1a14', '#2a2c30', '#3a2a1a', '#6a5a48'],
};
const Bikers = {
  packs: [], t: 90, seen: 0,
  look() {
    const fem = Math.random() < 0.15;
    return fillLook({ fem, jacket: true, jacketCol: pick(['#1b1b1d', '#2a2220', '#1d1a18']), shirt: pick(['#2a2c30', '#5a2a24', '#3a3d40', '#e8e6e0']), pants: pick(['#2a3a5a', '#2a2c30', '#3a3226']), beard: !fem && Math.random() < 0.75, hat: false, wealth: 0 });
  },
  update(dt) {
    if (Game.state !== 'play') return;
    for (let i = this.packs.length - 1; i >= 0; i--) if (this.tick(this.packs[i], dt)) this.packs.splice(i, 1);
    this.t -= dt;
    if (this.t <= 0) {
      this.t = rand(BIKERS.every[0], BIKERS.every[1]);
      if (!this.packs.length && !Missions.active && Police.heatLevel === 0 && !Player.vehicle?.t?.boat && !Player.vehicle?.t?.air) this.spawn();
    }
  },
  // a pack on a road ahead of you, out of sight, all on one long route
  spawn() {
    const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion);
    for (let k = 0; k < 12; k++) {
      const ang = Math.atan2(fw.x, fw.z) + rand(-0.9, 0.9), r = rand(BIKERS.near[0], BIKERS.near[1]);
      const sx = Player.x + Math.sin(ang) * r, sz = Player.z + Math.cos(ang) * r, n = nearestNode(sx, sz);
      if (!n || !nodeValid(n[0], n[1])) continue;
      const nbs = nodeNeighbors(n[0], n[1]);
      if (!nbs.length) continue;
      const nb = pick(nbs), route = [n, nb];
      for (let j = 0; j < 40; j++) route.push(chooseNext(route[route.length - 2], route[route.length - 1]));
      const d = segDir(n, nb), rt = rightOf(d), N = randi(BIKERS.size[0], BIKERS.size[1]);
      const pts = [];
      for (let m = 0; m < N; m++) {
        const t = 0.8 - m * 0.11, x = (n[0] + (nb[0] - n[0]) * t) * P + rt.x * LANE, z = (n[1] + (nb[1] - n[1]) * t) * P + rt.z * LANE;
        pts.push({ x, z });
      }
      if (pts.some(p => d2(p.x, p.z, Player.x, Player.z) < 70 * 70 || (Traffic.visible(p.x, p.z) && lineOfSight(camera.position.x, camera.position.z, p.x, p.z)))) continue;
      // (nothing in the lane where they'd be: the cars parked at the curb are further over)
      if (Vehicles.list.some(o => !o.parked && pts.some(p => d2(o.x, o.z, p.x, p.z) < 4 * 4))) continue;
      const pack = { id: ++this.seen, bikes: [], peds: [], hostile: false, t: 0, where: districtName(pts[0].x, pts[0].z) };
      const color = pick(BIKERS.colors);
      for (const p of pts) {
        const v = Vehicles.spawn('chopper', p.x, p.z, Math.atan2(d.x, d.z), { color: Math.random() < 0.6 ? color : pick(BIKERS.colors) });
        v.vx = Math.sin(v.h) * 9; v.vz = Math.cos(v.h) * 9;
        Traffic.makeTrafficAI(v, route.slice());
        v.ai.cruise = BIKERS.cruise; v.ai.look = this.look(); v.ai.onDamaged = Bikers.onDamaged; v.ai.biker = true;
        // (not the streets' traffic: never thinned out of the pack)
        v.traffic = false; v.pack = pack;
        pack.bikes.push(v);
      }
      this.packs.push(pack);
      return pack;
    }
    return null;
  },
  // hit, shot at, run into: the whole pack
  onDamaged(v, amount, src) {
    const pack = v.pack;
    if (!pack || pack.hostile) return;
    if (src && (src === Player || src.isPlayer || src === Player.vehicle)) Bikers.provoke(pack);
  },
  provoke(pack) {
    if (pack.hostile) return;
    pack.hostile = true; pack.t = 0;
    HUD.toast('You\'ve upset the Rust Saints');
    for (const v of pack.bikes) {
      if (v.removed || v.dead || v.drvDead || !v.ai) continue;
      const look = v.ai.look;
      const p = Peds.fromCar(v, 1, look, 'gunfight', { tag: 'enemy', hostile: true });
      if (!p) continue;
      Crews.kit(p, Math.random() < 0.7 ? 'pistol' : 'smg', { acc: 0.9, dmg: 0.32, hp: 95 });
      p.biker = pack.id;
      pack.peds.push(p);
      v.ai = null; v.driver = null; v.throttle = 0; v.handbrake = true; v.traffic = false;
      if (Math.random() < 0.5 && Voices.street) Voices.street(p, pick(['You just made a big mistake.', 'Saints! Get off the bikes!', 'Nobody touches the bikes.', 'Wrong crew, friend.']), 'angry');
    }
  },
  // a pack's turn: still riding, still hostile, or gone. true: done with it
  tick(pack, dt) {
    pack.t += dt;
    const alive = pack.bikes.filter(v => !v.removed);
    // (shooting near them counts: a gunshot from you within 25 m of any of them)
    if (!pack.hostile && Shots.lastPlayerShot && Game.time - Shots.lastPlayerShot.t < 0.2) {
      const s = Shots.lastPlayerShot;
      if (alive.some(v => d2(v.x, v.z, s.x, s.z) < 25 * 25)) this.provoke(pack);
    }
    // (a rider knocked off, or killed: the pack too)
    if (!pack.hostile && alive.some(v => v.drvDead || v.dead)) this.provoke(pack);
    if (pack.hostile) {
      const left = pack.peds.filter(p => !p.dead && !p.removed);
      if (!left.length) { if (!pack.beaten) { pack.beaten = true; HUD.toast('The Rust Saints are down. Their bikes are there for the taking.'); Game.stat && Game.stat('bikers'); } }
      const far = o => d2(o.x, o.z, Player.x, Player.z) > BIKERS.gone ** 2;
      if (left.length ? left.every(far) : pack.bikes.every(v => v.removed || far(v))) return true;
      return false;
    }
    if (!alive.length || alive.every(v => d2(v.x, v.z, Player.x, Player.z) > BIKERS.gone ** 2)) { for (const v of alive) if (!v.isPlayer && v.ai && v.ai.biker) v.remove(); return true; }
    return false;
  },
  active() { return this.packs.find(p => !p.hostile && p.bikes.some(v => !v.removed && d2(v.x, v.z, Player.x, Player.z) < 300 * 300)); },
};
