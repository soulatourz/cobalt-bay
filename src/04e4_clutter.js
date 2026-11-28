// ============================================================
// V133: the clutter a real street has, from photo-scanned models (Poly Haven, CC0, and NVIDIA's SimReady pallet, CC BY
// 4.0, all packed by One-Shot Games). Placed the same every time, each a small arrangement rather than a lone object:
//  - outside the cafés, restaurants, bars, shops and the market: the morning's delivery waiting by the shop front
//    (cardboard boxes, one on another, plastic crates stacked);
//  - round the warehouses and yards (the Ironworks, the docks, Foundry Row): a pallet with a crate on it, a couple of
//    drums, an old tyre, a gas bottle; a pallet stack with cement bags; concrete barriers in a row along a wall.
// Up close (within 55 m) each is the model, solid to walk into; further off they're too small to matter and nothing's
// drawn. Without the files (the offline copy) there's no clutter.
// ============================================================
const CLUTTER_KINDS = {
  cbox: { file: 'models/cardboard_box_01.json', keep: /^cardboard_box_01$/ },
  crate: { file: 'models/plastic_crate_01.json', keep: /^plastic_crate_01$/ },
  barrel: { file: 'models/Barrel_01.json', keep: /^Barrel_01$/ },
  tyre: { file: 'models/old_tyre.json', keep: /^old_tyre$/ },
  propane: { file: 'models/propane_tank.json', keep: /^propane_tank$/ },
  barrier: { file: 'models/concrete_road_barrier.json', keep: /^concrete_road_barrier$/ },
  generator: { file: 'models/portable_generator.json', keep: /^portable_generator/ },
  wcrate: { file: 'models/wooden_crate_01.json', keep: /^wooden_crate_01/ },
  pallet: { file: 'models/pallet_a01.json', keep: /pallet_a01/ },
  cement: { file: 'models/cement_bag.json', keep: /^cement_bag$/ },
};
// (loaded with the street furniture: RealProp reads these too, and keeps the geometry)
Object.assign(REAL_PROPS, CLUTTER_KINDS);
const CLUTTER = { R: 55, CAP: 40 };
// the arrangements: each item [kind, along, out, stack (kinds under it), turn, tilt]
const CLUTTER_SETS = {
  delivery: [['cbox', 0, 0, [], 0.1, 0], ['cbox', 0.05, 0.02, ['cbox'], 0.5, 0], ['cbox', 0.62, 0.05, [], -0.2, 0]],
  crates: [['crate', 0, 0, [], 0, 0], ['crate', 0, 0, ['crate'], 0.04, 0], ['crate', 0.6, 0.02, [], 0.08, 0], ['cbox', 1.15, 0.05, [], 0.3, 0]],
  yard: [['pallet', 0, 0.2, [], 0, 0], ['wcrate', 0, 0.2, ['pallet'], 0.15, 0], ['barrel', 1.25, 0.05, [], 0.4, 0], ['barrel', 1.95, 0.1, [], 1.1, 0]],
  drums: [['barrel', 0, 0, [], 0, 0], ['barrel', 0.68, 0.06, [], 0.7, 0], ['tyre', 1.45, 0.35, [], 0.2, Math.PI / 2], ['propane', 2.1, 0.05, [], 0.4, 0]],
  pallets: [['pallet', 0, 0.2, [], 0, 0], ['pallet', 0.02, 0.2, ['pallet'], 0.06, 0], ['pallet', 0, 0.2, ['pallet', 'pallet'], -0.05, 0], ['cement', 1.3, 0.1, [], 0.2, 0], ['cement', 1.3, 0.12, ['cement'], 0.5, 0]],
  barriers: [['barrier', 0, 0.1, [], 0, 0], ['barrier', 2.2, 0.12, [], 0.03, 0], ['barrier', 4.4, 0.1, [], -0.02, 0]],
  site: [['generator', 0, 0.1, [], 0.3, 0], ['propane', 0.9, 0.05, [], 0, 0], ['cement', 1.6, 0.1, [], 0.4, 0], ['tyre', 2.3, 0.2, [], 0, 0]],
};
const Clutter = {
  items: [], near: {}, t: 0, placed: false,
  // the height of a kind (its model's), for stacking; a rough one until the models are in
  H: { cbox: 0.5, crate: 0.3, barrel: 0.88, tyre: 0.22, propane: 0.46, barrier: 0.81, generator: 0.6, wcrate: 0.6, pallet: 0.14, cement: 0.17 },
  // footprint of a set (along the wall, out from it), for its solid box and the clear check
  span(set) { let a = 0, o = 0; for (const it of CLUTTER_SETS[set]) { a = Math.max(a, it[1] + 0.7); o = Math.max(o, it[2] + 0.6); } return [a, o]; },
  place() {
    if (this.placed) return; this.placed = true;
    const R = mulberry32(20261128);
    const clear = (x0, z0, x1, z1) => {
      for (const o of Grid.query(x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2, [])) {
        if (o.isBox) { if (o.kind === 'bldg' || o.kind === 'over') continue; if (x1 > o.x0 && x0 < o.x1 && z1 > o.z0 && z0 < o.z1) return false; }
        else if (o.x !== undefined && o.x > x0 - (o.r || 0.4) && o.x < x1 + (o.r || 0.4) && o.z > z0 - (o.r || 0.4) && o.z < z1 + (o.r || 0.4)) return false;
      }
      for (const q of City.parking) if (q.x > x0 - 1.4 && q.x < x1 + 1.4 && q.z > z0 - 1.4 && q.z < z1 + 1.4) return false;
      for (const s of City.small) if (s.x > x0 - 0.6 && s.x < x1 + 0.6 && s.z > z0 - 0.6 && s.z < z1 + 0.6) return false;
      if (typeof onRoad === 'function' && (onRoad(x0, z0) || onRoad(x1, z1) || onRoad(x0, z1) || onRoad(x1, z0))) return false;
      return true;
    };
    // a set against a wall: (ax, az) where it starts, (tx, tz) along the wall, (nx, nz) out from it
    const put = (set, ax, az, tx, tz, nx, nz) => {
      const [sa, so] = this.span(set);
      const pts = [[ax, az], [ax + tx * sa, az + tz * sa], [ax + nx * so, az + nz * so], [ax + tx * sa + nx * so, az + tz * sa + nz * so]];
      const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), z0 = Math.min(...pts.map(p => p[1])), z1 = Math.max(...pts.map(p => p[1]));
      if (!clear(x0, z0, x1, z1)) return false;
      const rot = Math.atan2(nx, nz), g = groundBase(ax, az);
      for (const [kind, a, o, under, turn, tilt] of CLUTTER_SETS[set]) {
        const x = ax + tx * (a + 0.3) + nx * (o + 0.3), z = az + tz * (a + 0.3) + nz * (o + 0.3);
        this.items.push({ kind, x, z, g, under, rot: rot + turn + (R() - 0.5) * 0.25, tilt });
      }
      const box = { x0, x1, z0, z1, h: g + 1.0, kind: 'solid', isBox: true, clutter: true };
      City.boxes.push(box); Grid.add(box, x0, z0, x1, z1);
      return true;
    };
    // outside the food places, the shops and the market: the delivery
    let nShop = 0;
    for (const s of (typeof Shops !== 'undefined' ? Shops.list : [])) {
      if (!s.W || !/restaurant|cafe|bar|store|market|club/.test(s.kind || '') || R() > 0.16) continue;
      const W = s.W, u = s.ru0 + 0.15, P = (uu, oo) => [W.ax + W.tx * uu + W.nx * oo, W.az + W.tz * uu + W.nz * oo];
      const a = P(u, 0.12);
      if (put(R() < 0.5 ? 'delivery' : 'crates', a[0], a[1], W.tx, W.tz, W.nx, W.nz)) nShop++;
    }
    // round the warehouses and sheds
    let nYard = 0;
    for (const b of City.bldg) {
      if (b.mat !== 'ware' || R() > 0.6) continue;
      for (let tries = 0; tries < 2; tries++) {
        const side = Math.floor(R() * 4), set = pick4(R, ['yard', 'drums', 'pallets', 'barriers', 'site']);
        const w = side < 2 ? b.x1 - b.x0 : b.z1 - b.z0, f = 0.15 + R() * 0.55;
        let ax, az, tx, tz, nx, nz;
        if (side === 0) { ax = b.x0 + w * f; az = b.z0 - 0.05; tx = 1; tz = 0; nx = 0; nz = -1; }
        else if (side === 1) { ax = b.x0 + w * f; az = b.z1 + 0.05; tx = 1; tz = 0; nx = 0; nz = 1; }
        else if (side === 2) { ax = b.x0 - 0.05; az = b.z0 + w * f; tx = 0; tz = 1; nx = -1; nz = 0; }
        else { ax = b.x1 + 0.05; az = b.z0 + w * f; tx = 0; tz = 1; nx = 1; nz = 0; }
        if (put(set, ax, az, tx, tz, nx, nz)) { nYard++; break; }
      }
    }
    this.counts = { shop: nShop, yard: nYard, items: this.items.length };
  },
  initNear() {
    for (const k of Object.keys(CLUTTER_KINDS)) {
      let geo = RealProp.geo[k]; if (!geo) continue;
      // (the tyre: turned so its axle runs along x, then laying it down is a turn about its own z)
      if (k === 'tyre') { geo.computeBoundingBox(); const b = geo.boundingBox; if (b.max.z - b.min.z < b.max.x - b.min.x) geo = geo.clone().rotateY(Math.PI / 2); }
      geo.computeBoundingBox(); this.H[k] = geo.boundingBox.max.y - geo.boundingBox.min.y;
      for (const m of RealProp.mats[k]) { m.envMap = World.envMap; m.needsUpdate = true; }
      const im = new THREE.InstancedMesh(geo, RealProp.mats[k], CLUTTER.CAP);
      // (the plastic crate's open grid can't be simplified: it keeps its detail but leaves its shadow to the occlusion)
      im.count = 0; im.castShadow = k !== 'crate'; im.receiveShadow = true; im.frustumCulled = false;
      scene.add(im); this.near[k] = im;
    }
    // (stacked: each one's height off the ground from what's under it; a tyre lying flat is its width high)
    for (const it of this.items) it.y = it.g + it.under.reduce((s, k) => s + (k === 'tyre' ? 0.22 : this.H[k] || 0), 0) + (it.tilt ? (this.H.tyre || 0.65) / 2 - 0.02 : 0);
    // (a lying tyre's model stands on its tread: laid down it's as high as its width, its centre that high up)
    for (const it of this.items) if (it.kind === 'tyre' && it.tilt) it.y = it.g + 0.11;
  },
  update(dt) {
    if ((this.t -= dt) > 0 || !this.items.length) return; this.t = 0.3;
    const cx = camera.position.x, cz = camera.position.z, R2 = CLUTTER.R * CLUTTER.R, by = {};
    for (const it of this.items) {
      if (!this.near[it.kind]) continue;
      const d = (it.x - cx) ** 2 + (it.z - cz) ** 2; if (d > R2) continue;
      (by[it.kind] = by[it.kind] || []).push([d, it]);
    }
    for (const k in this.near) {
      const im = this.near[k], L = by[k] || [];
      if (L.length > CLUTTER.CAP) { L.sort((a, b) => a[0] - b[0]); L.length = CLUTTER.CAP; }
      let i = 0;
      for (const [, it] of L) setInst(im, i++, it.x, it.y === undefined ? it.g : it.y, it.z, it.rot, 1, 1, 1, 0, it.tilt || 0);   // (a lying tyre turns about its own length, onto its side)
      im.count = i; im.instanceMatrix.needsUpdate = true; im.visible = i > 0;   // (none near: not drawn at all, in any pass)
    }
  },
};
function pick4(R, a) { return a[Math.floor(R() * a.length)]; }
