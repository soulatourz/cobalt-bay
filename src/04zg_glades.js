// ============================================================
// V153: the Glades (its ground and layout: 02y_glades.js). Drawn here: the marsh's ground, the sea darkening to tea
// over it and lying calm, the sawgrass (blades round the camera, thousands of clumps standing out of the water, a
// wider ring of them further out), the trees (the flora: 04d_flora.js), Gator Hole Camp, and the airboat dock on
// Sandline's west end. Airboats for hire at both: $90, yours till you leave it (they fetch it back), $300 if you
// wreck it.
// ============================================================
const GLADES = {
  price: 90, wreck: 300, open: [7, 20],
  hut: { x: 52, z: BEACH_Z0 + 4.5 }, hutBoats: [{ x: 38, z: BEACH_Z0 + 30, h: 0 }, { x: 52, z: BEACH_Z0 + 30, h: 0 }, { x: 66, z: BEACH_Z0 + 30, h: 0 }],
  campBoats: [{ x: -424, z: 1641, h: Math.PI / 2 }, { x: -391, z: 1641, h: Math.PI / 2 }, { x: -380, z: 1645.5, h: -Math.PI / 2 }],
  shack: { x0: -412, x1: -398, z0: 1592, z1: 1601 },
  chickees: [{ x: -430, z: 1607 }, { x: -380, z: 1607 }],
};
const Glades = {
  sites: [], rent: null, grass: [], lights: null,
  // (from the boot, after the city's laid out and before the collision's indexed: the trees, the camp's buildings)
  layout() {
    gladesBuild();
    for (const t of GL.trees) {
      const tr = { x: t.x, z: t.z, s: t.s, kind: t.kind, rot: hash2(t.x, t.z) * TAU };
      City.trees.push(tr);
      City.circles.push({ x: t.x, z: t.z, r: t.kind === 6 ? 1.1 : t.kind === 8 ? 0.35 : 0.5 * t.s, h: 60, kind: 'tree', ref: tr });
    }
    const S = GLADES.shack, y = GL.camp.y;
    City.boxes.push({ x0: S.x0, x1: S.x1, z0: S.z0, z1: S.z1, h: y + 4, kind: 'bldg' });
    for (const C of GLADES.chickees) for (const sx of [-1, 1]) for (const sz of [-1, 1]) City.circles.push({ x: C.x + sx * 2.6, z: C.z + sz * 2.1, r: 0.14, h: 60, kind: 'solid', ref: null });
  },
  init() {
    this.buildGround();
    this.buildGrass();
    this.buildCamp();
    this.buildHut();
    this.sites = [
      { key: 'camp', name: 'Gator Hole Camp', boats: GLADES.campBoats, ask: { x: -405, z: 1603.6 }, staffAt: { x: -405, z: 1599.4, h: 0 }, list: [], staff: null, built: false },
      { key: 'hut', name: 'Airboat dock', boats: GLADES.hutBoats, ask: { x: GLADES.hut.x, z: GLADES.hut.z + 1.2 }, staffAt: { x: GLADES.hut.x, z: GLADES.hut.z - 1.1, h: 0 }, list: [], staff: null, built: false },
    ];
  },
  // ---------- the ground ----------
  buildGround() {
    const S = GL.S, nx = GL.nx, nz = GL.nz, h = GL.h;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), C = new THREE.Color();
    const gold = new THREE.Color('#6e6038'), olive = new THREE.Color('#4a4a2c'), mud = new THREE.Color('#3a3222'), litter = new THREE.Color('#3e3826'), moss = new THREE.Color('#34402a'), sand = new THREE.Color('#857a60');
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const c = j * nx + i, x = GL.x0 + i * S, z = GL.z0 + j * S, y = h[c], oo = GL.o[c];
      pos[c * 3] = x; pos[c * 3 + 1] = y; pos[c * 3 + 2] = z;
      const n = glN(x / 47 + 3.1, z / 47 - 1.7, 2);
      if (y > WATER_Y + 0.4) C.copy(litter).lerp(moss, n);
      else if (oo > 0.12) C.copy(mud).lerp(litter, n * 0.5);
      else { C.copy(olive).lerp(gold, smooth01((n - 0.3) / 0.4)); C.lerp(mud, clamp((WATER_Y + 0.1 - y) / 0.4, 0, 0.7)); }
      // (the camp's island: trodden, sandy)
      if (Math.hypot((x - GL.camp.x) / 1.3, z - GL.camp.z) < GL.camp.r) C.lerp(sand, 0.6);
      col[c * 3] = C.r; col[c * 3 + 1] = C.g; col[c * 3 + 2] = C.b;
    }
    const idx = [], under = WATER_Y - 0.03;
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      // (all under the water: the sea hides it)
      if (h[a] < under && h[b] < under && h[c] < under && h[d] < under) continue;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
    // (a mottle in world space so it isn't flat paint up close; wet and glossy right at the water's edge)
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vGW;
float gH(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float gV(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gH(i), gH(i + vec2(1, 0)), f.x), mix(gH(i + vec2(0, 1)), gH(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= 0.78 + 0.3 * gV(vGW.xz / 2.3) + 0.16 * gV(vGW.xz / 0.7);
        float wetG = 1.0 - smoothstep(${(WATER_Y + 0.02).toFixed(2)}, ${(WATER_Y + 0.22).toFixed(2)}, vGW.y);
        diffuseColor.rgb *= 1.0 - wetG * 0.25;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.6, wetG);');
    };
    m.customProgramCacheKey = () => 'glades-ground-v153';
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
    this.ground = mesh;
    Cull.region(mesh);
  },
  // ---------- the sawgrass ----------
  // one picture of the marsh (its height and how thick the grass grows) that every clump looks itself up in; two
  // fixed patterns of clumps that move with the camera a whole tile at a time (so each clump stays where it grows),
  // a thick one close round you and a thinner one of bigger clumps out to a few hundred metres
  buildGrass() {
    const nx = GL.nx, nz = GL.nz, data = new Uint16Array(nx * nz * 4), C = GL.camp;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const c = j * nx + i, x = GL.x0 + i * GL.S, z = GL.z0 + j * GL.S;
      let d = 0.5 + 0.5 * smooth01((glN(x / 55 + 7.1, z / 55 + 3.3, 2) - 0.32) / 0.36);
      d *= 1 - smooth01((GL.o[c] - 0.08) / 0.12);
      if (Math.hypot((x - C.x) / 1.3, z - C.z) < C.r + 14) d = 0;
      for (const D of GL.decks) if (x > D.x0 - 3 && x < D.x1 + 3 && z > D.z0 - 3 && z < D.z1 + 3) d = 0;
      data[c * 4] = THREE.DataUtils.toHalfFloat(GL.h[c]); data[c * 4 + 1] = THREE.DataUtils.toHalfFloat(d);
      data[c * 4 + 2] = THREE.DataUtils.toHalfFloat(glN(x / 23 - 2.2, z / 23 + 5.5, 2)); data[c * 4 + 3] = 0;
    }
    const hi = !Save.d.settings || Save.d.settings.quality !== 'low';
    this.grass = grassField({ data, nx, nz, x0: GL.x0, z0: GL.z0, S: GL.S, key: 'glades',
      band: [WATER_Y - 0.62, WATER_Y - 0.48, WATER_Y + 0.3, WATER_Y + 0.42],
      cols: [[0.04, 0.055, 0.015], [0.15, 0.16, 0.036], [0.22, 0.18, 0.05], [0.36, 0.26, 0.1], [0.27, 0.24, 0.08]],
      clump: { h: [1.0, 2.1], w: [0.04, 0.075], r: 0.38 },
      layers: [[hi ? 128 : 96, hi ? 1.3 : 1.7, 13, 3, 1, 0, hi ? 60 : 45, 3301], [hi ? 560 : 420, hi ? 4.0 : 5.2, 9, 2, 1.6, hi ? 52 : 38, hi ? 270 : 200, 3402]] });
  },
  // ---------- Gator Hole Camp ----------
  buildCamp() {
    const B = new PBRBuilder(), y = GL.camp.y, dy = GL.deckY, S = GLADES.shack;
    const wood = _c('#8a7458'), grey = _c('#7a7266'), dkw = _c('#4a3e30'), tin = _c('#8a8e8a'), rust = _c('#8a5a3a'), post = _c('#5a4a38'), white = _c('#e8e2d2'), green = _c('#3a5a3a');
    // the dock: the walk out from the island, the landing stage along the channel, on posts down into the water
    for (const D of GL.decks) {
      B.box(D.x0, D.x1, dy - 0.12, dy, D.z0, D.z1, grey, RM.wood);
      for (let x = D.x0 + 0.2; x < D.x1; x += 2.6) for (const z of [D.z0 + 0.2, D.z1 - 0.2]) B.cyl(x, z, 0.12, 0.12, WATER_Y - 2.5, dy - 0.12, post, RM.wood, 6);
      for (let z = D.z0 + 0.2; z < D.z1; z += 2.6) for (const x of [D.x0 + 0.2, D.x1 - 0.2]) B.cyl(x, z, 0.12, 0.12, WATER_Y - 2.5, dy - 0.12, post, RM.wood, 6);
      // (the planks)
      if (D.x1 - D.x0 > D.z1 - D.z0) for (let x = D.x0 + 0.3; x < D.x1; x += 0.3) B.box(x, x + 0.02, dy, dy + 0.004, D.z0, D.z1, dkw, RM.wood);
      else for (let z = D.z0 + 0.3; z < D.z1; z += 0.3) B.box(D.x0, D.x1, dy, dy + 0.004, z, z + 0.02, dkw, RM.wood);
    }
    // cleats and tyres hung along the landing stage for the boats
    for (let x = -430; x < -378; x += 6.5) { B.box(x - 0.2, x + 0.2, dy, dy + 0.12, 1638.1, 1638.3, _c('#6a6a66'), RM.metal); B.cyl(x + 1.4, 1638.6, 0.32, 0.32, dy - 0.75, dy - 0.15, _c('#1e1e1e'), RM.dark, 10); }
    // the shack: weathered board walls on a low platform, a rusted tin roof over a porch to the dock, a hatch to serve from
    const fy = y + 0.3;
    B.box(S.x0 - 0.3, S.x1 + 0.3, y - 0.4, fy, S.z0 - 0.3, S.z1 + 3.2, grey, RM.wood);
    B.box(S.x0, S.x1, fy, fy + 3.0, S.z0, S.z0 + 0.15, wood, RM.wood);
    for (const x of [S.x0, S.x1 - 0.15]) B.box(x, x + 0.15, fy, fy + 3.0, S.z0, S.z1, wood, RM.wood);
    // (the front: the walls either side of the serving hatch, the counter under it, a door at the east end)
    const hx0 = -408.5, hx1 = -401.5;
    B.box(S.x0, hx0, fy, fy + 3.0, S.z1 - 0.15, S.z1, wood, RM.wood); B.box(hx1, S.x1, fy, fy + 3.0, S.z1 - 0.15, S.z1, wood, RM.wood);
    B.box(hx0, hx1, fy, fy + 1.05, S.z1 - 0.15, S.z1, wood, RM.wood); B.box(hx0, hx1, fy + 2.35, fy + 3.0, S.z1 - 0.15, S.z1, wood, RM.wood);
    B.box(hx0 - 0.1, hx1 + 0.1, fy + 1.05, fy + 1.12, S.z1 - 0.5, S.z1 + 0.35, _c('#6a5034'), RM.wood);
    B.box(hx0, hx1, fy + 2.3, fy + 2.36, S.z1, S.z1 + 1.1, tin, RM.metal);
    B.box(-400.2, -399.0, fy, fy + 2.1, S.z1 - 0.01, S.z1 + 0.04, dkw, RM.wood);
    // (the boards: a dark gap every 25 cm)
    for (let yy = fy + 0.25; yy < fy + 3.0; yy += 0.25) { B.box(S.x0 - 0.01, S.x1 + 0.01, yy, yy + 0.02, S.z0 - 0.01, S.z0, dkw, RM.wood); for (const x of [S.x0 - 0.01, S.x1]) B.box(x, x + 0.01, yy, yy + 0.02, S.z0, S.z1, dkw, RM.wood); }
    // the roof: a low pitch, front to back, out over the porch
    const ry0 = fy + 3.0, ry1 = fy + 3.7, rz0 = S.z0 - 0.5, rz1 = S.z1 + 3.4, rzm = (S.z0 + S.z1) / 2;
    B.quad([S.x0 - 0.5, ry1, rzm], [S.x1 + 0.5, ry1, rzm], [S.x1 + 0.5, ry0 - 0.35, rz1], [S.x0 - 0.5, ry0 - 0.35, rz1], tin, RM.metal);
    B.quad([S.x1 + 0.5, ry1, rzm], [S.x0 - 0.5, ry1, rzm], [S.x0 - 0.5, ry0, rz0], [S.x1 + 0.5, ry0, rz0], rust, RM.metal);
    B.tri([S.x0, ry0, S.z0], [S.x0, ry0, S.z1], [S.x0, ry1, rzm], wood, RM.wood); B.tri([S.x1, ry0, S.z1], [S.x1, ry0, S.z0], [S.x1, ry1, rzm], wood, RM.wood);
    for (let x = S.x0 - 0.4; x < S.x1 + 0.5; x += 0.6) B.box(x, x + 0.05, ry1 - (ry1 - ry0 + 0.35) * 0.5 - 0.01, ry1 - (ry1 - ry0 + 0.35) * 0.5 + 0.03, rzm + 0.3, rz1 - 0.2, _c('#7a7e7a'), RM.metal);
    for (const x of [S.x0 + 0.1, S.x1 - 0.1, (S.x0 + S.x1) / 2]) B.cyl(x, S.z1 + 3.0, 0.1, 0.1, fy, ry0 - 0.3, post, RM.wood, 6);
    // the porch's benches and a cooler, crates of bait, a life-ring on the wall
    B.box(S.x0 + 0.4, S.x0 + 3.2, fy, fy + 0.45, S.z1 + 1.8, S.z1 + 2.2, dkw, RM.wood);
    B.box(-397.2, -396.4, y, y + 0.55, 1601.6, 1602.2, _c('#2a6ab8'), RM.plastic); B.box(-397.25, -396.35, y + 0.55, y + 0.62, 1601.55, 1602.25, white, RM.plastic);
    for (let k = 0; k < 3; k++) B.box(-413.4 + k * 0.02, -412.6, y + k * 0.32, y + 0.3 + k * 0.32, 1600 - k * 0.1, 1600.7, _c('#9a7a52'), RM.wood);
    B.cyl(S.x0 + 1.2, S.z1 + 0.03, 0.34, 0.34, fy + 1.6, fy + 1.66, _c('#e85a2a'), RM.plastic, 14);
    // the thatched shelters, a picnic table under each
    const thatch = _c('#a8905a');
    for (const C2 of GLADES.chickees) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl(C2.x + sx * 2.6, C2.z + sz * 2.1, 0.12, 0.1, y, y + 2.5, post, RM.wood, 6);
      const top = y + 4.2, ey = y + 2.4, A = [[C2.x - 3.3, ey, C2.z - 2.8], [C2.x + 3.3, ey, C2.z - 2.8], [C2.x + 3.3, ey, C2.z + 2.8], [C2.x - 3.3, ey, C2.z + 2.8]], T0 = [C2.x - 1.5, top, C2.z], T1 = [C2.x + 1.5, top, C2.z];
      B.quad(A[1], A[0], T0, T1, thatch, RM.fabric); B.quad(A[3], A[2], T1, T0, thatch, RM.fabric); B.tri(A[0], A[3], T0, thatch, RM.fabric); B.tri(A[2], A[1], T1, thatch, RM.fabric);
      B.quad(A[3], A[2], A[1], A[0], _c('#6a5434'), RM.wood);
      for (let k = 0; k < 4; k++) { const a = A[k], b = A[(k + 1) % 4]; B.quad([a[0], a[1] - 0.3, a[2]], [b[0], b[1] - 0.3, b[2]], b, a, _c('#8a7444'), RM.fabric); }
      B.box(C2.x - 1.0, C2.x + 1.0, y + 0.72, y + 0.78, C2.z - 0.45, C2.z + 0.45, wood, RM.wood);
      for (const sz of [-0.85, 0.85]) B.box(C2.x - 1.0, C2.x + 1.0, y + 0.42, y + 0.47, C2.z + sz - 0.15, C2.z + sz + 0.15, wood, RM.wood);
      for (const sx of [-0.8, 0.8]) B.box(C2.x + sx - 0.04, C2.x + sx + 0.04, y, y + 0.72, C2.z - 0.9, C2.z + 0.9, dkw, RM.wood);
    }
    // the fuel pump on the landing stage, the sign at the head of the dock
    B.box(-386.4, -385.6, dy, dy + 1.4, 1635.4, 1636.0, _c('#c8302a'), RM.paint); B.box(-386.3, -385.7, dy + 0.9, dy + 1.25, 1636.0, 1636.02, _c('#e8e8e0'), RM.paint);
    for (const x of [-409.2, -404.8]) B.cyl(x, 1619.5, 0.09, 0.09, y, y + 3.2, post, RM.wood, 6);
    B.box(-409.4, -404.6, y + 2.2, y + 3.2, 1619.42, 1619.58, _c('#2e3a2a'), RM.wood);
    const mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'glades-camp' }));
    mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    // the sign's words, and the hatch's board of what they sell
    const sign = (w, h, draw, x, yy, z, ry, pw, ph) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); m.position.set(x, yy, z); m.rotation.y = ry; scene.add(m);
    };
    const font = (g, wgt, px) => { g.font = `${wgt} ${px}px "Barlow Semi Condensed", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; };
    const campSign = (g, w, h) => {
      g.fillStyle = '#2e3a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8c89a'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#e8dcb0'; font(g, 800, 70); g.fillText('GATOR HOLE CAMP', w / 2, 70, w - 60);
      font(g, 600, 34); g.fillText('AIRBOATS · BAIT · COLD BEER · FUEL', w / 2, 140, w - 60);
      g.fillStyle = '#c8a848'; font(g, 600, 26); g.fillText('NO SWIMMING · GATORS', w / 2, 186, w - 60);
    };
    sign(768, 220, campSign, -407, y + 2.7, 1619.6, 0, 4.7, 1.0);
    sign(768, 220, campSign, -407, y + 2.7, 1619.4, Math.PI, 4.7, 1.0);
    sign(512, 256, (g, w, h) => {
      g.fillStyle = '#1e1e1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0ead8'; font(g, 700, 40); g.fillText('AIRBOAT HIRE  $90', w / 2, 50, w - 30);
      font(g, 500, 30); g.fillText('Live bait  $6', w / 2, 112, w - 30); g.fillText('Cold beer  $5', w / 2, 158, w - 30); g.fillText('Boiled peanuts  $4', w / 2, 204, w - 30);
    }, -405, fy + 2.62, S.z1 + 0.04, 0, 1.9, 0.95);
    // string lights from the shack's porch out to the shelters and down the dock, lit after dark
    const bulbs = [], line = (a, b, sag) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.9); for (let k = 0; k <= n; k++) { const t = k / n; bulbs.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)]); } };
    line([S.x0 + 0.1, ry0 - 0.4, S.z1 + 3.0], [-427.4, y + 2.4, 1609], 0.5);
    line([S.x1 - 0.1, ry0 - 0.4, S.z1 + 3.0], [-382.6, y + 2.4, 1609], 0.5);
    line([-409.2, y + 3.1, 1619.5], [-409.2, y + 2.9, 1608], 0.3);
    line([-404.8, y + 3.1, 1619.5], [-404, y + 2.9, 1608], 0.3);
    const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 1.2) }), bulbs.length);
    bulbs.forEach((p, i) => setInst(bm, i, p[0], p[1], p[2], 0, 1, 1, 1));
    bm.instanceMatrix.needsUpdate = true; scene.add(bm);
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(hx1 - hx0 - 0.1, 1.15), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    wm.position.set((hx0 + hx1) / 2, fy + 1.72, S.z1 - 0.2); scene.add(wm);
    this.lights = { bm, wm };
  },
  // ---------- the airboat dock on Sandline's west end ----------
  buildHut() {
    const H = GLADES.hut, B = new PBRBuilder(), y0 = groundHeight(H.x, H.z);
    const wood = _c('#a8906a'), white = _c('#f2efe6'), green = _c('#2f5a3c'), tan = _c('#d8c89a'), rm = RM.paint;
    B.box(H.x - 2.2, H.x + 2.2, y0, y0 + 1.05, H.z - 0.5, H.z + 0.5, wood, rm);
    B.box(H.x - 2.3, H.x + 2.3, y0 + 1.05, y0 + 1.12, H.z - 0.6, H.z + 0.6, white, rm);
    B.box(H.x - 2.2, H.x + 2.2, y0, y0 + 2.6, H.z - 2.2, H.z - 2.0, wood, rm);
    for (const sx of [-2.15, 2.15]) for (const sz of [-2.1, 0.45]) B.box(H.x + sx - 0.07, H.x + sx + 0.07, y0, y0 + 2.7, H.z + sz - 0.07, H.z + sz + 0.07, white, rm);
    for (let k = 0; k < 8; k++) B.box(H.x - 2.4 + k * 0.6, H.x - 1.8 + k * 0.6, y0 + 2.7, y0 + 2.82, H.z - 2.3, H.z + 0.9, k % 2 ? tan : green, rm);
    B.box(H.x - 1.7, H.x + 1.7, y0 + 2.9, y0 + 3.6, H.z - 0.1, H.z, green, rm);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'glades-hut' }));
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const c = document.createElement('canvas'); c.width = 512; c.height = 112;
    const g = c.getContext('2d'); g.fillStyle = '#2f5a3c'; g.fillRect(0, 0, 512, 112); g.fillStyle = '#f2efe6'; g.font = '700 50px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AIRBOATS TO THE GLADES', 256, 58, 490);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.66), new THREE.MeshBasicMaterial({ map: tex })); sg.position.set(H.x, y0 + 3.25, H.z + 0.02); scene.add(sg);
    for (const b of [{ x0: H.x - 2.2, x1: H.x + 2.2, z0: H.z - 0.5, z1: H.z + 0.5, h: y0 + 1.12, kind: 'solid' }, { x0: H.x - 2.2, x1: H.x + 2.2, z0: H.z - 2.2, z1: H.z - 2.0, h: y0 + 2.6, kind: 'solid' }]) { b.isBox = true; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
  },
  isOpen() { const h = Time.hour; return h >= GLADES.open[0] && h < GLADES.open[1] && !(typeof Hurricane !== 'undefined' && Hurricane.k > 0.2); },
  // ---------- per frame ----------
  update(dt) {
    const cx = camera.position.x, cz = camera.position.z;
    // the sawgrass: only out there; its tiles follow the camera a whole step at a time
    const nearG = nearGlades(cx, cz, 320) && camera.position.y < 400;
    for (const G of this.grass) {
      G.mesh.visible = nearG;
      if (nearG) { G.tile.x = cx - G.size / 2; G.tile.y = cz - G.size / 2; }
    }
    // the camp's lights after dark
    if (this.lights) {
      const on = Time.night > 0.3 || Time.hour < 6.6 || Time.hour > 18.6;
      this.lights.bm.visible = on && nearGlades(cx, cz, 900);
      if (on) this.lights.wm.material.color.setRGB(1.6, 1.0, 0.45); else this.lights.wm.material.color.setHex(0x14120e);
    }
    // the hire boats and the people who hire them out: there while you're near
    for (const St of this.sites) {
      const d = d2(Player.x, Player.z, St.ask.x, St.ask.z);
      if (!St.built && d < 300 * 300) this.buildSite(St);
      else if (St.built && d > 380 * 380) this.unbuildSite(St);
      if (St.built) {
        const want = this.isOpen() && d < 200 * 200;
        if (want && !St.staff) { const S = St.staffAt; St.staff = Peds.spawnAt(S.x, S.z, { state: 'stand', tag: 'glades', noMind: true, h: S.h }); St.staff.standH = S.h; }
        else if (!want && St.staff && d > 120 * 120) { if (!St.staff.removed) St.staff.remove(); St.staff = null; }
        if (St.staff && St.staff.removed) St.staff = null;
      }
    }
    if (this.rent) this.rentTick(dt);
    // (a cheer of insects and frogs after dark out there, a hint the first time you're in the marsh)
    if (nearGlades(Player.x, Player.z) && !Save.d.gladesSeen) { Save.d.gladesSeen = true; HUD.hint('glades', 'The Glades: sawgrass and open water. Boats keep to the channels; an airboat goes anywhere wet.'); }
  },
  buildSite(St) {
    St.built = true; St.list = [];
    for (const b of St.boats) {
      const v = Vehicles.spawn('airboat', b.x, b.z, b.h, { parked: true });
      v.missionCar = true; v.alarm = false; v.locked = true; v.rental = true; v.gladesHome = { x: b.x, z: b.z, h: b.h, site: St };
      v.y = WATER_Y; Boat.sync(v, 0);
      St.list.push(v);
    }
  },
  unbuildSite(St) {
    St.built = false;
    for (const v of St.list) if (!v.removed && !v.isPlayer && v !== (this.rent && this.rent.v)) v.remove();
    St.list = [];
    if (St.staff && !St.staff.removed) St.staff.remove();
    St.staff = null;
  },
  atSite() {
    if (Player.vehicle || Player.state !== 'foot') return null;
    for (const St of this.sites) if (St.built && d2(Player.x, Player.z, St.ask.x, St.ask.z) < 2.3 * 2.3) return St;
    return null;
  },
  prompt(key) {
    const St = this.atSite();
    if (!St) return null;
    // (V156: the camp buys what you've hunted: a licence first)
    if (St.key === 'camp' && St.staff && typeof Wild !== 'undefined' && Wild.bagValue() > 0) { const H = Save.d.hunt; return H.lic ? `${key('E')} Sell your hunt (${H.bag.length}) · ${fmtMoney(Wild.bagValue())}` : `${key('E')} Buy a hunting licence (${fmtMoney(WILD.licence)}) and sell your hunt · ${fmtMoney(Wild.bagValue())}`; }
    if (!this.isOpen() || !St.staff) return `${St.name}: airboats for hire 7 in the morning till 8 at night`;
    if (this.rent) return `${key('E')} Hand the airboat back`;
    return `${key('E')} Hire an airboat · ${fmtMoney(GLADES.price)} · yours till you leave it`;
  },
  interact() {
    const St = this.atSite();
    if (St && St.key === 'camp' && St.staff && typeof Wild !== 'undefined' && Wild.bagValue() > 0) {
      const H = Save.d.hunt, v = Wild.bagValue();
      if (!H.lic) { if (!Money.can(WILD.licence)) { HUD.toast(`A hunting licence is ${fmtMoney(WILD.licence)}`); return true; } Money.pay(WILD.licence); H.lic = true; HUD.toast('Hunting licence: good for the season', 'money'); }
      Game.addCash(v); H.sold = (H.sold || 0) + v; H.bag = []; Audio.cash();
      HUD.say('Gator Hole Camp', pick(['Nice. Clean shot on that one.', 'That\'ll go in the freezer. Here you go.', 'Good haul. Come back with a big buck and I\'ll hang it on the wall.']), 4);
      HUD.toast(`Sold your hunt: ${fmtMoney(v)}`, 'money');
      return true;
    }
    if (!St || !this.isOpen() || !St.staff) return false;
    if (this.rent) { this.endRent(true); return true; }
    if (!Money.can(GLADES.price)) { HUD.toast(`An airboat is ${fmtMoney(GLADES.price)}: you don't have it`); return true; }
    const v = St.list.find(b => !b.removed && !b.dead && !b.isPlayer);
    if (!v) { HUD.toast('They\'re all out just now: try again in a bit'); return true; }
    Money.pay(GLADES.price); Audio.cash();
    this.rent = { v, site: St, boardT: 0.45, away: 0 };
    v.locked = false; v.missionCar = false; v.parked = false; v.asleep = false;
    HUD.say(St.key === 'camp' ? 'Gator Hole Camp' : 'Airboats', pick(St.key === 'camp'
      ? ['Ear defenders are on the seat. Stay off the tree islands and don\'t go feeding anything with teeth.', 'Channels are marked by the cypress. Go slow round the bends, the gators sun on the banks.', 'She\'ll go over grass, mud, most anything wet. Not over land. Have fun.']
      : ['Out past the hills, south-west: you can\'t miss it. She\'ll run over the grass where a boat can\'t.', 'Gator Hole Camp\'s up the main channel if you want a cold one. Keep her off the beach.']), 4);
    Acts.fade(1);
    return true;
  },
  rentTick(dt) {
    const R = this.rent, v = R.v;
    if (v.removed) { this.rent = null; return; }
    if (v.dead) { Money.take(GLADES.wreck); HUD.toast(`You wrecked the airboat: ${fmtMoney(GLADES.wreck)} for the damage`); this.rent = null; return; }
    if (R.boardT > 0) {
      R.boardT -= dt;
      if (R.boardT <= 0) { if (!Player.vehicle) { Game.enterVehicle(v); CameraRig.yaw = v.h + Math.PI; } Acts.fade(0); }
      return;
    }
    // left behind: when you're far from it a while, they fetch it home
    const far = Player.vehicle !== v && d2(Player.x, Player.z, v.x, v.z) > 250 * 250;
    R.away = far ? R.away + dt : 0;
    if (R.away > 20) { this.endRent(true, true); return; }
    // brought back to its dock and left there
    const H = v.gladesHome;
    if (H && Player.vehicle !== v && d2(v.x, v.z, H.x, H.z) < 30 * 30 && d2(Player.x, Player.z, v.x, v.z) > 6 * 6) this.endRent(true);
  },
  endRent(ok, fetched) {
    const R = this.rent;
    if (!R) return;
    this.rent = null;
    const v = R.v;
    if (fetched) HUD.toast('They\'ve fetched the airboat back to its dock');
    else if (ok) HUD.toast('Airboat back. Come out again soon', 'money');
    if (v.removed || v.dead) return;
    if (Player.vehicle === v) Game.exitVehicle(true);
    // (home again: tied up where it was, out of sight or at once if you're not looking)
    const H = v.gladesHome;
    if (H && (fetched || !Traffic.visible(v.x, v.z, 0.2) || d2(v.x, v.z, H.x, H.z) < 30 * 30)) { v.x = H.x; v.z = H.z; v.h = H.h; v.vx = v.vz = v.w = 0; v.y = WATER_Y; Boat.sync(v, 0); }
    v.locked = true; v.missionCar = true; v.parked = true;
  },
  blips() {
    return [
      { x: -405, z: 1612, glyph: '≈', color: '#9acb5a', name: 'Gator Hole Camp', desc: 'Out in the Glades: airboats for hire, bait, cold beer. By boat, up the main channel from the bay.' },
      { x: GLADES.hut.x, z: GLADES.hut.z, glyph: '≈', color: '#9acb5a', small: true, name: 'Airboats to the Glades', desc: `Hire an airboat (${fmtMoney(GLADES.price)}) and ride out over the marsh, south-west past the hills` },
    ];
  },
  // the map: the marsh as the grid has it, water, grass, the tree islands and the mangroves
  drawMap(g) {
    if (!GL.ready) gladesBuild();
    const nx = GL.nx, nz = GL.nz, c = document.createElement('canvas'); c.width = nx; c.height = nz;
    const cg = c.getContext('2d'), im = cg.createImageData(nx, nz), D = im.data;
    for (let k = 0; k < nx * nz; k++) {
      const y = GL.h[k], oo = GL.o[k];
      let col = null;
      if (y > WATER_Y + 0.4) col = [36, 58, 32];
      else if (y > WATER_Y - 0.45) col = oo > 0.12 ? (y > WATER_Y - 0.3 ? [30, 52, 34] : null) : [62, 74, 44];
      if (col) { D[k * 4] = col[0]; D[k * 4 + 1] = col[1]; D[k * 4 + 2] = col[2]; D[k * 4 + 3] = 255; }
    }
    cg.putImageData(im, 0, 0);
    g.save(); g.imageSmoothingEnabled = true; g.drawImage(c, GL.x0 - GL.S / 2, GL.z0 - GL.S / 2, nx * GL.S, nz * GL.S); g.restore();
    g.fillStyle = '#7a6a50'; g.fillRect(GLADES.shack.x0, GLADES.shack.z0, GLADES.shack.x1 - GLADES.shack.x0, GLADES.shack.z1 - GLADES.shack.z0);
    for (const D2 of GL.decks) g.fillRect(D2.x0, D2.z0, D2.x1 - D2.x0, D2.z1 - D2.z0);
  },
};

