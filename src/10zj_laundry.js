// ============================================================
// Laundry (V49). Clothes get dirty as you wear them, and need a wash. Each outfit in the wardrobe at home keeps
// its own state: sweat (fresh after a run, a fight, a workout or a hot afternoon, drying to a stale smell), dust
// and grime (a fall, a fight, the ground), spots down the front (eating, a spilled drink), and how long it's been
// worn. It shows on the clothes (07_humanparts.js paints it), and people notice. What you take off dirty goes in
// the hamper at home; wash it in the laundry room at home, or take the bag to a laundromat (the LAUNDROMAT signs):
// washers, dryers, a change machine, the folding table, and people doing their own wash.
// ============================================================
const LAUNDRY_LINES = {
  sweaty: ['Hot one today, huh?', 'You run here?', 'Rough workout?', 'Somebody\'s been busy.'],
  dirty: ['Rough day?', 'Whoa. You okay?', 'You fall down or something?', 'Laundry day, huh?'],
  smelly: ['Man, you need a shower.', 'Phew. Laundry day, buddy.', 'Is that... you?', 'Somebody needs a wash.'],
  stained: ['You got a little something there.', 'Lunch went well, huh?', 'Nice shirt. Is that ketchup?'],
};
const Laundry = {
  barkT: 8, abs: null, painted: null,
  keyOf(i) { if (i === undefined) i = Save.d.home ? Save.d.home.outfit : 0; return String(i === undefined ? 0 : i); },
  // an outfit's state: sweat (fresh, drying), stale (dried in), grime, stains (sixths: up to six spots), worn (days),
  // and where its spots fall
  rec(key = this.keyOf()) {
    const H = Save.d.home;
    if (!H.dirt) H.dirt = {};
    return H.dirt[key] || (H.dirt[key] = { sweat: 0, stale: 0, grime: 0, stains: 0, worn: 0, seed: Math.random() });
  },
  // how much a set of clothes needs a wash, 0..1: clean under 0.15, worn under 0.5, dirty from there
  need(r) { return r ? clamp(r.worn * 0.4 + r.stale * 1.2 + r.grime * 0.9 + r.stains * 0.8 + r.sweat * 0.3, 0, 1) : 0; },
  state(r) { const n = this.need(r); return n < 0.15 ? 'clean' : n < 0.5 ? 'worn' : 'dirty'; },
  // what you're wearing: how it looks (sweat and grime and spots), and how it smells to the people round you
  worn() { return this.rec(); },
  smell(r = this.rec()) { return clamp(r.stale * 1.4 + r.worn * 0.35 + r.sweat * 0.5 - 0.15, 0, 1); },
  // the look's dirt fields from the record (fresh sweat shows strongest, dried-in sweat a little)
  dress(L, r = this.rec()) {
    L.sweat = clamp(r.sweat + r.stale * 0.35, 0, 1); L.grime = r.grime; L.stains = r.stains; L.dirtSeed = r.seed;
    return L;
  },
  // ---- things that happen to your clothes ----
  sweatUp(a) { const r = this.rec(); r.sweat = Math.min(1, Math.max(r.sweat, a)); },
  fell() { const r = this.rec(); r.grime = Math.min(1, r.grime + 0.12 + Math.random() * 0.06); },
  spill(p = 0.25) { if (Math.random() < p) { const r = this.rec(); r.stains = Math.min(1, r.stains + 1 / 6); } },
  // clean again (a wash, or a new outfit from a shop)
  clean(key) { const H = Save.d.home; if (H.dirt) delete H.dirt[key]; if (key === this.keyOf()) this.painted = null; },
  update(dt) {
    if (Game.state !== 'play' || !Save.d.home || !Player.look) return;
    this.tickAll(dt);
    const P = Player, r = this.rec();
    // a day in the same clothes counts (game time, the jumps of a skip or a sleep included)
    const abs = (Save.d.day || 0) * 24 + Time.hour;
    if (this.abs !== null && abs > this.abs) r.worn = Math.min(3, r.worn + (abs - this.abs) / 24);
    this.abs = abs;
    // sweat: sprinting and running, a fight, a hot afternoon out in the sun; it dries off slowly into the cloth
    let ex = 0, amb = 0;
    if (P.state === 'foot' && !P.vehicle) {
      const sp = Math.hypot(P.vx || 0, P.vz || 0);
      // (a second here is a minute of the day: twenty minutes' running soaks a shirt through)
      if (sp > 6) ex = 0.022; else if (sp > 3.5) ex = 0.008;
      if (P.anim && P.anim.atk) ex += 0.02;
      // (out in the sun of an afternoon: a little damp after a few hours of it, never soaked through by that alone)
      const hr = Time.hour;
      if (hr > 11.5 && hr < 17.5 && !Interiors.inside && (Weather.over || 0) < 0.5 && !Weather.rain) amb = 0.3;
    }
    if (P.state === 'swim' || (P.anim && P.anim.swim > 0.5)) { r.sweat = 0; r.stale = Math.max(0, r.stale - dt * 0.002); ex = 0; amb = 0; }
    if (ex > 0) r.sweat = Math.min(1, r.sweat + ex * dt);
    else if (r.sweat > amb) { const d = Math.min(r.sweat - amb, 0.005 * dt); r.sweat -= d; r.stale = Math.min(1, r.stale + d * 0.12); }
    else if (r.sweat < amb) r.sweat = Math.min(amb, r.sweat + 0.0015 * dt);
    // the clothes show it (repainted when it's changed enough to see; not over what you're trying on in a shop)
    const L = P.look, sw = clamp(r.sweat + r.stale * 0.35, 0, 1);
    const trying = typeof Outfitter !== 'undefined' && Outfitter.session;
    if (!trying && (Math.abs((L.sweat || 0) - sw) > 0.03 || (L.grime || 0) !== r.grime || (L.stains || 0) !== r.stains || L.dirtSeed !== r.seed)) {
      this.dress(L, r);
      if (P.slot >= 0) Humans.paint(P.slot, L);
    }
    // people notice: a look, a word (now and then, from someone close who can see you)
    this.barkT -= dt;
    if (this.barkT <= 0 && P.state === 'foot') {
      this.barkT = 3;
      const sm = this.smell(r), dirty = Math.max(r.grime, r.stains * 0.9), wet = r.sweat;
      const what = sm > 0.55 ? 'smelly' : dirty > 0.5 ? (r.stains > r.grime ? 'stained' : 'dirty') : wet > 0.6 ? 'sweaty' : null;
      if (what) {
        let best = null, bd = 3.2 * 3.2;
        for (const p of Peds.list) {
          if (p.dead || p.removed || p.rag || !p.mind || p.cop || p.state === 'flee' || p.tag === 'patient') continue;
          const d = d2(p.x, p.z, P.x, P.z);
          if (d < bd) { bd = d; best = p; }
        }
        if (best && Math.random() < 0.5) {
          Brain.bark(best, pick(LAUNDRY_LINES[what]), 2.4);
          this.barkT = 30 + Math.random() * 30;
          Save.d.stats.noticed = (Save.d.stats.noticed || 0) + 1;
        }
      }
    }
  },
};

