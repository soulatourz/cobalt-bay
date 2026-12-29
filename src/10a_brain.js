// ============================================================
// The brain: a small, rule-based mind for everyone on the street.
//  - Personality (seeded): bravery, temper, curiosity, chattiness, 0..1. Every reaction is shaped by them.
//  - Needs that drift through the day: hunger, energy, fun, social (1 = fine). When one runs low the person picks
//    a nearby everyday-life activity that fixes it (a food cart or café, a bench or home, a shop or club, a
//    friend), scored by need, distance and the hour. They re-think every 2-5 s, staggered, and only within
//    ~120 m of the player (further off they carry on with whatever they were doing).
//  - Home and work anchors and a day by role: the commute, work, lunch, errands, home in the evening,
//    nightlife for some. Regulars (shop staff, cart vendors, bouncers, neighbours, the man asking for change
//    on the corner) keep who they are when they despawn and come back: the same face, temper and memory.
//  - Perception: a sight cone (70 degrees either side, 25 m by day, 12 m at night, blocked by buildings) and
//    hearing (gunshots ~80 m, crashes ~40 m, shouting ~15 m).
//  - Reactions: flee, cower, hands up at gunpoint (and hand over their cash if you keep it on them), film it on
//    their phone, call the police (the heat comes after the call, unless you stop the caller), shout at a car
//    that nearly hit them, fight back if they're tough and provoked.
//  - Memory of the player: an opinion and the last few incidents (hit, robbed, helped, bumped, gave money).
//    Regulars greet you or avoid you. Witnesses tell the people around them, and a block remembers a shootout
//    for a few in-game days.
//  - Friends recognise each other, stop to chat, and sometimes walk on together.
// Named characters from other modules plug in through Brain.registerCharacter / Brain.adopt (see docs/BRAIN.md).
// ============================================================
const BRAIN_R = 120;                         // full thinking within this distance of the player
const SIGHT_COS = Math.cos(70 * Math.PI / 180);
const HEAR_R = { suppressed: 10, gunshot: 80, marksman: 110, explosion: 110, crash: 40, shout: 15, scream: 25, horn: 16, alarm: 40 };
// what each kind of incident by the player means: how frightening it is (0..1), what it does to opinion
// (seeing it and being on the end of it), how readily people call it in, and the crime it is when called in
const BRAIN_INC = {
  shots:     { sev: 0.75, see: -0.3, call: 0.55, crime: 'shots' },
  shootPed:  { sev: 0.95, see: -0.55, call: 0.85, crime: 'shootPed' },
  killPed:   { sev: 1.0, see: -0.7, call: 0.95, crime: 'killPed' },
  explosion: { sev: 0.9, see: -0.4, call: 0.8, crime: 'explosion' },
  punch:     { sev: 0.35, see: -0.15, call: 0.25, crime: 'punch' },
  hitPed:    { sev: 0.6, see: -0.35, call: 0.6, crime: 'hitPed' },
  carjack:   { sev: 0.5, see: -0.3, call: 0.55, crime: 'carjack' },
  mugging:   { sev: 0.6, see: -0.4, call: 0.65, crime: 'mugging' },
  brandish:  { sev: 0.55, see: -0.15, call: 0.25, crime: 'brandish' },
  alarm:     { sev: 0.3, see: -0.05, call: 0.25, crime: 'alarm' },
  holdup:    { sev: 0.7, see: -0.5, call: 0.7, crime: 'holdup' },
  theft:     { sev: 0.4, see: -0.25, call: 0.45, crime: 'theft' },
};
// the people made to play a part at a place (the hotel, the pier, the shops and the rest): a mind held to the part
// the reactions (states someone's in while they're reacting to something)
const BRAIN_LIVE = new Set(['flee', 'cower', 'film', 'watch', 'call', 'handsup', 'chase']);
const BRAIN_SCRIPTED = new Set(['hotel', 'pier', 'marina', 'bowl', 'cinema', 'metro', 'garage', 'dealer', 'parking', 'impound', 'drive', 'market']);
// a car worth looking at (by type): the exotics stop people in their tracks, the rest less so
const CAR_WOW = { hyper: 1, super: 1, ombra: 1, orafo: 1, coupe: 0.6, sports: 0.6, ssedan: 0.5, muscle: 0.4, suv: 0.3 };
// what happens to someone's opinion of you when it happens to them
const BRAIN_OP = { hit: -0.45, robbed: -0.8, threatened: -0.35, bumped: -0.07, nearmiss: -0.12, scared: -0.18, helped: 0.45, money: 0.3, bought: 0.035, greeted: 0.015 };
// the day, by role: [from, to, plan]
const BRAIN_DAY = {
  worker:  [[0, 6.5, 'home'], [6.5, 9, 'commute'], [9, 12, 'work'], [12, 13.3, 'lunch'], [13.3, 17, 'work'], [17, 19, 'errands'], [19, 23, 'evening'], [23, 24, 'home']],
  student: [[0, 1.5, 'night'], [1.5, 9.5, 'home'], [9.5, 15, 'work'], [15, 19, 'free'], [19, 24, 'night']],
  retired: [[0, 7, 'home'], [7, 10, 'walk'], [10, 12, 'errands'], [12, 13.5, 'lunch'], [13.5, 18, 'free'], [18, 24, 'home']],
  night:   [[0, 6, 'work'], [6, 7.5, 'commute'], [7.5, 15, 'home'], [15, 19, 'errands'], [19, 21.5, 'free'], [21.5, 22, 'commute'], [22, 24, 'work']],
  idle:    [[0, 2, 'night'], [2, 10, 'home'], [10, 24, 'free']],
};
// a stable 32-bit hash of a string or number (FNV-1a)
function brainHash(v) {
  const s = String(v);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
const _bv = { x: 0, z: 0 };
const _bDiag = [[18, 18], [-18, 18], [18, -18], [-18, -18]];
// what each kind of food cart sells you (in LIFE_CARTS order): [what, price, health, how it is]
const CART_FOOD = [['a hot dog', 5, 15, 'A hot dog with everything.'], ['tacos', 6, 18, 'Three tacos, extra salsa.'], ['an ice cream', 4, 8, 'Two scoops. It\'s melting already.'],
  ['a coffee', 3, 6, 'Strong and hot. Exactly right.'], ['a fruit cup', 4, 10, 'Mango, lime and chili.'], ['an elote', 4, 10, 'Corn on a stick, cheese and chili.']];

const _brainShops = [];
const Brain = {
  on: true, list: [], next: 0, frameThinks: 0, calls: [], incidents: [], incId: 0, spots: new Map(), spotCell: 48,
  stats: { thinks: 0, goals: {}, reactions: {}, calls: 0, reports: 0, cancelled: 0, robbed: 0, meets: 0, nearmiss: 0, greets: 0, refused: 0 },
  characters: new Map(), reserved: new Map(), hooks: {}, live: new Map(),
  // ---------- set up ----------
  init() {
    const D = Save.d.brain = Save.d.brain || {};
    D.regs = D.regs || {}; D.blocks = D.blocks || {};
    // (blocks that have long since forgotten)
    for (const k in D.blocks) { const e = D.blocks[k]; if (!e || e[0] * Math.exp(-Math.max(0, this.now() - e[1]) / 30) < 0.01) delete D.blocks[k]; }
    this.buildSpots();
    this.initBarks();
    this.alertT = 0; this.nmT = 0; this.spreadT = 0; this.sightT = 0;
  },
  // the game's clock in hours since the start (it keeps running across days; Time.hour wraps)
  now() { return (Save.d.stats.time || 0) * Time.speed; },
  // ---------- minds ----------
  // a mind for a person (Peds call this when they're made). opts: { reg: regular id, managed, pers, role }
  adopt(p, opts = {}) {
    if (!this.on || p.cop) return null;
    const tag = opts.tag !== undefined ? opts.tag : p.tag;
    if (tag && tag !== 'life' && tag !== 'shop' && !opts.force) return null;
    const id = opts.reg || opts.id || ('t' + p.id + ':' + ((Quantum.luck() * 1e9) | 0));
    const seed = brainHash(id);
    const r = mulberry32(seed);
    const tri = () => (r() + r()) / 2;
    const pers = opts.pers || { brave: tri(), temper: tri(), curious: tri(), chatty: tri() };
    const look = p.look || {};
    const age = look.age || 0;
    const M = {
      id, seed, pers, reg: opts.reg || null, managed: !!opts.managed || !!tag, scripted: !!opts.scripted,
      role: opts.role || this.roleFor(r, age),
      needs: this.needsAt(Time.hour, r, age),
      last: this.now(), next: Game.time + 0.3 + r() * 2.5,
      goal: null, react: null, alert: 0, op: 0, inc: [], knows: null,
      friendT: -99, hiT: -99, bumpT: -99, nmT: -99, saidT: -99, circle: r() * 1e6 | 0,
    };
    // the tough ones fight back
    p.tough = !p.cop && pers.brave * 0.6 + pers.temper * 0.4 > 0.6;
    if (!tag && p.maxHp) { const hp = p.tough ? 95 : 60; if (p.hp === p.maxHp) p.hp = hp; p.maxHp = hp; }
    // a regular: what they remember of you
    if (M.reg) {
      const rec = Save.d.brain.regs[M.reg];
      if (rec) { M.op = rec.op || 0; M.inc = (rec.inc || []).slice(-5); if (rec.knows) M.knows = rec.knows; }
      const ch = opts.character || this.characters.get(M.reg);
      if (ch) M.character = ch;
    } else {
      // a stranger: what the street says about you
      const dg = this.dangerAt(p.x, p.z);
      if (dg > 0.05) { M.op = clamp(-dg * 0.7 + (r() - 0.5) * 0.2, -1, 1); M.alert = dg * 0.45; if (dg > 0.3) M.knows = { sev: dg * 0.7, t: this.now() }; }
    }
    p.mind = M;
    if (M.reg) this.live.set(M.reg, p);
    // whatever they were made doing counts as what they're doing
    if (p.state === 'sit') M.goal = { kind: 'bench', score: 0.5, t0: Game.time, until: Game.time + 30 + r() * 90, done: false, max: 260 };
    else if (p.state === 'chat') M.goal = { kind: 'friend', score: 0.6, t0: Game.time, done: false, max: 200 };
    else if (p.state === 'idle' && !M.managed) M.goal = { kind: 'wander', score: 0.2, t0: Game.time, done: false };
    return M;
  },
  // the regular with this id, if they're out and about right now (so there's never two of them)
  liveReg(id) { const p = this.live.get(id); if (p && !p.removed && !p.dead && p.mind && p.mind.reg === id) return p; if (p) this.live.delete(id); return null; },
  roleFor(r, age) {
    const k = r();
    if (age > 0.62) return k < 0.85 ? 'retired' : 'idle';
    if (age < 0.12 && k < 0.42) return 'student';
    return k < 0.72 ? 'worker' : k < 0.79 ? 'night' : k < 0.9 ? 'student' : 'idle';
  },
  // how someone starts out at this hour: hungry round mealtimes, tired late, and some spread
  needsAt(hr, r, age) {
    const meal = Math.max(this.win(hr, 7, 8.6), this.win(hr, 11.8, 13.8), this.win(hr, 18, 20.2));
    const day = hr >= 6 && hr < 24 ? (hr - 6) / 18 : (hr + 18) / 18;
    return {
      hunger: clamp(0.82 - 0.55 * meal + (r() - 0.5) * 0.4, 0.02, 1),
      energy: clamp(0.98 - 0.7 * day - 0.1 * age + (r() - 0.5) * 0.25, 0.02, 1),
      fun: clamp(0.35 + r() * 0.6, 0, 1),
      social: clamp(0.3 + r() * 0.65, 0, 1),
    };
  },
  // 1 inside [a, b] easing over half an hour at either end, 0 outside
  win(h, a, b) { return smooth01((h - a + 0.5) / 0.5) * smooth01((b - h + 0.5) / 0.5); },
  planOf(M, hr) {
    if (M.character && M.character.plan) { const pl = M.character.plan(hr, M); if (pl) return pl; }
    for (const [a, b, k] of BRAIN_DAY[M.role] || BRAIN_DAY.idle) if (hr >= a && hr < b) return k;
    return 'free';
  },
  // needs drift: hunger and fun and company run down; energy runs down while awake
  drift(M) {
    const t = this.now(), dh = clamp(t - M.last, 0, 6);
    M.last = t;
    const N = M.needs, c = M.pers.chatty;
    N.hunger = clamp(N.hunger - 0.12 * dh, 0, 1);
    N.energy = clamp(N.energy - 0.06 * dh, 0, 1);
    N.fun = clamp(N.fun - 0.1 * dh, 0, 1);
    N.social = clamp(N.social - (0.05 + 0.07 * c) * dh, 0, 1);
    M.alert = Math.max(0, Math.max(M.alert, M.shock || 0) - 0.6 * dh);
    M.shock = 0;
  },
  feed(M, need, k) { if (M && M.needs) M.needs[need] = clamp(M.needs[need] + k, 0, 1); },
  // ---------- every frame ----------
  update(dt) {
    if (!this.on || !Game) return;
    const px = Player.x, pz = Player.z, R2 = BRAIN_R * BRAIN_R, now = Game.time;
    // the thinkers: whoever is due, a few a frame
    let budget = 14;
    for (const p of Peds.list) {
      const M = p.mind;
      if (!M || p.dead || p.removed) continue;
      if (M.react) this.tendReaction(p, M, dt);
      if (now < M.next || budget <= 0) continue;
      if (d2(p.x, p.z, px, pz) > R2) { M.next = now + 2 + Quantum.luck() * 3; continue; }
      budget--;
      this.think(p);
    }
    // the close ones, more often: a gun pointed at them, someone barging past, a car too close
    this.alertT -= dt;
    if (this.alertT <= 0) { this.alertT = 0.2; this.alertTick(); }
    this.nmT -= dt;
    if (this.nmT <= 0) { this.nmT = 0.1; this.nearMisses(); }
    this.sightT -= dt;
    if (this.sightT <= 0) { this.sightT = 0.5; this.watchPlayer(); this.carWatch(); }
    this.updateCalls(dt);
    this.updateWalks(dt);
    this.updateBarks(dt);
    this.askT = (this.askT || 0) - dt;
    if (this.askT <= 0) { this.askT = 1; this.updateAsk(); }
    this.spreadT -= dt;
    if (this.spreadT <= 0) { this.spreadT = 1; this.decayIncidents(); }
  },
  // ---------- thinking ----------
  think(p) {
    const M = p.mind;
    M.next = Game.time + 2 + Quantum.luck() * 3;
    this.stats.thinks++;
    this.drift(M);
    if (p.rag || p.cop || p.state === 'getup') return;
    // word gets round: whoever saw something tells the people near them (even as they run)
    if (((M.knows && this.now() - M.knows.t < 8) || (M.maskSaw && this.now() - M.maskSaw.t < 3)) && p.state !== 'cower' && p.state !== 'handsup') this.tell(p, M);
    if (M.react) return;
    // regulars with a post, people in a line or at a table: someone else runs their day
    if (M.managed) { this.regularTick(p, M); return; }
    if (p.departing || p.jogger || p.dogWalker || p.state === 'leavecar') return;
    // someone they know, close by: stop and say hello
    if (this.socialTick(p, M)) return;
    if (p.partner && !(M.goal && M.goal.done)) return;
    // on the way, sitting down, inside something: see it through (or give up on a goal that went stale)
    const G = M.goal;
    if (G && this.goalBusy(p, M, G)) return;
    const best = this.choose(p, M);
    if (!G || best.score > G.score * 1.25 + 0.05 || G.done) this.start(p, M, best);
  },
  // is the current goal still being worked on?
  goalBusy(p, M, G) {
    const t = Game.time;
    if (G.done) return false;
    if (t - G.t0 > (G.max || 150)) { G.done = true; return false; }
    if (G.kind === 'wander') return t - G.t0 < 14;
    if (G.kind === 'bench' || G.kind === 'sitpark') {
      if (p.state === 'sit') {
        // sitting: rest, then get up when rested (or when the time's up)
        this.feed(M, 'energy', 0.035);
        if (t > G.until || M.needs.energy > 0.92) { p.standUp(); G.done = true; this.feed(M, 'fun', 0.05); return false; }
        return true;
      }
      return p.state === 'walk' || p.state === 'goto' || p.state === 'cross' || p.state === 'xwait';
    }
    if (G.kind === 'park') {
      if (p.block && p.block.d === 'G' && !p.nav) { this.feed(M, 'fun', 0.03); this.feed(M, 'energy', -0.005); if (t > G.until) { G.done = true; return false; } }
      return true;
    }
    if (G.kind === 'ask') return true;
    if (G.kind === 'friend') return p.state === 'chat' || !!p.partner;
    // walking somewhere: keep at it while they're still moving
    return p.nav || p.state === 'goto' || p.state === 'cross' || p.state === 'xwait';
  },
  // ---------- choosing what to do ----------
  choose(p, M) {
    const hr = Time.hour, plan = this.planOf(M, hr), N = M.needs, P = M.pers;
    const u = n => { const v = clamp((0.74 - n) / 0.62, 0, 1); return v * v * (3 - 2 * v) * (1 + 0.8 * clamp((0.2 - n) / 0.2, 0, 1)); };
    const uh = u(N.hunger), ue = u(N.energy), uf = u(N.fun), us = u(N.social);
    let best = { kind: 'wander', score: 0.1 + (plan === 'free' || plan === 'walk' ? 0.06 : 0) };
    const all = [best], consider = (o) => { all.push(o); if (o.score > best.score) best = o; };
    // the timetable's own pull: work, the commute, going home
    // (starving people eat first, work or no work)
    if (plan === 'commute' || plan === 'work') consider({ kind: 'work', score: (plan === 'commute' ? 0.8 : 0.45) * (N.hunger < 0.12 ? 0.6 : 1) });
    if (plan === 'home') consider({ kind: 'home', score: 0.85 });
    if (plan === 'evening') consider({ kind: 'home', score: 0.2 + ue * 0.6 });
    if (plan === 'night' || (hr > 22 || hr < 4)) consider({ kind: 'home', score: 0.25 + ue * 0.7 });
    if (plan === 'walk') consider({ kind: 'park', score: 0.35 });
    // what's around: carts, tables, benches, shops, bars, clubs, the park
    const planK = (k) => {
      if (plan === 'lunch') return k === 'food' || k === 'cart' || k === 'terrace' ? 1.7 : 0.7;
      if (plan === 'errands') return k === 'shop' ? 1.6 : k === 'food' || k === 'cart' ? 1.1 : 0.9;
      if (plan === 'evening' || plan === 'night') return k === 'bar' || k === 'club' ? 1.6 : k === 'terrace' ? 1.2 : 0.9;
      if (plan === 'commute' || plan === 'work') return k === 'cart' || k === 'food' ? 0.55 : 0.3;
      if (plan === 'home') return k === 'bar' || k === 'club' ? 0.4 : 0.35;
      return 1;
    };
    const list = this.spotsNear(p.x, p.z, 70);
    for (const s of list) {
      if (!s.ok(hr)) continue;
      const g = s.gives;
      let sc = uh * g.hunger + ue * g.energy + uf * g.fun * (0.7 + 0.6 * P.curious) + us * g.social * (0.6 + 0.8 * P.chatty);
      if (sc <= 0.01) continue;
      sc *= planK(s.kind);
      const d = Math.sqrt(d2(s.x, s.z, p.x, p.z));
      sc *= 1 / (1 + (d / 38) ** 2);
      // (the nightlife is for the young and the restless)
      if (s.kind === 'club') sc *= (M.role === 'student' || M.role === 'idle' ? 1.2 : 0.6) * (1 - 0.8 * ((p.look && p.look.age) || 0));
      consider({ kind: s.kind, score: sc, spot: s });
    }
    // tired, a long way from a bench: home
    if (ue > 0.6) consider({ kind: 'home', score: ue * 0.55 });
    // lonely: look for a friend round about
    if (us > 0.3) consider({ kind: 'mingle', score: us * 0.32 * (0.6 + P.chatty) });
    // (V230) everything nearly as good is open to them until they set off: 05c_quantum
    return Quantum.on() ? Quantum.plan(M, all) : best;
  },
  start(p, M, best) {
    const G = { kind: best.kind, score: best.score, spot: best.spot || null, t0: Game.time, done: false };
    M.goal = G;
    this.stats.goals[G.kind] = (this.stats.goals[G.kind] || 0) + 1;
    p.nav = null;
    switch (G.kind) {
      case 'wander': if (p.state !== 'walk') { if (p.state === 'sit') p.standUp(); else if (p.state === 'idle' || p.state === 'stand') p.attachToRing(); } break;
      case 'cart': this.goTo(p, G.spot.ref.front.x - G.spot.ref.along[0] * 3, G.spot.ref.front.z - G.spot.ref.along[1] * 3, 'brain'); G.max = 120; break;
      case 'terrace': { const T = G.spot.ref, i = T.peds[0] ? 1 : 0, ch = T.chairs[i]; G.chair = i; this.goTo(p, ch.x - Math.sin(ch.h) * 0.6, ch.z - Math.cos(ch.h) * 0.6, 'brain'); G.max = 120; break; }
      case 'bench': case 'sitpark': { const s = G.spot.ref; this.goTo(p, s.x + Math.sin(s.rot) * 0.6, s.z + Math.cos(s.rot) * 0.6, 'brain'); G.until = Game.time + 40 + Quantum.luck() * 90; G.max = 200; break; }
      case 'shop': case 'food': case 'bar': { const s = G.spot.ref; this.goTo(p, s.out.x, s.out.z, 'brain'); G.max = 150; break; }
      case 'club': { const s = G.spot.ref; this.goTo(p, s.out.x - s.W.tx * 4, s.out.z - s.W.tz * 4, 'brain'); G.max = 150; break; }
      case 'park': { const b = blockAt(PARK.cx, PARK.cz); G.until = Game.time + 60 + Quantum.luck() * 120; if (p.block !== b) this.goTo(p, PARK.x0 + 4, PARK.cz, null); break; }
      case 'home': this.goHome(p, M, G); break;
      case 'work': this.goWork(p, M, G); break;
      case 'mingle': G.max = 30; if (p.state !== 'walk') p.attachToRing(); break;
    }
  },
  // home: a house door near enough (in through it), otherwise off along the street and out of sight
  goHome(p, M, G) {
    let h = M.home;
    if (!h) {
      let best = null, bs = Infinity;
      for (const hs of CityLife.houses || []) {
        const dx = hs.front > 0 ? hs.x0 + hs.doorU : hs.x1 - hs.doorU, dz = hs.front > 0 ? hs.z1 : hs.z0;
        const d = d2(dx, dz, p.x, p.z);
        if (d > 220 * 220) continue;
        const sc = d * (0.6 + Quantum.luck() * 0.8);
        if (sc < bs) { bs = sc; best = { x: dx, z: dz + hs.front * 0.45, out: { x: dx, z: dz + hs.front * 1.6 }, house: hs }; }
      }
      h = M.home = best || { away: true };
    }
    if (h.away || !h.out) { this.goAway(p, G); return; }
    this.goTo(p, h.out.x, h.out.z, 'brain'); G.max = 220;
  },
  // work: a door in the business streets (a shop's, an office's), somewhere ahead; in, out of sight
  goWork(p, M, G) {
    let w = M.work;
    if (!w) {
      const hr = Time.hour, cands = [];
      // (the shops round about, in the list's order: the same ones as going through them all)
      for (const s of Shops.near(p.x, p.z, 260 + Shops.gap(), _brainShops)) {
        const d = d2(s.out.x, s.out.z, p.x, p.z);
        if (d < 25 * 25 || d > 260 * 260) continue;
        if (s.kind === 'club' || s.kind === 'bar') continue;
        cands.push(s);
        if (cands.length > 60) break;
      }
      // (office workers: in at the lobby doors of the towers)
      let o = null;
      if (M.role === 'worker' && typeof Offices !== 'undefined' && Offices.inited && Quantum.luck() < 0.65) {
        const od = Offices.doors.filter(D => { const d = d2(D.x, D.z, p.x, p.z); return d > 25 * 25 && d < 260 * 260; });
        if (od.length) o = od[Math.floor(Quantum.luck() * od.length)];
      }
      const s = cands.length ? cands[Math.floor(Quantum.luck() * cands.length)] : null;
      w = M.work = o ? { x: o.x, z: o.z, inn: o.inn, office: o } : s ? { x: s.out.x, z: s.out.z, inn: s.inn, shop: s } : { away: true };
      void hr;
    }
    if (w.away) { this.goAway(p, G); return; }
    this.goTo(p, w.x, w.z, 'brain'); G.max = 260;
  },
  // somewhere a long way off, away from the player: they walk out of the picture
  goAway(p, G) {
    G.away = true; G.max = 120;
    let ax = p.x - Player.x, az = p.z - Player.z;
    const l = Math.hypot(ax, az) || 1;
    ax /= l; az /= l;
    // (on land: not out over the bay)
    const [x, z] = toLand(clamp(p.x + ax * 260, 30, W - 30), clamp(p.z + az * 260, 30, H - 30));
    this.goTo(p, x, z, null);
  },
  // ---------- getting there: along the sidewalks, crossing at the corners toward the goal ----------
  goTo(p, x, z, then) {
    const tb = blockAt(clamp(x, 1, W - 1), clamp(z, 1, H - 1));
    p.nav = { x, z, b: tb, then, t0: Game.time };
    if (p.state === 'sit') { p.standUp(); }
    if (p.state === 'walk' && p.block) this.navPlan(p);
    else if (p.state !== 'goto' && p.state !== 'cross' && p.state !== 'xwait') p.attachToRing();
    // a short hop across open ground (the same block, or no block at all): straight there
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < 9 || (!p.block && d < 40)) { p.nav = null; p.state = 'goto'; p.target = { x, z, then: then || 'idle' }; }
  },
  // on a block: which corner to make for (and which way round), or the point on the ring nearest the goal
  navPlan(p) {
    const N = p.nav, b = p.block;
    if (!N || !b) return;
    if (N.b === b) {
      N.s = ringProject(b, N.x, N.z); N.corner = -1;
      const fwd = ((N.s - p.s) % b.per + b.per) % b.per;
      p.dir = fwd <= b.per - fwd ? 1 : -1;
      return;
    }
    const cx = (b.rx0 + b.rx1) / 2, cz = (b.rz0 + b.rz1) / 2, dx = N.x - cx, dz = N.z - cz;
    const ax = Math.abs(dx) / (b.w + 14), az = Math.abs(dz) / (b.dd + 14);
    const pickCorner = (axis) => axis === 'x' ? (dx > 0 ? (dz > 0 ? 2 : 1) : (dz > 0 ? 3 : 0)) : (dz > 0 ? (dx > 0 ? 2 : 3) : (dx > 0 ? 1 : 0));
    const across = (c, axis) => {
      const x0 = c === 0 || c === 3 ? b.rx0 : b.rx1, z0 = c === 0 || c === 1 ? b.rz0 : b.rz1;
      const span = 2 * (HR + 2.2), ox = c === 0 || c === 3 ? -1 : 1, oz = c === 0 || c === 1 ? -1 : 1;
      const nb = axis === 'x' ? blockAt(x0 + ox * span, z0) : blockAt(x0, z0 + oz * span);
      return nb && nb !== b;
    };
    let axis = ax >= az ? 'x' : 'z', c = pickCorner(axis);
    if (!across(c, axis)) { axis = axis === 'x' ? 'z' : 'x'; c = pickCorner(axis); }
    if (!across(c, axis)) { N.corner = -1; N.s = ringProject(b, N.x, N.z); return; }
    N.corner = c; N.axis = axis;
    const cs = [0, b.w, b.w + b.dd, 2 * b.w + b.dd][c];
    const fwd = ((cs - p.s) % b.per + b.per) % b.per;
    p.dir = fwd <= b.per - fwd ? 1 : -1;
  },
  // (the walking code asks this at each corner: cross here, and which way?)
  navCorner(p, c) {
    const N = p.nav;
    if (!N || N.corner !== c) return null;
    return N.axis;
  },
  // (and this every step on the goal's own block: close enough to step off the ring to it?)
  navStep(p) {
    const N = p.nav, b = p.block;
    // (lost: walking for ages and never getting there) give up
    if (N && Game.time - N.t0 > 240) { p.nav = null; return; }
    if (!N || !b || N.corner >= 0) return;
    if (N.s === undefined) { this.navPlan(p); return; }
    let ds = Math.abs(p.s - N.s); ds = Math.min(ds, b.per - ds);
    if (ds < 0.9) {
      p.nav = null;
      p.state = 'goto'; p.target = { x: N.x, z: N.z, then: N.then || 'idle' };
    }
  },
  // ---------- arriving ----------
  arrived(p) {
    const M = p.mind, G = M && M.goal;
    if (!G) { p.attachToRing(); return; }
    const K = G.spot && G.spot.ref;
    switch (G.kind) {
      case 'cart':
        if (Shops && K && CityLife.cartOpen(K) && K.line.length < 5) { CityLife.joinLine(K, p); M.managed = 'cart'; return; }
        break;
      case 'terrace':
        if (K && !K.peds[G.chair] && CityLife.seatAt(K, G.chair, p)) { M.managed = 'terrace'; return; }
        break;
      case 'bench': case 'sitpark': {
        const s = K;
        if (s && s.alive && (s.sitters || 0) < 2) {
          const side = (s.sitters || 0) === 0 ? (Quantum.luck() < 0.5 ? -1 : 1) : -(s.lastSide || 1);
          s.lastSide = side;
          const lx = side * 0.45, lz = -0.06, h = s.rot;
          const x = s.x + Math.cos(h) * lx + Math.sin(h) * lz, z = s.z - Math.sin(h) * lx + Math.cos(h) * lz;
          p.x = x; p.z = z; p.state = 'sit'; p.bench = { s, x, z, h }; p.anim.benchW = Math.max(p.anim.benchW, 0.3);
          s.sitters = (s.sitters || 0) + 1;
          return;
        }
        break;
      }
      case 'shop': case 'food': case 'bar':
        if (K && Shops.open(K)) {
          // in through the door
          p.state = 'goto'; p.target = { x: K.inn.x, z: K.inn.z, then: 'remove' };
          CityLife.stats.inShop++;
          return;
        }
        break;
      case 'club':
        if (K && CityLife.joinClub(K, p)) { M.managed = 'club'; return; }
        break;
      case 'home': {
        const h = M.home;
        if (h && h.x !== undefined) { p.state = 'goto'; p.target = { x: h.x, z: h.z, then: 'remove' }; return; }
        break;
      }
      case 'work': {
        const w = M.work;
        if (w && w.inn) { p.state = 'goto'; p.target = { x: w.inn.x, z: w.inn.z, then: 'remove', ghost: !!w.office }; if (w.office) Offices.stats.in++; return; }
        break;
      }
    }
    G.done = true;
    p.attachToRing();
  },
  // CityLife lets someone go (served at the cart, up from the table, turned away from the club)
  released(p, why) {
    const M = p.mind;
    if (!M) return;
    if (M.managed === 'cart' && why === 'served') { this.feed(M, 'hunger', 0.6); this.feed(M, 'fun', 0.05); }
    if (M.managed === 'terrace') { this.feed(M, 'hunger', 0.3); this.feed(M, 'energy', 0.25); this.feed(M, 'social', 0.2); }
    M.managed = false;
    if (M.goal) M.goal.done = true;
    M.next = Game.time + 0.5 + Quantum.luck() * 1.5;
  },
  // ---------- what's around: an index of the everyday-life spots by area ----------
  buildSpots() {
    const add = (s) => { const k = this.cellKey(s.x, s.z); let a = this.spots.get(k); if (!a) this.spots.set(k, a = []); a.push(s); };
    const G = (h, e, f, s) => ({ hunger: h, energy: e, fun: f, social: s });
    for (const K of CityLife.carts) add({ kind: 'cart', x: K.front.x, z: K.front.z, ref: K, gives: G(0.75, 0, 0.1, 0.05), ok: () => CityLife.cartOpen(K) && K.line.length < 4 });
    for (const T of CityLife.terraces) add({ kind: 'terrace', x: T.x, z: T.z, ref: T, gives: G(0.4, 0.4, 0.15, 0.35), ok: (hr) => Shops.open(T.s, hr) && Time.night < 0.75 && (!T.peds[0] || !T.peds[1]) });
    for (const s of City.small) {
      if (s.kind !== 'bench' || s.pier) continue;
      const inPark = s.x > PARK.x0 && s.x < PARK.x1 && s.z > PARK.z0 && s.z < PARK.z1;
      add({ kind: inPark ? 'sitpark' : 'bench', x: s.x, z: s.z, ref: s, gives: G(0, 0.6, inPark ? 0.25 : 0.05, 0.05), ok: (hr) => s.alive && (s.sitters || 0) < 2 && (hr > 6 && hr < 22) });
    }
    for (const s of Shops.list) {
      const k = s.kind;
      const kind = k === 'cafe' || k === 'restaurant' ? 'food' : k === 'club' ? 'club' : k === 'bar' ? 'bar' : ['store', 'clothes', 'jewelry', 'gallery', 'arcade'].includes(k) ? 'shop' : null;
      if (!kind) continue;
      const gv = kind === 'food' ? G(0.85, 0.2, 0.15, 0.15) : kind === 'shop' ? G(0, 0, 0.55, 0.05) : kind === 'bar' ? G(0.15, 0.1, 0.55, 0.65) : G(0, -0.1, 0.85, 0.7);
      add({ kind, x: s.out.x, z: s.out.z, ref: s, gives: gv, ok: (hr) => Shops.open(s, hr) && s !== Interiors.inside && (kind !== 'club' || hr > 21.5 || hr < 3.5) && (kind !== 'bar' || hr > 16 || hr < 2) });
    }
  },
  cellKey(x, z) { const c = this.spotCell; return Math.floor(x / c) * 4096 + Math.floor(z / c); },
  spotsNear(x, z, r, out = []) {
    out.length = 0;
    const c = this.spotCell, i0 = Math.floor((x - r) / c), i1 = Math.floor((x + r) / c), j0 = Math.floor((z - r) / c), j1 = Math.floor((z + r) / c);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = this.spots.get(i * 4096 + j); if (a) for (const s of a) if (d2(s.x, s.z, x, z) < r * r) out.push(s); }
    return out;
  },
  // ---------- regulars: the same person every time ----------
  // a look that comes out the same for the same id (the base says what they wear for the job)
  regLook(id, base) { return fillLook(Object.assign({}, base || {}, { seed: brainHash(id) })); },
  saveReg(M) {
    if (!M.reg) return;
    const R = Save.d.brain.regs;
    R[M.reg] = { op: +M.op.toFixed(3), inc: M.inc.slice(-5), knows: M.knows || undefined };
  },
  // regulars at their posts: a wave for someone they like, a cold shoulder for someone they don't
  regularTick(p, M) {
    if (!M.reg || p.rag || p.dead || this.anon(M)) return;
    const d = Math.sqrt(d2(p.x, p.z, Player.x, Player.z));
    if (d > 9 || Player.vehicle) return;
    if (!this.sees(p, Player.x, Player.z, d, Player.y + 1.4)) return;
    this.greet(p, M, d);
  },
  greet(p, M, d) {
    const t = Game.time;
    if (t - M.hiT < 90) return;
    if (M.op > 0.3) {
      M.hiT = t; p.waveT = 1.4; p.faceT = 2;
      this.bark(p, this.line(p, 'greet') || pick(['Hey! Good to see you.', 'Hey, you!', 'There they are!', 'Hi again!']), 2.6, 'calm');
      this.stats.greets++;
    } else if (M.op < -0.3) {
      M.hiT = t;
      p.anim.face = [0, 0.05, -0.85]; Game.later(2.2, () => { if (!p.removed) p.anim.face = null; });
      if (Quantum.luck() < 0.6) this.bark(p, this.line(p, 'avoid') || pick(['Not you again.', 'Keep walking.', 'I remember you.', 'Stay away from me.']), 2.4, 'angry');
      // (and step back out of reach)
      if (d < 3.5 && (p.state === 'idle' || p.state === 'walk')) { const dx = p.x - Player.x, dz = p.z - Player.z, l = Math.hypot(dx, dz) || 1; p.shove(dx / l * 1.4, dz / l * 1.4); }
    }
  },
  // a named character's own words, when there is one
  line(p, kind, ctx) {
    const ch = p.mind && p.mind.character;
    if (ch && ch.say) { try { return ch.say(kind, p, ctx) || null; } catch (e) { return null; } }
    if (this.hooks.say) { try { return this.hooks.say(kind, p, ctx) || null; } catch (e) { return null; } }
    return null;
  },
  // ---------- memory ----------
  note(p, kind, k = 1) {
    const M = p && p.mind;
    if (!M) return;
    const dv = (BRAIN_OP[kind] || 0) * k;
    // (in a ski mask nobody knows it was you, unless they watched you put it on: it happened, but not to their
    // opinion of you; the bad things stay with "the one in the mask")
    const anon = this.anon(M);
    if (!anon) M.op = clamp(M.op + dv, -1, 1);
    else if (dv < 0) M.maskSaw = { sev: clamp(0.35 - dv * 0.8, 0, 1), t: this.now() };
    M.inc.push(anon ? [kind, +this.now().toFixed(2), 1] : [kind, +this.now().toFixed(2)]);
    if (M.inc.length > 5) M.inc.shift();
    if (M.reg) this.saveReg(M);
    if (M.character && M.character.onIncident) { try { M.character.onIncident(kind, p); } catch (e) { /* theirs */ } }
  },
  // is the player a stranger to this person right now? (the mask is on, and they didn't see it go on)
  anon(M) { return typeof Mask !== 'undefined' && Mask.on && !(M && M.knowsMask && Game.time - M.knowsMask < 900); },
  // the block's memory: how dangerous you are round here (fades over a few in-game days)
  blockKey(x, z) { const b = blockAt(x, z); return b ? b.bi + ',' + b.bj : (Math.floor(x / P) + ',' + Math.floor(z / P)); },
  dangerAt(x, z) {
    const e = Save.d.brain.blocks[this.blockKey(x, z)];
    if (!e) return 0;
    const age = Math.max(0, this.now() - e[1]);
    return e[0] * Math.exp(-age / 30);
  },
  raiseDanger(x, z, k) {
    const B = Save.d.brain.blocks, done = new Set(), t = +this.now().toFixed(2);
    const one = (x2, z2, kk) => {
      const key = this.blockKey(x2, z2);
      if (done.has(key)) return;
      done.add(key);
      const cur = this.dangerAt(x2, z2);
      B[key] = [+clamp(cur + kk * (1 - cur * 0.6), 0, 1).toFixed(3), t];
    };
    one(x, z, k);
    // (and, a little less, the blocks across the street)
    if (k > 0) for (const [dx, dz] of _bDiag) one(x + dx, z + dz, k * 0.6);
  },
  // pass on what they saw to the people round them (within ~20 m); the word thins as it goes
  tell(p, M) {
    if (Quantum.luck() > 0.35 + 0.5 * M.pers.chatty) return;
    const K = M.knows && M.knows.sev >= 0.3 && this.now() - M.knows.t < 8 ? M.knows : null;
    const KM = M.maskSaw && M.maskSaw.sev >= 0.3 && this.now() - M.maskSaw.t < 3 ? M.maskSaw : null;
    if (!K && !KM) return;
    for (const q of Peds.list) {
      const Q = q.mind;
      if (!Q || q === p || q.dead || q.rag) continue;
      if (d2(q.x, q.z, p.x, p.z) > 20 * 20) continue;
      // what you did
      if (K && !(Q.knows && Q.knows.sev >= K.sev * 0.8)) {
        Q.knows = { sev: K.sev * 0.8, t: K.t };
        Q.op = clamp(Q.op - K.sev * 0.3, -1, 1);
        Q.alert = Math.max(Q.alert, K.sev * 0.35);
        if (Q.reg) this.saveReg(Q);
      }
      // a masked man with a gun, round here
      if (KM && !(Q.maskSaw && Q.maskSaw.sev >= KM.sev * 0.8)) { Q.maskSaw = { sev: KM.sev * 0.8, t: KM.t }; Q.alert = Math.max(Q.alert, KM.sev * 0.3); }
    }
  },
  // ---------- perception ----------
  // can they see the point? within 70 degrees of where they face, 25 m by day (12 at night), no building between
  sees(p, x, z, d, y) {
    if (d === undefined) d = Math.sqrt(d2(p.x, p.z, x, z));
    const range = 25 - 13 * (Time.night || 0);
    if (d > range) return false;
    if (d > 2.2) {
      const fx = Math.sin(p.h), fz = Math.cos(p.h);
      if (((x - p.x) * fx + (z - p.z) * fz) / d < SIGHT_COS) return false;
    }
    // (a floor or more apart, up a building or down in the metro: a straight line, floors and ceilings in the way)
    if (y !== undefined && Math.abs(y - ((p.y || 0) + 1.6)) > 2.2) return Shots.clear(p.x, (p.y || 0) + 1.6, p.z, x, y, z);
    return d < 3 || lineOfSight(p.x, p.z, x, z);
  },
  // something loud: who hears it, and what they do about it
  hear(kind, x, z, info = {}) {
    if (typeof Beach !== 'undefined') Beach.heard(kind, x, z);
    if (typeof Emergency !== 'undefined') Emergency.heard(kind, x, z);
    if (typeof Camps !== 'undefined') Camps.heard(kind, x, z);
    if (typeof WorkCity !== 'undefined') WorkCity.heard(kind, x, z);
    if (!this.on || Game.state !== 'play') return;
    const r = HEAR_R[kind] || 30;
    if (d2(x, z, Player.x, Player.z) > (BRAIN_R + r) * (BRAIN_R + r)) return;
    if (info.by === Player && (kind === 'gunshot' || kind === 'marksman')) { if (this.myShotT && Game.time - this.myShotT < 0.5) return; this.myShotT = Game.time; }
    const sev = info.sev !== undefined ? info.sev : kind === 'gunshot' ? 0.7 : kind === 'marksman' ? 0.75 : kind === 'explosion' ? 0.9 : kind === 'crash' ? 0.25 : kind === 'scream' ? 0.4 : kind === 'shout' ? (info.alarm ? 0.45 : 0.1) : 0.08;
    const S = { kind, x, z, sev, by: info.by || null, r, sound: true, film: kind === 'crash' || kind === 'explosion', t: Game.time, id: ++this.incId, except: info.except || null };
    this.stimulus(S);
    return S;
  },
  // a commotion (Peds.scare: someone knocked flying, a body falling, a blast): heard round about
  scare(x, z, radius, time, except) {
    if (Game.state !== 'play') return;
    this.stimulus({ kind: 'scare', x, z, sev: 0.62, r: radius, sound: true, sight: false, film: true, t: Game.time, id: ++this.incId, except });
  },
  // a crime by the player (Police.crime calls this): witnesses react, remember, and some call it in
  witness(kind, x, z, mayCall, amt, minL) {
    if (!this.on) return -1;
    const I = BRAIN_INC[kind];
    if (!I) return -1;
    const loud = kind === 'shots' || kind === 'explosion' || kind === 'alarm';
    const ex = this.victimT === Game.time ? this.victim : null;
    const masked = typeof Mask !== 'undefined' && Mask.on;
    const S = { kind, x, y: Player.y + 1.0, z, sev: I.sev, by: Player, r: loud ? (kind === 'explosion' ? 110 : 80) : 30, sound: loud, sight: true, inc: I, film: kind !== 'brandish', t: Game.time, id: ++this.incId, mayCall, amt, minL, callers: 0, seen: 0, except: ex, masked };
    this.stimulus(S);
    // the block remembers you (what was seen more than what was only heard); not a stranger in a mask
    if (!masked) {
      if (S.seen > 0) this.raiseDanger(x, z, I.sev * (kind === 'punch' || kind === 'brandish' ? 0.25 : 0.55));
      else if (S.heard > 0) this.raiseDanger(x, z, I.sev * 0.2);
    }
    this.incidents.push(S);
    return S.callers;
  },
  stimulus(S) {
    const R2 = S.r * S.r, px = Player.x, pz = Player.z, B2 = BRAIN_R * BRAIN_R;
    for (const p of Peds.list) {
      const M = p.mind;
      if (!M || p.dead || p.rag || p.removed || p === S.except || p.state === 'getup') continue;
      const dd = d2(p.x, p.z, S.x, S.z);
      if (dd > R2 || d2(p.x, p.z, px, pz) > B2) continue;
      const d = Math.sqrt(dd);
      const sees = S.sight ? this.sees(p, S.x, S.z, d, S.y) : false;
      const hears = S.sound;
      if (!sees && !hears) continue;
      if (sees) S.seen = (S.seen || 0) + 1; else S.heard = (S.heard || 0) + 1;
      if (this.trace) this.trace.push({ id: p.id, how: sees ? 'saw' : 'heard', d: +d.toFixed(1), kind: S.kind });
      this.react(p, M, S, d, sees);
    }
  },
  // ---------- reactions ----------
  react(p, M, S, d, sees) {
    const P = M.pers;
    // the player did it: remember it; the bad things spread (in a mask, it was "the one in the mask")
    const anonS = S.masked && !(M.knowsMask && Game.time - M.knowsMask < 900);
    if (S.by === Player && S.inc && sees) {
      M.saw = { kind: S.kind, t: this.now() };
      if (anonS) { if (S.sev >= 0.4) M.maskSaw = { sev: S.sev, t: this.now() }; }
      else {
        M.op = clamp(M.op + S.inc.see, -1, 1);
        if (S.sev >= 0.4) M.knows = { sev: S.sev, t: this.now() };
        if (M.reg) this.saveReg(M);
      }
    }
    // people with a job to do (staff behind a counter, a bouncer) and people in the middle of a street event
    // (the woman whose bag was taken) mostly hold their ground
    const posted = M.managed && ((M.reg && (p.staff || p.state === 'stand')) || p.tag === 'event');
    if (p.state === 'fight' || p.state === 'gunfight' || p.hostile || p.gunType) return;
    const near = 1 - smooth01((d - 6) / Math.max(8, S.r * 0.8));
    const fear = clamp(S.sev * (0.35 + 0.65 * near) * (1.2 - P.brave * 0.8) + M.alert * 0.25, 0, 1.4);
    M.shock = Math.max(M.shock || 0, fear);
    if (fear < 0.05 && !sees) return;
    // a crime, seen: someone reaches for the phone (or runs first and calls once they're clear)
    let caller = false;
    if (S.mayCall && S.by === Player && S.inc && S.callers < (S.sev > 0.7 ? 2 : 1) && (sees || S.sound) && d > 4 && p.tag !== 'event') {
      const pc = S.inc.call * (0.45 + 0.55 * (1 - P.temper * 0.6)) * (P.brave < 0.2 ? 0.6 : 1) * (sees ? 1 : 0.6) * Crim.callK();
      if (Quantum.luck() < pc) { caller = true; S.callers++; }
    }
    if (posted && fear < 0.9) {
      // (they watch, and the ones who saw call)
      p.faceT = 3;
      if (caller) this.startCall(p, M, S, 1.5);
      return;
    }
    // what to do: cower if it's right on top of them and they're timid; run if it's bad enough; film it if
    // they're curious and it's not too close; otherwise stop and look
    let r;
    if (Quantum.on()) r = Quantum.reaction(p, M, S, fear, { cower: fear > 0.55 && d < 15 && P.brave < 0.42 && S.sev > 0.5, flee: true, film: sees && S.film && P.curious > 0.45 && P.brave > 0.25 && d > 9, watch: true });
    else if (fear > 0.65 && d < 15 && P.brave < 0.35 && S.sev > 0.5) r = 'cower';
    else if (fear > 0.42) r = 'flee';
    else if (sees && S.film && P.curious > 0.55 && P.brave > 0.32 && d > 9) r = 'film';
    else r = 'watch';
    if (caller) r = r === 'cower' ? 'cower' : r === 'film' || r === 'watch' ? 'call' : 'flee';
    // (whoever's at work behind a counter or at a post ducks down where they are, rather than run off)
    if (M.scripted && this.atPost(p) && (r === 'flee' || r === 'film')) r = fear > 0.42 ? 'cower' : 'watch';
    // (a car being taken in front of them: they say so)
    if (sees && (S.kind === 'theft' || S.kind === 'carjack') && Quantum.luck() < 0.45 && Game.time - M.saidT > 6) {
      M.saidT = Game.time;
      this.bark(p, S.kind === 'theft' ? pick(['Hey! Is he stealing that car?', 'That\'s not his car!', 'Somebody\'s stealing a car!', 'Hey! You!']) : pick(['He just pulled him out of his car!', 'Oh my God, they took his car!', 'Did you see that?!']), 2.3, 'alarm');
    }
    this.setReaction(p, M, r, S, caller);
  },
  setReaction(p, M, r, S, caller) {
    // already doing something at least as strong: keep it
    const rank = { watch: 1, film: 2, call: 3, flee: 4, cower: 5, handsup: 6 };
    const cur = M.react;
    if (cur && (rank[cur.kind] || 0) > (rank[r] || 0) && Game.time < cur.until) { if (caller && !cur.call) cur.callAfter = S; return; }
    this.stats.reactions[r] = (this.stats.reactions[r] || 0) + 1;
    // (someone playing a part at a place: what they were doing, to go back to once it's over)
    if (M.scripted && !p.post && !BRAIN_LIVE.has(p.state) && !(p.job && p.job.back)) {
      p.post = this.snapPost(p);
      const a = p.anim; a.over = null; a.overW = 0; p.keepOver = false; a.seatPose = null; p.noSep = false;
    }
    if (p.state === 'sit') p.standUp();
    if (p.group) p.leaveChat();
    p.nav = null;
    const sx = S.x, sz = S.z;
    const R = { kind: r, src: S, x: sx, z: sz, t0: Game.time, until: Game.time + 4, callAfter: (caller && r !== 'call' ? S : null) || (cur && cur.callAfter) || null };
    M.react = R;
    switch (r) {
      case 'cower': p.state = 'cower'; p.timer = 5 + Quantum.luck() * 7; R.until = Game.time + p.timer + 1; p.crouched = true; break;
      case 'flee': {
        p.state = 'flee'; p.timer = 5 + Quantum.luck() * 6 + S.sev * 4; p.flee.x = sx; p.flee.z = sz;
        p.panic = S.sev > 0.6 && Quantum.luck() < 0.6; p.hands = false;
        R.until = Game.time + p.timer + 1;
        // a shout as they go: the people round them hear it
        if (S.sev >= 0.5 && Quantum.luck() < 0.35 + 0.4 * M.pers.chatty && Game.time - M.saidT > 6) {
          M.saidT = Game.time;
          const gun = S.kind === 'shots' || S.kind === 'gunshot' || S.kind === 'shootPed' || S.kind === 'killPed' || S.kind === 'brandish' || S.kind === 'mugging';
          this.bark(p, gun ? pick(['He\'s got a gun!', 'Run!', 'Get down!', 'Gun! Gun!', 'Oh my God!']) : pick(['Run!', 'Look out!', 'Oh my God!', 'Somebody help!']), 2.2, 'alarm');
          this.hear('shout', p.x, p.z, { alarm: true, sev: 0.45 });
        }
        break;
      }
      case 'film':
        p.state = 'film'; p.timer = 7 + Quantum.luck() * 12; p.filmAt = { x: sx, z: sz }; R.until = Game.time + p.timer + 0.5;
        if (S.by === Player) Feed.filmed(p, S);
        if (Quantum.luck() < 0.3) this.bark(p, pick(['This is crazy...', 'Are you seeing this?', 'I\'m getting this.', 'No way...']), 2.2, 'calm');
        break;
      case 'watch':
        p.state = 'watch'; p.timer = 2 + Quantum.luck() * 3; p.filmAt = { x: sx, z: sz }; R.until = Game.time + p.timer + 0.5;
        break;
      case 'admire': {
        // (a car worth a look: stop and stare at it as it goes, or film it; a parked one, some go over to)
        const v = S.car;
        if (S.closer) { p.state = 'ems'; p.timer = 1e9; p.job = { admire: v, t: 0, back: p.post || null }; if (p.post) p.post = null; R.until = Game.time + 40; break; }
        p.state = Quantum.luck() < 0.45 ? 'film' : 'watch'; p.timer = 4 + Quantum.luck() * 5; p.filmAt = v; R.until = Game.time + p.timer + 0.5;
        break;
      }
      case 'call':
        this.startCall(p, M, S, 0.5);
        break;
    }
  },
  // the reaction runs its course; then back to the day
  tendReaction(p, M, dt) {
    const R = M.react;
    if (p.dead || p.removed) { M.react = null; return; }
    if (p.rag) return;
    const live = BRAIN_LIVE.has(p.state) || (p.state === 'ems' && p.job && !!(p.job.admire || p.job.back));
    // a phone call to make once they're clear
    if (R.callAfter && (p.state !== 'flee' || p.timer < 2.5) && p.state !== 'cower' && p.state !== 'handsup') { const S = R.callAfter; R.callAfter = null; this.startCall(p, M, S, 0.3); return; }
    if (!live || Game.time > R.until + 12) {
      if (p.state === 'cower') { p.crouched = false; }
      M.react = null; M.goal = null; M.next = Game.time + 0.5 + Quantum.luck();
      // (taken back by the place they work at, or on their way back to it: whatever they were keeping is done with)
      if (p.post && p.state !== 'ems') { const B = p.post; p.post = null; if (B.job && p.job !== B.job) this.letGo(p); }
    }
  },
  // ---------- the people with a part to play: what they were doing, and going back to it ----------
  atPost(p) { return !!(p.staff || (p.job && p.job.at) || p.state === 'stand' || (p.state === 'idle' && p.timer > 100)); },
  snapPost(p) {
    const a = p.anim;
    return { state: p.state, job: p.job, timer: p.timer, bench: p.bench, sitY: p.sitY, x: p.x, z: p.z, h: p.h, target: p.target, standH: p.standH, metroGo: p.metroGo,
      over: a.over, overW: a.overW, keepOver: p.keepOver, seatPose: a.seatPose, benchW: a.benchW, noSep: p.noSep, staff: this.atPost(p) };
  },
  letGo(p) {
    if (BRAIN_SCRIPTED.has(p.tag)) p.tag = null;
    if (p.mind) { p.mind.managed = false; p.mind.scripted = false; }
  },
  goBack(p) {
    const B = p.post; if (!B) return false;
    // (the place let them go while they were away: a shopper who ran off leaves the cart behind and is a passer-by now,
    // with a life of their own, gone when you're far off like anyone else on the street)
    if (B.job && p.job !== B.job) { p.post = null; this.letGo(p); return false; }
    p.post = null; p.crouched = false; p.filmAt = null; p.calling = false; p.nav = null;
    if (p.mind) { p.mind.react = null; p.mind.next = Game.time + 1; }
    p.state = 'ems'; p.timer = 1e9; p.job = { back: B, t: 0 };
    return true;
  },
  // (the 'ems' state runs this: walk back to where they were, then take up the part again)
  walkBack(p, J, dt) {
    J.t += dt;
    if (J.admire) { this.admireStep(p, J, dt); return; }
    const B = J.back;
    if (Emergency.walkTo(p, B.x, B.z, 1.35, dt) || J.t > 40) this.restorePost(p, B);
  },
  restorePost(p, B) {
    p.state = B.state; p.job = B.job; p.timer = B.timer; p.bench = B.bench; p.sitY = B.sitY;
    p.h = p.wantH = B.h; p.target = B.target; p.standH = B.standH; if (B.metroGo !== undefined) p.metroGo = B.metroGo;
    const a = p.anim; a.over = B.over; a.overW = B.overW; p.keepOver = B.keepOver; a.seatPose = B.seatPose; a.benchW = B.benchW || 0; p.noSep = B.noSep;
    if (B.state === 'sit' && B.bench) { p.x = B.bench.x; p.z = B.bench.z; }
  },
  // the walking code calls this when a film or watch runs out
  done(p) {
    p.filmAt = null; p.crouched = false;
    if (p.mind) { p.mind.react = null; p.mind.goal = null; p.mind.next = Game.time + 0.3; }
    if (p.post) { this.goBack(p); return; }
    p.attachToRing();
  },
  // ---------- calling the police ----------
  startCall(p, M, S, delay) {
    if (this.calls.some(c => c.p === p)) return;
    const C = { p, S, t: 8 + Quantum.luck() * 6 + (delay || 0), t0: Game.time, crime: (S.inc && S.inc.crime) || S.kind, amt: S.amt, minL: S.minL || 0, x: S.x, z: S.z, said: false, masked: !!S.masked && !(M && M.knowsMask && Game.time - M.knowsMask < 900) };
    this.calls.push(C);
    this.stats.calls++;
    p.preCall = p.state === 'stand' || (p.state === 'idle' && p.timer > 100) ? { state: p.state, timer: p.timer } : null;
    p.state = 'call'; p.timer = C.t + 2; p.calling = true;
    // turn away from it
    p.wantH = Math.atan2(p.x - S.x, p.z - S.z);
    M.react = { kind: 'call', src: S, x: S.x, z: S.z, t0: Game.time, until: Game.time + C.t + 2 };
    if (!this.callToastT || Game.time - this.callToastT > 6) { this.callToastT = Game.time; if (d2(p.x, p.z, Player.x, Player.z) < 90 * 90) HUD.toast('A witness is calling the police'); }
  },
  // off the phone: back to whatever they were doing (at their post), or on their way
  endCall(p) {
    p.calling = false;
    if (p.mind) p.mind.react = null;
    const pc = p.preCall; p.preCall = null;
    if (p.state !== 'call') return;
    if (p.post && this.goBack(p)) return;
    if (pc) { p.state = pc.state; p.timer = pc.timer; } else { p.state = 'idle'; p.timer = 1; }
  },
  updateCalls(dt) {
    for (let i = this.calls.length - 1; i >= 0; i--) {
      const C = this.calls[i], p = C.p;
      C.t -= dt;
      // stopped: knocked down, hurt, frightened off the phone, or you right up in their face
      let stop = p.dead || p.rag || (!p.removed && p.state !== 'call' && p.state !== 'flee' && p.state !== 'cower');
      if (!p.removed && !p.dead && !Player.vehicle && d2(p.x, p.z, Player.x, Player.z) < 2.6 * 2.6 && (Arsenal.armed || Player.anim.guard > 0.5)) stop = true;
      if (stop) {
        this.calls.splice(i, 1); this.stats.cancelled++;
        if (!p.dead && !p.removed) { p.calling = false; p.preCall = null; if (p.mind) p.mind.react = null; if (p.state === 'call') { p.state = 'flee'; p.timer = 6; p.flee.x = Player.x; p.flee.z = Player.z; } }
        if (d2(p.x, p.z, Player.x, Player.z) < 60 * 60) HUD.toast('The call was cut off');
        continue;
      }
      if (!C.said && !p.removed && C.t < C.t0 + 99 && Game.time - C.t0 > 1.2) {
        C.said = true;
        this.bark(p, pick(['Police? Yes, I need to report...', 'Hello? 911? There\'s a...', 'Yes, I\'m watching him right now.', 'Send someone, please!']), 3.2, 'call');
      }
      // (gone out of reach: the call goes through all the same)
      if (C.t <= 0) {
        this.calls.splice(i, 1); this.stats.reports++;
        if (!p.removed) this.endCall(p);
        Police.report(C.crime, C.x, C.z, C.amt, C.minL, C.masked);
      }
    }
  },
  // ---------- a car worth looking at: people stop and stare, point, film it, say so; some go over for a look ----------
  carWatch() {
    const P = Player;
    let v = P.vehicle;
    if (v) { this.lastCar = v; this.lastCarT = Game.time; }
    else if (this.lastCar && !this.lastCar.removed && !this.lastCar.dead && Game.time - this.lastCarT < 120 && this.lastCar.speed < 0.5) v = this.lastCar;
    if (!v || v.dead || v.t.boat || v.t.air || v.policeUnit || Police.heatLevel >= 2) return;
    const wow = this.carWow(v);
    if (wow <= 0 || v.speed > 12) return;
    const now = Game.time, cx = v.cx, cz = v.cz, parked = v.speed < 0.5 && P.vehicle !== v, mil = !!(v.t.mil || v.t.tracked);
    let n = 0;
    for (const p of Peds.list) if (p.mind && ((p.mind.react && p.mind.react.kind === 'admire') || (p.job && p.job.admire))) n++;
    if (n >= 5) return;
    for (const p of Peds.list) {
      const M = p.mind;
      if (!M || p.dead || p.rag || p.removed || M.react || p.cop || p.gunType || p.hostile || p.calling) continue;
      const st = p.state;
      if (st !== 'walk' && st !== 'idle' && st !== 'stand' && st !== 'xwait' && st !== 'sit' && st !== 'chat' && st !== 'ems') continue;
      if (st === 'ems' && !(M.scripted && p.job && !p.job.back && !p.job.admire)) continue;
      if (now - (M.carT || -999) < 120) continue;
      const dd = d2(p.x, p.z, cx, cz);
      if (dd > 22 * 22 || dd < 2.2 * 2.2) continue;
      const d = Math.sqrt(dd);
      if (!this.sees(p, cx, cz, d, (v.y || 0) + 0.8)) continue;
      M.carT = now;
      if (Quantum.luck() > wow * (0.25 + 0.6 * M.pers.curious) * (1.15 - d / 26)) continue;
      M.sawCar = { name: v.t.name, t: this.now() };
      // (a tank or an armoured truck: the timid get out of its way)
      if (mil && M.pers.brave < 0.4 && st !== 'sit') { this.setReaction(p, M, 'flee', { x: cx, z: cz, sev: 0.5, kind: 'car' }); this.bark(p, pick(['Is that a TANK?!', 'Get out of the way!', 'What the...']), 2.2, 'alarm'); continue; }
      // (sitting down or in the middle of a chat: a look and a word)
      if (st === 'sit' || st === 'chat') { p.faceT = 3; if (Quantum.luck() < 0.55) this.bark(p, this.carLine(v, mil), 2.4, 'calm'); continue; }
      const closer = parked && !mil && d > 4 && Quantum.luck() < 0.4;
      this.setReaction(p, M, 'admire', { x: cx, z: cz, sev: 0, kind: 'admire', car: v, closer });
      if (Quantum.luck() < 0.7) this.bark(p, this.carLine(v, mil), 2.4, 'calm');
      this.stats.admired = (this.stats.admired || 0) + 1;
      if (++n >= 5) break;
    }
  },
  carWow(v) {
    if (v.t.mil || v.t.tracked) return 1.1;
    const tier = CAR_WOW[v.t.key] || 0;
    if (!tier) return 0;
    // (done up at the garages: a little more)
    const mods = v.mods ? Math.min(0.3, Object.keys(v.mods).length * 0.04) : 0;
    return Math.min(1.2, tier + mods);
  },
  carLine(v, mil) {
    if (mil) return pick(['Is that a TANK?!', 'You don\'t see that every day.', 'Are we being invaded?', 'What is that doing on the street?']);
    const n = v.t.name, top = (CAR_WOW[v.t.key] || 0) >= 1;
    return top ? pick(['Whoa, look at that!', `Is that a ${n}?!`, 'Now THAT\'s a car.', 'That thing costs more than my house.', 'Dream car right there.', 'I need a picture of this.', 'Who drives that around here?'])
      : pick(['Nice ride.', `Clean ${n}.`, 'Somebody\'s doing well.', 'Love that car.']);
  },
  // walking over to a parked one for a closer look (the 'ems' state, through walkBack); then a look, or a video
  admireStep(p, J, dt) {
    const v = J.admire;
    if (!v || v.removed || v.dead || v.speed > 3 || J.t > 25) { this.admireEnd(p, J); return; }
    if (!J.spot) { const s = Quantum.luck() < 0.5 ? 1 : -1, [x, z] = v.local(s * (v.t.Wd / 2 + 1.1), rand(-0.3, 0.3) * v.t.L); J.spot = { x, z }; }
    if (Emergency.walkTo(p, J.spot.x, J.spot.z, 1.3, dt)) {
      if (J.back) p.post = J.back;
      p.job = null; p.state = Quantum.luck() < 0.55 ? 'film' : 'watch'; p.timer = rand(5, 9); p.filmAt = v;
      if (p.mind) p.mind.react = { kind: 'admire', t0: Game.time, until: Game.time + p.timer + 0.5, x: v.x, z: v.z };
      if (Quantum.luck() < 0.6) this.bark(p, pick(['Look at the inside of it...', 'Unreal.', 'I have to send this to my brother.', 'What does something like this even cost?', 'Can I sit in it? Kidding. Kidding.']), 2.4, 'calm');
    }
  },
  admireEnd(p, J) {
    p.job = null; p.filmAt = null; if (p.mind) p.mind.react = null;
    if (J.back) { p.post = J.back; this.goBack(p); } else p.attachToRing();
  },
  // ---------- a car taken from them ----------
  // pulled out of it (or the owner of a parked one, coming out of a shop to find you in it): the timid panic and
  // run and call it in once they're clear; the hot-headed and the tough go after you (and fight you if you get out)
  afterJacked(p) {
    const J = p.jacked; p.jacked = null;
    const M = p.mind, v = J && J.v, P = Player;
    const mad = p.tough || (M && M.pers.temper > 0.6 && M.pers.brave > 0.3);
    const report = { kind: 'carjack', inc: BRAIN_INC.carjack, x: p.x, z: p.z, by: Player, mayCall: true, amt: J && J.owner ? 0.7 : 1, minL: 0, callers: 0, masked: typeof Mask !== 'undefined' && Mask.on };
    if (M) { M.saw = { kind: 'carjack', t: this.now() }; this.note(p, 'robbed'); }
    if (mad && !P.vehicle && !P.rag && d2(P.x, P.z, p.x, p.z) < 15 * 15) {
      p.state = 'fight'; p.aggro = 20;
      this.bark(p, pick(['You\'re dead!', 'Give me back my car!', 'Big mistake!', 'You picked the wrong car!']), 2.2, 'angry');
      return;
    }
    if (mad && v && P.vehicle === v && !v.dead) {
      p.state = 'chase'; p.chaseV = v; p.timer = rand(6, 11); p.chaseCall = report;
      this.bark(p, pick(['Hey! That\'s my car!', 'Get back here!', 'Stop! Thief!', 'Somebody stop him!', 'Get out of my car!']), 2.4, 'angry');
      this.hear('shout', p.x, p.z, { alarm: true, sev: 0.45, except: p });
      if (M) M.react = { kind: 'chase', t0: Game.time, until: Game.time + p.timer + 2, x: p.x, z: p.z };
      return;
    }
    if (J && J.owner) {
      // (the owner who isn't going to run after it: shouts after you and calls it in)
      this.bark(p, pick(['Hey! That\'s my car! Somebody call the police!', 'No, no, no! My car!', 'Stop! That\'s my car!']), 2.6, 'alarm');
      if (M) this.startCall(p, M, report, 1.2);
      return;
    }
    p.state = 'flee'; p.timer = rand(6, 9); p.flee.x = P.x; p.flee.z = P.z; p.panic = true;
    this.bark(p, pick(['Take it! Just take it!', 'Don\'t hurt me!', 'Oh my God, oh my God...', 'Somebody help!', 'My car!']), 2.4, 'alarm');
    if (M) M.react = { kind: 'flee', t0: Game.time, until: Game.time + p.timer + 1, x: P.x, z: P.z, callAfter: report };
  },
  // the chase is over (the car's gone, or they're out of breath): stand there, and call it in
  chaseOver(p) {
    const C = p.chaseCall; p.chaseCall = null; p.chaseV = null;
    if (p.mind) p.mind.react = null;
    p.state = 'idle'; p.timer = rand(3, 5);
    if (Quantum.luck() < 0.6) this.bark(p, pick(['Unbelievable!', 'My car...', 'I\'m calling the cops!', 'You won\'t get far!']), 2.4, 'angry');
    if (C && p.mind) this.startCall(p, p.mind, C, 0.8);
  },
  // now and then a parked car you take turns out to have its owner close by: out of a shop, back from lunch
  carOwner(v) {
    for (let k = 0; k < 10; k++) {
      const a = Quantum.luck() * TAU, r = rand(7, 16), x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r;
      if (onRoad(x, z) || !pointFree(x, z, 0.45, CURB)) continue;
      const p = Peds.spawnAt(x, z, { h: Math.atan2(v.x - x, v.z - z), state: 'idle' });
      if (!p) return null;
      p.timer = 1e9; p.jacked = { v, t: Game.time, owner: true };
      this.afterJacked(p);
      this.stats.owners = (this.stats.owners || 0) + 1;
      return p;
    }
    return null;
  },
  // ---------- the close-in checks: guns pointed at people, barging, a car too close ----------
  alertTick() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot') return;
    const raised = P.raised && Arsenal.armed;
    const ad = P.aimDir;
    for (const p of Peds.list) {
      const M = p.mind;
      if (!M || p.dead || p.rag || p.removed) continue;
      const dx = p.x - P.x, dz = p.z - P.z, dd = dx * dx + dz * dz;
      if (dd > 18 * 18) { if (M.aimT) M.aimT = 0; continue; }
      const d = Math.sqrt(dd);
      // a gun on them: hands up (or run, or freeze); held on them a while, they hand over what they've got
      let aimed = false;
      if (raised && d < 12 && ad) {
        const c = (dx * ad.x + dz * ad.z) / (d * (Math.hypot(ad.x, ad.z) || 1));
        aimed = P.aimFoe === p || (c > 0.985 && d < 10) || (c > 0.95 && d < 4);
      }
      if (aimed && !p.hostile && !p.gunType && p.state !== 'fight' && !p.cop && !p.staff) {
        M.aimT = (M.aimT || 0) + 0.2;
        this.gunpoint(p, M, d);
      } else if (M.aimT) {
        M.aimT = Math.max(0, M.aimT - 0.2);
        // (the gun's off them: they run, and the call, if they're making one, comes once they're clear)
        if (M.aimT <= 0 && p.state === 'handsup') { p.state = 'flee'; p.timer = 6 + Quantum.luck() * 4; p.flee.x = P.x; p.flee.z = P.z; }
      }
    }
    // a gun out in the open: the people who see it get scared (once every few seconds)
    if (raised && (!this.brandT || Game.time - this.brandT > 3)) {
      this.brandT = Game.time;
      // (in a gunfight someone else started, nobody calls in the gun: they call in the gunfight, or run)
      const S = { kind: 'brandish', x: P.x, y: P.y + 1.2, z: P.z, sev: 0.55, by: Player, r: 25, sight: true, sound: false, inc: BRAIN_INC.brandish, film: false, t: Game.time, id: ++this.incId, mayCall: !Police.underFire(), amt: 0.6, minL: 0, callers: 0, masked: Mask.on };
      this.stimulus(S);
    }
  },
  gunpoint(p, M, d) {
    const Pp = M.pers;
    if (p.state !== 'handsup') {
      // the very brave (and hot-headed) sometimes just run for it; the rest put their hands up
      if (Pp.brave > 0.82 && Pp.temper > 0.6 && Quantum.luck() < 0.3) { this.setReaction(p, M, 'flee', { x: Player.x, z: Player.z, sev: 0.8, kind: 'gunpoint' }); return; }
      if (p.state === 'sit') p.standUp();
      if (p.group) p.leaveChat();
      p.nav = null; p.calling = false; p.state = 'handsup'; p.timer = 3; p.faceT = 3;
      const threat = Quantum.luck() < 0.3 + 0.4 * (1 - Pp.temper * 0.5) ? { kind: 'brandish', inc: BRAIN_INC.brandish, x: Player.x, z: Player.z, by: Player, mayCall: true, amt: 0.6, minL: 0, callers: 0, masked: Mask.on } : null;
      M.react = { kind: 'handsup', t0: Game.time, until: Game.time + 60, x: Player.x, z: Player.z, callAfter: threat };
      this.note(p, 'threatened');
      if (Quantum.luck() < 0.6) this.bark(p, pick(['Okay, okay!', 'Don\'t shoot!', 'Please, I\'ve got kids!', 'Easy, easy...', 'Take it, just take it!']), 2.2, 'alarm');
      this.stats.reactions.handsup = (this.stats.reactions.handsup || 0) + 1;
    }
    p.timer = Math.max(p.timer, 1.2); p.handsUpT = 0.6; p.faceT = 0.6;
    // kept at gunpoint: they hand it over
    if (M.aimT > 2.4 && !M.robbed && d < 8) {
      M.robbed = true; M.robbedT = Game.time;
      if (M.react) M.react.callAfter = { kind: 'mugging', inc: BRAIN_INC.mugging, x: p.x, z: p.z, by: Player, mayCall: true, amt: 1, minL: 0, callers: 0, masked: Mask.on };
      const wl = (p.look && p.look.wealth) !== undefined ? p.look.wealth : wealthAt(p.x, p.z);
      const cash = Math.round((wl >= 2 ? rand(50, 220) : wl === 1 ? rand(20, 95) : rand(6, 40)) / 1) | 0;
      Game.addCash(cash); Audio.cash && Audio.cash();
      HUD.toast(`They hand over $${cash}`);
      this.note(p, 'robbed');
      this.stats.robbed++;
      this.bark(p, pick(['Here! Take it!', 'That\'s all I have!', 'Please, just go...']), 2.2, 'alarm');
      Police.crime('mugging', p.x, p.z);
    }
  },
  // a car (yours) coming too close past someone on foot: they jump, they shout, they remember
  nearMisses() {
    const v = Player.vehicle;
    if (!v || v.dead || v.speed < 7) return;
    const fx = Math.sin(v.h), fz = Math.cos(v.h), half = v.t.Wd / 2, len = v.t.L / 2;
    for (const p of Peds.list) {
      const M = p.mind;
      if (!M || p.dead || p.rag || p.removed || p.state === 'leavecar') continue;
      const dx = p.x - v.cx, dz = p.z - v.cz;
      if (dx * dx + dz * dz > 8 * 8) continue;
      const along = dx * fx + dz * fz, lat = Math.abs(-dx * fz + dz * fx);
      if (Math.abs(along) < len + 0.3 && lat < half + 1.15 && lat > half + 0.25 && Game.time - M.nmT > 3) {
        M.nmT = Game.time;
        this.stats.nearmiss++;
        this.note(p, 'nearmiss');
        // a jump back from the car
        const sg = Math.sign(-dx * fz + dz * fx) || 1, sx = -fz * sg, sz = fx * sg;
        p.shove(sx * 1.8, sz * 1.8); p.anim.jolt(-2, 0, 0, 3, (Quantum.luck() - 0.5) * 3, 0);
        if (p.state === 'sit' || p.state === 'stand') continue;
        if (M.pers.temper > 0.35 || Quantum.luck() < 0.3) {
          p.faceT = 2.5; p.anim.face = [0, 0.15, -0.9]; p.anim.gest = 1;
          Game.later(2.4, () => { if (!p.removed) p.anim.face = null; });
          this.bark(p, pick(['Hey! Slow down!', 'Watch it!', 'Are you crazy?!', 'You almost hit me!', 'Learn to drive!']), 2.2, 'angry');
          this.hear('shout', p.x, p.z, { sev: 0.1 });
        } else this.setReaction(p, M, 'flee', { x: v.cx, z: v.cz, sev: 0.5, kind: 'car' });
      }
    }
  },
  // someone barged into (Peds.separate tells us): a look, a word, and the tough ones push back
  bumped(p) {
    const M = p.mind;
    if (!M) return;
    const twice = Game.time - M.bumpT < 8;
    M.bumpT = Game.time;
    this.note(p, 'bumped');
    if (twice && p.tough && !p.tag && Quantum.luck() < 0.7) {
      p.state = 'fight'; p.aggro = 14; p.faceT = 0;
      this.bark(p, pick(['You want a problem?', 'Do that again. I dare you.', 'Okay, that\'s it!']), 2.2, 'angry');
      this.stats.reactions.fight = (this.stats.reactions.fight || 0) + 1;
      return;
    }
    if (M.pers.temper > 0.55 && Game.time - M.saidT > 5) { M.saidT = Game.time; this.bark(p, pick(['Hey! Watch it!', 'Excuse you!', 'Seriously?', 'Watch where you\'re going!']), 2, 'angry'); }
  },
  // hit by the player (fists): remember it; the tough ones fight, the rest run (Ped.takeHit decides with this)
  struck(p) {
    const M = p.mind;
    if (!M) return;
    this.note(p, 'hit');
    M.alert = 1;
    this.victim = p; this.victimT = Game.time;
  },
  // ---------- watching the player: recognising them, greetings, avoiding ----------
  watchPlayer() {
    const P = Player, pv = P.vehicle;
    if (pv && pv.speed > 4) return;
    for (const p of Peds.list) {
      const M = p.mind;
      if (!M || p.dead || p.rag || p.removed || M.react) continue;
      const dd = d2(p.x, p.z, P.x, P.z);
      if (dd > 14 * 14) continue;
      const d = Math.sqrt(dd);
      if (!this.sees(p, P.x, P.z, d, P.y + 1.4)) continue;
      const anon = this.anon(M);
      // known and liked (or not): regulars greet or turn away (not a face in a ski mask)
      if (M.reg && !M.managed && !anon) this.greet(p, M, d);
      // (people chatting who know what you did: a quiet word, and they break it up)
      if (p.state === 'chat' && p.group && !anon && (M.knows || M.op < -0.3) && d < 9 && Game.time - (M.whisperT || -99) > 60) {
        M.whisperT = Game.time;
        this.bark(p, pick(['Don\'t look now. That\'s him.', 'That\'s the guy. From before.', 'Let\'s go. Slowly.', 'Is that... him?']), 2.4, 'calm');
        const G = p.group; Game.later(2.2, () => { for (const q of (G.m || []).slice()) if (!q.removed && q.group === G) q.leaveChat(); });
        continue;
      }
      // a stranger who knows what you did (they saw it, or it's the talk of the block): the timid run, the
      // rest keep their distance. In a mask: a masked stranger unsettles anyone, one with a gun out more so,
      // and the one in the mask they saw (or heard about) doing it, most of all
      let fp = -1;
      if (anon) {
        const ms = M.maskSaw && this.now() - M.maskSaw.t < 3 ? M.maskSaw.sev : 0;
        fp = 0.38 + ms + (Arsenal.armed && !pv ? 0.25 : 0);
      } else if (!M.reg && !p.tag && (M.op < -0.25 || M.knows)) fp = clamp(-M.op, 0, 1) + (M.knows ? M.knows.sev * 0.4 : 0);
      if (fp > 0 && !p.tag && !(M.reg && M.managed)) {
        if (fp > 0.35 && fp * (1.3 - M.pers.brave) > 0.55 && d < 12) {
          this.setReaction(p, M, 'flee', { x: P.x, z: P.z, sev: 0.6, kind: 'sighting' });
          if (Game.time - M.saidT > 10) { M.saidT = Game.time; this.bark(p, anon ? pick(['He\'s wearing a mask!', 'Oh God, a mask...', 'It\'s the guy in the mask!']) : pick(['That\'s him!', 'It\'s that guy!', 'Oh no, not him...']), 2.2, 'alarm'); }
          if (fp > 0.8 && Quantum.luck() < 0.25 && (!this.sightCallT || Game.time - this.sightCallT > 90)) { this.sightCallT = Game.time; this.startCall(p, M, { kind: 'sighting', inc: { crime: 'sighting' }, x: P.x, z: P.z, amt: 0.6, minL: 0, masked: anon }, 2); }
          continue;
        } else if (fp > 0.35 && d < 8 && Game.time - (M.avoidT || -99) > 12) {
          // turn back the way they came, or turn away
          M.avoidT = Game.time;
          if (p.state === 'walk') { p.dir = -p.dir; p.faceT = 0; }
          else if (p.state === 'idle' || p.state === 'stand') p.wantH = Math.atan2(p.x - P.x, p.z - P.z);
        }
      }
      // someone you helped: a thank-you
      if (!anon && !M.reg && M.op > 0.35 && Game.time - M.hiT > 60 && M.inc.some(i => i[0] === 'helped' && !i[2])) { M.hiT = Game.time; p.waveT = 1.4; p.faceT = 2; this.bark(p, pick(['Thank you again!', 'My hero!', 'Hey, thanks for before!']), 2.4, 'calm'); }
      // asking for change
      if (M.goal && M.goal.kind === 'ask' && d < 5 && Game.time - M.hiT > 25) { M.hiT = Game.time; p.faceT = 2; this.bark(p, pick(['Spare some change?', 'Anything helps, friend.', 'Got a dollar?']), 2.4, 'calm'); }
    }
  },
  // ---------- the ski mask going on or coming off in front of people ----------
  // anyone who sees it now knows the face behind the mask: taking it off, those who saw the masked man at work
  // put two and two together (and some call it in, with your face this time); putting it on, it frightens them
  maskChange(on) {
    const P = Player, now = this.now();
    let told = 0;
    for (const p of Peds.list) {
      const M = p.mind;
      if (!M || p.dead || p.rag || p.removed || p.cop) continue;
      const dd = d2(p.x, p.z, P.x, P.z);
      if (dd > 25 * 25) continue;
      const d = Math.sqrt(dd);
      if (!this.sees(p, P.x, P.z, d, P.y + 1.4)) continue;
      M.knowsMask = Game.time;
      const ms = M.maskSaw && now - M.maskSaw.t < 3 ? M.maskSaw.sev : 0;
      if (!on && ms > 0) {
        // it was you
        M.op = clamp(M.op - ms * 0.6, -1, 1);
        M.knows = { sev: ms, t: now };
        if (M.reg) this.saveReg(M);
        if (!M.react) { p.faceT = 2.5; if (told < 2) { told++; this.bark(p, pick(['It\'s him! The guy in the mask!', 'I saw your face!', 'That was you!']), 2.4, 'alarm'); } }
        if (Quantum.luck() < 0.6 && (!this.faceCallT || Game.time - this.faceCallT > 45)) { this.faceCallT = Game.time; this.startCall(p, M, { kind: 'sighting', inc: { crime: 'sighting' }, x: P.x, z: P.z, amt: 0.6, minL: 0, masked: false }, 1.5); }
      } else if (on) {
        // someone pulling a ski mask on in front of you
        M.alert = Math.max(M.alert, 0.5);
        if (!M.react && !p.tag) {
          if (M.pers.brave < 0.4 || Arsenal.armed) this.setReaction(p, M, 'flee', { x: P.x, z: P.z, sev: Arsenal.armed ? 0.6 : 0.45, kind: 'sighting' });
          else { p.faceT = 2.5; }
          if (told < 2 && Quantum.luck() < 0.6) { told++; this.bark(p, pick(['Why are you putting on a mask?', 'Whoa, whoa...', 'Oh no. No no no.']), 2.4, 'alarm'); }
        }
        if (Arsenal.armed && Quantum.luck() < 0.35 && (!this.faceCallT || Game.time - this.faceCallT > 45)) { this.faceCallT = Game.time; this.startCall(p, M, { kind: 'brandish', inc: BRAIN_INC.brandish, x: P.x, z: P.z, amt: 0.5, minL: 0, masked: false }, 1.5); }
      }
    }
  },
  // ---------- friends ----------
  // two people are friends if their pairing hash says so (about one pair in thirty), or neighbours from the
  // same block now and then
  friends(a, b) {
    const A = a.mind, B = b.mind;
    if (!A || !B) return false;
    const h = brainHash(A.id < B.id ? A.id + '|' + B.id : B.id + '|' + A.id);
    return h % 1000 < 34;
  },
  socialTick(p, M) {
    const G = M.goal;
    if (p.state !== 'walk' || p.partner || p.group || p.dogWalker || p.jogger) return false;
    if (Game.time - M.friendT < 120) return false;
    const want = (1 - M.needs.social) * 0.6 + M.pers.chatty * 0.5 + (G && G.kind === 'mingle' ? 0.4 : 0);
    if (want < 0.45) return false;
    for (const q of Peds.list) {
      const Q = q.mind;
      if (!Q || q === p || q.state !== 'walk' || Q.react || Q.managed || q.partner || q.group || q.dogWalker || q.jogger || q.tag) continue;
      if (Game.time - Q.friendT < 120) continue;
      const dd = d2(q.x, q.z, p.x, p.z);
      if (dd > 11 * 11 || dd < 1) continue;
      if (!this.friends(p, q)) continue;
      if (!this.sees(p, q.x, q.z)) continue;
      return this.meet(p, q);
    }
    return false;
  },
  meet(a, b) {
    const A = a.mind, B = b.mind;
    const blk = a.block;
    if (!blk) return false;
    A.friendT = B.friendT = Game.time;
    this.stats.meets++;
    // a wave, then into a little group off to the side of the sidewalk
    a.waveT = 1.2; b.waveT = 1.2;
    const s = ringProject(blk, (a.x + b.x) / 2, (a.z + b.z) / 2);
    ringPos(blk, s, _rp);
    const ix = (blk.rx0 + blk.rx1) / 2 - _rp.x, iz = (blk.rz0 + blk.rz1) / 2 - _rp.z;
    const inx = Math.abs(Math.sin(_rp.h)) > 0.5 ? 0 : Math.sign(ix), inz = Math.abs(Math.sin(_rp.h)) > 0.5 ? Math.sign(iz) : 0;
    const cx = _rp.x + inx * 0.9, cz = _rp.z + inz * 0.9;
    const chat = (A.pers.chatty + B.pers.chatty) / 2;
    const Gp = { m: [a, b], cx, cz, spk: 0, swapT: 1.5 + Quantum.luck() * 2, t: 15 + Quantum.luck() * 25 + chat * 30, laugh: 0, friends: true };
    for (const [p, side] of [[a, -1], [b, 1]]) {
      p.nav = null; p.state = 'chat'; p.group = Gp; p.timer = 9999; p.block = blk; p.s = s; p.target = null; void side;
    }
    // stand either side of the middle
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    a.walkTo = { x: cx - dx / l * 0.55, z: cz - dz / l * 0.55 }; b.walkTo = { x: cx + dx / l * 0.55, z: cz + dz / l * 0.55 };
    Peds.groups.push(Gp);
    this.walks.push({ a, b, G: Gp, phase: 'chat', t: 0 });
    for (const p of [a, b]) { const M = p.mind; this.feed(M, 'social', 0.4); this.feed(M, 'fun', 0.1); M.goal = { kind: 'friend', score: 1, t0: Game.time, done: false, max: 300 }; }
    if (Quantum.luck() < 0.5) this.bark(a, pick(['Hey! Long time!', 'Look who it is!', 'Hey, you!', 'No way, hi!']), 2, 'calm');
    return true;
  },
  walks: [],
  // after the chat: some walk on together for a while, side by side, talking
  updateWalks(dt) {
    for (let i = this.walks.length - 1; i >= 0; i--) {
      const Wk = this.walks[i], a = Wk.a, b = Wk.b;
      Wk.t += dt;
      // edge in toward the spot by the wall first
      for (const p of [a, b]) if (p.walkTo && p.state === 'chat') { const dx = p.walkTo.x - p.x, dz = p.walkTo.z - p.z, d = Math.hypot(dx, dz); if (d > 0.05) { const k = Math.min(1, dt * 2.2 / d); p.x += dx * k; p.z += dz * k; } else p.walkTo = null; }
      const gone = a.removed || b.removed || a.dead || b.dead || a.rag || b.rag;
      if (gone) { this.walks.splice(i, 1); continue; }
      if (Wk.phase === 'chat') {
        if (a.state === 'chat' || b.state === 'chat') continue;
        // the chat's over (updateGroups let them go): together, or each their own way
        const together = Quantum.luck() < 0.2 + 0.5 * (a.mind.pers.chatty + b.mind.pers.chatty) / 2 && a.state === 'walk' && b.state === 'walk' && a.block && a.block === b.block;
        if (!together) { this.walks.splice(i, 1); continue; }
        Wk.phase = 'walk'; Wk.t = 0; Wk.until = 40 + Quantum.luck() * 70;
        b.s = a.s; b.dir = a.dir; b.speed = a.speed = Math.min(a.speed, b.speed);
        a.partner = b; b.partner = a; a.pairSide = -1; b.pairSide = 1; a.pairT = 1; a.latR = -0.04; b.latR = 0.64;
        a.mind.goal = b.mind.goal = { kind: 'friend', score: 1, t0: Game.time, done: false, max: Wk.until + 10 };
        continue;
      }
      if (Wk.t > Wk.until || !a.partner || a.partner !== b) {
        if (a.partner === b) { a.partner = null; b.partner = null; a.anim.talk = b.anim.talk = false; }
        if (Quantum.luck() < 0.5) { a.waveT = 1; b.waveT = 1; }
        for (const p of [a, b]) if (p.mind && p.mind.goal) p.mind.goal.done = true;
        b.dir = -a.dir;
        this.walks.splice(i, 1);
      }
    }
  },
  // ---------- asking for change: a few corners on the poorer streets, the same person each day ----------
  askSpots() {
    if (this._ask) return this._ask;
    const out = [], R = mulberry32(7731);
    const used = new Set();
    for (const s of Shops.list) {
      if (s.wealth > 1 || R() > 0.07) continue;
      const b = blockAt(s.out.x, s.out.z);
      if (!b || used.has(b)) continue;
      // against the wall a few steps along from the door
      const W0 = s.W, u = s.ru0 + 0.9;
      const x = W0.ax + W0.tx * u + W0.nx * 0.55, z = W0.az + W0.tz * u + W0.nz * 0.55;
      if (!pointFree(x, z, 0.35)) continue;
      used.add(b);
      out.push({ i: out.length, x, z, h: Math.atan2(W0.nx, W0.nz), p: null, t: 0 });
    }
    return (this._ask = out);
  },
  updateAsk() {
    const hr = Time.hour, day = hr > 8.5 && hr < 20.5;
    for (const A of this.askSpots()) {
      const near = d2(A.x, A.z, Player.x, Player.z) < 95 * 95;
      if (A.p && (A.p.removed || A.p.dead)) A.p = null;
      if (A.p && (!near || !day) && (A.p.rag || CityLife.hidden(A.p.x, A.p.z, 40))) { if (!A.p.rag && !A.p.dead) A.p.remove(); A.p = null; continue; }
      if (A.p || !near || !day || !CityLife.hidden(A.x, A.z, 40) || !CityLife.room()) continue;
      const id = 'ph:' + A.i;
      if (this.liveReg(id)) continue;
      const look = this.regLook(id, { wealth: 0, carry: 'cup', backpack: Quantum.luck() < 0.5, jacket: Quantum.luck() < 0.5, phone: false, glasses: false });
      const p = Peds.spawnAt(A.x, A.z, { h: A.h, look, state: 'idle', tag: 'life', reg: id });
      p.timer = 1e9; p.life = true; p.anim.stance = null;
      if (p.mind) { p.mind.goal = { kind: 'ask', score: 1, t0: Game.time, done: false, max: 1e9 }; p.mind.managed = 'ask'; }
      A.p = p;
    }
  },
  // ---------- the player hands someone money (asking for change, or anyone you're facing who'll take it) ----------
  giveSpot() {
    if (Player.vehicle || Player.state !== 'foot' || Player.raised) return null;
    let best = null, bd = 1.8 * 1.8;
    const fx = Math.sin(Player.h), fz = Math.cos(Player.h);
    for (const p of Peds.list) {
      const M = p.mind;
      if (!M || p.dead || p.rag || M.react || p.cop || p.hostile) continue;
      if (!(M.goal && M.goal.kind === 'ask') && !M.reg) continue;
      const dx = p.x - Player.x, dz = p.z - Player.z, dd = dx * dx + dz * dz;
      if (dd > bd || (dx * fx + dz * fz) < 0) continue;
      bd = dd; best = p;
    }
    return best;
  },
  // ---------- buying from a food cart: the vendor gets to know you ----------
  cartSpot() {
    if (Player.vehicle || Player.state !== 'foot' || Player.raised || !CityLife.carts) return null;
    for (const K of CityLife.carts) {
      if (Math.abs(K.front.x - Player.x) > 2 || Math.abs(K.front.z - Player.z) > 2 || d2(K.front.x, K.front.z, Player.x, Player.z) > 1.9 * 1.9) continue;
      const v = K.vendor;
      if (!CityLife.cartOpen(K) || !v.mind || v.mind.react || v.state === 'call' || v.state === 'flee') continue;
      return K;
    }
    return null;
  },
  buyFromCart(K) {
    const v = K.vendor, M = v.mind, [, price, heal, text] = CART_FOOD[K.ki] || CART_FOOD[0];
    v.faceT = 2.5;
    if (Mask.on) { this.bark(v, pick(['Mask off first, friend.', 'Not in that mask.', 'I don\'t serve masks.']), 2.4, 'angry'); this.stats.refused++; return; }
    if (M.op < -0.5) { this.bark(v, this.line(v, 'refuse') || pick(['Not for you.', 'Find another cart.', 'I don\'t want your money.']), 2.4, 'angry'); this.stats.refused++; return; }
    if (!payOr(price)) return;
    // eaten right there (the health comes with it)
    if (typeof Meals !== 'undefined' && !Acts.cur) Meals.cartMeal(K.ki, heal, text);
    else { Player.health = Math.min(Player.maxHealth, Player.health + heal); HUD.toast(`${text}  +${heal} health`); Game.stat && Game.stat('meals'); Physique.ate('snack'); }
    this.note(v, 'bought', 2);
    v.anim.nod = 1; v.anim.gest = 0.8;
    this.bark(v, M.op > 0.3 ? (this.line(v, 'regular') || pick(['The usual!', 'For you, a little extra.', 'Good to see you again!'])) : pick(['Here you go.', 'Enjoy!', 'Next!']), 2.2, 'calm');
  },
  prompt(key) {
    const K = this.cartSpot();
    if (K) { const [what, price] = CART_FOOD[K.ki] || CART_FOOD[0]; return `${key('E')} Buy ${what} ($${price})`; }
    const p = this.giveSpot();
    if (!p) return null;
    return p.mind.goal && p.mind.goal.kind === 'ask' ? `${key('E')} Give $10` : `${key('E')} Say hello`;
  },
  interact() {
    const K = this.cartSpot();
    if (K) { this.buyFromCart(K); return true; }
    const p = this.giveSpot();
    if (!p) return false;
    const M = p.mind;
    if (this.anon(M) && !(M.goal && M.goal.kind === 'ask')) { p.faceT = 2; this.bark(p, pick(['Do I know you?', 'Uh... can I help you?', 'What\'s with the mask?']), 2.2, 'calm'); M.alert = Math.max(M.alert, 0.3); return true; }
    if (M.goal && M.goal.kind === 'ask') {
      if (Save.d.cash < 10) { HUD.toast('You don\'t have $10'); return true; }
      Game.addCash(-10);
      this.note(p, 'money');
      p.faceT = 2.5; p.anim.nod = 1;
      this.bark(p, this.line(p, 'thanks') || pick(['Bless you.', 'Thank you, really.', 'You\'re a good one.', 'God bless.']), 2.4, 'calm');
      this.raiseDanger(p.x, p.z, -0.04);
      return true;
    }
    p.faceT = 2.5;
    if (M.op < -0.3) { this.bark(p, this.line(p, 'avoid') || pick(['I\'ve got nothing to say to you.', 'Leave me alone.']), 2.4, 'angry'); return true; }
    this.note(p, 'greeted');
    this.bark(p, this.line(p, 'hello') || pick(['Hey there.', 'How\'s it going?', 'Good to see you.', 'Hi!']), 2.2, 'calm');
    p.anim.nod = 1;
    return true;
  },
  // ---------- shop counters: regulars remember ----------
  // returns false to refuse service
  serve(shop) {
    const rec = Interiors.built.get(shop.id);
    if (!rec) return true;
    const st = rec.peds.find(q => q.staff && q.mind && !q.dead && q.staff !== 'guard' && q.staff !== 'dj');
    if (!st) return true;
    const M = st.mind;
    // nobody serves a ski mask
    if (Mask.on) { st.faceT = 2.5; this.bark(st, this.line(st, 'mask') || pick(['Take that mask off first.', 'Not with that mask on, pal.', 'Mask off, or out.']), 2.6, 'angry'); this.stats.refused++; M.alert = Math.max(M.alert, 0.5); return false; }
    if (M.op < -0.5) {
      st.faceT = 2.5;
      this.bark(st, this.line(st, 'refuse') || pick(['I\'m not serving you.', 'Get out of my shop.', 'We\'re closed. For you.']), 2.6, 'angry');
      this.stats.refused++;
      return false;
    }
    this.note(st, 'bought');
    if (M.op > 0.3 && Quantum.luck() < 0.6) this.bark(st, this.line(st, 'regular') || pick(['The usual?', 'Good to see you again.', 'On the house next time. Maybe.']), 2.2, 'calm');
    return true;
  },
  // ---------- incidents: old ones go ----------
  decayIncidents() {
    const t = Game.time;
    this.incidents = this.incidents.filter(S => t - S.t < 60);
  },
  // ---------- barks: a line over someone's head ----------
  initBarks() {
    const host = $('hud') || document.body;
    this.barkEls = [];
    for (let i = 0; i < 6; i++) { const el = document.createElement('div'); el.className = 'bark'; el.hidden = true; host.appendChild(el); this.barkEls.push({ el, p: null, t: 0 }); }
    this.barkLog = [];
  },
  bark(p, text, dur = 2.2, kind = 'calm') {
    if (!text || !p || p.removed) return;
    this.barkLog.push({ t: +Game.time.toFixed(1), text, kind });
    if (this.barkLog.length > 40) this.barkLog.shift();
    if (d2(p.x, p.z, camera.position.x, camera.position.z) > 40 * 40) return;
    Voices.street(p, text, kind);
    let slot = this.barkEls.find(b => b.p === p) || this.barkEls.find(b => !b.p) || this.barkEls.reduce((a, b) => (a.t < b.t ? a : b));
    slot.p = p; slot.t = dur; slot.el.textContent = text; slot.el.className = 'bark ' + kind;
  },
  updateBarks(dt) {
    const v = this._bv3 || (this._bv3 = new THREE.Vector3());
    for (const b of this.barkEls) {
      if (!b.p) continue;
      b.t -= dt;
      const p = b.p;
      // (a caller keeps their phone sign up while they talk)
      if (p.calling && !p.removed && !p.dead) b.t = Math.max(b.t, 0.2);
      if (b.t <= 0 || p.removed || p.dead) { b.p = null; b.el.hidden = true; continue; }
      v.set(p.x, p.y + 2.05 * (p.rig ? p.rig.S : 1), p.z).project(camera);
      const dd = d2(p.x, p.z, camera.position.x, camera.position.z);
      if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 || dd > 45 * 45) { b.el.hidden = true; continue; }
      b.el.hidden = false;
      b.el.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - v.y) / 2 * innerHeight).toFixed(1)}px)`;
      b.el.style.opacity = Math.min(1, b.t * 3).toFixed(2);
    }
  },
  // ---------- room for named characters (another module's) ----------
  // def: { id, name, pers?, plan(hr, mind)?, say(kind, ped, ctx)?, onIncident(kind, ped)? }. Their peds get a mind
  // with Brain.adopt(ped, { reg: def.id, character: def }); the id keeps their memory in the save.
  registerCharacter(def) { if (def && def.id) this.characters.set(def.id, def); return def; },
  // keep a post for a character so the ordinary regular isn't put there (kind: 'staff', 'house', 'cart', 'club')
  reserve(kind, key, id) { this.reserved.set(kind + ':' + key, id); },
  reservedBy(kind, key) { return this.reserved.get(kind + ':' + key) || null; },
  // ---------- debugging and the test bots ----------
  describe(p) {
    const M = p && p.mind;
    if (!M) return null;
    const f = v => +v.toFixed(2);
    return { id: M.id, role: M.role, plan: this.planOf(M, Time.hour), pers: { b: f(M.pers.brave), t: f(M.pers.temper), c: f(M.pers.curious), s: f(M.pers.chatty) }, needs: { h: f(M.needs.hunger), e: f(M.needs.energy), f: f(M.needs.fun), s: f(M.needs.social) }, goal: M.goal && M.goal.kind, react: M.react && M.react.kind, op: f(M.op), inc: M.inc.map(i => i[0]), state: p.state, reg: M.reg };
  },
};
