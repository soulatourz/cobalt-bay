// ============================================================
// Street furniture: cobra-head street lights, working traffic signals on mast arms (traffic obeys them),
// green street-name signs, 4-way stops in the residential hills, wooden utility poles with sagging wires,
// and the small things you can knock over: hydrants, trash cans, bus benches, parking meters, wheelie bins.
// ============================================================
const STREET_NAMES_X = ['Arroyo Ave', 'Bellavista Ave', 'Cabrillo St', 'Del Mar Ave', 'Encina St', 'Fresno Ave', 'Granada Ave', 'Hacienda Blvd', 'Ibarra St', 'Jardin Ave', 'Laurel Ave', 'Mirador St', 'Naranja Ave', 'Olivos Blvd', 'Palomar St', 'Quintana Ave', 'Rialto Blvd', 'Solana St', 'Tamarind Ave',
  // (V66: i 19..36, east of the bay)
  'Almendro Ave', 'Bonita St', 'Cerezo Ave', 'Durazno St', 'Esmeralda Ave', 'Floresta Blvd', 'Galeon St', 'Higuera Ave', 'Isleta St', 'Jacaranda Blvd', 'Lantana Ave', 'Manzana St', 'Nogal Ave', 'Oleander St', 'Pescador Ave', 'Ribera Blvd', 'Sauce St', 'Port Rd'];
const STREET_NAMES_Z = ['Crestline Dr', 'Sunridge Blvd', 'Marisol Ave', 'Palmera Blvd', 'Rosewood Ave', 'Del Sol Blvd', 'Montecito Ave', 'Ocean Crest Blvd', 'Lucero St', 'Catalina Ave', 'Harbor Blvd', 'Seaview Ave', 'Pacific Coast Dr',
  // (V66: j 13..24, south of the old shore)
  'Bayview Ave', 'Southgate Blvd', 'Anchor St', 'Driftwood Ave', 'Marlin St', 'Seabright Ave', 'Keel St', 'Mesa Verde Blvd', 'Tidewater Ave', 'Saltmarsh St', 'Shoreline Ave', 'Coral Coast Dr'];
function lampColorAt(x, z) { const d = districtAt(x, z); return d === 'I' || d === 'K' ? [1.0, 0.6, 0.26] : [1.0, 0.86, 0.68]; }

