// ============================================================
// V123: what they know. The police keep a profile of who they're after: your face (if they've seen it bare), the
// clothes you had on, the car you were in (and its paint), the gun they saw. An officer only takes you for the
// suspect if what they see fits it: a known face at any distance in the clothes they're looking for, only close up
// in different ones; an unknown face only in those clothes, that car in that paint, or holding that gun. So
// changing clothes, a respray or another car (where nobody sees you do it) loses them; the bars are outlined until
// they know who you are. Unseen, they search an area round the last sighting that spreads as time goes by; out of
// it the trail goes cold faster. And past five bars the army comes in: a sixth bar.
// ============================================================
// Heat (wanted level). Officers can only report what they can see: every unit, officer and helicopter has a
// sight cone (a searchlight circle for the helicopter). While any of them can see you the bars stay solid;
// once none can, the bars go pale and the search starts around where you were last seen. Stay out of every
// cone until the evade bar fills. More heat brings more units, a helicopter, roadblocks with spike strips,
// and tactical SUVs.
// ============================================================
const SIGHT = {
  car: { range: 58, cos: Math.cos(0.92), near: 15 },
  foot: { range: 38, cos: Math.cos(0.98), near: 7.5 },
  heli: { radius: 26 },
};
// [heat added, minimum level, chance a bystander reports it when no officer saw it]
const CRIMES = {
  punch: [0.5, 0, 0.3], hitPed: [0.6, 0, 0.55], carjack: [1, 0, 0.65], alarm: [1, 0, 0.35], shots: [1, 0, 0.55],
  shootPed: [1, 1, 0.8], killPed: [1, 2, 0.9], explosion: [1, 2, 0.75],
  punchCop: [1, 1, 1], crashCop: [0.5, 1, 1], hitCop: [1, 2, 1], stealCop: [1, 2, 1],
  shootUnit: [0.6, 3, 1], shootCop: [0.5, 3, 1], wreckCop: [0.6, 3, 1], killCop: [0.45, 3, 1], shootHeli: [0.5, 4, 1], downHeli: [1, 4, 1],
  // reported by witnesses on the phone (see Brain): robbing someone at gunpoint, waving a gun about, being
  // recognised by someone who saw what you did
  mugging: [1, 0, 0.65], brandish: [0.5, 0, 0.25], sighting: [0.6, 0, 0],
  // a parked car broken into and driven off in front of people
  theft: [0.7, 0, 0.4],
  // a bank's silent alarm
  bankrob: [3, 3, 1],
  // a shop held up at gunpoint (V125: the clerk's silent alarm reports it later: StoreRob)
  holdup: [1.2, 2, 0.6],
};
// a colour's everyday name (for what witnesses and officers say they saw)
function colName(hex) {
  if (!hex || typeof hex !== 'string') return 'dark';
  const c = _cnCol.set(hex), hsl = c.getHSL({}), { h, s: sat, l } = hsl;
  if (l < 0.13) return 'black';
  if (l > 0.86 && sat < 0.35) return 'white';
  if (sat < 0.14) return l < 0.35 ? 'dark grey' : l < 0.62 ? 'grey' : 'light grey';
  const d = h * 360;
  if (d < 14 || d >= 340) return l < 0.3 ? 'maroon' : 'red';
  if (d < 38) return l < 0.35 ? 'brown' : sat < 0.5 ? 'tan' : 'orange';
  if (d < 64) return l > 0.7 ? 'cream' : sat < 0.45 ? 'khaki' : 'yellow';
  if (d < 160) return l < 0.3 ? 'dark green' : 'green';
  if (d < 195) return 'teal';
  if (d < 250) return l < 0.3 ? 'navy' : 'blue';
  if (d < 290) return 'purple';
  return 'pink';
}
const _cnCol = new THREE.Color();
const Police = {
  heat: 0, heatLevel: 0, seen: false, unseenT: 0, arrest: 0, pending: [], copPedCount: 0,
  // who they're after: your face (any crime done without the ski mask, or seen as you took it off), or just a
  // masked suspect and the car they saw them in
  knowFace: false, suspectCar: null,
  lastKnown: { x: 0, z: 0 }, eyes: [], eyesT: 0, saw: false, grace: 0, blocks: [], blockT: 0,
  // (going out with a lawyer: they let it go sooner)
  evadeNeeded() { return [0, 10, 18, 28, 40, 52, 66][this.heatLevel] * (Perks.has('heat') ? 0.6 : 1); },
  wantUnits() { return [0, 1, 2, 4, 5, 7, 9][this.heatLevel]; },
  MAX: 6, evadeT: 0,
  // ---------- the suspect profile ----------
  prof: { outfit: null, outfitDesc: '', carCol: null, carDesc: '', gun: null, ver: 0 },
  outfitSig(l) { l = l || Player.look || {}; return [l.shirt, l.jacket ? l.jacketCol : 0, l.hoodie ? 1 : 0, l.dress ? 1 : 0, l.skirt ? l.skirtCol || 1 : 0, l.pants, l.shorts ? 1 : 0, l.hat ? l.hatCol || 1 : 0, l.glasses ? 1 : 0].join('|'); },
  outfitDesc(l) {
    l = l || Player.look || {};
    const top = l.dress ? colName(l.shirt) + ' dress' : l.hoodie ? colName(l.jacketCol || l.shirt) + ' hoodie' : l.jacket ? colName(l.jacketCol) + ' jacket' : colName(l.shirt) + ' top';
    const bot = l.dress ? '' : l.skirt ? colName(l.skirtCol || l.pants) + ' skirt' : l.shorts ? colName(l.pants) + ' shorts' : colName(l.pants) + ' trousers';
    return [top, bot, l.hat ? colName(l.hatCol || '#333') + ' cap' : '', l.glasses ? 'glasses' : ''].filter(Boolean).join(', ');
  },
  // the gun they can see: one in your hands, raised or just fired (a holstered pistol isn't seen)
  visibleGun() { const P = Player; return Arsenal.armed && !Arsenal.w.throw && (P.raised || (P.lastShot !== undefined && Game.time - P.lastShot < 3)) ? Arsenal.cur : null; },
  // they've just seen you (an officer did, or `told`: a witness described you)
  noteSighting(masked, told) {
    const F = this.prof, pv = Player.vehicle;
    if (!masked) this.knowFace = true;
    const sig = this.outfitSig();
    // (in a car they only see the top half: the clothes they had stay what they look for)
    if ((!pv || !F.outfit) && F.outfit !== sig) { F.outfit = sig; F.outfitDesc = this.outfitDesc(); F.ver++; }
    if (pv && (this.suspectCar !== pv || F.carCol !== pv.color)) { this.suspectCar = pv; F.carCol = pv.color; F.carDesc = colName(pv.color) + ' ' + pv.t.name; F.ver++; }
    const g = !told && this.visibleGun();
    if (g && F.gun !== g) { F.gun = g; F.ver++; }
  },
  clearProfile() { const F = this.prof; F.outfit = null; F.outfitDesc = ''; F.carCol = null; F.carDesc = ''; F.gun = null; F.ver++; this.knowFace = false; this.suspectCar = null; },
  // how well what an officer sees fits the profile: how far off they'd know it's you (1: as far as they can see,
  // 0: they wouldn't)
  match() {
    if (Garages.hidden()) return 0;
    const F = this.prof, pv = Player.vehicle, masked = typeof Mask !== 'undefined' && Mask.on;
    // (a masked stranger is always worth a look)
    if (masked) return 1;
    if (pv && pv === this.suspectCar && (F.carCol === null || pv.color === F.carCol)) return 1;
    const sameClothes = !F.outfit || this.outfitSig() === F.outfit;
    if (this.knowFace) return sameClothes ? 1 : 0.45;
    let k = 0;
    if (sameClothes && F.outfit && !pv) k = 0.8;
    if (F.gun && this.visibleGun() === F.gun) k = Math.max(k, 0.7);
    return k;
  },
  // where they're searching: round the last sighting, wider the longer it's been
  searchR() { return Math.min(120, 10 + this.unseenT * 3.2); },
  reset() {
    this.heat = 0; this.heatLevel = 0; this.unseenT = 0; this.arrest = 0; this.pending.length = 0; this.seen = false; this.saw = false; this.grace = 0;
    this.clearProfile(); this.evadeT = 0;
    for (const v of Vehicles.list) if (v.ai && v.ai.mode === 'pursuit') { v.ai.mode = 'leave'; v.siren = false; Traffic.reroute(v); }
    for (const p of Peds.list) if (p.cop && !p.offDuty) { p.offDuty = true; p.aggro = 0; }
    Heli.leaveAll();
    for (const b of this.blocks) b.done = true;
  },
  units() { return Vehicles.list.filter(v => v.ai && v.ai.mode === 'pursuit' && !v.dead && !v.hideDriver); },
  witnessed(x, z) {
    for (const v of Vehicles.list) {
      if (!v.policeUnit || v.dead || v.isPlayer || (!v.ai && !v.roadblock)) continue;
      const dd = d2(v.x, v.z, x, z);
      if (dd < 28 * 28) return true;
      if (dd < 75 * 75 && lineOfSight(v.x, v.z, x, z)) return true;
    }
    for (const p of Peds.list) if (p.cop && !p.rag && !p.dead && d2(p.x, p.z, x, z) < 40 * 40) return true;
    for (const h of Heli.list) if (!h.dead && !h.leaving && d2(h.sx, h.sz, x, z) < 60 * 60) return true;
    return false;
  },
  // V129: an officer's taser: the wires, the crackle, and you're on the ground (a miss, further off, now and then)
  tase(cop, d) {
    const P = Player, hit = Math.random() < clamp(1.15 - d * 0.08, 0.35, 0.95);
    const hx = cop.x + Math.sin(cop.h) * 0.35, hz = cop.z + Math.cos(cop.h) * 0.35, hy = cop.y + 1.2;
    const ex = hit ? P.x : P.x + rand(-1.2, 1.2), ez = hit ? P.z : P.z + rand(-1.2, 1.2);
    Tracers.add(hx, hy, hz, ex, P.y + 1.1, ez, 0.006, 0.45); Tracers.add(hx, hy - 0.04, hz, ex, P.y + 0.8, ez, 0.006, 0.45);
    Audio.pop && Audio.ready && Audio.pop(Audio.ctx.currentTime); Audio.hiss && Audio.hiss(cop.x, cop.z, 0.6);
    Brain.bark && Brain.bark(cop, pick(['Taser! Taser!', 'Stop right there!', 'On the ground!']), 1.6, 'alarm');
    if (!hit) return false;
    const dx = P.x - cop.x, dz = P.z - cop.z, l = Math.hypot(dx, dz) || 1;
    P.tasedT = Game.time + 3;
    P.knock(dx / l * 1.1, dz / l * 1.1, 0.25);
    HUD.toast('Tased. Down for a few seconds.');
    return true;
  },
  // when officers stop trying to cuff you and start shooting
  lethal() {
    const L = this.heatLevel;
    // (V174: hands up: nobody shoots)
    if (typeof Surrender !== 'undefined' && Surrender.on) return false;
    if (L >= 3) return true;
    if (L < 1) return false;
    // (V125: a reckless criminal gets shot at from the first bar)
    if (L >= Crim.lethalFrom()) return true;
    const P = Player;
    return (P.lastShot !== undefined && Game.time - P.lastShot < 25) || (Arsenal.armed && (P.raised || L >= 2));
  },
  // `at`: the crime was reported (or found) rather than seen: the police know where it happened, not where you are now
  // `masked`: whoever did it had a ski mask on (the police don't know your face from it)
  addHeat(amount, minLevel = 0, at = null, masked = false) {
    const before = this.heatLevel;
    if (this.heat <= 0.001) this.clearProfile();
    // seen doing it: they know what you look like (and your face, if it was bare); reported: what the caller saw
    if (!at) this.noteSighting(masked);
    else if (!masked) this.knowFace = true;
    this.heat = clamp(Math.max(this.heat + amount, minLevel + 0.001), 0, this.MAX + 0.999);
    this.heatLevel = Math.floor(this.heat);
    if (this.heatLevel >= 6 && before < 6) HUD.toast('Six bars. The army is joining the hunt.');
    if (this.heatLevel > 0) {
      if (!at) { this.seen = true; this.saw = true; this.grace = 1.5; this.unseenT = 0; this.lastKnown.x = Player.x; this.lastKnown.z = Player.z; }
      else if (before === 0) { this.seen = false; this.saw = false; this.grace = 0; this.unseenT = 0; this.lastKnown.x = at.x; this.lastKnown.z = at.z; }
      else if (!this.seen) { this.lastKnown.x = at.x; this.lastKnown.z = at.z; }
    }
    if (this.heatLevel > before) { Audio.heatUp(); HUD.heatPulse(); }
  },
  setHeat(level) { this.knowFace = true; this.heat = level + 0.001; this.heatLevel = level; this.seen = true; this.saw = true; this.grace = 1.5; this.unseenT = 0; this.lastKnown.x = Player.x; this.lastKnown.z = Player.z; if (level > 0) Audio.heatUp(); },
  crime(kind, x, z) {
    if (Game.over) return;
    // a soldier firing on post is the army's business, not the city's
    if (kind === 'shots' && typeof BaseLife !== 'undefined' && BaseLife.authorized() && inBaseArea(x, z)) { BaseLife.onShots(x, z); return; }
    // gunfire during a gunfight someone else started doesn't get reported (people still run from it)
    if (kind === 'shots' && this.underFire()) { if (Brain.on) Brain.witness(kind, x, z, false); return; }
    // (V125: how you do it goes on your criminal profile)
    Crim.onCrime(kind);
    const masked = typeof Mask !== 'undefined' && Mask.on;
    const [amt, minL, reportChance] = CRIMES[kind] || [1, 0, 0.5];
    // anything done to the police they know about at once; everything else needs someone to see it (an
    // officer, or a witness who calls it in: Brain)
    const onPolice = /Cop|Unit|Heli/.test(kind);
    const brain = Brain.on && !onPolice && BRAIN_INC[kind];
    // while they're already after you, only what they can see adds to it
    if (this.heatLevel > 0 && !this.seen && minL <= this.heatLevel) {
      if (brain) Brain.witness(kind, x, z, true, amt * 0.5, 0);
      else if (Math.random() < reportChance * 0.5) this.pending.push({ t: rand(4, 8), amt: amt * 0.5, x, z });
      return;
    }
    if (this.witnessed(x, z)) { this.addHeat(amt, minL, null, masked); if (brain) Brain.witness(kind, x, z, false); }
    else if (brain) Brain.witness(kind, x, z, true, amt, minL);
    else if (minL > 0) this.addHeat(amt, minL, { x, z });
    else if (Math.random() < reportChance) this.pending.push({ t: rand(3, 6), amt, x, z });
    // patrol cars that saw it join in
    for (const v of Vehicles.list) {
      if (v.ai && v.ai.mode === 'patrol' && !v.dead && d2(v.x, v.z, x, z) < 75 * 75 && this.heatLevel > 0) this.makePursuit(v);
    }
  },
  // a witness's call got through: the police know what happened and where (not where you are now)
  report(kind, x, z, amt, minL, masked) {
    if (Game.over) return;
    const c = CRIMES[kind] || [0.6, 0, 0];
    this.addHeat(amt !== undefined ? amt : c[0], minL !== undefined ? minL : c[1], { x, z }, !!masked);
    // (the caller describes you: your clothes, and the car if you drove off in it)
    this.noteSighting(!!masked, true);
    HUD.toast('Someone called the police');
    for (const v of Vehicles.list) if (v.ai && v.ai.mode === 'patrol' && !v.dead && d2(v.x, v.z, x, z) < 120 * 120 && this.heatLevel > 0) this.makePursuit(v);
  },
  makePursuit(v) {
    v.ai = { mode: 'pursuit', route: null, path: null, seg: 0, repath: 0, rev: 0, stuck: 0, off: 0, tx: v.x, tz: v.z, look: (v.ai && v.ai.look && v.ai.look.cop) ? v.ai.look : fillLook(v.t.moto ? Object.assign({}, LOOK_COP, { hat: false }) : LOOK_COP), dropped: false, onDamaged: Police.onUnitDamaged };
    v.indicate = 0;
    v.siren = true; v.traffic = false; v.policeUnit = true; v.driver = 'npc';
  },
  onUnitDamaged(v, amount, src) {
    if (src && src.isPlayer && v.health <= 0) Police.crime('wreckCop', v.x, v.z);
  },
  // which kind of car answers the call
  unitType() {
    const L = this.heatLevel, r = Math.random();
    // (six bars: the army's eight-wheelers with them)
    if (L >= 6) return r < 0.3 ? 'apc8' : r < 0.55 ? 'swat' : r < 0.8 ? 'tactical' : 'interceptor';
    if (L >= 5) return r < 0.3 ? 'swat' : r < 0.55 ? 'tactical' : r < 0.8 ? 'interceptor' : 'psuv';
    if (L >= 4) return r < 0.12 ? 'swat' : r < 0.42 ? 'tactical' : r < 0.7 ? 'interceptor' : 'psuv';
    if (L >= 3) return r < 0.25 ? 'interceptor' : r < PoliceMemory.k9Chance(0.32) ? 'k9' : r < 0.6 ? 'psuv' : 'police';
    return r < 0.14 ? 'pmoto' : r < 0.6 ? 'police' : 'psuv';
  },
  // new units come in from out of sight
  spawnUnit() {
    const px = Player.x, pz = Player.z;
    for (let attempt = 0; attempt < 12; attempt++) {
      const a = Math.random() * TAU, r = rand(110, 190);
      const n = nearestNode(px + Math.cos(a) * r, pz + Math.sin(a) * r);
      if (!n) continue;
      const x = n[0] * P, z = n[1] * P;
      const dist = Math.hypot(x - px, z - pz);
      if (dist < 85) continue;
      // (V65: with you up on a road deck the camera looks down from up there, and the deck hides the street under it)
      const C = camera.position;
      if (dist < 160 && Traffic.visible(x, z, 0.35) && (onDeckAt(px, pz, Player.y + 1) ? raycastStatic(C.x, C.y, C.z, x, 1.6, z) >= 0.999 : lineOfSight(C.x, C.z, x, z))) continue;
      let clear = true;
      for (const o of Vehicles.list) if (d2(o.x, o.z, x, z) < 12 * 12) { clear = false; break; }
      if (!clear) continue;
      const v = Vehicles.spawn(this.unitType(), x, z, Math.atan2(px - x, pz - z));
      this.makePursuit(v);
      return v;
    }
    return null;
  },
  // ---------- sight ----------
  // where unit `id` goes looking while nobody can see you: spread round the last sighting, wider as time goes on
  searchPoint(id, out) {
    const t = this.unseenT, ring = Math.min(120, 10 + t * 3.2);
    const a = id * 2.399 + Math.floor(t / 9) * 1.7;
    const r = ring * (0.45 + 0.55 * ((id * 0.618) % 1));
    out.x = this.lastKnown.x + Math.cos(a) * r; out.z = this.lastKnown.z + Math.sin(a) * r;
    return out;
  },
  canSee(e, px, pz, low, py, k = 1) {
    const dx = px - e.x, dz = pz - e.z, d = Math.hypot(dx, dz);
    const range = e.range * (low ? 0.62 : 1) * k, near = e.near * (low ? 0.5 : 1) * Math.max(0.6, k);
    if (d > range) return false;
    if (d > near && (dx * e.fx + dz * e.fz) / (d || 1) < e.cos) return false;
    // (you a floor or more above or below them, up a building or down in the metro: a straight line from their
    // eyes to you, floors and ceilings in the way)
    if (py !== undefined && e.y !== undefined && Math.abs(py - e.y) > 2.2) return Shots.clear(e.x, e.y, e.z, px, py, pz);
    // (V65: either of them up on a road deck or its ramp: the line between them at their own heights, not the
    // street's, where the deck's piers, fill and parapets stand)
    if (py !== undefined && e.y !== undefined && (onDeckAt(e.x, e.z, e.y) || onDeckAt(px, pz, py))) return d < 3 || raycastStatic(e.x, e.y, e.z, px, py, pz) >= 0.999;
    return d < 3 || lineOfSight(e.x, e.z, px, pz);
  },
  // every few frames: who is looking where, and can any of them see the player
  look() {
    const E = this.eyes; E.length = 0;
    const P = Player, pv = P.vehicle, px = pv ? pv.cx : P.x, pz = pv ? pv.cz : P.z, py = pv ? pv.y + 1 : P.y + 1;
    const low = !pv && (P.crouch || !!P.cover);
    const tracking = this.heatLevel > 0 && (this.seen || this.unseenT < 2.5);
    // (after a masked suspect: someone without a mask, in some other car, isn't who they're looking for)
    // (nobody sees into a tuning garage with its door down)
    // (V123: how well you fit what they're looking for: how close they need to be to know it's you)
    const mk = this.heatLevel > 0 ? this.match() : 1, known = mk > 0;
    let saw = false;
    const add = (x, z, fx, fz, S, kind, who, y) => {
      // officers who were just watching you keep looking toward where you were
      if (tracking) { const dx = this.lastKnown.x - x, dz = this.lastKnown.z - z, d = Math.hypot(dx, dz); if (d > 0.5 && d < 70) { fx = dx / d; fz = dz / d; } }
      const e = { x, y, z, fx, fz, range: S.range, cos: S.cos, near: S.near, kind, who, sees: false };
      if (this.heatLevel > 0 || kind !== 'patrol') e.sees = known && this.canSee(e, px, pz, low, py, mk);
      E.push(e);
      if (e.sees) saw = true;
      return e;
    };
    for (const v of Vehicles.list) {
      if (!v.policeUnit || v.dead || v.removed || v.isPlayer || !v.ai || v.hideDriver) continue;
      if (v.ai.mode !== 'pursuit' && v.ai.mode !== 'patrol') continue;
      const e = add(v.x, v.z, Math.sin(v.h), Math.cos(v.h), SIGHT.car, v.ai.mode === 'patrol' ? 'patrol' : 'car', v, (v.y || 0) + 1.2);
      // a patrol car that spots someone wanted joins the chase
      if (e.sees && v.ai.mode === 'patrol') this.makePursuit(v);
    }
    for (const p of Peds.list) {
      if (!p.cop || p.dead || p.rag || p.removed || p.offDuty || p.state === 'leavecar') continue;
      add(p.x, p.z, Math.sin(p.h), Math.cos(p.h), SIGHT.foot, 'foot', p, (p.y || 0) + 1.6);
    }
    // (V218: the harbor patrol's boats, out on the open water: 10zzzq_harbor.js)
    if (typeof Harbor !== 'undefined') for (const b of Harbor.boats) if (!b.dead && !b.removed && !b.harborLeave && b.driver === 'npc') add(b.x, b.z, Math.sin(b.h), Math.cos(b.h), SIGHT.boat, 'boat', b, WATER_Y + 2.2);
    for (const h of Heli.list) {
      if (h.dead || h.leaving) continue;
      const e = { x: h.sx, z: h.sz, r: SIGHT.heli.radius * (low ? 0.75 : 1), kind: 'heli', who: h, sees: false };
      if (known && d2(px, pz, h.sx, h.sz) < e.r * e.r * mk * mk && raycastStatic(h.x, h.y, h.z, px, py, pz) >= 0.999) e.sees = true;
      E.push(e);
      if (e.sees) saw = true;
    }
    // seen: they know the car you're in now, and your face if it's bare
    if (saw && this.heatLevel > 0) this.noteSighting(typeof Mask !== 'undefined' && Mask.on);
    return saw;
  },
  update(dt) {
    // delayed reports from bystanders
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i]; p.t -= dt;
      if (p.t <= 0) { this.pending.splice(i, 1); if (!Game.over) { this.addHeat(p.amt, 0, p); HUD.toast('Someone called the police'); } }
    }
    this.eyesT -= dt;
    if (this.eyesT <= 0) { this.eyesT = 0.12; this.saw = this.look(); }
    const lvl = this.heatLevel;
    const units = this.units();
    if (lvl > 0) {
      if (units.length < this.wantUnits() && Math.random() < dt * 1.5) this.spawnUnit();
      // seen: the bars stay solid a moment after the last sighting
      if (this.saw) this.grace = 1.2; else this.grace -= dt;
      const was = this.seen;
      this.seen = this.saw || this.grace > 0;
      const P = Player, pv = P.vehicle;
      if (this.seen) {
        this.unseenT = 0; this.evadeT = 0; this.lastKnown.x = pv ? pv.cx : P.x; this.lastKnown.z = pv ? pv.cz : P.z;
        if (!was) Audio.spotted && Audio.spotted();
      } else {
        this.unseenT += dt;
        // (the trail goes cold faster out of the area they're searching, and faster still when you no longer fit
        // what they're looking for; slower close to where they last saw you)
        const dd = Math.hypot((pv ? pv.cx : P.x) - this.lastKnown.x, (pv ? pv.cz : P.z) - this.lastKnown.z), r = this.searchR();
        const k = (dd > r ? 1.5 : dd < r * 0.5 ? 0.7 : 1) * (this.match() === 0 ? 2 : 1);
        this.evadeT += dt * k * JobPlan.evadeK();
        if (this.evadeT >= this.evadeNeeded()) {
          this.reset();
          HUD.toast('You lost the cops');
          Audio.evaded();
          Game.stat('escapes');
          PoliceMemory.escaped();
        }
      }
      // arrest checks
      let closing = false;
      if (Player.vehicle) {
        // from three bars up they stop trying to pull you out of the car
        if (Player.vehicle.speed < 2.2 && lvl <= 2) for (const v of units) if (d2(v.x, v.z, Player.x, Player.z) < 9 * 9 && v.speed < 6) { closing = true; break; }
      } else if (Player.state === 'foot' || Player.state === 'down' || Player.state === 'getup') {
        for (const p of Peds.list) if (p.cop && !p.offDuty && p.state === 'cop' && p.cuffing && !p.stun && d2(p.x, p.z, Player.x, Player.z) < 1.6 * 1.6) { closing = true; break; }
      }
      this.arrest = closing ? this.arrest + dt / (Player.vehicle ? 3.2 : 2.0) : Math.max(0, this.arrest - dt * 0.8);
      if (this.arrest >= 1) { this.arrest = 0; Game.busted(); }
      // officers get out when the suspect is on foot near a stopped unit
      if (!Player.vehicle) {
        for (const v of units) {
          if (v.ai.dropped || v.speed > 2.5) continue;
          if (d2(v.x, v.z, Player.x, Player.z) > 28 * 28) continue;
          if (this.copPedCount >= (lvl >= 4 ? 8 : 4)) break;
          if (v.type === 'apc8') continue;
          v.ai.dropped = true;
          const n = v.t.moto ? 1 : v.type === 'tactical' || v.type === 'swat' ? 2 : lvl >= 3 ? 2 : 1;
          for (let k = 0; k < n; k++) {
            const p = Peds.fromCar(v, k ? -1 : 1, k ? v.paxLook : null, 'cop', { cop: true, hide: true });
            p.unit = v; p.unitSide = k ? -1 : 1;
            if (v.type === 'tactical' || v.type === 'swat') p.swat = true;
            if (lvl >= 2) p.aggro = 6;
            if (k) v.gunner = null;
          }
        }
      }
      // roadblocks ahead of a fleeing car from three bars up (not the instant the third bar lights)
      if (lvl < PoliceMemory.blockLevel()) this.blockT = Math.max(this.blockT, 12);
      this.blockT -= dt;
      if (lvl >= PoliceMemory.blockLevel() && pv && pv.speed > 9 && this.blockT <= 0 && this.blocks.filter(b => !b.done).length < (lvl >= 5 ? 2 : 1)) { this.blockT = 4; if (this.placeBlock()) this.blockT = lvl >= 5 ? 22 : 32; }
    } else {
      this.arrest = Math.max(0, this.arrest - dt);
      this.seen = false;
      this.blockT = 12;
    }
    this.copPedCount = Peds.list.filter(p => p.cop && !p.offDuty && !p.dead).length;
    for (const v of units) v.siren = true;
    // from three bars up, a second officer rides along and shoots from the window
    for (const v of units) {
      if (lvl >= 3 && !v.gunner && !v.ai.dropped && v.driver === 'npc' && !v.t.moto) {
        v.paxLook = v.paxLook || fillLook(Object.assign({}, LOOK_COP, { skin: pick(SKIN) }));
        const gun = v.type === 'tactical' || v.type === 'swat' ? 'rifle' : lvl >= 4 && Math.random() < 0.5 ? 'smg' : 'pistol';
        v.gunner = { side: -1, gun, aimW: 0, tx: 0, ty: 0, tz: 0, mag: 0, cool: rand(1, 2), burst: 0, acc: 1.2, dmg: 0.32 };
      }
    }
    Heli.update(dt, this.heatLevel);
    this.updateBlocks(dt);
  },
  underFire() {
    if (Player.lastFiredAt !== undefined && Game.time - Player.lastFiredAt < 10) return true;
    for (const p of Peds.list) if (p.hostile && !p.cop && !p.dead && d2(p.x, p.z, Player.x, Player.z) < 90 * 90) return true;
    return false;
  },
  // ---------- roadblocks ----------
  // two cruisers parked across the road a couple of blocks ahead, officers behind them, a spike strip in front
  placeBlock() {
    const pv = Player.vehicle;
    if (!pv) return false;
    // (V66: not for a car up on a road deck: the streets under it are no way to stop it)
    if (pv.onDeck && pv.y > DECK.level) return false;
    const vx = pv.vx, vz = pv.vz, sp = Math.hypot(vx, vz);
    if (sp < 8) return false;
    const alongX = Math.abs(vx) > Math.abs(vz), dir = Math.sign(alongX ? vx : vz);
    // the player has to be on a road running that way
    const lane = alongX ? Math.round(pv.z / P) : Math.round(pv.x / P);
    const off = alongX ? Math.abs(pv.z - lane * P) : Math.abs(pv.x - lane * P);
    if (off > HR + 1) return false;
    const cur = alongX ? pv.x / P : pv.z / P;
    for (const ahead of [2, 3]) {
      const ni = Math.round(cur) + dir * ahead;
      const node = alongX ? [ni, lane] : [lane, ni], prevNode = alongX ? [ni - dir, lane] : [lane, ni - dir];
      if (!nodeValid(node[0], node[1]) || !nodeValid(prevNode[0], prevNode[1])) continue;
      const along = ni * P - dir * 24;
      const dist = Math.abs(along - (alongX ? pv.x : pv.z));
      if (dist < 95 || dist > 260) continue;
      const bx = alongX ? along : lane * P, bz = alongX ? lane * P : along;
      if (this.blocks.some(b => !b.done && d2(b.x, b.z, bx, bz) < 60 * 60)) continue;
      // nothing parked in the way
      let clear = true;
      for (const o of Vehicles.list) if (!o.removed && d2(o.x, o.z, bx, bz) < 10 * 10) { clear = false; break; }
      if (!clear) continue;
      const ax = alongX ? 1 : 0, az = alongX ? 0 : 1, cx = alongX ? 0 : 1, cz = alongX ? 1 : 0;
      const b = { x: bx, z: bz, dir, ax, az, cars: [], cops: [], done: false, t: 0, spikeHit: false };
      // the cars: nose to nose across the lanes, angled toward the oncoming suspect
      const across = Math.atan2(cx, cz);
      for (const k of [-1, 1]) {
        const x = bx + cx * k * 3.3 + ax * dir * (k > 0 ? 1.2 : 0), z = bz + cz * k * 3.3 + az * dir * (k > 0 ? 1.2 : 0);
        const h = across + (k > 0 ? Math.PI : 0) + 0.32 * dir * k;
        const v = Vehicles.spawn(Police.heatLevel >= 4 && k > 0 ? 'tactical' : 'police', x, z, h, { parked: true });
        v.roadblock = true; v.policeUnit = true; v.siren = true; v.quietSiren = true; v.asleep = true;
        b.cars.push(v);
      }
      // officers standing behind the cars
      for (const k of [-1, 1]) {
        const x = bx + cx * k * 2.6 + ax * dir * 4.2, z = bz + cz * k * 2.6 + az * dir * 4.2;
        if (!pointFree(x, z, 0.3)) continue;
        const p = Peds.spawnAt(x, z, { cop: true, state: 'cop', h: Math.atan2(-ax * dir, -az * dir) });
        p.blockPost = { x, z }; p.aggro = 6;
        b.cops.push(p);
      }
      // the strip: across the full road, 14 m short of the cars
      b.sx = bx - ax * dir * 14; b.sz = bz - az * dir * 14;
      b.spike = Spikes.add(b.sx, b.sz, alongX);
      this.blocks.push(b);
      return true;
    }
    return false;
  },
  updateBlocks(dt) {
    const pv = Player.vehicle;
    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const b = this.blocks[i];
      b.t += dt;
      const dd = d2(b.x, b.z, Player.x, Player.z);
      // spikes: any tyre over the strip
      if (b.spike && !b.spikeHit) {
        for (const v of Vehicles.list) {
          if (v.removed || v.dead || v.burst || v.roadblock || v.speed < 2) continue;
          if (Math.abs(v.cx - b.sx) > (b.ax ? 0.9 + v.t.L / 2 : 7.2) || Math.abs(v.cz - b.sz) > (b.az ? 0.9 + v.t.L / 2 : 7.2)) continue;
          // (V66: on the strip's own level: not a car on a road deck over it)
          if (b.spike.g && Math.abs(v.y - b.spike.g.position.y) > 1.5) continue;
          if ((v.isPlayer && Save.d.ups.tyres) || (v.mods && v.mods.bpTyres)) { if (v.isPlayer && !b.spikeHit) HUD.toast('Run-flat tyres: the spikes did nothing'); if (v.isPlayer) b.spikeHit = true; continue; }
          v.burst = true; v.surfT = 0;
          Audio.burst(v.x, v.z); FX.sparks(v.x, v.y + 0.3, v.z, 14);
          if (v.isPlayer) { HUD.toast('Spike strip! Your tyres are shredded'); FX.shake = Math.max(FX.shake, 0.35); b.spikeHit = true; }
        }
      }
      // cleared once you're well past it or the heat is gone
      if (b.done || dd > 320 * 320 || (b.t > 90 && dd > 160 * 160)) {
        if (dd > 150 * 150 || !Traffic.visible(b.x, b.z, 0.2)) {
          for (const v of b.cars) if (!v.removed && !v.isPlayer) v.remove();
          for (const p of b.cops) if (!p.removed && !p.dead) p.remove();
          if (b.spike) Spikes.remove(b.spike);
          this.blocks.splice(i, 1);
        }
      }
    }
  },
  // ---------- driving a pursuit ----------
  drivePursuit(v, ai, dt) {
    // (a traffic stop on someone else: that car instead of you)
    const npc = ai.npcStop && !ai.npcStop.removed ? ai.npcStop : null;
    const tgt = npc || Player.vehicle || Player;
    const searching = this.heatLevel > 0 && !this.seen && ai.mode === 'pursuit' && !npc;
    const tvx = npc ? npc.vx : Player.vehicle ? Player.vehicle.vx : Player.vx, tvz = npc ? npc.vz : Player.vehicle ? Player.vehicle.vz : Player.vz;
    let dist = Math.hypot(tgt.x - v.x, tgt.z - v.z);
    const lead = clamp(dist / 35, 0, 1.1);
    let tx = tgt.x + tvx * lead, tz = tgt.z + tvz * lead;
    const ty = searching ? 0 : (tgt.y || 0);
    if (searching) {
      // nobody can see you: drive to a spot round the last sighting, then the next one
      if (!ai.search || ai.searchT <= 0 || d2(v.x, v.z, ai.search.x, ai.search.z) < 14 * 14) { ai.search = this.searchPoint(v.id, ai.search || {}); ai.searchT = 14; ai.path = null; }
      ai.searchT -= dt;
      tx = ai.search.x; tz = ai.search.z; dist = Math.hypot(tx - v.x, tz - v.z);
    } else if (!Player.vehicle && dist > 1) {
      // a suspect on foot gets approached, not run over: aim for a spot short of them (V201: well short, with a
      // hostage in front of them)
      const back = Math.min(dist, typeof Shield !== 'undefined' && Shield.p ? 16 : 9); tx = tgt.x - (tgt.x - v.x) / dist * back; tz = tgt.z - (tgt.z - v.z) / dist * back;
    }
    ai.repath -= dt;
    // direct line?
    ai.losT = (ai.losT || 0) - dt;
    // (V66: and on the same level; up on the freeway only when close: Freeway.losOk)
    if (ai.losT <= 0) { ai.losT = 0.3; ai.los = (dist < 26 || (dist < 150 && lineOfSight(v.x, v.z, tx, tz))) && (typeof Freeway === 'undefined' || !Freeway.ready || Freeway.losOk(v, searching ? tx : tgt.x, searching ? tz : tgt.z, ty, dist)); }
    let aimX, aimZ;
    if (ai.los) { aimX = tx; aimZ = tz; ai.path = null; }
    else {
      if (!ai.path || ai.repath <= 0) {
        ai.repath = searching ? 2.5 : 1.0;
        const fx = Math.sin(v.h), fz = Math.cos(v.h);
        // (V66: when the Bay Loop comes into it, a route along it and its ramps: 08b_freeway.js; else the streets)
        // (where they are, not the lead: on a curve that would be off the deck)
        const fp = typeof Freeway !== 'undefined' && Freeway.ready && !npc ? Freeway.pursuitPath(v, searching ? tx : tgt.x, searching ? tz : tgt.z, ty) : null;
        if (fp && fp.length >= 2) { ai.path = fp; ai.seg = 0; }
        else {
        const start = nearestNode(v.x + fx * 20, v.z + fz * 20);
        const goal = nearestNode(tx, tz);
        const route = gridRoute(start, goal);
        if (route && route.length >= 2) { ai.path = buildLanePath(route, 0); ai.seg = 0; }
        else if (route && route.length === 1) { ai.path = [{ x: v.x, z: v.z }, { x: route[0][0] * P, z: route[0][1] * P }]; ai.seg = 0; }
        }
      }
      if (ai.path) { pathFollow(v, ai, 9 + Math.abs(v.fwd) * 0.35); aimX = ai.tx; aimZ = ai.tz; }
      else { aimX = tx; aimZ = tz; }
    }
    if (ai.rev > 0) {
      ai.rev -= dt; v.throttle = -0.9; v.handbrake = false;
      v.steer = -steerToward(v, aimX, aimZ).steer;
      return;
    }
    // swing out around slower traffic
    {
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      const ob = obstacleAhead(v, fx, fz, 6 + v.speed * 0.7);
      if (ob && ob.o !== Player && ob.o !== Player.vehicle && !(ob.o.policeUnit)) { const side = ai.passSide || (ai.passSide = Math.random() < 0.7 ? 1 : -1); aimX += Math.cos(v.h) * 3.2 * side; aimZ -= Math.sin(v.h) * 3.2 * side; }
      else ai.passSide = 0;
    }
    const st = steerToward(v, aimX, aimZ, 2.5);
    v.steer = st.steer;
    let target = searching ? 15 : 60;
    const ad = Math.abs(st.diff);
    if (ad > 0.5) target = Math.max(8, Math.min(target, 30 - ad * 18));
    if (!ai.los && ai.path && ai.turnType) target = Math.min(target, Math.sqrt(11 * 11 + 2 * 7 * Math.max(0, ai.turnDist - 6)));
    let hb = false;
    if (searching) { /* cruising, looking */ }
    else if (!npc && !Player.vehicle) {
      // (V201: a speed it can stop from before it gets to them, on grass or sand too; with a hostage in front of
      // them, well back)
      const stop = typeof Shield !== 'undefined' && Shield.p ? 18 : 11;
      target = Math.min(target, Math.max(0, (dist - stop) * 0.9), Math.sqrt(9 * Math.max(0, dist - stop)));
      if (dist < stop + 3 && v.speed > 3) hb = true;
    }
    else {
      // close in and match speed rather than shoving the suspect down the road; stop to box them in
      const pv = (npc || Player.vehicle).speed;
      if (dist < 9 && pv < 3) target = 0;
      else if (dist < 18) target = Math.min(target, pv + (this.heatLevel >= 3 ? 3 : 1) + Math.max(0, dist - 8) * 0.9);
    }
    // (V66: no faster than the freeway's curves and ramps allow, give or take: 08b_freeway.js)
    if (typeof Freeway !== 'undefined' && Freeway.ready) {
      if (ai.path && !ai.los) target = Math.min(target, Freeway.pathSpeed(ai, v, 1.3));
      if (v.onDeck) target = Math.min(target, Freeway.aheadSpeed(v, 1.3));
    }
    speedControl(v, target);
    if (hb) v.handbrake = true;
    if (ad > 1.4 && v.speed > 12) v.handbrake = true;
    // unstick
    if (v.speed < 0.8 && target > 3) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
    if (ai.stuck > 1.4) { ai.rev = 1.2; ai.stuck = 0; ai.stuckN = (ai.stuckN || 0) + 1; }
    // hopelessly stuck units far from view get recycled
    if (ai.stuckN > 4 && dist > 70 && !Traffic.visible(v.x, v.z, 0.2)) v.remove();
  },
};

