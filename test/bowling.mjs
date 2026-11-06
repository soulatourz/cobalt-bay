// ---------- V51: the bowling alley (Orbit Bowl, the Old Quarter) ----------
const setup = (hour, speed = 0) => ({ ev }) => ev(([hour, speed]) => {
  const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = hour; cb.Time.speed = speed;
  cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
}, [hour, speed]);
const camAt = (ev, p, t, fov = 55) => ev(([p, t, fov]) => { const c = window.__cb.camera; c.position.set(p[0], p[1], p[2]); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(t[0], t[1], t[2]); }, [p, t, fov]);

// a first look round: is it all there, does it draw
export async function bowldbg({ ev, shot, step, tp }) {
  await setup(14.5)({ ev });
  const I = await ev(() => { const cb = window.__cb, B = cb.BW; return { lanes: B.lanes.length, pairs: B.pairs.length, built: cb.BowlArt.built, gfx: cb.BowlGfx.built, place: cb.City.places.bowling, stalls: B.stalls.length, drives: B.drives.length }; });
  console.log('INFO', JSON.stringify(I));
  await tp(609, 700, Math.PI);
  await step(3);
  await camAt(ev, [585, 2.2, 712], [610, 4, 690], 60); await shot('front-day');
  await camAt(ev, [565, 3, 714], [574, 10, 707], 55); await shot('pylon');
  await ev(() => { document.getElementById('hud').hidden = true; });
  await tp(612, 685, Math.PI);
  const E = await ev(() => { const cb = window.__cb; try { for (let i = 0; i < 120; i++) cb.Game.frame(1 / 30); return 'ok'; } catch (e) { return e.stack; } });
  console.log('STEP', E);
  const S = await ev(() => { const cb = window.__cb, B = cb.Bowling; return { lanes: B.lanes.length, groups: B.groups.length, staff: B.staff.length, extras: B.extras.length, balls: B.balls.length, near: B.near, open: B.isOpen(), cine: cb.World.cine ? +cb.World.cine.k.toFixed(2) : null, room: +cb.BowlArt.U.uRoom.value.toFixed(2) }; });
  console.log('STATE', JSON.stringify(S));
  await camAt(ev, [616, 1.75, 683.5], [616, 0.6, 660], 62); await shot('approach');
  await camAt(ev, [612.5, 1.0, 664], [612.5, 0.4, 656.5], 55); await shot('pindeck');
  await camAt(ev, [624, 2.2, 692], [608, 1.2, 682], 62); await shot('concourse');
  await camAt(ev, [604, 1.7, 683], [595, 1.4, 670], 62); await shot('bar');
  await step(8);
  const S2 = await ev(() => { const cb = window.__cb, B = cb.Bowling; return { groups: B.groups.map(G => ({ lane: G.L.i, st: G.L.st, n: G.bowlers.length, rolls: G.bowlers.map(b => b.rolls.length) })), balls: B.balls.length }; });
  console.log('LATER', JSON.stringify(S2));
  await camAt(ev, [616, 2.4, 686], [616, 0.4, 662], 64); await shot('lanes-busy');
}

// what's where: the pins' matrices, a bowler's hand and ball
export async function bowlprobe({ ev, shot, step, tp }) {
  await setup(14.5)({ ev });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await tp(612, 685, Math.PI); await step(3);
  const R = await ev(() => {
    const cb = window.__cb, G = cb.BowlGfx, m = new cb.THREE.Matrix4(), out = {};
    G.pinMesh.getMatrixAt(4 * 10 + 0, m); out.pin40 = m.elements.slice(12, 15).map(v => +v.toFixed(3));
    G.pinMesh.getMatrixAt(4 * 10 + 9, m); out.pin49 = m.elements.slice(12, 15).map(v => +v.toFixed(3));
    out.pinCount = G.pinMesh.count; out.pinVis = G.pinMesh.visible; out.parentVis = G.pinMesh.parent && G.pinMesh.parent.visible;
    const L = cb.Bowling.lanes[4], p = L.P.pins[0]; out.phys0 = [p.x, p.y, p.z, p.out, p.sleep].map(v => typeof v === 'number' ? +v.toFixed(3) : v);
    out.laneSt = L.st;
    // a bowler at the approach with the ball in hand: where's the hand, where's the ball
    const bs = [];
    for (const G2 of cb.Bowling.groups) for (const B of G2.bowlers) if (B.ped && B.ped.job && B.ped.job.bowl) { const J = B.ped.rig.pts, w = [J[7 * 3], J[7 * 3 + 1], J[7 * 3 + 2]].map(v => +v.toFixed(2)); bs.push({ ph: B.ped.job.ph, ped: [B.ped.x, B.ped.y, B.ped.z].map(v => +v.toFixed(2)), wrist: w, ball: B.ball ? [B.ball.x, B.ball.y, B.ball.z].map(v => +v.toFixed(2)) : null, where: B.ball && B.ball.where }); }
    out.bowlers = bs;
    return out;
  });
  console.log('PROBE', JSON.stringify(R));
  await camAt(ev, [611.7, 0.7, 660.5], [611.7, 0.3, 656.8], 50); await shot('deck-close');
  await camAt(ev, [611.7, 2.5, 659], [611.7, 0.0, 656.5], 50); await shot('deck-above');
}

