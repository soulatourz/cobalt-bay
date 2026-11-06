// ---------------- V63: quicker on your feet, and the expensive cars easy at the limit ----------------
// node test/play.mjs v63
export async function v63({ ev, shot, step, tp }) {
  let pass = 0, n = 0;
  const ok = (name, cond, d) => { n++; if (cond) pass++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(d)}`); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active && cb.Missions.cleanup) cb.Missions.cleanup(cb.Missions.active); cb.Missions.active = null; cb.Police.reset(); cb.Time.hour = 12; cb.Time.speed = 0; cb.Weather.force('clear'); cb.BaseLife.update = () => {}; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  // frames in the page with keys held, a probe each frame
  const run = (frames, keys, probe) => ev(([frames, keys, probe]) => {
    const cb = window.__cb, I = cb.Input, out = [], f = new Function('cb', 'return ' + probe);
    for (let i = 0; i < frames; i++) { I.keys.clear(); for (const k of (typeof keys === 'function' ? [] : keys)) I.keys.add(k); cb.Game.frame(1 / 30); out.push(f(cb)); }
    I.keys.clear();
    return out;
  }, [frames, keys, probe]);
  // a script of keys over time: [[seconds, [keys]], ...]
  const script = (plan, probe) => ev(([plan, probe]) => {
    const cb = window.__cb, I = cb.Input, out = [], f = new Function('cb', 'return ' + probe);
    for (const [secs, keys] of plan) for (let i = 0; i < Math.round(secs * 30); i++) { I.keys.clear(); for (const k of keys) I.keys.add(k); cb.Game.frame(1 / 30); out.push(f(cb)); }
    I.keys.clear();
    return out;
  }, [plan, probe]);

  // ===== on foot: the airfield apron, open and flat =====
  await tp(-300, 470, 0);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI; cb.Player.stamina = 100; });
  await step(0.5);
  let r = await run(75, ['KeyW', 'ShiftLeft'], 'Math.hypot(cb.Player.vx, cb.Player.vz)');
  const vS = Math.max(...r);
  ok('a flat-out sprint: about 9 m/s (it was 6.9)', vS > 8.6 && vS < 9.4, +vS.toFixed(2));
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = P.h + Math.PI + 0.9; cb.CameraRig.pitch = 0.12; });
  await run(8, ['KeyW', 'ShiftLeft'], '0');
  await shot('sprint');
  r = await run(30, [], '0');
  await ev(() => { window.__cb.Player.stamina = 100; });
  r = await run(60, ['KeyW'], 'Math.hypot(cb.Player.vx, cb.Player.vz)');
  const vR = Math.max(...r);
  ok('an ordinary run: about 5.4 m/s (it was 4.3)', vR > 5.1 && vR < 5.7, +vR.toFixed(2));
  // how long a sprint lasts from full breath (no stamina skill)
  const brT = await ev(() => { const cb = window.__cb, P = cb.Player, I = cb.Input, sk = cb.Save.d.skills.stamina; cb.Save.d.skills.stamina = 0; P.stamina = 100; let t = 0; while (t < 30 && !P.sprintLock) { I.keys.clear(); I.keys.add('KeyW'); I.keys.add('ShiftLeft'); cb.Game.frame(1 / 30); t += 1 / 30; } I.keys.clear(); cb.Save.d.skills.stamina = sk; return +t.toFixed(1); });
  ok('a sprint lasts about 15 s from full breath (it was 10)', brT > 13 && brT < 17.5, brT);
  await run(30, [], '0');
  await ev(() => { window.__cb.Player.stamina = 100; });

  // ===== the expensive cars on the runway =====
  const car = async (type, u, plan, label) => {
    await ev(([type, u]) => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); for (const v of [...cb.Vehicles.list]) if (!v.owned && Math.hypot(v.x + 380, v.z - 300) < 80) v.remove(); P.place(-380, 260, 0); const v = cb.Vehicles.spawn(type, -380, 260, 0); cb.Game.enterVehicle(v); v.health = 1000; v.vx = 0; v.vz = u; let g = 1; for (; g < v.t.gears.length; g++) { const rpm = u / v.t.wr * 60 / (Math.PI * 2) * v.t.gears[g - 1] * v.t.final; if (rpm < v.t.redline * 0.82) break; } v.gear = g; cb.CameraRig.yaw = Math.PI; }, [type, u]);
    const o = await script(plan, '[Math.abs(Math.atan2(-cb.Player.vehicle.vx * Math.cos(cb.Player.vehicle.h) + cb.Player.vehicle.vz * Math.sin(cb.Player.vehicle.h), Math.max(0.5, Math.abs(cb.Player.vehicle.vx * Math.sin(cb.Player.vehicle.h) + cb.Player.vehicle.vz * Math.cos(cb.Player.vehicle.h))))) * 57.3, cb.Player.vehicle.h, cb.Player.vehicle.speed, cb.Player.vehicle.esc || 0]');
    const beta = Math.max(...o.map(q => q[0])), turned = Math.abs(o[o.length - 1][1]) * 57.3, esc = Math.max(...o.map(q => q[3]));
    return { type, beta: +beta.toFixed(1), turned: +turned.toFixed(0), kmh: +(o[o.length - 1][2] * 3.6).toFixed(0), esc: +esc.toFixed(2) };
  };
  // floored out of a bend: 12 m/s, W + D for 3 s
  const ex = {};
  for (const t of ['super', 'orafo', 'coupe', 'hyper']) ex[t] = await car(t, 12, [[3, ['KeyW', 'KeyD']]]);
  const mus = await car('muscle', 12, [[3, ['KeyW', 'KeyD']]]);
  ok('floored out of a bend in the rear-drive supercars (Vespra, Filigrana, Aurel): they hold it, no spin', ['super', 'orafo', 'coupe'].every(t => ex[t].beta < 15 && ex[t].turned > 60), { ex, muscle: mus });
  ok('and the Vantor Apex', ex.hyper.beta < 15 && ex.hyper.turned > 60, ex.hyper);
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.CameraRig.yaw = v.h + Math.PI + 0.6; });
  await car('super', 14, [[1.4, ['KeyW', 'KeyD']]]);
  await shot('bend');
  // a quick lane change at 144 km/h
  const lc = await car('hyper', 40, [[0.35, ['KeyW', 'KeyA']], [0.35, ['KeyW', 'KeyD']], [2.5, ['KeyW']]]);
  ok('a quick lane change at 144 km/h in the Apex: barely a slide, straight again after', lc.beta < 6 && lc.turned < 12, lc);
  // braking hard in a fast bend
  const tb = {};
  for (const t of ['super', 'ssedan', 'ombra']) tb[t] = await car(t, 30, [[0.9, ['KeyD']], [1.6, ['KeyS', 'KeyD']]]);
  ok('braking hard in a fast bend: it slows and keeps its line (Vespra, Falke, Taglio)', Object.values(tb).every(q => q.beta < 12 && q.kmh < 88), tb);
  // the handbrake still throws the tail out when you want it to
  const hb = await car('super', 14, [[0.2, ['KeyD']], [1.2, ['KeyD', 'Space']]]);
  ok('the handbrake still swings the tail round (the electronics stand aside)', hb.turned > 60, hb);
  await ev(() => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); });
  console.log(`CHECKS ${pass}/${n}`);
}
