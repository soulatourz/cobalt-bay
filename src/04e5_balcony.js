// ============================================================
// V135: balconies on the apartment blocks. The flat walls of the city's apartments (the plain blocks, the Spanish and
// deco ones, the brick and painted walk-ups, the mid-century ones) get balconies stacked up their faces: a concrete
// slab out a metre from the wall under a window, with a railing of dark metal bars, or a solid stucco parapet on the
// Spanish and deco ones. More where the money is, fewer in the hard-up streets; in some blocks every window has one, in
// others every other. They throw their shadows down the wall in the sun. Built once into two city-wide meshes
// (the slabs and parapets, the railings) that are drawn tile by tile like the rest of the city (Cull.region).
// The air-conditioners (V115) keep off the windows that have a balcony.
// ============================================================
const BALC = { depth: 1.05, slab: 0.16, rail: 1.05, cut: 0.78 };
const Balconies = {
  list: [], placed: false,
  place() {
    if (this.placed || typeof RealProp === 'undefined') return; this.placed = true;
    const R = mulberry32(20261129);
    for (const w of RealProp.walls) {
      const p = w.wealth === 0 ? 0.16 : w.wealth >= 2 ? 0.5 : 0.34;
      if (R() > p || w.nFl < 2 || w.bW < 2.4) continue;
      const len = Math.hypot(w.bx - w.ax, w.bz - w.az), tx = (w.bx - w.ax) / len, tz = (w.bz - w.az) / len;
      const solid = (w.key === 'spanish' || w.key === 'deco') ? R() < 0.7 : R() < 0.15;
      const every = R() < 0.55 ? 1 : 2, off = R() < 0.5 ? 0 : 1;
      const col = solid ? (w.col || [0.86, 0.82, 0.74]).map(v => v * 0.84) : null;   // (the wall's own colour, as its texture shows it)
      w.balc = new Set();
      for (let fi = w.gH > 0 ? 0 : 1; fi < w.nFl; fi++) {
        const y = w.gH + fi * w.fh;
        if (y < w.y0 + 2.2 || y + BALC.rail + 0.4 > w.y1) continue;
        for (let bi = 0; bi < w.nb; bi++) {
          if ((bi + off) % every) continue;
          const u = (bi + 0.5) * w.bW, half = w.bW * BALC.cut / 2;
          this.list.push({ ax: w.ax + tx * (u - half), az: w.az + tz * (u - half), tx, tz, nx: w.nx, nz: w.nz, len: half * 2, y, solid, col, wealth: w.wealth });
          w.balc.add(fi + ':' + bi);
        }
      }
    }
  },
  // the bars: a dark top rail and a bottom rail, uprights every 11 cm (alpha-tested)
  railTex() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 64, 64); g.fillStyle = '#fff';
    g.fillRect(0, 0, 64, 5); g.fillRect(0, 58, 64, 4);
    for (let i = 0; i < 9; i++) g.fillRect(Math.round(i * 64 / 9) + 2, 0, 3, 64);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = maxAniso; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
  build() {
    if (!this.list.length) return;
    const SP = [], SN = [], SC = [], RP = [], RN = [], RU = [];
    // a quad: four corners (in order round it), its normal, its colour or its UVs
    const quad = (P, N, C, U, a, b, c, d, n, col, uv) => {
      for (const [p, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); if (C) C.push(col[0], col[1], col[2]); if (U) U.push(uv[i][0], uv[i][1]); }
    };
    const box = (P, N, C, o, t, n, len, dep, y0, y1, col) => {
      // corners: o along t for len, out along n for dep, y0..y1
      const at = (u, v, y) => [o[0] + t[0] * u + n[0] * v, y, o[1] + t[1] * u + n[1] * v];
      const A = at(0, 0, y0), B = at(len, 0, y0), Cc = at(len, dep, y0), D = at(0, dep, y0), E = at(0, 0, y1), F = at(len, 0, y1), G = at(len, dep, y1), H = at(0, dep, y1);
      const nt = [t[0], 0, t[1]], nn = [n[0], 0, n[1]];
      quad(P, N, C, null, E, H, G, F, [0, 1, 0], col);                 // top
      quad(P, N, C, null, A, B, Cc, D, [0, -1, 0], col.map(v => v * 0.8)); // underside
      quad(P, N, C, null, D, Cc, G, H, nn, col);                       // front
      quad(P, N, C, null, B, F, G, Cc, nt, col);                       // the end along t
      quad(P, N, C, null, A, D, H, E, [-nt[0], 0, -nt[2]], col);       // the other end
    };
    for (const B of this.list) {
      const o = [B.ax, B.az], t = [B.tx, B.tz], n = [B.nx, B.nz];
      const slabCol = B.wealth >= 2 ? [0.9, 0.89, 0.86] : [0.78, 0.76, 0.72];
      box(SP, SN, SC, o, t, n, B.len, BALC.depth, B.y - BALC.slab, B.y, slabCol);
      if (B.solid) {
        // a parapet in the wall's own colour: the front and the two ends, 12 cm thick
        const c = B.col, ot = BALC.depth - 0.12;
        box(SP, SN, SC, [o[0] + n[0] * ot, o[1] + n[1] * ot], t, n, B.len, 0.12, B.y, B.y + 0.98, c);
        box(SP, SN, SC, o, t, n, 0.12, ot, B.y, B.y + 0.98, c);
        box(SP, SN, SC, [o[0] + t[0] * (B.len - 0.12), o[1] + t[1] * (B.len - 0.12)], t, n, 0.12, ot, B.y, B.y + 0.98, c);
      } else {
        // the railing: along the front and down each end (both faces drawn by the material)
        const at = (u, v, y) => [o[0] + t[0] * u + n[0] * v, y, o[1] + t[1] * u + n[1] * v];
        const y0 = B.y, y1 = B.y + BALC.rail, dv = BALC.depth - 0.04, L = B.len;
        const fu = L / 0.6, su = dv / 0.6;
        quad(RP, RN, null, RU, at(0, dv, y0), at(L, dv, y0), at(L, dv, y1), at(0, dv, y1), [n[0], 0, n[1]], null, [[0, 0], [fu, 0], [fu, 1], [0, 1]]);
        quad(RP, RN, null, RU, at(0, 0.02, y0), at(0, dv, y0), at(0, dv, y1), at(0, 0.02, y1), [-t[0], 0, -t[1]], null, [[0, 0], [su, 0], [su, 1], [0, 1]]);
        quad(RP, RN, null, RU, at(L, dv, y0), at(L, 0.02, y0), at(L, 0.02, y1), at(L, dv, y1), [t[0], 0, t[1]], null, [[0, 0], [su, 0], [su, 1], [0, 1]]);
      }
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(SN, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
    sg.computeBoundingSphere();
    const sm = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }));
    sm.castShadow = true; sm.receiveShadow = true; scene.add(sm);
    if (typeof Cascades !== 'undefined' && Cascades.cap) Cascades.cap(sm, 'mid');
    Cull.region(sm);
    if (RP.length) {
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(RN, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(RU, 2));
      rg.computeBoundingSphere();
      const rm = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: this.railTex(), color: 0x2a2c2e, roughness: 0.45, metalness: 0.55, alphaTest: 0.5, side: THREE.DoubleSide }));
      rm.receiveShadow = true; scene.add(rm);
      Cull.region(rm);
      this.railMesh = rm;
    }
    this.slabMesh = sm;
    this.tris = (SP.length + RP.length) / 9;
  },
};
// ============================================================
// V138: life on the balconies. Close to (within 90 m), some of them have things on them: pots of plants along the
// railing (a leafy one, a tall one, a little palm), a chair or two by the wall with a small table, and on others the
// washing out on a drying rack, more of it in the poorer streets. Placed the same every time; drawn only near you.
// ============================================================
const BLIFE = { R: 90, CAP: { plant: 280, chair: 180, rack: 120 } };
Object.assign(Balconies, {
  life: [], lifeIm: {}, lifeT: 0,
  lifeGeo() {
    const G = (geo, mat, col) => ({ geo, mat, col }), c = h => new THREE.Color(h);
    const terra = c('#a85a3c'), leaf = c('#3f6f34'), leaf2 = c('#5d8a3a'), stem = c('#5a4a32');
    const plant = mergeGeos([
      G(new THREE.CylinderGeometry(0.17, 0.12, 0.3, 8), M4(0, 0.15, 0), terra),
      G(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 8), M4(0, 0.31, 0), c('#8f4a30')),
      G(new THREE.IcosahedronGeometry(0.28, 1), M4(0, 0.58, 0, 0, 0, 0, 1, 1.15, 1), leaf),
      G(new THREE.IcosahedronGeometry(0.17, 0), M4(0.12, 0.8, 0.05, 0.4, 0.3, 0), leaf2),
      G(new THREE.IcosahedronGeometry(0.15, 0), M4(-0.13, 0.74, -0.06, 0.2, 0.9, 0), leaf2),
    ]);
    // the chair: a bistro chair; the little table beside it
    const ch = c('#ffffff');
    const legs = [];
    for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) legs.push(G(new THREE.BoxGeometry(0.03, 0.45, 0.03), M4(x, 0.225, z), ch));
    const chair = mergeGeos([
      ...legs,
      G(new THREE.BoxGeometry(0.42, 0.04, 0.42), M4(0, 0.46, 0), ch),
      G(new THREE.BoxGeometry(0.42, 0.42, 0.03), M4(0, 0.7, -0.2, -0.1, 0, 0), ch),
      G(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12), M4(0.55, 0.62, 0.05), ch),
      G(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), M4(0.55, 0.31, 0.05), ch),
      G(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 10), M4(0.55, 0.01, 0.05), ch),
    ]);
    // the drying rack: two frames, three bars, the washing hung over them
    const al = c('#c8ccd0'), parts = [];
    for (const x of [-0.6, 0.6]) { parts.push(G(new THREE.BoxGeometry(0.025, 1.0, 0.025), M4(x, 0.5, -0.22, 0.22, 0, 0), al)); parts.push(G(new THREE.BoxGeometry(0.025, 1.0, 0.025), M4(x, 0.5, 0.22, -0.22, 0, 0), al)); }
    for (const z of [-0.12, 0, 0.12]) parts.push(G(new THREE.BoxGeometry(1.2, 0.015, 0.015), M4(0, 0.92, z), al));
    const cloths = ['#d8d4cc', '#3a5a8a', '#b8342e', '#e8e2d0', '#5a8a5a', '#d8b040', '#2a2a30', '#c87aa0'];
    let x = -0.52;
    for (let k = 0; k < 6; k++) {
      const w = 0.12 + ((k * 37) % 5) * 0.03, h = 0.28 + ((k * 53) % 4) * 0.08, z = [-0.12, 0, 0.12][k % 3];
      parts.push(G(new THREE.PlaneGeometry(w, h), M4(x + w / 2, 0.92 - h / 2, z), c(cloths[(k * 3) % cloths.length])));
      x += w + 0.04; if (x > 0.45) x = -0.48;
    }
    const rack = mergeGeos(parts);
    return { plant, chair, rack };
  },
  placeLife() {
    const R = mulberry32(20261130), D = BALC.depth;
    for (const B of this.list) {
      const rot = Math.atan2(B.nx, B.nz);
      // (a spot on the slab: u along the wall from its start, v out from the wall)
      const at = (u, v) => [B.ax + B.tx * u + B.nx * v, B.az + B.tz * u + B.nz * v];
      const pPlant = B.wealth >= 2 ? 0.45 : 0.36, pRack = B.wealth === 0 ? 0.28 : B.wealth >= 2 ? 0.06 : 0.15;
      if (R() < pPlant) {
        const n = 1 + Math.floor(R() * 3);
        for (let k = 0; k < n; k++) {
          const u = 0.28 + R() * (B.len - 0.56), [x, z] = at(u, D - 0.32);
          // (behind a solid parapet only a big one shows over it)
          this.life.push({ kind: 'plant', x, z, y: B.y, rot: R() * 6.28, s: B.solid ? 1.45 + R() * 0.55 : 0.75 + R() * 0.5, tint: 0.75 + R() * 0.4 });
        }
      }
      if (R() < 0.22 && B.len > 1.6) {
        const [x, z] = at(0.45 + R() * (B.len - 1.4), 0.38);
        this.life.push({ kind: 'chair', x, z, y: B.y, rot: rot + (R() - 0.5) * 0.5, s: 1, tint: R() < 0.5 ? 1 : R() < 0.5 ? 0.18 : 0.45 });
      }
      if (R() < pRack && B.len > 1.5) {
        const [x, z] = at(B.len / 2 + (R() - 0.5) * 0.3, D * 0.5);
        this.life.push({ kind: 'rack', x, z, y: B.y, rot: rot + (R() - 0.5) * 0.15, s: 1, tint: 1 });
      }
    }
  },
  initLife() {
    if (!this.list.length) return;
    this.placeLife();
    const geo = this.lifeGeo();
    for (const k of ['plant', 'chair', 'rack']) {
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: k === 'chair' ? 0.5 : 0.85, metalness: k === 'chair' ? 0.2 : 0, side: k === 'rack' ? THREE.DoubleSide : THREE.FrontSide });
      const im = new THREE.InstancedMesh(geo[k], m, BLIFE.CAP[k]);
      im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
      if (k !== 'rack') { for (let i = 0; i < BLIFE.CAP[k]; i++) im.setColorAt(i, _col.setRGB(1, 1, 1)); }
      scene.add(im); this.lifeIm[k] = im;
    }
  },
  updateLife(dt) {
    if ((this.lifeT -= dt) > 0 || !this.life.length) return; this.lifeT = 0.5;
    const cx = camera.position.x, cz = camera.position.z, R2 = BLIFE.R * BLIFE.R, by = { plant: [], chair: [], rack: [] };
    for (const it of this.life) { const d = (it.x - cx) ** 2 + (it.z - cz) ** 2; if (d < R2) by[it.kind].push([d, it]); }
    for (const k in this.lifeIm) {
      const im = this.lifeIm[k], L = by[k];
      if (L.length > BLIFE.CAP[k]) { L.sort((a, b) => a[0] - b[0]); L.length = BLIFE.CAP[k]; }
      let i = 0;
      for (const [, it] of L) {
        setInst(im, i, it.x, it.y, it.z, it.rot, it.s, it.s, it.s);
        if (k !== 'rack') im.setColorAt(i, k === 'chair' ? _col.setRGB(it.tint, it.tint, it.tint * (it.tint < 0.5 ? 0.9 : 1)) : _col.setRGB(it.tint, it.tint * 1.02, it.tint * 0.95));
        i++;
      }
      im.count = i; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
  },
});