// what is that? raycast from a camera through some pixels and name what's hit
export async function bowlray({ ev, step, tp }) {
  await setup(14.5)({ ev });
  await tp(612, 685, Math.PI); await step(2);
  const R = await ev(() => {
    const cb = window.__cb, T = cb.THREE, c = cb.camera;
    c.position.set(611.7, 0.7, 660.5); c.fov = 50; c.aspect = 960 / 540; c.updateProjectionMatrix(); c.lookAt(611.7, 0.3, 656.8); c.updateMatrixWorld();
    const rc = new T.Raycaster(), out = [];
    for (const [px, py] of [[480, 300], [480, 380], [200, 300], [480, 250]]) {
      rc.setFromCamera(new T.Vector2(px / 480 - 1, 1 - py / 270), c);
      const hits = rc.intersectObjects(cb.scene.children, true).filter(h => h.object.visible !== false).slice(0, 3);
      out.push({ px, py, hits: hits.map(h => { const o = h.object; let path = []; for (let q = o; q && q !== cb.scene; q = q.parent) path.push((q.name || q.type) + (q.userData && q.userData.tag ? '#' + q.userData.tag : '')); o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; return { d: +h.distance.toFixed(2), p: [h.point.x, h.point.y, h.point.z].map(v => +v.toFixed(2)), path: path.join('<'), inst: h.instanceId, mat: o.material && (o.material.name || o.material.type), bb: [bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z].map(v => +v.toFixed(1)) }; }) });
    }
    return out;
  });
  console.log('RAY', JSON.stringify(R, null, 0));
}

// an NPC's turn, frame by frame from the side: the stance, the swing, the slide, the release
export async function bowlnpc({ ev, shot, step, tp }) {
  await setup(14.5)({ ev });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await tp(612, 688, Math.PI); await step(2);
  let info = null;
  for (let t = 0; t < 120 && !info; t++) {
    await step(0.25);
    info = await ev(() => { const cb = window.__cb; for (const G of cb.Bowling.groups) for (const B of G.bowlers) { const p = B.ped; if (p && p.job && p.job.ph === 'stance') return { lane: G.L.i, x: p.x, z: p.z, lx: cb.bwLaneX(G.L.i) }; } return null; });
  }
  console.log('NPC', JSON.stringify(info));
  if (!info) return;
  const look = (k) => ev(([I, k]) => {
    const cb = window.__cb, c = cb.camera;
    if (k === 'front') { c.position.set(I.x + 0.5, 1.25, I.z - 2.4); c.lookAt(I.x, 0.95, I.z); }
    else { let q = null; for (const G of cb.Bowling.groups) for (const B of G.bowlers) if (B.ped && B.ped.job && G.L.i === I.lane && (B.ped.job.ph === 'stance' || B.ped.job.ph === 'deliver')) q = B.ped; if (q) { c.position.set(q.x + 2.3, 0.95, q.z - 0.25); c.lookAt(q.x, 0.72, q.z - 0.25); } }
    c.fov = 50; c.updateProjectionMatrix();
    let s = null; for (const G of cb.Bowling.groups) for (const B of G.bowlers) { const p = B.ped; if (p && p.job && G.L.i === I.lane && (p.job.ph === 'stance' || p.job.ph === 'deliver')) s = { ph: p.job.ph, t: p.job.t && +p.job.t.toFixed(2), z: +p.z.toFixed(2), ball: B.ball ? [B.ball.x, B.ball.y, B.ball.z].map(v => +v.toFixed(2)) : null, off: B.ball ? [B.ball.x - p.x, B.ball.z - p.z].map(v => +v.toFixed(2)) : null, w: B.ball && B.ball.where, lane: G.L.P.ball ? [G.L.P.ball.x, G.L.P.ball.y, G.L.P.ball.z, G.L.P.ball.st].map(v => typeof v === 'number' ? +v.toFixed(2) : v) : null }; }
    return s;
  }, [info, k]);
  console.log('S0', JSON.stringify(await look('front'))); await shot('stance-front');
  // (skip to the delivery, then frame it every 0.2 s from close beside the approach)
  for (let k = 0; k < 40; k++) { const s = await look('side'); if (s && s.ph === 'deliver') break; await step(0.1); }
  for (let k = 0; k < 14; k++) { console.log('S' + (k + 1), JSON.stringify(await look('side'))); await shot('side-' + String(k).padStart(2, '0')); await step(0.2); }
  // (and the same from behind the bowler, down the lane)
  for (let t = 0; t < 30; t++) { const s = await look('front'); if (s && s.ph === 'stance') break; await step(0.25); }
}

