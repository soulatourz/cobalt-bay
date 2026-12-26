// ---------------- V16: realistic movement and driving ----------------
// node test/play.mjs realism        ONLY=foot,fall,car,jump,kerb,hood to pick sections
export async function realism({ ev, shot, step, state, tp }) {
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const results = [];
  const check = (name, ok, info) => { results.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
  const T0 = Date.now(), lap = k => console.log(`-- ${k} done at ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active && cb.Missions.cleanup) cb.Missions.cleanup(cb.Missions.active);
    cb.Missions.active = null; cb.Police.reset(); cb.Time.hour = 12;
    // nobody on the airfield minds us for these runs
    cb.BaseLife.update = () => {};
  });
  // run frames in the page with keys held, recording what we need each frame
  const run = (frames, keys, probe, pressAt) => ev(([frames, keys, probe, pressAt]) => {
    const cb = window.__cb, I = cb.Input, out = [];
    const f = new Function('cb', 'return ' + probe);
    for (let i = 0; i < frames; i++) {
      I.keys.clear(); for (const k of keys) I.keys.add(k);
      if (pressAt && pressAt[i]) for (const k of pressAt[i]) I.pressed.add(k);
      cb.Game.frame(1 / 30);
      out.push(f(cb));
    }
    I.keys.clear();
    return out;
  }, [frames, keys, probe, pressAt || null]);

  if (want('foot')) {
    // a flat open patch of apron at the airfield
    await tp(-300, 470, 0);
    await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI; cb.Player.stamina = 100; });
    await step(0.5);
    // standing jump: how high, how long in the air
    let r = await run(45, [], 'cb.Player.y - cb.groundHeight(cb.Player.x, cb.Player.z)', { 0: ['Space'] });
    let peak = Math.max(...r), air = r.filter(h => h > 0.005).length / 30;
    check('a standing jump is about half a metre', peak > 0.38 && peak < 0.62, { peak: +peak.toFixed(2), air: +air.toFixed(2) });
    check('and about two-thirds of a second in the air', air > 0.5 && air < 0.8, air);
    await step(0.5);
    // from a standstill to a sprint, then let go
    r = await run(60, ['KeyW', 'ShiftLeft'], '[Math.hypot(cb.Player.vx, cb.Player.vz), cb.Player.x, cb.Player.z]');
    const t65 = r.findIndex(q => q[0] > 6.4) / 30, vTop = Math.max(...r.map(q => q[0]));
    check('getting up to a sprint takes most of a second', t65 > 0.55 && t65 < 1.3, t65);
    check('a flat-out sprint is about 9 m/s (V63)', vTop > 8.6 && vTop < 9.4, +vTop.toFixed(2));
    const x0 = r[r.length - 1][1], z0 = r[r.length - 1][2];
    r = await run(40, [], '[Math.hypot(cb.Player.vx, cb.Player.vz), cb.Player.x, cb.Player.z]');
    const iStop = r.findIndex(q => q[0] < 0.05), stopD = Math.hypot(r[iStop][1] - x0, r[iStop][2] - z0);
    // (V63: a 9 m/s sprint now, so a few strides more)
    check('stopping from a sprint takes a few strides', stopD > 1.8 && stopD < 4.6, { m: +stopD.toFixed(2), s: iStop / 30 });
    // a run without the sprint key (V63: 5.4 m/s)
    r = await run(60, ['KeyW'], 'Math.hypot(cb.Player.vx, cb.Player.vz)');
    const vRun = Math.max(...r);
    check('an ordinary run is about 5.4 m/s (V63)', vRun > 5.1 && vRun < 5.7, +vRun.toFixed(2));
    await ev(() => { window.__cb.Player.stamina = 100; });
    // a running jump
    await run(45, ['KeyW', 'ShiftLeft'], '0');
    r = await run(40, ['KeyW', 'ShiftLeft'], '[cb.Player.y - cb.groundHeight(cb.Player.x, cb.Player.z), cb.Player.x, cb.Player.z, cb.Player.onGround]', { 0: ['Space'] });
    const iUp = r.findIndex(q => !q[3]), iDown = r.findIndex((q, i) => i > iUp && q[3]);
    const jd = iUp >= 0 && iDown > 0 ? Math.hypot(r[iDown][1] - r[iUp][1], r[iDown][2] - r[iUp][2]) : 0, jp = Math.max(...r.map(q => q[0]));
    check('a running jump carries about four metres', jd > 3 && jd < 5.5, { m: +jd.toFixed(2), peak: +jp.toFixed(2) });
    // doubling back from a sprint: you have to stop before you can go the other way
    await run(40, ['KeyW', 'ShiftLeft'], '0');
    r = await run(45, ['KeyS', 'ShiftLeft'], '[cb.Player.vx, cb.Player.vz]');
    const back = r.findIndex(q => q[1] < -3) / 30;
    check('turning round at a sprint takes a moment', back > 0.4 && back < 1.4, back);
    await shot('foot-after');
    lap('foot');
  }
  if (want('car')) {
    // on the runway: 0-100, braking from 100, grip in a long bend
    await ev(() => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); P.place(-370, 300, 0); const v = cb.Vehicles.spawn('sedan', -370, 300, 0); cb.Game.enterVehicle(v); v.health = 1000; });
    await step(0.5);
    let r = await run(360, ['KeyW'], '[cb.Player.vehicle.speed * 3.6, cb.Player.vehicle.z]');
    const t100 = r.findIndex(q => q[0] >= 100) / 30;
    check('an ordinary sedan does 0-100 in about seven to nine seconds', t100 > 6.5 && t100 < 9.5, t100);
    // cruise at about 100 then brake hard
    await ev(() => { const v = window.__cb.Player.vehicle; const s = 27.78; v.vx = Math.sin(v.h) * s; v.vz = Math.cos(v.h) * s; v.gear = 4; });
    r = await run(150, ['KeyS'], '[cb.Player.vehicle.fwd, cb.Player.vehicle.z]');
    const iS = r.findIndex(q => q[0] < 0.3), bd = r[iS][1] - r[0][1] + 27.78 / 30;
    check('it stops from 100 in under forty metres, straight', bd > 32 && bd < 42, { m: +bd.toFixed(1), s: iS / 30 });
    lap('car');
  }
  if (want('kerb')) {
    // up a kerb at 40 km/h: the body jolts
    await ev(() => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); const v = cb.Vehicles.spawn('sedan', 300, 644, Math.PI); cb.Game.enterVehicle(v); v.vz = -11; v.gear = 2; });
    const r = await run(30, ['KeyW'], '[cb.Player.vehicle.susp.y, cb.Player.vehicle.susp.p, cb.Player.vehicle.y]');
    const jolt = Math.max(...r.map(q => Math.abs(q[0]))), pitch = Math.max(...r.map(q => Math.abs(q[1])));
    check('hitting a kerb jolts the body', jolt > 0.02 || pitch > 0.02, { jolt: +jolt.toFixed(3), pitch: +pitch.toFixed(3) });
    lap('kerb');
  }
  if (want('jump')) {
    // off the park ramp at about 90 km/h
    const rp = await ev(() => window.__cb.City.ramps.find(r => r.id === 'park'));
    await ev(() => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); const v = cb.Vehicles.spawn('sports', 0, 0, 0); cb.Game.enterVehicle(v); });
    await tp(rp.x - Math.sin(rp.h) * 30, rp.z - Math.cos(rp.h) * 30, rp.h);
    await ev(() => { const v = window.__cb.Player.vehicle, s = 25; v.vx = Math.sin(v.h) * s; v.vz = Math.cos(v.h) * s; v.gear = 4; });
    let r = await run(30, ['KeyW'], '[cb.Player.vehicle.onGround, cb.Player.vehicle.y]');
    await shot('car-in-air');
    const r2 = await run(90, ['KeyW'], '[cb.Player.vehicle.onGround, cb.Player.vehicle.y, cb.Player.vehicle.x, cb.Player.vehicle.z, cb.Player.vehicle.airTime]');
    r = r.concat(r2);
    const i0 = r.findIndex(q => !q[0]), i1 = r.findIndex((q, i) => i > i0 && q[0]);
    const airT = i1 > i0 ? (i1 - i0) / 30 : 0, top = Math.max(...r.map(q => q[1]));
    check('a 90 km/h ramp jump hangs in the air well over a second (real gravity)', airT > 1.1 && airT < 2.2, { air: +airT.toFixed(2), top: +top.toFixed(1) });
    await shot('car-landed');
    lap('jump');
  }
  if (want('hood')) {
    await ev(() => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); P.place(-370, 320, 0); const v = cb.Vehicles.spawn('coupe', -370, 320, 0); cb.Game.enterVehicle(v); cb.CameraRig.mode = 3; });
    await step(0.3);
    await step(1.5, ['KeyW']);
    await shot('hood-cam');
    const c = await ev(() => { const cb = window.__cb, cp = cb.camera.position, v = cb.Player.vehicle; return { y: +(cp.y - v.y).toFixed(2), d: +Math.hypot(cp.x - v.cx, cp.z - v.cz).toFixed(2) }; });
    check('the hood camera sits on the car, just ahead of the windscreen', c.y > 0.7 && c.y < 1.6 && c.d < 2.5, c);
    await ev(() => { window.__cb.CameraRig.mode = 0; });
    lap('hood');
  }
  if (want('fall')) {
    // drops from three, six and twelve metres
    await ev(() => { const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); });
    const drop = async (hgt) => {
      await tp(-300, 500, 0);
      await step(0.6);
      await ev(() => { const P = window.__cb.Player; P.health = 100; P.stun = 0; });
      await ev((hgt) => { const cb = window.__cb, P = cb.Player; P.y = cb.groundHeight(P.x, P.z) + hgt; P.onGround = false; P.vy = 0; }, hgt);
      const r = await run(75, [], '[cb.Player.health, cb.Player.state]');
      return { hp: r[r.length - 1][0], states: [...new Set(r.map(q => q[1]))] };
    };
    const a = await drop(1.2), b = await drop(3), c = await drop(6.5), d = await drop(14);
    check('a drop from a metre or so does nothing', a.hp === 100, a);
    check('three metres hurts a little', b.hp < 100 && b.hp > 85, b);
    check('six and a half metres knocks you down and hurts', c.states.includes('fly') && c.hp < 75, c);
    check('fourteen metres is the end', d.hp <= 0, d);
    await ev(() => { const cb = window.__cb; cb.Game.over = false; if (cb.Game.revive) cb.Game.revive(); cb.Player.health = 100; });
    await step(1);
    lap('fall');
  }
  const ok = results.filter(r => r[1]).length;
  console.log(`SUMMARY ${ok}/${results.length} passed` + (ok < results.length ? '; failed: ' + results.filter(r => !r[1]).map(r => r[0]).join(' | ') : ''));
}
