// ---------- V54: people with brains everywhere: at work at the places, nice cars, cars taken, gossip ----------
// node test/play.mjs minds             (everything)
// ONLY=hotel,pier node test/play.mjs minds
// Sections: hotel pier market cars jack owner gossip
export async function minds({ ev, shot, step, tp }) {
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const hud = on => ev(on => { document.getElementById('hud').hidden = !on; }, on);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); window.__barks = []; const b = cb.Brain.bark; cb.Brain.bark = function (p, t, d, k) { window.__barks.push(t); return b.call(this, p, t, d, k); }; });
  const barks = () => ev(() => { const b = window.__barks.slice(); window.__barks.length = 0; return b; });

  // ----- 1. the hotel: everyone with a mind; a shot in the lobby: the staff duck down at their posts, the guests
  // run; then back to work -----
  if (want('hotel')) {
    await ev(() => { window.__cb.Time.hour = 14; });
    await tp(760, 946, Math.PI); await step(6);
    await tp(760, 940, Math.PI); await step(4);
    const info = () => ev(() => {
      const cb = window.__cb, H = cb.Hotel;
      return {
        staff: H.staff.map(s => ({ role: s.role, st: s.p.state, mind: !!(s.p.mind && s.p.mind.scripted), d: +Math.hypot(s.p.x - s.at.x, s.p.z - s.at.z).toFixed(2), post: !!s.p.post })),
        guests: cb.Peds.list.filter(p => p.tag === 'hotel' && !H.staff.some(s => s.p === p)).map(p => p.state),
      };
    });
    const H0 = await info();
    await ev(() => { const cb = window.__cb, P = cb.Player; cb.Brain.hear('gunshot', P.x, P.z, { by: P }); });
    await step(1.5);
    const H1 = await info();
    await hud(false); await ev(() => { const c = window.__cb.camera; c.position.set(766, 3.0, 947); c.lookAt(756, 1.2, 934); }); await shot('hotel-shot'); await hud(true);
    await step(45);
    const H2 = await info();
    const inside = H1.staff.filter(s => s.role !== 'doorman' && s.role !== 'guard' && s.role !== 'poolbar');
    ok('the hotel: the staff and the guests all have minds; a shot in the lobby and the staff duck down at their posts (or watch), the guests run or duck',
      H0.staff.length >= 4 && H0.staff.every(s => s.mind) && inside.some(s => s.st === 'cower') && inside.every(s => s.st === 'cower' || s.st === 'watch' || s.st === 'call' || s.st === 'ems') && (H1.guests.length === 0 || H1.guests.some(g => g === 'flee' || g === 'cower')), { H0, H1 });
    ok('the hotel: a little later everyone\'s back at work, at their posts', H2.staff.every(s => s.st === 'ems' && !s.post && s.d < 1.2), H2);
  }

  // ----- 2. the pier: the same out on the deck: the operators and vendors duck, the crowd scatters; back after -----
  if (want('pier')) {
    await ev(() => { window.__cb.Time.hour = 15; });
    await tp(831.5, 995, 0); await step(10);
    await tp(831.5, 1030, 0); await step(4);
    const info = () => ev(() => {
      const cb = window.__cb, Pr = cb.Pier;
      const crowd = cb.Peds.list.filter(p => p.tag === 'pier' && !Pr.staff.some(s => s.p === p));
      return {
        staff: Pr.staff.map(s => ({ role: s.role, st: s.p.state, mind: !!(s.p.mind && s.p.mind.scripted), d: +Math.hypot(s.p.x - s.at.x, s.p.z - s.at.z).toFixed(2) })),
        crowd: crowd.length, minds: crowd.filter(p => p.mind).length, flee: crowd.filter(p => p.state === 'flee' || p.state === 'cower').length,
      };
    });
    const P0 = await info();
    await ev(() => { const cb = window.__cb, P = cb.Player; cb.Brain.hear('gunshot', P.x, P.z, { by: P }); });
    await step(1.5);
    const P1 = await info();
    await hud(false); await ev(() => { const c = window.__cb.camera; c.position.set(845, 9, 1010); c.lookAt(831, 1, 1040); }); await shot('pier-shot'); await hud(true);
    await step(50);
    const P2 = await info();
    ok('the pier: the staff and the crowd have minds (the riders don\'t: they\'re strapped in); a shot and the crowd scatters, the staff duck',
      P0.staff.length >= 5 && P0.staff.every(s => s.mind) && P0.minds >= 3 && P1.flee >= 3 && P1.staff.some(s => s.st === 'cower'), { P0, P1 });
    ok('the pier: the operators and vendors back at their posts after', P2.staff.filter(s => s.st === 'ems' && s.d < 1.5).length >= P2.staff.length - 1, P2);
  }

  // ----- 2b. the supermarket: the cashiers at their tills, the baker; a shot inside; back at the tills after -----
  if (want('market')) {
    await ev(() => { window.__cb.Time.hour = 11; window.__cb.Police.reset(); });
    const M = await ev(() => { const M = window.__cb.City.markets[0]; return { doorX: M.doorX, z1: M.bldg.z1 }; });
    await tp(M.doorX, M.z1 - 3, Math.PI); await step(6);
    const info = () => ev(() => {
      const cb = window.__cb, K = cb.Market;
      return { staff: K.staff.map(s => ({ role: s.role, st: s.p.state, mind: !!(s.p.mind && s.p.mind.scripted), d: +Math.hypot(s.p.x - s.x, s.p.z - s.z).toFixed(2), post: !!s.p.post })) };
    });
    const K0 = await info();
    await ev(() => { const cb = window.__cb, P = cb.Player; cb.Brain.hear('gunshot', P.x, P.z, { by: P }); });
    await step(1.5);
    const K1 = await info();
    await step(45);
    const K2 = await info();
    ok('the supermarket: the cashiers and the baker have minds; a shot and they duck (or watch); later they\'re back at their tills',
      K0.staff.length >= 2 && K0.staff.every(s => s.mind) && K1.staff.some(s => s.st === 'cower' || s.st === 'watch' || s.st === 'call') && K2.staff.every(s => s.st === 'idle' && s.d < 1.0 && !s.post), { K0, K1, K2 });
  }

  // ----- 3. a nice car: people stop and stare, film it, say so; parked, some come over for a closer look -----
  if (want('cars')) {
    await ev(() => { window.__cb.Time.hour = 13; window.__cb.Police.reset(); });
    // (a quiet block in the Old Quarter: a row of people on the sidewalk)
    const X = 5 * 80 + 40, Z = 6 * 80 - 7 - 2.5;
    await tp(X, Z - 3, 0); await step(2);
    const S0 = await ev(([X, Z]) => {
      const cb = window.__cb;
      for (const p of cb.Peds.list.slice()) if (Math.hypot(p.x - X, p.z - Z) < 40) p.remove();
      const L = [];
      for (let k = 0; k < 8; k++) { const p = cb.Peds.spawnAt(X - 14 + k * 4, Z - 0.6, { h: Math.PI / 2 * (k % 2 ? 1 : -1), state: 'idle', pers: { brave: 0.5, temper: 0.4, curious: 0.95, chatty: 0.6 } }); p.timer = 1e9; p.wantH = 0; p.h = 0; L.push(p); }
      window.__crowd = L;
      const v = cb.Vehicles.spawn('hyper', X, Z + 4.5, Math.PI / 2, { color: '#d8263a' }); v.asleep = false; window.__car = v;
      cb.Game.enterVehicle(v); cb.Player.vehicle = v;
      cb.Brain.stats.admired = 0;
      return { n: L.length, car: v.t.name };
    }, [X, Z]);
    await step(4);
    const C1 = await ev(() => { const cb = window.__cb; return { admired: cb.Brain.stats.admired || 0, react: window.__crowd.filter(p => p.mind && p.mind.react && p.mind.react.kind === 'admire').length, film: window.__crowd.filter(p => p.state === 'film').length, watch: window.__crowd.filter(p => p.state === 'watch').length }; });
    const B1 = await barks();
    await hud(false); await ev(([X, Z]) => { const c = window.__cb.camera; c.position.set(X + 9, 2.4, Z + 9); c.lookAt(X, 1.2, Z); }, [X, Z]); await shot('nice-car'); await hud(true);
    ok('a nice car (the ' + S0.car + '): people stop and stare, film it, say so', C1.admired >= 2 && C1.react >= 2 && B1.some(t => /look at that|car|fortune|house|picture|Dream|Who drives/i.test(t)), { C1, B1 });
    // (parked, you out of it and walking off: some come over for a closer look)
    await ev(() => { const cb = window.__cb, v = window.__car; v.vx = v.vz = 0; cb.Game.finishExit(v, v.x + 12, v.z + 9, 0); });
    const again = () => ev(() => { for (const p of window.__crowd) { if (p.removed) continue; if (p.mind) { p.mind.carT = -999; p.mind.react = null; } if (!(p.job && p.job.admire)) { p.state = 'idle'; p.timer = 1e9; p.filmAt = null; } } });
    let closer = 0;
    for (let k = 0; k < 9 && !closer; k++) { if (k % 3 === 0) await again(); await step(1.5); closer = await ev(() => window.__crowd.filter(p => (p.job && p.job.admire) || (p.filmAt === window.__car && Math.hypot(p.x - window.__car.x, p.z - window.__car.z) < 4)).length); }
    await step(5);
    const C2 = await ev(() => { const v = window.__car; return { near: window.__crowd.filter(p => Math.hypot(p.x - v.x, p.z - v.z) < 4.2).length }; });
    ok('a nice car parked: some come over for a closer look', closer >= 1 && C2.near >= 1, { closer, C2 });
    await ev(() => { const cb = window.__cb; for (const p of window.__crowd) if (!p.removed) p.remove(); const v = cb.Player.vehicle; if (v) cb.Game.finishExit(v, v.x, v.z - 4, 0); if (!window.__car.removed) window.__car.remove(); });
  }

  // ----- 4. a car taken from its driver: the timid panic and run (and call it in), the hot-headed run after it -----
  if (want('jack')) {
    await ev(() => { window.__cb.Time.hour = 13; window.__cb.Police.reset(); });
    const X = 5 * 80 + 40, Z = 6 * 80 - 7 + 3.2;
    await tp(X, Z - 6, 0); await step(1);
    const run = async (mad) => {
      await ev(([X, Z, mad]) => {
        const cb = window.__cb;
        const v = cb.Vehicles.spawn('sedan', X, Z, Math.PI / 2, {}); v.asleep = false;
        const p = cb.Peds.ejectDriver(v);
        if (p.mind) { p.mind.pers.temper = mad ? 0.9 : 0.1; p.mind.pers.brave = mad ? 0.9 : 0.1; } p.tough = !!mad;
        cb.Game.enterVehicle(v); cb.Player.x = v.x; cb.Player.z = v.z;
        window.__jv = v; window.__jp = p;
      }, [X, Z, mad]);
      // (the car creeps off down the street while they get up; then it goes)
      const seq = [], move = sp => ev((sp) => { const v = window.__jv; v.vx = sp; v.vz = 0; v.x += sp * 0.25; window.__cb.Player.x = v.x; window.__cb.Player.z = v.z; return window.__jp.state; }, sp);
      let up = 0, st = '';
      for (let k = 0; k < 80; k++) {
        await step(0.25);
        st = await move(up ? 8 : 1.5);
        if (seq[seq.length - 1] !== st) seq.push(st);
        if (!up && st !== 'fly' && st !== 'down' && st !== 'getup') up = k;
        if (up && (st === 'call' || st === 'flee' || st === 'fight' || st === 'idle' || k - up > 60)) break;
      }
      const r = await ev(() => { const p = window.__jp; return { st: p.state, react: p.mind && p.mind.react && p.mind.react.kind, calls: window.__cb.Brain.calls.filter(c => c.p === p).length, d: Math.round(Math.hypot(p.x - window.__jv.x, p.z - window.__jv.z)) }; });
      r.seq = seq.join('>');
      return r;
    };
    const J1 = await run(true); const B2 = await barks();
    await hud(false); await ev(() => { const cb = window.__cb, p = window.__jp, c = cb.camera; c.position.set(p.x - 6, 2.4, p.z - 5); c.lookAt(p.x + 3, 1.2, p.z); }); await shot('chasing-the-car'); await hud(true);
    ok('a driver you pull out who\'s hot-headed gets up and runs after the car, shouting; then gives up and calls it in',
      /getup>chase/.test(J1.seq) && (J1.st === 'call' || J1.calls >= 1) && B2.some(t => /my car|Get back|Thief|stop him|Get out/i.test(t)), { J1, B2 });
    await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; if (v) cb.Game.finishExit(v, v.x, v.z - 4, 0); if (!window.__jp.removed) window.__jp.remove(); if (!window.__jv.removed) window.__jv.remove(); cb.Brain.calls.length = 0; });
    await tp(X, Z - 6, 0); await step(0.5);
    const J2 = await run(false); const B3 = await barks();
    ok('a timid one panics and runs ("Take it!"), and calls it in once clear', (J2.st === 'flee' || J2.st === 'call') && B3.some(t => /Take it|hurt me|Oh my God|help|My car/i.test(t)), { J2, B3 });
    await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; if (v) cb.Game.finishExit(v, v.x, v.z - 4, 0); if (!window.__jp.removed) window.__jp.remove(); if (!window.__jv.removed) window.__jv.remove(); cb.Brain.calls.length = 0; });
  }

  // ----- 5. a parked car taken in front of people: they say so, some call it in; its owner turns up -----
  if (want('owner')) {
    await ev(() => { window.__cb.Time.hour = 13; window.__cb.Police.reset(); });
    const X = 5 * 80 + 40, Z = 6 * 80 - 7 - 2.5;
    await tp(X, Z - 3, 0); await step(1);
    await ev(([X, Z]) => {
      const cb = window.__cb;
      for (const p of cb.Peds.list.slice()) if (Math.hypot(p.x - X, p.z - Z) < 40) p.remove();
      const L = []; for (let k = 0; k < 5; k++) { const p = cb.Peds.spawnAt(X - 8 + k * 4, Z - 0.6, { h: 0, state: 'idle', pers: { brave: 0.6, temper: 0.5, curious: 0.7, chatty: 0.8 } }); p.timer = 1e9; L.push(p); }
      window.__crowd = L;
      const v = cb.Vehicles.spawn('sedan', X, Z + 4.4, Math.PI / 2, { parked: true }); v.alarm = false; window.__pv = v;
      cb.Brain.stats.owners = 0; cb.Brain.incidents.length = 0;
      cb.Player.place(v.x, v.z - 2.2, Math.PI / 2);
      cb.Game.enterVehicle(v);
      if (!cb.Brain.stats.owners) cb.Brain.carOwner(v);
    }, [X, Z]);
    await step(2);
    const O1 = await ev(() => {
      const cb = window.__cb, B = cb.Brain, own = cb.Peds.list.find(p => p.jacked === null && p.mind && Math.hypot(p.x - window.__pv.x, p.z - window.__pv.z) < 20 && !window.__crowd.includes(p));
      return { owners: B.stats.owners || 0, theft: B.incidents.filter(s => s.kind === 'theft').length, reacting: window.__crowd.filter(p => p.mind && p.mind.react).length, owner: own ? own.state : null };
    });
    const B4 = await barks();
    ok('a parked car taken in front of people: they see it and say so (some call it in), and its owner turns up shouting',
      O1.theft === 1 && O1.reacting >= 2 && O1.owners === 1 && B4.some(t => /my car|stealing|not his car|Hey/i.test(t)), { O1, B4 });
    await ev(() => { const cb = window.__cb; for (const p of window.__crowd) if (!p.removed) p.remove(); const v = cb.Player.vehicle; if (v) cb.Game.finishExit(v, v.x, v.z - 4, 0); if (!window.__pv.removed) window.__pv.remove(); cb.Police.reset(); cb.Brain.calls.length = 0; });
  }

  // ----- 6. gossip: friends who stop to chat talk about what they saw -----
  if (want('gossip')) {
    const G = await ev(() => {
      const cb = window.__cb, B = cb.Brain, P = cb.Player;
      const a = cb.Peds.spawnAt(P.x + 3, P.z, { h: 0, state: 'idle' }), b = cb.Peds.spawnAt(P.x + 4, P.z, { h: Math.PI, state: 'idle' });
      a.mind.saw = { kind: 'carjack', t: B.now() }; b.mind.sawCar = { name: 'Vantor Apex', t: B.now() };
      const Gp = { m: [a, b] }; const lines = [];
      for (let k = 0; k < 12; k++) lines.push(cb.SmallTalk.pick(Gp)[0]);
      a.remove(); b.remove();
      return lines;
    });
    ok('gossip: friends talk about what they saw today (a car taken, a Vantor Apex) as well as the everyday', G.some(l => /pulled a driver|took it/i.test(l)) && G.some(l => /Vantor Apex/.test(l)), G.slice(0, 6));
  }
  const errs = await ev(() => (window.__errs || []).length);
  console.log(`MINDS ${checks.filter(c => c[1]).length}/${checks.length} passed`, errs ? `errors ${errs}` : '');
}
