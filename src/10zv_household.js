// ============================================================
// V64: the household. The people who work at the house, all grown adults: Camille the chef at the hob, Rosa and
// Mei keeping the house (a cloth over every surface, the bed made, the laundry), Imani in the garden, Kayla the
// trainer in the gym, Mr. Whitmore the butler at the front door, and Ray in the workshop. They're here by day
// (Whitmore and Ray till late), each at their work, and go home at the end of it. Y to talk to any of them: what they
// do for you, and with the women a conversation like any other: a number if it goes well (or a polite no from the
// ones who keep work and life apart), and from there it's dates, and nights that fade to black, as with anyone you
// meet. Wages come out of the bank once a week.
// ============================================================
// the stations: where someone works (x, z, facing), how long (s), and how: 'reach' (wiping, stirring, a spanner),
// 'low' (crouched at it: weeding, a low shelf), 'stand' (on watch), 'gest' (talking it through)
const HS = (x, z, h, act = 'reach', dur = [9, 20]) => ({ x, z, h, act, dur });
const HOUSE_STAFF = [
  { id: 'chef', name: 'Camille', role: 'chef', title: 'your chef', job: 'chef', fem: true, wage: 1400, from: 6.5, to: 21.5, open: true, years: 31,
    look: { fem: true, age: 0.3, skin: SKIN[0], hair: '#3a2a1e', hairStyle: 'bun', jacket: true, jacketCol: '#f4f4f0', shirt: '#f4f4f0', pants: '#1d1e22', skirt: null, shorts: false, long: true, shoe: 'sneaker', shoes: '#1a1a1a', sole: '#1a1a1a', hat: false, glasses: false, carry: null, phone: false, noPhone: true, backpack: false, seed: 6401 },
    home: 'kitchen', stations: [HS(276.9, -191.7, Math.PI, 'reach', [14, 30]), HS(277, -186, 0, 'reach', [10, 20]), HS(284.6, -191.6, Math.PI, 'reach', [6, 12]), HS(287.1, -191.5, Math.PI, 'low', [5, 9]), HS(273, -172.4, 0, 'reach', [6, 12])],
    hi: ['Good timing: taste this.', 'Hungry? Say the word.', 'Don\'t touch the sauce.'], work: 'I cook for you. Breakfast, lunch, dinner, whatever you want, whenever you want it.' },
  { id: 'house1', name: 'Rosa', role: 'housekeeper', title: 'your housekeeper', job: 'housekeeper', fem: true, wage: 950, from: 8, to: 17, open: false, years: 42,
    look: { fem: true, age: 0.42, skin: SKIN[2], hair: '#1b1612', hairStyle: 'bun', jacket: false, shirt: '#2a2c30', pants: '#2a2c30', skirt: null, shorts: false, long: true, shoe: 'sneaker', shoes: '#1a1a1a', sole: '#1a1a1a', hat: false, glasses: false, carry: null, phone: false, noPhone: true, backpack: false, seed: 6402 },
    home: 'house', stations: [HS(213.6, -189.5, -Math.PI / 2, 'reach'), HS(201.6, -171, -Math.PI / 2, 'reach'), HS(199.7, -182.9, -Math.PI / 2, 'low', [12, 22]), HS(232.6, -172, -Math.PI / 2, 'reach'), HS(226.8, -174.1, 0, 'low'), HS(245, -160.9, 0, 'reach', [12, 24]), HS(257, -190.9, Math.PI, 'reach')],
    hi: ['Mind the floor, it\'s wet.', 'Morning.', 'I\'ve done upstairs.'], work: 'I keep the house. The floors, the rooms, the bed, your laundry. If something\'s out of place, tell me.' },
  { id: 'house2', name: 'Mei', role: 'housekeeper', title: 'your housekeeper', job: 'housekeeper', fem: true, wage: 950, from: 9, to: 18, open: true, years: 27,
    look: { fem: true, age: 0.26, skin: SKIN[1], hair: '#141110', hairStyle: 'ponytail', jacket: false, shirt: '#2a2c30', pants: '#2a2c30', skirt: null, shorts: false, long: true, shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', hat: false, glasses: false, carry: null, phone: false, noPhone: true, backpack: false, seed: 6403 },
    home: 'house', stations: [HS(270, -191.6, Math.PI, 'reach'), HS(275, -172.4, 0, 'reach'), HS(264, -160.9, 0, 'reach', [12, 24]), HS(249.5, -165.6, Math.PI, 'reach'), HS(252.5, -183.4, Math.PI, 'reach'), HS(236.2, -165.8, 0, 'low'), HS(284.6, -180.2, Math.PI, 'reach')],
    hi: ['Hi.', 'Almost done in here.', 'Oh, hello. Didn\'t hear you come in.'], work: 'I clean. Mostly the kitchen and the living room; Rosa does the bedrooms. And I water your plants, since nobody else does.' },
  { id: 'garden', name: 'Imani', role: 'gardener', title: 'your gardener', job: 'gardener', fem: true, wage: 900, from: 7, to: 16, open: true, years: 29,
    look: { fem: true, age: 0.28, skin: SKIN[5], hair: '#141110', hairStyle: 'afro', jacket: false, shirt: '#4a5a3a', pants: '#7b6a55', skirt: null, shorts: false, long: true, shoe: 'boot', shoes: '#5a4030', sole: '#2a2420', hat: 'cap', hatCol: '#4a5a3a', glasses: false, carry: null, phone: false, noPhone: true, backpack: false, seed: 6404 },
    home: 'out', stations: [HS(292.3, -188, Math.PI / 2, 'low', [14, 26]), HS(316.8, -172.4, -Math.PI / 4, 'low', [14, 26]), HS(326.2, -182.4, Math.PI * 0.75, 'low', [12, 22]), HS(342.4, -177, Math.PI / 2, 'low', [14, 26]), HS(342.4, -146, Math.PI / 2, 'low', [12, 22]), HS(296.8, -136.5, -Math.PI / 2, 'low', [10, 20]), HS(292.3, -165, Math.PI / 2, 'reach', [10, 18])],
    hi: ['Watch the roses.', 'Hey you.', 'It\'s a good day for it.'], work: 'The gardens: the lawns, the hedges, the palms, the beds by the door. I keep it looking like nobody has to work on it.' },
  { id: 'trainer', name: 'Kayla', role: 'trainer', title: 'your trainer', job: 'trainer', fem: true, wage: 1200, from: 9, to: 19, open: true, years: 26,
    look: { fem: true, age: 0.24, skin: SKIN[1], hair: '#8a6a3a', hairStyle: 'ponytail', jacket: false, shirt: '#1d2c4a', topKind: 0, sleeve: -0.12, pants: '#16171a', skirt: null, shorts: false, long: true, shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', hat: false, glasses: false, carry: null, phone: false, noPhone: true, backpack: false, seed: 6405 },
    home: 'gym', stations: [HS(301.8, -246, -Math.PI / 2, 'gest', [10, 20]), HS(299.6, -242.2, -Math.PI / 2, 'stand', [8, 16]), HS(296.6, -235.6, -Math.PI / 2, 'low', [10, 18]), HS(303.2, -236.4, Math.PI, 'stand', [8, 14])],
    hi: ['Ready to sweat?', 'You skipped leg day.', 'Water, then we start.'], work: 'I train you. Strength, cardio, the bag. Train with me and it counts double.' },
  { id: 'butler', name: 'Whitmore', full: 'Mr. Whitmore', role: 'butler', title: 'your butler', job: 'butler', fem: false, wage: 2200, from: 6, to: 24, open: false, years: 58,
    look: { fem: false, age: 0.72, skin: SKIN[0], hair: '#8a8a86', hairStyle: 'short', jacket: true, jacketCol: '#141416', shirt: '#f4f4f0', collar: true, pants: '#141416', long: true, shoe: 'dress', shoes: '#141414', sole: '#141414', hat: false, glasses: false, beardAmt: 0, carry: null, phone: false, noPhone: true, backpack: false, seed: 6406 },
    home: 'door', stations: [HS(287.9, -178.6, Math.PI / 2, 'stand', [20, 40]), HS(283.6, -185.8, Math.PI, 'stand', [8, 14]), HS(286.4, -172.2, Math.PI / 2, 'stand', [10, 20])],
    hi: ['Sir.', 'Welcome home, sir.', 'Good to see you, sir.'], work: 'I run the house, sir: the staff, the household accounts, the cars brought round, dinner when you want it. Anything you need, ask me.' },
  { id: 'mech', name: 'Ray', role: 'mechanic', title: 'your mechanic', job: 'mechanic', fem: false, wage: 1600, from: 7.5, to: 20, open: false, years: 46,
    look: { fem: false, age: 0.46, skin: SKIN[4], hair: '#141110', hairStyle: 'buzz', jacket: false, shirt: '#2a3a5a', pants: '#2a3a5a', long: true, shoe: 'boot', shoes: '#2a2420', sole: '#1a1a1a', hat: 'cap', hatCol: '#b0161a', glasses: false, beardAmt: 0.6, carry: null, phone: false, noPhone: true, backpack: false, seed: 6407 },
    home: 'work', stations: [HS(212.4, -230.2, Math.PI, 'reach', [12, 24]), HS(220.3, -246, Math.PI / 2, 'reach', [12, 24]), HS(205, -255.6, Math.PI, 'low', [8, 16]), HS(199.9, -249.7, -Math.PI / 2, 'reach', [8, 16]), HS(202.3, -217.8, -Math.PI / 2, 'stand', [8, 14])],
    hi: ['Hey, boss.', 'She\'s running sweet.', 'Bring me something with an engine.'], work: 'Anything with an engine. Drive it in through my door and onto the lift: repairs, tyres, a service, paint, the lot. At cost.' },
];
const HOUSE = { near: 165, far: 215, week: 168, mealT: 50 };
const Household = {
  list: [], talkT: 0, mealAt: null, carOut: null, greetT: 0, lastIn: false,
  S() {
    const d = Save.d;
    if (!d.house) d.house = { rel: {}, paidAt: null, off: -1, laundryAt: -1, told: false };
    return d.house;
  },
  def(id) { return HOUSE_STAFF.find(R => R.id === id); },
  mechName() { return 'Ray'; },
  init() { this.S(); },
  reset() { for (const r of this.list) if (r.p && !r.p.removed) r.p.remove(); this.list = []; this.mealAt = null; this.carOut = null; this.trainBoost = false; },
  clock() { return (Save.d.day || 0) * 24 + Time.hour; },
  // at work now? (the shift, and not given the night off)
  onDuty(R) {
    const h = Time.hour, H = this.S();
    // (someone killed: no one in that job for a day)
    if (H.gone && H.gone[R.id] > this.clock()) return false;
    if (H.off > this.clock()) return R.id === 'butler' && h >= 6;
    return R.to > 24 ? (h >= R.from || h < R.to - 24) : h >= R.from && h < R.to;
  },
  rec(id) { return this.list.find(r => r.R.id === id) || null; },
  ped(id) { const r = this.rec(id); return r && r.p && !r.p.removed ? r.p : null; },
  // ---------- each frame ----------
  update(dt) {
    if (typeof EST === 'undefined' || Game.state !== 'play') return;
    const P = Player, dd = d2(P.x, P.z, EST.cx, EST.cz), H = this.S();
    // (the first time you're home after this came in: Whitmore explains)
    // (the first time home: once whatever else is on the screen has gone, e.g. the welcome note)
    if (!H.told && dd < 60 * 60 && P.state === 'foot' && inEstate(P.x, P.z) && !(HUD.bigT > 0)) { H.told = true; Game.later(1.5, () => { if (HUD.bigT > 0) { H.told = false; return; } HUD.big('Your household', 'A chef, two housekeepers, a gardener, a trainer, Ray in the workshop and Mr. Whitmore at the door. Y to talk to them.', 'good'); }); }
    this.payroll();
    for (const R of HOUSE_STAFF) {
      let r = this.rec(R.id);
      // (not while she's out with you: there's only one of her)
      const DD = Dating.date, want = dd < HOUSE.near * HOUSE.near && this.onDuty(R) && !(DD && DD.c && DD.c.pid === 'house:' + R.id);
      if (!r) { if (want) this.spawn(R); continue; }
      const p = r.p;
      // (killed: the body stays where it fell, and nobody new comes in that day)
      if (p && p.dead && !p.removed) { (H.gone || (H.gone = {}))[R.id] = this.clock() + 24; continue; }
      if (!p || p.removed) { this.list.splice(this.list.indexOf(r), 1); continue; }
      // (on the way out and wanted back: back to work)
      if (want && r.leaving) { r.leaving = false; r.path = this.route(p, [r.st.x, r.st.z]); }
      if (dd > HOUSE.far * HOUSE.far) { p.remove(); this.list.splice(this.list.indexOf(r), 1); continue; }
      // the end of the day: out of the door (or gone while nobody's looking)
      if (!want && !r.leaving) { r.leaving = true; r.path = this.route(p, R.home === 'work' ? [210, -212.5] : R.home === 'gym' ? [312, -203] : R.home === 'out' ? [331, -128] : [292.2, -176]); }
      this.tick(r, dt);
    }
    this.greet(dt);
    this.mealTick();
  },
  spawn(R) {
    const st = R.stations[(Math.random() * R.stations.length) | 0], look = fillLook(Object.assign({}, R.look));
    const y = R.home === 'house' || R.home === 'kitchen' || R.home === 'door' ? EST.floorY : EST.y;
    const p = Peds.spawnAt(st.x, st.z, { look, h: st.h, state: 'house', tag: 'house', noMind: true });
    p.y = y; p.onSlabs = true; p.timer = 1e9; p.curious = false; p.houseId = R.id; p.housePid = 'house:' + R.id;
    p.houseW = { name: R.name, job: { id: R.job, job: R.title }, years: R.years, fem: R.fem, h: brainHash('house:' + R.id), workLine: R.work };
    p.maxHp = p.hp = 120;
    const r = { R, p, st, t: rand(st.dur[0], st.dur[1]), path: null, leaving: false };
    this.list.push(r);
    return r;
  },
  // the way from where someone is to a spot: through the bedroom door (the wall at x 220), out of the front door
  // (from inside to outside), round the house's corner
  route(p, to) {
    const out = [], inH = (x, z) => inHouse(x, z), a = inH(p.x, p.z), b = inH(to[0], to[1]);
    if (a && p.x < 220.2 && !(b && to[0] < 220.2)) out.push([221.2, -182]);
    if (a && !b) out.push([287.6, -176], [292.4, -176]);
    if (!a && b) out.push([292.4, -176], [287.6, -176]);
    if (b && to[0] < 220.2 && !(a && p.x < 220.2)) out.push([221.2, -182]);
    out.push(to);
    // (the stairs: round them, by the gap at their top or round their foot, never into them)
    const S = EST.stair, cx = (S.x0 + S.x1) / 2, res = [];
    let ax = p.x, az = p.z;
    for (const [bx, bz] of out) {
      if ((ax - cx) * (bx - cx) < 0) {
        const zc = az + (bz - az) * (cx - ax) / (bx - ax);
        if (zc > S.zHi - 0.6 && zc < S.zLo + 0.6) { const zz = zc < (S.zHi + S.zLo) / 2 ? S.zHi - 0.9 : S.zLo + 1.0, w = S.x0 - 0.8, e = S.x1 + 0.8; res.push(ax < cx ? [w, zz] : [e, zz], ax < cx ? [e, zz] : [w, zz]); }
      }
      res.push([bx, bz]); ax = bx; az = bz;
    }
    return res;
  },
  // walking (the same way the bodyguard does: along a wall when it's in the way)
  walk(p, tx, tz, dt, sp = 1.35) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.15) { p.slideSd = 0; p.freeT = 0; return true; }
    const stp = Math.min(d, sp * dt), st = Vehicles._st;
    let mx = dx / d, mz = dz / d;
    st.x = p.x + mx * stp; st.z = p.z + mz * stp;
    if (resolveCircle(st, 0.3, p.y, null) && (st.px || st.pz)) {
      const pl = Math.hypot(st.px, st.pz), nx = st.px / pl, nz = st.pz / pl;
      let ax = -nz, az = nx; const k = ax * mx + az * mz;
      // (round something, keep to the side you started on till you've been clear of it a moment: deciding afresh
      // each step, they'd turn back and forth on the spot at the face of the kitchen island)
      if (!p.slideSd) p.slideSd = Math.abs(k) < 0.12 ? (p.id % 2 ? 1 : -1) : k < 0 ? -1 : 1;
      p.freeT = 0; ax *= p.slideSd; az *= p.slideSd;
      st.x = p.x + ax * stp; st.z = p.z + az * stp; resolveCircle(st, 0.3, p.y, null); mx = ax; mz = az;
    } else if ((p.freeT = (p.freeT || 0) + dt) > 0.6) p.slideSd = 0;
    p.x = st.x; p.z = st.z; p.wantH = Math.atan2(mx, mz);
    return false;
  },
  tick(r, dt) {
    const p = r.p, a = p.anim, R = r.R;
    // (in a conversation: stood still, facing you; the talk panel has them)
    if (Dating.talk && Dating.talk.p === p) { p.crouched = false; a.reach = 0; return; }
    // (she's with you tonight: the date has her now)
    if (p.tag === 'date') return;
    if (p.state !== 'house' && !p.rag && !p.dead) { p.state = 'house'; p.timer = 1e9; }
    if (p.state !== 'house') return;
    // (somebody you're here with: the butler bringing a car round is busy; the staff mind the party)
    if (r.path && r.path.length) {
      p.crouched = false; a.reach = damp(a.reach || 0, 0, 6, dt); a.gest = 0;
      const [tx, tz] = r.path[0], sp = r.leaving ? 1.45 : 1.3;
      // (the stride is timed from how far someone moves inside Ped.update, and they're moved here: give it the pace,
      // ahead of its damping)
      p.gs = sp * Math.exp(12 * dt);
      if (this.walk(p, tx, tz, dt, sp)) {
        r.path.shift();
        if (!r.path.length && r.leaving) { p.remove(); return; }
        if (!r.path.length && r.then) { const f = r.then; r.then = null; f(); }
      }
      // (gone home while nobody's looking)
      if (r.leaving && !Traffic.visible(p.x, p.z, 1) && d2(p.x, p.z, Player.x, Player.z) > 30 * 30) p.remove();
      return;
    }
    if (r.leaving) { p.remove(); return; }
    // at the station: at work
    const st = r.st;
    if (d2(p.x, p.z, st.x, st.z) > 0.6 * 0.6) { r.path = this.route(p, [st.x, st.z]); return; }
    p.wantH = st.h;
    r.t -= dt;
    const w = Game.time * 1.7 + p.id;
    if (st.act === 'reach') { p.crouched = false; a.reachArm = R.role === 'chef' ? 1 : 2; a.reach = 0.35 + Math.max(0, Math.sin(w * 1.6)) * 0.55; a.gest = 0; }
    else if (st.act === 'low') { p.crouched = true; a.reachArm = 1; a.reach = 0.25 + Math.max(0, Math.sin(w * 1.3)) * 0.6; a.gest = 0; }
    else if (st.act === 'gest') { p.crouched = false; a.reach = 0; a.gest = 0.6; }
    else { p.crouched = false; a.reach = 0; a.gest = 0; }
    if (r.t <= 0) {
      const opts = R.stations.filter(s => s !== st);
      r.st = opts[(Math.random() * opts.length) | 0] || st;
      r.t = rand(r.st.dur[0], r.st.dur[1]);
      p.crouched = false; a.reach = 0;
      r.path = this.route(p, [r.st.x, r.st.z]);
    }
  },
  // Whitmore at the door when you come home
  greet(dt) {
    const P = Player, inside = inHouse(P.x, P.z);
    this.greetT -= dt;
    if (inside && !this.lastIn && this.greetT <= 0) {
      const b = this.ped('butler');
      if (b && d2(b.x, b.z, P.x, P.z) < 14 * 14) { this.greetT = 300; const h = Time.hour; Brain.bark(b, h < 12 ? 'Good morning, sir.' : h < 18 ? 'Good afternoon, sir. Welcome home.' : 'Good evening, sir. Welcome home.', 2.6, 'calm'); b.faceT = 3; }
    }
    this.lastIn = inside;
  },
  // ---------- talking to them (Y) ----------
  near() {
    const P = Player;
    if (P.state !== 'foot' || Dating.talk || Acts.cur) return null;
    let best = null, bd = 2.6 * 2.6;
    for (const r of this.list) {
      const p = r.p; if (!p || p.removed || p.dead || p.rag || r.leaving) continue;
      if (Math.abs(p.y - P.y) > 1.5) continue;
      const dd = d2(p.x, p.z, P.x, P.z);
      if (dd < bd) { bd = dd; best = r; }
    }
    return best;
  },
  prompt(key) { const r = this.near(); if (!r) return null; return `${key('Y')} Talk to ${r.R.full || r.R.name}`; },
  talk(r) {
    if (!r || !r.p) return false;
    const R = r.R, H = this.S(), rel = H.rel[R.id] || 0, p = r.p;
    p.crouched = false; p.anim.reach = 0; r.path = null;
    const c = Dating.known(p);
    const opener = c ? pick(['Hey you.', 'There you are.', 'I was hoping you\'d come by.']) : pick(R.hi);
    // (who they are goes in with them: the panel asks for their options as it opens)
    Dating.startTalk(p, { mode: 'staff', opener, bonus: rel * 0.4, named: true, staff: R });
    const T = Dating.talk;
    if (T) { T.staff = R; T.knowName = true; }
    return true;
  },
  // what to say: their work first, then (with the women) everything you'd say to anyone
  talkOptions(T) {
    const R = T.staff || (T.p && this.def(T.p.houseId)), o = [];
    if (!R) return [{ text: 'That\'s all', fn: () => Dating.endTalk() }];
    T.staff = R;
    const P = Player, pr = R.fem ? 'her' : 'him', H = this.S();
    if (R.id === 'butler') {
      o.push({ text: 'Bring a car round', fn: () => this.carMenu(T) });
      o.push({ text: 'I\'d like something to eat', fn: () => this.askMeal(T) });
      o.push({ text: 'See to my laundry', fn: () => this.laundry(T) });
      if (Time.hour >= 18 || Time.hour < 3) o.push({ text: Homes.party ? 'That\'s enough of the party' : 'Get the house ready for a party', fn: () => this.party(T) });
      o.push({ text: 'Send for my driver', fn: () => this.driver(T) });
      o.push({ text: H.off > this.clock() ? 'Have the staff come back in' : 'Give the staff the night off', fn: () => this.nightOff(T) });
      o.push({ text: 'What do I owe the staff?', fn: () => this.wagesTalk(T) });
      o.push({ text: 'That\'s all, Whitmore', fn: () => Dating.endTalk() });
      return o;
    }
    if (R.id === 'mech') {
      o.push({ text: 'Go over all my cars', fn: () => this.overhaul(T) });
      o.push({ text: 'Wash all my cars', fn: () => this.washAll(T) });
      o.push({ text: 'How does the workshop work?', fn: () => Dating.you('How does it work in here?', () => { Dating.say('Drive in through my door and stop on the lift. The door comes down, I put her on the turntable in my head, and you tell me what you want. Paint, wheels, kits, engine. At cost. Repairs and a wash, free.'); Dating.next(); }) });
      o.push({ text: 'How\'s it going, Ray?', fn: () => Dating.you('How\'s it going?', () => { Dating.say(pick(['Can\'t complain. You keep buying cars, I keep a job.', 'Good. That Vespra of yours pulls left a hair. I\'ll get to it.', 'Seventeen cars in that hall. I know every one of them by sound.'])); Dating.next(); }) });
      o.push({ text: 'That\'s all', fn: () => Dating.endTalk() });
      return o;
    }
    // the women: their work
    if (R.id === 'chef') { o.push({ text: 'What\'s cooking?', fn: () => Dating.you('What\'s cooking?', () => { Dating.say(pick(['Short ribs, braised since this morning. Tonight they\'ll fall off the bone.', 'A fish came in from the market. Lemon, capers, butter. You\'ll see.', 'Fresh pasta. Don\'t tell anyone, but it\'s my grandmother\'s.'])); if (!T.said.work) { T.said.work = 1; this.rel(R, 2); } Dating.next(); }) }); o.push({ text: 'Make me something to eat', fn: () => this.askMeal(T) }); }
    if (R.role === 'housekeeper') { o.push({ text: 'The house looks spotless', fn: () => Dating.you('The house looks spotless.', () => { if (T.said.work) { T.rap -= 3; Dating.say('You said.'); } else { T.said.work = 1; this.rel(R, 4); T.rap += 4; Dating.say(pick(['Thank you. Nobody ever notices.', 'That\'s the idea.', 'Tell that to the dog.'])); } Dating.next(); }) }); o.push({ text: 'Could you see to my laundry?', fn: () => this.laundry(T) }); }
    if (R.id === 'garden') o.push({ text: 'The garden looks beautiful', fn: () => Dating.you('The garden looks beautiful.', () => { if (T.said.work) { T.rap -= 3; Dating.say('You mentioned.'); } else { T.said.work = 1; this.rel(R, 4); T.rap += 4; Dating.say(pick(['It\'s the palms. Everyone loves the palms.', 'Wait till the jasmine comes out by the door.', 'Thank you. I like it out here: no one in a hurry.'])); } Dating.next(); }) });
    if (R.id === 'trainer') {
      o.push({ text: 'Let\'s train', fn: () => this.train(T) });
      o.push({ text: 'How am I doing?', fn: () => Dating.you('How am I doing?', () => { const sk = Save.d.skills; Dating.say(`Strength ${Math.round(sk.strength)}, stamina ${Math.round(sk.stamina)}. ${sk.strength + sk.stamina > 120 ? 'Honestly? Better than most of my clients.' : 'Better than last month. Keep coming.'}`); Dating.next(); }) });
    }
    // and everything you'd say to anyone (she can say no to any of it)
    const W = T.W;
    o.push({ text: `Compliment ${pr}`, fn: () => R.open ? Dating.tCompliment() : Dating.you(pick(DATE_YOU.compliment), () => { Dating.say(pick(['That\'s kind of you. Now, is there anything you need?', 'Go on with you.', 'Thank you. I\'ll get back to it.'])); Dating.next(); }) });
    o.push({ text: 'Make a joke', fn: () => Dating.tJoke() });
    o.push({ text: Dating.aboutText(T), fn: () => Dating.tAbout() });
    if (R.open) o.push({ text: 'Flirt', fn: () => Dating.tFlirt() });
    if (!T.known) o.push({ text: 'Ask for her number', fn: () => R.open ? Dating.tNumber() : this.noMix(T) });
    // (someone you've been seeing: stay tonight)
    else if (!T.said.invite && (Time.hour >= 19 || Time.hour < 3) && (T.known.rel || 0) >= 45) o.push({ text: R.id === 'chef' ? 'Stay for dinner tonight? With me.' : 'Stay tonight?', fn: () => this.stay(T) });
    if (Loot.canGift(T) && o.length < 10) o.push({ text: `Give ${pr} something ▸`, fn: () => Loot.giftMenu(T) });
    o.push({ text: 'That\'s all', fn: () => Dating.endTalk() });
    return o;
  },
  rel(R, n) { const H = this.S(); H.rel[R.id] = clamp((H.rel[R.id] || 0) + n, 0, 100); },
  // (the ones who keep work and life apart: a kind no, and nothing lost)
  noMix(T) {
    Dating.you('Can I get your number?', () => { Dating.say(T.staff.id === 'house1' ? 'You have my number, I\'m your housekeeper. And that\'s how I like it, mijo.' : 'I keep work and my life apart. But thank you.'); T.said.asked = 2; Dating.next(); });
  },
  // she stays: it fades to black, and it's the next morning (she's at work again by then)
  stay(T) {
    T.said.invite = true;
    Dating.you(T.staff.id === 'chef' ? 'Stay for dinner tonight? Just us.' : 'Stay tonight?', () => {
      const c = T.known, again = c && c.stayAt !== undefined && this.clock() - c.stayAt < 40;
      if (again) { Dating.say(pick(['Two nights running? I do have a home of my own, you know.', 'Not tonight. I need a night in my own bed.'])); Dating.next(); }
      else if (T.rap >= 70) { Dating.say(pick(['I was hoping you\'d ask.', 'Give me ten minutes to change.', 'Only if you open the good wine.'])); T.done = 2.0; T.after = () => { T.known.staff = T.staff.id; T.known.stayAt = this.clock(); Dating.partyNight(T); }; }
      else { T.rap -= 5; Dating.say(pick(['Not tonight. But ask me again.', 'I\'m beat. Another night?'])); Dating.next(); }
      Dating.renderTalk();
    });
  },
  // ---------- the butler's services ----------
  carMenu(T) {
    const H = Save.d.home, cars = (H.cars || []).filter(c => c.bay !== 'pad' && !c.impound && !c.papers && VTYPES[c.type] && !VTYPES[c.type].tracked);
    if (!cars.length) { Dating.you('Bring a car round.', () => { Dating.say('There\'s nothing in the garage to bring round, sir.'); Dating.next(); }); return; }
    Dating.endTalk();
    HUD.openShop('custom', {
      title: 'Bring a car round', sub: 'Whitmore has it brought to the front door',
      items: () => cars.map(c => ({ id: 'car' + c.id, name: VTYPES[c.type].name, desc: (c.mods ? 'tuned · ' : '') + (MOD_COLORS.find(m => m[1] === c.color) || ['its own colour'])[0], price: 0, btnText: 'Bring it', custom: () => { this.bringCar(c); return true; } })),
    });
  },
  // the car brought to the front: it rolls up out of the garage and stops under the trees by the door
  bringCar(c) {
    HUD.closeShop && HUD.closeShop();
    const spot = { x: 299.6, z: -176, h: 0 }, T = VTYPES[c.type];
    for (const o of Vehicles.list) if (!o.removed && o !== Player.vehicle && d2(o.cx, o.cz, spot.x, spot.z) < 4 * 4) { HUD.toast('Whitmore: something\'s in the way out front, sir.'); return; }
    let v = Homes.cars.get(c.id);
    if (!v || v.removed || v.dead) { if (v && !v.removed) v.remove(); v = Vehicles.spawn(c.type, spot.x, spot.z, spot.h, { parked: true, color: c.color }); if (c.mods) Mods.apply(v, JSON.parse(JSON.stringify(c.mods))); Homes.own(v, c); }
    if (v.isPlayer) return;
    v.h = spot.h; v.x = spot.x - Math.sin(spot.h) * T.mo; v.z = spot.z - Math.cos(spot.h) * T.mo; v.vx = v.vz = v.w = 0; v.y = EST.y;
    this.carOut = v.id;
    HUD.toast(`Whitmore: your ${T.name} is out front, sir.`);
    Audio.ui && Audio.ui();
  },
  askMeal(T) {
    const chef = this.ped('chef');
    Dating.you(T.staff.id === 'chef' ? 'Make me something to eat?' : 'I\'d like something to eat.', () => {
      if (this.mealAt) { Dating.say(this.mealAt.ready ? 'It\'s on the table, sir.' : 'It\'s on its way, sir.'); Dating.next(); return; }
      if (chef) { const h = Time.hour; this.mealAt = { t: Game.time + HOUSE.mealT, what: h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : 'Dinner' }; Dating.say(T.staff.id === 'chef' ? 'Give me a few minutes. Sit, I\'ll bring it to the table.' : `I'll tell Camille. ${this.mealAt.what} at the table in a few minutes, sir.`); }
      else { this.mealAt = { t: Game.time + 8, what: 'A sandwich' }; Dating.say('Camille has gone home, sir. I\'ll make you a sandwich myself.'); }
      Dating.next();
    });
  },
  // the meal ready: a plate at your place at the dining table; E there to sit down to it
  mealTick() {
    const M = this.mealAt;
    if (!M || M.ready || Game.time < M.t) return;
    // (you've gone out: it goes back in the kitchen)
    if (!inEstate(Player.x, Player.z)) { this.mealAt = null; return; }
    M.ready = true;
    HUD.toast(`${M.what === 'A sandwich' ? 'Whitmore' : 'Camille'}: ${M.what === 'A sandwich' ? 'your sandwich is on the table, sir.' : M.what.toLowerCase() + '\'s on the table.'}`, 'good');
  },
  seat() { const FY = EST.floorY; return { x: 273, z: -166.7, h: Math.PI, y: FY, pose: 'dine', table: { x: 273, z: -169, y: FY + 0.78 } }; },
  promptE(key) {
    const P = Player;
    if (P.state !== 'foot') return null;
    const M = this.mealAt, s = this.seat();
    if (M && M.ready && d2(P.x, P.z, s.x, s.z) < 2.2 * 2.2 && Math.abs(P.y - s.y) < 1) return `${key('E')} Sit down to ${M.what === 'A sandwich' ? 'your sandwich' : M.what.toLowerCase()}`;
    const O = EST.office;
    if (d2(P.x, P.z, O.x, O.z) < 1.3 * 1.3 && Math.abs(P.y - EST.floorY) < 1) return `${key('E')} Your laptop: the accounts`;
    return null;
  },
  interact() {
    const P = Player;
    if (P.state !== 'foot') return false;
    const M = this.mealAt, s = this.seat();
    if (M && M.ready && d2(P.x, P.z, s.x, s.z) < 2.2 * 2.2 && Math.abs(P.y - s.y) < 1) {
      this.mealAt = null;
      const m = M.what === 'A sandwich' ? { hand: 'burger', drink: 'water', heal: 50, text: 'A club sandwich, cut in triangles. Whitmore doesn\'t do things by halves.' } : M.what === 'Breakfast' ? { fork: true, drink: 'coffee', heal: 80, text: 'Eggs, sourdough, fruit, strong coffee. A proper breakfast.' } : { fork: true, drink: 'wine', heal: 100, text: `${M.what} by Camille. Restaurant food, at your own table.` };
      Meals.dine(s, m, true);
      return true;
    }
    const O = EST.office;
    if (d2(P.x, P.z, O.x, O.z) < 1.3 * 1.3 && Math.abs(P.y - EST.floorY) < 1) { this.accounts(); return true; }
    return false;
  },
  laundry(T) {
    Dating.you(T.staff.id === 'butler' ? 'See to my laundry, would you?' : 'Could you see to my laundry?', () => {
      const H = Save.d.home, n = H.dirt ? Object.keys(H.dirt).length : 0;
      if (H.dirt) for (const k in H.dirt) { const r = H.dirt[k]; if (r && typeof r === 'object') { for (const q in r) if (typeof r[q] === 'number') r[q] = 0; } }
      if (Laundry.dress && Player.look) { Laundry.dress(Player.look, Laundry.rec(Laundry.keyOf(H.outfit))); if (Player.slot >= 0) Humans.paint(Player.slot, Player.look); }
      Dating.say(T.staff.id === 'butler' ? 'Rosa will have everything washed and pressed by this evening, sir. Consider it done.' : n ? 'Washed, dried, folded, put away. Consider it done.' : 'It\'s all clean already. I did it this morning.');
      this.rel(T.staff, 1); Dating.next();
    });
  },
  party(T) {
    Dating.you(Homes.party ? 'That\'s enough of the party.' : 'Get the house ready for a party tonight.', () => {
      if (Homes.party) { Homes.endParty(); Dating.say('Very good, sir. I\'ll see everyone out.'); }
      else { Homes.startParty(); Dating.say('Very good, sir. The guests are already arriving.'); }
      Dating.next();
    });
  },
  driver(T) {
    Dating.you('Send for my driver.', () => {
      const D = Save.d.staff && Save.d.staff.driver;
      if (D && D.until > Staff.now()) { Staff.callDriver(); Dating.say(`${D.name} is on the way round, sir.`); }
      else Dating.say('You don\'t have a driver today, sir. Sterling Protective will send one: it\'s in your phone.');
      Dating.next();
    });
  },
  nightOff(T) {
    const H = this.S(), off = H.off > this.clock();
    Dating.you(off ? 'Have the staff come back in.' : 'Give the staff the night off.', () => {
      if (off) { H.off = -1; Dating.say('Very good, sir. They\'ll be in shortly.'); }
      else { const h = Time.hour, to = h < 6 ? 6 - h : 30 - h; H.off = this.clock() + to; Dating.say('Very good, sir. I\'ll send them home. I\'ll stay on, if that suits.'); }
      Dating.next();
    });
  },
  wagesTalk(T) {
    Dating.you('What do I owe the staff?', () => {
      const H = this.S(), tot = HOUSE_STAFF.reduce((s, R) => s + R.wage, 0), next = H.paidAt === null ? 0 : Math.max(0, HOUSE.week - (this.clock() - H.paidAt));
      Dating.say(`${fmtMoney(tot)} a week for all seven of us, sir: it comes out of the account ${next < 24 ? 'tomorrow' : `in ${Math.ceil(next / 24)} days`}. Camille ${fmtMoney(1400)}, Rosa and Mei ${fmtMoney(950)} each, Imani ${fmtMoney(900)}, Kayla ${fmtMoney(1200)}, Ray ${fmtMoney(1600)}, and myself ${fmtMoney(2200)}.`);
      Dating.next();
    });
  },
  // wages: every seven days, out of the bank (the first week from when they started)
  payroll() {
    const H = this.S(), now = this.clock();
    if (H.paidAt === null) { H.paidAt = now; return; }
    if (now - H.paidAt < HOUSE.week) return;
    H.paidAt += HOUSE.week;
    const tot = HOUSE_STAFF.reduce((s, R) => s + R.wage, 0);
    if (Money.can(tot)) { Money.pay(tot); HUD.toast(`The staff's wages for the week: ${fmtMoney(tot)}`); }
    else HUD.toast('Whitmore: the staff\'s wages are due and the account can\'t cover them, sir.');
  },
  // ---------- Ray: all the cars at once ----------
  overhaul(T) {
    Dating.you('Go over all my cars, would you?', () => {
      const H = Save.d.home, cars = (H.cars || []).filter(c => c.bay !== 'pad' && !c.impound && !c.papers);
      let tyres = 0, svc = 0, fixed = 0, cost = 0;
      // (what each one needs and what it comes to, first: nothing's touched till the account says yes)
      const jobs = [];
      for (const c of cars) {
        const v = Homes.cars.get(c.id), live = v && !v.removed && !v.isPlayer ? v : null, W = c.wear, j = { c, v: live, fix: !!(live && live.health < 999), ty: false, sv: false };
        if (W && W.tr) {
          const sty = VTYPES[c.type] ? VTYPES[c.type].style : '', cls = KIT_STYLES.includes(sty) ? 'exotic' : SPORT_STYLES.includes(sty) ? 'sport' : 'std';
          if (Math.min(...W.tr) < 0.45 || W.sp >= 0 || (W.pr || []).some(q => q < 0.75) || (W.leak || []).some(q => q > 0)) { j.ty = true; cost += 4 * Math.round(TYRE.price[cls] * 0.75); }
          if (W.odo !== undefined && W.svc !== undefined && W.odo - W.svc >= TYRE.svcKm * 0.8) { j.sv = true; cost += Math.round(TYRE.svc[cls] * 0.75); }
        }
        jobs.push(j);
      }
      if (cost && !Money.can(cost)) { Dating.say(`Parts come to ${fmtMoney(cost)}, boss, and the account says no.`); Dating.next(); return; }
      if (cost) Money.pay(cost);
      for (const { c, v, fix, ty, sv } of jobs) {
        const W = c.wear;
        if (fix) { v.repair(); fixed++; }
        if (ty) { for (let i = 0; i < 4; i++) { W.tr[i] = 1; if (W.pr) W.pr[i] = 1; if (W.leak) W.leak[i] = 0; if (W.sh) W.sh[i] = 0; if (W.cause) W.cause[i] = null; } W.sp = -1; W.spKm = 0; if (W.kit) W.kitUsed = false; else W.spare = true; tyres++; }
        if (sv) { W.svc = W.odo; svc++; }
        if (v && W) Wear.load(v, c);
      }
      Dating.say(fixed + tyres + svc === 0 ? `All ${cars.length} of them are in good shape. I check them every morning.` : `Done. ${fixed ? fixed + ' straightened out, ' : ''}${tyres ? 'new tyres on ' + tyres + ', ' : ''}${svc ? svc + ' serviced, ' : ''}parts at cost: ${fmtMoney(cost)}.`);
      Save.write(); Dating.next();
    });
  },
  washAll(T) {
    Dating.you('Wash all my cars.', () => {
      const H = Save.d.home; let n = 0;
      for (const c of H.cars || []) { if (c.bay === 'pad' || c.impound || c.papers) continue; if ((c.dirt || 0) > 0.02 || (c.mud || 0) > 0.02) n++; c.dirt = 0; c.mud = 0; const v = Homes.cars.get(c.id); if (v && !v.removed && !v.isPlayer) Dirt.clean(v); }
      Dating.say(n ? `${n} of them needed it. Washed, dried, waxed. Give me an hour.` : 'They\'re all clean. Nobody drives them but you.');
      Save.write(); Dating.next();
    });
  },
  // ---------- Kayla: a session with her counts double ----------
  train(T) {
    Dating.you('Let\'s train.', () => {
      const why = Homes.trainBlock ? Homes.trainBlock() : null;
      if (why) { Dating.say(why.replace(/^You /, 'You ')); Dating.next(); return; }
      Dating.say('Treadmill first. Then we lift. Don\'t make that face.');
      T.done = 1.6; T.after = () => { this.trainBoost = true; Homes.workout(); if (!Acts.cur || Acts.cur.def.name !== 'Workout') this.trainBoost = false; };
      this.rel(T.staff, 3);
      Dating.renderTalk();
    });
  },
  // ---------- the laptop in the study: the household accounts ----------
  accounts() {
    const H = Save.d.home, cars = (H.cars || []).filter(c => c.bay !== 'pad').length, tot = HOUSE_STAFF.reduce((s, R) => s + R.wage, 0);
    const worth = (H.cars || []).reduce((s, c) => s + ((DEALER.prices[c.type]) || 0), 0);
    HUD.openShop('custom', {
      title: 'Your accounts', sub: `Cash ${fmtMoney(Save.d.cash)} · bank ${fmtMoney(Money.bank())}`,
      items: () => [
        { id: 'a1', name: 'In the garage', desc: `${cars} of ${EST.bays.length} bays · about ${fmtMoney(worth)} at list price`, price: 0, btnText: '—', custom: () => true, keepOpen: true },
        { id: 'a2', name: 'The household', desc: `${HOUSE_STAFF.length} staff · ${fmtMoney(tot)} a week in wages`, price: 0, btnText: '—', custom: () => true, keepOpen: true },
        { id: 'a3', name: 'Your skills', desc: `Strength ${Math.round(Save.d.skills.strength)} · stamina ${Math.round(Save.d.skills.stamina)} · driving ${Math.round(Save.d.skills.driving || 0)}`, price: 0, btnText: '—', custom: () => true, keepOpen: true },
      ],
    });
  },
};
