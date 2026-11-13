// ---------- the sky, for looking at: the clouds from the beach and the street at a few times of day ----------
// node test/play.mjs skyview
export async function skyview({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; cb.CameraRig.update = () => {}; });
  const views = [
    ['beach-morning', 10.0, 'beach', 0.0, 0.10], ['beach-noon-away', 13.0, 'beach', Math.PI, 0.16], ['beach-noon-up', 13.0, 'beach', 0.6, 0.55],
    ['street-afternoon', 15.5, 'street', 0.0, 0.18], ['beach-sunset', 18.4, 'beach', -Math.PI / 2, 0.08],
  ];
  for (const [name, hour, where, yaw, pitch] of views) {
    await ev(([hour, where, yaw, pitch]) => {
      const cb = window.__cb, P = cb.Player, c = cb.camera;
      cb.Time.hour = hour; cb.Weather.force('clear');
      if (where === 'beach') P.place(360, cb.BEACHDAY.hut.z + 4, Math.PI); else P.place(649, 430, 0);
      c.position.set(P.x, P.y + 1.7, P.z);
      c.lookAt(P.x + Math.sin(yaw) * 10, P.y + 1.7 + Math.tan(pitch) * 10, P.z + Math.cos(yaw) * 10); c.updateMatrixWorld();
    }, [hour, where, yaw, pitch]);
    await step(1.2);
    await ev(([yaw, pitch]) => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x, P.y + 1.7, P.z); c.lookAt(P.x + Math.sin(yaw) * 10, P.y + 1.7 + Math.tan(pitch) * 10, P.z + Math.cos(yaw) * 10); c.updateMatrixWorld(); }, [yaw, pitch]);
    await shot(name);
  }
  await ev(() => { const h = document.getElementById('hud'); if (h) h.style.display = ''; });
  console.log('CHECKS 0/0');
}
