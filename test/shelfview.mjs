// ---------- inside a shop on the Old Quarter's main street, looking round at the shelves (for looking at) ----------
// node test/play.mjs shelfview
export async function shelfview({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 14.8; cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; cb.Player.place(812, 706, 0); });
  await step(2.5);
  for (const [i, yaw] of [0, Math.PI / 2, Math.PI, -Math.PI / 2].entries()) {
    await ev((yaw) => { const cb = window.__cb, P = cb.Player, c = cb.camera; cb.CameraRig.update = () => {}; c.position.set(P.x, P.y + 1.6, P.z); c.lookAt(P.x + Math.sin(yaw) * 5, P.y + 1.2, P.z + Math.cos(yaw) * 5); c.updateMatrixWorld(); }, yaw);
    await shot('look-' + i);
  }
  await ev(() => { const h = document.getElementById('hud'); if (h) h.style.display = ''; });
  console.log('CHECKS 0/0');
}
