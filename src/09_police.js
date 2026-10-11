// ============================================================
// Heat (wanted level), police pursuit, arrests
// ============================================================
const Police = {
  heat: 0, heatLevel: 0, seen: false, unseenT: 0, arrest: 0, pending: [], copPedCount: 0,
  lastKnown: { x: 0, z: 0 }, losIdx: 0,
  evadeNeeded() { return 8 + 4 * this.heatLevel; },
  reset() {
    this.heat = 0; this.heatLevel = 0; this.unseenT = 0; this.arrest = 0; this.pending.length = 0; this.seen = false;
    for (const v of Vehicles.list) if (v.ai && v.ai.mode === 'pursuit') { v.ai.mode = 'leave'; v.siren = false; Traffic.reroute(v); }
    for (const p of [...Peds.list]) if (p.cop) p.remove();
  },
  units() { return Vehicles.list.filter(v => v.ai && v.ai.mode === 'pursuit' && !v.dead); },
  witnessed(x, z) {
    for (const v of Vehicles.list) {
      if (!v.policeUnit || v.dead || v.isPlayer) continue;
      const dd = d2(v.x, v.z, x, z);
      if (dd < 28 * 28) return true;
      if (dd < 75 * 75 && lineOfSight(v.x, v.z, x, z)) return true;
    }
    for (const p of Peds.list) if (p.cop && d2(p.x, p.z, x, z) < 40 * 40) return true;
    return false;
  },
  addHeat(amount, minLevel = 0) {
    const before = this.heatLevel;
    this.heat = clamp(Math.max(this.heat + amount, minLevel + 0.001), 0, 5.999);
    this.heatLevel = Math.floor(this.heat);
    if (this.heatLevel > 0) { this.seen = true; this.unseenT = 0; this.lastKnown.x = Player.x; this.lastKnown.z = Player.z; }
    if (this.heatLevel > before) { Audio.heatUp(); HUD.heatPulse(); }
  },
  setHeat(level) { this.heat = level + 0.001; this.heatLevel = level; this.seen = true; this.unseenT = 0; this.lastKnown.x = Player.x; this.lastKnown.z = Player.z; if (level > 0) Audio.heatUp(); },
  crime(kind, x, z) {
    if (Game.over) return;
    const table = {
      hitPed: [1, 0, 0.55], hitCop: [2, 2, 1], punch: [0.6, 0, 0.3], punchCop: [1, 2, 1], carjack: [1, 0, 0.65],
      alarm: [1, 0, 0.35], crashCop: [1, 1, 1], explosion: [1, 0, 0.6], stealCop: [2, 2, 1], wreckCop: [2, 3, 1],
    };
    const [amt, minL, reportChance] = table[kind] || [1, 0, 0.5];
    if (this.witnessed(x, z) || minL > 0) this.addHeat(amt, minL);
    else if (Math.random() < reportChance) this.pending.push({ t: rand(3, 6), amt, x, z });
    // patrol cars that saw it join in
    for (const v of Vehicles.list) {
      if (v.ai && v.ai.mode === 'patrol' && !v.dead && d2(v.x, v.z, x, z) < 75 * 75 && this.heatLevel > 0) this.makePursuit(v);
    }
  },
  makePursuit(v) {
    v.ai = { mode: 'pursuit', route: null, path: null, seg: 0, repath: 0, rev: 0, stuck: 0, off: 0, tx: v.x, tz: v.z, look: LOOK_COP, dropped: false, onDamaged: Police.onUnitDamaged };
    v.siren = true; v.traffic = false; v.policeUnit = true; v.driver = 'npc';
  },
  onUnitDamaged(v, amount, src) {
    if (src && src.isPlayer && v.health <= 0) Police.crime('wreckCop', v.x, v.z);
  },
  spawnUnit() {
    const px = Player.x, pz = Player.z;
    for (let attempt = 0; attempt < 12; attempt++) {
      const a = Math.random() * TAU, r = rand(120, 190);
      const n = nearestNode(px + Math.cos(a) * r, pz + Math.sin(a) * r);
      if (!n) continue;
      const x = n[0] * P, z = n[1] * P;
      const dist = Math.hypot(x - px, z - pz);
      if (dist < 90) continue;
      if (dist < 150 && Traffic.visible(x, z, 0.5)) continue;
      let clear = true;
      for (const o of Vehicles.list) if (d2(o.x, o.z, x, z) < 12 * 12) { clear = false; break; }
      if (!clear) continue;
      const type = this.heatLevel >= 4 && Math.random() < 0.45 ? 'interceptor' : 'police';
      const v = Vehicles.spawn(type, x, z, Math.atan2(px - x, pz - z));
      this.makePursuit(v);
      return v;
    }
    return null;
  },
  update(dt) {
    // delayed witness reports
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i]; p.t -= dt;
      if (p.t <= 0) { this.pending.splice(i, 1); if (!Game.over) { this.addHeat(p.amt); HUD.toast('Someone called the police'); } }
    }
    const lvl = this.heatLevel;
    const units = this.units();
    if (lvl > 0) {
      const want = [0, 1, 2, 3, 5, 6][lvl];
      if (units.length < want && Math.random() < dt * 1.5) this.spawnUnit();
      // can any unit see the player?
      let seen = false;
      const px = Player.x, pz = Player.z;
      for (const v of units) {
        const dd = d2(v.x, v.z, px, pz);
        if (dd < 32 * 32 || (dd < 120 * 120 && lineOfSight(v.x, v.z, px, pz))) { seen = true; break; }
      }
      if (!seen) for (const p of Peds.list) if (p.cop && d2(p.x, p.z, px, pz) < 45 * 45) { seen = true; break; }
      this.seen = seen;
      if (seen) { this.unseenT = 0; this.lastKnown.x = px; this.lastKnown.z = pz; }
      else {
        this.unseenT += dt;
        if (this.unseenT >= this.evadeNeeded()) {
          this.reset();
          HUD.toast('You lost the cops');
          Audio.evaded();
          Game.stat('escapes');
        }
      }
      // arrest checks
      let closing = false;
      if (Player.vehicle) {
        if (Player.vehicle.speed < 2.2) for (const v of units) if (d2(v.x, v.z, Player.x, Player.z) < 9 * 9 && v.speed < 6) { closing = true; break; }
      } else if (Player.state === 'foot' || Player.state === 'down') {
        for (const p of Peds.list) if (p.cop && p.state === 'cop' && d2(p.x, p.z, Player.x, Player.z) < 1.6 * 1.6) { closing = true; break; }
      }
      this.arrest = closing ? this.arrest + dt / (Player.vehicle ? 3.2 : 2.0) : Math.max(0, this.arrest - dt * 0.8);
      if (this.arrest >= 1) { this.arrest = 0; Game.busted(); }
      // spawn officers on foot when the player is on foot near a stopped unit
      if (!Player.vehicle) {
        for (const v of units) {
          if (v.ai.dropped || v.speed > 2.5) continue;
          if (d2(v.x, v.z, Player.x, Player.z) > 28 * 28) continue;
          if (this.copPedCount >= 4) break;
          v.ai.dropped = true;
          const n = lvl >= 3 ? 2 : 1;
          for (let k = 0; k < n; k++) {
            const sh = Math.sin(v.h), ch = Math.cos(v.h), side = k ? -1 : 1;
            const p = Peds.spawnAt(v.x - (-ch) * side * (v.t.Wd / 2 + 0.6), v.z - sh * side * (v.t.Wd / 2 + 0.6), { cop: true, state: 'cop', h: v.h });
            p.unit = v;
          }
        }
      }
    } else {
      this.arrest = Math.max(0, this.arrest - dt);
      this.seen = false;
    }
    this.copPedCount = Peds.list.filter(p => p.cop).length;
    for (const v of units) v.siren = true;
  },
  drivePursuit(v, ai, dt) {
    const tgt = Player.vehicle || Player;
    const tvx = Player.vehicle ? Player.vehicle.vx : Player.vx, tvz = Player.vehicle ? Player.vehicle.vz : Player.vz;
    const dist = Math.hypot(tgt.x - v.x, tgt.z - v.z);
    const lead = clamp(dist / 35, 0, 1.1);
    let tx = tgt.x + tvx * lead, tz = tgt.z + tvz * lead;
    // a suspect on foot gets approached, not run over: aim for a spot short of them
    if (!Player.vehicle && dist > 1) { const back = Math.min(dist, 9); tx = tgt.x - (tgt.x - v.x) / dist * back; tz = tgt.z - (tgt.z - v.z) / dist * back; }
    ai.repath -= dt;
    // direct line?
    ai.losT = (ai.losT || 0) - dt;
    if (ai.losT <= 0) { ai.losT = 0.3; ai.los = dist < 26 || (dist < 150 && lineOfSight(v.x, v.z, tx, tz)); }
    let aimX, aimZ;
    if (ai.los) { aimX = tx; aimZ = tz; ai.path = null; }
    else {
      if (!ai.path || ai.repath <= 0) {
        ai.repath = 1.0;
        const fx = Math.sin(v.h), fz = Math.cos(v.h);
        const start = nearestNode(v.x + fx * 20, v.z + fz * 20);
        const goal = nearestNode(this.heatLevel > 0 && !this.seen ? this.lastKnown.x : tx, this.heatLevel > 0 && !this.seen ? this.lastKnown.z : tz);
        const route = gridRoute(start, goal);
        if (route && route.length >= 2) { ai.path = buildLanePath(route, 0); ai.seg = 0; }
        else if (route && route.length === 1) { ai.path = [{ x: v.x, z: v.z }, { x: route[0][0] * P, z: route[0][1] * P }]; ai.seg = 0; }
      }
      if (ai.path) { pathFollow(v, ai, 9 + Math.abs(v.fwd) * 0.35); aimX = ai.tx; aimZ = ai.tz; }
      else { aimX = tx; aimZ = tz; }
    }
    if (ai.rev > 0) {
      ai.rev -= dt; v.throttle = -0.9; v.handbrake = false;
      v.steer = -steerToward(v, aimX, aimZ).steer;
      return;
    }
    const st = steerToward(v, aimX, aimZ, 2.5);
    v.steer = st.steer;
    let target = 60;
    const ad = Math.abs(st.diff);
    if (ad > 0.5) target = Math.max(8, 30 - ad * 18);
    if (!ai.los && ai.path && ai.turnType) target = Math.min(target, Math.sqrt(11 * 11 + 2 * 7 * Math.max(0, ai.turnDist - 6)));
    if (!Player.vehicle) { target = Math.min(target, Math.max(0, (dist - 11) * 0.9)); if (dist < 14 && v.speed > 3) v.handbrake = true; }
    else if (dist < 14 && Player.vehicle.speed < 3) target = Math.min(target, Math.max(2, dist * 0.6));
    const hb = v.handbrake;
    speedControl(v, target);
    if (hb) v.handbrake = true;
    if (ad > 1.4 && v.speed > 12) v.handbrake = true;
    // unstick
    if (v.speed < 0.8 && target > 3) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
    if (ai.stuck > 1.4) { ai.rev = 1.2; ai.stuck = 0; ai.stuckN = (ai.stuckN || 0) + 1; }
    // hopelessly stuck units far from view get recycled
    if (ai.stuckN > 4 && dist > 70 && !Traffic.visible(v.x, v.z, 0.2)) v.remove();
  },
  copPedUpdate(p, dt) {
    const dx = Player.x - p.x, dz = Player.z - p.z, dd = Math.hypot(dx, dz);
    p.moving = false;
    if (this.heatLevel === 0 || (Player.vehicle && dd > 40)) {
      p.state = 'flee'; p.timer = 1; p.cop = true;
      p.remove();
      return;
    }
    if (Player.vehicle) { p.h = dampAngle(p.h, Math.atan2(dx, dz), 6, dt); return; }
    if (dd > 1.1) {
      const sp = 5.6;
      p.x += dx / dd * sp * dt; p.z += dz / dd * sp * dt;
      p.h = dampAngle(p.h, Math.atan2(dx, dz), 10, dt);
      p.moving = true;
    } else {
      p.h = dampAngle(p.h, Math.atan2(dx, dz), 10, dt);
      p.pose.hands = damp(p.pose.hands, 1, 8, dt);
    }
  },
};
