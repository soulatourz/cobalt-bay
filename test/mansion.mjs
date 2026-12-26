// ---------- V64: the home: the car gallery and the workshop, the household ----------
// node test/play.mjs mansion
// The garage holds 25 now (the gallery's seventeen bays): each car in its own bay with a clear way out; the seven staff
// at their work by day; talking to them (Y): Mr. Whitmore's services (the wages, a car brought round, a meal at the
// table, the laundry, the driver, the night off, a party), Ray going over the cars and washing them, Kayla's session
// counting double, the women's answers (Rosa's no, Camille's number, a night that fades to black); payday; the
// workshop at cost (repairs and washing free, a quarter off the rest); the laptop in the study; the night shift.
export async function mansion({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  const until = async (fn, max = 10, dt = 0.25, arg) => { for (let t = 0; t < max; t += dt) { const r = await ev(fn, arg); if (r) return r; await step(dt); } return await ev(fn, arg); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const money = () => ev(() => Math.round(window.__cb.Money.total()));
  const line = () => ev(() => { const T = window.__cb.Dating.talk; return T ? T.line : null; });
  const hud = on => ev(on => { document.getElementById('hud').hidden = !on; }, on);
  const cam = async (name, c, l) => {
    await hud(false);
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); cb.Sky.mesh.position.copy(cb.camera.position); }, [c, l]);
    await shot(name);
    await hud(true);
  };
  // stand behind one of them at one of their stations (so they stay put) and press Y
  const talkTo = async (id, si = 0) => {
    await ev(([id, si]) => {
      const cb = window.__cb, H = cb.Household, r = H.rec(id), P = cb.Player;
      if (cb.Dating.talk) cb.Dating.endTalk();
      if (!r) return;
      const st = r.R.stations[si], p = r.p;
      r.st = st; r.t = 1e6; r.path = null; r.leaving = false;
      p.x = st.x; p.z = st.z; p.h = p.wantH = st.h; p.vx = p.vz = 0;
      p.y = r.R.home === 'house' || r.R.home === 'kitchen' || r.R.home === 'door' ? cb.EST.floorY : cb.EST.y;
      if (P.vehicle) cb.Game.exitVehicle(true);
      P.place(st.x - Math.sin(st.h) * 1.3, st.z - Math.cos(st.h) * 1.3, st.h);
      cb.CameraRig.yaw = st.h + Math.PI; cb.CameraRig.pitch = 0.15;
    }, [id, si]);
    await step(0.4);
    await press('KeyY');
    await step(0.8);
    return ev(() => { const T = window.__cb.Dating.talk; return T ? { who: T.staff && T.staff.id, line: T.line, opts: T.opts.map(o => o.text) } : { none: true, prompt: document.getElementById('prompt').textContent }; });
  };
  // say one of the things on offer (by what it says)
  const say = async (re, wait = 1.6) => {
    const i = await ev(src => { const T = window.__cb.Dating.talk; if (!T) return -1; const r = new RegExp(src); return T.opts.findIndex(o => r.test(o.text)); }, re.source);
    if (i < 0) { console.log('no option', re.source, JSON.stringify(await ev(() => { const T = window.__cb.Dating.talk; return T ? T.opts.map(o => o.text) : null; }))); return false; }
    await press('Digit' + ((i + 1) % 10));
    await step(wait);
    return true;
  };
  const opt = (t, re) => !!(t && t.opts && t.opts.some(o => re.test(o)));
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Save.d.story = Math.max(cb.Save.d.story || 0, cb.STORY.length); cb.Missions.refreshGivers();
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.People.off = true; cb.Events.cool = 1e9;
    cb.Save.d.cash = 60000; cb.Save.d.bank = 400000; cb.Save.d.house = null; cb.Save.d.staff = null;
    cb.Homes.spawnAtHome();
  });
  await step(3);

  // ===== A. the household at work =====
  const A = await until(() => {
    const cb = window.__cb, H = cb.Household, E = cb.EST;
    if (H.list.length < 7) return null;
    const inR = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
    return H.list.map(r => {
      const p = r.p, id = r.R.id;
      const where = inR(E.house, p.x, p.z) ? 'house' : inR(E.work, p.x, p.z) ? 'workshop' : inR(E.garage, p.x, p.z) ? 'garage' : 'out';
      return { id, where, y: +p.y.toFixed(2), adult: r.R.years >= 18 && p.look.age >= 0.2 };
    });
  }, 8, 0.5);
  const want = { chef: 'house', house1: 'house', house2: 'house', butler: 'house', mech: 'workshop', trainer: 'garage', garden: 'out' };
  ok('seven of them at work by day, each in their place: the kitchen, the house, the door, the workshop, the gym, the garden', A && A.length === 7 && A.every(r => want[r.id] === r.where && r.adult), A);
  // (once whatever else is on the screen has gone)
  const told = await until(() => { const cb = window.__cb; return cb.Save.d.house && cb.Save.d.house.told && /Your household/.test(cb.HUD.el.big.textContent) ? true : null; }, 14, 0.5);
  ok('the first time home: Whitmore explains (the household), after the welcome', told);
  // looking at them
  await ev(() => { const cb = window.__cb, H = cb.Household; for (const id of ['chef', 'butler', 'house2']) { const r = H.rec(id); if (r) { r.t = 1e6; r.path = null; } } });
  const FY = await ev(() => window.__cb.EST.floorY), Y = await ev(() => window.__cb.EST.y);
  const chefAt = await ev(() => { const r = window.__cb.Household.rec('chef'); return [r.p.x, r.p.z]; });
  await cam('staff-kitchen', [chefAt[0] + 3.2, FY + 1.7, chefAt[1] + 5.5], [chefAt[0], FY + 1.2, chefAt[1]]);
  const butAt = await ev(() => { const r = window.__cb.Household.rec('butler'); return [r.p.x, r.p.z]; });
  await cam('staff-door', [butAt[0] - 4.5, FY + 1.7, butAt[1] + 2.5], [butAt[0], FY + 1.3, butAt[1]]);

  // ===== B. the garage: 25 bays =====
  const fill = await ev(() => {
    const cb = window.__cb, H = cb.Save.d.home, Hm = cb.Homes, E = cb.EST;
    const types = ['super', 'orafo', 'coupe', 'hyper', 'ssedan', 'ombra', 'muscle', 'sports', 'sedan', 'compact'].filter(k => cb.VTYPES[k]);
    const cols = ['#c8102e', '#f2f0ea', '#1a1a1c', '#2a6f73', '#e8b030', '#3a5a9a', '#6a6e74'];
    const before = Hm.garageCount(), used = new Set(H.cars.map(c => c.bay));
    let k = 0;
    for (let i = 0; i < E.bays.length && Hm.garageCount() < E.bays.length - 1; i++) {
      if (used.has(i)) continue;
      H.cars.push({ id: H.nextId++, type: types[k % types.length], color: cols[k % cols.length], bay: i }); k++;
    }
    Hm.spawnCars();
    return { before, now: Hm.garageCount(), bays: E.bays.length };
  });
  await step(1);
  const bays = await ev(() => {
    const cb = window.__cb, H = cb.Save.d.home, A = cb.EST.gallery, out = [];
    for (const c of H.cars) { if (typeof c.bay !== 'number') continue; const v = cb.Homes.cars.get(c.id); out.push({ bay: c.bay, v: !!(v && !v.removed), x: v ? v.x : 0, z: v ? v.z : 0 }); }
    const vs = out.filter(o => o.v); let md = 1e9;
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) md = Math.min(md, Math.hypot(vs[i].x - vs[j].x, vs[i].z - vs[j].z));
    const gal = out.filter(o => o.bay >= 8), inGal = gal.filter(o => o.v && o.x > A.x0 && o.x < A.x1 && o.z > A.z0 && o.z < A.z1).length;
    return { n: out.length, spawned: vs.length, gallery: gal.length, inGal, md: +md.toFixed(2) };
  });
  ok('the garage holds 25 now (the gallery\'s seventeen bays): every car in its own bay, none touching', fill.bays === 25 && fill.now === 24 && bays.spawned === bays.n && bays.inGal === bays.gallery && bays.gallery >= 16 && bays.md > 3.4, { fill, bays });
  // a clear way out of every bay in the gallery: nothing solid between a car and the open front
  const clear = await ev(() => {
    const cb = window.__cb, E = cb.EST, bad = [];
    for (const [bx, bz] of E.bays.slice(8)) {
      for (const b of cb.City.boxes) { if (b.dead || b.h < E.y + 0.3 || (b.y0 !== undefined && b.y0 > E.y + 2.2)) continue; if (b.x1 > bx - 1.1 && b.x0 < bx + 1.1 && b.z1 > bz - 2.6 && b.z0 < -213.5) bad.push(['box', bx, bz, b.kind, +b.x0.toFixed(1), +b.x1.toFixed(1), +b.z0.toFixed(1), +b.z1.toFixed(1)]); }
      for (const c of cb.City.circles) { if (c.dead || c.h < E.y + 0.3) continue; if (Math.abs(c.x - bx) < 1.1 + c.r && c.z > bz - 2.6 - c.r && c.z < -213.5 + c.r) bad.push(['circle', bx, bz, c.kind, +c.x.toFixed(1), +c.z.toFixed(1), c.r]); }
    }
    return bad.slice(0, 10);
  });
  ok('every car in the gallery has a clear way out to the driveway', clear.length === 0, clear);
  const gift = await ev(() => window.__cb.Homes.giftBay());
  ok('a car bought at the dealer goes in the gallery once the old garage is full', gift >= 8, gift);
  // the 25th: parked in the last free bay, it's yours; a 26th: the garage is full
  const s25 = await ev(() => {
    const cb = window.__cb, Hm = cb.Homes, E = cb.EST;
    const i = Hm.freeBay(250, -240), b = E.bays[i];
    const v = cb.Vehicles.spawn('sports', b[0], b[1], 0, { color: '#c8102e' }); v.vx = v.vz = 0;
    Hm.lastCar = v; Hm.checkStore();
    const big = cb.HUD.el.big.textContent;
    const v2 = cb.Vehicles.spawn('sedan', 252, -221, 0); v2.vx = v2.vz = 0;
    Hm.lastCar = v2; Hm.checkStore();
    const out = { i, owned: !!v.owned, n: Hm.garageCount(), big, owned2: !!v2.owned, toast: cb.HUD.el.toasts.textContent.slice(0, 200) };
    v2.remove(); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    return out;
  });
  ok('the 25th car parked in the gallery is stored ("25 of 25 bays"); a 26th: the garage is full', s25.owned && s25.n === 25 && /25 of 25 bays/.test(s25.big) && !s25.owned2 && /garage is full \(25 cars\)/.test(s25.toast), s25);
  await cam('gallery', [286, Y + 2.6, -215.5], [238, Y + 0.6, -246]);
  await cam('gallery-front', [262, Y + 1.7, -203], [250, Y + 1.6, -240]);
  await cam('lounge', [274, Y + 1.7, -227], [287, Y + 1.0, -237]);

  // ===== C. Mr. Whitmore =====
  let t = await talkTo('butler');
  ok('Y by Mr. Whitmore: a car brought round, something to eat, the laundry, the driver, the night off, the wages (no party by day)', t.who === 'butler' && ['Bring a car round', 'something to eat', 'laundry', 'driver', 'night off', 'owe the staff'].every(s => t.opts.some(o => o.includes(s))) && !opt(t, /party/), t);
  await say(/owe the staff/);
  const wl = await line();
  const wk7 = await ev(() => window.__cb.HOUSE_STAFF.reduce((s, R) => s + R.wage, 0));
  ok('the wages: $9,200 a week for the seven of them, out of the account', wk7 === 9200 && /\$9,200 a week/.test(wl), { wk7, wl });
  await say(/Bring a car round/, 0.6);
  const sh = await ev(() => { const cb = window.__cb; return { open: !!cb.HUD.shopOpen, items: cb.HUD.shopOpen ? cb.HUD.shopItems.map(i => i.name) : [], talk: !!cb.Dating.talk }; });
  ok('bring a car round: a list of your cars to choose from', sh.open && sh.items.length >= 5 && !sh.talk, sh);
  const br = await ev(() => {
    const cb = window.__cb, it = cb.HUD.shopItems[0], name = it.name;
    cb.HUD.buy(it);
    const v = cb.Vehicles.list.find(o => !o.removed && o.owned && Math.hypot(o.cx - 299.6, o.cz + 176) < 3);
    return { name, v: v ? cb.VTYPES[v.type].name : null, shop: !!cb.HUD.shopOpen, toast: cb.HUD.el.toasts.textContent.slice(0, 160) };
  });
  ok('...it\'s brought out front, by the door', br.v === br.name && /out front/.test(br.toast), br);
  if (br.shop) await ev(() => window.__cb.HUD.closeShop());
  await step(0.2);
  await cam('car-out-front', [306, Y + 1.8, -168], [298, Y + 1.0, -177]);
  // something to eat
  t = await talkTo('butler');
  await say(/something to eat/);
  const ml = await ev(() => { const cb = window.__cb, M = cb.Household.mealAt; return { M: M && { what: M.what, in: Math.round(M.t - cb.Game.time) }, line: cb.Dating.talk && cb.Dating.talk.line }; });
  ok('something to eat: he tells Camille; lunch at the table in a few minutes', ml.M && ml.M.what === 'Lunch' && ml.M.in > 30 && /Camille/.test(ml.line), ml);
  await ev(() => { const cb = window.__cb; cb.Dating.endTalk(); cb.Household.mealAt.t = cb.Game.time + 0.4; });
  await step(1);
  const mtoast = await ev(() => window.__cb.HUD.el.toasts.textContent.slice(0, 120));
  await ev(() => { const cb = window.__cb; cb.Player.place(273, -165.3, Math.PI); cb.CameraRig.yaw = 0; cb.CameraRig.pitch = 0.2; });
  await step(0.4);
  const mp = await prompt();
  await press('KeyE'); await step(3);
  const mt = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, meal: cb.Household.mealAt }; });
  ok('Camille says it\'s on the table; E at your place sits you down to it', /lunch's on the table/.test(mtoast) && /Sit down to lunch/.test(mp) && mt.act === 'Meal' && !mt.meal, { mtoast, mp, mt });
  await hud(false); await shot('lunch'); await hud(true);
  await ev(() => { const cb = window.__cb; if (cb.Acts.cur) cb.Acts.abort(); });
  await step(1.2);
  // the laundry
  const dirt = () => ev(() => { const cb = window.__cb, L = cb.Laundry, r = L.rec(L.keyOf(cb.Save.d.home.outfit)); return r ? +Object.values(r).filter(v => typeof v === 'number').reduce((s, v) => s + v, 0).toFixed(2) : null; });
  await ev(() => window.__cb.Laundry.sweatUp(0.9));
  const d0 = await dirt();
  t = await talkTo('butler');
  await say(/laundry/);
  const d1 = await dirt(), ll = await line();
  ok('see to my laundry: what you\'ve worn is washed and put away', d0 > 0.3 && d1 === 0 && /Rosa/.test(ll), { d0, d1, ll });
  // the driver (none hired today)
  await say(/driver/);
  ok('send for my driver, with none hired: Sterling Protective, in the phone', /Sterling Protective/.test(await line()));
  // the night off: everyone but him goes home; and back in
  await say(/night off/);
  // (the ones out of sight are simply gone; whoever's still in view is on the way out)
  const off = await until(() => { const cb = window.__cb, H = cb.Household, L = H.list.filter(r => r.R.id !== 'butler'); return L.every(r => r.leaving) ? { going: L.length, off: H.S().off > H.clock(), butler: !!H.rec('butler') && !H.rec('butler').leaving } : null; }, 4, 0.5);
  ok('the night off: everyone but Whitmore heads home', off && off.off && off.butler, off);
  await say(/come back in/);
  // (they'd walk out of the door and be back in a while: here, as if they had)
  await ev(() => { const cb = window.__cb; for (const r of cb.Household.list) if (r.leaving) r.p.remove(); });
  const back = await until(() => { const H = window.__cb.Household; return H.list.filter(r => !r.leaving).length === 7 ? H.S().off : null; }, 4, 0.5);
  ok('...and back in: all seven at work again', back === -1, back);
  await ev(() => window.__cb.Dating.endTalk());

  // walking: their legs move (the stride comes from their pace)
  const walk = await ev(() => { const cb = window.__cb, r = cb.Household.rec('house2'); if (!r) return null; const st = r.R.stations[0], far = r.R.stations[2]; r.p.x = st.x; r.p.z = st.z; r.st = far; r.t = 1e6; r.path = cb.Household.route(r.p, [far.x, far.z]); return { x: r.p.x, z: r.p.z }; });
  await step(1.5);
  const walk2 = await ev(() => { const r = window.__cb.Household.rec('house2'); return r ? { gs: +r.p.gs.toFixed(2), amp: +(r.p.anim.amp || 0).toFixed(3), x: r.p.x, z: r.p.z } : null; });
  ok('the staff walk on their legs (no gliding)', walk && walk2 && walk2.gs > 0.8 && Math.hypot(walk2.x - walk.x, walk2.z - walk.z) > 1, { walk, walk2 });
  // ===== D. the women: Rosa's no, Camille's number =====
  const n0 = await ev(() => window.__cb.Dating.people.length);
  t = await talkTo('house1');
  ok('Rosa: her work (the house is spotless, the laundry), the usual things, and no flirting', t.who === 'house1' && opt(t, /spotless/) && opt(t, /laundry/) && opt(t, /Compliment/) && !opt(t, /Flirt/), t);
  await say(/Compliment/);
  const rc = await line();
  ok('a compliment to Rosa gets a polite, professional answer', /kind of you|Go on with you|get back to it/.test(rc), rc);
  await ev(() => { window.__cb.Dating.talk.rap = 95; });
  await say(/number/);
  const rn = await ev(() => { const cb = window.__cb, T = cb.Dating.talk; return { line: T && T.line, n: cb.Dating.people.length, asked: T && T.said.asked }; });
  ok('Rosa keeps work and life apart: a kind no, however well it\'s going', /housekeeper/.test(rn.line) && rn.n === n0 && rn.asked === 2, rn);
  t = await talkTo('chef');
  ok('Camille at the hob: what\'s cooking, make me something, and anything you\'d say to anyone (flirt, her number)', t.who === 'chef' && opt(t, /cooking/) && opt(t, /Make me something/) && opt(t, /Flirt/) && opt(t, /number/), t);
  await hud(false); await shot('talk-chef'); await hud(true);
  await say(/cooking/);
  const ck = await line();
  await ev(() => { window.__cb.Dating.talk.rap = 72; });
  await say(/number/, 1.8);
  const cn = await ev(() => { const cb = window.__cb, c = cb.Dating.people.find(q => q.name === 'Camille'); return c ? { stage: c.stage, years: c.years, rel: c.rel, job: c.job } : null; });
  ok('it goes well: she gives you her number (Camille, 31, your chef)', ck && cn && cn.years === 31 && cn.stage === 'met', { ck, cn });
  await ev(() => window.__cb.Dating.endTalk());

  // ===== E. Kayla: a session with her counts double =====
  await ev(() => { const cb = window.__cb; cb.Save.d.home.lastGym = -1e9; cb.Save.d.skills.strength = 20; cb.Save.d.skills.stamina = 20; });
  t = await talkTo('trainer');
  ok('Kayla in the gym: let\'s train, how am I doing', t.who === 'trainer' && opt(t, /Let's train/) && opt(t, /How am I doing/), t);
  await say(/Let's train/, 1.0);
  const tr0 = await until(() => { const cb = window.__cb; return cb.Acts.cur && cb.Acts.cur.def.name === 'Workout' ? { act: cb.Acts.cur.def.name, boost: !!cb.Household.trainBoost } : null; }, 6, 0.25) || {};
  await step(3);
  await hud(false); await shot('training'); await hud(true);
  const tr1 = await until(() => { const cb = window.__cb; return cb.Acts.cur ? null : { s: +cb.Save.d.skills.strength.toFixed(1), st: +cb.Save.d.skills.stamina.toFixed(1), big: cb.HUD.el.big.textContent }; }, 45, 1);
  ok('the workout with her counts double: strength +10, stamina +8', tr0.act === 'Workout' && tr0.boost && tr1 && tr1.s === 30 && tr1.st === 28 && /with Kayla/.test(tr1.big), { tr0, tr1 });
  await ev(() => { const cb = window.__cb; cb.Time.hour = 14; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });

  // ===== F. Ray: all the cars at once =====
  const ov0 = await ev(() => {
    const cb = window.__cb, H = cb.Save.d.home, cars = H.cars.filter(c => typeof c.bay === 'number' && !c.impound && !c.papers && cb.Homes.cars.get(c.id));
    const a = cars[2], b = cars[3], va = cb.Homes.cars.get(a.id), vb = cb.Homes.cars.get(b.id);
    // worn tyres on one, a dent in the other, both dirty
    const W = cb.Wear.seed(va); W.tr = [0.3, 0.32, 0.28, 0.31]; W.svc = W.odo; cb.Wear.store(va, a);
    vb.health = 520; a.dirt = 0.6; b.mud = 0.4;
    const cls = cb.Wear.cls(va);
    return { a: a.id, b: b.id, tyres: 4 * Math.round(cb.TYRE.price[cls] * 0.75), full: 4 * cb.TYRE.price[cls], cls };
  });
  t = await talkTo('mech');
  ok('Ray in the workshop: go over all my cars, wash them all', t.who === 'mech' && opt(t, /Go over all my cars/) && opt(t, /Wash all my cars/), t);
  await hud(false); await shot('talk-ray'); await hud(true);
  const m0 = await money();
  await say(/Go over all my cars/, 1.8);
  const m1 = await money();
  const ov1 = await ev(([aid, bid]) => { const cb = window.__cb, H = cb.Save.d.home, a = H.cars.find(c => c.id === aid), vb = cb.Homes.cars.get(bid); return { tr: a.wear && a.wear.tr, hp: vb.health, line: cb.Dating.talk && cb.Dating.talk.line }; }, [ov0.a, ov0.b]);
  const said = +((ov1.line || '').match(/\$([\d,]+)/) || [0, '0'])[1].replace(/,/g, '');
  ok('Ray goes over them: new tyres on the worn ones, the dent out, the parts at cost (a quarter off)', ov1.tr && ov1.tr.every(x => x === 1) && ov1.hp >= 999 && m0 - m1 === said && said >= ov0.tyres && said < ov0.full + 2000, { ov1, paid: m0 - m1, said, ov0 });
  const broke = await ev(([aid]) => { const cb = window.__cb, H = cb.Save.d.home, a = H.cars.find(c => c.id === aid), va = cb.Homes.cars.get(aid), W = cb.Wear.seed(va); W.tr = [0.3, 0.3, 0.3, 0.3]; cb.Wear.store(va, a); const m = [cb.Save.d.cash, cb.Save.d.bank]; cb.Save.d.cash = 0; cb.Save.d.bank = 0; window.__m = m; return true; }, [ov0.a]);
  await say(/Go over all my cars/, 1.8);
  const br2 = await ev(([aid]) => { const cb = window.__cb, a = cb.Save.d.home.cars.find(c => c.id === aid), out = { tr: a.wear.tr.slice(), line: cb.Dating.talk && cb.Dating.talk.line, cash: cb.Save.d.cash + cb.Save.d.bank }; cb.Save.d.cash = window.__m[0]; cb.Save.d.bank = window.__m[1]; return out; }, [ov0.a]);
  ok('with nothing in the account, Ray says so and touches nothing', broke && /account says no/.test(br2.line) && br2.tr.every(x => x < 0.5) && br2.cash === 0, br2);
  await say(/Wash all my cars/);
  const wa = await ev(([aid, bid]) => { const H = window.__cb.Save.d.home, a = H.cars.find(c => c.id === aid), b = H.cars.find(c => c.id === bid); return { a: [a.dirt, a.mud], b: [b.dirt, b.mud], line: window.__cb.Dating.talk && window.__cb.Dating.talk.line }; }, [ov0.a, ov0.b]);
  ok('...and washes them all', wa.a.every(x => !x) && wa.b.every(x => !x) && /needed it/.test(wa.line), wa);
  await ev(() => window.__cb.Dating.endTalk());

  // ===== G. the workshop: drive in, at cost =====
  const wk = await ev(() => {
    const cb = window.__cb, g = cb.Garages.list.find(q => q.home), P = cb.Player, H = cb.Save.d.home;
    if (!g) return null;
    const c = H.cars.find(q => typeof q.bay === 'number' && q.bay >= 8 && cb.Homes.cars.get(q.id) && !cb.Homes.cars.get(q.id).isPlayer), v = cb.Homes.cars.get(c.id);
    const h = Math.atan2(-g.W.nx, -g.W.nz), x = g.mouth[0] + g.W.nx * 7, z = g.mouth[1] + g.W.nz * 7;
    for (const o of [...cb.Vehicles.list]) if (o !== v && !o.owned && Math.hypot(o.x - x, o.z - z) < 10) o.remove();
    if (P.vehicle) cb.Game.exitVehicle(true);
    const mo = v.t.mo || 0; v.x = x - Math.sin(h) * mo; v.z = z - Math.cos(h) * mo; v.h = h; v.vx = v.vz = v.w = 0;
    cb.Game.enterVehicle(v);
    v.health = 640; window.__wv = v;
    return { id: g.id, type: v.type, h: +h.toFixed(2), x: +x.toFixed(1), z: +z.toFixed(1) };
  });
  ok('your own workshop is one of the garages', wk && wk.id === 'home', wk);
  const where = () => ev(() => { const cb = window.__cb, v = window.__wv, g = cb.Garages.list.find(q => q.home); return { in: cb.Garages.inside(g, v.cx, v.cz, 0), sp: +v.speed.toFixed(1), d: +Math.hypot(v.cx - g.tt[0], v.cz - g.tt[1]).toFixed(1), s: !!cb.Garages.session }; });
  let w = await where();
  for (let i = 0; i < 60; i++) { await step(0.25, w.sp < 4.5 ? ['KeyW'] : []); w = await where(); if (w.in && w.d < 5.5) break; }
  for (let i = 0; i < 16; i++) { await step(0.2, ['KeyS']); const q = await where(); if (q.s || q.sp < 0.6) break; }
  for (let i = 0; i < 12; i++) { await step(0.25); if (await ev(() => !!window.__cb.Garages.session)) break; }
  let s1 = null;
  for (let i = 0; i < 30; i++) { await step(0.25); s1 = await ev(() => { const cb = window.__cb, S = cb.Garages.session; return S ? { ph: S.ph, home: !!S.g.home, open: +S.g.open.toFixed(2), panel: !document.getElementById('modShop').hidden, head: document.getElementById('modShop').textContent.slice(0, 200) } : null; }); if (s1 && s1.ph === 'menu') break; }
  ok('drive in through Ray\'s door onto the lift: the door comes down, his menu (at cost)', s1 && s1.ph === 'menu' && s1.home && s1.open < 0.02 && s1.panel && /Ray works at cost/.test(s1.head), { w, s1 });
  if (!s1 || s1.ph !== 'menu') { await ev(() => { const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); }); }
  else {
  await step(1.2);
  const camY = await ev(() => +(window.__cb.camera.position.y - window.__cb.EST.y).toFixed(2));
  ok('the camera in the workshop is in the room (above the floor, under the roof)', camY > 0.3 && camY < 5.2, camY);
  await shot('workshop-menu');
  const rows = () => ev(() => window.__cb.Garages.rows().map(r => r.text ? 'TEXT' : { name: r.name, right: r.right }));
  const R0 = await rows();
  const svcWant = await ev(() => { const cb = window.__cb, v = window.__wv; return Math.round(cb.TYRE.svc[cb.Wear.cls(v)] * 0.75); });
  const find = n => R0.find(r => r && r.name && r.name.startsWith(n));
  ok('repairs and the hand wash free; the service a quarter off', find('Repair') && find('Repair').right === 'Free' && find('Hand wash') && find('Hand wash').right === 'Free' && find('Service') && +find('Service').right.replace(/[^\d]/g, '') === svcWant, { R0: R0.slice(0, 6), svcWant });
  // (as in test/garage.mjs: a grid of swatches moves in two directions)
  const pick = async name => {
    const R = await ev(() => { const G = window.__cb.Garages; return { names: G.rows().map(r => r.text ? 'TEXT' : r.name), sel: G.top().sel }; }), i = R.names.indexOf(name);
    if (i < 0) { console.log('no row', name, JSON.stringify(R)); return false; }
    const grid = await ev(() => { const G = window.__cb.Garages, T = G.top(), s = T.t === 'slot' ? G.slot(T.id) : null; return s && s.kind === 'grid' ? (s.cols || 8) : 0; });
    if (grid) { const dy = Math.floor(i / grid) - Math.floor(R.sel / grid), dx = (i % grid) - (R.sel % grid); for (let k = 0; k < Math.abs(dy); k++) await press(dy > 0 ? 'ArrowDown' : 'ArrowUp'); for (let k = 0; k < Math.abs(dx); k++) await press(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); }
    else { const d = i - R.sel; for (let k = 0; k < Math.abs(d); k++) await press(d > 0 ? 'ArrowDown' : 'ArrowUp'); }
    await step(0.3); await press('Enter'); return true;
  };
  const c0 = await money();
  await pick('Repair the bodywork'); await step(0.6);
  const rp = await ev(() => Math.round(window.__wv.health));
  ok('repaired, for nothing', rp >= 999 && (await money()) === c0, { rp, spent: c0 - (await money()) });
  await pick('Paint'); await pick('Colour');
  const c1 = await money(), col = 'Royal Blue';
  await pick(col); await step(0.4);
  const c2 = await money();
  ok('a new colour: $300 here ($400 anywhere else)', c1 - c2 === 300, { col, spent: c1 - c2 });
  await press('Escape'); await press('Escape'); await step(0.3);
  await pick('Drive out');
  const out = await until(() => { const cb = window.__cb; return !cb.Garages.session ? true : null; }, 12, 0.5);
  ok('drive out: the door goes up, the car\'s yours again', out);
  }
  await ev(() => { const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); });
  await step(0.5);

  // ===== H. the laptop in the study =====
  await ev(() => { const cb = window.__cb, O = cb.EST.office; cb.Player.place(O.x, O.z, O.h); cb.CameraRig.yaw = O.h + Math.PI; });
  await step(0.5);
  const lp = await prompt();
  await press('KeyE'); await step(0.5);
  const acc = await ev(() => { const cb = window.__cb; return cb.HUD.shopOpen ? cb.HUD.shopItems.map(i => i.name + ': ' + i.desc) : null; });
  ok('the laptop in the study: your accounts (25 of 25 bays, the household\'s wages)', /Your laptop/.test(lp) && acc && /25 of 25 bays/.test(acc[0]) && /\$9,200 a week/.test(acc[1]), { lp, acc });
  await hud(false); await shot('laptop'); await hud(true);
  await ev(() => window.__cb.HUD.closeShop());

  // ===== I. payday =====
  const pay = await ev(() => {
    const cb = window.__cb, H = cb.Household, S = H.S(), b0 = cb.Money.total();
    S.paidAt = H.clock() - 168.5;
    H.payroll();
    return { paid: Math.round(b0 - cb.Money.total()), left: +(cb.Household.clock() - S.paidAt).toFixed(1), toast: cb.HUD.el.toasts.textContent.slice(0, 120) };
  });
  ok('payday: $9,200 for the week out of the account, the next in seven days', pay.paid === 9200 && pay.left === 0.5 && /wages/.test(pay.toast), pay);

  // ===== J. the evening: a party; she stays the night =====
  await ev(() => { window.__cb.Time.hour = 20; });
  await step(1);
  t = await talkTo('butler');
  ok('in the evening, Whitmore will get the house ready for a party', opt(t, /ready for a party/), t.opts);
  await say(/ready for a party/);
  const pa = await ev(() => !!window.__cb.Homes.party);
  await say(/enough of the party/);
  const pb = await ev(() => !!window.__cb.Homes.party);
  ok('the party: the guests arrive; that\'s enough: he sees them out', pa && !pb, { pa, pb });
  await ev(() => { const cb = window.__cb, c = cb.Dating.people.find(q => q.name === 'Camille'); if (c) c.rel = 55; cb.Dating.endTalk(); });
  t = await talkTo('chef');
  ok('someone you\'ve been seeing, in the evening: "stay for dinner tonight?"', opt(t, /Stay for dinner tonight/), t.opts);
  await ev(() => { window.__cb.Dating.talk.rap = 86; });
  await say(/Stay for dinner tonight/, 1.4);
  const yes = await line();
  const morn = await until(() => { const cb = window.__cb; return !cb.Dating.date && !cb.Dating.talk && cb.Time.hour > 6 && cb.Time.hour < 12 ? { h: +cb.Time.hour.toFixed(2), big: cb.HUD.el.big.textContent, bed: +Math.hypot(cb.Player.x - cb.EST.bed.x, cb.Player.z - cb.EST.bed.z).toFixed(1) } : null; }, 14, 0.5);
  await step(3.2);
  const after = await ev(() => { const cb = window.__cb, c = cb.Dating.people.find(q => q.name === 'Camille'); return { nights: c && c.nights, staff: c && c.staff, toast: cb.HUD.el.toasts.textContent.slice(0, 300), fade: +(document.getElementById('fade').style.opacity || 0) }; });
  ok('she says yes; it fades to black, and it\'s the next morning (a note on the pillow: she\'s gone down to work)', yes && morn && /next morning/.test(morn.big) && morn.bed < 3 && after.nights === 1 && after.staff === 'chef' && /Couldn't be late for work/.test(after.toast) && after.fade < 0.1, { yes, morn, after });
  const back2 = await until(() => { const r = window.__cb.Household.rec('chef'); return r && r.p && !r.p.removed && r.p.tag !== 'date' ? true : null; }, 6, 0.5);
  ok('and she\'s at the hob again', back2);

  // ===== K. late at night: only Whitmore =====
  await ev(() => { window.__cb.Time.hour = 23.5; });
  await step(1.5);
  const nt = await ev(() => window.__cb.Household.list.filter(r => !r.leaving && !r.p.removed).map(r => r.R.id));
  ok('late at night everyone has gone home but Whitmore (on till midnight)', nt.join() === 'butler', nt);
  done();
}
