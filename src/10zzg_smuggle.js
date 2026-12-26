// ============================================================
// V170: smuggling. After dark, at the end of the bar in The Salty Pelican on Pelican Key, Shay has work for
// anyone with a boat: a freighter out past Palm Key drops packages in the sea; pick them up and run them into the
// Glades to Gator Hole Camp before anyone stops you. Four floating packages (marked), out in the deep water south
// of Palm Key. Pick up the second and the harbor patrol's out after you, lights going: let them come alongside and
// stay there and they board you (cuffed, the load gone); outrun them, or lose them in the Glades. $1,500 a package.
// ============================================================
const SMUGGLE = {
  hours: [20, 4],                    // when Shay's at the bar
  drop: { x: 560, z: 3560, r: 120 }, // where the freighter left them
  n: 4, pay: 1500,
  grab: 6,                           // how near the boat has to come to a package
  board: 20, boardT: 5,              // the patrol this near, this long: boarded
  lose: 420,                         // this far off and they give up
};
const Smuggle = {
  job: null, shay: null, crates: null, patrol: null,
  S() { return Save.d.smuggle || (Save.d.smuggle = { runs: 0, earned: 0, lost: 0 }); },
  // (V171: after the first run, and every third after, the yacht job instead)
  yachtNext() { return typeof Yacht !== 'undefined' && Yacht.offer() && Yacht.S().done < Math.floor((this.S().runs + 2) / 3); },
  open() { const h = Time.hour; return h >= SMUGGLE.hours[0] || h < SMUGGLE.hours[1]; },
  spot() { const B = PELICAN.bar; return { x: B.x + 3.4, z: B.z - 1.6 }; },
  init() {
    // the packages: dark bundles wrapped in plastic, a little orange float on each
    const g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.6), new THREE.MeshStandardMaterial({ color: 0x24282c, roughness: 0.35 })), fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.5, emissive: 0x401a06 }));
    fl.position.set(0.3, 0.32, 0); g.add(box, fl);
    this.crateProto = g;
  },
  // Shay, at the end of the bar after dark, while you're near
  shayTick() {
    const s = this.spot(), near = d2(Player.x, Player.z, s.x, s.z) < 150 * 150 && this.open();
    if (near && (!this.shay || this.shay.removed)) {
      this.shay = Peds.spawnAt(s.x, s.z, { look: fillLook({ fem: true, shirt: '#2a3a4a', pants: '#1f2125', jacket: true, jacketCol: '#3a2a20', hat: false, seed: 9093 }), tag: 'smuggle', state: 'idle', force: true, managed: true, h: -Math.PI / 2 });
      if (this.shay) { this.shay.timer = 9999; this.shay.keepOver = true; }
    } else if (!near && this.shay && !this.shay.removed) { this.shay.remove(); this.shay = null; }
  },
  atShay() { const s = this.spot(); return this.shay && !this.shay.removed && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - s.x, Player.z - s.z) < 2.4; },
  prompt(key) {
    if (!this.atShay()) return null;
    if (this.job) return 'Shay: "The packages, then Gator Hole Camp. Go."';
    if (typeof Yacht !== 'undefined' && Yacht.job) return `Shay: "The ${YACHT.name}. Go."`;
    if (this.yachtNext()) return `${key('E')} Shay has a bigger job: a safe on a superyacht · ${fmtMoney(YACHT.pay)}`;
    return `${key('E')} Shay has work: a night run in a fast boat · ${fmtMoney(SMUGGLE.pay * SMUGGLE.n)}`;
  },
  interact() {
    if (!this.atShay() || this.job) return false;
    if (typeof Yacht !== 'undefined' && Yacht.job) return true;
    if (this.yachtNext()) { Yacht.start(); return true; }
    this.start();
    HUD.say('Shay', pick(['A freighter left something in the water south of Palm Key. Four packages. Bring them to Gator Hole Camp in the Glades. Harbor patrol\'s out tonight, so don\'t dawdle.', 'You\'ve got a boat? Good. South of Palm Key there are four packages floating with orange buoys. Gator Hole Camp, in the Glades. Don\'t get boarded.']), 6);
    return true;
  },
  start() {
    const D = SMUGGLE.drop, R = mulberry32(this.S().runs * 911 + 7), crates = [];
    for (let k = 0; k < SMUGGLE.n; k++) { const a = R() * TAU, r = 20 + R() * D.r, x = D.x + Math.cos(a) * r, z = D.z + Math.sin(a) * r; const m = this.crateProto.clone(); m.position.set(x, WATER_Y, z); scene.add(m); crates.push({ x, z, m, got: false, bob: R() * TAU }); }
    this.job = { crates, got: 0, patrol: false, close: 0, t: 0 };
    this.mark();
  },
  mark() {
    const J = this.job;
    for (let k = 0; k < SMUGGLE.n; k++) Markers.remove('smug-' + k);
    Markers.remove('smug-drop');
    if (J.got < SMUGGLE.n) J.crates.forEach((c, k) => { if (!c.got) Markers.add('smug-' + k, c.x, c.z, 0xffb547, 3, 2.5); });
    else Markers.add('smug-drop', GL.camp.x, GL.camp.z, 0x7be093, 8, 3);
  },
  update(dt) {
    this.shayTick();
    const J = this.job;
    if (!J) return;
    J.t += dt;
    const v = Player.vehicle, boat = v && v.t.boat && !v.dead ? v : null;
    for (const c of J.crates) if (!c.got) { c.bob += dt; c.m.position.y = WATER_Y + 0.05 + Math.sin(c.bob * 1.6) * 0.06; c.m.rotation.y = Math.sin(c.bob * 0.4) * 0.5; }
    // picking them up: run the boat alongside
    if (boat) for (const c of J.crates) if (!c.got && d2(boat.x, boat.z, c.x, c.z) < SMUGGLE.grab * SMUGGLE.grab) {
      c.got = true; scene.remove(c.m); J.got++; Audio.click && Audio.click(1.4, 0.6);
      HUD.toast(`Package ${J.got} of ${SMUGGLE.n} aboard`);
      this.mark();
      if (J.got === 2 && !J.patrol) this.callPatrol(boat);
    }
    // the delivery: into Gator Hole Camp with all of them (or what you've got, once you've the lot or the rest are gone)
    if (boat && J.got > 0 && d2(boat.x, boat.z, GL.camp.x, GL.camp.z) < 30 * 30 && boat.speed < 4 && (J.got === SMUGGLE.n || J.crates.every(c => c.got))) { this.deliver(); return; }
    if (J.patrol) this.patrolTick(dt, boat);
    HUD.mission('Night run', J.got < SMUGGLE.n ? `Pick up the packages south of Palm Key: ${J.got}/${SMUGGLE.n}${J.patrol ? ' · the harbor patrol is after you' : ''}` : `Run them into the Glades: Gator Hole Camp${J.patrol ? ' · the harbor patrol is after you' : ''}`);
  },
  // the harbor patrol: out from the coast, lights going, coming for you
  callPatrol(boat) {
    const J = this.job; J.patrol = true;
    let x = boat.x, z = boat.z;
    for (let k = 0; k < 16; k++) { const a = Math.random() * TAU, r = rand(220, 300), px = boat.x + Math.cos(a) * r, pz = boat.z + Math.sin(a) * r; if (Boat.water(px, pz) > -50 && Boat.water(px, pz) - Boat.floor(px, pz) > 2) { x = px; z = pz; break; } }
    const p = this.patrol = Vehicles.spawn('pboat', x, z, Math.atan2(boat.x - x, boat.z - z), {});
    p.ai = { mode: 'smug' }; p.driver = 'npc'; p.siren = true; p.policeUnit = true; p.missionCar = true; p.y = WATER_Y;
    HUD.toast('Harbor patrol: lights on you. Outrun them, or lose them in the Glades.');
  },
  patrolTick(dt, boat) {
    const J = this.job, p = this.patrol;
    if (!p || p.removed || p.dead) { J.patrol = false; return; }
    const tgt = boat || Player.vehicle || Player;
    const dx = tgt.x - p.x, dz = tgt.z - p.z, d = Math.hypot(dx, dz);
    // (full ahead at you, steering hard for you)
    const want = Math.atan2(dx, dz), dh = wrapAngle(want - p.h);
    p.steer = clamp(-dh * 2, -1, 1); p.throttle = d > 14 ? 1 : 0.35;
    // given up: far behind, or you're in among the sawgrass
    if (d > SMUGGLE.lose || (typeof nearGlades === 'function' && nearGlades(tgt.x, tgt.z, -40))) { HUD.toast('The harbor patrol has given up on you'); p.siren = false; p.ai = null; p.driver = null; p.throttle = 0; J.patrol = false; this.patrol = null; setTimeout(() => { if (!p.removed && !Traffic.visible(p.x, p.z)) p.remove(); }, 20000); return; }
    // alongside: they're boarding
    J.close = d < SMUGGLE.board ? J.close + dt : Math.max(0, J.close - dt * 2);
    if (J.close > SMUGGLE.boardT) this.boarded();
  },
  boarded() {
    const S = this.S(), J = this.job;
    S.lost++;
    this.clear();
    HUD.toast('Boarded by the harbor patrol: the packages are gone');
    if (Police.setHeat) Police.setHeat(3);
    Game.busted();
    void J;
  },
  deliver() {
    const S = this.S(), J = this.job, pay = J.got * SMUGGLE.pay;
    Game.addCash(pay); Audio.cash(); S.runs++; S.earned += pay;
    HUD.big('Night run', `${J.got} package${J.got === 1 ? '' : 's'} delivered · +${fmtMoney(pay)}`, 'good');
    HUD.say('Gator Hole Camp', pick(['Shay said you\'d come. Here. Count it later.', 'Quick, under the tarp. Here\'s yours.']), 4);
    if (this.patrol && !this.patrol.removed) { this.patrol.siren = false; this.patrol.ai = null; this.patrol.driver = null; }
    this.clear();
  },
  clear() {
    const J = this.job;
    if (J) for (const c of J.crates) if (!c.got) scene.remove(c.m);
    for (let k = 0; k < SMUGGLE.n; k++) Markers.remove('smug-' + k);
    Markers.remove('smug-drop');
    this.job = null; this.patrol = null; HUD.mission(null);
  },
  blips() {
    const out = [];
    if (this.open()) { const s = this.spot(); out.push({ x: s.x, z: s.z, glyph: '⚓', color: '#c88a3a', small: true, name: 'Shay, at The Salty Pelican', desc: 'Night runs for anyone with a boat' }); }
    const J = this.job; if (!J) return out;
    if (J.got < SMUGGLE.n) for (const c of J.crates) { if (!c.got) out.push({ x: c.x, z: c.z, glyph: '', color: '#ffb547', target: true, name: 'Package' }); }
    else out.push({ x: GL.camp.x, z: GL.camp.z, glyph: '', color: '#7be093', target: true, name: 'Gator Hole Camp' });
    if (this.patrol && !this.patrol.removed) out.push({ x: this.patrol.x, z: this.patrol.z, glyph: '', color: '#5b8cff', target: true, car: true, name: 'Harbor patrol' });
    return out;
  },
};
