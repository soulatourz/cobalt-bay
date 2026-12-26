// ---------- V212: street oddities, the city's viral moments ----------
// node test/play.mjs oddview
export async function oddview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 12;
    window.__ss = cb.Missions.startStory; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.RoadRage.ambT = 1e9; cb.Save.d.cash = 1000;
    cb.Oddities.t = 1e9;
    // (the city's own traffic accidents, somewhere off down the street, send everyone running: not in this test)
    cb.Peds.hitByCars = () => {};
    // places to stand: the start of the north sidewalk of a few downtown blocks, looking east along it
    const L = [];
    for (let j = 2; j < 11 && L.length < 8; j++) for (let i = 2; i < 13 && L.length < 8; i++) {
      const b = cb.blockAt(i * 80 + 40, j * 80 + 40);
      if (!b || b.d === 'G' || b.w < 50 || !/Old Quarter|Midtown|Downtown|Southgate|Northridge|Harbor/.test(cb.districtName(i * 80 + 40, j * 80 + 40) || '')) continue;
      const q = cb.Oddities.ringPt(b, 6);
      if (!cb.landAt(q.x, q.z) || !cb.pointFree(q.x, q.z, 0.6)) continue;
      L.push({ x: q.x, z: q.z, h: q.h, name: cb.districtName(q.x, q.z) });
    }
    window.__bases = L;
  });
  // (ODDK=mower,pig: just those; ODDQ=1: stop after them)
  const KINDS = process.env.ODDK ? process.env.ODDK.split(',') : ['gator', 'mower', 'mascot', 'preacher', 'pig', 'uni', 'argue', 'dance'];
  // stand at a base, the camera behind you looking along the sidewalk
  const at = (k) => ev((k) => { const cb = window.__cb, B = window.__bases[k % window.__bases.length]; if (cb.Oddities.S) cb.Oddities.clear(); cb.Player.place(B.x, B.z, B.h); cb.CameraRig.yaw = B.h + Math.PI; cb.CameraRig.pitch = 0.22; }, k);
  const stage = async (kind) => {
    for (let k = 0; k < 8; k++) {
      await at(k); await step(0.4);
      const r = await ev((kind) => window.__cb.Oddities.stage(kind), kind);
      if (r) return k;
    }
    return -1;
  };
  // a camera of our own: a little way back from it toward you, up a bit, looking at it
  // (mode 'street': from along the street; 'front': round toward the way they face)
  const view = (dist, up, mode) => ev(([dist, up, mode]) => {
    const cb = window.__cb, O = cb.Oddities;
    cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
    cb.CameraRig.update = () => {
      const S = O.S || window.__oddS, F = S.at, P = cb.Player, C = cb.camera, gy = cb.groundHeight(F.x, F.z);
      let dx = P.x - F.x, dz = P.z - F.z, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      if (mode === 'street') { const ax = -S.sp.nz, az = S.sp.nx, sg = dx * ax + dz * az >= 0 ? 1 : -1; dx = ax * sg; dz = az * sg; }
      else if (mode === 'front' && S.face !== undefined) { dx += Math.sin(S.face) * 1.3; dz += Math.cos(S.face) * 1.3; l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
      C.position.set(F.x + dx * dist, gy + up, F.z + dz * dist); C.lookAt(F.x, gy + 0.9, F.z); C.updateMatrixWorld();
    };
  }, [dist, up, mode]);
  const unview = () => ev(() => { const cb = window.__cb; if (cb.CameraRig._u) { cb.CameraRig.update = cb.CameraRig._u; cb.CameraRig._u = null; } });
  // looking the other way: nothing of it in sight
  const away = () => ev(() => {
    const cb = window.__cb;
    cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
    cb.CameraRig.update = () => { const S = window.__oddS, F = S.at, P = cb.Player, dx = P.x - F.x, dz = P.z - F.z, l = Math.hypot(dx, dz) || 1, C = cb.camera; C.position.set(P.x, P.y + 1.7, P.z); C.lookAt(P.x + dx / l * 10, P.y + 1.5, P.z + dz / l * 10); C.updateMatrixWorld(); };
  });
  const snap = () => ev(() => {
    const cb = window.__cb, O = cb.Oddities, S = O.S, P = cb.Player, C = cb.camera;
    if (!S) return null;
    window.__oddS = S;
    const film = S.crowd.filter(p => !p.removed && p.state === 'film' && p.filmAt === S.at), watch = S.crowd.filter(p => !p.removed && p.state === 'watch' && p.filmAt === S.at);
    const live = S.peds.filter(p => !p.removed);
    const minCrowd = Math.min(99, ...S.crowd.filter(p => !p.removed).map(p => Math.hypot(p.x - S.at.x, p.z - S.at.z)));
    // (for the ones on the move: how near the crowd stands to the line they ride or walk up and down)
    let track = 99;
    if (S.sA !== undefined) for (let s = S.sA - 1.5; s <= S.sB + 1.5; s += 0.5) { const q = O.ringPt(S.sp.b, s); for (const p of S.crowd) if (!p.removed) track = Math.min(track, Math.hypot(p.x - q.x, p.z - q.z)); }
    return { kind: S.kind, st: S.st, t: +S.t.toFixed(1), where: S.where, d: +Math.hypot(S.at.x - P.x, S.at.z - P.z).toFixed(1), vis: cb.Traffic.visible(S.at.x, S.at.z, 0.4), clear: !cb.Oddities.hidden(S.at.x, cb.groundHeight(S.at.x, S.at.z) + 1, S.at.z),
      // (each of them drawn where they are: a heading and a posed body, right there)
      drawn: live.every(p => Number.isFinite(p.h) && Number.isFinite(p.rig.pts[0]) && Math.hypot(p.rig.pts[0] - p.x, p.rig.pts[2] - p.z) < 1),
      offRoad: S.crowd.every(p => p.removed || !cb.onRoad(p.x, p.z)),
      track: +track.toFixed(2), pd: live.map(p => +Math.hypot(p.x - S.at.x, p.z - S.at.z).toFixed(1)), crowd: S.crowd.length, film: film.length, watch: watch.length, minCrowd: +minCrowd.toFixed(1), peds: live.length, tags: live.map(p => p.tag), states: live.map(p => p.state), objs: S.objs.filter(o => o.parent).length,
      hurt: S.crowd.filter(p => !p.removed && (p.hp < p.maxHp || p.rag || p.dead)).length + live.filter(p => p.hp < p.maxHp || p.dead).length, blip: cb.Oddities.blips().length === 1 && cb.Missions.blips().some(b => b.name === cb.Oddities.blips()[0].name),
      barks: cb.Brain.barkLog.slice(-8).map(b => b.text), at: [+S.at.x.toFixed(1), +S.at.z.toFixed(1)] };
  });
  // after it: everything of it gone (the performers removed or just people walking down the street now)
  const gone = () => ev(() => {
    const cb = window.__cb, S = window.__oddS;
    return { S: !!cb.Oddities.S, peds: S.peds.filter(p => !p.removed && !p.oddReleased).length, released: S.peds.filter(p => p.oddReleased && !p.removed).map(p => [p.tag, p.state]), objs: S.objs.filter(o => o.parent).length, gator: !!cb.Oddities.gator, filming: S.crowd.filter(p => !p.removed && (p.state === 'film' || p.state === 'watch') && p.filmAt === S.at && p.timer > 10).length, leash: !!(S.leash && S.leash.parent) };
  });
  const tidyUp = async () => { await away(); for (let k = 0; k < 20; k++) { await step(0.5); if (!(await ev(() => !!window.__cb.Oddities.S))) break; } await unview(); return gone(); };

  // ---------- each one, staged in front of you ----------
  const specific = {
    gator: () => ev(() => { const cb = window.__cb, S = cb.Oddities.S, g = S.g; cb.Gators.draw(); return { gst: S.gst, drawn: cb.Gators.parts[0].count, inList: cb.Oddities.gator === g, onRoad: cb.onRoad(g.x, g.z), lieD: +Math.hypot(g.x - S.lie.x, g.z - S.lie.z).toFixed(1) }; }),
    mower: () => ev(() => { const cb = window.__cb, S = cb.Oddities.S, p = S.rider; return { u: +S.u.toFixed(1), len: S.path.len, onRoad: cb.onRoad(S.mx, S.mz), sky: p.state, over: p.anim.overW, seatY: +(p.y - cb.groundHeight(p.x, p.z)).toFixed(2), mower: !!S.mower.parent, riderD: +Math.hypot(p.x - S.mx, p.z - S.mz).toFixed(2) }; }),
    mascot: () => ev(() => { const cb = window.__cb, S = cb.Oddities.S, p = S.m; return { st: p.state, dancer: p.dancer, dance: +p.anim.dance.toFixed(2), suit: S.objs.filter(o => o.userData.chest === p && o.parent).length, gloves: S.gloves.every(g => g.parent && g.position.distanceTo(new cb.THREE.Vector3(p.x, p.y + 1, p.z)) < 1.2) }; }),
    preacher: () => ev(() => { const cb = window.__cb, S = cb.Oddities.S, p = S.m; return { st: p.state, board: S.objs.filter(o => o.userData.chest === p && o.parent).length, gest: p.busyGest, preached: cb.Brain.barkLog.some(b => /end is near|carts|pelicans|signs|tide|turn signals|HUMID|left on red/i.test(b.text)) }; }),
    pig: () => ev(() => { const cb = window.__cb, S = cb.Oddities.S, p = S.m, pig = S.pig; return { pig: !!pig.g.parent, leash: !!(S.leash && S.leash.visible), lead: +Math.hypot(pig.x - p.x, pig.z - p.z).toFixed(2), moved: +Math.hypot(p.x - window.__p0[0], p.z - window.__p0[1]).toFixed(1) }; }),
    uni: () => ev(() => { const cb = window.__cb, S = cb.Oddities.S, p = S.m; return { st: p.state, seatY: +(p.y - cb.groundHeight(p.x, p.z)).toFixed(2), uni: !!S.uni.parent, moved: +Math.hypot(p.x - window.__p0[0], p.z - window.__p0[1]).toFixed(1), knee: +S.pose.kFl0.toFixed(2), arms: +S.pose.aAb0.toFixed(2) }; }),
    argue: () => ev(() => { const cb = window.__cb, S = cb.Oddities.S; return { apart: +Math.hypot(S.a.x - S.b.x, S.a.z - S.b.z).toFixed(1), street: cb.onRoad((S.a.x + S.b.x) / 2, (S.a.z + S.b.z) / 2), lines: cb.Brain.barkLog.filter(b => /Duane|Gloria|casserole|rooster|plants|recycling|Prove it|PUBLIC STREET/.test(b.text)).length }; }),
    dance: () => ev(() => { const cb = window.__cb, S = cb.Oddities.S; return { a: S.a.state, b: S.b.state, dancing: +Math.min(S.a.anim.dance, S.b.anim.dance).toFixed(2), box: !!S.box.parent, bench: !!S.sp.bench, apart: +Math.hypot(S.a.x - S.b.x, S.a.z - S.b.z).toFixed(2) }; }),
  };
  const specOk = {
    gator: x => x.drawn >= 1 && x.inList && x.onRoad && (x.gst === 'lie' || x.lieD < 6),
    mower: x => x.u > 8 && x.onRoad && x.sky === 'sky' && x.over === 1 && x.seatY > 0.6 && x.seatY < 0.85 && x.mower && x.riderD < 0.6,
    mascot: x => x.st === 'party' && x.dancer && x.dance > 0.8 && x.suit === 1 && x.gloves,
    preacher: x => x.st === 'stand' && x.board === 1 && x.gest === 1 && x.preached,
    pig: x => x.pig && x.leash && x.lead < 2.6 && x.moved > 1,
    uni: x => x.st === 'sky' && x.seatY > 0.8 && x.seatY < 1.05 && x.uni && x.moved > 4 && x.knee > 0.3 && x.arms > 0.9,
    argue: x => x.apart > 12 && x.street && x.lines >= 2,
    dance: x => x.a === 'party' && x.b === 'party' && x.dancing > 0.8 && x.box && x.apart < 1.6,
  };
  for (const kind of KINDS) {
    const base = await stage(kind);
    if (base < 0) { ok(`${kind}: staged ahead of you`, false, { base }); continue; }
    const d0 = await ev(() => { const cb = window.__cb, S = cb.Oddities.S, p = S.m || S.rider || S.a, P = cb.Player; window.__p0 = p ? [p.x, p.z] : [0, 0]; window.__oddS = S; return +Math.hypot(S.at.x - P.x, S.at.z - P.z).toFixed(1); });
    if (kind === 'gator') {
      // a car coming down the street at it
      await ev(() => {
        const cb = window.__cb, S = cb.Oddities.S, c = cb.Oddities.roadC(S.sp), ax = -S.sp.nz, az = S.sp.nx, lane = 3.2;
        const x = c.x + ax * 22 + S.sp.nx * lane, z = c.z + az * 22 + S.sp.nz * lane, h = Math.atan2(-ax, -az);
        for (const v of [...cb.Vehicles.list]) if (!v.isPlayer && Math.hypot(v.x - x, v.z - z) < 8) v.remove();
        // (the crossings along the street: the one behind the car, then on past the gator)
        const alongX = Math.abs(ax) > 0.5, sg = alongX ? Math.sign(ax) : Math.sign(az), u = alongX ? c.x / 80 : c.z / 80, k = alongX ? Math.round(c.z / 80) : Math.round(c.x / 80);
        const u1 = sg > 0 ? Math.ceil(u) : Math.floor(u), N = d => alongX ? [u1 - sg * d, k] : [k, u1 - sg * d];
        const route = [N(0), N(1), N(2)].filter(n => cb.nodeValid(n[0], n[1]));
        const v = cb.Vehicles.spawn('sedan', x, z, h); cb.Traffic.makeTrafficAI(v, route); v.ai.seg = 1; window.__gcar = v;
      });
    }
    await step(6);
    const a = await snap();
    const sx = await specific[kind]();
    if (kind === 'gator') sx.car = await ev(() => { const v = window.__gcar, g = window.__cb.Oddities.S.g; return v && !v.removed ? { sp: +v.speed.toFixed(1), d: +Math.hypot(v.x - g.x, v.z - g.z).toFixed(1), hold: +(v.ai && v.ai.hold || 0).toFixed(2) } : null; });
    const V = { gator: [9.5, 2.6, 'near'], mower: [8, 2.2, 'near'], mascot: [6.5, 1.9, 'front'], preacher: [6, 1.9, 'front'], pig: [6.5, 2, 'near'], uni: [7.5, 3.4, 'near'], argue: [14, 3.6, 'street'], dance: [6, 1.9, 'front'] }[kind];
    await view(V[0], V[1], V[2]);
    await step(0.05); await shot(`odd-${kind}`);
    await unview();
    const crowdOk = a && a.film >= 2 && a.crowd >= 4 && a.offRoad && (kind === 'pig' || kind === 'uni' ? a.track >= 1.35 : kind === 'mower' ? a.minCrowd >= 2.5 : a.minCrowd >= (kind === 'gator' ? 9.5 : 4));
    ok(`${kind}: staged ahead of you, in plain view (${a && a.where})`, a && a.kind === kind && a.st === 'on' && d0 >= 12 && d0 < 60 && a.d < 60 && a.vis && a.clear && a.blip && a.drawn && a.hurt === 0 && specOk[kind](sx) && (kind !== 'gator' || (sx.car && sx.car.sp < 1 && sx.car.d > 4)), { d0, a, sx });
    ok(`${kind}: a little crowd stops to film it from a safe way off, and says so`, crowdOk && a.barks.length > 0, { film: a && a.film, watch: a && a.watch, crowd: a && a.crowd, minCrowd: a && a.minCrowd, offRoad: a && a.offRoad, track: a && a.track, barks: a && a.barks });
    // it ends: they go on their way
    // (how far off each of them is from you as it ends)
    await ev(() => { const cb = window.__cb, S = cb.Oddities.S, P = cb.Player; window.__dEnd = S.peds.map(p => Math.hypot(p.x - P.x, p.z - P.z)); });
    if (kind === 'mower') await ev(() => { const S = window.__cb.Oddities.S; S.u = S.path.len - 1; });
    else await ev(() => window.__cb.Oddities.end(false));
    await step(7);
    const e = await ev(() => {
      const cb = window.__cb, S = window.__oddS, P0 = window.__p0;
      const P = cb.Player, perf = S.peds.map((p, i) => ({ rel: !!p.oddReleased, tag: p.tag, st: p.state, rm: p.removed, moved: +Math.hypot(p.x - P0[0], p.z - P0[1]).toFixed(1), off: +(Math.hypot(p.x - P.x, p.z - P.z) - window.__dEnd[i]).toFixed(1) }));
      return { S: !!cb.Oddities.S, st: S.st, perf, gst: S.gst, g: S.g ? +Math.hypot(S.g.x - S.lie.x, S.g.z - S.lie.z).toFixed(1) : null, mst: S.mst, carry: !!S.carry, filming: S.crowd.filter(p => !p.removed && p.state === 'film' && p.filmAt === S.at && p.timer > 10).length, blip: cb.Oddities.blips().length };
    });
    const leaving = {
      gator: x => x.gst === 'home' || x.gst === 'away',
      mower: x => x.mst === 'parked' && x.perf[0].rel && x.perf[0].tag === null && (x.perf[0].st === 'goto' || x.perf[0].st === 'walk'),
      mascot: x => x.perf[0].st === 'goto' || x.perf[0].st === 'stand' || x.perf[0].rm,
      preacher: x => x.perf[0].st === 'goto' || x.perf[0].st === 'stand' || x.perf[0].rm,
      pig: x => x.perf[0].st === 'goto' || x.perf[0].st === 'stand' || x.perf[0].rm,
      uni: x => x.perf[0].off > 5 || x.perf[0].rm,
      argue: x => x.perf.every(p => p.rel && p.tag === null),
      dance: x => x.carry && x.perf.every(p => p.st === 'goto' || p.st === 'stand' || p.rm),
    };
    // (out of sight: the rest is tidied away)
    const g = await tidyUp();
    ok(`${kind}: it ends of its own accord, they go on their way, and it's all tidied away once you look away`, e.st === 'end' && leaving[kind](e) && e.filming === 0 && e.blip === 0 && !g.S && g.peds === 0 && g.objs === 0 && !g.gator && !g.leash && g.filming === 0, { e, g });
  }

  if (process.env.ODDQ) { console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`); return; }
  // ---------- never the same one twice running; it comes along on its own in free roam ----------
  const r = await ev(() => {
    const cb = window.__cb, O = cb.Oddities, ks = [];
    for (let i = 0; i < 60; i++) { const k = O.pick(); ks.push(k); O.last = k; }
    let rep = 0; for (let i = 1; i < ks.length; i++) if (ks[i] === ks[i - 1]) rep++;
    return { rep, kinds: [...new Set(ks)].length, night: (() => { const h = cb.Time.hour; cb.Time.hour = 2.5; const n = new Set(); for (let i = 0; i < 30; i++) { const k = O.pick(); n.add(k); O.last = k; } cb.Time.hour = h; return [...n]; })() };
  });
  const nat = [];
  for (let k = 0; k < 4; k++) {
    await at(k);
    await step(0.4);
    const before = await ev(() => window.__cb.Oddities.last);
    await ev(() => { window.__cb.Oddities.t = 0.05; });
    await step(0.3);
    nat.push(await ev((before) => { const S = window.__cb.Oddities.S; return { before, kind: S && S.kind, t: Math.round(window.__cb.Oddities.t) }; }, before));
    await ev(() => window.__cb.Oddities.clear());
  }
  ok('never the same one twice running (and at 2:30 am only the night owls are out); one comes along on its own every few minutes', r.rep === 0 && r.kinds === 8 && !r.night.includes('mower') && !r.night.includes('mascot') && !r.night.includes(null) && r.night.includes('gator') && r.night.includes('dance') && nat.every(n => n.kind && n.kind !== n.before && n.t >= 150), { r, nat });

  // ---------- not during a mission, not while you're wanted ----------
  await at(0); await step(0.4);
  const m = await ev(() => {
    const cb = window.__cb, O = cb.Oddities, out = {};
    O.stage('preacher'); window.__oddS = O.S; out.on = !!O.S;
    window.__ss.call(cb.Missions, 1);
    out.mission = !!cb.Missions.active; out.free = O.free();
    return out;
  });
  await step(1);
  const m2 = await ev(() => { const cb = window.__cb, O = cb.Oddities, S = window.__oddS; const r = { st: S.st, abort: S.abort, mission: !!cb.Missions.active }; if (O.S) O.clear(); O.t = 0.05; window.__st1 = O.stats.staged; return r; });
  await step(1);
  const m3 = await ev(() => { const cb = window.__cb, O = cb.Oddities; const r = { S: !!O.S, staged: O.stats.staged - window.__st1, mission: !!cb.Missions.active }; if (O.S) O.clear(); cb.Missions.abortAll(null); cb.Police.reset(); O.t = 1e9; return r; });
  await at(0); await step(0.4);
  const w = await ev(() => {
    const cb = window.__cb, O = cb.Oddities, out = {};
    O.stage('mascot'); window.__oddS = O.S; out.on = !!O.S;
    cb.Police.setHeat(1); out.heat = cb.Police.heatLevel; out.free = O.free();
    return out;
  });
  await step(1);
  const w2 = await ev(() => { const cb = window.__cb, O = cb.Oddities, S = window.__oddS; const r = { st: S.st, abort: S.abort, S: !!O.S }; if (O.S) O.clear(); O.t = 0.05; window.__st0 = O.stats.staged; return r; });
  await step(1);
  const w3 = await ev(() => { const cb = window.__cb, O = cb.Oddities; const r = { S: !!O.S, staged: O.stats.staged - window.__st0 }; cb.Police.reset(); O.t = 1e9; return r; });
  ok('not during a mission or while you\'re wanted: one going on breaks up, and no new one starts', m.on && m.mission && !m.free && m2.st === 'end' && m2.abort && m3.mission && !m3.S && m3.staged === 0 && w.on && w.heat >= 1 && !w.free && w2.st === 'end' && w2.abort && !w3.S && w3.staged === 0, { m, m2, m3, w, w2, w3 });

  // ---------- film it yourself: it goes viral ----------
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Police.knowFace = false; });
  const vb = await stage('mascot');
  await step(5);
  // stand a little way down the sidewalk from Sunny, facing him
  await ev(() => { const cb = window.__cb, S = cb.Oddities.S, p = S.m, P = cb.Player, dx = P.x - p.x, dz = P.z - p.z, l = Math.hypot(dx, dz) || 1; cb.Player.place(p.x + dx / l * 9, p.z + dz / l * 9, Math.atan2(-dx, -dz)); window.__oddS = S; });
  await step(0.3);
  const photo = (toward) => ev((toward) => {
    const cb = window.__cb, Ph = cb.Photo, S = cb.Oddities.S, p = S.m, P = cb.Player;
    Ph.open(); Ph.filter = 0; Ph.selfie = false; Ph.dist = 3.2; Ph.pitch = 0.1;
    // (the camera orbits you: behind you on the line from Sunny, or round the other side looking back the way you came)
    Ph.yaw = Math.atan2(P.x - p.x, P.z - p.z) + (toward ? 0.45 : Math.PI);
  }, toward);
  const take = () => ev(() => { const cb = window.__cb, Ph = cb.Photo; Ph.take(); const el = document.querySelector('#photo .oddV'); return { cap: Ph.shot && Ph.shot.caption, target: Ph.shot && Ph.shot.target, odd: Ph.shot && Ph.shot.odd, ui: el && el.textContent, shots: cb.Oddities.S && cb.Oddities.S.shots }; });
  await photo(false); await step(0.05);
  const p1 = await take();
  await ev(() => window.__cb.Photo.key('Escape'));
  await ev(() => window.__cb.Photo.close());
  await photo(true); await step(0.05);
  await shot('odd-photo-frame');
  const p2 = await take();
  await shot('odd-photo-preview');
  const p3 = await ev(() => { const cb = window.__cb, f0 = cb.Feed.S().posts.length; cb.Photo.postIt(); const post = cb.Feed.S().posts[0]; return { posted: cb.Oddities.S.posted, text: post && post.text, target: post && post.target, mine: post && post.mine, viral: cb.Oddities.stats.viral, photoOn: cb.Photo.on }; });
  // a second picture of the same one: still good, not as good
  await photo(true); await step(0.05);
  const p4 = await take();
  await ev(() => { window.__cb.Photo.key('Escape'); window.__cb.Photo.close(); });
  ok('film it yourself with it in the picture and it goes viral: far more likes and a caption that names it; a plain photo gets none of that', vb >= 0 && p1.cap && !/Only in Cobalt Bay/.test(p1.cap) && !p1.odd && p2.odd && /^Only in Cobalt Bay: a giant orange is dancing on .+ #OnlyInCobaltBay$/.test(p2.cap || '') && p2.target > 4 * p1.target && p2.target > 200 && /go viral/.test(p2.ui || '') && p3.posted === 1 && p3.mine && /^Only in Cobalt Bay/.test(p3.text || '') && p3.target === p2.target && p3.viral >= 1 && p4.odd && p4.target < p2.target * 0.75 && /already/.test(p4.ui || ''), { p1, p2, p3, p4 });
  await ev(() => { const cb = window.__cb; if (cb.Oddities.S) cb.Oddities.clear(); });

  // ---------- the gator: walk right up to it and it hisses, then snaps ----------
  const gb = await stage('gator');
  await step(14);
  const gt = await ev(() => { const cb = window.__cb, S = cb.Oddities.S, g = S.g; cb.Player.health = 100; window.__hp0 = cb.Player.health; cb.Player.place(g.x + Math.sin(g.h) * 2.6, g.z + Math.cos(g.h) * 2.6, g.h + Math.PI); return { gst: S.gst }; });
  await step(2.5);
  const gt2 = await ev(() => { const cb = window.__cb, S = cb.Oddities.S || window.__oddS; return { hp0: window.__hp0, hp: Math.round(cb.Player.health), bit: !!S.bit, st: S.st, gst: S.gst, toast: window.__toasts.slice(-2) }; });
  ok('the gator leaves you be unless you walk right up to it: then a hiss, a snap, and off it goes', gb >= 0 && gt2.bit && gt2.hp < gt2.hp0 && gt2.hp > 60 && gt2.st === 'end' && (gt2.gst === 'home' || gt2.gst === 'away'), { gt, gt2 });
  await ev(() => { const cb = window.__cb; if (cb.Oddities.S) cb.Oddities.clear(); cb.Player.health = 100; });

  // ---------- you go: it all goes ----------
  await stage('pig'); await step(2);
  const far = await ev(() => { const cb = window.__cb, S = cb.Oddities.S; window.__oddS = S; cb.Player.place(cb.Player.x + 400, cb.Player.z, 0); return S.kind; });
  await step(0.5);
  const fg = await gone();
  ok('walk (or drive) off and it\'s all cleared away', far === 'pig' && !fg.S && fg.peds === 0 && fg.objs === 0 && !fg.leash, fg);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
