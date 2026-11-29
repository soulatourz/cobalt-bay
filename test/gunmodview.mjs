// ---------- V182: attachments and the rocket launcher ----------
// node test/play.mjs gunmodview
export async function gunmodview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 13; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 60000; cb.Save.d.story = 12; cb.Arsenal.give('pistol', 60); cb.Arsenal.give('rifle', 120); const g = cb.City.places.gunshop; cb.Player.place(g.x, g.z + 3, 0); });
  await step(1.5);
  // Sal's list: the rocket launcher, the attachments for the guns you have
  const a = await ev(() => {
    const cb = window.__cb; cb.HUD.openShop('arms'); const items = cb.HUD.shopItems || [];
    const want = ['mod:pistol:sup', 'mod:rifle:ext', 'mod:rifle:scope'], got = [];
    for (const id of want) { const it = (cb.HUD.shopItems || []).find(i => i.id === id); if (it) { cb.HUD.buy(it); got.push(id); } }
    const c0 = cb.Save.d.cash;
    const r = (cb.HUD.shopItems || []).find(i => i.id === 'rpg'); if (r) cb.HUD.buy(r);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    return { ids: items.map(i => i.id), got, rpgPaid: c0 - cb.Save.d.cash, rpg: cb.Arsenal.owned('rpg'), rockets: cb.Arsenal.ammo('rpg'), mods: cb.Save.d.mods, cash: cb.Save.d.cash };
  });
  ok('Rook Outfitters: a rocket launcher, and attachments for the guns you own (a suppressor, an extended magazine, a scope)', a.ids.includes('rpg') && a.ids.includes('mod:pistol:sup') && a.ids.includes('mod:smg:sup') === false && a.got.length === 3 && a.rpg && a.rockets === 4 && a.rpgPaid === 14000 && a.mods.pistol.sup && a.mods.rifle.ext && a.mods.rifle.scope, a);
  // the numbers change: the rifle holds 45, the pistol's quiet
  const b = await ev(() => { const cb = window.__cb, A = cb.Arsenal; cb.Save.d.carry = 'rifle'; A.select('rifle'); A.reload('rifle'); const r = { mag: A.mag.rifle, scope: !!A.w.scope, fov: A.w.scopeFov }; A.select('pistol'); A.reload('pistol'); return { r, p: { silent: !!A.w.silent, sound: A.w.sound, mag: A.mag.pistol } }; });
  ok('the extended magazine: the rifle holds 45; the suppressed pistol is quiet', b.r.mag === 45 && b.r.scope && b.p.silent && b.p.sound === 'suppressed' && b.p.mag === 12, b);
  // suppressed shots on a street: nobody calls it in
  await ev(() => { const cb = window.__cb; cb.Police.reset(); const P = cb.Player; P.place(5 * 80 + 9, 5 * 80 + 30, 0); });
  await step(1);
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.1; P.aiming = true; });
  for (let k = 0; k < 4; k++) { await ev(() => { const cb = window.__cb, P = cb.Player; P.aimPt.set(P.x, P.y + 1.2, P.z + 20); P.shoot(cb.Arsenal.w); }); await step(0.4); }
  await step(2);
  const c = await ev(() => ({ heat: window.__cb.Police.heatLevel, mag: window.__cb.Arsenal.mag.pistol }));
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x + 1.6, P.y + 1.7, P.z + 1.2); C.lookAt(P.x, P.y + 1.3, P.z + 0.4); }; });
  await step(0.3); await shot('suppressed');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  ok('four suppressed shots down a street: no wanted level', c.heat === 0 && c.mag === 8, c);
  // the scope: aim the rifle and you look through it
  await ev(() => { const cb = window.__cb; cb.Save.d.carry = 'rifle'; cb.Arsenal.select('rifle'); });
  await step(0.6);
  for (let k = 0; k < 6; k++) { await step(0.25, ['KeyK']); }
  const d = await ev(() => { const cb = window.__cb, P = cb.Player; return { scoped: P.scoped, aiming: P.aiming, fov: +cb.camera.fov.toFixed(1) }; });
  ok('aim the scoped rifle and you look through the scope', d.fov < 40 || d.scoped, d);
  if (d.scoped) await shot('scope');
  // the rocket launcher at a parked car
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.Police.reset(); const v = cb.Vehicles.spawn('sedan', P.x, P.z + 30, Math.PI / 2, { parked: true }); window.__tgt = v; cb.Save.d.carry = 'rpg'; cb.Arsenal.select('rpg'); cb.Arsenal.reload('rpg'); });
  await step(0.8);
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x + 1.8, P.y + 1.8, P.z - 1.4); C.lookAt(P.x, P.y + 1.4, P.z + 2); }; });
  await step(0.3); await shot('rpg');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  const e0 = await ev(() => { const cb = window.__cb, P = cb.Player, v = window.__tgt; const n0 = cb.Armor.shells.length; P.aimPt.set(v.x, v.y + 0.8, v.z); P.shoot(cb.Arsenal.w); return { shells: cb.Armor.shells.length - n0, rockets: cb.Arsenal.ammo('rpg'), hp0: v.health | 0 }; });
  await step(1.5);
  const e = await ev(() => { const v = window.__tgt; return { dead: v.dead, hp: v.health | 0, heat: window.__cb.Police.heatLevel }; });
  ok('the rocket launcher: a rocket down the street, and the car it hits goes up', e0.shells === 1 && e0.rockets === 3 && (e.dead || e.hp < e0.hp0 - 400), { e0, e });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