// ---------- spike strips ----------
const Spikes = {
  list: [],
  add(x, z, alongX) {
    if (!this.geo) {
      // a hinged chain of steel plates studded with spikes, 13 m long
      const g = new THREE.BoxGeometry(0.42, 0.05, 13, 1, 1, 26);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setY(i, 0.05 + (Math.abs(Math.sin(pos.getZ(i) * 9)) > 0.6 ? 0.05 : 0));
      g.computeVertexNormals();
      this.geo = g;
      this.mat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.55, metalness: 0.6 });
      this.mat2 = new THREE.MeshStandardMaterial({ color: 0xd8b62e, roughness: 0.6 });
      this.geo2 = new THREE.BoxGeometry(0.46, 0.03, 13.1);
    }
    const g = new THREE.Group();
    const base = new THREE.Mesh(this.geo2, this.mat2); base.position.y = 0.02; g.add(base);
    const m = new THREE.Mesh(this.geo, this.mat); m.position.y = 0.03; g.add(m);
    g.position.set(x, groundHeight(x, z), z);
    if (alongX) g.rotation.y = 0; else g.rotation.y = Math.PI / 2;
    // the strip lies across the road: along z for a road running east-west
    scene.add(g);
    const s = { g, x, z };
    this.list.push(s);
    return s;
  },
  remove(s) { scene.remove(s.g); const i = this.list.indexOf(s); if (i >= 0) this.list.splice(i, 1); },
};

