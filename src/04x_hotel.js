// ============================================================
// The Coral Crown, drawn (02s_hotel.js has where everything is; 10zn_hotel.js runs it). Outside: the tower in coral
// stucco with white bands at the corners, eyebrow ledges over the windows on three sides, rounded balconies up the
// sea side, a white fin up the middle of the front with CORAL CROWN down it in pink neon, the crown stepping up in
// tiers outlined in aqua neon to a fan at the top; the lobby's base in white with tall windows, the canopy out to
// the curb with the name along it and bulbs under it. Behind, the pool deck: pale stone, the pool (the city draws
// the water and the loungers), striped umbrellas, cabanas, the pool bar, a low wall and a hedge. Inside: the lobby
// (terrazzo with a brass sunburst, the front desk and the key wall, the lifts in brass, the lounge, The Coral Room
// bar, murals of the bay, a tiered chandelier), and the floor you're on (the corridor, your room: the bed, the
// bathroom, the dresser and the TV, the table by the glass, the curtains, the balcony door).
// ============================================================
const HT_PINK = '#f2b0a0', HT_BODY = '#f8e6dc', HT_WHITE = '#f6f2ea', HT_AQUA = '#2ec4c0', HT_DECO = '"Poiret One", "Josefin Sans", "Futura", "Century Gothic", sans-serif';
const HT_SCRIPT = '"Pacifico", "Brush Script MT", cursive';
const _htM = new THREE.Matrix4();
const HotelArt = {
  built: false,
  // the room's lights; the signs outside; the neon; your room's lights (the key card in the slot)
  U: { uLit: { value: 1 }, uSign: { value: 0.5 }, uNeon: { value: 0.3 }, uRoom: { value: 0 } },
  add(B, mat, shadow, parent = scene) { if (!B.p.length) return null; const m = new THREE.Mesh(B.build(), mat); m.castShadow = !!shadow && parent === scene; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); parent.add(m); return m; },
  canvas(w, h) { return MarketGfx.canvas(w, h); },
  tex(c, rep) { const t = MarketGfx.tex(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / rep[0], 1 / rep[1]); } return t; },
  // lit from within: a glow on everything (u: which light it hangs on), the bright bits a little more
  litMat(key, o = {}, U = this.U.uLit, k = 0.4) {
    const m = pbrMaterial(Object.assign({ key: 'ht' + key }, o)), base = m.onBeforeCompile;
    m.onBeforeCompile = sh => {
      base(sh); sh.uniforms.uLitK = U;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLitK;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uLitK * ${k.toFixed(2)};`);
    };
    m.customProgramCacheKey = () => 'pbr-ht' + key + '-' + k;
    m.userData.noWet = true;
    return m;
  },
  glowMat(U) {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true });
    m.onBeforeCompile = sh => { Atmos.inject(sh, m); sh.uniforms.uK = U; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.5, 2.2, uK);'); };
    m.customProgramCacheKey = () => 'ht-glow';
    return m;
  },
  init() {
    if (!HT.blk || this.built) return;
    this.built = true;
    this.mats();
    this.tower(); this.crown(); this.front(); this.deck();
    this.inside = new THREE.Group(); scene.add(this.inside);
    this.lobby(); this.stairs();
    this.floor = new THREE.Group(); this.floor.visible = false; scene.add(this.floor);
    this.corridor(); this.room();
    this.setFloor(HT.room.floor);
  },
  mats() {
    const T = Tex;
    this.ext = pbrMaterial(Object.assign({ key: 'htExt', lampLit: true }, T.stucco_c ? { map: T.stucco_c, normalMap: T.stucco_n, ns: 0.35 } : {}));
    this.trim = pbrMaterial({ key: 'htTrim', lampLit: true });
    this.sg = this.signsAtlas();
    this.signM = new THREE.MeshBasicMaterial({ map: this.sg.tex, transparent: true, alphaTest: 0.04 });
    this.signM.onBeforeCompile = sh => { Atmos.inject(sh, this.signM); sh.uniforms.uK = this.U.uSign; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.6, 2.0, uK) * (1.0 - 0.55 * smoothstep(0.72, 0.94, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))));'); };
    this.signM.customProgramCacheKey = () => 'ht-sign';
    this.inSign = new THREE.MeshBasicMaterial({ map: this.sg.tex, transparent: true, alphaTest: 0.04 });
    this.neonM = this.glowMat(this.U.uNeon);
    this.bulbM = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.3, 1.2, 1.0) });
    this.glass = new THREE.MeshStandardMaterial({ color: 0x9fbcc4, metalness: 0.75, roughness: 0.05, transparent: true, opacity: 0.2, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide });
    this.lobbyM = this.litMat('Lob', {}, this.U.uLit, 0.42);
    this.terrazzo = this.litMat('Terr', { map: this.terrazzoTex() }, this.U.uLit, 0.38);
    this.muralM = this.litMat('Mur', { map: this.muralTex() }, this.U.uLit, 0.5);
    this.hallM = this.litMat('Hall', {}, this.U.uLit, 0.42);
    this.stairM = this.litMat('Stair', {}, this.U.uLit, 0.5);
    this.runner = this.litMat('Run', { map: this.carpetTex() }, this.U.uLit, 0.42);
    this.roomM = this.litMat('Room', {}, this.U.uRoom, 0.4);
    this.roomCarpet = this.litMat('RCar', { map: this.roomCarpetTex() }, this.U.uRoom, 0.4);
    this.tiles = this.litMat('Tile', { map: this.tileTex() }, this.U.uRoom, 0.4);
    this.deckM = pbrMaterial({ key: 'htDeck', lampLit: true, map: this.deckTex() });
  },
  // ---------- textures ----------
  noise(g, w, h, n, a, seed, dark = true) { const R = mulberry32(seed); for (let i = 0; i < n; i++) { const v = dark ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * R()})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } },
  // the lobby floor: cream terrazzo with brass strips, a sunburst round the middle and a border (the whole floor)
  terrazzoTex() {
    const W = 2048, H = 768, [c, g] = this.canvas(W, H), R = mulberry32(52);
    g.fillStyle = '#eee4d4'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) { const s = 1 + R() * 3; g.fillStyle = ['#c8b8a0', '#b8a48a', '#f8f4ec', '#d8a090', '#8a9a90'][Math.floor(R() * 5)]; g.globalAlpha = 0.35 + R() * 0.5; g.fillRect(R() * W, R() * H, s, s); }
    g.globalAlpha = 1;
    const cx = W * (760 - 739.35) / 41.3, cy = H * (935.6 - 925.35) / 15.3, px = W / 41.3;
    // the sunburst: rays, rings, a darker disc in the middle
    g.save(); g.translate(cx, cy);
    for (let k = 0; k < 32; k++) { const a = k / 32 * TAU; g.fillStyle = k % 2 ? '#e2c9a6' : '#e8d8bc'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 6.4 * px, a, a + TAU / 32); g.fill(); }
    g.strokeStyle = '#b8862e'; g.lineWidth = 4;
    for (let k = 0; k < 32; k++) { const a = k / 32 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 1.4 * px, Math.sin(a) * 1.4 * px); g.lineTo(Math.cos(a) * 6.4 * px, Math.sin(a) * 6.4 * px); g.stroke(); }
    for (const r of [1.4, 3.2, 6.4]) { g.lineWidth = r === 6.4 ? 7 : 4; g.beginPath(); g.arc(0, 0, r * px, 0, TAU); g.stroke(); }
    g.fillStyle = '#2a6a64'; g.beginPath(); g.arc(0, 0, 1.4 * px - 3, 0, TAU); g.fill();
    g.restore();
    // a border inset round the room, with a stepped corner
    g.strokeStyle = '#b8862e'; g.lineWidth = 5; g.strokeRect(0.9 * px, 0.9 * px, W - 1.8 * px, H - 1.8 * px);
    g.fillStyle = 'rgba(42,106,100,0.45)'; g.fillRect(0.9 * px + 3, 0.9 * px + 3, W - 1.8 * px - 6, 0.35 * px); g.fillRect(0.9 * px + 3, H - 1.25 * px - 3, W - 1.8 * px - 6, 0.35 * px);
    return this.tex(c);
  },
  // the bay in the Deco way: a sunset sky in bands, the sea, a sailing boat, palms and flamingos at the shore
  muralTex() {
    const W = 1024, H = 384, [c, g] = this.canvas(W, H), R = mulberry32(83);
    const sky = g.createLinearGradient(0, 0, 0, H * 0.62); sky.addColorStop(0, '#2a7a8a'); sky.addColorStop(0.55, '#f2b48a'); sky.addColorStop(1, '#f6d8a0');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f6e2a8'; g.beginPath(); g.arc(W * 0.62, H * 0.6, 70, Math.PI, 0); g.fill();
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(255,236,190,${0.25 - k * 0.03})`; g.fillRect(W * 0.62 - 90 - k * 30, H * 0.6 - 12 - k * 22, 180 + k * 60, 4); }
    const sea = g.createLinearGradient(0, H * 0.6, 0, H); sea.addColorStop(0, '#2e8a92'); sea.addColorStop(1, '#16525e'); g.fillStyle = sea; g.fillRect(0, H * 0.6, W, H * 0.4);
    g.strokeStyle = 'rgba(255,240,210,0.5)'; g.lineWidth = 2; for (let k = 0; k < 22; k++) { const y = H * 0.63 + R() * H * 0.33, x = R() * W; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18, y - 5, x + 36, y); g.stroke(); }
    // the boat
    g.fillStyle = '#f6f0e4'; g.beginPath(); g.moveTo(W * 0.3, H * 0.57); g.lineTo(W * 0.3, H * 0.3); g.lineTo(W * 0.36, H * 0.57); g.fill();
    g.fillStyle = '#e86a5a'; g.beginPath(); g.moveTo(W * 0.27, H * 0.58); g.lineTo(W * 0.39, H * 0.58); g.lineTo(W * 0.37, H * 0.62); g.lineTo(W * 0.29, H * 0.62); g.fill();
    // palms
    const palm = (x, h, lean) => {
      g.strokeStyle = '#3a2a2a'; g.lineWidth = 9; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + lean * 0.5, H - h * 0.5, x + lean, H - h); g.stroke();
      g.fillStyle = '#1e4a3a';
      for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.45; g.save(); g.translate(x + lean, H - h); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, -46, 12, 50, 0, 0, TAU); g.fill(); g.restore(); }
    };
    palm(80, 300, 30); palm(150, 230, -20); palm(W - 90, 290, -36);
    // flamingos
    const fl = (x, y, s) => { g.fillStyle = '#f07a8a'; g.beginPath(); g.ellipse(x, y, 22 * s, 13 * s, -0.2, 0, TAU); g.fill(); g.strokeStyle = '#f07a8a'; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(x + 14 * s, y - 6 * s); g.quadraticCurveTo(x + 30 * s, y - 40 * s, x + 20 * s, y - 52 * s); g.stroke(); g.strokeStyle = '#c84a5a'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x, y + 10 * s); g.lineTo(x - 2 * s, y + 60 * s); g.stroke(); };
    fl(W * 0.78, H * 0.8, 1); fl(W * 0.84, H * 0.84, 0.85);
    // a gold frame line
    g.strokeStyle = '#c9a24a'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    return this.tex(c);
  },
  // the corridor's runner: teal with coral fans and a gold border (repeats every 1.6 m along)
  carpetTex() {
    const [c, g] = this.canvas(512, 512);
    g.fillStyle = '#1d5a5c'; g.fillRect(0, 0, 512, 512);
    this.noise(g, 512, 512, 6000, 0.12, 7);
    g.strokeStyle = '#d8a84a'; g.lineWidth = 10; g.strokeRect(24, -10, 464, 532);
    for (const y of [128, 384]) {
      g.save(); g.translate(256, y);
      for (let k = 0; k < 9; k++) { const a = Math.PI + k / 8 * Math.PI; g.strokeStyle = k % 2 ? '#f2a493' : '#e86a5a'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 30); g.lineTo(Math.cos(a) * 110, 30 + Math.sin(a) * 110); g.stroke(); }
      g.strokeStyle = '#d8a84a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 30, 110, Math.PI, TAU); g.stroke();
      g.restore();
    }
    return this.tex(c, [3.1, 1.6]);
  },
  roomCarpetTex() {
    const [c, g] = this.canvas(256, 256);
    g.fillStyle = '#b8aa94'; g.fillRect(0, 0, 256, 256); this.noise(g, 256, 256, 5000, 0.18, 9);
    g.strokeStyle = 'rgba(120,96,70,0.25)'; g.lineWidth = 2; for (let k = 0; k < 256; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
    return this.tex(c, [1.2, 1.2]);
  },
  tileTex() {
    const [c, g] = this.canvas(256, 256);
    g.fillStyle = '#c8ccc8'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#f4f4f0' : '#eceee8'; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
    return this.tex(c, [0.6, 0.6]);
  },
  // the deck: big pale stone flags
  deckTex() {
    const [c, g] = this.canvas(512, 512), R = mulberry32(19);
    g.fillStyle = '#b8ab98'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 222 + Math.floor(R() * 18); g.fillStyle = `rgb(${v},${v - 10},${v - 26})`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
    this.noise(g, 512, 512, 9000, 0.1, 21);
    return this.tex(c, [3.2, 3.2]);
  },
  // the signs: CORAL CROWN down the fin, the name along the canopy, RECEPTION, The Coral Room, POOL BAR, EXIT, the
  // brass of the lift doors and their dials, the key wall (on transparent where they're letters)
  signsAtlas() {
    const W = 2048, H = 2048, [c, g] = this.canvas(W, H), rect = {};
    const put = (k, x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); rect[k] = [(x + 2) / W, 1 - (y + h - 2) / H, (x + w - 2) / W, 1 - (y + 2) / H]; };
    const text = (t, x, y, font, col, align = 'center', base = 'middle') => { g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = base; g.fillText(t, x, y); };
    const neon = (t, x, y, font, col, glow) => { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = glow; g.shadowBlur = 26; g.fillStyle = glow; g.fillText(t, x, y); g.shadowBlur = 0; g.fillStyle = col; g.fillText(t, x, y); };
    // the fin: CORAL CROWN, a letter above the next
    put('fin', 0, 0, 240, 2048, (w, h) => { g.clearRect(0, 0, w, h); const L = 'CORAL CROWN'.split(''); L.forEach((ch, i) => { if (ch !== ' ') neon(ch, w / 2, 100 + i * 180, `700 176px ${HT_DECO}`, '#fff2f4', '#ff4a8a'); }); });
    // the canopy's fascia: the name between speed lines
    put('canopy', 256, 0, 1792, 200, (w, h) => {
      g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, w, h);
      g.fillStyle = HT_AQUA; for (const y of [18, 34, h - 40, h - 24]) g.fillRect(0, y, w, 7);
      text('THE CORAL CROWN', w / 2, h / 2 + 4, `700 92px ${HT_DECO}`, '#c8505a');
    });
    put('reception', 256, 220, 900, 150, (w, h) => { g.clearRect(0, 0, w, h); text('RECEPTION', w / 2, h / 2, `700 104px ${HT_DECO}`, '#c9a24a'); });
    put('coral', 1180, 220, 860, 240, (w, h) => { g.clearRect(0, 0, w, h); neon('The Coral Room', w / 2, h / 2 + 6, `400 116px ${HT_SCRIPT}`, '#ffe6ee', '#ff4a8a'); });
    put('poolbar', 256, 390, 900, 170, (w, h) => { g.clearRect(0, 0, w, h); neon('POOL BAR', w / 2, h / 2, `700 120px ${HT_DECO}`, '#e8ffff', '#2ee6e0'); });
    put('exit', 1180, 480, 300, 140, (w, h) => { g.fillStyle = '#0e1a12'; g.fillRect(0, 0, w, h); text('EXIT', w / 2, h / 2 + 4, `700 96px Arial, sans-serif`, '#3aff7a'); });
    // the plate by the stairs' doors: STAIRS, and a flight of steps
    put('stairs', 256, 580, 600, 150, (w, h) => {
      g.fillStyle = '#c9a24a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f3a3a'; g.fillRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#f2d89a'; g.beginPath(); g.moveTo(40, 116); for (let k = 0; k < 4; k++) { g.lineTo(40 + k * 26, 116 - (k + 1) * 20); g.lineTo(66 + k * 26, 116 - (k + 1) * 20); } g.lineTo(144, 116); g.closePath(); g.fill();
      text('STAIRS', 370, h / 2 + 4, `700 92px Georgia, serif`, '#f2d89a');
    });
    // the lift doors: brushed brass with a fan engraved across the middle
    put('liftdoor', 1500, 480, 260, 520, (w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#9a7a3a'); gr.addColorStop(0.5, '#e2c27a'); gr.addColorStop(1, '#a8823e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(70,46,14,0.6)'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28);
      g.save(); g.translate(w, h * 0.45); for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 + k / 8 * Math.PI; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 200, Math.sin(a) * 200); g.stroke(); } g.beginPath(); g.arc(0, 0, 200, Math.PI / 2, Math.PI * 1.5); g.stroke(); g.restore();
    });
    // the dial over each lift: a half-moon of numbers (the needle is a mesh)
    put('dial', 1780, 480, 260, 140, (w, h) => {
      g.fillStyle = '#2a2014'; g.beginPath(); g.arc(w / 2, h - 6, 120, Math.PI, TAU); g.fill();
      g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h - 6, 120, Math.PI, TAU); g.stroke();
      for (let k = 0; k < 14; k++) { const a = Math.PI + (k + 0.5) / 14 * Math.PI; text(k ? String(k + 1) : 'L', w / 2 + Math.cos(a) * 96, h - 6 + Math.sin(a) * 96, `700 18px Arial, sans-serif`, '#f2d89a'); }
    });
    // the key wall: cubbies, a key hanging in most
    put('keys', 256, 1040, 1000, 500, (w, h) => {
      g.fillStyle = '#3a2016'; g.fillRect(0, 0, w, h); const R = mulberry32(5);
      for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) {
        const x = 20 + i * 96, y = 20 + j * 78; g.fillStyle = '#24140c'; g.fillRect(x, y, 86, 66); g.strokeStyle = '#c9a24a'; g.lineWidth = 2; g.strokeRect(x, y, 86, 66);
        if (R() < 0.7) { g.fillStyle = '#d8b464'; g.fillRect(x + 38, y + 10, 8, 30); g.beginPath(); g.arc(x + 42, y + 48, 9, 0, TAU); g.fill(); }
      }
    });
    // a painting for the rooms: a beach in pastels
    put('art', 1300, 1040, 500, 500, (w, h) => {
      g.fillStyle = '#f6e8d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7ac8c8'; g.fillRect(30, 230, w - 60, 120); g.fillStyle = '#f2c89a'; g.fillRect(30, 350, w - 60, 120);
      g.fillStyle = '#f2a493'; g.beginPath(); g.arc(w / 2, 230, 70, Math.PI, 0); g.fill(); g.strokeStyle = '#c9a24a'; g.lineWidth = 14; g.strokeRect(8, 8, w - 16, h - 16);
    });
    // DO NOT DISTURB, the green light of a lock
    put('door', 1300, 1560, 480, 240, (w, h) => { g.fillStyle = '#5a2a1e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40); g.strokeRect(50, 50, w - 100, h - 100); });
    const tex = this.tex(c); tex.anisotropy = 8;
    return { tex, rect, canvas: c };
  },
  signQuad(B, k, O, t, w, h) {
    const r = this.sg.rect[k], a = O, b = [O[0] + t[0] * w, O[1], O[2] + t[2] * w], cc = [b[0], O[1] + h, b[2]], d = [O[0], O[1] + h, O[2]];
    B.quad(a, b, cc, d, C(0xffffff), [0.6, 0], [r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]);
  },
  tube(L, a, b, r, col) { BowlArt.tube(L, a, b, r, col); },
  vMesh(L, mat, parent = scene) { return BowlArt.vMesh(L, mat, parent); },
  // ---------- outside: the tower ----------
  tower() {
    const S = HT, T = S.t, FY = S.FY, LY = htFloorY(2), top = htTop();
    const fac = new FacadeBuilder(), E = new PBRBuilder(), W = new PBRBuilder();
    const pink = C(HT_PINK), body = C(HT_BODY), white = C(HT_WHITE), aqua = C(HT_AQUA), rmS = [0.85, 0], chrome = C(0xdfe4e8), rmC = [0.25, 0.9];
    // the floors above the lobby: coral stucco with the windows in bays (two to a room on the sea side)
    const nF = S.floors - 1, F = (seed, bw) => fArr(0, S.floorH, bw, seed, 0.62, 0.6, 0.18, 0.22, LY, 0, nF, 1, 1, 0, 0, -1);
    fac.wall(T.x0, T.z1, T.x1, T.z1, LY, top, body, F(611, (T.x1 - T.x0) / 16));
    fac.wall(T.x1, T.z1, T.x1, T.z0, LY, top, body, F(612, 2.6));
    fac.wall(T.x1, T.z0, T.x0, T.z0, LY, top, body, F(613, 2.75));
    fac.wall(T.x0, T.z0, T.x0, T.z1, LY, top, body, F(614, 2.6));
    this.add(fac, Facade.mat, true);
    // white bands down the corners, and either side of the fin
    const band = (x0, x1, z0, z1) => W.box(x0, x1, LY - 0.3, top + 0.4, z0, z1, white, rmS);
    band(T.x0 - 0.12, T.x0 + 1.3, T.z1 - 1.3, T.z1 + 0.12); band(T.x1 - 1.3, T.x1 + 0.12, T.z1 - 1.3, T.z1 + 0.12);
    band(T.x0 - 0.12, T.x0 + 1.3, T.z0 - 0.12, T.z0 + 1.3); band(T.x1 - 1.3, T.x1 + 0.12, T.z0 - 0.12, T.z0 + 1.3);
    // eyebrows over the windows on the east, the west and the back, a floor apart; aqua speed lines on the corners
    for (let n = 2; n <= S.floors; n++) {
      const y = htFloorY(n) + S.floorH - 0.38;
      W.box(T.x0 - 0.45, T.x0, y, y + 0.08, T.z0 + 1.3, T.z1 - 1.3, white, rmS, true);
      W.box(T.x1, T.x1 + 0.45, y, y + 0.08, T.z0 + 1.3, T.z1 - 1.3, white, rmS, true);
      W.box(T.x0 + 1.3, T.x1 - 1.3, y, y + 0.08, T.z0 - 0.45, T.z0, white, rmS, true);
      for (const [x0, x1, z0, z1] of [[T.x0 - 0.03, T.x0, T.z0 + 1.3, T.z1 - 1.3], [T.x1, T.x1 + 0.03, T.z0 + 1.3, T.z1 - 1.3], [T.x0 + 1.3, T.x1 - 1.3, T.z0 - 0.03, T.z0]]) W.box(x0, x1, y - 0.3, y, z0, z1, pink, rmS);
    }
    for (const [x0, x1, z0, z1] of [[T.x0 - 0.16, T.x0 + 1.34, T.z1 - 1.34, T.z1 + 0.16], [T.x1 - 1.34, T.x1 + 0.16, T.z1 - 1.34, T.z1 + 0.16]]) for (const dy of [0, 0.5, 1.0]) E.box(x0, x1, top - 3 + dy, top - 2.85 + dy, z0, z1, aqua, [0.5, 0]);
    // the balconies up the sea side: a slab, a solid front with rounded ends, chrome rails over it (none where the fin is)
    const fin = this.finX = [758.4, 761.6];
    for (let n = 2; n <= S.floors; n++) {
      const y = htFloorY(n);
      for (let i = 0; i < S.south.n; i++) {
        const R0 = htSouthRoom(i); let x0 = R0.x0 + 0.25, x1 = R0.x1 - 0.25;
        if (x1 > fin[0] - 0.2 && x0 < fin[1] + 0.2) { if (x0 < fin[0]) x1 = fin[0] - 0.25; else x0 = fin[1] + 0.25; }
        const z0 = T.z1, z1 = S.balc.z1;
        W.box(x0, x1, y - 0.16, y, z0, z1, white, rmS, true);
        W.box(x0, x1, y, y + 0.62, z1 - 0.1, z1, white, rmS);
        W.cyl(x0, z1 - 0.3, 0.3, 0.3, y - 0.16, y + 0.62, white, rmS, 10, true); W.cyl(x1, z1 - 0.3, 0.3, 0.3, y - 0.16, y + 0.62, white, rmS, 10, true);
        for (const sd of [x0 - 0.05, x1 - 0.03]) W.box(sd, sd + 0.08, y, y + 0.62, z0, z1 - 0.3, white, rmS);
        for (const ry of [0.82, 1.02]) E.box(x0, x1, y + ry, y + ry + 0.04, z1 - 0.07, z1 - 0.03, chrome, rmC);
      }
    }
    // the fin up the middle of the front, white, from the canopy to over the crown, stepping back at the top
    const fz0 = T.z1, fz1 = T.z1 + 1.25, fy0 = FY + 4.6, fy1 = top + 11;
    W.box(fin[0], fin[1], fy0, fy1, fz0, fz1, white, rmS, true);
    W.box(fin[0] + 0.3, fin[1] - 0.3, fy1, fy1 + 2.2, fz0, fz1 - 0.3, white, rmS);
    W.box(fin[0] + 0.7, fin[1] - 0.7, fy1 + 2.2, fy1 + 4.2, fz0, fz1 - 0.6, white, rmS);
    this.add(W, this.ext, true);
    this.add(E, this.trim, true);
    // CORAL CROWN down the fin (both faces of it... the one to the sea), outlined in pink neon
    const Sg = new PBRBuilder();
    this.signQuad(Sg, 'fin', [fin[0] + 0.25, FY + 13, fz1 + 0.02], [1, 0, 0], fin[1] - fin[0] - 0.5, (fin[1] - fin[0] - 0.5) * 2048 / 240 * 0.95);
    this.finSign = this.add(Sg, this.signM, false);
    const Ne = { p: [], c: [] }, pk = [1.0, 0.25, 0.55], aq = [0.2, 0.95, 0.95];
    for (const x of [fin[0] + 0.06, fin[1] - 0.06]) this.tube(Ne, [x, FY + 12, fz1 + 0.05], [x, fy1, fz1 + 0.05], 0.05, pk);
    this.tube(Ne, [fin[0] + 0.06, fy1, fz1 + 0.05], [fin[1] - 0.06, fy1, fz1 + 0.05], 0.05, pk);
    this.neonTop = top; this.ne = Ne; this.aq = aq; this.pk = pk;
  },
  // the crown: two white tiers stepping in, outlined in aqua neon, a fan of rays on the fin at the very top
  crown() {
    const T = HT.t, top = htTop(), W = new PBRBuilder(), white = C(HT_WHITE), pink = C(HT_PINK), rmS = [0.85, 0], Ne = this.ne, aq = this.aq, pk = this.pk;
    W.box(T.x0 - 0.2, T.x1 + 0.2, top, top + 0.5, T.z0 - 0.2, T.z1 + 0.2, white, rmS);
    const t1 = [T.x0 + 3, T.x1 - 3, T.z0 + 2.5, T.z1 - 2.5], t2 = [T.x0 + 8.5, T.x1 - 8.5, T.z0 + 4.5, T.z1 - 4.5];
    W.box(t1[0], t1[1], top + 0.5, top + 3.6, t1[2], t1[3], pink, rmS); W.box(t1[0] - 0.2, t1[1] + 0.2, top + 3.6, top + 3.9, t1[2] - 0.2, t1[3] + 0.2, white, rmS);
    W.box(t2[0], t2[1], top + 3.9, top + 6.8, t2[2], t2[3], white, rmS); W.box(t2[0] - 0.2, t2[1] + 0.2, top + 6.8, top + 7.1, t2[2] - 0.2, t2[3] + 0.2, pink, rmS);
    this.add(W, this.ext, true);
    // the tiers' edges in aqua neon
    const ring = (x0, x1, z0, z1, y, col) => { this.tube(Ne, [x0, y, z0], [x1, y, z0], 0.06, col); this.tube(Ne, [x1, y, z0], [x1, y, z1], 0.06, col); this.tube(Ne, [x1, y, z1], [x0, y, z1], 0.06, col); this.tube(Ne, [x0, y, z1], [x0, y, z0], 0.06, col); };
    ring(T.x0 - 0.25, T.x1 + 0.25, T.z0 - 0.25, T.z1 + 0.25, top + 0.52, aq);
    ring(t1[0] - 0.25, t1[1] + 0.25, t1[2] - 0.25, t1[3] + 0.25, top + 3.92, aq);
    ring(t2[0] - 0.25, t2[1] + 0.25, t2[2] - 0.25, t2[3] + 0.25, top + 7.12, pk);
    // the fan on the fin's top, facing the sea
    const fx = (this.finX[0] + this.finX[1]) / 2, fy = top + 15.4, fz = T.z1 + 1.0;
    for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; this.tube(Ne, [fx, fy, fz], [fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.6, fz], 0.05, k % 2 ? pk : [1.0, 0.85, 0.4]); }
    this.neon = this.vMesh(Ne, this.neonM);
  },
  // ---------- the front: the lobby's base, the doors, the canopy over the sidewalk ----------
  front() {
    const S = HT, T = S.t, FY = S.FY, LY = htFloorY(2), w = S.wall;
    const E = new PBRBuilder(), G = new PBRBuilder(), B = new PBRBuilder(), white = C(HT_WHITE), aqua = C(HT_AQUA), chrome = C(0xdfe4e8), rmS = [0.85, 0], rmC = [0.25, 0.9];
    // the base: white, tall windows between pilasters on the front and the back (the doors in them), round windows
    // down the sides
    const [d0, d1] = S.doors;
    const glassRun = (z, out, a, b, gaps) => {
      for (let x = a; x < b - 0.1; x += 2.6) {
        const x1 = Math.min(x + 2.6, b);
        E.box(x - 0.18, x + 0.18, FY, LY - 0.6, z - 0.12 * out - 0.06, z + 0.14 * out + 0.06, white, rmS);
        const door = gaps.some(([g0, g1]) => x1 > g0 + 0.1 && x < g1 - 0.1);
        if (!door) { G.quad([x + 0.18, FY + 0.5, z], [x1 - 0.18, FY + 0.5, z], [x1 - 0.18, LY - 0.7, z], [x + 0.18, LY - 0.7, z], C(0xffffff), [0.05, 0]); E.box(x + 0.18, x1 - 0.18, FY, FY + 0.5, z - 0.05, z + 0.05, white, rmS); }
      }
    };
    glassRun(T.z1, 1, T.x0 + 1.3, T.x1 - 1.3, [S.doors]);
    // (the back: solid, white, but for the pool doors)
    { let a = T.x0; for (const [p0, p1] of [...S.poolDoors, [T.x1, T.x1]]) { if (p0 > a) E.quadOut([a, FY, T.z0 - 0.01], [p0, FY, T.z0 - 0.01], [p0, LY - 0.25, T.z0 - 0.01], [a, LY - 0.25, T.z0 - 0.01], white, rmS, [0, 0, -1]); if (p1 > p0) G.quad([p1, FY, T.z0], [p0, FY, T.z0], [p0, FY + S.doorH, T.z0], [p1, FY + S.doorH, T.z0], C(0xffffff), [0.05, 0]); if (p1 > p0) E.quadOut([p0, FY + S.doorH, T.z0 - 0.01], [p1, FY + S.doorH, T.z0 - 0.01], [p1, LY - 0.25, T.z0 - 0.01], [p0, LY - 0.25, T.z0 - 0.01], white, rmS, [0, 0, -1]); a = p1; } }
    // the band over the base with three aqua speed lines, the sides with their portholes
    E.box(T.x0 - 0.15, T.x1 + 0.15, LY - 0.7, LY - 0.25, T.z1 - 0.2, T.z1 + 0.18, white, rmS);
    E.box(T.x0 - 0.15, T.x1 + 0.15, LY - 0.7, LY - 0.25, T.z0 - 0.18, T.z0 + 0.2, white, rmS);
    for (const y of [LY - 0.62, LY - 0.5, LY - 0.38]) { E.box(T.x0 - 0.17, T.x1 + 0.17, y, y + 0.05, T.z1 + 0.16, T.z1 + 0.2, aqua, [0.5, 0]); E.box(T.x0 - 0.17, T.x1 + 0.17, y, y + 0.05, T.z0 - 0.2, T.z0 - 0.16, aqua, [0.5, 0]); }
    for (const x of [T.x0, T.x1]) {
      const out = x === T.x0 ? -1 : 1;
      E.quadOut([x + out * 0.01, FY, T.z0], [x + out * 0.01, FY, T.z1], [x + out * 0.01, LY - 0.25, T.z1], [x + out * 0.01, LY - 0.25, T.z0], white, rmS, [out, 0, 0]);
      for (const z of [929.0, 933.0, 937.0]) { for (let k = 0; k < 16; k++) { const a0 = k / 16 * TAU, a1 = (k + 1) / 16 * TAU; E.quadOut([x + out * 0.02, FY + 2.6 + Math.sin(a0) * 0.7, z + Math.cos(a0) * 0.7], [x + out * 0.02, FY + 2.6 + Math.sin(a1) * 0.7, z + Math.cos(a1) * 0.7], [x + out * 0.14, FY + 2.6 + Math.sin(a1) * 0.82, z + Math.cos(a1) * 0.82], [x + out * 0.14, FY + 2.6 + Math.sin(a0) * 0.82, z + Math.cos(a0) * 0.82], chrome, rmC, [out, 0, 0]); } for (let k = 0; k < 16; k++) { const a0 = k / 16 * TAU, a1 = (k + 1) / 16 * TAU; E.triOut([x + out * 0.03, FY + 2.6, z], [x + out * 0.03, FY + 2.6 + Math.sin(a0) * 0.7, z + Math.cos(a0) * 0.7], [x + out * 0.03, FY + 2.6 + Math.sin(a1) * 0.7, z + Math.cos(a1) * 0.7], C(0x1a2a30), [0.08, 0.5], [out, 0, 0]); } }
    }
    // the front doors: bronze-framed glass, a transom over them
    for (const x of [d0, (d0 + d1) / 2, d1]) E.box(x - 0.08, x + 0.08, FY, FY + S.doorH + 0.9, T.z1 - 0.05, T.z1 + 0.12, C(0x8a6a3a), [0.3, 0.8]);
    E.box(d0, d1, FY + S.doorH, FY + S.doorH + 0.12, T.z1 - 0.05, T.z1 + 0.12, C(0x8a6a3a), [0.3, 0.8]);
    G.quad([d0, FY + S.doorH + 0.12, T.z1], [d1, FY + S.doorH + 0.12, T.z1], [d1, LY - 0.7, T.z1], [d0, LY - 0.7, T.z1], C(0xffffff), [0.05, 0]);
    this.frontDoors = [];
    for (const [x0, x1] of [[d0 + 0.08, (d0 + d1) / 2 - 0.08], [(d0 + d1) / 2 + 0.08, d1 - 0.08]]) G.quad([x0, FY, T.z1 + 0.02], [x1, FY, T.z1 + 0.02], [x1, FY + S.doorH, T.z1 + 0.02], [x0, FY + S.doorH, T.z1 + 0.02], C(0xffffff), [0.05, 0]);
    for (const [p0, p1] of S.poolDoors) for (const x of [p0, (p0 + p1) / 2, p1]) E.box(x - 0.07, x + 0.07, FY, FY + S.doorH, T.z0 - 0.1, T.z0 + 0.05, chrome, rmC);
    // the canopy: a slab with a round end out at the curb, chrome speed lines round its edge, posts at the curb
    const Cn = S.canopy, cy = FY + Cn.y, cx = (Cn.x0 + Cn.x1) / 2, r = (Cn.x1 - Cn.x0) / 2, zc = Cn.z1 - r;
    E.box(Cn.x0, Cn.x1, cy, cy + 0.55, Cn.z0, zc, white, rmS, true);
    for (let k = 0; k < 16; k++) {
      const a0 = k / 16 * Math.PI, a1 = (k + 1) / 16 * Math.PI, P = (a, y) => [cx + Math.cos(a) * r, y, zc + Math.sin(a) * r];
      E.tri([cx, cy + 0.55, zc], P(a1, cy + 0.55), P(a0, cy + 0.55), white, rmS); E.tri([cx, cy, zc], P(a0, cy), P(a1, cy), white, rmS);
      E.quad(P(a0, cy), P(a0, cy + 0.55), P(a1, cy + 0.55), P(a1, cy), white, rmS);
      for (const dy of [0.12, 0.25, 0.38]) E.quad(P(a0, cy + dy), P(a0, cy + dy + 0.05), P(a1, cy + dy + 0.05), P(a1, cy + dy), chrome, rmC);
    }
    for (const x of [Cn.x0, Cn.x1]) for (const dy of [0.12, 0.25, 0.38]) E.box(x - 0.01, x + 0.01, cy + dy, cy + dy + 0.05, Cn.z0, zc, chrome, rmC);
    for (const px of [Cn.x0 + 0.3, Cn.x1 - 0.3]) E.cyl(px, Cn.z1 - 0.3, 0.07, 0.07, FY, cy, chrome, rmC, 8, false);
    // bulbs under it, a carpet across the sidewalk
    for (let x = Cn.x0 + 0.6; x < Cn.x1 - 0.4; x += 0.85) for (let z = Cn.z0 + 0.8; z < zc + 2.5; z += 0.85) if (Math.hypot(x - cx, Math.max(0, z - zc)) < r - 0.4) B.box(x - 0.06, x + 0.06, cy - 0.05, cy, z - 0.06, z + 0.06, C(0xffe6b0), [0, 0]);
    E.quad([758.4, CURB + 0.015, T.z1], [758.4, CURB + 0.015, 952.8], [761.6, CURB + 0.015, 952.8], [761.6, CURB + 0.015, T.z1], C(0x1a6a68), [0.9, 0]);
    // planters either side of the doors: white urns with clipped balls of green
    for (const px of [d0 - 2.0, d1 + 2.0]) { E.cyl(px, T.z1 + 0.9, 0.42, 0.55, FY, FY + 0.7, white, rmS, 14, true); E.cyl(px, T.z1 + 0.9, 0.5, 0.5, FY + 0.7, FY + 1.3, C(0x2a5a2a), [0.9, 0], 10, true); }
    this.add(E, this.trim, true);
    const gm = this.add(G, this.glass, false); if (gm) gm.renderOrder = 2;
    this.bulbs = this.add(B, this.bulbM, false);
    // the name on the canopy's front, its sides
    const Sg = new PBRBuilder();
    this.signQuad(Sg, 'canopy', [Cn.x0 - 0.02, cy + 0.03, zc - 3.6], [0, 0, 1], 3.6, 0.48);
    this.signQuad(Sg, 'canopy', [Cn.x1 + 0.02, cy + 0.03, zc], [0, 0, -1], 3.6, 0.48);
    this.add(Sg, this.signM, false);
  },
  // ---------- the pool deck ----------
  deck() {
    const S = HT, T = S.t, FY = S.FY, B0 = S.blk, Pl = S.pool, y = CURB + 0.012;
    const D = new PBRBuilder(), E = new PBRBuilder(), white = C(HT_WHITE), pink = C(HT_PINK), aqua = C(HT_AQUA), rmS = [0.85, 0];
    // the stone round the pool (the pool's own coping is the city's)
    const fl = (x0, x1, z0, z1) => D.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], C(0xffffff), [0.85, 0]);
    fl(B0.x0, B0.x1, B0.z0, Pl.z0 - 0.3); fl(B0.x0, B0.x1, Pl.z1 + 0.3, T.z0); fl(B0.x0, Pl.x0 - 0.3, Pl.z0 - 0.3, Pl.z1 + 0.3); fl(Pl.x1 + 0.3, B0.x1, Pl.z0 - 0.3, Pl.z1 + 0.3);
    this.add(D, this.deckM, false);
    // the wall round it: white with a coral coping; a hedge inside
    const wall = (x0, x1, z0, z1) => { E.box(x0, x1, CURB, FY + 1.0, z0, z1, white, rmS); E.box(x0 - 0.05, x1 + 0.05, FY + 1.0, FY + 1.12, z0 - 0.05, z1 + 0.05, pink, rmS); };
    wall(B0.x0, B0.x1, B0.z0, B0.z0 + 0.4); wall(B0.x0, B0.x0 + 0.4, B0.z0 + 0.4, T.z0); wall(B0.x1 - 0.4, B0.x1, B0.z0 + 0.4, T.z0);
    const hedge = C(0x2e5a2a);
    E.box(B0.x0 + 0.4, B0.x1 - 0.4, FY, FY + 0.95, B0.z0 + 0.4, B0.z0 + 1.1, hedge, [0.95, 0]);
    E.box(B0.x1 - 1.1, B0.x1 - 0.4, FY, FY + 0.95, B0.z0 + 1.1, T.z0 - 0.3, hedge, [0.95, 0]);
    // the cabanas down the west side: a white frame, a roof, striped curtains drawn back, a daybed
    const curtain = (x0, x1, z0, z1, yb, yt, a, b) => { for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 1) / 8, col = C(k % 2 ? a : b); E.quad([lerp(x0, x1, t0), yb, lerp(z0, z1, t0)], [lerp(x0, x1, t1), yb, lerp(z0, z1, t1)], [lerp(x0, x1, t1), yt, lerp(z0, z1, t1)], [lerp(x0, x1, t0), yt, lerp(z0, z1, t0)], col, [0.9, 0]); E.quad([lerp(x0, x1, t1), yb, lerp(z0, z1, t1)], [lerp(x0, x1, t0), yb, lerp(z0, z1, t0)], [lerp(x0, x1, t0), yt, lerp(z0, z1, t0)], [lerp(x0, x1, t1), yt, lerp(z0, z1, t1)], col, [0.9, 0]); } };
    for (const cz of S.cabanas) {
      const x0 = B0.x0 + 0.4, x1 = B0.x0 + 4.5, z0 = cz - 2.2, z1 = cz + 2.2;
      for (const [px, pz] of [[x1, z0 + 0.1], [x1, z1 - 0.1]]) E.box(px - 0.08, px + 0.08, FY, FY + 2.6, pz - 0.08, pz + 0.08, white, rmS);
      E.box(x0, x1 + 0.15, FY + 2.6, FY + 2.8, z0 - 0.1, z1 + 0.1, white, rmS, true);
      E.box(x0, x1 + 0.17, FY + 2.62, FY + 2.7, z0 - 0.12, z1 + 0.12, aqua, [0.5, 0]);
      curtain(x0 + 0.2, x0 + 0.2, z0, z1, FY + 0.1, FY + 2.6, 0x2ec4c0, 0xf6f2ea);
      curtain(x0 + 0.2, x1, z0 + 0.05, z0 + 0.05, FY + 0.1, FY + 2.6, 0x2ec4c0, 0xf6f2ea);
      curtain(x0 + 0.2, x1, z1 - 0.05, z1 - 0.05, FY + 0.1, FY + 2.6, 0x2ec4c0, 0xf6f2ea);
      E.box(x0 + 0.5, x0 + 2.6, FY, FY + 0.42, z0 + 0.6, z1 - 0.6, white, rmS); E.box(x0 + 0.55, x0 + 2.55, FY + 0.42, FY + 0.6, z0 + 0.65, z1 - 0.65, C(0xf2e6d0), [0.95, 0]);
      for (const pz of [z0 + 1.0, z1 - 1.0]) E.box(x0 + 0.6, x0 + 1.0, FY + 0.6, FY + 0.95, pz - 0.35, pz + 0.35, C(HT_AQUA), [0.95, 0]);
    }
    // the pool bar: a white kiosk with a curved end, a teal roof, the counter, shelves of bottles behind
    const PB = S.pbar;
    E.box(PB.x0, PB.x0 + 0.85, FY, FY + PB.h, PB.z0, PB.z1, white, rmS); E.box(PB.x0 - 0.12, PB.x0 + 0.9, FY + PB.h, FY + PB.h + 0.06, PB.z0, PB.z1, C(0x2a2a2e), [0.25, 0.1]);
    E.box(PB.x1 - 0.4, PB.x1, FY, FY + 2.6, PB.z0, PB.z1, white, rmS); E.box(PB.x0, PB.x1, FY, FY + 2.6, PB.z0 - 0.3, PB.z0, white, rmS);
    E.box(PB.x0 - 0.5, PB.x1 + 0.2, FY + 2.6, FY + 2.85, PB.z0 - 0.5, PB.z1 + 0.5, aqua, [0.5, 0], true);
    E.box(PB.x0 - 0.52, PB.x1 + 0.22, FY + 2.85, FY + 2.92, PB.z0 - 0.52, PB.z1 + 0.52, white, rmS);
    for (const sy of [1.25, 1.75]) E.box(PB.x1 - 0.65, PB.x1 - 0.4, FY + sy, FY + sy + 0.04, PB.z0 + 0.3, PB.z1 - 0.3, C(0xd8dce0), [0.3, 0.8]);
    const Bt = new PBRBuilder(), R = mulberry32(44);
    for (const sy of [1.25, 1.75]) for (let z = PB.z0 + 0.45; z < PB.z1 - 0.4; z += 0.16) Bt.cyl(PB.x1 - 0.52, z, 0.035, 0.035, FY + sy + 0.04, FY + sy + 0.3, C(['#2a6a3a', '#8a2a1a', '#c8a050', '#e8e8f0', '#3a4a8a'][Math.floor(R() * 5)]), [0.1, 0], 6, true);
    // stools along it
    for (const s of S.pstools) { E.cyl(s.x, s.z, 0.03, 0.03, FY, FY + 0.72, C(0xd8dce0), [0.3, 0.8], 6, false); E.cyl(s.x, s.z, 0.2, 0.2, FY + 0.72, FY + 0.8, C(HT_AQUA), [0.6, 0], 12, true); }
    // the umbrellas: a pole, an octagon in aqua and white
    for (const u of S.umbrellas) {
      E.cyl(u.x, u.z, 0.03, 0.03, FY, FY + 2.4, white, rmS, 6, false);
      for (let k = 0; k < 8; k++) { const a0 = k / 8 * TAU, a1 = (k + 1) / 8 * TAU; const col = C(k % 2 ? HT_AQUA : HT_WHITE); E.tri([u.x, FY + 2.5, u.z], [u.x + Math.cos(a1) * 1.4, FY + 2.05, u.z + Math.sin(a1) * 1.4], [u.x + Math.cos(a0) * 1.4, FY + 2.05, u.z + Math.sin(a0) * 1.4], col, [0.9, 0]); E.tri([u.x, FY + 2.49, u.z], [u.x + Math.cos(a0) * 1.4, FY + 2.04, u.z + Math.sin(a0) * 1.4], [u.x + Math.cos(a1) * 1.4, FY + 2.04, u.z + Math.sin(a1) * 1.4], col, [0.9, 0]); }
    }
    this.add(E, this.trim, true);
    this.add(Bt, this.lobbyM, false);
    const Sg = new PBRBuilder();
    this.signQuad(Sg, 'poolbar', [PB.x0 - 0.53, FY + 2.86, (PB.z0 + PB.z1) / 2 - 1.8], [0, 0, 1], 3.6, 0.68);
    this.add(Sg, this.signM, false);
  },
  // ---------- the lobby ----------
  lobby() {
    const S = HT, T = S.t, FY = S.FY, w = S.wall, LY = htFloorY(2), CY = LY - 0.35, par = this.inside;
    const xi0 = T.x0 + w, xi1 = T.x1 - w, zi0 = T.z0 + w, zi1 = T.z1 - w;
    const F = new PBRBuilder(), M = new PBRBuilder(), L = new PBRBuilder(), Gl = new PBRBuilder();
    const peach = C(0xf2dcc6), cream = C(0xf4ece0), gold = C(0xc9a24a), rmG = [0.3, 0.9], wood = C(0x5a2a1e), green = C(0x1f4a40), teal = C(0x1f7a78), coral = C(0xe57a6a);
    // the floor: the terrazzo
    F.quad([xi0, FY + 0.005, zi0], [xi0, FY + 0.005, zi1], [xi1, FY + 0.005, zi1], [xi1, FY + 0.005, zi0], C(0xffffff), [0.25, 0], [0, 1], [0, 0], [1, 0], [1, 1]);
    this.add(F, this.terrazzo, false, par);
    // the walls inside: peach over a darker dado, gold rails, fluted pilasters; the ceiling with a cove of light
    const wallIn = (ax, az, bx, bz, nx, nz) => {
      M.quadOut([ax, FY, az], [bx, FY, bz], [bx, FY + 1.0, bz], [ax, FY + 1.0, az], C(0xc89a7a), [0.6, 0], [nx, 0, nz]);
      M.quadOut([ax, FY + 1.0, az], [bx, FY + 1.0, bz], [bx, CY, bz], [ax, CY, az], peach, [0.85, 0], [nx, 0, nz]);
      M.quadOut([ax + nx * 0.02, CY - 0.5, az + nz * 0.02], [bx + nx * 0.02, CY - 0.5, bz + nz * 0.02], [bx + nx * 0.02, CY, bz + nz * 0.02], [ax + nx * 0.02, CY, az + nz * 0.02], teal, [0.7, 0], [nx, 0, nz]);
    };
    // (the front and back walls between the windows are the glass; only the sides, and the backs of the desk and bar)
    wallIn(xi0, zi1, xi0, zi0, 1, 0); wallIn(xi1, zi0, xi1, zi1, -1, 0);
    const ST = S.stair, sx1 = ST.x1 + ST.wall, sz1 = ST.z1 + ST.wall;
    { let a = xi0; for (const [p0, p1] of [S.poolDoors[0], [S.core.x0, sx1], S.poolDoors[1], [xi1, xi1]]) { if (p0 > a) wallIn(a, zi0, p0, zi0, 0, 1); a = p1; } }
    for (const [p0, p1] of S.poolDoors) M.quadOut([p0, FY + S.doorH, zi0], [p1, FY + S.doorH, zi0], [p1, CY, zi0], [p0, CY, zi0], peach, [0.85, 0], [0, 0, 1]);
    M.box(xi0, xi1, FY + 0.98, FY + 1.03, zi1 - 0.03, zi1, gold, rmG);
    for (const [ax, bx] of [[xi0, S.core.x0], [sx1, xi1]]) M.box(ax, bx, FY + 0.98, FY + 1.03, zi0, zi0 + 0.03, gold, rmG);
    // (the ceiling: all but over the stairs' shaft)
    for (const [ax, bx, az] of [[xi0, ST.x0 - ST.wall, zi0], [sx1, xi1, zi0], [ST.x0 - ST.wall, sx1, sz1]]) M.quadOut([ax, CY, az], [bx, CY, az], [bx, CY, zi1], [ax, CY, zi1], cream, [0.9, 0], [0, -1, 0]);
    // the cove round the chandelier: a step up in the ceiling, lit from its edge
    const cv = [751.0, 769.0, 931.6, 940.0];
    L.box(cv[0], cv[1], CY - 0.04, CY - 0.02, cv[2], cv[2] + 0.06, C(0xffe0b0), [0, 0]); L.box(cv[0], cv[1], CY - 0.04, CY - 0.02, cv[3] - 0.06, cv[3], C(0xffe0b0), [0, 0]);
    L.box(cv[0], cv[0] + 0.06, CY - 0.04, CY - 0.02, cv[2], cv[3], C(0xffe0b0), [0, 0]); L.box(cv[1] - 0.06, cv[1], CY - 0.04, CY - 0.02, cv[2], cv[3], C(0xffe0b0), [0, 0]);
    // the chandelier: three tiers of glowing rings on a brass stem
    const bq = S.banq;
    M.cyl(bq.x, bq.z, 0.04, 0.04, CY - 2.2, CY, gold, rmG, 8, false);
    for (const [r, dy] of [[1.4, 1.5], [1.0, 1.95], [0.6, 2.35]]) { for (let k = 0; k < 24; k++) { const a0 = k / 24 * TAU, a1 = (k + 1) / 24 * TAU; this.ringSeg(L, bq.x, bq.z, r, a0, a1, CY - dy, 0.16, C(0xfff0d0)); } M.cyl(bq.x, bq.z, r + 0.04, r + 0.04, CY - dy + 0.16, CY - dy + 0.2, gold, rmG, 24, false); }
    // the core's face: green marble, brass trim, the three lift doors (04x moves their leaves), dials over them
    const Cc = S.core, cz = Cc.z1;
    M.quadOut([Cc.x0, FY, cz], [Cc.x1, FY, cz], [Cc.x1, CY, cz], [Cc.x0, CY, cz], green, [0.15, 0.1], [0, 0, 1]);
    M.quadOut([Cc.x0, FY, Cc.z0], [Cc.x0, FY, cz], [Cc.x0, CY, cz], [Cc.x0, CY, Cc.z0], green, [0.15, 0.1], [-1, 0, 0]);
    // (and the stairs' shaft beside it, in the same marble: its door, EXIT over it, the plate beside it)
    const [d0, d1] = ST.door, DH = FY + ST.doorH;
    M.quadOut([Cc.x1, FY, cz], [d0, FY, cz], [d0, CY, cz], [Cc.x1, CY, cz], green, [0.15, 0.1], [0, 0, 1]);
    M.quadOut([d1, FY, cz], [sx1, FY, cz], [sx1, CY, cz], [d1, CY, cz], green, [0.15, 0.1], [0, 0, 1]);
    M.quadOut([d0, DH, cz], [d1, DH, cz], [d1, CY, cz], [d0, CY, cz], green, [0.15, 0.1], [0, 0, 1]);
    M.quadOut([sx1, FY, cz], [sx1, FY, zi0], [sx1, CY, zi0], [sx1, CY, cz], green, [0.15, 0.1], [1, 0, 0]);
    M.box(d0 - 0.08, d0, FY, DH + 0.08, cz, cz + 0.05, gold, rmG); M.box(d1, d1 + 0.08, FY, DH + 0.08, cz, cz + 0.05, gold, rmG); M.box(d0, d1, DH, DH + 0.08, cz, cz + 0.05, gold, rmG);
    M.box(Cc.x0 - 0.05, sx1 + 0.05, FY + 3.1, FY + 3.2, cz, cz + 0.06, gold, rmG);
    M.box(sx1, sx1 + 0.06, FY + 3.1, FY + 3.2, zi0, cz + 0.06, gold, rmG);
    this.liftLeaves = [];
    const Sg = new PBRBuilder();
    for (const lx of S.lifts) {
      M.box(lx - S.liftW / 2 - 0.12, lx + S.liftW / 2 + 0.12, FY, FY + 2.42, cz, cz + 0.05, gold, rmG);
      this.signQuad(Sg, 'dial', [lx - 0.45, FY + 2.55, cz + 0.06], [1, 0, 0], 0.9, 0.48);
      this.liftLeaves.push(this.leaves(lx, cz + 0.03, FY, par));
    }
    this.lobbyNeedles = S.lifts.map(lx => this.needle(lx, FY + 2.57, cz + 0.08, par));
    this.signQuad(Sg, 'exit', [(d0 + d1) / 2 - 0.4, DH + 0.2, cz + 0.02], [1, 0, 0], 0.8, 0.36);
    this.signQuad(Sg, 'stairs', [d1 + 0.22, FY + 1.42, cz + 0.02], [1, 0, 0], 0.6, 0.15);
    // the front desk: a long curve of dark wood with chrome bands, a marble top; the key wall behind; RECEPTION
    const D = S.desk;
    M.box(D.x0, D.x1, FY, FY + D.h - 0.04, D.z0, D.z1, wood, [0.4, 0.1]);
    for (const dy of [0.25, 0.5, 0.75]) M.box(D.x1, D.x1 + 0.015, FY + dy, FY + dy + 0.03, D.z0, D.z1, C(0xdfe4e8), [0.25, 0.9]);
    M.box(D.x0 - 0.1, D.x1 + 0.12, FY + D.h - 0.04, FY + D.h, D.z0 - 0.1, D.z1 + 0.1, C(0xefe6da), [0.15, 0]);
    for (const dz of [D.z0, D.z1]) M.cyl(D.x1 - 0.45, dz, 0.45, 0.45, FY, FY + D.h - 0.04, wood, [0.4, 0.1], 12, false);
    this.signQuad(Sg, 'keys', [xi0 + 0.02, FY + 1.2, (D.z0 + D.z1) / 2 + 2.5], [0, 0, -1], 5.0, 2.5);
    this.signQuad(Sg, 'reception', [xi0 + 0.03, FY + 3.85, (D.z0 + D.z1) / 2 + 2.4], [0, 0, -1], 4.8, 0.8);
    M.box(xi0, xi0 + 0.45, FY, FY + 1.0, D.z0 - 0.4, D.z1 + 0.4, wood, [0.4, 0.1]);
    // a bell, a lamp, the screens on the desk
    M.cyl(D.x1 - 0.1, D.z1 - 1.2, 0.05, 0.05, FY + D.h, FY + D.h + 0.04, gold, rmG, 10, true);
    for (const dz of [-1.6, 1.6]) M.box(D.x0 + 0.05, D.x0 + 0.1, FY + D.h, FY + D.h + 0.3, (D.z0 + D.z1) / 2 + dz - 0.25, (D.z0 + D.z1) / 2 + dz + 0.25, C(0x1a1a1e), [0.3, 0.2]);
    // the lounge: teal velvet sofas facing each other over black tables, coral armchairs at the ends
    for (const Lg of S.lounge) {
      M.box(Lg.x - 0.55, Lg.x + 0.55, FY, FY + 0.42, Lg.z - 0.35, Lg.z + 0.35, C(0x141414), [0.15, 0.1]);
      for (const s of [-1, 1]) {
        const z = Lg.z + s * 1.05;
        M.box(Lg.x - 0.75, Lg.x + 0.75, FY, FY + 0.42, z - 0.38, z + 0.38, teal, [0.9, 0]);
        M.box(Lg.x - 0.75, Lg.x + 0.75, FY + 0.42, FY + 0.88, z + s * 0.26, z + s * 0.38, teal, [0.9, 0]);
        for (const e of [-1, 1]) M.box(Lg.x + e * 0.75 - 0.12, Lg.x + e * 0.75 + 0.02 * e, FY + 0.42, FY + 0.62, z - 0.38, z + 0.38, teal, [0.9, 0]);
      }
      for (const s of [-1, 1]) { const x = Lg.x + s * 1.15; M.box(x - 0.36, x + 0.36, FY, FY + 0.42, Lg.z - 0.36, Lg.z + 0.36, coral, [0.9, 0]); M.box(x + s * 0.24, x + s * 0.36, FY + 0.42, FY + 0.92, Lg.z - 0.36, Lg.z + 0.36, coral, [0.9, 0]); }
    }
    // the round banquette under the chandelier, a palm in the middle of it
    M.cyl(bq.x, bq.z, bq.r, bq.r, FY, FY + 0.44, coral, [0.9, 0], 28, true); M.cyl(bq.x, bq.z, 0.75, 0.75, FY + 0.44, FY + 0.95, coral, [0.9, 0], 24, true);
    M.cyl(bq.x, bq.z, 0.5, 0.42, FY + 0.95, FY + 1.35, gold, rmG, 16, true);
    this.palm(M, bq.x, bq.z, FY + 1.35, 1.5);
    for (const [px, pz] of HT_PALMS) { M.cyl(px, pz, 0.32, 0.38, FY, FY + 0.6, gold, rmG, 14, true); this.palm(M, px, pz, FY + 0.6, 1.8); }
    // the bar: black lacquer with chrome bands, a pink glow under its top, the mirrored back bar full of bottles
    const Bb = S.bar;
    M.box(Bb.x0, Bb.x1, FY, FY + Bb.h - 0.05, Bb.z0, Bb.z1, C(0x141418), [0.2, 0.2]);
    for (const dy of [0.3, 0.55, 0.8]) M.box(Bb.x0 - 0.015, Bb.x0, FY + dy, FY + dy + 0.03, Bb.z0, Bb.z1, C(0xdfe4e8), [0.25, 0.9]);
    M.box(Bb.x0 - 0.12, Bb.x1 + 0.1, FY + Bb.h - 0.05, FY + Bb.h, Bb.z0 - 0.1, Bb.z1 + 0.1, C(0x1a1a1e), [0.1, 0.1]);
    L.box(Bb.x0 - 0.13, Bb.x0 - 0.11, FY + Bb.h - 0.12, FY + Bb.h - 0.07, Bb.z0, Bb.z1, C(0xff5a9a), [0, 0]);
    M.box(Bb.back, xi1, FY, FY + 2.3, Bb.z0 - 0.4, Bb.z1 + 0.4, C(0x2a1a14), [0.4, 0.1]);
    Gl.quad([Bb.back - 0.01, FY + 1.1, Bb.z1 + 0.3], [Bb.back - 0.01, FY + 1.1, Bb.z0 - 0.3], [Bb.back - 0.01, FY + 2.25, Bb.z0 - 0.3], [Bb.back - 0.01, FY + 2.25, Bb.z1 + 0.3], C(0xffffff), [0.02, 1]);
    const R = mulberry32(71), Bt = new PBRBuilder();
    for (const sy of [1.15, 1.7]) { M.box(Bb.back - 0.3, Bb.back, FY + sy - 0.04, FY + sy, Bb.z0 - 0.3, Bb.z1 + 0.3, C(0xdfe4e8), [0.25, 0.9]); for (let z = Bb.z0 - 0.2; z < Bb.z1 + 0.2; z += 0.15) Bt.cyl(Bb.back - 0.15, z, 0.035, 0.035, FY + sy, FY + sy + 0.26 + R() * 0.08, C(['#2a6a3a', '#8a2a1a', '#c8a050', '#e8e8f0', '#3a4a8a', '#c8602a'][Math.floor(R() * 6)]), [0.1, 0], 6, true); }
    this.signQuad(Sg, 'coral', [xi1 - 0.03, FY + 2.6, Bb.z0 + 0.4], [0, 0, 1], (Bb.z1 - Bb.z0) - 0.8, 2.2);
    for (const s of S.stools) { M.cyl(s.x, s.z, 0.03, 0.03, FY, FY + 0.72, C(0xdfe4e8), [0.25, 0.9], 6, false); M.cyl(s.x, s.z, 0.21, 0.21, FY + 0.72, FY + 0.8, coral, [0.85, 0], 14, true); }
    // the murals over the pool doors' sides of the back wall, sconces round the walls
    this.signMural = new PBRBuilder();
    for (const [x0, x1] of [[xi0 + 0.6, 747.6], [772.4, xi1 - 0.6]]) this.signMural.quad([x1, FY + 1.6, zi0 + 0.03], [x0, FY + 1.6, zi0 + 0.03], [x0, FY + 4.3, zi0 + 0.03], [x1, FY + 4.3, zi0 + 0.03], C(0xffffff), [0.8, 0], [1, 0], [0, 0], [0, 1], [1, 1]);
    this.add(this.signMural, this.muralM, false, par);
    for (const z of [928.5, 933.0, 937.5]) for (const [x, nx] of [[xi0, 1], [xi1, -1]]) { if (x === xi0 && z > 928 && z < 938.5) continue; this.sconce(L, M, x, z, nx, 0, FY + 2.6); }
    this.add(M, this.lobbyM, false, par);
    this.add(Bt, this.lobbyM, false, par);
    this.add(L, this.bulbM, false, par);
    this.add(Sg, this.inSign, false, par);
    const gm = this.add(Gl, new THREE.MeshStandardMaterial({ color: 0x8a8a90, metalness: 1, roughness: 0.08 }), false, par); void gm;
  },
  ringSeg(L, x, z, r, a0, a1, y, h, col) {
    const P = (a, yy) => [x + Math.cos(a) * r, yy, z + Math.sin(a) * r];
    L.quad(P(a0, y), P(a1, y), P(a1, y + h), P(a0, y + h), col, [0, 0]); L.quad(P(a1, y), P(a0, y), P(a0, y + h), P(a1, y + h), col, [0, 0]);
  },
  sconce(L, M, x, z, nx, nz, y) {
    M.box(x - Math.abs(nz) * 0.15 + (nx > 0 ? 0 : -0.04), x + Math.abs(nz) * 0.15 + (nx > 0 ? 0.04 : 0), y - 0.25, y + 0.25, z - Math.abs(nx) * 0.15, z + Math.abs(nx) * 0.15, C(0xc9a24a), [0.3, 0.9]);
    const cx = x + nx * 0.14;
    for (let k = 0; k < 6; k++) { const a0 = k / 6 * Math.PI, a1 = (k + 1) / 6 * Math.PI; L.tri([cx, y + 0.3, z], [cx + Math.cos(a0) * 0.16 * nx, y - 0.05, z + Math.cos(a0 + Math.PI / 2) * 0.16], [cx + Math.cos(a1) * 0.16 * nx, y - 0.05, z + Math.cos(a1 + Math.PI / 2) * 0.16], C(0xffe6c0), [0, 0]); }
  },
  palm(M, x, z, y, s) {
    const R = mulberry32(Math.floor(x * 31 + z * 7)), trunk = C(0x6a5040), leaf = C(0x2e6a32);
    M.cyl(x, z, 0.05 * s, 0.07 * s, y, y + 0.8 * s, trunk, [0.9, 0], 6, false);
    const ty = y + 0.8 * s;
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * TAU + R() * 0.3, l = (0.55 + R() * 0.25) * s, dx = Math.cos(a), dz = Math.sin(a), px = -dz * 0.09 * s, pz = dx * 0.09 * s;
      M.tri([x, ty, z], [x + dx * l * 0.55 + px, ty + 0.12 * s, z + dz * l * 0.55 + pz], [x + dx * l, ty - 0.18 * s, z + dz * l], leaf, [0.85, 0]);
      M.tri([x, ty, z], [x + dx * l, ty - 0.18 * s, z + dz * l], [x + dx * l * 0.55 - px, ty + 0.12 * s, z + dz * l * 0.55 - pz], leaf, [0.85, 0]);
      M.tri([x, ty, z], [x + dx * l, ty - 0.18 * s, z + dz * l], [x + dx * l * 0.55 + px, ty + 0.12 * s, z + dz * l * 0.55 + pz], leaf, [0.85, 0]);
      M.tri([x, ty, z], [x + dx * l * 0.55 - px, ty + 0.12 * s, z + dz * l * 0.55 - pz], [x + dx * l, ty - 0.18 * s, z + dz * l], leaf, [0.85, 0]);
    }
  },
  // a lift's two brass leaves (slid apart by setLift), on whichever floor; their group
  leaves(lx, z, y, par) {
    const r = this.sg.rect.liftdoor, w = HT.liftW / 2, h = 2.3, out = [];
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, s < 0 ? lerp(r[0], r[2], u) : lerp(r[2], r[0], u), lerp(r[1], r[3], v)); }
      const m = new THREE.Mesh(g, this.lobbyLeafM || (this.lobbyLeafM = new THREE.MeshStandardMaterial({ map: this.sg.tex, metalness: 0.85, roughness: 0.32, envMapIntensity: 1.3 })));
      m.position.set(lx + s * w / 2, y + h / 2, z); m.userData.x0 = lx + s * w / 2; m.userData.s = s; par.add(m); out.push(m);
    }
    return out;
  },
  needle(lx, y, z, par) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.36, 0.01).translate(0, 0.18, 0), new THREE.MeshBasicMaterial({ color: 0xf2d89a })); m.position.set(lx, y, z); par.add(m); return m; },
  // how far open (0..1) lift i's leaves are, on the lobby (floor 1) or the floor you're on
  setLift(i, open, upper) {
    const L = (upper ? this.upLeaves : this.liftLeaves)[i]; if (!L) return;
    for (const m of L) { m.position.x = m.userData.x0 + m.userData.s * open * HT.liftW * 0.48; m.visible = open < 0.98; }
  },
  // (the needle sweeps over the top of the dial from L on the left to 14 on the right)
  setDial(i, floor, upper) { const N = (upper ? this.upNeedles : this.lobbyNeedles)[i]; if (N) N.rotation.z = Math.PI / 2 - ((floor - 0.5) / 14) * Math.PI; },
  // ---------- upstairs: the corridor (built at its floor's height 0: 10zn moves the group) ----------
  corridor() {
    const S = HT, T = S.t, w = S.wall, H = S.hall, par = this.floor, CH = 2.9;
    const xi0 = T.x0 + w, xi1 = T.x1 - w;
    const F = new PBRBuilder(), M = new PBRBuilder(), L = new PBRBuilder(), Sg = new PBRBuilder();
    const cream = C(0xf2e8da), wood = C(0x5a2a1e), gold = C(0xc9a24a), rmG = [0.3, 0.9];
    F.quad([xi0, 0.004, H.z0], [xi0, 0.004, H.z1], [xi1, 0.004, H.z1], [xi1, 0.004, H.z0], C(0xffffff), [0.95, 0], [xi0 / 3.1, -H.z0 / 1.6], [xi0 / 3.1, -H.z1 / 1.6], [xi1 / 3.1, -H.z1 / 1.6], [xi1 / 3.1, -H.z0 / 1.6]);
    this.add(F, this.runner, false, par);
    // the walls: cream over a wood dado with a rail (the south wall open where your door is); the ceiling, round
    // lights down it
    const dr = S.roomDoor, ST = S.stair, [sd0, sd1] = ST.door;
    for (const [z, nz] of [[H.z0, 1], [H.z1, -1]]) {
      const runs = nz > 0 ? [[xi0, sd0], [sd1, xi1]] : [[xi0, dr.x0], [dr.x1, xi1]];
      for (const [a, b] of runs) {
        M.quadOut([a, 0, z], [b, 0, z], [b, 0.9, z], [a, 0.9, z], C(0x8a5a40), [0.6, 0], [0, 0, nz]);
        M.quadOut([a, 0.9, z], [b, 0.9, z], [b, CH, z], [a, CH, z], cream, [0.9, 0], [0, 0, nz]);
        M.box(a, b, 0.88, 0.94, z + (nz > 0 ? 0 : -0.03), z + (nz > 0 ? 0.03 : 0), gold, rmG);
      }
    }
    // (over your door, and its jambs through the wall)
    M.quadOut([dr.x0, 2.15, H.z1], [dr.x1, 2.15, H.z1], [dr.x1, CH, H.z1], [dr.x0, CH, H.z1], cream, [0.9, 0], [0, 0, -1]);
    M.quadOut([dr.x0, 0, H.z1], [dr.x0, 0, H.z1 + 0.15], [dr.x0, 2.15, H.z1 + 0.15], [dr.x0, 2.15, H.z1], cream, [0.9, 0], [1, 0, 0]);
    M.quadOut([dr.x1, 0, H.z1], [dr.x1, 0, H.z1 + 0.15], [dr.x1, 2.15, H.z1 + 0.15], [dr.x1, 2.15, H.z1], cream, [0.9, 0], [-1, 0, 0]);
    M.quadOut([dr.x0, 2.15, H.z1], [dr.x1, 2.15, H.z1], [dr.x1, 2.15, H.z1 + 0.15], [dr.x0, 2.15, H.z1 + 0.15], cream, [0.9, 0], [0, -1, 0]);
    // (over the door to the stairs, and its jambs through the wall)
    M.quadOut([sd0, ST.doorH, H.z0], [sd1, ST.doorH, H.z0], [sd1, CH, H.z0], [sd0, CH, H.z0], cream, [0.9, 0], [0, 0, 1]);
    M.quadOut([sd0, 0, H.z0 - 0.15], [sd0, 0, H.z0], [sd0, ST.doorH, H.z0], [sd0, ST.doorH, H.z0 - 0.15], cream, [0.9, 0], [1, 0, 0]);
    M.quadOut([sd1, 0, H.z0 - 0.15], [sd1, 0, H.z0], [sd1, ST.doorH, H.z0], [sd1, ST.doorH, H.z0 - 0.15], cream, [0.9, 0], [-1, 0, 0]);
    M.quadOut([sd0, ST.doorH, H.z0 - 0.15], [sd1, ST.doorH, H.z0 - 0.15], [sd1, ST.doorH, H.z0], [sd0, ST.doorH, H.z0], cream, [0.9, 0], [0, -1, 0]);
    M.box(sd0 - 0.06, sd1 + 0.06, ST.doorH, ST.doorH + 0.07, H.z0, H.z0 + 0.05, gold, rmG);
    M.quadOut([xi0, 0, H.z1], [xi0, 0, H.z0], [xi0, CH, H.z0], [xi0, CH, H.z1], cream, [0.9, 0], [1, 0, 0]);
    M.quadOut([xi1, 0, H.z0], [xi1, 0, H.z1], [xi1, CH, H.z1], [xi1, CH, H.z0], cream, [0.9, 0], [-1, 0, 0]);
    M.quadOut([xi0, CH, H.z0], [xi1, CH, H.z0], [xi1, CH, H.z1], [xi0, CH, H.z1], C(0xf8f2e8), [0.9, 0], [0, -1, 0]);
    for (let x = xi0 + 2.6; x < xi1 - 1; x += 5.2) L.cyl(x, (H.z0 + H.z1) / 2, 0.22, 0.22, CH - 0.03, CH - 0.01, C(0xfff0d8), [0, 0], 14, true);
    // the doors: the sea side's eight, the city side's six; numbers on brass plates (the floor's, 10zn writes them)
    this.doorSpots = [];
    for (let i = 0; i < S.south.n; i++) { const R0 = htSouthRoom(i); this.doorSpots.push({ x: R0.x0 + 0.45 + 0.475, z: H.z1, nz: -1, n: i + 1, mine: i === S.room.i }); }
    const nr = [[xi0, S.core.x0], [ST.x1 + ST.wall, xi1]]; let k = 9;
    for (const [a, b] of nr) { const wd = (b - a) / 3; for (let j = 0; j < 3; j++) this.doorSpots.push({ x: a + wd * j + wd / 2, z: H.z0, nz: 1, n: k++ }); }
    for (const d of this.doorSpots) {
      // (the brass trim over each door, yours too; the leaf and its handle on the others: yours is a real door)
      M.box(d.x - 0.56, d.x + 0.56, 2.15, 2.22, d.z + (d.nz > 0 ? 0 : -0.05), d.z + (d.nz > 0 ? 0.05 : 0), gold, rmG);
      if (d.mine) continue;
      M.box(d.x - 0.5, d.x + 0.5, 0, 2.15, d.z + (d.nz > 0 ? 0 : -0.04), d.z + (d.nz > 0 ? 0.04 : 0), wood, [0.45, 0.05]);
      M.box(d.x + 0.36, d.x + 0.42, 0.98, 1.04, d.z + (d.nz > 0 ? 0.04 : -0.07), d.z + (d.nz > 0 ? 0.07 : -0.04), gold, rmG);
    }
    // the room numbers: one canvas for the floor (10zn writes it: numbers()): a plate by each door and the number
    // on the door itself, and the sign facing the lifts with the way to the rooms
    const [nc, ng] = this.canvas(2048, 192); this.numC = nc; this.numG = ng; this.numTex = this.tex(nc);
    this.numM = new THREE.MeshBasicMaterial({ map: this.numTex });
    const NB = new PBRBuilder();
    this.doorSpots.forEach((d, j) => {
      const uv = this.numUV(j), z = d.z + 0.012 * d.nz;
      this.plate(NB, d.x + 0.75 * (d.nz > 0 ? 1 : -1), 1.44, z, 0.36, 0.18, d.nz, uv);
      if (!d.mine) this.plate(NB, d.x, 1.52, d.z + 0.046 * d.nz, 0.3, 0.15, d.nz, uv);
    });
    const sx = (S.lifts[0] + S.lifts[2]) / 2 - 1.9, sz = H.z1 - 0.012;
    this.plate(NB, sx, 1.86, sz, 1.4, 0.175, -1, [0, 0.5, 0, 2 / 3]); this.plate(NB, sx, 1.62, sz, 1.4, 0.175, -1, [0.5, 1, 0, 2 / 3]);
    this.add(NB, this.numM, false, par);
    // the lifts upstairs: brass leaves in the core's face, dials over them; EXIT at both ends
    const cz = H.z0 + 0.02;
    this.upLeaves = S.lifts.map(lx => { M.box(lx - S.liftW / 2 - 0.12, lx + S.liftW / 2 + 0.12, 0, 2.42, H.z0, H.z0 + 0.04, gold, rmG); return this.leaves(lx, cz + 0.02, 0, par); });
    for (const lx of S.lifts) this.signQuad(Sg, 'dial', [lx - 0.4, 2.48, cz + 0.05], [1, 0, 0], 0.8, 0.42);
    this.upNeedles = S.lifts.map(lx => this.needle(lx, 2.49, cz + 0.07, par));
    // EXIT over the door to the stairs, the plate beside it
    this.signQuad(Sg, 'exit', [(sd0 + sd1) / 2 - 0.4, ST.doorH + 0.16, H.z0 + 0.02], [1, 0, 0], 0.8, 0.36);
    this.signQuad(Sg, 'stairs', [sd1 + 0.2, 1.4, H.z0 + 0.012], [1, 0, 0], 0.6, 0.15);
    this.add(M, this.hallM, false, par);
    this.add(L, this.bulbM, false, par);
    this.add(Sg, this.inSign, false, par);
  },
  // a slot of the numbers canvas: door j's plate (16 along the top third)
  numUV(j) { return [j / 16, (j + 1) / 16, 2 / 3, 1]; },
  // a quad in the plane z facing nz (the corridor side), its texture the right way round from there
  plate(B, x, y, z, w, h, nz, uv) {
    const [u0, u1, v0, v1] = uv, L = x - 0.5 * w * nz, R = x + 0.5 * w * nz;
    B.quad([L, y, z], [R, y, z], [R, y + h, z], [L, y + h, z], C(0xffffff), [0.4, 0.6], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  },
  // the room numbers for floor n: brass plates with dark numbers, and the way to the rooms from the lifts
  numbers(n) {
    const g = this.numG, W = 128;
    g.clearRect(0, 0, 2048, 192);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    this.doorSpots.forEach((d, j) => {
      g.fillStyle = '#c9a24a'; g.fillRect(j * W, 0, W, 64); g.fillStyle = '#e8c870'; g.fillRect(j * W + 4, 4, W - 8, 3);
      g.fillStyle = '#2a1a0c'; g.font = '700 46px Georgia, serif'; g.fillText(String(n * 100 + d.n), j * W + W / 2, 35);
    });
    // (the sign: rooms west of the lifts on the left, east on the right, as ranges)
    const ranges = L => { const a = L.map(d => n * 100 + d.n).sort((p, q) => p - q), out = []; for (const v of a) { const r = out[out.length - 1]; if (r && v === r[1] + 1) r[1] = v; else out.push([v, v]); } return out.map(([p, q]) => p === q ? String(p) : `${p}–${q}`).join('  ·  '); };
    const mid = 760, west = this.doorSpots.filter(d => d.x < mid), east = this.doorSpots.filter(d => d.x >= mid);
    // (facing the sign from the lifts, west is on your right: the arrow points the way, at that end)
    for (const [k, txt, dir] of [[0, ranges(west), 1], [1, ranges(east), -1]]) {
      const x0 = k * 1024;
      g.fillStyle = '#1f3a3a'; g.fillRect(x0, 64, 1024, 128); g.fillStyle = '#c9a24a'; g.fillRect(x0 + 6, 70, 1012, 4); g.fillRect(x0 + 6, 182, 1012, 4);
      const ax = dir > 0 ? x0 + 950 : x0 + 74; g.beginPath(); g.moveTo(ax + 30 * dir, 128); g.lineTo(ax - 22 * dir, 96); g.lineTo(ax - 22 * dir, 160); g.closePath(); g.fillStyle = '#f2d89a'; g.fill();
      g.fillStyle = '#f2d89a'; g.font = '700 56px Georgia, serif'; g.fillText(txt, x0 + 512 - dir * 30, 130);
    }
    this.numTex.needsUpdate = true;
  },
  // ---------- the stairs: the shaft from the lobby floor to the roof, built whole (it's only seen from inside); the
  // landings, the half-landings, the flights with a guard down the well between them and a rail on the wall, the
  // floor painted big on the wall by each door, a light over each door and each half-landing; the doors (one
  // instance a floor: 10zn swings the one you walk up to) ----------
  stairs() {
    const S = HT, ST = S.stair, FY = S.FY, par = this.inside, top = htTop(), sw = ST.wall, [d0, d1] = ST.door;
    const x0 = ST.x0, x1 = ST.x1, z0 = ST.z0, z1 = ST.z1, zL = z1 - ST.land, rm = [0.9, 0];
    const W = new PBRBuilder(), K = new PBRBuilder(), Lt = new PBRBuilder(), Nb = new PBRBuilder(), Sg = new PBRBuilder(), Rl = { p: [], c: [] };
    const cream = C(0xece4d4), coral = C(0xe57a6a), conc = C(0xa8a296), nose = C(0x34363a), under = C(0xd6cfc2), steel = C(0x1f4a46), brass = C(0xc9a24a), grey = C(0x8a8e8c), brassA = [0.79, 0.64, 0.29], greyA = [0.54, 0.56, 0.55];
    // the four walls, cream all the way up (the south one round the doorways: their reveals through the wall)
    W.quadOut([x0, FY, z1], [x0, FY, z0], [x0, top, z0], [x0, top, z1], cream, rm, [1, 0, 0]);
    W.quadOut([x1, FY, z0], [x1, FY, z1], [x1, top, z1], [x1, top, z0], cream, rm, [-1, 0, 0]);
    W.quadOut([x0, FY, z0], [x1, FY, z0], [x1, top, z0], [x0, top, z0], cream, rm, [0, 0, 1]);
    W.quadOut([x0, FY, z1], [d0, FY, z1], [d0, top, z1], [x0, top, z1], cream, rm, [0, 0, -1]);
    W.quadOut([d1, FY, z1], [x1, FY, z1], [x1, top, z1], [d1, top, z1], cream, rm, [0, 0, -1]);
    W.quadOut([x0, top - 0.02, z0], [x1, top - 0.02, z0], [x1, top - 0.02, z1], [x0, top - 0.02, z1], under, rm, [0, -1, 0]);
    // (the floor numbers: a canvas of them, one slot a floor)
    const [nc, ng] = this.canvas(2048, 512), slot = n => { const j = n - 1, cx = (j % 8) * 256, cy = Math.floor(j / 8) * 256; return [cx / 2048, (cx + 256) / 2048, 1 - (cy + 256) / 512, 1 - cy / 512]; };
    ng.textAlign = 'center'; ng.textBaseline = 'middle';
    for (let n = 1; n <= S.floors; n++) {
      const j = n - 1, cx = (j % 8) * 256, cy = Math.floor(j / 8) * 256;
      ng.fillStyle = '#e57a6a'; ng.font = '700 168px Arial, sans-serif'; ng.fillText(n === 1 ? 'L' : String(n), cx + 128, cy + 104);
      ng.fillStyle = '#5a5248'; ng.font = '700 30px Arial, sans-serif'; ng.fillText(n === 1 ? 'LOBBY · EXIT' : `ROOMS ${n}01–${n}14`, cx + 128, cy + 222);
    }
    this.stNumM = new THREE.MeshBasicMaterial({ map: this.tex(nc), transparent: true, alphaTest: 0.05, color: 0xd8d8d8 });
    for (let n = 1; n <= S.floors; n++) {
      const y = htFloorY(n), yN = n < S.floors ? htFloorY(n + 1) : top;
      // the wall over the door, the doorway's reveal
      W.quadOut([d0, y + ST.doorH, z1], [d1, y + ST.doorH, z1], [d1, yN, z1], [d0, yN, z1], cream, rm, [0, 0, -1]);
      W.quadOut([d0, y, z1], [d0, y, z1 + sw], [d0, y + ST.doorH, z1 + sw], [d0, y + ST.doorH, z1], cream, rm, [1, 0, 0]);
      W.quadOut([d1, y, z1], [d1, y, z1 + sw], [d1, y + ST.doorH, z1 + sw], [d1, y + ST.doorH, z1], cream, rm, [-1, 0, 0]);
      W.quadOut([d0, y + ST.doorH, z1], [d1, y + ST.doorH, z1], [d1, y + ST.doorH, z1 + sw], [d0, y + ST.doorH, z1 + sw], cream, rm, [0, -1, 0]);
      W.box(d0 - 0.06, d1 + 0.06, y + ST.doorH, y + ST.doorH + 0.06, z1 - 0.04, z1, grey, [0.5, 0.5]);
      // a coral band round the landing, the floor big on the wall beside the door, a light over it
      for (const [a, b] of [[x0, d0], [d1, x1]]) W.box(a, b, y + 1.0, y + 1.1, z1 - 0.012, z1, coral, [0.8, 0]);
      W.box(x0, x0 + 0.012, y + 1.0, y + 1.1, zL, z1, coral, [0.8, 0]); W.box(x1 - 0.012, x1, y + 1.0, y + 1.1, zL, z1, coral, [0.8, 0]);
      const [u0, u1, v0, v1] = slot(n), ncx = (d1 + x1) / 2, nx0 = ncx - 0.42, nx1 = ncx + 0.42, ny0 = y + 1.2, ny1 = ny0 + (nx1 - nx0);
      Nb.quad([nx1, ny0, z1 - 0.014], [nx0, ny0, z1 - 0.014], [nx0, ny1, z1 - 0.014], [nx1, ny1, z1 - 0.014], C(0xffffff), [0.9, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
      Lt.box((d0 + d1) / 2 - 0.18, (d0 + d1) / 2 + 0.18, y + ST.doorH + 0.22, y + ST.doorH + 0.34, z1 - 0.1, z1, C(0xfff4e0), [0, 0]);
      // the landing: its floor, the underside, the edge facing the flights
      K.quadOut([x0, y + 0.012, zL], [x1, y + 0.012, zL], [x1, y + 0.012, z1], [x0, y + 0.012, z1], conc, [0.85, 0], [0, 1, 0]);
      if (n > 1) {
        K.quadOut([x0, y - 0.25, zL], [x1, y - 0.25, zL], [x1, y - 0.25, z1], [x0, y - 0.25, z1], under, rm, [0, -1, 0]);
        K.quadOut([x0, y - 0.25, zL], [x1, y - 0.25, zL], [x1, y + 0.012, zL], [x0, y + 0.012, zL], conc, [0.85, 0], [0, 0, -1]);
      }
      if (n === S.floors) {
        // (the top: a rail across where the next flight would go)
        K.box(ST.well[1], x1, y + 0.012, y + 1.0, zL - 0.06, zL - 0.02, steel, [0.5, 0.4]);
        this.tube(Rl, [ST.well[1], y + 1.02, zL - 0.04], [x1, y + 1.02, zL - 0.04], 0.03, brassA);
        continue;
      }
      // the half-landing at the back: its floor, underside and edge, a light over it on the back wall
      const yB = htFloorY(n + 1), ym = (y + yB) / 2, zM = z0 + ST.mid[n === 1 ? 0 : 1];
      K.quadOut([x0, ym + 0.012, z0], [x1, ym + 0.012, z0], [x1, ym + 0.012, zM], [x0, ym + 0.012, zM], conc, [0.85, 0], [0, 1, 0]);
      K.quadOut([x0, ym - 0.25, z0], [x1, ym - 0.25, z0], [x1, ym - 0.25, zM], [x0, ym - 0.25, zM], under, rm, [0, -1, 0]);
      K.quadOut([x0, ym - 0.25, zM], [x1, ym - 0.25, zM], [x1, ym + 0.012, zM], [x0, ym + 0.012, zM], conc, [0.85, 0], [0, 0, 1]);
      Lt.box((x0 + x1) / 2 - 0.18, (x0 + x1) / 2 + 0.18, ym + 2.25, ym + 2.37, z0, z0 + 0.1, C(0xfff4e0), [0, 0]);
    }
    // the flights: each step's riser and tread (a dark nosing on its edge), the underside, the side to the well
    // with the guard over it (a brass rail along its top), a rail on the wall
    for (const F of ST.flights) {
      const n = F.nR, dz = (F.zB - F.zA) / n, dy = (F.yB - F.yA) / n, sg = Math.sign(dz);
      const wellX = F.x0 === ST.well[1] ? F.x0 : F.x1, wallX = F.x0 === ST.well[1] ? F.x1 : F.x0, inX = Math.sign(wallX - wellX);
      for (let i = 0; i < n; i++) {
        const za = F.zA + i * dz, zb = za + dz, ya = F.yA + i * dy, yb = ya + dy;
        K.quadOut([F.x0, ya, za], [F.x1, ya, za], [F.x1, yb, za], [F.x0, yb, za], conc, [0.85, 0], [0, 0, -sg]);
        K.quadOut([F.x0, yb, za], [F.x1, yb, za], [F.x1, yb, zb], [F.x0, yb, zb], conc, [0.85, 0], [0, 1, 0]);
        K.box(F.x0, F.x1, yb, yb + 0.004, Math.min(za, za + sg * 0.05), Math.max(za, za + sg * 0.05), nose, [0.6, 0.1]);
      }
      // (the underside: under the steps, a straight slope)
      const ua = F.yA - 0.22, ub = F.yB - 0.22;
      K.quadOut([F.x0, ua, F.zA], [F.x1, ua, F.zA], [F.x1, ub, F.zB], [F.x0, ub, F.zB], under, rm, [0, -1, 0]);
      // (the guard over the well: a steel panel from the underside to a metre over the nosings, both faces)
      const ga = F.yA + dy + 0.92, gb = F.yB + 0.92;
      for (const o of [-1, 1]) K.quadOut([wellX + o * 0.015, ua, F.zA], [wellX + o * 0.015, ub, F.zB], [wellX + o * 0.015, gb, F.zB], [wellX + o * 0.015, ga, F.zA], steel, [0.55, 0.4], [o, 0, 0]);
      K.quadOut([wellX - 0.015, ga, F.zA], [wellX + 0.015, ga, F.zA], [wellX + 0.015, gb, F.zB], [wellX - 0.015, gb, F.zB], steel, [0.55, 0.4], [0, 1, 0]);
      this.tube(Rl, [wellX + inX * 0.02, ga + 0.05, F.zA], [wellX + inX * 0.02, gb + 0.05, F.zB], 0.028, brassA);
      // (the rail on the wall, on its brackets)
      const rx = wallX - inX * 0.07;
      this.tube(Rl, [rx, F.yA + dy + 0.86, F.zA], [rx, F.yB + 0.86, F.zB], 0.022, greyA);
      for (const t of [0.15, 0.85]) { const z = F.zA + (F.zB - F.zA) * t, y = lerp(F.yA + dy, F.yB, t) + 0.86; K.box(Math.min(wallX, rx), Math.max(wallX, rx), y - 0.03, y - 0.01, z - 0.02, z + 0.02, grey, [0.5, 0.5]); }
    }
    // the closet under the lobby's flights: its front and side, a door in it
    {
      const F = ST.flights[1], ym = F.yA, zM = z0 + ST.mid[0], wx = ST.well[0];
      K.quadOut([x0, FY, zL], [wx, FY, zL], [wx, F.yB - 0.22, zL], [x0, F.yB - 0.22, zL], cream, rm, [0, 0, 1]);
      K.quadOut([wx, FY, z0], [wx, FY, zM], [wx, ym - 0.25, zM], [wx, ym - 0.25, z0], cream, rm, [1, 0, 0]);
      K.quadOut([wx, FY, zM], [wx, FY, zL], [wx, F.yB - 0.22, zL], [wx, ym - 0.22, zM], cream, rm, [1, 0, 0]);
      K.box(x0 + 0.3, x0 + 1.2, FY, FY + 2.0, zL, zL + 0.03, grey, [0.6, 0.3]);
      K.box(x0 + 1.05, x0 + 1.12, FY + 0.95, FY + 1.05, zL + 0.03, zL + 0.06, C(0xd8dcde), [0.3, 0.9]);
    }
    // EXIT over the lobby's door, on the stairs' side
    this.signQuad(Sg, 'exit', [(d0 + d1) / 2 + 0.4, FY + ST.doorH + 0.42, z1 - 0.02], [-1, 0, 0], 0.8, 0.36);
    this.add(W, this.stairM, false, par); this.add(K, this.stairM, false, par);
    this.add(Lt, this.bulbM, false, par); this.add(Nb, this.stNumM, false, par); this.add(Sg, this.inSign, false, par);
    // (the rails: a lit metal, so they need their normals: without, the light on them comes out NaN and the bloom
    // spreads it over the whole picture)
    const rails = this.vMesh(Rl, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.4 }), par);
    rails.geometry.computeVertexNormals();
    // the doors: wood on the corridor's (and the lobby's) side, painted steel with a push bar on the stairs' side;
    // hinged at the west jamb (the lobby's opens out into the lobby, the rest into the stairs, flat to the wall)
    const D = new PBRBuilder(), wd = d1 - d0 - 0.02;
    D.box(0.01, wd, 0.01, ST.doorH - 0.01, 0, 0.026, C(0x5a2a1e), [0.45, 0.05]);
    D.box(0.01, wd, 0.01, ST.doorH - 0.01, -0.026, 0, C(0x6a7472), [0.6, 0.3]);
    D.box(wd - 0.24, wd - 0.1, 0.95, 1.3, 0.026, 0.032, brass, [0.3, 0.9]);
    D.box(0.14, wd - 0.12, 0.98, 1.03, -0.085, -0.06, C(0xd8dcde), [0.3, 0.9]);
    for (const x of [0.14, wd - 0.16]) D.box(x, x + 0.04, 0.96, 1.05, -0.06, -0.026, C(0xd8dcde), [0.3, 0.9]);
    this.stairDoors = new THREE.InstancedMesh(D.build(), this.hallM, S.floors);
    this.stairDoors.frustumCulled = false; this.stairDoors.receiveShadow = true;
    par.add(this.stairDoors);
    for (let n = 1; n <= S.floors; n++) this.setStairDoor(n, 0);
  },
  // floor n's door to the stairs, open t (0 shut, 1 open)
  setStairDoor(n, t) {
    if (!this.stairDoors) return;
    const ST = HT.stair, a = (n === 1 ? -1 : 1) * 1.55 * smooth01(t), m = _htM;
    m.makeRotationY(a); m.setPosition(ST.door[0] + 0.01, htFloorY(n), ST.z1 + ST.wall / 2);
    this.stairDoors.setMatrixAt(n - 1, m); this.stairDoors.instanceMatrix.needsUpdate = true;
  },
  // ---------- your room (at its floor's height 0) ----------
  room() {
    const S = HT, Rm = S.rm, par = this.floor, CH = 2.85, H = S.hall;
    const F = new PBRBuilder(), M = new PBRBuilder(), Tl = new PBRBuilder(), L = new PBRBuilder(), Gl = new PBRBuilder(), Sg = new PBRBuilder();
    const wall = C(0xf4eee4), feature = C(0x2a8a8a), wood = C(0x6a4430), white = C(0xf8f8f4), coral = C(0xe88a7a), gold = C(0xc9a24a), rmG = [0.3, 0.9];
    const x0 = Rm.x0, x1 = Rm.x1, z0 = Rm.z0, z1 = Rm.z1, bX = Rm.bathX, bZ = Rm.bathZ;
    // the floor (carpet; tiles in the bathroom), the ceiling
    F.quad([x0, 0.006, z0], [x0, 0.006, z1], [x1, 0.006, z1], [x1, 0.006, z0], C(0xffffff), [0.95, 0]);
    this.add(F, this.roomCarpet, false, par);
    Tl.quad([bX, 0.01, z0], [bX, 0.01, bZ], [x1, 0.01, bZ], [x1, 0.01, z0], C(0xffffff), [0.3, 0]);
    // the bathroom's walls tiled to the ceiling
    Tl.quadOut([x1, 0, z0], [bX, 0, z0], [bX, CH, z0], [x1, CH, z0], C(0xffffff), [0.3, 0], [0, 0, 1]);
    Tl.quadOut([x1, 0, bZ - 0.12], [x1, 0, z0], [x1, CH, z0], [x1, CH, bZ - 0.12], C(0xffffff), [0.3, 0], [-1, 0, 0]);
    Tl.quadOut([bX + 0.12, 0, z0], [bX + 0.12, 0, bZ - 0.12], [bX + 0.12, CH, bZ - 0.12], [bX + 0.12, CH, z0], C(0xffffff), [0.3, 0], [1, 0, 0]);
    Tl.quadOut([bX + 0.12, 0, bZ - 0.12], [x1, 0, bZ - 0.12], [x1, CH, bZ - 0.12], [bX + 0.12, CH, bZ - 0.12], C(0xffffff), [0.3, 0], [0, 0, -1]);
    this.add(Tl, this.tiles, false, par);
    M.quadOut([x0, CH, z0], [x1, CH, z0], [x1, CH, z1], [x0, CH, z1], C(0xfaf6f0), [0.9, 0], [0, -1, 0]);
    // the walls: the corridor side (the door in it), the sides (teal behind the bed), the glass side's piers
    const dr = S.roomDoor;
    M.quadOut([dr.x0, 0, z0], [x0, 0, z0], [x0, CH, z0], [dr.x0, CH, z0], wall, [0.9, 0], [0, 0, 1]);
    M.quadOut([bX, 0, z0], [dr.x1, 0, z0], [dr.x1, CH, z0], [bX, CH, z0], wall, [0.9, 0], [0, 0, 1]);
    M.quadOut([dr.x1, 2.15, z0], [dr.x0, 2.15, z0], [dr.x0, CH, z0], [dr.x1, CH, z0], wall, [0.9, 0], [0, 0, 1]);
    M.quadOut([x0, 0, z0], [x0, 0, z1], [x0, CH, z1], [x0, CH, z0], wall, [0.9, 0], [1, 0, 0]);
    M.quadOut([x1, 0, z1], [x1, 0, bZ], [x1, CH, bZ], [x1, CH, z1], feature, [0.9, 0], [-1, 0, 0]);
    // the bathroom's outside faces, its doorway
    M.quadOut([bX, 0, bZ - 1.05], [bX, 0, z0], [bX, CH, z0], [bX, CH, bZ - 1.05], wall, [0.9, 0], [-1, 0, 0]);
    M.quadOut([bX, 2.15, bZ], [bX, 2.15, bZ - 1.05], [bX, CH, bZ - 1.05], [bX, CH, bZ], wall, [0.9, 0], [-1, 0, 0]);
    M.quadOut([bX, 0, bZ], [x1, 0, bZ], [x1, CH, bZ], [bX, CH, bZ], wall, [0.9, 0], [0, 0, 1]);
    // the glass wall: piers either end, the frames, the glass (the slider moves: 10zn); sheer curtains drawn back
    const sl = S.slider, gz = z1 + 0.05;
    M.quadOut([x0, 0, z1], [x1, 0, z1], [x1, 0.05, z1], [x0, 0.05, z1], wall, [0.9, 0], [0, 0, -1]);
    for (const [a, b] of [[x0, x0 + 0.22], [x1 - 0.22, x1]]) M.box(a, b, 0, CH, z1 - 0.02, gz + 0.3, wall, [0.9, 0]);
    for (const x of [x0 + 0.22, sl.x0, sl.x1, x1 - 0.22]) M.box(x - 0.03, x + 0.03, 0, CH, gz - 0.03, gz + 0.03, C(0x2a2a2e), [0.4, 0.6]);
    M.box(x0, x1, CH - 0.25, CH, gz - 0.04, gz + 0.04, C(0x2a2a2e), [0.4, 0.6]);
    for (const [a, b] of [[x0 + 0.25, sl.x0 - 0.03], [sl.x1 + 0.03, x1 - 0.25]]) Gl.quad([a, 0.05, gz], [b, 0.05, gz], [b, CH - 0.25, gz], [a, CH - 0.25, gz], C(0xffffff), [0.05, 0]);
    this.sliderG = new THREE.Mesh(new THREE.PlaneGeometry(sl.x1 - sl.x0 - 0.06, CH - 0.3), this.glass); this.sliderG.position.set((sl.x0 + sl.x1) / 2, (CH - 0.3) / 2 + 0.05, gz + 0.06); this.sliderG.renderOrder = 2; par.add(this.sliderG);
    this.sliderX0 = this.sliderG.position.x;
    const sheer = C(0xf4f0e8);
    for (const [a, b] of [[x0 + 0.25, x0 + 0.85], [x1 - 0.85, x1 - 0.25]]) for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, zz = gz - 0.12 - (k % 2) * 0.06; M.quad([lerp(a, b, t0), 0.08, zz], [lerp(a, b, t1), 0.08, gz - 0.12 - ((k + 1) % 2) * 0.06], [lerp(a, b, t1), CH - 0.1, gz - 0.12 - ((k + 1) % 2) * 0.06], [lerp(a, b, t0), CH - 0.1, zz], sheer, [0.95, 0]); }
    // the door: wood with a lock (its light: 10zn), hinged on its west side
    // (hinged on its east side: it swings in against the passage, clear of the closet)
    const dg = new THREE.BoxGeometry(dr.x1 - dr.x0 - 0.04, 2.12, 0.05).translate(-(dr.x1 - dr.x0 - 0.04) / 2, 1.06, 0);
    this.door = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ color: 0x5a2a1e, roughness: 0.45 })); this.door.position.set(dr.x1 - 0.02, 0, H.z1 + 0.04); par.add(this.door);
    { const NB = new PBRBuilder(), j = this.doorSpots.findIndex(d => d.mine); this.plate(NB, -(dr.x1 - dr.x0 - 0.04) / 2, 1.52, -0.03, 0.3, 0.15, -1, this.numUV(j)); this.door.add(new THREE.Mesh(NB.build(), this.numM)); }
    this.lockLight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); this.lockLight.position.set(dr.x0 + 0.1, 1.18, H.z1 - 0.01); par.add(this.lockLight);
    // the bed: headboard on the teal wall, a white duvet, pillows, a coral throw across the foot
    const B = Rm.bed, bm = (B.z0 + B.z1) / 2;
    M.box(B.x0, B.x1, 0, 0.3, B.z0, B.z1, wood, [0.5, 0]); M.box(B.x0 + 0.02, B.x1 - 0.02, 0.3, 0.58, B.z0 + 0.02, B.z1 - 0.02, white, [0.95, 0]);
    M.box(x1 - 0.08, x1, 0.3, 1.35, B.z0 - 0.15, B.z1 + 0.15, C(0x1f6a6a), [0.9, 0]);
    for (const dz of [-0.45, 0.45]) M.box(x1 - 0.55, x1 - 0.12, 0.58, 0.78, bm + dz - 0.38, bm + dz + 0.38, white, [0.95, 0]);
    M.box(B.x0 + 0.05, B.x0 + 0.6, 0.58, 0.62, B.z0 - 0.02, B.z1 + 0.02, coral, [0.95, 0]);
    // the nightstands with lamps (lit with the room), the phone on the near one
    for (const n of Rm.night) { M.box(n.x - 0.22, n.x + 0.22, 0, 0.58, n.z - 0.22, n.z + 0.22, wood, [0.5, 0]); M.cyl(n.x, n.z, 0.05, 0.05, 0.58, 0.85, gold, rmG, 8, false); L.cyl(n.x, n.z, 0.16, 0.12, 0.85, 1.08, C(0xfff2d8), [0, 0], 12, true); }
    const ph = Rm.night[0]; M.box(ph.x - 0.18, ph.x - 0.02, 0.58, 0.64, ph.z - 0.1, ph.z + 0.1, C(0x1a1a1e), [0.4, 0.1]);
    // the dresser with the TV over it, the minibar's door, a painting over the table
    const Dr = Rm.dresser;
    M.box(Dr.x0, Dr.x1, 0, 0.78, Dr.z0, Dr.z1, wood, [0.5, 0]); M.box(Dr.x0, Dr.x1 + 0.02, 0.78, 0.81, Dr.z0 - 0.02, Dr.z1 + 0.02, C(0xefe6da), [0.2, 0]);
    M.box(Dr.x1, Dr.x1 + 0.01, 0.1, 0.6, Dr.z0 + 0.05, Dr.z0 + 0.5, C(0x4a3020), [0.5, 0]);
    M.box(x0 + 0.01, x0 + 0.07, 1.15, 1.95, (Dr.z0 + Dr.z1) / 2 - 0.68, (Dr.z0 + Dr.z1) / 2 + 0.68, C(0x0e0e10), [0.3, 0.3]);
    const [tc, tg] = this.canvas(512, 288); this.tvC = tc; this.tvG = tg; this.tvTex = this.tex(tc); this.tvDraw(0);
    this.tv = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.72), new THREE.MeshBasicMaterial({ map: this.tvTex, color: 0x555555 })); this.tv.rotation.y = Math.PI / 2; this.tv.position.set(x0 + 0.075, 1.55, (Dr.z0 + Dr.z1) / 2); par.add(this.tv);
    this.signQuad(Sg, 'art', [bX - 0.02, 1.2, z0 + 0.4], [0, 0, 1], 0.9, 0.9);
    // the closet by the door, the table by the glass with its chair, the armchair
    M.box(x0, x0 + 0.62, 0, 2.3, z0, bZ - 0.3, wood, [0.5, 0]); M.box(x0 + 0.62, x0 + 0.63, 0.1, 2.2, z0 + 0.1, bZ - 0.4, C(0x7a5440), [0.5, 0]);
    const tb = Rm.table;
    M.cyl(tb.x, tb.z, 0.36, 0.36, 0.71, 0.74, C(0xefe6da), [0.2, 0], 20, true); M.cyl(tb.x, tb.z, 0.04, 0.04, 0, 0.71, gold, rmG, 8, false); M.cyl(tb.x, tb.z, 0.22, 0.22, 0, 0.02, gold, rmG, 14, true);
    const ch = S.roomSeats[0]; M.obox(ch.x, ch.z, 0.44, 0.44, 0.42, 0.47, ch.h, coral, [0.9, 0]); M.obox(ch.x + Math.sin(ch.h + Math.PI) * 0.2, ch.z + Math.cos(ch.h + Math.PI) * 0.2, 0.44, 0.06, 0.47, 0.9, ch.h, coral, [0.9, 0]);
    for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) M.cyl(ch.x + dx, ch.z + dz, 0.015, 0.015, 0, 0.42, gold, rmG, 5, false);
    const ac = S.roomSeats[1]; M.obox(ac.x, ac.z, 0.8, 0.78, 0, 0.42, ac.h, C(0x2a8a8a), [0.9, 0]); M.obox(ac.x + Math.sin(ac.h + Math.PI) * 0.33, ac.z + Math.cos(ac.h + Math.PI) * 0.33, 0.8, 0.14, 0.42, 0.95, ac.h, C(0x2a8a8a), [0.9, 0]);
    // the bathroom: a basin on a counter under a mirror, the shower behind glass, the toilet
    M.box(x1 - 0.55, x1, 0, 0.85, z0 + 0.1, z0 + 1.2, white, [0.2, 0]); M.box(x1 - 0.03, x1, 1.0, 2.0, z0 + 0.15, z0 + 1.15, C(0xb8c4c8), [0.02, 1]);
    M.box(bX + 0.15, bX + 1.0, 0, 0.05, z0 + 0.1, z0 + 1.0, white, [0.2, 0]); Gl.quad([bX + 1.0, 0.05, z0 + 0.1], [bX + 1.0, 0.05, z0 + 1.0], [bX + 1.0, 2.1, z0 + 1.0], [bX + 1.0, 2.1, z0 + 0.1], C(0xffffff), [0.05, 0]);
    M.cyl(x1 - 0.4, bZ - 0.55, 0.2, 0.18, 0, 0.42, white, [0.2, 0], 12, true);
    // the key card slot by the door (its light: lit with the room), the lights over the bed and the desk
    M.box(dr.x1 + 0.12, dr.x1 + 0.22, 1.1, 1.22, z0, z0 + 0.03, C(0x2a2a2e), [0.4, 0.2]);
    for (const [lx, lz] of [[x0 + 1.5, z0 + 1.0], [x0 + 2.4, bZ + 1.4], [x1 - 1.2, bZ + 1.2]]) L.cyl(lx, lz, 0.18, 0.18, CH - 0.02, CH - 0.005, C(0xfff2d8), [0, 0], 14, true);
    // room service's tray: a plate under a silver cloche on the table (10zn shows it)
    { const T0 = new PBRBuilder(); T0.cyl(tb.x, tb.z, 0.2, 0.2, 0.745, 0.76, white, [0.2, 0], 18, true); T0.cyl(tb.x, tb.z, 0.16, 0.06, 0.76, 0.92, C(0xd8dce0), [0.15, 1], 16, true); T0.cyl(tb.x, tb.z, 0.02, 0.02, 0.92, 0.96, C(0xd8dce0), [0.15, 1], 8, true);
      this.tray = this.add(T0, this.roomM, false, par); this.tray.visible = false; }
    this.add(M, this.roomM, false, par);
    this.roomLights = this.add(L, new THREE.MeshBasicMaterial({ vertexColors: true }), false, par);
    const gm = this.add(Gl, this.glass, false, par); if (gm) gm.renderOrder = 2;
    this.add(Sg, new THREE.MeshBasicMaterial({ map: this.sg.tex }), false, par);
  },
  // the TV's picture: off, or a channel (a sunset over the bay with the time, the news crawl)
  tvDraw(ch) {
    const g = this.tvG, W = 512, H = 288;
    if (!ch) { g.fillStyle = '#060608'; g.fillRect(0, 0, W, H); this.tvTex.needsUpdate = true; return; }
    const t = (Game.time || 0);
    const sky = g.createLinearGradient(0, 0, 0, H * 0.6); sky.addColorStop(0, '#2a3a7a'); sky.addColorStop(1, '#f2a46a'); g.fillStyle = sky; g.fillRect(0, 0, W, H * 0.6);
    g.fillStyle = '#1a4a62'; g.fillRect(0, H * 0.6, W, H * 0.4);
    g.fillStyle = '#ffd88a'; g.beginPath(); g.arc(W * 0.5, H * 0.6, 40, Math.PI, 0); g.fill();
    for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(255,220,150,0.4)'; g.fillRect(W * 0.5 - 50 + Math.sin(t * 2 + k) * 6, H * 0.64 + k * 10, 100 - k * 8, 3); }
    g.fillStyle = '#0a2a5a'; g.fillRect(0, H - 46, W, 46); g.fillStyle = '#c8282e'; g.fillRect(0, H - 46, 92, 46);
    g.fillStyle = '#ffffff'; g.font = '700 22px Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('BAY 6', 12, H - 23);
    const crawl = 'COBALT BAY: SUNNY, 27°  ·  TRAFFIC SLOW ON THE BAY LINE BRIDGE  ·  EASTGATE WINS AT HOME  ·  ', x = 100 - ((t * 60) % 900);
    g.save(); g.beginPath(); g.rect(96, H - 46, W - 96, 46); g.clip(); g.fillText(crawl + crawl, x, H - 23); g.restore();
    this.tvTex.needsUpdate = true;
  },
  // the floor's group to floor n's height, its numbers
  setFloor(n) {
    this.floorN = n;
    this.floor.position.y = htFloorY(n); this.floor.updateMatrixWorld(true);
    this.numbers(n);
  },
  // ---------- every frame (10zn says what's open, the time of day) ----------
  update(dt) {
    if (!this.built) return;
    const U = this.U, night = World.lampOn || 0;
    U.uSign.value = damp(U.uSign.value, 0.25 + night * 0.95, 2, dt) || 0;
    U.uNeon.value = damp(U.uNeon.value, 0.15 + night * 1.0, 2, dt) || 0;
    U.uLit.value = damp(U.uLit.value, 0.55 + night * 0.45, 2, dt) || 0;
  },
};
