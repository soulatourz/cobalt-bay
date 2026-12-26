// ============================================================
// Backdrop: dry chaparral hills to the north and west with houses scattered up their slopes (their lights
// come on at night), radio masts on the ridge, low-rise city beyond the freeway sound walls, and container
// ships waiting off the coast. Nothing here is reachable; it's there to put the city in a place.
// ============================================================
// a hill the estate is cut into: rising behind and beside the terrace, never over it
function estateMound(x, z) {
  const ex = Math.max(EST.x0 - 12 - x, 0, x - EST.x1 - 12), ez = Math.max(EST.z0 - 12 - z, 0);
  if (z > EST.z1 + 40) return -2;
  const d = Math.hypot(ex, ez);
  const inside = ex === 0 && ez === 0;
  if (inside) return z < EST.z1 ? EST.y - 3 : -2;
  const side = smooth01((EST.z1 + 40 - z) / 120);
  return (EST.y - 3) + (28 + 60 * fbm2(x / 300, z / 300)) * smooth01(d / 90) * side - 8 * (1 - side);
}
function hillHeight(x, z) {
  const em = (x > EST.x0 - 260 && x < EST.x1 + 260 && z < EST.z1 + 60 && z > EST.z0 - 400) ? estateMound(x, z) : -2;
  let h = Math.max(hillHeightBase(x, z), em);
  // the army post sits on graded flats: the hills only start beyond its fence
  if (x < -40 && x > BASE.x0 - 260 && z > BASE.z0 - 260 && z < BASE.z1 + 200) {
    const ex = Math.max(BASE.x0 - 25 - x, 0), ez = Math.max(BASE.z0 - 25 - z, 0, z - BASE.z1 - 25);
    h = Math.min(h, -2 + 600 * smooth01(Math.hypot(ex, ez) / 240) * smooth01(Math.hypot(ex, ez) / 240));
  }
  return h;
}
function hillHeightBase(x, z) {
  // distance outside the city on the north and west sides
  const dn = -z - 340, dw = -x - 340;
  const r = Math.max(dn, dw);
  if (r <= 0) return -2;
  const n = fbm2(x / 900, z / 900), m = fbm2(x / 260 + 7.3, z / 260 - 2.1);
  let h = (40 + 520 * Math.pow(n, 1.35)) * smooth01(r / 900) + 60 * m * smooth01(r / 400);
  // ridged peaks further back
  const rg = 1 - Math.abs(fbm2(x / 520 - 3.1, z / 520 + 8.4) * 2 - 1);
  h += 260 * rg * rg * smooth01((r - 500) / 1200);
  // the range comes down to the sea in the west, past the beach
  if (dw > 0) h *= smooth01((SEA_Z + 520 - z) / 700);
  // east of the city the hills fall away to the harbour
  if (x > W + 120) h *= smooth01((W + 900 - x) / 800);
  return h - 2;
}
function hn(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hn(ix, iz), hn(ix + 1, iz), u), lerp(hn(ix, iz + 1), hn(ix + 1, iz + 1), u), v);
}
function fbm2(x, z) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise2(x * f, z * f); f *= 2.03; a *= 0.5; } return s / 0.97; }

