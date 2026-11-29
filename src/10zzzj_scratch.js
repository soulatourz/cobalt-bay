// ============================================================
// V211: scratch cards and the lottery. At the counter of any corner store, mini mart or liquor store: three scratch
// cards and a ticket for Saturday's draw. A card comes up on screen under its silver coating: scratch it off with the
// mouse (or a finger), or Space to scratch the lot. Three matching amounts win that amount. Lucky Gator ($2, top prize
// $5,000), Sunshine 7s ($5, $50,000) and Cobalt Gold ($20, $500,000); like the real thing, they pay back about
// seventy cents in the dollar and you win something on about one card in four. Cobalt Millions: six numbers from 1 to
// 40, $2 a line, drawn on Saturday at eight in the evening: three, four or five right pay $10, $150 and $5,000, and all
// six is the jackpot (two million and growing every week nobody wins it). All the games are made up.
// ============================================================
const SCRATCH = {
  cards: [
    { id: 'gator', name: 'Lucky Gator', price: 2, col: '#2f8a5a', col2: '#c8e86a', prizes: [[2, 0.12], [4, 0.06], [10, 0.025], [20, 0.01], [100, 0.002], [500, 0.0003], [5000, 0.00002]] },
    { id: 'sevens', name: 'Sunshine 7s', price: 5, col: '#e8781c', col2: '#ffe066', prizes: [[5, 0.12], [10, 0.06], [25, 0.025], [50, 0.01], [250, 0.002], [1000, 0.0004], [50000, 0.000008]] },
    { id: 'gold', name: 'Cobalt Gold', price: 20, col: '#1d2c4a', col2: '#e0b84a', prizes: [[20, 0.12], [40, 0.06], [100, 0.03], [500, 0.006], [2500, 0.0008], [25000, 0.00004], [500000, 0.0000015]] },
  ],
  lotto: { price: 2, n: 6, of: 40, day: 5, hour: 20, jackpot0: 2000000, roll: 400000, pays: { 3: 10, 4: 150, 5: 5000 } },
  W: 380, H: 292,
};
const Scratch = {
  on: false, card: null, el: null,
  S() { return Save.d.scratch || (Save.d.scratch = { cards: 0, spent: 0, won: 0, best: 0, tickets: [], jackpot: SCRATCH.lotto.jackpot0, lastDraw: -1, results: null }); },
  kind(id) { return SCRATCH.cards.find(c => c.id === id); },
  // what a card pays: one roll against its prize table
  roll(K, R = Math.random) { let r = R(); for (const [amt, p] of K.prizes) { if (r < p) return amt; r -= p; } return 0; },
  // (the odds, checked: what a lot of cards pay back on average)
  sim(id, n = 20000) { const K = this.kind(id); let won = 0, wins = 0; for (let i = 0; i < n; i++) { const a = this.roll(K); won += a; if (a) wins++; } return { back: won / (n * K.price), wins: wins / n }; },
  // ---------- at the counter ----------
  counter() {
    const L = SCRATCH.lotto, S = this.S();
    HUD.openShop('custom', {
      title: 'The counter', sub: () => `Cobalt Millions jackpot this Saturday: ${fmtMoney(S.jackpot)}${S.tickets.length ? ` · you have ${S.tickets.length} line${S.tickets.length > 1 ? 's' : ''}` : ''}`,
      items: () => [
        { id: 'snack', name: 'A soda and a bag of chips', desc: '+12 health', price: 3, keepOpen: false, custom: () => { Player.health = Math.min(Player.maxHealth, Player.health + 12); HUD.toast('A soda and a bag of chips.  +12 health'); if (typeof Physique !== 'undefined') Physique.ate('snack'); } },
        ...SCRATCH.cards.map(K => ({ id: 'card-' + K.id, name: `${K.name} scratch card`, desc: `Match three amounts and win it · top prize ${fmtMoney(K.prizes[K.prizes.length - 1][0])}`, price: K.price, keepOpen: false, custom: () => this.open(K) })),
        { id: 'lotto', name: 'Cobalt Millions: a quick-pick line', desc: `Six numbers from 1 to ${L.of}, drawn Saturday at 8pm · three right pays ${fmtMoney(L.pays[3])}`, price: L.price, keepOpen: true, custom: () => this.ticket() },
      ],
    });
  },
  // ---------- a card ----------
  open(K, force) {
    const amt = force !== undefined ? force : this.roll(K), S = this.S();
    S.cards++; S.spent += K.price;
    // the nine amounts under the coating: three of the prize if it won, never three of anything otherwise
    const pool = K.prizes.map(p => p[0]).concat([K.price * 1, K.price * 3]);
    const cells = [];
    if (amt) { cells.push(amt, amt, amt); }
    const count = new Map(); for (const c of cells) count.set(c, (count.get(c) || 0) + 1);
    while (cells.length < 9) { const c = pick(pool); if ((count.get(c) || 0) >= 2 || (amt && c === amt)) continue; cells.push(c); count.set(c, (count.get(c) || 0) + 1); }
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    this.card = { K, amt, cells, done: false, open: new Array(9).fill(false) };
    this.on = true;
    Input.releasePointer && Input.releasePointer();
    this.draw();
  },
  ui() {
    if (this.el) return this.el;
    const el = this.el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45);z-index:60;flex-direction:column;gap:12px;font:600 15px "Barlow Semi Condensed",Arial,sans-serif;color:#fff';
    el.innerHTML = `<div style="position:relative;width:${SCRATCH.W}px;height:${SCRATCH.H}px;max-width:92vw"><canvas id="scBase" width="${SCRATCH.W}" height="${SCRATCH.H}" style="position:absolute;inset:0;width:100%;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.6)"></canvas><canvas id="scTop" width="${SCRATCH.W}" height="${SCRATCH.H}" style="position:absolute;inset:0;width:100%;border-radius:12px;cursor:crosshair;touch-action:none"></canvas></div><div id="scMsg" style="text-shadow:0 1px 3px #000;min-height:22px"></div><div style="display:flex;gap:10px"><button id="scAll" style="font:inherit;padding:6px 14px;border-radius:8px;border:0;background:#f2c12e;color:#111;cursor:pointer">Scratch it all (Space)</button><button id="scClose" style="font:inherit;padding:6px 14px;border-radius:8px;border:0;background:#2a2c30;color:#fff;cursor:pointer">Done (Esc)</button></div>`;
    document.body.appendChild(el);
    const top = el.querySelector('#scTop');
    let down = false;
    const at = (e) => { const r = top.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SCRATCH.W, (e.clientY - r.top) / r.height * SCRATCH.H]; };
    top.addEventListener('pointerdown', e => { down = true; top.setPointerCapture && top.setPointerCapture(e.pointerId); this.scratchAt(...at(e)); });
    top.addEventListener('pointermove', e => { if (down) this.scratchAt(...at(e)); });
    top.addEventListener('pointerup', () => { down = false; this.check(); });
    el.querySelector('#scAll').onclick = () => this.revealAll();
    el.querySelector('#scClose').onclick = () => this.close();
    return el;
  },
  cellRect(i) { const gx = 26, gy = 78, cw = 104, ch = 50, gap = 12; const c = i % 3, r = Math.floor(i / 3); return [gx + c * (cw + gap), gy + r * (ch + gap), cw, ch]; },
  draw() {
    const el = this.ui(), C = this.card, K = C.K, W = SCRATCH.W, H = SCRATCH.H;
    el.style.display = 'flex';
    const b = el.querySelector('#scBase').getContext('2d');
    const gr = b.createLinearGradient(0, 0, W, H); gr.addColorStop(0, K.col); gr.addColorStop(1, '#111'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
    b.fillStyle = K.col2; b.font = '900 30px "Bungee","Arial Black",Impact'; b.textAlign = 'left'; b.textBaseline = 'top'; b.fillText(K.name.toUpperCase(), 22, 16);
    b.font = '700 13px Arial'; b.fillStyle = '#fff'; b.fillText(`MATCH 3 AMOUNTS, WIN THAT AMOUNT  ·  ${fmtMoney(K.price)}`, 24, 54);
    // (a sun for the 7s, a gator's grin, gold bars)
    b.globalAlpha = 0.25; b.fillStyle = K.col2;
    if (K.id === 'sevens') { b.beginPath(); b.arc(W - 46, 36, 26, 0, TAU); b.fill(); }
    else if (K.id === 'gator') { b.beginPath(); b.moveTo(W - 90, 40); b.lineTo(W - 20, 22); b.lineTo(W - 20, 50); b.closePath(); b.fill(); }
    else { b.fillRect(W - 80, 22, 50, 16); b.fillRect(W - 70, 8, 50, 16); }
    b.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {
      const [x, y, w, h] = this.cellRect(i);
      b.fillStyle = '#f4efe2'; b.fillRect(x, y, w, h);
      b.fillStyle = '#1a1a1e'; b.font = '900 22px Arial'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText(fmtMoney(C.cells[i]), x + w / 2, y + h / 2 + 1);
    }
    b.textAlign = 'left'; b.font = '600 9px Arial'; b.fillStyle = 'rgba(255,255,255,.7)'; b.fillText('An original game. Prizes as shown. Overall odds about 1 in 4.5. Play for fun.', 24, H - 14);
    const t = el.querySelector('#scTop').getContext('2d', { willReadFrequently: true });
    t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      const [x, y, w, h] = this.cellRect(i);
      const sg = t.createLinearGradient(x, y, x + w, y + h); sg.addColorStop(0, '#c9ccd1'); sg.addColorStop(0.5, '#eef0f3'); sg.addColorStop(1, '#a9adb3'); t.fillStyle = sg; t.fillRect(x - 2, y - 2, w + 4, h + 4);
      t.fillStyle = 'rgba(80,84,90,.55)'; t.font = '800 11px Arial'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText('SCRATCH', x + w / 2, y + h / 2);
    }
    el.querySelector('#scMsg').textContent = 'Scratch the silver off with the mouse';
  },
  scratchAt(x, y) {
    const C = this.card; if (!C || C.done) return;
    const t = this.el.querySelector('#scTop').getContext('2d', { willReadFrequently: true });
    t.globalCompositeOperation = 'destination-out';
    t.fillStyle = '#000'; t.beginPath(); t.arc(x, y, 14, 0, TAU); t.fill();
    if (Math.random() < 0.08) Audio.ready && Audio.noise && Audio.noise(Audio.ctx.currentTime, 0.05, 0.02, 'highpass', 3000, 0.8);
    if ((this.ck = (this.ck || 0) + 1) % 6 === 0) this.check();
  },
  // which boxes are uncovered enough to read
  check() {
    const C = this.card; if (!C || C.done) return;
    const t = this.el.querySelector('#scTop').getContext('2d', { willReadFrequently: true });
    for (let i = 0; i < 9; i++) {
      if (C.open[i]) continue;
      const [x, y, w, h] = this.cellRect(i), d = t.getImageData(x, y, w, h).data;
      let clear = 0, n = 0; for (let k = 3; k < d.length; k += 4 * 23) { n++; if (d[k] < 40) clear++; }
      if (clear / n > 0.6) C.open[i] = true;
    }
    if (C.open.every(Boolean)) this.result();
  },
  revealAll() {
    const C = this.card; if (!C || C.done) return;
    const t = this.el.querySelector('#scTop').getContext('2d', { willReadFrequently: true });
    t.globalCompositeOperation = 'destination-out'; t.fillStyle = '#000'; t.fillRect(0, 0, SCRATCH.W, SCRATCH.H);
    C.open.fill(true);
    this.result();
  },
  result() {
    const C = this.card; if (C.done) return;
    C.done = true;
    const S = this.S(), m = this.el.querySelector('#scMsg');
    if (C.amt) {
      Game.addCash(C.amt); S.won += C.amt; S.best = Math.max(S.best, C.amt); Audio.cash && Audio.cash();
      // (the winning three, ringed)
      const b = this.el.querySelector('#scBase').getContext('2d'); b.strokeStyle = '#ffe066'; b.lineWidth = 3;
      C.cells.forEach((c, i) => { if (c === C.amt) { const [x, y, w, h] = this.cellRect(i); b.strokeRect(x - 3, y - 3, w + 6, h + 6); } });
      m.textContent = `Three ${fmtMoney(C.amt)}: you win ${fmtMoney(C.amt)}!`;
      if (C.amt >= 1000) { HUD.big(`${C.K.name}: ${fmtMoney(C.amt)}`, 'A winning scratch card', 'good'); if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `Scratched a ${fmtMoney(C.amt)} winner on a ${C.K.name} 🎟️🤑`, likes: Math.min(900, 60 + Math.round(C.amt / 40)) }); }
    } else m.textContent = pick(['No match. Not this time.', 'Nothing. Next one\'s the one, right?', 'Close. Not close enough.']);
  },
  close() { if (this.el) this.el.style.display = 'none'; this.on = false; this.card = null; },
  key(code) {
    if (!this.on) return false;
    if (code === 'Space' || code === 'Enter') { if (this.card && !this.card.done) this.revealAll(); else this.close(); }
    else if (code === 'Escape' || code === 'KeyE') { if (this.card && !this.card.done) this.revealAll(); this.close(); }
    return true;
  },
  // ---------- Cobalt Millions ----------
  drawId(day = Save.d.day || 0) { return Math.floor((day - SCRATCH.lotto.day) / 7); },
  nextDrawDay() { const d = Save.d.day || 0, L = SCRATCH.lotto; let n = d; while (((n % 7) + 7) % 7 !== L.day || (n === d && Time.hour >= L.hour)) n++; return n; },
  quick(R = Math.random) { const L = SCRATCH.lotto, s = new Set(); while (s.size < L.n) s.add(1 + Math.floor(R() * L.of)); return [...s].sort((a, b) => a - b); },
  ticket(nums) {
    const S = this.S(), t = { nums: nums || this.quick(), draw: this.drawId(this.nextDrawDay()) };
    S.tickets.push(t);
    HUD.toast(`Cobalt Millions: ${t.nums.join(' · ')} · Saturday at 8pm`);
    return t;
  },
  update() {
    const S = this.S(), L = SCRATCH.lotto, d = Save.d.day || 0;
    if (((d % 7) + 7) % 7 === L.day && Time.hour >= L.hour && S.lastDraw < this.drawId(d) && Game.state === 'play') this.draw6(this.drawId(d));
  },
  // Saturday night: the numbers, and what your lines won
  draw6(id, forced) {
    const S = this.S(), L = SCRATCH.lotto, nums = forced || this.quick();
    S.lastDraw = id;
    let total = 0, best = 0, jack = false;
    const mine = S.tickets.filter(t => t.draw === id);
    for (const t of mine) {
      const hit = t.nums.filter(n => nums.includes(n)).length;
      best = Math.max(best, hit);
      if (hit === 6) { total += S.jackpot; jack = true; }
      else if (L.pays[hit]) total += L.pays[hit];
    }
    S.tickets = S.tickets.filter(t => t.draw > id);
    S.results = { id, nums, lines: mine.length, best, won: total };
    const jp = S.jackpot;
    // (somebody somewhere wins it now and then; otherwise it rolls)
    if (jack || Math.random() < 0.12) S.jackpot = L.jackpot0; else S.jackpot += L.roll;
    if (total) { Game.addCash(total); S.won += total; Audio.cash && Audio.cash(); }
    if (jack) { HUD.big('COBALT MILLIONS JACKPOT', `All six: ${nums.join(' · ')} · +${fmtMoney(jp)}`, 'good'); if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: 'I WON THE COBALT MILLIONS. I am not okay. 🎰💸', likes: 9999 }); }
    else if (mine.length) HUD.toast(`Cobalt Millions: ${nums.join(' · ')}. Your ${mine.length} line${mine.length > 1 ? 's' : ''}: ${best} right${total ? ` · you won ${fmtMoney(total)}` : ''}`, total ? 'money' : undefined);
    else HUD.toast(`Cobalt Millions tonight: ${nums.join(' · ')}${S.jackpot > jp ? ` · no winner, the jackpot rolls to ${fmtMoney(S.jackpot)}` : ''}`);
    return S.results;
  },
};
