// ============================================================
// V124: stealing cars, the way it's done now. Every parked car has its own security:
//  - old ones (the seventies to nineties saloons, coupes and vans, the beaters): an old lock, and some aren't locked
//    at all. A slim jim (the hardware store, $60) opens one in a couple of seconds without a sound; without one the
//    window goes in.
//  - modern ones: locked, with an immobiliser. A key cloner (the pawn shop, $1,800) talks the car into opening and
//    starting in three quiet seconds; without one, smash the window and hotwire it: six seconds, and its alarm goes
//    off every time.
//  - the expensive ones (from about $90,000): locked, alarmed and on a GPS tracker. Nothing but a key cloner opens
//    one (five seconds). Drive off with its tracker on and it pings the police whenever you idle along: keep it
//    moving, or have the tracker pulled at Bayside Auto Salvage ($750).
// The scanner on your phone reads a parked car as you walk up to it: what it is, what it's worth, the lock, the
// alarm, the tracker, and what it'll take.
// ============================================================
const THEFT = { slimjim: 60, cloner: 1800, pull: 750, premium: 90000, ping: 35, slow: 14 };
const OLD_CARS = new Set(['fairheaven', 'kiri', 'phoenix', 'shvan', 'lct']);
const CarTheft = {
  work: null, scanKey: '',
  has(k) { return !!(Save.d.items && Save.d.items[k]); },
  give(k) { Save.d.items = Save.d.items || {}; Save.d.items[k] = true; Save.write(); },
  // a car parked in the street that anyone could take (not yours, not on show, not police or army, not taken before)
  stealable(v) {
    return !!v && !v.dead && v.parked && !v.owned && !v.myBoat && !v.missionCar && !v.display && !v.dealerStolen && !v.hqFleet && !v.baseFleet
      && !v.policeUnit && !v.t.boat && !v.t.air && !v.t.mil && !v.staffCar && !v.counted && !v.remote && v.driver !== 'npc' && v.driver !== 'player';
  },
  value(v) { const D = typeof DEALER !== 'undefined' ? DEALER.prices : {}; return D[v.type] || D[v.t.standIn] || 30000; },
  // its security, decided the first time anyone looks at it
  secure(v) {
    if (v.sec) return v.sec;
    const val = this.value(v), r = Math.random();
    v.sec = v.beater || v.oldCar || OLD_CARS.has(v.type) ? 'old' : val >= THEFT.premium ? 'premium' : 'modern';
    v.locked = v.sec === 'old' ? r < 0.6 : true;
    if (v.sec === 'premium') { v.alarm = true; v.tracker = true; }
    else if (v.sec === 'modern') { v.alarm = v.alarm || r < 0.35; v.tracker = val >= 55000 && Math.random() < 0.3; }
    return v.sec;
  },
  // how it'd go with what you've got
  plan(v) {
    const s = this.secure(v);
    if (!v.locked) return { open: true };
    if (s === 'old') return this.has('slimjim') ? { need: 2.2, quiet: true, label: 'Slim jim in the door' } : { need: 0.7, quiet: false, label: 'Smashing the window' };
    if (s === 'modern') return this.has('cloner') ? { need: 3, quiet: true, label: 'Cloning the key' } : { need: 6, quiet: false, label: 'Smashing the window and hotwiring it' };
    return this.has('cloner') ? { need: 5, quiet: true, label: 'Cloning the key' } : { blocked: true };
  },
  // the word on the F prompt for a locked car
  verb(v) {
    if (!this.stealable(v)) return null;
    // (while you're at it: what you're doing, and the bar above)
    if (this.work && this.work.v === v) return this.work.quiet ? 'Working on the' : 'Breaking into the';
    const p = this.plan(v);
    if (p.open) return null;
    if (p.blocked) return 'Locked tight:';
    return p.quiet ? (v.sec === 'old' ? 'Slim-jim the' : 'Clone the key:') : v.sec === 'old' ? 'Smash into the' : 'Smash and hotwire the';
  },
  // F at a locked car: start on it (true: the getting in waits until it's open)
  gate(v) {
    if (!this.stealable(v)) return false;
    const p = this.plan(v);
    if (p.open) return false;
    if (this.work) return true;
    if (p.blocked) { HUD.toast('Locked, alarmed and tracked. A car like this opens for a key cloner (pawn shops sell them), nothing else.'); Audio.dry(); return true; }
    this.work = { v, t: 0, need: p.need, quiet: p.quiet, label: p.label, x: Player.x, z: Player.z };
    // (the window goes in at once: everyone near hears it, and on anything modern the alarm will go)
    if (!p.quiet) { Audio.shatter(v.cx, v.cz, 1); v.windowOut = true; if (v.sec !== 'old') v.alarm = true; else if (Math.random() < 0.4) v.alarm = true; }
    else Audio.click && Audio.click();
    return true;
  },
  update(dt) {
    const W = this.work, P = Player;
    if (W) {
      const v = W.v;
      if (P.state !== 'foot' || !v || v.dead || v.removed || !v.parked || Math.hypot(P.x - W.x, P.z - W.z) > 1.2 || Math.hypot(Input.state.moveX, Input.state.moveY) > 0.5) this.work = null;
      else if ((W.t += dt) >= W.need) {
        this.work = null; v.locked = false;
        // (a cloned key: the car thinks it's its owner's, and stays quiet)
        if (W.quiet && v.sec !== 'old') v.alarm = false;
        if (W.quiet && v.sec === 'old') v.alarm = false;
        Player.beginEnter(v);
      }
    }
    this.scan();
    this.trackers(dt);
  },
  // ---------- the scanner ----------
  scanTarget() {
    const P = Player; if (P.state !== 'foot' || P.vehicle) return null;
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    let best = null, bd = 7.5 * 7.5;
    for (const v of Vehicles.list) {
      if (!this.stealable(v)) continue;
      const dx = v.cx - P.x, dz = v.cz - P.z, dd = dx * dx + dz * dz;
      if (dd > bd) continue;
      const d = Math.sqrt(dd) || 1;
      if (d > 2.6 && (dx * fx + dz * fz) / d < 0.35) continue;
      best = v; bd = dd;
    }
    return best;
  },
  scan() {
    const el = HUD.el && HUD.el.scan; if (!el) return;
    // (the safe's bar has the panel while a shop's being robbed)
    if (StoreRob.showing) { this.scanKey = ''; return; }
    const W = this.work;
    if (W) {
      const pct = Math.min(1, W.t / W.need);
      const key = 'w' + Math.round(pct * 20);
      if (key !== this.scanKey) { this.scanKey = key; el.hidden = false; el.innerHTML = `<b>${W.label}</b><span class="bar"><i style="width:${(pct * 100).toFixed(0)}%"></i></span><em>${W.quiet ? 'Quietly' : 'Loud: people will hear'}</em>`; }
      return;
    }
    const v = Game.state === 'play' ? this.scanTarget() : null;
    if (!v) { if (!el.hidden) { el.hidden = true; this.scanKey = ''; } return; }
    const p = this.plan(v), s = v.sec;
    const key = [v.id || v.type, s, v.locked, v.alarm, v.tracker, this.has('slimjim'), this.has('cloner')].join('|');
    if (key === this.scanKey) return;
    this.scanKey = key; el.hidden = false;
    const lock = !v.locked ? 'Unlocked' : s === 'old' ? 'Old lock' : s === 'modern' ? 'Modern lock' : 'High security';
    const how = p.open ? 'Just open the door' : p.blocked ? 'Needs a key cloner (pawn shops)' : p.quiet ? `${p.label}: ${p.need} s, quiet` : `${p.label}: ${p.need} s, loud${s === 'old' ? '' : ', alarm'}${s === 'old' ? ' (a slim jim from the hardware store would do it quietly)' : ' (a key cloner would do it quietly)'}`;
    el.innerHTML = `<b>SCAN · ${v.t.name}</b><span>Worth ${fmtMoney(this.value(v))} · ${lock}${v.alarm ? ' · Alarm' : ''}${v.tracker ? ' · GPS tracker' : ''}</span><em>${how}</em>`;
  },
  // ---------- trackers ----------
  trackers(dt) {
    const v = Player.vehicle, chip = HUD.el && HUD.el.trackChip;
    const on = !!(v && v.tracker && v.stolenAt);
    if (chip && chip.hidden === on) chip.hidden = !on;
    if (!on) return;
    // (idling along, it reports where it is: keep it moving)
    if (v.speed < THEFT.slow) v.trackSlow = (v.trackSlow || 0) + dt; else v.trackSlow = Math.max(0, (v.trackSlow || 0) - dt * 0.5);
    if (v.trackSlow >= THEFT.ping) {
      v.trackSlow = 0;
      Police.addHeat(1, 1, { x: v.x, z: v.z });
      Police.noteSighting(typeof Mask !== 'undefined' && Mask.on, true);
      HUD.toast('The car\'s tracker pinged the police. Keep it moving, or get it pulled at Bayside Auto Salvage.');
    }
  },
  // at the salvage yard: pull it
  pullItem(v) {
    if (!v || !v.tracker || !v.stolenAt) return null;
    return { id: 'tracker', name: 'Pull the tracker', desc: 'They find the GPS unit behind the dash and pull it: the car stops reporting where it is', price: THEFT.pull, btnText: fmtMoney(THEFT.pull), keepOpen: true,
      custom: () => { v.tracker = false; v.trackSlow = 0; HUD.toast('Tracker out. Nobody\'s following this car any more.'); } };
  },
  // ---------- the tools ----------
  shopItems(kind) {
    const out = [];
    if (kind === 'hardware' || kind === 'pawn') out.push({ id: 'slimjim', name: 'Slim jim', desc: this.has('slimjim') ? 'You have one' : 'A flat steel strip: opens the old locks on older cars in a couple of seconds, quietly', price: this.has('slimjim') ? 0 : THEFT.slimjim, btnText: this.has('slimjim') ? 'Owned' : fmtMoney(THEFT.slimjim), keepOpen: true, custom: () => { if (!this.has('slimjim')) this.give('slimjim'); } });
    if (kind === 'pawn') out.push({ id: 'cloner', name: 'Key cloner', desc: this.has('cloner') ? 'You have one' : '"Fell off a truck." A box that copies a modern car\'s keyless key from close by: opens and starts it, no alarm', price: this.has('cloner') ? 0 : THEFT.cloner, btnText: this.has('cloner') ? 'Owned' : fmtMoney(THEFT.cloner), keepOpen: true, custom: () => { if (!this.has('cloner')) this.give('cloner'); } });
    return out;
  },
  openTools(kind) {
    HUD.openShop('custom', { title: kind === 'pawn' ? 'Under the counter' : 'Hardware', sub: kind === 'pawn' ? 'He looks round, then brings a box up from under the counter.' : 'Tools, locks, the odd thing that opens them.', items: () => this.shopItems(kind) });
  },
};