const _tmpC = new THREE.Color();
const Backdrop = {
  init() {
    this.hills();
    this.soundWalls();
    this.sprawl();
    this.ships();
  },
  hills() {
    // one terrain mesh: finer near the city, coarse far away
    const xs = [], zs = [];
    // (V66: the fine band runs on past the grid's new east edge)
    for (let x = -3600; x <= Math.max(3800, W + 1000); x += x > -1400 && x < Math.max(2200, W + 400) ? 30 : 80) xs.push(x);
    for (let z = -3600; z <= SEA_Z + 900; z += z > -1400 ? 30 : 80) zs.push(z);
    const nx = xs.length, nz = zs.length;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
    const hgt = (x, z) => hillHeight(x, z);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = xs[i], z = zs[j], y = hgt(x, z), k = j * nx + i;
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      uv[k * 2] = x / 70; uv[k * 2 + 1] = -z / 70;
      // shaded canyons are greener (chaparral), sunny slopes golden, high ridges rockier
      const s = (hgt(x + 20, z) - hgt(x - 20, z)) / 40, t = (hgt(x, z + 20) - hgt(x, z - 20)) / 40;
      const north = clamp(-t * 2 + 0.3, 0, 1), steep = clamp(Math.hypot(s, t) * 1.4, 0, 1);
      const g = fbm2(x / 180, z / 180);
      const c = new THREE.Color().setRGB(lerp(0.92, 0.55, north * 0.7 + g * 0.3), lerp(0.84, 0.66, north * 0.7 + g * 0.3), lerp(0.66, 0.52, north * 0.7));
      c.lerp(new THREE.Color(0.8, 0.74, 0.66), steep * 0.35 * smooth01(y / 400));
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const idx = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if (pos[a * 3 + 1] < -1.9 && pos[b * 3 + 1] < -1.9 && pos[c * 3 + 1] < -1.9 && pos[d * 3 + 1] < -1.9) continue;
      // (V156: Coyote Ridge has its own finer ground: 02z_ridge.js)
      if (xs[i] >= RIDGE.x0 && xs[i + 1] <= RIDGE.x1 && zs[j] >= RIDGE.z0 && zs[j + 1] <= RIDGE.z1) continue;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const tex = Tex.terrain_c;
    const m = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.95, metalness: 0 });
    this.hillMat = m;
    // (V103) the hills as dry Californian hillside, not a smeared texture: the ground picture at three scales (so it
    // neither smears up close nor repeats far off), dark clumps of chaparral scrub over golden grass on the gentler
    // slopes, bare rock with its layers showing where it's steep, and gullies darker where the scrub follows the water
    m.onBeforeCompile = sh => {
      // (V150: the city's haze and fog on the hills too: they had their own shader and missed it, standing out crisp)
      Atmos.inject(sh, m);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHW; varying vec3 vHN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvHW = (modelMatrix * vec4(transformed, 1.0)).xyz; vHN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vHW; varying vec3 vHN;
float hH(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hV(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hH(i), hH(i + vec2(1, 0)), f.x), mix(hH(i + vec2(0, 1)), hH(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        {
          float dc = length(vHW.xz - cameraPosition.xz);
          vec3 tA = texture2D(map, vHW.xz * (1.0 / 19.0)).rgb, tB = texture2D(map, vHW.xz * (1.0 / 310.0) + 0.37).rgb;
          float near = 1.0 - smoothstep(120.0, 600.0, dc);
          diffuseColor.rgb *= mix(1.0, 0.6 + 0.9 * dot(tA, vec3(0.333)), 0.5 * near) * (0.78 + 0.5 * dot(tB, vec3(0.333)));
          float slope = 1.0 - clamp(vHN.y, 0.0, 1.0);
          float n1 = hV(vHW.xz / 16.0), n2 = hV(vHW.xz / 61.0 + 3.1), n3 = hV(vHW.xz / 240.0 + 7.7);
          // gullies: the scrub thickens along the creases where water runs
          float gully = smoothstep(0.62, 0.9, 1.0 - abs(hV(vHW.xz / 140.0 + 1.3) * 2.0 - 1.0));
          float scrub = smoothstep(0.5, 0.72, n1 * 0.5 + n2 * 0.3 + n3 * 0.2 + gully * 0.25) * (1.0 - smoothstep(0.5, 0.75, slope));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.24, 0.15) * (0.8 + 0.4 * n1), scrub * 0.66);
          // bare rock where it's steep: grey-brown, banded along its layers
          float rock = smoothstep(0.38, 0.62, slope + (n2 - 0.5) * 0.3);
          vec3 rc = vec3(0.45, 0.4, 0.34) * (0.8 + 0.35 * hV(vec2(vHW.y * 0.6, (vHW.x + vHW.z) * 0.015))) * (0.85 + 0.3 * n1);
          diffuseColor.rgb = mix(diffuseColor.rgb, rc, rock * 0.85);
        }`);
    };
    m.customProgramCacheKey = () => 'hills-v150';
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    scene.add(mesh);
    // houses on the lower slopes, and their lights at night
    const R = mulberry32(4242);
    const houses = [], lights = [];
    // (V104: fewer, so they read as neighbourhoods tucked into the folds, not salt sprinkled over the hills)
    for (let k = 0; k < 9000 && houses.length < 1050; k++) {
      const x = -3200 + R() * 6800, z = -3200 + R() * (SEA_Z + 3600);
      const y = hillHeight(x, z);
      if (y < 4 || y > 300) continue;
      if (x > EST.x0 - 70 && x < EST.x1 + 70 && z > EST.z0 - 70 && z < EST.z1 + 40) continue;
      const s = (hillHeight(x + 8, z) - hillHeight(x - 8, z)) / 16, t = (hillHeight(x, z + 8) - hillHeight(x, z - 8)) / 16;
      if (Math.hypot(s, t) > 0.55) continue;
      // in clusters along the canyons and the lower ridges
      if (fbm2(x / 300 + 11, z / 300) < 0.48 - y / 1400) continue;
      houses.push({ x, y, z, r: R() * TAU, w: 9 + R() * 8, d: 8 + R() * 7, h: 3.5 + R() * 3 });
      if (R() < 0.7) lights.push(x + (R() - 0.5) * 8, y + 2 + R() * 2, z + (R() - 0.5) * 8);
    }
    // (V156: none on Coyote Ridge, which you can walk now)
    for (let i = houses.length - 1; i >= 0; i--) if (nearRidge(houses[i].x, houses[i].z, 20)) houses.splice(i, 1);
    for (let i = lights.length - 3; i >= 0; i -= 3) if (nearRidge(lights[i], lights[i + 2], 20)) lights.splice(i, 3);
    const hb = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const hm = new THREE.InstancedMesh(hb, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), houses.length);
    const roof = new THREE.ConeGeometry(0.75, 0.5, 4, 1).rotateY(Math.PI / 4).translate(0, 1.2, 0);
    const rm = new THREE.InstancedMesh(roof, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), houses.length);
    houses.forEach((h, i) => {
      setInst(hm, i, h.x, h.y - 1, h.z, h.r, h.w, h.h, h.d);
      setInst(rm, i, h.x, h.y - 1 + h.h * 0.15, h.z, h.r, h.w * 1.02, h.h * 0.85, h.d * 1.02);
      // (V104) seen from miles off, a white wall is a grey-beige speck in the haze, half in its own shade: muted toward
      // the hillside's own colour, roofs dark
      const c = LA_PAINT.stucco[Math.floor(R() * LA_PAINT.stucco.length)];
      hm.setColorAt(i, _col.set(c).multiplyScalar(0.62 + R() * 0.12).lerp(_tmpC.setRGB(0.55, 0.5, 0.4), 0.3));
      rm.setColorAt(i, _col.set(R() < 0.6 ? '#7a3a28' : '#4a4644'));
    });
    hm.instanceColor.needsUpdate = rm.instanceColor.needsUpdate = true;
    hm.receiveShadow = rm.receiveShadow = true;
    scene.add(hm, rm);
    // a scatter of dark scrub and trees on the hills (and a tree or two in most yards, V104, half-hiding the houses)
    const trees = [];
    for (const h of houses) if (R() < 0.75) { const a = R() * TAU, r = 6 + R() * 6; const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; trees.push([x, hillHeight(x, z), z, 4 + R() * 4]); }
    for (let k = 0; k < 16000 && trees.length < 3300; k++) {
      const x = -3200 + R() * 6800, z = -3200 + R() * (SEA_Z + 3600);
      const y = hillHeight(x, z);
      if (y < 3) continue;
      if (fbm2(x / 140, z / 140 + 5) < 0.52) continue;
      trees.push([x, y, z, 3 + R() * 6]);
    }
    // (V64: none under the estate's terrace: the tops of a few stuck up through the floor, green pyramids in the back
    // garden, and now in the car gallery built on it)
    for (let i = trees.length - 1; i >= 0; i--) { const t = trees[i]; if (t[0] > EST.x0 - 16 && t[0] < EST.x1 + 16 && t[2] > EST.z0 - 16 && t[2] < EST.z1 + 42) trees.splice(i, 1); }
    for (let i = trees.length - 1; i >= 0; i--) if (nearRidge(trees[i][0], trees[i][2], 4)) trees.splice(i, 1);
    // (V103) a rounded clump (a few lumps run together) instead of a faceted diamond
    const tg = (() => { const a = new THREE.IcosahedronGeometry(0.62, 1).translate(0, 0.55, 0), b = new THREE.IcosahedronGeometry(0.5, 1).translate(0.38, 0.42, 0.18), c = new THREE.IcosahedronGeometry(0.46, 1).translate(-0.3, 0.4, -0.22);
      const P = [], N = []; for (const x of [a, b, c]) { P.push(...x.attributes.position.array); N.push(...x.attributes.normal.array); }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g2.scale(1, 0.8, 1); })();
    const tm = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0x3a4426, roughness: 0.95 }), trees.length);
    trees.forEach((t, i) => setInst(tm, i, t[0], t[1] - 0.6, t[2], hn(t[0], t[2]) * 6, t[3], t[3] * 0.8, t[3]));
    scene.add(tm);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
    this.lightMat = new THREE.PointsMaterial({ color: 0xffc27a, size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
    this.lights = new THREE.Points(lg, this.lightMat);
    this.lights.frustumCulled = false;
    scene.add(this.lights);
    // radio masts on the highest nearby ridge
    let best = [], bh = -1;
    for (let k = 0; k < 600; k++) { const x = -1600 + R() * 2600, z = -1700 + R() * 1000, y = hillHeight(x, z); if (y > bh) { bh = y; best = [x, y, z]; } }
    const mast = new PBRBuilder();
    const masts = [];
    for (let k = 0; k < 3; k++) {
      const x = best[0] + (k - 1) * 70, z = best[2] + (k % 2) * 40, y = hillHeight(x, z), h = 70 + k * 25;
      for (let s = 0; s < 4; s++) {
        const a = s / 4 * TAU + Math.PI / 4;
        mast.cyl(x + Math.cos(a) * 1.6, z + Math.sin(a) * 1.6, 0.18, 0.08, y - 1, y + h, _c('#c84a3a'), RM.metal, 4, false);
      }
      for (let hh = 6; hh < h; hh += 9) mast.box(x - 1.6, x + 1.6, y + hh, y + hh + 0.3, z - 1.6, z + 1.6, _c('#e8e6e0'), RM.metal);
      masts.push([x, y + h + 1, z]);
    }
    scene.add(new THREE.Mesh(mast.build(), pbrMaterial({ key: 'mast' })));
    this.mastMat = new THREE.MeshBasicMaterial({ color: 0x400000 });
    const mg = new THREE.InstancedMesh(new THREE.SphereGeometry(1.2, 8, 6), this.mastMat, masts.length);
    masts.forEach((p, i) => setInst(mg, i, p[0], p[1], p[2], 0));
    scene.add(mg);
  },
  // concrete-block sound walls along the edge of the playable city, like the walls along a freeway
  soundWalls() {
    const fb = new FacadeBuilder();
    const F = fArr(3, 3, 3, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
    const col = _c('#d9d2c4'), h = 4.6, y0 = CURB;
    const run = (ax, az, bx, bz) => { fb.wall(ax, az, bx, bz, y0, y0 + h, col, F); fb.wall(bx, bz, ax, az, y0, y0 + h, col, F); };
    run(WALL_W, WALL_N, WALL_W, BASE.gateZ0); run(WALL_W, BASE.gateZ1, WALL_W, SEA_Z + 24);
    run(WALL_W, WALL_N, W + 36, WALL_N);
    const mesh = new THREE.Mesh(fb.build(), Facade.mat);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    const cap = new PBRBuilder();
    cap.box(WALL_W - 0.25, WALL_W + 0.25, y0 + h, y0 + h + 0.15, WALL_N, BASE.gateZ0, _c('#cfc8ba'), RM.conc);
    cap.box(WALL_W - 0.25, WALL_W + 0.25, y0 + h, y0 + h + 0.15, BASE.gateZ1, SEA_Z + 24, _c('#cfc8ba'), RM.conc);
    cap.box(WALL_W, W + 36, y0 + h, y0 + h + 0.15, WALL_N - 0.25, WALL_N + 0.25, _c('#cfc8ba'), RM.conc);
    const cm = new THREE.Mesh(cap.build(), pbrMaterial({ key: 'cap' })); cm.castShadow = true; scene.add(cm);
    // ivy creeping up the city side
    City.bougs = City.bougs || [];
    const R = mulberry32(606);
    for (let z = WALL_N + 10; z < SEA_Z; z += 14 + R() * 10) if (z < BASE.gateZ0 - 3 || z > BASE.gateZ1 + 3) City.shrubs.push({ x: WALL_W + 0.6, z, rot: R() * TAU, s: 1.2 + R() * 0.6, h: 1.6 + R() * 1.6 });
    for (let x = WALL_W + 10; x < W; x += 14 + R() * 10) City.shrubs.push({ x, z: WALL_N + 0.6, rot: R() * TAU, s: 1.2 + R() * 0.6, h: 1.6 + R() * 1.6 });
  },
  // low-rise city between the walls and the hills: you see it from rooftops and the air
  sprawl() {
    const R = mulberry32(1919);
    const fb = new FacadeBuilder(), roof = new PBRBuilder();
    const spots = [];
    // (the old city's width first, so its sprawl comes out as before; then the strip north of V28's columns, then
    // north of V65's; each down to the old city's shore at most: only the north and west, outside the walls, have any)
    for (const [b0, b1] of [[-5, OLD_NX + 1], [OLD_NX + 1, V28_NX + 1], [V28_NX + 1, NX + 1]]) for (let bj = -5; bj < OLD_NZ; bj++) for (let bi = b0; bi < b1; bi++) {
      const x0 = bi * P + HR + 4, x1 = (bi + 1) * P - HR - 4, z0 = bj * P + HR + 4, z1 = (bj + 1) * P - HR - 4;
      if (!(x1 < WALL_W - 6 || z1 < WALL_N - 6)) continue;
      if (x1 > EST.x0 - 60 && x0 < EST.x1 + 60 && z0 < EST.z1 + 70) continue;
      if (x1 > BASE.x0 - 40 && z1 > BASE.z0 - 40 && z0 < BASE.z1 + 40) continue;
      if (hillHeight((x0 + x1) / 2, (z0 + z1) / 2) > 1) continue;
      spots.push([x0, x1, z0, z1]);
    }
    for (const [x0, x1, z0, z1] of spots) {
      // a few buildings around the edge of each block
      const n = 3 + Math.floor(R() * 4);
      for (let k = 0; k < n; k++) {
        const w = 12 + R() * 16, d = 10 + R() * 14;
        const side = Math.floor(R() * 4);
        let bx, bz;
        if (side === 0) { bx = lerp(x0, x1 - w, R()); bz = z0; } else if (side === 1) { bx = lerp(x0, x1 - w, R()); bz = z1 - d; }
        else if (side === 2) { bx = x0; bz = lerp(z0, z1 - d, R()); } else { bx = x1 - w; bz = lerp(z0, z1 - d, R()); }
        const h = R() < 0.15 ? 14 + R() * 14 : 4 + R() * 7;
        const st = R() < 0.6 ? FSTYLES.apt : FSTYLES.spanish;
        const col = _c(LA_PAINT.stucco[Math.floor(R() * LA_PAINT.stucco.length)]);
        const walls = [[bx, bz + d, bx + w, bz + d], [bx + w, bz + d, bx + w, bz], [bx + w, bz, bx, bz], [bx, bz, bx, bz + d]];
        const nFl = Math.floor(h / st.fh);
        for (const [ax, az, cx, cz] of walls) {
          const len = Math.hypot(cx - ax, cz - az), nb = Math.max(1, Math.round(len / st.bay));
          fb.wall(ax, az, cx, cz, CURB, CURB + h + 0.8, col, fArr(st.wt, st.fh, len / nb, R() * 100, 0.45, 0.48, 0.3, 0.12, 0, 0, nFl, 0, 1, 0, 0, -1));
        }
        roof.quad([bx, CURB + h, bz], [bx, CURB + h, bz + d], [bx + w, CURB + h, bz + d], [bx + w, CURB + h, bz], _c(R() < 0.5 ? '#d8d6d0' : '#a9a7a2'), [0.9, 0]);
      }
      // palms along the street
      for (let t = 0; t < 3; t++) if (R() < 0.6) {
        const x = lerp(x0, x1, R()), z = z1 + 3.2;
        City.trees.push({ x, z, s: 1, kind: 3, rot: R() * TAU, far: true });
      }
    }
    const fm = new THREE.Mesh(fb.build(), Facade.mat); fm.castShadow = true; fm.receiveShadow = true; scene.add(fm);
    const rmat = pbrMaterial({ key: 'sproof', map: Tex.gravel_c });
    const rmesh = new THREE.Mesh(roof.build(), rmat); scene.add(rmesh);
  },
  // container ships at anchor offshore, waiting for a berth
  ships() {
    const pb = new PBRBuilder(), R = mulberry32(77);
    // (off the shore. V66: the one that lay at (2300, SEA_Z + 900) would be on the new land: off the south coast now)
    // (V161: two moved off the Palm Key causeway's line)
    const at = [[2000, SEA_Z + 1300, 0.3], [2300, H + 650, 0.25], [900, SEA_Z + 2250, 0.35], [2900, SEA_Z + 1800, 0.2], [400, SEA_Z + 2900, 0.4], [3400, SEA_Z + 400, 0.3]];
    for (const [x, z, rot] of at) {
      const L = 220 + R() * 90, Wd = 32 + R() * 8;
      const c = Math.cos(rot), s = Math.sin(rot);
      const P2 = (a, b) => [x + a * c - b * s, z + a * s + b * c];
      const hull = _c(['#2c3440', '#5a1f1f', '#1f3a5a', '#3a3a3a'][Math.floor(R() * 4)]);
      const boxr = (a0, a1, b0, b1, y0, y1, col) => {
        const p = [P2(a0, b0), P2(a1, b0), P2(a1, b1), P2(a0, b1)];
        const q = (i, y) => [p[i][0], y, p[i][1]];
        pb.quad(q(0, y1), q(3, y1), q(2, y1), q(1, y1), col, [0.6, 0.3]);
        for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; pb.quad(q(k2, y0), q(k, y0), q(k, y1), q(k2, y1), col, [0.6, 0.3]); }
      };
      boxr(-L / 2, L / 2, -Wd / 2, Wd / 2, WATER_Y - 2, WATER_Y + 12, hull);
      boxr(L / 2 - 30, L / 2 - 12, -Wd / 2 + 2, Wd / 2 - 2, WATER_Y + 12, WATER_Y + 40, _c('#e8e6e0'));
      for (let a = -L / 2 + 15; a < L / 2 - 40; a += 13) {
        const hh = 2.6 * (2 + Math.floor(R() * 5));
        boxr(a, a + 12, -Wd / 2 + 1, Wd / 2 - 1, WATER_Y + 12, WATER_Y + 12 + hh, _c(PAL.box[Math.floor(R() * PAL.box.length)]));
      }
    }
    scene.add(new THREE.Mesh(pb.build(), pbrMaterial({ key: 'ships' })));
  },
  onNight(n) {
    if (this.lightMat) this.lightMat.opacity = smooth01((n - 0.3) / 0.5) * 0.95;
  },
  update(t) {
    if (this.mastMat) { const b = (t % 2.2) < 0.6; this.mastMat.color.setRGB(b ? 1.6 : 0.2, 0.02, 0.02); }
  },
};