// ---------- the functional test: the desk, the shoes, a ball, a game of your own, the score, the NPCs, the hours ----------
export async function bowling({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await setup(14.5)({ ev });
  // ----- the building -----
  const B0 = await ev(() => { const cb = window.__cb, W = cb.BW, b = W.b; return { lanes: W.lanes.length, built: cb.BowlArt.built && cb.BowlGfx.built, place: cb.City.places.bowling, open: cb.Bowling.isOpen(), price: cb.Bowling.price(), boxes: cb.City.boxes.filter(q => q.x0 >= b.x0 - 0.5 && q.x1 <= b.x1 + 0.5 && q.z0 >= b.z0 - 0.5 && q.z1 <= b.z1 + 0.5).length, stalls: W.stalls.length, blip: cb.Bowling.blips().length }; });
  ok('Orbit Bowl in the Old Quarter: twelve lanes, built, open in the afternoon at $6 a game, its walls, its lot', B0.lanes === 12 && B0.built && B0.open && B0.price === 6 && B0.boxes > 10 && B0.stalls > 30 && B0.place && B0.blip === 1, B0);
  // ----- the score: the rules, on known games -----
  const SC = await ev(() => {
    const S = window.__cb.BowlScore, sp = []; for (let f = 0; f < 10; f++) sp.push(9, 1); const nn = []; for (let f = 0; f < 10; f++) nn.push(9, 0);
    return { perfect: S.total(Array(12).fill(10)), spares: S.total([...sp, 9]), nines: S.total(nn), mixed: S.total([10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1]), open: S.frames([10, 7]).map(f => f.cum).slice(0, 2), marks: S.marks([10, 7, 3, 9, 0, 0, 0], [])[0].slice(0, 4), next: S.next([10, 7]), done: S.next(Array(12).fill(10)) };
  });
  ok('the score: 300 for twelve strikes, 190 for all 9-spares, 90 for all 9s, 167 for the textbook game; a strike waits for its two balls', SC.perfect === 300 && SC.spares === 190 && SC.nines === 90 && SC.mixed === 167 && SC.open[0] === null, SC);
  // ----- the physics: a ball in the pocket mostly strikes -----
  const PH = await ev(() => {
    const cb = window.__cb, BP = cb.BowlPhys, BA = cb.BowlAim, H = cb.BW_HOOKS[1], out = [];
    for (let k = 0; k < 8; k++) {
      const L = BP.lane(); BP.rack(L);
      const st = { rev: H.rev, rot: H.rot, tilt: 0.1, hand: 1 }, v = 8.0 + (k % 3) * 0.3, x0 = 0.24 + (k % 2) * 0.06;
      const dir = BA.solve(x0, -0.2, v, st, 0.066, cb.BWP.head) + (k - 3.5) * 0.0004;
      const s = BP.spin(st.rev, st.rot, st.tilt, 1, dir);
      BP.release(L, { x: x0, y: 0.2, z: -0.2, vx: Math.sin(dir) * v, vy: -0.4, vz: Math.cos(dir) * v, wx: s.wx, wy: s.wy, wz: s.wz });
      BP.finish(L, 12); out.push(10 - BP.count(L));
    }
    return { down: out, strikes: out.filter(n => n === 10).length, avg: out.reduce((a, b) => a + b, 0) / out.length };
  });
  ok('the physics: thrown at the pocket with a hook, mostly strikes, never fewer than seven', PH.strikes >= 4 && Math.min(...PH.down) >= 7, PH);
  // ----- the regulars' games track their averages (the good ones good, the occasional bowler all over the place) -----
  const CA = await ev(() => {
    const cb = window.__cb, Bw = cb.Bowling, BP = cb.BowlPhys, out = [];
    const L = Bw.lanes.find(l => !l.G) || Bw.lanes[0], keepG = L.G;
    for (let g = 0; g < 12; g++) {
      const B = Bw.bowler(Math.random() < 0.45, 85 + g * 12); B.ball = Bw.newBall(B.lb, B);
      L.G = { L, bowlers: [B], cur: 0, player: null, games: 0, done: false, pr: cb.BW.pairs[L.i >> 1], start: 0 }; Bw.fresh(L);
      for (let n = 0; n < 25 && !cb.BowlScore.next(B.rolls).done; n++) {
        const [bx, bz] = Bw.lw(L.i, B.stance + 0.25 * B.style.hand, -0.27), b = B.ball; b.x = bx; b.y = cb.BW.FY + 0.26; b.z = bz;
        Bw.npcThrow(B, L, null); BP.finish(L.P, 10); Bw.count(L); Bw.skipCycle(L);
      }
      Bw.dropBall(B.ball); out.push([B.avg, cb.BowlScore.total(B.rolls)]);
    }
    L.G = keepG; Bw.fresh(L);
    const n = out.length, ma = out.reduce((a, o) => a + o[0], 0) / n, mt = out.reduce((a, o) => a + o[1], 0) / n;
    let sab = 0, saa = 0, stt = 0; for (const [a, t] of out) { sab += (a - ma) * (t - mt); saa += (a - ma) ** 2; stt += (t - mt) ** 2; }
    return { games: out, diff: +(mt - ma).toFixed(1), r: +(sab / Math.sqrt(saa * stt)).toFixed(2) };
  });
  ok('the regulars bowl to their averages: the 200 bowlers score about 200, the 90s about 90', Math.abs(CA.diff) < 30 && CA.r > 0.35, CA);
  // ----- the place in the afternoon: groups on the lanes, the staff, people at the bar -----
  await tp(612, 688, Math.PI); await step(4);
  const N1 = await ev(() => { const B = window.__cb.Bowling; return { groups: B.groups.length, staff: B.staff.map(s => s.role), extras: B.extras.length, near: B.near, cine: window.__cb.World.cine ? +window.__cb.World.cine.k.toFixed(2) : null, rolls: B.groups.reduce((a, G) => a + G.bowlers.reduce((c, b) => c + b.rolls.length, 0), 0) }; });
  ok('afternoon: groups bowling, the clerk and the bartender at work, people at the bar', N1.groups >= 3 && N1.staff.includes('clerk') && N1.staff.includes('bartender') && N1.extras >= 2, N1);
  // ----- off the lanes! -----
  await tp(612.5, 670, Math.PI); await step(0.5);
  const OL = await ev(() => { const B = window.__cb.Bowling; return { said: B.said > 0 }; });
  ok('walk out on a lane and the desk tells you to get off it', OL.said, OL);
  // ----- the racks before you've a lane -----
  const RK = await ev(() => { const cb = window.__cb, W = cb.BW; return { x: (W.bed.x0 + W.bed.x1) / 2, z: W.racks.z1 + 0.5 }; });
  await tp(RK.x, RK.z, Math.PI); await step(0.3);
  const p0 = await ev(() => window.__cb.Bowling.prompt(k => k));
  ok('at the ball racks without a lane: "get a lane at the desk first"', /desk first/.test(p0 || ''), p0);
  // ----- the desk: a lane and shoes -----
  const D = await ev(() => window.__cb.BW.places.desk);
  await tp(D.x, D.z, D.h); await step(0.6);
  const p1 = await ev(() => window.__cb.Bowling.prompt(k => k));
  ok('at the desk: "Get a lane and shoes"', /Get a lane and shoes/.test(p1 || ''), p1);
  const R1 = await ev(() => {
    const cb = window.__cb, Bw = cb.Bowling, c0 = cb.Save.d.cash;
    Bw.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'bw1'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    const S = Bw.session;
    return { items: items.map(i => i.name), paid: +(c0 - cb.Save.d.cash).toFixed(2), lane: S ? S.L.i : null, shoes: S && S.shoes, ball: S && !!S.ball, mon: S ? S.L.G === S.G : false };
  });
  ok('a game on your own: $11 ($6 the game, $5 the shoes), a lane of your own near the middle', R1.paid === 11 && R1.lane !== null && R1.lane >= 2 && R1.lane <= 9 && R1.mon, R1);
  // ----- the shoes, on the settee -----
  const SE = await ev(() => { const cb = window.__cb, S = cb.Bowling.session, pr = cb.BW.pairs[S.L.i >> 1]; return { x: pr.x + ((S.L.i & 1) ? 0.8 : -0.8), z: cb.BW.settee.z0 - 0.5, shoes0: cb.Player.look.shoes }; });
  await tp(SE.x, SE.z, Math.PI); await step(0.4);
  const p2 = await ev(() => window.__cb.Bowling.prompt(k => k));
  await ev(() => window.__cb.Bowling.interact());
  await step(2.2);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + 1.3, P.y + 1.0, P.z - 1.2); c.lookAt(P.x, P.y + 0.45, P.z); });
  await shot('shoes-on');
  await step(3.2);
  const SH = await ev(() => { const cb = window.__cb, S = cb.Bowling.session; return { shoes: S.shoes, look: cb.Player.look.shoes, act: cb.Acts.cur ? cb.Acts.cur.def.name : null }; });
  ok('the settee: sit, swap your shoes for the red-and-white rentals', /Put on your bowling shoes/.test(p2 || '') && SH.shoes && SH.look === '#a8202c' && !SH.act, { p2, SH });
  // ----- a ball from the racks -----
  await tp(RK.x, RK.z, Math.PI); await step(0.3);
  const BL = await ev(() => {
    const cb = window.__cb, Bw = cb.Bowling, pr = Bw.prompt(k => k);
    Bw.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'lb13'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    const S = Bw.session; return { pr, n: items.length, lb: S.ball && S.ball.lb, where: S.ball && S.ball.where };
  });
  await step(0.5);
  const BH = await ev(() => { const cb = window.__cb, S = cb.Bowling.session, P = cb.Player, b = S.ball; return { d: +Math.hypot(b.x - P.x, b.z - P.z).toFixed(2), y: +(b.y - P.y).toFixed(2), show: b.show }; });
  ok('the racks: nine weights, the 13 lb carried in your hand', BL.n === 9 && BL.lb === 13 && BH.show && BH.d < 0.6 && BH.y > 0.4 && BH.y < 1.3, { BL, BH });
  // ----- up to the lane: your go -----
  const LN = await ev(() => { const cb = window.__cb, S = cb.Bowling.session; return { x: cb.bwLaneX(S.L.i), z: cb.BW.foul + 3.0 }; });
  await tp(LN.x + 0.2, LN.z, Math.PI); await step(0.3);
  const p3 = await ev(() => window.__cb.Bowling.prompt(k => k));
  await ev(() => window.__cb.Bowling.interact());
  await step(2.0);
  const AI = await ev(() => { const cb = window.__cb, S = cb.Bowling.session; return { active: S.active, phase: S.phase, hud: cb.BowlHUD.el && cb.BowlHUD.el.style.display, aim: cb.BowlGfx.aim ? cb.BowlGfx.aim.visible : null }; });
  ok('E at your lane: up to the approach with your ball, the scoresheet up, the aim line shown', /Bowl \(lane/.test(p3 || '') && AI.active && AI.phase === 'aim' && AI.hud === 'block' && AI.aim, { p3, AI });
  // aim: A moves you left, the arrows aim, W hooks more
  const st0 = await ev(() => window.__cb.Bowling.session.stance);
  await step(0.3, ['KeyA']); await step(0.4, ['ArrowRight']); await press('KeyW');
  const AM = await ev(() => { const S = window.__cb.Bowling.session; return { stance: +S.stance.toFixed(3), target: +S.target.toFixed(3), hook: S.hook }; });
  ok("aiming: A steps you left, the arrow moves the aim, W more hook (the line moving out with it)", AM.stance < st0 - 0.08 && AM.target > 0.45 && AM.hook === 2, { st0, AM });
  await press('KeyS');
  await shot('aim');
  // hold Space and let go: the four steps, the slide, the ball away
  await step(0.85, ['Space']);
  const CH = await ev(() => { const S = window.__cb.Bowling.session; return { phase: S.phase, power: +S.power.toFixed(2) }; });
  await step(1.3);
  await shot('delivery');
  await step(0.9);
  const DL = await ev(() => { const cb = window.__cb, S = cb.Bowling.session, L = S.L; return { phase: S.phase, thrown: S.thrown, lane: L.st, ball: L.P.ball.st, z: +L.P.ball.z.toFixed(2), v: S.lastV && +S.lastV.toFixed(2) }; });
  ok('Space held then let go: the delivery, the ball away down the lane', CH.phase === 'charge' && CH.power > 0.5 && DL.thrown && (DL.lane === 'roll' || DL.lane === 'cycle') && DL.v > 7, { CH, DL });
  await shot('rolling');
  await step(2.2);
  await shot('pins');
  await step(6);
  const F1 = await ev(() => { const cb = window.__cb, S = cb.Bowling.session; return { rolls: S.B.rolls.slice(), phase: S.phase, lane: S.L.st, hud: cb.BowlHUD.el.textContent.slice(0, 200) }; });
  ok('the count goes on your sheet, the machine resets, back to the approach for the next', F1.rolls.length >= 1 && F1.rolls[0] >= 0 && F1.rolls[0] <= 10 && /You/.test(F1.hud), F1);
  await shot('sheet');
  // ----- the rest of the game, quickly (each ball straight to the count), from the usual stance and line -----
  const G1 = await ev(() => {
    const cb = window.__cb, Bw = cb.Bowling, S = Bw.session, L = S.L, log = [];
    S.stance = 0.08; S.hook = 1; S.target = 0.34;
    for (let n = 0; n < 60 && !S.over; n++) {
      if (S.phase === 'aim' && L.st === 'ready') { S.phase = 'deliver'; S.t = cb.BW_RELEASE - 0.3; S.thrown = false; S.dx0 = cb.Player.x; S.power = 0.72; }
      for (let i = 0; i < 12; i++) cb.Game.frame(1 / 30);
      if (L.st === 'roll') { Bw.skipBall(L); log.push(S.B.rolls.length); }
      if (L.st === 'cycle') Bw.skipBall(L);
      if (S.phase === 'deliver' && S.t < cb.BW_DELIVER_T) S.t = cb.BW_DELIVER_T;
      if (S.phase === 'watch' && S.counted) S.t = S.reactT + 2.7;
      for (let i = 0; i < 3; i++) cb.Game.frame(1 / 30);
    }
    return { over: S.over, rolls: S.B.rolls, total: cb.BowlScore.total(S.B.rolls), frames: cb.BowlScore.frames(S.B.rolls).length, stats: cb.Bowling.stats() };
  });
  await step(0.5);
  const big = await ev(() => { const H = window.__cb.HUD; return H.el.big.hidden ? '' : H.el.big.textContent; });
  ok('ten frames bowled: game over, your total up in lights, the game in your stats', G1.over && G1.total >= 0 && G1.total <= 300 && G1.stats.games === 1 && G1.stats.best === G1.total && /Game over/.test(big), { G1, big });
  await shot('game-over');
  // ----- E: another game ($6 more), then stop -----
  const c1 = await ev(() => window.__cb.Save.d.cash);
  await press('KeyE'); await step(1.0);
  const AG = await ev(([c1]) => { const cb = window.__cb, S = cb.Bowling.session; return { over: S.over, rolls: S.B.rolls.length, paid: +(c1 - cb.Save.d.cash).toFixed(2), active: S.active }; }, [c1]);
  ok('E for another game: $6, a clean sheet', !AG.over && AG.rolls === 0 && AG.paid === 6 && AG.active, AG);
  await press('KeyQ'); await step(1.2);
  const QQ = await ev(() => { const cb = window.__cb, S = cb.Bowling.session; return { active: S && S.active, act: cb.Acts.cur ? cb.Acts.cur.def.name : null, st: cb.Player.state }; });
  ok('Q: off the approach (the lane still yours)', QQ.active === false && !QQ.act, QQ);
  // ----- the desk: the shoes back -----
  await tp(D.x, D.z, D.h); await step(0.4);
  const RT = await ev(([s0]) => {
    const cb = window.__cb, Bw = cb.Bowling, pr = Bw.prompt(k => k), L = Bw.session.L;
    Bw.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'bwr'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    return { pr, items: items.map(i => i.name), session: !!Bw.session, shoes: cb.Player.look.shoes, back: cb.Player.look.shoes === s0, laneFree: !L.G };
  }, [SE.shoes0]);
  ok('at the desk: "Return your shoes": your own back on, the lane free', RT.items.includes('Return your shoes') && !RT.session && RT.back && RT.laneFree, RT);
  // ----- a game against someone from the bar: they bowl their frames, E skips them -----
  const OP = await ev(() => {
    const cb = window.__cb, Bw = cb.Bowling;
    Bw.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => i.id === 'bw2'); if (it) cb.HUD.buy(it);
    if (cb.HUD.shopOpen) cb.HUD.closeShop();
    const S = Bw.session; if (!S) return null;
    S.shoes = true; Bw.takeBall(14);
    return { n: S.G.bowlers.length, opp: S.oppB && S.oppB.name, seated: !!(S.oppB && S.oppB.ped), lane: S.L.i };
  });
  await step(2);
  const OL2 = await ev(() => { const cb = window.__cb, S = cb.Bowling.session; return { x: cb.bwLaneX(S.L.i), z: cb.BW.foul + 3.0 }; });
  await tp(OL2.x + 0.2, OL2.z, Math.PI); await step(0.3);
  await ev(() => window.__cb.Bowling.interact()); await step(1.5);
  // your first ball, straight to the count; their turn after your frame
  const OP2 = await ev(() => {
    const cb = window.__cb, Bw = cb.Bowling, S = Bw.session, L = S.L;
    for (let n = 0; n < 12 && Bw.turnOf(S.G) === S.B; n++) {
      if (S.phase === 'aim' && L.st === 'ready') { S.phase = 'deliver'; S.t = cb.BW_RELEASE - 0.3; S.thrown = false; S.dx0 = cb.Player.x; S.power = 0.7; }
      for (let i = 0; i < 12; i++) cb.Game.frame(1 / 30);
      if (L.st === 'roll') Bw.skipBall(L); if (L.st === 'cycle') Bw.skipBall(L);
      if (S.phase === 'deliver') S.t = cb.BW_DELIVER_T; if (S.phase === 'watch' && S.counted) S.t = S.reactT + 2.7;
      for (let i = 0; i < 3; i++) cb.Game.frame(1 / 30);
    }
    for (let i = 0; i < 150 && S.phase !== 'wait'; i++) cb.Game.frame(1 / 30);
    for (let i = 0; i < 3; i++) cb.Game.frame(1 / 30);
    return { mine: S.B.rolls.slice(), who: S.waitWho, phase: S.phase };
  });
  const pw = await ev(() => window.__cb.Bowling.sessionPrompt(k => k));
  await press('KeyE'); await step(0.6);
  const OP3 = await ev(() => { const S = window.__cb.Bowling.session; return { theirs: S.oppB.rolls.slice(), turn: window.__cb.Bowling.turnOf(S.G) === S.B }; });
  ok('against a regular from the bar: they take their frame (E skips it) and it\'s your go again', OP && OP.n === 2 && OP.seated && OP2.mine.length >= 1 && OP2.who === OP.opp && /Skip their ball/.test(pw || '') && OP3.theirs.length >= 1, { OP, OP2, pw, OP3 });
  // ----- out of the door in the shoes: handed back on your way out -----
  await press('KeyQ'); await step(0.5);
  await tp(609, 726, 0); await step(1.0);
  const LV = await ev(([s0]) => { const cb = window.__cb; return { session: !!cb.Bowling.session, back: cb.Player.look.shoes === s0 }; }, [SE.shoes0]);
  ok('walk out with the shoes on: they\'re handed back on the way out, the lane freed', !LV.session && LV.back, LV);
  // ----- the evening: cosmic bowling from nine -----
  await ev(() => { window.__cb.Time.hour = 22.2; });
  await tp(612, 688, Math.PI); await step(4);
  const CO = await ev(() => { const cb = window.__cb, B = cb.Bowling, U = cb.BowlArt.U; return { cosmic: B.cosmic(), uv: +U.uUV.value.toFixed(2), room: +U.uRoom.value.toFixed(2), price: B.price(), groups: B.groups.length }; });
  ok('after nine: cosmic bowling (the lights down, the UV on), $7.50 a game', CO.cosmic && CO.uv > 0.6 && CO.room < 0.6 && CO.price === 7.5 && CO.groups >= 3, CO);
  await shot('cosmic');
  // ----- 3 in the morning: closed -----
  await ev(() => { window.__cb.Time.hour = 3.0; });
  await tp(D.x, D.z, D.h); await step(3);
  const CL = await ev(() => { const cb = window.__cb, B = cb.Bowling; const pr = B.prompt(k => k), used = B.interact(); return { open: B.isOpen(), pr, used, groups: B.groups.length, staff: B.staff.length, shop: cb.HUD.shopOpen }; });
  ok('at 3 am it\'s closed: no lanes, no staff, the desk says when it opens', !CL.open && /Closed/.test(CL.pr || '') && !CL.used && CL.groups === 0 && CL.staff === 0 && !CL.shop, CL);
  const fails = checks.filter(c => !c[1]).length;
  console.log(`BOWLING ${checks.length - fails}/${checks.length} passed`);
}

