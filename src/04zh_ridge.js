// ============================================================
// V156: Coyote Ridge (its ground and layout: 02z_ridge.js). Drawn here: the finer ground (in the backdrop hills' own
// material, so it's the same hillside up close as from the city), the dry golden grass, boulders, the oaks and the
// scrub (the flora draws them), the trail with its marker posts, the landing on the shore and the lookout.
// ============================================================
const Ridge = {
  grass: [],
  layout() {
    ridgeBuild();
    for (const t of RIDGE.trees) {
      const tr = { x: t.x, z: t.z, s: t.s, kind: t.kind, rot: hash2(t.x, t.z) * TAU };
      City.trees.push(tr);
      // (you push through the scrub; the oaks' trunks stop you)
      if (t.kind !== 5) City.circles.push({ x: t.x, z: t.z, r: 0.45 * t.s, h: 60, kind: 'tree', ref: tr });
    }
    for (const r of RIDGE.rocks) City.circles.push({ x: r.x, z: r.z, r: r.s * 0.8, h: r.y + r.s * 1.2, kind: 'solid', ref: null });
    // the landing's deck: from where the shore comes down to it, out over the water
    const L = RIDGE.landing, dy = WATER_Y + 0.6;
    let zs = 1400; while (zs < 1458 && ridgeGround(L.x, zs) > dy) zs += 1;
    RIDGE.deck = { x0: L.x - 1.6, x1: L.x + 1.6, z0: zs - 1.5, z1: zs + 16, y: dy };
    L.z = zs - 3;
  },
  init() {
    this.buildGround();
    this.buildRocks();
    this.buildGrass();
    this.buildBits();
  },
  buildGround() {
    const S = RIDGE.S, nx = RIDGE.nx, nz = RIDGE.nz, h = RIDGE.h;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), C = new THREE.Color();
    const H = (i, j) => h[clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)];
    // (the trail, as a set of grid cells, to darken it to bare earth)
    const trail = new Set();
    for (const p of RIDGE.trail) { const i0 = Math.round((p.x - RIDGE.x0) / S), j0 = Math.round((p.z - RIDGE.z0) / S); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) trail.add((j0 + dj) * nx + i0 + di); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = RIDGE.x0 + i * S, z = RIDGE.z0 + j * S, y = h[k];
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / 70; uv[k * 2 + 1] = -z / 70;
      // (like the backdrop's: shaded slopes greener, sunny ones golden; the shore's sand; the trail's bare earth)
      const s = (H(i + 1, j) - H(i - 1, j)) / (2 * S), t = (H(i, j + 1) - H(i, j - 1)) / (2 * S);
      const north = clamp(-t * 2 + 0.3, 0, 1), g = fbm2(x / 180, z / 180);
      C.setRGB(lerp(0.92, 0.55, north * 0.7 + g * 0.3), lerp(0.84, 0.66, north * 0.7 + g * 0.3), lerp(0.66, 0.52, north * 0.7));
      if (y < WATER_Y + 1.6) C.lerp(_tmpC.setRGB(0.78, 0.72, 0.58), smooth01((WATER_Y + 1.6 - y) / 1.2));
      if (trail.has(k)) C.lerp(_tmpC.setRGB(0.62, 0.52, 0.4), 0.75);
      col[k * 3] = C.r; col[k * 3 + 1] = C.g; col[k * 3 + 2] = C.b;
    }
    const idx = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if (h[a] < WATER_Y - 0.5 && h[b] < WATER_Y - 0.5 && h[c] < WATER_Y - 0.5 && h[d] < WATER_Y - 0.5) continue;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, Backdrop.hillMat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    mesh.receiveShadow = true; mesh.castShadow = true; scene.add(mesh);
    this.ground = mesh;
    Cull.region(mesh);
  },
  // boulders: lumpy grey-brown stones, half sunk in the slope
  buildRocks() {
    const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), n = 0.75 + 0.35 * vnoise2(x * 2.1 + 5, z * 2.1 + y * 1.3); p.setXYZ(k, x * n * 1.15, y * n * 0.8, z * n); }
    geo.computeVertexNormals();
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x8a8274, roughness: 0.92, metalness: 0 }), RIDGE.rocks.length);
    RIDGE.rocks.forEach((r, i) => { setInst(m, i, r.x, r.y - r.s * 0.3, r.z, r.r, r.s * 1.2, r.s, r.s); m.setColorAt(i, _col.setRGB(0.8 + hash2(r.x, r.z) * 0.25, 0.78 + hash2(r.z, r.x) * 0.2, 0.74)); });
    m.instanceColor.needsUpdate = true; m.castShadow = true; m.receiveShadow = true; scene.add(m);
    Cull.chunk(m, 'big');
  },
  // the dry grass: knee high, golden, thinning out on the steep and none on the rocks or the trail
  buildGrass() {
    const nx = RIDGE.nx, nz = RIDGE.nz, S = RIDGE.S, h = RIDGE.h, data = new Uint16Array(nx * nz * 4);
    const near = (x, z, L, r) => L.some(p => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const c = j * nx + i, x = RIDGE.x0 + i * S, z = RIDGE.z0 + j * S;
      const s = Math.hypot((h[Math.min(c + 1, c - i + nx - 1)] - h[Math.max(c - 1, c - i)]) / (2 * S), (h[Math.min(c + nx, nx * nz - 1)] - h[Math.max(c - nx, 0)]) / (2 * S));
      let d = (0.45 + 0.55 * smooth01((glN(x / 40 + 3.3, z / 40 - 7.1, 2) - 0.3) / 0.4)) * (1 - smooth01((s - 0.55) / 0.35));
      if (i % 3 === 0 && j % 3 === 0 && (near(x, z, RIDGE.trail, 3.5) || near(x, z, RIDGE.rocks, 2.5))) d = 0;
      data[c * 4] = THREE.DataUtils.toHalfFloat(h[c]); data[c * 4 + 1] = THREE.DataUtils.toHalfFloat(d);
      data[c * 4 + 2] = THREE.DataUtils.toHalfFloat(glN(x / 31 + 1.2, z / 31 + 8.8, 2)); data[c * 4 + 3] = 0;
    }
    // (the cells next to a cleared one get cleared too: the trail and the rocks' bare patches are a few cells wide)
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = j * nx + i; if (i % 3 || j % 3) continue; if (THREE.DataUtils.fromHalfFloat(data[c * 4 + 1]) === 0) for (let dj = -1; dj <= 2; dj++) for (let di = -1; di <= 2; di++) { const q = (j + dj) * nx + i + di; if (q >= 0 && q < nx * nz) data[q * 4 + 1] = 0; } }
    const hi = !Save.d.settings || Save.d.settings.quality !== 'low';
    this.grass = grassField({ data, nx, nz, x0: RIDGE.x0, z0: RIDGE.z0, S, key: 'ridge',
      band: [WATER_Y + 0.9, WATER_Y + 1.4, 900, 1000],
      cols: [[0.09, 0.08, 0.03], [0.36, 0.28, 0.1], [0.3, 0.28, 0.1], [0.62, 0.48, 0.24], [0.54, 0.44, 0.22]],
      clump: { h: [0.35, 0.85], w: [0.025, 0.05], r: 0.3 },
      layers: [[hi ? 110 : 80, hi ? 1.0 : 1.4, 12, 2, 1, 0, hi ? 52 : 40, 5101], [hi ? 420 : 320, hi ? 3.4 : 4.4, 9, 2, 1.5, hi ? 44 : 34, hi ? 200 : 150, 5202]] });
  },
  // the landing's little jetty and its sign, marker posts up the trail, the lookout's bench and board
  buildBits() {
    const B = new PBRBuilder(), D = RIDGE.deck, wood = _c('#8a7458'), post = _c('#5a4a38'), dy = D.y;
    B.box(D.x0, D.x1, dy - 0.12, dy, D.z0, D.z1, wood, RM.wood);
    for (let z = D.z0 + 0.2; z < D.z1; z += 2.5) for (const x of [D.x0 + 0.2, D.x1 - 0.2]) B.cyl(x, z, 0.11, 0.11, WATER_Y - 2.5, dy - 0.12, post, RM.wood, 6);
    for (let z = D.z0 + 0.3; z < D.z1; z += 0.3) B.box(D.x0, D.x1, dy, dy + 0.004, z, z + 0.02, _c('#4a3e30'), RM.wood);
    // (the trail's posts: every forty metres, a band of orange paint at the top)
    for (let k = 4; k < RIDGE.trail.length; k += 13) { const p = RIDGE.trail[k], q = RIDGE.trail[Math.min(RIDGE.trail.length - 1, k + 1)], ax = -(q.z - p.z), az = q.x - p.x, al = Math.hypot(ax, az) || 1, x = p.x + ax / al * 1.6, z = p.z + az / al * 1.6, y = ridgeGround(x, z); B.box(x - 0.07, x + 0.07, y - 0.2, y + 1.1, z - 0.07, z + 0.07, post, RM.wood); B.box(x - 0.075, x + 0.075, y + 0.92, y + 1.06, z - 0.075, z + 0.075, _c('#e86a1a'), RM.paint); }
    // the lookout: a bench, a rail, the board telling you what you're looking at
    const L = RIDGE.lookout, ly = ridgeGround(L.x, L.z);
    B.box(L.x - 1.0, L.x + 1.0, ly + 0.42, ly + 0.47, L.z + 0.6, L.z + 1.0, wood, RM.wood);
    for (const sx of [-0.85, 0.85]) B.box(L.x + sx - 0.05, L.x + sx + 0.05, ly - 0.2, ly + 0.42, L.z + 0.65, L.z + 0.95, post, RM.wood);
    for (const sx of [-1.4, 1.4]) B.cyl(L.x + sx, L.z + 3, 0.05, 0.05, ly - 0.2, ly + 1.05, post, RM.wood, 6);
    B.box(L.x - 1.45, L.x + 1.45, ly + 0.95, ly + 1.02, L.z + 2.96, L.z + 3.04, wood, RM.wood);
    const mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'ridge-bits' })); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    const sign = (txt, sub, x, y, z, ry) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
      g.fillStyle = '#3a2e20'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#c8b080'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 144);
      g.fillStyle = '#efe2c0'; g.font = '800 54px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 62, 480);
      g.font = '500 28px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(sub, 256, 118, 480);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.7), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })); m.position.set(x + Math.sin(ry + s) * 0.01, y, z + Math.cos(ry + s) * 0.01); m.rotation.y = ry + s; scene.add(m); }
      const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, y + 0.4 - ridgeGround(x, z), 6), new THREE.MeshStandardMaterial({ color: 0x5a4a38, roughness: 0.9 })); pm.position.set(x, (y + ridgeGround(x, z)) / 2 - 0.3, z); scene.add(pm);
    };
    const tp = RIDGE.trail[3];
    sign('COYOTE RIDGE TRAIL', 'Lookout 1.2 km · Hunting with a licence only', tp.x + 3, ridgeGround(tp.x + 3, tp.z) + 1.7, tp.z, 0);
    sign('COYOTE RIDGE LOOKOUT', 'The Glades, Palm Key and the bay', L.x, ly + 1.6, L.z + 3.2, 0);
  },
  update() {
    const cx = camera.position.x, cz = camera.position.z, on = nearRidge(cx, cz, 220) && camera.position.y < 400;
    for (const G of this.grass) { G.mesh.visible = on; if (on) { G.tile.x = cx - G.size / 2; G.tile.y = cz - G.size / 2; } }
  },
  drawMap(g) {
    if (!RIDGE.ready) ridgeBuild();
    g.strokeStyle = '#c8a068'; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath();
    RIDGE.trail.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z))); g.stroke(); g.setLineDash([]);
  },
  blips() {
    return [{ x: RIDGE.landing.x, z: RIDGE.landing.z - 4, glyph: '▲', color: '#d8a860', small: true, name: 'Coyote Ridge trail', desc: 'Up from the landing to the lookout: deer, boar and coyotes. Hunting with a licence from Gator Hole Camp.' }];
  },
};
