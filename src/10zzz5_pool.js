// ============================================================
// V197: pool at home. The table in the upstairs lounge is a real one now: sixteen balls racked on the felt. E at it
// and your partner racks them up for a game of eight-ball. A and D (Shift for fine) to line up the cue, a line on the
// felt showing where the cue ball goes and the ghost ball where it meets the first ball; hold Space and the power
// swings up and back, let go to strike. The balls roll, click off each other and the cushions, and drop. Pot one and
// that's your group (solids or stripes); keep potting yours and it's still your shot; miss and it's theirs, and they
// play it properly. Scratch (the cue ball down, or nothing hit, or theirs hit first) and the other player has it. Clear
// your group and sink the eight to win; sink the eight early and you've lost. Q walks away.
// ============================================================
const POOL = { X0: 253.32, X1: 255.68, Z0: -187.08, Z1: -185.92, r: 0.028, fric: 0.85, rest: 0.95, cush: 0.78, maxV: 4.2 };
const POOL_COL = ['#f6f4ef', '#f2c230', '#2d4fa1', '#c0392b', '#5a2a7a', '#e8762a', '#1f7a4a', '#7a1a1a', '#141414', '#f2c230', '#2d4fa1', '#c0392b', '#5a2a7a', '#e8762a', '#1f7a4a', '#7a1a1a'];
POSES.poolAim = mkPose({ bodyPitch: 1.0, hipY: -0.06, kFl0: 0.25, kFl1: 0.15, lFl0: -0.55, lFl1: -0.1, aFl0: -1.2, aAb0: 0.25, eFl0: -0.2, aFl1: -0.5, aAb1: -0.2, eFl1: -1.4, nX: -0.8 });
const Pool = {
  balls: [], on: null, mesh: null,
  S() { return Save.d.pool || (Save.d.pool = { games: 0, wins: 0 }); },
  ty() { return EST.UY + 0.812; },
  pockets() { const P = POOL, xm = (P.X0 + P.X1) / 2; return [[P.X0, P.Z0, 0.058], [P.X1, P.Z0, 0.058], [P.X0, P.Z1, 0.058], [P.X1, P.Z1, 0.058], [xm, P.Z0, 0.05], [xm, P.Z1, 0.05]]; },
  init() {
    if (typeof EST === 'undefined') return;
    // the balls: solids and the eight plain, the stripes with a white band round them (their colour on the rest)
    const stripeTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#000'; g.fillRect(0, 0, 64, 9); g.fillRect(0, 23, 64, 9); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const geo = new THREE.SphereGeometry(POOL.r, 18, 12);
    const solidM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.05 });
    // (a stripe: the white band in the middle, the ball's colour top and bottom: the colour goes on through a shader tweak)
    const stripeM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.05, map: stripeTex });
    stripeM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_MAP\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.95, 0.92), texture2D(map, vMapUv).r);\n#endif'); };
    this.mS = new THREE.InstancedMesh(geo, solidM, 9); this.mT = new THREE.InstancedMesh(geo, stripeM, 7);
    for (const m of [this.mS, this.mT]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }
    const C = new THREE.Color();
    for (let n = 0; n < 16; n++) { const st = n >= 9; (st ? this.mT : this.mS).setColorAt(st ? n - 9 : n, C.set(POOL_COL[n])); }
    // the cue (in your hands while you play) and the aiming line
    const cue = this.cue = new THREE.Group();
    cue.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.014, 1.45, 8).translate(0, -0.725, 0), new THREE.MeshStandardMaterial({ color: 0xc89a5a, roughness: 0.5 })));
    cue.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.016, 0.45, 8).translate(0, -1.25, 0), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.6 })));
    cue.visible = false; scene.add(cue);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
    this.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); this.line.frustumCulled = false; this.line.visible = false; scene.add(this.line);
    this.ghost = new THREE.Mesh(new THREE.RingGeometry(POOL.r * 0.85, POOL.r, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }));
    this.ghost.visible = false; scene.add(this.ghost);
    this.rack();
  },
  // the triangle at the foot spot, the eight in the middle, a solid and a stripe in the back corners; the cue ball on the head spot
  rack() {
    const P = POOL, L = P.X1 - P.X0, zc = (P.Z0 + P.Z1) / 2, ax = P.X0 + L * 0.73, d = P.r * 2.02;
    const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 14, 6, 15, 7];
    this.balls = [{ n: 0, x: P.X0 + L * 0.25, z: zc, vx: 0, vz: 0, in: false }];
    let k = 0;
    for (let row = 0; row < 5; row++) for (let j = 0; j <= row; j++) this.balls.push({ n: order[k++], x: ax + row * d * 0.866, z: zc + (j - row / 2) * d, vx: 0, vz: 0, in: false });
    this.balls.sort((a, b) => a.n - b.n);
    this.draw();
  },
  draw() {
    const M = this.M || (this.M = new THREE.Matrix4()), y = this.ty() + POOL.r;
    for (const b of this.balls) {
      const st = b.n >= 9, m = st ? this.mT : this.mS, i = st ? b.n - 9 : b.n;
      b.rx = (b.rx || 0) + (b.vz || 0) * 0.016 / POOL.r; b.rz = (b.rz || 0) - (b.vx || 0) * 0.016 / POOL.r;
      if (b.in) M.makeScale(0.0001, 0.0001, 0.0001).setPosition(b.x, y - 0.3, b.z);
      else { M.makeRotationFromEuler(_poolE.set(b.rx, 0, b.rz)); M.setPosition(b.x, y, b.z); }
      m.setMatrixAt(i, M);
    }
    this.mS.instanceMatrix.needsUpdate = true; this.mT.instanceMatrix.needsUpdate = true;
  },
  // ---------- at the table ----------
  near() { const P = Player; if (this.on || P.vehicle || P.state !== 'foot' || Acts.cur || !upstairs(P.y)) return false; return P.x > POOL.X0 - 1.4 && P.x < POOL.X1 + 1.4 && P.z > POOL.Z0 - 1.3 && P.z < POOL.Z1 + 1.3; },
  prompt(key) { return this.near() ? `${key('E')} Rack them up: eight-ball against ${Duo.them()}` : null; },
  interact() {
    if (!this.near()) return false;
    const P = Player;
    if (!Acts.start({ name: 'Pool', smooth: true, steps: [{ label: 'Eight-ball', dur: 1e9, x: P.x, z: P.z, h: P.h, y: EST.UY, noSkip: () => true,
      drive: (a, dt) => { this.tick(a, dt); return 0; },
      prompt: (k) => this.on && this.on.turn === 'me' && !this.on.rolling ? `${k('A')}/${k('D')} Aim (Shift: fine) · hold ${k('Space')} for power, let go to strike · ${k('Q')} Walk away` : `${this.on && this.on.turn === 'them' ? `${Duo.them()}'s shot` : 'Rolling…'} · ${k('Q')} Walk away` }], done: () => this.stop() })) return true;
    this.start();
    return true;
  },
  start() {
    this.rack();
    const P = POOL;
    const c0 = this.balls[0];
    this.on = { turn: 'me', groups: { me: null, them: null }, aim: Math.atan2(P.X0 + (P.X1 - P.X0) * 0.73 - c0.x, (P.Z0 + P.Z1) / 2 - c0.z), pow: 0, powT: 0, charging: false, rolling: false, shot: null, think: 0, over: 0, msg: '', camT: 0, breakShot: true };
    this.S().games++;
    // (your partner, at the far end)
    const them = this.them = Peds.spawnAt(P.X1 + 0.9, (P.Z0 + P.Z1) / 2 + 0.6, { tag: 'pool', noMind: true, force: true, h: -Math.PI / 2, look: Duo.look ? Duo.look() : undefined });
    if (them) { them.state = 'guard'; them.y = EST.UY; them.fixY = EST.UY; }
    this.cue.visible = true;
    HUD.toast(`${Duo.them()} racks them up. Your break`);
    this.mission();
  },
  mission() {
    const G = this.on; if (!G) return;
    const left = (g) => g ? this.balls.filter(b => !b.in && this.groupOf(b.n) === g).length : null;
    const me = G.groups.me ? `you: ${G.groups.me}s (${left(G.groups.me)} left)` : 'groups open';
    HUD.mission(`Eight-ball · ${Duo.them()}`, `${me}${G.msg ? ` · ${G.msg}` : ''}`);
  },
  groupOf(n) { return n === 0 ? 'cue' : n === 8 ? 'eight' : n < 8 ? 'solid' : 'stripe'; },
  cleared(g) { return !!g && !this.balls.some(b => !b.in && this.groupOf(b.n) === g); },
  key(code) {
    const G = this.on; if (!G) return false;
    if (code === 'KeyQ') { if (Acts.cur) Acts.finish(false); return true; }
    if (code === 'Space' || /^(Arrow(Left|Right)|Key[AD])$/.test(code)) return true;
    return false;
  },
  tick(a, dt) {
    const G = this.on; if (!G) return;
    const cueB = this.balls[0], K = Input.keys;
    if (G.over) { G.over += dt; if (G.over > 3 && Acts.cur) { Acts.finish(false); return; } }
    if (G.rolling) { for (let k = 0; k < 16; k++) this.step(dt / 16); if (!this.balls.some(b => !b.in && Math.hypot(b.vx, b.vz) > 0.004)) this.settle(); }
    else if (!G.over && G.turn === 'me') {
      const fine = K.has('ShiftLeft') || K.has('ShiftRight');
      G.aim += ((K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0) - (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0)) * (fine ? 0.18 : 0.9) * dt;
      const sp = K.has('Space');
      if (sp) { G.charging = true; G.powT += dt; G.pow = 1 - Math.abs(1 - ((G.powT * 0.9) % 2)); }
      else if (G.charging) { G.charging = false; this.strike(G.aim, Math.max(0.05, G.pow)); G.powT = 0; }
    } else if (!G.over && G.turn === 'them') {
      if ((G.think -= dt) <= 0) { const s = this.plan(); this.strike(s.aim, s.pow); }
    }
    // you (or them) at the cue ball, the cue lined up; the line and the ghost ball while you aim
    const showAim = !G.rolling && !G.over && G.turn === 'me';
    const fx = Math.sin(G.aim), fz = Math.cos(G.aim), P = Player;
    if (G.turn === 'me' || G.rolling) {
      let sx = cueB.x - fx * 0.95, sz = cueB.z - fz * 0.95;
      sx = clamp(sx, POOL.X0 - 1.25, POOL.X1 + 1.25); sz = clamp(sz, POOL.Z0 - 1.15, POOL.Z1 + 1.15);
      if (sx > POOL.X0 - 0.3 && sx < POOL.X1 + 0.3 && sz > POOL.Z0 - 0.3 && sz < POOL.Z1 + 0.3) { const ex = Math.min(sx - (POOL.X0 - 0.35), POOL.X1 + 0.35 - sx), ez = Math.min(sz - (POOL.Z0 - 0.35), POOL.Z1 + 0.35 - sz); if (ex < ez) sx = sx < (POOL.X0 + POOL.X1) / 2 ? POOL.X0 - 0.35 : POOL.X1 + 0.35; else sz = sz < (POOL.Z0 + POOL.Z1) / 2 ? POOL.Z0 - 0.35 : POOL.Z1 + 0.35; }
      if (!G.rolling) { P.x = damp(P.x, sx, 6, dt); P.z = damp(P.z, sz, 6, dt); P.h = G.aim; }
    }
    a.over = POSES.poolAim; a.overW = G.turn === 'me' && !G.rolling ? 1 : 0.3;
    // (looking down the cue, you're out of your own way: the view's from your eyes)
    const hide = G.turn === 'me' && !G.rolling && !G.over;
    if (hide && P.slot >= 0) { Humans.release(P.slot); P.slot = -1; } else if (!hide && P.slot < 0) P.slot = Humans.alloc(P.look);
    const pull = G.charging ? 0.05 + G.pow * 0.2 : 0.06, y = this.ty() + POOL.r + 0.01;
    this.cue.visible = !G.over && (G.turn === 'me' || G.rolling) && !cueB.in;
    this.cue.position.set(cueB.x - fx * pull, y + 0.03, cueB.z - fz * pull);
    this.cue.quaternion.setFromUnitVectors(_poolUp, _poolDir.set(-fx, 0.12, -fz).normalize());
    this.line.visible = this.ghost.visible = showAim && !cueB.in;
    if (showAim) {
      const hit = this.trace(cueB.x, cueB.z, fx, fz), p = this.line.geometry.attributes.position;
      p.setXYZ(0, cueB.x, y - 0.02, cueB.z); p.setXYZ(1, hit.x, y - 0.02, hit.z); p.needsUpdate = true;
      this.ghost.position.set(hit.x, this.ty() + 0.003, hit.z);
    }
    this.draw();
    if ((G.hud = (G.hud || 0) - dt) <= 0) { G.hud = 0.3; this.mission(); }
  },
  // where the cue ball along this line first meets a ball (its centre there: the ghost ball), or a cushion
  trace(x, z, fx, fz) {
    const P = POOL, r2 = (2 * P.r) ** 2;
    let best = 9;
    for (const b of this.balls) {
      if (b.n === 0 || b.in) continue;
      const lx = b.x - x, lz = b.z - z, t = lx * fx + lz * fz; if (t <= 0) continue;
      const q = lx * lx + lz * lz - t * t; if (q > r2) continue;
      const tt = t - Math.sqrt(r2 - q); if (tt < best) best = tt;
    }
    const tx = fx > 0 ? (P.X1 - P.r - x) / fx : fx < 0 ? (P.X0 + P.r - x) / fx : 9, tz = fz > 0 ? (P.Z1 - P.r - z) / fz : fz < 0 ? (P.Z0 + P.r - z) / fz : 9;
    best = Math.min(best, tx, tz);
    return { x: x + fx * best, z: z + fz * best, t: best };
  },
  strike(aim, pow) {
    const G = this.on, c = this.balls[0], v = (0.35 + pow * (POOL.maxV - 0.35)) * (G.breakShot ? 1.35 : 1);
    c.vx = Math.sin(aim) * v; c.vz = Math.cos(aim) * v;
    G.rolling = true; G.shot = { first: null, potted: [], by: G.turn }; G.aim = aim; G.msg = '';
    Audio.hit && Audio.hit(0.04 + pow * 0.08, c.x, c.z);
  },
  // the felt: rolling friction, the cushions (but not across a pocket's mouth), the pockets, ball on ball
  step(h) {
    const P = POOL, B = this.balls, r = P.r, xm = (P.X0 + P.X1) / 2, G = this.on, pk = this.pockets();
    for (const b of B) {
      if (b.in) continue;
      const sp = Math.hypot(b.vx, b.vz);
      if (sp > 0) { const k = Math.max(0, sp - P.fric * h) / sp; b.vx *= k; b.vz *= k; }
      b.x += b.vx * h; b.z += b.vz * h;
      for (const [px, pz, pr] of pk) if ((b.x - px) ** 2 + (b.z - pz) ** 2 < pr * pr) { b.in = true; b.vx = b.vz = 0; if (G && G.shot) G.shot.potted.push(b.n); Audio.hit && Audio.hit(0.05, b.x, b.z); break; }
      if (b.in) continue;
      const nearCornerZ = Math.min(Math.abs(b.z - P.Z0), Math.abs(b.z - P.Z1)) < 0.075, nearCornerX = Math.min(Math.abs(b.x - P.X0), Math.abs(b.x - P.X1)) < 0.075, nearSide = Math.abs(b.x - xm) < 0.06;
      if (!nearCornerZ) { if (b.x < P.X0 + r) { b.x = P.X0 + r; b.vx = -b.vx * P.cush; } else if (b.x > P.X1 - r) { b.x = P.X1 - r; b.vx = -b.vx * P.cush; } }
      if (!nearCornerX && !nearSide) { if (b.z < P.Z0 + r) { b.z = P.Z0 + r; b.vz = -b.vz * P.cush; } else if (b.z > P.Z1 - r) { b.z = P.Z1 - r; b.vz = -b.vz * P.cush; } }
      // (through a pocket's mouth and past it: it's down)
      if (b.x < P.X0 - r || b.x > P.X1 + r || b.z < P.Z0 - r || b.z > P.Z1 + r) { b.in = true; b.vx = b.vz = 0; if (G && G.shot) G.shot.potted.push(b.n); }
    }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; if (a.in || b.in) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d >= 2 * r || d === 0) continue;
      const nx = dx / d, nz = dz / d, rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      const o = (2 * r - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
      if (rv > 0) { const J = rv * (1 + P.rest) / 2; a.vx -= J * nx; a.vz -= J * nz; b.vx += J * nx; b.vz += J * nz; if (rv > 0.15) Audio.click && Audio.click(Math.min(0.6, rv * 0.25), 3.2); }
      if (G && G.shot && G.shot.first === null && (a.n === 0 || b.n === 0)) G.shot.first = a.n === 0 ? b.n : a.n;
    }
  },
  // everything's stopped: the rules
  settle() {
    const G = this.on, S = G.shot, me = S.by, other = me === 'me' ? 'them' : 'me', P = POOL;
    G.rolling = false;
    const potted = S.potted.filter(n => n !== 0), scratch = S.potted.includes(0), own = G.groups[me];
    const firstOk = S.first !== null && (!own ? S.first !== 8 : (this.groupOf(S.first) === own || (S.first === 8 && this.cleared(own))));
    let foul = scratch || S.first === null || (!G.breakShot && !firstOk);
    G.breakShot = false;
    const who = me === 'me' ? 'You' : Duo.them();
    if (potted.includes(8)) {
      const win = !foul && own && this.cleared(own);
      return this.finish(win ? me : other, win ? `${who} sink${me === 'me' ? '' : 's'} the eight` : `${who} sink${me === 'me' ? '' : 's'} the eight early`);
    }
    if (!own && !foul && potted.length) { const g = this.groupOf(potted[0]); G.groups[me] = g; G.groups[other] = g === 'solid' ? 'stripe' : 'solid'; HUD.toast(`${who === 'You' ? 'You\'re' : `${who}'s`} on ${g}s`); }
    const mine = G.groups[me], keep = !foul && potted.some(n => this.groupOf(n) === mine);
    if (scratch) { const c = this.balls[0]; c.in = false; c.x = P.X0 + (P.X1 - P.X0) * 0.25; c.z = (P.Z0 + P.Z1) / 2; c.vx = c.vz = 0; for (const b of this.balls) if (b.n && !b.in && Math.hypot(b.x - c.x, b.z - c.z) < 2 * P.r) c.z += 3 * P.r; }
    G.msg = foul ? (scratch ? `${who}: scratch` : `${who}: foul`) : keep ? `${who}: still at the table` : `${who}: missed`;
    G.turn = keep ? me : other;
    if (G.turn === 'them') G.think = rand(1.4, 2.4);
    this.mission();
  },
  finish(winner, why) {
    const G = this.on; G.over = 0.001; G.turn = null;
    const S = this.S(); if (winner === 'me') S.wins++;
    HUD.big(winner === 'me' ? 'You win' : `${Duo.them()} wins`, why, winner === 'me' ? 'good' : 'bad');
    winner === 'me' ? (Audio.pass && Audio.pass()) : (Audio.fail && Audio.fail());
  },
  // their shot: the easiest one going for one of theirs (a clear line to it, a clear line from it to a pocket, not
  // too thin a cut), with a hand that isn't perfect; nothing on, a safe tap at one of theirs
  plan() {
    const G = this.on, c = this.balls[0], P = POOL, own = G.groups.them, r = P.r;
    const mine = this.balls.filter(b => b.n && !b.in && (own ? (this.groupOf(b.n) === own || (b.n === 8 && this.cleared(own))) : b.n !== 8));
    const clear = (x0, z0, x1, z1, skip) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1; for (const b of this.balls) { if (b.in || skip.includes(b)) continue; const t = ((b.x - x0) * dx + (b.z - z0) * dz) / (L * L); if (t <= 0 || t >= 1) continue; const qx = x0 + dx * t - b.x, qz = z0 + dz * t - b.z; if (qx * qx + qz * qz < (2 * r) ** 2) return false; } return true; };
    let best = null;
    for (const b of mine) for (const [px, pz] of this.pockets()) {
      const tx = px - b.x, tz = pz - b.z, tl = Math.hypot(tx, tz); if (tl < 0.01) continue;
      const gx = b.x - tx / tl * 2 * r, gz = b.z - tz / tl * 2 * r;
      const ax = gx - c.x, az = gz - c.z, al = Math.hypot(ax, az); if (al < 0.01) continue;
      const cut = Math.acos(clamp((ax * tx + az * tz) / (al * tl), -1, 1)); if (cut > 1.2) continue;
      if (!clear(c.x, c.z, gx, gz, [c, b]) || !clear(b.x, b.z, px, pz, [b])) continue;
      const score = cut * 1.5 + (al + tl) * 0.6;
      if (!best || score < best.score) best = { score, aim: Math.atan2(ax, az), pow: clamp(0.25 + (al + tl) * 0.28, 0.25, 0.8) };
    }
    if (!best) { const b = mine.sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z))[0]; best = b ? { aim: Math.atan2(b.x - c.x, b.z - c.z), pow: 0.3 } : { aim: rand(0, TAU), pow: 0.3 }; }
    best.aim += rand(-0.02, 0.02);
    if (G.breakShot) best = { aim: Math.atan2((P.X0 + (P.X1 - P.X0) * 0.73) - c.x, (P.Z0 + P.Z1) / 2 - c.z) + rand(-0.01, 0.01), pow: 1 };
    return best;
  },
  // (looking down the cue while you aim; over the table while the balls run)
  camera(dt) {
    const G = this.on; if (!G) return false;
    const c = this.balls[0], y = this.ty(), cam = camera.position;
    let tx, ty, tz, lx, ly, lz;
    if (G.turn === 'me' && !G.rolling && !G.over) { const fx = Math.sin(G.aim), fz = Math.cos(G.aim); tx = c.x - fx * 1.0; ty = y + 0.55; tz = c.z - fz * 1.0; lx = c.x + fx * 0.6; ly = y; lz = c.z + fz * 0.6; }
    else { tx = (POOL.X0 + POOL.X1) / 2; ty = y + 2.2; tz = POOL.Z0 - 1.1; lx = tx; ly = y; lz = (POOL.Z0 + POOL.Z1) / 2; }
    const k = 1 - Math.exp(-6 * dt); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k;
    camera.lookAt(lx, ly, lz);
    if (Math.abs(camera.fov - 55) > 0.05) { camera.fov = 55; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    return true;
  },
  stop() {
    if (Player.slot < 0) Player.slot = Humans.alloc(Player.look);
    this.on = null; this.cue.visible = false; this.line.visible = false; this.ghost.visible = false; HUD.mission(null);
    if (this.them && !this.them.removed) this.them.remove(); this.them = null;
    this.rack();
  },
};
const _poolE = new THREE.Euler(), _poolUp = new THREE.Vector3(0, -1, 0), _poolDir = new THREE.Vector3();