// ---------- street-light map: the pools of light on the ground (and the lower walls) at night ----------
// It covers the whole map (V66: 36 x 24 blocks and the coasts round it, 3,100 x 2,140 m from (-120, -120)) at the
// same pixels per metre both ways, about one per metre: rw x rh pixels over sx x sz metres.
const LampMap = {
  x0: -120, z0: -120, rw: 3072, rh: 2120, sx: 3100, sz: 2120 * 3100 / 3072,
  get k() { return this.rw / this.sx; },
  // shop windows and tower lobbies along the streets: [ax, az, bx, bz, nx, nz, kind] (filled in as the buildings go up)
  fronts: [],
  // (the map is drawn once the buildings are up, LampMap.draw: no canvas is kept, see draw and patch)
  init() {
    this.tex = new THREE.Texture();
    // (the canvas is laid out x across, z down, the way the shaders read it: no flip on the way to the GPU)
    this.tex.flipY = false;
    this.tex.colorSpace = THREE.NoColorSpace;
    this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping;
    World.lampU = { tLampMap: { value: this.tex }, uLampRect: { value: new THREE.Vector4(this.x0, this.z0, 1 / this.sx, 1 / this.sz) } };
  },
  // the whole map drawn, sent up to the GPU, and the canvas let go once it's there (26 MB; drawn again if a lost
  // context comes back)
  draw() {
    this.tex.image = this.paint(0, 0, this.rw, this.rh);
    if (!this._sent) { this._sent = true; GpuOnly.texture(this.tex, () => this.paint(0, 0, this.rw, this.rh)); } else this.tex.userData.gpuRelease();
    this.tex.needsUpdate = true;
  },
  // the map's pixels from (px, pz), w x h of them, on a canvas of that size (cv, or a new one): the whole map, or a
  // patch of it. Only what reaches into it is drawn, and the light adds up, so a patch comes out as the whole map
  // would there. (Drawn by the CPU, willReadFrequently, the whole map and the patches alike: a patch is read back,
  // which a canvas on the GPU makes slow, and both come out of the same rasterizer.)
  paint(px, pz, w, h, cv) {
    if (!cv) cv = document.createElement('canvas');
    if (cv.width !== w) cv.width = w;
    if (cv.height !== h) cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true }), k = this.k, clip = [px, pz, px + w, pz + h];
    g.setTransform(1, 0, 0, 1, 0, 0);
    // (does a box round (qx, qz) of half-size r, in pixels, reach into it?)
    const out = (qx, qz, r) => qx + r < clip[0] || qx - r > clip[2] || qz + r < clip[1] || qz - r > clip[3];
    g.translate(-px, -pz);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(px, pz, w, h);
    g.globalCompositeOperation = 'lighter';
    for (const l of City.lamps) {
      if (l.broken) continue;
      const reach = l.globe ? 0 : l.low ? 1.4 : 2.6, hx = l.x + Math.sin(l.h) * reach, hz = l.z + Math.cos(l.h) * reach;
      const qx = (hx - this.x0) * k, qz = (hz - this.z0) * k, r = (l.globe ? 8 : 13) * k;
      // (the pool's square, scaled and turned, stays within 1.52 r of its middle)
      if (out(qx, qz, r * 1.52)) continue;
      const col = lampColorAt(l.x, l.z);
      g.save(); g.translate(qx, qz); g.rotate(-l.h); g.scale(1.25, 0.85);
      const grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
      const cs = (a) => `rgba(${Math.round(col[0] * 255)},${Math.round(col[1] * 255)},${Math.round(col[2] * 255)},${a})`;
      grd.addColorStop(0, cs(0.95)); grd.addColorStop(0.25, cs(0.62)); grd.addColorStop(0.6, cs(0.18)); grd.addColorStop(1, cs(0));
      g.fillStyle = grd; g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    }
    // the stadium's floodlights over the pitch and the stands
    if (typeof STADIUM !== 'undefined' && STADIUM.cx) {
      const S = STADIUM, hx = (S.in.hx + S.depth * 0.75) * k, hz = (S.in.hz + S.depth * 0.75) * k, cx = (S.cx - this.x0) * k, cz = (S.cz - this.z0) * k;
      const grd = g.createRadialGradient(cx, cz, 0, cx, cz, Math.max(hx, hz) * 1.05);
      grd.addColorStop(0, 'rgba(250,248,240,0.8)'); grd.addColorStop(0.75, 'rgba(250,248,240,0.7)'); grd.addColorStop(1, 'rgba(250,248,240,0)');
      g.fillStyle = grd; g.fillRect(cx - hx, cz - hz, hx * 2, hz * 2);
    }
    // the gas stations' canopies flood the forecourt with white light, a little spilling past their edges
    for (const st of City.stations || []) {
      const c = st.canopy;
      for (let i = 0; i < 7; i++) {
        const e = 7 * (1 - i / 7);
        g.fillStyle = `rgba(238,244,252,${i === 6 ? 0.3 : 0.085})`;
        g.fillRect((c.x0 - e - this.x0) * k, (c.z0 - e - this.z0) * k, (c.x1 - c.x0 + 2 * e) * k, (c.z1 - c.z0 + 2 * e) * k);
      }
    }
    for (const st of City.stations || []) {
      const m = st.mart;
      for (let i = 0; i < 4; i++) { const e = 2 * i; g.fillStyle = 'rgba(244,246,250,0.1)'; g.fillRect((m.x0 - e * 0.5 - this.x0) * k, (m.zf - this.z0) * k, (m.x1 - m.x0 + e) * k, (2.2 + e) * k); }
      // the car wash, lit inside, a little spilling out of each end
      const W = st.wash;
      if (W) {
        g.fillStyle = 'rgba(240,246,252,0.42)'; g.fillRect((W.x0 - this.x0) * k, (W.z - W.hw - this.z0) * k, (W.x1 - W.x0) * k, 2 * W.hw * k);
        for (let i = 1; i <= 3; i++) { g.fillStyle = 'rgba(240,246,252,0.06)'; g.fillRect((W.x0 - i * 1.2 - this.x0) * k, (W.z - W.hw + 0.4 - this.z0) * k, (W.x1 - W.x0 + i * 2.4) * k, (2 * W.hw - 0.8) * k); }
      }
    }
    // the car dealership: the showroom bright inside, its light through the glass, the lot under its poles
    if (typeof DEALER !== 'undefined') {
      const [x0, x1, z0, z1] = DEALER.room, [lx0, lx1, lz0, lz1] = DEALER.lot;
      const rect = (a, b, c, d, al) => { g.fillStyle = `rgba(242,246,252,${al})`; g.fillRect((a - this.x0) * k, (c - this.z0) * k, (b - a) * k, (d - c) * k); };
      rect(x0, x1, z0, z1, 0.6);
      for (let i = 1; i <= 5; i++) rect(x0 + 1, x1 + i * 1.2, z1, z1 + i * 1.4, 0.05);
      for (let i = 0; i < 6; i++) { const e = 3.5 * (1 - i / 6); rect(lx0 - e, lx1 + e, lz0, lz1 + e, i === 5 ? 0.2 : 0.06); }
    }
    // the cinema: its marquee floods the terrazzo under it with warm light, spilling out to the curb
    if (typeof CN !== 'undefined' && CN.seats.length) {
      const M = CN.marquee, rect = (a, b, c, d, al) => { g.fillStyle = `rgba(255,214,160,${al})`; g.fillRect((a - this.x0) * k, (c - this.z0) * k, (b - a) * k, (d - c) * k); };
      rect(M.x0, M.x1, M.z0, M.z1, 0.55);
      for (let i = 1; i <= 5; i++) rect(M.x0, M.x1 + i * 1.1, M.z0 - i * 0.8, M.z1 + i * 0.8, 0.07);
    }
    // the light out of shop windows (warm) and tower lobbies (white) across the pavement in front of them
    for (const [ax, az, bx, bz, nx, nz, kind] of this.fronts) {
      const lobby = kind === 2, dep = (lobby ? 5 : 4) * k, a = lobby ? 0.2 : 0.22;
      const x0 = (ax - this.x0) * k, z0 = (az - this.z0) * k, x1 = (bx - this.x0) * k, z1 = (bz - this.z0) * k;
      if (out((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2 + Math.abs(z1 - z0) / 2 + dep + 2)) continue;
      const col = lobby ? [232, 236, 240] : [255, 196, 132];
      const cs = (al) => `rgba(${col[0]},${col[1]},${col[2]},${al})`;
      const grd = g.createLinearGradient(x0, z0, x0 + nx * dep, z0 + nz * dep);
      grd.addColorStop(0, cs(a)); grd.addColorStop(0.35, cs(a * 0.55)); grd.addColorStop(1, cs(0));
      g.fillStyle = grd;
      g.beginPath(); g.moveTo(x0, z0); g.lineTo(x1, z1); g.lineTo(x1 + nx * dep, z1 + nz * dep); g.lineTo(x0 + nx * dep, z0 + nz * dep); g.closePath(); g.fill();
    }
    return cv;
  },
  // relight round a lamp knocked over or repaired at (x, z) (a little later, so several breaks share the work)
  dirty(x, z) {
    // (somewhere unsaid: all of it)
    if (x === undefined) { this.todo.length = 0; clearTimeout(this._t); this._t = null; this.draw(); return; }
    this.todo.push([x, z]);
    if (!this._t) this._t = setTimeout(() => { this._t = null; const L = this.todo; this.todo = []; for (const [px, pz] of L) this.patch(px, pz); }, 120);
  },
  todo: [],
  // the ~40 m round (x, z) (a lamp's pool reaches under 19 m from its post) drawn on a canvas of its own and copied
  // into the texture already on the GPU, instead of the whole map drawn and uploaded again
  patch(x, z, half = 20) {
    // (in whole blocks of 8 pixels: whatever pattern the drawing's dithering follows, it lines up with the whole map's)
    const k = this.k, b8 = (v, up) => (up ? Math.ceil(v / 8) : Math.floor(v / 8)) * 8;
    const x0 = clamp(b8((x - half - this.x0) * k - 2), 0, this.rw), x1 = clamp(b8((x + half - this.x0) * k + 2, true), 0, this.rw);
    const z0 = clamp(b8((z - half - this.z0) * k - 2), 0, this.rh), z1 = clamp(b8((z + half - this.z0) * k + 2, true), 0, this.rh);
    if (x1 <= x0 || z1 <= z0) return;
    const img = this.paint(x0, z0, x1 - x0, z1 - z0, this._pc || (this._pc = document.createElement('canvas'))).getContext('2d').getImageData(0, 0, x1 - x0, z1 - z0);
    const src = new THREE.DataTexture(new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.length), x1 - x0, z1 - z0);
    // (a whole map not sent up yet goes up first, then the patch over it)
    renderer.copyTextureToTexture(new THREE.Vector2(x0, z0), src, this.tex);
  },
};

