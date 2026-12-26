// ============================================================
// Life at the Gilded Tide: when you're near, the room fills. Dealers at every table, cashiers in the cage, the
// bartenders in the round bar, security at the doors, a pianist on the stage, cocktail waitresses doing the
// rounds, and people playing: at the tables, at the slots, on the bar stools and in the lounge. The games are
// Casino's; this says where you play them: take a stool at a slot machine or a blackjack table, step up to a
// roulette wheel or a window of the cage, order a drink at the bar, sit down in the lounge.
// ============================================================
const ResortLife = {
  pop: false, people: [], walkers: [], route: null,
  look: {
    dealer: () => ({ shirt: '#f2f0ea', jacket: true, jacketCol: '#141416', pants: '#141416', shoe: 'dress', shoes: '#141414', hat: false, glasses: false, carry: null, phone: false, backpack: false, wealth: 1 }),
    cashier: () => ({ shirt: '#f2f0ea', jacket: true, jacketCol: '#3a0e1a', pants: '#141416', hat: false, carry: null, phone: false, backpack: false, wealth: 1 }),
    barman: () => ({ shirt: '#f2f0ea', jacket: false, collar: true, neck: 3.08, topKind: 1, pants: '#141414', hat: false, carry: null, phone: false, backpack: false, wealth: 1 }),
    guard: () => ({ jacket: true, jacketCol: '#101114', shirt: '#101114', pants: '#101114', glasses: true, shoe: 'dress', shoes: '#141414', hat: false, carry: null, phone: false, backpack: false, wealth: 1 }),
    pianist: () => ({ shirt: '#f2f0ea', jacket: true, jacketCol: '#141416', pants: '#141416', shoe: 'dress', shoes: '#141414', hat: false, glasses: Math.random() < 0.4, carry: null, phone: false, backpack: false, wealth: 2 }),
    waitress: () => ({ fem: true, dress: true, skirt: 'mini', shirt: '#141416', topKind: 3, sleeve: -0.12, neck: 1.35, hemY: 0.9, pantLen: -1, jacket: false, shoe: 'flat', hat: false, glasses: false, carry: null, phone: false, backpack: false, wealth: 1 }),
    // the guests: dressed up for it
    guest: () => {
      const R = Math.random, fem = R() < 0.5;
      const look = { fem, wealth: 2, hat: false, glasses: R() < 0.15, shorts: false, carry: null, phone: false, backpack: false };
      if (fem) Object.assign(look, R() < 0.6
        ? { dress: true, skirt: pick(['knee', 'midi', 'mini']), shirt: pick(['#141416', '#7a1a2a', '#1f3a6a', '#e8e2d6', '#c8a050', '#2a5a4a']), topKind: 3, sleeve: -0.12, pantLen: -1, hemY: 0.9, jacket: false, shoe: 'flat' }
        : { shirt: pick(['#f2efe6', '#141416', '#5a1a24']), pants: pick(['#141414', '#23262c']), jacket: R() < 0.4, jacketCol: '#141416' });
      else Object.assign(look, { jacket: R() < 0.7, jacketCol: pick(['#141416', '#23262c', '#1d2c4a', '#3a2a20']), shirt: pick(['#f2f0ea', '#e8e2d6', '#141416', '#3a4a6a']), collar: true, neck: 3.08, topKind: 1, pants: pick(['#16171a', '#23304a', '#2a2a2e']), bottomKind: 0, shoe: 'dress', shoes: '#141414' });
      return look;
    },
  },
  // ---------- the people ----------
  // o: staff (their job), sit (on a seat: sitY, the floor under it; pose, 'stool' for a high seat), gest (talking
  // with the hands), stance, speed
  spawn(x, z, h, look, o = {}) {
    if (Humans.free.length < 10) return null;
    const p = Peds.spawnAt(x, z, { h, look: fillLook(look), state: o.sit ? 'sit' : 'stand', tag: 'casino' });
    p.timer = 1e9; p.speed = o.speed || 0; p.curious = true; p.resort = true; p.wantH = h; p.standH = h;
    p.anim.stance = o.stance || null;
    if (o.staff) p.staff = o.staff;
    if (o.sit) { p.bench = { s: { alive: true, sitters: 1 }, x, z, h }; p.anim.benchW = 1; if (o.sitY !== undefined) p.sitY = o.sitY; if (o.pose) p.anim.seatPose = POSES[o.pose]; }
    if (o.gest) p.busyGest = o.gest;
    this.people.push(p);
    return p;
  },
  populate() {
    this.pop = true;
    const R = Math.random, RS = RES, Bb = RS.bar, night = Time.hour > 19 || Time.hour < 3;
    const busy = night ? 1 : Time.hour > 12 ? 0.75 : 0.5;
    // the staff: a dealer at every table, two cashiers, two bartenders, security, the pianist
    for (const [x, z] of RS.bj) this.spawn(x, z - 0.5, 0, this.look.dealer(), { staff: 'dealer', gest: 0.35 });
    for (const [x, z] of RS.rl) this.spawn(x + 1.1, z - 0.95, 0, this.look.dealer(), { staff: 'dealer', gest: 0.25 });
    for (const s of Resort.cageSpots) this.spawn(s.x, RS.cage.z1 - 0.75, 0, this.look.cashier(), { staff: 'cashier' });
    for (const a of [0.9, 3.9]) this.spawn(Bb.x + Math.sin(a) * 2.1, Bb.z + Math.cos(a) * 2.1, a, this.look.barman(), { staff: 'bartender', gest: 0.25 });
    for (const [x, z, h] of [[511.2, 929.8, Math.PI * 0.85], [528.8, 929.8, -Math.PI * 0.85], [530.4, 899.2, Math.PI * 0.6]]) this.spawn(x, z, h, this.look.guard(), { staff: 'guard', stance: 'behind' });
    // out front: the doorman by the red carpet, and the valet's line of cars under the canopy
    this.spawn(522.6, 934.2, 0, { shirt: '#f2f0ea', jacket: true, jacketCol: '#7a1424', pants: '#141416', shoe: 'dress', shoes: '#141414', hat: false, carry: null, phone: false, backpack: false, wealth: 1 }, { staff: 'doorman', stance: 'behind' });
    this.cars = [];
    for (const [type, x, col] of [['ssedan', 506.0, '#141416'], ['coupe', 513.6, '#e8e6e0'], ['super', 526.4, '#7a1424']]) {
      const T = VTYPES[type], h = Math.PI / 2, z = 939.4;
      let free = true;
      for (const o of Vehicles.list) if (!o.removed && d2(o.cx, o.cz, x, z) < 4 * 4) { free = false; break; }
      if (!free || d2(Player.x, Player.z, x, z) < 30 * 30) continue;
      const v = Vehicles.spawn(type, x - Math.sin(h) * T.mo, z - Math.cos(h) * T.mo, h, { parked: true, color: col });
      v.resortCar = true; this.cars.push(v);
    }
    const pi = Resort.piano;
    if (pi) { const p = this.spawn(pi.x, pi.z, Math.PI, this.look.pianist(), { staff: 'pianist', sit: true, sitY: pi.y }); if (p) p.keys = 0.6; }
    // the guests: at the blackjack tables, round the wheels, at the slots, at the bar and in the lounge
    for (const s of this.seatsOf('bj')) if (R() < 0.55 * busy) this.spawn(s.x, s.z, s.h, this.look.guest(), { sit: true, sitY: s.y, pose: 'stool', gest: 0.15 });
    for (const [x, z] of RS.rl) for (const lx of [-1.15, 0.8]) if (R() < 0.7 * busy) this.spawn(x + lx, z + 1.0, Math.PI, this.look.guest(), { gest: R() < 0.5 ? 0.3 : 0 });
    let n = 0;
    const slots = this.seatsOf('slot').sort(() => R() - 0.5);
    for (const s of slots) { if (n >= Math.round(9 * busy)) break; n++; this.spawn(s.x, s.z, s.h, this.look.guest(), { sit: true, sitY: s.y, pose: 'stool' }); }
    for (const s of this.seatsOf('stool')) if (R() < 0.35 * busy) this.spawn(s.x, s.z, s.h, this.look.guest(), { sit: true, sitY: s.y, pose: 'stool', gest: 0.3 });
    for (const s of this.seatsOf('chair')) if (R() < 0.35 * busy) this.spawn(s.x, s.z, s.h, this.look.guest(), { sit: true, sitY: s.y, gest: 0.35 });
    // a few on their feet: watching a table, talking by a column
    for (const [x, z, h] of [[519.6, 917.9, -2.4], [513.2, 911.6, 1.2], [530.6, 916.4, -1.6]]) if (R() < 0.6 * busy) this.spawn(x, z, h, this.look.guest(), { stance: pick(['pockets', null, 'folded']), gest: R() < 0.5 ? 0.35 : 0 });
    // the cocktail waitresses' rounds, down the aisles: the bar, the foyer, the pit, the slots and back (a third
    // number: stop there a while)
    this.route = [[534.4, 913.6, 1], [531.0, 913.6], [531.0, 926.6], [521.9, 926.6, 1], [521.9, 912.0, 1], [521.9, 899.8], [513.3, 899.8], [513.3, 910.3, 1], [505.9, 910.3, 1], [513.3, 910.3], [513.3, 926.6], [521.9, 926.6], [531.0, 926.6], [531.0, 913.6]];
    this.walkers = [];
    for (let k = 0; k < 2; k++) {
      const i = k * 7, [x, z] = this.route[i];
      const p = this.spawn(x, z, 0, this.look.waitress(), { staff: 'waitress', speed: 1.05 });
      if (p) this.walkers.push({ p, i, wait: rand(0, 4) });
    }
  },
  depopulate() {
    this.pop = false;
    for (const p of this.people) if (!p.removed) p.remove();
    this.people.length = 0; this.walkers = [];
    for (const v of this.cars || []) if (!v.removed && !v.isPlayer && !v.driver && !v.dead) v.remove();
    this.cars = [];
  },
  update(dt) {
    const d = Math.sqrt(d2(Player.x, Player.z, 520, 913));
    if (d < 450) Resort.update(Game.time);
    if (!this.pop && d < 95 && Police.heatLevel === 0) this.populate();
    else if (this.pop && d > 135) this.depopulate();
    // the piano (and the slot machines): in the room, and faintly out front by the doors
    const inside = inResort(Player.x, Player.z);
    Audio.loungeLevel = this.pop && this.people.some(p => p.keys && p.state === 'sit' && !p.dead && !p.removed) ? (inside ? 1 : d < 40 ? 0.25 : 0) : 0;
    if (!this.pop) return;
    this.people = this.people.filter(p => !p.removed);
    // the waitresses make their rounds: a pause at each stop, then on to the next
    for (const W of this.walkers) {
      const p = W.p;
      if (p.removed || p.dead || p.tag !== 'casino' || p.state === 'goto') continue;
      W.wait -= dt;
      if (W.wait > 0) continue;
      W.i = (W.i + 1) % this.route.length;
      const [x, z, stop] = this.route[W.i];
      p.state = 'goto'; p.target = { x, z, then: 'stand' }; p.speed = 1.05; p.standH = undefined; W.wait = stop ? rand(3, 8) : 0;
    }
  },
  // the floor staff, for Casino
  guard() { return this.people.find(p => p.staff === 'guard' && !p.dead && !p.removed && p.tag === 'casino') || null; },
  cashier() { return this.people.find(p => p.staff === 'cashier' && !p.dead && !p.removed) || null; },
  doorman() { return this.people.find(p => p.staff === 'doorman' && !p.dead && !p.removed && p.tag === 'casino') || null; },
  // ---------- the seats: stools at the slots and the blackjack tables, round the bar, chairs in the lounge ----------
  seats() {
    if (this._seats) return this._seats;
    const L = [], RS = RES, Bb = RS.bar, FY = RS.FY;
    // (y: where the floor would be for a bar stool's height; the slot and blackjack stools are 12 cm lower)
    for (const xc of RS.slotRows) for (const [z0, z1] of RS.slotRuns) for (let z = z0 + RS.slotStep / 2; z < z1; z += RS.slotStep) for (const sd of [-1, 1]) {
      L.push({ x: xc + sd * 1.5, z, h: sd < 0 ? Math.PI / 2 : -Math.PI / 2, y: FY + 0.66 - 0.78, pose: 'stool', kind: 'slot', row: xc });
    }
    for (const [x, z] of RS.bj) for (const a of [-1.0, -0.35, 0.35, 1.0]) L.push({ x: x + Math.sin(a) * 1.25, z: z + Math.cos(a) * 1.25, h: a + Math.PI, y: FY + 0.66 - 0.78, pose: 'stool', kind: 'bj', table: { x: x + Math.sin(a) * 0.72, z: z + Math.cos(a) * 0.72, y: FY + 0.81 } });
    for (const s of Resort.barStools) {
      const a = s.h - Math.PI, r = Bb.r1 - 0.12;
      L.push({ x: s.x, z: s.z, h: s.h, y: FY, pose: 'stool', kind: 'stool', bar: true, table: { x: Bb.x + Math.sin(a) * r, z: Bb.z + Math.cos(a) * r, y: FY + 1.15 } });
    }
    for (const s of Resort.lounge) L.push({ x: s.x, z: s.z, h: s.h, y: FY - 0.04, pose: 'bench', kind: 'chair' });
    return (this._seats = L);
  },
  seatsOf(kind) { return this.seats().filter(s => s.kind === kind); },
  // for sitting down anywhere (Seats.all): the lounge chairs (the stools come with a game or a drink)
  sitSeats() { return this.seatsOf('chair'); },
  // the nearest free seat of a kind
  freeSeat(kind, px, pz, r, row) {
    let best = null, bd = r * r;
    for (const s of this.seats()) {
      if (s.kind !== kind || (row !== undefined && s.row !== row)) continue;
      const dd = d2(s.x, s.z, px, pz);
      if (dd < bd && Seats.free(s)) { bd = dd; best = s; }
    }
    return best;
  },
  // ---------- where you play ----------
  spot() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot' || !inResort(P.x, P.z) || Casino.job || Casino.open || Acts.cur) return null;
    const RS = RES;
    // along a row of slot machines: the nearest free stool on your side
    for (const xc of RS.slotRows) for (const [z0, z1] of RS.slotRuns) for (const sd of [-1, 1]) {
      const fx = xc + sd * 1.5;
      if (Math.abs(P.x - fx) < 0.8 && P.z > z0 - 0.3 && P.z < z1 + 0.3) {
        const s = this.freeSeat('slot', P.x, P.z, 1.6, xc);
        return s ? { text: 'Play the slots', fn: () => Casino.openGame('slots', s) } : { text: 'Play the slots (standing)', fn: () => Casino.openGame('slots') };
      }
    }
    for (const [i, [x, z]] of RS.bj.entries()) if (d2(P.x, P.z, x, z + 0.6) < 2.1 * 2.1) {
      const s = this.freeSeat('bj', P.x, P.z, 2.2);
      // (V183: the fourth table deals Texas Hold'em)
      if (i === 3 && typeof Poker !== 'undefined') return { text: s ? 'Play Texas Hold\'em' : 'Play Texas Hold\'em (the stools are taken)', fn: () => Casino.openGame('poker', s) };
      return { text: s ? 'Play blackjack' : 'Play blackjack (the stools are taken)', fn: () => Casino.openGame('blackjack', s) };
    }
    for (const [x, z] of RS.rl) if (Math.abs(P.x - x) < 1.9 && P.z > z + 0.5 && P.z < z + 2.0) return { text: 'Play roulette', fn: () => this.toTable(x - 0.2, z + 1.05, Math.PI, () => Casino.openGame('roulette')) };
    for (const s of Resort.cageSpots) if (d2(P.x, P.z, s.x, s.z) < 1.4 * 1.4) return { text: 'Cashier: buy or cash in chips', fn: () => this.toTable(s.x, s.z, Math.PI, () => Casino.openGame('cashier')) };
    const Bb = RS.bar, db = Math.sqrt(d2(P.x, P.z, Bb.x, Bb.z));
    if (db > Bb.r1 + 0.1 && db < Bb.r1 + 1.8) return { text: 'Order a drink ($9)', fn: () => this.drink() };
    return null;
  },
  prompt(key) { const s = this.spot(); return s ? `${key('E')} ${s.text}` : null; },
  interact() {
    const s = this.spot();
    if (!s) return false;
    s.fn();
    return true;
  },
  // step up to it and face it before the game opens
  toTable(x, z, h, then) {
    const P = Player;
    if (pointFree(x, z, 0.3, P.y)) { P.x = x; P.z = z; }
    P.h = h;
    then();
  },
  // a drink at the round bar: on a free stool if there is one, standing at the counter if not
  drink() {
    if (Acts.cur || !payOr(9)) return;
    const P = Player;
    const s = this.freeSeat('stool', P.x, P.z, 4.5);
    const m = Math.random() < 0.5 ? MEALS.cocktail : MEALS.drink;
    const meal = Object.assign({}, m, { text: m === MEALS.cocktail ? 'Something gold with a cherry in it. Worth every cent of the $9.' : 'Cold, and it goes down easy.' });
    if (s) Meals.dine(s, meal, d2(s.x, s.z, P.x, P.z) > 2.2 * 2.2); else Meals.standEat(meal);
  },
};
