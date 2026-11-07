// ============================================================
// Light: the sun's shadows in cascades (sharp close by, reaching across the city), and a render resolution
// that follows the frame rate instead of switching the look off
// ============================================================

// ---------- cascaded sun shadows: shaders ----------
// The sun (World.sun) lights the city and holds the sharpest shadow map, a few dozen metres around the view.
// Wider maps come from "carrier" lights that give no light of their own. Every lit surface takes its shadow from
// the sharpest map that covers it, fading into the next one near a map's edge (and out to no shadow past the last).
{
  const C = THREE.ShaderChunk;
  let taps = '';
  for (let i = 0; i < 4; i++) taps += `
  #if NUM_DIR_LIGHT_SHADOWS > ${i}
  if ( cRest > 0.002 ) {
    cE = cascEdge( vDirectionalShadowCoord[ ${i} ] );
    if ( cE > 0.0 ) {
      cW = smoothstep( 0.0, ( ${i} == NUM_DIR_LIGHT_SHADOWS - 1 ) ? 0.12 : 0.07, cE );
      cSh += cRest * cW * getShadow( directionalShadowMap[ ${i} ], directionalLightShadows[ ${i} ].shadowMapSize, directionalLightShadows[ ${i} ].shadowBias, directionalLightShadows[ ${i} ].shadowRadius, vDirectionalShadowCoord[ ${i} ] );
      cascDbgCol = mix( cascDbgCol, vec3( ${i} == 0 ? 1.0 : 0.2, ${i} == 1 ? 1.0 : 0.2, ${i} == 2 ? 1.0 : 0.2 ), cRest * cW );
      cRest *= 1.0 - cW;
    }
  }
  #endif`;
  C.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
float cascEdge( vec4 c ) {
  vec3 p = c.xyz / c.w;
  vec2 e = min( p.xy, 1.0 - p.xy );
  return ( p.z > 1.0 || p.z < 0.0 ) ? -1.0 : min( e.x, e.y );
}
uniform float uCascDbg;
vec3 cascDbgCol;
float cascShadow() {
  float cSh = 0.0, cRest = 1.0, cE, cW;
  cascDbgCol = vec3( 1.0 );${taps}
  return cSh + cRest;
}
#endif
`;
  // the directional lights: the first (the sun) takes the cascaded shadow; the carriers add nothing
  const DIR = `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )

	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && UNROLLED_LOOP_INDEX > 0 && UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS
		#else
		directionalLight = directionalLights[ i ];

		getDirectionalLightInfo( directionalLight, directLight );

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		#if NUM_DIR_LIGHT_SHADOWS > 1
		directLight.color *= ( directLight.visible && receiveShadow ) ? cascShadow() : 1.0;
		if ( uCascDbg > 0.5 ) directLight.color *= cascDbgCol * 3.0;
		#ifdef USE_FOG
		// the clouds' shadows, drifting over
		if ( uCloudS.z > 0.002 ) { vec3 cwp = cameraPosition + vFogRay; directLight.color *= 1.0 - uCloudS.z * smoothstep( 0.05, 0.35, cloudDens( cwp.xz + uCloudS.xy * ( uCloudP.w + 300.0 - cwp.y ) ) ); }
		#endif
		#else
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		#endif

	}
	#pragma unroll_loop_end

#endif`;
  const s = C.lights_fragment_begin, a = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = s.indexOf('#pragma unroll_loop_end', a), e = s.indexOf('#endif', b);
  if (a >= 0 && b > a && e > b) C.lights_fragment_begin = s.slice(0, a) + DIR + s.slice(e + 6);
  else console.warn('cascaded shadows: lights_fragment_begin not as expected');
}