// people and cars in the pools of street light (and under the stadium's floodlights) at night: the lamp map as a
// fill light on whatever the material is (k: how much)
function addLampLight(m, k = 0.7) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) {
    if (base) base.call(this, sh, r);
    Object.assign(sh.uniforms, { tLampMap: World.lampU.tLampMap, uLampRect: World.lampU.uLampRect, uLampOnP: World.lampOnU });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPlamp;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
{ vec4 lwp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  lwp = instanceMatrix * lwp;
#endif
  vWPlamp = (modelMatrix * lwp).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tLampMap; uniform vec4 uLampRect; uniform float uLampOnP; varying vec3 vWPlamp;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * texture2D(tLampMap, (vWPlamp.xz - uLampRect.xy) * uLampRect.zw).rgb * uLampOnP * ${k.toFixed(2)};`);
  };
  m.customProgramCacheKey = function () { return key.call(this) + '|lamp' + k; };
  return m;
}

// ---------- traffic signals ----------
const Signals = {
  CYCLE: 28, nodes: new Map(), lenses: null, list: [],
  // the clock the lenses colour themselves by (Game.time within the cycle; see updateSignals)
  U: { value: 0 },
  key(i, j) { return i + j * 100; },
  // what controls an intersection: 'signal', 'stop' (residential 4-way stop) or nothing
  classify() {
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      if (!nodeValid(i, j) || nodeNeighbors(i, j).length < 4) continue;
      const ds = [DMAP[j - 1]?.[i - 1], DMAP[j - 1]?.[i], DMAP[j]?.[i - 1], DMAP[j]?.[i]];
      if (ds.includes('G')) continue;
      const allN = ds.every(d => d === 'N');
      this.nodes.set(this.key(i, j), { i, j, type: allN ? 'stop' : 'signal', off: hash2(i * 7.1, j * 3.3) * this.CYCLE });
    }
  },
  control(i, j) { return this.nodes.get(this.key(i, j)); },
  // phase for traffic moving along x (axis 'x') or along z: 0 green, 1 yellow, 2 red
  state(n, axis, t = Game.time) {
    const c = ((t + n.off) % this.CYCLE + this.CYCLE) % this.CYCLE;
    // z-traffic: green 0-11, yellow 11-14; x-traffic: green 15-25, yellow 25-28; red otherwise (1 s all-red at each change)
    if (axis === 'z') return c < 11 ? 0 : c < 14 ? 1 : 2;
    return c >= 15 && c < 25 ? 0 : c >= 25 && c < 27.2 ? 1 : 2;
  },
};

const Street = {
  // positions (and collision) for the signal poles and utility poles; runs before the collision grid is built
  layout() {
    Signals.classify();
    const sigs = [];
    for (const n of Signals.nodes.values()) {
      if (n.type !== 'signal') continue;
      for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        // a pole on the far-right corner for traffic travelling in direction d; its arm reaches back over the lanes
        const rt = [-d[1], d[0]];
        const px = n.i * P + d[0] * (HR + 0.7) + rt[0] * (HR + 0.7), pz = n.j * P + d[1] * (HR + 0.7) + rt[1] * (HR + 0.7);
        const arm = [-rt[0], -rt[1]];
        const s = { n, d, x: px, z: pz, rot: Math.atan2(-arm[1], arm[0]), axis: d[0] !== 0 ? 'x' : 'z', arm, sig: true };
        // hit hard enough, a signal pole snaps off like a street light
        s.col = { x: px, z: pz, r: 0.22, h: 7, kind: 'lamp', ref: s };
        City.circles.push(s.col);
        sigs.push(s);
      }
    }
    Signals.list = sigs;
    const R = mulberry32(31337);
    this.util = [];
    // (what's standing already, by 16 m cell, each thing in every cell its keep-out reaches into: a pole goes only
    // where nothing is, and a cell holds a handful instead of the whole city)
    const C = 16, boxes = new Map(), circles = new Map(), key = (x, z) => Math.floor(x / C) * 65536 + Math.floor(z / C);
    const put = (map, o, x0, z0, x1, z1) => {
      for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) {
        const k = i * 65536 + j; let a = map.get(k); if (!a) map.set(k, a = []); a.push(o);
      }
    };
    for (const bx of City.boxes) put(boxes, bx, bx.x0 - 0.5, bx.z0 - 0.5, bx.x1 + 0.5, bx.z1 + 0.5);
    for (const c of City.circles) put(circles, c, c.x - c.r - 0.6, c.z - c.r - 0.6, c.x + c.r + 0.6, c.z + c.r + 0.6);
    for (const blk of City.blocks) {
      if (blk.d !== 'N' && blk.d !== 'I' && blk.d !== 'L') continue;
      // along the rear lot line in the middle of the block
      const zm = (blk.z0 + blk.z1) / 2 + (blk.d === 'I' ? (blk.z1 - blk.z0) * 0.42 : 0);
      const run = [];
      for (let x = blk.x0 + 6; x <= blk.x1 - 5; x += 30) {
        const px = x + (R() - 0.5) * 2, pz = zm + (R() - 0.5) * 0.6;
        let free = true;
        for (const bx of boxes.get(key(px, pz)) || []) if (px > bx.x0 - 0.5 && px < bx.x1 + 0.5 && pz > bx.z0 - 0.5 && pz < bx.z1 + 0.5) { free = false; break; }
        for (const c of circles.get(key(px, pz)) || []) if (d2(c.x, c.z, px, pz) < (c.r + 0.6) * (c.r + 0.6)) { free = false; break; }
        if (!free) continue;
        run.push({ x: px, z: pz, H: 10.5 + R() * 1.2, tr: R() < 0.35 });
        const pole = { x: px, z: pz, r: 0.18, h: 10, kind: 'solid', ref: null };
        City.circles.push(pole); put(circles, pole, px - 0.78, pz - 0.78, px + 0.78, pz + 0.78);
      }
      this.util.push(run);
    }
  },
  init() {
    const high = Save.d.settings.quality === 'high';
    const mat = (o) => pbrMaterial(Object.assign({ key: 'st' }, o));
    const steel = [0.5, 0.7], paint = [0.55, 0.1], dark = [0.6, 0.3];
    // ---- cobra-head street lights (pole + arm + housing in one mesh, the lens in another) ----
    const pole = new PBRBuilder();
    pole.cyl(0, 0, 0.22, 0.2, 0, 0.35, _c('#8c8e90'), RM.conc, 6, false);
    pole.cyl(0, 0, 0.12, 0.075, 0.35, 8.7, _c('#9a9fa4'), steel, 6, false);
    const armPts = [[0, 8.25, 0], [0, 8.8, 1.0], [0, 8.98, 2.35]];
    for (let k = 0; k < armPts.length - 1; k++) {
      const a = armPts[k], b = armPts[k + 1];
      const g = new THREE.CylinderGeometry(0.045, 0.05, Math.hypot(b[1] - a[1], b[2] - a[2]), 4, 1, true);
      g.rotateX(Math.atan2(b[2] - a[2], b[1] - a[1])); g.translate(0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      addGeo(pole, g, _c('#9a9fa4'), steel);
    }
    { const g = new THREE.SphereGeometry(0.5, 6, 3, 0, TAU, 0, Math.PI / 2); g.scale(0.42, 0.36, 1.0); g.translate(0, 8.82, 2.55); addGeo(pole, g, _c('#a8acb0'), steel); }
    const lens = new THREE.CircleGeometry(0.34, 8); lens.rotateX(Math.PI / 2); lens.scale(0.62, 1, 1.05); lens.translate(0, 8.81, 2.58);
    const N = City.lamps.length;
    Inst.lampPole = new THREE.InstancedMesh(pole.build(), mat({ key: 'lamp' }), N);
    Mats.lampHead = new THREE.MeshBasicMaterial({ color: 0x9a9a92 });
    Inst.lampHead = new THREE.InstancedMesh(lens, Mats.lampHead, N);
    City.lamps.forEach((l, i) => {
      l.i = i; l.y = groundBase(l.x, l.z);
      // (the pier's globes on their posts are drawn with the pier: no street lamp there)
      const ks = l.globe ? 0 : 1;
      setInst(Inst.lampPole, i, l.x, l.y, l.z, l.h, ks, (l.low ? 0.6 : 1) * ks, (l.low ? 0.55 : 1) * ks);
      setInst(Inst.lampHead, i, l.x, l.y, l.z, l.h, ks, (l.low ? 0.6 : 1) * ks, (l.low ? 0.55 : 1) * ks);
      const c = lampColorAt(l.x, l.z);
      Inst.lampHead.setColorAt(i, _col.setRGB(c[0], c[1], c[2]));
    });
    Inst.lampPole.castShadow = true; Cull.chunk(Inst.lampPole, 'thin'); Cull.chunk(Inst.lampHead, 'thin');
    Inst.lampPole.frustumCulled = Inst.lampHead.frustumCulled = false;
    scene.add(Inst.lampPole, Inst.lampHead);

    // ---- traffic signals ----
    Signals.classify();
    const sigPole = new PBRBuilder();
    sigPole.cyl(0, 0, 0.2, 0.2, 0, 0.3, _c('#8c8e90'), RM.conc, 6, false);
    sigPole.cyl(0, 0, 0.14, 0.11, 0.3, 7.0, _c('#a3a7ab'), steel, 6, true);
    { const g = new THREE.CylinderGeometry(0.07, 0.1, 7.2, 5, 1, true); g.rotateZ(-Math.PI / 2); g.translate(3.6, 6.2, 0); addGeo(sigPole, g, _c('#a3a7ab'), steel); }
    // the signal heads: black housings with visors, hung over the lane and nearer the curb
    const heads = [2.6, 4.9];
    for (const hx of heads) {
      sigPole.box(hx - 0.19, hx + 0.19, 5.0, 6.1, -0.16, 0.16, _c('#1a1b1d'), dark);
      sigPole.box(hx - 0.04, hx + 0.04, 6.1, 6.2, -0.04, 0.04, _c('#1a1b1d'), dark);
      for (const ly of [5.88, 5.55, 5.22]) sigPole.quad([hx - 0.17, ly + 0.15, -0.16], [hx - 0.17, ly + 0.15, -0.36], [hx + 0.17, ly + 0.15, -0.36], [hx + 0.17, ly + 0.15, -0.16], _c('#141516'), dark);
      // black backplate with a thin yellow border
      sigPole.box(hx - 0.34, hx + 0.34, 4.92, 6.18, 0.16, 0.19, _c('#1a1b1d'), dark);
    }
    // a pedestrian head on the pole
    sigPole.box(-0.2, 0.2, 2.6, 3.1, -0.32, -0.12, _c('#1a1b1d'), dark);
    const sigs = Signals.list;
    const sp = new THREE.InstancedMesh(sigPole.build(), mat({ key: 'sig' }), Math.max(1, sigs.length));
    sigs.forEach((s, i) => setInst(sp, i, s.x, groundBase(s.x, s.z), s.z, s.rot));
    sp.castShadow = true; sp.frustumCulled = false; scene.add(sp); Cull.chunk(sp, 'thin');
    Inst.sigPoles = sp;
    // lenses: three per head (red, amber, green) and the walk sign, each coloured on the GPU from its signal's phase.
    // The instance colour carries what the shader needs (the signal's offset in the cycle, its axis, which lens), so
    // nothing is written per frame but the clock.
    const lensGeo = new THREE.CircleGeometry(0.13, 8);
    lensGeo.rotateY(Math.PI); lensGeo.translate(0, 0, -0.165);
    const nL = sigs.length * heads.length * 3 + sigs.length;
    const lm = new THREE.InstancedMesh(lensGeo, signalLensMaterial(), Math.max(1, nL));
    let li = 0;
    const m = new THREE.Matrix4(), mr = new THREE.Matrix4();
    for (const s of sigs) {
      s.lens = li;
      mr.makeRotationY(s.rot);
      const ax = s.axis === 'x' ? 1 : 0;
      for (const hx of heads) for (const [k, ly] of [5.88, 5.55, 5.22].entries()) {
        m.makeTranslation(hx, ly, 0).premultiply(mr).premultiply(new THREE.Matrix4().makeTranslation(s.x, groundBase(s.x, s.z), s.z));
        lm.setMatrixAt(li, m); lm.setColorAt(li, _col.setRGB(s.n.off, ax, k)); li++;
      }
      m.makeTranslation(0, 2.85, -0.17).premultiply(mr).premultiply(new THREE.Matrix4().makeTranslation(s.x, groundBase(s.x, s.z), s.z));
      s.ped = li; lm.setMatrixAt(li, m); lm.setColorAt(li, _col.setRGB(s.n.off, ax, 3)); li++;
    }
    lm.frustumCulled = false; scene.add(lm); Cull.chunk(lm, 'small');
    Signals.lenses = lm;
    // ---- street-name signs on the mast arms, and stop signs ----
    this.nameSigns(sigs);
    this.stopSigns();
    // ---- utility poles and wires along the back lot lines in the hills ----
    this.utilityLines();
    // ---- small breakables ----
    this.smallProps();
    // ---- containers, beacons, the lighthouse beam ----
    const cn = City.containers.length;
    const ct = Tex.corr_c.clone(); ct.repeat.set(4, 1); ct.needsUpdate = true;
    const cnN = Tex.corr_n.clone(); cnN.repeat.set(4, 1); cnN.needsUpdate = true;
    Inst.containers = new THREE.InstancedMesh(new THREE.BoxGeometry(2.44, 2.59, 1).translate(0, 1.295, 0), new THREE.MeshStandardMaterial({ map: ct, normalMap: cnN, roughness: 0.6, metalness: 0.4 }), Math.max(1, cn));
    City.containers.forEach((c, i) => {
      setInst(Inst.containers, i, c.x, c.y + groundBase(c.x, c.z), c.z, c.rot ? 0 : Math.PI / 2, 1, 1, c.len);
      Inst.containers.setColorAt(i, _col.setHex(c.color).multiplyScalar(1.3));
    });
    Inst.containers.castShadow = Inst.containers.receiveShadow = true;
    scene.add(Inst.containers); Cull.chunk(Inst.containers, 'big');
    Mats.beacon = new THREE.MeshBasicMaterial({ color: 0x400000 });
    Inst.beacons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 8, 6), Mats.beacon, Math.max(1, City.beacons.length));
    City.beacons.forEach((b, i) => setInst(Inst.beacons, i, b.x, b.y, b.z, 0));
    scene.add(Inst.beacons);
    const lh = City.places.lighthouse;
    const beamGeo = new THREE.ConeGeometry(9, 140, 16, 1, true).translate(0, -70, 0).rotateZ(Math.PI / 2);
    World.lhBeam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffe7b0, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    World.lhBeam.position.set(lh.x, lh.y, lh.z);
    scene.add(World.lhBeam);
    void high;
  },
  // (the names in an atlas of 64 cells, four across and sixteen down: V66 has 37 + 25 street names)
  nameSigns(sigs) {
    const atlas = () => {
      const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
      const g = c.getContext('2d');
      const names = [...STREET_NAMES_X, ...STREET_NAMES_Z];
      names.forEach((nm, i) => {
        const x = (i % 4) * 512, y = Math.floor(i / 4) * 64;
        g.fillStyle = '#0f5a32'; g.fillRect(x, y, 512, 64);
        g.strokeStyle = '#f2f2ee'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 504, 56);
        g.fillStyle = '#f6f6f2'; g.font = '600 40px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(nm, x + 256, y + 34);
      });
      return c;
    };
    // (the canvas is let go once the atlas is on the GPU: 8 MB)
    const tex = GpuOnly.texture(new THREE.CanvasTexture(atlas()), atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    const pb = new PBRBuilder(); pb.compact = true;
    for (const s of sigs) {
      // the sign names the cross street: travelling along x you cross a north-south street (named by i)
      const idx = s.axis === 'x' ? s.n.i : STREET_NAMES_X.length + s.n.j;
      const u0 = (idx % 4) / 4, u1 = u0 + 0.25, v1 = 1 - Math.floor(idx / 4) / 16, v0 = v1 - 1 / 16;
      const y0 = 6.45, y1 = 6.95, a0 = 0.9, a1 = 2.3;
      const rot = s.rot, cr = Math.cos(rot), sr = Math.sin(rot), by = groundBase(s.x, s.z);
      const L = (ax, az, y) => [s.x + ax * cr + az * sr, y + by, s.z - ax * sr + az * cr];
      // facing the oncoming drivers (local -z), readable from there
      pb.quad(L(a1, -0.05, y0), L(a0, -0.05, y0), L(a0, -0.05, y1), L(a1, -0.05, y1), _c('#ffffff'), [0.5, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
      pb.quad(L(a0, 0.05, y0), L(a1, 0.05, y0), L(a1, 0.05, y1), L(a0, 0.05, y1), _c('#ffffff'), [0.5, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    }
    if (pb.p.length) {
      const mesh = new THREE.Mesh(pb.build(), pbrMaterial({ key: 'names', map: tex }));
      scene.add(mesh); Cull.region(mesh);
    }
  },
  stopSigns() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, 128, 128);
    const oct = (r, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); };
    oct(62, '#f4f4f0'); oct(57, '#c41e24');
    g.fillStyle = '#ffffff'; g.font = 'bold 34px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 64, 66);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new PBRBuilder(), post = new PBRBuilder(); sign.compact = post.compact = true;
    for (const n of Signals.nodes.values()) {
      if (n.type !== 'stop') continue;
      for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        // on the near-right corner, facing the driver who has to stop
        const rt = [-d[1], d[0]];
        const x = n.i * P - d[0] * (HR + 1.0) + rt[0] * (HR + 0.6), z = n.j * P - d[1] * (HR + 1.0) + rt[1] * (HR + 0.6);
        const by = groundBase(x, z);
        post.cyl(x, z, 0.035, 0.035, by, by + 2.55, _c('#8f9396'), RM.metal, 6, true);
        const f = [-d[0], -d[1]], sd = [-f[1], f[0]], r = 0.38, y = by + 2.2;
        const Pt = (a, b2) => [x + f[0] * 0.05 + sd[0] * a, y + b2, z + f[1] * 0.05 + sd[1] * a];
        sign.quad(Pt(r, -r), Pt(-r, -r), Pt(-r, r), Pt(r, r), _c('#ffffff'), [0.5, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
      }
    }
    if (post.p.length) {
      const pm = new THREE.Mesh(post.build(), pbrMaterial({ key: 'post' }));
      scene.add(pm); Cull.region(pm);
      const sm = new THREE.Mesh(sign.build(), pbrMaterial({ key: 'stop', map: tex, mat: { alphaTest: 0.5 } }));
      scene.add(sm); Cull.region(sm);
    }
  },
  utilityLines() {
    const poles = new PBRBuilder(), wires = new PBRBuilder(); poles.compact = wires.compact = true;
    const wood = _c('#5a4634'), wc = _c('#151515');
    const arms = [-1.1, -0.4, 0.4, 1.1];
    for (const run of this.util) {
      const tops = [];
      for (const u of run) {
        const by = groundBase(u.x, u.z), Hp = u.H, x = u.x, z = u.z;
        poles.cyl(x, z, 0.16, 0.12, by, by + Hp, wood, RM.wood, 7, true);
        poles.box(x - 0.06, x + 0.06, by + Hp - 0.6, by + Hp - 0.45, z - 1.3, z + 1.3, wood, RM.wood);
        poles.box(x - 0.05, x + 0.05, by + Hp - 2.2, by + Hp - 2.08, z - 0.9, z + 0.9, wood, RM.wood);
        if (u.tr) poles.cyl(x + 0.35, z, 0.26, 0.26, by + Hp - 3.6, by + Hp - 2.6, _c('#8a9096'), RM.metal, 8, true);
        tops.push({ x, z, y: by + Hp });
      }
      for (let k = 0; k + 1 < tops.length; k++) {
        const a = tops[k], b = tops[k + 1];
        if (Math.abs(b.x - a.x) > 40) continue;
        for (const ao of arms) wire(wires, [a.x, a.y - 0.45, a.z + ao], [b.x, b.y - 0.45, b.z + ao], 0.55, wc);
        for (const ao of [-0.7, 0.7]) wire(wires, [a.x, a.y - 2.1, a.z + ao], [b.x, b.y - 2.1, b.z + ao], 0.75, wc);
      }
    }
    if (poles.p.length) {
      const pm = new THREE.Mesh(poles.build(), pbrMaterial({ key: 'pole' }));
      pm.castShadow = true; pm.receiveShadow = true; scene.add(pm); Cascades.cap(pm, 'mid'); Cull.region(pm);
      const wm = new THREE.Mesh(wires.build(), pbrMaterial({ key: 'wire', mat: { side: THREE.DoubleSide } }));
      scene.add(wm); Cull.region(wm);
    }
  },
  smallProps() {
    // (V115: the air-conditioners and utility cabinets join the street's props first)
    // (V135: the balconies first: the air-conditioners keep off their windows)
    if (typeof Balconies !== 'undefined') { Balconies.place(); Balconies.build(); Balconies.initLife(); }
    if (typeof RealProp !== 'undefined') RealProp.place();
    // (V133: the clutter by the shop fronts and round the warehouses)
    if (typeof Clutter !== 'undefined') Clutter.place();
    const yellow = _c('#c9a227'), silver = _c('#c9ccce'), green = _c('#2e4a3a'), dk = _c('#1e2220');
    const G = (geo, mat4, col) => ({ geo, mat: mat4, col });
    const smallGeo = {
      // the squat "wet barrel" hydrant
      hydrant: mergeGeos([G(new THREE.CylinderGeometry(0.15, 0.17, 0.62, 10), M4(0, 0.31, 0), yellow), G(new THREE.SphereGeometry(0.16, 10, 5, 0, TAU, 0, Math.PI / 2), M4(0, 0.62, 0), silver), G(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), M4(0, 0.42, 0, 0, 0, Math.PI / 2), silver), G(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8), M4(0, 0.42, 0.15, Math.PI / 2, 0, 0), silver), G(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 10), M4(0, 0.03, 0), dk)]),
      bin: mergeGeos([G(new THREE.CylinderGeometry(0.3, 0.27, 0.92, 12), M4(0, 0.46, 0), green), G(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 12), M4(0, 0.96, 0), dk), G(new THREE.CylinderGeometry(0.18, 0.2, 0.12, 10), M4(0, 1.04, 0), dk)]),
      // a bus bench with an advert along the back
      bench: mergeGeos([G(new THREE.BoxGeometry(1.9, 0.09, 0.5), M4(0, 0.45, 0), _c('#3b6a52')), G(new THREE.BoxGeometry(1.9, 0.5, 0.06), M4(0, 0.82, -0.24), _c('#f2efe6')), G(new THREE.BoxGeometry(1.7, 0.36, 0.065), M4(0, 0.82, -0.235), _c('#d64a2a')), G(new THREE.BoxGeometry(0.08, 0.45, 0.5), M4(-0.85, 0.22, 0), _c('#2b2d30')), G(new THREE.BoxGeometry(0.08, 0.45, 0.5), M4(0.85, 0.22, 0), _c('#2b2d30'))]),
      meter: mergeGeos([G(new THREE.CylinderGeometry(0.04, 0.045, 1.15, 6), M4(0, 0.58, 0), _c('#5a5e62')), G(new THREE.BoxGeometry(0.2, 0.3, 0.16), M4(0, 1.28, 0), _c('#8a9096')), G(new THREE.BoxGeometry(0.14, 0.1, 0.02), M4(0, 1.33, 0.085), _c('#1a2a3a'))]),
      // (V115) far off: the air-conditioner (light grey, aged: beige) and the utility cabinet, as plain boxes; close
      // up the photo-scanned models (04e2_realprop.js)
      ac: mergeGeos([G(new THREE.BoxGeometry(0.8, 0.72, 0.36), M4(0, 0.5, 0), _c('#c8cac6')), G(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 12), M4(-0.12, 0.5, 0.18, Math.PI / 2, 0, 0), _c('#2a2c2e'))]),
      acOld: mergeGeos([G(new THREE.BoxGeometry(0.8, 0.72, 0.36), M4(0, 0.5, 0), _c('#a89c84')), G(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 12), M4(-0.12, 0.5, 0.18, Math.PI / 2, 0, 0), _c('#2a2826'))]),
      ubox: mergeGeos([G(new THREE.BoxGeometry(0.92, 1.1, 0.43), M4(0, 0.55, 0), _c('#8d9289'))]),
      cart: mergeGeos([G(new THREE.BoxGeometry(0.58, 0.95, 0.68), M4(0, 0.5, 0), _c('#ffffff')), G(new THREE.BoxGeometry(0.62, 0.05, 0.74), M4(0, 1.0, 0.02), _c('#ffffff')), G(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8), M4(0.24, 0.1, -0.34, 0, 0, Math.PI / 2), dk), G(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8), M4(-0.24, 0.1, -0.34, 0, 0, Math.PI / 2), dk)]),
    };
    const cartCols = [_c('#26292c'), _c('#2a5aa8'), _c('#3f7a3a')];
    Inst.small = {};
    for (const kind of Object.keys(smallGeo)) {
      const list = City.small.filter(s => s.kind === kind);
      const m = new THREE.InstancedMesh(smallGeo[kind], pbrLite(), Math.max(1, list.length));
      list.forEach((s, i) => {
        s.i = i; s.mesh = m; s.base = s.y !== undefined ? s.y : groundBase(s.x, s.z);
        setInst(m, i, s.x, s.base, s.z, s.rot);
        if (kind === 'cart') m.setColorAt(i, cartCols[(s.tint || 0) % 3]);
      });
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.castShadow = true; m.frustumCulled = false;
      Inst.small[kind] = m; scene.add(m); Cull.chunk(m, 'small');
    }
    // (V109: close up, the photo-scanned hydrants and trash cans take their place, 04e2_realprop.js)
    if (typeof RealProp !== 'undefined') RealProp.initNear();
    if (typeof Clutter !== 'undefined') Clutter.initNear();
  },
};
// geometry with vertex colours as one PBRBuilder chunk
function addGeo(pb, geo, col, rm) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 9) pb.tri([p[i], p[i + 1], p[i + 2]], [p[i + 3], p[i + 4], p[i + 5]], [p[i + 6], p[i + 7], p[i + 8]], col, rm);
}
function pbrLite() { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }); }
// a sagging wire between two points: two crossed ribbons
function wire(pb, a, b, sag, col) {
  const n = 8, w = 0.022;
  const P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
  for (let k = 0; k < n; k++) {
    const p0 = P(k / n), p1 = P((k + 1) / n);
    pb.quad([p0[0], p0[1] - w, p0[2]], [p1[0], p1[1] - w, p1[2]], [p1[0], p1[1] + w, p1[2]], [p0[0], p0[1] + w, p0[2]], col, [0.5, 0.4]);
    const dx = p1[0] - p0[0], dz = p1[2] - p0[2], l = Math.hypot(dx, dz) || 1, sx = -dz / l * w, sz = dx / l * w;
    pb.quad([p0[0] - sx, p0[1], p0[2] - sz], [p1[0] - sx, p1[1], p1[2] - sz], [p1[0] + sx, p1[1], p1[2] + sz], [p0[0] + sx, p0[1], p0[2] + sz], col, [0.5, 0.4]);
  }
}
// signal lenses follow the phase; pedestrian heads show the walking figure (white) or the hand (orange). The lenses
// work it out themselves on the GPU (signalLensMaterial): all they need is the clock, within the cycle.
function updateSignals() {
  const C = Signals.CYCLE;
  Signals.U.value = ((Game.time || 0) % C + C) % C;
}
// the lenses' material: the instance colour holds (the signal's offset in its cycle, 1 for an x-axis signal, the lens:
// 0 red, 1 amber, 2 green, 3 the walk sign), and the colour comes from Signals.state's timings (keep them in step)
function signalLensMaterial() {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  m.onBeforeCompile = sh => {
    sh.uniforms.uSigT = Signals.U;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSigT;')
      .replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
{
  float c = mod( uSigT + instanceColor.r, 28.0 );
  // 0 green, 1 amber, 2 red: z-traffic green 0-11, amber 11-14; x-traffic green 15-25, amber 25-27.2
  float st = instanceColor.g > 0.5 ? ( c >= 15.0 && c < 25.0 ? 0.0 : ( c >= 25.0 && c < 27.2 ? 1.0 : 2.0 ) ) : ( c < 11.0 ? 0.0 : ( c < 14.0 ? 1.0 : 2.0 ) );
  float k = instanceColor.b;
  vColor = k > 2.5 ? ( st < 0.5 ? vec3( 1.3, 1.3, 1.25 ) : vec3( 1.4, 0.45, 0.08 ) )
    : k > 1.5 ? ( st < 0.5 ? vec3( 0.15, 1.5, 0.75 ) : vec3( 0.02, 0.07, 0.05 ) )
    : k > 0.5 ? ( st > 0.5 && st < 1.5 ? vec3( 1.7, 0.95, 0.1 ) : vec3( 0.09, 0.07, 0.02 ) )
    : ( st > 1.5 ? vec3( 1.6, 0.08, 0.05 ) : vec3( 0.09, 0.02, 0.02 ) );
}
#endif`);
  };
  m.customProgramCacheKey = () => 'signal-lens';
  return m;
}

