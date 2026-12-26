// ---------- V221: driving for Bay Transit ----------
// node test/play.mjs transitview
export async function transitview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 10; cb.Weather.force('clear');
    window.__toasts = []; window.__bigs = []; window.__says = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); };
    const os = cb.HUD.say.bind(cb.HUD); cb.HUD.say = (w, t, d) => { window.__says.push(w + ': ' + t); os(w, t, d); };
    cb.Save.d.settings.tips = false; cb.Save.d.transit = null; cb.Save.d.cash = 1000;
    // park the bus at a stop: the front door by the bench, tight to the curb, facing the way the route runs
    window.__park = (k, back = 0) => {
      const T = cb.Transit, R = T.run, o = R.stops[k].o, [a, b] = T.ends(o), dx = b[0] - a[0], dz = b[1] - a[1], v = R.v, P = 80;
      const ahead = v.t.L / 2 - 1.4 + (v.t.mo || 0) + back;
      let x, z;
      if (o.ns) { x = o.st.A[0] * P + o.side * 5.0; z = o.z - dz * ahead; } else { z = o.st.A[1] * P + o.side * 5.0; x = o.x - dx * ahead; }
      v.x = x; v.z = z; v.h = Math.atan2(dx, dz); v.vx = v.vz = 0; v.w = 0; v.y = cb.groundHeight(x, z);
      return [Math.round(x), Math.round(z)];
    };
  });
  // the stops: benches at the curb, facing the street
  const a = await ev(() => { const cb = window.__cb, T = cb.Transit, L = T.stopList(); const R = T.plan(1040, 300); return { n: L.length, plan: R && R.length, gaps: R ? R.slice(1).map((o, k) => Math.round(Math.hypot(o.x - R[k].x, o.z - R[k].z))) : null }; });
  ok('the city\'s bus stops (a bench at the curb, facing the street) and a route of six stops, a short hop apart', a.n > 30 && a.plan === 6 && a.gaps.every(g => g > 140 && g < 420), a);
  // the phone: a bus left at a curb for you
  await ev(() => { const cb = window.__cb; cb.Player.place(1040, 300, 0); });
  await step(0.5);
  const b = await ev(() => { const cb = window.__cb, T = cb.Transit, rows = []; T.phoneRow({ closePhone() {} }, {}, (o, d) => rows.push([o.text, d])); const v = T.call(); return { row: rows[0], bus: v && v.type, d: v && Math.round(Math.hypot(v.x - 1040, v.z - 300)), wp: cb.Game.waypoint && cb.Game.waypoint.name, blip: T.blips().map(x => x.name) }; });
  ok('Bay Transit on the phone: a bus left at a curb near you, on the map', /Bay Transit/.test(b.row && b.row[0] || '') && b.bus === 'bus' && b.d > 50 && b.d < 230 && /your bus/.test(b.wp || '') && b.blip.includes('Your Bay Transit bus'), b);
  // in, and T: a route
  await ev(() => { const cb = window.__cb, v = cb.Transit.bus; cb.Player.place(v.x + 2, v.z, 0); cb.Game.enterVehicle(v); });
  await step(0.8);
  const c = await ev(() => { const cb = window.__cb, T = cb.Transit, key = k => '[' + k + ']'; const pr = T.prompt(key); const t = T.tryT(); const R = T.run; return { pr, t, n: R && R.stops.length, wp: cb.Game.waypoint && cb.Game.waypoint.name, due: R && Math.round(R.stops[0].due - cb.Game.time), toast: window.__toasts.slice(-1)[0] }; });
  ok('in the bus, T starts a route: six stops, each due at a time, the first on the map', /start a route/.test(c.pr || '') && c.t && c.n === 6 && /stop 1 of 6/.test(c.wp || '') && c.due > 10 && /Route \d+/.test(c.toast || ''), c);
  // coming up to the first stop: people waiting at the bench
  await ev(() => window.__park(0, 70));
  await step(0.4);
  const d = await ev(() => { const cb = window.__cb, R = cb.Transit.run, S = R.stops[0]; return { wait: S.wait.length, near: S.wait.every(p => Math.hypot(p.x - S.o.x, p.z - S.o.z) < 3), doors: R.doors }; });
  // pulled in: the doors open, they get on at the front
  await ev(() => window.__park(0));
  await step(0.3);
  const d2 = await ev(() => { const R = window.__cb.Transit.run; return { doors: R.doors, goto: R.stops[0].wait.filter(p => p.state === 'goto').length }; });
  await shot('transit-stop');
  for (let k = 0; k < 16; k++) { await step(0.5); if (await ev(() => window.__cb.Transit.run.i > 0)) break; }
  const e = await ev(() => { const cb = window.__cb, R = cb.Transit.run; return { i: R.i, aboard: R.aboard, riders: R.riders, fares: R.fares, doors: R.doors, toast: window.__toasts.slice(-1)[0], wp: cb.Game.waypoint && cb.Game.waypoint.name }; });
  ok('at the stop: riders waiting at the bench; pull in tight by it and stop and the doors open, they get on at the front and pay', d.wait >= 1 && d.near && !d.doors && d2.doors === 1 && d2.goto >= 1 && e.i === 1 && e.aboard === d.wait && e.riders === d.wait && Math.abs(e.fares - 2.75 * d.wait) < 0.01 && !e.doors && /Stop 1: /.test(e.toast || '') && /stop 2 of 6/.test(e.wp || ''), { d, d2, e });
  // the ride: a crash, slamming on the brakes, flying round a corner
  const f = await ev(() => {
    const cb = window.__cb, T = cb.Transit, R = T.run, v = R.v, s0 = R.score, n0 = window.__says.length;
    v.damage(40, null); T.comfort(R, v, 0.016);
    R.lastSp = 12; T.comfort(R, { speed: 6, health: R.hp, w: 0 }, 0.25);
    R.lastSp = 10; T.comfort(R, { speed: 10, health: R.hp, w: 0.8 }, 0.4);
    return { s0, s1: R.score, notes: R.notes, says: window.__says.slice(n0) };
  });
  ok('drive like there are people standing: a crash, hard braking and a fast corner all get complaints and cost the ride', f.s0 === 5 && f.s1 < 4.2 && f.notes.crash === 1 && f.notes.brake === 1 && f.notes.corner === 1 && f.says.length >= 3 && f.says.every(s => /^Rider: /.test(s)), f);
  // the rest of the route: stop by stop, then the end of the line
  for (let k = 1; k < 6; k++) {
    await ev((k) => window.__park(k, 60), k); await step(0.4);
    await ev((k) => window.__park(k), k);
    for (let q = 0; q < 16; q++) { await step(0.5); if (await ev((k) => !window.__cb.Transit.run || window.__cb.Transit.run.i > k, k)) break; }
  }
  const g = await ev(() => { const cb = window.__cb, S = cb.Transit.S(); return { run: !!cb.Transit.run, S, cash: cb.Save.d.cash, big: window.__bigs.slice(-1)[0] }; });
  ok('the end of the line: everyone off, the fares, a bonus for each stop on time, the pay', !g.run && g.S.routes === 1 && g.S.riders >= 6 && g.S.earned > 0 && g.cash === 1000 + g.S.earned && /End of the line \| \d+ riders · fares \$\d+ · on time at \d of 6/.test(g.big || ''), g);
  // the police after you: off the route
  const h0 = await ev(() => { const cb = window.__cb, r = { act: !!cb.Missions.active, job: cb.Missions.job && cb.Missions.job.kind, hopp: !!(cb.Hopp && cb.Hopp.on) }; cb.Missions.abortAll(null); r.t = cb.Transit.tryT(); r.run = !!cb.Transit.run; cb.Police.setHeat(1); return r; });
  await step(0.3);
  const h = await ev(() => { const cb = window.__cb; const r = { run: !!cb.Transit.run, toast: window.__toasts.slice(-1)[0] }; cb.Police.reset(); return r; });
  ok('the police after you and Bay Transit pulls you off the route', h0.run && !h.run && /pulled you off/.test(h.toast || ''), { h0, h });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
