// ---------- V187: tennis in Mirador Park ----------
// node test/play.mjs tennisview
export async function tennisview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 11; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 2000;
    const T = cb.Tennis; cb.Player.place(T.X - 8.6, T.Z - 10, 0);
  });
  await step(2);
  const a = await ev(() => {
    const cb = window.__cb, T = cb.Tennis, K = cb.TENNIS, g = [];
    for (const [u, v] of [[-K.ex, -K.ez], [K.ex, -K.ez], [-K.ex, K.ez], [K.ex, K.ez], [0, 0]]) g.push(+(cb.groundHeight(T.X + u, T.Z + v) - T.y0).toFixed(2));
    // (nothing solid on the court but the net posts and the bench)
    const solid = []; for (const b of cb.World && cb.City ? cb.City.boxes : []) if (b.x1 > T.X - K.ex + 0.3 && b.x0 < T.X + K.ex - 0.3 && b.z1 > T.Z - K.ez + 0.3 && b.z0 < T.Z + K.ez - 0.3) solid.push([Math.round(b.x0), Math.round(b.z0), b.kind]);
    return { built: T.built, foe: !!T.foe && !T.foe.removed, g, solid: solid.slice(0, 6), blip: T.blips().map(b => b.name) };
  });
  ok('Mirador Park\'s tennis court: flat, clear, fenced; by day a regular waiting by the bench (and on the map)', a.built && a.foe && a.g.every(h => Math.abs(h) < 0.25) && a.solid.length === 0 && a.blip.length === 1, a);
  // in through the gate to them
  await ev(() => { const cb = window.__cb, T = cb.Tennis; cb.Player.place(T.X - 8.6, T.Z - 5.8, Math.PI / 2); });
  await step(1.2);
  await ev(() => { const cb = window.__cb, T = cb.Tennis, f = T.foe; cb.Player.place(f.x - 1.4, f.z + 0.6, Math.PI / 2); cb.CameraRig.yaw = Math.PI * 1.5; });
  await step(0.6);
  const b = await ev(() => { const cb = window.__cb, T = cb.Tennis; return { pr: T.prompt(k => k), inside: Math.abs(cb.Player.z - T.Z) < 7.6 }; });
  await shot('tennis-court');
  ok('through the gate and up to them: E to play a set, $200 on it', /Play Marco a set/.test(b.pr || '') && b.inside, b);
  const c = await ev(() => { const cb = window.__cb, T = cb.Tennis, c0 = cb.Save.d.cash; T.interact(); const m = T.m, P = cb.Player; return { m: !!m, paid: c0 - cb.Save.d.cash, me: +(P.x - T.X).toFixed(1), them: +(T.foe.x - T.X).toFixed(1), server: m && m.server }; });
  ok('the set starts: the stake down, you on the near baseline, them on the far one', c.m && c.paid === 200 && c.me < -11 && c.them > 11, c);
  // the scoring
  const s = await ev(() => {
    const T = window.__cb.Tennis, m = T.m, keep = m.pts.slice(), out = [];
    for (const p of [[0, 0], [1, 0], [2, 1], [3, 2], [3, 3], [4, 3], [3, 4]]) { m.pts = p; out.push(T.call()); }
    m.pts = keep; return out;
  });
  ok('real scoring: love all, 15–0, 30–15, 40–30, deuce, advantage', JSON.stringify(s) === JSON.stringify(['love all', '15–0', '30–15', '40–30', 'deuce', 'advantage you', 'advantage Marco']), s);
  // their shot into the net is your point; yours long is theirs
  const n = await ev(() => {
    const cb = window.__cb, T = cb.Tennis, m = T.m, K = cb.TENNIS, out = {};
    const fire = (by, tu, clear) => { m.phase = 'rally'; m.over = undefined; const dir = by === 0 ? 1 : -1, who = by === 0 ? cb.Player : T.foe; const b = T.ball = { x: who.x + dir * 0.3, y: T.y0 + 1.0, z: who.z, vx: 0, vy: 0, vz: 0, by, bounces: 0, serve: false, done: false }; T.shoot(b, T.X + dir * tu, T.Z, 20, clear); for (let k = 0; k < 600 && !b.done; k++) T.step(b, 1 / 120); return b; };
    m.pts = [0, 0]; fire(1, 8, -0.5); out.net = m.pts.slice(); out.netT = window.__toasts.slice(-1)[0];
    m.pts = [0, 0]; fire(0, K.hl + 2.5, 0.4); out.long = m.pts.slice(); out.longT = window.__toasts.slice(-1)[0];
    m.pts = [0, 0]; fire(0, 8, 0.4); out.inBounce = m.pts.slice();
    m.pts = [0, 0]; m.phase = 'serve'; T.setPoint(); return out;
  });
  ok('the lines and the net: their ball into the net is your point, yours long is theirs, one in and left to bounce twice is yours', JSON.stringify(n.net) === '[1,0]' && /into the net/.test(n.netT) && JSON.stringify(n.long) === '[0,1]' && /long/.test(n.longT) && JSON.stringify(n.inBounce) === '[1,0]', n);
  // E as it comes to you: back over the net
  const h = await ev(() => {
    const cb = window.__cb, T = cb.Tennis, m = T.m, P = cb.Player;
    m.phase = 'rally'; const b = T.ball = { x: P.x + 0.5, y: T.y0 + 1.0, z: P.z + 0.4, vx: -6, vy: 0.5, vz: 0, by: 1, bounces: 1, serve: false, done: false };
    T.key('KeyE'); const r = { by: b.by, vx: +b.vx.toFixed(1), land: T.landing(b) };
    r.landU = +(r.land.x - T.X).toFixed(1); m.pts = [0, 0]; m.phase = 'serve'; T.ball = null; T.setPoint(); return r;
  });
  ok('E as it comes to you: you hit it back over the net, into their court', h.by === 0 && h.vx > 5 && h.landU > 0 && h.landU < 12.5, h);
  // a whole set, the game playing your side for you
  await ev(() => { window.__cb.Tennis.auto = true; window.__cb.Tennis.m.games = [0, 0]; });
  let mid = null, res = null, rallies = 0;
  for (let k = 0; k < 700; k++) {
    await step(1);
    const st = await ev(() => { const T = window.__cb.Tennis, m = T.m; return m ? { g: m.games.slice(), p: m.pts.slice(), r: m.rally, ph: m.phase } : { over: true, cash: window.__cb.Save.d.cash, S: window.__cb.Save.d.tennis, bigs: window.__bigs.slice(-1) }; });
    if (st.over) { res = st; break; }
    rallies = Math.max(rallies, st.r);
    if (!mid && st.r >= 2 && st.ph === 'rally') { mid = st; await shot('tennis-rally'); }
  }
  ok('a set played out: rallies back and forth, games won on both sides (or a clean sweep), to four', res && mid && rallies >= 3, { mid, rallies, res });
  const won = res && /Game, set and match/.test(res.bigs[0] || '');
  ok('the result paid: win and you get the stake back and theirs, lose and it\'s gone; the record kept', res && res.S.played === 1 && (won ? res.cash === 2000 + 200 && res.S.won === 1 && res.S.beat === 1 : res.cash === 1800 && res.S.won === 0), { won, res });
  await step(0.5); await shot('tennis-end');
  // walk off in the middle of one: you've given it them
  const q = await ev(() => { const cb = window.__cb, T = cb.Tennis; T.auto = false; const c0 = cb.Save.d.cash; const f = T.foe; cb.Player.place(f.x - 1.4, f.z + 0.6, Math.PI / 2); T.interact(); const started = !!T.m; cb.Player.place(T.X - 8.6, T.Z - 30, 0); return { started, c0, name: T.m && T.m.R.name }; });
  await step(0.5);
  const q2 = await ev(() => ({ m: !!window.__cb.Tennis.m, cash: window.__cb.Save.d.cash, toast: window.__toasts.slice(-1)[0] }));
  ok('walk off mid-set and you\'ve given it them (the stake\'s theirs)', q.started && !q2.m && q2.cash === q.c0 - 200 && /walked off/.test(q2.toast || ''), { q, q2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
