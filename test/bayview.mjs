// ---------- V215: Bayguard, cash in transit ----------
// node test/play.mjs bayview
export async function bayview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear');
    window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); };
    cb.Save.d.settings.tips = false; cb.Save.d.day = 1; cb.Time.hour = 11; cb.Save.d.bayguard = null; cb.Bayguard.next = 1e9;
    // a bank on a street, and you on the sidewalk along from it
    const B = cb.Bayguard, L = B.stops(0, 0, 0, 1e9).filter(c => c.s.kind === 'bank').sort((a, b) => Math.hypot(a.st.x - 1040, a.st.z - 272) - Math.hypot(b.st.x - 1040, b.st.z - 272));
    const c = window.__stop = L[0];
    const st = c.st, ns = st.A[0] === st.B[0], ax = ns ? 0 : 1, az = ns ? 1 : 0;
    const sx = c.s.out.x + ax * 16, sz = c.s.out.z + az * 16;
    cb.Player.place(sx, sz, Math.atan2(c.s.out.x - sx, c.s.out.z - sz));
  });
  await step(0.5);
  const start = () => ev(() => { const cb = window.__cb, B = cb.Bayguard; if (B.J) B.end(B.J); const J = B.start({ stop: window.__stop, force: true, r: 130 }); return J ? { type: J.v.type, col: J.v.color, mode: J.v.ai && J.v.ai.mode, bags: J.bags, d: Math.round(Math.hypot(J.v.x - J.c.st.x, J.v.z - J.c.st.z)), blip: B.blips().map(b => b.name), pax: !!J.v.paxLook, dressed: J.v.body.children.length } : null; });
  const until = async (cond, max = 120) => { for (let t = 0; t < max; t += 1) { await step(1); const r = await ev(cond); if (r) return r; } return null; };
  const a = await start();
  ok('a Bayguard van sets off for a stop near you: armored, two guards up front, on the map', a && a.type === 'van' && a.mode === 'route' && a.pax && a.blip.includes('Bayguard armored van') && a.bags >= 2, a);
  // it pulls up, hazards on, and the guard climbs down with a bag
  const b = await until(() => {
    const cb = window.__cb, J = cb.Bayguard.J; if (!(J && J.ph === 'out' && J.guard && J.guard.state === 'goto')) return null;
    const v = J.v, g = J.guard, s = J.c.s, [rx, rz] = cb.doorSpot(v, -1), [lx, lz] = cb.doorSpot(v, 1);
    return { t: J.t, ph: J.ph, haz: v.hazard, sp: +v.speed.toFixed(2), d: +Math.hypot(v.x - J.c.st.x, v.z - J.c.st.z).toFixed(1), bag: g.look.carry, curb: Math.hypot(rx - s.door.x, rz - s.door.z) < Math.hypot(lx - s.door.x, lz - s.door.z), pax: !!v.paxLook };
  });
  ok('it pulls up at the stop, hazards on, the guard climbs down on the curb side with a cash bag', b && b.haz && b.sp < 0.6 && b.d < 26 && b.bag === 'bag' && b.curb && !b.pax, b);
  await ev(() => { const cb = window.__cb, J = cb.Bayguard.J, v = J.v, P = cb.Player; const [x, z] = v.local(-6, 5); P.place(x, z, Math.atan2(v.x - x, v.z - z)); });
  await step(1.5); await shot('bayguard-stop');
  // the round: in with one bag, out with another, back aboard, on to the next stop
  const c = await until(() => { const J = window.__cb.Bayguard.J; return J && (J.ph === 'go' || J.stops > 0) ? { ph: J.ph, stops: J.stops, pax: !!J.v.paxLook, guard: !!J.guard } : null; }, 60);
  await step(2.5);
  const c2 = await ev(() => { const cb = window.__cb, J = cb.Bayguard.J; return { ph: J.ph, stops: J.stops, mode: J.v.ai && J.v.ai.mode, next: J.c.s !== window.__stop.s, haz: J.v.hazard }; });
  ok('the guard walks the bag in, brings another out, climbs back aboard, and the van moves on', c && c.pax && !c.guard && c2.stops === 1 && !c2.haz && (c2.ph === 'drive' && c2.next || c2.ph === 'leave'), { c, c2 });
  // a stick-up: cover the guard on the sidewalk
  let s2 = await start(); if (!s2) { await step(2); s2 = await start(); }
  console.log('start2', JSON.stringify(s2));
  await until(() => { const J = window.__cb.Bayguard.J; return J && J.ph === 'out' && J.guard && J.guard.state === 'goto' && J.t > 1.2; });
  await ev(() => {
    const cb = window.__cb, J = cb.Bayguard.J, g = J.guard, P = cb.Player, s = J.c.s;
    if (!g) return;
    cb.Arsenal.give('pistol', 60); cb.Arsenal.select('pistol');
    const dx = s.door.x - g.x, dz = s.door.z - g.z, l = Math.hypot(dx, dz) || 1;
    P.place(g.x + dx / l * 5, g.z + dz / l * 5, 0); window.__c0 = cb.Save.d.cash;
  });
  const aim = () => ev(() => {
    const cb = window.__cb, P = cb.Player, g = cb.Bayguard.J && cb.Bayguard.J.guard; if (!g) return;
    let yaw = Math.atan2(-(g.x - P.x), -(g.z - P.z));
    for (let k = 0; k < 4; k++) { const ox = P.x + Math.cos(yaw) * 0.68, oz = P.z - Math.sin(yaw) * 0.68; yaw = Math.atan2(-(g.x - ox), -(g.z - oz)); }
    cb.CameraRig.yaw = yaw; cb.CameraRig.pitch = 0.08; P.h = yaw + Math.PI;
  });
  for (let k = 0; k < 7; k++) { await aim(); await step(0.2, ['KeyK']); }
  const d = await ev(() => { const cb = window.__cb, J = cb.Bayguard.J, g = J.guard; return { st: g && g.state, carry: g && g.look.carry, cash: J.cash.map(p => p.amount), heat: cb.Police.heatLevel, alarmed: J.alarmed, toast: window.__toasts.filter(t => /radio/.test(t)).slice(-1)[0], hostile: J.hostile, fled: !!J.fled, crew: J.crew.length }; });
  await shot('bayguard-stickup');
  ok('cover the guard: he drops the bag and puts his hands up; his radio calls it in (three stars)', d.st === 'handsup' && !d.carry && d.cash.length === 1 && d.cash[0] >= 2500 && d.heat >= 3 && /radio/.test(d.toast || '') && (d.fled || d.crew === 1), d);
  await ev(() => { const cb = window.__cb, p = cb.Bayguard.J.cash[0]; cb.Player.place(p.x, p.z, 0); });
  await step(0.4);
  const e = await ev(() => { const cb = window.__cb, S = cb.Bayguard.S(); return { got: cb.Save.d.cash - window.__c0, take: S.take, hits: S.hits, day: S.day, big: window.__bigs.slice(-1)[0] }; });
  ok('pick up the bag: the cash is yours, and Bayguard keeps its vans in for the day', e.got >= 2500 && e.take === e.got && e.hits === 1 && e.day === 1 && /Cash in transit/.test(e.big || ''), e);
  // the van stopped: the crew bail out shooting, and the back doors
  await ev(() => { const cb = window.__cb, B = cb.Bayguard; if (B.J) { for (const p of B.J.crew) p.remove(); B.end(B.J); } cb.Police.reset(); cb.Save.d.bayguard.day = -1; cb.Player.place(window.__stop.s.out.x, window.__stop.s.out.z, 0); });
  let s3 = await start(); if (!s3) { await step(2); s3 = await start(); }
  console.log('start3', JSON.stringify(s3));
  await step(3);
  // (from well back: the crew come out shooting)
  await ev(() => { const cb = window.__cb, v = cb.Bayguard.J.v, P = cb.Player; const [x, z] = v.local(0, -45); P.place(x, z, v.h); P.health = 100; v.damage(800, { isPlayer: true }); });
  await step(1.5);
  const f = await ev(() => { const cb = window.__cb, J = cb.Bayguard.J, v = J.v; return { dis: J.disabled, ai: !!v.ai, drv: v.driver, crew: J.crew.map(p => [p.state, !!p.hostile, p.gunType || (p.anim && p.anim.gun)]), heat: cb.Police.heatLevel, hp: Math.round(v.health) }; });
  ok('hurt the van badly enough: it stops, both guards bail out with guns, the alarm calls it in', f.dis && !f.ai && f.drv === null && f.crew.length === 2 && f.crew.every(c => c[1] && c[2]) && f.heat >= 3, f);
  await ev(() => { const cb = window.__cb, J = cb.Bayguard.J, v = J.v; for (const p of J.crew) p.remove(); cb.Police.reset(); const [x, z] = cb.Bayguard.rear(); cb.Player.place(x, z, v.h); window.__c1 = cb.Save.d.cash; });
  await step(0.3);
  const g = await ev(() => { const cb = window.__cb, B = cb.Bayguard, key = k => '[' + k + ']'; const pr = B.promptE(key); const did = B.interact(); return { pr, did, cash: B.J.cash.map(p => p.amount), opened: B.J.opened, toast: window.__toasts.slice(-1)[0] }; });
  await step(0.1); await shot('bayguard-doors');
  for (let k = 0; k < 3; k++) { await ev((k) => { const cb = window.__cb, p = cb.Bayguard.J && cb.Bayguard.J.cash[0]; if (p) cb.Player.place(p.x, p.z, 0); }, k); await step(0.3); }
  const h = await ev(() => { const cb = window.__cb; return { got: cb.Save.d.cash - window.__c1, left: cb.Bayguard.J ? cb.Bayguard.J.cash.length : 0, big: window.__bigs.slice(-1)[0] }; });
  ok('E at the back: the doors give, two or three cash bags inside, all yours', /back doors/.test(g.pr || '') && g.did && g.opened && g.cash.length >= 2 && g.cash.every(x => x >= 3000) && h.got === g.cash.reduce((a, b) => a + b, 0) && h.left === 0 && /Cash in transit/.test(h.big || ''), { g, h });
  // when the vans run
  const i = await ev(() => {
    const cb = window.__cb, B = cb.Bayguard; if (B.J) B.end(B.J); cb.Police.reset();
    let calls = 0; const s0 = B.start, b0 = B.busy; B.start = () => { calls++; return null; };
    const tryAt = (day, hour) => { cb.Save.d.day = day; cb.Time.hour = hour; B.J = null; B.next = 0; B.wait = 0; const c0 = calls; B.update(0.1); return calls > c0; };
    // (the clock and the calendar, with nothing else in the way)
    B.busy = () => false;
    const r = { today: tryAt(1, 11), tomorrow: tryAt(2, 11), night: tryAt(2, 21), sunday: tryAt(6, 11), saturday: tryAt(5, 11) };
    B.busy = b0;
    // (and not while you're wanted)
    cb.Police.setHeat(2); r.wanted = tryAt(3, 11); r.wantedBusy = B.busy(); cb.Police.reset();
    B.start = s0; B.next = 1e9;
    return r;
  });
  ok('in business hours, Monday to Saturday, not while you\'re wanted, and not again the day you hit one', !i.today && i.tomorrow && !i.night && !i.sunday && i.saturday && !i.wanted && i.wantedBusy, i);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
