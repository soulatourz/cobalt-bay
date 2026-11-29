// ---------- V165: Pelican Key ----------
// node test/play.mjs pelicanview
export async function pelicanview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 16.5; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Save.d.cash = 500; });
  // the island: level ground under the road, the bridge down onto it and up off it, the sea round it
  const L = await ev(() => {
    const cb = window.__cb, H = window.__cbHwy, PE = cb.PELICAN, x = cb.CW.x;
    return { mid: +cb.groundHeight(x, PE.z).toFixed(2), deckMid: H.deckAt(x, PE.z, 10), down: +H.deckAt(x, PE.road.z0 - 38, 10).toFixed(2), up: +H.deckAt(x, PE.road.z1 + 38, 10).toFixed(2),
      sea: +cb.groundHeight(PE.x + PE.rx * 1.3, PE.z).toFixed(2), lot: +cb.groundHeight((PE.lot.x0 + PE.lot.x1) / 2, (PE.lot.z0 + PE.lot.z1) / 2).toFixed(2), dist: cb.districtName(x, PE.z), lane: cb.CW.S.find(p => Math.abs(p.z - PE.z) < 3) };
  });
  ok('Pelican Key: level ground under the road, the bridge down onto it and back up, the sea round it', L.mid === 1.6 && L.deckMid === -Infinity && L.down > 1.6 && L.down < 6 && L.up > 1.6 && L.up < 6 && L.sea < -3 && L.lot === 1.6 && L.dist === 'Pelican Key' && L.lane && Math.abs(L.lane.y - 1.6) < 0.01, L);
  // from the air
  await ev(() => { const cb = window.__cb, PE = cb.PELICAN; cb.Player.place(PE.bar.x - 6, PE.bar.z - 6, 0); cb.CameraRig.update = () => { const C = cb.camera; C.position.set(PE.x + 160, 70, PE.z - 150); C.lookAt(PE.x, 0, PE.z + 10); }; });
  await step(2.5); await shot('island');
  // drive across: down off the bridge onto the island, across, and back up
  await ev(() => { const cb = window.__cb, x = cb.CW.x - 1.9, v = cb.Vehicles.spawn('sedan', x, 2120, 0, { y: 6.1 }); cb.Player.place(x, 2118, 0); cb.Game.enterVehicle(v); v.y = 6.1; v.vz = 18; cb.CameraRig.update = cb.CameraRig._u; window.__minY = 99; });
  let minY = 99, last = null;
  for (let k = 0; k < 26; k++) { await step(0.6, ['KeyW']); last = await ev(() => { const v = window.__cb.Player.vehicle; return { z: +v.z.toFixed(1), y: +v.y.toFixed(2), x: +v.x.toFixed(1), sp: +v.speed.toFixed(1) }; }); if (last.z > 2290 && last.z < 2430) minY = Math.min(minY, last.y); if (k === 7) await shot('across'); }
  ok('drive it: down onto the island at ground level, across, and back up onto the bridge', minY < 2.2 && minY > 1.2 && last.z > 2470 && last.y > 4, { minY, last });
  // the bar: a fish sandwich and a cold one
  const b = await ev(() => { const cb = window.__cb, PE = cb.PELICAN; cb.Game.exitVehicle && cb.Game.exitVehicle(true); cb.Player.place(PE.bar.x, PE.bar.z - 2.4, Math.PI); cb.Player.health = 50; return 1; });
  await step(0.6);
  await ev(() => { const cb = window.__cb, PE = cb.PELICAN; cb.Player.place(PE.bar.x, PE.bar.z - 2.4, 0); cb.CameraRig.update = () => { const C = cb.camera; C.position.set(PE.bar.x - 7, PE.PELICAN_Y || 4.2, PE.bar.z - 9); C.lookAt(PE.bar.x, 2.4, PE.bar.z); }; });
  await step(1); await shot('bar');
  const bar = await ev(() => { const cb = window.__cb, pr = cb.Pelican.prompt(k => k), c0 = cb.Save.d.cash, h0 = cb.Player.health, r = cb.Pelican.interact(); return { pr, r, paid: c0 - cb.Save.d.cash, hp: cb.Player.health - h0, peds: cb.Pelican.peds.length }; });
  ok('The Salty Pelican: the barman and a few at the bar; E: a fish sandwich and a cold one', /Salty Pelican/.test(bar.pr || '') && bar.r && bar.paid === 14 && bar.hp >= 39 && bar.peds >= 1, { b, bar });
  // bait here too; and you can fish off the causeway's rail
  const f = await ev(() => { const cb = window.__cb, PE = cb.PELICAN, S = cb.FISHING.stands.find(s => Math.abs(s.x - PE.bait.x) < 1 && Math.abs(s.z - PE.bait.z) < 1); cb.Player.place(cb.CW.x + 5.4, 2620, Math.PI / 2, 6); return { stand: !!S }; });
  await step(0.6);
  const f2 = await ev(() => { const cb = window.__cb, P = cb.Player, w = cb.Fishing.water(); return { y: +P.y.toFixed(2), water: w && w.kind }; });
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x - 6, P.y + 2.5, P.z - 8); C.lookAt(P.x + 6, P.y - 2, P.z + 2); }; });
  await step(0.6); await shot('rail');
  ok('a bait kiosk on the island; up on the causeway, at the rail, there\'s water to fish', f.stand && f2.y > 5 && f2.water === 'sea', { f, f2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
