// ============================================================
// Artist-made cars among the code-built ones (V99 the first, V108 five). Each is a published model, loaded from
// models/<name>.json beside the page (the .glb in base64); the body, paint, glass, cabin, lamps and wheels you see are
// the model's own, and under it the car is one of ours (a supercar, a saloon, a coupe...) fitted to the model's size:
// its length, track, wheelbase and wheels. Within 60 m it's the model; further off, the code-built stand-in, as cheap
// to draw as any other car. If a file can't be had (the offline copy), that car comes as its stand-in instead.
//   Solenne GT  "CarConcept", model and textures by Eric Chadwick, (c) 2024 Darmstadt Graphics Group, CC BY 4.0, after
//               a CC0 model by Unity Fan
//   Goblin V12  "Fictional supercar - V12 Goblin" by ollitei, CC BY 4.0
//   Gourami     "Gourami - Luxury Saloon" by Fishboe, CC BY 4.0
//   Coupeo      "Coupeox futuristic vehicle" by koleos3d, CC BY 4.0
//   Wedge 77    "1970s wedge concept car" by Daniel Zhabotinsky, CC BY 4.0
//   Dune Buggy  "Buggy 2" by Rzyas, CC BY 4.0
//   Toyama XR, Ridgeway   "Generic Toyama XR Sedan" and "Lowpoly Generic SUV" by mk2design, CC BY 4.0
//   Ace '11, Fairheaven LT '80, Kiri '86, LCT 3000 '95, Phoenix 455 '71, Shvan '92: the "Low poly model" cars of those
//               names by Daniel Zhabotinsky, CC BY 4.0 (prepared for a game by Sebastian Daniel Frenz's racing_game;
//               textures shrunk to 1024 px WebP and the number plates made plain here)
// (logos taken off, meshes simplified, geometry quantized and textures re-encoded by One-Shot Games; the wheels split
// so each turns on its own, and the glass made cheaper to draw, here)
// ============================================================
// (the LCT 3000 is a box truck and the Shvan a van, both on the vans' chassis)
// (Daniel Zhabotinsky's cars share one way of being built: whole wheels in the tyre material, calipers apart, and
// the same lamp materials)
const ZHAB = { wheelNode: /Wheel(Stock|Hubcaps)?_(FL|FR|RL|RR)/, steerOnly: /CaliperStock/, paint: { paint: 1 }, head: ['light_head'], brake: ['light_brake'], sig: ['light_indicator_left', 'light_indicator_right'] };
const REAL_CARS = {
  solenne: { file: 'models/car-concept.json', base: 'super', name: 'Solenne GT', wheelNode: /^Wheel(Front|Rear)[LR](Spin)?$/, steerOnly: /BrakePad/i,
    paint: { 'Paint 1 Carmine': 1, 'Paint 2 Carmine': 0.5 }, paintStrip: true, head: ['Headlight'], brake: ['Brakelight'], sig: ['Signallight'], glass: /^Glass$/,
    doors: { L: 'BodyDoorLColor1', R: 'BodyDoorRColor1' }, colors: ['#8e0f1c', '#1c2c4a', '#e9e7e1', '#15161a', '#5a5f66', '#0f4a3a', '#b08a3a'] },
  goblin: { file: 'models/v12-goblin.json', base: 'hyper', name: 'Goblin V12', wheelNode: /^car_wheel_/, steerOnly: /^car_brake_/, glass: /car_glass/, flip: true },
  gourami: { file: 'models/gourami-saloon.json', base: 'ssedan', name: 'Gourami', wheelMat: /^(Tire|SilverWheel|BlackWheel|BrakeDisc)$/, steerOnly: /^Caliper$/,
    paint: { Paint: 1 }, head: ['material'], brake: ['RearLED'], sig: ['IndicatorLED'], glass: /^Glass$/, colors: ['#15161a', '#e9e9e6', '#43474d', '#1d2c4a', '#6b1a1d', '#c0c4c9', '#2f4a3a'] },
  coupeo: { file: 'models/coupeox.json', base: 'coupe', name: 'Coupeo', wheelMat: /^(tiretread|rimstar)$/, paint: { carbody: 1 },
    head: ['hlight', 'frlights'], brake: ['redlights'], sig: ['orangelamps'], glass: /^glass$/, colors: ['#e9e9e6', '#121315', '#2d5c7a', '#8c1c1f', '#a7abb0', '#e8b21e'] },
  wedge: { file: 'models/wedge-concept-car.json', base: 'sports', name: 'Wedge 77', wheelMat: /^ZEROPR_(rim|tire)$/,
    head: ['ZEROPR_headlights_ucb'], brake: ['ZEROPR_brake_lights'], glass: /ZEROPR_glass/ },
  buggy: { file: 'models/offroad-buggy.json', base: 'sports', name: 'Dune Buggy', wheelNode: /^1_BAN/, steerOnly: /^10_REM/ },
  // (V111) everyday cars, loaded after the start (until they're in, their slots in traffic are filled by the code-built
  // car each stands in for): Daniel Zhabotinsky's invented cars, and mk2design's generic saloon and SUV
  toyama: { file: 'models/toyama_xr.json', base: 'sedan', name: 'Toyama XR', lazy: true, wheelNode: /^Wheel_(FL|FR|RL|RR)_/, steerOnly: /^Caliper_/,
    paint: { paint: 1 }, head: ['light_head'], brake: ['light_brake'], sig: ['light_indicator_left', 'light_indicator_right'] },
  ridgeway: { file: 'models/generic_suv.json', base: 'suv', name: 'Ridgeway', lazy: true, wheelNode: /^Wheel_(FL|FR|RL|RR)_/,
    head: ['light_head'], brake: ['light_brake'], glass: /^Glass$/ },
  ace: { file: 'models/ace_11.json', base: 'compact', name: "Ace '11", lazy: true, ...ZHAB },
  fairheaven: { file: 'models/fairheaven_lt80.json', base: 'sedan', name: "Fairheaven LT '80", lazy: true, ...ZHAB },
  // (V118) the patrol cruiser: the Toyama XR in black and white (the ends black, the doors and roof white, POLICE on
  // the doors), its light bar on the roof (a police car like the old one: the bar, the siren, the radio)
  copcar: { file: 'models/toyama_xr.json', base: 'police', name: 'Cruiser', lazy: true, police: true, colors: ['#f3f3ef'], rimCol: '#4d5054', wheelNode: /^Wheel_(FL|FR|RL|RR)_/, steerOnly: /^Caliper_/,
    paint: { paint: 1 }, head: ['light_head'], brake: ['light_brake'], sig: ['light_indicator_left', 'light_indicator_right'] },
  // (V120) and the patrol SUV: the Ridgeway in the same black and white
  copsuv: { file: 'models/generic_suv.json', base: 'psuv', name: 'Patrol Utility', lazy: true, police: true, colors: ['#f3f3ef'], wheelNode: /^Wheel_(FL|FR|RL|RR)_/,
    paint: { paint_tinted: 1 }, head: ['light_head'], brake: ['light_brake'], glass: /^Glass$/ },
  // (V122) the K-9 unit: the Ridgeway in black and white, K-9 UNIT on the doors
  copk9: { file: 'models/generic_suv.json', base: 'k9', name: 'K-9 Unit', lazy: true, police: true, text: 'K-9 UNIT', colors: ['#f3f3ef'], wheelNode: /^Wheel_(FL|FR|RL|RR)_/,
    paint: { paint_tinted: 1 }, head: ['light_head'], brake: ['light_brake'], glass: /^Glass$/ },
  // (V121) the interceptor (the fast one that joins a chase at three stars): the Gourami in black and white
  copfast: { file: 'models/gourami-saloon.json', base: 'interceptor', name: 'Interceptor', lazy: true, police: true, colors: ['#f3f3ef'], wheelMat: /^(Tire|SilverWheel|BlackWheel|BrakeDisc)$/, steerOnly: /^Caliper$/,
    paint: { Paint: 1 }, head: ['material'], brake: ['RearLED'], sig: ['IndicatorLED'], glass: /^Glass$/ },
  // (V117) the city's cabs: the Fairheaven in cab yellow with a lit TAXI sign on the roof (a taxi: fares and all)
  cab: { file: 'models/fairheaven_lt80.json', base: 'taxi', name: 'Cab', lazy: true, sign: true, colors: ['#f2c12e'], ...ZHAB },
  kiri: { file: 'models/kiri_86.json', base: 'sports', name: "Kiri '86", lazy: true, ...ZHAB },
  lct: { file: 'models/lct_3000.json', base: 'van', name: "LCT 3000 '95", lazy: true, ...ZHAB },
  phoenix: { file: 'models/phoenix_455.json', base: 'muscle', name: "Phoenix 455 '71", lazy: true, ...ZHAB },
  shvan: { file: 'models/shvan_92.json', base: 'van', name: "Shvan '92", lazy: true, ...ZHAB },
};
// garage work that doesn't change how a car looks (a respray the model takes itself)
const REAL_PLAIN = new Set(['paint', 'engine', 'brakes', 'armor', 'trans', 'susp', 'smoke', 'plateText', 'turbo', 'nitro']);
for (const [k, M] of Object.entries(REAL_CARS)) VTYPES[k] = Object.assign({}, VTYPES[M.base], { name: M.name, key: k, real: M.file, standIn: M.base }, M.colors ? { colors: M.colors } : {});