// ---------- the look: outside by day and night, inside, the lanes, the deck, a strike, cosmic, the desk, the bar ----------
export async function bowlinglook({ ev, shot, step, tp }) {
  await setup(14.0)({ ev });
  await ev(() => { document.getElementById('hud').hidden = true; });
  // outside, the afternoon: the front from the lot, the pylon
  await tp(609, 703, Math.PI); await step(2.5);
  await camAt(ev, [624, 1.9, 712], [608, 3.6, 694], 62); await shot('front-day');
  await camAt(ev, [586, 2.0, 716], [574, 9, 707], 58); await shot('pylon-day');
  await camAt(ev, [560, 45, 740], [607, 4, 676], 50); await shot('aerial');
  // inside by day: the concourse, down the lanes, the deck, the desk, the shoe cubbies, the bar, the arcade
  await tp(612, 688, Math.PI); await step(4);
  await camAt(ev, [626, 2.6, 692.5], [607, 1.0, 680], 62); await shot('concourse');
  await camAt(ev, [612.4, 1.7, 681.5], [612.4, 0.5, 658], 60); await shot('down-lanes');
  await camAt(ev, [611.8, 0.75, 661.5], [611.8, 0.35, 656.8], 52); await shot('deck');
  await camAt(ev, [619, 1.65, 686.0], [619, 1.3, 692.5], 64); await shot('desk');
  await camAt(ev, [603.6, 1.65, 682], [597.6, 1.3, 672], 62); await shot('bar');
  await camAt(ev, [604.5, 1.6, 690], [598, 1.3, 688], 64); await shot('arcade');
  await camAt(ev, [617.6, 1.4, 683.2], [617.6, 0.9, 679.2], 60); await shot('return');
  // a strike: watch a ball into the pocket of a quiet lane
  const k = await ev(() => {
    const cb = window.__cb, Bw = cb.Bowling, L = Bw.lanes.find(l => !l.G && l.st === 'ready') || Bw.lanes[0], H = cb.BW_HOOKS[1];
    const st = { rev: H.rev, rot: H.rot, tilt: 0.1, hand: 1 }, v = 8.2, dir = cb.BowlAim.solve(0.26, -0.2, v, st, 0.066, cb.BWP.head);
    const ball = Bw.newBall(14, null); ball.where = 'lane'; ball.show = true;
    Bw.release(L, ball, { x: 0.26, y: 0.2, z: -0.2, v, dir, rev: st.rev, rot: st.rot, tilt: 0.1, hand: 1 });
    return L.i;
  });
  const lx = await ev(([i]) => window.__cb.bwLaneX(i), [k]);
  await step(2.25);
  for (let n = 0; n < 6; n++) { await camAt(ev, [lx + 0.25, 0.7, 660.4], [lx, 0.3, 656.7], 50); await shot('strike-' + n); await step(0.1); }
  // the evening: cosmic bowling, outside by night
  await ev(() => { window.__cb.Time.hour = 22.3; }); await step(4);
  await camAt(ev, [626, 2.6, 692.5], [607, 1.0, 680], 62); await shot('cosmic-concourse');
  await camAt(ev, [612.4, 1.7, 681.5], [612.4, 0.5, 658], 60); await shot('cosmic-lanes');
  await tp(609, 703, Math.PI); await step(2.5);
  await camAt(ev, [624, 1.9, 712], [608, 3.6, 694], 62); await shot('front-night');
  await camAt(ev, [586, 2.0, 716], [574, 9, 707], 58); await shot('pylon-night');
}

