// ---------------- V66: the Bay Loop, the freeway round the new half (02w_bayloop.js, 08b_freeway.js) ----------------
// node test/play.mjs freeway   (on this map: CB_EXCLUSIVE=1 /home/claude/bin/cbrun <dir> freeway)
// The player's car is driven by the freeway's own driver (an autopilot the test puts on it), so the camera follows real
// driving: the whole loop; off and on at each interchange; then the AI traffic on its own, a police chase up onto the
// deck and back off it, the GPS's route, and the map.
export async function freeway({ ev, shot }) {
  let pass = 0, n = 0;
  const ok = (name, cond, d) => { n++; if (cond) pass++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(d)}`); };
  // ---------- the page's side ----------
  await ev(() => {
    const cb = window.__cb, H = window.__cbHwy, BL = H.BayLoop;
    if (cb.Missions.active && cb.Missions.cleanup) cb.Missions.cleanup(cb.Missions.active);
    // (and Dee's opening job kept from calling again partway through: it restarts itself 3 s after it's dropped)
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Missions.active = null; cb.Police.reset(); cb.Time.hour = 12; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    // the autopilot: the freeway's driver, on an ai of the test's, run just before the cars move each frame
    const upd = cb.Vehicles.update;
    cb.Vehicles.update = function (dt) { const v = cb.Player.vehicle, a = window.__pilot; if (v && a) H.Freeway.drive(v, a, dt); return upd.call(this, dt); };
    // (no tips, lines or toasts over the pictures)
    cb.Save.d.settings.tips = false;
    const W = window.__fw = {
      quiet() { const U = cb.HUD; U.hintT = 0; U.el.hint.hidden = true; U.subQueue.length = 0; U.subT = 0; U.el.sub.hidden = true; U.el.toasts.innerHTML = ''; U.bigT = 0; U.el.big.hidden = true; },
      clearNear(x, z, r) { for (const o of [...cb.Vehicles.list]) if (!o.isPlayer && !o.missionCar && Math.hypot(o.x - x, o.z - z) < r) o.remove(); },
      // an AI car on the freeway: lane k of c at its point i (exit: whether it takes the next exit on its way)
      aiOn(c, k, i, exit) {
        const L = BL.lanes[c][k].pts, p = L[i], q = L[(i + 1) % L.length], h = Math.atan2(q.x - p.x, q.z - p.z);
        const v = cb.Vehicles.spawn('sedan', p.x, p.z, h, { y: p.y }), sp = 20;
        v.vx = Math.sin(h) * sp; v.vz = Math.cos(h) * sp; v.missionCar = true; v.traffic = true;
        const e0 = H.FREEWAY.exitP; H.FREEWAY.exitP = exit ? 1 : 0; H.Freeway.start(v, c, k, (i + 1) % L.length); H.FREEWAY.exitP = e0;
        return v;
      },
      // the player in a car of this type at (x, z) heading h, at height y (on the deck) or the ground, moving at u
      car(type, x, z, h, y, u) {
        const P = cb.Player;
        if (P.vehicle) { const o = P.vehicle; cb.Game.exitVehicle(true); o.remove(); }
        window.__pilot = null;
        W.clearNear(x, z, 45);
        P.place(x, z, h);
        const v = cb.Vehicles.spawn(type, x, z, h, y > 1 ? { y } : {});
        v.missionCar = true;
        cb.Game.enterVehicle(v); v.health = 1000; v.vx = Math.sin(h) * u; v.vz = Math.cos(h) * u;
        // (what it bumps into, for the log: where, how hard, and what)
        W.hits = [];
        const oi = v.onImpact;
        v.onImpact = function (imp, px, pz, other, nx, nz) {
          if (imp > 4 && W.hits.length < 8) W.hits.push({ imp: +imp.toFixed(1), x: +px.toFixed(1), z: +pz.toFixed(1), y: +v.y.toFixed(1), kmh: Math.round(v.speed * 3.6), seg: window.__pilot ? window.__pilot.seg : null, what: other ? (other.policeUnit ? 'police' : other.ai ? 'ai:' + other.ai.mode : 'car') : 'static' });
          return oi.call(this, imp, px, pz, other, nx, nz);
        };
        let g = 1; for (; g < v.t.gears.length; g++) { const rpm = u / v.t.wr * 60 / (Math.PI * 2) * v.t.gears[g - 1] * v.t.final; if (rpm < v.t.redline * 0.82) break; }
        v.gear = g; cb.CameraRig.yaw = h + Math.PI; cb.CameraRig.pitch = 0.2;
        return v;
      },
      pilot(o) { window.__pilot = Object.assign({ mode: 'hwy', pilot: true, k: 0, mi: 0, path: [], seg: 0, cruise: 30, stuck: 0, rev: 0, honk: 0, panic: 0, off: 0, tx: 0, tz: 0, end: null }, o); H.Freeway.extend(window.__pilot); return window.__pilot; },
      // the player on lane k of c, at its point i, the autopilot along it
      onLane(type, c, k, i, u, cruise) {
        const L = BL.lanes[c][k].pts, p = L[i], q = L[(i + 1) % L.length];
        W.car(type, p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z), p.y, u);
        return W.pilot({ c, k, mi: (i + 1) % L.length, cruise });
      },
      // frames (dt each) until cond, with a summary of the player's car
      run(frames, dt, cond) {
        const v = cb.Player.vehicle, S = W.sum || (W.sum = {});
        const c = cond ? new Function('cb', 'H', 'v', 'a', 'return ' + cond) : null;
        let i = 0;
        for (; i < frames; i++) {
          if (c && c(cb, H, v, window.__pilot)) break;
          cb.Game.frame(dt);
          const g0 = cb.groundHeight(v.x, v.z), dk = H.deckAt(v.x, v.z, v.y);
          S.frames = (S.frames || 0) + 1; S.t = (S.t || 0) + dt;
          if (!v.onGround) S.air = (S.air || 0) + 1;
          S.minHp = Math.min(S.minHp ?? 1e9, v.health);
          S.maxV = Math.max(S.maxV || 0, v.speed);
          S.errY = Math.max(S.errY || 0, Math.abs(v.y - Math.max(g0, dk)));
          if (S.wantDeck) { if (!v.onDeck) S.offDeck = (S.offDeck || 0) + 1; S.minY = Math.min(S.minY ?? 99, v.y); S.maxY = Math.max(S.maxY || 0, v.y); }
          const q = BL.nearest(v.x, v.z);
          if (S.lastS !== undefined) { let ds = q.s - S.lastS; if (ds < -BL.L / 2) ds += BL.L; if (ds > BL.L / 2) ds -= BL.L; S.prog = (S.prog || 0) + ds; }
          S.lastS = q.s;
          if (S.wantN !== undefined && v.onDeck && BL.locate(v.x, v.z, v.y) && BL.locate(v.x, v.z, v.y).c) S.latErr = Math.max(S.latErr || 0, Math.abs(q.n - S.wantN));
        }
        return { i, x: +v.x.toFixed(1), y: +v.y.toFixed(3), z: +v.z.toFixed(1), kmh: +(v.speed * 3.6).toFixed(0), hp: v.health | 0, onDeck: v.onDeck, seg: window.__pilot ? window.__pilot.seg : null, len: window.__pilot ? window.__pilot.path.length : null };
      },
      look(pos, at) { const C = cb.camera; cb._camUpd = cb._camUpd || cb.CameraRig.update; cb.CameraRig.update = () => {}; C.position.set(pos[0], pos[1], pos[2]); C.lookAt(at[0], at[1], at[2]); C.updateMatrixWorld(); },
      unlook() { if (cb._camUpd) cb.CameraRig.update = cb._camUpd; },
    };
    void W;
  });
  const snap = async name => { await ev(() => window.__fw.quiet()); await shot(name); };
  const look = async (name, pos, at) => { await ev(([p, a]) => { const W = window.__fw; W.look(p, a); window.__cb.Game.frame(1 / 30); W.look(p, a); W.quiet(); }, [pos, at]); await shot(name); await ev(() => window.__fw.unlook()); };
  const info = await ev(() => { const H = window.__cbHwy, BL = H.BayLoop; return { L: +BL.L.toFixed(1), ics: BL.ics.map(ic => ({ num: ic.num, leg: ic.leg.id, k: ic.k, name: ic.name, J: [Math.round(ic.J.x), Math.round(ic.J.z)] })), ramps: BL.ramps.length, pieces: H.Decks.pieces.length, piers: H.Decks.piers.length }; });
  console.log('LOOP', JSON.stringify(info));
  ok('the Bay Loop is built: 6.65 km round, four interchanges with four ramps each', Math.abs(info.L - 6647.3) < 1 && info.ics.length === 4 && info.ramps === 16, info);

  // ===== 1. the look =====
  await ev(() => { const cb = window.__cb; cb.Player.place(2000, 40, 0); });
  await look('interchange-north-from-the-air', [2110, 70, 140], [1990, 4, 5]);
  await look('interchange-south-from-the-air', [1820, 60, 2030], [1930, 4, 1910]);
  await look('corner-from-the-air', [2960, 70, -80], [2850, 6, 30]);
  await look('under-the-deck-by-the-bay', [1466, 2.2, 1010], [1442, 6.5, 950]);

  // ===== 2. the whole loop, at speed, in the left lane =====
  await ev(() => { const W = window.__fw, i = window.__cbHwy.BayLoop.laneIdx('cw', 1, 60); W.onLane('sports', 'cw', 1, i, 24, 31); W.sum = { wantDeck: true, wantN: 2.55 }; });
  const legs = [];
  for (let k = 0; k < 18; k++) {
    const r = await ev(() => window.__fw.run(450, 1 / 20, 'window.__fw.sum.prog > H.BayLoop.L + 40'));
    legs.push(r);
    if (k === 1) await snap('loop-north-side');
    if (k === 4) await snap('loop-east-side');
    if (r.i < 450) break;
  }
  const L1 = await ev(() => window.__fw.sum);
  console.log('LOOP RUN', JSON.stringify({ sum: L1, end: legs[legs.length - 1] }));
  ok('a car driven all the way round the loop (6.65 km) stays on the deck: never off it, never in the air', L1.prog > info.L && !L1.offDeck && !L1.air && L1.minY > 8.95 && L1.maxY < 9.05, { prog: Math.round(L1.prog), offDeck: L1.offDeck || 0, air: L1.air || 0, y: [L1.minY, L1.maxY] });
  ok('round the loop in its lane, without a scratch, at over 100 km/h on the straights', (L1.latErr || 0) < 1.2 && L1.minHp >= 995 && L1.maxV * 3.6 > 100, { latErr: +(L1.latErr || 0).toFixed(2), minHp: L1.minHp, maxKmh: Math.round(L1.maxV * 3.6), minutes: +(L1.t / 60).toFixed(1) });

  // ===== 3. off and on at each interchange: one side's exit, the other side's entrance =====
  // (the street traffic kept away from the interchange while it's driven: the ramps and their turns are what's tested
  // here; the traffic's own driving through the crossings is section 4's)
  await ev(() => { const cb = window.__cb; window.__tgt = cb.Traffic.target; cb.Traffic.target = () => 0; });
  const sides = [];
  for (let k = 0; k < 4; k++) {
    const cOff = k % 2 ? 'ccw' : 'cw', cOn = k % 2 ? 'cw' : 'ccw';
    // off: from 120 m before the exit, in the right lane, the autopilot takes it (every exit taken while it runs)
    await ev(([k, c]) => { const H = window.__cbHwy, BL = H.BayLoop, ic = BL.ics[k], rp = ic.ramps[c + 'Off'], L = BL.lanes[c][0].pts; H.FREEWAY.exitP = 1; window.__fw.clearNear(ic.J.x, ic.J.z, 300); window.__fw.onLane('sedan', c, 0, (rp.mainIdx - 24 + L.length) % L.length, 18, 24); window.__fw.sum = {}; window.__want = rp; }, [k, cOff]);
    let r = await ev(() => window.__fw.run(900, 1 / 20, 'a.end && a.seg > a.path.length - 30'));
    if (k === 0 || k === 2) await snap(`off-ramp-${k + 1}`);
    r = await ev(() => window.__fw.run(400, 1 / 20, 'a.end && a.seg >= a.path.length - 3 && v.speed < 1'));
    const off = await ev(() => { const a = window.__pilot, S = window.__fw.sum, v = window.__cb.Player.vehicle, e = a.path[a.path.length - 1]; return { took: a.end === window.__want, toEnd: +Math.hypot(v.x - e.x, v.z - e.z).toFixed(1), y: +v.y.toFixed(2), air: S.air || 0, minHp: +S.minHp.toFixed(1), errY: +S.errY.toFixed(3), secs: +S.t.toFixed(1), hits: window.__fw.hits }; });
    // on: from the cross street, up the other side's on-ramp and onto the freeway (no exits now), until 2 s along it
    await ev(([k, c]) => { const H = window.__cbHwy, BL = H.BayLoop, ic = BL.ics[k], rp = ic.ramps[c + 'On'], p = rp.path[0], q = rp.path[1]; H.FREEWAY.exitP = 0; window.__fw.clearNear(ic.J.x, ic.J.z, 300); window.__fw.car('sedan', p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z), 0, 8); window.__fw.pilot({ c, k: 0, path: rp.path.slice(), mi: (rp.mainIdx + 1) % BL.lanes[c][0].pts.length, cruise: 26 }); window.__fw.sum = {}; }, [k, cOn]);
    r = await ev(() => window.__fw.run(1100, 1 / 20, '(a.__m = ((H.BayLoop.locate(v.x, v.z, v.y) || {}).c ? (a.__m || 0) + 1 : 0)) > 40'));
    if (k === 1 || k === 3) await snap(`on-the-freeway-from-ramp-${k + 1}`);
    const on = await ev(() => { const S = window.__fw.sum, v = window.__cb.Player.vehicle, L = window.__cbHwy.BayLoop.locate(v.x, v.z, v.y); return { y: +v.y.toFixed(2), onDeck: v.onDeck, onMain: !!(L && L.c), air: S.air || 0, minHp: +S.minHp.toFixed(1), errY: +S.errY.toFixed(3), secs: +S.t.toFixed(1), hits: window.__fw.hits }; });
    sides.push({ ic: k + 1, off: Object.assign({ c: cOff }, off), on: Object.assign({ c: cOn }, on), last: r });
  }
  await ev(() => { const cb = window.__cb; window.__cbHwy.FREEWAY.exitP = 0.25; cb.Traffic.target = window.__tgt; });
  console.log('INTERCHANGES', JSON.stringify(sides));
  ok('off at each interchange: down the exit ramp to the cross street, wheels on the road all the way, not a scratch', sides.every(s => s.off.took && s.off.toEnd < 6 && s.off.y < 0.3 && !s.off.air && s.off.minHp >= 995 && s.off.errY < 0.02), sides.map(s => s.off));
  ok('on at each interchange: from the cross street up the on-ramp and onto the freeway, the same', sides.every(s => s.on.onDeck && s.on.onMain && Math.abs(s.on.y - 9) < 0.05 && !s.on.air && s.on.minHp >= 995 && s.on.errY < 0.02 && s.on.secs < 50), sides.map(s => s.on));

  // ===== 4. the AI traffic on the freeway and its ramps, left to itself, watched from above interchange 1 =====
  // (the camera held on the interchange the whole time: the traffic out of view far off is let go, as in the game)
  await ev(() => {
    const cb = window.__cb, H = window.__cbHwy, BL = H.BayLoop, P = cb.Player, W = window.__fw;
    if (P.vehicle) { const o = P.vehicle; cb.Game.exitVehicle(true); o.remove(); }
    window.__pilot = null;
    P.place(1991, 40, 0);
    W.look([2040, 30, 90], [1960, 4, 10]);
    // (more ramp traffic than usual, to see more of it)
    H.FREEWAY.exitP = 0.5; H.FREEWAY.enterP = 0.7;
    for (let k = 0; k < 40; k++) H.Freeway.trySpawn();
    // and three cars on each side that will take interchange 1's exit, 30 to 110 m before it
    const ic = BL.ics[0], ex = [];
    for (const c of ['cw', 'ccw']) { const rp = ic.ramps[c + 'Off'], n = BL.lanes[c][0].pts.length; for (const back of [6, 14, 22]) ex.push({ v: W.aiOn(c, 0, (rp.mainIdx - back + n) % n, true), c, at: null, moved: 0 }); }
    window.__ex = ex;
    window.__ai = { seen: {}, falls: [], stuck: {}, exits: 0, entries: 0, maxStuck: 0 };
  });
  for (let k = 0; k < 5; k++) {
    await ev(() => {
      const cb = window.__cb, H = window.__cbHwy, A = window.__ai;
      for (let f = 0; f < 300; f++) {
        if (f % 20 === 0) H.Freeway.trySpawn();
        cb.Game.frame(1 / 20);
        for (const v of cb.Vehicles.list) {
          if (v.isPlayer || v.dead || v.removed) continue;
          const m = v.ai && v.ai.mode, r = A.seen[v.id] || (A.seen[v.id] = { first: m, last: m, hwy: false, lastY: v.y, stuck: 0 });
          if (m === 'hwy') r.hwy = true;
          if (r.last === 'hwy' && m === 'traffic') A.exits++;
          if (r.last === 'traffic' && m === 'hwy') A.entries++;
          // a fall: an AI car dropping more than a couple of metres in a frame, or in the air up there
          if (m === 'hwy' && (r.lastY - v.y > 1.5 || (!v.onGround && v.y > 1))) A.falls.push([v.id, +v.x.toFixed(0), +v.z.toFixed(0), +r.lastY.toFixed(1), +v.y.toFixed(1)]);
          // stuck: on the freeway, still, with nothing in its way
          if (m === 'hwy' && v.speed < 0.5 && !(v.ai.lastTarget < 1)) r.stuck += 1 / 20; else r.stuck = 0;
          A.maxStuck = Math.max(A.maxStuck, r.stuck);
          r.last = m; r.lastY = v.y;
        }
        // the cars sent off at the exit: when they're handed to the streets' driving, and how far they go on from there
        for (const e of window.__ex) {
          const v = e.v; if (v.removed || v.dead) continue;
          if (!e.at && v.ai && v.ai.mode === 'traffic') e.at = { x: v.x, z: v.z, y: v.y };
          if (e.at) e.moved = Math.max(e.moved, Math.hypot(v.x - e.at.x, v.z - e.at.z));
        }
      }
    });
    if (k === 1) await snap('traffic-at-interchange-1');
    if (k === 3) await look('traffic-on-the-deck', [2260, 16, 26], [2120, 9, -2]);
    if (k === 3) await ev(() => window.__fw.look([2040, 30, 90], [1960, 4, 10]));
  }
  const A = await ev(() => { const A = window.__ai, cb = window.__cb; return { cars: Object.values(A.seen).filter(r => r.hwy).length, exits: A.exits, entries: A.entries, falls: A.falls.slice(0, 5), nFalls: A.falls.length, maxStuck: +A.maxStuck.toFixed(1), nowOn: cb.Vehicles.list.filter(v => v.ai && v.ai.mode === 'hwy').length }; });
  const EX = await ev(() => window.__ex.map(e => ({ c: e.c, handed: !!e.at, atY: e.at ? +e.at.y.toFixed(2) : null, moved: Math.round(e.moved), mode: e.v.ai && e.v.ai.mode, gone: !!e.v.removed })));
  await ev(() => { const cb = window.__cb, H = window.__cbHwy; H.FREEWAY.exitP = 0.25; H.FREEWAY.enterP = 0.3; for (const e of window.__ex) if (!e.v.removed) e.v.remove(); window.__fw.unlook(); });
  console.log('EXITS', JSON.stringify(EX));
  ok('AI cars on the freeway: plenty about, none falling off or through it', A.cars >= 8 && A.nFalls === 0, A);
  ok('AI cars take an exit, down to the street, and drive on along it as street traffic', EX.filter(e => e.handed && e.atY < 0.3 && e.moved > 25 && e.mode !== 'hwy').length >= 5, EX);
  ok('street cars come up the on-ramps by themselves', A.entries >= 1, { entries: A.entries, exitsSeen: A.exits });
  ok('and none of them jams (still for 8 s with nothing in front of it)', A.maxStuck < 8, { maxStuck: A.maxStuck });

  // ===== 5. a police chase: after you up the on-ramp at interchange 3 onto the deck; then after you down the exit at 2 =====
  // (one unit, at one star, so it follows rather than boxes you in; the arrest meter kept at zero, and the police kept
  // knowing where you are: what they can see from the street over a ramp's parapet isn't what's tested, how they follow is)
  // the chase's page side: setting it up (you on lane/ramp points, the cop `back` metres behind you along the same
  // points or the street before them), and running it
  await ev(() => {
    const cb = window.__cb, H = window.__cbHwy, W = window.__fw;
    W.chase = {
      start(pts, i0, back, u0) {
        cb.Police.reset();
        window.__wu = window.__wu || cb.Police.wantUnits; cb.Police.wantUnits = () => 1;
        window.__tgt = window.__tgt || cb.Traffic.target; cb.Traffic.target = () => 8;
        const a0 = pts[i0], a1 = pts[i0 + 1];
        W.clearNear(a0.x, a0.z, 200);
        W.car('sedan', a0.x, a0.z, Math.atan2(a1.x - a0.x, a1.z - a0.z), a0.y, u0);
        let d = 0, j = i0;
        while (j > 0 && d < back) { d += Math.hypot(pts[j].x - pts[j - 1].x, pts[j].z - pts[j - 1].z); j--; }
        const c0 = pts[j], c1 = pts[j + 1], hc = Math.atan2(c1.x - c0.x, c1.z - c0.z), more = Math.max(0, back - d);
        const u = cb.Vehicles.spawn('police', c0.x - Math.sin(hc) * more, c0.z - Math.cos(hc) * more, hc, c0.y > 0.5 ? { y: c0.y } : {});
        u.vx = Math.sin(hc) * u0; u.vz = Math.cos(hc) * u0;
        cb.Police.makePursuit(u); u.missionCar = true;
        if (window.__cop && !window.__cop.removed) window.__cop.remove();
        window.__cop = u;
        cb.Police.setHeat(1);
        window.__ch = { copUp: 0, both: 0, copDown: 0, falls: 0, lastY: u.y, playerUp: 0, phase: 0, maxD: 0, after: 0, onMain: 0 };
      },
      run(n) {
        const v = cb.Player.vehicle, u = window.__cop, C = window.__ch, a = window.__pilot, P = cb.Police;
        for (let f = 0; f < n; f++) {
          if (a && a.end && a.seg >= a.path.length - 3) C.phase = 2;
          P.arrest = 0; P.seen = true; P.grace = 1.5; P.unseenT = 0; P.lastKnown.x = v.x; P.lastKnown.z = v.z;
          cb.Game.frame(1 / 20);
          if (u.removed || u.dead) break;
          const d = Math.hypot(u.x - v.x, u.z - v.z), L = H.BayLoop.locate(v.x, v.z, v.y);
          if (L && L.c) C.onMain++;
          if (v.onDeck && v.y > 8.5) C.playerUp++;
          if (u.onDeck && u.y > 8.5) C.copUp++;
          if (u.y > 8.5 && v.y > 8.5) { C.both++; C.maxD = Math.max(C.maxD, d); }
          if (C.copUp && u.y < 0.5) C.copDown++;
          if (C.lastY - u.y > 1.5) C.falls++;
          C.lastY = u.y;
          if (C.phase === 2) C.after++;
          // (the first time you're held up, what holds you: for the log)
          if (!C.stall && a && C.t0 === undefined) C.t0 = 0;
          C.t0 = (C.t0 || 0) + 1;
          if (!C.stall && C.t0 > 40 && v.speed < 0.5 && C.phase !== 2) {
            const dl = Math.hypot(a.tx - v.x, a.tz - v.z) || 1, ob = H.obstacleAhead(v, (a.tx - v.x) / dl, (a.tz - v.z) / dl, 12), o = ob && ob.o;
            C.stall = { x: +v.x.toFixed(1), z: +v.z.toFixed(1), y: +v.y.toFixed(2), state: cb.Player.state, hb: !!v.handbrake, thr: +(v.throttle || 0).toFixed(2), burst: !!v.burst, lt: a.lastTarget !== undefined ? +a.lastTarget.toFixed(2) : null, pw: a.pedWait, seg: a.seg, ob: ob ? { d: +ob.d.toFixed(1), what: o === cb.Player ? 'player' : o.t ? (o.policeUnit ? 'police' : o.ai ? 'car:' + o.ai.mode : 'car') : 'ped:' + o.state, y: +(o.y || 0).toFixed(1) } : null };
          }
        }
        const ai = u.ai || {};
        return { px: +v.x.toFixed(0), pz: +v.z.toFixed(0), py: +v.y.toFixed(1), cx: +u.x.toFixed(0), cz: +u.z.toFixed(0), cy: +u.y.toFixed(1), d: +Math.hypot(u.x - v.x, u.z - v.z).toFixed(0), mode: ai.mode, los: ai.los, path: ai.path ? ai.path.length : 0, kmh: Math.round(u.speed * 3.6), pkmh: Math.round(v.speed * 3.6), pseg: a ? a.seg + '/' + a.path.length : null, phase: C.phase };
      },
      result() { const C = window.__ch, u = window.__cop, v = cb.Player.vehicle; return Object.assign({}, C, { dNow: +Math.hypot(u.x - v.x, u.z - v.z).toFixed(0), copY: +u.y.toFixed(2), copHp: u.health | 0, removed: !!u.removed, hits: W.hits }); },
      end() { const H = window.__cbHwy; H.FREEWAY.exitP = 0.25; cb.Police.reset(); cb.Police.wantUnits = window.__wu; cb.Traffic.target = window.__tgt; if (window.__cop && !window.__cop.removed) window.__cop.remove(); },
    };
  });
  // 5a. up: you a little way up interchange 3's on-ramp (a car slowing for the turn into it with a cop on its tail gets
  // rammed, which is the police's way, not the freeway's), the cop 35 m behind you on the street before the turn
  await ev(() => {
    const H = window.__cbHwy, BL = H.BayLoop, up = BL.ics[2].ramps.cwOn, i0 = up.path.findIndex(o => o.y > 1.5);
    window.__fw.chase.start(up.path, i0, 35, 10);
    H.FREEWAY.exitP = 0;
    window.__fw.pilot({ c: 'cw', path: up.path.slice(i0), mi: (up.mainIdx + 1) % BL.lanes.cw[0].pts.length, cruise: 25 });
  });
  for (let k = 0; k < 5; k++) {
    const st = await ev(() => window.__fw.chase.run(160));
    console.log('chase up', JSON.stringify(st));
    if (k === 0) await snap('chase-up-the-ramp');
    if (k === 2) await snap('chase-on-the-deck');
  }
  const chUp = await ev(() => window.__fw.chase.result());
  console.log('CHASE UP', JSON.stringify(chUp));
  // 5b. down: you in the right lane 120 m before interchange 2's exit (a straight: the corner before interchange 4's is
  // no place to start a car at speed), the cop 30 m behind you; you take the exit
  await ev(() => {
    const H = window.__cbHwy, BL = H.BayLoop, rp = BL.ics[1].ramps.cwOff, L = BL.lanes.cw[0].pts, i0 = (rp.mainIdx - 27 + L.length) % L.length;
    window.__fw.chase.start(L, i0, 30, 22);
    H.FREEWAY.exitP = 1;
    window.__fw.pilot({ c: 'cw', k: 0, mi: (i0 + 1) % L.length, cruise: 24 });
  });
  for (let k = 0; k < 6; k++) {
    const st = await ev(() => window.__fw.chase.run(160));
    console.log('chase down', JSON.stringify(st));
    if (k === 1) await snap('chase-down-the-exit');
    if (st.phase === 2) { const done = await ev(() => window.__ch.after >= 100); if (done) { await snap('chase-off-the-deck'); break; } }
  }
  const chDown = await ev(() => window.__fw.chase.result());
  await ev(() => window.__fw.chase.end());
  console.log('CHASE DOWN', JSON.stringify(chDown));
  ok('a police car follows you from the street up the on-ramp and onto the deck, and stays with you up there', chUp.copUp > 20 && chUp.both > 20 && chUp.falls === 0 && chUp.dNow < 60 && !chUp.removed, { copUp: chUp.copUp, both: chUp.both, falls: chUp.falls, dNow: chUp.dNow, maxD: Math.round(chUp.maxD), copHp: chUp.copHp, stall: chUp.stall });
  ok('and follows you off the deck, down the exit to the street', chDown.phase === 2 && chDown.copDown > 0 && chDown.copY < 0.5 && chDown.falls === 0 && chDown.dNow < 60 && !chDown.removed, { phase: chDown.phase, copDown: chDown.copDown, copY: chDown.copY, falls: chDown.falls, dNow: chDown.dNow, copHp: chDown.copHp, stall: chDown.stall });

  // ===== 6. the GPS takes the freeway across the new half, and keeps to the streets for a short way =====
  const gps = await ev(() => {
    const cb = window.__cb, H = window.__cbHwy, BL = H.BayLoop;
    window.__fw.car('sedan', 19 * 80 + 3.2, 2 * 80 + 30, Math.PI, 0, 0);
    const far = { x: 35 * 80 - 3.2, z: 22 * 80 + 40, name: 'far' };
    cb.Game.waypoint = far; cb.HUD.gpsT = 0; cb.HUD.gpsKey = ''; cb.HUD.updateGPS(0.1);
    const G1 = cb.HUD.gps || [], onLoop = G1.filter(p => BL.under(p.x, p.z, 0)).length, end = G1[G1.length - 1];
    const near = { x: 21 * 80 + 40, z: 2 * 80 + 3.2, name: 'near' };
    cb.Game.waypoint = near; cb.HUD.gpsT = 0; cb.HUD.gpsKey = ''; cb.HUD.updateGPS(0.1);
    const G2 = cb.HUD.gps || [];
    return { far: { pts: G1.length, onLoop, ends: end && Math.hypot(end.x - far.x, end.z - far.z) < 1 }, near: { pts: G2.length, onLoop: G2.filter(p => BL.under(p.x, p.z, 0)).length } };
  });
  ok('the GPS routes across the new half along the Bay Loop, and a few blocks over by the streets', gps.far.onLoop >= 10 && gps.far.ends && gps.near.onLoop === 0 && gps.near.pts >= 2, gps);
  await ev(() => { const cb = window.__cb; cb.Game.waypoint = { x: 35 * 80 - 3.2, z: 22 * 80 + 40, name: 'far' }; cb.HUD.gpsT = 0; cb.HUD.gpsKey = ''; cb.HUD.updateGPS(0.1); cb.Game.frame(1 / 30); cb.Game.openMap(); });
  await snap('map-with-the-gps-route');
  await ev(() => { const cb = window.__cb; cb.Game.closeMap(); cb.Game.waypoint = null; });

  // ===== 7. the map: the freeway a pale band over its streets =====
  const map = await ev(() => {
    const cb = window.__cb, c = document.createElement('canvas'); c.width = 200; c.height = 200;
    // (world x 2300..2500, z -100..100 on the canvas; the band 4 m off the loop's middle, and a block beside it)
    const g = c.getContext('2d'); g.translate(-2300, 100); cb.HUD.drawCity(g);
    const px = (x, z) => Array.from(g.getImageData(x - 2300, z + 100, 1, 1).data.slice(0, 3));
    return { onLoop: px(2400, 4), offLoop: px(2440, 60) };
  });
  const pale = c => c[0] > 180 && c[1] > 170 && c[2] > 150;
  ok('the map draws the freeway as a pale band over its street', pale(map.onLoop) && !pale(map.offLoop), map);

  // ===== 8. at night =====
  await ev(() => { const cb = window.__cb; cb.Time.hour = 22.5; for (let k = 0; k < 4; k++) cb.Game.frame(1 / 30); });
  await look('night-on-the-north-side', [2240, 28, 60], [2080, 9, 0]);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 12; const P = cb.Player; if (P.vehicle) { const o = P.vehicle; cb.Game.exitVehicle(true); o.remove(); } window.__pilot = null; });
  console.log(`CHECKS ${pass}/${n}`);
}
