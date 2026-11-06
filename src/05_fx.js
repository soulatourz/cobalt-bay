// ============================================================
// Particles, skid marks, camera shake
// ============================================================
class ParticleSystem {
  constructor(max, additive) {
    this.max = max; this.next = 0;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.size = new Float32Array(max);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.s0 = new Float32Array(max); this.s1 = new Float32Array(max);
    this.a0 = new Float32Array(max);
    this.drag = new Float32Array(max); this.grav = new Float32Array(max);
    this.rgb = new Float32Array(max * 3);
    this.rgb2 = new Float32Array(max * 3);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3); this.aPos.setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(this.col, 4); this.aCol.setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(this.size, 1); this.aSize.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('aColor', this.aCol); g.setAttribute('aSize', this.aSize);
    this.uniforms = { uTex: { value: Tex.soft }, uScale: { value: 500 }, uFogFar: { value: 600 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute float aSize; attribute vec4 aColor; varying vec4 vColor; uniform float uScale; uniform float uFogFar;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vColor = aColor; vColor.a *= clamp(1.0 - (-mv.z / uFogFar), 0.0, 1.0);
          gl_PointSize = aSize * uScale / max(-mv.z, 0.5); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uTex; varying vec4 vColor;
        void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vColor.rgb, vColor.a * t.a); if (gl_FragColor.a < 0.01) discard;
        #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(g, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 6 : 5;
    scene.add(this.points);
    this.alive = 0;
  }
  emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, drag = 1, grav = 0, r2 = r, g2 = g, b2 = b) {
    const i = this.next; this.next = (this.next + 1) % this.max;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.life[i] = life; this.maxLife[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.a0[i] = a;
    this.drag[i] = drag; this.grav[i] = grav;
    this.rgb[i * 3] = r; this.rgb[i * 3 + 1] = g; this.rgb[i * 3 + 2] = b;
    this.rgb2[i * 3] = r2; this.rgb2[i * 3 + 1] = g2; this.rgb2[i * 3 + 2] = b2;
  }
  update(dt) {
    let alive = 0;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { if (this.size[i] !== 0) { this.size[i] = 0; this.col[i * 4 + 3] = 0; } continue; }
      alive++;
      this.life[i] -= dt;
      const t = 1 - Math.max(0, this.life[i]) / this.maxLife[i];
      const dr = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= dr; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * dr - this.grav[i] * dt; this.vel[i * 3 + 2] *= dr;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      if (this.pos[i * 3 + 1] < -1) this.life[i] = 0;
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * t;
      this.col[i * 4] = lerp(this.rgb[i * 3], this.rgb2[i * 3], t);
      this.col[i * 4 + 1] = lerp(this.rgb[i * 3 + 1], this.rgb2[i * 3 + 1], t);
      this.col[i * 4 + 2] = lerp(this.rgb[i * 3 + 2], this.rgb2[i * 3 + 2], t);
      this.col[i * 4 + 3] = this.a0[i] * (t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9);
    }
    this.alive = alive;
    this.aPos.needsUpdate = this.aCol.needsUpdate = this.aSize.needsUpdate = true;
  }
}

