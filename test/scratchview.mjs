// ---------- V211: scratch cards and the lottery ----------
// node test/play.mjs scratchview
export async function scratchview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.Save.d.settings.tips = false; cb.Time.hour = 15; cb.Save.d.day = 4; cb.Save.d.cash = 1000; });
  await step(0.3);
  const a = await ev(() => { const cb = window.__cb, S = cb.Scratch; return ['gator', 'sevens', 'gold'].map(k => { const r = S.sim(k, 80000); return [k, +r.back.toFixed(2), +r.wins.toFixed(3)]; }); });
  ok('three cards that pay back about seventy cents in the dollar, a win on about one card in four', a.every(([, back, wins]) => back > 0.5 && back < 0.95 && wins > 0.18 && wins < 0.3), a);
  const b = await ev(() => { const cb = window.__cb; cb.Scratch.counter(); return { items: cb.HUD.shopItems.map(i => i.name + ' $' + i.price) }; });
  ok('at the counter: a snack, three scratch cards and a Cobalt Millions line', b.items.length === 5 && b.items.some(n => /Lucky Gator.*\$2/.test(n)) && b.items.some(n => /Sunshine 7s.*\$5/.test(n)) && b.items.some(n => /Cobalt Gold.*\$20/.test(n)) && b.items.some(n => /Cobalt Millions/.test(n)), b);
  // a losing card and a winning one, under the coating
  const c = await ev(() => {
    const cb = window.__cb, S = cb.Scratch, K = S.kind('gator');
    let bad = 0; for (let k = 0; k < 200; k++) { S.open(K, 0); const m = new Map(); for (const x of S.card.cells) m.set(x, (m.get(x) || 0) + 1); if ([...m.values()].some(n => n >= 3)) bad++; S.close(); }
    let good = 0; for (let k = 0; k < 200; k++) { S.open(K, 20); const m = new Map(); for (const x of S.card.cells) m.set(x, (m.get(x) || 0) + 1); if (m.get(20) === 3 && [...m.entries()].every(([v, n]) => v === 20 || n < 3)) good++; S.close(); }
    cb.HUD.closeShop && cb.HUD.closeShop();
    const c0 = cb.Save.d.cash; cb.Money.pay(2); S.open(K, 500); window.__c0 = c0;
    return { bad, good, on: S.on, shown: S.el.style.display };
  });
  ok('a loser never has three of anything; a winner has exactly three of the prize; the card comes up on screen', c.bad === 0 && c.good === 200 && c.on && c.shown === 'flex', c);
  // scratching with the mouse: a box uncovered
  const d = await ev(() => { const cb = window.__cb, S = cb.Scratch, [x, y, w, h] = S.cellRect(0); for (let yy = y; yy <= y + h; yy += 8) for (let xx = x; xx <= x + w; xx += 8) S.scratchAt(xx, yy); S.check(); return { open0: S.card.open[0], open1: S.card.open[1], done: S.card.done }; });
  await step(0.05); await shot('scratch-card');
  const e = await ev(() => { const cb = window.__cb, S = cb.Scratch; S.key('Space'); return { done: S.card.done, msg: S.el.querySelector('#scMsg').textContent, got: cb.Save.d.cash - window.__c0, won: S.S().won }; });
  await step(0.05); await shot('scratch-won');
  ok('scratch a box with the mouse and it\'s uncovered; Space scratches the rest; three $500: paid', d.open0 && !d.open1 && !d.done && e.done && /win \$500/.test(e.msg) && e.got === 498 && e.won === 500, { d, e });
  await ev(() => { window.__cb.Scratch.key('Escape'); });
  // the lottery
  const f = await ev(() => {
    const cb = window.__cb, S = cb.Scratch, St = S.S(); St.jackpot = 2000000;
    const t = S.ticket([3, 9, 14, 22, 31, 38]); const t2 = S.ticket([1, 2, 4, 5, 6, 7]);
    const c0 = cb.Save.d.cash, r = S.draw6(t.draw, [3, 9, 14, 22, 33, 40]);
    return { draw: t.draw, lines: r.lines, best: r.best, won: r.won, paid: cb.Save.d.cash - c0, left: St.tickets.length, jack: St.jackpot, toast: window.__toasts.slice(-1)[0] };
  });
  ok('Cobalt Millions: two quick lines for Saturday; four right pays $150; the jackpot rolls (or someone else won it)', f.lines === 2 && f.best === 4 && f.won === 150 && f.paid === 150 && f.left === 0 && (f.jack === 2400000 || f.jack === 2000000) && /4 right/.test(f.toast || ''), f);
  // Saturday at eight: the draw happens by itself
  const g = await ev(() => { const cb = window.__cb, S = cb.Scratch, St = S.S(); St.lastDraw = -1; S.ticket(); cb.Save.d.day = 5; cb.Time.hour = 20.2; return { before: St.lastDraw }; });
  await step(0.5);
  const g2 = await ev(() => { const St = window.__cb.Scratch.S(); return { last: St.lastDraw, res: St.results && St.results.nums.length, toast: window.__toasts.slice(-1)[0] }; });
  ok('on Saturday at eight the numbers are drawn by themselves and your lines are checked', g2.last === 0 && g2.res === 6 && /Cobalt Millions/.test(g2.toast || ''), { g, g2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
