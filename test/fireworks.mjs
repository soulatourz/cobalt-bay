// ---------- V83: fireworks over the bay ----------
// node test/play.mjs fireworks
export async function fireworks({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 21.2; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.day = 5; cb.Save.d.fireworks = 0;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    P.place(cb.FWK.x - 20, cb.FWK.z - 150 - 8, 0); cb.CameraRig.yaw = Math.PI + 0.15; cb.CameraRig.pitch = 0.05;
  });
  await step(14);
  const f0 = await ev(() => { const F = window.__cb.Fireworks; return { built: F.built, barge: F.barge.visible, crowd: F.peds.length, prompt: document.getElementById('prompt').textContent }; });
  ok('Saturday night: the barge out on the water, people settling on the sand', f0.built && f0.barge && f0.crowd >= 25 && /fireworks/.test(f0.prompt), f0);
  await shot('fw-waiting');
  await ev(() => window.__cb.Fireworks.interact());
  await ev(() => { window.__cb.Time.hour = 21.52; });
  await step(12);
  const f1 = await ev(() => { const cb = window.__cb, F = cb.Fireworks; return { act: cb.Acts.cur && cb.Acts.cur.def.name, watch: !!F.watch, show: !!F.show, sparks: F.sys.alive, slow: cb.Time.slow, flash: +F.flash.toFixed(2) }; });
  ok('9:30: sitting on the sand, the shells going up and bursting, the clock slowed', f1.act === 'Fireworks' && f1.watch && f1.show && f1.sparks > 150 && f1.slow < 0.2, f1);
  await shot('fw-shoulder');
  await ev(() => { const F = window.__cb.Fireworks; F.shotT = 0; for (const k of ['willow', 'heart', 'ring', 'palm']) F.launch(k); });
  await step(4.2);
  await shot('fw-low');
  await ev(() => { const F = window.__cb.Fireworks; F.shotT = 0; F.launch('crossette'); F.launch('peony2'); F.launch('crackle'); });
  await step(4.5);
  await shot('fw-wide');
  await ev(() => { window.__cb.Time.hour = 21.5 + window.__cb.FWK.len * 0.92; });
  await step(5);
  const f2 = await ev(() => { const F = window.__cb.Fireworks; return { fin: !!(F.show && F.show.fin), sparks: F.sys.alive }; });
  ok('the finale: everything at once', f2.fin && f2.sparks > 600, f2);
  await shot('fw-finale');
  await ev(() => { window.__cb.Time.hour = 21.5 + window.__cb.FWK.len + 0.05; });
  await step(5);
  const f3 = await ev(() => { const cb = window.__cb, F = cb.Fireworks; return { act: !!cb.Acts.cur, cheered: !!(F.show && F.show.cheered), slow: cb.Time.slow, n: cb.Save.d.fireworks }; });
  ok('over: the beach cheers, you get up, the clock back to normal', !f3.act && f3.cheered && f3.slow === 1 && f3.n === 1, f3);
  await ev(() => { window.__cb.Time.hour = 23; });
  await step(2);
  const f4 = await ev(() => { const F = window.__cb.Fireworks; return { built: F.built, crowd: F.peds.length }; });
  ok('later on, the beach empties and the barge is gone', !f4.built && f4.crowd === 0, f4);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
