// ---------- V68: street race nights ----------
// node test/play.mjs srace
// At night, a meet in Foundry Row: it's set up as you come near (cars, their drivers, a crowd, the one who runs it),
// pulling up beside them offers a race, T pays the buy-in and puts you on the grid with three others; the countdown,
// the others racing the course (checked: they move along it, stay on it, don't sit stuck), you through every
// checkpoint to the line, the pot paid, the others driving off. Then pink slips, lost: your car goes with the rival.
export async function srace({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 22; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 20000;
  });
  const m0 = await ev(() => { const S = window.__cb.StreetRace; return S.meets.map(m => ({ id: m.id, name: m.name, node: m.node, d: m.d })); });
  ok('three meets, one in each of Foundry Row, the Keel Yards and Port Avenue', m0.length === 3 && m0.map(m => m.name).join() === 'Foundry Row,Keel Yards,Port Avenue', m0);
  // drive up: a car of yours 150 m from the meet
  await ev(() => {
    const cb = window.__cb, m = cb.StreetRace.meets[0], h = m.h;
    const x = m.sx - m.d[0] * 150 + m.rx * 3.2, z = m.sz - m.d[1] * 150 + m.rz * 3.2;
    const v = cb.Vehicles.spawn('sports', x, z, h, {});
    cb.Game.enterVehicle(v); v.health = 1000;
    window.__car = v;
  });
  await step(2);
  const b1 = await ev(() => {
    const cb = window.__cb, m = cb.StreetRace.meets[0];
    return { built: m.built, cars: m.cars.length, peds: m.peds.filter(p => !p.removed).length, crowd: m.peds.filter(p => p.srCrowd).length, host: !!m.hostPed, dancers: m.peds.filter(p => p.dancer).length, tuned: m.cars.filter(c => c.mods && c.mods.paint).length };
  });
  ok('at night, the meet is set up as you come near: six tuned cars, their drivers and a crowd', b1.built && b1.cars === 6 && b1.tuned === 6 && b1.crowd >= 12 && b1.host, b1);
  // to the one who runs it
  await ev(() => { const cb = window.__cb, m = cb.StreetRace.meets[0], v = window.__car; v.x = m.mark.x; v.z = m.mark.z; v.h = m.h; v.vx = v.vz = v.w = 0; cb.CameraRig.yaw = m.h + Math.PI * 0.75; });
  await step(0.5);
  await shot('meet');
  const p1 = await ev(() => { const cb = window.__cb; return { near: cb.StreetRace.near && cb.StreetRace.near.id, prompt: document.getElementById('prompt') ? document.getElementById('prompt').textContent : '', offer: cb.StreetRace.offer(cb.StreetRace.meets[0]) }; });
  ok('pulled up beside them: the offer on the prompt line ($500 to get in, three drivers)', p1.near === 'foundry' && /Race 3 drivers/.test(p1.prompt) && /\$500/.test(p1.prompt), p1);
  // T
  const cash0 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => { window.__cb.StreetRace.tryT(); });
  await step(1.3);
  const g1 = await ev(() => {
    const cb = window.__cb, R = cb.StreetRace.cur, v = window.__car, m = R.meet;
    const along = c => (c.x - m.sx) * m.d[0] + (c.z - m.sz) * m.d[1];
    return { job: cb.Missions.job && cb.Missions.job.kind, cash: cb.Save.d.cash, phase: R.phase, racers: R.racers.length, mine: Math.round(along(v)), theirs: R.racers.map(c => Math.round(along(c))), cps: R.cps.length, len: Math.round(R.len), hold: cb.Game.holdControls };
  });
  ok('T: the buy-in paid, and you\'re on the grid with three others, held for the count', g1.job === 'srace' && g1.cash === cash0 - 500 && g1.racers === 3 && g1.mine > 30 && g1.mine < 50 && g1.theirs.every(u => u > 30 && u < 50) && g1.phase === 'count' && g1.hold, g1);
  ok('the course: about a mile and a half of streets, with checkpoints at the turns', g1.len >= 1200 && g1.cps >= 2, g1);
  await shot('grid');
  await step(4.3);
  const r0 = await ev(() => { const R = window.__cb.StreetRace.cur; return { phase: R.phase, hold: window.__cb.Game.holdControls }; });
  ok('3, 2, 1, go: the race is on', r0.phase === 'race' && !r0.hold, r0);
  // the others race (you sit at the line and watch them go)
  const track = [];
  for (let k = 0; k < 5; k++) {
    await step(4);
    track.push(await ev(() => { const R = window.__cb.StreetRace.cur; return R ? R.racers.map(c => ({ p: Math.round(c.ai.prog), off: +c.ai.off.toFixed(1), sp: Math.round(c.fwd), dead: c.dead })) : null; }));
    if (k === 0) await shot('off-the-line');
  }
  console.log('TRACK', JSON.stringify(track));
  const last = track[track.length - 1];
  ok('the others race the course: well along it after 20 s (one may have come off at a corner)', last && last.filter(c => c.p > 250).length >= 2, last);
  // (a crash at a corner happens; one that ends up off the course gets back on it, out of sight)
  await step(6);
  const later = await ev(() => { const R = window.__cb.StreetRace.cur; return R ? R.racers.map(c => ({ p: Math.round(c.ai.prog), off: +c.ai.off.toFixed(1) })) : null; });
  ok('and on it, not lost in the city (a few seconds on, after any crash)', later && later.every(c => c.off < 14 && c.p > 150), later);
  // follow the leader with the camera for a picture
  await ev(() => { const cb = window.__cb, R = cb.StreetRace.cur, c = R.racers.slice().sort((a, b) => b.ai.prog - a.ai.prog)[0], v = window.__car; v.x = c.x - Math.sin(c.h) * 14; v.z = c.z - Math.cos(c.h) * 14; v.h = c.h; v.vx = Math.sin(c.h) * c.fwd; v.vz = Math.cos(c.h) * c.fwd; cb.CameraRig.yaw = c.h + Math.PI; });
  await step(0.6);
  await shot('chasing');
  // you, through every checkpoint in turn (put there): over the line first
  const fin = await ev(async () => {
    const cb = window.__cb, R = cb.StreetRace.cur, v = window.__car;
    const seen = [];
    for (let k = R.cpI - 1; k < R.cps.length; k++) {
      const p = R.line[R.cps[k]], q = R.line[Math.max(0, R.cps[k] - 1)];
      v.x = p.x; v.z = p.z; v.h = Math.atan2(p.x - q.x, p.z - q.z); v.vx = Math.sin(v.h) * 15; v.vz = Math.cos(v.h) * 15;
      for (let i = 0; i < 4; i++) cb.Game.frame(1 / 30);
      seen.push(R.cpI);
    }
    return { seen, place: R.place, phase: R.phase, cash: cb.Save.d.cash, sr: cb.Save.d.sr };
  });
  ok('through every checkpoint to the line, first: the pot ($2,000 less the house\'s 10%) paid', fin.place === 1 && fin.cash === cash0 - 500 + 1800 && fin.sr.wins === 1 && fin.sr.rep >= 1, fin);
  await step(0.5);
  await shot('finish');
  await step(5);
  const e1 = await ev(() => { const cb = window.__cb; return { job: !!cb.Missions.job, cur: !!cb.StreetRace.cur, racers: cb.Vehicles.list.filter(v => v.srRacer).length, held: cb.Vehicles.list.filter(v => v.ai && v.ai.mode === 'srace').length, hold: cb.Game.holdControls }; });
  ok('over: the job ends, and the others are the city\'s traffic again (driving off, or gone out of sight)', !e1.job && !e1.cur && e1.racers === 0 && e1.held === 0 && !e1.hold, e1);
  // ---------- pink slips, lost ----------
  await ev(() => {
    const cb = window.__cb, S = cb.StreetRace, m = S.meets[0], v = window.__car;
    cb.Save.d.sr.wins = 2;
    S.offer = (mm) => ({ level: 2, stake: 5000, slip: true, n: 1 });
    // one of yours: in the garage list
    const H = cb.Save.d.home; const c = { id: H.nextId++, type: v.type, color: v.color, bay: 0 }; H.cars.push(c); v.owned = c.id; window.__ownId = c.id;
    v.x = m.mark.x; v.z = m.mark.z; v.h = m.h; v.vx = v.vz = v.w = 0; v.health = 1000;
  });
  await step(0.5);
  const p2 = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : '');
  ok('pink slips on offer, once they know you: your car against the rival\'s', /Pink slips with/.test(p2), p2);
  const cashP = await ev(() => window.__cb.Save.d.cash);
  await ev(() => { window.__cb.StreetRace.tryT(); });
  await step(6);
  const g2 = await ev(() => { const cb = window.__cb, R = cb.StreetRace.cur; return R ? { racers: R.racers.length, phase: R.phase, slip: R.j.slip, cash: cb.Save.d.cash } : null; });
  ok('one on one, nothing paid in', g2 && g2.racers === 1 && g2.slip && g2.cash === cashP && g2.phase === 'race', g2);
  // you get out and stand there: the rival goes alone
  await ev(() => { window.__cb.Game.exitVehicle(true); });
  await step(9);
  const l2 = await ev(() => { const cb = window.__cb, v = window.__car; return { place: cb.StreetRace.cur ? cb.StreetRace.cur.place : 'ended', owned: cb.Save.d.home.cars.some(c => c.id === window.__ownId), job: !!cb.Missions.job }; });
  await step(3);
  const l3 = await ev(() => { const v = window.__car; return { removed: v.removed, driver: v.driver, mode: v.ai && v.ai.mode, isPlayer: v.isPlayer }; });
  ok('out of your car too long: the pink slip is lost, the car is gone from your garage list and driven off', l2.place === 0 && !l2.owned && l3.driver === 'npc' && (l3.mode === 'leave' || l3.mode === 'traffic' || l3.removed), [l2, l3]);
  // the day: no meets
  await ev(() => { const cb = window.__cb; cb.Time.hour = 11; const P = cb.Player; P.place(P.x + 400, P.z, 0); });
  await step(1.5);
  const d1 = await ev(() => { const S = window.__cb.StreetRace; return { built: S.meets.map(m => m.built), blip: S.blips()[0] }; });
  ok('by day the meets are packed up, and the map says when they\'re on', d1.built.every(b => !b) && /after 9/.test(d1.blip.desc), d1);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
