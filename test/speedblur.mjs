// ---------- V147: the speed blur: on at freeway speed, off when slow; the shake setting turns it off ----------
// node test/play.mjs speedblur
export async function speedblur({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 13; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const x = 3 * 80 + 30, z = 4 * 80 + 2.2;
  await ev(([x, z]) => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('super', x, z + 1.8, Math.PI / 2, {}); cb.Game.enterVehicle(v); window.__bv = v; }, [x, z]);
  await step(1);
  const inCar = await ev(() => !!window.__cb.Player.vehicle);
  const hold = async (spd, t) => { for (let i = 0; i < t * 10; i++) { await ev((spd) => { const v = window.__bv; v.vx = Math.sin(v.h) * spd; v.vz = Math.cos(v.h) * spd; }, spd); await step(0.1); } return ev(() => +window.__cb.Post.vignette.uniforms.uSpeed.value.toFixed(2)); };
  const slow = await hold(10, 1.5);
  ok('slow: no blur', inCar && slow < 0.02, { inCar, slow });
  const fast = await hold(55, 1.5);
  await shot('fast');
  ok('fast: the edges streak', fast > 0.5, fast);
  await ev(() => { window.__cb.Save.d.settings.shake = 0; });
  const off = await hold(55, 1.5);
  ok('the setting turns it off', off < 0.02, off);
  await ev(() => { window.__cb.Save.d.settings.shake = 1; });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
