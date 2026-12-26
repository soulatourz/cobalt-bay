// ---------- V139: rain on the lens: gathers outdoors in the rain looking ahead, gone in the dry ----------
// node test/play.mjs lensview
export async function lensview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const x = 3 * 80 + 30, z = 4 * 80 + 2.2;
  await ev(([x, z]) => { const cb = window.__cb; cb.Time.hour = 15; cb.Weather.force('rain'); cb.Player.place(x, z + 9.5, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(x, 1.7, z); c.lookAt(x + 100, 6, z); }; }, [x, z]);
  await step(6);
  const a = await ev(() => +window.__cb.Post.vignette.uniforms.uLens.value.toFixed(2));
  ok('in the rain, looking ahead: drops on the lens', a > 0.3, a);
  await shot('rain-day');
  await ev(() => { window.__cb.Time.hour = 21.5; }); await step(1);
  await shot('rain-night');
  await ev(() => { window.__cb.Weather.force('clear'); }); await step(6);
  const b = await ev(() => +window.__cb.Post.vignette.uniforms.uLens.value.toFixed(2));
  ok('dry again: the lens clears', b < 0.05, b);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
