// ============================================================
// V137: the light you can see in the air under the street lamps at night: a soft cone from each lamp head down to
// the street, the way the damp air of a coastal city catches it. Faint on a clear night, plain in the haze and
// strongest in the rain. Only the lamps near you get one (the nearest few dozen, within 130 m, checked a few times
// a second); a knocked-down lamp has none. Drawn as soft additive cones: bright down the middle, fading to nothing
// at the edges, at the head and toward the ground, and with distance.
// ============================================================
const CONES = { N: 56, R: 130, rBot: 4.2, every: 0.35, beamN: 24 };
const _bnE = new THREE.Euler(0, 0, 0, 'YXZ'), _bnQ = new THREE.Quaternion(), _bnM = new THREE.Matrix4(), _bnV = new THREE.Vector3(), _bnS = new THREE.Vector3();
const LightCones = {
  im: null, t: 0, k: { value: 0 }, bk: { value: 0 }, beams: null,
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
          // (the normal through the cone's stretch: its inverse scale, so the sides seen edge-on fade properly)
          vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vec3 wn = normalize(mat3(modelMatrix * instanceMatrix) * (normal / (sc * sc)));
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
          float edge = pow(max(vEdge, 0.0), 2.2);
          float along = smoothstep(0.0, 0.12, vV) * pow(max(1.0 - vV * 0.7, 0.0), 1.6) * smoothstep(1.0, 0.78, vV);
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
    this.initBeams();
  },
  // how much the air shows the light: some haze on any night, more as it gets humid, most in the rain
  strength() {
    const on = World.lampOnU ? World.lampOnU.value : 0;
    if (on <= 0.01) return 0;
    const W = typeof Weather !== 'undefined' ? Weather : { rain: 0, over: 0 };
    return on * (0.05 + W.over * 0.08 + W.rain * 0.3 + (W.fog || 0) * 0.35);
  },
  // ---------- V137: the cars' headlight beams in the air: a soft strip out ahead of each lit headlight, turned to face
  // you, brightest down the middle and near the lamp ----------
  initBeams() {
    const g = new THREE.PlaneGeometry(2, 1, 1, 10), p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i) + 0.5; }
    g.setAttribute('aUV', new THREE.BufferAttribute(uv, 2));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uK: this.bk, uFar: { value: 110 } },
      vertexShader: `
        attribute vec2 aUV; attribute vec3 aCol;
        varying vec2 vUV; varying float vD; varying vec3 vCol;
        void main() {
          mat4 M = modelMatrix * instanceMatrix;
          vec3 o = (M * vec4(0.0, 0.0, 0.0, 1.0)).xyz, e = (M * vec4(0.0, 0.0, 1.0, 1.0)).xyz;
          float R = length(M[0].xyz);
          vec3 P = mix(o, e, aUV.y);
          vec3 side = normalize(cross(e - o, cameraPosition - P) + vec3(1e-5, 0.0, 0.0));
          vec3 wp = P + side * aUV.x * R * (0.08 + aUV.y);
          vUV = aUV; vD = length(cameraPosition - wp); vCol = aCol;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`,
      fragmentShader: `
        uniform float uK, uFar;
        varying vec2 vUV; varying float vD; varying vec3 vCol;
        void main() {
          float across = exp(-vUV.x * vUV.x * 3.2);
          // (V229: never below nought: at an edge the picture's extra samples run a hair past the end, and a power of a
          // negative is no number at all, which the bloom then spread over the whole screen: black nights)
          float along = smoothstep(0.0, 0.04, vUV.y) * pow(max(1.0 - vUV.y, 0.0), 1.8);
          float a = uK * across * along * smoothstep(1.0, 4.0, vD) * (1.0 - smoothstep(uFar * 0.6, uFar, vD));
          if (a < 0.002) discard;
          gl_FragColor = vec4(vCol * a, 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    });
    const im = new THREE.InstancedMesh(g, mat, CONES.beamN * 2);
    this.bcol = new Float32Array(CONES.beamN * 2 * 3);
    g.setAttribute('aCol', new THREE.InstancedBufferAttribute(this.bcol, 3));
    im.count = 0; im.frustumCulled = false; im.renderOrder = 2;
    scene.add(im); this.beams = im;
  },
  updateBeams(k) {
    const im = this.beams; if (!im) return;
    this.bk.value = k * 2.2;
    if (k <= 0) { im.count = 0; return; }
    const cx = camera.position.x, cz = camera.position.z, L = [];
    for (const v of Vehicles.list) {
      if (v.removed || v.dead || !v.lightState || (v.lightState.head || 0) < 2 || v.t.air || v.t.boat) continue;
      const d = (v.cx - cx) ** 2 + (v.cz - cz) ** 2; if (d < 110 * 110) L.push([d, v]);
    }
    if (L.length > CONES.beamN) { L.sort((a, b) => a[0] - b[0]); L.length = CONES.beamN; }
    let n = 0;
    for (const [, v] of L) {
      const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = fz, rz = -fx, hl = v.t.L / 2 - 0.15, hw = (v.t.W || 1.8) * 0.33;
      const hc = v.headCol || [1, 0.96, 0.88], hi = v.isPlayer && Player.lightMode === 1;
      for (const s of [-1, 1]) {
        _bnE.set(hi ? 0.03 : 0.075, v.h, 0); _bnQ.setFromEuler(_bnE);
        _bnM.compose(_bnV.set(v.cx + fx * hl + rx * hw * s, v.y + 0.68, v.cz + fz * hl + rz * hw * s), _bnQ, _bnS.set(hi ? 2.2 : 2.6, 1, hi ? 30 : 17));
        im.setMatrixAt(n, _bnM);
        this.bcol[n * 3] = hc[0]; this.bcol[n * 3 + 1] = hc[1]; this.bcol[n * 3 + 2] = hc[2];
        n++;
      }
    }
    im.count = n; im.instanceMatrix.needsUpdate = true; im.geometry.attributes.aCol.needsUpdate = true;
  },
  update(dt) {
    if (!this.im) return;
    const k = this.strength() * (Post.full && Film.on() ? 0.45 : 1); this.k.value = k;   // (V229: the light pass draws beams of its own)
    const indoor = (World.indoor || 0) > 0.5;
    if (k <= 0 || indoor) { this.im.count = 0; if (this.beams) this.beams.count = 0; return; }
    this.updateBeams(k);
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
