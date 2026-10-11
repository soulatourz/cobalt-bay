// ============================================================
// Markers, story missions, side jobs, stunt jumps, cassettes
// ============================================================
const Markers = {
  list: new Map(), t: 0,
  init() {
    const gt = canvasTex(4, 128, g => {
      const grd = g.createLinearGradient(0, 0, 0, 128);
      grd.addColorStop(0, '#000'); grd.addColorStop(0.55, '#333'); grd.addColorStop(1, '#fff');
      g.fillStyle = grd; g.fillRect(0, 0, 4, 128);
    }, false, false);
    this.alpha = gt;
    this.cyl = new THREE.CylinderGeometry(1, 1, 1, 36, 1, true).translate(0, 0.5, 0);
    this.ring = new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2);
    this.mats = {};
  },
  mat(color) {
    if (!this.mats[color]) this.mats[color] = {
      wall: new THREE.MeshBasicMaterial({ color, alphaMap: this.alpha, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }),
      ring: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
    };
    return this.mats[color];
  },
  add(id, x, z, color = 0xffb547, r = 3, h = 3) {
    this.remove(id);
    const m = this.mat(color);
    const g = new THREE.Group();
    const wall = new THREE.Mesh(this.cyl, m.wall); wall.scale.set(r, h, r);
    const ring = new THREE.Mesh(this.ring, m.ring); ring.scale.set(r, 1, r); ring.position.y = 0.06;
    g.add(wall, ring);
    g.position.set(x, groundHeight(x, z), z);
    g.renderOrder = 7;
    scene.add(g);
    this.list.set(id, { g, x, z, r, base: h });
    return g;
  },
  move(id, x, z) { const m = this.list.get(id); if (m) { m.g.position.set(x, groundHeight(x, z), z); m.x = x; m.z = z; } },
  remove(id) { const m = this.list.get(id); if (m) { scene.remove(m.g); this.list.delete(id); } },
  clearPrefix(p) { for (const id of [...this.list.keys()]) if (id.startsWith(p)) this.remove(id); },
  update(dt) {
    this.t += dt;
    for (const m of this.list.values()) m.g.children[1].scale.setScalar(m.r * (1 + Math.sin(this.t * 3) * 0.04));
  },
};

// cassette collectibles
const Tapes = {
  meshes: [],
  init() {
    const tex = canvasTex(128, 80, g => {
      g.fillStyle = '#ffb547'; g.fillRect(0, 0, 128, 80);
      g.fillStyle = '#1b1306'; g.fillRect(10, 10, 108, 34);
      g.fillStyle = '#f2efe6'; g.beginPath(); g.arc(40, 27, 10, 0, TAU); g.arc(88, 27, 10, 0, TAU); g.fill();
      g.fillStyle = '#1b1306'; g.fillRect(30, 52, 68, 18);
    }, true, false);
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const geo = new THREE.BoxGeometry(0.75, 0.48, 0.12);
    for (const t of City.tapes) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(t.x, groundHeight(t.x, t.z) + 1.0, t.z);
      m.visible = !Save.d.tapes.includes(t.id);
      scene.add(m);
      this.meshes[t.id] = m;
    }
  },
  update(dt) {
    for (const t of City.tapes) {
      const m = this.meshes[t.id];
      if (!m.visible) continue;
      m.rotation.y += dt * 2;
      m.position.y = groundHeight(t.x, t.z) + 1.0 + Math.sin(Game.time * 3 + t.id) * 0.12;
      const r = Player.vehicle ? 3.2 : 1.6;
      if (d2(Player.x, Player.z, t.x, t.z) < r * r) {
        m.visible = false;
        Save.d.tapes.push(t.id);
        const n = Save.d.tapes.length;
        Game.addCash(150);
        FX.cash(t.x, 1, t.z);
        HUD.toast(`Lost mixtape ${n} of ${City.tapes.length}`, 'money');
        if (n === City.tapes.length) { Game.addCash(3000); HUD.big('Every tape found', '+$3,000 · the whole city on cassette', 'good'); }
        Save.write();
      }
    }
  },
};

