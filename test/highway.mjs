// ---------------- V65, phases 6a-c: road decks, on the test viaduct at Fort Arroyo (02v_highway.js) ----------------
// INITJS='window.__cbHwyTest=1' node test/play.mjs highway   (the test viaduct is only built when asked for)
// The viaduct runs along x = -401 on the grass west of the runway: a ramp up from z 460 to 610, the span 9 m up from
// 610 to 730 (pier pairs at z 625, 655, 685, 715), a ramp down to z 880.
export async function highway({ ev, shot, step }) {
  let pass = 0, n = 0;
  const ok = (name, cond, d) => { n++; if (cond) pass++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(d)}`); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active && cb.Missions.cleanup) cb.Missions.cleanup(cb.Missions.active); cb.Missions.active = null; cb.Police.reset(); cb.Time.hour = 12; cb.Time.speed = 0; cb.Weather.force('clear'); cb.BaseLife.update = () => {}; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  // frames in the page with keys held, until a condition holds (or a cap), and a probe after each frame
  const until = (keys, cond, probe, max = 900) => ev(([keys, cond, probe, max]) => {
    const cb = window.__cb, H = window.__cbHwy, I = cb.Input, out = [];
    const c = new Function('cb', 'H', 'return ' + cond), f = new Function('cb', 'H', 'return ' + probe);
    for (let i = 0; i < max && !c(cb, H); i++) { I.keys.clear(); for (const k of keys) I.keys.add(k); if (window.__hwyPin) window.__hwyPin(cb); cb.Game.frame(1 / 30); out.push(f(cb, H)); }
    I.keys.clear();
    return out;
  }, [keys, cond, probe, max]);
  // a picture from a fixed camera (the chase camera is put back after)
  const look = async (name, pos, at) => {
    await ev(([p, a]) => { const cb = window.__cb; cb._camUpd = cb._camUpd || cb.CameraRig.update; cb.CameraRig.update = () => {}; const C = cb.camera; C.position.set(p[0], p[1], p[2]); C.lookAt(a[0], a[1], a[2]); C.updateMatrixWorld(); cb.Game.frame(1 / 30); C.position.set(p[0], p[1], p[2]); C.lookAt(a[0], a[1], a[2]); C.updateMatrixWorld(); }, [pos, at]);
    await shot(name);
    await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb._camUpd; });
  };
  // out of any car, every car near the viaduct gone
  const clear = () => ev(() => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); for (const v of [...cb.Vehicles.list]) if (!v.owned && Math.abs(v.x + 401) < 60 && v.z > 340 && v.z < 960) v.remove(); window.__hwyPin = null; });
  // into a car of this type at (x, z) heading h, moving at u m/s in a gear that suits it
  const drive = (type, x, z, h, u, y) => ev(([type, x, z, h, u, y]) => {
    const cb = window.__cb, P = cb.Player;
    P.place(x, z, h);
    const v = cb.Vehicles.spawn(type, x, z, h, y !== null ? { y } : {});
    cb.Game.enterVehicle(v); v.health = 1000; v.vx = Math.sin(h) * u; v.vz = Math.cos(h) * u;
    let g = 1; for (; g < v.t.gears.length; g++) { const rpm = u / v.t.wr * 60 / (Math.PI * 2) * v.t.gears[g - 1] * v.t.final; if (rpm < v.t.redline * 0.82) break; }
    v.gear = g; cb.CameraRig.yaw = h + Math.PI; cb.CameraRig.pitch = 0.22;
    return { y: +v.y.toFixed(3) };
  }, [type, x, z, h, u, y === undefined ? null : y]);
  const carProbe = '[+cb.Player.vehicle.x.toFixed(3), +cb.Player.vehicle.y.toFixed(4), +cb.Player.vehicle.z.toFixed(3), +cb.Player.vehicle.speed.toFixed(3), cb.Player.vehicle.onGround ? 1 : 0, +Math.max(cb.groundHeight(cb.Player.vehicle.x, cb.Player.vehicle.z), H.deckAt(cb.Player.vehicle.x, cb.Player.vehicle.z, 99)).toFixed(4), cb.Player.vehicle.health | 0, cb.Player.vehicle.onDeck ? 1 : 0]';

  // ===== 0. the viaduct is there =====
  const lay = await ev(() => {
    const cb = window.__cb, H = window.__cbHwy, D = H.Decks;
    // (the test viaduct's own: since V66 the freeway's decks, piers and slabs are in the same lists)
    const mine = new Set(D.pieces.filter(p => p.run === 'test').map(p => p.id));
    return { on: H.HWY_TEST, pieces: mine.size, piers: D.piers.filter(q => mine.has(q.piece)).length, slabs: cb.City.slabs.filter(s => s.deck !== undefined && mine.has(s.deck)).length,
      span: H.deckAt(-401, 670, 9.1), underIsGround: !isFinite(H.deckAt(-401, 670, 0.15)), ground: cb.groundHeight(-401, 670), ramp: +H.deckAt(-401, 535, 9).toFixed(3) };
  });
  ok('the test viaduct is laid out: two ramps and a span, eight pier pairs, walkable, the road 9 m up and nothing felt at the ground under it', lay.on && lay.pieces === 3 && lay.piers === 8 && lay.slabs === 3 && lay.span === 9 && lay.underIsGround && Math.abs(lay.ramp - 4.575) < 0.01, lay);
  await ev(() => { const cb = window.__cb; cb.Player.place(-360, 650, 0); });
  await step(0.5);
  await look('viaduct-from-the-air', [-318, 70, 400], [-401, 4, 660]);
  await look('viaduct-from-the-runway', [-368, 2.2, 560], [-401, 6, 690]);

  // ===== 1. up the ramp, along the deck at over 100 km/h, down the other ramp: on the road all the way; a car parked
  // under the deck and a man standing there are untouched by it going over them =====
  await clear();
  const parked = await ev(() => {
    const cb = window.__cb, v = cb.Vehicles.spawn('sedan', -401, 700, 0, { parked: true, color: '#c23a2a' });
    // (kept: Traffic clears away a car nobody's in more than 300 m from the player, and the drive starts 320 m off)
    v.missionCar = true; window.__hwyParked = v;
    const p = cb.Peds.spawnAt(-397.5, 693, { tag: 'hwytest', h: Math.PI });
    window.__hwyPed = p; p.state = 'wait'; p.hp0 = p.hp;
    window.__hwyPin = () => { const q = window.__hwyPed; if (q && !q.rag) { q.x = -397.5; q.z = 693; q.vx = q.vz = 0; } };
    return { x: v.x, y: v.y, z: v.z, h: v.h, hp: v.health, asleep: v.asleep };
  });
  ok('a car parked under the span stands on the ground, not lifted up to the deck', Math.abs(parked.y - 0.15) < 0.01, parked);
  await drive('sedan', -401, 380, 0, 26);
  let r = await until(['KeyW'], 'cb.Player.vehicle.z > 540', carProbe, 600);
  await shot('up-the-ramp');
  r = r.concat(await until(['KeyW'], 'cb.Player.vehicle.z > 694', carProbe, 600));
  // (from above the deck's level on the east side: the car on the deck over the parapet, the parked one under its edge)
  await look('over-the-parked-car', [-370, 14, 714], [-401, 6, 700]);
  r = r.concat(await until(['KeyW'], 'cb.Player.vehicle.z > 790', carProbe, 600));
  await shot('down-the-ramp');
  // (braking from here, it stops a good 30 m short of the post's south fence)
  r = r.concat(await until(['KeyW'], 'cb.Player.vehicle.z > 835', carProbe, 600));
  r = r.concat(await until(['KeyS'], 'cb.Player.vehicle.speed < 0.3', carProbe, 400));
  await shot('stopped-at-the-bottom');
  {
    const err = Math.max(...r.map(q => Math.abs(q[1] - q[5]))), air = r.filter(q => !q[4]).length, xs = r.map(q => q[0]);
    const span = r.filter(q => q[2] > 612 && q[2] < 728), top = Math.max(...span.map(q => q[3])), last = r[r.length - 1];
    const maxY = Math.max(...r.map(q => q[1]));
    ok('a car driven up the ramp, along the deck and down the other ramp stays on the road all the way (no falling through, nothing at the joints)', err < 0.05 && air === 0 && maxY > 8.99, { frames: r.length, maxErr: +err.toFixed(4), framesInAir: air, maxY, x: [Math.min(...xs), Math.max(...xs)] });
    ok('along the deck at over 100 km/h', top > 27.78, { kmh: +(top * 3.6).toFixed(1), onDeckFrames: span.filter(q => q[7]).length, spanFrames: span.length });
    ok('off the far ramp and back on the ground, not a scratch on it (no snagging at the ramp ends)', last[2] > 880 && Math.abs(last[1] - 0.15) < 0.01 && last[6] >= 999, { end: last });
  }
  const after = await ev(() => { const v = window.__hwyParked, p = window.__hwyPed; return { removed: !!v.removed, pedGone: !!p.removed, x: v.x, y: v.y, z: v.z, h: v.h, hp: v.health, asleep: v.asleep, ped: { rag: !!p.rag, state: p.state, hp: p.hp, hp0: p.hp0, y: +p.y.toFixed(2) } }; });
  ok('the car parked under the deck is untouched by the one driving over it', !after.removed && Math.abs(after.x - parked.x) < 1e-6 && Math.abs(after.z - parked.z) < 1e-6 && Math.abs(after.y - parked.y) < 1e-6 && after.hp === parked.hp && after.asleep, { before: parked, after });
  ok('and the man standing under the deck is not knocked down by it (the people\'s car check is by height)', !after.pedGone && !after.ped.rag && after.ped.state !== 'fly' && after.ped.hp === after.ped.hp0, after.ped);

  // ===== 2. a car driven underneath, across under the span between two pier pairs, passes clear =====
  await clear();
  await ev(() => { const p = window.__hwyPed; if (p) p.remove(); window.__hwyPed = null; });
  await drive('sedan', -416, 670, Math.PI / 2, 13);
  r = await until(['KeyW'], 'cb.Player.vehicle.x > -403', carProbe, 200);
  await look('driving-underneath', [-400, 3.2, 640], [-401, 3.5, 670]);
  r = r.concat(await until(['KeyW'], 'cb.Player.vehicle.x > -378', carProbe, 200));
  {
    const ys = r.map(q => q[1]), sp = r.map(q => q[3]), drop = Math.max(...sp.slice(1).map((s, i) => sp[i] - s));
    ok('a car driven underneath passes clear: on the ground the whole way, the deck never felt, nothing hit', Math.max(...ys) < 0.16 && Math.min(...ys) > 0.14 && !r.some(q => q[7]) && r[r.length - 1][0] > -378 && r[r.length - 1][6] >= 999 && drop < 0.5, { y: [Math.min(...ys), Math.max(...ys)], maxSpeedDrop: +drop.toFixed(3), end: r[r.length - 1] });
  }

  // ===== 3. cars spawned up on the deck (and on a ramp) stay there =====
  await clear();
  const sp0 = await ev(() => {
    const cb = window.__cb, H = window.__cbHwy;
    const a = cb.Vehicles.spawn('sedan', -397.5, 650, Math.PI, { y: 9 });
    const b = cb.Vehicles.spawn('van', -404.5, 520, 0, { y: 5 });
    const c = cb.Vehicles.spawn('compact', -396, 690, 0);
    for (const v of [a, b, c]) v.missionCar = true;
    window.__hwyS = [a, b, c];
    cb.Player.place(-380, 600, 0);
    return { a: [a.y, a.onDeck], b: [+b.y.toFixed(4), b.onDeck, +H.deckAt(-404.5, 520, 99).toFixed(4)], c: [c.y, c.onDeck] };
  });
  await step(3);
  const sp1 = await ev(() => { const [a, b, c] = window.__hwyS; a.asleep = false; a.vx = 0; a.vz = -4; return { a: [a.y, a.z], b: [+b.y.toFixed(4), +b.z.toFixed(4), b.asleep], c: [c.y], gone: [a, b, c].filter(v => v.removed).length }; });
  await step(3);
  const sp2 = await ev(() => { const [a] = window.__hwyS; return { a: [+a.y.toFixed(4), +a.z.toFixed(2), a.onDeck] }; });
  await look('spawned-on-the-deck', [-372, 16, 612], [-401, 7, 660]);
  ok('a car spawned on the deck (at y 9) stands on it, and stays on it standing and rolling along', !sp1.gone && sp0.a[0] === 9 && sp0.a[1] && sp1.a[0] === 9 && sp2.a[0] === 9 && sp2.a[1] < 649 && sp2.a[2], { sp0: sp0.a, sp1: sp1.a, sp2: sp2.a });
  ok('one spawned on a ramp at a rough height stands on the ramp, held there by its brakes; one spawned under the deck stands on the ground', Math.abs(sp0.b[0] - sp0.b[2]) < 1e-3 && Math.abs(sp1.b[1] - 520) < 0.05 && Math.abs(sp1.b[0] - sp0.b[0]) < 0.01 && sp0.c[0] === 0.15 && !sp0.c[1] && sp1.c[0] === 0.15, { sp0, sp1 });

  // ===== 4. on foot up the ramp and along the deck =====
  await clear();
  await ev(() => { const cb = window.__cb; for (const v of window.__hwyS || []) if (!v.removed) v.remove(); cb.Player.place(-401, 440, 0); cb.Player.stamina = 100; cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.18; });
  await step(0.3);
  const footProbe = '[+cb.Player.x.toFixed(3), +cb.Player.y.toFixed(4), +cb.Player.z.toFixed(3), +Math.max(cb.groundHeight(cb.Player.x, cb.Player.z), H.deckAt(cb.Player.x, cb.Player.z, 99)).toFixed(4), cb.Player.state, cb.Player.health | 0]';
  r = await until(['KeyW'], 'cb.Player.z > 545', footProbe, 1200);
  await shot('walking-up-the-ramp');
  r = r.concat(await until(['KeyW'], 'cb.Player.z > 660', footProbe, 1200));
  await shot('walking-along-the-deck');
  {
    const err = Math.max(...r.map(q => Math.abs(q[1] - q[3]))), last = r[r.length - 1];
    ok('the player on foot walks up the ramp and along the deck, on the road all the way', err < 0.05 && last[2] > 660 && Math.abs(last[1] - 9) < 0.01 && r.every(q => q[4] === 'foot'), { frames: r.length, maxErr: +err.toFixed(4), end: last });
  }

  // ===== 5. out of a car up on the deck, and knocked down up there: on the deck =====
  await ev(() => { const cb = window.__cb, v = cb.Vehicles.spawn('sedan', -397.5, 690, Math.PI, { y: 9 }); v.missionCar = true; window.__hwyCar = v; cb.Player.place(-397.5, 692, Math.PI); cb.Game.enterVehicle(v); });
  await step(0.5);
  await ev(() => { window.__cb.Game.exitVehicle(); });
  r = await until([], 'cb.Player.state === "foot" && !cb.Player.vehicle', '[+cb.Player.y.toFixed(3), cb.Player.state]', 150);
  await step(0.5);
  const out = await ev(() => { const cb = window.__cb, P = cb.Player, v = window.__hwyCar; return { y: +P.y.toFixed(3), state: P.state, inCar: !!P.vehicle, d: +Math.hypot(P.x - v.x, P.z - v.z).toFixed(2), minY: 0 }; });
  out.minY = Math.min(...r.map(q => q[0]));
  await look('out-of-the-car-on-the-deck', [-386, 12.5, 700], [-397, 9.6, 690]);
  ok('getting out of a car up on the deck: standing on the deck by it, not dropped to the ground', out.y === 9 && out.state === 'foot' && !out.inCar && out.d < 3.5 && out.minY > 8.9, out);
  // (pushed away from the car, west across the deck)
  await ev(() => { const P = window.__cb.Player; P.knock(-1.5, -0.5, 2.5); });
  r = await until([], 'cb.Player.state === "foot"', '[+cb.Player.y.toFixed(3), cb.Player.state]', 300);
  await step(0.5);
  const kn = await ev(() => { const P = window.__cb.Player; return { y: +P.y.toFixed(3), state: P.state, hp: P.health | 0 }; });
  kn.minY = Math.min(...r.map(q => q[0])); kn.states = [...new Set(r.map(q => q[1]))];
  await shot('back-up-on-the-deck');
  ok('knocked down up on the deck: the body lands on the deck and gets up there', kn.y === 9 && kn.state === 'foot' && kn.minY > 8.8 && kn.states.includes('fly'), kn);

  // ===== 6. the height filters: traffic and the police don't see through the deck =====
  await clear();
  await ev(() => { const v = window.__hwyCar; if (v && !v.removed) v.remove(); const cb = window.__cb; cb.Player.place(-386, 690, 0); });
  const flt = await ev(() => {
    const cb = window.__cb, H = window.__cbHwy, V = cb.Vehicles;
    const under = V.spawn('sedan', -401, 712, Math.PI), over = V.spawn('sedan', -401, 700, Math.PI, { y: 9 }), ahead = V.spawn('sedan', -401, 688, Math.PI, { y: 9 });
    for (const v of [under, over, ahead]) v.missionCar = true;
    window.__hwyF = [under, over, ahead];
    cb.Game.frame(1 / 30);
    const o1 = H.obstacleAhead(under, 0, -1, 30), o2 = H.obstacleAhead(over, 0, -1, 30);
    // eyes: a patrol car's driver (1.2 m over the wheels), the player 1 m over their feet
    const eye = (x, y, z, fz) => ({ x, y, z, fx: 0, fz, range: 80, cos: 0.4, near: 10 });
    const below = cb.Police.canSee(eye(-401, 0.15 + 1.2, 712, -1), -401, 690, false, 9 + 1);
    const ctl = cb.Police.canSee(eye(-401, 0.15 + 1.2, 712, -1), -401, 690, false, 0.15 + 1);
    const yR = z => H.deckAt(-401, z, 99);
    const ramp = cb.Police.canSee(eye(-401, yR(556) + 1.2, 556, 1), -401, 592, false, yR(592) + 1);
    const street = cb.lineOfSight(-401, 556, -401, 592);
    return { underSeesOver: o1 ? o1.d : null, overSeesAhead: o2 ? +o2.d.toFixed(2) : null, copBelowSeesYouOnDeck: below, copBelowSeesYouBelow: ctl, copOnRampSeesYouUpRamp: ramp, streetLevelLineThere: street };
  });
  await look('one-over-the-other', [-366, 15, 738], [-401, 6, 704]);
  ok('traffic: a car under the deck doesn\'t brake for one going over it, and one on the deck still sees the car ahead of it up there', flt.underSeesOver === null && flt.overSeesAhead !== null && flt.overSeesAhead < 13, flt);
  ok('police: a cop under the deck can\'t see you up on it (but sees you down there), and one up the ramp sees you further up it, past the fill a street-level line would hit', !flt.copBelowSeesYouOnDeck && flt.copBelowSeesYouBelow && flt.copOnRampSeesYouUpRamp && !flt.streetLevelLineThere, flt);
  await ev(() => { for (const v of window.__hwyF || []) if (!v.removed) v.remove(); });
  console.log(`CHECKS ${pass}/${n}`);
}
