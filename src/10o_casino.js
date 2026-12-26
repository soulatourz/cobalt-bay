// ============================================================
// The casino: the Gilded Tide, a casino resort on the beach boulevard in Sandline, open all hours. The building is
// 02h/04l, the people in it 10s; this is the door, the trouble and the games.
//  - The doors: smart dress only (the suit, the linen or the night-out look from your wardrobe; no tracksuit, no
//    beachwear, and nobody in a ski mask). Start trouble inside and security walks you out, and you're barred
//    for the rest of the day.
//  - Inside, under the chandeliers: rows of slot machines, the blackjack and roulette tables with their dealers
//    and people playing, the cashier's cage, where you buy chips and cash them in, a round bar, a pianist.
//  - The games: slots (three reels), blackjack (dealer stands on all 17s, blackjack pays 3 to 2, double down on
//    two cards), American roulette (red or black, odd or even, high or low, the dozens, or a single number).
//    At a slot machine or a blackjack table you take a stool; get up from the game and you get up from it.
//  - Pull a gun inside and it's a robbery: a bag of the cage's cash and four stars of police.
// ============================================================
const CASINO_NAME = 'THE GILDED TIDE';
// the outfits that get you in (OUTFITS in 10c: the suit, the linen, the night-out look)
const CASINO_DRESS = new Set([1, 2, 3]);
const SLOT_SYMS = [['7', '#e8323a', 1], ['W', '#3ab0e8', 2], ['BAR', '#f2f0ea', 4], ['BELL', '#f2c14e', 6], ['LEMON', '#e8e23a', 8], ['CHERRY', '#d8264a', 9]];
const SLOT_PAY = { '7': 60, W: 30, BAR: 14, BELL: 8, LEMON: 5, CHERRY: 4 };
const RL_RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const Casino = {
  s: null, open: false, game: null, blockBox: null, ropes: [], said: 0, seat: null,
  // ---- the resort's doors (02h): a rope across each pair, taken down for those dressed for it ----
  layout() {
    if (!RES.ropes) return;
    this.s = { id: 'resort', out: RES.out, inn: RES.inn, W: { nx: 0, nz: 1 }, name: CASINO_NAME };
    this.ropes = RES.ropes; this.blockBox = RES.ropes[0];
  },
  inside() { return !!this.s && inResort(Player.x, Player.z); },
  init() { if (Save.d.chips === undefined) Save.d.chips = 0; },
  blips() { return this.s ? [{ x: this.s.out.x, z: this.s.out.z + 4, glyph: 'C', color: '#e8c46a', small: true, name: CASINO_NAME, desc: 'Casino resort: slots, blackjack, roulette, a bar. Smart dress.' }] : []; },
  dressed() {
    if (typeof Mask !== 'undefined' && Mask.on) return false;
    // (it's your casino: you come in as you are)
    if (typeof Biz !== 'undefined' && Biz.owns('casino')) return true;
    // (and clean: not sweated through, grimy or spotted down the front)
    if (this.grubby()) return false;
    const H = Save.d.home, o = H ? H.outfit : 0;
    // your own clothes from the shops in town: a jacket, a shirt with a collar or a dress; no hoodie, vest or
    // joggers, and shorts only under a proper shirt (as with the linen)
    if (o === 'mine') { const m = (H && H.mine) || {}; return (!!m.jacket || !!m.collar || !!m.dress) && !m.hoodie && !(m.sleeve < 0 && !m.dress) && !(m.shorts && !m.collar) && m.bottomKind !== 2; }
    return CASINO_DRESS.has(o);
  },
  barred() { return Save.d.casinoBar && Brain.now() < Save.d.casinoBar; },
  grubby() { if (typeof Laundry === 'undefined' || !Save.d.home) return false; const r = Laundry.rec(); return r.sweat > 0.55 || r.grime > 0.35 || r.stains > 0.3 || Laundry.smell(r) > 0.6; },
  update(dt) {
    const s = this.s;
    if (!s) return;
    // the doors: open to you only if you're dressed for it (and not barred)
    const inside = this.inside(), H = RES.hall;
    const near = !inside && Player.z > H.z1 - 0.5 && Player.z < H.z1 + 3.5 && RES.doors.some(([d0, d1]) => Player.x > d0 - 1.5 && Player.x < d1 + 1.5);
    const ok = this.dressed() && !this.barred();
    for (const r of this.ropes) r.dead = ok;
    if (typeof Resort !== 'undefined') Resort.setRopes(!ok);
    if (near && !ok && Game.time - this.said > 6) {
      this.said = Game.time;
      const g = (typeof ResortLife !== 'undefined' && ResortLife.doorman()) || this.guard();
      const line = this.barred() ? 'Not tonight. You know why.' : (typeof Mask !== 'undefined' && Mask.on) ? 'Lose the mask, pal.' : this.grubby() ? 'Not like that, buddy. Get cleaned up and change your shirt.' : 'Sorry, dress code. Come back in something smart.';
      if (g) Brain.bark(g, line, 2.6, 'angry'); else HUD.toast(line);
      HUD.hint && HUD.hint('casino', this.barred() ? 'Security won\'t let you back in today.' : 'The Gilded Tide wants smart dress: the suit, the linen or the night-out look from the wardrobe at home, or a jacket, a collared shirt or a dress of your own (no hoodies, vests or joggers).');
    }
    // trouble inside: a gun out, or a fight
    if (inside && !this.job) {
      if (Player.raised && Arsenal.cur !== 'fists' && !Player.vehicle) this.robbery();
      else if (Player.anim && Player.anim.atk && !this.ejectT) { this.ejectT = 1.5; }
    }
    if (this.ejectT > 0 && (this.ejectT -= dt) <= 0) { this.ejectT = 0; this.eject('Security walks you out. Don\'t come back today.'); }
    if (this.job) this.tickRob(this.job, dt);
    if (this.open && (!inside || Player.health <= 0)) this.close();
  },
  guard() { return typeof ResortLife !== 'undefined' ? ResortLife.guard() : null; },
  // out the doors, barred for the day
  eject(msg) {
    this.close();
    if (Acts.cur) Acts.abort();
    Save.d.casinoBar = Brain.now() + 24;
    Player.place(RES.out.x + rand(-1, 1), RES.out.z + 2.5, 0);
    HUD.toast(msg);
  },
  // ---- the robbery: a gun on the cashier, the cage's money in a bag, four stars ----
  robbery() {
    const L = typeof ResortLife !== 'undefined' ? ResortLife.people : [];
    if (!L.length) return;
    const cashier = ResortLife.cashier();
    if (Acts.cur) Acts.abort();
    // (V130: your partner in on it covers the guards: hands up, no gunfight; both windows emptied)
    const crew = Duo.withYou();
    this.job = { t: 0, cashier, paid: false, crew };
    for (const p of L) {
      if (p.dead || p.removed) continue;
      p.bench = null; p.anim.benchW = 0; p.piano = false;
      if (p.staff === 'guard' && crew) { p.state = 'handsup'; p.timer = 1e9; p.handsUpT = 2; p.tag = null; continue; }
      if (p.staff === 'guard') { p.arm('pistol', { acc: 1.1, dmg: 0.45, cover: 0.5 }); p.hostile = true; p.aggro = 30; p.state = 'gunfight'; p.tag = null; continue; }
      if (p === cashier) { p.state = 'handsup'; p.timer = 1e9; continue; }
      p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = Player.x; p.flee.z = Player.z; p.panic = true; p.tag = null;
    }
    Police.crime('holdup', Player.x, Player.z);
    if (crew) Game.later(1.2, () => HUD.toast(`${Duo.them()} has the guards on the floor: nobody's drawing on you.`));
    this.close();
  },
  tickRob(J, dt) {
    J.t += dt;
    const c = J.cashier;
    if (!J.paid && c && !c.dead && J.t > 3.5 && d2(c.x, c.z, Player.x, Player.z) < 7 * 7) {
      J.paid = true;
      const take = Math.round(rand(14000, 26000) * (J.crew ? 1.35 : 1) / 50) * 50;
      const mk = StoreRob.pay(take, 0.4).marked;
      HUD.toast(`The cashier pushes a bag through the bars: $${take.toLocaleString()}${mk ? ` (${fmtMoney(mk)} of it marked)` : ''}`);
      Police.addHeat(2, J.crew ? 3 : 4, null, typeof Mask !== 'undefined' && Mask.on);
      if (J.crew) HUD.toast(`${Duo.them()} cleaned out the second window too.`);
      Save.d.casinoBar = Brain.now() + 72;
    }
    if (J.t > 40 || !this.inside()) this.job = null;
  },
  // ---------- the games (a panel over the table you're at) ----------
  ui() {
    if (this.el) return this.el;
    const el = document.createElement('div');
    el.className = 'shop plate casino'; el.id = 'casinoUI'; el.hidden = true;
    el.innerHTML = '<h3 id="cTitle"></h3><div class="sub" id="cSub"></div><div class="cMoney" id="cMoney"></div><div id="cBody"></div><div class="cMsg" id="cMsg" role="status" aria-live="polite"></div><div id="cBtns" class="cBtns"></div><button class="close" id="cClose">Leave the table <span class="fine">(Esc)</span></button>';
    ($('hud') || document.body).appendChild(el);
    const st = document.createElement('style');
    st.textContent = `#casinoUI{max-width:min(560px,94vw)} #casinoUI .cMoney{margin:6px 0 10px;font-weight:600;color:#f2dd9a} #casinoUI canvas{display:block;margin:6px auto;max-width:100%;border-radius:8px;background:#0c1a12}
      #casinoUI .cBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px} #casinoUI .cBtns button{flex:1 1 auto;min-width:88px;min-height:44px;border-radius:10px;border:1px solid rgba(232,196,106,.5);background:#2a1a12;color:#f7e8c0;font:600 15px/1.2 inherit;cursor:pointer}
      #casinoUI .cBtns button.on{background:#e8c46a;color:#1a1008} #casinoUI .cBtns button:disabled{opacity:.4;cursor:default} #casinoUI .cMsg{min-height:1.5em;margin-top:8px;font-weight:600}
      #casinoUI .cards{font:700 28px/1.3 Georgia,serif;letter-spacing:2px;margin:4px 0} #casinoUI .cards .r{color:#e84a5a} #casinoUI .cards .back{color:#5a6a8a} #casinoUI .hand{margin:6px 0} #casinoUI .hand small{display:block;opacity:.75;font:600 13px inherit}
      @media (max-height:520px){#casinoUI{padding:10px 14px;width:min(680px,calc(100% - 24px));max-width:none} #casinoUI h3{font-size:20px} #casinoUI .sub{display:none} #casinoUI .cMoney{margin:2px 0 4px}
        #casinoUI canvas{max-height:64px;width:auto;margin:2px auto} #casinoUI .cBtns{gap:6px;margin-top:6px} #casinoUI .cBtns button{min-height:36px;min-width:60px;font-size:13px;padding:4px 8px;flex:1 1 17%}
        #casinoUI .cMsg{margin-top:4px;min-height:1.2em} #casinoUI .cards{font-size:21px;margin:0} #casinoUI .hand{margin:2px 0} #casinoUI .close{margin-top:6px;padding:6px}}`;
    document.head.appendChild(st);
    el.querySelector('#cClose').onclick = () => this.close();
    return (this.el = el);
  },
  // seat: a stool to take while you play (a slot machine, a blackjack table)
  openGame(kind, seat) {
    if (this.job) return;
    if (seat && !Acts.cur) { Meals.sit(seat); this.seat = seat; }
    const el = this.ui();
    this.open = true; this.kind = kind; HUD.shopOpen = true; Input.releasePointer();
    el.hidden = false;
    this.bet = this.bet || 25;
    this[kind]();
    this.money();
  },
  close() {
    if (!this.open) return;
    this.open = false; HUD.shopOpen = false; if (this.el) this.el.hidden = true; this.spinning = false; Input.focusGame();
    // up from the stool
    if (this.seat && Acts.cur && Meals.seat === this.seat) Acts.skip();
    this.seat = null;
  },
  key(code) { if (code === 'Escape') this.close(); },
  money() { $('cMoney').textContent = `Chips: ${(Save.d.chips || 0).toLocaleString()}    Cash: $${Math.floor(Save.d.cash).toLocaleString()}    Bank: $${Math.floor(Money.bank()).toLocaleString()}`; },
  msg(t, col) { const m = $('cMsg'); m.textContent = t; m.style.color = col || ''; },
  btns(list) {
    const box = $('cBtns'); box.innerHTML = '';
    for (const b of list) { const e = document.createElement('button'); e.textContent = b.t; if (b.on) e.className = 'on'; if (b.off) e.disabled = true; e.onclick = () => { b.fn(); }; box.appendChild(e); }
  },
  head(title, sub) { $('cTitle').textContent = title; $('cSub').textContent = sub; $('cBody').innerHTML = ''; this.msg(''); },
  chips(n) { Save.d.chips = Math.max(0, (Save.d.chips || 0) + n); this.money(); },
  canBet(n) { if ((Save.d.chips || 0) < n) { this.msg('Not enough chips. The cashier sells them.', '#e8a06a'); return false; } return true; },
  // ---- the cage ----
  cashier() {
    this.head('Cashier', 'Chips for cash, cash for chips. One chip is a dollar.');
    const buy = n => () => { if (!payOr(n)) { this.msg('Not enough cash.', '#e8a06a'); return; } this.chips(n); this.msg(`${n.toLocaleString()} in chips. Good luck.`); Audio.cash && Audio.cash(); };
    this.btns([{ t: 'Buy 100', fn: buy(100) }, { t: 'Buy 500', fn: buy(500) }, { t: 'Buy 2,000', fn: buy(2000) },
      { t: 'Cash out', fn: () => { const n = Save.d.chips || 0; if (!n) { this.msg('You have no chips.'); return; } Save.d.chips = 0; Game.addCash(n); this.money(); this.msg(`$${n.toLocaleString()}, counted out on the counter.`); Audio.cash && Audio.cash(); } }]);
  },
  // ---- slots: three reels, line pays on three of a kind (cherries pay on one or two too) ----
  slots() {
    this.head('Slots', `Three of a kind pays: 7 ×${SLOT_PAY['7']}, wave ×${SLOT_PAY.W}, bar ×${SLOT_PAY.BAR}, bell ×${SLOT_PAY.BELL}, lemon ×${SLOT_PAY.LEMON}, cherry ×${SLOT_PAY.CHERRY}. One cherry gets your bet back, two pay double.`);
    const cv = document.createElement('canvas'); cv.width = 420; cv.height = 150; $('cBody').appendChild(cv);
    this.reels = this.reels || [0, 1, 2];
    this.drawReels(cv, this.reels.map(i => i), 0);
    const bets = [5, 25, 100];
    const draw = () => this.btns([...bets.map(b => ({ t: `Bet ${b}`, on: this.bet === b, fn: () => { this.bet = b; draw(); } })), { t: 'Spin', off: this.spinning, fn: () => this.spin(cv) }]);
    if (!bets.includes(this.bet)) this.bet = 25;
    draw(); this.redraw = draw;
  },
  slotPick() {
    let tot = 0; for (const s of SLOT_SYMS) tot += s[2];
    let r = Math.random() * tot;
    for (let i = 0; i < SLOT_SYMS.length; i++) { r -= SLOT_SYMS[i][2]; if (r <= 0) return i; }
    return SLOT_SYMS.length - 1;
  },
  drawReels(cv, pos, blur) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.fillStyle = '#120a06'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 3; r++) {
      const x0 = 14 + r * 136, w = 120;
      g.fillStyle = '#f2ece0'; g.fillRect(x0, 10, w, H - 20);
      const p = pos[r], i0 = Math.floor(p), f = p - i0;
      for (let k = -1; k <= 1; k++) {
        const s = SLOT_SYMS[((i0 + k) % 6 + 6) % 6], y = H / 2 + (k - f) * 52;
        if (y < 0 || y > H) continue;
        g.save(); g.beginPath(); g.rect(x0, 10, w, H - 20); g.clip();
        g.fillStyle = s[1]; g.strokeStyle = '#1a1008'; g.lineWidth = 3;
        g.font = `800 ${s[0].length > 3 ? 26 : s[0].length > 1 ? 32 : 46}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.globalAlpha = blur ? 0.55 : 1;
        g.strokeText(s[0] === 'W' ? '≈' : s[0], x0 + w / 2, y); g.fillText(s[0] === 'W' ? '≈' : s[0], x0 + w / 2, y);
        g.restore();
      }
      g.strokeStyle = '#e8c46a'; g.lineWidth = 3; g.strokeRect(x0, 10, w, H - 20);
    }
    g.fillStyle = 'rgba(232,50,58,.8)'; g.fillRect(6, H / 2 - 1.5, W - 12, 3);
  },
  spin(cv) {
    if (this.spinning || !this.canBet(this.bet)) return;
    this.chips(-this.bet); this.spinning = true; this.msg('');
    const res = [this.slotPick(), this.slotPick(), this.slotPick()], start = this.reels.slice(), t0 = performance.now();
    // each reel turns a few times over and stops on its symbol, left to right
    const ends = res.map((r, i) => { const base = Math.floor(start[i]) + 12 + i * 6; return base + ((r - base) % 6 + 6) % 6; });
    Audio.tone && Audio.ctx && Audio.tone(Audio.ctx.currentTime, 520, 0.08, 0.05, 'square');
    const step = () => {
      if (!this.open) { this.spinning = false; return; }
      const t = (performance.now() - t0) / 1000;
      const pos = ends.map((e, i) => { const d = 1.1 + i * 0.45, k = clamp(t / d, 0, 1), ease = 1 - Math.pow(1 - k, 3); return start[i] + (e - start[i]) * ease; });
      this.drawReels(cv, pos, t < 1.6);
      if (t < 2.05) { requestAnimationFrame(step); return; }
      this.reels = res.slice(); this.spinning = false;
      const sy = res.map(i => SLOT_SYMS[i][0]);
      let win = 0;
      if (sy[0] === sy[1] && sy[1] === sy[2]) win = this.bet * SLOT_PAY[sy[0]];
      else { const ch = sy.filter(s => s === 'CHERRY').length; if (ch === 2) win = this.bet * 2; else if (ch === 1) win = this.bet; }
      if (win) { this.chips(win); this.msg(win >= this.bet * 8 ? `JACKPOT! ${win.toLocaleString()} chips.` : `You win ${win.toLocaleString()}.`, '#7be093'); Audio.cash && Audio.cash(); }
      else this.msg('No luck.');
      this.redraw && this.redraw();
    };
    requestAnimationFrame(step);
    this.redraw && this.redraw();
  },
  // ---- blackjack: dealer stands on all 17s, blackjack pays 3 to 2, double down on two cards ----
  blackjack() {
    this.head('Blackjack', 'Get closer to 21 than the dealer without going over. Dealer stands on 17. Blackjack pays 3 to 2.');
    this.bj = { stage: 'bet' };
    this.bjDraw();
  },
  card() {
    const S = this.shoe;
    if (!S || S.length < 20) { this.shoe = []; for (let d = 0; d < 6; d++) for (const s of '♠♥♦♣') for (const r of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) this.shoe.push(r + s); this.shoe.sort(() => Math.random() - 0.5); }
    return this.shoe.pop();
  },
  total(h) {
    let t = 0, aces = 0;
    for (const c of h) { const r = c.slice(0, -1); if (r === 'A') { aces++; t += 11; } else t += /[JQK]/.test(r) ? 10 : +r; }
    while (t > 21 && aces) { t -= 10; aces--; }
    return t;
  },
  bjDraw() {
    const B = this.bj, body = $('cBody');
    // (the dealer's second card face down until the hand is over)
    const show = (h, hide) => h.map((c, i) => hide && i === 1 ? '<span class="back">??</span>' : `<span class="${/[♥♦]/.test(c) ? 'r' : ''}">${c}</span>`).join(' ');
    body.innerHTML = B.stage === 'bet' ? '<div class="hand">Place a bet to deal.</div>'
      : `<div class="hand"><small>Dealer${B.stage === 'done' ? ' · ' + this.total(B.d) : ''}</small><div class="cards">${show(B.d, B.stage !== 'done')}</div></div>
         <div class="hand"><small>You · ${this.total(B.p)}${B.bet ? ' · bet ' + B.bet : ''}</small><div class="cards">${show(B.p)}</div></div>`;
    const bets = [10, 50, 100, 500];
    if (B.stage === 'bet' || B.stage === 'done') {
      if (!bets.includes(this.bet)) this.bet = 50;
      this.btns([...bets.map(b => ({ t: `Bet ${b}`, on: this.bet === b, fn: () => { this.bet = b; this.bjDraw(); } })), { t: 'Deal', fn: () => this.bjDeal() }]);
    } else this.btns([{ t: 'Hit', fn: () => this.bjHit() }, { t: 'Stand', fn: () => this.bjStand() }, { t: 'Double', off: B.p.length !== 2 || (Save.d.chips || 0) < B.bet, fn: () => this.bjDouble() }]);
  },
  bjDeal() {
    if (!this.canBet(this.bet)) return;
    this.chips(-this.bet);
    const B = this.bj = { stage: 'play', bet: this.bet, p: [this.card(), this.card()], d: [this.card(), this.card()] };
    this.msg('');
    const pj = this.total(B.p) === 21, dj = this.total(B.d) === 21;
    if (pj || dj) {
      B.stage = 'done';
      if (pj && !dj) { const w = Math.floor(B.bet * 2.5); this.chips(w); this.msg(`Blackjack! You win ${(w - B.bet).toLocaleString()}.`, '#7be093'); }
      else if (pj && dj) { this.chips(B.bet); this.msg('Both blackjack. Push.'); }
      else this.msg('Dealer has blackjack.', '#e8a06a');
    }
    this.bjDraw();
  },
  bjHit() {
    const B = this.bj; B.p.push(this.card());
    if (this.total(B.p) > 21) { B.stage = 'done'; this.msg(`Bust with ${this.total(B.p)}.`, '#e8a06a'); }
    else if (this.total(B.p) === 21) { this.bjStand(); return; }
    this.bjDraw();
  },
  bjDouble() { const B = this.bj; if ((Save.d.chips || 0) < B.bet) return; this.chips(-B.bet); B.bet *= 2; B.p.push(this.card()); if (this.total(B.p) > 21) { B.stage = 'done'; this.msg(`Bust with ${this.total(B.p)}.`, '#e8a06a'); this.bjDraw(); } else this.bjStand(); },
  bjStand() {
    const B = this.bj;
    while (this.total(B.d) < 17) B.d.push(this.card());
    const p = this.total(B.p), d = this.total(B.d);
    B.stage = 'done';
    if (d > 21 || p > d) { this.chips(B.bet * 2); this.msg(d > 21 ? `Dealer busts. You win ${B.bet.toLocaleString()}.` : `${p} beats ${d}. You win ${B.bet.toLocaleString()}.`, '#7be093'); }
    else if (p === d) { this.chips(B.bet); this.msg(`${p} each. Push.`); }
    else this.msg(`Dealer's ${d} beats your ${p}.`, '#e8a06a');
    this.bjDraw();
  },
  // ---- roulette: an American wheel (0 and 00) ----
  roulette() {
    this.head('Roulette', 'Pick a bet and spin. Red, black, odd, even, low or high pays 1 to 1; a dozen 2 to 1; a single number 35 to 1.');
    const cv = document.createElement('canvas'); cv.width = 420; cv.height = 110; $('cBody').appendChild(cv);
    this.rlCv = cv; this.rlPick = this.rlPick || 'red'; this.rlNum = this.rlNum || 17;
    this.rlDrawStrip(this.rlPos || 0, 0);   // (where the wheel stopped last time)
    this.rlBtns();
  },
  rlBtns() {
    const P = this.rlPick, bets = [10, 50, 100, 500];
    if (!bets.includes(this.bet)) this.bet = 50;
    const opt = (k, t) => ({ t, on: P === k, fn: () => { this.rlPick = k; this.rlBtns(); } });
    this.btns([opt('red', 'Red'), opt('black', 'Black'), opt('odd', 'Odd'), opt('even', 'Even'), opt('low', '1-18'), opt('high', '19-36'), opt('d1', '1st 12'), opt('d2', '2nd 12'), opt('d3', '3rd 12'),
      { t: `Number ${this.rlNum}`, on: P === 'num', fn: () => { if (P === 'num') this.rlNum = (this.rlNum % 36) + 1; this.rlPick = 'num'; this.rlBtns(); } },
      ...bets.map(b => ({ t: `Bet ${b}`, on: this.bet === b, fn: () => { this.bet = b; this.rlBtns(); } })), { t: 'Spin', off: this.spinning, fn: () => this.rlSpin() }]);
  },
  // the wheel's pockets in order round it, drawn as a strip that slides past a marker
  RL_ORDER: [0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, 37, 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2],
  rlDrawStrip(pos, blur) {
    const g = this.rlCv.getContext('2d'), W = this.rlCv.width, H = this.rlCv.height, O = this.RL_ORDER, cw = 46;
    g.fillStyle = '#0c1a12'; g.fillRect(0, 0, W, H);
    const i0 = Math.floor(pos), f = pos - i0;
    for (let k = -6; k <= 6; k++) {
      const n = O[((i0 + k) % 38 + 38) % 38], x = W / 2 + (k - f) * cw - cw / 2;
      g.fillStyle = n === 0 || n === 37 ? '#1a8a4a' : RL_RED.has(n) ? '#c8202e' : '#141416';
      g.fillRect(x + 2, 22, cw - 4, H - 44);
      g.fillStyle = '#f2ece0'; g.font = '700 20px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = blur ? 0.6 : 1;
      g.fillText(n === 37 ? '00' : String(n), x + cw / 2, H / 2); g.globalAlpha = 1;
    }
    g.fillStyle = '#e8c46a'; g.beginPath(); g.moveTo(W / 2 - 9, 6); g.lineTo(W / 2 + 9, 6); g.lineTo(W / 2, 20); g.fill();
    g.beginPath(); g.moveTo(W / 2 - 9, H - 6); g.lineTo(W / 2 + 9, H - 6); g.lineTo(W / 2, H - 20); g.fill();
  },
  rlSpin() {
    if (this.spinning || !this.canBet(this.bet)) return;
    this.chips(-this.bet); this.spinning = true; this.msg('');
    const res = Math.floor(Math.random() * 38), idx = this.RL_ORDER.indexOf(res), start = this.rlLast === undefined ? 0 : this.rlPos || 0;
    const end = Math.floor(start) + 38 * 3 + ((idx - Math.floor(start)) % 38 + 38) % 38, t0 = performance.now(), bet = this.bet, pickK = this.rlPick, num = this.rlNum;
    const step = () => {
      if (!this.open) { this.spinning = false; return; }
      const t = (performance.now() - t0) / 1000, k = clamp(t / 3.4, 0, 1), ease = 1 - Math.pow(1 - k, 3);
      const pos = start + (end - start) * ease;
      this.rlPos = pos; this.rlDrawStrip(pos, k < 0.75);
      if (k < 1) { requestAnimationFrame(step); return; }
      this.spinning = false; this.rlLast = res;
      const n = res, zero = n === 0 || n === 37;
      const won = {
        red: !zero && RL_RED.has(n), black: !zero && !RL_RED.has(n), odd: !zero && n % 2 === 1, even: !zero && n % 2 === 0,
        low: !zero && n <= 18, high: !zero && n >= 19, d1: !zero && n <= 12, d2: !zero && n > 12 && n <= 24, d3: !zero && n > 24, num: n === num,
      }[pickK];
      const mult = pickK === 'num' ? 36 : pickK[0] === 'd' ? 3 : 2;
      const name = n === 37 ? '00' : String(n), col = zero ? 'green' : RL_RED.has(n) ? 'red' : 'black';
      if (won) { this.chips(bet * mult); this.msg(`${name} ${col}. You win ${(bet * (mult - 1)).toLocaleString()}.`, '#7be093'); Audio.cash && Audio.cash(); }
      else this.msg(`${name} ${col}. The house wins.`);
      this.rlBtns();
    };
    requestAnimationFrame(step);
    this.rlBtns();
  },
};
