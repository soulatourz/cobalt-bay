// ---------- V214: Bayline Bets ----------
// node test/play.mjs betview
export async function betview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.Save.d.settings.tips = false; cb.Save.d.day = 1; cb.Time.hour = 12; cb.Save.d.cash = 20000; cb.Save.d.bets = null; });
  await step(0.3);
  const a = await ev(() => {
    const cb = window.__cb, B = cb.Sportsbook, G = B.games(), M = B.markets(G[0]);
    const p = M.slice(0, 3).reduce((s, m) => s + m.p, 0), ou = M[3].p + M[4].p;
    return { games: G.map(g => [g.day, g.vis.short, g.when]), n: M.length, p1x2: +p.toFixed(3), ou: +ou.toFixed(3), odds: M.slice(0, 5).map(m => [m.k, m.odds]), margin: M.slice(0, 3).every(m => Math.abs(m.odds * m.p - 0.93) < 0.02) };
  });
  ok('the board: the next three Eastgate FC games, each with a result, over/under and six exact scores, fair odds less the house\'s cut', a.games.length === 3 && a.n === 11 && Math.abs(a.p1x2 - 1) < 0.01 && Math.abs(a.ou - 1) < 0.01 && a.margin, a);
  // through the phone menu: a game, a market, a stake
  const b = await ev(() => {
    const cb = window.__cb, B = cb.Sportsbook, H = cb.HUD, rows = [];
    B.phoneRow({ closePhone() {} }, {}, (o, d) => rows.push([o.text, d]));
    B.open();
    const g0 = H.shopItems.map(i => i.name); H.buy(H.shopItems[0]);
    const m0 = H.shopItems.map(i => i.name); H.buy(H.shopItems[0]);
    const s0 = H.shopItems.map(i => i.name); const c0 = cb.Save.d.cash; H.buy(H.shopItems.find(i => /\$100\b/.test(i.name)));
    H.closeShop && H.closeShop();
    return { row: rows.find(r => /Bayline/.test(r[0])), g0: g0.slice(0, 3), m0: m0.slice(0, 3), s0: s0.slice(0, 3), paid: c0 - cb.Save.d.cash, open: B.S().open.map(x => [x.k, x.odds, x.stake, x.day]) };
  });
  ok('on the phone: pick a game, a market, a stake ($100 paid, the bet on)', b.row && b.g0.length >= 3 && /to win @/.test(b.m0[0]) && /Stake \$10/.test(b.s0[0]) && b.paid === 100 && b.open.length === 1 && b.open[0][2] === 100, b);
  // full time: settled from the game played at the stadium
  const c = await ev(() => {
    const cb = window.__cb, B = cb.Sportsbook, S = B.S(), day = S.open[0].day, [h, a] = B.final(day);
    S.open = [];
    const g = { day, vis: cb.Match.visitors(day), live: false }, M = B.markets(g);
    const win = M.find(m => m.k === (h > a ? '1' : h === a ? 'X' : '2')), lose = M.find(m => m.k === (h > a ? '2' : '1')), sc = M.find(m => m.k === `S${h}-${a}`);
    B.place(g, win, 100); B.place(g, lose, 100);
    window.__exp = Math.round(100 * win.odds);
    window.__c1 = cb.Save.d.cash;
    cb.Save.d.day = day; cb.Time.hour = 22;
    return { day, score: [h, a], win: win.k, odds: win.odds, sc: !!sc };
  });
  await step(0.5);
  const c2 = await ev(() => { const cb = window.__cb, S = cb.Sportsbook.S(); return { open: S.open.length, got: cb.Save.d.cash - window.__c1, exp: window.__exp, hist: S.history.slice(0, 2).map(x => [x.name, x.ret, x.score]), toasts: window.__toasts.slice(-2) }; });
  ok('at full time the bets settle on the result played at the stadium: the winner pays stake times odds, the loser nothing', c2.open === 0 && c2.got === c2.exp && c2.hist.length === 2 && c2.hist.some(x => x[1] === 0) && c2.toasts.some(t => /came in/.test(t)), { c, c2 });
  // in play
  const d = await ev(() => {
    const cb = window.__cb, B = cb.Sportsbook; let day = cb.Save.d.day + 1; while (!cb.Match.isDay(day)) day++;
    cb.Save.d.day = day; cb.Time.hour = 20.6;
    const G = B.games(), g = G[0], M = B.markets(g), pre = B.markets({ day, vis: g.vis, live: false });
    return { live: g.live, n: M.length, label: M[0].live, now: cb.Match.score(cb.Match.phase().min), pre: pre.slice(0, 3).map(m => m.odds), inplay: M.map(m => m.odds) };
  });
  ok('once the game\'s under way: live betting on the result, the odds moving with the score and the clock', d.live && d.n === 3 && /'/.test(d.label || '') && d.inplay.some((o, i) => Math.abs(o - d.pre[i]) > 0.05), d);
  // closed after full time
  const e = await ev(() => { const cb = window.__cb, B = cb.Sportsbook; cb.Time.hour = 21.9; return { tonight: B.games().some(g => g.day === cb.Save.d.day) }; });
  ok('after the final whistle tonight\'s game is off the board', !e.tonight, e);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
