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
    const s = renderer.getSize(new THREE.Vector2()).y * renderer.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360));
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
  tire(x, y, z) { this.smokeSys.emit(x, y + 0.3, z, rand(-1, 1), rand(0.4, 1.2), rand(-1, 1), rand(0.8, 1.5), 0.6, 2.6, 0.82, 0.82, 0.8, 0.32, 1.2, -0.2); },
  dust(x, y, z, n = 6, col = [0.72, 0.66, 0.55]) {
    for (let i = 0; i < n; i++) this.smokeSys.emit(x + rand(-0.6, 0.6), y + 0.2, z + rand(-0.6, 0.6), rand(-2.5, 2.5), rand(0.5, 2), rand(-2.5, 2.5), rand(0.6, 1.2), 0.6, 2.2, col[0], col[1], col[2], 0.45, 2, 1);
  },
  fire(x, y, z, k = 1) {
    this.glowSys.emit(x + rand(-0.4, 0.4) * k, y, z + rand(-0.4, 0.4) * k, rand(-0.3, 0.3), rand(2, 4), rand(-0.3, 0.3), rand(0.35, 0.7), 1.4 * k, 0.4 * k, 1.0, 0.75, 0.25, 0.9, 1, -1, 1.0, 0.25, 0.05);
  },
  sparks(x, y, z, n = 8) {
    for (let i = 0; i < n; i++) this.glowSys.emit(x, y, z, rand(-5, 5), rand(1, 5), rand(-5, 5), rand(0.2, 0.5), 0.25, 0.05, 1, 0.85, 0.5, 1, 0.5, 14, 1, 0.5, 0.1);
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
  hydrant(x, z) { this.emitters.push({ t: 9, f: (dt) => { for (let i = 0; i < 2; i++) this.smokeSys.emit(x + rand(-0.15, 0.15), 0.9, z + rand(-0.15, 0.15), rand(-0.8, 0.8), rand(7, 10), rand(-0.8, 0.8), 1.3, 0.35, 1.6, 0.85, 0.92, 1, 0.6, 0.3, 9); } }); },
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
