// ============================================================
// The Meridian, run (02q_cinema.js has where everything is, 04u_cinema.js draws it). Six shows a day in the one
// auditorium, the three films turn and turn about. People come to them: a few buy their tickets at the box office,
// some get popcorn and a drink at the counter, they go past the usher, down the corridor and up the aisle steps to
// their row and sit; the lights go down, the curtain opens, the trailers, the film (the city itself, shot from
// the air and the street), the credits, the lights up and everyone out. You: a ticket at the box office (a show,
// your seat on it), the counter, past the usher, your seat; watch it with your popcorn, or skip it (two hours go
// by).
// ============================================================
// sitting in a theatre seat: back in it, the forearms along the armrests
POSES.cine = mkPose({ ground: 0, hipY: 0.5, bodyPitch: -0.24, sX: 0.04, nX: 0.16, lFl0: -1.3, lAb0: 0.1, lYw0: 0.05, kFl0: 1.36, fFl0: 0.14, lFl1: -1.24, lAb1: 0.08, lYw1: -0.05, kFl1: 1.28, fFl1: 0.18, aFl0: -0.4, aAb0: 0.3, aYw0: 0.12, eFl0: -1.15, aFl1: -0.4, aAb1: 0.3, aYw1: 0.12, eFl1: -1.15 });
const CINEMA_TALK = {
  booth: ['Enjoy the show!', 'There you go. Theatre\'s through the lobby.', 'Next, please.'],
  counter: ['What can I get you?', 'Butter on that?', 'Enjoy the movie.', 'Next!'],
  usher: ['Enjoy the show.', 'Down the hall, on your left.', 'Straight on through.', 'Enjoy.'],
  noTicket: ['Can I see your ticket?', 'Tickets at the box office out front.', 'Sorry, ticket holders only.'],
  early: ['Not seating yet for that one. Give it a while.', 'Too early: we seat half an hour before.'],
  wrongWay: ['That\'s the way out. In through the other side.', 'The way in\'s over here.'],
  before: ['Is this our row?', 'Excuse me, sorry.', 'I hope it\'s good.', 'Did you get butter?', 'Phones off.', 'I love this place.'],
  laugh: ['Ha!', 'Ha ha!', 'Ha!'],
  after: ['That was good.', 'The ending, though!', 'I need to see that again.', 'Long, but good.', 'I fell asleep.', 'Better than I thought.'],
};
const CINEMA_PRICE = { matinee: 10.5, evening: 14.75, popcorn: [6.5, 7.75, 8.75], drink: [5.25, 5.75, 6.25], candy: 4.75, hotdog: 6.0, nachos: 6.5, combo: 18.0 };
const CN_STAFF = (extra = {}) => fillLook(Object.assign({ shirt: '#7a141c', pants: '#18181c', collar: true, topKind: 1, jacket: false, shorts: false, skirt: null, dress: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }, extra));
const _cnv = new THREE.Vector3(), _cnv2 = new THREE.Vector3(), _cnq = new THREE.Quaternion();

