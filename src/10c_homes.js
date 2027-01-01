// ============================================================
// Home: the mansion in the hills. Sleep (saves the game and heals you), change clothes, work out in the
// garage gym (you watch the whole session, or skip it), throw a house party, and keep your cars: park one in the
// garage, get out, and it's yours. A helicopter lives on the pad in the motor court (land one there and it's
// yours too). Rocco the dog lives here; tell him to come along and he follows you, even into the car.
// ============================================================
const OUTFITS = [
  { name: 'Street', desc: 'The usual: tee, jeans, white sneakers', look: { topKind: 2, sleeve: 0.22, neck: 0.06, straight: true } },
  { name: 'Tailored suit', desc: 'Charcoal suit over a white shirt', look: { jacket: true, jacketCol: '#23262c', shirt: '#f2f0ea', collar: true, neck: 3.08, topKind: 1, hemY: 1.0, pants: '#23262c', bottomKind: 1, long: true, straight: true, shoe: 'dress', shoes: '#141414', sole: '#141414', belt: '#141414' } },
  { name: 'Linen summer', desc: 'Loose linen shirt and shorts', look: { shirt: '#e9e2d0', collar: true, neck: 3.12, topKind: 1, sleeve: 0.7, pants: '#c9b896', bottomKind: 1, shorts: true, looseShorts: true, straight: false, shoe: 'dress', shoes: '#8a6a4a', sole: '#e9e2d0', glasses: true } },
  { name: 'Night out', desc: 'Black leather jacket, black jeans', look: { jacket: true, jacketCol: '#141414', shirt: '#2a2b2f', pants: '#16171a', bottomKind: 0, straight: true, shoe: 'boot', shoes: '#141414', sole: '#1a1a1a' } },
  { name: 'Tracksuit', desc: 'Navy track jacket and pants', look: { jacket: true, jacketCol: '#1d2c4a', shirt: '#f2f0ea', pants: '#1d2c4a', bottomKind: 2, bottomEase: 0.9, long: true, shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea' } },
  { name: 'Beach', desc: 'Open shirt, board shorts, sunglasses', look: { shirt: '#2f8a8a', collar: true, neck: 3.35, topKind: 1, pattern: 1, accent: '#e9e2d0', pants: '#e8a33a', bottomKind: 1, shorts: true, looseShorts: true, straight: false, shoe: 'sneaker', shoes: '#1a1a1a', sole: '#e8e6e0', glasses: true } },
];
const Homes = {
  cars: new Map(), near: false, party: null, nearSpot: null, dogCalled: false,
  init() {
    this.initSave();
    Dog.init();
  },
  // a new game: the house's records start over (the old cars go, the gifts and the three cars come back)
  resetSave() {
    for (const [id, v] of this.cars) if (!v.removed && !v.isPlayer) v.remove();
    this.cars.clear();
    if (this.party) this.endParty(true);
    this.initSave();
    this.wear(Save.d.home.outfit || 0, true);
    Dog.state = 'home';
    this.near = false;
  },
  initSave() {
    const d = Save.d;
    if (!d.home) d.home = {};
    const H = d.home;
    if (H.outfit === undefined) H.outfit = 0;
    if (!H.cars) {
      // the garage comes with three cars
      H.cars = [
        { id: 1, type: 'hyper', color: '#121315', bay: 0 },
        { id: 2, type: 'super', color: '#b0161a', bay: 1 },
        { id: 3, type: 'suv', color: '#1c1e21', bay: 4 },
      ];
      H.nextId = 4;
    }
    if (H.dogWith === undefined) H.dogWith = false;
    if (H.lastGym === undefined) H.lastGym = -1e9;
    // the gifts that came with this version: a helicopter on the pad, a tank and an IFV in the garage (once a save)
    if (!H.gift24) {
      H.gift24 = true;
      if (!H.cars.some(c => c.bay === 'pad')) H.cars.push({ id: H.nextId++, type: 'privheli', color: '#ffffff', bay: 'pad' });
      for (const [type, color] of [['tank', '#5a5c40'], ['ifv', '#8a8466']]) {
        const bay = this.giftBay();
        if (bay >= 0) H.cars.push({ id: H.nextId++, type, color, bay });
      }
      Save.giftNote = true;
    }
    // V37: the two new exotics, delivered to the garage (if there's room)
    if (!H.gift37) {
      H.gift37 = true;
      const got = [];
      for (const [type, color] of [['ombra', '#e8b21e'], ['orafo', '#0e4a4a']]) {
        const bay = this.giftBay();
        if (bay >= 0) { H.cars.push({ id: H.nextId++, type, color, bay }); got.push(VTYPES[type].name); }
      }
      Save.carsNote = got;
    }
    this.gift99();
    if (H.outfit) this.wear(H.outfit, true);
  },
  blips() {
    return [{ x: EST.front.x + 6, z: EST.front.z, glyph: '', house: true, color: '#7be093', big: true, name: 'Home', desc: 'Your house: the garage, your clothes, the dog' }];
  },
  spawnAtHome() {
    const s = EST.spawn;
    Player.place(s.x, s.z, s.h);
    CameraRig.yaw = s.h + Math.PI;
    Dog.placeNear(s.x - 2, s.z + 1.5);
  },
  // ---------- the garage ----------
  bayPos(i) {
    if (i === 'pad') { const P = EST.pad; return { x: P.x, z: P.z, h: P.h, pad: true }; }
    const b = EST.bays[i]; return { x: b[0], z: b[1], h: 0 };
  },
  // where a vehicle's centre of mass goes so that its body sits square in the bay
  bayAt(c) { const p = this.bayPos(c.bay), T = VTYPES[c.type], mo = (T && T.mo) || 0; return { x: p.x - Math.sin(p.h) * mo, z: p.z - Math.cos(p.h) * mo, h: p.h, pad: p.pad }; },
  // V100: the Solenne GT (the artist-made car, 06z_realcar.js) delivered to the garage, once its model is in
  gift99() {
    const H = Save.d.home;
    if (!H || !H.cars || H.gift99 || typeof RealCar === 'undefined' || !RealCar.has('solenne')) return;
    const bay = this.giftBay(); if (bay < 0) return;
    H.gift99 = true;
    H.cars.push({ id: H.nextId++, type: 'solenne', color: '#8e0f1c', bay });
    Save.carsNote = (Save.carsNote || []).concat(['the Solenne GT']);
    Save.write();
  },
  // a free bay for a gift: the middle of the front row first (the first thing you see as you walk in)
  giftBay() {
    const used = new Set(Save.d.home.cars.map(c => c.bay));
    for (const i of [5, 6, 2, 3, 7, 0, 1, 4]) if (i < EST.bays.length && !used.has(i)) return i;
    // (then the gallery behind the house, V64)
    for (let i = 8; i < EST.bays.length; i++) if (!used.has(i)) return i;
    return -1;
  },
  garageCount() { return Save.d.home.cars.filter(c => c.bay !== 'pad').length; },
  freeBay(x, z, except) {
    const used = new Set(Save.d.home.cars.filter(c => c !== except).map(c => c.bay));
    let best = -1, bd = Infinity;
    EST.bays.forEach((b, i) => { if (used.has(i)) return; const dd = d2(b[0], b[1], x, z); if (dd < bd) { bd = dd; best = i; } });
    return best;
  },
  spawnCars() {
    for (const c of Save.d.home.cars) {
      // (one that's been towed waits at the impound lot till it's paid for; one getting new papers, at the salvage yard: V61)
      if (c.impound || c.papers) continue;
      const v = this.cars.get(c.id);
      if (v && !v.removed) continue;
      const p = this.bayAt(c);
      let blocked = false;
      for (const o of Vehicles.list) if (d2(o.cx, o.cz, EST.pad.x, EST.pad.z) < (p.pad ? 36 : 0) || d2(o.x, o.z, p.x, p.z) < 9) { blocked = true; break; }
      if (blocked) continue;
      const nv = Vehicles.spawn(c.type, p.x, p.z, p.h, { parked: true, color: c.color });
      // (everything a tuning garage fitted to it)
      if (c.mods) Mods.apply(nv, JSON.parse(JSON.stringify(c.mods)));
      this.own(nv, c);
    }
  },
  own(v, c) {
    v.owned = c.id; v.counted = true; v.alarm = false; v.missionCar = false;
    v.fuel = c.fuel !== undefined ? c.fuel : 1;
    // (and as dirty as you left it, its tyres and its miles)
    Dirt.load(v, c);
    Wear.load(v, c);
    if (c.groc && c.groc.bags) v.groc = { items: c.groc.items.map(e => e.slice()), bags: c.groc.bags };
    // your own armour: nobody at the base is missing it
    v.milChecked = true; v.offPost = true;
    this.cars.set(c.id, v);
  },
  despawnCars() {
    for (const [id, v] of this.cars) if (!v.removed && !v.isPlayer && d2(v.x, v.z, EST.cx, EST.cz) < 120 * 120) { v.remove(); this.cars.delete(id); }
  },
  // a car left standing in the garage becomes one of yours
  checkStore() {
    const v = this.lastCar;
    if (!v || v.removed || v.dead || v.isPlayer || v.policeUnit) return;
    // (a dealer's test car isn't yours to keep, while it's out on its test drive)
    if (v.testDrive) return;
    if (v.t.air) { if (v.t.air === 'heli' && d2(v.cx, v.cz, EST.pad.x, EST.pad.z) < 8 * 8) this.storeHeli(v); return; }
    if (!inGarage(v.x, v.z) || v.speed > 1) return;
    // (a car stolen off the dealer's lot is hot: not while the police are still after it)
    if (v.dealerStolen && Police.heatLevel > 0) { HUD.hint('hotcar', 'The police are still after this car: lose them first, then it\'s yours.'); return; }
    this.lastCar = null;
    const fromDealer = !!v.dealerStolen;
    if (fromDealer) { v.dealerStolen = false; Save.d.stats.dealerKept = (Save.d.stats.dealerKept || 0) + 1; }
    const H = Save.d.home;
    let c = v.owned ? H.cars.find(k => k.id === v.owned) : null;
    if (!c) {
      if (this.garageCount() >= EST.bays.length) { HUD.toast(`The garage is full (${EST.bays.length} cars)`); return; }
      const bay = this.freeBay(v.x, v.z);
      c = { id: H.nextId++, type: v.type, color: (v.mods && v.mods.color0) || v.color, bay };
      if (v.mods) c.mods = JSON.parse(JSON.stringify(v.mods));
      // (Larkspur would know it if you tried to sell it back to them)
      if (fromDealer) c.stolen = 'larkspur';
      H.cars.push(c);
      this.own(v, c);
      HUD.big('Stored in your garage', `${v.t.name} · ${this.garageCount()} of ${EST.bays.length} bays`, 'good');
      Audio.cash();
    } else {
      const bay = this.freeBay(v.x, v.z, c);
      if (bay >= 0) c.bay = bay;
      // (a new colour from Marlow, or new work from a tuning garage, comes home with it)
      c.color = (v.mods && v.mods.color0) || v.color;
      if (v.mods) c.mods = JSON.parse(JSON.stringify(v.mods));
      HUD.toast(`${v.t.name} parked at home`);
    }
    Dirt.store(v, c);
    Wear.store(v, c);
    c.groc = v.groc && v.groc.bags ? { items: v.groc.items.map(e => e.slice()), bags: v.groc.bags } : null;
    // straighten it up in its bay
    const p = this.bayAt(c);
    if (d2(v.x, v.z, p.x, p.z) < 5 * 5) { v.x = p.x; v.z = p.z; v.h = p.h; v.vx = v.vz = v.w = 0; }
    Save.write();
  },
  // a helicopter set down on the pad and left there: yours if the pad is free, back in its place if it was yours
  storeHeli(v) {
    if (v.speed > 1 || !v.onGround) return;
    this.lastCar = null;
    const H = Save.d.home;
    const c = v.owned ? H.cars.find(k => k.id === v.owned) : null;
    if (c) { HUD.toast(`${v.t.name} back on the pad`); Save.write(); return; }
    const padCar = H.cars.find(k => k.bay === 'pad');
    if (padCar) {
      const pv = this.cars.get(padCar.id);
      if (pv && !pv.removed && !pv.dead) { HUD.toast(`Your ${VTYPES[padCar.type].name} is still out: the pad is its spot`); return; }
      H.cars.splice(H.cars.indexOf(padCar), 1); this.cars.delete(padCar.id);
    }
    const nc = { id: H.nextId++, type: v.type, color: v.color, bay: 'pad' };
    H.cars.push(nc);
    this.own(v, nc);
    HUD.big('Your helicopter now', `${v.t.name} · it lives on the pad at home`, 'good');
    Audio.cash();
    Save.write();
  },
  // ---------- wardrobe ----------
  wardrobeItems() {
    // (each with how clean it is: what needs a wash is in the hamper)
    const st = i => { const k = Laundry.keyOf(i), H = Save.d.home, r = H.dirt && H.dirt[k]; const t = r ? Laundry.state(r) : 'clean'; return t === 'clean' ? '' : t === 'worn' ? ' · worn' : (Save.d.home.outfit === i ? ' · dirty' : ' · dirty, in the hamper'); };
    const out = OUTFITS.map((o, i) => ({ id: 'outfit', idx: i, name: o.name, desc: o.desc + st(i), price: 0, owned: Save.d.home.outfit === i, ownedText: 'Wearing', btnText: 'Wear', kind: 'outfit' }));
    // (and what you've put together in the clothes shops in town)
    if (Save.d.home.mine) out.push({ id: 'outfit', idx: 'mine', name: 'Your own', desc: 'What you bought in the clothes shops in town' + st('mine'), price: 0, owned: Save.d.home.outfit === 'mine', ownedText: 'Wearing', btnText: 'Wear', kind: 'outfit' });
    // (V60) and your jewellery: what you bought, and what you kept
    out.push(...Loot.boxItems());
    return out;
  },
  wear(i, quiet) {
    const o = i === 'mine' && Save.d.home.mine ? { name: 'Your own', look: Save.d.home.mine } : OUTFITS[i] || OUTFITS[0];
    const look = fillLook(Object.assign({}, LOOK_PLAYER, o.look, Save.d.home.style || {}));
    // (each outfit as clean or dirty as you left it; what comes off goes in the hamper if it needs a wash)
    const was = Save.d.home.outfit, wasR = Save.d.home.dirt && Save.d.home.dirt[Laundry.keyOf(was)];
    const hamper = !quiet && was !== i && wasR && Laundry.state(wasR) === 'dirty' ? ((was === 'mine' ? 'Your own' : (OUTFITS[was] || OUTFITS[0]).name) + ' goes in the hamper') : '';
    Laundry.dress(look, Laundry.rec(Laundry.keyOf(i)));
    Save.d.home.outfit = i;
    PhotoPeople.home = look; PhotoPeople.me(look);
    if (Player.slot >= 0) Humans.release(Player.slot);
    Player.look = look;
    Player.slot = Humans.alloc(look);
    if (!quiet) { Save.write(); HUD.toast(`Changed into: ${o.name}${hamper ? '. ' + hamper : ''}`); }
  },
  // ---------- sleep, gym ----------
  sleep() {
    if (Police.heatLevel > 0) { HUD.toast('You can\'t sleep with the police after you'); return; }
    const h = Time.hour;
    // sleep until morning (or six hours in the day); past midnight it's the next day
    const to = h > 20 || h < 6 ? 8.5 : (h + 6) % 24;
    Time.addHours(((to - h) % 24 + 24) % 24);
    Player.health = Player.maxHealth;
    if (this.party) this.endParty(true);
    Save.write();
    Game.fade && Game.fade(1.2);
    HUD.big('Slept', `Saved · ${Time.weekday()} ${String(Math.floor(Time.hour)).padStart(2, '0')}:${String(Math.round(Time.hour % 1 * 60)).padStart(2, '0')}`, 'good');
  },
  // a session in the gym, start to finish: a run on the treadmill, the bench press, a round on the heavy bag.
  // Watch it, or E to skip to the end; either way it takes an hour and builds strength and stamina
  // why you can't train right now (or null)
  trainBlock() {
    if (Police.heatLevel > 0) return 'Not with the police after you';
    if (Save.d.stats.time - Save.d.home.lastGym < 240) return 'Your muscles need a rest. Come back a bit later.';
    return null;
  },
  // what a session does for you, at home or at a gym in town
  trained(what) {
    Save.d.home.lastGym = Save.d.stats.time;
    Laundry.sweatUp(0.9);
    // (V64: with Kayla, your trainer, it counts double. Going out with a fitness trainer already doubles it, so with
    // both it doesn't double twice; and what it says is what you got)
    const kay = typeof Household !== 'undefined' && Household.trainBoost, perk = Perks.has('train');
    if (kay) Household.trainBoost = false;
    const k = kay && !perk ? 2 : 1, got = k * (perk ? 2 : 1);
    Skills.add('strength', 5 * k); Skills.add('stamina', 4 * k);
    // (V128: and it comes off)
    Physique.burn(BODY.gym * k);
    Time.addHours(1);
    Player.health = Math.min(Player.maxHealth, Player.health + 10);
    HUD.big('Workout done', `${what}${kay ? ' with Kayla' : ''} · Strength +${5 * got} · Stamina +${4 * got}`, 'good');
    Save.write();
  },
  workout() {
    const why = this.trainBlock();
    if (why) { HUD.toast(why); return; }
    const GK = EST.gymKit, Y = EST.y, T = GK.tread, B = GK.bench, G = GK.bag;
    const COMBOS = [['jab', 'jab', 'cross'], ['jab', 'cross', 'hook'], ['cross', 'hook', 'cross'], ['jab', 'jab', 'cross', 'hook']];
    const steps = [
      { label: 'Treadmill', dur: 8, x: T.x, z: (T.z0 + T.z1) / 2 - 0.05, h: Math.PI, y: Y + 0.2, cam: 0.95, pitch: 0.16, view: { dist: 3.1, ty: 1.2 },
        drive(a, dt) { a.jog = 1; a.face = [0.05, 0.14, -0.15]; Estate.runBelt(dt, 3.3); return 3.3; },
        step(P) { Audio.footstep(P.x, P.z, 0.3); } },
      { label: 'Bench press', dur: 10, x: B.x, z: B.z - 0.08, h: Math.PI, y: Y + 0.46, cam: 2.3, pitch: 0.36, view: { dist: 2.7, ty: 0.4, at: [B.x, B.z - 0.05] },
        drive(a) { a.over = POSES.benchLie; a.overW = 1; a.gripW = 1; a.face = [0, 0.2, -0.6]; return 0; },
        ik: (rig, A) => this.benchIK(rig, A),
        leave() { Estate.rackBar(); Audio.thud(B.x, B.z); } },
      { label: 'Heavy bag', dur: 9, x: G.x, z: G.z + 0.98, h: Math.PI, cam: 2.0, pitch: 0.14, view: { dist: 3.0, ty: 1.25, at: [G.x + 0.1, G.z + 0.55] },
        enter(A) { A.combo = null; A.ci = 0; A.wait = 0.5; A.landed = true; },
        drive(a, dt, A) {
          a.guard = 1;
          // throw the next punch of the combination; a breather between combinations
          if (!a.atk) {
            A.wait -= dt;
            if (A.wait <= 0) {
              if (!A.combo || A.ci >= A.combo.length) { A.combo = COMBOS[Math.floor(Math.random() * COMBOS.length)]; A.ci = 0; }
              a.attack(A.combo[A.ci++]); A.landed = false;
              Audio.whoosh(G.x, G.z, 0.6);
              A.wait = A.ci >= A.combo.length ? rand(0.55, 0.95) : 0.03;
            }
          } else if (!A.landed && a.atkT >= a.atk.hit) {
            A.landed = true;
            const k = a.atkName === 'jab' ? 0.11 : 0.17, side = a.atkName === 'hook' ? 0.6 : 0;
            Estate.hitBag(side, -1, k);
            Audio.punch(G.x, G.z, a.atkName === 'jab' ? 0.7 : 1.05);
          }
          return 0;
        } },
    ];
    Kit.on('gym', GYM_KIT(Player.look));
    Acts.start({
      name: 'Workout', steps,
      end: { x: EST.gym.x, z: EST.gym.z, h: -Math.PI / 2 },
      cancel: () => { Kit.off('gym'); Estate.rackBar(); if (typeof Household !== 'undefined') Household.trainBoost = false; },
      done: () => { Kit.off('gym'); this.trained('An hour in the gym'); },
    });
  },
  // the bench press: off the hooks, over the shoulders, the reps (down to the chest, up again), back on the hooks.
  // The bar moves; the hands hold it a shoulder and a half apart, the elbows out and down
  benchIK(rig, A) {
    const J = rig.pts, B = EST.gymKit.bench, P = Player;
    const sLx = J[J_SHL * 3], sLy = J[J_SHL * 3 + 1], sLz = J[J_SHL * 3 + 2], sRx = J[J_SHR * 3], sRy = J[J_SHR * 3 + 1], sRz = J[J_SHR * 3 + 2];
    const mx = (sLx + sRx) / 2, my = (sLy + sRy) / 2, mz = (sLz + sRz) / 2;
    let ax = sLx - sRx, az = sLz - sRz; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    const t = A.t, D = A.st.dur, top = my + 0.49, low = my + 0.11;
    const hx = B.x, hy = B.barY, hz = B.rackZ - 0.085, ox = mx + fx * 0.03, oz = mz + fz * 0.03;
    let bx, by, bz;
    if (t < 1.0 || t > D - 1.5) {
      // unracking (or racking): the bar comes up off the hooks and over the shoulders
      const k = t < 1.0 ? smooth01(t / 1.0) : 1 - smooth01((t - (D - 1.5)) / 1.0);
      bx = lerp(hx, ox, k); bz = lerp(hz, oz, k); by = lerp(hy, top, k) + Math.sin(k * Math.PI) * 0.04;
    } else {
      // reps: lowered under control (1.15 s), pressed up (0.85 s)
      const rt = (t - 1.0) % 2.0, d = rt < 1.15 ? smooth01(rt / 1.15) : 1 - smooth01((rt - 1.15) / 0.85);
      bx = ox + fx * 0.09 * d; bz = oz + fz * 0.09 * d; by = lerp(top, low, d);
    }
    const bb = Estate.barbell;
    bb.position.set(bx, by, bz); bb.rotation.set(0, Math.atan2(-az, ax), 0);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      rig.armIK(i, bx + ax * 0.42 * s, by, bz + az * 0.42 * s, ax * s * 0.75, -0.65, az * s * 0.75);
    }
  },
  // the cinema upstairs: the screen comes on and you sit down on the sofa in front of it (or it goes off)
  movie() {
    if (Estate.movie) { Estate.movie = false; return; }
    Estate.movie = true;
    const P = Player, s = Seats.home().filter(s => s.kind === 'cinema' && Seats.free(s)).sort((a, b) => d2(a.x, a.z, P.x, P.z) - d2(b.x, b.z, P.x, P.z))[0];
    if (s) Meals.sit(s);
    HUD.toast('Lights down. The movie starts.');
  },
  // ---------- party ----------
  startParty() {
    if (this.party) return;
    const P = this.party = { guests: [], t: 0 };
    const R = Math.random;
    const spots = [];
    const D = EST.dance;
    // (V57: more of them, most of them women dressed for a night out, swimwear by the pool; Y to talk to any of them)
    for (let k = 0; k < 12; k++) spots.push({ x: lerp(D.x0 + 1, D.x1 - 1, R()), z: lerp(D.z0 + 1, D.z1 - 1, R()), dance: true });
    for (let k = 0; k < 8; k++) spots.push({ x: lerp(EST.pool.x0 + 2, EST.pool.x1 - 2, R()), z: EST.pool.z0 - 6 - R() * 8, dance: R() < 0.5, pool: true });
    for (let k = 0; k < 4; k++) spots.push({ x: 253 + k * 2.2, z: -190.2, dance: false, face: 0 });
    for (const s of spots) {
      const look = partyLook({ swim: s.pool && R() < 0.6 });
      const g = Peds.spawnAt(s.x, s.z, { state: 'party', tag: 'party', look, h: R() * TAU });
      g.dancer = s.dance; g.partyH = s.face !== undefined ? s.face : Math.atan2(EST.dj.x - s.x, EST.dj.z - s.z) + (R() - 0.5) * 1.5;
      g.anim.talk = !s.dance && R() < 0.7; g.look.mood = 0.35 + R() * 0.3;
      g.anim.danceStyle = Math.floor(R() * 3); g.anim.danceT = R() * 10;
      g.mingle = 'party';
      P.guests.push(g);
    }
    HUD.big('Party at your place', 'Music\'s on, the guests are here', 'good');
    Audio.partyOn = true;
  },
  endParty(quiet) {
    const P = this.party;
    if (!P) return;
    for (const g of P.guests) if (!g.removed) g.remove();
    this.party = null;
    Audio.partyOn = false;
    if (!quiet) HUD.toast('Party\'s over. Everyone went home.');
  },
  // ---------- interactions ----------
  spots() {
    const E = EST;
    const L = [
      { x: E.bed.x, z: E.bed.z, r: 2.6, text: 'Sleep (saves the game)', fn: () => this.sleep() },
      { x: E.wardrobe.x, z: E.wardrobe.z, r: 2.0, text: 'Change clothes', fn: () => HUD.openShop('wardrobe') },
      { x: E.dj.x, z: E.dj.z, r: 2.2, text: this.party ? 'End the party' : 'Throw a party', fn: () => (this.party ? this.endParty() : this.startParty()) },
      { x: E.gym.x, z: E.gym.z, r: 2.4, text: 'Work out', fn: () => this.workout() },
      { x: E.kitchen.x, z: E.kitchen.z, r: 1.8, text: 'Make something to eat', fn: () => Market.kitchen(false) },
      { x: E.bar.x, z: E.bar.z, r: 1.6, text: 'Pour a drink', fn: () => Meals.homeDrink() },
      { x: HOME_LAUNDRY.stand.x, z: HOME_LAUNDRY.stand.z, r: 1.3, text: Laundry.homeText(), fn: () => Laundry.homeWash() },
      // (V60) the safe, against the wall between the laundry and the wardrobe
      { x: LOOT.safe.x1 + 0.7, z: (LOOT.safe.z0 + LOOT.safe.z1) / 2, r: 1.0, text: Loot.safeText(), fn: () => Loot.safeOpen() },
      // upstairs: the master bedroom, its wardrobe, the cinema
      { x: E.bedUp.x, z: E.bedUp.z, r: 2.4, text: 'Sleep (saves the game)', fn: () => this.sleep(), up: true },
      { x: E.wardrobeUp.x, z: E.wardrobeUp.z, r: 1.8, text: 'Change clothes', fn: () => HUD.openShop('wardrobe'), up: true },
      { x: E.cinema.x, z: E.cinema.z, r: 2.0, text: Estate.movie ? 'Stop the movie' : 'Watch a movie', fn: () => this.movie(), up: true },
    ];
    if (this.party && !Player.dancing) { const D = E.dance; L.push({ x: (D.x0 + D.x1) / 2, z: (D.z0 + D.z1) / 2, r: 8, text: 'Dance', fn: () => { Player.dancing = true; }, low: true }); }
    if (Dog.mesh && Dog.state !== 'car') L.push({ x: Dog.x, z: Dog.z, r: 2.0, text: Save.d.home.dogWith ? 'Tell Rocco to stay home' : 'Take Rocco along', fn: () => Dog.toggle(), dog: true });
    return L;
  },
  // what you could do right where you stand
  current() {
    if (Player.state !== 'foot' || Player.vehicle) return null;
    if (!(inEstate(Player.x, Player.z) || (Dog.mesh && d2(Dog.x, Dog.z, Player.x, Player.z) < 9))) return null;
    let best = null, bd = Infinity;
    const up = upstairs(Player.y);
    for (const s of this.spots()) {
      if (!s.dog && !!s.up !== up) continue;
      const dd = Math.sqrt(d2(s.x, s.z, Player.x, Player.z));
      if (dd > s.r) continue;
      const score = dd + (s.low ? 5 : 0);
      if (score < bd) { bd = score; best = s; }
    }
    return best;
  },
  prompt(key) { const s = this.nearSpot; return s ? `${key('E')} ${s.text}` : null; },
  interact() {
    const s = this.nearSpot;
    if (!s) return false;
    // a car right next to you still wins over the furniture
    const nv = Vehicles.nearestEnterable(Player.x, Player.z, 2.2);
    if (nv && !s.dog) return false;
    s.fn();
    this.nearSpot = this.current();
    return true;
  },
  update(dt) {
    const px = Player.x, pz = Player.z;
    const dd = d2(px, pz, EST.cx, EST.cz);
    const nearNow = dd < 230 * 230;
    if (nearNow && !this.near) this.spawnCars();
    if (!nearNow && this.near) this.despawnCars();
    this.near = nearNow;
    if (nearNow && (Game.time % 2) < dt) this.spawnCars();
    // remember the car you just got out of, to see if it was parked in the garage
    if (Player.vehicle) this.lastCar = Player.vehicle;
    else if (this.lastCar) this.checkStore();
    // owned cars you're driving don't count as stolen
    this.nearSpot = this.current();
    // the party winds down if you leave
    if (this.party) {
      this.party.t += dt;
      if (dd > 200 * 200) this.endParty();
      else Audio.partyLevel = clamp(1 - (Math.sqrt(dd) - 30) / 90, 0, 1) * (inHouse(px, pz) ? 1 : 0.7);
    }
    if (Player.dancing && (Player.speed > 0.6 || Player.vehicle || (!this.party && !(Interiors.inside && Interiors.inside.kind === 'club') && !(typeof Concert !== 'undefined' && Concert.watching)))) Player.dancing = false;
    // inside the house the room lights fill in the shadows (and light the guests)
    const cp = camera.position;
    const inShop = Shops.at(cp.x, cp.z);
    const indoor = (inHouse(cp.x, cp.z) && cp.y < EST.floorY + 5) || (inUpper(cp.x, cp.z) && cp.y > EST.UY && cp.y < EST.UY + 3.9) ? 1 : (inGarage(cp.x, cp.z) && cp.y < EST.y + 6 ? 0.8 : Garages.at(cp.x, cp.z) && cp.y < CURB + GAR.CL ? 0.85 : Dealer.at(cp.x, cp.z) && cp.y < CURB + DEALER.CL ? 0.55 : Market.cam ? 0.7 : typeof inCinema !== 'undefined' && inCinema(cp.x, cp.z) && cp.y < CN.roofA ? (inAuditorium(cp.x, cp.z) ? 1 : 0.8) : typeof inBowl !== 'undefined' && inBowl(cp.x, cp.z) && cp.y < BW.FY + BW.ceil ? 1 : typeof inHotelTower !== 'undefined' && HT.blk && inHotelTower(cp.x, cp.z) && cp.y < htTop() ? (cp.y < htFloorY(2) ? 0.85 : 0.75) : (inShop && cp.y < IN_C ? (inShop.kind === 'club' || inShop.kind === 'bar' || inShop.kind === 'arcade' ? 0.45 : 0.9) : 0));
    World.indoor = damp(World.indoor || 0, inResort(cp.x, cp.z) && cp.y < RES.CY ? 1 : indoor, 4, dt);
    Dog.update(dt);
    Estate.update(Game.time, !!this.party);
    Mansion.update(dt);
    if (nearNow) Estate.updateGym(dt);
  },
};

// ---------- Rocco ----------
const Dog = {
  x: 0, z: 0, y: 0, h: 0, speed: 0, state: 'home', t: 0, ph: 0, sit: 0, wag: 0, barkT: 3, mesh: null, seatV: null,
  init() {
    const coat = new THREE.MeshStandardMaterial({ color: 0xc8975a, roughness: 0.88 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.5 });
    const light = new THREE.MeshStandardMaterial({ color: 0xe0c08e, roughness: 0.9 });
    const collar = new THREE.MeshStandardMaterial({ color: 0xb02020, roughness: 0.5 });
    const S = (r, sx, sy, sz, m) => { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx, sy, sz); return new THREE.Mesh(g, m); };
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    const torso = S(0.25, 0.9, 0.95, 1.9, coat); torso.position.set(0, 0.6, -0.02); body.add(torso);
    const chest = S(0.22, 1.0, 1.08, 1.0, coat); chest.position.set(0, 0.6, 0.27); body.add(chest);
    const belly = S(0.18, 0.9, 0.7, 1.6, light); belly.position.set(0, 0.5, 0.05); body.add(belly);
    const neck = new THREE.Group(); neck.position.set(0, 0.7, 0.38); body.add(neck);
    const nk = S(0.13, 1, 1.2, 1, coat); nk.position.set(0, 0.06, 0.04); neck.add(nk);
    const head = new THREE.Group(); head.position.set(0, 0.17, 0.12); neck.add(head);
    const skull = S(0.14, 1.0, 0.95, 1.12, coat); head.add(skull);
    const muzzle = S(0.075, 1.0, 0.85, 1.6, light); muzzle.position.set(0, -0.04, 0.17); head.add(muzzle);
    const nose = S(0.03, 1.2, 0.9, 0.9, dark); nose.position.set(0, -0.01, 0.285); head.add(nose);
    for (const sx of [-1, 1]) {
      const eye = S(0.022, 1, 1, 0.6, dark); eye.position.set(sx * 0.07, 0.04, 0.11); head.add(eye);
      const ear = S(0.075, 0.45, 1.3, 0.9, coat); ear.position.set(sx * 0.12, -0.02, -0.01); ear.rotation.z = sx * 0.25; head.add(ear);
    }
    const col = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 6, 16), collar); col.rotation.x = Math.PI / 2 - 0.4; col.position.set(0, 0.0, 0.03); neck.add(col);
    const tail = new THREE.Group(); tail.position.set(0, 0.66, -0.47); body.add(tail);
    { const g = new THREE.CylinderGeometry(0.025, 0.045, 0.42, 6); g.translate(0, 0.21, 0); const m = new THREE.Mesh(g, coat); m.rotation.x = -2.1; tail.add(m); }
    const legs = [];
    for (const [lx, lz, front] of [[-0.12, 0.27, 1], [0.12, 0.27, 1], [-0.12, -0.33, 0], [0.12, -0.33, 0]]) {
      const hip = new THREE.Group(); hip.position.set(lx, 0.58, lz); body.add(hip);
      const up = new THREE.CylinderGeometry(front ? 0.055 : 0.075, 0.05, 0.28, 8); up.translate(0, -0.14, 0);
      const um = new THREE.Mesh(up, coat); hip.add(um);
      const knee = new THREE.Group(); knee.position.set(0, -0.28, 0); hip.add(knee);
      const lo = new THREE.CylinderGeometry(0.042, 0.036, 0.27, 8); lo.translate(0, -0.135, 0);
      knee.add(new THREE.Mesh(lo, coat));
      const paw = S(0.045, 1.0, 0.6, 1.4, light); paw.position.set(0, -0.28, 0.025); knee.add(paw);
      legs.push({ hip, knee, front, side: lx < 0 ? 0 : 1 });
    }
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(root);
    Object.assign(this, { mesh: root, body, neck, head, tail, legs });
    const b = EST.dogBed;
    this.placeNear(b.x, b.z);
    this.state = Save.d.home.dogWith ? 'follow' : 'home';
  },
  placeNear(x, z) { this.x = x; this.z = z; this.y = groundHeight(x, z); this.speed = 0; },
  toggle() {
    const H = Save.d.home;
    H.dogWith = !H.dogWith;
    this.state = H.dogWith ? 'follow' : 'home';
    this.wag = 1; this.barkT = 0.2;
    HUD.toast(H.dogWith ? 'Rocco is coming with you' : 'Rocco will wait at home');
    Save.write();
  },
  update(dt) {
    if (!this.mesh) return;
    this.t += dt;
    const P = Player, H = Save.d.home;
    const dP = Math.sqrt(d2(this.x, this.z, P.x, P.z));
    let tx = this.x, tz = this.z, want = 0;
    // into the car with you, and out again when you get out
    if (H.dogWith && P.vehicle && this.state !== 'car' && dP < 14 && !P.vehicle.dead) { this.state = 'car'; this.seatV = P.vehicle; Audio.bark(this.x, this.z); }
    if (this.state === 'car') {
      const v = this.seatV;
      if (!v || v.removed || v.dead || !P.vehicle || P.vehicle !== v) {
        const sv = v && !v.removed ? v : null;
        if (sv) { const [ex, ez] = sv.local(-1.9, 0.2); this.placeNear(ex, ez); } else this.placeNear(P.x + 1.5, P.z);
        this.state = H.dogWith ? 'follow' : 'home';
        this.seatV = null;
      } else {
        // sitting up in the passenger seat
        const st = v.t.seat || [0.41, 0.72, 0.53];
        const [sx, sz] = v.local(-st[0] * 1.0, st[2] * 0.2);
        this.x = sx; this.z = sz; this.y = v.y + 0.25; this.h = v.h; this.sit = 1; this.speed = 0;
        this.pose(dt, 0);
        return;
      }
    }
    if (this.state === 'follow') {
      if (!H.dogWith) this.state = 'home';
      // stay a couple of metres off your shoulder
      const side = Math.sin(this.t * 0.15) > 0 ? 1 : -1;
      const bx = P.x - Math.sin(P.h) * 1.8 + Math.cos(P.h) * 1.4 * side, bz = P.z - Math.cos(P.h) * 1.8 - Math.sin(P.h) * 1.4 * side;
      tx = bx; tz = bz;
      const dd = Math.sqrt(d2(this.x, this.z, tx, tz));
      want = dd > 1.0 ? clamp(dd * 1.6, 0, dd > 8 ? 10.5 : 6.2) : 0;
      // left far behind (a teleport, a long drive without him): catch up out of sight
      if (dP > 60 && !Traffic.visible(this.x, this.z, 0.2)) { const a = P.h + Math.PI + rand(-0.5, 0.5); this.placeNear(P.x + Math.sin(a) * 6, P.z + Math.cos(a) * 6); }
    } else if (this.state === 'home') {
      // pottering about the house and garden; comes over to say hello
      const home = EST.dogBed;
      if (inEstate(P.x, P.z) && dP < 12 && dP > 2.2 && !P.vehicle) { tx = P.x; tz = P.z; want = clamp((dP - 2) * 1.4, 0, 4.5); }
      else {
        if (!this.roam || this.roamT <= 0) { this.roamT = rand(6, 14); this.roam = Math.random() < 0.55 ? { x: home.x + rand(-1, 1), z: home.z + rand(-0.6, 0.6) } : { x: rand(EST.house.x0 + 4, EST.house.x1 - 4), z: rand(EST.pool.z0 - 14, EST.pool.z0 - 2) }; }
        this.roamT -= dt;
        tx = this.roam.x; tz = this.roam.z;
        const dd = Math.sqrt(d2(this.x, this.z, tx, tz));
        want = dd > 0.6 ? Math.min(1.4, dd) : 0;
      }
      // sent home while out: trots off and turns up there later
      if (!inEstate(this.x, this.z) && dP > 40 && !Traffic.visible(this.x, this.z, 0.2)) this.placeNear(home.x, home.z);
    } else if (this.state === 'fetch' && typeof Fetch !== 'undefined') {
      // (V94: after his ball, and back with it)
      const T = Fetch.target(this); tx = T.x; tz = T.z; want = T.v;
    }
    this.speed = damp(this.speed, want, 4, dt);
    if (this.speed > 0.05) {
      const dx = tx - this.x, dz = tz - this.z, dl = Math.hypot(dx, dz) || 1;
      this.h = dampAngle(this.h, Math.atan2(dx, dz), 7, dt);
      const step = Math.min(this.speed * dt, dl);
      this.x += Math.sin(this.h) * step; this.z += Math.cos(this.h) * step;
      const st = Vehicles._st; st.x = this.x; st.z = this.z;
      if (resolveCircle(st, 0.3, this.y, null)) { this.x = st.x; this.z = st.z; }
    } else if (dP < 6) this.h = dampAngle(this.h, Math.atan2(P.x - this.x, P.z - this.z), 3, dt);
    this.y = damp(this.y, Math.max(groundHeight(this.x, this.z), floorAt(this.x, this.z, this.y)), 18, dt);
    // sits when you stop, wags when you're close
    this.sit = damp(this.sit, this.speed < 0.2 && this.state === 'follow' && dP < 4 ? 1 : 0, 3, dt);
    this.wag = damp(this.wag, dP < 6 ? 1 : 0.25, 2, dt);
    this.barkT -= dt;
    if (this.barkT <= 0) {
      this.barkT = rand(8, 20);
      const excited = (Police.heatLevel > 0 && dP < 30) || (Homes.party && inHouse(this.x, this.z));
      if (excited || (dP < 15 && Math.random() < 0.3)) Audio.bark(this.x, this.z);
    }
    this.pose(dt, this.speed);
  },
  pose(dt, speed) {
    const m = this.mesh;
    m.position.set(this.x, this.y, this.z);
    m.rotation.y = this.h;
    const run = smooth01((speed - 3) / 2.5);
    this.ph += dt * (speed / (0.9 + run * 0.7)) * TAU;
    const amp = smooth01(speed / 0.6) * (0.5 + 0.35 * run);
    for (const L of this.legs) {
      const off = L.front ? (L.side ? Math.PI : 0) : (L.side ? 0 : Math.PI) + (run * 0.6);
      const q = this.ph + off;
      L.hip.rotation.x = Math.sin(q) * amp;
      L.knee.rotation.x = (L.front ? -1 : 1) * Math.max(0, Math.cos(q)) * amp * 0.9;
    }
    // sitting: hind legs fold, the body tips back
    const s = this.sit;
    this.body.rotation.x = -0.42 * s + Math.sin(this.ph * 2) * 0.03 * amp;
    this.body.position.y = -0.12 * s + Math.abs(Math.sin(this.ph)) * 0.025 * amp;
    for (const L of this.legs) if (!L.front) { L.hip.rotation.x += -1.2 * s; L.knee.rotation.x += 1.9 * s; }
    else { L.hip.rotation.x += 0.42 * s; }
    this.neck.rotation.x = -0.15 + 0.25 * s + Math.sin(this.t * 0.7) * 0.05;
    this.head.rotation.y = Math.sin(this.t * 0.4) * 0.35 * (1 - amp);
    this.tail.rotation.y = Math.sin(this.t * 13) * 0.55 * this.wag;
    this.tail.rotation.x = 0.2 * this.wag;
  },
};