// (a quick game of your own, straight through, for the crash hunt)
export async function bowlfast({ ev, step, tp }) {
  await setup(14.5)({ ev });
  await tp(612, 688, Math.PI); await step(2);
  const R = await ev(() => {
    const cb = window.__cb, Bw = cb.Bowling;
    try {
      Bw.rent(false); const S = Bw.session; S.shoes = true; Bw.takeBall(13);
      cb.Player.place(cb.bwLaneX(S.L.i) + 0.2, cb.BW.foul + 3, Math.PI); Bw.begin();
      for (let i = 0; i < 60; i++) cb.Game.frame(1 / 30);
      const L = S.L, log = [];
      for (let n = 0; n < 80 && !S.over; n++) {
        if (S.phase === 'aim' && L.st === 'ready') { S.phase = 'deliver'; S.t = cb.BW_RELEASE - 0.3; S.thrown = false; S.dx0 = cb.Player.x; S.power = 0.72; }
        for (let i = 0; i < 12; i++) cb.Game.frame(1 / 30);
        if (L.st === 'roll') { Bw.skipBall(L); log.push(S.B.rolls.length); }
        if (L.st === 'cycle') Bw.skipBall(L);
        if (S.phase === 'deliver' && S.t < cb.BW_DELIVER_T) S.t = cb.BW_DELIVER_T;
        if (S.phase === 'watch' && S.counted) S.t = S.reactT + 2.7;
        for (let i = 0; i < 3; i++) cb.Game.frame(1 / 30);
      }
      return { over: S.over, rolls: S.B.rolls, total: cb.BowlScore.total(S.B.rolls) };
    } catch (e) { return { err: e.stack }; }
  });
  console.log('FAST', JSON.stringify(R));
}

