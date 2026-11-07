// ---------- V55: a busier city: how many people and cars there are, and what they cost a frame ----------
// (the spots below are picked from the blocks the city had before V65, `x1 < 18 * 80 && z1 < 12 * 80`: the new
// districts reuse the same letters, and would otherwise move "the middle downtown block" somewhere else)
const setup = (hour) => ({ ev }) => ev((hour) => {
  const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = hour; cb.Time.speed = 0;
  cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
}, hour);
// the time each part of a frame takes (the update's own parts, and the drawing), and what's about
const instrument = (ev) => ev(() => {
  const cb = window.__cb, T = window.__ct = { n: 0, parts: {} };
  const wrap = (obj, name, key) => { const f = obj[name]; obj[name] = function (...a) { const t = performance.now(); const r = f.apply(this, a); T.parts[key] = (T.parts[key] || 0) + performance.now() - t; return r; }; };
  wrap(cb.Traffic, 'update', 'traffic'); wrap(cb.Vehicles, 'update', 'vehicles'); wrap(cb.Peds, 'update', 'peds'); wrap(cb.Humans, 'flush', 'humans');
  wrap(cb.CityLife, 'update', 'life'); wrap(cb.Brain, 'update', 'brain'); wrap(cb.Game, 'frame', 'frame');
  window.__ctReset = () => { T.n = 0; T.parts = {}; };
});
const sample = async (ev, step, frames) => {
  await ev(() => window.__ctReset());
  await step(frames / 30);
  return ev((frames) => {
    const cb = window.__cb, T = window.__ct, out = {};
    for (const k in T.parts) out[k] = +(T.parts[k] / frames).toFixed(2);
    const P = cb.Player, near = (o, r) => Math.hypot(o.x - P.x, o.z - P.z) < r;
    const civ = cb.Peds.list.filter(p => !p.dead && !p.cop && !p.tag), cars = cb.Vehicles.list.filter(v => !v.dead && !v.isPlayer);
    const R = cb.renderer; R.info.autoReset = false; R.info.reset(); cb.draw(); const I = { calls: R.info.render.calls, triangles: R.info.render.triangles }; R.info.autoReset = true;
    return { ms: out, civ: civ.length, civ30: civ.filter(p => near(p, 30)).length, civ60: civ.filter(p => near(p, 60)).length, peds: cb.Peds.list.length, humans: cb.Humans.max - cb.Humans.free.length,
      cars: cars.length, moving: cars.filter(v => v.traffic).length, mov120: cars.filter(v => v.traffic && near(v, 120)).length, parked: cars.filter(v => v.parked).length,
      pedT: cb.Peds.target(), carT: cb.Traffic.target(), calls: I.calls, tris: I.triangles, ...((cb) => { let tri = 0; for (const k in cb.Humans.parts) for (const P of cb.Humans.parts[k]) if (P) tri += (P.geo.index ? P.geo.index.count / 3 : P.geo.attributes.position.count / 3) * P.n; const H = cb.Humans.parts; return { nearFig: H.body_m[0].n + H.body_f[0].n, farFig: (H.body_m[1] ? H.body_m[1].n : 0) + (H.body_f[1] ? H.body_f[1].n : 0), figTris: Math.round(tri) }; })(cb) };
  }, frames);
};
export async function crowdperf({ ev, shot, step, tp }) {
  await setup(17.5)({ ev });
  const spot = await ev(() => { const cb = window.__cb; const B = cb.City.blocks.filter(b => b.d === 'D' && b.x1 < 18 * 80 && b.z1 < 12 * 80); const b = B[Math.floor(B.length / 2)]; return { x: (b.x0 + b.x1) / 2, z: b.z1 + 7, n: B.length }; });
  console.log('SPOT', JSON.stringify(spot));
  await tp(spot.x, spot.z, 0); await step(25);
  await instrument(ev);
  const r1 = await sample(ev, step, 120);
  console.log('BUSY', JSON.stringify(r1));
  await ev(() => { document.getElementById('hud').hidden = true; });
  await shot('busy');
  for (const lv of (process.env.LEVELS || 'packed').split(',')) {
    await ev((lv) => { window.__cb.Save.d.settings.crowds = lv; }, lv);
    await step(30);
    const r = await sample(ev, step, 120);
    console.log(lv.toUpperCase(), JSON.stringify(r));
    await shot(lv);
  }
}

