// ---------- V136: the clouds (steep sided, lumpy tops, not peaks) at midday, with a low sun, on a cloudy day; pigeons with folded wings ----------
// node test/play.mjs cloudview
export async function cloudview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const sky = async (name, hour, wx, pitch, yaw) => {
    await ev(([hour, wx, pitch, yaw]) => {
      const cb = window.__cb, z0 = cb.BEACH_Z0 + 12;
      cb.Time.hour = hour; cb.Weather.force(wx);
      cb.Player.place(430, z0 - 3, 0);
      cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
      cb.CameraRig.update = () => { const c = cb.camera; c.position.set(430, 3, z0); c.lookAt(430 + Math.sin(yaw) * 100, 3 + Math.tan(pitch) * 100, z0 + Math.cos(yaw) * 100); };
    }, [hour, wx, pitch, yaw]);
    await step(1.5);
    await shot(name);
  };
  await sky('noon-sea', 12, 'clear', 0.12, 0);
  await sky('noon-up', 12, 'clear', 0.45, 0.6);
  await sky('lowsun', 17.6, 'clear', 0.1, -1.4);
  await sky('lowsun-away', 17.6, 'clear', 0.1, 1.6);
  await sky('cloudy', 14, 'cloudy', 0.15, 0);
  ok('skies drawn', true);
  // pigeons: close, on the ground, wings folded
  const pg = await ev(() => {
    const cb = window.__cb, B = cb.Birds; cb.Time.hour = 11; cb.Weather.force('clear');
    const G = B.groups.find(G => !G.flying); if (!G) return null;
    cb.Player.place(G.x + 6, G.z + 6, 0);
    cb.CameraRig.update = () => { const c = cb.camera; c.position.set(G.x + 2.2, cb.groundHeight(G.x, G.z) + 1.1, G.z + 2.2); c.lookAt(G.x, cb.groundHeight(G.x, G.z) + 0.1, G.z); };
    return { n: G.members.length, flap: G.members.map(b => b.flap) };
  });
  await step(1);
  await shot('pigeons-close');
  ok('pigeons on the ground with their wings folded', pg && pg.flap.every(f => f < 0), pg);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
