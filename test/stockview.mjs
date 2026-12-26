// ---------- V164: the stock market ----------
// node test/play.mjs stockview
export async function stockview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 10.2; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.Save.d.cash = 10000; });
  await step(0.5);
  // the hours go by: prices move, the chart grows
  const a = await ev(() => { const cb = window.__cb, S = cb.Stocks.S(), p0 = Object.assign({}, S.px); cb.Time.hour = 11.2; cb.Stocks.update(); cb.Time.hour = 12.2; cb.Stocks.update(); return { n: Object.keys(S.px).length, moved: Object.keys(S.px).filter(t => S.px[t] !== p0[t]).length, hist: S.hist.MRLW.length }; });
  ok('eight companies; each game hour their prices move', a.n === 8 && a.moved >= 6 && a.hist >= 3, a);
  // buy some, then what you do moves them: a store robbed, the grocer down and the lock maker up
  const b = await ev(() => { const cb = window.__cb, S = cb.Stocks.S(), c0 = cb.Save.d.cash, p = S.px.MRLW; cb.Stocks.buy('MRLW', 100); const paid = c0 - cb.Save.d.cash; const h0 = S.px.HFSH, i0 = S.px.IRON; cb.Save.d.stats.robberies = (cb.Save.d.stats.robberies || 0) + 1; cb.Stocks.update(); return { own: S.own.MRLW, paid, want: Math.ceil(p * 100), hf: +(S.px.HFSH / h0 - 1).toFixed(3), ir: +(S.px.IRON / i0 - 1).toFixed(3) }; });
  ok('buy 100 shares; rob a store and the grocer falls, the lock maker climbs', b.own === 100 && b.paid === b.want && b.hf < -0.03 && b.ir > 0.025, b);
  // a hurricane hits: the insurer crashes, and it's news (the feed, and the radio)
  const c = await ev(() => { const cb = window.__cb, S = cb.Stocks.S(), g0 = S.px.GULF, H = cb.Hurricane, on = H.on, k = H.k; H.on = true; H.k = 0.9; cb.Stocks.update(); H.on = on; H.k = k; const news = cb.Radio.newsLine(); return { gulf: +(S.px.GULF / g0 - 1).toFixed(3), last: cb.Stocks.lastNews, feed: (cb.Save.d.feed.posts || []).filter(p => /bayline/.test(p.by)).map(p => p.by + ': ' + p.text).slice(0, 5), radio: news && news.text }; });
  ok('a hurricane: the insurer drops 16%, on the feed and the radio news', c.gulf < -0.15 && c.feed.some(t => /Gulfside/.test(t)) && /Bayline Exchange/.test(c.radio || ''), c);
  // the next morning: a rumoured company reports, and the price jumps
  const d = await ev(() => { const cb = window.__cb, S = cb.Stocks.S(); S.rumor = { t: 'PKAR', up: true }; const p0 = S.px.PKAR; cb.Save.d.day = (cb.Save.d.day || 0) + 1; cb.Time.hour = 8.2; cb.Stocks.update(); return { move: +(S.px.PKAR / S.open.PKAR - 1).toFixed(3), p0, open: S.open.PKAR, rumor: S.rumor }; });
  ok('a new day: the rumoured company reports, its price jumps', Math.abs(d.move) > 0.035, d);
  // the phone: the Bayline Exchange, the list, a company's chart, sell
  await ev(() => { const cb = window.__cb; cb.Dating.openPhone(); });
  await step(0.2);
  const ph = await ev(() => { const cb = window.__cb, P = cb.Dating.ph, row = P.opts.find(o => o.text === 'Bayline Exchange'); if (row) row.fn(); const rows = P.opts.map(o => o.text); const mr = P.opts.find(o => /^MRLW/.test(o.text)); if (mr) mr.fn(); return { row: !!row, rows, chart: !!document.querySelector('#phScreen canvas.stChart'), detail: P.opts.map(o => o.text) }; });
  await shot('phone');
  const sl = await ev(() => { const cb = window.__cb, S = cb.Stocks.S(), P = cb.Dating.ph, c0 = cb.Save.d.cash, p = S.px.MRLW; P.opts.find(o => o.text === 'Sell all').fn(); const got = cb.Save.d.cash - c0; cb.Dating.closePhone(); return { got, want: Math.floor(p * 100), own: S.own.MRLW, realized: Math.round(S.realized) }; });
  ok('on the phone: the exchange, the eight tickers, a chart; sell all', ph.row && ph.rows.filter(r => /^[A-Z]{4} /.test(r)).length === 8 && ph.chart && ph.detail.includes('Sell all') && sl.got === sl.want && sl.own === 0, { ph, sl });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
