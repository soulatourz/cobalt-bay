// ============================================================
// V183: Texas Hold'em at the Gilded Tide. The fourth table along deals poker now: you and three of the casino's
// regulars, fixed limit, blinds 25 and 50 (bets of 50 before the turn, 100 after, three raises a round at most),
// played with your chips. Two cards each, five on the table, the best five of seven wins. The regulars play their
// cards (they work out how good their hand is against the rest of the table, and now and then they bluff); one who
// goes broke gets up and someone new sits down. Fold, check or call, bet or raise; Deal for the next hand.
// ============================================================
const POKER = { sb: 25, bb: 50, small: 50, big: 100, cap: 3, stack: 3000, names: ['Vivian', 'Ozzie', 'Marguerite', 'Lou', 'Dmitri', 'Carmen', 'Hank', 'Priya', 'Teo', 'June'] };
const PK_R = ['', '', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], PK_S = ['♠', '♥', '♦', '♣'];
const PK_CAT = ['high card', 'a pair', 'two pair', 'three of a kind', 'a straight', 'a flush', 'a full house', 'four of a kind', 'a straight flush'];
// the value of five cards: category first, then the ranks that break ties (bigger is better)
function pkEval5(c) {
  const rs = c.map(x => x.r).sort((a, b) => b - a), flush = c.every(x => x.s === c[0].s);
  const cnt = {}; for (const r of rs) cnt[r] = (cnt[r] || 0) + 1;
  const groups = Object.entries(cnt).map(([r, n]) => [n, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const uniq = [...new Set(rs)];
  let straight = 0;
  if (uniq.length === 5) { if (uniq[0] - uniq[4] === 4) straight = uniq[0]; else if (uniq[0] === 14 && uniq[1] === 5) straight = 5; }
  let cat, keys;
  if (straight && flush) { cat = 8; keys = [straight]; }
  else if (groups[0][0] === 4) { cat = 7; keys = [groups[0][1], groups[1][1]]; }
  else if (groups[0][0] === 3 && groups[1][0] === 2) { cat = 6; keys = [groups[0][1], groups[1][1]]; }
  else if (flush) { cat = 5; keys = rs; }
  else if (straight) { cat = 4; keys = [straight]; }
  else if (groups[0][0] === 3) { cat = 3; keys = groups.map(g => g[1]); }
  else if (groups[0][0] === 2 && groups[1][0] === 2) { cat = 2; keys = groups.map(g => g[1]); }
  else if (groups[0][0] === 2) { cat = 1; keys = groups.map(g => g[1]); }
  else { cat = 0; keys = rs; }
  let v = cat; for (let i = 0; i < 5; i++) v = v * 15 + (keys[i] || 0);
  return v;
}
// the best five of seven (or six, or five)
function pkBest(cards) {
  const n = cards.length;
  if (n === 5) return pkEval5(cards);
  let best = -1;
  if (n === 6) { for (let a = 0; a < 6; a++) { const v = pkEval5(cards.filter((_, i) => i !== a)); if (v > best) best = v; } return best; }
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const v = pkEval5(cards.filter((_, i) => i !== a && i !== b)); if (v > best) best = v; }
  return best;
}
const pkCat = v => Math.floor(v / 759375);   // 15^5
const pkName = c => PK_R[c.r] + PK_S[c.s];
const Poker = {
  T: null, fast: false,
  // ---------- the table ----------
  open() {
    const C = Casino;
    if (!this.T) {
      const seats = [{ name: 'You', you: true }];
      for (let i = 0; i < 3; i++) seats.push(this.newRegular(seats));
      this.T = { seats, btn: Math.floor(Math.random() * 4), hand: null, log: [] };
    }
    C.head('Texas Hold\'em', `Fixed limit: blinds ${POKER.sb} and ${POKER.bb}, bets of ${POKER.small} before the turn and ${POKER.big} after, three raises a round. With your chips.`);
    this.draw();
  },
  newRegular(seats) {
    const used = (seats || (this.T ? this.T.seats : [])).map(s => s.name);
    return { name: pick(POKER.names.filter(n => !used.includes(n))), stack: POKER.stack, tight: rand(0.85, 1.15), bluff: rand(0.04, 0.12) };
  },
  stack(s) { return s.you ? (Save.d.chips || 0) : s.stack; },
  take(s, n) { n = Math.min(n, this.stack(s)); if (s.you) Casino.chips(-n); else s.stack -= n; return n; },
  give(s, n) { if (s.you) Casino.chips(n); else s.stack += n; },
  deck() { const d = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) d.push({ r, s }); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; },
  // ---------- a hand ----------
  deal() {
    const T = this.T;
    if ((Save.d.chips || 0) < POKER.bb * 2) { Casino.msg('You need some chips to sit in: the cashier sells them.', '#e8a06a'); return; }
    // (anyone broke gets up; someone new sits down)
    for (let i = 1; i < 4; i++) if (T.seats[i].stack < POKER.bb * 2) { const was = T.seats[i].name; T.seats[i] = this.newRegular(); T.log.unshift(`${was} is out of chips: ${T.seats[i].name} sits down`); }
    T.btn = (T.btn + 1) % 4;
    Casino.msg('');
    const d = this.deck();
    const H = T.hand = { deck: d, board: [], pot: 0, street: 0, bet: 0, raises: 0, turn: -1, toAct: [], done: false, players: T.seats.map((s, i) => ({ i, s, cards: [d.pop(), d.pop()], in: true, put: 0, st: 0, acted: false })) };
    T.log = [];
    const sbI = (T.btn + 1) % 4, bbI = (T.btn + 2) % 4;
    this.post(H.players[sbI], POKER.sb); this.post(H.players[bbI], POKER.bb);
    H.bet = POKER.bb;
    T.log.unshift(`${H.players[sbI].s.name} posts ${POKER.sb}, ${H.players[bbI].s.name} posts ${POKER.bb}`);
    this.round((bbI + 1) % 4);
  },
  post(p, n) { const a = this.take(p.s, n); p.put += a; p.st += a; this.T.hand.pot += a; },
  // a betting round, starting with seat `first`
  round(first) {
    const H = this.T.hand;
    H.raises = 0;
    for (const p of H.players) p.acted = false;
    H.turn = first;
    this.next();
  },
  live() { return this.T.hand.players.filter(p => p.in); },
  next() {
    const H = this.T.hand;
    if (H.done) return;
    if (this.live().length === 1) { this.win([this.live()[0]]); return; }
    // (everyone still in has acted and matched the bet: on to the next street)
    if (this.live().every(p => (p.acted && p.st === H.bet) || this.stack(p.s) === 0)) { this.street(); return; }
    let i = H.turn, k = 0;
    while (k++ < 5 && (!H.players[i].in || (H.players[i].acted && H.players[i].st === H.bet) || this.stack(H.players[i].s) === 0)) i = (i + 1) % 4;
    H.turn = i;
    const p = H.players[i];
    this.draw();
    if (p.s.you) return;   // (your turn: the buttons)
    const go = () => { if (this.T && this.T.hand === H && !H.done) { this.aiAct(p); } };
    if (this.fast) go(); else setTimeout(go, rand(500, 1100));
  },
  size() { return this.T.hand.street >= 2 ? POKER.big : POKER.small; },
  act(p, what) {
    const H = this.T.hand, owe = H.bet - p.st, T = this.T;
    if (what === 'fold') { p.in = false; T.log.unshift(`${p.s.name} folds`); }
    else if (what === 'call') { if (owe > 0) { this.post(p, owe); T.log.unshift(`${p.s.name} calls ${owe}`); } else T.log.unshift(`${p.s.name} checks`); }
    else if (what === 'raise') {
      const amt = owe + this.size();
      this.post(p, amt); H.bet = p.st; H.raises++;
      for (const q of H.players) if (q !== p) q.acted = false;
      T.log.unshift(`${p.s.name} ${owe > 0 ? 'raises' : 'bets'} ${this.size()}`);
    }
    p.acted = true;
    H.turn = (p.i + 1) % 4;
    if (!p.s.you && Audio.click) Audio.click(0.5, 1.2);
    this.next();
  },
  // you: from the buttons
  you(what) {
    const H = this.T && this.T.hand; if (!H || H.done) return;
    const p = H.players[H.turn]; if (!p || !p.s.you) return;
    if (what === 'raise' && H.raises >= POKER.cap) what = 'call';
    if (what !== 'fold' && this.stack(p.s) < H.bet - p.st) what = 'call';
    this.act(p, what);
  },
  // the regulars: how good is this hand against the table (a quick count of deals), against what it costs
  aiAct(p) {
    const H = this.T.hand, owe = H.bet - p.st, n = this.live().length - 1;
    const eq = this.equity(p.cards, H.board, n, 160);
    const odds = owe > 0 ? owe / (H.pot + owe) : 0, fair = 1 / (n + 1), strong = eq > fair * 1.55 * p.s.tight || (eq > 0.72);
    let what;
    if (strong && H.raises < POKER.cap && Math.random() < 0.85) what = 'raise';
    else if (owe === 0) what = Math.random() < p.s.bluff && H.raises < POKER.cap ? 'raise' : 'call';
    else if (eq > odds * p.s.tight + 0.04 || (H.street === 0 && eq > fair * 0.9)) what = 'call';
    else what = Math.random() < p.s.bluff * 0.5 ? 'call' : 'fold';
    if (what === 'raise' && this.stack(p.s) < owe + this.size()) what = 'call';
    this.act(p, what);
  },
  equity(hole, board, opp, iters) {
    const used = new Set([...hole, ...board].map(c => c.r * 4 + c.s));
    const rest = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) if (!used.has(r * 4 + s)) rest.push({ r, s });
    let score = 0;
    for (let it = 0; it < iters; it++) {
      for (let i = rest.length - 1; i > rest.length - 1 - (opp * 2 + 5 - board.length) && i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
      let k = rest.length - 1;
      const B = board.slice(); while (B.length < 5) B.push(rest[k--]);
      const me = pkBest([...hole, ...B]);
      let best = 0, ties = 0;
      for (let o = 0; o < opp; o++) { const v = pkBest([rest[k--], rest[k--], ...B]); if (v > me) { best = 2; break; } if (v === me) ties++; }
      score += best === 2 ? 0 : ties ? 1 / (ties + 1) : 1;
    }
    return score / iters;
  },
  street() {
    const H = this.T.hand;
    for (const p of H.players) { p.acted = false; p.st = 0; }
    H.bet = 0;
    H.street++;
    if (H.street === 1) { H.deck.pop(); H.board.push(H.deck.pop(), H.deck.pop(), H.deck.pop()); }
    else if (H.street === 2 || H.street === 3) { H.deck.pop(); H.board.push(H.deck.pop()); }
    else { this.showdown(); return; }
    this.round((this.T.btn + 1) % 4);
  },
  showdown() {
    const H = this.T.hand, L = this.live();
    let best = -1, win = [];
    for (const p of L) { p.val = pkBest([...p.cards, ...H.board]); if (p.val > best) { best = p.val; win = [p]; } else if (p.val === best) win.push(p); }
    this.win(win, true);
  },
  win(ws, shown) {
    const H = this.T.hand; H.done = true; H.shown = !!shown;
    const each = Math.floor(H.pot / ws.length);
    for (const p of ws) this.give(p.s, each);
    const me = ws.find(p => p.s.you), what = shown ? ` with ${PK_CAT[pkCat(ws[0].val)]}` : '';
    this.T.log.unshift(ws.length > 1 ? `Split pot: ${ws.map(p => p.s.name).join(' and ')}${what}` : `${ws[0].s.name} ${ws[0].s.you ? 'win' : 'wins'} ${H.pot.toLocaleString()}${what}`);
    const S = Save.d.poker || (Save.d.poker = { hands: 0, won: 0, net: 0 });
    S.hands++;
    const mine = H.players[0].put;
    if (me) { S.won++; S.net += each - mine; Audio.cash && Audio.cash(); Casino.msg(`You take ${each.toLocaleString()}${what}`, '#7be093'); }
    else { S.net -= mine; Casino.msg(this.T.log[0], mine ? '#e8a06a' : ''); }
    this.draw();
  },
  // ---------- drawing it ----------
  draw() {
    const T = this.T, H = T.hand, body = $('cBody'), C = Casino;
    if (!body) return;
    const card = c => `<span class="${c.s === 1 || c.s === 2 ? 'r' : ''}">${pkName(c)}</span>`;
    const back = '<span class="back">🂠🂠</span>';
    let html = '';
    if (!H) html = '<div class="hand">Deal to start a hand.</div>';
    else {
      html += `<div class="hand"><small>Table · pot ${H.pot.toLocaleString()}</small><div class="cards">${H.board.map(card).join(' ') || '<span class="back">· · ·</span>'}</div></div>`;
      for (let k = 1; k < 4; k++) {
        const p = H.players[k], s = p.s, showIt = H.done && H.shown && p.in;
        html += `<div class="hand" style="opacity:${p.in ? 1 : 0.45}"><small>${s.name}${T.btn === k ? ' (D)' : ''} · ${s.stack.toLocaleString()} chips${p.put ? ' · in ' + p.put : ''}${H.turn === k && !H.done ? ' · thinking…' : ''}</small><div class="cards" style="font-size:20px">${showIt ? p.cards.map(card).join(' ') : p.in ? back : 'folded'}</div></div>`;
      }
      const me = H.players[0];
      html += `<div class="hand"><small>You${T.btn === 0 ? ' (D)' : ''}${me.put ? ' · in ' + me.put : ''}${H.board.length >= 3 && me.in ? ' · ' + PK_CAT[pkCat(pkBest([...me.cards, ...H.board]))] : ''}</small><div class="cards">${me.cards.map(card).join(' ')}</div></div>`;
      html += `<div class="hand"><small>${T.log.slice(0, 3).join(' · ')}</small></div>`;
    }
    body.innerHTML = html;
    const mine = H && !H.done && H.players[H.turn] && H.players[H.turn].s.you;
    if (!H || H.done) C.btns([{ t: 'Deal', fn: () => this.deal() }]);
    else {
      const owe = H.bet - H.players[0].st;
      C.btns([
        { t: 'Fold', off: !mine, fn: () => this.you('fold') },
        { t: owe > 0 ? `Call ${owe}` : 'Check', off: !mine, fn: () => this.you('call') },
        { t: `${H.bet > 0 ? 'Raise' : 'Bet'} ${this.size()}`, off: !mine || H.raises >= POKER.cap, fn: () => this.you('raise') },
      ]);
    }
    C.money();
  },
};
Casino.poker = () => Poker.open();
