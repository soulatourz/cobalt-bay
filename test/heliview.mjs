// ---------- V152: a police helicopter circling some streets at night with its searchlight; a news one by day ----------
// node test/play.mjs heliview
export async function heliview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  await ev(() => { const cb = window.__cb; cb.Time.hour = 23; cb.Player.place(600, 330, 0); });
  await step(0.5);
  const r = await ev(() => { const cb = window.__cb, S = cb.SkyHeli; const s = S.start(); return { s, night: S.h && S.h.night, c: S.h && [Math.round(S.h.cx), Math.round(S.h.cz)] }; });
  await step(2);
  const st = await ev(() => { const S = window.__cb.SkyHeli, h = S.h; return { on: S.on, vis: h.m.g.visible, beam: h.m.beam.visible, y: Math.round(h.y), d: Math.round(Math.hypot(h.x - 600, h.z - 330)) }; });
  ok('at night a police helicopter circles some streets, its light on', r.s && r.night && st.on && st.vis && st.beam, { r, st });
  // look at it from the street under it
  await ev(() => { const cb = window.__cb, h = cb.SkyHeli.h; cb.Player.place(h.cx + 60, h.cz + 60, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(h.cx + 90, 3, h.cz + 90); c.lookAt(h.x, h.y * 0.6, h.z); }; });
  await step(1.5); await shot('night-heli');
  await ev(() => { const cb = window.__cb, h = cb.SkyHeli.h; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(h.cx + 70, 30, h.cz + 70); c.lookAt(h.sx, 0, h.sz); }; });
  await step(1); await shot('searchlight');
  // never alongside the police's own
  const busy = await ev(() => { const cb = window.__cb; cb.Heli.spawn(); return true; });
  await step(1);
  const off = await ev(() => { const S = window.__cb.SkyHeli; const o = { on: S.on }; for (const h of window.__cb.Heli.list.slice()) window.__cb.Heli.drop ? window.__cb.Heli.drop(h, window.__cb.Heli.list.indexOf(h)) : null; return o; });
  ok('it leaves when a police one comes after you', busy && !off.on, off);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