// ---------- knocked-over lamp posts, flying street furniture ----------
const Broken = { lamps: [], small: [] };
function breakLamp(lamp, vx, vz) {
  if (lamp.broken) return;
  if (lamp.sig) { lamp.broken = true; lamp.fall = 0; lamp.fallDir = Math.atan2(vx, vz); lamp.col.dead = true; Broken.lamps.push(lamp); return; }
  lamp.broken = true; lamp.fall = 0;
  lamp.fallDir = Math.atan2(vx, vz);
  Broken.lamps.push(lamp);
  const c = City.circles.find(cc => cc.ref === lamp);
  if (c) c.dead = true;
  LampMap.dirty(lamp.x, lamp.z);
}
function breakSmall(s, vx, vz, vy = 4) {
  if (!s.alive) return;
  if (typeof RealProp !== 'undefined') RealProp.t = 0;   // (the close-up model hands back to the flying one at once)
  s.alive = false; s.col.dead = true;
  s.vx = vx * 0.8 + rand(-1, 1); s.vz = vz * 0.8 + rand(-1, 1); s.vy = vy; s.y = 0; s.spin = rand(-8, 8); s.t = 0;
  Broken.small.push(s);
  if (s.kind === 'hydrant') FX.hydrant(s.x, s.z);
}
function updateBrokenProps(dt, px, pz) {
  for (let i = Broken.lamps.length - 1; i >= 0; i--) {
    const l = Broken.lamps[i];
    if (l.sig) { updateBrokenSignal(l, dt, px, pz, i); continue; }
    if (l.fall < 1.48) {
      l.vfall = (l.vfall || 0.4) + dt * 4.5;
      l.fall = Math.min(1.48, l.fall + l.vfall * dt);
      const ax = Math.sin(l.fallDir), az = Math.cos(l.fallDir);
      _q.setFromAxisAngle(_v3.set(az, 0, -ax), l.fall);
      _m4.compose(_s3.set(l.x, l.y || 0, l.z), _q, new THREE.Vector3(1, 1, 1));
      const rot = new THREE.Matrix4().makeRotationY(l.h);
      _m4.multiply(rot);
      Inst.lampPole.setMatrixAt(l.i, _m4); Inst.lampHead.setMatrixAt(l.i, _m4);
      Inst.lampPole.instanceMatrix.needsUpdate = Inst.lampHead.instanceMatrix.needsUpdate = true;
    } else if (d2(l.x, l.z, px, pz) > 330 * 330) {
      // repaired while nobody is looking
      l.broken = false; l.vfall = 0;
      setInst(Inst.lampPole, l.i, l.x, l.y || 0, l.z, l.h, 1, l.low ? 0.6 : 1, l.low ? 0.55 : 1); setInst(Inst.lampHead, l.i, l.x, l.y || 0, l.z, l.h, 1, l.low ? 0.6 : 1, l.low ? 0.55 : 1);
      Inst.lampPole.instanceMatrix.needsUpdate = Inst.lampHead.instanceMatrix.needsUpdate = true;
      const c = City.circles.find(cc => cc.ref === l); if (c) c.dead = false;
      Broken.lamps.splice(i, 1);
      LampMap.dirty(l.x, l.z);
    }
  }
  for (let i = Broken.small.length - 1; i >= 0; i--) {
    const s = Broken.small[i];
    s.t += dt;
    const base = s.base || 0;
    if (s.y > 0 || s.vy > 0) {
      s.vy -= 18 * dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y = Math.max(0, s.y + s.vy * dt);
      if (s.y === 0) { s.vy = 0; s.vx *= 0.5; s.vz *= 0.5; }
      setInst(s.mesh, s.i, s.x, groundBase(s.x, s.z) + s.y, s.z, s.rot + s.t * s.spin, 1, 1, 1, s.t * s.spin * 0.7, 0);
      s.mesh.instanceMatrix.needsUpdate = true;
    } else if (s.t > 6 && s.t < 7) {
      setInst(s.mesh, s.i, s.x, -20, s.z, 0); s.mesh.instanceMatrix.needsUpdate = true; s.t = 7;
    } else if (s.t > 7 && d2(s.col.x, s.col.z, px, pz) > 330 * 330) {
      // put it back where it stood once the player is far away
      s.x = s.col.x; s.z = s.col.z;
      s.alive = true; s.col.dead = false;
      setInst(s.mesh, s.i, s.x, base, s.z, s.rot); s.mesh.instanceMatrix.needsUpdate = true;
      Broken.small.splice(i, 1);
    }
  }
}