// where a frame's time goes, piece by piece (people and cars)
export async function crowdprof({ ev, shot, step, tp }) {
  await setup(17.5)({ ev });
  const spot = await ev(() => { const cb = window.__cb; const B = cb.City.blocks.filter(b => b.d === 'D' && b.x1 < 18 * 80 && b.z1 < 12 * 80); const b = B[Math.floor(B.length / 2)]; return { x: (b.x0 + b.x1) / 2, z: b.z1 + 7 }; });
  await tp(spot.x, spot.z, 0); await step(25);
  await ev(() => {
    const cb = window.__cb, T = window.__pf = {};
    const wrap = (obj, name, key) => { const f = obj[name]; if (!f) return; obj[name] = function (...a) { const t = performance.now(); const r = f.apply(this, a); T[key] = (T[key] || 0) + performance.now() - t; return r; }; };
    const p = cb.Peds.list.find(q => q.anim && q.rig), v = cb.Vehicles.list.find(q => q.step);
    wrap(Object.getPrototypeOf(p), 'update', 'ped.update'); wrap(Object.getPrototypeOf(p.anim), 'update', 'anim.update'); wrap(Object.getPrototypeOf(p.rig), 'fk', 'rig.fk');
    wrap(cb.Humans, 'write', 'humans.write'); wrap(cb.Peds, 'separate', 'peds.separate'); wrap(cb.Peds, 'hitByCars', 'peds.hitByCars'); wrap(cb.Peds, 'updateGroups', 'peds.groups'); wrap(cb.Peds, 'updateRiders', 'peds.riders'); wrap(cb.Peds, 'trySpawn', 'peds.spawn'); wrap(cb.Peds, 'avoidDummy', 'x'); wrap(Object.getPrototypeOf(p), 'avoid', 'ped.avoid'); wrap(cb.Bins, 'peds', 'bins.peds'); wrap(cb.Bins, 'cars', 'bins.cars'); wrap(cb.Traffic, 'trySpawn', 'traffic.spawn'); wrap(cb.Peds, 'update', 'peds(all)');
    const VP = Object.getPrototypeOf(v);
    wrap(VP, 'step', 'veh.step'); wrap(VP, 'collideStatic', 'veh.collideStatic'); wrap(VP, 'followGround', 'veh.followGround'); wrap(VP, 'syncVisual', 'veh.syncVisual'); wrap(VP, 'updateFx', 'veh.updateFx');
    wrap(cb.Vehicles, 'collidePairs', 'veh.pairs'); wrap(cb.Vehicles, 'update', 'vehicles(all)'); wrap(cb.Traffic, 'drive', 'traffic.drive'); wrap(cb.Traffic, 'update', 'traffic(all)');
    wrap(cb.Game, 'frame', 'frame');
  });
  await ev(() => { for (const k in window.__pf) window.__pf[k] = 0; });
  await step(4);
  const r = await ev(() => { const o = {}; for (const k in window.__pf) o[k] = +(window.__pf[k] / 120).toFixed(3); const cb = window.__cb; o.peds = cb.Peds.list.length; o.cars = cb.Vehicles.list.length; o.awake = cb.Vehicles.list.filter(v => !v.asleep).length; return o; });
  console.log('PROF', JSON.stringify(r));
}