// ---------- (V153, shared since V156) a field of grass clumps ----------
// one picture of the ground (R its height, G how thick the grass grows, B a tint) that every clump looks itself up
// in; fixed patterns of clumps that move with the camera a whole tile at a time (so each clump stays where it
// grows): a thick one close round you, a thinner one of bigger clumps further out. o: the picture (data, nx, nz,
// x0, z0, S), band (it grows where the ground's height is between band[1] and band[2], fading over band[0..1] and
// band[2..3]), cols (base, two mids, two tips: linear colours), clump (h, w ranges, r spread), layers ([size, step,
// blades, segments, scale, fade-in r0, fade-out r1, seed] each). Returns the layers ({ mesh, tile, size }).
function grassField(o) {
  const tex = new THREE.DataTexture(o.data, o.nx, o.nz, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const V = (c) => new THREE.Vector3(c[0], c[1], c[2]), B = o.band, C = o.cols;
  const U = {
    tGlH: { value: tex }, uGlR: { value: new THREE.Vector4(o.x0 - o.S / 2, o.z0 - o.S / 2, 1 / (o.S * o.nx), 1 / (o.S * o.nz)) },
    uGlTime: Atmos.U.uTime, uGlWind: Flora.wind, uGlBand: { value: new THREE.Vector4(B[0], B[1], B[2], B[3]) },
    uGlC0: { value: V(C[0]) }, uGlC1: { value: V(C[1]) }, uGlC2: { value: V(C[2]) }, uGlC3: { value: V(C[3]) }, uGlC4: { value: V(C[4]) },
  };
  const mk = (size, step, blades, segs, bigS, r0, r1, seed) => {
    const geo = clumpGeo(blades, segs, mulberry32(seed), o.clump);
    const R = mulberry32(seed + 1), n = Math.round(size / step), off = new Float32Array(n * n * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4; off[k] = (i + R()) * step; off[k + 1] = (j + R()) * step; off[k + 2] = R() * TAU; off[k + 3] = (0.7 + R() * 0.6) * bigS; }
    const ig = new THREE.InstancedBufferGeometry();
    ig.index = geo.index; for (const a of ['position', 'normal']) ig.setAttribute(a, geo.attributes[a]); ig.setAttribute('aT', geo.attributes.aT);
    ig.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); ig.instanceCount = n * n;
    const tile = new THREE.Vector4(0, 0, size, 0), fade = new THREE.Vector4(r0, r1, 0, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
    mat.onBeforeCompile = sh => {
      Atmos.inject(sh, mat);
      Object.assign(sh.uniforms, U, { uGlTile: { value: tile }, uGlFade: { value: fade } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aOff; attribute float aT;
uniform sampler2D tGlH; uniform vec4 uGlR, uGlTile, uGlFade, uGlWind, uGlBand; uniform float uGlTime;
varying float vGlT; varying float vGlTint;`)
        .replace('#include <beginnormal_vertex>', `
        vec2 gp = uGlTile.xy + mod(aOff.xy - uGlTile.xy, uGlTile.z);
        vec2 guv = (gp - uGlR.xy) * uGlR.zw;
        vec4 gs = texture2D(tGlH, guv);
        float gIn = step(0.0, guv.x) * step(guv.x, 1.0) * step(0.0, guv.y) * step(guv.y, 1.0);
        float gh = gs.r;
        float grow = smoothstep(uGlBand.x, uGlBand.y, gh) * (1.0 - smoothstep(uGlBand.z, uGlBand.w, gh));
        float rr = fract(aOff.z * 7.31 + aOff.x * 0.013);
        grow *= gIn * step(rr, gs.g);
        float gd = length(gp - cameraPosition.xz);
        float gsz = grow * aOff.w * smoothstep(uGlFade.x - 8.0, uGlFade.x, gd) * (1.0 - smoothstep(uGlFade.y * 0.72, uGlFade.y, gd)) * (0.75 + 0.45 * gs.g);
        float gc = cos(aOff.z), gsn = sin(aOff.z);
        vGlT = aT; vGlTint = gs.b + rr * 0.3;
        vec3 objectNormal = normalize(vec3(gc * normal.x - gsn * normal.z, normal.y, gsn * normal.x + gc * normal.z) + vec3(0.0, 0.9, 0.0));`)
        .replace('#include <begin_vertex>', `
        vec3 lp = vec3(gc * position.x - gsn * position.z, position.y, gsn * position.x + gc * position.z) * gsz;
        float sw = (0.5 + 0.5 * sin(uGlTime * 1.6 + gp.x * 0.21 + gp.y * 0.17)) * uGlWind.z * 0.09 + uGlWind.w * 0.12;
        lp.xz += uGlWind.xy * lp.y * lp.y * sw;
        vec3 transformed = vec3(gp.x, gh, gp.y) + lp;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlT; varying float vGlTint; uniform vec3 uGlC0, uGlC1, uGlC2, uGlC3, uGlC4;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 gMid = mix(uGlC1, uGlC2, vGlTint), gTip = mix(uGlC3, uGlC4, vGlTint);
        diffuseColor.rgb = vGlT < 0.45 ? mix(uGlC0, gMid, vGlT / 0.45) : mix(gMid, gTip, (vGlT - 0.45) / 0.55);`);
    };
    mat.customProgramCacheKey = () => 'grass-field-v156';
    const mesh = new THREE.Mesh(ig, mat); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false;
    scene.add(mesh);
    return { mesh, tile, size };
  };
  return o.layers.map(L => mk(...L));
}
// a clump of grass: long narrow blades fanning out, curving over near their tips
function clumpGeo(n, segs, R, c = { h: [1.0, 2.1], w: [0.04, 0.075], r: 0.38 }) {
  const P = [], N = [], T = [], I = [];
  for (let b = 0; b < n; b++) {
    const a = R() * TAU, r0 = R() * c.r, lean = 0.1 + R() * 0.55, H = lerp(c.h[0], c.h[1], R()), w = lerp(c.w[0], c.w[1], R()), bend = 0.25 + R() * 0.45;
    const dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx, base = P.length / 3;
    for (let k = 0; k <= segs; k++) {
      const t = k / segs, y = H * t, out = r0 + Math.sin(lean) * H * t + bend * t * t * t * H * 0.5, ww = w * (1 - t * 0.85);
      const cx = dx * out, cz = dz * out, yy = y - bend * t * t * t * H * 0.25;
      if (k < segs) { P.push(cx - sx * ww, yy, cz - sz * ww, cx + sx * ww, yy, cz + sz * ww); N.push(dx, 0.3, dz, dx, 0.3, dz); T.push(t, t); }
      else { P.push(cx, yy, cz); N.push(dx, 0.3, dz); T.push(1); }
    }
    for (let k = 0; k < segs - 1; k++) { const q = base + k * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const q = base + (segs - 1) * 2; I.push(q, q + 1, q + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1));
  g.setIndex(I);
  return g;
}
