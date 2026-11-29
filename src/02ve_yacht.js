// ============================================================
// V171: the superyacht job. The Serenity, 56 m of white superyacht at anchor off Palm Key's west side: a swim
// platform at the stern just above the water, the aft deck up a broad flight of steps, the main salon under the
// upper deck (its door at the back), a sun deck on top up a stair. Shay, at The Salty Pelican after dark, has a job
// on it once you've done a night run for her: the owner keeps cash in a safe in the salon. Get out there by boat,
// get aboard, deal with (or slip past) the guards, crack the safe (hold E), and get away: the harbor patrol comes
// once the alarm's up. Out past 500 m, or into the Glades, and it's done.
// ============================================================
const YACHT = {
  name: 'Serenity',
  x0: -32, x1: 24, z: 3168, w: 11.5,     // bow (west) to stern (east), its middle line, its beam
  deck: 3.2, top: 6.3, plat: WATER_Y + 0.22,
  platX: [24, 27.2],                     // the swim platform, off the stern
  steps: [14, 24],                       // the aft steps: up from the platform's height to the deck
  cabin: { x0: -18, x1: 6 },             // the salon under the upper deck
  stair: { x0: 6, x1: 11, z0: 0, z1: 1.6 },// up to the sun deck, along the starboard side of the aft deck (z offsets)
  safe: { x: -15.5, dz: 0 },
  pay: 30000, crack: 8,
  guards: [[-26, 0.0, 'deck'], [-4, 3.8, 'deck'], [10, -3.4, 'deck'], [-10, 1.5, 'top'], [2, -2.5, 'top']],
};
// the yacht's ground: the platform, the aft steps, the deck (a pointed bow), nothing outside it
function yachtHeight(x, z) {
  const Y = YACHT, hw = Y.w / 2, dz = Math.abs(z - Y.z);
  if (x < Y.x0 - 1 || x > Y.platX[1] || dz > hw + 0.6) return undefined;
  if (x > Y.platX[0]) return dz < hw - 0.4 ? Y.plat : undefined;
  // (the bow narrows to a point over its last fourteen metres)
  const bow = clamp((x - Y.x0) / 14, 0, 1), half = hw * Math.sqrt(bow);
  if (dz > half + 0.2) return undefined;
  if (x > Y.steps[0]) return lerp(Y.deck, Y.plat, (x - Y.steps[0]) / (Y.steps[1] - Y.steps[0]));
  return Y.deck;
}
const nearYacht = (x, z, m = 0) => x > YACHT.x0 - m && x < YACHT.platX[1] + m && Math.abs(z - YACHT.z) < YACHT.w / 2 + m;

