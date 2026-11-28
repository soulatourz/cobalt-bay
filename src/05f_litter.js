// ============================================================
// V140: litter and leaves on the move. Around you on the street lie a few dozen bits: dry leaves, a sheet of
// newspaper, a sweet wrapper, a plastic bag. When the wind gusts they skitter along the ground, tumble and lift; a car
// going by fast throws them up in its wake; run through them and they scatter. In the rain they lie wet and flat and
// stay put. Each comes back somewhere ahead of you once you've left it behind. None indoors.
// ============================================================
const LITTER = { N: 72, R: 26 };
// size (across, along), how easily the wind takes it (bigger: easier), how slowly it falls, colours
const LITTER_KINDS = [
  { k: 'leaf', w: 0.075, l: 0.1, take: 1.0, fall: 0.9, n: 34, cols: [[0.42, 0.26, 0.1], [0.55, 0.38, 0.12], [0.36, 0.3, 0.12], [0.6, 0.5, 0.2], [0.3, 0.2, 0.1]] },
  { k: 'paper', w: 0.21, l: 0.28, take: 0.75, fall: 0.6, n: 14, cols: [[0.86, 0.85, 0.8], [0.78, 0.77, 0.72], [0.9, 0.88, 0.84]] },
  { k: 'wrap', w: 0.11, l: 0.07, take: 0.85, fall: 0.8, n: 16, cols: [[0.8, 0.12, 0.1], [0.1, 0.3, 0.7], [0.9, 0.7, 0.1], [0.15, 0.55, 0.25], [0.85, 0.85, 0.85]] },
  { k: 'bag', w: 0.3, l: 0.34, take: 1.2, fall: 0.35, n: 8, cols: [[0.92, 0.92, 0.9], [0.82, 0.84, 0.86], [0.25, 0.25, 0.27]] },
];
const Litter = {
  list: [], im: null, gust: 0, gustTo: 0, gustT: 0,
  init() {
    const g = new THREE.PlaneGeometry(1, 1, 1, 1); g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(g, m, LITTER.N);
    im.count = 0; im.receiveShadow = true; im.frustumCulled = false;
    let i = 0;
    for (const K of LITTER_KINDS) for (let j = 0; j < K.n && i < LITTER.N; j++, i++) {
      const c = pick(K.cols), sh = rand(0.85, 1.1);
      this.list.push({ i, K, x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, yaw: rand(0, TAU), rx: 0, rz: 0, spin: 0, s: rand(0.8, 1.25), col: [c[0] * sh, c[1] * sh, c[2] * sh], live: false });
      im.setColorAt(i, _col.setRGB(c[0] * sh, c[1] * sh, c[2] * sh));
    }
    scene.add(im); this.im = im;
  },
  // somewhere on open ground near you (ahead of you when one's coming back), not in a wall, not in the sea
  spawn(it, ahead) {
    const cx = camera.position.x, cz = camera.position.z;
    const fx = -camera.matrixWorld.elements[8], fz = -camera.matrixWorld.elements[10], fa = Math.atan2(fx, fz);
    for (let t = 0; t < 8; t++) {
      const a = ahead ? fa + rand(-1.1, 1.1) : rand(0, TAU), d = ahead ? rand(LITTER.R * 0.5, LITTER.R) : rand(2, LITTER.R);
      const x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d, gy = groundHeight(x, z);
      if (gy < -0.3 || !pointFree(x, z, 0.15)) continue;
      Object.assign(it, { x, z, y: gy + 0.012, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, spin: 0, yaw: rand(0, TAU), live: true });
      return true;
    }
    it.live = false; return false;
  },
  update(dt) {
    if (!this.im) return;
    if ((World.indoor || 0) > 0.5 || Game.state !== 'play') { this.im.count = Game.state === 'play' ? 0 : this.im.count; return; }
    dt = Math.min(dt, 0.05);
    const W = typeof Weather !== 'undefined' ? Weather : { wind: 0.15, windA: 0.6, wet: 0 };
    // the gusts: a lull, then a puff that comes up and dies away
    if ((this.gustT -= dt) < 0) { this.gustTo = this.gustTo > 0.2 ? 0 : rand(0.4, 1); this.gustT = this.gustTo > 0 ? rand(1.2, 3) : rand(2, 7); }
    this.gust += (this.gustTo - this.gust) * Math.min(1, dt * 1.6);
    const wa = W.windA + Math.sin((Game.time || 0) * 0.13) * 0.4, wx = Math.sin(wa), wz = Math.cos(wa);
    const wind = (0.3 + W.wind) * this.gust, stuck = W.wet > 0.45;
    const cx = camera.position.x, cz = camera.position.z, R2 = (LITTER.R + 6) ** 2;
    // (what's going by fast near the camera: cars throw it up in their wake)
    const cars = [];
    for (const v of Vehicles.list) if (!v.removed && Math.abs(v.speed || 0) > 6 && (v.cx - cx) ** 2 + (v.cz - cz) ** 2 < R2) cars.push(v);
    const P = Player, run = P.state === 'foot' && (P.sprinting || (P.speed || 0) > 3);
    for (const it of this.list) {
      if (!it.live || (it.x - cx) ** 2 + (it.z - cz) ** 2 > R2) { this.spawn(it, it.live); continue; }
      const K = it.K, gy = groundHeight(it.x, it.z), onG = it.y <= gy + 0.02;
      let fx = 0, fz = 0, up = 0;
      if (!stuck) {
        const w = wind * K.take;
        if (w > 0.3) { fx += wx * w * 2.2; fz += wz * w * 2.2; if (w > 0.6 && Math.random() < dt * 1.5 * K.take) up += w * rand(0.8, 2); }
        for (const v of cars) {
          const dx = it.x - v.cx, dz = it.z - v.cz, d = Math.hypot(dx, dz);
          if (d < 4.5) { const s = Math.abs(v.speed) * (1 - d / 4.5) * K.take, hx = Math.sin(v.h) * Math.sign(v.speed), hz = Math.cos(v.h) * Math.sign(v.speed); fx += (hx * 0.7 + dx / (d || 1) * 0.3) * s * 1.4; fz += (hz * 0.7 + dz / (d || 1) * 0.3) * s * 1.4; if (Math.random() < dt * 6) up += s * 0.25; }
        }
        if (run) { const dx = it.x - P.x, dz = it.z - P.z, d = Math.hypot(dx, dz); if (d < 0.8) { fx += dx / (d || 1) * 6 * K.take; fz += dz / (d || 1) * 6 * K.take; up += 1.2 * K.take; } }
      }
      // (pushed toward the wind's speed; on the ground it drags, in the air it drifts)
      const drag = onG ? 3.2 : 1.1;
      it.vx += (fx - it.vx * drag) * dt; it.vz += (fz - it.vz * drag) * dt;
      if (up > 0 && onG) it.vy = Math.max(it.vy, Math.min(up, 3.5));
      it.vy = Math.max(it.vy - 9.8 * dt, -K.fall * 1.5);
      const nx = it.x + it.vx * dt, nz = it.z + it.vz * dt;
      if (pointFree(nx, nz, 0.05)) { it.x = nx; it.z = nz; } else { it.vx *= -0.2; it.vz *= -0.2; }
      it.y = Math.max(groundHeight(it.x, it.z) + 0.012, it.y + it.vy * dt);
      if (it.y <= groundHeight(it.x, it.z) + 0.013) it.vy = 0;
      // (tumbling while it moves; flat again when it settles)
      const sp = Math.hypot(it.vx, it.vz);
      if (sp > 0.25 || it.y > gy + 0.05) { it.spin += dt * (sp * 3 + (it.y - gy) * 6); it.rx = Math.sin(it.spin * 1.3) * Math.min(1.2, sp * 0.4 + (it.y - gy)); it.rz = Math.cos(it.spin * 0.9) * Math.min(1.2, sp * 0.3 + (it.y - gy)); it.yaw += dt * sp * 0.8; }
      else { it.rx *= Math.max(0, 1 - dt * 6); it.rz *= Math.max(0, 1 - dt * 6); }
    }
    let n = 0;
    for (const it of this.list) {
      if (!it.live) continue;
      setInst(this.im, n, it.x, it.y, it.z, it.yaw, it.K.w * it.s, 1, it.K.l * it.s, it.rx, it.rz);
      const dk = stuck ? 0.7 : 1;
      this.im.setColorAt(n, _col.setRGB(it.col[0] * dk, it.col[1] * dk, it.col[2] * dk));
      n++;
    }
    this.im.count = n; this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true;
  },
};
