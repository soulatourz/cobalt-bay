// ---------- V146: heat haze down a long street on a hot clear afternoon (two frames apart, and off), none in the morning ----------
// node test/play.mjs heatview
export async function heatview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const x = 3 * 80 + 30, z = 4 * 80 + 2.2;
  await ev(([x, z]) => { const cb = window.__cb; cb.Time.hour = 14; cb.Player.place(x, z + 9.5, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(x, 1.4, z); c.lookAt(x + 300, 1.2, z - 1); }; }, [x, z]);
  await step(2);
  const k = await ev(() => +window.__cb.Post.heatK().toFixed(2));
  ok('a hot clear afternoon: the haze is on', k > 0.5, k);
  await ev(() => { window.__cb.Post.heatForceOff = true; }); await step(0.2); await shot('off');
  await ev(() => { window.__cb.Post.heatForceOff = false; }); await step(0.2); await shot('on-a'); await step(0.35); await shot('on-b');
  await ev(() => { window.__cb.Time.hour = 8; }); await step(0.5);
  const m = await ev(() => +window.__cb.Post.heatK().toFixed(2));
  ok('none in the morning', m === 0, m);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 14; cb.Weather.force('rain'); }); await step(0.5);
  const r = await ev(() => +window.__cb.Post.heatK().toFixed(2));
  ok('none in the rain', r === 0, r);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
