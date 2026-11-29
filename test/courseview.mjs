// ---------- V213: Cobalt Dunes Golf Club, the nine-hole course ----------
// node test/play.mjs courseview
export async function courseview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {};
    cb.Police.reset(); cb.Time.hour = 9; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.links = null;
    window.__toasts = []; const ot = cb.HUD.toast.bind(cb.HUD); cb.HUD.toast = (t, k) => { window.__toasts.push(t); ot(t, k); };
    window.__bigs = []; const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); };
    if (cb.Events) cb.Events.cool = 9999; if (cb.Hitch) cb.Hitch.t = 1e9; if (cb.IceCream) cb.IceCream.t = 1e9; if (cb.RoadRage) cb.RoadRage.ambT = 1e9;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
  });
  // ---- the course on the map: nine holes on open, flat, free ground off the roads ----
  const a = await ev(() => {
    const cb = window.__cb, C = cb.Course, s = C.site;
    if (!s) return { site: null };
    const y0 = cb.groundHeight(s.askAt.x, s.askAt.z), bad = [];
    const chk = (x, z, what) => { const g = cb.groundHeight(x, z); if (cb.onRoad(x, z) || !cb.pointFree(x, z, 1) || Math.abs(g - y0) > 1.2 || cb.hillHeight(x, z) > g - 0.3 || cb.waterSurfaceAt(x, z) > g) bad.push(what); };
    const holes = C.H.map(h => {
      chk(h.tee.x, h.tee.z, 'tee' + (h.i + 1)); chk(h.pin.x, h.pin.z, 'pin' + (h.i + 1));
      for (let k = 1; k < h.pts.length; k++) { const p = h.pts[k - 1], q = h.pts[k]; for (let t = 0.2; t < 1; t += 0.2) chk(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, 'fw' + (h.i + 1)); }
      return { par: h.par, len: h.len, tee: C.lieAt(h.tee.x, h.tee.z), pin: C.lieAt(h.pin.x, h.pin.z), sand: h.sand.every(b => C.lieAt(b.x, b.z) === 'sand'), ponds: h.ponds.map(b => C.lieAt(b.x, b.z)) };
    });
    const blip = C.blips()[0];
    return { site: [Math.round(s.askAt.x), Math.round(s.askAt.z)], district: cb.districtName(s.askAt.x, s.askAt.z), holes, par: C.par(), bad: bad.slice(0, 8), nBad: bad.length, mud: Math.round(Math.hypot(s.askAt.x + 460, s.askAt.z - 800)), cleared: C.cleared, blip: blip && blip.name, len: holes.reduce((a, h) => a + h.len, 0) };
  });
  ok('the course out west on the map: nine holes (par 3s, 4s and a 5) on open, flat, free ground off the roads, tees and greens where they should be',
    a.site && a.holes.length === 9 && a.par >= 34 && a.par <= 36 && a.holes.some(h => h.par === 5) && a.holes.filter(h => h.par === 3).length >= 2 && a.nBad === 0 && a.holes.every(h => h.tee === 'tee' && h.pin === 'green' && h.sand) && a.mud > 300 && /Golf/.test(a.blip || ''), a);
  // ---- surfaces: the same roll on the green, the fairway, the rough and the sand; a shot coming down on each ----
  const b = await ev(() => {
    const cb = window.__cb, C = cb.Course, H = C.H, h = H[0];
    const fw = { x: (h.tee.x + h.green.x) / 2, z: (h.tee.z + h.green.z) / 2 }, sand = h.sand[2], pond = H[3].ponds[0];
    const rough = { x: fw.x + 30, z: fw.z };
    const lies = { fw: C.lieAt(fw.x, fw.z), rough: C.lieAt(rough.x, rough.z), green: C.lieAt(h.green.x, h.green.z), sand: C.lieAt(sand.x, sand.z), water: C.lieAt(pond.x, pond.z), fringe: C.lieAt(h.green.x, h.green.z + h.gr[1] + 0.8), out: C.lieAt(h.tee.x, h.tee.z + 40) };
    // (rolling at 3.5 m/s across each; dropped in from a 7 iron's height and speed on each)
    const roll = (p, dz) => { const r = C.sim(p.x, p.z, 0, 0, 3.5 * dz, false); return r && +r.d.toFixed(2); };
    const drop = (p) => { const r = C.sim(p.x, p.z - 30, 0, 0, 17, true); const r2 = C.sim(p.x, p.z - 30, 0, 1, 17, true); void r2; return r && { lie: r.land && r.land.lie, run: +r.run.toFixed(1), end: r.lie }; };
    const dropAt = (p) => { const r = C.sim(p.x, p.z, 0, -9, 9, true); return r && { lie: r.land && r.land.lie, run: +r.run.toFixed(1), end: r.lie }; };
    void drop;
    return { lies, roll: { green: roll(h.green, -1), fw: roll(fw, -1), rough: roll(rough, -1), sand: roll(sand, 1) }, land: { fw: dropAt(fw), rough: dropAt(rough), sand: dropAt(sand), water: dropAt(pond) } };
  });
  ok('surfaces: fairway, rough, sand, green and water where they\'re drawn; a ball runs furthest on the green, then the fairway, the rough holds it, the sand stops it dead; one landing in the pond stays there',
    b.lies.fw === 'fairway' && b.lies.rough === 'rough' && b.lies.green === 'green' && b.lies.sand === 'sand' && b.lies.water === 'water' && b.lies.out === 'out'
    && b.roll.green > b.roll.fw * 2 && b.roll.fw > b.roll.rough * 1.8 && b.roll.rough > b.roll.sand * 2 && b.land.fw.run > b.land.rough.run * 1.4 && b.land.sand.run < 1 && b.land.water.end === 'water', b);
  // ---- the pro shop: a round of nine ($100) ----
  await ev(() => { const cb = window.__cb, A = cb.Course.site.askAt; cb.Player.place(A.x, A.z + 0.5, Math.PI); cb.CameraRig.yaw = 0; cb.CameraRig.pitch = 0.2; });
  await step(1.5);
  const c0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash, npcs: window.__cb.Course.npcs.length }));
  await ev(() => window.__cb.Course.interact());
  await step(1.6);
  const c1 = await ev(() => { const cb = window.__cb, R = cb.Course.round; return { act: cb.Acts.cur && cb.Acts.cur.def.name, hole: R && R.hole, cash: cb.Save.d.cash, card: !!cb.Course.card && cb.Course.card.style.display !== 'none' && /HOLE|Hole/.test(cb.Course.card.textContent), mission: document.getElementById('mTitle').textContent, lie: R && R.ball.lie, club: R && R.club }; });
  ok('E at the pro shop window (9 am): $100 for nine holes, on the 1st tee with the driver, the scorecard up; other golfers out on the course',
    /Nine holes/.test(c0.prompt) && c1.act === 'Golf' && c1.hole === 0 && c1.cash === c0.cash - 100 && c1.card && c1.lie === 'tee' && c1.club === 0 && c0.npcs >= 2, [c0, c1]);
  await shot('course-1st-tee');
  // ---- the 1st: a real swing (the range's, hold E and let go at the top), then the rest to the green and in ----
  await ev(() => { const cb = window.__cb, C = cb.Course, h = C.H[0]; cb.CameraRig.yaw = Math.atan2(h.pin.x - h.tee.x, h.pin.z - h.tee.z) + Math.PI; C.noSpread = true; window.__range = cb.Golf.balls; });
  await step(0.1);
  await step(1.05, ['KeyE']);
  await step(0.3);
  const s0 = await ev(() => { const cb = window.__cb, R = cb.Course.round; return { phase: R.phase, strokes: R.strokes, fly: !!R.fly, swing: !!cb.Golf.swing }; });
  await step(0.9);
  await shot('course-drive-flight');
  for (let i = 0; i < 20; i++) { await step(0.5); if (await ev(() => window.__cb.Course.round.phase === 'address')) break; }
  const s1 = await ev(() => { const cb = window.__cb, C = cb.Course, R = C.round, h = C.H[0], b = R.ball; return { phase: R.phase, strokes: R.strokes, lie: b.lie, gone: Math.round(Math.hypot(b.x - h.tee.x, b.z - h.tee.z)), toPin: Math.round(C.toPin()), range: cb.Golf.balls === window.__range, club: R.club, toast: window.__toasts.slice(-1)[0] }; });
  ok('the drive: hold E, the meter, let go at the top: the range\'s swing sends it 150 m and more down the 1st, and you ride the cart to it (the range\'s own balls untouched)',
    s0.strokes === 1 && (s0.fly || s0.phase !== 'address') && s1.phase === 'address' && s1.strokes === 1 && s1.gone > 150 && s1.toPin < 80 && s1.range && /carry/.test(s1.toast || ''), [s0, s1]);
  // the rest of the hole: the club it picks, the power for the distance, at the pin; putts to finish
  const playOut = async (maxShots) => {
    for (let i = 0; i < maxShots; i++) {
      const st = await ev(() => {
        const cb = window.__cb, C = cb.Course, R = C.round; if (!R || R.phase !== 'address') return { phase: R && R.phase, cards: R && R.cards.length };
        const h = C.H[R.hole], b = R.ball, d = C.toPin();
        // (approaches aimed a few metres to the side of the pin, so it's putted out, not holed from the fairway)
        const side = C.CLUBS[R.club].putt || d < 12 ? 0 : 4.5, a0 = Math.atan2(h.pin.x - b.x, h.pin.z - b.z), tx = h.pin.x + Math.cos(a0) * side, tz = h.pin.z - Math.sin(a0) * side;
        const yaw = Math.atan2(tx - b.x, tz - b.z), dd = Math.hypot(tx - b.x, tz - b.z);
        cb.CameraRig.yaw = yaw + Math.PI;
        const club = R.club, L = C.LIE[b.lie] || C.LIE.rough;
        let pw;
        if (C.CLUBS[club].putt) { pw = C.puttFor(d + 0.25, b.lie === 'green' ? 'green' : 'fringe'); C.putt(pw, yaw); }
        else { pw = C.powerFor(club, Math.max(8, (dd - (club >= 4 ? 2 : 10)) / (b.lie === 'sand' ? 0.82 : L.k))); C.strike(Math.min(1, pw), yaw); }
        return { hole: R.hole, d: Math.round(d), club, lie: b.lie, pw: +pw.toFixed(2) };
      });
      if (st.phase && st.phase !== 'address') { await step(0.5); continue; }
      for (let k = 0; k < 30; k++) { await step(0.5); const ph = await ev(() => { const R = window.__cb.Course.round; return R ? R.phase : 'none'; }); if (ph === 'address' || ph === 'holed' || ph === 'none') break; }
      const done = await ev(() => { const R = window.__cb.Course.round; return !R || R.phase === 'holed' || R.cards.length > 0; });
      if (done) return true;
    }
    return false;
  };
  // (a look at the green on the way)
  let shotGreen = false;
  for (let i = 0; i < 8; i++) {
    const g = await ev(() => { const cb = window.__cb, R = cb.Course.round; return R && R.phase === 'address' && R.ball.lie === 'green'; });
    if (g && !shotGreen) { shotGreen = true; await step(0.2); await shot('course-on-the-green'); }
    if (await playOut(1)) break;
  }
  await step(0.2);
  const h1 = await ev(() => { const cb = window.__cb, C = cb.Course, R = C.round; return { cards: R.cards.slice(), toasts: window.__toasts.slice(-3), card: C.card.textContent.replace(/\s+/g, ' ').slice(0, 160) }; });
  ok('the 1st played out: on the green, putted, in the cup; the scorecard shows the strokes against par (birdie, par, bogey…)',
    h1.cards.length === 1 && h1.cards[0] >= 2 && h1.cards[0] <= 7 && h1.toasts.some(t => /(Birdie|Par|Bogey|Eagle|bogey|Hole in one).*on the 1st|hole in one/i.test(t)) && /You/.test(h1.card), h1);
  await step(2.6);
  const h2 = await ev(() => { const cb = window.__cb, C = cb.Course, R = C.round; return { hole: R.hole, lie: R.ball.lie, strokes: R.strokes, mission: document.getElementById('mObj').textContent }; });
  ok('holed out: on to the 2nd tee', h2.hole === 1 && h2.lie === 'tee' && h2.strokes === 0 && /Hole 2/.test(h2.mission), h2);
  await shot('course-2nd-tee');
  // ---- the water: on the 4th (over the pond), a wedge that comes up short, in it ----
  await ev(() => { const cb = window.__cb, C = cb.Course, R = C.round; R.cards.push(5, 4); R.hole = 3; C.teeUp(); C.cardDraw(); });
  await step(0.3);
  await shot('course-4th-tee');
  const w0 = await ev(() => {
    const cb = window.__cb, C = cb.Course, R = C.round, h = C.H[3], pd = h.ponds[0], b = R.ball, d = Math.hypot(pd.x - b.x, pd.z - b.z), yaw = Math.atan2(pd.x - b.x, pd.z - b.z);
    let ci = 5; while (ci > 0 && C.carry(ci, 1) < d + 2) ci--;
    R.club = ci; cb.CameraRig.yaw = yaw + Math.PI; C.strike(C.powerFor(ci, d), yaw);
    return { d: Math.round(d), strokes: R.strokes };
  });
  for (let k = 0; k < 20; k++) { await step(0.5); if (await ev(() => window.__cb.Course.round.phase === 'address')) break; }
  const w1 = await ev(() => { const cb = window.__cb, C = cb.Course, R = C.round, h = C.H[3], pd = h.ponds[0], b = R.ball; return { strokes: R.strokes, lie: b.lie, fromPond: Math.round(Math.hypot(b.x - pd.x, b.z - pd.z)), toast: window.__toasts.filter(t => /water/.test(t)).slice(-1)[0], card: C.card.textContent.includes('2') }; });
  ok('the 4th, short into the pond: a splash, a penalty stroke (two on the card already) and a drop on the dry behind it',
    w1.strokes === 2 && w1.lie !== 'water' && w1.lie !== 'out' && w1.fromPond < 30 && /penalty/.test(w1.toast || ''), [w0, w1]);
  // ---- the 9th: the card ----
  await ev(() => { const cb = window.__cb, C = cb.Course, R = C.round; R.cards.push(3, 3, 3, 3, 3); R.hole = 8; C.teeUp(); C.cardDraw(); window.__cash0 = cb.Save.d.cash; window.__posts = cb.Feed.S().posts.length; });
  await step(0.3);
  await shot('course-9th-tee');
  await ev(() => {
    const cb = window.__cb, C = cb.Course, R = C.round, h = C.H[8];
    // (two shots on, putting from two metres)
    R.ball = { x: h.pin.x + 2, z: h.pin.z + 0.4, lie: 'green' }; R.strokes = 2; R.club = 6;
    const yaw = Math.atan2(h.pin.x - R.ball.x, h.pin.z - R.ball.z); cb.CameraRig.yaw = yaw + Math.PI; C.place();
  });
  await step(0.3);
  await shot('course-9th-putt');
  await ev(() => { const cb = window.__cb, C = cb.Course, R = C.round, h = C.H[8], yaw = Math.atan2(h.pin.x - R.ball.x, h.pin.z - R.ball.z); C.putt(C.puttFor(Math.hypot(h.pin.x - R.ball.x, h.pin.z - R.ball.z) + 0.25), yaw); });
  await step(4);
  const f0 = await ev(() => { const cb = window.__cb, C = cb.Course, R = C.round; return { cards: R && R.cards.slice(), final: R && R.final, big: window.__bigs.slice(-1)[0], S: JSON.parse(JSON.stringify(cb.Save.d.links)), cash: cb.Save.d.cash - window.__cash0, posts: cb.Feed.S().posts.length - window.__posts, card: C.card.textContent.replace(/\s+/g, ' ').slice(0, 200) }; });
  await shot('course-final-card');
  await step(5.5);
  const f1 = await ev(() => ({ act: !!window.__cb.Acts.cur, round: !!window.__cb.Course.round, st: window.__cb.Player.state }));
  const par = a.par, tot = f0.cards ? f0.cards.reduce((x, y) => x + y, 0) : 0;
  ok('the 9th holed: the final card (your score against par), the round saved as your best, a cash prize for under par and a post for it; back at the clubhouse',
    f0.cards && f0.cards.length === 9 && f0.final && f0.final.tot === tot && f0.S.rounds === 1 && f0.S.best === tot && (tot < par ? f0.cash > 0 && f0.posts >= (tot <= par - 2 ? 1 : 0) : true) && /under par|Nine holes/.test(f0.big || '') && !f1.act && !f1.round && f1.st === 'foot', [f0, f1, par]);
  // ---- the shuttle from the stop outside the wall ----
  const t0 = await ev(() => { const cb = window.__cb, C = cb.Course; if (!C.stop) return null; cb.Player.place(C.stop.x, C.stop.z, 0); return { stop: [Math.round(C.stop.x), Math.round(C.stop.z)] }; });
  await step(0.5);
  const t1 = await ev(() => ({ prompt: document.getElementById('prompt').textContent }));
  await ev(() => window.__cb.Course.interact());
  await step(1.5);
  const t2 = await ev(() => { const cb = window.__cb, s = cb.Course.site; return { d: Math.round(Math.hypot(cb.Player.x - s.door.x, cb.Player.z - s.door.z)) }; });
  ok('the shuttle stop on the verge outside the freeway wall: E, and you\'re at the clubhouse', t0 && /shuttle/.test(t1.prompt) && t2.d < 3, [t0, t1, t2]);
  // ---- pictures: the clubhouse, the course from above ----
  const look = async (name, fn) => { await ev(fn); await step(0.05); await shot(name); };
  await ev(() => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; });
  await look('course-clubhouse', () => { const cb = window.__cb, s = cb.Course.site, H = s.house, cx = (H.x0 + H.x1) / 2; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(cx + 16, cb.groundHeight(cx, H.z0) + 5, H.z0 - 26); C.lookAt(cx, cb.groundHeight(cx, H.z0) + 2.5, H.z0 + 2); C.updateMatrixWorld(); }; });
  await look('course-from-above', () => { const cb = window.__cb, s = cb.Course.site; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(s.cx + 60, 230, s.z1 + 160); C.lookAt(s.cx - 20, 0, s.cz - 40); C.updateMatrixWorld(); }; });
  await look('course-2nd-fairway', () => { const cb = window.__cb, h = cb.Course.H[1]; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(h.tee.x - 8, 9, h.tee.z + 22); C.lookAt(h.tee.x + 120, 0, h.tee.z + 8); C.updateMatrixWorld(); }; });
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