// (where to aim from the default stance so a medium ball finds the pocket, for each hook)
export async function bowlaim({ ev }) {
  const R = await ev(() => {
    const cb = window.__cb, out = [];
    for (const [hk, H] of cb.BW_HOOKS.entries()) for (const pw of [0.5, 0.72, 0.9]) {
      const v = 6.4 + 3.2 * pw, st = { rev: H.rev, rot: H.rot, tilt: 0.1, hand: 1 }, lx = 0.33, lz = -0.27;
      const dir = cb.BowlAim.solve(lx, lz, v, st, 0.066, cb.BWP.head);
      out.push({ hk, pw, arrow: +(lx + Math.tan(dir) * (4.4 - lz)).toFixed(3), dir: +dir.toFixed(4), end: +cb.BowlAim.path(lx, lz, v, Math.atan2(0.27 - lx, 4.4 - lz), st, cb.BWP.head).toFixed(3) });
    }
    return out;
  });
  console.log('AIM', JSON.stringify(R));
}

// (the NPCs' games against their averages: are good bowlers good, and nobody gutters half the time)
export async function bowlcal({ ev, step, tp }) {
  await setup(14.5)({ ev });
  await tp(612, 688, Math.PI); await step(2);
  const R = await ev(() => {
    const cb = window.__cb, Bw = cb.Bowling, BP = cb.BowlPhys, out = [];
    const L = Bw.lanes.find(l => !l.G) || Bw.lanes[0];
    for (let g = 0; g < 24; g++) {
      const B = Bw.bowler(Math.random() < 0.45); B.ball = Bw.newBall(B.lb, B);
      const G = { L, bowlers: [B], cur: 0, player: null, games: 0, done: false, pr: cb.BW.pairs[L.i >> 1], start: 0 };
      const keepG = L.G; L.G = G; Bw.fresh(L);
      let gut = 0, n = 0;
      while (!cb.BowlScore.next(B.rolls).done && n < 25) {
        const [bx, bz] = Bw.lw(L.i, B.stance + 0.25 * B.style.hand, -0.27), b = B.ball; b.x = bx; b.y = cb.BW.FY + 0.26; b.z = bz; b.where = 'hand';
        Bw.npcThrow(B, L, null); BP.finish(L.P, 10); if (L.P.ball.wentGutter) gut++;
        Bw.count(L); Bw.skipCycle(L); n++;
      }
      L.G = keepG; Bw.dropBall(B.ball);
      out.push({ avg: B.avg, hand: B.style.hand, hook: B.style.rot > 0.6 ? 2 : B.style.rot > 0.3 ? 1 : 0, total: cb.BowlScore.total(B.rolls), balls: n, gut });
    }
    Bw.fresh(L);
    const d = out.map(o => o.total - o.avg);
    return { out, meanDiff: d.reduce((a, b) => a + b, 0) / d.length, gutters: out.reduce((a, o) => a + o.gut, 0), balls: out.reduce((a, o) => a + o.balls, 0) };
  });
  console.log('CAL', JSON.stringify(R));
}

