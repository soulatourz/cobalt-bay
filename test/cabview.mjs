// ---------- V194: taking a cab ----------
// node test/play.mjs cabview
export async function cabview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 13; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 200;
    const n = cb.nearestNode(600, 400); cb.Player.place(n[0] * 80 + 11.5, n[1] * 80 + 30, 0);
  });
  await step(1.5);
  // the phone: Cobalt Cabs; call one
  const a = await ev(() => {
    const cb = window.__cb, rows = []; cb.Cabs.phoneRow({ closePhone() {} }, {}, (o, d) => rows.push([o.text, !!o.dis, d]));
    rows[0] && cb.Cabs.call();
    const v = cb.Cabs.car, P = cb.Player;
    return { rows, cab: !!v, type: v && v.type, d: v ? Math.round(Math.hypot(v.x - P.x, v.z - P.z)) : null, parked: v && v.parked, toast: window.__toasts.slice(-1)[0] };
  });
  ok('Cobalt Cabs in the phone: call one and it pulls up at the curb near you', a.rows.length === 1 && /call a cab/.test(a.rows[0][0]) && !a.rows[0][1] && a.cab && a.d < 70 && a.parked && /pulling up at the curb/.test(a.toast || ''), a);
  // to it: get in the back
  await ev(() => { const cb = window.__cb, v = cb.Cabs.car, [x, z] = v.local(-(v.t.Wd / 2 + 0.7), -0.4); cb.Player.place(x, z, v.h); });
  await step(0.5);
  const b = await ev(() => { const cb = window.__cb; const pr = cb.Cabs.promptE(k => k); cb.Game.waypoint = null; const n = cb.nearestNode(600, 400), w = cb.nearestNode(n[0] * 80 + 640, n[1] * 80 + 160); cb.Game.waypoint = { x: w[0] * 80, z: w[1] * 80, name: 'the waypoint test' }; const r = cb.Cabs.interact(); const open = document.getElementById('shop') ? getComputedStyle(document.getElementById('shop')).display : null; const ds = cb.Staff.dests(); return { pr, r, open, d0: ds[0] && ds[0].name, n: ds.length }; });
  ok('at its back door: E, and where to (the waypoint, home, the places you go), the fare shown', /Get in the back/.test(b.pr || '') && b.r && /waypoint/.test(b.d0 || ''), b);
  await ev(() => { const cb = window.__cb; if (cb.HUD.closeShop) cb.HUD.closeShop(); const d = cb.Staff.dests()[0]; window.__dest = d; cb.Cabs.startRide(d); });
  await step(10);
  const c = await ev(() => { const cb = window.__cb, R = cb.Cabs.ride, P = cb.Player; return R ? { riding: P.riding === R.v, sp: +R.v.speed.toFixed(1), m: Math.round(R.m), act: !!cb.Acts.cur } : null; });
  await shot('cab-ride');
  ok('in the back through the traffic, the meter running', c && c.riding && c.act && c.m > 30, c);
  // E: skip ahead, pay the fare
  const c0 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => window.__cb.Acts.skip());
  await step(1.5);
  const d = await ev(() => { const cb = window.__cb, P = cb.Player, D = window.__dest; return { ride: !!cb.Cabs.ride, foot: P.state, dist: Math.round(Math.hypot(P.x - D.x, P.z - D.z)), paid: window.__c0 - cb.Save.d.cash, cash: cb.Save.d.cash, toast: window.__toasts.slice(-3).join(' | '), rides: cb.Save.d.cabs.rides }; });
  d.paid = c0 - d.cash;
  ok('E skips ahead: out at the other end, the whole fare paid ($4 and $1.25 a hundred metres)', !d.ride && d.foot === 'foot' && d.dist < 70 && d.paid >= 8 && d.paid < 40 && /on the meter/.test(d.toast || '') && d.rides === 1, d);
  await step(4);
  const e = await ev(() => { const cb = window.__cb, L = cb.Cabs.leaving; return { n: L.length, moving: L.some(v => !v.removed && v.ai && v.ai.mode === 'route') }; });
  ok('and the cab goes off for its next fare', e.n >= 1 && e.moving, e);
  // let out early: what's on the meter
  await ev(() => { const cb = window.__cb; cb.Cabs.call(); const v = cb.Cabs.car, [x, z] = v.local(-(v.t.Wd / 2 + 0.7), -0.4); cb.Player.place(x, z, v.h); });
  await step(0.5);
  const f0 = await ev(() => { const cb = window.__cb, n = cb.nearestNode(cb.Player.x, cb.Player.z), w = cb.nearestNode(n[0] * 80 - 640, n[1] * 80 - 400); cb.Game.waypoint = { x: w[0] * 80, z: w[1] * 80, name: 'far' }; const d = cb.Staff.dests()[0]; cb.Cabs.startRide(d); return { c: cb.Save.d.cash, ok: !!cb.Cabs.ride }; });
  await step(5);
  await ev(() => window.__cb.Cabs.letOut());
  await step(1);
  const f = await ev(() => { const cb = window.__cb; return { ride: !!cb.Cabs.ride, foot: cb.Player.state, cash: cb.Save.d.cash, toast: window.__toasts.slice(-1)[0] }; });
  ok('Y lets you out where you are: just what\'s on the meter', f0.ok && !f.ride && f.foot === 'foot' && f0.c - f.cash >= 4 && f0.c - f.cash < 12, { f0, f });
  // not with the police after you
  const g = await ev(() => { const cb = window.__cb; cb.Police.setHeat(2); const rows = []; cb.Cabs.phoneRow({ closePhone() {} }, {}, (o, d) => rows.push([o.text, !!o.dis, d])); cb.Police.reset(); return rows[0]; });
  ok('not with the police after you', g && g[1] && /police/.test(g[2] || ''), g);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
