// ============================================================
// The look of the neighbourhoods: chain-link, wood and iron fences, garden walls with gates, empty lots, the
// court, junk in the yards (couches, tyres, carts, a burnt-out car), and the flat roofs of the modern houses.
// ============================================================
function makeChainTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(205,208,210,1)'; g.lineWidth = 5; g.lineCap = 'round';
  // two diamonds across the tile, so it repeats seamlessly
  for (const o of [-64, 0, 64, 128]) {
    g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 64, 64); g.lineTo(o, 128); g.stroke();
    g.beginPath(); g.moveTo(o + 64, 0); g.lineTo(o, 64); g.lineTo(o + 64, 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// the flat roof, slab edges and cladding of a modern house, then its walk and drive
function modernHouseTop(ch, h, col, R, wallH, front, doorU) {
  const B = CURB, x0 = h.x0, x1 = h.x1, z0 = h.z0, z1 = h.z1, yT = B + wallH;
  const white = _c('#f3f1ec');
  const o = 0.9, slab = 0.34;
  // a thin roof slab that oversails the walls, gravel on top
  ch.trim.box(x0 - o, x1 + o, yT, yT + slab, z0 - o, z1 + o, white, RM.paint, true);
  ch.roof.quad([x0 - o + 0.12, yT + slab + 0.01, z0 - o + 0.12], [x0 - o + 0.12, yT + slab + 0.01, z1 + o - 0.12], [x1 + o - 0.12, yT + slab + 0.01, z1 + o - 0.12], [x1 + o - 0.12, yT + slab + 0.01, z0 - o + 0.12], _c('#c8c4bc'), [0.92, 0]);
  // the upper floor's slab edge as a white band
  if (wallH > 5) ch.trim.box(x0 - 0.3, x1 + 0.3, B + wallH / 2 - 0.16, B + wallH / 2 + 0.16, z0 - 0.3, z1 + 0.3, white, RM.paint);
  // warm wood cladding over part of the front, a dark steel frame round the entrance
  const zf = front > 0 ? z1 : z0, dz = front;
  const left = R() < 0.5;
  const wx0 = left ? x0 : lerp(x0, x1, 0.64), wx1 = left ? lerp(x0, x1, 0.36) : x1;
  const yb = wallH > 5 ? B + wallH / 2 + 0.16 : B + 0.25;
  ch.trim.box(wx0, wx1, yb, yT, Math.min(zf, zf + dz * 0.07), Math.max(zf, zf + dz * 0.07), _c('#8a5634'), RM.wood);
  for (let x = wx0 + 0.16; x < wx1; x += 0.16) ch.trim.box(x - 0.008, x + 0.008, yb, yT, Math.min(zf, zf + dz * 0.075), Math.max(zf, zf + dz * 0.075), _c('#5a3620'), RM.wood);
  const dx = front > 0 ? x0 + doorU : x1 - doorU;
  ch.trim.box(dx - 1.0, dx + 1.0, B + 2.6, B + 2.75, Math.min(zf, zf + dz * 1.6), Math.max(zf, zf + dz * 1.6), _c('#202226'), RM.metal);
  // the walk and the drive
  const block = City.blocks.find(bk => (x0 + x1) / 2 > bk.x0 && (x0 + x1) / 2 < bk.x1 && (z0 + z1) / 2 > bk.z0 && (z0 + z1) / 2 < bk.z1);
  if (block) {
    const zc = front > 0 ? block.z1 : block.z0;
    groundStrip(ch.trim, dx - 0.9, dx + 0.9, Math.min(zf, zc), Math.max(zf, zc), _c('#d8d4ca'));
    if (h.garageU) {
      const gx = front > 0 ? x0 + h.garageU : x1 - h.garageU;
      groundStrip(ch.trim, gx - 2.9, gx + 2.9, Math.min(zf, zc), Math.max(zf, zc), _c('#cfcbc0'));
    }
  }
  World.housePorches = World.housePorches || [];
  World.housePorches.push({ x: dx, z: zf + front * 0.6, front });
}

const Hoods = {
  init() {
    const B = CURB;
    const pb = new PBRBuilder(), chain = new PBRBuilder();
    // (compact geometry: packTriangles, 04b_facade)
    pb.compact = chain.compact = true;
    const steel = _c('#8d9296'), dark = _c('#16171a'), wood = _c('#7a5c40');
    // ---- fences ----
    for (const f of City.fences) {
      if (f.kind === 'none') continue;
      const len = Math.hypot(f.bx - f.ax, f.bz - f.az), tx = (f.bx - f.ax) / len, tz = (f.bz - f.az) / len;
      const n = Math.max(1, Math.round(len / 2.4));
      if (f.kind === 'chain') {
        for (let k = 0; k <= n; k++) { const x = f.ax + tx * len * k / n, z = f.az + tz * len * k / n; pb.cyl(x, z, 0.035, 0.035, B, B + f.h + 0.04, steel, RM.metal, 6); }
        // top rail
        const a = [f.ax, B + f.h, f.az], b = [f.bx, B + f.h, f.bz];
        pb.box(Math.min(a[0], b[0]) - 0.02, Math.max(a[0], b[0]) + 0.02, B + f.h - 0.03, B + f.h + 0.02, Math.min(a[2], b[2]) - 0.02, Math.max(a[2], b[2]) + 0.02, steel, RM.metal);
        // the mesh: a double-sided quad, the diamonds every 6 cm
        const s = 0.06 * 2;
        chain.quad([f.ax, B + 0.03, f.az], [f.bx, B + 0.03, f.bz], [f.bx, B + f.h, f.bz], [f.ax, B + f.h, f.az], _c('#c9cccf'), [0.45, 0.8], [0, 0], [len / s, 0], [len / s, (f.h - 0.03) / s], [0, (f.h - 0.03) / s]);
      } else if (f.kind === 'wood') {
        for (let k = 0; k <= n; k++) { const x = f.ax + tx * len * k / n, z = f.az + tz * len * k / n; pb.box(x - 0.05, x + 0.05, B, B + f.h + 0.05, z - 0.05, z + 0.05, wood, RM.wood); }
        const R = mulberry32(Math.floor(f.ax * 13 + f.az * 7));
        for (let u = 0.07; u < len; u += 0.15) {
          const x = f.ax + tx * u, z = f.az + tz * u, hh = f.h * (0.9 + 0.1 * R());
          if (R() < 0.05) continue;   // a missing board
          pb.box(x - (Math.abs(tx) > 0.5 ? 0.065 : 0.012), x + (Math.abs(tx) > 0.5 ? 0.065 : 0.012), B + 0.05, B + hh, z - (Math.abs(tz) > 0.5 ? 0.065 : 0.012), z + (Math.abs(tz) > 0.5 ? 0.065 : 0.012), wood.clone().multiplyScalar(0.75 + 0.35 * R()), RM.wood);
        }
      } else if (f.kind === 'iron') {
        for (let u = 0; u <= len; u += 0.14) { const x = f.ax + tx * u, z = f.az + tz * u; pb.box(x - 0.012, x + 0.012, B, B + f.h, z - 0.012, z + 0.012, dark, RM.metal); }
        for (const y of [0.1, f.h - 0.08]) pb.box(Math.min(f.ax, f.bx) - 0.02, Math.max(f.ax, f.bx) + 0.02, B + y, B + y + 0.04, Math.min(f.az, f.bz) - 0.02, Math.max(f.az, f.bz) + 0.02, dark, RM.metal);
      }
    }
    // ---- garden walls with pillars, and iron gates across the drives ----
    for (const w of City.gardenWalls) {
      const len = Math.hypot(w.bx - w.ax, w.bz - w.az), tx = (w.bx - w.ax) / len, tz = (w.bz - w.az) / len;
      const col = _c(w.col), cap = col.clone().multiplyScalar(0.92);
      let u = 0;
      const gaps = w.gaps.slice().sort((a, b) => a[0] - b[0]);
      const piece = (u0, u1) => {
        if (u1 - u0 < 0.2) return;
        const x0 = w.ax + tx * u0, z0 = w.az + tz * u0, x1 = w.ax + tx * u1, z1 = w.az + tz * u1;
        pb.box(Math.min(x0, x1), Math.max(x0, x1), B, B + w.h, Math.min(z0, z1) - 0.14, Math.max(z0, z1) + 0.14, col, RM.stucco);
        pb.box(Math.min(x0, x1) - 0.04, Math.max(x0, x1) + 0.04, B + w.h, B + w.h + 0.08, Math.min(z0, z1) - 0.2, Math.max(z0, z1) + 0.2, cap, RM.conc);
        for (const uu of [u0, u1]) { const px = w.ax + tx * uu, pz = w.az + tz * uu; pb.box(px - 0.28, px + 0.28, B, B + w.h + 0.35, pz - 0.28, pz + 0.28, cap, RM.stucco); }
      };
      for (const g of gaps) { piece(u, Math.max(u, g[0])); u = Math.max(u, g[1]); }
      piece(u, len);
    }
    for (const g of City.gates) {
      // two iron leaves standing open into the drive, between rendered pillars
      const hw = g.w / 2;
      for (const sx of [-1, 1]) {
        const hx = g.x + sx * hw, ax = hx, az = g.z, bx = hx - sx * hw * 0.26, bz = g.z - g.front * hw * 0.96;
        const L = Math.hypot(bx - ax, bz - az), hd = Math.atan2(bx - ax, bz - az);
        for (let t = 0; t <= 1.001; t += 0.13 / L) { const x = lerp(ax, bx, t), z = lerp(az, bz, t); pb.box(x - 0.014, x + 0.014, B, B + g.h, z - 0.014, z + 0.014, dark, RM.metal); }
        for (const y of [0.15, g.h * 0.55, g.h - 0.06]) pb.obox((ax + bx) / 2, (az + bz) / 2, 0.04, L, B + y, B + y + 0.05, hd, dark, RM.metal);
        pb.box(hx + sx * 0.3 - 0.3, hx + sx * 0.3 + 0.3, B, B + g.h + 0.4, g.z - 0.3, g.z + 0.3, _c('#e9e4da'), RM.stucco);
      }
    }
    // ---- empty lots: dirt, weeds, rubble ----
    for (const l of City.lots) {
      const R = mulberry32(Math.floor(l.x0 * 31 + l.z0 * 17));
      pb.quad([l.x0, B + 0.012, l.z0], [l.x0, B + 0.012, l.z1], [l.x1, B + 0.012, l.z1], [l.x1, B + 0.012, l.z0], _c('#7d6a52'), [0.97, 0]);
      for (let k = 0; k < 40; k++) {
        const x = lerp(l.x0 + 0.5, l.x1 - 0.5, R()), z = lerp(l.z0 + 0.5, l.z1 - 0.5, R()), s = 0.15 + R() * 0.35;
        const c = R() < 0.6 ? _c('#6b6a3a').multiplyScalar(0.8 + R() * 0.4) : _c('#8a7a5a');
        pb.obox(x, z, s, s, B, B + s * (R() < 0.6 ? 1.6 : 0.4), R() * TAU, c, [0.95, 0]);
      }
    }
    // ---- the court: painted slab, lines, two hoops ----
    for (const c of City.courts) {
      const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2;
      pb.box(c.x0 - 0.8, c.x1 + 0.8, B, B + 0.04, c.z0 - 0.8, c.z1 + 0.8, _c('#4f5b52'), [0.8, 0]);
      pb.box(c.x0, c.x1, B + 0.04, B + 0.05, c.z0, c.z1, _c('#3f6a7a'), [0.7, 0]);
      const line = (x0, x1, z0, z1) => pb.box(x0, x1, B + 0.05, B + 0.055, z0, z1, _c('#e8e6e0'), [0.6, 0]);
      line(c.x0, c.x1, c.z0, c.z0 + 0.06); line(c.x0, c.x1, c.z1 - 0.06, c.z1); line(c.x0, c.x0 + 0.06, c.z0, c.z1); line(c.x1 - 0.06, c.x1, c.z0, c.z1); line(c.x0, c.x1, cz - 0.03, cz + 0.03);
      // each end: the painted key, the free-throw circle, the three-point arc; the hoop itself (a padded pole
      // behind the baseline, the arm, a glass-white backboard with its black frame and the red square, a proper
      // orange rim; the nets are hung by Hoops, 10zz_hoops.js)
      const paint = _c('#8a2f2a'), white = _c('#ece9e2'), steel = _c('#2c3036'), pad = _c('#1f3a6a');
      const seg = (ax, az, bx, bz, w = 0.05) => { const L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) return; pb.obox((ax + bx) / 2, (az + bz) / 2, w, L + w, B + 0.052, B + 0.057, Math.atan2(bx - ax, bz - az), white, [0.6, 0]); };
      for (const s of [-1, 1]) {
        const base = cz + s * (c.z1 - c.z0) / 2, rz = base - s * 1.58, ft = base - s * 5.8, pz = base + s * 0.35;
        // the key, painted, and its lines
        pb.box(cx - 2.45, cx + 2.45, B + 0.05, B + 0.051, Math.min(base, ft), Math.max(base, ft), paint, [0.75, 0]);
        seg(cx - 2.45, base, cx - 2.45, ft); seg(cx + 2.45, base, cx + 2.45, ft); seg(cx - 2.45, ft, cx + 2.45, ft);
        // the free-throw circle (the half out in the court solid)
        for (let k = 0; k < 16; k++) { const a0 = k / 16 * Math.PI, a1 = (k + 1) / 16 * Math.PI; seg(cx + Math.cos(a0) * 1.8, ft - s * Math.sin(a0) * 1.8, cx + Math.cos(a1) * 1.8, ft - s * Math.sin(a1) * 1.8); }
        // the arc, 6 m out from the rim, and the straight bits down to the baseline in the corners
        const R3 = HOOPS.arc;
        for (let k = 0; k < 28; k++) { const a0 = k / 28 * Math.PI, a1 = (k + 1) / 28 * Math.PI; seg(cx + Math.cos(a0) * R3, rz - s * Math.sin(a0) * R3, cx + Math.cos(a1) * R3, rz - s * Math.sin(a1) * R3); }
        seg(cx - R3, base, cx - R3, rz); seg(cx + R3, base, cx + R3, rz);
        // the pole, padded at the bottom, the arm over to the board
        pb.cyl(cx, pz, 0.11, 0.11, B, B + 3.55, steel, RM.metal, 12);
        pb.box(cx - 0.2, cx + 0.2, B, B + 1.8, pz - 0.2, pz + 0.2, pad, RM.fabric);
        pb.box(cx - 0.06, cx + 0.06, B + 3.38, B + 3.5, Math.min(pz, base - s * 0.95), Math.max(pz, base - s * 0.95), steel, RM.metal);
        pb.box(cx - 0.06, cx + 0.06, B + 2.95, B + 3.5, base - s * 0.95 - 0.04, base - s * 0.95 + 0.04, steel, RM.metal);
        // the backboard: 1.83 by 1.07, its bottom edge 2.9 up; a black frame round it, the red shooter's square
        const bf = base - s * 1.2;
        pb.box(cx - 0.915, cx + 0.915, B + 2.9, B + 3.97, bf - 0.025, bf + 0.025, _c('#f4f2ec'), [0.25, 0]);
        for (const [x0b, x1b, y0b, y1b] of [[-0.915, 0.915, 2.9, 2.95], [-0.915, 0.915, 3.92, 3.97], [-0.915, -0.865, 2.9, 3.97], [0.865, 0.915, 2.9, 3.97]]) pb.box(cx + x0b, cx + x1b, B + y0b, B + y1b, bf - s * 0.03 - 0.008, bf - s * 0.03 + 0.008, _c('#16171a'), RM.paint);
        for (const [x0b, x1b, y0b, y1b] of [[-0.3, 0.3, 3.05, 3.09], [-0.3, 0.3, 3.46, 3.5], [-0.3, -0.26, 3.05, 3.5], [0.26, 0.3, 3.05, 3.5]]) pb.box(cx + x0b, cx + x1b, B + y0b, B + y1b, bf - s * 0.03 - 0.008, bf - s * 0.03 + 0.008, _c('#c8302a'), RM.paint);
        // the rim: an orange ring of steel 3.05 m up, its bracket back to the board
        pb.geo(new THREE.TorusGeometry(0.2286, 0.018, 8, 28).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(cx, B + 3.05, rz), _c('#e2541e'), RM.metal);
        pb.box(cx - 0.08, cx + 0.08, B + 3.0, B + 3.06, Math.min(bf, rz + s * 0.2286), Math.max(bf, rz + s * 0.2286), _c('#e2541e'), RM.metal);
      }
    }
    // ---- junk ----
    for (const j of City.junk) {
      const s = Math.sin(j.h), c = Math.cos(j.h);
      const at = (a, b) => [j.x + a * c + b * s, j.z - a * s + b * c];
      const ob = (a, b, w, d, y0, y1, col, rm) => { const [x, z] = at(a, b); pb.obox(x, z, w, d, B + y0, B + y1, j.h, col, rm); };
      if (j.kind === 'couch') {
        const col = _c(['#6a4a3a', '#4a5a6a', '#7a6a4a', '#5a3a4a'][Math.floor(Math.abs(j.x * 7) % 4)]);
        ob(0, 0, 2.0, 0.85, 0, 0.42, col, RM.fabric); ob(0, -0.33, 2.0, 0.22, 0.42, 0.85, col, RM.fabric);
        ob(-0.92, 0, 0.18, 0.85, 0.42, 0.62, col, RM.fabric); ob(0.92, 0, 0.18, 0.85, 0.42, 0.62, col, RM.fabric);
      } else if (j.kind === 'tires') {
        for (let k = 0; k < 3; k++) { const [x, z] = at(k * 0.12 - 0.12, 0); pb.cyl(x, z, 0.36, 0.36, B + k * 0.24, B + k * 0.24 + 0.23, _c('#141414'), [0.9, 0], 10); }
      } else if (j.kind === 'cart') {
        ob(0, 0, 0.55, 0.9, 0.35, 0.95, _c('#9aa0a4'), RM.metal); for (const [a, b] of [[-0.22, -0.38], [0.22, -0.38], [-0.22, 0.38], [0.22, 0.38]]) ob(a, b, 0.05, 0.05, 0, 0.35, _c('#2a2a2a'), RM.metal);
        ob(0, -0.5, 0.5, 0.05, 0.9, 1.0, _c('#c02020'), RM.plastic);
      } else if (j.kind === 'bags') {
        for (let k = 0; k < 3; k++) { const [x, z] = at((k - 1) * 0.45, (k % 2) * 0.3); pb.obox(x, z, 0.5, 0.45, B, B + 0.45 + (k % 2) * 0.1, j.h + k, _c('#151515'), [0.35, 0]); }
      } else if (j.kind === 'mattress') {
        ob(0, 0, 1.4, 1.95, 0, 0.22, _c('#d8d0c0'), RM.fabric); ob(0.3, 0.4, 0.5, 0.4, 0.22, 0.225, _c('#a89a78'), RM.fabric);
      } else if (j.kind === 'dumpster') {
        ob(0, 0, 2.0, 1.1, 0, 1.3, _c('#2f5a3a'), RM.metal); ob(0, 0, 2.08, 1.18, 1.3, 1.38, _c('#2a2a2a'), RM.plastic);
      } else if (j.kind === 'burnt') {
        // a burnt-out car: blackened shell, rust, no glass, sitting on its rims
        const rust = _c('#5a3a24'), char = _c('#1c1a18');
        ob(0, 0, 1.8, 4.3, 0.25, 0.85, char, [0.95, 0.2]);
        ob(0, -0.2, 1.6, 2.1, 0.85, 1.3, rust, [0.95, 0.3]);
        ob(0, -0.2, 1.4, 1.9, 1.3, 1.34, char, [0.95, 0.2]);
        for (const [a, b] of [[-0.82, 1.3], [0.82, 1.3], [-0.82, -1.35], [0.82, -1.35]]) { const [x, z] = at(a, b); pb.cyl(x, z, 0.24, 0.24, B, B + 0.42, _c('#2a2826'), RM.metal, 8); }
      }
    }
    const add = (bld, mat, shadow = true) => {
      if (!bld.p.length) return;
      const m = new THREE.Mesh(bld.build(), mat);
      m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
      // (all over the city: the views draw it by region, 04ab_light)
      scene.add(m); Cull.region(m);
    };
    add(pb, pbrMaterial({ key: 'hoods', lampLit: true }));
    add(chain, pbrMaterial({ key: 'chain', map: makeChainTexture(), mat: { alphaTest: 0.4, side: THREE.DoubleSide } }), false);
  },
};
