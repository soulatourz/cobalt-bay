// ============================================================
// V99 (a trial): a real, artist-made car among the code-built ones. The Solenne GT is a published concept-car
// model (CarConcept: model and textures by Eric Chadwick, (c) 2024 Darmstadt Graphics Group, CC BY 4.0, after a
// public-domain model by Unity Fan; its logos taken off), loaded from models/solenne.json beside the page (the .glb in base64). The body,
// paint, glass, cabin, lamps and wheels you see are the model's own; under it the car is a supercar fitted to the
// model's size (its length, track, wheelbase and wheels). Within 60 m it's the model; further off, the code-built
// stand-in, as cheap to draw as any other car. If the file can't be had (the offline copy), the car never turns up.
// ============================================================
VTYPES.solenne = Object.assign({}, VTYPES.super, { name: 'Solenne GT', key: 'solenne', real: 'models/solenne.json', colors: ['#8e0f1c', '#1c2c4a', '#e9e7e1', '#15161a', '#5a5f66', '#0f4a3a', '#b08a3a'] });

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
  ready: false, tpl: null, failed: false, near: 60,
  // the stand-in's numbers recomputed for a new size (as 05c_carphysics.js does at start)
  fitType(t) {
    t.wbase = t.L - t.ohF - t.ohR; t.b = t.fw * t.wbase; t.a = t.wbase - t.b;
    t.I = t.mass * (t.L * t.L + t.Wd * t.Wd) / 12; t.mo = (t.L / 2 - t.ohR) - t.b; t.top = estimateTop(t);
  },
  // fetched once (started while the rest of the city loads); wait() is how long the start can afford to hold for it
  load() { return this.p || (this.p = this._load()); },
  wait(ms) { return Promise.race([this.load(), new Promise(r => setTimeout(r, ms))]); },
  async _load() {
    if (this.ready || this.failed || typeof GLTFLoader === 'undefined') return;
    try {
      const r = await fetch(VTYPES.solenne.real); if (!r.ok) throw new Error('HTTP ' + r.status);
      // (the .glb inside JSON, in base64: what can be served beside the page)
      const j = await r.json(), bin = atob(j.glb), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      const loader = new GLTFLoader(); loader.register(parser => new GltfBitmapTextures(parser));
      const gltf = await new Promise((res, rej) => loader.parse(buf.buffer, '', res, rej));
      this.prepare(gltf.scene);
      this.ready = true;
      if (typeof Homes !== 'undefined' && Homes.gift99) Homes.gift99();
    } catch (e) { this.failed = true; console.warn('[realcar] not loaded:', e && e.message); }
  },
  prepare(root) {
    const tpl = new THREE.Group(); tpl.add(root); tpl.updateMatrixWorld(true);
    const box = new THREE.Box3(), bb = new THREE.Box3(), c = new THREE.Vector3();
    const wheelBox = (n) => { bb.makeEmpty(); n.traverse(o => { if (o.isMesh && !/BrakePad/i.test(o.name)) bb.expandByObject(o); }); return bb.clone(); };
    const W = {};
    for (const k of ['FrontL', 'FrontR', 'RearL', 'RearR']) W[k] = root.getObjectByName('Wheel' + k);
    // which way it faces: the front wheels ahead of the back ones, along +z
    const fz = wheelBox(W.FrontL).getCenter(c).z, rz = wheelBox(W.RearL).getCenter(c).z;
    if (fz < rz) tpl.rotation.y = Math.PI;
    tpl.updateMatrixWorld(true);
    box.setFromObject(tpl);
    const sz = box.getSize(new THREE.Vector3());
    // (a model made at the wrong scale is brought to a car's length)
    const k = sz.z > 3.4 && sz.z < 6.2 ? 1 : 4.6 / sz.z;
    tpl.scale.setScalar(k); tpl.updateMatrixWorld(true); box.setFromObject(tpl);
    const wFL = wheelBox(W.FrontL), wRL = wheelBox(W.RearL);
    const wr = (wFL.max.y - wFL.min.y) / 2, ground = wFL.min.y;
    const ctr = box.getCenter(new THREE.Vector3());
    // centred on its length and width, wheels on the ground
    tpl.position.set(-ctr.x, -ground, -ctr.z); tpl.updateMatrixWorld(true); box.setFromObject(tpl);
    const L = box.max.z - box.min.z, fC = wheelBox(W.FrontL).getCenter(new THREE.Vector3()), rC = wheelBox(W.RearL).getCenter(new THREE.Vector3());
    const tireW = wFL.max.x - wFL.min.x;
    const t = VTYPES.solenne;
    t.L = +L.toFixed(3); t.wr = +wr.toFixed(3); t.tireW = +Math.min(0.36, tireW).toFixed(3);
    t.Wd = +(2 * (Math.abs(fC.x) + t.tireW / 2 + 0.035)).toFixed(3);
    t.ohF = +(box.max.z - fC.z).toFixed(3); t.ohR = +(rC.z - box.min.z).toFixed(3);
    this.fitType(t);
    // (the stand-in rebuilt to the model's size)
    delete CarModels.solenne; delete CarModels['solenne@far']; buildCarModel('solenne'); if (Save.d.settings.quality === 'high') buildCarModel('solenne', true);
    // each wheel turns about its own middle: a steering pivot there, the rim, tyre and disc spinning inside it (the
    // caliper only steers)
    // (new, unrotated groups in the body's frame, the parts moved in keeping where they are: the model's own wheel
    // nodes may carry turns and offsets of their own)
    for (const [key, n] of Object.entries(W)) {
      const wc = wheelBox(n).getCenter(new THREE.Vector3()), par = n.parent;
      par.worldToLocal(wc);
      const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.name = 'wheel' + key; spin.name = 'spin' + key;
      pivot.position.copy(wc); par.add(pivot); pivot.add(spin); pivot.updateMatrixWorld(true);
      for (const ch of [...n.children]) (/BrakePad/i.test(ch.name) ? pivot : spin).attach(ch);
      par.remove(n);
    }
    // materials: the city's reflections on them; glass that's see-through without the costly transmission pass;
    // shadow from the stand-in's hull (the model only receives)
    const seen = new Set();
    tpl.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = false; o.receiveShadow = true;
      let m = o.material;
      if (m.name === 'Glass' || m.transmission > 0) {
        if (!this.glass) this.glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0f14, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.38, envMap: World.envMap, envMapIntensity: 1.1, depthWrite: false, side: THREE.DoubleSide });
        o.material = m = this.glass; o.renderOrder = 2;
      }
      if (seen.has(m)) return; seen.add(m);
      m.envMap = World.envMap; m.envMapIntensity = /Paint/.test(m.name) ? 1.0 : 0.7;
      if (m.emissiveIntensity !== undefined) m.userData.e0 = m.emissiveIntensity;
      m.needsUpdate = true;
    });
    this.tpl = tpl;
    console.log('[realcar] ready', JSON.stringify({ L: t.L, Wd: t.Wd, wr: t.wr, ohF: t.ohF, ohR: t.ohR, tireW: t.tireW, scale: +k.toFixed(3) }));
  },
  // the car's own copy: its paint and lamps its own (so one can brake or be painted blue without the rest)
  attach(v) {
    if (!this.ready) return;
    const g = this.tpl.clone(true), mats = {};
    const own = (m) => { if (!mats[m.uuid]) { mats[m.uuid] = m.clone(); mats[m.uuid].userData.e0 = m.userData.e0; } return mats[m.uuid]; };
    const R = { g, paint: [], head: [], brake: [], sig: [], on: false, key: '' };
    g.traverse(o => {
      if (!o.isMesh) return;
      const nm = o.material.name || '';
      if (/^Paint 1/.test(nm)) { o.material = own(o.material); R.paint.push([o.material, 1]); }
      else if (/^Paint 2/.test(nm)) { o.material = own(o.material); R.paint.push([o.material, 0.5]); }
      else if (nm === 'Headlight') { o.material = own(o.material); R.head.push(o.material); }
      else if (nm === 'Brakelight') { o.material = own(o.material); R.brake.push(o.material); }
      else if (nm === 'Signallight') { o.material = own(o.material); R.sig.push(o.material); }
    });
    R.paint = [...new Map(R.paint.map(p => [p[0].uuid, p])).values()];
    for (const a of ['head', 'brake', 'sig']) R[a] = [...new Set(R[a])];
    R.w = {}; for (const k of ['FrontL', 'FrontR', 'RearL', 'RearR']) R.w[k] = [g.getObjectByName('wheel' + k), g.getObjectByName('spin' + k)];
    // the driver's door: the side the stand-in's door is on (model x is to the car's left)
    const left = (v.model.door ? v.model.door.x : 1) > 0;
    R.door = g.getObjectByName(left ? 'BodyDoorLColor1' : 'BodyDoorRColor1'); R.doorSign = 1;
    v.real = R;
    this.paint(v);
    g.visible = false;
    v.body.add(g);
    this.sync(v, true);
    this.lights(v, true);
  },
  paint(v) {
    const R = v.real; if (!R) return;
    const col = new THREE.Color(v.color);
    for (const [m, k] of R.paint) { m.color.copy(col).multiplyScalar(k); if (m.map) m.map = null; m.needsUpdate = true; }
  },
  // near: the model; far: the stand-in (and its wheels)
  sync(v, force) {
    const R = v.real; if (!R) return;
    const d2c = (v.x - camera.position.x) ** 2 + (v.z - camera.position.z) ** 2;
    const on = v.isPlayer || v.doorT > 0 || d2c < (R.on ? this.near + 6 : this.near) ** 2;
    if (on !== R.on || force) {
      R.on = on; R.g.visible = on;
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
      const [pivot, spin] = R.w[k]; if (!pivot) continue;
      // (the model's pivots are in its own frame, its up being its z: steer about that, spin about x)
      pivot.rotation.z = k.startsWith('Front') ? v.delta : 0;
      spin.rotation.x = v.wheelSpin;
    }
    Vehicles.hideWheels(v);
  },
  lights(v, force) {
    const R = v.real; if (!R) return;
    const L = v.lightState, blink = L.ind !== 0;
    const key = L.head + '|' + L.drl + '|' + L.brake + '|' + (blink ? 1 : 0);
    if (!force && key === R.key) return; R.key = key;
    const hk = L.head === 2 ? 1 : L.head === 1 ? 0.45 : L.drl ? 0.12 : 0;
    const bk = L.brake === 2 ? 1 : L.brake === 1 ? 0.35 : 0;
    for (const m of R.head) m.emissiveIntensity = (m.userData.e0 || 1) * hk;
    for (const m of R.brake) m.emissiveIntensity = (m.userData.e0 || 1) * bk;
    for (const m of R.sig) m.emissiveIntensity = (m.userData.e0 || 1) * (blink ? 1 : 0);
  },
};
