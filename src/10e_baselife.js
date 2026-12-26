// ============================================================
// Life at Fort Arroyo: the armor, trucks and aircraft parked where they belong, soldiers at work (guards on the
// gate, the recruiter at the visitor center, staff at headquarters, troops in the barracks and at the dining
// hall at mealtimes, mechanics in the motor pool, crews by the aircraft, a line of shooters on the range by
// day, a company drilling on the parade ground, a platoon on its morning run), the gate's barriers, and the
// rules: visitors as far as the visitor center; past the barrier without an ID you get warned, then the
// military police come. Enlist at the visitor center and the post is yours: the arms room, the vehicles.
// ============================================================
const BASE_C = { x: -230, z: 620 };
const SOLDIER = (extra) => fillLook(Object.assign({ shirt: '#857c5c', pants: '#857c5c', pattern: 7, accent: '#4e4c38', long: true, jacket: false, hat: 'cap', hatCol: '#6e6a50', shoe: 'boot', shoes: '#8a7454', sole: '#4a3c2c', belt: '#3a3424', glasses: false, shorts: false, skirt: null, dress: false, backpack: false, carry: null, phone: false, fem: Math.random() < 0.18, beard: false }, extra || {}));
const BaseLife = {
  fleet: [], staff: [], pop: false, tres: { t: 0, stage: 0 }, gateT: 0, run: null, range: null,
  init() {
    Save.d.army = Save.d.army || { enlisted: false };
    for (const b of BASE.bays) this.fleet.push({ bay: b, v: null, gone: 0 });
    for (const a of BASE.air) this.fleet.push({ bay: Object.assign({ row: 'air' }, a), v: null, gone: 0 });
  },
  get enlisted() { return !!(Save.d.army && Save.d.army.enlisted); },
  authorized() { return this.enlisted && Police.heatLevel === 0; },
  // ---------- the vehicles ----------
  updateFleet(dt, d) {
    for (const r of this.fleet) {
      const v = r.v;
      if (v && (v.removed || v.dead)) { r.v = null; r.gone = 240; continue; }
      if (v && !v.isPlayer && !v.flight && v.baseFleet === r && d2(v.cx, v.cz, r.bay.x, r.bay.z) > 8 * 8) { v.baseFleet = null; r.v = null; r.gone = 240; }
      if (!r.v) r.gone = Math.max(0, r.gone - dt);
    }
    if (d > 430) { for (const r of this.fleet) if (r.v && !r.v.isPlayer && !r.v.driver && r.v.baseFleet === r) { r.v.remove(); r.v = null; } return; }
    if (d > 360) return;
    for (const r of this.fleet) {
      if (r.v || r.gone > 0 || !VTYPES[r.bay.type]) continue;
      const b = r.bay;
      if (d2(b.x, b.z, Player.x, Player.z) < 28 * 28 && r.first) continue;
      let blocked = false;
      for (const o of Vehicles.list) if (!o.removed && d2(o.cx, o.cz, b.x, b.z) < 16) { blocked = true; break; }
      if (blocked) continue;
      const T = VTYPES[b.type], x = b.x - Math.sin(b.h) * T.mo, z = b.z - Math.cos(b.h) * T.mo;
      const v = Vehicles.spawn(b.type, x, z, b.h, { parked: true });
      v.baseFleet = r; v.alarm = false; v.milUnit = true;
      r.v = v; r.first = true;
      break;
    }
  },
  onEnter(v) {
    if (this.authorized()) { HUD.toast(`${v.t.name} signed out to you. Keep it on post.`); return; }
    if (!v.milStolen) { v.milStolen = true; Police.addHeat(2.2, 2); HUD.say('Sentry', 'Hey! Get out of that vehicle!', 3); HUD.toast('You stole a military vehicle'); }
  },
  // ---------- the soldiers ----------
  spawn(x, z, h, look, state, extra = {}) {
    const p = Peds.spawnAt(x, z, { h, look: look || SOLDIER(), state: state || 'idle', tag: 'base' });
    p.timer = 1e9; p.speed = rand(1.1, 1.35); p.anim.stance = extra.stance === undefined ? 'behind' : extra.stance; p.base = true;
    if (extra.armed) { p.arm(extra.armed, { acc: 1.1, dmg: 0.45 }); p.baseGuard = true; p.maxHp = p.hp = 130; }
    if (state === 'sit') { p.bench = { s: { alive: true, sitters: 1 }, x, z, h }; p.anim.benchW = 1; }
    if (extra.gest) p.anim.gest = extra.gest;
    this.staff.push(p);
    return p;
  },
  populate() {
    this.pop = true;
    const hr = Time.hour, day = hr > 6.5 && hr < 19.5, S = (x, z, h, st, ex, look) => this.spawn(x, z, h, look, st, ex);
    // the gate: two sentries by the booth, one at each barrier
    S(-79, 557.6, Math.PI / 2, 'idle', { armed: 'rifle' }); S(-79, 562.4, Math.PI / 2, 'idle', { armed: 'rifle' });
    S(-88.2, 557.0, Math.PI / 2, 'idle', { armed: 'rifle', stance: null });
    // the visitor center: the recruiter behind the counter, two clerks at the desks, people waiting
    S(-102, 526.6, 0, 'idle', { gest: 0.4, stance: null }, SOLDIER({ hat: false }));
    for (const x of [-107.5, -97]) if (Math.random() < 0.75) S(x, 524.4, Math.PI, 'sit', { gest: 0.2 }, SOLDIER({ hat: false }));
    if (day) for (let k = 0; k < randi(1, 4); k++) { const row = randi(0, 2), left = Math.random() < 0.6; S((left ? -109.5 : -98.5) + randi(0, 5) * 0.62, 535.4 + row * 2.2, Math.PI, 'sit', { stance: null }, randomLook()); }
    // headquarters: the commander and the executive officer at their desks, operators at the consoles, officers
    // round the map table, clerks in admin and personnel, someone on the front desk, now and then a meeting
    S(-176, 518.8, Math.PI, 'sit', { gest: 0.2 }, SOLDIER({ hat: false }));
    if (Math.random() < 0.85) S(-176, 529.6, Math.PI, 'sit', { gest: 0.2 }, SOLDIER({ hat: false }));
    for (const z of [516, 520.5, 525]) { if (Math.random() < 0.8) S(-168.15, z, -Math.PI / 2, 'sit', { gest: 0.15 }, SOLDIER({ hat: false })); if (Math.random() < 0.8) S(-153.85, z, Math.PI / 2, 'sit', { gest: 0.15 }, SOLDIER({ hat: false })); }
    for (const [x, z, h] of [[-166.7, 523.5, Math.PI / 2], [-161, 527.7, Math.PI], [-155.3, 523.8, -Math.PI / 2], [-161, 519.8, 0]]) if (Math.random() < 0.75) S(x, z, h, 'idle', { gest: 0.5, stance: null }, SOLDIER({ hat: false }));
    for (const [x, z] of [[-149, 517.9], [-144.4, 517.9], [-149, 524.9], [-144.4, 524.9], [-151.5, 543.4], [-145, 543.4]]) if (Math.random() < 0.7) S(x, z, Math.PI, 'sit', { gest: 0.2 }, SOLDIER({ hat: false }));
    S(-161, 539.5, 0, 'idle', { gest: 0.3, stance: null }, SOLDIER({ hat: false }));
    if (day && Math.random() < 0.4) for (let k = 0; k < 6; k++) { const x = -178.6 + k * 1.65; if (Math.random() < 0.8) S(x, 540.2, 0, 'sit', { gest: 0.3 }, SOLDIER({ hat: false })); if (Math.random() < 0.8) S(x, 543.8, Math.PI, 'sit', { gest: 0.3 }, SOLDIER({ hat: false })); }
    // the arms room
    S(-123.5, 526.8, Math.PI, 'idle', { stance: 'hips' });
    // barracks A: on their bunks, by their lockers
    for (let k = 0; k < 9; k++) {
      const x = -200 + k * 5.6 + 1.05;
      if (Math.random() < (day ? 0.3 : 0.7)) S(x, 662.95, 0, 'sit', {}, SOLDIER({ hat: false }));
      if (Math.random() < (day ? 0.25 : 0.6)) S(x, 673.05, Math.PI, 'sit', {}, SOLDIER({ hat: false }));
      if (Math.random() < 0.15) S(x + 2.0, 668, Math.PI / 2, 'idle', { gest: 0.3 }, SOLDIER({ hat: false }));
    }
    // the dining hall: full at mealtimes, cooks on the line all day
    const meal = [7.25, 12.25, 18].some(m => Math.abs(hr - m) < 1.2);
    for (const z of [668, 676, 684]) S(-106.9, z, -Math.PI / 2, 'idle', { stance: null }, SOLDIER({ hat: false, shirt: '#f2efe6', pattern: 0, pants: '#3a3c34' }));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      if (Math.random() > (meal ? 0.75 : 0.12)) continue;
      const x0 = -136 + c * 7, z = 664 + r * 6.5;
      for (let k = 0; k < 5; k++) { const x = x0 + 0.4 + k * 0.9; if (Math.random() < 0.7) S(x, z - 0.4, 0, 'sit', { gest: 0.25 }, SOLDIER({ hat: false })); if (Math.random() < 0.7) S(x, z + 2.0, Math.PI, 'sit', { gest: 0.25 }, SOLDIER({ hat: false })); }
    }
    // the clinic: a medic on the desk, someone waiting, the doctor, a nurse on the ward, the pharmacist
    S(-135.7, 715, -Math.PI / 2, 'idle', { gest: 0.3, stance: null }, SOLDIER({ hat: false, shirt: '#e8eef2', pattern: 0, pants: '#3a5a7a' }));
    for (let k = 0; k < randi(0, 3); k++) S(-138.8 + randi(0, 4) * 0.62, 703.6 + randi(0, 1) * 2.0, 0, 'sit', { stance: null }, SOLDIER({ hat: false }));
    S(-126.4, 707.4, Math.PI, 'idle', { gest: 0.5, stance: null }, fillLook({ shirt: '#f4f4f0', jacket: true, jacketCol: '#f4f4f0', pants: '#3a5a7a', long: true, shorts: false, skirt: null, dress: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }));
    S(-116, 709.6, Math.PI, 'idle', { gest: 0.3, stance: null }, SOLDIER({ hat: false, shirt: '#e8eef2', pattern: 0, pants: '#3a5a7a' }));
    S(-118, 718.6, Math.PI, 'idle', { gest: 0.3, stance: null }, SOLDIER({ hat: false, shirt: '#e8eef2', pattern: 0, pants: '#3a5a7a' }));
    // the crash rescue crew, by their lockers
    for (const [x, z, h] of [[-297.5, 565, Math.PI / 2], [-296.2, 566.4, -Math.PI / 2]]) S(x, z, h, 'idle', { gest: 0.5, stance: null }, fillLook({ shirt: '#c8a040', jacket: true, jacketCol: '#c8a040', pants: '#c8a040', long: true, shorts: false, skirt: null, dress: false, hat: false, carry: null, phone: false, backpack: false, shoe: 'boot', wealth: 1 }));
    // the exchange: the clerk, a couple of shoppers
    S(-137.5, 745.5, Math.PI / 2, 'idle', { stance: null }, fillLook({ shirt: '#2e4a32', long: true, shorts: false, skirt: null, dress: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }));
    for (let k = 0; k < randi(1, 3); k++) S(-130 + k * 5, 736 + k * 4, rand(0, TAU), 'idle', { stance: 'pockets' }, SOLDIER({ hat: false }));
    // the gym
    for (let k = 0; k < randi(2, 5); k++) S(-99 + k * 6, 634 + rand(-1, 1), rand(0, TAU), 'idle', { gest: 0.5, stance: null }, SOLDIER({ hat: false, shirt: '#3a3c34', pattern: 0, pants: '#3a3c34', shorts: true }));
    // the motor pool and the hangars: mechanics and crews
    for (const [x, z] of [[-306, 668], [-290, 696], [-312, 728], [-310, 622], [-300, 630]]) if (Math.random() < 0.75) S(x, z, rand(0, TAU), 'idle', { gest: 0.6, stance: null }, SOLDIER({ hat: false, shirt: '#4a5040', pattern: 0, pants: '#4a5040' }));
    for (const [x, z] of [[-306, 402], [-306, 458], [-236, 418], [-240, 488], [-286, 520]]) if (Math.random() < 0.7) S(x, z, rand(0, TAU), 'idle', { gest: 0.4, stance: null }, SOLDIER({ hat: false, shirt: '#5a6048', pattern: 0, pants: '#5a6048' }));
    // the range by day: a line of shooters, the safety officer behind them
    if (day && hr > 8 && hr < 17.5) {
      this.range = { t: 0, shooters: [] };
      for (const ln of BASE.lanes) if (Math.random() < 0.8) { const p = S(ln.x, 877.6, 0, 'idle', { armed: 'rifle', stance: null }); p.rangeLane = ln; this.range.shooters.push(p); }
      S(-149, 874, Math.PI, 'idle', { gest: 0.4 });
    } else this.range = null;
    // the parade ground: a company in ranks in the morning and late afternoon, an NCO out front
    if ((hr > 7.8 && hr < 9.5) || (hr > 16 && hr < 17.5)) {
      for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) S(-183 + k * 2.2, 600 + r * 2.2, 0, 'idle', { stance: 'behind' });
      S(-174, 616, Math.PI, 'idle', { gest: 0.8, stance: null });
    }
    // the morning run: a platoon jogging round the cantonment in a column of twos
    if ((hr > 5.8 && hr < 7.6) || (hr > 17 && hr < 18.3)) this.startRun();
    // a patrol pair of military police walking between the gate and headquarters
    const mp = [S(-96, 552, -Math.PI / 2, 'idle', { armed: 'pistol', stance: null }, SOLDIER({ hatCol: '#1a1a1a' })), S(-97, 553.2, -Math.PI / 2, 'idle', { armed: 'pistol', stance: null }, SOLDIER({ hatCol: '#1a1a1a' }))];
    for (const p of mp) p.baseWalk = { pts: [[-96, 552], [-150, 551.2], [-150, 568.6], [-96, 568.8]], i: 0, off: mp.indexOf(p) * 1.2 };
  },
  startRun() {
    const path = [[-120, 570], [-120, 760], [-210, 760], [-210, 570]];
    const lens = []; let tot = 0;
    for (let i = 0; i < path.length; i++) { const a = path[i], b = path[(i + 1) % path.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); lens.push(l); tot += l; }
    this.run = { path, lens, tot, s: rand(0, tot), men: [] };
    for (let k = 0; k < 16; k++) { const p = this.spawn(-120, 570, 0, SOLDIER({ shirt: '#3a3c34', pattern: 0, pants: '#3a3c34', hat: false, shorts: true }), 'goto', { stance: null }); p.speed = 1.35; p.runRank = k; this.run.men.push(p); }
  },
  runPoint(s) {
    const R = this.run; s = ((s % R.tot) + R.tot) % R.tot;
    for (let i = 0; i < R.path.length; i++) { if (s <= R.lens[i]) { const a = R.path[i], b = R.path[(i + 1) % R.path.length], t = s / R.lens[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[0] - a[0], b[1] - a[1])]; } s -= R.lens[i]; }
    return R.path[0];
  },
  depopulate() { for (const p of this.staff) if (!p.removed && !p.dead) p.remove(); this.staff.length = 0; this.pop = false; this.run = null; this.range = null; },
  updateStaff(dt, d) {
    if (!this.pop && d < 300 && Police.heatLevel < 2) this.populate();
    else if (this.pop && d > 380) this.depopulate();
    if (!this.pop) return;
    this.staff = this.staff.filter(p => !p.removed);
    const alarm = this.alarm;
    for (const p of this.staff) {
      if (p.dead || p.rag) continue;
      // trouble: the armed troops come for you
      if (alarm && p.baseGuard && p.state !== 'cop' && d2(p.x, p.z, Player.x, Player.z) < 260 * 260) { p.cop = true; p.swat = true; p.offDuty = false; p.state = 'cop'; p.aggro = 6; p.hostile = true; continue; }
      if (p.baseWalk && p.state !== 'cop') {
        const W = p.baseWalk;
        if (p.state === 'idle' || p.state === 'wait') { W.i = (W.i + 1) % W.pts.length; const [tx, tz] = W.pts[W.i]; p.state = 'goto'; p.target = { x: tx + W.off, z: tz, then: 'done' }; }
      }
    }
    // the run: each man aims for his place in the column a little ahead of where he is
    if (this.run) {
      const R = this.run; R.s += dt * 2.9;
      for (const p of R.men) {
        if (p.removed || p.dead || p.rag || p.state === 'flee' || p.state === 'cop') continue;
        const rank = Math.floor(p.runRank / 2), side = p.runRank % 2 ? 0.7 : -0.7;
        const [x, z, h] = this.runPoint(R.s - rank * 1.5);
        p.state = 'goto'; p.target = { x: x + Math.cos(h) * side, z: z - Math.sin(h) * side, run: true, then: 'done' };
      }
    }
    // the range: shots down the lanes, the targets twitch when hit
    if (this.range) {
      const Rg = this.range;
      Rg.t -= dt;
      if (Rg.t <= 0) {
        Rg.t = rand(0.15, 0.6);
        const p = pick(Rg.shooters);
        if (p && !p.removed && !p.dead && p.state === 'idle') {
          p.wantH = 0; p.aimW = 1;
          const mx = p.x + 0.35, my = 1.55, mz = p.z + 0.9;
          FX.muzzle(mx, my, mz, 0, 0, 1, 0.6);
          if (d2(mx, mz, camera.position.x, camera.position.z) < 160 * 160) Audio.gunshot('rifle', mx, mz, false);
          if (Math.random() < 0.75) FX.impact(p.rangeLane.x + rand(-0.3, 0.3), 1.2 + rand(-0.3, 0.3), 929.9);
        }
      }
      for (const p of Rg.shooters) if (!p.removed && !p.dead && p.state === 'idle') { p.wantH = 0; p.aimW = Math.max(p.aimW || 0, 0.9); }
    }
  },
  // ---------- the gate and the rules ----------
  updateGate(dt) {
    const P = Player, pv = P.vehicle;
    // barriers lift for military vehicles and for the enlisted; on the way out they lift for anyone
    let inOpen = false, outOpen = false;
    for (const v of Vehicles.list) {
      if (v.removed || v.dead) continue;
      const near = d2(v.x, v.z, -86, 556) < 16 * 16, nearOut = d2(v.x, v.z, -70, 564) < 16 * 16;
      if (near && (v.t.mil || v.milUnit || (v.isPlayer && this.authorized()))) inOpen = true;
      if (nearOut && (v.t.mil || v.milUnit || v.isPlayer)) outOpen = true;
    }
    if (!pv && d2(P.x, P.z, -86, 556) < 6 * 6 && this.authorized()) inOpen = true;
    BASE.gateArms[0].dead = inOpen; BASE.gateArms[1].dead = outOpen;
    // a car at the barrier without an ID: the sentry says so
    if (pv && !this.authorized() && d2(pv.x, pv.z, -84, 556) < 9 * 9 && pv.speed < 4) {
      this.gateT -= dt;
      if (this.gateT <= 0) { this.gateT = 9; HUD.say('Sentry', this.enlisted ? 'ID checks out, but you\'re wanted. Step out of the vehicle.' : 'Military installation. Visitors park and go to the visitor center, on your right.', 4); }
    }
    return [inOpen ? 1 : 0, outOpen ? 1 : 0];
  },
  updateTrespass(dt) {
    const P = Player, T = this.tres;
    const zone = baseZone(P.vehicle ? P.vehicle.x : P.x, P.vehicle ? P.vehicle.z : P.z);
    const trespass = zone === 'restricted' && !this.authorized();
    if (trespass && !this.alarm) {
      T.t += dt;
      if (T.stage === 0 && T.t > 0.5) { T.stage = 1; HUD.say('Loudspeaker', 'ATTENTION. YOU ARE IN A RESTRICTED MILITARY AREA. LEAVE IMMEDIATELY.', 5); }
      else if (T.stage === 1 && T.t > 12) { T.stage = 2; HUD.say('Loudspeaker', 'FINAL WARNING. LEAVE THE AREA OR YOU WILL BE DETAINED.', 4); }
      else if (T.stage === 2 && T.t > 20) { T.stage = 3; this.raiseAlarm('Military police are responding'); }
    } else if (!trespass) { T.t = Math.max(0, T.t - dt * 1.5); if (T.t === 0) T.stage = 0; }
    // a weapon out on post, or shots fired, and the guards respond at once
    if (inBaseArea(P.x, P.z) && !this.alarm && ((P.raised && Arsenal.armed && !P.vehicle && !this.authorized() && zone === 'restricted') || (P.lastFiredAt !== undefined && Game.time - P.lastFiredAt < 0.5 && !this.authorized() && !this.onRange()))) this.raiseAlarm('Shots on post: the guards are coming');
    if (this.alarm && Police.heatLevel === 0 && !inBaseArea(P.x, P.z)) { this.alarm = false; T.stage = 0; T.t = 0; this.depopulate(); }
    // a military vehicle taken off post: the army wants it back
    const v = P.vehicle;
    if (v && (v.t.mil || v.milUnit) && !inBaseArea(v.x, v.z) && !v.offPost) {
      v.offPost = true;
      if (this.authorized()) { Police.addHeat(1.2, 1); Save.d.army.enlisted = false; HUD.toast('You took government property off post. You\'ve been discharged.'); Save.write(); }
      else Police.addHeat(1, 2);
    }
  },
  onRange() { const P = Player; return P.z > 864 && P.z < 890 && P.x > -205 && P.x < -95; },
  // an enlisted soldier firing off the range: told twice, then it's a court-martial matter
  onShots(x, z) {
    if (this.onRange()) return;
    if (Game.time - (this.shotWarnT || -99) < 4) return;
    this.shotWarnT = Game.time;
    this.shotWarns = (this.shotWarns || 0) + 1;
    if (this.shotWarns < 3) HUD.say('Range Control', this.shotWarns === 1 ? 'Cease fire! Live fire is for the range only.' : 'Last warning, soldier. Cease fire, now.', 4);
    else { this.shotWarns = 0; Save.d.army.enlisted = false; Save.write(); HUD.toast('You were discharged for firing on post'); this.raiseAlarm('Military police are responding'); }
    void x; void z;
  },
  raiseAlarm(msg) {
    this.alarm = true;
    Police.addHeat(3.1, 3);
    HUD.toast(msg); Audio.alarm && Audio.alarm(Player.x, Player.z);
  },
  // ---------- things to do ----------
  spot() {
    if (Player.vehicle || Player.state !== 'foot') return null;
    for (const s of BASE.spots) if (d2(s.x, s.z, Player.x, Player.z) < s.r * s.r) {
      if (s.id === 'enlist') return { s, text: this.enlisted ? 'Collect your post ID' : 'Enlist in the Army Reserve' };
      if (s.id === 'arms' && this.authorized()) return { s, text: 'Draw a rifle and gear' };
      if (s.id === 'px') return { s, text: 'Buy at the exchange' };
      if (s.id === 'clinic') return { s, text: Player.health >= 100 ? 'The medic says you look fine' : this.enlisted ? 'Get patched up (free for soldiers)' : 'Get patched up ($60)' };
    }
    return null;
  },
  prompt(key) { const s = this.spot(); return s ? `${key('E')} ${s.text}` : null; },
  interact() {
    const sp = this.spot();
    if (!sp) return false;
    const A = Save.d.army, id = sp.s.id;
    if (id === 'enlist') {
      if (Police.heatLevel > 0) { HUD.say('Recruiter', 'Not with the police after you. Sort that out first.', 4); return true; }
      if (!A.enlisted) {
        A.enlisted = true;
        A.civvies = { shirt: Player.look.shirt, pants: Player.look.pants, pattern: Player.look.pattern, accent: Player.look.accent, jacket: Player.look.jacket, hat: Player.look.hat, hatCol: Player.look.hatCol, shoe: Player.look.shoe, long: Player.look.long, shorts: Player.look.shorts };
        setPlayerLook({ shirt: '#857c5c', pants: '#857c5c', pattern: 7, accent: '#4e4c38', jacket: false, hat: 'cap', hatCol: '#6e6a50', shoe: 'boot', long: true, shorts: false });
        HUD.say('Recruiter', 'Welcome to the Reserve. Here\'s your ID and your uniform. The post is open to you: the range, the gym, the arms room. Vehicles stay on post.', 7);
        HUD.toast('Enlisted: you can go anywhere on Fort Arroyo');
      } else {
        // change back into your own clothes, or into uniform again
        const inUniform = Player.look.pattern === 7;
        if (inUniform && A.civvies) setPlayerLook(Object.assign({}, A.civvies)); else setPlayerLook({ shirt: '#857c5c', pants: '#857c5c', pattern: 7, accent: '#4e4c38', jacket: false, hat: 'cap', hatCol: '#6e6a50', shoe: 'boot', long: true, shorts: false });
        HUD.say('Recruiter', inUniform ? 'Off duty, then. Your ID still gets you through the gate.' : 'Back in uniform.', 3);
      }
      Save.write();
      return true;
    }
    if (id === 'arms') {
      if (A.armsT && Game.time - A.armsT < 300 && A.armsT <= Game.time) { HUD.say('Armorer', 'You already have a weapon signed out.', 3); return true; }
      A.armsT = Game.time;
      Arsenal.give('rifle', 120); Arsenal.give('grenade', 3);
      Player.armor = 100;
      HUD.say('Armorer', 'Rifle, four magazines, three grenades, a plate carrier. Live fire on the range only.', 5);
      Save.write();
      return true;
    }
    if (id === 'clinic') {
      if (Player.health >= 100) { HUD.say('Medic', 'Nothing wrong with you. Drink some water.', 3); return true; }
      if (!this.enlisted) { if (!Money.pay(60)) { HUD.say('Medic', 'Civilians pay sixty. Come back when you have it.', 3); return true; } }
      Player.health = Player.maxHealth || 100;
      HUD.say('Medic', this.enlisted ? 'All patched up. Try to stay in one piece out there.' : 'There. Sixty, thanks. Try to stay in one piece.', 4);
      Audio.cash && !this.enlisted && Audio.cash();
      Save.write();
      return true;
    }
    if (id === 'px') {
      const E = this.enlisted;
      HUD.openShop('custom', { title: 'Post Exchange', sub: E ? 'Exchange prices for service members.' : 'Open to visitors with a sponsor. The cashier lets it slide.', items: () => [
        { id: 'pxAid', name: 'First-aid kit', desc: 'Back to full health', price: E ? 25 : 45, owned: false, custom: () => { Player.health = Player.maxHealth || 100; HUD.toast('Patched up'); } },
        { id: 'pxArmor', name: 'Body armor', desc: Player.armor >= 100 ? 'You\'re already wearing a full set' : 'A plate carrier, fully loaded', price: E ? 150 : 320, owned: Player.armor >= 100, custom: () => { Player.armor = 100; HUD.toast('Armor on'); } },
        { id: 'pxMeal', name: 'Field ration', desc: 'Meal, ready to eat. Takes the edge off', price: 8, owned: false, custom: () => { Player.health = Math.min(Player.maxHealth || 100, Player.health + 20); HUD.toast('Not bad, actually'); } },
        { id: 'pxNade', name: 'Training grenades', desc: E ? 'Two of them, for the range' : 'Service members only', price: 120, lock: !E, ok: E, owned: false, custom: () => { Arsenal.give('grenade', 2); HUD.toast('+2 grenades'); } },
      ] });
      return true;
    }
    return false;
  },
  // ---------- training flights: a helicopter round the city, now and then the fighter off the runway ----------
  updateFlights(dt, d) {
    for (const r of this.fleet) {
      const v = r.v;
      if (!v || !v.flight) continue;
      if (v.removed || v.dead) { r.v = null; r.gone = 240; continue; }
      if (v.isPlayer) { v.flight = false; continue; }
      if (v.ai && v.ai.done) { v.ai = null; v.driver = null; v.flight = false; }
    }
    this.flightT = (this.flightT === undefined ? rand(35, 70) : this.flightT) - dt;
    if (this.flightT > 0 || d > 750 || Time.night > 0.85 || this.alarm) return;
    this.flightT = rand(140, 280);
    const jet = Math.random() < 0.35;
    const cands = this.fleet.filter(r => r.v && !r.v.removed && !r.v.dead && !r.v.isPlayer && !r.v.flight && !r.v.driver && r.bay.row === 'air' && (r.bay.x < -250 || r.bay.x > -208) && (jet ? r.v.t.air === 'jet' : r.v.t.air === 'heli'));
    if (!cands.length) return;
    const r = pick(cands), v = r.v, bx = r.bay.x, bz = r.bay.z;
    let plan;
    if (!jet) {
      const tall = 230;
      plan = [{ x: bx + 25, y: 45, z: bz }, { x: -60, y: 120, z: 420 }, { x: 200, y: tall, z: 160 }, { x: 640, y: tall, z: 220 }, { x: 880, y: tall, z: 640 }, { x: 560, y: tall, z: 940 }, { x: 120, y: 160, z: 900 }, { x: -120, y: 80, z: 700 }, { x: bx + 60, y: 40, z: bz + 10 }, { land: true, x: bx, y: 20, z: bz }];
    } else {
      plan = [{ ground: true, x: bx - 18, z: bz, sp: 7 }, { ground: true, x: -334, z: bz, sp: 8 }, { ground: true, x: -334, z: 300, sp: 10 }, { ground: true, x: -370, z: 292, sp: 7 }, { takeoff: true, x: -370, z: 760 },
        { x: -370, y: 300, z: 1150, sp: 150 }, { x: 250, y: 340, z: 1400, sp: 170 }, { x: 950, y: 360, z: 900, sp: 170 }, { x: 900, y: 360, z: 80, sp: 170 }, { x: 250, y: 320, z: -260, sp: 150 },
        { x: -370, y: 160, z: -280, sp: 110 }, { x: -370, y: 70, z: -60, sp: 85 }, { x: -370, y: 24, z: 236, sp: 75 }, { land: true, x: -370, y: 0, z: 540 },
        { ground: true, x: -334, z: 820, sp: 9 }, { ground: true, x: -334, z: bz, sp: 9 }, { ground: true, x: bx - 18, z: bz, sp: 6 }, { ground: true, x: bx, z: bz, sp: 3 }];
    }
    v.flight = true; v.driver = 'npc'; v.asleep = false; v.parked = false;
    v.ai = { mode: 'air', plan, i: 0, look: SOLDIER({ hat: false, shirt: '#5a6048', pattern: 0, pants: '#5a6048' }) };
  },
  // ---------- every frame ----------
  update(dt) {
    if (!FortArroyo.ready) return;
    const d = Math.hypot(Player.x - BASE_C.x, Player.z - BASE_C.z);
    this.updateFleet(dt, d);
    this.updateFlights(dt, d);
    this.updateStaff(dt, d);
    let arms = [0, 0];
    if (d < 400) { arms = this.updateGate(dt); this.updateTrespass(dt); }
    if (d < 450) FortArroyo.update(dt, { arms });
  },
};