// a knocked-down signal pole: it topples, its lights go dark, and it's back once nobody is watching
function updateBrokenSignal(s, dt, px, pz, idx) {
  const sp = Inst.sigPoles, lm = Signals.lenses, i = Signals.list.indexOf(s), by = groundBase(s.x, s.z);
  if (s.fall < 1.45) {
    s.vfall = (s.vfall || 0.3) + dt * 3.8;
    s.fall = Math.min(1.45, s.fall + s.vfall * dt);
    const ax = Math.sin(s.fallDir), az = Math.cos(s.fallDir);
    _q.setFromAxisAngle(_v3.set(az, 0, -ax), s.fall);
    _m4.compose(_s3.set(s.x, by, s.z), _q, new THREE.Vector3(1, 1, 1));
    _m4.multiply(new THREE.Matrix4().makeRotationY(s.rot));
    sp.setMatrixAt(i, _m4); sp.instanceMatrix.needsUpdate = true;
    if (!s.dark) {
      s.dark = true;
      for (let k = s.lens; k <= s.ped; k++) { lm.getMatrixAt(k, _m4); s.lensM = s.lensM || []; s.lensM.push(_m4.clone()); lm.setMatrixAt(k, _m4.makeScale(0, 0, 0)); }
      lm.instanceMatrix.needsUpdate = true;
    }
  } else if (d2(s.x, s.z, px, pz) > 330 * 330) {
    s.broken = false; s.vfall = 0; s.dark = false; s.col.dead = false;
    setInst(sp, i, s.x, by, s.z, s.rot); sp.instanceMatrix.needsUpdate = true;
    if (s.lensM) { s.lensM.forEach((m, k) => lm.setMatrixAt(s.lens + k, m)); s.lensM = null; lm.instanceMatrix.needsUpdate = true; }
    Broken.lamps.splice(idx, 1);
  }
}
