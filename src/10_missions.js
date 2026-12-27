// ============================================================
// Markers, story missions, side jobs, stunt jumps, cassettes
// ============================================================
function markerY(x, z) { const g = groundHeight(x, z), w = waterSurfaceAt(x, z); return w > -50 && w > g ? w : g; }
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
    // (V170: out on the water, on its surface, not down on the bottom)
    g.position.set(x, markerY(x, z), z);
    g.renderOrder = 7;
    scene.add(g);
    this.list.set(id, { g, x, z, r, base: h });
    return g;
  },
  move(id, x, z) { const m = this.list.get(id); if (m) { m.g.position.set(x, markerY(x, z), z); m.x = x; m.z = z; } },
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

// crews that turn up in the story, by how they dress
const CREWS = {
  rust: { shirt: '#6b3a2a', pants: '#2f2f35', arms: '#6b3a2a' },     // the Rust Line, Ironworks shakedown crew
  tide: { shirt: '#1f3f5a', pants: '#1f2329', arms: '#1f3f5a' },     // the Tidewater boys from the docks
  guard: { shirt: '#5b5f66', pants: '#2a2f3a', shoes: '#111214', arms: '#5b5f66' }, // armored van guards
  bank: { shirt: '#2f2f35', pants: '#1f2329', shoes: '#111214', arms: '#2f2f35' },  // Harbor Exchange security
};
// (and what they wear on their wrists and round their necks: the Rust Line in silver and steel, the Tidewater boys in gold)
const CREW_BLING = { rust: { chain: 2, chainMetal: 3, watch: 2, watchMetal: 4, strap: 0 }, tide: { chain: 3, chainMetal: 0, pendant: 0, watch: 1, watchMetal: 5, strap: 3, ears: 1, earMetal: 0 } };
const crewLook = (c, extra) => Object.assign(fillLook(Object.assign({}, CREWS[c] || {}, extra || {})), CREW_BLING[c] || {});
const ivoLook = () => fillLook({ shirt: '#3d5a3a', arms: '#3d5a3a', pants: '#3a3f47', skin: '#e0ac83', hair: '#6b6b6b', fem: false, style: 0, beard: true, shoes: '#5a5f66', height: 1.02, build: 1.08 });