const STORY = [
  {
    title: 'Test Drive', who: 'Dee', glyph: 'D', reward: 250, auto: true,
    steps: [
      { t: 'say', who: 'Dee', line: 'Heard you can drive. I run Marlow Motors out in the Ironworks. Bring me a car and we can talk work.', dur: 7 },
      { t: 'enterAny', text: 'Get a car. Walk up to one and press F.' },
      { t: 'goto', text: 'Drive to Marlow Motors in the Ironworks.', pos: () => City.places.garage, r: 6, vehicle: true, stop: true },
      { t: 'say', who: 'Dee', line: 'Runs smooth enough. That\'s gas money. Come back when you want real work.', dur: 6 },
    ],
  },
  {
    title: 'Repo Job', who: 'Dee', glyph: 'D', reward: 1200, giver: () => ({ x: City.places.garage.x, z: City.places.garage.z - 5 }),
    steps: [
      { t: 'say', who: 'Dee', line: 'A guy in Northridge drove off in a Vireo without paying for the work. Go get it, and try not to scratch it.', dur: 7 },
      { t: 'fn', fn: m => {
        const spots = City.parking.filter(p => p.kind === 'drive' && p.x > 700 && p.z < 230);
        const s = spots.length ? spots[0] : { x: 10 * P + 40, z: 1 * P + 30, h: 0 };
        if (s.car && s.car !== 'skip' && !s.car.isPlayer) s.car.remove();
        s.car = 'skip';
        m.target = Missions.missionCar('sports', s.x, s.z, s.h, '#c0392b');
      } },
      { t: 'enterTarget', text: 'Take the red Vireo from a driveway in Northridge.', onEnter: () => { Audio.alarm(Player.x, Player.z); Police.setHeat(2); HUD.say('Dee', 'That alarm will bring company. Lose them before you come here.', 6); } },
      { t: 'loseHeat', text: 'Lose the cops.' },
      { t: 'goto', text: 'Bring the Vireo to Marlow Motors.', pos: () => City.places.garage, r: 6, vehicle: true, stop: true, needTarget: true },
      { t: 'fn', fn: m => { Game.exitVehicle(true); m.target.remove(); } },
      { t: 'say', who: 'Dee', line: 'Not a scratch. Well, almost. Here\'s your cut.', dur: 5 },
    ],
    check: m => (m.target && m.target.dead ? 'The Vireo got wrecked.' : null),
  },
  {
    title: 'Fragile Cargo', who: 'Ivo', glyph: 'I', reward: 1800, giver: () => City.places.ivo,
    steps: [
      { t: 'say', who: 'Ivo', line: 'Four servers, one van, the lighthouse before my client wakes up. Bumps break things. Breaking things breaks me.', dur: 7 },
      { t: 'fn', fn: m => { m.target = Missions.missionCar('van', 10 * P + 40, 2 * P + 6.1, Math.PI / 2, '#2b4a6b'); } },
      { t: 'enterTarget', text: 'Get in Ivo\'s van.' },
      { t: 'fn', fn: m => { m.deadline = 150; m.cargo = true; } },
      { t: 'goto', text: 'Take the servers to the lighthouse at the end of the jetty.', pos: () => City.places.pier, r: 7, vehicle: true, stop: true, needTarget: true },
      { t: 'say', who: 'Ivo', line: 'They\'re still blinking. You\'re a beautiful human being.', dur: 5 },
    ],
    check: m => {
      if (m.target && m.target.dead) return 'The van went up in smoke.';
      if (m.cargo && m.target && m.target.health < 450) return 'The servers didn\'t survive the ride.';
      return null;
    },
  },
  {
    title: 'Scrap Metal', who: 'Juno', glyph: 'J', reward: 2500, giver: () => City.places.juno,
    steps: [
      { t: 'say', who: 'Juno', line: 'A rival crew parked their getaway car down at the docks for a job tonight. I\'d like it to be scrap by then.', dur: 7 },
      { t: 'fn', fn: m => {
        const v = Missions.missionCar('muscle', 12 * P + 40, 9 * P + 6.1, Math.PI / 2, '#1f2329');
        v.missionTough = 0.65; v.noBail = true; v.driver = 'npc';
        v.ai = { mode: 'idle', route: null, path: null, seg: 0, rev: 0, stuck: 0, off: 0, tx: v.x, tz: v.z };
        m.target = v;
      } },
      { t: 'destroyTarget', text: 'Wreck the black Brawler at the docks.' },
      { t: 'say', who: 'Juno', line: 'That\'s one less way out of town for them. Come see me when you\'re ready for the big one.', dur: 6 },
    ],
  },
  {
    title: 'Last Call', who: 'Juno', glyph: 'J', reward: 10000, giver: () => City.places.juno,
    steps: [
      { t: 'say', who: 'Juno', line: 'One last job and we both leave this town richer. Bring a fast car and pick me up out front.', dur: 7 },
      { t: 'fn', fn: m => { const pl = City.places.juno; m.juno = Missions.missionPed(pl.x + 3, pl.z, '#7a2a5a'); } },
      { t: 'pickup', text: 'Pick up Juno outside the hotel.', ped: 'juno' },
      { t: 'say', who: 'Juno', line: 'The jewelers in the Old Quarter. Park out front and keep the engine running.', dur: 6 },
      { t: 'goto', text: 'Drive Juno to the jewelers in the Old Quarter.', pos: () => City.places.jewel, r: 7, vehicle: true, stop: true },
      { t: 'fn', fn: m => { const v = Player.vehicle; const p = Missions.missionPed(v.x + Math.cos(v.h) * 2.2, v.z - Math.sin(v.h) * 2.2, '#7a2a5a'); p.state = 'goto'; p.target = { x: City.places.jewel.x + 4, z: City.places.jewel.z, then: 'remove' }; } },
      { t: 'wait', text: 'Wait outside while Juno works.', time: 14, pos: () => City.places.jewel, r: 9 },
      { t: 'fn', fn: m => {
        Audio.alarm(City.places.jewel.x, City.places.jewel.z);
        Police.setHeat(4);
        m.juno = Missions.missionPed(City.places.jewel.x + 4, City.places.jewel.z, '#7a2a5a');
        m.juno.state = 'wait';
        HUD.say('Juno', 'Go, go, go! The alarm was louder than they said!', 4);
      } },
      { t: 'pickup', text: 'Let Juno back in.', ped: 'juno', quick: true },
      { t: 'say', who: 'Juno', line: 'The boat is waiting at the end of the jetty. Lose these clowns first.', dur: 6 },
      { t: 'loseHeat', text: 'Lose the cops.' },
      { t: 'goto', text: 'Get Juno to the boat at the end of the jetty.', pos: () => City.places.pier, r: 7, vehicle: true, stop: true },
      { t: 'say', who: 'Juno', line: 'Your share is in the glovebox. If this city ever gets boring, you know where the water is.', dur: 7 },
    ],
    finale: true,
  },
];

