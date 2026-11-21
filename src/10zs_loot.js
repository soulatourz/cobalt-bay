// ============================================================
// (V60) What you do with the jewellery you take. A smashed case is pieces now (a gold Cuban link, a diver's watch,
// diamond studs), each at what the shop had it at, each with the hour it went missing: hot for a day, cooling off for
// two more, then cold. A pawn shop pays a third for it hot, half once it's cold.
//  - The safe at home (the bedroom, against the wall by the laundry): in there an arrest can't take it, and it
//    cools off in peace.
//  - Sal, by Slow Roll Customs in Calder Flats after dark (a pawn shop will tell you, so will people in the rough
//    blocks): more than any pawn shop, hot or cold, up to the cash he has on him that night. Some nights it isn't
//    Sal but "his cousin" Vic, who offers too much and asks where it's from. Sell to him and it's the police.
//  - A gift, at their door after a date or whenever you're talking to someone you know: they light up, and wear
//    it from then on. If it was hot, they may see the news.
//  - Keep it to wear (the safe, then the wardrobe): gold round your neck turns heads (fans, flirts, and muggers
//    too), and a hot piece on show in front of a police officer can be recognised.
// ============================================================
const LOOT = {
  hot: 24, cold: 72,                   // hours: hot for a day, cooling off for two more, then cold
  pawn: [0.35, 0.45, 0.5],             // what a pawn shop pays, by how hot it is
  sal: 0.55, vic: 0.65, salCash: 60000,
  sting: 0.2, lowDays: 3,              // the nights it's "his cousin" instead; how long Sal lies low after one
  hours: [20, 4],                      // Sal's out from 8 at night till 4 in the morning
  spot0: { x: 447.5, z: 567.2 },       // by Slow Roll Customs, Calder Flats (the sidewalk in front)
  safe: { x0: 198.36, x1: 198.88, z0: -178.9, z1: -178.3, h: 0.66 },  // in the bedroom at home, against the west wall
  news: 0.005,                         // each hour a hot gift is in the news, the chance they see it
};
const LOOT_NAMES = { fineChain: 'fine chain', ropeChain: 'rope chain', cuban: 'Cuban link', icedCuban: 'iced-out Cuban link', cross: 'cross pendant', medallion: 'medallion', dogTag: 'dog tag', sportWatch: 'sport watch', diver: 'diver\'s watch', chrono: 'chronograph', dressWatch: 'dress watch', icedWatch: 'iced-out watch', tourbillon: 'tourbillon', studs: 'stud earrings', diamondStuds: 'diamond studs' };
const LOOT_SAL = {
  open: ['You got something for me?', 'Evening. Let\'s see what you\'ve got.', 'Make it quick. What is it?'],
  empty: ['Nothing on you? Then we\'ve got nothing to talk about.', 'Come back when you\'ve got something.'],
  price: ['Fifty-five cents on the dollar, hot or cold. Cash, tonight.', 'Fifty-five on the dollar. Better than any pawn shop, and I don\'t care how hot it is.'],
  deal: ['Pleasure. Now go home a different way.', 'Nice pieces. Don\'t spend it all in one place.', 'We\'re done. Walk.'],
  broke: ['That\'s all the cash I\'ve got on me tonight. Bring the rest another night.'],
  bye: ['Don\'t be a stranger.', 'You know where I am.'],
  heat: ['Not with the police on you. Beat it.', 'You brought the heat here? Get lost.'],
  vicOpen: ['Sal couldn\'t make it. I\'m his cousin, Vic. He said you\'d come by.', 'Sal\'s not here tonight. I\'m Vic, his cousin. I can take care of you.'],
  vicPrice: ['Sixty-five on the dollar. Better than Sal, right? So where\'s it from? The jeweller\'s {in}?', 'I\'ll go sixty-five. So these are from the jeweller\'s {in}? The job that was on the news?'],
  vicNo: ['Your loss, friend.', 'Suit yourself. I\'ll be around.'],
  bust: ['Cobalt Bay PD! Hands where I can see them!', 'Police! Don\'t move!'],
};
// (the safe stands in the bedroom: you walk round it, not through it)
if (typeof EST !== 'undefined') EST.furniture.push([LOOT.safe.x0, LOOT.safe.x1, LOOT.safe.z0, LOOT.safe.z1, LOOT.safe.h, 'safe']);

