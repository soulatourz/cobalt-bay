// ---------- V56: dating ----------
// Chat someone up on the street and get their number; call them on the phone and ask them out; pick them up in a
// car, dinner, drive them home; walk them to the door, a kiss, the night (fade to black, the morning); a second
// date and the question; a perk from their job; they call you; and what they make of a gun.
export async function dating({ page, ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  const until = async (fn, max = 20, dt = 0.25) => { for (let t = 0; t < max; t += dt) { const r = await ev(fn); if (r) return r; await step(dt); } return await ev(fn); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 18.5; cb.Time.speed = 0;
    cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.settings.crowds = 'quiet';
    // (nobody else wanders in)
    cb.Peds.trySpawn = () => {}; cb.Peds.spawnInView = () => null; cb.CityLife.update = () => {};
    window.__rnd = Math.random;
  });
  // a street of houses: meet her on the sidewalk a little way along from one of them
  const spot = await ev(() => {
    const cb = window.__cb, H = cb.CityLife.houses;
    const hs = H[Math.floor(H.length / 3)];
    const dx = hs.front > 0 ? hs.x0 + hs.doorU : hs.x1 - hs.doorU, dz = hs.front > 0 ? hs.z1 : hs.z0;
    // out on the sidewalk in front, facing along it
    return { x: dx + 6, z: dz + hs.front * 3.2, h: Math.PI / 2, n: H.length };
  });
  console.log('spot', JSON.stringify(spot));
  const woman = await ev(([x, z, h]) => {
    const cb = window.__cb, P = cb.Player;
    P.place(x, z, h); cb.CameraRig.yaw = h + Math.PI; cb.CameraRig.pitch = 0.15;
    for (const p of [...cb.Peds.list]) if (Math.hypot(p.x - x, p.z - z) < 60 && !p.removed) p.remove();
    const p = cb.Peds.spawnAt(x + Math.sin(h) * 1.7, z + Math.cos(h) * 1.7, { h: h + Math.PI, look: { fem: true, age: 0.12, wealth: 1, carry: null, phone: false } });
    p.state = 'idle'; p.timer = 999; if (p.mind) p.mind.role = 'worker';
    return { id: p.id, mind: !!p.mind, age: p.look.age };
  }, [spot.x, spot.z, spot.h]);
  await step(0.4);
  const her = `window.__cb.Peds.list.find(q => q.id === ${woman.id})`;
  // ----- walk up to her: Y chats her up -----
  const pr = await ev(() => { const cb = window.__cb; const p = cb.Dating.near(); return { near: p ? p.id : null, prompt: document.getElementById('prompt').textContent }; });
  ok('someone on their own in front of you: Y to chat them up', pr.near === woman.id && /Chat her up/.test(pr.prompt), pr);
  await shot('prompt');
  await press('KeyY');
  await step(0.6);
  const t1 = await ev(() => { const cb = window.__cb, T = cb.Dating.talk; return { talk: !!T, panel: !document.getElementById('talk').hidden, act: cb.Acts.cur && cb.Acts.cur.def.name, line: T && T.line, opts: T && T.opts.map(o => o.text), herState: T && T.p.state }; });
  ok('the talk panel opens: what she says, what you can say', t1.talk && t1.panel && t1.act === 'Talking' && t1.line && t1.opts.length >= 5 && t1.herState === 'stand', t1);
  // ask her name
  await press('Digit3');
  await step(1.4);
  const t2 = await ev(() => { const cb = window.__cb, T = cb.Dating.talk; if (!T) return { cut: cb.Dating.cut }; return { you: T.you, line: T.line, name: document.getElementById('tkName').textContent, know: T.knowName }; });
  ok('ask her name: you say it, she answers, the panel has her name', t2.know && t2.line.includes(t2.name) && /name/i.test(t2.you), t2);
  if (!t2.know) { done(); return; }
  await shot('talk');
  // (it went well enough) ask for her number
  await ev(() => { window.__cb.Dating.talk.rap = 62; });
  const numIdx = await ev(() => window.__cb.Dating.talk.opts.findIndex(o => /number/.test(o.text)) + 1);
  await press('Digit' + numIdx);
  await step(1.4);
  const t3 = await ev(() => { const cb = window.__cb, c = cb.Dating.people[0]; return { n: cb.Dating.people.length, c: c && { name: c.name, stage: c.stage, rel: c.rel, home: !!c.home, job: c.job, years: c.years }, line: cb.Dating.talk && cb.Dating.talk.line }; });
  ok('she gives you her number: a contact with her name, age, job and place', t3.n === 1 && t3.c.stage === 'met' && t3.c.home && t3.c.years >= 26 && t3.c.years <= 52, t3);
  await shot('number');
  await step(2.6);
  const t4 = await ev(() => { const cb = window.__cb; return { talk: !!cb.Dating.talk, panel: !document.getElementById('talk').hidden, st: cb.Player.state }; });
  ok('the talk ends on its own and you have your feet back', !t4.talk && !t4.panel && t4.st === 'foot', t4);
  // ----- the phone: call and ask her out -----
  await press('KeyI');
  await step(0.3);
  const ph1 = await ev(() => { const cb = window.__cb; return { open: !document.getElementById('phone').hidden, rows: [...document.querySelectorAll('#phScreen .phRow')].map(r => r.textContent) }; });
  ok('I opens the phone, with her in it', ph1.open && ph1.rows.filter(r => !/Sterling Protective|Business|Your businesses/.test(r)).length === 1, ph1);
  await shot('phone');
  await press('Digit1');
  await step(0.2);
  await shot('contact');
  await press('Digit1');
  await step(0.2);
  const acts = await ev(() => [...document.querySelectorAll('#phScreen .phRow')].map(r => r.textContent + (r.disabled ? ' (off)' : '')));
  console.log('acts', JSON.stringify(acts));
  // (she says yes, this time)
  // (and not right outside her place: then she'd come straight out to you, and there's no picking her up)
  await ev(() => { const cb = window.__cb, c = cb.Dating.people[0], P = cb.Player, E = cb.EST; if (Math.hypot(P.x - c.home.ox, P.z - c.home.oz) < 60) P.place(E.front.x + 1.5, E.front.z, -Math.PI / 2); });
  await ev(() => { const cb = window.__cb; cb.Dating.people[0].rel = 60; Math.random = () => 0.5; });
  await press('Digit1');
  await step(3.4);
  await ev(() => { Math.random = window.__rnd; });
  const d1 = await ev(() => { const cb = window.__cb, D = cb.Dating.date; return { date: !!D, ph: D && D.ph, act: D && D.act, msgs: cb.Dating.ph && cb.Dating.ph.msgs.map(m => m.text), marker: cb.Markers.list.has('date'), wp: cb.Game.waypoint && cb.Game.waypoint.name }; });
  ok('call, ask her to dinner, she says yes: the date is on, her place on the map', d1.date && d1.ph === 'pickup' && d1.act === 'dinner' && d1.marker && /place/.test(d1.wp || ''), d1);
  await shot('call');
  await press('KeyI');
  await step(0.2);
  const card = await ev(() => ({ card: !document.getElementById('dateCard').hidden, t: document.getElementById('dcTitle').textContent, o: document.getElementById('dcObj').textContent }));
  ok('the date card: who, and what to do next', card.card && /Date/.test(card.t) && /Pick/.test(card.o), card);
  // ----- pick her up in a nice car -----
  const home = await ev(() => { const c = window.__cb.Dating.people[0]; return c.home; });
  const carAt = await ev(([H]) => {
    const cb = window.__cb, out = H.h === 0 ? 1 : -1;
    // the street in front of her house
    for (let k = 5; k < 24; k += 0.5) { const x = H.ox, z = H.oz + out * k; if (cb.onRoad(x, z)) return { x: x + 4, z: z + out * 1.6, h: Math.PI / 2 }; }
    return { x: H.ox + 4, z: H.oz + out * 9, h: Math.PI / 2 };
  }, [home]);
  const vid = await ev(([x, z, h]) => {
    const cb = window.__cb, P = cb.Player;
    P.place(x, z, h);
    const v = cb.Vehicles.spawn('sports', x, z, h); cb.Game.enterVehicle(v); v.health = 1000; v.owned = true;
    cb.CameraRig.yaw = h + Math.PI;
    return v.id;
  }, [carAt.x, carAt.z, carAt.h]);
  await step(0.6);
  const out = await ev(() => { const D = window.__cb.Dating.date; return { p: !!D.p, her: D.her }; });
  ok('pull up outside: she comes out of her door', out.p && (out.her === 'out' || out.her === 'board'), out);
  const boarded = await until(() => { const D = window.__cb.Dating.date; return D && D.car ? { car: true, ph: D.ph, dest: D.dest, venue: D.venue && D.venue.name, pax: !!window.__cb.Player.vehicle.paxLook } : null; }, 30, 0.5);
  ok('she walks to the passenger door and gets in: on to dinner', boarded && boarded.pax && boarded.ph === 'with' && boarded.dest === 'venue' && boarded.venue, boarded);
  await step(0.8);
  await shot('in-car');
  // ----- the police: she doesn't like it -----
  const m0 = await ev(() => window.__cb.Dating.date.mood);
  await ev(() => { const cb = window.__cb; cb.Police.heat = 1.2; cb.Police.heatLevel = 1; });
  await step(0.3);
  const m1 = await ev(() => window.__cb.Dating.date.mood);
  await ev(() => window.__cb.Police.reset());
  await step(0.2);
  ok('wanted by the police with her in the car: she\'s not happy', m1 < m0 - 8, { m0, m1 });
  await ev(() => { window.__cb.Dating.date.mood = Math.max(window.__cb.Dating.date.mood, 70); window.__cb.Dating.date.heat = 0; });
  // ----- stop outside the restaurant: in together, time goes by -----
  const V = await ev(() => { const D = window.__cb.Dating.date; return { x: D.venue.x, z: D.venue.z, name: D.venue.name }; });
  const vAt = await ev(([x, z]) => { const cb = window.__cb; for (let r = 3; r < 14; r += 0.5) for (let a = 0; a < 6.28; a += 0.4) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (cb.onRoad(px, pz)) return { x: px, z: pz }; } return { x: x + 6, z }; }, [V.x, V.z]);
  const before = await ev(() => ({ h: window.__cb.Time.hour, cash: window.__cb.Money.total() }));
  await ev(([x, z]) => { const v = window.__cb.Player.vehicle; v.x = x; v.z = z; v.vx = v.vz = 0; v.speed = 0; v.throttle = 0; }, [vAt.x, vAt.z]);
  await step(1.2);
  const af = await ev(() => { const cb = window.__cb, D = cb.Dating.date; return { h: cb.Time.hour, cash: cb.Money.total(), n: D && D.n, dest: D && D.dest, big: document.getElementById('big').textContent, mood: D && Math.round(D.mood) }; });
  ok('stop outside the restaurant: in you go, the evening passes, you pay, then home', af.n === 1 && af.dest === 'home' && af.h > before.h + 1.5 && af.cash < before.cash && /Dinner/.test(af.big), { before, af, V });
  await step(1.2);
  await shot('dinner');
  // ----- drive her home: out of the car, and to her door -----
  await ev(([x, z, h]) => { const v = window.__cb.Player.vehicle; v.x = x; v.z = z; v.h = h; v.vx = v.vz = 0; v.speed = 0; v.throttle = 0; }, [carAt.x, carAt.z, carAt.h]);
  await step(0.6);
  const door = await until(() => { const D = window.__cb.Dating.date; return D && D.ph === 'door' && D.p && D.p.state === 'date' ? { ph: D.ph, her: D.her } : null; }, 6, 0.25);
  ok('at her place she gets out and goes to her door', door && door.her === 'door', door);
  // you get out
  await ev(() => window.__cb.Game.exitVehicle(false));
  await until(() => window.__cb.Player.state === 'foot' && !window.__cb.Player.vehicle, 4, 0.25);
  await until(() => { const D = window.__cb.Dating.date; return D && D.p && Math.hypot(D.p.x - D.c.home.ox, D.p.z - D.c.home.oz) < 0.5; }, 20, 0.5);
  await ev(() => { const cb = window.__cb, D = cb.Dating.date, p = D.p, H = D.c.home, out = H.h === 0 ? 1 : -1; cb.Player.place(p.x + 0.4, p.z + out * 1.9, H.h + Math.PI); cb.CameraRig.yaw = H.h; });
  await step(0.4);
  const gp = await ev(() => document.getElementById('prompt').textContent);
  ok('walk up to her at the door: E to say goodnight', /goodnight/i.test(gp), gp);
  await shot('door');
  await press('KeyE');
  await step(1.0);
  const gn = await ev(() => { const T = window.__cb.Dating.talk; return T && { mode: T.mode, opts: T.opts.map(o => o.text) }; });
  ok('the goodnight panel: goodnight, a kiss, come in?', gn && gn.mode === 'night' && gn.opts.some(o => /Kiss/.test(o)) && gn.opts.some(o => /come in/.test(o)), gn);
  // ----- the kiss -----
  await ev(() => { const cb = window.__cb, D = cb.Dating.date; D.mood = 88; D.c.rel = 62; });
  const kIdx = await ev(() => window.__cb.Dating.talk.opts.findIndex(o => /Kiss/.test(o.text)) + 1);
  await press('Digit' + kIdx);
  await step(1.1);
  await step(1.4);
  const k1 = await ev(() => { const cb = window.__cb, D = cb.Dating.date, A = cb.Acts.cur; return { kissed: D.kissed, step: A && A.i, w: +cb.Player.anim.overW.toFixed(2), herW: +(D.p.anim.overW || 0).toFixed(2), gap: +Math.hypot(D.p.x - cb.Player.x, D.p.z - cb.Player.z).toFixed(2) }; });
  ok('the kiss: the two of you holding each other', k1.kissed && k1.step === 1 && k1.w > 0.8 && k1.herW > 0.8 && k1.gap < 0.6, k1);
  await ev(() => window.__cb.draw());
  await shot('kiss');
  await step(3.4);
  const k2 = await ev(() => { const cb = window.__cb, T = cb.Dating.talk; return { panel: !document.getElementById('talk').hidden, line: T && T.line, step: cb.Acts.cur && cb.Acts.cur.i, w: +cb.Player.anim.overW.toFixed(2) }; });
  ok('after the kiss: back to the panel, what she says', k2.panel && k2.line && k2.step === 2 && k2.w < 0.1, k2);
  // ----- can I come in? the night, and the morning -----
  const day0 = await ev(() => window.__cb.Save.d.day || 0);
  const cIdx = await ev(() => window.__cb.Dating.talk.opts.findIndex(o => /come in/.test(o.text)) + 1);
  await press('Digit' + cIdx);
  await step(1.3);
  await step(2.2);
  await step(1.8);
  const mo = await ev(() => { const cb = window.__cb, c = cb.Dating.people[0]; return { date: !!cb.Dating.date, hour: +cb.Time.hour.toFixed(2), day: cb.Save.d.day, nights: c.nights, stage: c.stage, rel: c.rel, dates: c.dates, big: document.getElementById('big').textContent, st: cb.Player.state, hp: cb.Player.health, d: +Math.hypot(cb.Player.x - c.home.ox, cb.Player.z - c.home.oz).toFixed(1) }; });
  ok('"Can I come in?": it fades to black and it\'s the next morning, outside her door', !mo.date && mo.hour > 8 && mo.hour < 10.5 && mo.day === day0 + 1 && mo.nights === 1 && /next morning/i.test(mo.big) && mo.st === 'foot' && mo.d < 2, mo);
  ok('after a good first date you\'re dating', mo.stage === 'dating' && mo.dates === 1, mo);
  await step(1.5);
  await shot('morning');
  // ----- a second date: the question (she's a nurse) -----
  await ev(() => { const cb = window.__cb, c = cb.Dating.people[0]; c.job = 'nurse'; c.rel = 66; c.dates = 2; c.lastDate = -99; cb.Time.hour = 13; cb.Dating.start(c, 'coffee'); });
  await step(1.0);
  await until(() => { const D = window.__cb.Dating.date; return D && D.ph === 'with'; }, 16, 0.5);
  const d2a = await ev(() => { const D = window.__cb.Dating.date; return { ph: D.ph, dest: D.dest, venue: D.venue && D.venue.name, her: D.her }; });
  ok('on foot this time: she comes out to you and walks with you', d2a.ph === 'with' && d2a.her === 'follow', d2a);
  // walk with her a bit: she keeps up beside you
  // (along the sidewalk, not into a wall or the road)
  const her0 = await ev(() => { const cb = window.__cb, P = cb.Player, D = cb.Dating.date;
    for (let k = 0; k < 16; k++) { const h = P.h + k * Math.PI / 8; let clear = true; for (let r = 1; r <= 6 && clear; r++) { const x = P.x + Math.sin(h) * r, z = P.z + Math.cos(h) * r; if (!cb.pointFree(x, z, 0.45) || cb.onRoad(x, z)) clear = false; } if (clear) { P.h = h; break; } }
    cb.CameraRig.yaw = P.h + Math.PI; return { x: D.p.x, z: D.p.z }; });
  await step(2.5, ['KeyW']);
  const fol = await ev((h0) => { const cb = window.__cb, D = cb.Dating.date, P = cb.Player; return { d: +Math.hypot(D.p.x - P.x, D.p.z - P.z).toFixed(2), gs: +D.p.gs.toFixed(2), moved: +Math.hypot(D.p.x - h0.x, D.p.z - h0.z).toFixed(2) }; }, her0);
  // (she keeps up, or hurries to: following, and not left behind)
  ok('walk off and she walks with you', fol.d < 6.5 && (fol.gs > 0.8 || fol.moved > 1.5), fol);
  await shot('walking');
  // skip the coffee: straight to her door
  await ev(() => { const cb = window.__cb, D = cb.Dating.date; D.n = 1; D.fun = 20; D.mood = 80; D.dest = 'home'; cb.Dating.setDest(); const H = D.c.home; cb.Player.place(H.ox + 1.5, H.oz + (H.h === 0 ? 2 : -2), H.h + Math.PI); });
  await step(0.6);
  await until(() => { const D = window.__cb.Dating.date; return D && D.ph === 'door' && D.p && Math.hypot(D.p.x - D.c.home.ox, D.p.z - D.c.home.oz) < 0.5; }, 12, 0.5);
  await ev(() => { const cb = window.__cb, D = cb.Dating.date, H = D.c.home; cb.Player.place(D.p.x + 0.3, D.p.z + (H.h === 0 ? 1.8 : -1.8), H.h + Math.PI); });
  await step(0.3);
  await press('KeyE');
  await step(1.0);
  const qIdx = await ev(() => { const T = window.__cb.Dating.talk; return T ? T.opts.findIndex(o => /girlfriend/.test(o.text)) + 1 : -1; });
  ok('the second date, at her door: "Will you be my girlfriend?"', qIdx > 0, qIdx);
  if (qIdx > 0) { await press('Digit' + qIdx); await step(1.2); await step(1.8); }
  const gf = await ev(() => { const cb = window.__cb, c = cb.Dating.people[0]; return { stage: c.stage, perk: cb.Perks.has('hospital'), who: cb.Perks.who('hospital') }; });
  await shot('girlfriend');
  const gIdx = await ev(() => { const T = window.__cb.Dating.talk; return T ? T.opts.findIndex(o => o.text === 'Goodnight') + 1 : -1; });
  if (gIdx > 0) { await press('Digit' + gIdx); await step(1.2); await step(1.6); await step(1.2); }
  gf.big = await ev(() => document.getElementById('big').textContent);
  ok('she says yes: your girlfriend, and a nurse: no hospital bills (the news once you\'ve said goodnight)', gf.stage === 'partner' && gf.perk && /girlfriend/.test(gf.big), gf);
  await shot('news');
  await step(0.6);
  const end2 = await ev(() => { const cb = window.__cb; return { date: !!cb.Dating.date, talk: !!cb.Dating.talk, st: cb.Player.state, card: !document.getElementById('dateCard').hidden, marker: cb.Markers.list.has('date') }; });
  ok('goodnight: the date\'s over, the card and the marker gone', !end2.date && !end2.talk && end2.st === 'foot' && !end2.card && !end2.marker, end2);
  // ----- she calls you -----
  await ev(() => { const cb = window.__cb, c = cb.Dating.people[0]; c.lastDate = -99; c.lastCall = -99; cb.Time.hour = 18; Math.random = () => 0.01; cb.Dating.tick(); Math.random = window.__rnd; });
  const ring = await ev(() => { const R = window.__cb.Dating.ring; return R && { who: R.c.name, kind: R.kind, act: R.extra }; });
  ok('your girlfriend calls: the phone rings', ring && ring.kind === 'out', ring);
  await press('KeyI');
  await step(0.3);
  const ans = await ev(() => { const P = window.__cb.Dating.ph; return P && { view: P.view, msg: P.msgs[0] && P.msgs[0].text, opts: P.opts.map(o => o.text) }; });
  ok('I answers: she wants to go out', ans && ans.view === 'call' && /\?/.test(ans.msg) && ans.opts.length === 2, ans);
  await shot('ringing');
  await press('Digit2');
  await step(0.3);
  await press('KeyI');
  // ----- the perk: knocked out, no bill -----
  const cash0 = await ev(() => window.__cb.Money.total());
  await ev(() => window.__cb.Game.knockedOut('fall'));
  await step(0.4);
  const ko = await ev(() => ({ big: document.getElementById('big').textContent }));
  await step(5);
  const cash1 = await ev(() => window.__cb.Money.total());
  ok('knocked out with a nurse for a girlfriend: no hospital bill', /No bill/.test(ko.big) && cash1 === cash0, { ko, cash0, cash1 });
  await ev(() => { const cb = window.__cb; cb.Game.over = false; cb.Player.health = 100; });
  // (the hospital's on a real-time clock: let it put you there before the next part moves you)
  await new Promise(r => setTimeout(r, 3000));
  await step(1);
  // ----- back to your place -----
  await ev(() => {
    const cb = window.__cb, c = cb.Dating.people[0], E = cb.EST;
    c.lastDate = -99; cb.Time.hour = 21; cb.Dating.start(c, 'drive');
    const D = cb.Dating.date;
    cb.Player.place(E.front.x + 1.5, E.front.z, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2;
    D.ph = 'with'; D.dest = 'home'; D.n = 1; D.mood = 70;
    cb.Dating.spawnHer(E.front.x + 2.4, E.front.z + 1.0, -Math.PI / 2); D.her = 'follow';
  });
  await step(0.6);
  const ip = await ev(() => document.getElementById('prompt').textContent);
  ok('at your front door with her: E to invite her in', /Invite/.test(ip), ip);
  await press('KeyE');
  await step(1.6); await step(1.6); await step(1.2);
  const mine = await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.Dating.people[0], E = cb.EST; return { date: !!cb.Dating.date, nights: c.nights, y: +P.y.toFixed(2), floor: E.floorY, st: P.state, bed: +Math.hypot(P.x - E.bed.x, P.z - E.bed.z).toFixed(1), hour: +cb.Time.hour.toFixed(1) }; });
  ok('the night at yours: the morning, by your bed (on the floor, not under it)', !mine.date && mine.nights === 2 && Math.abs(mine.y - mine.floor) < 0.3 && mine.bed < 2.5 && mine.st === 'foot', mine);
  await shot('your-place');
  await step(2.5);
  // ----- a gun on a date -----
  await ev(() => { const cb = window.__cb, c = cb.Dating.people[0]; c.lastDate = -99; cb.Time.hour = 15; cb.Dating.start(c, 'pier'); const H = c.home; cb.Player.place(H.ox + 3, H.oz + (H.h === 0 ? 3 : -3), H.h); });
  const gw = await until(() => { const D = window.__cb.Dating.date; return D && D.ph === 'with'; }, 16, 0.5);
  if (!gw) console.log('gun-date', JSON.stringify(await ev(() => { const cb = window.__cb, D = cb.Dating.date, P = cb.Player; return D && { ph: D.ph, her: D.her, p: D.p && [+D.p.x.toFixed(1), +D.p.z.toFixed(1), D.p.state, !!D.p.yard], P: [+P.x.toFixed(1), +P.z.toFixed(1)], home: D.c.home }; })));
  const g0 = await ev(() => window.__cb.Dating.date.mood);
  await ev(() => { const cb = window.__cb; cb.Player.lastShot = cb.Game.time + 0.01; });
  await step(0.4);
  const g1 = await ev(() => { const D = window.__cb.Dating.date; return D && D.mood; });
  ok('fire a gun with her there: she\'s frightened', g1 < g0 - 10, { g0, g1 });
  // call it off from the phone
  await press('KeyI');
  await step(0.2);
  const cIdx2 = await ev(() => window.__cb.Dating.ph.opts.findIndex(o => /Call off/.test(o.text)) + 1);
  await press('Digit' + cIdx2);
  await step(0.5);
  const off = await ev(() => { const cb = window.__cb; return { date: !!cb.Dating.date, phone: !!cb.Dating.ph, herGone: !cb.Peds.list.some(p => p.tag === 'date' && p.state === 'date') }; });
  ok('call off the date from the phone: she goes', !off.date && !off.phone && off.herGone, off);
  // ----- the save -----
  const sv = await ev(() => { const cb = window.__cb; cb.Save.write(); const d = JSON.parse(localStorage.getItem('cobaltbay.save.v1') || '{}'); return { n: d.dating && d.dating.people.length, stage: d.dating && d.dating.people[0].stage, nights: d.dating && d.dating.nights }; });
  ok('it\'s all in the save', sv.n === 1 && sv.stage === 'partner' && sv.nights === 2, sv);
  const errs = await ev(() => (window.__errs || []).length);
  done();
}