// ---------- the police helicopter ----------
let heliUid = 1;
const Heli = {
  list: [], spawnT: 0,
  mats() {
    if (this.M) return this.M;
    const std = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    this.M = {
      body: std(0xeeeeea, 0.32, 0.25), white: std(0x1b2740, 0.36, 0.35), dark: std(0x15171a, 0.6, 0.3), metal: std(0x8a9096, 0.35, 0.8),
      glass: new THREE.MeshStandardMaterial({ color: 0x3b5163, roughness: 0.12, metalness: 0.55 }),
      blade: std(0x1a1b1e, 0.7, 0.2),
      blur: new THREE.MeshBasicMaterial({ color: 0x1a1c20, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
      red: new THREE.MeshBasicMaterial({ color: 0xff2a20 }), strobe: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      beam: new THREE.MeshBasicMaterial({ color: 0xfff3d0, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      pool: new THREE.MeshBasicMaterial({ color: 0xfff3d0, map: this.poolTex(), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }),
    };
    return this.M;
  },
  // a soft-edged spot of light for the ground
  poolTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.85, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
  // the fuselage: rounded-square rings lofted nose to tail, split into paint (upper), livery (lower) and glass
  fuselage() {
    if (this.fuseGeo) return this.fuseGeo;
    // [z, half width, bottom y, top y]
    const S = [[2.5, 0.04, 1.28, 1.36], [2.38, 0.36, 1.02, 1.66], [2.18, 0.58, 0.86, 1.94], [1.85, 0.74, 0.76, 2.14], [1.35, 0.81, 0.7, 2.26],
      [0.6, 0.83, 0.68, 2.3], [-0.3, 0.81, 0.7, 2.32], [-0.95, 0.7, 0.84, 2.3], [-1.55, 0.5, 1.2, 2.24], [-2.05, 0.32, 1.55, 2.14], [-2.35, 0.24, 1.72, 2.08]];
    const NR = 28, pos = [], idx = { paint: [], white: [], glass: [] };
    for (const [z, hw, yb, yt] of S) {
      const yc = (yb + yt) / 2, hh = (yt - yb) / 2;
      for (let k = 0; k < NR; k++) {
        const a = k / NR * TAU, c = Math.cos(a), sn = Math.sin(a), n = 2.7;
        const x = Math.sign(sn) * Math.abs(sn) ** (2 / n) * hw, y = yc + Math.sign(c) * Math.abs(c) ** (2 / n) * hh;
        pos.push(x, y, z);
      }
    }
    const P3 = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    for (let r = 0; r < S.length - 1; r++) {
      for (let k = 0; k < NR; k++) {
        const a = r * NR + k, b = r * NR + (k + 1) % NR, c = (r + 1) * NR + (k + 1) % NR, d = (r + 1) * NR + k;
        const q = [P3(a), P3(b), P3(c), P3(d)], mx = q.reduce((s0, v) => s0 + v[0], 0) / 4, my = q.reduce((s0, v) => s0 + v[1], 0) / 4, mz = q.reduce((s0, v) => s0 + v[2], 0) / 4;
        const yc = (S[r][2] + S[r][3]) / 2;
        // the canopy wraps the nose; side windows run back along the cabin
        const glass = (mz > 1.25 && my > yc - 0.12 && !(mz < 1.6 && Math.abs(mx) < 0.2 && my > yc + 0.5)) || (mz > -0.55 && mz < 1.15 && my > yc + 0.12 && my < S[r][3] - 0.12 && Math.abs(mx) > 0.55 && Math.abs(mz - 0.3) > 0.05);
        const grp = glass ? 'glass' : my < yc - 0.18 ? 'white' : 'paint';
        idx[grp].push(a, b, c, a, c, d);
      }
    }
    // close the nose tip
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const all = [...idx.paint, ...idx.white, ...idx.glass];
    g.setIndex(all);
    g.addGroup(0, idx.paint.length, 0); g.addGroup(idx.paint.length, idx.white.length, 1); g.addGroup(idx.paint.length + idx.white.length, idx.glass.length, 2);
    g.computeVertexNormals();
    return (this.fuseGeo = g);
  },
  build() {
    const M = this.mats(), g = new THREE.Group();
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, shadow = true) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = shadow; g.add(m); return m;
    };
    const fuse = new THREE.Mesh(this.fuselage(), [M.body, M.white, M.glass]); fuse.castShadow = true; g.add(fuse);
    // engine cowling, exhaust, mast and hub
    add(new THREE.CapsuleGeometry(0.36, 1.5, 6, 12), M.body, 0, 2.5, -0.5, Math.PI / 2, 0, 0, 1.25, 1, 0.75);
    add(new THREE.CylinderGeometry(0.13, 0.15, 0.4, 10), M.dark, 0, 2.55, -1.55, Math.PI / 2 - 0.25, 0, 0);
    add(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 10), M.metal, 0, 2.95, -0.15);
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12), M.dark, 0, 3.22, -0.15);
    // tail boom with its fin, stabiliser and end plates
    add(new THREE.CylinderGeometry(0.11, 0.25, 4.4, 14), M.body, 0, 2.0, -4.45, Math.PI / 2 + 0.03, 0, 0);
    add(new THREE.BoxGeometry(0.08, 1.35, 0.85), M.body, 0, 2.55, -6.45, -0.38, 0, 0);
    add(new THREE.BoxGeometry(0.08, 0.5, 0.55), M.body, 0, 1.72, -6.4, 0.3, 0, 0);
    add(new THREE.BoxGeometry(1.8, 0.06, 0.45), M.white, 0, 2.0, -5.4);
    for (const sd of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.42, 0.42), M.body, sd * 0.9, 2.05, -5.45);
    // skids: two runners turned up at the front, on curved cross tubes
    for (const sd of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 8), M.dark, sd * 1.05, 0.08, 0.05, Math.PI / 2, 0, 0);
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), M.dark, sd * 1.05, 0.22, 1.72, Math.PI / 2 - 0.9, 0, 0);
      for (const zz of [-0.8, 1.0]) add(new THREE.CylinderGeometry(0.045, 0.045, 0.85, 6), M.dark, sd * 0.86, 0.45, zz, 0, 0, sd * 0.55);
    }
    // a camera ball under the chin and the searchlight on the right
    add(new THREE.SphereGeometry(0.2, 14, 10), M.white, 0, 0.62, 1.9);
    add(new THREE.SphereGeometry(0.12, 10, 8), M.glass, 0, 0.6, 2.05);
    add(new THREE.CylinderGeometry(0.16, 0.13, 0.42, 12), M.metal, -0.72, 0.55, 1.3, Math.PI / 2, 0, 0);
    // lights: red beacon on the fin, white strobe under the belly, side position lights
    const red = add(new THREE.SphereGeometry(0.07, 8, 6), M.red, 0, 3.2, -6.75, 0, 0, 0, 1, 1, 1, false);
    const strobe = add(new THREE.SphereGeometry(0.07, 8, 6), M.strobe, 0, 0.68, -0.6, 0, 0, 0, 1, 1, 1, false);
    // main rotor: four drooping blades plus a faint disc for the blur
    const rotor = new THREE.Group(); rotor.position.set(0, 3.3, -0.15); g.add(rotor);
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 5.3), M.blade); b.position.set(0, -0.06, 2.8); b.rotation.x = 0.02; const arm = new THREE.Group(); arm.rotation.y = k * Math.PI / 2; arm.add(b); rotor.add(arm); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(5.6, 40), M.blur); disc.rotation.x = -Math.PI / 2; disc.position.y = -0.08; rotor.add(disc);
    const tail = new THREE.Group(); tail.position.set(-0.12, 2.6, -6.45); g.add(tail);
    for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.3, 0.13), M.blade); b.rotation.x = k * Math.PI / 2; tail.add(b); }
    // the beam: a long open cone, its tip at the light, and the pool it makes on the ground
    const beamGeo = new THREE.CylinderGeometry(0.2, 11, 1, 24, 1, true); beamGeo.translate(0, -0.5, 0);
    const beam = new THREE.Mesh(beamGeo, M.beam); beam.frustumCulled = false;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(13, 32), M.pool); pool.rotation.x = -Math.PI / 2; pool.frustumCulled = false;
    scene.add(beam, pool);
    return { g, rotor, tail, red, strobe, beam, pool };
  },
  spawn() {
    const a = Math.random() * TAU, P0 = Player;
    const m = this.build();
    const h = { id: heliUid++, x: P0.x + Math.cos(a) * 280, z: P0.z + Math.sin(a) * 280, y: 75, vx: 0, vz: 0, vy: 0, yaw: a + Math.PI, bank: 0, pitch: 0, hp: 650, dead: false, leaving: false, m, rot: 0, orbit: Math.random() * TAU, sx: P0.x, sz: P0.z, cool: 3, burst: 0, mag: 30, t: 0 };
    h.sx = h.x; h.sz = h.z;
    scene.add(m.g);
    this.list.push(h);
    HUD.toast('Police helicopter overhead');
    return h;
  },
  leaveAll() { for (const h of this.list) h.leaving = true; },
  // how high to fly here: clear of the tallest building around
  ceiling(x, z) {
    Grid.query(x - 25, z - 25, x + 25, z + 25, _heliCand);
    let top = 0;
    for (const c of _heliCand) if (c.h > top) top = c.h;
    return top;
  },
  damage(h, amount, by) {
    if (h.dead) return;
    h.hp -= amount;
    if (by === Player && (!h.crimeT || Game.time - h.crimeT > 3)) { h.crimeT = Game.time; Police.crime('shootHeli', h.x, h.z); }
    if (h.hp <= 0) {
      h.dead = true; h.spin = rand(3.5, 5) * (Math.random() < 0.5 ? -1 : 1);
      FX.explosion(h.x, h.y + 1.5, h.z); Audio.explosion(h.x, h.z);
      if (by === Player) { Police.crime('downHeli', h.x, h.z); Game.stat('kills'); }
    }
  },
  update(dt, lvl) {
    const want = lvl >= 6 ? 3 : lvl >= 5 ? 2 : lvl >= PoliceMemory.heliLevel(3) ? 1 : 0;
    const live = this.list.filter(h => !h.dead && !h.leaving).length;
    this.spawnT -= dt;
    if (live < want && this.spawnT <= 0 && !Game.over) { this.spawnT = 30; this.spawn(); }
    if (live > want) { const h = this.list.find(q => !q.dead && !q.leaving); if (h) h.leaving = true; }
    const P0 = Player, pv = P0.vehicle, px = pv ? pv.cx : P0.x, pz = pv ? pv.cz : P0.z, py = pv ? pv.y + 1 : P0.y + 1.2;
    const night = Time.night;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i], m = h.m;
      h.t += dt;
      if (h.dead) {
        // spinning down out of the sky
        h.vy -= 9.8 * dt; h.yaw += h.spin * dt;
        h.x += h.vx * dt; h.z += h.vz * dt; h.y += h.vy * dt;
        if (Math.random() < 0.6) FX.smoke(h.x, h.y + 2, h.z, 0.9, 1);
        if (Math.random() < 0.3) FX.fire(h.x, h.y + 1.5, h.z, 1.2);
        if (h.y <= groundHeight(h.x, h.z) + 0.3) { Game.blast(h.x, groundHeight(h.x, h.z) + 1, h.z, 11, 1, null); this.drop(h, i); continue; }
      } else {
        let gx, gz, cruise = 24;
        if (h.leaving) {
          const dx = h.x - px, dz = h.z - pz, d = Math.hypot(dx, dz) || 1;
          gx = h.x + dx / d * 100; gz = h.z + dz / d * 100; cruise = 30;
          if (d > 420) { this.drop(h, i); continue; }
        } else {
          // circle the suspect when they can be seen; otherwise sweep round the search area
          const tgt = Police.seen ? { x: px, z: pz } : Police.searchPoint(h.id + 7, h.st || (h.st = {}));
          h.orbit += dt * (Police.seen ? 0.32 : 0.2);
          const R = Police.seen ? 30 : 16;
          gx = tgt.x + Math.cos(h.orbit) * R; gz = tgt.z + Math.sin(h.orbit) * R;
          // the searchlight: on the suspect, or sweeping
          const lx = Police.seen ? px : tgt.x + Math.cos(h.t * 0.55) * 18, lz = Police.seen ? pz : tgt.z + Math.sin(h.t * 0.75) * 18;
          const k = 1 - Math.exp(-dt * (Police.seen ? 2.2 : 0.9));
          h.sx += (lx - h.sx) * k; h.sz += (lz - h.sz) * k;
        }
        // fly: steer the velocity toward the goal
        const dx = gx - h.x, dz = gz - h.z, d = Math.hypot(dx, dz) || 1;
        const want = Math.min(cruise, d * 0.6);
        const tvx = dx / d * want, tvz = dz / d * want;
        const ax = clamp((tvx - h.vx) * 1.4, -7, 7), az = clamp((tvz - h.vz) * 1.4, -7, 7);
        h.vx += ax * dt; h.vz += az * dt;
        const alt = Math.max(40, this.ceiling(h.x + h.vx * 2, h.z + h.vz * 2) + 14) + Math.sin(h.t * 0.3) * 3;
        h.vy = clamp((alt - h.y) * 0.8, -6, 9);
        h.x += h.vx * dt; h.z += h.vz * dt; h.y += h.vy * dt;
        // nose into the direction of travel, or toward the suspect when hovering
        const spd = Math.hypot(h.vx, h.vz);
        const face = spd > 4 ? Math.atan2(h.vx, h.vz) : Math.atan2(px - h.x, pz - h.z);
        h.yaw = dampAngle(h.yaw, face, 1.2, dt);
        // lean into acceleration
        const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
        h.pitch = damp(h.pitch, clamp((ax * fx + az * fz) * 0.035 + spd * 0.006, -0.3, 0.35), 2, dt);
        h.bank = damp(h.bank, clamp(-(ax * fz - az * fx) * 0.04, -0.4, 0.4), 2, dt);
        // from four bars up a marksman leans out of the door
        h.cool -= dt;
        const dd = Math.hypot(px - h.x, pz - h.z);
        if (lvl >= 4 && Police.seen && !Game.over && h.cool <= 0 && dd < 95 && !h.leaving) {
          const mx = h.x + Math.cos(h.yaw) * 1.3, my = h.y + 1.2, mz = h.z - Math.sin(h.yaw) * 1.3;
          if (raycastStatic(mx, my, mz, px, py, pz) >= 0.999) {
            const W = WEAPONS.rifle;
            Shots.fire({ x: h.x, z: h.z, heli: h }, W, mx, my, mz, px, py, pz, 0.05 + dd * 0.0006, { dmgScale: 0.3 });
            Player.lastFiredAt = Game.time;
            if (--h.mag <= 0) { h.mag = 30; h.cool = 3.2; } else if (--h.burst > 0) h.cool = 0.16; else { h.burst = randi(3, 5); h.cool = rand(1.2, 2.2); }
          } else h.cool = 0.4;
        }
      }
      // the model
      m.g.position.set(h.x, h.y, h.z);
      m.g.rotation.set(h.pitch, h.yaw, h.bank, 'YXZ');
      h.rot += dt * 26; m.rotor.rotation.y = h.rot; m.tail.rotation.x = h.rot * 1.6;
      const blink = (h.t * 1.1) % 1;
      m.red.visible = blink < 0.5; m.strobe.visible = (h.t * 1.7) % 1 < 0.08;
      // searchlight, mostly a night thing
      const show = !h.dead && !h.leaving && night > 0.2;
      m.beam.visible = m.pool.visible = show;
      if (show) {
        const lx = h.x + Math.sin(h.yaw) * 1.3 - Math.cos(h.yaw) * 0.72, ly = h.y + 0.5, lz = h.z + Math.cos(h.yaw) * 1.3 + Math.sin(h.yaw) * 0.72;
        const gy = groundHeight(h.sx, h.sz) + 0.06;
        const bx = h.sx - lx, by = gy - ly, bz = h.sz - lz, bl = Math.hypot(bx, by, bz) || 1;
        m.beam.position.set(lx, ly, lz);
        m.beam.scale.set(1, bl, 1);
        m.beam.quaternion.setFromUnitVectors(_heliUp.set(0, -1, 0), _heliDir.set(bx / bl, by / bl, bz / bl));
        m.beam.material.opacity = 0.035 * night;
        m.pool.position.set(h.sx, gy, h.sz);
        m.pool.material.opacity = 0.2 * night;
      }
    }
    Audio.heliTick(this.list.concat(Aircraft.list.filter(a => a.t.air === 'heli' && a.spool > 0.25 && !a.removed), typeof SkyHeli !== 'undefined' ? SkyHeli.list : [], typeof News !== 'undefined' ? News.list : []));
  },
  drop(h, i) {
    scene.remove(h.m.g, h.m.beam, h.m.pool);
    h.m.g.traverse(o => { if (o.geometry && o.geometry !== this.fuseGeo) o.geometry.dispose(); });
    h.m.beam.geometry.dispose(); h.m.pool.geometry.dispose();
    this.list.splice(i, 1);
  },
};
const _heliCand = [], _heliUp = new THREE.Vector3(), _heliDir = new THREE.Vector3();
