// ---------- Businesses of your own ----------
// The phone's Business row; the broker's list; buying a restaurant (or café) off it and eating there on the house
// with the staff saying hello; buying one at its own counter; prices (the estimates, and a day at premium against the
// same day at fair); hiring a manager; an upgrade; buying the dealership, the casino, the hotel and the bowling alley;
// the owner's perks (the cars at cost and the desk, in at the casino whatever you wear and chips on the house, the
// room on the house, a lane on the house); trouble: the manager dealing with it, a decision of yours from the phone,
// and one nobody decided; a startup from Cobalt Tower's doors (built, live, burning money, taking off, an offer,
// sold) and another that stalls and is shut down; the weekly report paying into the account; the save, and a reload.
export async function business({ page, ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const phone = () => ev(() => [...document.querySelectorAll('#phScreen .phRow')].map(r => r.textContent + (r.disabled ? ' (off)' : '')));
  const panel = () => ev(() => { const cb = window.__cb, H = cb.HUD; return { open: !!H.shopOpen, title: document.getElementById('shopTitle').textContent, sub: document.getElementById('shopSub').textContent, rows: (H.shopOpen && H.shopItems || []).map(i => ({ id: i.id, name: i.name, desc: i.desc, price: i.price, btn: i.btn ? i.btn.textContent : '', dis: !!(i.btn && i.btn.disabled) })) }; });
  const row = async (re) => { const p = await panel(); const i = p.rows.findIndex(r => re.test(r.name)); if (i >= 0 && i < 9) { await press('Digit' + (i + 1)); await step(0.3); } return i; };
  const money = () => ev(() => Math.round((window.__cb.Save.d.cash + (window.__cb.Save.d.bank || 0)) * 100) / 100);
  const bizOf = (q) => ev((q) => { const cb = window.__cb, B = cb.Biz.S().owned.find(b => b.kind === q || b.key === q || b.name === q); return B ? JSON.parse(JSON.stringify(B)) : null; }, q);
  const closeAll = () => ev(() => { const cb = window.__cb; if (cb.HUD.shopOpen) cb.HUD.closeShop(); if (cb.Dating.ph) cb.Dating.closePhone(); if (cb.Acts.cur) cb.Acts.abort(); });
  const phoneTo = async (re) => { await closeAll(); await press('KeyI'); await step(0.3); const l = await phone(); const i = l.findIndex(r => re.test(r)); if (i >= 0) { await press('Digit' + ((i + 1) % 10)); await step(0.3); } return { l, i }; };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Save.d.story = Math.max(cb.Save.d.story || 0, cb.STORY.length); cb.Missions.refreshGivers();
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.People.off = true; cb.Events.cool = 1e9;
    cb.Save.d.cash = 20000; cb.Save.d.bank = 45000000; cb.Save.d.biz = null; cb.Biz.quiet = true;
    // (the household's wages would come out of the same account on the same days: not in this test)
    cb.Household.S().paidAt = 1e12;
    // (what the game says, for the checks)
    window.__toasts = []; window.__bigs = []; window.__barks = [];
    const t = cb.HUD.toast, b = cb.HUD.big, k = cb.Brain.bark;
    cb.HUD.toast = function (m) { window.__toasts.push(String(m)); return t.apply(this, arguments); };
    cb.HUD.big = function (a, s) { window.__bigs.push(a + ' | ' + (s || '')); return b.apply(this, arguments); };
    cb.Brain.bark = function (p, text) { window.__barks.push(String(text)); return k.apply(this, arguments); };
  });
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(2);
  // ===== A. the phone =====
  await press('KeyI'); await step(0.3);
  const l0 = await phone();
  const bi = l0.findIndex(r => /Business/.test(r));
  ok('the phone: a Business row under your contacts', bi >= 0 && /start a company/.test(l0[bi]), l0);
  await press('Digit' + ((bi + 1) % 10)); await step(0.3);
  const l1 = await phone();
  ok('Business: for sale, and start a company', l1.some(r => /For sale/.test(r)) && l1.some(r => /Start a company/.test(r)), l1);
  await shot('phone');
  // ===== B. the broker's list =====
  const fi = l1.findIndex(r => /For sale/.test(r));
  await press('Digit' + ((fi + 1) % 10)); await step(0.4);
  const p1 = await panel();
  const lst = await ev(() => window.__cb.Biz.S().list.items.map(L => ({ key: L.key, name: L.name, sub: L.sub, sign: L.sign, w: L.w, district: L.district, ask: L.ask, rev: Math.round(L.rev), profit: Math.round(L.profit), q: L.q, staff: L.staff })));
  ok('the broker: places for sale, with what they take and clear in a week, and what they ask', p1.open && /Harbor & Main/.test(p1.title) && lst.length >= 4 && lst.every(L => L.ask > 30000 && L.profit > 0 && L.rev > L.profit && L.ask > L.profit * 15) && p1.rows.some(r => /The big ones/.test(r.name)), { rows: p1.rows.map(r => `${r.name} | ${r.btn}`), lst });
  await shot('broker');
  // ===== C. buy a restaurant (or a café) off the list =====
  const T = lst.find(L => L.sub === 'restaurant') || lst.find(L => L.sub === 'cafe') || lst[0];
  const m0 = await money();
  const ri = p1.rows.findIndex(r => r.name === T.name);
  await press('Digit' + (ri + 1)); await step(0.5);
  const b1 = await bizOf(T.key);
  const p2 = await panel();
  const paid1 = m0 - await money();
  ok(`buy ${T.name} (${T.sign}, ${T.district}): the asking price paid, it's yours, and its books open`, b1 && paid1 === T.ask && p2.open && p2.title === T.name && p2.rows.some(r => /^Menu prices/.test(r.name)), { b1: b1 && { name: b1.name, sub: b1.sub, paid: b1.paid, rep: b1.rep }, paid1, rows: p2.rows.map(r => r.name), sub: p2.sub });
  await shot('manage');
  // eat there: the staff know you, and it's on the house
  await closeAll();
  const sh = await ev((key) => { const cb = window.__cb, B = cb.Biz.S().owned.find(b => b.key === key), s = cb.Biz.shopOf(B); return s && { id: s.id, x: s.inn.x, z: s.inn.z, face: s.face, open: cb.Shops.open(s) }; }, T.key);
  await tp(sh.x, sh.z, sh.face);
  await step(2.5);
  const spot = await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); if (!rec) return null; const sp = rec.spots.find(s => /^(Order|Coffee)/.test(typeof s.text === 'function' ? s.text() : s.text)); return sp && { x: sp.x, z: sp.z, text: sp.text }; }, sh.id);
  if (spot) await ev(([x, z]) => { window.__cb.Player.place(x, z, 0); window.__cb.Player.health = 60; }, [spot.x, spot.z]);
  await step(1.5);
  const pr1 = await prompt();
  const greet = await ev(() => ({ barks: window.__barks.slice(-5), here: window.__cb.Biz.here && window.__cb.Biz.here.name }));
  ok('in your own place: the staff say hello ("boss"), and the counter says it\'s on the house', sh.open && spot && /is yours/.test(pr1) && /on the house/.test(pr1) && greet.barks.some(t => /boss/i.test(t)) && greet.here === T.name, { sh, spot, pr1, greet });
  const m1 = await money();
  await press('KeyE'); await step(0.4);
  const p3 = await panel();
  await shot('counter');
  await press('Digit1'); await step(1.6);
  const a1 = await ev(() => { const cb = window.__cb, A = cb.Acts.cur; return { act: A ? A.def.name : null, st: cb.Player.state }; });
  const paid2 = m1 - await money();
  ok('E at your own counter: order on the house (nothing paid) and sit down to it', p3.open && /on the house/.test(p3.rows[0] && p3.rows[0].name) && p3.rows.some(r => /Run the place/.test(r.name)) && paid2 === 0 && a1.act === 'Meal', { rows: p3.rows.map(r => r.name), paid2, a1 });
  await step(1.2); await shot('eat-free');
  await closeAll(); await step(0.5);
  // ===== D. prices =====
  await ev((key) => { const cb = window.__cb; cb.Biz.manage(cb.Biz.S().owned.find(b => b.key === key)); }, T.key);
  await step(0.2);
  await row(/^Menu prices/);
  const pp = await panel();
  const num = (s, re) => +((s.match(re) || [0, '0'])[1].replace(/,/g, ''));
  const est = pp.rows.filter(r => /^(Cheap|Low|Fair|High|Premium)/.test(r.name)).map(r => ({ name: r.name, cust: num(r.desc, /About ([\d,]+)/), rev: num(r.desc, /takings \$([\d,]+)/), btn: r.btn }));
  ok('prices: five steps; the dearer it is, the fewer come in, and the takings move', est.length === 5 && est[0].cust > est[2].cust && est[2].cust > est[4].cust && est[0].rev !== est[4].rev && est[2].btn === 'Now', est);
  await shot('prices');
  // (the same day, three times over: at fair, at premium, at cheap)
  const acc = await ev((key) => {
    const cb = window.__cb, Biz = cb.Biz, S = Biz.S(), B = S.owned.find(b => b.key === key);
    const keep = { day: cb.Save.d.day, hour: cb.Time.hour, at: S.at, next: S.next, rep: B.rep, luck: B.luck, wk: JSON.stringify(B.wk) };
    const day = (step) => { cb.Save.d.day = keep.day; cb.Time.hour = keep.hour; S.at = Biz.now(); B.rep = keep.rep; B.luck = 1; B.wk = Biz.ledger(); B.step = step; cb.Time.addHours(24); Biz.run(S, Biz.now()); return { cust: Math.round(B.wk.cust), rev: Math.round(B.wk.rev), profit: Math.round(Biz.soFar(B)), rep: +B.rep.toFixed(3), target: +Biz.repTarget(B, Biz.week(B)).toFixed(2) }; };
    const fair = day(2), prem = day(4), cheap = day(0);
    cb.Save.d.day = keep.day; cb.Time.hour = keep.hour; S.at = keep.at; S.next = keep.next; B.rep = keep.rep; B.luck = keep.luck; B.wk = JSON.parse(keep.wk); B.step = 2;
    return { fair, prem, cheap, w: B.w, district: B.district };
  }, T.key);
  ok('a day at premium against the same day at fair: fewer customers, different takings, and the name slipping; cheap: more customers', acc.prem.cust < acc.fair.cust && acc.cheap.cust > acc.fair.cust && acc.prem.rev !== acc.fair.rev && acc.prem.target < acc.fair.target, acc);
  await press('Digit5'); await step(0.3);
  const st4 = await ev((key) => window.__cb.Biz.S().owned.find(b => b.key === key).step, T.key);
  await press('Digit3'); await step(0.3);
  const st2 = await ev((key) => window.__cb.Biz.S().owned.find(b => b.key === key).step, T.key);
  ok('and set from the panel (premium, then back to fair)', st4 === 4 && st2 === 2, { st4, st2 });
  await row(/Back/);
  // ===== E. a manager =====
  await row(/Hire a manager/);
  const pm = await panel();
  ok('hire a manager: three to choose from, with their pay and how good they are', pm.rows.filter(r => r.id === 'hire').length === 3 && pm.rows.every(r => r.id !== 'hire' || /a week/.test(r.desc)), pm.rows.map(r => `${r.name} | ${r.desc}`));
  await press('Digit3'); await step(0.3);
  const mg = await ev((key) => { const cb = window.__cb, B = cb.Biz.S().owned.find(b => b.key === key); return { mgr: B.mgr, W: cb.Biz.week(B).mgr, rows: cb.HUD.shopItems.map(i => i.name) }; }, T.key);
  ok('hired: their pay on the books every week', mg.mgr && mg.W === mg.mgr.wage && mg.rows.some(n => /^Manager: /.test(n)), mg);
  // ===== F. an upgrade =====
  await row(/^Upgrades/);
  const pu = await panel();
  const ui = pu.rows.findIndex(r => /A refit/.test(r.name));
  const u0 = await ev((key) => { const cb = window.__cb, B = cb.Biz.S().owned.find(b => b.key === key); return { cust: cb.Biz.week(B, { luck: false }).cust, target: cb.Biz.repTarget(B, cb.Biz.week(B)) }; }, T.key);
  const mu = await money();
  await press('Digit' + (ui + 1)); await step(0.3);
  const u1 = await ev((key) => { const cb = window.__cb, B = cb.Biz.S().owned.find(b => b.key === key); return { ups: B.ups, cust: cb.Biz.week(B, { luck: false }).cust, target: cb.Biz.repTarget(B, cb.Biz.week(B)), btn: cb.HUD.shopItems.find(i => /A refit/.test(i.name)).btn.textContent }; }, T.key);
  const paidU = mu - await money();
  ok('an upgrade (a refit): paid for, done, more customers, and the name heading up', ui >= 0 && u1.ups.refit && paidU === pu.rows[ui].price && u1.cust > u0.cust && u1.target > u0.target && u1.btn === 'Done', { price: pu.rows[ui] && pu.rows[ui].price, paidU, u0, u1 });
  await shot('upgrades');
  // ===== G1. trouble, with a manager: they deal with it =====
  const e1 = await ev((key) => { const cb = window.__cb, B = cb.Biz.S().owned.find(b => b.key === key); cb.Biz.fire(B, 'review'); return { ev: B.ev && B.ev.id, mgrAt: B.ev && B.ev.mgrAt, t: window.__toasts.slice(-1)[0] }; }, T.key);
  await ev(() => { window.__cb.HUD.closeShop(); window.__cb.Time.addHours(4); });
  await step(1.2);
  const e2 = await ev((key) => { const B = window.__cb.Biz.S().owned.find(b => b.key === key); return { ev: B.ev, log: B.log.slice(0, 2).map(l => l.t), mgr: B.mgr.name }; }, T.key);
  ok('trouble with a manager in charge: they deal with it themselves within a few hours', e1.ev === 'review' && e1.mgrAt && /is dealing with it/.test(e1.t) && !e2.ev && e2.log[0].includes(e2.mgr), { e1, e2 });
  // ===== C2. another, bought at its own counter =====
  await ev(() => { window.__cb.Time.hour = 13; });
  const T2 = await ev((key) => { const cb = window.__cb, L = cb.Biz.list().find(L => L.key !== key && (L.sub === 'cafe' || L.sub === 'restaurant') && cb.Shops.open(cb.Shops.list[L.sid])); return L ? { key: L.key, name: L.name, sid: L.sid, ask: L.ask } : null; }, T.key);
  if (T2) {
    const s2 = await ev((sid) => { const s = window.__cb.Shops.list[sid]; return { x: s.inn.x, z: s.inn.z, face: s.face }; }, T2.sid);
    await tp(s2.x, s2.z, s2.face); await step(2.5);
    const sp2 = await ev((id) => { const rec = window.__cb.Interiors.built.get(id); if (!rec) return null; const sp = rec.spots.find(s => /^(Order|Coffee)/.test(typeof s.text === 'function' ? s.text() : s.text)); return sp && { x: sp.x, z: sp.z }; }, T2.sid);
    if (sp2) await ev(([x, z]) => window.__cb.Player.place(x, z, 0), [sp2.x, sp2.z]);
    await step(0.6);
    const pr2 = await prompt();
    await press('KeyE'); await step(0.4);
    const pl = await panel();
    const m2 = await money();
    const bi2 = pl.rows.findIndex(r => /^Buy /.test(r.name));
    if (bi2 >= 0) { await press('Digit' + (bi2 + 1)); await step(0.4); }
    const got2 = await bizOf(T2.key);
    ok('a place on the list, at its own counter: "for sale", and buy it there', /for sale/.test(pr2) && pl.rows[0] && /^(Order|Coffee)/.test(pl.rows[0].name) && got2 && m2 - await money() === T2.ask, { T2, pr2, rows: pl.rows.map(r => `${r.name} | ${r.btn}`) });
    await closeAll();
  } else ok('a place on the list, at its own counter: "for sale", and buy it there', false, 'no second café or restaurant open on the list');
  // ===== H. the big ones =====
  await ev(() => { window.__cb.Save.d.home.outfit = 0; });
  const dressed0 = await ev(() => window.__cb.Casino.dressed());
  for (const [k, re] of [['dealer', /^Larkspur/], ['casino', /^The Gilded Tide/], ['hotel', /^The Coral Crown/], ['bowling', /^Orbit Bowl/], ['cinema', /^The Meridian/]]) {
    await closeAll();
    await ev(() => window.__cb.Biz.broker('big'));
    await step(0.2);
    const pb = await panel();
    if (k === 'dealer') await shot('broker-big');
    const i = pb.rows.findIndex(r => re.test(r.name));
    const mb = await money();
    if (i >= 0) { await press('Digit' + (i + 1)); await step(0.4); }
    const got = await bizOf(k);
    const pg = await panel();
    ok(`buy ${pb.rows[i] ? pb.rows[i].name : k}: ${pb.rows[i] ? '$' + pb.rows[i].price.toLocaleString('en-US') : ''}, and its books`, got && mb - await money() === pb.rows[i].price && pg.title === got.name, { row: pb.rows[i], got: got && { name: got.name, rep: got.rep }, sub: pg.sub });
  }
  // ===== I. the owner's perks =====
  const dp = await ev(() => { const cb = window.__cb; return { price: cb.Dealer.price('orafo'), list: cb.DEALER.prices.orafo, vireo: cb.Dealer.price('sports'), vlist: cb.DEALER.prices.sports }; });
  ok('Larkspur is yours: the cars at cost', dp.price < dp.list && dp.price === Math.round(dp.list * 0.885 / 50) * 50 && dp.vireo < dp.vlist, dp);
  await closeAll();
  await ev(() => { const cb = window.__cb; cb.Time.hour = 11; });
  await tp(1427.2, 283.9 + 1.3, Math.PI);
  await step(1.6);
  const pd = await prompt();
  await press('KeyE'); await step(0.4);
  const pdl = await panel();
  ok('at Larkspur\'s desk: E, your desk, and its books', /Your desk: run Larkspur/.test(pd) && pdl.open && /Larkspur/.test(pdl.title) && pdl.rows.some(r => /^Sticker prices/.test(r.name)), { pd, title: pdl.title, rows: pdl.rows.map(r => r.name) });
  await shot('dealer-desk');
  await closeAll();
  const c0 = await ev(() => { const cb = window.__cb; return { chips: cb.Save.d.chips || 0, dressed: cb.Casino.dressed(), outfit: cb.Save.d.home.outfit }; });
  const inn = await ev(() => window.__cb.RES.inn);
  await tp(inn.x, inn.z - 3, inn.h);
  await step(1.6);
  const c1 = await ev(() => { const cb = window.__cb; return { chips: cb.Save.d.chips || 0, inside: cb.Casino.inside(), t: window.__toasts.filter(t => /chips, on the house/.test(t)).length }; });
  await step(1.2);
  const c2 = await ev(() => window.__cb.Save.d.chips || 0);
  ok('the Gilded Tide is yours: in whatever you\'re wearing, and chips on the house (once a day)', !dressed0 && c0.dressed && c1.inside && c1.chips - c0.chips === 1000 && c2 === c1.chips && c1.t === 1, { dressed0, c0, c1, c2 });
  const D = await ev(() => window.__cb.HT.places.desk);
  await tp(D.x, D.z, D.h); await step(0.8);
  const ph = await prompt();
  const mh = await money();
  await press('KeyE'); await step(0.4);
  const phd = await panel();
  await shot('hotel-desk');
  const ki = phd.rows.findIndex(r => r.id === 'ht1');
  if (ki >= 0) { await press('Digit' + (ki + 1)); await step(0.4); }
  const h1 = await ev(() => { const H = window.__cb.Hotel; return H.stay ? { room: H.stay.room, bill: H.stay.bill.length } : null; });
  await press('KeyE'); await step(0.4);
  const phd2 = await panel();
  const co = phd2.rows.findIndex(r => r.id === 'ht2');
  if (co >= 0) { await press('Digit' + (co + 1)); await step(0.4); }
  const h2 = await ev(() => !!window.__cb.Hotel.stay);
  ok('the Coral Crown is yours: the room on the house, in and out, nothing paid', /your room's on the house/.test(ph) && ki >= 0 && phd.rows[ki].btn === 'On the house' && phd.rows.some(r => /Run The Coral Crown/.test(r.name)) && h1 && co >= 0 && phd2.rows[co].price === 0 && !h2 && mh === await money(), { ph, rows: phd.rows.map(r => `${r.name} | ${r.btn}`), h1, rows2: phd2.rows.map(r => `${r.name} | ${r.btn}`), h2 });
  await closeAll();
  const BWd = await ev(() => window.__cb.BW.places.desk);
  await ev(() => { window.__cb.Time.hour = 15; });
  await tp(BWd.x, BWd.z, BWd.h || 0); await step(0.8);
  const pbw = await prompt();
  await press('KeyE'); await step(0.4);
  const pbd = await panel();
  ok('Orbit Bowl is yours: a lane on the house at the desk, and a way into its books', /a lane on the house/.test(pbw) && pbd.open && pbd.rows.some(r => r.id === 'bw1' && r.btn === 'On the house') && pbd.rows.some(r => /Run Orbit Bowl/.test(r.name)), { pbw, rows: pbd.rows.map(r => `${r.name} | ${r.btn}`) });
  await closeAll();
  const CNb = await ev(() => window.__cb.CN.places.booth);
  await tp(CNb.x, CNb.z, CNb.h); await step(0.8);
  const pcn = await prompt();
  const mc = await money();
  await press('KeyE'); await step(0.4);
  const pcd = await panel();
  if (pcd.rows[0] && pcd.rows[0].btn === 'On the house') { await press('Digit1'); await step(0.3); }
  const tk0 = await ev(() => { const T = window.__cb.Cinema.ticket; return T ? { title: T.title, seat: T.seat } : null; });
  ok('the Meridian is yours: a ticket on the house at the box office', /box office: on the house/.test(pcn) && pcd.rows.some(r => /Run The Meridian/.test(r.name)) && tk0 && mc === await money(), { pcn, rows: pcd.rows.map(r => `${r.name} | ${r.btn}`), tk0 });
  await closeAll();
  // ===== trouble comes on its own, now and then; and with nobody in charge and no visits, a place slips =====
  const rnd = await ev(() => {
    const cb = window.__cb, Biz = cb.Biz, S = Biz.S(), keep = cb.BIZ.evRate;
    for (const B of S.owned) { B.ev = null; B.since = Math.min(B.since, Biz.now() - 20); }
    Biz.quiet = false; cb.BIZ.evRate = 60; S.evAt = -1e9;
    cb.Time.addHours(3); Biz.run(S, Biz.now());
    const got = S.owned.filter(B => B.ev).map(B => `${B.name}: ${B.ev.id}`);
    for (const B of S.owned) B.ev = null;
    cb.BIZ.evRate = keep; Biz.quiet = true;
    const D = Biz.ofKind('dealer'), here = Biz.week(D, { luck: false }).cust;
    D.visit = Biz.now() - 200; D.since = Biz.now() - 300;
    const away = Biz.away(D), gone = Biz.week(D, { luck: false }).cust;
    D.visit = Biz.now();
    return { got, away, ratio: +(gone / here).toFixed(3) };
  });
  ok('trouble turns up on its own now and then (one at a time); a place nobody runs and you never visit slips 6%', rnd.got.length === 1 && rnd.away && rnd.ratio === 0.94, rnd);
  // ===== G2. trouble with nobody in charge: it waits for you, in the phone =====
  await ev(() => { const cb = window.__cb; cb.Biz.fire(cb.Biz.ofKind('dealer'), 'inspect'); });
  const t2 = await ev(() => window.__toasts.slice(-1)[0]);
  await press('KeyI'); await step(0.3);
  const l2 = await phone();
  const bi3 = l2.findIndex(r => /businesses/.test(r));
  await press('Digit' + ((bi3 + 1) % 10)); await step(0.3);
  const l3 = await phone();
  await shot('phone-event');
  const ei = l3.findIndex(r => /safety inspection/.test(r));
  await press('Digit' + ((ei + 1) % 10)); await step(0.4);
  const pe = await panel();
  await shot('event');
  const md = await money();
  await press('Digit1'); await step(0.3);
  const de = await ev(() => { const B = window.__cb.Biz.ofKind('dealer'); return { ev: B.ev, shut: B.shut, log: B.log[0] && B.log[0].t }; });
  const paidE = md - await money();
  ok('trouble with nobody in charge: "it needs you", in the phone, and its choices', /It needs you/.test(t2) && /needs you/.test(l2[bi3] || '') && ei >= 0 && pe.open && /safety inspection/i.test(pe.sub) && pe.rows.length >= 4, { t2, l2: l2[bi3], l3, sub: pe.sub, rows: pe.rows.map(r => `${r.name} | ${r.btn}`) });
  ok('decided: shut for the day and put right (paid), and passed', !de.ev && de.shut && /passed/.test(de.log) && paidE === pe.rows[0].price && paidE > 0, { de, paidE });
  await closeAll();
  // and one nobody decides: it decides itself
  await ev(() => { const cb = window.__cb; cb.Biz.fire(cb.Biz.ofKind('hotel'), 'robbery'); cb.Time.addHours(25); });
  await step(1.2);
  const hr = await ev(() => { const B = window.__cb.Biz.ofKind('hotel'); return { ev: B.ev, log: B.log[0] && B.log[0].t, other: Math.round(B.wk.other) }; });
  ok('a robbery nobody dealt with: a day later it decides itself (written off)', !hr.ev && /Nobody decided/.test(hr.log) && /Written off/.test(hr.log), hr);
  // ===== J. a startup, from Cobalt Tower's doors =====
  const O = await ev(() => window.__cb.Biz.office());
  await ev(() => { window.__cb.Time.hour = 12; });
  await tp(O.x, O.z, Math.PI);
  await step(1.2);
  const po0 = await prompt();
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; cb.CameraRig.yaw = 0; cb.CameraRig.pitch = 0.12; });
  await step(0.3);
  await shot('tower');
  await press('KeyE'); await step(0.4);
  const po = await panel();
  ok('Cobalt Tower: E at the doors: rent an office, pick an idea', /rent an office/.test(po0) && /Cobalt Tower/.test(po.title) && po.rows.filter(r => /^(Bayrunner|Kelp & Kin|Ledgerlight|Low Tide Coffee|Gullwing Games)/.test(r.name)).length === 5, { po0, rows: po.rows.map(r => `${r.name} | ${r.btn}`) });
  await shot('office');
  const si = po.rows.findIndex(r => /^Bayrunner/.test(r.name));
  const ms = await money();
  await press('Digit' + (si + 1)); await step(0.4);
  const su0 = await ev(() => { const B = window.__cb.Biz.mySU()[0]; return B && { name: B.name, su: JSON.parse(JSON.stringify(B.su)), suite: B.suite }; });
  const ps = await panel();
  ok('start Bayrunner: the start-up money in its account, two weeks to build it', su0 && su0.su.stage === 'build' && su0.su.cash === 250000 && ms - await money() === 250000 && ps.title === 'Bayrunner' && ps.rows.some(r => /^The team/.test(r.name)), { su0, rows: ps.rows.map(r => r.name), sub: ps.sub });
  await shot('startup');
  // the levers: a big team and heavy marketing (faster growth, more burn)
  const g0 = await ev(() => { const cb = window.__cb, B = cb.Biz.mySU()[0]; return { g: cb.Biz.suG(B), burn: -cb.Biz.suWeek(B).profit }; });
  await row(/^The team/); await press('Digit3'); await step(0.3); await row(/Back/);
  await row(/^Marketing/); await press('Digit3'); await step(0.3); await row(/Back/);
  const g1 = await ev(() => { const cb = window.__cb, B = cb.Biz.mySU()[0]; return { g: cb.Biz.suG(B), burn: -cb.Biz.suWeek(B).profit, team: B.su.team, mkt: B.su.mkt }; });
  ok('a big team and heavy marketing: faster growth, and it burns more', g1.team === 2 && g1.mkt === 2 && g1.g > g0.g && g1.burn > g0.burn, { g0, g1 });
  await closeAll();
  // ===== K. the weekly report: Monday at nine =====
  const rp = await ev(() => {
    const cb = window.__cb, Biz = cb.Biz, S = Biz.S();
    const m0 = cb.Save.d.bank + cb.Save.d.cash, n = S.owned.length;
    cb.Time.addHours(S.next - Biz.now() + 0.25);
    Biz.run(S, Biz.now());
    const L = S.last, puts = L ? L.rows.reduce((a, r) => a + (r.put || 0), 0) : 0;
    return { n, total: L && Math.round(L.total), puts, delta: Math.round(cb.Save.d.bank + cb.Save.d.cash - m0), day: L && L.day, rows: L && L.rows.map(r => ({ name: r.name, profit: Math.round(r.profit), rev: Math.round(r.rev), cust: Math.round(r.cust), note: r.note })), next: +(S.next - Biz.now()).toFixed(2), su: Math.round(Biz.mySU()[0].su.cash), big: window.__bigs.slice(-1)[0] };
  });
  ok('Monday at nine: the weekly report, every business in it, the profit paid into your account', rp.day === 'Monday' && rp.rows.length === rp.n && Math.abs(rp.delta - (rp.total - rp.puts)) <= 1 && rp.total !== 0 && rp.next > 167 && /The weekly report/.test(rp.big), rp);
  ok('the startup paid its own way out of its account (and burned some)', rp.su < 250000 && rp.su > 100000, rp.su);
  await step(0.6);
  await shot('report');
  await phoneTo(/businesses/);
  const l4 = await phone();
  const wi = l4.findIndex(r => /last weekly report/.test(r));
  await press('Digit' + ((wi + 1) % 10)); await step(0.4);
  const pw = await panel();
  ok('the report in the phone: each place, what it took and what it made', wi >= 0 && pw.open && /weekly report/.test(pw.title) && pw.rows.length === Math.min(9, rp.rows.length) && pw.rows.every(r => /takings \$/.test(r.desc)), { l4, title: pw.title, rows: pw.rows.map(r => `${r.name} | ${r.desc}`) });
  await shot('report-panel');
  await closeAll();
  // ===== J2. the startup: live, burning, taking off, an offer, sold =====
  const live = await ev(() => {
    const cb = window.__cb, Biz = cb.Biz, S = Biz.S(), B = Biz.mySU()[0], m0 = cb.Save.d.bank + cb.Save.d.cash;
    const days = [];
    for (let d = 0; d < 21; d++) { cb.Time.addHours(24); Biz.run(S, Biz.now()); days.push({ st: B.su.stage, size: Math.round(B.su.size), cash: Math.round(B.su.cash), put: Math.round(B.su.put) }); }
    return { days: days.filter((x, i) => i % 3 === 2), put: Math.round(B.su.put), m: Math.round(cb.Save.d.bank + cb.Save.d.cash - m0), stage: B.su.stage, size: B.su.size, seed: cb.BIZ_IDEAS.delivery.seed };
  });
  ok('three weeks on, Bayrunner is live and growing (and spending its own account)', live.stage !== 'build' && live.size > live.seed && live.days[live.days.length - 1].cash < 250000, live);
  // its account runs dry: the week's shortfall comes out of yours
  const dry = await ev(() => {
    const cb = window.__cb, Biz = cb.Biz, S = Biz.S(), B = Biz.mySU()[0], U = B.su, put0 = U.put;
    U.cash = 5000;
    const m0 = cb.Save.d.bank + cb.Save.d.cash;
    cb.Time.addHours(S.next - Biz.now() + 0.25); Biz.run(S, Biz.now());
    const row = S.last.rows.find(r => r.name === B.name), rest = S.last.total;
    return { cash: U.cash, put: U.put - put0, rowPut: row && row.put, note: row && row.note, mine: Math.round(cb.Save.d.bank + cb.Save.d.cash - m0 - rest) };
  });
  ok('when its account runs dry, the week\'s shortfall comes out of yours', dry.cash === 0 && dry.put > 0 && Math.abs(dry.rowPut - dry.put) < 1 && Math.abs(dry.mine + dry.put) <= 1 && /you put in/.test(dry.note), dry);
  // put money in from its panel
  await ev(() => { const cb = window.__cb; cb.Biz.manage(cb.Biz.mySU()[0], 'money'); });
  await step(0.2);
  const pmn = await panel();
  const c50 = await ev(() => window.__cb.Biz.mySU()[0].su.cash);
  const mp = await money();
  await row(/^Put in \$50,000/);
  const c51 = await ev(() => window.__cb.Biz.mySU()[0].su.cash);
  ok('Money ▸ put in $50,000: out of your account, into the company\'s', pmn.rows.some(r => /^Put in \$250,000/.test(r.name)) && pmn.rows.some(r => /^Pay yourself/.test(r.name)) && c51 - c50 === 50000 && mp - await money() === 50000, { rows: pmn.rows.map(r => `${r.name} | ${r.btn}`), c50, c51 });
  await closeAll();
  const tk = await ev(() => { const cb = window.__cb, Biz = cb.Biz, S = Biz.S(), B = Biz.mySU()[0], I = cb.BIZ_IDEAS.delivery; B.su.size = I.big * 0.99; B.su.mom = 0.2; cb.Time.addHours(12); Biz.run(S, Biz.now()); return { stage: B.su.stage, size: Math.round(B.su.size), big: window.__bigs.slice(-1)[0], val: Math.round(Biz.suVal(B)) }; });
  ok('and it takes off', tk.stage === 'takeoff' && /taking off/.test(tk.big), tk);
  await ev(() => { const cb = window.__cb, B = cb.Biz.mySU()[0]; if (B.ev) B.ev = null; cb.Biz.fire(B, 'acquire'); });
  await phoneTo(/businesses/);
  const l5 = await phone();
  const ai = l5.findIndex(r => /offer for the company/.test(r));
  await press('Digit' + ((ai + 1) % 10)); await step(0.4);
  const pa = await panel();
  await shot('offer');
  const offer = await ev(() => { const B = window.__cb.Biz.mySU()[0]; return B && B.ev ? { amt: B.ev.amt, who: B.ev.who, stake: B.su.stake, put: B.su.put } : null; });
  const ma = await money();
  await press('Digit1'); await step(0.4);
  const sold = await ev(() => ({ n: window.__cb.Biz.mySU().length, big: window.__bigs.slice(-1)[0] }));
  const gotA = (await money()) - ma;
  ok('an offer for the company (in the phone): sell, and your share into the account', ai >= 0 && offer && /Sell/.test(pa.rows[0] && pa.rows[0].name) && sold.n === 0 && Math.abs(gotA - Math.round(offer.amt * offer.stake)) <= 1 && offer.amt > offer.put, { l5: l5[ai], offer, gotA, sold });
  await closeAll();
  // ===== J3. another that stalls, and is shut down =====
  await ev(() => window.__cb.Biz.officePanel()); await step(0.2);
  await row(/^Kelp & Kin/);
  const kk = await ev(() => { const cb = window.__cb, Biz = cb.Biz, S = Biz.S(), B = Biz.mySU().find(b => b.su.idea === 'fashion'); if (!B) return null; const U = B.su; U.stage = 'live'; U.live = Biz.now() - 1; U.size = 30; U.weeks = U.build + 6; U.hist = [-0.05, -0.04, -0.03]; U.mom = -0.2; cb.Time.addHours(S.next - Biz.now() + 0.25); Biz.run(S, Biz.now()); return { ev: B.ev && B.ev.id, cash: Math.round(U.cash), stake: U.stake }; });
  await ev(() => { const cb = window.__cb, B = cb.Biz.mySU().find(b => b.su.idea === 'fashion'); if (B) cb.Biz.manage(B, 'ev'); });
  await step(0.3);
  const pk = await panel();
  const sdi = pk.rows.findIndex(r => /Shut it down/.test(r.name));
  const mk = await money();
  if (sdi >= 0) { await press('Digit' + (sdi + 1)); await step(0.4); }
  const gone = await ev(() => window.__cb.Biz.mySU().length);
  ok('a startup that stalls: "it isn\'t catching on", and shut down (what\'s left in its account back to you)', kk && kk.ev === 'struggle' && sdi >= 0 && gone === 0 && Math.abs((await money()) - mk - Math.round(Math.max(0, kk.cash) * kk.stake)) <= 1, { kk, rows: pk.rows.map(r => r.name), gone });
  await closeAll();
  // ===== selling one =====
  await ev(() => { const cb = window.__cb, B = cb.Biz.S().owned.find(b => b.name === 'Orbit Bowl'); cb.Biz.manage(B, 'sell'); });
  await step(0.2);
  const psl = await panel();
  const msl = await money();
  const sv = await ev(() => { const cb = window.__cb, B = cb.Biz.S().owned.find(b => b.name === 'Orbit Bowl'); return Math.round(cb.BIZ && cb.Biz.value(B)); });
  await row(/^Sell Orbit Bowl/);
  const sold2 = await ev(() => !window.__cb.Biz.owns('bowling'));
  const gotS = (await money()) - msl;
  ok('sell one (Orbit Bowl): the broker\'s buyer pays what it\'s worth now, less 6%', sold2 && gotS > sv * 0.8 && gotS < sv * 1.05 && psl.rows[0] && gotS === +psl.rows[0].btn.replace(/[$,]/g, ''), { btn: psl.rows[0] && psl.rows[0].btn, desc: psl.rows[0] && psl.rows[0].desc, sv, gotS });
  await closeAll();
  // ===== the map =====
  const bl = await ev(() => window.__cb.Missions.blips().filter(b => /\(yours\)|For sale/.test(b.name || '')).map(b => b.name));
  ok('on the map: yours (a gold star each), and the places for sale', bl.filter(n => /\(yours\)/.test(n)).length >= 6 && bl.some(n => /^For sale/.test(n)), bl);
  // ===== L. saved, and a reload =====
  const before = await ev(() => {
    const cb = window.__cb; cb.Save.write();
    const d = JSON.parse(localStorage.getItem('cobaltbay.save.v1')), O = d.biz.owned;
    return { n: O.length, names: O.map(B => B.name).sort(), kinds: O.map(B => B.kind).sort(), mgr: (O.find(B => B.mgr) || {}).mgr, ups: (O.find(B => B.ups && B.ups.refit) || {}).name, last: !!d.biz.last, next: d.biz.next };
  });
  await page.reload();
  await page.waitForFunction(() => window.__cbReady === true, null, { timeout: 180000 });
  await ev(() => { window.__cbManual = true; window.__cbNoHome = true; window.__cb.Input.requestLock = () => {}; });
  await ev(() => document.getElementById('playBtn').click());
  await step(1);
  const after = await ev(() => {
    const cb = window.__cb, S = cb.Biz.S(), O = S.owned;
    cb.Save.d.home.outfit = 0;
    return { n: O.length, names: O.map(B => B.name).sort(), kinds: O.map(B => B.kind).sort(), mgr: (O.find(B => B.mgr) || {}).mgr, ups: (O.find(B => B.ups && B.ups.refit) || {}).name, last: !!S.last, next: S.next, price: cb.Dealer.price('orafo'), list: cb.DEALER.prices.orafo, dressed: cb.Casino.dressed() };
  });
  await press('KeyI'); await step(0.3);
  const l6 = await phone();
  ok('saved, and after a reload: the same businesses, the manager, the upgrade, the report; the perks still on', before.n >= 6 && after.n === before.n && JSON.stringify(after.names) === JSON.stringify(before.names) && after.mgr && before.mgr && after.mgr.name === before.mgr.name && after.ups === before.ups && after.last && after.next === before.next && after.price < after.list && after.dressed && l6.some(r => /Your businesses/.test(r)), { before, after, l6 });
  await shot('reloaded-phone');
  done();
}