// a model's pictures decoded straight from its own bytes (createImageBitmap on the data): the loader's usual way goes
// through a blob: address, which a page served with a strict content policy may not be allowed to fetch
class GltfBitmapTextures {
  constructor(parser) { this.parser = parser; this.name = 'cb_bitmap_textures'; }
  loadTexture(i) {
    const p = this.parser, json = p.json, td = json.textures[i];
    const src = td.source !== undefined ? td.source : null; if (src === null) return null;
    const im = json.images[src]; if (im.bufferView === undefined || typeof createImageBitmap === 'undefined') return null;
    const WR = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };
    const smp = td.sampler !== undefined ? json.samplers[td.sampler] : {};
    return p.getDependency('bufferView', im.bufferView)
      .then(buf => createImageBitmap(new Blob([buf], { type: im.mimeType }), { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .then(bmp => {
        const t = new THREE.Texture(bmp); t.flipY = false; t.name = td.name || im.name || '';
        t.wrapS = WR[smp.wrapS] || THREE.RepeatWrapping; t.wrapT = WR[smp.wrapT] || THREE.RepeatWrapping;
        t.anisotropy = 4; t.needsUpdate = true; return t;
      });
  }
}

const RealCar = {
  tpls: {}, ok: {}, done: false, near: 60, MAX: 6, top: new Set(),
  get ready() { return !!this.ok.solenne; },
  get failed() { return this.done && !this.ok.solenne; },
  has(k) { return !!this.ok[k]; },
  // the stand-in's numbers recomputed for a new size (as 05c_carphysics.js does at start)
  fitType(t) {
    t.wbase = t.L - t.ohF - t.ohR; t.b = t.fw * t.wbase; t.a = t.wbase - t.b;
    t.I = t.mass * (t.L * t.L + t.Wd * t.Wd) / 12; t.mo = (t.L / 2 - t.ohR) - t.b; t.top = estimateTop(t);
  },
  // fetched once, all at once (started while the rest of the city loads); wait() is how long the start can hold for them
  load() {
    if (this.p) return this.p;
    const core = Object.keys(REAL_CARS).filter(k => !REAL_CARS[k].lazy), lazy = Object.keys(REAL_CARS).filter(k => REAL_CARS[k].lazy);
    this.p = Promise.all(core.map(k => this._load(k))).then(() => { this.done = true; });
    // (the everyday ones after: the start doesn't wait for them)
    this.pl = this.p.then(() => Promise.all(lazy.map(k => this._load(k)))).then(() => { this.lazyDone = true; });
    return this.p;
  },
  wait(ms) { return Promise.race([this.load(), new Promise(r => setTimeout(r, ms))]); },
  async _load(k) {
    if (typeof GLTFLoader === 'undefined') return;
    try {
      const r = await fetch(REAL_CARS[k].file); if (!r.ok) throw new Error('HTTP ' + r.status);
      // (the .glb inside JSON, in base64: what can be served beside the page)
      const j = await r.json(), bin = atob(j.glb), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      const loader = new GLTFLoader(); loader.register(parser => new GltfBitmapTextures(parser));
      const gltf = await new Promise((res, rej) => loader.parse(buf.buffer, '', res, rej));
      this.prepare(k, gltf.scene);
      this.ok[k] = true;
      if (k === 'solenne' && typeof Homes !== 'undefined' && Homes.gift99) Homes.gift99();
    } catch (e) { console.warn('[realcar] ' + k + ' not loaded:', e && e.message); }
  },
  // a model's own geometry, as plain floats (its positions may be packed as small integers), in another frame
  floatGeo(g, m) {
    const out = new THREE.BufferGeometry(), src = g.index ? g.toNonIndexed() : g;
    for (const [name, a] of Object.entries(src.attributes)) {
      const n = a.count, s = a.itemSize, arr = new Float32Array(n * s);
      for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) arr[i * s + c] = a.getComponent ? a.getComponent(i, c) : [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)][c];
      out.setAttribute(name, new THREE.BufferAttribute(arr, s));
    }
    if (m) out.applyMatrix4(m);
    return out;
  },
  prepare(key, root) {
    const M = REAL_CARS[key], t = VTYPES[key];
    const tpl = new THREE.Group(), G = new THREE.Group(); G.add(root); tpl.add(G); tpl.updateMatrixWorld(true);
    const matName = (o) => (o.material && o.material.name) || '';
    const under = (o, re) => { for (let q = o; q && q !== tpl; q = q.parent) if (re.test(q.name || '')) return true; return false; };
    const isWheel = (o) => o.isMesh && ((M.wheelNode && under(o, M.wheelNode)) || (M.wheelMat && M.wheelMat.test(matName(o))));
    const isTire = (o) => /tire|tyre|tread/i.test(matName(o) + ' ' + o.name);
    // (precise: from the vertices themselves; a turned part's own bounding box, turned again, comes out too big)
    const boxOf = (f) => { const b = new THREE.Box3(); tpl.updateMatrixWorld(true); tpl.traverse(o => { if (o.isMesh && f(o)) b.expandByObject(o, true); }); return b; };
    const centZ = (names) => { const b = boxOf(o => names.includes(matName(o))); return b.isEmpty() ? null : b.getCenter(new THREE.Vector3()).z; };
    // which way it lies and faces: its length along z, the headlamps ahead of the tail lamps
    let box = boxOf(() => true), sz = box.getSize(new THREE.Vector3());
    if (sz.x > sz.z * 1.15) { G.rotation.y = Math.PI / 2; box = boxOf(() => true); sz = box.getSize(new THREE.Vector3()); }
    const hz = M.head ? centZ(M.head) : null, bz = M.brake ? centZ(M.brake) : null;
    if ((hz !== null && bz !== null && hz < bz) || M.flip) { G.rotation.y += Math.PI; box = boxOf(() => true); sz = box.getSize(new THREE.Vector3()); }
    // (a model made at the wrong scale is brought to a car's length)
    const k = sz.z > 3.4 && sz.z < 6.2 ? 1 : (M.len || 4.6) / sz.z;
    G.scale.setScalar(k);
    box = boxOf(() => true);
    let tb = boxOf(o => isWheel(o) && isTire(o)); if (tb.isEmpty()) tb = boxOf(isWheel);
    const ctr = box.getCenter(new THREE.Vector3()), ground = tb.isEmpty() ? box.min.y : tb.min.y;
    // centred on its length and width, wheels on the ground
    G.position.set(-ctr.x, -ground, -ctr.z); tpl.updateMatrixWorld(true);
    box = boxOf(() => true);
    // the wheels: every wheel part (tyre, rim, disc), however the model groups them, cut by corner and hung on a
    // steering pivot at that wheel's middle, with a spinning group inside it (a caliper only steers)
    const parts = [];
    tpl.traverse(o => { if (isWheel(o) || (M.steerOnly && o.isMesh && under(o, M.steerOnly)) || (M.steerOnly && o.isMesh && M.steerOnly.test(matName(o)))) parts.push(o); });
    const Q = ['RearR', 'RearL', 'FrontR', 'FrontL'];     // index: (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)
    const cut = [[], [], [], []];
    for (const o of parts) {
      const g = this.floatGeo(o.geometry, o.matrixWorld), pos = g.attributes.position, n = pos.count;
      const steer = !!M.steerOnly && (under(o, M.steerOnly) || M.steerOnly.test(matName(o)));
      const keep = [[], [], [], []];
      for (let i = 0; i < n; i += 3) {
        const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
        keep[(cx > 0 ? 1 : 0) + (cz > 0 ? 2 : 0)].push(i);
      }
      keep.forEach((idx, q) => {
        if (!idx.length) return;
        const pg = new THREE.BufferGeometry();
        for (const [name, a] of Object.entries(g.attributes)) {
          const s = a.itemSize, arr = new Float32Array(idx.length * 3 * s);
          idx.forEach((i, j) => { for (let v = 0; v < 3; v++) for (let c = 0; c < s; c++) arr[(j * 3 + v) * s + c] = a.array[(i + v) * s + c]; });
          pg.setAttribute(name, new THREE.BufferAttribute(arr, s));
        }
        cut[q].push({ geo: pg, mat: o.material, steer, tire: isTire(o) });
      });
      o.parent.remove(o);
    }
    const ctrs = [];
    cut.forEach((list, q) => {
      if (!list.length) return;
      const b = new THREE.Box3(); for (const c of list) if (c.tire) { c.geo.computeBoundingBox(); b.union(c.geo.boundingBox); }
      if (b.isEmpty()) for (const c of list) { c.geo.computeBoundingBox(); b.union(c.geo.boundingBox); }
      const wc = b.getCenter(new THREE.Vector3()), wsz = b.getSize(new THREE.Vector3());
      ctrs[q] = { c: wc, r: wsz.y / 2, w: wsz.x };
      const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.name = 'wheel' + Q[q]; spin.name = 'spin' + Q[q];
      pivot.position.copy(wc); pivot.add(spin); tpl.add(pivot);
      for (const c of list) { c.geo.translate(-wc.x, -wc.y, -wc.z); c.geo.computeVertexNormals && !c.geo.attributes.normal && c.geo.computeVertexNormals(); (c.steer ? pivot : spin).add(new THREE.Mesh(c.geo, c.mat)); }
    });
    // the car's numbers from the model: length, track, wheelbase, wheels
    const fl = ctrs[3] || ctrs[2], rl = ctrs[1] || ctrs[0];
    if (fl && rl) {
      t.L = +(box.max.z - box.min.z).toFixed(3); t.wr = +fl.r.toFixed(3); t.tireW = +clamp(fl.w, 0.18, 0.36).toFixed(3);
      t.Wd = +(2 * (Math.abs(fl.c.x) + t.tireW / 2 + 0.035)).toFixed(3);
      t.ohF = +(box.max.z - fl.c.z).toFixed(3); t.ohR = +(rl.c.z - box.min.z).toFixed(3);
      this.fitType(t);
    }
    // (the stand-in rebuilt to the model's size)
    delete CarModels[key]; delete CarModels[key + '@far']; buildCarModel(key); if (Save.d.settings.quality === 'high') buildCarModel(key, true);
    // materials: the city's reflections on them; window glass that's see-through without the costly transmission
    // pass; lamps that can be switched on; shadow from the stand-in's hull (the model only receives)
    const seen = new Set(), lamp = (nm) => (M.head || []).includes(nm) ? 'head' : (M.brake || []).includes(nm) ? 'brake' : (M.sig || []).includes(nm) ? 'sig' : null;
    const LAMP = { head: [1, 0.96, 0.88], brake: [1, 0.08, 0.04], sig: [1, 0.55, 0.1] };
    tpl.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = false; o.receiveShadow = true;
      let m = o.material;
      if ((M.glass && M.glass.test(m.name || '')) || m.transmission > 0) {
        if (!this.glass) this.glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0f14, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.38, envMap: World.envMap, envMapIntensity: 1.1, depthWrite: false, side: THREE.DoubleSide });
        o.material = m = this.glass; o.renderOrder = 2;
      }
      if (seen.has(m)) return; seen.add(m);
      // (plain steel wheels where the spec asks: the cruiser's, not the saloon's gold alloys)
      if (M.rimCol && /^rim$/i.test(m.name || '')) { m.map = null; m.color.set(M.rimCol); m.metalness = Math.min(m.metalness, 0.5); m.roughness = Math.max(m.roughness, 0.45); }
      m.envMap = World.envMap; m.envMapIntensity = M.paint && M.paint[m.name] !== undefined ? 1.0 : 0.7;
      if (M.paintStrip && M.paint && M.paint[m.name] !== undefined && m.map) { m.map = null; m.userData.unmapped = true; }
      const lk = lamp(m.name || '');
      if (lk && m.emissive) {
        if (m.emissive.r + m.emissive.g + m.emissive.b < 0.05) { m.emissive.setRGB(...LAMP[lk]); m.userData.e0 = 2.5; } else m.userData.e0 = Math.max(1, m.emissiveIntensity || 1);
        m.userData.lamp = lk;
      }
      m.needsUpdate = true;
    });
    // a police car: where its white middle runs (from behind the front wheel arch to ahead of the rear one), where
    // POLICE goes on the doors, how far out its sides are; and each paint part's points in the car's own frame, for
    // the paint to work out its two tones and the lettering from (04: crisp edges, whatever the model's triangles)
    if (M.police && fl && rl) {
      tpl.updateMatrixWorld(true);
      const v3 = new THREE.Vector3(), bb = boxOf(() => true);
      tpl.traverse(o => {
        if (!o.isMesh || !(M.paint && M.paint[matName(o)] !== undefined)) return;
        const p = o.geometry.attributes.position, a = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); a[i * 3] = v3.x; a[i * 3 + 1] = v3.y; a[i * 3 + 2] = v3.z; }
        o.geometry.setAttribute('aPm', new THREE.BufferAttribute(a, 3));
      });
      const zr = rl.c.z + rl.r * 1.08, zf = fl.c.z - fl.r * 1.08, top = bb.max.y, sill = fl.c.y + 0.02, belt = sill + (top - sill) * 0.42;
      const zc = (zr + zf) / 2, half = (zf - zr) * 0.36, yc = (sill + 0.08 + belt) / 2;
      tpl.userData.police = { pz: new THREE.Vector2(zr, zf), pl: new THREE.Vector4(zc - half, zc + half, yc - half / 6.2, yc + half / 6.2), side: bb.max.x * 0.82 };
    }
    // a cab's roof sign (and a police car's light bar): over the middle of the roof (the top of the model, where most
    // of it is that high)
    if (M.sign || M.police) {
      tpl.updateMatrixWorld(true);
      let top = -1e9; const pts = [], v3 = new THREE.Vector3();
      tpl.traverse(o => { if (!o.isMesh || isWheel(o) || o.material === this.glass) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v3.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (Math.abs(v3.x) < 0.5) { pts.push(v3.y, v3.z); if (v3.y > top) top = v3.y; } } });
      let zs = 0, n = 0; for (let i = 0; i < pts.length; i += 2) if (pts[i] > top - 0.04) { zs += pts[i + 1]; n++; }
      tpl.userData.roof = [top, n ? zs / n : 0];
      if (M.sign) {
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.21, 0.3), this.signMat());
        sign.name = 'taxiSign'; sign.position.set(0, top + 0.1, n ? zs / n : 0); sign.castShadow = false; sign.receiveShadow = true;
        tpl.add(sign);
      }
    }
    this.tpls[key] = tpl;
    console.log('[realcar] ' + key + ' ready', JSON.stringify({ L: t.L, Wd: t.Wd, wr: t.wr, ohF: t.ohF, ohR: t.ohR, tireW: t.tireW, scale: +k.toFixed(3), turned: +G.rotation.y.toFixed(2), wheels: ctrs.filter(Boolean).length }));
  },
  // a police car's paint: black at the ends, white in the middle, POLICE in black along each side's doors (read
  // front to back on the right side, back to front on the left, as you'd read it standing beside the car)
  policePaint(m, P, text = 'POLICE') {
    const T = this._polTex || (this._polTex = {});
    if (!T[text]) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 84;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = 'bold 76px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      // (as wide as the panel allows: a longer word squeezed a little)
      const sx = Math.min(1.25, 470 / g.measureText(text).width);
      g.save(); g.scale(sx, 1); g.fillText(text, 256 / sx, 46); g.restore();
      T[text] = new THREE.CanvasTexture(c); T[text].anisotropy = 4;
    }
    const U = { uPz: { value: P.pz }, uPl: { value: P.pl }, uPs: { value: P.side }, tPol: { value: T[text] } };
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPm; varying vec3 vPm;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = aPm;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm; uniform vec2 uPz; uniform vec4 uPl; uniform float uPs; uniform sampler2D tPol;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float mid = step(uPz.x, vPm.z) * step(vPm.z, uPz.y);
          vec3 tone = mix(vec3(0.018, 0.019, 0.022), vec3(0.9, 0.9, 0.88), mid);
          if (abs(vPm.x) > uPs) {
            float u = (vPm.z - uPl.x) / (uPl.y - uPl.x); if (vPm.x > 0.0) u = 1.0 - u;
            float w = (vPm.y - uPl.z) / (uPl.w - uPl.z);
            if (u > 0.0 && u < 1.0 && w > 0.0 && w < 1.0) tone = mix(tone, vec3(0.018, 0.019, 0.022), texture2D(tPol, vec2(u, w)).r * mid);
          }
          diffuseColor.rgb = tone;
        }`);
    };
    m.customProgramCacheKey = () => 'police-paint-1';
    m.needsUpdate = true;
  },
  // the TAXI sign: dark letters on a warm white panel that glows (brighter when the cab is free)
  signMat() {
    if (!this._signTex) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 72;
      const g = c.getContext('2d'); g.fillStyle = '#fff1c4'; g.fillRect(0, 0, 256, 72);
      g.fillStyle = '#16140f'; g.font = 'bold 54px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', 128, 39);
      this._signTex = new THREE.CanvasTexture(c); this._signTex.colorSpace = THREE.SRGBColorSpace; this._signTex.anisotropy = 4;
    }
    return new THREE.MeshStandardMaterial({ map: this._signTex, emissive: 0xffe2a0, emissiveMap: this._signTex, emissiveIntensity: 0.6, roughness: 0.45, metalness: 0 });
  },
  // the car's own copy: its paint and lamps its own (so one can brake or be painted blue without the rest)
  attach(v) {
    const M = REAL_CARS[v.type], tpl = this.tpls[v.type]; if (!M || !tpl) return;
    const g = tpl.clone(true), mats = {};
    const own = (m) => { if (!mats[m.uuid]) { mats[m.uuid] = m.clone(); mats[m.uuid].userData = Object.assign({}, m.userData); } return mats[m.uuid]; };
    const R = { g, paint: [], head: [], brake: [], sig: [], on: false, key: '' };
    g.traverse(o => {
      if (!o.isMesh) return;
      const m0 = o.material, nm = m0.name || '';
      if (M.paint && M.paint[nm] !== undefined) { o.material = own(m0); R.paint.push([o.material, M.paint[nm]]); }
      else if (m0.userData.lamp) { o.material = own(m0); R[m0.userData.lamp].push(o.material); }
      if (o.name === 'taxiSign') { o.material = own(m0); R.sign = o.material; }
    });
    R.paint = [...new Map(R.paint.map(p => [p[0].uuid, p])).values()];
    if (M.police && tpl.userData.police) for (const [m] of R.paint) this.policePaint(m, tpl.userData.police, M.text);
    // (the light bar the stand-in put on: on the model's roof while the model shows; the push-bar lamps, which the
    // model has no bar for, only on the stand-in)
    if (tpl.userData.roof && v.barGroups) R.bars = v.barGroups.map(([grp, b]) => ({ grp, b, home: grp.position.clone() }));
    for (const a of ['head', 'brake', 'sig']) R[a] = [...new Set(R[a])];
    R.w = {}; for (const k of ['FrontL', 'FrontR', 'RearL', 'RearR']) { const p = g.getObjectByName('wheel' + k); if (p) R.w[k] = [p, g.getObjectByName('spin' + k)]; }
    // the driver's door (where the model has one that opens): the side the stand-in's door is on (x is to the left)
    if (M.doors) { const left = (v.model.door ? v.model.door.x : 1) > 0; R.door = g.getObjectByName(left ? M.doors.L : M.doors.R); }
    v.real = R;
    this.paint(v);
    g.visible = false;
    v.body.add(g);
    this.sync(v, true);
    this.lights(v, true);
    this.rankAt = 0;   // (ranked again next frame, now it's one of the cars)
  },
  paint(v) {
    const R = v.real; if (!R) return;
    const col = new THREE.Color(v.color);
    for (const [m, k] of R.paint) { if (m.map && !m.userData.unmapped) continue; m.color.copy(col).multiplyScalar(k); m.needsUpdate = true; }
  },
  // every frame (from the main loop): a couple of times a second, which of them are the nearest six, and each one
  // switched to match (a parked car asleep doesn't run its own update, so it's done for them all from here)
  tick() {
    const now = performance.now();
    if (this.rankAt && now - this.rankAt < 400) return;
    this.rankAt = now; const cx = camera.position.x, cz = camera.position.z, lim = (this.near + 6) ** 2;
    const all = Vehicles.list.filter(o => o.real);
    const L = all.map(o => [(o.x - cx) ** 2 + (o.z - cz) ** 2, o]).filter(a => a[0] < lim).sort((a, b) => a[0] - b[0]);
    this.top = new Set(L.slice(0, this.MAX).map(a => a[1]));
    for (const o of all) this.sync(o);
  },
  // garage work that changes the look (kits, wheels, lights, neon, plates, tint, wraps) is built for the code-built
  // car, so a car wearing any of it stays that car; a respray and engine, brake or armour work keep the model
  styled(v) {
    const m = v.mods; if (!m) return false;
    for (const k in m) {
      const x = m[k];
      if (REAL_PLAIN.has(k) || x === undefined || x === null || x === false || x === 0 || x === '' || x === 'stock' || x === 'std' || x === 'none') continue;
      return true;
    }
    return false;
  },
  // near: the model; far: the stand-in (and its wheels)
  sync(v, force) {
    const R = v.real; if (!R) return;
    // (at most the nearest six drawn as models at once: each is a hundred-odd draws, and a street full of them would
    // cost more than the rest of the street; the ranking is redone a couple of times a second)
    // (badly smashed, it's the dented code-built car again, so a crash shows: the models don't crumple. Repaired,
    // the model comes back)
    R.wrecked = v.health < 550 || v.dead || this.styled(v);
    const d2c = (v.x - camera.position.x) ** 2 + (v.z - camera.position.z) ** 2;
    const on = !R.wrecked && (v.isPlayer || v.doorT > 0 || (this.top.has(v) && d2c < (R.on ? this.near + 6 : this.near) ** 2));
    if (on !== R.on || force) {
      R.on = on; R.g.visible = on;
      if (R.bars) { const [top, rz] = this.tpls[v.type].userData.roof; for (const B of R.bars) { if (B.b.kind === 'roof') { if (on) B.grp.position.set(0, top + 0.012, rz); else B.grp.position.copy(B.home); } else B.grp.visible = !on; } }
      v.paintMesh.visible = v.trimMesh.visible = v.litMesh.visible = !on;
      v.glassMesh.visible = !on && !v.glassOut;
      if (v.decalMesh) v.decalMesh.visible = !on;
      if (on) Vehicles.hideWheels(v);
    }
    if (!on) return;
    if (R.col !== v.color) { R.col = v.color; this.paint(v); }
    if (v.dead && !R.burnt) { R.burnt = true; for (const [m] of R.paint) { m.color.setRGB(0.05, 0.045, 0.04); m.roughness = 0.9; m.clearcoat = 0; } }
    // the driver's door swings as the stand-in's would
    if (R.door) R.door.rotation.z = v.doorGroup ? v.doorGroup.rotation.y : 0;
  },
  wheels(v) {
    const R = v.real, T = v.t;
    for (const k in R.w) {
      const [pivot, spin] = R.w[k]; if (!pivot || !spin) continue;
      // (the pivots are in the car's own frame: steer about up, spin about the axle)
      pivot.rotation.y = k.startsWith('Front') ? v.delta : 0;
      spin.rotation.x = v.wheelSpin;
    }
    Vehicles.hideWheels(v);
  },
  lights(v, force) {
    const R = v.real; if (!R) return;
    const L = v.lightState, blink = L.ind !== 0;
    const key = L.head + '|' + L.drl + '|' + L.brake + '|' + (blink ? 1 : 0) + '|' + (L.sign || 0);
    if (!force && key === R.key) return; R.key = key;
    const hk = L.head === 2 ? 1 : L.head === 1 ? 0.45 : L.drl ? 0.12 : 0;
    const bk = L.brake === 2 ? 1 : L.brake === 1 ? 0.35 : 0;
    for (const m of R.head) m.emissiveIntensity = (m.userData.e0 || 1) * hk;
    for (const m of R.brake) m.emissiveIntensity = (m.userData.e0 || 1) * bk;
    for (const m of R.sig) m.emissiveIntensity = (m.userData.e0 || 1) * (blink ? 1 : 0);
    if (R.sign) R.sign.emissiveIntensity = [0.35, 0.7, 1.5][L.sign || 0];
  },
};