// ---------- what the busier city looks like: a few streets at a few hours ----------
const lookAlong = (ev, dx, dz, pitch = 0.06) => ev(([dx, dz, pitch]) => { const cb = window.__cb; cb.CameraRig.yaw = Math.atan2(-dx, -dz); cb.CameraRig.pitch = pitch; cb.CameraRig.mode = 1; cb.Player.h = Math.atan2(dx, dz); }, [dx, dz, pitch]);
const count = (ev) => ev(() => {
  const cb = window.__cb, P = cb.Player, near = (o, r) => Math.hypot(o.x - P.x, o.z - P.z) < r;
  const civ = cb.Peds.list.filter(p => !p.dead && !p.cop && !p.removed);
  const cars = cb.Vehicles.list.filter(v => !v.dead && !v.isPlayer);
  return { civ: civ.length, civ30: civ.filter(p => near(p, 30)).length, civ60: civ.filter(p => near(p, 60)).length, inView: civ.filter(p => near(p, 90) && cb.Traffic.visible(p.x, p.z, 0.6)).length,
    moving: cars.filter(v => v.traffic).length, mov120: cars.filter(v => v.traffic && near(v, 120)).length, carsInView: cars.filter(v => near(v, 150) && cb.Traffic.visible(v.x, v.z, 0.6)).length,
    jammed: cars.filter(v => v.traffic && v.ai && v.ai.wait > 8).length, humans: cb.Humans.max - cb.Humans.free.length, pedT: cb.Peds.target(), carT: cb.Traffic.target(), auto: cb.Crowds.auto };
});
export async function crowdlook({ ev, shot, step, tp }) {
  const blockSpot = (d, k = 0.5) => ev(([d, k]) => { const cb = window.__cb; const B = cb.City.blocks.filter(b => b.d === d && b.x1 < 18 * 80 && b.z1 < 12 * 80); const b = B[Math.floor(B.length * k)]; return { x: (b.x0 + b.x1) / 2, z: b.z1 + 6.5 }; }, [d, k]);
  const spots = [['D', 0.5, 17.5, 'clear', 'downtown-rush'], ['D', 0.3, 12.5, 'clear', 'downtown-noon'], ['O', 0.5, 19, 'clear', 'oldquarter-evening'], ['S', 0.5, 15, 'clear', 'sandline-afternoon'], ['D', 0.5, 23.5, 'clear', 'downtown-night'], ['D', 0.6, 17.5, 'rain', 'downtown-rain']];
  for (const [d, k, hour, wx, name] of (process.env.ONLY ? spots.filter(s => process.env.ONLY.split(',').some(o => s[4].includes(o))) : spots)) {
    await ev(([hour, wx]) => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force(wx); cb.Time.hour = hour; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; }, [hour, wx]);
    const s = await blockSpot(d, k);
    await tp(s.x, s.z, Math.PI / 2); await lookAlong(ev, 1, 0); await step(28); await lookAlong(ev, 1, 0); await step(0.5);
    await ev(() => { document.getElementById('hud').hidden = true; });
    console.log('LOOK', name, JSON.stringify(await count(ev)));
    await shot(name);
  }
  // driving through it: the morning rush on a downtown street
  await ev(() => { const cb = window.__cb; cb.Weather.force('clear'); cb.Time.hour = 8.2; });
  const s = await blockSpot('D', 0.45);
  await ev(([x, z]) => { const cb = window.__cb, P = cb.Player; P.place(x, z, Math.PI / 2); const v = cb.Vehicles.spawn('sedan', x, z, Math.PI / 2); cb.Game.enterVehicle(v); v.health = 1000; cb.CameraRig.yaw = Math.PI / 2 + Math.PI; }, [s.x, s.z]);
  await step(1);
  await step(6, ['KeyW']);
  await step(4);
  console.log('LOOK', 'drive-rush', JSON.stringify(await count(ev)), JSON.stringify(await ev(() => { const v = window.__cb.Player.vehicle; return v ? { car: v.t.name, sp: v.speed.toFixed(1) } : null; })));
  await shot('drive-rush');
}