const Yacht = {
  job: null, guards: [], built: false,
  // ---------- at boot: what's solid, the sun deck and its stair to walk on ----------
  layout() {
    const Y = YACHT, hw = Y.w / 2, C = Y.cabin, D = Y.deck, T = Y.top, z = Y.z;
    const box = (x0, x1, z0, z1, y0, h, kind = 'bldg') => City.boxes.push({ x0, x1, z0, z1, y0, h, kind });
    // the hull below the deck (boats bump it), the rails round the deck, the salon's walls (a door at the back)
    box(Y.x0 + 6, Y.steps[0], z - hw, z + hw, -4, D - 0.05, 'solid');
    for (const s of [-1, 1]) box(Y.x0 + 8, Y.steps[1], s > 0 ? z + hw - 0.15 : z - hw, s > 0 ? z + hw : z - hw + 0.15, D, D + 1.05);
    box(Y.x0 - 1, Y.x0 + 8, z - 0.15, z + 0.15, D, D + 1.05);
    for (const s of [-1, 1]) box(C.x0, C.x1, s > 0 ? z + hw - 1.4 : z - hw + 1.2, s > 0 ? z + hw - 1.2 : z - hw + 1.4, D, T - 0.1);
    box(C.x0 - 0.2, C.x0, z - hw + 1.2, z + hw - 1.2, D, T - 0.1);
    box(C.x1, C.x1 + 0.2, z - hw + 1.2, z - 0.9, D, T - 0.1); box(C.x1, C.x1 + 0.2, z + 0.9, z + hw - 1.2, D, T - 0.1);
    // the sun deck over the salon, its rails, and the stair up to it from the aft deck
    City.slabs.push({ x0: C.x0, x1: C.x1 + 0.2, z0: z - hw + 1.2, z1: z + hw - 1.2, y: T });
    for (const s of [-1, 1]) box(C.x0, C.x1, s > 0 ? z + hw - 1.35 : z - hw + 1.2, s > 0 ? z + hw - 1.2 : z - hw + 1.35, T, T + 1.0);
    const S = Y.stair;
    City.slabs.push({ x0: C.x1 + 0.2, x1: S.x1, z0: z + S.z0, z1: z + S.z1, axis: 'x', ya: T, yb: D });
    // (the safe, a solid box in the salon's forward corner)
    box(Y.safe.x - 0.4, Y.safe.x + 0.4, z + Y.safe.dz - 0.4, z + Y.safe.dz + 0.4, D, D + 1.1, 'solid');
  },
  // ---------- drawn ----------
  init() {
    const Y = YACHT, hw = Y.w / 2, C = Y.cabin, D = Y.deck, T = Y.top, z = Y.z, B = new PBRBuilder();
    const white = _c('#f2f2ee'), hullC = _c('#e8e8e4'), boot = _c('#1d2c4a'), teak = _c('#a8804e'), glass = _c('#1b2530'), steel = _c('#b8bcc2'), RMw = [0.35, 0.05], RMg = [0.1, 0.4];
    const seg = 16;
    // the hull: slices from bow to stern, narrowing at the bow, a dark boot stripe at the waterline
    for (let k = 0; k < seg; k++) {
      const xa = Y.x0 + (Y.steps[1] - Y.x0) * k / seg, xb = Y.x0 + (Y.steps[1] - Y.x0) * (k + 1) / seg;
      const ha = hw * Math.sqrt(clamp((xa - Y.x0) / 14, 0.02, 1)), hb = hw * Math.sqrt(clamp((xb - Y.x0) / 14, 0.02, 1)), hm = Math.min(ha, hb);
      B.box(xa, xb, WATER_Y - 1.2, WATER_Y + 0.35, z - hm * 0.92, z + hm * 0.92, boot, RMw);
      B.box(xa, xb, WATER_Y + 0.35, D, z - hm, z + hm, hullC, RMw);
      if (xa > Y.x0 + 10) B.box(xa, xb, D - 1.3, D - 0.9, z - hm - 0.01, z + hm + 0.01, glass, RMg);
      B.box(xa, xb, D - 0.05, D, z - hm, z + hm, teak, [0.7, 0]);
    }
    // the aft steps and the swim platform
    const n = 12;
    for (let k = 0; k < n; k++) { const xa = Y.steps[0] + (Y.steps[1] - Y.steps[0]) * k / n, xb = Y.steps[0] + (Y.steps[1] - Y.steps[0]) * (k + 1) / n, y = lerp(D, Y.plat, (k + 1) / n); B.box(xa, xb, WATER_Y - 0.4, y, z - hw + 0.5, z + hw - 0.5, k % 2 ? teak : _c('#9a7446'), [0.7, 0]); }
    B.box(Y.platX[0], Y.platX[1], WATER_Y - 0.3, Y.plat, z - hw + 0.4, z + hw - 0.4, teak, [0.7, 0]);
    // rails: posts and a top rail along the deck's sides
    for (const s of [-1, 1]) { B.box(Y.x0 + 8, Y.steps[1], D + 0.98, D + 1.05, s > 0 ? z + hw - 0.12 : z - hw + 0.05, s > 0 ? z + hw - 0.05 : z - hw + 0.12, steel, RM.metal); for (let x = Y.x0 + 8; x < Y.steps[1]; x += 1.6) B.cyl(x, z + s * (hw - 0.09), 0.025, 0.025, D, D + 1.0, steel, RM.metal, 6); }
    // the salon: white walls, a long band of dark glass, the door at the back, the sun deck over it, its rail
    for (const s of [-1, 1]) { const zz = z + s * (hw - 1.3); B.box(C.x0, C.x1, D, T - 0.1, zz - 0.1, zz + 0.1, white, RMw); B.box(C.x0 + 1, C.x1 - 1, D + 0.9, T - 0.5, Math.min(zz + s * 0.1, zz + s * 0.14), Math.max(zz + s * 0.1, zz + s * 0.14), glass, RMg); }
    B.box(C.x0 - 0.2, C.x0, D, T - 0.1, z - hw + 1.2, z + hw - 1.2, white, RMw);
    B.box(C.x1, C.x1 + 0.2, D, T - 0.1, z - hw + 1.2, z - 0.9, white, RMw); B.box(C.x1, C.x1 + 0.2, D, T - 0.1, z + 0.9, z + hw - 1.2, white, RMw);
    B.box(C.x1, C.x1 + 0.2, D + 2.3, T - 0.1, z - 0.9, z + 0.9, white, RMw);
    B.box(C.x0 - 0.3, C.x1 + 0.4, T - 0.1, T, z - hw + 1.1, z + hw - 1.1, white, RMw, true);
    for (const s of [-1, 1]) B.box(C.x0, C.x1, T + 0.95, T + 1.0, s > 0 ? z + hw - 1.3 : z - hw + 1.2, s > 0 ? z + hw - 1.2 : z - hw + 1.3, steel, RM.metal);
    // the stair up, a mast with a radar dome, sun loungers on top, the salon's floor and its sofa, the safe
    const S = Y.stair;
    for (let k = 0; k < 8; k++) { const xa = C.x1 + 0.2 + (S.x1 - C.x1 - 0.2) * k / 8, y = lerp(T, D, (k + 1) / 8); B.box(xa, xa + (S.x1 - C.x1 - 0.2) / 8, y - 0.06, y, z + S.z0, z + S.z1, teak, [0.7, 0]); }
    B.cyl(C.x0 + 6, z, 0.12, 0.08, T, T + 5.5, white, RMw, 8); B.cyl(C.x0 + 6, z, 0.5, 0.5, T + 4.2, T + 4.6, white, RMw, 14);
    for (let k = 0; k < 3; k++) B.box(C.x0 + 10 + k * 3, C.x0 + 12 + k * 3, T, T + 0.35, z - 2.5, z - 1.8, _c('#e8e2d2'), [0.8, 0]);
    B.box(C.x0 + 4, C.x1 - 3, D, D + 0.45, z + hw - 2.4, z + hw - 1.6, _c('#d8d0bc'), [0.8, 0]);
    B.box(Y.safe.x - 0.4, Y.safe.x + 0.4, D, D + 1.1, z + Y.safe.dz - 0.4, z + Y.safe.dz + 0.4, _c('#3a3d42'), RM.metal);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'yacht' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // its name on the stern
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = '#1d2c4a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 60px Georgia, serif'; g.fillText(Y.name.toUpperCase(), 256, 50);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); sg.position.set(Y.steps[1] + 0.02, D - 1.5, z); sg.rotation.y = Math.PI / 2; scene.add(sg);
  },
  // ---------- the job ----------
  S() { return Save.d.yacht || (Save.d.yacht = { done: 0 }); },
  offer() { return typeof Smuggle !== 'undefined' && Smuggle.S().runs > 0 && !Smuggle.job && !this.job; },
  start() {
    this.job = { ph: 'go', crack: 0, alarm: false, t: 0, patrol: null, close: 0 };
    Markers.add('yacht', YACHT.platX[0] + 1.5, YACHT.z, 0xffb547, 4, 3);
    HUD.say('Shay', `The ${YACHT.name}, anchored off the west side of Palm Key. The owner's away; his security isn't. There's a safe in the salon. ${fmtMoney(YACHT.pay)}, and you get away clean.`, 6);
  },
  spawnGuards() {
    const Y = YACHT;
    this.guards = [];
    for (const [x, dz, lvl] of Y.guards) {
      const y = lvl === 'top' ? Y.top : Y.deck;
      const p = Peds.spawnAt(x, Y.z + dz, { look: crewLook ? crewLook('guard') : fillLook({ shirt: '#1d1f24', pants: '#1d1f24' }), hostile: false, tag: 'enemy', h: rand(0, TAU), force: true });
      if (!p) continue;
      p.y = y; p.onSlabs = true; p.state = 'idle'; p.timer = 9999; p.yachtGuard = true;
      Crews.kit(p, Math.random() < 0.5 ? 'smg' : 'pistol', { acc: 1, dmg: 0.35, hp: 110 });
      p.hostile = false; p.aggro = 0; p.state = 'idle'; p.timer = 9999;
      this.guards.push(p);
    }
  },
  alarm() {
    const J = this.job;
    if (!J || J.alarm) return;
    J.alarm = true;
    HUD.toast('They\'ve seen you. The alarm\'s up.');
    Audio.alarm && Audio.alarm(YACHT.x0 + 30, YACHT.z);
    for (const p of this.guards) if (!p.dead && !p.removed) { p.hostile = true; p.aggro = 999; p.state = 'gunfight'; p.aimT = 0; }
  },
  atSafe() { const Y = YACHT; return this.job && !this.job.cracked && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - (Y.safe.x + 0.9), Player.z - (Y.z + Y.safe.dz)) < 1.6 && Math.abs(Player.y - Y.deck) < 1; },
  prompt(key) {
    if (this.atSafe()) return `Hold ${key('E')} Crack the safe · ${Math.round(this.job.crack / YACHT.crack * 100)}%`;
    return null;
  },
  update(dt) {
    const J = this.job;
    if (!J) return;
    J.t += dt;
    const P = Player, Y = YACHT, d = Math.hypot(P.x - (Y.x0 + 28), P.z - Y.z);
    if (!this.built && d < 300) { this.built = true; this.spawnGuards(); }
    // the guards: seen up close (in the open at night), shot at, or hurt, and they all come
    if (!J.alarm && this.built) for (const p of this.guards) {
      if (p.dead || p.removed) { this.alarm(); break; }
      const dg = Math.hypot(p.x - P.x, p.z - P.z), night = Time.night > 0.5;
      const loud = P.lastShot !== undefined && Game.time - P.lastShot < 1 && dg < 80;
      if (p.hp < p.maxHp || loud || dg < 4 || (dg < (night ? 14 : 24) && Math.abs(p.y - P.y) < 3.5 && Shots.clear(p.x, p.y + 1.5, p.z, P.x, P.y + 1.4, P.z))) { this.alarm(); break; }
    }
    // the safe: hold E beside it
    if (this.atSafe()) {
      if (Input.keys.has('KeyE')) { J.crack += dt; if (Math.random() < dt * 3) Audio.click && Audio.click(2 + Math.random(), 0.25); if (!J.alarm && J.crack > YACHT.crack * 0.5 && Math.random() < dt * 0.15) this.alarm(); }
      if (J.crack >= YACHT.crack) { J.cracked = true; Game.addCash(YACHT.pay); Audio.cash(); HUD.big('The safe', `${fmtMoney(YACHT.pay)} in bundles · now get away`, 'good'); Markers.remove('yacht'); if (!J.alarm) this.alarm(); }
    }
    // away: the harbor patrol after you once the alarm's up and you're on the water
    if (J.cracked) {
      const v = P.vehicle && P.vehicle.t.boat ? P.vehicle : null;
      if (v && J.alarm && !J.patrol && !J.patrolDone) { J.patrol = this.callPatrol(v); }
      if (J.patrol) this.patrolTick(dt, v);
      if (d > 500 || (typeof nearGlades === 'function' && nearGlades(P.x, P.z))) { this.finish(); return; }
    }
    HUD.mission(`The ${Y.name}`, J.cracked ? `Get away: 500 m out, or into the Glades${J.patrol ? ' · the harbor patrol is after you' : ''}` : d > 60 ? 'Get out to the yacht off Palm Key\'s west side: by boat' : 'Get aboard (the swim platform at the stern) and crack the safe in the salon');
  },
  callPatrol(boat) {
    let x = boat.x + 260, z = boat.z;
    for (let k = 0; k < 16; k++) { const a = Math.random() * TAU, r = rand(220, 300), px = boat.x + Math.cos(a) * r, pz = boat.z + Math.sin(a) * r; if (Boat.water(px, pz) > -50 && Boat.water(px, pz) - Boat.floor(px, pz) > 2) { x = px; z = pz; break; } }
    const p = Vehicles.spawn('pboat', x, z, Math.atan2(boat.x - x, boat.z - z), {});
    p.ai = { mode: 'smug' }; p.driver = 'npc'; p.siren = true; p.policeUnit = true; p.missionCar = true; p.y = WATER_Y;
    HUD.toast('Harbor patrol: lights on you. Outrun them.');
    return p;
  },
  patrolTick(dt, boat) {
    const J = this.job, p = J.patrol;
    if (!p || p.removed || p.dead) { J.patrol = null; J.patrolDone = true; return; }
    const tgt = boat || Player, dx = tgt.x - p.x, dz = tgt.z - p.z, d = Math.hypot(dx, dz);
    p.steer = clamp(-wrapAngle(Math.atan2(dx, dz) - p.h) * 2, -1, 1); p.throttle = d > 14 ? 1 : 0.35;
    J.close = d < 20 && boat ? J.close + dt : Math.max(0, J.close - dt * 2);
    if (J.close > 5) { this.fail('Boarded by the harbor patrol'); if (Police.setHeat) Police.setHeat(3); Game.busted(); }
  },
  finish() {
    const J = this.job;
    if (J.patrol && !J.patrol.removed) { J.patrol.siren = false; J.patrol.ai = null; J.patrol.driver = null; }
    this.S().done++;
    HUD.big(`The ${YACHT.name}`, `Clean away · ${fmtMoney(YACHT.pay)}`, 'good');
    Game.stat && Game.stat('robberies');
    this.end();
  },
  fail(msg) { HUD.toast(msg); this.end(); },
  end() {
    Markers.remove('yacht'); HUD.mission(null);
    for (const p of this.guards) if (!p.removed && !p.dead) p.remove();
    this.guards = []; this.built = false; this.job = null;
  },
  blips() {
    const out = [{ x: YACHT.x0 + 28, z: YACHT.z, glyph: '⚓', color: '#e8e8e4', small: true, name: `The ${YACHT.name}`, desc: 'A superyacht at anchor off Palm Key' }];
    if (this.job && !this.job.cracked) out.push({ x: YACHT.platX[0] + 1.5, z: YACHT.z, glyph: '', color: '#ffb547', target: true, name: 'Swim platform' });
    return out;
  },
};
