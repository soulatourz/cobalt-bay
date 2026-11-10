// ============================================================
// V69: beach volleyball on Sandline beach. A court on the sand between the first two lifeguard towers, a net, and
// in the daytime four people playing two on two: serving, passing, setting and hitting over, running for it, points
// and games. Walk up and E asks to join: you take a place on the near side with a partner, and it's your ball when
// it comes your way (a ring on the sand where it's going to land; E to play it when it's in reach: a pass to your
// partner, a set, or over the net where you're looking). First to 11, by two.
// ============================================================
const VB = { x: 290, z: BEACH_Z0 + 8, hl: 8, hw: 4, net: 2.43, hours: [10, 19], r: 0.105, g: 9.8, reach: 1.5 };
// the ready crouch, the forearm pass, the set (hands up over the forehead), the hit (one arm high)
POSES.vbReady = mkPose({ hipY: -0.08, bodyPitch: 0.18, kFl0: 0.55, kFl1: 0.55, lFl0: -0.45, lFl1: -0.45, aFl0: -0.55, aFl1: -0.55, eFl0: -0.9, eFl1: -0.9 });
POSES.vbBump = mkPose({ hipY: -0.14, bodyPitch: 0.25, kFl0: 0.8, kFl1: 0.8, lFl0: -0.7, lFl1: -0.7, aFl0: -0.85, aAb0: -0.18, aFl1: -0.85, aAb1: -0.18, eFl0: 0, eFl1: 0 });
POSES.vbSet = mkPose({ kFl0: 0.3, kFl1: 0.3, lFl0: -0.2, lFl1: -0.2, aFl0: -2.75, aAb0: 0.25, aFl1: -2.75, aAb1: 0.25, eFl0: -1.2, eFl1: -1.2, nX: -0.35 });
POSES.vbHit = mkPose({ bodyPitch: -0.15, aFl1: -3.0, aAb1: 0.15, eFl1: -0.25, aFl0: -1.6, aAb0: 0.4, eFl0: -0.6, nX: -0.3 });