// ---------- the laundromats: the machines, the people doing their wash, and yours ----------
const LAUNDRY_TALK = {
  hello: ['Morning.', 'Hey.', 'Busy today.', 'How you doing?'],
  wait: ['These dryers take forever.', 'Number six eats quarters, just so you know.', 'You using that one?', 'Laundry day, huh?'],
  fold: ['Lost a sock again.', 'Where does the other sock go?', 'Almost done.'],
  bye: ['Have a good one.', 'See you next week.', 'Take care.'],
  fold2: ['Drop-off\'s a dollar fifty a pound. We\'ll have it at your place by tonight.', 'Wash and fold, sure. Ready by tonight.'],
};
const LAUNDRY_BAGS = ['#2a6ad8', '#e8e2d4', '#c84a4a', '#3a3d42', '#2f8a5a', '#d8c49a'];
// where you sit and wait for your own: (local x, z offsets back from a chair's front)
Object.assign(Laundry, {
  session: null,
  // ---- what needs a wash: the outfits in the hamper (not the one you have on) ----
  hamper() {
    const H = Save.d.home, out = [];
    if (!H || !H.dirt) return out;
    for (const k in H.dirt) if (k !== this.keyOf() && this.state(H.dirt[k]) !== 'clean') out.push(k);
    return out;
  },
  nameOf(k) { return k === 'mine' ? 'your own clothes' : (OUTFITS[+k] || OUTFITS[0]).name.toLowerCase(); },
  listNames(keys) { const n = keys.map(k => this.nameOf(k)); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; },
  // the colours of the clothes going in (each outfit's top and bottom, and a towel or two)
  loadCols(keys) {
    const cols = [];
    for (const k of keys) {
      const o = k === 'mine' ? { look: Save.d.home.mine || {} } : OUTFITS[+k] || OUTFITS[0];
      const L = fillLook(Object.assign({}, LOOK_PLAYER, o.look));
      cols.push(L.shirt, L.pants); if (L.jacket && L.jacketCol) cols.push(L.jacketCol);
    }
    cols.push('#f2f0ea', '#e8e2d4');
    return cols;
  },
  washAll(keys) { for (const k of keys) this.clean(k); Save.d.stats.washes = (Save.d.stats.washes || 0) + 1; },
  // ---- each laundromat near enough to be built ----
  shopOf(rec) {
    if (rec.ls) return rec.ls;
    const L = rec.fit.laundry, s = rec.shop, W = (x, z) => rec.toW(x, z);
    const O = [s.W.ax + s.W.tx * s.ru0, s.W.az + s.W.tz * s.ru0];
    rec.toL = (wx, wz) => [(wx - O[0]) * s.W.tx + (wz - O[1]) * s.W.tz, (wx - O[0]) * s.W.nx + (wz - O[1]) * s.W.nz];
    const pt = (x, z, h) => { const [a, b] = W(x, z); return { x: a, z: b, h: h + rec.th, lx: x, lz: z }; };
    const mk = (m, kind) => ({ kind, k: m.k, loc: m, x: W(m.x, m.z)[0], z: W(m.x, m.z)[1], lvl: m.lvl || 0, stand: pt(m.stand.x, m.stand.z, m.stand.h), run: null, owner: null });
    const T = L.table, spots = [];
    if (T) for (let z = T.z0 + 0.45; z < T.z1 - 0.3; z += 0.9) { spots.push(Object.assign(pt(T.x - 0.66, z, Math.PI / 2), { p: null, side: -1 })); spots.push(Object.assign(pt(T.x + 0.66, z, -Math.PI / 2), { p: null, side: 1 })); }
    const ls = rec.ls = {
      rec, name: L.name, W: L.W, D: L.D,
      washers: L.washers.map(m => mk(m, 'w')), dryers: L.dryers.map(m => mk(m, 'd')),
      chairs: L.chairs.map(c => Object.assign(pt(c.x, c.z, c.h), { p: null })),
      spots, change: L.change ? pt(L.change.stand.x, L.change.stand.z, L.change.stand.h) : null,
      counter: L.counter ? pt(L.counter.stand.x, L.counter.stand.z, L.counter.stand.h) : null,
      inDoor: pt(L.door.x, L.door.z, Math.PI), out: { x: s.out.x, z: s.out.z },
      arriveT: 3 + Math.random() * 8, folds: [],
    };
    return ls;
  },
  // a way from one place in the room to another (room frame): along an aisle, or out to the front and across
  route(ls, ax, az, bx, bz) {
    const rec = ls.rec, cz = -1.45, pts = [];
    if (Math.abs(ax - bx) > 0.6 && Math.min(az, bz) < cz + 0.2) { pts.push([ax, cz], [bx, cz]); }
    pts.push([bx, bz]);
    return pts.map(([x, z]) => { const [wx, wz] = rec.toW(x, z); return { x: wx, z: wz }; });
  },
  // walking the route; true once there
  walk(p, J, dt, sp = 1.1) {
    if (!J.path || !J.path.length) return true;
    const q = J.path[0];
    if (Emergency.walkTo(p, q.x, q.z, sp, dt)) J.path.shift();
    return !J.path.length;
  },
  goTo(p, J, ls, to) { const [ax, az] = ls.rec.toL(p.x, p.z); J.path = this.route(ls, ax, az, to.lx, to.lz); },
  freeWasher(ls, near) { let b = null, bd = 1e9; for (const m of ls.washers) if (!m.run && !m.owner) { const d = near ? d2(m.x, m.z, near.x, near.z) : m.k; if (d < bd) { bd = d; b = m; } } return b; },
  freeDryer(ls, near) { let b = null, bd = 1e9; for (const m of ls.dryers) if (!m.run && !m.owner) { const d = (near ? d2(m.x, m.z, near.x, near.z) : m.k) + m.lvl * 2; if (d < bd) { bd = d; b = m; } } return b; },
  // (a chair's taken by whoever sits in it waiting, or is on their way over to it, or by you during your wash)
  freeChair(ls, near) {
    let b = null, bd = 1e9;
    for (const c of ls.chairs) {
      const q = c.p;
      if (q === 'you' ? !!this.session : q && !q.removed && !q.dead && ((q.state === 'sit' && q.lWait) || (q.job && q.job.chair === c && q.job.ph === 'toChair'))) continue;
      // (you, sat down in it of your own accord)
      if (Player.state === 'act' && d2(Player.x, Player.z, c.x, c.z) < 0.3 * 0.3) continue;
      c.p = null;
      const d = near ? d2(c.x, c.z, near.x, near.z) : 0;
      if (d < bd) { bd = d; b = c; }
    }
    return b;
  },
  freeSpot(ls) { const f = ls.spots.filter(s => !s.p || s.p.removed); return f.length ? f[Math.floor(Math.random() * f.length)] : null; },
  // a machine starts, with its load (owner: a person, or 'you')
  startRun(ls, m, cols, owner, frac = 0) {
    const washer = m.kind === 'w', loc = Object.assign({ y: m.loc.y, dir: washer ? 1 : -1 }, m.loc);
    m.run = { t: frac * (washer ? LAUN.washS : LAUN.dryS), dur: washer ? LAUN.washS : LAUN.dryS, cols, owner, L: LaundryArt.load(ls.rec.group, loc, cols, washer), done: false };
    m.owner = owner;
    if (owner === 'you' || frac === 0) this.clink(m);
    return m.run;
  },
  endRun(m) { if (m.run) LaundryArt.unload(m.run.L); m.run = null; m.owner = null; },
  // ---- the room's fit runs these (04i_interiors.js) ----
  populate(rec, spawn, busy) {
    const ls = this.shopOf(rec), wl = rec.shop.wealth;
    const n = Math.round(ls.washers.length * (0.25 + 0.45 * busy));
    for (let i = 0; i < n; i++) {
      const r = Math.random(), L = this.customerLook(wl);
      if (r < 0.55) {
        // waiting on a wash or a dry, in a chair with their phone
        const m = Math.random() < 0.5 ? this.freeWasher(ls) : this.freeDryer(ls), c = this.freeChair(ls);
        if (!m || !c) continue;
        L.carry = null;
        const p = spawn(c.lx, c.lz, c.h - rec.th, L, 'sit');
        this.sit(p, c);
        this.startRun(ls, m, this.colsOf(L), p, Math.random() * 0.85);
        p.lWait = { m, ls };
      } else if (r < 0.8 && ls.spots.length) {
        // folding at the table
        const sp = this.freeSpot(ls); if (!sp) continue;
        L.carry = null;
        const p = spawn(sp.lx, sp.lz, sp.h - rec.th, L, 'ems');
        p.job = { laundry: true, ls, ph: 'fold', t: Math.random() * 4, spot: sp, cols: this.colsOf(L) };
        sp.p = p; p.noSep = true;
      } else {
        // a load going in
        const m = this.freeWasher(ls); if (!m) continue;
        const p = spawn(m.stand.lx, m.stand.lz, m.stand.h - rec.th, L, 'ems');
        p.job = { laundry: true, ls, ph: 'loadW', t: Math.random() * 1.5, m, cols: this.colsOf(L) };
        m.owner = p; p.noSep = true;
      }
    }
  },
  depopulate(rec) {
    const ls = rec.ls; if (!ls) return;
    for (const m of ls.washers.concat(ls.dryers)) if (m.owner !== 'you') this.endRun(m);
    for (const c of ls.chairs) c.p = null;
    for (const s of ls.spots) s.p = null;
    for (const f of ls.folds) if (f.g.parent) f.g.parent.remove(f.g);
    ls.folds = [];
  },
  release(rec) { if (this.session && this.session.rec === rec) Acts.abort(); this.depopulate(rec); },
  customerLook(wl) { return { wealth: wl, carry: 'bag', bagCol: pick(LAUNDRY_BAGS), phone: true, backpack: false }; },
  colsOf(L) { const c = [L.shirt || '#5b5f66', L.pants || '#1d2433']; for (let i = 0; i < 4; i++) c.push(pick(LAUN.cloth)); return c; },
  sit(p, c) {
    p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: c.x, z: c.z, h: c.h }; p.anim.benchW = 1; p.timer = 1e9;
    p.x = c.x; p.z = c.z; p.h = p.wantH = c.h; c.p = p;
  },
  // the bag on the arm, or not (a new set of garments: the slot again)
  carry(p, on) {
    if (!p || p.removed || !p.look) return;
    const want = on ? 'bag' : null;
    if ((p.look.carry || null) === want) return;
    p.look.carry = want;
    if (p.slot >= 0) { Humans.release(p.slot); p.slot = Humans.alloc(p.look); }
  },
  // ---- every frame, for each laundromat that's built and has people in it ----
  shopTick(rec, dt) {
    const ls = this.shopOf(rec), S = this.session;
    for (const m of ls.washers.concat(ls.dryers)) {
      const R = m.run; if (!R) continue;
      if (!R.done && !R.paused) {
        R.t += dt;
        LaundryArt.turn(R.L, dt, m.kind === 'w', R.t / R.dur);
        if (R.t >= R.dur) { R.done = true; this.ding(m); }
      }
      // (done: whoever's it is comes for it; nobody's: the attendant empties it in a while)
      if (R.done) {
        const p = R.owner;
        if (p && p !== 'you' && !p.removed && !p.dead && p.lWait && p.lWait.m === m) this.wake(p, m);
        else if (p !== 'you' && (!p || p.removed || p.dead)) { R.idle = (R.idle || 0) + dt; if (R.idle > 20) this.endRun(m); }
      }
    }
    // folded stacks left on the table go after a while
    for (let i = ls.folds.length - 1; i >= 0; i--) { const f = ls.folds[i]; f.t -= dt; if (f.t <= 0) { if (f.g.parent) f.g.parent.remove(f.g); ls.folds.splice(i, 1); } }
    // somebody new comes in with a bag now and then
    ls.arriveT -= dt;
    if (ls.arriveT <= 0) {
      ls.arriveT = 14 + Math.random() * 30 / Math.max(0.2, shopBusyness('laundry', Time.hour));
      if (Shops.open(rec.shop) && Peds.list.length < 150 && this.freeWasher(ls) && rec.peds.length < 12) this.arrive(rec, ls);
    }
    // a word now and then
    if (Math.random() < dt * 0.03 && d2(rec.shop.door.x, rec.shop.door.z, Player.x, Player.z) < 400) {
      const p = rec.peds.find(q => !q.removed && !q.dead && q.job && q.job.laundry && Math.random() < 0.4) || rec.peds.find(q => !q.removed && q.lWait);
      if (p) Brain.bark(p, pick(p.job && p.job.ph === 'fold' ? LAUNDRY_TALK.fold : LAUNDRY_TALK.wait), 2.4);
    }
  },
  arrive(rec, ls) {
    const L = this.customerLook(rec.shop.wealth);
    const p = Peds.spawnAt(ls.out.x, ls.out.z, { h: rec.shop.face, look: L, state: 'ems', tag: 'shop' });
    if (!p) return;
    p.shop = rec.shop; p.curious = true;
    p.job = { laundry: true, ls, ph: 'in', t: 0, cols: this.colsOf(L) };
    rec.peds.push(p);
  },
  // their machine's done: up from the chair and over to it
  wake(p, m) {
    const ls = p.lWait.ls;
    for (const c of ls.chairs) if (c.p === p) c.p = null;
    p.lWait = null;
    p.state = 'ems'; p.bench = null; p.anim.benchW = 0; p.noSep = true;
    p.job = { laundry: true, ls, ph: m.kind === 'w' ? 'toUnloadW' : 'toUnloadD', t: 0, m, cols: m.run.cols };
    this.goTo(p, p.job, ls, m.stand);
  },
  // ---- the people (from Emergency.ai, state 'ems') ----
  crew(p, J, dt) {
    J.t += dt;
    const ls = J.ls, a = p.anim;
    if (!ls || !ls.rec || !Interiors.built.has(ls.rec.shop.id)) { p.job = null; p.state = 'idle'; p.timer = 1; return; }
    switch (J.ph) {
      case 'in':
        if (Emergency.walkTo(p, ls.inDoor.x, ls.inDoor.z, 1.25, dt)) {
          const m = this.freeWasher(ls, ls.inDoor);
          if (!m) { this.leave(p, J); return; }
          m.owner = p; J.m = m; J.ph = 'toW'; this.goTo(p, J, ls, m.stand);
          if (Math.random() < 0.4) Brain.bark(p, pick(LAUNDRY_TALK.hello), 2);
        }
        return;
      case 'toW': if (this.walk(p, J, dt)) { J.ph = 'loadW'; J.t = 0; } return;
      case 'loadW':
        p.wantH = J.m.stand.h; a.gest = 0.7; a.reach = J.t < 2.8 ? 0.8 : 0;
        if (J.t > 0.8 && !J.unbagged) { J.unbagged = true; this.carry(p, false); }
        if (J.t > 3.2) { a.gest = 0; a.reach = 0; this.startRun(ls, J.m, J.cols, p); this.toChair(p, J, J.m); }
        return;
      case 'toChair': if (this.walk(p, J, dt)) { const c = J.chair; if (c && (!c.p || c.p === p)) { this.sit(p, c); p.job = null; p.lWait = { m: J.wait, ls }; } else { J.ph = 'stand'; J.t = 0; } } return;
      case 'stand':
        // (no chair free: standing by the machine with the phone out until it's done)
        p.wantH = J.wait.stand.h; a.phone = 1;
        if (J.wait.run && J.wait.run.done) { a.phone = 0; J.m = J.wait; J.ph = J.m.kind === 'w' ? 'toUnloadW' : 'toUnloadD'; this.goTo(p, J, ls, J.m.stand); }
        return;
      case 'toUnloadW': if (this.walk(p, J, dt)) { J.ph = 'unloadW'; J.t = 0; } return;
      case 'unloadW':
        p.wantH = J.m.stand.h; a.reach = 0.8; a.gest = 0.6;
        if (J.t > 2.6) {
          a.reach = 0; a.gest = 0; this.endRun(J.m);
          const d = this.freeDryer(ls, J.m.stand);
          if (!d) { J.ph = 'waitD'; J.t = 0; return; }
          d.owner = p; J.m = d; J.ph = 'toD'; this.goTo(p, J, ls, d.stand);
        }
        return;
      case 'waitD': { const d = this.freeDryer(ls, p); if (d) { d.owner = p; J.m = d; J.ph = 'toD'; this.goTo(p, J, ls, d.stand); } else a.phone = 1; return; }
      case 'toD': if (this.walk(p, J, dt)) { J.ph = 'loadD'; J.t = 0; a.phone = 0; } return;
      case 'loadD':
        p.wantH = J.m.stand.h; a.reach = J.m.lvl ? 1 : 0.8; a.gest = 0.6;
        if (J.t > 2.6) { a.reach = 0; a.gest = 0; this.startRun(ls, J.m, J.cols, p); this.toChair(p, J, J.m); }
        return;
      case 'toUnloadD': if (this.walk(p, J, dt)) { J.ph = 'unloadD'; J.t = 0; } return;
      case 'unloadD':
        p.wantH = J.m.stand.h; a.reach = J.m.lvl ? 1 : 0.8; a.gest = 0.6;
        if (J.t > 2.6) {
          a.reach = 0; a.gest = 0; this.endRun(J.m);
          const sp = this.freeSpot(ls);
          if (!sp) { this.carry(p, true); this.leave(p, J); return; }
          sp.p = p; J.spot = sp; J.ph = 'toFold'; this.goTo(p, J, ls, sp);
        }
        return;
      case 'toFold': if (this.walk(p, J, dt)) { J.ph = 'fold'; J.t = 0; } return;
      case 'fold':
        p.wantH = J.spot.h; a.gest = 0.9; a.reach = 0.4 + 0.3 * Math.sin(J.t * 2.2);
        if (J.t > 1.5 && !J.stack) {
          const T = ls.rec.fit.laundry.table;
          if (T) { const g = LaundryArt.folded(ls.rec.group, T.x + J.spot.side * 0.18, IN_F + 0.92, J.spot.lz + 0.5, J.cols, 2); ls.folds.push({ g, t: 14 }); J.stack = g; }
        }
        if (J.t > 9) { a.gest = 0; a.reach = 0; J.spot.p = null; this.carry(p, true); this.leave(p, J); }
        return;
      case 'door': if (this.walk(p, J, dt, 1.25)) { J.ph = 'out'; if (Math.random() < 0.4) Brain.bark(p, pick(LAUNDRY_TALK.bye), 2); } return;
      case 'out':
        if (Emergency.walkTo(p, ls.out.x, ls.out.z, 1.3, dt)) {
          const rec = ls.rec, i = rec.peds.indexOf(p);
          if (i >= 0) rec.peds.splice(i, 1);
          p.job = null; p.tag = null; p.shop = null; p.state = 'walk'; p.noSep = false;
          p.attachToRing();
        }
        return;
    }
  },
  toChair(p, J, m) {
    const ls = J.ls, c = this.freeChair(ls, m.stand);
    J.wait = m;
    if (c) { c.p = p; J.chair = c; J.ph = 'toChair'; this.goTo(p, J, ls, c); }
    else { J.ph = 'stand'; J.t = 0; }
  },
  leave(p, J) { J.ph = 'door'; this.goTo(p, J, J.ls, J.ls.inDoor); },
  // ---- sounds: the washers churning, the dryers humming, a coin in, the buzzer when one's done ----
  clink(m) { if (!Audio.ready || !Audio.ctx || !m || d2(m.x, m.z, camera.position.x, camera.position.z) > 144) return; const t = Audio.ctx.currentTime; for (let i = 0; i < 4; i++) Audio.tone(t + i * 0.09, 2600 + Math.random() * 600, 0.05, 0.02, 'triangle'); },
  ding(m) { if (!Audio.ready || !Audio.ctx || !m || d2(m.x, m.z, camera.position.x, camera.position.z) > 196) return; const t = Audio.ctx.currentTime; Audio.tone(t, 880, 0.35, 0.03, 'square'); Audio.tone(t + 0.4, 880, 0.35, 0.03, 'square'); },
  sounds() {
    if (!Audio.ready || !Audio.ctx) return;
    let churn = 0, hum = 0;
    const cx = camera.position.x, cz = camera.position.z;
    const add = (m, home) => { const R = m.run || m; if (!R || R.done) return; const att = clamp(1 - Math.hypot(m.x - cx, m.z - cz) / 10, 0, 1); if (m.kind === 'w' || home === 'w') churn = Math.max(churn, att * (R.t / R.dur > 0.82 ? 1.6 : 1)); else hum = Math.max(hum, att); };
    for (const [, rec] of Interiors.built) if (rec.ls) for (const m of rec.ls.washers.concat(rec.ls.dryers)) if (m.run) add(m);
    const S = this.homeRun;
    if (S && S.run) add({ x: HOME_LAUNDRY.x, z: S.kind === 'w' ? HOME_LAUNDRY.washZ : HOME_LAUNDRY.dryZ, run: S.run, kind: S.kind }, S.kind);
    const A = Audio, c = A.ctx;
    if (!this.snd && (churn > 0 || hum > 0)) {
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      let b = 0; for (let i = 0; i < len; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = b * 6; }
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      const g1 = c.createGain(); g1.gain.value = 0;
      src.connect(f); f.connect(g1); g1.connect(A.sfx || A.master || c.destination); src.start();
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 58;
      const g2 = c.createGain(); g2.gain.value = 0; o.connect(g2); g2.connect(A.sfx || A.master || c.destination); o.start();
      this.snd = { g1, g2 };
    }
    if (this.snd) { this.snd.g1.gain.setTargetAtTime(churn * 0.05, c.currentTime, 0.2); this.snd.g2.gain.setTargetAtTime(hum * 0.035, c.currentTime, 0.2); }
  },
});

