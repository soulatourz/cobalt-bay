// ============================================================
// The barber's (V48): every BARBER on the signs is a real barbershop now. Along one wall a station per chair: a
// framed mirror with its light, a console with the clippers, the spray bottle, a jar of combs and the products;
// heavy hydraulic chairs in leather and chrome; waiting chairs by the window with the magazines; the till, the
// style board, the price list, the shelf of pomades and a TV down the other wall; a wash basin and its chair at
// the back; the striped pole by the door. Hair piles up round a chair as the cuts go on, until someone sweeps.
// The tools (clippers, trimmer, scissors, comb, razor, spray, brush, the hand mirror) and the cape are made here
// too; 10zi_barber.js runs the shop and the chair.
// ============================================================
const BARB = {
  seatTop: 0.53,          // the cushion's top, above the floor
  sitY: 0.07,             // where a sitter's feet are measured from (the seat pose's hips are half a metre up)
  pitch: 1.7,             // from one station to the next
  leathers: ['#5a1c1e', '#161616', '#6e4326', '#1f4a44', '#e6e1d6'],
  names: ['Corner Cuts', 'Fresh Fades', 'Bayside Barbers', 'Uptown Cuts', 'The Chair', 'Sharp & Co.', 'Clean Cuts', 'Harbor Barbers', 'Lucky Fades', 'Kings Row Barbers'],
};
const _brM = new THREE.Matrix4(), _brQ = new THREE.Quaternion(), _brE = new THREE.Euler(), _brV = new THREE.Vector3(), _brS = new THREE.Vector3(1, 1, 1);
// a matrix: at (x, y, z), turned by heading h (and pitch/roll), scaled
function barbM(x, y, z, h = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _brE.set(rx, h, rz, 'YXZ'); _brQ.setFromEuler(_brE); _brV.set(x, y, z); _brS.set(sx, sy, sz);
  return new THREE.Matrix4().compose(_brV, _brQ, _brS);
}
// a box with rounded edges and smooth normals (radius r; n steps across each face)
const _rbCache = new Map();
function roundBox(w, h, d, r, n = 5) {
  const key = [w, h, d, r, n].map(v => v.toFixed(4)).join(',');
  if (_rbCache.has(key)) return _rbCache.get(key);
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const g = new THREE.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, N = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2], v = [0, 0, 0];
  // (the steps bunch up toward the edges, where the rounding is)
  const remap = (c, hf) => { const a = Math.abs(c), k = 1 - r / hf; return Math.sign(c) * hf * (a < 0.5 ? a / 0.5 * k : k + (a - 0.5) / 0.5 * (1 - k)); };
  for (let i = 0; i < P.count; i++) {
    v[0] = remap(P.getX(i), half[0]); v[1] = remap(P.getY(i), half[1]); v[2] = remap(P.getZ(i), half[2]);
    const q = v.map((c, k) => clamp(c, -(half[k] - r), half[k] - r));
    let dx = v[0] - q[0], dy = v[1] - q[1], dz = v[2] - q[2];
    const l = Math.hypot(dx, dy, dz);
    if (l > 1e-7) { dx /= l; dy /= l; dz /= l; P.setXYZ(i, q[0] + dx * r, q[1] + dy * r, q[2] + dz * r); N.setXYZ(i, dx, dy, dz); }
  }
  _rbCache.set(key, g);
  return g;
}
const _cylCache = new Map();
function barbCyl(r0, r1, h, seg = 16, open = false) {
  const key = [r0, r1, h, seg, open].join(',');
  if (!_cylCache.has(key)) _cylCache.set(key, new THREE.CylinderGeometry(r1, r0, h, seg, 1, open));
  return _cylCache.get(key);
}
const _sphCache = new Map();
function barbSph(r, w = 12, h = 8) {
  const key = [r, w, h].join(',');
  if (!_sphCache.has(key)) _sphCache.set(key, new THREE.SphereGeometry(r, w, h));
  return _sphCache.get(key);
}
// a rod from a to b (the cylinder turned to lie along it)
function barbRod(pb, a, b, r, col, rm, seg = 10) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-4;
  _brV.set(dx / L, dy / L, dz / L); _brQ.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _brV);
  const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _brQ, new THREE.Vector3(1, 1, 1));
  pb.geo(barbCyl(r, r, L, seg, true), m, col, rm);
}
const BRM = { chrome: [0.12, 1.0], leather: [0.42, 0.0], rubber: [0.85, 0.0], lacquer: [0.3, 0.0], wood: [0.55, 0.0], stone: [0.22, 0.0], glassy: [0.08, 0.2], plastic: [0.35, 0.0] };

