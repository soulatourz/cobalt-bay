// ============================================================
// V72: pickup basketball on the neighbourhood courts. From 8 in the morning till 9 at night, when it's dry, four
// people play two on two on half of the court nearest you: they bring the ball up, pass, drive, shoot (layups,
// jump shots, threes from behind the arc), miss, fight for the rebounds, and the defence takes a missed shot back
// out beyond the arc before it can score. Ones and twos, first to 11.
// You: walk onto that half of the court and E: one of them steps off and you're in, with a teammate. With the
// ball: E shoots (better open and close in; behind the arc it's worth two), T passes to your teammate. Without it:
// get to the loose ball and you pick it up, E calls for it from your teammate, and on defence E goes for a steal
// when you're right on the one with the ball. Walk off the court to stop.
// ============================================================
const HOOPS = { hours: [8, 21], toWin: 11, arc: 6.0, rimY: 3.05, rimR: 0.23, ballR: 0.12, speed: 4.2 };
POSES.hpShoot = mkPose({ aFl0: -2.75, aAb0: 0.2, eFl0: -0.6, aFl1: -2.6, aAb1: 0.3, eFl1: -1.1, nX: -0.35, kFl0: 0.15, kFl1: 0.15 });
POSES.hpGuard = mkPose({ hipY: -0.08, bodyPitch: 0.15, kFl0: 0.55, kFl1: 0.55, lFl0: -0.45, lFl1: -0.45, lAb0: 0.25, lAb1: 0.25, aFl0: -0.6, aAb0: 0.9, eFl0: -0.4, aFl1: -0.6, aAb1: 0.9, eFl1: -0.4 });
POSES.hpDribble = mkPose({ hipY: -0.04, bodyPitch: 0.2, kFl0: 0.3, kFl1: 0.3, lFl0: -0.25, lFl1: -0.25, aFl1: -0.5, aAb1: 0.2, eFl1: -0.4, aFl0: -0.3, eFl0: -0.6 });
POSES.hpPass = mkPose({ aFl0: -1.45, aAb0: 0.15, eFl0: -0.2, aFl1: -1.45, aAb1: 0.15, eFl1: -0.2, bodyPitch: 0.1 });