const Cinema = {
  pats: [], staff: [], ticket: null, snacks: null, held: null, camAud: 0, tick: 0, prevPx: 0, prevPz: 0, marker: null, seatAct: null,
  center: { x: 760, z: 440 },
  svc(h = Time.hour) { return h < 5 ? h + 24 : h; },
  isOpen(h = Time.hour) { if (!CN.seats.length) return false; const s = this.svc(h); return s >= CN.open && s < CN.close; },
  // the service day (a show after midnight belongs to the day before)
  day() { return (Save.d.day || 0) - (Time.hour < 5 ? 1 : 0); },
  shows() {
    if (!this._shows) this._shows = CN_SHOWS.map(([t, f], i) => { const F = CN_FILMS[f]; return { i, t, f, F, end: CN_PH.feature + F.len, outEnd: CN_PH.feature + F.len + CN_PH.out }; });
    return this._shows;
  },
  // the show on now (or about to start, or just letting out); where two overlap, the later one
  showNow(h = Time.hour) {
    const s = this.svc(h); let cur = null;
    for (const S of this.shows()) {
      const m = (s - S.t) * 60;
      if (m < CN_PH.arrive || m >= S.outEnd) continue;
      // (two at once: the one still showing keeps the room till its lights come up)
      if (!cur || (s - cur.t) * 60 >= cur.end) cur = S;
    }
    return cur;
  },
  minute(S, h = Time.hour) { return (this.svc(h) - S.t) * 60; },
  phase(S, m) {
    if (!S || m < CN_PH.arrive) return 'idle';
    if (m < CN_PH.dim) return 'seating'; if (m < CN_PH.trailers) return 'dim'; if (m < CN_PH.feature) return 'trailers';
    if (m < S.end - CN_PH.credits) return 'feature'; if (m < S.end) return 'credits'; if (m < S.outEnd) return 'out';
    return 'idle';
  },
  rowName(r) { return 'ABCDEFGHIJ'[r]; },
  // what the map says: the next film and its time
  blipText() {
    const s = this.svc(), nx = this.shows().find(S => (s - S.t) * 60 < CN_PH.feature);
    return `Movies, eleven till half past two. ${nx ? `Next: ${nx.F.title} at ${cnClock(nx.t)}` : 'No more shows tonight'}`;
  },
  seatName(i) { const s = CN.seats[i]; return `Row ${this.rowName(s.r)}, seat ${s.b === 0 ? 14 - s.n : 15 + s.n}`; },
  // ---------- who comes to a show: more in the evening and at the weekend, in ones, twos and little groups ----------
  audience(S) { const d = this.day(), R = mulberry32(d * 31 + S.i * 7 + 3), wd = ((d % 7) + 7) % 7, wk = wd >= 4 ? 1.3 : 1; return Math.min(64, Math.round([14, 18, 24, 42, 48, 20][S.i] * wk * (0.8 + 0.4 * R()))); },
  seatIdx(r, b, n) { return (r * 2 + b) * 14 + n; },
  // the shows going on now: the one coming in, and the one still letting out
  liveShows() { const s = this.svc(), L = []; for (const S of this.shows()) { const m = (s - S.t) * 60; if (m >= CN_PH.arrive && m < S.outEnd + 4) L.push(S); } return L; },
  plan(S) {
    const key = this.day() + ':' + S.i, PL = this._plans || (this._plans = new Map());
    if (PL.has(key)) return PL.get(key);
    if (PL.size > 4) PL.delete(PL.keys().next().value);
    const R = mulberry32(this.day() * 977 + S.i * 131 + 7), want = this.audience(S), taken = new Set(), groups = [];
    let guard = 0;
    while (taken.size < want && guard++ < 600) {
      const size = Math.min(want - taken.size, [1, 2, 2, 2, 2, 3, 4][Math.floor(R() * 7)]);
      // (the middle rows and the middle of each row first)
      const r = clamp(Math.round(5 + (R() + R() + R() - 1.5) * 4.2), 0, 9), b = R() < 0.5 ? 0 : 1, n0 = Math.min(14 - size, Math.floor(Math.pow(R(), 1.5) * (14 - size + 1)));
      let ok = true; for (let k = 0; k < size; k++) if (taken.has(this.seatIdx(r, b, n0 + k))) ok = false;
      if (!ok) continue;
      const seats = []; for (let k = 0; k < size; k++) { const i = this.seatIdx(r, b, n0 + k); taken.add(i); seats.push(i); }
      const late = R() < 0.12;
      groups.push({ seats, arrive: late ? R() * 7 : -30 + R() * 28, booth: R() < 0.25, snack: R() < 0.5, from: R() < 0.5 ? 0 : 1, peds: null, gone: false, leaveT: 0 });
    }
    const plan = { key, taken, groups, S };
    PL.set(key, plan);
    return plan;
  },
  seatsLeft(S) { return CN.seats.length - this.plan(S).taken.size - (this.ticket && this.ticket.si === S.i && this.ticket.day === this.day() ? 1 : 0); },
  // the best seat left: the middle rows, toward the middle aisle
  bestSeat(S) {
    const P = this.plan(S); let best = -1, bs = -1e9;
    CN.seats.forEach((s, i) => { if (P.taken.has(i)) return; const sc = -Math.abs(s.r - 6) * 1.2 - s.n * 0.35 + (s.r >= 3 && s.r <= 8 ? 2 : 0); if (sc > bs) { bs = sc; best = i; } });
    return best;
  },
  // ---------- every frame ----------
  update(dt) {
    if (!CN.seats.length) return;
    const P = Player, near = Math.hypot(P.x - this.center.x, P.z - this.center.z) < 150, open = this.isOpen();
    const S = this.showNow(), m = S ? this.minute(S) : -1e3, ph = open ? this.phase(S, m) : 'idle';
    // the house: the lights, the curtain, the beam, the screen
    const credK = S && ph === 'credits' ? clamp((m - (S.end - CN_PH.credits)) / CN_PH.credits, 0, 1) : 0;
    CinemaArt.houseWant = !open ? 0.04 : ph === 'dim' ? 0.2 : ph === 'trailers' ? 0.06 : ph === 'feature' ? 0.012 : ph === 'credits' ? lerp(0.02, 0.3, credK) : 0.46;
    CinemaArt.curtainWant = ph === 'dim' || ph === 'trailers' || ph === 'feature' || ph === 'credits' ? 1 : 0;
    CinemaArt.beamK = (ph === 'dim' && m > 0.6) || ph === 'trailers' || ph === 'feature' || ph === 'credits' ? 1 : 0;
    CinemaFilm.frame(S, m, ph);
    CinemaSound.update(S, m, ph);
    // the light in the room: the house lights from above, the screen's from in front; the sky shut out
    this.lighting(dt);
    // the people: the staff, the audience
    this.tick -= dt;
    // (the audience only while you're close: they're inside, out of sight from the street, and every one of them
    // costs a figure to draw)
    const close = Math.hypot(P.x - this.center.x, P.z - this.center.z) < (this.pats.length ? 85 : 70);
    if (this.tick <= 0) { this.tick = 0.25; this.staffUp(near && open); this.patrons(close && open && !Game.over, S, m, ph); }
    this.staffAct(dt);
    // you: past the usher, the seat to find, what you're carrying
    this.usherCheck();
    this.markSeat(S);
    this.carry(dt);
    this.prevPx = P.x; this.prevPz = P.z;
  },
  lighting(dt) {
    const cp = camera.position, inA = inAuditorium(cp.x, cp.z) && cp.y < 11.9 && cp.x < CN.aud.x1 + 0.1;
    this.camAud = damp(this.camAud, inA ? 1 : 0, 10, dt);
    if (this.camAud < 0.002) { if (World.cine) World.cine.k = 0; return; }
    const C = World.cine || (World.cine = { k: 0, col: new THREE.Color(), gnd: new THREE.Color(), i: 0, dir: new THREE.Vector3(), ibl: 0.92 });
    const h = CinemaArt.uHouse.value, U = CinemaScreen.U, film = U ? U.uFilm.value + U.uCard.value * 0.3 : 0;
    const houseI = 1.25 * h, screenI = 0.55 * CinemaFilm.lum * film * (1 - 0.6 * h);
    C.k = this.camAud; C.i = houseI + screenI + 0.03;
    const wH = houseI / Math.max(1e-3, houseI + screenI);
    C.col.setRGB(lerp(0.72, 1.0, wH), lerp(0.78, 0.82, wH), lerp(0.95, 0.62, wH));
    C.gnd.setRGB(0.22, 0.12, 0.12).multiplyScalar(0.25 + 0.75 * wH);
    C.dir.set(-(1 - wH) * 0.95, 0.3 + 0.7 * wH, 0).normalize();
    C.ibl = 0.94;
  },
  // ---------- the staff: at the box office, two at the counter, the usher ----------
  staffUp(want) {
    if (!want) { if (this.staff.length) { for (const s of this.staff) if (!s.p.removed) s.p.remove(); this.staff = []; } return; }
    this.staff = this.staff.filter(s => !s.p.removed && !s.p.dead);
    const put = (role, at, look) => { if (this.staff.find(s => s.role === role)) return; const p = Peds.spawnAt(at.x, at.z, { h: at.h, look, state: 'idle', tag: 'cinema', noMind: true }); if (!p) return; p.timer = 1e9; p.standH = at.h; p.y = CN.FY; this.staff.push({ p, role, at, t: Math.random() * 5 }); };
    const L = CN.places;
    put('booth', { x: CN.booth2.x1 - 0.95, z: 440, h: Math.PI / 2 }, CN_STAFF({ wealth: 1 }));
    put('counter', L.staff, CN_STAFF({ hat: 'cap', hatCol: '#7a141c' }));
    put('counter2', L.staff2, CN_STAFF({ hat: 'cap', hatCol: '#7a141c', fem: Math.random() < 0.5 }));
    put('usher', L.usher, CN_STAFF({ jacket: true, jacketCol: '#5a0e14', shirt: '#f2f0ea' }));
  },
  staffAct(dt) {
    for (const s of this.staff) {
      const p = s.p; if (p.removed || p.state !== 'idle') continue;
      p.timer = 1e9; s.t += dt;
      const a = p.anim;
      if (s.role === 'booth' && p.y < CURB + 0.05) p.y = CURB;
      if (s.serve > 0) { s.serve -= dt; a.reach = Math.max(0, Math.sin((1.6 - s.serve) * 2.4)) * 0.8; p.wantH = s.serveH !== undefined ? s.serveH : s.at.h; if (s.serve <= 0) { a.reach = 0; s.serveH = undefined; } continue; }
      p.wantH = s.at.h + (s.role === 'usher' ? Math.sin(s.t * 0.3) * 0.5 : s.role.startsWith('counter') ? Math.sin(s.t * 0.22 + 1) * 0.3 : 0);
    }
  },
  serve(role, h) { const s = this.staff.find(q => q.role === role) || this.staff.find(q => q.role.startsWith(role)); if (s) { s.serve = 1.6; s.serveH = h; if (Math.random() < 0.6) Brain.bark(s.p, pick(CINEMA_TALK[role.startsWith('counter') ? 'counter' : role]), 2.2); } return s; },
  // ---------- the audience ----------
  look() { const L = fillLook({ wealth: randi(0, 2) }); L.carry = null; L.phone = false; L.backpack = false; return L; },
  patrons(live, Snow, mNow, ph) {
    // (whoever's been scared off or hurt, or wandered off their job, is let go)
    for (const p of [...this.pats]) {
      if (p.removed || p.dead || !live) this.drop(p);
      // (scared off: running for it, an ordinary passer-by from here on)
      else if (p.state !== 'ems' && p.state !== 'sit') this.release(p, true);
    }
    if (!live) { if (this._plans) for (const P of this._plans.values()) for (const g of P.groups) g.peds = null; return; }
    const camIn = this.camAud > 0.5;
    for (const S of this.liveShows()) {
      const Pl = this.plan(S), m = this.minute(S), out = m >= S.end;
      for (const g of Pl.groups) {
        if (g.gone) continue;
        if (g.peds) {
          g.peds = g.peds.filter(p => !p.removed);
          if (!g.peds.length) { g.peds = null; if (out) g.gone = true; continue; }
          // the film's over: up and out, a few at a time
          if (out && !g.leaving) { g.leaveT = (g.leaveT || rand(0.4, 18)) - 0.25; if (g.leaveT <= 0) { g.leaving = true; for (const p of g.peds) this.leave(p); } }
          continue;
        }
        if (m < g.arrive || out) { if (out) g.gone = true; continue; }
        if (this.pats.length >= 64 || Peds.list.length > 185) continue;
        // in their seats already when you come in (put there while you can't see the auditorium); with you in it,
        // the ones just coming come in through the door at the front and up the aisle
        if (!camIn) this.spawnGroup(g, 'seated');
        else if (m - g.arrive < 4) this.spawnGroup(g, 'door');
        else g.gone = true;
      }
    }
    this.extras(Snow, mNow, ph, camIn);
    // laughs in the comedy, whispers before it starts
    if (Math.random() < 0.25 * 0.05 && this.pats.length && camIn && Snow) {
      const p = this.pats[Math.floor(Math.random() * this.pats.length)];
      if (p && p.state === 'sit') { if (ph === 'feature' && Snow.F.kind === 'comedy') Brain.bark(p, pick(CINEMA_TALK.laugh), 1.4); else if (ph === 'seating') Brain.bark(p, pick(CINEMA_TALK.before), 2); }
    }
  },
  // the lobby's life before a show: people in off the street, to the box office or the counter, past the usher and
  // down the corridor (where, out of sight, they've found their seats; seen, they go on to a free one)
  extras(S, m, ph, camIn) {
    const cp = camera.position, nearDoors = Math.hypot(cp.x - 772, cp.z - 440) < 48 && !camIn;
    const want = S && nearDoors && (ph === 'seating' || (ph === 'idle' && this.isOpen())) ? 5 : 0;
    const ex = this.pats.filter(p => p.job && p.job.extra);
    this.exT = (this.exT || 0) - 0.25;
    if (ex.length >= want || this.exT > 0) return;
    this.exT = rand(2.5, 5.5);
    const g = { seats: [], booth: Math.random() < 0.35, snack: Math.random() < 0.5, from: Math.random() < 0.5 ? 0 : 1, peds: [], extra: true };
    const L = CN.places, st = g.from ? { x: 791.2 + rand(-0.4, 0.4), z: 459 } : { x: 791.2 + rand(-0.4, 0.4), z: 421 };
    const p = Peds.spawnAt(st.x, st.z, { h: Math.PI, look: this.look(), state: 'ems', tag: 'shop' });
    const path = this.pathIn(g, -1, 0); path.push({ x: 742.4, z: 428.0, vanish: true });
    p.job = { cinema: true, extra: true, ph: 'in', t: 0, g, path, S };
    p.cn = true; p.onSlabs = true; p.noSep = true; p.curious = false;
    this.pats.push(p);
    void L;
  },
  spawnGroup(g, how) {
    g.peds = [];
    g.seats.forEach((si, k) => {
      const s = CN.seats[si];
      let p;
      if (how === 'seated') { p = Peds.spawnAt(s.x, s.z, { h: s.h, look: this.look(), state: 'sit', tag: 'shop' }); this.sitDown(p, si); }
      else {
        // (in at the front: the door on their side, one after another)
        const south = s.b === 1 && s.n >= 7, st = south ? { x: 741.3, z: 449.4 + k * 0.7 } : { x: 741.3, z: 430.6 - k * 0.7 };
        p = Peds.spawnAt(st.x, st.z, { h: south ? Math.PI : 0, look: this.look(), state: 'ems', tag: 'shop' });
        p.y = CN.FY;
        p.job = { cinema: true, ph: 'in', t: 0, si, g, path: (south ? [{ x: 741.3, z: 448.6 }] : [{ x: 741.3, z: 431.2 }]).concat(this.toSeat(si)) };
      }
      p.cn = true; p.onSlabs = true; p.noSep = true; p.curious = false;
      g.peds.push(p); this.pats.push(p);
    });
    if (!g.peds.length) g.peds = null;
  },
  sitDown(p, si) {
    const s = CN.seats[si];
    p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: s.x, z: s.z, h: s.h }; p.anim.benchW = 1; p.timer = 1e9;
    p.x = s.x; p.z = s.z; p.h = p.wantH = s.h; p.sitY = s.y; p.y = s.y; p.job = null; p.cnSeat = si;
  },
  drop(p) { if (!p.removed) p.remove(); const i = this.pats.indexOf(p); if (i >= 0) this.pats.splice(i, 1); },
  // out on the street: an ordinary passer-by again
  release(p, fleeing) {
    const i = this.pats.indexOf(p); if (i >= 0) this.pats.splice(i, 1);
    p.job = null; p.tag = null; p.cn = false; p.noSep = false; p.bench = null; p.anim.benchW = 0;
    // (still up on the tiers, maybe: they keep to the floors under their feet)
    p.onSlabs = inCinema(p.x, p.z);
    if (fleeing) return;
    p.state = 'walk';
    if (p.attachToRing) p.attachToRing(); else p.remove();
  },
  // a seat nobody has (for someone who came in without one planned)
  freeSeat(S) { const P = this.plan(S), T = this.ticket; for (let k = 0; k < 40; k++) { const i = Math.floor(Math.random() * CN.seats.length); if (!P.taken.has(i) && !(T && T.seat === i && T.si === S.i)) return i; } return -1; },
  // the way in: from the street to the doors (by way of the box office for some), the counter (for some), past the
  // usher, down the north corridor, in at the front, up the aisle nearest the seat, along the row
  pathIn(g, si, k) {
    const L = CN.places, s = CN.seats[si], pts = [];
    const dz = g.from ? 1 : -1, door = g.from ? L.door1 : L.door0;
    pts.push({ x: 787.0, z: 440 + dz * 8 });
    if (g.booth && k === 0) pts.push({ x: L.booth.x + 0.5, z: 440 + dz * 0.9, stop: 'booth', h: -Math.PI / 2 });
    pts.push({ x: 781.5, z: door.z }, { x: 777.2, z: door.z + rand(-0.8, 0.8) });
    if (g.snack && k === 0) { const o = Math.random() < 0.5 ? L.order : L.order2; pts.push({ x: 765.0, z: o.z + rand(-0.4, 0.4) }, { x: o.x + 0.1, z: o.z + rand(-0.25, 0.25), stop: 'counter', h: -Math.PI / 2 }); }
    pts.push({ x: L.ticket.x + rand(-0.2, 0.3), z: L.ticket.z - rand(0, 0.5) }, { x: 758.4, z: 428.0 + rand(-0.4, 0.4) });
    if (si < 0) return pts;
    pts.push({ x: 742.4, z: 428.0 }, { x: 741.3, z: 428.6 }, { x: 741.3, z: 431.0 });
    return pts.concat(this.toSeat(si));
  },
  // from the front of the auditorium up to the seat: the aisle nearest it, then along its row
  aisleOf(si) { const s = CN.seats[si], A = CN.aisles, mid = (A[1][0] + A[1][1]) / 2; return s.n < 7 ? mid : s.b === 0 ? (A[0][0] + A[0][1]) / 2 : (A[2][0] + A[2][1]) / 2; },
  toSeat(si) { const s = CN.seats[si], az = this.aisleOf(si), xr = CN.row0 + s.r * CN.rowD + 0.3; return [{ x: CN.row0 - 0.5, z: az }, { x: xr, z: az }, { x: xr, z: s.z, seat: si }]; },
  // and out: back along the row, down the aisle, out of the nearer door at the front, the corridor, the lobby, the
  // street
  pathOut(si) {
    const s = CN.seats[si], az = this.aisleOf(si), xr = CN.row0 + s.r * CN.rowD + 0.3, L = CN.places, south = az > 440.5 || (az === (CN.aisles[1][0] + CN.aisles[1][1]) / 2 && Math.random() < 0.5);
    const pts = [{ x: xr, z: s.z }, { x: xr, z: az }, { x: CN.row0 - 0.6, z: az }];
    if (south) pts.push({ x: 741.3, z: 449.2 }, { x: 741.3, z: 451.6 }, { x: 742.4, z: 452.0 + rand(-0.4, 0.4) }, { x: 758.4, z: 452.0 }, { x: 766.0, z: L.out.z }, { x: 777.2, z: L.door1.z + rand(-0.8, 0.8) }, { x: 781.5, z: L.door1.z }, { x: 787.5, z: 452 }, { x: 791.2, z: 462, end: true });
    else pts.push({ x: 741.3, z: 430.8 }, { x: 741.3, z: 428.4 }, { x: 742.4, z: 428.0 + rand(-0.4, 0.4) }, { x: 758.4, z: 428.0 }, { x: 766.0, z: 431.0 }, { x: 777.2, z: L.door0.z + rand(-0.8, 0.8) }, { x: 781.5, z: L.door0.z }, { x: 787.5, z: 428 }, { x: 791.2, z: 418, end: true });
    return pts;
  },
  leave(p) {
    if (p.removed) return;
    const si = p.cnSeat; if (si === undefined || Math.hypot(Player.x - this.center.x, Player.z - this.center.z) > 80) { this.drop(p); return; }
    p.state = 'ems'; p.bench = null; p.anim.benchW = 0; p.noSep = true;
    p.job = { cinema: true, ph: 'out', t: 0, si, path: this.pathOut(si) };
    if (Math.random() < 0.3) Game.later(rand(1, 6), () => { if (!p.removed && p.job && p.job.ph === 'out') Brain.bark(p, pick(CINEMA_TALK.after), 2.2); });
  },
  // ---- the people (from Emergency.ai, state 'ems') ----
  crew(p, J, dt) {
    J.t += dt;
    if (!J.path || !J.path.length) { if (J.ph === 'out') this.drop(p); else { p.state = 'idle'; p.job = null; } return; }
    const q = J.path[0], a = p.anim;
    if (J.wait > 0) { J.wait -= dt; p.wantH = q.h !== undefined ? q.h : p.wantH; if (q.stop === 'counter') a.reach = Math.max(0, Math.sin(J.wait * 2)) * 0.5; if (J.wait <= 0) { a.reach = 0; J.path.shift(); } return; }
    if (Emergency.walkTo(p, q.x, q.z, J.ph === 'out' ? 1.15 : 1.25, dt)) {
      if (q.stop) {
        J.wait = q.stop === 'counter' ? rand(3.5, 6) : rand(2.5, 4);
        if (q.stop === 'counter') { const s = this.serve(Math.abs(q.z - CN.places.staff2.z) < 1.5 ? 'counter2' : 'counter', Math.PI / 2); void s; }
        if (q.stop === 'booth') this.serve('booth', Math.PI / 2);
        return;
      }
      if (q.seat !== undefined) { this.sitDown(p, q.seat); return; }
      if (q.vanish) {
        const cp = camera.position, seen = this.camAud > 0.3 || (cp.x < CN.lobby.x0 && inCinema(cp.x, cp.z));
        const S = J.S, si = seen && S ? this.freeSeat(S) : -1;
        if (si < 0) { this.drop(p); return; }
        this.plan(S).taken.add(si); p.cnSeat = si;
        J.path = [{ x: 741.3, z: 428.6 }, { x: 741.3, z: 431.0 }].concat(this.toSeat(si)); J.extra = false;
        return;
      }
      if (q.end) { this.release(p); return; }
      J.path.shift();
    }
  },
  // ---------- you ----------
  ticketOK(S = this.showNow()) { const T = this.ticket; return !!(T && S && T.si === S.i && T.day === this.day() && this.minute(S) < S.outEnd); },
  near(pl, r) { return d2(Player.x, Player.z, pl.x, pl.z) < r * r && Math.abs(Player.y - (pl.y !== undefined ? pl.y : CN.FY)) < 1.2; },
  // where you are, for the prompt: the box office, the counter, your seat
  spot() {
    const P = Player;
    if (!CN.seats.length || P.vehicle || P.state !== 'foot' || Acts.cur || Math.abs(P.x - 760) > 40 || Math.abs(P.z - 440) > 32) return null;
    const L = CN.places;
    if (d2(P.x, P.z, L.booth.x, L.booth.z) < 1.4 * 1.4) return 'booth';
    if (d2(P.x, P.z, L.order.x, L.order.z) < 1.25 * 1.25 || d2(P.x, P.z, L.order2.x, L.order2.z) < 1.25 * 1.25) return 'counter';
    const T = this.ticket;
    if (T && this.ticketOK()) { const s = CN.seats[T.seat], xr = CN.row0 + s.r * CN.rowD + 0.3; if (Math.abs(P.x - xr) < 0.6 && Math.abs(P.z - s.z) < 0.8 && Math.abs(P.y - s.y) < 0.35) return 'seat'; }
    return null;
  },
  prompt(key) {
    const k = this.spot();
    if (!k) return null;
    if (k === 'booth') return this.isOpen() ? `${key('E')} Buy a ticket` : 'The box office is closed (it opens at 11)';
    if (k === 'counter') return this.isOpen() ? `${key('E')} Refreshments (popcorn, a drink, candy)` : null;
    if (k === 'seat') return `${key('E')} Take your seat (${this.seatName(this.ticket.seat)})`;
    return null;
  },
  interact() {
    const k = this.spot();
    if (!k) return false;
    if (k === 'booth') { if (this.isOpen()) this.boxOffice(); return true; }
    if (k === 'counter') { if (!this.isOpen()) return false; this.counter(); return true; }
    if (k === 'seat') { this.takeSeat(); return true; }
    return false;
  },
  // the box office: the shows still to come today (you can get in up to the feature)
  boxOffice() {
    Audio.ui && Audio.ui();
    this.serve('booth', Math.PI / 2);
    const now = this.svc();
    HUD.openShop('custom', {
      title: 'The Meridian · Box office',
      sub: () => `"What are you seeing?" It's ${cnClock(now)}. Matinees before five are ${fmtCents(CINEMA_PRICE.matinee)}, evenings ${fmtCents(CINEMA_PRICE.evening)}.` + (this.ticketOK() ? ` You've a ticket for ${this.ticket.title} (${this.seatName(this.ticket.seat)}).` : ''),
      items: () => this.shows().filter(S => { const m = (now - S.t) * 60; return m < CN_PH.feature && S.t >= CN.open; }).map(S => {
        const m = (now - S.t) * 60, left = this.seatsLeft(S), price = S.t < 17 ? CINEMA_PRICE.matinee : CINEMA_PRICE.evening;
        const when = m > 0 ? 'the trailers are on, the film starts in ' + Math.max(1, Math.round(CN_PH.feature - m)) + ' min' : m > -60 ? 'starts in ' + Math.round(-m) + ' min' : 'later today';
        return { id: 'cn' + S.i, name: `${cnClock(S.t)}  ${S.F.title}`, desc: `${S.F.rating} · ${Math.floor(S.F.len / 60)} h ${S.F.len % 60} min · ${when} · ${left} seats left`, price, ok: left > 0, custom: () => this.buyTicket(S, price) };
      }),
    });
  },
  buyTicket(S, price) {
    const si = this.bestSeat(S);
    if (si < 0) { HUD.toast('"Sorry, that one\'s sold out."'); return; }
    this.ticket = { si: S.i, day: this.day(), seat: si, title: S.F.title, t: S.t, price, torn: false };
    Save.d.stats.movies = Save.d.stats.movies || 0;
    HUD.toast(`One for ${S.F.title} at ${cnClock(S.t)}: ${this.seatName(si)}. ${fmtCents(price)}.`);
    HUD.hint('cinema', `Your ticket: ${S.F.title}, ${cnClock(S.t)}, ${this.seatName(si)}. In through the lobby (the counter has popcorn), past the usher, and up the aisle steps to your row: E at your seat.`);
    Game.stat && Game.stat('tickets');
  },
  // the counter: popcorn, a drink, candy, a hot dog, nachos; carried in
  counter() {
    Audio.ui && Audio.ui();
    const P = CINEMA_PRICE, sz = ['Small', 'Medium', 'Large'];
    this.serve(Math.abs(Player.z - CN.places.staff2.z) < 1.5 ? 'counter2' : 'counter', Math.PI / 2);
    HUD.openShop('custom', {
      title: 'The Meridian · Refreshments',
      sub: () => { const S = this.snacks; return '"What can I get you?"' + (S ? ' You have: ' + this.snackList() + '.' : ''); },
      items: () => [
        ...[0, 1, 2].map(k => ({ id: 'pc' + k, name: `${sz[k]} popcorn`, desc: k === 2 ? 'A bucket, buttered. Free refills, they say.' : 'Hot, buttered', price: P.popcorn[k], keepOpen: true, custom: () => this.give({ popcorn: k }) })),
        ...[0, 1, 2].map(k => ({ id: 'dr' + k, name: `${sz[k]} soda`, desc: 'Fizz, on ice, with a straw', price: P.drink[k], keepOpen: true, custom: () => this.give({ drink: k }) })),
        { id: 'cand', name: 'Candy', desc: 'A box of chocolate buttons', price: P.candy, keepOpen: true, custom: () => this.give({ candy: 1 }) },
        { id: 'hd', name: 'Hot dog', desc: 'With mustard', price: P.hotdog, keepOpen: true, custom: () => this.give({ hotdog: 1 }) },
        { id: 'nach', name: 'Nachos', desc: 'With warm cheese', price: P.nachos, keepOpen: true, custom: () => this.give({ nachos: 1 }) },
        { id: 'combo', name: 'Combo', desc: 'A large popcorn and two large sodas', price: P.combo, keepOpen: true, custom: () => this.give({ popcorn: 2, drink: 2, drink2: true }) },
      ],
    });
  },
  give(o) {
    const S = this.snacks || (this.snacks = {});
    for (const k in o) { if (k === 'candy' || k === 'hotdog' || k === 'nachos') S[k] = (S[k] || 0) + 1; else S[k] = o[k]; }
    this.held = null;   // (the props are made again with what's held now)
    this.serve(Math.abs(Player.z - CN.places.staff2.z) < 1.5 ? 'counter2' : 'counter', Math.PI / 2);
    HUD.hint('cinemasnack', 'You carry it in. In your seat you eat and drink through the film.');
  },
  snackList() { const S = this.snacks, sz = ['small', 'medium', 'large'], L = []; if (!S) return ''; if (S.popcorn !== undefined) L.push(sz[S.popcorn] + ' popcorn'); if (S.drink !== undefined) L.push(sz[S.drink] + ' soda' + (S.drink2 ? ' (two)' : '')); if (S.candy) L.push('candy'); if (S.hotdog) L.push('a hot dog'); if (S.nachos) L.push('nachos'); return L.join(', '); },
  // the props: a striped bucket of popcorn, a paper cup with a lid and a straw
  props() {
    if (this.held) return this.held;
    this.dropProps();
    const S = this.snacks, H = this.held = { list: [] };
    if (!S) return H;
    if (S.popcorn !== undefined) { H.pop = this.bucket(S.popcorn); scene.add(H.pop); H.list.push(H.pop); }
    if (S.drink !== undefined) { H.cup = this.cup(S.drink); scene.add(H.cup); H.list.push(H.cup); }
    return H;
  },
  dropProps() {
    if (this.held) for (const m of this.held.list) scene.remove(m);
    this.held = null;
    const a = Player.anim; if (a) { a.cupW = 0; if (!(typeof Market !== 'undefined' && Market.carry)) a.bagW = 0; }
  },
  bucketTex() {
    if (this._bt) return this._bt;
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f4f0e8' : '#c81e26'; g.fillRect(i * 16, 0, 16, 128); }
    g.fillStyle = '#f4f0e8'; g.fillRect(70, 38, 116, 52); g.font = '400 30px "Bungee", Impact, sans-serif'; g.fillStyle = '#c81e26'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POP', 128, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (this._bt = t);
  },
  bucket(size) {
    const g = new THREE.Group(), k = [0.75, 0.88, 1][size] || 1;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.062, 0.2, 18, 1, true), new THREE.MeshStandardMaterial({ map: this.bucketTex(), roughness: 0.6, side: THREE.DoubleSide }));
    b.position.y = 0.1; g.add(b);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(0.062, 18).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc81e26, roughness: 0.6 })); bot.position.y = 0.001; g.add(bot);
    const pm = new THREE.MeshStandardMaterial({ color: 0xfff0c8, roughness: 0.85 }), pg = new THREE.IcosahedronGeometry(0.022, 0), R = mulberry32(5);
    for (let i = 0; i < 26; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.075, m = new THREE.Mesh(pg, pm); m.position.set(Math.cos(a) * r, 0.2 + (1 - r / 0.08) * 0.03 + R() * 0.012, Math.sin(a) * r); m.rotation.set(R() * 3, R() * 3, R() * 3); g.add(m); }
    g.scale.setScalar(k); g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  },
  cup(size) {
    const g = new THREE.Group(), k = [0.8, 0.9, 1][size] || 1;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.034, 0.17, 16), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 })); c.position.y = 0.085; g.add(c);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0435, 0.039, 0.05, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x1a6ad8, roughness: 0.5 })); band.position.y = 0.1; band.scale.setScalar(1.01); g.add(band);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.012, 16), new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.4 })); lid.position.y = 0.176; g.add(lid);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.11, 6), new THREE.MeshStandardMaterial({ color: 0xc81e26, roughness: 0.4 })); st.position.set(0.012, 0.22, 0); st.rotation.z = -0.15; g.add(st);
    g.scale.setScalar(k); g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  },
  // carrying them about: the cup in the left hand at the chest, the bucket hanging from the right
  carry(dt) {
    const P = Player, S = this.snacks;
    if (!S) return;
    if (P.vehicle || P.rag || P.dead || P.state === 'swim' || !inCinema(P.x, P.z) && Math.hypot(P.x - 760, P.z - 440) > 60) { this.snacks = null; this.dropProps(); return; }
    const H = this.props();
    if (this.seatAct) return;   // (in your seat: the seat's own places for them)
    const a = P.anim, J = P.rig.pts;
    if (H.cup) a.cupW = damp(a.cupW || 0, 1, 6, dt);
    if (H.pop) a.bagW = damp(a.bagW || 0, 1, 6, dt);
    const wl = [J[J_WRL * 3], J[J_WRL * 3 + 1], J[J_WRL * 3 + 2]], wr = [J[J_WRR * 3], J[J_WRR * 3 + 1], J[J_WRR * 3 + 2]];
    if (H.cup) { H.cup.position.set(wl[0], wl[1] - 0.07, wl[2]); H.cup.rotation.set(0, P.h, 0); H.cup.visible = true; }
    if (H.pop) { H.pop.position.set(wr[0], wr[1] - 0.16, wr[2]); H.pop.rotation.set(0, P.h, 0); H.pop.visible = true; }
  },
  // the usher: past them only with a ticket for the show that's seating (or on); the exit side's the way out
  usherCheck() {
    const P = Player; if (P.vehicle || P.state !== 'foot') return;
    const L = CN.lobby, inCor = (x, z) => x < L.x0 - 0.15 && x > CN.corN.x0 && ((z > CN.corN.z0 && z < CN.corN.z1 + 0.1) || (z > CN.corS.z0 - 0.1 && z < CN.corS.z1));
    if (!inCor(P.x, P.z) || inCor(this.prevPx, this.prevPz) || this.prevPx < L.x0 - 0.15) return;
    const S = this.showNow(), ok = this.ticketOK(S), south = P.z > 440, usher = this.staff.find(s => s.role === 'usher');
    const say = (t) => { if (usher && !usher.p.removed) Brain.bark(usher.p, t, 2.6); else HUD.toast(t); };
    if (ok && !south) { if (!this.ticket.torn) { this.ticket.torn = true; say(pick(CINEMA_TALK.usher)); if (usher) usher.serve = 1.2; } return; }
    // turned back
    P.x = L.x0 + 0.25; P.vx = Math.max(0, P.vx || 0);
    if (ok && south) say(pick(CINEMA_TALK.wrongWay));
    else if (this.ticket && this.ticket.day === this.day() && !S) say(pick(CINEMA_TALK.early));
    else say(pick(CINEMA_TALK.noTicket));
  },
  // a gold marker over your seat while you've a ticket and you're on your way to it
  markSeat(S) {
    const T = this.ticket, show = T && this.ticketOK(S) && !this.seatAct && this.camAud > 0.5;
    if (!this.marker) {
      const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85, depthWrite: false });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 12).rotateX(Math.PI), m); cone.position.y = 0.1; g.add(cone);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 24).rotateX(-Math.PI / 2), m); ring.position.y = -0.5; g.add(ring);
      g.visible = false; scene.add(g); this.marker = g;
    }
    this.marker.visible = !!show;
    if (show) { const s = CN.seats[T.seat], t = Game.time || 0; this.marker.position.set(s.x - 0.03, s.y + 1.25 + Math.sin(t * 3) * 0.05, s.z); this.marker.rotation.y = t * 1.5; }
  },
  // ---------- your seat: wait for it to start, the trailers, the film, the credits; E skips on to the next ----------
  takeSeat() {
    const T = this.ticket, s = CN.seats[T.seat], S = this.shows()[T.si];
    const seat = { x: s.x, z: s.z, h: s.h, y: s.y };
    const view = { dist: 2.0, ty: 1.2, side: 0.28 }, cam = s.h + Math.PI - 0.3, pitch = 0.04;
    const A0 = { snacks: this.snacks };
    this.seatAct = { T, S, seat };
    const parts = [['seating', 'Waiting for it to start'], ['dim', 'The lights go down'], ['trailers', 'The trailers'], ['feature', `Watching ${S.F.title}`], ['credits', 'The credits']];
    const steps = parts.map(([ph, label], i) => ({
      label, dur: Infinity, x: seat.x, z: seat.z, h: seat.h, y: seat.y, ease: 0.6, skipTo: i + 1, view, cam, pitch,
      enter: A => { A.ph = ph; },
      drive: (a, dt, A) => {
        a.over = POSES.cine; a.overW = 1; a.gripW = this.held && this.held.pop ? 1 : 0; a.face = A.face || null;
        const m = this.minute(S), now = this.phase(S, m);
        // (the show's moved on past this part: on to the next)
        const order = ['idle', 'seating', 'dim', 'trailers', 'feature', 'credits', 'out'];
        if (order.indexOf(now) > order.indexOf(ph) || now === 'idle' && m > 0) A.endAt = A.t;
        return 0;
      },
      ik: (rig, A) => this.snackIK(rig, A, seat),
      done: (A, skipped) => { if (skipped) this.skipPart(S, ph); },
      prompt: key => {
        const m = this.minute(S), left = Math.max(0, Math.ceil((ph === 'seating' ? CN_PH.dim : ph === 'dim' ? CN_PH.trailers : ph === 'trailers' ? CN_PH.feature : ph === 'feature' ? S.end - CN_PH.credits : S.end) - m));
        const what = ph === 'seating' ? `${S.F.title} starts in ${left} min` : ph === 'feature' ? `${S.F.title}: ${left} min to go` : ph === 'trailers' ? `The trailers (the film starts in ${left} min)` : label;
        return `${what} &nbsp; ${key('E')} ${ph === 'feature' ? 'Skip to the end' : ph === 'credits' ? 'Skip the credits' : 'Skip ahead'}`;
      },
    }));
    steps.push({
      label: 'Sitting', dur: Infinity, x: seat.x, z: seat.z, h: seat.h, y: seat.y, ease: 0.6, view, cam, pitch,
      drive: (a, dt, A) => { a.over = POSES.cine; a.overW = 1; return 0; },
      ik: (rig, A) => this.snackIK(rig, A, seat),
      prompt: key => `The lights are up &nbsp; ${key('E')} Stand up`,
    });
    void A0;
    const xr = CN.row0 + s.r * CN.rowD + 0.3;
    const ok = Acts.start({
      name: 'Cinema', smooth: true, steps,
      end: { x: xr, z: s.z, h: this.aisleOf(T.seat) > s.z ? 0 : Math.PI, y: s.y },
      done: () => this.leaveSeat(true),
      cancel: () => this.leaveSeat(false),
    });
    if (!ok) { this.seatAct = null; return; }
    Audio.ui && Audio.ui();
  },
  // E: the clock on to the end of this part of the show
  skipPart(S, ph) {
    const m = this.minute(S), to = ph === 'seating' ? CN_PH.dim : ph === 'dim' ? CN_PH.trailers : ph === 'trailers' ? CN_PH.feature : ph === 'feature' ? S.end - CN_PH.credits : S.end;
    if (to > m) { Time.addHours((to - m) / 60); if (to - m > 30) HUD.toast(ph === 'feature' ? `Two hours later... ${S.F.title} is over.` : 'A little later...'); }
    if (ph === 'feature') this.watched(S);
  },
  watched(S) {
    const T = this.ticket; if (!T || T.seen) return; T.seen = true;
    Save.d.stats.movies = (Save.d.stats.movies || 0) + 1;
    // (a good film does you good)
    Player.health = Math.min(Player.maxHealth, Player.health + 10);
  },
  leaveSeat(finished) {
    const S = this.seatAct && this.seatAct.S;
    if (finished && S && this.minute(S) >= S.end - CN_PH.credits) this.watched(S);
    this.seatAct = null;
    // what you ate in your seat is gone
    const N = this.snacks;
    if (N && finished) { this.snacks = null; this.dropProps(); }
  },
  // in the seat: the bucket on your lap in the left hand, a handful to the mouth with the right every few seconds, the
  // cup in the armrest's holder and up for a sip now and then
  snackIK(rig, A, seat) {
    const H = this.snacks ? this.props() : null, P = Player, t = A.t;
    if (!H || (!H.pop && !H.cup)) return;
    const W = rig.w, fx = Math.sin(P.h), fz = Math.cos(P.h), lx = Math.cos(P.h), lz = -Math.sin(P.h);
    const mouth = _cnv.set(0, 0.075, 0.1).applyMatrix4(W[2]);
    const J = rig.pts, hipX = J[J_PEL * 3], hipY = J[J_PEL * 3 + 1], hipZ = J[J_PEL * 3 + 2];
    const lap = [hipX + fx * 0.3, hipY + 0.12, hipZ + fz * 0.3];
    const holder = [seat.x - 0.03 - 0.36, seat.y + 0.62, seat.z - 0.28];
    const restR = [hipX + fx * 0.32 - lx * 0.22, hipY + 0.16, hipZ + fz * 0.32 - lz * 0.22];
    const M = [mouth.x + fx * 0.05, mouth.y - 0.03, mouth.z + fz * 0.05];
    const ease = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
    let rh = restR, tilt = 0, bite = 0;
    const u = t % 6.5, cyc = Math.floor(t / 6.5), sip = H.cup && (cyc % 3 === 2 || !H.pop);
    if (!sip && H.pop) {
      const into = [lap[0], lap[1] + 0.2, lap[2]];
      if (u < 0.6) rh = ease(restR, into, smooth01(u / 0.6));
      else if (u < 1.0) rh = into;
      else if (u < 1.6) rh = ease(into, M, smooth01((u - 1.0) / 0.6));
      else if (u < 2.0) { rh = M; bite = Math.sin((u - 1.6) / 0.4 * Math.PI); if (A.lastBite !== cyc) { A.lastBite = cyc; Meals.munch(P.x, P.z); } }
      else if (u < 2.6) rh = ease(M, restR, smooth01((u - 2.0) / 0.6));
    } else if (sip) {
      const top = [holder[0], holder[1] + 0.12, holder[2]];
      if (u < 0.6) rh = ease(restR, top, smooth01(u / 0.6));
      else if (u < 1.2) rh = ease(top, M, smooth01((u - 0.6) / 0.6));
      else if (u < 2.2) { rh = M; tilt = smooth01((u - 1.2) / 0.2) * (1 - smooth01((u - 2.0) / 0.2)); if (A.lastSip !== cyc) { A.lastSip = cyc; Meals.gulp(P.x, P.z); } }
      else if (u < 2.8) rh = ease(M, top, smooth01((u - 2.2) / 0.6));
      else if (u < 3.4) rh = ease(top, restR, smooth01((u - 2.8) / 0.6));
      A.cupInHand = u > 0.55 && u < 2.85;
    }
    if (!sip) A.cupInHand = false;
    rig.armIK(1, rh[0], rh[1], rh[2], -lx * 0.5, -0.8, -lz * 0.5);
    if (H.pop) rig.armIK(0, lap[0] + lx * 0.09, lap[1] + 0.08, lap[2] + lz * 0.09, lx * 0.5, -0.8, lz * 0.5);
    rig.updatePoints();
    A.face = [0.15, Math.max(bite * 0.35, tilt * 0.08), 0];
    const fist = rig.fist;
    if (H.pop) { H.pop.position.set(lap[0], lap[1] - 0.03, lap[2]); H.pop.rotation.set(0, P.h, 0); }
    if (H.cup) {
      if (A.cupInHand) { H.cup.position.set(fist[1].x, fist[1].y - 0.08, fist[1].z); _cnq.setFromAxisAngle(_cnv2.set(lx, 0, lz), -tilt * 0.9); H.cup.quaternion.copy(_cnq); }
      else { H.cup.position.set(holder[0], holder[1] - 0.06, holder[2]); H.cup.quaternion.identity(); }
    }
  },
};

