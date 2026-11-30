// ---------- V225: valet at the Coral Crown ----------
// node test/play.mjs valetview
export async function valetview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 18; cb.Weather.force('clear');
    window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); };
    cb.Save.d.settings.tips = false; cb.Save.d.valet = null; cb.Save.d.cash = 1000;
    const V = cb.VALET; cb.Player.place(V.stand.x, V.stand.z + 0.5, Math.PI);
    window.__toStand = () => { const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); P.place(V.stand.x, V.stand.z + 0.5, Math.PI); };
    // a guest's car pulled up at the curb under the canopy
    window.__pull = () => { const W = cb.Valet.shift; const c = cb.Valet.arriveAt(W, V.curb.x, V.curb.z, null); c.v.h = V.curb.h; c.v.vx = c.v.vz = 0; return c; };
    window.__into = (v) => { const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); P.place(v.x + 2.5, v.z, 0); cb.Game.enterVehicle(v); };
  });
  await step(0.5);
  const a = await ev(() => { const cb = window.__cb, Va = cb.Valet, key = k => '[' + k + ']'; if (cb.Missions.active) cb.Missions.abortAll(null); const pr = Va.promptE(key), blip = Va.blips().map(b => b.name); const did = Va.interact(); return { pr, blip, did, on: !!Va.shift }; });
  ok('evenings at the Coral Crown: E at the valet stand under the canopy starts a shift', /Valet stand: work a shift/.test(a.pr || '') && a.blip.includes('Valet stand, the Coral Crown') && a.did && a.on, a);
  // a guest pulls up and hands over the keys
  await ev(() => { window.__c = window.__pull(); });
  await step(1.2);
  const b = await ev(() => { const cb = window.__cb, c = window.__c, T = cb.Valet.shift.task; return { state: c.state, ph: T.ph, haz: c.v.hazard, drv: c.v.driver, toast: window.__toasts.slice(-1)[0], guest: cb.Peds.list.filter(p => p.tag === 'valet' && !p.removed).map(p => p.state) }; });
  await shot('valet-keys');
  ok('a guest pulls up, gets out and goes into the hotel, leaving you the keys (hazards on)', b.state === 'yours' && b.ph === 'keys' && b.haz && b.drv === null && /hands you the keys/.test(b.toast || '') && b.guest.includes('goto'), b);
  // in, and off to the space the stand gives you
  await ev(() => window.__into(window.__c.v));
  await step(0.6);
  const c = await ev(() => { const cb = window.__cb, T = cb.Valet.shift.task, sp = T.sp, V = cb.VALET; return { ph: T.ph, sp: !!sp, d: sp && Math.round(Math.hypot(sp.x - V.stand.x, sp.z - V.stand.z)), wp: cb.Game.waypoint && cb.Game.waypoint.name }; });
  await ev(() => { const cb = window.__cb, T = cb.Valet.shift.task, sp = T.sp, v = window.__c.v; v.x = sp.x; v.z = sp.z; v.h = sp.h; v.vx = v.vz = 0; v.w = 0; v.y = cb.groundHeight(sp.x, sp.z); });
  await step(1.0);
  await ev(() => { window.__cb.Game.exitVehicle(true); });
  await step(0.5);
  const c2 = await ev(() => { const cb = window.__cb, W = cb.Valet.shift, c = window.__c; return { state: c.state, back: W.back, spCar: c.sp && c.sp.car === c.v, toast: window.__toasts.filter(t => /Parked/.test(t)).slice(-1)[0] }; });
  await ev(() => window.__toStand());
  await step(0.4);
  const c3 = await ev(() => { const cb = window.__cb, Va = cb.Valet, key = k => '[' + k + ']'; const pr = Va.promptE(key); Va.interact(); return { pr, task: !!Va.shift.task, tips: Va.shift.tips, toast: window.__toasts.slice(-1)[0] }; });
  ok('park it square in the space round the block, get out, run back to the stand: a tip for being quick', c.ph === 'park' && c.sp && c.d >= 40 && c.d <= 200 && /park it here/.test(c.wp || '') && c2.state === 'parked' && c2.back && c2.spCar && /Parked/.test(c2.toast || '') && /Back at the stand/.test(c3.pr || '') && !c3.task && c3.tips > 0 && /parked in \d+ s · tip \$\d+/.test(c3.toast || ''), { c, c2, c3 });
  // a guest wants it back
  await ev(() => { const cb = window.__cb; cb.Valet.depart(cb.Valet.shift, window.__c); });
  await step(0.3);
  const d = await ev(() => { const cb = window.__cb, T = cb.Valet.shift.task; return { kind: T.kind, ph: T.ph, wp: cb.Game.waypoint && cb.Game.waypoint.name, toast: window.__toasts.slice(-1)[0] }; });
  await ev(() => window.__into(window.__c.v));
  await step(0.4);
  await ev(() => { const cb = window.__cb, V = cb.VALET, v = window.__c.v; v.x = V.curb.x; v.z = V.curb.z; v.h = V.curb.h; v.vx = v.vz = 0; v.w = 0; window.__t0 = cb.Valet.shift.tips; });
  await step(0.6);
  await ev(() => { window.__cb.Game.exitVehicle(true); });
  for (let k = 0; k < 20; k++) { await step(0.5); if (await ev(() => !window.__cb.Valet.shift.task)) break; }
  const d2 = await ev(() => { const cb = window.__cb, v = window.__c.v; return { task: !!cb.Valet.shift.task, tip: cb.Valet.shift.tips - window.__t0, state: window.__c.state, mode: v.ai && v.ai.mode, drv: v.driver, toast: window.__toasts.filter(t => /thanks|scratch|DO to it/.test(t)).slice(-1)[0] }; });
  await shot('valet-handover');
  ok('a guest wants their car: fetch it, pull up under the canopy, hand it over; they tip and drive off', d.kind === 'out' && d.ph === 'fetch' && /Valet: .*car/.test(d.wp || '') && !d2.task && d2.tip > 0 && d2.state === 'gone' && d2.mode === 'traffic' && /thanks/.test(d2.toast || ''), { d, d2 });
  // a scrape costs most of it
  await ev(() => { window.__toStand(); window.__c = window.__pull(); });
  await step(1.2);
  await ev(() => window.__into(window.__c.v));
  await step(0.5);
  await ev(() => { const cb = window.__cb, T = cb.Valet.shift.task, sp = T.sp, v = window.__c.v; v.damage(140, null); v.x = sp.x; v.z = sp.z; v.h = sp.h; v.vx = v.vz = 0; v.w = 0; });
  await step(1.0);
  await ev(() => { window.__cb.Game.exitVehicle(true); });
  await step(0.4);
  await ev(() => window.__toStand());
  await step(0.3);
  const e = await ev(() => { const cb = window.__cb, Va = cb.Valet, t0 = Va.shift.tips; Va.interact(); return { tip: Va.shift.tips - t0, toast: window.__toasts.slice(-1)[0] }; });
  ok('bring it back with a scrape and the tip is mostly gone', /new scrape/.test(e.toast || '') && e.tip < 25, e);
  // a joyride: reported stolen, fired
  await ev(() => { window.__toStand(); window.__c = window.__pull(); });
  await step(1.2);
  await ev(() => window.__into(window.__c.v));
  await step(0.4);
  await ev(() => { const cb = window.__cb, v = window.__c.v; v.x += 450; v.vx = v.vz = 0; });
  await step(0.4);
  const f = await ev(() => { const cb = window.__cb; const r = { shift: !!cb.Valet.shift, heat: cb.Police.heatLevel, toast: window.__toasts.filter(t => /stolen/.test(t)).slice(-1)[0] }; cb.Police.reset(); return r; });
  ok('take a guest\'s car off on a joyride and it\'s reported stolen: fired, and the police are told', !f.shift && f.heat >= 1 && /reported the car stolen/.test(f.toast || ''), f);
  // a full shift
  const g = await ev(() => {
    const cb = window.__cb, Va = cb.Valet; if (cb.Game.player && cb.Player.vehicle) cb.Game.exitVehicle(true);
    window.__toStand(); cb.Police.reset(); if (cb.Missions.active) cb.Missions.abortAll(null); cb.Missions.endJob && cb.Missions.job && cb.Missions.endJob(false); Va.interact(); const W = Va.shift; if (!W) return { shift: false, noStart: true, toast: window.__toasts.slice(-1)[0] }; W.n = cb.VALET.cars; W.tips = 210; W.nextT = 0; const c0 = cb.Save.d.cash; Va.update(0.1);
    return { shift: !!Va.shift, paid: cb.Save.d.cash - c0, S: Va.S(), big: window.__bigs.slice(-1)[0] };
  });
  ok('six cars and the shift\'s over: $60 for the shift and the tips', !g.shift && g.paid === 270 && g.S.shifts === 1 && /Shift over \| 6 cars · tips \$210/.test(g.big || ''), g);
  const h = await ev(() => { const cb = window.__cb, Va = cb.Valet, r = {}; cb.Time.hour = 14; r.afternoon = Va.on(); cb.Time.hour = 0.5; r.late = Va.on(); cb.Time.hour = 2; r.closed = Va.on(); return r; });
  ok('evenings from four till one', !h.afternoon && h.late && !h.closed, h);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
