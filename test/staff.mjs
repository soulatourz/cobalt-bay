// ---------- V62: people you hire: Sterling Protective's bodyguard and driver ----------
// The phone (Sterling Protective: hire, another day, let go); the bodyguard walking up, following a step behind,
// stepping in front of someone crowding you, a fist fight and a gunman dealt with, the police left alone, into the
// car beside you and out again, "wait here" and "come with me"; the driver's car at the curb, E: where to, the ride
// (you beside the driver, the car in the traffic), E to skip ahead, Y to be let out; the day's end.
export async function staff({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  const until = async (fn, max = 10, dt = 0.25, arg) => { for (let t = 0; t < max; t += dt) { const r = await ev(fn, arg); if (r) return r; await step(dt); } return await ev(fn, arg); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const phone = () => ev(() => [...document.querySelectorAll('#phScreen .phRow')].map(r => r.textContent + (r.disabled ? ' (off)' : '')));
  const G = () => ev(() => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; return g ? { st: g.state, d: +Math.hypot(g.x - P.x, g.z - P.z).toFixed(2), x: g.x, z: g.z, gun: g.gunType || null, hp: g.hp, name: g.guardName } : null; });
  const money = () => ev(() => window.__cb.Save.d.cash + (window.__cb.Save.d.bank || 0));
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Save.d.story = Math.max(cb.Save.d.story || 0, cb.STORY.length); cb.Missions.refreshGivers();
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.People.off = true; cb.Events.cool = 1e9;
    cb.Save.d.cash = 30000; cb.Save.d.bank = 100000; cb.Save.d.staff = null;
  });
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(3);
  // ===== A. the phone =====
  await press('KeyI'); await step(0.3);
  const l0 = await phone();
  const si = l0.findIndex(r => /Sterling Protective/.test(r));
  await press('Digit' + ((si + 1) % 10)); await step(0.3);
  const s0 = await phone();
  ok('the phone: Sterling Protective, bodyguards and drivers by the day', si >= 0 && s0.some(r => /Hire a bodyguard \(\$2,500 a day\)/.test(r)) && s0.some(r => /Hire a driver \(\$1,500 a day\)/.test(r)), { l0, s0 });
  await shot('phone');
  // ===== B. a bodyguard =====
  const m0 = await money();
  const gi = s0.findIndex(r => /Hire a bodyguard/.test(r));
  await press('Digit' + ((gi + 1) % 10)); await step(0.5);
  const h1 = await ev(() => { const cb = window.__cb, R = cb.Save.d.staff && cb.Save.d.staff.guard; return { R: R && { name: R.name, until: +(R.until - cb.Staff.now()).toFixed(1) }, g: !!cb.Staff.g, phone: !document.getElementById('phone').hidden }; });
  const g1 = await until(() => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; return g && Math.hypot(g.x - P.x, g.z - P.z) < 3 ? true : null; }, 24, 0.5);
  const g1s = await G();
  ok('hire a bodyguard: $2,500, a day of it; they walk up to you and stand a step behind', h1.R && h1.R.until === 24 && h1.g && m0 - (await money()) === 2500 && g1 && g1s.st === 'guard', { h1, g1s });
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = P.h + Math.PI + 0.5; cb.CameraRig.pitch = 0.15; });
  await step(0.5);
  await shot('guard');
  // walk on, straight up the sidewalk: they keep up
  await ev(() => { const cb = window.__cb, P = cb.Player; P.h = 0; cb.CameraRig.yaw = Math.PI; });
  await step(3, ['KeyW']);
  await step(1);
  const g2 = await G();
  ok('walk on and they keep up, a step behind', g2 && g2.d < 3.6, g2);
  // ===== C. someone crowding you =====
  const crowd = await ev(() => {
    const cb = window.__cb, P = cb.Player, x = P.x + Math.sin(P.h) * 1.0, z = P.z + Math.cos(P.h) * 1.0;
    const p = cb.Peds.spawnAt(x, z, { look: { fem: false }, state: 'stand', h: P.h + Math.PI, noMind: true });
    p.standH = p.h; p.timer = 1e6;
    return { id: p.id, x, z };
  });
  await step(1.5);
  const g3 = await ev((c) => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; const ux = c.x - P.x, uz = c.z - P.z, ul = Math.hypot(ux, uz); return { between: +(((g.x - P.x) * ux + (g.z - P.z) * uz) / ul).toFixed(2), d: +Math.hypot(g.x - P.x, g.z - P.z).toFixed(2) }; }, crowd);
  ok('someone right up in your face: they step in between', g3.between > 0.4 && g3.d < 1.6, g3);
  await ev((id) => { const p = window.__cb.Peds.list.find(q => q.id === id); if (p) p.remove(); }, crowd.id);
  await step(1.5);
  // ===== D. a fist fight =====
  const f0 = await ev(() => {
    const cb = window.__cb, P = cb.Player, x = P.x + Math.sin(P.h) * 3.5, z = P.z + Math.cos(P.h) * 3.5;
    const p = cb.Peds.spawnAt(x, z, { look: { fem: false }, state: 'fight', h: P.h + Math.PI, noMind: true });
    p.tough = true; p.aggro = 30; p.state = 'fight';
    return { id: p.id, hp: p.hp };
  });
  const f1 = await until((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id); cb.Player.health = 100; return !p || p.rag || p.ko || p.dead || p.state === 'flee' || p.hp < p.maxHp * 0.5 ? { hp: p && p.hp, rag: p && !!p.rag, ko: p && !!p.ko, st: p && p.state } : null; }, 16, 0.5, f0.id);
  const fg = await G();
  ok('someone squares up to you: your bodyguard goes hands-on and puts them down (fists, no gun)', !!f1 && !fg.gun, { f0, f1, fg });
  await ev((id) => { const p = window.__cb.Peds.list.find(q => q.id === id); if (p) p.remove(); }, f0.id);
  await step(1);
  // ===== E. a gunman =====
  const a0 = await ev(() => {
    const cb = window.__cb, P = cb.Player, x = P.x + Math.sin(P.h) * 12, z = P.z + Math.cos(P.h) * 12;
    // (no beat cop or anyone else armed about to beat them to it; and count the bodyguard's own shots)
    for (const q of [...cb.Peds.list]) if (q !== cb.Staff.g && (q.cop || q.gunType) && Math.hypot(q.x - P.x, q.z - P.z) < 120) q.remove();
    window.__gShots = 0; const of = cb.Shots.fire; if (!cb.Shots.__wrapped) { cb.Shots.__wrapped = true; cb.Shots.fire = function (sh) { if (sh && sh === window.__cb.Staff.g) window.__gShots++; return of.apply(this, arguments); }; }
    const p = cb.Peds.spawnAt(x, z, { look: { fem: false }, state: 'gunfight', h: P.h + Math.PI, hostile: true });
    p.arm('pistol', { acc: 0.15, dmg: 0.1 }); p.hostile = true; p.state = 'gunfight';
    return { id: p.id, hp: p.hp };
  });
  let drew = false;
  await ev(() => { window.__drew = false; });
  for (let k = 0; k < 7; k++) { await step(0.2); await ev(() => { const g = window.__cb.Staff.g; if (g && g.gunType) window.__drew = true; }); }
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = P.h + Math.PI - 0.35; cb.CameraRig.pitch = 0.12; });
  await step(0.2);
  await shot('gunman');
  const a1 = await until((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id), g = cb.Staff.g; cb.Player.health = 100; if (g && g.gunType) window.__drew = true; return !p || p.dead || p.rag || p.hp < p.maxHp * 0.4 ? { hp: p && p.hp, dead: p && p.dead, drew: !!window.__drew, shots: window.__gShots } : null; }, 18, 0.5, a0.id);
  drew = a1 && (a1.drew || a1.shots > 0);
  ok('a gunman: your bodyguard draws and shoots it out', !!a1 && drew && a1.shots > 0, { a0, a1 });
  await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id); if (p) p.remove(); cb.Police.reset(); for (const q of [...cb.Peds.list]) if (q.cop) q.remove(); cb.Player.health = 100; }, a0.id);
  await step(3);
  const a2 = await G();
  ok('and once it\'s over, the gun goes away', a2 && !a2.gun, a2);
  // ===== F. the police: not his business =====
  await ev(() => {
    const cb = window.__cb, P = cb.Player, x = P.x + Math.sin(P.h) * 8, z = P.z + Math.cos(P.h) * 8;
    cb.Police.setHeat(1);
    const c = cb.Peds.spawnAt(x, z, { cop: true, state: 'cop', h: P.h + Math.PI });
    window.__cop = c.id;
  });
  await step(2.5);
  const cp = await ev(() => { const cb = window.__cb, g = cb.Staff.g; return { gun: g && g.gunType, said: cb.Staff.copSaid, target: !!cb.Staff.gTarget }; });
  ok('the police after you: they don\'t do cops ("I\'ll be close")', !cp.gun && cp.said && !cp.target, cp);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); for (const q of [...cb.Peds.list]) if (q.cop) q.remove(); });
  await step(1);
  // ===== G. a car: beside you, and out again =====
  const c0 = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    for (let k = 0; k < 16; k++) { const h = P.h + k * Math.PI / 8, x = P.x + Math.sin(h) * 4, z = P.z + Math.cos(h) * 4; if (cb.onRoad(x, z)) { const v = cb.Vehicles.spawn('sedan', x, z, h); cb.Game.enterVehicle(v); return true; } }
    const v = cb.Vehicles.spawn('sedan', P.x + 3, P.z, 0); cb.Game.enterVehicle(v); return false;
  });
  await step(2);
  const c1 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { inCar: !!v && cb.Player.state === 'car', pax: !!v && v.paxLook === cb.Staff.gLook, ped: !!cb.Staff.g }; });
  ok('get in a car: they get in beside you', c1.inCar && c1.pax && !c1.ped, c1);
  await ev(() => window.__cb.Game.exitVehicle(true));
  await step(2.5);
  const c2 = await ev(() => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; return { g: !!g, st: g && g.state, d: g ? +Math.hypot(g.x - P.x, g.z - P.z).toFixed(1) : null, pax: !!(cb.Staff.gCar && cb.Staff.gCar.paxLook) }; });
  ok('get out: out they get, back at your side', c2.g && c2.st === 'guard' && c2.d < 6, c2);
  // ===== H. talk: wait here, come with me =====
  await ev(() => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; P.place(g.x - Math.sin(g.h) * -1.4, g.z - Math.cos(g.h) * -1.4, 0); P.h = Math.atan2(g.x - P.x, g.z - P.z); });
  await step(0.3);
  const tp0 = await prompt();
  await press('KeyY');
  await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait; }, 4, 0.2);
  const to = await ev(() => { const T = window.__cb.Dating.talk; return T ? { name: T.W.name, job: T.W.job.job, opts: T.opts.map(o => o.text) } : null; });
  ok('Y on them: talk (wait here, how\'s it looking, that\'s all for today)', /Talk to /.test(tp0) && to && /your bodyguard/.test(to.job) && to.opts.includes('Wait here') && to.opts.some(o => /all for today/.test(o)), { tp0, to });
  await shot('talk');
  await press('Digit1'); await step(1.6);
  await ev(() => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; if (cb.Dating.talk) cb.Dating.endTalk(); if (g) P.h = Math.atan2(P.x - g.x, P.z - g.z); cb.CameraRig.yaw = P.h + Math.PI; });
  await step(0.5);
  await step(3, ['KeyW']);
  await step(1);
  const w1 = await ev(() => { const cb = window.__cb; return { mode: cb.Staff.gMode, d: cb.Staff.g ? +Math.hypot(cb.Staff.g.x - cb.Player.x, cb.Staff.g.z - cb.Player.z).toFixed(1) : null }; });
  ok('"Wait here": they stay put while you walk off', w1.mode === 'wait' && w1.d > 5, w1);
  await ev(() => { window.__cb.Staff.gMode = 'follow'; window.__cb.Staff.gWait = null; });
  await step(4);
  const w2 = await G();
  ok('"Come with me": with you again', w2 && w2.d < 4, w2);
  // ===== H2. home: they wait out front =====
  const est = await ev(() => { const E = window.__cb.EST; return { x: E.spawn.x - 6, z: E.spawn.z, fx: E.front.x + 1.7, fz: E.front.z + 1.3 }; });
  await tp(est.x, est.z, -Math.PI / 2);
  await step(3);
  const hm = await ev((e) => { const cb = window.__cb, g = cb.Staff.g, H = cb.EST.house; return g ? { post: +Math.hypot(g.x - e.fx, g.z - e.fz).toFixed(1), inside: g.x > H.x0 && g.x < H.x1 && g.z > H.z0 && g.z < H.z1, said: cb.Staff.homeSaid } : null; }, est);
  ok('home: your bodyguard waits outside the front door (the house is yours)', hm && hm.post < 1.5 && !hm.inside && hm.said, hm);
  // ===== H3. muggers leave you alone with a bodyguard at your side =====
  const rough = await ev(() => { const cb = window.__cb; for (let i = 0; i < 24; i++) for (let j = -4; j < 16; j++) { const x = i * 80 + 9, z = j * 80 + 30; if (cb.districtAt(x, z) === 'L' && !cb.onRoad(x, z) && cb.pointFree(x, z, 0.5)) return { x, z }; } return null; });
  if (rough) { await tp(rough.x, rough.z, 0); await step(3); }
  const mg = await ev(() => { const cb = window.__cb; cb.Time.hour = 22.5; const a = cb.Money.mugEligible(), w = cb.Staff.withYou(); cb.Staff.gMode = 'wait'; cb.Staff.gWait = { x: cb.Player.x + 40, z: cb.Player.z }; const b = cb.Money.mugEligible(); cb.Staff.gMode = 'follow'; cb.Staff.gWait = null; cb.Time.hour = 13; return { with: w, eligible: a, alone: b }; });
  ok('muggers leave you be with your bodyguard at your side (and not without)', rough && mg.with && !mg.eligible && mg.alone, { rough, mg });
  // ===== H4. the pier: on the deck with you; the sea: they wait on the sand =====
  await tp(831, 1040, 0);
  await step(3);
  await step(2, ['KeyW']);
  await step(1);
  const pr = await ev(() => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; return g ? { d: +Math.hypot(g.x - P.x, g.z - P.z).toFixed(1), gy: +g.y.toFixed(2), py: +P.y.toFixed(2) } : null; });
  ok('on the pier: on the deck with you', pr && pr.d < 4 && Math.abs(pr.gy - pr.py) < 0.4 && pr.gy > 0.6, pr);
  // (the beach west of the pier: the sand, then out into the sea)
  const sea = await ev(() => { const cb = window.__cb, x = 760; for (let z = 985; z < 1250; z += 1) if (cb.groundHeight(x, z) < -0.8) { let z2 = z; while (z2 < z + 90 && cb.groundHeight(x, z2) > -0.8 - 2.3) z2 += 1; return { x, edge: z, sand: z - 7, swim: z2 + 3 }; } return null; });
  if (sea) { await tp(sea.x, sea.sand, 0); await step(4); await tp(sea.x, sea.swim, 0); await step(4); }
  const sw = await ev(() => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; return g ? { swim: P.state === 'swim', d: +Math.hypot(g.x - P.x, g.z - P.z).toFixed(1), gz: +g.z.toFixed(1), gy: +g.y.toFixed(2), wet: cb.Staff.wet(g.x, g.z, g.y) } : null; });
  ok('swimming: they wait on the sand at the water\'s edge, not in the sea', sea && sw && sw.swim && !sw.wet && Math.abs(sw.gz - sea.edge) < 12, { sea, sw });
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(3);
  // ===== I. a driver =====
  const m1 = await money();
  await ev(() => { window.__cb.Staff.hireDriver(); });
  await step(1);
  const d0 = await ev(() => { const cb = window.__cb, v = cb.Staff.car, P = cb.Player, b = cb.Missions.blips().find(b => /your driver/.test(b.name || '')); return v ? { type: v.type, d: +Math.hypot(v.cx - P.x, v.cz - P.z).toFixed(1), drv: v.driver, staff: !!v.staffCar, blip: !!b, col: v.color } : null; });
  ok('hire a driver: $1,500; their black Falke at a curb nearby, them at the wheel, on the map', d0 && d0.type === 'ssedan' && d0.drv === 'npc' && d0.staff && d0.blip && d0.d < 75 && m1 - (await money()) === 1500, d0);
  // (to the passenger door; a destination 400-ish m off on the map)
  await ev(() => { const cb = window.__cb, v = cb.Staff.car, P = cb.Player, [x, z] = v.local(-(v.t.Wd / 2 + 0.7), 0.2); P.place(x, z, v.h - Math.PI / 2); cb.Game.waypoint = { x: v.cx + 380, z: v.cz + 160, name: 'Somewhere' }; });
  await step(0.5);
  const dp = await prompt();
  await press('KeyE'); await step(0.4);
  const pk = await ev(() => { const cb = window.__cb; return cb.HUD.shopOpen ? { title: document.getElementById('shopTitle').textContent, rows: cb.HUD.shopItems.map(i => i.name) } : null; });
  ok('at their car: "Get in", and where to (the waypoint, home, the places you go)', /Get in: .* drives/.test(dp) && pk && /where to\?/.test(pk.title) && /waypoint/.test(pk.rows[0]) && pk.rows.includes('Home'), { dp, pk });
  await shot('whereto');
  const t0 = await ev(() => window.__cb.Time.hour);
  await press('Digit1'); await step(1.2);
  const r0 = await ev(() => { const cb = window.__cb, v = cb.Staff.car, P = cb.Player; return { ride: !!cb.Staff.ride, st: P.state, riding: !!P.riding, pax: v.paxLook === P.look, ai: v.ai && v.ai.mode, slot: P.slot, x: v.cx, z: v.cz }; });
  // (a red light or a jam on the way: give it time)
  await until((o) => { const v = window.__cb.Staff.car; return v && Math.hypot(v.cx - o.x, v.cz - o.z) > 30 ? true : null; }, 24, 1, r0);
  const r1 = await ev(() => { const cb = window.__cb, v = cb.Staff.car, P = cb.Player, ai = v.ai || {}, ob = ai.lastOb; return { x: v.cx, z: v.cz, h: +v.h.toFixed(2), sp: +v.speed.toFixed(1), px: P.x, pz: P.z, guard: !!cb.Staff.g, gCar: cb.Staff.gCar === 'own', ai: { tgt: ai.lastTarget, ob: ob ? { d: +ob.d.toFixed(1), what: ob.o === cb.Player ? 'player' : ob.o.type || ob.o.state || '?', parked: !!ob.o.parked } : null, seg: ai.seg, rl: ai.route && ai.route.length, rev: ai.rev, stuck: ai.stuck, arrived: ai.arrived, hold: ai.hold, tx: ai.tx, tz: ai.tz, path0: ai.path && ai.path.slice(0, 3).map(p => [+p.x.toFixed(1), +p.z.toFixed(1)]) } }; });
  ok('off you go: you beside the driver, the car in the traffic (your bodyguard in the back)', r0.ride && r0.st === 'act' && r0.riding && r0.pax && r0.ai === 'route' && r0.slot < 0 && Math.hypot(r1.x - r0.x, r1.z - r0.z) > 15 && Math.hypot(r1.px - r1.x, r1.pz - r1.z) < 0.5 && !r1.guard, { r0, r1 });
  await shot('ride');
  // E: skip ahead (the clock running, as in play)
  const W0 = await ev(() => { const cb = window.__cb, W = cb.Staff.ride && cb.Staff.ride.dest; cb.Time.speed = 1 / 60; return W ? { x: W.x, z: W.z } : null; });
  await press('KeyE');
  await step(1.5);
  const r2 = await ev((W) => { const cb = window.__cb, v = cb.Staff.car, P = cb.Player; cb.Time.speed = 0; return { ride: !!cb.Staff.ride, st: P.state, slot: P.slot, d: W ? +Math.hypot(v.cx - W.x, v.cz - W.z).toFixed(0) : null, pd: +Math.hypot(P.x - v.cx, P.z - v.cz).toFixed(1), pax: !!v.paxLook, mins: Math.round((cb.Time.hour - 13) * 60) }; }, W0);
  ok('E skips ahead: there, out on the sidewalk beside the car, which waits (and the clock moved on)', !r2.ride && r2.st === 'foot' && r2.slot >= 0 && r2.d < 120 && r2.pd < 3.5 && !r2.pax && r2.mins >= 3, { t0, r2 });
  await step(2);
  const r3 = await G();
  ok('and your bodyguard pulls up behind you', r3 && r3.d < 8, r3);
  // (a short ride, and out early: Y)
  await ev(() => { const cb = window.__cb, v = cb.Staff.car, P = cb.Player, [x, z] = v.local(-(v.t.Wd / 2 + 0.7), 0.2); P.place(x, z, v.h - Math.PI / 2); cb.Game.waypoint = null; cb.HUD.closeShop(); });
  await step(0.4);
  await press('KeyE'); await step(0.4);
  const ri = await ev(() => { const cb = window.__cb; return cb.HUD.shopOpen ? cb.HUD.shopItems.findIndex(i => i.name === 'Home' || i.name === 'Downtown') : -1; });
  if (ri >= 0) { await press('Digit' + (ri + 1)); await step(4); }
  const y0 = await ev(() => !!window.__cb.Staff.ride);
  await press('KeyY'); await step(1.2);
  const y1 = await ev(() => { const cb = window.__cb, P = cb.Player; return { ride: !!cb.Staff.ride, st: P.state, slot: P.slot }; });
  ok('Y: "let me out here": out where you are', y0 && !y1.ride && y1.st === 'foot' && y1.slot >= 0, { y0, y1 });
  // ===== J. the day's up =====
  await ev(() => { const cb = window.__cb, S = cb.Save.d.staff; S.guard.until = cb.Staff.now() - 0.01; S.driver.until = cb.Staff.now() - 0.01; });
  await step(1.5);
  const e1 = await ev(() => { const cb = window.__cb, S = cb.Save.d.staff; return { guard: S.guard, driver: S.driver, g: !!cb.Staff.g, car: !!cb.Staff.car }; });
  ok('the day\'s up: they go home (call Sterling for another day)', !e1.guard && !e1.driver && !e1.g && !e1.car, e1);
  done();
}
