// ============================================================
// Orbit Bowl, drawn (02r_bowling.js has where everything is; 04w draws the pins, the balls, the pinsetters and the
// screens; 10zm runs it). Outside: a long low stucco box with a turquoise fascia, ORBIT BOWL in big red letters
// along it lit with neon, a folded-plate canopy over the glass doors, a wing wall of flagstone, a mural on the side
// to the lot; the sign on the corner of the lot (two posts, ORBIT down a panel, a giant pin with a ring round it
// and a starburst on top, a reader board). Inside: the twelve lanes in maple and pine, gloss you can see the lights
// in, the arrows and the dots, the gutters and the caps, the pin decks lit up under the masking units (a painted
// band of planets and stars with the lane numbers), the kickbacks and the dark pits behind; the approach, the
// ball returns, the consoles and the settees in orange and turquoise, the monitors overhead; the carpet (planets,
// rings and stars that glow under the black lights), the racks of house balls, the control desk with the shoe
// cubbies behind it, the bar with its back bar and stools, the arcade's cabinets. At night the lights go down for
// cosmic bowling: the black lights come on, the carpet, the arrows, the pins and the balls glow, colours sweep.
// ============================================================
const BW_FONT = '"Bungee", "Big Shoulders Display", Impact, sans-serif';
const BW_SCRIPT = '"Pacifico", "Brush Script MT", cursive';
const BW_COND = '"Oswald", "Barlow Semi Condensed", Arial, sans-serif';
// the house balls go by weight, in the colours they always are (8 lb pink ... 16 lb black)
const BW_BALL_COLS = { 8: ['#f27ab8', '#ffd2ea'], 9: ['#8a4ad8', '#d6b8ff'], 10: ['#2a62e8', '#9fd0ff'], 11: ['#13a8a0', '#a8fff0'], 12: ['#2fb84a', '#c8ff9a'], 13: ['#f2c21c', '#fff2a0'], 14: ['#f07a1a', '#ffd09a'], 15: ['#d8202a', '#ffa0a0'], 16: ['#1a1a20', '#7a7a90'] };
const BowlArt = {
  // the room's lights (down for cosmic bowling), the black lights, the signs outside (brighter at night), the neon
  U: { uRoom: { value: 1 }, uUV: { value: 0 }, uSign: { value: 0.5 }, uNeon: { value: 0.3 }, uSweep: { value: 0 } },
  built: false, monitors: [], lanesG: [],
  add(B, mat, shadow, parent = scene) { const m = new THREE.Mesh(B.build(), mat); m.castShadow = !!shadow && parent === scene; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); parent.add(m); return m; },
  // (about a second's work at the boot: the browser gets the main thread back between the parts, Boot.breathe)
  async init() {
    if (!BW.lanes.length || this.built) return;
    this.built = true;
    this.inside = new THREE.Group(); scene.add(this.inside);
    for (const part of ['mats', 'shell', 'facade', 'pylon', 'lotBits', 'room', 'lanes', 'masking', 'approach', 'concourse', 'desk', 'bar', 'arcade']) { this[part](); await Boot.breathe(); }
    if (typeof BowlGfx !== 'undefined') BowlGfx.init(this);
  },
  // ---------- materials ----------
  canvas(w, h) { return MarketGfx.canvas(w, h); },
  tex(c, rep) { const t = MarketGfx.tex(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / rep[0], 1 / rep[1]); } return t; },
  // lit by the room's lights; `uv`: the bright colours in it glow under the black lights
  roomMat(key, o = {}, uv = 0) {
    const m = pbrMaterial(Object.assign({ key: 'bw' + key }, o)), base = m.onBeforeCompile, U = this.U;
    m.onBeforeCompile = sh => {
      base(sh); sh.uniforms.uRoom = U.uRoom; sh.uniforms.uUV = U.uUV;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRoom, uUV;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * uRoom * 0.42;
        { vec3 c = diffuseColor.rgb; float mx = max(max(c.r, c.g), c.b), mn = min(min(c.r, c.g), c.b);
          float fl = smoothstep(0.18, 0.5, mx - mn) * smoothstep(0.25, 0.6, mx) + smoothstep(0.78, 0.95, mn) * 0.6;
          totalEmissiveRadiance += (c * 1.6 + vec3(0.05, 0.0, 0.12)) * fl * uUV * ${uv.toFixed(2)}; }`);
    };
    m.customProgramCacheKey = () => 'pbr-bw' + key + '-r' + uv;
    m.userData.noWet = true;
    return m;
  },
  basic(map, o = {}) { return new THREE.MeshBasicMaterial(Object.assign({ map, toneMapped: true }, o)); },
  mats() {
    const T = Tex, U = this.U;
    const rep = (t, a, b) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(a, b); c.needsUpdate = true; return c; };
    this.ext = pbrMaterial(Object.assign({ key: 'bwExt', lampLit: true }, T.stucco_c ? { map: T.stucco_c, normalMap: T.stucco_n, ns: 0.4 } : {}));
    this.roofM = pbrMaterial(Object.assign({ key: 'bwRoof' }, T.gravel_c ? { map: T.gravel_c, normalMap: T.gravel_n, ns: 0.8 } : {}));
    this.stone = pbrMaterial({ key: 'bwStone', lampLit: true, map: this.stoneTex() });
    this.metal = pbrMaterial({ key: 'bwMetal', lampLit: true });
    this.glass = new THREE.MeshStandardMaterial({ color: 0x9fb8c0, metalness: 0.8, roughness: 0.06, transparent: true, opacity: 0.22, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
    this.sg = this.signsAtlas();
    // outside lettering: lit faces (brighter at night), and neon outlines
    this.signM = new THREE.MeshBasicMaterial({ map: this.sg.tex, transparent: true, alphaTest: 0.05 });
    this.signGlow(this.signM, U.uSign);
    this.neonM = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.signGlow(this.neonM, U.uNeon);
    // inside
    this.wood = this.roomMat('Wood', { map: this.woodTex() });
    this.carpet = this.roomMat('Carpet', { map: this.carpetTex() }, 1.0);
    this.barCarpet = this.roomMat('BarC', { map: this.barCarpetTex() }, 0.5);
    this.mural = this.roomMat('Mural', { map: this.muralTex() }, 1.0);
    this.room0 = this.roomMat('Room', {}, 0.35);
    this.lam = this.roomMat('Lam', { map: this.laminateTex() }, 0.7);
    this.tiles = this.roomMat('Ceil', { map: this.ceilTex() });
    this.inSign = new THREE.MeshBasicMaterial({ map: this.sg.tex, transparent: true, alphaTest: 0.05 });
    this.signGlow(this.inSign, { value: 1 });
    this.lightM = new THREE.MeshBasicMaterial({ vertexColors: true });
    { const base = this.lightM.onBeforeCompile; this.lightM.onBeforeCompile = sh => { Atmos.inject(sh, this.lightM); sh.uniforms.uRoom = U.uRoom;
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRoom;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.04, 1.0, uRoom);'); void base; };
      this.lightM.customProgramCacheKey = () => 'bw-light'; }
    this.uvM = new THREE.MeshBasicMaterial({ vertexColors: true });
    { this.uvM.onBeforeCompile = sh => { Atmos.inject(sh, this.uvM); sh.uniforms.uUV = U.uUV; sh.uniforms.uT = Atmos.U.uTime;
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uUV, uT;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uUV * (0.85 + 0.15 * sin(uT * 2.0));'); };
      this.uvM.customProgramCacheKey = () => 'bw-uvlamp'; }
    this.laneMat = this.laneMaterial();
    this.envs = {};
  },
  signGlow(m, U) {
    m.onBeforeCompile = sh => { Atmos.inject(sh, m); sh.uniforms.uK = U;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.55, 1.9, uK) * (1.0 - 0.6 * smoothstep(0.72, 0.94, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))));'); };
    m.customProgramCacheKey = () => 'bw-sign' + (m.map ? 'm' : 'v') + (m.transparent ? 't' : '');
  },
  // ---------- textures ----------
  noise(g, w, h, n, a, seed, dark = true) { const R = mulberry32(seed); for (let i = 0; i < n; i++) { const v = dark ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * R()})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } },
  // flagstone: irregular stones in tans and greys, deep mortar (the canvas covers 2 m)
  stoneTex() {
    const [c, g] = this.canvas(512, 512), R = mulberry32(31);
    g.fillStyle = '#5a5248'; g.fillRect(0, 0, 512, 512);
    let y = 0;
    while (y < 512) {
      const h = 38 + R() * 46; let x = -R() * 60;
      while (x < 512) {
        const w = 50 + R() * 110, cols = ['#c8b498', '#b8a284', '#a89a8a', '#d2c2a4', '#9a8a76', '#bcae96', '#8e8274'];
        g.fillStyle = cols[Math.floor(R() * cols.length)];
        g.beginPath(); const j = () => (R() - 0.5) * 10;
        g.moveTo(x + 4 + j(), y + 4 + j()); g.lineTo(x + w - 4 + j(), y + 4 + j()); g.lineTo(x + w - 4 + j(), y + h - 4 + j()); g.lineTo(x + 4 + j(), y + h - 4 + j()); g.closePath(); g.fill();
        for (let w2 = 0; w2 < 3; w2++) { g.fillStyle = `rgba(${R() < 0.5 ? 0 : 255},${R() < 0.5 ? 0 : 255},${R() < 0.5 ? 0 : 255},0.06)`; g.fillRect(x + 6 + R() * w * 0.6, y + 6 + R() * h * 0.6, 10 + R() * 30, 6 + R() * 16); }
        x += w;
      }
      y += h;
    }
    this.noise(g, 512, 512, 16000, 0.18, 32);
    return this.tex(c, [2, 2]);
  },
  // the wall panelling: walnut boards, vertical grain (the canvas covers 1.2 m)
  woodTex() {
    const [c, g] = this.canvas(512, 512), R = mulberry32(7);
    for (let k = 0; k < 8; k++) {
      const x0 = k * 64, base = [92 + R() * 22, 58 + R() * 14, 34 + R() * 10];
      g.fillStyle = `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`; g.fillRect(x0, 0, 64, 512);
      for (let i = 0; i < 40; i++) { const xx = x0 + R() * 64; g.strokeStyle = `rgba(30,16,8,${0.08 + R() * 0.18})`; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(xx, 0); for (let yy = 0; yy <= 512; yy += 32) g.lineTo(xx + Math.sin(yy * 0.02 + i) * 3, yy); g.stroke(); }
      g.fillStyle = 'rgba(20,10,4,0.6)'; g.fillRect(x0, 0, 2, 512);
    }
    return this.tex(c, [1.2, 1.2]);
  },
  // the cosmic carpet: deep navy, planets with rings, starbursts, comets and squiggles in neon colours (the canvas
  // covers 3 m)
  carpetTex() {
    const [c, g] = this.canvas(1024, 1024), R = mulberry32(88);
    g.fillStyle = '#121636'; g.fillRect(0, 0, 1024, 1024);
    this.noise(g, 1024, 1024, 30000, 0.25, 89); this.noise(g, 1024, 1024, 9000, 0.06, 90, false);
    const neon = ['#ff3ea5', '#2af0e0', '#ffd23a', '#7a5cff', '#ff7a2a', '#5aff6a'];
    const wrap = (fn) => { for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) { g.save(); g.translate(dx, dy); fn(); g.restore(); } };
    for (let k = 0; k < 9; k++) {
      const x = R() * 1024, y = R() * 1024, r = 26 + R() * 46, col = neon[k % neon.length], col2 = neon[(k + 2) % neon.length];
      wrap(() => {
        g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        g.fillStyle = 'rgba(18,22,54,0.35)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.75, 0, TAU); g.fill();
        g.strokeStyle = col2; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.45, -0.4 + R() * 0.2, 0, TAU); g.stroke();
      });
    }
    for (let k = 0; k < 26; k++) {
      const x = R() * 1024, y = R() * 1024, s = 10 + R() * 22, col = neon[Math.floor(R() * neon.length)];
      wrap(() => { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 8; a++) { const t = a / 8 * TAU; g.moveTo(x, y); g.lineTo(x + Math.cos(t) * s * (a % 2 ? 0.5 : 1), y + Math.sin(t) * s * (a % 2 ? 0.5 : 1)); } g.stroke(); });
    }
    for (let k = 0; k < 14; k++) {
      const x = R() * 1024, y = R() * 1024, col = neon[Math.floor(R() * neon.length)];
      wrap(() => { g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); for (let i = 1; i < 6; i++) g.quadraticCurveTo(x + i * 18 - 9, y + (i % 2 ? -16 : 16), x + i * 18, y); g.stroke(); });
    }
    for (let k = 0; k < 260; k++) { g.fillStyle = R() < 0.7 ? '#e8f0ff' : neon[Math.floor(R() * neon.length)]; const x = R() * 1024, y = R() * 1024, s = 1.5 + R() * 2.5; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
    return this.tex(c, [3, 3]);
  },
  barCarpetTex() {
    const [c, g] = this.canvas(256, 256);
    g.fillStyle = '#3a1418'; g.fillRect(0, 0, 256, 256);
    this.noise(g, 256, 256, 6000, 0.25, 4);
    g.strokeStyle = '#7a3a24'; g.lineWidth = 3;
    for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { const x = k * 64 + 32, y = j * 64 + 32; g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x, y - 20); g.lineTo(x + 20, y); g.lineTo(x, y + 20); g.closePath(); g.stroke(); }
    return this.tex(c, [1, 1]);
  },
  // the boomerang laminate on the desk's front and the tables
  laminateTex() {
    const [c, g] = this.canvas(512, 512), R = mulberry32(55);
    g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 512, 512);
    const cols = ['#e88a6a', '#6ac2b8', '#f2c25a', '#9a8ad8', '#5a7a9a'];
    for (let k = 0; k < 40; k++) {
      const x = R() * 512, y = R() * 512, s = 18 + R() * 22, a = R() * TAU;
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cols[k % cols.length];
      g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.9, s, 0); g.quadraticCurveTo(0, -s * 0.35, -s, 0); g.fill(); g.restore();
    }
    for (let k = 0; k < 120; k++) { g.fillStyle = 'rgba(60,50,40,0.35)'; g.fillRect(R() * 512, R() * 512, 3, 3); }
    return this.tex(c, [1.2, 1.2]);
  },
  // the ceiling: dark acoustic tiles in a grid (the canvas covers 2.4 m)
  ceilTex() {
    const [c, g] = this.canvas(256, 256);
    g.fillStyle = '#26282c'; g.fillRect(0, 0, 256, 256);
    this.noise(g, 256, 256, 9000, 0.3, 12); this.noise(g, 256, 256, 3000, 0.05, 13, false);
    g.fillStyle = '#16171a'; for (const k of [0, 128]) { g.fillRect(k, 0, 3, 256); g.fillRect(0, k, 256, 3); }
    return this.tex(c, [2.4, 2.4]);
  },
  // the long mural down the east wall, over the panelling: night sky, planets, a ringed one, a rocket, comets
  muralTex() {
    const [c, g] = this.canvas(4096, 512), R = mulberry32(404);
    const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, '#0a0c2a'); sky.addColorStop(0.6, '#1c1450'); sky.addColorStop(1, '#3a1a5a');
    g.fillStyle = sky; g.fillRect(0, 0, 4096, 512);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; const s = R() < 0.95 ? 1.5 : 3; g.fillRect(R() * 4096, R() * 512, s, s); }
    const planet = (x, y, r, c1, c2, ring) => {
      const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, c2); gr.addColorStop(1, c1);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      if (ring) { g.strokeStyle = ring; g.lineWidth = r * 0.12; g.beginPath(); g.ellipse(x, y, r * 1.9, r * 0.42, -0.25, 0, TAU); g.stroke(); }
    };
    planet(420, 230, 120, '#c8501a', '#ffb070', '#ffd890'); planet(1200, 320, 70, '#1a6ad8', '#90e0ff'); planet(2050, 200, 150, '#7a2ad8', '#e0a0ff', '#2af0e0');
    planet(2900, 300, 90, '#18a86a', '#a0ffd0'); planet(3650, 220, 130, '#d8a01a', '#fff0a0', '#ff3ea5');
    // a rocket, comets
    g.save(); g.translate(1600, 150); g.rotate(-0.5);
    g.fillStyle = '#e8e8f0'; g.beginPath(); g.moveTo(0, -70); g.quadraticCurveTo(28, -30, 22, 50); g.lineTo(-22, 50); g.quadraticCurveTo(-28, -30, 0, -70); g.fill();
    g.fillStyle = '#e8301a'; g.beginPath(); g.moveTo(22, 20); g.lineTo(44, 64); g.lineTo(20, 52); g.fill(); g.beginPath(); g.moveTo(-22, 20); g.lineTo(-44, 64); g.lineTo(-20, 52); g.fill();
    g.fillStyle = '#2ab0e8'; g.beginPath(); g.arc(0, -10, 10, 0, TAU); g.fill();
    g.fillStyle = '#ffb02a'; g.beginPath(); g.moveTo(-14, 52); g.lineTo(0, 110); g.lineTo(14, 52); g.fill();
    g.restore();
    for (const [x, y] of [[800, 90], [2500, 420], [3300, 120]]) { const gr = g.createLinearGradient(x - 200, y + 60, x, y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(220,250,255,0.9)'); g.strokeStyle = gr; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 200, y + 60); g.lineTo(x, y); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); }
    return this.tex(c);
  },
  // the signs: the facade's letters, the pylon's panels, the signs inside (one canvas, uv rects into it)
  signsAtlas() {
    const W = 2048, H = 2048, [c, g] = this.canvas(W, H), rect = {};
    const put = (k, x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); rect[k] = [(x + 2) / W, 1 - (y + h - 2) / H, (x + w - 2) / W, 1 - (y + 2) / H]; };
    const text = (t, x, y, font, col, align = 'center', base = 'middle') => { g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = base; g.fillText(t, x, y); };
    // the facade: ORBIT in script, BOWL in block letters, red with a white edge (on transparent)
    put('face', 0, 0, 2048, 300, (w, h) => {
      g.lineJoin = 'round';
      g.font = `400 210px ${BW_SCRIPT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.lineWidth = 22; g.strokeStyle = '#ffffff'; g.strokeText('Orbit', 40, 230); g.fillStyle = '#e8261c'; g.fillText('Orbit', 40, 230);
      g.font = `400 190px ${BW_FONT}`; g.lineWidth = 20; g.strokeText('BOWL', 1100, 236); g.fillText('BOWL', 1100, 236);
      // a starburst between them
      g.save(); g.translate(930, 140); g.strokeStyle = '#ffd23a'; g.lineWidth = 9; for (let a = 0; a < 12; a++) { const t = a / 12 * TAU, r = a % 2 ? 46 : 92; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t) * r, Math.sin(t) * r); g.stroke(); } g.restore();
    });
    // the pylon: ORBIT down a turquoise panel, BOWL and the extras across, the reader board
    put('pyl', 0, 300, 380, 1400, (w, h) => {
      g.fillStyle = '#16a59c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f2ea'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18);
      'ORBIT'.split('').forEach((ch, i) => { text(ch, w / 2, 160 + i * 270, `400 230px ${BW_FONT}`, '#ffd23a'); });
    });
    put('bowl', 400, 300, 1100, 300, (w, h) => {
      g.fillStyle = '#e8261c'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.stroke();
      text('BOWL', w / 2, h / 2 + 10, `400 200px ${BW_FONT}`, '#ffffff');
    });
    put('extras', 400, 620, 1100, 180, (w, h) => {
      g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, h);
      text('COCKTAILS · ARCADE · OPEN LATE', w / 2, h / 2 + 4, `700 74px ${BW_COND}`, '#16243a');
    });
    put('reader', 400, 820, 1100, 300, (w, h) => {
      g.fillStyle = '#f8f6ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8c4b8'; for (let y = 0; y < h; y += 100) g.fillRect(0, y, w, 4);
      text('COSMIC BOWLING NIGHTLY 9PM', w / 2, 52, `700 70px ${BW_COND}`, '#101418');
      text('LEAGUES FORMING NOW', w / 2, 152, `700 70px ${BW_COND}`, '#c81e26');
      text('BIRTHDAY PARTIES · ASK INSIDE', w / 2, 250, `700 66px ${BW_COND}`, '#101418');
    });
    // the side wall to the lot: a painted pin and BOWL
    put('wall', 0, 1800, 1100, 248, (w, h) => {
      g.clearRect(0, 0, w, h);
      text('BOWL', 650, h / 2 + 10, `400 196px ${BW_FONT}`, '#e8261c');
      g.save(); g.translate(150, h / 2); g.scale(0.78, 0.78); g.fillStyle = '#f8f6ee'; g.beginPath(); g.ellipse(0, 70, 62, 80, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, -60, 34, 50, 0, 0, TAU); g.fill(); g.fillRect(-22, -30, 44, 60);
      g.fillStyle = '#e8261c'; g.fillRect(-24, -18, 48, 9); g.fillRect(-24, -2, 48, 9); g.restore();
    });
    // the east side, to the station: ORBIT BOWL · 12 LANES · OPEN LATE
    put('east', 1110, 1800, 938, 248, (w, h) => {
      g.clearRect(0, 0, w, h);
      text('ORBIT BOWL', w / 2, 86, `400 112px ${BW_FONT}`, '#16a59c');
      text('12 LANES · COCKTAILS · OPEN LATE', w / 2, 190, `700 56px ${BW_COND}`, '#e8261c');
    });
    // inside: SHOES · LANES over the desk, COCKTAILS over the bar, ARCADE, RESTROOMS, the lane numbers' style
    put('desk', 1520, 300, 528, 140, (w, h) => { g.fillStyle = '#121636'; g.fillRect(0, 0, w, h); text('SHOES · LANES', w / 2, h / 2 + 4, `400 70px ${BW_FONT}`, '#2af0e0'); });
    put('cocktails', 1520, 450, 528, 140, (w, h) => { g.clearRect(0, 0, w, h); text('Cocktails', w / 2, h / 2 + 6, `400 92px ${BW_SCRIPT}`, '#ff3ea5'); });
    put('arcadeS', 1520, 600, 528, 140, (w, h) => { g.clearRect(0, 0, w, h); text('ARCADE', w / 2, h / 2 + 4, `400 92px ${BW_FONT}`, '#ffd23a'); });
    put('rest', 1520, 750, 528, 110, (w, h) => { g.fillStyle = '#20242a'; g.fillRect(0, 0, w, h); text('RESTROOMS  →', w / 2, h / 2 + 2, `700 60px ${BW_COND}`, '#f4f2ea'); });
    put('staff', 1520, 870, 528, 110, (w, h) => { g.fillStyle = '#20242a'; g.fillRect(0, 0, w, h); text('STAFF ONLY', w / 2, h / 2 + 2, `700 60px ${BW_COND}`, '#f4f2ea'); });
    // three beer signs for the back bar (names of no real brewery)
    put('beer0', 1520, 990, 260, 150, (w, h) => { g.clearRect(0, 0, w, h); text('Harbor', w / 2, 56, `400 64px ${BW_SCRIPT}`, '#2af0e0'); text('LAGER', w / 2, 118, `700 48px ${BW_COND}`, '#ffd23a'); });
    put('beer1', 1788, 990, 260, 150, (w, h) => { g.clearRect(0, 0, w, h); text('COBALT', w / 2, 52, `400 50px ${BW_FONT}`, '#5aa8ff'); text('ALE', w / 2, 112, `400 56px ${BW_FONT}`, '#ff3ea5'); });
    put('beer2', 1520, 1150, 260, 150, (w, h) => { g.clearRect(0, 0, w, h); text('Sol y Mar', w / 2, 70, `400 52px ${BW_SCRIPT}`, '#ff9a2a'); text('CERVEZA', w / 2, 124, `700 40px ${BW_COND}`, '#ffd23a'); });
    put('open', 1788, 1150, 260, 150, (w, h) => { g.clearRect(0, 0, w, h); text('OPEN', w / 2, h / 2, `400 86px ${BW_FONT}`, '#ff2a2a'); });
    // the arcade's marquees (invented games)
    const games = [['COMET CRUSH', '#ff3ea5'], ['GALAXY PILOT', '#2af0e0'], ['TURBO DASH', '#ffd23a'], ['PIN BLASTER', '#ff7a2a'], ['NEON RALLY', '#5aff6a'], ['ROBO BRAWL', '#7a5cff'], ['SKY RAIDERS', '#5aa8ff']];
    games.forEach(([n, col], i) => put('mq' + i, 400 + (i % 3) * 370, 1130 + Math.floor(i / 3) * 135, 365, 130, (w, h) => {
      g.fillStyle = '#0a0a14'; g.fillRect(0, 0, w, h); text(n, w / 2, h / 2 + 3, `400 50px ${BW_FONT}`, col);
      g.strokeStyle = col; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    }));
    // their screens: a little scene each (a starfield and shapes in the game's colour)
    games.forEach(([n, col], i) => put('scr' + i, 400 + (i % 4) * 275, 1540 + Math.floor(i / 4) * 130, 270, 125, (w, h) => {
      const R2 = mulberry32(700 + i); g.fillStyle = '#05060e'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 60; k++) { g.fillStyle = '#ffffff'; g.fillRect(R2() * w, R2() * h, 2, 2); }
      g.fillStyle = col; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(R2() * w, R2() * h * 0.7, 6 + R2() * 12, 0, TAU); g.fill(); }
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(w / 2, h - 30); g.lineTo(w / 2 - 14, h - 8); g.lineTo(w / 2 + 14, h - 8); g.fill();
      text('SCORE 0' + (12000 + i * 3170), 8, 14, `700 18px ${BW_COND}`, '#ffffff', 'left');
    }));
    const tex = this.tex(c); tex.anisotropy = maxAniso;
    return { tex, rect };
  },
  // a quad on a sign rect: O bottom-left, along `t` (unit) for w, up for h
  signQuad(B, k, O, t, w, h, n) {
    const r = this.sg.rect[k], a = O, b = [O[0] + t[0] * w, O[1], O[2] + t[2] * w], cc = [b[0], O[1] + h, b[2]], d = [O[0], O[1] + h, O[2]];
    B.quad(a, b, cc, d, C(0xffffff), [0.6, 0], [r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]);
    void n;
  },
  // ---------- the building ----------
  shell() {
    const S = BW, B = S.b, FY = S.FY, top = S.roof;
    const E = new PBRBuilder(), st = C(0xefe8d6), turq = C(0x1f9e96), white = C(0xf4f2ec), rmS = [0.85, 0];
    // the walls' outsides (south between the canopy's ends, west, east, north), the fascia band along the front
    const cn = S.canopy;
    E.quadOut([B.x0, 0, B.z1], [cn.x0 - 1.0, 0, B.z1], [cn.x0 - 1.0, top, B.z1], [B.x0, top, B.z1], st, rmS, [0, 0, 1]);
    E.quadOut([cn.x1, 0, B.z1], [B.x1, 0, B.z1], [B.x1, top, B.z1], [cn.x1, top, B.z1], st, rmS, [0, 0, 1]);
    E.quadOut([cn.x0 - 1.0, FY + 3.4, B.z1], [cn.x1, FY + 3.4, B.z1], [cn.x1, top, B.z1], [cn.x0 - 1.0, top, B.z1], st, rmS, [0, 0, 1]);
    E.quadOut([B.x0, 0, B.z0], [B.x0, 0, B.z1], [B.x0, top, B.z1], [B.x0, top, B.z0], st, rmS, [-1, 0, 0]);
    E.quadOut([B.x1, 0, B.z0], [B.x1, 0, B.z1], [B.x1, top, B.z1], [B.x1, top, B.z0], st, rmS, [1, 0, 0]);
    E.quadOut([B.x0, 0, B.z0], [B.x1, 0, B.z0], [B.x1, top, B.z0], [B.x0, top, B.z0], st, rmS, [0, 0, -1]);
    this.add(E, this.ext, true);
    // the turquoise fascia (proud of the wall), the white cornice on the parapet, the base course
    const F = new PBRBuilder();
    F.box(B.x0 - 0.12, B.x1 + 0.12, top - 1.9, top - 0.25, B.z1, B.z1 + 0.22, turq, [0.6, 0]);
    // (rings round the walls, not solid slabs: a full box here roofed the room at 0.6 m and hid the pins)
    const cy0 = top - 0.25, cy1 = top + 0.32, wi = S.wall;
    F.box(B.x0 - 0.18, B.x1 + 0.18, cy0, cy1, B.z1 - wi, B.z1 + 0.28, white, [0.6, 0]);
    F.box(B.x0 - 0.18, B.x1 + 0.18, cy0, cy1, B.z0 - 0.18, B.z0 + wi, white, [0.6, 0]);
    F.box(B.x0 - 0.18, B.x0 + wi, cy0, cy1, B.z0 + wi, B.z1 - wi, white, [0.6, 0]);
    F.box(B.x1 - wi, B.x1 + 0.18, cy0, cy1, B.z0 + wi, B.z1 - wi, white, [0.6, 0]);
    // the base course: a band just proud of the walls, broken for the storefront and the service doors
    const bc = C(0x8a8478), by1 = FY + 0.45;
    for (const [a, b] of [[B.x0 - 0.05, cn.x0 - 1.0], [cn.x1, B.x1 + 0.05]]) F.box(a, b, 0, by1, B.z1 - 0.02, B.z1 + 0.06, bc, [0.9, 0]);
    for (const [a, b] of [[B.x0 - 0.05, 598], [600, 612], [615, B.x1 + 0.05]]) F.box(a, b, 0, by1, B.z0 - 0.05, B.z0 + 0.02, bc, [0.9, 0]);
    F.box(B.x0 - 0.05, B.x0 + 0.02, 0, by1, B.z0, B.z1, bc, [0.9, 0]);
    F.box(B.x1 - 0.02, B.x1 + 0.05, 0, by1, B.z0, B.z1, bc, [0.9, 0]);
    // the roof: gravel inside the parapet, the units on it
    this.add(F, this.metal, true);
    const Rf = new PBRBuilder();
    Rf.quad([B.x0, top + 0.02, B.z0], [B.x0, top + 0.02, B.z1], [B.x1, top + 0.02, B.z1], [B.x1, top + 0.02, B.z0], C(0x9a968e), [0.95, 0]);
    this.add(Rf, this.roofM, false);
    const Hv = new PBRBuilder(), hv = C(0xb8bcc0);
    for (const [x, z] of [[600, 660], [612, 670], [620, 660], [608, 684]]) { Hv.box(x - 1.3, x + 1.3, top, top + 1.4, z - 0.9, z + 0.9, hv, [0.5, 0.6]); Hv.box(x - 0.5, x + 0.5, top + 1.4, top + 1.5, z - 0.5, z + 0.5, C(0x44484c), [0.6, 0.5]); }
    this.add(Hv, this.metal, true);
    // the west wall's painted sign to the lot, the east wall's to the station
    const Sg = new PBRBuilder();
    this.signQuad(Sg, 'wall', [B.x0 - 0.03, FY + 1.6, B.z1 - 24], [0, 0, 1], 18, 4.06);
    this.signQuad(Sg, 'east', [B.x1 + 0.03, FY + 1.8, B.z0 + 26], [0, 0, -1], 16, 4.23);
    this.add(Sg, new THREE.MeshStandardMaterial({ map: this.sg.tex, transparent: true, alphaTest: 0.05, roughness: 0.9 }), false);
    // the service door and the bins on the north side
    const N = new PBRBuilder();
    N.box(598, 600, 0, FY + 2.2, B.z0 - 0.06, B.z0, C(0x5a6066), [0.5, 0.6]);
    N.box(612, 615, 0, FY + 2.8, B.z0 - 0.06, B.z0, C(0x6a7076), [0.5, 0.6]);
    N.box(603, 605.2, 0, FY + 1.4, B.z0 - 1.6, B.z0 - 0.2, C(0x2a5a3a), [0.7, 0.2]);
    this.add(N, this.metal, true);
  },
  facade() {
    const S = BW, B = S.b, FY = S.FY, cn = S.canopy, z = B.z1;
    // the storefront: aluminium frames, glass, the doors (04w swings them), a stone wing wall to the west
    const M = new PBRBuilder(), al = C(0xc8ccd0), rm = [0.3, 0.9];
    const x0 = cn.x0 - 0.3, x1 = cn.x1, hT = FY + 3.4;
    M.box(x0, x1, hT - 0.12, hT, z - 0.05, z + 0.08, al, rm);
    M.box(x0, x1, 0, FY + 0.32, z - 0.05, z + 0.08, C(0x6a6e72), [0.6, 0.5]);
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 7) M.box(x - 0.05, x + 0.05, FY + 0.3, hT, z - 0.04, z + 0.07, al, rm);
    M.box(x0, x1, FY + 2.5, FY + 2.6, z - 0.04, z + 0.07, al, rm);
    this.add(M, this.metal, true);
    const G = new PBRBuilder(), gw = C(0xffffff);
    for (const [a, b] of [[x0, S.doors[0]], [S.doors[1], x1]]) G.quad([a, FY + 0.32, z + 0.02], [b, FY + 0.32, z + 0.02], [b, hT - 0.12, z + 0.02], [a, hT - 0.12, z + 0.02], gw, [0.05, 0.8]);
    G.quad([S.doors[0], FY + 2.6, z + 0.02], [S.doors[1], FY + 2.6, z + 0.02], [S.doors[1], hT - 0.12, z + 0.02], [S.doors[0], hT - 0.12, z + 0.02], gw, [0.05, 0.8]);
    const gm = new THREE.Mesh(G.build(), this.glass); gm.renderOrder = 2; scene.add(gm);
    // the wing wall: flagstone, out from the facade at the canopy's west end
    const W = new PBRBuilder(), sc = C(0xffffff);
    W.box(cn.x0 - 1.0, cn.x0 - 0.3, 0, FY + 3.4, z, z + 3.8, sc, [0.9, 0]);
    this.add(W, this.stone, true);
    // the canopy: a folded plate, three zigzags across, white underneath, on two red posts
    const K = new PBRBuilder(), cw = C(0xf4f2ec), red = C(0xd8452a), nF = 6, dx = (cn.x1 - cn.x0) / nF;
    for (let k = 0; k < nF; k++) {
      const a = cn.x0 + k * dx, b = a + dx, ya = FY + (k % 2 ? cn.y1 : cn.y0), yb = FY + (k % 2 ? cn.y0 : cn.y1);
      K.quadOut([a, ya, cn.z0], [b, yb, cn.z0], [b, yb, cn.z1], [a, ya, cn.z1], cw, [0.6, 0], [0, 1, 0]);
      K.quadOut([a, ya - 0.18, cn.z0], [b, yb - 0.18, cn.z0], [b, yb - 0.18, cn.z1], [a, ya - 0.18, cn.z1], cw, [0.6, 0], [0, -1, 0]);
      K.quadOut([a, ya - 0.18, cn.z1], [b, yb - 0.18, cn.z1], [b, yb, cn.z1], [a, ya, cn.z1], C(0x1f9e96), [0.6, 0], [0, 0, 1]);
    }
    for (const px of [cn.x0 + 1.0, cn.x1 - 1.0]) K.box(px - 0.09, px + 0.09, 0, FY + cn.y0 + 0.1, cn.z1 - 0.59, cn.z1 - 0.41, red, [0.4, 0.5]);
    this.add(K, this.metal, true);
    // lights in the canopy's underside (on after dark), the letters on the fascia
    const Lt = { p: [], c: [] };
    for (let x = cn.x0 + 1.25; x < cn.x1 - 0.5; x += 2.5) for (const zz of [cn.z0 + 1.6, cn.z0 + 3.6]) this.disc(Lt, x, FY + cn.y0 - 0.2, zz, 0.16, [1.0, 0.86, 0.62]);
    this.canopyLights = this.vMesh(Lt, this.neonM);
    const Sg = new PBRBuilder();
    this.signQuad(Sg, 'face', [609.0 - 9.2, S.roof - 1.75, z + 0.25], [1, 0, 0], 18.4, 2.7);
    this.faceSign = this.add(Sg, this.signM, false);
    // neon outlines round the letters: a few runs of tube along the fascia's top and bottom edges
    const Ne = { p: [], c: [] };
    for (const yy of [S.roof - 1.95, S.roof - 0.2]) this.tube(Ne, [B.x0 + 0.3, yy, z + 0.26], [B.x1 - 0.3, yy, z + 0.26], 0.035, [1.0, 0.24, 0.6]);
    this.facadeNeon = this.vMesh(Ne, this.neonM);
  },
  // a little disc of light facing down (or up), a run of tube: vertex-coloured, unlit
  disc(L, x, y, z, r, col, up = false, seg = 10) {
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
      const P = [[x, y, z], [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r]];
      const ord = up ? [0, 2, 1] : [0, 1, 2];
      for (const i of ord) { L.p.push(...P[i]); L.c.push(...col); }
    }
  },
  tube(L, a, b, r, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz), f = [dx / len, dy / len, dz / len];
    const up = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const sl = Math.hypot(...s); s = s.map(v => v / sl);
    const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
    const seg = 6;
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
      const o0 = [s[0] * Math.cos(a0) + u[0] * Math.sin(a0), s[1] * Math.cos(a0) + u[1] * Math.sin(a0), s[2] * Math.cos(a0) + u[2] * Math.sin(a0)].map(v => v * r);
      const o1 = [s[0] * Math.cos(a1) + u[0] * Math.sin(a1), s[1] * Math.cos(a1) + u[1] * Math.sin(a1), s[2] * Math.cos(a1) + u[2] * Math.sin(a1)].map(v => v * r);
      const A = [a[0] + o0[0], a[1] + o0[1], a[2] + o0[2]], Bq = [b[0] + o0[0], b[1] + o0[1], b[2] + o0[2]], Cq = [b[0] + o1[0], b[1] + o1[1], b[2] + o1[2]], D = [a[0] + o1[0], a[1] + o1[1], a[2] + o1[2]];
      for (const P of [A, Bq, Cq, A, Cq, D]) { L.p.push(...P); L.c.push(...col); }
    }
  },
  vMesh(L, mat, parent = scene) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.updateMatrix(); parent.add(m); return m;
  },
  // the sign on the corner of the lot: two posts, ORBIT down a panel, BOWL across, the reader board, and on top a
  // giant pin with a ring round it and a starburst
  pylon() {
    const S = BW, P = S.pylon, FY = S.FY;
    const M = new PBRBuilder(), white = C(0xf4f2ec), red = C(0xd8452a), rm = [0.45, 0.4];
    M.box(P.x - 0.9, P.x + 0.9, 0, FY + 0.6, P.z - 0.5, P.z + 0.5, C(0xb8a284), [0.9, 0]);
    for (const dx of [-0.5, 0.5]) M.box(P.x + dx - 0.16, P.x + dx + 0.16, FY + 0.6, FY + 15.2, P.z - 0.16, P.z + 0.16, dx < 0 ? white : red, rm);
    // the panels' backs and edges (the faces are the sign texture)
    M.box(P.x - 0.95, P.x + 0.95, FY + 6.0, FY + 13.0, P.z - 0.25, P.z + 0.25, C(0x16a59c), rm);
    M.box(P.x - 2.9, P.x + 2.9, FY + 4.0, FY + 5.6, P.z - 0.22, P.z + 0.22, C(0xe8261c), rm);
    M.box(P.x - 2.9, P.x + 2.9, FY + 3.2, FY + 3.95, P.z - 0.18, P.z + 0.18, white, rm);
    M.box(P.x - 2.9, P.x + 2.9, FY + 1.6, FY + 3.1, P.z - 0.18, P.z + 0.18, white, rm);
    this.add(M, this.metal, true);
    const Sg = new PBRBuilder();
    for (const s of [1, -1]) {
      const z = P.z + s * 0.26, t = [s, 0, 0], x0 = s > 0 ? P.x - 0.95 : P.x + 0.95;
      this.signQuad(Sg, 'pyl', [x0, FY + 6.0, z], t, 1.9, 7.0);
      const xb = s > 0 ? P.x - 2.9 : P.x + 2.9;
      this.signQuad(Sg, 'bowl', [xb, FY + 4.0, P.z + s * 0.23], t, 5.8, 1.6);
      this.signQuad(Sg, 'extras', [xb, FY + 3.2, P.z + s * 0.19], t, 5.8, 0.75);
      this.signQuad(Sg, 'reader', [xb, FY + 1.6, P.z + s * 0.19], t, 5.8, 1.5);
    }
    this.pylonSign = this.add(Sg, this.signM, false);
    // the pin on top: lathed, white with the two red stripes, floodlit at night
    const pts = BW_PIN_PROFILE.map(([r, y]) => new THREE.Vector2(r * 9, y * 9));
    const pg = new THREE.LatheGeometry(pts, 24);
    const pin = new THREE.Mesh(pg, this.pinSignMat()); pin.position.set(P.x, FY + 15.2, P.z); pin.castShadow = true; scene.add(pin); this.bigPin = pin;
    // the ring round it (neon), the starburst above
    const Ne = { p: [], c: [] }, rc = [1.0, 0.24, 0.62], n = 40, rx = 2.6, rz = 1.2, ry = FY + 16.6;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, tilt = 0.32;
      const p0 = [P.x + Math.cos(a0) * rx, ry + Math.sin(a0) * rz * tilt, P.z + Math.sin(a0) * rz], p1 = [P.x + Math.cos(a1) * rx, ry + Math.sin(a1) * rz * tilt, P.z + Math.sin(a1) * rz];
      this.tube(Ne, p0, p1, 0.07, rc);
    }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r = k % 2 ? 0.7 : 1.4; this.tube(Ne, [P.x, FY + 19.3, P.z], [P.x + Math.cos(a) * r, FY + 19.3 + Math.sin(a) * r, P.z], 0.05, [1.0, 0.82, 0.24]); }
    this.pylonNeon = this.vMesh(Ne, this.neonM);
    // a bulb run up both posts (chasing)
    this.pylonBulbs = [];
  },
  pinSignMat() {
    const m = new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.35, metalness: 0 }), U = this.U.uSign;
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m); sh.uniforms.uK = U;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPY = position.y / 9.0;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK; varying float vPY;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nif ((vPY > 0.2485 && vPY < 0.2595) || (vPY > 0.2705 && vPY < 0.2815)) diffuseColor.rgb = vec3(0.78, 0.06, 0.12);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * smoothstep(0.6, 1.2, uK) * 0.55;');
    };
    m.customProgramCacheKey = () => 'bw-bigpin';
    return m;
  },
  lotBits() {
    const S = BW, Lt = S.lot, FY = S.FY;
    // a low hedge along the street front, the curbs of the planting strips
    const H = new PBRBuilder(), hedge = C(0x3e6a34), curb = C(0xc8c4ba);
    H.box(S.blk.x0 + 6.0, S.blk.x1 - 0.4, FY, FY + 0.75, Lt.aisleS[1] + 0.6, Lt.aisleS[1] + 1.5, hedge, [0.95, 0]);
    H.box(Lt.walkW[0], Lt.walkW[0] + 0.15, FY, FY + 0.15, S.b.z0 + 2, S.b.z1, curb, [0.8, 0]);
    this.add(H, this.metal, true);
  },
  // ---------- inside ----------
  room() {
    const S = BW, B = S.b, FY = S.FY, I = { x0: B.x0 + S.wall, x1: B.x1 - S.wall, z0: B.z0 + S.wall, z1: B.z1 - S.wall }, par = this.inside;
    const Zf = S.foul, bed = S.bed;
    // floors: the carpet across the settees, the concourse, the lobby and the arcade; the bar's own; the side aisle
    const Fc = new PBRBuilder(), fw = C(0xffffff);
    const fl = (Bd, x0, x1, z0, z1) => Bd.quad([x0, FY + 0.003, z0], [x0, FY + 0.003, z1], [x1, FY + 0.003, z1], [x1, FY + 0.003, z0], fw, [0.95, 0]);
    fl(Fc, S.partX, I.x1, Zf + S.appr, I.z1); fl(Fc, I.x0, S.partX, S.arcade.z0, I.z1); fl(Fc, bed.x1, I.x1, S.mask.z, Zf + S.appr);
    fl(Fc, S.doors[0], S.doors[1], I.z1, B.z1 + 0.01);
    this.add(Fc, this.carpet, false, par);
    const Fb = new PBRBuilder(); fl(Fb, I.x0, S.partX, S.boh.z1, S.arcade.z0); this.add(Fb, this.barCarpet, false, par);
    // ceilings: the dark tiles over everything, lowered over the concourse
    const Cl = new PBRBuilder(), cw = C(0xffffff), cY = FY + S.ceil, cC = FY + S.ceilC, cB = FY + S.ceilB;
    const ce = (x0, x1, z0, z1, y) => Cl.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], cw, [0.95, 0]);
    ce(S.partX, I.x1, I.z0, S.rail.z0, cY); ce(S.partX, I.x1, S.rail.z0, I.z1, cC); ce(I.x0, S.partX, I.z0, I.z1, cB);
    // (the steps between the ceiling heights)
    Cl.quadOut([S.partX, cC, S.rail.z0], [I.x1, cC, S.rail.z0], [I.x1, cY, S.rail.z0], [S.partX, cY, S.rail.z0], cw, [0.95, 0], [0, 0, -1]);
    Cl.quadOut([S.partX, cB, I.z0], [S.partX, cB, I.z1], [S.partX, cY, I.z1], [S.partX, cY, I.z0], cw, [0.95, 0], [1, 0, 0]);
    this.add(Cl, this.tiles, false, par);
    // walls: walnut panelling to 1.2 m, above it the mural down the east side, dark teal elsewhere
    const Wd = new PBRBuilder(), Wp = new PBRBuilder(), Mu = new PBRBuilder(), wc = C(0xffffff), teal = C(0x1c4a52);
    const wall = (ax, az, bx, bz, n, y0, y1, Bd, col) => Bd.quadOut([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], col, [0.85, 0], n);
    const panelled = (ax, az, bx, bz, n, top) => { wall(ax, az, bx, bz, n, FY, FY + 1.2, Wd, wc); wall(ax, az, bx, bz, n, FY + 1.2, top, Wp, teal); };
    // east wall: the side aisle along lane 12, the approach, the concourse
    wall(I.x1, S.mask.z, I.x1, Zf + S.appr, [-1, 0, 0], FY, FY + 1.2, Wd, wc);
    Mu.quad([I.x1, FY + 1.2, S.mask.z], [I.x1, FY + 1.2, Zf + S.appr], [I.x1, FY + S.ceil, Zf + S.appr], [I.x1, FY + S.ceil, S.mask.z], wc, [0.8, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
    panelled(I.x1, Zf + S.appr, I.x1, I.z1, [-1, 0, 0], FY + S.ceilC);
    // the south wall inside (the doors' gap), the west walls (the arcade's, the bar's back bar wall), the BOH's
    panelled(I.x0, I.z1, S.doors[0], I.z1, [0, 0, -1], FY + S.ceilC); panelled(S.doors[1], I.z1, I.x1, I.z1, [0, 0, -1], FY + S.ceilC);
    panelled(I.x0, S.arcade.z0, I.x0, I.z1, [1, 0, 0], FY + S.ceilB);
    wall(I.x0, S.boh.z1, I.x0, S.arcade.z0, [1, 0, 0], FY, FY + S.ceilB, Wp, C(0x2a1c18));
    panelled(I.x0, S.boh.z1, S.partX + 0.2, S.boh.z1, [0, 0, 1], FY + S.ceilB);
    // the BOH's block where it meets the lanes (behind the partition), the wall over the partition
    wall(S.partX + 0.2, S.boh.z1, S.partX + 0.2, I.z0, [1, 0, 0], FY, FY + S.ceil, Wp, teal);
    this.add(Wd, this.wood, false, par); this.add(Wp, this.room0, false, par); this.add(Mu, this.mural, false, par);
    // the partition between the bar and lane 1 (panelled, a chrome rail on top), the arcade's partition
    const Pt = new PBRBuilder(), chrome = C(0xd8dce0);
    Pt.box(S.partX, S.partX + 0.2, FY, FY + 1.1, S.boh.z1, 677.0, C(0x5a3a24), [0.7, 0]);
    Pt.box(S.partX - 0.02, S.partX + 0.22, FY + 1.1, FY + 1.15, S.boh.z1, 677.0, chrome, [0.15, 1]);
    Pt.box(I.x0, 600.6, FY, FY + 2.4, S.arcade.z0 - 0.15, S.arcade.z0, C(0x2a1c18), [0.8, 0]);
    this.add(Pt, this.room0, false, par);
    // the signs inside: RESTROOMS and STAFF ONLY on the BOH's wall, COCKTAILS, ARCADE
    const Sg = new PBRBuilder();
    this.signQuad(Sg, 'rest', [596.0, FY + 2.15, S.boh.z1 + 0.02], [1, 0, 0], 2.0, 0.42);
    this.signQuad(Sg, 'staff', [601.3, FY + 2.15, S.boh.z1 + 0.02], [1, 0, 0], 2.0, 0.42);
    this.signQuad(Sg, 'arcadeS', [599.2, FY + 2.55, S.arcade.z0 + 0.02], [-1, 0, 0], 2.6, 0.7);
    this.add(Sg, this.inSign, false, par);
    // the doors in the BOH's wall (to the restrooms, the kitchen)
    const Dr = new PBRBuilder();
    for (const dx of [595.2, 597.6, 602.2]) Dr.box(dx, dx + 1.0, FY, FY + 2.1, S.boh.z1, S.boh.z1 + 0.04, C(0x6a4a30), [0.6, 0]);
    this.add(Dr, this.wood, false, par);
    // lights: rows of strips over the approach and down the lanes, globes over the concourse, the bar's pendants
    const Lt = { p: [], c: [] }, warm = [1.0, 0.9, 0.72], cool = [0.95, 0.97, 1.0];
    for (const zz of [Zf + 1.2, Zf + 3.4, Zf - 3, Zf - 8, Zf - 13]) this.strip(Lt, S.partX + 0.4, I.x1 - 0.4, cY - 0.02, zz, 0.16, cool);
    for (let x = 607.5; x < 627; x += 3.4) for (const zz of [686.2, 690.8]) this.disc(Lt, x, cC - 0.02, zz, 0.3, warm);
    for (let z = 667; z < 682; z += 2.4) this.disc(Lt, 595.4, cB - 0.02, z, 0.22, warm);
    for (const [tx, tz] of S.tables.map(t => [t.x, t.z])) this.disc(Lt, tx, cB - 0.02, tz, 0.26, warm);
    this.roomLights = this.vMesh(Lt, this.lightM, par);
    // black lights: purple tubes along the ceiling's edges, on for cosmic bowling
    const Uv = { p: [], c: [] }, pu = [0.5, 0.15, 1.0];
    for (const zz of [Zf + 2.3, Zf - 5.5, Zf - 11]) this.tube(Uv, [S.partX + 0.5, cY - 0.08, zz], [I.x1 - 0.5, cY - 0.08, zz], 0.04, pu);
    for (const zz of [685, 689.5, 692.5]) this.tube(Uv, [S.partX + 0.5, cC - 0.08, zz], [I.x1 - 0.5, cC - 0.08, zz], 0.04, pu);
    this.tube(Uv, [I.x0 + 0.5, cB - 0.08, 686], [I.x0 + 0.5, cB - 0.08, 693], 0.04, pu);
    this.uvLights = this.vMesh(Uv, this.uvM, par);
  },
  strip(L, x0, x1, y, z, w, col) { const P = [[x0, y, z - w / 2], [x1, y, z - w / 2], [x1, y, z + w / 2], [x0, y, z + w / 2]]; for (const i of [0, 1, 2, 0, 2, 3]) { L.p.push(...P[i]); L.c.push(...col); } },
  // ---------- the lanes: one mesh, its look worked out per board in the shader ----------
  laneMaterial() {
    const U = this.U, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0, envMapIntensity: 1.0 });
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m);
      sh.uniforms.uRoom = U.uRoom; sh.uniforms.uUV = U.uUV; sh.uniforms.uT = Atmos.U.uTime; sh.uniforms.uSweep = U.uSweep;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLn; varying vec4 vLn; varying vec3 vWL;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLn = aLn; vWL = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = '#define OWN_ENV\n' + sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uRoom, uUV, uT, uSweep; varying vec4 vLn; varying vec3 vWL;
      float bwH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float bwN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bwH(i), bwH(i + vec2(1, 0)), f.x), mix(bwH(i + vec2(0, 1)), bwH(i + vec2(1, 1)), f.x), f.y); }
      // a dot on board b (counted from the right, 1-39) at z
      float bwDot(vec2 q, float b, float z, float r) { float x = 0.527 - (b - 0.5) * 0.027; return 1.0 - smoothstep(r - 0.002, r, length(q - vec2(x, z))); }
      float bwArrow(vec2 q, float b, float tip) { float x = 0.527 - (b - 0.5) * 0.027, u = tip - q.y; if (u < 0.0 || u > 0.17) return 0.0; return 1.0 - smoothstep(0.0, 0.0015, abs(q.x - x) - 0.0135 * u / 0.17); }
      vec3 bwLaneCol; float bwRough, bwMark, bwGlowK;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 q = vLn.xy; float kind = vLn.z, lane = vLn.w;
        bwMark = 0.0; bwGlowK = 0.0;
        if (kind < 0.5 || kind > 0.5 && kind < 1.5) {
          // boards: 39 across the lane (and on across the approach), each its own shade; long grain along it
          float bi = floor((q.x + 0.527) / 0.027), hb = bwH(vec2(bi, lane * 7.0 + floor(q.y / 4.2)));
          bool pine = kind > 0.5 && q.y > 4.6 && q.y < 17.9;
          vec3 maple = mix(vec3(0.86, 0.68, 0.46), vec3(0.93, 0.78, 0.56), hb);
          vec3 pn = mix(vec3(0.8, 0.58, 0.34), vec3(0.88, 0.67, 0.42), hb);
          vec3 c = pine ? pn : maple;
          float gr = bwN(vec2(q.x * 260.0 + bi * 3.1, q.y * 1.4)) * 0.6 + bwN(vec2(q.x * 900.0, q.y * 6.0)) * 0.4;
          c *= 0.9 + 0.16 * gr;
          float seam = 1.0 - smoothstep(0.0, 0.0012, abs(fract((q.x + 0.527) / 0.027) - 0.5) * 0.027 - 0.0128);
          c *= 1.0 - 0.18 * seam;
          if (kind > 0.5 && q.y > 4.6 && q.y < 4.62) c *= 0.75;
          // the markings: the foul line, the dots at 7 feet, the arrows at 12 to 16 feet, the approach dots, the
          // pin spots on the deck
          float mk = 0.0;
          if (kind > 0.5) {
            if (q.y < 0.0095) mk = 1.0;
            for (int i = 0; i < 5; i++) { float b = float(i == 0 ? 3 : i == 1 ? 5 : i == 2 ? 8 : i == 3 ? 11 : 14); mk = max(mk, bwDot(q, b, 2.134, 0.0075)); mk = max(mk, bwDot(q, 40.0 - b, 2.134, 0.0075)); }
            for (int i = 0; i < 7; i++) { float b = 5.0 + float(i) * 5.0, tip = 3.96 + 0.305 * (3.0 - abs(float(i) - 3.0)); mk = max(mk, bwArrow(q, b, tip)); }
            if (q.y > 18.0) {
              for (int r = 0; r < 4; r++) for (int k = 0; k <= 3; k++) { if (k > r) continue; vec2 sp = vec2((float(k) - float(r) * 0.5) * 0.3048, 18.288 + float(r) * 0.26397); mk = max(mk, (1.0 - smoothstep(0.024, 0.027, length(q - sp))) * 0.8); }
            }
          } else {
            for (int i = 0; i < 6; i++) { float b = float(i == 0 ? 3 : i == 1 ? 5 : i == 2 ? 8 : i == 3 ? 11 : i == 4 ? 14 : 20);
              for (int j = 0; j < 3; j++) { float z = j == 0 ? -0.15 : j == 1 ? -3.66 : -4.57; mk = max(mk, bwDot(q, b, z, 0.009)); if (b < 19.0) mk = max(mk, bwDot(q, 40.0 - b, z, 0.009)); } }
          }
          c = mix(c, vec3(0.05, 0.04, 0.035), mk);
          bwMark = mk;
          bwLaneCol = c;
          // the oil: glassy down the front of the lane and the middle boards, drier toward the back end
          float oil = kind > 0.5 ? (1.0 - smoothstep(11.0, 13.5, q.y)) * (1.0 - smoothstep(0.32, 0.5, abs(q.x)) * 0.5) : 0.0;
          bwRough = mix(kind > 0.5 ? 0.16 : 0.22, 0.045, oil);
          if (kind > 0.5 && q.y > 17.9) bwRough = 0.25;
        } else if (kind < 2.5) {
          // the gutters: black, polished
          bwLaneCol = vec3(0.04, 0.042, 0.048); bwRough = 0.28;
        } else {
          // the caps between the lanes: dark grey composite with a lighter edge
          bwLaneCol = vec3(0.13, 0.135, 0.15); bwRough = 0.4;
        }
        diffuseColor.rgb = bwLaneCol;
      }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = bwRough;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec2 q = vLn.xy; float kind = vLn.z;
        // the room's lights on the lane: the strips over the approach, the pin decks under the masking units' lamps
        float L = 0.36 + 0.22 * exp(-pow((q.y + 1.5) / 3.0, 2.0)) + 0.85 * exp(-pow((q.y - 18.7) / 0.8, 2.0)) * step(-0.5, q.y);
        totalEmissiveRadiance += diffuseColor.rgb * uRoom * L * 0.85;
        // cosmic: the arrows and the dots glow, colours wheel slowly down the lanes
        vec3 neon = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + q.y * 0.045 - uT * 0.12 + vLn.w * 0.08));
        totalEmissiveRadiance += neon * bwMark * uUV * 1.6;
        float spots = 0.0;
        for (int i = 0; i < 3; i++) { vec2 cc = vec2(sin(uT * (0.4 + float(i) * 0.13) + float(i) * 2.1) * 0.35, mod(uT * (1.4 + float(i) * 0.4) + float(i) * 6.0, 22.0) - 3.0); spots += 1.0 - smoothstep(0.12, 0.3, length(q - cc)); }
        totalEmissiveRadiance += neon.zxy * spots * uUV * 0.5 * (kind < 1.5 ? 1.0 : 0.3);
      }`);
    };
    m.customProgramCacheKey = () => 'bw-lane';
    m.userData.noWet = true;
    return m;
  },
  lanes() {
    const S = BW, FY = S.FY, Zf = S.foul, par = this.inside, H = BWP;
    const P = [], N = [], A = [], I = [];
    let vi = 0;
    // a quad in world space with lane coordinates (x across, z down the lane) at its corners
    const quad = (pts, ln, kind, lane, up = [0, 1, 0]) => {
      const e1 = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]], e2 = [pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], pts[2][2] - pts[0][2]];
      let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const nl = Math.hypot(...n) || 1; n = n.map(v => v / nl);
      let ord = [0, 1, 2, 3];
      if (n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0) { ord = [0, 3, 2, 1]; n = n.map(v => -v); }
      for (const k of ord) { P.push(...pts[k]); N.push(...n); A.push(ln[k][0], ln[k][1], kind, lane); }
      I.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3); vi += 4;
    };
    const W = (i, x, z) => [bwLaneX(i) + x, z];
    for (let i = 0; i < S.n; i++) {
      const xc = bwLaneX(i), w = (x, y, z) => [xc + x, FY + y, Zf - z];
      // the approach: the lane's share of the floor behind the foul line (the outer lanes to the walls)
      const ax0 = i === 0 ? S.partX - xc : -S.pitch / 2, ax1 = i === S.n - 1 ? S.b.x1 - S.wall - xc : S.pitch / 2;
      quad([w(ax0, 0, -S.appr), w(ax1, 0, -S.appr), w(ax1, 0, 0), w(ax0, 0, 0)], [[ax0, -S.appr], [ax1, -S.appr], [ax1, 0], [ax0, 0]], 0, i);
      // the lane, foul line to the deck's edge
      quad([w(-H.half, 0, 0), w(H.half, 0, 0), w(H.half, 0, H.pit), w(-H.half, 0, H.pit)], [[-H.half, 0], [H.half, 0], [H.half, H.pit], [-H.half, H.pit]], 1, i);
      // the gutters: the arc across each, in six strips
      for (const s of [-1, 1]) {
        const seg = 6;
        for (let k = 0; k < seg; k++) {
          const xa = H.half + H.gut * k / seg, xb = H.half + H.gut * (k + 1) / seg;
          const ya = H.gutY - Math.sqrt(Math.max(0, H.gutR * H.gutR - (xa - H.gutX) ** 2)), yb = H.gutY - Math.sqrt(Math.max(0, H.gutR * H.gutR - (xb - H.gutX) ** 2));
          quad([w(s * xa, ya, 0), w(s * xb, yb, 0), w(s * xb, yb, H.pit), w(s * xa, ya, H.pit)], [[s * xa, 0], [s * xb, 0], [s * xb, H.pit], [s * xa, H.pit]], 2, i);
        }
      }
      // the caps: from this lane's gutter to the next one's (and out to the walls at the ends)
      const c0 = i === 0 ? S.partX - xc : -S.pitch / 2, c1 = i === S.n - 1 ? S.pitch / 2 : S.pitch / 2;
      for (const [a, b] of [[c0, -H.half - H.gut], [H.half + H.gut, c1]]) if (b > a + 0.001) quad([w(a, 0.012, 0), w(b, 0.012, 0), w(b, 0.012, H.pit), w(a, 0.012, H.pit)], [[a, 0], [b, 0], [b, H.pit], [a, H.pit]], 3, i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aLn', new THREE.Float32BufferAttribute(A, 4));
    g.setIndex(I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.laneMat); m.receiveShadow = true; m.matrixAutoUpdate = false; par.add(m); this.laneMesh = m;
    void W;
    // the pits behind the decks, the kickbacks either side, the curtains at the back, the dark of the machines
    const K = new PBRBuilder(), blk = C(0x0c0c0e), kick = C(0x1a1612), brass = C(0xb8903a);
    const zDeck = Zf - H.pit, zBack = Zf - H.cushion, zKick = Zf - 16.9;
    for (let i = 0; i < S.n; i++) {
      const xc = bwLaneX(i);
      K.quadOut([xc - 0.85, FY - 0.3, zDeck], [xc + 0.85, FY - 0.3, zDeck], [xc + 0.85, FY - 0.3, zBack], [xc - 0.85, FY - 0.3, zBack], blk, [0.9, 0], [0, 1, 0]);
      K.quadOut([xc - 0.85, FY - 0.3, zDeck], [xc + 0.85, FY - 0.3, zDeck], [xc + 0.85, FY, zDeck], [xc - 0.85, FY, zDeck], blk, [0.9, 0], [0, 0, -1]);
      K.quadOut([xc - 0.85, FY - 0.3, zBack], [xc + 0.85, FY - 0.3, zBack], [xc + 0.85, FY + S.mask.y0 + 0.2, zBack], [xc - 0.85, FY + S.mask.y0 + 0.2, zBack], C(0x050506), [0.95, 0], [0, 0, 1]);
      for (const s of [-1, 1]) {
        const xi = xc + s * H.wall;
        K.box(Math.min(xi, xi + s * 0.07), Math.max(xi, xi + s * 0.07), FY - 0.3, FY + S.mask.y0, zBack, zKick, kick, [0.6, 0]);
        K.box(Math.min(xi, xi + s * 0.07), Math.max(xi, xi + s * 0.07), FY + 0.42, FY + 0.47, zDeck + 0.3, zKick, brass, [0.3, 0.9]);
      }
    }
    // (behind the curtains: the machines in the dark)
    K.quadOut([S.bed.x0, FY - 0.3, zBack - 0.02], [S.bed.x1, FY - 0.3, zBack - 0.02], [S.bed.x1, FY + S.ceil, zBack - 0.02], [S.bed.x0, FY + S.ceil, zBack - 0.02], C(0x040405), [0.95, 0], [0, 0, 1]);
    this.add(K, this.room0, false, par);
  },
  masking() {
    const S = BW, FY = S.FY, Mk = S.mask, par = this.inside, x0 = S.partX + 0.2, x1 = S.b.x1 - S.wall;
    const tex = this.maskTex();
    this.maskM = this.roomMat('Mask', { map: tex }, 1.0);
    { const base = this.maskM.onBeforeCompile; this.maskM.onBeforeCompile = sh => { base(sh); sh.fragmentShader = sh.fragmentShader.replace('totalEmissiveRadiance += diffuseColor.rgb * uRoom * 0.42;', 'totalEmissiveRadiance += diffuseColor.rgb * mix(0.25, 1.3, uRoom);'); }; this.maskM.customProgramCacheKey = () => 'pbr-bwMask'; }
    const B = new PBRBuilder(), w = C(0xffffff);
    const tilt = 0.18;
    B.quad([x0, FY + Mk.y0, Mk.z], [x1, FY + Mk.y0, Mk.z], [x1, FY + Mk.y1, Mk.z - tilt], [x0, FY + Mk.y1, Mk.z - tilt], w, [0.6, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
    this.add(B, this.maskM, false, par);
    // its underside (with the pin lights in it), the soffit above it to the ceiling
    const D = new PBRBuilder(), dark = C(0x101114);
    D.quadOut([x0, FY + Mk.y0, Mk.z], [x1, FY + Mk.y0, Mk.z], [x1, FY + Mk.y0, S.foul - BWP.cushion], [x0, FY + Mk.y0, S.foul - BWP.cushion], dark, [0.9, 0], [0, -1, 0]);
    D.quadOut([x0, FY + Mk.y1, Mk.z - tilt], [x1, FY + Mk.y1, Mk.z - tilt], [x1, FY + S.ceil, Mk.z - tilt], [x0, FY + S.ceil, Mk.z - tilt], C(0x1a1c22), [0.9, 0], [0, 0, 1]);
    this.add(D, this.room0, false, par);
    const Lt = { p: [], c: [] };
    for (let i = 0; i < S.n; i++) for (const dx of [-0.42, 0, 0.42]) this.disc(Lt, bwLaneX(i) + dx, FY + Mk.y0 - 0.005, Mk.z - 0.4, 0.07, [1, 0.98, 0.92]);
    this.pinLights = this.vMesh(Lt, this.lightM, par);
  },
  // the masking units' band: deep space, planets and rings, stars, the name in the middle, each lane's number
  maskTex() {
    const S = BW, x0 = S.partX + 0.2, x1 = S.b.x1 - S.wall, len = x1 - x0, Wd = 4096, Hd = 384, [c, g] = this.canvas(Wd, Hd), R = mulberry32(1951);
    const px = x => (x - x0) / len * Wd;
    const sky = g.createLinearGradient(0, 0, 0, Hd); sky.addColorStop(0, '#0b0e30'); sky.addColorStop(1, '#2a1250');
    g.fillStyle = sky; g.fillRect(0, 0, Wd, Hd);
    for (let k = 0; k < 700; k++) { g.fillStyle = `rgba(255,255,255,${0.35 + R() * 0.65})`; const s = R() < 0.92 ? 2 : 4; g.fillRect(R() * Wd, R() * Hd, s, s); }
    const neon = ['#ff3ea5', '#2af0e0', '#ffd23a', '#7a5cff', '#ff7a2a', '#5aff6a'];
    // a planet over each pair of lanes, alternating with ringed ones
    for (let k = 0; k < S.n / 2; k++) {
      const cx = px((bwLaneX(2 * k) + bwLaneX(2 * k + 1)) / 2), cy = Hd * 0.42, r = 64 + R() * 18, col = neon[k % neon.length];
      const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, col); gr.addColorStop(1, '#1a1040');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
      if (k % 2 === 0) { g.strokeStyle = neon[(k + 2) % neon.length]; g.lineWidth = 9; g.beginPath(); g.ellipse(cx, cy, r * 1.9, r * 0.38, -0.2, 0, TAU); g.stroke(); }
      for (let j = 0; j < 4; j++) { const sx = cx + (R() - 0.5) * 300, sy = R() * Hd * 0.8, s = 10 + R() * 14; g.strokeStyle = neon[Math.floor(R() * neon.length)]; g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 8; a++) { const t = a / 8 * TAU; g.moveTo(sx, sy); g.lineTo(sx + Math.cos(t) * s * (a % 2 ? 0.5 : 1), sy + Math.sin(t) * s * (a % 2 ? 0.5 : 1)); } g.stroke(); }
    }
    // the lane numbers: a lit box low in the middle of each lane
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < S.n; i++) {
      const cx = px(bwLaneX(i));
      g.fillStyle = '#f4f2ea'; g.beginPath(); g.roundRect(cx - 44, Hd - 92, 88, 70, 12); g.fill();
      g.font = `400 52px ${BW_FONT}`; g.fillStyle = '#121636'; g.fillText(String(i + 1), cx, Hd - 54);
    }
    // the name between lanes 6 and 7
    g.font = `400 70px ${BW_SCRIPT}`; g.fillStyle = '#ffd23a'; g.fillText('Orbit Bowl', px((bwLaneX(5) + bwLaneX(6)) / 2), Hd * 0.82);
    return this.tex(c);
  },
  // ---------- behind the approach: the ball returns, the consoles, the settees, the monitors overhead ----------
  approach() {
    const S = BW, FY = S.FY, par = this.inside, R = S.ret;
    const M = new PBRBuilder(), chrome = C(0xd8dce0), turq = C(0x16a59c), orange = C(0xe8742a), dark = C(0x1a1c20), rmC = [0.15, 1], rmP = [0.35, 0];
    for (const P of S.pairs) {
      const x = P.x;
      // the ball return: the hood the balls come up out of, the rack they roll down onto, the blower on top
      M.box(x - 0.28, x + 0.28, FY, FY + 0.62, R.z0, R.z1, turq, rmP);
      M.cyl(x, (R.z0 + R.z1) / 2, 0.28, 0.28, FY + 0.62, FY + 0.62, turq, rmP, 12, false);
      { const seg = 10, zc = (R.z0 + R.z1) / 2, hz = (R.z1 - R.z0) / 2;
        for (let k = 0; k < seg; k++) { const a0 = k / seg * Math.PI, a1 = (k + 1) / seg * Math.PI;
          M.quadOut([x - 0.28, FY + 0.62 + Math.sin(a0) * 0.24, zc - Math.cos(a0) * hz], [x + 0.28, FY + 0.62 + Math.sin(a0) * 0.24, zc - Math.cos(a0) * hz], [x + 0.28, FY + 0.62 + Math.sin(a1) * 0.24, zc - Math.cos(a1) * hz], [x - 0.28, FY + 0.62 + Math.sin(a1) * 0.24, zc - Math.cos(a1) * hz], turq, rmP, [0, Math.sin((a0 + a1) / 2), -Math.cos((a0 + a1) / 2)]); }
        M.quadOut([x - 0.28, FY, zc - hz], [x - 0.28, FY + 0.62, zc - hz], [x - 0.28, FY + 0.62, zc + hz], [x - 0.28, FY, zc + hz], turq, rmP, [-1, 0, 0]);
      }
      // (the opening the balls come out of, toward the rack)
      M.box(x - 0.15, x + 0.15, FY + 0.5, FY + 0.76, R.z1 - 0.02, R.z1 + 0.01, C(0x050506), [0.9, 0]);
      for (const dx of [-0.085, 0.085]) M.box(x + dx - 0.015, x + dx + 0.015, FY + 0.6, FY + 0.63, R.z1, R.z2, chrome, rmC);
      for (const dx of [-0.2, 0.2]) M.box(x + dx - 0.02, x + dx + 0.02, FY, FY + 0.66, R.z1, R.z2, chrome, rmC);
      M.box(x - 0.22, x + 0.22, FY + 0.5, FY + 0.54, R.z2 - 0.05, R.z2, chrome, rmC);
      M.box(x - 0.12, x + 0.12, FY + 0.86, FY + 0.96, R.z0 + 0.25, R.z0 + 0.55, C(0x2a2c30), [0.4, 0.6]);
      // the console: a pedestal with a tilted screen
      M.box(x - 0.2, x + 0.2, FY, FY + 0.82, S.console - 0.16, S.console + 0.16, dark, [0.4, 0.3]);
      // the settee: six moulded seats on a chrome frame, alternating orange and turquoise
      const st = S.settee;
      M.box(x - 1.45, x + 1.45, FY + 0.06, FY + 0.1, st.z0 + 0.1, st.back - 0.05, chrome, rmC);
      for (const s of P.seats) {
        const col = Math.round((s.x - x + 1.25) / 0.5) % 2 ? turq : orange;
        M.box(s.x - 0.22, s.x + 0.22, FY + 0.36, FY + 0.45, st.z0, st.z1, col, rmP);
        M.box(s.x - 0.22, s.x + 0.22, FY + 0.45, FY + 0.95, st.z1, st.z1 + 0.08, col, rmP);
        M.box(s.x - 0.03, s.x + 0.03, FY + 0.1, FY + 0.36, (st.z0 + st.z1) / 2 - 0.03, (st.z0 + st.z1) / 2 + 0.03, chrome, rmC);
      }
      // the monitors: one over each lane, angled down toward the settee, on a pole from the ceiling
      for (const li of P.lanes) {
        const lx = bwLaneX(li);
        M.box(lx - 0.025, lx + 0.025, FY + 3.42, FY + S.ceil, 678.35, 678.4, chrome, rmC);
        M.obox(lx, 678.38, 1.24, 0.08, FY + 2.72, FY + 3.42, 0, dark, [0.4, 0.4]);
      }
    }
    // the rail between the settees and the concourse, the racks of house balls along it
    for (let k = 0; k < S.n / 2; k++) {
      const a = S.gaps[k] + 0.55, b = S.gaps[k + 1] - 0.55;
      M.box(a, b, FY, FY + S.rail.h - 0.05, S.rail.z0, S.rail.z1, C(0x4a2e1c), [0.6, 0]);
      M.box(a - 0.02, b + 0.02, FY + S.rail.h - 0.05, FY + S.rail.h, S.rail.z0 - 0.03, S.rail.z1 + 0.03, chrome, rmC);
      const ra = a + 0.2, rb = b - 0.2;
      // (two tiers, each a pair of rails the balls sit in, the rails 14 cm apart)
      const rz = (S.racks.z0 + S.racks.z1) / 2;
      for (const y of [0.42, 0.86]) for (const dz of [-0.07, 0.07]) M.box(ra, rb, FY + y, FY + y + 0.03, rz + dz - 0.012, rz + dz + 0.012, chrome, rmC);
      for (const xx of [ra, rb]) for (const y of [0.42, 0.86]) M.box(xx - 0.02, xx + 0.02, FY + y - 0.06, FY + y + 0.03, S.racks.z0, S.racks.z1, chrome, rmC);
      for (const xx of [ra, rb]) M.box(xx - 0.025, xx + 0.025, FY, FY + 0.95, S.racks.z0, S.racks.z1, chrome, rmC);
    }
    this.add(M, this.roomMat('Appr', {}, 0.9), false, par);
  },
  // the concourse's high tables and stools, the lobby's bench, the trophy case
  concourse() {
    const S = BW, FY = S.FY, par = this.inside;
    const M = new PBRBuilder(), chrome = C(0xd8dce0), red = C(0xc8302a), rmC = [0.15, 1];
    for (const t of S.highs) {
      M.cyl(t.x, t.z, 0.04, 0.04, FY, FY + 1.02, chrome, rmC, 8);
      M.cyl(t.x, t.z, 0.25, 0.25, FY, FY + 0.02, chrome, rmC, 12);
      for (const a of [0, Math.PI]) { const sx = t.x + Math.cos(a) * 0.62, sz = t.z + Math.sin(a) * 0.62; M.cyl(sx, sz, 0.025, 0.025, FY, FY + 0.72, chrome, rmC, 6); M.cyl(sx, sz, 0.19, 0.19, FY + 0.72, FY + 0.8, red, [0.4, 0], 12); }
    }
    this.add(M, this.roomMat('Conc', {}, 0.6), false, par);
    const T = new PBRBuilder(), w = C(0xffffff);
    for (const t of S.highs) { T.cyl(t.x, t.z, 0.38, 0.38, FY + 1.02, FY + 1.06, w, [0.4, 0], 16); }
    this.add(T, this.lam, false, par);
  },
  desk() {
    const S = BW, FY = S.FY, D = S.desk, Cb = S.cubby, par = this.inside;
    // the front in the boomerang laminate, a stainless top, the return at the east end
    const L = new PBRBuilder(), w = C(0xffffff);
    L.quadOut([D.x0, FY, D.z0], [D.x1, FY, D.z0], [D.x1, FY + D.h - 0.04, D.z0], [D.x0, FY + D.h - 0.04, D.z0], w, [0.5, 0], [0, 0, -1]);
    L.quadOut([D.x0, FY, D.z0], [D.x0, FY, D.z1], [D.x0, FY + D.h - 0.04, D.z1], [D.x0, FY + D.h - 0.04, D.z0], w, [0.5, 0], [-1, 0, 0]);
    this.add(L, this.lam, false, par);
    const M = new PBRBuilder(), steel = C(0xc8ccd0), dark = C(0x2a2c30);
    M.box(D.x0 - 0.04, D.x1 + 0.04, FY + D.h - 0.04, FY + D.h, D.z0 - 0.06, D.z1 + 0.02, steel, [0.25, 0.9]);
    M.box(D.x1 - 0.8, D.x1, FY, FY + D.h, D.z1, D.z1 + 1.4, C(0x5a3a24), [0.6, 0]);
    // the register, a screen, the shoe spray, the microphone
    M.box(619.9, 620.5, FY + D.h, FY + D.h + 0.22, D.z0 + 0.15, D.z0 + 0.6, dark, [0.4, 0.4]);
    M.box(616.4, 617.0, FY + D.h, FY + D.h + 0.38, D.z0 + 0.3, D.z0 + 0.36, dark, [0.4, 0.4]);
    M.cyl(622.4, D.z0 + 0.4, 0.035, 0.035, FY + D.h, FY + D.h + 0.2, C(0x2a6ad8), [0.3, 0.5], 8);
    // the cubbies: a wall of pigeonholes, a pair of shoes in nearly every one
    M.box(Cb.x0, Cb.x1, FY, FY + Cb.h, Cb.z0, Cb.z1, C(0x6a4a30), [0.6, 0]);
    const cols = 16, rows = 7, cw = (Cb.x1 - Cb.x0) / cols, ch = (Cb.h - 0.15) / rows, Rn = mulberry32(14);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x0 = Cb.x0 + i * cw, y0 = FY + 0.1 + j * ch;
      M.box(x0 + 0.02, x0 + cw - 0.02, y0 + 0.02, y0 + ch - 0.02, Cb.z0 - 0.01, Cb.z0 + 0.0, C(0x24160c), [0.9, 0]);
      if (Rn() < 0.86) {
        // a pair of rental shoes: red and blue, or tan and brown, two-tone with a white sole
        const pal = Rn() < 0.5 ? [C(0xb8262a), C(0x23408a)] : [C(0xc89a62), C(0x5a3a24)];
        for (const dx of [0.3, 0.68]) { const sx = x0 + cw * dx; M.box(sx - 0.035, sx + 0.035, y0 + 0.03, y0 + 0.055, Cb.z0 - 0.26, Cb.z0 - 0.02, C(0xf0eee8), [0.7, 0]); M.box(sx - 0.035, sx + 0.035, y0 + 0.055, y0 + 0.12, Cb.z0 - 0.24, Cb.z0 - 0.04, pal[0], [0.6, 0]); M.box(sx - 0.036, sx + 0.036, y0 + 0.055, y0 + 0.1, Cb.z0 - 0.24, Cb.z0 - 0.15, pal[1], [0.6, 0]); }
      }
    }
    this.add(M, this.roomMat('Desk', {}, 0.5), false, par);
    const Sg = new PBRBuilder();
    this.signQuad(Sg, 'desk', [D.x0 + 7.4, FY + 2.55, Cb.z0 - 0.02], [-1, 0, 0], 6.0, 1.0);
    this.add(Sg, this.inSign, false, par);
  },
  bar() {
    const S = BW, FY = S.FY, R = S.bar, par = this.inside, I0 = S.b.x0 + S.wall;
    const M = new PBRBuilder(), wood = C(0x6a3e22), red = C(0xa8202a), chrome = C(0xd8dce0), dark = C(0x1a1410), rmC = [0.15, 1];
    // the counter: padded red front, a wood top with a bull-nose, the foot rail
    M.box(R.x0, R.x1, FY, FY + R.h - 0.06, R.z0, R.z1, red, [0.5, 0]);
    M.box(R.x0 - 0.05, R.x1 + 0.12, FY + R.h - 0.06, FY + R.h, R.z0 - 0.08, R.z1 + 0.08, wood, [0.3, 0]);
    M.box(R.x1 + 0.15, R.x1 + 0.19, FY + 0.2, FY + 0.24, R.z0, R.z1, chrome, rmC);
    // the taps, the back bar: shelves of bottles in front of a mirror, a fridge under it
    for (let z = R.z0 + 2; z < R.z1 - 1; z += 0.18) M.box(R.x0 + 0.2, R.x0 + 0.24, FY + R.h, FY + R.h + 0.24, z - 0.015, z + 0.015, chrome, rmC);
    M.box(I0, R.back, FY, FY + 0.95, R.z0 - 0.4, R.z1 + 0.4, dark, [0.6, 0]);
    M.box(I0, R.back - 0.25, FY + 0.95, FY + 2.3, R.z0 - 0.4, R.z1 + 0.4, C(0x2a1810), [0.6, 0]);
    for (const y of [1.3, 1.72]) M.box(R.back - 0.42, R.back - 0.02, FY + y, FY + y + 0.03, R.z0 - 0.3, R.z1 + 0.3, C(0xc8ccd0), [0.2, 0.8]);
    const Rn = mulberry32(33), bcol = [0x2a6a3a, 0x8a5a1a, 0xd8d0b0, 0x4a2a1a, 0x1a3a6a, 0xa8301a, 0xe8e0c8, 0x6a8a2a];
    for (const y of [1.33, 1.75]) for (let z = R.z0 - 0.2; z < R.z1 + 0.2; z += 0.11 + Rn() * 0.05) {
      const h = 0.22 + Rn() * 0.12, col = C(bcol[Math.floor(Rn() * bcol.length)]);
      M.cyl(R.back - 0.22, z, 0.034, 0.034, FY + y, FY + y + h * 0.7, col, [0.1, 0.3], 6); M.cyl(R.back - 0.22, z, 0.014, 0.014, FY + y + h * 0.7, FY + y + h, col, [0.1, 0.3], 5);
    }
    // stools: chrome stems, red vinyl seats
    for (const s of S.stools) { M.cyl(s.x, s.z, 0.03, 0.03, FY, FY + 0.72, chrome, rmC, 6); M.cyl(s.x, s.z, 0.2, 0.2, FY, FY + 0.02, chrome, rmC, 10); M.cyl(s.x, s.z, 0.2, 0.2, FY + 0.72, FY + 0.8, red, [0.4, 0], 12); }
    // the lounge's tables (two chairs each)
    for (const t of S.tables) {
      M.cyl(t.x, t.z, 0.04, 0.04, FY, FY + 0.72, chrome, rmC, 6); M.cyl(t.x, t.z, 0.42, 0.42, FY + 0.72, FY + 0.76, wood, [0.3, 0], 14);
      for (const dz of [-0.7, 0.7]) { M.box(t.x - 0.22, t.x + 0.22, FY + 0.42, FY + 0.47, t.z + dz - 0.2, t.z + dz + 0.2, red, [0.5, 0]); M.box(t.x - 0.22, t.x + 0.22, FY + 0.47, FY + 0.92, t.z + dz + Math.sign(dz) * 0.18, t.z + dz + Math.sign(dz) * 0.22, red, [0.5, 0]); }
    }
    // TVs over the back bar
    for (const z of [669.5, 676.5]) M.box(I0 + 0.02, I0 + 0.08, FY + 2.45, FY + 3.15, z - 0.6, z + 0.6, C(0x0a0a0c), [0.2, 0.3]);
    this.add(M, this.roomMat('Bar', {}, 0.5), false, par);
    const Sg = new PBRBuilder();
    this.signQuad(Sg, 'cocktails', [I0 + 0.04, FY + 2.6, 674.5], [0, 0, -1], 3.0, 0.8);
    this.signQuad(Sg, 'beer0', [R.back - 0.24, FY + 2.05, 679.0], [0, 0, -1], 1.0, 0.58);
    this.signQuad(Sg, 'beer1', [R.back - 0.24, FY + 2.05, 671.8], [0, 0, -1], 1.0, 0.58);
    this.signQuad(Sg, 'beer2', [R.back - 0.24, FY + 2.05, 668.6], [0, 0, -1], 1.0, 0.58);
    this.add(Sg, this.inSign, false, par);
    // the TVs' pictures: a game on (a green field, little players)
    const [c, g] = this.canvas(256, 144);
    g.fillStyle = '#2a7a3a'; g.fillRect(0, 0, 256, 144); g.strokeStyle = '#e8f0e8'; g.lineWidth = 2; g.strokeRect(10, 10, 236, 124); g.beginPath(); g.moveTo(128, 10); g.lineTo(128, 134); g.stroke(); g.beginPath(); g.arc(128, 72, 20, 0, TAU); g.stroke();
    const Rp = mulberry32(3); for (let k = 0; k < 14; k++) { g.fillStyle = k < 7 ? '#e83a2a' : '#f2f2f2'; g.fillRect(20 + Rp() * 216, 20 + Rp() * 104, 5, 7); }
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, 92, 20); g.font = '700 14px sans-serif'; g.fillStyle = '#fff'; g.fillText('HOME 2 - 1', 6, 15);
    const tv = this.basic(this.tex(c)), Tq = new PBRBuilder();
    for (const z of [669.5, 676.5]) Tq.quad([I0 + 0.09, FY + 2.5, z + 0.56], [I0 + 0.09, FY + 2.5, z - 0.56], [I0 + 0.09, FY + 3.1, z - 0.56], [I0 + 0.09, FY + 3.1, z + 0.56], C(0xffffff), [0.5, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
    this.add(Tq, tv, false, par);
  },
  arcade() {
    const S = BW, FY = S.FY, par = this.inside, I0 = S.b.x0 + S.wall;
    const M = new PBRBuilder(), dark = C(0x16161e), chrome = C(0xd8dce0);
    const cabCols = [0x2a1a5a, 0x5a1a2a, 0x1a3a5a, 0x5a3a1a, 0x1a5a3a, 0x3a1a5a, 0x1a2a6a];
    for (const cb of S.cabs) {
      const col = C(cabCols[cb.k % cabCols.length]), x = cb.x, z = cb.z;
      M.box(x - 0.45, x + 0.35, FY, FY + 1.85, z - 0.38, z + 0.38, col, [0.5, 0]);
      M.box(x + 0.35, x + 0.6, FY + 0.92, FY + 1.02, z - 0.36, z + 0.36, dark, [0.5, 0]);
      M.box(x + 0.2, x + 0.36, FY + 1.85, FY + 2.05, z - 0.38, z + 0.38, dark, [0.5, 0]);
    }
    // the claw machine: a cabinet with a glass box on top full of toys; air hockey; the photo booth
    const cl = S.claw;
    M.box(cl.x - 0.55, cl.x + 0.55, FY, FY + 0.9, cl.z - 0.5, cl.z + 0.5, C(0xe82a8a), [0.4, 0]);
    M.box(cl.x - 0.55, cl.x + 0.55, FY + 1.85, FY + 2.0, cl.z - 0.5, cl.z + 0.5, C(0xe82a8a), [0.4, 0]);
    for (const [dx, dz] of [[-0.53, -0.48], [0.53, -0.48], [-0.53, 0.48], [0.53, 0.48]]) M.box(cl.x + dx - 0.02, cl.x + dx + 0.02, FY + 0.9, FY + 1.85, cl.z + dz - 0.02, cl.z + dz + 0.02, chrome, [0.2, 1]);
    const Rn = mulberry32(61), toy = [0xffd23a, 0x2af0e0, 0xff7aa8, 0x7aff6a, 0xa87aff, 0xff9a3a];
    for (let k = 0; k < 22; k++) { const r = 0.07 + Rn() * 0.05; M.cyl(cl.x - 0.4 + Rn() * 0.8, cl.z - 0.35 + Rn() * 0.7, r, r * 0.8, FY + 0.9, FY + 0.9 + r * (1.4 + Rn()), C(toy[k % toy.length]), [0.9, 0], 8); }
    M.box(cl.x - 0.06, cl.x + 0.06, FY + 1.6, FY + 1.85, cl.z - 0.06, cl.z + 0.06, chrome, [0.2, 1]);
    const h = S.hockey;
    M.box(h.x - 1.15, h.x + 1.15, FY, FY + 0.78, h.z - 0.62, h.z + 0.62, C(0x1a2a6a), [0.5, 0]);
    M.box(h.x - 1.1, h.x + 1.1, FY + 0.78, FY + 0.8, h.z - 0.57, h.z + 0.57, C(0xe8f0f8), [0.15, 0]);
    M.box(h.x - 1.15, h.x + 1.15, FY + 0.8, FY + 0.86, h.z - 0.62, h.z - 0.56, C(0xff3a3a), [0.4, 0]); M.box(h.x - 1.15, h.x + 1.15, FY + 0.8, FY + 0.86, h.z + 0.56, h.z + 0.62, C(0xff3a3a), [0.4, 0]);
    const b = S.booth;
    M.box(b.x - 0.7, b.x + 0.7, FY, FY + 2.1, b.z - 0.6, b.z + 0.95, C(0x2a2a3a), [0.5, 0]);
    M.box(b.x - 0.4, b.x + 0.4, FY + 0.3, FY + 1.9, b.z - 0.62, b.z - 0.6, C(0x8a1a2a), [0.8, 0]);
    this.add(M, this.roomMat('Arc', {}, 0.8), false, par);
    // the cabinets' marquees and screens (lit), the claw's glass
    const Sg = new PBRBuilder();
    for (const cb of S.cabs) {
      this.signQuad(Sg, 'mq' + (cb.k % 7), [cb.x + 0.37, FY + 1.86, cb.z + 0.36], [0, 0, -1], 0.72, 0.18);
      this.signQuad(Sg, 'scr' + (cb.k % 7), [cb.x + 0.36, FY + 1.18, cb.z + 0.3], [0, 0, -1], 0.6, 0.45);
    }
    this.add(Sg, this.inSign, false, par);
    const Gl = new PBRBuilder(), gw = C(0xffffff);
    Gl.box(cl.x - 0.52, cl.x + 0.52, FY + 0.9, FY + 1.85, cl.z - 0.47, cl.z + 0.47, gw, [0.05, 0.8]);
    const gm = new THREE.Mesh(Gl.build(), this.glass); gm.renderOrder = 2; par.add(gm);
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.built) return;
    const cp = camera.position, U = this.U, near = Math.hypot(cp.x - 610, cp.z - 673) < 170;
    this.inside.visible = near;
    const open = typeof Bowling !== 'undefined' ? Bowling.isOpen() : true, cosmic = typeof Bowling !== 'undefined' ? Bowling.cosmic() : false;
    U.uRoom.value = damp(U.uRoom.value, !open ? 0.08 : cosmic ? 0.1 : 1, 1.6, dt);
    U.uUV.value = damp(U.uUV.value, open && cosmic ? 1 : 0, 1.6, dt);
    U.uSign.value = damp(U.uSign.value, (World.lampOn || 0) * (open ? 1 : 0.4) + 0.2, 2, dt) || 0;
    U.uNeon.value = damp(U.uNeon.value, open ? 0.25 + 0.95 * (World.lampOn || 0) : 0, 2, dt) || 0;
    if (this.canopyLights) this.canopyLights.visible = (World.lampOn || 0) > 0.2;
    if (typeof BowlGfx !== 'undefined') BowlGfx.update(dt);
  },
};
// the pin's profile (radius, height above the base in metres), from the specification's measurements
const BW_PIN_PROFILE = [[0.001, 0], [0.0258, 0], [0.036, 0.019], [0.0474, 0.057], [0.0573, 0.0857], [0.0605, 0.1143], [0.0573, 0.149], [0.049, 0.184], [0.0356, 0.219], [0.0229, 0.238], [0.0235, 0.254], [0.0276, 0.276], [0.031, 0.298], [0.0324, 0.3175], [0.0323, 0.343], [0.0272, 0.368], [0.016, 0.378], [0.001, 0.381]];
