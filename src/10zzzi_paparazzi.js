// ============================================================
// V210: paparazzi work for The Daily Splash. On the phone (I), Vonnie at the Splash tips you off: who's out (a reality
// star, a pop singer, a ball player, a TV chef, a film star), roughly where (a circle on your map, at a place they'd
// be: leaving the Coral Crown, shopping, lunch out front of a restaurant, the marina, the beach, a club door at
// night) and what she wants (a clear shot of the face, the mystery date in the picture too, or something
// embarrassing). They're there with one or two bodyguards in dark suits, a date or an assistant, and a dark SUV
// at the curb. On the job the camera (L) is a long lens from your own eyes: W/S zoom. A shot counts if they're in
// the frame, close enough, in clear view and facing you; how good it is sets the price ($300 to $2,500). The
// bodyguards notice you close by, and the shutter (the flash at night): first a warning, then they come at you
// with their fists, and the star runs for the SUV, which pulls away. Chase it for a picture through the window.
// Send your best shot from the phone (once they've gone it goes on its own); it goes on your Flash too. Hurt or
// cuffed, the job's over and the pictures with it.
// ============================================================
const PAPS = {
  R: 55, give: 160, see: 50, near: 12, shotSeen: 16, flashSeen: 26, warnAt: 1, fightAt: 2.2, zoom: 6, minSize: 0.028,
  pay: [300, 2500], stay: [110, 160], cold: 420, hurt: 35, lost: 250,
};
// the people: all invented
const PAPS_STARS = [
  { name: 'Tiffani Vane', first: 'Tiffani', he: 'she', what: 'the reality star off "Sun & Sirens"',
    look: { fem: true, seed: 71001, wealth: 2, hair: '#e6d3a3', hairStyle: 'long', jacket: false, dress: true, skirt: 'mini', shirt: '#ff5fa2', topKind: 3, neck: 2.35, sleeve: -0.12, glasses: true, hat: false, carry: 'bag', bagCol: '#f2efe6', shoe: 'flat', shoes: '#f2efe6', makeup: 0.6, lips: '#b8505a', grime: 0, tat: null, phone: false, noPhone: true } },
  { name: 'Jaxon Rae', first: 'Jaxon', he: 'he', what: 'the pop singer',
    look: { fem: false, seed: 71002, wealth: 2, hair: '#e0dccf', hairStyle: 'quiff', jacket: true, jacketCol: '#141414', shirt: '#f2f0ea', pants: '#16171a', bottomKind: 0, glasses: true, hat: false, shoe: 'boot', shoes: '#141414', beard: false, beardAmt: 0.05, grime: 0, carry: null, phone: false, noPhone: true } },
  { name: 'Dre Kalani', first: 'Dre', he: 'he', what: 'the Cobalt Bay Breakers\' point guard',
    look: { fem: false, seed: 71003, wealth: 2, height: 1.12, build: 1.06, jacket: true, jacketCol: '#f2c12e', shirt: '#f2f0ea', pants: '#1d2c4a', bottomKind: 2, long: true, hat: 'cap', hatCol: '#1d2c4a', glasses: false, shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', grime: 0, carry: null, phone: false, noPhone: true } },
  { name: 'Bastien Morel', first: 'Bastien', he: 'he', what: 'the TV chef off "Morel\'s Kitchen Rescue"',
    look: { fem: false, seed: 71004, wealth: 2, age: 0.5, beard: true, hair: '#8f8a84', shirt: '#f2f0ea', collar: true, jacket: true, jacketCol: '#2a3a5a', pants: '#c9b896', glasses: false, hat: false, shoe: 'dress', shoes: '#5a3d24', build: 1.1, grime: 0, carry: null, phone: false, noPhone: true } },
  { name: 'Marisol Quint', first: 'Marisol', he: 'she', what: 'the film star',
    look: { fem: true, seed: 71005, wealth: 2, hair: '#1b1612', hairStyle: 'wavy', jacket: false, dress: true, skirt: 'midi', shirt: '#c0242c', topKind: 2, neck: 1.3, sleeve: -0.12, hat: 'sunhat', hatCol: '#2a2622', glasses: true, shoe: 'flat', shoes: '#141414', makeup: 0.55, lips: '#8a1f2a', grime: 0, tat: null, carry: null, phone: false, noPhone: true } },
];
const PAPS_WANTS = [
  { id: 'face', text: 'a clear shot of the face', short: 'the face, clear as day' },
  { id: 'date', text: 'the mystery date in the picture too', short: 'with the mystery date' },
  { id: 'oops', text: 'something embarrassing: wait for it', short: 'caught in the act' },
];
// the embarrassing moments: what happens, what they say
const PAPS_OOPS = [
  ['trips on the curb', 'Whoa! Who put that THERE?!'],
  ['spills a smoothie down the front', 'Ugh! Not the outfit!'],
  ['throws a tantrum', 'I said OAT milk! OAT!'],
  ['sneezes all over everyone', 'Ah... ah... AH-CHOO!'],
];
// the muscle: dark suits, dark glasses
const PAPS_GUARD = () => ({ fem: false, wealth: 2, jacket: true, jacketCol: '#121316', shirt: '#f2f2ee', pants: '#121316', glasses: true, hat: false, carry: null, phone: false, noPhone: true, shoe: 'dress', shoes: '#141414', height: 1.07, shape: [0.35, 0.5, 0.2], grime: 0 });
// what's open when (a close past 24 runs past midnight)
const PAPS_HOURS = { hotel: [8, 26], shop: [10, 19], lunch: [11.5, 15.5], marina: [9, 20], beach: [9.5, 18], club: [21, 27] };
const Paps = {
  job: null, lensOn: false, zoom: 2, help: '',
  S() { return Save.d.paps || (Save.d.paps = { sold: 0, earned: 0, top: 0, tips: 0 }); },
  busy() { return !!(Missions.active || Missions.job || (typeof Hopp !== 'undefined' && Hopp.on) || (typeof Repo !== 'undefined' && Repo.job) || (typeof Cabs !== 'undefined' && Cabs.ride)); },
  // ---------- the phone ----------
  phoneRow(D, P, opt) {
    const J = this.job;
    if (J) {
      if (J.best) opt({ text: `The Daily Splash: send your shot (+${fmtMoney(J.best.pay)})`, fn: () => { this.sell(false); D.closePhone(); } }, `${J.star.name} · ${J.best.note}`);
      opt({ text: 'The Daily Splash: drop this tip', fn: () => { this.end('drop'); D.closePhone(); } }, `${J.star.name} ${J.spot.where} · wants ${J.want.text}`);
      return;
    }
    const heat = Police.heatLevel > 0, busy = this.busy();
    opt({ text: 'The Daily Splash: chase a celebrity tip', fn: () => { this.start(); D.closePhone(); }, dis: heat || busy }, heat ? 'Not with the police after you' : busy ? 'You\'re busy' : `${this.S().sold} sold · $300 to $2,500 a picture`);
  },
  // ---------- where they turn up ----------
  open(id) { const [a, b] = PAPS_HOURS[id], h = Time.hour; return b <= 24 ? h >= a && h < b : h >= a || h < b - 24; },
  spots(id) {
    const out = [], add = (x, z, o, where) => { if (landAt(x, z)) out.push({ id, x, z, out: o, where }); };
    const title = s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    const front = (r, k) => { const o = r.face + Math.PI; return [r.out.x + Math.sin(o) * k, r.out.z + Math.cos(o) * k, o]; };
    const hr = Time.hour;
    if (id === 'hotel' && City.places.hotel) { const H = City.places.hotel, o = H.h + Math.PI; add(H.x + Math.sin(o) * 4, H.z + Math.cos(o) * 4, o, `leaving ${title(H.name || 'the hotel')}`); }
    if (id === 'marina' && City.places.marina) { const M = City.places.marina, o = M.h + Math.PI; add(M.x + Math.sin(o) * 3, M.z + Math.cos(o) * 3, o, `down at ${M.name || 'the marina'}`); }
    if (id === 'beach') for (const x of [230, 330, 560, 650]) add(x, BEACH_Z0 + 5, 0, 'on the beach at Sandline');
    if (id === 'shop' || id === 'lunch' || id === 'club') for (const r of Shops.list) {
      if (!r.out || !shopOpenAt(r.idx, hr)) continue;
      const lc = r.name.toLowerCase();
      if (id === 'shop' && (r.kind === 'clothes' || r.kind === 'jewelry') && r.wealth >= 1) { const [x, z, o] = front(r, 1); add(x, z, o, r.kind === 'jewelry' ? 'shopping at a jeweller\'s' : r.name === 'TAILOR' ? 'at the tailor\'s' : r.name === 'THRIFT' ? 'thrifting, of all things' : `shopping at a ${lc} boutique`); }
      else if (id === 'lunch' && (r.kind === 'restaurant' || r.kind === 'cafe') && r.wealth >= 2) { const [x, z, o] = front(r, 1.5); add(x, z, o, `at lunch outside a ${lc} spot`); }
      else if (id === 'club' && (r.kind === 'club' || r.name === 'LOUNGE')) { const [x, z, o] = front(r, 1.2); add(x, z, o, r.kind === 'club' ? 'at a nightclub door' : 'outside a lounge'); }
    }
    return out;
  },
  start(o = {}) {
    if (this.job || this.busy()) return false;
    const P = Player, px = P.vehicle ? P.vehicle.x : P.x, pz = P.vehicle ? P.vehicle.z : P.z;
    const ids = o.scene ? [o.scene] : Object.keys(PAPS_HOURS).filter(id => this.open(id));
    const by = {};
    for (const id of ids) for (const s of this.spots(id)) { const d = Math.hypot(s.x - px, s.z - pz); if (o.any || (d > 220 && d < 1100)) (by[id] = by[id] || []).push(s); }
    const have = Object.keys(by);
    if (!have.length) { HUD.toast('The Daily Splash: "Nobody worth a picture out right now. Try me later."'); return false; }
    // (a kind of place first, then one of them: the shops don't crowd out the hotel)
    const spot = pick(by[pick(have)]);
    const star = o.star !== undefined ? PAPS_STARS[o.star] : pick(PAPS_STARS);
    const want = PAPS_WANTS.find(w => w.id === o.want) || pick(PAPS_WANTS);
    const a = rand(0, TAU), r = rand(0, PAPS.R * 0.6);
    const J = this.job = { spot, star, want, look: fillLook(star.look), ax: spot.x + Math.cos(a) * r, az: spot.z + Math.sin(a) * r, t: 0, built: false, seen: false, stage: 'find', alert: 0, warned: false, fight: false, best: null, last: null, shots: 0, oops: 0, g: [] };
    Game.waypoint = { x: J.ax, z: J.az, name: 'Splash tip: search here', paps: true };
    this.S().tips++;
    HUD.say('Vonnie (The Daily Splash)', `${star.name}, ${star.what}, is out ${spot.where}, round ${districtName(J.ax, J.az) || 'town'}. I want ${want.text}. Mind the muscle: they hate cameras.`, 7);
    HUD.hint('paps', 'On a Splash job your camera (L) is a long lens: W/S to zoom. Closer pays more, but the bodyguards notice you, and the shutter.');
    return true;
  },
  area() { const J = this.job; return J && !J.seen ? { x: J.ax, z: J.az, r: PAPS.R } : null; },
  // (V210) the search circle on the minimap (11_hud.js)
  drawMini(g, px, pz, zoom) {
    const A = this.area(); if (!A) return;
    g.beginPath(); g.arc(A.x - px, A.z - pz, A.r, 0, TAU);
    g.fillStyle = 'rgba(255,95,162,0.08)'; g.fill();
    g.lineWidth = 2 / zoom; g.strokeStyle = 'rgba(255,95,162,0.75)'; g.setLineDash([6 / zoom, 5 / zoom]); g.stroke(); g.setLineDash([]);
  },
  // ---------- the scene: the star, the company, the muscle, the car ----------
  build() {
    const J = this.job, s = J.spot, o = s.out, fx = Math.sin(o), fz = Math.cos(o), rx = Math.cos(o), rz = -Math.sin(o);
    // (a step back toward the middle if the spot's in a wall)
    const at = (dx, dz) => { let x = s.x + dx, z = s.z + dz; for (let k = 0; k < 3 && !pointFree(x, z, 0.35); k++) { x = (x + s.x) / 2; z = (z + s.z) / 2; } return [x, z]; };
    const c = J.c = Peds.spawnAt(s.x, s.z, { look: J.look, tag: 'paps', noMind: true, state: 'stand', h: o });
    c.standH = o; c.maxHp = c.hp = 80; c.timer = 1e9;
    const date = J.want.id === 'date' || Math.random() < 0.5;
    J.dateK = date;
    const dl = date ? { wealth: 2, glasses: true, hat: Math.random() < 0.6 ? 'cap' : false, hatCol: '#16171a', carry: null, phone: false, noPhone: true, grime: 0, fem: J.look.fem ? Math.random() < 0.3 : Math.random() < 0.7 }
      : { wealth: 1, carry: 'cup', phone: false, noPhone: true, glasses: false, hat: false, grime: 0, jacket: false, shirt: '#16171a', pants: '#2a2b30' };
    const [dx, dz] = at(rx * 1.1, rz * 1.1);
    const d = J.d = Peds.spawnAt(dx, dz, { look: dl, tag: 'paps', noMind: true, state: 'stand', h: Math.atan2(s.x - dx, s.z - dz) });
    d.standH = d.h; d.timer = 1e9;
    // one or two bodyguards: between the star and the street, and behind
    const posts = [[fx * 1.8 - rx * 1.3, fz * 1.8 - rz * 1.3], [-fx * 1.0 + rx * 2.0, -fz * 1.0 + rz * 2.0]].slice(0, Math.random() < 0.3 ? 1 : 2);
    for (const [ox, oz] of posts) {
      const [x, z] = at(ox, oz);
      const g = Peds.spawnAt(x, z, { look: PAPS_GUARD(), tag: 'paps', noMind: true, state: 'guard', h: o });
      g.maxHp = g.hp = 150; g.tough = true; g.post = { x, z }; g.wantH = o;
      J.g.push(g);
    }
    this.suv();
    J.built = true; J.stage = 'scene'; J.stayT = rand(PAPS.stay[0], PAPS.stay[1]); J.faceT = 0; J.faceH = o; J.oopsT = rand(7, 12);
  },
  // the dark SUV at the nearest curb, its driver at the wheel
  suv() {
    const J = this.job, s = J.spot;
    let best = null, bd = 1e9;
    for (const sp of Parking.near(s.x, s.z, 60)) {
      // (a space's car can be the street's 'skip' mark: left empty a while)
      const o = typeof sp.car === 'object' ? sp.car : null;
      if (sp.kind !== 'curb' || sp.tag || (o && (o.isPlayer || o.missionCar || o.staffCar))) continue;
      const d = Math.hypot(sp.x - s.x, sp.z - s.z);
      if (d < bd) { bd = d; best = sp; }
    }
    const T = VTYPES.suv;
    let x, z, h;
    if (best) {
      if (best.car && typeof best.car === 'object' && !best.car.removed) { best.car.parkedSpot = null; best.car.remove(); }
      h = best.h; x = best.x - Math.sin(h) * T.mo; z = best.z - Math.cos(h) * T.mo;
    } else {
      // (no curb space: pulled up at the side of the road)
      const st = Emergency.stopPoint(s.x, s.z); if (!st) return;
      const ns = st.A[0] === st.B[0], side = Math.sign((ns ? s.x - st.x : s.z - st.z)) || 1;
      if (ns) { x = st.x + side * (HR - 1.4); z = st.z; h = side < 0 ? 0 : Math.PI; } else { x = st.x; z = st.z + side * (HR - 1.4); h = side > 0 ? Math.PI / 2 : -Math.PI / 2; }
    }
    for (const q of [...Vehicles.list]) if (!q.isPlayer && !q.missionCar && !q.staffCar && d2(q.x, q.z, x, z) < 6 * 6) { if (q.parkedSpot) q.parkedSpot.car = null; q.remove(); }
    const v = J.suv = Vehicles.spawn('suv', x, z, h, { parked: true, color: '#14161a' });
    v.missionCar = true; v.paps = true; v.driver = 'npc'; v.drvLook = fillLook(PAPS_GUARD()); v.hideDriver = false; v.alarm = false; v.parked = true; v.traffic = false; v.ai = null; v.counted = true;
    if (best) { best.car = v; J.curb = best; }
  },
  // where they get in: the back door on the curb side
  door(v) { return v.local(-(v.t.Wd / 2 + 0.7), -0.7); },
  usable(v) { return !!v && !v.removed && !v.dead && !v.isPlayer && v.health > 250; },
  update(dt) {
    if (this.lensOn && !Photo.on) this.lensOff();
    const J = this.job;
    if (!J) return;
    J.t += dt;
    if (Missions.active) { this.end('quiet'); return; }
    if (Game.over) { this.end('down'); return; }
    const P = Player, pv = P.vehicle, px = pv ? pv.x : P.x, pz = pv ? pv.z : P.z;
    if (!J.built) {
      if (d2(px, pz, J.spot.x, J.spot.z) < PAPS.give * PAPS.give) this.build();
      else if (J.t > PAPS.cold) { this.end('cold'); return; }
      if (!J.built) return;
    }
    const c = J.c;
    if (J.fight && P.health < PAPS.hurt) { this.end('hurt'); return; }
    if (c && c.dead) { this.end('dead'); return; }
    if (J.oops > 0) J.oops -= dt;
    // spotted them
    if (!J.seen && c && !c.removed && d2(px, pz, c.x, c.z) < PAPS.see * PAPS.see && lineOfSight(px, pz, c.x, c.z)) {
      J.seen = true;
      if (Game.waypoint && Game.waypoint.paps) Game.waypoint = null;
      HUD.toast(`That's ${J.star.name}. Vonnie wants ${J.want.text}`);
    }
    // a hand on the star or the muscle: that's it
    if (!J.fight && J.stage !== 'away' && [c, ...J.g].some(p => p && !p.removed && p.hp < p.maxHp - 0.01)) this.attack();
    if (J.stage === 'scene' || J.stage === 'leave') this.notice(dt);
    this.guards(dt);
    if (J.stage === 'scene') this.scene(dt);
    else if (J.stage === 'leave') this.boarding(dt);
    else if (J.stage === 'away') this.away(dt, px, pz);
  },
  // the star, holding court: turning between the date, the street and the window; turned away from you once
  // they know you're there, with a look over the shoulder now and then
  scene(dt) {
    const J = this.job, c = J.c, d = J.d, P = Player;
    if (!c || c.removed) { this.end('gone'); return; }
    if ((J.stayT -= dt) <= 0) { this.leave(false); return; }
    if ((J.faceT -= dt) <= 0) {
      const o = J.spot.out;
      if (J.warned) { J.glance = !J.glance && Math.random() < 0.4; J.faceT = J.glance ? 1.4 : rand(3, 5); }
      else {
        const r = Math.random(), mode = r < 0.45 ? 'out' : r < 0.75 && d && !d.removed ? 'date' : 'in';
        J.faceT = rand(3, 6);
        J.faceH = mode === 'out' ? o + rand(-0.6, 0.6) : mode === 'in' ? o + Math.PI + rand(-0.5, 0.5) : Math.atan2(d.x - c.x, d.z - c.z);
        c.anim.talk = mode === 'date';
      }
    }
    let h = J.faceH;
    if (J.warned) { const away = Math.atan2(c.x - P.x, c.z - P.z); h = J.glance ? away + Math.PI : away; }
    if (J.oops > 0) h = J.oopsH;
    c.standH = h;
    if (d && !d.removed && d.state === 'stand') d.standH = Math.atan2(c.x - d.x, c.z - d.z);
    if (J.want.id === 'oops' && !J.warned && (J.oopsT -= dt) <= 0) this.oops();
  },
  // something for the Splash: a stumble, a spill, a tantrum
  oops() {
    const J = this.job, c = J.c;
    J.oopsT = rand(11, 18);
    if (!c || c.removed || c.rag) return;
    const w = pick(PAPS_OOPS);
    J.oops = 3.5; J.oopsTxt = w[0]; J.oopsH = J.spot.out + rand(-0.4, 0.4);
    c.standH = J.oopsH; c.anim.jolt(-5, 2, 1, 4, 2, 0);
    Brain.bark(c, w[1], 2.6, 'angry');
  },
  // how much they've noticed you: close by, in sight, on foot (or idling in a car right by them)
  notice(dt) {
    const J = this.job, c = J.c, P = Player, pv = P.vehicle;
    if (!c || c.removed || J.fight) return;
    const x = pv ? pv.x : P.x, z = pv ? pv.z : P.z, d = Math.hypot(x - c.x, z - c.z);
    let rate = 0;
    if (d < PAPS.near && (!pv || pv.speed < 4) && lineOfSight(x, z, c.x, c.z)) rate = (PAPS.near - d) / PAPS.near * 1.2 * (pv ? 0.5 : 1);
    J.alert = rate > 0 ? J.alert + rate * dt : Math.max(J.warned ? PAPS.warnAt : 0, J.alert - dt * 0.08);
    // (right up against them)
    if (!pv && d < 2.2) J.alert = Math.max(J.alert, J.warned ? PAPS.fightAt : PAPS.warnAt);
    if (!J.warned && J.alert >= PAPS.warnAt) this.warn();
    else if (J.warned && J.alert >= PAPS.fightAt) this.attack();
  },
  warn() {
    const J = this.job; if (J.warned) return;
    J.warned = true; J.faceT = 0; J.alert = Math.max(J.alert, PAPS.warnAt);
    const g = J.g.find(q => !q.removed && !q.dead) || J.c;
    Brain.bark(g, pick(['No photos!', 'No pictures. Back off.', 'Camera down, pal.', 'Not today. Move along.']), 2.4, 'angry');
    if (J.c && !J.c.removed) J.c.annoyT = 2.5;
    HUD.toast('The bodyguards have seen you: keep at it and they\'ll come at you');
  },
  // the muscle comes at you (fists only), and the star runs for the car
  attack() {
    const J = this.job; if (!J || J.fight) return;
    J.fight = true; J.warned = true;
    for (const g of J.g) if (!g.removed && !g.dead) { g.fairGame = true; g.tough = true; if (!g.rag) { g.state = 'fight'; g.aggro = 30; } }
    const g0 = J.g.find(q => !q.removed && !q.dead);
    if (g0) Brain.bark(g0, pick(['I warned you!', 'That\'s it. Phone. Now.', 'You want a picture? Smile.']), 2.4, 'angry');
    HUD.toast(`The bodyguards are coming for you, and ${J.star.first}'s making for the SUV`);
    if (J.stage === 'scene') this.leave(true);
    else J.hurry = true;
  },
  // the bodyguards: at their posts, one stepping in between once they've seen you, with the star when they go,
  // and in a fight while you're close and on foot (they hold their ground when you're off or in a car)
  guards(dt) {
    const J = this.job, P = Player, pv = P.vehicle, c = J.c;
    for (const g of J.g) {
      if (g.removed || g.dead || g.rag || g.state === 'fly' || g.state === 'down' || g.state === 'getup') continue;
      const dP = Math.hypot(P.x - g.x, P.z - g.z);
      if (J.fight) {
        if (!pv && dP < 30 && !Game.over) { if (g.state !== 'fight') g.state = 'fight'; g.aggro = Math.max(g.aggro, 10); }
        else { if (g.state === 'fight' || g.state === 'flee') { g.state = 'guard'; g.aggro = 0; } g.wantH = Math.atan2(P.x - g.x, P.z - g.z); }
        continue;
      }
      if (g.state !== 'guard') g.state = 'guard';
      let tx = g.post.x, tz = g.post.z, sp = 1.6;
      if (J.stage === 'leave' && J.suv && !J.suv.removed) { const [ex, ez] = this.door(J.suv); tx = ex; tz = ez; sp = 2.2; }
      else if (J.warned && g === J.g[0] && c && !c.removed && !pv) {
        const ux = P.x - c.x, uz = P.z - c.z, ul = Math.hypot(ux, uz) || 1;
        tx = c.x + ux / ul * 2.2; tz = c.z + uz / ul * 2.2; sp = 3;
      }
      const dx = tx - g.x, dz = tz - g.z, dd = Math.hypot(dx, dz);
      if (dd > 0.2) { const k = Math.min(dd, sp * dt); g.x += dx / dd * k; g.z += dz / dd * k; g.wantH = Math.atan2(dx, dz); }
      else g.wantH = dP < 16 ? Math.atan2(P.x - g.x, P.z - g.z) : J.spot.out;
      // (with the star in the car, the guards get in too)
      if (J.stage === 'leave' && J.inCar && dd < 1.4) g.remove();
    }
  },
  // to the car: the star and the date (and, calmly, the muscle); running if it's you they're getting away from
  leave(hurry) {
    const J = this.job;
    J.stage = 'leave'; J.hurry = hurry; J.leaveT = 0;
    if (!this.usable(J.suv)) { this.onFoot(); return; }
    const [x, z] = this.door(J.suv);
    for (const p of [J.c, J.d]) if (p && !p.removed && !p.rag) { p.state = 'goto'; p.target = { x, z, run: hurry, then: 'stand' }; }
    if (hurry && J.c) Brain.bark(J.c, pick(['Get me out of here!', 'Not my good side! GO!', 'Is he still there? Drive!']), 2.2, 'alarm');
  },
  boarding(dt) {
    const J = this.job, v = J.suv;
    J.leaveT += dt;
    if (!this.usable(v)) { this.onFoot(); return; }
    const [x, z] = this.door(v);
    for (const p of [J.c, J.d]) {
      if (!p || p.removed || p.dead) continue;
      if (Math.hypot(p.x - x, p.z - z) < 1.3 || J.leaveT > 25) { if (p === J.c) { v.setPassenger(p.look); J.inCar = true; J.inT = 0; } p.remove(); continue; }
      if (!p.rag && p.state !== 'goto' && p.state !== 'fly' && p.state !== 'down' && p.state !== 'getup') { p.state = 'goto'; p.target = { x, z, run: J.hurry, then: 'stand' }; }
    }
    if (J.c && J.c.dead) return;
    if (J.inCar) {
      J.inT += dt;
      const aboard = (J.d ? J.d.removed : true) && (J.hurry || J.g.every(g => g.removed || g.dead || g.rag));
      if ((aboard && J.inT > 0.8) || J.inT > (J.hurry ? 2 : 12)) this.drive();
    }
  },
  // off they go, somewhere across town
  drive() {
    const J = this.job, v = J.suv;
    J.stage = 'away'; J.awayT = 0; J.farT = 0;
    for (const g of J.g) if (!g.removed && !J.fight) g.remove();
    if (J.curb && J.curb.car === v) J.curb.car = null;
    this.sendOff(v, J.hurry ? 17 : 12);
    HUD.toast(J.hurry ? `${J.star.first}'s SUV is pulling away: chase it for a shot through the window` : `${J.star.first}'s leaving in the SUV`);
  },
  sendOff(v, cruise) {
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    let route = null;
    for (let k = 0; k < 8 && !route; k++) {
      const a = rand(0, TAU), dist = rand(600, 950), dn = nearestNode(v.cx + Math.cos(a) * dist, v.cz + Math.sin(a) * dist);
      if (!dn) continue;
      // (from the road it's on, the way it's facing)
      const st = Emergency.stopPoint(v.cx, v.cz);
      if (st) {
        const aA = (st.A[0] * P - v.cx) * fx + (st.A[1] * P - v.cz) * fz, ahead = aA > 0 ? st.A : st.B, behind = aA > 0 ? st.B : st.A;
        const r = gridRoute(ahead, dn); if (r && r.length >= 2) route = [behind].concat(r);
      }
      if (!route) { const r = gridRoute(nearestNode(v.cx + fx * 14, v.cz + fz * 14), dn); if (r && r.length >= 2) route = r; }
    }
    if (!route) return false;
    Traffic.makeRouteAI(v, route, cruise, v.drvLook);
    v.driver = 'npc'; v.parked = false; v.asleep = false; v.handbrake = false;
    return true;
  },
  // the car's no good to them: they run for it on foot
  onFoot() {
    const J = this.job, P = Player;
    J.stage = 'away'; J.onFoot = true; J.awayT = 0; J.farT = 0;
    for (const p of [J.c, J.d]) if (p && !p.removed && !p.rag && !p.dead) { p.state = 'flee'; p.timer = 20; p.flee.x = P.x; p.flee.z = P.z; }
    HUD.toast(`${J.star.first}'s running for it on foot`);
  },
  away(dt, px, pz) {
    const J = this.job, v = J.suv;
    J.awayT += dt;
    if (J.onFoot) {
      const c = J.c, gone = !c || c.removed || c.dead || d2(c.x, c.z, px, pz) > 120 * 120 || J.awayT > 30;
      if (gone) this.finish();
      return;
    }
    const gone = !v || v.removed || v.dead || v.isPlayer || (v.ai && v.ai.arrived);
    J.farT = v && d2(v.x, v.z, px, pz) > PAPS.lost * PAPS.lost ? J.farT + dt : 0;
    if (gone || J.farT > 4 || J.awayT > 150) this.finish();
  },
  // gone: the best shot goes to the Splash on its own, or there's nothing to send
  finish() { if (!this.sell(true)) this.end('gone'); },
  // ---------- the long lens (Photo.update, 10zt5_feed.js) ----------
  // On a job, the phone's camera is held up at your eyes (out of the window in a car) and zooms: W/S, up to 6x.
  // The aim slows down as it zooms in.
  lens(ph, dt) {
    const J = this.job;
    if (!J || ph.selfie) { if (this.lensOn) this.lensOff(); return; }
    const P = Player, v = P.vehicle, I = Input, k = I.keys;
    if (!this.lensOn) { this.lensOn = true; this.zoom = 2; this.help = ''; }
    if (!ph.shot) {
      // (Photo.update has turned it at the usual rate: take back the part the zoom slows)
      const sl = 1 - 1 / this.zoom;
      ph.yaw += I.mdx * 0.0035 * sl; ph.pitch -= I.mdy * 0.0025 * sl;
      if (k.has('KeyA') || k.has('ArrowLeft')) ph.yaw -= dt * 1.3 * sl;
      if (k.has('KeyD') || k.has('ArrowRight')) ph.yaw += dt * 1.3 * sl;
      if (k.has('KeyW') || k.has('ArrowUp')) this.zoom = Math.min(PAPS.zoom, this.zoom * Math.exp(dt * 1.4));
      if (k.has('KeyS') || k.has('ArrowDown')) this.zoom = Math.max(1, this.zoom * Math.exp(-dt * 1.4));
    }
    const yaw = ph.yaw, pit = clamp(ph.pitch - 0.12, -0.7, 1.1), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    let ex, ey, ez;
    if (v) { const r = v.t.Wd / 2 + 0.3; ex = v.cx + fx * r; ez = v.cz + fz * r; ey = v.y + 1.35; }
    else { ex = P.x + fx * 0.35; ez = P.z + fz * 0.35; ey = P.y + 1.62 * ((P.look && P.look.height) || 1); }
    camera.position.set(ex, ey, ez);
    camera.lookAt(ex + fx * Math.cos(pit), ey - Math.sin(pit), ez + fz * Math.cos(pit));
    const fov = (Save.d.settings.fov || 62) / this.zoom;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    camera.updateMatrixWorld();
    // what the lens sees, at the top of the screen
    const el = ph.el && !ph.shot && ph.el.querySelector('.phHelp');
    if (el) {
      const V = J.built ? this.judge(camera) : null;
      const t = `The Daily Splash · ${this.zoom.toFixed(1)}x (W/S zoom) · ${V ? (V.ok ? `${J.star.first}: that's a picture` : V.why) : 'find them first'}`;
      if (t !== this.help) { this.help = t; el.textContent = t; }
    }
  },
  lensOff() {
    this.lensOn = false;
    const fov = Save.d.settings.fov || 62;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
  },
  // where the star's face is, and which way it's turned: on foot, or through the SUV's curb-side window
  face() {
    const J = this.job;
    if (J.inCar && J.stage === 'away' && !J.onFoot) {
      const v = J.suv; if (!v || v.removed) return null;
      const r = v.pax;
      let x, y, z;
      if (r && r.rig && r.rig.pts) { x = r.rig.pts[0]; y = r.rig.pts[1]; z = r.rig.pts[2]; }
      else { [x, z] = v.local(-0.42, -0.2); y = v.y + 1.2; }
      // (looking ahead and out of the curb-side window: alongside or ahead of the car, not from behind)
      return { x, y, z, h: v.h - 0.6, car: true };
    }
    const c = J.c; if (!c || c.removed || c.dead) return null;
    return { x: c.x, y: c.y + 1.6 * (c.rig ? c.rig.S : 1), z: c.z, h: c.h, p: c };
  },
  // somebody standing in the line of the shot
  blocker(C, T) {
    const J = this.job, sx = T.x - C.x, sz = T.z - C.z, L2 = sx * sx + sz * sz || 1;
    for (const q of [J.d, ...J.g]) {
      if (!q || q.removed || q === T.p) continue;
      const t = ((q.x - C.x) * sx + (q.z - C.z) * sz) / L2;
      if (t < 0.02 || t > 0.97) continue;
      const lat = Math.hypot(q.x - (C.x + sx * t), q.z - (C.z + sz * t)), y = C.y + (T.y - C.y) * t, S = q.rig ? q.rig.S : 1;
      if (lat < 0.32 && y > q.y + 0.1 && y < q.y + 1.8 * S) return q === J.d ? (J.dateK ? 'the date\'s' : 'the assistant\'s') : 'a bodyguard\'s';
    }
    return null;
  },
  // in the frame, near enough, nothing in the way, facing you: and then how good it is, and what it's worth
  judge(cam) {
    const J = this.job;
    if (!J || !J.built) return null;
    const nm = J.star.first, T = this.face(), bad = why => ({ ok: false, why });
    if (!T) return bad(`${nm}'s not there to shoot`);
    cam.updateMatrixWorld();
    const C = cam.position, v3 = this._v || (this._v = new THREE.Vector3());
    v3.set(T.x, T.y, T.z).project(cam);
    const dx = T.x - C.x, dy = T.y - C.y, dz = T.z - C.z, d = Math.hypot(dx, dy, dz) || 0.01, hd = Math.hypot(dx, dz) || 0.01;
    const size = 0.24 / (2 * d * Math.tan(cam.fov * Math.PI / 360)), dot = -(Math.sin(T.h) * dx + Math.cos(T.h) * dz) / hd;
    if (!(v3.z > -1 && v3.z < 1 && Math.abs(v3.x) < 0.92 && Math.abs(v3.y) < 0.9)) return bad(`${nm}'s not in the frame`);
    if (raycastStatic(C.x, C.y, C.z, T.x, T.y, T.z) < 0.97) return bad(`you can't see ${nm} from there`);
    const blk = this.blocker(C, T); if (blk) return bad(`${blk} in the way`);
    if (size < PAPS.minSize) return bad(`too far: ${nm}'s face is a smudge at ${Math.round(d)} m`);
    if (dot < 0.35) return bad(T.car ? `${nm}'s at the other window` : `${nm}'s facing away`);
    const zoom = this.lensOn ? this.zoom : 1;
    const sizeK = clamp((size - PAPS.minSize) / 0.09, 0, 1), faceK = clamp((dot - 0.35) / 0.5, 0, 1);
    const centerK = 1 - 0.3 * Math.max(Math.abs(v3.x), Math.abs(v3.y)), zoomK = 1 - 0.25 * (zoom - 1) / (PAPS.zoom - 1);
    const q = (0.25 + 0.75 * sizeK) * (0.55 + 0.45 * faceK) * centerK * zoomK * (Time.night > 0.6 ? 0.9 : 1) * (T.car ? 0.85 : 1);
    // what Vonnie asked for
    let met = true;
    if (J.want.id === 'date') met = !T.car && this.dateIn(cam, d);
    else if (J.want.id === 'oops') met = !T.car && J.oops > 0;
    const pay = Math.round(clamp(PAPS.pay[0] + (PAPS.pay[1] - PAPS.pay[0]) * q * (met ? 1 : 0.4), PAPS.pay[0], PAPS.pay[1]) / 10) * 10;
    const note = `${T.car ? 'through the window' : met ? J.want.short : 'not what Vonnie asked for'} · ${Math.round(d)} m · ${zoom.toFixed(1)}x`;
    return { ok: true, pay, q: +q.toFixed(3), d: +d.toFixed(1), zoom: +zoom.toFixed(2), met, window: !!T.car, note };
  },
  // the date in the picture too, in clear view
  dateIn(cam, d0) {
    const J = this.job, q = J.d;
    if (!J.dateK || !q || q.removed) return false;
    const C = cam.position, y = q.y + 1.6 * (q.rig ? q.rig.S : 1), v3 = this._v2 || (this._v2 = new THREE.Vector3());
    v3.set(q.x, y, q.z).project(cam);
    return v3.z > -1 && v3.z < 1 && Math.abs(v3.x) < 0.95 && Math.abs(v3.y) < 0.95 && Math.hypot(q.x - C.x, y - C.y, q.z - C.z) < d0 * 1.6 && raycastStatic(C.x, C.y, C.z, q.x, y, q.z) >= 0.97;
  },
  // ---------- a picture taken (Photo.take, 10zt5_feed.js) ----------
  onPhoto(ph) {
    const J = this.job, sh = ph.shot;
    if (!J || !sh || !J.built) return;
    const V = this.judge(camera); if (!V) return;
    J.last = V; J.shots++;
    if (V.ok) {
      sh.caption = `Spotted: ${J.star.name} ${J.spot.where}. You saw it here first #CobaltBay #DailySplash`;
      if (!J.best || V.pay > J.best.pay) J.best = { pay: V.pay, q: V.q, note: V.note, img: sh.img, caption: sh.caption, window: V.window };
    }
    this.heard();
    // (the verdict, on the picture)
    const el = ph.el && ph.el.querySelector('.phPrev');
    if (el) {
      const p = el.querySelector('p'); if (p) p.textContent = sh.caption;
      const dv = document.createElement('div'); dv.className = 'papV';
      dv.style.cssText = `margin:0 2px 10px;font-size:14px;font-weight:700;color:${V.ok ? '#7be093' : '#ff7a6b'}`;
      dv.textContent = V.ok ? `The Daily Splash would pay ${fmtMoney(V.pay)}: ${V.note}${J.best && J.best.pay > V.pay ? ` (your best: ${fmtMoney(J.best.pay)})` : ''}` : `No good to the Splash: ${V.why}`;
      el.insertBefore(dv, el.querySelector('.phBtns'));
    }
    HUD.toast(V.ok ? `The Daily Splash would pay ${fmtMoney(V.pay)} for that one` : `No good to the Splash: ${V.why}`);
  },
  // the shutter (and the flash after dark) close by: the bodyguards hear it
  heard() {
    const J = this.job;
    if (J.fight || (J.stage !== 'scene' && J.stage !== 'leave')) return;
    const C = camera.position, r = Time.night > 0.5 ? PAPS.flashSeen : PAPS.shotSeen;
    const by = [J.c, ...J.g].find(p => p && !p.removed && !p.dead && d2(p.x, p.z, C.x, C.z) < r * r && lineOfSight(p.x, p.z, C.x, C.z));
    if (!by) return;
    if (J.warned) { this.attack(); return; }
    J.alert = Math.max(J.alert + 1.1, PAPS.warnAt);
    this.warn();
  },
  // ---------- selling it ----------
  sell(auto) {
    const J = this.job, B = J && J.best;
    if (!B) return false;
    const S = this.S(), f = Feed.S().followers;
    Game.addCash(B.pay); S.sold++; S.earned += B.pay; S.top = Math.max(S.top || 0, B.pay);
    Feed.post({ mine: true, by: 'you', img: B.img, text: B.caption, target: Math.round((40 + 260 * B.q) * (1 + f / 90) * rand(0.85, 1.2)) });
    Audio.cash && Audio.cash();
    HUD.big(auto ? 'The Splash ran your picture' : 'Sold to The Daily Splash', `${J.star.name} · ${B.note} · +${fmtMoney(B.pay)}, and it's on your Flash`, 'good');
    Save.write();
    this.end('sold');
    return true;
  },
  end(how) {
    const J = this.job;
    if (!J) return;
    this.job = null;
    if (Game.waypoint && Game.waypoint.paps) Game.waypoint = null;
    // everyone back to their day
    for (const p of [J.c, J.d, ...J.g]) {
      if (!p || p.removed) continue;
      p.tag = null; p.aggro = 0; p.target = null;
      if (p.state === 'stand' || p.state === 'guard' || p.state === 'goto' || p.state === 'fight') { p.state = 'idle'; p.timer = rand(1, 3); }
    }
    const v = J.suv;
    if (v && !v.removed && !v.isPlayer) {
      if (J.curb && J.curb.car === v) J.curb.car = null;
      v.missionCar = false;
      if (!v.ai) this.sendOff(v, 12);
    }
    if (how === 'drop') HUD.toast('The Daily Splash: "Fine. I\'ll send someone hungrier."');
    else if (how === 'cold') HUD.toast('The Daily Splash: "Too slow: they\'ve gone. Next time."');
    else if (how === 'gone') HUD.big('Missed it', `${J.star.name} got away, and you've nothing Vonnie wants`, 'bad');
    else if (how === 'hurt') HUD.big('Job over', 'You got hurt: the bodyguards smashed your phone, pictures and all', 'bad');
    else if (how === 'dead') HUD.big('Job over', 'The Splash won\'t touch this one', 'bad');
  },
  blips() {
    const J = this.job; if (!J) return [];
    const col = '#ff5fa2';
    if (!J.seen) return [{ x: J.ax, z: J.az, glyph: '', color: col, target: true, name: 'Splash tip: search here', desc: `${J.star.name}, ${J.spot.where}` }];
    if (J.stage === 'away' && J.inCar && !J.onFoot) { const v = J.suv; return v && !v.removed ? [{ x: v.x, z: v.z, glyph: '', color: col, target: true, car: true, name: `${J.star.first}'s SUV`, desc: 'A shot through the window' }] : []; }
    const c = J.c;
    return c && !c.removed ? [{ x: c.x, z: c.z, glyph: '', color: col, target: true, name: J.star.name, desc: `Vonnie wants ${J.want.text}` }] : [];
  },
};
