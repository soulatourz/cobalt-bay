// ============================================================
// V225: valet at the Coral Crown. Evenings from four till one, the hotel's valet stand at the curb under the canopy
// wants a hand: E at the stand and you're on a shift. Guests pull up in nice cars and hand you the keys: get in,
// park it in one of the spaces the stand gives you round the block (pulled in square, stopped), and run back to the
// stand. Guests coming out want their car: the ticket says which and where; fetch it and pull up under the canopy.
// They pay a tip on how quick you were and on what shape their car's in: a scrape costs you most of it. Take a guest's
// car on a joyride and they report it stolen (and you're done). Six cars and the shift's over: $60 for the shift,
// and the tips.
// ============================================================
const VALET = { hours: [16, 25], stand: { x: 767.5, z: 951.2 }, curb: { x: 760, z: 956.6, h: -Math.PI / 2 }, cars: 6, wage: 60, gap: [6, 14], spot: [45, 190], tip: [25, 90], quick: [45, 75], far: 420, types: ['coupe', 'ssedan', 'suv', 'sports', 'super', 'sedan', 'ombra'] };
const VALET_NAMES = ['Mr. Okafor', 'Ms. Reyes', 'Mr. Lindqvist', 'Mrs. Abernathy', 'Mr. Castellanos', 'Ms. Duval', 'Dr. Mehta', 'Mr. Petrakis', 'Ms. Haddad', 'Mr. Sato'];
const Valet = {
  shift: null,
  S() { return Save.d.valet || (Save.d.valet = { shifts: 0, cars: 0, tips: 0, best: 0 }); },
  on() { const h = Time.hour; return h >= VALET.hours[0] || h < VALET.hours[1] - 24; },
  atStand() { const PL = Player; return !PL.vehicle && PL.state === 'foot' && d2(PL.x, PL.z, VALET.stand.x, VALET.stand.z) < 2.6 * 2.6; },
  promptE(key) {
    if (!this.atStand()) return null;
    if (this.shift) return this.shift.back ? `${key('E')} Back at the stand` : null;
    return this.on() ? `${key('E')} Valet stand: work a shift (${VALET.cars} cars, $${VALET.wage} and tips)` : 'Valet stand: evenings from 4 till 1';
  },
  interact() {
    if (!this.atStand()) return false;
    const W = this.shift;
    if (W) { if (W.back) this.backAtStand(W); return true; }
    if (!this.on()) { HUD.toast('The valet stand opens at four'); return true; }
    if (Police.heatLevel > 0 || Missions.active || Missions.job) { HUD.toast('Not now'); return true; }
    this.shift = { n: 0, tips: 0, cars: [], task: null, nextT: 3, parked: [], fired: false };
    HUD.toast('On shift. A car will be along in a moment');
    return true;
  },
  // ---------- every frame ----------
  update(dt) {
    const W = this.shift;
    if (!W || Game.state !== 'play') return;
    const PL = Player, v = PL.vehicle;
    if (Police.heatLevel > 0 && !W.fired) { this.end('The police are after you: the hotel lets you go for the night'); return; }
    // a guest's car taken off joyriding
    if (v && v.valetCar && d2(v.x, v.z, VALET.stand.x, VALET.stand.z) > VALET.far * VALET.far) { this.stolen(v); return; }
    if (!W.task) {
      if (W.n >= VALET.cars && !W.cars.some(c => c.state === 'parked')) { this.finish(); return; }
      if ((W.nextT -= dt) > 0) return;
      // a car in, or a guest out for theirs
      const parked = W.cars.filter(c => c.state === 'parked');
      if (parked.length && (W.n >= VALET.cars || Math.random() < 0.45)) this.depart(W, pick(parked));
      else if (W.n < VALET.cars) this.arrive(W);
      return;
    }
    const T = W.task;
    T.t += dt;
    HUD.mission('Valet', `${T.kind === 'in' ? `Park ${T.c.name}'s ${T.c.v.t.name}` : `Bring ${T.c.name}'s ${T.c.v.t.name} round`} · ${Math.round(T.t)} s · ${W.n} of ${VALET.cars} · tips ${fmtMoney(W.tips)}`);
    if (T.kind === 'in') this.tickIn(W, T, dt); else this.tickOut(W, T, dt);
  },
  // ---------- a guest pulls up ----------
  arrive(W) {
    const C = VALET.curb, st = Emergency.stopPoint(C.x, C.z);
    if (!st) return;
    // (west along the boulevard: the hotel on the right)
    const [first, second] = st.A[0] > st.B[0] ? [st.A, st.B] : [st.B, st.A];
    for (let k = 0; k < 16; k++) {
      const a = rand(0, TAU), r = rand(120, 200), n = nearestNode(C.x + Math.cos(a) * r, C.z + Math.sin(a) * r);
      if (!n) continue;
      const x = n[0] * P, z = n[1] * P;
      if (d2(x, z, Player.x, Player.z) < 80 * 80 || (Traffic.visible(x, z, 0.35) && lineOfSight(camera.position.x, camera.position.z, x, z))) continue;
      if (Vehicles.list.some(o => d2(o.x, o.z, x, z) < 14 * 14)) continue;
      const r0 = gridRoute(n, first);
      if (!r0) continue;
      const route = r0.concat([second]), m = route.length;
      if (m < 2 || (m >= 3 && route[m - 3][0] === route[m - 1][0] && route[m - 3][1] === route[m - 1][1])) continue;
      return this.arriveAt(W, x, z, route);
    }
  },
  arriveAt(W, x, z, route) {
    const v = Vehicles.spawn(pick(VALET.types), x, z, route ? Math.atan2(route[1][0] * P - x, route[1][1] * P - z) : VALET.curb.h, {});
    const look = fillLook({ wealth: 2 });
    v.drvLook = look; v.valetCar = true; v.missionCar = true; v.alarm = false;
    // (you've the keys: no breaking in)
    v.counted = true; v.sec = 'modern'; v.locked = false; v.tracker = false;
    if (route) Traffic.makeRouteAI(v, route, 9, look);
    const c = { v, name: pick(VALET_NAMES), look, state: 'coming', hp0: 0 };
    W.cars.push(c); W.n++;
    W.task = { kind: 'in', c, t: 0, ph: 'coming' };
    HUD.toast(`A car's pulling up: ${c.name}`);
    return c;
  },
  tickIn(W, T, dt) {
    const c = T.c, v = c.v, PL = Player;
    if (v.removed || v.dead) { this.lost(W, c, 'The car was wrecked'); return; }
    if (T.ph === 'coming') {
      const ai = v.ai, C = VALET.curb;
      if (ai && !ai.arrived && Math.abs(v.z - C.z) < 3 && v.x - C.x < Math.max(4, v.speed * v.speed / 10 + 2) && v.x - C.x > -8) ai.arrived = true;
      if ((ai && ai.arrived && v.speed < 0.5) || (!ai && v.speed < 0.5)) {
        // the guest hands over the keys and goes in
        const p = Peds.fromCar(v, 1, c.look, 'goto', { tag: 'valet', noMind: true });
        p.target = { x: VALET.curb.x, z: HT.t.z1 + 1.2, next: { x: VALET.curb.x, z: HT.t.z1 - 1.5, then: 'remove' } };
        v.ai = null; v.driver = null; v.throttle = 0; v.handbrake = true; v.hazard = true; v.lightsOn = true;
        T.ph = 'keys'; T.t = 0; c.state = 'yours';
        HUD.toast(`${c.name} hands you the keys: park the ${v.t.name}`);
      }
      return;
    }
    if (T.ph === 'keys') {
      if (PL.vehicle === v) {
        v.hazard = false;
        c.hp0 = v.health; T.t = 0;
        // a space round the block
        const sp = this.space(); if (!sp) { HUD.toast('No space free: leave it by the stand'); T.sp = null; } else { T.sp = sp; sp.tag = 'valet'; Markers.add('valet', sp.x, sp.z, 0xe0b84a, 2.2, 2.2); Game.waypoint = { x: sp.x, z: sp.z, name: 'Valet: park it here', valet: true }; }
        T.ph = 'park';
      }
      return;
    }
    if (T.ph === 'park') {
      if (!T.sp && (T.t | 0) !== (T.lastTry | 0)) { T.lastTry = T.t; const sp = this.space(); if (sp) { T.sp = sp; sp.tag = 'valet'; Markers.add('valet', sp.x, sp.z, 0xe0b84a, 2.2, 2.2); Game.waypoint = { x: sp.x, z: sp.z, name: 'Valet: park it here', valet: true }; } }
      const sp = T.sp;
      if (sp && PL.vehicle === v && v.speed < 0.5 && d2(v.x, v.z, sp.x, sp.z) < 2.2 * 2.2 && Math.abs(Math.sin(v.h - sp.h)) < 0.35) {
        if (!T.squared) { T.squared = true; HUD.toast('Parked. Get out and back to the stand'); }
      }
      if (T.squared && !PL.vehicle) {
        sp.car = v; c.sp = sp; c.state = 'parked'; c.hp1 = v.health;
        v.parkedSpot = null; v.asleep = true; v.lightsOn = false;
        Markers.remove('valet'); if (Game.waypoint && Game.waypoint.valet) Game.waypoint = null;
        T.ph = 'walk'; W.back = true;
        Markers.add('valet-stand', VALET.stand.x, VALET.stand.z, 0xe0b84a, 1.4, 2.2);
      }
      return;
    }
    if (T.ph === 'walk') { /* (E at the stand: backAtStand) */ }
  },
  backAtStand(W) {
    const T = W.task; W.back = false; Markers.remove('valet-stand');
    if (!T) return;
    if (T.kind === 'in') {
      const c = T.c, t = T.t, dmg = Math.max(0, c.hp0 - c.hp1), tip = this.tip(t, dmg, 'in');
      W.tips += tip;
      HUD.toast(`${c.name}'s ${c.v.t.name} parked in ${Math.round(t)} s${dmg > 15 ? ', with a new scrape' : ''} · tip ${fmtMoney(tip)}`);
    }
    W.task = null; W.nextT = rand(...VALET.gap);
  },
  tip(t, dmg, kind) {
    const q = clamp((VALET.quick[1] - t) / (VALET.quick[1] - VALET.quick[0]), 0, 1);
    let tip = lerp(VALET.tip[0], VALET.tip[1], q) * (kind === 'out' ? 1.2 : 0.8);
    if (dmg > 15) tip *= dmg > 120 ? 0 : 0.25;
    return Math.round(tip);
  },
  // a free curb space round the block, not too near, not too far
  space() {
    const L = City.parking.filter(s => s.kind === 'curb' && !s.car && !s.tag && d2(s.x, s.z, VALET.stand.x, VALET.stand.z) > VALET.spot[0] ** 2 && d2(s.x, s.z, VALET.stand.x, VALET.stand.z) < VALET.spot[1] ** 2);
    for (const sp of L.sort(() => Math.random() - 0.5)) if (!Vehicles.list.some(o => d2(o.x, o.z, sp.x, sp.z) < 4 * 4)) return sp;
    return null;
  },
  // ---------- a guest wants their car ----------
  depart(W, c) {
    const p = Peds.spawnAt(VALET.curb.x - 1.5, HT.t.z1 + 1.8, { state: 'stand', tag: 'valet', noMind: true, force: true, h: Math.PI, look: c.look });
    c.p = p; c.state = 'wanted';
    W.task = { kind: 'out', c, t: 0, ph: 'fetch' };
    const v = c.v;
    Markers.add('valet', v.x, v.z, 0xe0b84a, 2.2, 2.2); Game.waypoint = { x: v.x, z: v.z, name: `Valet: ${c.name}'s car`, valet: true };
    HUD.toast(`${c.name} wants the ${v.t.name}: it's marked on the map`);
  },
  tickOut(W, T, dt) {
    const c = T.c, v = c.v, PL = Player;
    if (v.removed || v.dead) { this.lost(W, c, 'The car was wrecked'); return; }
    if (T.ph === 'fetch' && PL.vehicle === v) {
      T.ph = 'bring'; v.asleep = false; if (c.sp) { c.sp.car = null; c.sp.tag = null; }
      Markers.remove('valet'); Markers.add('valet', VALET.curb.x, VALET.curb.z, 0xe0b84a, 3, 2.2); Game.waypoint = { x: VALET.curb.x, z: VALET.curb.z, name: 'Valet: under the canopy', valet: true };
      return;
    }
    if (T.ph === 'bring' && PL.vehicle === v && v.speed < 0.5 && d2(v.x, v.z, VALET.curb.x, VALET.curb.z) < 5 * 5) { T.ph = 'handover'; HUD.toast('Out you get: hand over the keys'); return; }
    if (T.ph === 'handover' && !PL.vehicle) {
      const dmg = Math.max(0, (c.hp1 || c.hp0) - v.health), tip = this.tip(T.t, dmg, 'out');
      W.tips += tip; c.state = 'gone';
      Markers.remove('valet'); if (Game.waypoint && Game.waypoint.valet) Game.waypoint = null;
      HUD.toast(`${c.name}: ${dmg > 120 ? '"What did you DO to it?" No tip' : dmg > 15 ? '"Is that a scratch?" ' + fmtMoney(tip) : 'thanks, and ' + fmtMoney(tip)}`);
      // the guest walks round to the driver's door and gets in
      T.ph = 'board'; T.bt = 0;
      if (c.p && !c.p.removed) { const [dx, dz] = doorSpot(v, 1); c.p.state = 'goto'; c.p.target = { x: dx, z: dz, then: 'stand' }; }
      return;
    }
    if (T.ph === 'board') {
      T.bt += dt;
      const [dx, dz] = doorSpot(v, 1), p = c.p;
      if (!p || p.removed || d2(p.x, p.z, dx, dz) < 1.2 * 1.2 || T.bt > 8) {
        if (p && !p.removed) p.remove();
        // off they go, west along the boulevard
        const st = Emergency.stopPoint(VALET.curb.x, VALET.curb.z);
        v.drvLook = c.look; v.missionCar = false; v.valetCar = false; v.hazard = false; v.lightsOn = true; v.asleep = false;
        if (st) { Traffic.makeTrafficAI(v, st.A[0] > st.B[0] ? [st.A, st.B] : [st.B, st.A]); Traffic.reroute(v); v.traffic = true; }
        W.task = null; W.nextT = rand(...VALET.gap);
      }
    }
  },
  lost(W, c, why) {
    HUD.toast(`${why}: the hotel's sending you home`);
    this.end(null, true);
  },
  stolen(v) {
    const W = this.shift; if (!W || W.fired) return;
    W.fired = true;
    HUD.toast('The guest has reported the car stolen. You\'re fired');
    Police.report('theft', v.x, v.z, 1, 1, Mask.on);
    v.valetCar = false; v.missionCar = false;
    this.end(null, true);
  },
  finish() {
    const W = this.shift, S = this.S(), pay = VALET.wage + W.tips;
    Game.addCash(pay); Audio.cash && Audio.cash();
    S.shifts++; S.cars += W.n; S.tips += W.tips; S.best = Math.max(S.best, W.tips);
    HUD.big('Shift over', `${W.n} cars · tips ${fmtMoney(W.tips)} · with the $${VALET.wage} for the shift: ${fmtMoney(pay)}`, 'good');
    this.end(null, true);
    return pay;
  },
  end(why, quiet) {
    const W = this.shift; if (!W) return;
    if (why) HUD.toast(why);
    for (const c of W.cars) {
      if (c.p && !c.p.removed) c.p.remove();
      if (c.sp && c.sp.tag === 'valet') c.sp.tag = null;
      if (c.v && !c.v.removed) { c.v.valetCar = false; c.v.missionCar = false; }
    }
    Markers.remove('valet'); Markers.remove('valet-stand');
    if (Game.waypoint && Game.waypoint.valet) Game.waypoint = null;
    this.shift = null; HUD.mission(null);
  },
  blips() { return this.on() || this.shift ? [{ x: VALET.stand.x, z: VALET.stand.z, glyph: '🔑', color: '#e0b84a', small: !this.shift, name: 'Valet stand, the Coral Crown', desc: 'Evenings 4 till 1: park the guests\' cars for tips' }] : []; },
};
