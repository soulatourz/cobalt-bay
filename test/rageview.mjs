// ---------- V205: road rage and fender-benders ----------
// node test/play.mjs rageview
export async function rageview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.Save.d.cash = 2000; cb.RoadRage.ambT = 1e9;
    // a straight run of road: three blocks east from a node
    let n = null;
    for (let i = 4; i < 30 && !n; i++) for (let j = 4; j < 16 && !n; j++) { const ok3 = k => cb.nodeNeighbors(i + k, j).some(([p, q]) => p === i + k + 1 && q === j); if (cb.nodeValid(i, j) && ok3(0) && ok3(1) && ok3(2) && cb.landAt(i * 80 + 120, j * 80) && /Old Quarter|Midtown|Southgate|Northridge/.test(cb.districtName(i * 80 + 120, j * 80) || '')) n = [i, j]; }
    window.__route = [n, [n[0] + 1, n[1]], [n[0] + 2, n[1]], [n[0] + 3, n[1]]];
    for (const v of [...cb.Vehicles.list]) if (!v.isPlayer && Math.abs(v.z - n[1] * 80) < 20 && v.x > n[0] * 80 - 20 && v.x < n[0] * 80 + 260) v.remove();
    // along the lane: a point t of the way along the route's lane path
    window.__lane = (ai, t) => { const P = ai.path, L = []; let tot = 0; for (let k = 1; k < P.length; k++) { const l = Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z); L.push(l); tot += l; } let d = t * tot; for (let k = 1; k < P.length; k++) { if (d <= L[k - 1]) { const f = d / L[k - 1]; return { x: P[k - 1].x + (P[k].x - P[k - 1].x) * f, z: P[k - 1].z + (P[k].z - P[k - 1].z) * f, h: Math.atan2(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z) }; } d -= L[k - 1]; } return P[P.length - 1]; };
    window.__mk = (type, t) => { const v = cb.Vehicles.spawn(type, n[0] * 80, n[1] * 80, Math.PI / 2); cb.Traffic.makeTrafficAI(v, window.__route.map(q => q.slice())); const q = window.__lane(v.ai, t); v.x = q.x; v.z = q.z; v.h = q.h; v.y = cb.groundHeight(q.x, q.z); v.ai.seg = 1; return v; };
    const me = window.__mk('sedan', 0.08); me.ai = null; me.driver = null; cb.Player.place(me.x + 3, me.z, 0); cb.Game.enterVehicle(me); window.__me = me;
    const b = window.__mk('compact', 0.08); const q = window.__lane(b.ai, 0.08); const f = { x: Math.sin(q.h), z: Math.cos(q.h) }; b.x = me.x + f.x * 6.5; b.z = me.z + f.z * 6.5; b.h = me.h; b.ai.hold = 3; window.__b = b;
    cb.RAGE.flee = 0; cb.RAGE.confront = 1;
  });
  await step(1);
  // a bump: they stop and come to your window
  await ev(() => { const cb = window.__cb; cb.RoadRage.cool = 0; window.__b.damage(30, window.__me); });
  const a0 = await ev(() => { const I = window.__cb.RoadRage.inc; return { kind: I && I.kind, hz: window.__b.hazard }; });
  let a = null;
  for (let k = 0; k < 20; k++) { await step(0.5); a = await ev(() => { const cb = window.__cb, I = cb.RoadRage.inc; return { st: I && I.st, out: !!(I && I.p && !I.p.removed), hide: window.__b.hideDriver, barks: cb.Brain.barkLog.slice(-3).map(b => b.text) }; }); if (a.st === 'window') break; }
  await step(2.5);
  await ev(() => { const cb = window.__cb, I = cb.RoadRage.inc, p = I.p, me = window.__me; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera, fx = Math.sin(me.h), fz = Math.cos(me.h); C.position.set(me.x + fx * 3.5 - fz * 4.5, me.y + 1.9, me.z + fz * 3.5 + fx * 4.5); C.lookAt(p.x, p.y + 1.2, p.z); C.updateMatrixWorld(); }; });
  await step(0.05); await shot('road-rage-window');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  let a2 = null;
  for (let k = 0; k < 40; k++) { await step(0.5); a2 = await ev(() => ({ inc: !!window.__cb.RoadRage.inc, hide: window.__b.hideDriver, hz: window.__b.hazard, hold: window.__b.ai && window.__b.ai.hold })); if (!a2.inc) break; }
  ok('bump someone: hazards on, they get out and come to your window shouting, then give up and drive on', a0.kind === 'confront' && a0.hz && a.st === 'window' && a.barks.length > 0 && !a2.inc && !a2.hide && !a2.hz && !a2.hold, { a0, a, a2 });
  // get out: they want paying
  await ev(() => { const cb = window.__cb; cb.RoadRage.cool = 0; window.__b.ai.hold = 0; window.__b.damage(30, window.__me); });
  for (let k = 0; k < 6; k++) await step(0.5);
  await ev(() => { window.__cb.Game.exitVehicle(true); });
  let b = null;
  for (let k = 0; k < 30; k++) { await step(0.5); b = await ev(() => { const cb = window.__cb, I = cb.RoadRage.inc; return { st: I && I.st, pr: cb.RoadRage.promptE(k => k), fee: I && I.fee }; }); if (b.st === 'demand') break; }
  const b2 = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash, r = cb.RoadRage.interact(); return { r, paid: c0 - cb.Save.d.cash, st: cb.RoadRage.inc && cb.RoadRage.inc.st }; });
  ok('get out and they want money for the damage: E pays it and they go back to their car', b.st === 'demand' && /Pay for the damage/.test(b.pr || '') && b2.r && b2.paid === b.fee && b2.st === 'back', { b, b2 });
  for (let k = 0; k < 40; k++) { await step(0.5); if (!(await ev(() => !!window.__cb.RoadRage.inc))) break; }
  // a tough one, and you won't pay
  await ev(() => { const cb = window.__cb, me = window.__me; cb.Player.place(me.x + 2.5, me.z, 0); cb.Game.enterVehicle(me); });
  await step(1);
  await ev(() => { const cb = window.__cb, me = window.__me; cb.RoadRage.cool = 0; window.__b.ai.hold = 0; window.__b.damage(30, me); cb.RoadRage.inc.tough = true; });
  for (let k = 0; k < 6; k++) await step(0.5);
  await ev(() => { window.__cb.Game.exitVehicle(true); });
  let c = null;
  for (let k = 0; k < 60; k++) { await step(0.5); c = await ev(() => { const cb = window.__cb, I = cb.RoadRage.inc; return { st: I && I.st, pst: I && I.p && I.p.state }; }); if (c.st === 'fight') break; }
  ok('a tough one, and you won\'t pay: they take a swing at you', c.st === 'fight' && c.pst === 'fight', c);
  await ev(() => { const cb = window.__cb, I = cb.RoadRage.inc; if (I) { I.p.aggro = 0; cb.RoadRage.release(); } });
  // one who loses it
  await ev(() => { const cb = window.__cb, me = window.__me; cb.Player.place(me.x + 2.5, me.z, 0); cb.Game.enterVehicle(me); });
  await step(1);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Police.pending.length = 0; cb.RAGE.confront = 0; cb.RoadRage.cool = 0; window.__b.ai.hold = 0; window.__b.damage(30, window.__me); });
  await step(1);
  const d = await ev(() => { const cb = window.__cb, I = cb.RoadRage.inc; return { kind: I && I.kind, mode: window.__b.ai && window.__b.ai.mode, toast: window.__toasts.slice(-1)[0] }; });
  await ev(() => { const cb = window.__cb, me = window.__me; me.x += 260; me.y = cb.groundHeight(me.x, me.z); me.vx = me.vz = 0; });
  await step(1);
  const d2 = await ev(() => ({ inc: !!window.__cb.RoadRage.inc, toast: window.__toasts.slice(-1)[0], mode: window.__b.ai && window.__b.ai.mode }));
  ok('some lose it and come after you, ramming, till you get away', d.kind === 'chase' && d.mode === 'hunt' && /coming after you/.test(d.toast || '') && !d2.inc && /lost them/.test(d2.toast || '') && d2.mode === 'leave', { d, d2 });
  // the city's own: a fender-bender ahead
  await ev(() => { const cb = window.__cb; window.__b.remove(); const me = window.__me, q = window.__lane({ path: window.__mk('sedan', 0).ai.path }, 0.05); me.x = q.x; me.z = q.z; me.h = q.h; me.y = cb.groundHeight(q.x, q.z); me.vx = me.vz = 0; window.__a = window.__mk('suv', 0.5); for (const v of [...cb.Vehicles.list]) if (v !== window.__a && !v.isPlayer && v.ai && v.ai.mode === 'traffic' && Math.hypot(v.x - me.x, v.z - me.z) < 200 && v !== me) { if (Math.hypot(v.x - window.__a.x, v.z - window.__a.z) > 1) v.remove(); } });
  await step(0.3);
  const e0 = await ev(() => { const cb = window.__cb, r = cb.RoadRage.stage(), S = cb.RoadRage.scene; if (S) window.__a = S.a; return { r, a: !!(S && S.a && S.b), hz: S && S.a.hazard && S.b.hazard, d: S && +Math.hypot(S.a.x - S.b.x, S.a.z - S.b.z).toFixed(1) }; });
  for (let k = 0; k < 8; k++) await step(0.5);
  const e = await ev(() => { const cb = window.__cb, S = cb.RoadRage.scene; return { st: S && S.st, ps: S ? S.ps.filter(p => p && !p.removed).length : 0, blip: cb.RoadRage.blips().length, barks: cb.Brain.barkLog.slice(-4).map(b => b.text) }; });
  // walk up and break it up
  await ev(() => { const cb = window.__cb, S = cb.RoadRage.scene, p = S.ps[0]; cb.Game.exitVehicle(true); cb.Player.place(p.x + 1.5, p.z + 0.5, 0); });
  await step(0.5);
  await ev(() => { const cb = window.__cb, S = cb.RoadRage.scene, p = S.ps[0], A = S.a; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(p.x - Math.cos(A.h) * 7, p.y + 2.4, p.z + Math.sin(A.h) * 7); C.lookAt(p.x, p.y + 1, p.z); C.updateMatrixWorld(); }; });
  await step(0.05); await shot('fender-bender');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  const f = await ev(() => { const cb = window.__cb, pr = cb.RoadRage.promptE(k => k), r = cb.RoadRage.interact(); return { pr, r, st: cb.RoadRage.scene && cb.RoadRage.scene.st }; });
  for (let k = 0; k < 50; k++) { await step(0.5); if (!(await ev(() => !!window.__cb.RoadRage.scene))) break; }
  const f2 = await ev(() => { const cb = window.__cb; return { scene: !!cb.RoadRage.scene, a: window.__a.hideDriver, hz: window.__a.hazard, hold: window.__a.ai && window.__a.ai.hold }; });
  ok('now and then a fender-bender ahead: two cars nose to tail, hazards on, the drivers out arguing; break it up and they drive on', e0.r && e0.a && e0.hz && e0.d < 6 && e.st === 'argue' && e.ps === 2 && e.blip === 1 && e.barks.length > 0 && /Break it up/.test(f.pr || '') && f.r && f.st === 'part' && !f2.scene && !f2.a && !f2.hz && !f2.hold, { e0, e, f, f2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
