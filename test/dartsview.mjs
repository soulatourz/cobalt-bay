// ---------- V180: darts in the bars ----------
// node test/play.mjs dartsview
export async function dartsview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  // the scoring, straight off the board's geometry
  const sc = await ev(() => { const f = window.__cb.dartScore, a = d => [Math.sin(d * Math.PI / 180) * 0.135, Math.cos(d * Math.PI / 180) * 0.135]; return [f(0, 0).pts, f(0, 0.012).pts, f(0, 0.103).pts, f(0, 0.166).pts, f(0.3, 0).pts, f(...a(18)).pts, f(...a(90)).pts, f(...a(180)).pts]; });
  ok('the board: bull 50, outer bull 25, treble 20 is 60, double 20 is 40, off the board 0, round from 20: 1, 6 at three o\'clock, 3 at the bottom', JSON.stringify(sc) === JSON.stringify([50, 25, 60, 40, 0, 1, 6, 3]), sc);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 20; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 500; window.__bars = cb.Shops.list.filter(q => /^(PUB|SPORTS BAR)$/.test(q.name) && q.D >= 5).map(q => q.id); const s = cb.Shops.list[window.__bars[0]]; window.__shop = s; cb.Player.place(s.inn.x, s.inn.z, s.face); });
  await step(1.5);
  const a = await ev(() => {
    const cb = window.__cb, s = window.__shop, rec = cb.Interiors.built.get(s.id), F = rec && rec.fit.darts;
    const sp = rec && rec.spots.find(q => /Play darts/.test(typeof q.text === 'function' ? q.text() : q.text));
    if (sp) { cb.Player.place(sp.x, sp.z, s.face); }
    return { bars: window.__bars.length, name: s.name, rec: !!rec, F: !!F, mesh: !!(F && F.mesh), sp: !!sp };
  });
  await step(0.5);
  const a2 = await ev(() => { const cb = window.__cb; return { pr: cb.Interiors.prompt(k => k) }; });
  ok('a pub with a dartboard on its back wall and a line on the floor; at the line: play darts', a.rec && a.F && a.mesh && a.sp && /Play darts/.test(a2.pr || ''), { a, a2 });
  const b = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash; cb.Interiors.interact(); const G = cb.Darts.game; return { game: !!G, paid: c0 - cb.Save.d.cash, st: cb.Player.state, ui: cb.Darts.el && cb.Darts.el.style.display, me: G && G.me, them: G && G.them }; });
  ok('E: $20 down, 301 each, you throw first, the board up close in front of you', b.game && b.paid === 20 && b.st === 'act' && b.ui === 'block' && b.me === 301 && b.them === 301, b);
  // three darts at treble twenty
  const thrown = [];
  for (let k = 0; k < 3; k++) {
    await ev(() => { const G = window.__cb.Darts.game; G.aim = [0, 0.103]; });
    await step(0.3);
    await ev(() => window.__cb.Darts.key('KeyE'));
    await step(0.1);
    if (k === 2) await shot('darts');
    thrown.push(await ev(() => { const G = window.__cb.Darts.game; return { me: G.me, n: G.n, turn: G.turn, log: G.log.slice() }; }));
  }
  ok('three darts at treble twenty: the score comes down, then it\'s their throw', thrown[2].turn === 'them' && thrown[0].me < 301 && thrown[1].me <= thrown[0].me, thrown);
  await ev(() => { const cb = window.__cb, s = window.__shop, rec = cb.Interiors.built.get(s.id), F = rec.fit.darts, [bx, bz] = rec.toW(F.bx, F.bz), [ox, oz] = rec.toW(F.bx, F.oz + 1.6); cb.CameraRig.update = () => { const C = cb.camera; C.position.set(ox, 1.9, oz); C.lookAt(bx, 1.75, bz); }; });
  await step(4.5); await shot('board3d');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  const c = await ev(() => { const G = window.__cb.Darts.game; return { them: G.them, turn: G.turn }; });
  ok('the regular throws their three, and it\'s back to you', c.them < 301 && c.turn === 'me', c);
  // a bust: on 10, a dart in the treble twenty
  await ev(() => { const cb = window.__cb, G = cb.Darts.game; G.me = 10; G.start0 = 10; G.wait = 0; cb.DARTS.spread = 0; cb.DARTS.sway = 0; G.aim = [0, 0.103]; });
  await step(0.3); await ev(() => window.__cb.Darts.key('KeyE')); await step(0.1);
  const d = await ev(() => { const G = window.__cb.Darts.game; return { me: G.me, turn: G.turn, toast: window.__toasts.slice(-1)[0] }; });
  ok('under nothing: bust, back to where the turn started, and it\'s their throw', d.me === 10 && d.turn === 'them' && /Bust/.test(d.toast || ''), d);
  // check out: on 40, double twenty
  await step(4.5);
  await ev(() => { const cb = window.__cb, G = cb.Darts.game; G.me = 40; G.start0 = 40; G.them = Math.max(G.them, 200); G.wait = 0; G.aim = [0, 0.166]; });
  const c0 = await ev(() => window.__cb.Save.d.cash);
  await step(0.3); await ev(() => window.__cb.Darts.key('KeyE')); await step(0.2);
  const e = await ev(() => { const cb = window.__cb, G = cb.Darts.game; return { done: G && G.done, me: G && G.me, cash: cb.Save.d.cash, big: window.__bigs.slice(-1)[0] }; });
  await step(3.2);
  const e2 = await ev(() => { const cb = window.__cb; return { game: !!cb.Darts.game, st: cb.Player.state, ui: cb.Darts.el.style.display, S: cb.Save.d.darts }; });
  ok('double twenty on 40: game shot, $40, and you step back from the line', e.done && e.me === 0 && e.cash - c0 === 40 && /Game shot/.test(e.big || '') && !e2.game && e2.st === 'foot' && e2.ui === 'none' && e2.S.won === 1, { e, e2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
