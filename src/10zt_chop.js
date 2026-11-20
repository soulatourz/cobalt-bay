// ============================================================
// (V61) Where stolen cars go. Larkspur won't buy back its own, and Dee only takes the one model he's after, at a
// flat export price. Now, down at the docks:
//  - Bayside Auto Salvage, a roll-up door on a warehouse by the docks road (just short of the quay). Stop a car at
//    it with no police after you and they'll take it, no questions asked: chopped for parts, for what it's worth less
//    $100,000, in cash (a fifth of what it's worth for the cheaper ones, where that would leave next to nothing).
//    What it's worth: its showroom price, less for the dents. Or new papers: new plates and a new VIN, for a tenth of
//    its price; two days on it's in your garage at home, clean, and any dealer will buy it (Larkspur too).
//  - Export orders: buyers overseas after particular cars (the high-end ones; now and then in a particular colour).
//    Stop one at the open container on the quay, in good shape, before the ship sails (every other morning at six):
//    90% of its showroom price wired to your account, 105% in the colour they asked for.
// ============================================================
const CHOP = {
  under: 100000, floor: 0.2,                 // the chop: what it's worth less $100,000, or a fifth of it
  papers: 0.1, papersH: 48,                  // new papers: a tenth of its price, two days
  exp: 0.9, expCol: 1.05, minHealth: 750,    // export: 90% of its price, 105% in the colour asked; in good shape
  every: 48, sailHour: 6, n: 3,              // a ship every other morning at six, three cars on its list
  // the roll-up door, on the north wall of the warehouse at the end of the docks road (you stop on the sidewalk)
  yard: { x: 1410, z: 728.9, wallZ: 732, w: 5.2, h: 4.4 },
  // the open container on the quay, its doors toward the road (you stop in front of them)
  // (V66: on the east quay, which moved out with the grid's east edge: where it stood is a block of Las Palmas now)
  box: { x0: W + 12, x1: W + 24.2, z: 706, w: 2.44, h: 2.6, stop: { x: W + 9.4, z: 706 } },
  types: [['orafo', 0.5], ['hyper', 0.9], ['ombra', 0.9], ['super', 1.3], ['coupe', 1.3], ['ssedan', 1.5], ['sports', 1.5], ['muscle', 1], ['suv', 1]],
};
const Chop = {
  latch: false, boxLatch: false, built: false,
  init() {},
  reset() { this.latch = false; this.boxLatch = false; },
  now() { return Heist.hours(); },
  price(type) { return (typeof DEALER !== 'undefined' && DEALER.prices[type]) || 0; },
  cond(v) { return clamp((v.health || 0) / 1000, 0, 1); },
  worth(v) { return Math.round(this.price(v.type) * (0.6 + 0.4 * this.cond(v)) / 50) * 50; },
  chopPay(v) { const w = this.worth(v); return Math.round(Math.max(w - CHOP.under, w * CHOP.floor) / 50) * 50; },
  fee(v) { return Math.round(this.price(v.type) * CHOP.papers / 50) * 50; },
  name(type) { return (VTYPES[type] && VTYPES[type].name) || 'car'; },
  colOf(v) { return ((v.mods && v.mods.color0) || v.color || '').toLowerCase(); },
  // the garage record of a car of yours, if it is one
  rec(v) { return v && v.owned ? Save.d.home.cars.find(c => c.id === v.owned) : null; },
  // a car that isn't rightly yours: taken off the street, or off Larkspur's lot (kept or not)
  stolen(v) { const c = this.rec(v); return !c || c.stolen === 'larkspur' || !!v.dealerStolen; },
  // (V61) the cash van you took whole, while it's still got the cash in it
  cashVan(v) { const E = typeof Events !== 'undefined' && Events.active; return E && E.kind === 'cashvan' && E.van === v && E.taken && !E.cash ? E : null; },
  why(v) {
    if (!v || v.dead) return 'That one\'s dead. We don\'t take scrap.';
    if (v.missionCar) return 'Not that one. Too many people looking for it.';
    if (v.testDrive) return 'A dealer\'s test car? It\'s got a tracker in it. No.';
    if (v.policeUnit || v.t.air || v.t.boat || v.t.tracked || v.t.moto || !this.price(v.type)) return 'We don\'t touch those.';
    return null;
  },
  // ---------- the salvage yard ----------
  atYard() {
    const v = Player.vehicle, Y = CHOP.yard;
    return !!v && Player.state === 'car' && d2(v.cx, v.cz, Y.x, Y.z) < 3.4 * 3.4 && Math.abs(v.speed) < 1.5;
  },
  yardTick() {
    const v = Player.vehicle, Y = CHOP.yard;
    if (!v) { this.latch = false; return; }
    const d = Math.hypot(v.cx - Y.x, v.cz - Y.z);
    if (d > 7) this.latch = false;
    if (this.latch || HUD.shopOpen || !this.atYard()) return;
    this.latch = true;
    if (Police.heatLevel > 0) { HUD.toast('The door stays down. "Not with the police on you. Lose them first."'); Audio.dry(); return; }
    this.open(v);
  },
  open(v) {
    const T = this.name(v.type);
    HUD.openShop('custom', { title: 'Bayside Auto Salvage', sub: `Two men in overalls walk round the ${T}. "Nice. What do you want done with it?"`, items: () => this.items(v) });
    HUD.hint('chop', 'Bayside Auto Salvage takes any car, no questions asked: what it\'s worth (its showroom price, less the dents) less $100,000, or a fifth of it for cheaper cars. New papers make a stolen car clean: any dealer will buy it.');
  },
  items(v) {
    const out = [], why = this.why(v), T = this.name(v.type);
    // (a cash van: they'll cut the back open for you, and keep the van)
    if (this.cashVan(v)) {
      out.push({ id: 'cut', name: 'Cut the back open', desc: 'A torch through the back doors: the cash inside is yours, they keep the van, and nobody saw anything', price: 0, btnText: 'Cut it', custom: () => this.cutVan(v) });
      out.push({ id: 'leave', name: 'Drive off', desc: 'Not today', price: 0, btnText: 'Leave', custom: () => {} });
      return out;
    }
    if (why) { out.push({ id: 'no', name: 'They shake their heads', desc: why, price: 0, btnText: 'Leave', custom: () => {} }); return out; }
    // (V124: a tracker in it: they'll pull it, and you keep the car)
    const tr = CarTheft.pullItem(v); if (tr) out.push(tr);
    const w = this.worth(v), pay = this.chopPay(v), under = w - CHOP.under > w * CHOP.floor;
    out.push({ id: 'chop', name: `Chop the ${T} for parts`, desc: `It's worth ${fmtMoney(w)}${this.cond(v) < 0.99 ? ' with the dents' : ''}: they pay ${under ? 'that less $100,000' : 'a fifth of that'}, in cash, and it's in pieces by morning`, price: 0, btnText: fmtMoney(pay), custom: () => this.chop(v, pay) });
    if (this.stolen(v)) {
      const fee = this.fee(v), c = this.rec(v), room = !!c || Homes.garageCount() < EST.bays.length;
      out.push({ id: 'papers', name: 'New papers', desc: room ? 'New plates and a new VIN. Two days, then it\'s in your garage at home, clean: any dealer will buy it' : `Your garage at home is full (${EST.bays.length} cars): make room first`, price: fee, ok: room, custom: () => this.papers(v) });
    }
    out.push({ id: 'leave', name: 'Drive off', desc: 'Not today', price: 0, btnText: 'Leave', custom: () => {} });
    return out;
  },
  // out of the car and onto the sidewalk beside the door; the car goes inside
  handOver(v) {
    const Y = CHOP.yard;
    Game.exitVehicle(true);
    if (!v.removed) v.remove();
    Player.place(Y.x - 4.2, Y.z - 0.6, Math.PI);
    CameraRig.yaw = Math.PI * 2; CameraRig.pitch = 0.15;
    if (Police.suspectCar === v) Police.suspectCar = null;
    Game.fade && Game.fade(0.8);
    Audio.door && Audio.door(true, Y.x, Y.wallZ);
  },
  chop(v, pay) {
    const T = this.name(v.type), c = this.rec(v), H = Save.d.home;
    this.handOver(v);
    if (c) { H.cars = H.cars.filter(k => k !== c); Homes.cars.delete(c.id); }
    Game.addCash(pay); Audio.cash();
    Save.d.stats.chopped = (Save.d.stats.chopped || 0) + 1;
    Save.d.stats.chopCash = (Save.d.stats.chopCash || 0) + pay;
    HUD.big('Chopped', `The ${T}, in pieces by morning · ${fmtMoney(pay)} in cash`, 'good');
    Save.write();
  },
  papers(v) {
    const T = this.name(v.type), H = Save.d.home;
    let c = this.rec(v);
    if (!c) {
      const bay = Homes.freeBay(EST.cx, EST.cz);
      c = { id: H.nextId++, type: v.type, color: (v.mods && v.mods.color0) || v.color, bay };
      if (v.mods) c.mods = JSON.parse(JSON.stringify(v.mods));
      H.cars.push(c);
    }
    c.papers = this.now() + CHOP.papersH;
    Homes.cars.delete(c.id);
    this.handOver(v);
    Save.d.stats.papers = (Save.d.stats.papers || 0) + 1;
    HUD.big('New papers', `The ${T}: new plates, a new VIN. In your garage at home on ${this.day(c.papers)}, clean`, 'good');
    Save.write();
  },
  day(h) { const d = Math.floor(h / 24); return d === (Save.d.day || 0) + 1 ? 'tomorrow' : Time.weekday(d); },
  // (two days on: home, clean)
  papersTick() {
    const now = this.now();
    for (const c of Save.d.home.cars || []) {
      if (!c.papers || now < c.papers) continue;
      c.papers = null; c.stolen = null; c.clean = true;
      HUD.toast(`Your ${this.name(c.type)} is home with new papers: clean. Any dealer will buy it now.`);
      Save.write();
    }
  },
  cutVan(v) {
    const E = this.cashVan(v); if (!E) return;
    const amt = randi(200, 320) * 10;
    E.cash = { taken: true };
    E.van = null;
    this.handOver(v);
    Game.addCash(amt); Audio.cash();
    Save.d.stats.vansCut = (Save.d.stats.vansCut || 0) + 1;
    HUD.toast(`Sparks, the back doors fall in, and there it is: ${fmtMoney(amt)}, in bags. The van's theirs now.`);
    Save.write();
  },
  // ---------- the cash van you took whole: the back doors, once the police have lost you ----------
  vanAt() {
    const E = typeof Events !== 'undefined' && Events.active;
    if (!E || E.kind !== 'cashvan' || !E.taken || E.cash) return null;
    const v = E.van, P = Player;
    if (!v || v.removed || v.dead || P.vehicle || P.state !== 'foot' || Acts.cur) return null;
    const [rx, rz] = v.local(0, -v.t.L / 2 - 0.7);
    return d2(rx, rz, P.x, P.z) < 2.4 * 2.4 ? { E, v } : null;
  },
  vanPrompt(key) { const o = this.vanAt(); if (!o) return null; return Police.heatLevel > 0 ? 'Lose the police first: the doors take a minute' : `${key('E')} Break open the back doors`; },
  vanInteract() {
    const o = this.vanAt(); if (!o) return false;
    if (Police.heatLevel > 0) { HUD.toast('Not with the police after you: the doors take a minute.'); Audio.dry(); return true; }
    const { E, v } = o;
    Game.fade && Game.fade(1.0);
    Audio.door && Audio.door(true, v.x, v.z);
    Game.later(0.6, () => {
      if (E.cash || Events.active !== E) return;
      const [x, z] = v.local(0, -v.t.L / 2 - 1.3);
      E.cash = Pickups.spawn('cash', x, z, { amount: randi(200, 320) * 10, life: 150 });
      HUD.toast('A tyre iron, a lot of noise, and the back doors give. The cash is on the ground.');
    });
    return true;
  },
  // ---------- export orders ----------
  E() {
    const E = Save.d.exp || (Save.d.exp = { sail: 0, list: [], shipped: 0 });
    if (this.now() >= E.sail) this.ship(E);
    return E;
  },
  ship(E) {
    const now = this.now(), had = E.sail > 0;
    // the next sailing: six in the morning, every other day, at least half a day off
    let s = Math.floor(now / CHOP.every) * CHOP.every + CHOP.sailHour;
    while (s < now + 12) s += CHOP.every;
    E.sail = s; E.list = [];
    const pool = CHOP.types.slice();
    for (let k = 0; k < CHOP.n && pool.length; k++) {
      let r = Math.random() * pool.reduce((a, t) => a + t[1], 0), i = 0;
      for (; i < pool.length - 1; i++) { r -= pool[i][1]; if (r <= 0) break; }
      const [type] = pool.splice(i, 1)[0];
      const col = Math.random() < 0.4 ? pick(MOD_COLORS) : null;
      E.list.push({ type, col: col ? col[1].toLowerCase() : null, colName: col ? col[0] : null });
    }
    if (had) HUD.toast(`New export orders on the quay: ${this.listText(E)}. The ship sails ${this.when(E.sail)}.`);
  },
  when(s) { return `${this.day(s)} at 6 am`; },
  orderPay(o, v) { const p = this.price(o.type), hit = !!o.col && v && this.colOf(v) === o.col; return Math.round(p * (hit ? CHOP.expCol : CHOP.exp) / 50) * 50; },
  orderText(o) { return `${this.name(o.type)}${o.colName ? ` in ${o.colName}` : ''} (${fmtMoney(Math.round(this.price(o.type) * (o.col ? CHOP.expCol : CHOP.exp) / 50) * 50)})`; },
  listText(E) { return E.list.length ? E.list.map(o => this.orderText(o)).join(', ') : 'nothing more this sailing'; },
  atBox() {
    const v = Player.vehicle, B = CHOP.box;
    if (!v || Player.state !== 'car' || Math.abs(v.speed) > 1.5) return false;
    // at the doors, or nosed in
    return d2(v.cx, v.cz, B.stop.x, B.stop.z) < 3.4 * 3.4 || (v.cx > B.x0 - 1 && v.cx < B.x1 && Math.abs(v.cz - B.z) < 1.6);
  },
  boxTick() {
    const v = Player.vehicle, B = CHOP.box;
    if (!v) { this.boxLatch = false; return; }
    if (Math.hypot(v.cx - B.stop.x, v.cz - B.stop.z) > 8 && !(v.cx > B.x0 - 1 && v.cx < B.x1 && Math.abs(v.cz - B.z) < 2)) this.boxLatch = false;
    if (this.boxLatch || !this.atBox()) return;
    this.boxLatch = true;
    const E = this.E(), T = this.name(v.type);
    if (Police.heatLevel > 0) { HUD.toast('"Not with the police on you. They\'d have the whole ship searched."'); Audio.dry(); return; }
    if (this.why(v)) { HUD.toast(`"${this.why(v)}"`); Audio.dry(); return; }
    const o = E.list.find(o => o.type === v.type);
    if (!o) { HUD.toast(`The ${T} isn't on the list. This sailing they want: ${this.listText(E)}.`); Audio.dry(); return; }
    if ((v.health || 0) < CHOP.minHealth) { HUD.toast(`"The buyer wants it in good shape." Get the ${T} fixed first (Marlow Motors does it).`); Audio.dry(); return; }
    this.load(v, o);
  },
  load(v, o) {
    const E = this.E(), T = this.name(v.type), pay = this.orderPay(o, v), hit = !!o.col && this.colOf(v) === o.col, c = this.rec(v), H = Save.d.home, B = CHOP.box;
    Game.exitVehicle(true);
    if (!v.removed) v.remove();
    if (c) { H.cars = H.cars.filter(k => k !== c); Homes.cars.delete(c.id); }
    if (Police.suspectCar === v) Police.suspectCar = null;
    Player.place(B.stop.x - 1.5, B.z + 3.2, Math.PI / 2);
    CameraRig.yaw = -Math.PI / 2; CameraRig.pitch = 0.15;
    Game.fade && Game.fade(0.8);
    E.list = E.list.filter(k => k !== o);
    E.shipped = (E.shipped || 0) + 1;
    Save.d.bank = (Save.d.bank || 0) + pay;
    Audio.cash();
    Save.d.stats.exported = (Save.d.stats.exported || 0) + 1;
    HUD.big('Loaded for export', `The ${T}${hit ? `, in ${o.colName} as asked` : ''} · ${fmtMoney(pay)} wired to your account`, 'good');
    Save.write();
  },
  // ---------- on the map ----------
  blips() {
    const Y = CHOP.yard, B = CHOP.box, E = this.E();
    return [
      { x: Y.x, z: Y.z, glyph: '⚙', color: '#d8742a', small: true, name: 'Bayside Auto Salvage', desc: 'Takes any car, no questions asked: what it\'s worth less $100,000 (a fifth, for cheaper ones), cash · new papers' },
      { x: B.stop.x, z: B.z, glyph: '▣', color: '#4aa8d8', small: true, name: 'Export container', desc: `Ship sails ${this.when(E.sail)} · wanted: ${this.listText(E)}` },
    ];
  },
  // ---------- each frame ----------
  update(dt) {
    if (Game.state !== 'play' || !Game.started) return;
    this.E();
    this.build();
    this.yardTick();
    this.boxTick();
    this.tT = (this.tT || 0) - dt;
    if (this.tT <= 0) { this.tT = 2; this.papersTick(); }
  },
  // ---------- what you see: the door and the sign; the container, its doors open ----------
  build() {
    if (this.built) return;
    this.built = true;
    const Y = CHOP.yard, pb = new PBRBuilder(), wz = Y.wallZ - 0.06;
    // the roll-up door: ribbed steel in a frame, oil stains on the sidewalk in front
    pb.box(Y.x - Y.w / 2 - 0.2, Y.x + Y.w / 2 + 0.2, 0, Y.h + 0.25, wz - 0.03, wz, _ic('#3a3d42'), [0.5, 0.6]);
    for (let y = 0.1; y < Y.h; y += 0.22) pb.box(Y.x - Y.w / 2, Y.x + Y.w / 2, y, y + 0.16, wz - 0.07, wz - 0.03, _ic('#8a8e92'), [0.45, 0.65]);
    pb.box(Y.x - 1.2, Y.x + 1.6, 0.02, 0.025, Y.z - 1.2, Y.z + 1.4, _ic('#26272a'), [0.2, 0]);
    // the open container
    const B = CHOP.box, h = B.h, z0 = B.z - B.w / 2, z1 = B.z + B.w / 2, col = _ic('#c8582a'), rm = [0.55, 0.45];
    pb.box(B.x0, B.x1, 0, 0.04, z0, z1, _ic('#4a3a2c'), [0.8, 0]);
    pb.box(B.x0, B.x1, h - 0.06, h, z0, z1, col, rm);
    pb.box(B.x0, B.x1, 0.12, h - 0.06, z0, z0 + 0.06, col, rm);
    pb.box(B.x0, B.x1, 0.12, h - 0.06, z1 - 0.06, z1, col, rm);
    pb.box(B.x1 - 0.06, B.x1, 0.12, h - 0.06, z0, z1, col, rm);
    // (ribs along its sides, and the two doors swung out toward the road)
    for (let x = B.x0 + 0.3; x < B.x1; x += 0.6) { pb.box(x, x + 0.08, 0.12, h - 0.06, z0 - 0.03, z0, col, rm); pb.box(x, x + 0.08, 0.12, h - 0.06, z1, z1 + 0.03, col, rm); }
    pb.box(B.x0 - 1.18, B.x0, 0.05, h - 0.05, z0 - 0.07, z0 - 0.02, col, rm);
    pb.box(B.x0 - 1.18, B.x0, 0.05, h - 0.05, z1 + 0.02, z1 + 0.07, col, rm);
    for (const zz of [z0 - 0.09, z1 + 0.04]) for (const yy of [0.5, h - 0.7]) pb.box(B.x0 - 1.0, B.x0 - 0.2, yy, yy + 0.05, zz, zz + 0.05, _ic('#9a9ea2'), [0.3, 1]);
    const m = new THREE.Mesh(pb.build(), pbrMaterial({ key: 'chop', mat: { envMapIntensity: 0.7 } }));
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // the container's walls are solid
    for (const b of [[B.x0, B.x1, z0 - 0.05, z0 + 0.06], [B.x0, B.x1, z1 - 0.06, z1 + 0.05], [B.x1 - 0.1, B.x1, z0, z1]]) {
      const o = { x0: b[0], x1: b[1], z0: b[2], z1: b[3], h, kind: 'container', isBox: true };
      City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1);
    }
    // the sign over the door
    const tex = canvasTex(1024, 192, (g) => {
      g.fillStyle = '#1c2a3a'; g.fillRect(0, 0, 1024, 192);
      g.fillStyle = '#f2c12e'; g.fillRect(0, 0, 1024, 14); g.fillRect(0, 178, 1024, 14);
      g.fillStyle = '#f4f1ea'; g.font = 'bold 92px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('BAYSIDE AUTO SALVAGE', 512, 86);
      g.fillStyle = '#f2c12e'; g.font = 'bold 34px sans-serif'; g.fillText('PARTS · SCRAP · CASH PAID', 512, 154);
    }, true, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2), new THREE.MeshBasicMaterial({ map: tex }));
    sign.position.set(Y.x, Y.h + 1.05, wz - 0.1); sign.rotation.y = Math.PI;
    scene.add(sign);
  },
};
