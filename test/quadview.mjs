// ---------- V203: quad bikes ----------
// node test/play.mjs quadview
export async function quadview({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 15.5; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Save.d.cash = 1000;
    // (the opening headline and the story's lines kept off the pictures)
    cb.HUD.el.big.style.visibility = 'hidden'; cb.HUD.el.sub.style.visibility = 'hidden'; cb.HUD.subQueue.length = 0;
    // (a fixed camera, and back to the game's own)
    window.__look = (p, t) => { cb.CameraRig.update = () => { const C = cb.camera; C.position.set(p[0], p[1], p[2]); C.lookAt(t[0], t[1], t[2]); }; };
    window.__free = () => { cb.CameraRig.update = cb.CameraRig._u; };
    // (how a quad sits: each wheel's bottom against the ground under it; its roll against the ground's slope across it)
    window.__sit = (v) => {
      const V = cb.camera.position.constructor, T = v.t, out = [];
      for (const w of v.model.wheels) { const c = new V(w[0], w[1], w[2] + T.mo).applyMatrix4(v.group.matrixWorld); out.push(+(c.y - T.wr - cb.groundHeight(c.x, c.z)).toFixed(3)); }
      const x = T.Wd / 2 - T.tireW / 2, [lx, lz] = v.local(x, 0), [rx, rz] = v.local(-x, 0);
      return { wheels: out, lean: +(v.lean || 0).toFixed(3), side: +Math.atan2(cb.groundHeight(lx, lz) - cb.groundHeight(rx, rz), 2 * x).toFixed(3) };
    };
  });
  // the two places to hire one, on the map
  const a = await ev(() => {
    const cb = window.__cb, Q = cb.Quads, R = cb.Riders.site, bl = cb.Missions.blips().filter(b => /^Quad hire/.test(b.name || ''));
    const G = Q.sites.find(S => S.key === 'ridge'), B = Q.sites.find(S => S.key === 'beach');
    return { keys: Q.sites.map(S => S.key).join(), blips: bl.map(b => b.name), ridgeD: G ? +Math.hypot(G.x - R.x, G.z - R.z).toFixed(1) : null, sand: B.slots.every(k => cb.surfaceAt(k.x, k.z) === cb.SURF.sand), beach: B.slots.map(k => [+k.x.toFixed(1), +(k.z - cb.BEACH_Z0).toFixed(1)]) };
  });
  ok('two places to hire a quad, both on the map: Ridge Riders on Coyote Ridge and Dune Dogs on the sand at Sandline beach', a.keys === 'ridge,beach' && a.blips.length === 2 && a.ridgeD < 15 && a.sand, a);
  // ---------- Ridge Riders: two quads beside the dirt bikes ----------
  await ev(() => { const cb = window.__cb, s = cb.Riders.site; cb.Player.place(s.x + s.rx * 2.2 - s.fx * 3, s.z + s.rz * 2.2 - s.fz * 3, s.h + Math.PI); });
  await step(1.5);
  const b = await ev(() => {
    const cb = window.__cb, G = cb.Quads.sites.find(S => S.key === 'ridge'), qs = G.slots.map(k => k.v), bikes = cb.Riders.bikes;
    return {
      n: qs.filter(v => v && !v.removed).length, types: qs.map(v => v && v.type), parked: qs.every(v => v && v.parked && v.display && !v.isPlayer), tyres: qs.map(v => v.tireKind), rims: qs.map(v => v.rimKind),
      bikeD: +Math.min(...qs.map(v => Math.min(...bikes.map(k => Math.hypot(k.x - v.x, k.z - v.z))))).toFixed(2), gap: +Math.hypot(qs[0].x - qs[1].x, qs[0].z - qs[1].z).toFixed(2),
      sit: qs.map(v => window.__sit(v)), bikes: bikes.map(k => [+k.x.toFixed(1), +k.z.toFixed(1), +k.h.toFixed(2)]), quads: qs.map(v => [+v.x.toFixed(1), +v.z.toFixed(1), +v.h.toFixed(2)]),
    };
  });
  await ev(() => { const cb = window.__cb, s = cb.Riders.site, y = cb.groundHeight(s.x, s.z); window.__look([s.x + s.rx * 11 - s.fx * 1, y + 3.2, s.z + s.rz * 11 - s.fz * 1], [s.x + s.rx * 4.5 + s.fx * 4.6, y + 0.4, s.z + s.rz * 4.5 + s.fz * 4.6]); });
  await step(0.1); await shot('ridge-quads');
  const flat = q => q.wheels.every(w => Math.abs(w) < 0.1);
  ok('Ridge Riders: two Burro 450 quads parked by the dirt bikes, knobbly tyres on beadlock rims, all four wheels on the slope', b.n === 2 && b.types.every(t => t === 'quad') && b.parked && b.tyres.every(t => t === 'offroad') && b.rims.every(r => r === 'beadlock') && b.bikeD > 1.2 && b.bikeD < 9 && b.gap > 2 && b.sit.every(flat), b);
  // ---------- F at one: hired ----------
  await ev(() => { const cb = window.__cb, v = cb.Quads.sites.find(S => S.key === 'ridge').slots[1].v; window.__q = v; const [x, z] = v.local(v.t.Wd / 2 + 1.0, -0.2); cb.Player.place(x, z, v.h - Math.PI / 2); });
  await step(0.4);
  const pr = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : null);
  const c0 = await ev(() => ({ cash: window.__cb.Save.d.cash, stolen: window.__cb.Save.d.stats.stolen || 0 }));
  await press('KeyF');
  await step(3);
  const c = await ev(() => { const cb = window.__cb, v = window.__q, P = cb.Player; return { on: P.vehicle === v, rent: !!cb.Quads.rent && cb.Quads.rent.v === v, cash: cb.Save.d.cash, heat: cb.Police.heatLevel, stolen: cb.Save.d.stats.stolen || 0, st: P.state, display: v.display }; });
  ok('walk up to one: "Hire the Burro 450 quad · $70 · yours till you leave it"; F pays $70 and you climb on (no theft)', /Hire the Burro 450 quad · \$70 · yours till you leave it/.test(pr || '') && c.on && c.rent && c0.cash - c.cash === 70 && c.heat === 0 && c.stolen === c0.stolen && !c.display, { pr, c0, c });
  // the rider: sat astride, hands on the grips, boots on the footrests, helmet on
  await step(0.5);
  const d = await ev(() => {
    const cb = window.__cb, v = window.__q, P = cb.Player, J = P.rig.pts, V = cb.camera.position.constructor, m = v.model;
    const w = (x, y, z) => new V(x, y, z).applyMatrix4(v.body.matrixWorld), j = i => new V(J[i * 3], J[i * 3 + 1], J[i * 3 + 2]);
    const inv = v.body.matrixWorld.clone().invert(), loc = p => { const q = p.clone().applyMatrix4(inv); return [+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2)]; };
    const g = [w(m.bar[0], m.bar[1], m.bar[2]), w(-m.bar[0], m.bar[1], m.bar[2])], f = [w(m.peg[0], m.peg[1], m.peg[2]), w(-m.peg[0], m.peg[1], m.peg[2])];
    const near = (p, L) => Math.min(...L.map(q => p.distanceTo(q)));
    const wl = j(6), wrr = j(7), al = j(13), ar = j(14), pel = j(8), head = j(0), seatTop = w(0, 0.9, m.seat[2]);
    const hel = v.helmet;
    return {
      hands: +Math.max(near(wl, g), near(wrr, g)).toFixed(3), feet: +Math.max(near(al, f), near(ar, f)).toFixed(3), hipUp: +(pel.y - seatTop.y).toFixed(3), headUp: +(head.y - pel.y).toFixed(3),
      helmet: !!(hel && hel.visible), helmD: hel ? +hel.position.distanceTo(head).toFixed(3) : null,
      local: { wl: loc(wl), wr: loc(wrr), al: loc(al), ar: loc(ar), pel: loc(pel), head: loc(head), kl: loc(j(11)), kr: loc(j(12)) },
    };
  });
  await ev(() => { const cb = window.__cb, v = window.__q, [x, z] = v.local(3.4, 0.4), [tx, tz] = v.local(0, 0.1); window.__look([x, v.y + 1.25, z], [tx, v.y + 0.85, tz]); });
  await step(0.05); await shot('rider-side');
  await ev(() => { const cb = window.__cb, v = window.__q, [x, z] = v.local(-1.6, 2.9), [tx, tz] = v.local(0, 0.1); window.__look([x, v.y + 1.45, z], [tx, v.y + 0.85, tz]); });
  await step(0.05); await shot('rider-front');
  ok('the rider sits up astride it, hands on the grips, boots on the footrests, in a helmet like the dirt bike\'s', d.hands < 0.14 && d.feet < 0.2 && d.hipUp > -0.08 && d.hipUp < 0.16 && d.headUp > 0.45 && d.helmet && d.helmD < 0.1, d);
  // ---------- up the trail on the dirt: the Ridge Run takes a quad too ----------
  await ev(() => { const cb = window.__cb, D = cb.Riders, v = window.__q, st = D.start, s = D.site; v.x = st.x - s.fx * 3; v.z = st.z - s.fz * 3; v.h = Math.atan2(s.fx, s.fz); v.vx = s.fx * 3; v.vz = s.fz * 3; v.w = 0; v.y = cb.groundHeight(v.x, v.z); window.__free(); });
  await step(0.6, ['KeyW']);
  const r0 = await ev(() => ({ run: !!window.__cb.Riders.run }));
  let e = { sp: 0 };
  for (let k = 0; k < 3; k++) {
    await step(0.8, ['KeyW']);
    const s = await ev(() => { const v = window.__q, cb = window.__cb; return { sp: +(v.speed * 3.6).toFixed(1), surf: v.surf && v.surf.mu, mu: +v.surfMu.toFixed(2), sit: window.__sit(v), on: cb.Player.vehicle === v, dead: v.dead }; });
    if (k === 1) await shot('ridge-ride');
    e = Object.assign(s, { maxLean: Math.max(e.maxLean || 0, Math.abs(s.sit.lean - s.sit.side)) });
  }
  ok('up the ridge trail: on the dirt the knobblies grip far better than a road tyre, it gets going, sits flat (no lean), and the Ridge Run starts for a quad', r0.run && e.on && !e.dead && e.surf < 0.9 && e.mu > e.surf * 1.3 && e.sp > 25 && e.maxLean < 0.12, { r0, e });
  await ev(() => window.__cb.Riders.stop(null));
  // ---------- leave it: walk away and the hire's over; they fetch it back ----------
  await ev(() => window.__cb.Game.exitVehicle());
  await step(2);
  const f1 = await ev(() => { const cb = window.__cb; return { rent: !!cb.Quads.rent, on: !!cb.Player.vehicle, toast: window.__toasts.slice(-1)[0] }; });
  await ev(() => { const cb = window.__cb, v = window.__q, s = cb.Riders.site; cb.Player.place(v.x + s.fx * 70, v.z + s.fz * 70, 0); });
  await step(1);
  const f2 = await ev(() => { const cb = window.__cb, v = window.__q; return { rent: !!cb.Quads.rent, toast: window.__toasts.slice(-1)[0], display: v.display, away: !!v.quadAway }; });
  // (looking the other way: it's put back in its place)
  await ev(() => { const cb = window.__cb, P = cb.Player, v = window.__q; window.__look([P.x, P.y + 3, P.z], [P.x + (P.x - v.x), P.y + 2, P.z + (P.z - v.z)]); });
  await step(1.2);
  const f3 = await ev(() => { const v = window.__q, k = v.quadSlot; return { home: +Math.hypot(v.x - k.x, v.z - k.z).toFixed(2), display: v.display, away: !!v.quadAway, parked: v.parked }; });
  ok('step off and walk away: the hire\'s over, and Ridge Riders put the quad back in its place, for hire again', f1.rent && !f1.on && /Walk away and the hire's over/.test(f1.toast || '') && !f2.rent && /hire's over: Ridge Riders will fetch it/.test(f2.toast || '') && f3.home < 0.5 && f3.display && !f3.away && f3.parked, { f1, f2, f3 });
  // ---------- Dune Dogs on Sandline beach (early, before the sunbathers) ----------
  await ev(() => { const cb = window.__cb, B = cb.QUADS.beach; cb.Time.hour = 7.6; window.__free(); cb.Player.place(B.x - 1, B.z - 3.2, 0); });
  await step(1.5);
  const g = await ev(() => {
    const cb = window.__cb, S = cb.Quads.sites.find(S => S.key === 'beach'), qs = S.slots.map(k => k.v);
    return { n: qs.filter(v => v && !v.removed && v.display && v.parked).length, staff: !!S.staff, sit: qs.map(v => window.__sit(v)), sand: qs.every(v => cb.surfaceAt(v.x, v.z) === cb.SURF.sand), tyres: qs.map(v => v.tireKind) };
  });
  await ev(() => { const cb = window.__cb, B = cb.QUADS.beach, y = cb.groundHeight(B.x, B.z); window.__look([B.x - 9, y + 3.4, B.z - 7], [B.x + 0.5, y + 0.9, B.z + 3.5]); });
  await step(0.1); await shot('dune-dogs');
  ok('Dune Dogs: a canopy on the sand, someone on the desk, two quads on the sand in front, wheels on the ground', g.n === 2 && g.staff && g.sand && g.tyres.every(t => t === 'offroad') && g.sit.every(flat), g);
  // no money on you: no quad
  await ev(() => { const cb = window.__cb, v = cb.Quads.sites.find(S => S.key === 'beach').slots[1].v; window.__q = v; const [x, z] = v.local(v.t.Wd / 2 + 1.0, -0.2); cb.Player.place(x, z, v.h - Math.PI / 2); window.__cash = cb.Save.d.cash; cb.Save.d.cash = 0; cb.Save.d.bank = 0; window.__free(); });
  await step(0.3);
  await press('KeyF');
  await step(1.5);
  const h0 = await ev(() => { const cb = window.__cb; return { on: !!cb.Player.vehicle, st: cb.Player.state, rent: !!cb.Quads.rent, toast: window.__toasts.slice(-1)[0] }; });
  ok('no money on you: they won\'t hire you one (and you can\'t just ride off on it)', !h0.on && h0.st === 'foot' && !h0.rent && /to hire: you don't have it/.test(h0.toast || ''), h0);
  await ev(() => { window.__cb.Save.d.cash = window.__cash; });
  await press('KeyF');
  await step(3);
  const h1 = await ev(() => { const cb = window.__cb; return { on: cb.Player.vehicle === window.__q, rent: !!cb.Quads.rent, hires: cb.Save.d.quads.hires }; });
  // ---------- up on the shore road: no knobbly bonus on tarmac, it patters along, still about 75 km/h at most ----------
  await ev(() => { const cb = window.__cb, v = window.__q; window.__tgt = cb.Traffic.target; cb.Traffic.target = () => 0; for (const o of [...cb.Vehicles.list]) if (o.traffic && !o.isPlayer && Math.abs(o.z - 960) < 30) o.remove(); v.x = 640; v.z = 959; v.h = -Math.PI / 2; v.vx = v.vz = v.w = 0; v.y = cb.groundHeight(v.x, v.z);
    // (the bounce, every frame, once it's up to speed)
    window.__bob = 0; window.__feel = cb.Quads.feel; cb.Quads.feel = function (dt) { window.__feel.call(this, dt); const u = cb.Player.vehicle; if (u && u.speed > 15) window.__bob = Math.max(window.__bob, Math.abs(u.susp.y)); }; });
  let rd = { max: 0 };
  for (let k = 0; k < 24; k++) {
    await step(0.25, ['KeyW']);
    const q = await ev(() => { const cb = window.__cb, v = window.__q; return { road: v.surf === cb.SURF.road, mu: +v.surfMu.toFixed(2), sp: +(v.speed * 3.6).toFixed(1), on: cb.Player.vehicle === v, dead: v.dead }; });
    rd = Object.assign(q, { max: Math.max(rd.max, q.sp), allRoad: (rd.allRoad !== false) && q.road });
  }
  rd.bob = await ev(() => { const cb = window.__cb; cb.Traffic.target = window.__tgt; cb.Quads.feel = window.__feel; return +window.__bob.toFixed(4); });
  ok('on the shore road: grip as on any tarmac (no knobbly bonus), it patters along, and stays under 82 km/h', rd.on && !rd.dead && rd.allRoad && rd.mu === 1 && rd.bob > 0.005 && rd.max > 55 && rd.max < 82, rd);
  // ---------- along the sand flat out: about 75 km/h, and it doesn't lean in the turn ----------
  await ev(() => { const cb = window.__cb, v = window.__q; v.x = 505; v.z = cb.BEACH_Z0 + 14; v.h = -Math.PI / 2; v.vx = v.vz = v.w = 0; v.y = cb.groundHeight(v.x, v.z); });
  let s = { max: 0 };
  for (let k = 0; k < 10; k++) {
    await step(1, ['KeyW']);
    const q = await ev(() => { const v = window.__q; return { sp: +(v.speed * 3.6).toFixed(1), sand: v.surf === window.__cb.SURF.sand, mu: +v.surfMu.toFixed(3), x: +v.x.toFixed(0), z: +(v.z - window.__cb.BEACH_Z0).toFixed(1), dead: v.dead, on: window.__cb.Player.vehicle === v }; });
    if (k === 5) await shot('sand-ride');
    s = Object.assign(q, { max: Math.max(s.max, q.sp), at4: k === 3 ? q.sp : s.at4, allSand: (s.allSand !== false) && q.sand });
  }
  ok('flat out along the sand: knobblies grip (far better than a road tyre), quick off the line, tops out about 75 km/h', h1.on && h1.rent && s.on && !s.dead && s.allSand && s.mu > 0.58 * 1.3 && s.at4 > 40 && s.max > 62 && s.max < 82, { h1, s });
  // (the turn: out on the open sand west of the yoga, toward the back of the beach)
  await ev(() => { const cb = window.__cb, v = window.__q; v.x = 245; v.z = cb.BEACH_Z0 + 13; v.h = -Math.PI / 2; v.vx = -19; v.vz = 0; v.w = 0; v.y = cb.groundHeight(v.x, v.z); });
  let t = { lean: 0, ays: 0, bike: 0 };
  for (let k = 0; k < 6; k++) {
    await step(0.25, ['KeyW', 'KeyD']);
    const q = await ev(() => { const v = window.__q, S = window.__sit(v); return { body: Math.abs(S.lean - S.side), ays: Math.abs(v.ays || 0), z: +(v.z - window.__cb.BEACH_Z0).toFixed(1) }; });
    t = { lean: Math.max(t.lean, q.body), ays: Math.max(t.ays, q.ays), bike: Math.max(t.bike, q.ays / 9.81), z: q.z };
    if (k === 3) await shot('sand-turn');
  }
  ok('hard into a turn it stays flat: a touch of body roll, nothing like a bike\'s lean', t.ays > 3 && t.lean < 0.06 && t.lean < t.bike * 0.25, t);
  // ---------- hand it back: ride it to Dune Dogs, step off ----------
  await ev(() => { const cb = window.__cb, v = window.__q, k = v.quadSlot; v.x = k.x + 3; v.z = k.z + 4; v.h = 0.4; v.vx = v.vz = v.w = 0; v.y = cb.groundHeight(v.x, v.z); });
  await step(0.5);
  await ev(() => window.__cb.Game.exitVehicle());
  await step(2);
  const i1 = await ev(() => { const cb = window.__cb, v = window.__q; return { rent: !!cb.Quads.rent, on: !!cb.Player.vehicle, toast: window.__toasts.slice(-1)[0], display: v.display }; });
  await ev(() => { const cb = window.__cb, P = cb.Player; window.__look([P.x, P.y + 3, P.z - 20], [P.x, P.y + 2, P.z - 60]); });
  await step(1.2);
  const i2 = await ev(() => { const v = window.__q, k = v.quadSlot; return { home: +Math.hypot(v.x - k.x, v.z - k.z).toFixed(2), h: +v.h.toFixed(2) }; });
  await ev(() => { const cb = window.__cb, B = cb.QUADS.beach, y = cb.groundHeight(B.x, B.z); window.__look([B.x + 7, y + 2.4, B.z + 13], [B.x, y + 0.8, B.z + 4]); });
  await step(0.1); await shot('handed-back');
  ok('ride it back and step off at Dune Dogs: handed in, the hire\'s over, and it\'s back in its place', !i1.rent && !i1.on && /Quad handed back to Dune Dogs/.test(i1.toast || '') && i1.display && i2.home < 0.5, { i1, i2 });
  // ---------- wreck one: $450 for the damage; another brought round later ----------
  await ev(() => { const cb = window.__cb, v = window.__q, [x, z] = v.local(v.t.Wd / 2 + 1.0, -0.2); cb.Player.place(x, z, v.h - Math.PI / 2); window.__free(); });
  await step(0.3);
  await press('KeyF');
  await step(3);
  await ev(() => { const cb = window.__cb, v = window.__q; v.x -= 30; v.z += 2; v.vx = v.vz = v.w = 0; v.y = cb.groundHeight(v.x, v.z); });
  await step(0.3);
  await ev(() => window.__cb.Game.exitVehicle());
  await step(1.5);
  const j0 = await ev(() => { const cb = window.__cb; cb.Player.place(window.__q.x - 25, window.__q.z - 6, 0); return { cash: cb.Save.d.cash, rent: !!cb.Quads.rent }; });
  await ev(() => window.__q.explode());
  await step(0.5);
  const j1 = await ev(() => { const cb = window.__cb; return { cash: cb.Save.d.cash, rent: !!cb.Quads.rent, toast: window.__toasts.slice(-3) }; });
  await ev(() => { const cb = window.__cb; cb.Player.place(window.__q.x - 45, window.__q.z - 10, 0); });
  await step(48);
  const j2 = await ev(() => { const k = window.__q.quadSlot; return { fresh: !!k.v && k.v !== window.__q && k.v.display && !k.v.dead }; });
  ok('wreck it: $450 for the damage, the hire\'s over, and Dune Dogs bring another round', j0.rent && !j1.rent && j0.cash - j1.cash === 450 && j1.toast.some(x => /wrecked the quad/.test(x)) && j2.fresh, { j0, j1, j2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
