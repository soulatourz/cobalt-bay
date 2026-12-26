// ---------- V87: snorkelling in Palm Key's lagoon ----------
// node test/play.mjs snorkel
export async function snorkel({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 11; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.palmkey = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.Snorkel.hutAsk; P.place(A.x, A.z, 0); cb.CameraRig.yaw = Math.PI + 0.4; cb.CameraRig.pitch = 0.15;
  });
  await step(4);
  const s0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, heads: window.__cb.Snorkel.heads.length, built: window.__cb.Snorkel.built }));
  ok('on Palm Key: the snorkel hut, coral out in the lagoon', /mask and fins/.test(s0.prompt) && s0.heads > 60 && s0.built, s0);
  await shot('snorkel-hut');
  await ev(() => { const cb = window.__cb; cb.Snorkel.interact(); const it = cb.HUD.shopOpen && (cb.HUD.shopItems || []).find(i => i.id === 'snork'); if (it) cb.HUD.buy(it); if (cb.HUD.shopOpen) cb.HUD.closeShop(); });
  const s1 = await ev(() => ({ gear: window.__cb.Snorkel.gear, cash: window.__cb.Save.d.cash }));
  ok('mask and fins ($20)', s1.gear && s1.cash === 4980, s1);
  // out over a coral head, in the water
  await ev(() => { const cb = window.__cb, S = cb.Snorkel, h = S.heads.slice().sort((a, b) => (a.y - b.y))[Math.floor(S.heads.length / 2)], sc = S.schools[0]; cb.Player.place(sc.cx - 3, sc.cz - 3, Math.atan2(3, 3)); });
  await step(1.5);
  await step(1.6, ['ControlLeft']);
  await step(1.0);
  const s2 = await ev(() => { const cb = window.__cb, P = cb.Player; return { swim: !!P.sw, under: !!(P.sw && P.sw.under), uw: cb.Underwater.on, pool: cb.Underwater.pool, y: +P.y.toFixed(1) }; });
  ok('under the water: clear and blue-green', s2.swim && s2.under && s2.uw && s2.pool, s2);
  await ev(() => { const cb = window.__cb, S = cb.Snorkel, sc = S.schools[0]; cb.CameraRig.yaw = Math.atan2(cb.Player.x - sc.cx, cb.Player.z - sc.cz); cb.CameraRig.pitch = 0.1; });
  await step(0.5);
  await shot('snorkel-fish');
  await ev(() => { window.__cb.CameraRig.pitch = 0.5; });
  await step(0.5);
  await shot('snorkel-coral');
  await step(20, ['ControlLeft']);
  const s3 = await ev(() => { const P = window.__cb.Player; return { under: !!(P.sw && P.sw.under), breath: P.sw && +P.sw.breath.toFixed(2), hp: Math.round(P.health) }; });
  ok('with the mask, a long time down', s3.breath > 0.6 && s3.hp > 90, s3);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
