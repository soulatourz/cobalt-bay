// ============================================================
// V72 (rebuilt in V95): pickup basketball on the neighbourhood courts. From 8 in the morning till 9 at night, when
// it's dry, four people play two on two on the half of the court nearest you, first to 11 (ones inside the arc,
// twos from behind it), and the other team's ball after a basket, checked at the top.
// It's played the way it's played: the ball handler dribbles (the bounce in time with the steps, hand to hand),
// sizes up his man, jabs, drives past him or pulls up; his teammate spaces out on the far wing or corner and cuts
// to the rim when his man falls asleep; the defence stays in a stance in front of the ball (sliding, not
// moonwalking), reaches in for steals, jumps to contest and sometimes blocks; passes get picked off in the lane.
// Shots fly in a proper arc and the rim and the backboard are really there: they rattle in, roll out, bank in off
// the glass, clang off the front; misses come off long or short and everyone crashes the boards; a defensive
// rebound or a steal has to go back out beyond the arc before it can score. The nets swish.
// You: walk onto the half and E to join (one of them steps off, you're with his teammate). With the ball: E shoots
// (hold it and let go at the top of your jump for the best shot), T passes. Without it: E calls for it from your
// teammate; on defence E reaches in for a steal when you're on the ball, or jumps to block a shot. A loose ball is
// yours if you get to it first. Walk off the court to stop.
// ============================================================
const HOOPS = { hours: [8, 21], toWin: 11, arc: 6.0, rimY: 3.05, rimR: 0.2286, tube: 0.018, ballR: 0.12, run: 5.4, jog: 3.0, slide: 3.4, acc: 9 };
POSES.hpShoot = mkPose({ aFl0: -2.75, aAb0: 0.2, eFl0: -0.6, aFl1: -2.6, aAb1: 0.3, eFl1: -1.1, nX: -0.35, kFl0: 0.1, kFl1: 0.1 });
POSES.hpSet = mkPose({ hipY: -0.1, kFl0: 0.7, kFl1: 0.7, lFl0: -0.5, lFl1: -0.5, aFl0: -1.9, aAb0: 0.25, eFl0: -1.9, aFl1: -1.7, aAb1: 0.35, eFl1: -2.0, nX: -0.2 });
POSES.hpGuard = mkPose({ hipY: -0.14, bodyPitch: 0.22, kFl0: 0.75, kFl1: 0.75, lFl0: -0.55, lFl1: -0.55, lAb0: 0.32, lAb1: 0.32, aFl0: -0.7, aAb0: 0.95, eFl0: -0.45, aFl1: -0.7, aAb1: 0.95, eFl1: -0.45 });
POSES.hpDribble = mkPose({ hipY: -0.06, bodyPitch: 0.24, kFl0: 0.4, kFl1: 0.4, lFl0: -0.3, lFl1: -0.3, aFl1: -0.55, aAb1: 0.25, eFl1: -0.35, aFl0: -0.45, aAb0: 0.2, eFl0: -0.9 });
POSES.hpPass = mkPose({ aFl0: -1.45, aAb0: 0.15, eFl0: -0.2, aFl1: -1.45, aAb1: 0.15, eFl1: -0.2, bodyPitch: 0.1 });
POSES.hpReach = mkPose({ hipY: -0.18, bodyPitch: 0.45, kFl0: 0.8, kFl1: 0.5, lFl0: -0.7, lFl1: -0.2, aFl1: -1.3, aAb1: 0.1, eFl1: -0.05, aFl0: -0.6, aAb0: 0.9, eFl0: -0.4 });
POSES.hpContest = mkPose({ aFl0: -3.0, aAb0: 0.1, eFl0: -0.1, aFl1: -3.0, aAb1: 0.1, eFl1: -0.1, nX: -0.3 });
POSES.hpBox = mkPose({ hipY: -0.16, bodyPitch: 0.2, kFl0: 0.7, kFl1: 0.7, lAb0: 0.35, lAb1: 0.35, lFl0: -0.5, lFl1: -0.5, aFl0: -1.2, aAb0: 0.8, eFl0: -0.7, aFl1: -1.2, aAb1: 0.8, eFl1: -0.7 });
POSES.hpCatch = mkPose({ aFl0: -1.3, aAb0: 0.35, eFl0: -0.5, aFl1: -1.3, aAb1: 0.35, eFl1: -0.5, kFl0: 0.3, kFl1: 0.3 });

