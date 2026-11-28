// ============================================================
// Buildings: turns the city layout into Los Angeles buildings. Downtown glass and stone towers with
// lobbies and helipads; stucco, brick, Art Deco and mid-century blocks with shops, awnings and rooftop
// billboards; pastel beach apartments with balconies; brick warehouses and metal sheds; Spanish, ranch and
// craftsman houses. Everything is merged per 240 m chunk so the camera and the shadows skip what they can't see.
// ============================================================
// (each chunk's builders write compact geometry: packTriangles, 04b_facade)
const Chunks = {
  size: 240, map: new Map(),
  key(x, z) { return Math.floor((x + 200) / this.size) + ',' + Math.floor((z + 200) / this.size); },
  get(x, z) {
    const k = this.key(x, z);
    let c = this.map.get(k);
    if (!c) { c = { fac: new FacadeBuilder(), trim: new PBRBuilder(), roof: new PBRBuilder(), tile: new PBRBuilder(), shingle: new PBRBuilder(), glow: new PBRBuilder(), ads: new PBRBuilder(), pads: new PBRBuilder(), pool: new PBRBuilder(), basin: new PBRBuilder() }; for (const b in c) c[b].compact = true; this.map.set(k, c); }
    return c;
  },
};
const CURB = 0.15;
const RM = { stucco: [0.9, 0], conc: [0.85, 0], metal: [0.45, 0.75], dark: [0.6, 0.3], paint: [0.6, 0], tile: [0.7, 0], glass: [0.08, 0.6], fabric: [0.85, 0], wood: [0.75, 0], plastic: [0.4, 0] };
const _c = (h) => new THREE.Color(h);

