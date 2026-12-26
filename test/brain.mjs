// ---------------- V14: the NPC brain, checked by bots ----------------
// node test/play.mjs brain              (everything)
// ONLY=minds,needs node test/play.mjs brain   (some of it)
// Sections: minds needs eat day regulars sight hear gunpoint witness stopcall nearmiss fight memory social kit perf
export async function brain({ page, ev, shot, step, press, state, tp }) {
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const results = [];
  const check = (name, ok, info) => { results.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
  const stats = () => ev(() => JSON.parse(JSON.stringify(window.__cb.Brain.stats)));
  const cam = (x, y, z, lx, ly, lz, fov = 55) => ev(([x, y, z, lx, ly, lz, fov]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(lx, ly, lz); }, [x, y, z, lx, ly, lz, fov]);
  const T0 = Date.now();
  const lap = (k) => console.log(`-- ${k} done at ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  // page-side helpers
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active && cb.Missions.cleanup) cb.Missions.cleanup(cb.Missions.active);
    cb.Missions.active = null;
    window.__bt = {
      cb,
      // no new people, cars or random events while a test is set up (and back again)
      quiet(on) {
        const S = this._saved || (this._saved = {});
        const sw = (obj, name, k, f) => { if (on) { if (!S[name]) S[name] = obj[k]; obj[k] = f; } else if (S[name]) { obj[k] = S[name]; delete S[name]; } };
        sw(cb.Peds, 'Peds.trySpawn', 'trySpawn', () => {}); sw(cb.Peds, 'Peds.trySit', 'trySit', () => null);
        sw(cb.Traffic, 'Traffic.trySpawn', 'trySpawn', () => {}); sw(cb.CityLife, 'CityLife.update', 'update', () => {});
        sw(cb.Events, 'Events.update', 'update', () => {});
        if (on) for (const v of cb.Vehicles.list.slice()) if (!v.isPlayer && (v.traffic || v.ai)) v.remove();
      },
      clear() {
        cb.Peds.clear(); cb.Police.reset(); cb.Brain.calls.length = 0; cb.Brain.walks.length = 0;
        const S = cb.Brain.stats; for (const k in S) S[k] = typeof S[k] === 'number' ? 0 : {};
        cb.Brain.barkLog.length = 0;
      },
      // a person standing still (their mind is kept from making plans unless hold: false)
      spawn(x, z, h, pers, o = {}) {
        const p = cb.Peds.spawnAt(x, z, Object.assign({ h, state: 'idle', pers: Object.assign({ brave: 0.5, temper: 0.5, curious: 0.5, chatty: 0.5 }, pers || {}) }, o));
        if (p.state === 'idle') { p.timer = o.timer !== undefined ? o.timer : 1e9; }
        p.wantH = h;
        if (p.mind && o.hold !== false) p.mind.managed = 'test';
        return p;
      },
      d(p) { const P = cb.Player; return Math.hypot(p.x - P.x, p.z - P.z); },
      reset(list) { for (const p of list) { if (p.removed) continue; p.mind.react = null; p.mind.alert = 0; p.mind.knows = null; p.mind.op = 0; p.state = 'idle'; p.timer = 1e9; p.calling = false; p.crouched = false; } },
    };
  });

  // ---------- 1. minds: personality, staggered thinking, only near the player, cheap ----------
  if (want('minds')) {
    await ev(() => { window.__cb.Time.hour = 13; });
    await tp(5 * 80 + 40, 6 * 80 - 7, 0);
    await step(12);
    await ev(() => {
      const B = window.__cb.Brain, P = window.__cb.Player, th = B.think, up = B.update;
      B.__per = []; B.__far = 0; B.__n = 0; B.__ms = []; B.__th = th; B.__up = up;
      B.think = function (p) { B.__n++; if (Math.hypot(p.x - P.x, p.z - P.z) > 121) B.__far++; return th.call(this, p); };
      B.update = function (dt) { B.__n = 0; const t0 = performance.now(); up.call(this, dt); B.__ms.push(performance.now() - t0); B.__per.push(B.__n); };
    });
    await step(10);
    const m = await ev(() => {
      const cb = window.__cb, B = cb.Brain, P = cb.Player;
      const minds = cb.Peds.list.filter(p => p.mind && !p.dead && !p.removed);
      const near = minds.filter(p => Math.hypot(p.x - P.x, p.z - P.z) < 120);
      const roles = {}, goals = {}, avg = [0, 0, 0, 0];
      let bad = 0;
      for (const p of minds) {
        const M = p.mind; roles[M.role] = (roles[M.role] || 0) + 1; if (M.goal) goals[M.goal.kind] = (goals[M.goal.kind] || 0) + 1;
        ['brave', 'temper', 'curious', 'chatty'].forEach((k, i) => { const v = M.pers[k]; if (!(v >= 0 && v <= 1)) bad++; avg[i] += v / minds.length; });
      }
      const unminded = {};
      for (const p of cb.Peds.list) if (!p.mind && !p.cop && !p.dead) { const k = p.tag || 'untagged'; unminded[k] = (unminded[k] || 0) + 1; }
      const per = B.__per, ms = B.__ms;
      const res = { peds: cb.Peds.list.length, minds: minds.length, near: near.length, unminded, roles, goals, bad, avg: avg.map(v => +v.toFixed(2)), thinks: per.reduce((a, b) => a + b, 0), maxPerFrame: Math.max(...per), far: B.__far, ms: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(3), msMax: +Math.max(...ms).toFixed(2), frames: per.length, regs: minds.filter(p => p.mind.reg).map(p => p.mind.reg).slice(0, 12) };
      B.think = B.__th; B.update = B.__up;
      return res;
    });
    console.log('minds', JSON.stringify(m));
    check('every ordinary person has a mind', m.minds > 15 && !m.unminded.untagged, m.unminded);
    check('personality is 0..1 and spread round the middle', m.bad === 0 && m.avg.every(v => v > 0.35 && v < 0.65), m.avg);
    const rate = m.thinks / 10, expect = m.near / 3.5;
    check('each re-thinks every 2-5 s', rate > expect * 0.6 && rate < expect * 1.4, { rate, expect: +expect.toFixed(1) });
    check('staggered: never more than 14 thinks in one frame', m.maxPerFrame <= 14, m.maxPerFrame);
    check('no full thinking beyond ~120 m', m.far === 0, m.far);
    check('cheap: brain under 1 ms a frame on average', m.ms < 1, { ms: m.ms, max: m.msMax });
    const sd = await ev(() => {
      const B = window.__cb.Brain, P = window.__cb.Player;
      const fake = () => ({ x: P.x, z: P.z, look: {}, state: 'walk' });
      const a = B.adopt(fake(), { reg: 'test:seed' }), b = B.adopt(fake(), { reg: 'test:seed' }), c = B.adopt(fake(), {}), d = B.adopt(fake(), {});
      B.live.delete('test:seed');
      return { same: JSON.stringify(a.pers) === JSON.stringify(b.pers) && a.role === b.role, diff: JSON.stringify(c.pers) !== JSON.stringify(d.pers), look: JSON.stringify(B.regLook('test:seed', {})) === JSON.stringify(B.regLook('test:seed', {})) };
    });
    check('seeded: the same id is the same person (personality, role, look); strangers differ', sd.same && sd.diff && sd.look, sd);
    lap('minds');
  }

  // ---------- 2. needs: what they choose, by need, distance and the hour ----------
  if (want('needs')) {
    await ev(() => { window.__cb.Time.hour = 12.5; });
    await tp(5 * 80 + 40, 6 * 80 - 7, 0);
    await step(6);
    const c = await ev(() => {
      const cb = window.__cb, B = cb.Brain, P = cb.Player;
      const p = cb.Peds.list.filter(p => p.mind && !p.mind.managed && !p.tag && !p.mind.react).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
      if (!p) return null;
      const M = p.mind, keep = { needs: Object.assign({}, M.needs), role: M.role, pers: Object.assign({}, M.pers) };
      M.pers = { brave: 0.5, temper: 0.5, curious: 0.5, chatty: 0.5 };
      const at = (hr, n, role = 'worker') => { cb.Time.hour = hr; M.role = role; Object.assign(M.needs, { hunger: 0.9, energy: 0.9, fun: 0.9, social: 0.9 }, n); const b = B.choose(p, M); return b.kind + ':' + b.score.toFixed(2); };
      const out = {
        at: [+p.x.toFixed(0), +p.z.toFixed(0)],
        spots: B.spotsNear(p.x, p.z, 70).reduce((m, s) => (m[s.kind] = (m[s.kind] || 0) + 1, m), {}),
        fine13: at(13, {}), hungry13: at(13, { hunger: 0.1 }), tired15: at(15, { energy: 0.08 }), bored15: at(15, { fun: 0.08 }, 'idle'), boredAtWork15: at(15, { fun: 0.08 }), lonely15: at(15, { social: 0.05 }, 'idle'),
        commute8: at(8, {}), hungry8: at(8, { hunger: 0.1 }), work10: at(10, {}), errands18: at(18, { fun: 0.3 }),
        night2330: at(23.5, { fun: 0.08 }, 'student'), worker2330: at(23.5, { fun: 0.08 }), tired2330: at(23.5, { energy: 0.1 }), retired2: at(2, {}, 'retired'),
      };
      // nearer wins: the same food, further away, scores lower
      cb.Time.hour = 13; M.role = 'worker'; Object.assign(M.needs, { hunger: 0.1, energy: 0.9, fun: 0.9, social: 0.9 });
      const ox = p.x, oz = p.z, b1 = B.choose(p, M);
      if (b1.spot) { const dx = b1.spot.x - p.x, dz = b1.spot.z - p.z; p.x -= dx * 1.5; p.z -= dz * 1.5; const b2 = B.choose(p, M); out.nearer = [b1.kind + ':' + b1.score.toFixed(2), b2.kind + ':' + b2.score.toFixed(2), b2.spot === b1.spot ? 'same spot' : 'other spot']; out.nearerOk = b2.spot !== b1.spot || b2.score < b1.score; }
      p.x = ox; p.z = oz;
      Object.assign(M.needs, keep.needs); M.role = keep.role; M.pers = keep.pers; cb.Time.hour = 12.5;
      return out;
    });
    console.log('choices', JSON.stringify(c));
    const k = s => s && s.split(':')[0];
    if (!c) check('found someone to ask', false);
    else {
      check('hungry at lunch: a cart, a café table or a restaurant', ['cart', 'food', 'terrace'].includes(k(c.hungry13)), c.hungry13);
      check('tired: a bench, a café chair, or home', ['bench', 'sitpark', 'terrace', 'home'].includes(k(c.tired15)), c.tired15);
      check('bored by day: a shop, the park, a bar', ['shop', 'park', 'bar', 'sitpark', 'terrace'].includes(k(c.bored15)), c.bored15);
      check('lonely: look for friends, or a bar or café', ['mingle', 'bar', 'terrace', 'club'].includes(k(c.lonely15)), c.lonely15);
      check('8:00 the commute', k(c.commute8) === 'work', c.commute8);
      check('23:30 a worker heads home, a student goes out', k(c.worker2330) === 'home' && ['bar', 'club'].includes(k(c.night2330)), [c.worker2330, c.night2330]);
      check('late and tired: home', k(c.tired2330) === 'home', c.tired2330);
      check('distance counts (further off scores lower)', c.nearerOk, c.nearer);
    }
    lap('needs');
  }

  // ---------- 3. hungry people go and eat (the V13 carts, tables and restaurants run it) ----------
  if (want('eat')) {
    await ev(() => { window.__cb.Time.hour = 12.6; });
    await tp(5 * 80 + 40, 6 * 80 - 7, 0);
    await step(5);
    const n = await ev(() => {
      const cb = window.__cb, P = cb.Player;
      window.__eat = cb.Peds.list.filter(p => p.mind && !p.mind.managed && !p.tag && !p.mind.react && !p.jogger && !p.dogWalker && !p.partner && (p.state === 'walk' || p.state === 'idle') && Math.hypot(p.x - P.x, p.z - P.z) < 100).slice(0, 12);
      for (const p of window.__eat) { p.mind.needs.hunger = 0.05; p.mind.next = cb.Game.time + Math.random() * 0.5; p.mind.goal = null; }
      return window.__eat.length;
    });
    console.log('hungry people', n);
    for (let k = 0; k < 9; k++) {
      await step(10);
      const s = await ev(() => window.__eat.map(p => (p.removed ? 'GONE:' : '') + (p.mind.goal ? p.mind.goal.kind : '-') + '/' + (p.mind.managed || p.state) + '/h' + p.mind.needs.hunger.toFixed(2)));
      console.log('eat', (k + 1) * 10 + 's', JSON.stringify(s));
    }
    const r = await ev(() => { const L = window.__eat, isFood = p => p.mind.goal && ['cart', 'food', 'terrace'].includes(p.mind.goal.kind); return { n: L.length, headed: L.filter(p => isFood(p) || p.mind.needs.hunger > 0.3).length, ate: L.filter(p => p.mind.needs.hunger > 0.3).length, inside: L.filter(p => p.removed && isFood(p)).length, inLine: L.filter(p => !p.removed && (p.mind.managed === 'cart' || p.mind.managed === 'terrace')).length, served: window.__cb.CityLife.stats.served }; });
    console.log('eat result', JSON.stringify(r));
    check('hungry people head for food', r.n > 3 && r.headed >= Math.ceil(r.n * 0.5), r);
    check('and get there: served, at a table, in a line or gone in', r.ate + r.inside + r.inLine >= Math.ceil(r.n * 0.4), r);
    await ev(() => { const cb = window.__cb, P = cb.Player; const K = cb.CityLife.carts.slice().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; window.__k = K && { x: K.x, z: K.z, fx: K.front.x, fz: K.front.z, line: K.line.length }; });
    const K = await ev(() => window.__k);
    if (K && K.line) { await cam(K.fx + 6, 2.4, K.fz + 5, K.x, 1.0, K.z, 55); await shot('cart-line'); }
    lap('eat');
  }

  // ---------- 4. the day: commute, lunch, errands, home in the evening, nightlife ----------
  if (want('day')) {
    const day = [];
    await tp(5 * 80 + 40, 6 * 80 - 7, 0);
    for (const hr of [8, 12.6, 18, 21, 23.6]) {
      await ev((hr) => { window.__cb.Time.hour = hr; }, hr);
      await step(10);
      const g0 = await stats();
      await step(12);
      const g1 = await stats();
      // what everyone on the street would choose right now, and what they actually set off to do
      const r = await ev(() => {
        const cb = window.__cb, B = cb.Brain, plans = {}, wants = {};
        for (const p of cb.Peds.list) {
          const M = p.mind;
          if (!M || M.managed || p.tag || p.jogger || p.dogWalker || p.dead) continue;
          const k = B.planOf(M, cb.Time.hour); plans[k] = (plans[k] || 0) + 1;
          const c = B.choose(p, M).kind; wants[c] = (wants[c] || 0) + 1;
        }
        return { plans, wants };
      });
      const started = {};
      for (const k in g1.goals) { const v = g1.goals[k] - (g0.goals[k] || 0); if (v) started[k] = v; }
      console.log('day', hr, JSON.stringify(r), 'started', JSON.stringify(started));
      day.push({ hr, ...r, started });
    }
    const frac = (o, ks) => { let a = 0, n = 0; for (const k in o) { n += o[k]; if (ks.includes(k)) a += o[k]; } return n ? +(a / n).toFixed(2) : 0; };
    const food = ['cart', 'food', 'terrace'], out = ['bar', 'club'];
    check('8:00 the morning commute', frac(day[0].wants, ['work']) > 0.3, day[0].wants);
    check('12:30 lunch: food more than at 8', frac(day[1].wants, food) > frac(day[0].wants, food) && frac(day[1].wants, food) > 0.15, [frac(day[0].wants, food), frac(day[1].wants, food)]);
    check('18:00 errands: shops and food', frac(day[2].wants, ['shop', 'cart', 'food', 'terrace', 'bar']) > 0.15, day[2].wants);
    check('21:00 home or out for the evening', frac(day[3].wants, ['home', 'bar', 'club', 'terrace']) > 0.35, day[3].wants);
    check('23:30 mostly home, and nightlife for some', frac(day[4].wants, ['home']) > 0.3 && frac(day[4].wants, out) > 0, day[4].wants);
    check('people act on it (goals started every hour)', day.every(d => Object.keys(d.started).length > 0), day.map(d => d.started));
    lap('day');
  }

  // ---------- 5. regulars: the same shop assistant every time, who remembers ----------
  if (want('regulars')) {
    await ev(() => { window.__cb.Time.hour = 13; });
    const s = await ev(() => {
      const cb = window.__cb, P = cb.Player;
      const sh = cb.Shops.list.filter(s => s.kind === 'restaurant' && s.D > 6 && (s.ru1 - s.ru0) > 4.6).sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z))[0];
      return sh && { id: sh.id, ox: sh.out.x, oz: sh.out.z, face: sh.face, name: sh.name };
    });
    const staffInfo = () => ev((id) => {
      const cb = window.__cb, rec = cb.Interiors.built.get(id);
      const st = rec && (rec.peds.find(p => p.staff === 'cashier' && p.mind) || rec.peds.find(p => p.staff && p.mind));
      return st ? { pid: st.id, id: st.mind.id, staff: st.staff, look: JSON.stringify(st.look), op: +st.mind.op.toFixed(2), inc: st.mind.inc.map(i => i[0]), pers: JSON.stringify(st.mind.pers) } : null;
    }, s.id);
    await tp(s.ox, s.oz, s.face); await step(1.5);
    const a = await staffInfo();
    await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); const st = rec.peds.find(p => p.staff === 'cashier' && p.mind) || rec.peds.find(p => p.staff && p.mind); cb.Brain.note(st, 'robbed'); }, s.id);
    await tp(s.ox + 160, s.oz, 0); await step(2);
    const gone = await ev((id) => { const rec = window.__cb.Interiors.built.get(id); return !rec || (!rec.populated && rec.peds.length === 0); }, s.id);
    await tp(s.ox, s.oz, s.face); await step(1.5);
    const b = await staffInfo();
    console.log('staff before', JSON.stringify(a && { ...a, look: a.look.length }), 'after', JSON.stringify(b && { ...b, look: b.look.length }));
    check('shop staff go when you leave', gone);
    check('the same person comes back (id, face and clothes, personality)', a && b && a.pid !== b.pid && a.id === b.id && a.look === b.look && a.pers === b.pers, { a: a && a.id, b: b && b.id });
    check('and remembers you (opinion, incidents)', b && b.op <= -0.75 && b.inc.includes('robbed'), b && { op: b.op, inc: b.inc });
    // walk in and try to order
    await step(1.4, ['KeyW']);
    const sp = await ev((id) => { const I = window.__cb.Interiors, rec = I.built.get(id); return I.inside && I.inside.id === id && rec.spots[0] && { x: rec.spots[0].x, z: rec.spots[0].z }; }, s.id);
    if (sp) {
      await ev(([x, z]) => { const P = window.__cb.Player; P.x = x; P.z = z; }, [sp.x, sp.z]);
      await step(0.4);
      const c0 = await ev(() => ({ cash: window.__cb.Save.d.cash, refused: window.__cb.Brain.stats.refused }));
      await press('KeyE'); await step(0.3);
      const c1 = await ev(() => ({ cash: window.__cb.Save.d.cash, refused: window.__cb.Brain.stats.refused, bark: window.__cb.Brain.barkLog.slice(-1)[0] }));
      console.log('order', JSON.stringify(c0), JSON.stringify(c1));
      check('they refuse to serve you', c1.refused === c0.refused + 1 && c1.cash === c0.cash, c1.bark);
      await shot('refused');
      // make it up to them; a regular who likes you says so
      await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); const st = rec.peds.find(p => p.staff === 'cashier' && p.mind) || rec.peds.find(p => p.staff && p.mind); cb.Brain.note(st, 'helped'); cb.Brain.note(st, 'helped'); cb.Brain.note(st, 'helped'); }, s.id);
      const c2 = await ev(() => { const cb = window.__cb; cb.Player.health = 40; return { cash: cb.Save.d.cash, refused: cb.Brain.stats.refused }; });
      await press('KeyE'); await step(0.3);
      const c3 = await ev(() => ({ cash: window.__cb.Save.d.cash, refused: window.__cb.Brain.stats.refused }));
      check('served again once they like you', c3.refused === c2.refused && c3.cash !== c2.cash, [c2, c3]);
      await step(1.0, ['KeyS']);
    } else check('walked into the shop', false);
    // a food cart: buy from the vendor a few times and they get to know you (and still do the next day)
    await ev(() => { window.__cb.Time.hour = 13; });
    const k = await ev(() => {
      const cb = window.__cb, P = cb.Player, L = cb.CityLife, hr = cb.Time.hour;
      const K = L.carts.filter(K => hr >= K.open[0] && hr < K.open[1] - 1).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
      return K && { i: L.carts.indexOf(K), name: K.name, x: K.front.x, z: K.front.z, h: K.front.h };
    });
    if (k) {
      await tp(k.x - Math.sin(k.h) * 22, k.z - Math.cos(k.h) * 22, k.h + Math.PI); await step(3);
      await tp(k.x, k.z, k.h); await step(0.5);
      const v0 = await ev((i) => { const K = window.__cb.CityLife.carts[i], v = K.vendor; return v && v.mind ? { pid: v.id, id: v.mind.id, op: +v.mind.op.toFixed(2), look: JSON.stringify(v.look).length, prompt: document.getElementById('prompt') ? document.getElementById('prompt').textContent : '' } : null; }, k.i);
      const cash0 = await ev(() => window.__cb.Save.d.cash);
      // (each buy is eaten there and then since V25: E skips the meal, so wait it out before the next one)
      for (let n = 0; n < 5; n++) { await press('KeyE'); await step(0.4); for (let w = 0; w < 4 && await ev(() => !!window.__cb.Acts.cur); w++) { await press('KeyE'); await step(0.6); } }
      const v1 = await ev((i) => { const cb = window.__cb, K = cb.CityLife.carts[i], v = K.vendor; return { op: v && v.mind ? +v.mind.op.toFixed(2) : null, cash: cb.Save.d.cash, greets: cb.Brain.stats.greets, barks: cb.Brain.barkLog.slice(-3).map(b => b.text) }; }, k.i);
      await step(6);
      const g = await ev(() => window.__cb.Brain.stats.greets);
      console.log('cart', k.name, JSON.stringify(v0), JSON.stringify(v1), 'greets', g);
      check('buy from a cart vendor', v0 && /Buy/.test(v0.prompt) && v1.cash < cash0, { prompt: v0 && v0.prompt, spent: cash0 - v1.cash });
      check('a few times and they know you: a greeting', v1.op >= 0.3 && g > v1.greets - 1 && g >= 1, { op: v1.op, greets: g });
      await tp(k.x + 300, k.z, 0); await step(2);
      await tp(k.x - Math.sin(k.h) * 22, k.z - Math.cos(k.h) * 22, k.h + Math.PI); await step(3);
      const v2 = await ev((i) => { const K = window.__cb.CityLife.carts[i], v = K.vendor; return v && v.mind ? { pid: v.id, id: v.mind.id, op: +v.mind.op.toFixed(2), look: JSON.stringify(v.look).length } : null; }, k.i);
      console.log('vendor again', JSON.stringify(v2));
      check('the vendor comes back the same person, still friendly', v0 && v2 && v2.pid !== v0.pid && v2.id === v0.id && v2.look === v0.look && v2.op >= 0.3, v2);
    } else check('found an open food cart', false);
    // a cart vendor and a club bouncer: the same faces from their ids
    const v = await ev(() => { const B = window.__cb.Brain; return JSON.stringify(B.regLook('cv:3', { wealth: 0 })) === JSON.stringify(B.regLook('cv:3', { wealth: 0 })) && JSON.stringify(B.regLook('cv:3', {})) !== JSON.stringify(B.regLook('cv:4', {})); });
    check('vendors and neighbours: one face per id', v);
    lap('regulars');
  }

  // a street crossing for the controlled tests (open ground on four sides)
  const X = 6 * 80, Z = 7 * 80;
  const setScene = async (hr = 13) => {
    await ev((hr) => { const T = window.__bt; T.quiet(true); T.clear(); T.cb.Time.hour = hr; T.cb.Arsenal.select('fists'); T.cb.Player.health = 100; }, hr);
    await tp(X, Z, Math.PI / 2);
    await step(0.6);
    await ev(() => { window.__bt.clear(); window.__cb.Save.d.brain.blocks = {}; });
  };

  // ---------- 6. sight: a 70-degree cone, 25 m by day, 12 at night, blocked by buildings ----------
  if (want('sight')) {
    await setScene(13);
    const r = await ev(() => {
      const T = window.__bt, cb = T.cb, B = cb.Brain, P = cb.Player;
      const p = T.spawn(P.x, P.z + 1, Math.PI / 2, {});   // facing +x down the street
      const at = (deg, d) => B.sees(p, p.x + Math.cos(deg * Math.PI / 180) * d, p.z + Math.sin(deg * Math.PI / 180) * d);
      const out = { ahead10: at(0, 10), ahead22: at(0, 22), ahead28: at(0, 28), off60: at(60, 9), offm60: at(-60, 9), off80: at(80, 9), behind: at(180, 6), right_by: at(120, 1.5) };
      // a point behind the corner building
      let wall = null;
      for (let d = 14; d < 24 && !wall; d += 2) {
        const x = p.x + d * 0.7, z = p.z + d * 0.7;
        if (!cb.lineOfSight(p.x, p.z, x, z) && cb.blockAt(x, z)) wall = { d, sees: B.sees(p, x, z) };
      }
      out.wall = wall;
      window.__sp = p;
      return out;
    });
    await ev(() => { window.__cb.Time.hour = 23.5; });
    await step(0.5);
    const n = await ev(() => { const B = window.__cb.Brain, p = window.__sp; return { night: +window.__cb.Time.night.toFixed(2), ahead10: B.sees(p, p.x + 10, p.z), ahead16: B.sees(p, p.x + 16, p.z) }; });
    console.log('sight', JSON.stringify(r), 'night', JSON.stringify(n));
    check('sees what is ahead by day (22 m) but not past 25', r.ahead10 && r.ahead22 && !r.ahead28, r);
    check('the cone: 60 degrees off yes, 80 no, behind no', r.off60 && r.offm60 && !r.off80 && !r.behind, r);
    check('someone right beside them is noticed anyway', r.right_by, r.right_by);
    check('a building in the way blocks the view', r.wall && r.wall.sees === false, r.wall);
    check('at night 10 m yes, 16 m no', n.night > 0.6 && n.ahead10 && !n.ahead16, n);
    lap('sight');
  }

  // ---------- 7. hearing: gunshots ~80 m, crashes ~40 m, shouting ~15 m ----------
  if (want('hear')) {
    await setScene(13);
    const h = await ev(() => {
      const T = window.__bt, cb = T.cb, B = cb.Brain, P = cb.Player;
      const D = [10, 14, 18, 30, 38, 45, 70, 78, 85, 95];
      const peds = D.map((d, i) => { const s = i % 2 ? 1 : -1; return T.spawn(P.x + s * d, P.z + 1, s > 0 ? Math.PI / 2 : -Math.PI / 2, {}); });
      const heard = (kind, info) => {
        B.trace = []; B.hear(kind, P.x, P.z + 1, info || {});
        const ids = new Set(B.trace.filter(t => t.kind === kind).map(t => t.id)); B.trace = null;
        const out = { heard: D.filter((d, i) => ids.has(peds[i].id)), react: D.map((d, i) => peds[i].mind.react ? peds[i].mind.react.kind[0] : '.').join('') };
        T.reset(peds);
        return out;
      };
      return { gunshot: heard('gunshot'), crash: heard('crash'), shout: heard('shout', { alarm: true, sev: 0.45 }) };
    });
    console.log('hearing', JSON.stringify(h));
    check('a gunshot carries ~80 m', h.gunshot.heard.includes(78) && !h.gunshot.heard.includes(85), h.gunshot);
    check('a crash ~40 m', h.crash.heard.includes(38) && !h.crash.heard.includes(45), h.crash);
    check('a shout ~15 m', h.shout.heard.includes(14) && !h.shout.heard.includes(18), h.shout);
    check('the closer it is, the stronger the reaction', /^[fc]/.test(h.gunshot.react) && /w/.test(h.gunshot.react.slice(6)), h.gunshot.react);
    lap('hear');
  }

  // ---------- 8. a gun on someone: hands up; kept on them, they hand it over; then they call it in ----------
  if (want('gunpoint')) {
    await setScene(13);
    await ev(() => { const cb = window.__cb; cb.Arsenal.give('pistol', 60); cb.Arsenal.select('pistol'); });
    await ev(() => {
      const T = window.__bt, cb = T.cb, P = cb.Player;
      const v = T.spawn(P.x + 4, P.z, -Math.PI / 2, { brave: 0.4, temper: 0.3 });
      window.__v = v;
      cb.CameraRig.yaw = Math.atan2(P.x - v.x, P.z - v.z); cb.CameraRig.pitch = 0.05;
    });
    await step(0.4);
    const cash0 = await ev(() => window.__cb.Save.d.cash);
    await step(1.0, ['KeyK']);
    const s1 = await ev(() => ({ st: window.__v.state, foe: window.__cb.Player.aimFoe === window.__v, raised: window.__cb.Player.raised }));
    await cam(X + 1.5, 1.9, Z + 3.2, X + 4, 1.3, Z, 50); await shot('hands-up');
    await step(2.6, ['KeyK']);
    const s2 = await ev(() => ({ st: window.__v.state, cash: window.__cb.Save.d.cash, inc: window.__v.mind.inc.map(i => i[0]), op: +window.__v.mind.op.toFixed(2), robbed: window.__cb.Brain.stats.robbed }));
    console.log('gunpoint', JSON.stringify(s1), JSON.stringify(s2));
    check('a gun on them: hands up', s1.st === 'handsup', s1);
    check('kept on them: they hand over their cash', s2.robbed === 1 && s2.cash > cash0, { cash: s2.cash - cash0 });
    check('they remember: threatened, robbed, opinion at the bottom', s2.inc.includes('threatened') && s2.inc.includes('robbed') && s2.op <= -0.9, s2);
    await step(3.2);
    const s3 = await ev(() => ({ st: window.__v.state, heat: +window.__cb.Police.heat.toFixed(2) }));
    check('gun down: they run', s3.st === 'flee', s3);
    let rep = null;
    for (let k = 0; k < 8 && !rep; k++) {
      await step(3);
      rep = await ev(() => { const cb = window.__cb; return cb.Brain.stats.reports > 0 ? { heat: +cb.Police.heat.toFixed(2), level: cb.Police.heatLevel, calls: cb.Brain.stats.calls } : null; });
      if (!rep && k === 2) { const c = await ev(() => { const C = window.__cb.Brain.calls[0]; return C && { x: C.p.x, z: C.p.z }; }); if (c) { await cam(c.x + 3, 1.8, c.z + 3, c.x, 1.4, c.z, 50); await shot('calling'); } }
    }
    console.log('call', JSON.stringify(rep));
    check('once clear, they call the police: heat after the call', rep && rep.level >= 1, rep);
    await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Arsenal.select('fists'); });
    lap('gunpoint');
  }

  // ---------- 9. witnesses to a shooting: flee, cower, film, watch, call (by personality) ----------
  if (want('witness')) {
    await setScene(13);
    await ev(() => { const cb = window.__cb; cb.Arsenal.give('pistol', 60); cb.Arsenal.select('pistol'); });
    await ev(() => {
      const T = window.__bt, cb = T.cb, P = cb.Player, out = [];
      // four up each street out of the crossing, 9 to 30 m off, facing the player, personalities spread out
      for (let i = 0; i < 16; i++) {
        const arm = i % 4, d = 9 + Math.floor(i / 4) * 7, ang = arm * Math.PI / 2 + 0.06;
        const x = P.x + Math.cos(ang) * d, z = P.z + Math.sin(ang) * d;
        const pers = { brave: ((i * 7) % 16) / 15, temper: ((i * 5) % 16) / 15, curious: ((i * 11) % 16) / 15, chatty: ((i * 3) % 16) / 15 };
        out.push(T.spawn(x, z, Math.atan2(P.x - x, P.z - z), pers));
      }
      window.__wit = out;
      // aim into the corner building, away from everyone
      cb.CameraRig.yaw = Math.atan2(-1, -1); cb.CameraRig.pitch = 0.05;
    });
    await step(0.3);
    await step(0.4, ['KeyK', 'KeyJ']);
    await step(0.8);
    const w = await ev(() => {
      const L = window.__wit, B = window.__cb.Brain;
      return { list: L.map(p => ({ r: p.mind.react ? p.mind.react.kind : (p.state === 'call' ? 'call' : null), st: p.state, b: +p.mind.pers.brave.toFixed(2), c: +p.mind.pers.curious.toFixed(2), d: +window.__bt.d(p).toFixed(0), knows: !!p.mind.knows, op: +p.mind.op.toFixed(2) })), calls: B.calls.length, reactions: B.stats.reactions, danger: +B.dangerAt(window.__cb.Player.x, window.__cb.Player.z).toFixed(2) };
    });
    console.log('witnesses', JSON.stringify(w));
    const by = (k) => w.list.filter(x => x.r === k), mean = (a, f) => a.length ? a.reduce((s, x) => s + x[f], 0) / a.length : NaN;
    const kinds = new Set(w.list.map(x => x.r).filter(Boolean));
    check('everyone reacts', w.list.every(x => x.r), w.list.map(x => x.r));
    check('a range of reactions (3+ kinds)', kinds.size >= 3, [...kinds]);
    check('the ones who cower or run are the less brave', (by('cower').length + by('flee').length) > 0 && mean(by('cower').concat(by('flee')), 'b') < mean(w.list.filter(x => x.r !== 'cower' && x.r !== 'flee'), 'b'), { scared: mean(by('cower').concat(by('flee')), 'b').toFixed(2), rest: mean(w.list.filter(x => x.r !== 'cower' && x.r !== 'flee'), 'b').toFixed(2) });
    check('the ones who film it are curious', by('film').every(x => x.c > 0.55), by('film'));
    check('they saw it: they know, and think less of you', w.list.filter(x => x.knows).length >= 10 && mean(w.list, 'op') < -0.2, mean(w.list, 'op').toFixed(2));
    check('the block remembers', w.danger > 0.3, w.danger);
    // pictures: filming and cowering
    const f = await ev(() => { const p = window.__wit.find(p => p.state === 'film') || window.__wit.find(p => p.state === 'call'); return p && { x: p.x, z: p.z, h: p.h }; });
    if (f) { await cam(f.x + Math.sin(f.h) * 2.4 + Math.cos(f.h) * 1.2, 1.7, f.z + Math.cos(f.h) * 2.4 - Math.sin(f.h) * 1.2, f.x, 1.45, f.z, 50); await shot('filming'); }
    const cw = await ev(() => { const p = window.__wit.find(p => p.state === 'cower'); return p && { x: p.x, z: p.z }; });
    if (cw) { await cam(cw.x + 2.2, 1.5, cw.z + 2.2, cw.x, 0.6, cw.z, 50); await shot('cowering'); }
    let rep = null;
    // (wait for the calls: someone who saw the gun may get through first, then the ones calling in the shots)
    for (let k = 0; k < 10 && !(rep && rep.level >= 1); k++) { await step(3); rep = await ev(() => { const cb = window.__cb; return cb.Brain.stats.reports > 0 ? { heat: +cb.Police.heat.toFixed(2), level: cb.Police.heatLevel, reports: cb.Brain.stats.reports } : null; }); }
    const nc = await ev(() => window.__cb.Brain.stats.calls);
    check('someone reaches for the phone (at once, or once they are clear)', nc >= 1, { atOnce: w.calls, all: nc });
    check('the call goes through: wanted after a delay', rep && rep.level >= 1, rep);
    await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Arsenal.select('fists'); });
    lap('witness');
  }

  // ---------- 10. stop the caller and there's no call ----------
  if (want('stopcall')) {
    await setScene(13);
    await ev(() => { const cb = window.__cb; cb.Arsenal.give('pistol', 60); cb.Arsenal.select('pistol'); });
    let calls = 0;
    for (let attempt = 0; attempt < 3 && !calls; attempt++) {
      await ev(() => {
        const T = window.__bt, cb = T.cb, P = cb.Player;
        T.clear();
        window.__wit = [0, 1, 2, 3, 4, 5].map(i => { const ang = (i % 2 ? 0 : Math.PI) + 0.05, d = 12 + i * 2.5, x = P.x + Math.cos(ang) * d, z = P.z + Math.sin(ang) * d; return T.spawn(x, z, Math.atan2(P.x - x, P.z - z), { brave: 0.75, temper: 0.05, curious: 0.2 }); });
        cb.CameraRig.yaw = Math.atan2(-1, -1); cb.CameraRig.pitch = 0.05;
      });
      await step(0.3); await step(0.3, ['KeyK', 'KeyJ']); await step(1.0);
      calls = await ev(() => window.__cb.Brain.calls.length);
    }
    const c0 = await ev(() => window.__cb.Brain.calls.map(C => ({ x: C.p.x, z: C.p.z })));
    console.log('callers', JSON.stringify(c0));
    // go after every caller as they pick up the phone
    for (let k = 0; k < 22; k++) {
      const cs = await ev(() => window.__cb.Brain.calls.map(C => ({ x: C.p.x, z: C.p.z })));
      for (const c of cs) { await tp(c.x - 1.4, c.z, Math.PI / 2); await step(0.4); }
      await step(1);
    }
    const r = await ev(() => { const cb = window.__cb, B = cb.Brain; return { calls: B.stats.calls, cancelled: B.stats.cancelled, reports: B.stats.reports, heat: +cb.Police.heat.toFixed(2), level: cb.Police.heatLevel, left: B.calls.length }; });
    console.log('stopcall', JSON.stringify(r));
    check('a witness started a call', r.calls >= 1, { first: c0.length, all: r.calls });
    check('walk up to them with a gun out: the call is cut off', r.calls >= 1 && r.cancelled >= r.calls, r);
    check('no report, no heat', r.reports === 0 && r.level === 0, r);
    await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Arsenal.select('fists'); });
    lap('stopcall');
  }

  // ---------- 11. a car too close: they jump, they shout, they remember ----------
  if (want('nearmiss')) {
    await setScene(13);
    const r0 = await ev(() => {
      const T = window.__bt, cb = T.cb, P = cb.Player;
      const v = cb.Vehicles.spawn('sedan', P.x - 30, P.z + 3, Math.PI / 2);
      cb.Game.enterVehicle(v);
      v.vx = 12; v.vz = 0;
      const lat = v.t.Wd / 2 + 0.75;
      window.__nm = [T.spawn(P.x, P.z + 3 + lat, Math.PI, { temper: 0.85 }), T.spawn(P.x + 12, P.z + 3 - lat, 0, { temper: 0.05, brave: 0.3 })];
      return { lat: +lat.toFixed(2) };
    });
    for (let k = 0; k < 6; k++) { await step(0.5, ['KeyW']); }
    const r = await ev(() => { const B = window.__cb.Brain; return { nm: B.stats.nearmiss, peds: window.__nm.map(p => ({ inc: p.mind.inc.map(i => i[0]), op: +p.mind.op.toFixed(2), st: p.state, rag: p.rag })), barks: B.barkLog.map(b => b.kind + ':' + b.text), speed: +(window.__cb.Player.vehicle ? window.__cb.Player.vehicle.speed * 3.6 : 0).toFixed(0) }; });
    console.log('nearmiss', JSON.stringify(r0), JSON.stringify(r));
    check('both near misses noticed', r.nm >= 2 && r.peds.every(p => p.inc.includes('nearmiss') && !p.rag), r);
    check('the hot-headed one shouts at you', r.barks.some(b => b.startsWith('angry:')), r.barks);
    await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; if (v) { v.vx = v.vz = 0; cb.Game.finishExit(v, cb.Player.x, cb.Player.z, 0); } });
    lap('nearmiss');
  }

  // ---------- 12. hit them: the tough fight back, the rest run ----------
  if (want('fight')) {
    const one = async (pers) => {
      await setScene(13);
      await ev((pers) => {
        const T = window.__bt, cb = T.cb, P = cb.Player;
        const p = T.spawn(P.x + Math.sin(P.h) * 1.3, P.z + Math.cos(P.h) * 1.3, P.h + Math.PI, pers);
        window.__f = p; cb.CameraRig.yaw = P.h + Math.PI; cb.CameraRig.lookT = 0;
      }, pers);
      await step(0.3);
      await press('KeyJ'); await step(0.6);
      return ev(() => { const p = window.__f; return { st: p.state, tough: p.tough, hp: p.hp | 0, op: +p.mind.op.toFixed(2), inc: p.mind.inc.map(i => i[0]), barks: window.__cb.Brain.barkLog.map(b => b.text), cut: window.__cb.Brain.stats.cancelled }; });
    };
    const tough = await one({ brave: 0.95, temper: 0.9 });
    const timid = await one({ brave: 0.1, temper: 0.1 });
    console.log('fight', JSON.stringify(tough), JSON.stringify(timid));
    check('the tough one fights back', tough.tough && tough.st === 'fight' && tough.inc.includes('hit'), tough);
    check('the timid one runs', !timid.tough && timid.st === 'flee' && timid.inc.includes('hit'), timid);
    check('the victim is not a caller that gets "cut off"', tough.cut === 0 && timid.cut === 0, [tough.cut, timid.cut]);
    lap('fight');
  }

  // ---------- 13. memory: word spreads, the block remembers for days, strangers hear about you ----------
  if (want('memory')) {
    await setScene(13);
    await ev(() => { const cb = window.__cb; cb.Arsenal.give('pistol', 60); cb.Arsenal.select('pistol'); });
    await ev(() => {
      const T = window.__bt, cb = T.cb, P = cb.Player;
      // A sees it; B is round the corner, facing away, 30 m off (and just beyond the ~20 m that A's word carries);
      // C is 60 m off (too far to be told)
      const A = T.spawn(P.x + 14, P.z + 0.5, -Math.PI / 2, { chatty: 0.95, brave: 0.9 }, { hold: true });
      const Bp = T.spawn(P.x + 30, P.z + 15, 0, { chatty: 0.5, brave: 0.9 });
      const C = T.spawn(P.x + 72, P.z + 0.5, Math.PI / 2, { brave: 0.9 });
      window.__m = { A, B: Bp, C };
      cb.CameraRig.yaw = Math.atan2(1, 1); cb.CameraRig.pitch = 0.05;
    });
    await step(0.3); await step(0.3, ['KeyK', 'KeyJ']); await step(0.5);
    const m0 = await ev(() => { const M = window.__m, f = p => ({ knows: p.mind.knows && +p.mind.knows.sev.toFixed(2), op: +p.mind.op.toFixed(2), d: +window.__bt.d(p).toFixed(0), r: p.mind.react && p.mind.react.kind }); return { A: f(M.A), B: f(M.B), C: f(M.C) }; });
    // everyone back where they were and calm; A walks over to B (within ~20 m) and talks
    await ev(() => {
      const cb = window.__cb, M = window.__m, P = cb.Player;
      cb.Arsenal.select('fists');
      for (const p of Object.values(M)) { p.mind.react = null; p.state = 'idle'; p.timer = 1e9; p.calling = false; p.crouched = false; }
      cb.Brain.calls.length = 0;
      M.B.x = P.x + 30; M.B.z = P.z + 9.5; M.C.x = P.x + 72; M.C.z = P.z + 0.5; M.A.x = M.B.x - 6; M.A.z = M.B.z; M.A.mind.next = 0;
    });
    await step(8);
    const m1 = await ev(() => { const M = window.__m, f = p => ({ knows: p.mind.knows && +p.mind.knows.sev.toFixed(2), op: +p.mind.op.toFixed(2), d: +window.__bt.d(p).toFixed(0) }); return { A: f(M.A), B: f(M.B), C: f(M.C) }; });
    console.log('word', JSON.stringify(m0), JSON.stringify(m1));
    check('the witness knows; the one round the corner only heard', m0.A.knows > 0.5 && !m0.B.knows && !m0.C.knows, m0);
    check('word spreads to people within ~20 m', m1.B.knows > 0 && m1.B.op < 0, m1.B);
    check('but not to people far off', !m1.C.knows, m1.C);
    // the block's memory over the days (game hours)
    const dk = await ev(() => {
      const cb = window.__cb, B = cb.Brain, P = cb.Player, st = cb.Save.d.stats, t0 = st.time;
      const at = (h) => { st.time = t0 + h / cb.Time.speed; return +B.dangerAt(P.x, P.z).toFixed(3); };
      const out = { now: at(0), day1: at(24), day2: at(48), day4: at(96), other: +B.dangerAt(P.x + 400, P.z + 400).toFixed(3) };
      st.time = t0;
      return out;
    });
    console.log('danger', JSON.stringify(dk));
    check('the block remembers a shootout for a few days', dk.now > 0.3 && dk.day1 > dk.now * 0.3 && dk.day2 > 0.05 && dk.day4 < dk.now * 0.1, dk);
    check('other blocks don\'t', dk.other < 0.02, dk.other);
    // a second shootout on the same block; then a stranger turns up who has heard about it
    await ev(() => { const cb = window.__cb; for (const p of Object.values(window.__m)) p.remove(); cb.Arsenal.select('pistol'); });
    await step(0.3); await step(0.3, ['KeyK', 'KeyJ']); await step(0.5);
    await ev(() => { const cb = window.__cb; cb.Arsenal.select('fists'); cb.Police.reset(); });
    const sg = await ev(() => { const T = window.__bt, P = T.cb.Player; const p = T.spawn(P.x + 5, P.z + 1, -Math.PI / 2, { brave: 0.05 }, { hold: false }); window.__sg = p; return { op: +p.mind.op.toFixed(2), alert: +p.mind.alert.toFixed(2), knows: !!p.mind.knows }; });
    await step(1.5);
    const sg2 = await ev(() => ({ st: window.__sg.state, react: window.__sg.mind.react && window.__sg.mind.react.kind }));
    console.log('stranger', JSON.stringify(sg), JSON.stringify(sg2));
    check('a newcomer on that block is wary of you', sg.op < -0.2 && sg.alert > 0, sg);
    check('and the timid ones keep away when they see you', sg2.react === 'flee' || sg2.st === 'flee', sg2);
    // the save keeps it
    const sv = await ev(() => { const D = window.__cb.Save.d.brain; return { blocks: Object.keys(D.blocks).length, regs: Object.keys(D.regs).length }; });
    check('saved with the game', sv.blocks > 0, sv);
    lap('memory');
  }

  // ---------- 14. friends: recognise each other, stop to chat, walk on together ----------
  if (want('social')) {
    await setScene(13);
    const r = await ev(() => {
      const T = window.__bt, cb = T.cb, B = cb.Brain, P = cb.Player;
      const pairs = [];
      // three pairs on the sidewalks round the crossing, walking toward each other
      const spots = [[P.x + 40, P.z - 9.5], [P.x - 40, P.z + 9.5], [P.x + 9.5, P.z + 40]];
      for (const [x, z] of spots) {
        const b = cb.blockAt(x + Math.sign(x - P.x) * 6, z + Math.sign(z - P.z) * 6);
        const a = T.spawn(x, z, 0, { chatty: 0.9 }, { state: 'walk', hold: false }), c = T.spawn(x, z, 0, { chatty: 0.9 }, { state: 'walk', hold: false });
        if (!a.block || !c.block) continue;
        c.s = (a.s + 9) % a.block.per; a.dir = 1; c.dir = -1;
        for (const q of [a, c]) { q.mind.needs.social = 0.05; q.mind.goal = null; q.mind.friendT = -999; q.mind.next = cb.Game.time + 0.5; }
        pairs.push([a, c]); void b;
      }
      const f = B.friends.bind(B);
      B.friends = (x, y) => pairs.some(([a, c]) => (x === a && y === c) || (x === c && y === a)) || f(x, y);
      window.__pairs = pairs;
      return pairs.length;
    });
    let met = 0;
    for (let k = 0; k < 8 && met < r; k++) { await step(1); met = await ev(() => window.__pairs.filter(([a, c]) => a.group && a.group === c.group).length); }
    const g = await ev(() => { const [a, c] = window.__pairs.find(([a, c]) => a.group && a.group === c.group) || []; if (!a) return null; return { x: (a.x + c.x) / 2, z: (a.z + c.z) / 2, friends: !!a.group.friends, st: [a.state, c.state] }; });
    if (g) { await cam(g.x + 3.5, 1.8, g.z + 3.5, g.x, 1.3, g.z, 50); await shot('friends-chat'); }
    // cut the chats short and see who walks on together
    await ev(() => { for (const [a] of window.__pairs) if (a.group) a.group.t = 0.5; });
    await step(3);
    const w = await ev(() => window.__pairs.map(([a, c]) => ({ together: a.partner === c && c.partner === a, st: [a.state, c.state], goal: a.mind.goal && a.mind.goal.kind })));
    console.log('social', 'pairs', r, 'met', met, JSON.stringify(g), JSON.stringify(w), JSON.stringify(await stats()));
    check('friends recognise each other and stop to chat', r >= 2 && met >= Math.min(2, r), { pairs: r, met });
    check('some walk on together afterwards', w.some(x => x.together), w);
    const tw = await ev(() => { const p = window.__pairs.find(([a, c]) => a.partner === c); return p && { x: (p[0].x + p[1].x) / 2, z: (p[0].z + p[1].z) / 2 }; });
    if (tw) { await step(1.5); const t2 = await ev(() => { const p = window.__pairs.find(([a, c]) => a.partner === c); return p && { x: (p[0].x + p[1].x) / 2, z: (p[0].z + p[1].z) / 2, gap: +Math.hypot(p[0].x - p[1].x, p[0].z - p[1].z).toFixed(2) }; }); if (t2) { console.log('walking together, gap', t2.gap); await cam(t2.x + 4, 1.9, t2.z + 4, t2.x, 1.2, t2.z, 50); await shot('walking-together'); check('side by side', t2.gap < 1.6, t2.gap); } }
    lap('social');
  }

  // ---------- 15. room for the named residents (the merge kit) ----------
  if (want('kit')) {
    await setScene(13);
    const r = await ev(() => {
      const T = window.__bt, cb = T.cb, B = cb.Brain, P = cb.Player;
      const seen = [];
      B.registerCharacter({ id: 'res:test', name: 'Test Resident', pers: { brave: 0.9, temper: 0.1, curious: 0.6, chatty: 0.8 }, plan: (hr) => (hr >= 20 ? 'home' : null), say: (kind) => (kind === 'greet' ? 'Hey, neighbour!' : kind === 'hello' ? 'Nice day for it.' : null), onIncident: (k) => seen.push(k) });
      const p = T.spawn(P.x + 1.4, P.z, -Math.PI / 2, null, { reg: 'res:test', character: B.characters.get('res:test'), pers: B.characters.get('res:test').pers, hold: false });
      B.note(p, 'helped');
      const out = { char: !!p.mind.character, pers: p.mind.pers.brave, plan13: B.planOf(p.mind, 13), plan21: B.planOf(p.mind, 21), seen: seen.slice(), saved: cb.Save.d.brain.regs['res:test'] };
      B.reserve('staff', 'st:999:0', 'res:test');
      out.reserved = B.reservedBy('staff', 'st:999:0');
      out.live = B.liveReg('res:test') === p;
      window.__res = p;
      return out;
    });
    // (they look round for you twice a second: give them the time to see you and say hello)
    await step(1.2);
    await ev(() => { const cb = window.__cb; cb.Brain.interact(); });
    await step(0.2);
    const say = await ev(() => window.__cb.Brain.barkLog.map(b => b.text));
    // fall out with them: they turn away from you
    const av = await ev(() => { const cb = window.__cb, p = window.__res, M = p.mind; cb.Brain.note(p, 'hit'); cb.Brain.note(p, 'hit'); M.hiT = -999; M.react = null; p.state = 'idle'; p.timer = 1e9; const t0 = cb.Game.time; cb.Brain.watchPlayer(); return { op: +M.op.toFixed(2), turned: M.hiT >= t0, face: !!p.anim.face }; });
    check('a regular who likes you greets you; one who doesn\'t turns away', say.includes('Hey, neighbour!') && av.turned && av.face, av);
    console.log('kit', JSON.stringify(r), JSON.stringify(say));
    check('a registered character gets its own mind (personality, plan)', r.char && r.pers === 0.9 && r.plan21 === 'home' && r.plan13 !== 'home', r);
    check('incidents reach the character, and are saved under its id', r.seen.includes('helped') && r.saved && r.saved.op > 0.4, r.saved);
    check('its own lines', say.includes('Nice day for it.'), say);
    check('posts can be reserved; one of each person at a time', r.reserved === 'res:test' && r.live, r);
    lap('kit');
  }

  // ---------- 16. cost: a busy street, the brain on and off ----------
  if (want('perf')) {
    await ev(() => { const T = window.__bt; T.quiet(false); T.cb.Time.hour = 13; });
    await tp(5 * 80 + 40, 6 * 80 - 7, 0);
    await step(15);
    const p = await ev(() => {
      const cb = window.__cb, B = cb.Brain;
      const run = (n) => { const t0 = performance.now(); for (let i = 0; i < n; i++) cb.Game.frame(1 / 30); return (performance.now() - t0) / n; };
      run(30);
      const up = B.update; let acc = 0, mx = 0, k = 0;
      B.update = function (dt) { const t0 = performance.now(); up.call(this, dt); const d = performance.now() - t0; acc += d; k++; if (d > mx) mx = d; };
      const on = run(240);
      B.update = up;
      B.on = false; const off = run(240); B.on = true;
      return { frameOn: +on.toFixed(2), frameOff: +off.toFixed(2), brainAvg: +(acc / k).toFixed(3), brainMax: +mx.toFixed(2), peds: cb.Peds.list.length, minds: cb.Peds.list.filter(p => p.mind).length };
    });
    console.log('perf', JSON.stringify(p));
    check('the brain costs well under a millisecond a frame', p.brainAvg < 0.8, p);
    lap('perf');
  }

  await ev(() => window.__bt.quiet(false));
  const pass = results.filter(r => r[1]).length;
  console.log(`SUMMARY ${pass}/${results.length} passed${pass < results.length ? '; failed: ' + results.filter(r => !r[1]).map(r => r[0]).join(' | ') : ''}`);
}
