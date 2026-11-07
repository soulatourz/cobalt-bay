// ============================================================
// Orbit Bowl, run (02r_bowling.js has where everything is, 04v/04w draw it, 10zl is each lane's ball and pins).
// Every lane is a machine: the ball goes down it under real physics, the pins it leaves standing are counted, and the
// pinsetter goes through its cycle (the sweep comes down to guard the deck, the table lifts the standing pins, the
// sweep clears the deadwood into the pit, the table sets them down again, or a fresh rack of ten), while the ball
// comes back up the return. People bowl on the other lanes in groups of two to five, a game at a time, taking turns:
// up off the settee, the ball off the return, the four-step approach and the release, and a cheer or a groan. The
// staff: the clerk at the desk renting shoes and lanes, the bartender; people at the bar, kids at the arcade. You:
// a lane and shoes at the desk (on your own, or against someone from the bar), the shoes on at your settee, a ball
// from the racks, then up to the lane: where you stand, which arrow you aim over, the hook, and the power (hold
// Space); the score on the monitor over your lane and on screen. Cosmic bowling every night from nine.
// ============================================================
const BOWL_PRICE = { game: 6, gameEve: 7.5, shoes: 5 };
const BOWL_TALK = {
  strike: ['Yes!', 'STRIKE!', 'Let\'s go!', 'Get in there!', 'Boom!', 'Ha! Yes!'],
  spare: ['Picked it up!', 'Nice spare!', 'Got it.', 'There we go.'],
  split: ['Oh, come on.', 'A split. Great.', 'Of course.', 'Ugh.'],
  gutter: ['Nooo.', 'Gutter. Nice.', 'Don\'t look at me.', 'Oops.'],
  miss: ['So close.', 'Almost.', 'Next time.', 'Hm.'],
  cheer: ['Nice one!', 'Woo!', 'Let\'s go!', 'Good ball!', 'That\'s how you do it!'],
  desk: ['What size shoe?', 'Here you go.', 'Have fun!', 'Lane\'s all set.'],
  noShoes: ['Shoes, please! No street shoes on the approach.', 'Hey, bowling shoes on the lanes, please.'],
  offLane: ['Hey! Off the lane!', 'You can\'t walk down there!', 'Off the lanes, please!'],
  shoes: ['The shoes! You\'ve still got our shoes on!', 'Hey, the shoes come back here!'],
  opp: ['Let\'s see what you\'ve got.', 'Loser buys the next round.', 'Go easy on me.', 'I\'ve been bowling here twenty years.'],
};
const BOWL_FIRST = { m: ['Marcus', 'Dave', 'Luis', 'Tony', 'Kevin', 'Ray', 'Jamal', 'Mike', 'Chris', 'Andre', 'Hector', 'Sam', 'Big Lou', 'Eddie', 'Tommy', 'Jin', 'Darnell', 'Frank'], f: ['Dot', 'Teresa', 'Keisha', 'Maria', 'Jen', 'Linda', 'Amy', 'Rosa', 'Nikki', 'Tasha', 'Grace', 'Mei', 'Brenda', 'Kim', 'Val', 'Lupe', 'Carla', 'Shay'] };
const _bwv = new THREE.Vector3();
const bwGauss = () => { let u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
// ---------- poses ----------
// holding the ball before the approach, both hands under it at the waist; carrying it at the side; at an arcade
// machine; arms up for a strike, a fist pump, hands on the head, clapping
POSES.bwStance = mkPose({ bodyPitch: 0.1, sX: 0.06, nX: 0.14, kFl0: 0.16, kFl1: 0.16, lFl0: -0.1, lFl1: -0.08, aFl1: -0.72, eFl1: -1.25, aYw1: 0.35, aAb1: 0.12, wr1: 0.2, aFl0: -0.78, eFl0: -1.3, aYw0: 0.62, aAb0: 0.1 });
POSES.bwArcade = mkPose({ sX: 0.12, nX: 0.3, aFl0: -0.95, eFl0: -0.85, aYw0: 0.28, aAb0: 0.12, aFl1: -0.95, eFl1: -0.85, aYw1: 0.28, aAb1: 0.12, kFl0: 0.06, kFl1: 0.06 });
POSES.bwUp = mkPose({ aFl0: -2.85, aAb0: 0.32, eFl0: -0.2, aFl1: -2.85, aAb1: 0.32, eFl1: -0.2, nX: -0.25, sX: -0.08 });
POSES.bwFist = mkPose({ aFl1: -1.3, aAb1: 0.32, eFl1: -2.3, aYw1: 0.2, kFl0: 0.25, kFl1: 0.3, bodyPitch: 0.12, nX: -0.1 });
POSES.bwHead = mkPose({ aFl0: -2.45, aAb0: 0.95, eFl0: -2.05, aFl1: -2.45, aAb1: 0.95, eFl1: -2.05, nX: 0.25, sX: 0.08 });
POSES.bwShrug = mkPose({ aFl0: -0.45, aAb0: 0.42, eFl0: -1.55, tw0: 1.0, aFl1: -0.45, aAb1: 0.42, eFl1: -1.55, tw1: 1.0, nZ: 0.18, nX: 0.15 });
POSES.bwClap = mkPose({ aFl0: -1.05, aYw0: 0.9, eFl0: -1.45, aFl1: -1.05, aYw1: 0.9, eFl1: -1.45, aAb0: 0.1, aAb1: 0.1 });
POSES.bwFive = mkPose({ aFl1: -2.55, aAb1: 0.2, aYw1: 0.3, eFl1: -0.35, aFl0: -0.2, nX: -0.15 });
POSES.bwTie = mkPose({ ground: 0, hipY: 0.5, bodyPitch: 0.5, sX: 0.45, nX: 0.45, lFl0: -1.6, kFl0: 1.9, lFl1: -1.3, kFl1: 1.4, aFl0: -1.0, eFl0: -0.3, aFl1: -1.1, eFl1: -0.25, aYw0: 0.2, aYw1: 0.2 });
// the delivery, a right-hander's four steps: the push-away, the ball down past the leg, the backswing at the top,
// the slide on the left foot into a deep lunge with the ball coming through low beside the sliding foot to the
// release (the arm straight down, the head up), the follow-through up past the head (keyframes in s)
const BW_DELIVER = [
  [0, POSES.bwStance],
  [0.4, mkPose({ bodyPitch: 0.15, sX: 0.06, nX: 0.1, lFl1: -0.45, kFl1: 0.25, lFl0: 0.25, kFl0: 0.3, aFl1: -1.0, eFl1: -0.45, aYw1: 0.15, aAb1: 0.1, aFl0: -0.9, eFl0: -0.5, aYw0: 0.35, aAb0: 0.15 })],
  [0.8, mkPose({ bodyPitch: 0.22, sX: 0.08, nX: 0.05, lFl0: -0.5, kFl0: 0.25, lFl1: 0.3, kFl1: 0.35, aFl1: 0.05, eFl1: -0.08, aYw1: 0.02, aAb1: 0.06, aFl0: -0.35, aAb0: 0.7, eFl0: -0.25 })],
  [1.2, mkPose({ bodyPitch: 0.38, sX: 0.15, nX: -0.05, lFl1: -0.55, kFl1: 0.4, lFl0: 0.35, kFl0: 0.3, aFl1: 1.25, eFl1: -0.05, aAb1: 0.1, aFl0: -0.55, aAb0: 1.0, eFl0: -0.2 })],
  [1.62, mkPose({ bodyPitch: 0.5, sX: 0.32, nX: -0.35, lFl0: -1.95, kFl0: 1.95, lFl1: 0.6, kFl1: 0.12, fFl1: 0.7, lYw1: -0.35, lAb1: -0.12, aFl1: -0.7, eFl1: -0.04, aAb1: 0.1, aFl0: -0.25, aAb0: 1.25, eFl0: -0.15 })],
  [1.9, mkPose({ bodyPitch: 0.45, sX: 0.28, nX: -0.3, lFl0: -1.9, kFl0: 1.9, lFl1: 0.65, kFl1: 0.12, fFl1: 0.7, lYw1: -0.35, lAb1: -0.12, aFl1: -2.6, eFl1: -0.5, aYw1: 0.15, aFl0: -0.15, aAb0: 1.2, eFl0: -0.15 })],
  [2.7, mkPose({ bodyPitch: 0.38, sX: 0.2, nX: -0.22, lFl0: -1.55, kFl0: 1.5, lFl1: 0.5, kFl1: 0.15, fFl1: 0.6, lYw1: -0.3, lAb1: -0.1, aFl1: -2.3, eFl1: -0.7, aYw1: 0.2, aFl0: -0.15, aAb0: 1.0, eFl0: -0.2 })],
];
const BW_RELEASE = 1.62, BW_DELIVER_T = 2.7;
const _bwPose = newPose();
function bwDeliverPose(t) {
  const K = BW_DELIVER; let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], u = smooth01((t - a[0]) / (b[0] - a[0]));
  return poseLerp(_bwPose, a[1], b[1], u);
}
// a left-hander's: the same, mirrored (the arms and legs swapped side for side, the turns the other way)
const BW_MIRROR_PAIRS = [['aFl0', 'aFl1'], ['aAb0', 'aAb1'], ['aYw0', 'aYw1'], ['eFl0', 'eFl1'], ['wr0', 'wr1'], ['tw0', 'tw1'], ['lFl0', 'lFl1'], ['lAb0', 'lAb1'], ['lYw0', 'lYw1'], ['kFl0', 'kFl1'], ['fFl0', 'fFl1']];
function bwMirror(d, s) {
  for (const k of POSE_KEYS) d[k] = s[k];
  for (const [a, b] of BW_MIRROR_PAIRS) { d[a] = s[b]; d[b] = s[a]; }
  for (const k of ['hipX', 'pY', 'pZ', 'bodyRoll', 'sY', 'sZ', 'nY', 'nZ']) d[k] = -s[k];
  return d;
}
const _bwPoseL = newPose(), BW_STANCE_L = bwMirror(newPose(), POSES.bwStance);
const bwSide = (pose, hand) => hand < 0 ? bwMirror(_bwPoseL, pose) : pose;
// how far along the approach at time t of the delivery: the speed builds over the steps, drops through the slide and
// is all but gone at the release, the ball then about at the foul line, the sliding toe stopping just short of it
const BW_VEL = [[0, 0], [0.4, 1.9], [0.8, 2.3], [1.2, 2.6], [1.42, 2.2], [1.62, 0.6], [1.8, 0]];
function bwVelDist(t) {
  let d = 0;
  for (let i = 0; i < BW_VEL.length - 1; i++) {
    const [t0, v0] = BW_VEL[i], [t1, v1] = BW_VEL[i + 1];
    if (t <= t0) break;
    const u = Math.min(t, t1) - t0;
    d += v0 * u + (v1 - v0) * u * u / (2 * (t1 - t0));
  }
  return d;
}
const BW_DSCALE = 3.68 / bwVelDist(BW_RELEASE);
function bwDeliverDist(t) { return bwVelDist(Math.max(0, t)) * BW_DSCALE; }
// ---------- the score ----------
const BowlScore = {
  // the ten frames from the pins down on each ball: what was thrown in each, its score once its bonus balls are in,
  // the running total
  frames(rolls) {
    const F = []; let i = 0, cum = 0, known = true;
    for (let f = 0; f < 10; f++) {
      let balls = [], score = null;
      if (i < rolls.length) {
        if (f < 9) {
          if (rolls[i] === 10) { balls = [10]; if (rolls[i + 1] !== undefined && rolls[i + 2] !== undefined) score = 10 + rolls[i + 1] + rolls[i + 2]; i += 1; }
          else if (rolls[i + 1] === undefined) { balls = [rolls[i]]; i += 1; }
          else { balls = [rolls[i], rolls[i + 1]]; if (rolls[i] + rolls[i + 1] === 10) { if (rolls[i + 2] !== undefined) score = 10 + rolls[i + 2]; } else score = rolls[i] + rolls[i + 1]; i += 2; }
        } else {
          balls = rolls.slice(i, i + 3); const done = balls.length === 3 || (balls.length === 2 && balls[0] + balls[1] < 10);
          if (done) score = balls.reduce((s, v) => s + v, 0); i += balls.length;
        }
      }
      if (score === null) known = false;
      if (known) cum += score;
      F.push({ balls, score, cum: known ? cum : null });
    }
    return F;
  },
  total(rolls) { const F = this.frames(rolls); let t = 0; for (const f of F) if (f.cum !== null) t = f.cum; return t; },
  // the next ball: which frame, which ball of it, and whether it's at a fresh rack
  next(rolls) {
    let i = 0, f = 0;
    while (f < 9) {
      if (i >= rolls.length) return { frame: f, ball: 1, fresh: true };
      if (rolls[i] === 10) { i += 1; f++; continue; }
      if (i + 1 >= rolls.length) return { frame: f, ball: 2, fresh: false };
      i += 2; f++;
    }
    const t = rolls.slice(i);
    if (t.length === 0) return { frame: 9, ball: 1, fresh: true };
    if (t.length === 1) return { frame: 9, ball: 2, fresh: t[0] === 10 };
    if (t.length === 2 && (t[0] === 10 || t[0] + t[1] === 10)) return { frame: 9, ball: 3, fresh: t[0] === 10 ? t[1] === 10 : true };
    return { done: true, frame: 10 };
  },
  // the marks to show in each frame's boxes: X, /, - for none, a number (a split's first ball 's7')
  marks(rolls, splits) {
    const M = []; let i = 0;
    const d = (v, sp) => v === 0 ? '-' : sp ? 's' + v : v;
    for (let f = 0; f < 10; f++) {
      if (i >= rolls.length) { M.push([]); continue; }
      if (f < 9) {
        if (rolls[i] === 10) { M.push([null, 'X']); i += 1; }
        else if (rolls[i + 1] === undefined) { M.push([d(rolls[i], splits[i])]); i += 1; }
        else { M.push([d(rolls[i], splits[i]), rolls[i] + rolls[i + 1] === 10 ? '/' : d(rolls[i + 1])]); i += 2; }
      } else {
        const t = rolls.slice(i, i + 3), m = [];
        if (t[0] !== undefined) m.push(t[0] === 10 ? 'X' : d(t[0], splits[i]));
        if (t[1] !== undefined) m.push(t[0] === 10 ? (t[1] === 10 ? 'X' : d(t[1], splits[i + 1])) : t[0] + t[1] === 10 ? '/' : d(t[1]));
        if (t[2] !== undefined) m.push((t[0] === 10 && t[1] === 10) || (t[0] !== 10 && t[0] + t[1] === 10) ? (t[2] === 10 ? 'X' : d(t[2], splits[i + 2])) : t[1] + t[2] === 10 ? '/' : d(t[2]));
        M.push(m); i += t.length;
      }
    }
    return M;
  },
  // a split: the head pin down and what's left in two or more groups that don't touch
  split(up) {
    if (up[0]) return false;
    const st = []; up.forEach((u, k) => { if (u) st.push(k); });
    if (st.length < 2) return false;
    const seen = new Set([st[0]]), q = [st[0]];
    while (q.length) { const a = q.pop(); for (const b of st) if (!seen.has(b) && Math.hypot(PIN_SPOTS[a][0] - PIN_SPOTS[b][0], PIN_SPOTS[a][1] - PIN_SPOTS[b][1]) < 0.32) { seen.add(b); q.push(b); } }
    return seen.size < st.length;
  },
};
// ---------- aiming: where a ball goes (no pins), and the line to send it on to get somewhere ----------
const BowlAim = {
  // x across the lane when the ball gets to z, for a release at (x0, z0) at speed v heading dir with this spin
  path(x0, z0, v, dir, st, zT, info) {
    const R = BWP.ballR, m = BWP.ballM, I = BWP.ballK * m * R * R, h = 1 / 240;
    const s = BowlPhys.spin(st.rev, st.rot, st.tilt || 0, st.hand || 1, dir);
    let x = x0, z = z0, vx = Math.sin(dir) * v, vz = Math.cos(dir) * v, wx = s.wx, wz = s.wz;
    for (let n = 0; n < 2400 && z < zT; n++) {
      const ux = vx + R * wz, uz = vz - R * wx, u = Math.hypot(ux, uz);
      if (u > 1e-5) {
        const J = Math.min(u / (1 / m + R * R / I), BowlPhys.mu(x, z) * m * BWP.g * h), fx = -ux / u * J, fz = -uz / u * J;
        vx += fx / m; vz += fz / m; wz += R * fx / I; wx += -R * fz / I;
      }
      x += vx * h; z += vz * h;
      if (info && Math.abs(x) > info.max) info.max = Math.abs(x);
      if (Math.abs(x) > BWP.half) return x;
    }
    return x;
  },
  solve(x0, z0, v, st, xT, zT) {
    let lo = -0.09, hi = 0.09;
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2, x = this.path(x0, z0, v, m, st, zT); if (x > xT) hi = m; else lo = m; }
    return (lo + hi) / 2;
  },
};
const BW_HOOKS = [{ name: 'Straight', rev: 20, rot: 0.06 }, { name: 'Some hook', rev: 27, rot: 0.42 }, { name: 'Big hook', rev: 33, rot: 0.72 }];
// (where over the arrows each hook wants aiming from the usual stance, so a medium ball finds the pocket: a change of hook
// moves your aim by the difference)
const BW_LINE = [0.27, 0.34, 0.46];
// (how far off line an NPC's ball goes, in degrees, by their average: a wide spread for the occasional bowler)
const BW_SD = [0.92, 0.0062];

