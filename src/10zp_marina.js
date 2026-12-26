// ============================================================
// Lighthouse Marina, run (02u_marina.js lays it out, 04z_marina.js draws it). Buy a boat at the harbormaster's
// window (or by its FOR SALE board) and she's yours: she waits in your slip (the yacht alongside the long pier), you
// walk down the gangway and climb aboard (F), take her out, bring her back in (leave her in her slip and she's made
// fast there). Leave her somewhere else and go off, and the yard brings her home; sink her and the yard has her back
// a little later. The harbormaster buys a boat back at 70 cents on the dollar. From five till nine in the evening
// the Bay Belle runs sunset cruises from the long pier ($25): out past the lighthouse and the end of the amusement
// pier, along the beach and back. The Dockside Café sells coffee and lobster rolls through its hatch. People: the
// harbormaster at his window, the barista, the café's customers at their tables, people about the pontoons,
// somebody fishing off the end of the long pier, the Belle's deckhand, her captain and her passengers.
// ============================================================
const MARINA_BOATS = [
  { type: 'b_fisher', price: 68000, desc: 'A center-console fishing boat: a T-top over the helm, rods in their holders, twin outboards. Quick and easy to handle.' },
  { type: 'b_sail', price: 145000, desc: 'A sloop: a tall mast, the main furled on its boom, a wheel in the cockpit. She motors out of the harbor and takes her time.' },
  { type: 'b_cruiser', price: 325000, desc: 'A cabin cruiser: a cabin below, the flybridge to drive her from, a swim platform off the stern.' },
  { type: 'b_yacht', price: 1650000, desc: 'A motor yacht on two decks: the saloon, the hardtop over the flybridge, sun pads on the bow. She lies alongside the long pier.' },
];
const MARINA_SELL = 0.7;
const MARINA_CRUISE = { price: 25, from: 17, to: 21 };
// (V81: in the mornings and early afternoons she goes whale watching instead, a long way further out)
const MARINA_WHALE = { price: 45, from: 9, to: 15 };
const MARINA_WHALE_ROUTE = [[1037.4, 1036], [1040.6, 1061], [1030, 1100], [1005, 1240], [965, 1420], [905, 1560], [830, 1610], [765, 1560], [790, 1420], [880, 1270], [990, 1140], [1035, 1085], [1041.2, 1058], [1037.4, 1036]];
const MARINA_CAFE = {
  title: 'Dockside Café', from: 7, to: 19, say: '"What can I get you? The lobster rolls came in this morning."', items: [
    { id: 'mc1', name: 'A coffee', price: 4, meal: { drink: 'coffee', heal: 5, text: 'A coffee on the quay, watching the boats come and go.' } },
    { id: 'mc2', name: 'A latte and a croissant', price: 9, meal: { hand: 'pastry', drink: 'coffee', heal: 15, text: 'A latte and a croissant in the sun by the water.' } },
    { id: 'mc3', name: 'A lobster roll and a lemonade', price: 28, meal: { hand: 'sandwich', drink: 'lemonade', heal: 38, text: 'A lobster roll and a lemonade by the boats. Worth every dollar.' } },
    { id: 'mc4', name: 'A donut', price: 3, meal: { hand: 'donut', heal: 8, text: 'A sugared donut, still warm.' } },
  ],
};
// the cruise's way round: straight out past the end of the long pier, west past the lighthouse and the end of the
// amusement pier, a turn off the beach, back east further out, and in from the south to her berth
const MARINA_ROUTE = [[1037.4, 1036], [1040.6, 1061], [1030, 1088], [990, 1108], [930, 1118], [880, 1122], [830, 1110], [790, 1097], [752, 1084], [725, 1098], [748, 1126], [840, 1142], [940, 1138], [1010, 1118], [1044, 1090], [1041.2, 1058], [1037.4, 1036]];
const MARINA_TALK = {
  hello: ['Morning! Looking for a boat?', 'Afternoon. Slips are filling up.', 'Evening. The Belle goes out at five.'],
  sold: ['She\'s all yours. Slip\'s yours too.', 'Congratulations, captain.', 'Keys are in her. Fair winds!'],
  bought: ['I\'ll find her a good home.', 'She\'ll sell. Pleasure doing business.'],
  cruise: ['All aboard for the sunset!', 'Mind the step, folks.', 'Find a seat, we\'re casting off.'],
  shut: ['The Belle\'s done for the day. Back at five tomorrow.'],
  cafe: ['Coming right up.', 'Enjoy! Grab a table.', 'There you go. Mind, it\'s hot.'],
};
const _mrV = new THREE.Vector3();
const Marina = {
  near: false, tick: 0, boats: [], staff: [], people: [], ride: null, said: -100, belleT: 0, sunkT: {}, rods: [],
  stats() { return Save.d.marina || (Save.d.marina = { boats: [], nextId: 1, cruises: 0 }); },
  // ---------- every frame ----------
  update(dt) {
    if (!MarinaArt.built) return;
    const P = Player, cp = camera.position;
    const near = nearMarina(P.x, P.z, 120) || nearMarina(cp.x, cp.z, 80);
    if (near !== this.near) { this.near = near; if (!near) this.dropPeople(); }
    this.boatsUp(near, dt);
    if (!this.ride) this.belleIdle(dt);
    this.visitorUp(near, dt);
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = 0.5; this.peopleUp(near);
      // (V58: the first evening the cruise is on, where to find it)
      const S = this.stats();
      if (!S.cruises && this.cruiseOpen() && !this.ride && P.state !== 'act' && Police.heatLevel === 0)
        HUD.hint('cruiseParty', `Party on the water: the Bay Belle's sunset cruise boards at Lighthouse Marina (the anchor on the map), 5 to 9 pm, $${MARINA_CRUISE.price}. Y to talk to the guests on deck.`);
    }
    if (near && (Game.time || 0) - this.said > 90 && d2(P.x, P.z, MARINA.places.window.x, MARINA.places.window.z) < 4 * 4 && P.state === 'foot') {
      this.said = Game.time || 0; this.say('master', Time.hour < 12 ? MARINA_TALK.hello[0] : Time.hour < 17 ? MARINA_TALK.hello[1] : MARINA_TALK.hello[2]);
    }
  },
  say(role, t) { const s = this.staff.find(q => q.role === role); if (s && !s.p.removed) Brain.bark(s.p, t, 2.6); else HUD.toast(t); },
  // ---------- your boats: in their berths when you're about, the yard brings them home when you leave them ----------
  berthOf(rec) {
    if (rec.berth === 'yacht') { const b = MARINA.berths.yacht; return { x: b.x, z: b.z, h: b.h, yacht: true }; }
    const s = MARINA.slips[MARINA.yours[rec.berth]], T = VTYPES[rec.type];
    return { x: s.x, z: MARINA.walk.z1 + 1.6 + T.L / 2, h: Math.PI };
  },
  // in her own slip (or alongside at her own berth): along and across the berth's line
  inBerth(v, B) {
    const dx = v.x - B.x, dz = v.z - B.z, sh = Math.sin(B.h), ch = Math.cos(B.h);
    const along = dx * sh + dz * ch, across = dx * ch - dz * sh;
    return B.yacht ? Math.abs(across) < 3.6 && Math.abs(along) < 14 : Math.abs(across) < 3.0 && Math.abs(along) < 9;
  },
  boatsUp(near, dt) {
    const S = this.stats(), P = Player;
    for (const rec of S.boats) {
      let e = this.boats.find(b => b.rec === rec);
      if (e && (e.v.removed || e.v.dead)) {
        // (sunk: the yard raises her and has her back in her berth, good as new, in a couple of minutes)
        if (e.v.dead) { rec.at = null; rec.sunk = true; this.sunkT[rec.id] = Game.time || 0; Save.write(); }
        // (put away by the town once you're well off: one left out somewhere, the yard brings home)
        else if (rec.at && Math.hypot(e.v.x - P.x, e.v.z - P.z) > 200) { rec.at = null; rec.fetched = true; }
        this.boats = this.boats.filter(b => b !== e); e = null;
      }
      if (e) {
        const v = e.v, B = this.berthOf(rec);
        if (v.isPlayer) { rec.at = null; e.docked = false; continue; }
        // (left in her slip: she's made fast there)
        if (!v.driver && v.speed < 3 && this.inBerth(v, B)) {
          v.x = damp(v.x, B.x, 1.5, dt); v.z = damp(v.z, B.z, 1.5, dt); v.h = dampAngle(v.h, B.h, 1.5, dt); v.vx *= 0.9; v.vz *= 0.9; v.w = 0;
          if (Math.hypot(v.x - B.x, v.z - B.z) < 0.3 && !e.docked) { e.docked = true; rec.at = null; Save.write(); }
          continue;
        }
        e.docked = false;
        if (!v.driver) rec.at = { x: +v.x.toFixed(2), z: +v.z.toFixed(2), h: +v.h.toFixed(3) };
        // (left somewhere else and you've gone off: the yard brings her home)
        if (Math.hypot(v.x - P.x, v.z - P.z) > 260) { v.remove(); this.boats = this.boats.filter(b => b !== e); rec.at = null; rec.fetched = true; }
        continue;
      }
      if (!near) continue;
      if (rec.sunk) {
        if ((Game.time || 0) - (this.sunkT[rec.id] === undefined ? -1e9 : this.sunkT[rec.id]) < 120) continue;
        rec.sunk = false; rec.fetched = false; HUD.toast(`The yard has your ${VTYPES[rec.type].name} back in her berth, good as new.`);
      }
      if (rec.fetched && !rec.at) { rec.fetched = false; HUD.toast(`The yard brought your ${VTYPES[rec.type].name} home to her berth.`); }
      const B = rec.at || this.berthOf(rec);
      const v = Vehicles.spawn(rec.type, B.x, B.z, B.h, { parked: true, color: rec.color });
      v.moored = true; v.asleep = false; v.y = WATER_Y; v.counted = true; v.alarm = false; v.myBoat = rec.id;
      this.boats.push({ v, rec, docked: !rec.at });
    }
    // (boats you don't own any more)
    for (const e of this.boats) if (!S.boats.includes(e.rec) && !e.v.isPlayer) e.v.remove();
    this.boats = this.boats.filter(e => S.boats.includes(e.rec) && !e.v.removed);
    // (gone from the marina: the boats in their berths are put away till you're back; one you left out stays where
    // she is till you're well away from her, above)
    if (!near) for (const e of this.boats) if (!e.v.isPlayer && e.docked && Math.hypot(e.v.x - P.x, e.v.z - P.z) > 200) e.v.remove();
    this.boats = this.boats.filter(e => !e.v.removed);
  },
  freeBerth(type) {
    const S = this.stats();
    if (type === 'b_yacht') return S.boats.some(b => b.berth === 'yacht') ? null : 'yacht';
    for (let i = 0; i < MARINA.yours.length; i++) if (!S.boats.some(b => b.berth === i)) return i;
    return null;
  },
  berthName(rec) { return rec.berth === 'yacht' ? 'alongside the long pier' : `slip ${MARINA.yours[rec.berth] + 1}`; },
  // ---------- where you are, what E does there ----------
  spot() {
    const P = Player;
    if (!MarinaArt.built || P.vehicle || P.state !== 'foot' || Acts.cur || !nearMarina(P.x, P.z)) return null;
    const L = MARINA.places;
    if (d2(P.x, P.z, L.window.x, L.window.z) < 1.4 * 1.4) return 'window';
    if (d2(P.x, P.z, L.cafeWin.x, L.cafeWin.z) < 1.4 * 1.4) return 'cafe';
    if (d2(P.x, P.z, L.cruiseBoard.x, L.cruiseBoard.z) < 2.0 * 2.0) return 'cruise';
    for (const [type, si] of Object.entries(MARINA.sale)) { const s = MARINA.slips[si]; if (d2(P.x, P.z, s.x - 4.5, 1012.2) < 1.3 * 1.3) return 'sale:' + type; }
    const yb = MARINA.berths.west2; if (d2(P.x, P.z, MARINA.thead.x0 + 0.6, yb.z) < 1.6 * 1.6) return 'sale:b_yacht';
    return null;
  },
  prompt(key) {
    const k = this.spot(); if (!k) return null;
    if (k === 'window') return `${key('E')} The harbormaster: boats for sale, your slips`;
    if (k === 'cafe') return this.cafeOpen() ? `${key('E')} The Dockside Café: coffee, lobster rolls` : 'The Dockside Café: open seven in the morning till seven at night';
    if (k === 'cruise') return this.whaleOpen() ? `${key('E')} Whale watching on the Bay Belle, out past the shelf · $${MARINA_WHALE.price}` : this.cruiseOpen() ? `${key('E')} The sunset cruise on the Bay Belle · $${MARINA_CRUISE.price}` : 'The Bay Belle: whale watching nine till three, sunset cruises five till nine';
    if (k.startsWith('sale:')) { const B = MARINA_BOATS.find(b => b.type === k.slice(5)); return `${key('E')} For sale: the ${VTYPES[B.type].name} · ${fmtMoney(B.price)}`; }
    return null;
  },
  interact() {
    const k = this.spot(); if (!k) return false;
    if (k === 'window') { this.window(); return true; }
    if (k === 'cafe') { if (this.cafeOpen()) this.cafe(); else HUD.toast('The café\'s shut. Open at seven.'); return true; }
    if (k === 'cruise') { if (this.whaleOpen()) this.cruise(true); else if (this.cruiseOpen()) this.cruise(); else this.say('deck', MARINA_TALK.shut[0]); return true; }
    if (k.startsWith('sale:')) { this.window(k.slice(5)); return true; }
    return false;
  },
  cruiseOpen(h = Time.hour) { return h >= MARINA_CRUISE.from && h < MARINA_CRUISE.to; },
  whaleOpen(h = Time.hour) { return h >= MARINA_WHALE.from && h < MARINA_WHALE.to; },
  cafeOpen(h = Time.hour) { return h >= MARINA_CAFE.from && h < MARINA_CAFE.to; },
  // ---------- the harbormaster's window: boats for sale, your slips, selling one back ----------
  window(only) {
    Audio.ui && Audio.ui();
    const S = this.stats(), mine = S.boats.map(b => VTYPES[b.type].name);
    const items = MARINA_BOATS.filter(B => !only || B.type === only).map(B => {
      const T = VTYPES[B.type], berth = this.freeBerth(B.type);
      return { id: 'mb_' + B.type, name: `The ${T.name}`, desc: `${fmtMoney(B.price)} · ${B.desc}${berth === null ? (B.type === 'b_yacht' ? ' · You have a yacht already.' : ' · Your three slips are full.') : ''}`, price: berth === null ? 0 : B.price, ok: berth !== null, btnText: berth === null ? 'No berth' : 'Buy her', custom: () => this.buy(B) };
    });
    // (V181: a scuba kit for the wrecks)
    if (!only && typeof Dive !== 'undefined') items.push(Dive.item('the harbormaster'));
    if (!only && S.boats.length) {
      items.push({ id: 'mb_home', name: 'Bring my boats home', desc: `The yard fetches whatever you left out and puts it back in its berth. Yours: ${mine.join(', ')}.`, price: 0, btnText: 'Fetch', custom: () => this.fetchAll() });
      for (const rec of S.boats) {
        const B = MARINA_BOATS.find(b => b.type === rec.type), amt = Math.round(B.price * MARINA_SELL), e = this.boats.find(q => q.rec === rec);
        items.push({ id: 'ms_' + rec.id, name: `Sell the ${VTYPES[rec.type].name}`, desc: `The harbormaster takes her back for ${fmtMoney(amt)}, 70% of what she cost. She's ${this.berthName(rec)}.`, price: 0, ok: !(e && e.v.isPlayer), btnText: 'Sell her', custom: () => this.sell(rec) });
      }
    }
    HUD.openShop('custom', { title: 'Lighthouse Marina · The harbormaster', sub: () => `"${S.boats.length ? 'Good to see you, captain.' : 'Every boat here comes with a slip.'}" Your berths: ${S.boats.length ? S.boats.map(b => (b.berth === 'yacht' ? 'the long pier' : 'slip ' + (MARINA.yours[b.berth] + 1)) + ' (' + VTYPES[b.type].name + ')').join(', ') : 'none yet'}.`, items: () => items });
  },
  buy(B) {
    const berth = this.freeBerth(B.type); if (berth === null) return;
    const S = this.stats(), T = VTYPES[B.type];
    const rec = { id: S.nextId++, type: B.type, color: T.colors[0], berth, at: null };
    S.boats.push(rec);
    this.say('master', pick(MARINA_TALK.sold));
    const where = berth === 'yacht' ? 'alongside the long pier' : `in slip ${MARINA.yours[berth] + 1}, at the foot of the gangway`;
    HUD.big('She\'s yours', `The ${T.name}, ${where}`, 'good');
    HUD.hint('myBoat', `Your boat's ${where}. Walk down the gangway and climb aboard (F). Bring her back into her berth and she's made fast there.`);
    Game.stat && Game.stat('boat');
    Save.write();
  },
  sell(rec) {
    const S = this.stats(), B = MARINA_BOATS.find(b => b.type === rec.type), amt = Math.round(B.price * MARINA_SELL);
    const e = this.boats.find(q => q.rec === rec);
    if (e && e.v.isPlayer) return;
    if (e) e.v.remove();
    S.boats = S.boats.filter(b => b !== rec); this.boats = this.boats.filter(q => q.rec !== rec);
    Save.d.bank = Math.round((Money.bank() + amt) * 100) / 100; HUD.bankPulse && HUD.bankPulse();
    this.say('master', pick(MARINA_TALK.bought));
    HUD.toast(`Sold: the ${VTYPES[rec.type].name}. ${fmtMoney(amt)} into your account.`);
    Audio.cash && Audio.cash();
    Save.write();
  },
  fetchAll() {
    for (const e of this.boats) if (!e.v.isPlayer) e.v.remove();
    this.boats = this.boats.filter(e => e.v.isPlayer);
    for (const rec of this.stats().boats) if (!this.boats.some(e => e.rec === rec)) rec.at = null;
    HUD.toast('The yard has your boats back in their berths.');
    Save.write();
  },
  // ---------- the café's hatch ----------
  cafe() {
    Audio.ui && Audio.ui();
    const items = MARINA_CAFE.items.map(it => ({ id: it.id, name: it.name, desc: `$${it.price}`, price: it.price, custom: () => { this.say('barista', pick(MARINA_TALK.cafe)); Meals.standEat(it.meal); } }));
    HUD.openShop('custom', { title: MARINA_CAFE.title, sub: () => MARINA_CAFE.say, items: () => items });
  },
  // ---------- the Bay Belle: the route, idling at her berth, the cruise ----------
  route(whale) {
    if (whale) { if (!this._routeW) { const c = new THREE.CatmullRomCurve3(MARINA_WHALE_ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal', 0.5); this._routeW = { curve: c, len: c.getLength() }; } return this._routeW; }
    if (this._route) return this._route;
    const pts = MARINA_ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    const len = curve.getLength();
    return (this._route = { curve, len });
  },
  placeBelle(x, z, h, t) {
    const g = MarinaArt.cruise; if (!g) return;
    g.position.set(x, WATER_Y + Math.sin(t * 0.9) * 0.05, z);
    g.rotation.set(Math.sin(t * 0.7) * 0.012, h, Math.sin(t * 1.1) * 0.02, 'YXZ');
  },
  belleIdle(dt) { this.belleT += dt; const b = MARINA.berths.cruise; this.placeBelle(b.x, b.z, b.h, this.belleT); },
  // a point on the Belle (in her own metres: x across, y up from the waterline, z forward) in the world
  onBelle(lx, ly, lz) { const g = MarinaArt.cruise, s = MARINA.belleScale; g.updateMatrixWorld(true); _mrV.set(lx * s, ly * s, lz * s); return g.localToWorld(_mrV); },
  // ---------- the cruiser on the mooring: now and then her owner takes her out round the bay and brings her back
  // (slow off the mooring and onto it, steady between; she waits if a boat's in her way) ----------
  visRoutes(b) {
    if (this._vr) return this._vr;
    const mk = pts => { const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal', 0.5); return { curve, len: curve.getLength() }; };
    return (this._vr = {
      out: mk([[b.x, b.z], [b.x + 12, b.z + 2.5], [1022, 1070], [1046, 1104], [1080, 1150], [1120, 1212]]),
      in: mk([[1120, 1212], [1070, 1132], [1030, 1088], [1004, 1068], [988, 1053], [994, 1046], [b.x, b.z]]),
    });
  },
  boatNear(x, z, r) { for (const v of Vehicles.list) if (v.t.boat && !v.dead && !v.removed && d2(v.x, v.z, x, z) < r * r) return true; return false; },
  placeBoat(g, x, z, h, t, k = 1) {
    g.position.set(x, WATER_Y + Math.sin(t * 0.9 + x * 0.1) * 0.05 * k, z);
    g.rotation.set(Math.sin(t * 0.7 + z * 0.1) * 0.015 * k, h, Math.sin(t * 1.1) * 0.025 * k, 'YXZ');
  },
  visitorUp(near, dt) {
    const g = MarinaArt.visitor, b = MARINA.moored.find(m => m.visitor); if (!g || !b) return;
    const V = this.vis || (this.vis = { ph: 'moored', t: rand(90, 300), s: 0 }), R = this.visRoutes(b);
    V.t -= dt; V.bob = (V.bob || 0) + dt;
    const moving = V.ph === 'out' || V.ph === 'in';
    // (not about, or the Belle's going out: wherever she was headed, she's there)
    if (moving && (!near || this.ride)) { this.visEnd(V, b, g); return; }
    if (V.ph === 'moored') {
      this.placeBoat(g, b.x, b.z, b.h, V.bob);
      if (V.t <= 0 && near && !this.ride && !this.boatNear(b.x + 12, b.z + 2.5, 10)) { V.ph = 'out'; V.s = 0; for (const c of b.circles) c.dead = true; this.visSkipper(true); }
      return;
    }
    if (V.ph === 'gone') {
      if (V.t <= 0 && near && !this.ride) { V.ph = 'in'; V.s = 0; g.visible = true; this.visSkipper(true); }
      return;
    }
    const C = R[V.ph], sp = 3.6, ahead = C.curve.getPointAt(Math.min(1, (V.s + 12) / C.len));
    if (!this.boatNear(ahead.x, ahead.z, 9)) V.s += dt * sp * clamp(Math.min(V.s + 2, C.len - V.s) / 14, 0.15, 1);
    const u = clamp(V.s / C.len, 0, 1), p = C.curve.getPointAt(u), tg = C.curve.getTangentAt(u);
    this.placeBoat(g, p.x, p.z, Math.atan2(tg.x, tg.z), V.bob);
    this.visSkipperStep(dt);
    if (u >= 1) this.visEnd(V, b, g);
  },
  visEnd(V, b, g) {
    if (V.ph === 'out') { V.ph = 'gone'; V.t = rand(120, 360); g.visible = false; }
    else if (V.ph === 'in') { V.ph = 'moored'; V.t = rand(300, 720); g.visible = true; for (const c of b.circles) c.dead = false; this.placeBoat(g, b.x, b.z, b.h, V.bob || 0); }
    this.visSkipper(false);
  },
  // her skipper up at the helm on the flybridge while she's under way
  visSkipper(on) {
    const q = this.skipper;
    if (!on) { if (q && !q.removed) q.remove(); this.skipper = null; return; }
    if (q && !q.removed) return;
    const g = MarinaArt.visitor, md = CarModels.b_cruiser; if (!md) return;
    const L = fillLook({ wealth: 2 }); L.carry = null; L.backpack = false;
    const p = Peds.spawnAt(g.position.x, g.position.z, { h: g.rotation.y, look: L, state: 'sit', tag: 'marina', noMind: true, noBrain: true }); if (!p) return;
    p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: p.x, z: p.z, h: g.rotation.y }; p.timer = 1e9; p.job = null; p.curious = false; p.noSep = true; p.anim.benchW = 1; p.anim.seatPose = null;
    this.skipper = p; this.visSkipperStep(0);
  },
  visSkipperStep(dt) {
    const p = this.skipper, g = MarinaArt.visitor, md = CarModels.b_cruiser; if (!p || p.removed || !md) return;
    g.updateMatrixWorld(true); _mrV.set(md.seat[0], md.seat[1] - 0.35, md.seat[2]); const w = g.localToWorld(_mrV);
    const vy = dt > 0 && this._skY !== undefined ? (w.y - this._skY) / dt : 0; this._skY = w.y;
    p.bench.x = w.x; p.bench.z = w.z; p.bench.h = g.rotation.y; p.x = w.x; p.z = w.z; p.sitY = w.y + vy / 12;
    if (dt === 0) { p.y = w.y; p.h = p.wantH = g.rotation.y; }
  },
  cruise(whale) {
    if (!payOr(whale ? MARINA_WHALE.price : MARINA_CRUISE.price)) return;
    const R = this.route(whale), S = this.stats(), sp = whale ? 9 : 6.5, acc = 20;
    const T = R.len / sp + acc / sp * 2;
    const t0 = R.curve.getTangentAt(0), h0 = Math.atan2(t0.x, t0.z);
    const ride = this.ride = { s: 0, t: 0, T, h: h0, pax: [], whale: !!whale };
    if (whale) Whales.start(R);
    const md = VTYPES.b_yacht, L2 = md.L / 2, dY = 0.64 * md.fb;
    // (you on the bench across the stern, facing forward)
    const seat = [0.55, dY + 0.02, -L2 + 0.78];
    this.say('deck', pick(MARINA_TALK.cruise));
    Acts.start({
      name: whale ? 'Whale watching' : 'The sunset cruise', steps: [{
        label: 'At sea', dur: T, x: MARINA.berths.cruise.x, z: MARINA.berths.cruise.z, h: h0, y: 0.6,
        view: { dist: 9.5, ty: 2.0, side: 1.2 }, cam: h0 + Math.PI + 0.4, pitch: 0.24,
        enter: () => { ride.lastH = h0; this.boardPax(ride); },
        drive: (a, dt, A) => {
          ride.t = A.t;
          // (out of the berth slowly, the run round at a steady speed, slowing to come back in)
          const t = A.t, ta = acc / sp * 2, cruiseT = T - ta * 2;
          const s = t < ta ? 0.5 * (sp / ta) * t * t : t < ta + cruiseT ? acc + sp * (t - ta) : R.len - 0.5 * (sp / ta) * (T - t) * (T - t);
          const u = clamp(s / R.len, 0, 1), p = R.curve.getPointAt(u), tg = R.curve.getTangentAt(u), h = Math.atan2(tg.x, tg.z);
          this.placeBelle(p.x, p.z, h, A.t);
          CameraRig.yaw += wrapAngle(h - ride.lastH); ride.lastH = h;
          const my = ride.seat || seat, w = this.onBelle(my[0], my[1], my[2]), P = Player;
          P.x = w.x; P.y = w.y; P.z = w.z; P.h = h + (ride.seatH || 0); P.vx = P.vz = P.vy = 0;
          a.over = ride.seat ? null : POSES.bench; a.overW = ride.seat ? 0 : 1;
          a.talk = !!(Dating.talk && Dating.talk.youT > 0);
          this.paxStep(ride, dt);
          return 0;
        },
        prompt: (key, A) => `${whale ? 'Whale watching' : 'The sunset cruise'} · ${A.t < 25 ? 'casting off' : A.t > T - 25 ? 'coming back in' : whale ? (Whales.seen ? `${Whales.seen} sighting${Whales.seen > 1 ? 's' : ''}` : 'watching the water') : 'round the bay'} &nbsp; ${key('E')} Skip to the end`,
      }],
      end: { x: MARINA.places.cruiseBoard.x - 0.6, z: MARINA.places.cruiseBoard.z, h: -Math.PI / 2, y: MARINA.y },
      done: () => { const w = Whales.seen; this.endCruise(); S.cruises++; HUD.toast(whale ? (w ? `Back in from the whales: ${w} sighting${w > 1 ? 's' : ''}. Humpbacks, the crew says, on their way south.` : 'Back in. No whales today, the crew says sorry: a free ticket next time.') : 'Round the bay on the Bay Belle, the city\'s lights coming on.'); if (whale) { S.whales = (S.whales || 0) + w; } Save.write(); Dating.cruiseOver(true); },
      cancel: () => { this.endCruise(); Dating.cruiseOver(false); },
    });
  },
  // you go over to someone on deck (to talk): standing beside them, turned their way
  joinPax(p) {
    const R = this.ride; if (!R) return false;
    const q = R.pax.find(o => o.p === p); if (!q) return false;
    const md = VTYPES.b_yacht, dY = 0.64 * md.fb, Wh = md.Wd / 2, [lx, , lz] = q.sp.l;
    // (in front of the bench; at the foot of the sun pad; behind them along the side deck; in from them on the aft deck)
    let ox = -Math.sign(lx || 1) * 0.8, oz = -0.2;
    if (q.sp.pose === 'bench') { ox = 0; oz = 0.85; }
    else if (q.sp.pose === 'recline') { ox = 0; oz = -1.35; }
    else if (Math.abs(lx) > Wh - 1.0) { ox = 0; oz = -0.85; }
    R.seat = [lx + ox, dY + 0.02, lz + oz];
    R.seatH = Math.atan2(lx - R.seat[0], lz - R.seat[2]);
    return true;
  },
  endCruise() {
    const R = this.ride; this.ride = null;
    if (R && R.whale) Whales.stop();
    if (R) for (const q of R.pax) if (!q.p.removed) q.p.remove();
    const b = MARINA.berths.cruise; this.placeBelle(b.x, b.z, b.h, this.belleT);
  },
  // the Belle's passengers (on the sun pads, along the stern bench, at the rails) and her captain up at the helm
  boardPax(R) {
    const md = VTYPES.b_yacht, L2 = md.L / 2, Wh = md.Wd / 2, dY = 0.64 * md.fb, uy = dY + 2.0;
    const spots = [
      { l: [-0.7, dY + 0.02, -L2 + 0.78], pose: 'bench', h: 0 }, { l: [-1.4, dY + 0.02, -L2 + 0.78], pose: 'bench', h: 0 },
      { l: [-0.6, dY + 0.3, L2 * 0.38 + 1.4], pose: 'recline', h: 0 }, { l: [0.6, dY + 0.3, L2 * 0.38 + 1.4], pose: 'recline', h: 0 },
      { l: [Wh - 0.55, dY, -L2 + 2.6], pose: 'stand', h: Math.PI / 2 }, { l: [-(Wh - 0.55), dY, -L2 + 3.6], pose: 'stand', h: -Math.PI / 2 },
      { l: [Wh - 0.6, dY, -L2 + 4.4], pose: 'stand', h: Math.PI / 2 + 0.5 }, { l: [-(Wh - 0.6), dY, -L2 + 5.4], pose: 'stand', h: -Math.PI / 2 - 0.4 },
      { l: [0.9, dY, -L2 + 2.0], pose: 'stand', h: Math.PI - 0.4 }, { l: [-0.5, dY, -L2 + 2.7], pose: 'stand', h: Math.PI + 0.5 },
      { l: [0, uy + 0.1, (L2 * 0.38 - 2.0 * 0.8 - 1.0) - 1.72], pose: 'bench', h: 0, captain: true },
    ];
    for (const sp of spots) {
      const look = sp.captain ? fillLook({ wealth: 1, shirt: '#f4f2ec', pants: '#1a1c22', collar: true, topKind: 1, hat: true, hatCol: '#f4f2ec', jacket: false, carry: null, backpack: false }) : partyLook({ swim: sp.pose === 'recline' });
      const p = Peds.spawnAt(MARINA.berths.cruise.x, MARINA.berths.cruise.z, { h: 0, look, state: 'sit', tag: 'marina', noMind: true, noBrain: true }); if (!p) continue;
      p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: p.x, z: p.z, h: 0 }; p.timer = 1e9; p.job = null; p.curious = false; p.noSep = true;
      p.anim.benchW = 1; p.anim.seatPose = sp.pose === 'recline' ? POSES.recline : null;
      if (sp.pose === 'stand') p.anim.seatPose = mkPose({ hipY: 0.96, ground: 1, aFl0: -0.4, aAb0: 0.2, eFl0: -0.6, aFl1: -0.4, aAb1: 0.2, eFl1: -0.6 });
      if (!sp.captain) p.mingle = 'cruise';
      R.pax.push({ p, sp });
    }
    this.paxStep(R, 0);
  },
  paxStep(R, dt) {
    const g = MarinaArt.cruise; if (!g) return;
    for (const q of R.pax) {
      const p = q.p; if (p.removed) continue;
      const w = this.onBelle(q.sp.l[0], q.sp.l[1], q.sp.l[2]), y = w.y;
      const vy = dt > 0 && q.ly !== undefined ? (y - q.ly) / dt : 0; q.ly = y;
      p.bench.x = w.x; p.bench.z = w.z; p.bench.h = p.talkFace ? Math.atan2(Player.x - w.x, Player.z - w.z) : g.rotation.y + q.sp.h; p.x = w.x; p.z = w.z; p.sitY = y + vy / 12;
      if (dt === 0) { p.y = y; p.h = p.wantH = p.bench.h; }
    }
  },
  // ---------- people ----------
  hidden(x, y, z) { return Pier.hidden(x, y, z); },
  peopleUp(near) {
    if (!near) return;
    this.staff = this.staff.filter(s => !s.p.removed && !s.p.dead);
    this.people = this.people.filter(c => { const ok = !c.p.removed && !c.p.dead; if (!ok && c.rod) c.rod.visible = false; return ok; });
    const L = MARINA.places, h = Time.hour;
    const put = (role, at, look) => {
      if (this.staff.find(s => s.role === role)) return;
      if (!this.hidden(at.x, 1, at.z) && d2(at.x, at.z, Player.x, Player.z) < 25 * 25) return;
      const p = Peds.spawnAt(at.x, at.z, { h: at.h, look, state: 'ems', tag: 'marina', noMind: true }); if (!p) return;
      p.job = { marina: true, kind: 'staff', at, role }; p.timer = 1e9; p.noSep = true; p.curious = false;
      this.staff.push({ p, role, at });
    };
    const base = { collar: true, topKind: 1, shorts: false, skirt: null, dress: false, carry: null, phone: false, backpack: false, jacket: false };
    const hours = { master: [7, 21], deck: [15, 21.5], barista: [6.5, 19.5] };
    if (h > hours.master[0] && h < hours.master[1]) put('master', L.master, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#f4f2ec', pants: '#1c2c4a', hat: true, hatCol: '#1c2c4a' })));
    if (h > hours.deck[0] && h < hours.deck[1]) put('deck', L.deck, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#1c2c4a', pants: '#f4f2ec', shorts: true, topKind: 0, collar: false, hat: true, hatCol: '#1c2c4a' })));
    if (h > hours.barista[0] && h < hours.barista[1]) put('barista', L.barista, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#f2c12e', pants: '#2a2a30', topKind: 0, collar: false, hat: false })));
    for (const s of this.staff) { const H = hours[s.role]; if (H && (h < H[0] || h > H[1]) && this.hidden(s.p.x, 1, s.p.z)) { s.p.remove(); s.gone = true; } }
    this.staff = this.staff.filter(s => !s.gone);
    if (Peds.list.length > 170) return;
    // the café's tables in the day, someone fishing off the end of the long pier, people about the pontoons
    const busy = h > 8 && h < 21 ? 1 : 0.3;
    const sit = this.people.filter(c => c.kind === 'cafe').length;
    if (sit < Math.round(4 * busy) && Math.random() < 0.3) this.spawnCafe();
    if (!this.people.some(c => c.kind === 'fish') && h > 5 && h < 21 && Math.random() < 0.3) this.spawnFisher();
    if (this.people.filter(c => c.kind === 'walk').length < Math.round(3 * busy) && Math.random() < 0.25) this.spawnWalker();
    for (const c of this.people) {
      if (c.kind === 'cafe' && (c.t -= 0.5) <= 0 && this.hidden(c.p.x, 1, c.p.z)) c.p.remove();
      if (c.kind === 'fish' && (h < 5 || h > 21) && this.hidden(c.p.x, 1, c.p.z)) c.p.remove();
    }
  },
  cafeSeats() {
    if (this._cs) return this._cs;
    const L = [];
    for (const [tx, tz] of MARINA.tables) for (const a of [0, 2.1, 4.2]) {
      const x = tx + Math.cos(a) * 0.75, z = tz + Math.sin(a) * 0.75, hh = Math.atan2(tx - x, tz - z);
      L.push({ x, z, h: hh, y: CURB, pose: 'dine', kind: 'dining', table: { x: tx, z: tz, y: CURB + 0.76 } });
    }
    return (this._cs = L);
  },
  seats() { return this.cafeSeats(); },
  spawnCafe() {
    const free = this.cafeSeats().filter(s => Seats.free(s) && this.hidden(s.x, 1, s.z) && d2(s.x, s.z, Player.x, Player.z) > 1.5 * 1.5);
    if (!free.length) return;
    const s = pick(free), L = fillLook({ wealth: Math.random() < 0.5 ? 2 : 1 }); L.carry = null;
    const p = Peds.spawnAt(s.x, s.z, { h: s.h, look: L, state: 'sit', tag: 'marina', noMind: true }); if (!p) return;
    p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: s.x, z: s.z, h: s.h }; p.anim.benchW = 1; p.anim.seatPose = POSES.dine; p.timer = 1e9; p.sitY = CURB; p.y = CURB; p.job = null; p.curious = false;
    if (Math.random() < 0.5) p.busyGest = 0.6;
    this.people.push({ p, kind: 'cafe', t: rand(60, 180) });
  },
  spawnFisher() {
    const at = MARINA.places.fish;
    if (!this.hidden(at.x, 1, at.z)) return;
    const p = Peds.spawnAt(at.x, at.z, { h: at.h, look: Pier.look({ wealth: 0, hat: true, hatCol: '#3a4a2a' }), state: 'ems', tag: 'marina', noMind: true }); if (!p) return;
    p.job = { marina: true, kind: 'fish', at }; p.timer = 1e9; p.noSep = true; p.curious = false; p.anim.over = POSES.fishHold; p.anim.overW = 1; p.keepOver = true;
    this.people.push({ p, kind: 'fish', rod: Pier.rod(at, this.rods, MARINA.y) });
  },
  // the way from one node of the pontoons' little graph to another (it's all one line)
  walkRoute(a, b) {
    const N = MARINA.walkNodes, adj = N.map(() => []);
    for (const [i, j] of MARINA.walkEdges) { adj[i].push(j); adj[j].push(i); }
    const prev = new Array(N.length).fill(-1), q = [a]; prev[a] = a;
    while (q.length) { const c = q.shift(); for (const n of adj[c]) if (prev[n] < 0) { prev[n] = c; q.push(n); } }
    const out = []; for (let c = b; c !== a && c >= 0; c = prev[c]) out.unshift(N[c].slice());
    return out;
  },
  spawnWalker() {
    const N = MARINA.walkNodes, a = Math.floor(Math.random() * N.length);
    if (!this.hidden(N[a][0], 0, N[a][1]) || d2(N[a][0], N[a][1], Player.x, Player.z) < 6 * 6) return;
    const p = Peds.spawnAt(N[a][0], N[a][1], { h: 0, look: Pier.look(), state: 'ems', tag: 'marina', noMind: true }); if (!p) return;
    const path = []; let at = a;
    for (let k = 0; k < 3; k++) { const b = Math.floor(Math.random() * N.length); if (b === at) continue; path.push(...this.walkRoute(at, b)); at = b; }
    for (const q of path) { q[0] += rand(-0.4, 0.4); q[1] += rand(-0.4, 0.4); }
    p.job = { marina: true, kind: 'walk', path, t: 0 }; p.timer = 1e9; p.curious = false;
    this.people.push({ p, kind: 'walk' });
  },
  crew(p, J, dt) {
    if (J.kind === 'staff') { p.timer = 1e9; if (Emergency.walkTo(p, J.at.x, J.at.z, 1.1, dt) === false && d2(p.x, p.z, J.at.x, J.at.z) > 0.04) return; p.wantH = J.at.h; return; }
    if (J.kind === 'fish') { p.timer = 1e9; p.x = J.at.x; p.z = J.at.z; p.wantH = J.at.h; p.anim.over = POSES.fishHold; p.anim.overW = 1; return; }
    if (J.kind === 'walk') {
      if (J.wait > 0) { J.wait -= dt; return; }
      const q = J.path[0];
      if (!q) { if (this.hidden(p.x, 1, p.z)) p.remove(); else J.wait = 5; return; }
      if (Emergency.walkTo(p, q[0], q[1], 1.15, dt)) { J.path.shift(); J.wait = rand(4, 14); }
    }
  },
  dropPeople() {
    for (const L of [this.staff, this.people]) for (const c of L) { if (c.p && !c.p.removed) c.p.remove(); if (c.rod) c.rod.visible = false; }
    this.staff = []; this.people = [];
  },
  blips() { return MarinaArt.built ? [{ x: MARINA.places.window.x, z: MARINA.places.window.z + 2, anchor: true, color: '#7fc8ff', name: 'Lighthouse Marina', desc: 'Boats for sale with a slip of your own, the Dockside Café, and the Bay Belle\'s sunset cruises from five till nine in the evening.' }] : []; },
};
