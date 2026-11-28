// ============================================================
// V109: street furniture from real, photo-scanned models: the fire hydrants and the trash cans on the sidewalks.
// Both are Poly Haven models (CC0, public domain): "Fire Hydrant" by Gonçalo Felício and "Metal Trash Can" from
// polyhaven.com, packed by One-Shot Games. Each file holds a clean and an aged copy side by side: the clean one is
// taken (the hydrant without its chain, to keep it light), stood on its base at the middle. A model is a few thousand
// triangles and the city has some 1,500 of these, so only the ones within 45 m of you are drawn as the model (up to 48
// of each), the code-built one hidden under it; past that the code-built one (a dozen pixels tall by then) stays.
// Without the files (the offline copy), the code-built ones stay everywhere.
// ============================================================
// V115: two more, also Poly Haven (CC0) and packed by One-Shot Games: an outdoor air-conditioning unit beside the
// houses (the aged copy in the poorer streets) and the grey utility cabinets on the sidewalks. Those are placed here
// (RealProp.place, before the street's props are built), each with a plain box standing in for it further off.
const REAL_PROPS = {
  hydrant: { file: 'models/fire_hydrant.json', keep: /^fire_hydrant(_cap_0[123])?$/ },
  bin: { file: 'models/metal_trash_can.json', keep: /^metal_trash_can(_handle_left|_handle_right)?$/ },
  ac: { file: 'models/exterior_aircon_unit.json', keep: /^exterior_aircon_unit$/ },
  acOld: { file: 'models/exterior_aircon_unit.json', keep: /^exterior_aircon_unit_rusted$/ },
  ubox: { file: 'models/utility_box_02.json', keep: /^utility_box_02$/ },
};
const RealProp = {
  geo: {}, mats: {}, files: {}, walls: [],
  load() { return this.p || (this.p = Promise.all(Object.keys(REAL_PROPS).map(k => this._load(k)))); },
  wait(ms) { return Promise.race([this.load(), new Promise(r => setTimeout(r, ms))]); },
  async _load(k) {
    if (typeof GLTFLoader === 'undefined') return;
    try {
      const D = REAL_PROPS[k];
      // (two props from one file: it's fetched and read once)
      const root = await (this.files[D.file] || (this.files[D.file] = (async () => {
        const r = await fetch(D.file); if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json(), bin = atob(j.glb), buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        const loader = new GLTFLoader(); loader.register(parser => new GltfBitmapTextures(parser));
        const gltf = await new Promise((res, rej) => loader.parse(buf.buffer, '', res, rej));
        gltf.scene.updateMatrixWorld(true);
        return gltf.scene;
      })()));
      // the kept parts, in the prop's own frame, one draw group per material
      const byMat = new Map();
      root.traverse(o => {
        if (!o.isMesh) return;
        let named = false; for (let q = o; q; q = q.parent) if (D.keep.test(q.name || '')) { named = true; break; }
        if (!named) return;
        const g = RealCar.floatGeo(o.geometry, o.matrixWorld);
        if (!byMat.has(o.material)) byMat.set(o.material, []);
        byMat.get(o.material).push(g);
      });
      if (!byMat.size) throw new Error('no parts');
      const P = [], N = [], U = [], out = new THREE.BufferGeometry(), mats = [];
      let start = 0;
      for (const [m, list] of byMat) {
        let n = 0;
        for (const g of list) {
          const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;
          for (let i = 0; i < p.count; i++) {
            P.push(p.getX(i), p.getY(i), p.getZ(i));
            if (nn) N.push(nn.getX(i), nn.getY(i), nn.getZ(i)); else N.push(0, 1, 0);
            if (uv) U.push(uv.getX(i), uv.getY(i)); else U.push(0, 0);
          }
          n += p.count;
        }
        out.addGroup(start, n, mats.length); start += n;
        m.envMapIntensity = 0.6;
        // (V149: glass that the model asks to be drawn by transmission (the generator's gauge window) is plain see-through
        // glass instead: one transmissive material anywhere in view makes the renderer draw the whole city a second time
        // every frame to see through it, even with none of that prop on screen)
        if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, 0.4); m.depthWrite = false; }
        mats.push(m);
      }
      out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      // stood on its base, at the middle
      out.computeBoundingBox(); const b = out.boundingBox;
      out.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
      out.computeBoundingSphere();
      this.geo[k] = out; this.mats[k] = mats;
    } catch (e) { console.warn('[realprop] ' + k + ' not loaded:', e && e.message); }
  },
  // where the air-conditioners and the utility cabinets go (into City.small, with a solid box each: they don't get
  // knocked flying like a hydrant, a car stops against them). Same every time (their own random stream).
  // AC: beside a house, on the narrower side yard (the drive is usually on the wider), toward the back, its fan
  // facing out. Cabinet: about one block in two, a few metres from a corner: on the grass strip by the curb in the
  // residential streets, against the inside edge of the sidewalk elsewhere.
  SIZE: { ac: [0.82, 0.95, 0.4], acOld: [0.82, 0.95, 0.4], ubox: [0.94, 1.13, 0.45] },
  place() {
    if (this.placed) return; this.placed = true;
    const R = mulberry32(20261114), out = [];
    const clear = (x, z, hw, hd, rot, self) => {
      const ex = Math.abs(Math.sin(rot)) > 0.5 ? hd : hw, ez = Math.abs(Math.sin(rot)) > 0.5 ? hw : hd;
      for (const o of Grid.query(x - ex - 0.3, z - ez - 0.3, x + ex + 0.3, z + ez + 0.3, [])) {
        if (o === self) continue;
        if (o.isBox) { if (x + ex + 0.25 > o.x0 && x - ex - 0.25 < o.x1 && z + ez + 0.25 > o.z0 && z - ez - 0.25 < o.z1) return false; }
        else if (Math.hypot(o.x - x, o.z - z) < o.r + Math.max(ex, ez) + 0.25) return false;
      }
      for (const q of City.parking) if (Math.abs(q.x - x) < 3.2 && Math.abs(q.z - z) < 3.2) return false;
      for (const s of City.small) if (Math.abs(s.x - x) < 1.2 && Math.abs(s.z - z) < 1.2) return false;
      return !(typeof onRoad === 'function' && onRoad(x, z));
    };
    const put = (kind, x, z, rot) => {
      const [w, h, d] = this.SIZE[kind], sideways = Math.abs(Math.sin(rot)) > 0.5, ex = (sideways ? d : w) / 2, ez = (sideways ? w : d) / 2;
      const s = { x, z, kind, rot, alive: true, t: 0, fixed: true };
      City.small.push(s); out.push(s);
      const b = { x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez, h: groundBase(x, z) + h, kind: 'solid', isBox: true };
      City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1);
    };
    for (const h of City.houses) {
      if (!h.lot || !h.front || R() > 0.78) continue;
      const gl = h.x0 - h.lot[0], gr = h.lot[1] - h.x1, left = gl <= gr, gap = left ? gl : gr;
      if (gap < 1.6) continue;
      const x = left ? h.x0 - 0.42 : h.x1 + 0.42, dz = (h.z1 - h.z0) * (0.62 + R() * 0.2);
      const z = h.front < 0 ? h.z0 + dz : h.z1 - dz, rot = left ? -Math.PI / 2 : Math.PI / 2;
      if (clear(x, z, 0.41, 0.2, rot, h.box)) put(h.style === 'bungalow' ? 'acOld' : 'ac', x, z, rot);
    }
    for (const b of City.blocks) {
      if (b.cells || b.stadium || !(b.x1 - b.x0 > 30 && b.z1 - b.z0 > 30) || R() > 0.5) continue;
      const g = typeof DIST !== 'undefined' && DIST[b.d] ? DIST[b.d].ground : -1;
      if (b.d === 'G' || g < 0) continue;
      const resi = g === 1 || g === 7 || g === 8, inset = resi ? 0.95 : SW - 0.32;
      const edge = Math.floor(R() * 4), off = 7 + R() * 8, fromEnd = R() < 0.5;
      let x, z, rot;
      if (edge < 2) { z = edge === 0 ? b.z0 + inset : b.z1 - inset; x = fromEnd ? b.x1 - off : b.x0 + off; rot = edge === 0 ? (resi ? Math.PI : 0) : (resi ? 0 : Math.PI); }
      else { x = edge === 2 ? b.x0 + inset : b.x1 - inset; z = fromEnd ? b.z1 - off : b.z0 + off; rot = edge === 2 ? (resi ? -Math.PI / 2 : Math.PI / 2) : (resi ? Math.PI / 2 : -Math.PI / 2); }
      if (clear(x, z, 0.47, 0.23, rot, null)) put('ubox', x, z, rot);
    }
    // on the apartment walls: under a few of the upper floors' windows (more in the poorer streets, few where the
    // money is), on its bracket a little under the sill, fan out
    let nw = 0;
    for (const w of this.walls) {
      const p = w.wealth === 0 ? 0.09 : w.wealth >= 2 ? 0.025 : 0.06;
      const len = Math.hypot(w.bx - w.ax, w.bz - w.az), dx = (w.bx - w.ax) / len, dz = (w.bz - w.az) / len, rot = Math.atan2(w.nx, w.nz);
      for (let fi = w.gH > 0 ? 0 : 1; fi < w.nFl; fi++) for (let bi = 0; bi < w.nb; bi++) {
        if (R() > p) continue;
        if (w.balc && w.balc.has(fi + ':' + bi)) continue;   // (V135: a balcony there)
        const sillY = w.gH + (fi + w.sill) * w.fh, yb = sillY - 0.16 - this.SIZE.ac[1];
        if (yb < w.y0 + 0.4 || sillY > w.y1 - 0.3) continue;
        const u = (bi + 0.5 + (R() - 0.5) * 0.3) * w.bW;
        const s = { x: w.ax + dx * u + w.nx * 0.21, z: w.az + dz * u + w.nz * 0.21, y: yb, kind: w.wealth === 0 ? 'acOld' : 'ac', rot, alive: true, t: 0, fixed: true, wall: true };
        City.small.push(s); out.push(s); nw++;
      }
    }
    this.placedN = out.length; this.wallN = nw; this.walls = [];
  },
  // close up: an instanced copy of each model, filled every quarter second with the nearest standing ones
  CAP: 48, R: 45, near: {}, shown: {}, t: 0,
  // (the air-conditioners come many to a street once they're on the apartment walls too)
  cap(k) { return k === 'ac' || k === 'acOld' ? 72 : this.CAP; },
  initNear() {
    for (const k of Object.keys(REAL_PROPS)) {
      if (!this.geo[k] || !Inst.small || !Inst.small[k]) continue;
      for (const m of this.mats[k]) { m.envMap = World.envMap; m.needsUpdate = true; }
      const im = new THREE.InstancedMesh(this.geo[k], this.mats[k], this.cap(k));
      im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
      scene.add(im); this.near[k] = im; this.shown[k] = new Set();
    }
  },
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 0.25;
    const cx = camera.position.x, cz = camera.position.z, R2 = this.R * this.R;
    for (const k in this.near) {
      const im = this.near[k], want = [];
      for (const s of City.small) {
        if (s.kind !== k || s.alive === false) continue;
        const d2 = (s.x - cx) ** 2 + (s.z - cz) ** 2; if (d2 < R2) want.push([d2, s]);
      }
      want.sort((a, b) => a[0] - b[0]); if (want.length > this.cap(k)) want.length = this.cap(k);
      const now = new Set(want.map(w => w[1])), was = this.shown[k];
      // the code-built one hidden under each model shown; back again when it isn't (unless it's been knocked flying)
      for (const s of was) if (!now.has(s) && s.alive !== false) setInst(s.mesh, s.i, s.x, s.base, s.z, s.rot);
      for (const s of now) if (!was.has(s)) setInst(s.mesh, s.i, s.x, s.base, s.z, s.rot, 0, 0, 0);
      this.shown[k] = now;
      let i = 0; for (const s of now) setInst(im, i++, s.x, s.base, s.z, s.rot);
      im.count = i; im.instanceMatrix.needsUpdate = true; im.visible = i > 0;
    }
  },
};