const STORY = [
  {
    title: 'Test Drive', who: 'Dee', glyph: 'D', reward: 250, auto: true,
    medals: [['Under 1:30', m => m.time < 90], ['Hardly a scratch on the car', m => m.stats.carDmg < 120]],
    steps: [
      { t: 'say', who: 'Dee', line: 'Heard you can drive. I run Marlow Motors out in the Ironworks. Bring me a car and we can talk work.', dur: 7 },
      { t: 'enterAny', text: 'Get a car. Walk up to one and press F.' },
      { t: 'goto', text: 'Drive to Marlow Motors in the Ironworks.', pos: () => City.places.garage, r: 6, vehicle: true, stop: true },
      { t: 'say', who: 'Dee', line: 'Runs smooth enough. That\'s gas money. Come back when you want real work.', dur: 6 },
    ],
  },
  {
    title: 'Repo Job', who: 'Dee', glyph: 'D', reward: 1200, giver: () => ({ x: City.places.garage.x, z: City.places.garage.z - 5 }),
    medals: [['Under 4:00', m => m.time < 240], ['The Vespra at 90% or better', m => m.stats.targetMin >= 900]],
    steps: [
      { t: 'say', who: 'Dee', line: 'A guy in Northridge drove off in a Lucerna Vespra without paying for the work. Go get it, and try not to scratch it.', dur: 7 },
      { t: 'fn', fn: m => {
        const spots = City.parking.filter(p => p.kind === 'drive' && p.x > 700 && p.z < 230);
        const s = spots.length ? spots[0] : { x: 10 * P + 40, z: 1 * P + 30, h: 0 };
        if (s.car && s.car !== 'skip' && !s.car.isPlayer) s.car.remove();
        s.car = 'skip';
        m.target = Missions.missionCar('super', s.x, s.z, s.h, '#b0161a');
      } },
      { t: 'enterTarget', cp: true, text: 'Take the red Vespra from a driveway in Northridge.', onEnter: () => { Audio.alarm(Player.x, Player.z); Police.setHeat(2); HUD.say('Dee', 'That alarm will bring company. Lose them before you come here.', 6); } },
      { t: 'loseHeat', text: 'Lose the cops.' },
      { t: 'goto', text: 'Bring the Vespra to Marlow Motors.', pos: () => City.places.garage, r: 6, vehicle: true, stop: true, needTarget: true },
      { t: 'fn', fn: m => { Game.exitVehicle(true); m.target.remove(); } },
      { t: 'say', who: 'Dee', line: 'Not a scratch. Well, almost. Here\'s your cut.', dur: 5 },
    ],
    check: m => (m.target && m.target.dead ? 'The Vespra got wrecked.' : null),
  },
  {
    title: 'Fragile Cargo', who: 'Ivo', glyph: 'I', reward: 1800, giver: () => City.places.ivo,
    medals: [['Servers 80% intact', m => m.stats.targetMin >= 890], ['Under 1:40', m => m.time < 100]],
    steps: [
      { t: 'say', who: 'Ivo', line: 'Four servers, one van, the lighthouse before my client wakes up. Bumps break things. Breaking things breaks me.', dur: 7 },
      { t: 'fn', fn: m => { m.target = Missions.missionCar('van', 10 * P + 40, 2 * P + 6.1, Math.PI / 2, '#2b4a6b'); } },
      { t: 'enterTarget', cp: true, text: 'Get in Ivo\'s van.' },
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
    title: 'House Rules', who: 'Dee', glyph: 'D', reward: 1500, giver: () => ({ x: City.places.garage.x, z: City.places.garage.z - 5 }),
    medals: [['Accuracy 50%', m => m.stats.acc() >= 0.5], ['Lose less than 40 health and armor', m => m.stats.hurt < 40]],
    steps: [
      { t: 'say', who: 'Dee', line: 'The Rust Line has been leaning on Hollis at the tire shop. Hollis is family. Take this, and go make them stop.', dur: 7 },
      { t: 'fn', fn: m => { Arsenal.give('pistol', 48); Arsenal.select('pistol'); Player.armor = 100; HUD.hint('guns', Player.gunHint()); HUD.toast('Dee gave you a pistol and a vest'); } },
      { t: 'goto', text: 'Go to Hollis Tires in the Ironworks.', pos: () => City.places.tireshop, r: 14 },
      { t: 'fn', fn: m => {
        const s = City.places.tireshop;
        m.hollis = Missions.missionPed(s.x - 6, s.z + 0.4, fillLook({ shirt: '#d4892a', arms: '#d4892a', pants: '#3a3f47', skin: '#8a5a3b', hair: '#6b6b6b', fem: false, style: 1, beard: true, height: 1.0, build: 1.12 }));
        m.hollis.state = 'wait'; m.hollis.crouched = true; m.hollis.maxHp = m.hollis.hp = 200;
        m.enemies = [
          Crews.enemy(s.x + 5, s.z + 0.2, { crew: 'rust', gun: 'pistol', h: -Math.PI / 2, dmg: 0.3, acc: 1.3 }),
          Crews.enemy(s.x + 9, s.z - 1.2, { crew: 'rust', gun: 'pistol', dmg: 0.3, acc: 1.3 }),
          Crews.enemy(s.x + 2, s.z + 1.0, { crew: 'rust', melee: true }),
        ];
        HUD.say('Hollis', 'Behind you! They\'re in the lot!', 3);
      } },
      { t: 'fight', cp: true, text: 'Take out the Rust Line crew.' },
      { t: 'fn', fn: m => {
        const s = City.places.tireshop;
        m.hunters = [Crews.carFrom('sedan', s.x, s.z, 140, 'rust', ['pistol', 'pistol'], '#5a3a2a')];
        HUD.say('Hollis', 'There\'s a car coming in hot. That\'s the rest of them.', 4);
      } },
      { t: 'fight', cp: true, text: 'More of them are pulling up. Deal with them.', hunters: true },
      { t: 'say', who: 'Hollis', line: 'Tell Dee I owe her. And Sal at Rook Outfitters sells ammo. Tell him Hollis sent you.', dur: 7 },
    ],
    check: m => (m.hollis && m.hollis.dead ? 'Hollis didn\'t make it.' : null),
  },
  {
    title: 'Scrap Metal', who: 'Juno', glyph: 'J', reward: 2500, giver: () => City.places.juno,
    medals: [['Under 3:00', m => m.time < 180], ['No police attention', m => m.stats.maxHeat === 0]],
    steps: [
      { t: 'say', who: 'Juno', line: 'The Tidewater crew parked their getaway car down at the docks for a job tonight. I\'d like it to be scrap by then. It\'s guarded.', dur: 7 },
      { t: 'fn', fn: m => {
        const x = 12 * P + 40, z = 9 * P + 6.1;
        const v = Missions.missionCar('muscle', x, z, Math.PI / 2, '#1f2329');
        v.missionTough = 0.65; v.noBail = true; v.driver = 'npc';
        v.ai = { mode: 'idle', route: null, path: null, seg: 0, rev: 0, stuck: 0, off: 0, tx: v.x, tz: v.z };
        m.target = v;
        m.enemies = [
          Crews.enemy(x - 6, z + 3.4, { crew: 'tide', gun: 'pistol', idle: true }),
          Crews.enemy(x + 5, z + 3.6, { crew: 'tide', gun: 'smg', idle: true }),
          Crews.enemy(x + 1, z - 3.6, { crew: 'tide', gun: 'pistol', idle: true }),
        ];
      } },
      { t: 'destroyTarget', cp: true, text: 'Wreck the black Brawler at the docks.' },
      { t: 'say', who: 'Juno', line: 'That\'s one less way out of town for them. They\'ll know it was us. Come see me.', dur: 6 },
    ],
  },
  {
    title: 'Return Fire', who: 'Juno', glyph: 'J', reward: 3500, giver: () => City.places.juno,
    medals: [['Accuracy 45%', m => m.stats.acc() >= 0.45], ['5 headshots', m => m.stats.heads >= 5]],
    steps: [
      { t: 'say', who: 'Juno', line: 'Tidewater figured out who scrapped their car. They\'re coming to the hotel. Take my brother\'s SMG and stand with me.', dur: 7 },
      { t: 'fn', fn: m => {
        Arsenal.give('smg', 120); Arsenal.select('smg');
        const pl = City.places.juno;
        m.juno = Missions.missionPed(pl.x + 3, pl.z + 0.5, '#7a2a5a');
        m.juno.maxHp = m.juno.hp = 260; m.juno.crouched = true;
      } },
      { t: 'defend', cp: true, text: 'Hold off the Tidewater crew', where: 'the hotel', pos: () => City.places.juno, r: 22, protect: 'juno', crew: 'tide',
        waves: [{ guns: ['pistol', 'pistol', 'smg'] }, { guns: ['pistol', 'shotgun'], car: 'pickup', carGuns: ['smg', 'pistol'] }, { guns: ['smg', 'shotgun', 'pistol', 'pistol'] }] },
      { t: 'say', who: 'Juno', line: 'They\'ll keep coming. Get a car. We\'re leaving.', dur: 4 },
      { t: 'pickup', text: 'Pick Juno up outside the hotel.', ped: 'juno', quick: true },
      { t: 'fn', fn: m => { m.hunters = [Crews.carFrom('muscle', Player.x, Player.z, 160, 'tide', ['pistol', 'smg']), Crews.carFrom('sedan', Player.x, Player.z, 190, 'tide', ['pistol', 'pistol'])]; HUD.say('Juno', 'Two cars on our tail. Lose them!', 4); } },
      { t: 'escape', cp: true, text: 'Lose the Tidewater cars.' },
      { t: 'goto', text: 'Take Juno to the safehouse.', pos: () => City.places.safehouse, r: 8, vehicle: true, stop: true },
      { t: 'fn', fn: m => { const v = Player.vehicle; if (v) { const look = v.clearPassenger() || Missions.junoLook(); Peds.fromCar(v, -1, look, 'walk', {}); } m.paxCar = null; } },
      { t: 'say', who: 'Juno', line: 'I owe you my life, which makes us partners. Ivo has an idea about the Harbor Exchange. Go hear him out.', dur: 7 },
    ],
  },
  {
    title: 'Eyes on the Vault', who: 'Ivo', glyph: 'I', reward: 2000, giver: () => City.places.ivo,
    medals: [['Never too close to the van', m => m.stats.close < 0.5], ['Under 5:00', m => m.time < 300]],
    steps: [
      { t: 'say', who: 'Ivo', line: 'Juno wants the Harbor Exchange. Before I agree to anything I want to know how money moves in and out of that building. Go look. Quietly.', dur: 8 },
      { t: 'goto', text: 'Go to the Harbor Exchange downtown.', pos: () => City.places.bank, r: 10 },
      { t: 'wait', foot: true, text: 'Watch the front doors.', time: 4, pos: () => City.places.bank, r: 4, away: 'Get back to the front of the bank.' },
      { t: 'wait', foot: true, text: 'Check out the loading bay on the side street.', time: 4, pos: () => City.places.bankBay, r: 4, away: 'Go back to the loading bay.' },
      { t: 'say', who: 'Ivo', line: 'An armored van is about to leave from that bay. Follow it, and don\'t get close.', dur: 6 },
      { t: 'fn', fn: m => {
        const b = City.places.bankBay;
        m.target = Missions.armoredVan([8, 6], nearestNode(City.places.depot.x, City.places.depot.z), 9.5);
        m.hideTarget = false;
      } },
      { t: 'follow', cp: true, text: 'Tail the armored van.', min: 16, max: 115 },
      { t: 'say', who: 'Ivo', line: 'The Bayline depot at the docks. They swap crews there and drive the vault codes back every night. That\'s our window.', dur: 8 },
      { t: 'fn', fn: m => { if (m.target && !m.target.removed && !m.target.isPlayer) { m.target.missionCar = false; m.target.ai = null; } } },
    ],
  },
  {
    title: 'Getaway Wheels', who: 'Dee', glyph: 'D', reward: 2500, giver: () => ({ x: City.places.garage.x, z: City.places.garage.z - 5 }),
    medals: [['Both cars at 85% or better', m => m.stats.targetMin >= 850], ['Under 6:00', m => m.time < 360]],
    steps: [
      { t: 'say', who: 'Dee', line: 'A job like Juno\'s needs clean wheels. A Vireo for speed, a Haulmark for the haul. I know where both sleep.', dur: 7 },
      { t: 'fn', fn: m => {
        const x = 7 * P + 40, z = 11 * P + 9.6;
        m.target = Missions.missionCar('sports', x, z + 3.2, Math.PI / 2, '#1f2329');
        m.enemies = [Crews.enemy(x - 5, z, { crew: 'tide', gun: 'pistol', idle: true }), Crews.enemy(x + 6, z + 0.5, { crew: 'tide', gun: 'shotgun', idle: true })];
      } },
      { t: 'enterTarget', cp: true, text: 'Steal the black Vireo in Sandline. It has minders.' },
      { t: 'goto', text: 'Take the Vireo to the lockup at the docks.', pos: () => City.places.lockup, r: 7, vehicle: true, stop: true, needTarget: true },
      { t: 'fn', fn: m => { Game.exitVehicle(true); m.target.handbrake = true; m.target.missionCar = true; m.target.locked = true; m.parked = m.target; } },
      { t: 'say', who: 'Dee', line: 'Now the van. There\'s a Haulmark at the Ironworks yard with the keys in it. The alarm on it is loud.', dur: 6 },
      { t: 'fn', fn: m => { m.target = Missions.missionCar('van', 1 * P + 40, 9 * P + 6.1, Math.PI / 2, '#5b5f66'); } },
      { t: 'enterTarget', cp: true, text: 'Take the grey Haulmark from the Ironworks.', onEnter: () => { Audio.alarm(Player.x, Player.z); Police.setHeat(2); } },
      { t: 'loseHeat', text: 'Lose the cops.' },
      { t: 'goto', text: 'Bring the Haulmark to the lockup.', pos: () => City.places.lockup, r: 8, vehicle: true, stop: true, needTarget: true },
      { t: 'fn', fn: m => { Game.exitVehicle(true); m.target.remove(); if (m.parked && !m.parked.removed) m.parked.remove(); } },
      { t: 'say', who: 'Dee', line: 'Both inside, doors shut. Juno has the rest of the plan.', dur: 5 },
    ],
    check: m => (m.target && m.target.dead ? 'The car got wrecked.' : null),
  },
  {
    title: 'Heavy Metal', who: 'Juno', glyph: 'J', reward: 5000, giver: () => City.places.juno,
    medals: [['Stop the van by taking out the driver', m => !!m.stats.drv], ['Accuracy 50%', m => m.stats.acc() >= 0.5]],
    steps: [
      { t: 'say', who: 'Juno', line: 'Tonight\'s armored van carries the vault codes and a crate of rifles for the guards. We take both before it reaches the bank.', dur: 8 },
      { t: 'fn', fn: m => {
        // the van leaves the depot for the bank
        const dep = City.places.depot;
        m.target = Missions.armoredVan(nearestNode(dep.x, dep.z), nearestNode(City.places.bank.x, City.places.bank.z), 10.5);
        m.target.gunner = { side: -1, gun: 'smg', aimW: 0, tx: 0, ty: 0, tz: 0, mag: 30, cool: 2, burst: 0, acc: 1.3, dmg: 0.3 };
        m.target.paxLook = crewLook('guard');
        HUD.toast('The van is on its way. Stop it before it reaches downtown.');
      } },
      { t: 'stopTarget', cp: true, text: 'Stop the armored van. Shoot out the driver or wreck the engine.' },
      { t: 'fn', fn: m => {
        const v = m.target;
        m.enemies = [];
        const guns = ['smg', 'shotgun', 'pistol'];
        if (!v.drvDead) { const p = Peds.fromCar(v, 1, v.drvLook || crewLook('guard'), 'gunfight', { tag: 'enemy', hide: true, hostile: true }); Crews.kit(p, 'pistol'); m.enemies.push(p); }
        if (v.paxLook && !v.paxDead) { const p = Peds.fromCar(v, -1, v.paxLook, 'gunfight', { tag: 'enemy', hostile: true }); Crews.kit(p, 'smg'); m.enemies.push(p); }
        const [rx, rz] = v.local(0.6, -v.t.L / 2 - 1.2);
        m.enemies.push(Crews.enemy(rx, rz, { crew: 'guard', gun: 'shotgun' }));
        v.gunner = null;
      } },
      { t: 'fight', cp: true, text: 'Deal with the guards.' },
      { t: 'collect', text: 'Grab the crate from the back of the van.', at: m => { const [x, z] = m.target.local(0, -m.target.t.L / 2 - 1.4); return { x, z }; }, label: 'Got the crate', give: () => { Arsenal.give('rifle', 120); HUD.toast('Rifles in the crate. You keep one.'); } },
      { t: 'fn', fn: m => { Police.setHeat(3); HUD.say('Juno', 'Somebody heard that. Lose the police and bring the crate home.', 5); } },
      { t: 'loseHeat', cp: true, text: 'Lose the cops.' },
      { t: 'goto', text: 'Bring the crate to Juno\'s hotel.', pos: () => City.places.juno, r: 8, stop: true },
      { t: 'say', who: 'Juno', line: 'Codes, rifles, a getaway car and a van. One more errand and we\'re ready.', dur: 6 },
    ],
  },
  {
    title: 'Window Shopping', who: 'Juno', glyph: 'J', reward: 4000, giver: () => City.places.juno,
    medals: [['Lose the cops in under 1:30', m => m.stats.loseT > 0 && m.stats.loseT < 90], ['Juno unhurt', m => !m.stats.paxHurt]],
    steps: [
      { t: 'say', who: 'Juno', line: 'The vault needs a drill bit that only the jewelers in the Old Quarter keep. Bring a fast car and pick me up out front.', dur: 7 },
      { t: 'fn', fn: m => { const pl = City.places.juno; m.juno = Missions.missionPed(pl.x + 3, pl.z, '#7a2a5a'); } },
      { t: 'pickup', cp: true, text: 'Pick up Juno outside the hotel.', ped: 'juno' },
      { t: 'say', who: 'Juno', line: 'The jewelers in the Old Quarter. Park out front and keep the engine running.', dur: 6 },
      { t: 'goto', text: 'Drive Juno to the jewelers in the Old Quarter.', pos: () => City.places.jewel, r: 7, vehicle: true, stop: true },
      { t: 'fn', fn: m => {
        const v = Player.vehicle; const look = v.clearPassenger() || Missions.junoLook();
        const p = Peds.fromCar(v, -1, look, 'goto', { tag: 'mission' });
        p.target = { x: City.places.jewel.x + 4, z: City.places.jewel.z, then: 'remove' };
        m.paxCar = null;
      } },
      { t: 'wait', text: 'Wait outside while Juno works.', time: 14, pos: () => City.places.jewel, r: 9, away: 'Get back to the jewelers.' },
      { t: 'fn', fn: m => {
        Audio.alarm(City.places.jewel.x, City.places.jewel.z);
        Police.setHeat(3);
        m.juno = Missions.missionPed(City.places.jewel.x + 4, City.places.jewel.z, '#7a2a5a');
        m.juno.state = 'wait'; m.juno.maxHp = m.juno.hp = 200;
        HUD.say('Juno', 'Go, go, go! The alarm was louder than they said!', 4);
      } },
      { t: 'pickup', cp: true, text: 'Let Juno back in.', ped: 'juno', quick: true },
      { t: 'say', who: 'Juno', line: 'Lose these clowns, then drop me at the hotel.', dur: 5 },
      { t: 'loseHeat', text: 'Lose the cops.' },
      { t: 'goto', text: 'Drop Juno at the hotel.', pos: () => City.places.juno, r: 8, vehicle: true, stop: true },
      { t: 'fn', fn: m => { const v = Player.vehicle; if (v) { const look = v.clearPassenger() || Missions.junoLook(); const p = Peds.fromCar(v, -1, look, 'goto', { tag: 'mission' }); p.target = { x: City.places.juno.x, z: City.places.juno.z + 6, then: 'remove' }; } m.paxCar = null; } },
      { t: 'say', who: 'Juno', line: 'That\'s everything. Next time we go to the Harbor Exchange, and nobody\'s window shopping.', dur: 6 },
    ],
  },
  {
    title: 'The Harbor Exchange', who: 'Juno', glyph: 'J', reward: 15000, giver: () => City.places.juno,
    medals: [['Accuracy 45%', m => m.stats.acc() >= 0.45], ['Lose less than 100 health and armor', m => m.stats.hurt < 100]],
    steps: [
      { t: 'say', who: 'Juno', line: 'Tonight. Ivo is in the alarm system and the codes are good until midnight. Get a car and pick me up.', dur: 7 },
      { t: 'fn', fn: m => { const pl = City.places.juno; m.juno = Missions.missionPed(pl.x + 3, pl.z, '#2f2f35'); if (Arsenal.ammo('grenade') < 2) Arsenal.give('grenade', 2); } },
      { t: 'pickup', cp: true, text: 'Pick up Juno outside the hotel.', ped: 'juno' },
      { t: 'goto', text: 'Drive to the Harbor Exchange.', pos: () => City.places.bank, r: 9, vehicle: true, stop: true },
      { t: 'fn', fn: m => {
        const v = Player.vehicle; const look = (v && v.clearPassenger()) || Missions.junoLook('#2f2f35');
        const b = City.places.bank;
        const p = v ? Peds.fromCar(v, -1, look, 'goto', { tag: 'mission' }) : Peds.spawnAt(b.x, b.z, { tag: 'mission', look });
        p.target = { x: b.x, z: b.z + 6, then: 'remove' };
        m.paxCar = null;
        HUD.say('Juno', 'Ninety seconds. Keep the street clear.', 4);
      } },
      { t: 'defend', cp: true, text: 'Hold the street while Juno opens the vault', where: 'the bank', pos: () => City.places.bank, r: 24, crew: 'bank', time: 90,
        waves: [{ guns: ['pistol', 'pistol', 'smg'] }, { guns: ['shotgun', 'pistol'], car: 'sedan', carGuns: ['smg', 'pistol'], heat: 3 }, { guns: ['rifle', 'smg', 'pistol'] }, { guns: ['rifle', 'shotgun', 'smg', 'pistol'], car: 'van', carGuns: ['rifle', 'smg'] }] },
      { t: 'fn', fn: m => {
        Audio.alarm(City.places.bank.x, City.places.bank.z);
        const b = City.places.bank;
        m.juno = Missions.missionPed(b.x, b.z + 0.5, '#2f2f35');
        m.juno.state = 'wait'; m.juno.maxHp = m.juno.hp = 260;
        Police.setHeat(4);
        HUD.say('Juno', 'Vault\'s empty, bags are full. Get me out of here!', 4);
      } },
      { t: 'pickup', cp: true, text: 'Get Juno in the car.', ped: 'juno', quick: true },
      { t: 'fn', fn: m => { m.hunters = [Crews.carFrom('interceptor', Player.x, Player.z, 170, 'bank', ['smg', 'rifle'], '#2f2f35'), Crews.carFrom('sedan', Player.x, Player.z, 200, 'bank', ['pistol', 'smg'], '#2f2f35')]; } },
      { t: 'escape', cp: true, text: 'Shake the bank\'s security cars.', heatToo: true },
      { t: 'loseHeat', text: 'Lose the police.' },
      { t: 'goto', text: 'Get Juno to the boat at the end of the jetty.', pos: () => City.places.pier, r: 7, vehicle: true, stop: true },
      { t: 'say', who: 'Juno', line: 'Your share is in the glovebox. If this city ever gets boring, you know where the water is.', dur: 7 },
    ],
    finale: true,
  },
];

// hostile crews on foot and in cars
const Crews = {
  kit(p, gun, o = {}) {
    p.hostile = true; p.aggro = 999; p.tough = true; p.maxHp = p.hp = o.hp || 85;
    if (gun) p.arm(gun, { acc: o.acc || 1.1, dmg: o.dmg || 0.4 });
    return p;
  },
  // a hostile on foot. idle: stands around until the player shows up
  enemy(x, z, o = {}) {
    const p = Peds.spawnAt(x, z, { look: crewLook(o.crew, o.look), hostile: true, tag: 'enemy', h: o.h || rand(0, TAU) });
    this.kit(p, o.melee ? null : (o.gun || 'pistol'), o);
    if (o.melee) { p.state = 'fight'; p.aggro = 999; }
    else p.state = 'gunfight';
    if (o.idle) { p.state = 'idle'; p.timer = 9999; p.guarding = { x, z }; }
    return p;
  },
  // a crew car that starts out of sight about `dist` metres away and hunts the player down
  carFrom(type, x, z, dist, crew, guns, color) {
    let best = null;
    for (let k = 0; k < 24 && !best; k++) {
      const a = Math.random() * TAU, n = nearestNode(x + Math.cos(a) * dist, z + Math.sin(a) * dist);
      if (!n) continue;
      const nx = n[0] * P, nz = n[1] * P;
      if (Math.hypot(nx - x, nz - z) < dist * 0.6) continue;
      let clear = true;
      for (const o of Vehicles.list) if (d2(o.x, o.z, nx, nz) < 10 * 10) { clear = false; break; }
      if (clear) best = [nx, nz];
    }
    if (!best) best = [x + dist, z];
    const v = Vehicles.spawn(type, best[0], best[1], Math.atan2(x - best[0], z - best[1]), { color });
    v.hunter = true; v.noBail = true; v.crewName = crew;
    v.ai = { mode: 'hunt', route: null, path: null, seg: 0, repath: 0, rev: 0, stuck: 0, off: 0, tx: v.x, tz: v.z, look: crewLook(crew), dropped: false };
    v.driver = 'npc';
    v.drvLook = v.ai.look;
    v.crew = guns.map(g => ({ gun: g, look: crewLook(crew) }));
    v.crew[0].look = v.drvLook;
    if (guns.length > 1) { v.paxLook = v.crew[1].look; v.gunner = { side: -1, gun: guns[1] === 'shotgun' ? 'pistol' : guns[1], aimW: 0, tx: 0, ty: 0, tz: 0, mag: 12, cool: rand(1, 2), burst: 0, acc: 1.25, dmg: 0.3 }; }
    v.drvHp = 70;
    return v;
  },
  // crews pile out once they've caught up with someone on foot
  update(dt) {
    for (const v of Vehicles.list) {
      if (!v.hunter || v.dead || v.removed || !v.ai || v.ai.mode !== 'hunt' || v.ai.dropped || v.drvDead) continue;
      const d = Math.hypot(Player.x - v.x, Player.z - v.z);
      const playerSlow = !Player.vehicle || Player.vehicle.speed < 2;
      if (d < 26 && v.speed < 2.5 && playerSlow) this.drop(v);
    }
  },
  drop(v, enemies) {
    v.ai.dropped = true;
    const out = [];
    v.crew.forEach((c, i) => {
      let p;
      if (i === 0) p = Peds.fromCar(v, 1, c.look, 'gunfight', { tag: 'enemy', hide: true, hostile: true });
      else if (i === 1 && v.paxLook && !v.paxDead) p = Peds.fromCar(v, -1, c.look, 'gunfight', { tag: 'enemy', hostile: true });
      else { const [x, z] = v.local((i % 2 ? -1 : 1) * (v.t.Wd / 2 + 0.6), -0.9); p = Peds.spawnAt(x, z, { look: c.look, hostile: true, tag: 'enemy', h: v.h }); p.state = 'gunfight'; }
      this.kit(p, c.gun);
      if (p.state !== 'leavecar') p.state = 'gunfight';
      out.push(p);
    });
    v.gunner = null;
    // (V179: a turf war's car: its crew join the wave)
    if (v.turfWar) v.dropOut = out;
    const m = Missions.active;
    if (m) (m.enemies || (m.enemies = [])).push(...out);
    return out;
  },
};
// hostiles still in the fight: alive, not knocked out cold, not long gone
const inFight = p => p && !p.removed && !p.dead && !(p.ko && p.rag) && p.hp > 0;

// shop and business signs on posts at the back of the sidewalk, facing the street
const Signs = {
  list: [],
  add(place, text, bg, fg, w = 3.6) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const draw = () => {
      const g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
      g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(9, 9, 494, 110);
      g.fillStyle = fg; g.font = '800 62px "Big Shoulders Display", Impact, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, 256, 68, 470);
    };
    draw();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    const face = new THREE.MeshBasicMaterial({ map: tex }), dark = new THREE.MeshLambertMaterial({ color: 0x23262b });
    const grp = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, w / 4, 0.1), [dark, dark, dark, dark, face, dark]);
    board.position.y = 3.05;
    const post = new THREE.CylinderGeometry(0.05, 0.05, 3.5, 6).translate(0, 1.75, 0);
    for (const sx of [-w * 0.42, w * 0.42]) { const m = new THREE.Mesh(post, dark); m.position.x = sx; grp.add(m); }
    grp.add(board);
    const f = place.face !== undefined ? place.face : place.h || 0;
    grp.position.set(place.x - Math.sin(f) * 1.5, groundHeight(place.x, place.z), place.z - Math.cos(f) * 1.5);
    grp.rotation.y = f;
    scene.add(grp);
    this.list.push({ draw, tex });
  },
  init() {
    const P0 = City.places;
    this.add(P0.gunshop, 'ROOK OUTFITTERS', '#1b1d22', '#ff7a45');
    this.add(P0.tireshop, 'HOLLIS TIRES', '#d4892a', '#1b1306');
    this.add(P0.bank, 'HARBOR EXCHANGE', '#14263f', '#e8d9a8', 4.2);
    this.add(P0.depot, 'BAYLINE SECURITY', '#3a3f47', '#f2efe6');
    this.add(P0.lockup, 'UNIT 9 STORAGE', '#2b4a6b', '#f2efe6');
    // repaint once the display font has arrived
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const sg of this.list) { sg.draw(); sg.tex.needsUpdate = true; } }).catch(() => {});
  },
};

