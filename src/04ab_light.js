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

// ---------- shadow casting by area ----------
// Trees, street lights and street furniture are each one instanced mesh for the whole city: one draw call in the main
// view. For the sharper shadow maps, which only cover the area around the view, each also gets copies split into
// 200 m tiles, so a map only draws the tiles it touches instead of every tree in the city. The copies are hidden from
// the main view and shown only while the shadow maps are drawn (a sentinel, first in the scene, switches them for
// each map). The widest map uses the whole mesh again, for the big things only.
const Cull = {
  TILE: 200, sets: [],
  init() {
    if (this.sentinel) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -500, 0, 0, -500, 0, 0, -500, 0], 3));
    const s = this.sentinel = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
    s.castShadow = true; s.frustumCulled = false; s.name = 'shadow-sentinel';
    s.onBeforeShadow = (r, o, cam, sc) => this.pass(sc);
    scene.add(s);
    scene.children.splice(scene.children.indexOf(s), 1); scene.children.unshift(s);
  },
  // kind: 'big' (trees: in every map), 'thin' (poles: the near and middle maps), 'small' (furniture: the near map)
  chunk(mesh, kind = 'big') {
    if (!mesh || !mesh.isInstancedMesh || !mesh.castShadow) return mesh;
    const n = mesh.count, arr = mesh.instanceMatrix.array, T = this.TILE;
    // only worth it for the heavy ones; the rest cast as a whole into the maps their kind allows
    const g0 = mesh.geometry, tris = (g0.index ? g0.index.count : g0.attributes.position.count) / 3 * n;
    if (tris < 24000 || n < 8) { this.sets.push({ whole: mesh, chunks: [], kind }); return mesh; }
    const groups = new Map(), tileOf = new Int32Array(n), slotOf = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const k = Math.floor((arr[i * 16 + 12] + 200) / T) * 1000 + Math.floor((arr[i * 16 + 14] + 200) / T);
      let g = groups.get(k); if (!g) { g = []; groups.set(k, g); }
      g.push(i);
    }
    if (groups.size < 2) { this.sets.push({ whole: mesh, chunks: [], kind }); return mesh; }
    const chunks = [];
    for (const list of groups.values()) {
      const c = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length);
      list.forEach((i, j) => { tileOf[i] = chunks.length; slotOf[i] = j; c.instanceMatrix.array.set(arr.subarray(i * 16, i * 16 + 16), j * 16); });
      if (mesh.instanceColor) {
        c.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
        list.forEach((i, j) => c.instanceColor.array.set(mesh.instanceColor.array.subarray(i * 3, i * 3 + 3), j * 3));
      }
      c.position.copy(mesh.position); c.quaternion.copy(mesh.quaternion); c.scale.copy(mesh.scale);
      c.castShadow = true; c.receiveShadow = false; c.visible = false;
      c.customDepthMaterial = mesh.customDepthMaterial; c.customDistanceMaterial = mesh.customDistanceMaterial;
      c.frustumCulled = true; c.computeBoundingSphere();
      c.name = 'shadow-tile';
      (mesh.parent || scene).add(c);
      chunks.push(c);
    }
    // the game keeps changing the whole mesh (a tree hidden when the camera is inside it, a lamp post knocked down):
    // pass each change on to the tile copy
    const I = THREE.InstancedMesh.prototype;
    mesh.setMatrixAt = function (i, m) {
      I.setMatrixAt.call(this, i, m);
      const c = chunks[tileOf[i]];
      if (c) { I.setMatrixAt.call(c, slotOf[i], m); c.instanceMatrix.needsUpdate = true; c.boundingSphere = null; }
    };
    mesh.setColorAt = function (i, col) {
      I.setColorAt.call(this, i, col);
      const c = chunks[tileOf[i]];
      if (c) { I.setColorAt.call(c, slotOf[i], col); c.instanceColor.needsUpdate = true; }
    };
    this.sets.push({ whole: mesh, chunks, kind });
    return mesh;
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
      const c = new THREE.Mesh(cg, mat);
      c.castShadow = true; c.visible = false; c.name = 'shadow-tile'; c.matrixAutoUpdate = false;
      scene.add(c); chunks.push(c);
    }
    this.sets.push({ whole: mesh, chunks, kind });
  },
  // after everything is built: the city-wide merged meshes that cast shadows get split
  scan() {
    const known = new Set([...this.near, ...this.sets.map(s => s.whole).filter(Boolean)]), _b = new THREE.Box3();
    for (const o of scene.children.slice()) {
      if (!o.isMesh || o.isInstancedMesh || !o.castShadow || known.has(o) || o.geometry.isInstancedBufferGeometry) continue;
      if (!o.geometry.attributes.position || o.geometry.attributes.position.count < 3000 || Array.isArray(o.material)) continue;
      if (o.geometry.drawRange.count !== Infinity) continue;
      _b.setFromObject(o);
      const ext = Math.max(_b.max.x - _b.min.x, _b.max.z - _b.min.z);
      if (ext < 260) continue;
      this.splitMesh(o, _b.max.y - _b.min.y < 8 ? 'thin' : 'big');
    }
  },
  // the widest map draws stand-ins: plain boxes for the buildings instead of every ledge and window frame
  near: [], far: [], limited: new Map(),
  // casts only into the maps up to 'near' or 'mid' (switched per map, so a skipped one costs nothing)
  limit(obj, upTo) { if (obj.castShadow) this.limited.set(obj, { upTo, gone: 0 }); },
  notFar(mesh) { if (mesh && mesh.castShadow) this.near.push(mesh); },
  farOnly(mesh) { mesh.castShadow = true; mesh.visible = false; mesh.frustumCulled = false; this.far.push(mesh); scene.add(mesh); },
  // before the frame: the main view draws the whole meshes, never the tiles or stand-ins
  reset() {
    for (const s of this.sets) for (const c of s.chunks) c.visible = false;
    for (const m of this.far) m.visible = false;
  },
  // as each shadow map starts: the tiles that could throw a shadow into it. Its camera looks down the light; a tile
  // counts if it's over the map's square and not so far up the light that even its tallest thing (a palm, a lamp
  // post, a bin) couldn't reach down into the map
  pass(sc) {
    const role = sc.userData.role || 'near', D = sc.userData.D || 1000, sinEl = sc.userData.sinEl || 0.5, R = sc.right;
    const M = sc.matrixWorldInverse.elements;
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
      if (!s.whole && role === 'far') { for (const c of s.chunks) c.visible = false; continue; }
      const tiles = allowed && role !== 'far';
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
        c.visible = on;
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
