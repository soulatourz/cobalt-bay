// ---------- V229: the look: the same places before and after ----------
// node test/play.mjs filmview 1280 720     ONLY=a,b to pick places
const SPOTS = {
  sunset: { hour: 18.5, car: 'super', spd: 32, x: 3 * 80 + 30, z: 4 * 80 + 4, h: -Math.PI / 2 },
  noon: { hour: 13, x: 5 * 80 + 14, z: 5 * 80 + 40, yaw: 0.35 },
  nightcar: { hour: 22, car: 'sedan', spd: 14, x: 6 * 80 - 2.2, z: 7 * 80 + 8, h: 0 },
  beach: { hour: 18.7, x: 420, sand: 14, yaw: 2.2 },
  rain: { hour: 21.5, rain: 1, x: 5 * 80 + 10, z: 6 * 80 + 14, yaw: 0.9 },
  sand: { hour: 17.6, car: 'suv', spd: 22, x: 300, sand: 9, h: Math.PI / 2 },
  morning: { hour: 7.4, x: 8 * 80 + 9, z: 8 * 80 + 30, yaw: 0.05 },
  bay: { hour: 17.8, x: 14 * 80, z: 10.6 * 80, yaw: 0.4 },
};
export async function filmview({ ev, shot, step }) {
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  if (process.env.LOW) await ev(() => { const cb = window.__cb; cb.Save.d.settings.quality = 'low'; cb.Game.applyQuality(); });
  for (const [k, s] of Object.entries(SPOTS)) {
    if (only.length && !only.includes(k)) continue;
    await ev(([s]) => {
      const cb = window.__cb, PL = cb.Player;
      if (PL.vehicle) cb.Game.exitVehicle && cb.Game.exitVehicle(true);
      if (PL.vehicle) { PL.vehicle.driver = null; PL.vehicle = null; PL.state = 'foot'; }
      cb.Time.hour = s.hour; cb.Weather.force(s.rain ? 'rain' : 'clear');
      const z = s.sand ? cb.BEACH_Z0 + s.sand : s.z;
      PL.place(s.x, z, s.h || 0);
      window.__fz = z;
    }, [s]);
    await step(s.rain ? 14 : 2);
    if (s.car) {
      await ev(([s]) => { const cb = window.__cb, v = cb.Vehicles.spawn(s.car, s.x, window.__fz, s.h, {}); cb.Game.enterVehicle(v); window.__bv = v; }, [s]);
      await step(1);
      for (let i = 0; i < 12; i++) { await ev(([s]) => { const v = window.__bv; v.h = s.h; v.vx = Math.sin(s.h) * s.spd; v.vz = Math.cos(s.h) * s.spd; }, [s]); await step(0.1); }
    } else { await ev(([s]) => { const cb = window.__cb; cb.CameraRig.yaw = s.yaw; cb.CameraRig.pitch = 0.08; }, [s]); await step(0.6); }
    const look = async (n) => { await step(1 / 30); await ev(() => { const cb = window.__cb; cb.draw(); cb.Game.frame(1 / 60); }); await shot(n); };
    await look(k);
    // (the same frame with the new look off, once there is one)
    if (!process.env.NOAB) { await ev(() => { window.__cb.Post.filmOff = true; }); await look(k + '-off'); await ev(() => { window.__cb.Post.filmOff = false; }); }
  }
}