const Missions = {
  active: null, job: null, blipsCache: [],
  init() {
    Markers.init();
    Tapes.init();
    Signs.init();
    this.refreshGivers();
  },
  missionCar(type, x, z, h, color) {
    for (const o of [...Vehicles.list]) if (!o.isPlayer && d2(o.x, o.z, x, z) < 36) o.remove();
    const v = Vehicles.spawn(type, x, z, h, { parked: true, color });
    v.missionCar = true;
    return v;
  },
  missionPed(x, z, look) {
    const p = Peds.spawnAt(x, z, { state: 'wait', tag: 'mission', look: typeof look === 'object' && look ? look : this.junoLook(look) });
    return p;
  },
  // the bank's armored van, driving a fixed route from one road node to another
  armoredVan(from, dest, cruise) {
    let route = gridRoute(from, dest);
    if (!route || route.length < 2) route = [from, nodeNeighbors(from[0], from[1])[0]];
    const path = buildLanePath(route, LANE);
    const a = path[0], b = path[1];
    const x = lerp(a.x, b.x, 0.3), z = lerp(a.z, b.z, 0.3), h = Math.atan2(b.x - a.x, b.z - a.z);
    for (const o of [...Vehicles.list]) if (!o.isPlayer && d2(o.x, o.z, x, z) < 14 * 14) o.remove();
    const v = Vehicles.spawn('van', x, z, h, { color: '#4a525c' });
    v.missionCar = true; v.missionTough = 0.3; v.noBail = true; v.armored = true;
    v.drvLook = crewLook('guard'); v.drvHp = 110;
    Traffic.makeRouteAI(v, route, cruise, v.drvLook);
    return v;
  },
  junoLook(shirt = '#7a2a5a') { return fillLook({ shirt, arms: '#a8714a', pants: '#1f2329', skin: '#a8714a', hair: '#1b1612', fem: true, style: 2, shoes: '#1b1b1d', height: 0.97, build: 0.98 }); },
  // ----- givers & side-job markers -----
  refreshGivers() {
    Markers.clearPrefix('giver');
    Markers.clearPrefix('side');
    Markers.clearPrefix('garage');
    if (this.active) {
      if (Save.d.story >= 1) { const g = City.places.garage; Markers.add('garage-shop', g.x + 12, g.z - 2, 0x7be093, 2.2, 2.2); Markers.add('garage-export', g.x - 12, g.z + 4, 0x7be093, 4.5, 2.2); }
      { const g = City.places.gunshop; Markers.add('side-arms', g.x, g.z, 0xff7a45, 1.8, 2.2); }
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
    { const g = City.places.gunshop; Markers.add('side-arms', g.x, g.z, 0xff7a45, 1.8, 2.2); }
    for (const r of City.races) { const n = r.nodes[0]; Markers.add('side-race-' + r.id, n[0] * P + 3.2, n[1] * P + 3.2, 0x5b8cff, 4, 2.2); }
  },
  blips() {
    const b = [];
    const st = Save.d.story;
    // (name and desc: what the big map says when you point at one)
    if (!this.active && STORY[st] && STORY[st].giver) { const g = STORY[st].giver(); b.push({ x: g.x, z: g.z, glyph: STORY[st].glyph, color: '#ffb547', big: true, name: STORY[st].title, desc: `Story job · ${STORY[st].who} has work for you` }); }
    if (!this.active && !this.job) {
      b.push({ x: City.places.courier.x, z: City.places.courier.z, glyph: 'C', color: '#5b8cff', name: 'Bayline Couriers', desc: 'Delivery runs against the clock' });
      for (const r of City.races) { const best = Save.d.races[r.id]; b.push({ x: r.nodes[0][0] * P, z: r.nodes[0][1] * P, glyph: 'R', color: '#5b8cff', name: r.name, desc: 'Street race' + (best && best.medal ? ` · best: ${['', 'bronze', 'silver', 'gold'][best.medal]}` : '') }); }
    }
    if (st >= 1) { const g = City.places.garage; b.push({ x: g.x + 12, z: g.z - 2, glyph: '$', color: '#7be093', name: 'Marlow Motors', desc: 'Repairs, upgrades, resprays' }); }
    b.push({ x: City.places.taxi.x, z: City.places.taxi.z, glyph: 'T', color: '#f2c12e', small: true, name: 'Taxi depot', desc: 'Take a cab, press T for fares' });
    b.push(...CityJobs.blips());
    b.push({ x: City.places.gunshop.x, z: City.places.gunshop.z, glyph: 'A', color: '#ff7a45', name: 'Rook Outfitters', desc: 'Guns, ammo, armor' });
    b.push({ x: PHQ.front.x, z: PHQ.front.z, glyph: '\u2605', color: '#5b8cff', small: true, name: 'Police HQ', desc: 'Where you end up when you\'re cuffed' });
    b.push({ x: -60, z: 560, glyph: '\u2691', color: '#8fbf6a', small: true, name: 'Fort Arroyo', desc: 'Army post: aircraft and armor, and guards' });
    const obj = this.objective(), m = this.active || this.job;
    if (obj) b.push({ x: obj.x, z: obj.z, glyph: '', color: '#ffb547', target: true, name: obj === Game.waypoint ? null : 'Objective', desc: m ? HUD.el.mObj.textContent : '' });
    if (m && m.target && !m.target.dead && !m.target.isPlayer && !m.hideTarget) b.push({ x: m.target.x, z: m.target.z, glyph: '', color: '#ff5a4f', target: true, car: true, name: 'Target' });
    b.push(...Events.blips());
    if (typeof Bounty !== 'undefined') b.push(...Bounty.blips());
    if (typeof Pelican !== 'undefined') b.push(...Pelican.blips());
    if (typeof Riders !== 'undefined') b.push(...Riders.blips());
    if (typeof Smuggle !== 'undefined') b.push(...Smuggle.blips());
    if (typeof Yacht !== 'undefined') b.push(...Yacht.blips());
    if (typeof Drift !== 'undefined') b.push(...Drift.blips());
    if (typeof Seaplane !== 'undefined') b.push(...Seaplane.blips());
    if (typeof Skyways !== 'undefined') b.push(...Skyways.blips());
    if (typeof Drags !== 'undefined') b.push(...Drags.blips());
    if (typeof Turf !== 'undefined') b.push(...Turf.blips());
    if (typeof Dive !== 'undefined') b.push(...Dive.blips());
    if (typeof Regatta !== 'undefined') b.push(...Regatta.blips());
    if (typeof Tennis !== 'undefined') b.push(...Tennis.blips());
    if (typeof Tags !== 'undefined') b.push(...Tags.blips());
    if (typeof GunClub !== 'undefined') b.push(...GunClub.blips());
    if (typeof Scooters !== 'undefined') b.push(...Scooters.blips());
    if (typeof Hitch !== 'undefined') b.push(...Hitch.blips());
    if (typeof SpeedTraps !== 'undefined') b.push(...SpeedTraps.blips());
    if (typeof IceCream !== 'undefined') b.push(...IceCream.blips());
    if (typeof FightNight !== 'undefined') b.push(...FightNight.blips());
    if (typeof Hopp !== 'undefined') b.push(...Hopp.blips());
    if (typeof Repo !== 'undefined') b.push(...Repo.blips());
    if (typeof RoadRage !== 'undefined') b.push(...RoadRage.blips());
    if (typeof MudPit !== 'undefined') b.push(...MudPit.blips());
    if (typeof Quads !== 'undefined') b.push(...Quads.blips());
    if (typeof Blimp !== 'undefined') b.push(...Blimp.blips());
    if (typeof Motels !== 'undefined') b.push(...Motels.blips());
    if (typeof Paps !== 'undefined') b.push(...Paps.blips());
    if (typeof Skate !== 'undefined') b.push(...Skate.blips());
    if (typeof Course !== 'undefined') b.push(...Course.blips());
    if (typeof Oddities !== 'undefined') b.push(...Oddities.blips());
    if (typeof Bayguard !== 'undefined') b.push(...Bayguard.blips());
    if (typeof Burglary !== 'undefined') b.push(...Burglary.blips());
    if (typeof Lowride !== 'undefined') b.push(...Lowride.blips());
    if (typeof WaterTaxi !== 'undefined') b.push(...WaterTaxi.blips());
    if (typeof Transit !== 'undefined') b.push(...Transit.blips());
    if (typeof Freight !== 'undefined') b.push(...Freight.blips());
    if (typeof Blaze !== 'undefined') b.push(...Blaze.blips());
    if (typeof Valet !== 'undefined') b.push(...Valet.blips());
    if (typeof Parade !== 'undefined') b.push(...Parade.blips());
    if (typeof Detect !== 'undefined') b.push(...Detect.blips());
    b.push(...Dating.blips());
    b.push(...People.blips());
    b.push(...Loot.blips());
    b.push(...Chop.blips());
    b.push(...Staff.blips());
    b.push(...Duo.blips());
    b.push(...JobPlan.blips());
    b.push(...Biz.blips());
    b.push(...Homes.blips());
    b.push(...Banks.blips());
    b.push(...Casino.blips());
    b.push(...Match.blips());
    b.push(...Fuel.blips());
    b.push(...Money.blips());
    b.push(...MetroRun.blips());
    b.push(...Garages.blips());
    b.push(...Dealer.blips());
    b.push(...Heist.blips());
    b.push(...Tow.blips());
    b.push(...DriveThru.blips());
    b.push(...StreetRace.blips());
    if (typeof Fest !== 'undefined') b.push(...Fest.blips());
    b.push(...Wear.blips());
    for (const M of City.markets) b.push({ x: M.doorX, z: M.vest.z1 + 2, cart: true, color: '#5fbf6a', name: 'Harbor Fresh', desc: 'Groceries, open six till eleven. Carts by the doors.' });
    if (typeof Cinema !== 'undefined' && CN.seats.length) b.push({ x: CN.places.front.x, z: CN.places.front.z, film: true, color: '#ff6a7a', name: 'The Meridian', desc: Cinema.blipText() });
    if (typeof Pier !== 'undefined' && PierArt.built) b.push(...Pier.blips());
    if (typeof Marina !== 'undefined' && MarinaArt.built) b.push(...Marina.blips());
    if (typeof Glades !== 'undefined') b.push(...Glades.blips());
    if (typeof Ridge !== 'undefined') b.push(...Ridge.blips());
    if (typeof Hotel !== 'undefined' && HT.blk) b.push({ x: HT.places.front.x, z: HT.places.front.z + 2, bed: true, color: '#f2a493', name: 'The Coral Crown', desc: 'A hotel on the beach boulevard: rooms with a balcony over the bay, the pool deck, The Coral Room bar.' });
    if (typeof Bowling !== 'undefined' && BW.lanes.length) b.push({ x: BW.places.front.x, z: BW.places.front.z + 2, pin: true, color: '#2af0e0', name: 'Orbit Bowl', desc: 'Bowling: twelve lanes, open nine in the morning till two at night. Cosmic bowling from nine.' });
    return b;
  },
  objective() {
    const m = this.active || this.job;
    if (!m) return Game.waypoint;
    if (m.obj) return m.obj;
    return Game.waypoint;
  },
  // ----- the step engine -----
  // opts.ff: fast-forward to this step (a checkpoint) without playing what comes before it
  // opts.replay: replaying a finished job from the pause menu (no pay, the story doesn't move)
  startStory(i, opts = {}) {
    const def = STORY[i];
    if (!def) return;
    this.endJob(true);
    const m = this.active = { def, story: i, step: -1, t: 0, obj: null, deadline: null, time: 0, ff: opts.ff || 0, replay: !!opts.replay, fails: opts.fails || 0, cp: null, skipped: !!opts.skipped, back: opts.back || null };
    // what the medals are judged on
    m.stats = { shots: 0, hits: 0, heads: 0, hurt: 0, carDmg: 0, targetMin: 1000, maxHeat: 0, close: 0, drv: false, loseT: 0, paxHurt: false, acc() { return this.shots ? this.hits / this.shots : 1; } };
    HUD.subQueue.length = 0; HUD.subT = 0; HUD.el.sub.hidden = true;
    Markers.clearPrefix('giver'); Markers.clearPrefix('side');
    this.refreshGivers();
    HUD.mission(def.title, '');
    if (!m.ff) Audio.missionStart();
    this.nextStep(m);
  },
  nextStep(m) {
    m.step++;
    m.obj = null;
    Markers.remove('obj');
    const s = m.def.steps[m.step];
    if (!s) { this.pass(m); return; }
    m.s = s; m.st = {};
    // fast-forwarding to a checkpoint: do each earlier step's work instantly
    if (m.step < m.ff) { this.ffStep(m, s); this.nextStep(m); return; }
    if (m.ff && m.step === m.ff) { this.cpPlace(m, s); m.ff = 0; if (this.retryLoad) { this.restoreLoadout(this.retryLoad); this.retryLoad = null; } }
    // a checkpoint: a retry comes back here, with the weapons and armor you had now
    if (s.cp) m.cp = { step: m.step, load: this.snapLoadout() };
    if (s.text) HUD.mission(m.def.title, s.text);
    this.beginStep(m, s);
  },
  // ----- checkpoints -----
  snapLoadout() { return { arms: JSON.parse(JSON.stringify(Save.d.arms)), mag: Object.assign({}, Arsenal.mag), cur: Arsenal.cur, armor: Player.armor }; },
  restoreLoadout(L) {
    Save.d.arms = JSON.parse(JSON.stringify(L.arms)); Arsenal.mag = Object.assign({}, L.mag);
    if (Arsenal.owned(L.cur)) { Arsenal.cur = L.cur; Player.onSwitch(); }
    Player.armor = L.armor;
  },
  // a free stretch of road near (cx, cz), facing along the road toward (fx, fz)
  roadSpot(cx, cz, rmin, rmax, fx, fz) {
    for (let k = 0; k < 60; k++) {
      const a = Math.random() * TAU, r = rand(rmin, rmax);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (!onRoad(x, z) || !pointFree(x, z, 2.6)) continue;
      if (Vehicles.list.some(o => !o.removed && d2(o.x, o.z, x, z) < 7 * 7)) continue;
      const alongZ = Math.abs(x - Math.round(x / P) * P) < HR;
      let h = alongZ ? 0 : Math.PI / 2;
      const tx = (fx === undefined ? cx : fx) - x, tz = (fz === undefined ? cz : fz) - z;
      if (Math.sin(h) * tx + Math.cos(h) * tz < 0) h += Math.PI;
      return { x, z, h };
    }
    const n = nearestNode(cx, cz);
    return { x: n[0] * P + 3.2, z: n[1] * P + 3.2, h: 0 };
  },
  // put the player in a car here: the one they're in, or a fresh one
  carAt(x, z, h, type = 'sports') {
    let v = Player.vehicle;
    if (!v || v.dead) {
      if (v) Game.exitVehicle(true);
      for (const o of [...Vehicles.list]) if (!o.isPlayer && !o.missionCar && d2(o.x, o.z, x, z) < 36) o.remove();
      v = Vehicles.spawn(type, x, z, h);
      Player.place(x, z, h);
      Game.enterVehicle(v);
    }
    v.x = x; v.z = z; v.h = h; v.vx = v.vz = v.w = 0; v.y = groundHeight(x, z); v.asleep = false;
    Player.x = x; Player.z = z; Player.h = h;
    if (v.health < 600) v.repair();
    CameraRig.yaw = h + Math.PI; CameraRig.init = false;
    return v;
  },
  footAt(x, z, faceX, faceZ) {
    if (Player.vehicle) Game.exitVehicle(true);
    for (let k = 0; k < 30 && !pointFree(x, z, 0.4); k++) { x += rand(-2, 2); z += rand(-2, 2); }
    const h = Math.atan2(faceX - x, faceZ - z);
    Player.place(x, z, h);
    CameraRig.yaw = h + Math.PI; CameraRig.init = false;
  },
  // seat whoever is waiting in the player's car
  boardPax(m, ped) {
    let v = Player.vehicle;
    if (!v) { const sp = this.roadSpot(ped.x, ped.z, 5, 14); v = this.carAt(sp.x, sp.z, sp.h); }
    if (ped && !ped.removed) { v.setPassenger(ped.look); v.paxHp = 320; ped.remove(); }
    m.paxCar = v;
  },
  // what a step does when it is skipped over on the way to a checkpoint
  ffStep(m, s) {
    switch (s.t) {
      case 'fn': this.quiet = true; try { s.fn(m); } finally { this.quiet = false; } break;
      case 'enterAny': if (!Player.vehicle) { const sp = this.roadSpot(Player.x, Player.z, 4, 20); this.carAt(sp.x, sp.z, sp.h, 'sedan'); } break;
      case 'enterTarget': {
        const v = m.target;
        if (v && !v.dead) { if (Player.vehicle && Player.vehicle !== v) Game.exitVehicle(true); if (Player.vehicle !== v) { Player.place(v.x, v.z, v.h); Game.enterVehicle(v); } }
        if (s.onEnter) { this.quiet = true; try { s.onEnter(m); } finally { this.quiet = false; } }
        break;
      }
      case 'goto': {
        const p = s.pos(m);
        if (s.vehicle || s.needTarget || Player.vehicle) { const sp = this.roadSpot(p.x, p.z, 0, Math.max(3, s.r * 0.7)); this.carAt(sp.x, sp.z, sp.h); }
        else this.footAt(p.x + rand(-1, 1) * s.r * 0.4, p.z + rand(-1, 1) * s.r * 0.4, p.x, p.z);
        break;
      }
      case 'pickup': { const ped = m[s.ped]; if (ped && !ped.dead) this.boardPax(m, ped); break; }
      case 'wait': case 'say': break;
      case 'fight': case 'defend': case 'escape':
        for (const e of m.enemies || []) if (!e.removed) e.remove();
        for (const v of m.hunters || []) if (!v.removed && !v.isPlayer) v.remove();
        m.enemies = []; m.hunters = [];
        break;
      case 'loseHeat': Police.reset(); break;
      case 'collect': if (s.give) s.give(m); break;
      case 'stopTarget': { const v = m.target; if (v) { v.ai = null; v.throttle = 0; v.handbrake = true; v.steer = 0; v.health = Math.min(v.health, 420); } break; }
      case 'destroyTarget': if (m.target && !m.target.dead) m.target.explode(); break;
      case 'follow': break;
    }
  },
  // where a checkpoint puts the player
  cpPlace(m, s) {
    const t = m.target, P0 = Player;
    switch (s.t) {
      case 'enterTarget': if (t) { const a = Math.random() * TAU; this.footAt(t.x + Math.cos(a) * 14, t.z + Math.sin(a) * 14, t.x, t.z); } break;
      case 'pickup': { const ped = m[s.ped]; if (ped) { const sp = this.roadSpot(ped.x, ped.z, 9, 18, ped.x, ped.z); this.carAt(sp.x, sp.z, sp.h); } break; }
      case 'defend': { const p = s.pos(m); this.footAt(p.x + 4, p.z + 3, p.x, p.z + 12); break; }
      case 'fight': {
        const live = this.liveEnemies(m);
        let near = null, nd = Infinity;
        for (const e of live) { const dd = d2(e.x, e.z, P0.x, P0.z); if (dd < nd) { nd = dd; near = e; } }
        if (near && nd > 70 * 70) { const sp = this.roadSpot(near.x, near.z, 35, 50, near.x, near.z); this.carAt(sp.x, sp.z, sp.h); }
        break;
      }
      case 'stopTarget': case 'follow': case 'destroyTarget':
        if (t) { const sp = this.roadSpot(t.x - Math.sin(t.h) * 45, t.z - Math.cos(t.h) * 45, 0, 25, t.x, t.z); this.carAt(sp.x, sp.z, sp.h); }
        break;
      default:
        if (t && !t.removed && d2(t.x, t.z, P0.x, P0.z) > 60 * 60) { const sp = this.roadSpot(t.x, t.z, 8, 20, t.x, t.z); this.carAt(sp.x, sp.z, sp.h); }
    }
  },
  // the fail screen: retry from the last checkpoint, skip it after three tries, or give up
  showFail(m, reason, death) {
    const key = m.story + ':' + (m.cp ? m.cp.step : 0);
    const F = Save.d.fails;
    F[key] = (F[key] || 0) + 1;
    this.failed = { story: m.story, cp: m.cp ? m.cp.step : 0, load: m.cp ? m.cp.load : null, replay: m.replay, death, fails: F[key], back: m.back || null, skipped: !!m.skipped };
    Game.state = 'failmenu';
    Input.releasePointer();
    if (Audio.ctx) Audio.ctx.suspend().catch(() => {});
    HUD.el.big.hidden = true; HUD.bigT = 0;
    $('failWhy').textContent = reason || '';
    // a skip is offered once a part has beaten you three times (not the finale's last stretch)
    const canSkip = F[key] >= 3;
    $('failSkip').hidden = !canSkip;
    $('failMenu').hidden = false; $('passCard').hidden = true;
    HUD.syncQuiet();
  },
  closeFail() { $('failMenu').hidden = true; HUD.syncQuiet(); if (Game.state === 'failmenu') Game.state = 'play'; Audio.resume(); if (!IS_TOUCH) Input.requestLock(); Input.focusGame(); },
  // clear the stage for another attempt
  clearStage() {
    for (const p of [...Peds.list]) if (p.tag === 'enemy' || p.tag === 'mission' || p.cop) p.remove();
    for (const v of [...Vehicles.list]) if (!v.isPlayer && (v.hunter || v.armored || (v.missionCar && !v.parked))) v.remove();
    Police.reset(); Police.pending.length = 0;
  },
  retry(skip) {
    const f = this.failed;
    if (!f) return;
    this.failed = null;
    this.closeFail();
    $('fade').style.opacity = 1;
    HUD.el.big.hidden = true; HUD.bigT = 0;
    Game.holdControls = true;
    Game.later(0.45, () => {
      Game.over = false;
      if (Player.vehicle) Game.exitVehicle(true);
      this.clearStage();
      Player.health = 100;
      if (Player.rag || Player.state !== 'foot') Player.place(Player.x, Player.z, Player.h);
      const steps = STORY[f.story].steps;
      let ff = f.cp;
      if (skip) {
        // jump past the part that keeps failing: to the next checkpoint, or the end of the job
        ff = steps.findIndex((st, i) => i > f.cp && st.cp);
        if (ff < 0) ff = steps.length;
      }
      if (!ff) {
        // from the top: start where the job was handed out
        const g = STORY[f.story].giver ? STORY[f.story].giver() : null;
        if (g) this.footAt(g.x + 2, g.z + 2, g.x, g.z);
      }
      this.retryLoad = f.load;
      if (!ff && f.load) { this.restoreLoadout(f.load); this.retryLoad = null; }
      this.startStory(f.story, { ff, replay: f.replay, fails: f.fails, skipped: !!(skip || f.skipped), back: f.back });
      Game.holdControls = false;
      $('fade').style.opacity = 0;
    });
  },
  giveUp() {
    const f = this.failed;
    this.failed = null;
    this.closeFail();
    if (f && f.back) {
      // giving up a replay just puts you back where you were, whatever happened
      Game.over = false; Player.health = Math.max(Player.health, 100);
      if (Player.rag || Player.state === 'fly' || Player.state === 'down') Player.place(Player.x, Player.z, Player.h);
      this.returnFromReplay(f.back);
    } else if (f && f.death) { Game.over = false; Game.endRun(f.death.title, f.death.sub, f.death.place, f.death.cost, true); }
    setTimeout(() => this.refreshGivers(), 500);
  },
  // ----- replays from the pause menu -----
  replay(i) {
    if (this.active || Game.over || i >= Save.d.story) return;
    this.replayTok = (this.replayTok || 0) + 1;
    const back = { x: Player.x, z: Player.z, h: Player.h };
    if (Player.vehicle) Game.exitVehicle(true);
    this.endJob(true);
    $('fade').style.opacity = 1;
    Game.later(0.45, () => {
      const g = STORY[i].giver ? STORY[i].giver() : null;
      if (g) this.footAt(g.x + 2, g.z + 2, g.x, g.z);
      this.startStory(i, { replay: true, back });
      $('fade').style.opacity = 0;
    });
  },
  returnFromReplay(b) {
    $('fade').style.opacity = 1;
    Game.later(0.45, () => { this.clearStage(); if (Player.vehicle) Game.exitVehicle(true); this.footAt(b.x, b.z, b.x + Math.sin(b.h), b.z + Math.cos(b.h)); $('fade').style.opacity = 0; this.refreshGivers(); });
  },
  // medals: every goal met is gold, any is silver, finishing is bronze
  judge(m) {
    const goals = (m.def.medals || []).map(([label, test]) => { let ok = false; try { ok = !!test(m); } catch (e) { ok = false; } return { label, ok }; });
    const met = goals.filter(g => g.ok).length;
    const medal = !goals.length ? 3 : met === goals.length ? 3 : met > 0 ? 2 : 1;
    return { goals, medal };
  },
  // per-frame bookkeeping for the medals
  track(m, dt) {
    const S = m.stats;
    m.time += dt;
    S.maxHeat = Math.max(S.maxHeat, Police.heatLevel);
    if (m.target && !m.target.removed && !m.target.dead && Player.vehicle === m.target) S.targetMin = Math.min(S.targetMin, m.target.health);
    if (m.s && m.s.t === 'follow' && m.st.close > 0) S.close = Math.max(S.close, m.st.close);
    if (m.s && m.s.t === 'loseHeat') S.loseT += dt;
    if (m.s && m.s.t === 'stopTarget' && m.target && m.target.drvDead) S.drv = true;
    // health and armor lost, damage to whatever the player drives, and whether Juno got hurt
    const ha = Player.health + Player.armor;
    if (m.lastHA !== undefined && ha < m.lastHA) S.hurt += m.lastHA - ha;
    m.lastHA = ha;
    const v = Player.vehicle;
    if (v) { if (m.lastCarV === v && v.health < m.lastCarH) S.carDmg += m.lastCarH - v.health; m.lastCarV = v; m.lastCarH = v.health; } else m.lastCarV = null;
    if (m.juno && !m.juno.removed && m.juno.hp < (m.juno.maxHp || 100) - 1) S.paxHurt = true;
    if (m.paxCar && m.paxCar.paxHp !== undefined && m.paxCar.paxHp < 99) S.paxHurt = true;
  },
  beginStep(m, s) {
    switch (s.t) {
      case 'say': HUD.say(s.who, s.line, s.dur || 5); break;
      case 'fn': s.fn(m); break;
      case 'goto': { const p = s.pos(m); m.obj = { x: p.x, z: p.z }; Markers.add('obj', p.x, p.z, 0xffb547, s.r * 0.7, 3); break; }
      case 'wait': { const p = s.pos(m); m.obj = { x: p.x, z: p.z }; m.st.left = s.time; Markers.add('obj', p.x, p.z, 0xffb547, s.r * 0.6, 2.5); break; }
      case 'fight': m.st.total = (m.enemies || []).filter(inFight).length; break;
      case 'defend': { const p = s.pos(m); m.obj = { x: p.x, z: p.z }; m.st.wave = 0; m.st.t = 0; m.st.next = 2; m.st.away = 0; m.enemies = []; Markers.add('obj', p.x, p.z, 0xffb547, 3, 2); break; }
      case 'collect': {
        const p = s.at(m);
        m.obj = { x: p.x, z: p.z };
        m.st.item = Pickups.spawn('item', p.x, p.z, { label: s.label, onTake: () => { m.st.got = true; if (s.give) s.give(m); } });
        break;
      }
      case 'escape': m.st.t = 0; m.st.clear = 0; break;
      case 'follow': m.st.far = 0; m.st.close = 0; m.st.hit0 = m.target ? m.target.lastPlayerHit || 0 : 0; break;
    }
  },
  // anyone in m.enemies (plus crews still in their cars) who can still fight
  liveEnemies(m) {
    const out = (m.enemies || []).filter(inFight);
    for (const v of m.hunters || []) if (!v.removed && !v.dead && !v.drvDead && !v.gaveUp && !(v.ai && v.ai.dropped)) out.push(v);
    return out;
  },
  // a car of them stuck somewhere far off (blocked in, lost): they aren't coming, and the fight can end without them
  stuckHunters(m, x, z, dt) {
    for (const v of m.hunters || []) {
      if (v.removed || v.dead || v.gaveUp || (v.ai && v.ai.dropped)) continue;
      v.stillT = v.speed < 0.5 ? (v.stillT || 0) + dt : 0;
      if (v.stillT > 40 && d2(v.x, v.z, x, z) > 60 * 60) v.gaveUp = true;
    }
  },
  // a wave of attackers coming at a spot from both ends of its street
  spawnWave(m, s, w) {
    const pos = s.pos(m), crew = s.crew || 'tide';
    const fwd = pos.face !== undefined ? pos.face : Math.PI;
    // the street runs across the facing direction
    const ax = Math.cos(fwd), az = -Math.sin(fwd), sx = Math.sin(fwd), sz = Math.cos(fwd);
    const side = Math.random() < 0.5 ? 1 : -1;
    (w.guns || []).forEach((g, i) => {
      const sd = i % 2 ? -side : side;
      const along = rand(34, 50) * sd, across = rand(3, 11);
      let x = pos.x + ax * along + sx * across, z = pos.z + az * along + sz * across;
      if (!pointFree(x, z, 0.4)) { x = pos.x + ax * along + sx * 7; z = pos.z + az * along + sz * 7; }
      const p = Crews.enemy(x, z, { crew, gun: g, h: Math.atan2(pos.x - x, pos.z - z) });
      p.seenX = Player.x; p.seenZ = Player.z; p.seenT = p.t;
      m.enemies.push(p);
    });
    if (w.car) { const v = Crews.carFrom(w.car, pos.x, pos.z, 130, crew, w.carGuns || ['pistol', 'pistol']); (m.hunters || (m.hunters = [])).push(v); }
    if (w.heat) Police.setHeat(Math.max(Police.heatLevel, w.heat));
    if (m.st.wave > 0) HUD.toast(w.car ? 'A car full of them is pulling up' : 'More of them are coming');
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
        const near = d2(Player.x, Player.z, p.x, p.z) < s.r * s.r;
        const inside = near && (s.foot ? !Player.vehicle : !!Player.vehicle);
        if (inside) m.st.left -= dt;
        HUD.objective(inside ? s.text : near && s.foot ? 'Get out and look around on foot.' : (s.away || 'Get back to the spot.'));
        HUD.progress(1 - m.st.left / s.time);
        if (m.st.left <= 0) { HUD.progress(null); return 'done'; }
        return null;
      }
      case 'fight': {
        const live = this.liveEnemies(m);
        const total = Math.max(m.st.total || 0, live.length);
        m.st.total = total;
        // the objective marker sits on the nearest one
        let near = null, nd = Infinity;
        for (const e of live) { const dd = d2(e.x, e.z, Player.x, Player.z); if (dd < nd) { nd = dd; near = e; } }
        m.obj = near && nd > 30 * 30 ? { x: near.x, z: near.z } : null;
        HUD.objective(live.length ? `${s.text} (${live.length} left)` : s.text);
        // guards who ran far away don't count
        if (!live.length || live.every(e => d2(e.x, e.z, Player.x, Player.z) > 220 * 220)) return 'done';
        return null;
      }
      case 'defend': {
        const st = m.st, p = s.pos(m);
        st.t += dt;
        this.stuckHunters(m, p.x, p.z, dt);
        const live = this.liveEnemies(m);
        const waves = s.waves;
        if (st.wave < waves.length && st.t > st.next && (live.length <= 1 || (s.time && st.t > (st.wave / waves.length) * s.time))) {
          this.spawnWave(m, s, waves[st.wave]);
          st.wave++; st.next = st.t + 8;
        }
        const far = d2(Player.x, Player.z, p.x, p.z) > (s.r * 2.2) ** 2;
        if (far) { st.away += dt; if (st.away > 15) return 'fail:You left ' + s.where + '.'; } else st.away = 0;
        const ped = s.protect ? m[s.protect] : null;
        if (ped && (ped.dead || ped.removed)) return 'fail:Juno didn\'t make it.';
        if (s.time) {
          HUD.timer(Math.max(0, s.time - st.t));
          HUD.objective(far ? `Get back to ${s.where}!` : s.text + '.');
          if (st.t >= s.time) { HUD.timer(null); return 'done'; }
        } else {
          HUD.objective(far ? `Get back to ${s.where}!` : `${s.text} (wave ${Math.max(1, st.wave)} of ${waves.length})`);
          if (st.wave >= waves.length && !live.length) return 'done';
        }
        return null;
      }
      case 'collect': {
        if (m.st.got) return 'done';
        const it = m.st.item;
        if (it) m.obj = { x: it.x, z: it.z };
        return null;
      }
      case 'escape': {
        const st = m.st; st.t += dt;
        const near = this.liveEnemies(m).filter(e => d2(e.x, e.z, Player.x, Player.z) < 190 * 190);
        m.obj = null;
        if (!near.length && st.t > 2) { st.clear += dt; if (st.clear > 2) { HUD.toast('You lost them'); return 'done'; } } else st.clear = 0;
        HUD.objective(near.length ? `${s.text} (${near.length} still on you)` : s.text);
        return null;
      }
      case 'follow': {
        const v = m.target, st = m.st;
        if (!v || v.removed) return 'fail:The van got away.';
        if (v.dead) return 'fail:The van got wrecked.';
        if ((v.lastPlayerHit || 0) > st.hit0) return 'fail:You blew your cover.';
        m.obj = { x: v.x, z: v.z };
        if (v.ai && v.ai.arrived) return 'done';
        const d = Math.hypot(Player.x - v.x, Player.z - v.z);
        if (d > s.max) { st.far += dt; HUD.objective('Catch up with the van before you lose it.'); if (st.far > 10) return 'fail:You lost the van.'; }
        else st.far = Math.max(0, st.far - dt);
        if (d < s.min) { st.close += dt; HUD.objective('Too close! Drop back.'); if (st.close > 4) return 'fail:The guards spotted you.'; }
        else st.close = Math.max(0, st.close - dt * 0.5);
        if (d >= s.min && d <= s.max) HUD.objective(s.text);
        HUD.progress(st.close > 0 ? 1 - st.close / 4 : null);
        return null;
      }
      case 'stopTarget': {
        const v = m.target;
        if (!v || v.removed) return 'fail:The van got away.';
        m.obj = { x: v.x, z: v.z };
        if (v.ai && v.ai.arrived) return 'fail:The van made it downtown.';
        if (v.dead) return 'fail:The van burned, and the crate with it.';
        if (v.drvDead || v.health < 430) {
          // stalled: everyone inside piles out
          v.ai = null; v.throttle = 0; v.handbrake = true; v.steer = 0;
          if (v.health < 430 && !v.drvDead) v.health = Math.max(v.health, 200);
          HUD.say('Juno', 'It\'s stopped. Watch the doors!', 3);
          return 'done';
        }
        HUD.objective(s.text);
        return null;
      }
      case 'pickup': {
        const ped = m[s.ped];
        if (!ped || ped.removed) return 'done';
        if (ped.dead) return 'fail:Juno didn\'t make it.';
        m.obj = { x: ped.x, z: ped.z };
        // whoever we're collecting stops ducking and waits to be picked up
        if (!ped.rag && ped.state !== 'goto' && ped.state !== 'getup' && ped.state !== 'wait') ped.state = 'wait';
        if (ped.state === 'wait' && !this.liveEnemies(m).some(e => d2(e.x, e.z, ped.x, ped.z) < 35 * 35)) ped.crouched = false;
        const v = Player.vehicle;
        if (!v) { HUD.objective('Get a car first.'); return null; }
        HUD.objective(s.text);
        if (ped.state === 'wait' && d2(v.x, v.z, ped.x, ped.z) < (s.quick ? 14 : 9) ** 2 && v.speed < 2.5) {
          ped.state = 'goto';
          ped.target = { x: v.x, z: v.z, then: 'remove', run: true };
        }
        if (ped.state === 'goto' && ped.target && ped.target.then === 'remove') {
          const [dx, dz] = doorSpot(v, -1);
          ped.target.x = dx; ped.target.z = dz;
          if (d2(ped.x, ped.z, dx, dz) < 1.2 * 1.2 || d2(ped.x, ped.z, v.x, v.z) < (v.radius + 0.5) ** 2) { v.setPassenger(ped.look); v.paxHp = 320; m.paxCar = v; ped.remove(); Audio.door(false, v.x, v.z); return 'done'; }
        }
        return null;
      }
      case 'destroyTarget': {
        const t = m.target;
        if (!t) return 'done';
        if (t.dead) return 'done';
        if (t.drvDead) { t.drvDead = false; t.driver = null; t.ai = null; }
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
    this.giverLatch = true;
    HUD.mission(null);
    HUD.progress(null);
    const J = this.judge(m);
    if (m.skipped) { J.medal = 1; J.goals.forEach(g => { g.ok = false; }); }
    const best = Save.d.medals[m.story] || 0;
    if (J.medal > best) Save.d.medals[m.story] = J.medal;
    for (const k of Object.keys(Save.d.fails)) if (k.startsWith(m.story + ':')) delete Save.d.fails[k];
    if (!m.replay) {
      Game.addCash(def.reward);
      Save.d.story = Math.max(Save.d.story, m.story + 1);
    }
    Save.write();
    if (def.finale && !m.replay) {
      Game.finale();
    } else {
      HUD.big(m.replay ? 'Replay done' : 'Job done', m.replay ? def.title : '+' + fmtMoney(def.reward), 'good');
      Audio.pass();
    }
    HUD.passCard(J, m.time, best);
    if (m.replay && m.back) { const tok = this.replayTok = (this.replayTok || 0) + 1; Game.later(5.2, () => { if (this.replayTok === tok && !this.active && !this.job) this.returnFromReplay(m.back); }); }
    if (m.target && !m.target.removed && !m.target.isPlayer) { m.target.missionCar = false; m.target.missionTough = 0; }
    this.cleanup(m, false);
    setTimeout(() => this.refreshGivers(), 1500);
  },
  // send whoever is left home: crews drift off, cars drive away, items vanish
  cleanup(m, failed) {
    for (const p of [...Peds.list]) {
      if (p.tag === 'mission' && failed) p.remove();
      else if (p.tag === 'enemy' && !p.dead) { p.hostile = false; p.aggro = 0; p.tag = null; p.disarm(); if (!p.rag) { p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = Player.x; p.flee.z = Player.z; } }
    }
    for (const v of m.hunters || []) {
      if (v.removed || v.dead) continue;
      v.hunter = false; v.gunner = null;
      if (v.ai && v.ai.mode === 'hunt' && !v.hideDriver) { v.ai.mode = 'leave'; Traffic.reroute(v); }
    }
    if (m.st && m.st.item && !m.st.item.taken) Pickups.remove(m.st.item);
    HUD.timer(null);
  },
  onPaxKilled(v) {
    const m = this.active;
    if (m && (m.paxCar === v || v.isPlayer)) this.fail(m, 'Juno didn\'t make it.');
  },
  fail(m, reason, death) {
    Markers.remove('obj');
    this.active = null;
    this.giverLatch = true;
    HUD.mission(null); HUD.progress(null);
    if (!death && reason != null) { HUD.big('Job failed', reason, 'bad'); Audio.fail(); Game.slowMo(1.2); }
    // story jobs get the retry screen; a silent abort (reason null) doesn't
    if (reason !== null && reason !== undefined && !m.def.auto) Game.later(death ? 1.6 : 1.3, () => this.showFail(m, reason, death));
    if (m.paxCar && !m.paxCar.removed) m.paxCar.clearPassenger();
    if (m.target && !m.target.removed && !m.target.isPlayer) { m.target.missionCar = false; m.target.missionTough = 0; if (m.target.ai && m.target.ai.mode === 'route') m.target.ai = null; }
    if (m.parked && !m.parked.removed && !m.parked.isPlayer) { m.parked.missionCar = false; m.parked.locked = false; }
    this.cleanup(m, true);
    setTimeout(() => this.refreshGivers(), 2500);
  },
  abortAll(reason, death) {
    // a silent abort also takes down a fail screen that's still up
    if (reason == null && this.failed) { this.failed = null; this.closeFail(); }
    if (this.active) this.fail(this.active, reason, death);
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
    if (CityJobs.handles(kind)) CityJobs.start(j);
    if (StreetRace.handles(kind)) StreetRace.start(j);
    Audio.missionStart();
  },
  endJob(silent, reason) {
    const j = this.job;
    if (!j) return;
    this.job = null;
    Markers.clearPrefix('job');
    HUD.mission(null); HUD.progress(null); HUD.timer(null);
    if (j.fare && !j.fare.removed) { j.fare.tag = null; j.fare.attachToRing(); }
    if (j.paxCar && !j.paxCar.removed) { const look = j.paxCar.clearPassenger(); if (look && j.paxCar.speed < 3) Peds.fromCar(j.paxCar, -1, look, 'walk'); }
    if (!silent && reason) HUD.toast(reason);
    if (j.kind === 'race') Game.holdControls = false;
    if (CityJobs.handles(j.kind)) CityJobs.end(j);
    if (StreetRace.handles(j.kind)) StreetRace.end(j);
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
    if (CityJobs.handles(j.kind)) { CityJobs.update2(j, dt); return; }
    if (StreetRace.handles(j.kind)) { StreetRace.update2(j, dt); return; }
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
        if (f.state === 'goto' && f.target) { const [dx, dz] = doorSpot(v, -1); f.target.x = dx; f.target.z = dz; if (d2(f.x, f.z, dx, dz) < 1.2 * 1.2 || d2(f.x, f.z, v.x, v.z) < (v.radius + 0.5) ** 2) {
          v.setPassenger(f.look); j.paxCar = v; Audio.door(false, v.x, v.z);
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
          Peds.fromCar(v, -1, v.clearPassenger() || randomLook(), 'flee'); j.paxCar = null;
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
          Peds.fromCar(v, -1, v.clearPassenger() || randomLook(), 'walk'); j.paxCar = null;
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
  armsCheck() {
    const g = City.places.gunshop;
    if (!Player.vehicle && d2(Player.x, Player.z, g.x, g.z) < 1.9 * 1.9 && Player.state === 'foot' && Player.speed < 2.5 && !Game.over) {
      if (!HUD.shopOpen && !this.armsLatch) { this.armsLatch = true; HUD.openShop('arms'); }
    } else this.armsLatch = false;
  },
  // guards standing around wake up when the player gets close, or when shooting starts
  wakeGuards() {
    for (const p of Peds.list) {
      if (!p.guarding || p.state !== 'idle' || p.dead || p.rag) continue;
      const d = Math.hypot(p.x - Player.x, p.z - Player.z);
      const loud = Player.lastShot !== undefined && Game.time - Player.lastShot < 1 && d < 70;
      if (p.hp < p.maxHp || loud || (d < 32 && Shots.clear(p.x, p.y + 1.5, p.z, Player.x, Player.y + 1.4, Player.z)) || d < 12) {
        for (const q of Peds.list) if (q.guarding && q.state === 'idle' && d2(q.x, q.z, p.x, p.z) < 40 * 40) { q.state = 'gunfight'; q.guarding = null; q.aimT = 0; }
      }
    }
  },
  // ----- per-frame -----
  update(dt) {
    Markers.update(dt);
    Tapes.update(dt);
    Crews.update(dt);
    this.wakeGuards();
    this.armsCheck();
    Events.update(dt);
    const m = this.active;
    if (m) {
      const s = m.s;
      this.track(m, dt);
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
      const g = def.giver(), r = v ? 6 : 2.6;
      // standing on the marker when a job ends doesn't start the next one: step off and back on
      if (this.giverLatch) { if (d2(px, pz, g.x, g.z) > (r + 4) ** 2) this.giverLatch = false; }
      else if (d2(px, pz, g.x, g.z) < r * r && Player.speed < 3) this.startStory(st);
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
          const base = { compact: 400, sedan: 600, taxi: 550, muscle: 1100, sports: 1600, van: 700, pickup: 800, suv: 1300, ssedan: 1900, coupe: 2200, super: 3200, hyper: 4500, ombra: 4800, orafo: 5600 }[v.type] || 500;
          const pay = Math.round(base * clamp(v.health / 1000, 0.25, 1));
          Game.exitVehicle(true);
          v.remove();
          Game.addCash(pay); Audio.cash();
          Save.d.exports++;
          const opts = ['compact', 'sedan', 'taxi', 'muscle', 'sports', 'van', 'pickup', 'suv', 'suv', 'ssedan', 'coupe', 'super', 'hyper', 'ombra', 'orafo'].filter(t => t !== Save.d.exportWanted);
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
      HUD.big('Stunt jump', `${Save.d.jumps.length} of ${City.ramps.length} · ${Units.short(dist)} · +$300`, 'good');
      Audio.pass();
    } else HUD.toast(`Air time ${air.toFixed(1)} s · ${Units.short(dist)}`);
  },
  onPedHurt(p) {
    const m = this.active;
    if (m && p === m.juno && (p.dead || p.hp <= 0)) this.fail(m, 'Juno didn\'t make it.');
    else if (m && p === m.juno && p.rag && !(m.s && m.s.t === 'defend')) this.fail(m, 'Juno got hurt.');
    const j = this.job;
    if (j && p === j.fare) { j.fare = null; }
  },
};
