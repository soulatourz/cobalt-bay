// ============================================================
// V140: litter and leaves on the move. Around you on the street lie a few dozen bits: dry leaves, a sheet of
// newspaper, a sweet wrapper, a plastic bag. When the wind gusts they skitter along the ground, tumble and lift; a car
// going by fast throws them up in its wake; run through them and they scatter. In the rain they lie wet and flat and
// stay put. Each comes back somewhere ahead of you once you've left it behind. None indoors.
// ============================================================
const LITTER = { N: 90, R: 20 };
// size (across, along), how easily the wind takes it (bigger: easier), how slowly it falls, colours
const LITTER_KINDS = [
  { k: 'leaf', w: 0.09, l: 0.12, take: 1.0, fall: 0.9, n: 44, cell: [0, 0], cols: [[0.42, 0.26, 0.1], [0.55, 0.38, 0.12], [0.36, 0.3, 0.12], [0.6, 0.5, 0.2], [0.3, 0.2, 0.1]] },
  { k: 'paper', w: 0.24, l: 0.32, take: 0.75, fall: 0.6, n: 18, cell: [0.5, 0], cols: [[0.86, 0.85, 0.8], [0.78, 0.77, 0.72], [0.9, 0.88, 0.84]] },
  { k: 'wrap', w: 0.13, l: 0.08, take: 0.85, fall: 0.8, n: 18, cell: [0, 0.5], cols: [[0.8, 0.12, 0.1], [0.1, 0.3, 0.7], [0.9, 0.7, 0.1], [0.15, 0.55, 0.25], [0.85, 0.85, 0.85]] },
  { k: 'bag', w: 0.32, l: 0.36, take: 1.2, fall: 0.35, n: 10, cell: [0.5, 0.5], cols: [[0.92, 0.92, 0.9], [0.82, 0.84, 0.86], [0.25, 0.25, 0.27]] },
];
const Litter = {
  list: [], im: null, gust: 0, gustTo: 0, gustT: 0,
  init() {
    // a crumpled sheet (a 4 x 4 grid, each point lifted or pressed a little), lying flat
    const g = new THREE.PlaneGeometry(1, 1, 4, 4); g.rotateX(-Math.PI / 2);
    { const p = g.attributes.position, R = mulberry32(77); for (let i = 0; i < p.count; i++) { const e = Math.abs(p.getX(i)) > 0.49 || Math.abs(p.getZ(i)) > 0.49; p.setY(i, (R() - 0.35) * (e ? 0.03 : 0.018)); } g.computeVertexNormals(); }
    // what each is: a 2 x 2 sheet of pictures (a leaf, a page of newspaper, a sweet wrapper, a plastic bag)
    this.atlas = new Float32Array(LITTER.N * 2);
    g.setAttribute('aAtlas', new THREE.InstancedBufferAttribute(this.atlas, 2));
    const m = new THREE.MeshStandardMaterial({ map: this.tex(), color: 0xffffff, roughness: 0.88, side: THREE.DoubleSide, alphaTest: 0.45 });
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute vec2 aAtlas;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vMapUv * 0.5 + aAtlas;\n#endif');
    };
    m.customProgramCacheKey = () => 'litter1';
    const im = new THREE.InstancedMesh(g, m, LITTER.N);
    im.count = 0; im.receiveShadow = true; im.frustumCulled = false;
    let i = 0;
    for (const K of LITTER_KINDS) for (let j = 0; j < K.n && i < LITTER.N; j++, i++) {
      const c = pick(K.cols), sh = rand(0.85, 1.1);
      this.list.push({ i, K, x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, yaw: rand(0, TAU), rx: 0, rz: 0, spin: 0, s: rand(0.8, 1.25), col: [c[0] * sh, c[1] * sh, c[2] * sh], live: false });
      this.atlas[i * 2] = K.cell[0]; this.atlas[i * 2 + 1] = K.cell[1];
      im.setColorAt(i, _col.setRGB(c[0] * sh, c[1] * sh, c[2] * sh));
    }
    scene.add(im); this.im = im;
  },
  // the pictures: a leaf (its outline, a midrib and veins), a newspaper page (columns of print, a photo), a wrapper
  // (a printed band, foil at the ends), a bag (creased, handles)
  tex() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    // leaf (top left; v runs up, so the canvas's bottom half is the atlas's top: drawn at y 128..256 for cell v 0)
    const L = (ox, oy) => {
      g.save(); g.translate(ox + 64, oy + 64); g.rotate(0.5);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(40, -30, 36, 30, 0, 52); g.bezierCurveTo(-36, 30, -40, -30, 0, -56); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -50); g.lineTo(0, 62); g.stroke();
      g.lineWidth = 1.5; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0, k * 12); g.lineTo(22, k * 12 - 10); g.moveTo(0, k * 12); g.lineTo(-22, k * 12 - 10); g.stroke(); }
      g.restore();
    };
    L(0, 128);
    // newspaper (right of it)
    g.fillStyle = '#e9e6dc'; g.fillRect(132, 132, 120, 120);
    g.fillStyle = 'rgba(40,40,40,0.75)'; g.fillRect(140, 138, 104, 9);
    for (let col = 0; col < 3; col++) for (let r = 0; r < 18; r++) { if (col === 0 && r > 3 && r < 10) continue; g.fillStyle = 'rgba(60,60,60,' + (0.35 + (r * 7 % 5) * 0.06) + ')'; g.fillRect(140 + col * 36, 152 + r * 5.4, 30 - (r * 13 % 7), 2.2); }
    g.fillStyle = 'rgba(70,70,70,0.6)'; g.fillRect(140, 172, 30, 30);
    // wrapper (bottom left: atlas v 0.5..1)
    g.fillStyle = '#ddd'; g.fillRect(6, 30, 116, 68);
    g.fillStyle = '#fff'; g.fillRect(24, 34, 80, 60);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(34, 52, 60, 10); g.fillRect(40, 68, 48, 6);
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#bbb' : '#eee'; g.fillRect(6, 30 + k * 8.5, 14, 8.5); g.fillRect(108, 30 + k * 8.5, 14, 8.5); }
    // bag (bottom right)
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(140, 20); g.lineTo(160, 6); g.lineTo(176, 22); g.lineTo(208, 22); g.lineTo(224, 6); g.lineTo(244, 20); g.lineTo(240, 120); g.lineTo(144, 120); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(150 + k * 15, 30); g.lineTo(146 + k * 17, 116); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  // somewhere on open ground near you (ahead of you when one's coming back), not in a wall, not in the sea
  spawn(it, ahead) {
    const cx = camera.position.x, cz = camera.position.z;
    const fx = -camera.matrixWorld.elements[8], fz = -camera.matrixWorld.elements[10], fa = Math.atan2(fx, fz);
    for (let t = 0; t < 8; t++) {
      const a = ahead ? fa + rand(-1.1, 1.1) : rand(0, TAU), d = ahead ? rand(LITTER.R * 0.5, LITTER.R) : 1.5 + Math.pow(Math.random(), 1.3) * (LITTER.R - 1.5);
      const x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d, gy = groundHeight(x, z);
      if (gy < -0.3 || !pointFree(x, z, 0.15)) continue;
      // (V153: no city litter out in the Glades)
      if (typeof nearGlades === 'function' && nearGlades(x, z, 30)) continue;
      Object.assign(it, { x, z, y: gy + 0.018, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, spin: 0, yaw: rand(0, TAU), live: true });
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
      it.y = Math.max(groundHeight(it.x, it.z) + 0.018, it.y + it.vy * dt);
      if (it.y <= groundHeight(it.x, it.z) + 0.019) it.vy = 0;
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
