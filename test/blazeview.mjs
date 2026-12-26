// ---------- V223: building fires ----------
// node test/play.mjs blazeview
export async function blazeview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 13; cb.Weather.force('clear');
    window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); };
    cb.Save.d.settings.tips = false; cb.Save.d.blaze = null; cb.Save.d.day = 2; cb.Blaze.next = 1e9;
    cb.Player.place(1040, 300, 0);
  });
  await step(0.5);
  // a shop goes up
  const a = await ev(() => {
    const cb = window.__cb, B = cb.Blaze, s = B.pickShop(1040, 300, 60, 260); if (!s) return null;
    // (you across the street from it)
    const st = cb.Emergency.stopPoint(s.door.x, s.door.z), ns = st.A[0] === st.B[0], P = 80;
    const x = ns ? st.A[0] * P : s.door.x + 16, z = ns ? s.door.z + 16 : st.A[1] * P;
    cb.Player.place(x, z, Math.atan2(s.door.x - x, s.door.z - z));
    const J = B.start(s); window.__s = s;
    return { shop: s.name, kind: s.kind, ph: J.ph, fire: J.fire, out: J.out.filter(p => p.state === 'flee').length, crowd: J.crowd.length, film: J.crowd.filter(p => p.state === 'film').length, blip: B.blips().map(b => b.name), toast: window.__toasts.slice(-1)[0] };
  });
  const face = () => ev(() => { const cb = window.__cb, P = cb.Player, s = window.__s; const yaw = Math.atan2(-(s.door.x - P.x), -(s.door.z - P.z)); cb.CameraRig.yaw = yaw; cb.CameraRig.pitch = 0.12; P.h = yaw + Math.PI; });
  await step(2); await face(); await step(0.3);
  await shot('blaze-burning');
  const a2 = await ev(() => { const J = window.__cb.Blaze.J; return { fire: Math.round(J.fire) }; });
  ok('a shop goes up: the people inside run out, a crowd gathers across the street with phones out, smoke on the map', a && a.ph === 'burn' && a.out >= 2 && a.crowd >= 4 && a.film >= 1 && a.blip.includes('Building fire') && /building's on fire/.test(a.toast || '') && a2.fire > a.fire, { a, a2 });
  // engine nine
  await ev(() => { window.__cb.Blaze.J.engineT = 0; });
  let arrived = null;
  for (let k = 0; k < 120; k++) { await step(1); const r = await ev(() => { const J = window.__cb.Blaze.J; return J && J.eph === 'work' ? { t: Math.round(J.et), crew: J.crew.length, fire: Math.round(J.fire), type: J.engine && J.engine.type } : null; }); if (r) { arrived = r; break; } }
  for (let k = 0; k < 20; k++) { await step(1); if (await ev(() => window.__cb.Blaze.J.crew.filter(p => p.state === 'stand').length >= 2)) break; }
  await step(3);
  const b = await ev(() => { const J = window.__cb.Blaze.J; return { crew: J.crew.filter(p => p.state === 'stand').length, fire: Math.round(J.fire), where: J.crew.map(p => [p.state, p.target ? Math.round(Math.hypot(p.x - p.target.x, p.z - p.target.z)) : -1]) }; });
  await ev(() => { const cb = window.__cb, s = window.__s, st = cb.Emergency.stopPoint(s.door.x, s.door.z), ns = st.A[0] === st.B[0]; cb.Player.place(ns ? st.A[0] * 80 : s.door.x + 22, ns ? s.door.z + 22 : st.A[1] * 80, 0); }); await face(); await step(0.3);
  await shot('blaze-hoses');
  ok('engine nine comes in, pulls up outside, and three of the crew run out hoses onto the windows', arrived && arrived.type === 'firetruck' && arrived.crew === 3 && b.crew >= 2 && b.fire < arrived.fire, { arrived, b });
  for (let k = 0; k < 40; k++) { await step(1); if (await ev(() => window.__cb.Blaze.J && window.__cb.Blaze.J.ph === 'out')) break; }
  const c = await ev(() => { const cb = window.__cb, B = cb.Blaze, J = B.J; return { ph: J && J.ph, soot: B.soots.some(o => o.s === window.__s), burnt: cb.Blaze.S().burnt[window.__s.id], day: cb.Save.d.day, toast: window.__toasts.slice(-1)[0] }; });
  await step(3); await shot('blaze-out');
  ok('they knock it down: the smoke goes white, and the front\'s left black with soot for a few days', c.ph === 'out' && c.soot && c.burnt === c.day + 3 && /fire's out/.test(c.toast || ''), c);
  for (let k = 0; k < 60; k++) { await step(1); if (await ev(() => !window.__cb.Blaze.J || window.__cb.Blaze.J.eph === 'gone')) break; }
  const d = await ev(() => { const B = window.__cb.Blaze, J = B.J; return { eph: J && J.eph, crew: J ? J.crew.length : 0 }; });
  ok('then they pack up the hoses, climb aboard and drive off', !d.eph || d.eph === 'gone', d);
  // you on the fire job: a building call
  await ev(() => { const cb = window.__cb, B = cb.Blaze; if (B.J) B.end(); const v = cb.Vehicles.spawn('firetruck', 1040, 300, 0, {}); cb.Player.place(1042, 300, 0); cb.Game.enterVehicle(v); window.__eng = v; });
  await step(0.6);
  const e = await ev(() => {
    const cb = window.__cb, B = cb.Blaze; cb.Missions.abortAll(null); cb.Missions.startJob('fire'); const j = cb.Missions.job; if (!j) return { noJob: true, act: !!cb.Missions.active };
    if (j.car && !j.car.removed) j.car.remove(); j.car = null; cb.Markers.remove('job-drop');
    const okc = j.blaze ? true : B.callFor(j); const J = B.J, s = J.s;
    // (pulled up outside it, facing along the street)
    const st = J.st, ns = st.A[0] === st.B[0], P = 80, v = window.__eng;
    v.x = ns ? st.A[0] * P + Math.sign(s.door.x - st.A[0] * P) * 3.2 : s.door.x; v.z = ns ? s.door.z : st.A[1] * P + Math.sign(s.door.z - st.A[1] * P) * 3.2; v.h = ns ? 0 : Math.PI / 2; v.vx = v.vz = 0; v.y = cb.groundHeight(v.x, v.z);
    window.__c0 = cb.Save.d.cash;
    return { okc, kind: j.kind, fire: Math.round(J.fire), job: !!J.job, engineT: J.engineT, mark: !!j.obj };
  });
  await step(0.5);
  for (let k = 0; k < 60; k++) { await step(0.5, ['KeyE']); if (await ev(() => !window.__cb.Missions.job || !window.__cb.Missions.job.blaze)) break; }
  const f = await ev(() => { const cb = window.__cb, j = cb.Missions.job; return { blaze: !!(j && j.blaze), paid: cb.Save.d.cash - window.__c0, toast: window.__toasts.filter(t => /Building fire out/.test(t)).slice(-1)[0], out: cb.Blaze.S().out }; });
  await shot('blaze-cannon');
  ok('on the fire job a call can be a building: pull up outside and hold E to put the roof cannon on the windows; out, and paid', e && e.okc && e.kind === 'fire' && e.job && e.engineT > 1e8 && !f.blaze && f.paid > 300 && /Building fire out/.test(f.toast || '') && f.out === 1, { e, f });
  // too slow: it's gutted
  const g = await ev(() => { const cb = window.__cb, B = cb.Blaze, j = cb.Missions.job; if (!j) return { okc: false, noJob: true }; if (B.J) B.end(); j.blaze = null; if (j.car && !j.car.removed) j.car.remove(); j.car = null; const okc = B.callFor(j); j.left = 0.3; return { okc }; });
  await step(1);
  const g2 = await ev(() => { const cb = window.__cb; const j = cb.Missions.job; return { big: window.__bigs.slice(-1)[0], blaze: !!(j && j.blaze) }; });
  ok('too slow and the building\'s gutted', g.okc && /Burnt out \| The building was gutted/.test(g2.big || '') && !g2.blaze, { g, g2 });
  // the soot goes after a few days
  const h = await ev(() => { const cb = window.__cb, B = cb.Blaze; cb.Missions.abortAll(null); const n0 = B.soots.length; cb.Save.d.day += 4; B.sootT = 0; B.update(0.1); return { n0, n1: B.soots.length }; });
  ok('a few days on, the soot\'s been cleaned off', h.n0 >= 1 && h.n1 === 0, h);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