// ---------- canvas atlases: shop signs, billboards, helipad markings ----------
// (the names on the signs, SIGN_NAMES, are the businesses in 02c_shops.js)
const SIGN_STYLES = [
  ['#c8282a', '#fff6e0', '#ffd0a0', 'Bungee'], ['#f2c230', '#1b1b1b', '#fff2a0', 'Oswald'], ['#fafaf6', '#c02424', '#ff5a40', 'Oswald'], ['#121416', '#ff4fa0', '#ff60b0', 'Pacifico'],
  ['#1f4fa0', '#ffffff', '#a0d8ff', 'Bungee'], ['#1f6b47', '#f5f0dc', '#b0ffd0', 'Oswald'], ['#0e0e10', '#5cf0ff', '#60f4ff', 'Pacifico'], ['#ffffff', '#1d3d8a', '#90b8ff', 'Big Shoulders Display'],
  ['#e8742a', '#ffffff', '#ffd090', 'Bungee'], ['#2a2a2e', '#ffd34a', '#ffd84a', 'Big Shoulders Display'], ['#7a1f2b', '#f8e6c4', '#ffb090', 'Pacifico'], ['#e9e2d0', '#2f3a2c', '#e0ffd0', 'Oswald'],
];
function makeSignAtlas() {
  const W = 2048, Hh = 1024, cw = 512, ch = 64;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = Hh; return c; };
  const cA = mk(), cE = mk(), g = cA.getContext('2d'), e = cE.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, W, Hh);
  const R = mulberry32(404);
  for (let i = 0; i < 64; i++) {
    const x = (i % 4) * cw, y = Math.floor(i / 4) * ch;
    const st = SIGN_STYLES[Math.floor(R() * SIGN_STYLES.length)];
    const name = SIGN_NAMES[i % SIGN_NAMES.length];
    const [bg, fg, glow, font] = st;
    g.fillStyle = bg; g.fillRect(x, y, cw, ch);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, cw - 4, ch - 4);
    const size = font === 'Pacifico' ? 38 : 44;
    const fstr = (font === 'Oswald' || font === 'Big Shoulders Display' ? '700 ' : '') + size + 'px "' + font + '", "Arial Black", Arial, sans-serif';
    for (const [ctx, col] of [[g, fg], [e, glow]]) {
      ctx.save(); ctx.font = fstr; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(name).width, sx = Math.min(1, (cw - 40) / tw);
      ctx.translate(x + cw / 2, y + ch / 2 + 2); ctx.scale(sx, 1);
      if (ctx === e) { ctx.shadowColor = col; ctx.shadowBlur = 10; }
      ctx.fillStyle = col; ctx.fillText(name, 0, 0);
      ctx.restore();
    }
    // light boxes glow all over, neon letters only on their own
    if (R() < 0.45) { e.globalCompositeOperation = 'lighter'; e.fillStyle = bg; e.globalAlpha = 0.35; e.fillRect(x, y, cw, ch); e.globalAlpha = 1; e.globalCompositeOperation = 'source-over'; }
  }
  // (the canvases let go once they're on the GPU: GpuOnly.texture, 04ab_light)
  const t = (c) => { const tx = GpuOnly.texture(new THREE.CanvasTexture(c)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = maxAniso; tx.minFilter = THREE.LinearMipmapLinearFilter; return tx; };
  Tex.signs = t(cA); Tex.signsE = t(cE);
}
// (id: the picture made for it, when there is one; the headline goes on top of the photo)
const ADS = [
  { id: 'A1', bg: ['#6fb6e8', '#e8f4ff'], t: 'KESTREL AIR', s: 'Fly the Pacific. Daily from Cobalt Bay.', c: '#ffffff', f: 'Big Shoulders Display', bird: true },
  { id: 'A2', bg: ['#0b0b0d', '#2a2418'], t: 'VELORA', s: 'eau de parfum', c: '#e8c87a', f: 'Pacifico' },
  { id: 'A3', bg: ['#ff7a2a', '#ffcf4a'], t: 'DRIFT 98.4 FM', s: 'Classic coast rock, all day', c: '#1a1a1a', f: 'Bungee' },
  { id: 'A4', bg: ['#ffd400', '#ffd400'], t: 'HURT IN A CRASH?', s: 'CASTELLAN & CRUZ  1-800-555-0148', c: '#111111', f: 'Oswald' },
  { id: 'A5', bg: ['#1a0b2e', '#3a1250'], t: 'NEON HEIGHTS', s: 'Now playing in theaters', c: '#ff5ac8', f: 'Bungee' },
  { id: 'A6', bg: ['#d8202a', '#ff6a2a'], t: 'SUNRAY SODA', s: 'Taste the light', c: '#fff4c0', f: 'Pacifico' },
  { id: 'A7', bg: ['#06345e', '#0b6a9a'], t: 'COBALT BAY AQUARIUM', s: 'Meet the sharks this summer', c: '#e8fbff', f: 'Big Shoulders Display' },
  { id: 'A8', bg: ['#f6f4ee', '#dfe8e4'], t: 'GLOWBRIGHT', s: 'A whiter smile in 7 days', c: '#127a78', f: 'Bungee' },
  { id: 'A9', bg: ['#16243c', '#30486a'], t: 'MOONLIGHT MATTRESS', s: 'Sleep like a star', c: '#f2e6b8', f: 'Oswald' },
  { id: 'A10', bg: ['#202020', '#3a3a3a'], t: 'STARFIELD STUDIOS', s: 'Open casting call  ·  all ages', c: '#f5c542', f: 'Big Shoulders Display' },
  { id: 'A11', bg: ['#2f8a3a', '#9ad24a'], t: 'EL SOLAR TACOS', s: '2 for $5 every Tuesday', c: '#ffffff', f: 'Bungee' },
  { id: 'A12', bg: ['#e9e4da', '#c9d8e8'], t: 'HARBORLINE BANK', s: 'Your money, your coast', c: '#1d3a6a', f: 'Oswald' },
  { id: 'A13', bg: ['#0b0b0d', '#2a1414'], t: 'VANTOR APEX', s: 'Built for the coast road', c: '#f2efe6', f: 'Big Shoulders Display', photoOnly: true },
  // the car makers (photos from the characters chat; each goes up once its picture is in)
  { id: 'C1', bg: ['#0b0b0d', '#1a2238'], t: 'NORDWERK FALKE', s: 'Four doors. No excuses.', c: '#f2efe6', f: 'Big Shoulders Display', photoOnly: true },
  { id: 'C2', bg: ['#0b0b0d', '#1a2238'], t: 'HALDEN AUREL', s: 'Twelve cylinders of patience', c: '#f2efe6', f: 'Big Shoulders Display', photoOnly: true },
  { id: 'C3', bg: ['#0b0b0d', '#2a1414'], t: 'LUCERNA VESPRA', s: 'Ten cylinders, one direction', c: '#f2efe6', f: 'Big Shoulders Display', photoOnly: true },
  { id: 'C4', bg: ['#0b0b0d', '#2a2014'], t: 'OMBRA TAGLIO', s: 'Cut from tomorrow', c: '#f2efe6', f: 'Big Shoulders Display', photoOnly: true },
  { id: 'C5', bg: ['#0b0b0d', '#141a2a'], t: 'VANTOR APEX', s: 'The coast road, redrawn', c: '#f2efe6', f: 'Big Shoulders Display', photoOnly: true },
  { id: 'C6', bg: ['#0b0b0d', '#2a2214'], t: 'ORAFO FILIGRANA', s: 'Made by hand. Driven by heart.', c: '#f2efe6', f: 'Big Shoulders Display', photoOnly: true },
];
const AD_COLS = 3, AD_ROWS = 7;
function makeAdAtlas() {
  const cw = 682, ch = 256, W = 2048, Hh = ch * AD_ROWS;
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const g = c.getContext('2d', { willReadFrequently: true });
  ADS.forEach((a, i) => {
    const x = (i % AD_COLS) * cw, y = Math.floor(i / AD_COLS) * ch;
    let ink = a.c;
    if (artDraw(g, a.id, x, y, cw, ch)) {
      // a photo: light or dark lettering by how bright the left of the picture is, over a soft scrim
      const px = g.getImageData(x, y + 20, Math.round(cw * 0.45), ch - 40).data;
      let L = 0, n = 0;
      for (let k = 0; k < px.length; k += 4 * 37) { L += 0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2]; n++; }
      const bright = L / Math.max(1, n) / 255 > 0.62;
      ink = bright ? '#111111' : '#ffffff';
      const sc = g.createLinearGradient(x, 0, x + cw * 0.62, 0);
      sc.addColorStop(0, bright ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.55)'); sc.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sc; g.fillRect(x, y, cw, ch);
    } else {
      const grd = g.createLinearGradient(x, y, x + cw, y + ch);
      grd.addColorStop(0, a.bg[0]); grd.addColorStop(1, a.bg[1]);
      g.fillStyle = grd; g.fillRect(x, y, cw, ch);
      if (a.bird) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(x + 520, y + 70); g.quadraticCurveTo(x + 580, y + 40, x + 640, y + 60); g.quadraticCurveTo(x + 585, y + 62, x + 560, y + 100); g.quadraticCurveTo(x + 548, y + 78, x + 520, y + 70); g.fill(); }
    }
    g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = ink;
    const big = (a.f === 'Oswald' || a.f === 'Big Shoulders Display' ? '700 ' : '') + (a.t.length > 14 ? 64 : 82) + 'px "' + a.f + '", "Arial Black", Arial, sans-serif';
    g.font = big; const tw = g.measureText(a.t).width, sx = Math.min(1, (cw - 70) / tw);
    g.translate(x + 34, y + 140); g.scale(sx, 1); g.fillText(a.t, 0, 0); g.restore();
    g.fillStyle = ink; g.globalAlpha = 0.9; g.font = '600 30px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(a.s, x + 36, y + 200); g.globalAlpha = 1;
  });
  const t = GpuOnly.texture(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  Tex.ads = t;
}
// spray-painted tags for the walls and shutters of the poorer streets: invented words, bubble letters with
// outlines, drop shadows and drips, and a few quick marker scrawls (8 x 4 on a transparent atlas)
function makeGraffitiAtlas() {
  const W = 2048, Hh = 1024, cw = 256, ch = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const g = c.getContext('2d');
  const R = mulberry32(7331);
  const words = ['KROME', 'VEX', 'SKOR', 'NOVA', 'RIOT', 'ZEKE', 'MAKO', 'OMEN', 'TOXIK', 'JYNX', 'REKS', 'DUSK', 'KAZE', 'BLAZE', 'ORBIT', 'TRIX',
    'HAZE', 'ECHO', 'KOAST', 'FLUX', 'AXE', 'GHOST', 'SAINT', 'RUST', 'ZONE', 'CRUX', 'LYNX', 'MOTIV', 'ACID', 'DREK', 'SOLO', 'FENX'];
  const fills = ['#ececec', '#f2d22e', '#3fb8e8', '#e8402e', '#4ad24a', '#c84ae8', '#ff8a2a', '#f06aa8', '#1a1a1a', '#9ad8ff'];
  // pieces made for the game take the place of some of the drawn words
  const MADE = { KROME: 'G1', NOVA: 'G2', RIOT: 'G3', OMEN: 'G4', ECHO: 'G5', KOAST: 'G6', SAINT: 'G7', FENX: 'G8' };
  for (let i = 0; i < 32; i++) {
    const x = (i % 8) * cw, y = Math.floor(i / 8) * ch;
    const word = words[i], style = R();
    if (MADE[word] && artDraw(g, MADE[word], x, y, cw, ch, 'contain')) continue;
    g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip();
    g.translate(x + cw / 2, y + ch * 0.55);
    g.rotate((R() - 0.5) * 0.35);
    g.transform(1, 0, (R() - 0.5) * 0.5, 1, 0, 0);
    const fill = fills[Math.floor(R() * fills.length)], line = R() < 0.6 ? '#111111' : fills[Math.floor(R() * fills.length)];
    if (style < 0.75) {
      const size = word.length > 4 ? 64 : 80;
      g.font = `900 ${size}px "Bungee", "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(word).width, sx = Math.min(1.35, (cw - 26) / tw);
      g.scale(sx, 1.25);
      // drop shadow, outline, fill, a highlight stripe, drips
      g.lineJoin = 'round';
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(word, 6, 6);
      g.lineWidth = 12; g.strokeStyle = line; g.strokeText(word, 0, 0);
      g.fillStyle = fill; g.fillText(word, 0, 0);
      g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-cw, -size * 0.32, cw * 2, size * 0.12); g.restore();
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.strokeText(word, -1, -1);
      g.fillStyle = line;
      for (let k = 0; k < 4; k++) { const dx = (R() - 0.5) * tw * 0.8, dl = 12 + R() * 34; g.fillRect(dx, size * 0.3, 3, dl); g.beginPath(); g.arc(dx + 1.5, size * 0.3 + dl, 3, 0, TAU); g.fill(); }
    } else {
      // a quick scrawl in marker
      g.font = `italic 700 54px "Pacifico", "Brush Script MT", cursive`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.strokeStyle = fill; g.strokeText(word.toLowerCase(), 0, 0);
      g.beginPath(); g.moveTo(-90, 34); g.quadraticCurveTo(0, 54 + R() * 10, 95, 28); g.stroke();
    }
    g.restore();
  }
  const t = GpuOnly.texture(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  Tex.graf = t;
}
function makePadTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#5e6166'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  g.strokeStyle = '#f2f0ea'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 236);
  g.strokeStyle = '#f4c430'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 88, 0, TAU); g.stroke();
  g.fillStyle = '#f2f0ea'; g.fillRect(84, 74, 20, 108); g.fillRect(152, 74, 20, 108); g.fillRect(84, 118, 88, 20);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  Tex.pad = t;
}

// ---------- style choice ----------
function styleFor(b) {
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, d = districtAt(cx, cz);
  const R = mulberry32(Math.floor(b.seed * 2147483647) ^ 0x5bd1e995);
  const r = R();
  let key;
  if (b.name === 'Cobalt Tower') key = 'curtain';
  else if (b.name === 'Hospital') key = 'ribbon';
  else if (b.name === 'Police HQ') key = 'gridConc';
  else if (b.name === 'Marlow Motors') key = 'painted';
  else if (b.mat === 'glass') key = b.h > 60 ? (r < 0.5 ? 'curtain' : r < 0.78 ? 'grid' : 'ribbon') : (r < 0.4 ? 'gridConc' : r < 0.75 ? 'curtain' : 'ribbon');
  else if (b.mat === 'ware') key = d === 'I' ? (r < 0.55 ? 'warehouse' : r < 0.7 ? 'painted' : 'shed') : (r < 0.8 ? 'shed' : 'warehouse');
  else if (b.style === 'walkup') key = 'apt';
  else if (d === 'S') key = r < 0.5 ? 'apt' : r < 0.8 ? 'spanish' : 'midcentury';
  else if (!b.store) key = r < 0.5 ? 'deco' : r < 0.8 ? 'spanish' : 'gridConc';
  else key = r < 0.22 ? 'spanish' : r < 0.4 ? 'brick' : r < 0.53 ? 'painted' : r < 0.67 ? 'deco' : r < 0.86 ? 'apt' : 'midcentury';
  const S = FSTYLES[key];
  const pick = arr => Array.isArray(arr) ? arr[Math.floor(R() * arr.length)] : arr;
  const range = arr => Array.isArray(arr) ? lerp(arr[0], arr[1], R()) : arr;
  let col;
  if (b.name === 'Marlow Motors') col = '#3b4f7a';
  else if (b.name === 'Hospital') col = '#eef1ef';
  else if (b.name === 'Police HQ') col = '#d8d4cc';
  else if (key === 'apt') col = pick(d === 'S' ? LA_PAINT.pastel : LA_PAINT.stucco);
  else if (key === 'spanish') col = pick(LA_PAINT.stucco);
  else if (key === 'brick' || key === 'warehouse') col = pick(LA_PAINT.brick);
  else if (key === 'painted') col = pick(LA_PAINT.painted);
  else if (key === 'deco') col = pick(LA_PAINT.deco);
  else if (key === 'midcentury' || key === 'gridConc') col = pick(LA_PAINT.concrete);
  else if (key === 'grid') col = pick(LA_PAINT.stone);
  else if (key === 'ribbon') col = pick(S.panel);
  else if (key === 'shed') col = pick(LA_PAINT.metal);
  else col = '#e0e0e0';
  // the poor end of town: tired paint on the stucco and plaster
  const wealth = b.wealth !== undefined ? b.wealth : wealthAt(cx, cz);
  if (wealth === 0 && !b.name && b.mat !== 'ware' && key !== 'brick' && key !== 'warehouse') col = WORN_PAINT[Math.floor(R() * WORN_PAINT.length)];
  const st = {
    key, S, col: _c(col), wt: S.wt, fh: S.fh, bay: S.bay,
    ww: range(S.ww), wh: range(S.wh), sill: S.sill, rec: S.rec, mull: pick(S.mull), fr: pick(S.fr), gl: pick(S.gl),
    R, d, wealth, xtra: facadeExtra(wealth, buildingShopSeed(b)),
  };
  if (b.name === 'Cobalt Tower') { st.gl = 1; st.fr = 3; }
  if (b.name === 'Hospital') { st.gl = 4; st.fr = 3; }
  if (key === 'ribbon' && st.gl === 0) st.gl = 4;
  return st;
}
const fArr = (wt, fh, bW, seed, ww, wh, sill, rec, gH, gT, nFl, gl, mull, fr, xtra, door) => [wt, fh, bW, seed, ww, wh, sill, rec, gH, gT, nFl, gl, mull, fr, xtra, door];

// ---------- party walls: a wall pressed against a neighbour has no windows (or isn't drawn at all) ----------
// (every wall asks about a few points along it, so the buildings are listed by 32 m cell, each in every cell its
// footprint covers: a point is checked against the few buildings round it instead of all of them)
const NbCells = { list: null, n: 0, map: new Map(), C: 32 };
function neighbourHeight(b, x, z) {
  const N = NbCells, C = N.C;
  if (N.list !== City.bldg || N.n !== City.bldg.length) {
    N.list = City.bldg; N.n = City.bldg.length; N.map.clear();
    for (const o of City.bldg) for (let i = Math.floor(o.x0 / C); i <= Math.floor(o.x1 / C); i++) for (let j = Math.floor(o.z0 / C); j <= Math.floor(o.z1 / C); j++) {
      const k = i * 65536 + j; let a = N.map.get(k); if (!a) N.map.set(k, a = []); a.push(o);
    }
  }
  let best = 0;
  for (const o of N.map.get(Math.floor(x / C) * 65536 + Math.floor(z / C)) || []) {
    if (o === b) continue;
    if (x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) best = Math.max(best, o.h);
  }
  // (a tuning garage next door: a blank wall up to its parapet)
  if (Garages.at(x, z)) best = Math.max(best, GAR.H + 0.6);
  if (typeof Dealer !== 'undefined' && Dealer.spots.length && Dealer.at(x, z)) best = Math.max(best, DEALER.H + 0.2);
  return best;
}

// ---------- buildings ----------
// (seconds of work on the big map: the browser gets the main thread back every quarter of a second, Boot.breathe)
async function buildBuildings() {
  for (const b of City.bldg) { buildOne(b); await Boot.breathe(); }
  for (const h of City.houses) { buildHouse(h); await Boot.breathe(); }
  buildPools();
  buildDetails(); await Boot.breathe();
  // meshes per chunk
  const mats = {
    fac: Facade.mat,
    trim: pbrMaterial({ key: 'trim', lampLit: true, map: Tex.concrete_c, mat: {} }),
    roof: pbrMaterial({ key: 'roof', map: Tex.gravel_c, normalMap: Tex.gravel_n, ns: 0.8 }),
    tile: pbrMaterial({ key: 'tile', map: Tex.rooftile_c, normalMap: Tex.rooftile_n, ns: 1.2 }),
    shingle: pbrMaterial({ key: 'shingle', map: Tex.shingle_c, normalMap: Tex.shingle_n, ns: 1.0 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    ads: pbrMaterial({ key: 'ads', map: Tex.ads }),
    pads: pbrMaterial({ key: 'pads', map: Tex.pad }),
    pool: Mats.poolWater,
    basin: pbrMaterial({ key: 'basin', map: Tex.poolTile }),
  };
  // texture scales: uv is in metres, the textures want their own tile size
  const scaleTex = (m, s) => { if (m.map) { m.map = m.map.clone(); m.map.repeat.set(1 / s, 1 / s); m.map.needsUpdate = true; } if (m.normalMap) { m.normalMap = m.normalMap.clone(); m.normalMap.repeat.set(1 / s, 1 / s); m.normalMap.needsUpdate = true; } };
  scaleTex(mats.trim, 3); scaleTex(mats.roof, 6); scaleTex(mats.tile, 1.4); scaleTex(mats.shingle, 3); scaleTex(mats.basin, 2);
  World.adsMat = mats.ads; World.glowMat = mats.glow;
  mats.ads.emissive = new THREE.Color(0xffffff); mats.ads.emissiveMap = Tex.ads; mats.ads.emissiveIntensity = 0;
  World.buildingMeshes = [];
  for (const [k, c] of Chunks.map) {
    const inChunk = [];
    for (const part of Object.keys(mats)) {
      const bld = c[part];
      if (!bld || !(bld.count || (bld.p && bld.p.length))) continue;
      const mesh = new THREE.Mesh(bld.build(), mats[part]);
      mesh.castShadow = part !== 'glow' && part !== 'pool';
      mesh.receiveShadow = part !== 'glow';
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      scene.add(mesh); World.buildingMeshes.push(mesh);
      inChunk.push(mesh);
    }
    // the block's shadow: one merged copy for the near and middle maps (the widest uses the boxes below)
    Cull.shadowCopy(inChunk);
    // (and once on the GPU, the chunk's buffers aren't kept in JS memory as well: GpuOnly, 04ab_light; nor are its
    // builders, whose plain arrays hold every number again at twice the size)
    for (const m of inChunk) GpuOnly.geo(m.geometry);
    Chunks.map.delete(k);
    await Boot.breathe();
  }
  // for the widest shadow map: each building as plain boxes (its tiers, up to the parapet), the houses as blocks
  const boxes = [];
  // (a little inside the walls and under the roof, so the building's own surfaces never fall inside its stand-in)
  const IN = 0.45;
  for (const b of City.bldg) for (const t of b.tiers) boxes.push([t.x0 + IN, t.x1 - IN, t.y0 - 0.4, t.y1 - 0.35, t.z0 + IN, t.z1 - IN]);
  for (const h of City.houses) boxes.push([h.x0 + IN, h.x1 - IN, -0.4, h.wallH + h.roofH * 0.4, h.z0 + IN, h.z1 - IN]);
  if (boxes.length) Cull.farOnly(new THREE.Mesh(boxesGeometry(boxes), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })));
}

function buildOne(b) {
  const st = styleFor(b), R = st.R, S = st.S;
  const ch = Chunks.get((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
  const tower = b.mat === 'glass';
  const ware = b.mat === 'ware';
  let gH = 0, gT = 0;
  if (tower) { gH = Math.min(6.4, b.tiers[0].y1 * 0.15 + 3); gT = 2; }
  else if (ware) { gH = Math.min(5.2, b.h - 2.5); gT = 3; }
  else if (b.store) { gH = 4.5; gT = 1; }
  const ph = tower ? 1.4 : ware ? 0.8 : st.key === 'spanish' ? 0.7 : 1.0;   // parapet above the roof
  const seed = b.seed * 97.31 % 1 * 100;
  let cornices = [];
  b.tiers.forEach((t, ti) => {
    const walls = [
      [t.x0, t.z1, t.x1, t.z1], [t.x1, t.z1, t.x1, t.z0], [t.x1, t.z0, t.x0, t.z0], [t.x0, t.z0, t.x0, t.z1],
    ];
    const topBand = tower ? 0.8 : 0;
    const nFl = Math.max(0, Math.floor((t.y1 - gH - topBand) / st.fh + 0.02));
    for (const [ax, az, bx, bz] of walls) {
      const len = Math.hypot(bx - ax, bz - az);
      const nb = Math.max(1, Math.round(len / st.bay)), bW = len / nb;
      const W = wallFrame(ax, az, bx, bz), nx = W.nx, nz = W.nz;
      // what's on the other side of this wall?
      let party = 0, cover = 0;
      if (ti === 0) {
        for (const f of [0.2, 0.5, 0.8]) {
          const hN = neighbourHeight(b, lerp(ax, bx, f) + nx * 0.4, lerp(az, bz, f) + nz * 0.4);
          if (hN > 0) { party++; cover = Math.max(cover, hN); }
        }
      }
      const isParty = party >= 2;
      if (isParty && cover >= t.y1 + ph - 0.05) continue;   // completely hidden
      const y0 = t.y0;
      const F = fArr(st.wt, st.fh, bW, seed, st.ww, st.wh, st.sill, st.rec, isParty ? 0 : gH, isParty ? 0 : gT, isParty ? 0 : nFl, st.gl, st.mull, st.fr, st.xtra, -1);
      ch.fac.wall(ax, az, bx, bz, y0, t.y1 + ph, st.col, F, 0);
      if (isParty) continue;
      // (V115: the apartment walls' window grid, for the air-conditioners under some of the windows, 04e2_realprop.js)
      if (typeof RealProp !== 'undefined' && !tower && !ware && !b.name && st.gl < 0.5 && nFl > 0 && /^(apt|spanish|brick|painted|deco|midcentury)$/.test(st.key))
        RealProp.walls.push({ ax, az, bx, bz, nx, nz, gH, fh: st.fh, bW, nb, nFl, sill: st.sill, y0: t.y0, y1: t.y1, wealth: st.wealth, key: st.key, col: [st.col.r, st.col.g, st.col.b] });
      if (ti === 0 && (gT === 1 || gT === 2) && len > 3) LampMap.fronts.push([ax, az, bx, bz, nx, nz, gT]);
      // storefront awnings and a cornice over the shop signs
      if (ti === 0 && gT === 1 && len > 4) {
        const unitW = clamp(bW * 2, 4.6, 9);
        const nU = Math.floor(len / unitW + 0.001);
        ch.trim.wbox(W, -0.05, len + 0.05, 0, 0.26, gH - 0.32, gH - 0.04, st.col.clone().multiplyScalar(0.92), RM.stucco);
        for (let ui = 0; ui < nU; ui++) {
          if (R() > 0.55) continue;
          const u0 = ui * unitW + 0.42, u1 = (ui + 1) * unitW - 0.42;
          awning(ch.trim, W, u0, u1, gH - 1.38, R);
        }
      }
      if (ti === 0 && gT === 2) {
        // a canopy over the lobby doors
        const mid = len / 2, w = Math.min(10, len * 0.5);
        ch.trim.wbox(W, mid - w / 2, mid + w / 2, 0, 3.2, 4.2, 4.5, _c('#c9ccd0'), RM.metal);
      }
      // balconies on beach apartments
      if (S.balcony && ti === 0 && nFl >= 2 && R() < 0.8) {
        const rail = R() < 0.6;
        for (let fi = 1; fi < nFl; fi++) for (let bi = 0; bi < nb; bi++) {
          if ((bi + fi) % 2 && R() < 0.7) continue;
          const yb = gH + fi * st.fh;
          balcony(ch.trim, W, bi * bW + 0.25, (bi + 1) * bW - 0.25, yb, st.col, rail);
        }
      }
      // Art Deco fins that rise above the roof line
      if (S.fins && ti === 0) {
        for (let bi = 0; bi <= nb; bi += 2) {
          const u = bi * bW;
          const rise = (bi === Math.round(nb / 2) || bi === Math.round(nb / 2) - 1) ? 2.6 : 1.2;
          fin(ch.trim, W, u, Math.max(gH, 0.5), t.y1 + ph + rise, st.col.clone().multiplyScalar(1.04));
        }
      }
      cornices.push(W);
    }
    // the roof inside the parapet, and the parapet's inner faces and cap
    const e = 0.28;
    ch.roof.quad([t.x0 + e, t.y1, t.z0 + e], [t.x0 + e, t.y1, t.z1 - e], [t.x1 - e, t.y1, t.z1 - e], [t.x1 - e, t.y1, t.z0 + e], roofTint(R, tower), [0.92, 0]);
    const pc = st.col.clone().multiplyScalar(0.86);
    const yT = t.y1 + ph;
    ch.trim.quad([t.x0 + e, t.y1, t.z1 - e], [t.x1 - e, t.y1, t.z1 - e], [t.x1 - e, yT, t.z1 - e], [t.x0 + e, yT, t.z1 - e], pc, RM.stucco);
    ch.trim.quad([t.x1 - e, t.y1, t.z0 + e], [t.x0 + e, t.y1, t.z0 + e], [t.x0 + e, yT, t.z0 + e], [t.x1 - e, yT, t.z0 + e], pc, RM.stucco);
    ch.trim.quad([t.x0 + e, t.y1, t.z0 + e], [t.x0 + e, t.y1, t.z1 - e], [t.x0 + e, yT, t.z1 - e], [t.x0 + e, yT, t.z0 + e], pc, RM.stucco);
    ch.trim.quad([t.x1 - e, t.y1, t.z1 - e], [t.x1 - e, t.y1, t.z0 + e], [t.x1 - e, yT, t.z0 + e], [t.x1 - e, yT, t.z1 - e], pc, RM.stucco);
    if (st.S.tileCap) tileCap(ch.tile, t, yT, e);
    else {
      const cap = tower ? _c('#9aa0a6') : st.col.clone().lerp(_c('#d8d2c6'), 0.5);
      const o = 0.06;
      ch.trim.box(t.x0 - o, t.x1 + o, yT, yT + 0.12, t.z0 - o, t.z0 + e + o, cap, RM.conc);
      ch.trim.box(t.x0 - o, t.x1 + o, yT, yT + 0.12, t.z1 - e - o, t.z1 + o, cap, RM.conc);
      ch.trim.box(t.x0 - o, t.x0 + e + o, yT, yT + 0.12, t.z0 + e, t.z1 - e, cap, RM.conc);
      ch.trim.box(t.x1 - e - o, t.x1 + o, yT, yT + 0.12, t.z0 + e, t.z1 - e, cap, RM.conc);
    }
    // cornice band under the parapet on older masonry buildings
    if (S.cornice && ti === 0) {
      const cc = st.col.clone().lerp(_c('#e8e0d0'), 0.55);
      for (const W of cornices) ch.trim.wbox(W, -0.42, W.len + 0.42, 0, 0.42, t.y1 - 0.15, t.y1 + 0.35, cc, RM.conc);
    }
    cornices = [];
    rooftop(ch, b, t, ti === b.tiers.length - 1, tower, R, st);
  });
}
function roofTint(R, tower) {
  const r = R();
  if (tower) return _c(r < 0.5 ? '#9a9da2' : '#b8b8b4');
  return _c(r < 0.45 ? '#e4e2dc' : r < 0.7 ? '#b9b7b2' : r < 0.85 ? '#cdbfa8' : '#77787a');
}
// a wall's frame: start point, direction along it (t) and outward normal (n)
function wallFrame(ax, az, bx, bz) {
  const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
  return { ax, az, tx, tz, nx: -tz, nz: tx, len };
}
function awning(pb, W, u0, u1, yTop, R) {
  const cols = ['#8e1f24', '#1f4a36', '#1d2c4a', '#151515', '#b25a1c', '#5a1f4a', '#2f6f78', '#c9a227'];
  const col = _c(cols[Math.floor(R() * cols.length)]);
  const D = 1.25, drop = 0.55, val = 0.28;
  const P = (u, o, y) => [W.ax + W.tx * u + W.nx * o, y, W.az + W.tz * u + W.nz * o];
  const n = [W.nx, 0, W.nz], t = [W.tx, 0, W.tz];
  pb.quadOut(P(u0, 0.02, yTop), P(u1, 0.02, yTop), P(u1, D, yTop - drop), P(u0, D, yTop - drop), col, RM.fabric, [n[0] * 0.4, 1, n[2] * 0.4]);
  pb.quadOut(P(u0, D, yTop - drop), P(u1, D, yTop - drop), P(u1, D, yTop - drop - val), P(u0, D, yTop - drop - val), col.clone().multiplyScalar(0.88), RM.fabric, n);
  pb.triOut(P(u0, 0.02, yTop), P(u0, D, yTop - drop), P(u0, D, yTop - drop - val), col.clone().multiplyScalar(0.8), RM.fabric, [-t[0], 0, -t[2]]);
  pb.triOut(P(u1, 0.02, yTop), P(u1, D, yTop - drop), P(u1, D, yTop - drop - val), col.clone().multiplyScalar(0.8), RM.fabric, t);
  pb.quadOut(P(u0, D, yTop - drop - val), P(u1, D, yTop - drop - val), P(u1, 0.02, yTop - 0.04), P(u0, 0.02, yTop - 0.04), col.clone().multiplyScalar(0.45), RM.fabric, [n[0] * 0.3, -1, n[2] * 0.3]);
}
function balcony(pb, W, u0, u1, yb, col, rail) {
  const D = 1.25, th = 0.16;
  const sc = col.clone().multiplyScalar(0.95);
  pb.wbox(W, u0, u1, 0, D, yb - th, yb, sc, RM.stucco);
  if (rail) {
    // a solid stucco front, as on the classic 1960s apartment blocks
    const h = 1.0, rc = col.clone().multiplyScalar(1.02);
    pb.wbox(W, u0, u1, D - 0.12, D, yb, yb + h, rc, RM.stucco);
    pb.wbox(W, u0, u0 + 0.12, 0, D - 0.12, yb, yb + h, rc, RM.stucco);
    pb.wbox(W, u1 - 0.12, u1, 0, D - 0.12, yb, yb + h, rc, RM.stucco);
  } else {
    // a black steel railing: rails and balusters
    const mc = _c('#1c1d20');
    pb.wbox(W, u0, u1, D - 0.06, D, yb + 0.96, yb + 1.02, mc, RM.dark);
    pb.wbox(W, u0, u0 + 0.05, 0, D, yb + 0.96, yb + 1.02, mc, RM.dark);
    pb.wbox(W, u1 - 0.05, u1, 0, D, yb + 0.96, yb + 1.02, mc, RM.dark);
    // balusters, and a thin mid rail
    for (let u = u0 + 0.06; u < u1 - 0.03; u += 0.36) pb.wbox(W, u - 0.014, u + 0.014, D - 0.045, D - 0.015, yb, yb + 0.96, mc, RM.dark);
    pb.wbox(W, u0, u1, D - 0.04, D - 0.02, yb + 0.48, yb + 0.51, mc, RM.dark);
    pb.wbox(W, u0 + 0.013, u0 + 0.04, 0, D, yb + 0.48, yb + 0.51, mc, RM.dark); pb.wbox(W, u1 - 0.04, u1 - 0.013, 0, D, yb + 0.48, yb + 0.51, mc, RM.dark);
  }
}
function fin(pb, W, u, y0, y1, col) { pb.wbox(W, u - 0.18, u + 0.18, -0.3, 0.3, y0, y1, col, RM.stucco); }
// clay-tile coping along a Spanish-style parapet: a little sloped tile roof all round
function tileCap(pb, t, y, e) {
  const o = 0.35, hgt = 0.32, c = _c('#ffffff'), rm = RM.tile;
  const X0 = t.x0 - o, X1 = t.x1 + o, Z0 = t.z0 - o, Z1 = t.z1 + o;
  const x0 = t.x0 + e + 0.1, x1 = t.x1 - e - 0.1, z0 = t.z0 + e + 0.1, z1 = t.z1 - e - 0.1;
  const yo = y - 0.08, yi = y + hgt;
  const uvq = (a, b, c2, d) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]); return [[0, 0], [L, 0], [L, 0.9], [0, 0.9]]; };
  const q = (a, b, c2, d) => { const uv = uvq(a, b, c2, d); pb.quad(a, b, c2, d, c, rm, uv[0], uv[1], uv[2], uv[3]); };
  q([X0, yo, Z1], [X1, yo, Z1], [x1, yi, z1], [x0, yi, z1]);
  q([X1, yo, Z0], [X0, yo, Z0], [x0, yi, z0], [x1, yi, z0]);
  q([X1, yo, Z1], [X1, yo, Z0], [x1, yi, z0], [x1, yi, z1]);
  q([X0, yo, Z0], [X0, yo, Z1], [x0, yi, z1], [x0, yi, z0]);
}

// ---------- rooftops: stair houses, air handlers, ducts, dishes, billboards, helipads ----------
function rooftop(ch, b, t, isTop, tower, R, st) {
  const w = t.x1 - t.x0, d = t.z1 - t.z0;
  const y = t.y1;
  const metal = RM.metal;
  if (w < 6 || d < 6) return;
  if (!isTop) {
    if (R() < 0.6) hvac(ch.trim, lerp(t.x0 + 3, t.x1 - 3, R()), lerp(t.z0 + 3, t.z1 - 3, R()), y, R);
    return;
  }
  // helipad on the taller towers (flat roofs with pads are a Los Angeles signature)
  if (tower && b.h > 80 && w > 20 && d > 20) {
    const s = Math.min(w, d) * 0.62, cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2;
    ch.trim.box(cx - s / 2, cx + s / 2, y, y + 0.9, cz - s / 2, cz + s / 2, _c('#5b5e63'), RM.conc);
    ch.pads.quad([cx - s / 2, y + 0.92, cz - s / 2], [cx - s / 2, y + 0.92, cz + s / 2], [cx + s / 2, y + 0.92, cz + s / 2], [cx + s / 2, y + 0.92, cz - s / 2], _c('#ffffff'), [0.8, 0], [0, 1], [0, 0], [1, 0], [1, 1]);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU, lx = cx + Math.cos(a) * s * 0.47, lz = cz + Math.sin(a) * s * 0.47;
      ch.glow.box(lx - 0.15, lx + 0.15, y + 0.9, y + 1.1, lz - 0.15, lz + 0.15, _c(k % 2 ? '#ff3a2a' : '#ffffff'), [0, 0]);
    }
    // the machine room under the pad's corner
    ch.trim.box(t.x0 + 1, t.x0 + 6, y, y + 3, t.z0 + 1, t.z0 + 5, _c('#8c9096'), RM.conc);
    return;
  }
  // stair and lift housing
  if (b.h > 9 && R() < 0.75) {
    const sw = 3 + R() * 2.5, sd = 3 + R() * 2, sx = lerp(t.x0 + 2 + sw / 2, t.x1 - 2 - sw / 2, R()), sz = lerp(t.z0 + 2 + sd / 2, t.z1 - 2 - sd / 2, R());
    const hh = tower ? 4.5 : 2.8;
    ch.trim.box(sx - sw / 2, sx + sw / 2, y, y + hh, sz - sd / 2, sz + sd / 2, st.col.clone().multiplyScalar(0.9), RM.stucco);
    ch.trim.box(sx - sw / 2 - 0.1, sx + sw / 2 + 0.1, y + hh, y + hh + 0.12, sz - sd / 2 - 0.1, sz + sd / 2 + 0.1, _c('#8a8c90'), RM.conc);
  }
  // (V145: rows of solar panels across the south half of many warehouse and shop roofs, the plant on the north half)
  const solar = !tower && w > 12 && d > 12 && (b.mat === 'ware' ? hash2(t.x0 + 3.1, t.z0) < 0.45 : b.store && b.h < 20 ? hash2(t.x0 + 3.1, t.z0) < 0.2 : false);
  if (solar) flatSolar(ch, t, y);
  const n = Math.min(6, Math.floor(w * d / 140) + 1);
  for (let k = 0; k < n; k++) hvac(ch.trim, lerp(t.x0 + 3, t.x1 - 3, R()), solar ? lerp(t.z0 + 3, (t.z0 + t.z1) / 2 - 2, R()) : lerp(t.z0 + 3, t.z1 - 3, R()), y, R);
  if (R() < 0.35) {
    // ducts
    const dx = lerp(t.x0 + 2, t.x1 - 2, R()), L = Math.min(w - 4, 4 + R() * 8);
    ch.trim.box(dx - 0.35, dx + 0.35, y + 0.3, y + 0.95, t.z0 + 2, t.z0 + 2 + Math.max(1, Math.min(d - 4, L)), _c('#b8bcc0'), metal);
  }
  if (R() < 0.3) {
    // satellite dish
    const sx = lerp(t.x0 + 1.5, t.x1 - 1.5, R()), sz = lerp(t.z0 + 1.5, t.z1 - 1.5, R());
    ch.trim.cyl(sx, sz, 0.05, 0.05, y, y + 1.1, _c('#888888'), metal, 5, false);
    ch.trim.cyl(sx, sz, 0.12, 0.55, y + 1.0, y + 1.25, _c('#e8e8e6'), RM.plastic, 10, true);
  }
  // a billboard over the street on low commercial roofs
  if (!tower && (st.d === 'O' || st.d === 'S' || st.d === 'I') && b.h < 26 && R() < 0.3) billboard(ch, t, y, R);
}
// ---------- V145: solar panels ----------
// a panel: a silver frame and the dark cells over it, on a plane through corner o along u (across) and v (up the panel)
const SOLAR_CELL = _c('#16223a'), SOLAR_FRAME = _c('#b8bcc2');
function solarPanel(pb, o, u, v, n, w, h) {
  const P = (a, b, lift) => [o[0] + u[0] * a + v[0] * b + n[0] * lift, o[1] + u[1] * a + v[1] * b + n[1] * lift, o[2] + u[2] * a + v[2] * b + n[2] * lift];
  pb.quadOut(P(0, 0, 0), P(w, 0, 0), P(w, h, 0), P(0, h, 0), SOLAR_FRAME, RM.metal, n);
  pb.quadOut(P(0.04, 0.04, 0.012), P(w - 0.04, 0.04, 0.012), P(w - 0.04, h - 0.04, 0.012), P(0.04, h - 0.04, 0.012), SOLAR_CELL, RM.glass, n);
}
// on a pitched roof: the slope facing +z (the sun's side, south), only where the ridge runs along x
function roofSolar(ch, X0, X1, Z0, Z1, yE, yR, hip) {
  if (X1 - X0 < Z1 - Z0) return;
  const half = (Z1 - Z0) / 2, rh = yR - yE, Ls = Math.hypot(half, rh);
  const v = [0, rh / Ls, -half / Ls], n = [0, half / Ls, rh / Ls], u = [1, 0, 0];
  const s0 = 0.16, s1 = 0.84, rows = Math.floor((s1 - s0) * Ls / 1.7);
  let placed = 0;
  for (let r = 0; r < rows; r++) {
    const sAt = s0 * Ls + r * 1.7, sTop = (sAt + 1.7) / Ls;
    // (a hip roof narrows toward the ridge: each row as wide as the slope is at its top edge)
    const inset = hip ? half * sTop : 0, xl = X0 + inset + 0.9, xr = X1 - inset - 0.9, cols = Math.floor((xr - xl) / 1.04);
    if (cols < 2) continue;
    const x0 = (xl + xr) / 2 - cols * 1.04 / 2;
    for (let c = 0; c < cols; c++) solarPanel(ch.trim, [x0 + c * 1.04, yE + v[1] * sAt + n[1] * 0.07, Z1 + v[2] * sAt + n[2] * 0.07], u, v, n, 1.0, 1.65);
    placed += cols;
  }
  if (placed) SolarStats.houses.push([(X0 + X1) / 2, (Z0 + Z1) / 2, placed]);
}
const SolarStats = { houses: [], flat: [] };
// (the panels' own dice, so the rest of the roof comes out as it always has)
// on a flat roof: rows tilted up toward the south, across the south half of the roof, on low racks
function flatSolar(ch, t, y) {
  const tilt = 0.26, ct = Math.cos(tilt), st = Math.sin(tilt), dep = 1.7;
  const v = [0, st, -ct], n = [0, ct, st], u = [1, 0, 0];
  const xl = t.x0 + 2, xr = t.x1 - 2, cols = Math.floor((xr - xl) / 1.04);
  const zs = t.z1 - 2, ze = (t.z0 + t.z1) / 2 + 1;
  SolarStats.flat.push([(t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2, y]);
  for (let zr = zs; zr - dep * ct > ze; zr -= 3.2) {
    for (let c = 0; c < cols; c++) solarPanel(ch.trim, [xl + c * 1.04, y + 0.35, zr], u, v, n, 1.0, dep);
    // the rack's back legs
    ch.trim.box(xl, xr, y, y + 0.35 + dep * st, zr - dep * ct - 0.04, zr - dep * ct + 0.04, SOLAR_FRAME, RM.metal);
  }
}
function hvac(pb, x, z, y, R) {
  const w = 1.4 + R() * 2.2, d = 1.2 + R() * 1.8, h = 0.9 + R() * 1.0;
  const c = _c(R() < 0.6 ? '#c4c7ca' : '#a9adb1');
  pb.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, c, RM.metal);
  // fan grilles on top
  for (let k = 0; k < (w > 2.4 ? 2 : 1); k++) {
    const fx = x - w / 2 + (k + 0.5) * w / (w > 2.4 ? 2 : 1);
    pb.cyl(fx, z, 0.42, 0.42, y + h, y + h + 0.06, _c('#2a2c2e'), RM.dark, 6, true);
  }
}
function billboard(ch, t, y, R) {
  // face the longer street side
  const w = t.x1 - t.x0, d = t.z1 - t.z0;
  const alongX = w >= d;
  const L = Math.min(12, (alongX ? w : d) - 2), Hb = L / 2.67;
  if (L < 5) return;
  const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2;
  const off = (alongX ? d : w) * 0.3;
  const face = R() < 0.5 ? 1 : -1;
  const px = alongX ? cx : cx + off * face, pz = alongX ? cz + off * face : cz;
  const y0 = y + 2.4, y1 = y0 + Hb, hl = L / 2;
  const steel = _c('#3a3d42');
  // any ad that can show (a photo-only ad waits for its picture)
  const avail = ADS.map((a, k) => k).filter(k => !ADS[k].photoOnly || Art[ADS[k].id]);
  const i = avail[Math.floor(R() * avail.length)];
  const u0 = (i % AD_COLS) * 682 / 2048, u1 = u0 + 682 / 2048, v1 = 1 - Math.floor(i / AD_COLS) / AD_ROWS, v0 = v1 - 1 / AD_ROWS;
  const rm = [0.6, 0], white = _c('#ffffff');
  if (alongX) {
    for (const s of [-0.3, 0.3]) ch.trim.box(px + s * L - 0.18, px + s * L + 0.18, y, y0, pz - 0.18, pz + 0.18, steel, RM.metal);
    const zf = pz + 0.15 * face;
    const A = [px - hl, y0, zf], B = [px + hl, y0, zf], C2 = [px + hl, y1, zf], D = [px - hl, y1, zf];
    if (face > 0) ch.ads.quad(A, B, C2, D, white, rm, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    else ch.ads.quad(B, A, D, C2, white, rm, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    ch.trim.box(px - hl - 0.1, px + hl + 0.1, y0 - 0.15, y1 + 0.15, pz - 0.12, pz + 0.12, steel, RM.metal);
    ch.trim.box(px - hl, px + hl, y0 - 0.3, y0 - 0.2, Math.min(pz + face * 0.2, pz + face * 1.1), Math.max(pz + face * 0.2, pz + face * 1.1), steel, RM.metal);
  } else {
    for (const s of [-0.3, 0.3]) ch.trim.box(px - 0.18, px + 0.18, y, y0, pz + s * L - 0.18, pz + s * L + 0.18, steel, RM.metal);
    const xf = px + 0.15 * face;
    const A = [xf, y0, pz + hl], B = [xf, y0, pz - hl], C2 = [xf, y1, pz - hl], D = [xf, y1, pz + hl];
    if (face > 0) ch.ads.quad(A, B, C2, D, white, rm, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    else ch.ads.quad(B, A, D, C2, white, rm, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    ch.trim.box(px - 0.12, px + 0.12, y0 - 0.15, y1 + 0.15, pz - hl - 0.1, pz + hl + 0.1, steel, RM.metal);
    ch.trim.box(Math.min(px + face * 0.2, px + face * 1.1), Math.max(px + face * 0.2, px + face * 1.1), y0 - 0.3, y0 - 0.2, pz - hl, pz + hl, steel, RM.metal);
  }
  // floodlights on the catwalk
  World.billboardLights = World.billboardLights || [];
  World.billboardLights.push({ x: px, z: pz, y: y0 - 0.2 });
  (World.billboards = World.billboards || []).push({ x: px, z: pz, y: (y0 + y1) / 2, ad: ADS[i].id, nx: alongX ? 0 : face, nz: alongX ? face : 0, L });
}

// ---------- houses ----------
function buildHouse(h) {
  const R = mulberry32(((h.x0 * 73856093) ^ (h.z0 * 19349663)) >>> 0);
  const ch = Chunks.get((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2);
  const r = R();
  let kind = r < 0.45 ? 'spanish' : r < 0.8 ? 'ranch' : 'craftsman';
  if (h.style === 'villa') kind = 'spanish';
  if (h.style === 'modern') kind = 'modern';
  if (h.style === 'bungalow' && kind === 'craftsman' && R() < 0.5) kind = 'ranch';
  const S = kind === 'modern' ? FSTYLES.modernHouse : kind === 'craftsman' || (kind === 'ranch' && R() < 0.4) ? FSTYLES.houseSiding : FSTYLES.house;
  const wealth = h.wealth !== undefined ? h.wealth : wealthAt((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2);
  let col = _c(S.wt === 6 ? LA_PAINT.siding[Math.floor(R() * LA_PAINT.siding.length)] : LA_PAINT.stucco[Math.floor(R() * LA_PAINT.stucco.length)]);
  if (wealth === 0) col = _c(WORN_PAINT[Math.floor(R() * WORN_PAINT.length)]);
  if (h.style === 'modern' || h.style === 'villa') col = new THREE.Color(h.color);
  const xtra = facadeExtra(wealth, 0);
  const B = CURB;
  const x0 = h.x0, x1 = h.x1, z0 = h.z0, z1 = h.z1;
  const wallH = h.wallH, floors = wallH > 5 ? 2 : 1, fh = wallH / floors;
  const front = h.front || 1;
  const seed = R() * 100;
  // the garage sits at the end of the front wall nearest the driveway
  const drive = City.parking.find(p => p.tag === 'drive' && Math.abs(p.z - (front < 0 ? z0 : z1)) < 12 && p.x > x0 - 8 && p.x < x1 + 8);
  const fw = x1 - x0;
  let garageU = 0, doorU = fw * (0.35 + R() * 0.3);
  if (h.doorU !== undefined) { doorU = h.doorU; garageU = h.garageU || 0; }
  else if (drive && fw > 9) {
    const east = drive.x > (x0 + x1) / 2;
    // front wall runs west->east when the front faces south, east->west when it faces north
    const uEast = front > 0 ? fw - 3.0 : 3.0, uWest = front > 0 ? 3.0 : fw - 3.0;
    garageU = east ? uEast : uWest;
    doorU = garageU > fw / 2 ? Math.max(1.2, garageU - 4.6 - R() * 1.5) : Math.min(fw - 1.2, garageU + 4.6 + R() * 1.5);
  }
  const ww = lerp(S.ww[0], S.ww[1], R()), wh = lerp(S.wh[0], S.wh[1], R());
  const mull = S.mull[Math.floor(R() * S.mull.length)], fr = S.fr[Math.floor(R() * S.fr.length)];
  const walls = [[x0, z1, x1, z1], [x1, z1, x1, z0], [x1, z0, x0, z0], [x0, z0, x0, z1]];
  walls.forEach(([ax, az, bx, bz], wi) => {
    const len = Math.hypot(bx - ax, bz - az), nb = Math.max(1, Math.round(len / S.bay)), bW = len / nb;
    const isFront = (front > 0 && wi === 0) || (front < 0 && wi === 2);
    const F = fArr(S.wt, fh, bW, seed, ww, wh, S.sill, S.rec, 0, 4, floors, isFront ? garageU : 0, mull, fr, xtra, isFront ? doorU : -1);
    ch.fac.wall(ax, az, bx, bz, B, B + wallH, col, F, 0);
  });
  if (kind === 'modern') { modernHouseTop(ch, h, col, R, wallH, front, doorU); return; }
  // roof
  const pitchK = kind === 'spanish' ? 0.75 : kind === 'craftsman' ? 0.85 : 0.6;
  const rh = h.roofH * pitchK, o = kind === 'craftsman' ? 0.75 : kind === 'spanish' ? 0.4 : 0.6;
  const yE = B + wallH, yR = yE + rh;
  const pb = kind === 'spanish' ? ch.tile : ch.shingle;
  const hip = kind === 'spanish' ? R() < 0.7 : kind === 'ranch' ? R() < 0.5 : false;
  const rc = kind === 'spanish' ? _c('#ffffff') : _c(['#7a7672', '#5d5f63', '#6e5a4a', '#8a8580', '#4a4c50'][Math.floor(R() * 5)]);
  roofOver(pb, ch, x0 - o, x1 + o, z0 - o, z1 + o, yE, yR, hip, rc, col, S, seed, x0, x1, z0, z1, B + wallH);
  // (V145: solar panels on the slope that faces the sun, on some of the houses)
  if (hash2(x0 * 1.31 + 7.7, z0 * 0.73) < (kind === 'spanish' ? 0.14 : 0.3)) roofSolar(ch, x0 - o, x1 + o, z0 - o, z1 + o, yE, yR, hip);
  // fascia board along the eaves
  const fc = kind === 'spanish' ? col.clone().multiplyScalar(0.9) : _c('#f2f0ea');
  if (kind !== 'spanish') {
    ch.trim.box(x0 - o, x1 + o, yE - 0.22, yE, z0 - o, z0 - o + 0.05, fc, RM.paint);
    ch.trim.box(x0 - o, x1 + o, yE - 0.22, yE, z1 + o - 0.05, z1 + o, fc, RM.paint);
    ch.trim.box(x0 - o, x0 - o + 0.05, yE - 0.22, yE, z0 - o, z1 + o, fc, RM.paint);
    ch.trim.box(x1 + o - 0.05, x1 + o, yE - 0.22, yE, z0 - o, z1 + o, fc, RM.paint);
  }
  // eave soffits
  ch.trim.quad([x0 - o, yE - 0.02, z0 - o], [x1 + o, yE - 0.02, z0 - o], [x1 + o, yE - 0.02, z1 + o], [x0 - o, yE - 0.02, z1 + o], _c('#d8d4cc'), RM.paint);
  // chimney
  if (kind !== 'spanish' && R() < 0.5) {
    const cx = R() < 0.5 ? x0 + 1.2 : x1 - 1.2, cz = (z0 + z1) / 2 + (R() - 0.5) * 2;
    ch.trim.box(cx - 0.45, cx + 0.45, B + wallH - 1, yR + 0.9, cz - 0.4, cz + 0.4, _c('#8a5a48'), RM.conc);
  }
  // craftsman porch: a low roof on two square columns over the front door
  if (kind === 'craftsman') {
    const zf = front > 0 ? z1 : z0, dz = front;
    const ux = front > 0 ? x0 + doorU : x1 - doorU;
    const pw = 3.6, pd = 2.2;
    ch.trim.box(ux - pw / 2, ux + pw / 2, B, B + 0.35, Math.min(zf, zf + dz * pd), Math.max(zf, zf + dz * pd), _c('#b8b2a6'), RM.conc);
    for (const sx of [-1, 1]) {
      const cx = ux + sx * (pw / 2 - 0.25), cz = zf + dz * (pd - 0.25);
      ch.trim.box(cx - 0.2, cx + 0.2, B + 0.35, B + 2.6, cz - 0.2, cz + 0.2, _c('#f0ece2'), RM.paint);
    }
    const yP = B + 2.6;
    const zA = zf, zB = zf + dz * (pd + 0.3);
    const pa = [ux - pw / 2 - 0.3, yP + 0.5, zA], pbb = [ux + pw / 2 + 0.3, yP + 0.5, zA], pc = [ux + pw / 2 + 0.3, yP, zB], pd2 = [ux - pw / 2 - 0.3, yP, zB];
    if (dz > 0) ch.shingle.quad(pa, pd2, pc, pbb, rc, [0.85, 0], [0, 0], [0, pd], [pw + 0.6, pd], [pw + 0.6, 0]);
    else ch.shingle.quad(pa, pbb, pc, pd2, rc, [0.85, 0], [0, 0], [pw + 0.6, 0], [pw + 0.6, pd], [0, pd]);
  }
  // front walk and driveway
  const zf = front > 0 ? z1 : z0;
  const block = City.blocks.find(bk => (x0 + x1) / 2 > bk.x0 && (x0 + x1) / 2 < bk.x1 && (z0 + z1) / 2 > bk.z0 && (z0 + z1) / 2 < bk.z1);
  if (block) {
    const zc = front > 0 ? block.z1 : block.z0;
    const dx = front > 0 ? x0 + doorU : x1 - doorU;
    groundStrip(ch.trim, dx - 0.6, dx + 0.6, Math.min(zf, zc), Math.max(zf, zc), _c('#c9c5bc'));
    if (garageU > 0) {
      const gx = front > 0 ? x0 + garageU : x1 - garageU;
      groundStrip(ch.trim, gx - 2.7, gx + 2.7, Math.min(zf, zc), Math.max(zf, zc), _c('#d2cec4'));
    }
  }
  World.housePorches = World.housePorches || [];
  World.housePorches.push({ x: front > 0 ? x0 + doorU : x1 - doorU, z: zf + front * 0.6, front });
}
function groundStrip(pb, x0, x1, z0, z1, col) {
  const y = CURB + 0.012;
  pb.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col, [0.85, 0]);
}
// a hip or gable roof over the eave rectangle, with gable ends drawn as wall
function roofOver(pb, ch, X0, X1, Z0, Z1, yE, yR, hip, rc, wallCol, S, seed, x0, x1, z0, z1, yW) {
  const alongX = X1 - X0 >= Z1 - Z0;
  const rm = [0.8, 0];
  const uvq = (a, b, c, d) => {
    // u along the eave a->b, v up the slope
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const ex = (b[0] - a[0]) / L, ez = (b[2] - a[2]) / L;
    const pr = p => [(p[0] - a[0]) * ex + (p[2] - a[2]) * ez, Math.hypot(...[p[0] - a[0] - ((p[0] - a[0]) * ex + (p[2] - a[2]) * ez) * ex, p[1] - a[1], p[2] - a[2] - ((p[0] - a[0]) * ex + (p[2] - a[2]) * ez) * ez])];
    return [pr(a), pr(b), pr(c), pr(d)];
  };
  const q = (a, b, c, d) => { const uv = uvq(a, b, c, d); pb.quad(a, b, c, d, rc, rm, uv[0], uv[1], uv[2], uv[3]); };
  const t3 = (a, b, c) => { const uv = uvq(a, b, c, c); pb.tri(a, b, c, rc, rm, uv[0], uv[1], uv[2]); };
  if (alongX) {
    const zc = (Z0 + Z1) / 2, half = (Z1 - Z0) / 2;
    const rx0 = hip ? X0 + half : X0, rx1 = hip ? X1 - half : X1;
    q([X0, yE, Z1], [X1, yE, Z1], [rx1, yR, zc], [rx0, yR, zc]);
    q([X1, yE, Z0], [X0, yE, Z0], [rx0, yR, zc], [rx1, yR, zc]);
    if (hip) { t3([X0, yE, Z0], [X0, yE, Z1], [rx0, yR, zc]); t3([X1, yE, Z1], [X1, yE, Z0], [rx1, yR, zc]); }
    else {
      // gable ends: a strip up to where the roof crosses the wall line, then the triangle to the ridge
      const F = fArr(S.wt, 3, 3, seed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
      const k = (yR - yE) / half, yb = yE + ((Z1 - Z0) - (z1 - z0)) / 2 * k;
      ch.fac.wall(x0, z0, x0, z1, yW, yb, wallCol, F); ch.fac.gable(x0, z0, x0, z1, yb, yR, wallCol, F);
      ch.fac.wall(x1, z1, x1, z0, yW, yb, wallCol, F); ch.fac.gable(x1, z1, x1, z0, yb, yR, wallCol, F);
    }
  } else {
    const xc = (X0 + X1) / 2, half = (X1 - X0) / 2;
    const rz0 = hip ? Z0 + half : Z0, rz1 = hip ? Z1 - half : Z1;
    q([X1, yE, Z1], [X1, yE, Z0], [xc, yR, rz0], [xc, yR, rz1]);
    q([X0, yE, Z0], [X0, yE, Z1], [xc, yR, rz1], [xc, yR, rz0]);
    if (hip) { t3([X1, yE, Z0], [X0, yE, Z0], [xc, yR, rz0]); t3([X0, yE, Z1], [X1, yE, Z1], [xc, yR, rz1]); }
    else {
      const F = fArr(S.wt, 3, 3, seed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
      const k = (yR - yE) / half, yb = yE + ((X1 - X0) - (x1 - x0)) / 2 * k;
      ch.fac.wall(x1, z0, x0, z0, yW, yb, wallCol, F); ch.fac.gable(x1, z0, x0, z0, yb, yR, wallCol, F);
      ch.fac.wall(x0, z1, x1, z1, yW, yb, wallCol, F); ch.fac.gable(x0, z1, x1, z1, yb, yR, wallCol, F);
    }
  }
}

// ---------- pools: coping, a tiled basin with a shallow and a deep end, clear water that glows at night ----------
function buildPools() {
  const wallC = _c('#a6dbe9'), floorC = _c('#8ccbe0'), laneC = _c('#2a5a8a'), rail = _c('#d8dde2'), rmT = [0.22, 0];
  for (const p of City.pools) {
    const ch = Chunks.get((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2);
    const y = CURB;
    const c = _c('#e8e2d4');
    ch.trim.box(p.x0 - 1.0, p.x1 + 1.0, y, y + 0.06, p.z0 - 1.0, p.z0, c, RM.conc);
    ch.trim.box(p.x0 - 1.0, p.x1 + 1.0, y, y + 0.06, p.z1, p.z1 + 1.0, c, RM.conc);
    ch.trim.box(p.x0 - 1.0, p.x0, y, y + 0.06, p.z0, p.z1, c, RM.conc);
    ch.trim.box(p.x1, p.x1 + 1.0, y, y + 0.06, p.z0, p.z1, c, RM.conc);
    const wy = p.wy !== undefined ? p.wy : y - 0.12;
    ch.pool.quad([p.x0, wy, p.z0], [p.x0, wy, p.z1], [p.x1, wy, p.z1], [p.x1, wy, p.z0], _c('#ffffff'), [0.05, 0], [p.x0 / 3, p.z0 / 3], [p.x0 / 3, p.z1 / 3], [p.x1 / 3, p.z1 / 3], [p.x1 / 3, p.z0 / 3]);
    // the basin, in steps along the long side so the floor can slope from the shallow end to the deep end
    const L = p.long === 'x', a0 = L ? p.x0 : p.z0, a1 = L ? p.x1 : p.z1, b0 = L ? p.z0 : p.x0, b1 = L ? p.z1 : p.x1;
    const P3 = (a, b, yy) => (L ? [a, yy, b] : [b, yy, a]);
    const mid = (b0 + b1) / 2, fy = a => y - poolDepth(p, L ? a : mid, L ? mid : a);
    const N = 12;
    for (let i = 0; i < N; i++) {
      const aa = lerp(a0, a1, i / N), ab = lerp(a0, a1, (i + 1) / N), ya = fy(aa), yb = fy(ab);
      ch.basin.quadOut(P3(aa, b0, ya), P3(aa, b1, ya), P3(ab, b1, yb), P3(ab, b0, yb), floorC, rmT, [0, 1, 0]);
      ch.basin.quadOut(P3(aa, b0, ya), P3(ab, b0, yb), P3(ab, b0, y), P3(aa, b0, y), wallC, rmT, L ? [0, 0, 1] : [1, 0, 0]);
      ch.basin.quadOut(P3(aa, b1, ya), P3(ab, b1, yb), P3(ab, b1, y), P3(aa, b1, y), wallC, rmT, L ? [0, 0, -1] : [-1, 0, 0]);
    }
    ch.basin.quadOut(P3(a0, b0, fy(a0)), P3(a0, b1, fy(a0)), P3(a0, b1, y), P3(a0, b0, y), wallC, rmT, L ? [1, 0, 0] : [0, 0, 1]);
    ch.basin.quadOut(P3(a1, b0, fy(a1)), P3(a1, b1, fy(a1)), P3(a1, b1, y), P3(a1, b0, y), wallC, rmT, L ? [-1, 0, 0] : [0, 0, -1]);
    // lane lines on the long hotel pools, a dark line along the tiles at the waterline
    if (a1 - a0 > 12) for (const t of [0.33, 0.67]) {
      const bm = lerp(b0, b1, t);
      for (let i = 1; i < N - 1; i++) {
        const aa = lerp(a0, a1, i / N), ab = lerp(a0, a1, (i + 1) / N);
        ch.basin.quadOut(P3(aa, bm - 0.12, fy(aa) + 0.01), P3(aa, bm + 0.12, fy(aa) + 0.01), P3(ab, bm + 0.12, fy(ab) + 0.01), P3(ab, bm - 0.12, fy(ab) + 0.01), laneC, rmT, [0, 1, 0]);
      }
    }
    // loungers along both long sides of the hotel pools: a white frame, a cushion, the back raised at the far end
    if (a1 - a0 > 12) {
      p.loungers = [];
      const frame = _c('#f2efe6'), cushion = _c(['#2a8ad8', '#f2efe6', '#e8c040', '#2ab88a'][Math.floor(Math.abs(p.x0 * 7 + p.z0) % 4)]);
      for (const side of [-1, 1]) for (let a = a0 + 1.4; a < a1 - 1; a += 2.3) {
        const bEdge = side < 0 ? b0 - 1.0 : b1 + 1.0, bMid = bEdge + side * 1.05;
        const [lx, , lz] = P3(a, bMid, 0);
        // (lying with the head at the far end, feet toward the water)
        const head = side, hx = L ? 0 : head, hz = L ? head : 0;
        const w = 0.32, len = 0.95;
        const X0 = lx - (L ? w : len), X1 = lx + (L ? w : len), Z0 = lz - (L ? len : w), Z1 = lz + (L ? len : w);
        ch.trim.box(X0, X1, y + 0.22, y + 0.3, Z0, Z1, frame, RM.plastic);
        ch.trim.box(X0 + 0.04, X1 - 0.04, y + 0.3, y + 0.36, Z0 + 0.04, Z1 - 0.04, cushion, RM.fabric);
        for (const [fx, fz] of [[X0 + 0.05, Z0 + 0.05], [X1 - 0.05, Z0 + 0.05], [X0 + 0.05, Z1 - 0.05], [X1 - 0.05, Z1 - 0.05]]) ch.trim.box(fx - 0.03, fx + 0.03, y, y + 0.22, fz - 0.03, fz + 0.03, frame, RM.plastic);
        // the raised back
        const bx0 = lx + hx * 0.45, bz0 = lz + hz * 0.45, bx1 = lx + hx * 0.95, bz1 = lz + hz * 0.95;
        const sx = L ? w : 0, sz = L ? 0 : w;
        ch.trim.quadOut([bx0 - sx, y + 0.36, bz0 - sz], [bx0 + sx, y + 0.36, bz0 + sz], [bx1 + sx, y + 0.8, bz1 + sz], [bx1 - sx, y + 0.8, bz1 - sz], cushion, RM.fabric, [-hx, 1, -hz]);
        p.loungers.push({ x: lx - hx * 0.1, z: lz - hz * 0.1, h: Math.atan2(-hx, -hz), taken: false });
      }
    }
    // a ladder at the deep end: two rails curving over the coping and three rungs
    const la = a1 - 0.7, lb = b0 + 0.05;
    for (const off of [-0.25, 0.25]) {
      const [x, , z] = P3(la + off, lb, 0);
      ch.trim.cyl(x, z, 0.025, 0.025, y - 1.2, y + 0.8, rail, RM.metal, 6);
    }
    for (const yy of [y - 0.25, y - 0.6, y - 0.95]) { const A = P3(la - 0.25, lb + 0.06, yy), B = P3(la + 0.25, lb + 0.06, yy); ch.trim.box(Math.min(A[0], B[0]) - 0.02, Math.max(A[0], B[0]) + 0.02, yy - 0.02, yy + 0.02, Math.min(A[2], B[2]) - 0.02, Math.max(A[2], B[2]) + 0.02, rail, RM.metal); }
  }
}

// ---------- the rest of the static details from the layout (rooftop units, cranes, tanks, chimneys, ramps, quay walls) ----------
function buildDetails() {
  const det = new PBRBuilder();
  const B = CURB;
  for (const d of City.details) det.box(d.x0, d.x1, d.y0 + (d.y0 < 0.5 ? B : 0), d.y1, d.z0, d.z1, _c(d.c), d.y0 > 3 ? RM.metal : RM.conc);
  for (const c of City.cyls) det.cyl(c.x, c.z, c.r, c.r2, c.y0 + (c.y0 < 0.5 ? B : 0), c.y1 + (c.y0 < 0.5 ? B : 0), _c(c.c), c.r < 0.5 ? RM.metal : RM.conc, Math.max(c.seg, 10));
  for (const ch of City.chimneys) det.cyl(ch.x, ch.z, ch.r * 1.15, ch.r, B, ch.h, _c('#8d5a4a'), RM.conc, 14);
  for (const t of City.tanks) { det.cyl(t.x, t.z, t.r, t.r, B, t.h, _c('#d9d6cf'), [0.5, 0.6], 20); det.cyl(t.x, t.z, t.r, 0.6, t.h, t.h + 1.4, _c('#bfbcb4'), [0.5, 0.6], 20); }
  for (const c of City.cranes) {
    const orange = _c('#c4502a'), cream = _c('#e9e4d8'), dark = _c('#2d3036');
    const L = (a, b) => (c.dir === 0 ? [c.x + a, c.z + b] : [c.x + b, c.z + a]);
    const bx = (a0, a1, y0, y1, b0, b1, col) => {
      const [x0, z0] = L(a0, b0), [x1, z1] = L(a1, b1);
      det.box(Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), col, RM.metal);
    };
    for (const [a, b] of [[-9, -5], [9, -5], [-9, 5], [9, 5]]) bx(a - 0.45, a + 0.45, B, 27, b - 0.45, b + 0.45, orange);
    // cross bracing between the legs
    for (const b of [-5, 5]) for (let k = 0; k < 3; k++) bx(-9, 9, 6 + k * 7, 6.5 + k * 7, b - 0.2, b + 0.2, orange);
    bx(-9.5, 9.5, 24, 26, -5.5, -4.5, orange); bx(-9.5, 9.5, 24, 26, 4.5, 5.5, orange);
    bx(-22, 48, 27, 29, -1.4, 1.4, orange);
    bx(-20, -10, 29, 33, -3, 3, cream);
    bx(4, 8, 24.5, 27, -1.6, 1.6, cream);
    bx(-0.4, 0.4, 29, 40, -0.4, 0.4, orange);
    bx(46, 47, 20, 27, -0.15, 0.15, dark);
  }
  for (const r of City.ramps) {
    const sh = Math.sin(r.h), ch = Math.cos(r.h);
    const base = groundBase(r.x, r.z);
    const P3 = (side, along, y) => [r.x + along * sh - side * ch, y + base, r.z + along * ch + side * sh];
    const hw = r.wid / 2, hl = r.len / 2;
    const top = _c('#e08a2a'), side = _c('#3a3f47'), stripe = _c('#f2efe6');
    det.quad(P3(-hw, -hl, 0.02), P3(-hw, hl, r.ht), P3(hw, hl, r.ht), P3(hw, -hl, 0.02), top, RM.metal);
    det.quad(P3(-hw * 0.12, -hl, 0.04), P3(-hw * 0.12, hl, r.ht + 0.02), P3(hw * 0.12, hl, r.ht + 0.02), P3(hw * 0.12, -hl, 0.04), stripe, RM.paint);
    det.tri(P3(-hw, -hl, 0), P3(-hw, hl, r.ht), P3(-hw, hl, 0), side, RM.metal);
    det.tri(P3(hw, -hl, 0), P3(hw, hl, 0), P3(hw, hl, r.ht), side, RM.metal);
    det.quad(P3(-hw, hl, 0), P3(-hw, hl, r.ht), P3(hw, hl, r.ht), P3(hw, hl, 0), side, RM.metal);
  }
  // quay walls and the jetty
  const wallC = _c('#6f6c66');
  const wq = (a, b, c, d) => det.quad(a, b, c, d, wallC, RM.conc);
  // (the east quay down to the south coast; the old south quay as far as the bay's east quay, once there's land
  // beyond it: V65)
  wq([QUAY_E, B, -500], [QUAY_E, -4, -500], [QUAY_E, -4, QUAY_S2], [QUAY_E, B, QUAY_S2]);
  wq([JX1, B, QUAY_S], [JX1, -4, QUAY_S], [QUAY_SX, -4, QUAY_S], [QUAY_SX, B, QUAY_S]);
  wq([JX1, B, QUAY_S], [JX1, B, JETTY_END], [JX1, -4, JETTY_END], [JX1, -4, QUAY_S]);
  wq([JX0, B, BEACH_Z0], [JX0, -4, BEACH_Z0], [JX0, -4, JETTY_END], [JX0, B, JETTY_END]);
  wq([JX0, B, JETTY_END], [JX0, -4, JETTY_END], [JX1, -4, JETTY_END], [JX1, B, JETTY_END]);
  // breakwater rocks along the jetty
  const RR = mulberry32(9);
  for (let z = BEACH_Z0 + 4; z < JETTY_END; z += 3.2) for (const sx of [JX0 - 1.6, JX1 + 1.6]) {
    const s = 1 + RR() * 1.1;
    det.box(sx - s, sx + s, -2.5, -0.4 + RR() * 0.6, z - s, z + s, _c('#5d5a55').multiplyScalar(0.8 + RR() * 0.4), [0.95, 0]);
  }
  // the boat for the finale
  {
    const b = City.places.boat;
    det.box(b.x - 2, b.x + 2, -1.2, 0.4, b.z - 6, b.z + 6, _c('#f2efe6'), [0.4, 0]);
    det.box(b.x - 1.6, b.x + 1.6, 0.4, 1.6, b.z - 1, b.z + 2.5, _c('#2a3a5a'), [0.3, 0.2]);
    det.box(b.x - 2.05, b.x + 2.05, -0.2, 0.1, b.z - 6.05, b.z + 6.05, _c('#2f5dff'), [0.4, 0]);
  }
  const mesh = new THREE.Mesh(det.build(), pbrMaterial({ key: 'det', mat: {} }));
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
}