// ---------- far traffic at half the physics rate: does it drive as well? ----------
// (the same street, a minute at the full rate and a minute at half: how steady the steering is, how often a
// car gets stuck or bumps another, how often one leaves the road)
export async function halfrate({ ev, step, tp }) {
  await setup(12.5)({ ev });
  const spot = await ev(() => { const cb = window.__cb; const B = cb.City.blocks.filter(b => b.d === 'D' && b.x1 < 18 * 80 && b.z1 < 12 * 80); const b = B[Math.floor(B.length / 2)]; return { x: (b.x0 + b.x1) / 2, z: b.z1 + 7 }; });
  await tp(spot.x, spot.z, 0);
  await ev(() => { window.__cb.Save.d.settings.crowds = 'packed'; });
  await step(20);
  await ev(() => {
    const cb = window.__cb, V = cb.Vehicles, f = V.update;
    window.__hr = null;
    V.update = function (dt) {
      const pre = new Map();
      for (const v of this.list) if (v.ai && v.traffic && !v.isPlayer) pre.set(v, { w: v.w, hit: v.lastHit, rev: v.ai.rev > 0 });
      const r = f.call(this, dt);
      const S = window.__hr; if (!S) return r;
      for (const [v, p] of pre) {
        if (v.removed) continue;
        const far = Math.hypot(v.x - cb.camera.position.x, v.z - cb.camera.position.z) > 75;
        const K = far ? S.far : S.near;
        K.n++; K.jit += Math.abs(v.w - p.w); K.w += Math.abs(v.w);
        if (v.lastHit !== p.hit) K.hits++;
        if (!p.rev && v.ai && v.ai.rev > 0) K.stuck++;
        if (v.ai && v.ai.mode === 'traffic' && !cb.onRoad(v.x, v.z)) K.off++;
        if (v._lo) S.lo++;
      }
      return r;
    };
  });
  for (const half of [false, true, false, true]) {
    await ev((half) => { window.__cb.Vehicles.halfRate = half; const z = () => ({ n: 0, jit: 0, w: 0, hits: 0, stuck: 0, off: 0 }); window.__hr = { far: z(), near: z(), lo: 0 }; }, half);
    await step(40);
    const r = await ev(() => { const S = window.__hr, o = { lo: S.lo }; for (const k of ['far', 'near']) { const K = S[k]; o[k] = { n: K.n, jit: +(K.jit / K.n * 1000).toFixed(2), w: +(K.w / K.n * 1000).toFixed(1), hitsPerMin: +(K.hits / K.n * 1800).toFixed(2), stuckPerMin: +(K.stuck / K.n * 1800).toFixed(3), off: +(K.off / K.n * 100).toFixed(2) }; } return o; });
    console.log('HALF', half, JSON.stringify(r));
  }
}

// ---------- why the crowd doesn't thin out (diagnostic) ----------
export async function thincheck({ ev, step, tp }) {
  await setup(17.5)({ ev });
  const spot = await ev(() => { const cb = window.__cb; const B = cb.City.blocks.filter(b => b.d === 'D' && b.x1 < 18 * 80 && b.z1 < 12 * 80); const b = B[Math.floor(B.length / 2)]; return { x: (b.x0 + b.x1) / 2, z: b.z1 + 7 }; });
  await tp(spot.x, spot.z, 0);
  await ev(() => { window.__cb.Save.d.settings.crowds = 'packed'; });
  await step(25);
  await ev(() => { window.__cb.Save.d.settings.crowds = 'normal'; });
  for (let k = 0; k < 6; k++) {
    await step(5);
    const r = await ev(() => {
      const cb = window.__cb, P = cb.Player, cam = cb.camera;
      const civ = cb.Peds.list.filter(p => !p.dead && !p.cop && !p.tag);
      const st = {}, why = {};
      for (const p of civ) {
        st[p.state] = (st[p.state] || 0) + 1;
        const r = p.partner ? 'partner' : p.group ? 'group' : p.departing ? 'departing' : p.bench ? 'bench' : p.post ? 'post' : (p.mind && p.mind.reg) ? 'reg' : (p.mind && p.mind.managed) ? 'managed' : (p.mind && p.mind.scripted) ? 'scripted' : (p.mind && p.mind.react) ? 'react:' + p.mind.react.kind : (p.state !== 'walk' && p.state !== 'idle') ? 'state:' + p.state : Math.hypot(p.x - P.x, p.z - P.z) < 35 ? 'near' : cb.Traffic.visible(p.x, p.z, 0.3) ? 'inview' : 'OK';
        why[r] = (why[r] || 0) + 1;
      }
      return { civ: civ.length, want: Math.round(cb.Peds.target() * 1.2 + 4), st, why };
    });
    console.log('THIN', JSON.stringify(r));
  }
}

