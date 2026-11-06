// ---------- V46: wear and tear (tyres, punctures, the spare, the repair kit, a service) ----------
export async function wear({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.cash = 20000; cb.Wear.live = true; });
  await step(0.5);
  // a straight run of road: three blocks north from a node near the start
  const R = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    for (let r = 0; r < 6; r++) for (let a = 0; a < 12; a++) {
      const n = cb.nearestNode(P.x + Math.cos(a) * r * 80, P.z + Math.sin(a) * r * 80); if (!n) continue;
      const ok3 = [1, 2, 3].every(k => cb.nodeNeighbors(n[0], n[1] + k - 1).some(q => q[0] === n[0] && q[1] === n[1] + k));
      if (ok3) return { x: n[0] * 80 - 3.2, z0: n[1] * 80 + 14, z1: n[1] * 80 + 226, nx: n[0], nz: n[1] };
    }
    return null;
  });
  if (!R) { ok('a straight road to test on', false); done(); return; }
  // a car on it (the old one gone, and the road ahead cleared)
  const car = (type, z, opts = {}) => ev(([type, x, z, R, opts]) => {
    const cb = window.__cb, P = cb.Player;
    if (P.vehicle) { const o = P.vehicle; cb.Game.exitVehicle(true); o.remove(); }
    for (const o of [...cb.Vehicles.list]) if (Math.abs(o.x - x) < 16 && o.z > R.z0 - 30 && o.z < R.z1 + 40) o.remove();
    for (const p of [...cb.Peds.list]) if (Math.abs(p.x - x) < 6 && p.z > R.z0 - 20 && p.z < R.z1 + 20 && !p.removed) p.remove();
    const T = cb.VTYPES[type], v = cb.Vehicles.spawn(type, x, z - T.mo, 0, { color: opts.color || '#2f4f6f' });
    cb.Game.enterVehicle(v);
    window.__wv = v;
    return true;
  }, [type, R.x, z, R, opts]);
  const W = () => ev(() => { const v = window.__wv, W = v.wear; return W ? { tr: W.tr.map(x => +x.toFixed(4)), pr: W.pr.map(x => +x.toFixed(3)), sp: W.sp, spare: W.spare, kit: W.kit, kitUsed: W.kitUsed, odo: +W.odo.toFixed(3), svc: +W.svc.toFixed(3), sh: W.sh.map(x => +x.toFixed(3)) } : null; });
  const tells = () => ev(() => { const e = document.getElementById('carTells'); return e.hidden ? [] : [...e.querySelectorAll('.tl')].map(t => t.className.replace('tl ', '')); });
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const startAct = async () => { await press('KeyT'); for (let k = 0; k < 20; k++) { await step(0.1); if (await ev(() => !!(window.__cb.Acts.cur && window.__cb.Acts.cur.st))) return true; } return false; };
  // ----- cars off the street come as they are -----
  const seeded = await ev(() => {
    const cb = window.__cb, P = cb.Player, out = { trs: [], due: 0, rough: 0, police: [] };
    for (let k = 0; k < 40; k++) {
      const v = cb.Vehicles.spawn(k % 2 ? 'sedan' : 'compact', P.x + 400 + k * 6, P.z + 400, 0, {});
      const W = cb.Wear.seed(v); out.trs.push(Math.min(...W.tr)); if (cb.Wear.serviceDue(W)) out.due++; if (cb.Wear.overdue(W) > 0.5) out.rough++;
      v.remove();
    }
    for (let k = 0; k < 6; k++) { const v = cb.Vehicles.spawn('police', P.x + 400 + k * 6, P.z + 420, 0, {}); v.policeUnit = true; const W = cb.Wear.seed(v); out.police.push(Math.min(...W.tr) >= 0.6 && !cb.Wear.serviceDue(W)); v.remove(); }
    out.min = Math.min(...out.trs); out.max = Math.max(...out.trs); delete out.trs;
    return out;
  });
  ok('cars off the street come as they are: worn and newer tyres, some with the service light on, the police\'s kept right', seeded.min < 0.4 && seeded.max > 0.6 && seeded.max - seeded.min > 0.3 && seeded.due >= 2 && seeded.police.every(Boolean), seeded);
  // ----- the miles and the tread -----
  await car('sedan', R.z0);
  await ev(() => { const cb = window.__cb, v = window.__wv; v.wear = cb.Wear.fresh(v); });
  await step(0.3);
  const w0 = await W(), z0 = await ev(() => window.__wv.z);
  await step(7, ['KeyW']);
  await step(2.5, ['KeyS']);
  const w1 = await W(), z1 = await ev(() => window.__wv.z);
  const km = (z1 - z0) / 1000, wearF = w0.tr[0] - w1.tr[0], expF = km / 140 * 1.1;
  ok('driving puts the miles on the clock and wears the tread down a little', Math.abs((w1.odo - w0.odo) - km) < km * 0.15 && wearF > expF * 0.6 && wearF < expF * 3, { km: +km.toFixed(4), odo: +(w1.odo - w0.odo).toFixed(4), wearF: +wearF.toFixed(6), expF: +expF.toFixed(6) });
  // a burnout: the driven wheels go a lot faster
  await car('muscle', R.z0);
  await ev(() => { const cb = window.__cb, v = window.__wv; v.wear = cb.Wear.fresh(v); });
  await step(0.3);
  let spin = 0;
  for (let k = 0; k < 10; k++) { await step(0.2, ['KeyW']); spin += await ev(() => window.__wv.wheelspin ? 1 : 0); }
  await step(2.5, ['KeyS']);
  const wb = await W();
  ok('a burnout: the rear tyres of a rear-drive car wear many times faster than the fronts', spin > 0 && (1 - wb.tr[2]) > (1 - wb.tr[0]) * 4, { spin, tr: wb.tr });
  // ----- worn tyres in the wet -----
  const grip = await ev(() => { const cb = window.__cb, k = cb.Wear.treadK; return { newDry: k(1, 0), baldDry: +k(0.05, 0).toFixed(3), newWet: k(1, 1), baldWet: +k(0.05, 1).toFixed(3) }; });
  const stop = async (tr) => {
    await car('sedan', R.z0);
    await ev(([tr]) => { const cb = window.__cb, v = window.__wv; v.wear = cb.Wear.fresh(v); v.wear.tr = [tr, tr, tr, tr]; cb.Weather.force('rain'); }, [tr]);
    await step(0.3);
    // up to speed, then the brakes on hard at 20 m/s
    for (let k = 0; k < 40; k++) { await step(0.2, ['KeyW']); if (await ev(() => window.__wv.speed > 20)) break; }
    const a = await ev(() => ({ z: window.__wv.z, sp: window.__wv.speed }));
    for (let k = 0; k < 40; k++) { await step(0.2, ['KeyS']); if (await ev(() => window.__wv.speed < 0.5)) break; }
    const b = await ev(() => window.__wv.z);
    return { d: +(b - a.z).toFixed(1), v0: +a.sp.toFixed(1) };
  };
  const sNew = await stop(1), sBald = await stop(0.05);
  await ev(() => { window.__cb.Weather.force('clear'); });
  ok('bald tyres barely lose any grip on a dry road, but a lot in the wet: the stop from 45 mph in the rain takes far longer', grip.baldDry >= 0.88 && grip.baldWet < 0.66 && sBald.d > sNew.d * 1.25, { grip, sNew, sBald });
  // ----- a nail: the tyre goes down slowly; the light on the dash -----
  await car('sedan', R.z0, { color: '#6f2f2f' });
  await ev(() => { const cb = window.__cb, v = window.__wv; v.wear = cb.Wear.fresh(v); v.wear.odo = 12000; v.wear.svc = 11900; });
  await step(0.3);
  await ev(() => { const cb = window.__cb; cb.Wear.puncture(window.__wv, 0, 'nail'); });
  await step(1.5);
  const n1 = await W(), t1 = await tells();
  for (let k = 0; k < 14; k++) { await step(5); if ((await W()).pr[0] < 0.3) break; }
  const n2 = await W(), t2 = await tells();
  const sag = await ev(() => { const v = window.__wv; return v.wear.sag ? v.wear.sag.map(x => +x.toFixed(3)) : null; });
  await ev(() => { const cb = window.__cb, v = window.__wv, c = cb.camera, [x, z] = v.local(v.t.Wd / 2 + 2.6, v.model.wheels[0][2] + 1.6), [wx, wz] = v.local(v.model.wheels[0][0], v.model.wheels[0][2]); c.position.set(x, v.y + 0.9, z); c.lookAt(wx, v.y + 0.3, wz); });
  await shot('flat-front-left');
  await ev(() => { const cb = window.__cb, v = window.__wv, c = cb.camera, [x, z] = v.local(v.t.Wd / 2 + 1.25, v.model.wheels[0][2] + 0.9), [wx, wz] = v.local(v.model.wheels[0][0], v.model.wheels[0][2]); c.position.set(x, v.y + 0.42, z); c.lookAt(wx, v.y + 0.22, wz); });
  await shot('flat-close');
  ok('a nail: the front left going down slowly with the tyre-pressure light on, then flat, squashed and the car down on that corner', n1.pr[0] < 1 && n1.pr[0] > 0.6 && t1.some(t => /tpms/.test(t)) && n2.pr[0] < 0.3 && t2.some(t => /tpms/.test(t) && /bad/.test(t)) && sag && sag[0] < -0.03, { n1: n1.pr, t1, n2: n2.pr, t2, sag });
  // ----- driven on a flat: it pulls to that side, and it's slower -----
  const pull = async (flat) => {
    await car('sedan', R.z0);
    await ev(([flat]) => { const cb = window.__cb, v = window.__wv; v.wear = cb.Wear.fresh(v); if (flat) { v.wear.pr[0] = 0.05; cb.Wear.vis(v); } }, [flat]);
    await step(0.3);
    const h0 = await ev(() => window.__wv.h);
    await step(4, ['KeyW']);
    const r = await ev(() => ({ h: window.__wv.h, sp: window.__wv.speed, x: window.__wv.x }));
    return { dh: +(r.h - h0).toFixed(3), sp: +r.sp.toFixed(1), dx: +(r.x - R.x).toFixed(2) };
  };
  const pNo = await pull(false), pFlat = await pull(true);
  ok('driven on a flat front left: it pulls to the left and gets up to speed slower', pFlat.dh - pNo.dh > 0.02 && pFlat.sp < pNo.sp - 0.5, { pNo, pFlat });
  // ----- the spare at the roadside -----
  await car('sedan', R.z0, { color: '#2f6f4f' });
  // (should the change be cut short: what cut it, and from where)
  await ev(() => {
    const cb = window.__cb, T2 = window.__wtr = [];
    const wrap = (obj, name, tag) => { const f = obj['__o_' + name] || (obj['__o_' + name] = obj[name]); obj[name] = function (...a) { if (cb.Acts.cur) T2.push(tag + ' @' + new Error().stack.split('\n').slice(2, 6).map(s => s.trim().replace(/\(.*\//, '(').slice(0, 70)).join(' < ')); return f.apply(this, a); }; };
    wrap(cb.Acts, 'abort', 'abort'); wrap(cb.Player, 'place', 'place'); wrap(cb.Player, 'knock', 'knock'); wrap(cb.Missions, 'startStory', 'story');
  });
  await ev(() => { const cb = window.__cb, v = window.__wv; v.wear = cb.Wear.fresh(v); v.wear.pr[0] = 0.05; cb.Wear.vis(v); });
  await step(0.6);
  const pr0 = await prompt();
  const started = await startAct();
  const seen = {}, act = [];
  const snapAt = { trunk: 2.0, carry: 1.2, jack: 'Jacking it up@5.4', nuts: 'Taking the flat off@2.0', off: 'Taking the flat off@6.0', on: 'Putting the spare on@1.0', tight: 'Putting the spare on@3.6', down: 'Letting it down@2.0' };
  let lifted = 0, offSeen = false, spareSeen = false;
  for (let k = 0; k < 160; k++) {
    await step(0.25);
    const a = await ev(() => { const cb = window.__cb, A = cb.Acts.cur, v = window.__wv; return A && A.st ? { label: A.st.label, t: +A.t.toFixed(2), i: A.i, lift: v.jack ? v.jack.lift : 0, off: v.jack ? v.jack.off : -1, on: v.jack ? v.jack.spareOn : -1, st: cb.Player.state } : null; });
    if (!a) break;
    if (!act.includes(a.label)) act.push(a.label);
    lifted = Math.max(lifted, a.lift); if (a.off === 0) offSeen = true; if (a.on === 0) spareSeen = true;
    for (const [name, at] of Object.entries(snapAt)) {
      if (seen[name]) continue;
      const [lb, tt] = typeof at === 'string' ? at.split('@') : [null, at];
      const hit = lb ? a.label === lb && a.t >= +tt : a.i === (name === 'trunk' ? 0 : 1) && a.t >= tt;
      if (hit) { seen[name] = true; await shot('spare-' + name); }
    }
  }
  await step(1.2);
  const after = await W(), back = await ev(() => ({ inCar: window.__cb.Player.vehicle === window.__wv, st: window.__cb.Player.state, cut: (window.__wtr || []).slice(0, 4), mission: window.__cb.Missions.active ? window.__cb.Missions.active.def.title : null })), t3 = await tells();
  ok('stopped with a flat: "T Put the spare on", and out of the car to the trunk, round to the wheel, jacked up, the flat off, the spare on and the car let down', started && /Put the spare on/.test(pr0) && act.length >= 6 && lifted > 0.08 && offSeen && spareSeen && after.sp === 0 && !after.spare && after.pr[0] === 1 && back.inCar, { pr0, act, lifted, offSeen, spareSeen, after: { sp: after.sp, spare: after.spare, pr: after.pr }, back });
  await ev(() => { const cb = window.__cb, v = window.__wv, c = cb.camera, [x, z] = v.local(v.t.Wd / 2 + 2.4, v.model.wheels[0][2] + 1.2); c.position.set(x, v.y + 0.8, z); const [wx, wz] = v.local(v.model.wheels[0][0], v.model.wheels[0][2]); c.lookAt(wx, v.y + 0.35, wz); });
  await shot('on-the-spare');
  ok('on the space-saver: the "50 MAX" light on the dash', t3.some(t => /spare/.test(t)), { t3 });
  // over 50 on it, and it gives out
  await ev(() => { const v = window.__wv; v.wear.hotT = 39.5; v.vx = Math.sin(v.h) * 25; v.vz = Math.cos(v.h) * 25; });
  await step(1.2, ['KeyW']);
  const hot = await W();
  await step(2, ['KeyS']);
  ok('driven too fast on the space-saver, it gives out', hot.sp === 0 && hot.pr[0] < 0.3, { pr: hot.pr, sp: hot.sp });
  // ----- watching it or not: E skips straight to the spare on -----
  await car('compact', R.z0, { color: '#c8b04a' });
  await ev(() => { const cb = window.__cb, v = window.__wv; v.wear = cb.Wear.fresh(v); v.wear.pr[3] = 0.05; cb.Wear.vis(v); });
  await step(0.6);
  const skStart = await startAct(); await step(2.5);
  await press('KeyE');
  for (let k = 0; k < 20; k++) { await step(0.25); if (!(await ev(() => !!window.__cb.Acts.cur))) break; }
  await step(1);
  const sk = await W(), skIn = await ev(() => window.__cb.Player.vehicle === window.__wv);
  ok('E skips the wheel change: the spare\'s on the rear right just the same', skStart && sk.sp === 3 && sk.pr[3] === 1 && skIn, { skStart, sp: sk.sp, pr: sk.pr, skIn });
  // ----- a supercar's repair kit -----
  await car('hyper', R.z0, { color: '#e8b21e' });
  await ev(() => { const cb = window.__cb, v = window.__wv; v.wear = cb.Wear.fresh(v); v.wear.pr[1] = 0.05; v.wear.cause[1] = 'nail'; cb.Wear.vis(v); });
  await step(0.6);
  const kp = await prompt();
  const kStart = await startAct();
  let kitShot = false;
  for (let k = 0; k < 80; k++) {
    await step(0.25);
    const a = await ev(() => { const A = window.__cb.Acts.cur; return A && A.st ? { label: A.st.label, t: A.t } : null; });
    if (!a) break;
    if (!kitShot && a.label === 'Pumping it back up' && a.t > 3) { kitShot = true; await shot('repair-kit'); }
  }
  await step(1.2);
  const kw = await W();
  ok('a supercar carries no spare: "T Seal it with the repair kit", the sealant in, the compressor pumping it back up', kStart && kw.kit && /repair kit/.test(kp) && kw.pr[1] === 1 && kw.kitUsed && kitShot, { kp, pr: kw.pr, kitUsed: kw.kitUsed });
  // and a torn tyre the kit can't fix
  await ev(() => { const cb = window.__cb, v = window.__wv; v.wear.kitUsed = false; v.wear.pr[2] = 0.05; v.wear.cause[2] = 'curb'; cb.Wear.vis(v); });
  await step(0.4);
  const kp2 = await prompt();
  ok('the kit won\'t fix a tyre torn on a curb: get it to a garage', /won't fix/.test(kp2), { kp2 });
  // ----- shoot out somebody's tyre: they pull over, get out to look, and get on the phone -----
  await ev(() => { const cb = window.__cb, P = cb.Player; if (P.vehicle) { const o = P.vehicle; cb.Game.exitVehicle(true); o.remove(); } });
  const npc = await ev(([R]) => {
    const cb = window.__cb, P = cb.Player;
    for (const o of [...cb.Vehicles.list]) if (Math.abs(o.x - R.x) < 16 && o.z > R.z0 - 30 && o.z < R.z1 + 40) o.remove();
    const T = cb.VTYPES.sedan, v = cb.Vehicles.spawn('sedan', R.x, R.z0 + 10 - T.mo, 0, { color: '#8a8f96' });
    cb.Traffic.makeTrafficAI(v, [[R.nx, R.nz], [R.nx, R.nz + 1]]); v.traffic = true; v.ai.cruise = 9;
    P.place(R.x - 9, R.z0 + 30, -Math.PI / 2);
    window.__nv = v;
    return true;
  }, [R]);
  await step(2.5);
  const shotAt = await ev(() => {
    const cb = window.__cb, v = window.__nv, w = v.model.wheels[1], [wx, wz] = v.local(w[0], w[2]), [ox, oz] = v.local(w[0] - 4, w[2] + 1.5);
    cb.Arsenal.give('pistol', 30); cb.Arsenal.select('pistol');
    cb.Shots.fire(cb.Player, cb.WEAPONS.pistol, ox, v.y + 0.5, oz, wx, v.y + v.t.wr, wz, 0);
    return { leak: v.wear ? +v.wear.leak[1].toFixed(3) : 0, sp: +v.speed.toFixed(1) };
  });
  let npcSt = null, lookShot = false, callShot = false;
  for (let k = 0; k < 90; k++) {
    await step(0.5);
    npcSt = await ev(() => { const v = window.__nv, F = v.flatStop; if (!F) return { gone: true }; const p = F.p, J = p && p.job; return { st: F.st, pr: +v.wear.pr[1].toFixed(2), sp: +v.speed.toFixed(1), hz: !!v.hazard, ph: J ? J.ph : null, crouch: p ? +p.anim.crouch.toFixed(2) : 0, call: p ? +p.anim.call.toFixed(2) : 0, p: p ? [+(p.x).toFixed(1), +(p.z).toFixed(1)] : null }; });
    if (npcSt.ph === 'look' && npcSt.crouch > 0.7 && !lookShot) {
      lookShot = true;
      await ev(() => { const cb = window.__cb, v = window.__nv, c = cb.camera, [x, z] = v.local(-v.t.Wd / 2 - 3.2, v.model.wheels[1][2] + 2.4); c.position.set(x, v.y + 1.4, z); const [wx, wz] = v.local(v.model.wheels[1][0], v.model.wheels[1][2]); c.lookAt(wx, v.y + 0.5, wz); });
      await shot('npc-flat-look');
    }
    if (npcSt.ph === 'call' && npcSt.call > 0.6 && !callShot) {
      callShot = true;
      await ev(() => { const cb = window.__cb, v = window.__nv, p = v.flatStop.p, c = cb.camera; c.position.set(p.x - Math.cos(v.h) * 3.4 + Math.sin(v.h) * 1.5, p.y + 1.6, p.z + Math.sin(v.h) * 3.4 + Math.cos(v.h) * 1.5); c.lookAt(p.x, p.y + 1.3, p.z); });
      await shot('npc-flat-call');
      await ev(() => { const cb = window.__cb, v = window.__nv, c = cb.camera, w = v.model.wheels[1], [x, z] = v.local(w[0] - 1.3, w[2] + 0.9), [wx, wz] = v.local(w[0], w[2]); c.position.set(x, v.y + 0.45, z); c.lookAt(wx, v.y + 0.22, wz); });
      await shot('npc-flat-close');
      break;
    }
  }
  const nvis = await ev(() => { const v = window.__nv, W = v.wear, s = W && W.vs && W.vs[1], P = v.wparts; return { kind: s ? s.kind : null, sag: W && W.sag ? +W.sag[1].toFixed(3) : 0, part: !!(P && P.flat1 && P.flat1.visible) }; });
  ok('shoot out a car\'s front right tyre: it goes down in seconds, the driver pulls over with the hazards on, gets out, crouches to look at it, and gets on the phone', nvis.kind === 'flat' && nvis.part && nvis.sag < -0.03 && shotAt.leak > 0.1 && npcSt.pr < 0.3 && lookShot && callShot && npcSt.hz, { shotAt, npcSt, nvis, lookShot, callShot });
  // ----- a tyre shop: pull up outside a TIRES storefront and they see to it while you wait -----
  const ts = await ev(() => {
    const cb = window.__cb, L = cb.Wear.tyreShops(); if (!L.length) return null;
    const s = L[0], P = cb.Player;
    if (P.vehicle) { const o = P.vehicle; cb.Game.exitVehicle(true); o.remove(); }
    const W = s.W, x = s.out.x + W.nx * 4.4, z = s.out.z + W.nz * 4.4, h = Math.atan2(W.tx, W.tz);
    for (const o of [...cb.Vehicles.list]) if (Math.hypot(o.x - x, o.z - z) < 9) o.remove();
    const T = cb.VTYPES.sedan, v = cb.Vehicles.spawn('sedan', x - Math.sin(h) * T.mo, z - Math.cos(h) * T.mo, h, { color: '#4a5a3a' });
    cb.Game.enterVehicle(v); window.__wv = v;
    v.wear = cb.Wear.fresh(v); v.wear.sp = 0; v.wear.spare = false; v.wear.flatIn = { tr: 0.8, pr: 0.05, sh: 0, cause: 'nail' }; cb.Wear.vis(v);
    return { n: L.length, open: cb.Shops.open(s), d: +Math.hypot(v.cx - s.out.x, v.cz - s.out.z).toFixed(1), blips: cb.Wear.blips().length };
  });
  await step(0.6);
  const tsp = await prompt();
  await press('KeyT'); await step(0.3);
  const tpan = await ev(() => ({ open: window.__cb.HUD.shopOpen, items: (window.__cb.HUD.shopItems || []).map(i => i.name) }));
  await shot('tyre-shop');
  const tt0 = await ev(() => ({ h: window.__cb.Time.hour, cash: window.__cb.Money.total() }));
  await ev(() => { const H = window.__cb.HUD, it = (H.shopItems || []).find(i => /Fix your flat/.test(i.name)); if (it) H.buy(it); });
  await step(3.2);
  const tt1 = await ev(() => ({ h: window.__cb.Time.hour, cash: window.__cb.Money.total() })), tsw = await W();
  const dh = ((tt1.h - tt0.h) % 24 + 24) % 24;
  ok('pull up outside a tyre shop: "T Tyre shop" and the work on offer; your own flat fixed and back on, the spare back in the trunk, twenty minutes and $35', ts && ts.open && ts.blips > 0 && /Tyre shop/.test(tsp) && tpan.open && tpan.items.some(n => /Fix your flat/.test(n)) && tsw.sp === -1 && tsw.spare && tsw.pr[0] === 1 && Math.abs(tt0.cash - tt1.cash - 35) < 0.01 && Math.abs(dh - 1 / 3) < 0.05, { ts, tsp, tpan, sp: tsw.sp, spare: tsw.spare, paid: +(tt0.cash - tt1.cash).toFixed(2), dh: +dh.toFixed(3) });
  await ev(() => { window.__cb.Time.hour = 13; });
  // ----- the service: due, then overdue, rough and down on power -----
  await car('sedan', R.z0);
  await ev(() => { const cb = window.__cb, v = window.__wv; v.wear = cb.Wear.fresh(v); v.wear.odo = 50000; v.wear.svc = 50000 - cb.TYRE.svcKm * 1.05; });
  await step(0.4);
  const sv1 = await tells(), tq1 = await ev(() => window.__cb.Wear.tq(window.__wv));
  await ev(() => { const cb = window.__cb, v = window.__wv; v.wear.svc = 50000 - cb.TYRE.svcKm * 2.2; });
  await step(0.4);
  const sv2 = await tells(), tq2 = await ev(() => { const v = window.__wv; v.missT = 0; return window.__cb.Wear.tq(v); });
  ok('the service light when it\'s due; left long past it, check engine too and the engine down on power', sv1.some(t => /svc/.test(t)) && !sv1.some(t => /eng/.test(t)) && tq1 === 1 && sv2.some(t => /eng/.test(t)) && tq2 < 0.85, { sv1, tq1, sv2, tq2 });
  // ----- at a tuning garage: new tyres, the spare back in the trunk, a service -----
  const gar = await ev(() => {
    const cb = window.__cb, g = cb.Garages.list[0], v = window.__wv;
    v.wear.sp = 0; v.wear.spare = false; v.wear.tr = [0.95, 0.4, 0.3, 0.3]; cb.Wear.vis(v);
    v.x = g.tt[0] - Math.sin(v.h) * v.t.mo; v.z = g.tt[1] - Math.cos(v.h) * v.t.mo; v.vx = v.vz = 0;
    cb.Garages.start(g, v);
    return { g: g.id };
  });
  for (let k = 0; k < 40; k++) { await step(0.25); if (await ev(() => window.__cb.Garages.session && window.__cb.Garages.session.ph === 'menu')) break; }
  const rows = await ev(() => window.__cb.Garages.rows().filter(r => r.name).map(r => r.name + ' | ' + r.right));
  await shot('garage-menu');
  const cash0 = await ev(() => window.__cb.Money.total());
  const bought = await ev(() => {
    const cb = window.__cb, G = cb.Garages, rs = G.rows(), all = rs.find(r => /New tyres, all four/.test(r.name)), svc = rs.find(r => /^Service/.test(r.name));
    if (all) all.act();
    const rs2 = G.rows(), svc2 = rs2.find(r => /^Service/.test(r.name));
    if (svc2) svc2.act();
    return { all: !!all, svc: !!svc };
  });
  const gw = await W(), cash1 = await ev(() => window.__cb.Money.total());
  await ev(() => { const cb = window.__cb; if (cb.Garages.session) cb.Garages.end(true); });
  const want = await ev(() => { const cb = window.__cb; return cb.TYRE.price.std * 4 + cb.TYRE.svc.std; });
  ok('at a tuning garage: new tyres (all four, the spare back in the trunk) and a service on the menu, paid for, and the car right again', bought.all && bought.svc && gw.tr.every(t => t === 1) && gw.sp === -1 && gw.spare && gw.odo - gw.svc < 0.01 && Math.abs(cash0 - cash1 - want) < 0.01, { rows, bought, gw: { tr: gw.tr, sp: gw.sp, spare: gw.spare, due: +(gw.odo - gw.svc).toFixed(2) }, paid: +(cash0 - cash1).toFixed(2), want });
  // ----- your own car keeps it all in the save -----
  const kept = await ev(() => {
    const cb = window.__cb, v = window.__wv, c = { id: 9902, type: 'sedan' };
    v.wear.tr = [0.61, 0.6, 0.52, 0.5]; v.wear.pr[2] = 0.05; v.wear.odo = 4321.5; v.wear.svc = 4100; v.wear.sp = -1; v.wear.spare = false;
    cb.Wear.store(v, c);
    const json = JSON.parse(JSON.stringify(c));
    const v2 = cb.Vehicles.spawn('sedan', v.x + 30, v.z, 0, {});
    cb.Wear.load(v2, json);
    const W2 = v2.wear, r = { tr: W2.tr, pr2: W2.pr[2], odo: W2.odo, svc: W2.svc, spare: W2.spare, vis: !!(W2.vs && W2.vs[2] && W2.vs[2].kind === 'flat') };
    v2.remove();
    return r;
  });
  ok('your own car keeps its tyres, its flat, its miles and its service in the save', kept.tr[0] === 0.61 && kept.pr2 < 0.3 && kept.odo === 4321.5 && kept.svc === 4100 && kept.spare === false && kept.vis, kept);
  done();
}
