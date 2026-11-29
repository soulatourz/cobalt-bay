// ---------- V191: the Ridge Gun Club ----------
// node test/play.mjs gunclubview
export async function gunclubview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 11; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 1000;
    const A = cb.GunClub.askAt; cb.Player.place(A.x, A.z + 0.5, Math.PI);
    window.__arms0 = JSON.stringify({ p: cb.Save.d.arms.pistol, r: cb.Save.d.arms.rifle, s: cb.Save.d.arms.shotgun, cur: cb.Arsenal.cur });
  });
  await step(1.5);
  const a = await ev(() => { const cb = window.__cb, G = cb.GunClub; return { officer: !!G.officer && !G.officer.removed, pr: G.prompt(k => k), blip: G.blips().length, plates: G.plates.length, pops: G.pops.length }; });
  await shot('gunclub');
  ok('the Ridge Gun Club by day: the officer at the hut, E for the first challenge (plates, a pistol lent you)', a.officer && /Ridge Gun Club: Plates/.test(a.pr || '') && /pistol lent you/.test(a.pr) && a.blip === 1 && a.plates === 8 && a.pops === 6, a);
  // shoot: aim from your eyes at a target, fire
  const fireAt = async (which) => ev((which) => {
    const cb = window.__cb, G = cb.GunClub, P = cb.Player, W = cb.Arsenal.w, mx = P.x, my = P.y + 1.5, mz = P.z - 0.4;
    let n = 0;
    if (which === 'plates') for (const p of G.plates) if (!p.down) { cb.Shots.fire(P, W, mx, my, mz, p.x, p.y, p.z, 0, {}); n++; }
    if (which === 'long') for (const q of G.pops) if (q.want && !q.hit && q.up > 0.6) { cb.Shots.fire(P, W, mx, my, mz, q.x, q.y, q.z, 0, {}); n++; }
    if (which === 'clays') for (const c of G.clays) if (!c.done) { cb.Shots.fire(P, W, mx, my, mz, c.x, c.y, c.z, 0.02, {}); n++; }
    return n;
  }, which);
  // plates
  const b0 = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash; cb.GunClub.interact(); return { paid: c0 - cb.Save.d.cash, cur: cb.Arsenal.cur, on: !!cb.GunClub.on, ammo: cb.Arsenal.ammo('pistol') }; });
  await step(3.3);
  // (shots on the line don't go to the police)
  const cr = await ev(() => { const cb = window.__cb, P0 = cb.Police.crime; let n = 0; cb.Police.crime = (...a) => { n++; return P0.apply(cb.Police, a); }; try { cb.Player.shoot(cb.Arsenal.w); } catch (e) { return { err: String(e) }; } cb.Police.crime = P0; return { n }; });
  await step(0.6);
  const fired = await fireAt('plates');
  await step(0.5); await shot('gunclub-plates');
  const b = await ev(() => { const cb = window.__cb, S = cb.Save.d.range; return { down: cb.GunClub.plates.filter(p => p.down).length, best: S.best.plates, big: window.__bigs.slice(-1)[0] }; });
  await step(2.5);
  const b2 = await ev(() => { const cb = window.__cb; return { on: !!cb.GunClub.on, cash: cb.Save.d.cash, arms: JSON.stringify({ p: cb.Save.d.arms.pistol, r: cb.Save.d.arms.rifle, s: cb.Save.d.arms.shotgun, cur: cb.Arsenal.cur }) === window.__arms0 }; });
  ok('plates: $50, a pistol lent you, eight down fast: gold ($500); the gun goes back after, yours as it was', b0.paid === 50 && b0.cur === 'pistol' && b0.on && fired === 8 && b.down === 8 && b.best.medal === 3 && /^Gold/.test(b.big || '') && !b2.on && b2.cash === 1000 - 50 + 500 && b2.arms, { b0, fired, b, b2 });
  ok('shots on the line don\'t bring the police', cr.n === 0, cr);
  // long range: six pop-ups one at a time
  const c0 = await ev(() => { const cb = window.__cb, A = cb.GunClub.askAt; cb.Player.place(A.x, A.z + 0.5, Math.PI); return cb.GunClub.prompt(k => k); });
  await ev(() => window.__cb.GunClub.interact());
  await step(3.3);
  for (let k = 0; k < 90; k++) { await step(0.25); await fireAt('long'); const on = await ev(() => !!window.__cb.GunClub.on && !window.__cb.GunClub.on.done); if (!on) break; if (k === 8) await shot('gunclub-long'); }
  const c = await ev(() => { const cb = window.__cb; return { best: cb.Save.d.range.best.long, cur: cb.Arsenal.cur, big: window.__bigs.slice(-1)[0] }; });
  ok('long range with a rifle: six targets popping up one at a time out to sixty metres; all six hit is gold', /Long range/.test(c0 || '') && c.best && c.best.score === 6 && c.best.medal === 3, { c0, c });
  await step(2.5);
  // clays
  await ev(() => { const cb = window.__cb, A = cb.GunClub.askAt; cb.Player.place(A.x, A.z + 0.5, Math.PI); cb.GunClub.interact(); });
  await step(3.3);
  let shotTaken = false;
  for (let k = 0; k < 160; k++) {
    await step(0.15);
    const n = await ev(() => window.__cb.GunClub.clays.filter(c => !c.done && c.vy < 3).length);
    if (n) { if (!shotTaken) { shotTaken = true; await shot('gunclub-clay'); } await fireAt('clays'); }
    const on = await ev(() => !!window.__cb.GunClub.on && !window.__cb.GunClub.on.done); if (!on) break;
  }
  const d = await ev(() => { const cb = window.__cb; return { best: cb.Save.d.range.best.clays, big: window.__bigs.slice(-1)[0], cur: cb.Arsenal.cur }; });
  ok('clays with a shotgun: ten thrown across from the trap house, broken in the air, a medal for how many', d.best && d.best.score >= 7 && d.best.medal >= 2, d);
  await step(2.5);
  // walk off the line
  await ev(() => { const cb = window.__cb, A = cb.GunClub.askAt; cb.Player.place(A.x, A.z + 0.5, Math.PI); cb.GunClub.interact(); });
  await step(3.5);
  await ev(() => { const cb = window.__cb; cb.Player.place(cb.GUNCLUB.x + 12, cb.GUNCLUB.z + 8, 0); });
  await step(0.5);
  const e = await ev(() => { const cb = window.__cb; return { on: !!cb.GunClub.on, toast: window.__toasts.slice(-1)[0], arms: JSON.stringify({ p: cb.Save.d.arms.pistol, r: cb.Save.d.arms.rifle, s: cb.Save.d.arms.shotgun, cur: cb.Arsenal.cur }) === window.__arms0, heat: cb.Police.heatLevel }; });
  ok('walk off the line and it\'s over; the club has its gun back, no police', !e.on && /left the line/.test(e.toast || '') && e.arms && e.heat === 0, e);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
