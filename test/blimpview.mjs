// ---------- V207: the Cobalt Bay blimp ----------
// node test/play.mjs blimpview
export async function blimpview({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__says = [];
    cb.HUD.toast = (t) => window.__toasts.push(t); const say0 = cb.HUD.say.bind(cb.HUD); cb.HUD.say = (w, l, d) => { window.__says.push(w + ': ' + l); if (w === 'Captain Ruiz') say0(w, l, d); };
    cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; if (cb.IceCream) cb.IceCream.t = 1e9;
    cb.Save.d.cash = 2000;
  });
  // (a camera of the test's own: at a point, looking at another, both worked out fresh each frame)
  const look = (fnSrc) => ev((src) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; const f = new Function('cb', 'B', src); cb.CameraRig.update = () => { const [p, t, fov] = f(cb, cb.Blimp), C = cb.camera; C.position.set(p[0], p[1], p[2]); C.lookAt(t[0], t[1], t[2]); if (fov && Math.abs(C.fov - fov) > 0.01) { C.fov = fov; C.updateProjectionMatrix(); } C.updateMatrixWorld(); }; }, fnSrc);
  const unlook = () => ev(() => { const cb = window.__cb; if (cb.CameraRig._u) { cb.CameraRig.update = cb.CameraRig._u; cb.CameraRig._u = null; } });
  // (off its flank at d metres, a little below, looking at it)
  const flank = (d, up, fov) => look(`const r = [-Math.cos(B.h), Math.sin(B.h)]; return [[B.x + r[0] * ${d} + Math.sin(B.h) * 10, B.y + ${up}, B.z + r[1] * ${d} + Math.cos(B.h) * 10], [B.x + Math.sin(B.h) * 4, B.y - 2, B.z + Math.cos(B.h) * 4], ${fov}];`);

  // ---------- by day: up on its loop ----------
  await ev(() => { const cb = window.__cb, B = cb.Blimp; B.onLoop(B.loopLen * 0.04); const P = cb.Player; P.place(B.x + 40, B.z - 60, 0); });
  await step(1);
  const a0 = await ev(() => { const B = window.__cb.Blimp; return { x: B.x, z: B.z, y: B.y }; });
  await step(5);
  const a = await ev((a0) => {
    const cb = window.__cb, B = cb.Blimp;
    // (the loop's heights over the ground, and its clearance over the rooftops, all the way round)
    let lo = 1e9, hi = -1e9, clr = 1e9, at = null;
    for (let k = 0; k < 800; k++) { const p = B.loop.getPointAt(k / 800), t = B.loop.getTangentAt(k / 800), up = p.y - Math.max(0, cb.groundHeight(p.x, p.z)), c = p.y - 10.6 - B.roofAlong(p.x, p.z, Math.atan2(t.x, t.z)); lo = Math.min(lo, up); hi = Math.max(hi, up); if (c < clr) { clr = c; at = [Math.round(p.x), Math.round(p.z)]; } }
    return { mode: B.mode, up: Math.round(B.y - cb.groundHeight(B.x, B.z)), moved: Math.round(Math.hypot(B.x - a0.x, B.z - a0.z)), v: +B.v.toFixed(1), len: Math.round(B.loopLen), lo: Math.round(lo), hi: Math.round(hi), clr: Math.round(clr), at, screen: +B.screenM.emissiveIntensity.toFixed(2), nav: B.nav[0].visible, pitch: +B.pitch.toFixed(3), yawW: +(B.yawW || 0).toFixed(3) };
  }, a0);
  ok('by day the blimp drifts round its long loop over the city, 120 to 180 m up and clear of every rooftop, pitching and yawing gently (screen dark, lights off)', a.mode === 'loop' && a.up >= 115 && a.up <= 190 && a.lo >= 115 && a.hi <= 190 && a.len > 5000 && a.clr > 8 && a.moved > 30 && a.moved < 70 && a.screen === 0 && !a.nav, a);
  await flank(78, -12, 50);
  await step(0.1); await shot('blimp-day');
  await look('const P = cb.Player; return [[P.x, cb.groundHeight(P.x, P.z) + 1.7, P.z], [B.x, B.y, B.z], 62];');
  await step(0.1); await shot('blimp-day-from-street');
  await unlook();
  const snd = await ev(() => { const B = window.__cb.Blimp; return { low: +B.droneVol(60).toFixed(3), far: B.droneVol(900) }; });
  ok('its engines drone when it passes low over you, and you can\'t hear it from across the city', snd.low > 0.03 && snd.far === 0, snd);

  // ---------- after dark: the screen and the lights ----------
  await ev(() => { const cb = window.__cb; cb.Time.hour = 21.5; });
  await step(3);
  const n1 = await ev(() => { const B = window.__cb.Blimp; return { mode: B.mode, screen: +B.screenM.emissiveIntensity.toFixed(2), lit: +B.lit.toFixed(2), ad: B.adI, nav: B.nav.every(s => s.visible), map: !!B.screenM.emissiveMap }; });
  await step(6.6);
  const n2 = await ev(() => { const B = window.__cb.Blimp; return { ad: B.adI, screen: +B.screenM.emissiveIntensity.toFixed(2) }; });
  ok('after dark it\'s still up, its big screen lit and cycling the ads, the nav lights on', n1.mode === 'loop' && n1.lit > 0.9 && n1.screen > 1 && n1.nav && n1.map && n2.ad !== n1.ad && n2.screen > 1, { n1, n2 });
  await ev(() => { window.__cb.Blimp.adT = 4; });
  await flank(78, -12, 50);
  await step(0.1); await shot('blimp-night');
  await ev(() => { window.__cb.Blimp.adI = 1; window.__cb.Blimp.adT = 0.01; });
  await look('const r = [-Math.cos(B.h), Math.sin(B.h)]; return [[B.x - r[0] * 150 + Math.sin(B.h) * 60, B.y - 70, B.z - r[1] * 150 + Math.cos(B.h) * 60], [B.x, B.y - 4, B.z], 40];');
  await step(0.2); await shot('blimp-night-other-side');
  await unlook();

  // ---------- midnight: home to the mast ----------
  await ev(() => { const cb = window.__cb; cb.Time.hour = 23.99; });
  await step(1);
  await ev(() => { window.__cb.Time.hour = 0.2; });
  await step(1);
  const h1 = await ev(() => { const B = window.__cb.Blimp; const last = B.segs[B.segs.length - 1], end = last && last.c.getPoint(1), m = B.moorPos(); return { mode: B.mode, kind: B.seg && B.seg.kind, ends: end ? Math.round(Math.hypot(end.x - m.x, end.z - m.z)) : null }; });
  // (the long way home, quickly: to the end of the way in, then down the quay)
  await ev(() => { const B = window.__cb.Blimp; if (B.seg && B.seg.kind === 'home') B.seg.s = B.seg.len - 1; });
  await step(2);
  const h2 = await ev(() => { const B = window.__cb.Blimp; return { kind: B.seg && B.seg.kind, up: Math.round(B.y - B.gy) }; });
  for (let k = 0; k < 8; k++) { await step(6); if (await ev(() => window.__cb.Blimp.mode === 'moored')) break; }
  await step(1);
  const h3 = await ev(() => { const cb = window.__cb, B = cb.Blimp, M = cb.BLIMP.mast; const nose = [B.x + Math.sin(B.h) * cb.BLIMP.L / 2, B.z + Math.cos(B.h) * cb.BLIMP.L / 2]; return { mode: B.mode, nose: +Math.hypot(nose[0] - M.x, nose[1] - M.z).toFixed(1), y: +(B.y - B.gy).toFixed(1), screen: B.screenM.emissiveIntensity, mast: B.mastLight.visible !== undefined }; });
  ok('at midnight it heads home and comes down the quay, nose in to its mooring mast (the screen off for the night)', h1.mode === 'home' && h1.kind === 'home' && h1.ends === 0 && h2.kind === 'land' && h2.up > 25 && h3.mode === 'moored' && h3.nose < 1.5 && h3.y > 9 && h3.y < 12 && h3.screen < 0.05, { h1, h2, h3 });
  await ev(() => { const cb = window.__cb, B = cb.BLIMP.booth; cb.Player.place(B.x + 6, B.z + 30, Math.PI); });
  await look('const M = cb.BLIMP.mast; return [[M.x - 78, B.gy + 9, M.z - 22], [M.x, B.gy + 7, M.z + 22], 55];');
  await step(0.6); await shot('moored-night');
  await unlook();

  // ---------- the mast and the booth on the map ----------
  const m = await ev(() => {
    const cb = window.__cb, B = cb.Blimp, Bo = cb.BLIMP.booth, all = cb.Missions.blips(), bl = all.find(b => b.name === 'Sunburst Sky Tours');
    return { blip: bl ? [Math.round(bl.x), Math.round(bl.z)] : null, desc: bl && bl.desc, where: cb.districtName(Bo.x, Bo.z), solid: !cb.pointFree(Bo.x - 1.2, Bo.z, 0.3), mast: !cb.pointFree(cb.BLIMP.mast.x, cb.BLIMP.mast.z, 0.3), ground: !!B.site && !!B.boothG };
  });
  ok('the mooring mast and the Sunburst Sky Tours booth are on the Bayview quay, solid, and on the map', m.blip && Math.abs(m.blip[0] - 1427) < 2 && /mooring mast/.test(m.desc || '') && m.solid && m.mast && m.ground, m);

  // ---------- seven in the morning: back up ----------
  await ev(() => { const cb = window.__cb; cb.Time.hour = 7.1; });
  await step(5);
  const u1 = await ev(() => { const B = window.__cb.Blimp; return { mode: B.mode, kind: B.seg && B.seg.kind, up: +(B.y - B.gy).toFixed(1) }; });
  await step(6);
  const u2 = await ev(() => { const B = window.__cb.Blimp; return { up: +(B.y - B.gy).toFixed(1), blips: B.blips().length }; });
  ok('at seven in the morning it lets go of the mast and climbs away, back to its loop', u1.mode === 'up' && u1.kind === 'lift' && u2.up > u1.up + 3 && u2.blips === 2, { u1, u2 });

  // ---------- a flight ----------
  await ev(() => { const cb = window.__cb, B = cb.Blimp; cb.Time.hour = 11; B.onLoop(B.loopLen * 0.5); const A = B.askAt; cb.Player.place(A.x, A.z, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2; });
  await step(0.5);
  const f0 = await ev(() => { const cb = window.__cb, B = cb.Blimp, c0 = cb.Save.d.cash; const pr = B.promptE(k => '[' + k + ']'); const r = B.interact(); return { pr, r, paid: c0 - cb.Save.d.cash, act: !!cb.Acts.cur, far: Math.round(Math.hypot(B.x - cb.BLIMP.mast.x, B.z - cb.BLIMP.mast.z)) }; });
  await step(1);
  const f1 = await ev(() => { const cb = window.__cb, B = cb.Blimp, P = cb.Player, R = B.ride; return { phase: R && R.phase, mode: B.mode, slot: P.slot, st: P.state, cam: [cb.camera.position.x, cb.camera.position.y, cb.camera.position.z].map(Math.round), say: window.__says.find(s => /Welcome aboard/.test(s)) }; });
  ok('at the booth, E: a sightseeing flight for $250; the blimp comes in to the mast and you\'re aboard (out of sight in the gondola)', /\[E\] Sunburst Sky Tours/.test(f0.pr || '') && /\$250/.test(f0.pr) && f0.r && f0.paid === 250 && f0.act && f0.far > 100 && f1.phase === 'board' && f1.mode === 'moored' && f1.slot === -1 && f1.st === 'act' && !!f1.say, { f0, f1 });
  await step(3.5);
  await step(7);
  await shot('tour-liftoff');
  await step(18);
  for (let k = 0; k < 6 && await ev(() => { const B = window.__cb.Blimp; return !!(B.seg && B.seg.kind === 'lift'); }); k++) await step(2);
  const f2 = await ev(() => { const cb = window.__cb, B = cb.Blimp, R = B.ride, P = cb.Player; return { kind: B.seg && B.seg.kind, up: Math.round(B.y - B.gy), cam: [cb.camera.position.x, cb.camera.position.y, cb.camera.position.z].map(Math.round), shot: R.camShot, pd: Math.round(Math.hypot(P.x - B.x, P.z - B.z)), prompt: cb.Acts.prompt(k => '[' + k + ']') }; });
  await step(12);
  const f3 = await ev(() => { const cb = window.__cb, B = cb.Blimp, R = B.ride; return { kind: B.seg && B.seg.kind, cam: [cb.camera.position.x, cb.camera.position.y, cb.camera.position.z].map(Math.round), shot: R.camShot, says: window.__says.filter(s => /^Captain Ruiz/.test(s)).length, marina: window.__says.some(s => /Lighthouse Marina/.test(s)) }; });
  const cm = Math.round(Math.hypot(f3.cam[0] - f1.cam[0], f3.cam[1] - f1.cam[1], f3.cam[2] - f1.cam[2]));
  ok('the blimp lifts off and the tour camera goes with it (from the quay, then out of the windows and round the ship), you carried along in the gondola', f2.kind === 'tour' && f2.up > 50 && f2.pd < 15 && /Skip to the landing/.test(f2.prompt || '') && f1.cam[1] < 8 && f2.cam[1] > 40 && cm > 250 && f2.shot !== 'quay' && f3.kind === 'tour', { f2, f3, cm });
  ok('the captain talks you round it: the welcome aboard, then the marina and the lighthouse', f3.says >= 2 && f3.marina, f3);
  await ev(() => { const R = window.__cb.Blimp.ride; R.shot = 'window'; R.shotT = 0; });
  await step(0.3); await shot('tour-window-marina');
  // (on to Cobalt Tower)
  await ev(() => { const B = window.__cb.Blimp, R = B.ride, m = R.marks.find(q => q.id === 'tower'); B.seg.s = m.s - 330; R.shot = 'window'; R.shotT = 0; });
  await step(2.5);
  const f4 = await ev(() => { const cb = window.__cb, B = cb.Blimp, R = B.ride, T = cb.City.places.tower, C = cb.camera, f = C.getWorldDirection(new cb.THREE.Vector3()); const tx = T.x - C.position.x, ty = 140 - C.position.y, tz = T.z - C.position.z, l = Math.hypot(tx, ty, tz); return { aim: +(Math.acos(Math.min(1, (f.x * tx + f.y * ty + f.z * tz) / l)) * 180 / Math.PI).toFixed(1), d: Math.round(Math.hypot(B.x - T.x, B.z - T.z)), up: Math.round(B.y - B.gy), tower: window.__says.some(s => /Cobalt Tower/.test(s)), shot: R.camShot }; });
  await shot('tour-window-tower');
  ok('round the landmarks: out of the window at Cobalt Tower as the captain points it out, keeping well clear of it', f4.aim < 12 && f4.d > 120 && f4.tower && f4.shot === 'window', f4);
  await ev(() => { const R = window.__cb.Blimp.ride; R.shot = 'flank'; R.shotT = 3; });
  await step(0.3); await shot('tour-flank');
  const tc = await ev(() => {
    const B = window.__cb.Blimp, c = B.seg.c; let clr = 1e9, at = null;
    for (let k = 0; k < 600; k++) { const u = k / 600, p = c.getPointAt(u), t = c.getTangentAt(u), q = p.y - 10.6 - B.roofAlong(p.x, p.z, Math.atan2(t.x, t.z)); if (q < clr) { clr = q; at = [Math.round(p.x), Math.round(p.z)]; } }
    return { clr: Math.round(clr), at, len: Math.round(B.seg.len) };
  });
  ok('the tour route stays well clear of the rooftops all the way round', tc.clr > 8 && tc.len > 2500, tc);
  // E: skip to the landing
  await press('KeyE');
  await step(1.6);
  const s1 = await ev(() => {
    const cb = window.__cb, B = cb.Blimp, P = cb.Player, A = B.askAt;
    return { act: !!cb.Acts.cur, ride: !!B.ride, mode: B.mode, st: P.state, slot: P.slot, d: +Math.hypot(P.x - A.x, P.z - A.z).toFixed(1), tours: cb.Save.d.blimp.tours, toast: window.__toasts.slice(-1)[0], hour: +cb.Time.hour.toFixed(2) };
  });
  ok('E skips to the landing: the blimp\'s back on the mast and you\'re on foot by the booth, half an hour later', !s1.act && !s1.ride && s1.mode === 'moored' && s1.st === 'foot' && s1.slot >= 0 && s1.d < 2.5 && s1.tours === 1 && /landing on the mast/.test(s1.toast || '') && s1.hour > 11.4, s1);
  await shot('back-on-the-quay');

  // ---------- another flight, all the way back down ----------
  await ev(() => { const cb = window.__cb, B = cb.Blimp, A = B.askAt; cb.Time.hour = 13; cb.Player.place(A.x, A.z, -Math.PI / 2); });
  await step(0.3);
  const g0 = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash; cb.Blimp.interact(); return { paid: c0 - cb.Save.d.cash }; });
  await step(5);
  // (through the lift and the tour quickly, to the last stretch of the tour before the way in)
  await ev(() => { const B = window.__cb.Blimp; if (B.seg && B.seg.kind === 'lift') { B.seg.s = B.seg.len - 0.01; B.v = 8; } });
  await step(0.2);
  const gj = await ev(() => { const B = window.__cb.Blimp; if (B.seg && B.seg.kind === 'tour') { B.seg.s = B.seg.len - 15; B.v = 9; } return B.seg && B.seg.kind; });
  await step(4);
  const g1 = await ev(() => { const B = window.__cb.Blimp; return { kind: B.seg && B.seg.kind }; });
  await step(14);
  const g2 = await ev(() => { const cb = window.__cb, B = cb.Blimp; return { kind: B.seg && B.seg.kind, shot: B.ride && B.ride.camShot, v: +B.v.toFixed(1) }; });
  await shot('tour-arrive');
  let g3 = null;
  for (let k = 0; k < 10; k++) {
    await step(5);
    g3 = await ev(() => { const cb = window.__cb, B = cb.Blimp, P = cb.Player, A = B.askAt; return { act: !!cb.Acts.cur, mode: B.mode, st: P.state, slot: P.slot, d: +Math.hypot(P.x - A.x, P.z - A.z).toFixed(1), tours: cb.Save.d.blimp.tours, landed: window.__says.some(s => /on the mast|back to the ground/.test(s)), toast: window.__toasts.slice(-1)[0] }; });
    if (!g3.act) break;
  }
  ok('left to the end, it comes back down the quay onto the mast and you step off by the booth, on foot', g0.paid === 250 && gj === 'tour' && g1.kind === 'land' && g2.kind === 'land' && g2.shot === 'arrive' && g3 && !g3.act && g3.mode === 'moored' && g3.st === 'foot' && g3.slot >= 0 && g3.d < 2.5 && g3.tours === 2 && g3.landed && /Back on the quay/.test(g3.toast || ''), { g0, gj, g1, g2, g3 });

  // ---------- shot at: holed, it limps home ----------
  // (somewhere on its loop over a crossing, with a clear shot up at it from the middle of the street)
  await ev(() => {
    const cb = window.__cb, B = cb.Blimp; cb.Time.hour = 15; if (cb.Acts.cur) cb.Acts.abort();
    for (let k = 0; k < 400; k++) {
      const s = k / 400, p = B.loop.getPointAt(s), n = cb.nearestNode(p.x, p.z); if (!n) continue;
      const x = n[0] * 80, z = n[1] * 80, d = Math.hypot(p.x - x, p.z - z);
      if (d > 120 || cb.districtName(x, z) === 'Downtown') continue;
      const gy = cb.groundHeight(x, z);
      if (!cb.Shots.clear(x, gy + 1.6, z, p.x, p.y - 8, p.z)) continue;
      cb.Player.place(x, z, 0); B.onLoop(s * B.loopLen); window.__shootAt = [x, z]; return;
    }
  });
  await step(0.5);
  const d0 = await ev(() => {
    const cb = window.__cb, B = cb.Blimp, P = cb.Player;
    // (a marksman's rifle, straight up at it)
    const W = cb.WEAPONS.marksman, mx = P.x, my = P.y + 1.5, mz = P.z;
    for (let k = 0; k < 6; k++) cb.Shots.fire(P, W, mx, my, mz, B.x, B.y, B.z, 0);
    return { at: window.__shootAt, dist: Math.round(Math.hypot(B.x - mx, B.y - my, B.z - mz)), hurt: B.hurt, holes: B.holes.length, mode: B.mode, toast: window.__toasts.find(t => /holed the Sunburst/.test(t)) };
  });
  await step(3);
  const d1 = await ev(() => { const cb = window.__cb, B = cb.Blimp, Bo = cb.BLIMP.booth; cb.Police.reset(); return { mode: B.mode, kind: B.seg && B.seg.kind, v: +B.v.toFixed(1), segV: B.seg && B.seg.v, screen: B.screenM.emissiveIntensity }; });
  ok('shoot it and it\'s holed (torn patches on its skin): it gives up its loop and limps home to the mast, slowly', d0.hurt && d0.holes >= 4 && d0.mode === 'home' && !!d0.toast && d1.mode === 'home' && d1.v <= 9.5 && d1.segV <= 6, { d0, d1 });
  await flank(55, -34, 60);
  await step(0.1); await shot('blimp-holed');
  await unlook();
  const d2 = await ev(() => { const cb = window.__cb, B = cb.Blimp, A = B.askAt; B.moor(); cb.Player.place(A.x, A.z, -Math.PI / 2); return { pr: B.promptE(k => k) }; });
  await ev(() => { window.__cb.Time.hour = 6; });
  await step(1);
  const d3 = await ev(() => { const B = window.__cb.Blimp; return { hurt: B.hurt, holes: B.holes.length, hp: B.hp }; });
  ok('no flights while it\'s holed; patched up on the mast overnight, ready again in the morning', /no flights today/.test(d2.pr || '') && !d3.hurt && d3.holes === 0 && d3.hp === 600, { d2, d3 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