// ---------- cascaded sun shadows: the maps ----------
const _cv = new THREE.Vector3(), _cc = new THREE.Vector3();
const Cascades = {
  list: [], frame: 0,
  // per map: half-width (m), size (texels), redrawn every n frames, at frame phase p
  SPECS: {
    high: [[32, 2048, 1, 0], [135, 2048, 2, 0], [540, 2048, 4, 1]],
    low: [[48, 2048, 1, 0], [430, 1024, 4, 1]],
  },
  init() {
    this.list = [{ light: World.sun }];
    World.sun.castShadow = true;
    Cull.init();
    this.setup();
  },
  setup() {
    const spec = this.SPECS[Save.d.settings.quality === 'high' ? 'high' : 'low'];
    while (this.list.length < spec.length) {
      const l = new THREE.DirectionalLight(0x000000, 0);
      l.castShadow = true; l.name = 'shadow-cascade';
      scene.add(l, l.target);
      this.list.push({ light: l });
    }
    while (this.list.length > spec.length) {
      const c = this.list.pop();
      scene.remove(c.light, c.light.target);
      c.light.dispose();
    }
    spec.forEach((s, i) => {
      const c = this.list[i], sh = c.light.shadow, cam = sh.camera;
      c.R = s[0]; c.every = s[2]; c.phase = s[3];
      if (sh.mapSize.x !== s[1]) { sh.mapSize.set(s[1], s[1]); if (sh.map) { sh.map.dispose(); sh.map = null; } }
      cam.left = -c.R; cam.right = c.R; cam.top = c.R; cam.bottom = -c.R; cam.updateProjectionMatrix();
      c.texel = 2 * c.R / s[1];
      // what each map is for: the sharp one, the middle one, the widest (redrawn least often)
      cam.userData.role = i === 0 ? 'near' : i === spec.length - 1 ? 'far' : 'mid';
      // push the lookup out along the surface's normal by about a texel (no "acne"), and keep the depth bias tiny so
      // shadows start right at the feet and wheels
      sh.normalBias = c.texel * 1.1;
      sh.autoUpdate = c.every === 1;
      sh.needsUpdate = true;
    });
    World.shadowR = spec[spec.length - 1][0];
  },
  // place every map around what the camera sees, snapped to its own texel grid so edges don't crawl
  update(focus, ld) {
    this.frame++;
    camera.getWorldDirection(_cv);
    let fx = _cv.x, fz = _cv.z; const fl = Math.hypot(fx, fz);
    if (fl > 1e-3) { fx /= fl; fz /= fl; } else fx = fz = 0;
    // the shadow cameras look down the light: z toward the light, x = up × z, y = z × x
    const zx = ld.x, zy = ld.y, zz = ld.z;
    let xx = zz, xz = -zx; const xl = Math.hypot(xx, xz) || 1; xx /= xl; xz /= xl;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    const sinEl = Math.max(0.08, zy), tanEl = sinEl / Math.sqrt(Math.max(1e-4, 1 - sinEl * sinEl));
    // far enough up the light to catch the tallest towers
    const D = clamp(185 / sinEl, 420, 2400);
    for (let i = 0; i < this.list.length; i++) {
      const c = this.list[i], L = c.light, sh = L.shadow;
      const due = c.every === 1 || ((this.frame + c.phase) % c.every === 0) || sh.needsUpdate;
      if (!due) continue;
      if (c.every > 1) sh.needsUpdate = true;
      // centred a little ahead of the camera, where most of the view is
      const ahead = c.R * 0.55;
      _cc.set(focus.x + fx * ahead, focus.y || 0, focus.z + fz * ahead);
      let u = _cc.x * xx + _cc.z * xz, v = _cc.x * yx + _cc.y * yy + _cc.z * yz;
      const w = _cc.x * zx + _cc.y * zy + _cc.z * zz;
      u = Math.round(u / c.texel) * c.texel; v = Math.round(v / c.texel) * c.texel;
      _cc.set(xx * u + yx * v + zx * w, yy * v + zy * w, xz * u + yz * v + zz * w);
      L.target.position.copy(_cc);
      L.position.set(_cc.x + zx * D, _cc.y + zy * D, _cc.z + zz * D);
      L.target.updateMatrixWorld(); L.updateMatrixWorld();
      const cam = sh.camera;
      cam.near = 1; cam.far = D + c.R * (1 + 1 / Math.max(tanEl, 0.06)) + 60;
      cam.updateProjectionMatrix();
      cam.userData.D = D; cam.userData.sinEl = sinEl;
      // ~3 cm of depth bias, whatever the depth range
      sh.bias = -0.03 / (cam.far - cam.near);
    }
  },
  // moving things stay out of the widest map (it's redrawn only every few frames, so their shadow would lag), and
  // small ones cast only into the sharpest ('near': their shadow would be smaller than a texel further out)
  cap(obj, upTo = 'mid') { Cull.limit(obj, upTo); },
};

