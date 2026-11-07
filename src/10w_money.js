// ============================================================
// Money: cash on you, and a bank account. You pay by card (out of the account) wherever there's a till; cash goes
// to the carts, a tip, the man on the corner; what you earn comes in cash. The ATMs (at the banks, in the gas
// stations' marts, on a few shop fronts) take cash in and give it out ($3 away from a bank). Fines and bills come
// out of your cash first, then the account. And at night in the rough blocks, someone may want your wallet.
// ============================================================
const MONEY = { keep: 2000, fee: 3, outs: [20, 100, 500, 2000], muggerEvery: [110, 260] };
const Money = {
  atms: [], muggerT: 60, mug: null,
  bank() { return Save.d.bank || 0; },
  total() { return Save.d.cash + this.bank(); },
  can(n, cashOnly) { return cashOnly ? Save.d.cash >= n : this.total() >= n; },
  // pay n: by card out of the account; the cash in your pocket when the account's short (or it's cash only)
  pay(n, cashOnly) {
    if (n <= 0) return true;
    const b = this.bank();
    if (!cashOnly && b >= n) { Save.d.bank = Math.round((b - n) * 100) / 100; HUD.bankPulse && HUD.bankPulse(); return true; }
    if (Save.d.cash >= n) { Game.addCash(-n); return true; }
    if (!cashOnly && b + Save.d.cash >= n) { const c = Save.d.cash; Game.addCash(-c); Save.d.bank = Math.round((b - (n - c)) * 100) / 100; HUD.bankPulse && HUD.bankPulse(); return true; }
    return false;
  },
  // a fine or a bill: it takes what there is, cash first, then the account
  take(n) {
    const c = Math.min(Save.d.cash, n);
    Game.addCash(-c);
    if (n > c) { Save.d.bank = Math.max(0, this.bank() - (n - c)); HUD.bankPulse && HUD.bankPulse(); }
  },
  deposit(n) { n = Math.min(n, Save.d.cash); if (n <= 0) return 0; Game.addCash(-n); Save.d.bank = this.bank() + n; return n; },
  withdraw(n, fee = 0) { if (this.bank() < n + fee) return false; Save.d.bank = this.bank() - n - fee; Game.addCash(n); return true; },
  // ---------- the ATMs ----------
  // outside each bank by its door, and on the fronts of a dozen shops across town (plus inside every gas
  // station's mart, and the one in each bank's lobby: those are part of the rooms)
  layout() {
    this.atms = [];
    const put = (s, bankAtm) => {
      const W = s.W, u = Math.max(s.ru0 + 0.45, s.dU0 - 0.75);
      const x = W.ax + W.tx * u + W.nx * 0.3, z = W.az + W.tz * u + W.nz * 0.3;
      const a = { x, z, h: Math.atan2(W.nx, W.nz), bank: bankAtm, shop: s, id: this.atms.length };
      this.atms.push(a);
      City.circles.push({ x, z, r: 0.38, h: CURB + 1.7, kind: 'solid', ref: null });
    };
    for (const s of Banks.list) put(s, true);
    // (the twelve street ATMs are the old city's and V28's: V65's land gets a pick of its own)
    const R = mulberry32(4407), cands = Shops.list.filter(s => s.kind === 'store' && !s.station && s.wealth >= 1 && s.dU0 - s.ru0 > 2.5 && eraAt(s.door.x, s.door.z) !== 65);
    const picked = [];
    for (let k = 0; k < 400 && picked.length < 12 && cands.length; k++) {
      const s = cands[Math.floor(R() * cands.length)];
      if (picked.includes(s) || picked.some(q => Math.hypot(q.door.x - s.door.x, q.door.z - s.door.z) < 140) || Banks.list.some(q => Math.hypot(q.door.x - s.door.x, q.door.z - s.door.z) < 90)) continue;
      picked.push(s);
    }
    for (const s of picked) put(s, false);
    // (V66's land: ten more of its own, from a stream of its own)
    const R2 = mulberry32(6607), c2 = Shops.list.filter(s => s.kind === 'store' && !s.station && s.wealth >= 1 && s.dU0 - s.ru0 > 2.5 && eraAt(s.door.x, s.door.z) === 65), p2 = [];
    for (let k = 0; k < 400 && p2.length < 10 && c2.length; k++) {
      const s = c2[Math.floor(R2() * c2.length)];
      if (p2.includes(s) || p2.some(q => Math.hypot(q.door.x - s.door.x, q.door.z - s.door.z) < 140) || Banks.list.some(q => Math.hypot(q.door.x - s.door.x, q.door.z - s.door.z) < 90)) continue;
      p2.push(s);
    }
    for (const s of p2) put(s, false);
  },
  build() {
    if (!this.atms.length) return;
    const pb = new PBRBuilder(), gl = new PBRBuilder(), Y = CURB;
    const body = _c('#4a5058'), trim = _c('#2a2e34'), blue = _c('#1d4f9c');
    for (const a of this.atms) {
      const s = Math.sin(a.h), c = Math.cos(a.h);
      const at = (u, o) => [a.x + c * u + s * o, a.z - s * u + c * o];
      pb.obox(a.x, a.z, 0.72, 0.5, Y, Y + 1.42, a.h, body, [0.45, 0.6]);
      pb.obox(a.x, a.z, 0.76, 0.54, Y + 1.42, Y + 1.72, a.h, blue, [0.4, 0.2]);
      // the screen, tipped back a little, and the keypad and the card slot under it
      const [sx, sz] = at(0, 0.255);
      gl.obox(sx, sz, 0.42, 0.02, Y + 1.08, Y + 1.34, a.h, _c('#7ec8ff'), [0, 0]);
      const [kx, kz] = at(0, 0.27);
      pb.obox(kx, kz, 0.36, 0.06, Y + 0.86, Y + 0.98, a.h, trim, [0.5, 0.5]);
      const [cx2, cz2] = at(0.24, 0.265);
      gl.obox(cx2, cz2, 0.08, 0.02, Y + 1.0, Y + 1.03, a.h, _c('#7cf08a'), [0, 0]);
      // "ATM" on the topper, a lit band
      const [tx, tz] = at(0, 0.275);
      gl.obox(tx, tz, 0.5, 0.01, Y + 1.5, Y + 1.64, a.h, _c('#e8f2ff'), [0, 0]);
    }
    const m1 = new THREE.Mesh(pb.build(), pbrMaterial({ key: 'atm', lampLit: true })); m1.castShadow = true; m1.receiveShadow = true; scene.add(m1);
    this.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    scene.add(new THREE.Mesh(gl.build(), this.glow));
  },
  // the ATM you're standing at: in front of one and facing it
  atmNear() {
    if (Player.vehicle || Player.state !== 'foot') return null;
    for (const a of this.atms) {
      const dx = Player.x - a.x, dz = Player.z - a.z, d = Math.hypot(dx, dz);
      if (d > 1.6 || d < 0.2) continue;
      if ((dx * Math.sin(a.h) + dz * Math.cos(a.h)) / d < 0.3) continue;
      return a;
    }
    return null;
  },
  prompt(key) { const a = this.atmNear(); return a ? `${key('E')} Use the ATM` : null; },
  interact() { const a = this.atmNear(); if (!a) return false; this.open(!a.bank); return true; },
  // the screen: the balance, cash out, cash in
  open(fee) {
    const f = fee ? MONEY.fee : 0;
    HUD.openShop('custom', {
      title: fee ? 'ATM' : 'Bank ATM',
      sub: () => `Balance ${fmtMoney(this.bank())} · cash on you ${fmtMoney(Save.d.cash)}${f ? ` · $${f} fee for cash out here` : ''}`,
      items: () => [
        ...MONEY.outs.map(n => ({ id: 'out' + n, name: `Withdraw ${fmtMoney(n)}`, desc: f ? `${fmtMoney(n + f)} from your account` : 'From your account', price: 0, btnText: 'Withdraw', keepOpen: true, ok: this.bank() >= n + f, custom: () => { if (this.withdraw(n, f)) { HUD.toast(`${fmtMoney(n)} in cash${f ? ` (a $${f} fee)` : ''}`); } } })),
        { id: 'in', name: `Deposit your cash`, desc: Save.d.cash >= 1 ? `${fmtMoney(Math.floor(Save.d.cash))} into your account` : 'You have no cash on you', price: 0, btnText: 'Deposit', keepOpen: true, ok: Save.d.cash >= 1, custom: () => { const n = this.deposit(Math.floor(Save.d.cash)); if (n) HUD.toast(`${fmtMoney(n)} deposited. Balance ${fmtMoney(this.bank())}`); } },
      ],
    });
  },
  update(dt) {
    if (this.glow) { const n = Time.night || 0; this.glow.color.setScalar(0.85 + 0.8 * n); }
    this.updateMugger(dt);
  },
  // ---------- muggers ----------
  // at night in the rough blocks (Calder Flats, the Ironworks, the docks; now and then the Old Quarter), on foot
  // with cash on you: someone walks up quick with a gun out: "Your wallet. Now." E hands over your cash and he runs;
  // fight him or run and he shoots. Pull a gun first and he thinks better of it.
  mugEligible() {
    const P = Player, hr = Time.hour;
    if (P.vehicle || P.state !== 'foot' || Game.over || Police.heatLevel > 0 || (Missions.active && Missions.active.def && !Missions.active.def.auto) || Interiors.inside || Acts.cur) return false;
    // (V62: nobody tries it with your bodyguard at your shoulder)
    if (typeof Staff !== 'undefined' && Staff.withYou()) return false;
    if (!(hr >= 21 || hr < 4.5) || (Save.d.cash < 20 && this.bling() < 1000)) return false;
    const d = districtAt(P.x, P.z);
    return d === 'L' || d === 'I' || d === 'K' || (d === 'O' && Math.random() < 0.3);
  },
  updateMugger(dt) {
    if (this.mug) { this.tickMug(dt); return; }
    if ((this.muggerT -= dt) > 0) return;
    this.muggerT = rand(MONEY.muggerEvery[0], MONEY.muggerEvery[1]);
    if (!this.mugEligible() || Math.random() < (this.bling() > 5000 ? 0.15 : 0.35)) return;
    this.startMug();
  },
  // what the chain and the watch you have on are worth (gold round your neck draws them out; they leave the earrings)
  bling() { return typeof Jewels === 'undefined' || !Player.look ? 0 : Jewels.worn(Player.look).filter(w => w.id !== 'studs' && w.id !== 'diamondStuds').reduce((a, w) => a + w.price, 0); },
  // out of sight behind you, 12 to 22 m back (round to the sides if there's nowhere behind: a wall, the road)
  startMug() {
    const P = Player;
    let spot = null;
    for (let k = 0; k < 36 && !spot; k++) {
      const w = 0.9 + k * 0.06, a = P.h + Math.PI + rand(-w, w), r = rand(12, 22), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
      if (!pointFree(x, z, 0.4) || onRoad(x, z)) continue;
      if (Math.abs(groundHeight(x, z) - P.y) > 0.5) continue;
      spot = [x, z];
    }
    if (!spot) return;
    const look = fillLook({ shirt: pick(['#1c1d20', '#2a2c30', '#3a3226', '#23262c']), hoodie: true, topKind: 2, sleeve: 1.02, long: true, neck: 0.06, hemY: 0.9, pattern: 6, hat: false, pants: '#1c1d22', shorts: false, skirt: null, jacket: false, carry: null, phone: false, backpack: false, wealth: 0 });
    const p = Peds.spawnAt(spot[0], spot[1], { look, tag: 'mugger', h: Math.atan2(P.x - spot[0], P.z - spot[1]) });
    p.arm('pistol', { acc: 0.9, dmg: 0.35 });
    p.state = 'goto'; p.speed = 1.6; p.timer = 1e9;
    p.target = { x: P.x, z: P.z, run: true, then: 'stand' };
    this.mug = { p, ph: 'come', t: 0, said: false };
  },
  tickMug(dt) {
    const M = this.mug, p = M.p, P = Player;
    M.t += dt;
    const gone = !p || p.removed || p.dead || p.rag;
    if (gone || Game.over) { this.mug = null; return; }
    const d = Math.hypot(P.x - p.x, P.z - p.z);
    // you've a gun on him: he backs off
    if (M.ph !== 'run' && Player.raised && Arsenal.cur !== 'fists' && d < 14) { Brain.bark && Brain.bark(p, pick(['Whoa, whoa. My mistake.', 'Easy! I\'m going.', 'Forget it, man.']), 2.2); this.flee(M); return; }
    if (M.ph === 'come') {
      p.target = { x: P.x, z: P.z, run: d > 6, then: 'stand' };
      if (d < 2.4 || M.t > 25) {
        if (d > 6) { this.flee(M); return; }
        M.ph = 'demand'; M.t = 0;
        p.state = 'stand'; p.wantH = p.standH = Math.atan2(P.x - p.x, P.z - p.z);
        p.aimW = 1;
        M.bling = this.bling() >= 1000;
        Brain.bark && Brain.bark(p, M.bling ? pick(['Wallet, chain, watch. Now.', 'The chain too. Don\'t be stupid.', 'Cash and the jewellery. All of it.']) : pick(['Your wallet. Now.', 'Wallet. Don\'t be stupid.', 'Cash. All of it. Now.']), 3);
        HUD.hint('mugger', 'A mugger. Press E to hand over your cash (he takes it all), or fight or run: he\'ll shoot. Keep your money in the bank: ATMs are on the map.');
        Audio.spotted && Audio.spotted();
      } else if (P.speed > 4 && d > 12 && M.t > 4) { this.flee(M); }
      return;
    }
    if (M.ph === 'demand') {
      p.wantH = p.standH = Math.atan2(P.x - p.x, P.z - p.z);
      p.aimW = 1; p.aimX = P.x; p.aimY = P.y + 1.3; p.aimZ = P.z;
      // you hit him, or walk off, or wait too long: he shoots
      if (p.hp < p.maxHp || d > 6 || M.t > 9) { this.turnOn(M); return; }
      return;
    }
    if (M.ph === 'shoot') {
      if (M.t > 7 || d > 40) this.flee(M);
      return;
    }
    if (M.ph === 'run') { if (M.t > 12 || d > 70) { if (!p.removed) p.remove(); this.mug = null; } }
  },
  // E: hand it over
  promptMug(key) { const M = this.mug; return M && M.ph === 'demand' ? `${key('E')} Hand over your cash (${fmtMoney(Save.d.cash)})${M.bling ? ' and your jewellery' : ''}` : null; },
  interactMug() {
    const M = this.mug;
    if (!M || M.ph !== 'demand') return false;
    const n = Math.floor(Save.d.cash);
    Game.addCash(-n);
    Save.d.stats.mugged = (Save.d.stats.mugged || 0) + 1;
    Brain.bark && Brain.bark(M.p, pick(['Smart.', 'Pleasure doing business.', 'Good. Now walk.']), 2);
    // (and the chain and the watch, off you and gone: no longer yours to put back on)
    const took = M.bling ? this.takeJewels() : [];
    HUD.toast(took.length ? `He took your cash (${fmtMoney(n)}) and your ${took.join(' and ')}. Your bank card's safe.` : `He took your cash: ${fmtMoney(n)}. Your bank card's safe.`);
    this.flee(M);
    return true;
  },
  takeJewels() {
    const H = Save.d.home, W = Jewels.worn(Player.look || {}).filter(w => w.id !== 'studs' && w.id !== 'diamondStuds'), names = [];
    if (!W.length) return names;
    for (const w of W) { if (H.jewels) delete H.jewels[w.id + ':' + w.metal]; if (Save.d.hotJ) delete Save.d.hotJ[w.id + ':' + w.metal]; }
    const L = Player.look;
    if (L.chain) names.push(L.pendant ? 'chain and pendant' : 'chain');
    if (L.watch) names.push('watch');
    H.style = Object.assign({}, H.style, { chain: 0, pendant: 0, watch: 0 });
    Save.d.stats.jewelsLost = (Save.d.stats.jewelsLost || 0) + W.reduce((a, w) => a + w.price, 0);
    Homes.wear(H.outfit || 0, true);
    Save.write();
    return names;
  },
  flee(M) {
    const p = M.p;
    M.ph = 'run'; M.t = 0;
    p.hostile = false; p.aimX = p.aimY = p.aimZ = undefined;
    p.state = 'flee'; p.timer = 14;
    if (p.flee) { p.flee.x = Player.x; p.flee.z = Player.z; }
  },
  turnOn(M) {
    const p = M.p;
    M.ph = 'shoot'; M.t = 0;
    Crews.kit(p, null, { hp: p.hp });
    p.state = 'gunfight';
    Brain.bark && Brain.bark(p, pick(['Bad move.', 'Your call.', 'Should\'ve paid.']), 1.6);
  },
  reset() { if (this.mug && this.mug.p && !this.mug.p.removed) this.mug.p.remove(); this.mug = null; },
  blips() { return this.atms.filter(a => d2(a.x, a.z, Player.x, Player.z) < 320 * 320).map(a => ({ x: a.x, z: a.z, glyph: '$', color: '#7be093', small: true, name: a.bank ? 'Bank ATM' : 'ATM', desc: a.bank ? 'No fee' : `$${MONEY.fee} fee` })); },
};