// a closer look at the others racing: every half second, each one's state
export async function sraceprobe({ ev, shot, step }) {
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 22; cb.Time.speed = 0; cb.Weather.force('clear');
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 20000;
    const m = cb.StreetRace.meets[Number(window.__meetI || 0)];
    const v = cb.Vehicles.spawn('sports', m.sx - m.d[0] * 60, m.sz - m.d[1] * 60, m.h, {});
    cb.Game.enterVehicle(v); window.__car = v;
  });
  await step(1);
  await ev(() => { const cb = window.__cb, m = cb.StreetRace.meets[Number(window.__meetI || 0)], v = window.__car; v.x = m.mark.x; v.z = m.mark.z; v.h = m.h; v.vx = v.vz = 0; });
  await step(0.5);
  console.log('NEAR', JSON.stringify(await ev(() => { const cb = window.__cb, S = cb.StreetRace; return { near: S.near && S.near.id, built: S.meets.map(m => m.built), t: cb.Time.hour, v: !!cb.Player.vehicle }; })));
  await ev(() => { window.__cb.StreetRace.tryT(); });
  if (process.env.NOTRAFFIC) await ev(() => { const cb = window.__cb; cb.Traffic.target = () => 0; for (const v of [...cb.Vehicles.list]) if (v.ai && v.ai.mode !== 'srace' && !v.srRacer && !v.isPlayer) v.remove(); });
  await step(5.6);
  const nodes = await ev(() => { const R = window.__cb.StreetRace.cur; return { nodes: R.nodes, cps: R.cps }; });
  console.log('COURSE', JSON.stringify(nodes));
  for (let k = 0; k < 60; k++) {
    await step(0.5);
    const r = await ev(() => {
      const R = window.__cb.StreetRace.cur;
      return R ? R.racers.map(c => { const a = c.ai || {}; return [Math.round(a.prog), +(a.off || 0).toFixed(1), +c.fwd.toFixed(1), +(c.steer || 0).toFixed(2), +(c.throttle || 0).toFixed(2), a.turnDist === Infinity ? -1 : Math.round(a.turnDist), a.ob ? (a.ob.o.isPlayer ? 'P' : a.ob.o.srRacer ? 'R' : a.ob.o.t ? 'car' : 'ped') + Math.round(a.ob.d) : '', +(a.rev || 0).toFixed(1), +(a.latNow || 0).toFixed(1), a.seg]; }) : null;
    });
    console.log('T' + (k * 0.5).toFixed(1), JSON.stringify(r));
    // the first time one is well off the course: a look at where
    const lost = r && r.findIndex(c => c[1] > 15);
    if (lost >= 0 && !globalThis.__lostShot) {
      globalThis.__lostShot = true;
      const info = await ev((i) => { const cb = window.__cb, R = cb.StreetRace.cur, c = R.racers[i], v = window.__car; v.x = c.x - Math.sin(c.h) * 22; v.z = c.z - Math.cos(c.h) * 22; v.h = c.h; v.vx = v.vz = 0; cb.CameraRig.yaw = c.h + Math.PI; return { x: +c.x.toFixed(1), z: +c.z.toFixed(1), y: +c.y.toFixed(2), deck: !!c.onDeck, h: +c.h.toFixed(2), seg: c.ai.seg, tx: +c.ai.tx.toFixed(1), tz: +c.ai.tz.toFixed(1), road: cb.City && typeof onRoad === 'function' ? null : null, dist: cb.City ? null : null }; }, lost);
      console.log('LOST', JSON.stringify(info));
      await step(0.1);
      await shot('lost');
    }
    if (k === 16 || k === 24) {
      await ev(() => { const cb = window.__cb, R = cb.StreetRace.cur, c = R.racers.slice().sort((a, b) => a.ai.prog - b.ai.prog)[0], v = window.__car; v.x = c.x - Math.sin(c.h) * 16 + Math.cos(c.h) * 3; v.z = c.z - Math.cos(c.h) * 16 - Math.sin(c.h) * 3; v.h = c.h; v.vx = v.vz = 0; cb.CameraRig.yaw = c.h + Math.PI; });
      await step(0.1);
      await shot('probe-' + k);
    }
  }
}