// ============================================================
// The film on the screen: cards (the phones, the trailers' titles, FEATURE PRESENTATION, the studio, the title,
// the credits) and shots (the camera's moves through the city) cut together for each film, every show the same.
// ============================================================
const FILM_SHOTS = {
  // a crane up the Meridian's front from across the avenue
  marquee: (u, v) => [812 + v * 2, lerp(1.8, 15, smooth01(u)), 440 + (v - 0.5) * 8, 783, lerp(5.6, 9.5, u), 440, 40, 0.6],
  // down the avenue at the height of a bus, the traffic going by
  avenue: (u, v) => { const d = v < 0.5 ? -1 : 1, z0 = d < 0 ? 545 : 335, z = z0 + d * u * 60; return [800 + (v - 0.5) * 2, 3.4, z, 800, 3.1, z + d * 80, 44, 0.65]; },
  // round Cobalt Tower from the air
  tower: (u, v) => { const a = v * TAU + u * 0.55, r = 180; return [680 + Math.cos(a) * r, 115 + u * 25, 440 + Math.sin(a) * r, 680, 118, 440, 42, 0.95]; },
  // in over the city from the east, high up
  aerial: (u, v) => { const zc = 440 + (v - 0.5) * 140; return [lerp(1080, 900, u), lerp(250, 205, u), lerp(zc + 110, zc, u), 700, 55, 440, 46, 1]; },
  // between the towers, low over a road
  canyon: (u, v) => { const x = v < 0.5 ? 720 : 640, z = lerp(330, 470, u); return [x, 24, z, x, 17, z + 60, 52, 0.55]; },
  // the skyline from the east, panning across it
  skyline: (u, v) => [1060, 42, 440, 680, 72, lerp(370, 510, v < 0.5 ? u : 1 - u), 30, 0.9],
  // straight down on a crossing, rising
  topdown: (u, v) => { const x = v < 0.5 ? 800 : 720, z = (v * 4 | 0) % 2 ? 400 : 480; return [x + 0.01, lerp(52, 82, u), z, x, 0, z + 0.03, 55, 0.5]; },
  // on the sidewalk outside, people going by
  sidewalk: (u, v) => { const z = lerp(470, 453, u); return [791.4, 1.6, z, 791.4 - 1.5 * (v - 0.5), 1.5, z - 30, 48, 0.6]; },
  // out over the water to the south
  bay: (u, v) => { const x = lerp(690, 830, v); return [x, lerp(165, 125, u), lerp(760, 830, u), x - 40, 0, 1160, 50, 1]; },
  // along the roofs at the height of the lower ones
  rooftops: (u, v) => { const z = v < 0.5 ? 480 : 400, x = lerp(870, 630, u); return [x, 78, z, x - 60, 40, z + (v < 0.5 ? -40 : 40), 46, 0.85]; },
};
const FILM_STYLE = { action: ['avenue', 'canyon', 'topdown', 'marquee', 'aerial', 'sidewalk', 'rooftops', 'tower'], drama: ['bay', 'skyline', 'tower', 'aerial', 'sidewalk', 'rooftops', 'marquee', 'avenue'], comedy: ['sidewalk', 'avenue', 'bay', 'marquee', 'topdown', 'skyline', 'aerial'] };
const CinemaFilm = {
  lum: 0, cuts: {},
  // a film cut together: [kind ('shot' or a card), from, to (minutes into the show), shot, v]
  cut(S) {
    if (this.cuts[S.i]) return this.cuts[S.i];
    const R = mulberry32(S.f * 101 + 17), L = [];
    const tpl = Object.keys(FILM_SHOTS), sty = FILM_STYLE[S.F.kind] || tpl;
    L.push(['phones', CN_PH.dim, CN_PH.trailers]);
    // three trailers: three quick shots each, then the title
    let t = CN_PH.trailers;
    for (let k = 0; k < 3; k++) {
      const soon = CN_SOON[(S.f + k) % CN_SOON.length];
      for (let j = 0; j < 3; j++) { L.push(['shot', t, t + 1.15, tpl[Math.floor(R() * tpl.length)], R()]); t += 1.15; }
      L.push(['soon', t, t + 0.55, null, 0, soon]); t += 0.55;
    }
    L.push(['feature', t, CN_PH.feature]);
    // the feature: the studio, the title over the first shot, then the film, the credits
    t = CN_PH.feature;
    L.push(['studio', t, t + 0.8]); t += 0.8;
    let first = true;
    while (t < S.end - CN_PH.credits - 0.1) {
      const d = Math.min(rand(5, 9) * (S.F.kind === 'action' ? 0.75 : 1), S.end - CN_PH.credits - t);
      L.push(['shot', t, t + d, sty[Math.floor(R() * sty.length)], R(), first ? 'title' : null]); first = false; t += d;
    }
    L.push(['credits', S.end - CN_PH.credits, S.end]);
    return (this.cuts[S.i] = L);
  },
  // what's on the screen now
  frame(S, m, ph) {
    const SC = CinemaScreen, U = SC.U;
    if (!U) return;
    const on = (ph === 'dim' || ph === 'trailers' || ph === 'feature' || ph === 'credits') && CinemaArt.curtainOpen > 0.15;
    // (drawn only while someone can see it: the camera in the auditorium, or you in your seat)
    const looking = Cinema.camAud > 0.05 || !!Cinema.seatAct;
    U.uFilm.value = 0; U.uCard.value = 0; SC.on = false;
    if (!on || !S) { this.lum = 0; return; }
    const L = this.cut(S);
    let c = null; for (const e of L) if (m >= e[1] && m < e[2]) { c = e; break; }
    if (!c) { this.lum = 0; return; }
    const F = S.F, u = (m - c[1]) / (c[2] - c[1]), fade = smooth01(Math.min(u, 1 - u) * (c[0] === 'shot' ? 60 : 8));
    U.uGrade.value.set(F.grade[0], F.grade[1], F.grade[2], F.grade[3]);
    if (c[0] === 'shot') {
      const f = FILM_SHOTS[c[3]](u, c[4]), cam = SC.cam || (SC.init(), SC.cam);
      cam.position.set(f[0], f[1], f[2]); cam.lookAt(f[3], f[4], f[5]);
      if (cam.fov !== f[6]) { cam.fov = f[6]; cam.updateProjectionMatrix(); }
      U.uFilm.value = 1; U.uFade.value = fade; SC.on = looking;
      this.lum = f[7] * (1 - 0.65 * (Time.night || 0)) * fade;
      // the title over the opening shot
      if (c[5] === 'title' && u < 0.75) { this.card('title:' + S.i, g => this.titleCard(g, F)); U.uCard.value = smooth01(Math.min(u * 6, (0.75 - u) * 6)); }
      return;
    }
    // a card on its own
    this.lum = 0.12 * fade;
    U.uCard.value = fade;
    if (c[0] === 'phones') this.card('phones', g => this.phones(g));
    else if (c[0] === 'soon') this.card('soon:' + c[5].title, g => this.soon(g, c[5]));
    else if (c[0] === 'feature') this.card('feature', g => this.featureCard(g));
    else if (c[0] === 'studio') this.card('studio:' + S.i, g => this.studio(g, F));
    else if (c[0] === 'credits') { const k = Math.round(u * 400); this.card('cr:' + S.i + ':' + k, g => this.credits(g, F, u)); }
  },
  card(key, fn) { CinemaScreen.drawCard(key, (g, w, h) => fn(g, w, h)); },
  T(g, s, x, y, size, col, font, wt = 400, mw) { g.fillStyle = col; g.font = `${wt} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, mw); },
  black(g) { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 428); },
  phones(g) {
    this.black(g);
    g.strokeStyle = '#f0c860'; g.lineWidth = 6; g.strokeRect(472, 96, 80, 140); g.beginPath(); g.moveTo(440, 260); g.lineTo(584, 80); g.stroke();
    this.T(g, 'PLEASE SILENCE YOUR PHONES', 512, 300, 44, '#f4f0e8', CN_FONT_DECO, 400, 960);
    this.T(g, 'and enjoy the show', 512, 352, 30, '#c8c0b0', 'Georgia, serif', 400);
  },
  soon(g, so) {
    this.black(g);
    this.T(g, 'COMING SOON', 512, 120, 26, '#c8c0b0', CN_FONT_COND, 600);
    this.T(g, so.title, 512, 214, 78, '#f4f0e8', '"Big Shoulders Display", Impact, sans-serif', 800, 940);
    this.T(g, so.when, 512, 306, 30, '#f0c860', CN_FONT_COND, 600);
  },
  featureCard(g) {
    const gr = g.createRadialGradient(512, 214, 20, 512, 214, 520); gr.addColorStop(0, '#3a2a10'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 428);
    g.strokeStyle = 'rgba(240,200,96,0.5)'; g.lineWidth = 3; for (let k = 0; k <= 24; k++) { const a = Math.PI + k / 24 * Math.PI; g.beginPath(); g.moveTo(512 + Math.cos(a) * 140, 330 + Math.sin(a) * 140); g.lineTo(512 + Math.cos(a) * 520, 330 + Math.sin(a) * 520); g.stroke(); }
    this.T(g, 'FEATURE', 512, 190, 92, '#f0c860', CN_FONT_DECO, 400); this.T(g, 'PRESENTATION', 512, 290, 70, '#f0c860', CN_FONT_DECO, 400);
  },
  studio(g, F) { this.black(g); this.T(g, F.studio, 512, 200, 44, '#e8e4dc', 'Georgia, serif', 400, 900); this.T(g, 'presents', 512, 260, 26, '#a8a4a0', 'Georgia, serif', 400); },
  // (on clear: laid over the opening shot)
  titleCard(g, F) {
    g.clearRect(0, 0, 1024, 428);
    const font = F.kind === 'action' ? CN_FONT_MQ : F.kind === 'comedy' ? 'Pacifico, cursive' : 'Georgia, serif';
    g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 18;
    this.T(g, F.kind === 'comedy' ? F.title.replace('SUNDAY', 'Sunday') : F.title, 512, 214, F.kind === 'comedy' ? 84 : 90, F.kind === 'action' ? '#ff5ac8' : '#f4f0e8', font, 400, 960);
    g.shadowBlur = 0;
  },
  credits(g, F, u) {
    this.black(g);
    const lines = [['DIRECTED BY', 'ALMA FENWICK'], ['STARRING', F.who[0]], ['', F.who[1]], ['', F.who[2]], ['WRITTEN BY', 'OSCAR LINDQVIST'], ['DIRECTOR OF PHOTOGRAPHY', 'NADIA HALVORSEN'], ['MUSIC BY', 'THE DELMONT ORCHESTRA'], ['FILMED ON LOCATION IN', 'COBALT BAY'], ['', ''], ['', F.studio], ['', '© ' + F.studio]];
    const y0 = 460 - u * 1000;
    lines.forEach(([a, b], i) => { const y = y0 + i * 92; if (y < -60 || y > 500) return; if (a) this.T(g, a, 512, y, 20, '#a8a4a0', CN_FONT_COND, 600); this.T(g, b, 512, y + (a ? 30 : 10), 34, '#f4f0e8', 'Georgia, serif', 400, 900); });
  },
};

// ============================================================
// The film's sound, from the speakers round the auditorium (and faintly through the corridor doors): music before
// the show, a deep hit under each trailer's cut, each film its own score (a pulse and a bass for the action, slow
// chords for the drama, a bouncy pluck for the comedy), the credits' theme.
// ============================================================
const CinemaSound = {
  bus: null, next: 0, n: 0, lastCut: null,
  // chords (Hz): A minor, F, C, G; and C, A minor, F, G for the brighter ones
  MINOR: [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]],
  MAJOR: [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]],
  update(S, m, ph) {
    const A = Audio; if (!A.ready || !A.ctx) return;
    const c = A.ctx, t = c.currentTime, cp = camera.position;
    const inA = Cinema.camAud, near = inA > 0.01 ? inA : inCinema(cp.x, cp.z) ? 0.12 : 0;
    const k = ph === 'feature' || ph === 'credits' ? 1 : ph === 'trailers' ? 0.95 : ph === 'dim' ? 0.5 : ph === 'seating' || ph === 'out' ? 0.3 : 0;
    const want = near * k;
    if (!this.bus) {
      this.bus = c.createGain(); this.bus.gain.value = 0;
      this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 9000;
      this.bus.connect(this.f); this.f.connect(A.sfx);
    }
    this.bus.gain.setTargetAtTime(want, t, 0.5);
    this.f.frequency.setTargetAtTime(inA > 0.5 ? 9000 : 700, t, 0.3);
    if (want < 0.01 || !S) { this.next = 0; return; }
    if (this.next < t) this.next = t + 0.05;
    const kind = ph === 'feature' || ph === 'credits' ? S.F.kind : ph === 'trailers' ? 'trailer' : 'lounge';
    const beat = kind === 'action' ? 60 / 128 / 2 : kind === 'comedy' ? 60 / 116 / 2 : kind === 'trailer' ? 60 / 90 / 2 : 60 / 72;
    // (a cut in the trailers: a deep hit)
    const cut = ph === 'trailers' ? Math.floor((m - CN_PH.trailers) / 1.15) : null;
    if (cut !== null && cut !== this.lastCut) { this.lastCut = cut; this.braam(t + 0.02); }
    while (this.next < t + 0.35) { this.note(this.next, kind, this.n++); this.next += beat; }
  },
  bus2() { return this.bus; },
  note(t, kind, n) {
    const A = Audio, b = this.bus, bar = Math.floor(n / 8) % 4;
    if (kind === 'action') {
      const ch = this.MINOR[bar];
      A.tone(t, ch[0] / 4, 0.2, 0.09, 'square', b, 0.004);
      if (n % 4 === 2) A.noise(t, 0.12, 0.05, 'bandpass', 1800, 0.8, null, b);
      if (n % 2 === 0) A.noise(t, 0.04, 0.02, 'highpass', 7000, 0.7, null, b);
      if (n % 8 === 0) for (const f of ch) A.tone(t, f, 1.9, 0.012, 'sawtooth', b, 0.3);
    } else if (kind === 'drama') {
      const ch = this.MINOR[Math.floor(n / 4) % 4];
      if (n % 4 === 0) for (const f of ch) A.tone(t, f / 2, 3.4, 0.022, 'triangle', b, 0.9);
      if (n % 4 === 1 || (n % 8 === 3)) A.tone(t, ch[(n >> 1) % 3] * 2, 1.6, 0.018, 'sine', b, 0.01);
    } else if (kind === 'comedy') {
      const ch = this.MAJOR[bar];
      A.tone(t, ch[n % 3] * (n % 8 < 4 ? 2 : 1), 0.18, 0.03, 'triangle', b, 0.003);
      if (n % 2 === 0) A.tone(t, ch[0] / 2, 0.3, 0.05, 'sine', b, 0.005);
    } else if (kind === 'trailer') {
      if (n % 2 === 0) A.tone(t, 110, 0.08, 0.04, 'square', b, 0.002);
    } else {
      // (before the show: a slow, warm lounge tune)
      const ch = this.MAJOR[Math.floor(n / 4) % 4];
      if (n % 4 === 0) for (const f of ch) A.tone(t, f, 2.6, 0.012, 'triangle', b, 0.4);
      A.tone(t, ch[(n * 2) % 3] * 2, 0.5, 0.012, 'sine', b, 0.01);
    }
  },
  braam(t) {
    const A = Audio, b = this.bus;
    A.tone(t, 55, 2.4, 0.16, 'sawtooth', b, 0.02, 48); A.tone(t, 82.4, 2.2, 0.08, 'sawtooth', b, 0.02, 70);
    A.noise(t, 1.2, 0.06, 'lowpass', 400, 0.7, 120, b);
  },
};
