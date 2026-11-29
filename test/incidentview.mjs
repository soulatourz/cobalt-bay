// ---------- V159: street incidents ----------
// node test/play.mjs incidentview
export async function incidentview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__says = []; cb.HUD.say = (a, b) => window.__says.push(a + ': ' + b); window.__big = []; cb.HUD.big = (a, b) => window.__big.push(a + ': ' + b); cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; cb.Time.hour = 13; cb.Player.place(1300, 560, 0); cb.Events.cool = 9999; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; });
  await step(1);
  const cam = async (px, py, pz, lx, ly, lz, s = 1) => { await ev(([a, b, c, d, e, f]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(a, b, c); C.lookAt(d, e, f); }; }, [px, py, pz, lx, ly, lz]); await step(s); };
  const free = async () => { await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u || cb.CameraRig.update; }); };
  const startEv = async (k) => ev((kind) => { const cb = window.__cb; if (cb.Events.active) cb.Events.end(null); cb.Events.cool = 9999; cb.Save.d.cash = 1000; window.__big.length = 0; const r = cb.Events.start(kind); const E = cb.Events.active; return { r, x: E && E.x, z: E && E.z }; }, k);
  // 1. a fender-bender
  let s = await startEv('fenderbender');
  await ev(([x, z]) => { window.__cb.Player.place(x + 2.5, z + 1, 0); }, [s.x, s.z]);
  await step(1.5);
  await cam(s.x + 7, 2.4, s.z + 6, s.x, 1, s.z, 0.6); await shot('fenderbender');
  await free();
  const fb = await ev(() => { const cb = window.__cb, E = cb.Events.active; const pr = cb.Events.prompt(k => k); cb.Player.place(E.x + 1, E.z, 0); const pr2 = cb.Events.prompt(k => k); const r = cb.Events.interact(); return { on: E.on, pr, pr2, r }; });
  await step(4);
  const fb2 = await ev(() => ({ big: window.__big.slice(), cash: window.__cb.Save.d.cash, active: !!window.__cb.Events.active }));
  ok('a fender-bender: two drivers shouting; step in and calm them down', s.r && fb.r && /Calm/.test(fb.pr2 || '') && !fb2.active && fb2.cash === 1060, { s, fb, fb2 });
  // 2. someone's collapsed: CPR
  s = await startEv('collapse');
  await ev(([x, z]) => { window.__cb.Player.place(x + 1.2, z, 0); }, [s.x, s.z]);
  await step(2);
  await cam(s.x + 4, 1.8, s.z + 3, s.x, 0.3, s.z, 0.5); await shot('collapse');
  await free();
  await ev(() => { const cb = window.__cb, E = cb.Events.active; cb.Player.place(E.v.x + 1.0, E.v.z + 0.3, 0); });
  await step(0.3);
  const pr = await ev(() => window.__cb.Events.prompt(k => k));
  await step(4, ['KeyE']);
  await ev(() => { const cb = window.__cb, E = cb.Events.active; if (E) { cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; const v = E.v; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x + 3, 1.6, v.z + 2.5); C.lookAt(v.x, 0.4, v.z); }; } });
  await step(0.4, ['KeyE']); await shot('cpr');
  await free();
  await step(3.6, ['KeyE']);
  const cp = await ev(() => ({ big: window.__big.slice(), cash: window.__cb.Save.d.cash, active: !!window.__cb.Events.active }));
  ok('someone collapsed: hold E for CPR and they come round', /CPR/.test(pr || '') && !cp.active && cp.cash === 1150, { pr, cp });
  // 3. a lost dog
  s = await startEv('lostdog');
  await ev(([x, z]) => { window.__cb.Player.place(x + 3, z, 0); }, [s.x, s.z]);
  await step(1);
  const ld = await ev(() => { const cb = window.__cb, E = cb.Events.active; cb.Player.place(E.dog.x + 1, E.dog.z, 0); return { on: E.on }; });
  await step(0.2);
  const ld1 = await ev(() => { const cb = window.__cb, E = cb.Events.active, d = E.dog; return { pr: cb.Events.prompt(k => k), r: cb.Events.interact(), x: d.x, z: d.z }; });
  await cam(ld1.x + 2.5, 1.4, ld1.z + 2, ld1.x, 0.3, ld1.z, 0.4); await shot('lost-dog');
  await free();
  await ev(() => { const cb = window.__cb, E = cb.Events.active; cb.Player.place(E.owner.x + 2, E.owner.z, 0); E.dog.x = E.owner.x + 2.5; E.dog.z = E.owner.z + 0.6; });
  await step(3);
  const ld2 = await ev(() => ({ big: window.__big.slice(), cash: window.__cb.Save.d.cash, active: !!window.__cb.Events.active }));
  ok('a lost dog: find it, get hold of it, and it follows you back to its owner', ld.on && ld1.r && !ld2.active && ld2.cash === 1150, { ld, ld1, ld2 });
  // 4. a driver trapped in a smoking wreck
  s = await startEv('wreck');
  await ev(([x, z]) => { window.__cb.Player.place(x + 6, z + 6, 0); }, [s.x, s.z]);
  await step(2.5);
  await cam(s.x + 7, 2.2, s.z + 6, s.x, 0.8, s.z, 0.5); await shot('wreck');
  await free();
  const wr = await ev(() => { const cb = window.__cb, E = cb.Events.active, v = E.car, [dx, dz] = v.local(v.t.Wd / 2 + 0.6, 0); cb.Player.place(dx, dz, 0); return true; });
  await step(0.2);
  const wr1 = await ev(() => { const cb = window.__cb; return { pr: cb.Events.prompt(k => k), r: cb.Events.interact() }; });
  await step(1);
  const wr2 = await ev(() => ({ big: window.__big.slice(), cash: window.__cb.Save.d.cash, active: !!window.__cb.Events.active }));
  ok('a driver trapped in a smoking wreck: pull them out in time', wr && wr1.r && /Pull/.test(wr1.pr || '') && !wr2.active && wr2.cash === 1250, { wr1, wr2 });
  // 5. a foot chase
  s = await startEv('footchase');
  await ev(([x, z]) => { window.__cb.Player.place(x + 5, z, 0); }, [s.x, s.z]);
  await step(1.5);
  await cam(s.x + 10, 2.5, s.z + 8, s.x, 1, s.z, 0.4); await shot('foot-chase');
  await free();
  await ev(() => { const cb = window.__cb, E = cb.Events.active; if (E && E.run && !E.run.removed) E.run.knock(1.5, 0.5, 1.5, true); });
  await step(1);
  const fc = await ev(() => ({ big: window.__big.slice(), cash: window.__cb.Save.d.cash, active: !!window.__cb.Events.active }));
  ok('a foot chase: bring the runner down and the officer thanks you', !fc.active && fc.cash === 1120, fc);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