const BarberArt = {
  tex: null, mats: null,
  init() {
    if (this.tex) return;
    this.tex = this.atlas();
    this.mats = {
      art: Interiors.mk('barb-art', this.tex),
      pole: new THREE.MeshStandardMaterial({ map: this.poleTex(), roughness: 0.25, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.12 }),
      poleGlass: new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, depthWrite: false }),
    };
    this.mats.pole.emissiveMap = this.mats.pole.map;
    this.clipTex = this.clippingsTex();
  },
  // ---------- pictures: the style board, the prices, the shelf's labels, the licence, the photos ----------
  atlas() {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
    const g = c.getContext('2d'), R = mulberry32(4848);
    // the style board: eight cuts in profile on cream card, with their names
    g.fillStyle = '#efe7d6'; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = '#1d1d1f'; g.lineWidth = 10; g.strokeRect(5, 5, 1014, 502);
    g.fillStyle = '#1d1d1f'; g.font = '700 46px "Oswald", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('THE CUTS', 512, 58);
    const cuts = [['Low fade', 2], ['Mid fade', 3], ['High fade', 4], ['Skin fade', 5], ['Taper', 1], ['Crop', 6], ['Quiff', 7], ['Waves', 8]];
    cuts.forEach(([nm, k], i) => {
      const cx = 128 + (i % 4) * 256, cy = 190 + Math.floor(i / 4) * 220;
      this.headDraw(g, cx, cy, k);
      g.fillStyle = '#1d1d1f'; g.font = '600 26px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.fillText(nm.toUpperCase(), cx, cy + 96);
    });
    // the prices, on a chalkboard
    const px = 1024;
    g.fillStyle = '#23282a'; g.fillRect(px, 0, 512, 512);
    g.strokeStyle = '#8a6a44'; g.lineWidth = 16; g.strokeRect(px + 8, 8, 496, 496);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(255,255,255,${0.02 + R() * 0.03})`; g.fillRect(px + 16 + R() * 480, 16 + R() * 480, 2 + R() * 10, 1 + R() * 3); }
    g.fillStyle = '#f2efe6'; g.font = '700 44px "Oswald", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('PRICES', px + 256, 66);
    const pr = [['Haircut', '30'], ['Fade', '35'], ['Skin fade', '40'], ['Kids, 12 and under', '20'], ['Line-up', '15'], ['Beard trim', '15'], ['Hot towel shave', '35'], ['Colour', 'from 60'], ['Braids', 'from 180']];
    g.font = '500 27px "Barlow Semi Condensed", Arial, sans-serif';
    pr.forEach(([a, b], i) => { const y = 112 + i * 40; g.textAlign = 'left'; g.fillStyle = '#e8e4da'; g.fillText(a, px + 40, y); g.textAlign = 'right'; g.fillStyle = '#f5c542'; g.fillText('$' + b.replace('from ', ''), px + 472, y); if (b.startsWith('from')) { g.fillStyle = '#b8b2a6'; g.font = '500 18px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('from', px + 472 - g.measureText('$' + b.slice(5)).width - 40, y); g.font = '500 27px "Barlow Semi Condensed", Arial, sans-serif'; } });
    g.fillStyle = '#f2efe6'; g.font = 'italic 600 26px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('Walk-ins welcome', px + 256, 488);
    // the barber's licence, framed
    const lx = 1536;
    g.fillStyle = '#f6f1e2'; g.fillRect(lx, 0, 512, 256);
    g.strokeStyle = '#a8864a'; g.lineWidth = 6; g.strokeRect(lx + 14, 14, 484, 228);
    g.fillStyle = '#2a2a2c'; g.font = '700 30px "Oswald", Arial, sans-serif'; g.fillText('CERTIFICATE OF REGISTRATION', lx + 256, 66);
    g.font = '500 22px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('Licensed to practise as a', lx + 256, 110);
    g.font = 'italic 700 40px Georgia, serif'; g.fillText('Master Barber', lx + 256, 156);
    g.font = '500 18px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('Cobalt Bay Board of Barbering and Cosmetology', lx + 256, 196);
    g.fillStyle = '#b8323a'; g.beginPath(); g.arc(lx + 440, 200, 22, 0, TAU); g.fill();
    // two old photos of the shop, sepia
    for (let k = 0; k < 2; k++) {
      const x0 = 1536 + k * 256, y0 = 256;
      const gr = g.createLinearGradient(x0, y0, x0, y0 + 256); gr.addColorStop(0, '#d8c4a0'); gr.addColorStop(1, '#8a6e4a');
      g.fillStyle = gr; g.fillRect(x0, y0, 256, 256);
      g.fillStyle = 'rgba(60,40,24,0.75)';
      // a chair and a barber's shape
      g.fillRect(x0 + 60, y0 + 150, 70, 14); g.fillRect(x0 + 90, y0 + 164, 12, 50); g.fillRect(x0 + 60, y0 + 90, 14, 60);
      g.beginPath(); g.arc(x0 + 175, y0 + 80, 18, 0, TAU); g.fill(); g.fillRect(x0 + 160, y0 + 98, 32, 90);
      g.beginPath(); g.arc(x0 + 95, y0 + 120, 15, 0, TAU); g.fill();
      g.strokeStyle = '#f2ead8'; g.lineWidth = 12; g.strokeRect(x0 + 6, y0 + 6, 244, 244);
    }
    // the shelf of products: tins of pomade, bottles and jars, label out
    const sy = 512;
    g.fillStyle = '#2a2622'; g.fillRect(0, sy, 1024, 256);
    let x = 6;
    while (x < 1010) {
      const kind = R(), w = kind < 0.35 ? 64 : kind < 0.7 ? 38 : 50, h = kind < 0.35 ? 46 : kind < 0.7 ? 150 : 96;
      const col = ['#14161a', '#c8a050', '#7a1f2a', '#e8e2d4', '#1f3a5a', '#3d5a3a', '#d87a3a', '#f2efe6', '#8a8d92'][Math.floor(R() * 9)];
      const yb = sy + 250;
      g.fillStyle = col; g.fillRect(x, yb - h, w, h);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 3, yb - h + 3, 4, h - 6);
      g.fillStyle = col === '#f2efe6' || col === '#e8e2d4' || col === '#c8a050' ? '#2a2622' : '#f2efe6';
      g.fillRect(x + 5, yb - h * 0.62, w - 10, h * 0.28);
      if (kind >= 0.35) { g.fillStyle = '#1a1a1a'; g.fillRect(x + w * 0.3, yb - h - 10, w * 0.4, 10); }
      x += w + 6 + R() * 8;
    }
    g.fillStyle = '#2a2622'; g.fillRect(0, sy + 254, 1024, 2);
    // magazines (the waiting table) and a calendar
    for (let k = 0; k < 6; k++) {
      const x0 = 1024 + (k % 3) * 170, y0 = 512 + Math.floor(k / 3) * 128;
      g.fillStyle = ['#c8323a', '#1f5fb8', '#f2c12e', '#2a9a6a', '#141416', '#e86a9a'][k]; g.fillRect(x0 + 4, y0 + 4, 162, 120);
      g.fillStyle = '#f2efe6'; g.font = '700 30px "Oswald", Arial, sans-serif'; g.textAlign = 'left'; g.fillText(['STYLE', 'DRIVE', 'COURT', 'GREEN', 'SOUND', 'SHINE'][k], x0 + 12, y0 + 40);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x0 + 12, y0 + 56, 90 + R() * 50, 50);
    }
    // the clippings round a chair: short hairs scattered, thicker in the middle (drawn white, tinted per cut)
    // (the canvas let go once it's on the GPU: GpuOnly.texture, 04ab_light)
    const t = GpuOnly.texture(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  // a head in profile with a cut (k: 1 taper, 2 low, 3 mid, 4 high, 5 skin fade, 6 crop, 7 quiff, 8 waves)
  headDraw(g, cx, cy, k) {
    g.save(); g.translate(cx, cy);
    // the face and neck, looking right
    g.fillStyle = '#c99a78';
    g.beginPath(); g.ellipse(0, 0, 52, 62, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(46, -10); g.lineTo(60, 8); g.lineTo(48, 16); g.fill();                 // the nose
    g.fillRect(-22, 40, 40, 44);                                                                       // the neck
    g.fillStyle = '#b5866a'; g.beginPath(); g.ellipse(-6, 4, 10, 16, 0, 0, TAU); g.fill();            // the ear
    // the hair: on top and down the back, cut away to the fade's line
    const fadeY = { 1: 36, 2: 22, 3: 6, 4: -14, 5: 6, 6: 24, 7: 10, 8: 30 }[k];
    const top = k === 7 ? -92 : k === 6 ? -74 : -70;
    g.fillStyle = '#1e1814';
    g.beginPath();
    g.moveTo(-54, fadeY); g.quadraticCurveTo(-60, -40, -20, top + 4); g.quadraticCurveTo(k === 7 ? 30 : 20, top - 6, k === 7 ? 58 : 44, k === 7 ? -50 : -34);
    g.lineTo(k === 6 ? 40 : 30, k === 6 ? -22 : -30); g.quadraticCurveTo(0, -40, -8, -14); g.lineTo(-30, fadeY - 6); g.closePath(); g.fill();
    // the fade: hatching thinning down to the skin (or to stubble)
    for (let y = fadeY; y < fadeY + 34; y += 2) {
      const a = 1 - (y - fadeY) / 34;
      g.fillStyle = `rgba(30,24,20,${(k === 5 ? 0.7 : 0.85) * a * a})`;
      g.fillRect(-56 + (y - fadeY) * 0.1, y, 40, 2);
    }
    if (k === 8) { g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; for (let r = 14; r < 70; r += 9) { g.beginPath(); g.arc(-14, -54, r, 0.4, 2.6); g.stroke(); } }
    g.restore();
  },
  poleTex() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 64, 256);
    // three bands winding round it: red, white, blue
    g.save(); g.transform(1, 0.5, 0, 1, 0, 0);
    for (let k = -4; k < 8; k++) { g.fillStyle = k % 2 ? '#c8202c' : '#1f3c9a'; g.fillRect(0, k * 64 - 32, 64, 22); }
    g.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1.6);
    return t;
  },
  clippingsTex() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), R = mulberry32(77);
    for (let k = 0; k < 2600; k++) {
      const a = R() * TAU, r = Math.pow(R(), 0.65) * 120, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 2 + R() * 5, d = R() * TAU;
      g.strokeStyle = `rgba(255,255,255,${0.35 + 0.5 * (1 - r / 128)})`; g.lineWidth = 0.8 + R() * 0.7;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l); g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
  // atlas cells as uv rects [u0, v0, u1, v1] (v up)
  uv(x, y, w, h) { return [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024]; },
  // a picture on a wall facing f ('+x', '-x', '+z', '-z'), centred at (x, y, z)
  pic(pb, uv, x, y, z, w, h, f, col = _ic('#ffffff')) {
    const [u0, v0, u1, v1] = uv, hw = w / 2, hh = h / 2;
    let a, b, c, d;
    if (f === '+z') { a = [x - hw, y - hh, z]; b = [x + hw, y - hh, z]; c = [x + hw, y + hh, z]; d = [x - hw, y + hh, z]; }
    else if (f === '-z') { a = [x + hw, y - hh, z]; b = [x - hw, y - hh, z]; c = [x - hw, y + hh, z]; d = [x + hw, y + hh, z]; }
    else if (f === '+x') { a = [x, y - hh, z + hw]; b = [x, y - hh, z - hw]; c = [x, y + hh, z - hw]; d = [x, y + hh, z + hw]; }
    else { a = [x, y - hh, z - hw]; b = [x, y - hh, z + hw]; c = [x, y + hh, z + hw]; d = [x, y + hh, z - hw]; }
    pb.quad(a, b, c, d, col, [0.6, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  },

  // ---------- the chair: chrome base and column, the pump, a deep leather seat and back, arms, the footrest ----------
  // (cx, cz) on the floor, facing h; built into pb in the room's frame
  chair(pb, cx, cz, h, leatherHex) {
    const F = IN_F, L = _ic(leatherHex), Ld = L.clone().multiplyScalar(0.6), C = _ic('#d4d8dc'), K = _ic('#141414');
    const M = (x, y, z, rx = 0, rz = 0) => { const s = Math.sin(h), c = Math.cos(h); return barbM(cx + x * c + z * s, F + y, cz - x * s + z * c, h, rx, rz); };
    pb.geo(barbCyl(0.3, 0.3, 0.012, 28), M(0, 0.006, 0), K, BRM.rubber);
    pb.geo(barbCyl(0.29, 0.27, 0.035, 28), M(0, 0.03, 0), C, BRM.chrome);
    pb.geo(barbCyl(0.095, 0.085, 0.1, 18), M(0, 0.1, 0), K, BRM.rubber);                    // the boot round the ram
    pb.geo(barbCyl(0.07, 0.07, 0.2, 18), M(0, 0.24, 0), C, BRM.chrome);
    pb.geo(roundBox(0.05, 0.022, 0.2, 0.008), M(0.16, 0.07, -0.12, 0.25), C, BRM.chrome);   // the pump pedal
    pb.geo(roundBox(0.42, 0.05, 0.4, 0.02), M(0, 0.36, -0.01), C, BRM.chrome);              // under the seat
    // the seat: a deep cushion with a rolled front, piped round the edge
    pb.geo(roundBox(0.54, 0.14, 0.5, 0.055, 6), M(0, 0.455, 0), L, BRM.leather);
    pb.geo(roundBox(0.555, 0.02, 0.515, 0.01), M(0, 0.405, 0), Ld, BRM.leather);
    // the back, leaning back a little, buttoned; the headrest on its post
    pb.geo(roundBox(0.52, 0.66, 0.11, 0.05, 6), M(0, 0.86, -0.25, -0.2), L, BRM.leather);
    pb.geo(roundBox(0.54, 0.68, 0.03, 0.012), M(0, 0.86, -0.305, -0.2), _ic('#1a1a1c'), BRM.lacquer);
    pb.geo(roundBox(0.552, 0.012, 0.035, 0.005), M(0, 0.86 + 0.335, -0.305 - 0.067, -0.2), C, BRM.chrome);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const bx = (i - 1) * 0.15, by = 0.68 + j * 0.17;
      pb.geo(barbSph(0.011, 8, 6), M(bx, by, -0.19 - (by - 0.86) * 0.2), Ld, BRM.leather);
    }
    pb.geo(barbCyl(0.012, 0.012, 0.16, 8), M(0, 1.23, -0.33, -0.2), C, BRM.chrome);
    pb.geo(roundBox(0.3, 0.12, 0.1, 0.045, 5), M(0, 1.32, -0.35, -0.2), L, BRM.leather);
    // the arms: chrome uprights, padded tops with a scrolled front
    for (const sx of [-1, 1]) {
      barbRodL(pb, M, [sx * 0.3, 0.39, 0.16], [sx * 0.31, 0.63, 0.16], 0.014, C);
      barbRodL(pb, M, [sx * 0.3, 0.39, -0.17], [sx * 0.31, 0.63, -0.17], 0.014, C);
      pb.geo(roundBox(0.075, 0.055, 0.47, 0.024, 5), M(sx * 0.31, 0.66, -0.01), L, BRM.leather);
      pb.geo(barbSph(0.032, 12, 8), M(sx * 0.31, 0.655, 0.235), C, BRM.chrome);
    }
    // the footrest: a chrome stem down to a ribbed plate
    barbRodL(pb, M, [0, 0.36, 0.18], [0, 0.17, 0.43], 0.014, C);
    pb.geo(roundBox(0.38, 0.024, 0.15, 0.01), M(0, 0.16, 0.46, 0.08), C, BRM.chrome);
    for (let k = 0; k < 5; k++) pb.geo(roundBox(0.34, 0.006, 0.012, 0.003), M(0, 0.175 + k * 0.0, 0.405 + k * 0.025, 0.08), K, BRM.rubber);
  },
  // a waiting chair: chrome frame, a buttoned leather seat and back
  waitChair(pb, cx, cz, h, leatherHex) {
    const F = IN_F, L = _ic(leatherHex), C = _ic('#c8ccd0');
    const M = (x, y, z, rx = 0) => { const s = Math.sin(h), c = Math.cos(h); return barbM(cx + x * c + z * s, F + y, cz - x * s + z * c, h, rx); };
    for (const sx of [-1, 1]) {
      barbRodL(pb, M, [sx * 0.24, 0.0, 0.2], [sx * 0.24, 0.44, 0.2], 0.011, C);
      barbRodL(pb, M, [sx * 0.24, 0.0, -0.2], [sx * 0.24, 0.85, -0.22], 0.011, C);
      barbRodL(pb, M, [sx * 0.24, 0.6, 0.2], [sx * 0.24, 0.6, -0.21], 0.01, C);
      barbRodL(pb, M, [sx * 0.24, 0.44, 0.2], [sx * 0.24, 0.6, 0.2], 0.01, C);
    }
    pb.geo(roundBox(0.5, 0.09, 0.44, 0.035, 5), M(0, 0.47, 0), L, BRM.leather);
    pb.geo(roundBox(0.46, 0.36, 0.06, 0.028, 5), M(0, 0.7, -0.22, -0.12), L, BRM.leather);
  },
  // the station by a chair: a console with drawers and a stone top, a framed mirror with a light over it, the tools
  // (along the wall x = 0, facing +x, centred at z)
  station(B, z, R, wood) {
    const pb = B.pb, F = IN_F, Wd = _ic(wood), Wk = Wd.clone().multiplyScalar(0.7), St = _ic('#eceae4'), C = _ic('#c8ccd0'), K = _ic('#141416');
    pb.box(0.02, 0.48, F, F + 0.86, z - 0.52, z + 0.52, Wd, BRM.wood);
    pb.box(0.0, 0.5, F + 0.86, F + 0.9, z - 0.55, z + 0.55, St, BRM.stone);
    for (let k = 0; k < 3; k++) {
      pb.box(0.48, 0.485, F + 0.08 + k * 0.26, F + 0.3 + k * 0.26, z - 0.48, z - 0.02, Wk, BRM.wood);
      pb.box(0.48, 0.485, F + 0.08 + k * 0.26, F + 0.3 + k * 0.26, z + 0.02, z + 0.48, Wk, BRM.wood);
      pb.geo(roundBox(0.012, 0.012, 0.12, 0.005), barbM(0.495, F + 0.26 + k * 0.26, z - 0.25), C, BRM.chrome);
      pb.geo(roundBox(0.012, 0.012, 0.12, 0.005), barbM(0.495, F + 0.26 + k * 0.26, z + 0.25), C, BRM.chrome);
    }
    // the mirror in its frame, and its light
    pb.box(0.0, 0.05, F + 0.98, F + 2.2, z - 0.44, z + 0.44, K, BRM.lacquer);
    (B.bmr || B.mr).quad([0.055, F + 1.03, z + 0.39], [0.055, F + 1.03, z - 0.39], [0.055, F + 2.15, z - 0.39], [0.055, F + 2.15, z + 0.39], _ic('#ffffff'), [0.02, 1]);
    pb.box(0.0, 0.16, F + 2.24, F + 2.3, z - 0.4, z + 0.4, K, BRM.lacquer);
    B.gl.box(0.02, 0.15, F + 2.222, F + 2.24, z - 0.37, z + 0.37, _ic('#fff2dc').multiplyScalar(2.4), [1, 0], true);
    // on the counter: clippers in their stand, a trimmer, the spray bottle, the jar of combs, pomade, towels
    const T = F + 0.9;
    pb.geo(roundBox(0.09, 0.05, 0.07, 0.012), barbM(0.3, T + 0.025, z - 0.36), K, BRM.plastic);
    pb.geo(roundBox(0.035, 0.12, 0.05, 0.016), barbM(0.3, T + 0.1, z - 0.36, 0, -0.05), _ic('#1a1a1c'), BRM.lacquer);
    pb.geo(roundBox(0.03, 0.11, 0.035, 0.012), barbM(0.34, T + 0.06, z - 0.22, 0, 0.12), _ic(R() < 0.5 ? '#c8a050' : '#b8bcc0'), BRM.chrome);
    pb.geo(barbCyl(0.034, 0.034, 0.16, 14), barbM(0.3, T + 0.08, z - 0.05), _ic('#2a6ab8'), BRM.glassy);
    pb.geo(roundBox(0.03, 0.06, 0.05, 0.01), barbM(0.3, T + 0.19, z - 0.05), K, BRM.plastic);
    pb.geo(barbCyl(0.045, 0.045, 0.2, 16), barbM(0.27, T + 0.1, z + 0.12), _ic('#3a9ad8'), BRM.glassy);    // the jar of blue disinfectant
    for (let k = 0; k < 4; k++) pb.geo(roundBox(0.006, 0.17, 0.03, 0.002), barbM(0.26 + (k % 2) * 0.02, T + 0.2, z + 0.1 + k * 0.012, 0, 0.1 * (k - 1.5)), K, BRM.plastic);
    for (let k = 0; k < 3; k++) pb.geo(barbCyl(0.038, 0.038, 0.035, 16), barbM(0.18 + k * 0.08, T + 0.018, z + 0.32), _ic(['#14161a', '#c8a050', '#7a1f2a'][k]), BRM.lacquer);
    for (let k = 0; k < 3; k++) pb.geo(roundBox(0.2, 0.035, 0.14, 0.012), barbM(0.3, T + 0.018 + k * 0.034, z + 0.46), _ic('#f4f2ec'), BRM.rubber);
  },
  // a wash basin on its pedestal against the back wall, the reclining chair before it (facing +z), at x
  wash(pb, x, D, leatherHex) {
    const F = IN_F, Wt = _ic('#f2f0ea'), C = _ic('#c8ccd0'), L = _ic(leatherHex), K = _ic('#141416');
    const z0 = -D;
    pb.box(x - 0.32, x + 0.32, F, F + 0.62, z0 + 0.02, z0 + 0.42, _ic('#2a2c30'), BRM.lacquer);
    pb.geo(roundBox(0.62, 0.22, 0.48, 0.08, 6), barbM(x, F + 0.74, z0 + 0.3), Wt, [0.15, 0]);
    pb.geo(roundBox(0.44, 0.02, 0.3, 0.06, 5), barbM(x, F + 0.851, z0 + 0.3), _ic('#c8ccd0'), [0.1, 0.2]);    // the bowl, its water line
    barbRodL(pb, (a, b, c) => barbM(a, b, c), [x, F + 0.84, z0 + 0.06], [x, F + 1.0, z0 + 0.12], 0.012, C);
    barbRodL(pb, (a, b, c) => barbM(a, b, c), [x, F + 1.0, z0 + 0.12], [x, F + 0.98, z0 + 0.22], 0.01, C);
    pb.box(x - 0.6, x + 0.6, F + 1.25, F + 1.27, z0 + 0.02, z0 + 0.3, _ic('#d8d4cc'), BRM.stone);     // a shelf of shampoos over it
    for (let k = 0; k < 6; k++) pb.geo(barbCyl(0.03, 0.03, 0.18 + (k % 3) * 0.03, 12), barbM(x - 0.48 + k * 0.19, F + 1.27 + 0.1, z0 + 0.16), _ic(['#f2efe6', '#1f3a5a', '#3d5a3a', '#c8a050', '#7a1f2a', '#141416'][k]), BRM.glassy);
    // the chair: low, its back reclined toward the basin
    const cz = z0 + 1.0;
    pb.geo(roundBox(0.56, 0.4, 0.5, 0.05), barbM(x, F + 0.2, cz), K, BRM.lacquer);
    pb.geo(roundBox(0.56, 0.12, 0.52, 0.05, 6), barbM(x, F + 0.46, cz), L, BRM.leather);
    pb.geo(roundBox(0.54, 0.6, 0.1, 0.05, 6), barbM(x, F + 0.74, cz - 0.32, 0, 0.55), L, BRM.leather);
  },
  // ---------- the room ----------
  fit(B, W, D, R, s, f) {
    this.init();
    const pb = B.pb, F = IN_F;
    const leather = BARB.leathers[Math.floor(R() * BARB.leathers.length)];
    const wood = ['#3a2a1e', '#1c1c1e', '#6a4a2e', '#e8e4dc'][Math.floor(R() * 4)];
    f.floor = 'tile'; f.wall = R() < 0.5 ? '#ece9e2' : '#e2e6e4'; f.lights = 'panel'; f.lightK = 2.5; f.base = '#1a1a1c';
    const art = f.barbArt = new PBRBuilder();
    B.bmr = f.barbMir = new PBRBuilder();      // (the stations' mirrors: one wall, one reflection while you're inside)
    // the stations and their chairs down the left wall, from the back
    const chairs = [];
    for (let z = -D + 1.3; z <= -2.35 + 1e-6 && chairs.length < 4; z += BARB.pitch) {
      this.station(B, z, R, wood);
      const cx = 1.2;
      this.chair(pb, cx, z, -Math.PI / 2, leather);
      // the clippings round it (a decal, filled in as the day goes)
      chairs.push({ x: cx, z, h: -Math.PI / 2, mirror: { x: 0.06, y: F + 1.6, z }, k: chairs.length });
    }
    if (!chairs.length) { const z = -Math.min(D - 1.2, 2.4); this.station(B, z, R, wood); this.chair(pb, 1.2, z, -Math.PI / 2, leather); chairs.push({ x: 1.2, z, h: -Math.PI / 2, mirror: { x: 0.06, y: F + 1.6, z }, k: 0 }); }
    // a dark wainscot round the other walls
    const wsc = _ic(wood).multiplyScalar(0.85);
    pb.box(W - 0.03, W, F, F + 1.05, -D, -0.3, wsc, BRM.wood);
    pb.box(0, W, F, F + 1.05, -D, -D + 0.03, wsc, BRM.wood);
    pb.box(W - 0.05, W, F + 1.05, F + 1.08, -D, -0.3, _ic('#d8d0c0'), BRM.wood);
    pb.box(0, W, F + 1.05, F + 1.08, -D, -D + 0.05, _ic('#d8d0c0'), BRM.wood);
    // the waiting chairs by the window, with a low table of magazines
    const waits = [];
    const xEnd = W - IN_DOOR_W - 0.45;
    for (let x = 0.45; x < xEnd - 0.2; x += 0.62) {
      if (waits.length === 2 && x + 0.3 < xEnd) { FK.table(pb, x, -0.78, 0.46, 0.4, '#2a2c30', '#c8ccd0', false, 0.42); art.quad([x - 0.17, F + 0.426, -0.65], [x + 0.17, F + 0.426, -0.65], [x + 0.17, F + 0.426, -0.91], [x - 0.17, F + 0.426, -0.91], _ic('#ffffff'), [0.6, 0], ...this.quv(this.uv(1194, 512, 170, 128))); x += 0.56; continue; }
      this.waitChair(pb, x, -0.8, Math.PI, leather);
      waits.push({ x, z: -0.82, h: Math.PI });
    }
    for (const w of waits) f.seats.push({ x: w.x, z: w.z, h: w.h, talk: true, barbWait: true });
    // down the right wall: the style board by the door, the till, the shelf of products under the TV
    this.pic(art, this.uv(0, 0, 1024, 512), W - 0.012, F + 1.72, -1.25, 1.3, 0.65, '-x');
    pb.box(W - 0.01, W - 0.002, F + 1.36, F + 2.08, -1.94, -0.56, _ic('#1d1d1f'), BRM.lacquer);
    const tz0 = -Math.min(D - 1.2, 3.0), tz1 = tz0 + 0.95;
    pb.box(W - 0.55, W, F, F + 1.02, tz0, tz1, _ic(wood), BRM.wood);
    pb.box(W - 0.6, W, F + 1.02, F + 1.06, tz0 - 0.03, tz1 + 0.03, _ic('#eceae4'), BRM.stone);
    pb.geo(roundBox(0.24, 0.1, 0.2, 0.02), barbM(W - 0.32, F + 1.11, tz0 + 0.3), _ic('#1a1a1c'), BRM.plastic);       // the till
    pb.geo(roundBox(0.2, 0.14, 0.02, 0.01), barbM(W - 0.32, F + 1.2, tz0 + 0.24, -Math.PI / 2, -0.4), _ic('#141416'), BRM.glassy);
    B.gl.quad([W - 0.4, F + 1.14, tz0 + 0.23], [W - 0.24, F + 1.14, tz0 + 0.23], [W - 0.24, F + 1.26, tz0 + 0.27], [W - 0.4, F + 1.26, tz0 + 0.27], _ic('#9ad0ff').multiplyScalar(0.8), [1, 0]);
    pb.geo(roundBox(0.08, 0.13, 0.04, 0.012), barbM(W - 0.48, F + 1.12, tz0 + 0.62, -Math.PI / 2, 0.3), _ic('#202226'), BRM.plastic);   // the card reader
    pb.geo(barbCyl(0.06, 0.05, 0.16, 16), barbM(W - 0.45, F + 1.14, tz1 - 0.15), _ic('#dfe6ea'), BRM.glassy);       // a jar of mints
    this.pic(art, this.uv(1024, 0, 512, 512), W - 0.012, F + 1.72, tz0 + 0.48, 0.8, 0.8, '-x');
    this.pic(art, this.uv(1536, 0, 512, 256), W - 0.012, F + 1.55, tz1 + 0.75, 0.62, 0.31, '-x');
    const shz0 = tz1 + 0.3, shz1 = Math.min(-0.55, shz0 + 1.2);
    if (D > 5.5) {
      // the shelf of products further back, the TV over it
      const sz0 = -D + 1.85, sz1 = Math.min(tz0 - 0.25, sz0 + 1.4);
      if (sz1 > sz0 + 0.6) {
        for (let k = 0; k < 3; k++) {
          pb.box(W - 0.3, W, F + 0.95 + k * 0.32, F + 0.97 + k * 0.32, sz0, sz1, _ic('#d8dde0'), BRM.glassy);
          this.pic(art, this.uv(0, 512, 1024, 256), W - 0.16, F + 0.97 + k * 0.32 + 0.12, (sz0 + sz1) / 2, sz1 - sz0 - 0.04, 0.25, '-x');
        }
        wallPic(B.ar, ATLAS_CELL.tvSport, W - 0.062, F + 2.25, (sz0 + sz1) / 2, sz1 - sz0 - 0.12, 0.58, '-x');
        pb.box(W - 0.06, W, F + 1.92, F + 2.58, sz0 + 0.02, sz1 - 0.02, _ic('#0e0e10'), BRM.lacquer);
      }
    }
    // the wash basin at the back, in the right-hand corner; the door to the back room beside it
    const wx = Math.min(W - 0.8, Math.max(2.6, W - 0.9));
    if (W > 3.9) this.wash(pb, wx, D, leather);
    pb.box(W * 0.45 - 0.45, W * 0.45 + 0.45, F, F + 2.1, -D, -D + 0.04, _ic('#3a3d42'), BRM.lacquer);
    pb.geo(barbSph(0.03), barbM(W * 0.45 + 0.32, F + 1.02, -D + 0.07), _ic('#c8ccd0'), BRM.chrome);
    // a broom against the wall by the back
    barbRodL(pb, (a, b, c) => barbM(a, b, c), [W * 0.45 - 0.7, F + 0.12, -D + 0.08], [W * 0.45 - 0.62, F + 1.35, -D + 0.05], 0.013, _ic('#a8845a'));
    pb.geo(roundBox(0.3, 0.12, 0.05, 0.02), barbM(W * 0.45 - 0.7, F + 0.07, -D + 0.1), _ic('#c83a3a'), BRM.plastic);
    // a plant by the window
    FK.plant(pb, Math.max(0.35, xEnd - 0.1), -0.45, 1.2);
    // the pole outside, on the pier by the door
    f.pole = { x: W + 0.24, z: 0.3 };
    f.spots.push({ x: W - 0.95, z: tz0 + 0.45, r: 1.35, text: () => Barber.promptText(), fn: (sp, shop) => Barber.walkIn(shop) });
    for (let i = 0; i < chairs.length; i++) f.staff.push({ x: chairs[i].x + 0.75, z: chairs[i].z + 0.45, h: -Math.PI / 2 - 0.6, role: 'barber', look: this.barberLook(R) });
    f.barber = { chairs, waits, till: { x: W - 0.95, z: tz0 + 0.45, h: Math.PI / 2 }, wash: W > 3.9 ? { x: wx, z: -D + 1.0, h: 0, y: 0.06 } : null, door: { x: W - IN_DOOR_W / 2, z: -0.5 }, leather, name: BARB.names[Math.floor(R() * BARB.names.length)], W, D };
    f.after = rec => this.after(rec);
  },
  quv(uv) { const [u0, v0, u1, v1] = uv; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; },
  // a barber in a smock: dark, or a white tunic; tattoos on many
  barberLook(R) {
    const tunic = R() < 0.3;
    return { fem: R() < 0.25, shirt: tunic ? '#f2efe6' : '#16171a', collar: tunic, topKind: tunic ? 1 : 2, sleeve: tunic ? 0.22 : 0.24, neck: tunic ? 3.08 : 0.06, phone: false, carry: null, backpack: false, hat: false, glasses: false, jacket: false,
      skirt: null, dress: false, shorts: false, pants: R() < 0.6 ? '#1a1a1e' : '#2a3a5a', bottomKind: R() < 0.5 ? 0 : 1, hoodie: false, pattern: 0, sleeveless: false };
  },
  // what the fit couldn't build into the shared meshes: the pictures in the barber's own atlas, the clippings, the pole
  after(rec) {
    const f = rec.fit;
    if (f.barbArt && f.barbArt.p.length) {
      const m = new THREE.Mesh(f.barbArt.build(), this.mats.art); m.receiveShadow = true; rec.group.add(m);
    }
    if (f.barbMir && f.barbMir.p.length) { const m = new THREE.Mesh(f.barbMir.build(), Interiors.mats.mirror); rec.group.add(m); f.mirMesh = m; }
    // clippings round each chair (their colour the last cut's)
    f.clips = f.barber.chairs.map(c => {
      const mat = new THREE.MeshStandardMaterial({ map: this.clipTex, transparent: true, opacity: 0, depthWrite: false, roughness: 0.8, color: 0x1a1612, polygonOffset: true, polygonOffsetFactor: -2 });
      mat.userData.own = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), mat);
      m.rotation.x = -Math.PI / 2; m.position.set(c.x + 0.05, IN_F + 0.004, c.z); m.renderOrder = 1;
      rec.group.add(m);
      return m;
    });
    // the pole: a glass tube with the stripes turning inside, capped in chrome
    const P = f.pole, g = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.86, 28, 1, true), this.mats.pole);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.097, 0.097, 0.88, 28, 1, true), this.mats.poleGlass);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.108, 18, 10, 0, TAU, 0, Math.PI / 2), Interiors.mats.mirror);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.1, 22), Interiors.mats.mirror);
    tube.position.y = 0.53; glass.position.y = 0.53; cap.position.y = 0.97; base.position.y = 0.05;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), Interiors.mats.mirror); arm.position.set(0, 0.62, -0.17);
    const arm2 = arm.clone(); arm2.position.y = 0.16;
    g.add(tube, glass, cap, base, arm, arm2); g.position.set(P.x, IN_F + 1.62, P.z);
    rec.group.add(g);
    f.poleMesh = tube;
    tube.material.userData.own = false;
  },
  // ---------- the tools and the cape ----------
  toolGeos: null,
  tools() {
    if (this.toolGeos) return this.toolGeos;
    const G = {}, K = _ic('#18181a'), C = _ic('#d4d8dc'), Gd = _ic('#c8a050');
    const mk = fn => { const b = new PBRBuilder(); fn(b); return b.build(); };
    // (each held along -y from the grip, as a hand holds it; the business end at the far end)
    G.clippers = mk(b => {
      b.geo(roundBox(0.048, 0.13, 0.036, 0.016, 5), barbM(0, -0.075, 0), K, BRM.lacquer);
      b.geo(roundBox(0.05, 0.012, 0.022, 0.004), barbM(0, -0.145, 0.004), C, BRM.chrome);
      for (let k = 0; k < 9; k++) b.box(-0.022 + k * 0.0055, -0.019 + k * 0.0055, -0.158, -0.15, -0.004, 0.012, C, BRM.chrome);
      b.geo(barbCyl(0.006, 0.006, 0.05, 8), barbM(0, -0.0, 0), K, BRM.rubber);
    });
    G.trimmer = mk(b => {
      b.geo(roundBox(0.03, 0.12, 0.026, 0.012, 5), barbM(0, -0.07, 0), Gd, BRM.chrome);
      b.geo(roundBox(0.032, 0.008, 0.012, 0.003), barbM(0, -0.134, 0.004), C, BRM.chrome);
    });
    G.scissors = mk(b => {
      b.geo(new THREE.TorusGeometry(0.014, 0.0035, 6, 14), barbM(-0.012, -0.012, 0), K, BRM.plastic);
      b.geo(new THREE.TorusGeometry(0.012, 0.0035, 6, 14), barbM(0.014, -0.016, 0), K, BRM.plastic);
      b.geo(roundBox(0.006, 0.12, 0.002, 0.0009), barbM(-0.004, -0.09, 0.001, 0, 0.04), C, BRM.chrome);
      b.geo(roundBox(0.006, 0.12, 0.002, 0.0009), barbM(0.004, -0.09, -0.001, 0, -0.04), C, BRM.chrome);
    });
    G.comb = mk(b => {
      b.geo(roundBox(0.014, 0.18, 0.004, 0.0015), barbM(-0.008, -0.08, 0), K, BRM.plastic);
      for (let k = 0; k < 22; k++) b.box(0.0, 0.016, -0.165 + k * 0.0075, -0.162 + k * 0.0075, -0.0015, 0.0015, K, BRM.plastic);
    });
    G.razor = mk(b => {
      b.geo(roundBox(0.016, 0.11, 0.008, 0.004), barbM(0, -0.05, 0), K, BRM.lacquer);
      b.geo(roundBox(0.022, 0.08, 0.0025, 0.001), barbM(0.004, -0.13, 0), C, BRM.chrome);
    });
    G.spray = mk(b => {
      b.geo(barbCyl(0.033, 0.033, 0.15, 16), barbM(0, -0.02, 0.02), _ic('#2a6ab8'), BRM.glassy);
      b.geo(roundBox(0.03, 0.055, 0.05, 0.01), barbM(0, 0.07, 0.02), K, BRM.plastic);
      b.geo(roundBox(0.012, 0.035, 0.012, 0.004), barbM(0, 0.04, 0.05), K, BRM.plastic);
    });
    G.brush = mk(b => {
      b.geo(barbCyl(0.012, 0.012, 0.1, 10), barbM(0, -0.04, 0), _ic('#a8845a'), BRM.wood);
      b.geo(barbSph(0.04, 14, 10), barbM(0, -0.12, 0, 0, 0, 1, 1.15, 1), _ic('#e8d8b8'), BRM.rubber);
    });
    G.handMirror = mk(b => {
      b.geo(barbCyl(0.012, 0.012, 0.11, 10), barbM(0, -0.05, 0), K, BRM.lacquer);
      b.geo(barbCyl(0.09, 0.09, 0.012, 28), barbM(0, -0.19, 0, 0, Math.PI / 2, 1, 1, 1.25), K, BRM.lacquer);
      b.geo(barbCyl(0.083, 0.083, 0.004, 28), barbM(0, -0.19, 0.0065, 0, Math.PI / 2, 1, 1, 1.25), _ic('#ffffff'), [0.02, 1]);
    });
    G.dryer = mk(b => {
      b.geo(roundBox(0.03, 0.12, 0.034, 0.012), barbM(0, -0.05, 0), K, BRM.plastic);
      b.geo(barbCyl(0.042, 0.036, 0.16, 16), barbM(0, -0.13, 0.06, 0, Math.PI / 2), K, BRM.plastic);
    });
    G.brushColour = mk(b => {
      b.geo(roundBox(0.012, 0.15, 0.006, 0.002), barbM(0, -0.07, 0), K, BRM.plastic);
      b.geo(roundBox(0.03, 0.025, 0.01, 0.003), barbM(0, -0.155, 0), _ic('#e8e2d4'), BRM.rubber);
    });
    this.toolGeos = G;
    return G;
  },
  makeTool(name) {
    const m = new THREE.Mesh(this.tools()[name], Interiors.mats.solid);
    m.castShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false;
    return m;
  },
  // the cape: from the collar over the shoulders and down over the lap to the knees, a little longer at the sides;
  // in the sitter's frame (the neck at the origin, facing +z), the neck strip white at the top
  capeGeo() {
    if (this._cape) return this._cape;
    const na = 40, nr = 12, P = [], N = [], U = [], C = [], I = [];
    for (let j = 0; j <= nr; j++) {
      const t = j / nr;
      for (let i = 0; i <= na; i++) {
        const a = i / na * TAU + Math.PI, s = Math.sin(a), c = Math.cos(a);   // a π: the front (the seam's at the back)
        const front = Math.max(0, c), side = Math.abs(s), back = Math.max(0, -c);
        // the radius out from the neck, and how far down, down the cape
        // (the collar round the base of the neck; out over the shoulders, which are only a few centimetres lower
        // and nearly 30 cm out; then down over the arms and the chest)
        const rTop = 0.072 + 0.01 * side;
        const shR = 0.18 + 0.12 * side, shY = -0.028 - 0.035 * front - 0.02 * back;
        const k = smooth01(t / 0.25);
        const r = t < 0.25 ? lerp(rTop, shR, k) : shR + (t - 0.25) / 0.75 * (0.07 * side + 0.05 * back + 0.04 * front);
        const y = t < 0.25 ? lerp(0.012, shY, k) - 0.012 * Math.sin(k * Math.PI) * 0 : shY - (t - 0.25) / 0.75 * (0.5 * (1 - front) + 0.16 * front);
        // over the lap: the front runs out forward toward the knees once past the chest
        const lap = front * smooth01((t - 0.45) / 0.55) * 0.42;
        const x = s * r, z = c * r + lap, yy = y - front * smooth01((t - 0.5) / 0.5) * 0.02 + front * lap * 0.05;
        P.push(x, yy, z); U.push(i / na, t);
        const strip = t < 0.06 ? 1 : 0;
        C.push(strip ? 0.95 : 1, strip ? 0.95 : 1, strip ? 0.95 : 1);
      }
    }
    for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + 1, c2 = a + na + 1, d = c2 + 1; I.push(a, c2, b, b, c2, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I); g.computeVertexNormals();
    this._cape = g;
    return g;
  },
  capeMat(col) {
    const tex = this._capeTex || (this._capeTex = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 64);
      g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 4);                       // the neck strip
      g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < 256; x += 8) g.fillRect(x, 4, 1, 60);   // folds' pinstripe
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
    })());
    const m = new THREE.MeshStandardMaterial({ color: col, map: tex, roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
    m.userData.own = true;
    return m;
  },
};
// a rod from a to b given in a chair's local frame (M places local points)
function barbRodL(pb, M, a, b, r, col) {
  const A = new THREE.Vector3(0, 0, 0).applyMatrix4(M(a[0], a[1], a[2])), Bv = new THREE.Vector3(0, 0, 0).applyMatrix4(M(b[0], b[1], b[2]));
  barbRod(pb, [A.x, A.y, A.z], [Bv.x, Bv.y, Bv.z], r, col, BRM.chrome, 10);
}

// ---------- the mirrors: while you're in a barbershop its wall of mirrors really reflects the room ----------
// (one planar reflection for the whole wall: the room drawn again from the camera's mirror image, into a texture
// the mirrors show; everything behind the wall clipped away)
const _mr = { v: new THREE.Vector3(), c: new THREE.Vector3(), t: new THREE.Vector3(), l: new THREE.Vector3(), R: new THREE.Matrix4(), pl: new THREE.Plane(), q: new THREE.Vector4(), cp: new THREE.Vector4() };
const BarberMirror = {
  rt: null, mat: null, cam: null, rec: null, TM: new THREE.Matrix4(),
  init() {
    if (this.rt) return;
    this.rt = new THREE.WebGLRenderTarget(768, 432, { type: THREE.HalfFloatType });
    this.cam = new THREE.PerspectiveCamera();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tMir: { value: this.rt.texture }, uTM: { value: this.TM }, uTint: { value: new THREE.Color(0.84, 0.88, 0.89) } },
      vertexShader: 'uniform mat4 uTM; varying vec4 vUv; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vUv = uTM * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform sampler2D tMir; uniform vec3 uTint; varying vec4 vUv; void main() { gl_FragColor = vec4(texture2DProj(tMir, vUv).rgb * uTint, 1.0); }',
    });
  },
  // the barbershop you're in, if any
  update() {
    const s = Interiors.inside, rec = s && Interiors.built.get(s.id);
    const want = rec && rec.fit.barber && rec.fit.mirMesh && Save.d.settings.quality !== 'low' ? rec : null;
    if (want === this.rec) return;
    if (this.rec && this.rec.fit.mirMesh) this.rec.fit.mirMesh.material = Interiors.mats.mirror;
    this.rec = want;
    if (!want) return;
    this.init();
    want.fit.mirMesh.material = this.mat;
    const T = s.W, p0 = want.toW(0.055, -1);
    this.n = new THREE.Vector3(T.tx, 0, T.tz).normalize(); this.p0 = new THREE.Vector3(p0[0], 1.5, p0[1]);
  },
  // (from Post.render, before the main view)
  render() {
    const rec = this.rec; if (!rec || !rec.fit.mirMesh || !rec.group.parent) return;
    const K = _mr, n = this.n, P0 = this.p0, vc = this.cam;
    const cw = K.c.setFromMatrixPosition(camera.matrixWorld);
    if (K.v.subVectors(P0, cw).dot(n) > 0) return;                 // (behind the wall: nothing to see)
    K.v.reflect(n).negate().add(P0);
    K.R.extractRotation(camera.matrixWorld);
    K.l.set(0, 0, -1).applyMatrix4(K.R).add(cw);
    K.t.subVectors(P0, K.l).reflect(n).negate().add(P0);
    vc.position.copy(K.v); vc.up.set(0, 1, 0).applyMatrix4(K.R).reflect(n); vc.lookAt(K.t);
    vc.far = 40; vc.near = camera.near;
    vc.updateMatrixWorld();
    vc.projectionMatrix.copy(camera.projectionMatrix);
    this.TM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // the near plane laid along the mirror (an oblique frustum): nothing behind it drawn
    K.pl.setFromNormalAndCoplanarPoint(n, P0).applyMatrix4(vc.matrixWorldInverse);
    const cp = K.cp.set(K.pl.normal.x, K.pl.normal.y, K.pl.normal.z, K.pl.constant), pm = vc.projectionMatrix.elements;
    K.q.set((Math.sign(cp.x) + pm[8]) / pm[0], (Math.sign(cp.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
    cp.multiplyScalar(2 / cp.dot(K.q));
    pm[2] = cp.x; pm[6] = cp.y; pm[10] = cp.z + 1 - 0.003; pm[14] = cp.w;
    vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    const m = rec.fit.mirMesh, r = renderer, prev = r.getRenderTarget(), sm = r.shadowMap.autoUpdate;
    m.visible = false; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, vc);
    r.setRenderTarget(prev); r.shadowMap.autoUpdate = sm; m.visible = true;
  },
};
