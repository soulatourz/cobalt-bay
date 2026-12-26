// ============================================================
// The Coral Crown, run (02s_hotel.js lays it out, 04x_hotel.js draws it). A stay like a real guest's: check in at
// the front desk ($185 a night), take the lift up with the key card (the guest floors need one), tap it on your door,
// the lights come on when you're in. In your room: sleep till morning (saved, health full), watch TV from the edge
// of the bed, the minibar, room service on the phone (a knock after a while, the waiter brings it in on a tray, you
// eat at the table by the glass), the balcony over the beach. Downstairs: The Coral Room bar, the lounge, the pool
// and the pool bar. Extras go on the bill; check out at the desk (past noon the next day it's another night).
// People: the doorman, the clerks, the bellhop, the bartenders, a lifeguard in the day; guests arriving with their
// cases, checking in and going up in the lifts, others coming down and out; people in the lounge, at the bars, at
// the pool (the beach's swimmers and sunbathers come with any hotel pool).
// ============================================================
const HOTEL_PRICE = { night: 185 };
const HOTEL_MINIBAR = [
  { id: 'mb1', name: 'Spring water', price: 4, meal: { drink: 'water', heal: 4, text: 'Cold water from the minibar.' } },
  { id: 'mb2', name: 'A cola', price: 5, meal: { drink: 'cola', heal: 6, text: 'A cold cola from the minibar.' } },
  { id: 'mb3', name: 'A beer', price: 9, meal: { drink: 'beer', heal: 5, text: 'A cold one on the hotel.', tipsy: 0.3 } },
  { id: 'mb4', name: 'Salted almonds', price: 7, meal: { hand: 'pastry', heal: 8, text: 'Twelve almonds for seven dollars. Worth it.' } },
  { id: 'mb5', name: 'A little bottle of wine', price: 22, meal: { drink: 'cocktail', heal: 5, text: 'A glass of red by the window.', tipsy: 0.34 } },
];
const HOTEL_ROOMSVC = [
  { id: 'rs1', name: 'Club sandwich and fries', price: 24, meal: { hand: 'burger', side: 'fries', drink: 'cola', heal: 40, text: 'A club sandwich in your room. The way to live.' } },
  { id: 'rs2', name: 'Steak, greens and a glass of red', price: 46, meal: { fork: true, drink: 'cocktail', heal: 50, text: 'Steak by the window, the bay going dark.', tipsy: 0.2 } },
  { id: 'rs3', name: 'Pasta and a sparkling water', price: 28, meal: { fork: true, bowl: true, drink: 'water', heal: 42, text: 'Pasta in a bathrobe. Perfect.' } },
  { id: 'rs4', name: 'The breakfast: eggs, toast, coffee', price: 32, meal: { fork: true, drink: 'coffee', heal: 45, text: 'Breakfast in bed. Well, at the table.' } },
];
const HOTEL_BAR = [
  { id: 'hb1', name: 'A mojito', price: 14, meal: { drink: 'cocktail', heal: 5, text: 'Mint, lime, rum. Just right.', tipsy: 0.3 } },
  { id: 'hb2', name: 'A cold beer', price: 9, meal: { drink: 'beer', heal: 5, text: 'Cold, and it goes down easy.', tipsy: 0.3 } },
  { id: 'hb3', name: 'A piña colada', price: 15, meal: { drink: 'cocktail', heal: 6, text: 'Pineapple and coconut. You\'re on holiday.', tipsy: 0.28 } },
  { id: 'hb4', name: 'A lemonade', price: 6, meal: { drink: 'cola', heal: 8, text: 'Fresh lemonade, lots of ice.' } },
];
const HOTEL_TALK = {
  desk: ['Welcome to the Coral Crown.', 'Here\'s your key card. Room 1206.', 'Enjoy your stay!', 'The pool\'s open till ten.'],
  bye: ['Thanks for staying with us!', 'Safe travels.', 'Come back soon.'],
  doorman: ['Welcome to the Coral Crown.', 'Good evening.', 'Good morning!', 'Enjoy your stay.'],
  noKey: ['The guest floors need a room key, I\'m afraid.', 'You\'ll need a room key for the lifts.'],
  service: ['Room service!', 'Room service, good evening.'],
  served: ['Enjoy your meal.', 'Anything else, just call down.'],
  guest: ['Is the pool heated?', 'We\'re on the eleventh floor.', 'What a view.', 'Can we get a late checkout?', 'Two keys, please.'],
};
const _htv = new THREE.Vector3();
const Hotel = {
  stay: null, floor: 1, lifts: [], staff: [], guests: [], cases: [], tick: 0, near: false, inRoom: false, room: 0,
  door: 0, doorWant: 0, doorT: 0, tvOn: false, svc: null, tray: null, said: -100, greeted: -100,
  absH() { return (Save.d.day || 0) * 24 + Time.hour; },
  stats() { return Save.d.hotel || (Save.d.hotel = { stays: 0, nights: 0, stay: null }); },
  init() {
    if (!HT.blk) return;
    this.lifts = HT.lifts.map((x, i) => ({ i, x, lobby: 0, lobbyW: 0, up: 0, upW: 0, at: 1 + i * 4, to: 1 + i * 4, busy: 0 }));
    const H = this.stats(); if (H.stay) this.stay = H.stay;
  },
  // ---------- every frame ----------
  update(dt) {
    if (!HT.blk) return;
    if (!this.lifts.length) this.init();
    const P = Player, cp = camera.position;
    const near = Math.hypot(P.x - 760, P.z - 925) < 95 || Math.hypot(cp.x - 760, cp.z - 925) < 85;
    if (near !== this.near) { this.near = near; if (!near) this.dropAll(); }
    // the floor you're on (the balcony counts as your floor)
    const upTower = inHotelTower(P.x, P.z) || (P.x > HT.t.x0 && P.x < HT.t.x1 && P.z > HT.t.z1 - 0.5 && P.z < HT.balc.z1 + 0.3 && P.y > HT.FY + 3);
    const fl = upTower ? htFloorAt(P.y + 0.2) : 1;
    if (fl !== this.floor) this.setFloor(fl);
    if (HotelArt.built) HotelArt.floor.visible = this.floor > 1;
    // the doors to the stairs
    this.stairStep(dt);
    // the lifts' doors and dials
    for (const L of this.lifts) {
      L.lobbyW = Math.max(0, L.lobbyW - dt); L.upW = Math.max(0, L.upW - dt);
      L.lobby = clamp(L.lobby + (L.lobbyW > 0 ? 1 : -1) * dt * 1.4, 0, 1); L.up = clamp(L.up + (L.upW > 0 ? 1 : -1) * dt * 1.4, 0, 1);
      if (L.at !== L.to) L.at += clamp(L.to - L.at, -dt * 3, dt * 3);
      if (HotelArt.built) { HotelArt.setLift(L.i, smooth01(L.lobby), false); HotelArt.setLift(L.i, smooth01(L.up), true); HotelArt.setDial(L.i, L.at, false); HotelArt.setDial(L.i, L.at, true); }
    }
    // your door: open while you go through it, then it swings shut (it locks itself)
    this.doorT += dt;
    if (this.door > 0.5 && this.doorWant && this.doorT > 2.5) {
      const dr = HT.roomDoor, dx = (dr.x0 + dr.x1) / 2;
      if (Math.hypot(P.x - dx, P.z - dr.z) > 1.4 && !(this.svc && this.svc.p)) this.doorWant = 0;
    }
    // (from inside it's just the handle: walk up to the door and it opens, card or no card)
    if (this.floor === HT.room.floor && P.state === 'foot' && !this.doorWant) {
      const dr = HT.roomDoor, dx = (dr.x0 + dr.x1) / 2;
      if (Math.abs(P.x - dx) < 1.0 && P.z > dr.z + 0.1 && P.z < dr.z + 1.4) this.openDoor(true);
    }
    this.door = clamp(this.door + (this.doorWant ? 1 : -1) * dt * 1.2, 0, 1);
    HT.doorDyn.dead = this.door > 0.3;
    // (going through the open doorway, either way: eased into line with it, so you don't catch on the frame)
    if (this.floor === HT.room.floor && P.state === 'foot' && this.door > 0.3) {
      const dr = HT.roomDoor, dx = (dr.x0 + dr.x1) / 2, dz = P.z - (dr.z + 0.075);
      if (Math.abs(dz) < 1.4 && Math.abs(P.x - dx) < 1.0 && (P.vz || 0) * -Math.sign(dz) > 0.3) P.x = damp(P.x, dx, 9, dt);
    }
    if (HotelArt.built) { HotelArt.door.rotation.y = 1.35 * smooth01(this.door); HotelArt.lockLight.material.color.setHex(this.doorWant || this.door > 0.05 ? 0x3aff6a : 0xff3a2a); }
    // in your room: the card in the slot, the lights on; the TV; the slider (your balcony door) open
    const Rm = HT.rm;
    this.inRoom = this.floor === HT.room.floor && P.x > Rm.x0 && P.x < Rm.x1 && P.z > Rm.z0 - 0.1 && P.z < HT.balc.z1 + 0.3 && !!this.stay;
    if (this.inRoom && !this.wasIn) { if (!this.toldCard) { HUD.toast('You slot the key card in by the door: the lights come on.'); this.toldCard = true; } }
    this.wasIn = this.inRoom;
    if (HotelArt.built) {
      const U = HotelArt.U.uRoom; U.value = damp(U.value, this.inRoom || (this.svc && this.svc.p) ? 1 : 0, 3, dt);
      HotelArt.roomLights.visible = U.value > 0.3;
      if (this.tvOn) { this.tvT = (this.tvT || 0) - dt; if (this.tvT <= 0) { this.tvT = 0.1; HotelArt.tvDraw(1); } } else if (this.tvWas) HotelArt.tvDraw(0);
      this.tvWas = this.tvOn;
      HotelArt.tv.material.color.setHex(this.tvOn ? 0xffffff : 0x555555);
      const sl = HT.slider, open = this.floor === HT.room.floor ? 1 : 0;
      HotelArt.sliderG.position.x = HotelArt.sliderX0 - (sl.x1 - sl.x0 - 0.1) * open;
      if (HotelArt.tray) HotelArt.tray.visible = !!this.tray;
    }
    // the stay: past noon on the day you're due out, another night goes on the bill
    if (this.stay && this.absH() > this.stay.until) {
      this.stay.until += 24; this.bill('Another night', HOTEL_PRICE.night);
      this.stay.away = (this.stay.away || 0) + (this.near ? 0 : 1);
      if (this.near) HUD.toast('Past checkout: another night goes on your bill.');
      // (two nights gone without coming back: they check you out and put the bill on your card)
      else if (this.stay.away >= 2) {
        const t = this.billTotal(); Money.pay(t);
        const H = this.stats(); H.nights += Math.max(1, Math.round((this.absH() - this.stay.in) / 24)); this.stay = null; H.stay = null; this.tray = null;
        HUD.toast(`The Coral Crown checked you out and charged your card ${fmtCents(t)}.`);
      }
    }
    // room service on its way
    if (this.svc) this.svcStep(dt);
    // people (only when you're about)
    this.tick -= dt;
    if (this.tick <= 0) { this.tick = 0.5; this.staffUp(near); this.guestsUp(near); }
    if (near) this.casesStep();
    // the doorman says hello as you come in
    if (near && (Game.time || 0) - this.greeted > 60 && Math.abs(P.x - 760) < 4.5 && P.z > HT.t.z1 - 0.5 && P.z < HT.t.z1 + 7 && P.state === 'foot') {
      this.greeted = Game.time || 0; this.say('doorman', Time.hour < 12 ? 'Good morning!' : Time.hour > 18 ? 'Good evening.' : pick(HOTEL_TALK.doorman));
    }
  },
  // the floor you're on: its walls, its floor, the group drawn there
  setFloor(n) {
    this.floor = n;
    if (n <= 1) return;
    const y = htFloorY(n);
    if (HotelArt.built) HotelArt.setFloor(n);
    for (const sl of HT.slabs) sl.y = y; HT.bslab.y = y;
    for (const o of HT.dyn) { o.y0 = y; o.h = y + o.dh; }
    // (the solid between the floors: up to this floor, and from its ceiling to the roof; not the stairs' shaft)
    if (HT.below) { for (const b of HT.below) b.h = Math.max(b.y0 + 0.01, y - 0.02); for (const b of HT.above) b.y0 = y + HT.floorH - 0.25; }
    HT.sliderLo.h = y + 0.05; HT.sliderHi.y0 = y + 2.5;
    if (n !== HT.room.floor) { this.doorWant = 0; this.door = 0; }
  },
  // ---------- the stairs: the doors pushed open as you walk up to one (the lobby's, or the one on the floor you're
  // on) and swinging shut behind you; the first time in, a word about where they go ----------
  inStairs(x, z) { const ST = HT.stair; return x > ST.x0 && x < ST.x1 && z > ST.z0 && z < ST.z1; },
  stairStep(dt) {
    const P = Player, ST = HT.stair, dx = (ST.door[0] + ST.door[1]) / 2, dz = ST.z1 + ST.wall / 2;
    if (!this.sd) this.sd = new Float32Array(HT.floors + 1);
    const fl = this.floor, on = P.state === 'foot' && !P.vehicle && Math.abs(P.y - htFloorY(fl)) < 1.3;
    const near = on && Math.abs(P.x - dx) < 1.25 && Math.abs(P.z - dz) < 1.7;
    this.sdT = near ? 1.2 : Math.max(0, (this.sdT || 0) - dt);
    for (let n = 1; n <= HT.floors; n++) {
      const tgt = n === fl && this.sdT > 0 ? 1 : 0, o = this.sd[n];
      if (o === tgt) continue;
      const v = clamp(o + (tgt ? 2.6 : -1.2) * dt, 0, 1);
      if (o === 0 && v > 0) Audio.door(true, dx, dz);
      if (v === 0 && o > 0) Audio.door(false, dx, dz);
      this.sd[n] = v;
      if (HotelArt.built) HotelArt.setStairDoor(n, v);
    }
    HT.stairDoorL.dead = this.sd[1] > 0.35;
    HT.stairDoorU.dead = fl > 1 && this.sd[fl] > 0.35;
    if (!this.toldStairs && this.inStairs(P.x, P.z)) { this.toldStairs = true; HUD.hint('htstairs', 'The stairs go all the way up: a landing and a door at every floor, the floor painted on the wall.'); }
  },
  bill(name, price) { if (!this.stay) return; if (typeof Biz !== 'undefined' && Biz.owns('hotel') && price) { price = 0; name += ' (on the house)'; } this.stay.bill.push({ name, price }); },
  billTotal() { return this.stay ? this.stay.bill.reduce((a, b) => a + b.price, 0) : 0; },
  say(role, t) { const s = this.staff.find(q => q.role === role); if (s && !s.p.removed) Brain.bark(s.p, t, 2.6); else HUD.toast(t); },
  // ---------- where you are, what E does there ----------
  spot() {
    const P = Player;
    if (!HT.blk || P.vehicle || P.state !== 'foot' || Acts.cur) return null;
    const PB = HT.pbar;
    if (this.floor === 1 && P.x > PB.x0 - 1.5 && P.x < PB.x0 && P.z > PB.z0 && P.z < PB.z1) return 'pbar';
    if (!inHotelTower(P.x, P.z) && this.floor === 1) return null;
    if (this.floor === 1) {
      const D = HT.desk, B = HT.bar;
      if (P.x > D.x1 && P.x < D.x1 + 1.5 && P.z > D.z0 - 0.3 && P.z < D.z1 + 0.3) return 'desk';
      if (Math.abs(P.x - 760) < 3.6 && P.z > HT.core.z1 && P.z < HT.core.z1 + 2.2) return 'liftUp';
      if (P.x > B.x0 - 1.5 && P.x < B.x0 && P.z > B.z0 && P.z < B.z1) return 'bar';
      return null;
    }
    const H = HT.hall;
    if (Math.abs(P.x - 760) < 3.6 && P.z > H.z0 && P.z < H.z0 + 1.9) return 'liftDown';
    if (this.floor !== HT.room.floor) return null;
    const dr = HT.roomDoor, dx = (dr.x0 + dr.x1) / 2, Rm = HT.rm;
    if (Math.abs(P.x - dx) < 0.95 && P.z > H.z0 + 1.0 && P.z < H.z1 && this.door < 0.5) return 'door';
    if (!this.inRoom) return null;
    if (this.tray && d2(P.x, P.z, Rm.table.x, Rm.table.z) < 1.3 * 1.3) return 'tray';
    const n = Rm.night[0];
    if (d2(P.x, P.z, n.x - 0.55, n.z) < 0.75 * 0.75) return 'phone';
    const B = Rm.bed;
    if (P.x > B.x0 - 1.1 && P.x < B.x1 && P.z > B.z0 - 0.5 && P.z < B.z1 + 0.5) return 'bed';
    const Dr = Rm.dresser;
    if (P.x < Dr.x1 + 1.2 && P.z > Dr.z0 - 0.3 && P.z < Dr.z1 + 0.3) return 'dresser';
    return null;
  },
  prompt(key) {
    const k = this.spot(); if (!k) return null;
    const S = this.stay, N = HT.room.n;
    if (k === 'desk') return S ? `${key('E')} The desk (room ${N}, your bill ${fmtCents(this.billTotal())})` : `${key('E')} Check in`;
    if (k === 'liftUp') return S ? `${key('E')} The lift up to your floor (${HT.room.floor})` : 'The lifts: guest floors need a room key';
    if (k === 'liftDown') return `${key('E')} The lift down to the lobby`;
    if (k === 'door') return S ? `${key('E')} Tap your key card (room ${N})` : `Room ${N}`;
    if (k === 'bed') return `${key('E')} Sleep till morning (saves the game)`;
    if (k === 'phone') return `${key('E')} Call room service`;
    if (k === 'dresser') return `${key('E')} The TV and the minibar`;
    if (k === 'tray') return `${key('E')} Room service: sit down and eat`;
    if (k === 'bar') return `${key('E')} A drink at The Coral Room`;
    if (k === 'pbar') return `${key('E')} A drink at the pool bar`;
    return null;
  },
  interact() {
    const k = this.spot(); if (!k) return false;
    if (k === 'desk') { this.desk(); return true; }
    if (k === 'liftUp') { if (!this.stay) { this.say('clerk', pick(HOTEL_TALK.noKey)); return true; } this.ride(1, HT.room.floor); return true; }
    if (k === 'liftDown') { this.ride(this.floor, 1); return true; }
    if (k === 'door') { if (!this.stay) { HUD.toast('Locked.'); return true; } this.openDoor(); return true; }
    if (k === 'bed') { this.sleep(); return true; }
    if (k === 'phone') { this.phone(); return true; }
    if (k === 'dresser') { this.dresser(); return true; }
    if (k === 'tray') { this.eatTray(); return true; }
    if (k === 'bar' || k === 'pbar') { this.barMenu(k); return true; }
    return false;
  },
  // ---------- the desk ----------
  desk() {
    Audio.ui && Audio.ui();
    this.serve('clerk');
    const S = this.stay, items = [];
    if (!S) items.push({ id: 'ht1', name: 'A king room with a sea view', desc: `${fmtCents(HOTEL_PRICE.night)} a night · room ${HT.room.n}, the 12th floor, a balcony over the beach · checkout by noon`, price: HOTEL_PRICE.night, custom: () => this.checkIn() });
    else {
      const lines = S.bill.map(b => `${b.name} ${fmtCents(b.price)}`).join(' · ');
      items.push({ id: 'ht2', name: 'Check out', desc: S.bill.length ? `Your bill: ${lines} · ${fmtCents(this.billTotal())}` : 'Nothing on your bill', price: this.billTotal(), custom: () => this.checkOut() });
      items.push({ id: 'ht3', name: 'Another night', desc: `${fmtCents(HOTEL_PRICE.night)}, on your bill · checkout the day after`, price: 0, custom: () => { S.until += 24; this.bill('Another night', HOTEL_PRICE.night); HUD.toast('Another night: you\'re here till noon the day after.'); } });
    }
    HUD.openShop('custom', {
      title: 'The Coral Crown · The front desk',
      sub: () => (S ? `"How's everything, Mr. ${HT.room.n}?" ` : '"Good to see you. Staying with us?" ') + `Checkout is at noon. The pool's open from seven till ten at night, the bar till two.` + (this.stats().nights ? ` You've stayed ${this.stats().nights} night${this.stats().nights === 1 ? '' : 's'} with us.` : ''),
      items: () => items,
    });
  },
  serve(role) { const s = this.staff.find(q => q.role === role); if (s && s.p.job) { s.p.job.serve = 1.6; } return s; },
  checkIn() {
    const h = Time.hour, day = Save.d.day || 0;
    // (in after midnight: out at noon the same day; otherwise noon tomorrow)
    const until = (h < 5 ? day : day + 1) * 24 + 12;
    this.stay = { room: HT.room.n, until, bill: [], nights: 1, in: this.absH() };
    const H = this.stats(); H.stay = this.stay; H.stays++;
    this.say('clerk', `Room ${HT.room.n}, on the twelfth floor. Here's your key card. Enjoy your stay!`);
    HUD.hint('hotel', `Room ${HT.room.n}: the lifts are behind the lobby (E), your key card opens the door (E). Checkout's at noon; extras go on your bill.`);
    Game.stat && Game.stat('hotel');
    Save.write();
  },
  checkOut() {
    const S = this.stay; if (!S) return;
    const H = this.stats();
    H.nights += Math.max(1, Math.round((this.absH() - S.in) / 24));
    this.stay = null; H.stay = null; this.tray = null; this.svc = null;
    this.say('clerk', pick(HOTEL_TALK.bye));
    HUD.toast('You hand the key card back. Checked out.');
    Save.write();
  },
  // ---------- the lifts: E at the doors, the dip, you're in the car on the other floor as its doors open ----------
  ride(from, to) {
    const P = Player, Ls = this.lifts;
    let L = Ls[0]; for (const l of Ls) if (Math.abs(l.x - P.x) < Math.abs(L.x - P.x)) L = l;
    const lx = L.x, y1 = htFloorY(to), zf = to === 1 ? HT.core.z1 : HT.hall.z0;
    if (from === 1) L.lobbyW = 1.2; else L.upW = 1.2;
    const up = to > from;
    const ok = Acts.start({
      name: 'The lift', steps: [{
        label: up ? 'Going up' : 'Going down', dur: 3.0, x: lx, z: zf - 0.75, h: 0, y: y1, ease: 0.2,
        view: { dist: 3.1, ty: 1.4, at: [lx, zf + 0.4] }, cam: 0, pitch: 0.08, noSkip: () => true,
        enter: () => { this.setFloor(to); L.at = from; L.to = to; Audio.ui && Audio.ui(); },
        drive: (a, dt, A) => { if (A.t > 1.7) { if (to === 1) L.lobbyW = 0.6; else L.upW = 0.6; } if (A.t > 1.6 && !A.ding) { A.ding = true; this.ding(); } return 0; },
        prompt: () => up ? `Going up · ${to}` : 'Going down · lobby',
      }],
      end: { x: lx, z: zf + 1.15, h: 0, y: y1 },
    });
    if (!ok) return;
  },
  ding() { const A = Audio; if (!A.ready || !A.ctx) return; const t = A.ctx.currentTime; A.tone(t, 1318, 0.5, 0.06, 'sine', null, 0.005); A.tone(t + 0.18, 1047, 0.7, 0.05, 'sine', null, 0.005); },
  // ---------- your door: the card, the green light, in ----------
  openDoor(inside) {
    this.doorWant = 1; this.doorT = 0;
    const A = Audio; if (!A.ready || !A.ctx) return;
    const t = A.ctx.currentTime;
    // (the card: two beeps; the handle from inside: a click)
    if (inside) A.tone(t, 420, 0.05, 0.05, 'square', null, 0.002);
    else { A.tone(t, 1760, 0.08, 0.04, 'square', null, 0.002); A.tone(t + 0.1, 2093, 0.1, 0.04, 'square', null, 0.002); }
  },
  // ---------- in your room ----------
  sleep() {
    if (Police.heatLevel > 0) { HUD.toast('You can\'t sleep with the police after you'); return; }
    const B = HT.rm.bed, y = htFloorY(HT.room.floor), bm = (B.z0 + B.z1) / 2;
    Acts.start({
      name: 'Sleep', steps: [
        { label: 'Asleep', dur: 3.2, x: (B.x0 + B.x1) / 2 + 0.25, z: bm, h: -Math.PI / 2, y: y + 0.6, view: { dist: 3.2, ty: 0.5 }, cam: -Math.PI / 2 + 0.9, pitch: 0.45,
          drive: a => { a.over = POSES.lieBack; a.overW = 1; return 0; } },
      ],
      end: { x: B.x0 - 0.45, z: bm, h: -Math.PI / 2, y },
      done: () => {
        const h = Time.hour, to = h > 20 || h < 6 ? 8.5 : (h + 6) % 24;
        Time.addHours(((to - h) % 24 + 24) % 24);
        Player.health = Player.maxHealth; Player.tipsy = 0;
        Save.write();
        HUD.big('Slept', `The Coral Crown, room ${HT.room.n} · ${Time.weekday()} ${String(Math.floor(Time.hour)).padStart(2, '0')}:${String(Math.round(Time.hour % 1 * 60)).padStart(2, '0')}`, 'good');
      },
    });
  },
  // the dresser: the TV, the minibar (on your bill)
  dresser() {
    Audio.ui && Audio.ui();
    const items = [{ id: 'tv', name: this.tvOn ? 'Turn the TV off' : 'Watch TV', desc: 'From the edge of the bed: Bay 6, the news and the weather', price: 0, custom: () => this.watchTV() }];
    for (const m of HOTEL_MINIBAR) items.push({ id: m.id, name: m.name, desc: `${fmtCents(m.price)} · on your bill`, price: 0, custom: () => { this.bill(m.name, m.price); this.consume(m.meal); } });
    HUD.openShop('custom', { title: `Room ${HT.room.n}`, sub: () => 'The minibar goes on your bill.', items: () => items });
  },
  // eaten or drunk at the table by the glass if it's free, otherwise on your feet
  consume(m) {
    const s = HT.roomSeats[0];
    if (Seats.free(s)) Meals.dine(s, m, d2(s.x, s.z, Player.x, Player.z) > 2.2 * 2.2); else Meals.standEat(m);
  },
  watchTV() {
    if (this.tvOn) { this.tvOn = false; return; }
    const s = HT.roomSeats[2];
    this.tvOn = true;
    const st = Meals.sitStep(s, 'Watching TV');
    st.prompt = key => `${key('E')} Turn it off`;
    st.view = { dist: 2.6, ty: 1.1, side: 0.3 }; st.cam = s.h + 0.6;
    Meals.seat = s;
    Acts.start({ name: 'Watching TV', smooth: true, steps: [st], end: Seats.standFrom(s), cancel: () => { this.tvOn = false; }, done: () => { this.tvOn = false; Meals.seat = null; } });
  },
  // room service: order on the phone, the knock, the tray on the table
  phone() {
    Audio.ui && Audio.ui();
    if (this.svc) { HUD.toast('"It\'s on its way up, sir."'); return; }
    const items = HOTEL_ROOMSVC.map(m => ({ id: m.id, name: m.name, desc: `${fmtCents(m.price)} · on your bill · about fifteen minutes`, price: 0, custom: () => this.order(m) }));
    HUD.openShop('custom', { title: 'Room service', sub: () => '"Room service, good evening. What can we bring up for you?"', items: () => items });
  },
  order(m) {
    this.bill(m.name, m.price);
    this.svc = { m: m.meal, name: m.name, t: 20, p: null, ph: 'cook' };
    HUD.toast('"Fifteen minutes. Thank you, sir."');
  },
  svcStep(dt) {
    const V = this.svc;
    V.t -= dt;
    if (V.ph === 'cook' && V.t <= 0) {
      // (you're not on your floor: it's left in your room)
      if (this.floor !== HT.room.floor || !this.near) { this.tray = V.m; this.svc = null; return; }
      const y = htFloorY(HT.room.floor), L = this.lifts[1];
      const look = fillLook({ wealth: 1, shirt: '#f4f2ec', pants: '#1a1c22', collar: true, topKind: 1, jacket: true, jacketCol: '#f4f2ec', shorts: false, skirt: null, dress: false, hat: false, carry: null, phone: false, backpack: false });
      const p = Peds.spawnAt(L.x, HT.hall.z0 + 0.6, { h: 0, look, state: 'ems', tag: 'hotel', noMind: true });
      if (!p) { this.tray = V.m; this.svc = null; return; }
      p.y = y; p.job = { hotel: true, kind: 'waiter', ph: 'toDoor' }; p.timer = 1e9; p.noSep = true; p.curious = false;
      L.upW = 2; V.p = p; V.ph = 'walk'; V.t = 60;
      return;
    }
    if (V.ph === 'walk' && (V.t <= 0 || !V.p || V.p.removed)) { if (V.p && !V.p.removed) V.p.remove(); this.tray = this.tray || V.m; this.svc = null; }
  },
  eatTray() {
    const m = this.tray; if (!m) return;
    this.tray = null;
    const s = HT.roomSeats[0];
    Meals.dine(s, m, d2(s.x, s.z, Player.x, Player.z) > 2.2 * 2.2);
  },
  // ---------- the bars ----------
  barMenu(where) {
    Audio.ui && Audio.ui();
    const items = HOTEL_BAR.map(d => ({ id: d.id, name: d.name, desc: fmtCents(d.price), price: d.price, custom: () => this.drink(where, d) }));
    HUD.openShop('custom', { title: where === 'bar' ? 'The Coral Room' : 'The pool bar', sub: () => where === 'bar' ? '"What can I get you?"' : '"Something cold?"', items: () => items });
  },
  drink(where, d) {
    const P = Player, list = (where === 'bar' ? HT.stools : HT.pstools).map(s => this.stoolSeat(s));
    let best = null, bd = 4 * 4;
    for (const s of list) if (Seats.free(s)) { const dd = d2(s.x, s.z, P.x, P.z); if (dd < bd) { bd = dd; best = s; } }
    this.serve(where === 'bar' ? 'bartender' : 'poolbar');
    if (best) Meals.dine(best, d.meal, bd > 2.2 * 2.2); else Meals.standEat(d.meal);
  },
  stoolSeat(s) { return s.seat || (s.seat = { x: s.x, z: s.z, h: s.h, y: HT.FY - 0.03, pose: 'stool', kind: 'stool', table: s.table, hotel: 'bar' }); },
  // the seats here (for Seats.all): the lounge, the bars' stools, the loungers by the pool, your room's
  seats() {
    const L = HT.seats.concat(HT.stools.map(s => this.stoolSeat(s)), HT.pstools.map(s => this.stoolSeat(s)));
    if (!this._lng) {
      const pl = City.pools.find(p => p.hotel);
      this._lng = pl && pl.loungers ? pl.loungers.map(l => ({ x: l.x, z: l.z, h: l.h, y: CURB + 0.24, pose: 'recline', kind: 'lounger', hotel: 'pool' })) : [];
    }
    return this.floor === HT.room.floor && this.stay ? L.concat(this._lng, HT.roomSeats) : L.concat(this._lng);
  },
  // the camera in the lobby and upstairs: under the ceiling, in the room you're in
  clampCam(cam) {
    const P = Player;
    if (!HT.blk || P.vehicle) return;
    const c = cam.position;
    // (on the stairs: inside the shaft, under the flight or the landing over the camera)
    if (this.inStairs(P.x, P.z) || (this.inStairs(c.x, c.z) && Math.abs(P.x - (HT.stair.door[0] + HT.stair.door[1]) / 2) < 1 && P.z < HT.stair.z1 + 1.2)) {
      const ST = HT.stair;
      if (this.inStairs(P.x, P.z)) { c.x = clamp(c.x, ST.x0 + 0.2, ST.x1 - 0.2); c.z = clamp(c.z, ST.z0 + 0.2, ST.z1 - 0.15); }
      c.y = Math.min(c.y, this.stairCeil(c.x, c.z, P.y) - 0.15, P.y + 2.6);
      c.y = Math.max(c.y, P.y + 0.7);
      return;
    }
    if (this.floor === 1) { if (inHotelTower(P.x, P.z) && inHotelTower(c.x, c.z)) c.y = Math.min(c.y, htFloorY(2) - 0.55); return; }
    const y = htFloorY(this.floor);
    if (inHotelTower(c.x, c.z)) c.y = Math.min(c.y, y + 2.65);
    const H = HT.hall, Rm = HT.rm;
    if (P.z > H.z0 && P.z < H.z1) { c.z = clamp(c.z, H.z0 + 0.2, H.z1 - 0.2); c.x = clamp(c.x, HT.t.x0 + 0.6, HT.t.x1 - 0.6); }
    else if (this.inRoom && P.z < Rm.z1) { c.x = clamp(c.x, Rm.x0 + 0.2, Rm.x1 - 0.2); c.z = clamp(c.z, Rm.z0 + 0.2, Rm.z1 - 0.2); }
  },
  // the underside of whatever's over (x, z) in the shaft, above someone standing at y (a landing, a flight)
  stairCeil(x, z, y) {
    let best = Infinity;
    for (const s of HT.stair.slabs) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      const top = s.axis ? lerp(s.ya, s.yb, (z - s.z0) / (s.z1 - s.z0)) : s.y;
      if (top > y + 1.9 && top - 0.3 < best) best = top - 0.3;
    }
    return Math.min(best, htTop() - 0.1);
  },
  // ---------- the people who work here ----------
  staffUp(want) {
    if (!want) { if (this.staff.length) { for (const s of this.staff) if (!s.p.removed) s.p.remove(); this.staff = []; } return; }
    this.staff = this.staff.filter(s => !s.p.removed && !s.p.dead);
    const L = HT.places, h = Time.hour, put = (role, at, look) => {
      if (this.staff.find(s => s.role === role)) return;
      const p = Peds.spawnAt(at.x, at.z, { h: at.h, look, state: 'ems', tag: 'hotel', noMind: true }); if (!p) return;
      p.job = { hotel: true, kind: 'staff', at, role }; p.timer = 1e9; p.noSep = true; p.curious = false;
      this.staff.push({ p, role, at });
    };
    const base = { collar: true, topKind: 1, shorts: false, skirt: null, dress: false, hat: false, carry: null, phone: false, backpack: false };
    put('doorman', L.doorman, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#f4f2ec', pants: '#1a1c22', jacket: true, jacketCol: '#1f6a6a', hat: true, hatCol: '#1f6a6a' })));
    put('clerk', L.clerk, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#f4f2ec', pants: '#1a1c22', vest: true, vestCol: '#1f6a6a' })));
    put('clerk2', L.clerk2, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#f4f2ec', pants: '#1a1c22', vest: true, vestCol: '#1f6a6a' })));
    put('bartender', L.barman, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#1a1a20', pants: '#1a1c22', vest: true, vestCol: '#e57a6a' })));
    put('bell', L.bell, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#f4f2ec', pants: '#1a1c22', jacket: true, jacketCol: '#e57a6a' })));
    if (h > 7 && h < 22) put('poolbar', L.pbarman, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#2ec4c0', pants: '#f4f2ec', topKind: 0, collar: false })));
    if (h > 9 && h < 19) put('guard', L.guard, fillLook(Object.assign({ wealth: 1 }, base, { shirt: '#d8282e', pants: '#d8282e', shorts: true, topKind: 0, collar: false })));
    // (off shift)
    for (const s of this.staff) if ((s.role === 'poolbar' && (h < 7 || h > 22)) || (s.role === 'guard' && (h < 9 || h > 19))) { s.p.remove(); s.gone = true; }
    this.staff = this.staff.filter(s => !s.gone);
  },
  // ---------- guests: arriving with their cases, going up; coming down and out; in the lounge and at the bars ----------
  guestsUp(want) {
    this.guests = this.guests.filter(g => !g.p.removed && !g.p.dead);
    if (!want) { for (const g of this.guests) if (!g.p.removed) g.p.remove(); this.guests = []; return; }
    if (Peds.list.length > 175) return;
    const h = Time.hour, busy = h > 7 && h < 23 ? 1 : 0.4;
    const n = k => this.guests.filter(g => g.kind === k).length;
    // the lobby's flow: one in, one out, now and then
    if (n('arrive') < Math.round(2 * busy) && Math.random() < 0.25) this.spawnArrive();
    if (n('leave') < Math.round(2 * busy) && Math.random() < 0.2) this.spawnLeave();
    // the lounge and the bar
    if (n('lounge') < Math.round(3 * busy) && Math.random() < 0.3) this.spawnSit('lounge');
    if (n('bar') < Math.round((h > 17 || h < 2 ? 4 : 2) * busy) && Math.random() < 0.3) this.spawnSit('bar');
    // (and they move on after a while)
    for (const g of this.guests) if ((g.kind === 'lounge' || g.kind === 'bar') && g.t !== undefined && (g.t -= 0.5) <= 0 && Math.hypot(g.p.x - Player.x, g.p.z - Player.z) > 6) { g.p.remove(); }
  },
  guestLook() { const L = fillLook({ wealth: Math.random() < 0.6 ? 2 : 1 }); L.carry = null; L.backpack = false; return L; },
  spawnArrive() {
    const x = 760 + rand(-1.5, 1.5), z = HT.canopy.z1 - 0.8;
    if (d2(x, z, Player.x, Player.z) < 4 * 4) return;
    const p = Peds.spawnAt(x, z, { h: Math.PI, look: this.guestLook(), state: 'ems', tag: 'hotel', noMind: true }); if (!p) return;
    p.job = { hotel: true, kind: 'arrive', ph: 'in', path: [{ x: 760 + rand(-1, 1), z: HT.t.z1 + 1.0 }, { x: 760, z: HT.t.z1 - 1.5 }, { x: HT.desk.x1 + 0.6, z: lerp(HT.desk.z0 + 1, HT.desk.z1 - 1, Math.random()) }] };
    p.timer = 1e9; p.curious = false;
    this.guests.push({ p, kind: 'arrive' });
    this.addCase(p);
  },
  spawnLeave() {
    const L = pick(this.lifts);
    if (L.lobbyW > 0 || d2(L.x, HT.core.z1, Player.x, Player.z) < 3 * 3) return;
    const p = Peds.spawnAt(L.x, HT.core.z1 - 0.6, { h: 0, look: this.guestLook(), state: 'ems', tag: 'hotel', noMind: true }); if (!p) return;
    L.lobbyW = 3.0; L.to = 1;
    p.job = { hotel: true, kind: 'leave', ph: 'out', wait: 1.2, path: [{ x: L.x, z: HT.core.z1 + 1.2 }, { x: 760 + rand(-1, 1), z: HT.t.z1 - 1.5 }, { x: 760 + rand(-1, 1), z: HT.t.z1 + 2.0 }, { x: 760 + rand(-6, 6), z: HT.canopy.z1 + 0.2 }] };
    p.timer = 1e9; p.curious = false;
    this.guests.push({ p, kind: 'leave' });
    if (Math.random() < 0.6) this.addCase(p);
  },
  spawnSit(kind) {
    const list = kind === 'bar' ? HT.stools.map(s => this.stoolSeat(s)) : HT.seats;
    const free = list.filter(s => Seats.free(s) && d2(s.x, s.z, Player.x, Player.z) > 3 * 3);
    if (!free.length) return;
    const s = pick(free);
    const p = Peds.spawnAt(s.x, s.z, { h: s.h, look: this.guestLook(), state: 'sit', tag: 'hotel', noMind: true }); if (!p) return;
    p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: s.x, z: s.z, h: s.h }; p.anim.benchW = 1; p.timer = 1e9;
    p.x = s.x; p.z = s.z; p.h = p.wantH = s.h; p.sitY = kind === 'bar' ? HT.FY + 0.32 : HT.FY; p.y = HT.FY; p.job = null; p.curious = false;
    if (Math.random() < 0.5) p.busyGest = 0.6;
    this.guests.push({ p, kind, t: rand(40, 120) });
  },
  // a guest's (or the room service waiter's, or the staff's) walking about: from 10l's ems state
  crew(p, J, dt) {
    const a = p.anim;
    if (J.kind === 'staff') {
      p.timer = 1e9;
      if (J.at && Emergency.walkTo(p, J.at.x, J.at.z, 1.1, dt) === false && d2(p.x, p.z, J.at.x, J.at.z) > 0.04) return;
      p.wantH = J.at ? J.at.h : p.wantH;
      if (J.serve > 0) { J.serve -= dt; a.reach = Math.max(0, Math.sin((1.6 - J.serve) * 2.4)) * 0.8; if (J.serve <= 0) a.reach = 0; }
      return;
    }
    if (J.kind === 'arrive') {
      if (J.ph === 'in') { const q = J.path[0]; if (q && Emergency.walkTo(p, q.x, q.z, 1.2, dt)) J.path.shift(); if (!J.path.length) { J.ph = 'desk'; J.t = rand(5, 9); p.wantH = -Math.PI / 2; this.serve(Math.random() < 0.5 ? 'clerk' : 'clerk2'); if (Math.random() < 0.4) Brain.bark(p, pick(HOTEL_TALK.guest), 2.2); } return; }
      if (J.ph === 'desk') { J.t -= dt; p.wantH = -Math.PI / 2; if (J.t <= 0) { const L = pick(this.lifts); J.L = L; J.ph = 'lift'; J.path = [{ x: L.x + rand(-0.3, 0.3), z: HT.core.z1 + 1.3 }]; } return; }
      if (J.ph === 'lift') { const q = J.path[0]; if (q && Emergency.walkTo(p, q.x, q.z, 1.1, dt)) J.path.shift(); if (!J.path.length) { J.ph = 'wait'; J.t = 1.4; J.L.lobbyW = 3.2; p.wantH = Math.PI; } return; }
      if (J.ph === 'wait') { J.t -= dt; if (J.t <= 0) { J.ph = 'in2'; J.path = [{ x: J.L.x, z: HT.core.z1 - 0.7 }]; } return; }
      if (J.ph === 'in2') { const q = J.path[0]; if (!q || Emergency.walkTo(p, q.x, q.z, 1.0, dt) || p.z < HT.core.z1 - 0.4) { J.L.to = 2 + Math.floor(Math.random() * 13); p.remove(); } return; }
      return;
    }
    if (J.kind === 'leave') {
      if (J.wait > 0) { J.wait -= dt; return; }
      const q = J.path[0];
      if (q && Emergency.walkTo(p, q.x, q.z, 1.25, dt)) J.path.shift();
      if (!J.path.length) { this.dropCase(p); p.job = null; p.tag = null; p.noSep = false; p.state = 'walk'; if (p.attachToRing) p.attachToRing(); else p.remove(); }
      return;
    }
    if (J.kind === 'waiter') {
      const dr = HT.roomDoor, dx = (dr.x0 + dr.x1) / 2, Rm = HT.rm, V = this.svc;
      p.y = htFloorY(HT.room.floor);
      if (J.ph === 'toDoor') { if (Emergency.walkTo(p, dx, HT.hall.z1 - 0.6, 1.1, dt)) { J.ph = 'knock'; J.t = 2.2; p.wantH = 0; Brain.bark(p, pick(HOTEL_TALK.service), 2.2); this.knock(); } return; }
      if (J.ph === 'knock') { J.t -= dt; if (J.t <= 0) { this.doorWant = 1; this.doorT = 0; J.ph = 'in'; J.path = [{ x: dx, z: Rm.z0 + 0.8 }, { x: Rm.table.x + 0.55, z: Rm.table.z - 0.6 }]; } return; }
      if (J.ph === 'in') { const q = J.path[0]; if (q && Emergency.walkTo(p, q.x, q.z, 1.0, dt)) J.path.shift(); if (!J.path.length) { J.ph = 'lay'; J.t = 1.6; a.reach = 0.8; if (V) this.tray = V.m; } return; }
      if (J.ph === 'lay') { J.t -= dt; if (J.t <= 0) { a.reach = 0; Brain.bark(p, pick(HOTEL_TALK.served), 2.2); J.ph = 'out'; J.path = [{ x: dx, z: Rm.z0 + 0.8 }, { x: dx, z: HT.hall.z1 - 0.7 }, { x: this.lifts[1].x, z: HT.hall.z0 + 0.7 }]; } return; }
      if (J.ph === 'out') { const q = J.path[0]; if (q && Emergency.walkTo(p, q.x, q.z, 1.15, dt)) J.path.shift(); if (!J.path.length) { this.lifts[1].upW = 1.5; p.remove(); this.svc = null; } return; }
    }
  },
  knock() { const A = Audio; if (!A.ready || !A.ctx) return; const t = A.ctx.currentTime; for (let k = 0; k < 3; k++) A.noise(t + k * 0.18, 0.06, 0.12, 'lowpass', 380, 1.0); },
  // ---------- the cases: a rolling suitcase behind whoever's pulling one ----------
  caseMesh() {
    if (!this._caseG) {
      const g = new THREE.BoxGeometry(0.42, 0.62, 0.24).translate(0, 0.37, 0);
      this._caseG = g; this._caseH = new THREE.BoxGeometry(0.02, 0.5, 0.02).translate(0, 0.92, -0.06);
    }
    const col = pick([0x1a1a20, 0x2a4a7a, 0x8a1a2a, 0x3a3a40, 0xc8a050, 0x1f6a6a]);
    const m = new THREE.Mesh(this._caseG, new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, metalness: 0.2 }));
    m.add(new THREE.Mesh(this._caseH, new THREE.MeshStandardMaterial({ color: 0x8a8a90, metalness: 0.9, roughness: 0.3 })));
    m.castShadow = true; scene.add(m); return m;
  },
  addCase(p) { this.cases.push({ p, m: this.caseMesh() }); },
  dropCase(p) { const i = this.cases.findIndex(c => c.p === p); if (i >= 0) { const c = this.cases[i]; scene.remove(c.m); c.m.material.dispose(); this.cases.splice(i, 1); } },
  casesStep() {
    for (let i = this.cases.length - 1; i >= 0; i--) {
      const c = this.cases[i], p = c.p;
      if (p.removed || p.dead) { scene.remove(c.m); this.cases.splice(i, 1); continue; }
      const fx = Math.sin(p.h), fz = Math.cos(p.h), rx = Math.cos(p.h), rz = -Math.sin(p.h), moving = Math.hypot(p.vx || 0, p.vz || 0) > 0.2 || p.speed > 0.2;
      c.m.position.set(p.x - rx * 0.32 - fx * (moving ? 0.42 : 0.1), p.y, p.z - rz * 0.32 - fz * (moving ? 0.42 : 0.1));
      c.m.rotation.set(0, p.h, 0); c.m.rotateX(moving ? -0.38 : 0);
    }
  },
  dropAll() {
    for (const s of this.staff) if (!s.p.removed) s.p.remove(); this.staff = [];
    for (const g of this.guests) if (!g.p.removed) g.p.remove(); this.guests = [];
    for (const c of this.cases) scene.remove(c.m); this.cases = [];
    if (this.svc && this.svc.p) { if (!this.svc.p.removed) this.svc.p.remove(); this.tray = this.svc.m; this.svc = null; }
  },
  blips() { return HT.blk ? [{ x: HT.places.front.x, z: HT.places.front.z + 4, glyph: 'H', color: '#f2a493', small: true, name: 'The Coral Crown', desc: 'A hotel on the beach: rooms with a balcony over the bay, the pool, The Coral Room bar.' }] : []; },
};
