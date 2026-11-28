// ---------- what a frame costs: draw calls and triangles at a few views (for comparing builds) ----------
// node test/play.mjs drawinfo
export async function drawinfo({ ev, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 13; cb.Weather.force('clear'); const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const views = { street: [3 * 80 + 30, 1.7, 4 * 80 + 2.2, 3 * 80 + 140, 1.5, 4 * 80 + 1], downtownHigh: [700, 120, 650, 520, 20, 420], beach: [430, 3, 980, 430, 2, 1200], hills: [900, 40, 200, 600, 10, 400] };
  for (const [name, v] of Object.entries(views)) {
    const r = await ev(([v]) => {
      const cb = window.__cb; cb.Player.place(v[0], v[2] + 6, 0);
      cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
      cb.CameraRig.update = () => { const c = cb.camera; c.position.set(v[0], v[1], v[2]); c.lookAt(v[3], v[4], v[5]); };
      return true;
    }, [v]);
    await step(1.5);
    // (averaged over twelve frames after four to settle: the shadow maps take turns being redrawn)
    const info = await ev(() => { const cb = window.__cb, I = cb.renderer.info; for (let i = 0; i < 4; i++) cb.draw(); I.autoReset = false; I.reset(); for (let i = 0; i < 12; i++) cb.draw(); const o = { calls: Math.round(I.render.calls / 12), tris: Math.round(I.render.triangles / 12) }; I.autoReset = true; return o; });
    console.log('DRAW', name, JSON.stringify(info));
  }
  console.log('CHECKS done');
}
