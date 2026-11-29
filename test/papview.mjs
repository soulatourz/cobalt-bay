// ---------- V210: paparazzi work for The Daily Splash ----------
// node test/play.mjs papview
export async function papview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__says = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = (w, l) => window.__says.push(w + ': ' + l); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.Save.d.settings.tips = false; cb.Time.hour = 13; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.Save.d.cash = 1000;
    // (well away from the Coral Crown, on the boulevard)
    cb.Player.place(410, 950, Math.PI / 2);
  });
  await step(0.5);
  // ---- the tip, from the phone ----
  const a = await ev(() => {
    const cb = window.__cb, Pp = cb.Paps, rows = [];
    Pp.phoneRow({ closePhone() {} }, {}, (o, d) => rows.push([o.text, !!o.dis, d]));
    const row = rows.find(r => /Daily Splash/.test(r[0]));
    const started = Pp.start({ scene: 'hotel', star: 0, want: 'date' }), J = Pp.job;
    const rows2 = []; Pp.phoneRow({ closePhone() {} }, {}, (o, d) => rows2.push(o.text));
    return { row, started, star: J && J.star.name, where: J && J.spot.where, want: J && J.want.id, d: J && Math.round(Math.hypot(J.spot.x - cb.Player.x, J.spot.z - cb.Player.z)), area: Pp.area(), wp: !!(cb.Game.waypoint && cb.Game.waypoint.paps), blip: cb.Missions.blips().some(b => /Splash tip/.test(b.name || '')), say: window.__says.slice(-1)[0], rows2 };
  });
  ok('the phone: the Daily Splash tips you off (who, roughly where as a circle on the map, what the editor wants)', a.row && !a.row[1] && a.started && a.d > 220 && a.area && a.area.r > 30 && a.wp && a.blip && /Vonnie/.test(a.say || '') && /Tiffani Vane/.test(a.say || '') && /Coral Crown/.test(a.say || '') && /mystery date/.test(a.say || '') && a.rows2.some(t => /drop this tip/.test(t)), a);
  // ---- there: the star, the company, the muscle, the car ----
  await ev(() => { const cb = window.__cb, s = cb.Paps.job.spot; cb.Player.place(s.x - 26, s.z, Math.PI / 2); });
  await step(1.5);
  const b = await ev(() => {
    const cb = window.__cb, J = cb.Paps.job, c = J.c, v = J.suv;
    window.__suv0 = v && { x: v.x, z: v.z };
    return { built: J.built, stage: J.stage, star: c && !c.removed && c.look.shirt, date: !!(J.d && !J.d.removed), dateK: J.dateK, guards: J.g.length, suits: J.g.every(g => g.look.jacket && g.look.jacketCol === '#121316' && g.tough && g.maxHp === 150 && !g.gunType), suv: v && v.type, mission: v && v.missionCar, driver: !!(v && v.drvLook), suvD: v && Math.round(Math.hypot(v.x - J.spot.x, v.z - J.spot.z)), seen: J.seen, area: cb.Paps.area(), toast: window.__toasts.slice(-1)[0] };
  });
  ok('there: the star with the mystery date, one or two bodyguards in dark suits (no guns), a dark SUV at the curb; spotted, the circle goes', b.built && b.stage === 'scene' && b.star === '#ff5fa2' && b.date && b.dateK && b.guards >= 1 && b.suits && b.suv === 'suv' && b.mission && b.driver && b.suvD < 60 && b.seen && !b.area && /Tiffani Vane/.test(b.toast || ''), b);
  // a picture of the scene
  await ev(() => { const cb = window.__cb, J = cb.Paps.job, c = J.c, o = J.spot.out; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(c.x + Math.sin(o + 0.5) * 9, c.y + 2.4, c.z + Math.cos(o + 0.5) * 9); C.lookAt(c.x, c.y + 1.1, c.z); C.updateMatrixWorld(); }; });
  await step(0.05); await shot('pap-scene');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  // where to stand: a way out from the star with a clear line (no wall, nobody of theirs in it)
  await ev(() => {
    const cb = window.__cb, Pp = cb.Paps, J = Pp.job, c = J.c, o = J.spot.out;
    let best = null;
    for (const da of [0, -0.5, 0.5, -1, 1, -1.4, 1.4, -2, 2]) {
      const h = o + da, x = c.x + Math.sin(h) * 22, z = c.z + Math.cos(h) * 22;
      if (!cb.lineOfSight(x, z, c.x, c.z) || !cb.pointFree(x, z, 0.5)) continue;
      if (Pp.blocker({ x, y: c.y + 1.7, z }, { x: c.x, y: c.y + 1.6, z: c.z, p: c })) continue;
      best = h; break;
    }
    window.__papH = best === null ? o : best;
  });
  // the lens: the player out there, the camera open, zoomed and aimed at the face
  const place = (dist) => ev((dist) => { const cb = window.__cb, c = cb.Paps.job.c, h = window.__papH; cb.Player.place(c.x + Math.sin(h) * dist, c.z + Math.cos(h) * dist, h + Math.PI); }, dist);
  const facing = (toward) => ev((toward) => { const cb = window.__cb, J = cb.Paps.job, c = J.c, P = cb.Player, h = Math.atan2(P.x - c.x, P.z - c.z); J.faceH = toward ? h : h + Math.PI; J.faceT = 999; }, toward);
  const lens = async (zoom, off = 0) => {
    await ev(() => window.__cb.Photo.open());
    await step(0.05);
    await ev(([zoom, off]) => {
      const cb = window.__cb, Pp = cb.Paps, Ph = cb.Photo, P = cb.Player, v = P.vehicle, T = Pp.face();
      Pp.zoom = zoom;
      const ex = v ? v.cx : P.x, ez = v ? v.cz : P.z, ey = v ? v.y + 1.35 : P.y + 1.62 * ((P.look && P.look.height) || 1);
      Ph.yaw = Math.atan2(-(T.x - ex), -(T.z - ez)) + off;
      Ph.pitch = 0.12 + Math.atan2(ey - T.y, Math.hypot(T.x - ex, T.z - ez));
    }, [zoom, off]);
    await step(0.05);
  };
  const take = () => ev(() => { const cb = window.__cb, Pp = cb.Paps, J = Pp.job; cb.Photo.take(); const el = document.querySelector('#photo .papV'); return { last: J.last, best: J.best && J.best.pay, shots: J.shots, alert: +J.alert.toFixed(2), warned: J.warned, fight: J.fight, ui: el && el.textContent, cap: cb.Photo.shot && cb.Photo.shot.caption }; });
  const close = () => ev(() => window.__cb.Photo.close());
  await place(22);
  await facing(true);
  await step(1);
  await lens(6);
  await shot('pap-lens');
  const c = await take();
  await shot('pap-preview');
  await close();
  ok('a good shot (in frame, 22 m out on the long lens, clear, facing you, the date in it too) pays well, and from out there nobody notices', c.last && c.last.ok && c.last.met && c.last.pay >= 800 && c.best === c.last.pay && !c.warned && c.alert < 1 && /would pay/.test(c.ui || '') && /Tiffani Vane/.test(c.cap || ''), c);
  // the bad ones: turned away, the lens off to the side, no zoom from out there
  await facing(false);
  await step(1);
  await lens(6);
  const d1 = await take(); await close();
  await facing(true);
  await step(1);
  await lens(6, 0.9);
  const d2 = await take(); await close();
  await lens(1);
  const d3 = await take(); await close();
  ok('bad shots don\'t count: facing away, not in the frame, too far without the zoom', !d1.last.ok && /facing away/.test(d1.last.why) && !d2.last.ok && /not in the frame/.test(d2.last.why) && !d3.last.ok && /too far/.test(d3.last.why) && d3.best === c.best && d3.shots === 4 && !d3.warned && /No good/.test(d1.ui || ''), { d1: d1.last, d2: d2.last, d3: d3.last, best: d3.best });
  // ---- too close: a warning, then they come at you ----
  const g0 = await ev(() => { const cb = window.__cb, J = cb.Paps.job, g = J.g[0], P = cb.Player; return Math.hypot(g.x - P.x, g.z - P.z); });
  await place(7);
  const g1 = await ev(() => { const cb = window.__cb, J = cb.Paps.job, g = J.g[0], P = cb.Player; return Math.hypot(g.x - P.x, g.z - P.z); });
  await step(2.5);
  const e = await ev(() => {
    const cb = window.__cb, J = cb.Paps.job, g = J.g[0], c = J.c, P = cb.Player, ux = P.x - c.x, uz = P.z - c.z, ul = Math.hypot(ux, uz), away = Math.atan2(-ux, -uz);
    return { warned: J.warned, fight: J.fight, alert: +J.alert.toFixed(2), gd: +Math.hypot(g.x - P.x, g.z - P.z).toFixed(1), between: +Math.hypot(g.x - (c.x + ux / ul * 2.2), g.z - (c.z + uz / ul * 2.2)).toFixed(2), turned: J.glance || Math.cos(c.standH - away) > 0.9, barks: cb.Brain.barkLog.slice(-4).map(b => b.text), toast: window.__toasts.slice(-2) };
  });
  ok('get close and the bodyguards notice: "No photos!", one steps in between, the star turns away', e.warned && !e.fight && e.barks.some(t => /No photos|No pictures|Camera down|Not today/.test(t)) && e.between < 0.8 && e.gd < g1 && e.turned && e.toast.some(t => /seen you/.test(t)), { e, g0: +g0.toFixed(1), g1: +g1.toFixed(1) });
  await ev(() => { window.__cb.Player.health = 100; });
  await lens(2);
  const f0 = await take(); await close();
  await step(1.5);
  const f = await ev(() => { const cb = window.__cb, J = cb.Paps.job, P = cb.Player; return { fight: J.fight, states: J.g.map(g => g.state), fair: J.g.every(g => g.fairGame), guns: J.g.some(g => g.gunType), near: Math.min(...J.g.map(g => Math.hypot(g.x - P.x, g.z - P.z))).toFixed(1), hp: P.health, stage: J.stage, hurry: J.hurry, run: !!(J.c.removed || (J.c.target && J.c.target.run)), barks: cb.Brain.barkLog.slice(-5).map(b => b.text) }; });
  ok('keep shooting and they come at you with their fists (no guns), and the star runs for the SUV', f0.fight && f.fight && f.states.some(s => s === 'fight') && f.fair && !f.guns && +f.near < 3.5 && f.stage !== 'scene' && f.hurry && f.run, { f0: { fight: f0.fight, last: f0.last }, f });
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x + 5, P.y + 2.6, P.z + 5); C.lookAt(P.x, P.y + 1, P.z); C.updateMatrixWorld(); }; });
  await step(0.05); await shot('pap-scuffle');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  // (out of the scuffle, to watch them go)
  await ev(() => { const cb = window.__cb, c = cb.Paps.job.c, h = window.__papH; cb.Player.health = 100; cb.Player.place(c.x + Math.sin(h) * 40, c.z + Math.cos(h) * 40, h + Math.PI); });
  let g = null;
  for (let k = 0; k < 24; k++) { await step(0.5); g = await ev(() => { const cb = window.__cb, J = cb.Paps.job; if (!J) return { gone: true }; const v = J.suv; return { stage: J.stage, inCar: !!J.inCar, pax: !!(v && v.paxLook && v.paxLook === J.c.look), mode: v && v.ai && v.ai.mode, sp: v ? +v.speed.toFixed(1) : 0, moved: v ? Math.round(Math.hypot(v.x - window.__suv0.x, v.z - window.__suv0.z)) : 0, ai: v && v.ai && { arrived: v.ai.arrived, seg: v.ai.seg, n: v.ai.route.length, stuck: +(v.ai.stuck || 0).toFixed(1), wait: +(v.ai.wait || 0).toFixed(1), rev: v.ai.rev > 0, ob: v.ai.lastOb ? (v.ai.lastOb.o.isPlayer || v.ai.lastOb.o === cb.Player ? 'player' : v.ai.lastOb.o.t ? 'car' : 'ped') : null }, toast: window.__toasts.slice(-1)[0] }; }); if (g.stage === 'away' && g.moved > 12) break; }
  ok('the star gets in the SUV and it pulls away (a chase for a shot through the window)', g.stage === 'away' && g.inCar && g.pax && g.mode === 'route' && g.moved > 12 && /window/.test(g.toast || ''), g);
  // ---- the chase: alongside, a shot through the window ----
  await ev(() => { const cb = window.__cb, v = cb.Paps.job.suv, sx = -Math.cos(v.h), sz = Math.sin(v.h), x = v.x + sx * 5.5, z = v.z + sz * 5.5; const car = cb.Vehicles.spawn('sedan', x, z, v.h); car.counted = true; cb.Game.enterVehicle(car); window.__papCar = car; });
  await lens(2);
  await shot('pap-window');
  const w = await take(); await close();
  ok('alongside the SUV: a shot of the star through the window counts', w.last && w.last.ok && w.last.window && w.last.pay >= 300, w);
  // ---- selling it: the money, the feed, the count ----
  const s = await ev(() => {
    const cb = window.__cb, Pp = cb.Paps, J = Pp.job, best = J.best, c0 = cb.Save.d.cash, rows = [];
    Pp.phoneRow({ closePhone() {} }, {}, (o, d) => rows.push(o));
    const row = rows.find(o => /send your shot/.test(o.text)); if (row) row.fn();
    const post = cb.Feed.S().posts[0], S = cb.Save.d.paps;
    return { row: row && row.text, pay: best.pay, paid: cb.Save.d.cash - c0, job: !!Pp.job, sold: S && S.sold, earned: S && S.earned, tips: S && S.tips, mine: post && post.mine, img: !!(post && post.img), text: post && post.text, big: window.__bigs.slice(-1)[0] };
  });
  ok('send the best shot to the Splash from the phone: paid, on your Flash feed, and the count saved', s.row && s.paid === s.pay && s.pay >= 800 && !s.job && s.sold === 1 && s.earned === s.pay && s.tips === 1 && s.mine && s.img && /Tiffani Vane/.test(s.text || '') && /Sold to The Daily Splash/.test(s.big || ''), s);
  // ---- an embarrassing moment comes along; then getting hurt (or cuffed) ends the job ----
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); if (window.__papCar && !window.__papCar.removed) window.__papCar.remove(); cb.Player.health = 100; const H = cb.City.places.hotel; cb.Player.place(H.x - 30, H.z + 4, Math.PI / 2); cb.Paps.start({ scene: 'hotel', star: 3, want: 'oops', any: true }); });
  await step(1);
  await ev(() => { window.__cb.Paps.job.oopsT = 0.2; });
  await step(0.5);
  const h0 = await ev(() => { const cb = window.__cb, J = cb.Paps.job; return { star: J.star.name, built: J.built, oops: J.oops > 0, what: J.oopsTxt, barks: cb.Brain.barkLog.slice(-2).map(b => b.text) }; });
  await ev(() => { const cb = window.__cb; cb.Paps.attack(); cb.Player.health = 20; });
  await step(0.3);
  const h1 = await ev(() => ({ job: !!window.__cb.Paps.job, big: window.__bigs.slice(-1)[0] }));
  await ev(() => { const cb = window.__cb; cb.Player.health = 100; cb.Paps.start({ scene: 'hotel', star: 1, want: 'face', any: true }); });
  await step(0.5);
  await ev(() => { window.__cb.Game.over = true; });
  await step(0.1);
  const h2 = await ev(() => { const cb = window.__cb, j = !!cb.Paps.job; cb.Game.over = false; return { job: j, sold: cb.Save.d.paps.sold }; });
  ok('an "embarrassing" tip gets its moment; getting hurt in the scuffle (or cuffed) ends the job, pictures and all', h0.built && h0.oops && h0.barks.length > 0 && !h1.job && /hurt/.test(h1.big || '') && !h2.job && h2.sold === 1, { h0, h1, h2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