const _hq = new THREE.Quaternion(), _hz = new THREE.Vector3(0, 0, 1), _hn = new THREE.Vector3();
const FX = {
  shake: 0, emitters: [],
  init() {
    this.smokeSys = new ParticleSystem(1600, false);
    this.glowSys = new ParticleSystem(1200, true);
    // skid marks
    this.skidMax = 900; this.skidNext = 0;
    this.skids = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0c0c0c, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), this.skidMax);
    for (let i = 0; i < this.skidMax; i++) setInst(this.skids, i, 0, -100, 0, 0, 0.001, 1, 0.001);
    this.skids.frustumCulled = false; this.skids.renderOrder = 2;
    scene.add(this.skids);
    this.resize();
  },
  resize() {
    // points are sized in the pixels of the target they're drawn into (Post renders below screen resolution when needed)
    const s = (Post.on ? Post.h : renderer.getSize(new THREE.Vector2()).y * renderer.getPixelRatio()) / (2 * Math.tan(camera.fov * Math.PI / 360));
    this.smokeSys.uniforms.uScale.value = s; this.glowSys.uniforms.uScale.value = s;
  },
  skid(x0, z0, x1, z1, y = 0.03) {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 0.05 || len > 4) return;
    const i = this.skidNext; this.skidNext = (this.skidNext + 1) % this.skidMax;
    setInst(this.skids, i, (x0 + x1) / 2, y + 0.02, (z0 + z1) / 2, Math.atan2(dx, dz), 0.26, 1, len + 0.05);
    this.skids.instanceMatrix.needsUpdate = true;
  },
  smoke(x, y, z, dark = 0.5, amount = 1) {
    const c = lerp(0.75, 0.12, dark);
    this.smokeSys.emit(x + rand(-0.3, 0.3), y, z + rand(-0.3, 0.3), rand(-0.6, 0.6), rand(1.5, 2.8), rand(-0.6, 0.6), rand(1.4, 2.4), 0.8 * amount, 2.8 * amount, c, c, c, 0.4, 0.6, -0.4);
  },
  tire(x, y, z, col) { this.smokeSys.emit(x, y + 0.3, z, rand(-1, 1), rand(0.4, 1.2), rand(-1, 1), rand(0.8, 1.5), 0.6, 2.6, col ? col.r : 0.82, col ? col.g : 0.82, col ? col.b : 0.8, col ? 0.42 : 0.32, 1.2, -0.2); },
  dust(x, y, z, n = 6, col = [0.72, 0.66, 0.55]) {
    for (let i = 0; i < n; i++) this.smokeSys.emit(x + rand(-0.6, 0.6), y + 0.2, z + rand(-0.6, 0.6), rand(-2.5, 2.5), rand(0.5, 2), rand(-2.5, 2.5), rand(0.6, 1.2), 0.6, 2.2, col[0], col[1], col[2], 0.45, 2, 1);
  },
  fire(x, y, z, k = 1) {
    this.glowSys.emit(x + rand(-0.4, 0.4) * k, y, z + rand(-0.4, 0.4) * k, rand(-0.3, 0.3), rand(2, 4), rand(-0.3, 0.3), rand(0.35, 0.7), 1.4 * k, 0.4 * k, 1.0, 0.75, 0.25, 0.9, 1, -1, 1.0, 0.25, 0.05);
  },
  sparks(x, y, z, n = 8) {
    for (let i = 0; i < n; i++) this.glowSys.emit(x, y, z, rand(-5, 5), rand(1, 5), rand(-5, 5), rand(0.2, 0.5), 0.25, 0.05, 1, 0.85, 0.5, 1, 0.5, 14, 1, 0.5, 0.1);
  },
  // the small spray of a swimming stroke or a wading step
  spray(x, y, z, k = 1) {
    for (let i = 0; i < 3 + 5 * k; i++) this.smokeSys.emit(x + rand(-0.3, 0.3), y + 0.04, z + rand(-0.3, 0.3), rand(-0.9, 0.9), rand(0.8, 2.2) * (0.5 + k), rand(-0.9, 0.9), rand(0.25, 0.5), 0.1, 0.38, 0.9, 0.95, 1, 0.65, 1, 9);
  },
  splash(x, y, z, k = 1) {
    for (let i = 0; i < 6 * k; i++) this.smokeSys.emit(x + rand(-1, 1), y + 0.1, z + rand(-1, 1), rand(-2, 2), rand(2, 5) * Math.sqrt(k), rand(-2, 2), rand(0.5, 0.9), 0.6, 1.8, 0.88, 0.94, 0.98, 0.7, 1, 9);
  },
  cash(x, y, z) {
    for (let i = 0; i < 14; i++) this.glowSys.emit(x, y, z, rand(-2, 2), rand(2, 5), rand(-2, 2), rand(0.5, 0.9), 0.5, 0.1, 1, 0.75, 0.25, 1, 1, 6);
  },
  explosion(x, y, z) {
    for (let i = 0; i < 40; i++) this.glowSys.emit(x + rand(-1, 1), y + rand(0, 1.5), z + rand(-1, 1), rand(-7, 7), rand(2, 10), rand(-7, 7), rand(0.5, 1.1), rand(3, 5), 0.8, 1, 0.8, 0.35, 1, 3, 2, 1, 0.3, 0.05);
    for (let i = 0; i < 26; i++) this.smokeSys.emit(x + rand(-1.5, 1.5), y + rand(0.5, 2), z + rand(-1.5, 1.5), rand(-4, 4), rand(2, 7), rand(-4, 4), rand(2, 4), 3, 9, 0.18, 0.17, 0.16, 0.75, 1.5, -0.6);
    this.sparks(x, y + 1, z, 30);
    this.shake = Math.max(this.shake, 1);
  },
  // a blow landing: a quick puff of dust and sweat
  impact(x, y, z) {
    for (let i = 0; i < 7; i++) this.smokeSys.emit(x, y, z, rand(-1.6, 1.6), rand(-0.4, 1.6), rand(-1.6, 1.6), rand(0.18, 0.32), 0.12, 0.5, 0.92, 0.9, 0.86, 0.5, 6, 0);
    this.glowSys.emit(x, y, z, 0, 0, 0, 0.08, 0.5, 0.1, 1, 0.95, 0.85, 0.5, 1, 0);
  },
  hydrant(x, z) { this.emitters.push({ t: 9, f: (dt) => { for (let i = 0; i < 2; i++) this.smokeSys.emit(x + rand(-0.15, 0.15), 0.9, z + rand(-0.15, 0.15), rand(-0.8, 0.8), rand(7, 10), rand(-0.8, 0.8), 1.3, 0.35, 1.6, 0.85, 0.92, 1, 0.6, 0.3, 9); } }); },
  // ----- gunfire -----
  muzzle(x, y, z, dx, dy, dz, k = 1) {
    const G = this.glowSys;
    G.emit(x, y, z, dx * 2, dy * 2, dz * 2, 0.045, 0.42 * k, 0.12 * k, 1, 0.86, 0.55, 1, 1, 0, 1, 0.5, 0.15);
    for (let i = 0; i < 3; i++) { const s = rand(4, 9); G.emit(x, y, z, dx * s + rand(-0.6, 0.6), dy * s + rand(-0.6, 0.6), dz * s + rand(-0.6, 0.6), rand(0.03, 0.06), 0.2 * k, 0.04, 1, 0.75, 0.35, 1, 4, 0, 1, 0.35, 0.05); }
    for (let i = 0; i < 2; i++) this.smokeSys.emit(x + dx * 0.15, y + dy * 0.15, z + dz * 0.15, dx * rand(0.8, 2) + rand(-0.3, 0.3), dy * 1.2 + rand(0.1, 0.5), dz * rand(0.8, 2) + rand(-0.3, 0.3), rand(0.5, 0.9), 0.1 * k, 0.65 * k, 0.78, 0.77, 0.75, 0.22, 2.2, -0.3);
  },
  // a spent case flicked out of the ejection port
  casing(x, y, z, rx, rz) {
    this.smokeSys.emit(x, y, z, rx * rand(1.6, 2.6), rand(1.8, 3), rz * rand(1.6, 2.6), 0.55, 0.05, 0.04, 0.85, 0.62, 0.25, 1, 0.3, 9.8, 0.6, 0.45, 0.2);
  },
  glass(x, y, z) {
    for (let i = 0; i < 9; i++) this.glowSys.emit(x + rand(-0.15, 0.15), y + rand(-0.1, 0.1), z + rand(-0.15, 0.15), rand(-2.2, 2.2), rand(0.5, 2.8), rand(-2.2, 2.2), rand(0.35, 0.7), 0.07, 0.03, 0.75, 0.85, 0.95, 0.85, 0.6, 9);
    this.smokeSys.emit(x, y, z, 0, 0.3, 0, 0.35, 0.15, 0.55, 0.9, 0.93, 0.96, 0.18, 2, 0);
  },
  // a person hit: a small, quick, dark puff
  bodyHit(x, y, z, dx, dz) {
    for (let i = 0; i < 4; i++) this.smokeSys.emit(x, y, z, dx * rand(0.8, 2) + rand(-0.6, 0.6), rand(-0.2, 0.9), dz * rand(0.8, 2) + rand(-0.6, 0.6), rand(0.18, 0.32), 0.05, 0.22, 0.32, 0.04, 0.04, 0.5, 5, 4, 0.2, 0.03, 0.03);
  },
  // a bullet striking scenery: dust, chips or sparks, and a mark that stays a while
  bulletHole(x, y, z, nx, ny, nz, kind) {
    const col = kind === 'wood' ? [0.5, 0.36, 0.22] : kind === 'ground' ? [0.52, 0.48, 0.42] : kind === 'solid' ? [0.6, 0.6, 0.62] : [0.72, 0.68, 0.62];
    for (let i = 0; i < 5; i++) this.smokeSys.emit(x + nx * 0.05, y + ny * 0.05, z + nz * 0.05, nx * rand(0.6, 2.2) + rand(-0.5, 0.5), ny * rand(0.6, 2) + rand(0, 0.7), nz * rand(0.6, 2.2) + rand(-0.5, 0.5), rand(0.35, 0.7), 0.06, 0.45, col[0], col[1], col[2], 0.5, 3, 1.5);
    if (kind === 'solid') this.sparks(x, y, z, 3);
    if (!this.holes) {
      const tex = canvasTex(32, 32, g => {
        const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        grd.addColorStop(0, 'rgba(10,10,10,1)'); grd.addColorStop(0.35, 'rgba(20,18,16,0.95)'); grd.addColorStop(0.55, 'rgba(40,36,30,0.45)'); grd.addColorStop(1, 'rgba(40,36,30,0)');
        g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
      }, true, false);
      this.holeMax = 160; this.holeNext = 0;
      this.holes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), this.holeMax);
      this.holes.instanceMatrix.array.fill(0);
      this.holes.frustumCulled = false; this.holes.renderOrder = 2;
      scene.add(this.holes);
    }
    const i = this.holeNext; this.holeNext = (i + 1) % this.holeMax;
    _hq.setFromUnitVectors(_hz, _hn.set(nx, ny, nz).normalize());
    const s = kind === 'ground' ? 0.14 : 0.1;
    _m4.compose(_v3.set(x + nx * 0.012, y + ny * 0.012, z + nz * 0.012), _hq, _s3.set(s, s, s));
    this.holes.setMatrixAt(i, _m4);
    this.holes.instanceMatrix.needsUpdate = true;
  },
  update(dt) {
    for (let i = this.emitters.length - 1; i >= 0; i--) {
      const e = this.emitters[i]; e.t -= dt; e.f(dt);
      if (e.t <= 0) this.emitters.splice(i, 1);
    }
    this.smokeSys.uniforms.uFogFar.value = scene.fog.far; this.glowSys.uniforms.uFogFar.value = scene.fog.far * 1.3;
    this.smokeSys.update(dt); this.glowSys.update(dt);
    this.shake = Math.max(0, this.shake - dt * 2.2);
  },
};
