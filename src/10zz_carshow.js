// ============================================================
// V78: Cars & Coffee, Sunday mornings. On the street where the races meet at night, from 8 till 1 on a Sunday
// the car people bring their pride and joy instead: a dozen cars along both curbs, done up (paint and finishes,
// liveries, wheels, body kits, some lowered), their owners beside them, a coffee truck, people walking the line
// looking them over and taking photos. At noon the judges pick a Best in Show.
// You: drive your own car in and pull up by the entry table, and E enters it ($20). It's parked in the line, and
// at noon it's judged with the rest: what it is (the rarer and dearer the better), what's been done to it (the
// paint and its finish, the livery, the wheels, the body kit, the stance, the underglow), and how it's kept
// (clean and straight scores, dirty and dented doesn't). Best in Show wins $1,000 and a trophy for the garage;
// second and third get a mention. The coffee's $4.
// ============================================================
const SHOW = { day: 6, hours: [8, 13], judge: 12, entry: 20, prize: 1000, coffee: 4 };
// taking a picture: the phone up in both hands at arm's length
POSES.showPhoto = mkPose({ nX: -0.04, aFl0: -1.32, aAb0: 0.12, aYw0: 0.62, eFl0: -1.05, tw0: 0.3, aFl1: -1.32, aAb1: 0.12, aYw1: 0.62, eFl1: -1.05, tw1: 0.3 });
const Carshow = {
  meet: null, built: false, cars: [], peds: [], mine: null, judged: -1, truck: null,
  isOn() { const d = ((Save.d.day || 0) % 7 + 7) % 7, h = Time.hour; return d === SHOW.day && h >= SHOW.hours[0] && h < SHOW.hours[1]; },
  pickMeet() { return (StreetRace.meets && StreetRace.meets[0]) || null; },
  update(dt) {
    if (!this.meet) this.meet = this.pickMeet();
    const m = this.meet;
    if (!m) return;
    const d = Math.hypot(Player.x - m.sx, Player.z - m.sz), want = this.isOn() && d < 300;
    if (want && !this.built) this.build();
    else if (!want && this.built) this.unbuild();
    if (!this.built) return;
    // the judging at noon
    const day = Save.d.day || 0;
    if (Time.hour >= SHOW.judge && this.judged !== day) { this.judged = day; this.judge(); }
    // people looking the cars over: now and then a photo, a wave
    for (const p of this.peds) if (!p.removed && !p.show && p.showOwnerOf && Math.random() < dt * 0.05) p.waveT = 1;
  },
  // someone walking the line: to a car, a while there (looking it over, a picture, down by a wheel), then the next
  pedAi(p, dt) {
    const w = p.show, m = this.meet;
    if (!w || !m) { p.state = 'idle'; return; }
    const dx = w.tx - p.x, dz = w.tz - p.z, dd = Math.hypot(dx, dz);
    if (dd > 0.2) { const st = Math.min(dd, p.speed * dt) / dd; p.x += dx * st; p.z += dz * st; p.wantH = Math.atan2(dx, dz); p.anim.overW = 0; w.there = false; return; }
    const c = w.c;
    if (!w.there) {
      w.there = true; w.t = w.buddy ? (w.buddy.show ? w.buddy.show.t + 0.5 : 8) : rand(6, 15);
      const r = Math.random(); w.act = w.buddy ? 'look' : r < 0.28 ? 'photo' : r < 0.42 ? 'kneel' : 'look';
      w.pose = w.act === 'photo' ? POSES.showPhoto : w.act === 'kneel' ? POSES.tyreKneel : pick([POSES.pockets, POSES.behind, POSES.folded, null]);
    }
    if (c && !c.removed) p.wantH = Math.atan2(c.x - p.x, c.z - p.z);
    p.anim.over = w.pose; p.anim.overW = w.pose ? 1 : 0;
    if ((w.t -= dt) > 0) return;
    // on to the next car along (mostly), sometimes across the street
    const i = this.cars.indexOf(c), nx = this.cars[clamp(i + (Math.random() < 0.5 ? 2 : -2), 0, this.cars.length - 1)];
    const n = Math.random() < 0.8 && nx ? nx : pick(this.cars), sp = n.showSpot, side = Math.sign(sp.lat);
    w.c = n; w.there = false;
    if (w.buddy) { const b = w.buddy.show; if (b) { w.c = b.c; const q = StreetRace.at(m, b.c.showSpot.u + 1.0, Math.sign(b.c.showSpot.lat) * 7.5); w.tx = q.x; w.tz = q.z; } return; }
    // (the kneelers down by a wheel, the rest a step back)
    const r = Math.random(), q = r < 0.15 ? StreetRace.at(m, sp.u + pick([-1.4, 1.4]), side * 6.5) : StreetRace.at(m, sp.u + rand(-2.6, 2.6), side * rand(7.1, 7.9));
    w.tx = q.x; w.tz = q.z;
  },
  makeDeco() {
    const m = this.meet, S = StreetRace, B = new PBRBuilder(), g = this.deco = new THREE.Group();
    const c = S.at(m, 30, 9.0), y0 = groundHeight(c.x, c.z), ca = Math.cos(m.h), sa = Math.sin(m.h);
    // (a local frame: u along the street, l across)
    const P = (du, dl) => { const q = S.at(m, 30 + du, 9.0 + dl); return [q.x, q.z]; };
    for (const [du, dl] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) { const [x, z] = P(du, dl); B.cyl(x, z, 0.035, 0.035, y0, y0 + 2.5, _c('#d8d8d8'), RM.metal, 6); }
    const roof = new THREE.ConeGeometry(2.3, 0.6, 4, 1, true).rotateY(Math.PI / 4);
    B.geo(roof, new THREE.Matrix4().makeRotationY(m.h).setPosition(c.x, y0 + 2.8, c.z), _c('#c8282a'), RM.fabric);
    const t = S.at(m, 30, 8.0); B.box(t.x - 0.9 * Math.abs(sa) - 0.35 * Math.abs(ca), t.x + 0.9 * Math.abs(sa) + 0.35 * Math.abs(ca), y0 + 0.72, y0 + 0.76, t.z - 0.9 * Math.abs(ca) - 0.35 * Math.abs(sa), t.z + 0.9 * Math.abs(ca) + 0.35 * Math.abs(sa), _c('#f2efe6'), RM.plastic);
    for (const u of [2, 84]) for (let l = -4; l <= 4; l += 2) { const q = S.at(m, u, l); B.geo(new THREE.ConeGeometry(0.17, 0.6, 10), new THREE.Matrix4().makeTranslation(q.x, groundHeight(q.x, q.z) + 0.3, q.z), _c('#f26a1a'), RM.plastic); }
    const mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'carshow' })); mesh.castShadow = true; g.add(mesh);
    // the banner across the front of the canopy
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
    x.fillStyle = '#16171a'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#f2c12e'; x.font = '800 60px "Big Shoulders Display", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CARS & COFFEE', 256, 50);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.56), new THREE.MeshBasicMaterial({ map: tex, color: 0xd0d0d0, side: THREE.DoubleSide }));
    const bq = S.at(m, 30, 7.45); ban.position.set(bq.x, y0 + 2.2, bq.z); ban.rotation.y = Math.atan2(-m.rx, -m.rz); g.add(ban);
    g.visible = false; scene.add(g);
  },
  build() {
    const m = this.meet, S = StreetRace;
    // (last night's meet, if it's still there)
    if (m.built) S.unbuild(m);
    this.built = true; this.cars = []; this.peds = [];
    // (the street racers' line, longer, every car different)
    const spots = [];
    for (let u = 8; u <= 74; u += 6.5) for (const lat of [5.3, -5.3]) spots.push([u, lat]);
    const all = ['muscle', 'sports', 'coupe', 'ssedan', 'super', 'ombra', 'hyper', 'compact', 'suv', 'pickup'];
    const R = mulberry32((Save.d.day || 0) * 131 + 7);
    this.spots = spots.map(([u, lat]) => ({ u, lat, p: S.at(m, u, lat), h: m.h + (lat > 0 ? 0 : Math.PI) }));
    // (one spot left for you, by the entry table)
    this.mySpot = this.spots.splice(4, 1)[0];
    for (const sp of this.spots) {
      const type = all[Math.floor(R() * all.length)];
      const v = Vehicles.spawn(type, sp.p.x, sp.p.z, sp.h, { parked: true });
      v.missionCar = true; v.alarm = false; v.showCar = true; v.locked = true;
      Mods.apply(v, S.kit(v));
      v.showScore = this.score(v) * (0.85 + R() * 0.3);
      v.showOwner = pick(SR_NAMES);
      this.cars.push(v); v.showSpot = sp;
      const q = S.at(m, sp.u + 1.5, sp.lat + Math.sign(sp.lat) * 2.4);
      const o = Peds.spawnAt(q.x, q.z, { state: 'stand', tag: 'show', noMind: true, h: m.h + (sp.lat > 0 ? -Math.PI / 2 : Math.PI / 2) });
      if (o) { o.standH = o.h; o.look.carry = Math.random() < 0.5 ? 'cup' : null; o.keepOver = true; o.anim.over = pick([POSES.folded, POSES.pockets, POSES.behind]); o.anim.overW = 1; o.showOwnerOf = v; this.peds.push(o); }
    }
    // people walking the line on both sidewalks, stopping to look
    // (walking the line car to car: looking, taking pictures, down on a knee to see the wheels; some in twos)
    this.walkers = [];
    for (let k = 0; k < 38; k++) {
      const c = this.cars[(Math.random() * this.cars.length) | 0], sp = c.showSpot, side = Math.sign(sp.lat), u = sp.u + rand(-2.4, 2.4), q = S.at(m, u, side * rand(7.2, 7.8));
      if (Math.hypot(q.x - Player.x, q.z - Player.z) < 4) continue;
      const g = Peds.spawnAt(q.x, q.z, { state: 'show', tag: 'show', noMind: true, h: m.h - side * Math.PI / 2, look: fillLook({ carry: Math.random() < 0.4 ? 'cup' : null, phone: Math.random() < 0.4 }) });
      if (g) { g.show = { c, t: rand(0, 8), act: 'look', tx: q.x, tz: q.z }; g.speed = rand(0.9, 1.3); g.keepOver = true; this.peds.push(g); this.walkers.push(g); }
      // (a friend alongside)
      if (g && Math.random() < 0.3) { const q2 = S.at(m, u + 0.9, side * 7.5), g2 = Peds.spawnAt(q2.x, q2.z, { state: 'show', tag: 'show', noMind: true, h: g.h, look: fillLook({ carry: null }) }); if (g2) { g2.show = { c, t: g.show.t, act: 'look', tx: q2.x, tz: q2.z, buddy: g }; g2.speed = g.speed; g2.keepOver = true; this.peds.push(g2); this.walkers.push(g2); k++; } }
    }
    // the canopy over the entry table, the banner, the table itself; cones closing off the ends of the street
    if (!this.deco) this.makeDeco();
    this.deco.visible = true;
    // the entry table (a host by it) and the coffee truck at the far end
    const hp = S.at(m, 30, 8.4);
    this.host = Peds.spawnAt(hp.x, hp.z, { state: 'stand', tag: 'show', noMind: true, h: m.h - Math.PI / 2, look: fillLook({ shirt: '#16171a', jacket: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
    if (this.host) { this.host.standH = this.host.h; this.peds.push(this.host); }
    this.entry = S.at(m, 30, LANE + 0.6);
    Markers.add('show-entry', this.entry.x, this.entry.z, 0xffb547, 3.2, 2.4);
    const tp = S.at(m, 80, 5.3);
    this.truck = Vehicles.spawn('van', tp.x, tp.z, m.h, { parked: true, color: '#c8783a' });
    this.truck.missionCar = true; this.truck.locked = true;
    this.coffeeAt = S.at(m, 80, 8.2);
  },
  unbuild() {
    this.built = false;
    for (const v of this.cars) if (!v.removed && !v.isPlayer) v.remove();
    for (const p of this.peds) if (!p.removed) p.remove();
    if (this.truck && !this.truck.removed && !this.truck.isPlayer) this.truck.remove();
    this.cars = []; this.peds = []; this.walkers = []; this.truck = null; this.host = null;
    if (this.deco) this.deco.visible = false;
    Markers.remove('show-entry');
    if (this.mine) { const v = this.mine; v.showEntry = false; this.mine = null; }
  },
  // what a car's worth to the judges: the car itself, what's been done to it, how it's kept
  score(v) {
    const price = (DEALER.prices[v.type] || 30000), M = v.mods || {};
    let s = 20 + 30 * clamp(Math.log10(price / 15000) / Math.log10(80), 0, 1);
    const fin = { stock: 0, gloss: 3, metallic: 4, satin: 5, matte: 5, pearl: 7, candy: 8, flake: 8, chameleon: 11, chrome: 12 }[M.finish || 'stock'] || 0;
    s += fin;
    if (M.livery && M.livery !== 'none') s += 4;
    if (M.rim) s += 4;
    for (const k of ['spoiler', 'front', 'skirts']) if (M[k] && M[k] !== 'stock') s += 3;
    if (M.stance) s += 2 + M.stance;
    if (M.neon) s += 3;
    if (M.tint) s += 1;
    // kept: clean and straight
    s -= 18 * clamp(v.dirt || 0, 0, 1) + 8 * clamp(v.mud || 0, 0, 1);
    s -= 25 * clamp(1 - (v.health || 1000) / 1000, 0, 1);
    return Math.round(clamp(s, 5, 100));
  },
  // ---------- you ----------
  atEntry() { const v = Player.vehicle; return this.built && v && !this.mine && Math.hypot(v.x - this.entry.x, v.z - this.entry.z) < 7 && v.speed < 3; },
  atCoffee() { return this.built && !Player.vehicle && Player.state === 'foot' && this.coffeeAt && Math.hypot(Player.x - this.coffeeAt.x, Player.z - this.coffeeAt.z) < 2.2; },
  prompt(key) {
    if (this.atEntry()) {
      const v = Player.vehicle;
      if (!this.canShow(v)) return 'Cars & Coffee: cars only (not that)';
      return Time.hour >= SHOW.judge ? 'Cars & Coffee: the judging\'s done for today' : `${key('T')} Enter your ${v.t.name} in the show ($${SHOW.entry})`;
    }
    if (this.atCoffee()) return `${key('E')} A coffee from the truck ($${SHOW.coffee})`;
    return null;
  },
  canShow(v) { return !!v && !v.t.air && !v.t.boat && !v.t.moto && !v.t.bus && !v.t.tracked && !v.policeUnit && !v.t.mil; },
  // (in the car: T, as at the street races)
  tryT() {
    if (!this.atEntry()) return false;
    {
      const v = Player.vehicle;
      if (!this.canShow(v) || Time.hour >= SHOW.judge) return true;
      if (!Money.pay(SHOW.entry)) { HUD.toast('Not enough money for the entry'); return true; }
      Audio.cash && Audio.cash();
      this.enter(v);
      return true;
    }
  },
  interact() {
    if (this.atCoffee()) {
      if (!Money.pay(SHOW.coffee)) { HUD.toast('Not enough money'); return true; }
      Player.health = Math.min(Player.maxHealth || 100, Player.health + 3);
      Audio.cash && Audio.cash();
      HUD.toast('A flat white from the truck. Good coffee, too.');
      return true;
    }
    return false;
  },
  // into the line: a moment's dark, your car parked in its spot, you beside it
  enter(v) {
    const sp = this.mySpot;
    this.mine = v; v.showEntry = true;
    Acts.fade(1);
    Game.later(0.5, () => {
      if (Player.vehicle === v) Game.exitVehicle(true);
      v.x = sp.p.x; v.z = sp.p.z; v.h = sp.h; v.vx = v.vz = v.w = 0; v.parked = true;
      const q = StreetRace.at(this.meet, sp.u + 1.5, sp.lat + Math.sign(sp.lat) * 2.6);
      Player.place(q.x, q.z, this.meet.h);
      Acts.fade(0);
      const left = Math.max(0, SHOW.judge - Time.hour);
      HUD.toast(`Your ${v.t.name}'s in the show. The judges come round at noon${left > 0.05 ? ` (in ${Math.round(left * 60)} min)` : ''}`);
      HUD.say('Host', pick(['Nice! You\'re in the line. Judging\'s at twelve.', 'Love it. Park it there, judges at noon.', 'Ooh. Good luck.']), 3.5);
    });
  },
  // noon: the judges' pick
  judge() {
    if (!this.cars.length) return;
    const field = this.cars.filter(v => !v.removed).map(v => ({ v, s: v.showScore, name: v.showOwner }));
    const mine = this.mine && !this.mine.removed && !this.mine.dead && Math.hypot(this.mine.x - this.mySpot.p.x, this.mine.z - this.mySpot.p.z) < 6;
    if (mine) field.push({ v: this.mine, s: this.score(this.mine), you: true });
    field.sort((a, b) => b.s - a.s);
    const place = field.findIndex(f => f.you);
    const top = field[0];
    const near = Math.hypot(Player.x - this.meet.sx, Player.z - this.meet.sz) < 200;
    if (place === 0) {
      Game.addCash(SHOW.prize);
      const R = Save.d.show = Save.d.show || { wins: 0, entries: 0 }; R.wins++; R.entries++; Save.write();
      HUD.big && HUD.big('Best in Show!', `Your ${this.mine.t.name} (${top.s} points). $${SHOW.prize.toLocaleString()} and a trophy for the garage`, 'ok');
    } else if (mine) {
      const R = Save.d.show = Save.d.show || { wins: 0, entries: 0 }; R.entries++; Save.write();
      const you = field[place];
      HUD.big && HUD.big(place < 3 ? `${place + 1}${place === 1 ? 'nd' : 'rd'} place` : 'Not this week', `Your ${this.mine.t.name}: ${you.s} points. Best in Show went to ${top.name}'s ${top.v.t.name} (${top.s})`, place < 3 ? 'ok' : '');
    } else if (near) HUD.toast(`Cars & Coffee: Best in Show to ${top.name}'s ${top.v.t.name}`);
  },
};
