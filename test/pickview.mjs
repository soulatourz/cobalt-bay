// ---------- V193: pickpocketing ----------
// node test/play.mjs pickview
export async function pickview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 13; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 100; window.__crimes = []; const C0 = cb.Police.crime.bind(cb.Police); cb.Police.crime = (k, x, z) => { window.__crimes.push(k); return C0(k, x, z); }; });
  await step(1);
  // someone standing on the sidewalk, their back to you
  const mk = () => ev(() => {
    const cb = window.__cb, P = cb.Player, x = P.x + 3, z = P.z + 3;
    const p = cb.Peds.spawnAt(x, z, { h: 0, force: true }); p.state = 'idle'; p.wantH = 0; p.tough = false; window.__pp = p;
    P.place(x, z - 0.9, 0); P.crouch = false; return { id: !!p };
  });
  await mk();
  await step(0.3);
  const stage = () => ev(() => { const cb = window.__cb, p = window.__pp, P = cb.Player; p.state = 'idle'; p.h = p.wantH = 0; p.vx = p.vz = 0; P.place(p.x, p.z - 0.9, 0); P.vx = P.vz = 0; P.crouch = false; });
  await stage();
  const a = await ev(() => { const cb = window.__cb, Pk = cb.Pickpocket; return { pr: Pk.prompt(k => k), t: Pk.target() === window.__pp }; });
  // from in front: nothing
  const a2 = await ev(() => { const cb = window.__cb, p = window.__pp, P = cb.Player; P.place(p.x, p.z + 0.9, Math.PI); const r = cb.Pickpocket.prompt(k => k); P.place(p.x, p.z - 0.9, 0); return r; });
  ok('close behind someone in the street: E to lift their wallet (and not from in front of them)', a.t && /Lift their wallet/.test(a.pr || '') && !a2, { a, a2 });
  // it works: cash, quietly
  await stage();
  const b = await ev(() => { const cb = window.__cb, Pk = cb.Pickpocket, c0 = cb.Save.d.cash; Pk.roll = () => 0.5; const r = Pk.interact(); Pk.roll = () => 0.99; return { r, got: cb.Save.d.cash - c0, picked: window.__pp.picked, again: !!Pk.target(), toast: window.__toasts.slice(-1)[0], S: cb.Save.d.pick }; });
  await step(0.2); await shot('pickpocket');
  await step(3);
  const b2 = await ev(() => ({ state: window.__pp.state, crimes: window.__crimes.slice() }));
  ok('lifted: a few dollars more, they don\'t feel it, and you can\'t do them twice', b.r && b.got > 0 && b.picked && !b.again && /Lifted/.test(b.toast || '') && b.S.lifted === 1 && b2.state !== 'flee' && b2.crimes.length === 0, { b, b2 });
  // fumbled: they turn on you; it's called in
  await mk(); await step(0.3); await stage();
  const c = await ev(() => { const cb = window.__cb, Pk = cb.Pickpocket, c0 = cb.Save.d.cash; Pk.roll = () => 0.99; Pk.interact(); return { got: cb.Save.d.cash - c0, state: window.__pp.state, crimes: window.__crimes.slice(), toast: window.__toasts.slice(-3).join(' | '), caught: cb.Save.d.pick.caught }; });
  ok('fumble it and they feel it: they turn on you yelling, and it\'s called in', c.got === 0 && c.state !== 'idle' && c.crimes.includes('theft') && /They felt it/.test(c.toast || '') && c.caught === 1, c);
  // a tough one swings at you
  await mk(); await step(0.3); await stage();
  const d = await ev(() => { const cb = window.__cb, Pk = cb.Pickpocket; window.__pp.tough = true; Pk.roll = () => 0.99; Pk.interact(); return { state: window.__pp.state, aggro: window.__pp.aggro }; });
  ok('a tough one turns round and swings at you', d.state === 'fight' && d.aggro > 0, d);
  await ev(() => { const p = window.__pp; if (!p.removed) p.remove(); window.__cb.Player.health = 100; window.__cb.Police.reset(); window.__crimes.length = 0; });
  // got away with it, then they notice a few seconds later
  await mk(); await step(0.3); await stage();
  await ev(() => { const cb = window.__cb, Pk = cb.Pickpocket; let n = 0; Pk.roll = () => (n++ === 0 ? 0.2 : 0.01); Pk.interact(); });
  const e0 = await ev(() => ({ state: window.__pp.state, crimes: window.__crimes.length }));
  await step(6);
  const e = await ev(() => ({ state: window.__pp.state, crimes: window.__crimes.slice(), toast: window.__toasts.slice(-1)[0] }));
  ok('now and then they notice a few seconds later: a shout, and someone calls it in', e0.state !== 'flee' && e0.crimes === 0 && e.crimes.includes('theft') && /noticed their wallet/.test(e.toast || ''), { e0, e });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
