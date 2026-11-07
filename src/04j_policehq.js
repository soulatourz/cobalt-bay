// ============================================================
// Police HQ, drawn: a granite-clad ground floor with a glass lobby under a canopy, two concrete floors of
// deep-set windows above, the department's name across the front and a radio mast on the roof; inside, every
// room fitted out (counter and security glass, desks and screens, the cells and their bars, the one-way
// mirror, roll call, lockers, the armory cage, a kitchenette and a gym); out back, the walled lot with its
// sliding gates, stall lines, the garage with its lifts, a solar carport and the helipad.
// ============================================================
// the department's own pictures: the seal, flags, maps and screens, posters, signs
const PHQ_CELLS = {
  seal: [0, 0, 256, 256], flagCity: [256, 0, 256, 128], flagState: [256, 128, 256, 128], map: [512, 0, 512, 256], cctv: [1024, 0, 512, 256],
  dispatch: [1536, 0, 512, 256], wanted: [0, 256, 512, 256], notice: [512, 256, 512, 256], caseboard: [1024, 256, 512, 256], rollcall: [1536, 256, 512, 256],
  news: [0, 512, 512, 256], height: [512, 512, 256, 512], poster1: [768, 512, 256, 256], poster2: [768, 768, 256, 256], clock: [0, 768, 256, 256], whiteboard: [256, 768, 256, 256],
  signBig: [1024, 512, 1024, 128], signSub: [1024, 640, 1024, 128], police: [1024, 768, 1024, 128], lotText: [1024, 896, 768, 128], exitSign: [1792, 896, 256, 128],
};
function phqUV(cell) { const [x, y, w, h] = PHQ_CELLS[cell]; return [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024]; }
function makePHQAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d'), R = mulberry32(911);
  const at = k => PHQ_CELLS[k];
  const font = (px, w = 700) => `${w} ${px}px "Barlow Semi Condensed", Arial, sans-serif`;
  const textFit = (k, str, col, h = 0.7, w = 900, fill = 0.94) => {
    const [x, y, cw, ch] = at(k);
    g.save(); g.font = `${w} ${Math.round(ch * h)}px "Oswald", "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = Math.min(1, cw * fill / Math.max(1, g.measureText(str).width));
    g.translate(x + cw / 2, y + ch / 2 + ch * 0.04); g.scale(s, 1); g.fillStyle = col; g.fillText(str, 0, 0); g.restore();
  };
  // the seal (same design as on the cars, larger)
  {
    const [x, y, w] = at('seal'), cx = x + w / 2, cy = y + w / 2, Rr = w * 0.47;
    g.fillStyle = '#c8a040'; g.beginPath(); g.arc(cx, cy, Rr, 0, TAU); g.fill();
    g.fillStyle = '#13234a'; g.beginPath(); g.arc(cx, cy, Rr * 0.94, 0, TAU); g.fill();
    g.fillStyle = '#d8b04a'; g.beginPath(); g.arc(cx, cy, Rr * 0.66, 0, TAU); g.fill();
    g.fillStyle = '#f2efe6'; g.font = font(Math.round(w * 0.1), 800); g.textAlign = 'center'; g.textBaseline = 'middle';
    const arc = (str, a0, a1, r, flip) => { for (let k = 0; k < str.length; k++) { const a = lerp(a0, a1, (k + 0.5) / str.length); g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2)); g.fillText(str[k], 0, 0); g.restore(); } };
    arc('COBALT BAY', -Math.PI * 0.9, -Math.PI * 0.1, Rr * 0.8, false);
    arc('POLICE', Math.PI * 0.8, Math.PI * 0.2, Rr * 0.8, true);
    g.fillStyle = '#13234a';
    g.beginPath(); for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + k / 14 * TAU, r = k % 2 ? Rr * 0.2 : Rr * 0.46; g.lineTo(cx + Math.cos(a) * r, cy - Rr * 0.08 + Math.sin(a) * r); } g.closePath(); g.fill();
    g.strokeStyle = '#2d5c9a'; g.lineWidth = w * 0.025;
    for (let k = 0; k < 2; k++) { g.beginPath(); for (let t = -1; t <= 1.001; t += 0.05) { const px = cx + t * Rr * 0.55, py = cy + Rr * (0.36 + k * 0.12) + Math.sin(t * 9) * Rr * 0.035; t <= -1 ? g.moveTo(px, py) : g.lineTo(px, py); } g.stroke(); }
  }
  // flags: the city's (blue and white with the gold star) and the state's (a bear-free original: green hills, a sun)
  { const [x, y, w, h] = at('flagCity'); g.fillStyle = '#1d3f8a'; g.fillRect(x, y, w, h); g.fillStyle = '#f2efe6'; g.fillRect(x, y + h * 0.4, w, h * 0.2); g.fillStyle = '#d8b04a'; g.beginPath(); for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + k / 14 * TAU, r = k % 2 ? h * 0.12 : h * 0.3; g.lineTo(x + w * 0.22 + Math.cos(a) * r, y + h * 0.5 + Math.sin(a) * r); } g.fill(); }
  { const [x, y, w, h] = at('flagState'); g.fillStyle = '#f2efe6'; g.fillRect(x, y, w, h); g.fillStyle = '#c8322c'; g.fillRect(x, y + h * 0.82, w, h * 0.18); g.fillStyle = '#3a6a3a'; g.beginPath(); g.moveTo(x, y + h * 0.82); for (let t = 0; t <= 1.001; t += 0.05) g.lineTo(x + t * w, y + h * (0.62 + 0.1 * Math.sin(t * 7))); g.lineTo(x + w, y + h * 0.82); g.fill(); g.fillStyle = '#e8a83a'; g.beginPath(); g.arc(x + w * 0.7, y + h * 0.35, h * 0.14, 0, TAU); g.fill(); }
  // a map of the city: the street grid, the park, the bay
  { const [x, y, w, h] = at('map'); g.fillStyle = '#e8e4d8'; g.fillRect(x, y, w, h); g.fillStyle = '#9fc8dc'; g.fillRect(x, y + h * 0.86, w, h * 0.14); g.fillStyle = '#b8d4a0'; g.fillRect(x + w * 0.3, y + h * 0.36, w * 0.14, h * 0.18); g.strokeStyle = '#ffffff'; g.lineWidth = 4; for (let i = 0; i <= 14; i++) { g.beginPath(); g.moveTo(x + i * w / 14, y); g.lineTo(x + i * w / 14, y + h * 0.86); g.stroke(); } for (let j = 0; j <= 12; j++) { g.beginPath(); g.moveTo(x, y + j * h * 0.86 / 12); g.lineTo(x + w, y + j * h * 0.86 / 12); g.stroke(); } g.fillStyle = '#c8322c'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + R() * w, y + R() * h * 0.8, 4, 0, TAU); g.fill(); } g.fillStyle = '#13234a'; g.font = font(22, 800); g.textAlign = 'left'; g.fillText('CENTRAL DIVISION', x + 12, y + 26); g.strokeStyle = '#13234a'; g.lineWidth = 3; g.strokeRect(x + w * 0.18, y + h * 0.3, w * 0.24, h * 0.3); }
  // CCTV: four camera feeds with timestamps
  { const [x, y, w, h] = at('cctv'); g.fillStyle = '#05070a'; g.fillRect(x, y, w, h); for (let k = 0; k < 4; k++) { const fx = x + (k % 2) * w / 2 + 3, fy = y + Math.floor(k / 2) * h / 2 + 3, fw = w / 2 - 6, fh = h / 2 - 6; const grd = g.createLinearGradient(fx, fy, fx, fy + fh); grd.addColorStop(0, '#5a6066'); grd.addColorStop(1, '#2a2e32'); g.fillStyle = grd; g.fillRect(fx, fy, fw, fh); g.fillStyle = 'rgba(200,205,210,0.5)'; for (let n = 0; n < 6; n++) g.fillRect(fx + R() * fw, fy + fh * (0.4 + R() * 0.5), 8 + R() * 30, 4 + R() * 30); g.fillStyle = '#e8e8e8'; g.font = font(13, 600); g.textAlign = 'left'; g.fillText(['LOBBY', 'LOT EAST', 'CELLS', 'GATE W'][k] + '  CAM ' + (k + 1), fx + 6, fy + 16); } }
  // dispatch: a dark map with unit markers and a call list
  { const [x, y, w, h] = at('dispatch'); g.fillStyle = '#0c1a26'; g.fillRect(x, y, w, h); g.strokeStyle = '#1e3a52'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(x + i * w * 0.6 / 12, y); g.lineTo(x + i * w * 0.6 / 12, y + h); g.stroke(); g.beginPath(); g.moveTo(x, y + i * h / 12); g.lineTo(x + w * 0.6, y + i * h / 12); g.stroke(); } for (let k = 0; k < 10; k++) { g.fillStyle = R() < 0.3 ? '#ff5a4f' : '#5bd0ff'; g.beginPath(); g.arc(x + R() * w * 0.6, y + R() * h, 4, 0, TAU); g.fill(); } g.fillStyle = '#132a3c'; g.fillRect(x + w * 0.6, y, w * 0.4, h); g.font = font(14, 600); g.textAlign = 'left'; ['415 DISTURB  · 4TH/BAY', '211 SILENT  · SANDLINE', 'TRAFFIC STOP · 1A12', '10-8  3A27', 'AMB REQ  · CALDER FLATS', 'BOLO GREY SEDAN', '459 ALARM · IRONWORKS', 'CODE 4 · 5L40'].forEach((s, i) => { g.fillStyle = i < 2 ? '#ffb547' : '#cfe4f2'; g.fillText(s, x + w * 0.62, y + 24 + i * 28); }); }
  // a board of wanted posters
  { const [x, y, w, h] = at('wanted'); g.fillStyle = '#7a5a3a'; g.fillRect(x, y, w, h); for (let k = 0; k < 4; k++) { const px = x + 14 + k * 124, py = y + 14; g.fillStyle = '#f2ede0'; g.fillRect(px, py, 110, 226); g.fillStyle = '#141414'; g.font = font(22, 900); g.textAlign = 'center'; g.fillText('WANTED', px + 55, py + 26); g.fillStyle = ['#c8a888', '#8a6248', '#e0c0a0', '#5a3a2a'][k]; g.fillRect(px + 20, py + 40, 70, 84); g.fillStyle = '#2a2a2a'; g.fillRect(px + 20, py + 40, 70, 22); g.fillStyle = '#333'; g.font = font(11, 600); for (let l = 0; l < 6; l++) g.fillRect(px + 12, py + 140 + l * 12, 86 - (l % 3) * 12, 5); g.font = font(16, 800); g.fillStyle = '#8a1a1a'; g.fillText('$' + (5 + k * 5) + ',000', px + 55, py + 216); } }
  // a corkboard of notices
  { const [x, y, w, h] = at('notice'); g.fillStyle = '#b08a5a'; g.fillRect(x, y, w, h); for (let k = 0; k < 9; k++) { const px = x + 10 + R() * (w - 120), py = y + 10 + R() * (h - 120); g.fillStyle = ['#f6f2e8', '#fff7b0', '#e8f0ff', '#ffe0e0'][k % 4]; g.save(); g.translate(px + 50, py + 55); g.rotate((R() - 0.5) * 0.2); g.fillRect(-50, -55, 100, 110); g.fillStyle = '#444'; for (let l = 0; l < 7; l++) g.fillRect(-40, -40 + l * 12, 80 - R() * 30, 4); g.fillStyle = '#c8322c'; g.beginPath(); g.arc(0, -50, 4, 0, TAU); g.fill(); g.restore(); } }
  // the case board: photos, notes and red string
  { const [x, y, w, h] = at('caseboard'); g.fillStyle = '#f4f4f0'; g.fillRect(x, y, w, h); const pts = []; for (let k = 0; k < 8; k++) { const px = x + 20 + (k % 4) * 120 + R() * 20, py = y + 20 + Math.floor(k / 4) * 120 + R() * 10; pts.push([px + 40, py + 40]); g.fillStyle = '#fff'; g.fillRect(px, py, 84, 92); g.fillStyle = ['#7a6a5a', '#4a5a6a', '#8a7a5a', '#3a3a3a'][k % 4]; g.fillRect(px + 6, py + 6, 72, 60); g.fillStyle = '#222'; g.fillRect(px + 10, py + 74, 60, 5); } g.strokeStyle = '#c8322c'; g.lineWidth = 2; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineTo(pts[2][0], pts[2][1]); g.lineTo(pts[5][0], pts[5][1]); g.stroke(); }
  // the roll call slide
  { const [x, y, w, h] = at('rollcall'); g.fillStyle = '#13234a'; g.fillRect(x, y, w, h); g.fillStyle = '#d8b04a'; g.fillRect(x, y + 46, w, 4); g.fillStyle = '#f2efe6'; g.font = font(30, 800); g.textAlign = 'left'; g.fillText('ROLL CALL · WATCH 2', x + 20, y + 36); g.font = font(18, 600); ['· Burglary series: Ironworks, nights', '· Street racing on the beach road', '· BOLO: grey sedan, partial plate 7K', '· Community meeting Thursday 1900', '· Range qualification due this month'].forEach((s, i) => g.fillText(s, x + 24, y + 84 + i * 32)); }
  // the news on the break room TV
  { const [x, y, w, h] = at('news'); const live = artDraw(g, 'S1', x, y, w, h, 'fill'); if (!live) { g.fillStyle = '#20304a'; g.fillRect(x, y, w, h); } g.fillStyle = '#c8302a'; g.fillRect(x, y + h - 56, w, 34); g.fillStyle = '#fff'; g.font = font(20, 800); g.textAlign = 'left'; g.fillText('LIVE: TRAFFIC SNARLS ON THE HARBOR ROAD', x + 14, y + h - 33); if (!live) { g.fillStyle = '#d8b090'; g.beginPath(); g.arc(x + 150, y + 100, 40, 0, TAU); g.fill(); g.fillStyle = '#3a3a48'; g.fillRect(x + 94, y + 140, 112, 58); } }
  // the height chart behind the booking camera
  { const [x, y, w, h] = at('height'); g.fillStyle = '#e8e8e2'; g.fillRect(x, y, w, h); g.strokeStyle = '#1a1a1a'; g.fillStyle = '#1a1a1a'; g.font = font(18, 700); g.textAlign = 'left'; for (let k = 0; k <= 20; k++) { const yy = y + h - k * h / 20; g.lineWidth = k % 2 ? 1 : 3; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (k % 2 ? 60 : 110), yy); g.stroke(); if (k % 2 === 0 && k) g.fillText((k * 10) + '', x + 120, yy + 6); } }
  // posters: report it, and recruiting
  { const [x, y, w, h] = at('poster1');
    if (artDraw(g, 'S10', x, y, w, h)) {
      // the photo, the line on a band across the bottom
      g.fillStyle = 'rgba(19,35,74,0.92)'; g.fillRect(x, y + h * 0.64, w, h * 0.36); g.fillStyle = '#f2efe6'; g.font = font(26, 900); g.textAlign = 'center'; g.fillText('SEE IT? REPORT IT.', x + w / 2, y + h * 0.64 + 36); g.fillStyle = '#d8b04a'; g.font = font(40, 900); g.fillText('911', x + w / 2, y + h * 0.64 + 80);
    } else { g.fillStyle = '#13234a'; g.fillRect(x, y, w, h); g.fillStyle = '#f2efe6'; g.font = font(34, 900); g.textAlign = 'center'; g.fillText('SEE IT?', x + w / 2, y + 70); g.fillText('REPORT IT.', x + w / 2, y + 112); g.fillStyle = '#d8b04a'; g.font = font(54, 900); g.fillText('911', x + w / 2, y + 190); } }
  { const [x, y, w, h] = at('poster2'); g.fillStyle = '#f2efe6'; g.fillRect(x, y, w, h); g.fillStyle = '#13234a'; g.fillRect(x, y, w, 70); g.fillStyle = '#f2efe6'; g.font = font(30, 900); g.textAlign = 'center'; g.fillText('NOW HIRING', x + w / 2, y + 46); g.fillStyle = '#13234a'; g.font = font(20, 700); g.fillText('Serve your city.', x + w / 2, y + 110); g.fillText('Cobalt Bay PD', x + w / 2, y + 140); g.fillStyle = '#d8b04a'; g.fillRect(x + 40, y + 170, w - 80, 46); g.fillStyle = '#13234a'; g.font = font(20, 800); g.fillText('ASK AT THE DESK', x + w / 2, y + 200); }
  { const [x, y, w] = at('clock'); const cx = x + w / 2, cy = y + w / 2; g.fillStyle = '#f8f8f4'; g.beginPath(); g.arc(cx, cy, w * 0.46, 0, TAU); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 8; g.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * w * 0.36, cy + Math.sin(a) * w * 0.36); g.lineTo(cx + Math.cos(a) * w * 0.42, cy + Math.sin(a) * w * 0.42); g.stroke(); } g.lineWidth = 8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + w * 0.2, cy - w * 0.12); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - w * 0.05, cy - w * 0.33); g.stroke(); }
  { const [x, y, w, h] = at('whiteboard'); g.fillStyle = '#f8f8f6'; g.fillRect(x, y, w, h); g.strokeStyle = '#2a4a9a'; g.lineWidth = 3; g.font = font(18, 600); g.fillStyle = '#2a4a9a'; g.textAlign = 'left'; ['WATCH 1  0600', 'WATCH 2  1400', 'WATCH 3  2200', '', 'Cars 7 + 12: shop', 'Range: Thu'].forEach((s, i) => g.fillText(s, x + 14, y + 30 + i * 32)); }
  textFit('signBig', 'COBALT BAY POLICE DEPARTMENT', '#f4f4f0', 0.62, 800);
  textFit('signSub', 'CENTRAL STATION', '#f4f4f0', 0.62, 800);
  textFit('police', 'POLICE', '#f4f4f0', 0.86, 900, 0.98);
  textFit('lotText', 'POLICE VEHICLES ONLY', '#f2efe6', 0.6, 800);
  { const [x, y, w, h] = at('exitSign'); g.fillStyle = '#1a5a2a'; g.fillRect(x, y, w, h); textFit('exitSign', 'EXIT', '#f2fff2', 0.7, 900, 0.8); }
  // (the canvas let go once it's on the GPU: GpuOnly.texture, 04ab_light)
  const t = GpuOnly.texture(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  return t;
}

const PoliceHQ = {
  ready: false, t: 0,
  init() {
    const P0 = PHQ, B = P0.b, FY = P0.FY, CY = P0.CY, M = Interiors.mats, mk = Interiors.mk;
    const atlas = makePHQAtlas();
    const vct = Interiors.tex(makeTileCanvas('vct'), 0.6), ceil = Interiors.tex(makeTileCanvas('ceil'), 0.42);
    this.mats = {
      vct: mk('phqVct', vct), ceil: mk('phqCeil', ceil), art: mk('phqArt', atlas),
      screen: new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true }),
      sign: new THREE.MeshStandardMaterial({ map: atlas, alphaTest: 0.4, roughness: 0.5, metalness: 0.2, emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: 0 }),
      paint: new THREE.MeshStandardMaterial({ map: atlas, transparent: true, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      oneWay: new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.04, metalness: 0.9, envMapIntensity: 1.2 }),
      mesh: new THREE.MeshStandardMaterial({ color: 0x5a5e62, roughness: 0.5, metalness: 0.7, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    };
    const S = { pb: new PBRBuilder(), gl: new PBRBuilder(), gs: new PBRBuilder(), art: new PBRBuilder(), scr: new PBRBuilder(), mir: new PBRBuilder(), ceil: new PBRBuilder(), oneWay: new PBRBuilder(), mesh: new PBRBuilder() };
    const FL = { terra: new PBRBuilder(), plain: new PBRBuilder(), tile2: new PBRBuilder(), conc: new PBRBuilder(), tile: new PBRBuilder(), rubber: new PBRBuilder(), wood: new PBRBuilder() };
    const ext = new PBRBuilder(), fac = new FacadeBuilder(), lot = new PBRBuilder(), lines = new PBRBuilder(), lotGl = new PBRBuilder(), sign = new PBRBuilder(), paintD = new PBRBuilder(), solar = new PBRBuilder(), wire = new PBRBuilder();
    const c = h => _c(h), metal = RM.metal, wood = RM.wood, fab = RM.fabric, plast = RM.plastic;
    const rmP = [0.85, 0];
    const roomAt = (x, z) => phqRoom(x, z);
    // a picture from the HQ atlas on a wall, facing f
    const pic = (pb, cell, x, y, z, w, h, f, col = c('#ffffff')) => {
      const [u0, v0, u1, v1] = phqUV(cell), hw = w / 2, hh = h / 2;
      let a, b, cc, d;
      if (f === '+z') { a = [x - hw, y - hh, z]; b = [x + hw, y - hh, z]; cc = [x + hw, y + hh, z]; d = [x - hw, y + hh, z]; }
      else if (f === '-z') { a = [x + hw, y - hh, z]; b = [x - hw, y - hh, z]; cc = [x - hw, y + hh, z]; d = [x + hw, y + hh, z]; }
      else if (f === '+x') { a = [x, y - hh, z + hw]; b = [x, y - hh, z - hw]; cc = [x, y + hh, z - hw]; d = [x, y + hh, z + hw]; }
      else if (f === '-x') { a = [x, y - hh, z - hw]; b = [x, y - hh, z + hw]; cc = [x, y + hh, z + hw]; d = [x, y + hh, z - hw]; }
      else { a = [x - hw, y, z + hh]; b = [x + hw, y, z + hh]; cc = [x + hw, y, z - hh]; d = [x - hw, y, z - hh]; }
      pb.quad(a, b, cc, d, col, [0.7, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    };
    const offs = { '+z': [0, 0.012], '-z': [0, -0.012], '+x': [0.012, 0], '-x': [-0.012, 0] };
    const framed = (cell, x, y, z, w, h, f, frame = '#2a2c30', screen = false) => {
      const t = 0.04, [ox, oz] = offs[f];
      if (f === '+z' || f === '-z') S.pb.box(x - w / 2 - t, x + w / 2 + t, y - h / 2 - t, y + h / 2 + t, Math.min(z, z + oz * 2), Math.max(z, z + oz * 2), c(frame), [0.5, 0.2]);
      else S.pb.box(Math.min(x, x + ox * 2), Math.max(x, x + ox * 2), y - h / 2 - t, y + h / 2 + t, z - w / 2 - t, z + w / 2 + t, c(frame), [0.5, 0.2]);
      pic(screen ? S.scr : S.art, cell, x + ox * 2.2, y, z + oz * 2.2, w, h, f, screen ? c('#ffffff').multiplyScalar(1.15) : c('#ffffff'));
    };
    // ---------- floors and ceilings ----------
    for (const r of P0.rooms) {
      const fb = FL[r.floor] || FL.tile2;
      fb.quad([r.x0, FY, r.z0], [r.x0, FY, r.z1], [r.x1, FY, r.z1], [r.x1, FY, r.z0], c('#ffffff'), r.floor === 'conc' ? [0.8, 0] : r.floor === 'wood' ? [0.45, 0] : [0.6, 0], [r.x0, -r.z0], [r.x0, -r.z1], [r.x1, -r.z1], [r.x1, -r.z0]);
      if (r.cell) continue;
      S.ceil.quad([r.x0, CY, r.z0], [r.x1, CY, r.z0], [r.x1, CY, r.z1], [r.x0, CY, r.z1], c('#ffffff'), [0.95, 0], [r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]);
      // light panels on a 2.4 m grid (the corridor gets a single line)
      const lk = c('#fff8ec').multiplyScalar(2.1);
      if (r.id === 'corridor') { for (let x = r.x0 + 1.6; x < r.x1 - 0.6; x += 3.2) S.gl.box(x - 0.6, x + 0.6, CY - 0.02, CY - 0.005, 424.0, 424.6, lk, [1, 0], true); continue; }
      const nx = Math.max(1, Math.round((r.x1 - r.x0) / 2.4)), nz = Math.max(1, Math.round((r.z1 - r.z0) / 2.4));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = lerp(r.x0, r.x1, (i + 0.5) / nx), z = lerp(r.z0, r.z1, (j + 0.5) / nz);
        S.gl.box(x - 0.3, x + 0.3, CY - 0.02, CY - 0.005, z - 0.6, z + 0.6, lk, [1, 0], true);
      }
    }
    // cells: a bare concrete ceiling with a caged light
    for (const cl of P0.cells) {
      S.pb.quad([cl.x0, CY, cl.z0], [cl.x1, CY, cl.z0], [cl.x1, CY, cl.z1], [cl.x0, CY, cl.z1], c('#c8c8c0'), [0.9, 0]);
      const cz = (cl.z0 + cl.z1) / 2;
      S.gl.box(cl.x0 + 1.4, cl.x0 + 2.0, CY - 0.08, CY - 0.02, cz - 0.15, cz + 0.15, c('#fff4e0').multiplyScalar(1.6), [1, 0], true);
    }
    // ---------- walls: each face takes the colour of the room it faces ----------
    const wallCol = (x, z) => { const r = roomAt(x, z); return c(r ? r.wall : '#dfe0dc'); };
    for (const w of P0.walls) {
      if (w.kind === 'ext') continue;
      const { x0, x1, z0, z1, y0, y1 } = w, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const col = w.kind === 'cage' ? c('#5a5e62') : null, rm = w.kind === 'cage' ? metal : rmP;
      const faceC = (px, pz) => col || wallCol(px, pz);
      // the long faces
      if (w.axis === 'x') {
        S.pb.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], faceC(cx, z1 + 0.3), rm);
        S.pb.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], faceC(cx, z0 - 0.3), rm);
        S.pb.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], faceC(x1 + 0.3, cz), rm);
        S.pb.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], faceC(x0 - 0.3, cz), rm);
      } else {
        S.pb.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], faceC(x1 + 0.3, cz), rm);
        S.pb.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], faceC(x0 - 0.3, cz), rm);
        S.pb.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], faceC(cx, z1 + 0.3), rm);
        S.pb.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], faceC(cx, z0 - 0.3), rm);
      }
      if (y0 > FY + 0.05) S.pb.quad([x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y0, z0], c('#d8d8d2'), rm);
      // baseboards on full-height pieces
      if (y0 < FY + 0.05 && w.kind !== 'cage') {
        const bb = c('#3a3c40');
        if (w.axis === 'x') { S.pb.box(x0, x1, FY, FY + 0.1, z1, z1 + 0.012, bb, [0.6, 0]); S.pb.box(x0, x1, FY, FY + 0.1, z0 - 0.012, z0, bb, [0.6, 0]); }
        else { S.pb.box(x1, x1 + 0.012, FY, FY + 0.1, z0, z1, bb, [0.6, 0]); S.pb.box(x0 - 0.012, x0, FY, FY + 0.1, z0, z1, bb, [0.6, 0]); }
      }
    }
    // ---------- outside walls: granite outside, plaster inside, real windows through them ----------
    const stoneF = fArr(7, 3, 3, 17, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
    const granite = c('#8a8c90');
    const rects = (a0, a1, y0, y1, holes) => {
      // split a0..a1 x y0..y1 minus the holes [ha0, ha1, hy0, hy1] into rectangles
      const out = [], hs = holes.filter(h => h[1] > a0 && h[0] < a1).sort((p, q) => p[0] - q[0]);
      let a = a0;
      for (const h of hs) { if (h[0] > a) out.push([a, h[0], y0, y1]); out.push([Math.max(a, h[0]), h[1], y0, h[2]], [Math.max(a, h[0]), h[1], h[3], y1]); a = h[1]; }
      if (a < a1) out.push([a, a1, y0, y1]);
      return out.filter(r => r[1] - r[0] > 0.005 && r[3] - r[2] > 0.005);
    };
    const holesOn = (axis, cc, a0, a1) => P0.glass.filter(gq => gq.axis === axis && Math.abs(gq.c - cc) < 0.2 && gq.kind === 'window' && gq.a1 > a0 && gq.a0 < a1).map(gq => [gq.a0, gq.a1, gq.y0, gq.y1]);
    // [axis, wall centre line, a0, a1, outer side sign]
    const outer = [['x', B.z0 + 0.15, B.x0, 271, -1], ['x', B.z0 + 0.15, 289, B.x1, -1], ['x', B.z1 - 0.15, B.x0, B.x1, 1], ['z', B.x0 + 0.15, B.z0, B.z1, -1], ['z', B.x1 - 0.15, B.z0, B.z1, 1]];
    const doorsOn = (axis, cc) => P0.doors.filter(d => d.axis === axis && Math.abs(d.c - cc) < 0.2).map(d => [d.s0, d.s1, 0, FY + P0.doorH]);
    for (const [axis, cc, a0, a1, sg] of outer) {
      const hl = holesOn(axis, cc, a0, a1).concat(doorsOn(axis, cc));
      const oc = cc + sg * 0.15, ic = cc - sg * 0.15;
      // outside: granite from the ground to the floor band at 4.4 m (the facade above takes it from there)
      for (const [s0, s1, y0, y1] of rects(a0, a1, 0, 4.4, hl)) {
        if (axis === 'x') { if (sg < 0) fac.wall(s1, oc, s0, oc, y0, y1, granite, stoneF, s0); else fac.wall(s0, oc, s1, oc, y0, y1, granite, stoneF, s0); }
        else { if (sg < 0) fac.wall(oc, s0, oc, s1, y0, y1, granite, stoneF, s0); else fac.wall(oc, s1, oc, s0, y0, y1, granite, stoneF, s0); }
      }
      // inside: plaster in the colour of each room
      for (const [s0, s1, y0, y1] of rects(a0, a1, FY, CY, hl)) {
        const m = (s0 + s1) / 2, col = axis === 'x' ? wallCol(m, ic - sg * 0.3) : wallCol(ic - sg * 0.3, m);
        if (axis === 'x') S.pb.quadOut([s0, y0, ic], [s1, y0, ic], [s1, y1, ic], [s0, y1, ic], col, rmP, [0, 0, -sg]);
        else S.pb.quadOut([ic, y0, s0], [ic, y0, s1], [ic, y1, s1], [ic, y1, s0], col, rmP, [-sg, 0, 0]);
      }
      // window reveals, sills, frames and the glass
      for (const [s0, s1, y0q, y1] of hl) {
        const rv = c('#b8b8b0'), isDoor = y0q < FY + 0.1, y0 = isDoor ? FY : y0q;
        const Q = (a, y, o) => axis === 'x' ? [a, y, o] : [o, y, a];
        if (isDoor) {
          S.pb.quadOut(Q(s0, y1, oc), Q(s1, y1, oc), Q(s1, y1, ic), Q(s0, y1, ic), rv, [0.6, 0], [0, -1, 0]);
          S.pb.quadOut(Q(s0, 0, oc), Q(s0, y1, oc), Q(s0, y1, ic), Q(s0, 0, ic), rv, [0.6, 0], axis === 'x' ? [1, 0, 0] : [0, 0, 1]);
          S.pb.quadOut(Q(s1, 0, oc), Q(s1, y1, oc), Q(s1, y1, ic), Q(s1, 0, ic), rv, [0.6, 0], axis === 'x' ? [-1, 0, 0] : [0, 0, -1]);
          continue;
        }
        S.pb.quadOut(Q(s0, y0, oc), Q(s1, y0, oc), Q(s1, y0, ic), Q(s0, y0, ic), c('#d8d8d0'), [0.6, 0], [0, 1, 0]);
        S.pb.quadOut(Q(s0, y1, oc), Q(s1, y1, oc), Q(s1, y1, ic), Q(s0, y1, ic), rv, [0.6, 0], [0, -1, 0]);
        S.pb.quadOut(Q(s0, y0, oc), Q(s0, y1, oc), Q(s0, y1, ic), Q(s0, y0, ic), rv, [0.6, 0], axis === 'x' ? [1, 0, 0] : [0, 0, 1]);
        S.pb.quadOut(Q(s1, y0, oc), Q(s1, y1, oc), Q(s1, y1, ic), Q(s1, y0, ic), rv, [0.6, 0], axis === 'x' ? [-1, 0, 0] : [0, 0, -1]);
        const fr = c('#1e2024'), gq = cc;
        const fb = (a0q, a1q, y0q, y1q) => { if (axis === 'x') ext.box(a0q, a1q, y0q, y1q, gq - 0.04, gq + 0.04, fr, metal); else ext.box(gq - 0.04, gq + 0.04, y0q, y1q, a0q, a1q, fr, metal); };
        fb(s0, s1, y0, y0 + 0.06); fb(s0, s1, y1 - 0.06, y1); fb(s0, s0 + 0.06, y0, y1); fb(s1 - 0.06, s1, y0, y1);
        const nm = Math.max(1, Math.round((s1 - s0) / 1.6));
        for (let k = 1; k < nm; k++) { const a = lerp(s0, s1, k / nm); fb(a - 0.03, a + 0.03, y0, y1); }
        if (axis === 'x') S.gs.quad([s0, y0, gq], [s1, y0, gq], [s1, y1, gq], [s0, y1, gq], c('#ffffff'), [0.05, 0]);
        else S.gs.quad([gq, y0, s0], [gq, y0, s1], [gq, y1, s1], [gq, y1, s0], c('#ffffff'), [0.05, 0]);
        // blinds, half drawn, on the inside
        const bl = c('#e8e6de');
        for (let y = y1 - 0.08; y > lerp(y1, y0, 0.45); y -= 0.06) { if (axis === 'x') S.pb.box(s0 + 0.08, s1 - 0.08, y - 0.01, y, ic - sg * 0.05 - 0.02, ic - sg * 0.05, bl, [0.6, 0]); else S.pb.box(ic - sg * 0.05 - 0.02, ic - sg * 0.05, y - 0.01, y, s0 + 0.08, s1 - 0.08, bl, [0.6, 0]); }
      }
    }
    // the lobby front: floor-to-ceiling glass in slim black frames, a dark spandrel band up to the floor above
    {
      const z = B.z0 + 0.15, fr = c('#16181c');
      for (const [a0, a1] of [[271, 278.4], [281.6, 289]]) {
        S.gs.quad([a0, FY, z], [a1, FY, z], [a1, CY, z], [a0, CY, z], c('#ffffff'), [0.05, 0]);
        for (let x = a0; x <= a1 + 0.01; x += (a1 - a0) / Math.round((a1 - a0) / 1.5)) ext.box(x - 0.04, x + 0.04, 0, CY, z - 0.08, z + 0.08, fr, metal);
        ext.box(a0, a1, FY + 2.5, FY + 2.56, z - 0.06, z + 0.06, fr, metal);
      }
      ext.box(271, 289, 0, FY, z - 0.15, z + 0.15, c('#5a5c60'), RM.conc);
      ext.box(271, 289, CY, 4.4, z - 0.15, z + 0.15, c('#2a2c30'), metal);
      // the entrance: a frame round the doors, a transom of glass above them
      ext.box(278.3, 278.45, 0, CY, z - 0.12, z + 0.12, fr, metal); ext.box(281.55, 281.7, 0, CY, z - 0.12, z + 0.12, fr, metal);
      ext.box(278.4, 281.6, FY + P0.doorH, FY + P0.doorH + 0.12, z - 0.12, z + 0.12, fr, metal);
      S.gs.quad([278.4, FY + P0.doorH + 0.12, z], [281.6, FY + P0.doorH + 0.12, z], [281.6, CY, z], [278.4, CY, z], c('#ffffff'), [0.05, 0]);
      ext.box(278.4, 281.6, 0, FY + 0.01, z - 0.4, z + 0.4, c('#8a8c8e'), metal);
    }
    // door frames and leaves for every interior door (the locked ones are moving parts, built below)
    const DH = FY + P0.doorH;
    for (const d of P0.doors) {
      if (d.kind === 'glassPair' || d.lock) continue;
      const fr = d.kind === 'steel' ? c('#4a5058') : c('#5a4632'), t = 0.11;
      const along = (a0, a1, y0, y1, o0, o1, col, rm) => d.axis === 'x' ? S.pb.box(a0, a1, y0, y1, d.c + o0, d.c + o1, col, rm) : S.pb.box(d.c + o0, d.c + o1, y0, y1, a0, a1, col, rm);
      along(d.s0 - 0.06, d.s0, FY, DH, -t, t, fr, wood); along(d.s1, d.s1 + 0.06, FY, DH, -t, t, fr, wood); along(d.s0 - 0.06, d.s1 + 0.06, DH, DH + 0.06, -t, t, fr, wood);
      // the leaf stands open against the wall
      const leafC = d.kind === 'steel' ? c('#7a828c') : d.kind === 'glass' ? c('#2a2c30') : c('#9a7a58');
      const pair = d.kind === 'woodPair';
      const lw = pair ? d.w / 2 - 0.02 : d.w - 0.04, side = d.axis === 'x' ? (roomAt(d.x, d.c + 0.5) ? 1 : -1) : (roomAt(d.c + 0.5, d.z) ? 1 : -1);
      const hinges = pair ? [d.s0, d.s1] : [d.s0];
      for (const hx of hinges) {
        const dir = hx === d.s0 ? 1 : -1;
        const o0 = Math.min(d.c + side * 0.1, d.c + side * (0.1 + lw)), o1 = Math.max(d.c + side * 0.1, d.c + side * (0.1 + lw));
        if (d.axis === 'x') S.pb.box(hx + dir * 0.02 - 0.025, hx + dir * 0.02 + 0.025, FY + 0.01, DH - 0.02, o0, o1, leafC, wood);
        else S.pb.box(o0, o1, FY + 0.01, DH - 0.02, hx + dir * 0.02 - 0.025, hx + dir * 0.02 + 0.025, leafC, wood);
      }
    }
    // ---------- the rooms' fittings ----------
    const F0 = FY;
    const deskC = '#c8c4b8', deskTop = '#d8d4c8', chairC = '#24262a';
    const monitor = (x, z, h) => {
      // a flat screen on a stand, showing a desktop
      const s = Math.sin(h), cc2 = Math.cos(h);
      S.pb.obox(x, z, 0.05, 0.2, F0 + 0.76, F0 + 0.8, h, c('#202124'), plast);
      S.pb.obox(x, z, 0.03, 0.03, F0 + 0.8, F0 + 1.02, h, c('#202124'), plast);
      S.pb.obox(x + s * 0.02, z + cc2 * 0.02, 0.58, 0.03, F0 + 0.98, F0 + 1.32, h, c('#141518'), plast);
      const gx = x + s * 0.04, gz = z + cc2 * 0.04;
      S.scr.quad([gx - cc2 * 0.27, F0 + 1.0, gz + s * 0.27], [gx + cc2 * 0.27, F0 + 1.0, gz - s * 0.27], [gx + cc2 * 0.27, F0 + 1.3, gz - s * 0.27], [gx - cc2 * 0.27, F0 + 1.3, gz + s * 0.27], c('#ffffff'), [1, 0], ...((() => { const [u0, v0, u1, v1] = phqUV(R4() < 0.3 ? 'dispatch' : R4() < 0.5 ? 'cctv' : 'map'); return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; })()));
      S.pb.obox(x - s * 0.3, z - cc2 * 0.3, 0.45, 0.16, F0 + 0.76, F0 + 0.785, h, c('#2a2c30'), plast);
    };
    const R4 = mulberry32(4401);
    const officeChair = (x, z, h) => {
      S.pb.cyl(x, z, 0.28, 0.28, F0 + 0.05, F0 + 0.07, c('#1a1a1c'), plast, 5);
      S.pb.cyl(x, z, 0.03, 0.03, F0 + 0.07, F0 + 0.45, c('#4a4c50'), metal, 6);
      S.pb.obox(x, z, 0.48, 0.46, F0 + 0.45, F0 + 0.53, h, c(chairC), fab);
      const s = Math.sin(h), cc2 = Math.cos(h);
      S.pb.obox(x - s * 0.22, z - cc2 * 0.22, 0.44, 0.06, F0 + 0.55, F0 + 1.05, h, c(chairC), fab);
    };
    const desk = (x0, x1, z0, z1, face, monitors = 1) => {
      FK.table(S.pb, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, deskTop, '#5a5c60');
      S.pb.box(x0 + 0.05, x0 + 0.5, F0, F0 + 0.7, z0 + 0.05, z1 - 0.05, c(deskC), [0.6, 0]);
      const hFace = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 }[face] || 0;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, back = 0.62;
      for (let k = 0; k < monitors; k++) {
        const off = (k - (monitors - 1) / 2) * 0.7;
        const mx = cx + Math.cos(hFace) * off - Math.sin(hFace) * (z1 - z0) * 0.25, mz = cz - Math.sin(hFace) * off - Math.cos(hFace) * (z1 - z0) * 0.25;
        monitor(mx, mz, hFace);
      }
      officeChair(cx + Math.sin(hFace) * back, cz + Math.cos(hFace) * back, hFace + Math.PI);
    };
    for (const f of P0.furn) {
      const { x0, x1, z0, z1 } = f, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, k = f.kind;
      if (k === 'counter') {
        // the front counter: a solid oak-topped desk under the glass, a pass-through tray, a bell
        S.pb.box(x0, x1, F0, F0 + 1.02, z0, z1, c('#3a4a5a'), [0.55, 0.1]);
        S.pb.box(x0 - 0.03, x1 + 0.03, F0 + 1.02, F0 + 1.08, z0 - 0.08, z1 + 0.05, c('#a07a52'), wood);
        for (const x of [276.2, 280, 283.8]) S.pb.box(x - 0.25, x + 0.25, F0 + 1.03, F0 + 1.06, 419.85, 420.15, c('#8a8e94'), metal);
        S.pb.cyl(280.5, 419.75, 0.05, 0.05, F0 + 1.08, F0 + 1.12, c('#c8b060'), metal, 8);
        pic(S.art, 'seal', cx, F0 + 0.62, z0 - 0.012, 0.62, 0.62, '-z');
        continue;
      }
      if (k === 'desk') { desk(x0, x1, z0, z1, f.face, f.exec ? 1 : 2); if (f.exec) { S.pb.box(x0, x1, F0 + 0.72, F0 + 0.78, z0 - 0.05, z1 + 0.05, c('#5a3c26'), wood); } continue; }
      if (k === 'deskPair') {
        // two desks back to back with a low screen between
        desk(x0, cx - 0.02, z0, z1, 'n', 1); desk(cx + 0.02, x1, z0, z1, 's', 1);
        S.pb.box(cx - 0.02, cx + 0.02, F0 + 0.76, F0 + 1.2, z0, z1, c('#6a7a8a'), fab);
        continue;
      }
      if (k === 'files') { for (let z = z0; z < z1 - 0.3; z += 0.5) { S.pb.box(x0, x1, F0, F0 + f.h, z + 0.01, z + 0.49, c('#8a9098'), metal); for (let d = 0; d < 4; d++) S.pb.box(x1, x1 + 0.01, F0 + 0.15 + d * 0.32, F0 + 0.2 + d * 0.32, z + 0.18, z + 0.32, c('#2a2c30'), metal); } continue; }
      if (k === 'bench') {
        const along = f.face === 'e' || f.face === 'w' ? 'z' : 'x';
        S.pb.box(x0, x1, F0 + 0.4, F0 + 0.46, z0, z1, c('#a8acb0'), metal);
        if (along === 'z') { for (const z of [z0 + 0.2, z1 - 0.2]) S.pb.box(x0 + 0.1, x1 - 0.1, F0, F0 + 0.4, z - 0.03, z + 0.03, c('#3a3c40'), metal); S.pb.box(f.face === 'e' ? x0 : x1 - 0.06, f.face === 'e' ? x0 + 0.06 : x1, F0 + 0.46, F0 + 0.9, z0, z1, c('#a8acb0'), metal); }
        else { for (const x of [x0 + 0.2, x1 - 0.2]) S.pb.box(x - 0.03, x + 0.03, F0, F0 + 0.4, z0 + 0.1, z1 - 0.1, c('#3a3c40'), metal); S.pb.box(x0, x1, F0 + 0.46, F0 + 0.9, f.face === 's' ? z0 : z1 - 0.06, f.face === 's' ? z0 + 0.06 : z1, c('#a8acb0'), metal); }
        continue;
      }
      if (k === 'kiosk') { S.pb.box(x0, x1, F0, F0 + 1.1, z0, z1, c('#2a3a4a'), [0.4, 0.3]); S.pb.box(x0 + 0.05, x1 - 0.05, F0 + 1.1, F0 + 1.45, z0 + 0.25, z1 - 0.1, c('#141518'), plast); pic(S.scr, 'dispatch', cx, F0 + 1.28, z0 + 0.24, 0.5, 0.28, '-z'); continue; }
      if (k === 'bookcase') { S.pb.box(x0, x1, F0, F0 + f.h, z0, z1, c('#5a3c26'), wood); FK.shelves(S.pb, x0 + 0.02, x1 - 0.02, z0 + 0.05, z1 - 0.05, f.h - 0.1, mulberry32(77), 'books', true); continue; }
      if (k === 'sofa') { S.pb.box(x0, x1, F0, F0 + 0.42, z0, z1, c('#2a3a4a'), fab); S.pb.box(x0, x1, F0 + 0.42, F0 + 0.8, z1 - 0.22, z1, c('#2a3a4a'), fab); for (const x of [x0, x1 - 0.2]) S.pb.box(x, x + 0.2, F0 + 0.42, F0 + 0.62, z0, z1, c('#2a3a4a'), fab); continue; }
      if (k === 'counterZ') {
        // booking: a counter facing the cells, a fingerprint scanner and a camera on a tripod
        S.pb.box(x0, x1, F0, F0 + 1.04, z0, z1, c('#5a6068'), [0.5, 0.3]); S.pb.box(x0 - 0.05, x1 + 0.05, F0 + 1.04, F0 + 1.1, z0, z1, c('#c8ccd0'), metal);
        S.pb.box(x0 + 0.2, x0 + 0.5, F0 + 1.1, F0 + 1.22, 430.2, 430.6, c('#2a2c30'), plast); S.gl.box(x0 + 0.22, x0 + 0.48, F0 + 1.22, F0 + 1.225, 430.25, 430.55, c('#5bff8a').multiplyScalar(1.3), [1, 0]);
        monitor(x1 + 0.35, 432.5, Math.PI / 2);
        continue;
      }
      if (k === 'steelTable') { S.pb.box(x0, x1, F0 + 0.72, F0 + 0.76, z0, z1, c('#a8acb0'), metal); for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) S.pb.box(x - 0.025, x + 0.025, F0, F0 + 0.72, z - 0.025, z + 0.025, c('#6a6e72'), metal); S.pb.box(cx - 0.15, cx + 0.15, F0 + 0.76, F0 + 0.8, cz - 0.02, cz + 0.02, c('#c8ccd0'), metal); continue; }
      if (k === 'shelf') { FK.shelves(S.pb, x0, x1, z0, z1, f.h, mulberry32(Math.floor(z0 * 10)), 'mixed'); continue; }
      if (k === 'longTable') { FK.table(S.pb, cx, cz, x1 - x0, z1 - z0, '#d8d4c8', '#4a4c50', false, 0.74); continue; }
      if (k === 'lectern') { S.pb.box(x0 + 0.1, x1 - 0.1, F0, F0 + 1.05, z0 + 0.1, z1 - 0.05, c('#5a3c26'), wood); S.pb.obox(cx, cz - 0.05, x1 - x0, 0.5, F0 + 1.05, F0 + 1.12, 0, c('#6a4a30'), wood); pic(S.art, 'seal', cx, F0 + 0.62, z0 + 0.088, 0.42, 0.42, '-z'); continue; }
      if (k === 'lockers') {
        const fx = f.face === 'e' ? x1 : x0, n = Math.floor((z1 - z0) / 0.45);
        S.pb.box(x0, x1, F0, F0 + f.h, z0, z1, c('#3a5070'), metal);
        for (let i = 0; i < n; i++) { const z = z0 + i * 0.45; S.pb.box(Math.min(fx, fx + (f.face === 'e' ? 0.01 : -0.01)), Math.max(fx, fx + (f.face === 'e' ? 0.01 : -0.01)), F0 + 0.1, F0 + f.h - 0.08, z + 0.02, z + 0.43, c('#4a6a90'), metal); for (const y of [F0 + 1.5, F0 + 1.56, F0 + 1.62]) S.pb.box(Math.min(fx, fx + (f.face === 'e' ? 0.015 : -0.015)), Math.max(fx, fx + (f.face === 'e' ? 0.015 : -0.015)), y, y + 0.02, z + 0.1, z + 0.34, c('#22303f'), metal); }
        continue;
      }
      if (k === 'armCounter') { S.pb.box(x0, x1, F0, F0 + 1.0, z0, z1, c('#4a4e54'), metal); S.pb.box(x0 - 0.04, x1 + 0.04, F0 + 1.0, F0 + 1.05, z0 - 0.06, z1 + 0.04, c('#8a8e94'), metal); continue; }
      if (k === 'gunRack') {
        // long guns standing in a rack: rifles (black) and shotguns (walnut furniture)
        S.pb.box(x0, x1, F0, F0 + 0.2, z0, z1, c('#3a3c40'), metal); S.pb.box(x0, x1, F0 + 1.6, F0 + 1.66, z0, z1, c('#3a3c40'), metal);
        const fx = f.face === 'e' ? x0 + 0.15 : x1 - 0.15;
        for (let z = z0 + 0.12; z < z1 - 0.08; z += 0.16) {
          const sg = (Math.floor((z - z0) / 0.16) % 5) === 4;
          S.pb.box(fx - 0.025, fx + 0.025, F0 + 0.2, F0 + 1.2, z - 0.02, z + 0.02, c(sg ? '#5a3c22' : '#141516'), sg ? wood : metal);
          S.pb.box(fx - 0.015, fx + 0.015, F0 + 1.2, F0 + 1.62, z - 0.012, z + 0.012, c('#1a1b1d'), metal);
        }
        continue;
      }
      if (k === 'ammoShelf') { FK.shelves(S.pb, x0, x1, z0, z1, f.h, mulberry32(222), 'mixed'); for (let i = 0; i < 4; i++) S.pb.box(x0 + 0.1 + i * 0.38, x0 + 0.42 + i * 0.38, F0 + f.h, F0 + f.h + 0.55, z0 + 0.4, z0 + 0.62, c('#2a3424'), fab); continue; }
      if (k === 'kitchen') {
        S.pb.box(x0, x1, F0, F0 + 0.88, z0, z1, c('#e8e4da'), [0.5, 0]); S.pb.box(x0, x1, F0 + 0.88, F0 + 0.92, z0, z1 + 0.03, c('#5a5a58'), [0.3, 0]);
        S.pb.box(x0, x1, F0 + 1.5, F0 + 2.2, z0, z0 + 0.35, c('#e8e4da'), [0.5, 0]);
        S.pb.box(x0 + 0.4, x0 + 0.9, F0 + 0.92, F0 + 1.22, z0 + 0.05, z0 + 0.4, c('#d8dadc'), metal);                // microwave
        S.pb.box(x0 + 1.4, x0 + 1.7, F0 + 0.92, F0 + 1.3, z0 + 0.08, z0 + 0.36, c('#1a1a1a'), plast);               // the coffee machine
        S.pb.box(x1 - 0.8, x1 - 0.05, F0, F0 + 1.85, z0, z0 + 0.7, c('#d8dadc'), metal);                         // fridge
        continue;
      }
      if (k === 'vending') { S.pb.box(x0, x1, F0, F0 + 1.85, z0, z1, c('#a8282a'), [0.4, 0.2]); S.gl.box(x0 - 0.01, x0, F0 + 0.6, F0 + 1.7, z0 + 0.1, z1 - 0.3, c('#ffffff').multiplyScalar(1.4), [1, 0]); for (let r = 0; r < 5; r++) for (let q = 0; q < 4; q++) S.pb.box(x0 - 0.02, x0 + 0.06, F0 + 0.7 + r * 0.2, F0 + 0.82 + r * 0.2, z0 + 0.15 + q * 0.13, z0 + 0.25 + q * 0.13, c(['#f2d23a', '#2a6ad8', '#d83a2a', '#2ab85a'][(r + q) % 4]), plast); continue; }
      if (k === 'table') { FK.table(S.pb, cx, cz, x1 - x0, z1 - z0, '#e8e4da', '#4a4c50'); continue; }
      if (k === 'squatRack') { for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) S.pb.box(x - 0.04, x + 0.04, F0, F0 + 2.1, z - 0.04, z + 0.04, c('#1a1a1c'), metal); S.pb.box(x0 + 0.1, x1 - 0.1, F0 + 1.4, F0 + 1.43, cz - 0.015, cz + 0.015, c('#b8bcc0'), metal); for (const z of [z0 - 0.05, z1 + 0.05]) S.pb.cyl(cx, z, 0.22, 0.22, F0 + 1.3, F0 + 1.55, c('#1a1a1c'), metal, 12); continue; }
      if (k === 'weightBench') { S.pb.box(x0 + 0.4, x1 - 0.4, F0, F0 + 0.42, z0, z1, c('#2a2a2c'), metal); S.pb.box(x0 + 0.25, x1 - 0.25, F0 + 0.42, F0 + 0.52, z0, z1, c('#1a1a1c'), fab); continue; }
      if (k === 'treadmill') { S.pb.box(x0, x1, F0, F0 + 0.18, z0, z1, c('#2a2a2c'), plast); S.pb.box(x0 + 0.1, x1 - 0.1, F0 + 0.18, F0 + 0.2, z0 + 0.3, z1, c('#141414'), [0.9, 0]); for (const x of [x0 + 0.05, x1 - 0.05]) S.pb.box(x - 0.03, x + 0.03, F0, F0 + 1.2, z0 + 0.05, z0 + 0.12, c('#4a4c50'), metal); S.pb.box(x0, x1, F0 + 1.1, F0 + 1.25, z0, z0 + 0.25, c('#2a2a2c'), plast); continue; }
      if (k === 'workbench') { S.pb.box(x0, x1, F0 - 0.02, F0 + 0.92, z0, z1, c('#a8282a'), metal); S.pb.box(x0 - 0.04, x1 + 0.04, F0 + 0.92, F0 + 0.97, z0, z1, c('#7a6040'), wood); continue; }
      if (k === 'cellBench') { S.pb.box(x0, x1, F0 + 0.38, F0 + 0.45, z0, z1, c('#9a9ea2'), metal); S.pb.box(x0 + 0.05, x1 - 0.05, F0, F0 + 0.38, z0 + 0.05, z1 - 0.05, c('#a8a8a0'), RM.conc); continue; }
      if (k === 'cellToilet') { S.pb.box(x0, x1, F0, F0 + 0.75, z0, z1, c('#b8bcc0'), metal); S.pb.box(x0 + 0.1, x1 - 0.05, F0 + 0.75, F0 + 0.95, z0 + 0.05, z1 - 0.05, c('#c8ccd0'), metal); continue; }
    }
    // the cells' bars and sliding doors (the last cell stands open)
    for (const cl of P0.cells) {
      const x = 255.7, bar = c('#3a3e44');
      for (let z = cl.z0 + 0.06; z < cl.z1; z += 0.13) { const inDoor = z > cl.door.z0 && z < cl.door.z1; if (inDoor && cl.open) continue; S.pb.cyl(x, z, 0.018, 0.018, F0, CY, bar, metal, 6, false); }
      for (const y of [F0 + 0.08, F0 + 1.1, F0 + 2.25, CY - 0.06]) S.pb.box(x - 0.03, x + 0.03, y - 0.03, y + 0.03, cl.z0, cl.z1, bar, metal);
      if (cl.open) for (let z = cl.door.z0; z < cl.door.z1; z += 0.13) S.pb.cyl(x + 0.08, z - 0.85, 0.018, 0.018, F0, CY - 0.3, bar, metal, 6, false);
    }
    // ---------- pictures on the walls, screens, flags, signs ----------
    const zi0 = B.z0 + P0.te, zi1 = B.z1 - P0.te, xi0 = B.x0 + P0.te, xi1 = B.x1 - P0.te;
    framed('seal', 280, F0 + 2.6, 422.9 - 0.11, 1.2, 1.2, '-z', '#2a2c30');                                          // over the desk, seen from the lobby
    framed('wanted', 271.2 + 0.1, F0 + 1.85, 418.6 - 0.9, 2.0, 1.0, '+x', '#5a3c22');
    framed('poster1', 288.8, F0 + 1.7, 417.8, 0.6, 0.6, '-x'); framed('poster2', 288.8, F0 + 1.7, 416.8, 0.6, 0.6, '-x');
    framed('news', 288.85, F0 + 2.55, 418.5, 1.1, 0.55, '-x', '#0d0d0f', true);
    framed('clock', 280, F0 + 3.0, zi0 + 0.05, 0.4, 0.4, '+z', '#1a1a1a');
    framed('caseboard', 262, F0 + 1.8, 422.88, 3.0, 1.5, '-z', '#8a8e94');
    framed('notice', 266.5, F0 + 1.7, zi0 + 0.04, 1.6, 0.8, '+z', '#5a3c22');
    framed('cctv', 293, F0 + 2.0, 422.88, 2.2, 1.1, '-z', '#0d0d0f', true);
    framed('dispatch', 290.0, F0 + 1.9, 418.5, 1.6, 0.8, '+x', '#0d0d0f', true);
    framed('map', xi1 - 0.04, F0 + 1.8, 420.4, 2.4, 1.2, '-x', '#3a2c20');
    framed('flagCity', 299, F0 + 2.4, 422.88, 1.2, 0.6, '-z', '#c8a040'); framed('flagState', 301.6, F0 + 2.4, 422.88, 1.2, 0.6, '-z', '#c8a040');
    framed('height', 252.6, F0 + 1.1, 433.0, 0.6, 1.5, '+x', '#e8e8e2');
    framed('rollcall', 280.6, F0 + 2.0, zi1 - 0.05, 3.2, 1.6, '-z', '#0d0d0f', true);
    framed('map', 276.2, F0 + 2.0, zi1 - 0.05, 2.4, 1.2, '-z', '#3a2c20'); framed('seal', 284.8, F0 + 2.1, zi1 - 0.05, 1.0, 1.0, '-z', '#2a2c30');
    framed('whiteboard', 274.12, F0 + 1.7, 430, 1.2, 1.2, '+x', '#c8ccd0');
    framed('notice', 294.88, F0 + 1.75, 437.5, 1.6, 0.8, '-x', '#5a3c22');
    framed('news', 301.12, F0 + 2.2, 428.4, 1.1, 0.55, '+x', '#0d0d0f', true);
    framed('poster2', 301.12, F0 + 1.6, 438, 0.6, 0.6, '+x');
    for (const [x, z, f] of [[288, 425.48, '-z'], [258.6, 441.58, '-z'], [288.0, 441.58, '-z']]) pic(S.scr, 'exitSign', x, F0 + 2.45, z, 0.32, 0.16, f, c('#ffffff').multiplyScalar(1.4));
    // the one-way mirror: dark glass from observation, a mirror from the interview room
    S.oneWay.quad([267, F0 + 0.9, 431.89], [272.4, F0 + 0.9, 431.89], [272.4, F0 + 2.2, 431.89], [267, F0 + 2.2, 431.89], c('#ffffff'), [0.05, 0.9]);
    S.mir.quad([272.4, F0 + 0.9, 432.11], [267, F0 + 0.9, 432.11], [267, F0 + 2.2, 432.11], [272.4, F0 + 2.2, 432.11], c('#ffffff'), [0.03, 1]);
    // the security glass on the counter, and the armory's mesh
    S.gs.quad([273.5, F0 + 1.08, 420.0], [286.5, F0 + 1.08, 420.0], [286.5, CY, 420.0], [273.5, CY, 420.0], c('#ffffff'), [0.05, 0]);
    for (const x of [273.5, 276.75, 280, 283.25, 286.5]) S.pb.box(x - 0.03, x + 0.03, F0 + 1.08, CY, 419.96, 420.04, c('#2a2c30'), metal);
    S.mesh.quad([295.1, F0 + 1.05, 429.4], [299.4, F0 + 1.05, 429.4], [299.4, CY, 429.4], [295.1, CY, 429.4], c('#ffffff'), metal);
    for (const x of [295.1, 296.5, 297.9, 299.4]) S.pb.box(x - 0.025, x + 0.025, F0 + 1.05, CY, 429.37, 429.43, c('#3a3e44'), metal);
    // potted plants and a water cooler in the lobby, a flag stand behind the captain's desk
    FK.plant(S.pb, 272.0, 414.9, 1.3); FK.plant(S.pb, 288.1, 419.2, 1.2); FK.plant(S.pb, xi1 - 0.5, 422.3, 1.1);
    S.pb.box(270.3, 270.75, F0, F0 + 1.0, 415.1, 415.55, c('#e8e8e4'), plast); S.pb.cyl(270.52, 415.32, 0.14, 0.14, F0 + 1.0, F0 + 1.4, c('#9ac8e8'), [0.1, 0.1], 10);
    for (const [x, col] of [[298.9, '#1d3f8a'], [299.6, '#f2efe6']]) { S.pb.cyl(x, 418.4, 0.02, 0.02, F0, F0 + 2.3, c('#c8a040'), metal, 6); S.pb.box(x + 0.02, x + 0.05, F0 + 1.3, F0 + 2.2, 418.3, 418.5, c(col), fab); }
    // ---------- the outside ----------
    // upper floors: deep-set windows in pale concrete, two storeys over the granite base
    const upF = fArr(3, 4.4, 3.2, 41, 0.66, 0.56, 0.24, 0.42, 4.4, 0, 2, 3, 1, 2, facadeExtra(1, 0), -1);
    const upC = c('#d8d4cc');
    fac.wall(B.x1, B.z0, B.x0, B.z0, 4.4, P0.H, upC, upF); fac.wall(B.x0, B.z1, B.x1, B.z1, 4.4, P0.H, upC, upF);
    fac.wall(B.x0, B.z0, B.x0, B.z1, 4.4, P0.H, upC, upF); fac.wall(B.x1, B.z1, B.x1, B.z0, 4.4, P0.H, upC, upF);
    // the roof: membrane, parapet cap, rooftop gear, the radio mast
    ext.quad([B.x0, P0.H - 0.8, B.z0], [B.x0, P0.H - 0.8, B.z1], [B.x1, P0.H - 0.8, B.z1], [B.x1, P0.H - 0.8, B.z0], c('#8a8c8a'), [0.9, 0]);
    for (const [a, b2, z0, z1] of [[B.x0, B.x1, B.z0, B.z0 + 0.3], [B.x0, B.x1, B.z1 - 0.3, B.z1], [B.x0, B.x0 + 0.3, B.z0, B.z1], [B.x1 - 0.3, B.x1, B.z0, B.z1]]) ext.box(a, b2, P0.H - 0.8, P0.H + 0.08, z0, z1, c('#cfcac0'), RM.conc);
    for (const [x, z, w, d, h] of [[262, 424, 4, 3, 1.8], [270, 432, 3, 3, 1.4], [292, 426, 5, 3.4, 2.0], [300, 434, 3, 2.4, 1.6]]) ext.box(x - w / 2, x + w / 2, P0.H - 0.8, P0.H - 0.8 + h, z - d / 2, z + d / 2, c('#b8bcc0'), metal);
    ext.box(282, 286, P0.H - 0.8, P0.H + 2.2, 432, 435, c('#cfcac0'), RM.conc);                                         // the stair house
    {
      const mx = 296, mz = 437, y0 = P0.H - 0.8, h = 16;
      for (const [ax, az] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) ext.cyl(mx + ax * (1 - 0) , mz + az, 0.05, 0.03, y0, y0 + h, c('#c8c8c4'), metal, 5, false);
      for (let y = y0 + 1.5; y < y0 + h; y += 1.8) ext.box(mx - 0.62, mx + 0.62, y, y + 0.05, mz - 0.62, mz + 0.62, c('#c8c8c4'), metal);
      ext.cyl(mx, mz, 0.02, 0.02, y0 + h, y0 + h + 4, c('#d8d8d4'), metal, 4, false);
      for (const [x, z, r] of [[288, 438.5, 0.8], [258, 430, 0.6]]) { ext.cyl(x, z, 0.06, 0.06, y0, y0 + 1.2, c('#9a9ea2'), metal, 6); ext.cyl(x, z + 0.2, r, r * 0.6, y0 + 1.1, y0 + 1.4, c('#e8e8e4'), metal, 16, true); }
      this.mastTop = [mx, y0 + h + 4.1, mz];
    }
    // the canopy over the doors, the name across the front
    ext.box(273.5, 286.5, 3.95, 4.25, 411.2, 414, c('#e8e6e0'), RM.paint);
    for (const x of [274.2, 285.8]) ext.cyl(x, 411.6, 0.09, 0.09, CURB, 3.95, c('#2a2c30'), metal, 10);
    for (let x = 275; x < 286; x += 2.2) lotGl.box(x - 0.25, x + 0.25, 3.93, 3.95, 412.4, 412.9, c('#fff4e0').multiplyScalar(2.2), [1, 0], true);
    const signQ = (cell, x0, x1, y0, y1, z) => { const [u0, v0, u1, v1] = phqUV(cell); sign.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], c('#ffffff'), [0.5, 0.2], [u0, v0], [u1, v0], [u1, v1], [u0, v1]); };
    signQ('signBig', 262, 298, 4.55, 5.5, B.z0 - 0.06);
    ext.box(261.6, 298.4, 4.48, 5.58, B.z0 - 0.05, B.z0, c('#13234a'), [0.4, 0.2]);
    // the name on the side facing the park
    { const [u0, v0, u1, v1] = phqUV('signSub'); sign.quad([B.x1 + 0.06, 9.4, 437], [B.x1 + 0.06, 9.4, 419], [B.x1 + 0.06, 10.6, 419], [B.x1 + 0.06, 10.6, 437], c('#ffffff'), [0.5, 0.2], [u0, v0], [u1, v0], [u1, v1], [u0, v1]); ext.box(B.x1, B.x1 + 0.05, 9.3, 10.7, 418.6, 437.4, c('#13234a'), [0.4, 0.2]); }
    // the seal on the granite, either side of the glass
    for (const x of [266, 294]) { pic(sign, 'seal', x, 2.6, B.z0 - 0.02, 1.5, 1.5, '-z'); }
    // flagpoles and their flags
    this.flags = [];
    for (const [x, cell] of [[272.5, 'flagCity'], [287.5, 'flagState']]) {
      ext.cyl(x, 412.4, 0.09, 0.05, CURB, 12, c('#d8d8d4'), metal, 10); ext.cyl(x, 412.4, 0.12, 0.12, 12, 12.2, c('#c8a040'), metal, 10);
      ext.cyl(x, 412.4, 0.3, 0.3, 0, CURB + 0.3, c('#9a9a96'), RM.conc, 14);
      const fg = new THREE.PlaneGeometry(2.4, 1.2, 12, 4);
      fg.translate(1.2, 0, 0);
      const [u0, v0, u1, v1] = phqUV(cell), uv = fg.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(u0, u1, uv.getX(i)), lerp(v0, v1, uv.getY(i)));
      const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: atlas, side: THREE.DoubleSide, roughness: 0.85 }));
      fm.position.set(x, 11.3, 412.4); fm.castShadow = true;
      scene.add(fm);
      this.flags.push({ m: fm, base: fg.attributes.position.array.slice(), ph: x });
    }
    // bollards along the forecourt, planters, the bike rack, a monument sign at the corner
    for (let x = 254; x < 307; x += 2.4) if (x < 276 || x > 284) ext.cyl(x, 411.5, 0.12, 0.12, CURB, CURB + 0.95, c('#3a3c40'), metal, 10);
    for (const x of [268.5, 291.5]) { ext.box(x - 1.4, x + 1.4, CURB, CURB + 0.55, 412.0, 413.6, c('#9a968e'), RM.conc); City.shrubs.push({ x, z: 412.8, rot: x, s: 0.9, h: 0.7, y: CURB + 0.55 }); }
    ext.box(252.4, 257.6, CURB, CURB + 1.3, 411.3, 412.3, c('#6a6c70'), RM.conc);
    { const [u0, v0, u1, v1] = phqUV('signBig'); sign.quad([257.5, CURB + 0.75, 411.28], [252.5, CURB + 0.75, 411.28], [252.5, CURB + 1.15, 411.28], [257.5, CURB + 1.15, 411.28], c('#ffffff'), [0.5, 0.2], [u0, v0], [u1, v0], [u1, v1], [u0, v1]); }
    // the forecourt paving
    lot.quad([P0.lot.x0, CURB + 0.005, P0.lot.z0], [P0.lot.x0, CURB + 0.005, B.z0], [P0.lot.x1, CURB + 0.005, B.z0], [P0.lot.x1, CURB + 0.005, P0.lot.z0], c('#d8d2c6'), [0.85, 0]);
    // ---------- the secure lot ----------
    const L0 = P0.lot, LZ0 = P0.lotZ0, aY = CURB + 0.012;
    const asph = new PBRBuilder();
    asph.quad([L0.x0, aY, LZ0], [L0.x0, aY, L0.z1], [L0.x1, aY, L0.z1], [L0.x1, aY, LZ0], c('#ffffff'), [0.9, 0], [L0.x0 / 4, -LZ0 / 4], [L0.x0 / 4, -L0.z1 / 4], [L0.x1 / 4, -L0.z1 / 4], [L0.x1 / 4, -LZ0 / 4]);
    // stall lines: the north row, the carport, the prisoner loading box, the fire lane along the building
    const wl = c('#f2efe6').multiplyScalar(0.95), yl = c('#e8c040');
    const ln = (x0, x1, z0, z1, col = wl) => lines.quad([x0, aY + 0.01, z0], [x0, aY + 0.01, z1], [x1, aY + 0.01, z1], [x1, aY + 0.01, z0], col, [0.7, 0]);
    for (let x = 262; x <= 286.01; x += 3) ln(x - 0.06, x + 0.06, 442.2, 447.4);
    for (let x = 290; x <= 308.01; x += 3) ln(x - 0.06, x + 0.06, 442.2, 447.4);
    for (const x of [269.2, 273.5, 277.4, 281.4, 285.4, 289.2, 292.8]) ln(x - 0.06, x + 0.06, 455.4, 468.4);
    ln(252.4, 262, 442.6, 442.72, yl); ln(252.4, 262, 447.2, 447.32, yl); ln(252.4, 252.52, 442.6, 447.32, yl);
    for (let x = 253.2; x < 261.5; x += 1.0) { lines.quad([x, aY + 0.01, 446.9], [x + 0.6, aY + 0.01, 443.0], [x + 0.75, aY + 0.01, 443.0], [x + 0.15, aY + 0.01, 446.9], yl, [0.7, 0]); }
    ln(286.2, 290, 442.2, 447.4, c('#c84a3a'));
    // arrows down the aisle, the words at the gates
    for (const x of [262, 280, 298]) { lines.quad([x - 1.2, aY + 0.01, 450.8], [x + 0.6, aY + 0.01, 450.8], [x + 0.6, aY + 0.01, 451.2], [x - 1.2, aY + 0.01, 451.2], wl, [0.7, 0]); lines.tri([x + 0.6, aY + 0.01, 450.4], [x + 0.6, aY + 0.01, 451.6], [x + 1.4, aY + 0.01, 451.0], wl, [0.7, 0]); }
    { const [u0, v0, u1, v1] = phqUV('lotText'); for (const [x0, x1] of [[253.5, 261.5], [298.5, 306.5]]) paintD.quad([x0, aY + 0.02, 453.6], [x1, aY + 0.02, 453.6], [x1, aY + 0.02, 452.2], [x0, aY + 0.02, 452.2], c('#ffffff'), [0.8, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]); }
    // the helipad: a concrete pad, a yellow ring, a white H, edge lights, the windsock
    {
      const H0 = P0.pad, cxp = H0.cx, czp = H0.cz;
      lot.quad([H0.x0 + 0.4, aY + 0.012, H0.z0 + 0.4], [H0.x0 + 0.4, aY + 0.012, H0.z1 - 0.4], [H0.x1 - 0.4, aY + 0.012, H0.z1 - 0.4], [H0.x1 - 0.4, aY + 0.012, H0.z0 + 0.4], c('#b8b4aa'), [0.85, 0]);
      const ringN = 48;
      for (let k = 0; k < ringN; k++) { const a0 = k / ringN * TAU, a1 = (k + 1) / ringN * TAU, r0 = 5.6, r1 = 6.0; lines.quad([cxp + Math.cos(a0) * r0, aY + 0.02, czp + Math.sin(a0) * r0], [cxp + Math.cos(a1) * r0, aY + 0.02, czp + Math.sin(a1) * r0], [cxp + Math.cos(a1) * r1, aY + 0.02, czp + Math.sin(a1) * r1], [cxp + Math.cos(a0) * r1, aY + 0.02, czp + Math.sin(a0) * r1], yl, [0.7, 0]); }
      const hq = (x0, x1, z0, z1) => lines.quad([cxp + x0, aY + 0.022, czp + z0], [cxp + x0, aY + 0.022, czp + z1], [cxp + x1, aY + 0.022, czp + z1], [cxp + x1, aY + 0.022, czp + z0], wl, [0.7, 0]);
      hq(-1.9, -1.2, -2.6, 2.6); hq(1.2, 1.9, -2.6, 2.6); hq(-1.2, 1.2, -0.35, 0.35);
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; lotGl.cyl(cxp + Math.cos(a) * 6.6, czp + Math.sin(a) * 6.6, 0.08, 0.08, aY, aY + 0.12, c('#4aff6a').multiplyScalar(1.6), [1, 0], 6); }
      ext.cyl(H0.x1 - 1.2, H0.z1 - 1.0, 0.04, 0.04, CURB, CURB + 4.5, c('#d8d8d4'), metal, 6);
      this.sock = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.6, 10, 1, true).rotateZ(Math.PI / 2).translate(0.8, 0, 0), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.8, side: THREE.DoubleSide }));
      this.sock.position.set(H0.x1 - 1.2, CURB + 4.4, H0.z1 - 1.0); scene.add(this.sock);
    }
    // the perimeter wall: split-face block with a cap, razor wire along the top
    {
      const bc = c('#c8b89a'), cap = c('#b8aa8e'), LH = CURB + 2.6, wt = 0.4;
      const runs = [[L0.x0, B.z1, L0.x0, P0.gateW.z0], [L0.x0, P0.gateW.z1, L0.x0, L0.z1], [L0.x1, B.z1, L0.x1, P0.gateE.z0], [L0.x1, P0.gateE.z1, L0.x1, L0.z1], [L0.x0, L0.z1, L0.x1, L0.z1]];
      const blockF = fArr(1, 3, 3, 23, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
      for (const [ax, az, bx2, bz] of runs) {
        const vert = ax === bx2;
        const x0 = vert ? (ax < 280 ? ax : ax - wt) : ax, x1 = vert ? x0 + wt : bx2, z0 = vert ? az : (az > 460 ? az - wt : az), z1 = vert ? bz : z0 + wt;
        // both faces through the facade shader (block texture), a cap on top
        if (vert) { fac.wall(x0, z0, x0, z1, 0, LH, bc, blockF); fac.wall(x1, z1, x1, z0, 0, LH, bc, blockF); }
        else { fac.wall(x1, z0, x0, z0, 0, LH, bc, blockF); fac.wall(x0, z1, x1, z1, 0, LH, bc, blockF); }
        ext.box(x0 - 0.04, x1 + 0.04, LH, LH + 0.08, z0 - 0.04, z1 + 0.04, cap, RM.conc);
        // razor wire: coils along the top on short arms
        const len = vert ? z1 - z0 : x1 - x0;
        for (let s = 0.4; s < len; s += 0.55) {
          const px = vert ? (x0 + x1) / 2 : x0 + s, pz = vert ? z0 + s : (z0 + z1) / 2;
          for (let q = 0; q < 8; q++) {
            const a0 = q / 8 * TAU, a1 = (q + 1) / 8 * TAU, r = 0.24, yc = LH + 0.38;
            const P1 = vert ? [px + Math.cos(a0) * r, yc + Math.sin(a0) * r, pz + q * 0.03] : [px + q * 0.03, yc + Math.sin(a0) * r, pz + Math.cos(a0) * r];
            const P2 = vert ? [px + Math.cos(a1) * r, yc + Math.sin(a1) * r, pz + q * 0.03 + 0.03] : [px + q * 0.03 + 0.03, yc + Math.sin(a1) * r, pz + Math.cos(a1) * r];
            wire.box(Math.min(P1[0], P2[0]) - 0.006, Math.max(P1[0], P2[0]) + 0.006, Math.min(P1[1], P2[1]) - 0.006, Math.max(P1[1], P2[1]) + 0.006, Math.min(P1[2], P2[2]) - 0.006, Math.max(P1[2], P2[2]) + 0.006, c('#b8bcc0'), metal);
          }
        }
        for (let s = 1; s < len; s += 3) { const px = vert ? (x0 + x1) / 2 : x0 + s, pz = vert ? z0 + s : (z0 + z1) / 2; wire.box(px - 0.02, px + 0.02, LH + 0.08, LH + 0.42, pz - 0.02, pz + 0.02, c('#5a5e62'), metal); }
      }
      // gate posts and the motor boxes
      for (const g of [P0.gateW, P0.gateE]) for (const z of [g.z0 - 0.25, g.z1 + 0.25]) ext.box(g.x - 0.3, g.x + 0.3, 0, LH + 0.4, z - 0.25, z + 0.25, cap, RM.conc);
    }
    // the gates themselves: steel frames with close pickets (they slide along the wall to open)
    this.gates = [];
    for (const gt of P0.gates) {
      const gb = new PBRBuilder(), gw = gt.g.z1 - gt.g.z0, st = c('#2a2c30'), LH = CURB + 2.5;
      gb.box(-0.04, 0.04, 0.1, 0.2, 0, gw, st, metal); gb.box(-0.04, 0.04, LH - 0.1, LH, 0, gw, st, metal); gb.box(-0.04, 0.04, 1.3, 1.36, 0, gw, st, metal);
      for (let z = 0.05; z < gw; z += 0.14) gb.box(-0.02, 0.02, 0.1, LH + 0.12, z - 0.015, z + 0.015, st, metal);
      const gm = new THREE.Mesh(gb.build(), pbrMaterial({ key: 'phqGate' })); gm.castShadow = true;
      gm.position.set(gt.g.x + (gt.g.x < 280 ? -0.05 : 0.05), 0, gt.g.z0); scene.add(gm);
      this.gates.push({ gt, m: gm, w: gw });
    }
    // the fleet garage: corrugated steel, two open roll-up doors, a concrete floor, the lifts, a workbench
    {
      const G = P0.garage, GH = CURB + 6.2, corr = fArr(5, 3, 3, 31, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1), mc = c('#8a96a2');
      fac.wall(G.x0, G.z0, G.x0, G.z1, 0, GH, mc, corr); fac.wall(G.x1, G.z1, G.x1, G.z0, 0, GH, mc, corr); fac.wall(G.x0, G.z1, G.x1, G.z1, 0, GH, mc, corr);
      let x = G.x0;
      for (const [a, b2] of P0.garageDoors) { fac.wall(a, G.z0, x, G.z0, 0, GH, mc, corr); fac.wall(b2, G.z0, a, G.z0, CURB + 4.4, GH, mc, corr); x = b2; }
      fac.wall(G.x1, G.z0, x, G.z0, 0, GH, mc, corr);
      // inside faces (painted steel) and the roof
      const inn = c('#c8ccd0');
      S.pb.quadOut([G.x0 + 0.3, 0, G.z1 - 0.3], [G.x1 - 0.3, 0, G.z1 - 0.3], [G.x1 - 0.3, GH, G.z1 - 0.3], [G.x0 + 0.3, GH, G.z1 - 0.3], inn, metal, [0, 0, -1]);
      S.pb.quadOut([G.x0 + 0.3, 0, G.z0 + 0.3], [G.x0 + 0.3, 0, G.z1 - 0.3], [G.x0 + 0.3, GH, G.z1 - 0.3], [G.x0 + 0.3, GH, G.z0 + 0.3], inn, metal, [1, 0, 0]);
      S.pb.quadOut([G.x1 - 0.3, 0, G.z0 + 0.3], [G.x1 - 0.3, 0, G.z1 - 0.3], [G.x1 - 0.3, GH, G.z1 - 0.3], [G.x1 - 0.3, GH, G.z0 + 0.3], inn, metal, [-1, 0, 0]);
      x = G.x0 + 0.3;
      for (const [a, b2] of P0.garageDoors) { S.pb.quadOut([x, 0, G.z0 + 0.3], [a, 0, G.z0 + 0.3], [a, GH, G.z0 + 0.3], [x, GH, G.z0 + 0.3], inn, metal, [0, 0, 1]); S.pb.quadOut([a, CURB + 4.4, G.z0 + 0.3], [b2, CURB + 4.4, G.z0 + 0.3], [b2, GH, G.z0 + 0.3], [a, GH, G.z0 + 0.3], inn, metal, [0, 0, 1]); x = b2; }
      S.pb.quadOut([x, 0, G.z0 + 0.3], [G.x1 - 0.3, 0, G.z0 + 0.3], [G.x1 - 0.3, GH, G.z0 + 0.3], [x, GH, G.z0 + 0.3], inn, metal, [0, 0, 1]);
      ext.box(G.x0, G.x1, GH - 0.2, GH + 0.3, G.z0, G.z1, c('#9aa2aa'), metal);
      S.pb.quadOut([G.x0, GH - 0.21, G.z0], [G.x1, GH - 0.21, G.z0], [G.x1, GH - 0.21, G.z1], [G.x0, GH - 0.21, G.z1], c('#b8bcc0'), metal, [0, -1, 0]);
      FL.conc.quad([G.x0, aY + 0.03, G.z0], [G.x0, aY + 0.03, G.z1], [G.x1, aY + 0.03, G.z1], [G.x1, aY + 0.03, G.z0], c('#ffffff'), [0.8, 0], [G.x0, -G.z0], [G.x0, -G.z1], [G.x1, -G.z1], [G.x1, -G.z0]);
      // the rolled-up doors: drums in housings over each opening
      for (const [a, b2] of P0.garageDoors) { ext.box(a - 0.1, b2 + 0.1, CURB + 4.4, CURB + 5.0, G.z0 + 0.3, G.z0 + 0.8, c('#5a6068'), metal); for (const xx of [a - 0.1, b2]) ext.box(xx, xx + 0.1, 0, CURB + 4.4, G.z0 + 0.3, G.z0 + 0.45, c('#5a6068'), metal); }
      // two-post lifts with a car up on each (the cars are real vehicles; the lifts are drawn here)
      for (const l of P0.lifts) {
        for (const s of [-1, 1]) {
          S.pb.box(l.x + s * 1.55 - 0.18, l.x + s * 1.55 + 0.18, 0, CURB + 3.6, l.z - 1.75, l.z - 1.45, c('#2a6ad8'), metal);
          S.pb.box(l.x + s * 1.55 - 0.25, l.x + s * 1.55 + 0.25, 0, 0.04, l.z - 1.9, l.z - 1.3, c('#2a2c30'), metal);
          for (const dz of [-1.0, 1.1]) S.pb.box(Math.min(l.x + s * 1.5, l.x + s * 0.55), Math.max(l.x + s * 1.5, l.x + s * 0.55), 1.78, 1.86, l.z + dz - 0.05, l.z + dz + 0.05, c('#3a3c40'), metal);
        }
        S.pb.box(l.x - 1.6, l.x + 1.6, CURB + 3.6, CURB + 3.75, l.z - 1.7, l.z - 1.5, c('#2a6ad8'), metal);
      }
      // a tool chest, a stack of tyres, an air hose reel, a sign
      S.pb.box(253, 254.4, 0, 1.1, 467.6, 468.25, c('#c83a2a'), metal);
      for (let k = 0; k < 4; k++) S.pb.cyl(259.2, 467.6, 0.36, 0.36, k * 0.24, k * 0.24 + 0.22, c('#18181a'), [0.9, 0], 14);
      S.pb.cyl(G.x1 - 0.5, 457, 0.25, 0.25, 2.0, 2.2, c('#e8c040'), metal, 12);
      for (const zz of [458, 462, 466]) S.gl.box(G.x0 + 3, G.x1 - 3, GH - 0.45, GH - 0.4, zz - 0.15, zz + 0.15, c('#f4f8ff').multiplyScalar(1.8), [1, 0], true);
    }
    // the carport: posts, beams and a tilted roof of solar panels
    {
      const C0 = P0.carport, y0 = CURB + 4.2;
      for (const [x, z] of P0.carportPosts) ext.box(x - 0.12, x + 0.12, 0, y0 + (z - 455) * 0.06, z - 0.12, z + 0.12, c('#d8d8d4'), metal);
      for (const z of [455, 468.1]) ext.box(C0.x0, C0.x1 + 0.2, y0 + (z - 455) * 0.06, y0 + (z - 455) * 0.06 + 0.3, z - 0.15, z + 0.15, c('#d8d8d4'), metal);
      const yA = y0 + 0.3, yB = y0 + 13.1 * 0.06 + 0.3;
      for (let x = C0.x0 + 0.1; x < C0.x1 - 0.1; x += 1.1) for (let z = 454.6; z < 468.4; z += 1.75) {
        const za = z, zb = Math.min(468.5, z + 1.7), ya = lerp(yA, yB, (za - 455) / 13.1) + 0.05, yb = lerp(yA, yB, (zb - 455) / 13.1) + 0.05;
        solar.quad([x, ya, za], [x + 1.05, ya, za], [x + 1.05, yb, zb], [x, yb, zb], c('#ffffff'), [0.15, 0.4]);
        solar.quad([x, ya - 0.04, za], [x, yb - 0.04, zb], [x + 1.05, yb - 0.04, zb], [x + 1.05, ya - 0.04, za], c('#9aa0a6'), metal);
      }
      for (let x = C0.x0 + 2; x < C0.x1; x += 4) S.gl.box(x - 0.3, x + 0.3, y0 + 0.5, y0 + 0.52, 459.5, 460.1, c('#f4f8ff').multiplyScalar(1.6), [1, 0], true);
    }
    // light poles round the lot, cameras on the corners
    this.lotLamps = [];
    for (const [x, z] of [[262, 448.6], [286, 448.6], [306, 448.6], [253.5, 455.5]]) {
      ext.cyl(x, z, 0.1, 0.08, CURB, CURB + 7.2, c('#5a5e62'), metal, 8); ext.box(x - 0.5, x + 0.5, CURB + 7.1, CURB + 7.3, z - 0.25, z + 0.25, c('#3a3c40'), metal);
      lotGl.box(x - 0.42, x + 0.42, CURB + 7.08, CURB + 7.1, z - 0.2, z + 0.2, c('#fff2d8').multiplyScalar(2.0), [1, 0], true);
      City.circles.push({ x, z, r: 0.14, h: CURB + 7.2, kind: 'solid', ref: null });
    }
    for (const [x, z] of [[B.x0 + 0.3, B.z1 + 0.3], [B.x1 - 0.3, B.z1 + 0.3], [B.x1 + 0.05, B.z0 + 0.6]]) { ext.box(x - 0.08, x + 0.08, 3.2, 3.36, z - 0.08, z + 0.2, c('#e8e8e4'), plast); ext.cyl(x, z + 0.25, 0.06, 0.06, 3.22, 3.34, c('#141516'), plast, 8); }
    // ---------- meshes ----------
    const add = (pb, mat, shadow = true, order = 0) => { if (!pb.p.length) return null; const m = new THREE.Mesh(pb.build(), mat); m.castShadow = shadow; m.receiveShadow = true; m.renderOrder = order; scene.add(m); return m; };
    add(S.pb, M.solid); add(S.ceil, this.mats.ceil, false);
    add(FL.terra, M.terra, false); add(FL.plain, M.plain, false); add(FL.tile2, this.mats.vct, false); add(FL.conc, M.conc, false); add(FL.tile, this.mats.vct, false); add(FL.rubber, M.rubber, false); add(FL.wood, M.wood, false);
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true });
    add(S.gl, M.glow, false); add(S.art, this.mats.art, false); add(S.scr, this.mats.screen, false); add(S.mir, M.mirror, false); add(S.oneWay, this.mats.oneWay, false);
    add(S.gs, M.glass, false, 2); add(S.mesh, this.mats.mesh, false, 2);
    const extMat = pbrMaterial({ key: 'phqExt', lampLit: true });
    add(ext, extMat); add(wire, extMat, false);
    const fm = new THREE.Mesh(fac.build(), Facade.mat); fm.castShadow = fm.receiveShadow = true; scene.add(fm);
    const lotMat = pbrMaterial({ key: 'phqLot', map: Tex.asphalt_c.clone(), normalMap: Tex.asphalt_n.clone(), ns: 0.6, lampLit: true });
    lotMat.map.repeat.set(1, 1); lotMat.map.needsUpdate = true;
    add(asph, lotMat, false);
    add(lot, pbrMaterial({ key: 'phqPave', map: Tex.concrete_c, lampLit: true }), false);
    const lineMat = pbrMaterial({ key: 'phqLines', lampLit: true, mat: { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } });
    add(lines, lineMat, false);
    add(paintD, this.mats.paint, false, 1);
    this.lotGlowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    add(lotGl, this.lotGlowMat, false);
    add(sign, this.mats.sign, false);
    add(solar, new THREE.MeshStandardMaterial({ color: 0x1a2a4a, roughness: 0.15, metalness: 0.6, envMap: World.envMap, envMapIntensity: 1.2, vertexColors: true }), true);
    // ---------- moving parts: the entrance doors, the secure door, the armory gate ----------
    this.doors = [];
    {
      const d = P0.entrance, z = B.z0 + 0.15, h = FY + P0.doorH - 0.02;
      for (const s of [-1, 1]) {
        const gb = new PBRBuilder(), gg = new PBRBuilder(), w = d.w / 2 - 0.04, fr = c('#16181c');
        gb.box(0, w, FY, FY + 0.1, -0.03, 0.03, fr, metal); gb.box(0, w, h - 0.06, h, -0.03, 0.03, fr, metal); gb.box(0, 0.05, FY, h, -0.03, 0.03, fr, metal); gb.box(w - 0.05, w, FY, h, -0.03, 0.03, fr, metal);
        gb.box(w * 0.4, w * 0.6, FY + 0.95, FY + 1.05, -0.05, 0.05, c('#b8bcc0'), metal);
        gg.quad([0.05, FY + 0.1, 0], [w - 0.05, FY + 0.1, 0], [w - 0.05, h - 0.06, 0], [0.05, h - 0.06, 0], c('#ffffff'), [0.05, 0]);
        const grp = new THREE.Group(), m1 = new THREE.Mesh(gb.build(), extMat), m2 = new THREE.Mesh(gg.build(), M.glass); m2.renderOrder = 2;
        grp.add(m1, m2); scene.add(grp);
        const x0 = s < 0 ? d.s0 + 0.02 : d.s1 - 0.02 - w;
        grp.position.set(x0, 0, z + 0.04 * s);
        this.doors.push({ d, grp, kind: 'slide', x0, dir: s, open: 0, w });
      }
    }
    for (const d of [P0.secureDoor, P0.armoryGate, P0.sallyDoor, P0.backDoor]) {
      const gb = new PBRBuilder(), w = d.w - 0.04, h = FY + P0.doorH - 0.02;
      if (d.kind === 'cage') { for (let x = 0.03; x < w; x += 0.12) gb.box(x - 0.012, x + 0.012, FY, h, -0.012, 0.012, c('#3a3e44'), metal); gb.box(0, w, FY, FY + 0.05, -0.02, 0.02, c('#3a3e44'), metal); gb.box(0, w, h - 0.05, h, -0.02, 0.02, c('#3a3e44'), metal); gb.box(0, w, FY + 1.0, FY + 1.05, -0.02, 0.02, c('#3a3e44'), metal); }
      else if (d.kind === 'glass') { gb.box(0, w, FY, FY + 0.1, -0.03, 0.03, c('#16181c'), metal); gb.box(0, w, h - 0.06, h, -0.03, 0.03, c('#16181c'), metal); gb.box(0, 0.06, FY, h, -0.03, 0.03, c('#16181c'), metal); gb.box(w - 0.06, w, FY, h, -0.03, 0.03, c('#16181c'), metal); }
      else { gb.box(0, w, FY + 0.01, h, -0.025, 0.025, c('#6a727c'), metal); gb.box(0.04, 0.4, FY + 1.6, FY + 1.95, 0.025, 0.03, c('#a8c0d0'), [0.1, 0.2]); gb.box(w - 0.14, w - 0.06, FY + 0.95, FY + 1.05, -0.07, 0.07, c('#c8ccd0'), metal); }
      // a card reader by the secure door
      if (d.reader) { S.pb.box(d.s1 + 0.12, d.s1 + 0.24, FY + 1.1, FY + 1.3, d.c - 0.14, d.c - 0.1, c('#1a1a1c'), plast); }
      const grp = new THREE.Group(), m1 = new THREE.Mesh(gb.build(), extMat); m1.castShadow = true; grp.add(m1);
      if (d.kind === 'glass') { const gg = new PBRBuilder(); gg.quad([0.06, FY + 0.1, 0], [w - 0.06, FY + 0.1, 0], [w - 0.06, h - 0.06, 0], [0.06, h - 0.06, 0], c('#ffffff'), [0.05, 0]); const m2 = new THREE.Mesh(gg.build(), M.glass); m2.renderOrder = 2; grp.add(m2); }
      if (d.axis === 'x') grp.position.set(d.s0 + 0.02, 0, d.c); else { grp.position.set(d.c, 0, d.s1 - 0.02); grp.rotation.y = Math.PI / 2; }
      scene.add(grp);
      this.doors.push({ d, grp, kind: 'swing', open: 0, side: d === P0.backDoor || d === P0.sallyDoor ? 1 : -1 });
    }
    // the reader light and a second set of glow pieces: added to the static glow mesh above
    this.ready = true;
  },
  // ---------- every frame ----------
  update(dt, want) {
    if (!this.ready) return;
    this.t += dt;
    const n = Time.night || 0;
    this.mats.sign.emissiveIntensity = 0.15 + 1.1 * smooth01((n - 0.2) / 0.5);
    this.lotGlowMat.color.setScalar(0.25 + 1.0 * smooth01((n - 0.15) / 0.5));
    // doors and gates open toward the target the caller works out (people coming through, cars at the gates)
    for (const d of this.doors) {
      const tgt = want.doors.get(d.d) || 0;
      d.open += (tgt - d.open) * (1 - Math.exp(-dt * 5));
      if (d.kind === 'slide') d.grp.position.x = d.x0 + d.dir * d.open * (d.w - 0.1);
      else d.grp.rotation.y = (d.d.axis === 'x' ? 0 : Math.PI / 2) + d.side * d.open * 1.5;
    }
    for (const g of this.gates) {
      const tgt = want.gates.get(g.gt) || 0;
      g.gt.open = clamp(g.gt.open + Math.sign(tgt - g.gt.open) * dt * 0.28, 0, 1);
      g.m.position.z = g.gt.g.z0 + g.gt.open * (g.w + 0.3);
      g.gt.box.dead = g.gt.open > 0.92;
    }
    // flags in the breeze; the windsock swings round
    if (this.flags) for (const f of this.flags) {
      const p = f.m.geometry.attributes.position, b = f.base;
      for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; p.setZ(i, Math.sin(x * 2.2 - this.t * 5.4 + f.ph) * 0.12 * (x / 2.4) + Math.sin(y * 3 + this.t * 3) * 0.03 * (x / 2.4)); }
      p.needsUpdate = true; f.m.geometry.computeVertexNormals();
      f.m.rotation.y = -0.4 + Math.sin(this.t * 0.3 + f.ph) * 0.15;
    }
    if (this.sock) this.sock.rotation.set(0, -0.6 + Math.sin(this.t * 0.4) * 0.4, -0.25 + Math.sin(this.t * 1.7) * 0.05);
  },
};
