// ---------- V174: hands up ----------
// node test/play.mjs surrenderview
export async function surrenderview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 14; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.Bikers.t = 9999; cb.Player.place(1210, 408, 0); cb.Save.d.cash = 0; cb.Save.d.bank = 10000; });
  await step(1);
  // not wanted: nothing to give up to
  const a = await ev(() => { const cb = window.__cb; cb.Surrender.toggle(); return { on: cb.Surrender.on, t: window.__toasts.slice(-1)[0] }; });
  // two stars, on foot: hands up; the police stop shooting and come to cuff you
  await ev(() => { const cb = window.__cb; cb.Police.setHeat(2); });
  await step(2);
  const b = await ev(() => { const cb = window.__cb; cb.Surrender.toggle(); return { on: cb.Surrender.on, hold: cb.Game.holdControls, lethal: cb.Police.lethal() }; });
  let busted = false;
  for (let k = 0; k < 60 && !busted; k++) { await step(0.5); busted = await ev(() => window.__cb.Game.over || !!window.__cb.Jail.on); }
  await wait(3200); await step(0.3);
  const c = await ev(() => { const cb = window.__cb, J = cb.Jail.on; return { jail: !!J, bail: J && J.bail, hours: J && J.hours, gave: J && J.gave, on: cb.Surrender.on, hold: cb.Game.holdControls }; });
  ok('hands up at two stars: the police hold fire and cuff you; booked with bail and time halved', !a.on && /Nobody/.test(a.t || '') && b.on && b.hold && !b.lethal && busted && c.jail && c.bail === 450 && c.hours === 2 && c.gave && !c.on && !c.hold, { a, b, c });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
