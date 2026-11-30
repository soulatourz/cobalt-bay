// ============================================================
// V218: the harbor patrol, police on the water. Take to the water with the police after you (in a boat, on a jet
// ski, or swimming for it) and the patrol cars can only line up along the shore: the harbor patrol comes out for
// you instead, one boat at one or two stars, two at three or four, three after that, lights and sirens going.
// They come round the islands, never over land; from three stars an officer in the stern shoots. They see you
// across open water from a long way off (it keeps the chase on), so the islands, the Glades and the piers are where
// you lose them. Let one come alongside while you're dawdling and they board you; swim and they haul you out.
// Get ashore and they hang about off the shore; lose the heat and they head back out to sea.
// ============================================================
const HARBOR = { want: [0, 1, 1, 2, 2, 3, 3], spawn: [170, 270], every: 5, board: 14, boardT: 4, haul: 7, haulT: 3, slow: 3, hold: 26, leave: 40 };
SIGHT.boat = { range: 125, cos: Math.cos(1.25), near: 30 };
const Harbor = {
  boats: [], spawnT: 0,
  // on the water: in a boat or a jet ski, or swimming out in it
  afloat() {
    const PL = Player, v = PL.vehicle;
    if (v) return !!(v.t.boat && !v.dead);
    return PL.state === 'swim' && this.deep(PL.x, PL.z, 1.2);
  },
  deep(x, z, d = 1.8) { const w = Boat.water(x, z); return w > -50 && w - Boat.floor(x, z) > d; },
  busy() { return !!((typeof Smuggle !== 'undefined' && Smuggle.job) || Game.over); },
  update(dt) {
    if (Game.state !== 'play') return;
    this.boats = this.boats.filter(b => !b.removed);
    const lvl = Police.heatLevel, afloat = this.afloat();
    // out they come: while you're on the water and wanted
    if (lvl > 0 && afloat && !this.busy() && this.boats.filter(b => !b.harborLeave && !b.dead).length < HARBOR.want[Math.min(6, lvl)] && Game.time > this.spawnT) {
      this.spawnT = Game.time + HARBOR.every;
      this.spawn();
    }
    for (const b of this.boats) this.drive(b, dt, lvl, afloat);
  },
  spawn() {
    const PL = Player, v = PL.vehicle, px = v ? v.x : PL.x, pz = v ? v.z : PL.z;
    let best = null;
    for (let k = 0; k < 30 && !best; k++) {
      const a = Math.random() * TAU, r = rand(...HARBOR.spawn), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
      if (!this.deep(x, z, 2.5) || !this.deep(x + 8, z, 2) || !this.deep(x - 8, z, 2) || !this.deep(x, z + 8, 2) || !this.deep(x, z - 8, 2)) continue;
      if (k < 20 && Traffic.visible(x, z, 0.3)) continue;
      if (Vehicles.list.some(o => d2(o.x, o.z, x, z) < 20 * 20)) continue;
      best = [x, z];
    }
    if (!best) return null;
    const [x, z] = best;
    const b = Vehicles.spawn('pboat', x, z, Math.atan2(px - x, pz - z), {});
    b.ai = { mode: 'harbor' }; b.driver = 'npc'; b.siren = true; b.policeUnit = true; b.missionCar = true; b.harbor = true; b.y = WATER_Y;
    b.drvLook = fillLook(Object.assign({}, LOOK_COP, { skin: pick(SKIN) }));
    b.close = 0; b.leaveT = 0;
    this.boats.push(b);
    if (this.boats.length === 1) HUD.toast('The harbor patrol is out after you');
    return b;
  },
  // ---------- each boat: chase, hold off the shore, board, or head home ----------
  drive(b, dt, lvl, afloat) {
    if (b.dead || b.isPlayer || b.driver !== 'npc' || !b.ai || b.ai.mode !== 'harbor') { if (b.isPlayer || b.dead) b.harbor = false; return; }
    const PL = Player, v = PL.vehicle, tx = v ? v.x : PL.x, tz = v ? v.z : PL.z, d = Math.hypot(tx - b.x, tz - b.z);
    // the heat's off (or you were caught): back out to sea, and gone once out of sight
    if (lvl === 0 || Game.over || b.harborLeave) {
      if (!b.harborLeave) { b.harborLeave = true; b.siren = false; b.gunner = null; b.paxLook = null; }
      b.leaveT += dt;
      this.steer(b, b.x + (b.x - tx), b.z + (b.z - tz), 0.7);
      if ((d > 200 && !Traffic.visible(b.x, b.z, 0.2)) || b.leaveT > HARBOR.leave) { this.boats = this.boats.filter(o => o !== b); b.remove(); }
      return;
    }
    // from three stars, an officer in the stern with a gun
    if (lvl >= 3 && !b.gunner) {
      b.paxLook = b.paxLook || fillLook(Object.assign({}, LOOK_COP, { skin: pick(SKIN) }));
      b.gunner = { side: -1, gun: lvl >= 4 ? 'rifle' : 'smg', aimW: 0, tx: 0, ty: 0, tz: 0, mag: 0, cool: rand(1, 2), burst: 0, acc: 1.4, dmg: 0.3 };
    }
    // (aim for where you're going, and alongside rather than into you when close)
    let ax = tx, az = tz;
    if (v) { ax += (v.vx || 0) * Math.min(3, d / 15); az += (v.vz || 0) * Math.min(3, d / 15); }
    if (d < 30) { const sx = Math.cos(b.h), sz = -Math.sin(b.h), side = (tx - b.x) * sx + (tz - b.z) * sz > 0 ? 1 : -1; ax -= sx * side * 6; az -= sz * side * 6; }
    const ps = v ? v.speed : 0;
    const want = !afloat ? (d > HARBOR.hold ? 1 : 0) : d > 40 ? 1 : d > 18 ? 0.7 : ps > HARBOR.slow ? 0.9 : 0.25;
    this.steer(b, ax, az, want);
    // (closing on you while you sit there: ease off, then pull up alongside rather than overshoot and circle)
    if (afloat && d < 40 && ps < HARBOR.slow && b.throttle !== 0) {
      const fw = b.vx * Math.sin(b.h) + b.vz * Math.cos(b.h), tv = clamp((d - 7) * 0.45, 0, 9);
      b.throttle = fw > tv + 1 ? -1 : fw < tv - 1 ? 0.5 : 0.1;
    }
    // alongside you while you're slow (or in the water with you): they're aboard
    if (!afloat) { b.close = 0; return; }
    const r = v ? HARBOR.board : HARBOR.haul, T = v ? HARBOR.boardT : HARBOR.haulT;
    b.close = d < r && (v ? ps < HARBOR.slow : true) ? b.close + dt : Math.max(0, b.close - dt * 2);
    if (b.close > T) this.caught(b, !v);
  },
  // head for (x, z) without running aground: the straight line if it's open water, or the nearest way round
  steer(b, x, z, throttle) {
    const want = Math.atan2(x - b.x, z - b.z);
    let h = null;
    for (const off of [0, 0.3, -0.3, 0.65, -0.65, 1.0, -1.0, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5]) {
      const hh = want + off;
      let ok = true;
      for (const r of [8, 18, 30]) if (!this.deep(b.x + Math.sin(hh) * r, b.z + Math.cos(hh) * r, 1.4)) { ok = false; break; }
      if (ok) { h = hh; break; }
    }
    if (h === null) { b.throttle = 0; b.steer = 0; return false; }
    const dh = wrapAngle(h - b.h);
    b.steer = clamp(-dh * 2, -1, 1);
    // (round a tight turn, ease off)
    b.throttle = throttle * (Math.abs(dh) > 1.2 ? 0.45 : 1);
    return true;
  },
  caught(b, swimming) {
    for (const o of this.boats) o.close = 0;
    HUD.toast(swimming ? 'Hauled out of the water by the harbor patrol' : 'Boarded by the harbor patrol');
    Game.busted();
  },
};
