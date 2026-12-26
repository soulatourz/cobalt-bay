// ---------- V168: deep water: fishing from your boat, sharks ----------
// node test/play.mjs deepview
export async function deepview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 9.5; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Fishing.S().rod = true; cb.Fishing.S().cooler = []; });
  // out past the shelf in your boat, stopped: a line over the side
  const a = await ev(() => { const cb = window.__cb, v = cb.Vehicles.spawn('b_fisher', 1700, 2640, 0, {}); cb.Player.place(1700, 2638, 0); cb.Game.enterVehicle(v); v.vx = v.vz = 0; return { deep: cb.sharkWater(1700, 2640), city: cb.sharkWater(900, 1100) }; });
  await step(1.5);
  const b = await ev(() => { const cb = window.__cb, F = cb.Fishing; return { pr: F.boatPrompt(k => k), hold: F.holdE(), w: F.boatWater() }; });
  ok('out in deep water in your boat, stopped: E casts over the side (not the horn)', a.deep && !a.city && /Cast a line over the side · deep water/.test(b.pr || '') && b.hold && b.w && b.w.kind === 'deep', { a, b });
  await step(0.2, ['KeyE']);
  const c = await ev(() => { const cb = window.__cb, s = cb.Fishing.st; return s ? { ph: s.ph, boat: s.boat, kind: s.W.kind } : null; });
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x - 9, v.y + 4, v.z - 7); C.lookAt(v.x + 6, v.y, v.z + 1); }; });
  await step(1.2); await shot('boat');
  // a bite, the fight: a deep-water fish in the cooler
  await ev(() => { const cb = window.__cb, s = cb.Fishing.st; s.ph = 'wait'; s.bite = 0; });
  await step(0.3);
  await ev(() => { const cb = window.__cb, s = cb.Fishing.st; if (s && s.ph === 'bite') s.fish = { name: 'Mahi-mahi', kg: 9.5, v: 86, k: 0.5 }; });
  await step(0.15, ['KeyE']);
  for (let k = 0; k < 120; k++) {
    const st = await ev(() => { const s = window.__cb.Fishing.st; return s ? { ph: s.ph, tension: s.tension } : null; });
    if (!st) break;
    await step(0.25, st.tension > 0.6 ? [] : ['KeyE']);
  }
  const d = await ev(() => { const cb = window.__cb; return { cooler: cb.Fishing.S().cooler.slice(), st: !!cb.Fishing.st, deepKinds: cb.FISH_KINDS.deep.map(f => f[0]) }; });
  ok('a bite, the fight from the boat: a deep-water fish in the cooler', c && c.boat && c.kind === 'deep' && d.cooler.some(f => f.name === 'Mahi-mahi') && !d.st && d.deepKinds.includes('Blue marlin'), { c, d });
  // in the water out here, a shark comes: circles, and bites
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle && cb.Game.exitVehicle(true); cb.Player.place(1660, 2620, 0); cb.Player.health = 100; });
  await step(1.2);
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.Sharks.list.length = 0; cb.Sharks.list.push({ x: P.x + 14, z: P.z, y: -1.4, h: 0, sp: 3, L: 3, hp: 140, state: 'circle', t: 0, r: 14, ang: Math.PI / 2, turn: 0, dead: false, cool: 0, bled: 0 }); cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x - 10, 4.5, P.z - 12); C.lookAt(P.x + 4, -0.6, P.z + 2); }; });
  await step(2.5); await shot('shark');
  let bit = null;
  for (let k = 0; k < 20 && !bit; k++) { await step(0.5); bit = await ev(() => { const cb = window.__cb; return cb.Player.health < 100 ? { hp: Math.round(cb.Player.health), state: cb.Player.state } : null; }); }
  const sh = await ev(() => { const cb = window.__cb, s = cb.Sharks.list[0]; const r = s ? cb.Sharks.shot(s, 200) : 0; return { r, dead: s && s.dead, mesh: cb.Sharks.mesh.count }; });
  ok('swimming out here: a shark circles in and bites; shot, it dies', a.deep && bit && bit.hp < 100 && sh.r === 2 && sh.dead, { bit, sh });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