// ---------- someone fading in: the dither at a few points on the way ----------
export async function fadelook({ ev, shot, step, tp }) {
  await setup(12)({ ev });
  const spot = await ev(() => { const cb = window.__cb; const B = cb.City.blocks.filter(b => b.d === 'O' && b.x1 < 18 * 80 && b.z1 < 12 * 80); const b = B[Math.floor(B.length / 2)]; return { x: (b.x0 + b.x1) / 2, z: b.z1 + 6.5 }; });
  await tp(spot.x, spot.z, Math.PI / 2);
  await lookAlong(ev, 1, 0, 0.04); await step(1);
  await ev(() => { document.getElementById('hud').hidden = true; });
  const id = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const p = cb.Peds.spawnAt(P.x + 7, P.z + 1.5, { h: -Math.PI / 2, look: { wealth: 1 } }); p.state = 'idle'; p.timer = 99; p.fadeIn(); p.fadeK = 0.3; p.rig.fade = 0.3; p.tag = 'test';
    return p.id;
  });
  await step(1 / 30); await shot('fade30');
  await ev((id) => { const p = window.__cb.Peds.list.find(q => q.id === id); p.fadeK = 0.65; p.rig.fade = 0.65; }, id);
  await step(1 / 30); await shot('fade65');
  await step(1);
  console.log('FADE', JSON.stringify(await ev((id) => { const p = window.__cb.Peds.list.find(q => q.id === id); return { fadeK: p.fadeK, fade: p.rig.fade }; }, id)));
  await shot('fade100');
}

// ---------- where new passers-by come out, and who's actually in sight (diagnostic) ----------
export async function spawndiag({ ev, step, tp }) {
  await setup(17.5)({ ev });
  const spot = await ev(() => { const cb = window.__cb; const B = cb.City.blocks.filter(b => b.d === 'D' && b.x1 < 18 * 80 && b.z1 < 12 * 80); const b = B[Math.floor(B.length / 2)]; return { x: (b.x0 + b.x1) / 2, z: b.z1 + 6.5 }; });
  await tp(spot.x, spot.z, Math.PI / 2); await lookAlong(ev, 1, 0); await step(1); await lookAlong(ev, 1, 0);
  await ev(() => {
    const cb = window.__cb, f = cb.Peds.trySpawn;
    const S = window.__sd = { calls: 0, made: 0, pos: [] };
    cb.Peds.trySpawn = function (px, pz) {
      const n0 = this.list.length; const r = f.call(this, px, pz); S.calls++;
      for (let i = n0; i < this.list.length; i++) { const p = this.list[i]; S.made++; S.pos.push([p.x, p.z]); }
      return r;
    };
  });
  for (let k = 0; k < 5; k++) {
    await step(6);
    const r = await ev(() => {
      const cb = window.__cb, S = window.__sd, cam = cb.camera, T = cb.THREE;
      cam.updateMatrixWorld(); const fr = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const v = new T.Vector3(); let inFr = 0, seen = 0, seen60 = 0;
      for (const p of cb.Peds.list) {
        if (p.dead || p.removed) continue; v.set(p.x, p.y + 1, p.z); if (!fr.containsPoint(v)) continue; inFr++;
        const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z);
        if (cb.lineOfSight(cam.position.x, cam.position.z, p.x, p.z)) { seen++; if (d < 60) seen60++; }
      }
      const fw = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
      const hist = {};
      for (const [x, z] of S.pos) { const dx = x - cam.position.x, dz = z - cam.position.z, fwd = dx * fw.x + dz * fw.z, lat = -dx * fw.z + dz * fw.x; const key = (fwd < 0 ? 'behind' : fwd < 35 ? 'f0-35' : fwd < 75 ? 'f35-75' : 'f75+') + (Math.abs(lat) < 14 ? '/street' : '/off'); hist[key] = (hist[key] || 0) + 1; }
      const o = { calls: S.calls, made: S.made, hist, inFrustum: inFr, seen, seen60 }; S.calls = 0; S.made = 0; S.pos = []; return o;
    });
    console.log('SPAWN', JSON.stringify(r));
  }
}