// ---------- what each picture draws: the main view culled by tile, shadow casting by area ----------
// Trees, street lights, signals and street furniture are each one instanced mesh for the whole city, and a few merged
// meshes (yard junk and fences, café tables, carts, utility poles, signs) cover the whole city too. All of them are
// cut into 200 m tiles:
// - the sharper shadow maps, which only cover the area round the view, draw only the tiles they touch: copies that
//   are hidden from the main view and shown while each map is drawn (a sentinel, first in the scene, switches them
//   for each map);
// - the main view draws only the tiles in its frustum and within its reach (Cull.view, every frame). An instanced
//   mesh's tiles in view are packed into one copy of it, so it is still one draw call, of only what can be seen; a
//   merged mesh is split into one mesh per tile at build time (three.js culls those against the frustum itself);
// - the whole mesh is kept for the widest shadow map only (the big things), and is hidden from the main view.
// Building chunks (merged per 240 m) are hidden past the reach as well, checked four times a second. After the
// shadow maps of a frame everything is put back the way the main view wants it, so any other picture drawn before
// the next frame finds the main view's tiles too.
const _cullFr = new THREE.Frustum(), _cullM = new THREE.Matrix4(), _cullS = new THREE.Sphere();
// ---------- what's kept only on the GPU ----------
// Geometry (GpuOnly.on, off unless a page sets window.__cbGpuOnly = true): the city's static meshes (the building
// chunks, their shadow copies and stand-ins, the regions of the merged meshes) let go of their JS copy of each buffer
// once it's on the GPU. Nothing reads them again (nothing raycasts the city's meshes, and their bounding spheres and
// boxes are worked out before), and on a laptop's GPU, which shares the computer's memory, the copy is the same bytes
// twice (about 190 MB at 36 x 24). The cost: after a lost WebGL context (the graphics driver reset) the city can't go
// up again, so the game saves and asks for a reload (GpuOnly.lost). Off, three.js brings everything back by itself.
// Canvases (GpuOnly.texture) are let go whichever: see there.
const GpuOnly = {
  on: typeof window !== 'undefined' && window.__cbGpuOnly === true, bytes: 0, n: 0, lost: false,
  // (as a BufferAttribute's onUpload callback: `this` is the attribute)
  free() { this.goneBytes = this.array.byteLength; GpuOnly.bytes += this.goneBytes; GpuOnly.n++; this.array = null; },
  geo(g) {
    if (!this.on || !g) return g;
    // (what three.js and Box3.setFromObject would otherwise work out from the arrays later)
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!g.boundingBox) g.computeBoundingBox();
    for (const k in g.attributes) g.attributes[k].onUpload(GpuOnly.free);
    if (g.index) g.index.onUpload(GpuOnly.free);
    return g;
  },
  // a texture drawn on a canvas: the canvas let go once the picture is on the GPU, a 1 x 1 stand-in in its place.
  // Whoever still holds the canvas to draw on it again (a TV, a board of room numbers) gets it back as they set
  // needsUpdate, and it's kept from then on; one nobody holds is gone, and nobody can have drawn on it. If a lost
  // context comes back, redraw() makes the picture again; without one the stand-in goes up (a plain colour where the
  // picture was, until a reload) rather than nothing at all.
  canvasBytes: 0, stub: null,
  texture(tex, redraw) {
    if (!tex || !tex.image || !tex.image.getContext) return tex;
    const area = tex.image.width * tex.image.height;
    tex.userData.gpuSize = [tex.image.width, tex.image.height];
    let ref = null, kept = false;
    const stub = GpuOnly.stub || (GpuOnly.stub = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }));
    const release = () => {
      tex.onUpdate = null;
      if (kept || !tex.image || tex.image === stub || !tex.image.getContext) return;
      ref = new WeakRef(tex.image); tex.image = stub;
      GpuOnly.canvasBytes += area * 4;
    };
    tex.onUpdate = release;
    // (a picture drawn whole again on a new canvas: let that one go too, once it's up)
    tex.userData.gpuRelease = () => { kept = false; tex.onUpdate = release; };
    Object.defineProperty(tex, 'needsUpdate', { configurable: true, set(v) {
      if (v !== true) return;
      if (tex.image === stub) { const c = ref && ref.deref(); if (!c) return; tex.image = c; kept = true; GpuOnly.canvasBytes -= area * 4; }
      tex.version++; tex.source.needsUpdate = true;
    } });
    // (a copy shares the picture: one that's been copied keeps its canvas)
    const clone = tex.clone;
    tex.clone = function () { if (tex.image === stub) { const c = ref && ref.deref(); if (c) tex.image = c; } kept = true; return clone.call(this); };
    if (redraw) renderer.domElement.addEventListener('webglcontextrestored', () => { if (GpuOnly.lost) return; tex.image = redraw(); kept = false; tex.version++; tex.source.needsUpdate = true; tex.onUpdate = release; });
    return tex;
  },
  init() {
    renderer.domElement.addEventListener('webglcontextlost', () => {
      if (!this.n) return;
      this.lost = true;
      try { Save.write(); } catch (e) { /* */ }
      try { HUD.toast('The graphics were reset. Reload the page to carry on: your game is saved.'); } catch (e) { /* */ }
    });
  },
};
// one pending upload range per buffer, grown to cover every change until three.js uploads it (and clears it)
function markRange(attr, start, count) {
  const r = attr.updateRanges;
  if (r.length) { const a = r[0], e = Math.max(a.start + a.count, start + count); a.start = Math.min(a.start, start); a.count = e - a.start; }
  else attr.addUpdateRange(start, count);
  attr.needsUpdate = true;
}
const Cull = {
  TILE: 200, sets: [], views: [], regions: [], bld: [], bldT: -1e9, bldReach: 0, mode: 'view',
  // a merged mesh is split for the views into regions this size (each one more draw call when it's in view, so
  // bigger than the tiles), and only if it's heavy enough for that to pay
  REGION: 400, REGION_MIN: 20000,
  // how far the main view draws: 'haze' (as far as the haze lets anything show) or 'fog' (three.js's fog far + 60 m)
  REACH: 'haze',
  init() {
    if (this.sentinel) return;
    GpuOnly.init();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -500, 0, 0, -500, 0, 0, -500, 0], 3));
    const s = this.sentinel = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
    s.castShadow = true; s.frustumCulled = false; s.name = 'shadow-sentinel';
    s.onBeforeShadow = (r, o, cam, sc) => this.pass(sc);
    scene.add(s);
    scene.children.splice(scene.children.indexOf(s), 1); scene.children.unshift(s);
    // three.js draws the shadow maps inside renderer.render, after it has listed what the picture will show: once
    // they're done, everything goes back to what the pictures draw
    const sm = renderer.shadowMap, draw = sm.render;
    sm.render = function (lights, sc, cam) { draw.call(this, lights, sc, cam); Cull.restore(); };
  },
  // an instanced mesh over the whole city. kind: 'big' (trees: in every shadow map), 'thin' (poles: the near and
  // middle maps), 'small' (furniture: the near map). One that casts no shadow is cut up for the main view only.
  chunk(mesh, kind = 'big') {
    if (!mesh || !mesh.isInstancedMesh) return mesh;
    const n = mesh.count, arr = mesh.instanceMatrix.array, T = this.TILE;
    const groups = new Map();
    for (let i = 0; i < n; i++) {
      const k = Math.floor((arr[i * 16 + 12] + 200) / T) * 1000 + Math.floor((arr[i * 16 + 14] + 200) / T);
      let g = groups.get(k); if (!g) { g = []; groups.set(k, g); }
      g.push(i);
    }
    // a handful, or all in one place: drawn whole, and cast whole into the maps its kind allows
    if (n < 8 || groups.size < 2) { if (mesh.castShadow) this.sets.push({ whole: mesh, chunks: [], kind }); return mesh; }
    // shadow copies only for the heavy ones (the rest cast whole into the maps their kind allows)
    const g0 = mesh.geometry, tris = (g0.index ? g0.index.count : g0.attributes.position.count) / 3 * n;
    const S = this.tiles(mesh, kind, [...groups.values()], mesh.castShadow && tris >= 24000);
    if (mesh.castShadow) this.sets.push(S);
    this.views.push(S);
    return mesh;
  },
  // the instances sorted tile by tile into one array, each tile a run of it: a tile's shadow copy has its run as its
  // own buffer, and the main view's copy packs together the runs of the tiles in view
  tiles(mesh, kind, lists, shadows) {
    const n = mesh.count, nT = lists.length, src = mesh.instanceMatrix.array, g = mesh.geometry;
    mesh.updateMatrixWorld();
    if (!g.boundingSphere) g.computeBoundingSphere();
    const S = {
      whole: mesh, kind, chunks: [], view: null, n, nT, gs: g.boundingSphere,
      start: new Int32Array(nT + 1), pos: new Int32Array(n), tileOf: new Int32Array(n), M: new Float32Array(n * 16), C: null,
      // each tile: its bounding sphere (x, y, z, r; redone after a change), in view, where its run is in the view copy
      sph: new Float32Array(nT * 4), dirty: new Uint8Array(nT).fill(1), vis: new Uint8Array(nT), at: new Int32Array(nT).fill(-1), order: [],
    };
    let p = 0;
    lists.forEach((list, k) => {
      S.start[k] = p;
      for (const i of list) { S.pos[i] = p; S.tileOf[i] = k; S.M.set(src.subarray(i * 16, i * 16 + 16), p * 16); p++; }
    });
    S.start[nT] = p;
    if (shadows) for (let k = 0; k < nT; k++) {
      const s = S.start[k], e = S.start[k + 1], c = new THREE.InstancedMesh(g, mesh.material, e - s);
      c.instanceMatrix = new THREE.InstancedBufferAttribute(S.M.subarray(s * 16, e * 16), 16);
      c.position.copy(mesh.position); c.quaternion.copy(mesh.quaternion); c.scale.copy(mesh.scale);
      c.castShadow = true; c.receiveShadow = false; c.visible = false;
      c.customDepthMaterial = mesh.customDepthMaterial; c.customDistanceMaterial = mesh.customDistanceMaterial;
      c.frustumCulled = true; c.computeBoundingSphere();
      c.name = 'shadow-tile';
      (mesh.parent || scene).add(c);
      S.chunks.push(c);
    }
    const v = S.view = new THREE.InstancedMesh(g, mesh.material, n);
    v.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16).setUsage(THREE.DynamicDrawUsage);
    v.count = 0; v.visible = false; v.frustumCulled = false; v.castShadow = false; v.receiveShadow = mesh.receiveShadow;
    v.position.copy(mesh.position); v.quaternion.copy(mesh.quaternion); v.scale.copy(mesh.scale);
    v.renderOrder = mesh.renderOrder; v.layers.mask = mesh.layers.mask; v.name = 'view-tiles';
    if (mesh.instanceColor) this.colors(S, mesh.instanceColor.array);
    (mesh.parent || scene).add(v);
    // the game keeps changing the whole mesh (a tree crown hidden while the camera is inside it, a lamp post knocked
    // down): each change goes on into its tile's run, its shadow copy and the view, each uploading just that instance
    const I = THREE.InstancedMesh.prototype;
    mesh.setMatrixAt = function (i, m) { I.setMatrixAt.call(this, i, m); Cull.setInst(S, i, m, null); };
    mesh.setColorAt = function (i, c) { I.setColorAt.call(this, i, c); Cull.setInst(S, i, null, c); };
    return S;
  },
  // instance colours, as they're first set: the sorted copy, the shadow copies' runs of it, the view copy's own
  colors(S, src) {
    const C = S.C = new Float32Array(S.n * 3);
    if (src) for (let i = 0; i < S.n; i++) { const p = S.pos[i] * 3; C[p] = src[i * 3]; C[p + 1] = src[i * 3 + 1]; C[p + 2] = src[i * 3 + 2]; }
    S.chunks.forEach((c, k) => { c.instanceColor = new THREE.InstancedBufferAttribute(C.subarray(S.start[k] * 3, S.start[k + 1] * 3), 3); });
    const vc = S.view.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(S.n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    for (const k of S.order) vc.array.set(C.subarray(S.start[k] * 3, S.start[k + 1] * 3), S.at[k] * 3);
    if (S.order.length) markRange(vc, 0, S.n * 3);
  },
  setInst(S, i, m, col) {
    const p = S.pos[i], k = S.tileOf[i], r = p - S.start[k], c = S.chunks[k], o = S.at[k];
    if (m) {
      m.toArray(S.M, p * 16);
      S.dirty[k] = 1;
      if (c) { markRange(c.instanceMatrix, r * 16, 16); c.boundingSphere = null; }
      if (o >= 0) { const a = S.view.instanceMatrix; m.toArray(a.array, (o + r) * 16); markRange(a, (o + r) * 16, 16); }
    }
    if (col) {
      if (!S.C) this.colors(S, null);
      col.toArray(S.C, p * 3);
      if (c) markRange(c.instanceColor, r * 3, 3);
      if (o >= 0) { const a = S.view.instanceColor; col.toArray(a.array, (o + r) * 3); markRange(a, (o + r) * 3, 3); }
    }
  },
  // a tile's bounding sphere, in the world: round the geometry's own sphere at each of its instances
  sphere(S, k) {
    const M = S.M, gs = S.gs, gx = gs.center.x, gy = gs.center.y, gz = gs.center.z;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let p = S.start[k], e = S.start[k + 1]; p < e; p++) {
      const o = p * 16;
      const r = gs.radius * Math.sqrt(Math.max(M[o] * M[o] + M[o + 1] * M[o + 1] + M[o + 2] * M[o + 2], M[o + 4] * M[o + 4] + M[o + 5] * M[o + 5] + M[o + 6] * M[o + 6], M[o + 8] * M[o + 8] + M[o + 9] * M[o + 9] + M[o + 10] * M[o + 10]));
      const x = M[o] * gx + M[o + 4] * gy + M[o + 8] * gz + M[o + 12], y = M[o + 1] * gx + M[o + 5] * gy + M[o + 9] * gz + M[o + 13], z = M[o + 2] * gx + M[o + 6] * gy + M[o + 10] * gz + M[o + 14];
      if (x - r < x0) x0 = x - r; if (x + r > x1) x1 = x + r;
      if (y - r < y0) y0 = y - r; if (y + r > y1) y1 = y + r;
      if (z - r < z0) z0 = z - r; if (z + r > z1) z1 = z + r;
    }
    const W = S.whole.matrixWorld;
    _cullS.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).applyMatrix4(W);
    const q = k * 4;
    S.sph[q] = _cullS.center.x; S.sph[q + 1] = _cullS.center.y; S.sph[q + 2] = _cullS.center.z;
    S.sph[q + 3] = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 * W.getMaxScaleOnAxis();
    S.dirty[k] = 0;
  },
  // the view copy after tiles came into view or went out of it: the runs still in view keep their order (moving up
  // over the gaps), the new ones go on the end; what moved or arrived is uploaded as one range
  pack(S) {
    const order = S.order, V = S.view;
    let w = 0, off = 0, first = Infinity;
    for (let q = 0; q < order.length; q++) {
      const k = order[q];
      if (!S.vis[k]) { S.at[k] = -1; continue; }
      if (S.at[k] !== off) { this.copyRun(S, k, off); if (off < first) first = off; }
      order[w++] = k; off += S.start[k + 1] - S.start[k];
    }
    order.length = w;
    for (let k = 0; k < S.nT; k++) if (S.vis[k] && S.at[k] < 0) {
      this.copyRun(S, k, off); if (off < first) first = off;
      order.push(k); off += S.start[k + 1] - S.start[k];
    }
    if (first < off) { markRange(V.instanceMatrix, first * 16, (off - first) * 16); if (S.C) markRange(V.instanceColor, first * 3, (off - first) * 3); }
    V.count = off;
  },
  copyRun(S, k, off) {
    const s = S.start[k], e = S.start[k + 1];
    S.view.instanceMatrix.array.set(S.M.subarray(s * 16, e * 16), off * 16);
    if (S.C) S.view.instanceColor.array.set(S.C.subarray(s * 3, e * 3), off * 3);
    S.at[k] = off;
  },
  // how far the main view draws. 'fog' (the V65 plan): three.js's fog far + 60 m. 'haze': where the haze (04a_atmos)
  // takes 99.3% of anything's colour (its optical depth reaches 5), looking level from the camera's height (a ray
  // climbing to a tower's top meets a little less: hence 99.3, not 98). The haze is light (about 40% at 1.7 km
  // from the street, less from up high), so in clear air that's far past the city and nothing that shows is
  // dropped; in a storm it's about 3.5 km, under water about 110 m.
  reach(camY) {
    if (this.REACH === 'fog') return scene.fog ? scene.fog.far + 60 : Infinity;
    const F = Atmos.U.uFogP.value, D = 5;
    if (F.w < 1 - Math.exp(-D)) return Infinity;
    const d = F.x * Math.exp(-F.y * Math.max(camY, 0));
    return d > 1e-9 ? D / d : Infinity;
  },
  // before the main view is drawn: the tiles it can see packed into the view copies, the regions and building chunks
  // past its reach hidden
  view(cam = camera) {
    this.mode = 'view';
    cam.updateMatrixWorld();
    _cullM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    _cullFr.setFromProjectionMatrix(_cullM);
    const e = cam.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], far = this.reach(cy);
    for (const S of this.views) {
      let changed = false;
      for (let k = 0; k < S.nT; k++) {
        if (S.dirty[k]) this.sphere(S, k);
        const q = k * 4, x = S.sph[q], y = S.sph[q + 1], z = S.sph[q + 2], r = S.sph[q + 3];
        let v = Math.hypot(x - cx, y - cy, z - cz) - r < far;
        if (v) { _cullS.center.set(x, y, z); _cullS.radius = r; v = _cullFr.intersectsSphere(_cullS); }
        if ((v ? 1 : 0) !== S.vis[k]) { S.vis[k] = v ? 1 : 0; changed = true; }
      }
      if (changed) this.pack(S);
    }
    const out = b => Math.hypot(b.center.x - cx, b.center.y - cy, b.center.z - cz) - b.radius > far;
    for (const G of this.regions) for (const r of G.parts) r.userData.out = out(r.userData.ws);
    // (the building chunks a few times a second, or at once when the reach grows: coming up out of the water)
    const now = performance.now();
    if (now - this.bldT > 250 || far > this.bldReach * 1.05) {
      this.bldT = now; this.bldReach = far;
      for (const m of this.bld) m.userData.out = out(m.userData.ws);
    }
    this.restore();
  },
  // what the pictures draw (put back after the shadow maps): the main view's tiles, or everything (Cull.full)
  restore() {
    const full = this.mode === 'full';
    for (const s of this.sets) for (const c of s.chunks) c.visible = false;
    for (const m of this.far) m.visible = false;
    for (const S of this.views) { S.whole.visible = full; S.view.visible = !full && S.view.count > 0; }
    for (const G of this.regions) { if (G.whole) G.whole.visible = false; for (const r of G.parts) r.visible = full || !r.userData.out; }
    for (const m of this.bld) m.visible = full || !m.userData.out;
  },
  // (the old name for it: before a picture, the tiles and stand-ins of the shadow maps out of it)
  reset() { this.restore(); },
  // pictures that look elsewhere (the barbershop's mirror, the cinema's film) draw everything, until Cull.view
  full(on) { this.mode = on ? 'full' : 'view'; this.restore(); },
  // a merged mesh spread over the city, split by region for the views (three.js culls each piece against the frustum,
  // Cull.view those past the reach). One that casts shadows casts through the same pieces, as tiles (Cull.pass): the
  // mesh itself is let go either way, so nothing is kept twice.
  region(mesh) {
    if (!mesh || !mesh.isMesh || mesh.isInstancedMesh || Array.isArray(mesh.material) || mesh.material.transparent) return;
    const g = mesh.geometry, P = g.attributes.position, I = g.index, T = this.REGION;
    if (g.groups.length || Object.keys(g.morphAttributes).length || Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute)) return;
    if ((I ? I.count : P.count) / 3 < this.REGION_MIN) return;
    mesh.updateMatrixWorld();
    const e = mesh.matrixWorld.elements, nTri = (I ? I.count : P.count) / 3, tiles = new Map();
    for (let t = 0; t < nTri; t++) {
      let sx = 0, sz = 0;
      for (let k = 0; k < 3; k++) {
        const i = I ? I.getX(t * 3 + k) : t * 3 + k, x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        sx += e[0] * x + e[4] * y + e[8] * z + e[12]; sz += e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      const key = Math.floor((sx / 3 + 200) / T) * 1000 + Math.floor((sz / 3 + 200) / T);
      let a = tiles.get(key); if (!a) { a = []; tiles.set(key, a); }
      a.push(t);
    }
    if (tiles.size < 2) return;
    const parent = mesh.parent || scene, parts = [], remap = I ? new Int32Array(P.count).fill(-1) : null;
    for (const list of tiles.values()) {
      const pg = new THREE.BufferGeometry();
      if (I) {
        // (an indexed mesh stays indexed: the corners its triangles there use, once each)
        const used = [], idx = new Uint32Array(list.length * 3);
        let o = 0;
        for (const t of list) for (let k = 0; k < 3; k++) { const v = I.getX(t * 3 + k); if (remap[v] < 0) { remap[v] = used.length; used.push(v); } idx[o++] = remap[v]; }
        for (const v of used) remap[v] = -1;
        for (const nm in g.attributes) {
          const A = g.attributes[nm], n = A.itemSize, src = A.array, out = new src.constructor(used.length * n);
          used.forEach((v, j) => { for (let c = 0; c < n; c++) out[j * n + c] = src[v * n + c]; });
          pg.setAttribute(nm, new THREE.BufferAttribute(out, n, A.normalized));
        }
        pg.setIndex(new THREE.BufferAttribute(used.length > 65535 ? idx : Uint16Array.from(idx), 1));
      } else for (const nm in g.attributes) {
        const A = g.attributes[nm], n = A.itemSize, src = A.array, out = new src.constructor(list.length * 3 * n);
        let o = 0;
        for (const t of list) for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * n; for (let c = 0; c < n; c++) out[o++] = src[i + c]; }
        pg.setAttribute(nm, new THREE.BufferAttribute(out, n, A.normalized));
      }
      pg.computeBoundingSphere();
      const r = new THREE.Mesh(pg, mesh.material);
      r.position.copy(mesh.position); r.quaternion.copy(mesh.quaternion); r.scale.copy(mesh.scale);
      r.matrixAutoUpdate = mesh.matrixAutoUpdate; r.matrix.copy(mesh.matrix); r.matrixWorld.copy(mesh.matrixWorld);
      r.castShadow = mesh.castShadow; r.receiveShadow = mesh.receiveShadow; r.renderOrder = mesh.renderOrder; r.layers.mask = mesh.layers.mask;
      r.customDepthMaterial = mesh.customDepthMaterial;
      r.name = 'view-region'; r.userData.out = false; r.userData.region = true; r.userData.ws = pg.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
      GpuOnly.geo(pg);
      parent.add(r); parts.push(r);
    }
    if (mesh.castShadow) {
      // (into the maps its height allows, as Cull.scan would have put it; a mesh held to the sharper maps
      // (Cascades.cap) holds its pieces there too)
      const yr = new THREE.Box3().setFromBufferAttribute(P).applyMatrix4(mesh.matrixWorld);
      this.sets.push({ whole: null, chunks: parts, kind: yr.max.y - yr.min.y < 8 ? 'thin' : 'big', parts: true });
      const L = this.limited.get(mesh);
      if (L) { this.limited.delete(mesh); for (const r of parts) this.limited.set(r, { upTo: L.upTo, gone: 0 }); }
    }
    parent.remove(mesh); g.dispose();
    this.regions.push({ whole: null, parts });
  },
  // what the main view drew last (for the tests)
  stats() {
    let tiles = 0, inView = 0, inst = 0, drawn = 0, parts = 0, partsOn = 0;
    for (const S of this.views) { tiles += S.nT; inView += S.order.length; inst += S.n; drawn += S.view.count; }
    for (const G of this.regions) for (const r of G.parts) { parts++; if (!r.userData.out) partsOn++; }
    return { meshes: this.views.length, tiles, inView, inst, drawn, regions: this.regions.length, parts, partsOn, bld: this.bld.length, bldOn: this.bld.filter(m => !m.userData.out).length, reach: Math.round(Math.min(this.reach(camera.position.y), 1e6)), mode: this.REACH };
  },
  // several meshes in one place (a block's walls, trims, roofs...) cast through one merged copy (positions only):
  // one draw per block in the near and middle maps instead of one per material; the widest map uses stand-ins
  shadowCopy(meshes) {
    const parts = [];
    let n = 0;
    for (const m of meshes) {
      if (!m.castShadow) continue;
      m.updateMatrixWorld();
      const g = m.geometry, P = g.attributes.position, I = g.index;
      parts.push({ m, P, I, cnt: I ? I.count : P.count }); n += I ? I.count : P.count;
      m.castShadow = false;
    }
    if (!n) return;
    const arr = new Float32Array(n * 3);
    let o = 0;
    const v = new THREE.Vector3();
    for (const p of parts) for (let k = 0; k < p.cnt; k++) {
      const i = p.I ? p.I.getX(k) : k;
      v.fromBufferAttribute(p.P, i).applyMatrix4(p.m.matrixWorld);
      arr[o++] = v.x; arr[o++] = v.y; arr[o++] = v.z;
    }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(arr, 3)); cg.computeBoundingSphere();
    GpuOnly.geo(cg);
    const mat = this.shadowMat || (this.shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    const c = new THREE.Mesh(cg, mat);
    c.castShadow = true; c.visible = false; c.name = 'shadow-block'; c.matrixAutoUpdate = false;
    scene.add(c);
    this.sets.push({ whole: null, chunks: [c], kind: 'block' });
  },
  // a merged static mesh spread over the city (street furniture, café tables, kerbs): its triangles sorted into
  // tiles, positions only, as shadow-only copies; the mesh itself then casts only into the widest map, if anything
  splitMesh(mesh, kind) {
    const g = mesh.geometry, P = g.attributes.position, I = g.index, T = this.TILE;
    mesh.updateMatrixWorld();
    const e = mesh.matrixWorld.elements;
    const nTri = (I ? I.count : P.count) / 3, tiles = new Map(), v = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let t = 0; t < nTri; t++) {
      for (let k = 0; k < 3; k++) {
        const i = I ? I.getX(t * 3 + k) : t * 3 + k, x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        v[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      const key = Math.floor(((v[0] + v[3] + v[6]) / 3 + 200) / T) * 1000 + Math.floor(((v[2] + v[5] + v[8]) / 3 + 200) / T);
      let a = tiles.get(key); if (!a) { a = []; tiles.set(key, a); }
      for (let k = 0; k < 9; k++) a.push(v[k]);
    }
    const mat = this.shadowMat || (this.shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: mesh.material.side }));
    const chunks = [];
    for (const a of tiles.values()) {
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); cg.computeBoundingSphere();
      GpuOnly.geo(cg);
      const c = new THREE.Mesh(cg, mat);
      c.castShadow = true; c.visible = false; c.name = 'shadow-tile'; c.matrixAutoUpdate = false;
      scene.add(c); chunks.push(c);
    }
    this.sets.push({ whole: mesh, chunks, kind });
  },
  // after everything is built: the city-wide merged meshes that cast shadows get split, and the building chunks are
  // listed for the main view's reach
  async scan() {
    const known = new Set([...this.near, ...this.sets.map(s => s.whole).filter(Boolean)]), _b = new THREE.Box3();
    for (const o of scene.children.slice()) {
      await Boot.breathe();
      if (!o.isMesh || o.isInstancedMesh || !o.castShadow || known.has(o) || o.userData.region || o.geometry.isInstancedBufferGeometry) continue;
      if (!o.geometry.attributes.position || o.geometry.attributes.position.count < 3000 || Array.isArray(o.material)) continue;
      if (o.geometry.drawRange.count !== Infinity) continue;
      _b.setFromObject(o);
      const ext = Math.max(_b.max.x - _b.min.x, _b.max.z - _b.min.z);
      if (ext < 260) continue;
      this.splitMesh(o, _b.max.y - _b.min.y < 8 ? 'thin' : 'big');
    }
    this.bld = (World.buildingMeshes || []).slice();
    for (const m of this.bld) {
      m.updateMatrixWorld();
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      m.userData.ws = m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld); m.userData.out = false;
    }
  },
  // the widest shadow map draws stand-ins: plain boxes for the buildings instead of every ledge and window frame
  near: [], far: [], limited: new Map(),
  // casts only into the maps up to 'near' or 'mid' (switched per map, so a skipped one costs nothing)
  limit(obj, upTo) { if (obj.castShadow) this.limited.set(obj, { upTo, gone: 0 }); },
  notFar(mesh) { if (mesh && mesh.castShadow) this.near.push(mesh); },
  farOnly(mesh) { GpuOnly.geo(mesh.geometry); mesh.castShadow = true; mesh.visible = false; mesh.frustumCulled = false; this.far.push(mesh); scene.add(mesh); },
  // as each shadow map starts: the tiles that could throw a shadow into it. Its camera looks down the light; a tile
  // counts if it's over the map's square and not so far up the light that even its tallest thing (a palm, a lamp
  // post, a bin) couldn't reach down into the map. (The whole meshes, out of the main view, are back in for it.)
  pass(sc) {
    const role = sc.userData.role || 'near', D = sc.userData.D || 1000, sinEl = sc.userData.sinEl || 0.5, R = sc.right;
    const M = sc.matrixWorldInverse.elements;
    for (const S of this.views) S.whole.visible = true;
    for (const G of this.regions) if (G.whole) G.whole.visible = true;
    for (const m of this.near) m.castShadow = role !== 'far';
    for (const m of this.far) m.visible = role === 'far';
    for (const [o, L] of this.limited) {
      // out of the world (a car that drove off and was removed, a part not put on yet): forgotten after a while
      let r = o; while (r.parent) r = r.parent;
      if (r !== scene) { if (++L.gone > 900) { this.limited.delete(o); o.castShadow = true; } continue; }
      L.gone = 0;
      o.castShadow = role === 'near' || (role === 'mid' && L.upTo === 'mid');
    }
    for (const s of this.sets) {
      const allowed = role === 'near' || (role === 'mid' && s.kind !== 'small') || (role === 'far' && s.kind === 'big');
      if (!s.chunks.length) { s.whole.castShadow = allowed; continue; }
      if (!s.whole && !s.parts && role === 'far') { for (const c of s.chunks) c.visible = false; continue; }
      // (a mesh's own tiles in the near and middle maps, its whole in the widest; a region's pieces in all of them.
      // Booleans throughout: three.js skips only visible === false, so an undefined here draws the tile anyway)
      const tiles = allowed && (role !== 'far' || !!s.parts);
      const H = s.kind === 'block' ? 200 : s.kind === 'big' ? 32 : s.kind === 'thin' ? 12 : 4;
      const reach = H / sinEl + R * 1.2 + 10;
      for (const c of s.chunks) {
        let on = tiles;
        if (on) {
          if (c.isInstancedMesh && !c.boundingSphere) c.computeBoundingSphere();
          const b = c.isInstancedMesh ? c.boundingSphere : c.geometry.boundingSphere, x = b.center.x, y = b.center.y, z = b.center.z, r = b.radius;
          const u = M[0] * x + M[4] * y + M[8] * z + M[12], v = M[1] * x + M[5] * y + M[9] * z + M[13], w = M[2] * x + M[6] * y + M[10] * z + M[14];
          on = Math.abs(u) < R + r && Math.abs(v) < R + r + H && D + w - r < reach;
        }
        c.visible = !!on;
      }
      if (s.whole) s.whole.castShadow = allowed && role === 'far';
    }
  },
};

