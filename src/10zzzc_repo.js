// ============================================================
// V204: repo work for Bayline Recovery. On the phone (I): Vic has a car whose owner stopped paying. What it is, the
// colour, the plate, the owner's name, and roughly where it's kept (a circle on your map, somewhere in the houses).
// Find it in its driveway, get in (the finance company's key: no breaking in, no alarm, and it's legal) and drive
// it to Bayline's bay at the city impound lot. It pays on what the car's worth, less what you did to it. The owners
// don't always take it well: some run out and shout and bang on the car, the tough ones swing at you, and now and
// then one jumps in their other car and comes after you.
// ============================================================
const REPO = { k: 0.03, min: 300, max: 4000, R: 70, angry: 0.45, chase: 0.25, give: 230,
  types: ['sedan', 'sedan', 'compact', 'suv', 'suv', 'pickup', 'pickup', 'muscle', 'sports', 'ssedan', 'coupe'],
  owners: ['Gary Wendt', 'Tina Marsh', 'Rudy Okafor', 'Denise Pruitt', 'Carl Ibáñez', 'Mona Feld', 'Troy Bassett', 'Lorna Vick', 'Hal Duarte', 'Shay Kemper', 'Doug Pell', 'Rita Osei'],
  why: ['four payments behind', 'hasn\'t paid since March', 'stopped answering the phone', 'bounced the last three cheques', 'swears the cheque\'s in the mail', 'sold the house, kept the car'],
};
const Repo = {
  job: null,
  S() { return Save.d.repo || (Save.d.repo = { done: 0, earned: 0 }); },
  busy() { return !!(Missions.active || Missions.job || (typeof Hopp !== 'undefined' && Hopp.on)); },
  // ---------- the phone ----------
  phoneRow(D, P, opt) {
    if (this.job) { opt({ text: 'Bayline Recovery: drop this repo', fn: () => { this.end('drop'); D.closePhone(); } }, `${this.job.desc} · ${this.job.owner}`); return; }
    const heat = Police.heatLevel > 0, busy = this.busy();
    opt({ text: 'Bayline Recovery: repo a car', fn: () => { this.start(); D.closePhone(); }, dis: heat || busy }, heat ? 'Not with the police after you' : busy ? 'You\'re busy' : `${this.S().done} done · pays on what it's worth`);
  },
  start() {
    if (this.job || this.busy()) return;
    const P = Player, px = P.vehicle ? P.vehicle.x : P.x, pz = P.vehicle ? P.vehicle.z : P.z;
    const L = City.parking.filter(s => s.kind === 'drive' && !s.car && !s.tag && d2(s.x, s.z, px, pz) > 350 * 350 && d2(s.x, s.z, px, pz) < 950 * 950 && landAt(s.x, s.z));
    if (!L.length) { HUD.toast('Bayline Recovery: "Nothing on the board right now."'); return; }
    const spot = pick(L), type = pick(REPO.types), col = pick(MOD_COLORS), a = Math.random() * TAU, r = rand(0, REPO.R * 0.65);
    const J = this.job = { spot, type, color: col[1], colName: col[0], plate: Mods.randomPlate(), owner: pick(REPO.owners), why: pick(REPO.why), ax: spot.x + Math.cos(a) * r, az: spot.z + Math.sin(a) * r, v: null, seen: false, stage: 'find', t: 0 };
    J.desc = `a ${J.colName.toLowerCase()} ${VTYPES[type].name}, plate ${J.plate.slice(0, 3)} ${J.plate.slice(3)}`;
    spot.tag = 'repo';
    Game.waypoint = { x: J.ax, z: J.az, name: 'Repo: search here', repo: true };
    HUD.say('Vic (Bayline Recovery)', `${J.owner}, ${J.why}. ${J.desc[0].toUpperCase() + J.desc.slice(1)}, kept round ${districtName(J.ax, J.az) || 'there'}: it's in a driveway somewhere in that circle. Key's on file, so just get in and bring it to our bay at the impound lot.`, 7);
  },
  area() { const J = this.job; return J && J.stage === 'find' && !J.seen ? { x: J.ax, z: J.az, r: REPO.R } : null; },
  update(dt) {
    const J = this.job;
    if (!J) return;
    J.t += dt;
    const P = Player, pv = P.vehicle, px = pv ? pv.x : P.x, pz = pv ? pv.z : P.z, sp = J.spot;
    if (Missions.active) { this.end('quiet'); return; }
    // the car, in its driveway, once you're near enough for it to matter
    if (!J.v && J.stage === 'find' && d2(px, pz, sp.x, sp.z) < REPO.give * REPO.give) {
      for (const o of [...Vehicles.list]) if (!o.isPlayer && d2(o.x, o.z, sp.x, sp.z) < 5 * 5) o.remove();
      const v = Vehicles.spawn(J.type, sp.x, sp.z, sp.h, { parked: true, color: J.color });
      if (typeof Mods !== 'undefined' && modable(v)) Mods.apply(v, { paint: J.color, plate: 'city', plateText: J.plate });
      v.missionCar = true; v.repo = true; v.alarm = false; sp.car = v; J.v = v;
    }
    // (the street's clean-up took it while you were far off: it comes back when you're near again)
    if (J.stage === 'find' && J.v && J.v.removed) { J.v = null; J.seen = false; J.spot.car = null; Markers.remove('repo-car'); }
    const v = J.v;
    if (J.stage !== 'find' && (!v || v.removed)) { this.end('lost'); return; }
    if (v && v.dead) { this.end('wrecked'); return; }
    if (J.stage === 'find') {
      if (v && !J.seen && d2(px, pz, v.x, v.z) < 24 * 24 && lineOfSight(px, pz, v.x, v.z)) {
        J.seen = true; Markers.add('repo-car', v.x, v.z, 0xffb547, 2.2, 2.4);
        if (Game.waypoint && Game.waypoint.repo) Game.waypoint = null;
        HUD.toast(`That's it: ${J.desc}`);
      }
      if (v && pv === v) this.taken();
      return;
    }
    if (J.stage === 'drive') {
      this.owner(dt); this.tick2(dt);
      const Lot = IMPOUND.lot;
      if (pv === v && Lot && v.x > Lot.x0 && v.x < Lot.x1 && v.z > Lot.z0 && v.z < Lot.z1 && v.speed < 1) this.deliver();
    }
  },
  // in it: the owner's reaction, and the way to the lot
  taken() {
    const J = this.job, v = J.v, sp = J.spot;
    J.stage = 'drive'; J.hp0 = v.health;
    Markers.remove('repo-car'); sp.tag = null; sp.car = null;
    const Lot = IMPOUND.lot;
    if (Lot) { const gx = (Lot.gate.x0 + Lot.gate.x1) / 2; Game.waypoint = { x: gx, z: Lot.gate.z, name: 'Bayline Recovery (impound lot)', repo: true }; Markers.add('repo-lot', gx, Lot.gate.z - Lot.gate.out * 6, 0x7be093, 4, 3); }
    HUD.toast(`Repossessing ${J.owner}'s car: take it to the impound lot`);
    const r = Math.random();
    J.mood = r < REPO.chase ? 'chase' : r < REPO.chase + REPO.angry ? 'angry' : 'quiet';
    if (J.mood === 'quiet') return;
    // out of the house behind the driveway
    const bx = sp.x - Math.sin(sp.h) * 7, bz = sp.z - Math.cos(sp.h) * 7;
    const p = Peds.spawnAt(bx, bz, { state: 'goto', tag: 'repo', noMind: true, force: true, h: sp.h });
    if (!p) return;
    p.target = { x: v.x, z: v.z, run: true, then: 'stand' }; p.fairGame = true; p.timer = 1e9;
    if (J.mood === 'angry') p.tough = Math.random() < 0.5;
    J.p = p; J.pT = 0;
    Brain.bark(p, pick(['Hey! HEY! That\'s my car!', 'Get out of my car!', 'Are you kidding me?!', 'No no no no no!']), 2.4, 'angry');
  },
  owner(dt) {
    const J = this.job, p = J.p, v = J.v, P = Player;
    if (!p || p.removed) return;
    J.pT += dt;
    if (p.rag || p.dead) return;
    const d = Math.hypot(p.x - v.x, p.z - v.z);
    if (J.mood === 'chase') {
      // to their other car at the curb, and after you
      if (!J.car && J.pT > 2.2) {
        const c = Vehicles.spawn(pick(['pickup', 'suv', 'sedan']), p.x + Math.sin(J.spot.h) * 2, p.z + Math.cos(J.spot.h) * 2, J.spot.h, { color: pick(['#2a2c30', '#7a2a2a', '#c8cbcf', '#3d5a3a']) });
        c.ai = { mode: 'hunt', route: null, path: null, seg: 0, repath: 0, rev: 0, stuck: 0, off: 0, tx: c.x, tz: c.z, look: p.look, dropped: false };
        c.driver = 'npc'; c.drvLook = p.look; c.noBail = true; c.repoChase = true;
        p.remove(); J.p = null; J.car = c; J.carT = 0;
        HUD.toast('The owner\'s coming after you');
      }
      return;
    }
    // angry: at the car, shouting and banging on it; the tough ones go for you if you're out of it
    if (P.vehicle === v) {
      if (d < 3.2 && v.speed < 3) { p.target = null; p.state = 'stand'; p.standH = Math.atan2(v.x - p.x, v.z - p.z); if ((J.bangT = (J.bangT || 0) - dt) <= 0) { J.bangT = rand(1.2, 2.2); v.damage(4, null); Audio.thud && Audio.thud(v.x, v.z); p.anim.jolt(-2, 0, 0, 3, 0, 0); if (Math.random() < 0.5) Brain.bark(p, pick(['Give it back!', 'I was going to pay!', 'This is theft!', 'Get OUT!']), 2, 'angry'); } }
      else if (d < 40 && p.state === 'stand') { p.state = 'goto'; p.target = { x: v.x, z: v.z, run: true, then: 'stand' }; }
      else if (p.target) { p.target.x = v.x; p.target.z = v.z; }
      if (d > 45 && J.pT > 5) { J.p = null; p.tag = null; p.state = 'idle'; p.timer = 3; p.attachToRing && p.attachToRing(); }
    } else if (p.tough && d2(p.x, p.z, P.x, P.z) < 12 * 12) { p.state = 'fight'; p.aggro = 30; }
  },
  deliver() {
    const J = this.job, v = J.v, S = this.S();
    const val = typeof CarTheft !== 'undefined' ? CarTheft.value(v) : 30000;
    const base = clamp(val * REPO.k, REPO.min, REPO.max), cond = clamp(v.health / 1000, 0, 1);
    const pay = Math.round(base * Math.pow(cond, 0.7) / 10) * 10, docked = Math.round(base / 10) * 10 - pay;
    Game.addCash(pay); S.done++; S.earned += pay; Audio.cash && Audio.cash();
    HUD.big('Repo delivered', `${J.owner}'s ${VTYPES[J.type].name} · +${fmtMoney(pay)}${docked > 0 ? ` (${fmtMoney(docked)} off for the damage)` : ''}`, 'good');
    v.repo = false; v.repoDone = true;
    this.end('done');
  },
  end(how) {
    const J = this.job;
    if (!J) return;
    this.job = null;
    Markers.clearPrefix('repo');
    if (Game.waypoint && Game.waypoint.repo) Game.waypoint = null;
    if (J.spot.tag === 'repo') J.spot.tag = null;
    if (J.p && !J.p.removed) { J.p.tag = null; J.p.aggro = 0; if (J.p.state === 'goto' || J.p.state === 'stand' || J.p.state === 'fight') { J.p.state = 'idle'; J.p.timer = 3; } J.p.attachToRing && J.p.attachToRing(); }
    if (J.car && !J.car.removed && J.car.ai) { J.car.ai.mode = 'leave'; Traffic.reroute(J.car); }
    if (J.v && !J.v.removed && how !== 'done' && J.stage === 'find' && !J.v.isPlayer) { J.spot.car = null; J.v.remove(); }
    if (how === 'drop') HUD.toast('Bayline Recovery: "Fine. I\'ll give it to someone else."');
    else if (how === 'wrecked') HUD.big('Repo failed', 'The car\'s wrecked: Bayline won\'t pay for scrap', 'bad');
    else if (how === 'lost') HUD.toast('Repo off: the car\'s gone');
  },
  // the chase: they give up if you get well away
  tick2(dt) {
    const J = this.job; if (!J || !J.car) return;
    const c = J.car, v = J.v;
    if (c.removed || c.dead) { J.car = null; HUD.toast(c.dead ? 'The owner\'s car is wrecked' : 'The owner gave up'); return; }
    J.carT += dt;
    const far = d2(c.x, c.z, v.x, v.z) > 220 * 220;
    J.farT = far ? (J.farT || 0) + dt : 0;
    if (J.farT > 5 || J.carT > 100) { if (c.ai) { c.ai.mode = 'leave'; Traffic.reroute(c); } J.car = null; HUD.toast('The owner gave up'); }
  },
  blips() {
    const J = this.job; if (!J) return [];
    if (J.stage === 'find') return J.seen && J.v ? [{ x: J.v.x, z: J.v.z, glyph: '', color: '#ffb547', target: true, name: J.desc }] : [{ x: J.ax, z: J.az, glyph: '', color: '#ffb547', target: true, name: 'Repo: search here', desc: `${J.owner}'s car, ${J.desc}` }];
    const L = IMPOUND.lot; if (!L) return [];
    return [{ x: (L.gate.x0 + L.gate.x1) / 2, z: L.gate.z, glyph: '', color: '#7be093', target: true, name: 'Bayline Recovery', desc: 'Drive the repo into the impound lot' }];
  },
};
