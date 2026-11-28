// ============================================================
// V137: the light you can see in the air under the street lamps at night: a soft cone from each lamp head down to
// the street, the way the damp air of a coastal city catches it. Faint on a clear night, plain in the haze and
// strongest in the rain. Only the lamps near you get one (the nearest few dozen, within 130 m, checked a few times
// a second); a knocked-down lamp has none. Drawn as soft additive cones: bright down the middle, fading to nothing
// at the edges, at the head and toward the ground, and with distance.
// ============================================================
const CONES = { N: 56, R: 130, rBot: 4.2, every: 0.35 };
const LightCones = {
  im: null, t: 0, k: { value: 0 },
  init() {
    if (!City.lamps || !City.lamps.length) return;
    // a cone with its tip at the origin, opening downward to radius 1 at y = -1 (v: 0 at the tip, 1 at the bottom)
    const g = new THREE.ConeGeometry(1, 1, 22, 8, true);
    g.translate(0, -0.5, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uK: this.k, uFar: { value: CONES.R } },
      vertexShader: `
        attribute vec3 aCol;
        varying float vV; varying float vEdge; varying float vD; varying vec3 vCol;
        void main() {
          vV = -position.y;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec3 wn = normalize(mat3(modelMatrix * instanceMatrix) * normal);
          vec3 vd = normalize(cameraPosition - wp.xyz);
          vEdge = abs(dot(wn, vd));
          vD = length(cameraPosition - wp.xyz);
          vCol = aCol;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform float uK, uFar;
        varying float vV; varying float vEdge; varying float vD; varying vec3 vCol;
        void main() {
          // (the sides seen edge-on fade out, so it reads as a glow in the air rather than a shape)
          float edge = pow(vEdge, 2.2);
          float along = smoothstep(0.0, 0.12, vV) * pow(1.0 - vV * 0.7, 1.6) * smoothstep(1.0, 0.78, vV);
          float near = smoothstep(1.5, 6.0, vD), far = 1.0 - smoothstep(uFar * 0.55, uFar, vD);
          float a = uK * edge * along * near * far;
          if (a < 0.002) discard;
          gl_FragColor = vec4(vCol * a, 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    });
    const im = new THREE.InstancedMesh(g, mat, CONES.N);
    this.col = new Float32Array(CONES.N * 3);
    g.setAttribute('aCol', new THREE.InstancedBufferAttribute(this.col, 3));
    im.count = 0; im.frustumCulled = false; im.renderOrder = 2;
    scene.add(im); this.im = im;
  },
  // how much the air shows the light: some haze on any night, more as it gets humid, most in the rain
  strength() {
    const on = World.lampOnU ? World.lampOnU.value : 0;
    if (on <= 0.01) return 0;
    const W = typeof Weather !== 'undefined' ? Weather : { rain: 0, over: 0 };
    return on * (0.035 + W.over * 0.05 + W.rain * 0.2);
  },
  update(dt) {
    if (!this.im) return;
    const k = this.strength(); this.k.value = k;
    const indoor = (World.indoor || 0) > 0.5;
    if (k <= 0 || indoor) { this.im.count = 0; return; }
    if ((this.t -= dt) > 0) return; this.t = CONES.every;
    const cx = camera.position.x, cz = camera.position.z, R2 = CONES.R * CONES.R, L = [];
    for (const l of City.lamps) {
      if (l.broken || l.globe) continue;
      const d = (l.x - cx) ** 2 + (l.z - cz) ** 2; if (d < R2) L.push([d, l]);
    }
    if (L.length > CONES.N) { L.sort((a, b) => a[0] - b[0]); L.length = CONES.N; }
    let n = 0;
    for (const [, l] of L) {
      const sy = l.low ? 0.6 : 1, sz = l.low ? 0.55 : 1;
      const hy = 8.78 * sy, hz = 2.58 * sz;
      const x = l.x + Math.sin(l.h) * hz, z = l.z + Math.cos(l.h) * hz, y = (l.y || 0) + hy;
      const r = CONES.rBot * (l.low ? 0.7 : 1);
      setInst(this.im, n, x, y, z, 0, r, hy - 0.1, r);
      const c = lampColorAt(l.x, l.z);
      this.col[n * 3] = c[0]; this.col[n * 3 + 1] = c[1] * 0.97; this.col[n * 3 + 2] = c[2] * 0.92;
      n++;
    }
    this.im.count = n; this.im.instanceMatrix.needsUpdate = true;
    this.im.geometry.attributes.aCol.needsUpdate = true;
  },
};
