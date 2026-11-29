// ---------- V176: Skyways, the floatplane air race ----------
// node test/play.mjs skywaysview
export async function skywaysview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 11; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; if (cb.Bikers) cb.Bikers.t = 9999; const S = cb.SKYWAYS.start; const v = cb.Vehicles.spawn('seaplane', S.x, S.z - 40, 0, { y: cb.WATER_Y - 0.22 }); v.onGround = true; v.onWater = true; cb.Player.place(S.x, S.z - 45, 0); cb.Game.enterVehicle(v); window.__sp = v; });
  await step(1.5);
  // every ring over open air: well clear of the ground under it
  const a = await ev(() => { const cb = window.__cb, K = cb.Skyways; return { rings: K.rings.map(g => +(g.y - Math.max(cb.groundHeight(g.x, g.z), cb.Aircraft.floor(g.x, g.z, g.y))).toFixed(0)), mk: cb.Markers.list.has('sky-start'), blip: cb.Skyways.blips()[0].name }; });
  ok('Skyways: in a floatplane off the marina the start buoy shows; nine rings, each well clear of what\'s under it', a.mk && a.rings.length === 9 && a.rings.every(h => h > 12), a);
  // onto the buoy, slow: the countdown, then go
  await ev(() => { const cb = window.__cb, v = window.__sp, S = cb.SKYWAYS.start; v.x = S.x; v.z = S.z; v.vx = v.vz = 0; v.airSpeed = 0; v.floorT = 0; });
  await step(0.5);
  const b = await ev(() => { const R = window.__cb.Skyways.run; return { run: !!R, count: R && +R.count.toFixed(1), vis: window.__cb.Skyways.meshes.filter(m => m.visible).length }; });
  await step(3.2);
  const b2 = await ev(() => { const R = window.__cb.Skyways.run; return { count: R && +R.count.toFixed(1), t: R && +R.t.toFixed(1) }; });
  ok('onto the buoy: a three-second countdown, the first two rings showing, then the clock runs', b.run && b.count > 2 && b.vis === 2 && b2.count <= 0 && b2.t > 0, { b, b2 });
  // fly it: an autopilot looks at the next ring (and the jetty at the end), the throttle open; at the end a glide
  // down to the water short of the jetty, throttle off, and taxi up
  await ev(() => {
    const cb = window.__cb, v = window.__sp, K = cb.Skyways, C = cb.camera, fwd = new cb.THREE.Vector3();
    window.__ap = { log: [] };
    cb.CameraRig.update = function () {
      const R = K.run; if (!R) return;
      let tx, ty, tz;
      const F = K.finishAt(), alt = v.y - v.floorY, dF = Math.hypot(F.x - v.x, F.z - v.z);
      if (R.i < K.rings.length) { const g = K.rings[R.i]; tx = g.x + g.nx * 30; ty = g.y; tz = g.z + g.nz * 30; v.thr = 1; }
      else if (!v.onGround) {
        // (the approach: throttle off, down toward the water short of the buoy, then level a few metres up until she
        // slows to the stall and settles on)
        const P9 = K.rings[K.rings.length - 1], ux = (F.x - P9.x), uz = (F.z - P9.z), uL = Math.hypot(ux, uz), Tx = F.x - ux / uL * 120, Tz = F.z - uz / uL * 120;
        v.thr = 0;
        if (alt < 6) { tx = v.x + ux / uL * 400; tz = v.z + uz / uL * 400; ty = v.y + 1.6 - 400 * 0.026; }
        else { tx = Tx; tz = Tz; ty = cb.WATER_Y - 1; }
      }
      else { tx = F.x; ty = v.y + 1.6; tz = F.z; v.thr = dF > 20 && Math.hypot(v.vx, v.vz) < 5 ? 0.3 : 0; }
      // (sit behind the plane, look at the target)
      const dx = tx - v.x, dy = ty - (v.y + 1.6), dz = tz - v.z, L = Math.hypot(dx, dy, dz) || 1;
      C.position.set(v.x - dx / L * 16, v.y + 1.6 - dy / L * 16 + 0.0, v.z - dz / L * 16);
      C.lookAt(tx, ty, tz); C.updateMatrixWorld();
      void fwd;
    };
  });
  const rows = [];
  for (let k = 0; k < 90; k++) {
    await step(2);
    const r = await ev(() => { const cb = window.__cb, v = window.__sp, R = cb.Skyways.run; return { i: R ? R.i : -1, t: R ? +R.t.toFixed(0) : null, x: v.x | 0, z: v.z | 0, alt: +(v.y - v.floorY).toFixed(0), sp: +v.airSpeed.toFixed(0), g: !!v.onGround, w: !!v.onWater, dead: !!v.dead, S: cb.Skyways.S() }; });
    rows.push(r);
    if (k === 8) await shot('ring');
    if (r.i === 6 && !rows.some(q => q.shot)) { r.shot = true; await shot('palmkey-ring'); }
    if (r.i < 0 || r.dead) break;
  }
  console.log('route', JSON.stringify(rows.map(r => [r.i, r.t, r.x, r.z, r.alt, r.sp, r.g ? 1 : 0])));
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  const last = rows[rows.length - 1], S = await ev(() => window.__cb.Skyways.S());
  ok('round the course in the floatplane: all nine rings, down on the water and across the finish buoy, timed', last.i === -1 && !last.dead && S.runs === 1 && S.best > 60, { last, S });
  await step(0.5); await shot('finished');
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
