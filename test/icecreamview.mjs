// ---------- V199: the ice cream van ----------
// node test/play.mjs icecreamview
export async function icecreamview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 15; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.Save.d.cash = 100;
    const n = cb.nearestNode(560, 610); cb.Player.place(n[0] * 80 + 11.5, n[1] * 80 + 30, 0);
  });
  await step(1);
  // it comes round
  let a = null;
  for (let k = 0; k < 6 && !(a && a.van); k++) { await ev(() => { window.__cb.IceCream.t = 0; }); await step(0.5); a = await ev(() => { const cb = window.__cb, v = cb.IceCream.van; return { van: !!v, type: v && v.type, frosty: v && v.frosty, ai: v && v.ai && v.ai.mode, d: v ? Math.round(Math.hypot(v.x - cb.Player.x, v.z - cb.Player.z)) : null, blip: cb.IceCream.blips().length }; }); }
  ok('on a dry afternoon Frosty Pete\'s van comes round the streets near you (on the map)', a && a.van && a.frosty && a.ai === 'route' && a.d > 80 && a.d < 260 && a.blip === 1, a);
  await step(6);
  const a2 = await ev(() => { const v = window.__cb.IceCream.van; return { sp: +v.speed.toFixed(1) }; });
  // wave it down: close as it goes by
  await ev(() => { const cb = window.__cb, v = cb.IceCream.van, P = cb.Player; const [x, z] = v.local(-(v.t.Wd / 2 + 3), 4); P.place(x, z, 0); });
  await step(0.3);
  const b = await ev(() => { const cb = window.__cb, v = cb.IceCream.van; return { hold: +(v.ai.hold || 0).toFixed(1), toast: window.__toasts.slice(-1)[0] }; });
  await step(4);
  const b2 = await ev(() => { const v = window.__cb.IceCream.van; return { sp: +v.speed.toFixed(2) }; });
  ok('get close as it goes by and it pulls in for you', a2.sp > 2 && b.hold > 10 && /wave down/.test(b.toast || '') && b2.sp < 0.5, { a2, b, b2 });
  // the hatch: ice cream
  await ev(() => { const cb = window.__cb, v = cb.IceCream.van, [x, z] = v.local(-(v.t.Wd / 2 + 0.8), -0.3); cb.Player.place(x, z, v.h - Math.PI / 2); });
  await step(0.3);
  {
    const st = await ev(() => { const v = window.__cb.IceCream.van; return { x: v.x, y: v.y, z: v.z, h: v.h }; });
    await ev(([x, y, z, h]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; const cx = x - Math.cos(h) * 7 + Math.sin(h) * 3, cz = z + Math.sin(h) * 7 + Math.cos(h) * 3; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(cx, y + 2.6, cz); C.lookAt(x, y + 1.6, z); C.updateMatrixWorld(); }; }, [st.x, st.y, st.z, st.h]);
    await step(0.05); await shot('icecream-van');
    await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  }
  const c = await ev(() => { const cb = window.__cb, I = cb.IceCream; const pr = I.promptE(k => k); const r = I.interact(); return { pr, r }; });
  const c2 = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash, menu = cb.FROSTY.menu; cb.HUD.closeShop && cb.HUD.closeShop(); cb.Money.pay(menu[1][1]); cb.Meals.standEat({ hand: 'cone', heal: menu[1][2], text: menu[1][3] }); cb.Save.d.icecream = (cb.Save.d.icecream || 0) + 1; return { paid: c0 - cb.Save.d.cash, act: !!cb.Acts.cur }; });
  ok('at the hatch, E: a cone, a sundae or a rocket lolly, eaten there and then', /Frosty Pete's: ice cream/.test(c.pr || '') && c.r && c2.paid === 3 && c2.act, { c, c2 });
  await step(6);
  // off far away: it goes
  await ev(() => { const cb = window.__cb; if (cb.Acts.cur) cb.Acts.finish(true); cb.Player.place(cb.Player.x + 600, cb.Player.z, 0); });
  await step(1);
  const d = await ev(() => ({ van: !!window.__cb.IceCream.van }));
  ok('leave the area and it\'s gone on its rounds', !d.van, d);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
