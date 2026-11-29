// ---------- V166: booked: the cell, bail, time, the slim jim ----------
// node test/play.mjs jailview
export async function jailview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 13; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; });
  // cuffed at two stars: booked, in a cell, the cash on you kept as evidence
  const bust = async (lvl, cash, bank) => {
    await ev(([lvl, cash, bank]) => { const cb = window.__cb; cb.Player.place(600, 600, 0); cb.Save.d.cash = cash; cb.Save.d.bank = bank; cb.Police.setHeat(lvl); cb.Game.busted(); }, [lvl, cash, bank]);
    await wait(3400); await step(0.3);
  };
  await bust(2, 2000, 5000);
  const a = await ev(() => { const cb = window.__cb, J = cb.Jail.on, P = cb.Player; return { on: !!J, bail: J && J.bail, hours: J && J.hours, inCell: cb.Jail.inCell(), cash: cb.Save.d.cash, heat: cb.Police.heatLevel, x: +P.x.toFixed(1), z: +P.z.toFixed(1) }; });
  await ev(() => { const cb = window.__cb, c = cb.PHQ.cells[cb.JAIL.cell]; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(c.x1 + 2.6, 1.9, (c.z0 + c.z1) / 2 - 1.2); C.lookAt((c.x0 + c.x1) / 2, 1.0, (c.z0 + c.z1) / 2); }; });
  await step(1.2); await step(0.5); await shot('cell');
  ok('cuffed at two stars: booked into a cell, the cash on you kept, bail $900 or three hours', a.on && a.inCell && a.bail === 900 && a.hours === 3 && a.cash === 0 && a.heat === 0, a);
  // bail at the door: out of the bank, back on the street
  const b = await ev(() => { const cb = window.__cb, c = cb.PHQ.cells[cb.JAIL.cell]; cb.CameraRig.update = cb.CameraRig._u; cb.Player.place(c.x1 - 0.5, (c.door.z0 + c.door.z1) / 2, Math.PI / 2); const pr = cb.Jail.prompt(k => k), r = cb.Jail.interact(); return { pr, r, bank: cb.Save.d.bank }; });
  await wait(1300); await step(0.3);
  const b2 = await ev(() => { const cb = window.__cb, P = cb.Player, F = cb.PHQ.front; return { on: !!cb.Jail.on, d: +Math.hypot(P.x - F.x, P.z - F.z).toFixed(1) }; });
  ok('at the cell door: post bail, out of the bank; back outside Police HQ', /Post bail: \$900/.test(b.pr || '') && b.r && b.bank === 4100 && !b2.on && b2.d < 4, { b, b2 });
  // one star, no money: lie down on the bench and the hours go by
  await bust(1, 0, 0);
  const c = await ev(() => { const cb = window.__cb, c = cb.PHQ.cells[cb.JAIL.cell]; cb.Player.place(c.x0 + 0.6, (c.z0 + c.z1) / 2, -Math.PI / 2); const pr = cb.Jail.prompt(k => k), h0 = cb.Time.hour, door = (() => { cb.Player.place(c.x1 - 0.5, (c.door.z0 + c.door.z1) / 2, Math.PI / 2); return cb.Jail.prompt(k => k); })(); cb.Player.place(c.x0 + 0.6, (c.z0 + c.z1) / 2, -Math.PI / 2); const r = cb.Jail.interact(); return { pr, door, r, dh: +(((cb.Time.hour - h0) % 24 + 24) % 24).toFixed(2) }; });
  await wait(1300); await step(0.3);
  const c2 = await ev(() => ({ on: !!window.__cb.Jail.on }));
  ok('no money for bail: serve the time on the bench (two hours go by)', /serve your time: 2 hours/.test(c.pr || '') && /more than you've got/.test(c.door || '') && c.r && c.dh === 2 && !c2.on, { c, c2 });
  // the slim jim they missed: work the lock, walk out, and the alarm goes up
  await ev(() => { const cb = window.__cb; cb.Save.d.items = cb.Save.d.items || {}; cb.Save.d.items.slimjim = true; });
  await bust(3, 0, 0);
  const d = await ev(() => { const cb = window.__cb, c = cb.PHQ.cells[cb.JAIL.cell]; cb.Player.place(c.x1 - 0.5, (c.door.z0 + c.door.z1) / 2, Math.PI / 2); const pr = cb.Jail.prompt(k => k), r = cb.Jail.interact(); return { pr, r }; });
  await step(7);
  const d2 = await ev(() => { const cb = window.__cb, c = cb.PHQ.cells[cb.JAIL.cell], P = cb.Player; return { on: !!cb.Jail.on, out: P.x > c.x1, x: +P.x.toFixed(2) }; });
  await wait(6500); await step(0.3);
  const d3 = await ev(() => ({ heat: window.__cb.Police.heatLevel }));
  ok('the slim jim: work the cell lock, out of the cell, then escaping custody: two stars', /slim jim/.test(d.pr || '') && d.r && !d2.on && d2.out && d3.heat >= 2, { d, d2, d3 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