// ---------- resolution that follows the frame rate ----------
// The picture is drawn at a fraction of the screen's resolution and scaled up, so effects stay on when the computer
// is slow: if frames take too long and the time isn't going on the game itself, the fraction comes down a step; when
// there's room again it goes back up. A step that doesn't make frames faster is taken back.
const DynRes = {
  scale: 1, min: 0.55, acc: 0, n: 0, sim: 0, worst: 0, hold: 0, good: 0, lastDown: null, slowT: 0, quiet: 2,
  reset(quiet = 2) { this.acc = this.n = this.sim = this.worst = 0; this.good = 0; this.lastDown = null; this.quiet = quiet; },
  set(s) {
    s = clamp(Math.round(s * 100) / 100, this.min, 1);
    if (s === this.scale) return;
    this.scale = s;
    Post.resize();
  },
  // dt: time since the last frame (s), sim: time spent on the game's own update (s)
  frame(dt, sim) {
    if (this.quiet > 0) { this.quiet -= dt; return; }
    this.acc += dt; this.n++; this.sim += sim; this.worst = Math.max(this.worst, dt);
    if (this.acc < 1) return;
    const ft = this.acc / this.n, simT = this.sim / this.n, hitch = this.worst > 0.25;
    this.acc = this.n = this.sim = this.worst = 0;
    if (hitch) return;   // loading something or a stall: says nothing about the resolution
    if (this.hold > 0) this.hold--;
    this.lastFt = ft;
    // (the game's own work slowing the frames: fewer people and cars about)
    Crowds.judge(ft, simT);
    // slower than ~52 fps, and not because of the game's own work: draw fewer pixels
    if (ft > 1 / 52 && simT < ft * 0.55) {
      this.good = 0;
      if (this.lastDown && ft > this.lastDown.ft * 0.97) {
        // the last step down didn't help: the time is going somewhere else, so take it back for a while
        this.set(this.lastDown.from); this.lastDown = null; this.hold = 25; return;
      }
      if (this.hold === 0 && this.scale > this.min) {
        this.lastDown = { from: this.scale, ft };
        this.set(this.scale - (ft > 1 / 30 ? 0.12 : 0.06));
        return;
      }
    } else if (ft < 1 / 58.5) {
      this.lastDown = null;
      // steady at 60: try a little more
      if (++this.good >= 3 && this.scale < 1) { this.good = 0; this.set(this.scale + 0.05); this.hold = 3; }
    } else { this.good = 0; this.lastDown = null; }
    // still slow at the lowest resolution: say once where the faster setting is
    if (this.scale <= this.min + 0.001 && ft > 1 / 28 && Save.d.settings.quality === 'high') {
      this.slowT++;
      if (this.slowT === 12 && !Save.d.slowTip) { Save.d.slowTip = true; HUD.toast('Running slowly: Settings > Graphics > Fast is smoother'); }
    } else this.slowT = 0;
  },
};

// boxes as one mesh (for shadow stand-ins): each [x0, x1, y0, y1, z0, z1]
function boxesGeometry(list) {
  const pos = new Float32Array(list.length * 24), idx = new Uint32Array(list.length * 36);
  const F = [[0, 2, 1, 0, 3, 2], [4, 5, 6, 4, 6, 7], [0, 1, 5, 0, 5, 4], [2, 3, 7, 2, 7, 6], [1, 2, 6, 1, 6, 5], [0, 4, 7, 0, 7, 3]];
  list.forEach((b, k) => {
    const [x0, x1, y0, y1, z0, z1] = b, o = k * 8;
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    v.forEach((p, i) => pos.set(p, (o + i) * 3));
    let j = k * 36;
    for (const f of F) for (const i of f) idx[j++] = o + i;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}
