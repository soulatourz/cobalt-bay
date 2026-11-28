// ---------- V142: spray off the tyres on a wet road (a car going by in the rain, from behind it), none in the dry ----------
// node test/play.mjs sprayview
export async function sprayview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 15; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const x = 3 * 80 + 30, z = 4 * 80 + 2.2;
  const run = async (wx, name) => {
    const r = await ev(([x, z, wx]) => {
      const cb = window.__cb; cb.Weather.force(wx);
      cb.Player.place(x - 6, z + 9.5, 0);
      const v = cb.Vehicles.spawn('sedan', x, z + 1.8, Math.PI / 2, { parked: false });
      v.driver = true; window.__sv = v;
      cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
      cb.CameraRig.update = () => { const c = cb.camera; c.position.set(v.x - 9, 2.2, v.z + 3); c.lookAt(v.x, 0.8, v.z); };
      const s = cb.FX.smokeSys; window.__live = () => { let n = 0; for (let i = 0; i < s.max; i++) if (s.life[i] > 0) n++; return n; };
      return window.__live();
    }, [x, z, wx]);
    // hold it at 20 m/s down the street
    for (let i = 0; i < 12; i++) { await ev(() => { const v = window.__sv; v.vx = Math.sin(v.h) * 20; v.vz = Math.cos(v.h) * 20; }); await step(0.1); }
    const after = await ev(() => window.__live());
    await shot(name);
    await ev(() => { window.__sv.remove(); });
    return { before: r, after };
  };
  const wet = await run('rain', 'rain');
  ok('in the rain the tyres throw up spray', wet.after - wet.before > 20, wet);
  await step(2);
  const dry = await run('clear', 'dry');
  ok('in the dry, none', dry.after - dry.before < 10, dry);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
