// ============================================================
// V187: tennis. A hard court in the corner of Mirador Park: blue inside the lines, green round it, a net, a chain-link
// fence with a gate on the park side. By day one of the club's regulars is there by the bench with a racket, looking
// for a game: E and it's a set, first to four games, $200 on it. Beat Marco and next time it's Dana, then Teo.
// You're on the near side. Serve with E (it goes cross-court into the box; a fault now and then, two and it's a
// double fault). In a rally the ball's coming down where the ring is: get there and E as it comes to you, best at
// about waist height after the bounce. Where it goes: away from them, unless you hold A or D (that side); hold W for
// a flat drive, S for a lob. A late or stretched shot can find the net or go long. Real scoring: 15, 30, 40, deuce,
// advantage. Walk off (or Q) and you've given them the set.
// ============================================================
const TENNIS = { hl: 11.885, hw: 4.115, dw: 5.485, svc: 6.4, net: 0.914, post: 1.07, ex: 15.5, ez: 7.7, r: 0.045, g: 9.8, reach: 1.9, stake: 200, games: 4, hours: [8, 20.5] };
const TN_RIVALS = [{ name: 'Marco', skill: 0.5, he: true }, { name: 'Dana', skill: 0.68, he: false }, { name: 'Teo', skill: 0.84, he: true }];
POSES.tnReady = mkPose({ hipY: -0.06, bodyPitch: 0.16, kFl0: 0.4, kFl1: 0.4, lFl0: -0.3, lFl1: -0.3, aFl0: -0.7, eFl0: -1.1, aFl1: -0.8, eFl1: -0.7 });
POSES.tnHit = mkPose({ bodyPitch: 0.08, sY: 0.75, pY: 0.3, kFl0: 0.25, kFl1: 0.3, lFl0: -0.2, lFl1: -0.25, aFl0: -0.6, eFl0: -0.9, aFl1: -1.5, aAb1: -0.1, aYw1: -0.6, eFl1: -0.6 });
POSES.tnServe = mkPose({ bodyPitch: -0.2, aFl0: -2.6, aAb0: 0.2, eFl0: -0.1, aFl1: -3.0, aAb1: 0.1, eFl1: -0.3, kFl0: 0.15, kFl1: 0.15, nX: -0.35 });
const Tennis = {
  X: 0, Z: 0, y0: 0, built: false, foe: null, m: null, ball: null, auto: false, mesh: null, myPose: null, myPoseT: 0, pred: null, predT: 0,
  S() { return Save.d.tennis || (Save.d.tennis = { played: 0, won: 0, beat: 0 }); },
  // (Mirador Park's corner, out past its ring path: the trees leave it clear, 02_city.js)
  site() { const M = SUPERS.find(s => s.id === 'mirador'); return M && cellLand(M.i0, M.j0) ? { x: M.cx - 46.5, z: M.cz + 55.7 } : null; },
  open() { const h = Time.hour; return h >= TENNIS.hours[0] && h < TENNIS.hours[1] && Weather.rain < 0.3; },
  rival() { return TN_RIVALS[Math.min(this.S().beat, TN_RIVALS.length - 1)]; },
  init() {
    const s = this.site(); if (!s) return;
    const T = TENNIS, X = this.X = s.x, Z = this.Z = s.z, y0 = this.y0 = groundHeight(X, Z);
    const B = new PBRBuilder(), rm = RM.paint, green = _c('#3d7350'), blue = _c('#2c5c9e'), white = _c('#f4f2ea'), post = _c('#23402e');
    // the court: green round it, blue inside the doubles lines, the white lines (5 cm)
    B.box(X - T.ex, X + T.ex, y0 - 0.3, y0 + 0.03, Z - T.ez, Z + T.ez, green, rm);
    B.box(X - T.hl, X + T.hl, y0 + 0.03, y0 + 0.036, Z - T.dw, Z + T.dw, blue, rm);
    const ln = (u0, u1, v0, v1) => B.box(X + u0, X + u1, y0 + 0.036, y0 + 0.042, Z + v0, Z + v1, white, rm), w = 0.025;
    for (const s2 of [-1, 1]) {
      ln(s2 * T.hl - w, s2 * T.hl + w, -T.dw, T.dw);                    // the baselines
      ln(-T.hl, T.hl, s2 * T.dw - w, s2 * T.dw + w);                    // the doubles sidelines
      ln(-T.hl, T.hl, s2 * T.hw - w, s2 * T.hw + w);                    // the singles sidelines
      ln(s2 * T.svc - w, s2 * T.svc + w, -T.hw, T.hw);                  // the service lines
      const a1 = s2 * (T.hl - 0.15), a2 = s2 * T.hl; ln(Math.min(a1, a2), Math.max(a1, a2), -w, w);   // the centre marks
    }
    ln(-T.svc, T.svc, -w, w);                                             // the centre service line
    // the net posts and the band along the top
    for (const s2 of [-1, 1]) B.box(X - 0.05, X + 0.05, y0, y0 + T.post, Z + s2 * (T.dw + 0.9) - 0.05, Z + s2 * (T.dw + 0.9) + 0.05, post, rm);
    // the fence: posts every few metres (the mesh between is its own, see through), a gap for the gate on the park side
    const fh = 3.0, gate = [-9.6, -7.6];
    for (let u = -T.ex; u <= T.ex + 0.01; u += T.ex / 5) for (const s2 of [-1, 1]) B.box(X + u - 0.04, X + u + 0.04, y0, y0 + fh, Z + s2 * T.ez - 0.04, Z + s2 * T.ez + 0.04, post, rm);
    for (let v = -T.ez; v <= T.ez + 0.01; v += T.ez / 2.5) for (const s2 of [-1, 1]) B.box(X + s2 * T.ex - 0.04, X + s2 * T.ex + 0.04, y0, y0 + fh, Z + v - 0.04, Z + v + 0.04, post, rm);
    // a bench by the net, inside the fence on the park side
    B.box(X - 3.2, X - 1.0, y0 + 0.42, y0 + 0.47, Z - T.ez + 0.35, Z - T.ez + 0.8, _c('#8a5a34'), rm);
    for (const u of [-3.0, -1.2]) B.box(X + u - 0.04, X + u + 0.04, y0, y0 + 0.42, Z - T.ez + 0.4, Z - T.ez + 0.75, post, rm);
    const m = this.mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'tennis' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // the net and the fence's mesh: drawn as see-through grids
    const grid = (px, line, fill) => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); if (fill) { g.fillStyle = fill; g.fillRect(0, 0, 32, 32); } g.strokeStyle = line; g.lineWidth = px; g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 32); g.moveTo(32, 0); g.lineTo(0, 32); g.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
    const nt = grid(4, 'rgba(18,20,22,0.95)', 'rgba(14,16,18,0.32)'); nt.repeat.set((T.dw + 0.9) * 2 / 0.09, T.net / 0.09);
    const net = new THREE.Mesh(new THREE.PlaneGeometry((T.dw + 0.9) * 2, T.net - 0.06), new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    net.rotation.y = Math.PI / 2; net.position.set(X, y0 + (T.net - 0.06) / 2, Z); scene.add(net);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, (T.dw + 0.9) * 2), new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: 0.6 })); band.position.set(X, y0 + T.net - 0.035, Z); scene.add(band);
    const ft = grid(2, 'rgba(60,70,64,0.9)'); const fm = new THREE.MeshStandardMaterial({ map: ft, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.4 });
    const fence = (cx, cz, len, rot) => { const t = ft.clone(); t.needsUpdate = true; t.repeat.set(len / 0.09, fh / 0.09); const q = new THREE.Mesh(new THREE.PlaneGeometry(len, fh), fm.clone()); q.material.map = t; q.rotation.y = rot; q.position.set(cx, y0 + fh / 2, cz); scene.add(q); };
    fence(X, Z + T.ez, T.ex * 2, 0);
    fence(X + (gate[1] + T.ex) / 2, Z - T.ez, T.ex - gate[1], 0); fence(X + (gate[0] - T.ex) / 2, Z - T.ez, gate[0] + T.ex, 0);
    for (const s2 of [-1, 1]) fence(X + s2 * T.ex, Z, T.ez * 2, Math.PI / 2);
    // (and you can't walk through it)
    const wall = (x0, x1, z0, z1) => { const b = { x0, x1, z0, z1, h: y0 + fh, kind: 'solid', isBox: true }; City.boxes.push(b); Grid.add(b, x0, z0, x1, z1); };
    wall(X - T.ex, X + T.ex, Z + T.ez - 0.08, Z + T.ez + 0.08);
    wall(X + gate[1], X + T.ex, Z - T.ez - 0.08, Z - T.ez + 0.08); wall(X - T.ex, X + gate[0], Z - T.ez - 0.08, Z - T.ez + 0.08);
    for (const s2 of [-1, 1]) wall(X + s2 * T.ex - 0.08, X + s2 * T.ex + 0.08, Z - T.ez, Z + T.ez);
    // the ball (a fuzzy yellow-green, drawn a touch big so you can follow it), the ring where it's coming down, two rackets
    this.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd8f03a, roughness: 0.85, emissive: 0x2a3000 }));
    this.ballMesh.castShadow = true; this.ballMesh.visible = false; scene.add(this.ballMesh);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.46, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.85, depthWrite: false }));
    this.ring.visible = false; scene.add(this.ring);
    this.rk = [this.racket('#d8d8d8'), this.racket('#c0392b')];
  },
  // a racket: the grip, the throat, the oval head with its strings (its origin at the hand, along +y)
  racket(col) {
    const g = new THREE.Group(), frame = new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.3 });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 8).translate(0, 0.02, 0), new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.9 })));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.16, 6).translate(0, 0.19, 0), frame));
    const head = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.011, 6, 24).scale(0.8, 1.05, 1).translate(0, 0.41, 0), frame);
    const str = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20).scale(0.8, 1.05, 1).translate(0, 0.41, 0), new THREE.MeshBasicMaterial({ color: 0xe8e8e0, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    g.add(head, str);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.visible = false; scene.add(g);
    return g;
  },
  // ---------- the regular, by the bench ----------
  update(dt) {
    if (!this.mesh) return;
    const P = Player, dd = d2(P.x, P.z, this.X, this.Z);
    if (this.built && this.foe && this.foe.removed) { this.built = false; this.foe = null; if (this.m) this.end(null, 'gone'); }
    if (!this.built) { if (this.open() && dd < 160 * 160) this.build(); }
    else if (!this.m && (dd > 220 * 220 || (!this.open() && dd > 60 * 60))) this.unbuild();
    if (this.m) this.play(dt);
    // your swing
    if (this.myPoseT > 0) { this.myPoseT -= dt; P.anim.over = this.myPose; P.anim.overW = clamp(this.myPoseT / 0.15, 0, 1); }
    else if (this.myPose) { this.myPose = null; P.anim.overW = 0; }
    this.hold(this.rk[0], this.m ? P : null);
    this.hold(this.rk[1], this.built ? this.foe : null);
  },
  build() {
    const R = this.rival(), x = this.X - 2.1, z = this.Z - TENNIS.ez + 1.1;
    const p = Peds.spawnAt(x, z, { state: 'tennis', tag: 'tennis', noMind: true, force: true, h: Math.PI });
    if (!p) return;
    p.tn = { tx: x, tz: z, pose: null, poseT: 0, home: { x, z } }; p.keepOver = true; p.tnName = R.name;
    this.foe = p; this.built = true;
  },
  unbuild() {
    if (this.foe && !this.foe.removed) this.foe.remove();
    this.foe = null; this.built = false; this.ball = null; this.ballMesh.visible = false; this.ring.visible = false;
  },
  nearFoe() { const P = Player, f = this.foe; return !!f && !f.removed && !P.vehicle && P.state === 'foot' && d2(P.x, P.z, f.x, f.z) < 2.6 * 2.6; },
  prompt(key) {
    if (this.m || !this.built || !this.nearFoe()) return null;
    const R = this.rival();
    return `${key('E')} Play ${R.name} a set of tennis: first to ${TENNIS.games} games, ${fmtMoney(TENNIS.stake)} on it${R.skill > 0.8 ? ' (the best player at the club)' : R.skill > 0.6 ? ` (${R.he ? 'he' : 'she'}'s good)` : ''}`;
  },
  interact() {
    if (this.m || !this.built || !this.nearFoe()) return false;
    if (!Money.can(TENNIS.stake)) { HUD.toast(`It's ${fmtMoney(TENNIS.stake)} on the set: you don't have it`); return true; }
    this.start();
    return true;
  },
  start() {
    Money.pay(TENNIS.stake);
    const R = this.rival();
    this.m = { R, games: [0, 0], pts: [0, 0], server: Math.random() < 0.5 ? 0 : 1, serveN: 1, phase: 'serve', wait: 1.5, t: 0, sv: 1, rally: 0 };
    this.S().played++;
    this.setPoint();
    HUD.big('Tennis', `You and ${R.name}: first to ${TENNIS.games} games`, '');
    HUD.hint('tennis', IS_TOUCH ? 'Get to the ring and tap to hit it back.' : 'E to serve and to hit: get to the ring as it comes. A or D to aim to that side, W for a drive, S for a lob. Q gives up the set.');
  },
  // everyone where they go for the next point: the server behind the baseline (alternate sides each point), the
  // receiver back on the other side, cross-court from them
  setPoint() {
    const m = this.m, T = TENNIS, f = this.foe, P = Player;
    m.sv = (m.pts[0] + m.pts[1]) % 2 === 0 ? 1 : -1; m.phase = 'serve'; m.wait = m.server === 1 ? 1.4 : 0.8;
    const me = m.server === 0 ? [-(T.hl + 0.3), m.sv * 0.9] : [-(T.hl + 0.2), -m.sv * 2.4];
    const them = m.server === 1 ? [T.hl + 0.3, m.sv * 0.9] : [T.hl + 0.2, -m.sv * 2.4];
    P.place(this.X + me[0], this.Z + me[1], Math.PI / 2);
    f.x = this.X + them[0]; f.z = this.Z + them[1]; f.tn.tx = f.x; f.tn.tz = f.z;
    this.ball = null; this.ballMesh.visible = false; this.ring.visible = false;
  },
  key(code) {
    if (!this.m) return false;
    if (code === 'KeyQ') { this.end(1, 'quit'); return true; }
    if (code === 'KeyE' || code === 'Space') { this.swing(0); return true; }
    return false;
  },
  // ---------- the point ----------
  play(dt) {
    const m = this.m, P = Player, T = TENNIS;
    m.t += dt;
    // (off the court, in a car: you've walked off)
    if (P.vehicle || P.state !== 'foot' || Math.abs(P.x - this.X) > T.ex + 4 || Math.abs(P.z - this.Z) > T.ez + 4) { this.end(1, 'quit'); return; }
    // (the view down the court from behind you)
    CameraRig.yaw = dampAngle(CameraRig.yaw, Math.PI * 1.5, 2.5, dt);
    if (m.phase === 'serve' && (m.server === 1 || this.auto) && (m.wait -= dt) <= 0) this.serve(m.server);
    else if (m.phase === 'between' || m.phase === 'point') { if ((m.wait -= dt) <= 0) this.next(); }
    if (!this.m) return;
    const b = this.ball;
    // (a ball nobody can get to and that won't stop: whoever hit it last has the point)
    if (b && !b.done && m.phase === 'rally' && (b.age = (b.age || 0) + dt) > 9) this.pointTo(b.by, 'a winner');
    if (b) { for (let k = 0; k < 3; k++) this.step(b, dt / 3); this.ballMesh.position.set(b.x, b.y, b.z); this.ballMesh.visible = true; }
    this.drive(1, dt);
    if (this.auto) this.drive(0, dt);
    else P.x = Math.min(P.x, this.X - 0.5);
    // the ring: where it'll come down on your side
    const L = b && !b.done && b.by === 1 && b.bounces === 0 ? this.landing(b) : null;
    this.ring.visible = !!L && L.x < this.X;
    if (this.ring.visible) this.ring.position.set(L.x, this.y0 + 0.05, L.z);
    if ((m.hud = (m.hud || 0) - dt) <= 0) { m.hud = 0.2; HUD.mission(`Tennis · ${m.R.name}`, `Games: you ${m.games[0]} – ${m.games[1]} · ${this.call()}${m.phase === 'serve' && m.server === 0 ? ` · your serve${m.serveN === 2 ? ' (second)' : ''}: E` : ''}`); }
  },
  // where a ball in the air comes down to the court
  landing(b) {
    const g = TENNIS.g, h = b.y - (this.y0 + TENNIS.r), disc = b.vy * b.vy + 2 * g * h, t = disc > 0 ? (b.vy + Math.sqrt(disc)) / g : 0;
    return { x: b.x + b.vx * t, z: b.z + b.vz * t, t };
  },
  step(b, h) {
    const T = TENNIS, X = this.X, y0 = this.y0, u0 = b.x - X;
    b.vy -= T.g * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
    const u1 = b.x - X, v = b.z - this.Z;
    // into the net (low over the middle, higher out at the posts)
    if (!b.netted && u0 * u1 < 0 && Math.abs(v) < T.dw + 0.9) {
      const top = y0 + T.net + (T.post - T.net) * Math.min(1, Math.abs(v) / (T.dw + 0.9));
      if (b.y < top) { b.netted = true; b.x = X + Math.sign(u0) * 0.06; b.vx *= -0.12; b.vz *= 0.3; b.vy = Math.min(b.vy, 0); Audio.hit && Audio.hit(0.05, b.x, b.z); if (!b.done) { if (b.serve) this.fault(b, 'net'); else this.pointTo(1 - b.by, 'into the net'); } }
    }
    // a bounce: in or out, once, twice
    if (b.y <= y0 + T.r && b.vy < 0) {
      b.y = y0 + T.r; b.vy = -b.vy * 0.7; b.vx *= 0.8; b.vz *= 0.8; b.bounces++;
      if (b.vy < 0.5) { b.vy = 0; b.vx *= 0.9; b.vz *= 0.9; }
      if (!b.done) this.bounced(b, u1, v);
      // (dead on the ground, rolling: that's as good as a second bounce)
      if (!b.done && b.vy === 0 && b.bounces === 1) { b.bounces = 2; this.bounced(b, u1, v); }
    }
    // the fence
    if (Math.abs(b.x - X) > T.ex - 0.1) { b.x = X + Math.sign(b.x - X) * (T.ex - 0.1); b.vx *= -0.25; if (!b.done && b.bounces === 0) { if (b.serve) this.fault(b, 'long'); else this.pointTo(1 - b.by, 'long'); } }
    if (Math.abs(b.z - this.Z) > T.ez - 0.1) { b.z = this.Z + Math.sign(b.z - this.Z) * (T.ez - 0.1); b.vz *= -0.25; if (!b.done && b.bounces === 0) { if (b.serve) this.fault(b, 'wide'); else this.pointTo(1 - b.by, 'wide'); } }
  },
  bounced(b, u, v) {
    const T = TENNIS, recv = 1 - b.by, onRecv = recv === 1 ? u > 0 : u < 0, e = T.r;
    if (b.bounces === 1) {
      if (b.serve) { if (!(onRecv && Math.abs(u) <= T.svc + e && Math.abs(v) <= T.hw + e && v * b.tsg >= -e)) this.fault(b, Math.abs(u) > T.svc ? 'long' : 'wide'); }
      else if (!onRecv) this.pointTo(recv, 'into the net');
      else if (Math.abs(u) > T.hl + e) this.pointTo(recv, 'long');
      else if (Math.abs(v) > T.hw + e) this.pointTo(recv, 'wide');
      if (!b.done) b.inT = this.m.t;
    } else if (b.bounces === 2) this.pointTo(b.by, b.by === 0 ? 'a winner' : 'past you');
  },
  // a shot from where the ball is to (tx, tz) on the court, about vh m/s along the ground, clearing the net by at
  // least clear (negative: it won't)
  shoot(b, tx, tz, vh, clear) {
    const T = TENNIS, g = T.g, yT = this.y0 + T.r;
    for (let k = 0; k < 14; k++) {
      const D = Math.hypot(tx - b.x, tz - b.z), Tt = D / vh, vy = (yT - b.y + 0.5 * g * Tt * Tt) / Tt;
      const s = (this.X - b.x) / ((tx - b.x) || 1e-6), tn = s * Tt, yN = b.y + vy * tn - 0.5 * g * tn * tn;
      b.vx = (tx - b.x) / Tt; b.vz = (tz - b.z) / Tt; b.vy = vy;
      if (clear < 0 || s < 0 || s > 1 || yN >= this.y0 + T.net + clear) break;
      vh *= 0.9;
    }
    // (a mishit: into the tape or the net's middle on the way over)
    if (clear < 0) {
      const D = Math.hypot(tx - b.x, tz - b.z), Tt = D / vh, s = (this.X - b.x) / ((tx - b.x) || 1e-6), tn = s * Tt;
      if (s > 0 && s < 1) b.vy = (this.y0 + T.net * rand(0.35, 0.85) - b.y + 0.5 * g * tn * tn) / tn;
    }
  },
  serve(side) {
    const m = this.m, T = TENNIS, who = side === 0 ? Player : this.foe, dir = side === 0 ? 1 : -1, sk = side === 0 ? 0.8 : m.R.skill;
    const tsg = -m.sv;
    const fault = Math.random() < (m.serveN === 1 ? (side === 0 ? 0.12 : 0.3 - 0.2 * sk) : (side === 0 ? 0.04 : 0.1 - 0.06 * sk));
    let tu = rand(0.55, 0.92) * T.svc, tv = tsg * rand(0.25, 0.85) * T.hw;
    if (fault) { if (Math.random() < 0.6) tu = T.svc + rand(0.4, 1.4); else tv = tsg * (T.hw + rand(0.3, 1)); }
    const b = this.ball = { x: who.x + dir * 0.3, y: this.y0 + 2.55, z: who.z + (side === 0 ? 0.25 : -0.25), vx: 0, vy: 0, vz: 0, by: side, bounces: 0, serve: true, tsg, done: false };
    this.shoot(b, this.X + dir * tu, this.Z + tv, m.serveN === 1 ? 23 : 17, 0.1);
    this.gesture(side, POSES.tnServe);
    m.phase = 'rally'; m.rally = 0; this.pred = null;
    Audio.hit && Audio.hit(0.22, b.x, b.z);
  },
  fault(b, why) {
    const m = this.m; b.done = true;
    if (m.serveN === 1) { m.serveN = 2; m.phase = 'between'; m.wait = 1.1; m.again = true; HUD.toast(`Fault (${why})`); }
    else this.pointTo(1 - b.by, 'double fault');
  },
  // can this side hit it now: on their side (or coming over), not twice bounced, a serve only after it bounces, in reach
  canHit(side) {
    const b = this.ball, who = side === 0 ? Player : this.foe;
    if (!b || b.done || b.by === side || !who) return false;
    const u = b.x - this.X;
    if (side === 0 ? u > 0.2 : u < -0.2) return false;
    if (b.serve && b.bounces === 0) return false;
    const [hx, hz] = this.hand(who, side), d = Math.hypot(b.x - hx, b.z - hz);
    return d < TENNIS.reach && b.y > this.y0 + 0.12 && b.y < this.y0 + 2.7 ? d : false;
  },
  hand(who, side) { return [who.x + (side === 0 ? 0.35 : -0.35), who.z + (side === 0 ? 0.3 : -0.3)]; },
  // your swing: at the ball if it's there to hit (a serve if it's yours to serve), else at the air
  swing(side) {
    const m = this.m;
    if (m.phase === 'serve' && m.server === side && !this.ball) { this.serve(side); return; }
    const d = this.canHit(side);
    if (d === false) { this.gesture(side, POSES.tnHit); return; }
    this.hit(side, d);
  },
  hit(side, d) {
    const m = this.m, T = TENNIS, b = this.ball, dir = side === 0 ? 1 : -1, other = side === 0 ? this.foe : Player, K = Input.keys;
    // how clean: in reach (not stretching), about waist height
    const reachQ = 1 - clamp((d - 1.0) / (T.reach - 1.0), 0, 1) * 0.55, hQ = 1 - clamp(Math.abs(b.y - (this.y0 + 1.0)) - 0.45, 0, 1.3) * 0.4;
    const sk = side === 0 ? 0.85 : m.R.skill, q = clamp(reachQ * hQ * (0.75 + 0.25 * sk), 0.2, 1);
    // where: yours by the keys (else away from them); theirs, somewhere you're not
    let aim = -Math.sign((other.z - this.Z) || 1) * rand(0.45, 0.85), depth = rand(0.62, 0.88), vh = 19 + 5 * q, clear = 0.25 + 0.5 * q;
    if (side === 0 && !this.auto) {
      if (K.has('KeyA')) aim = -rand(0.55, 0.85); else if (K.has('KeyD')) aim = rand(0.55, 0.85);
      if (K.has('KeyW')) { vh = 25 + 3 * q; depth = rand(0.72, 0.9); clear = 0.15 + 0.3 * q; }
      else if (K.has('KeyS')) { vh = 11; depth = rand(0.8, 0.95); clear = 2.5; }
    } else if (side === 1) { if (Math.random() < 0.3) aim = rand(-0.8, 0.8); vh = 16 + 9 * sk * rand(0.7, 1); }
    // (and how far off it goes: worse when late or stretched, or by how good they are)
    const err = (1 - q) * 2.6 + (1 - sk) * 0.9;
    let tu = depth * T.hl + rand(-err, err) * 0.8, tv = aim * T.hw + rand(-err, err);
    if (Math.random() < (1 - q) * 0.22 + (1 - sk) * 0.05) clear = -0.4;   // (into the net)
    b.by = side; b.bounces = 0; b.serve = false; b.netted = false; b.tried = false; b.age = 0;
    b.y = Math.max(b.y, this.y0 + 0.4);
    this.shoot(b, this.X + dir * tu, this.Z + tv, vh, clear);
    m.rally++; this.pred = null;
    this.gesture(side, POSES.tnHit);
    Audio.hit && Audio.hit(0.18 + 0.1 * q, b.x, b.z);
  },
  gesture(side, pose) {
    if (side === 0) { this.myPose = pose; this.myPoseT = 0.4; Player.h = Math.PI / 2; }
    else if (this.foe) { this.foe.tn.pose = pose; this.foe.tn.poseT = 0.4; }
  },
  // where to be for the ball coming to this side: run the ball on till it's at a hittable height after the bounce
  predict(b, side) {
    const T = TENNIS, s = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, n: b.bounces }, h = 0.02;
    for (let k = 0; k < 200; k++) {
      s.vy -= T.g * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
      if (s.y <= this.y0 + T.r && s.vy < 0) { s.y = this.y0 + T.r; s.vy = -s.vy * 0.7; s.vx *= 0.8; s.vz *= 0.8; s.n++; }
      if (s.n >= 1 && s.vy < 0.5 && s.y < this.y0 + 1.25) break;
    }
    const dir = side === 0 ? 1 : -1;
    return { x: s.x - dir * 0.35, z: s.z - dir * 0.3 };
  },
  // a player run by the game (them; you too, when the game plays for you)
  drive(side, dt) {
    if (!this.m) return;
    const m = this.m, T = TENNIS, who = side === 0 ? Player : this.foe, b = this.ball, dir = side === 0 ? 1 : -1;
    if (!who || who.removed) return;
    let tx = null, tz = null;
    if (m.phase === 'rally' && b && !b.done && b.by !== side) {
      if ((this.predT -= dt) <= 0 || !this.pred || this.pred.side !== side) { this.pred = Object.assign(this.predict(b, side), { side }); this.predT = 0.1; }
      tx = this.pred.x; tz = this.pred.z;
    } else if (m.phase === 'rally') { tx = this.X - dir * (T.hl + 0.5); tz = this.Z + (b ? (b.z - this.Z) * 0.3 : 0); }
    if (tx !== null) {
      // (each to their own half, not right up at the net)
      tx = side === 0 ? Math.min(tx, this.X - 1.5) : Math.max(tx, this.X + 1.5);
      tx = clamp(tx, this.X - T.ex + 0.6, this.X + T.ex - 0.6); tz = clamp(tz, this.Z - T.ez + 0.6, this.Z + T.ez - 0.6);
      const sp = (side === 0 ? 6.8 : 4.8 + 2.4 * m.R.skill) * dt, dx = tx - who.x, dz = tz - who.z, dd = Math.hypot(dx, dz);
      if (dd > 0.03) { const k = Math.min(dd, sp) / dd; who.x += dx * k; who.z += dz * k; }
      if (side === 0) Player.h = Math.PI / 2;
    }
    // and they play it when it's there (better players miss less)
    const d = this.canHit(side);
    if (d !== false && b && !b.tried) {
      if (side === 1 && Math.random() < (1 - m.R.skill) * 0.16) { b.tried = true; return; }
      this.hit(side, d);
    }
  },
  pedAi(p, dt) {
    const v = p.tn; if (!v) { p.state = 'idle'; return; }
    p.wantH = this.m ? -Math.PI / 2 : Math.atan2(Player.x - p.x, Player.z - p.z);
    const a = p.anim;
    if (v.poseT > 0) { v.poseT -= dt; a.over = v.pose; a.overW = clamp(v.poseT / 0.15, 0, 1); }
    else if (this.m) { a.over = POSES.tnReady; a.overW = 0.6; }
    else a.overW = 0;
  },
  // a racket in the right hand: along the forearm, out past the wrist
  hold(r, who) {
    if (!who || who.removed || !who.rig || !who.rig.pts) { r.visible = false; return; }
    const J = who.rig.pts, ex = J[J_ELR * 3], ey = J[J_ELR * 3 + 1], ez = J[J_ELR * 3 + 2], wx = J[J_WRR * 3], wy = J[J_WRR * 3 + 1], wz = J[J_WRR * 3 + 2];
    const dx = wx - ex, dy = wy - ey, dz = wz - ez, L = Math.hypot(dx, dy, dz) || 1;
    r.position.set(wx + dx / L * 0.05, wy + dy / L * 0.05, wz + dz / L * 0.05);
    r.quaternion.setFromUnitVectors(_tnUp, _tnDir.set(dx / L, dy / L, dz / L));
    r.visible = true;
  },
  // ---------- the score ----------
  call() {
    const m = this.m, [a, b] = m.pts, N = ['0', '15', '30', '40'];
    if (a >= 3 && b >= 3) return a === b ? 'deuce' : `advantage ${a > b ? 'you' : m.R.name}`;
    return a === 0 && b === 0 ? 'love all' : `${N[a]}–${N[b]}`;
  },
  pointTo(w, why) {
    const m = this.m, b = this.ball; if (b) b.done = true;
    m.pts[w]++; m.phase = 'point'; m.wait = 1.7; m.again = false;
    const [a, c] = m.pts, R = m.R;
    if (Math.max(a, c) >= 4 && Math.abs(a - c) >= 2) {
      m.games[w]++; m.pts = [0, 0]; m.server = 1 - m.server; m.serveN = 1;
      if (m.games[w] >= TENNIS.games) { m.wait = 2; m.over = w; }
      HUD.toast(`${w === 0 ? 'Your game' : `${R.name}'s game`} · ${m.games[0]} – ${m.games[1]}`);
      if (w === 0) Audio.pass && Audio.pass();
    } else HUD.toast(`${w === 0 ? 'Your point' : `${R.name}'s point`}${why ? ` (${why})` : ''} · ${this.call()}`);
    m.serveN = 1;
    if (this.foe && w === 1) this.foe.waveT = 0.8;
  },
  next() {
    const m = this.m;
    if (m.over !== undefined) { this.end(m.over, 'won'); return; }
    if (m.again) { m.again = false; const s = m.serveN; this.setPoint(); m.serveN = s; return; }
    this.setPoint();
  },
  end(winner, how) {
    const m = this.m; if (!m) return;
    this.m = null; this.ball = null; this.ballMesh.visible = false; this.ring.visible = false; HUD.mission(null);
    if (this.foe && !this.foe.removed) { this.foe.tn.poseT = 0; const h = this.foe.tn.home; this.foe.x = h.x; this.foe.z = h.z; }
    const S = this.S(), R = m.R;
    if (winner === 0) {
      Game.addCash(TENNIS.stake * 2); S.won++;
      const i = TN_RIVALS.indexOf(R); if (i + 1 > S.beat) S.beat = i + 1;
      HUD.big('Game, set and match', `You beat ${R.name} ${m.games[0]} – ${m.games[1]} · +${fmtMoney(TENNIS.stake)}`, 'good'); Audio.pass && Audio.pass();
      if (i === TN_RIVALS.length - 1 && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `Beat ${R.name} at Mirador Park, the best player at the club 🎾 ${m.games[0]}–${m.games[1]}`, likes: 140 });
    } else if (how === 'quit') HUD.toast(`You walked off: ${R.name} keeps the ${fmtMoney(TENNIS.stake)}`);
    else if (how === 'gone') HUD.toast('The game\'s off');
    else { HUD.big(`${R.name} wins the set`, `${m.games[1]} – ${m.games[0]}`, 'bad'); Audio.fail && Audio.fail(); }
  },
  blips() {
    if (!this.mesh || !this.open()) return [];
    return [{ x: this.X, z: this.Z, glyph: '🎾', color: '#d8f03a', small: true, name: 'Mirador Park tennis', desc: `By day: a set with one of the club's regulars, ${fmtMoney(TENNIS.stake)} on it` }];
  },
};
const _tnUp = new THREE.Vector3(0, 1, 0), _tnDir = new THREE.Vector3();
