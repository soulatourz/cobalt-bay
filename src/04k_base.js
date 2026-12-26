// ============================================================
// Fort Arroyo, drawn: the post's grass and dirt, its roads with their lines, the runway with thresholds,
// numbers and centre line, the taxiway and apron, the gate (canopy, guard booth, barrier arms, the sign), the
// perimeter fence with barbed wire and its towers, the buildings (brick headquarters, stucco barracks, block
// buildings, corrugated sheds and arched hangars, the control tower, the training village), their walk-in
// rooms, and the props: water tower, radio mast, fuel tanks, the range, the obstacle course, the bunkers.
// ============================================================
function makeBaseAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d');
  const txt = (x, y, w, h, str, col, bg, wt = 900, fill = 0.92, font = '"Oswald", "Arial Black", Arial, sans-serif') => {
    if (bg) { g.fillStyle = bg; g.fillRect(x, y, w, h); }
    g.save(); g.font = `${wt} ${Math.round(h * 0.7)}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = Math.min(1, w * fill / Math.max(1, g.measureText(str).width));
    g.translate(x + w / 2, y + h / 2 + h * 0.04); g.scale(s, 1); g.fillStyle = col; g.fillText(str, 0, 0); g.restore();
  };
  // row 0: runway numbers (white on clear), the post's name in brass, the restricted-area sign
  txt(0, 0, 256, 256, '36', '#f2f2ee', null, 800, 0.9); txt(256, 0, 256, 256, '18', '#f2f2ee', null, 800, 0.9);
  txt(512, 0, 1024, 128, 'FORT ARROYO', '#d8c08a', null, 800);
  txt(512, 128, 1024, 128, 'MILITARY RESERVATION', '#d8c08a', null, 700);
  { const x = 1536, y = 0, w = 512, h = 256; g.fillStyle = '#f4f2ea'; g.fillRect(x, y, w, h); g.fillStyle = '#c8302a'; g.fillRect(x, y, w, 70); txt(x, y, w, 70, 'WARNING', '#ffffff', null, 900, 0.8); txt(x, y + 80, w, 60, 'RESTRICTED AREA', '#141414', null, 900, 0.9); txt(x, y + 140, w, 46, 'AUTHORIZED PERSONNEL ONLY', '#141414', null, 700, 0.9); txt(x, y + 190, w, 40, 'USE OF DEADLY FORCE AUTHORIZED', '#c8302a', null, 800, 0.9); }
  // row 1: building names (white on green), the post emblem, a flag
  const names = ['HEADQUARTERS', 'DINING FACILITY', 'POST EXCHANGE', 'VISITOR CENTER', 'FITNESS CENTER', 'TROOP CLINIC', 'ARMS ROOM', 'HANGAR'];
  names.forEach((n, i) => txt((i % 4) * 512, 256 + Math.floor(i / 4) * 64, 512, 64, n, '#f2efe6', '#2e4a32', 800));
  // the post's emblem: a gold shield with a red arrow over crossed lines; the flag: green with the emblem
  { const x = 0, y = 384, s = 128; g.fillStyle = '#2e4a32'; g.fillRect(x, y, s, s); g.fillStyle = '#d8b04a'; g.beginPath(); g.moveTo(x + 20, y + 14); g.lineTo(x + 108, y + 14); g.lineTo(x + 108, y + 70); g.quadraticCurveTo(x + 64, y + 126, x + 20, y + 70); g.closePath(); g.fill(); g.fillStyle = '#a8282a'; g.beginPath(); g.moveTo(x + 64, y + 26); g.lineTo(x + 84, y + 60); g.lineTo(x + 70, y + 58); g.lineTo(x + 70, y + 96); g.lineTo(x + 58, y + 96); g.lineTo(x + 58, y + 58); g.lineTo(x + 44, y + 60); g.closePath(); g.fill(); }
  { const x = 128, y = 384, w = 256, h = 128; g.fillStyle = '#2e4a32'; g.fillRect(x, y, w, h); g.drawImage(c, 0, 384, 128, 128, x + 64, y, 128, 128); }
  { const x = 384, y = 384, w = 256, h = 128; txt(x, y, w, h, 'SPEED 25', '#141414', '#f4f2ea', 900, 0.8); }
  { const x = 640, y = 384, w = 512, h = 128; txt(x, y, w, h, 'STOP · SHOW ID', '#ffffff', '#c8302a', 900, 0.9); }
  { const x = 1152, y = 384, w = 512, h = 128; txt(x, y, w, h, 'RANGE IN USE', '#ffffff', '#c8302a', 900, 0.9); }
  // row 2: the recruiting sign, door plates, posters, the ops center's screens, a TV, a briefing slide, portraits
  txt(0, 512, 1024, 128, 'ARMY RESERVE  ·  RECRUITING', '#f2efe6', '#2e4a32', 800, 0.86);
  [['EXECUTIVE OFFICER', 0, 640], ['OPERATIONS', 512, 640], ['ADMINISTRATION', 0, 704], ['CONFERENCE', 512, 704], ['PERSONNEL', 0, 768], ['COMMANDER', 512, 768], ['EXAM 1', 0, 832], ['EXAM 2', 512, 832], ['TREATMENT', 0, 960]].forEach(([n, x, y]) => { txt(x, y, 512, 64, n, '#f2efe6', '#23301f', 700, 0.8); g.strokeStyle = '#c8b070'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 504, 56); });
  const emb = (x, y, s) => g.drawImage(c, 14, 394, 100, 112, x, y, s, s * 1.12);
  // a recruiting poster: a dawn sky over the hills, the post's emblem, the line
  { const x = 1024, y = 512, w = 256, h = 384;
    if (artDraw(g, 'S8', x, y, w, h)) {
      // the photo, darkened toward the foot for the line
      const sc = g.createLinearGradient(0, y + h * 0.6, 0, y + h); sc.addColorStop(0, 'rgba(10,14,8,0)'); sc.addColorStop(1, 'rgba(10,14,8,0.85)'); g.fillStyle = sc; g.fillRect(x, y + h * 0.6, w, h * 0.4);
    } else {
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#1d2c4a'); gr.addColorStop(0.55, '#c86a3a'); gr.addColorStop(0.75, '#f2c87a'); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = '#23301f'; g.beginPath(); g.moveTo(x, y + 290); for (let k = 0; k <= 8; k++) g.lineTo(x + k * 32, y + 250 + Math.sin(k * 1.7) * 26); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill();
      emb(x + 88, y + 40, 80);
    }
    txt(x, y + 300, w, 40, 'SERVE WHERE', '#f2efe6', null, 800, 0.86); txt(x, y + 336, w, 40, 'YOU LIVE', '#f2c87a', null, 800, 0.7); }
  // and one for the trades
  { const x = 1280, y = 512, w = 256, h = 384;
    if (artDraw(g, 'S9', x, y, w, h)) {
      // the photo with the line across the top
      const sc = g.createLinearGradient(0, y, 0, y + h * 0.42); sc.addColorStop(0, 'rgba(20,30,20,0.88)'); sc.addColorStop(1, 'rgba(20,30,20,0)'); g.fillStyle = sc; g.fillRect(x, y, w, h * 0.42);
      txt(x, y + 14, w, 50, 'LEARN A SKILL', '#f2efe6', null, 800, 0.86); txt(x, y + 62, w, 30, 'MECHANIC · MEDIC · PILOT', '#d8c08a', null, 600, 0.84);
    } else {
      g.fillStyle = '#2e4a32'; g.fillRect(x, y, w, h); g.fillStyle = '#3d5c40'; for (let k = 0; k < 6; k++) g.fillRect(x, y + k * 64, w, 30);
      g.fillStyle = '#141814'; g.fillRect(x + 50, y + 120, 150, 34); g.fillRect(x + 190, y + 112, 46, 10); g.fillRect(x + 120, y + 90, 8, 30); g.fillRect(x + 20, y + 84, 210, 6); g.beginPath(); g.arc(x + 70, y + 137, 22, 0, TAU); g.fill();
      txt(x, y + 200, w, 50, 'LEARN A SKILL', '#f2efe6', null, 800, 0.86); txt(x, y + 250, w, 34, 'MECHANIC · MEDIC', '#d8c08a', null, 600, 0.84); txt(x, y + 286, w, 34, 'PILOT · SIGNALS', '#d8c08a', null, 600, 0.84); emb(x + 104, y + 330, 44);
    } }
  // the ops center's map: the coast, the bay, the post and the city on a grid, unit markers
  { const x = 1536, y = 512, w = 512, h = 256; g.fillStyle = '#0d1a24'; g.fillRect(x, y, w, h); g.fillStyle = '#1e3a2a'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + 150); g.quadraticCurveTo(x + 330, y + 210, x + 180, y + 170); g.lineTo(x, y + 190); g.fill();
    g.strokeStyle = 'rgba(120,200,160,0.35)'; g.lineWidth = 1; for (let k = 0; k <= w; k += 32) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k, y + h); g.stroke(); } for (let k = 0; k <= h; k += 32) { g.beginPath(); g.moveTo(x, y + k); g.lineTo(x + w, y + k); g.stroke(); }
    g.fillStyle = '#3a5a7a'; g.fillRect(x + 260, y + 50, 150, 90); g.fillStyle = '#5a7a4a'; g.fillRect(x + 40, y + 40, 90, 120);
    for (const [ux, uy, col] of [[70, 70, '#4a8ad8'], [100, 120, '#4a8ad8'], [300, 80, '#d8c040'], [360, 120, '#4a8ad8'], [200, 60, '#d84a3a']]) { g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(x + ux, y + uy, 26, 18); g.beginPath(); g.moveTo(x + ux, y + uy); g.lineTo(x + ux + 26, y + uy + 18); g.moveTo(x + ux + 26, y + uy); g.lineTo(x + ux, y + uy + 18); g.stroke(); }
    txt(x + 8, y + 214, 300, 36, 'AREA OF OPERATIONS', '#7ad8a0', null, 600, 0.9); }
  // a status board: units, their state, readiness
  { const x = 1536, y = 768, w = 512, h = 256; g.fillStyle = '#0c1014'; g.fillRect(x, y, w, h); txt(x, y + 6, w, 36, 'UNIT STATUS', '#e8e8e0', null, 700, 0.5);
    const rows = [['1-ARMOR', '#3ac060'], ['2-MECH INF', '#3ac060'], ['AVN BN', '#d8b040'], ['SUPPORT', '#3ac060'], ['MP CO', '#3ac060']];
    rows.forEach(([n, col], i) => { const yy = y + 52 + i * 36; g.fillStyle = '#1c2228'; g.fillRect(x + 16, yy, w - 32, 30); txt(x + 20, yy, 240, 30, n, '#c8ccd0', null, 600, 0.9); g.fillStyle = col; g.fillRect(x + 300, yy + 6, 180 * (0.7 + (i % 3) * 0.1), 18); }); }
  // the TV in the visitor center, a briefing slide, a portrait, a camera feed
  { const x = 1024, y = 896, w = 228, h = 128; if (!artDraw(g, 'S1', x, y, w, h, 'fill')) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#6aa0d0'); gr.addColorStop(1, '#c8b88a'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = '#4a5034'; g.fillRect(x + 30, y + 70, 90, 26); g.fillRect(x + 60, y + 58, 40, 14); g.fillRect(x + 95, y + 63, 60, 4); } g.fillStyle = '#1d2c4a'; g.fillRect(x, y + h - 26, w, 26); txt(x + 4, y + h - 26, 150, 26, 'POST NEWS', '#ffffff', null, 800, 0.8); }
  { const x = 1280, y = 896, w = 228, h = 128; g.fillStyle = '#f4f4f0'; g.fillRect(x, y, w, h); g.fillStyle = '#2e4a32'; g.fillRect(x, y, w, 26); txt(x, y, w, 26, 'TRAINING SCHEDULE', '#ffffff', null, 700, 0.8); g.fillStyle = '#9aa0a6'; for (let k = 0; k < 5; k++) g.fillRect(x + 16, y + 40 + k * 16, 120 + (k * 37 % 70), 7); }
  { const x = 1536, y = 896, w = 128, h = 128; g.fillStyle = '#2a2420'; g.fillRect(x, y, w, h); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#5a6a80'); gr.addColorStop(1, '#2a3444'); g.fillStyle = gr; g.fillRect(x + 10, y + 10, w - 20, h - 20); g.fillStyle = '#3a3e34'; g.beginPath(); g.arc(x + 64, y + 52, 20, 0, TAU); g.fill(); g.fillRect(x + 30, y + 78, 68, 40); g.fillStyle = '#c8b070'; g.fillRect(x + 40, y + 84, 10, 4); }
  { const x = 1664, y = 896, w = 228, h = 128; g.fillStyle = '#4a5248'; g.fillRect(x, y, w, h); g.fillStyle = '#6a6e68'; g.fillRect(x + 40, y, 40, h); g.fillStyle = '#3a4038'; g.fillRect(x + 130, y + 30, 50, 40); g.strokeStyle = '#e8e8e0'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w / 2 - 20, y + h / 2); g.lineTo(x + w / 2 + 20, y + h / 2); g.moveTo(x + w / 2, y + h / 2 - 20); g.lineTo(x + w / 2, y + h / 2 + 20); g.stroke(); txt(x + 4, y + 4, 80, 20, 'CAM 3', '#e8e8e0', null, 600, 0.8); }
  // a health poster: a heart and the line
  { const x = 1920, y = 896, w = 128, h = 128; g.fillStyle = '#f4f2ea'; g.fillRect(x, y, w, h); g.fillStyle = '#c8302a'; g.beginPath(); g.moveTo(x + 64, y + 82); g.bezierCurveTo(x + 20, y + 52, x + 34, y + 18, x + 64, y + 38); g.bezierCurveTo(x + 94, y + 18, x + 108, y + 52, x + 64, y + 82); g.fill(); txt(x, y + 92, w, 28, 'STAY READY', '#2e4a32', null, 800, 0.86); }
  // (the canvas let go once it's on the GPU: GpuOnly.texture, 04ab_light)
  const t = GpuOnly.texture(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  return t;
}
const BASE_CELLS = { n36: [0, 0, 256, 256], n18: [256, 0, 256, 256], name: [512, 0, 1024, 128], sub: [512, 128, 1024, 128], warn: [1536, 0, 512, 256],
  hq: [0, 256, 512, 64], dfac: [512, 256, 512, 64], px: [1024, 256, 512, 64], vcc: [1536, 256, 512, 64], gym: [0, 320, 512, 64], clinic: [512, 320, 512, 64], arms: [1024, 320, 512, 64], hangar: [1536, 320, 512, 64],
  emblem: [0, 384, 128, 128], flag: [128, 384, 256, 128], speed: [384, 384, 256, 128], stopId: [640, 384, 512, 128], rangeUse: [1152, 384, 512, 128],
  recruit: [0, 512, 1024, 128], xo: [0, 640, 512, 64], ops: [512, 640, 512, 64], admin: [0, 704, 512, 64], conf: [512, 704, 512, 64], pers: [0, 768, 512, 64], cdr: [512, 768, 512, 64],
  posterServe: [1024, 512, 256, 384], posterSkills: [1280, 512, 256, 384], opsMap: [1536, 512, 512, 256], status: [1536, 768, 512, 256],
  tv: [1024, 896, 228, 128], brief: [1280, 896, 228, 128], photo: [1536, 896, 128, 128], feed: [1664, 896, 228, 128],
  exam1: [0, 832, 512, 64], exam2: [512, 832, 512, 64], ward: [0, 960, 512, 64], posterHealth: [1920, 896, 128, 128] };
const baseUV = k => { const [x, y, w, h] = BASE_CELLS[k]; return [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024]; };

const FortArroyo = {
  ready: false, t: 0,
  init() {
    const B = BASE, CY = CURB, c = h => _c(h), M = Interiors.mats, metal = RM.metal, conc = RM.conc;
    const atlas = makeBaseAtlas();
    const G = { grass: new PBRBuilder(), dirt: new PBRBuilder(), asph: new PBRBuilder(), conc: new PBRBuilder(), lines: new PBRBuilder(), yellow: new PBRBuilder() };
    const ext = new PBRBuilder(), fac = new FacadeBuilder(), chain = new PBRBuilder(), glow = new PBRBuilder(), sign = new PBRBuilder(), dark = new PBRBuilder(), canvasB = new PBRBuilder(), gl = new PBRBuilder();
    const S = { pb: new PBRBuilder(), vct: new PBRBuilder(), concF: new PBRBuilder(), rubber: new PBRBuilder(), ceil: new PBRBuilder(), gl: new PBRBuilder(), art: new PBRBuilder(), scr: new PBRBuilder() };
    const flat = (pb, x0, x1, z0, z1, y, col, rm, uvS = 0.25) => pb.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col, rm, [x0 * uvS, -z0 * uvS], [x0 * uvS, -z1 * uvS], [x1 * uvS, -z1 * uvS], [x1 * uvS, -z0 * uvS]);
    const quadUV = (pb, a, b2, cc, d, cell, col = c('#ffffff'), rm = [0.6, 0]) => { const [u0, v0, u1, v1] = baseUV(cell); pb.quad(a, b2, cc, d, col, rm, [u0, v0], [u1, v0], [u1, v1], [u0, v1]); };
    // ---------- the ground ----------
    flat(G.grass, B.x0, -64, B.z0, B.z1, CY + 0.004, c('#ffffff'), [0.95, 0], 0.18);
    for (const r of B.dirt) flat(G.dirt, r.x0, r.x1, r.z0, r.z1, CY + 0.008, c(r.kind === 'range' ? '#c8b494' : '#b8a07c'), [0.95, 0], 0.2);
    for (const r of B.paved) {
      const concrete = ['apron', 'runway', 'taxi', 'hangarApron'].includes(r.kind);
      flat(concrete ? G.conc : G.asph, r.x0, r.x1, r.z0, r.z1, CY + (concrete ? 0.013 : 0.012) + (r.kind === 'gate' ? -0.001 : 0), c(concrete ? '#e8e4dc' : '#ffffff'), [concrete ? 0.82 : 0.9, 0], 0.25);
    }
    const Ly = CY + 0.02, wl = c('#f2f2ee'), yl = c('#e8c040');
    const ln = (pb, x0, x1, z0, z1, col) => pb.quad([x0, Ly, z0], [x0, Ly, z1], [x1, Ly, z1], [x1, Ly, z0], col, [0.7, 0]);
    // the runway: edge lines, centre-line dashes, threshold bars, touchdown bars, the numbers at each end
    {
      const R = B.runway, cx = (R.x0 + R.x1) / 2;
      ln(G.lines, R.x0 + 0.4, R.x0 + 1.3, R.z0, R.z1, wl); ln(G.lines, R.x1 - 1.3, R.x1 - 0.4, R.z0, R.z1, wl);
      for (let z = R.z0 + 70; z < R.z1 - 70; z += 60) ln(G.lines, cx - 0.45, cx + 0.45, z, z + 36, wl);
      for (const [zA, sg] of [[R.z0 + 6, 1], [R.z1 - 6, -1]]) {
        for (let k = 0; k < 8; k++) { const x = R.x0 + 2.4 + k * 3.35 + (k >= 4 ? 1.4 : 0); ln(G.lines, x, x + 1.8, Math.min(zA, zA + sg * 30), Math.max(zA, zA + sg * 30), wl); }
        for (const d of [130, 180]) for (const x of [cx - 8, cx + 4]) ln(G.lines, x, x + 4, Math.min(zA + sg * d, zA + sg * (d + 22)), Math.max(zA + sg * d, zA + sg * (d + 22)), wl);
      }
      // numbers: 36 at the south end (you land heading north), 18 at the north end, read from an approaching aircraft
      const nz = R.z1 - 48, sz = R.z0 + 48;
      quadUV(sign, [cx - 7, Ly + 0.002, nz + 9], [cx + 7, Ly + 0.002, nz + 9], [cx + 7, Ly + 0.002, nz - 9], [cx - 7, Ly + 0.002, nz - 9], 'n36');
      quadUV(sign, [cx + 7, Ly + 0.002, sz - 9], [cx - 7, Ly + 0.002, sz - 9], [cx - 7, Ly + 0.002, sz + 9], [cx + 7, Ly + 0.002, sz + 9], 'n18');
    }
    // the taxiway's yellow centre line and the hold lines before the runway; the apron's lead-in lines
    {
      const T0 = B.taxi, tx = (T0.x0 + T0.x1) / 2;
      ln(G.yellow, tx - 0.12, tx + 0.12, T0.z0, T0.z1, yl);
      for (const z of [306, 612, 915]) { ln(G.yellow, B.runway.x1 + 1, T0.x0, z - 0.12, z + 0.12, yl); for (let k = 0; k < 4; k++) ln(G.yellow, B.runway.x1 + 6 + k * 0.5, B.runway.x1 + 6.25 + k * 0.5, z - 9, z + 9, yl); }
      for (const p of B.pads) ln(G.yellow, p.x - 14, p.x - 1, p.z - 0.12, p.z + 0.12, yl);
      // helipads: a white ring and an H
      for (const p of B.pads) {
        const N = 40;
        for (let k = 0; k < N; k++) { const a0 = k / N * TAU, a1 = (k + 1) / N * TAU; G.lines.quad([p.x + Math.cos(a0) * 8.4, Ly, p.z + Math.sin(a0) * 8.4], [p.x + Math.cos(a1) * 8.4, Ly, p.z + Math.sin(a1) * 8.4], [p.x + Math.cos(a1) * 9, Ly, p.z + Math.sin(a1) * 9], [p.x + Math.cos(a0) * 9, Ly, p.z + Math.sin(a0) * 9], wl, [0.7, 0]); }
        ln(G.lines, p.x - 2.8, p.x + 2.8, p.z - 2.2, p.z - 1.5, wl); ln(G.lines, p.x - 2.8, p.x + 2.8, p.z + 1.5, p.z + 2.2, wl); ln(G.lines, p.x - 0.35, p.x + 0.35, p.z - 1.5, p.z + 1.5, wl);
      }
    }
    // road lines: yellow dashes down the middle, a stop bar where a road meets another
    for (const r of B.roads) {
      const alongX = r.x1 - r.x0 > r.z1 - r.z0;
      if (alongX) { const zc = (r.z0 + r.z1) / 2; for (let x = r.x0 + 4; x < r.x1 - 4; x += 9) ln(G.yellow, x, x + 4.5, zc - 0.08, zc + 0.08, yl); }
      else { const xc = (r.x0 + r.x1) / 2; for (let z = r.z0 + 4; z < r.z1 - 4; z += 9) ln(G.yellow, xc - 0.08, xc + 0.08, z, z + 4.5, yl); }
    }
    // the parade ground: a white border and the marching lines
    { const P0 = B.paved.find(r => r.kind === 'parade'); ln(G.lines, P0.x0 + 1, P0.x1 - 1, P0.z0 + 1, P0.z0 + 1.2, wl); ln(G.lines, P0.x0 + 1, P0.x1 - 1, P0.z1 - 1.2, P0.z1 - 1, wl); ln(G.lines, P0.x0 + 1, P0.x0 + 1.2, P0.z0 + 1, P0.z1 - 1, wl); ln(G.lines, P0.x1 - 1.2, P0.x1 - 1, P0.z0 + 1, P0.z1 - 1, wl); for (let z = P0.z0 + 10; z < P0.z1 - 5; z += 8) ln(G.lines, P0.x0 + 8, P0.x1 - 8, z, z + 0.15, wl); }
    // motor pool bay lines
    for (const b of B.bays) if (['armor', 'wheels', 'trucks', 'mutts'].includes(b.row)) { const w = b.row === 'mutts' ? 2.1 : b.row === 'armor' ? 3.2 : 3.0; ln(G.yellow, b.x - w, b.x - w + 0.15, b.z - 5, b.z + 5, yl); ln(G.yellow, b.x + w - 0.15, b.x + w, b.z - 5, b.z + 5, yl); }
    // ---------- the gate ----------
    {
      const yb = CY;
      // the canopy over both lanes on six columns, lights underneath
      for (const x of [-93, -82, -71]) for (const z of [551.2, 568.8]) ext.box(x - 0.2, x + 0.2, yb, yb + 5.2, z - 0.2, z + 0.2, c('#d8d8d4'), metal);
      ext.box(-95, -69, yb + 5.2, yb + 5.75, 550, 570, c('#e8e6e0'), RM.paint, true);
      ext.box(-95.1, -68.9, yb + 5.6, yb + 5.95, 549.9, 550.3, c('#2e4a32'), RM.paint); ext.box(-95.1, -68.9, yb + 5.6, yb + 5.95, 569.7, 570.1, c('#2e4a32'), RM.paint);
      for (let x = -92; x < -70; x += 4) for (const z of [556, 564]) glow.box(x - 0.5, x + 0.5, yb + 5.18, yb + 5.2, z - 0.25, z + 0.25, c('#fff4e0').multiplyScalar(2.2), [1, 0], true);
      ext.box(-69.1, -68.9, yb + 5.4, yb + 6.2, 549.9, 570.1, c('#2e4a32'), RM.paint);
      quadUV(sign, [-68.85, yb + 5.48, 568.5], [-68.85, yb + 5.48, 551.5], [-68.85, yb + 6.12, 551.5], [-68.85, yb + 6.12, 568.5], 'name', c('#ffffff'));
      // the guard booth: glass on all sides, a flat roof
      const bt = B.gate.booth;
      ext.box(bt.x0, bt.x1, yb, yb + 1.0, bt.z0, bt.z1, c('#c8c4b8'), conc);
      gl.box(bt.x0 + 0.05, bt.x1 - 0.05, yb + 1.0, yb + 2.7, bt.z0 + 0.05, bt.z1 - 0.05, c('#ffffff'), [0.05, 0]);
      for (const x of [bt.x0, bt.x1 - 0.08]) for (const z of [bt.z0, bt.z1 - 0.08]) ext.box(x, x + 0.08, yb + 1.0, yb + 2.7, z, z + 0.08, c('#2a2c30'), metal);
      ext.box(bt.x0 - 0.4, bt.x1 + 0.4, yb + 2.7, yb + 3.2, bt.z0 - 0.4, bt.z1 + 0.4, c('#e8e6e0'), RM.paint);
      // the island, speed bumps, the stop sign
      ext.box(-96, -70, yb, yb + 0.3, 559.3, 560.7, c('#d8d2c4'), conc);
      for (const [z0, z1] of [[553.4, 559.2], [560.8, 566.6]]) for (let x = -104; x < -101; x += 0.6) ext.box(x, x + 0.3, yb, yb + 0.06, z0, z1, (Math.round((x + 104) / 0.6) % 2) ? c('#e8c040') : c('#1a1a1a'), [0.7, 0]);
      ext.cyl(-88.5, 559.9, 0.04, 0.04, yb + 0.3, yb + 2.4, c('#9a9ea2'), metal, 6);
      quadUV(sign, [-88.5, yb + 2.0, 559.85], [-88.5, yb + 2.0, 558.25], [-88.5, yb + 2.4, 558.25], [-88.5, yb + 2.4, 559.85], 'stopId');
      // the sign outside, on a stone wall
      ext.box(-46, -22, CY, CY + 1.6, 545.4, 547.2, c('#b8a888'), conc);
      ext.box(-46.2, -21.8, CY + 1.6, CY + 1.75, 545.2, 547.4, c('#a89878'), conc);
      quadUV(sign, [-45.6, CY + 0.9, 547.25], [-22.4, CY + 0.9, 547.25], [-22.4, CY + 1.5, 547.25], [-45.6, CY + 1.5, 547.25], 'name');
      quadUV(sign, [-42, CY + 0.35, 547.25], [-26, CY + 0.35, 547.25], [-26, CY + 0.8, 547.25], [-42, CY + 0.8, 547.25], 'sub');
      quadUV(sign, [-21.75, CY + 0.6, 546.9], [-21.75, CY + 0.6, 545.7], [-21.75, CY + 1.45, 545.7], [-21.75, CY + 1.45, 546.9], 'emblem');
      // speed limit signs and the restricted-area warning by the road
      for (const [x, z, cell, w] of [[-118, 552.2, 'speed', 1.0], [-58, 551.6, 'warn', 1.8], [-58, 568.4, 'warn', 1.8]]) { ext.cyl(x, z, 0.04, 0.04, CY, CY + 2.2, c('#9a9ea2'), metal, 6); quadUV(sign, [x + 0.05, CY + 1.4, z + w / 2], [x + 0.05, CY + 1.4, z - w / 2], [x + 0.05, CY + 1.4 + w * 0.5, z - w / 2], [x + 0.05, CY + 1.4 + w * 0.5, z + w / 2], cell); }
    }
    // the barrier arms: red and white, they swing up on their posts
    this.arms = [];
    for (const [k, a] of [[0, B.gate.armIn], [1, B.gate.armOut]]) {
      const ab = new PBRBuilder(), len = a.z1 - a.z0;
      ext.box(a.x - 0.25, a.x + 0.25, CY, CY + 1.1, (k ? a.z0 : a.z1) - 0.25, (k ? a.z0 : a.z1) + 0.25, c('#e8c040'), RM.paint);
      for (let s = 0; s < len; s += 0.6) ab.box(-0.05, 0.05, -0.06, 0.06, s, Math.min(len, s + 0.6), (Math.floor(s / 0.6) % 2) ? c('#f2f2ee') : c('#c8302a'), [0.5, 0]);
      const m = new THREE.Mesh(ab.build(), pbrMaterial({ key: 'baseArm' })); m.castShadow = true;
      const grp = new THREE.Group(); grp.add(m); grp.position.set(a.x, CY + 1.0, k ? a.z0 : a.z1);
      if (!k) grp.rotation.y = Math.PI;
      scene.add(grp);
      this.arms.push({ grp, open: 0, k });
    }
    // ---------- the perimeter fence and its towers ----------
    {
      const fh = 3.2, s = 0.6;
      for (const f of B.fences) {
        const len = Math.hypot(f.bx - f.ax, f.bz - f.az), dx = (f.bx - f.ax) / len, dz = (f.bz - f.az) / len;
        chain.quad([f.ax, CY + 0.03, f.az], [f.bx, CY + 0.03, f.bz], [f.bx, CY + fh, f.bz], [f.ax, CY + fh, f.az], c('#c9cccf'), [0.45, 0.8], [0, 0], [len / s, 0], [len / s, fh / s], [0, fh / s]);
        // which side is outside: away from the post's middle
        const mx = (f.ax + f.bx) / 2, mz = (f.az + f.bz) / 2, ox = Math.sign(mx - (B.x0 + B.x1) / 2) * Math.abs(dz), oz = Math.sign(mz - (B.z0 + B.z1) / 2) * Math.abs(dx);
        for (let t = 0; t <= len; t += 3) {
          const x = f.ax + dx * t, z = f.az + dz * t;
          ext.box(x - 0.06, x + 0.06, CY, CY + fh + 0.1, z - 0.06, z + 0.06, c('#8a8e92'), metal);
          // the outrigger arm leaning out, three strands of barbed wire along it
          ext.box(Math.min(x, x + ox * 0.55) - 0.025, Math.max(x, x + ox * 0.55) + 0.025, CY + fh, CY + fh + 0.5, Math.min(z, z + oz * 0.55) - 0.025, Math.max(z, z + oz * 0.55) + 0.025, c('#6a6e72'), metal);
        }
        for (let k = 0; k < 3; k++) {
          const o = 0.18 * (k + 1), y = CY + fh + 0.17 * (k + 1);
          const ax = f.ax + ox * o, az = f.az + oz * o, bx2 = f.bx + ox * o, bz = f.bz + oz * o;
          ext.box(Math.min(ax, bx2) - 0.008, Math.max(ax, bx2) + 0.008, y - 0.008, y + 0.008, Math.min(az, bz) - 0.008, Math.max(az, bz) + 0.008, c('#9a9ea2'), metal);
        }
        // warning signs every 80 m
        for (let t = 40; t < len; t += 80) { const x = f.ax + dx * t - ox * 0.08, z = f.az + dz * t - oz * 0.08, w = 1.1; const px = -dz * w / 2, pz = dx * w / 2; quadUV(sign, [x - px, CY + 1.2, z - pz], [x + px, CY + 1.2, z + pz], [x + px, CY + 1.75, z + pz], [x - px, CY + 1.75, z - pz], 'warn'); quadUV(sign, [x + px - ox * 0.02, CY + 1.2, z + pz - oz * 0.02], [x - px - ox * 0.02, CY + 1.2, z - pz - oz * 0.02], [x - px - ox * 0.02, CY + 1.75, z - pz - oz * 0.02], [x + px - ox * 0.02, CY + 1.75, z + pz - oz * 0.02], 'warn'); }
      }
      for (const tw of B.towers) {
        const x = tw.x, z = tw.z, y5 = CY + 5.4;
        for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) ext.cyl(x + dx, z + dz, 0.1, 0.08, CY, y5, c('#7a6a50'), RM.wood, 6);
        for (const y of [CY + 1.8, CY + 3.6]) { ext.box(x - 1.7, x + 1.7, y, y + 0.08, z - 1.62, z - 1.56, c('#7a6a50'), RM.wood); ext.box(x - 1.7, x + 1.7, y, y + 0.08, z + 1.56, z + 1.62, c('#7a6a50'), RM.wood); }
        ext.box(x - 1.9, x + 1.9, y5, y5 + 0.15, z - 1.9, z + 1.9, c('#8a7a5e'), RM.wood);
        ext.box(x - 1.9, x + 1.9, y5 + 0.15, y5 + 1.1, z - 1.9, z - 1.8, c('#8a7a5e'), RM.wood); ext.box(x - 1.9, x + 1.9, y5 + 0.15, y5 + 1.1, z + 1.8, z + 1.9, c('#8a7a5e'), RM.wood);
        ext.box(x - 1.9, x - 1.8, y5 + 0.15, y5 + 1.1, z - 1.9, z + 1.9, c('#8a7a5e'), RM.wood); ext.box(x + 1.8, x + 1.9, y5 + 0.15, y5 + 1.1, z - 1.9, z + 1.9, c('#8a7a5e'), RM.wood);
        for (const [dx, dz] of [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85]]) ext.box(x + dx - 0.06, x + dx + 0.06, y5 + 1.1, y5 + 2.4, z + dz - 0.06, z + dz + 0.06, c('#7a6a50'), RM.wood);
        ext.box(x - 2.2, x + 2.2, y5 + 2.4, y5 + 2.6, z - 2.2, z + 2.2, c('#5a5e50'), metal);
        ext.cyl(x + 1.5, z + 1.5, 0.2, 0.16, y5 + 1.1, y5 + 1.4, c('#2a2c30'), metal, 10);
        for (let y = CY + 0.3; y < y5; y += 0.4) ext.box(x - 0.3, x + 0.3, y, y + 0.04, z + 1.9, z + 1.95, c('#5a4a38'), RM.wood);
      }
    }
    // ---------- the buildings ----------
    const brick = fArr(1, 3.6, 3.0, 61, 0.42, 0.55, 0.28, 0.16, 0, 0, 2, 0, 5, 2, facadeExtra(1, 0), -1);
    const stucco = fArr(0, 3.6, 3.2, 63, 0.36, 0.5, 0.32, 0.12, 0, 0, 2, 0, 1, 0, facadeExtra(1, 0), -1);
    const block1 = fArr(3, 4.4, 3.4, 65, 0.3, 0.42, 0.4, 0.1, 0, 0, 1, 0, 1, 2, facadeExtra(1, 0), -1);
    const plainB = fArr(3, 3, 3, 67, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1), corr = fArr(5, 3, 3, 69, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
    const styleF = { hq: [brick, '#c8a882'], barracks: [stucco, '#d8ccb0'], block: [block1, '#cfc6b4'], shed: [corr, '#9aa49a'], hangar: [corr, '#a8aca8'], tower: [plainB, '#d8d4cc'], shell: [plainB, '#b8b4aa'], bunker: [plainB, '#a8a49a'] };
    const signFor = { hq: 'hq', dfac: 'dfac', px: 'px', vcc: 'vcc', gym: 'gym', clinic: 'clinic', armory: 'arms', hangarA: 'hangar', hangarB: 'hangar' };
    for (const b of B.bldgs) {
      const [F0, colH] = styleF[b.style] || styleF.block, col = c(colH), h = b.h;
      const walls = [['n', b.x1, b.z0, b.x0, b.z0], ['e', b.x1, b.z1, b.x1, b.z0], ['s', b.x0, b.z1, b.x1, b.z1], ['w', b.x0, b.z0, b.x0, b.z1]];
      for (const [side, ax, az, bx2, bz] of walls) {
        // the walk-in buildings' ground floor is plain (their rooms are real); windows above
        const F = b.walk && b.style !== 'hangar' && b.style !== 'shed' ? (b.floors === 2 ? Object.assign(F0.slice(), { 8: 3.6 + CY, 10: 1 }) : plainB) : F0;
        if (b.walk && side === b.door) {
          const [a0, a1] = b.doorAt, vert = ax === bx2;
          const dTop = b.open ? h - 1.5 : CY + 2.4;
          if (vert) { const zA = Math.min(az, bz), zB = Math.max(az, bz), xx = ax, rev = az > bz; const seg = (s0, s1, y0, y1) => rev ? fac.wall(xx, s1, xx, s0, y0, y1, col, F) : fac.wall(xx, s0, xx, s1, y0, y1, col, F); seg(zA, a0, 0, h); seg(a1, zB, 0, h); seg(a0, a1, dTop, h); }
          else { const xA = Math.min(ax, bx2), xB = Math.max(ax, bx2), zz = az, rev = ax > bx2; const seg = (s0, s1, y0, y1) => rev ? fac.wall(s1, zz, s0, zz, y0, y1, col, F) : fac.wall(s0, zz, s1, zz, y0, y1, col, F); seg(xA, a0, 0, h); seg(a1, xB, 0, h); seg(a0, a1, dTop, h); }
        } else fac.wall(ax, az, bx2, bz, 0, h, col, F);
      }
      // roofs: flat with a parapet and gear, gabled tin on the barracks, arched on the hangars
      if (b.style === 'hangar') {
        // an arched roof spanning north to south, so the doors on the west side sit under its curved end
        const n = 14, cz = (b.z0 + b.z1) / 2, rw = (b.z1 - b.z0) / 2, rh = 5.5;
        for (let k = 0; k < n; k++) {
          const a0 = k / n * Math.PI, a1 = (k + 1) / n * Math.PI, am = (a0 + a1) / 2;
          const z0 = cz + Math.cos(a0) * rw, y0 = h + Math.sin(a0) * rh, z1 = cz + Math.cos(a1) * rw, y1 = h + Math.sin(a1) * rh;
          ext.quadOut([b.x0 - 0.3, y0, z0], [b.x0 - 0.3, y1, z1], [b.x1 + 0.3, y1, z1], [b.x1 + 0.3, y0, z0], c('#b8bcb8'), metal, [0, Math.sin(am), Math.cos(am)]);
          S.pb.quadOut([b.x0, y0 - 0.1, z0], [b.x0, y1 - 0.1, z1], [b.x1, y1 - 0.1, z1], [b.x1, y0 - 0.1, z0], c('#a8acb0'), metal, [0, -Math.sin(am), -Math.cos(am)]);
          for (const xx of [b.x0, b.x1]) {
            ext.quadOut([xx, y0, z0], [xx, y1, z1], [xx, h, cz], [xx, h, cz], c('#a8aca8'), metal, [xx === b.x0 ? -1 : 1, 0, 0]);
            const xi = xx + (xx === b.x0 ? 0.4 : -0.4);
            S.pb.quadOut([xi, y0 - 0.1, z0], [xi, y1 - 0.1, z1], [xi, h, cz], [xi, h, cz], c('#a8acb0'), metal, [xx === b.x0 ? 1 : -1, 0, 0]);
          }
        }
      } else if (b.style === 'barracks') {
        const zc = (b.z0 + b.z1) / 2, rh = 2.2;
        ext.quadOut([b.x0 - 0.5, h, b.z0 - 0.6], [b.x1 + 0.5, h, b.z0 - 0.6], [b.x1 + 0.5, h + rh, zc], [b.x0 - 0.5, h + rh, zc], c('#5a6a5a'), metal, [0, 0.7, -0.7]);
        ext.quadOut([b.x0 - 0.5, h, b.z1 + 0.6], [b.x1 + 0.5, h, b.z1 + 0.6], [b.x1 + 0.5, h + rh, zc], [b.x0 - 0.5, h + rh, zc], c('#5a6a5a'), metal, [0, 0.7, 0.7]);
        for (const xx of [b.x0, b.x1]) ext.quadOut([xx, h, b.z0], [xx, h, b.z1], [xx, h + rh, zc], [xx, h + rh, zc], col, RM.stucco, [xx === b.x0 ? -1 : 1, 0, 0]);
        // stairs and a landing at each end
        for (const xx of [b.x0 - 1.6, b.x1 + 0.2]) { ext.box(xx, xx + 1.4, CY + 3.4, CY + 3.6, b.z0 + 2, b.z0 + 6, c('#c8c4b8'), conc); for (let k = 0; k < 12; k++) ext.box(xx, xx + 1.4, CY + k * 0.29, CY + k * 0.29 + 0.06, b.z0 + 6 + k * 0.3, b.z0 + 6.3 + k * 0.3, c('#c8c4b8'), conc); ext.box(xx + (xx < b.x0 ? 0 : 1.36), xx + (xx < b.x0 ? 0.04 : 1.4), CY + 3.6, CY + 4.6, b.z0 + 2, b.z0 + 6, c('#6a6e72'), metal); }
      } else if (b.style !== 'shell') {
        ext.box(b.x0, b.x1, h - 0.05, h + 0.02, b.z0, b.z1, c('#8a8c8a'), [0.9, 0]);
        for (const [x0, x1, z0, z1] of [[b.x0, b.x1, b.z0, b.z0 + 0.25], [b.x0, b.x1, b.z1 - 0.25, b.z1], [b.x0, b.x0 + 0.25, b.z0, b.z1], [b.x1 - 0.25, b.x1, b.z0, b.z1]]) ext.box(x0, x1, h, h + 0.5, z0, z1, col.clone().multiplyScalar(0.92), conc);
        if (b.x1 - b.x0 > 14) { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; ext.box(cx - 1.8, cx + 1.8, h, h + 1.4, cz - 1.2, cz + 1.2, c('#b8bcc0'), metal); }
      }
      // a sign over the door
      const sk = signFor[b.id];
      if (sk && b.door) {
        const [a0, a1] = b.doorAt, m = (a0 + a1) / 2, w = 4.2, y0 = b.open ? h - 1.4 : CY + 2.65;
        if (b.door === 's') quadUV(sign, [m - w / 2, y0, b.z1 + 0.06], [m + w / 2, y0, b.z1 + 0.06], [m + w / 2, y0 + 0.55, b.z1 + 0.06], [m - w / 2, y0 + 0.55, b.z1 + 0.06], sk);
        if (b.door === 'n') quadUV(sign, [m + w / 2, y0, b.z0 - 0.06], [m - w / 2, y0, b.z0 - 0.06], [m - w / 2, y0 + 0.55, b.z0 - 0.06], [m + w / 2, y0 + 0.55, b.z0 - 0.06], sk);
        if (b.door === 'w') quadUV(sign, [b.x0 - 0.06, y0, m + w / 2], [b.x0 - 0.06, y0, m - w / 2], [b.x0 - 0.06, y0 + 0.55, m - w / 2], [b.x0 - 0.06, y0 + 0.55, m + w / 2], sk);
        if (b.door === 'e') quadUV(sign, [b.x1 + 0.06, y0, m - w / 2], [b.x1 + 0.06, y0, m + w / 2], [b.x1 + 0.06, y0 + 0.55, m + w / 2], [b.x1 + 0.06, y0 + 0.55, m - w / 2], sk);
      }
      // the training village: shells with empty window holes and no glass
      if (b.style === 'shell') { for (const [x, z] of [[(b.x0 + b.x1) / 2, b.z0 - 0.02], [(b.x0 + b.x1) / 2, b.z1 + 0.02]]) dark.box(x - 0.6, x + 0.6, CY + 1.0, CY + 2.1, z - 0.02, z + 0.02, c('#141414'), [0.9, 0]); }
    }
    // headquarters: a portico on columns, the flagpoles; the control tower's glass cab
    {
      const hq = B.bldgs.find(b => b.id === 'hq');
      ext.box(-166, -156, CY + 3.4, CY + 3.75, hq.z1, hq.z1 + 3.2, c('#e8e2d4'), RM.paint);
      for (const x of [-165.6, -156.4]) ext.cyl(x, hq.z1 + 2.9, 0.22, 0.22, CY, CY + 3.4, c('#ece6da'), conc, 14);
      ext.box(-167, -155, CY, CY + 0.2, hq.z1, hq.z1 + 3.4, c('#c8c4b8'), conc);
      this.flags = [];
      for (const [x, z] of [[-161, 552], [-106, 548]]) { ext.cyl(x, z, 0.08, 0.05, CY, 13, c('#d8d8d4'), metal, 10); ext.cyl(x, z, 0.11, 0.11, 13, 13.15, c('#c8a040'), metal, 10); ext.cyl(x, z, 0.4, 0.4, CY, CY + 0.35, c('#a8a496'), conc, 14); }
      const tw = B.bldgs.find(b => b.id === 'tower');
      ext.box(-324, -310, 15.5, 15.9, 550, 564, c('#d8d4cc'), conc);
      gl.box(-323.8, -310.2, 15.9, 19.4, 550.2, 563.8, c('#ffffff'), [0.05, 0]);
      for (const x of [-323.8, -317, -310.3]) for (const z of [550.2, 557, 563.7]) ext.box(x - 0.06, x + 0.06, 15.9, 19.4, z - 0.06, z + 0.06, c('#2a2c30'), metal);
      ext.box(-324.5, -309.5, 19.4, 19.9, 549.5, 564.5, c('#e8e6e0'), RM.paint);
      ext.box(-322, -312, CY + 6, 15.5, 552, 562, c('#d8d4cc'), conc);
      ext.cyl(-317, 557, 0.04, 0.04, 19.9, 24, c('#d8d8d4'), metal, 6);
      this.beacon = [-317, 24.2, 557];
      void tw;
    }
    // the water tower, the radio mast, fuel tanks, the bunkers, the range, the obstacle course
    {
      const W0 = B.waterTower, ty = CY + 24;
      for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) ext.cyl(W0.x + dx, W0.z + dz, 0.22, 0.18, CY, ty, c('#c8ccd0'), metal, 8);
      for (let y = CY + 4; y < ty; y += 5) { ext.box(W0.x - 2.3, W0.x + 2.3, y, y + 0.1, W0.z - 2.25, W0.z - 2.15, c('#b8bcc0'), metal); ext.box(W0.x - 2.3, W0.x + 2.3, y, y + 0.1, W0.z + 2.15, W0.z + 2.25, c('#b8bcc0'), metal); }
      ext.cyl(W0.x, W0.z, 4.6, 4.6, ty, ty + 5.5, c('#e8e8e4'), metal, 24); ext.cyl(W0.x, W0.z, 4.6, 0.4, ty + 5.5, ty + 7.2, c('#e8e8e4'), metal, 24);
      quadUV(sign, [W0.x + 3.2, ty + 1.6, W0.z - 3.4], [W0.x - 3.2, ty + 1.6, W0.z - 3.4], [W0.x - 3.2, ty + 4.4, W0.z - 3.4], [W0.x + 3.2, ty + 4.4, W0.z - 3.4], 'emblem');
      const Mx = B.mast.x, Mz = B.mast.z;
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; ext.cyl(Mx + Math.cos(a) * 1.0, Mz + Math.sin(a) * 1.0, 0.09, 0.05, CY, 40, c('#c84a3a'), metal, 5, false); }
      for (let y = CY + 3; y < 40; y += 3) for (let k = 0; k < 3; k++) { const a0 = k / 3 * TAU, a1 = (k + 1) / 3 * TAU, r = 1.0 * (1 - y / 46); const xa = Mx + Math.cos(a0) * r, za = Mz + Math.sin(a0) * r, xb = Mx + Math.cos(a1) * r, zb = Mz + Math.sin(a1) * r; ext.box(Math.min(xa, xb) - 0.03, Math.max(xa, xb) + 0.03, y, y + 0.06, Math.min(za, zb) - 0.03, Math.max(za, zb) + 0.03, (Math.floor(y / 6) % 2) ? c('#f2f2ee') : c('#c84a3a'), metal); }
      for (const [x, z] of [[-195, 470], [-205, 485]]) ext.cyl(x, z, 0.06, 0.06, CY, CY + 2.4, c('#9a9ea2'), metal, 6);
      this.mastTop = [Mx, 40.5, Mz];
      for (const [x, z, r, h] of [[-231, 548, 3.6, 7.5], [-221, 548, 3.6, 7.5], [-238, 742, 2.4, 4.5], [-230, 742, 2.4, 4.5]]) { ext.cyl(x, z, r, r, CY, CY + h, c('#d8d8d0'), metal, 24); ext.cyl(x, z, r, r * 0.3, CY + h, CY + h + 0.8, c('#c8c8c0'), metal, 24); for (let y = CY + 0.4; y < CY + h; y += 0.45) ext.box(x + r - 0.02, x + r + 0.05, y, y + 0.03, z - 0.25, z + 0.25, c('#8a8e92'), metal); }
      // fuel point pumps
      for (const z of [550, 558]) { ext.box(-227, -225.6, CY, CY + 1.6, z - 0.4, z + 0.4, c('#c8c4b8'), metal); ext.box(-227.1, -225.5, CY + 1.4, CY + 1.65, z - 0.5, z + 0.5, c('#2e4a32'), RM.paint); }
      // the bunkers: earth mounds (a half cylinder under grass), a concrete headwall and steel doors facing the road
      for (const bk of B.bunkers) {
        const n = 12;
        for (let k = 0; k < n; k++) {
          const a0 = k / n * Math.PI, a1 = (k + 1) / n * Math.PI, rw = bk.w / 2, rh = 5;
          G.grass.quadOut([bk.x + Math.cos(a0) * rw, CY + Math.sin(a0) * rh, bk.z - bk.d / 2], [bk.x + Math.cos(a1) * rw, CY + Math.sin(a1) * rh, bk.z - bk.d / 2], [bk.x + Math.cos(a1) * rw, CY + Math.sin(a1) * rh, bk.z + bk.d / 2], [bk.x + Math.cos(a0) * rw, CY + Math.sin(a0) * rh, bk.z + bk.d / 2], c('#d8e0c8'), [0.95, 0], [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0]);
        }
        ext.box(bk.x - 6.4, bk.x + 6.4, CY, CY + 5.4, bk.z + bk.d / 2 - 0.2, bk.z + bk.d / 2 + 0.6, c('#c8c4b8'), conc);
        ext.box(bk.x - 1.8, bk.x + 1.8, CY, CY + 3.0, bk.z + bk.d / 2 + 0.6, bk.z + bk.d / 2 + 0.66, c('#5a6250'), metal);
        ext.box(bk.x - 0.03, bk.x + 0.03, CY, CY + 3.0, bk.z + bk.d / 2 + 0.66, bk.z + bk.d / 2 + 0.69, c('#2a2c24'), metal);
      }
      // the rifle range: lane posts on the firing line, target frames, the berm, the tower, the red flag
      for (const ln2 of B.lanes) {
        ext.box(ln2.x - 4.9, ln2.x - 4.75, CY, CY + 1.0, 866, 868, c('#c8c4b8'), RM.wood);
        ext.box(ln2.x - 0.9, ln2.x + 0.9, CY + 0.6, CY + 1.9, 929.95, 930.05, c('#d8c8a0'), RM.wood);
        dark.box(ln2.x - 0.35, ln2.x + 0.35, CY + 0.9, CY + 1.7, 929.9, 929.95, c('#3a3a34'), [0.9, 0]);
        ext.box(ln2.x - 0.06, ln2.x + 0.06, CY, CY + 0.6, 929.9, 930.1, c('#8a8e92'), metal);
        // sandbags along the firing line
        for (let k = 0; k < 4; k++) ext.box(ln2.x - 1.2 + k * 0.6, ln2.x - 0.65 + k * 0.6, CY, CY + 0.45, 879.2, 879.8, c('#b8a888'), RM.fabric);
      }
      G.dirt.quadOut([-205, CY, 950], [-95, CY, 950], [-95, CY + 5.5, 957], [-205, CY + 5.5, 957], c('#b8a07c'), [0.95, 0], [0, 0.7, -0.7]);
      G.dirt.quad([-205, CY + 5.5, 957], [-95, CY + 5.5, 957], [-95, CY + 5.5, 964], [-205, CY + 5.5, 964], c('#b8a07c'), [0.95, 0]);
      ext.box(-150.5, -147.5, CY + 4, CY + 4.3, 862, 865, c('#8a7a5e'), RM.wood);
      for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) ext.cyl(-149 + dx, 863.5 + dz, 0.08, 0.08, CY, CY + 4, c('#7a6a50'), RM.wood, 6);
      ext.box(-150.6, -147.4, CY + 4.3, CY + 6.5, 861.9, 862.0, c('#8a7a5e'), RM.wood);
      ext.cyl(-153, 864, 0.04, 0.04, CY, CY + 6, c('#d8d8d4'), metal, 6);
      this.rangeFlag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9).translate(0.7, 0, 0), new THREE.MeshStandardMaterial({ color: 0xc8302a, side: THREE.DoubleSide, roughness: 0.8 }));
      this.rangeFlag.position.set(-153, CY + 5.5, 864); scene.add(this.rangeFlag);
      quadUV(sign, [-178, CY + 0.6, 863.9], [-184, CY + 0.6, 863.9], [-184, CY + 2.1, 863.9], [-178, CY + 2.1, 863.9], 'rangeUse');
      ext.cyl(-181, 864.2, 0.05, 0.05, CY, CY + 0.6, c('#9a9ea2'), metal, 6);
      // the obstacle course
      for (const o of B.obstacles) {
        if (o.k === 'wall') { ext.box(o.x0, o.x1, CY, CY + o.h, o.z0, o.z1, c('#8a7a5e'), RM.wood); for (let x = o.x0 + 1; x < o.x1; x += 3) ext.box(x, x + 0.1, CY, CY + o.h + 0.1, o.z0 - 0.1, o.z1 + 0.1, c('#6a5a40'), RM.wood); }
        if (o.k === 'logs') ext.box(o.x0, o.x1, CY + o.h - 0.3, CY + o.h, o.z0, o.z1, c('#8a6a48'), RM.wood);
        if (o.k === 'logs') for (let x = o.x0 + 1; x < o.x1; x += 4) ext.box(x, x + 0.12, CY, CY + o.h - 0.3, o.z0 + 0.1, o.z1 - 0.1, c('#6a5a40'), RM.wood);
        if (o.k === 'net') { for (let x = o.x0; x <= o.x1; x += 3) for (const z of [o.z0, o.z1]) ext.cyl(x, z, 0.06, 0.06, CY, CY + 0.7, c('#6a5a40'), RM.wood, 6); for (let z = o.z0; z <= o.z1; z += 0.4) dark.box(o.x0, o.x1, CY + 0.6, CY + 0.62, z, z + 0.02, c('#3a3c30'), [0.9, 0]); for (let x = o.x0; x <= o.x1; x += 0.4) dark.box(x, x + 0.02, CY + 0.6, CY + 0.62, o.z0, o.z1, c('#3a3c30'), [0.9, 0]); }
        if (o.k === 'tires') for (let x = o.x0 + 1; x < o.x1; x += 1.3) for (let z = o.z0 + 0.6; z < o.z1; z += 1.3) { ext.cyl(x + ((z * 3) % 1.3 > 0.65 ? 0.5 : 0), z, 0.42, 0.42, CY, CY + 0.25, c('#1a1a1a'), [0.9, 0], 12, false); }
        if (o.k === 'ropes') { for (const x of [o.x0, o.x1]) ext.box(x - 0.15, x + 0.15, CY, CY + o.h, o.z0, o.z1, c('#7a6a50'), RM.wood); ext.box(o.x0, o.x1, CY + o.h - 0.3, CY + o.h, o.z0, o.z1, c('#7a6a50'), RM.wood); for (let x = o.x0 + 1.5; x < o.x1 - 1; x += 1.5) ext.cyl(x, (o.z0 + o.z1) / 2, 0.025, 0.025, CY + 0.3, CY + o.h - 0.3, c('#c8b080'), RM.fabric, 5); }
        if (o.k === 'beam') { ext.box(o.x0 + 0.85, o.x1 - 0.85, CY + o.h - 0.15, CY + o.h, o.z0, o.z1, c('#8a6a48'), RM.wood); for (const z of [o.z0 + 0.5, o.z1 - 0.5]) ext.box(o.x0 + 0.8, o.x1 - 0.8, CY, CY + o.h - 0.15, z - 0.1, z + 0.1, c('#6a5a40'), RM.wood); }
      }
      // the parade ground's reviewing stand
      ext.box(-180, -150, CY, CY + 0.9, 642.5, 646, c('#c8c4b8'), conc);
      for (let k = 0; k < 3; k++) ext.box(-179, -151, CY + 0.9 + k * 0.4, CY + 1.3 + k * 0.4, 643 + k * 0.9, 646, c('#a8a49a'), conc);
      for (const x of [-180, -165, -150]) ext.cyl(x, 645.6, 0.1, 0.1, CY, CY + 4.2, c('#d8d8d4'), metal, 8);
      ext.box(-181, -149, CY + 4.2, CY + 4.4, 642, 647, c('#2e4a32'), RM.paint);
      // light poles along the avenue and in the motor pool
      for (let x = -300; x < -90; x += 30) for (const z of [551.5, 568.5]) { ext.cyl(x, z, 0.09, 0.07, CY, CY + 8, c('#8a8e92'), metal, 8); ext.box(x - 0.4, x + 0.4, CY + 7.9, CY + 8.1, z - 0.2, z + 0.2, c('#3a3c40'), metal); glow.box(x - 0.34, x + 0.34, CY + 7.88, CY + 7.9, z - 0.15, z + 0.15, c('#fff2d8').multiplyScalar(2), [1, 0], true); }
      // runway edge lights
      for (let z = B.runway.z0 + 5; z < B.runway.z1; z += 30) for (const x of [B.runway.x0 - 1, B.runway.x1 + 1]) { ext.cyl(x, z, 0.08, 0.08, CY, CY + 0.35, c('#c8c8c4'), metal, 6); glow.box(x - 0.09, x + 0.09, CY + 0.35, CY + 0.47, z - 0.09, z + 0.09, c('#fff8e0').multiplyScalar(2.4), [1, 0], true); }
      for (const z of [B.runway.z0 - 1, B.runway.z1 + 1]) for (let x = B.runway.x0 + 1; x < B.runway.x1; x += 3) glow.box(x - 0.1, x + 0.1, CY + 0.2, CY + 0.32, z - 0.1, z + 0.1, z < 500 ? c('#ff3a2a').multiplyScalar(2.4) : c('#4aff6a').multiplyScalar(2.4), [1, 0], true);
      // a windsock by the runway
      ext.cyl(-348, 612, 0.05, 0.05, CY, CY + 6, c('#d8d8d4'), metal, 6);
      this.sock = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.4, 12, 1, true).rotateZ(Math.PI / 2).translate(1.2, 0, 0), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.8, side: THREE.DoubleSide }));
      this.sock.position.set(-348, CY + 5.9, 612); scene.add(this.sock);
      // sandbagged positions by the gate and camo nets over the trucks
      for (const [x, z] of [[-98, 549], [-98, 571]]) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI; ext.box(x + Math.cos(a) * 1.8 - 0.35, x + Math.cos(a) * 1.8 + 0.35, CY, CY + 0.9, z + Math.sin(a) * (z < 560 ? -1.8 : 1.8) - 0.3, z + Math.sin(a) * (z < 560 ? -1.8 : 1.8) + 0.3, c('#b8a888'), RM.fabric); }
      for (const [x0, x1, z0, z1] of [[-322, -296, 714, 730]]) { for (let k = 0; k < 4; k++) ext.cyl(x0 + (x1 - x0) * (k % 2), z0 + (z1 - z0) * Math.floor(k / 2), 0.06, 0.06, CY, CY + 4.2, c('#5a5a3c'), RM.wood, 6); canvasB.quad([x0, CY + 4.2, z0], [x0, CY + 4.2, z1], [x1, CY + 4.2, z1], [x1, CY + 4.2, z0], c('#5a6040'), RM.fabric); }
    }
    // ---------- inside the walk-in buildings ----------
    {
      const CYi = 3.4;   // ceiling height above the floor
      for (const b of B.bldgs) {
        if (!b.walk) continue;
        const open = b.open, t = open ? 0.4 : 0.3, x0 = b.x0 + t, x1 = b.x1 - t, z0 = b.z0 + t, z1 = b.z1 - t, F = CY + 0.012;
        const ceilY = open ? b.h - 0.3 : b.floors === 2 ? CY + CYi : b.h - 0.5;
        b.ceilY = ceilY;
        const floorB = b.id === 'gym' ? S.rubber : open || b.id === 'armory' ? S.concF : S.vct;
        floorB.quad([x0, F, z0], [x0, F, z1], [x1, F, z1], [x1, F, z0], c('#ffffff'), [0.7, 0], [x0, -z0], [x0, -z1], [x1, -z1], [x1, -z0]);
        if (!open) S.ceil.quad([x0, ceilY, z0], [x1, ceilY, z0], [x1, ceilY, z1], [x0, ceilY, z1], c('#ffffff'), [0.95, 0], [x0, z0], [x1, z0], [x1, z1], [x0, z1]);
        const wc = c(open ? '#b8bcc0' : b.id === 'barracks0' ? '#e8e4d0' : '#e2e2da');
        const dTop = open ? b.h - 1.5 : CY + 2.4;
        // the inside faces of the walls, with the doorway left open
        const face = (side, A, Bq, out) => {
          // A, Bq: functions mapping (s, y) to a point along this wall; s runs over [sa, sb]
          const [sa, sb] = side === 'n' || side === 's' ? [x0, x1] : [z0, z1];
          const pieces = side === b.door ? [[sa, b.doorAt[0], F, ceilY], [b.doorAt[1], sb, F, ceilY], [b.doorAt[0], b.doorAt[1], dTop, ceilY]] : [[sa, sb, F, ceilY]];
          for (const [p0, p1, y0, y1] of pieces) if (p1 - p0 > 0.01 && y1 - y0 > 0.01) S.pb.quadOut(A(p0, y0), A(p1, y0), A(p1, y1), A(p0, y1), wc, [0.85, 0], out);
          void Bq;
        };
        face('n', (s0, y) => [s0, y, z0], null, [0, 0, 1]); face('s', (s0, y) => [s0, y, z1], null, [0, 0, -1]);
        face('w', (s0, y) => [x0, y, s0], null, [1, 0, 0]); face('e', (s0, y) => [x1, y, s0], null, [-1, 0, 0]);
        // lights: panels in the rooms, big high-bay lamps in the halls
        if (open) { for (let x = x0 + 5; x < x1 - 2; x += 9) for (let z = z0 + 5; z < z1 - 2; z += 9) { S.pb.cyl(x, z, 0.03, 0.03, ceilY - 2, ceilY, c('#2a2c30'), metal, 4, false); S.pb.cyl(x, z, 0.5, 0.25, ceilY - 2.5, ceilY - 2, c('#4a4e54'), metal, 12, false); S.gl.cyl(x, z, 0.42, 0.42, ceilY - 2.52, ceilY - 2.5, c('#fff8ec').multiplyScalar(2.4), [1, 0], 12); } }
        else for (let x = x0 + 1.6; x < x1 - 0.6; x += 3.2) for (let z = z0 + 1.6; z < z1 - 0.6; z += 3.2) S.gl.box(x - 0.3, x + 0.3, ceilY - 0.02, ceilY - 0.005, z - 0.6, z + 0.6, c('#fff8ec').multiplyScalar(2.1), [1, 0], true);
        // the door: a steel frame; the leaves stand open
        if (!open) {
          const [a0, a1] = b.doorAt, dk = c('#4a5058');
          if (b.door === 's' || b.door === 'n') { const zz = b.door === 's' ? b.z1 : b.z0; for (const x of [a0, a1]) S.pb.box(x - 0.06, x + 0.06, F, CY + 2.4, zz - 0.35, zz + 0.05, dk, metal); S.pb.box(a0, a1, CY + 2.4, CY + 2.5, zz - 0.35, zz + 0.05, dk, metal); }
          else { const xx = b.door === 'w' ? b.x0 : b.x1; for (const z of [a0, a1]) S.pb.box(xx - 0.05, xx + 0.35, F, CY + 2.4, z - 0.06, z + 0.06, dk, metal); S.pb.box(xx - 0.05, xx + 0.35, CY + 2.4, CY + 2.5, a0, a1, dk, metal); }
        }
        // an emblem on the back wall
        const em = (x, y, z, f, s2 = 1.2) => { const [u0, v0, u1, v1] = baseUV('emblem'); const hw = s2 / 2; if (f === '+z') S.art.quad([x - hw, y - hw, z], [x + hw, y - hw, z], [x + hw, y + hw, z], [x - hw, y + hw, z], c('#ffffff'), [0.6, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]); else if (f === '-z') S.art.quad([x + hw, y - hw, z], [x - hw, y - hw, z], [x - hw, y + hw, z], [x + hw, y + hw, z], c('#ffffff'), [0.6, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]); else if (f === '+x') S.art.quad([x, y - hw, z + hw], [x, y - hw, z - hw], [x, y + hw, z - hw], [x, y + hw, z + hw], c('#ffffff'), [0.6, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]); else S.art.quad([x, y - hw, z - hw], [x, y - hw, z + hw], [x, y + hw, z + hw], [x, y + hw, z - hw], c('#ffffff'), [0.6, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]); };
        if (b.id === 'vcc') em((x0 + x1) / 2, CY + 2.4, z0 + 0.02, '+z', 1.3);
        if (b.id === 'hq') em(-163, CY + 2.4, z0 + 0.02, '+z', 1.4);
        if (b.id === 'dfac') em(x1 - 0.02, CY + 2.6, (z0 + z1) / 2, '-x', 1.3);
        if (b.id === 'gym') em((x0 + x1) / 2, CY + 5, z1 - 0.02, '-z', 2.4);
        if (b.id === 'motor' || b.id.startsWith('hangar')) em(x0 + 0.02, b.h * 0.55, (z0 + z1) / 2, '+x', 4);
        // hangar floors get yellow safety lines; the halls have tool chests and a workbench
        if (open) { ln(G.yellow, x0 + 2, x0 + 2.15, z0 + 2, z1 - 2, yl); ln(G.yellow, x1 - 2.15, x1 - 2, z0 + 2, z1 - 2, yl); for (let z = z0 + 6; z < z1 - 4; z += 12) { S.pb.box(x1 - 1.2, x1 - 0.2, F, F + 1.1, z, z + 1.8, c('#c83a2a'), metal); S.pb.box(x1 - 1.6, x1 - 0.2, F, F + 0.95, z + 2.2, z + 5, c('#5a6068'), metal); } }
      }
      // furniture from the layout
      const F = CY + 0.012, wood = RM.wood, fab = RM.fabric, plast = RM.plastic;
      for (const f of B.furn) {
        const { x0, x1, z0, z1, h } = f, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        if (f.kind === 'counter' || f.kind === 'serve' || f.kind === 'till') { S.pb.box(x0, x1, F, F + h - 0.05, z0, z1, c(f.kind === 'serve' ? '#b8bcc0' : '#4a5a4a'), f.kind === 'serve' ? metal : [0.5, 0]); S.pb.box(x0 - 0.03, x1 + 0.03, F + h - 0.05, F + h, z0 - 0.04, z1 + 0.04, c(f.kind === 'serve' ? '#d8dcde' : '#c8c4b8'), [0.3, 0.2]); if (f.kind === 'serve') { for (let z = z0 + 0.6; z < z1 - 0.5; z += 1.2) S.pb.box(x0 + 0.1, x1 - 0.6, F + h, F + h + 0.08, z, z + 0.9, c('#c8ccd0'), metal); S.gs = S.gs || new PBRBuilder(); S.gs.quad([x0, F + h + 0.35, z0], [x0, F + h + 0.35, z1], [x0 + 0.5, F + h + 0.5, z1], [x0 + 0.5, F + h + 0.5, z0], c('#ffffff'), [0.05, 0]); } continue; }
        if (f.kind === 'opsTable') { S.pb.box(x0, x1, F, F + h, z0, z1, c('#3a3c40'), [0.5, 0.2]); S.art.quad([x0 + 0.2, F + h + 0.005, z1 - 0.2], [x1 - 0.2, F + h + 0.005, z1 - 0.2], [x1 - 0.2, F + h + 0.005, z0 + 0.2], [x0 + 0.2, F + h + 0.005, z0 + 0.2], c('#9ac0a0'), [0.6, 0]); for (let x = x0; x < x1; x += 2) FK.chair(S.pb, x + 1, z1 + 0.6, Math.PI, '#2a2c30'); continue; }
        if (f.kind === 'desk' && f.big) { S.pb.box(x0, x1, F + 0.72, F + 0.77, z0, z1, c('#4a3426'), wood); S.pb.box(x0 + 0.05, x1 - 0.05, F, F + 0.72, z0 + 0.05, z0 + 0.12, c('#3a2a20'), wood); for (const x of [x0 + 0.05, x1 - 0.55]) S.pb.box(x, x + 0.5, F, F + 0.72, z0 + 0.05, z1 - 0.05, c('#3a2a20'), wood); FK.chair(S.pb, cx, z1 + 0.6, Math.PI, '#141210'); S.pb.box(cx - 0.25, cx + 0.25, F + 0.77, F + 1.05, cz - 0.04, cz + 0.04, c('#141518'), plast); continue; }
        if (f.kind === 'desk') { FK.table(S.pb, cx, cz, x1 - x0, z1 - z0, '#c8c4b8', '#5a5c60'); FK.chair(S.pb, cx, z1 + 0.6, Math.PI, '#2a2c30'); S.pb.box(cx - 0.3, cx + 0.3, F + 0.76, F + 1.1, cz - 0.05, cz + 0.05, c('#141518'), plast); continue; }
        if (f.kind === 'bunk') {
          // a steel bunk bed: two mattresses with green blankets, a ladder
          for (const [x, z] of [[x0, z0], [x1 - 0.05, z0], [x0, z1 - 0.05], [x1 - 0.05, z1 - 0.05]]) S.pb.box(x, x + 0.05, F, F + h, z, z + 0.05, c('#5a6250'), metal);
          for (const y of [F + 0.35, F + 1.25]) { S.pb.box(x0, x1, y, y + 0.05, z0, z1, c('#5a6250'), metal); S.pb.box(x0 + 0.05, x1 - 0.05, y + 0.05, y + 0.2, z0 + 0.05, z1 - 0.05, c('#e8e4d8'), fab); S.pb.box(x0 + 0.5, x1 - 0.06, y + 0.2, y + 0.24, z0 + 0.04, z1 - 0.04, c('#4a5a3a'), fab); S.pb.box(x0 + 0.08, x0 + 0.45, y + 0.2, y + 0.3, z0 + 0.15, z1 - 0.15, c('#f2f0ea'), fab); }
          continue;
        }
        if (f.kind === 'wlocker') { S.pb.box(x0, x1, F, F + h, z0, z1, c('#5a6a5a'), metal); S.pb.box(cx - 0.005, cx + 0.005, F + 0.1, F + h - 0.1, z0 - 0.002, z1 + 0.002, c('#3a4a3a'), metal); continue; }
        if (f.kind === 'messTable') { FK.table(S.pb, cx, cz, x1 - x0, z1 - z0, '#d8d8d0', '#5a5c60', false, 0.76); for (let x = x0 + 0.4; x < x1; x += 0.9) { FK.stool(S.pb, x, z0 - 0.45, 0, '#2e4a32', 0.46); FK.stool(S.pb, x, z1 + 0.45, 0, '#2e4a32', 0.46); } continue; }
        if (f.kind === 'shelf') { FK.shelves(S.pb, x0, x1, z0, z1, h, mulberry32(Math.floor(z0 * 7)), 'mixed'); continue; }
        if (f.kind === 'cage') { S.pb.box(x0, x1, F, F + 1.0, z0, z1, c('#4a4e54'), metal); for (let x = x0; x < x1; x += 0.15) S.pb.box(x, x + 0.02, F + 1.0, F + 3.4, z0, z1, c('#3a3e44'), metal); S.pb.box(x0, x1, F + 3.35, F + 3.4, z0, z1, c('#3a3e44'), metal); continue; }
        if (f.kind === 'rack') { S.pb.box(x0, x1, F, F + 0.2, z0, z1, c('#3a3c40'), metal); const alongX = x1 - x0 > z1 - z0; const n = Math.floor((alongX ? x1 - x0 : z1 - z0) / 0.16); for (let k = 0; k < n; k++) { const a = (alongX ? x0 : z0) + 0.1 + k * 0.16; if (alongX) S.pb.box(a - 0.02, a + 0.02, F + 0.2, F + 1.25, cz - 0.02, cz + 0.02, c('#141516'), metal); else S.pb.box(cx - 0.02, cx + 0.02, F + 0.2, F + 1.25, a - 0.02, a + 0.02, c('#141516'), metal); } continue; }
        if (f.kind === 'weightBench') { S.pb.box(x0 + 0.3, x1 - 0.3, F, F + 0.42, z0, z1, c('#2a2a2c'), metal); S.pb.box(x0 + 0.2, x1 - 0.2, F + 0.42, F + 0.52, z0, z1, c('#1a1a1c'), fab); continue; }
      }
      // the gym's punching bags
      for (const x of [-98, -90, -82]) { S.pb.cyl(x, 622, 0.02, 0.02, CY + 2.2, CY + 8.6, c('#2a2c30'), metal, 4, false); S.pb.cyl(x, 622, 0.3, 0.3, CY + 1.0, CY + 2.2, c('#3a2a20'), fab, 12); }
      // inside walls: plaster to the ceiling, steel frames round the doorways
      for (const w of B.iwalls) {
        if (w.frame) {
          const dk = c('#4a5058'), t = 0.07;
          if (w.alongX) { for (const x of [w.x0, w.x1]) S.pb.box(x - t, x + t, F, CY + 2.3, w.z0 - 0.04, w.z1 + 0.04, dk, metal); S.pb.box(w.x0 - t, w.x1 + t, CY + 2.22, CY + 2.3, w.z0 - 0.04, w.z1 + 0.04, dk, metal); }
          else { for (const z of [w.z0, w.z1]) S.pb.box(w.x0 - 0.04, w.x1 + 0.04, F, CY + 2.3, z - t, z + t, dk, metal); S.pb.box(w.x0 - 0.04, w.x1 + 0.04, CY + 2.22, CY + 2.3, w.z0 - t, w.z1 + t, dk, metal); }
          continue;
        }
        S.pb.box(w.x0, w.x1, Math.max(F, w.y0), w.y1, w.z0, w.z1, c('#e2e2da'), [0.85, 0]);
        if (w.y0 <= CY + 0.1) S.pb.box(w.x0 - 0.012, w.x1 + 0.012, F, F + 0.1, w.z0 - 0.012, w.z1 + 0.012, c('#3a3c38'), [0.6, 0]);
      }
      // pictures and screens on the walls: [cell, centre, width, height, facing]
      const wallQ = (pb, cell, x, y, z, w, h, f, col = c('#ffffff')) => {
        const [u0, v0, u1, v1] = baseUV(cell), hw = w / 2, hh = h / 2;
        const L = f === '+z' ? [x - hw, z, x + hw, z] : f === '-z' ? [x + hw, z, x - hw, z] : f === '+x' ? [x, z + hw, x, z - hw] : [x, z - hw, x, z + hw];
        pb.quad([L[0], y - hh, L[1]], [L[2], y - hh, L[3]], [L[2], y + hh, L[3]], [L[0], y + hh, L[1]], col, [0.6, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
      };
      const frameQ = (x, y, z, w, h, f, d = 0.04) => { const hw = w / 2 + 0.04, hh = h / 2 + 0.04; if (f === '+z' || f === '-z') S.pb.box(x - hw, x + hw, y - hh, y + hh, f === '+z' ? z - d : z, f === '+z' ? z : z + d, c('#121314'), [0.4, 0.2]); else S.pb.box(f === '+x' ? x - d : x, f === '+x' ? x : x + d, y - hh, y + hh, z - hw, z + hw, c('#121314'), [0.4, 0.2]); };
      const nudge = (f, x, z, k = 0.006) => f === '+z' ? [x, z + k] : f === '-z' ? [x, z - k] : f === '+x' ? [x + k, z] : [x - k, z];
      for (const d of B.decor) {
        const k = d.kind;
        if (k === 'chairRow') { for (let i = 0; i < d.n; i++) FK.chair(S.pb, d.x0 + i * d.step, d.z, d.h, '#2e4a32'); S.pb.box(d.x0 - 0.3, d.x0 + (d.n - 1) * d.step + 0.3, F + 0.4, F + 0.44, d.z - 0.05, d.z + 0.05, c('#1a1a1a'), metal); continue; }
        if (k === 'chair') { FK.chair(S.pb, d.x, d.z, d.h, '#1e2420'); continue; }
        if (k === 'plant') { FK.plant(S.pb, d.x, d.z, 1); continue; }
        if (k === 'tv' || k === 'poster' || k === 'wallSign' || k === 'doorSign') {
          const w = d.w || 0.9, h = d.h || 0.18, y = d.y || CY + 2.45, [x, z] = nudge(d.f, d.x, d.z, k === 'tv' ? 0.05 : 0.006);
          if (k === 'tv') { frameQ(d.x, y, d.z, w, h, d.f, 0.05); wallQ(S.scr, d.cell || 'tv', x, y, z, w, h, d.f); }
          else wallQ(S.art, k === 'doorSign' ? d.cell : d.cell, x, y, z, w, h, d.f);
          continue;
        }
        if (k === 'opsWall') {
          const n = 3, gap = 0.12, w = (d.x1 - d.x0 - gap * (n - 1)) / n, h = d.y1 - d.y0;
          ['feed', 'opsMap', 'status'].forEach((cell, i) => { const x = d.x0 + w / 2 + i * (w + gap), y = (d.y0 + d.y1) / 2; frameQ(x, y, d.z, w, h, '+z', 0.06); wallQ(S.scr, cell, x, y, d.z + 0.008, w, h, '+z'); });
          continue;
        }
        if (k === 'photos') { for (let i = 0; i < 4; i++) { const z = lerp(d.z0, d.z1, (i + 0.5) / 4); frameQ(d.x0, d.y, z, 0.6, 0.6, d.f, 0.03); wallQ(S.art, 'photo', d.x0 + 0.006, d.y, z, 0.6, 0.6, d.f); } continue; }
        if (k === 'flagStand') {
          S.pb.cyl(d.x, d.z, 0.025, 0.025, F, F + 2.4, c('#c8b070'), metal, 8); S.pb.cyl(d.x, d.z, 0.06, 0.04, F + 2.4, F + 2.5, c('#c8b070'), metal, 8); S.pb.cyl(d.x, d.z, 0.22, 0.2, F, F + 0.06, c('#2a2a2c'), metal, 12);
          // the flag hangs in folds down the pole
          for (let i = 0; i < 5; i++) { const a = i / 5 * 0.9; S.pb.box(d.x + 0.03 + i * 0.12, d.x + 0.15 + i * 0.12, F + 1.35 + a * 0.05, F + 2.35, d.z - 0.03 - Math.sin(i * 1.7) * 0.04, d.z + 0.03 - Math.sin(i * 1.7) * 0.04, c(i % 2 ? '#2e4a32' : '#3a5a3e'), fab); }
          continue;
        }
        if (k === 'medCab') { S.pb.box(d.x - 0.5, d.x + 0.5, F, F + 0.9, d.z - 0.25, d.z + 0.25, c('#e8e8e4'), plast); S.pb.box(d.x - 0.5, d.x + 0.5, F + 1.5, F + 2.2, d.z - 0.15, d.z + 0.15, c('#e8e8e4'), plast); S.pb.box(d.x - 0.05, d.x + 0.05, F + 1.7, F + 2.0, d.z + 0.15, d.z + 0.16, c('#c8302a'), plast); S.pb.box(d.x - 0.15, d.x + 0.15, F + 1.8, F + 1.9, d.z + 0.15, d.z + 0.16, c('#c8302a'), plast); continue; }
        if (k === 'hoseReel') { S.pb.box(d.x - 0.2, d.x + 0.2, F, F + 1.6, d.z - 0.5, d.z + 0.5, c('#b8241c'), metal); for (let i = 0; i < 6; i++) S.pb.cyl(d.x - 0.25, d.z, 0.45 - i * 0.04, 0.45 - i * 0.04, F + 0.8 + i * 0.001, F + 0.84, c(i % 2 ? '#d8d0b0' : '#c8c0a0'), fab, 12); continue; }
        if (k === 'cooler') { S.pb.box(d.x - 0.17, d.x + 0.17, F, F + 1.0, d.z - 0.17, d.z + 0.17, c('#e8e8e4'), plast); S.pb.cyl(d.x, d.z, 0.14, 0.14, F + 1.0, F + 1.45, c('#9ac8e8'), [0.2, 0], 12); continue; }
        if (k === 'leaflets') { S.pb.box(d.x - 0.3, d.x + 0.3, F, F + 1.3, d.z - 0.12, d.z + 0.12, c('#5a5c60'), metal); for (let i = 0; i < 4; i++) S.pb.box(d.x - 0.27, d.x + 0.27, F + 0.4 + i * 0.25, F + 0.6 + i * 0.25, d.z + 0.1, d.z + 0.14, c(['#2e4a32', '#d8c08a', '#c86a3a', '#f2efe6'][i]), plast); continue; }
      }
      for (const f of B.furn) {
        const { x0, x1, z0, z1, h } = f, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        if (f.kind === 'bookcase') { FK.shelves(S.pb, x0, x1, z0, z1, h, mulberry32(Math.floor(z0 * 13)), 'books', true); continue; }
        if (f.kind === 'files') { const alongZ = z1 - z0 > x1 - x0, n = Math.max(1, Math.floor((alongZ ? z1 - z0 : x1 - x0) / 0.5)); for (let i = 0; i < n; i++) { const a = (alongZ ? z0 : x0) + i * 0.5; if (alongZ) S.pb.box(x0, x1, F, F + h, a + 0.01, a + 0.49, c('#8a8e86'), metal); else S.pb.box(a + 0.01, a + 0.49, F, F + h, z0, z1, c('#8a8e86'), metal); for (let dr = 0; dr < 3; dr++) { const y = F + 0.15 + dr * 0.4; if (alongZ) S.pb.box(x0 - 0.01, x1 + 0.01, y, y + 0.03, a + 0.18, a + 0.32, c('#3a3c40'), metal); else S.pb.box(a + 0.18, a + 0.32, y, y + 0.03, z0 - 0.01, z1 + 0.01, c('#3a3c40'), metal); } } continue; }
        if (f.kind === 'console') { const s = f.face === '-x' ? -1 : 1; S.pb.box(x0, x1, F, F + h, z0, z1, c('#3a3c40'), metal); for (const dz of [-0.6, 0.6]) { S.pb.box(cx + s * 0.1 - 0.03, cx + s * 0.1 + 0.03, F + h, F + h + 0.45, cz + dz - 0.3, cz + dz + 0.3, c('#141518'), plast); wallQ(S.scr, dz < 0 ? 'status' : 'feed', cx + s * 0.1 + s * -0.035, F + h + 0.24, cz + dz, 0.56, 0.3, s < 0 ? '+x' : '-x'); } FK.chair(S.pb, cx - s * 0.95, cz, s < 0 ? -Math.PI / 2 : Math.PI / 2, '#2a2c30'); continue; }
        if (f.kind === 'examTable') { S.pb.box(x0, x1, F, F + 0.62, z0 + 0.1, z1 - 0.1, c('#c8ccd0'), metal); S.pb.box(x0 - 0.02, x1 + 0.02, F + 0.62, F + h, z0, z1, c('#2a4a5a'), fab); S.pb.box(x0 + 0.02, x1 - 0.02, F + h, F + h + 0.01, z0 + 0.05, z1 - 0.05, c('#f4f4f0'), fab); continue; }
        if (f.kind === 'bed') { S.pb.box(x0, x1, F + 0.25, F + 0.5, z0, z1, c('#c8ccd0'), metal); for (const [a, b2] of [[x0, z0], [x0, z1 - 0.06], [x1 - 0.06, z0], [x1 - 0.06, z1 - 0.06]]) S.pb.box(a, a + 0.06, F, F + 0.25, b2, b2 + 0.06, c('#8a8e92'), metal); S.pb.box(x0 + 0.03, x1 - 0.03, F + 0.5, F + h, z0 + 0.03, z1 - 0.03, c('#f2f2ee'), fab); S.pb.box(x0 + 0.05, x0 + 0.45, F + h, F + h + 0.12, z0 + 0.1, z1 - 0.1, c('#ffffff'), fab); S.pb.box(x0 + 0.6, x1 - 0.05, F + h, F + h + 0.04, z0 + 0.02, z1 - 0.02, c('#7a9ac0'), fab); S.pb.box(x0 - 0.04, x0, F + 0.3, F + 1.0, z0, z1, c('#c8ccd0'), metal); continue; }
        if (f.kind === 'confTable') { S.pb.box(x0, x1, F + h - 0.05, F + h, z0, z1, c('#5a4030'), wood); for (const x of [x0 + 0.6, x1 - 0.6]) S.pb.box(x - 0.08, x + 0.08, F, F + h - 0.05, cz - 0.6, cz + 0.6, c('#3a2a20'), wood); continue; }
      }
    }
    // ---------- meshes ----------
    const add = (pb, mat, shadow = true, order = 0) => { if (!pb || !pb.p.length) return null; const m = new THREE.Mesh(pb.build(), mat); m.castShadow = shadow; m.receiveShadow = true; m.renderOrder = order; scene.add(m); return m; };
    const po = (k, map, f, extra = {}) => pbrMaterial(Object.assign({ key: 'base' + k, map, lampLit: true, mat: Object.assign({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f }, extra) }));
    const tGrass = Tex.grass_c.clone(); tGrass.needsUpdate = true;
    add(G.grass, po('Grass', tGrass, 0), false);
    add(G.dirt, po('Dirt', Tex.gravel_c, -1), false);
    add(G.asph, po('Asph', Tex.asphalt_c, -2), false);
    add(G.conc, po('Conc', Tex.concrete_c, -3), false);
    add(G.lines, po('Lines', null, -5), false); add(G.yellow, po('Yellow', null, -5), false);
    const extMat = pbrMaterial({ key: 'baseExt', lampLit: true });
    add(ext, extMat); add(dark, extMat, false); add(canvasB, extMat);
    add(chain, pbrMaterial({ key: 'baseChain', map: makeChainTexture(), mat: { alphaTest: 0.4, side: THREE.DoubleSide } }), false);
    const fm = new THREE.Mesh(fac.build(), Facade.mat); fm.castShadow = fm.receiveShadow = true; scene.add(fm);
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    add(glow, this.glowMat, false);
    add(gl, M.glass, false, 2);
    this.signMat = new THREE.MeshStandardMaterial({ map: atlas, alphaTest: 0.35, roughness: 0.55, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    add(sign, this.signMat, false);
    // the floors sit just over the post's grass: pulled forward in depth so the grass never shows through
    const off = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
    const vctMap = PoliceHQ.mats ? PoliceHQ.mats.vct.map : M.plain.map;
    add(S.pb, M.solid); add(S.vct, Interiors.mk('baseVctO', vctMap, off), false); add(S.concF, Interiors.mk('baseConcO', M.conc.map, off), false); add(S.rubber, Interiors.mk('baseRubO', M.rubber.map, off), false);
    // the ceilings also keep the sun out (both sides cast into the shadow map)
    const ceilMat = PoliceHQ.mats ? PoliceHQ.mats.ceil : M.plain; ceilMat.shadowSide = THREE.DoubleSide;
    add(S.ceil, ceilMat, true); add(S.gl, M.glow, false);
    add(S.art, Interiors.mk('baseArt', atlas), false);
    add(S.scr, new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true, toneMapped: false }), false);
    if (S.gs) add(S.gs, M.glass, false, 2);
    // the flags: the post's green one at headquarters and at the gate
    this.flagMeshes = [];
    for (const [x, z] of [[-161, 552], [-106, 548]]) {
      const fg = new THREE.PlaneGeometry(2.4, 1.2, 12, 4); fg.translate(1.2, 0, 0);
      const [u0, v0, u1, v1] = baseUV('flag'), uv = fg.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(u0, u1, uv.getX(i)), lerp(v0, v1, uv.getY(i)));
      const fm2 = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: atlas, side: THREE.DoubleSide, roughness: 0.85 }));
      fm2.position.set(x, 12.3, z); fm2.castShadow = true; scene.add(fm2);
      this.flagMeshes.push({ m: fm2, base: fg.attributes.position.array.slice(), ph: x });
    }
    this.beaconMat = new THREE.MeshBasicMaterial({ color: 0x400000 });
    for (const p of [this.beacon, this.mastTop]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), this.beaconMat); m.position.set(p[0], p[1], p[2]); scene.add(m); }
    this.ready = true;
  },
  update(dt, want) {
    if (!this.ready) return;
    this.t += dt;
    const n = Time.night || 0;
    this.glowMat.color.setScalar(0.25 + 1.0 * smooth01((n - 0.15) / 0.5));
    const blink = (this.t % 1.6) < 0.5;
    this.beaconMat.color.setRGB(blink ? 2.2 : 0.3, 0.03, 0.03);
    // the barrier arms
    if (want) for (const a of this.arms) {
      const tgt = want.arms[a.k] || 0;
      a.open = clamp(a.open + Math.sign(tgt - a.open) * dt * 0.8, 0, 1);
      a.grp.rotation.x = (a.k ? -1 : 1) * a.open * 1.35;
    }
    for (const f of this.flagMeshes) {
      const p = f.m.geometry.attributes.position, b = f.base;
      for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 2.2 - this.t * 5 + f.ph) * 0.12 * (x / 2.4)); }
      p.needsUpdate = true; f.m.geometry.computeVertexNormals();
      f.m.rotation.y = 0.6 + Math.sin(this.t * 0.3 + f.ph) * 0.15;
    }
    if (this.sock) this.sock.rotation.set(0, 0.6 + Math.sin(this.t * 0.4) * 0.4, -0.2 + Math.sin(this.t * 1.7) * 0.05);
    if (this.rangeFlag) this.rangeFlag.rotation.y = 0.5 + Math.sin(this.t * 0.9) * 0.3;
  },
};
