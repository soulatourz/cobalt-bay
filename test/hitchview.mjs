// ---------- V195: hitchhikers ----------
// node test/play.mjs hitchview
export async function hitchview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__says = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = (w, l) => window.__says.push(w + ': ' + l); cb.Save.d.settings.tips = false; cb.Time.hour = 14; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 600; cb.Hitch.t = 1e9;
    const n = cb.nearestNode(560, 610), x = n[0] * 80 + 3.2, z = n[1] * 80 - 30;
    cb.Player.place(x, z, 0); const v = cb.Vehicles.spawn('sedan', x, z, 0); cb.Game.enterVehicle(v); v.health = 5000; window.__hv = v;
  });
  await step(1);
  // someone up ahead with their thumb out
  const tryHere = async () => ev(() => {
    const cb = window.__cb, v = window.__hv, H0 = cb.Hitch;
    for (let k = 0; k < 8 && !H0.h; k++) { H0.spawn(v); if (!H0.h) { const n = cb.nearestNode(v.x + 80 * (k % 3 - 1), v.z - 80 * Math.floor(k / 3)); v.x = n[0] * 80 + 3.2; v.z = n[1] * 80 - 30; v.h = 0; } }
    const H = H0.h; if (!H) return null;
    const fx = Math.sin(v.h), fz = Math.cos(v.h), ahead = (H.x - v.x) * fx + (H.z - v.z) * fz, right = (H.x - v.x) * -fz + (H.z - v.z) * fx;
    return { ahead: Math.round(ahead), right: +right.toFixed(1), onRoad: cb.onRoad(H.x, H.z), blip: H0.blips()[0] && H0.blips()[0].name };
  });
  const a = await tryHere();
  await step(0.5);
  const a2 = await ev(() => { const H = window.__cb.Hitch.h; return H ? { state: H.state, w: +H.p.anim.overW.toFixed(1) } : null; });
  {
    const st = await ev(() => { const H = window.__cb.Hitch.h; return { x: H.p.x, y: H.p.y, z: H.p.z, h: H.p.h }; });
    await ev(([x, y, z, h]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(x + Math.sin(h) * 4 + 1.5, y + 1.7, z + Math.cos(h) * 4); C.lookAt(x, y + 1.1, z); C.updateMatrixWorld(); }; }, [st.x, st.y, st.z, st.h]);
    await step(0.05); await shot('hitchhiker');
    await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  }
  ok('out driving, someone up ahead on your side of the road with their thumb out (on the map)', a && a.ahead > 60 && a.right > 0 && a.right < 15 && !a.onRoad && a.blip === 'A hitchhiker' && a2 && a2.state === 'wait' && a2.w === 1, { a, a2 });
  // pull up beside them and stop: they get in, the destination on the map
  const pull = () => ev(() => { const cb = window.__cb, v = window.__hv, H = cb.Hitch.h; v.x = H.x + Math.cos(v.h) * 3.4 * -(-1); v.z = H.z; v.z = H.z; v.vx = v.vz = 0; });
  await pull();
  await step(3);
  const b = await ev(() => { const cb = window.__cb, v = window.__hv, H = cb.Hitch.h; return H ? { state: H.state, pax: v.paxLook === H.look, dest: H.dest && H.dest.name, blip: cb.Hitch.blips()[0] && cb.Hitch.blips()[0].target, said: window.__says.slice(-1)[0], toast: window.__toasts.slice(-1)[0] } : null; });
  ok('pull up beside them and stop: they get in, and where they\'re headed goes on your map', b && b.state === 'ride' && b.pax && !!b.dest && b.blip && /ride to/.test(b.toast || ''), b);
  // get them there: they pay
  const c0 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => { const cb = window.__cb, v = window.__hv, H = cb.Hitch.h; v.x = H.dest.x + 6; v.z = H.dest.z + 6; v.vx = v.vz = 0; });
  await step(1);
  const c = await ev(() => { const cb = window.__cb, v = window.__hv; return { h: !!cb.Hitch.h, pax: !!v.paxLook, cash: cb.Save.d.cash, toast: window.__toasts.slice(-1)[0], S: cb.Save.d.hitch }; });
  ok('get them there and they pay for the ride ($40 to $120) and get out', !c.h && !c.pax && c.cash - c0 >= 30 && c.cash - c0 <= 140 && /pays you/.test(c.toast || '') && c.S.rides === 1, { c0, c });
  // one who isn't what they look like: the gun comes out; you stop and pay
  const rob = async () => {
    await ev(() => { const cb = window.__cb, v = window.__hv, n = cb.nearestNode(560, 610); v.x = n[0] * 80 + 3.2; v.z = n[1] * 80 - 30; v.h = 0; v.vx = v.vz = 0; });
    const r = await tryHere(); await ev(() => { window.__cb.Hitch.h.robber = true; }); await pull(); await step(3);
    await ev(() => { const H = window.__cb.Hitch.h; H.t = 30; });
    await step(0.3);
    return r;
  };
  await rob();
  const d0 = await ev(() => { const cb = window.__cb, H = cb.Hitch.h; return { state: H && H.state, cash: cb.Save.d.cash, toast: window.__toasts.slice(-1)[0] }; });
  await step(2.2);
  const d = await ev(() => { const cb = window.__cb; return { h: !!cb.Hitch.h, cash: cb.Save.d.cash, pax: !!window.__hv.paxLook, toast: window.__toasts.slice(-1)[0], robbed: cb.Save.d.hitch.robbed }; });
  ok('now and then the gun comes out: stop and hand it over (half your cash, up to $400)', d0.state === 'rob' && /gun on you/.test(d0.toast || '') && !d.h && !d.pax && d0.cash - d.cash === Math.min(400, Math.floor(d0.cash / 2)) && d.robbed === 1, { d0, d });
  // ...or stand on the brakes from speed
  await rob();
  const e0 = await ev(() => { const cb = window.__cb, H = cb.Hitch.h; return { state: H && H.state, cash: cb.Save.d.cash }; });
  await ev(() => { const v = window.__hv; v.vx = Math.sin(v.h) * 16; v.vz = Math.cos(v.h) * 16; });
  await step(0.2);
  await ev(() => { const v = window.__hv; v.vx = 0; v.vz = 0; });
  await step(0.4);
  const e = await ev(() => { const cb = window.__cb; return { h: !!cb.Hitch.h, cash: cb.Save.d.cash, toast: window.__toasts.slice(-1)[0], foiled: cb.Save.d.hitch.foiled }; });
  ok('...or stand on the brakes from speed: into the dash, the gun under the seat, and they bail out', e0.state === 'rob' && !e.h && e.cash === e0.cash && /stand on the brakes/.test(e.toast || '') && e.foiled === 1, { e0, e });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
