// ---------- V58: your helicopter on dates ----------
// At your party: "Want to see the city from my helicopter?", out of the house to the pad together, she gets in the
// other front seat, off the ground, a while over the city, back down on the pad, in at your front door and the
// morning. Then a helicopter ride asked for on the phone: picked up in the helicopter outside her place (she waits
// while you're up, gets in once you're down), the ride, and set down outside her place again. The rules (which
// helicopters, not on a roof), the save, and where the party on the water is.
export async function helidate({ page, ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  const until = async (fn, max = 20, dt = 0.25) => { for (let t = 0; t < max; t += dt) { const r = await ev(fn); if (r) return r; await step(dt); } return await ev(fn); };
  const hud = (on) => ev(on => { document.getElementById('hud').hidden = !on; }, on);
  // walking: the player along a path (and whoever's with you comes along)
  const walk = async (pts, sp = 4) => {
    let far = 0;
    for (const [tx, tz] of pts) {
      for (let i = 0; i < 400; i++) {
        const r = await ev(([tx, tz, sp]) => {
          const cb = window.__cb, P = cb.Player, dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
          const D = cb.Dating.date, q = D && D.p, f = q ? Math.hypot(q.x - P.x, q.z - P.z) : 0;
          if (d < 0.3) return { at: true, f };
          const s = Math.min(d, sp * 0.1), h = Math.atan2(dx, dz);
          P.place(P.x + dx / d * s, P.z + dz / d * s, h, P.y); cb.CameraRig.yaw = h + Math.PI;
          return { at: false, f };
        }, [tx, tz, sp]);
        far = Math.max(far, r.f);
        if (r.at) break;
        await step(0.1);
      }
    }
    return far;
  };
  const heli = () => ev(() => { const cb = window.__cb, v = [...cb.Homes.cars.values()].find(v => v.type === 'privheli' && !v.removed); return v ? v.id : null; });
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 19.2; cb.Time.speed = 0;
    cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
  });
  // ----- your party: one of the guests -----
  const E = await ev(() => { const E = window.__cb.EST; return { x: (E.dance.x0 + E.dance.x1) / 2, z: (E.dance.z0 + E.dance.z1) / 2, pad: E.pad, front: E.front }; });
  await tp(E.x, E.z + 5, Math.PI);
  await step(2);
  await ev(() => window.__cb.Homes.startParty());
  await step(1.5);
  const gid = await ev(() => {
    const cb = window.__cb, L = cb.Homes.party.guests.filter(g => g.look.fem && g.dancer && !g.removed);
    // (the one nearest the front door)
    L.sort((a, b) => b.x - a.x);
    const g = L[0];
    cb.Player.place(g.x - Math.sin(g.partyH) * 1.4, g.z - Math.cos(g.partyH) * 1.4, g.partyH, g.y);
    cb.CameraRig.yaw = g.partyH + Math.PI;
    for (const q of cb.Homes.party.guests) if (q !== g && Math.hypot(q.x - g.x, q.z - g.z) < 2.2) { q.x += 3; }
    return g.id;
  });
  await step(0.5);
  await press('KeyY');
  await step(0.8);
  const opt = (re) => ev(re => window.__cb.Dating.talk.opts.findIndex(o => new RegExp(re).test(o.text)) + 1, re);
  const key = (n) => 'Digit' + (n % 10);
  await ev(() => { window.__cb.Dating.talk.rap = 85; });
  await press(key(await opt('number'))); await step(1.4);
  const T = await ev(() => { const T = window.__cb.Dating.talk; return T && { opts: T.opts.map(o => o.text), keys: [...document.querySelectorAll('#tkOpts .key')].map(k => k.textContent), mode: T.mode }; });
  const fit = await ev(() => { const r = document.getElementById('talk').getBoundingClientRect(), b = [...document.querySelectorAll('#tkOpts .tkOpt')].pop().getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), last: Math.round(b.bottom), h: innerHeight }; });
  ok('at your party, once she\'s given you her number: "Want to go up in my helicopter?" (ten things to say: 1 to 9, and 0, all on screen)', T && T.opts.some(o => /helicopter/.test(o)) && T.opts.length === 10 && T.keys[9] === '0' && T.opts.some(o => /rest of the house/.test(o)) && fit.top >= 0 && fit.last <= fit.h, { T, fit });
  await hud(true); await shot('party-ask');
  await press(key(await opt('helicopter')));
  const D0 = await until(() => { const cb = window.__cb, D = cb.Dating.date; return D && !cb.Dating.talk ? { act: D.act, dest: D.dest, party: D.party, p: D.p && D.p.id, st: D.p && D.p.state, guest: cb.Homes.party.guests.some(g => g.id === D.p.id), wp: cb.Game.waypoint && cb.Game.waypoint.name, wpd: cb.Game.waypoint ? +Math.hypot(cb.Game.waypoint.x - cb.EST.pad.x, cb.Game.waypoint.z - cb.EST.pad.z).toFixed(1) : null, obj: document.getElementById('dcObj').textContent } : null; }, 8, 0.25);
  ok('she says yes: the helicopter ride, her with you, your helicopter on the map', D0 && D0.act === 'fly' && D0.dest === 'fly' && D0.party && D0.p === gid && D0.st === 'date' && !D0.guest && D0.wpd !== null && D0.wpd < 3 && /helicopter/.test(D0.obj), D0);
  // ----- out of the house to the pad -----
  const hid = await heli();
  const pilot = await ev((id) => { const v = window.__cb.Vehicles.list.find(v => v.id === id); const [x, z] = v.local(2.1, 0.6); return { x, z }; }, hid);
  const farA = await walk([[E.front.x - 2.5, E.front.z], [E.front.x + 2.5, E.front.z]], 3.6);
  await step(0.3);
  const pd = await ev(() => document.getElementById('prompt').textContent);
  ok('out of the front door on the way to the helicopter: no "invite her in" (that\'s not what you\'re here for)', !/Invite/.test(pd), pd);
  const far = Math.max(farA, await walk([[E.front.x + 6, E.front.z + 8], [pilot.x, pilot.z]], 3.6));
  const W = await ev(() => { const cb = window.__cb, D = cb.Dating.date, P = cb.Player; return { d: +Math.hypot(D.p.x - P.x, D.p.z - P.z).toFixed(1), her: D.her }; });
  ok('out of the house and over to the pad, she comes with you', W.d < 5 && far < 9, { W, far });
  await ev((id) => { const cb = window.__cb, v = cb.Vehicles.list.find(v => v.id === id); cb.Game.enterVehicle(v); }, hid);
  const t0 = await ev(() => window.__cb.Game.time);
  const B = await until(() => { const cb = window.__cb, D = cb.Dating.date, v = cb.Player.vehicle; return D && D.car && D.car === v ? { pax: !!v.paxLook, t: cb.Game.time, obj: document.getElementById('dcObj').textContent, wp: !!(cb.Game.waypoint && cb.Game.waypoint.date) } : null; }, 30, 0.25);
  ok('you get in, and she gets in the other front seat (the marker gone)', B && B.pax && B.t - t0 < 15 && !B.wp && /Take off|Fly/.test(B.obj), B && { ...B, took: +(B.t - t0).toFixed(1) });
  await step(2.6);
  const rid = await ev(() => { const v = window.__cb.Player.vehicle; return { rider: !!(v.pax && v.pax.slot >= 0), sub: document.getElementById('subtitle').textContent }; });
  ok('she\'s sitting beside you (drawn in the left seat), and has something to say about it', rid.rider && /helicopter|coming|happening/i.test(rid.sub), rid);
  // the cockpit, from outside the glass
  await hud(false);
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, c = cb.camera; const [x, z] = v.local(-0.6, 5.4); c.position.set(x, v.y + 2.0, z); const [lx, lz] = v.local(0, 1.4); c.lookAt(lx, v.y + 1.45, lz); c.fov = 40; c.updateProjectionMatrix(); });
  await shot('cockpit');
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, c = cb.camera; const [x, z] = v.local(-3.2, 2.6); c.position.set(x, v.y + 1.7, z); const [lx, lz] = v.local(0, 1.2); c.lookAt(lx, v.y + 1.4, lz); c.fov = 45; c.updateProjectionMatrix(); });
  await shot('cockpit-side');
  await ev(() => { const c = window.__cb.camera; c.fov = 60; c.updateProjectionMatrix(); });
  await hud(true);
  // ----- off the ground -----
  const m0 = await ev(() => { const D = window.__cb.Dating.date; D.mood = 70; return D.mood; });
  await step(7, ['Space']);
  const up = await ev(() => { const cb = window.__cb, D = cb.Dating.date, v = cb.Player.vehicle; return { flown: D.flown, agl: +cb.Dating.agl(v).toFixed(1), flyT: +D.flyT.toFixed(1), mood: Math.round(D.mood), sub: document.getElementById('subtitle').textContent, obj: document.getElementById('dcObj').textContent }; });
  ok('off the ground: she loves it (or holds on to you)', up.flown && up.agl > 10 && up.flyT > 0 && up.mood > m0 && /Fly/.test(up.obj), { m0, up });
  await step(5, ['KeyW']);
  await step(2, ['KeyW', 'Space']);
  await shot('flying');
  await ev(() => { window.__cb.Dating.date.flyT = 79.6; });
  await step(1);
  const F = await ev(() => { const cb = window.__cb, D = cb.Dating.date; return { n: D.n, dest: D.dest, big: document.getElementById('big').textContent, tried: D.c.tried && D.c.tried.fly, mood: Math.round(D.mood), wp: cb.Game.waypoint && cb.Game.waypoint.name, obj: document.getElementById('dcObj').textContent }; });
  ok('a while over the city: "A helicopter ride", and then back to yours', F.n === 1 && F.dest === 'mine' && /helicopter ride/i.test(F.big) && F.tried && /your place/.test(F.obj), F);
  await shot('ride-done');
  // ----- back down on the pad -----
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, E = cb.EST; v.x = E.pad.x; v.z = E.pad.z; v.y = cb.groundHeight(v.x, v.z) + 5; v.vx = v.vz = v.vy = 0; v.h = E.pad.h; v.hD = v.h; });
  await until(() => window.__cb.Player.vehicle.onGround, 12, 0.5).then(() => {});
  for (let i = 0; i < 24; i++) { const g = await ev(() => window.__cb.Player.vehicle.onGround); if (g) break; await step(0.5, ['ShiftLeft']); }
  await step(1);
  const down = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { gnd: v.onGround, parked: cb.Dating.parked(v), sp: +v.speed.toFixed(2) }; });
  await ev(() => window.__cb.Game.exitVehicle(true));
  const out = await until(() => { const cb = window.__cb, D = cb.Dating.date; return D && D.p && D.p.state === 'date' && !D.car ? { her: D.her } : null; }, 6, 0.25);
  ok('set down on the pad, out you both get', down.gnd && out, { down, out });
  const far2 = await walk([[E.front.x + 6, E.front.z + 8], [E.front.x + 1.5, E.front.z]], 3);
  await step(0.6);
  const pe = await ev(() => document.getElementById('prompt').textContent);
  await press('KeyE');
  await step(1.6); await step(1.4); await step(1.4); await step(1.6);
  const N = await ev(() => { const cb = window.__cb, c = cb.Dating.people[0]; return { date: !!cb.Dating.date, party: !!cb.Homes.party, nights: c.nights, stage: c.stage, big: document.getElementById('big').textContent }; });
  ok('to your front door together, E: in you go; it fades to black, the next morning, the party over', /Invite/.test(pe) && !N.date && !N.party && N.nights === 1 && /next morning/i.test(N.big), { pe, far2, N });
  await step(2);
  // ----- a helicopter ride, asked for on the phone -----
  await ev(() => { const cb = window.__cb, c = cb.Dating.people[0]; cb.Time.hour = 15; c.lastDate = -99; c.rel = 60; c.declined = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  await press('KeyI'); await step(0.3);
  await press('Digit1'); await step(0.3);
  await press('Digit1'); await step(0.3);
  const A = await ev(() => { const P = window.__cb.Dating.ph; return P && { view: P.view, opts: P.opts.map(o => (o.dis ? '-' : '') + o.text), keys: [...document.querySelectorAll('#phScreen .key')].map(k => k.textContent) }; });
  const ai = A ? A.opts.indexOf('A helicopter ride') : -1;
  ok('the phone: "A helicopter ride" is a date to ask for (what\'s on now comes first)', A && A.view === 'acts' && ai >= 0 && A.opts.length <= 10 && !A.opts.slice(0, ai).some(o => o.startsWith('-')), A);
  await hud(false); await shot('phone-acts'); await hud(true);
  await ev(() => { window.__rnd = Math.random; Math.random = () => 0.5; });
  await press(key(ai + 1)); await step(1.6); await step(1.5);
  await ev(() => { Math.random = window.__rnd; });
  const C = await ev(() => { const cb = window.__cb, P = cb.Dating.ph, D = cb.Dating.date; return { msgs: P && P.msgs.map(m => m.text), date: D && { act: D.act, ph: D.ph } }; });
  ok('"Want to see the city from my helicopter?": she says yes, pick her up', C.msgs && C.msgs.some(m => /city from my helicopter/.test(m)) && C.date && C.date.act === 'fly' && C.date.ph === 'pickup', C);
  await press('Escape'); await step(0.2); await press('Escape'); await step(0.2);
  await ev(() => { if (window.__cb.Dating.ph) window.__cb.Dating.closePhone(); });
  // ----- pick her up in the helicopter: down in the street outside her place -----
  const home = await ev(() => window.__cb.Dating.people[0].home);
  const lz = await ev(([H]) => {
    const cb = window.__cb, out = H.h === 0 ? 1 : -1;
    for (let k = 6; k < 26; k += 0.5) { const x = H.ox, z = H.oz + out * k; if (cb.onRoad(x, z)) return { x: x + 9, z: z + out * 3, h: Math.PI / 2 }; }
    return { x: H.ox + 9, z: H.oz + out * 12, h: Math.PI / 2 };
  }, [home]);
  const hid2 = await ev(([x, z, h]) => {
    const cb = window.__cb, v = cb.Vehicles.list.find(v => v.type === 'privheli' && !v.removed && !v.dead);
    // (clear the street for it)
    for (const o of [...cb.Vehicles.list]) if (o !== v && !o.removed && Math.hypot(o.x - x, o.z - z) < 12) o.remove();
    cb.Player.place(x, z, h);
    v.x = x; v.z = z; v.h = h; v.hD = h; v.y = cb.groundHeight(x, z); v.vx = v.vz = v.vy = 0; v.onGround = true; v.asleep = false;
    cb.Game.enterVehicle(v); v.spool = 1;
    cb.CameraRig.yaw = h + Math.PI;
    return v.id;
  }, [lz.x, lz.z, lz.h]);
  const came = await until(() => { const D = window.__cb.Dating.date; return D && D.p ? { her: D.her } : null; }, 6, 0.25);
  // up before she's there: she waits
  await step(1.2, ['Space']);
  await step(1.4, ['Space']);
  const wt = await until(() => { const cb = window.__cb, D = cb.Dating.date, v = cb.Player.vehicle; return D && D.waitSaid ? { her: D.her, car: !!D.car, agl: +cb.Dating.agl(v).toFixed(1), sub: document.getElementById('subtitle').textContent } : null; }, 8, 0.25);
  const wt2 = await ev(() => { const cb = window.__cb, D = cb.Dating.date; return { car: !!D.car, her: D.her }; });
  for (let i = 0; i < 24; i++) { const g = await ev(() => window.__cb.Player.vehicle.onGround); if (g) break; await step(0.5, ['ShiftLeft']); }
  const in2 = await until(() => { const cb = window.__cb, D = cb.Dating.date; return D && D.car && D.car.id === cb.Player.vehicle.id ? { ph: D.ph, dest: D.dest, marker: !!(cb.Game.waypoint && cb.Game.waypoint.date) } : null; }, 30, 0.25);
  ok('pick her up in the helicopter: up off the ground she waits for you to land, then gets in', came && wt && !wt.car && wt.agl > 1 && !wt2.car && in2 && in2.ph === 'with' && in2.dest === 'fly' && !in2.marker, { came, wt, wt2, in2 });
  await hud(false);
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, c = cb.camera; const [x, z] = v.local(-7, 9); c.position.set(x, v.y + 3.2, z); const [lx, lz] = v.local(0, 0.5); c.lookAt(lx, v.y + 1.3, lz); c.fov = 50; c.updateProjectionMatrix(); });
  await shot('pickup-heli');
  await ev(() => { const c = window.__cb.camera; c.fov = 60; c.updateProjectionMatrix(); });
  await hud(true);
  await step(7, ['Space']);
  await ev(() => { window.__cb.Dating.date.flyT = 79.6; });
  await step(1);
  const F2 = await ev(() => { const D = window.__cb.Dating.date; return { n: D.n, dest: D.dest, flown: D.flown }; });
  ok('the ride over the city, then take her home', F2.n === 1 && F2.dest === 'home' && F2.flown, F2);
  // set down outside her place again
  await ev(([x, z, h]) => { const cb = window.__cb, v = cb.Player.vehicle; v.x = x; v.z = z; v.h = h; v.hD = h; v.y = cb.groundHeight(x, z) + 3; v.vx = v.vz = v.vy = 0; }, [lz.x, lz.z, lz.h]);
  for (let i = 0; i < 24; i++) { const g = await ev(() => window.__cb.Player.vehicle.onGround); if (g) break; await step(0.5, ['ShiftLeft']); }
  const dr = await until(() => { const D = window.__cb.Dating.date; return D && D.ph === 'door' && D.p ? { her: D.her } : null; }, 8, 0.25);
  ok('set down outside her place: she gets out and goes to her door', dr && dr.her === 'door', dr);
  await step(1.5);
  await hud(false); await shot('her-door'); await hud(true);
  await ev(() => { const cb = window.__cb; if (cb.Dating.date) cb.Dating.endDate('waved'); });
  // ----- the rules -----
  const R = await ev(() => {
    const cb = window.__cb, P = cb.Player, D = cb.Dating, o = {};
    const ah = cb.Vehicles.spawn('ah', P.x + 60, P.z + 60, 0), boat = cb.Vehicles.list.find(v => v.t.boat);
    o.ah = D.canRide(ah); o.boat = boat ? D.canRide(boat) : false; o.mine = D.canRide(P.vehicle);
    ah.remove();
    // a helicopter on a roof: not somewhere to get out
    const v = P.vehicle, y0 = v.y, g0 = v.onGround;
    v.onGround = true; v.y = cb.groundHeight(v.x, v.z) + 22; o.roof = D.parked(v);
    v.y = y0; v.onGround = g0;
    return o;
  });
  ok('who rides where: your helicopter yes; the attack helicopter (one seat behind the other) and boats no; a helicopter set down on a roof isn\'t somewhere to get out', R.mine && !R.ah && !R.boat && !R.roof, R);
  // ----- the save: numbers from before get a liking for a helicopter ride -----
  const S = await ev(() => { const cb = window.__cb, d = cb.Save.d.dating, c = d.people[0]; delete c.likes.fly; delete d.v58; void cb.Dating.S; return { fly: c.likes.fly, again: cb.Dating.flyLike(c.pid) }; });
  ok('an older save: everyone gets a liking for helicopter rides (the same one every time)', S.fly >= 0.95 && S.fly <= 1.45 && S.fly === S.again, S);
  // ----- where the party on the water is -----
  await ev(() => window.__cb.Game.exitVehicle(true));
  await step(1);
  const Hn = await ev(() => { const cb = window.__cb; delete cb.Save.d.hints.cruiseParty; cb.Marina.stats().cruises = 0; cb.Time.hour = 17.5; cb.Marina.tick = 0; cb.Marina.update(0.016); const el = document.getElementById('hint'); return { shown: !el.hidden, text: el.textContent }; });
  ok('the first evening the cruise is on: where the party on the water is', Hn.shown && /Lighthouse Marina/.test(Hn.text) && /5 to 9/.test(Hn.text), Hn);
  done();
}