const Loot = {
  sal: null, view: 'main', tT: 0,
  init() {},
  reset() { if (this.sal && !this.sal.removed) this.sal.remove(); this.sal = null; this.view = 'main'; this.copT = 0; },
  now() { return Heist.hours(); },
  bag() { return Save.d.bag || (Save.d.bag = []); },
  safe() { return Save.d.safe || (Save.d.safe = []); },
  F() { return Save.d.fence || (Save.d.fence = { known: false, spent: {}, low: -99, deals: 0 }); },
  known() { return !!(Save.d.fence && Save.d.fence.known); },
  sum(L) { return L.reduce((a, p) => a + p.v, 0); },
  rng() { return (this._rng || Math.random)(); },
  sync() { Save.d.loot = this.sum(this.bag()); },
  // ---------- the pieces ----------
  name(pc, cap) {
    const it = JEWEL_ITEMS[pc.id], mt = METALS[pc.m | 0];
    const s = it ? `${mt ? mt[0].toLowerCase() + ' ' : ''}${LOOT_NAMES[pc.id] || it.name.toLowerCase()}` : 'piece of jewellery';
    return cap ? s[0].toUpperCase() + s.slice(1) : s;
  },
  list(L) { const n = L.map(p => this.name(p)); return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; },
  heat(pc) { const h = this.now() - (pc.t || 0); return h < LOOT.hot ? 0 : h < LOOT.cold ? 1 : 2; },
  heatText(pc) { return ['Hot', 'Cooling off', 'Cold'][this.heat(pc)]; },
  // everything the jewellers sell, priciest first
  cands() {
    if (this._c) return this._c;
    const C = [];
    for (const [id, it] of Object.entries(JEWEL_ITEMS)) if (!it.none && it.metals) it.metals.forEach((m, k) => C.push({ id, m, v: it.prices[k] }));
    return (this._c = C.sort((a, b) => b.v - a.v));
  },
  // what's in a case: pieces adding up to about what it was worth (and now and then, where the money is, the showpiece)
  fill(value, R = Math.random, rich = false) {
    const C = this.cands(), out = [];
    if (rich && R() < 0.12) {
      const S = C.filter(c => c.v >= 48000 && (c.id !== 'tourbillon' || R() < 0.3));
      const c = S[Math.floor(R() * S.length)];
      if (c) return [{ id: c.id, m: c.m, v: c.v }];
    }
    let left = value;
    for (let k = 0; k < 5 && left >= 200; k++) {
      const fit = C.filter(c => c.v <= left && c.v < 48000);
      if (!fit.length) break;
      const c = fit[Math.floor(Math.pow(R(), 1.6) * Math.min(fit.length, 12))];
      out.push({ id: c.id, m: c.m, v: c.v }); left -= c.v;
    }
    if (!out.length) { const c = C[C.length - 1]; out.push({ id: c.id, m: c.m, v: c.v }); }
    return out;
  },
  // a case built: its stock (seeded by the store, the case and its worth)
  stock(c, s) { c.pcs = this.fill(c.value, mulberry32(brainHash(`${s.id}:${c.i}:${c.value}`)), s.wealth === 2); c.value = this.sum(c.pcs); },
  // a case smashed: its stock in your bag, the hour it went missing, and where from
  take(c, rec) {
    this.fix();
    if (!c.pcs) { c.pcs = this.fill(c.value); c.value = this.sum(c.pcs); }
    const s = rec && rec.shop, at = s && s.door ? districtName(s.door.x, s.door.z) : '', t = this.now();
    const pcs = c.pcs.map(p => ({ id: p.id, m: p.m, v: p.v, t, at }));
    this.bag().push(...pcs);
    this.sync();
    return pcs;
  },
  // (an old save, or the bag set some other way: pieces made to match what's in it)
  fix() {
    const B = this.bag(), want = Save.d.loot || 0, have = this.sum(B);
    if (want === have) return;
    const t = this.now();
    if (want <= 0) B.length = 0;
    else if (want > have) for (const p of this.fill(want - have)) B.push(Object.assign(p, { t, at: '' }));
    else { B.length = 0; for (const p of this.fill(want)) B.push(Object.assign(p, { t, at: '' })); }
    Save.d.loot = this.sum(B);
  },
  lastAt() { const B = this.bag(); for (let i = B.length - 1; i >= 0; i--) if (B[i].at) return B[i].at; return ''; },
  // where a store was, said the way you'd say it: in the Old Quarter, downtown, in Sandline
  where(at) { if (!at) return 'in town'; if (at === 'Downtown') return 'downtown'; return /^(Old Quarter|Ironworks|Cobalt Docks)$/.test(at) ? `in the ${at}` : `in ${at}`; },
  rate(pc, who) { return who === 'sal' ? LOOT.sal : who === 'vic' ? LOOT.vic : LOOT.pawn[this.heat(pc)]; },
  offer(pc, who) { return Math.round(pc.v * this.rate(pc, who) * Crim.fenceK() / 50) * 50; },
  offerAll(L, who) { return Math.round(L.reduce((a, pc) => a + pc.v * this.rate(pc, who), 0) * Crim.fenceK() / 50) * 50; },
  // the line under the bag's total: how hot the hottest of it is
  chipNote() {
    const B = this.bag(); if (!B.length) return '';
    const h = Math.min(...B.map(p => this.heat(p)));
    return h === 0 ? 'Hot: fence it, or stash it in the safe at home' : h === 1 ? 'Cooling off: pawn shops pay more for it soon' : 'Cold: pawn shops pay half for it now';
  },
  // ---------- the pawn shop ----------
  pawnText() { return Heist.bag() > 0 ? `Fence the jewellery (${fmtMoney(this.offerAll(this.bag(), 'pawn'))})` : StoreRob.marked() > 0 ? 'Sell him the marked notes' : 'Ask what he\'s got under the counter'; },
  pawnOpen() {
    // (V124: nothing to sell: what he keeps under the counter, the slim jims and the key cloners)
    if (Heist.bag() <= 0 && StoreRob.marked() <= 0) { CarTheft.openTools('pawn'); return; }
    if (Police.heatLevel > 0) { HUD.toast('"Not with the police after you. Come back when it\'s quiet."'); Audio.dry(); return; }
    this.fix();
    HUD.openShop('custom', { title: 'Pawn shop', sub: () => (this.bag().length ? 'He looks it over with his glass. Hot, he pays a third of what it\'s worth; once it\'s cooled off (three days), half.' : 'Nothing left to sell.'), items: () => this.pawnItems() });
  },
  pawnItems() {
    const B = this.bag(), out = [];
    if (B.length > 1) out.push({ id: 'pawnAll', name: 'Sell everything', desc: `${B.length} pieces, ${fmtMoney(this.sum(B))} in the shops`, price: 0, btnText: fmtMoney(this.offerAll(B, 'pawn')), custom: () => Heist.fence() });
    for (const pc of B.slice().sort((a, b) => b.v - a.v)) out.push({ id: 'pawn', name: this.name(pc, true), desc: `${this.heatText(pc)} · ${fmtMoney(pc.v)} in the shops`, price: 0, btnText: fmtMoney(this.offer(pc, 'pawn')), keepOpen: true, custom: () => this.sellOne(pc) });
    const w = StoreRob.washItem('pawn'); if (w) out.push(w);
    out.push(...CarTheft.shopItems('pawn'));
    if (!this.known() && B.length) out.push({ id: 'pawnAsk', name: 'Ask who\'d pay more', desc: 'Too hot for him, or not enough? Someone else might take it', price: 0, btnText: 'Ask', keepOpen: true, custom: () => this.reveal('pawn') });
    return out;
  },
  sellOne(pc) {
    const B = this.bag(), i = B.indexOf(pc); if (i < 0) return;
    const pay = this.offer(pc, 'pawn');
    B.splice(i, 1); this.sync();
    Game.addCash(pay); Audio.cash();
    Save.d.stats.fenced = (Save.d.stats.fenced || 0) + pay;
    HUD.toast(`The ${this.name(pc)}: ${fmtMoney(pay)}, counted out on the counter.`);
    Save.write();
    if (!B.length && HUD.shopOpen) HUD.closeShop();
  },
  // someone tells you about Sal
  reveal(how) {
    const F = this.F(), sp = this.salSpot();
    F.known = true;
    if (how === 'pawn') HUD.toast('"Too hot for me, or not enough? Talk to Sal. He\'s outside the laundromat by Slow Roll Customs in Calder Flats, after dark. You didn\'t hear it from me."');
    Game.waypoint = { x: sp.x, z: sp.z, name: 'Sal' };
    HUD.hint('sal', 'Sal buys hot jewellery for more than the pawn shops: outside the laundromat by Slow Roll Customs in Calder Flats, from 8 at night till 4 in the morning. He\'s on the map now.');
    Save.write();
  },
  // ---------- Sal ----------
  salSpot() {
    if (this._sp) return this._sp;
    const o = LOOT.spot0;
    let best = { x: o.x, z: o.z, h: Math.PI };
    outer: for (let r = 0; r <= 8; r += 0.5) for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU, x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r;
      if (!pointFree(x, z, 0.5) || onRoad(x, z)) continue;
      best = { x, z, h: Math.PI }; break outer;
    }
    return (this._sp = best);
  },
  // (past midnight it's still last night)
  night() { return (Save.d.day || 0) - (Time.hour < 12 ? 1 : 0); },
  out() { const h = Time.hour; return h >= LOOT.hours[0] || h < LOOT.hours[1]; },
  lying() { const F = this.F(); return this.night() - F.low < (F.why === 'dead' ? 14 : LOOT.lowDays); },
  // tonight it's "his cousin" (never the first time: you've done business with Sal before)
  sting() { return this.F().deals > 0 && mulberry32(brainHash('sting:' + this.night()))() < LOOT.sting; },
  salUpdate(dt) {
    // (out at night whether or not anyone's told you about him: V61; the map shows him once they have)
    const P = Player, sp = this.salSpot(), d = Math.hypot(P.x - sp.x, P.z - sp.z), p = this.sal;
    const talking = Dating.talk && p && Dating.talk.p === p;
    const want = this.out() && !this.lying() && d < 110 && !Interiors.inside;
    // (killed: someone new takes over his corner in a couple of weeks)
    if (p && p.dead && !p.cop) { const F = this.F(); F.low = this.night(); F.why = 'dead'; this.sal = null; return; }
    if (!p && want) this.spawnSal();
    else if (p && (p.removed || p.dead || ((!want || d > 160) && !talking))) this.dropSal();
    const q = this.sal;
    if (!q || talking) return;
    // (hit, or run off: he's gone for a few nights)
    if (q.state === 'flee' || q.state === 'cower' || q.state === 'fight' || q.hp < q.maxHp) { const F = this.F(); F.low = this.night(); F.why = 'spooked'; return; }
    if (q.state === 'idle' || q.state === 'stand') { q.state = 'stand'; q.standH = sp.h; q.timer = 1e6; }
  },
  spawnSal() {
    const sp = this.salSpot(), vic = this.sting();
    const look = vic
      ? { fem: false, age: 0.2, shirt: '#e6e0d4', jacket: true, jacketCol: '#2a2f3a', pants: '#2a2f3a', hat: false, beard: false, wealth: 1, chain: 0, pendant: 0, watch: 1, watchMetal: 5, strap: 3, ears: 0, carry: null, phone: false, backpack: false, seed: 4242 }
      : { fem: false, age: 0.46, shirt: '#2a2b2f', jacket: true, jacketCol: '#3a2a20', pants: '#23262c', hat: 'cap', hatCol: '#1a1a1e', beard: true, wealth: 1, chain: 2, chainMetal: 0, pendant: 0, watch: 4, watchMetal: 0, strap: 2, ears: 0, carry: null, phone: false, backpack: false, seed: 777 };
    const p = Peds.spawnAt(sp.x, sp.z, { look, tag: 'fence', h: sp.h, noMind: true, state: 'stand' });
    p.standH = sp.h; p.timer = 1e6; p.fence = vic ? 'vic' : 'sal';
    this.sal = p;
  },
  dropSal() { const p = this.sal; if (p && !p.removed && !p.cop) p.remove(); this.sal = null; },
  salNear() {
    const p = this.sal, P = Player;
    if (!p || p.removed || p.dead || p.rag || p.cop || Dating.talk || P.vehicle || P.state !== 'foot' || Acts.cur || P.raised) return null;
    return d2(p.x, p.z, P.x, P.z) < 2.8 * 2.8 ? p : null;
  },
  salPrompt(key) {
    const p = this.salNear(); if (!p) return null;
    const who = p.fence === 'vic' || !this.known() ? 'him' : 'Sal';
    return IS_TOUCH ? `Tap here: talk to ${who}` : `${key('Y')} Talk to ${who}`;
  },
  talkSal(p) {
    if (Police.heatLevel > 0) { Brain.bark(p, pick(LOOT_SAL.heat), 2.4, 'angry'); return true; }
    const vic = p.fence === 'vic', B = this.bag(), stranger = !vic && !this.known();
    this.fix();
    const opener = stranger ? (B.length ? 'Do I know you? ...You\'ve got something to sell. I can tell. I\'m Sal.' : 'Do I know you? I\'m Sal. I buy gold, if you ever have any.') : !B.length ? pick(LOOT_SAL.empty) : vic ? pick(LOOT_SAL.vicOpen) : pick(LOOT_SAL.open);
    if (stranger) { this.F().known = true; Save.write(); }
    if (!Dating.startTalk(p, { mode: 'meet', enc: { kind: 'fence', vic }, opener, named: true })) return false;
    const T = Dating.talk;
    T.W = Object.assign({}, T.W, { name: vic ? 'Vic' : 'Sal', fem: false, years: vic ? 33 : 54, job: { job: vic ? 'Sal\'s cousin, he says' : 'buys gold, no questions' }, workLine: null, funLine: null });
    T.knowName = true;
    HUD.hint('salTalk', 'Sal pays more than a pawn shop for jewellery, hot or cold, up to the cash he has on him that night.');
    Dating.renderTalk();
    return true;
  },
  // what you can say to him (People.options sends a talk with him here)
  fenceOptions(T) {
    const vic = T.enc.vic, who = vic ? 'vic' : 'sal', B = this.bag(), o = [];
    if (B.length) {
      o.push({ text: `Sell him everything (${fmtMoney(this.offerAll(B, who))})`, fn: () => this.fenceSell(T, B.slice()) });
      if (B.length > 1) o.push({ text: 'Just one piece ▸', fn: () => { T.menu = { id: 'fence1', opts: () => this.bag().slice().sort((a, b) => b.v - a.v).slice(0, 8).map(pc => ({ text: `${this.name(pc, true)} (${fmtMoney(this.offer(pc, who))})`, fn: () => this.fenceSell(T, [pc]) })) }; Dating.renderTalk(); } });
      o.push({ text: 'What do you pay?', fn: () => Dating.you('What are you paying?', () => { Dating.say(vic ? pick(LOOT_SAL.vicPrice).replace('{in}', this.where(this.lastAt())) : pick(LOOT_SAL.price)); Dating.renderTalk(); }) });
    }
    if (vic && B.length) o.push({ text: 'Something\'s off. Forget it.', fn: () => Dating.you('You know what? Forget it.', () => { Dating.say(pick(LOOT_SAL.vicNo)); T.done = 2.0; Dating.renderTalk(); }) });
    o.push({ text: 'Never mind', fn: () => Dating.you('Another time.', () => { Dating.say(vic ? 'Sure. I\'ll be around.' : pick(LOOT_SAL.bye)); T.done = 1.8; Dating.renderTalk(); }) });
    return o;
  },
  fenceSell(T, L) {
    const vic = T.enc.vic;
    T.menu = null;
    Dating.you(L.length > 1 ? 'Here. All of it.' : `Just the ${this.name(L[0])}.`, () => {
      if (vic) { this.busted(T, L); return; }
      const F = this.F(), n = this.night(), spent = (F.spent && F.spent[n]) || 0;
      let cash = LOOT.salCash - spent, pay = 0;
      const sold = [];
      for (const pc of L.slice().sort((a, b) => b.v - a.v)) { const o = this.offer(pc, 'sal'); if (o > cash) continue; cash -= o; pay += o; sold.push(pc); }
      if (!sold.length) { Dating.say(pick(LOOT_SAL.broke)); T.done = 2.4; Dating.renderTalk(); return; }
      const B = this.bag();
      for (const pc of sold) { const i = B.indexOf(pc); if (i >= 0) B.splice(i, 1); }
      this.sync();
      F.spent = { [n]: spent + pay }; F.deals = (F.deals || 0) + 1;
      Game.addCash(pay); Audio.cash();
      Save.d.stats.fenced = (Save.d.stats.fenced || 0) + pay;
      Save.d.stats.salDeals = (Save.d.stats.salDeals || 0) + 1;
      Dating.say(`${fmtMoney(pay)}, cash. ${sold.length < L.length ? pick(LOOT_SAL.broke) : pick(LOOT_SAL.deal)}`);
      T.done = 2.6; Dating.renderTalk();
      Save.write();
    });
  },
  // Vic was police: what you handed over is evidence now, and there are two more of them across the street
  busted(T, L) {
    const p = T.p, F = this.F(), B = this.bag();
    Dating.say(pick(LOOT_SAL.bust));
    for (const pc of L) { const i = B.indexOf(pc); if (i >= 0) B.splice(i, 1); }
    this.sync();
    F.low = this.night(); F.why = 'sting'; F.stings = (F.stings || 0) + 1;
    Save.d.stats.stung = (Save.d.stats.stung || 0) + 1;
    T.done = 1.1; T.after = () => this.trap(p);
    Dating.renderTalk();
    Save.write();
  },
  trap(p) {
    const P = Player;
    if (p && !p.removed) { p.tag = null; p.fence = null; p.cop = true; p.state = 'cop'; p.timer = 0; p.maxHp = p.hp = 120; }
    for (let k = 0; k < 2; k++) {
      let x = P.x, z = P.z;
      for (let t = 0; t < 12; t++) { const a = P.h + Math.PI + (k ? 0.9 : -0.9) + rand(-0.4, 0.4), r = rand(10, 15); x = P.x + Math.sin(a) * r; z = P.z + Math.cos(a) * r; if (pointFree(x, z, 0.4)) break; }
      const q = Peds.spawnAt(x, z, { look: { fem: false, age: rand(0.15, 0.4), shirt: pick(['#2a2b2f', '#3a3d42', '#e6e0d4']), jacket: true, jacketCol: pick(['#1c1d22', '#2a2f3a']), pants: '#1c1d22', hat: false, carry: null, phone: false, backpack: false, wealth: 1 }, noMind: true, state: 'cop', h: Math.atan2(P.x - x, P.z - z) });
      q.cop = true; q.maxHp = q.hp = 120;
    }
    Police.setHeat(3);
    this.sal = null;
    HUD.big('It was a sting', 'Vic was police. What you handed over is evidence now. Lose them.', 'bad');
    HUD.hint('sting', 'Sal\'s "cousin" was an undercover cop. The signs: a stranger in Sal\'s place, an offer that\'s too good, questions about where it came from. Sal lies low for a few nights after.');
  },
  // ---------- a gift ----------
  // what you could give: what's in your bag, and what you have on
  gifts() {
    const out = this.bag().map(pc => ({ pc, from: 'bag' }));
    const J = (Save.d.home && Save.d.home.jewels) || {};
    for (const w of Jewels.worn(Player.look || {})) if (J[w.id + ':' + w.metal]) out.push({ pc: { id: w.id, m: w.metal, v: w.price }, from: 'worn' });
    return out.sort((a, b) => b.pc.v - a.pc.v);
  },
  canGift(T) { return !!(T && T.known && !T.known.gone && this.gifts().length); },
  giftMenu(T) {
    T.menu = { id: 'gift', opts: () => this.gifts().slice(0, 8).map(g => ({ text: `${this.name(g.pc, true)}${g.from === 'worn' ? ' (you have it on)' : ''}`, fn: () => this.give(T, g) })) };
    Dating.renderTalk();
  },
  isHot(g) {
    if (g.from === 'bag') return this.heat(g.pc) < 2;
    const hj = Save.d.hotJ, t = hj && hj[g.pc.id + ':' + g.pc.m];
    return t !== undefined && this.now() - t < LOOT.cold;
  },
  give(T, g) {
    const c = T.known, p = T.p, pc = g.pc, it = JEWEL_ITEMS[pc.id];
    if (!c || !it) return;
    T.menu = null;
    const hot = this.isHot(g);
    Dating.you(pick(['I got you something.', 'This made me think of you.', 'Here. For you.']), () => {
      // (off you, and theirs now)
      if (g.from === 'bag') { const B = this.bag(), i = B.indexOf(pc); if (i >= 0) B.splice(i, 1); this.sync(); }
      else this.giveWorn(pc);
      const k = pc.v >= 40000 ? 28 : pc.v >= 15000 ? 22 : pc.v >= 4000 ? 16 : pc.v >= 1000 ? 11 : 6;
      const fr = c.kind === 'friend';
      c.rel = Math.min(100, (c.rel || 0) + (fr ? Math.round(k * 0.6) : k));
      if (typeof T.rap === 'number') T.rap += k;
      if (Dating.date && Dating.date.c === c) Dating.date.mood = Math.min(100, Dating.date.mood + k);
      c.gifts = c.gifts || [];
      c.gifts.push({ id: pc.id, m: pc.m, v: pc.v, t: g.from === 'bag' ? pc.t : ((Save.d.hotJ || {})[pc.id + ':' + pc.m]), at: pc.at || this.lastAt() || '', given: this.now(), hot });
      // (and they put it on: from now on, they wear it)
      const patch = it.look(METALS[pc.m][1], c.look || {});
      c.look = Object.assign({}, c.look, patch);
      if (p && !p.removed) { Object.assign(p.look, patch); if (p.slot >= 0) { Humans.release(p.slot); p.slot = Humans.alloc(p.look); } }
      Dating.say(pick(pc.v >= 15000 ? ['Oh my God. Is this real?', 'I can\'t accept this. ...Okay, I\'m keeping it.', 'You\'re crazy. I love it.'] : fr ? ['Ha, for me? Thanks!', 'No way. Thank you!', 'You didn\'t have to. I love it.'] : ['Aw, it\'s beautiful. Thank you.', 'For me? You\'re sweet.', 'I love it. Help me put it on?']));
      Save.d.stats.gifts = (Save.d.stats.gifts || 0) + 1;
      Dating.renderTalk();
      Save.write();
    });
  },
  // giving away what you have on: it comes off you
  giveWorn(pc) {
    const H = Save.d.home, key = pc.id + ':' + pc.m;
    if (H.jewels) delete H.jewels[key];
    if (Save.d.hotJ) delete Save.d.hotJ[key];
    this.wearSet({ id: pc.id, m: pc.m }, false, true);
  },
  // now and then, a hot gift: they see the news about the robbery
  newsTick() {
    const now = this.now(), L = Dating.people || [];
    for (const c of L) {
      if (!c.gifts || c.gone) continue;
      for (const g of c.gifts) {
        if (!g.hot || g.found !== undefined) continue;
        if (now - (g.t !== undefined && g.t !== null ? g.t : g.given) >= LOOT.cold) { g.found = false; continue; }
        if (now - (g.seen || g.given) < 1) continue;
        g.seen = now;
        if (this.rng() < LOOT.news) { g.found = true; this.found(c, g); return; }
      }
    }
  },
  found(c, g) {
    const taste = c.taste || (Dating.tasteOf && c.pid ? Dating.tasteOf(c.pid) : { money: 0.5 }), nm = this.name(g), w = this.where(g.at);
    if (taste.money > 0.72) { c.rel = Math.max(0, c.rel - 4); HUD.toast(`${c.name}: "Saw the news about the jeweller's ${w}. I don't want to know. I'm keeping it."`, 'love'); }
    else { c.rel = Math.max(0, c.rel - (c.kind === 'friend' ? 14 : 22)); HUD.toast(`${c.name}: "The ${nm} you gave me. It's from the jeweller's that got robbed ${w}, isn't it? I can't believe you."`, 'love'); }
    Save.write();
  },
  // ---------- the safe at home ----------
  safeText() { const n = this.bag().length, s = this.safe().length; return n ? `Put the jewellery in the safe (${n} piece${n > 1 ? 's' : ''})` : s ? `Open the safe (${s} piece${s > 1 ? 's' : ''} in it)` : 'Open the safe'; },
  safeOpen() {
    this.fix();
    this.view = 'main';
    HUD.openShop('custom', { title: 'The safe', sub: () => this.safeSub(), items: () => this.safeItems() });
  },
  safeSub() {
    const B = this.bag(), S = this.safe();
    if (this.view === 'wear') return 'Keep a piece to wear: it goes in your jewellery box, and you can put it on or take it off at the wardrobe.';
    return `In the safe: ${S.length ? fmtMoney(this.sum(S)) : 'nothing'} · on you: ${B.length ? fmtMoney(this.sum(B)) : 'nothing'}. In here an arrest can't take it, and it cools off.`;
  },
  safeItems() {
    const B = this.bag(), S = this.safe(), out = [], J = (Save.d.home && Save.d.home.jewels) || {};
    if (this.view === 'wear') {
      for (const [L, from] of [[B, 'bag'], [S, 'safe']]) for (const pc of L.slice().sort((a, b) => b.v - a.v)) {
        const have = !!J[pc.id + ':' + pc.m];
        out.push({ id: 'keep', name: this.name(pc, true), desc: have ? 'You have one just like it already' : `${this.heatText(pc)} · ${fmtMoney(pc.v)} · yours to wear`, price: 0, btnText: 'Wear it', ok: !have, keepOpen: true, custom: () => this.keep(pc, from, true) });
      }
      out.push({ id: 'back', name: 'Back', desc: 'To the safe', price: 0, btnText: 'Back', keepOpen: true, custom: () => { this.view = 'main'; } });
      return out;
    }
    if (B.length) out.push({ id: 'in', name: 'Put it all in the safe', desc: `${B.length} piece${B.length > 1 ? 's' : ''}, ${fmtMoney(this.sum(B))}`, price: 0, btnText: 'Put away', keepOpen: true, custom: () => this.move(B, S, B.slice()) });
    if (S.length) out.push({ id: 'out', name: 'Take it all with you', desc: `${S.length} piece${S.length > 1 ? 's' : ''}, ${fmtMoney(this.sum(S))}`, price: 0, btnText: 'Take', keepOpen: true, custom: () => this.move(S, B, S.slice()) });
    for (const pc of S.slice().sort((a, b) => b.v - a.v)) out.push({ id: 'sp', name: this.name(pc, true), desc: `In the safe · ${this.heatText(pc)} · a pawn shop pays ${fmtMoney(this.offer(pc, 'pawn'))} for it now`, price: 0, btnText: 'Take', keepOpen: true, custom: () => this.move(S, B, [pc]) });
    for (const pc of B.slice().sort((a, b) => b.v - a.v)) out.push({ id: 'bp', name: this.name(pc, true), desc: `On you · ${this.heatText(pc)} · a pawn shop pays ${fmtMoney(this.offer(pc, 'pawn'))} for it now`, price: 0, btnText: 'Put away', keepOpen: true, custom: () => this.move(B, S, [pc]) });
    if (B.length + S.length) out.push({ id: 'wear', name: 'Keep a piece to wear ▸', desc: 'It goes in your jewellery box: wear it from the wardrobe', price: 0, btnText: 'Choose', keepOpen: true, custom: () => { this.view = 'wear'; } });
    if (!out.length) out.push({ id: 'empty', name: 'It\'s empty', desc: 'Jewellery in here can\'t be taken off you if you\'re arrested, and it cools off', price: 0, btnText: 'Close', custom: () => {} });
    return out;
  },
  move(from, to, L) {
    for (const pc of L) { const i = from.indexOf(pc); if (i >= 0) { from.splice(i, 1); to.push(pc); } }
    this.sync();
    Save.write();
  },
  // ---------- keeping it, and wearing it ----------
  keep(pc, from, wear) {
    const L = from === 'safe' ? this.safe() : this.bag(), i = L.indexOf(pc); if (i < 0) return;
    const H = Save.d.home, key = pc.id + ':' + pc.m;
    if (H.jewels && H.jewels[key]) return;
    L.splice(i, 1); this.sync();
    H.jewels = H.jewels || {}; H.jewels[key] = true;
    const hj = Save.d.hotJ || (Save.d.hotJ = {});
    if (this.heat(pc) < 2) hj[key] = pc.t; else delete hj[key];
    Save.d.stats.jewelsKept = (Save.d.stats.jewelsKept || 0) + 1;
    if (wear) this.wearSet(pc, true);
    Save.write();
  },
  owned() {
    const J = (Save.d.home && Save.d.home.jewels) || {};
    return Object.keys(J).filter(k => J[k]).map(k => { const [id, m] = k.split(':'), it = JEWEL_ITEMS[id]; return it && it.metals ? { id, m: +m, key: k, v: it.prices[Math.max(0, it.metals.indexOf(+m))] } : null; }).filter(Boolean);
  },
  wearing(o) { return Jewels.worn(Player.look || {}).some(w => w.id === o.id && w.metal === o.m); },
  hotKey(k) { const t = Save.d.hotJ && Save.d.hotJ[k]; return t !== undefined && this.now() - t < LOOT.cold; },
  // the wardrobe's jewellery box: what you own, on or off
  boxItems() {
    return this.owned().sort((a, b) => b.v - a.v).map(o => {
      const on = this.wearing(o), hot = this.hotKey(o.key);
      return { id: 'jw', name: this.name(o, true), desc: (on ? 'On you' : 'In your jewellery box') + (hot ? ' · stolen, and still hot: the police may know it' : ''), price: 0, btnText: on ? 'Take off' : 'Put on', keepOpen: true, custom: () => this.wearSet(o, !on) };
    });
  },
  wearSet(o, on, quiet) {
    const H = Save.d.home, it = JEWEL_ITEMS[o.id]; if (!it) return;
    const none = { chain: 'noChain', pendant: 'noPendant', watch: 'noWatch', ears: 'noEars' }[it.slot];
    const patch = on ? it.look(METALS[o.m][1], Player.look || {}) : JEWEL_ITEMS[none].look();
    H.style = Object.assign({}, H.style, patch);
    Homes.wear(H.outfit || 0, true);
    if (!quiet) HUD.toast(on ? `You put on the ${this.name(o)}.` : `You take off the ${this.name(o)}.`);
    Save.write();
  },
  // a hot piece you have on, if there is one
  hotWorn() {
    const hj = Save.d.hotJ; if (!hj) return null;
    const now = this.now();
    for (const w of Jewels.worn(Player.look || {})) { const t = hj[w.id + ':' + w.metal]; if (t !== undefined && now - t < LOOT.cold) return { id: w.id, m: w.metal }; }
    return null;
  },
  // a police officer close by, facing you, with a hot piece on show: they may know it
  copTick() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot' || Police.heatLevel > 0 || Game.over || Interiors.inside) return;
    if (this.copT && Game.time - this.copT < 90) return;
    const hot = this.hotWorn(); if (!hot) return;
    for (const p of Peds.list) {
      if (!p.cop || p.removed || p.dead || p.rag || p.state === 'sit') continue;
      const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
      if (d > 9 || d < 0.01) continue;
      if (Math.sin(p.h) * dx + Math.cos(p.h) * dz < 0.3 * d) continue;
      if (this.rng() > 0.06) continue;
      this.copT = Game.time;
      Brain.bark(p, `Hold it. That ${LOOT_NAMES[hot.id] || 'piece'}... that's off the jeweller's job!`, 2.6, 'alarm');
      Police.addHeat(1, 1, { x: P.x, z: P.z });
      HUD.hint('hotjewel', 'Stolen jewellery on show can be recognised by the police while it\'s hot (about three days). Keep it in the safe at home till it cools off.');
      return;
    }
  },
  // cuffed: the bag goes (Heist.lose), and so does anything hot you have on
  cuffed() {
    const hj = Save.d.hotJ, H = Save.d.home; if (!hj || !H || !H.jewels) return;
    const now = this.now(), took = [];
    for (const w of Jewels.worn(Player.look || {})) { const k = w.id + ':' + w.metal, t = hj[k]; if (t !== undefined && now - t < LOOT.cold) { delete H.jewels[k]; delete hj[k]; took.push({ id: w.id, m: w.metal }); } }
    if (!took.length) return;
    const off = {};
    for (const w of took) Object.assign(off, JEWEL_ITEMS[{ chain: 'noChain', pendant: 'noPendant', watch: 'noWatch', ears: 'noEars' }[JEWEL_ITEMS[w.id].slot]].look());
    H.style = Object.assign({}, H.style, off);
    Game.later(3.2, () => { Homes.wear(H.outfit || 0, true); HUD.toast(`The police kept the stolen ${this.list(took)}.`); });
  },
  // ---------- on the map ----------
  blips() {
    if (!this.known()) return [];
    const sp = this.salSpot(), low = this.lying(), why = this.F().why;
    const desc = !low ? 'Buys hot jewellery for more than the pawn shops · 8 pm to 4 am' : why === 'dead' ? 'Sal\'s gone. Someone new will have his corner in a couple of weeks' : why === 'spooked' ? 'Spooked. Back in a few nights' : 'Lying low after the police sting. Back in a few nights';
    return [{ x: sp.x, z: sp.z, glyph: '$', color: '#c8a050', small: true, name: low && why === 'dead' ? 'Sal\'s corner' : 'Sal', desc }];
  },
  // ---------- asking around (People's chat) ----------
  askable(T) { return !this.known() && !T.said.fence && (this.bag().length > 0 || this.safe().length > 0); },
  tAsk(T) {
    T.said.fence = 1;
    Dating.you('Know anyone who buys jewellery? No questions asked.', () => {
      const p = T.p, rough = (p && wealthAt(p.x, p.z) === 0) || (p && p.tough);
      if (rough && this.rng() < 0.7) { Dating.say(pick(['Try Sal. He hangs around outside the laundromat by Slow Roll Customs, in Calder Flats. After dark.', 'Sal. Outside the laundromat by Slow Roll Customs, nights. Don\'t say I sent you.'])); this.reveal('street'); }
      else { T.rap -= 5; Dating.say(pick(['What? No. Try a pawn shop.', 'Do I look like I know that kind of thing?', 'I don\'t want to know.'])); }
      Dating.renderTalk();
    });
  },
  // ---------- each frame ----------
  update(dt) {
    if (Game.state !== 'play' || !Game.started) return;
    this.fix();
    if (typeof EST !== 'undefined' && inHouse(Player.x, Player.z)) LootSafeGfx.init();
    this.tT -= dt;
    if (this.tT <= 0) { this.tT = 1; this.copTick(); this.newsTick(); }
    this.salUpdate(dt);
  },
};