const Missions = {
  active: null, job: null, blipsCache: [],
  init() {
    Markers.init();
    Tapes.init();
    this.refreshGivers();
  },
  missionCar(type, x, z, h, color) {
    for (const o of [...Vehicles.list]) if (!o.isPlayer && d2(o.x, o.z, x, z) < 36) o.remove();
    const v = Vehicles.spawn(type, x, z, h, { parked: true, color });
    v.missionCar = true;
    return v;
  },
  missionPed(x, z, shirt) {
    const p = Peds.spawnAt(x, z, { state: 'wait', tag: 'mission', look: { shirt, arms: '#c68c62', pants: '#1f2329', skin: '#a8714a', hair: '#1b1612' } });
    return p;
  },
  // ----- givers & side-job markers -----
  refreshGivers() {
    Markers.clearPrefix('giver');
    Markers.clearPrefix('side');
    Markers.clearPrefix('garage');
    if (this.active) {
      if (Save.d.story >= 1) { const g = City.places.garage; Markers.add('garage-shop', g.x + 12, g.z - 2, 0x7be093, 2.2, 2.2); Markers.add('garage-export', g.x - 12, g.z + 4, 0x7be093, 4.5, 2.2); }
      return;
    }
    const st = Save.d.story;
    const def = STORY[st];
    if (def && def.giver) { const g = def.giver(); Markers.add('giver', g.x, g.z, 0xffb547, 2.2, 2.6); }
    if (st >= 1) {
      const g = City.places.garage;
      Markers.add('garage-shop', g.x + 12, g.z - 2, 0x7be093, 2.2, 2.2);
      Markers.add('garage-export', g.x - 12, g.z + 4, 0x7be093, 4.5, 2.2);
    }
    // the opening job has no marker: if it was interrupted, Dee simply calls again
    if (st === 0 && !this.active && Game.started && !this.autoT) {
      this.autoT = setTimeout(() => { this.autoT = null; if (!this.active && !this.job && Save.d.story === 0 && !Game.over && Game.state !== 'title') this.startStory(0); }, 3000);
    }
    if (this.job) return;
    Markers.add('side-courier', City.places.courier.x, City.places.courier.z, 0x5b8cff, 2, 2.2);
    for (const r of City.races) { const n = r.nodes[0]; Markers.add('side-race-' + r.id, n[0] * P + 3.2, n[1] * P + 3.2, 0x5b8cff, 4, 2.2); }
  },
  blips() {
    const b = [];
    const st = Save.d.story;
    if (!this.active && STORY[st] && STORY[st].giver) { const g = STORY[st].giver(); b.push({ x: g.x, z: g.z, glyph: STORY[st].glyph, color: '#ffb547', big: true }); }
    if (!this.active && !this.job) {
      b.push({ x: City.places.courier.x, z: City.places.courier.z, glyph: 'C', color: '#5b8cff' });
      for (const r of City.races) b.push({ x: r.nodes[0][0] * P, z: r.nodes[0][1] * P, glyph: 'R', color: '#5b8cff' });
    }
    if (st >= 1) { const g = City.places.garage; b.push({ x: g.x + 12, z: g.z - 2, glyph: '$', color: '#7be093' }); }
    b.push({ x: City.places.taxi.x, z: City.places.taxi.z, glyph: 'T', color: '#f2c12e', small: true });
    const obj = this.objective();
    if (obj) b.push({ x: obj.x, z: obj.z, glyph: '', color: '#ffb547', target: true });
    const m = this.active || this.job;
    if (m && m.target && !m.target.dead && !m.target.isPlayer && !m.hideTarget) b.push({ x: m.target.x, z: m.target.z, glyph: '', color: '#ff5a4f', target: true, car: true });
    return b;
  },
  objective() {
    const m = this.active || this.job;
    if (!m) return Game.waypoint;
    if (m.obj) return m.obj;
    return Game.waypoint;
  },
  // ----- the step engine -----
  startStory(i) {
    const def = STORY[i];
    if (!def) return;
    this.endJob(true);
    this.active = { def, story: i, step: -1, t: 0, obj: null, deadline: null };
    Markers.clearPrefix('giver'); Markers.clearPrefix('side');
    this.refreshGivers();
    HUD.mission(def.title, '');
    Audio.missionStart();
    this.nextStep(this.active);
  },
  nextStep(m) {
    m.step++;
    m.obj = null;
    Markers.remove('obj');
    const s = m.def.steps[m.step];
    if (!s) { this.pass(m); return; }
    m.s = s; m.st = {};
    if (s.text) HUD.mission(m.def.title, s.text);
    this.beginStep(m, s);
  },
  beginStep(m, s) {
    switch (s.t) {
      case 'say': HUD.say(s.who, s.line, s.dur || 5); break;
      case 'fn': s.fn(m); break;
      case 'goto': { const p = s.pos(m); m.obj = { x: p.x, z: p.z }; Markers.add('obj', p.x, p.z, 0xffb547, s.r * 0.7, 3); break; }
      case 'wait': { const p = s.pos(m); m.obj = { x: p.x, z: p.z }; m.st.left = s.time; Markers.add('obj', p.x, p.z, 0xffb547, s.r * 0.6, 2.5); break; }
    }
  },
  runStep(m, s, dt) {
    switch (s.t) {
      case 'say': case 'fn': return 'done';
      case 'enterAny': return Player.vehicle ? 'done' : null;
      case 'enterTarget': {
        if (!m.target || m.target.dead) return 'fail:The car was wrecked.';
        m.obj = { x: m.target.x, z: m.target.z };
        if (Player.vehicle === m.target) { if (s.onEnter) s.onEnter(m); return 'done'; }
        return null;
      }
      case 'loseHeat': m.obj = null; return Police.heatLevel === 0 ? 'done' : null;
      case 'goto': {
        const p = s.pos(m);
        m.obj = { x: p.x, z: p.z };
        const v = Player.vehicle;
        let txt = s.text;
        if (s.needTarget && v !== m.target) { txt = 'Get back in the ' + m.target.t.name + '.'; m.obj = { x: m.target.x, z: m.target.z }; }
        else if (s.vehicle && !v) txt = 'Get a vehicle.';
        HUD.objective(txt);
        if (s.needTarget && v !== m.target) return null;
        if (s.vehicle && !v) return null;
        if (d2(Player.x, Player.z, p.x, p.z) < s.r * s.r && (!s.stop || Player.speed < 3)) return 'done';
        return null;
      }
      case 'wait': {
        const p = s.pos(m);
        const inside = d2(Player.x, Player.z, p.x, p.z) < s.r * s.r && Player.vehicle;
        if (inside) m.st.left -= dt;
        HUD.objective(inside ? s.text : 'Get back to the jewelers.');
        HUD.progress(1 - m.st.left / s.time);
        if (m.st.left <= 0) { HUD.progress(null); return 'done'; }
        return null;
      }
      case 'pickup': {
        const ped = m[s.ped];
        if (!ped || ped.removed) return 'done';
        m.obj = { x: ped.x, z: ped.z };
        const v = Player.vehicle;
        if (!v) { HUD.objective('Get a car first.'); return null; }
        HUD.objective(s.text);
        if (ped.state === 'wait' && d2(v.x, v.z, ped.x, ped.z) < (s.quick ? 14 : 9) ** 2 && v.speed < 2.5) {
          ped.state = 'goto';
          ped.target = { x: v.x, z: v.z, then: 'remove', run: true };
        }
        if (ped.state === 'goto' && ped.target && ped.target.then === 'remove') { ped.target.x = v.x; ped.target.z = v.z; if (d2(ped.x, ped.z, v.x, v.z) < (v.radius + 0.7) ** 2) { ped.remove(); Audio.thud(v.x, v.z); return 'done'; } }
        return null;
      }
      case 'destroyTarget': {
        const t = m.target;
        if (!t) return 'done';
        if (t.dead) return 'done';
        if (t.ai && t.ai.mode === 'idle' && d2(Player.x, Player.z, t.x, t.z) < 50 * 50) {
          t.ai.mode = 'flee'; t.asleep = false;
          const n = nearestNode(t.x, t.z), nb = nodeNeighbors(n[0], n[1])[0];
          t.ai.route = [n, nb]; t.ai.path = buildLanePath([n, nb], 0); t.ai.seg = 0;
          HUD.say('Juno', 'He spotted you. Don\'t let him get away.', 4);
        }
        m.obj = { x: t.x, z: t.z };
        return null;
      }
    }
    return 'done';
  },
  pass(m) {
    const def = m.def;
    Markers.remove('obj');
    this.active = null;
    HUD.mission(null);
    HUD.progress(null);
    Game.addCash(def.reward);
    Save.d.story = Math.max(Save.d.story, m.story + 1);
    Save.write();
    if (def.finale) {
      Game.finale();
    } else {
      HUD.big('Job done', '+' + fmtMoney(def.reward), 'good');
      Audio.pass();
    }
    if (m.target && !m.target.removed && !m.target.isPlayer) { m.target.missionCar = false; }
    setTimeout(() => this.refreshGivers(), 1500);
  },
  fail(m, reason) {
    Markers.remove('obj');
    this.active = null;
    HUD.mission(null); HUD.progress(null);
    HUD.big('Job failed', reason, 'bad');
    Audio.fail();
    if (m.target && !m.target.removed && !m.target.isPlayer) { m.target.missionCar = false; m.target.missionTough = 0; }
    for (const p of [...Peds.list]) if (p.tag === 'mission') p.remove();
    setTimeout(() => this.refreshGivers(), 2500);
  },
  abortAll(reason) {
    if (this.active) this.fail(this.active, reason);
    this.endJob(false, reason);
  },
  // ----- side jobs -----
  startJob(kind, extra) {
    if (this.active || this.job) return;
    Markers.clearPrefix('giver'); Markers.clearPrefix('side');
    this.job = Object.assign({ kind, t: 0, obj: null, n: 0, earned: 0 }, extra || {});
    const j = this.job;
    if (kind === 'taxi') { HUD.mission('Taxi', ''); this.newFare(j); HUD.toast('Fares on. Press T to stop.'); }
    if (kind === 'courier') { HUD.mission('Bayline Couriers', ''); this.newDrop(j); }
    if (kind === 'race') this.startRace(j);
    Audio.missionStart();
  },
  endJob(silent, reason) {
    const j = this.job;
    if (!j) return;
    this.job = null;
    Markers.clearPrefix('job');
    HUD.mission(null); HUD.progress(null); HUD.timer(null);
    if (j.fare && !j.fare.removed) { j.fare.tag = null; j.fare.attachToRing(); }
    if (!silent && reason) HUD.toast(reason);
    if (j.kind === 'race') Game.holdControls = false;
    setTimeout(() => this.refreshGivers(), 800);
  },
  ringPointAround(x, z, rmin, rmax) {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * TAU, r = rand(rmin, rmax);
      const b = blockAt(x + Math.cos(a) * r, z + Math.sin(a) * r);
      if (!b || b.d === 'G') continue;
      const s = Math.random() * b.per;
      ringPos(b, s, _rp);
      return { x: _rp.x, z: _rp.z, b, s };
    }
    return { x: City.places.safehouse.x, z: City.places.safehouse.z };
  },
  newFare(j) {
    const p = this.ringPointAround(Player.x, Player.z, 110, 260);
    j.fare = Peds.spawnAt(p.x, p.z, { state: 'wait', tag: 'fare' });
    j.stage = 'pickup';
    j.obj = { x: p.x, z: p.z };
    HUD.objective('Pick up the passenger.');
    HUD.timer(null);
  },
  newDrop(j) {
    const p = this.ringPointAround(Player.x, Player.z, 250, 620);
    const dist = Math.abs(p.x - Player.x) + Math.abs(p.z - Player.z);
    j.obj = { x: p.x, z: p.z };
    j.left = dist / 13 + 18;
    j.n++;
    Markers.add('job-drop', p.x, p.z, 0x5b8cff, 3, 3);
    HUD.objective(`Deliver package ${j.n} of 3.`);
  },
  startRace(j) {
    const r = j.race;
    j.cps = r.nodes.map(n => ({ x: n[0] * P, z: n[1] * P }));
    let len = 0;
    for (let i = 1; i < r.nodes.length; i++) len += (Math.abs(r.nodes[i][0] - r.nodes[i - 1][0]) + Math.abs(r.nodes[i][1] - r.nodes[i - 1][1])) * P;
    j.gold = Math.round(len / 31); j.silver = Math.round(len / 26); j.bronze = Math.round(len / 21);
    j.idx = 1; j.clock = 0; j.countdown = 3.2;
    Game.holdControls = true;
    HUD.mission(r.name, `Gold ${j.gold}s · Silver ${j.silver}s · Bronze ${j.bronze}s`);
    this.showCheckpoints(j);
  },
  showCheckpoints(j) {
    Markers.clearPrefix('job-cp');
    const a = j.cps[j.idx], b = j.cps[j.idx + 1];
    if (a) Markers.add('job-cp', a.x, a.z, 0xffb547, 8, 5);
    if (b) Markers.add('job-cp2', b.x, b.z, 0x5b8cff, 5, 3);
    j.obj = a ? { x: a.x, z: a.z } : null;
  },
  updateJob(dt) {
    const j = this.job;
    if (!j) return;
    j.t += dt;
    const v = Player.vehicle;
    if (j.kind === 'taxi') {
      if (!v || !v.t.taxi) { j.away = (j.away || 0) + dt; HUD.objective('Get back in your cab.'); if (j.away > 9) { this.endJob(false, 'Fares stopped'); } return; }
      j.away = 0;
      if (v.dead) { this.endJob(false, 'Fares stopped'); return; }
      if (j.stage === 'pickup') {
        const f = j.fare;
        if (!f || f.removed || f.state === 'fly' || f.state === 'down') { HUD.toast('The passenger changed their mind'); this.newFare(j); return; }
        j.obj = { x: f.x, z: f.z };
        HUD.objective('Pick up the passenger.');
        if (f.state === 'wait' && d2(v.x, v.z, f.x, f.z) < 10 * 10 && v.speed < 2.5) { f.state = 'goto'; f.target = { x: v.x, z: v.z, then: 'remove', run: false }; }
        if (f.state === 'goto' && f.target) { f.target.x = v.x; f.target.z = v.z; if (d2(f.x, f.z, v.x, v.z) < (v.radius + 0.7) ** 2) {
          f.remove(); j.fare = null;
          const p = this.ringPointAround(v.x, v.z, 320, 850);
          j.dest = p; j.dist = Math.abs(p.x - v.x) + Math.abs(p.z - v.z);
          j.left = j.dist / 11.5 + 22; j.stage = 'ride'; j.obj = { x: p.x, z: p.z };
          Markers.add('job-drop', p.x, p.z, 0xf2c12e, 3.2, 3);
          HUD.say('Passenger', pick(['Take me across town, and step on it.', 'I have a meeting. Please hurry.', 'Nice cab. Is the meter running?', 'Just get me there in one piece.', 'Follow the river of lights, driver.']), 3.5);
        } }
      } else if (j.stage === 'ride') {
        j.left -= dt;
        HUD.timer(j.left);
        HUD.objective('Drive the passenger to the marker.');
        if (j.left <= 0) {
          HUD.toast('The passenger got out without paying');
          const p = Peds.spawnAt(v.x + Math.cos(v.h) * 2, v.z - Math.sin(v.h) * 2, {}); p.state = 'flee'; p.timer = 4; p.flee.x = v.x; p.flee.z = v.z;
          Markers.remove('job-drop'); j.streak = 0; this.newFare(j); return;
        }
        if (d2(v.x, v.z, j.dest.x, j.dest.z) < 8 * 8 && v.speed < 2.5) {
          Markers.remove('job-drop');
          j.streak = (j.streak || 0) + 1;
          const pay = Math.round((30 + j.dist * 0.16 + Math.max(0, j.left) * 1.5) * (1 + Math.min(0.5, (j.streak - 1) * 0.1)));
          Game.addCash(pay); j.earned += pay;
          Save.d.stats.fares++;
          HUD.toast(`Fare paid ${fmtMoney(pay)}${j.streak > 1 ? ` · streak ${j.streak}` : ''}`, 'money');
          Audio.cash();
          const p = Peds.spawnAt(v.x + Math.cos(v.h) * 2.2, v.z - Math.sin(v.h) * 2.2, {});
          p.attachToRing();
          HUD.timer(null);
          this.newFare(j);
        }
      }
      return;
    }
    if (j.kind === 'courier') {
      j.left -= dt;
      HUD.timer(j.left);
      if (j.left <= 0) { this.endJob(false, 'Late delivery. The courier job ended.'); return; }
      if (d2(Player.x, Player.z, j.obj.x, j.obj.z) < (v ? 7 : 3) ** 2 && Player.speed < 4) {
        const pay = [120, 160, 220][j.n - 1] || 150;
        Game.addCash(pay); j.earned += pay; Audio.cash();
        HUD.toast(`Delivered ${fmtMoney(pay)}`, 'money');
        Markers.remove('job-drop');
        if (j.n >= 3) { Game.addCash(200); HUD.big('Route complete', `+${fmtMoney(j.earned + 200)} total`, 'good'); this.endJob(true); }
        else this.newDrop(j);
      }
      return;
    }
    if (j.kind === 'race') {
      if (!v || v.dead) { j.away = (j.away || 0) + dt; if (j.away > 4) { this.endJob(false, 'Race abandoned'); } return; }
      j.away = 0;
      if (j.countdown > 0) {
        const before = Math.ceil(j.countdown);
        j.countdown -= dt;
        const now = Math.ceil(j.countdown);
        if (now !== before && now > 0) { HUD.big(String(now), '', 'good'); Audio.beep(false); }
        if (j.countdown <= 0) { HUD.big('Go', '', 'good'); Audio.beep(true); Game.holdControls = false; }
        return;
      }
      j.clock += dt;
      HUD.timer(j.clock, true);
      const cp = j.cps[j.idx];
      if (d2(v.x, v.z, cp.x, cp.z) < 10 * 10) {
        Audio.beep(false);
        j.idx++;
        if (j.idx >= j.cps.length) { this.finishRace(j); return; }
        this.showCheckpoints(j);
      }
    }
  },
  finishRace(j) {
    const t = j.clock, id = j.race.id;
    const medal = t <= j.gold ? 3 : t <= j.silver ? 2 : t <= j.bronze ? 1 : 0;
    const prev = Save.d.races[id] || { medal: 0, best: null };
    const full = [0, 500, 900, 1500][medal];
    const pay = medal > prev.medal ? full : Math.round(full * 0.2);
    Save.d.races[id] = { medal: Math.max(prev.medal, medal), best: prev.best ? Math.min(prev.best, t) : t };
    if (pay) Game.addCash(pay);
    Save.write();
    const name = ['No medal', 'Bronze', 'Silver', 'Gold'][medal];
    HUD.big(name, `${t.toFixed(1)} s${pay ? ' · +' + fmtMoney(pay) : ''}`, medal ? 'good' : 'bad');
    medal ? Audio.pass() : Audio.fail();
    this.endJob(true);
  },
  openShop() { HUD.openShop(); },
  // ----- per-frame -----
  update(dt) {
    Markers.update(dt);
    Tapes.update(dt);
    const m = this.active;
    if (m) {
      const s = m.s;
      if (m.deadline != null) {
        m.deadline -= dt;
        HUD.timer(m.deadline);
        if (m.deadline <= 0) { this.fail(m, 'Out of time.'); HUD.timer(null); return; }
      }
      if (m.cargo && m.target) HUD.progress(clamp((m.target.health - 450) / 550, 0, 1), 'cargo');
      const reason = m.def.check ? m.def.check(m) : null;
      if (reason) { HUD.timer(null); this.fail(m, reason); return; }
      const r = this.runStep(m, s, dt);
      if (r === 'done') {
        if (s.t === 'goto' || s.t === 'wait') { Markers.remove('obj'); }
        if (m.deadline != null && s.t === 'goto') { m.deadline = null; HUD.timer(null); }
        this.nextStep(m);
      } else if (r && r.startsWith('fail:')) { this.fail(m, r.slice(5)); }
      if (m.obj && Markers.list.has('obj')) Markers.move('obj', m.obj.x, m.obj.z);
      this.garageChecks();
      return;
    }
    if (this.job) { this.updateJob(dt); return; }
    this.garageChecks();
    // starting things
    const px = Player.x, pz = Player.z, v = Player.vehicle;
    const st = Save.d.story;
    const def = STORY[st];
    if (def && def.giver) {
      const g = def.giver();
      if (d2(px, pz, g.x, g.z) < (v ? 6 : 2.6) ** 2 && Player.speed < 3) this.startStory(st);
    }
    if (d2(px, pz, City.places.courier.x, City.places.courier.z) < (v ? 6 : 2.4) ** 2 && Player.speed < 3) this.startJob('courier');
    for (const r of City.races) {
      const n = r.nodes[0];
      if (v && d2(px, pz, n[0] * P + 3.2, n[1] * P + 3.2) < 6 * 6 && v.speed < 3) this.startJob('race', { race: r });
    }
  },
  garageChecks() {
    if (Save.d.story < 1) return;
    const px = Player.x, pz = Player.z, v = Player.vehicle;
    {
      const g = City.places.garage;
      if (d2(px, pz, g.x + 12, g.z - 2) < (v ? 5 : 2.4) ** 2 && Player.speed < 2.5) { if (!HUD.shopOpen && !this.shopLatch) { this.shopLatch = true; this.openShop(); } }
      else this.shopLatch = false;
      if (v && d2(px, pz, g.x - 12, g.z + 4) < 5.5 * 5.5 && v.speed < 2.5) {
        if (v.missionCar) { if (!this.exportNag) { this.exportNag = true; HUD.toast('Dee won\'t buy a car that\'s part of a job'); setTimeout(() => { this.exportNag = false; }, 6000); } }
        else if (v.type === Save.d.exportWanted && !v.dead) {
          const base = { compact: 400, sedan: 600, taxi: 550, muscle: 1100, sports: 1600, van: 700, pickup: 800 }[v.type] || 500;
          const pay = Math.round(base * clamp(v.health / 1000, 0.25, 1));
          Game.exitVehicle(true);
          v.remove();
          Game.addCash(pay); Audio.cash();
          Save.d.exports++;
          const opts = ['compact', 'sedan', 'taxi', 'muscle', 'sports', 'van', 'pickup'].filter(t => t !== Save.d.exportWanted);
          Save.d.exportWanted = pick(opts);
          Save.write();
          HUD.big('Export sold', `+${fmtMoney(pay)} · Dee wants a ${VTYPES[Save.d.exportWanted].name} next`, 'good');
        } else if (!this.exportNag) { this.exportNag = true; HUD.toast(`Dee is buying a ${VTYPES[Save.d.exportWanted].name} right now`); setTimeout(() => { this.exportNag = false; }, 6000); }
      }
    }
  },
  onLanded(v) {
    if (!v.launch) return;
    const air = v.airTime;
    const ramp = v.launch.ramp;
    const dist = Math.hypot(v.x - v.launch.x, v.z - v.launch.z);
    v.launch = null;
    if (!ramp || air < 0.8) return;
    if (!Save.d.jumps.includes(ramp.id)) {
      Save.d.jumps.push(ramp.id); Save.d.stats.jumps++;
      Game.addCash(300); Save.write();
      HUD.big('Stunt jump', `${Save.d.jumps.length} of ${City.ramps.length} · ${Math.round(dist)} m · +$300`, 'good');
      Audio.pass();
    } else HUD.toast(`Air time ${air.toFixed(1)} s · ${Math.round(dist)} m`);
  },
  onPedHurt(p) {
    const m = this.active;
    if (m && (p === m.juno)) this.fail(m, 'Juno got hurt.');
    const j = this.job;
    if (j && p === j.fare) { j.fare = null; }
  },
};
