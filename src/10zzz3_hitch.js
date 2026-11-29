// ============================================================
// V195: hitchhikers. Out driving (not downtown), now and then someone's at the side of the road up ahead with their
// thumb out. Pull up beside them and stop, and they get in: where they're headed goes on your map, and they chat on
// the way. Get them there and they pay what they can ($40 to $120, more for a longer ride). Not all of them are what
// they look like: now and then, a little way into the ride, one pulls a gun and wants your cash. Stop and hand it
// over (half of what's on you, up to $400), or stand on the brakes from speed and they go into the dash, the gun goes
// under the seat, and they bail out. Leave the car and the ride's over.
// ============================================================
const HITCH = { every: [55, 110], pay: [40, 120], rob: 0.15, take: 0.5, takeMax: 400 };
const HITCH_LINES = {
  hi: ['Thanks for stopping, seriously. I\'m going to {d}.', 'Oh, you\'re a lifesaver. {d}, if you\'re going that way?', 'Hey! {d}? Anywhere near is fine.', 'Two hours I\'ve been out there. {d}, please.'],
  chat: ['My car died on the causeway last week. Still waiting on the part.', 'You ever pick up anyone weird? Don\'t answer that.', 'Nice ride. Smells like... a car. That\'s good.', 'I was supposed to get a lift from my cousin. My cousin is not reliable.', 'This city, man. Everything\'s ten minutes away and it takes an hour.', 'I\'d tip you but I\'m kind of broke. Kidding. Mostly.'],
  thanks: ['This is me. You\'re a good one.', 'Here. For the gas. Thank you, really.', 'Right here\'s perfect. Take this.', 'Made it! Appreciate you.'],
  rob: ['Pull over. Now. I\'ve got a gun on you.', 'Stop the car. Your cash, all of it. Slow.', 'Easy. Pull over and nobody gets hurt.'],
};
POSES.hitchThumb = mkPose({ aAb1: 1.3, aFl1: -0.35, eFl1: -0.08, aYw1: 0.4, aFl0: 0.05, eFl0: -0.3, nY: 0.35 });
const Hitch = {
  h: null, t: 40,
  S() { return Save.d.hitch || (Save.d.hitch = { rides: 0, earned: 0, robbed: 0, foiled: 0 }); },
  okCar(v) { return !!v && !v.dead && !v.t.moto && !v.t.air && !v.t.boat && !v.t.tracked && !v.paxLook && !v.policeUnit && !v.t.bus && !v.staffCar; },
  update(dt) {
    const P = Player, v = P.vehicle, H = this.h;
    if (!H) {
      if (v && this.okCar(v) && v.speed > 7 && !Missions.active && Police.heatLevel === 0 && !(typeof Dating !== 'undefined' && Dating.date) && (this.t -= dt) <= 0) { this.t = rand(HITCH.every[0], HITCH.every[1]); if (Math.random() < 0.5) this.spawn(v); }
      return;
    }
    H.t += dt;
    if (H.state === 'wait') this.waitTick(H, dt);
    else if (H.state === 'board') this.boardTick(H, dt);
    else if (H.state === 'ride' || H.state === 'rob') this.rideTick(H, dt);
  },
  // up ahead, on the sidewalk by the road you're on, facing the traffic
  spawn(v) {
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    const ax = v.x + fx * 150, az = v.z + fz * 150;
    if ((districtName(ax, az) || '') === 'Downtown') return;
    let best = null;
    for (const s of Parking.near(ax, az, 50)) {
      if (s.kind !== 'curb') continue;
      const ahead = (s.x - v.x) * fx + (s.z - v.z) * fz; if (ahead < 70) continue;
      for (const sd of [-1, 1]) {
        const nx = Math.cos(s.h) * sd, nz = -Math.sin(s.h) * sd, x = s.x + nx * 2.6, z = s.z + nz * 2.6;
        if (onRoad(x, z) || !landAt(x, z) || !pointFree(x, z, 0.5)) continue;
        // (on your side of the road: to your right as you drive)
        const lat = (x - v.x) * -fz + (z - v.z) * fx;
        if (lat < 0 || lat > 14) continue;
        best = { x, z, h: Math.atan2(s.x - x, s.z - z) }; break;
      }
      if (best) break;
    }
    if (!best) return;
    const look = fillLook(null), p = Peds.spawnAt(best.x, best.z, { look, tag: 'hitch', noMind: true, force: true, h: best.h });
    if (!p) return;
    p.state = 'guard'; p.keepOver = true;
    const robber = Math.random() < HITCH.rob;
    this.h = { p, look, x: best.x, z: best.z, state: 'wait', t: 0, name: pick(['Jesse', 'Kai', 'Morgan', 'Lena', 'Rico', 'Toni', 'Sam', 'Abby', 'Dwayne', 'Priya']), robber, chatT: rand(14, 22) };
  },
  waitTick(H, dt) {
    const P = Player, v = P.vehicle, p = H.p;
    if (!p || p.removed || p.dead) { this.h = null; return; }
    p.anim.over = POSES.hitchThumb; p.anim.overW = 1; p.wantH = p.h;
    const d = d2(P.x, P.z, p.x, p.z);
    if (H.t > 100 || d > 260 * 260) { p.keepOver = false; p.anim.overW = 0; p.state = 'idle'; p.tag = null; this.h = null; return; }
    // (you've pulled up beside them)
    if (v && this.okCar(v) && d < 9 * 9 && v.speed < 1.5) {
      H.state = 'board'; H.t = 0; H.v = v; p.anim.overW = 0; p.state = 'idle';
      HUD.say(H.name, pick(HITCH_LINES.hi).replace('{d}', 'up the road'), 2.5);
    }
  },
  // walking round to the passenger door, and in
  boardTick(H, dt) {
    const v = H.v, p = H.p;
    if (!v || v.removed || v.dead || Player.vehicle !== v || v.speed > 3) { this.drop(false); return; }
    if (p && !p.removed) { const [dx, dz] = v.local(-(v.t.Wd / 2 + 0.6), 0.2), ddx = dx - p.x, ddz = dz - p.z, L = Math.hypot(ddx, ddz); if (L > 0.3) { const k = Math.min(1, 2.4 * dt / L); p.x += ddx * k; p.z += ddz * k; p.wantH = Math.atan2(ddx, ddz); } }
    if (H.t > 2.2) {
      if (p && !p.removed) p.remove();
      v.setPassenger(H.look);
      // where to: somewhere across town
      const C = City.places, opts = Object.entries(C).filter(([k, q]) => q && q.x !== undefined && Math.hypot(q.x - v.x, q.z - v.z) > 450 && Math.hypot(q.x - v.x, q.z - v.z) < 1600);
      const [k, q] = opts.length ? pick(opts) : ['downtown', { x: v.x + 600, z: v.z }];
      const nm = districtName(q.x, q.z) || k;
      H.dest = { x: q.x, z: q.z, name: nm }; H.dist0 = Math.hypot(q.x - v.x, q.z - v.z);
      H.state = 'ride'; H.t = 0;
      HUD.say(H.name, pick(HITCH_LINES.hi).replace('{d}', nm), 3.5);
      HUD.toast(`A ride to ${nm}: it's on your map`);
    }
  },
  rideTick(H, dt) {
    const v = H.v, P = Player;
    if (!v || v.removed || v.dead || P.vehicle !== v) { this.drop(true); return; }
    const d = Math.hypot(H.dest.x - v.x, H.dest.z - v.z);
    if (H.state === 'ride') {
      // (chat on the way)
      if ((H.chatT -= dt) <= 0) { H.chatT = rand(18, 30); HUD.say(H.name, pick(HITCH_LINES.chat), 3.2); }
      // (the other kind: a little way in, the gun comes out)
      if (H.robber && !H.robT && H.t > (H.robAt || (H.robAt = rand(10, 25)))) { H.state = 'rob'; H.robT = 0; H.stopT = 0; H.hist = []; HUD.say(H.name, pick(HITCH_LINES.rob), 3); HUD.toast('They\'ve got a gun on you: stop and pay, or stand on the brakes'); return; }
      if (d < 25 && v.speed < 2) this.arrive(H, v);
    } else {
      H.robT += dt;
      // (how fast you were going a moment ago: a hard stop from speed throws them into the dash)
      H.hist.push([H.robT, v.speed]); while (H.hist.length && H.robT - H.hist[0][0] > 1.2) H.hist.shift();
      const was = Math.max(...H.hist.map(q => q[1]));
      if (was > 13 && v.speed < 4) { this.foil(H, v); return; }
      if (v.speed < 1) H.stopT += dt; else H.stopT = 0;
      if (H.stopT > 1.5) { this.rob(H, v); return; }
      if (H.robT > 14) { HUD.say(H.name, 'Forget it! Let me out!', 2); this.out(H, v, true); HUD.toast('They lose their nerve and jump out'); }
    }
  },
  arrive(H, v) {
    const S = this.S(), pay = Math.round(lerp(HITCH.pay[0], HITCH.pay[1], clamp(H.dist0 / 1500, 0, 1)) * rand(0.85, 1.15));
    Game.addCash(pay); S.rides++; S.earned += pay;
    HUD.say(H.name, pick(HITCH_LINES.thanks), 2.6);
    HUD.toast(`${H.name} pays you ${fmtMoney(pay)} for the ride`, 'money');
    this.out(H, v, false);
  },
  rob(H, v) {
    const S = this.S(), take = Math.min(HITCH.takeMax, Math.floor(Save.d.cash * HITCH.take));
    if (take > 0) Game.addCash(-take);
    S.robbed++;
    HUD.say(H.name, 'Pleasure doing business.', 2);
    HUD.toast(take > 0 ? `Robbed: ${fmtMoney(take)}. They're out and gone` : 'You\'ve got nothing on you. They swear and get out');
    this.out(H, v, true);
  },
  foil(H, v) {
    const S = this.S(); S.foiled++;
    FX.shake = Math.max(FX.shake, 0.5);
    HUD.say(H.name, 'Agh! My face!', 1.6);
    HUD.toast('You stand on the brakes: they go into the dash, the gun goes under the seat, and they bail out');
    this.out(H, v, true);
  },
  // them out of the car, on the sidewalk side: walking off, or running if they were trouble
  out(H, v, run) {
    if (v.paxLook === H.look) v.clearPassenger();
    const [x, z] = v.local(-(v.t.Wd / 2 + 0.8), 0);
    const p = Peds.spawnAt(x, z, { look: H.look, h: v.h + Math.PI / 2 });
    if (p && run) { p.state = 'flee'; p.timer = 12; p.flee.x = v.x; p.flee.z = v.z; }
    this.h = null;
  },
  // the ride over before they got there (you got out, the car's gone)
  drop(riding) {
    const H = this.h; if (!H) return;
    if (H.p && !H.p.removed) { H.p.keepOver = false; H.p.anim.overW = 0; H.p.state = 'idle'; H.p.tag = null; }
    if (riding && H.v && !H.v.removed && H.v.paxLook === H.look) { this.out(H, H.v, false); HUD.toast(`${H.name} gets out: "I'll walk from here, then."`); return; }
    this.h = null;
  },
  blips() {
    const H = this.h;
    if (!H) return [];
    if (H.state === 'wait') return [{ x: H.x, z: H.z, glyph: '👍', color: '#f2c12e', small: true, name: 'A hitchhiker', desc: 'Pull up beside them and stop' }];
    if (H.state === 'ride' && H.dest) return [{ x: H.dest.x, z: H.dest.z, glyph: '', color: '#f2c12e', target: true, name: `${H.name}: ${H.dest.name}` }];
    return [];
  },
};