const Hoops = {
  court: null, peds: [], ball: null, game: null, me: false, team: null,
  isOn() { const h = Time.hour; return h >= HOOPS.hours[0] && h < HOOPS.hours[1] && Weather.rain < 0.2; },
  init() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(HOOPS.ballR, 14, 10), new THREE.MeshStandardMaterial({ color: 0xd2621e, roughness: 0.7 }));
    m.castShadow = true; m.visible = false; scene.add(m);
    this.ballMesh = m;
  },
  // the half of a court: its hoop, and which way is out from it
  geo(c) {
    const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, d = c.z1 - c.z0, Y = CURB + 0.05;
    const bz = cz + (d / 2 - 0.9), rz = bz - 1.28;
    return { c, cx, cz, Y, rim: { x: cx, y: Y + HOOPS.rimY - 0.05, z: rz }, out: -1, half: { x0: c.x0, x1: c.x1, z0: cz, z1: c.z1 } };
  },
  onHalf(x, z, pad = 0) { const G = this.court, H = G && G.half; return !!H && x > H.x0 - pad && x < H.x1 + pad && z > H.z0 - pad && z < H.z1 + pad; },
  // ---------- set up on the court nearest you ----------
  update(dt) {
    const P = Player;
    if (!this.court) {
      if (!this.isOn() || (this.lookT = (this.lookT || 0) - dt) > 0) return;
      this.lookT = 1;
      let best = null, bd = 150 * 150;
      for (const c of City.courts || []) { const d = d2((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, P.x, P.z); if (d < bd) { bd = d; best = c; } }
      if (best && Humans.free.length > 16) this.build(best);
      return;
    }
    const G = this.court, far = d2(G.cx, G.cz, P.x, P.z) > 200 * 200;
    if (far || (!this.isOn() && !this.me)) { this.unbuild(); return; }
    this.play(dt);
    this.mine(dt);
    // you: on the half to play, off it to stop
    if (this.me && !this.onHalf(P.x, P.z, 1.5)) this.leave();
    const B = this.ball;
    this.ballMesh.visible = !!B;
    if (B) this.ballMesh.position.set(B.x, B.y, B.z);
  },
  build(c) {
    this.court = this.geo(c);
    const G = this.court;
    this.peds = [];
    for (let i = 0; i < 4; i++) {
      const team = i < 2 ? 0 : 1, x = G.cx + (i % 2 ? 3 : -3), z = G.cz + 4 + team * 2;
      const look = fillLook({ fem: Math.random() < 0.25, shirt: team ? pick(['#f2efe6', '#e8e6e0', '#c8c4b8']) : pick(['#16171a', '#2a3a6a', '#7a1c26']), shorts: true, pants: pick(['#16171a', '#1d2433', '#5a5f66']), jacket: false, hat: Math.random() < 0.15 ? 'cap' : false, carry: null, phone: false, backpack: false, shoe: 'sneaker', wealth: 1 });
      const p = Peds.spawnAt(x, z, { state: 'hoop', tag: 'hoops', noMind: true, h: 0, look });
      if (!p) continue;
      p.hp = { team, tx: x, tz: z, pose: null, poseT: 0, skill: rand(0.85, 1.1), out: false };
      p.keepOver = true; p.curious = false;
      this.peds.push(p);
    }
    this.newGame(0);
  },
  unbuild() {
    for (const p of this.peds) if (!p.removed) p.remove();
    this.peds = []; this.ball = null; this.ballMesh.visible = false;
    if (this.me) HUD.mission(null);
    this.me = false; this.court = null; this.game = null;
  },
  newGame(first) { this.game = { s: [0, 0], off: first, clear: true, wait: 2, mine: this.me, shotT: 0 }; this.checkBall(first); },
  // everyone playing: the NPCs still on the court, and you
  players() { const L = this.peds.filter(p => !p.removed && !p.hp.out); if (this.me) L.push(Player); return L; },
  teamOf(p) { return p === Player ? this.team : p.hp.team; },
  // the ball to the offence at the top of the key
  checkBall(team) {
    const G = this.court, h = this.players().filter(p => this.teamOf(p) === team);
    const handler = h.find(p => p !== Player) || h[0];
    this.ball = { x: G.cx, y: G.Y + 1, z: G.rim.z - 7.5, vx: 0, vy: 0, vz: 0, owner: handler || null, state: 'held', t: 0 };
    if (this.game) { this.game.off = team; this.game.clear = true; this.game.wait = 1.2; this.game.shotT = 0; }
  },
  // ---------- the game ----------
  play(dt) {
    const G = this.court, g = this.game, B = this.ball;
    if (!g || !B) return;
    g.wait = Math.max(0, g.wait - dt);
    B.t += dt;
    const L = this.players();
    // the ball: held (dribbled), passed, shot, or loose
    if (B.state === 'held' && B.owner) {
      const o = B.owner, side = o.h + Math.PI / 2;
      const bounce = Math.abs(Math.sin(B.t * 6.5));
      if (B.owner.hpShootT > 0) { B.x = o.x + Math.sin(o.h) * 0.15; B.z = o.z + Math.cos(o.h) * 0.15; B.y = o.y + 2.0; }
      else { B.x = o.x + Math.sin(o.h) * 0.3 + Math.sin(side) * 0.25; B.z = o.z + Math.cos(o.h) * 0.3 + Math.cos(side) * 0.25; B.y = o.y + HOOPS.ballR + bounce * 0.8; }
      if (bounce < 0.08 && (this.thudT = (this.thudT || 0) - dt) <= 0) { this.thudT = 0.25; this.thud(B.x, B.z, 0.5); }
    } else if (B.state !== 'held') this.fly(dt);
    // a handler's clock: brought out beyond the arc after a change of hands, then a decision every so often
    for (const p of L) if (p.hpShootT > 0) { p.hpShootT -= dt; if (p.hpShootT <= 0 && B.owner === p && B.state === 'held') this.release(p); }
    if (B.state === 'held' && B.owner && B.owner !== Player && g.wait <= 0) this.decide(B.owner, dt);
    // everyone's spot
    for (const p of L) if (p !== Player) this.position(p, L);
    // (the NPCs move toward their spots in pedAi)
    // the loose ball: whoever gets to it first
    if (B.state === 'loose') {
      for (const p of L) if (d2(p.x, p.z, B.x, B.z) < 0.7 * 0.7 && B.y < p.y + 2.0) { this.gain(p); break; }
    }
  },
  gain(p) {
    const B = this.ball, g = this.game, t = this.teamOf(p);
    B.state = 'held'; B.owner = p; B.t = 0;
    if (t !== g.off) { g.off = t; g.clear = false; }
    g.shotT = 0;
    if (p === Player) HUD.hint('hoopsball', 'E shoots, T passes to your teammate. Behind the arc it\'s worth two.');
  },
  // where each one wants to be
  position(p, L) {
    const G = this.court, B = this.ball, g = this.game, v = p.hp, t = this.teamOf(p), off = t === g.off;
    if (v.out) { v.tx = G.half.x1 + 2.2; v.tz = G.cz + 3; return; }
    const R = G.rim;
    if (B.state === 'loose') { v.tx = B.x; v.tz = B.z; return; }
    if (off) {
      if (B.owner === p) {
        // bring it out first if it's to be cleared, else work toward the rim
        const dist = Math.hypot(p.x - R.x, p.z - R.z);
        if (!g.clear) { const a = Math.atan2(p.x - R.x, p.z - R.z); v.tx = R.x + Math.sin(a) * (HOOPS.arc + 1.2); v.tz = R.z + Math.cos(a) * (HOOPS.arc + 1.2); if (dist > HOOPS.arc + 0.6) g.clear = true; }
        else if (v.drive) { v.tx = R.x + (p.x - R.x) * 0.15; v.tz = R.z - 0.9; }
        else { v.tx = v.tx || p.x; v.tz = v.tz || p.z; }
      } else {
        // the teammate: out on a wing, or cutting to the basket
        const wing = (p.x > R.x ? 1 : -1);
        v.tx = R.x + wing * (v.cut ? 1.5 : 4.8); v.tz = R.z - (v.cut ? 1.8 : 3.2);
      }
    } else {
      // defence: between their man and the rim, about a metre off him
      const mates = L.filter(q => this.teamOf(q) === g.off), idx = L.filter(q => this.teamOf(q) === t).indexOf(p);
      const man = mates[idx] || mates[0];
      if (!man) return;
      const dx = R.x - man.x, dz = R.z - man.z, dl = Math.hypot(dx, dz) || 1, gap = B.owner === man ? 1.0 : 1.6;
      v.tx = man.x + dx / dl * gap; v.tz = man.z + dz / dl * gap;
    }
    // (on the court)
    v.tx = clamp(v.tx, G.half.x0 + 0.4, G.half.x1 - 0.4); v.tz = clamp(v.tz, G.half.z0 + 0.4, G.half.z1 - 0.5);
  },
  // the one with the ball: shoot, drive, pass or hold
  decide(p, dt) {
    const v = p.hp, g = this.game, R = this.court.rim;
    if (!g.clear) return;
    if ((v.thinkT = (v.thinkT || 0) - dt) > 0) return;
    v.thinkT = rand(0.5, 1.1);
    g.shotT += 1;
    const dist = Math.hypot(p.x - R.x, p.z - R.z), open = this.openness(p);
    const mate = this.players().find(q => q !== p && this.teamOf(q) === v.team);
    if (v.drive && dist < 1.7) { this.shoot(p); v.drive = false; return; }
    const r = Math.random();
    if ((open > 1.1 && dist < 7.5 && r < 0.4) || (dist < 3 && r < 0.6) || g.shotT > 4) { this.shoot(p); return; }
    if (r < 0.35 && !v.drive && open > 0.9) { v.drive = true; return; }
    if (mate && r < 0.75 && this.openness(mate) > 1.2) { this.pass(p, mate); return; }
    // (move somewhere new on the perimeter)
    const a = Math.atan2(p.x - R.x, p.z - R.z) + rand(-0.8, 0.8), rr = rand(4, 6.8);
    v.tx = R.x + Math.sin(a) * rr; v.tz = R.z + Math.cos(a) * rr; v.drive = false;
    if (mate && mate.hp) mate.hp.cut = Math.random() < 0.3;
  },
  // how open someone is: the nearest defender's distance
  openness(p) {
    let d = 9;
    for (const q of this.players()) if (this.teamOf(q) !== this.teamOf(p)) d = Math.min(d, Math.hypot(q.x - p.x, q.z - p.z));
    return d;
  },
  // ---------- the ball's moves ----------
  pass(p, to) {
    const B = this.ball;
    if (B.owner !== p) return;
    const ty = to.y + 1.2, dx = to.x - B.x, dz = to.z - B.z, d = Math.hypot(dx, dz), T = clamp(d / 9, 0.25, 0.8);
    B.state = 'pass'; B.owner = null; B.to = to; B.from = p;
    B.y = p.y + 1.2; B.vx = dx / T; B.vz = dz / T; B.vy = (ty - B.y + 0.5 * 9.8 * T * T) / T; B.t = 0; B.T = T;
    this.gesture(p, POSES.hpPass, 0.35);
  },
  shoot(p) {
    const B = this.ball, R = this.court.rim;
    if (B.owner !== p || p.hpShootT > 0) return;
    p.hpShootT = 0.38;
    this.gesture(p, POSES.hpShoot, 0.7);
  },
  // the ball leaves the hands at the top of the jump
  release(p) {
    const B = this.ball, R = this.court.rim, g = this.game;
    const dist = Math.hypot(p.x - R.x, p.z - R.z), open = this.openness(p), skill = p === Player ? 1 + (this.myTiming || 0) : p.hp.skill;
    const layup = dist < 1.8;
    let pr = layup ? 0.72 : clamp(0.68 - 0.045 * dist, 0.2, 0.62);
    if (open < 1.0) pr -= layup ? 0.18 : 0.12;
    pr *= skill;
    const make = Math.random() < pr, two = dist > HOOPS.arc;
    // aim: dead centre for a make, off the front or the back of the rim for a miss
    const miss = make ? 0 : rand(0.26, 0.42) * (Math.random() < 0.5 ? -1 : 1);
    const ax = R.x + (make ? 0 : rand(-0.12, 0.12)), az = R.z + miss * (R.z - p.z > 0 ? 1 : -1);
    B.y = p.y + 2.3; B.x = p.x; B.z = p.z;
    const T = layup ? 0.55 : 0.75 + dist * 0.045, dx = ax - B.x, dz = az - B.z;
    B.vx = dx / T; B.vz = dz / T; B.vy = (R.y + 0.12 - B.y + 0.5 * 9.8 * T * T) / T;
    B.state = 'shot'; B.owner = null; B.t = 0; B.T = T; B.make = make; B.two = two; B.by = this.teamOf(p); B.shooter = p;
    g.shotT = 0;
  },
  fly(dt) {
    const B = this.ball, G = this.court, R = G.rim;
    B.vy -= 9.8 * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt;
    if (B.state === 'pass') {
      const to = B.to;
      if (to && !to.removed && d2(B.x, B.z, to.x, to.z) < 0.6 * 0.6) { this.gain(to); return; }
      // (picked off by a defender in the lane)
      for (const q of this.players()) if (q !== B.from && this.teamOf(q) !== this.teamOf(B.from) && d2(B.x, B.z, q.x, q.z) < 0.35 * 0.35 && B.y < q.y + 2.2) { this.gain(q); return; }
      if (B.t > B.T + 0.6) B.state = 'loose';
    }
    if (B.state === 'shot' && B.t >= B.T - 0.01 && !B.hit) {
      B.hit = true;
      if (B.make) {
        // through the net
        B.x = R.x; B.z = R.z; B.vx = B.vz = 0; B.vy = -2.5; B.state = 'net';
        const g = this.game, pts = B.two ? 2 : 1;
        g.s[B.by] += pts;
        this.swish();
        this.scored(B.by, pts, B.shooter);
      } else {
        // off the rim: up and out
        this.clank();
        const a = rand(0, TAU); B.vx = Math.sin(a) * rand(1.5, 3.2); B.vz = Math.cos(a) * rand(1.5, 3.2) - 1.2; B.vy = rand(2, 4.2); B.state = 'loose';
      }
    }
    // the floor
    if (B.y < G.Y + HOOPS.ballR) {
      B.y = G.Y + HOOPS.ballR;
      if (B.vy < -1) { B.vy = -B.vy * 0.68; this.thud(B.x, B.z, Math.min(1, -B.vy / 6)); } else B.vy = 0;
      B.vx *= 0.86; B.vz *= 0.86;
      if (B.state === 'net' && B.t > 0.5) { B.hit = false; this.checkBall(1 - this.game.off); return; }
      if (B.state === 'pass') B.state = 'loose';
    }
    // (off the court: a check at the top for the other side)
    if (B.state === 'loose' && !this.onHalf(B.x, B.z, 1.5)) { B.hit = false; this.checkBall(1 - this.game.off); }
    if (B.state === 'loose' || B.state === 'pass') B.hit = false;
  },
  scored(team, pts, who) {
    const g = this.game;
    if (this.me) {
      const mine = team === this.team;
      HUD.mission('Pickup basketball', `You ${g.s[this.team]} – ${g.s[1 - this.team]} Them · first to ${HOOPS.toWin}`);
      if (who === Player) HUD.toast(pts === 2 ? 'From downtown: two!' : 'Bucket!');
      else if (mine && Math.random() < 0.5) HUD.say('Teammate', pick(['Let\'s go!', 'Money.', 'Run it back!']), 2.5);
    }
    if (g.s[team] >= HOOPS.toWin) {
      const won = this.me && team === this.team;
      if (this.me) { HUD.big && HUD.big(won ? 'You win!' : 'They win', `${g.s[this.team]} – ${g.s[1 - this.team]}`, won ? 'ok' : ''); HUD.say(won ? 'Teammate' : 'Opponent', won ? pick(['Good game! Again?', 'We got next too!']) : pick(['Good game. Run it back?', 'Ball game!']), 3.5); }
      this.game = null; this.newGame(1 - team);
      if (this.me) { this.game.mine = true; HUD.mission('Pickup basketball', `You 0 – 0 Them · first to ${HOOPS.toWin}`); }
    }
  },
  gesture(p, pose, t) { if (p === Player) { this.myPose = pose; this.myPoseT = t; } else { p.hp.pose = pose; p.hp.poseT = t; } },
  thud(x, z, k) { if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime, v = Audio.att ? Audio.att(x, z) : 0.5; Audio.tone(t, 95, 0.12, 0.25 * k * v, 'sine', null, 0.002, 60); } },
  clank() { if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime, R = this.court.rim, v = Audio.att ? Audio.att(R.x, R.z) : 0.5; Audio.tone(t, 620, 0.25, 0.12 * v, 'triangle', null, 0.002, 540); Audio.noise(t, 0.08, 0.06 * v, 'bandpass', 2400, 2); } },
  swish() { if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime, R = this.court.rim, v = Audio.att ? Audio.att(R.x, R.z) : 0.5; Audio.noise(t, 0.3, 0.1 * v, 'highpass', 3000, 0.7, 6000); } },
  // ---------- the NPCs ----------
  pedAi(p, dt) {
    const v = p.hp;
    if (!v) { p.state = 'idle'; return; }
    const dx = v.tx - p.x, dz = v.tz - p.z, dd = Math.hypot(dx, dz), sp = (v.out ? 1.3 : HOOPS.speed * v.skill) * dt;
    if (dd > 0.08) { const s = Math.min(dd, sp) / dd; p.x += dx * s; p.z += dz * s; }
    const R = this.court ? this.court.rim : null, B = this.ball;
    if (!R) return;
    // facing: the ball when they're guarding or waiting, the rim when they've got it
    const look = B && B.owner && B.owner !== p ? B.owner : R;
    p.wantH = v.out ? Math.atan2(R.x - p.x, R.z - p.z) : Math.atan2(look.x - p.x, look.z - p.z);
    const a = p.anim, g = this.game;
    if (v.poseT > 0) { v.poseT -= dt; a.over = v.pose; a.overW = clamp(v.poseT / 0.15, 0, 1); }
    else if (!v.out && g && B) {
      const off = v.team === g.off;
      a.over = B.owner === p ? POSES.hpDribble : off ? null : POSES.hpGuard;
      a.overW = a.over ? (dd < 0.5 ? 0.85 : 0.5) : 0;
    } else a.overW = 0;
  },
  // ---------- you ----------
  prompt(key) {
    if (!this.court || Player.vehicle || Player.state !== 'foot') return null;
    const B = this.ball;
    if (this.me) {
      if (B && B.owner === Player) return `${key('E')} Shoot  ·  ${key('T')} Pass`;
      if (B && B.owner && this.teamOf(B.owner) !== this.team && d2(B.owner.x, B.owner.z, Player.x, Player.z) < 1.4 * 1.4) return `${key('E')} Go for the steal`;
      if (B && B.owner && this.teamOf(B.owner) === this.team) return `${key('E')} Call for it`;
      return null;
    }
    if (!this.onHalf(Player.x, Player.z) || !this.isOn()) return null;
    return `${key('E')} Join the game`;
  },
  interact() {
    if (!this.court || Player.vehicle || Player.state !== 'foot') return false;
    const B = this.ball;
    if (this.me) {
      if (!B) return false;
      if (B.owner === Player) { this.shoot(Player); return true; }
      if (B.owner && this.teamOf(B.owner) !== this.team && d2(B.owner.x, B.owner.z, Player.x, Player.z) < 1.4 * 1.4) {
        if (Math.random() < 0.3) { this.gain(Player); HUD.toast('Stolen!'); } else HUD.toast('Reached in: nothing');
        return true;
      }
      if (B.owner && this.teamOf(B.owner) === this.team) { this.pass(B.owner, Player); HUD.say('You', 'Here!', 1.2); return true; }
      return false;
    }
    if (!this.prompt(k => '')) return false;
    this.join();
    return true;
  },
  tryT(code) {
    if (code !== 'KeyT' || !this.me || !this.ball || this.ball.owner !== Player) return false;
    const mate = this.players().find(q => q !== Player && this.teamOf(q) === this.team);
    if (mate) this.pass(Player, mate);
    return true;
  },
  join() {
    const out = this.peds.find(p => !p.removed && p.hp.team === 0 && !p.hp.out);
    if (out) { out.hp.out = true; }
    this.me = true; this.team = 0;
    this.game = null; this.newGame(0); this.game.mine = true;
    HUD.mission('Pickup basketball', `You 0 – 0 Them · first to ${HOOPS.toWin}`);
    HUD.hint('hoops', 'With the ball: E shoots, T passes. Without it: E calls for it, or goes for a steal when you\'re on their ball handler. A miss is anyone\'s ball. Walk off the court to stop.');
    HUD.say('Player', pick(['We got one more! You\'re with me.', 'You run? Check ball.', 'Two on two to eleven. You\'re with me.']), 3.5);
  },
  leave() {
    this.me = false;
    const out = this.peds.find(p => !p.removed && p.hp.out);
    if (out) out.hp.out = false;
    if (this.ball && this.ball.owner === Player) this.ball.owner = null, this.ball.state = 'loose';
    const g = this.game;
    HUD.mission(null);
    if (g && g.s[0] + g.s[1] > 0) HUD.toast(`You left the game at ${g.s[0]} – ${g.s[1]}`);
    this.game = null; this.newGame(0);
  },
  // your own pose (the shot, the pass), from the main loop
  mine(dt) {
    if (this.myPoseT > 0) { this.myPoseT -= dt; Player.anim.over = this.myPose; Player.anim.overW = clamp(this.myPoseT / 0.15, 0, 1); }
    else if (this.myPose) { this.myPose = null; Player.anim.overW = 0; }
  },
};