// ---------- your wash: at a laundromat (change, a washer, the wait, a dryer, the wait, folding), at home (the
// hamper, the washer, the wait on the bed, the dryer, folding on the bed, into the wardrobe), or dropped off ----------
Object.assign(Laundry, {
  homeRun: null,
  nothingMsg() { const r = this.rec(); return this.state(r) === 'dirty' ? 'Nothing in the hamper. What you have on needs a wash: change at home first.' : 'Nothing to wash: everything in the wardrobe\'s clean.'; },
  promptText(kind) {
    if (this.session) return '';
    if (kind === 'fold') return 'Wash and fold (drop it off)';
    const n = this.hamper().length;
    return n ? `Wash your laundry (${n === 1 ? 'one outfit' : n + ' outfits'}, ${fmtCents(LAUNDRY_PRICE.wash + LAUNDRY_PRICE.dry)})` : 'Wash your laundry';
  },
  // the seat to wait in: a chair's spot (the sitting pose is half a metre up)
  seatOf(c) { return { x: c.x, z: c.z, h: c.h, y: IN_F }; },
  walkIn(shop) {
    if (this.session || Player.vehicle || Player.state !== 'foot') return;
    const rec = Interiors.built.get(shop.id); if (!rec || !rec.fit.laundry) return;
    if (!rec.populated) { rec.populated = true; Interiors.populate(rec); }
    const ls = this.shopOf(rec), keys = this.hamper();
    if (!keys.length) { HUD.toast(this.nothingMsg()); return; }
    const w = this.freeWasher(ls, Player), d = w && this.freeDryer(ls, w.stand);
    if (!w || !d) { HUD.toast('Every machine\'s going. Give it a few minutes.'); return; }
    const cost = LAUNDRY_PRICE.wash + LAUNDRY_PRICE.dry;
    if (!Money.can(cost)) { HUD.toast(`You need ${fmtCents(cost)} for a wash and a dry`); return; }
    const c = this.freeChair(ls, w.stand) || null, sp = this.freeSpot(ls);
    w.owner = 'you'; d.owner = 'you';
    if (c) c.p = 'you';
    if (sp) sp.p = 'you';
    const cols = this.loadCols(keys);
    const S = this.session = { rec, ls, w, d, chair: c, spot: sp, keys, cols };
    const st = (label, dur, at, more) => Object.assign({ label, dur, x: at.x, z: at.z, h: at.h, ease: 0.4, cam: at.h + Math.PI + 0.55, pitch: 0.18, view: { dist: 2.4, ty: 1.15, side: 0.35 } }, more || {});
    const wait = (label, dur, m) => st(label, dur, c ? this.seatOf(c) : m.stand, {
      y: c ? IN_F : undefined, cam: (c ? c.h : m.stand.h) + Math.PI + 0.35,
      drive: a => { if (c) { a.over = POSES.bench; a.overW = 1; } a.phone = 1; return 0; },
      leave: () => { Player.anim.phone = 0; },
      done: (A, skipped) => { if (skipped && m.run && !m.run.done) { const rem = m.run.dur - m.run.t; Time.addHours(rem / 60); m.run.t = m.run.dur; HUD.toast(rem > 20 ? 'Half an hour later...' : 'A bit later...'); } },
      prompt: key => `${label}${m.run && !m.run.done ? `, ${Math.ceil((m.run.dur - m.run.t))} min to go` : ''} &nbsp; ${key('E')} Skip the wait`,
    });
    const steps = [];
    if (ls.change) steps.push(st('Change from the machine', 2.6, ls.change, { enter: () => { Money.pay(cost); HUD.toast(`${fmtCents(cost)} in quarters`); this.clink(ls.change); }, drive: a => { a.reach = 0.7; return 0; } }));
    else Money.pay(cost);
    steps.push(st('Loading the washer', 3.6, w.stand, { enter: () => { Game.later(1.1, () => { if (this.session === S && !w.run) { this.startRun(ls, w, cols, 'you'); w.run.paused = true; } }); }, drive: a => { a.reach = 0.85; a.crouch = 0.25; return 0; } }));
    steps.push(st('Soap and quarters', 2.2, w.stand, { drive: a => { a.reach = 0.6; return 0; }, done: () => { if (!w.run) this.startRun(ls, w, cols, 'you'); w.run.paused = false; this.clink(w); } }));
    steps.push(wait('The wash', LAUN.washS + 0.5, w)); steps[steps.length - 1].skipTo = steps.length;
    steps.push(st('Into a dryer', 3.6, d.stand, { enter: () => { this.endRun(w); w.owner = null; this.startRun(ls, d, cols, 'you'); d.run.paused = true; S.dryStarted = true; }, drive: a => { a.reach = d.lvl ? 1 : 0.85; return 0; }, done: () => { if (d.run) d.run.paused = false; this.clink(d); } }));
    steps.push(wait('The dryer', LAUN.dryS + 0.5, d)); if (sp) steps[steps.length - 1].skipTo = steps.length;
    if (sp) steps.push(st('Folding', 6, sp, { enter: () => { this.endRun(d); d.owner = null; const T = rec.fit.laundry.table; S.stack = LaundryArt.folded(rec.group, T.x + sp.side * 0.18, IN_F + 0.92, sp.lz + 0.5, cols, Math.min(3, keys.length + 1)); S.stack.visible = false; }, drive: (a, dt, A) => { a.gest = 0.9; a.reach = 0.45 + 0.3 * Math.sin(A.t * 2.4); if (A.t > 1.2 && S.stack) S.stack.visible = true; return 0; } }));
    const ok = Acts.start({
      name: 'Laundry', smooth: true, cutIn: true, laundry: true,
      steps,
      end: sp ? { x: sp.x, z: sp.z, h: sp.h } : { x: d.stand.x, z: d.stand.z, h: d.stand.h },
      done: skipped => this.finishWash(S, skipped),
      cancel: () => this.abortWash(S),
    });
    if (!ok) { this.abortWash(S); return; }
  },
  finishWash(S, skipped) {
    if (this.session !== S) return;
    this.session = null;
    if (skipped) {
      // (skipped to the end: the rest of the wash, the dry and the folding go by)
      const w = S.w.run, d = S.d.run;
      const rem = (S.dryStarted ? 0 : w ? (w.done ? 0 : w.dur - w.t) : LAUN.washS) + (S.dryStarted ? (d && !d.done ? d.dur - d.t : 0) : LAUN.dryS) + 6;
      if (rem > 8) Time.addHours(rem / 60);
    }
    const ls = S.ls;
    for (const m of [S.w, S.d]) if (m.owner === 'you') this.endRun(m);
    if (S.chair && S.chair.p === 'you') S.chair.p = null;
    if (S.spot && S.spot.p === 'you') S.spot.p = null;
    if (S.stack) { S.stack.visible = true; ls.folds.push({ g: S.stack, t: 3 }); }
    this.washAll(S.keys);
    HUD.toast(`Clean, dry and folded: ${this.listNames(S.keys)}. Back in your wardrobe.`);
    Audio.ui && Audio.ui();
    Save.write();
  },
  abortWash(S) {
    if (this.session !== S) return;
    this.session = null;
    for (const m of [S.w, S.d]) if (m && m.owner === 'you') this.endRun(m);
    if (S.chair && S.chair.p === 'you') S.chair.p = null;
    if (S.spot && S.spot.p === 'you') S.spot.p = null;
    if (S.stack && S.stack.parent) S.stack.parent.remove(S.stack);
  },
  // drop it off at the counter: washed, dried and folded, at your door by tonight
  washFold(shop) {
    if (this.session) return;
    const keys = this.hamper();
    if (!keys.length) { HUD.toast(this.nothingMsg()); return; }
    const H = Save.d.home;
    if (H.dropOff) { HUD.toast('They\'re already doing a load of yours. It\'ll be home by tonight.'); return; }
    const cost = LAUNDRY_PRICE.fold * keys.length;
    if (!Money.can(cost)) { HUD.toast(`Wash and fold is ${fmtCents(cost)}`); return; }
    Money.pay(cost);
    H.dropOff = { keys, at: (Save.d.day || 0) * 24 + Time.hour + 4 };
    const rec = Interiors.built.get(shop.id), att = rec && rec.peds.find(p => p.staff === 'attendant' && !p.removed);
    if (att) Brain.bark(att, pick(LAUNDRY_TALK.fold2), 3);
    HUD.toast(`Dropped off: ${this.listNames(keys)}, ${fmtCents(cost)}. Washed, folded and at your door in about four hours.`);
    Audio.cash && Audio.cash();
    Save.write();
  },
  // ---- at home ----
  homeText() {
    const n = this.hamper().length;
    return n ? `Do the laundry (${n === 1 ? 'one outfit' : n + ' outfits'})` : 'Do the laundry';
  },
  soap() {
    const H = Save.d.home;
    if (H.soap === undefined) H.soap = 12;
    if (H.soap <= 0) { const st = Market.stock(); if ((st.detergent || 0) > 0) { st.detergent--; if (!st.detergent) delete st.detergent; H.soap = 30; } }
    return H.soap;
  },
  homeWash() {
    if (this.session || this.homeRun || Player.vehicle || Player.state !== 'foot') return;
    HomeLaundryGfx.init();
    const keys = this.hamper();
    if (!keys.length) { HUD.toast(this.nothingMsg()); return; }
    if (this.soap() <= 0) { HUD.toast('You\'re out of detergent. There\'s some in aisle 6 at Harbor Fresh.'); return; }
    const HL = HOME_LAUNDRY, FY = EST.floorY, G = HomeLaundryGfx, cols = this.loadCols(keys);
    const S = this.homeRun = { keys, cols, kind: null, run: null, L: null, home: true };
    const st = (label, dur, at, more) => Object.assign({ label, dur, x: at.x, z: at.z, h: at.h, y: at.y, ease: 0.4, cam: at.h + Math.PI + 0.55, pitch: 0.18, view: { dist: 2.3, ty: 1.15, side: 0.35 } }, more || {});
    const run = (kind, frac = 0) => { if (S.L) LaundryArt.unload(S.L); S.kind = kind; S.L = LaundryArt.load(scene, kind === 'w' ? G.washer : G.dryer, cols, kind === 'w'); S.run = { t: frac, dur: kind === 'w' ? LAUN.washS : LAUN.dryS, done: false }; };
    const wait = (label, dur) => st(label, dur, { x: HL.bed.x, z: HL.bed.z, h: HL.bed.h, y: FY + 0.14 }, {
      drive: a => { a.over = POSES.bench; a.overW = 1; a.phone = 1; return 0; }, leave: () => { Player.anim.phone = 0; },
      done: (A, skipped) => { if (skipped && S.run && !S.run.done) { const rem = S.run.dur - S.run.t; Time.addHours(rem / 60 * 1.6); S.run.t = S.run.dur; HUD.toast('Most of an hour later...'); } },
      prompt: key => `${label}${S.run && !S.run.done ? `, ${Math.ceil((S.run.dur - S.run.t) * 1.6)} min to go` : ''} &nbsp; ${key('E')} Skip the wait`,
    });
    const at = (z, h = -Math.PI / 2) => ({ x: HL.stand.x, z, h });
    const ok = Acts.start({
      name: 'Laundry', smooth: true, laundry: true,
      steps: [
        st('The hamper', 2.4, at(HL.hamper.z + 0.05), { drive: a => { a.crouch = 0.5; a.reach = 0.7; return 0; }, done: () => { G.heap.visible = false; } }),
        st('Loading the washer', 3.4, at(HL.washZ), { enter: () => Game.later(1.0, () => { if (this.homeRun === S) { run('w'); S.run.paused = true; } }), drive: a => { a.reach = 0.85; a.crouch = 0.3; return 0; } }),
        st('Detergent', 2.2, at(HL.washZ), { drive: a => { a.reach = 0.6; return 0; }, done: () => { if (!S.L) run('w'); S.run.paused = false; Save.d.home.soap = Math.max(0, this.soap() - 1); } }),
        Object.assign(wait('The wash', LAUN.washS + 0.5), { skipTo: 4 }),
        st('Into the dryer', 3.2, at(HL.dryZ), { enter: () => { run('d'); S.run.paused = true; }, drive: a => { a.reach = 0.85; a.crouch = 0.3; return 0; }, done: () => { S.run.paused = false; } }),
        Object.assign(wait('The dryer', LAUN.dryS + 0.5), { skipTo: 6 }),
        st('Folding', 6, { x: HL.fold.x, z: HL.fold.z, h: HL.fold.h }, { enter: () => { if (S.L) LaundryArt.unload(S.L); S.L = null; S.run = null; S.stack = LaundryArt.folded(scene, 203.45, FY + 0.63, HL.fold.z + 0.5, cols, Math.min(3, keys.length + 1)); S.stack.visible = false; }, drive: (a, dt, A) => { a.gest = 0.9; a.reach = 0.45 + 0.3 * Math.sin(A.t * 2.4); if (A.t > 1.2 && S.stack) S.stack.visible = true; return 0; } }),
        st('Putting it away', 2.4, { x: EST.wardrobe.x + 0.8, z: EST.wardrobe.z, h: -Math.PI / 2 }, { enter: () => { if (S.stack) { scene.remove(S.stack); S.stack = null; } }, drive: a => { a.reach = 0.8; return 0; } }),
      ],
      end: { x: EST.wardrobe.x + 1.2, z: EST.wardrobe.z, h: Math.PI / 2 },
      done: () => { this.endHome(S); this.washAll(keys); HUD.toast(`Washed, dried, folded and put away: ${this.listNames(keys)}.`); Save.write(); },
      cancel: () => this.endHome(S),
    });
    if (!ok) this.endHome(S);
  },
  endHome(S) {
    if (this.homeRun !== S) return;
    this.homeRun = null;
    if (S.L) LaundryArt.unload(S.L);
    if (S.stack) scene.remove(S.stack);
    if (HomeLaundryGfx.heap) HomeLaundryGfx.heap.visible = this.hamper().length > 0;
  },
  // ---- every frame: the laundromats near you, your wash, the machines at home, the drop-off coming back ----
  tickAll(dt) {
    for (const [, rec] of Interiors.built) if (rec.fit.laundry && rec.populated) this.shopTick(rec, dt);
    const S = this.homeRun;
    if (S && S.run && S.L && !S.run.paused && !S.run.done) {
      S.run.t += dt;
      LaundryArt.turn(S.L, dt, S.kind === 'w', S.run.t / S.run.dur);
      if (S.run.t >= S.run.dur) { S.run.done = true; this.ding({ x: HOME_LAUNDRY.x, z: HOME_LAUNDRY.washZ }); }
    }
    // the hamper at home: a heap in it while there's washing to do
    this.heapT = (this.heapT || 0) - dt;
    if (this.heapT <= 0) {
      this.heapT = 1;
      if (typeof EST !== 'undefined' && inHouse(Player.x, Player.z)) { HomeLaundryGfx.init(); if (!this.homeRun) HomeLaundryGfx.heap.visible = this.hamper().length > 0; }
      const H = Save.d.home, D = H && H.dropOff;
      if (D && (Save.d.day || 0) * 24 + Time.hour >= D.at) { H.dropOff = null; this.washAll(D.keys); HUD.toast(`Your laundry's back from the wash and fold: ${this.listNames(D.keys)}, folded and put away.`); Save.write(); }
    }
    this.sounds();
  },
});
const LAUNDRY_PRICE = { wash: 3.5, dry: 2.75, fold: 9 };
