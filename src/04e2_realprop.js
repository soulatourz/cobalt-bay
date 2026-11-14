// ============================================================
// V109: street furniture from real, photo-scanned models: the fire hydrants and the trash cans on the sidewalks.
// Both are Poly Haven models (CC0, public domain): "Fire Hydrant" by Gonçalo Felício and "Metal Trash Can" from
// polyhaven.com, packed by One-Shot Games. Each file holds a clean and an aged copy side by side: the clean one is
// taken (the hydrant without its chain, to keep it light), stood on its base at the middle. A model is a few thousand
// triangles and the city has some 1,500 of these, so only the ones within 45 m of you are drawn as the model (up to 48
// of each), the code-built one hidden under it; past that the code-built one (a dozen pixels tall by then) stays.
// Without the files (the offline copy), the code-built ones stay everywhere.
// ============================================================
const REAL_PROPS = {
  hydrant: { file: 'models/fire_hydrant.json', keep: /^fire_hydrant(_cap_0[123])?$/ },
  bin: { file: 'models/metal_trash_can.json', keep: /^metal_trash_can(_handle_left|_handle_right)?$/ },
};
const RealProp = {
  geo: {}, mats: {},
  load() { return this.p || (this.p = Promise.all(Object.keys(REAL_PROPS).map(k => this._load(k)))); },
  wait(ms) { return Promise.race([this.load(), new Promise(r => setTimeout(r, ms))]); },
  async _load(k) {
    if (typeof GLTFLoader === 'undefined') return;
    try {
      const D = REAL_PROPS[k], r = await fetch(D.file); if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json(), bin = atob(j.glb), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      const loader = new GLTFLoader(); loader.register(parser => new GltfBitmapTextures(parser));
      const gltf = await new Promise((res, rej) => loader.parse(buf.buffer, '', res, rej));
      const root = gltf.scene; root.updateMatrixWorld(true);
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
  // close up: an instanced copy of each model, filled every quarter second with the nearest standing ones
  CAP: 48, R: 45, near: {}, shown: {}, t: 0,
  initNear() {
    for (const k of Object.keys(REAL_PROPS)) {
      if (!this.geo[k] || !Inst.small || !Inst.small[k]) continue;
      for (const m of this.mats[k]) { m.envMap = World.envMap; m.needsUpdate = true; }
      const im = new THREE.InstancedMesh(this.geo[k], this.mats[k], this.CAP);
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
      want.sort((a, b) => a[0] - b[0]); if (want.length > this.CAP) want.length = this.CAP;
      const now = new Set(want.map(w => w[1])), was = this.shown[k];
      // the code-built one hidden under each model shown; back again when it isn't (unless it's been knocked flying)
      for (const s of was) if (!now.has(s) && s.alive !== false) setInst(s.mesh, s.i, s.x, s.base, s.z, s.rot);
      for (const s of now) if (!was.has(s)) setInst(s.mesh, s.i, s.x, s.base, s.z, s.rot, 0, 0, 0);
      this.shown[k] = now;
      let i = 0; for (const s of now) setInst(im, i++, s.x, s.base, s.z, s.rot);
      im.count = i; im.instanceMatrix.needsUpdate = true;
    }
  },
};
