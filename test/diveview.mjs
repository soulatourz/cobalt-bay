// ---------- V181: wreck diving ----------
// node test/play.mjs diveview
export async function diveview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; if (cb.Bikers) cb.Bikers.t = 9999; if (cb.Sharks) cb.Sharks.list && (cb.Sharks.off = true); cb.Save.d.cash = 2000; const h = cb.Snorkel.hutAsk; cb.Player.place(h.x, h.z, 0); });
  await step(2);
  const a = await ev(() => { const cb = window.__cb, D = cb.Dive; return { sites: D.sites.map(W => ({ id: W.id, depth: +(cb.WATER_Y - W.y).toFixed(1), x: Math.round(W.x), z: Math.round(W.z) })), blips: D.blips().length, pr: cb.Snorkel.prompt(k => k) }; });
  ok('three wrecks on the bottom (each well under the surface), on the map; the snorkel hut offers scuba', a.sites.length === 3 && a.sites.every(s => s.depth > 3) && a.blips === 3 && /scuba/.test(a.pr || ''), a);
  const b = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash; cb.Snorkel.interact(); const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : []; const it = items.find(i => i.id === 'scuba'); if (it) cb.HUD.buy(it); if (cb.HUD.shopOpen) cb.HUD.closeShop(); return { items: items.map(i => i.name), paid: c0 - cb.Save.d.cash, scuba: cb.Dive.scuba }; });
  ok('at the snorkel hut: mask and fins, or a scuba kit for the day ($150)', b.paid === 150 && b.scuba && b.items.length === 2, b);
  // out to the Salt Sparrow, under: the current leaves you be, the tank lasts
  await ev(() => { const cb = window.__cb, W = cb.Dive.sites[0], P = cb.Player; P.place(W.x + W.B / 2 + 4, W.z - 3, -Math.PI / 2); P.y = cb.WATER_Y - 1; cb.Swim.enter(P, cb.WATER_Y, 3); P.sw.under = true; P.sw.dive = 3; cb.CameraRig.yaw = Math.PI / 2; cb.CameraRig.pitch = 0.35; });
  await step(1.5);
  const c0 = await ev(() => { const cb = window.__cb, P = cb.Player; return { st: P.state, under: P.sw && P.sw.under, x: +P.x.toFixed(1), z: +P.z.toFixed(1), y: +P.y.toFixed(1), built: cb.Dive.built.size, site: cb.Dive.site && cb.Dive.site.id, uw: cb.Underwater.on }; });
  await shot('wreck');
  await ev(() => { const cb = window.__cb; cb.Player.sw.dive = 3; });
  await step(20, ['ControlLeft']);
  const c = await ev(() => { const cb = window.__cb, P = cb.Player; return { st: P.state, breath: +(P.sw ? P.sw.breath : 0).toFixed(2), x: +P.x.toFixed(1), z: +P.z.toFixed(1), y: +P.y.toFixed(1) }; });
  ok('swimming at the wreck, under, with the scuba: twenty seconds down and the tank\'s barely touched', c0.st === 'swim' && c0.built >= 1 && c0.site === 'sparrow' && c.st === 'swim' && c.breath > 0.85, { c0, c });
  await ev(() => { const cb = window.__cb, P = cb.Player, W = cb.Dive.sites[0]; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(W.x + 9, W.y + 3.2, W.z + 8); C.lookAt(W.x, W.y + 1.2, W.z); }; });
  await step(0.4); await shot('wreck-close');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  // what's down there: swim to it and it's yours
  const d0 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => { const cb = window.__cb, P = cb.Player, L = cb.Dive.sites[0].loot[1]; P.x = L.x + 0.6; P.z = L.z; P.y = L.y - 1; P.sw.under = true; P.sw.dive = Math.max(0.5, cb.WATER_Y - 0.55 - (L.y - 0.04)); P.sw.pelvis = P.y + 0.96 * P.rig.S; });
  await step(0.3);
  const d = await ev(() => { const cb = window.__cb; return { found: cb.Dive.S().found, cash: cb.Save.d.cash, big: window.__bigs.slice(-1)[0] }; });
  ok('swim up to it under water: found, bought on the spot ($600)', d.found.includes('sparrow:1') && d.cash - d0 === 600 && /Found it/.test(d.big || ''), { d0, d });
  // the hull keeps you out
  const e = await ev(() => { const cb = window.__cb, W = cb.Dive.sites[0], st = { x: W.x + 0.2, z: W.z }; const hit = cb.resolveCircle ? cb.resolveCircle(st, 0.34, W.y + 0.5, null) : null; return { hit: !!hit, moved: +Math.hypot(st.x - W.x - 0.2, st.z - W.z).toFixed(2) }; });
  ok('the hull is solid: you swim round it, not through it', e.hit && e.moved > 0.5, e);
  // a boat out at the Coral Queen: stopped, over the side; back aboard from the water
  await ev(() => { const cb = window.__cb, W = cb.Dive.sites[2], P = cb.Player; cb.Swim.leave && P.state === 'swim' && cb.Swim.leave(P); const v = cb.Vehicles.spawn('speedboat', W.x + 12, W.z, 0, {}); v.y = cb.WATER_Y; P.place(W.x + 12, W.z - 2, 0); cb.Game.enterVehicle(v); window.__boat = v; });
  await step(1);
  const f = await ev(() => { const cb = window.__cb, v = window.__boat; v.vx = v.vz = 0; cb.Game.exitVehicle(); const P = cb.Player; return { st: P.state, inBoat: P.vehicle === v, d: +Math.hypot(P.x - v.x, P.z - v.z).toFixed(1) }; });
  await step(1.5);
  await shot('overside');
  await step(0.2, ['KeyF']); await step(0.5);
  const f2 = await ev(() => { const cb = window.__cb; return { st: cb.Player.state, back: cb.Player.vehicle === window.__boat }; });
  ok('stopped out at sea with the kit: F goes over the side into the water; F by the boat climbs back aboard', f.st === 'swim' && !f.inBoat && f.d < 4 && f2.back, { f, f2 });
  // all nine
  const g = await ev(() => { const cb = window.__cb, D = cb.Dive, S = D.S(); S.found = ['sparrow:0', 'sparrow:1', 'sparrow:2', 'marisol:0', 'marisol:1', 'marisol:2', 'queen:0', 'queen:1']; const c0 = cb.Save.d.cash; const W = D.sites[2]; D.take(W, W.loot[2]); return { n: S.found.length, bonus: S.bonus, got: cb.Save.d.cash - c0 }; });
  ok('all nine finds from the three wrecks: a $5,000 bonus on top', g.n === 9 && g.bonus && g.got === 5600, g);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
