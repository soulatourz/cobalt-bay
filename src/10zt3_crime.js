// ============================================================
// V125: robbing a store, marked notes, and your criminal profile.
//  - Any shop: point a gun at whoever is behind the counter and they empty the till into a bag. They don't call
//    the police with a gun on them: they hit the silent alarm when they can (ten to twenty seconds), unless an
//    officer saw it, or a customer calls. Out quickly and you're away clean.
//  - Keep the gun on them and they open the safe under the counter: three or four times the till, but it takes
//    eleven seconds with the alarm running. Or throw a grenade at the counter: open at once, but half of it burns.
//  - Some of the money's marked (dye-stained bundles, recorded serials): it sits apart from your cash (MARKED under
//    the bank line); no till, card machine or ATM will take it. The laundromat's back room washes it (you keep
//    65%), or the pawn shop takes it at half. A bank's vault money is the worst for it.
//  - Cash you're carrying is gone when you're cuffed (they keep it) or knocked out (someone goes through your
//    pockets): bank it at an ATM.
//  - Your criminal profile: how you do it. Careful work (jobs with nobody hurt, masked, shooting out a police car's
//    tyres) against reckless (killing, blowing things up, running people down). Professional: fewer people dare
//    call it in, fences pay more. Reckless: more of them call, and the police shoot from the first bar. Go far
//    enough the wrong way and it's shattered for good.
// ============================================================
const ROB = { aim: 2.4, safeT: 11, alarm: [10, 20], wash: 0.65, pawn: 0.5 };
const StoreRob = {
  job: null, robT: 0, showing: false,
  // called by Interiors each frame you're inside a shop with a gun up
  update(dt, inside, rec) {
    const J = this.job;
    // (one at a time: the last one's alarm has to have gone off first)
    if (J) { if (J.s === inside) this.work(J, dt, rec); return; }
    if (!rec || !Player.raised || Player.vehicle || !Arsenal.armed) { this.robT = Math.max(0, this.robT - dt); return; }
    const tgt = this.target(rec);
    if (!tgt || inside.robbedAt > (Game.time || 0) - 600) { this.robT = Math.max(0, this.robT - dt); return; }
    if (!this.robT) { Peds.scare(Player.x, Player.z, 14, 8, tgt); HUD.toast('"Okay, okay! Don\'t shoot!"'); }
    this.robT += dt;
    tgt.handsUpT = 2; tgt.state = 'idle'; tgt.timer = 1e9;
    if (this.robT > ROB.aim) this.start(inside, rec, tgt);
  },
  // whoever is behind the counter, in front of the gun
  target(rec) {
    const fx = -Math.sin(CameraRig.yaw), fz = -Math.cos(CameraRig.yaw);
    let tgt = null;
    for (const p of rec.peds) {
      if (!p.staff || p.dead || p.removed || p.rag || p.staff === 'guard' || p.staff === 'dj') continue;
      const dx = p.x - Player.x, dz = p.z - Player.z, d = Math.hypot(dx, dz) || 1;
      if (d < 9 && (dx * fx + dz * fz) / d > 0.8) tgt = p;
    }
    return tgt;
  },
  start(s, rec, tgt) {
    this.robT = 0;
    const base = { jewelry: [900, 2400], office: [300, 1100], club: [300, 700], bar: [150, 420], store: [120, 380] }[s.kind] || [70, 240];
    const cash = Math.round(rand(base[0], base[1]) / 5) * 5;
    const masked = Mask.on;
    const got = this.pay(cash, Math.random() < 0.45 ? rand(0.2, 0.5) : 0);
    HUD.toast(`The clerk empties the till into a bag: ${fmtMoney(cash)}${got.marked ? ` (${fmtMoney(got.marked)} of it marked)` : ''}. Keep the gun on them for the safe, or get out.`);
    Game.stat && Game.stat('robberies');
    s.robbedAt = Game.time || 0;
    tgt.handsUpT = 6;
    // they'll remember your face; so will the street
    Brain.note(tgt, 'robbed'); if (!masked) Brain.raiseDanger(tgt.x, tgt.z, 0.35);
    // customers see it (and may call); an officer in sight means it's known at once; with your partner holding the
    // room (V126), nobody reaches for a phone
    if (Duo.withYou()) {
      Brain.witness('holdup', Player.x, Player.z, false);
      if (Police.witnessed(Player.x, Player.z)) Police.addHeat(1.2, 2, null, masked);
      Game.later(1.2, () => HUD.toast(`${Duo.them()} keeps the customers on the floor: nobody's reaching for a phone.`));
    } else Police.crime('holdup', Player.x, Player.z);
    this.job = { s, rec, clerk: tgt, t: 0, masked, alarm: rand(ROB.alarm[0], ROB.alarm[1]), alarmed: Police.heatLevel >= 2, safe: 0, safeDone: false, safeCash: Math.round(cash * rand(2.5, 4) / 10) * 10, x: tgt.x, z: tgt.z, hurt: false };
    HUD.hint('safe', 'Keep the gun on them and they open the safe under the counter (it takes a while: the silent alarm is running). Or throw a grenade at the counter: open at once, but half of it burns.');
  },
  // money into your pocket: `mk` of it marked
  pay(n, mk) {
    const marked = Math.round(n * mk / 5) * 5, clean = n - marked;
    if (clean > 0) Game.addCash(clean);
    if (marked > 0) Save.d.marked = (Save.d.marked || 0) + marked;
    Audio.cash && Audio.cash();
    return { clean, marked };
  },
  work(J, dt, rec) {
    J.t += dt;
    const c = J.clerk;
    if (!J.safeDone && c && !c.dead && !c.removed && Player.raised && Arsenal.armed && this.target(rec) === c) {
      c.handsUpT = 2; c.state = 'idle'; c.timer = 1e9;
      // (your partner leaning on them too: it opens faster)
      J.safe += dt * (Duo.withYou() ? 1.6 : 1);
      if (J.safe >= ROB.safeT) {
        J.safeDone = true;
        const got = this.pay(J.safeCash, rand(0.3, 0.6));
        HUD.toast(`The safe's open: ${fmtMoney(J.safeCash)} more in the bag${got.marked ? ` (${fmtMoney(got.marked)} marked)` : ''}. Go.`);
      }
    }
    if (c && c.dead) J.hurt = true;
  },
  // runs everywhere: the silent alarm goes off whether or not you're still there
  tick(dt) {
    const J = this.job;
    this.progress();
    if (!J) return;
    if (!J.alarmed) {
      J.alarm -= dt;
      if (J.alarm <= 0 || (J.clerk && J.clerk.dead)) {
        J.alarmed = true;
        if (!Game.over) { Police.report('holdup', J.s.door.x, J.s.door.z, 1.2, 2, J.masked); HUD.toast('The clerk hit the silent alarm: the police are on their way.'); }
      }
    }
    // a job's done when you've left and the alarm's gone off (or it's gone cold)
    if (Interiors.inside !== J.s && (J.alarmed || J.t > 60)) {
      if (!J.hurt) Crim.add('care', J.masked ? 3 : 2);
      this.job = null;
    } else if (Interiors.inside !== J.s) J.t += dt;
  },
  // a grenade at the counter: the safe's open, half of it burnt
  onBlast(x, y, z) {
    const J = this.job;
    if (!J || J.safeDone || Interiors.inside !== J.s || Math.hypot(x - J.x, z - J.z) > 4.5) return;
    J.safeDone = true; J.alarm = Math.min(J.alarm, 2);
    const n = Math.round(J.safeCash * 0.5 / 10) * 10;
    const got = this.pay(n, rand(0.3, 0.6));
    HUD.toast(`The safe's blown open, half of it burnt: ${fmtMoney(n)}${got.marked ? ` (${fmtMoney(got.marked)} marked)` : ''}.`);
  },
  // the safe's progress, in the same panel as the car scanner
  progress() {
    const el = HUD.el && HUD.el.scan, J = this.job;
    const on = !!(J && !J.safeDone && J.safe > 0 && Interiors.inside === J.s);
    if (on) {
      const pct = Math.min(1, J.safe / ROB.safeT), key = 's' + Math.round(pct * 20) + (J.alarmed ? 'a' : '');
      el.hidden = false;
      if (key !== this.key) { this.key = key; el.innerHTML = `<b>Opening the safe</b><span class="bar"><i style="width:${(pct * 100).toFixed(0)}%"></i></span><em>${J.alarmed ? 'The alarm\'s gone off' : 'Keep the gun on them'}</em>`; }
    } else if (this.showing) { el.hidden = true; this.key = ''; }
    this.showing = on;
  },
  // ---------- marked notes ----------
  marked() { return Save.d.marked || 0; },
  washItem(where) {
    const m = this.marked(); if (m <= 0) return null;
    const k = (where === 'laundry' ? ROB.wash : ROB.pawn) * Crim.fenceK(), pay = Math.round(m * k / 5) * 5;
    return { id: 'wash', name: where === 'laundry' ? 'Wash the marked notes' : 'Sell him the marked notes', desc: `${fmtMoney(m)} of marked money: ${where === 'laundry' ? 'through the back, and it comes out clean' : 'he knows someone who moves it'}; you get ${Math.round(k * 100)}%`, price: 0, btnText: fmtMoney(pay),
      custom: () => { Save.d.marked = 0; Game.addCash(pay); Audio.cash && Audio.cash(); HUD.toast(`Clean money: ${fmtMoney(pay)}.`); Save.write(); } };
  },
  openWash(fold) {
    if (Police.heatLevel > 0) { HUD.toast('"Not with the police after you."'); Audio.dry(); if (fold) fold(); return; }
    if (this.marked() <= 0) { if (fold) fold(); else HUD.toast('The man at the back shrugs. "Nothing to wash."'); return; }
    HUD.openShop('custom', { title: 'The back room', sub: 'Past the dryers, a door marked STAFF. A man counts the bundles twice.', items: () => {
      const it = this.washItem('laundry'), out = it ? [it] : [];
      if (fold) out.push({ id: 'fold', name: 'Just the wash and fold', desc: 'Your clothes, the usual way', price: 0, btnText: 'Ask', custom: () => Game.later(0.05, fold) });
      return out;
    } });
  },
};
// ---------- the criminal profile ----------
const CRIM_WILD = { killPed: 3, killCop: 5, explosion: 2, hitPed: 1, shootPed: 1.5, shootCop: 1, wreckCop: 1, downHeli: 4 };
const Crim = {
  d() { return Save.d.crim || (Save.d.crim = { care: 0, wild: 0, shattered: false }); },
  score() { const C = this.d(); return C.care - C.wild; },
  tier() { const C = this.d(); if (C.shattered) return 'shattered'; const s = this.score(); return s >= 15 ? 'pro' : s <= -15 ? 'reckless' : 'neutral'; },
  name(t = this.tier()) { return { pro: 'Professional', neutral: 'Unknown quantity', reckless: 'Reckless', shattered: 'Shattered' }[t]; },
  add(kind, n) {
    const C = this.d(), before = this.tier();
    C[kind] = (C[kind] || 0) + n;
    if (!C.shattered && C.wild >= 120 && this.score() <= -60) C.shattered = true;
    const after = this.tier();
    if (after !== before) HUD.toast(`Criminal profile: ${this.name(after)}. ${{ pro: 'People are slower to call it in, and fences pay you more.', neutral: '', reckless: 'More people call it in, and the police shoot from the first bar.', shattered: 'There\'s no coming back from this: every bar, they shoot.' }[after]}`);
  },
  // what the police were told about (only what you did, not what was done to you)
  onCrime(kind) { const w = CRIM_WILD[kind]; if (w) this.add('wild', w); },
  // shooting out a police car's tyres instead of its driver
  onTyre() { this.add('care', 0.5); },
  callK() { return { pro: 0.8, neutral: 1, reckless: 1.3, shattered: 1.5 }[this.tier()]; },
  fenceK() { return this.tier() === 'pro' ? 1.1 : 1; },
  lethalFrom() { const t = this.tier(); return t === 'shattered' || t === 'reckless' ? 1 : 99; },
};