// the safe: a squat steel box against the bedroom wall, its dial and handle toward the room
const LootSafeGfx = {
  built: false,
  init() {
    if (this.built || typeof EST === 'undefined') return;
    this.built = true;
    const FY = EST.floorY, S = LOOT.safe, pb = new PBRBuilder(), zc = (S.z0 + S.z1) / 2;
    pb.box(S.x0, S.x1, FY, FY + S.h, S.z0, S.z1, _ic('#5a5f66'), [0.36, 0.7]);
    // (the door, a shade darker, its edge just proud of the body)
    pb.box(S.x1, S.x1 + 0.014, FY + 0.05, FY + S.h - 0.05, S.z0 + 0.04, S.z1 - 0.04, _ic('#474c53'), [0.32, 0.75]);
    // the dial, the handle and the hinges
    pb.box(S.x1 + 0.014, S.x1 + 0.04, FY + S.h * 0.58, FY + S.h * 0.58 + 0.11, zc - 0.055, zc + 0.055, _ic('#c9ccd0'), [0.18, 1]);
    pb.box(S.x1 + 0.014, S.x1 + 0.05, FY + S.h * 0.36, FY + S.h * 0.36 + 0.03, zc - 0.11, zc + 0.11, _ic('#c9ccd0'), [0.18, 1]);
    for (const y of [0.14, S.h - 0.18]) pb.box(S.x1 + 0.014, S.x1 + 0.03, FY + y, FY + y + 0.06, S.z0 + 0.03, S.z0 + 0.06, _ic('#8a8e92'), [0.25, 1]);
    this.mat = pbrMaterial({ key: 'lootSafe', mat: { envMapIntensity: 0.8 } });
    const m = new THREE.Mesh(pb.build(), this.mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    this.mesh = m;
  },
};
