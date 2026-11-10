// ---------- V82: sunrise yoga on the beach ----------
// node test/play.mjs yoga
export async function yoga({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 7.1; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.yoga = 0;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const m = cb.Yoga.mats.find(m => m.free); P.place(m.x + 0.4, m.z - 1.4, 0); cb.CameraRig.yaw = Math.PI + 0.3; cb.CameraRig.pitch = 0.12; P.health = 50; P.tipsy = 0.6;
  });
  await step(8);
  const y0 = await ev(() => { const Y = window.__cb.Yoga; return { built: Y.built, people: Y.peds.length, prompt: document.getElementById('prompt').textContent }; });
  ok('7 in the morning: the class on the sand, the instructor at the front, a free mat', y0.built && y0.people >= 9 && /yoga/.test(y0.prompt), y0);
  await shot('yoga-class');
  const c0 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => window.__cb.Yoga.interact());
  await step(14);
  const y1 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, over: !!cb.Player.anim.over, cash: cb.Save.d.cash }; });
  ok('E ($10): on the mat, in the poses with everyone', y1.act === 'Yoga' && y1.over && y1.cash === c0 - 10, y1);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI * 0.82; });
  await step(0.3);
  await shot('yoga-you');
  await ev(() => window.__cb.Acts.skip());
  await step(1);
  const y2 = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, hp: cb.Player.health, tipsy: cb.Player.tipsy, n: cb.Save.d.yoga }; });
  ok('rolled up your mat: feeling better for it, the night before gone', !y2.act && y2.hp > 55 && y2.tipsy === 0 && y2.n === 1, y2);
  await ev(() => { window.__cb.Time.hour = 12; });
  await step(1);
  const y3 = await ev(() => ({ built: window.__cb.Yoga.built }));
  ok('by midday the class is over', !y3.built, y3);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
