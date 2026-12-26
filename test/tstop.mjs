// ---------- traffic police: pulled over for speeding (stop and take the ticket, or drive off and it's a chase), a red
// light, and someone else's stop ----------
export async function tstop({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  // a patrol car on the avenue, and you in a car in front of it heading the same way (south, +z)
  const setup = async (z0) => ev((z0) => {
    const cb = window.__cb, x = 640 - 3.2;
    cb.Police.reset(); cb.TrafficStops.reset(); cb.TrafficStops.cool = 0;
    if (cb.Player.vehicle) cb.Game.exitVehicle(true);
    for (const v of [...cb.Vehicles.list]) if (Math.abs(v.x - x) < 30 && v.z > z0 - 120 && v.z < z0 + 320) v.remove();
    const u = cb.Vehicles.spawn('police', x, z0 - 22, 0);
    const n = cb.nearestNode(u.x, u.z + 40), nb = [n[0], n[1] + 1];
    cb.Traffic.makeTrafficAI(u, [cb.nearestNode(u.x, u.z), n]); cb.Traffic.reroute(u);
    u.ai.mode = 'patrol'; u.policeUnit = true; u.traffic = true; u.ai.look = cb.fillLook(cb.LOOK_COP_ref);
    const v = cb.Vehicles.spawn('sedan', x, z0, 0);
    cb.Player.place(x - 3, z0, 0);
    cb.Game.enterVehicle(v);
    window.__u = u; window.__v = v;
    return { u: [u.x, u.z], v: [v.x, v.z] };
  }, z0);
  const st = () => ev(() => { const cb = window.__cb, T = cb.TrafficStops, c = T.cur, u = window.__u; return { ph: c ? c.ph : null, kind: c ? c.off.kind : null, siren: !!(u && u.siren), mode: u && u.ai ? u.ai.mode : null, heat: cb.Police.heatLevel, cash: cb.Save.d.cash, cop: !!(c && c.cop && !c.cop.removed), pv: cb.Player.vehicle ? +cb.Player.vehicle.speed.toFixed(1) : null }; });
  // ----- speeding, then pull over and take the ticket -----
  await setup(150);
  await step(0.5);
  const cash0 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => { const v = window.__v; v.vx = 0; v.vz = 32; });
  await step(0.4);
  const s1 = await st();
  ok('speeding past a patrol car: the lights come on', s1.ph === 'pull' && s1.kind === 'speeding' && s1.siren, s1);
  await shot('lights-on');
  // stop the car and wait
  let s2 = null;
  await ev(() => { const v = window.__v; v.vx = 0; v.vz = 0; });
  for (let i = 0; i < 40; i++) { await step(0.5, ['Space']); s2 = await st(); if (s2.ph === 'walk' || s2.ph === 'ticket') break; }
  ok('stopped: the officer gets out and walks up', s2 && (s2.ph === 'walk' || s2.ph === 'ticket') && s2.cop, s2);
  let s3 = null, tWalk = 0, tRest = 0;
  for (let i = 0; i < 40; i++) { await step(0.5); tWalk += 0.5; s3 = await st(); if (s3.ph === 'ticket') break; }
  await shot('at-the-window');
  await ev(() => { const cb = window.__cb, c = cb.TrafficStops.cur, v = window.__v; if (c && c.cop) { const cop = c.cop; cb.camera.position.set(v.x + 3.4, 1.9, v.z + 7.5); cb.camera.lookAt(cop.x, 1.2, cop.z); cb.camera.updateMatrixWorld(); } });
  await shot('officer-close');
  for (let i = 0; i < 60; i++) { await step(0.5); tRest += 0.5; s3 = await st(); if (!s3.ph) break; }
  console.log('TIMES walk', tWalk, 'ticket+back', tRest);
  ok('the ticket: fined, the officer goes back, the car back on patrol', !s3.ph && s3.heat === 0 && cash0 - s3.cash >= 150 && (s3.mode === 'patrol') && !s3.siren, { s3, fine: cash0 - s3.cash });
  // ----- pulled over, then out of the car: the ticket on foot -----
  await setup(260);
  await step(0.5);
  const cashF = await ev(() => window.__cb.Save.d.cash);
  await ev(() => { const v = window.__v; v.vx = 0; v.vz = 32; });
  await step(0.4);
  await ev(() => { const v = window.__v; v.vx = 0; v.vz = 0; });
  await step(1, ['Space']);
  await ev(() => window.__cb.Game.exitVehicle(true));
  let o1 = null, sawFootTicket = false;
  for (let i = 0; i < 80; i++) { await step(0.5); o1 = await st(); if (o1.ph === 'ticket' && o1.pv === null) sawFootTicket = true; if (!o1.ph) break; }
  ok('out of the car and standing by it: the ticket on foot', sawFootTicket && !o1.ph && o1.heat === 0 && cashF - o1.cash >= 150, { o1, sawFootTicket, fine: cashF - o1.cash });
  // ----- and walking off instead -----
  await setup(500);
  await step(0.5);
  await ev(() => { const v = window.__v; v.vx = 0; v.vz = 32; });
  await step(0.4);
  await ev(() => { const v = window.__v; v.vx = 0; v.vz = 0; });
  await step(1, ['Space']);
  await ev(() => window.__cb.Game.exitVehicle(true));
  let w1 = null;
  for (let i = 0; i < 30; i++) { await step(0.5); w1 = await st(); if (w1.ph === 'walk' || w1.ph === 'ticket') break; }
  await ev(() => { const P = window.__cb.Player, v = window.__v; P.place(v.x - 10, v.z + 14, 0); });
  let w2 = null;
  for (let i = 0; i < 6; i++) { await step(0.5); w2 = await st(); if (w2.heat > 0) break; }
  ok('walking off from the officer: a chase', w1 && (w1.ph === 'walk' || w1.ph === 'ticket') && w2.heat === 1, { w1, w2 });
  // ----- speeding again, and driving off -----
  await setup(380);
  await step(0.5);
  await ev(() => { const v = window.__v; v.vx = 0; v.vz = 32; });
  await step(0.4);
  const f0 = await st();
  let f1 = null, fT = 0;
  for (let i = 0; i < 40; i++) { await step(0.25, ['KeyW']); fT += 0.25; f1 = await st(); if (f1.heat > 0) break; }
  const flog = await ev(() => window.__cb.HUD.logList.slice(-4).map(l => l.text));
  ok('drive off instead: a chase, one star', f0.ph === 'pull' && f1.heat === 1 && fT < 8, { f0, f1, fT, flog });
  await shot('chase');
  // ----- a red light -----
  const red = await ev(() => {
    const cb = window.__cb;
    cb.Police.reset(); cb.TrafficStops.reset(); cb.TrafficStops.cool = 0;
    if (cb.Player.vehicle) cb.Game.exitVehicle(true);
    // a signalled crossing, red for traffic heading along z
    for (const n of cb.Signals.nodes.values()) {
      if (n.type !== 'signal') continue;
      const x = n.i * 80 - 3.2, z = n.j * 80 - 12;
      if (cb.Signals.state(n, 'z') !== 2) continue;
      for (const v of [...cb.Vehicles.list]) if (Math.abs(v.x - x) < 30 && Math.abs(v.z - z) < 60) v.remove();
      const u = cb.Vehicles.spawn('police', n.i * 80 - 13, n.j * 80 + 3.2, Math.PI / 2);
      cb.Traffic.makeTrafficAI(u, [cb.nearestNode(u.x, u.z), [n.i, n.j]]); u.ai.mode = 'patrol'; u.policeUnit = true; u.traffic = true; u.ai.look = cb.fillLook(cb.LOOK_COP_ref); u.ai.hold = 30;
      const v = cb.Vehicles.spawn('sedan', x, z, 0);
      cb.Player.place(x - 3, z, 0);
      cb.Game.enterVehicle(v); v.vx = 0; v.vz = 12;
      window.__u = u; window.__v = v;
      return { i: n.i, j: n.j };
    }
    return null;
  });
  let r1 = null;
  for (let i = 0; i < 8; i++) { await step(0.25, ['KeyW']); r1 = await st(); if (r1.ph) break; }
  ok('through a red light in front of a patrol car', red && r1.kind === 'red', { red, r1 });
  // ----- someone else's stop -----
  const npc = await ev(() => {
    const cb = window.__cb, T = cb.TrafficStops;
    cb.Police.reset(); T.reset();
    if (cb.Player.vehicle) cb.Game.exitVehicle(true);
    const x = 720 - 3.2, z0 = 560;
    for (const v of [...cb.Vehicles.list]) if (Math.abs(v.x - x) < 30 && Math.abs(v.z - z0) < 120) v.remove();
    cb.Player.place(x - 9, z0 + 30, 0);
    const u = cb.Vehicles.spawn('police', x, z0 - 20, 0);
    cb.Traffic.makeTrafficAI(u, [cb.nearestNode(u.x, u.z), [8, 8]]); cb.Traffic.reroute(u); u.ai.mode = 'patrol'; u.policeUnit = true; u.traffic = true; u.ai.look = cb.fillLook(cb.LOOK_COP_ref);
    const v = cb.Vehicles.spawn('sedan', x, z0, 0);
    cb.Traffic.makeTrafficAI(v, [cb.nearestNode(v.x, v.z), [8, 8]]); cb.Traffic.reroute(v); v.traffic = true;
    u.vz = 9; v.vz = 9;
    T.npcT = 0;
    window.__u = u; window.__nv = v;
    return true;
  });
  await step(0.3);
  const n0 = await ev(() => { const T = window.__cb.TrafficStops; return T.npc ? { ph: T.npc.ph } : null; });
  let n1 = null;
  for (let i = 0; i < 40; i++) { await step(0.5); n1 = await ev(() => { const T = window.__cb.TrafficStops, s = T.npc; return s ? { ph: s.ph, cop: !!(s.cop && !s.cop.removed), vs: +s.v.speed.toFixed(1), us: +s.u.speed.toFixed(1), d: +Math.hypot(s.u.x - s.v.x, s.u.z - s.v.z).toFixed(1) } : null; }); if (n1 && n1.ph === 'talk') break; }
  ok('a patrol car pulls someone else over: both stopped, the officer at the window', n0 && n1 && n1.ph === 'talk' && n1.cop && n1.vs < 1, { n0, n1 });
  await ev(() => { const cb = window.__cb, s = cb.TrafficStops.npc; if (s) { cb.camera.position.set(s.v.x - 7.5, 2.6, s.v.z + 11); cb.camera.lookAt(s.v.x + 1, 1, s.v.z - 5); cb.camera.updateMatrixWorld(); } });
  await shot('npc-stop');
  let nT = 0, nLast = null;
  for (let i = 0; i < 80; i++) { await step(0.5); nT += 0.5; const e = await ev(() => { const s = window.__cb.TrafficStops.npc; return s ? { ph: s.ph, t2: +s.t2.toFixed(1), cd: s.cop ? +Math.hypot(s.cop.x - window.__cb.TrafficStops.door(s.u).x, s.cop.z - window.__cb.TrafficStops.door(s.u).z).toFixed(2) : null } : null; }); if (!e) break; nLast = e; }
  const n2 = await ev(() => { const cb = window.__cb, u = window.__u, v = window.__nv; return { npc: !!cb.TrafficStops.npc, umode: u.ai && u.ai.mode, vhold: v.ai && v.ai.hold, siren: u.siren, vs: +v.speed.toFixed(1), us: +u.speed.toFixed(1) }; });
  Object.assign(n2, { nT, nLast });
  await step(5);
  const n3 = await ev(() => { const u = window.__u, v = window.__nv; return { vs: +v.speed.toFixed(1), us: +u.speed.toFixed(1), vRemoved: !!v.removed, uRemoved: !!u.removed }; });
  n2.after = n3;
  n2.moving = (n3.vRemoved || n3.vs > 1) && (n3.uRemoved || n3.us > 1);
  ok('and then both drive on', !n2.npc && n2.umode === 'patrol' && !n2.vhold && !n2.siren && n2.moving, n2);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
