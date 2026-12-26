// ============================================================
// V164: the stock market. The Bayline Exchange, on your phone: eight of the city's companies (the garage that
// fixes your cars, the grocery chain you rob, the casino, the hotel, the seaplane line, the insurer, the lock maker,
// the app you post on), their prices moving every game hour. And moving because of you: rob stores and the grocer
// falls while the lock maker climbs; steal cars and the insurer pays out; a hurricane hammers the insurer, the hotel
// and the airline and boards up the lock maker's books; stream and the app's users climb. Each morning a company or
// two reports, and the price jumps; now and then the feed carries a rumour about one first, mostly right. Buy low,
// sell high, or ride a crash: prices on the radio's news and the feed when something big moves.
// ============================================================
const STOCKS = {
  // ticker, company, opening price, how much it swings (an hour's sigma), its drift (a year, roughly)
  list: [
    ['MRLW', 'Marlow Motors', 42, 0.010, 0.04],
    ['HFSH', 'Harbor Fresh', 28, 0.007, 0.03],
    ['GLDT', 'Gilded Tide Resorts', 96, 0.012, 0.05],
    ['CRWN', 'Coral Crown Hotels', 61, 0.009, 0.04],
    ['PKAR', 'Palm Key Air', 18, 0.016, 0.06],
    ['GULF', 'Gulfside Insurance', 74, 0.008, 0.03],
    ['IRON', 'Ironclad Locks', 22, 0.011, 0.04],
    ['FLSH', 'Flash', 150, 0.018, 0.08],
  ],
  hist: 48,          // hours of history kept for the chart
  lot: [10, 100],    // the buy buttons
};
const Stocks = {
  S() {
    const d = Save.d.stocks || (Save.d.stocks = { px: {}, open: {}, hist: {}, own: {}, cost: {}, hr: -1, day: -1, seen: {}, rumor: null, realized: 0 });
    for (const [t, , p0] of STOCKS.list) { if (d.px[t] === undefined) { d.px[t] = p0; d.open[t] = p0; d.hist[t] = [p0]; d.own[t] = 0; d.cost[t] = 0; } }
    return d;
  },
  name(t) { const r = STOCKS.list.find(x => x[0] === t); return r ? r[1] : t; },
  // a move of pct (0.05: up 5%) on ticker t, for why; big ones make the news
  shock(t, pct, why) {
    const S = this.S();
    if (S.px[t] === undefined) return;
    S.px[t] = Math.max(0.5, +(S.px[t] * (1 + pct)).toFixed(2));
    if (why && Math.abs(pct) >= 0.06) this.news(`${this.name(t)} (${t}) ${pct > 0 ? 'up' : 'down'} ${Math.round(Math.abs(pct) * 100)}%: ${why}`);
  },
  news(text) {
    this.lastNews = text; this.newsT = Game.time;
    if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ by: 'bayline.exchange', text: `📈 ${text}`, official: true });
  },
  // every frame: the hour's moves; what you've been up to since the last look
  update() {
    if (Game.state !== 'play') return;
    const S = this.S(), h = Math.floor(Time.hour), day = Save.d.day || 0, key = day * 24 + h;
    if (S.hr < 0) { S.hr = key; S.day = day; this.watch(S, true); return; }
    this.watch(S);
    if (key === S.hr) return;
    // (a long sleep or a jump in time: a few hours' moves at most, not a hundred)
    const n = Math.min(6, Math.max(1, key - S.hr));
    S.hr = key;
    for (let k = 0; k < n; k++) this.hour(S);
    if (day !== S.day) { S.day = day; this.morning(S); }
  },
  // an hour on the exchange: a random walk with a little drift, the hurricane's pull while it's on
  hour(S) {
    const hk = typeof Hurricane !== 'undefined' && Hurricane.on ? Hurricane.k : 0;
    for (const [t, , , vol, drift] of STOCKS.list) {
      const z = (Math.random() + Math.random() + Math.random() - 1.5) * 2;
      let m = drift / (365 * 24) + vol * z;
      if (hk > 0.2) m += t === 'GULF' || t === 'CRWN' || t === 'PKAR' ? -0.006 * hk : t === 'IRON' ? 0.004 * hk : 0;
      S.px[t] = Math.max(0.5, +(S.px[t] * (1 + m)).toFixed(2));
      const H = S.hist[t]; H.push(S.px[t]); if (H.length > STOCKS.hist) H.shift();
    }
  },
  // a new day: the opening prices; a company or two reports (a rumoured one mostly the way the rumour said)
  morning(S) {
    for (const [t] of STOCKS.list) S.open[t] = S.px[t];
    const R = S.rumor; S.rumor = null;
    const reporters = new Set();
    if (R) reporters.add(R.t);
    while (reporters.size < (Math.random() < 0.5 ? 1 : 2)) reporters.add(pick(STOCKS.list)[0]);
    for (const t of reporters) {
      let up = Math.random() < 0.5;
      if (R && R.t === t) up = Math.random() < 0.72 ? R.up : !R.up;
      const pct = (up ? 1 : -1) * rand(0.04, 0.12);
      this.shock(t, pct, up ? pick(['results beat every forecast', 'a record quarter', 'a big new contract', 'a takeover rumour']) : pick(['results missed badly', 'a recall', 'the boss quit', 'a lawsuit']));
    }
    // (a rumour for tomorrow, now and then)
    if (Math.random() < 0.45) {
      const t = pick(STOCKS.list)[0], up = Math.random() < 0.5;
      S.rumor = { t, up };
      if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ by: pick(['markettalk.cb', 'deepvalue_dan', 'thebaytrader']), text: up ? `Hearing ${this.name(t)} (${t}) has good news coming tomorrow. Not advice. 👀` : `Something's wrong at ${this.name(t)} (${t}). Tomorrow could be ugly. Not advice.` });
    }
  },
  // what you've been up to: the city's counters since the last look, and the moves they make
  watch(S, first) {
    const st = Save.d.stats || {}, cur = { stolen: st.stolen || 0, robberies: st.robberies || 0, kills: st.kills || 0, live: (Save.d.feed && Save.d.feed.followers) || 0, hurr: typeof Hurricane !== 'undefined' && Hurricane.on && Hurricane.k > 0.5 ? 1 : 0 };
    const was = S.seen;
    S.seen = cur;
    if (first || was.stolen === undefined) return;
    const d = k => cur[k] - (was[k] || 0);
    if (d('stolen') > 0) { this.shock('IRON', 0.025 * d('stolen'), 'car thefts are up across the city'); this.shock('GULF', -0.015 * d('stolen'), 'claims for stolen cars'); this.shock('MRLW', 0.008 * d('stolen')); }
    if (d('robberies') > 0) { this.shock('HFSH', -0.035 * d('robberies'), 'another store robbed'); this.shock('IRON', 0.03 * d('robberies'), 'shops are buying better locks'); this.shock('GULF', -0.02 * d('robberies')); }
    if (d('kills') > 0) { const k = Math.min(5, d('kills')); this.shock('CRWN', -0.006 * k); this.shock('GULF', -0.004 * k); }
    if (d('live') > 0) this.shock('FLSH', Math.min(0.05, 0.0004 * d('live')));
    if (cur.hurr && !was.hurr) { this.shock('GULF', -0.16, 'the hurricane\'s claims will be enormous'); this.shock('CRWN', -0.1, 'tourists cancel'); this.shock('PKAR', -0.12, 'flights grounded'); this.shock('IRON', 0.08, 'the city boards up'); }
  },
  // ---------- trading ----------
  value() { const S = this.S(); let v = 0; for (const [t] of STOCKS.list) v += S.own[t] * S.px[t]; return v; },
  buy(t, n) {
    const S = this.S(), p = S.px[t];
    if (n === 'max') n = Math.floor(Save.d.cash / p);
    n = Math.min(n, Math.floor(Save.d.cash / p));
    if (n <= 0) { HUD.toast('Not enough cash on you'); return false; }
    const c = +(n * p).toFixed(2);
    Game.addCash(-Math.ceil(c)); S.own[t] += n; S.cost[t] += c;
    Audio.click && Audio.click(1.2, 0.4);
    HUD.toast(`Bought ${n} ${t} at $${p.toFixed(2)}`);
    return true;
  },
  sell(t, n) {
    const S = this.S(), p = S.px[t];
    if (n === 'all') n = S.own[t];
    n = Math.min(n, S.own[t]);
    if (n <= 0) return false;
    const avg = S.cost[t] / S.own[t], c = n * p;
    S.cost[t] -= avg * n; S.own[t] -= n; if (!S.own[t]) S.cost[t] = 0;
    S.realized += c - avg * n;
    Game.addCash(Math.floor(c)); Audio.cash && Audio.cash();
    HUD.toast(`Sold ${n} ${t} at $${p.toFixed(2)} (${c - avg * n >= 0 ? '+' : '−'}$${Math.abs(Math.round(c - avg * n)).toLocaleString()})`);
    return true;
  },
  // ---------- the phone ----------
  chg(t) { const S = this.S(), o = S.open[t] || S.px[t]; return (S.px[t] - o) / o; },
  fmtChg(x) { return `${x >= 0 ? '▲' : '▼'}${Math.abs(x * 100).toFixed(1)}%`; },
  phoneRow(D, P, opt) {
    const v = this.value();
    opt({ text: 'Bayline Exchange', fn: () => { P.view = 'stocks'; P.tk = null; D.renderPhone(); } }, v > 0 ? `Your stocks $${Math.round(v).toLocaleString()}` : 'Stocks: the city\'s companies, live');
  },
  phoneView(D, P, add, opt) {
    const S = this.S(), t = P.tk;
    if (!t) {
      add('phH', 'Bayline Exchange');
      const v = this.value();
      add('phDs', `${v > 0 ? `Yours: $${Math.round(v).toLocaleString()} · ` : ''}cash $${Save.d.cash.toLocaleString()}${S.realized ? ` · made ${S.realized >= 0 ? '+' : '−'}$${Math.abs(Math.round(S.realized)).toLocaleString()}` : ''}`);
      for (const [tk, nm] of STOCKS.list) opt({ text: `${tk}  $${S.px[tk].toFixed(2)}  ${this.fmtChg(this.chg(tk))}`, fn: () => { P.tk = tk; D.renderPhone(); } }, `${nm}${S.own[tk] ? ` · you own ${S.own[tk].toLocaleString()}` : ''}`);
      opt({ text: 'Back', fn: () => D.phBack() });
      return;
    }
    const p = S.px[t], own = S.own[t], avg = own ? S.cost[t] / own : 0;
    add('phH', `${t} · ${this.name(t)}`);
    add('phDs', `$${p.toFixed(2)}  ${this.fmtChg(this.chg(t))} today${own ? ` · ${own.toLocaleString()} at $${avg.toFixed(2)} (${p >= avg ? '+' : '−'}$${Math.abs(Math.round((p - avg) * own)).toLocaleString()})` : ''}`);
    // the chart: the last two days
    const c = document.createElement('canvas'); c.width = 280; c.height = 84; c.className = 'stChart';
    const g = c.getContext('2d'), H = S.hist[t], lo = Math.min(...H), hi = Math.max(...H), span = hi - lo || 1;
    g.strokeStyle = H[H.length - 1] >= H[0] ? '#5be07a' : '#ff6a5a'; g.lineWidth = 2; g.beginPath();
    H.forEach((v, i) => { const x = 6 + i / Math.max(1, H.length - 1) * 268, y = 78 - (v - lo) / span * 70; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
    $('phScreen').appendChild(c);
    for (const n of STOCKS.lot) opt({ text: `Buy ${n}`, fn: () => { this.buy(t, n); D.renderPhone(); }, dis: Save.d.cash < p * n }, `$${Math.ceil(p * n).toLocaleString()}`);
    opt({ text: 'Buy all you can', fn: () => { this.buy(t, 'max'); D.renderPhone(); }, dis: Save.d.cash < p }, `${Math.floor(Save.d.cash / p).toLocaleString()} shares`);
    opt({ text: 'Sell 10', fn: () => { this.sell(t, 10); D.renderPhone(); }, dis: own < 10 });
    opt({ text: 'Sell all', fn: () => { this.sell(t, 'all'); D.renderPhone(); }, dis: !own }, own ? `$${Math.floor(own * p).toLocaleString()}` : '');
    opt({ text: 'Back', fn: () => { P.tk = null; D.renderPhone(); } });
  },
};
