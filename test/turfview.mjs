// ---------- V179: gang turf ----------
// node test/play.mjs turfview
export async function turfview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 15; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 1000; cb.Arsenal.give('pistol', 200); cb.Arsenal.select('fists'); const Z = cb.Turf.zones[0]; cb.Player.place(80 + 9, 400 + 9, 0); window.__Z = Z; });
  await step(4);
  const a = await ev(() => {
    const cb = window.__cb, T = cb.Turf, Z = window.__Z, H = T.hang[0];
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); let drew = true; try { T.drawMap(g); T.drawMini(g, 0, 0, 1); } catch (e) { drew = String(e); }
    return { zones: T.zones.length, owner: T.owner(Z), at: T.zoneAt(cb.Player.x, cb.Player.z) && T.zoneAt(cb.Player.x, cb.Player.z).id, hang: T.hang.length, n: H && H.peds.length, gang: H && H.gang, hostile: H && H.hostile, drew, blips: T.blips().length, d: H ? Math.round(Math.hypot(H.x - cb.Player.x, H.z - cb.Player.z)) : null };
  });
  ok('eight zones, whose is whose on the map; in the Ironworks the Rust Line are on a corner nearby, minding their business', a.zones === 8 && a.owner === 'rust' && a.at === 'iron' && a.hang >= 1 && a.n >= 3 && a.gang === 'rust' && !a.hostile && a.drew === true && a.blips === 8, a);
  // walk up unarmed: nothing; with a gun out: they draw
  await ev(() => { const cb = window.__cb, H = cb.Turf.hang[0]; cb.Player.place(H.x + 5, H.z + 0.5, Math.atan2(-5, -0.5)); });
  await step(1.2);
  const b0 = await ev(() => window.__cb.Turf.hang[0].hostile);
  await ev(() => { const cb = window.__cb, H = cb.Turf.hang[0]; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(H.x + 9, 2.4, H.z + 6); C.lookAt(H.x, 1.2, H.z); }; });
  await step(0.4); await shot('corner');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; cb.Arsenal.select('pistol'); });
  await step(1.2);
  const b = await ev(() => { const cb = window.__cb, H = cb.Turf.hang[0]; return { hostile: H.hostile, armed: H.peds.filter(p => p.gunType).length, heat: cb.Police.heatLevel }; });
  ok('walk up to them unarmed and nothing happens; with a gun out they draw on you', !b0 && b.hostile, { b0, b });
  // drop three of them: a turf war; the police stay out of it
  await ev(() => { const cb = window.__cb, H = cb.Turf.hang[0]; H.peds.filter(p => !p.dead).slice(0, 3).forEach(p => p.shot(999, 'torso', 0, 0, 0, 1, cb.Player, cb.WEAPONS.pistol)); });
  await step(0.6);
  const c = await ev(() => { const cb = window.__cb, W = cb.Turf.war; return { war: !!W, zone: W && W.Z.id, gang: W && W.gang, heat: cb.Police.heatLevel, big: window.__bigs.slice(-1)[0] }; });
  ok('three of them down on their turf: a turf war in the Ironworks, and no police', c.war && c.zone === 'iron' && c.gang === 'rust' && c.heat === 0 && /Turf war/.test(c.big || ''), c);
  // fight it out: three waves, on foot and by car (here, the test shoots them down as they come)
  let waves = 0, shotW = false;
  for (let k = 0; k < 120; k++) {
    await ev(() => { const cb = window.__cb; cb.Player.health = 100; cb.Player.armor = 100; });
    await step(0.5);
    const r = await ev(() => {
      const cb = window.__cb, W = cb.Turf.war; if (!W) return { done: true };
      for (const v of W.cars) if (!v.removed && !v.dead && v.ai && !v.ai.dropped) { v.x = cb.Player.x + 20; v.z = cb.Player.z + 4; cb.Crews.drop(v); }
      const alive = W.peds.filter(p => !p.dead && !p.removed);
      return { wave: W.wave, alive: alive.length, ids: alive.map(p => p.id) };
    });
    if (r.done) break;
    waves = Math.max(waves, r.wave);
    if (r.alive && !shotW && r.wave >= 1) { shotW = true; await shot('war'); }
    if (r.alive) await ev(() => { const cb = window.__cb, W = cb.Turf.war; for (const p of W.peds) if (!p.dead && !p.removed && Math.random() < 0.6) p.shot(999, 'torso', 0, 0, 0, 1, cb.Player, cb.WEAPONS.pistol); });
  }
  const d = await ev(() => { const cb = window.__cb, T = cb.Turf, Z = window.__Z; return { war: !!T.war, owner: T.owner(Z), S: T.S(), heat: cb.Police.heatLevel, big: window.__bigs.slice(-1)[0] }; });
  ok('through all three waves (cars too): the Ironworks are yours, and still no police', waves === 3 && !d.war && d.owner === 'you' && d.S.taken === 1 && d.heat === 0 && /Turf taken/.test(d.big || ''), { waves, d });
  // your own crew on its corners; it pays every morning
  await step(4);
  const e = await ev(() => { const cb = window.__cb, T = cb.Turf; const mine = T.hang.filter(H => H.gang === 'you'); const c0 = cb.Save.d.cash; cb.Save.d.day = (cb.Save.d.day || 0) + 1; return { mine: mine.length, c0 }; });
  await step(0.3);
  const e2 = await ev(() => ({ cash: window.__cb.Save.d.cash, toast: window.__toasts.filter(t => /turf brought in/.test(t)).slice(-1)[0] }));
  ok('your crew on the corners now, and the morning brings in $200', e.mine >= 1 && e2.cash - e.c0 === 200 && /\$200/.test(e2.toast || ''), { e, e2 });
  await ev(() => { const cb = window.__cb; cb.Game.openMap && cb.Game.openMap(); });
  await wait(600); await shot('map');
  await ev(() => { const cb = window.__cb; cb.Game.closeMap && cb.Game.closeMap(); });
  await step(0.3);
  // they come back for it; you walk away: it's theirs again
  await ev(() => { const cb = window.__cb, T = cb.Turf; T.startWar(window.__Z, 'rust', true); });
  await step(3);
  const f0 = await ev(() => { const W = window.__cb.Turf.war; return { war: !!W, defend: W && W.defend, wave: W && W.wave }; });
  await ev(() => { const cb = window.__cb; cb.Player.place(900, 300, 0); });
  await step(12);
  const f = await ev(() => { const cb = window.__cb, T = cb.Turf; return { war: !!T.war, owner: T.owner(window.__Z), lost: T.S().lost, big: window.__bigs.slice(-1)[0] }; });
  ok('the Rust Line hit your turf; leave them to it and it\'s theirs again', f0.war && f0.defend && f0.wave >= 1 && !f.war && f.owner === 'rust' && f.lost === 1 && /Turf lost/.test(f.big || ''), { f0, f });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
