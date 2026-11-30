// ---------- V224: skateboarding and the skatepark ----------
// node test/play.mjs skateview
export async function skateview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear');
    window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); };
    cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 11; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999;
    cb.Save.d.cash = 5000; cb.Save.d.bank = 0; cb.Save.d.skate = null;
    cb.CameraRig._u = cb.CameraRig.update;
    // (no traffic to run you over while you're testing)
    cb.Traffic.target = () => 0; for (const v of [...cb.Vehicles.list]) if (!v.isPlayer) v.remove();
  });
  // a fixed camera for the shots: from (x, y, z) at (tx, ty, tz), or back to the game's
  // (src: a function body given cb, returning [x, y, z, tx, ty, tz]; null: the game's own camera)
  const cam = (src) => ev((src) => { const cb = window.__cb; if (!src) { cb.CameraRig.update = cb.CameraRig._u; return; } const f = new Function('cb', src); cb.CameraRig.update = () => { const C = cb.camera, q = f(cb); C.position.set(q[0], q[1], q[2]); C.lookAt(q[3], q[4], q[5]); }; }, src);
  const camFollow = (dx, dy, dz) => ev(([dx, dy, dz]) => { const cb = window.__cb; cb.CameraRig.update = () => { const C = cb.camera, P = cb.Player, M = cb.Skate.me, x = M ? M.x : P.x, y = M ? M.y : P.y, z = M ? M.z : P.z; C.position.set(x + dx, y + dy, z + dz); C.lookAt(x, y + 0.8, z); }; }, [dx, dy, dz]);
  const me = () => ev(() => { const cb = window.__cb, M = cb.Skate.me, P = cb.Player, L = cb.Skate.line; return { st: P.state, x: +(M ? M.x : P.x).toFixed(2), z: +(M ? M.z : P.z).toFixed(2), y: +(M ? M.y : P.y).toFixed(3), v: M ? +M.v.toFixed(2) : null, h: M ? +M.h.toFixed(2) : null, air: M ? M.air : null, grind: M && M.grind ? M.grind.name : null, man: M ? +M.man.toFixed(2) : null, line: L ? { tricks: L.tricks.slice(), sum: L.sum, n: L.n } : null, has: cb.Skate.has(), loose: !!cb.Skate.loose, toast: window.__toasts.slice(-1)[0] }; });

  // ---- the park: where it is, what's in it, on the map ----
  const a = await ev(() => {
    const cb = window.__cb, K = cb.Skate, s = K.site, D = cb.SK_PARK;
    if (!s) return null;
    // (free ground: nothing of anyone else's standing on the pad, no street across it, flat)
    let others = 0, road = 0, lo = 1e9, hi = -1e9;
    const cand = []; cb.Grid.query(s.x0, s.z0, s.x1, s.z1, cand);
    for (const c of cand) { if (c.skate) continue; if (c.isBox ? (c.x1 > s.x0 && c.x0 < s.x1 && c.z1 > s.z0 && c.z0 < s.z1) : (c.x + c.r > s.x0 && c.x - c.r < s.x1 && c.z + c.r > s.z0 && c.z - c.r < s.z1)) others++; }
    for (let x = s.x0; x <= s.x1; x += 1.5) for (let z = s.z0; z <= s.z1; z += 1.5) { if (cb.onRoad(x, z)) road++; const g = cb.groundHeight(x, z); lo = Math.min(lo, g); hi = Math.max(hi, g); }
    const B = D.bowl, H = (u, v) => +cb.skParkH(u, v).toFixed(2);
    const bl = cb.Missions.blips().find(b => b.name === s.name);
    return { name: s.name, where: s.where, dist: cb.districtName(s.cx, s.cz), c: [s.cx, s.cz], rot: s.rot, others, road, flat: +(hi - lo).toFixed(2),
      bowl: { floor: H(B.cu, B.cv), wall: H(B.cu + B.hb - 0.2, B.cv), deck: H(B.cu + B.hb + 0.5, B.cv) }, qp: H(D.qpE.cop + 0.5, 0), qpMid: H(D.qpE.cop - 0.6, 0), box: H(6, -1), ramp: H(3.5, -1), ledge: H(5, -13), stairs: [H(6.3, 11), H(7.5, 11)],
      rails: K.parkLines.filter(l => l.kind === 'rail').map(l => l.name), lines: K.parkLines.length, slabs: cb.City.slabs.length, blip: bl ? bl.glyph + ' ' + bl.desc.slice(0, 60) : null, sign: !!K.sign, found: !!(K.foundBoard && K.foundBoard.visible !== false) };
  });
  ok('the skatepark: on free, flat ground in a park or by the beach, on the map', a && (a.where === 'park' || a.where === 'beach') && a.others === 0 && a.road === 0 && a.flat < 0.3 && !!a.blip, a);
  ok('its bowl (floor, near-vertical wall, deck round it), quarter pipe, funbox and ramp, ledge, stairs, four rails', a && a.bowl.floor === 0 && a.bowl.wall > 1.0 && a.bowl.deck === 1.8 && a.qp === 1.5 && a.qpMid > 0.3 && a.box === 0.6 && a.ramp > 0.2 && a.ramp < 0.6 && a.ledge === 0.45 && a.stairs[0] > a.stairs[1] && a.rails.length === 4 && a.rails.includes('handrail'), a);

  // ---- the old board by the challenge board: yours for the taking ----
  await ev(() => { const cb = window.__cb, sg = cb.Skate.sign; cb.Player.place(sg.at.x, sg.at.z, 0); cb.CameraRig.yaw = 0; });
  await step(1.2);
  const b = await ev(() => { const cb = window.__cb, K = cb.Skate, key = k => '[' + k + ']'; const pr = K.promptE(key), had = K.has(); const did = K.interact(); return { pr, had, did, has: K.has(), owned: cb.Save.d.skate.owned, board: cb.Save.d.skate.board, toast: window.__toasts.slice(-1)[0] }; });
  ok('the old board leaning on the challenge board: E and it\'s yours, in your stuff', !b.had && /old board/.test(b.pr || '') && b.did && b.has && b.owned.park && b.board === 'park', b);
  await ev(() => { const cb = window.__cb, sg = cb.Skate.sign, K = cb.Skate; const [x, z] = K.toW(sg.u + (K.site.side.u ? Math.sign(K.site.side.u) * 5 : 4), sg.v + (K.site.side.v ? Math.sign(K.site.side.v) * 5 : 3)); window.__signCam = [x, cb.groundHeight(x, z) + 2.2, z, ...K.toW(sg.u, sg.v)]; });
  await cam('const q = window.__signCam, K = cb.Skate; return [q[0], q[1], q[2], q[3], K.site.y0 + 1.3, q[4]];');

  // ---- the locals ----
  await step(3);
  const c = await ev(async () => {
    const cb = window.__cb, K = cb.Skate, L = K.locals;
    const kinds = L.map(l => l.kind + ':' + (l.p && l.p.state));
    const pos0 = L.filter(l => l.kind === 'line' || l.kind === 'bowl' || l.kind === 'qp').map(l => [l.x, l.z, l.y]);
    return { n: L.length, kinds, pos0 };
  });
  // watch them a while: the street rider's grind, the bowl rider up the wall, the quarter pipe rider's air
  const seen = { grind: false, bowlHi: 0, qpAir: false, moved: 0, flip: false };
  for (let k = 0; k < 16; k++) {
    await step(0.5);
    const r = await ev(() => { const cb = window.__cb, K = cb.Skate, y0 = K.site.y0; const o = {}; for (const l of K.locals) { if (l.kind === 'line') { o.grind = l.grinding; o.flip = !!l.flip; o.line = [l.x, l.z]; } if (l.kind === 'bowl') o.bowl = l.y - y0; if (l.kind === 'qp') o.qp = !!l.air; } return o; });
    if (r.grind) seen.grind = true; if (r.flip) seen.flip = true; if (r.qp) seen.qpAir = true; seen.bowlHi = Math.max(seen.bowlHi, r.bowl || 0);
    // (how far each rider has got from where it was: the most, over the watch)
    const c2 = await ev(() => { const K = window.__cb.Skate; return K.locals.filter(l => l.kind === 'line' || l.kind === 'bowl' || l.kind === 'qp').map(l => [l.x, l.z, l.y]); });
    c2.forEach((p, i) => { if (c.pos0[i]) seen['far' + i] = Math.max(seen['far' + i] || 0, +Math.hypot(p[0] - c.pos0[i][0], p[1] - c.pos0[i][1]).toFixed(1)); });
  }
  seen.moved = [0, 1, 2].filter(i => seen['far' + i] > 2).length;
  ok('locals: three riding (a street line, the bowl, the quarter pipes), two on the ledge watching, one filming', c.n === 6 && c.kinds.filter(k => k.startsWith('sit:sit')).length === 2 && c.kinds.some(k => k.startsWith('film:film')) && seen.moved === 3, { c, seen });
  ok('the locals ride their lines: a 50-50 on the ledge and a kickflip over the funbox, up the bowl\'s wall, an air off the quarter pipe', seen.grind && seen.flip && seen.bowlHi > 0.7 && seen.qpAir, seen);
  // the shots: the challenge board, the park, the bowl, the graffiti on the bowl's walls
  await shot('sign');
  await cam('const K = cb.Skate, s = K.site, [x, z] = K.toW(14, 13), [tx, tz] = K.toW(-2, -6); return [x, s.y0 + 6.5, z, tx, s.y0 + 0.5, tz];');
  await step(0.3); await shot('locals');
  await cam('const K = cb.Skate, s = K.site, B = cb.SK_PARK.bowl, [x, z] = K.toW(B.cu + 7.5, B.cv + 7.5), [tx, tz] = K.toW(B.cu - 1, B.cv - 1); return [x, s.y0 + 4.2, z, tx, s.y0 + 0.2, tz];');
  await step(0.3); await shot('bowl');
  await cam('const K = cb.Skate, s = K.site, B = cb.SK_PARK.bowl, [x, z] = K.toW(B.u0 + 6, B.v1 + 9), [tx, tz] = K.toW(B.u0 + 5, B.v1); return [x, s.y0 + 1.7, z, tx, s.y0 + 0.9, tz];');
  await step(0.2); await shot('graffiti');
  await cam(null);

  // ---- a SURF SHOP sells boards ----
  await ev(() => { const cb = window.__cb, s = cb.Shops.list.filter(q => q.name === 'SURF SHOP').sort((a, b) => Math.hypot(a.door.x - 600, a.door.z - 300) - Math.hypot(b.door.x - 600, b.door.z - 300))[0]; window.__ss = s; if (s) cb.Player.place(s.inn.x, s.inn.z, s.face); });
  await step(1.5);
  const d = await ev(() => {
    const cb = window.__cb, s = window.__ss, I = cb.Interiors, rec = s && I.built.get(s.id), sp = rec && rec.spots.find(q => /Skateboards/.test(typeof q.text === 'function' ? q.text() : q.text));
    if (!sp) return { shop: !!s, inside: !!I.inside, rec: !!rec, spots: rec ? rec.spots.map(q => typeof q.text === 'function' ? q.text() : q.text) : null };
    const c0 = cb.Save.d.cash; sp.fn(sp, s);
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'sk:street'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    return { items: items.map(i => i.name + ' ' + i.price), paid: c0 - cb.Save.d.cash, board: cb.Save.d.skate.board, owned: cb.Save.d.skate.owned };
  });
  ok('a SURF SHOP\'s wall of decks: buy the Bay Street deck ($90), and it\'s the board in your stuff', d.paid === 90 && d.board === 'street' && d.owned.street && d.owned.park && (d.items || []).length >= 3, d);

  // ---- riding a street: Z drops it, W pushes; quicker than running, slower than a bike ----
  await ev(() => { const cb = window.__cb; cb.Player.place(1684, 320, Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 + Math.PI; cb.CameraRig.pitch = 0.2; });
  await step(0.5);
  await step(0.1, ['KeyZ']);
  const e0 = await me();
  await step(8, ['KeyW']);
  const e = await me();
  const top = await ev(() => { const cb = window.__cb; return { bmx: +cb.VTYPES.bmx.top.toFixed(2), road: +cb.VTYPES.roadbike.top.toFixed(2), board: cb.SK_BOARDS.street.top, run: 5.4, pushes: cb.Skate.me ? cb.Skate.me.push : null }; });
  ok('Z drops the board and you\'re riding; W pushes you up to a cruise quicker than a run but slower than a bike', e0.st === 'skate' && !e0.has && e.st === 'skate' && e.v > top.run + 0.4 && e.v < top.bmx && e.x > 1720, { e0, e, top });
  await camFollow(-1.2, 1.0, 3.2);
  await step(0.35, ['KeyW']); await shot('street');
  // (stood on the deck: both ankles just over the board, the feet across it)
  const feet = await ev(() => { const cb = window.__cb, P = cb.Player, J = P.rig.pts, b = cb.Skate.myBoard.position, out = []; for (const j of [13, 14]) out.push(+Math.hypot(J[j * 3] - b.x, J[j * 3 + 2] - b.z).toFixed(2), +(J[j * 3 + 1] - b.y).toFixed(2)); return { out, push: +cb.Skate.me.push.toFixed(2) }; });
  console.log('feet', JSON.stringify(feet));
  await step(0.3, ['KeyW']); await shot('push');
  await step(1.4);
  const ft = await ev(() => { const cb = window.__cb, P = cb.Player, J = P.rig.pts, b = cb.Skate.myBoard.position, out = []; for (const j of [13, 14]) out.push(+Math.hypot(J[j * 3] - b.x, J[j * 3 + 2] - b.z).toFixed(2), +(J[j * 3 + 1] - b.y).toFixed(2)); return out; });
  ok('rolling: you stand side-on on the deck, both feet on it, a foot down to push', ft[0] < 0.4 && ft[2] < 0.4 && Math.abs(ft[1] - 0.075) < 0.08 && Math.abs(ft[3] - 0.075) < 0.08, { coast: ft, pushing: feet });
  // Shift: a manual, nose up, rolling on the back wheels
  await step(1.3, ['ShiftLeft']);
  const mn = await ev(() => { const cb = window.__cb, M = cb.Skate.me; return M ? { man: +M.man.toFixed(2), nose: +M.manual.toFixed(2), v: +M.v.toFixed(2) } : null; });
  await shot('manual');
  await step(0.1);
  const mn2 = await me();
  ok('Shift holds a manual: up on the back wheels, and it goes in the line when you come down off it', mn && mn.man > 1 && mn.nose > 0.8 && mn2.line && mn2.line.tricks.includes('Manual'), { mn, line: mn2.line });
  await cam(null);
  const f0 = await me();
  await step(0.8, ['KeyW', 'KeyD']);
  const f = await ev(() => { const cb = window.__cb, M = cb.Skate.me; return M ? { h: +M.h.toFixed(2), lean: +M.lean.toFixed(2), pitch: +M.pose.bodyPitch.toFixed(2) } : { bail: cb.Skate.lastBail }; });
  ok('D carves right: the heading comes round and you lean into it, toes first', f.h < f0.h - 0.3 && f.lean > 0.15 && f.pitch > 0.1, { f0: f0.h, f });
  await step(0.1, ['KeyF']);
  const g = await me();
  ok('F picks the board up: on foot again, the board back in your stuff', g.st === 'foot' && g.has, g);

  // ---- an ollie over the curb onto the Central Green: the grass slows you right down ----
  await ev(() => { const cb = window.__cb, K = cb.Skate; cb.Player.place(400, 320.5, 0); K.start(400, 320.5, 0, 4.4); K.S().has = false; cb.CameraRig.yaw = Math.PI; });
  await step(0.05);
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = () => { const C = cb.camera, M = cb.Skate.me || cb.Player; C.position.set(M.x + 4.2, 0.9, 324.8); C.lookAt(M.x, 0.5, 325.5); }; });
  for (let k = 0; k < 40; k++) { const z = await ev(() => window.__cb.Skate.me.z); if (z > 325.0) break; await step(1 / 30); }
  await step(0.05, ['Space']);
  await step(0.12, ['KeyQ']);
  await step(0.06); await shot('ollie');
  const h1 = await me();
  let h2 = null; for (let k = 0; k < 30; k++) { await step(1 / 15); h2 = await me(); if (!h2.air) break; }
  await step(0.4);
  const h3 = await me();
  await cam(null);
  ok('an ollie clears the curb: up over it, a kickflip on the way, and down on the other side rolling', h1.air && h1.y > 0.3 && h2 && !h2.air && h2.st === 'skate' && h2.z > 327.2 && h2.y > 0.12 && (h2.line || h3.line || { tricks: [] }).tricks.includes('Kickflip'), { h1, h2, h3 });
  await step(1.2);
  const h4 = await me();
  ok('on the grass the wheels bog down: from a run to a crawl in a second or two, and pushing won\'t get you going', h4.st === 'skate' && h4.v < 1.8 && h3.v > h4.v, { h3, h4 });
  await step(2.5, ['KeyW']);
  const h5 = await me();
  ok('...pushing on the grass gets you no faster than a walk', h5.v < 1.75, h5);
  await ev(() => { window.__cb.Skate.pickUp(); });

  // ---- onto the sand: stopped dead (and thrown, going fast) ----
  const sandAt = await ev(() => { const cb = window.__cb; for (let x = 300; x < 700; x += 3) { const z = 998; if (cb.pointFree(x, z, 1.5) && cb.pointFree(x, z + 2, 1.5) && cb.surfaceAt(x, z) === cb.SURF.sand) return [x, z]; } return [400, 998]; });
  await ev(([x, z]) => { const cb = window.__cb, K = cb.Skate; cb.Player.place(x, z, 0); K.start(x, z, 0, 3.0); K.S().has = false; }, sandAt);
  await step(0.6);
  const i1 = await me();
  ok('ridden onto the sand: the wheels dig in and the board stops dead (within a metre)', i1.st === 'skate' && i1.v < 0.05 && i1.z - sandAt[1] < 1.0, { i1, sandAt });
  await ev(([x, z]) => { const cb = window.__cb, K = cb.Skate; K.pickUp(); cb.Player.place(x + 4, z, 0); K.start(x + 4, z, 0, 5.5); K.S().has = false; }, sandAt);
  await step(0.3);
  const i2 = await me();
  ok('...and fast onto it, it throws you', i2.st === 'fly' || i2.st === 'down', i2);
  await step(3);
  await ev(() => { const cb = window.__cb; if (cb.Skate.loose) { cb.Skate.loose = null; cb.Skate.myBoard.visible = false; } cb.Skate.S().has = true; cb.Player.place(1800, 320, Math.PI / 2); cb.Player.health = 100; });

  // ---- a line on the street, then a crooked landing: you bail and the line's gone ----
  await step(0.3);
  await ev(() => { const cb = window.__cb, K = cb.Skate; K.start(1800, 320, Math.PI / 2, 5.2); K.S().has = false; cb.CameraRig.yaw = Math.PI / 2 + Math.PI; });
  await step(0.3);
  await step(0.05, ['Space']); await step(0.1, ['KeyQ']);
  for (let k = 0; k < 30; k++) { await step(1 / 15); const r = await me(); if (!r.air) break; }
  const j1 = await me();
  await step(0.3);
  await step(0.05, ['Space']); await step(0.25, ['KeyR']);
  const j2 = await me();
  for (let k = 0; k < 30; k++) { await step(1 / 15); const r = await me(); if (!r.air) break; }
  const j3 = await me();
  await step(0.3);
  await step(0.05, ['Space']);
  await step(0.22, ['KeyA']);
  for (let k = 0; k < 30; k++) { await step(1 / 15); const r = await me(); if (r.st !== 'skate' || !r.air) break; }
  const j4 = await me();
  const jb = await ev(() => { const K = window.__cb.Skate; return { bail: K.lastBail, ragdoll: window.__cb.Player.rag }; });
  ok('tricks one after another chain into a line: ollie, kickflip, ollie, shove-it, the points times the count', j1.line && j1.line.tricks.join() === 'Ollie,Kickflip' && j3.line && j3.line.n === 4 && j3.line.tricks.includes('Pop Shove-it') && j3.line.sum >= 700, { j1: j1.line, j2: j2.air, j3: j3.line });
  ok('spun crooked in the air: you land sideways on the board and bail (the ragdoll), and the line\'s lost', (j4.st === 'fly' || j4.st === 'down') && jb.ragdoll && jb.bail && /crooked/.test(jb.bail.why) && jb.bail.lost >= 2800 && !j4.line, { j4, jb });
  await camFollow(2.5, 1.5, 3.0); await step(0.2); await shot('bail'); await cam(null);
  // up again, and the board where it ended up
  for (let k = 0; k < 12; k++) { await step(0.5); const r = await me(); if (r.st === 'foot') break; }
  const k1 = await ev(() => { const cb = window.__cb, K = cb.Skate, L = K.loose, P = cb.Player; if (!L) return { loose: false }; P.place(L.x + 0.8, L.z, 0); const key = k => '[' + k + ']'; const pr = K.promptE(key); const blip = cb.Missions.blips().some(b => b.name === 'Your board'); const did = K.interact(); return { loose: true, pr, blip, did, has: K.has(), st: P.state }; });
  ok('back on your feet: the board\'s where it rolled to (on the map), and E picks it back up', k1.loose && /Pick up your board/.test(k1.pr || '') && k1.blip && k1.did && k1.has, k1);

  // ---- at the park: kickflip into a 50-50 on the ledge, sparks, and the line wins a challenge ----
  const cash0 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => { const cb = window.__cb, K = cb.Skate, s = K.site, [x, z] = K.toW(16.5, -8.76), h = Math.atan2(-s.ex, -s.ez); cb.Player.place(x, z, h); K.start(x, z, h, 5.3); K.S().has = false; cb.CameraRig.yaw = h + Math.PI; window.__gx = 0; });
  await step(0.05);
  for (let k = 0; k < 40; k++) { const u = await ev(() => { const K = window.__cb.Skate; return K.toL(K.me.x, K.me.z)[0]; }); if (u < 14.3) break; await step(1 / 30); }
  await step(0.05, ['Space']); await step(0.1, ['KeyQ']);
  let l1 = null; for (let k = 0; k < 20; k++) { await step(1 / 30); l1 = await me(); if (l1.grind || !l1.air) break; }
  await camFollow(-1.4, 1.1, 2.6);
  await step(0.4); await shot('grind');
  await step(0.15); await shot('grind2');
  const l2 = await me();
  await cam(null);
  for (let k = 0; k < 40; k++) { await step(0.25); const r = await me(); if (!r.grind && !r.air && !r.line) break; }
  const l3 = await ev(() => { const cb = window.__cb, K = cb.Skate; return { last: K.lastLine, won: cb.Save.d.skate.won, best: cb.Save.d.skate.best, big: window.__bigs.slice(-1)[0], st: cb.Player.state }; });
  const cash1 = await ev(() => window.__cb.Save.d.cash);
  ok('ollie, kickflip, and onto the ledge in a 50-50: it slides along it, sparks flying', l1 && l1.grind === '50-50 Grind' && l2.grind && l2.line && l2.line.tricks.includes('Kickflip'), { l1, l2 });
  ok('the line lands (ollie + kickflip + grind, times three) and the challenge board pays: the 1,000-point line, cash', l3.last && l3.last.inPark && l3.last.tricks.includes('50-50 Grind') && l3.last.score >= 1000 && l3.won.l1 && cash1 - cash0 >= 100 && /Challenge/.test(l3.big || ''), { l3, paid: cash1 - cash0 });

  // ---- up the quarter pipe: straight up off the coping, round in the air, back down it ----
  await ev(() => { const cb = window.__cb, K = cb.Skate, s = K.site; K.pickUp(); const [x, z] = K.toW(9, 4.4), h = Math.atan2(s.ex, s.ez); cb.Player.place(x, z, h); K.start(x, z, h, 6.4); K.S().has = false; cb.CameraRig.yaw = h + Math.PI; window.__l0 = K.landed || 0; });
  let m1 = null, mx = 0; for (let k = 0; k < 40; k++) { await step(0.1); m1 = await me(); mx = Math.max(mx, m1.y); if (m1.st !== 'skate') break; const back = await ev(() => { const K = window.__cb.Skate; return (K.landed || 0) > window.__l0 && !K.me.air; }); if (back) break; }
  await step(0.7);
  const m2 = await ev(() => { const cb = window.__cb, K = cb.Skate; return { landed: (K.landed || 0) - window.__l0, st: cb.Player.state, h: K.me && +K.me.h.toFixed(2), v: K.me && +K.me.v.toFixed(2), u: K.me && +K.toL(K.me.x, K.me.z)[0].toFixed(2), line: K.line && K.line.tricks, bail: K.lastBail && K.lastBail.why, y0: K.site.y0 }; });
  ok('up the quarter pipe and over the coping: an air, round, and back down it riding', m2.st === 'skate' && m2.landed >= 1 && mx - m2.y0 > 1.5 && m2.u < 19.6 && m2.v > 1 && (m2.line || []).includes('Air'), { m2, top: +(mx - m2.y0).toFixed(2) });

  // ---- running into someone: you both go down ----
  await ev(() => { const cb = window.__cb, K = cb.Skate; K.pickUp(); cb.Player.place(1900, 320, Math.PI / 2); const p = cb.Peds.spawnAt(1906, 320, { state: 'stand', h: -Math.PI / 2, force: true }); p.timer = 1e9; window.__ped = p; K.start(1900, 320, Math.PI / 2, 5.5); K.S().has = false; });
  await step(1.5);
  const n1 = await ev(() => { const cb = window.__cb, p = window.__ped; return { ped: p.rag || p.state === 'fly' || p.state === 'down' || p.state === 'getup', me: cb.Player.state, bail: cb.Skate.lastBail && cb.Skate.lastBail.why }; });
  ok('run into somebody on the sidewalk and you both go down', n1.ped && (n1.me === 'fly' || n1.me === 'down' || n1.me === 'getup') && /somebody/.test(n1.bail || ''), n1);
  await step(3);
  // the board's in your stuff again from far off
  await ev(() => { const cb = window.__cb; cb.Player.place(2100, 320, 0); });
  await step(0.3);
  const o1 = await ev(() => { const K = window.__cb.Skate; return { has: K.has(), loose: !!K.loose }; });
  ok('walk off and leave the board, and it\'s back in your stuff', o1.has && !o1.loose, o1);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
