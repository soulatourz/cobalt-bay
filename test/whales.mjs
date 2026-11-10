// ---------- V81: whale watching on the Bay Belle ----------
// node test/play.mjs whales
export async function whales({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 10; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const L = cb.MARINA.places.cruiseBoard; P.place(L.x, L.z, -Math.PI / 2, cb.MARINA.y); cb.CameraRig.yaw = Math.PI / 2; cb.CameraRig.pitch = 0.15;
  });
  await step(2);
  const p0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await ev(() => window.__cb.Marina.interact());
  await step(2);
  const r0 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, whales: cb.Whales.list.length, cash: cb.Save.d.cash }; });
  ok('in the morning at the Bay Belle: "Whale watching" ($45), aboard and away, whales out there', /Whale watching/.test(p0.prompt) && r0.act === 'Whale watching' && r0.whales >= 3 && r0.cash === p0.cash - 45, [p0.prompt, r0]);
  // out to the whales
  let best = null;
  for (let k = 0; k < 14; k++) {
    await step(8);
    const s = await ev(() => { const cb = window.__cb, W = cb.Whales, B = cb.MarinaArt.cruise.position; const vis = W.list.filter(w => w.g.visible).map(w => ({ d: Math.round(Math.hypot(w.x - B.x, w.z - B.z)), ph: w.ph })); return { seen: W.seen, vis, bz: Math.round(B.z) }; });
    if (s.vis.length && (!best || Math.min(...s.vis.map(v => v.d)) < Math.min(...best.vis.map(v => v.d)))) best = s;
    if (s.seen >= 1 && s.vis.some(v => v.d < 200)) {
      await ev((s) => { const cb = window.__cb, W = cb.Whales, B = cb.MarinaArt.cruise.position, w = W.list.filter(w => w.g.visible).sort((a, b) => Math.hypot(a.x - B.x, a.z - B.z) - Math.hypot(b.x - B.x, b.z - B.z))[0]; cb.CameraRig.yaw = Math.atan2(w.x - B.x, w.z - B.z) + Math.PI; cb.CameraRig.pitch = 0.08; }, s);
      await step(0.5);
      await shot('whale');
      break;
    }
  }
  const s1 = await ev(() => ({ seen: window.__cb.Whales.seen }));
  ok('out past the shelf: whales come up near the boat, blowing, and the sightings are counted', s1.seen >= 1 && best, { s1, best });
  await ev(() => window.__cb.Acts.skip());
  await step(2.5);
  const e0 = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, whales: cb.Whales.list.length, state: cb.Player.state }; });
  ok('back in: off the boat, the whales gone', !e0.act && e0.whales === 0 && e0.state === 'foot', e0);
  await ev(() => { window.__cb.Time.hour = 18; });
  await step(0.5);
  const p1 = await ev(() => document.getElementById('prompt').textContent);
  ok('in the evening it\'s the sunset cruise again', /sunset cruise/.test(p1), p1);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