// (what the alley costs a frame: the lanes, the physics, the people, the monitors, the drawing)
export async function bowlperf({ ev, step, tp }) {
  await setup(20.5)({ ev });
  await tp(612, 688, Math.PI); await step(6);
  const R = await ev(() => {
    const cb = window.__cb, B = cb.Bowling, G = cb.Game, t = { upd: 0, frame: 0, draw: 0 }, n = 240;
    const u0 = B.update.bind(B); B.update = function (dt) { const a = performance.now(); u0(dt); t.upd += performance.now() - a; };
    for (let i = 0; i < n; i++) { const a = performance.now(); G.frame(1 / 30); t.frame += performance.now() - a; }
    for (let i = 0; i < 20; i++) { const a = performance.now(); cb.draw(); t.draw += performance.now() - a; }
    B.update = u0;
    const rolling = B.lanes.filter(L => L.st === 'roll').length;
    return { updMs: +(t.upd / n).toFixed(2), frameMs: +(t.frame / n).toFixed(2), drawMs: +(t.draw / 20).toFixed(1), groups: B.groups.length, rolling, peds: cb.Peds.list.length, calls: cb.renderer.info.render.calls, tris: cb.renderer.info.render.triangles };
  });
  console.log('PERF', JSON.stringify(R));
  // and the same away across town, for comparison
  await tp(300, 300, 0); await step(4);
  const Q = await ev(() => { const cb = window.__cb, G = cb.Game; let f = 0; for (let i = 0; i < 120; i++) { const a = performance.now(); G.frame(1 / 30); f += performance.now() - a; } let d = 0; for (let i = 0; i < 10; i++) { const a = performance.now(); cb.draw(); d += performance.now() - a; } return { frameMs: +(f / 120).toFixed(2), drawMs: +(d / 10).toFixed(1), calls: cb.renderer.info.render.calls }; });
  console.log('AWAY', JSON.stringify(Q));
}