const Bowling = {
  lanes: [], groups: [], session: null, staff: [], extras: [], balls: [], near: false, tick: 0, prevPx: 0, prevPz: 0, said: -100,
  center: { x: 610, z: 673 },
  svc(h = Time.hour) { return h < 5 ? h + 24 : h; },
  isOpen(h = Time.hour) { const s = this.svc(h); return s >= BW.open && s < BW.close; },
  cosmic(h = Time.hour) { return this.isOpen(h) && this.svc(h) >= BW.cosmic; },
  price() { return this.svc() >= 17 ? BOWL_PRICE.gameEve : BOWL_PRICE.game; },
  inside(x = Player.x, z = Player.z) { return inBowl(x, z); },
  lw(i, x, z) { return [bwLaneX(i) + x, BW.foul - z]; },
  init() {
    if (!BW.lanes.length) return;
    this.lanes = BW.lanes.map(l => ({ i: l.i, P: BowlPhys.lane(), st: 'ready', t: 0, sweep: { z: 17.35, y: 0.98 }, table: { y: 1.05 }, hang: null, cyc: null, ball: null, owner: null, G: null, push: [], idleT: 0 }));
  },
  stats() { return Save.d.bowl || (Save.d.bowl = { games: 0, best: 0, strikes: 0, spares: 0, wins: 0, total: 0 }); },
  blips() { return BW.lanes.length ? [{ x: BW.places.front.x, z: BW.places.front.z + 3, glyph: 'B', color: '#2af0e0', small: true, name: 'Orbit Bowl', desc: `Bowling, twelve lanes, open nine in the morning till two at night. Cosmic bowling from nine.` }] : []; },
  // ---------- every frame ----------
  update(dt) {
    if (!this.lanes.length) { if (BW.lanes.length) this.init(); if (!this.lanes.length) return; }
    const P = Player, cp = camera.position;
    const near = Math.hypot(P.x - this.center.x, P.z - this.center.z) < 75 || Math.hypot(cp.x - this.center.x, cp.z - this.center.z) < 60;
    const open = this.isOpen();
    if (near !== this.near) { this.near = near; if (!near) this.dropAll(); }
    this.lighting(dt);
    BowlSound.update(dt, near && open);
    this.tick -= dt;
    if (this.tick <= 0) { this.tick = 0.3; this.staffUp(near && open); this.groupsUp(near && open && !Game.over); this.extrasUp(near && open); }
    if (near) {
      for (const L of this.lanes) this.laneStep(L, dt);
      for (const G of this.groups) this.groupStep(G, dt);
      this.staffAct(dt);
    }
    if (this.session) this.sessionStep(dt);
    this.carry(dt);
    this.watchPlayer();
    // what's drawn: the pins, the balls, the sweeps and the tables, the monitors
    if (near && typeof BowlGfx !== 'undefined' && BowlGfx.built) this.draw();
    this.prevPx = P.x; this.prevPz = P.z;
  },
  // the light in the room (when you're in it): the lights up, or down with the black lights on; the sky shut out
  lighting(dt) {
    const cp = camera.position, inB = inBowl(cp.x, cp.z) && cp.y < BW.FY + BW.ceil;
    this.camIn = damp(this.camIn || 0, inB ? 1 : 0, 8, dt);
    if (this.camIn < 0.002) return;
    const C = World.cine || (World.cine = { k: 0, col: new THREE.Color(), gnd: new THREE.Color(), i: 0, dir: new THREE.Vector3(), ibl: 0.92 });
    const U = BowlArt.U, r = U.uRoom.value, uv = U.uUV.value;
    C.k = this.camIn;
    C.col.setRGB(lerp(0.42, 1.0, r), lerp(0.26, 0.93, r), lerp(0.9, 0.84, r));
    C.gnd.setRGB(lerp(0.18, 0.4, r), lerp(0.08, 0.3, r), lerp(0.32, 0.24, r));
    C.i = 0.08 + 1.05 * r + 0.32 * uv;
    C.dir.set(0, 1, 0);
    C.ibl = 0.88;
  },
  // ---------- the lanes: the ball, the count, the pinsetter's cycle ----------
  laneStep(L, dt) {
    L.t += dt;
    if (L.st === 'roll') {
      BowlPhys.step(L.P, dt);
      BowlSound.events(L);
      const B = L.P.ball;
      if (L.ball) {
        if (B.st === 'gone' || (B.st === 'pit' && B.pitT > 1.0)) { if (!L.ball.inPit) { L.ball.inPit = true; L.ball.show = false; this.toReturn(L.ball, L); } }
        else this.ballFromLane(L.ball, L);
      }
      const sinceHit = L.P.hitT >= 0 ? L.P.t - L.P.hitT : -1;
      const ballDone = B.st === 'gone' || B.st === 'pit';
      if ((ballDone && BowlPhys.settled(L.P)) || sinceHit > 4.2 || L.P.t > 14 || (ballDone && L.P.t - (L.pitAt || (L.pitAt = L.P.t)) > 4.5)) this.count(L);
    } else if (L.st === 'cycle') this.cycleStep(L, dt);
  },
  // a ball let go onto lane i: x, y, z where it leaves the hand (lane coordinates), speed, heading, spin
  release(L, ball, o) {
    const s = BowlPhys.spin(o.rev, o.rot, o.tilt || 0, o.hand || 1, o.dir);
    BowlPhys.release(L.P, { x: o.x, y: o.y, z: o.z, vx: Math.sin(o.dir) * o.v, vy: -0.4, vz: Math.cos(o.dir) * o.v, wx: s.wx, wy: s.wy, wz: s.wz });
    L.st = 'roll'; L.t = 0; L.pitAt = 0; L.ball = ball; ball.inPit = false; ball.where = 'lane'; ball.show = true;
    L.before = BowlPhys.count(L.P);
    BowlSound.roll(L, true);
  },
  ballFromLane(b, L) {
    const B = L.P.ball, [x, z] = this.lw(L.i, B.x, B.z);
    b.x = x; b.y = BW.FY + B.y; b.z = z; b.qx = -B.qx; b.qy = -B.qy; b.qz = B.qz; b.qw = B.qw;
  },
  count(L) {
    BowlSound.roll(L, false);
    if (L.ball && !L.ball.inPit) { L.ball.inPit = true; L.ball.show = false; this.toReturn(L.ball, L); }
    const up = BowlPhys.up(L.P), n = up.filter(Boolean).length, down = (L.before === undefined ? 10 : L.before) - n;
    L.lastUp = up;
    const keep = L.G ? this.counted(L.G, L, Math.max(0, down), up) : false;
    this.startCycle(L, keep ? up : null);
  },
  // the cycle: keep = which pins to lift and set back where they stood (null: sweep it all, a fresh rack)
  startCycle(L, keep) {
    L.st = 'cycle'; L.t = 0;
    const P = L.P.pins;
    L.cyc = { keep: keep ? P.map((p, k) => keep[k] ? [p.x - p.R[1] * BWP.comY, p.z - p.R[7] * BWP.comY, 0] : null) : null };
    L.hang = null;
  },
  cycleStep(L, dt) {
    const t = L.t, C = L.cyc, S = L.sweep, T = L.table, P = L.P.pins;
    // the sweep down to guard the deck
    if (t < 0.6) S.y = lerp(0.98, 0.02, smooth01(t / 0.6));
    // the table down to the standing pins, up again with them
    if (C.keep) {
      if (t >= 0.6 && t < 1.4) T.y = lerp(1.05, 0.4, smooth01((t - 0.6) / 0.8));
      else if (t >= 1.4 && t < 2.2) { if (!L.hang) { L.hang = C.keep; } T.y = lerp(0.4, 1.05, smooth01((t - 1.4) / 0.8)); }
    }
    // the sweep back over the deck into the pit, pushing the deadwood before it, and forward again
    if (t >= 2.2 && t < 3.4) {
      S.z = lerp(17.35, 19.7, smooth01((t - 2.2) / 1.2));
      for (let k = 0; k < 10; k++) {
        const p = P[k]; if (p.out || (L.hang && L.hang[k])) continue;
        if (p.z < S.z + 0.12) { p.z = S.z + 0.12; p.sleep = true; }
        if (p.z > BWP.pit + 0.1) { p.out = true; p.y = Math.min(p.y, -0.24); }
      }
    } else if (t >= 3.4 && t < 4.2) S.z = lerp(19.7, 17.35, smooth01((t - 3.4) / 0.8));
    // the table down with the pins to set (the ones it lifted, or a new ten), and up again
    if (t >= 4.2 && t < 5.0) { if (!L.hang) L.hang = PIN_SPOTS.map(s => [s[0], s[1], 0]); for (const p of P) if (!p.out) p.out = true; T.y = lerp(1.05, 0.4, smooth01((t - 4.2) / 0.8)); }
    else if (t >= 5.0 && !C.set) { C.set = true; BowlPhys.rack(L.P, L.hang); L.hang = null; T.y = 0.4; }
    if (t >= 5.0 && t < 5.8) T.y = lerp(0.4, 1.05, smooth01((t - 5.0) / 0.8));
    if (t >= 5.8 && t < 6.4) S.y = lerp(0.02, 0.98, smooth01((t - 5.8) / 0.6));
    if (t >= 6.4) { S.y = 0.98; S.z = 17.35; T.y = 1.05; L.st = 'ready'; L.t = 0; L.cyc = null; }
    if (t > 0.05 && t < 6.3 && Math.floor((t - dt) * 2) !== Math.floor(t * 2)) BowlSound.machine(L);
  },
  // the machine's cycle done at once: the pins left standing set back where they stood (or a new ten), the sweep up
  skipCycle(L) {
    if (L.st !== 'cycle') return;
    const C = L.cyc;
    if (C && !C.set) { C.set = true; BowlPhys.rack(L.P, C.keep || null); }
    L.hang = null; L.sweep.y = 0.98; L.sweep.z = 17.35; L.table.y = 1.05; L.st = 'ready'; L.t = 0; L.cyc = null;
  },
  // a fresh rack straight away (a new game on the lane)
  fresh(L) { BowlPhys.rack(L.P); L.st = 'ready'; L.t = 0; L.cyc = null; L.hang = null; L.sweep.y = 0.98; L.sweep.z = 17.35; L.table.y = 1.05; },
  // ---------- the balls: on the racks (drawn by 04w), in play, coming back up the return, in someone's hands ----------
  newBall(lb, owner) {
    const col = BW_BALL_COLS[lb] || BW_BALL_COLS[12];
    const b = { lb, c1: col[0], c2: col[1], seed: Math.random(), owner, where: 'hand', show: true, x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, slot: -1, pair: -1 };
    this.balls.push(b); return b;
  },
  dropBall(b) { if (!b) return; const i = this.balls.indexOf(b); if (i >= 0) this.balls.splice(i, 1); },
  // up the return under the approach to its pair's rack, a few seconds later
  toReturn(b, L) {
    const pr = BW.pairs[L.i >> 1];
    b.where = 'coming'; b.pair = pr.k;
    Game.later(4.2 + Math.random() * 1.2, () => {
      if (!this.balls.includes(b) || b.where !== 'coming') return;
      const used = new Set(this.balls.filter(q => q !== b && q.where === 'return' && q.pair === pr.k).map(q => q.slot));
      let s = 0; while (used.has(s) && s < 5) s++;
      b.where = 'return'; b.slot = s; b.show = true; b.t0 = Game.time || 0;
      BowlSound.retClunk(pr);
    });
  },
  // where a ball on a return sits (it rolls out of the hood to its slot)
  retPos(b) {
    const pr = BW.pairs[b.pair], R = BW.ret, zEnd = R.z2 - 0.13 - b.slot * 0.23, k = clamp(((Game.time || 0) - (b.t0 || 0)) / 0.9, 0, 1);
    const z = lerp(R.z1 - 0.05, zEnd, 1 - (1 - k) * (1 - k)), y = BW.FY + 0.7 + (k < 0.15 ? (0.15 - k) * 0.5 : 0);
    return [pr.x, y, z, k];
  },
  // ---------- the people who bowl: groups on the lanes ----------
  // how many lanes are in use: quiet in the morning, busy at night and at the weekend
  wanted() {
    const s = this.svc(), d = ((Save.d.day || 0) % 7 + 7) % 7, wk = d >= 4 ? 0.15 : 0;
    const f = s < 12 ? 0.18 : s < 17 ? 0.32 : s < 21 ? 0.58 : 0.72;
    return clamp(Math.round((f + wk) * (BW.n - 1)), 1, BW.n - 1);
  },
  groupsUp(want) {
    // (whoever's been scared off or hurt is let go; the groups lose them)
    for (const G of this.groups) for (const B of G.bowlers) if (B.ped && (B.ped.removed || B.ped.dead || (B.ped.state !== 'ems' && B.ped.state !== 'sit'))) { this.letGo(B); G.broken = true; }
    for (const G of [...this.groups]) { if (G.broken && !G.player) this.endGroup(G, true); else if (G.broken && G.player) { G.bowlers = G.bowlers.filter(B => B.player || B.ped); G.broken = false; if (G.player.oppB && !G.player.oppB.ped) G.player.oppB = null; } }
    if (!want) { for (const G of [...this.groups]) if (!G.player) this.endGroup(G, true); return; }
    const npc = this.groups.filter(G => !G.player).length, n = this.wanted();
    if (npc >= n || Peds.list.length > 175) return;
    // a lane nobody's on (and not yours)
    const free = this.lanes.filter(L => !L.G && (L.st === 'ready' || L.st === 'cycle') && !(this.session && this.session.L === L));
    if (!free.length) return;
    const L = free[Math.floor(Math.random() * free.length)];
    this.makeGroup(L, randi(2, 3), true);
  },
  // a bowler: a name, a look, how good (an average), how they throw
  bowler(fem, avg) {
    avg = avg || clamp(Math.round(145 + bwGauss() * 32), 85, 225);
    const hand = Math.random() < 0.88 ? 1 : -1, hook = avg > 175 ? 2 : avg > 125 ? (Math.random() < 0.7 ? 1 : 2) : (Math.random() < 0.6 ? 0 : 1);
    const st = BW_HOOKS[hook];
    const lb = fem ? clamp(randi(9, 13), 8, 16) : clamp(randi(12, 16), 8, 16);
    return {
      name: pick(BOWL_FIRST[fem ? 'f' : 'm']), fem, avg, rolls: [], splits: [], ped: null, player: false, lb,
      style: { hand, rev: st.rev * (0.85 + Math.random() * 0.3), rot: st.rot * (0.8 + Math.random() * 0.4), tilt: 0.1, v: 7.4 + (avg - 100) / 120 + Math.random() * 0.8 },
      stance: hand * (0.04 + Math.random() * 0.13 - hook * 0.1), sd: Math.max(0.12, BW_SD[0] - (avg - 85) * BW_SD[1]),
    };
  },
  makeGroup(L, n, prefill) {
    const G = { L, bowlers: [], cur: 0, player: null, games: 0, done: false, pr: BW.pairs[L.i >> 1], start: Game.time || 0 };
    for (let k = 0; k < n; k++) G.bowlers.push(this.bowler(Math.random() < 0.45));
    L.G = G; this.groups.push(G);
    // (a game already under way when you come in: the frames so far bowled)
    if (prefill) { const fr = randi(0, 8); for (const B of G.bowlers) this.fakeFrames(B, fr); G.cur = 0; }
    this.fresh(L);
    G.bowlers.forEach((B, k) => this.seatBowler(G, B, k));
    return G;
  },
  // frames bowled before you got here: by the odds for an average like theirs
  fakeFrames(B, n) {
    const ps = clamp((B.avg - 95) * 0.0042, 0.02, 0.6), psp = clamp(0.28 + (B.avg - 100) * 0.0042, 0.18, 0.88);
    for (let f = 0; f < n; f++) {
      if (Math.random() < ps) { B.rolls.push(10); B.splits.push(false); continue; }
      const a = clamp(Math.round(8 - Math.abs(bwGauss()) * (B.avg > 160 ? 1.2 : 2.2)), 0, 9);
      B.rolls.push(a); B.splits.push(Math.random() < 0.08);
      B.rolls.push(Math.random() < psp ? 10 - a : Math.max(0, Math.round((10 - a) * Math.random() * 0.8))); B.splits.push(false);
    }
  },
  seatBowler(G, B, k) {
    if (B.player) return;
    const seat = G.pr.seats[(G.L.i & 1 ? 3 : 0) + (k % 3)];
    B.seat = seat;
    const look = fillLook({ fem: B.fem, wealth: randi(0, 2) }); look.carry = null; look.phone = false; look.backpack = false;
    const p = Peds.spawnAt(seat.x, seat.z, { h: Math.PI, look, state: 'sit', tag: 'bowl', noMind: true });
    if (!p) return;
    this.sitPed(p, seat);
    p.bw = true; p.noSep = true; p.curious = false; p.keepOver = true;
    B.ped = p;
    B.ball = this.newBall(B.lb, B); B.ball.where = 'coming'; B.ball.pair = G.pr.k; B.ball.show = false;
    // (their ball's on the return already)
    const used = new Set(this.balls.filter(q => q.where === 'return' && q.pair === G.pr.k).map(q => q.slot)); let s = 0; while (used.has(s) && s < 5) s++;
    B.ball.where = 'return'; B.ball.slot = s; B.ball.t0 = -10; B.ball.show = true;
  },
  sitPed(p, seat) {
    p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: seat.x, z: seat.z, h: seat.h }; p.anim.benchW = 1; p.timer = 1e9;
    p.x = seat.x; p.z = seat.z; p.h = p.wantH = seat.h; p.sitY = BW.FY; p.y = BW.FY; p.job = null;
  },
  letGo(B) {
    const p = B.ped; B.ped = null; if (!p || p.removed) return;
    p.job = null; p.tag = null; p.bw = false; p.noSep = false; p.bench = null; p.anim.benchW = 0; p.keepOver = false; p.anim.over = null; p.anim.overW = 0;
  },
  endGroup(G, now) {
    for (const B of G.bowlers) {
      if (B.ball) { this.dropBall(B.ball); B.ball = null; }
      const p = B.ped; if (!p) continue;
      if (now || Math.hypot(Player.x - this.center.x, Player.z - this.center.z) > 70) { if (!p.removed) p.remove(); B.ped = null; continue; }
      // out through the doors and off into the city
      p.state = 'ems'; p.bench = null; p.anim.benchW = 0; p.anim.over = null; p.anim.overW = 0;
      const gx = BW.gaps.reduce((b, g) => Math.abs(g - p.x) < Math.abs(b - p.x) ? g : b, BW.gaps[0]);
      p.job = { bowl: true, kind: 'leave', path: [{ x: p.x, z: 681.8 }, { x: gx, z: 681.8 }, { x: gx, z: 685.2 }, { x: 609.2 + rand(-1, 1), z: 692.6 }, { x: 609.2 + rand(-1, 1), z: 697 }, { x: 600 + rand(-6, 6), z: 703.4, end: true }] };
    }
    G.done = true;
    const i = this.groups.indexOf(G); if (i >= 0) this.groups.splice(i, 1);
    if (G.L.G === G) G.L.G = null;
  },
  dropAll() {
    for (const G of [...this.groups]) { if (G.player) continue; this.endGroup(G, true); }
    for (const s of this.staff) if (!s.p.removed) s.p.remove(); this.staff = [];
    for (const e of this.extras) if (!e.p.removed) e.p.remove(); this.extras = [];
    this.balls = this.balls.filter(b => b.owner && b.owner.player);
  },
  // ---------- a group's turns ----------
  turnOf(G) {
    const n = G.bowlers.length;
    for (let k = 0; k < n; k++) { const B = G.bowlers[(G.cur + k) % n]; if (!BowlScore.next(B.rolls).done) { G.cur = (G.cur + k) % n; return B; } }
    return null;
  },
  groupStep(G, dt) {
    const L = G.L, B = this.turnOf(G);
    if (!B) {
      // (the game's over: another one, or home)
      if (G.player) { this.gameOver(G); return; }
      if (!G.overT) G.overT = Game.time || 0;
      if ((Game.time || 0) - G.overT > 6) { if (Math.random() < 0.4 && G.games < 2) { G.games++; G.overT = 0; for (const b of G.bowlers) { b.rolls = []; b.splits = []; } G.cur = 0; } else this.endGroup(G, false); }
      return;
    }
    if (B.player) return;   // (yours: the session runs it)
    const p = B.ped;
    if (!p || p.removed) return;
    // their go: up, the ball, the approach
    if (p.state === 'sit' && !B.going) {
      if (L.st === 'roll' || L.owner) return;
      B.going = true; L.owner = B;
      p.state = 'ems'; p.bench = null; p.anim.benchW = 0; p.z = Math.min(p.z, BW.settee.z0 - 0.25);
      p.job = { bowl: true, kind: 'bowler', ph: 'toBall', B, G, t: 0 };
    }
  },
  // a ball counted on a group's lane: the score, what the pinsetter does next (true: keep the standing pins)
  counted(G, L, down, up) {
    const B = L.owner; L.owner = null;
    if (!B) return false;
    const nx = BowlScore.next(B.rolls);
    const fresh = nx.fresh, sp = fresh && BowlScore.split(up) && down < 10;
    B.rolls.push(down); B.splits.push(sp);
    const after = BowlScore.next(B.rolls), same = !after.done && after.frame === nx.frame;
    // what it was: for the monitor, the bowler and their friends
    let what = down === 10 && fresh ? 'strike' : !fresh && up.every(u => !u) ? 'spare' : sp ? 'split' : down === 0 && fresh ? 'gutter' : 'miss';
    const run = this.strikeRun(B);
    if (what === 'gutter' && !L.P.ball.wentGutter) what = 'miss';
    L.flash = what === 'strike' ? (run >= 3 ? 'TURKEY!' : 'STRIKE!') : what === 'spare' ? 'SPARE!' : what === 'split' ? 'SPLIT' : what === 'gutter' ? 'GUTTER' : null;
    L.flashT = Game.time || 0;
    if (B.player) Bowling.playerCounted(B, what, down, sp);
    else this.react(G, B, what);
    if (!same) { G.cur = (G.bowlers.indexOf(B) + 1) % G.bowlers.length; B.going = false; }
    return same && !after.fresh;
  },
  strikeRun(B) { let n = 0; for (let i = B.rolls.length - 1; i >= 0; i--) { if (B.rolls[i] === 10) n++; else break; } return n; },
  react(G, B, what) {
    const p = B.ped; if (!p || p.removed) return;
    const J = p.job; if (J && J.bowl) { J.react = what; J.reactT = 0; }
    if (Math.random() < 0.8) Game.later(0.4, () => { if (!p.removed) Brain.bark(p, pick(BOWL_TALK[what === 'strike' ? 'strike' : what]), 2.2); });
    // the others on the settee
    if (what === 'strike' || what === 'spare') for (const o of G.bowlers) if (o !== B && o.ped && !o.ped.removed && o.ped.state === 'sit' && Math.random() < 0.5) { const q = o.ped; Game.later(0.6 + Math.random(), () => { if (!q.removed) { Brain.bark(q, pick(BOWL_TALK.cheer), 1.8); q.anim.wave = 0.9; q.waveT = 1.2; } }); }
  },
  // ---------- the people, from Emergency.ai (state 'ems') ----------
  crew(p, J, dt) {
    J.t = (J.t || 0) + dt;
    const a = p.anim;
    if (J.kind === 'leave' || J.kind === 'walk') {
      const q = J.path && J.path[0];
      if (!q) { this.freePed(p); return; }
      if (Emergency.walkTo(p, q.x, q.z, 1.2, dt)) { J.path.shift(); if (q.end) this.freePed(p); }
      return;
    }
    if (J.kind === 'staff' || J.kind === 'arcade' || J.kind === 'stand') {
      p.timer = 1e9;
      if (J.at && Emergency.walkTo(p, J.at.x, J.at.z, 1.1, dt) === false && d2(p.x, p.z, J.at.x, J.at.z) > 0.04) return;
      p.wantH = J.at ? J.at.h : p.wantH;
      if (J.kind === 'arcade') { a.over = POSES.bwArcade; a.overW = 1; p.keepOver = true; a.gest = 0; }
      if (J.serve > 0) { J.serve -= dt; a.reach = Math.max(0, Math.sin((1.6 - J.serve) * 2.4)) * 0.8; if (J.serve <= 0) a.reach = 0; }
      return;
    }
    if (J.kind !== 'bowler') return;
    const B = J.B, G = J.G, L = G.L, i = L.i, pr = G.pr, side = (i & 1) ? 1 : -1;
    // the ball in their hands follows the right hand
    const hold = J.ph === 'carry' || J.ph === 'toStance' || J.ph === 'stance' || (J.ph === 'deliver' && J.t < BW_RELEASE);
    const lefty = B.style && B.style.hand < 0;
    if (B.ball) { if (hold) { B.ball.where = 'hand'; B.ball.show = true; this.ballInHand(B.ball, p, lefty && (J.ph === 'stance' || J.ph === 'deliver')); } }
    const stanceZ = BW.foul + 4.1, [sx] = this.lw(i, B.stance, 0);
    if (J.ph === 'toBall') {
      // to the return, beside the rack on their lane's side
      const tx = pr.x + side * 0.55, tz = 680.35;
      if (!J.via) { J.via = true; J.path = [{ x: tx, z: 681.6 }, { x: tx, z: tz }]; }
      const q = J.path[0];
      if (q && Emergency.walkTo(p, q.x, q.z, 1.25, dt)) J.path.shift();
      if (!J.path.length) {
        p.wantH = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        // (the ball's on its way back still: wait for it)
        if (B.ball && B.ball.where === 'return') { J.ph = 'pick'; J.t = 0; }
        else if (J.t > 14) { if (!B.ball) B.ball = this.newBall(B.lb, B); B.ball.where = 'return'; B.ball.pair = pr.k; B.ball.slot = 4; B.ball.t0 = -10; }
      }
      return;
    }
    if (J.ph === 'pick') { a.reach = Math.sin(clamp(J.t / 0.9, 0, 1) * Math.PI) * 0.9; a.reachArm = 1; if (J.t > 0.55 && B.ball.where === 'return') { B.ball.where = 'hand'; } if (J.t > 0.9) { a.reach = 0; J.ph = 'toStance'; J.t = 0; } return; }
    if (J.ph === 'toStance') {
      a.bagW = 1;
      if (Emergency.walkTo(p, sx, stanceZ, 1.15, dt)) { J.ph = 'stance'; J.t = 0; a.bagW = 0; }
      return;
    }
    if (J.ph === 'stance') {
      p.x = damp(p.x, sx, 6, dt); p.z = damp(p.z, stanceZ, 6, dt); p.wantH = Math.PI;
      a.over = lefty ? BW_STANCE_L : POSES.bwStance; a.overW = 1;
      // (the lane ready, a moment's concentration)
      if (L.st === 'ready' && J.t > 1.2 + (J.wait || (J.wait = Math.random() * 1.5))) { J.ph = 'deliver'; J.t = 0; J.x0 = sx; J.z0 = stanceZ; J.thrown = false; }
      return;
    }
    if (J.ph === 'deliver') {
      const t = J.t, dz = bwDeliverDist(t);
      p.x = J.x0; p.z = J.z0 - dz; p.h = p.wantH = Math.PI;
      a.over = bwSide(bwDeliverPose(Math.min(t, BW_DELIVER_T)), B.style.hand); a.overW = 1;
      if (!J.thrown && t >= BW_RELEASE) { J.thrown = true; this.npcThrow(B, L, p); }
      if (t >= BW_DELIVER_T) { J.ph = 'watch'; J.t = 0; }
      return;
    }
    if (J.ph === 'watch') {
      a.over = J.react ? { strike: POSES.bwUp, spare: POSES.bwFist, split: POSES.bwHead, gutter: POSES.bwShrug, miss: POSES.bwShrug }[J.react] : bwSide(bwDeliverPose(BW_DELIVER_T), B.style.hand);
      a.overW = J.react ? Math.min(1, (J.reactT = (J.reactT || 0) + dt) * 3) * (J.reactT < 2 ? 1 : Math.max(0, 1 - (J.reactT - 2) * 2)) : 1;
      if ((J.react && J.reactT > 2.5) || (!J.react && J.t > 12)) {
        a.over = null; a.overW = 0; J.react = null;
        // another ball this frame, or back to sit down
        if (L.owner === B || this.turnOf(G) === B) { J.ph = 'toBall'; J.via = false; J.t = 0; L.owner = B; }
        else { J.ph = 'toSeat'; J.t = 0; J.path = [{ x: B.seat.x, z: 681.7 }, { x: B.seat.x, z: BW.settee.z0 - 0.2 }]; }
      }
      return;
    }
    if (J.ph === 'toSeat') {
      const q = J.path[0];
      if (q && Emergency.walkTo(p, q.x, q.z, 1.2, dt)) J.path.shift();
      if (!J.path.length) { this.sitPed(p, B.seat); B.going = false; }
      return;
    }
  },
  freePed(p) {
    p.job = null; p.tag = null; p.bw = false; p.noSep = false; p.keepOver = false; p.anim.over = null; p.anim.overW = 0;
    p.state = 'walk';
    if (p.attachToRing) p.attachToRing(); else p.remove();
  },
  // the ball in a hand: beyond the wrist, in line with the forearm
  ballInHand(b, p, left) {
    const J = p.rig && p.rig.pts; if (!J) return;
    const W = left ? J_WRL : J_WRR, E = left ? J_ELL : J_ELR;
    const wx = J[W * 3], wy = J[W * 3 + 1], wz = J[W * 3 + 2], ex = J[E * 3], ey = J[E * 3 + 1], ez = J[E * 3 + 2];
    const dx = wx - ex, dy = wy - ey, dz = wz - ez, l = Math.hypot(dx, dy, dz) || 1;
    b.x = wx + dx / l * 0.1; b.y = wy + dy / l * 0.1; b.z = wz + dz / l * 0.1;
  },
  // an NPC's ball: at the pocket for a full rack, at the pins left for a spare (straighter), off by as much as their
  // average says
  npcThrow(B, L, p) {
    const st = B.style, b = B.ball, [lx, lz] = [b.x - bwLaneX(L.i), BW.foul - b.z];
    const P = L.P.pins, nx = BowlScore.next(B.rolls), fresh = nx.fresh;
    let xT = 0.066 * st.hand, zT = BWP.head, sty = st, v = st.v;
    if (!fresh) {
      // (the spare: at the front-most pin left, or between the front two)
      const up = P.map((q, k) => BowlPhys.standing(q) ? k : -1).filter(k => k >= 0).sort((a, c) => P[a].z - P[c].z);
      if (up.length) { const f = P[up[0]]; xT = f.x; zT = f.z; if (up.length > 1 && Math.abs(P[up[1]].z - f.z) < 0.05) xT = (f.x + P[up[1]].x) / 2; xT += (xT > 0 ? -0.03 : 0.03) * (up.length > 1 ? 1 : 0); }
      // (a pin out by the gutter: aimed a little inside it, the ball's edge enough to take it)
      if (Math.abs(xT) > 0.3) xT -= Math.sign(xT) * 0.06;
      sty = { hand: st.hand, rev: st.rev * 0.7, rot: st.rot * 0.4, tilt: 0.1 };
    }
    const x0 = clamp(lx, -0.42, 0.42), z0 = Math.max(-0.4, lz);
    let line = fresh ? B.line : null;
    if (!line) {
      // (a line that keeps off the edge: if the one for their hook runs out along the gutter, they hook it less)
      let s2 = sty, dir = 0;
      for (let k = 0; k < 4; k++) {
        dir = BowlAim.solve(x0, z0, v, s2, xT, zT);
        const inf = { max: 0 }; BowlAim.path(x0, z0, v, dir, s2, zT, inf);
        if (inf.max < BWP.half - 0.11) break;
        s2 = Object.assign({}, s2, { rot: s2.rot * 0.65 });
      }
      line = { dir, rot: s2.rot };
      if (fresh) B.line = line;
    }
    // (how far off they are: the line, the pace, the turn, more for the weaker bowlers)
    const dir = line.dir + bwGauss() * B.sd * Math.PI / 180, sv = 0.12 + clamp(200 - B.avg, 0, 120) * 0.004;
    this.release(L, b, { x: x0, y: Math.max(0.12, b.y - BW.FY), z: z0, v: v + bwGauss() * sv, dir, rev: sty.rev, rot: line.rot + bwGauss() * 0.04, tilt: sty.tilt, hand: st.hand });
    L.owner = B;
    void p;
  },
  // ---------- the staff, the bar, the arcade ----------
  staffUp(want) {
    if (!want) { if (this.staff.length) { for (const s of this.staff) if (!s.p.removed) s.p.remove(); this.staff = []; } return; }
    this.staff = this.staff.filter(s => !s.p.removed && !s.p.dead);
    const L = BW.places, put = (role, at, look) => {
      if (this.staff.find(s => s.role === role)) return;
      const p = Peds.spawnAt(at.x, at.z, { h: at.h, look, state: 'ems', tag: 'bowl', noMind: true }); if (!p) return;
      p.job = { bowl: true, kind: 'staff', at, role }; p.timer = 1e9; p.noSep = true; p.curious = false;
      this.staff.push({ p, role, at });
    };
    const shirt = { shirt: '#16a59c', pants: '#1a1c22', collar: true, topKind: 1, jacket: false, shorts: false, skirt: null, dress: false, hat: false, carry: null, phone: false, backpack: false };
    put('clerk', L.clerk, fillLook(Object.assign({ wealth: 1 }, shirt)));
    put('bartender', L.barman, fillLook(Object.assign({ wealth: 1 }, shirt, { shirt: '#1a1a20', vest: true })));
  },
  serve(role) { const s = this.staff.find(q => q.role === role); if (s && s.p.job) { s.p.job.serve = 1.6; if (Math.random() < 0.6) Brain.bark(s.p, pick(BOWL_TALK.desk), 2.2); } return s; },
  staffAct(dt) { void dt; },
  // people at the bar (on the stools), at the arcade (kids in the day, teens at night), round the high tables
  extrasUp(want) {
    this.extras = this.extras.filter(e => !e.p.removed && !e.p.dead && (e.p.state === 'sit' || e.p.state === 'ems'));
    if (!want) { for (const e of this.extras) if (!e.p.removed) e.p.remove(); this.extras = []; return; }
    const s = this.svc(), barN = s < 17 ? 2 : 5, arcN = s < 21 ? 3 : 2;
    const bar = this.extras.filter(e => e.kind === 'bar'), arc = this.extras.filter(e => e.kind === 'arcade');
    if (bar.length < barN && Peds.list.length < 180) {
      const used = new Set(bar.map(e => e.at)), free = BW.stools.filter(t => !used.has(t));
      if (free.length) {
        const at = pick(free), look = fillLook({ wealth: randi(0, 2) }); look.carry = null; look.backpack = false;
        const p = Peds.spawnAt(at.x, at.z, { h: at.h, look, state: 'sit', tag: 'bowl', noMind: true });
        if (p) { this.sitPed(p, { x: at.x, z: at.z, h: at.h }); p.sitY = BW.FY + 0.32; p.curious = false; p.busyGest = Math.random() < 0.5 ? 0.6 : 0; this.extras.push({ p, kind: 'bar', at }); }
      }
    }
    if (arc.length < arcN && Peds.list.length < 180) {
      const used = new Set(arc.map(e => e.at)), free = BW.cabs.filter(c => !used.has(c));
      if (free.length) {
        const cb = pick(free), at = { x: cb.x + 0.95, z: cb.z, h: -Math.PI / 2 }, kid = s < 20 && Math.random() < 0.6;
        const look = fillLook({ wealth: randi(0, 2), age: kid ? 0.0 : 0.05 }); look.carry = null; look.phone = false;
        if (kid) look.height = 0.82;
        const p = Peds.spawnAt(at.x, at.z, { h: at.h, look, state: 'ems', tag: 'bowl', noMind: true });
        if (p) { p.job = { bowl: true, kind: 'arcade', at }; p.noSep = true; p.curious = false; p.keepOver = true; this.extras.push({ p, kind: 'arcade', at: cb }); }
      }
    }
  },
  // ---------- you ----------
  // where you are, for the prompt: the desk, your settee, the racks, your lane's approach
  spot() {
    const P = Player, S = this.session;
    if (!BW.lanes.length || P.vehicle || P.state !== 'foot' || Acts.cur || !inBowl(P.x, P.z)) return null;
    const L = BW.places;
    if (d2(P.x, P.z, L.desk.x, L.desk.z) < 2.2 * 2.2 && Math.abs(P.x - L.desk.x) < 4.2) return 'desk';
    if (S) {
      const pr = BW.pairs[S.L.i >> 1];
      if (!S.shoes && Math.abs(P.x - pr.x) < 1.6 && P.z > BW.settee.z0 - 1.3 && P.z < BW.settee.z0 + 0.2) return 'shoes';
      if (P.z > BW.racks.z1 - 0.1 && P.z < BW.racks.z1 + 1.1 && P.x > BW.bed.x0 && P.x < BW.bed.x1) return 'rack';
      const [lx, lz] = [P.x - bwLaneX(S.L.i), BW.foul - P.z];
      if (Math.abs(lx) < 1.0 && lz < -0.3 && lz > -5.6) return 'lane';
    } else if (P.z > BW.racks.z1 - 0.1 && P.z < BW.racks.z1 + 1.1 && P.x > BW.bed.x0 && P.x < BW.bed.x1) return 'rackLook';
    return null;
  },
  prompt(key) {
    const k = this.spot(), S = this.session;
    if (!k) return null;
    if (k === 'desk') return this.isOpen() ? (S && S.over ? `${key('E')} Another game, or return your shoes` : S ? `${key('E')} The desk (lane ${S.L.i + 1})` : `${key('E')} Get a lane and shoes`) : 'Closed. Open nine in the morning till two at night';
    if (k === 'shoes') return `${key('E')} Put on your bowling shoes`;
    if (k === 'rack') return S.ball ? `${key('E')} Change your ball (${S.ball.lb} lb)` : `${key('E')} Pick a ball`;
    if (k === 'rackLook') return 'House balls: 8 to 16 lb. Get a lane at the desk first';
    if (k === 'lane') return !S.shoes ? 'Shoes first (on the settee)' : !S.ball ? 'Pick a ball from the racks first' : S.over ? `${key('E')} Another game` : `${key('E')} Bowl (lane ${S.L.i + 1})`;
    return null;
  },
  interact() {
    const k = this.spot(), S = this.session;
    if (!k) return false;
    if (k === 'desk') { if (!this.isOpen()) return false; this.desk(); return true; }
    if (k === 'shoes') { this.putShoes(); return true; }
    if (k === 'rack') { this.rack(); return true; }
    if (k === 'lane') { if (!S.shoes) { this.say('clerk', pick(BOWL_TALK.noShoes)); return true; } if (!S.ball) { HUD.toast('Pick a ball from the racks first'); return true; } if (S.over) { this.again(); return true; } this.begin(); return true; }
    return false;
  },
  say(role, t) { const s = this.staff.find(q => q.role === role); if (s && !s.p.removed) Brain.bark(s.p, t, 2.6); else HUD.toast(t); },
  desk() {
    Audio.ui && Audio.ui();
    const S = this.session, pr = this.price();
    this.serve('clerk');
    const items = [];
    if (!S) {
      items.push({ id: 'bw1', name: 'A game on your own', desc: `${fmtCents(pr)} a game, ${fmtCents(BOWL_PRICE.shoes)} the shoes · ${this.freeLanes()} lanes free`, price: pr + BOWL_PRICE.shoes, ok: this.freeLanes() > 0, custom: () => this.rent(false) });
      items.push({ id: 'bw2', name: 'A game against someone from the bar', desc: 'A regular who\'ll take you on (they pay their own)', price: pr + BOWL_PRICE.shoes, ok: this.freeLanes() > 0, custom: () => this.rent(true) });
    } else {
      if (S.over) items.push({ id: 'bwa', name: 'Another game', desc: `Same lane, ${S.opp ? 'the same opponent' : 'on your own'}`, price: pr, custom: () => this.again(true) });
      items.push({ id: 'bwr', name: 'Return your shoes', desc: S.over || !S.started ? 'All done for now' : 'End the game here', price: 0, custom: () => this.done(true) });
    }
    HUD.openShop('custom', {
      title: 'Orbit Bowl · The desk',
      sub: () => `"${S ? 'Need anything?' : 'How many in your party?'}" Games are ${fmtCents(BOWL_PRICE.game)} before five, ${fmtCents(BOWL_PRICE.gameEve)} after; shoes ${fmtCents(BOWL_PRICE.shoes)}.` + (this.cosmic() ? ' Cosmic bowling\'s on.' : this.svc() > 19 ? ' Cosmic bowling from nine.' : '') + (this.stats().games ? ` Your best: ${this.stats().best}.` : ''),
      items: () => items,
    });
  },
  freeLanes() { return this.lanes.filter(L => !L.G && !(this.session && this.session.L === L)).length; },
  rent(opp) {
    // the lane: a free one, near the middle if it can be
    const free = this.lanes.filter(L => !L.G).sort((a, b) => Math.abs(a.i - 5.5) - Math.abs(b.i - 5.5));
    const L = free[0];
    if (!L) { HUD.toast('"Sorry, we\'re full. Give it twenty minutes."'); return; }
    const me = { name: 'You', player: true, rolls: [], splits: [], ped: null };
    const G = { L, bowlers: [me], cur: 0, player: null, games: 0, done: false, pr: BW.pairs[L.i >> 1], start: Game.time || 0 };
    L.G = G; this.groups.push(G); this.fresh(L);
    const S = this.session = { L, G, B: me, shoes: false, ball: null, started: false, over: false, opp: !!opp, phase: 'idle', stance: 0.08, target: BW_LINE[1], hook: 1, power: 0, prevShoes: null };
    G.player = S;
    if (opp) { const o = this.bowler(Math.random() < 0.5, clamp(Math.round(150 + bwGauss() * 22), 110, 205)); G.bowlers.push(o); this.seatBowler(G, o, 1); if (o.ped) Game.later(1.2, () => { if (o.ped && !o.ped.removed) Brain.bark(o.ped, `I'm ${o.name}. ${pick(BOWL_TALK.opp)}`, 3); }); S.oppB = o; }
    this.serve('clerk');
    HUD.toast(`Lane ${L.i + 1}. Here are your shoes.`);
    HUD.hint('bowl', `Lane ${L.i + 1}. Put the shoes on at your settee (E), pick a ball from the racks along the rail (E), then step up to your lane and press E.`);
    Game.stat && Game.stat('lanes');
  },
  putShoes() {
    const S = this.session, pr = BW.pairs[S.L.i >> 1], seat = pr.seats.find(s => Math.abs(s.x - Player.x) < 0.6) || pr.seats[(S.L.i & 1) ? 4 : 1];
    const steps = [
      { label: 'Sitting down', dur: 0.8, x: seat.x, z: seat.z, h: seat.h, y: BW.FY, ease: 0.5, drive: a => { a.over = POSES.bench; a.overW = 1; return 0; } },
      { label: 'The shoes off, the bowling shoes on', dur: 3.2, x: seat.x, z: seat.z, h: seat.h, y: BW.FY, ease: 0.5, drive: (a, dt, A) => { a.over = POSES.bwTie; a.overW = 1; if (A.t > 1.6 && !S.shoes) this.wearShoes(true); return 0; } },
      { label: 'Laced up', dur: 0.8, x: seat.x, z: seat.z, h: seat.h, y: BW.FY, ease: 0.5, drive: a => { a.over = POSES.bench; a.overW = 1; return 0; } },
    ];
    const ok = Acts.start({ name: 'Bowling shoes', smooth: true, steps, end: { x: seat.x, z: BW.settee.z0 - 0.45, h: Math.PI }, done: () => this.wearShoes(true), cancel: () => {} });
    if (ok) Audio.ui && Audio.ui();
  },
  // the rental shoes: red with a white sole (and your own back on when you hand them in)
  wearShoes(on) {
    const S = this.session, P = Player;
    if (on) {
      if (!S || S.shoes) return;
      S.shoes = true; S.prevShoes = { shoes: P.look.shoes, sole: P.look.sole, shoe: P.look.shoe };
      this.relook(Object.assign({}, P.look, { shoes: '#a8202c', sole: '#ece6d8', shoe: 'sneaker' }));
    } else if (S && S.shoes && S.prevShoes) {
      S.shoes = false; this.relook(Object.assign({}, P.look, S.prevShoes));
    }
  },
  relook(look) { const P = Player; if (P.slot >= 0) Humans.release(P.slot); P.look = look; P.slot = Humans.alloc(look); },
  rack() {
    const S = this.session;
    Audio.ui && Audio.ui();
    HUD.openShop('custom', {
      title: 'House balls',
      sub: () => 'By weight, in the colours they always are. Most people bowl with about a tenth of their own weight.' + (S.ball ? ` You have the ${S.ball.lb} lb.` : ''),
      items: () => [8, 9, 10, 11, 12, 13, 14, 15, 16].map(lb => ({ id: 'lb' + lb, name: `${lb} lb`, desc: ['pink', 'purple', 'blue', 'teal', 'green', 'yellow', 'orange', 'red', 'black'][lb - 8] + (lb <= 10 ? ' · light' : lb >= 15 ? ' · heavy' : ''), price: 0, btnText: S.ball && S.ball.lb === lb ? 'Holding' : 'Take', custom: () => this.takeBall(lb) })),
    });
  },
  takeBall(lb) {
    const S = this.session;
    if (S.ball) this.dropBall(S.ball);
    S.ball = this.newBall(lb, S.B); S.B.ball = S.ball; S.ball.where = 'hand';
    HUD.toast(`The ${lb} lb ${['pink', 'purple', 'blue', 'teal', 'green', 'yellow', 'orange', 'red', 'black'][lb - 8]} one.`);
  },
  // carrying your ball about, before and between your goes
  carry(dt) {
    const S = this.session, P = Player;
    if (!S || !S.ball) return;
    const b = S.ball;
    if (S.active) return;   // (bowling: the session places it)
    if (b.where === 'hand') {
      b.show = true;
      if (P.anim) P.anim.bagW = damp(P.anim.bagW || 0, 1, 6, dt);
      this.ballInHand(b, P);
    }
  },
  // ---------- your game ----------
  begin() {
    const S = this.session, L = S.L;
    S.started = true; S.active = true; S.phase = 'wait'; S.t = 0;
    const station = {
      label: 'Bowling', dur: Infinity, x: bwLaneX(L.i) + S.stance, z: BW.foul + 4.1, h: Math.PI, y: BW.FY, ease: 0.4,
      noSkip: () => true,
      drive: (a, dt, A) => this.drivePlayer(a, dt, A),
      prompt: key => this.sessionPrompt(key),
    };
    const ok = Acts.start({ name: 'Bowling', smooth: true, steps: [station], end: { x: bwLaneX(L.i) + S.stance, z: BW.foul + 4.6, h: Math.PI }, done: () => this.leaveLane(), cancel: () => this.leaveLane() });
    if (!ok) { S.active = false; return; }
    Player.anim.bagW = 0;
    BowlHUD.show(true);
    HUD.hint('bowling', IS_TOUCH ? 'Drag to aim, hold to bowl.' : 'A and D move where you stand, the arrow keys (or the mouse) aim over the arrows, W and S change the hook. Hold Space to bowl: let go at the power you want. Q to stop.');
  },
  leaveLane() { const S = this.session; if (!S) return; S.active = false; S.phase = 'idle'; BowlHUD.show(false); BowlGfx.showAim(-1); },
  sessionPrompt(key) {
    const S = this.session; if (!S) return '';
    if (S.phase === 'aim') return `${key('Space')} Hold to bowl &nbsp; ${key('A')}${key('D')} Move &nbsp; ${key('←')}${key('→')} Aim &nbsp; ${key('W')}${key('S')} ${BW_HOOKS[S.hook].name} &nbsp; ${key('Q')} Stop`;
    if (S.phase === 'charge') return 'Let go of Space to bowl';
    if (S.phase === 'wait' && S.waitWho) return `${S.waitWho} is bowling &nbsp; ${key('E')} Skip their ball &nbsp; ${key('Q')} Stop`;
    if (S.phase === 'watch' || S.phase === 'deliver') return '';
    if (S.over) return `Game over &nbsp; ${key('E')} Another game &nbsp; ${key('Q')} Done`;
    return `${key('Q')} Stop`;
  },
  // the keys while you bowl (true: used)
  key(code) {
    const S = this.session; if (!S || !S.active) return false;
    if (code === 'KeyQ' || code === 'Escape') { if (code === 'Escape') return false; Acts.finish(false); return true; }
    if (S.phase === 'aim' && (code === 'KeyW' || code === 'KeyS')) { const h0 = S.hook; S.hook = clamp(S.hook + (code === 'KeyW' ? 1 : -1), 0, 2); S.target = clamp(S.target + BW_LINE[S.hook] - BW_LINE[h0], -0.5, 0.5); Audio.ui && Audio.ui(); return true; }
    if (code === 'KeyE') {
      if (S.over) { Acts.finish(false); this.again(); return true; }
      if (S.phase === 'wait') { this.skipOthers(); return true; }
      if (S.phase === 'watch') { this.skipBall(S.L); return true; }
      return true;
    }
    return false;
  },
  // run the ball (and the pinsetter) straight to the end
  skipBall(L) {
    if (L.st === 'roll') { BowlPhys.finish(L.P, 8); this.count(L); }
    if (L.st === 'cycle') this.skipCycle(L);
  },
  // the other bowler's go, at once
  skipOthers() {
    const S = this.session, G = S.G, L = S.L;
    for (let n = 0; n < 6; n++) {
      const B = this.turnOf(G);
      if (!B || B.player) break;
      if (L.st === 'cycle') this.skipCycle(L);
      if (L.st === 'roll') { BowlPhys.finish(L.P, 8); this.count(L); if (L.st === 'cycle') this.skipCycle(L); continue; }
      if (L.st === 'ready' && B.ped && B.ped.job && B.ped.job.bowl) {
        // (straight to their release)
        const p = B.ped, J = p.job;
        if (B.ball && B.ball.where !== 'hand') B.ball.where = 'hand';
        const [sx] = this.lw(L.i, B.stance, 0);
        p.x = sx; p.z = BW.foul + 4.1 - bwDeliverDist(BW_RELEASE); J.ph = 'deliver'; J.t = BW_RELEASE; J.x0 = sx; J.z0 = BW.foul + 4.1; J.thrown = true;
        // (the ball where it would leave their hand, low beside the sliding foot at the foul line)
        const b = B.ball, [bx, bz] = this.lw(L.i, B.stance + 0.25 * B.style.hand, -0.27); b.x = bx; b.y = BW.FY + 0.26; b.z = bz;
        this.npcThrow(B, L, p);
        BowlPhys.finish(L.P, 8); this.count(L); if (L.st === 'cycle') this.skipCycle(L);
        J.ph = 'watch'; J.t = 0; J.react = null; J.reactT = 3;
      } else if (B.ped && B.ped.state === 'sit') { this.groupStep(G, 0); }
    }
  },
  // your body while you bowl: at the approach with the ball, the four steps, the follow-through, back for another
  drivePlayer(a, dt, A) {
    const S = this.session, P = Player; if (!S) return 0;
    const L = S.L, G = S.G, x0 = bwLaneX(L.i) + S.stance, z0 = BW.foul + 4.1;
    S.t += dt;
    const mine = this.turnOf(G) === S.B;
    if (S.phase === 'wait') {
      // (not your go: standing back by the settee watching; your go comes round)
      a.over = null; a.overW = 0;
      const B = this.turnOf(G); S.waitWho = B && !B.player ? B.name : null;
      if (!B) { this.gameOver(G); return 0; }
      if (mine && (L.st === 'ready')) { S.phase = 'aim'; S.t = 0; P.x = x0; P.z = z0; P.h = Math.PI; if (S.ball) S.ball.where = 'hand'; }
      else { P.x = damp(P.x, x0 + 0.3, 3, dt); P.z = damp(P.z, z0 + 1.0, 3, dt); P.h = Math.PI; }
      if (S.ball && S.ball.where === 'return' && mine) S.ball.where = 'hand';
      if (S.ball && S.ball.where === 'hand') this.ballInHand(S.ball, P);
      a.bagW = S.ball && S.ball.where === 'hand' ? 1 : 0;
      return 0;
    }
    if (S.phase === 'aim' || S.phase === 'charge') {
      const k = Input.keys;
      // where you stand and where you aim (the mouse fine-tunes the aim)
      const mv = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0), am = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0);
      if (S.phase === 'aim') {
        S.stance = clamp(S.stance + mv * 0.45 * dt, -0.62, 0.62);
        S.target = clamp(S.target + am * 0.12 * dt + (Input.mdx || 0) * 0.0004, -0.5, 0.5);
      }
      P.x = bwLaneX(L.i) + S.stance; P.z = z0; P.h = Math.PI; P.y = BW.FY;
      a.over = POSES.bwStance; a.overW = 1; a.bagW = 0;
      if (S.ball) { S.ball.where = 'hand'; this.ballInHand(S.ball, P); }
      // the line: from where the ball leaves your hand (beside your slide foot) over the arrow
      const rx = S.stance + 0.22, rz = -0.15;
      BowlGfx.showAim(L.i, rx, rz, S.target, 4.4);
      // the power: hold Space, it climbs, past the top it falls away again
      const sp = k.has('Space');
      if (S.phase === 'aim' && sp && L.st === 'ready') { S.phase = 'charge'; S.chargeT = 0; }
      if (S.phase === 'charge') {
        S.chargeT += dt; const c = S.chargeT / 1.15; S.power = c <= 1 ? c : Math.max(0.15, 1 - (c - 1) * 0.8);
        if (!sp) { S.phase = 'deliver'; S.t = 0; S.thrown = false; S.dx0 = P.x; BowlGfx.showAim(-1); }
      }
      return 0;
    }
    if (S.phase === 'deliver') {
      const t = S.t;
      P.x = S.dx0; P.z = z0 - bwDeliverDist(t); P.h = Math.PI;
      a.over = bwDeliverPose(Math.min(t, BW_DELIVER_T)); a.overW = 1;
      if (t < BW_RELEASE && S.ball) this.ballInHand(S.ball, P);
      if (!S.thrown && t >= BW_RELEASE) { S.thrown = true; this.playerThrow(); }
      if (t >= BW_DELIVER_T) { S.phase = 'watch'; S.t = 0; }
      return 0;
    }
    if (S.phase === 'watch') {
      a.over = bwDeliverPose(BW_DELIVER_T); a.overW = Math.max(0, 1 - Math.max(0, S.t - 1.5) * 1.5);
      if (S.react) { a.over = S.react; a.overW = Math.min(1, (S.t - S.reactT) * 3) * (S.t - S.reactT < 2.2 ? 1 : Math.max(0, 1 - (S.t - S.reactT - 2.2) * 2)); }
      // (the count's in and the machine's cycling: back for your next ball, or wait for the others)
      if (S.counted && S.t - S.reactT > 2.6) { S.counted = false; S.react = null; S.phase = 'wait'; S.t = 0; }
      return 0;
    }
    return 0;
  },
  playerThrow() {
    const S = this.session, L = S.L, b = S.ball, h = BW_HOOKS[S.hook];
    const lx = clamp(b.x - bwLaneX(L.i), -0.42, 0.42), lz = BW.foul - b.z, rz = Math.max(-0.4, lz);
    const v = 6.4 + 3.2 * S.power, games = this.stats().games;
    const sd = (0.1 + 0.5 * Math.max(0, S.power - 0.82) / 0.18) * (1 - 0.35 * Math.min(1, games / 30));
    const dir = Math.atan2(S.target - lx, 4.4 - rz) + bwGauss() * sd * Math.PI / 180;
    this.release(L, b, { x: lx, y: Math.max(0.12, b.y - BW.FY), z: rz, v: v + bwGauss() * 0.08, dir, rev: h.rev, rot: h.rot, tilt: 0.1, hand: 1 });
    L.owner = S.B;
    S.lastV = v;
  },
  playerCounted(B, what, down, sp) {
    const S = this.session; if (!S) return;
    S.counted = true; S.reactT = S.t;
    S.react = { strike: POSES.bwUp, spare: POSES.bwFist, split: POSES.bwHead, gutter: POSES.bwShrug }[what] || null;
    const D = this.stats();
    if (what === 'strike') D.strikes++; if (what === 'spare') D.spares++;
    BowlHUD.flash(what === 'strike' ? (this.strikeRun(B) >= 3 ? 'TURKEY!' : 'STRIKE!') : what === 'spare' ? 'SPARE!' : sp ? `SPLIT · ${down}` : what === 'gutter' ? 'GUTTER' : `${down} PIN${down === 1 ? '' : 'S'}`);
  },
  // everyone's done: the result, the stats
  gameOver(G) {
    const S = G.player; if (!S || S.over) return;
    S.over = true; S.phase = 'idle'; BowlHUD.unflash();
    const mine = BowlScore.total(S.B.rolls), D = this.stats();
    D.games++; D.total += mine; D.best = Math.max(D.best, mine);
    let msg = `You bowled ${mine}`;
    if (S.oppB) { const t = BowlScore.total(S.oppB.rolls); if (mine > t) { D.wins++; msg += `, ${S.oppB.name} ${t}. You won!`; } else if (mine < t) msg += `, ${S.oppB.name} ${t}. ${S.oppB.name} wins.`; else msg += `, ${S.oppB.name} ${t}. A tie!`; if (S.oppB.ped && !S.oppB.ped.removed) Brain.bark(S.oppB.ped, mine > t ? 'Good game. You got me.' : 'Good game! Better luck next time.', 3); }
    else msg += '.';
    HUD.big('Game over', msg + (mine === D.best && D.games > 1 ? ' Your best yet!' : ''), mine >= 150 ? 'good' : '');
    Player.health = Math.min(Player.maxHealth, Player.health + 5);
    Save.write();
  },
  // (from the desk's panel it's already paid for: the panel takes the price before it calls this)
  again(paid) {
    const S = this.session; if (!S) return;
    if (!paid && !Money.pay(this.price())) { HUD.toast('Not enough money for another game'); return; }
    for (const B of S.G.bowlers) { B.rolls = []; B.splits = []; }
    S.G.cur = 0; S.over = false; S.phase = 'wait'; this.fresh(S.L);
    if (!S.active && S.shoes && S.ball) this.begin();
    HUD.toast(`Another game on lane ${S.L.i + 1}`);
  },
  // all done: the shoes back (yours on again), the ball back on the rack, the lane free
  done(atDesk) {
    const S = this.session; if (!S) return;
    if (Acts.cur && Acts.cur.def.name === 'Bowling') Acts.finish(false);
    this.wearShoes(false);
    if (S.ball) this.dropBall(S.ball);
    const G = S.G;
    if (S.oppB && S.oppB.ped) { const p = S.oppB.ped; S.oppB.ped = null; if (!p.removed) { p.state = 'ems'; p.bench = null; p.anim.benchW = 0; p.job = { bowl: true, kind: 'walk', path: [{ x: 600, z: 683.5 }, { x: BW.places.bar.x + 1.2, z: 676 }, { x: BW.places.bar.x + 1.2, z: 675, end: true }] }; } }
    for (const B of G.bowlers) if (B.ball && !B.player) this.dropBall(B.ball);
    const i = this.groups.indexOf(G); if (i >= 0) this.groups.splice(i, 1);
    if (S.L.G === G) S.L.G = null;
    this.session = null;
    BowlHUD.show(false); BowlGfx.showAim(-1);
    if (atDesk) HUD.toast('You hand the shoes back. "Come back soon!"');
  },
  // the session each frame: the HUD, the monitor; leaving with the shoes on
  sessionStep(dt) {
    const S = this.session;
    if (!S) return;
    void dt;
    if (S.active) BowlHUD.update(S);
    if (!inBowl(Player.x, Player.z) && !Player.vehicle && Math.hypot(Player.x - this.center.x, Player.z - this.center.z) > 30) {
      if (S.shoes) this.say('clerk', pick(BOWL_TALK.shoes));
      this.done(false);
      HUD.toast('You hand the shoes back on your way out.');
    }
  },
  // walking out on the lanes: the desk doesn't like it
  watchPlayer() {
    const P = Player; if (P.vehicle || !inBowl(P.x, P.z)) return;
    const lz = BW.foul - P.z;
    if (lz > 0.6 && lz < 18 && P.x > BW.bed.x0 && P.x < BW.bed.x1 && (Game.time || 0) - this.said > 6 && P.state === 'foot') { this.said = Game.time || 0; this.say('clerk', pick(BOWL_TALK.offLane)); }
  },
  // ---------- the camera while you bowl ----------
  camera(dt) {
    const S = this.session; if (!S || !S.active || !Acts.cur) return false;
    const L = S.L, xL = bwLaneX(L.i), FY = BW.FY, B = L.P.ball;
    let ex, ey, ez, tx, ty, tz;
    if ((S.phase === 'deliver' && S.t > BW_RELEASE + 0.2) || (S.phase === 'watch' && L.ball === S.ball && L.st === 'roll' && (B.st === 'lane' || B.st === 'gutter'))) {
      // after the ball, down the lane, slowing to a stop short of the pins to watch them go
      const bz = clamp(B.z, 0, 14.6), bx = xL + B.x * 0.6;
      this.camZ = this.camZ === undefined ? bz : damp(this.camZ, bz, 3.5, dt);
      // (high over your head as it passes you, coming down as it closes on the pins)
      ex = bx; ey = FY + 1.95 - Math.min(this.camZ, 14.6) * 0.055; ez = BW.foul - this.camZ + 3.4;
      tx = xL + B.x * 0.4; ty = FY + 0.18; tz = BW.foul - Math.min(BWP.head + 0.4, this.camZ + 6.0);
    } else if (S.phase === 'watch' || (S.phase === 'wait' && L.st !== 'ready' && this.camZ !== undefined && this.camZ > 5)) {
      // (watching the pins fall and the machine at work)
      this.camZ = damp(this.camZ || 14.6, 14.6, 2, dt);
      ex = xL; ey = FY + 0.78; ez = BW.foul - 14.6 + 3.4; tx = xL; ty = FY + 0.2; tz = BW.foul - (BWP.head + 0.4);
    } else {
      // behind you at the approach, looking down the lane to the pins
      this.camZ = undefined;
      const px = S.phase === 'wait' ? xL + 0.2 : Player.x;
      ex = px + 0.1; ey = FY + 1.82; ez = Player.z + 2.55; tx = xL + S.target * 0.4; ty = FY + 0.05; tz = BW.foul - 13.5;
      if (S.phase === 'deliver') { ez = BW.foul + 4.1 + 2.55 - bwDeliverDist(S.t) * 0.55; ex = S.dx0 + 0.1; }
    }
    const c = camera.position, k = 1 - Math.exp(-7 * dt);
    if (!this.camInit) { c.set(ex, ey, ez); this.camInit = true; } else { c.x += (ex - c.x) * k; c.y += (ey - c.y) * k; c.z += (ez - c.z) * k; }
    camera.lookAt(tx, ty, tz);
    CameraRig.tx = Player.x; CameraRig.ty = Player.y + 1.4; CameraRig.tz = Player.z; CameraRig.yaw = Math.PI; CameraRig.pitch = 0.2;
    const fov = Save.d.settings.fov || 62; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); FX.resize(); }
    Input.mdx = 0; Input.mdy = 0;
    return true;
  },
  // ---------- drawing: the pins, the balls, the machines, the monitors ----------
  draw() {
    const G = BowlGfx;
    for (const L of this.lanes) {
      const P = L.P.pins;
      for (let k = 0; k < 10; k++) {
        const p = P[k];
        if (L.hang && L.hang[k]) { const h = L.hang[k]; G.setPinAt(L.i, k, h[0], L.table.y - 0.4, h[1]); continue; }
        G.setPin(L.i, k, p, !(p.out && (p.y < -0.6 || (L.cyc && L.t >= 4.2))));
      }
      G.setSweep(L.i, L.sweep.z, L.sweep.y); G.setTable(L.i, L.table.y);
      this.monitor(L);
    }
    for (const b of this.balls) if (b.where === 'return') { const [x, y, z] = this.retPos(b); b.x = x; b.y = y; b.z = z; b.show = true; } else if (b.where === 'coming') b.show = false;
    G.syncBalls(this.balls);
  },
  monitor(L) {
    const G = L.G;
    if (!G) { BowlGfx.drawMonitor(L.i, this.isOpen() ? null : { idle: 'CLOSED' }); return; }
    const cur = this.turnOf(G), fl = L.flash && (Game.time || 0) - (L.flashT || 0) < 2.6 ? L.flash : null;
    const sheet = { bowlers: G.bowlers.map(B => { const F = BowlScore.frames(B.rolls); return { name: B.name, marks: BowlScore.marks(B.rolls, B.splits), totals: F.map(f => f.cum), total: BowlScore.total(B.rolls), active: B === cur }; }), flash: fl };
    BowlGfx.drawMonitor(L.i, sheet);
  },
};
// ---------- the sound of it: the ball rumbling down, the pins, the machines, the return ----------
const BowlSound = {
  rolls: [], last: 0,
  update(dt, on) {
    const A = Audio; if (!A.ready || !A.ctx) return;
    for (const r of this.rolls) {
      const L = r.L, B = L.P.ball, sp = Math.hypot(B.vx, B.vz), [x, z] = Bowling.lw(L.i, B.x, B.z);
      const v = !on || L.st !== 'roll' || (B.st !== 'lane' && B.st !== 'gutter') ? 0 : A.att(x, z) * clamp(sp / 9, 0, 1) * (B.y > BWP.ballR + 0.01 ? 0.2 : 1) * 0.42;
      r.g.gain.setTargetAtTime(v, A.ctx.currentTime, 0.06); r.f.frequency.setTargetAtTime(140 + sp * 22 + (B.st === 'gutter' ? 120 : 0), A.ctx.currentTime, 0.1);
    }
    void dt;
  },
  // the rumble of a ball down a lane (a looping noise, low-passed, louder the faster it goes)
  roll(L, on) {
    const A = Audio; if (!A.ready || !A.ctx) return;
    const c = A.ctx;
    let r = this.rolls.find(q => q.L === L);
    if (on && !r) {
      const s = c.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; f.Q.value = 0.7;
      const g = c.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(A.sfx); s.start();
      r = { L, s, f, g }; this.rolls.push(r);
    } else if (!on && r) {
      r.g.gain.setTargetAtTime(0, c.currentTime, 0.08); const q = r; setTimeout(() => { try { q.s.stop(); } catch (e) { void e; } }, 600);
      this.rolls.splice(this.rolls.indexOf(r), 1);
    }
  },
  // the physics' collisions: the crash of the ball into the pins, pins clacking together, on the deck, in the pit
  events(L) {
    const A = Audio, E = L.P.ev; if (!E.length) return;
    if (!A.ready || !A.ctx) { E.length = 0; return; }
    const t = A.ctx.currentTime, [x, z] = Bowling.lw(L.i, 0, BWP.head), at = A.att(x, z);
    let n = 0;
    for (const e of E) {
      if (n > 7 || at < 0.01) break;
      const v = e.v || 1;
      if (e.k === 1) { if (L.crashed) continue; L.crashed = true; A.noise(t, 0.4, Math.min(0.55, 0.12 + v * 0.05) * at, 'bandpass', 2100, 0.7, 1200); A.noise(t, 0.25, 0.45 * at, 'lowpass', 380, 0.8); A.tone(t, 190, 0.18, 0.12 * at, 'triangle', null, 0.002, 120); n++; }
      else if (e.k === 2) { A.noise(t + Math.random() * 0.02, 0.05 + Math.random() * 0.05, Math.min(0.22, v * 0.045) * at, 'bandpass', 2300 + Math.random() * 1500, 2.5); n++; }
      else if (e.k === 3 || e.k === 5) { A.noise(t, 0.07, Math.min(0.15, v * 0.035) * at, 'lowpass', 900, 0.9); n++; }
      else if (e.k === 4) { A.noise(t, 0.06, Math.min(0.15, v * 0.04) * at, 'bandpass', 1300, 1.5); n++; }
      else if (e.k === 6 || e.k === 'pitball' || e.k === 'cushion') { A.noise(t, 0.12, Math.min(0.2, v * 0.04) * at, 'lowpass', 300, 0.8); n++; }
    }
    E.length = 0;
    if (L.P.ball.st === 'lane' && L.P.t < 1) L.crashed = false;
  },
  machine(L) { const A = Audio; if (!A.ready) return; const [x, z] = Bowling.lw(L.i, 0, 19); const at = A.att(x, z) * 0.5; if (at < 0.01) return; const t = A.ctx.currentTime; A.noise(t, 0.45, 0.05 * at, 'bandpass', 520, 1.2); A.tone(t, 70, 0.4, 0.03 * at, 'sawtooth', null, 0.05); },
  retClunk(pr) { const A = Audio; if (!A.ready) return; const at = A.att(pr.x, BW.ret.z1); if (at < 0.01) return; const t = A.ctx.currentTime; A.tone(t, 95, 0.22, 0.25 * at, 'sine', null, 0.002, 60); A.noise(t + 0.05, 0.6, 0.06 * at, 'lowpass', 420, 0.8); },
};
// ---------- your scoresheet, the power, what to press: on screen while you bowl ----------
const BowlHUD = {
  el: null,
  build() {
    if (this.el) return;
    const d = document.createElement('div'); d.id = 'bwHud';
    d.style.cssText = 'position:absolute;left:50%;top:12px;transform:translateX(-50%);pointer-events:none;z-index:6;display:none;font-family:var(--f-ui);color:var(--chalk)';
    d.innerHTML = '<div id="bwSheet" style="background:var(--plate);padding:8px 10px;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.4)"></div>' +
      '<div id="bwFlash" style="text-align:center;font-family:var(--f-display);font-weight:900;font-size:64px;letter-spacing:3px;margin-top:10px;text-shadow:0 4px 0 rgba(0,0,0,.5),0 0 24px rgba(0,0,0,.6);opacity:0;transition:opacity .25s"></div>';
    const pw = document.createElement('div'); pw.id = 'bwPower';
    pw.style.cssText = 'position:absolute;right:28px;bottom:120px;width:22px;height:200px;border-radius:6px;background:var(--plate);border:2px solid rgba(255,255,255,.18);pointer-events:none;z-index:6;display:none;overflow:hidden';
    pw.innerHTML = '<div id="bwPowerFill" style="position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(0deg,#2af0e0,#ffd23a 70%,#ff3ea5)"></div><div style="position:absolute;left:0;right:0;bottom:82%;height:2px;background:rgba(255,255,255,.7)"></div>';
    const host = document.getElementById('app') || document.body;
    host.appendChild(d); host.appendChild(pw);
    this.el = d; this.pw = pw;
  },
  show(on) {
    this.build(); this.el.style.display = on ? 'block' : 'none'; this.pw.style.display = 'none';
    // (the job box at the top left makes way for the scoresheet while you bowl)
    const m = document.getElementById('mission'); if (m) m.style.visibility = on ? 'hidden' : '';
    if (!on) { const f = document.getElementById('bwFlash'); if (f) f.style.opacity = 0; }
  },
  unflash() { const f = document.getElementById('bwFlash'); if (f) { clearTimeout(this._ft); f.style.opacity = 0; } },
  flash(t) {
    this.build(); const f = document.getElementById('bwFlash'); if (!f) return;
    f.textContent = t; f.style.color = /STRIKE|TURKEY/.test(t) ? '#ff3ea5' : /SPARE/.test(t) ? '#2af0e0' : /SPLIT/.test(t) ? '#ff7a2a' : '#f2efe6';
    f.style.opacity = 1; clearTimeout(this._ft); this._ft = setTimeout(() => { f.style.opacity = 0; }, 1900);
  },
  update(S) {
    this.build();
    const key = JSON.stringify([S.G.bowlers.map(B => B.rolls), Bowling.turnOf(S.G) && Bowling.turnOf(S.G).name]);
    if (key !== this._k) {
      this._k = key;
      const cur = Bowling.turnOf(S.G);
      let h = '<table style="border-collapse:collapse;font-variant-numeric:tabular-nums">';
      h += '<tr style="font-family:var(--f-display);font-size:13px;letter-spacing:1px;color:var(--muted)"><td style="padding:0 8px 2px 2px">LANE ' + (S.L.i + 1) + '</td>' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(f => `<td style="text-align:center;padding:0 2px">${f}</td>`).join('') + '<td style="text-align:center;padding:0 6px">TOTAL</td></tr>';
      for (const B of S.G.bowlers) {
        const F = BowlScore.frames(B.rolls), M = BowlScore.marks(B.rolls, B.splits), on = B === cur;
        h += `<tr style="${on ? 'background:rgba(255,181,71,.16)' : ''}"><td style="padding:3px 8px 3px 4px;font-weight:700;font-size:16px;color:${on ? 'var(--sodium)' : 'var(--chalk)'};white-space:nowrap">${B.name}</td>`;
        for (let f = 0; f < 10; f++) {
          const m = M[f] || [], n = f === 9 ? 3 : 2, cells = [];
          for (let k = 0; k < n; k++) {
            const v = f < 9 ? m[k] : m[k];
            const s = v === undefined || v === null ? '' : String(v), sp = s[0] === 's';
            cells.push(`<span style="display:inline-block;width:15px;text-align:center;font-weight:800;color:${s === 'X' ? '#ff3ea5' : s === '/' ? '#2af0e0' : sp ? '#ff7a2a' : 'var(--chalk)'};${sp ? 'border:1px solid #ff7a2a;border-radius:8px' : ''}">${sp ? s.slice(1) : s}</span>`);
          }
          const tot = F[f].cum === null ? '' : F[f].cum;
          h += `<td style="border:1px solid rgba(255,255,255,.14);padding:1px 2px;min-width:${f === 9 ? 48 : 34}px;text-align:center;vertical-align:top"><div style="font-size:12px;text-align:right">${cells.join('')}</div><div style="font-weight:700;font-size:15px">${tot}</div></td>`;
        }
        h += `<td style="text-align:center;font-family:var(--f-display);font-weight:900;font-size:24px;color:var(--sodium);padding:0 8px">${BowlScore.total(B.rolls)}</td></tr>`;
      }
      h += '</table>';
      h += `<div style="font-size:13px;color:var(--muted);margin-top:4px">${BW_HOOKS[S.hook].name} · ${S.over ? 'Game over' : cur ? (cur.player ? 'Your ball' : cur.name + '\'s ball') : ''}</div>`;
      document.getElementById('bwSheet').innerHTML = h;
    }
    const charging = S.phase === 'charge';
    this.pw.style.display = charging || S.phase === 'aim' ? 'block' : 'none';
    document.getElementById('bwPowerFill').style.height = Math.round((charging ? S.power : 0) * 100) + '%';
  },
};