// ---------- what interrupts changing a wheel at the roadside in busy traffic (diagnostic) ----------
export async function sparediag({ ev, shot, step, press }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.cash = 20000; cb.Wear.live = true; });
  await step(0.5);
  const R = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    for (let r = 0; r < 6; r++) for (let a = 0; a < 12; a++) {
      const n = cb.nearestNode(P.x + Math.cos(a) * r * 80, P.z + Math.sin(a) * r * 80); if (!n) continue;
      const ok3 = [1, 2, 3].every(k => cb.nodeNeighbors(n[0], n[1] + k - 1).some(q => q[0] === n[0] && q[1] === n[1] + k));
      if (ok3) return { x: n[0] * 80 - 3.2, z0: n[1] * 80 + 14, z1: n[1] * 80 + 226, nx: n[0], nz: n[1] };
    }
    return null;
  });
  for (let run = 0; run < (+process.env.RUNS || 3); run++) {
    await ev(([x, R]) => {
      const cb = window.__cb, P = cb.Player;
      if (P.vehicle) { const o = P.vehicle; cb.Game.exitVehicle(true); o.remove(); }
      for (const o of [...cb.Vehicles.list]) if (Math.abs(o.x - x) < 16 && o.z > R.z0 - 30 && o.z < R.z1 + 40) o.remove();
      for (const p of [...cb.Peds.list]) if (Math.abs(p.x - x) < 6 && p.z > R.z0 - 20 && p.z < R.z1 + 20 && !p.removed) p.remove();
      const T = cb.VTYPES.sedan, v = cb.Vehicles.spawn('sedan', x, R.z0 - T.mo, 0, { color: '#2f6f4f' });
      cb.Game.enterVehicle(v); window.__wv = v;
      v.wear = cb.Wear.fresh(v); v.wear.pr[0] = 0.05; cb.Wear.vis(v);
      // what happens to the player and the act, with where it was called from
      const T2 = window.__tr = [];
      const wrap = (obj, name, tag) => { const f = obj['__o_' + name] || (obj['__o_' + name] = obj[name]); obj[name] = function (...a) { if (cb.Acts.cur) T2.push(tag + ' @' + (new Error().stack.split('\n').slice(2, 6).map(s => s.trim().replace(/\(.*\//, '(').slice(0, 70)).join(' < '))); return f.apply(this, a); }; };
      wrap(cb.Acts, 'abort', 'abort'); wrap(cb.Player, 'place', 'place'); wrap(cb.Player, 'knock', 'knock'); wrap(cb.Player, 'hurt', 'hurt'); wrap(cb.Game, 'enterVehicle', 'enter');
    }, [R.x, R]);
    await step(0.6);
    await press('KeyT');
    let last = null, labels = [];
    for (let k = 0; k < 160; k++) {
      await step(0.25);
      const a = await ev(() => { const cb = window.__cb, A = cb.Acts.cur, P = cb.Player; return { label: A && A.st ? A.st.label : null, st: P.state, rag: !!P.rag, hp: P.health | 0, heat: cb.Police.heatLevel, near: cb.Peds.list.filter(p => Math.hypot(p.x - P.x, p.z - P.z) < 2.5).length, carsNear: cb.Vehicles.list.filter(v => !v.isPlayer && v !== window.__wv && Math.hypot(v.cx - P.x, v.cz - P.z) < 6).length }; });
      if (a.label && !labels.includes(a.label)) labels.push(a.label);
      if (!a.label && labels.length) { last = a; break; }
      last = a;
    }
    const tr = await ev(() => window.__tr);
    console.log('SPARE', run, JSON.stringify({ labels, last, trace: tr.slice(0, 6) }));
  }
}