// (where the frame goes near the alley: every module's update timed)
export async function bowlprof({ ev, step, tp }) {
  await setup(20.5)({ ev });
  const mods = ['Weather', 'Wear', 'Wash', 'Vehicles', 'Underwater', 'TrafficStops', 'Traffic', 'Tow', 'Tourists', 'Tools', 'StationsGfx', 'Stadium', 'Shots', 'ResortLife', 'Police', 'Player', 'Pickups', 'Peds', 'Parking', 'Outfitter', 'Offices', 'Money', 'Mods', 'Missions', 'MetroRun', 'MetroGfx', 'Match', 'Mask', 'MarketGfx', 'Market', 'Laundry', 'Interiors', 'Instruments', 'Input', 'Homes', 'Heist', 'HUD', 'HQLife', 'Grenades', 'Garbage', 'Garages', 'GarageGfx', 'Fuel', 'FX', 'Emergency', 'DriveThru', 'DriveGfx', 'Dirt', 'Deliveries', 'DealerGfx', 'Dealer', 'Construction', 'CityLife', 'CityJobs', 'CinemaArt', 'Cinema', 'Chute', 'Casino', 'CartPushers', 'CarGuns', 'Camps', 'CameraRig', 'Buskers', 'Brain', 'Bowling', 'BowlArt', 'Bodyguards', 'BeatCops', 'Beach', 'BaseLife', 'Barber', 'Banks', 'Audio', 'Armor', 'Aircraft', 'Humans', 'Body'];
  const prof = (label) => ev(([mods, label]) => {
    const cb = window.__cb, T = {}, saved = [];
    for (const m of mods) { const o = cb[m]; if (!o || typeof o.update !== 'function') continue; const f = o.update; saved.push([o, f]); T[m] = 0; o.update = function (...a) { const t0 = performance.now(); const r = f.apply(this, a); T[m] += performance.now() - t0; return r; }; }
    let tot = 0; const n = 150;
    for (let i = 0; i < n; i++) { const t0 = performance.now(); cb.Game.frame(1 / 30); tot += performance.now() - t0; }
    for (const [o, f] of saved) o.update = f;
    const top = Object.entries(T).map(([k, v]) => [k, +(v / n).toFixed(2)]).sort((a, b) => b[1] - a[1]).slice(0, 12);
    return { label, frameMs: +(tot / n).toFixed(2), sum: +(Object.values(T).reduce((a, b) => a + b, 0) / n).toFixed(2), peds: cb.Peds.list.length, top };
  }, [mods, label]);
  await tp(612, 688, Math.PI); await step(6);
  console.log('PROF', JSON.stringify(await prof('alley')));
  await tp(300, 300, 0); await step(5);
  console.log('PROF', JSON.stringify(await prof('away')));
  await tp(609, 720, Math.PI); await step(5);
  console.log('PROF', JSON.stringify(await prof('outside')));
}