const Volley = {
  built: false, peds: [], ball: null, game: null, me: false,
  // the court's ground (for towels: not on it)
  onCourt(x, z) { return Math.abs(x - VB.x) < VB.hl + 2 && Math.abs(z - VB.z) < VB.hw + 2; },
  init() {
    const y0 = groundHeight(VB.x, VB.z), B = new PBRBuilder(), white = _c('#f2efe6'), blue = _c('#1f5fb8'), rm = RM.paint;
    // the posts, the net's top band, the lines (blue tape on the sand)
    for (const sd of [-1, 1]) { const z = VB.z + sd * (VB.hw + 1); B.box(VB.x - 0.06, VB.x + 0.06, y0, y0 + VB.net + 0.1, z - 0.06, z + 0.06, white, rm); City.circles.push({ x: VB.x, z, r: 0.12, h: y0 + VB.net, kind: 'solid', ref: null }); }
    B.box(VB.x - 0.02, VB.x + 0.02, y0 + VB.net - 0.07, y0 + VB.net, VB.z - VB.hw - 1, VB.z + VB.hw + 1, white, rm);
    B.box(VB.x - 0.01, VB.x + 0.01, y0 + VB.net - 1.0, y0 + VB.net - 0.96, VB.z - VB.hw - 1, VB.z + VB.hw + 1, white, rm);
    const line = (x0, x1, z0, z1) => B.box(x0, x1, y0 + 0.005, y0 + 0.02, z0, z1, blue, rm);
    line(VB.x - VB.hl, VB.x + VB.hl, VB.z - VB.hw - 0.05, VB.z - VB.hw + 0.05); line(VB.x - VB.hl, VB.x + VB.hl, VB.z + VB.hw - 0.05, VB.z + VB.hw + 0.05);
    line(VB.x - VB.hl - 0.05, VB.x - VB.hl + 0.05, VB.z - VB.hw, VB.z + VB.hw); line(VB.x + VB.hl - 0.05, VB.x + VB.hl + 0.05, VB.z - VB.hw, VB.z + VB.hw);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'volley' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // the net itself: a dark mesh, seen through
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); g.strokeStyle = 'rgba(20,22,26,0.95)'; g.lineWidth = 5; g.strokeRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set((VB.hw * 2 + 2) / 0.1, 1 / 0.1);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(VB.hw * 2 + 2, 0.93), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    net.rotation.y = Math.PI / 2; net.position.set(VB.x, y0 + VB.net - 0.535, VB.z); scene.add(net);
    // the ball: white with blue and yellow panels
    const bc = document.createElement('canvas'); bc.width = 128; bc.height = 64;
    const bg = bc.getContext('2d'); for (let k = 0; k < 6; k++) { bg.fillStyle = ['#f2efe6', '#1f5fb8', '#f2c21c'][k % 3]; bg.fillRect(k * 128 / 6, 0, 128 / 6 + 1, 64); }
    const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
    this.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(VB.r, 14, 10), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.6 }));
    this.ballMesh.castShadow = true; this.ballMesh.visible = false; scene.add(this.ballMesh);
    // where it's coming down, on your side: a ring on the sand
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.85, depthWrite: false }));
    this.ring.visible = false; scene.add(this.ring);
    this.y0 = y0;
  },
  isOn() { const h = Time.hour; return h >= VB.hours[0] && h < VB.hours[1] && Weather.rain < 0.3; },
  // ---------- the players: four of them, two a side (side -1 the near side, x < the net; +1 the far side) ----------
  build() {
    this.built = true;
    this.peds = [];
    const spots = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [side, lane] of spots) {
      const x = VB.x + side * 5, z = VB.z + lane * 2;
      const p = Peds.spawnAt(x, z, { state: 'vb', tag: 'volley', noMind: true, h: side > 0 ? -Math.PI / 2 : Math.PI / 2, look: beachLook(Math.random, Math.random() < 0.45) });
      p.vb = { side, lane, tx: x, tz: z, skill: rand(0.8, 0.95), pose: null, poseT: 0 };
      p.keepOver = true;
      this.peds.push(p);
    }
    this.newGame();
  },
  unbuild() {
    this.built = false; this.me = false;
    for (const p of this.peds) if (!p.removed) p.remove();
    this.peds = []; this.ball = null; this.ballMesh.visible = false; this.ring.visible = false;
    if (this.game && this.game.mine) HUD.mission(null);
    this.game = null;
  },
  newGame() { this.game = { a: 0, b: 0, serve: Math.random() < 0.5 ? -1 : 1, mine: this.me, wait: 2 }; this.ball = null; },
  // everyone on a side: the NPCs and you
  team(side) {
    const L = this.peds.filter(p => !p.removed && p.vb.side === side && !p.vb.out).map(p => ({ who: p, x: p.x, z: p.z }));
    if (this.me && side === -1) L.push({ who: Player, x: Player.x, z: Player.z });
    return L;
  },
  // ---------- the ball ----------
  // a ball from (x, y, z) to come down at (tx, tz) after rising to apex height (world y): its velocity
  lob(x, y, z, tx, tz, apex) {
    const g = VB.g, top = Math.max(apex, y + 0.4) - y, vy = Math.sqrt(2 * g * top);
    const tUp = vy / g, fall = Math.max(0.1, apex - (this.y0 + 0.9)), tDown = Math.sqrt(2 * fall / g), T = tUp + tDown;
    return { vx: (tx - x) / T, vy, vz: (tz - z) / T };
  },
  // where it comes down to about chest height (y0 + h), from where it is now
  landing(h = 1.0) {
    const b = this.ball, g = VB.g, yt = this.y0 + h;
    const disc = b.vy * b.vy + 2 * g * (b.y - yt);
    const t = disc > 0 ? (b.vy + Math.sqrt(disc)) / g : 0;
    return { x: b.x + b.vx * t, z: b.z + b.vz * t, t };
  },
  serve() {
    const G = this.game, side = G.serve, team = this.team(side);
    if (!team.length) return;
    // (on your side, your partner serves)
    const server = team.find(t => t.who !== Player) || team[0];
    const sx = VB.x + side * (VB.hl + 0.6), sz = VB.z + rand(-2, 2);
    if (server.who !== Player) { server.who.x = sx; server.who.z = sz; server.who.vb.tx = sx; server.who.vb.tz = sz; }
    let tx = VB.x - side * rand(2.5, 7.4), tz = VB.z + rand(-3.4, 3.4);
    if (Math.random() < 0.08) tx = VB.x - side * (VB.hl + rand(0.5, 2));   // (long)
    this.ball = { x: sx - side * 0.4, y: this.y0 + 2.3, z: sz, side, touches: 0, last: server.who, lastSide: side, hard: 0.12, react: 0 };
    Object.assign(this.ball, this.lob(this.ball.x, this.ball.y, this.ball.z, tx, tz, this.y0 + rand(4.5, 6)));
    this.gesture(server.who, 'hit');
    Audio.hit && Audio.hit(0.25, sx, sz);
  },
  gesture(who, kind) {
    const pose = kind === 'bump' ? POSES.vbBump : kind === 'set' ? POSES.vbSet : POSES.vbHit;
    if (who === Player) { this.myPose = pose; this.myPoseT = 0.45; }
    else if (who && who.vb) { who.vb.pose = pose; who.vb.poseT = 0.45; }
  },
  // a touch: the first passes to your partner near the net, the second sets up the hitter, the third goes over
  touch(who, aimX, aimZ) {
    const b = this.ball, side = b.side, G = this.game;
    b.touches++; b.last = who; b.lastSide = side; b.missed = false;
    const mates = this.team(side).filter(t => t.who !== who);
    const mate = mates[0];
    let tx, tz, apex, kind;
    if (b.touches === 1 && mate) { tx = VB.x + side * 1.6; tz = clamp(b.z * 0.5 + VB.z * 0.5, VB.z - 2.5, VB.z + 2.5); apex = this.y0 + 4.2; kind = 'bump'; }
    else if (b.touches === 2 && mate) { tx = VB.x + side * 2.2; tz = mate.z; apex = this.y0 + 3.9; kind = 'set'; }
    else {
      // over the net: where you're looking, for you; somewhere open, for them (and now and then long or into the net)
      kind = 'hit';
      if (who === Player && aimX !== undefined) { tx = clamp(aimX, VB.x + 1.2, VB.x + VB.hl - 0.6); tz = clamp(aimZ, VB.z - VB.hw + 0.5, VB.z + VB.hw - 0.5); }
      else { tx = VB.x - side * rand(1.5, VB.hl - 0.3); tz = VB.z + rand(-VB.hw + 0.3, VB.hw - 0.3); if (Math.random() < 0.1) tx = VB.x - side * (VB.hl + rand(0.6, 2)); }
      // (mostly a spike, just over the net; sometimes a soft shot over the top)
      apex = Math.max(b.y + 0.15, this.y0 + VB.net + (Math.random() < 0.7 ? rand(0.25, 0.7) : rand(1.2, 2)));
    }
    // (the NPCs' touches go a little astray, by how good they are)
    const err = who === Player ? 0.25 : (1 - (who.vb ? who.vb.skill : 0.9)) * 3;
    tx += rand(-err, err); tz += rand(-err, err);
    Object.assign(b, this.lob(b.x, b.y, b.z, tx, tz, apex));
    // (how hard the next one is to play: an attack is hard to dig, a pass or a set is easy; and a moment before
    // anyone on the other side reacts to an attack)
    b.hard = kind === 'hit' ? 0.33 : 0.04; b.react = kind === 'hit' ? 0.35 : 0;
    this.gesture(who, kind);
    Audio.hit && Audio.hit(kind === 'hit' ? 0.35 : 0.18, b.x, b.z);
  },
  point(winSide, why) {
    const G = this.game;
    if (winSide < 0) G.a++; else G.b++;
    G.serve = winSide; G.wait = 2.2;
    this.ball = null; this.ballMesh.visible = false; this.ring.visible = false;
    for (const p of this.peds) if (!p.removed && p.vb.side === winSide && Math.random() < 0.6) p.waveT = 1;
    if (G.mine) {
      HUD.mission('Beach volleyball', `You ${G.a} – ${G.b} Them`);
      HUD.toast(winSide < 0 ? `Your point${why ? ' (' + why + ')' : ''}` : `Their point${why ? ' (' + why + ')' : ''}`);
    }
    const done = (G.a >= 11 || G.b >= 11) && Math.abs(G.a - G.b) >= 2 || G.a >= 15 || G.b >= 15;
    if (done) {
      if (G.mine) {
        const won = G.a > G.b;
        HUD.big(won ? 'You win' : 'They win', `${G.a} – ${G.b}`, won ? 'good' : 'bad'); won ? Audio.pass() : Audio.fail();
        Save.d.stats.vbWins = (Save.d.stats.vbWins || 0) + (won ? 1 : 0); Save.d.stats.vbGames = (Save.d.stats.vbGames || 0) + 1;
      }
      const mine = this.me;
      this.newGame(); this.game.wait = 6; this.game.mine = mine;
      if (mine) HUD.mission('Beach volleyball', 'You 0 – 0 Them · another game');
    }
  },
  // ---------- per frame ----------
  update(dt) {
    if (!this.ballMesh) return;
    const dd = d2(Player.x, Player.z, VB.x, VB.z), on = this.isOn();
    if (!this.built) { if (on && dd < 160 * 160) this.build(); return; }
    if (dd > 220 * 220 || (!on && !this.me && dd > 60 * 60)) { this.unbuild(); return; }
    // you: off the court (or in a car, or into the water) and you've left the game
    if (this.me && (Player.vehicle || Player.state !== 'foot' || !this.onCourt(Player.x, Player.z))) this.leave();
    const G = this.game;
    if (!G) return;
    if (!this.ball) {
      G.wait -= dt;
      this.formation();
      if (G.wait <= 0 && on) this.serve();
    } else this.play(dt);
    // your gesture
    if (this.myPoseT > 0) { this.myPoseT -= dt; Player.anim.over = this.myPose; Player.anim.overW = clamp(this.myPoseT / 0.2, 0, 1); }
    else if (this.myPose) { this.myPose = null; Player.anim.overW = 0; }
  },
  // between points: back to where they stand to receive or serve
  formation() {
    for (const p of this.peds) {
      if (p.removed) continue;
      const v = p.vb;
      v.tx = VB.x + v.side * 4.5; v.tz = VB.z + v.lane * 2;
    }
  },
  play(dt) {
    const b = this.ball, G = this.game;
    b.react -= dt;
    // flight (a little drag)
    b.vy -= VB.g * dt;
    const k = 1 - Math.min(0.5, 0.06 * dt);
    b.vx *= k; b.vz *= k;
    const px = b.x;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    // across the net (or into it)
    if ((px - VB.x) * (b.x - VB.x) < 0) {
      if (b.y < this.y0 + VB.net + VB.r && Math.abs(b.z - VB.z) < VB.hw + 1) { b.vx *= -0.25; b.x = px; this.into = true; }
      else { b.side = Math.sign(b.x - VB.x) || 1; b.touches = 0; }
    }
    this.ballMesh.visible = true; this.ballMesh.position.set(b.x, b.y, b.z); this.ballMesh.rotation.x += dt * 6; this.ballMesh.rotation.z += dt * 3;
    // down on the sand: in or out
    if (b.y <= this.y0 + VB.r) {
      const inside = Math.abs(b.x - VB.x) <= VB.hl && Math.abs(b.z - VB.z) <= VB.hw;
      const landSide = Math.sign(b.x - VB.x) || 1;
      FX.splash && FX.dust ? FX.dust(b.x, this.y0, b.z, 0.4) : null;
      if (this.into) { this.into = false; this.point(-b.lastSide, 'into the net'); return; }
      if (inside) this.point(-landSide, landSide < 0 ? 'it came down on your side' : 'in');
      else this.point(-b.lastSide, 'out');
      return;
    }
    // who goes for it: on the side it's coming down on, whoever's nearest where it lands (not the one who just touched it)
    const L = this.landing(1.0), side = Math.sign(L.x - VB.x) || 1;
    const team = this.team(side), mine = this.me && side === -1;
    let best = null, bd = Infinity;
    for (const t of team) { if (b.touches > 0 && t.who === b.last && team.length > 1) continue; const d = d2(t.x, t.z, L.x, L.z); if (d < bd) { bd = d; best = t; } }
    // (your side: you take it when you're as near as your partner, or nearer)
    if (mine && best && best.who !== Player && b.last !== Player) { const pd = d2(Player.x, Player.z, L.x, L.z); if (pd <= bd * 1.2 + 1) best = { who: Player, x: Player.x, z: Player.z }; }
    this.target = best ? best.who : null;
    // the ring where it's coming down, on your side, when it's yours to play
    this.ring.visible = !!(mine && this.target === Player && b.vy < 3 && Math.abs(L.x - VB.x) < VB.hl + 3);
    if (this.ring.visible) { this.ring.position.set(L.x, this.y0 + 0.03, L.z); this.ring.material.color.setHex(this.inReach() ? 0x7be093 : 0xffb547); }
    // the NPCs: the one going for it runs there; the other gets ready (near the net, or back to cover)
    for (const p of this.peds) {
      if (p.removed) continue;
      const v = p.vb;
      if (p === this.target) { if (b.react <= 0) { v.tx = L.x - v.side * 0.3; v.tz = L.z; } }
      else if (v.side === side) { v.tx = VB.x + v.side * (b.touches === 0 ? 2 : 3.5); v.tz = VB.z + v.lane * 1.6; }
      else { v.tx = VB.x + v.side * 4.5; v.tz = VB.z + v.lane * 2; }
      // in reach on the way down: they play it (or, now and then, don't quite get there)
      if (p === this.target && !b.missed && b.vy < 0 && b.y < this.y0 + 2.6 && b.y > this.y0 + 0.5 && d2(p.x, p.z, b.x, b.z) < 0.9 * 0.9) {
        if (Math.random() < b.hard) { b.missed = true; p.waveT = 0; continue; }
        this.touch(p);
        return;
      }
    }
    // a fourth touch on one side: over it goes anyway (as the third did)
  },
  // ---------- you ----------
  inReach() { const b = this.ball; return !!(b && this.me && b.y < this.y0 + 2.8 && b.y > this.y0 + 0.3 && d2(Player.x, Player.z, b.x, b.z) < VB.reach * VB.reach && Math.sign(b.x - VB.x) === -1); },
  // what's on the line at the bottom: join, or play it
  prompt(key) {
    if (!this.built) return null;
    if (this.me) return this.inReach() ? `${key('E')} Play it` : null;
    if (Player.vehicle || Player.state !== 'foot' || !this.onCourt(Player.x, Player.z) || !this.isOn()) return null;
    return `${key('E')} Join the game`;
  },
  interact() {
    if (!this.built) return false;
    if (this.me) {
      if (!this.inReach()) return false;
      // over the net: where you're looking (along the camera, out from you)
      const yaw = CameraRig.yaw + Math.PI, ax = Player.x + Math.sin(yaw) * 7, az = Player.z + Math.cos(yaw) * 7;
      this.touch(Player, ax, az);
      return true;
    }
    if (!this.prompt(k => '')) return false;
    this.join();
    return true;
  },
  join() {
    // one of the near side's two steps out for you (and watches from the side)
    const out = this.peds.find(p => !p.removed && p.vb.side === -1 && !p.vb.out);
    if (out) { out.vb.out = true; out.vb.tx = VB.x - 4; out.vb.tz = VB.z - VB.hw - 2.5; }
    this.me = true;
    this.newGame(); this.game.mine = true; this.game.wait = 3;
    HUD.mission('Beach volleyball', 'You 0 – 0 Them · first to 11');
    HUD.hint('volley', 'Get to the ring where the ball\'s coming down and press E when it\'s in reach: a pass, a set, or over the net where you\'re looking. Walk off the court to stop.');
    HUD.say('Player', pick(['Sure, we need one! You\'re with me.', 'Jump in. Our side\'s the near one.', 'Great, we were one short. Ready?']), 4);
  },
  leave() {
    this.me = false;
    const out = this.peds.find(p => !p.removed && p.vb.out);
    if (out) out.vb.out = false;
    HUD.mission(null); this.ring.visible = false;
    if (this.game) { const G = this.game; if (G.a + G.b > 0) HUD.toast(`You left the game at ${G.a} – ${G.b}`); }
    this.newGame();
  },
  // the NPC players: quick steps to where they're going, facing the net, the gestures
  pedAi(p, dt) {
    const v = p.vb;
    if (!v) { p.state = 'idle'; return; }
    const dx = v.tx - p.x, dz = v.tz - p.z, dd = Math.hypot(dx, dz), sp = (v.out ? 1.4 : 4.6) * dt;
    if (dd > 0.05) { const s = Math.min(dd, sp) / dd; p.x += dx * s; p.z += dz * s; }
    p.wantH = v.out ? Math.atan2(VB.x - p.x, VB.z - p.z) : (v.side > 0 ? -Math.PI / 2 : Math.PI / 2);
    // (keep to their own half, and off the net)
    if (!v.out) p.x = v.side > 0 ? Math.max(p.x, VB.x + 0.6) : Math.min(p.x, VB.x - 0.6);
    const a = p.anim;
    if (v.poseT > 0) { v.poseT -= dt; a.over = v.pose; a.overW = clamp(v.poseT / 0.2, 0, 1); }
    else if (!v.out) { a.over = POSES.vbReady; a.overW = dd < 0.4 && this.ball ? 0.8 : 0.3; }
    else a.overW = 0;
  },
};
