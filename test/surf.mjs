// ---------- V77: surfing at the Point ----------
// node test/play.mjs surf
export async function surf({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 10; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.surf = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.Surf.askAt; P.place(A.x, A.z + 2, 0); cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.2;
  });
  await step(20);
  const w0 = await ev(() => { const S = window.__cb.Surf; return { waves: S.waves.length, locals: S.locals.length, staff: !!S.staff, breaking: S.waves.some(w => w.peel > w.x0 + 1) }; });
  ok('the Point: sets of waves rolling in and breaking, locals out on boards, someone at the shack', w0.waves >= 2 && w0.locals >= 2 && w0.staff && w0.breaking, w0);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.05; });
  await shot('the-point');
  await ev(() => { const cb = window.__cb, A = cb.Surf.askAt; cb.Player.place(A.x, A.z, Math.PI); });
  await step(0.5);
  const r0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await ev(() => window.__cb.Surf.interact());
  await step(1.5);
  const r1 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, me: !!cb.Surf.me, board: cb.Surf.myBoard.visible, cash: cb.Save.d.cash }; });
  ok('the shack: a board for the session ($25), and you\'re out on it', /surfboard/.test(r0.prompt) && r1.act === 'Surfing' && r1.me && r1.board && r1.cash === r0.cash - 25, [r0.prompt, r1]);
  // paddle out (W, with the camera looking out to sea)
  const z0 = await ev(() => window.__cb.Surf.me.z);
  await step(5, ['KeyW']);
  const z1 = await ev(() => window.__cb.Surf.me.z);
  ok('W paddles you out', z1 - z0 > 4, { z0, z1 });
  await shot('paddling');
  // a wave: sit where it'll pick you up, face the beach, paddle with it, Space when it lifts you
  const c = await ev(async () => {
    const cb = window.__cb, S = cb.Surf, M = S.me;
    let w = S.waves.find(w => w.z > cb.SURFING ? 0 : 0);
    w = S.waves.filter(w => w.z > 1060 && w.z < 1110).sort((a, b) => a.z - b.z)[0] || S.makeWave();
    if (!S.waves.includes(w)) { w.z = 1085; S.waves.push(w); }
    M.x = w.x0 + w.L * 0.55; M.z = w.z - 1.5; M.h = Math.PI; M.vxw = 0; M.vzw = -1.4;
    cb.CameraRig.yaw = 0;
    let caught = false;
    for (let f = 0; f < 30 * 8 && !caught; f++) {
      cb.Input.keys.add('KeyW');
      if (M.catchable) { cb.Input.pressed.add('Space'); }
      cb.Game.frame(1 / 30);
      cb.Input.pressed.delete('Space');
      if (M.mode === 'ride') caught = true;
      // (keep up with it: a good paddler gets on it)
      if (!caught) { M.z = Math.min(M.z, w.z - 1.2); M.x = Math.max(M.x, w.peel + 6); }
    }
    cb.Input.keys.delete('KeyW');
    return { caught, mode: M.mode, wz: +w.z.toFixed(1), peel: +(w.peel - w.x0).toFixed(1) };
  });
  ok('facing the beach, paddling as a wave comes: Space pops you up and you\'re riding', c.caught, c);
  await step(1.2, ['KeyW']);
  await shot('riding');
  await step(6, ['KeyW']);
  const s0 = await ev(() => { const cb = window.__cb, S = cb.Save.d.surf; return { rides: S && S.rides, best: S && S.best, mode: cb.Surf.me && cb.Surf.me.mode }; });
  ok('the ride ends (along the wave to its end, or the white water), scored and kept', s0.rides >= 1 && s0.best > 20, s0);
  await ev(() => window.__cb.Acts.skip());
  await step(1.5);
  const e0 = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, me: !!cb.Surf.me, onSand: cb.Player.z < cb.SHORE_Z, state: cb.Player.state }; });
  ok('E: board handed back, on the sand again', !e0.act && !e0.me && e0.state === 'foot', e0);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
