// ============================================================
// V214: Bayline Bets, a sportsbook on your phone (I). Every Eastgate FC game at the stadium (Wednesdays, Fridays,
// Saturdays and Sundays at eight) has a market: who wins (or a draw), over or under two and a half goals, and the exact
// score, at odds worked out from how the teams score, less the house's cut. Pick a market, pick a stake, and it's on
// till the final whistle; bets close at kick-off. Then live betting: once the game's under way, the match result at
// odds that move with the score and the clock. The result's the one played out at the stadium, watched or not.
// Winnings land in your account at full time; a big one makes your feed.
// ============================================================
const BETS = { margin: 0.93, stakes: [10, 50, 100, 500, 1000, 5000], lam: [1.5, 1.1], ahead: 3, live: true };
const Sportsbook = {
  ui: null,
  S() { return Save.d.bets || (Save.d.bets = { open: [], placed: 0, won: 0, staked: 0, best: 0, history: [] }); },
  // ---------- the odds: two Poisson scorers, the clock, the score ----------
  probs(lh, la, now = [0, 0]) {
    const P = (l, k) => { let p = Math.exp(-l); for (let i = 1; i <= k; i++) p *= l / i; return p; };
    const grid = []; let H = 0, D = 0, A = 0, over = 0;
    for (let h = 0; h <= 7; h++) for (let a = 0; a <= 7; a++) {
      const p = P(lh, h) * P(la, a), fh = now[0] + h, fa = now[1] + a;
      grid.push({ h: fh, a: fa, p });
      if (fh > fa) H += p; else if (fh === fa) D += p; else A += p;
      if (fh + fa > 2.5) over += p;
    }
    return { H, D, A, over, grid };
  },
  odds(p) { return Math.min(250, Math.max(1.01, Math.round((BETS.margin / Math.max(p, 0.002)) * 100) / 100)); },
  // the games coming up (and tonight's, if it hasn't kicked off)
  games() {
    const d = Save.d.day || 0, out = [];
    for (let k = 0; k <= 7 && out.length < BETS.ahead; k++) {
      const day = d + k;
      if (!Match.isDay(day)) continue;
      const ph = k === 0 ? Match.phase() : { ph: 'off' };
      if (k === 0 && Time.hour >= MATCH.kick + 1.75) continue;
      out.push({ day, vis: Match.visitors(day), when: k === 0 ? 'Tonight' : k === 1 ? 'Tomorrow' : Time.weekday(day), live: k === 0 && (ph.ph === 'first' || ph.ph === 'half' || ph.ph === 'second') });
    }
    return out;
  },
  markets(g) {
    const L = BETS.lam, m = [];
    if (g.live) {
      // (in play: what's left of the game, from the score now)
      const P = Match.phase(), left = Math.max(0, 90 - (P.min || 0)) / 90, now = Match.score(P.min || 0);
      const p = this.probs(L[0] * left, L[1] * left, now);
      m.push({ k: '1', name: `${MATCH.home.short} to win`, p: p.H }, { k: 'X', name: 'A draw', p: p.D }, { k: '2', name: `${g.vis.short} to win`, p: p.A });
      for (const x of m) x.live = `${now[0]}-${now[1]}, ${Math.floor(P.min || 0)}'`;
      return m.map(x => Object.assign(x, { odds: this.odds(x.p) }));
    }
    const p = this.probs(L[0], L[1]);
    m.push({ k: '1', name: `${MATCH.home.short} to win`, p: p.H }, { k: 'X', name: 'A draw', p: p.D }, { k: '2', name: `${g.vis.short} to win`, p: p.A });
    m.push({ k: 'O', name: 'Over 2.5 goals', p: p.over }, { k: 'U', name: 'Under 2.5 goals', p: 1 - p.over });
    const top = p.grid.slice().sort((a, b) => b.p - a.p).slice(0, 6);
    for (const c of top) m.push({ k: `S${c.h}-${c.a}`, name: `Exact score ${MATCH.home.short} ${c.h}-${c.a} ${g.vis.short}`, p: c.p });
    return m.map(x => Object.assign(x, { odds: this.odds(x.p) }));
  },
  // ---------- the phone ----------
  phoneRow(D, P, opt) {
    const S = this.S(), n = S.open.length;
    opt({ text: 'Bayline Bets: football', fn: () => { D.closePhone(); this.open(); } }, n ? `${n} bet${n > 1 ? 's' : ''} on · ${fmtMoney(S.open.reduce((a, b) => a + b.stake * b.odds, 0))} to return` : 'Eastgate FC: bet on the next game');
  },
  open() {
    const st = this.ui = { g: null, m: null };
    HUD.openShop('custom', {
      title: 'Bayline Bets',
      sub: () => st.m ? `${st.m.name} @ ${st.m.odds.toFixed(2)}: how much?` : st.g ? `${MATCH.home.short} v ${st.g.vis.short}, ${st.g.when} at 8pm${st.g.live ? ' (in play)' : ''}` : 'Eastgate FC at the stadium: pick a game',
      items: () => {
        if (!st.g) {
          const G = this.games();
          if (!G.length) return [{ id: 'none', name: 'No games on the board', desc: 'Back soon', price: 0, keepOpen: true, custom: () => {} }];
          return G.map((g, i) => ({ id: 'g' + i, name: `${MATCH.home.short} v ${g.vis.short}`, desc: `${g.when} at 8pm${g.live ? ' · in play now' : ''}`, price: 0, keepOpen: true, custom: () => { st.g = g; } })).concat(this.myBets());
        }
        if (!st.m) {
          const P = Match.phase();
          if (st.g.day === (Save.d.day || 0) && !st.g.live && P.ph !== 'pre' && P.ph !== 'off') return [{ id: 'closed', name: 'Betting\'s closed on this one', desc: 'Back', price: 0, keepOpen: true, custom: () => { st.g = null; } }];
          return this.markets(st.g).map(x => ({ id: 'm' + x.k, name: `${x.name} @ ${x.odds.toFixed(2)}`, desc: x.live ? `In play: ${x.live}` : `About ${Math.round(x.p * 100)}% likely`, price: 0, keepOpen: true, custom: () => { st.m = x; } })).concat([{ id: 'back', name: 'Back', desc: '', price: 0, keepOpen: true, custom: () => { st.g = null; } }]);
        }
        return BETS.stakes.map(s => ({ id: 's' + s, name: `Stake ${fmtMoney(s)}`, desc: `Returns ${fmtMoney(Math.round(s * st.m.odds))} if it comes in`, price: s, keepOpen: true, custom: () => { this.place(st.g, st.m, s); st.m = null; } })).concat([{ id: 'back2', name: 'Back', desc: '', price: 0, keepOpen: true, custom: () => { st.m = null; } }]);
      },
    });
  },
  myBets() {
    return this.S().open.map((b, i) => ({ id: 'b' + i, name: `On: ${b.name} @ ${b.odds.toFixed(2)}`, desc: `${fmtMoney(b.stake)} on ${MATCH.home.short} v ${b.vis}, ${Time.weekday(b.day)}`, price: 0, keepOpen: true, owned: true, custom: () => {} }));
  },
  place(g, m, stake) {
    const S = this.S();
    S.open.push({ day: g.day, vis: g.vis.short, k: m.k, name: m.name, odds: m.odds, stake, live: !!g.live });
    S.placed++; S.staked += stake;
    HUD.toast(`Bayline Bets: ${fmtMoney(stake)} on ${m.name} @ ${m.odds.toFixed(2)}`);
  },
  // ---------- full time: what came in ----------
  update() {
    const S = this.S(); if (!S.open.length || Game.state !== 'play') return;
    const d = Save.d.day || 0, P = Match.phase();
    for (const b of S.open.slice()) {
      const done = b.day < d || (b.day === d && (P.ph === 'full' || (Time.hour >= MATCH.kick + 1.75)));
      if (done) this.settle(b);
    }
  },
  final(day) { const s = [0, 0]; for (const g of Match.plan(day).goals) s[g.side]++; return s; },
  settle(b) {
    const S = this.S(), [h, a] = this.final(b.day);
    S.open = S.open.filter(x => x !== b);
    const won = b.k === '1' ? h > a : b.k === '2' ? a > h : b.k === 'X' ? h === a : b.k === 'O' ? h + a > 2.5 : b.k === 'U' ? h + a < 2.5 : b.k === `S${h}-${a}`;
    const ret = won ? Math.round(b.stake * b.odds) : 0;
    S.history.unshift({ day: b.day, name: b.name, stake: b.stake, ret, score: `${h}-${a}` }); S.history.length = Math.min(S.history.length, 20);
    if (won) {
      Game.addCash(ret); S.won += ret; S.best = Math.max(S.best, ret); Audio.cash && Audio.cash();
      HUD.toast(`Bayline Bets: ${MATCH.home.short} ${h}-${a} ${b.vis}. ${b.name} came in: +${fmtMoney(ret)}`, 'money');
      if (ret >= 5000 && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `${b.name} @ ${b.odds.toFixed(2)} 💰 called it. ${fmtMoney(ret)}`, likes: Math.min(800, 40 + Math.round(ret / 60)) });
    } else HUD.toast(`Bayline Bets: ${MATCH.home.short} ${h}-${a} ${b.vis}. ${b.name}: lost (${fmtMoney(b.stake)})`);
    return ret;
  },
};
