// ---------- V219: the freight line ----------
// node test/play.mjs freightview
export async function freightview({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.HUD.big = () => {}; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.RoadRage.ambT = 1e9;
  });
  // the camera put somewhere for a picture, and given back
  const cam = (p, t) => ev(([p, t]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(p[0], p[1], p[2]); C.lookAt(t[0], t[1], t[2]); C.updateMatrixWorld(); }; }, [p, t]);
  const uncam = () => ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  const SHORT = ['loco', 'flat', 'box', 'tank', 'hopper', 'well', 'flat', 'box', 'hopper', 'tank'];

  // ---- the route: clear of buildings, the sea, the metro and anything solid ----
  const a = await ev(() => {
    const cb = window.__cb, F = cb.Freight, FR = cb.FREIGHT, p = {}, out = { n: 0, sea: 0, metro: 0, deck: 0, bad: [] };
    const lanes = [[() => 0, F.sPW + 2, F.sPE - 2], [(s) => F.loopOff(s), F.sQz(FR.loop.z0), F.sQz(FR.loop.z1)], [(s) => F.storeOff(s), F.sQz(FR.store.z0), F.sQz(FR.store.z0 + 40)]];
    for (const [off, s0, s1] of lanes) for (let s = s0; s <= s1; s += 1) {
      F.at(s, p); const o = off(s), x = p.x + p.rx * o, z = p.z + p.rz * o, y = F.railY(s); out.n++;
      if (cb.groundHeight(x, z) < cb.WATER_Y + 0.3) out.sea++;
      if (cb.Metro.under(x, z, 2)) out.metro++;
      for (const c of cb.Grid.query(x - 2.5, z - 2.5, x + 2.5, z + 2.5, [])) {
        if (c.dead || c.kind === 'railbed') continue;
        if (c.isBox) {
          if (c.h < y + 0.3 || (c.y0 !== undefined && c.y0 > y + 6.5)) continue;
          const qx = Math.max(c.x0, Math.min(x, c.x1)), qz = Math.max(c.z0, Math.min(z, c.z1));
          if (Math.hypot(qx - x, qz - z) < 1.75 && out.bad.length < 8) out.bad.push(['box', c.kind, Math.round(s), Math.round(c.x0), Math.round(c.z0)]);
        } else if (Math.hypot(c.x - x, c.z - z) < 1.75 + c.r && out.bad.length < 8) out.bad.push(['circle', c.kind, Math.round(s), Math.round(c.x), Math.round(c.z)]);
      }
      if (cb.City.bldg.some(b => x > b.x0 - 1.7 && x < b.x1 + 1.7 && z > b.z0 - 1.7 && z < b.z1 + 1.7)) out.bad.push(['bldg', Math.round(s)]);
    }
    out.len = Math.round(F.sPE - F.sPW); out.stored = F.stored.length;
    return out;
  });
  ok('the route (2.2 km out of the tunnels, the loop and the siding) sampled every metre: no building, sea, metro or anything solid in the way', a.n > 2500 && !a.sea && !a.metro && !a.bad.length, a);

  // ---- the crossings where the line meets the streets ----
  const b = await ev(() => {
    const cb = window.__cb, F = cb.Freight, p = {};
    let miss = 0, onroad = 0;
    for (let s = F.sPW; s <= F.sPE; s += 0.5) { F.at(s, p); if (cb.onRoad(p.x, p.z)) { onroad++; if (!F.crossings.some(C => s >= C.s0 - 0.6 && s <= C.s1 + 0.6)) miss++; } }
    return { n: F.crossings.length, miss, onroad, xs: F.crossings.map(C => ({ id: C.id, x: Math.round(C.x), z: Math.round(C.z), road: cb.onRoad(C.x, C.z), gates: C.gates.length, masts: C.gates.every(g => !cb.onRoad(g.mx, g.mz) && !cb.onRoad(g.bx, g.bz)) })) };
  });
  ok('crossings found wherever the line meets a road (none missed), each with a gate for each lane and its masts off the road', b.n === 4 && b.miss === 0 && b.onroad > 30 && b.xs.every(x => x.road && x.gates === 2 && x.masts), b);

  // ---- the yard: the passing loop and the siding of cars standing ----
  const y = await ev(() => { const cb = window.__cb, F = cb.Freight; cb.Player.place(2889, 200, 0); return { stored: F.stored.length, kinds: [...new Set(F.stored.map(c => c.k))], blip: F.blips().length }; });
  await cam([2942, 13, 150], [2902, 1.5, 232]); await step(0.3); await shot('yard'); await uncam();
  ok('the quayside yard: a passing loop beside the main and a siding of parked cars of several kinds', y.stored >= 10 && y.kinds.length >= 3, y);

  // ---- a train up to a crossing: the lights and the bell, the gates down before it; the traffic and the people wait;
  // the horn first; the gates up after it ----
  await ev((SHORT) => {
    const cb = window.__cb, F = cb.Freight, C = F.crossings[2], [A, B] = F.trains;
    F.park(B); F.put(A, C.s0 - 125, 1, 6.5, SHORT);
    F.hornLog.length = 0; C.log.length = 0;
    cb.Player.place(C.x + 9.6, C.z - 24, 0);
    const mk = (x, z, h, route) => { const v = cb.Vehicles.spawn('sedan', x, z, h); cb.Traffic.makeTrafficAI(v, route); v.ai.cruise = 11; return v; };
    window.__tS = mk(C.x - 3.2, 572, 0, [[34, 7], [34, 8], [34, 9], [34, 10]]);
    window.__tN = mk(C.x + 3.2, 668, Math.PI, [[34, 9], [34, 8], [34, 7], [34, 6]]);
    window.__pp = [];
    for (const [x, z] of [[C.x + 9.5, 604], [C.x + 9.5, 630], [C.x - 9.5, 604], [C.x - 9.5, 630], [C.x + 9.5, 609], [C.x - 9.5, 625], [C.x + 9.5, 626], [C.x - 9.5, 609]]) { const p = cb.Peds.spawnAt(x, z, {}); if (p) { p.frtSide = Math.sign(p.z - C.z); window.__pp.push(p); } }
  }, SHORT);
  await step(1.5);
  const c0 = await ev(() => { const C = window.__cb.Freight.crossings[2]; return { flash: C.flashing, gate: +C.gate.toFixed(2) }; });
  let arrived = null;
  for (let k = 0; k < 30 && !arrived; k++) {
    await step(1);
    arrived = await ev(() => {
      const cb = window.__cb, F = cb.Freight, C = F.crossings[2], e = C.log.find(l => l.ev === 'train');
      if (!e) return null;
      const held = (v) => { const g = C.gates.find(q => Math.sin(v.h) * q.hx + Math.cos(v.h) * q.hz > 0.6); if (!g) return { sp: +v.speed.toFixed(2), gap: null, h: +v.h.toFixed(2) }; const t = (v.x - C.m0x) * g.hx + (v.z - C.m0z) * g.hz; return { sp: +v.speed.toFixed(2), gap: +(g.stop - (t + v.t.mo + v.t.L / 2)).toFixed(1) }; };
      const crossed = window.__pp.filter(p => !p.removed && Math.abs(p.x - C.x) < 14 && Math.sign(p.z - C.z) !== p.frtSide).length;
      const waiting = window.__pp.filter(p => !p.removed && p.frtWait).length;
      return { e, s: held(window.__tS), n: held(window.__tN), sHeld: cb.Game.time - (window.__tS.frtHeld || -99) < 1, nHeld: cb.Game.time - (window.__tN.frtHeld || -99) < 1, crossed, waiting, peds: window.__pp.length, horn: F.hornLog.filter(h => h.x === 2) };
    });
  }
  await cam([2725.5, 8, 588], [2716, 1.5, 619]); await step(0.05); await shot('crossing-gates-down'); await uncam();
  ok('the lights flash and the bell rings at once; the gates are down before the train gets there', c0.flash && c0.gate < 0.5 && arrived && arrived.e.gate === 1 && arrived.e.flash, { c0, at: arrived && arrived.e });
  ok('the horn: sounded for the crossing before the engine reached it (two long, a short, a long)', arrived && arrived.horn.length >= 1 && arrived.horn[0].d > 5 && arrived.horn[0].t < arrived.e.t, arrived && arrived.horn);
  ok('the traffic both ways stops at the line and waits', arrived && arrived.s.sp < 0.5 && arrived.n.sp < 0.5 && arrived.s.gap > -0.3 && arrived.n.gap > -0.3 && arrived.s.gap < 16 && arrived.sHeld && arrived.nHeld, arrived && { s: arrived.s, n: arrived.n });
  ok('people walking up to the crossing wait on the sidewalk (none crossed while it was flashing)', arrived && arrived.crossed === 0 && arrived.waiting >= 1, arrived && { crossed: arrived.crossed, waiting: arrived.waiting, of: arrived.peds });
  let after = null;
  for (let k = 0; k < 50; k++) {
    await step(1);
    after = await ev(() => { const C = window.__cb.Freight.crossings[2]; return { gate: C.gate, flash: C.flashing, log: C.log.map(l => l.ev) }; });
    if (after.gate === 0 && !after.flash) break;
  }
  await step(5);
  const go = await ev(() => ({ s: +window.__tS.z.toFixed(1), n: +window.__tN.z.toFixed(1) }));
  ok('once the train has gone the gates go up, the lights stop, and the waiting cars go on over', after.gate === 0 && !after.flash && after.log.indexOf('up') > after.log.indexOf('train') && go.s > 625 && go.n < 610, { after, go });

  // ---- out on the strip at line speed (a long train); slowing round onto the quay and through the port ----
  const sp = await ev(() => { const cb = window.__cb, F = cb.Freight, [A] = F.trains; F.put(A, F.sPW + 160, 1, 19); return { cars: A.cars.length, len: Math.round(A.len) }; });
  await step(5);
  const s1 = await ev(() => { const cb = window.__cb, F = cb.Freight, [A] = F.trains, c = A.cars[0]; cb.Player.place(c.x - 40, -14, 0); return { v: +A.v.toFixed(1), x: Math.round(c.x) }; });
  await step(0.1);
  await cam([s1.x - 70, 11, -12], [s1.x - 170, 2, -42]); await step(0.05); await shot('long-train-strip'); await uncam();
  await ev((SHORT) => { const cb = window.__cb, F = cb.Freight, [A] = F.trains; F.put(A, F.sQ1 - 120, 1, 11, SHORT.slice(0, 6)); cb.Player.place(2889, 470, 0); window.__vq = 0; }, SHORT);
  let s2 = null;
  for (let k = 0; k < 20; k++) {
    await step(2);
    s2 = await ev(() => { const F = window.__cb.Freight, [A] = F.trains, lo = F.lo(A), hi = F.hi(A); if (lo > F.sQ0 && hi < F.sQ1) window.__vq = Math.max(window.__vq, A.v); return { v: +A.v.toFixed(2), head: Math.round(A.s), port: A.s > F.sB0 + 25, vq: +window.__vq.toFixed(2), sB0: Math.round(F.sB0) }; });
    if (s2.port) break;
  }
  ok('a train runs the strip at line speed (about 80 km/h), slows for the quay and crawls through the port (about 23 km/h)', sp.cars >= 9 && s1.v > 19.5 && s2.vq <= 11.05 && s2.vq > 8 && s2.port && s2.v <= 6.55 && s2.v > 4, { sp, s1, s2 });

  // ---- a car left on a crossing in front of a train: hit, smashed and shoved off the line ----
  await ev((SHORT) => {
    const cb = window.__cb, F = cb.Freight, [A] = F.trains, C = F.crossings[1];
    F.hits.length = 0;
    window.__hc = cb.Vehicles.spawn('sedan', C.x + 1.2, C.z, 0.1, { parked: true });
    F.put(A, C.s0 - 3, 1, 6.5, SHORT);
    cb.Player.place(C.x + 10, C.z - 26, 0);
  }, SHORT);
  await step(4);
  const h = await ev(() => { const F = window.__cb.Freight, v = window.__hc, q = F.project(v.cx, v.cz); return { hp: Math.round(v.health), d: q ? +q.d.toFixed(1) : null, hit: F.hits.filter(x => x.v === v.id).map(x => ({ imp: x.imp, front: x.front })), x: +v.x.toFixed(1), z: +v.z.toFixed(1) }; });
  await cam([2812, 6, 600], [2795, 1, 620]); await step(0.05); await shot('car-hit'); await uncam();
  ok('a car on the crossing is hit by the engine: smashed and shoved off the track', h.hit.length >= 1 && h.hit[0].imp > 3 && h.hit[0].front && h.hp < 700 && h.d !== null && Math.abs(h.d) > 2.4, h);

  // ---- a car parked on the line: the engineer sees it, brakes hard with the horn going and stops short; later he
  // eases forward and shoves it off ----
  await ev((SHORT) => {
    const cb = window.__cb, F = cb.Freight, [A] = F.trains, s = F.sQz(300), p = F.at(s);
    F.hits.length = 0; F.hornLog.length = 0;
    window.__pc = cb.Vehicles.spawn('sedan', p.x, p.z, 0.05, { parked: true });
    F.put(A, s - 85, 1, 11, SHORT);
    cb.Player.place(2889, 262, 0);
    window.__em = { emerg: false, squeal: false };
  }, SHORT);
  let br = null;
  for (let k = 0; k < 24; k++) {
    await step(1);
    br = await ev(() => { const F = window.__cb.Freight, [A] = F.trains; if (A.emergOn) window.__em.emerg = true; if (A.squeal) window.__em.squeal = true; return { v: +A.v.toFixed(2), d: A.obs ? +A.obs.d.toFixed(1) : null, hp: Math.round(window.__pc.health), hits: F.hits.length, alarm: F.hornLog.filter(x => x.alarm).length, em: window.__em }; });
    if (br.v < 0.02 && k > 6) break;
  }
  ok('a car parked on the line ahead: the engineer brakes hard, horn blasting, and stops short of it', br.v < 0.05 && br.d !== null && br.d > 0.3 && br.d < 9 && br.hp === 1000 && br.hits === 0 && br.alarm >= 1 && br.em.emerg, br);
  for (let k = 0; k < 14; k++) await step(2);
  const sh = await ev(() => { const F = window.__cb.Freight, [A] = F.trains, v = window.__pc, q = F.project(v.cx, v.cz); return { creep: A.creep, d: q ? +q.d.toFixed(1) : null, v: +A.v.toFixed(2), obs: !!A.obs }; });
  ok('left there, after a wait the train eases forward and shoves the car off the line, then carries on', sh.d !== null && Math.abs(sh.d) > 2.4 && !sh.obs, sh);

  // ---- climbing onto a slow train and riding it; jumping off ----
  const r0 = await ev((SHORT) => {
    const cb = window.__cb, F = cb.Freight, [A] = F.trains;
    F.put(A, F.sB0 + 28, 1, 5, ['loco', 'flat', 'box', 'tank', 'hopper']);
    A.cars[1].ctrs = [{ big: true, lz: 0, ly: 1.22, col: new cb.THREE.Color('#2f6aa8') }];
    const c = A.cars[1], sp = F.spots(c)[1], w = F.worldOf(c, c.W / 2 + 0.6, 0, sp[2]);
    cb.Player.place(w[0], w[2], c.h - Math.PI / 2);
    const prompt = F.promptE(k => k), did = F.interact();
    return { prompt, did, x: w[0], z: w[2] };
  }, SHORT);
  await step(4);
  const r1 = await ev(() => { const cb = window.__cb, F = cb.Freight, P = cb.Player, c = F.ride && F.ride.c; return { ride: !!F.ride, kind: c && c.k, st: P.state, up: c ? +(P.y - c.y).toFixed(2) : null, x: +P.x.toFixed(1), z: +P.z.toFixed(1), act: cb.Acts && cb.Acts.cur ? cb.Acts.cur.def.name : null }; });
  await shot('riding-flatcar');
  ok('E by a slow train climbs you onto the flatcar; you ride along on its deck', /Climb onto the flatcar/.test(r0.prompt || '') && r0.did && r1.ride && r1.kind === 'flat' && r1.st === 'act' && Math.abs(r1.up - 1.24) < 0.05 && Math.hypot(r1.x - r0.x, r1.z - r0.z) > 15, { r0, r1 });
  await press('KeyE');
  await step(0.6);
  const r2 = await ev(() => { const cb = window.__cb, F = cb.Freight, P = cb.Player, q = F.project(P.x, P.z); return { ride: !!F.ride, st: P.state, y: +(P.y - cb.groundHeight(P.x, P.z)).toFixed(2), d: q ? +q.d.toFixed(1) : null }; });
  ok('E again and you jump off, down beside the track', !r2.ride && r2.st === 'foot' && Math.abs(r2.y) < 0.1 && r2.d !== null && Math.abs(r2.d) > 2.4, r2);

  // ---- pulling the engineer out and driving the engine ----
  const d0 = await ev((SHORT) => {
    const cb = window.__cb, F = cb.Freight, [A] = F.trains;
    F.put(A, F.sB0 + 120, 1, 0, SHORT);
    const c = A.cars[0], w = F.worldOf(c, 2.3, 0, 7.6);
    cb.Player.place(w[0], w[2], c.h - Math.PI / 2);
    const prompt = F.promptE(k => k), did = F.interact();
    return { prompt, did, drv: !!F.drv, driver: A.driver };
  }, SHORT);
  await step(4, ['KeyW']);
  const d1 = await ev(() => { const [A] = window.__cb.Freight.trains; return { v: +A.v.toFixed(2) }; });
  await step(4, ['KeyS']);
  const d2 = await ev(() => { const [A] = window.__cb.Freight.trains; return { v: +A.v.toFixed(2) }; });
  await press('KeyE');
  await step(0.5);
  const d3 = await ev(() => { const cb = window.__cb, F = cb.Freight, [A] = F.trains; const r = { drv: !!F.drv, driver: A.driver, st: cb.Player.state }; cb.Police.reset(); return r; });
  ok('pull the engineer out of a stopped engine and drive it: W opens the throttle, S brakes, E climbs down', /Pull the engineer out/.test(d0.prompt || '') && d0.did && d0.drv && d0.driver === 'player' && d1.v > 1.2 && d2.v < 0.3 && !d3.drv && d3.driver === 'none' && d3.st === 'foot', { d0, d1, d2, d3 });

  // ---- your car over a crossing: the rails are flush, no bump ----
  await ev(() => {
    const cb = window.__cb, F = cb.Freight, C = F.crossings[3];
    F.park(F.trains[0]); F.park(F.trains[1]);
    for (const X of F.crossings) { X.gate = 0; X.on = false; }
    cb.Player.place(C.x + 6, 672, Math.PI);
    const v = cb.Vehicles.spawn('sedan', C.x + 3.2, 668, Math.PI); cb.Game.enterVehicle(v); window.__cv = v;
  });
  await step(0.6);
  await ev(() => { const v = window.__cv; v.x = 2643.2; v.z = 668; v.h = Math.PI; v.vx = 0; v.vz = -12; v.w = 0; window.__cvMax = { vy: 0, dy: 0, hit: v.lastHit }; });
  for (let k = 0; k < 20; k++) {
    await step(0.25, ['KeyW']);
    await ev(() => { const cb = window.__cb, v = window.__cv, M = window.__cvMax; if (!M.past) { M.vy = Math.max(M.vy, Math.abs(v.vy)); M.dy = Math.max(M.dy, Math.abs(v.y - cb.groundHeight(v.x, v.z))); } if (Math.abs(v.z - 617) < 6) M.spAt = +v.speed.toFixed(1); if (v.z < 598 && !M.past) M.past = { z: +v.z.toFixed(1), hp: Math.round(v.health), hit: v.lastHit !== M.hit }; });
  }
  const cv = await ev(() => { const v = window.__cv, M = window.__cvMax; return { past: M.past, spAt: M.spAt, vy: +M.vy.toFixed(3), dy: +M.dy.toFixed(3) }; });
  ok('your car drives over a crossing smoothly: no bump, no knock, no damage', cv.past && cv.spAt > 6 && cv.vy < 0.3 && cv.dy < 0.05 && cv.past.hp === 1000 && !cv.past.hit, cv);
  await ev(() => { const cb = window.__cb; const v = window.__cv; cb.Game.exitVehicle(true); v.remove(); });

  // ---- by night: the headlight, the ditch lights and the beam on the track ----
  await ev(() => { const cb = window.__cb, F = cb.Freight, [A] = F.trains; cb.Time.hour = 22.3; F.put(A, F.sPW + 300, 1, 15); const c = A.cars[0]; cb.Player.place(c.x + 40, -14, 0); });
  await step(1.2);
  const n = await ev(() => { const cb = window.__cb, F = cb.Freight; return { lamps: F.stock.lamp.n, beam: F.beams.filter(b => b.visible).length, x: Math.round(F.trains[0].cars[0].x) }; });
  await cam([n.x + 45, 6, -16], [n.x - 10, 2, -40]); await step(0.05); await shot('night-train'); await uncam();
  ok('at night the engine shows its headlight and ditch lights, and lights the track ahead', n.lamps >= 4 && n.beam >= 1, n);
  await ev(() => { window.__cb.Time.hour = 12; });

  // ---- the frame cost, by a crossing with a train going over it ----
  const fc = await ev((SHORT) => {
    const cb = window.__cb, F = cb.Freight, [A] = F.trains, C = F.crossings[2];
    F.put(A, C.s0 - 30, 1, 6.5); cb.Player.place(C.x + 9.6, C.z - 24, 0);
    for (let i = 0; i < 20; i++) cb.Game.frame(1 / 30);
    let t0 = performance.now(); for (let i = 0; i < 60; i++) F.update(1 / 30); const upd = (performance.now() - t0) / 60;
    const R = cb.renderer, gl = R.getContext(), info = () => { R.render(cb.scene, cb.camera); gl.finish(); return { calls: R.info.render.calls, tris: R.info.render.triangles }; };
    const on = info();
    const meshes = [...F.statics.map(q => q.o), ...Object.values(F.stock).flatMap(q => [q.paint, q.fixed]).filter(Boolean), ...F.beams];
    const vis = meshes.map(m => m.visible); meshes.forEach(m => { m.visible = false; });
    const off = info();
    meshes.forEach((m, i) => { m.visible = vis[i]; });
    // (and from downtown, well away from the line: nothing of it drawn)
    cb.Player.place(643, 360, 0); for (let i = 0; i < 10; i++) cb.Game.frame(1 / 30);
    const shown = meshes.filter(m => m.visible).length;
    return { updMs: +upd.toFixed(3), calls: on.calls - off.calls, tris: on.tris - off.tris, cars: A.cars.length, farShown: shown };
  }, SHORT);
  ok('the frame cost: the line\'s update well under a millisecond a frame by a busy crossing, and none of it drawn from downtown', fc.updMs < 1.0 && fc.farShown === 0, fc);

  // ---- on foot in front of a moving train: deadly ----
  await ev((SHORT) => { const cb = window.__cb, F = cb.Freight, [A] = F.trains; F.put(A, F.sB0 + 20, 1, 6.5, SHORT); const p = F.at(A.s + 14); cb.Player.place(p.x, p.z, 0); cb.Player.health = 100; }, SHORT);
  await step(3.5);
  const k = await ev(() => { const cb = window.__cb, F = cb.Freight; return { hp: cb.Player.health, hit: !!F.playerHit, over: cb.Game.over }; });
  ok('step in front of a moving train on foot and it kills you', k.hp === 0 && k.hit, k);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
