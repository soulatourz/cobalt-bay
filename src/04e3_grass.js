// ============================================================
// Grass with blades (V114). Near the camera the lawns the ground shader paints grow real blades: the ground round
// the camera is drawn once from straight above into a small picture (its colour, and how much of it is lawn, with
// its height in the depth) whenever the camera has moved a few metres, and every blade looks up its own spot there
// for its colour, its height off the ground and whether it grows at all. So the blades follow every lawn, verge,
// park and yard exactly as painted (mowing stripes, clover, bare and dry patches), and none grow under buildings,
// houses, pools or courts. Two draws: a dense patch near the feet, a thinner ring of wider blades beyond it that
// shrink away before the edge.
// ============================================================
const Grass = {
  SIZE: 64, RES: 512, SNAP: 4, TILE: 1,
  on: false, cx: 1e9, cz: 1e9, near: null, far: null,
  init() {
    if (!World.groundUniforms || !World.groundMat) return;
    const hi = !Save.d.settings || Save.d.settings.quality !== 'low';
    this.R = hi ? 22 : 13; this.R0 = hi ? 7 : 5;
    this.rt = new THREE.WebGLRenderTarget(this.RES, this.RES, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: true });
    this.rt.texture.colorSpace = THREE.NoColorSpace;
    this.rt.depthTexture = new THREE.DepthTexture(this.RES, this.RES, THREE.UnsignedIntType);
    this.cam = new THREE.OrthographicCamera(-this.SIZE / 2, this.SIZE / 2, this.SIZE / 2, -this.SIZE / 2, 0.5, 160);
    this.cam.up.set(0, 0, -1);
    this.U = {
      tGCap: { value: this.rt.texture }, tGDep: { value: this.rt.depthTexture },
      uCapVP: { value: new THREE.Matrix4() }, uCapY: { value: new THREE.Vector3(60, 0.5, 160) },
      // (outer radius, inner radius, how far the wide blades start, density)
      uGrassP: { value: new THREE.Vector4(this.R, this.R0, 4, hi ? 1 : 0.7) },
      uTimeGr: Atmos.U.uTime, uGrDbg: { value: 0 },
      tAO: World.groundUniforms.tAO, uAORect: World.groundUniforms.uAORect,
      tLampMap: World.groundUniforms.tLampMap, uLampRect: World.groundUniforms.uLampRect, uLampOnG: World.groundUniforms.uLampOnG,
    };
    // (the blades leave the depth buffer alone: the screen-space occlusion would take every blade for a deep crevice
    // and blacken it. So they're drawn after everything else, the farthest squares first, testing depth but not
    // writing it, and each pixel of a blade gets the occlusion of the ground behind it)
    const mat = this.mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
    mat.onBeforeCompile = (sh) => {
      Atmos.inject(sh, mat);
      Object.assign(sh.uniforms, this.U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + GRASS_VERT_PARS)
        .replace('#include <beginnormal_vertex>', GRASS_VERT_MAIN + '\nvec3 objectNormal = gN;')
        .replace('#include <begin_vertex>', 'vec3 transformed = gP;')
        // (each blade takes the shadow of the ground at its root, looked up just as the lawn's own is: a lookup up the
        // blade itself, millimetres over the ground, falls inside the shadow filter's error and comes out dark)
        .replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\nworldPosition = vec4(root.x, gy, root.y, 1.0);\n#endif\n' + THREE.ShaderChunk.shadowmap_vertex.replace('inverseTransformDirection( transformedNormal, viewMatrix )', 'vec3( 0.0, 1.0, 0.0 )'));
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + GRASS_FRAG_PARS)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vGCol;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGCol * texture2D(tLampMap, (vGW2 - uLampRect.xy) * uLampRect.zw).rgb * uLampOnG * 1.5;\n#if NUM_DIR_LIGHTS > 0\ntotalEmissiveRadiance += vGCol * directionalLights[0].color * 0.12 * vGT * pow(max(0.0, -dot(normalize(vViewPosition), directionalLights[0].direction)), 3.0);\n#endif')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (uGrDbg > 0.5) gl_FragColor = vec4(uGrDbg < 1.5 ? vGCol : uGrDbg < 2.5 ? vec3(vGAO) : uGrDbg < 3.5 ? normal * 0.5 + 0.5 : uGrDbg < 4.5 ? reflectedLight.directDiffuse + reflectedLight.directSpecular : reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular, 1.0);')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vGAO; reflectedLight.indirectSpecular *= vGAO; reflectedLight.directDiffuse *= mix(1.0, vGAO, 0.6);');
    };
    mat.customProgramCacheKey = () => 'grass-3';
    const mk = (n, wide, seed, max, order) => {
      const g = this.tile(n, wide, seed);
      g.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage));
      g.instanceCount = 0;
      const m = new THREE.Mesh(g, mat);
      m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false;
      m.renderOrder = order; m.name = 'grass';
      scene.add(m);
      return m;
    };
    const area = r => Math.ceil(Math.PI * (r + 1.5) ** 2) + 16;
    this.near = mk(hi ? 320 : 200, 1, 11, area(this.R0), 41);
    this.far = mk(hi ? 90 : 60, 2.4, 23, area(this.R), 40);
    this.bins = []; for (let i = 0; i <= Math.ceil(this.R) + 2; i++) this.bins.push([]);
    this.on = true;
  },
  // one square metre of blades: 5 points each (two pairs up the stem, the tip); aB: where in the square, how far up
  // the blade, which edge; aR: which way it faces, how tall, how far it leans, whether it grows where the lawn is thin
  tile(n, wide, seed) {
    // (far off a blade is a single triangle)
    const pts = wide > 1 ? [[0, -1], [0, 1], [1, 0]] : [[0, -1], [0, 1], [0.45, -1], [0.45, 1], [1, 0]], np = pts.length;
    const R = mulberry32(seed), B = new Float32Array(n * np * 4), Rn = new Float32Array(n * np * 4), idx = [];
    for (let i = 0; i < n; i++) {
      const x = R(), z = R(), a = R() * Math.PI * 2, h = R(), lean = R(), keep = R();
      pts.forEach(([t, s], k) => { B.set([x, z, t, s + (wide > 1 ? 4 : 0)], (i * np + k) * 4); Rn.set([a, h, lean, keep], (i * np + k) * 4); });
      const o = i * np;
      if (np === 3) idx.push(o, o + 1, o + 2);
      else idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * np * 3), 3));
    g.setAttribute('aB', new THREE.BufferAttribute(B, 4));
    g.setAttribute('aR', new THREE.BufferAttribute(Rn, 4));
    g.setIndex(idx);
    return g;
  },
  // the picture from above: the ground's own shader, writing its colour and how much lawn (green, from lawn())
  capMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: World.groundUniforms,
      vertexShader: `varying vec3 vGW;\nvoid main(){ vGW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vGW, 1.0); }`,
      fragmentShader: '#include <common>\n' + GROUND_GLSL + `
void main(){
  gGr = 0.0; gAOv = 1.0;
  groundEval(vGW.xz);
  // (how green it ended up: a lawn mixed toward dirt or gone dry grows fewer blades)
  float green = smoothstep(0.004, 0.03, gAlb.g - max(gAlb.r * 0.85, gAlb.b * 1.05));
  gl_FragColor = vec4(gAlb, gGr * green);
}`,
    });
  },
  build() {
    const S = this.cs = new THREE.Scene(), cm = this.capMaterial();
    scene.traverse(o => { if (o.isMesh && o.material === World.groundMat) { const m = new THREE.Mesh(o.geometry, cm); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.matrixWorld.copy(o.matrixWorld); S.add(m); } });
    // where no grass grows: buildings, houses, pools, courts and anything solid standing on the ground, as flat black
    // squares just under the camera (nearer than any ground, so they cover it)
    const rects = [];
    const add = (r, e = 0) => { if (r && isFinite(r.x0) && r.x1 - r.x0 < 400 && r.z1 - r.z0 < 400) rects.push([r.x0 - e, r.x1 + e, r.z0 - e, r.z1 + e]); };
    for (const b of City.bldg) add(b, 0.1);
    for (const h of City.houses) add(h, 0.1);
    for (const p of City.pools) add(p, 0.3);
    for (const c of City.courts) add(c);
    for (const b of City.boxes) if (b.x1 - b.x0 > 0.6 && b.z1 - b.z0 > 0.6 && b.kind !== 'tree' && b.kind !== 'lot' && !(b.y0 > 0.5)) add(b, 0.05);
    const pos = new Float32Array(rects.length * 18);
    rects.forEach(([x0, x1, z0, z1], i) => pos.set([x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0], i * 18));
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.mask = new THREE.Mesh(mg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uY: { value: 0 } }, vertexShader: 'uniform float uY;\nvoid main(){ gl_Position = projectionMatrix * viewMatrix * vec4(position.x, uY, position.z, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }' }));
    this.mask.frustumCulled = false;
    S.add(this.mask);
  },
  capture(cx, cz, cy) {
    if (!this.cs) this.build();
    const y = cy + 60, C = this.cam;
    C.position.set(cx, y, cz); C.lookAt(cx, cy - 10, cz); C.updateMatrixWorld();
    this.mask.material.uniforms.uY.value = y - 1;
    this.U.uCapVP.value.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse);
    this.U.uCapY.value.set(y, C.near, C.far);
    const prev = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    renderer.setRenderTarget(this.rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = true;
    renderer.render(this.cs, C);
    renderer.setRenderTarget(prev); renderer.setClearColor(cc, ca); renderer.autoClear = ac;
    this.cx = cx; this.cz = cz; this.cy = cy;
  },
  // each frame: re-take the picture when the camera has moved on a few metres; then the squares of blades round the
  // camera that it can see (the ones behind it are left out)
  update() {
    if (!this.on) return;
    const p = camera.position, S = this.SNAP;
    // (high above the ground, nothing: a blade wouldn't show from there, so no picture either)
    const gh = typeof groundHeight === 'function' ? groundHeight(p.x, p.z) : 0;
    if (p.y - gh > 30) { this.near.geometry.instanceCount = this.far.geometry.instanceCount = 0; return; }
    const sx = Math.round(p.x / S) * S, sz = Math.round(p.z / S) * S, sy = Math.round(p.y / 8) * 8;
    if (sx !== this.cx || sz !== this.cz || Math.abs(sy - this.cy) > 12) this.capture(sx, sz, sy);
    camera.getWorldDirection(_gDir); const fl = Math.hypot(_gDir.x, _gDir.z) || 1, fx = _gDir.x / fl, fz = _gDir.z / fl;
    const R = this.R, R0 = this.R0;
    const n = this.near.geometry.attributes.aTile, f = this.far.geometry.attributes.aTile;
    const na = n.array, fa = f.array, nmax = na.length / 2, fmax = fa.length / 2;
    let ni = 0, fi = 0;
    const bins = this.bins, nb = bins.length;
    for (const b of bins) b.length = 0;
    const x0 = Math.floor(p.x - R), x1 = Math.floor(p.x + R), z0 = Math.floor(p.z - R), z1 = Math.floor(p.z + R);
    for (let z = z0; z <= z1 && R > 0; z++) for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - p.x, dz = z + 0.5 - p.z, d = Math.hypot(dx, dz);
      if (d > R + 0.8) continue;
      if (d > 2.5 && (dx * fx + dz * fz) < -0.75 - d * 0.1) continue;
      bins[Math.min(nb - 1, Math.floor(d))].push(x, z, d);
    }
    // (farthest first, so nearer blades paint over farther ones)
    for (let k = nb - 1; k >= 0; k--) {
      const b = bins[k];
      for (let i = 0; i < b.length; i += 3) {
        const x = b[i], z = b[i + 1], d = b[i + 2];
        if (d < R0 + 0.7 && ni < nmax) { na[ni * 2] = x; na[ni * 2 + 1] = z; ni++; }
        if (d > R0 - 0.7 && fi < fmax) { fa[fi * 2] = x; fa[fi * 2 + 1] = z; fi++; }
      }
    }
    this.near.geometry.instanceCount = ni; this.far.geometry.instanceCount = fi;
    n.clearUpdateRanges(); f.clearUpdateRanges();
    n.addUpdateRange(0, ni * 2); f.addUpdateRange(0, fi * 2);
    n.needsUpdate = true; f.needsUpdate = true;
  },
};
const _gDir = new THREE.Vector3();
const GRASS_VERT_PARS = /* glsl */`
attribute vec4 aB; attribute vec4 aR; attribute vec2 aTile;
uniform sampler2D tGCap, tGDep, tAO; uniform mat4 uCapVP; uniform vec3 uCapY; uniform vec4 uGrassP, uAORect; uniform float uTimeGr;
varying vec3 vGCol; varying float vGAO; varying vec2 vGW2; varying float vGT;
float grH(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
`;
const GRASS_VERT_MAIN = /* glsl */`
  vec2 root = aTile + aB.xy;
  vec4 cp = uCapVP * vec4(root.x, 0.0, root.y, 1.0);
  vec2 cuv = cp.xy * 0.5 + 0.5;
  vec4 cap = textureLod(tGCap, cuv, 0.0);
  float dep = textureLod(tGDep, cuv, 0.0).r;
  float gy = uCapY.x - (uCapY.y + dep * (uCapY.z - uCapY.y));
  float dist = length(root - cameraPosition.xz);
  // which square this is drawn in: the near patch fades out over a metre as the far ring fades in (each blade belongs
  // to one or the other, by its own coin)
  bool wide = aB.w > 2.5;
  float ring = smoothstep(uGrassP.y - 0.7, uGrassP.y + 0.7, dist);
  float mine = wide ? ring : 1.0 - ring;
  float dens = cap.a * uGrassP.w;
  float grow = step(aR.w, dens * mine);
  float fadeR = 1.0 - smoothstep(uGrassP.x * 0.7, uGrassP.x, dist);
  float t = aB.z, sd = aB.w - (wide ? 4.0 : 0.0);
  float H = mix(0.045, 0.1, aR.y * aR.y) * (0.65 + 0.35 * cap.a) * fadeR * grow;
  float w = (wide ? 0.009 : 0.0045) * mix(1.0, 1.9, smoothstep(uGrassP.z, uGrassP.x, dist)) * (1.0 - t * (wide ? 1.0 : 0.92));
  vec2 dir = vec2(cos(aR.x), sin(aR.x));
  vec2 acr = vec2(-dir.y, dir.x);
  float wind = sin(uTimeGr * 1.6 + root.x * 0.31 + root.y * 0.23) * 0.6 + sin(uTimeGr * 3.3 + root.x * 1.7 - root.y * 1.1) * 0.4;
  vec2 bend = (dir * (0.15 + aR.z * 0.55) + vec2(0.55, 0.35) * wind * 0.35) * H;
  vec3 gP = vec3(root.x + acr.x * w * sd + bend.x * t * t, gy + 0.002 + H * t * (1.0 - 0.18 * aR.z * t), root.y + acr.y * w * sd + bend.y * t * t);
  if (grow < 0.5 || H < 0.004) gP = vec3(root.x, gy - 1.0, root.y);
  vec3 gN = normalize(mix(vec3(dir.x, 0.0, dir.y), vec3(0.0, 1.0, 0.0), 0.62));
  // colour: the lawn's own, darker down in the thatch, lighter and a touch yellower at the tips, each blade a little
  // different
  float v1 = grH(root * 97.0), v2 = grH(root * 41.0 + 7.0);
  // (lit, a blade comes out a little darker than the flat lawn under it, so it starts brighter: about level with the
  // lawn at its foot, a little lighter toward the tip)
  vec3 base = cap.rgb * (1.12 + 0.4 * v1) * mix(vec3(1.0), vec3(1.12, 1.06, 0.8), v2 * 0.55);
  vGCol = base * mix(0.92, 1.3, t) * mix(vec3(1.0), vec3(1.05, 1.08, 0.88), t * t);
  float aoT = texture2D(tAO, (root - uAORect.xy) * uAORect.zw).r;
  vGAO = aoT * mix(0.8, 1.0, t);
  vGT = t;
  vGW2 = root;
`;
const GRASS_FRAG_PARS = /* glsl */`
uniform sampler2D tLampMap; uniform vec4 uLampRect; uniform float uLampOnG, uGrDbg;
varying vec3 vGCol; varying float vGAO; varying vec2 vGW2; varying float vGT;
`;
