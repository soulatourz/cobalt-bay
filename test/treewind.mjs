// ---------- V141: the trees in the wind: a calm day against a storm (two frames apart, for looking at) ----------
// node test/play.mjs treewind
export async function treewind({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 14; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const z0 = await ev(() => window.__cb.BEACH_Z0);
  await ev((z0) => { const cb = window.__cb; cb.Player.place(430, z0 - 6, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(430, 1.8, z0 - 2); c.lookAt(520, 9, z0 - 12); }; }, z0);
  const w = async (wx) => { await ev((wx) => window.__cb.Weather.force(wx), wx); await step(1.5); return ev(() => window.__cb.Flora && window.__cb.Flora.wind ? window.__cb.Flora.wind.value.toArray().map(v => +v.toFixed(2)) : null); };
  const calm = await w('clear'); await shot('calm-a'); await step(0.5); await shot('calm-b');
  const storm = await w('storm'); await shot('storm-a'); await step(0.5); await shot('storm-b');
  ok('the trees sway harder and lean in a storm', calm && storm && storm[2] > calm[2] * 1.6 && storm[3] > calm[3] * 5, { calm, storm });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
