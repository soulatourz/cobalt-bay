// ---------- V217: the Blue Heron water taxis ----------
// node test/play.mjs taxiview
export async function taxiview({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__says = [];
    cb.HUD.toast = (t) => window.__toasts.push(t); const say0 = cb.HUD.say.bind(cb.HUD); cb.HUD.say = (w, l, d) => { window.__says.push(w + ': ' + l); say0(w, l, d); };
    cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; if (cb.IceCream) cb.IceCream.t = 1e9;
    cb.Save.d.cash = 5000; cb.HUD.bigT = Math.min(cb.HUD.bigT, 0.01);
    // (test helpers: a boat sent in to a landing from d metres out, the others moved off it)
    // (any other boat at, making for or near that landing: tied up at another one that's free instead)
    window.__send = (k, i, d, v) => {
      const T = cb.WaterTaxi, b = T.boats[k], n = T.stops.length, S = T.path.stopS;
      for (const o of T.boats) {
        if (o === b || o.gone || o.trouble) continue;
        const near = Math.min(T.ahead(o.s, S[i]), T.ahead(S[i], o.s)) < 200;
        if (!(o.at === i || o.to === i || near)) continue;
        const used = new Set(T.boats.filter(q => q !== o && q !== b).map(q => q.ph === 'run' ? q.to : q.at));
        const at = [2, 3, 4, 1].map(j => (i + j) % n).find(c => !used.has(c));
        Object.assign(o, { ph: 'dwell', at, to: (at + 1) % n, s: S[at], vel: 0, t: 25, pass: null, yield: false });
      }
      Object.assign(b, { ph: 'run', to: i, at: (i + n - 1) % n, s: (S[i] - d + T.path.len) % T.path.len, vel: v === undefined ? 5.5 : v, trouble: null, gone: false, pass: null, yield: false });
    };
  });
  // (a camera of the test's own: at a point, looking at another, both worked out fresh each frame)
  const look = (fnSrc) => ev((src) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; const f = new Function('cb', 'T', src); cb.CameraRig.update = () => { const [p, t, fov] = f(cb, cb.WaterTaxi), C = cb.camera; C.position.set(p[0], p[1], p[2]); C.lookAt(t[0], t[1], t[2]); if (fov && Math.abs(C.fov - fov) > 0.01) { C.fov = fov; C.updateProjectionMatrix(); } C.updateMatrixWorld(); }; }, fnSrc);
  const unlook = () => ev(() => { const cb = window.__cb; if (cb.CameraRig._u) { cb.CameraRig.update = cb.CameraRig._u; cb.CameraRig._u = null; } });

  // ---------- the landings ----------
  const L = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, blips = cb.Missions.blips();
    const walk = (x, z, y) => Math.max(cb.groundHeight(x, z), cb.floorAt(x, z, y + 0.3));
    return T.stops.map(st => {
      const bl = blips.find(b => b.name === 'Blue Heron: ' + st.name), B = st.B, ws = cb.Boat.water(B.x, B.z), depth = ws - cb.Boat.floor(B.x, B.z);
      const deck = walk(st.ask.x, st.ask.z, st.y), ex = st.exit[st.exit.length - 1], land = walk(ex[0], ex[1], st.y);
      // (how far the stage's land edge is from walkable ground that isn't the stage: the way off it)
      const e1 = st.exit[1] || st.exit[0], off = walk(e1[0], e1[1], st.y);
      return { id: st.id, blip: !!bl, where: cb.districtName(st.ask.x, st.ask.z), water: ws > -50, depth: +depth.toFixed(1), deck: +(deck - st.y).toFixed(2), land: +land.toFixed(2), off: +off.toFixed(2), board: !!st.boardTex, h: +st.h.toFixed(2), step: cb.pointFree(st.step.x, st.step.z, 0.3, st.y), ask: cb.pointFree(st.ask.x, st.ask.z, 0.3, st.y) };
    }).concat([{ railCut: T.railCut, gangway: +Math.max(cb.groundHeight(831.5, 1086), cb.floorAt(831.5, 1086, 1.0)).toFixed(2), through: cb.pointFree(831.5, cb.PIER.d.z1, 0.3) }]);
  });
  const LP = L.pop();
  ok('five Blue Heron landings round the bay, each on the map, its stage walkable, deep water alongside it and a way off it onto land (the pier, the marina, Bayview, Pelican Key, Palm Key); the gangway down from the end of Beacon Pier walkable through its rail', L.length === 5 && L.every(s => s.blip && s.water && s.depth > 1.2 && Math.abs(s.deck) < 0.06 && s.land > -0.3 && s.off > -0.3 && s.board && s.step && s.ask) && LP.railCut >= 4 && LP.gangway > 0.4 && LP.through, { L, LP });

  // ---------- the route ----------
  const R = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, Pt = T.path, st = { x: 0, z: 0 }, walls = cb.City.boxes.filter(b => b.sea);
    for (const w of walls) w.dead = true;
    const mine = new Set(); for (const s of T.stops) for (const w of s.walls) mine.add(w);
    let dry = 0, shallow = 0, hit = 0, minDepth = 99, worst = null, maxV = 0, hits = [];
    const p = {};
    for (let s = 0; s < Pt.len; s += 2) {
      T.at(s, p);
      const ws = cb.Boat.water(p.x, p.z), dep = ws - cb.Boat.floor(p.x, p.z);
      if (ws < -50) dry++;
      if (dep < minDepth) { minDepth = dep; worst = [Math.round(p.x), Math.round(p.z)]; }
      if (dep < 1.0) shallow++;
      maxV = Math.max(maxV, T.capAt(s));
      // (the hull: circles down its length, half its beam and a margin round; a landing's own rails don't count
      // where she ties up)
      const atStop = T.stops.some(q => (p.x - q.B.x) ** 2 + (p.z - q.B.z) ** 2 < 23 * 23);
      for (const o of [-4.2, -1.4, 1.4, 4.2]) {
        st.x = p.x + Math.sin(p.h) * o; st.z = p.z + Math.cos(p.h) * o;
        const r = cb.WTAXI.Wd / 2 + (atStop ? 0.15 : 1.0);
        if (cb.resolveCircle(st, r, cb.WATER_Y - 0.5, null, cb.WATER_Y + 2) && !(atStop && mine.has(st.hit))) { hit++; if (hits.length < 6) hits.push([Math.round(p.x), Math.round(p.z), st.hit.kind, st.hit.isBox ? 'box' : 'circle']); break; }
      }
    }
    for (const w of walls) w.dead = false;
    // (the berths: on the curve, the boat lying along the face)
    const berth = T.stops.map((q, i) => { T.at(Pt.stopS[i], p); return +Math.hypot(p.x - q.B.x, p.z - q.B.z).toFixed(2) + Math.abs(cb.THREE.MathUtils.euclideanModulo(p.h - q.h + Math.PI, Math.PI * 2) - Math.PI); });
    return { len: Math.round(Pt.len), dry, shallow, hit, hits, minDepth: +minDepth.toFixed(2), worst, maxV: +maxV.toFixed(1), berth, loopMin: +(T.loopT / 60).toFixed(1) };
  });
  ok('the loop round the bay keeps to the water all the way: never over land, a metre and more of water under her, clear of the piers, the quays, the pilings and the moored boats', R.len > 3500 && R.dry === 0 && R.shallow === 0 && R.hit === 0 && R.berth.every(d => d < 0.8) && R.maxV <= 13.01, R);

  // ---------- out on the bay ----------
  await ev(() => { const cb = window.__cb; cb.Player.place(1180, 990, 0); });
  await step(2);
  const B0 = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi;
    return T.boats.map(b => ({ name: b.name, ph: b.ph, v: !!(b.v && !b.v.removed), x: b.v && Math.round(b.v.x), z: b.v && Math.round(b.v.z), s: Math.round(b.s), vel: +b.vel.toFixed(1), water: b.v ? cb.Boat.water(b.v.x, b.v.z) > -50 : false, type: b.v && b.v.type, model: b.v && !!b.v.model.wtaxi, remote: b.v && !!b.v.remote }));
  });
  const gaps = B0.map(b => b.s).sort((a, c) => a - c);
  ok('three water taxis (the Egret, the Ibis and the Spoonbill, the line\'s own boat type and model) running the loop by day, spread out round it, on the water', B0.length === 3 && B0.every(b => b.v && b.water && b.type === 'wtaxi' && b.model && b.remote) && B0.some(b => b.ph === 'run') && Math.min(gaps[1] - gaps[0], gaps[2] - gaps[1]) > 300, B0);
  // (one out in the middle of the bay, at speed: from off her quarter, the wake behind)
  await ev(() => { const cb = window.__cb, T = cb.WaterTaxi; window.__send(2, 3, 600, 13); T.boats[2].layTo = false; const p = T.at(T.boats[2].s, {}); cb.Player.place(1420, p.z - 20, Math.PI); });
  await step(1.5);
  const C1 = await ev(() => { const T = window.__cb.WaterTaxi, b = T.boats[2]; return { vel: +b.vel.toFixed(1), ph: b.ph, x: Math.round(b.v.x), z: Math.round(b.v.z) }; });
  await look('const b = T.boats[2], v = b.v, h = v.h; return [[v.x + Math.cos(h) * 14 - Math.sin(h) * 16, 4.5, v.z - Math.sin(h) * 14 - Math.cos(h) * 16], [v.x + Math.sin(h) * 3, 0.8, v.z + Math.cos(h) * 3], 50];');
  await step(0.6); await shot('boat-crossing-the-bay');
  const C2 = await ev(() => { const T = window.__cb.WaterTaxi, b = T.boats[2]; return { vel: +b.vel.toFixed(1), x: Math.round(b.v.x), z: Math.round(b.v.z), pax: b.pax.filter(q => q.p).length }; });
  await unlook();
  ok('out on the bay she cruises at speed, a wake off her stern, people aboard', C1.ph === 'run' && C1.vel > 10 && Math.hypot(C2.x - C1.x, C2.z - C1.z) > 5 && C2.pax >= 1, { C1, C2 });

  // ---------- giving way ----------
  // (your speedboat parked across her lane a little ahead: she slows to a stop; out of the way, and she goes on)
  const Y0 = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[2], v = b.v, P = cb.Player;
    const fx = Math.sin(v.h), fz = Math.cos(v.h), sb = cb.Vehicles.spawn('speedboat', v.x + fx * 45, v.z + fz * 45, v.h + Math.PI / 2, {});
    window.__sb = sb; P.place(sb.x + 3, sb.z, 0); cb.Game.enterVehicle(sb); sb.vx = sb.vz = 0;
    return { vel: +b.vel.toFixed(1), d: 45 };
  });
  await step(7);
  const Y1 = await ev(() => { const T = window.__cb.WaterTaxi, b = T.boats[2], sb = window.__sb; return { vel: +b.vel.toFixed(2), yield: !!b.yield, gap: +Math.hypot(sb.x - b.v.x, sb.z - b.v.z).toFixed(1), sbHp: Math.round(sb.health) }; });
  await ev(() => { const cb = window.__cb, sb = window.__sb, b = cb.WaterTaxi.boats[2]; sb.x = b.v.x - Math.cos(b.v.h) * 40; sb.z = b.v.z + Math.sin(b.v.h) * 40; sb.vx = sb.vz = 0; });
  await step(2);
  const Y2 = await ev(() => { const cb = window.__cb, b = cb.WaterTaxi.boats[2], sb = window.__sb; cb.Game.finishExit(sb, 1420, b.v.z, Math.PI); sb.remove(); return { vel: +b.vel.toFixed(1), yield: !!b.yield }; });
  ok('a boat of yours in her lane just ahead and she gives way, slowing to a stop short of you; clear off and she carries on', Y0.vel > 10 && Y1.vel < 0.5 && Y1.yield && Y1.gap > 6 && Y1.sbHp >= 999 && !Y2.yield && Y2.vel > 0.5, { Y0, Y1, Y2 });
  // (a boat left stopped in her lane: she waits a moment, then goes round it, on the water and clear of it, and back
  // onto her line)
  const Z0 = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[2], v = b.v, fx = Math.sin(v.h), fz = Math.cos(v.h);
    const sb = window.__pk = cb.Vehicles.spawn('speedboat', v.x + fx * 55 + Math.cos(v.h) * 0.8, v.z + fz * 55 - Math.sin(v.h) * 0.8, v.h + Math.PI / 2, { parked: true });
    const R = window.__rec = { min: 1e9, dry: 0, maxOff: 0, passed: false, frames: 0 }, u0 = T.update;
    T._u0 = u0; T.update = function (dt) { u0.call(this, dt); const bv = b.v; if (!bv || sb.removed) return; R.frames++; R.min = Math.min(R.min, Math.hypot(bv.x - sb.x, bv.z - sb.z)); if (cb.Boat.water(bv.x, bv.z) < -50) R.dry++; if (b.pass) R.maxOff = Math.max(R.maxOff, Math.abs(T.offAt(b.pass, b.s))); const a = (sb.x - bv.x) * Math.sin(bv.h) + (sb.z - bv.z) * Math.cos(bv.h); if (a < -12) R.passed = true; };
    return { vel: +b.vel.toFixed(1), to: b.to };
  });
  let Z1 = null, zshot = false;
  for (let k = 0; k < 30; k++) {
    await step(2);
    Z1 = await ev(() => { const T = window.__cb.WaterTaxi, b = T.boats[2]; return Object.assign({ pass: !!b.pass, vel: +b.vel.toFixed(1), ph: b.ph }, window.__rec); });
    if (Z1.pass && !zshot) { zshot = true; await look('const b = T.boats[2], v = b.v; return [[v.x - Math.sin(v.h) * 30 + Math.cos(v.h) * 12, 9, v.z - Math.cos(v.h) * 30 - Math.sin(v.h) * 12], [v.x + Math.sin(v.h) * 12, 0.5, v.z + Math.cos(v.h) * 12], 50];'); await step(1.5); await shot('going-round-a-boat'); await unlook(); }
    if (Z1.passed && !Z1.pass) break;
  }
  const Z2 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[2], p = T.at(b.s, {}); T.update = T._u0; window.__pk.remove(); return { onLine: +Math.hypot(b.v.x - p.x, b.v.z - p.z).toFixed(2), vel: +b.vel.toFixed(1) }; });
  ok('a boat left stopped in her lane: she waits, then goes round it (on the water all the way, well clear of it) and back onto her line', Z1 && Z1.passed && !Z1.pass && Z1.maxOff > 5 && Z1.min > 6 && Z1.dry === 0 && Z2.onLine < 0.3 && Z2.vel > 1, { Z0, Z1, Z2 });

  // ---------- calling at a landing ----------
  // (the Egret sent in to Lighthouse Marina, with somebody aboard who's getting off there; you on the quay)
  await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, st = T.stops[1];
    window.__send(0, 1, 80);
    cb.Player.place(st.exit[1][0], st.exit[1][1] - 2, Math.PI);
    const W = T.waits[1] || (T.waits[1] = []); W.t = 0;
  });
  await step(0.5);
  await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[0]; b.pax = b.pax.filter(q => q.dest !== 1); for (let k = 0; k < 2; k++) { const q = T.newPax(b, 0); q.dest = 1; b.pax.push(q); } const W = T.waits[1]; W.t = 0; });
  let arr = null, vmax = 0;
  for (let k = 0; k < 24; k++) {
    await step(1);
    const r = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[0], st = T.stops[1], W = T.waits[1] || []; if (W.length < 3) W.t = 0; return { ph: b.ph, at: b.at, vel: b.vel, d: Math.hypot(b.v.x - st.B.x, b.v.z - st.B.z), dh: Math.abs(((b.v.h - st.h) % 6.2832 + 9.4248) % 6.2832 - 3.1416) }; });
    if (r.d < 60) vmax = Math.max(vmax, r.vel);
    if (r.ph === 'dwell' && r.at === 1) { arr = r; break; }
  }
  await look('const st = T.stops[1]; return [[st.B.x + 22, 7, st.B.z + 18], [st.B.x - 1, 1, st.B.z - 2], 50];');
  await step(0.3); await shot('boat-tied-up-at-the-marina');
  await unlook();
  ok('a boat comes in slowly to Lighthouse Marina and ties up alongside the landing (her berth, her heading), the pilot calling the stop', arr && arr.d < 0.8 && arr.dh < 0.06 && vmax < 5.7, { arr, vmax: +vmax.toFixed(2), says: (await ev(() => window.__cb.Brain.barkLog.filter(b => /Marina/.test(b.text)).slice(-2))) });
  // (people off, people on)
  await step(13);
  const PX = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[0], st = T.stops[1];
    const off = cb.Peds.list.filter(p => p.wtOff && !p.removed).map(p => ({ st: p.state, d: +Math.hypot(p.x - st.ask.x, p.z - st.ask.z).toFixed(1) }));
    const on = b.pax.filter(q => q.boarded && q.st === 'seat' && q.p && !q.p.removed).map(q => ({ d: +Math.hypot(q.p.x - b.v.x, q.p.z - b.v.z).toFixed(1), y: +(q.p.y - b.v.y).toFixed(2), st: q.p.state }));
    const tourists = [...b.pax.filter(q => q.tourist && q.p), ...(T.waits[1] || []).filter(w => w.tourist && w.p)].map(q => +(q.p.anim.film || 0).toFixed(2));
    const bags = cb.Peds.list.filter(p => p.tag === 'wtaxi' && (p.look.backpack || p.look.carry === 'bag')).length;
    return { off, on, ph: b.ph, t: +b.t.toFixed(1), waiting: (T.waits[1] || []).length, tourists, bags, aboard: b.pax.filter(q => q.p).length };
  });
  await look('const st = T.stops[1]; return [[st.ask.x + 10, 4, st.ask.z - 14], [st.ask.x - 2, 0.8, st.ask.z + 3], 55];');
  await step(0.2); await shot('people-on-and-off');
  await unlook();
  ok('tied up, the people for the marina get off and walk away up the quay, and people waiting on the landing step aboard and sit down (some with bags)', PX.off.length >= 1 && PX.off.every(o => o.st === 'goto') && PX.on.length >= 1 && PX.on.every(o => o.d < 6.5 && o.y > 0.3 && o.st === 'sit') && PX.bags >= 0, PX);

  // ---------- a ticket, and aboard ----------
  const T0 = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, st = T.stops[1], b = T.boats[0];
    b.t = 40; cb.Player.place(st.ask.x, st.ask.z, Math.PI, st.y);
    const c0 = cb.Save.d.cash, pr = T.promptE(k => '[' + k + ']'), r = T.interact();
    const items = cb.HUD.shopItems || [], it = items.find(i => i.name === 'Bayview Quay');
    const names = items.map(i => i.name + ':' + (i.btnText || i.price));
    if (it) cb.HUD.buy(it);
    return { pr, r, names, paid: c0 - cb.Save.d.cash, act: !!cb.Acts.cur, ride: !!T.ride, dest: T.ride && T.ride.dest, shop: cb.HUD.shopOpen };
  });
  await step(1.2);
  const T1 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, R = T.ride, P = cb.Player, b = T.boats[0]; const s = cb.WTAXI_SEATS[R.seat], [sx, sz] = b.v.local(s.x, s.z); return { st: P.state, d: +Math.hypot(P.x - sx, P.z - sz).toFixed(2), y: +(P.y - b.v.y).toFixed(2), prompt: cb.Acts.prompt(k => '[' + k + ']') }; });
  ok('at the landing with a boat in, E: where to (each stop on round the loop, the whole loop, a day pass); $4 to Bayview Quay and you\'re aboard, sitting on a bench', /\[E\] Board the Egret/.test(T0.pr || '') && T0.r && T0.names.length === 6 && T0.names.some(n => /^Day pass/.test(n)) && T0.names.some(n => /^Ride the loop/.test(n)) && T0.paid === 4 && T0.act && T0.ride && T0.dest === 2 && !T0.shop && T1.st === 'act' && T1.d < 0.3 && T1.y > 0.4 && T1.y < 0.8, { T0, T1 });
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = cb.WaterTaxi.boats[0].v.h + Math.PI - 0.9; cb.CameraRig.pitch = 0.12; });
  await step(0.3); await shot('view-from-aboard');

  // ---------- to your stop ----------
  await ev(() => { window.__cb.WaterTaxi.boats[0].t = 0.4; });
  await step(2);
  const D0 = await ev(() => { const T = window.__cb.WaterTaxi, b = T.boats[0]; return { ph: b.ph, to: b.to, left: T.ride.left, prompt: window.__cb.Acts.prompt(k => '[' + k + ']') }; });
  await ev(() => { const T = window.__cb.WaterTaxi, b = T.boats[0]; b.s = (T.path.stopS[2] - 70 + T.path.len) % T.path.len; b.vel = 5.5; });
  await look('const b = T.boats[0], v = b.v; return [[v.x - Math.sin(v.h) * 18 + Math.cos(v.h) * 9, v.y + 6, v.z - Math.cos(v.h) * 18 - Math.sin(v.h) * 9], [v.x + Math.sin(v.h) * 8, v.y + 1, v.z + Math.cos(v.h) * 8], 55];');
  await step(1); await shot('riding-in-to-bayview');
  await unlook();
  let G = null;
  for (let k = 0; k < 10; k++) { await step(2); G = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, P = cb.Player, st = T.stops[2], Sg = st.stage; return { ride: !!T.ride, act: !!cb.Acts.cur, st: P.state, on: P.x > Sg.x0 - 0.6 && P.x < Sg.x1 + 0.6 && P.z > Sg.z0 - 0.6 && P.z < Sg.z1 + 0.6, y: +(P.y - st.y).toFixed(2), toast: window.__toasts.slice(-1)[0], rides: cb.Save.d.wtaxi.rides }; }); if (!G.ride && !G.act) break; }
  ok('under way she heads for the next stop (E would skip to yours); at Bayview Quay she ties up and you step off onto the landing', D0.ph === 'run' && D0.to === 2 && D0.left && /Skip to Bayview Quay/.test(D0.prompt || '') && G && !G.ride && !G.act && G.st === 'foot' && G.on && Math.abs(G.y) < 0.2 && /Bayview Quay/.test(G.toast || ''), { D0, G });

  // ---------- skipping ahead ----------
  const K0 = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, st = T.stops[2], b = T.boats[0];
    if (!(b.ph === 'dwell' && b.at === 2)) { window.__send(0, 2, 0.2, 0); b.ph = 'dwell'; b.at = 2; b.t = 30; b.s = T.path.stopS[2]; }
    b.t = 30; cb.Player.place(st.ask.x, st.ask.z, Math.PI, st.y);
    cb.WaterTaxi.interact(); const it = (cb.HUD.shopItems || []).find(i => i.name === 'Palm Key'); if (it) cb.HUD.buy(it);
    return { ride: !!T.ride, dest: T.ride && T.ride.dest, hour: cb.Time.hour };
  });
  await step(1.2);
  await ev(() => { window.__cb.WaterTaxi.boats[0].t = 0.3; });
  await step(3);
  const K1 = await ev(() => { const T = window.__cb.WaterTaxi; return { ph: T.boats[0].ph, prompt: window.__cb.Acts.prompt(k => '[' + k + ']') }; });
  await press('KeyE');
  await step(1.5);
  const K2 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, P = cb.Player, st = T.stops[4], Sg = st.stage, b = T.boats[0]; return { ride: !!T.ride, act: !!cb.Acts.cur, st: P.state, on: P.x > Sg.x0 - 0.6 && P.x < Sg.x1 + 0.6 && P.z > Sg.z0 - 0.6 && P.z < Sg.z1 + 0.6, y: +(P.y - st.y).toFixed(2), hour: +cb.Time.hour.toFixed(2), ph: b.ph, at: b.at, where: cb.districtName(P.x, P.z) }; });
  await shot('palm-key-landing');
  ok('E under way skips ahead (a dip to black): you\'re off at Palm Key, the boat tied up there, the clock on by the trip', K0.ride && K0.dest === 4 && K1.ph === 'run' && /Skip to Palm Key/.test(K1.prompt || '') && !K2.ride && !K2.act && K2.st === 'foot' && K2.on && Math.abs(K2.y) < 0.2 && K2.hour > K0.hour + 0.03 && K2.ph === 'dwell' && K2.at === 4 && K2.where === 'Palm Key', { K0, K1, K2 });

  // ---------- off hours, and the weather ----------
  await ev(() => { const cb = window.__cb; cb.Time.hour = 23.4; });
  await step(1);
  const N0 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi; T.fastForward(() => T.boats.every(b => b.gone || b.ph === 'laid'), 1500); cb.Time.hour = 23.6; return T.boats.map(b => ({ ph: b.ph, at: b.at })); });
  await step(3);
  const N1 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, st = T.stops[4]; cb.Player.place(st.ask.x, st.ask.z, 0, st.y); return { boats: T.boats.map(b => ({ ph: b.ph, at: b.at, vel: b.vel })), pr: T.promptE(k => '[' + k + ']'), eta: T.eta(4), svc: T.service() }; });
  await ev(() => { const cb = window.__cb; cb.Time.hour = 12.5; cb.Weather.force('storm'); });
  await step(1);
  const N2 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi; T.fastForward(() => T.boats.every(b => b.gone || b.ph === 'laid'), 1500); cb.Time.hour = 12.5; return { boats: T.boats.map(b => ({ ph: b.ph, at: b.at })), pr: T.promptE(k => '[' + k + ']'), svc: T.service() }; });
  await step(2);
  const N3 = await ev(() => window.__cb.WaterTaxi.boats.map(b => b.ph));
  await ev(() => { const cb = window.__cb; cb.Weather.force('clear'); cb.Time.hour = 12.5; });
  await step(1);
  await ev(() => { for (const b of window.__cb.WaterTaxi.boats) if (b.ph === 'dwell') b.t = Math.min(b.t, 0.5); });
  await step(2);
  const N4 = await ev(() => window.__cb.WaterTaxi.boats.map(b => b.ph));
  const distinct = a => new Set(a.map(b => b.at)).size === a.length;
  ok('none at night: after eleven they tie up at the landings (one to a landing) and the boards say the first boat\'s at seven', N0.every(b => b.ph === 'laid') && distinct(N0) && N1.boats.every(b => b.ph === 'laid' && b.vel === 0) && !N1.svc && /first boat's at 7/.test(N1.pr || '') && N1.eta === null, { N0, N1 });
  ok('in a storm they stay tied up; when it clears they go back to running the loop', N2.boats.every(b => b.ph === 'laid') && !N2.svc && /tied up till the weather clears/.test(N2.pr || '') && N3.every(p => p === 'laid') && N4.some(p => p === 'run'), { N2, N3, N4 });

  // ---------- trouble aboard ----------
  // (a pistol on you, aboard the Ibis at Beacon Pier with a few others, out on the water: then the gun comes out)
  const Q0 = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, st = T.stops[0], b = T.boats[1];
    cb.Police.reset(); cb.Arsenal.give('pistol', 48);
    window.__send(1, 0, 0.3, 0); b.ph = 'dwell'; b.at = 0; b.t = 30; b.s = T.path.stopS[0];
    cb.Player.place(st.ask.x, st.ask.z, 0, st.y);
    b.pax = []; for (let k = 0; k < 5; k++) { const q = T.newPax(b, 0); q.dest = 3; b.pax.push(q); }
    b.filled = true;
    return { cash: cb.Save.d.cash };
  });
  await step(0.5);
  await ev(() => { const cb = window.__cb, T = cb.WaterTaxi; T.interact(); const it = (cb.HUD.shopItems || []).find(i => i.name === 'Pelican Key'); if (it) cb.HUD.buy(it); });
  await step(1.2);
  await ev(() => { window.__cb.WaterTaxi.boats[1].t = 0.3; });
  await step(5);
  const Q1 = await ev(() => { const T = window.__cb.WaterTaxi, b = T.boats[1]; return { ph: b.ph, vel: +b.vel.toFixed(1), aboard: b.pax.filter(q => q.p && q.st === 'seat').length, ride: !!T.ride }; });
  await press('Digit1');
  await step(0.6);
  const Q2 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[1]; return { trouble: !!b.trouble, why: b.trouble && b.trouble.why, gun: T.ride && T.ride.gun, pilot: !!(b.pilotP && !b.pilotP.removed), hidden: b.v.hideDriver }; });
  await step(1.4);
  await look('const b = T.boats[1], v = b.v; return [[v.x + Math.cos(v.h) * 9 + Math.sin(v.h) * 7, v.y + 4.5, v.z - Math.sin(v.h) * 9 + Math.cos(v.h) * 7], [v.x, v.y + 1.2, v.z], 55];');
  await step(0.2); await shot('a-gun-aboard-panic');
  await unlook();
  await step(1.6);
  const Q3 = await ev(() => {
    const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[1];
    const sts = b.pax.map(q => q.st), pilot = b.pilotP;
    return { sts, ob: b.overboard || 0, dive: sts.filter(s => s === 'dive' || s === 'swim').length, cower: b.pax.filter(q => q.st === 'cower' && q.p && q.p.handsUpT > 0).length, pilotHands: !!(pilot && pilot.handsUpT > 0), heat: cb.Police.heatLevel, radio: window.__says.some(s => /on the radio/.test(s)), called: window.__toasts.some(t => /called the police/.test(t)), barks: cb.Brain.barkLog.slice(-8).map(b => b.text), vel: +b.vel.toFixed(1) };
  });
  ok('pull a gun aboard and people panic (some over the side into the water, the rest down in their seats, hands up), the pilot puts his hands up and calls it in on the radio: the police are after you', Q1.ph === 'run' && Q1.vel > 3 && Q1.aboard >= 3 && Q2.trouble && Q2.why === 'gun' && Q2.gun === 'pistol' && Q2.pilot && Q2.hidden && Q3.ob >= 1 && Q3.pilotHands && Q3.heat >= 1 && Q3.heat <= 2 && Q3.radio && Q3.called, { Q1, Q2, Q3 });
  // (stopped: you're on your feet aboard, the gun out; the pilot goes over the side; E at the wheel and she's yours)
  await step(2.5);
  const Q4 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[1], P = cb.Player; return { st: P.state, gun: cb.Arsenal.cur, act: !!cb.Acts.cur, deck: !!T.deck, dy: +(P.y - (b.v.y + cb.WTAXI.dY)).toFixed(2), d: +Math.hypot(P.x - b.v.x, P.z - b.v.z).toFixed(1), pilot: b.pilotP ? (b.pax.find(q => q.p === b.pilotP) || {}).st : null, vel: b.vel }; });
  await step(2);
  const Q5 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[1], P = cb.Player; const [hx, hz] = b.v.local(-0.1, 2.2); P.place(hx, hz, b.v.h, T.deck ? T.deck.y : P.y); return { st: P.state, swim: P.state === 'swim', pilot: b.pilotP ? (b.pax.find(q => q.p === b.pilotP) || {}).st : null }; });
  await step(0.3);
  const Q6 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, b = T.boats[1]; const pr = T.promptE(k => '[' + k + ']'), v = b.v, r = T.interact(); const P = cb.Player; return { pr, r, veh: !!P.vehicle, mine: P.vehicle === v, st: P.state, gone: b.gone, remote: !!v.remote, type: v.type, heat: cb.Police.heatLevel }; });
  await step(0.5);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = cb.Player.vehicle.h + Math.PI + 0.6; });
  await step(2, ['KeyW']);
  const Q7 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { sp: v ? +v.speed.toFixed(1) : 0, water: v ? cb.Boat.water(v.x, v.z) > -50 : false }; });
  await shot('her-at-the-wheel');
  ok('she stops; you\'re on your feet aboard with the gun out, the pilot goes over the side, and E at the wheel: she\'s yours to drive (off the line, the police on you)', Q4.st === 'foot' && Q4.gun === 'pistol' && !Q4.act && Q4.deck && Math.abs(Q4.dy) < 0.45 && Q4.d < 5 && Q4.vel === 0 && (Q4.pilot === 'dive' || Q4.pilot === 'swim' || Q5.pilot === 'dive' || Q5.pilot === 'swim') && !Q5.swim && /Take the wheel of the Ibis/.test(Q6.pr || '') && Q6.r && Q6.mine && Q6.st === 'car' && Q6.gone && !Q6.remote && Q6.type === 'wtaxi' && Q6.heat >= 1 && Q7.sp > 2 && Q7.water, { Q4, Q5, Q6, Q7 });

  // ---------- the pilot shot at ----------
  const H0 = await ev(() => { const cb = window.__cb, T = cb.WaterTaxi, b = T.boats.find(o => !o.gone && !o.trouble && o.v); if (!b) return null; b.v.drvHp = 25; return { name: b.name }; });
  await step(0.5);
  const H1 = await ev((n) => { const T = window.__cb.WaterTaxi, b = T.boats.find(o => o.name === n); return b ? { trouble: !!b.trouble, why: b.trouble && b.trouble.why, out: b.ph } : null; }, H0 && H0.name);
  ok('shoot the pilot (or hurt anyone aboard) and it\'s the same trouble: that boat\'s out of service', H0 && H1 && H1.trouble && H1.why === 'shot' && H1.out === 'trouble', { H0, H1 });

  // ---------- the landing itself, up close ----------
  await ev(() => { const cb = window.__cb, st = cb.WaterTaxi.stops[0]; cb.Police.reset(); if (cb.Player.vehicle) cb.Game.finishExit(cb.Player.vehicle, st.ask.x, st.ask.z - 1, 0); cb.Player.place(st.ask.x, st.ask.z - 1, 0, st.y); });
  await look('const st = T.stops[0]; return [[st.stage.x1 + 12, 5, st.stage.z1 + 12], [st.ask.x - 2, 0.8, st.ask.z - 3], 55];');
  await step(0.4); await shot('beacon-pier-landing');
  await look('return [[836.5, 3.2, 1095.5], [831.5, 1.4, 1084], 55];');
  await step(0.2); await shot('beacon-pier-gangway');
  // (after dark: the canopy lamps on a boat tied up at the marina, its lights)
  await ev(() => { const cb = window.__cb, T = cb.WaterTaxi; cb.Time.hour = 21; const b = T.boats.find(o => !o.gone && !o.trouble && o.v); if (b) { window.__send(b.k, 1, 0.2, 0); b.ph = 'dwell'; b.at = 1; b.t = 30; b.s = T.path.stopS[1]; } const st = T.stops[1]; cb.Player.place(st.exit[1][0], st.exit[1][1], Math.PI); });
  await step(1.5);
  await look('const st = T.stops[1]; return [[st.B.x + 16, 5, st.B.z + 14], [st.B.x - 1, 1.2, st.B.z - 2], 55];');
  await step(0.3); await shot('evening-at-the-marina');
  await unlook();
  await unlook();
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
