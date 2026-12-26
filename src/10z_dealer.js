// ============================================================
// The sales floor at Larkspur Motor Gallery (laid out in 02m_dealer.js, drawn in 04q_dealer.js). The cars on show
// come and go with you (within a couple of hundred metres); the front-left one turns on its podium. Walk up to any
// of them and press E: a panel opens beside it with the price and what it does, 48 colours to try on it, and Buy.
// A bought car is paid from the bank, put on your garage's list at home in the colour you chose, and left at the
// curb outside with the keys in it. With the garage full, sell one of yours first (a little over half its price,
// less if it's banged up). Salespeople at the desk and on the floor, people looking round.
// Or steal one: F at any car on show gets you in. The staff call it in (two stars for the lot, three for the
// showroom), the alarm goes; drive it out of the doors or through the glass. After hours the doors are locked and
// nobody's in: break a pane (a car or a bullet will do it) and the alarm calls the police. Point a gun at the staff
// and they'll empty the safe. A stolen car is hot: lose the police, then put it in your garage at home to keep it.
// ============================================================
Object.assign(Dealer, {
  cars: [], session: null, spinA: 0, staffL: [], waiting: [], drive: null, retired: [],
  TEST_DRIVE: 240, TOO_FAR: 900,
  shut: false, doorBroken: false, ring: 0, ringT: 0, robT: 0, robbedAt: -1e9, broken: 0,
  init() {
    this.el = { box: $('carShop'), name: $('csName'), sub: $('csSub'), car: $('csCar'), cash: $('csCash'), rows: $('csRows'), info: $('csInfo'), keys: $('csKeys'), back: $('csBack'), crumb: $('csCrumb'), chip: $('tdChip'), tdTime: $('tdTime'), tdObj: $('tdObj') };
    if (this.el.back) this.el.back.onclick = () => this.back();
    if (this.el.box) this.el.box.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
    // (the glass: a pane hit hard enough by a car, or by a bullet, comes down)
    if (DEALER.panes) for (const P of DEALER.panes) P.box.onBreak = (how, who) => this.breakGlass(P.box.pane, how, who);
    if (DEALER.doorBox) DEALER.doorBox.onBreak = (how, who) => this.breakGlass('door', how, who);
  },
  isOpen() { const h = Time.hour; return h >= DEALER.hours[0] && h < DEALER.hours[1]; },
  // (going out with someone in car sales: 10% off; and if Larkspur's yours, what the cars cost you)
  price(type) { const p = DEALER.prices[type] || 0; if (typeof Biz !== 'undefined' && Biz.owns('dealer')) return Math.round(p * BIZ_ECON.dealer.c / 50) * 50; return Perks.has('dealer') ? Math.round(p * 0.9 / 50) * 50 : p; },
  // what it'll fetch traded in: a little over half, less for damage
  tradeIn(c) { const v = Homes.cars.get(c.id), hp = v && !v.removed ? clamp(v.health / 1000, 0.3, 1) : 1; return Math.round((DEALER.prices[c.type] || 0) * 0.55 * (0.6 + 0.4 * hp) / 50) * 50; },
  // ---------- each frame ----------
  update(dt) {
    if (!this.spots.length) return;
    const d = Math.hypot(Player.x - 1415.5, Player.z - 296);
    this.spinA = (this.spinA + dt * 0.16) % TAU;
    // the cars on show
    if (d < 130 && !this.cars.length) this.spawnCars();
    else if (d > 230 && this.cars.length) this.clearCars();
    // after hours: the doors shut and locked (not on you, if you're still inside), the staff gone home
    const open = this.isOpen(), wantShut = !open && !this.doorBroken && !this.at(Player.x, Player.z);
    if (wantShut !== this.shut && (wantShut || open || this.doorBroken)) {
      this.shut = wantShut;
      if (DEALER.doorBox) DEALER.doorBox.dead = !wantShut;
      if (typeof DealerGfx !== 'undefined') DealerGfx.setDoors(wantShut);
    }
    // the alarm, ringing on (you hear it from the street)
    if (this.ring > 0) {
      this.ring -= dt; this.ringT -= dt;
      if (this.ringT <= 0) { this.ringT = 4; if (d < 160) Audio.alarm(1415.5, 299); }
    }
    for (const c of [...this.cars]) {
      const v = c.v; if (!v || v.removed) continue;
      if (v.dead) continue;
      // (in at its door, or in it: that's a theft)
      const q = Player.seq;
      if (v.isPlayer || (Player.state === 'entering' && q && q.v === v && q.phase !== 'go')) { this.theft(c); continue; }
      const s = c.s, h = s.spin ? s.h + this.spinA : s.h;
      v.h = h; v.x = s.x - Math.sin(h) * v.t.mo; v.z = s.z - Math.cos(h) * v.t.mo; v.vx = v.vz = v.w = 0; v.asleep = true;
      v.y = CURB + (s.in ? 0.12 : 0);
    }
    this.staff(d);
    this.holdup(dt);
    // (someone says hello as you come in)
    if (this.at(Player.x, Player.z) && !this.greeted) { this.greeted = true; this.talk('hello'); }
    else if (d > 60) this.greeted = false;
    if (this.session) this.tick(dt);
    this.tickDrive(dt);
    // test cars handed back: locked, and taken away once you've gone (or, left out in the city, once out of sight)
    for (let i = this.retired.length - 1; i >= 0; i--) {
      const r = this.retired[i], v = r.v;
      if (!v || v.removed) { this.retired.splice(i, 1); continue; }
      const dd = Math.hypot(v.x - Player.x, v.z - Player.z);
      if (dd > 40 || (r.away && dd > 12 && !Traffic.visible(v.x, v.z, 0.5))) { if (!v.isPlayer) v.remove(); this.retired.splice(i, 1); }
    }
  },
  spawnCars() {
    for (const s of this.spots) {
      const T = VTYPES[s.type]; if (!T) continue;
      // (a car left standing on its spot: one you stole and dumped is taken back; yours, or one you're in, keeps it)
      const there = Vehicles.list.filter(o => !o.removed && Math.hypot(o.cx - s.x, o.cz - s.z) < 3.4);
      if (there.some(o => o.isPlayer || o.owned || o.policeUnit || o.ai)) continue;
      for (const o of there) o.remove();
      const col = s.col || pick(T.colors || PAINTS);
      const v = Vehicles.spawn(s.type, s.x - Math.sin(s.h) * T.mo, s.z - Math.cos(s.h) * T.mo, s.h, { parked: true, color: col });
      // (alarmed, and not locked to you: F gets you in, E still opens the panel)
      v.alarm = true; v.missionCar = false; v.display = true; v.fromDealer = true;
      this.cars.push({ s, v, col });
    }
  },
  clearCars() {
    for (const c of this.cars) if (c.v && !c.v.removed && !c.v.isPlayer) c.v.remove();
    this.cars = [];
    // (cars of theirs you took and left lying about the place, they take back)
    for (const o of [...Vehicles.list]) if (o.fromDealer && !o.removed && !o.isPlayer && !o.owned && Math.hypot(o.cx - 1415.5, o.cz - 296) < 45) o.remove();
    // (and while you're away the glaziers come: every pane back in)
    if (this.broken) {
      for (const P of DEALER.panes) { P.box.dead = false; P.box.broken = false; }
      this.doorBroken = false; this.broken = 0; this.shut = null;
      if (typeof DealerGfx !== 'undefined') DealerGfx.repair();
    }
  },
  staff(d) {
    const L = this.staffL;
    if (d > 110 || (!this.isOpen() && !L.length)) { for (const p of L) if (!p.removed) p.remove(); L.length = 0; this.staffed = false; return; }
    // (closing time: once you're out of the way, they go home)
    if (!this.isOpen() && !this.at(Player.x, Player.z) && d > 40) { for (const p of L) if (!p.removed) p.remove(); L.length = 0; this.staffed = false; return; }
    if (this.staffed || d > 80) return;
    this.staffed = true;
    const suit = () => fillLook({ wealth: 2, jacket: true, shirt: pick(['#1d2433', '#2a2c30', '#3a3f46']), pants: '#1d1f24', fem: Math.random() < 0.45 });
    const spots = [[DEALER.desk.x, DEALER.desk.z - 0.9, 0, suit(), 'desk'], [1418.6, 290.2, -2.2, suit(), 'floor']];
    // and people looking at the cars
    // (inside: round a podium; on the lot: at a car's nose, to one side of its price stand, the cars being close together)
    const pool = this.spots.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    for (const s of pool) {
      const T = VTYPES[s.type]; if (!T) continue;
      let x, z;
      if (s.in) { const a = rand(0, TAU); x = s.x + Math.sin(a) * 3.4; z = s.z + Math.cos(a) * 3.4; }
      else { const fx = Math.sin(s.h), fz = Math.cos(s.h), sd = Math.random() < 0.5 ? -1 : 1, d = T.L / 2 + 1.0; x = s.x + fx * d + fz * sd * 0.9; z = s.z + fz * d - fx * sd * 0.9; }
      spots.push([x, z, Math.atan2(s.x - x, s.z - z), fillLook({ wealth: randi(1, 2) }), 'look']);
    }
    for (const [x, z, h, look, k] of spots) {
      if (pointFree && !pointFree(x, z, 0.3)) continue;
      const p = Peds.spawnAt(x, z, { h, look, state: 'idle', tag: 'dealer', noMind: true });
      p.timer = 1e9; p.curious = true; p.anim.gest = k === 'desk' ? 0.3 : k === 'floor' ? 0.5 : 0.15; p.dealerStaff = k;
      L.push(p);
    }
  },
  // the nearest salesperson says something (out loud, a line over their head)
  talk(kind) {
    const L = this.staffL.filter(p => !p.removed && !p.dead && p.dealerStaff !== 'look');
    if (!L.length || typeof Brain === 'undefined' || !Brain.bark) return;
    const p = L.reduce((a, b) => (Math.hypot(a.x - Player.x, a.z - Player.z) <= Math.hypot(b.x - Player.x, b.z - Player.z) ? a : b));
    const h = Time.hour, part = h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening';
    const lines = {
      hello: [`${part}! Welcome to Larkspur. Take your time.`, `${part}. Anything catches your eye, just say.`, 'Welcome in. Have a look round, no rush.'],
      look: ['Good eye. That one won\'t be here long.', 'Want to see it in another colour?', 'Take it round the block if you like.'],
      bought: ['Congratulations! It\'s out front, keys in it.', 'Pleasure doing business. Enjoy it.'],
      back: ['So? How did it feel?', 'Told you. Different animal, isn\'t it?'],
      steal: ['Hey! Get out of that car!', 'That\'s not yours! Somebody call the police!', 'Stop! Thief!', 'I\'m calling the police!'],
      glass: ['Whoa! What are you doing?!', 'Somebody call the police!'],
      holdup: ['Okay, okay! Don\'t shoot!', 'Easy! Take it, take it!'],
    }[kind];
    if (lines) Brain.bark(p, pick(lines), 3.2, 'calm');
  },
  // ---------- on foot by a car on show ----------
  nearCar() {
    if (Player.state !== 'foot' || this.session) return null;
    let best = null, bd = 3.4;
    for (const c of this.cars) {
      const v = c.v; if (!v || v.removed || v.dead) continue;
      const sh = Math.sin(v.h), ch = Math.cos(v.h), dx = Player.x - v.cx, dz = Player.z - v.cz;
      const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch, qx = clamp(lx, -v.t.Wd / 2, v.t.Wd / 2), qz = clamp(lz, -v.t.L / 2, v.t.L / 2);
      const dd = Math.hypot(lx - qx, lz - qz);
      if (dd < bd) { bd = dd; best = c; }
    }
    return best;
  },
  prompt(key) {
    const c = this.nearCar(); if (!c) return null;
    return this.isOpen() && this.staffL.some(p => !p.removed && !p.dead && p.dealerStaff === 'desk')
      ? `${key('E')} Look at the ${c.v.t.name} (${fmtMoney(this.price(c.s.type))}) &nbsp; ${key('F')} Steal it`
      : `${key('F')} Steal the ${c.v.t.name} · Larkspur's closed`;
  },
  // (E opens the panel; F is for getting in, and that's stealing it)
  interact() {
    const c = this.nearCar(); if (!c) return false;
    if (Input.pressed && Input.pressed.has('KeyF')) return false;
    if (!this.isOpen() || !this.staffL.some(p => !p.removed && !p.dead && p.dealerStaff === 'desk')) { HUD.toast(`${DEALER.name} is closed: open ${DEALER.hours[0]} in the morning till ${DEALER.hours[1] - 12} at night.`); return true; }
    this.open(c); return true;
  },
  blips() { return [{ x: 1415.5, z: 312, car: true, color: '#e0c27a', small: true, name: DEALER.name, desc: 'Car dealership: buy a car (delivered to your garage at home), or sell one of yours' }]; },
  // ---------- stealing ----------
  // a car on show taken: off its spot, the alarm, and the police called (by the staff, or the alarm company after
  // hours): two stars for the lot, three for the showroom. They know the car.
  theft(c) {
    if (c.stolen) return;
    c.stolen = true;
    this.cars = this.cars.filter(k => k !== c);
    const v = c.v, T = v.t, stars = c.s.in ? 3 : 2;
    v.display = false; v.lifted = false; v.asleep = false; v.dealerStolen = true;
    if (!v.alarmed) { v.alarmed = true; Audio.alarm(v.cx, v.cz); }
    const seen = this.staffL.some(p => !p.removed && !p.dead && p.dealerStaff !== 'look');
    Police.addHeat(stars, stars, { x: v.cx, z: v.cz }, typeof Mask !== 'undefined' && Mask.on);
    Police.suspectCar = v;
    if (seen) { this.talk('steal'); this.panic(v.cx, v.cz); }
    else this.ring = Math.max(this.ring, 45);
    Save.d.stats.dealerThefts = (Save.d.stats.dealerThefts || 0) + 1;
    HUD.toast(seen ? `They saw you take the ${T.name}: the police are on their way, and they know the car.` : `The alarm's gone at ${DEALER.name}: the police are on their way for the ${T.name}.`);
    HUD.hint('dealertheft', 'A stolen car is hot: the police know it. Lose them, then put it in your garage at home and it\'s yours to keep, or take it to Bayside Auto Salvage at the docks: they buy anything, and do new papers.');
  },
  // a pane (or the doors) broken: by you (a car you're driving, your gun) it's the alarm and the police
  breakGlass(i, how, who) {
    const B = i === 'door' ? DEALER.doorBox : DEALER.panes[i] && DEALER.panes[i].box;
    if (!B || B.dead) return;
    B.dead = true; B.broken = true; this.broken++;
    if (i === 'door') { this.doorBroken = true; this.shut = false; }
    if (typeof DealerGfx !== 'undefined') DealerGfx.breakPane(i);
    const byYou = who === Player || (who && who.isPlayer);
    if (!byYou) return;
    const x = i === 'door' ? (DEALER.door[0] + DEALER.door[1]) / 2 : B.x0 + (B.x1 - B.x0) / 2, z = B.z0 + (B.z1 - B.z0) / 2;
    const seen = this.staffL.some(p => !p.removed && !p.dead && p.dealerStaff !== 'look');
    if (seen) { this.talk('glass'); this.panic(x, z); }
    this.ring = Math.max(this.ring, 45); this.ringT = 0;
    Police.addHeat(2, 2, { x, z }, typeof Mask !== 'undefined' && Mask.on);
    if (!this.glassToast || Game.time - this.glassToast > 20) { this.glassToast = Game.time; HUD.toast(`The glass is in at ${DEALER.name}: the alarm's called the police.`); }
  },
  // everyone in the place runs for it
  panic(x, z) {
    for (const p of this.staffL) {
      if (p.removed || p.dead) continue;
      p.state = 'flee'; p.timer = rand(7, 12); p.flee.x = x; p.flee.z = z; p.panic = true; p.hands = Math.random() < 0.4; p.anim.gest = 0;
    }
  },
  // ---------- a gun on the staff: they empty the safe ----------
  holdup(dt) {
    if (!Player.raised || Player.vehicle || Arsenal.cur === 'fists' || !this.at(Player.x, Player.z)) { this.robT = Math.max(0, this.robT - dt); return; }
    const fx = -Math.sin(CameraRig.yaw), fz = -Math.cos(CameraRig.yaw);
    let tgt = null;
    for (const p of this.staffL) {
      if (p.removed || p.dead || p.dealerStaff === 'look') continue;
      const dx = p.x - Player.x, dz = p.z - Player.z, d = Math.hypot(dx, dz) || 1;
      if (d < 12 && (dx * fx + dz * fz) / d > 0.8) tgt = p;
    }
    if (!tgt || Game.time - this.robbedAt < 600) { this.robT = Math.max(0, this.robT - dt); return; }
    if (!this.robT) { this.talk('holdup'); for (const p of this.staffL) if (p !== tgt && !p.removed && !p.dead) { p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = Player.x; p.flee.z = Player.z; p.panic = true; } }
    this.robT += dt;
    tgt.handsUpT = 2; tgt.state = 'idle'; tgt.timer = 1e9;
    if (this.robT > 2.6) {
      const cash = Math.round(rand(3200, 8800) / 50) * 50;
      Game.addCash(cash); Audio.cash();
      HUD.toast(`The safe's emptied into a bag: ${fmtMoney(cash)}. Get out before the police arrive.`);
      Police.addHeat(2, 2, null, typeof Mask !== 'undefined' && Mask.on);
      Game.stat && Game.stat('robberies');
      this.robbedAt = Game.time; this.robT = 0;
      tgt.handsUpT = 6;
      if (typeof Brain !== 'undefined' && Brain.note) { Brain.note(tgt, 'robbed'); if (!(typeof Mask !== 'undefined' && Mask.on)) Brain.raiseDanger(tgt.x, tgt.z, 0.35); }
    }
  },
  // ---------- the panel ----------
  open(c) {
    const S = this.session = { c, type: c.s.type, col: c.col, view: 'car', sel: 0, t: 0, cam: null, flash: null };
    Input.releasePointer();
    document.body.classList.add('tuning');
    this.el.box.hidden = false;
    // (the camera starts where it is and swings round to the car's front three-quarter)
    const cp = camera.position, v = c.v, dx = cp.x - v.cx, dz = cp.z - v.cz;
    S.cam = { yaw: Math.atan2(dx, dz), pitch: 0.2, dist: clamp(Math.hypot(dx, dz), 3, 9), look: [v.cx, v.y + 0.6, v.cz] };
    Audio.ui();
    this.render();
    if (Math.random() < 0.6) this.talk('look');
  },
  close() {
    const S = this.session; if (!S) return;
    // (back to the colour it was, unless it's been sold to you)
    if (S.c.v && !S.c.v.removed && S.tried) { S.c.v.color = S.c.col; Mods.apply(S.c.v, { paint: S.c.col }); }
    this.session = null;
    this.el.box.hidden = true;
    document.body.classList.remove('tuning');
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    CameraRig.yaw = Player.h + Math.PI; CameraRig.lookT = 9;
    Input.focusGame();
  },
  back() { const S = this.session; if (!S) return; if (S.view !== 'car') { S.view = 'car'; S.sel = 0; this.render(); Audio.ui(); return; } this.close(); },
  tick(dt) {
    const S = this.session;
    S.t += dt;
    if (S.pend && (S.pendT -= dt) <= 0) { const hex = S.pend; S.pend = null; this.tryOn(hex); }
    if ((S.cashT = (S.cashT || 0) - dt) <= 0) { S.cashT = 0.25; if (this.el.cash) this.el.cash.textContent = fmtMoney(Money.total()); }
    if (Player.state !== 'foot' || Game.over) this.close();
  },
  tryOn(hex) { const S = this.session, v = S.c.v; if (!v || v.removed) return; S.tried = true; v.color = hex; Mods.apply(v, { paint: hex }); },
  // what's in the list now
  rows() {
    const S = this.session, R = [];
    if (S.view === 'car') {
      R.push({ name: `Buy it · ${fmtMoney(this.price(S.type))}`, buy: true, act: () => this.buy() });
      R.push({ name: 'Take it for a test drive', right: `${Math.round(this.TEST_DRIVE / 60)} min`, test: true, act: () => this.testDrive() });
      R.push({ name: 'Colour', sub: true, act: () => { S.view = 'colour'; S.sel = Math.max(0, MOD_COLORS.findIndex(c => c[1] === S.col)); this.render(); } });
      R.push({ name: 'Sell one of your cars', sub: true, act: () => { S.view = 'sell'; S.sel = 0; this.render(); } });
      R.push({ name: 'Leave', act: () => this.close(), leave: true });
    } else if (S.view === 'colour') {
      for (const [n, h] of MOD_COLORS) R.push({ name: n, sw: h, act: () => { S.col = h; S.view = 'car'; S.sel = 2; this.render(); Audio.ui(); } });
    } else {
      const cars = Save.d.home.cars.filter(c => c.bay !== 'pad');
      for (const c of cars) {
        const T = VTYPES[c.type], p = this.price(c.type);
        R.push({ name: T ? T.name : c.type, car: c, right: c.papers ? 'new papers' : c.stolen === 'larkspur' ? 'theirs' : c.impound ? 'impounded' : p ? fmtMoney(this.tradeIn(c)) : 'not here', no: !p || c.stolen === 'larkspur' || !!c.impound || !!c.papers, act: () => this.sell(c) });
      }
      if (!R.length) R.push({ name: 'Nothing in your garage', right: '', act: () => {} });
    }
    return R;
  },
  render() {
    const S = this.session, e = this.el; if (!S || !e.box) return;
    const T = VTYPES[S.type], R = this.rows();
    S.sel = clamp(S.sel, 0, R.length - 1);
    e.name.textContent = DEALER.name;
    e.sub.textContent = 'Paid from your account, delivered to your garage at home';
    e.car.textContent = T.name;
    e.cash.textContent = fmtMoney(Money.total());
    e.crumb.querySelector('span').textContent = S.view === 'car' ? T.name : S.view === 'colour' ? `${T.name} › colour` : 'Sell one of your cars';
    e.back.textContent = S.view === 'car' ? '‹ Leave' : '‹ Back';
    e.rows.innerHTML = '';
    if (S.view === 'colour') {
      const grid = document.createElement('div'); grid.className = 'msGrid'; grid.style.gridTemplateColumns = 'repeat(8, 1fr)';
      R.forEach((r, i) => { const c = document.createElement('div'); c.className = 'msSw' + (i === S.sel ? ' sel' : '') + (r.sw === S.col ? ' fit' : ''); c.style.background = r.sw; c.title = r.name; c.onmouseenter = () => this.hover(i); c.onclick = () => { this.hover(i); r.act(); }; grid.append(c); });
      e.rows.append(grid);
    } else {
      // (the car's numbers first, on the car's own page)
      if (S.view === 'car') {
        const spec = document.createElement('div'); spec.className = 'csSpec';
        // (0-60 mph where the speeds are in miles, a touch quicker than 0-100 km/h)
        const imp = Units.imp(), acc = this.zeroTo100(T) * (imp ? 0.965 : 1), drive = { F: 'front-wheel drive', R: 'rear-wheel drive', A: 'all-wheel drive' }[T.drive] || '';
        spec.innerHTML = `<div><b>${fmtMoney(this.price(S.type))}</b><span>${T.cyl || 4} cylinders · ${drive}</span></div><div><b>${Units.speed(T.top)} ${Units.speedLabel().toLowerCase()}</b><span>top speed</span></div><div><b>${acc.toFixed(1)} s</b><span>${imp ? '0-60 mph' : '0-100 km/h'}</span></div>`;
        e.rows.append(spec);
      }
      R.forEach((r, i) => {
        const row = document.createElement('div'); row.className = 'msRow' + (i === S.sel ? ' sel' : '') + (r.leave ? ' leave' : '') + (r.buy ? ' buyRow' : '');
        const sw = document.createElement('i'); sw.className = r.name === 'Colour' ? 'sw' : 'nosw'; if (r.name === 'Colour') sw.style.background = S.col;
        const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
        const pr = document.createElement('span'); pr.className = 'p' + (r.no ? ' no' : ''); pr.textContent = r.right || '';
        if (r.sub) { const a = document.createElement('span'); a.className = 'arrow'; a.textContent = '›'; pr.append(a); }
        row.append(sw, nm, pr);
        row.onmouseenter = () => this.hover(i); row.onclick = () => { this.hover(i); r.act(); };
        e.rows.append(row);
      });
    }
    e.keys.innerHTML = S.view === 'colour' ? '<span><span class="key">↑↓←→</span> choose</span><span><span class="key">Enter</span> pick</span><span><span class="key">Esc</span> back</span>' : `<span><span class="key">↑↓</span> choose</span><span><span class="key">Enter</span> ${S.view === 'sell' ? 'sell' : 'go'}</span><span><span class="key">Esc</span> ${S.view === 'car' ? 'leave' : 'back'}</span><span>drag: look round</span>`;
    this.renderInfo();
  },
  // a rough 0-100 km/h from the power and the weight (and the grip of the driven wheels)
  zeroTo100(T) { const pw = T.tq / T.mass, k = T.drive === 'A' ? 1 : T.drive === 'R' ? 1.08 : 1.15; return clamp(k * 1.6 / Math.pow(pw, 0.85), 2.2, 16); },
  hover(i) {
    const S = this.session; if (!S || S.sel === i) return;
    S.sel = i;
    const kids = S.view === 'colour' ? this.el.rows.querySelector('.msGrid').children : this.el.rows.querySelectorAll('.msRow');
    for (let k = 0; k < kids.length; k++) kids[k].classList.toggle('sel', k === i);
    if (S.view === 'colour') { S.pend = MOD_COLORS[i][1]; S.pendT = 0.08; }
    this.renderInfo();
  },
  move(d) {
    const S = this.session, n = this.rows().length, s = clamp(S.sel + d, 0, n - 1);
    if (s !== S.sel) { this.hover(s); Audio.click(0.35, 1.6); const k = S.view === 'colour' ? this.el.rows.querySelector('.msGrid').children[s] : this.el.rows.querySelectorAll('.msRow')[s]; if (k && k.scrollIntoView) k.scrollIntoView({ block: 'nearest' }); }
  },
  renderInfo() {
    const S = this.session, e = this.el; if (!S || !e.info) return;
    const R = this.rows(), r = R[S.sel], f = S.flash && performance.now() - S.flash.t < 3200 ? S.flash : null;
    let h = '';
    if (f) h = `<div class="${f.cls}">${f.text}</div>`;
    else if (r && r.buy) h = `<div>${VTYPES[S.type].name} in ${(MOD_COLORS.find(c => c[1] === S.col) || ['its showroom colour'])[0]}</div><div class="d">${this.freeBay() >= 0 ? 'Goes on your garage at home; it waits at the curb outside with the keys in it' : 'Your garage at home is full: sell one of your cars first'}</div>`;
    else if (r && r.test) h = `<div>${Math.round(this.TEST_DRIVE / 60)} minutes in the ${VTYPES[S.type].name}</div><div class="d">Brought round to the curb out front in the colour you've picked. Bring it back there and get out; any damage is on you.</div>`;
    else if (r && r.car) h = `<div>${r.name}</div><div class="d">${r.car.papers ? 'At the salvage yard, getting new papers' : r.car.stolen === 'larkspur' ? 'Taken off this lot: they\'d know it' : r.no ? 'Larkspur doesn\'t deal in those' : 'Paid into your account; it leaves your garage'}</div>`;
    else if (r) h = `<div>${r.name}</div>`;
    e.info.innerHTML = h;
    if (f) { clearTimeout(this._fT); this._fT = setTimeout(() => { if (this.session) this.renderInfo(); }, 3300); }
  },
  flash(text, cls) { const S = this.session; if (!S) return; S.flash = { text, cls, t: performance.now() }; this.renderInfo(); },
  freeBay() { return Homes.giftBay ? Homes.giftBay() : -1; },
  // ---------- buying and selling ----------
  buy() {
    const S = this.session, type = S.type, p = this.price(type), T = VTYPES[type];
    const bay = this.freeBay();
    if (bay < 0) { this.flash(`Your garage at home is full (${EST.bays.length} cars). Sell one of yours first.`, 'bad'); Audio.dry(); return; }
    if (!Money.can(p)) { this.flash(`Not enough in your account (${fmtMoney(p)})`, 'bad'); Audio.dry(); return; }
    Money.pay(p);
    const H = Save.d.home, c = { id: H.nextId++, type, color: S.col, bay, fuel: 1 };
    H.cars.push(c);
    // waiting at the curb: the first free spot along it (or, with all of them taken, it goes straight home)
    const spot = this.curbSpot();
    if (spot) {
      const nv = this.curbCar(type, S.col, spot);
      Homes.own(nv, c);
      this.waiting.push({ v: nv, c });
    }
    Save.d.stats.carsBought = (Save.d.stats.carsBought || 0) + 1;
    Save.write();
    Audio.cash();
    const where = spot ? "It's at the curb outside, keys in it." : "The curb's full, so it's gone to your garage at home.";
    HUD.toast(`${T.name} bought · ${fmtMoney(p)}. ${where}`);
    this.flash(`Yours: the ${T.name}, ${fmtMoney(p)} from your account. ${where}`, 'ok');
    this.talk('bought');
    // (the one on show goes back to its own colour)
    S.tried = true;
    this.render();
  },
  sell(c) {
    const S = this.session, p = this.price(c.type), T = VTYPES[c.type];
    if (!p) { this.flash('Larkspur doesn\'t deal in those.', 'bad'); Audio.dry(); return; }
    if (c.papers) { this.flash('That one\'s at the salvage yard, getting new papers.', 'bad'); Audio.dry(); return; }
    if (c.stolen === 'larkspur') { this.flash('"That one\'s ours. Get out before I call the police."', 'bad'); Audio.dry(); return; }
    if (c.impound) { this.flash('That one\'s at the city impound lot. Get it back first.', 'bad'); Audio.dry(); return; }
    const v = Homes.cars.get(c.id);
    if (v && v.isPlayer) { this.flash('You\'re driving that one.', 'bad'); return; }
    const value = this.tradeIn(c);
    const H = Save.d.home;
    H.cars = H.cars.filter(k => k !== c);
    if (v && !v.removed) v.remove();
    Homes.cars.delete(c.id);
    Save.d.bank = (Save.d.bank || 0) + value;
    Save.write();
    Audio.cash();
    this.flash(`Sold: the ${T.name}, ${fmtMoney(value)} into your account.`, 'ok');
    S.sel = Math.min(S.sel, Math.max(0, this.rows().length - 1));
    this.render();
  },
  // ---------- the curb out front: where bought cars wait and test cars are brought round ----------
  curbSpot() {
    const hz = DEALER.handover.z;
    for (let k = 0; k < DEALER.curbSpots; k++) {
      const x = DEALER.handover.x + k * 6.2;
      if (!Vehicles.list.some(o => !o.removed && (o.owned || o.isPlayer || o.testDrive || o.lifted) && Math.hypot(o.cx - x, o.cz - hz) < 3.6)) return { x, z: hz };
    }
    return null;
  },
  curbCar(type, col, spot) {
    const T = VTYPES[type], hh = DEALER.handover.h;
    // (whatever's parked there is moved on)
    for (const o of [...Vehicles.list]) if (!o.isPlayer && !o.owned && !o.display && !o.ai && !o.testDrive && Math.hypot(o.cx - spot.x, o.cz - spot.z) < 3.6) { if (o.parkedSpot) o.parkedSpot.car = null; o.remove(); }
    return Vehicles.spawn(type, spot.x - Math.sin(hh) * T.mo, spot.z - Math.cos(hh) * T.mo, hh, { parked: true, color: col });
  },
  // ---------- a test drive: the car brought round to the curb in your colour; four minutes, then bring it back ----------
  testDrive() {
    const S = this.session, T = VTYPES[S.type];
    if (this.drive) { this.flash(`You've got the ${VTYPES[this.drive.type].name} out already: bring it back first.`, 'bad'); Audio.dry(); return; }
    if (Police.heatLevel > 0) { this.flash('"Not with the police after you."', 'bad'); Audio.dry(); return; }
    const spot = this.curbSpot();
    if (!spot) { this.flash('The curb out front is full: move one of your cars first.', 'bad'); Audio.dry(); return; }
    const v = this.curbCar(S.type, S.col, spot);
    v.alarm = false; v.missionCar = true; v.counted = true; v.testDrive = true; v.fuel = 1;
    this.drive = { v, type: S.type, spot, t: 0, wait: 0, on: false, hp0: v.health, wp: null, hud: '' };
    this.close();
    Markers.add('testdrive', spot.x, spot.z, 0xe0c27a, 2.6, 2.2);
    Audio.ui();
    HUD.toast(`The ${T.name}'s at the curb out front, keys in it. ${Math.round(this.TEST_DRIVE / 60)} minutes: bring it back here.`);
  },
  // (each frame while one's out)
  tickDrive(dt) {
    const D = this.drive; if (!D) return;
    const v = D.v, T = VTYPES[D.type];
    if (Game.over) { this.endDrive('over'); return; }
    if (!v || v.removed) { this.endDrive('gone'); return; }
    if (v.dead) { this.endDrive('wrecked'); return; }
    const inIt = Player.vehicle === v;
    if (inIt && !D.on) { D.on = true; Markers.remove('testdrive'); }
    if (!D.on) { if ((D.wait += dt) > 120) { this.endDrive('noshow'); return; } }
    else D.t += dt;
    const left = this.TEST_DRIVE - D.t;
    // (its own chip under the clock: a job's sign keeps the job's)
    this.chip(D.on ? left : null, !D.on ? `The ${T.name}'s at the curb out front` : this.atCurb(v) ? 'Get out to hand it back' : `Bring it back to ${DEALER.name}`);
    // back: out of it, by the curb out front
    if (D.on && !inIt && this.atCurb(v) && Math.abs(v.speed) < 1.5) { this.endDrive('back'); return; }
    // once you're away: a marker where it goes back, and the way there on the GPS (unless you've set a waypoint of your own)
    // (by where you are: the GPS calls a waypoint within 24 m reached)
    if (D.on && !D.mk && Math.hypot(v.cx - D.spot.x, v.cz - D.spot.z) > 30 && Math.hypot(Player.x - D.spot.x, Player.z - D.spot.z) > 34) {
      D.mk = true;
      Markers.add('testdrive', D.spot.x, D.spot.z, 0xe0c27a, 3, 2.2);
      if (!Game.waypoint) { D.wp = { x: D.spot.x, z: D.spot.z, name: DEALER.name }; HUD.setWaypoint(D.wp); }
    }
    if (D.on && left <= 0) this.endDrive('late');
    // (they track their test cars: take one across town and that's not a test drive)
    else if (D.on && inIt && Math.hypot(v.cx - D.spot.x, v.cz - D.spot.z) > this.TOO_FAR) this.endDrive('stolen');
  },
  chip(sec, obj) {
    const e = this.el; if (!e || !e.chip) return;
    if (obj == null) { e.chip.hidden = true; return; }
    e.chip.hidden = false;
    const s = Math.max(0, sec || 0), t = sec == null ? '' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    if (e.tdTime.textContent !== t) e.tdTime.textContent = t;
    e.tdTime.classList.toggle('low', sec != null && sec < 30);
    if (e.tdObj.textContent !== obj) e.tdObj.textContent = obj;
  },
  atCurb(v) { const h = DEALER.handover; return Math.abs(v.cz - h.z) < 4 && v.cx > h.x - 7 && v.cx < h.x + DEALER.curbSpots * 6.2 + 1; },
  endDrive(why) {
    const D = this.drive; if (!D) return;
    this.drive = null;
    const v = D.v, T = VTYPES[D.type], p = this.price(D.type);
    Markers.remove('testdrive');
    if (D.wp && Game.waypoint === D.wp) HUD.setWaypoint(null);
    this.chip(null, null);
    // damage is on you: a share of the price by how banged up it came back
    const dmg = v && !v.removed ? clamp((D.hp0 - v.health) / Math.max(1, D.hp0), 0, 1) : 1;
    const charge = (k, min = 0) => { const fee = Math.max(min, Math.round(p * k / 50) * 50), paid = Math.min(fee, Money.total()); if (paid > 0) Money.pay(paid); return fee; };
    if (why === 'back') {
      const fee = dmg > 0.02 ? charge(0.06 * dmg) : 0;
      HUD.toast(fee ? `Test drive over. ${fmtMoney(fee)} from your account for the damage.` : `Test drive over: the ${T.name} back without a scratch.`);
      Audio.ui();
      this.talk('back');
      this.retire(v, false);
    } else if (why === 'wrecked') {
      const fee = charge(0.1);
      HUD.toast(`You wrecked the test car: ${fmtMoney(fee)} from your account.`);
      this.retire(v, true);
    } else if (why === 'late' || why === 'stolen') {
      if (Player.vehicle === v) {
        // still driving it: they call it in (and it's yours, if you lose the police and get it home)
        v.missionCar = false; v.testDrive = false; v.dealerStolen = true;
        Police.addHeat(why === 'stolen' ? 2 : 1.5, why === 'stolen' ? 2 : 1, { x: v.cx, z: v.cz });
        Police.suspectCar = v;
        Save.d.stats.dealerThefts = (Save.d.stats.dealerThefts || 0) + 1;
        HUD.toast(why === 'stolen' ? `That's not a test drive: ${DEALER.name} tracked the ${T.name} across town and reported it stolen.` : `Out of time: ${DEALER.name} reported the ${T.name} stolen.`);
        HUD.hint('dealertheft', 'A stolen car is hot: the police know it. Lose them, then put it in your garage at home and it\'s yours to keep, or take it to Bayside Auto Salvage at the docks: they buy anything, and do new papers.');
      } else {
        const fee = charge(0.02 + 0.06 * dmg, 500);
        HUD.toast(`You left the test car out: ${fmtMoney(fee)} for fetching it.`);
        this.retire(v, true);
      }
    } else this.retire(v, true);
  },
  retire(v, away) {
    if (!v || v.removed) return;
    v.testDrive = false; v.lifted = true; v.missionCar = false;
    if (!v.isPlayer) { v.throttle = 0; v.handbrake = true; }
    this.retired.push({ v, away });
  },
  // (standing still while the panel's open: the keys work the menu)
  scrub(s) {
    if (!this.session) return;
    s.moveX = s.moveY = 0; s.sprint = false; s.jumpPressed = false; s.attackPressed = s.kickPressed = s.fire = s.firePressed = s.aim = false;
    s.grenadePressed = s.reloadPressed = s.coverPressed = s.crouchPressed = s.enterPressed = s.wheelHeld = s.focusPressed = s.maskPressed = false;
    s.weaponDelta = 0; s.weaponSlot = -1;
  },
  // ---------- keys while the panel is open ----------
  key(code, e) {
    const S = this.session; if (!S) return false;
    const grid = S.view === 'colour' ? 8 : 0;
    if (code === 'Escape' || code === 'Backspace') { this.back(); return true; }
    if (code === 'ArrowUp' || code === 'KeyW') { this.move(grid ? -grid : -1); return true; }
    if (code === 'ArrowDown' || code === 'KeyS') { this.move(grid ? grid : 1); return true; }
    if (grid && (code === 'ArrowLeft' || code === 'KeyA')) { this.move(-1); return true; }
    if (grid && (code === 'ArrowRight' || code === 'KeyD')) { this.move(1); return true; }
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space' || code === 'KeyE') { if (!e || !e.repeat) { const r = this.rows()[S.sel]; if (r) r.act(); } return true; }
    return code !== 'KeyP';
  },
  // ---------- the camera: round the car, beside the panel ----------
  camera(dt) {
    const S = this.session; if (!S) return false;
    const v = S.c.v, C = S.cam;
    if (!v || v.removed) { this.close(); return false; }
    const mx = Input.mdx, my = Input.mdy;
    if (Math.abs(mx) + Math.abs(my) > 0.3) { C.yaw -= mx * 0.0045; C.pitch = clamp(C.pitch + my * 0.0035, 0.02, 0.9); C.free = 1; }
    if (!C.free) { C.yaw = dampAngle(C.yaw, v.h + 0.7, 2.2, dt); C.pitch = damp(C.pitch, 0.17, 2.2, dt); C.dist = damp(C.dist, v.t.L + 1.6, 2.2, dt); }
    const lk = [v.cx, v.y + 0.62, v.cz];
    for (let i = 0; i < 3; i++) C.look[i] = damp(C.look[i], lk[i], 5, dt);
    const cp = Math.cos(C.pitch), x = C.look[0] + Math.sin(C.yaw) * cp * C.dist, z = C.look[2] + Math.cos(C.yaw) * cp * C.dist;
    let y = C.look[1] + Math.sin(C.pitch) * C.dist;
    // (indoors, under the ceiling)
    if (this.at(x, z)) y = Math.min(y, CURB + DEALER.CL - 0.3);
    camera.position.set(x, Math.max(y, CURB + 0.4), z);
    camera.lookAt(C.look[0], C.look[1], C.look[2]);
    const W = renderer.domElement.clientWidth || innerWidth, Hh = renderer.domElement.clientHeight || innerHeight;
    const pr = this.el.box && !this.el.box.hidden ? this.el.box.getBoundingClientRect().right : 0;
    S.shift = damp(S.shift || 0, Math.min(pr, W * 0.45) * 0.5, 5, dt);
    if (S.shift > 0.5) camera.setViewOffset(W, Hh, -S.shift, 0, W, Hh);
    const fov = 52;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 3, dt); camera.updateProjectionMatrix(); FX.resize(); }
    CameraRig.tx = C.look[0]; CameraRig.ty = C.look[1]; CameraRig.tz = C.look[2];
    return true;
  },
});
