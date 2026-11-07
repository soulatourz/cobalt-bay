// ============================================================
// V67: playing together. Everyone who has the game's page open at the same time is in its room (the page's live
// connection: claude.use('room')). Each player's state goes out as their presence about 15 times a second, and
// everyone else's comes in and is drawn in this city: their character and their car where they really are, moving
// smoothly between the states that come in, a name over their head, a mark on the minimap and the map. Walk up to a
// friend's car and F rides in it beside them (they see you in their passenger seat); the phone sets the GPS to a
// friend or takes you straight to them; the clock and the weather follow whoever came in first.
// What stays each player's own: the traffic, the people, the police, money, cars and the save. Nobody can hurt
// anyone else: a friend in your city is untouchable there, as you are in theirs.
// Presence is anyone's to set and everyone's to read, so it works for a friend the game was shared with view-only;
// what comes in is someone else's input: checked, clamped, and drawn as text only. The offline copy, a page that
// can't connect, or nobody else here: none of this, and the game as before.
// ============================================================
const COOP = {
  rate: 1 / 15,        // s between the presences we send
  delay: 140,          // ms: others are drawn this far in the past, between two states that came in
  extra: 350,          // ms: past the last state, carried on along its way at most this long, then held
  keep: 40,            // states kept per player
  tagFar: 320,         // m: name tags out to here
  jump: 25,            // m: a move this big between two states is a jump (a teleport, a respawn): no gliding there
};
// (a name someone else sent, looked up in one of ours: only our own entries, never what every object has, like 'constructor')
const coopOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const Coop = {
  room: null, user: null, on: false, connected: false, myPeer: null, since: 0, myName: '',
  peers: new Map(),    // peer label -> one other player (R)
  seq: 0, sendT: 0, lookJS: '', lastCar: null, shots: 0, shot: null,
  follow: null,        // the peer the GPS is set to
  ride: null,          // riding in a friend's car: { R, v }
  host: null,          // whose clock and weather this city follows (null: our own)
  shareSky: true,      // follow the host's clock and weather (the phone turns it off)
  nameT: 0, tagEls: new Map(), tagBox: null,

  // ---------- connecting ----------
  async init() {
    this.since = Date.now();
    if (typeof window === 'undefined' || !window.claude || typeof window.claude.use !== 'function') return;
    let room = null, user = null;
    try { room = await window.claude.use('room'); } catch (e) { room = null; }
    if (!room) return;
    try { user = await window.claude.use('user'); } catch (e) { user = null; }
    this.room = room; this.user = user;
    if (user) { try { const me = await user.me(); this.myName = (me && me.name) || ''; } catch (e) { /* */ } }
    room.onPeers(ch => this.onPeers(ch), () => this.lost());
    room.onConnection(c => { this.connected = c; }, () => {});
    this.on = true;
    // (a gunshot of yours: the others hear it and see the flash, with your next presence)
    const fire = Shots.fire;
    Shots.fire = function (shooter, W, mx, my, mz, tx, ty, tz) { if (shooter === Player && Coop.on) Coop.onShot(W, mx, my, mz, tx, ty, tz); return fire.apply(this, arguments); };
  },
  // the room's gone for good (access withdrawn, the capability off): everyone else goes with it
  lost() { this.on = false; this.endRide(true); for (const R of [...this.peers.values()]) this.drop(R); this.peers.clear(); this.host = null; },

  // ---------- what we send: where we are and what we're doing ----------
  send() {
    const P = Player, v = P.vehicle, r1 = n => Math.round(n * 10) / 10, r2 = n => Math.round(n * 100) / 100, r3 = n => Math.round(n * 1000) / 1000;
    const st = this.ride ? 'ride' : v ? 'car' : P.rag || P.state === 'down' || P.state === 'fly' || P.state === 'getup' ? 'down' : P.state === 'swim' ? 'swim' : 'foot';
    const o = {
      v: 1, s: ++this.seq, t: Math.round(performance.now()), since: this.since, st,
      p: [r2(P.x), r2(P.y), r2(P.z), r3(P.h)], sp: r1(P.speed || 0),
      hl: Police.heatLevel | 0, hn: v && Input.state.horn ? 1 : 0, sh: this.shots,
      rd: this.ride ? this.ride.R.peer : null,
      hr: r3(Time.hour), ts: Time.speed, wx: Weather.kind, nm: (this.myName || '').slice(0, 40),
    };
    if (this.shot) { o.sw = this.shot.sw; o.sa = this.shot.sa; }
    // the car you're in, or the one you've just got out of (while it's still about)
    if (v) this.lastCar = v;
    const L = this.lastCar, c = v || (L && !L.removed && !L.dead && d2(L.x, L.z, P.x, P.z) < 250 * 250 ? L : null);
    // (px: someone's in its passenger seat, so nobody else can ride)
    o.car = c ? { ty: c.type, c: typeof c.color === 'string' ? c.color : null, p: [r2(c.x), r2(c.y), r2(c.z), r3(c.h)], st: r2(c.steer || 0), in: c === v ? 1 : 0, sir: c.siren ? 1 : 0, px: c.paxLook ? 1 : 0 } : null;
    // your look, when it's changed (new clothes, a haircut): it stays in the presence after that
    const lk = this.lookOut();
    if (lk.js !== this.lookJS) { this.lookJS = lk.js; o.lk = lk.o; }
    this.room.presence(o).catch(() => {});
  },
  lookOut() {
    const L = Player.look, o = {};
    for (const k in L) { const x = L[k]; if (x === undefined || typeof x === 'function') continue; o[k] = x; }
    let js = JSON.stringify(o);
    // (a lot of ink or a lot of grime: those go first, the presence has a size limit)
    if (js.length > 1600) { delete o.tat; delete o.stains; delete o.dirtSeed; js = JSON.stringify(o); }
    return { o, js };
  },
  onShot(W, mx, my, mz, tx, ty, tz) {
    const r1 = n => Math.round(n * 10) / 10;
    this.shots++;
    this.shot = { sw: String(W.sound || 'pistol').slice(0, 16), sa: [r1(mx), r1(my), r1(mz), r1(tx), r1(ty), r1(tz)] };
  },

  // ---------- what comes in ----------
  onPeers(ch) {
    for (const p of ch.peers) if (p.sameTab) { this.myPeer = p.peer; break; }
    for (const p of ch.left) { const R = this.peers.get(p.peer); if (R) { this.drop(R); this.peers.delete(p.peer); if (Game.state === 'play') HUD.toast(`${this.label(R)} has left the city`); } }
    for (const p of ch.joined) this.take(p);
    for (const p of ch.updated) this.take(p);
  },
  take(p) {
    // (yourself in this tab or another, and the session that published the page: not players)
    if (p.isMe || p.kind !== 'viewer') return;
    const pr = p.presence;
    if (!pr || pr.v !== 1 || !Array.isArray(pr.p)) return;   // (not in the game yet: still on the title screen)
    let R = this.peers.get(p.peer);
    if (!R) {
      R = { peer: p.peer, by: p.by, guest: !!p.guest, buf: [], offs: [], seq: -1, name: '', nm: '', color: '#5bc0ff', ped: null, car: null, carKey: '', look: null, lookJS: '', lookNew: false, hornT: 0, sh: null, cur: null, st: 'foot', since: Date.now(), hr: null, ts: 1 / 60, wx: null, hl: 0, hn: false, rd: null, paxFor: null };
      this.peers.set(p.peer, R);
      this.ingest(R, pr);
      this.names(true);
      if (Game.state === 'play') HUD.toast(`${this.label(R)} is in the city: ${districtName(R.cur ? R.cur.x : pr.p[0], R.cur ? R.cur.z : pr.p[2]) || 'nearby'}. The phone (I) has them under Friends.`);
      return;
    }
    if (pr.s === R.seq) return;
    this.ingest(R, pr);
  },
  ingest(R, pr) {
    const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? clamp(v, lo, hi) : d);
    const p = pr.p, now = performance.now(), st = num(pr.t, -1e12, 1e12, now);
    R.seq = pr.s;
    // their clock to ours: the smallest gap lately is the trip with the least delay on it
    R.offs.push(now - st); if (R.offs.length > 60) R.offs.shift();
    let off = Infinity; for (const o of R.offs) if (o < off) off = o;
    const prev = R.buf[R.buf.length - 1];
    const S = {
      lt: Math.max(st + off, prev ? prev.lt + 1 : -Infinity),
      x: num(p[0], -600, W + 1200, 0), y: num(p[1], -60, 600, 0), z: num(p[2], -600, H + 1200, 0), h: num(p[3], -20, 20, 0),
      st: ['foot', 'car', 'ride', 'down', 'swim'].includes(pr.st) ? pr.st : 'foot', sp: num(pr.sp, 0, 150, 0), car: this.carIn(pr.car, num),
    };
    R.buf.push(S); if (R.buf.length > COOP.keep) R.buf.shift();
    R.st = S.st; R.hl = num(pr.hl, 0, 5, 0) | 0; R.hn = pr.hn === 1; R.rd = typeof pr.rd === 'string' ? pr.rd.slice(0, 64) : null;
    R.hr = num(pr.hr, 0, 23.99, null); R.ts = num(pr.ts, 0, 1, 1 / 60); R.wx = typeof pr.wx === 'string' && coopOwn(WX, pr.wx) ? pr.wx : null;
    { const sn = num(pr.since, -1e15, 1e15, NaN), now2 = Date.now(); R.since = sn > now2 - 12 * 3600e3 && sn < now2 + 60e3 ? sn : Math.max(R.since, now2); }
    R.nm = typeof pr.nm === 'string' ? pr.nm.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 40) : '';
    if (pr.lk && typeof pr.lk === 'object') {
      const js = JSON.stringify(pr.lk);
      if (js !== R.lookJS) { R.lookJS = js; R.look = this.cleanLook(pr.lk); R.lookNew = true; }
    }
    // their shots since the last state: heard and seen here
    if (typeof pr.sh === 'number' && isFinite(pr.sh)) {
      if (R.sh !== null && pr.sh > R.sh) this.theirShots(R, Math.min(3, pr.sh - R.sh), pr.sw, pr.sa);
      R.sh = pr.sh;
    }
  },
  carIn(c, num) {
    if (!c || typeof c !== 'object' || typeof c.ty !== 'string' || !coopOwn(VTYPES, c.ty) || !Array.isArray(c.p)) return null;
    return {
      ty: c.ty, c: typeof c.c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.c) ? c.c : null,
      x: num(c.p[0], -600, W + 1200, 0), y: num(c.p[1], -60, 600, 0), z: num(c.p[2], -600, H + 1200, 0), h: num(c.p[3], -20, 20, 0),
      st: num(c.st, -1, 1, 0), in: c.in === 1, sir: c.sir === 1, px: c.px === 1,
    };
  },
  // someone else's look: only the fields ours has, each the same kind of thing (anything else is dropped), then filled in
  // (the words a look can have, field by field: everything this game's own looks use, from a few hundred made up at
  // random and yours; a colour is any colour. Anything else could leave a figure without a part to draw)
  lookVals() {
    if (this._lv) return this._lv;
    const V = {}, add = (L) => { for (const k in L) if (typeof L[k] === 'string') (V[k] = V[k] || new Set()).add(L[k]); };
    for (let i = 0; i < 400; i++) { try { add(randomLook()); } catch (e) { break; } }
    add(Player.look);
    return (this._lv = V);
  },
  cleanLook(L) {
    const ref = Player.look, o = {}, V = this.lookVals();
    for (const k in ref) {
      if (!(k in L)) continue;
      const a = ref[k], b = L[k];
      if (typeof a === 'string' || (a === null && typeof b === 'string')) { if (typeof b === 'string' && (/^#[0-9a-fA-F]{6}$/.test(b) || (V[k] && V[k].has(b)))) o[k] = b; }
      else if (typeof a === 'number' || (a === null && typeof b === 'number')) { if (typeof b === 'number' && isFinite(b)) o[k] = clamp(b, -10, 10); }
      else if (typeof a === 'boolean') { if (typeof b === 'boolean') o[k] = b; }
      else if (Array.isArray(a)) { if (Array.isArray(b) && b.length <= 12 && b.every(x => typeof x === 'number' && isFinite(x))) o[k] = b.map(x => clamp(x, -10, 10)); }
      else if (a === null && b === null) o[k] = null;
    }
    for (const k of ['height', 'build']) if (typeof o[k] === 'number') o[k] = clamp(o[k], 0.7, 1.4);
    try { return fillLook(o); } catch (e) { return fillLook(null); }
  },
  // the names over their heads: theirs as the platform shows them to you (its profiles), else the name they sent
  names(now) {
    if (!this.user || !(now || this.nameT <= 0)) return;
    this.nameT = 10;
    const ids = [...this.peers.values()].map(R => R.by).filter(Boolean);
    if (!ids.length) return;
    this.user.profiles(ids).then(ps => {
      for (const R of this.peers.values()) { const q = R.by && ps[R.by]; if (q) { if (q.name) R.name = q.name; if (q.color) R.color = q.color; } }
    }).catch(() => {});
  },
  label(R) { return R.name || R.nm || 'Your friend'; },
  // (for the prompt line, which is HTML: a name is someone else's text, so never markup)
  esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); },

  // ---------- each frame ----------
  update(dt) {
    if (!this.on) return;
    if (Game.state !== 'play') return;
    this.sendT -= dt;
    if (this.sendT <= 0) { this.sendT = COOP.rate; this.send(); }
    this.nameT -= dt; this.names(false);
    const T = performance.now() - COOP.delay;
    for (const R of this.peers.values()) this.place(R, T, dt);
    this.passengers();
    this.rideTick(dt);
    this.sky(dt);
    this.followTick(dt);
    this.tags();
  },
  // where they are at time T: between the two states round it, or carried on a little past the last
  sample(R, T) {
    const B = R.buf, n = B.length;
    if (!n) return null;
    if (T <= B[0].lt || n === 1) return B[0];
    for (let i = n - 1; i > 0; i--) {
      const a = B[i - 1], b = B[i];
      if (T >= a.lt) {
        if (T <= b.lt) return this.mix(a, b, (T - a.lt) / Math.max(1, b.lt - a.lt));
        break;
      }
    }
    const a = B[n - 2], b = B[n - 1];
    return this.mix(a, b, 1 + Math.min(T - b.lt, COOP.extra) / Math.max(1, b.lt - a.lt));
  },
  mix(a, b, k) {
    const jump = Math.hypot(b.x - a.x, b.z - a.z) > COOP.jump || a.st !== b.st && (a.st === 'car' || b.st === 'car');
    if (jump || k >= 1.0001 && b.sp < 0.3) k = Math.min(k, 1);
    if (jump) k = 1;
    const L = (u, v) => u + (v - u) * k;
    const o = { x: L(a.x, b.x), y: L(a.y, b.y), z: L(a.z, b.z), h: a.h + wrapAngle(b.h - a.h) * k, st: k < 0.5 ? a.st : b.st, sp: b.sp, car: b.car };
    const ca = a.car, cb = b.car;
    if (ca && cb && ca.ty === cb.ty && !jump && Math.hypot(cb.x - ca.x, cb.z - ca.z) < COOP.jump * 2) {
      o.car = Object.assign({}, cb, { x: L(ca.x, cb.x), y: L(ca.y, cb.y), z: L(ca.z, cb.z), h: ca.h + wrapAngle(cb.h - ca.h) * k, st: L(ca.st, cb.st) });
    }
    return o;
  },
  place(R, T, dt) {
    const S = this.sample(R, T);
    if (!S) return;
    R.cur = S;
    const inCar = S.st === 'car' && !!(S.car && S.car.in), riding = S.st === 'ride';
    // their car, where it is (with them at the wheel, or parked where they left it)
    if (S.car) { this.ensureCar(R, S.car); this.poseCar(R, S.car, dt, inCar); } else this.dropCar(R);
    // them, on their feet (not while they're in a car)
    if (!inCar && !riding && R.look) this.ensurePed(R, S); else this.dropPed(R);
    if (R.ped) { const p = R.ped; p.rx = S.x; p.ry = S.y; p.rz = S.z; p.rh = S.h; p.rdown = S.st === 'down'; }
    // their horn
    if (R.hn && R.car && inCar) { R.hornT -= dt; if (R.hornT <= 0) { R.hornT = 0.42; Audio.horn(R.car.x, R.car.z, 0.45); } } else R.hornT = 0;
  },
  ensurePed(R, S) {
    if (R.ped && !R.ped.removed && !R.lookNew) return;
    this.dropPed(R);
    R.lookNew = false;
    let p;
    // (a look this game can't draw after all: someone ordinary instead)
    try { p = Peds.spawnAt(S.x, S.z, { look: R.look, state: 'remote', h: S.h, noMind: true, tag: 'remote' }); } catch (e) { R.look = fillLook(null); p = Peds.spawnAt(S.x, S.z, { look: R.look, state: 'remote', h: S.h, noMind: true, tag: 'remote' }); }
    p.remote = R; p.maxHp = p.hp = 1e6; p.curious = false;
    p.rx = S.x; p.ry = S.y; p.rz = S.z; p.rh = S.h; p.y = S.y;
    // (untouchable here: what happens to them happens in their own city)
    p.knock = p.shot = p.die = p.takeHit = p.shove = () => 0;
    p.fadeIn();
    R.ped = p;
    if (R.car && R.car.drv) { Humans.release(R.car.drv.slot); R.car.drv = null; }
  },
  dropPed(R) { if (R.ped) { if (!R.ped.removed) R.ped.remove(); R.ped = null; } },
  // (Peds, for someone in the 'remote' state: straight to where they are)
  pedAi(p, dt) {
    const R = p.remote;
    if (!R || this.peers.get(R.peer) !== R) { p.remove(); return; }
    p.x = p.rx; p.z = p.rz; p.wantH = p.rh;
    p.crouched = !!p.rdown;
  },
  ensureCar(R, C) {
    const key = C.ty + (C.c || '');
    if (R.car && !R.car.removed && R.carKey === key) return;
    this.dropCar(R);
    const v = Vehicles.spawn(C.ty, C.x, C.z, C.h, Object.assign({ y: C.y }, C.c ? { color: C.c } : {}));
    v.remote = R; v.missionCar = true; v.traffic = false; v.ai = null; v.locked = true; v.alarm = false; v.parked = false;
    v.hideDriver = true; v.driver = null;
    // (untouchable here too: no dents, no damage, no exploding)
    v.onImpact = () => {};
    R.car = v; R.carKey = key;
  },
  dropCar(R) {
    const v = R.car;
    if (!v) return;
    if (this.ride && this.ride.v === v) this.endRide(true);
    if (!v.removed) v.remove();
    R.car = null; R.carKey = '';
  },
  poseCar(R, C, dt, inCar) {
    const v = R.car, px = v.x, pz = v.z;
    v.x = C.x; v.z = C.z; v.h = C.h; v.y = C.y;
    const far = Math.hypot(v.x - px, v.z - pz) > COOP.jump, k = 1 / Math.max(dt, 1e-3);
    // (how fast it's going, for its wheels and for whatever it runs into)
    v.vx = far ? 0 : (v.x - px) * k; v.vz = far ? 0 : (v.z - pz) * k; v.w = 0; v.vy = 0;
    v.steer = C.st; v.siren = C.sir; v.onGround = true; v.onDeck = C.y > groundHeight(C.x, C.z) + 0.6; v.asleep = false;
    v.health = 1000; v.dead = false; v.burn = 0;
    if (inCar) {
      // (and in new clothes, if they've changed at the wheel)
      if (v.driver !== 'npc' || (R.look && v.drvLook !== R.look)) { if (v.drv) { Humans.release(v.drv.slot); v.drv = null; } v.drvLook = R.look; }
      v.driver = 'npc'; v.hideDriver = false;
    } else { v.driver = null; v.hideDriver = true; }
  },
  // their gunshots: the bang, the flash and the tracer where they fired (nothing hit here: it happened in their city)
  theirShots(R, n, sw, sa) {
    if (!Array.isArray(sa) || sa.length !== 6 || !sa.every(x => typeof x === 'number' && isFinite(x))) return;
    const [mx, my, mz, tx, ty, tz] = sa;
    if (d2(mx, mz, Player.x, Player.z) > 400 * 400) return;
    const kind = typeof sw === 'string' && /^[a-z]{2,16}$/.test(sw) && Audio.GUNS && coopOwn(Audio.GUNS, sw) ? sw : 'pistol';
    const dx = tx - mx, dy = ty - my, dz = tz - mz, l = Math.hypot(dx, dy, dz) || 1;
    for (let i = 0; i < n; i++) Game.later(i * 0.09, () => {
      FX.muzzle(mx, my, mz, dx / l, dy / l, dz / l, 1);
      Shots.flash(mx, my, mz);
      Tracers.add(mx, my, mz, tx, ty, tz, 0.028);
      Audio.gunshot(kind, mx, mz, false);
    });
  },
  // (someone riding with someone: in that car's passenger seat. With you: in yours)
  passengers() {
    const mine = Player.vehicle;
    for (const R of this.peers.values()) {
      let want = null;
      if (R.st === 'ride' && R.rd && R.look) {
        if (R.rd === this.myPeer && mine) want = mine;
        else { const D = this.peers.get(R.rd); if (D && D.car) want = D.car; }
        if (want && !this.canCarry(want)) want = null;
      }
      if (R.paxFor && R.paxFor !== want) { if (!R.paxFor.removed && R.paxFor.paxLook === R.look) R.paxFor.clearPassenger(); R.paxFor = null; }
      // (an empty seat only: someone already beside you, a date say, keeps it)
      if (want && !want.paxLook) { want.setPassenger(R.look); R.paxFor = want; }
      else if (want && want.paxLook === R.look) R.paxFor = want;
    }
  },
  drop(R) {
    if (this.ride && this.ride.R === R) this.endRide(true);
    if (R.paxFor && !R.paxFor.removed && R.paxFor.paxLook === R.look) R.paxFor.clearPassenger();
    R.paxFor = null;
    this.dropPed(R); this.dropCar(R);
    if (this.follow === R.peer) { this.follow = null; if (Game.waypoint && Game.waypoint.coop === R.peer) Game.waypoint = null; }
    const el = this.tagEls.get(R.peer); if (el) { el.remove(); this.tagEls.delete(R.peer); }
  },

  // ---------- riding with a friend ----------
  // how far (squared) from (x, z) to the car's sides: the same reach as getting into any car
  boxD2(v, x, z) {
    const sh = Math.sin(v.h), ch = Math.cos(v.h), dx = x - v.cx, dz = z - v.cz;
    const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch, qx = clamp(lx, -v.t.Wd / 2, v.t.Wd / 2), qz = clamp(lz, -v.t.L / 2, v.t.L / 2);
    return (lx - qx) ** 2 + (lz - qz) ** 2;
  },
  carNear() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot' || this.ride || Acts.cur) return null;
    let best = null, bd = 3.2 * 3.2;
    for (const R of this.peers.values()) {
      const v = R.car;
      if (!v || v.removed || !this.canCarry(v) || !R.cur || R.cur.st !== 'car' || !(R.cur.car && R.cur.car.in) || Math.abs(v.y - P.y) > 2.5) continue;
      const dd = this.boxD2(v, P.x, P.z);
      if (dd < bd) { bd = dd; best = R; }
    }
    // (another car nearer to you than theirs: F gets into that one, as ever)
    if (best) { const nv = Vehicles.nearestEnterable(P.x, P.z, 3.2); if (nv && !nv.dead && this.boxD2(nv, P.x, P.z) < bd) return null; }
    return best;
  },
  // (a seat beside them to ride in: a car, or a helicopter with its two seats side by side, as for a date; not a
  // motorbike, a boat, a tank or a plane)
  canCarry(v) { return !v.dead && !v.t.moto && (!v.t.air || (v.t.air === 'heli' && Math.abs(v.model.seat[0]) > 0.3)) && !v.t.tracked && !v.t.boat; },
  // (their passenger seat taken: by someone of theirs, or another friend riding with them)
  seatTaken(R) { return !!(R.cur && R.cur.car && R.cur.car.px); },
  prompt(key) {
    if (!this.on) return null;
    const R = this.carNear();
    if (!R) return null;
    const nm = this.esc(this.label(R));
    return this.seatTaken(R) ? `${nm}'s ${R.car.t.name}: someone's in the passenger seat` : `${key('F')} Ride with ${nm}`;
  },
  interact() {
    if (!this.on) return false;
    const R = this.carNear();
    if (!R) return false;
    if (this.seatTaken(R)) { HUD.toast(`Someone's already riding with ${this.label(R)}`); return true; }
    return this.startRide(R);
  },
  startRide(R) {
    const v = R.car, P = Player;
    if (!v || v.removed) return false;
    if (Police.heatLevel > 0) { HUD.toast(`Not with the police after you: you'd bring them to ${this.label(R)}`); return true; }
    if (!Acts.start({ name: 'Riding', smooth: true, steps: [{
      label: `With ${this.label(R)}`, dur: 1e6, x: v.cx, z: v.cz, h: v.h, y: v.y, cam: v.h + Math.PI, pitch: 0.2, view: { dist: 9.5, ty: 1.9, side: 0 },
      enter: () => { if (P.slot >= 0) { Humans.release(P.slot); P.slot = -1; } },
      drive: (an) => { an.seat = 1; return 0; },
      prompt: (key) => `Riding with ${this.esc(this.label(R))} &nbsp; ${key('E')} Get out`,
    }], done: () => this.endRide(false), cancel: () => this.endRide(true) })) return false;
    v.setPassenger(P.look);
    this.ride = { R, v };
    Player.riding = v;
    Audio.door(true, v.x, v.z);
    return true;
  },
  rideTick(dt) {
    const Rd = this.ride;
    if (!Rd) return;
    const v = Rd.v, R = Rd.R, P = Player;
    // (the car's gone, or they've got out: you get out too)
    if (!v || v.removed || R.car !== v || !R.cur || R.cur.st !== 'car') { if (Acts.cur) Acts.finish(false); else this.endRide(false); return; }
    if (v.paxLook !== P.look) v.setPassenger(P.look);
    P.x = v.cx; P.z = v.cz; P.y = v.y; P.h = v.h;
    CameraRig.yaw = dampAngle(CameraRig.yaw, v.h + Math.PI, 1.6, dt);
  },
  endRide(abort) {
    const Rd = this.ride, P = Player;
    if (!Rd) return;
    this.ride = null; Player.riding = null;
    if (P.slot < 0) P.slot = Humans.alloc(P.look);
    const v = Rd.v;
    if (v && !v.removed) {
      if (v.paxLook === P.look) v.clearPassenger();
      // out on the passenger side
      const [x, z] = v.local(-(v.t.Wd / 2 + 0.75), 0.3);
      P.place(x, z, v.h + Math.PI / 2, v.y);
      CameraRig.yaw = v.h + Math.PI / 2 + Math.PI; CameraRig.pitch = 0.18;
    }
    if (P.state === 'act') P.state = 'foot';
  },

  // ---------- the clock and the weather: whoever came in first ----------
  sky(dt) {
    // (the one here longest: the earliest in, then the smallest label, so everyone picks the same one)
    let best = null;
    for (const R of this.peers.values()) if (R.hr !== null && (!best || R.since < best.since || (R.since === best.since && R.peer < best.peer))) best = R;
    const me = { since: this.since, peer: this.myPeer || '' };
    const host = best && (best.since < me.since || (best.since === me.since && best.peer < me.peer)) ? best : null;
    if ((host && host.peer) !== (this.host && this.host.peer)) {
      if (host && this.shareSky && Game.state === 'play') HUD.toast(`The clock and the weather follow ${this.label(host)}'s, who was here first`);
      if (!host) Weather.left = Math.min(Weather.left, 2);
    }
    this.host = host;
    if (!host || !this.shareSky) return;
    // the clock: straight to theirs (forward across midnight with the day, back without it), then kept there
    let d = host.hr - Time.hour;
    if (d > 12) d -= 24; else if (d < -12) d += 24;
    if (Math.abs(d) > 0.02) {
      if (d > 0) Time.addHours(d);
      else { Time.hour += d; if (Time.hour < 0) { Time.hour += 24; Save.d.day = Math.max(0, (Save.d.day || 0) - 1); } }
    }
    // (the clock's speed is every copy's own, the same everywhere: only the hour is shared, so nobody else's numbers
    // can run anyone's clock, or the people's sense of time, fast or slow)
    // the weather: theirs (while the setting is the live sky), and it stays till they change it
    if (host.wx && (Save.d.settings.weather || 'live') === 'live') {
      if (Weather.kind !== host.wx) Weather.set(host.wx);
      Weather.left = 999;
    }
  },

  // ---------- finding each other ----------
  followTick(dt) {
    if (!this.follow) return;
    const R = this.peers.get(this.follow), wp = Game.waypoint;
    // (reached them, or the waypoint's been cleared or moved: done)
    if (!R || !R.cur || !wp || wp.coop !== R.peer) { this.follow = null; return; }
    this.followT = (this.followT || 0) - dt;
    if (this.followT <= 0) { this.followT = 1; wp.x = R.cur.x; wp.z = R.cur.z; }
  },
  setFollow(R) {
    if (this.follow === R.peer) { this.follow = null; if (Game.waypoint && Game.waypoint.coop === R.peer) Game.waypoint = null; HUD.toast('GPS cleared'); return; }
    this.follow = R.peer; this.followT = 0;
    Game.waypoint = { x: R.cur.x, z: R.cur.z, name: this.label(R), coop: R.peer };
    HUD.toast(`GPS: ${this.label(R)}, ${Units.dist(Math.hypot(R.cur.x - Player.x, R.cur.z - Player.z))} away`);
  },
  // straight to them: beside them on the sidewalk, or your car at the curb near them
  goTo(R) {
    const PL = Player, S = R.cur;
    if (!S) return;
    if (Police.heatLevel > 0) { HUD.toast(`Not with the police after you: lose them first`); return; }
    if (this.ride) { HUD.toast(`You're with ${this.label(this.ride.R)}`); return; }
    if (Acts.cur || Game.over || PL.state === 'swim') { HUD.toast('Not right now'); return; }
    const v = PL.vehicle;
    let x = S.x, z = S.z, h = S.h;
    const y = S.y;
    if (v) {
      // (in a car: on a clear stretch of road near them, facing them)
      const spot = Missions.roadSpot(S.x, S.z, 10, 40, S.x, S.z);
      if (!spot) { HUD.toast('No road near them'); return; }
      Acts.fade(1);
      Game.later(0.45, () => { v.x = spot.x; v.z = spot.z; v.h = spot.h; v.vx = v.vz = v.w = 0; v.y = groundHeight(spot.x, spot.z); v.onDeck = false; CameraRig.yaw = spot.h + Math.PI; Game.later(0.15, () => Acts.fade(0)); });
    } else {
      // (on foot: a step from them, where there's room)
      for (let k = 0; k < 12; k++) { const a = S.h + Math.PI / 2 + k * 0.6, r = 1.6 + (k >> 2) * 0.8, tx = S.x + Math.sin(a) * r, tz = S.z + Math.cos(a) * r; if (pointFree(tx, tz, 0.4, S.y)) { x = tx; z = tz; h = Math.atan2(S.x - tx, S.z - tz); break; } }
      Acts.fade(1);
      Game.later(0.45, () => { PL.place(x, z, h, y); CameraRig.yaw = h + Math.PI; Game.later(0.15, () => Acts.fade(0)); });
    }
    this.follow = null;
    if (Game.waypoint && Game.waypoint.coop) Game.waypoint = null;
  },

  // ---------- the phone: Friends ----------
  phoneRow(D, P, opt) {
    if (!this.on || !this.peers.size) return;
    const L = [...this.peers.values()];
    opt({ text: `Friends here (${L.length})`, fn: () => { P.view = 'coop'; D.renderPhone(); } }, L.map(R => this.label(R)).join(', ').slice(0, 60));
  },
  phoneView(D, P, add, opt) {
    add('phH', 'Friends in the city');
    const L = [...this.peers.values()];
    if (!L.length) add('phEmpty', 'Nobody else is here right now. Anyone you share the game with, who has it open at the same time, turns up here.');
    for (const R of L.slice(0, 4)) {
      const S = R.cur, d = S ? Math.hypot(S.x - Player.x, S.z - Player.z) : 0;
      const where = S ? `${districtName(S.x, S.z) || 'the city'} · ${Units.dist(d)}${S.st === 'car' ? ' · driving' : S.st === 'ride' ? ' · riding' : ''}${R.hl ? ` · ${R.hl}★` : ''}` : 'on the way';
      opt({ text: `Go to ${this.label(R)}`, fn: () => { D.closePhone(); this.goTo(R); }, dis: !S }, where);
      opt({ text: this.follow === R.peer ? `Clear the GPS to ${this.label(R)}` : `GPS to ${this.label(R)}`, fn: () => { this.setFollow(R); D.renderPhone(); }, dis: !S });
    }
    if (this.host) opt({ text: this.shareSky ? `Clock and weather: ${this.label(this.host)}'s` : 'Clock and weather: your own', fn: () => { this.shareSky = !this.shareSky; if (!this.shareSky) Weather.left = Math.min(Weather.left, 2); D.renderPhone(); } }, this.shareSky ? 'Tap for your own' : `Tap to follow ${this.label(this.host)}'s`);
    opt({ text: 'Back', fn: () => D.phBack() });
  },

  // ---------- on the maps ----------
  drawMM(g, at, half) {
    if (!this.on) return;
    for (const R of this.peers.values()) {
      const S = R.cur; if (!S) continue;
      let [x, y] = at(S.x, S.z);
      const dx = x - half, dy = y - half, dd = Math.hypot(dx, dy), lim = half - 9;
      if (dd > lim) { x = half + dx / dd * lim; y = half + dy / dd * lim; }
      g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.fillStyle = R.color || '#5bc0ff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#f2efe6'; g.stroke();
      g.fillStyle = '#0b0f15'; g.font = '800 9px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText((this.label(R)[0] || '?').toUpperCase(), x, y + 0.5);
    }
  },
  drawMap(g, S) {
    if (!this.on) return;
    for (const R of this.peers.values()) {
      const C = R.cur; if (!C) continue;
      const [sx, sy] = S(C.x, C.z);
      g.beginPath(); g.arc(sx, sy, 9, 0, TAU); g.fillStyle = R.color || '#5bc0ff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#f2efe6'; g.stroke();
      g.font = '800 15px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.lineWidth = 4; g.strokeStyle = 'rgba(8,10,16,.8)'; g.strokeText(this.label(R), sx + 13, sy); g.fillStyle = '#f2efe6'; g.fillText(this.label(R), sx + 13, sy);
    }
  },

  // ---------- name tags ----------
  tags() {
    if (!this.tagBox) { this.tagBox = document.createElement('div'); this.tagBox.id = 'coopTags'; document.body.appendChild(this.tagBox); }
    const v3 = this._v3 || (this._v3 = new THREE.Vector3()), cx = camera.position.x, cz = camera.position.z;
    for (const R of this.peers.values()) {
      let el = this.tagEls.get(R.peer);
      if (!el) { el = document.createElement('div'); el.className = 'coopTag'; el.innerHTML = '<span class="nm"></span><span class="ds"></span>'; this.tagBox.appendChild(el); this.tagEls.set(R.peer, el); }
      const S = R.cur, inCar = S && (S.st === 'car' || S.st === 'ride');
      const o = !S ? null : S.st === 'ride' ? (this.peers.get(R.rd) || {}).car || (R.rd === this.myPeer ? Player.vehicle : null) : inCar && R.car ? R.car : R.ped;
      if (!o || o.removed || (this.ride && this.ride.R === R)) { el.hidden = true; continue; }
      const top = o.t ? o.y + (o.t.H || 1.5) + 0.7 : o.y + 2.15;
      v3.set(o.x, top, o.z).project(camera);
      const dd = Math.hypot(o.x - cx, o.z - cz);
      if (v3.z > 1 || Math.abs(v3.x) > 1.02 || Math.abs(v3.y) > 1.02 || dd > COOP.tagFar) { el.hidden = true; continue; }
      el.hidden = false;
      el.children[0].textContent = this.label(R);
      el.children[1].textContent = dd > 40 ? Units.dist(dd) : '';
      el.style.borderColor = R.color || '#5bc0ff';
      el.style.transform = `translate(-50%, -100%) translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px)`;
    }
  },
};