const Hoops = {
  court: null, peds: [], ball: null, game: null, me: false, team: null, nets: [],
  isOn() { const h = Time.hour; return h >= HOOPS.hours[0] && h < HOOPS.hours[1] && Weather.rain < 0.2; },
  init() {
    // the ball: orange with its black seams
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const g = c.getContext('2d'); g.fillStyle = '#d2621e'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#2a160c'; g.lineWidth = 2.4;
    for (const x of [32, 64, 96]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); }
    g.beginPath(); g.moveTo(0, 32); g.lineTo(128, 32); g.stroke();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.SphereGeometry(HOOPS.ballR, 18, 12), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }));
    m.castShadow = true; m.visible = false; scene.add(m);
    this.ballMesh = m;
    // the nets on every hoop: a tapering cord mesh hung from the rim (the one being played on moves)
    const nc = document.createElement('canvas'); nc.width = 64; nc.height = 64;
    const ng = nc.getContext('2d'); ng.strokeStyle = '#ffffff'; ng.lineWidth = 3;
    for (let k = -64; k < 128; k += 16) { ng.beginPath(); ng.moveTo(k, 0); ng.lineTo(k + 64, 64); ng.stroke(); ng.beginPath(); ng.moveTo(k + 64, 0); ng.lineTo(k, 64); ng.stroke(); }
    const ntex = new THREE.CanvasTexture(nc); ntex.wrapS = ntex.wrapT = THREE.RepeatWrapping; ntex.repeat.set(4, 1.5);
    this.netMat = new THREE.MeshStandardMaterial({ map: ntex, alphaMap: ntex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9, color: 0xf2f2f2 });
    this.netGeo = new THREE.CylinderGeometry(HOOPS.rimR, 0.13, 0.42, 16, 3, true).translate(0, -0.21, 0);
    for (const ct of City.courts || []) {
      const cx = (ct.x0 + ct.x1) / 2, cz = (ct.z0 + ct.z1) / 2;
      for (const s of [-1, 1]) {
        const base = cz + s * (ct.z1 - ct.z0) / 2, n = new THREE.Mesh(this.netGeo, this.netMat);
        n.position.set(cx, CURB + HOOPS.rimY - 0.005, base - s * 1.58); scene.add(n); Cull.region && Cull.region(n);
        this.nets.push({ m: n, x: n.position.x, z: n.position.z, t: 0 });
      }
    }
  },
  // the half of a court: its hoop, its backboard, where the top of the key is
  geo(c) {
    const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, base = c.z1, Y = CURB + 0.05;
    const rim = { x: cx, y: CURB + HOOPS.rimY, z: base - 1.58 };
    return { c, cx, cz, Y, rim, board: { z: base - 1.2 - 0.025, x0: cx - 0.915, x1: cx + 0.915, y0: CURB + 2.9, y1: CURB + 3.97 }, top: { x: cx, z: rim.z - 7.6 }, half: { x0: c.x0, x1: c.x1, z0: cz, z1: c.z1 }, net: this.nets.find(n => Math.abs(n.x - cx) < 0.1 && Math.abs(n.z - rim.z) < 0.1) };
  },
  onHalf(x, z, pad = 0) { const G = this.court, H = G && G.half; return !!H && x > H.x0 - pad && x < H.x1 + pad && z > H.z0 - pad && z < H.z1 + pad; },
  // ---------- set up on the court nearest you ----------
  update(dt) {
    const P = Player;
    for (const n of this.nets) if (n.t > 0) { n.t -= dt; const k = Math.sin((0.6 - n.t) * 18) * n.t * 0.5; n.m.scale.set(1 - k * 0.3, 1 + k * 0.5, 1 - k * 0.3); if (n.t <= 0) n.m.scale.set(1, 1, 1); }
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
    if (this.me && !this.onHalf(P.x, P.z, 1.5)) this.leave();
    const B = this.ball;
    this.ballMesh.visible = !!B;
    if (B) { this.ballMesh.position.set(B.x, B.y, B.z); this.ballMesh.rotation.x += (B.spin || 0) * dt; }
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
      p.hp = { team, tx: x, tz: z, vx: 0, vz: 0, spd: HOOPS.jog, pose: null, poseT: 0, skill: rand(0.85, 1.1), quick: rand(0.9, 1.08), out: false, jy: 0, jv: 0, mode: 'set' };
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
  newGame(first) { this.game = { s: [0, 0], off: first, clear: true, wait: 2, mine: this.me, shotT: 0, poss: 0 }; this.checkBall(first); },
  players() { const L = this.peds.filter(p => !p.removed && !p.hp.out); if (this.me) L.push(Player); return L; },
  teamOf(p) { return p === Player ? this.team : p.hp.team; },
  // the check: the ball at the top of the key with the offence, the defence a step off
  checkBall(team) {
    const G = this.court, h = this.players().filter(p => this.teamOf(p) === team);
    const handler = h.find(p => p !== Player) || h[0];
    this.ball = { x: G.top.x, y: G.Y + 1, z: G.top.z, vx: 0, vy: 0, vz: 0, owner: handler || null, state: 'held', t: 0, hand: 1 };
    if (handler && handler !== Player) { handler.x = G.top.x; handler.z = G.top.z; handler.hp.vx = handler.hp.vz = 0; handler.hp.mode = 'size'; handler.hp.modeT = rand(0.8, 1.6); }
    if (this.game) { this.game.off = team; this.game.clear = true; this.game.wait = 1.0; this.game.shotT = 0; this.game.poss++; }
    for (const p of this.peds) if (p.hp) { p.hp.cut = false; p.hp.drive = null; }
  },
  // ---------- the game ----------
  play(dt) {
    const G = this.court, g = this.game, B = this.ball;
    if (!g || !B) return;
    g.wait = Math.max(0, g.wait - dt);
    B.t += dt;
    const L = this.players();
    if (B.state === 'held' && B.owner) this.dribble(dt);
    else this.fly(dt);
    // the jumps
    for (const p of L) if (p !== Player) { const v = p.hp; if (v.jy > 0 || v.jv > 0) { v.jv -= 9.8 * dt; v.jy = Math.max(0, v.jy + v.jv * dt); if (v.jy === 0) v.jv = 0; } }
    // the shooter's release, at the top of the jump
    for (const p of L) if (p.hpShootT > 0) { p.hpShootT -= dt; if (p.hpShootT <= 0 && B.owner === p && B.state === 'held') this.release(p); }
    if (B.state === 'held' && B.owner && B.owner !== Player && g.wait <= 0) this.decide(B.owner, dt);
    for (const p of L) if (p !== Player) this.position(p, L, dt);
    // the defence on the ball: a reach now and then
    if (B.state === 'held' && B.owner && g.wait <= 0) this.defend(dt, L);
    // the loose ball and the rebound: whoever gets a hand on it
    if (B.state === 'loose' || (B.state === 'shot' && B.hit && B.vy < 0)) {
      let best = null, bd = 1e9;
      for (const p of L) {
        const reach = p === Player ? 2.3 : 2.35 + (p.hp.jy || 0), d = Math.hypot(p.x - B.x, p.z - B.z);
        if (d < 0.75 && B.y < p.y + reach && d < bd) { bd = d; best = p; }
        // (a jump for a ball coming down overhead)
        if (p !== Player && d < 1.3 && B.y > p.y + 2.0 && B.y < p.y + 3.4 && B.vy < 0 && p.hp.jy === 0 && Math.random() < 0.15) this.jump(p, 3.0);
      }
      if (best) this.gain(best, B.state === 'shot' || B.reb ? 'rebound' : 'loose');
    }
  },
  // the dribble: the ball goes down and comes back up to the hand in time with the steps; at the jump, it's up
  dribble(dt) {
    const B = this.ball, o = B.owner;
    const sp = o === Player ? Math.hypot(Player.vx || 0, Player.vz || 0) : Math.hypot(o.hp.vx, o.hp.vz);
    const rate = 1.6 + sp * 0.35;
    B.ph = (B.ph || 0) + dt * rate;
    if (B.ph >= 1) { B.ph -= 1; this.thud(B.x, B.z, 0.45); if (sp < 1.2 && Math.random() < 0.25) B.hand = -B.hand; }
    const side = o.h - (Math.PI / 2) * (B.hand || 1), handY = o.y + 0.85;
    if (o.hpShootT > 0 || (o.hp && o.hp.poseT > 0 && o.hp.pose === POSES.hpPass)) { B.x = o.x + Math.sin(o.h) * 0.25; B.z = o.z + Math.cos(o.h) * 0.25; B.y = o.y + (o.hpShootT > 0 ? 2.15 : 1.25); B.ph = 0; return; }
    const k = B.ph < 0.5 ? B.ph / 0.5 : (1 - B.ph) / 0.5;
    B.x = o.x + Math.sin(o.h) * 0.35 + Math.sin(side) * 0.28 + (o.hp ? o.hp.vx : Player.vx || 0) * 0.06;
    B.z = o.z + Math.cos(o.h) * 0.35 + Math.cos(side) * 0.28 + (o.hp ? o.hp.vz : Player.vz || 0) * 0.06;
    B.y = handY - (handY - (o.y + HOOPS.ballR)) * k;
    B.spin = 6;
  },
  gain(p, how) {
    const B = this.ball, g = this.game, t = this.teamOf(p), was = g.off;
    B.state = 'held'; B.owner = p; B.t = 0; B.ph = 0; B.reb = false; B.hit = false;
    if (t !== was) { g.off = t; g.clear = false; g.poss++; for (const q of this.peds) if (q.hp) { q.hp.cut = false; q.hp.drive = null; } }
    g.shotT = 0;
    if (p !== Player) { p.hp.mode = g.clear ? 'size' : 'clear'; p.hp.modeT = rand(0.4, 0.9); this.gesture(p, POSES.hpCatch, 0.25); }
    if (this.me) {
      if (p === Player) HUD.hint('hoopsball', 'E shoots (let go at the top of the jump), T passes. Behind the arc it\'s worth two. After a steal or a rebound, take it back out past the arc first.');
      if (how === 'steal' && t === this.team && p !== Player) HUD.say('Teammate', pick(['Got it!', 'Mine!', 'Too slow!']), 1.6);
      if (how === 'steal' && t !== this.team) HUD.toast(p === Player ? 'Stolen!' : 'They pick your pocket');
      if (how === 'rebound' && p === Player) HUD.toast(t === was ? 'Offensive board!' : 'Rebound');
    }
  },
  // ---------- where each one wants to be ----------
  position(p, L, dt) {
    const G = this.court, B = this.ball, g = this.game, v = p.hp, t = this.teamOf(p), off = t === g.off, R = G.rim;
    let spd = HOOPS.jog;
    if (v.out) { v.tx = G.half.x1 + 2.2; v.tz = G.cz + 3; spd = 1.3; }
    else if (B.state === 'loose' || (B.state === 'shot' && B.hit)) {
      // the scramble: the nearest two go for it; the others box out or get back
      const dist = Math.hypot(p.x - B.x, p.z - B.z), closer = L.filter(q => q !== p && Math.hypot(q.x - B.x, q.z - B.z) < dist).length;
      if (closer < 2) { v.tx = B.x + B.vx * 0.25; v.tz = B.z + B.vz * 0.25; spd = HOOPS.run; }
      else { const a = Math.atan2(p.x - R.x, p.z - R.z); v.tx = R.x + Math.sin(a) * 2.2; v.tz = R.z + Math.cos(a) * 2.2; spd = HOOPS.jog; }
    } else if (B.state === 'shot') {
      // the shot's up: box out, crash in
      const a = Math.atan2(p.x - R.x, p.z - R.z), r = off ? 1.9 : 2.4;
      v.tx = R.x + Math.sin(a) * r; v.tz = R.z + Math.cos(a) * Math.max(r, 1.2); spd = HOOPS.run * 0.8;
    } else if (B.state === 'pass') {
      if (B.to === p) { v.tx = B.tx; v.tz = B.tz; spd = HOOPS.run * 0.6; }
      else if (B.pick === p) { v.tx = B.px; v.tz = B.pz; spd = HOOPS.run; }
    } else if (off) {
      if (B.owner === p) {
        const dist = Math.hypot(p.x - R.x, p.z - R.z);
        if (!g.clear) {
          // take it back out past the arc
          const a = Math.atan2(p.x - R.x, p.z - R.z); v.tx = R.x + Math.sin(a) * (HOOPS.arc + 1.4); v.tz = R.z + Math.cos(a) * (HOOPS.arc + 1.4);
          if (dist > HOOPS.arc + 0.7) { g.clear = true; v.mode = 'size'; v.modeT = rand(0.6, 1.2); }
          spd = HOOPS.jog + 0.6;
        } else if (v.drive) { v.tx = v.drive.x; v.tz = v.drive.z; spd = HOOPS.run * v.quick; }
        else { spd = v.mode === 'jab' ? 1.2 : 2.2; }
      } else {
        // off the ball: the far wing or corner, away from the ball; a cut to the rim now and then
        const bx = B.owner ? B.owner.x : B.x, side = bx > R.x ? -1 : 1;
        if (v.cut) { v.tx = R.x + side * 0.9; v.tz = R.z - 1.0; spd = HOOPS.run; if (Math.hypot(p.x - v.tx, p.z - v.tz) < 0.6) v.cut = false; }
        else { const spot = v.spot || (v.spot = Math.random() < 0.5 ? 'wing' : 'corner'); if (spot === 'wing') { v.tx = R.x + side * 5.0; v.tz = R.z - 4.2; } else { v.tx = R.x + side * 5.7; v.tz = R.z - 0.6; } spd = HOOPS.jog; }
      }
    } else {
      // defence: on the ball, a step and a bit off between him and the rim, mirroring; off it, sagging toward the
      // paint between your man and the rim
      const mates = L.filter(q => this.teamOf(q) === g.off), idx = L.filter(q => this.teamOf(q) === t).indexOf(p);
      const man = mates[idx] || mates[0];
      if (!man) return;
      const dx = R.x - man.x, dz = R.z - man.z, dl = Math.hypot(dx, dz) || 1;
      if (B.owner === man) {
        // (a little behind the play when they're quicker: the lag is the reaction)
        const lag = 0.18 / v.quick, mx = man.x + (man.hp ? man.hp.vx : Player.vx || 0) * lag, mz = man.z + (man.hp ? man.hp.vz : Player.vz || 0) * lag;
        const gap = Math.min(1.25, dl * 0.35);
        v.tx = mx + dx / dl * gap; v.tz = mz + dz / dl * gap; spd = HOOPS.slide * v.quick * (man.hp && man.hp.drive ? 1.45 : 1);
      } else {
        const sag = clamp(dl * 0.4, 1.2, 3.0), bx = B.owner ? B.owner.x : B.x, bz = B.owner ? B.owner.z : B.z;
        v.tx = man.x + dx / dl * sag + (bx - man.x) * 0.12; v.tz = man.z + dz / dl * sag + (bz - man.z) * 0.12; spd = HOOPS.jog + 0.8;
      }
    }
    v.tx = clamp(v.tx, G.half.x0 + 0.4, v.out ? G.half.x1 + 3 : G.half.x1 - 0.4); v.tz = clamp(v.tz, G.half.z0 + 0.4, G.half.z1 - 0.5);
    v.spd = spd;
    void dt;
  },
  // ---------- the one with the ball: size up, jab, drive, pull up, pass ----------
  decide(p, dt) {
    const v = p.hp, g = this.game, R = this.court.rim;
    if (!g.clear || p.hpShootT > 0) return;
    const dist = Math.hypot(p.x - R.x, p.z - R.z), open = this.openness(p), def = this.defenderOf(p);
    const mate = this.players().find(q => q !== p && this.teamOf(q) === v.team);
    // driving: at the rim, a layup; cut off on the way, a pull-up or a kick out
    if (v.drive) {
      if (dist < 1.6) { this.shoot(p); v.drive = null; return; }
      if (def && this.between(def, p, R) && Math.hypot(def.x - p.x, def.z - p.z) < 0.9 && dist > 2.8) { v.drive = null; if (mate && this.openness(mate) > 2 && Math.random() < 0.5) this.pass(p, mate); else if (dist < 5.5) this.shoot(p); return; }
      return;
    }
    if ((v.thinkT = (v.thinkT || 0) - dt) > 0) return;
    v.thinkT = rand(0.35, 0.8);
    g.shotT += 1;
    const beaten = def && !this.between(def, p, R);
    const r = Math.random();
    if (beaten && dist < 7.5) { this.startDrive(p); return; }
    if (open > 1.8 && dist < 7.4 && r < 0.45) { this.shoot(p); return; }
    if (mate && this.openness(mate) > 2.2 && r < 0.4) { this.pass(p, mate); return; }
    if (r < 0.35) { this.startDrive(p); return; }
    if (r < 0.55) { v.mode = 'jab'; v.modeT = 0.5; this.gesture(p, POSES.hpReach, 0.35); return; }
    if (g.shotT > 7) { this.shoot(p); return; }
    // move it round the perimeter, and tell the teammate to cut sometimes
    const a = Math.atan2(p.x - R.x, p.z - R.z) + rand(-0.7, 0.7), rr = rand(5.2, 7.0);
    v.tx = R.x + Math.sin(a) * rr; v.tz = R.z + Math.cos(a) * rr;
    if (mate && mate.hp && Math.random() < 0.3) mate.hp.cut = true;
  },
  // a drive: past his man on the side he's not on, to the rim
  startDrive(p) {
    const R = this.court.rim, def = this.defenderOf(p);
    let side = Math.random() < 0.5 ? -1 : 1;
    if (def) { const rx = Math.cos(p.h), rz = -Math.sin(p.h), lat = (def.x - p.x) * rx + (def.z - p.z) * rz; side = lat > 0 ? -1 : 1; }
    const a = Math.atan2(p.x - R.x, p.z - R.z);
    p.hp.drive = { x: R.x + Math.sin(a + side * 0.5) * 0.9, z: R.z + Math.cos(a + side * 0.5) * 0.9 };
    // (the first step: a burst)
    p.hp.vx += Math.sin(a + Math.PI + side * 0.6) * 1.5; p.hp.vz += Math.cos(a + Math.PI + side * 0.6) * 1.5;
  },
  defenderOf(p) { const g = this.game, L = this.players(), offs = L.filter(q => this.teamOf(q) === this.teamOf(p)), defs = L.filter(q => this.teamOf(q) !== this.teamOf(p)), i = offs.indexOf(p); void g; return defs[i] || defs[0] || null; },
  // is the defender between him and the rim (in front of him, near his line)?
  between(d, p, R) { const ax = R.x - p.x, az = R.z - p.z, al = Math.hypot(ax, az) || 1, bx = d.x - p.x, bz = d.z - p.z, along = (bx * ax + bz * az) / al, lat = Math.abs(bx * az - bz * ax) / al; return along > -0.1 && along < al && lat < 0.75 + along * 0.15; },
  openness(p) { let d = 9; for (const q of this.players()) if (this.teamOf(q) !== this.teamOf(p)) d = Math.min(d, Math.hypot(q.x - p.x, q.z - p.z)); return d; },
  // the defender on the ball: a reach in when he's close, now and then
  defend(dt, L) {
    const B = this.ball, o = B.owner;
    for (const d of L) {
      if (d === Player || this.teamOf(d) === this.teamOf(o)) continue;
      const v = d.hp, dist = Math.hypot(d.x - o.x, d.z - o.z);
      if (dist > 1.15 || o.hpShootT > 0 || v.poseT > 0) continue;
      const rate = 0.32 * v.skill * (o === Player ? 1.25 : 1) * (o.hp && o.hp.drive ? 1.4 : 1);
      if (Math.random() < rate * dt) {
        this.gesture(d, POSES.hpReach, 0.45);
        const p = 0.32 * v.skill / (o.hp ? o.hp.skill : 1);
        if (Math.random() < p) {
          // poked away: the ball loose, bouncing off; or cleanly taken
          if (Math.random() < 0.55) { B.state = 'loose'; B.owner = null; const a = Math.atan2(B.x - d.x, B.z - d.z) + rand(-0.8, 0.8); B.vx = Math.sin(a) * rand(2.5, 4.5); B.vz = Math.cos(a) * rand(2.5, 4.5); B.vy = rand(1, 2.5); B.y = d.y + 0.7; this.thud(B.x, B.z, 0.6); if (this.me && this.teamOf(o) === this.team) HUD.toast('Poked loose!'); }
          else this.gain(d, 'steal');
          return;
        }
      }
    }
  },
  // ---------- the ball's moves ----------
  pass(p, to) {
    const B = this.ball;
    if (B.owner !== p) return;
    // (to where he'll be)
    const lead = 0.35, tx = to.x + (to.hp ? to.hp.vx : Player.vx || 0) * lead, tz = to.z + (to.hp ? to.hp.vz : Player.vz || 0) * lead;
    const ty = to.y + 1.2, sx = p.x + Math.sin(p.h) * 0.3, sz = p.z + Math.cos(p.h) * 0.3, dx = tx - sx, dz = tz - sz, d = Math.hypot(dx, dz), T = clamp(d / 10, 0.22, 0.75);
    B.state = 'pass'; B.owner = null; B.to = to; B.from = p; B.tx = tx; B.tz = tz;
    B.x = sx; B.z = sz; B.y = p.y + 1.25; B.vx = dx / T; B.vz = dz / T; B.vy = (ty - B.y + 0.5 * 9.8 * T * T) / T; B.t = 0; B.T = T; B.spin = -8;
    this.gesture(p, POSES.hpPass, 0.3);
    // a defender in the lane reads it: he goes for it
    B.pick = null;
    for (const q of this.players()) {
      if (q === Player || this.teamOf(q) === this.teamOf(p)) continue;
      const ax = tx - sx, az = tz - sz, L2 = ax * ax + az * az, u = clamp(((q.x - sx) * ax + (q.z - sz) * az) / L2, 0, 1), cx = sx + ax * u, cz = sz + az * u, off = Math.hypot(q.x - cx, q.z - cz);
      if (off < 1.4 && u > 0.2 && Math.random() < 0.55 * q.hp.skill * (1.4 - off) / 1.4) { B.pick = q; B.px = cx; B.pz = cz; break; }
    }
    if (to !== Player && to.hp) to.hp.cut = false;
  },
  shoot(p) {
    const B = this.ball;
    if (B.owner !== p || p.hpShootT > 0) return;
    const R = this.court.rim, dist = Math.hypot(p.x - R.x, p.z - R.z), layup = dist < 2.2;
    p.hpShootT = layup ? 0.3 : 0.42;
    if (p !== Player) { p.hp.vx *= layup ? 0.6 : 0.15; p.hp.vz *= layup ? 0.6 : 0.15; this.jump(p, layup ? 3.4 : 2.9); p.wantH = Math.atan2(R.x - p.x, R.z - p.z); }
    this.gesture(p, layup ? POSES.hpShoot : POSES.hpSet, p.hpShootT + 0.35);
    // the defence goes up to contest
    for (const q of this.players()) {
      if (q === Player || this.teamOf(q) === this.teamOf(p)) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < 2.2 && q.hp.jy === 0) { const qq = q; Game.later(rand(0.05, 0.2), () => { if (qq.hp) { this.jump(qq, 3.2); this.gesture(qq, POSES.hpContest, 0.6); } }); }
    }
  },
  jump(p, v) { if (p === Player || !p.hp || p.hp.jy > 0) return; p.hp.jv = v; },
  // the ball leaves the hands: where it's aimed depends on how good a look it is; the rest is the rim's business
  release(p) {
    const B = this.ball, R = this.court.rim, g = this.game;
    const dist = Math.hypot(p.x - R.x, p.z - R.z), open = this.openness(p), layup = dist < 2.2;
    let skill = p === Player ? 1 + (this.myTiming || 0) : p.hp.skill;
    if (p === Player) this.myTiming = 0;
    // (contested hard enough, a block)
    for (const q of this.players()) {
      if (q === p || q === Player || this.teamOf(q) === this.teamOf(p)) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z), front = ((q.x - p.x) * (R.x - p.x) + (q.z - p.z) * (R.z - p.z)) > 0;
      if (d < 1.2 && front && q.hp.jy > 0.15 && Math.random() < 0.14 * q.hp.skill * (layup ? 1.4 : 1)) {
        B.state = 'loose'; B.owner = null; B.x = p.x; B.z = p.z; B.y = p.y + 2.5; const a = Math.atan2(p.x - q.x, p.z - q.z) + rand(-0.7, 0.7); B.vx = Math.sin(a) * rand(3, 6); B.vz = Math.cos(a) * rand(3, 6); B.vy = rand(0.5, 2.5); B.reb = true;
        this.gesture(q, POSES.hpContest, 0.5); this.thud(B.x, B.z, 0.7);
        if (this.me) HUD.toast(this.teamOf(q) === this.team ? (q === Player ? 'Blocked it!' : 'Rejected!') : (p === Player ? 'Blocked!' : 'Get that out of here!'));
        g.shotT = 0; return;
      }
    }
    // how good the look is: close and open is good, far and contested isn't
    let pr = layup ? 0.76 : clamp(0.74 - 0.04 * dist, 0.3, 0.68);
    if (open < 1.0) pr -= layup ? 0.2 : 0.13; else if (open < 1.8) pr -= 0.05;
    pr = clamp(pr * skill, 0.05, 0.92);
    // the aim's error: small on a good one, off the front, the back or the side on a bad one
    const good = Math.random() < pr, a = rand(0, TAU), e = good ? rand(0, 0.045) : rand(0.12, 0.3);
    const tx = R.x + Math.sin(a) * e, tz = R.z + Math.cos(a) * e;
    const sx = p.x + Math.sin(p.h) * 0.25, sz = p.z + Math.cos(p.h) * 0.25, sy = p.y + (p.hp ? p.hp.jy : 0) + 2.3;
    // the arc: higher for a jumper; off the glass for a layup from the side
    let ax = tx, az = tz, ay = R.y;
    const bank = layup && Math.abs(p.x - R.x) > 0.6;
    if (bank) { const G = this.court; az = G.board.z - HOOPS.ballR; ax = R.x + (p.x - R.x) * 0.25 + Math.sin(a) * e * 0.5; ay = R.y + 0.42 + (good ? 0 : rand(-0.1, 0.15)); }
    const apex = Math.max(sy, ay) + (layup ? 0.5 : 0.9 + dist * 0.12);
    const vy0 = Math.sqrt(2 * 9.8 * (apex - sy)), tUp = vy0 / 9.8, tDown = Math.sqrt(2 * Math.max(0.01, apex - ay) / 9.8), T = tUp + tDown;
    B.x = sx; B.y = sy; B.z = sz; B.vx = (ax - sx) / T; B.vz = (az - sz) / T; B.vy = vy0;
    B.state = 'shot'; B.owner = null; B.t = 0; B.two = dist > HOOPS.arc; B.by = this.teamOf(p); B.shooter = p; B.hit = false; B.scored = false; B.spin = -9;
    g.shotT = 0;
  },
  // ---------- the ball in the air: gravity, the rim, the board, the floor, the net ----------
  fly(dt) {
    const B = this.ball, G = this.court, R = G.rim, n = 8, h = dt / n;
    for (let k = 0; k < n; k++) {
      const py = B.y;
      B.vy -= 9.8 * h; B.x += B.vx * h; B.y += B.vy * h; B.z += B.vz * h;
      if (B.state === 'pass') {
        const to = B.to;
        if (B.pick && Math.hypot(B.x - B.pick.x, B.z - B.pick.z) < 0.7 && B.y < B.pick.y + 2.3) { this.gain(B.pick, 'steal'); return; }
        if (to && !to.removed && Math.hypot(B.x - to.x, B.z - to.z) < 0.7 && B.y < to.y + 2.2) { this.gain(to, 'catch'); return; }
        if (B.t > B.T + 0.5) B.state = 'loose';
      }
      // the rim: a ring of steel; the ball bounces off the nearest point on it
      if (B.state === 'shot' || B.state === 'loose' || B.state === 'net') {
        const dx = B.x - R.x, dz = B.z - R.z, dh = Math.hypot(dx, dz) || 1e-6, qx = R.x + dx / dh * HOOPS.rimR, qz = R.z + dz / dh * HOOPS.rimR;
        const ex = B.x - qx, ey = B.y - R.y, ez = B.z - qz, el = Math.hypot(ex, ey, ez), m = HOOPS.ballR + HOOPS.tube;
        if (el < m && el > 1e-6) {
          const nx = ex / el, ny = ey / el, nz = ez / el, vn = B.vx * nx + B.vy * ny + B.vz * nz;
          if (vn < 0) { B.vx -= 1.55 * vn * nx; B.vy -= 1.55 * vn * ny; B.vz -= 1.55 * vn * nz; B.vx *= 0.88; B.vz *= 0.88; if (Math.abs(vn) > 0.6) this.clank(Math.min(1, Math.abs(vn) / 4)); B.hit = true; }
          B.x = qx + nx * m; B.y = R.y + ny * m; B.z = qz + nz * m;
        }
        // the backboard
        const Bd = G.board;
        if (B.z + HOOPS.ballR > Bd.z && B.z < Bd.z + 0.2 && B.x > Bd.x0 - 0.05 && B.x < Bd.x1 + 0.05 && B.y > Bd.y0 - 0.05 && B.y < Bd.y1 + 0.05 && B.vz > 0) {
          B.vz = -B.vz * 0.62; B.vx *= 0.85; B.z = Bd.z - HOOPS.ballR; B.hit = true; this.board(Math.min(1, Math.abs(B.vz) / 3));
        }
        // through the hoop: down through the ring's plane inside it
        if (!B.scored && B.state === 'shot' && py > R.y && B.y <= R.y && Math.hypot(B.x - R.x, B.z - R.z) < HOOPS.rimR - 0.04) {
          B.scored = true; B.state = 'net'; B.vx *= 0.3; B.vz *= 0.3; B.vy = Math.min(B.vy, -2);
          const g = this.game, pts = B.two ? 2 : 1;
          g.s[B.by] += pts;
          if (!B.hit) this.swish(); else this.swish(0.6);
          if (G.net) G.net.t = 0.6;
          this.scored(B.by, pts, B.shooter);
        }
      }
      // the floor
      if (B.y < G.Y + HOOPS.ballR) {
        B.y = G.Y + HOOPS.ballR;
        if (B.vy < -1) { B.vy = -B.vy * 0.72; this.thud(B.x, B.z, Math.min(1, -B.vy / 6)); } else B.vy = 0;
        B.vx *= 0.88; B.vz *= 0.88;
        if (B.state === 'net' && B.t > 0.4) { this.checkBall(1 - B.by); return; }
        if (B.state === 'pass') B.state = 'loose';
        if (B.state === 'shot') { B.state = 'loose'; B.reb = true; }
      }
      // (a miss that's come off the rim is a rebound, anyone's)
      if (B.state === 'shot' && B.hit && B.vy < 0 && B.y < R.y - 0.3) { B.state = 'loose'; B.reb = true; }
    }
    // out of bounds: the other side's ball, checked at the top
    if ((B.state === 'loose' || B.state === 'pass') && !this.onHalf(B.x, B.z, 0.6)) { const last = B.from || B.shooter; this.checkBall(last ? 1 - this.teamOf(last) : 1 - this.game.off); }
  },
  scored(team, pts, who) {
    const g = this.game;
    if (this.me) {
      const mine = team === this.team;
      HUD.mission('Pickup basketball', `You ${g.s[this.team]} – ${g.s[1 - this.team]} Them · first to ${HOOPS.toWin}`);
      if (who === Player) HUD.toast(pts === 2 ? 'From downtown: two!' : 'Bucket!');
      else if (mine && Math.random() < 0.5) HUD.say('Teammate', pick(['Let\'s go!', 'Money.', 'Run it back!', 'Cash.']), 2.2);
      else if (!mine && Math.random() < 0.35) HUD.say('Opponent', pick(['Too easy.', 'In your face!', 'Count it.']), 2.0);
    }
    if (g.s[team] >= HOOPS.toWin) {
      const won = this.me && team === this.team;
      if (this.me) { HUD.big && HUD.big(won ? 'You win!' : 'They win', `${g.s[this.team]} – ${g.s[1 - this.team]}`, won ? 'ok' : ''); HUD.say(won ? 'Teammate' : 'Opponent', won ? pick(['Good game! Again?', 'We got next too!']) : pick(['Good game. Run it back?', 'Ball game!']), 3.5); }
      const S = Save.d.hoops = Save.d.hoops || { games: 0, wins: 0 }; if (this.me) { S.games++; if (won) S.wins++; Save.write(); }
      this.game = null; this.newGame(1 - team);
      if (this.me) { this.game.mine = true; HUD.mission('Pickup basketball', `You 0 – 0 Them · first to ${HOOPS.toWin}`); }
    }
  },
  gesture(p, pose, t) { if (p === Player) { this.myPose = pose; this.myPoseT = t; } else { p.hp.pose = pose; p.hp.poseT = t; } },
  thud(x, z, k) { if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime, v = Audio.att ? Audio.att(x, z) : 0.5; Audio.tone(t, 95, 0.12, 0.25 * k * v, 'sine', null, 0.002, 60); Audio.noise(t, 0.03, 0.05 * k * v, 'lowpass', 900, 1); } },
  clank(k = 1) { if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime, R = this.court.rim, v = Audio.att ? Audio.att(R.x, R.z) : 0.5; Audio.tone(t, 620, 0.3, 0.12 * v * k, 'triangle', null, 0.002, 540); Audio.tone(t, 1240, 0.15, 0.04 * v * k, 'sine', null, 0.002); Audio.noise(t, 0.08, 0.06 * v * k, 'bandpass', 2400, 2); } },
  board(k = 1) { if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime, R = this.court.rim, v = Audio.att ? Audio.att(R.x, R.z) : 0.5; Audio.noise(t, 0.12, 0.12 * v * k, 'lowpass', 600, 1); Audio.tone(t, 140, 0.15, 0.08 * v * k, 'sine', null, 0.002, 90); } },
  swish(k = 1) { if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime, R = this.court.rim, v = Audio.att ? Audio.att(R.x, R.z) : 0.5; Audio.noise(t, 0.3, 0.12 * v * k, 'highpass', 3000, 0.7, 6000); } },
  // ---------- the NPCs: running with momentum, facing the play, legs going the way they're moving ----------
  pedAi(p, dt) {
    const v = p.hp;
    if (!v) { p.state = 'idle'; return; }
    const R = this.court ? this.court.rim : null, B = this.ball, g = this.game;
    if (!R) return;
    // steer toward the spot: accelerate, arrive, stop
    const dx = v.tx - p.x, dz = v.tz - p.z, dd = Math.hypot(dx, dz);
    const want = dd > 0.12 ? Math.min(v.spd, dd * 3.2) : 0, wx = dd > 1e-4 ? dx / dd * want : 0, wz = dd > 1e-4 ? dz / dd * want : 0;
    const air = v.jy > 0, ac = (air ? 1 : HOOPS.acc) * dt;
    const ex = wx - v.vx, ez = wz - v.vz, el = Math.hypot(ex, ez);
    if (el > ac) { v.vx += ex / el * ac; v.vz += ez / el * ac; } else { v.vx = wx; v.vz = wz; }
    // (not through each other)
    for (const q of this.players()) { if (q === p) continue; const sx = p.x - q.x, sz = p.z - q.z, sl = Math.hypot(sx, sz); if (sl < 0.62 && sl > 1e-3) { const push = (0.62 - sl) * 0.5; p.x += sx / sl * push; p.z += sz / sl * push; } }
    p.x += v.vx * dt; p.z += v.vz * dt;
    const sp = Math.hypot(v.vx, v.vz);
    // facing: the ball handler faces the rim (and where he's going when he's flying), the defence the ball, the rest
    // the ball; at full speed with nothing to watch, where they're running
    let look;
    if (v.out) look = R;
    else if (B && B.owner === p) look = v.drive && sp > 3 ? { x: p.x + v.vx, z: p.z + v.vz } : R;
    else if (B && (B.state === 'loose' || B.state === 'shot' || B.state === 'pass')) look = sp > 4 ? { x: p.x + v.vx, z: p.z + v.vz } : B;
    else look = B && B.owner ? B.owner : R;
    p.wantH = Math.atan2(look.x - p.x, look.z - p.z);
    // the legs: toward where they're going, or a backpedal
    const a = p.anim;
    let ly = 0, back = false;
    if (sp > 0.4) { const rel = wrapAngle(Math.atan2(v.vx, v.vz) - p.h); if (Math.abs(rel) < 1.9) ly = clamp(rel, -1.15, 1.15); else { back = true; ly = clamp(wrapAngle(rel - Math.PI), -1.15, 1.15); } }
    a.legYaw = damp(a.legYaw || 0, ly, 10, dt); a.back = back;
    // the body: a gesture (shot, pass, reach, contest), the stance, the dribble
    if (v.poseT > 0) { v.poseT -= dt; a.over = v.pose; a.overW = clamp(v.poseT / 0.12, 0, 1); }
    else if (!v.out && g && B) {
      const off = v.team === g.off;
      if (B.owner === p) a.over = POSES.hpDribble;
      else if (B.state === 'shot' || B.state === 'loose') a.over = Math.hypot(p.x - R.x, p.z - R.z) < 3 ? POSES.hpBox : null;
      else if (!off) a.over = POSES.hpGuard;
      else a.over = sp < 1 ? POSES.hpCatch : null;
      a.overW = a.over ? (sp > 4 ? 0.35 : 0.8) : 0;
    } else a.overW = 0;
    // (jabs: a hard step at the defender and back)
    if (v.mode === 'jab' && (v.modeT -= dt) <= 0) v.mode = 'size';
  },
  // ---------- you ----------
  prompt(key) {
    if (!this.court || Player.vehicle || Player.state !== 'foot') return null;
    const B = this.ball;
    if (this.me) {
      if (B && B.owner === Player) return `${key('E')} Shoot  ·  ${key('T')} Pass`;
      if (B && B.state === 'held' && B.owner && B.owner.hpShootT > 0 && this.teamOf(B.owner) !== this.team && d2(B.owner.x, B.owner.z, Player.x, Player.z) < 2.0 * 2.0) return `${key('E')} Block it`;
      if (B && B.owner && this.teamOf(B.owner) !== this.team && d2(B.owner.x, B.owner.z, Player.x, Player.z) < 1.3 * 1.3) return `${key('E')} Reach in for the steal`;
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
      if (B.owner === Player) { this.myHold = { t: 0 }; this.shoot(Player); return true; }
      const o = B.owner;
      if (o && this.teamOf(o) !== this.team) {
        const d = Math.hypot(o.x - Player.x, o.z - Player.z);
        if (o.hpShootT > 0 && d < 2.0) {
          this.gesture(Player, POSES.hpContest, 0.6);
          if (d < 1.3 && Math.random() < 0.3) { o.hpShootT = 0; B.state = 'loose'; B.owner = null; B.y = o.y + 2.4; const a = Math.atan2(o.x - Player.x, o.z - Player.z) + rand(-0.6, 0.6); B.vx = Math.sin(a) * 4.5; B.vz = Math.cos(a) * 4.5; B.vy = 1.5; B.reb = true; HUD.toast('Blocked it!'); this.thud(B.x, B.z, 0.7); }
          else if (o.hp) o.hp.skill *= 0.999;
          return true;
        }
        if (d < 1.3) {
          this.gesture(Player, POSES.hpReach, 0.45);
          if (Math.random() < 0.28) { if (Math.random() < 0.5) this.gain(Player, 'steal'); else { B.state = 'loose'; B.owner = null; const a = Math.atan2(B.x - Player.x, B.z - Player.z); B.vx = Math.sin(a) * 3; B.vz = Math.cos(a) * 3; B.vy = 1.5; B.y = o.y + 0.7; HUD.toast('Poked loose!'); } }
          else HUD.toast(pick(['Reached in: nothing', 'He protects it', 'Swiped at air']));
          return true;
        }
      }
      if (o && this.teamOf(o) === this.team) { this.pass(o, Player); HUD.say('You', 'Here!', 1.2); return true; }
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
    HUD.hint('hoops', 'With the ball: E shoots, T passes. Without it: E calls for it; on defence E reaches in for a steal, or jumps to block a shot. A miss is anyone\'s ball. Walk off the court to stop.');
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
  // your own pose and shot: hold E to rise, let go at the top for the best touch
  mine(dt) {
    const H = this.myHold, B = this.ball;
    if (H && B && B.owner === Player && Player.hpShootT > 0) {
      H.t += dt;
      const held = Input.keys.has('KeyE') || (Input.held && Input.held.E);
      // (let go at the top: 0.25 to 0.45 s in is the sweet spot)
      if (!held && !H.out) { H.out = true; const q = H.t; this.myTiming = q > 0.22 && q < 0.48 ? 0.12 : q < 0.12 ? -0.12 : -0.04; Player.hpShootT = Math.min(Player.hpShootT, 0.02); }
    } else this.myHold = null;
    if (this.myPoseT > 0) { this.myPoseT -= dt; Player.anim.over = this.myPose; Player.anim.overW = clamp(this.myPoseT / 0.15, 0, 1); }
    else if (this.myPose) { this.myPose = null; Player.anim.overW = 0; }
  },
};
