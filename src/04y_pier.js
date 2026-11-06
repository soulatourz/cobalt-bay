// ============================================================
// Beacon Pier, drawn (02t_pier.js has where everything is; 10zo_pier.js runs it). The timber deck on its piles with
// white rails and globe lamps, the arch over the way on from the promenade, festoon lights strung over the midway;
// the food stands and the game booths in candy stripes with their signs and bulbs, the high striker; the carousel
// under its striped canopy, the swing ride, and the Ferris wheel at the far end with its light show at night.
// ============================================================
// (the swing ride's crown when it's down for loading: the seats just off the deck)
const PR_SW_Y = 5.35;
const PR_SIGN = '"Bungee", "Big Shoulders Display", "Impact", sans-serif', PR_SCRIPT = '"Pacifico", "Brush Script MT", cursive', PR_COND = '"Oswald", "Barlow Semi Condensed", sans-serif';
const _prM = new THREE.Matrix4(), _prQ = new THREE.Quaternion(), _prV = new THREE.Vector3(), _prV2 = new THREE.Vector3(), _prS = new THREE.Vector3(), _prUp = new THREE.Vector3(0, 1, 0), _prZ = new THREE.Vector3(0, 0, 1);
const PierArt = {
  built: false,
  // the night (signs, bulbs, the globes), the light show's clock and mode
  U: { uOn: { value: 0 }, uT: { value: 0 }, uMode: { value: 0 }, uMode2: { value: 1 }, uMix: { value: 0 }, uRot: { value: 0 }, uLit: { value: 0.3 } },
  wheelA: 0, carA: 0, swingA: 0, swingTilt: 0, swingLift: 0,
  add(B, mat, shadow, parent = scene) { if (!B.p.length) return null; const m = new THREE.Mesh(B.build(), mat); m.castShadow = !!shadow; m.receiveShadow = true; if (parent === scene) { m.matrixAutoUpdate = false; m.updateMatrix(); } parent.add(m); return m; },
  canvas(w, h) { return MarketGfx.canvas(w, h); },
  tex(c, rep) { const t = MarketGfx.tex(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / rep[0], 1 / rep[1]); } return t; },
  // a strut between two points (a tube, its normals kept)
  strut(B, a, b, r, col, rm, seg = 6) {
    const k = r + ':' + seg; this._cyl = this._cyl || {};
    const g = this._cyl[k] || (this._cyl[k] = new THREE.CylinderGeometry(r, r, 1, seg, 1, true));
    _prV.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _prV.length(); _prV.multiplyScalar(1 / len);
    _prQ.setFromUnitVectors(_prUp, _prV);
    _prM.compose(_prV2.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _prQ, _prS.set(1, len, 1));
    B.geo(g, _prM, col, rm);
  },
  // a three.js geometry put somewhere (turned by heading h, tipped by rx)
  put(B, g, x, y, z, col, rm, h = 0, rx = 0, s = 1) {
    _prQ.setFromEuler(new THREE.Euler(rx, h, 0, 'YXZ')); _prM.compose(_prV.set(x, y, z), _prQ, _prS.set(s, s, s)); B.geo(g, _prM, col, rm);
  },
  // lit at night: a glow on top of the light (the booths' insides, the stands)
  litMat(key, o = {}, k = 0.5) {
    const m = pbrMaterial(Object.assign({ key: 'pr' + key }, o)), base = m.onBeforeCompile, U = this.U.uLit;
    m.onBeforeCompile = sh => {
      base(sh); sh.uniforms.uLitK = U;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLitK;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uLitK * ${k.toFixed(2)};`);
    };
    m.customProgramCacheKey = () => 'pbr-pr' + key + '-' + k;
    m.userData.noWet = true;
    return m;
  },
  // bulbs: bright at night, dull glass by day; aPh (an instance's place along a chase) makes them run
  bulbMat(chase = 0) {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff }), U = this.U;
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m);
      Object.assign(sh.uniforms, { uOn: U.uOn, uT: U.uT });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPh; varying float vPh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPh = aPh;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOn, uT; varying float vPh;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        float ch = ${chase ? 'step(0.5, fract(vPh * 0.3334 - uT * 2.2))' : '1.0'};
        diffuseColor.rgb *= mix(0.42, 0.35 + 1.25 * ch, uOn);`);
    };
    m.customProgramCacheKey = () => 'pr-bulb' + chase;
    return m;
  },
  // a set of bulbs (instanced), each with its colour and its place in the chase
  bulbs(list, r, chase, parent = scene) {
    if (!list.length) return null;
    const g = new THREE.IcosahedronGeometry(r, 1), ph = new Float32Array(list.length);
    const m = new THREE.InstancedMesh(g, this.bulbMat(chase), list.length);
    list.forEach((b, i) => { _prM.makeTranslation(b[0], b[1], b[2]); m.setMatrixAt(i, _prM); m.setColorAt(i, _c(b[3] || '#ffe2a8')); ph[i] = b[4] !== undefined ? b[4] : i; });
    g.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.frustumCulled = false;
    parent.add(m); return m;
  },
  init() {
    if (!PIER.lamps.length || this.built) return;
    this.built = true;
    this.mats();
    this.deck(); this.rails(); this.lamps(); this.arch(); this.festoons();
    this.stands(); this.booths(); this.striker();
    this.carousel(); this.swings(); this.wheel();
    this.props();
  },
  mats() {
    this.deckM = pbrMaterial({ key: 'prDeck', lampLit: true, map: this.plankTex() });
    this.wood = pbrMaterial({ key: 'prWood', lampLit: true });
    this.steel = pbrMaterial({ key: 'prSteel', lampLit: true });
    this.sg = this.signsAtlas();
    const mk = side => {
      const m = new THREE.MeshBasicMaterial({ map: this.sg.tex, transparent: true, alphaTest: 0.04, side });
      m.onBeforeCompile = sh => { Atmos.inject(sh, m); sh.uniforms.uK = this.U.uOn; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.78 + 0.62 * uK;'); };
      m.customProgramCacheKey = () => 'pr-sign';
      return m;
    };
    this.signM = mk(THREE.DoubleSide); this.signF = mk(THREE.FrontSide);
    this.boothM = this.litMat('Booth', {}, 0.55);
    this.panelM = new THREE.MeshStandardMaterial({ map: this.balusterTex(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, color: 0xf4f2ec });
    this.latticeM = new THREE.MeshStandardMaterial({ map: this.latticeTex(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, color: 0xf0ece2 });
  },
  // ---------- textures ----------
  // the deck: weathered boards across the pier, a gap between each, the nails where they meet the joists (4 m)
  plankTex() {
    const [c, g] = this.canvas(512, 512), R = mulberry32(5303), bw = 512 / 20;
    for (let i = 0; i < 20; i++) {
      let x = -R() * 300;
      while (x < 512) {
        const len = 160 + R() * 260, t = 0.82 + R() * 0.3, y = i * bw;
        g.fillStyle = `rgb(${Math.round(150 * t)},${Math.round(124 * t)},${Math.round(96 * t)})`; g.fillRect(x, y, len, bw);
        for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(70,50,30,${0.08 + R() * 0.12})`; g.fillRect(x, y + R() * bw, len, 1 + R()); }
        g.fillStyle = 'rgba(40,28,18,0.85)'; g.fillRect(x, y, 2, bw);
        for (let nx = x + 48; nx < x + len - 10; nx += 128) for (const ny of [y + 5, y + bw - 6]) { g.fillStyle = 'rgba(40,40,44,0.8)'; g.fillRect(nx, ny, 2, 2); }
        x += len;
      }
      g.fillStyle = 'rgba(30,22,14,0.9)'; g.fillRect(0, i * bw + bw - 2, 512, 2);
    }
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(255,250,240,${R() * 0.05})`; g.fillRect(R() * 512, R() * 512, 2 + R() * 10, 1); }
    return this.tex(c, [4, 4]);
  },
  // the rails' balusters: white posts, a pattern of curls between (cut out with alpha), 1.2 m a tile
  balusterTex() {
    const [c, g] = this.canvas(256, 192);
    g.clearRect(0, 0, 256, 192); g.fillStyle = '#ffffff';
    for (let k = 0; k < 8; k++) { const x = 6 + k * 32; g.fillRect(x, 0, 6, 192); }
    g.strokeStyle = '#ffffff'; g.lineWidth = 4;
    for (let k = 0; k < 8; k++) { const x = 25 + k * 32; g.beginPath(); g.arc(x, 96, 9, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x - 14, 20); g.quadraticCurveTo(x, 50, x + 14, 20); g.stroke(); g.beginPath(); g.moveTo(x - 14, 172); g.quadraticCurveTo(x, 142, x + 14, 172); g.stroke(); }
    g.fillRect(0, 0, 256, 7); g.fillRect(0, 185, 256, 7);
    const t = MarketGfx.tex(c); t.wrapS = THREE.RepeatWrapping; return t;
  },
  // the lattice under the way on (white laths crossing)
  latticeTex() {
    const [c, g] = this.canvas(128, 128);
    g.clearRect(0, 0, 128, 128); g.strokeStyle = '#ffffff'; g.lineWidth = 9;
    for (let k = -2; k < 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64 + 128, 128); g.stroke(); g.beginPath(); g.moveTo(k * 64 + 128, 0); g.lineTo(k * 64, 128); g.stroke(); }
    const t = MarketGfx.tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  },
  // ---------- the signs: one atlas ----------
  signsAtlas() {
    const W = 2048, Hh = 2048, [c, g] = this.canvas(W, Hh), R = {};
    g.clearRect(0, 0, W, Hh);
    const reg = (k, x, y, w, h) => { R[k] = { u0: x / W, u1: (x + w) / W, v0: 1 - (y + h) / Hh, v1: 1 - y / Hh }; };
    const T = (s, x, y, size, col, font, wt = 400, glow, al = 'center', sp = 0) => {
      g.save(); g.font = `${wt} ${size}px ${font}`; g.textAlign = al; g.textBaseline = 'middle'; if (sp) g.letterSpacing = sp + 'px';
      if (glow) { g.shadowColor = glow; g.shadowBlur = size * 0.35; } g.fillStyle = col; g.fillText(s, x, y); g.restore();
    };
    const round = (x, y, w, h, r, fill, stroke, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 6; g.stroke(); } };
    // the arch: BEACON PIER on navy under a scalloped top, the stars, RIDES · GAMES · FOOD under it (1024 x 300)
    {
      const x = 0, y = 0, w = 1024, h = 300;
      g.save(); g.beginPath(); g.moveTo(x + 20, y + 300); g.lineTo(x + 20, y + 90); g.quadraticCurveTo(x + 512, y - 40, x + 1004, y + 90); g.lineTo(x + 1004, y + 300); g.closePath();
      g.fillStyle = '#16264a'; g.fill(); g.lineWidth = 14; g.strokeStyle = '#f2c84a'; g.stroke(); g.restore();
      T('BEACON PIER', x + 512, y + 150, 128, '#fff4f0', PR_SIGN, 400, '#ff5a8a', 'center', 6);
      T('★ RIDES · GAMES · FOOD ★', x + 512, y + 252, 46, '#7fe8ff', PR_COND, 700, '#2ac8ff', 'center', 3);
      reg('arch', x, y, w, h);
    }
    // booth signs (512 x 140 each): RING TOSS, HOOPS, TEST YOUR STRENGTH
    const boothSign = (k, s, y0, bg, fg, glow) => {
      const x = 1024, y = y0, w = 512, h = 140;
      round(x + 8, y + 8, w - 16, h - 16, 26, bg, '#ffffff', 8);
      T(s, x + 256, y + 72, s.length > 10 ? 50 : 70, fg, PR_SIGN, 400, glow, 'center', 2);
      reg(k, x, y, w, h);
    };
    boothSign('rings', 'RING TOSS', 0, '#d8263a', '#fff6d0', '#ffd25a');
    boothSign('hoops', 'HOOPS', 140, '#1f5fd8', '#fff6d0', '#7fd0ff');
    boothSign('strength', 'TEST YOUR STRENGTH', 280, '#f2a21e', '#2a1206', null);
    // the stands' signs (512 x 180): a script name over a line in capitals
    const standSign = (k, a, b, y0, bg, fg, sub) => {
      const x = 1536, y = y0, w = 512, h = 180;
      round(x + 8, y + 8, w - 16, h - 16, 30, bg, '#ffffff', 8);
      T(a, x + 256, y + 74, 70, fg, PR_SCRIPT, 400, null);
      T(b, x + 256, y + 142, 34, sub, PR_COND, 700, null, 'center', 4);
      reg(k, x, y, w, h);
    };
    standSign('corndog', 'Corn Dogs', 'FRESH LEMONADE', 0, '#d8263a', '#fff6d0', '#ffe26a');
    standSign('funnel', 'Funnel Cakes', 'HOT CHURROS', 180, '#f2c12e', '#7a2a10', '#7a2a10');
    standSign('cotton', 'Cotton Candy', 'SOFT SERVE', 360, '#f27ab0', '#ffffff', '#ffffff');
    // the rides' signs at their gates (512 x 160)
    const gateSign = (k, a, b, y0, bg, fg) => {
      const x = 1024, y = y0, w = 512, h = 160;
      round(x + 8, y + 8, w - 16, h - 16, 18, bg, '#f2c84a', 8);
      T(a, x + 256, y + 66, 56, fg, PR_SIGN, 400, null);
      T(b, x + 256, y + 126, 36, '#ffe9a8', PR_COND, 700, null, 'center', 2);
      reg(k, x, y, w, h);
    };
    gateSign('gWheel', 'BEACON WHEEL', '$10 A RIDE', 420, '#16264a', '#ffffff');
    gateSign('gCarousel', 'CAROUSEL', '$5 A RIDE', 580, '#7a1a3a', '#ffffff');
    gateSign('gSwings', 'SEA SWINGS', '$6 A RIDE', 740, '#0f5a5a', '#ffffff');
    // the hub's roundel: the wheel's name round a star (256 x 256)
    {
      const x = 1536, y = 540, cx = x + 128, cy = y + 128;
      g.beginPath(); g.arc(cx, cy, 120, 0, TAU); g.fillStyle = '#16264a'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#f2c84a'; g.stroke();
      g.save(); g.translate(cx, cy); g.fillStyle = '#f2c84a'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, rr = k % 2 ? 22 : 54; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore();
      g.save(); g.translate(cx, cy); g.font = `400 26px ${PR_SIGN}`; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const s = '★ BEACON WHEEL ★ BEACON PIER '; for (let k = 0; k < s.length; k++) { g.save(); g.rotate(k / s.length * TAU); g.fillText(s[k], 0, -88); g.restore(); }
      g.restore();
      reg('roundel', x, y, 256, 256);
    }
    // the striker's scale: from TRY AGAIN at the bottom to the bell (128 x 1024, up the tower)
    {
      const x = 0, y = 320, w = 128, h = 1024;
      const gr = g.createLinearGradient(0, y + h, 0, y); gr.addColorStop(0, '#2a7a3a'); gr.addColorStop(0.35, '#f2c12e'); gr.addColorStop(0.7, '#f27a1e'); gr.addColorStop(1, '#d8263a');
      g.fillStyle = gr; g.fillRect(x + 14, y, w - 28, h);
      g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(x + 14, y, w - 28, h);
      const labels = ['TRY AGAIN', 'NOT BAD', 'STRONG', 'MIGHTY', 'CHAMPION'];
      labels.forEach((s, i) => { g.save(); g.translate(x + 64, y + h - 100 - i * 205); g.rotate(-Math.PI / 2); T(s, 0, 0, 34, '#ffffff', PR_SIGN, 400, null); g.restore(); });
      for (let k = 1; k < 20; k++) { g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(x + 14, y + k * (h / 20), 22, 4); }
      reg('scale', x, y, w, h);
    }
    // the price boards for the games (256 x 160)
    const price = (k, a, b, y0) => {
      const x = 128, y = y0, w = 256, h = 160;
      round(x + 6, y + 6, w - 12, h - 12, 14, '#1a1a20', '#ffd25a', 6);
      T(a, x + 128, y + 58, 40, '#ffd25a', PR_SIGN, 400, null); T(b, x + 128, y + 112, 26, '#ffffff', PR_COND, 700, null);
      reg(k, x, y, w, h);
    };
    price('pRings', '3 RINGS $5', 'ONE ON A BOTTLE WINS', 320);
    price('pHoops', '3 BALLS $5', '2 WINS · 3 THE BIG ONE', 480);
    price('pStrength', '$3 A SWING', 'RING THE BELL!', 640);
    // the menus in the stands (256 x 200)
    const menu = (k, lines, y0, bg) => {
      const x = 384, y = y0, w = 256, h = 200;
      round(x + 6, y + 6, w - 12, h - 12, 10, bg, '#ffffff', 4);
      lines.forEach((s, i) => T(s, x + 128, y + 44 + i * 40, 26, '#ffffff', PR_COND, 700, null));
      reg(k, x, y, w, h);
    };
    menu('mCorndog', ['CORN DOG  $6', 'LEMONADE  $5', 'COMBO  $10'], 320, '#7a1a20');
    menu('mFunnel', ['FUNNEL CAKE  $9', 'CHURROS  $6', 'COFFEE  $3'], 520, '#5a3010');
    menu('mCotton', ['COTTON CANDY  $5', 'SOFT SERVE  $5', 'SNO-CONE  $4'], 720, '#8a2a5a');
    // the carousel's rim boards (a band that repeats round it) and the swing ride's (1024 x 96)
    {
      const y = 1360; g.fillStyle = '#7a1a3a'; g.fillRect(0, y, 1024, 96); g.fillStyle = '#f2c84a'; g.fillRect(0, y, 1024, 8); g.fillRect(0, y + 88, 1024, 8);
      T('✦ CAROUSEL ✦ ALL ABOARD ✦', 512, y + 50, 56, '#fff2d0', PR_SIGN, 400, null, 'center', 4);
      reg('cRim', 0, y, 1024, 96);
      const y2 = 1456; g.fillStyle = '#0f5a5a'; g.fillRect(0, y2, 1024, 96); g.fillStyle = '#ffffff'; g.fillRect(0, y2, 1024, 8); g.fillRect(0, y2 + 88, 1024, 8);
      T('≈ SEA SWINGS ≈ HOLD ON TIGHT ≈', 512, y2 + 50, 52, '#ffffff', PR_SIGN, 400, null, 'center', 3);
      reg('sRim', 0, y2, 1024, 96);
    }
    const tex = MarketGfx.tex(c);
    return { tex, R };
  },
  // a sign quad from the atlas: centre (x, y, z), size, facing heading h (both sides readable when two-sided)
  sign(B, k, x, y, z, w, h, hd, both = true) {
    const r = this.sg.R[k], s = Math.sin(hd), c = Math.cos(hd), hw = w / 2, hh = h / 2;
    const P = (a, yy) => [x + c * a, yy, z - s * a];
    const add = (flip) => {
      const o = flip ? 0.012 : -0.012, ox = s * o, oz = c * o;
      const p0 = P(flip ? hw : -hw, y - hh), p1 = P(flip ? -hw : hw, y - hh), p2 = P(flip ? -hw : hw, y + hh), p3 = P(flip ? hw : -hw, y + hh);
      for (const p of [p0, p1, p2, p3]) { p[0] -= ox; p[2] -= oz; }
      B.quad(p0, p1, p2, p3, _c('#ffffff'), [1, 0], [r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]);
    };
    add(false); if (both) add(true);
  },
  // ---------- the deck: the boards, the edge beam, the dark under it, the piles and their bracing ----------
  deck() {
    const S = PIER, D = S.d, A = S.ap, Y = S.y, B = new PBRBuilder(), W = new PBRBuilder(), wd = _c('#ffffff'), rmW = [0.85, 0];
    // the boards: the deck, the way on (up its ramp), the flat bit after it
    B.quad([D.x0, Y, D.z0], [D.x0, Y, D.z1], [D.x1, Y, D.z1], [D.x1, Y, D.z0], wd, rmW);
    B.quad([A.x0, CURB, A.z0], [A.x0, Y, A.rampZ], [A.x1, Y, A.rampZ], [A.x1, CURB, A.z0], wd, rmW);
    B.quad([A.x0, Y, A.rampZ], [A.x0, Y, D.z0 + 0.01], [A.x1, Y, D.z0 + 0.01], [A.x1, Y, A.rampZ], wd, rmW);
    this.add(B, this.deckM, false);
    // the beam round the edge, painted; the dark underneath
    const beam = _c('#e8e2d4'), dk = _c('#2a241e'), rmP = [0.7, 0];
    const edge = (ax, az, bx, bz, out) => W.quadOut([ax, Y - 0.42, az], [bx, Y - 0.42, bz], [bx, Y + 0.02, bz], [ax, Y + 0.02, az], beam, rmP, out);
    edge(D.x0, D.z0, D.x0, D.z1, [-1, 0, 0]); edge(D.x1, D.z0, D.x1, D.z1, [1, 0, 0]); edge(D.x0, D.z1, D.x1, D.z1, [0, 0, 1]);
    edge(D.x0, D.z0, A.x0, D.z0, [0, 0, -1]); edge(A.x1, D.z0, D.x1, D.z0, [0, 0, -1]);
    for (const [x, o] of [[A.x0, -1], [A.x1, 1]]) W.quadOut([x, CURB - 0.3, A.z0], [x, Y - 0.42, A.rampZ], [x, Y + 0.02, A.rampZ], [x, CURB + 0.02, A.z0], beam, rmP, [o, 0, 0]);
    for (const [x, o] of [[A.x0, -1], [A.x1, 1]]) W.quadOut([x, Y - 0.42, A.rampZ], [x, Y - 0.42, D.z0], [x, Y + 0.02, D.z0], [x, Y + 0.02, A.rampZ], beam, rmP, [o, 0, 0]);
    W.quadOut([D.x0, Y - 0.42, D.z0], [D.x1, Y - 0.42, D.z0], [D.x1, Y - 0.42, D.z1], [D.x0, Y - 0.42, D.z1], dk, [1, 0], [0, -1, 0]);
    // the piles: rows across the deck every six metres, down into the sea; caps along each row; braces on the outside
    const pile = _c('#5a4a3a'), pr = [0.95, 0];
    for (let z = D.z0 + 3; z < D.z1; z += 6) {
      W.box(D.x0 + 0.2, D.x1 - 0.2, Y - 0.78, Y - 0.42, z - 0.18, z + 0.18, _c('#4a3c30'), pr);
      for (let x = D.x0 + 1.2; x < D.x1; x += 5.3) W.cyl(x, z, 0.22, 0.22, -6.5, Y - 0.6, pile, pr, 7, false);
    }
    for (const x of [D.x0 + 1.2, D.x1 - 1.2]) for (let z = D.z0 + 3; z < D.z1 - 6; z += 6) {
      this.strut(W, [x, -1.2, z], [x, Y - 0.8, z + 6], 0.09, pile, pr); this.strut(W, [x, Y - 0.8, z], [x, -1.2, z + 6], 0.09, pile, pr);
    }
    for (let x = D.x0 + 1.2; x < D.x1 - 5; x += 5.3) { const z = D.z1 - 3; this.strut(W, [x, -1.2, z], [x + 5.3, Y - 0.8, z], 0.09, pile, pr); this.strut(W, [x, Y - 0.8, z], [x + 5.3, -1.2, z], 0.09, pile, pr); }
    // the way on: piles down to the sand, the lattice skirt along its sides
    for (let z = A.z0 + 4; z < D.z0; z += 4) for (const x of [A.x0 + 0.5, A.x1 - 0.5]) W.cyl(x, z, 0.2, 0.2, groundBase(x - 3, z) - 0.3, pierDeckY(x, z) - 0.3, pile, pr, 7, false);
    this.add(W, this.wood, true);
    const L = new PBRBuilder(), lt = _c('#ffffff');
    for (const x of [A.x0 - 0.02, A.x1 + 0.02]) {
      const za = A.z0 + 2, zb = D.z0, ya = groundBase(x - 3, za) - 0.2, yb = groundBase(x - 3, zb) - 0.2;
      L.quad([x, ya, za], [x, yb, zb], [x, pierDeckY(x + (x < 831 ? 0.3 : -0.3), zb - 0.1) - 0.42, zb], [x, pierDeckY(x + (x < 831 ? 0.3 : -0.3), za) - 0.42, za], lt, [0.8, 0], [za / 1.2, ya / 1.2], [zb / 1.2, yb / 1.2], [zb / 1.2, (Y - 0.42) / 1.2], [za / 1.2, (CURB + 0.2) / 1.2]);
    }
    this.add(L, this.latticeM, false);
  },
  // ---------- the rails: posts, the top and bottom rails, the balusters between (a cut-out panel) ----------
  rails() {
    const S = PIER, D = S.d, A = S.ap, Y = S.y, B = new PBRBuilder(), P = new PBRBuilder(), wht = _c('#f4f2ec'), rm = [0.55, 0];
    const yAt = (x, z) => { const v = pierDeckY(clamp(x, D.x0 + 0.05, D.x1 - 0.05), clamp(z, A.z0 + 0.01, D.z1 - 0.05)); return v !== undefined ? v : Y; };
    const run = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2.4)), tx = (bx - ax) / len, tz = (bz - az) / len;
      for (let k = 0; k <= n; k++) {
        const x = ax + tx * len * k / n, z = az + tz * len * k / n, y = yAt(x + tz * 0.2, z - tx * 0.2);
        B.box(x - 0.07, x + 0.07, y, y + 1.18, z - 0.07, z + 0.07, wht, rm);
        B.box(x - 0.1, x + 0.1, y + 1.18, y + 1.24, z - 0.1, z + 0.1, wht, rm);
      }
      for (let k = 0; k < n; k++) {
        const x0 = ax + tx * len * k / n, z0 = az + tz * len * k / n, x1 = ax + tx * len * (k + 1) / n, z1 = az + tz * len * (k + 1) / n;
        const y0 = yAt(x0 + tz * 0.2, z0 - tx * 0.2), y1 = yAt(x1 + tz * 0.2, z1 - tx * 0.2), ox = -tz * 0.08, oz = tx * 0.08;
        // the top rail (a flat board on edge), the bottom rail
        for (const [h0, h1] of [[1.04, 1.12], [0.06, 0.12]]) {
          B.quadOut([x0 + ox, y0 + h1, z0 + oz], [x1 + ox, y1 + h1, z1 + oz], [x1 - ox, y1 + h1, z1 - oz], [x0 - ox, y0 + h1, z0 - oz], wht, rm, [0, 1, 0]);
          B.quadOut([x0 + ox, y0 + h0, z0 + oz], [x1 + ox, y1 + h0, z1 + oz], [x1 + ox, y1 + h1, z1 + oz], [x0 + ox, y0 + h1, z0 + oz], wht, rm, [-tz, 0, tx]);
          B.quadOut([x0 - ox, y0 + h0, z0 - oz], [x1 - ox, y1 + h0, z1 - oz], [x1 - ox, y1 + h1, z1 - oz], [x0 - ox, y0 + h1, z0 - oz], wht, rm, [tz, 0, -tx]);
        }
        const u0 = (k * len / n) / 1.2, u1 = ((k + 1) * len / n) / 1.2;
        P.quad([x0, y0 + 0.12, z0], [x1, y1 + 0.12, z1], [x1, y1 + 1.04, z1], [x0, y0 + 1.04, z0], wht, rm, [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
      }
    };
    run(A.x0, A.z0 + 0.3, A.x0, D.z0); run(A.x1, A.z0 + 0.3, A.x1, D.z0);
    run(D.x0, D.z0, A.x0, D.z0); run(A.x1, D.z0, D.x1, D.z0);
    run(D.x0, D.z0, D.x0, D.z1); run(D.x1, D.z0, D.x1, D.z1); run(D.x0, D.z1, D.x1, D.z1);
    this.add(B, this.wood, true);
    this.add(P, this.panelM, false);
    // the bollards across the way on
    const Bo = new PBRBuilder();
    for (const x of S.bollards) { Bo.cyl(x, A.z0 + 0.6, 0.13, 0.13, CURB, CURB + 0.85, _c('#1f3a2e'), [0.5, 0.3], 10, true); Bo.cyl(x, A.z0 + 0.6, 0.15, 0.15, CURB + 0.62, CURB + 0.7, _c('#c8a24a'), [0.35, 0.8], 10, false); }
    this.add(Bo, this.steel, true);
  },
  // ---------- the globe lamps on their posts ----------
  lamps() {
    const B = new PBRBuilder(), grn = _c('#1f3a2e'), rm = [0.45, 0.4], list = [];
    for (const l of PIER.lamps) {
      const y = groundBase(l.x, l.z);
      if (l.high) { list.push([l.x, y + 5.95, l.z, '#ffe6b0', 0]); continue; }
      B.cyl(l.x, l.z, 0.16, 0.12, y, y + 0.6, grn, rm, 8, true); B.cyl(l.x, l.z, 0.065, 0.055, y + 0.6, y + 3.7, grn, rm, 8, false);
      B.cyl(l.x, l.z, 0.12, 0.08, y + 3.7, y + 3.82, grn, rm, 8, true);
      list.push([l.x, y + 4.02, l.z, '#ffe6b0', 0]);
    }
    this.add(B, this.steel, true);
    this.globes = this.bulbs(list, 0.24, 0);
  },
  // ---------- the arch over the way on ----------
  arch() {
    const A = PIER.ap, z = A.z0 - 1.2, B = new PBRBuilder(), S = new PBRBuilder(), wht = _c('#f4f2ec'), navy = _c('#16264a'), gold = _c('#d8b04a'), rm = [0.55, 0];
    const xl = A.x0 - 0.9, xr = A.x1 + 0.9, y0 = CURB;
    for (const x of [xl, xr]) {
      B.box(x - 0.6, x + 0.6, y0, y0 + 0.5, z - 0.6, z + 0.6, wht, rm);
      B.box(x - 0.45, x + 0.45, y0 + 0.5, y0 + 7.6, z - 0.45, z + 0.45, wht, rm);
      B.box(x - 0.55, x + 0.55, y0 + 7.6, y0 + 7.9, z - 0.55, z + 0.55, navy, rm);
      B.cyl(x, z, 0.3, 0.02, y0 + 7.9, y0 + 9.0, gold, [0.3, 0.8], 8, false);
      for (const yy of [2.0, 4.0, 6.0]) B.box(x - 0.5, x + 0.5, y0 + yy, y0 + yy + 0.12, z - 0.5, z + 0.5, navy, rm);
    }
    // the sign board between the pylons (its arched top drawn in the sign)
    const cx = (xl + xr) / 2, w = xr - xl - 0.9;
    this.sign(S, 'arch', cx, y0 + 6.3, z, w, w * 300 / 1024, Math.PI, true);
    this.add(B, this.wood, true);
    this.add(S, this.signM, false);
    // bulbs round the arch's top and up the pylons, chasing
    const list = [], hw = w / 2, hs = w * 300 / 1024;
    void hw;
    for (let k = 0; k <= 40; k++) {
      // (along the sign's arched top: x = 20 + 984t, y = 90 - 260t(1 - t) in its pixels)
      const t = k / 40, px = cx - hw + w * (20 + 984 * t) / 1024, py = y0 + 6.3 + hs / 2 - (90 - 260 * t * (1 - t)) / 300 * hs;
      list.push([px, py + 0.1, z - 0.09, k % 2 ? '#ffd27a' : '#ffffff', k]); list.push([px, py + 0.1, z + 0.09, k % 2 ? '#ffd27a' : '#ffffff', k]);
    }
    for (const x of [xl, xr]) for (let k = 0; k < 12; k++) for (const s of [-1, 1]) list.push([x + s * 0.47, y0 + 0.9 + k * 0.58, z - 0.47, '#ffe6b0', k + 40]);
    this.archBulbs = this.bulbs(list, 0.07, 1);
  },
  // ---------- festoon lights strung over the midway ----------
  festoons() {
    const Y = PIER.y, B = new PBRBuilder(), grn = _c('#1f3a2e'), list = [], wire = new PBRBuilder();
    const poles = [[826.0, 1016.0], [826.0, 1029.0], [826.0, 1043.0], [826.0, 1055.5]];
    for (const [x, z] of poles) { B.cyl(x, z, 0.12, 0.09, Y, Y + 0.5, grn, [0.45, 0.4], 8, true); B.cyl(x, z, 0.07, 0.06, Y + 0.5, Y + 5.6, grn, [0.45, 0.4], 8, true); B.cyl(x, z, 0.12, 0.08, Y + 5.6, Y + 5.72, grn, [0.45, 0.4], 8, true); }
    this.add(B, this.steel, true);
    PIER.festoonPoles = poles;
    const top = Y + 5.4;
    const string = (a, b) => {
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(4, Math.round(len / 0.75)), sag = len * 0.06;
      let prev = null;
      for (let k = 0; k <= n; k++) {
        const t = k / n, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
        if (prev) this.strut(wire, prev, p, 0.012, _c('#1a1a1a'), [0.6, 0], 3);
        if (k > 0 && k < n) list.push([p[0], p[1] - 0.09, p[2], ['#ffe6b0', '#ffd27a', '#fff2d8'][k % 3], k]);
        prev = p;
      }
    };
    const P = poles.map(([x, z]) => [x, top, z]);
    for (let i = 0; i < P.length - 1; i++) string(P[i], P[i + 1]);
    string([831.5, Y + 5.0, PIER.d.z0 + 0.3], P[0]);
    string(P[0], [811.0, Y + 3.2, 1013.0]); string(P[0], [851.9, Y + 3.2, 1013.0]);
    string(P[1], [811.0, Y + 3.6, 1027.0]); string(P[1], [811.0, Y + 3.6, 1035.0]); string(P[1], [839.6, Y + 5.2, 1031.0]);
    string(P[2], [811.0, Y + 3.6, 1037.5]); string(P[2], [810.4, Y + 3.2, 1049.0]); string(P[2], [839.0, Y + 5.2, 1041.0]);
    string(P[3], [810.4, Y + 3.2, 1051.0]); string(P[3], [804.3, Y + 3.9, 1058.0]);
    this.add(wire, this.steel, false);
    this.festoonBulbs = this.bulbs(list, 0.07, 0);
  },
  // ---------- the food stands: striped huts with a counter window, an awning, the sign on the roof ----------
  stripes(B, ax, az, bx, bz, y0, y1, cA, cB, w, out, rm = [0.6, 0]) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / w)), tx = (bx - ax) / len, tz = (bz - az) / len;
    for (let k = 0; k < n; k++) {
      const a = k * len / n, b = (k + 1) * len / n;
      B.quadOut([ax + tx * a, y0, az + tz * a], [ax + tx * b, y0, az + tz * b], [ax + tx * b, y1, az + tz * b], [ax + tx * a, y1, az + tz * a], k % 2 ? cB : cA, rm, out);
    }
  },
  stands() {
    const Y = PIER.y, B = new PBRBuilder(), In = new PBRBuilder(), S = new PBRBuilder(), wht = _c('#f6f2ea'), rm = [0.6, 0], list = [];
    const look = { corndog: ['#d8263a', '#f6f2ea', 'mCorndog'], funnel: ['#f2b81e', '#f6f2ea', 'mFunnel'], cotton: ['#f27ab0', '#f6f2ea', 'mCotton'] };
    for (const T of PIER.stands) {
      const [ca, cb, menu] = look[T.id], cA = _c(ca), cB = _c(cb), f = T.face, fx = f > 0 ? T.x1 : T.x0, bx = f > 0 ? T.x0 : T.x1, zc = (T.z0 + T.z1) / 2;
      const top = Y + 2.7, w0 = T.z0 + 0.7, w1 = T.z1 - 0.7, sill = Y + 1.02, head = Y + 2.25;
      // the walls: the back and the ends in stripes, the front round its window
      this.stripes(B, bx, T.z0, bx, T.z1, Y, top, cA, cB, 0.5, [-f, 0, 0]);
      this.stripes(B, T.x0, T.z0, T.x1, T.z0, Y, top, cA, cB, 0.5, [0, 0, -1]); this.stripes(B, T.x0, T.z1, T.x1, T.z1, Y, top, cA, cB, 0.5, [0, 0, 1]);
      this.stripes(B, fx, T.z0, fx, T.z1, Y, sill, cA, cB, 0.5, [f, 0, 0]);
      B.quadOut([fx, head, T.z0], [fx, head, T.z1], [fx, top, T.z1], [fx, top, T.z0], wht, rm, [f, 0, 0]);
      B.quadOut([fx, sill, T.z0], [fx, sill, w0], [fx, head, w0], [fx, head, T.z0], cA, rm, [f, 0, 0]); B.quadOut([fx, sill, w1], [fx, sill, T.z1], [fx, head, T.z1], [fx, head, w1], cA, rm, [f, 0, 0]);
      // the counter out under the window, the roof, the trim
      B.box(Math.min(fx, fx + f * 0.45), Math.max(fx, fx + f * 0.45), sill - 0.06, sill + 0.03, w0 - 0.2, w1 + 0.2, wht, rm);
      B.box(T.x0 - 0.25, T.x1 + 0.25, top, top + 0.16, T.z0 - 0.25, T.z1 + 0.25, wht, rm);
      // the awning: stripes sloping out over the counter
      const ax0 = fx, ax1 = fx + f * 1.3;
      for (let k = 0; k < 10; k++) { const za = lerp(w0 - 0.4, w1 + 0.4, k / 10), zb = lerp(w0 - 0.4, w1 + 0.4, (k + 1) / 10); B.quad([ax0, head + 0.35, za], [ax0, head + 0.35, zb], [ax1, head - 0.05, zb], [ax1, head - 0.05, za], k % 2 ? cB : cA, [0.85, 0]); B.quad([ax1, head - 0.05, za], [ax1, head - 0.05, zb], [ax0, head + 0.35, zb], [ax0, head + 0.35, za], k % 2 ? cB : cA, [0.85, 0]); }
      for (let k = 0; k <= 10; k++) { const zz = lerp(w0 - 0.4, w1 + 0.4, k / 10); B.box(Math.min(ax1, ax1 - f * 0.02), Math.max(ax1, ax1 - f * 0.02), head - 0.25, head - 0.05, zz - 0.18, zz + 0.18, k % 2 ? cB : cA, [0.85, 0]); }
      // inside (seen through the window): the walls, the back counter, the machines, the menu, lit
      const wc = _c(T.id === 'cotton' ? '#f8e0ec' : T.id === 'funnel' ? '#f8ecd0' : '#f2e2d8');
      In.quadOut([bx + f * 0.03, Y, T.z0], [bx + f * 0.03, Y, T.z1], [bx + f * 0.03, top, T.z1], [bx + f * 0.03, top, T.z0], wc, [0.8, 0], [f, 0, 0]);
      for (const [z, o] of [[T.z0 + 0.03, 1], [T.z1 - 0.03, -1]]) In.quadOut([T.x0, Y, z], [T.x1, Y, z], [T.x1, top, z], [T.x0, top, z], wc, [0.8, 0], [0, 0, o]);
      In.quadOut([fx - f * 0.03, sill, T.z0], [fx - f * 0.03, sill, T.z1], [fx - f * 0.03, Y, T.z1], [fx - f * 0.03, Y, T.z0], wc, [0.8, 0], [-f, 0, 0]);
      In.quadOut([fx - f * 0.03, head, T.z0], [fx - f * 0.03, head, T.z1], [fx - f * 0.03, top, T.z1], [fx - f * 0.03, top, T.z0], wc, [0.8, 0], [-f, 0, 0]);
      const ix = bx + f * 0.55;
      In.box(Math.min(bx, ix), Math.max(bx, ix), Y, Y + 0.95, T.z0 + 0.2, T.z1 - 0.2, _c('#c8c8cc'), [0.35, 0.6]);
      In.quadOut([fx - f * 0.02, Y + 0.02, T.z0], [fx - f * 0.02, Y + 0.02, T.z1], [bx, Y + 0.02, T.z1], [bx, Y + 0.02, T.z0], _c('#7a7a80'), [0.7, 0], [0, 1, 0]);
      In.quadOut([T.x0, top - 0.02, T.z1], [T.x1, top - 0.02, T.z1], [T.x1, top - 0.02, T.z0], [T.x0, top - 0.02, T.z0], _c('#f6f2ea'), [0.8, 0], [0, -1, 0]);
      for (const zz of [zc - 1.2, zc + 1.2]) In.box(Math.min(bx, ix) + 0.05, Math.max(bx, ix) - 0.05, Y + 0.95, Y + 1.45, zz - 0.35, zz + 0.35, _c(T.id === 'cotton' ? '#f2f2f6' : '#b8b8c0'), [0.3, 0.7]);
      this.sign(S, menu, bx + f * 0.03, Y + 1.95, zc, 1.5, 1.17, f > 0 ? Math.PI / 2 : -Math.PI / 2, false);
      // the sign up on the roof, facing out over the counter, and bulbs round it
      const sx = fx - f * 0.6, sy = top + 0.16 + 0.75, sw = Math.min(4.4, T.z1 - T.z0 + 0.2), sh = sw * 180 / 512;
      B.box(Math.min(sx, sx - f * 0.12), Math.max(sx, sx - f * 0.12), top + 0.16, sy + sh / 2, zc - sw / 2 + 0.2, zc - sw / 2 + 0.32, wht, rm);
      B.box(Math.min(sx, sx - f * 0.12), Math.max(sx, sx - f * 0.12), top + 0.16, sy + sh / 2, zc + sw / 2 - 0.32, zc + sw / 2 - 0.2, wht, rm);
      this.sign(S, T.id, sx + f * 0.02, sy + 0.2, zc, sw, sh, f > 0 ? Math.PI / 2 : -Math.PI / 2, true);
      for (let k = 0; k <= 14; k++) list.push([fx + f * 0.02, top + 0.06, lerp(T.z0 - 0.2, T.z1 + 0.2, k / 14), k % 2 ? '#ffd27a' : '#ffffff', k]);
    }
    this.add(B, this.wood, true);
    this.add(In, this.boothM, false);
    this.add(S, this.signM, false);
    this.standBulbs = this.bulbs(list, 0.06, 1);
  },
  // ---------- the game booths: open fronts, striped tops, prizes everywhere ----------
  booths() {
    const Y = PIER.y, B = new PBRBuilder(), In = new PBRBuilder(), S = new PBRBuilder(), wht = _c('#f6f2ea'), rm = [0.6, 0], list = [], prizes = [];
    const cols = { rings: ['#d8263a', '#f6f2ea', 'pRings'], hoops: ['#1f5fd8', '#f6f2ea', 'pHoops'] };
    for (const T of PIER.booths) {
      const [ca, cb, pr] = cols[T.id], cA = _c(ca), cB = _c(cb), zc = (T.z0 + T.z1) / 2, top = Y + 3.1, fx = T.x1;
      // the walls (back and sides), striped outside, plain and lit inside
      this.stripes(B, T.x0, T.z0, T.x0, T.z1, Y, top, cA, cB, 0.6, [-1, 0, 0]);
      this.stripes(B, T.x0, T.z0, T.x1, T.z0, Y, top, cA, cB, 0.6, [0, 0, -1]); this.stripes(B, T.x0, T.z1, T.x1, T.z1, Y, top, cA, cB, 0.6, [0, 0, 1]);
      In.quadOut([T.x0 + 0.05, Y, T.z0], [T.x0 + 0.05, Y, T.z1], [T.x0 + 0.05, top, T.z1], [T.x0 + 0.05, top, T.z0], _c(ca === '#d8263a' ? '#f2e6d0' : '#e6eef8'), [0.8, 0], [1, 0, 0]);
      for (const [z, o] of [[T.z0 + 0.05, 1], [T.z1 - 0.05, -1]]) In.quadOut([T.x0, Y, z], [T.x1, Y, z], [T.x1, top, z], [T.x0, top, z], _c('#f2e6d0'), [0.8, 0], [0, 0, o]);
      In.quad([T.x0, Y + 0.02, T.z0], [T.x0, Y + 0.02, T.z1], [T.x1, Y + 0.02, T.z1], [T.x1, Y + 0.02, T.z0], _c('#4a3a2e'), [0.8, 0]);
      In.quadOut([T.x0, top, T.z1], [T.x1, top, T.z1], [T.x1, top, T.z0], [T.x0, top, T.z0], _c('#f6f2ea'), [0.8, 0], [0, -1, 0]);
      // the counter across the front, the corner posts
      B.box(fx - 0.5, fx, Y, Y + 1.05, T.z0, T.z1, cA, rm); B.box(fx - 0.6, fx + 0.08, Y + 1.05, Y + 1.12, T.z0, T.z1, wht, rm);
      for (const z of [T.z0 + 0.1, T.z1 - 0.1]) B.box(fx - 0.12, fx + 0.04, Y + 1.05, top, z - 0.08, z + 0.08, wht, rm);
      // the top: a peaked tent roof in stripes, the sign on the front, bulbs along the edge
      const pk = top + 1.0, xm = (T.x0 + fx) / 2;
      for (let k = 0; k < 8; k++) {
        const za = lerp(T.z0 - 0.15, T.z1 + 0.15, k / 8), zb = lerp(T.z0 - 0.15, T.z1 + 0.15, (k + 1) / 8), col = k % 2 ? cB : cA;
        B.quadOut([T.x0 - 0.15, top, za], [T.x0 - 0.15, top, zb], [xm, pk, zb], [xm, pk, za], col, [0.85, 0], [-1, 1, 0]);
        B.quadOut([fx + 0.25, top, za], [fx + 0.25, top, zb], [xm, pk, zb], [xm, pk, za], col, [0.85, 0], [1, 1, 0]);
      }
      for (const z of [T.z0 - 0.15, T.z1 + 0.15]) B.triOut([T.x0 - 0.15, top, z], [fx + 0.25, top, z], [xm, pk, z], cA, [0.85, 0], [0, 0, z < zc ? -1 : 1]);
      B.box(fx + 0.02, fx + 0.12, top - 0.3, top, T.z0 - 0.15, T.z1 + 0.15, cA, rm);
      this.sign(S, T.id, fx + 0.3, top + 0.55, zc, 3.4, 3.4 * 140 / 512, Math.PI / 2, true);
      this.sign(S, pr, fx - 0.35, Y + 1.75, T.z1 - 0.75, 1.0, 0.625, Math.PI / 2, false);
      for (let k = 0; k <= 16; k++) list.push([fx + 0.14, top - 0.12, lerp(T.z0, T.z1, k / 16), k % 2 ? '#ffd27a' : '#ffffff', k]);
      // the prizes: rows of plush on the back wall and the sides, a few big ones hanging at the front
      for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) prizes.push({ x: T.x0 + 0.32, y: Y + 1.55 + r * 0.5, z: lerp(T.z0 + 0.5, T.z1 - 0.5, k / 8), s: 0.24, h: Math.PI / 2 });
      for (const [z, h] of [[T.z0 + 0.3, 0], [T.z1 - 0.3, Math.PI]]) for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) prizes.push({ x: lerp(T.x0 + 0.7, fx - 0.9, k / 5), y: Y + 1.9 + r * 0.55, z, s: 0.26, h });
      for (const z of [T.z0 + 0.6, T.z1 - 0.6]) prizes.push({ x: fx - 0.35, y: top - 0.75, z, s: 0.62, h: Math.PI / 2, hang: true });
      // the games themselves: a field of bottles, or two hoops on a backboard
      if (T.id === 'rings') {
        const tb = { x0: T.x0 + 1.2, x1: fx - 1.6, z0: T.z0 + 1.2, z1: T.z1 - 1.2, y: Y + 0.95 };
        In.box(tb.x0, tb.x1, Y, tb.y, tb.z0, tb.z1, _c('#2a6a3a'), [0.8, 0]);
        T.bottles = [];
        for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) T.bottles.push({ x: lerp(tb.x0 + 0.25, tb.x1 - 0.25, i / 5), z: lerp(tb.z0 + 0.25, tb.z1 - 0.25, j / 6), y: tb.y });
        const bg = new THREE.CylinderGeometry(0.042, 0.042, 0.22, 10), ng = new THREE.CylinderGeometry(0.013, 0.02, 0.12, 8), G = new PBRBuilder();
        for (const b of T.bottles) { this.put(G, bg, b.x, b.y + 0.11, b.z, _c('#2a7a4a'), [0.1, 0.2]); this.put(G, ng, b.x, b.y + 0.28, b.z, _c('#2a7a4a'), [0.1, 0.2]); }
        this.add(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85 }), false);
        T.table = tb;
      } else {
        T.hoopsAt = [];
        for (const dz of [-1.35, 1.35]) {
          const z = zc + dz, bx = T.x0 + 0.12;
          In.box(bx, bx + 0.05, Y + 2.25, Y + 3.0, z - 0.55, z + 0.55, _c('#f6f2ea'), [0.5, 0]);
          In.box(bx + 0.051, bx + 0.06, Y + 2.35, Y + 2.7, z - 0.2, z + 0.2, _c('#d8263a'), [0.5, 0]);
          const rim = new THREE.TorusGeometry(0.2, 0.012, 6, 20).rotateX(Math.PI / 2);
          this.put(In, rim, bx + 0.3, Y + 2.38, z, _c('#ff6a1e'), [0.4, 0.6]);
          const net = new THREE.CylinderGeometry(0.2, 0.13, 0.32, 12, 1, true);
          this.put(In, net, bx + 0.3, Y + 2.22, z, _c('#ffffff'), [0.9, 0]);
          T.hoopsAt.push({ x: bx + 0.3, y: Y + 2.38, z });
        }
        // (a ramp the balls roll back down)
        In.quad([T.x0 + 0.2, Y + 0.9, T.z0 + 0.6], [T.x0 + 0.2, Y + 0.9, T.z1 - 0.6], [fx - 0.55, Y + 0.95, T.z1 - 0.6], [fx - 0.55, Y + 0.95, T.z0 + 0.6], _c('#3a3a40'), [0.8, 0]);
      }
    }
    this.add(B, this.wood, true);
    this.add(In, this.boothM, false);
    this.add(S, this.signM, false);
    this.boothBulbs = this.bulbs(list, 0.06, 1);
    this.prizeShelf = this.plushes(prizes);
  },
  // plush toys: a body, a head, two ears, two paws (one geometry, coloured per toy)
  plushGeo() {
    if (this._plush) return this._plush;
    const B = new PBRBuilder(), w = _c('#ffffff'), rm = [0.95, 0];
    this.put(B, new THREE.SphereGeometry(0.5, 12, 9), 0, 0.5, 0, w, rm, 0, 0, 1);
    this.put(B, new THREE.SphereGeometry(0.36, 12, 9), 0, 1.18, 0.04, w, rm, 0, 0, 1);
    for (const s of [-1, 1]) { this.put(B, new THREE.SphereGeometry(0.13, 8, 6), s * 0.26, 1.48, 0.0, w, rm, 0, 0, 1); this.put(B, new THREE.SphereGeometry(0.15, 8, 6), s * 0.46, 0.66, 0.18, w, rm, 0, 0, 1); this.put(B, new THREE.SphereGeometry(0.16, 8, 6), s * 0.24, 0.12, 0.3, w, rm, 0, 0, 1); }
    this.put(B, new THREE.SphereGeometry(0.12, 8, 6), 0, 1.12, 0.36, _c('#e8dcc8'), rm, 0, 0, 1);
    return (this._plush = B.build());
  },
  plushes(list) {
    const cols = ['#f27ab0', '#7fd0ff', '#ffd25a', '#9ae07a', '#c89af2', '#ff8a5a', '#f6f2ea', '#8a5a3a'];
    const m = new THREE.InstancedMesh(this.plushGeo(), pbrMaterial({ key: 'prPlush', lampLit: true }), list.length);
    list.forEach((p, i) => { _prQ.setFromEuler(new THREE.Euler(0, p.h, 0)); _prM.compose(_prV.set(p.x, p.y - (p.hang ? 1.2 * p.s : 0), p.z), _prQ, _prS.set(p.s, p.s, p.s)); m.setMatrixAt(i, _prM); m.setColorAt(i, _c(cols[(i * 7 + 3) % cols.length])); });
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.castShadow = false; m.frustumCulled = false;
    scene.add(m); return m;
  },
  // ---------- the high striker: the tower with its scale, the puck on its wire, the bell, the pad ----------
  striker() {
    const K = PIER.striker, Y = PIER.y, B = new PBRBuilder(), S = new PBRBuilder(), wht = _c('#f6f2ea'), red = _c('#d8263a'), rm = [0.55, 0];
    B.box(K.x - 0.65, K.x + 0.65, Y, Y + 0.28, K.z - 0.65, K.z + 0.65, _c('#3a2a1e'), [0.8, 0]);
    B.box(K.x - 0.12, K.x + 0.12, Y + 0.28, Y + 6.7, K.z - 0.24, K.z + 0.24, wht, rm);
    B.box(K.x - 0.4, K.x + 0.12, Y + 0.28, Y + 0.9, K.z - 0.4, K.z + 0.4, red, rm);
    // (the stays out to the sides)
    for (const s of [-1, 1]) this.strut(B, [K.x - 0.1, Y + 5.5, K.z + s * 0.2], [K.x - 0.5, Y + 0.28, K.z + s * 0.62], 0.025, _c('#8a8a90'), [0.4, 0.8], 5);
    // the pad you hit, out in front on a lever
    B.box(K.x + 0.12, K.x + 1.05, Y + 0.28, Y + 0.38, K.z - 0.12, K.z + 0.12, _c('#3a3a40'), [0.5, 0.6]);
    B.box(K.x + 0.75, K.x + 1.1, Y + 0.36, Y + 0.46, K.z - 0.2, K.z + 0.2, _c('#1a1a1a'), [0.8, 0]);
    // the wire up the front, the bell on top
    B.cyl(K.x + 0.2, K.z, 0.01, 0.01, Y + 0.6, Y + 6.5, _c('#c8c8d0'), [0.3, 0.9], 4, false);
    this.put(B, new THREE.SphereGeometry(0.3, 14, 8, 0, TAU, 0, Math.PI / 2), K.x + 0.18, Y + 6.7, K.z, _c('#d8b04a'), [0.25, 0.95]);
    B.box(K.x - 0.1, K.x + 0.25, Y + 6.66, Y + 6.72, K.z - 0.08, K.z + 0.08, _c('#3a3a40'), [0.5, 0.6]);
    this.sign(S, 'scale', K.x + 0.125, Y + 3.5, K.z, 0.46, 5.6, Math.PI / 2, false);
    this.sign(S, 'strength', K.x + 0.05, Y + 7.45, K.z, 2.6, 2.6 * 140 / 512, Math.PI / 2, true);
    B.box(K.x - 0.05, K.x + 0.05, Y + 6.9, Y + 7.1, K.z - 0.05, K.z + 0.05, wht, rm);
    this.sign(S, 'pStrength', K.x + 1.7, Y + 1.5, K.z - 1.15, 0.9, 0.56, Math.PI / 2 + 0.6, true);
    B.cyl(K.x + 1.7, K.z - 1.15, 0.03, 0.03, Y, Y + 1.2, _c('#3a3a40'), [0.5, 0.6], 5, false);
    this.add(B, this.wood, true);
    this.add(S, this.signM, false);
    // the puck (red, on the wire), the bulbs up the sides that light as it rises
    this.puck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshStandardMaterial({ color: 0xd8263a, roughness: 0.4, emissive: 0x330000 }));
    this.puck.position.set(K.x + 0.22, Y + 0.7, K.z); scene.add(this.puck);
    const list = [];
    for (let k = 0; k < 18; k++) for (const s of [-1, 1]) list.push([K.x + 0.14, Y + 0.9 + k * 0.32, K.z + s * 0.3, '#ffe6b0', k]);
    this.strikeBulbs = this.bulbs(list, 0.055, 0);
    this.strikeN = list.length;
  },
  // ---------- the carousel: the platform turning under a striped canopy, horses rising and falling ----------
  horseGeos() {
    const Bd = new PBRBuilder(), Tk = new PBRBuilder(), w = _c('#ffffff'), rm = [0.35, 0.05];
    const cap = (B, r, len, x, y, z, rx, col = w) => { const g = new THREE.CapsuleGeometry(r, len, 4, 10); _prQ.setFromEuler(new THREE.Euler(rx, 0, 0)); _prM.compose(_prV.set(x, y, z), _prQ, _prS.set(1, 1, 1)); B.geo(g, _prM, col, rm); };
    const sph = (B, r, x, y, z, sx = 1, sy = 1, sz = 1, col = w) => { _prM.compose(_prV.set(x, y, z), _prQ.identity(), _prS.set(sx, sy, sz)); B.geo(new THREE.SphereGeometry(r, 12, 9), _prM, col, rm); };
    // (the origin is the saddle, where the pole goes through; the head is to +z)
    cap(Bd, 0.27, 0.62, 0, -0.3, -0.02, Math.PI / 2); sph(Bd, 0.3, 0, -0.25, 0.36, 1, 1.05, 1); sph(Bd, 0.3, 0, -0.28, -0.4, 1, 1, 1.05);
    cap(Bd, 0.15, 0.36, 0, 0.1, 0.6, -0.62); cap(Bd, 0.12, 0.26, 0, 0.34, 0.84, 0.95); sph(Bd, 0.105, 0, 0.22, 1.0, 0.9, 0.85, 1.1);
    for (const s of [-1, 1]) {
      _prM.compose(_prV.set(s * 0.06, 0.52, 0.74), _prQ.setFromEuler(new THREE.Euler(-0.3, 0, s * 0.2)), _prS.set(1, 1, 1)); Bd.geo(new THREE.ConeGeometry(0.04, 0.13, 6), _prM, w, rm);
      cap(Bd, 0.055, 0.42, s * 0.13, -0.62, 0.62, -1.05); cap(Bd, 0.05, 0.3, s * 0.13, -0.66, 0.92, 0.35);
      cap(Bd, 0.06, 0.46, s * 0.14, -0.6, -0.62, 0.75); cap(Bd, 0.05, 0.32, s * 0.14, -0.85, -0.9, 1.4);
      sph(Bd, 0.06, s * 0.13, -0.7, 1.06, 1, 0.8, 1.2, _c('#3a3a3a')); sph(Bd, 0.06, s * 0.14, -0.86, -1.1, 1, 0.8, 1.2, _c('#3a3a3a'));
      sph(Bd, 0.025, s * 0.1, 0.38, 0.92, 1, 1, 1, _c('#1a1a1a'));
    }
    // the tack: the saddle and its blanket, the mane, the tail, the bridle's plume
    Tk.box(-0.19, 0.19, -0.06, 0.04, -0.22, 0.24, w, [0.4, 0.3]); Tk.box(-0.3, 0.3, -0.22, -0.04, -0.3, 0.32, w, [0.5, 0.2]);
    _prM.compose(_prV.set(0, 0.24, 0.55), _prQ.setFromEuler(new THREE.Euler(-0.62, 0, 0)), _prS.set(1, 1, 1)); Tk.geo(new THREE.BoxGeometry(0.07, 0.12, 0.5), _prM, w, rm);
    _prM.compose(_prV.set(0, -0.36, -0.86), _prQ.setFromEuler(new THREE.Euler(2.3, 0, 0)), _prS.set(1, 1, 1)); Tk.geo(new THREE.ConeGeometry(0.09, 0.5, 8), _prM, w, rm);
    _prM.compose(_prV.set(0, 0.62, 0.72), _prQ.identity(), _prS.set(1, 1, 1)); Tk.geo(new THREE.ConeGeometry(0.05, 0.22, 6), _prM, w, rm);
    return [Bd.build(), Tk.build()];
  },
  carousel() {
    const C = PIER.carousel, Y = PIER.y, B = new PBRBuilder(), wht = _c('#f6f2ea'), red = _c('#c8263a'), gold = _c('#d8b04a'), rm = [0.5, 0];
    // the base and the fence round it (a gap for the gate on the west side)
    B.cyl(C.x, C.z, C.r + 0.25, C.r + 0.25, Y, Y + 0.3, _c('#7a1a3a'), rm, 32, true);
    for (let k = 0; k < 72; k++) {
      const a = k / 72 * TAU; if (Math.abs(wrapAngle(a - Math.PI)) < 0.11) continue;
      const x = C.x + Math.cos(a) * C.fence, z = C.z + Math.sin(a) * C.fence;
      B.box(x - 0.05, x + 0.05, Y, Y + 1.0, z - 0.05, z + 0.05, wht, rm);
      const a2 = (k + 1) / 72 * TAU; if (Math.abs(wrapAngle(a2 - Math.PI)) < 0.11) continue;
      const x2 = C.x + Math.cos(a2) * C.fence, z2 = C.z + Math.sin(a2) * C.fence;
      for (const yy of [0.35, 0.92]) this.strut(B, [x, Y + yy, z], [x2, Y + yy, z2], 0.03, wht, rm, 4);
    }
    this.add(B, this.wood, true);
    const S = new PBRBuilder(); this.sign(S, 'gCarousel', C.x - C.fence - 0.3, Y + 2.2, C.z - 1.6, 1.6, 0.5, -Math.PI / 2, true);
    const P = new PBRBuilder();
    P.cyl(C.x - C.fence - 0.3, C.z - 1.6, 0.04, 0.04, Y, Y + 1.95, _c('#3a3a40'), [0.5, 0.6], 6, false);
    this.add(P, this.steel, false); this.add(S, this.signM, false);
    // the turning part: the platform, the column, the canopy, the poles
    const G = this.carG = new THREE.Group(); G.position.set(C.x, Y, C.z); scene.add(G);
    const R = new PBRBuilder(), py = 0.42;
    R.cyl(0, 0, C.r, C.r, 0.3, py, _c('#b89268'), [0.55, 0], 40, true);
    R.cyl(0, 0, C.r + 0.02, C.r + 0.02, 0.3, py - 0.02, gold, [0.3, 0.8], 40, false);
    // (the column: mirrored panels between gilt bands)
    R.cyl(0, 0, 1.3, 1.3, py, 4.3, _c('#7a1a3a'), rm, 16, false);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.2, x = Math.cos(a) * 1.31, z = Math.sin(a) * 1.31; this.put(R, new THREE.PlaneGeometry(0.62, 1.6), x, 2.3, z, _c('#c8d8e8'), [0.05, 0.95], Math.PI / 2 - a); }
    for (const yy of [py + 0.4, 1.4, 3.2, 4.2]) R.cyl(0, 0, 1.36, 1.36, yy, yy + 0.1, gold, [0.3, 0.8], 16, false);
    // the canopy: a cone of red and white sectors, the rim board round it, scallops under
    const er = 8.0, ey = 4.6, pk = 7.0, n = 24;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, col = k % 2 ? wht : red;
      R.triOut([Math.cos(a0) * er, ey, Math.sin(a0) * er], [Math.cos(a1) * er, ey, Math.sin(a1) * er], [0, pk, 0], col, [0.85, 0], [Math.cos((a0 + a1) / 2), 1.2, Math.sin((a0 + a1) / 2)]);
      R.triOut([Math.cos(a0) * er, ey - 0.02, Math.sin(a0) * er], [Math.cos(a1) * er, ey - 0.02, Math.sin(a1) * er], [0, ey + 0.4, 0], _c(k % 2 ? '#e6d2b4' : '#c89a8a'), [0.85, 0], [0, -1, 0]);
      const am = (a0 + a1) / 2;
      R.triOut([Math.cos(a0) * er, ey - 0.6, Math.sin(a0) * er], [Math.cos(a1) * er, ey - 0.6, Math.sin(a1) * er], [Math.cos(am) * er, ey - 0.95, Math.sin(am) * er], gold, [0.4, 0.6], [Math.cos(am), 0, Math.sin(am)]);
    }
    R.cyl(0, 0, 0.18, 0.02, pk, pk + 1.1, gold, [0.3, 0.8], 8, false);
    // (the rim board: the sign texture round it, four times)
    const rr = this.sg.R.cRim;
    for (let k = 0; k < 32; k++) {
      const a0 = k / 32 * TAU, a1 = (k + 1) / 32 * TAU, u0 = lerp(rr.u0, rr.u1, (k % 8) / 8), u1 = lerp(rr.u0, rr.u1, (k % 8 + 1) / 8);
      const p0 = [Math.cos(a0) * (er + 0.02), ey - 0.6, Math.sin(a0) * (er + 0.02)], p1 = [Math.cos(a1) * (er + 0.02), ey - 0.6, Math.sin(a1) * (er + 0.02)];
      this._rimQ = this._rimQ || new PBRBuilder();
      // (outside, the boards run the other way round: a1 is on your left as you look at it)
      const j = 7 - (k % 8), o0 = lerp(rr.u0, rr.u1, j / 8), o1 = lerp(rr.u0, rr.u1, (j + 1) / 8);
      this._rimQ.quad(p1, p0, [p0[0], ey, p0[2]], [p1[0], ey, p1[2]], wht, [1, 0], [o0, rr.v0], [o1, rr.v0], [o1, rr.v1], [o0, rr.v1]);
      const q0 = [Math.cos(a0) * (er - 0.03), ey - 0.6, Math.sin(a0) * (er - 0.03)], q1 = [Math.cos(a1) * (er - 0.03), ey - 0.6, Math.sin(a1) * (er - 0.03)];
      this._rimQ.quad(q0, q1, [q1[0], ey, q1[2]], [q0[0], ey, q0[2]], wht, [1, 0], [u0, rr.v0], [u1, rr.v0], [u1, rr.v1], [u0, rr.v1]);
    }
    this.add(R, this.carM || (this.carM = this.litMat('Car', {}, 0.95)), true, G);
    this.add(this._rimQ, this.signF, false, G); this._rimQ = null;
    // the horses: an outer ring of twelve, an inner ring of six and two chariots; a brass pole through each
    const [hg, tg] = this.horseGeos();
    const bodyC = ['#f6f2ea', '#2a2a2e', '#e8d0a0', '#9a9aa0', '#8a4a2a', '#f6f2ea', '#c89a5a', '#f6f2ea'], tackC = ['#d8263a', '#1f5fd8', '#d8b04a', '#2a8a5a', '#8a3ab8', '#f27ab0'];
    const slots = [];
    for (let k = 0; k < 12; k++) slots.push({ a: k / 12 * TAU, r: 6.0, ph: k * 1.3 });
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; if (k === 1 || k === 5) slots.push({ a, r: 4.3, chariot: true }); else slots.push({ a, r: 4.3, ph: k * 2.1 + 0.6 }); }
    this.carSlots = slots;
    const horses = slots.filter(s => !s.chariot);
    this.horseM = new THREE.InstancedMesh(hg, pbrMaterial({ key: 'prHorse' }), horses.length);
    this.tackM = new THREE.InstancedMesh(tg, pbrMaterial({ key: 'prTack' }), horses.length);
    horses.forEach((s, i) => { s.i = i; this.horseM.setColorAt(i, _c(bodyC[i % bodyC.length])); this.tackM.setColorAt(i, _c(tackC[(i * 5) % tackC.length])); });
    this.horseM.instanceColor.needsUpdate = true; this.tackM.instanceColor.needsUpdate = true;
    this.horseM.castShadow = this.tackM.castShadow = true; this.horseM.frustumCulled = this.tackM.frustumCulled = false;
    G.add(this.horseM, this.tackM);
    const Pl = new PBRBuilder(), ch = new PBRBuilder();
    for (const s of slots) {
      const x = Math.cos(s.a) * s.r, z = Math.sin(s.a) * s.r;
      if (!s.chariot) { Pl.cyl(x, z, 0.03, 0.03, py, ey - 0.6, gold, [0.25, 0.9], 6, false); for (let k = 0; k < 10; k++) Pl.cyl(x, z, 0.036, 0.036, py + 0.4 + k * 0.36, py + 0.48 + k * 0.36, _c('#f2d27a'), [0.25, 0.9], 6, false); continue; }
      // (a chariot: a bench with a carved back, facing the way it goes)
      const h = Math.PI - s.a, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
      const P2 = (u, v, yy) => [x + rx * u + fx * v, yy, z + rz * u + fz * v];
      ch.obox(x - fx * 0.05, z - fz * 0.05, 1.3, 0.6, py, py + 0.48, h, _c('#7a1a3a'), [0.5, 0]);
      ch.obox(x - fx * 0.38, z - fz * 0.38, 1.4, 0.12, py, py + 1.25, h, _c('#d8b04a'), [0.35, 0.7]);
      for (const u of [-0.68, 0.68]) ch.obox(x + rx * u, z + rz * u, 0.1, 0.8, py, py + 0.8, h, _c('#d8b04a'), [0.35, 0.7]);
      s.seat = P2(0, 0.0, py);
    }
    this.add(Pl, this.steel, false, G); this.add(ch, this.wood, true, G);
    // bulbs: round the rim board, up the canopy's ribs, round the column
    const bl = [];
    for (let k = 0; k < 48; k++) { const a = k / 48 * TAU; bl.push([Math.cos(a) * (er + 0.06), ey - 0.3, Math.sin(a) * (er + 0.06), k % 2 ? '#ffd27a' : '#ffffff', k]); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; for (let j = 1; j < 6; j++) { const t = j / 6; bl.push([Math.cos(a) * er * (1 - t), ey + (pk - ey) * t + 0.08, Math.sin(a) * er * (1 - t), '#fff2d8', j * 3]); } }
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; for (const yy of [py + 0.45, 4.25]) bl.push([Math.cos(a) * 1.42, yy, Math.sin(a) * 1.42, '#ffe6b0', k]); }
    this.carBulbs = this.bulbs(bl, 0.07, 1, G);
    this.setCarousel(0);
  },
  // the carousel at angle a: the horses' heights follow their cranks
  setCarousel(a) {
    if (!this.carG) return;
    this.carA = a; this.carG.rotation.y = a;
    for (const s of this.carSlots) {
      if (s.chariot) continue;
      const x = Math.cos(s.a) * s.r, z = Math.sin(s.a) * s.r, y = 1.62 + 0.3 * Math.sin(a * 3 + s.ph);
      s.y = y;
      _prQ.setFromEuler(new THREE.Euler(0, Math.PI - s.a, 0)); _prM.compose(_prV.set(x, y, z), _prQ, _prS.set(1, 1, 1));
      this.horseM.setMatrixAt(s.i, _prM); this.tackM.setMatrixAt(s.i, _prM);
    }
    this.horseM.instanceMatrix.needsUpdate = true; this.tackM.instanceMatrix.needsUpdate = true;
  },
  // where a slot is in the world right now (its saddle, or a chariot's seat), and which way it faces
  carSlot(s) {
    const C = PIER.carousel, a = this.carA, la = s.a, x = Math.cos(la) * s.r, z = Math.sin(la) * s.r;
    const c = Math.cos(a), sn = Math.sin(a), wx = C.x + x * c + z * sn, wz = C.z - x * sn + z * c;
    return { x: wx, z: wz, y: PIER.y + (s.chariot ? 0.42 : s.y), h: Math.PI - la + a };
  },
  // ---------- the swing ride: chairs on chains from a turning crown ----------
  swings() {
    const W = PIER.swings, Y = PIER.y, B = new PBRBuilder(), wht = _c('#f6f2ea'), teal = _c('#0f7a7a'), rm = [0.5, 0];
    B.cyl(W.x, W.z, 2.2, 2.4, Y, Y + 0.4, _c('#0f5a5a'), rm, 12, true);
    B.cyl(W.x, W.z, 0.5, 0.34, Y + 0.4, Y + 11.6, wht, [0.45, 0.4], 14, false);
    B.cyl(W.x, W.z, 0.5, 0.06, Y + 11.6, Y + 12.4, _c('#2ab8b0'), [0.5, 0], 14, false);
    for (const yy of [2, 4, 6, 8]) B.cyl(W.x, W.z, 0.55, 0.55, Y + yy, Y + yy + 0.15, teal, rm, 14, false);
    for (let k = 0; k < 72; k++) {
      const a = k / 72 * TAU; if (Math.abs(wrapAngle(a - Math.PI)) < 0.1) continue;
      const x = W.x + Math.cos(a) * W.fence, z = W.z + Math.sin(a) * W.fence;
      B.box(x - 0.05, x + 0.05, Y, Y + 1.0, z - 0.05, z + 0.05, wht, rm);
      const a2 = (k + 1) / 72 * TAU; if (Math.abs(wrapAngle(a2 - Math.PI)) < 0.1) continue;
      const x2 = W.x + Math.cos(a2) * W.fence, z2 = W.z + Math.sin(a2) * W.fence;
      for (const yy of [0.35, 0.92]) this.strut(B, [x, Y + yy, z], [x2, Y + yy, z2], 0.03, wht, rm, 4);
    }
    this.add(B, this.wood, true);
    const S = new PBRBuilder(), P = new PBRBuilder();
    this.sign(S, 'gSwings', W.x - W.fence - 0.3, Y + 2.2, W.z - 1.6, 1.6, 0.5, -Math.PI / 2, true);
    P.cyl(W.x - W.fence - 0.3, W.z - 1.6, 0.04, 0.04, Y, Y + 1.95, _c('#3a3a40'), [0.5, 0.6], 6, false);
    this.add(P, this.steel, false); this.add(S, this.signM, false);
    // the crown (turns, and rises a little when it's going)
    const G = this.swG = new THREE.Group(); G.position.set(W.x, Y + PR_SW_Y, W.z); scene.add(G);
    const R = new PBRBuilder(), er = 4.7, n = 24;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, col = k % 2 ? wht : _c('#2ab8b0');
      R.triOut([Math.cos(a0) * er, 0, Math.sin(a0) * er], [Math.cos(a1) * er, 0, Math.sin(a1) * er], [0, 2.0, 0], col, [0.85, 0], [Math.cos((a0 + a1) / 2), 1.5, Math.sin((a0 + a1) / 2)]);
      R.triOut([Math.cos(a0) * er, -0.02, Math.sin(a0) * er], [Math.cos(a1) * er, -0.02, Math.sin(a1) * er], [0, 0.3, 0], _c('#e6f2f2'), [0.85, 0], [0, -1, 0]);
      const am = (a0 + a1) / 2;
      R.triOut([Math.cos(a0) * er, -0.65, Math.sin(a0) * er], [Math.cos(a1) * er, -0.65, Math.sin(a1) * er], [Math.cos(am) * er, -0.95, Math.sin(am) * er], _c('#d8b04a'), [0.4, 0.6], [Math.cos(am), 0, Math.sin(am)]);
    }
    R.cyl(0, 0, 0.15, 0.02, 2.0, 2.9, _c('#d8b04a'), [0.3, 0.8], 8, false);
    const rr = this.sg.R.sRim, Q = new PBRBuilder();
    for (let k = 0; k < 24; k++) {
      const a0 = k / 24 * TAU, a1 = (k + 1) / 24 * TAU, u0 = lerp(rr.u0, rr.u1, (k % 8) / 8), u1 = lerp(rr.u0, rr.u1, (k % 8 + 1) / 8);
      const p0 = [Math.cos(a0) * (er + 0.02), -0.65, Math.sin(a0) * (er + 0.02)], p1 = [Math.cos(a1) * (er + 0.02), -0.65, Math.sin(a1) * (er + 0.02)];
      const j = 7 - (k % 8), o0 = lerp(rr.u0, rr.u1, j / 8), o1 = lerp(rr.u0, rr.u1, (j + 1) / 8);
      Q.quad(p1, p0, [p0[0], 0, p0[2]], [p1[0], 0, p1[2]], wht, [1, 0], [o0, rr.v0], [o1, rr.v0], [o1, rr.v1], [o0, rr.v1]);
      const q0 = [Math.cos(a0) * (er - 0.03), -0.65, Math.sin(a0) * (er - 0.03)], q1 = [Math.cos(a1) * (er - 0.03), -0.65, Math.sin(a1) * (er - 0.03)];
      Q.quad(q0, q1, [q1[0], 0, q1[2]], [q0[0], 0, q0[2]], wht, [1, 0], [u0, rr.v0], [u1, rr.v0], [u1, rr.v1], [u0, rr.v1]);
    }
    for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU; this.strut(R, [0, -0.3, 0], [Math.cos(a) * 4.3, -0.62, Math.sin(a) * 4.3], 0.05, wht, rm, 5); }
    this.add(R, this.wood, true, G); this.add(Q, this.signF, false, G);
    const bl = [];
    for (let k = 0; k < 48; k++) { const a = k / 48 * TAU; bl.push([Math.cos(a) * (er + 0.06), -0.32, Math.sin(a) * (er + 0.06), k % 2 ? '#7ff0ff' : '#ffffff', k]); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; for (let j = 1; j < 5; j++) { const t = j / 5; bl.push([Math.cos(a) * er * (1 - t), 2.0 * t + 0.07, Math.sin(a) * er * (1 - t), '#ffffff', j * 3]); } }
    this.swBulbs = this.bulbs(bl, 0.07, 1, G);
    // the chairs (a chain each side down from the crown; the rider faces -z, the way the crown turns them)
    const C = new PBRBuilder(), chain = _c('#b8b8c0'), seatC = _c('#2ab8b0');
    for (const s of [-1, 1]) this.strut(C, [s * 0.24, 0, 0], [s * 0.24, -4.55, 0], 0.012, chain, [0.3, 0.9], 4);
    C.box(-0.26, 0.26, -4.7, -4.6, -0.26, 0.24, seatC, [0.4, 0.2]); C.box(-0.26, 0.26, -4.6, -4.05, 0.2, 0.26, seatC, [0.4, 0.2]);
    C.box(-0.26, 0.26, -4.42, -4.39, -0.36, -0.3, _c('#d8d8e0'), [0.3, 0.8]);
    for (const s of [-1, 1]) C.box(s * 0.25 - 0.015, s * 0.25 + 0.015, -4.42, -4.6, -0.36, -0.3, _c('#d8d8e0'), [0.3, 0.8]);
    this.chairM = new THREE.InstancedMesh(C.build(), pbrMaterial({ key: 'prChair' }), W.n);
    this.chairM.castShadow = true; this.chairM.frustumCulled = false; scene.add(this.chairM);
    this.setSwings(0, 0, 0);
  },
  // the crown at angle a, the chains out at angle tilt (from straight down), the crown up by lift
  setSwings(a, tilt, lift) {
    if (!this.swG) return;
    const W = PIER.swings, Y = PIER.y, r0 = 4.3, L = 4.62;
    this.swingA = a; this.swingTilt = tilt; this.swingLift = lift;
    this.swG.position.y = Y + PR_SW_Y + lift; this.swG.rotation.y = a;
    const cy = Y + PR_SW_Y + lift - 0.62, ex = this._swE || (this._swE = new THREE.Euler()), q2 = this._swQ || (this._swQ = new THREE.Quaternion());
    q2.setFromAxisAngle(_prZ, tilt);
    this._sw = this._sw || [];
    for (let k = 0; k < W.n; k++) {
      const al = a + k / W.n * TAU;
      ex.set(0, al, 0, 'YXZ'); _prQ.setFromEuler(ex); _prQ.multiply(q2);
      const ox = Math.cos(al) * r0, oz = -Math.sin(al) * r0;
      _prM.compose(_prV.set(W.x + ox, cy, W.z + oz), _prQ, _prS.set(1, 1, 1));
      this.chairM.setMatrixAt(k, _prM);
      // (the seat: down the chain, swung out)
      const out = Math.sin(tilt) * L, down = Math.cos(tilt) * L;
      this._sw[k] = { x: W.x + Math.cos(al) * (r0 + out), y: cy - down, z: W.z - Math.sin(al) * (r0 + out), h: al + Math.PI, roll: tilt, al };
    }
    this.chairM.instanceMatrix.needsUpdate = true;
  },
  swingSeat(k) { return this._sw && this._sw[k]; },
  // ---------- the Ferris wheel ----------
  wheel() {
    const Wh = PIER.wheel, Y = PIER.y, hy = Y + Wh.hub, B = new PBRBuilder(), wht = _c('#f4f2ec'), rm = [0.4, 0.5], navy = _c('#16264a');
    // the legs: an A-frame each side of the wheel, braced; the axle's housing at the top
    for (const dz of [-1, 1]) {
      const zt = Wh.z + dz * 1.75, zb = Wh.z + dz * 3.2;
      for (const sx of [-1, 1]) this.strut(B, [Wh.x + sx * 9.6, Y, zb], [Wh.x + sx * 0.5, hy - 0.4, zt], 0.3, wht, rm, 10);
      for (const t of [0.2, 0.5, 0.75]) {
        const yy = lerp(Y, hy - 0.4, t), xw = lerp(9.6, 0.5, t), zz = lerp(zb, zt, t);
        this.strut(B, [Wh.x - xw, yy, zz], [Wh.x + xw, yy, zz], 0.13, wht, rm, 8);
      }
      for (const sx of [-1, 1]) this.strut(B, [Wh.x + sx * lerp(9.6, 0.5, 0.2), lerp(Y, hy, 0.2), lerp(zb, zt, 0.2)], [Wh.x + sx * lerp(9.6, 0.5, 0.5), lerp(Y, hy, 0.5), lerp(zb, zt, 0.5)], 0.08, wht, rm, 6);
      for (const sx of [-1, 1]) B.box(Wh.x + sx * 9.6 - 0.6, Wh.x + sx * 9.6 + 0.6, Y, Y + 0.35, zb - 0.6, zb + 0.6, _c('#8a8a8a'), [0.8, 0]);
    }
    for (const sx of [-1, 1]) this.strut(B, [Wh.x + sx * 9.6, Y + 0.3, Wh.z - 3.2], [Wh.x + sx * 9.6, Y + 0.3, Wh.z + 3.2], 0.16, wht, rm, 8);
    B.geo(new THREE.CylinderGeometry(0.75, 0.75, 4.0, 16).rotateX(Math.PI / 2), _prM.makeTranslation(Wh.x, hy, Wh.z), navy, [0.4, 0.6]);
    // the platform you get on from, its steps, the pen, the operator's booth by the gate
    const Pn = Wh.pen;
    B.box(Wh.x - 3.3, Wh.x + 3.3, Y, Y + 0.3, Wh.z - 1.6, Wh.z + 1.6, _c('#3a4a6a'), [0.7, 0]);
    B.box(Wh.x - 1.5, Wh.x + 1.5, Y, Y + 0.15, Wh.z - 2.1, Wh.z - 1.6, _c('#3a4a6a'), [0.7, 0]);
    const pen = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 1.2)); for (let k = 0; k <= n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); B.box(x - 0.05, x + 0.05, Y, Y + 1.05, z - 0.05, z + 0.05, wht, [0.5, 0]); } for (const yy of [0.35, 0.95]) this.strut(B, [ax, Y + yy, az], [bx, Y + yy, bz], 0.03, wht, [0.5, 0], 4); };
    pen(Pn.x0, Pn.z0, Wh.x - 1.9, Pn.z0); pen(Wh.x + 1.9, Pn.z0, Pn.x1, Pn.z0); pen(Pn.x0, Pn.z1, Pn.x1, Pn.z1); pen(Pn.x0, Pn.z0, Pn.x0, Pn.z1); pen(Pn.x1, Pn.z0, Pn.x1, Pn.z1);
    const ob = { x0: Wh.x + 2.6, x1: Wh.x + 4.6, z0: Pn.z0 - 2.4, z1: Pn.z0 - 0.4 };
    B.box(ob.x0, ob.x1, Y, Y + 2.3, ob.z0, ob.z1, _c('#16264a'), [0.6, 0]); B.box(ob.x0 - 0.15, ob.x1 + 0.15, Y + 2.3, Y + 2.45, ob.z0 - 0.15, ob.z1 + 0.15, wht, [0.6, 0]);
    this.add(B, this.steel, true);
    const S = new PBRBuilder(); this.sign(S, 'gWheel', Wh.x, Y + 2.75, Pn.z0 - 0.2, 2.2, 0.69, Math.PI, true);
    const Sp = new PBRBuilder(); for (const sx of [-1, 1]) Sp.cyl(Wh.x + sx * 1.0, Pn.z0 - 0.2, 0.04, 0.04, Y, Y + 2.4, _c('#3a3a40'), [0.5, 0.6], 6, false);
    this.add(Sp, this.steel, false); this.add(S, this.signM, false);
    // the wheel: two rims, the spokes, an inner ring, the lacing between the rims, the axles the gondolas hang from
    const G = this.whG = new THREE.Group(); G.position.set(Wh.x, hy, Wh.z); scene.add(G);
    const R = new PBRBuilder(), n = Wh.n, rz = 1.15;
    for (const z of [-rz, rz]) {
      R.geo(new THREE.TorusGeometry(Wh.r, 0.17, 8, 120), _prM.makeTranslation(0, 0, z), wht, rm);
      R.geo(new THREE.TorusGeometry(6.4, 0.1, 6, 60), _prM.makeTranslation(0, 0, z), wht, rm);
      R.geo(new THREE.TorusGeometry(Wh.r - 0.9, 0.07, 6, 120), _prM.makeTranslation(0, 0, z), wht, rm);
      for (let k = 0; k < n; k++) {
        const a = k / n * TAU, a2 = (k + 0.5) / n * TAU;
        this.strut(R, [Math.cos(a) * 0.8, Math.sin(a) * 0.8, z * 0.9], [Math.cos(a) * Wh.r, Math.sin(a) * Wh.r, z], 0.075, wht, rm, 6);
        this.strut(R, [Math.cos(a2) * 6.4, Math.sin(a2) * 6.4, z], [Math.cos(a) * (Wh.r - 0.9), Math.sin(a) * (Wh.r - 0.9), z], 0.05, wht, rm, 5);
        this.strut(R, [Math.cos(a2) * 6.4, Math.sin(a2) * 6.4, z], [Math.cos(a + TAU / n) * (Wh.r - 0.9), Math.sin(a + TAU / n) * (Wh.r - 0.9), z], 0.05, wht, rm, 5);
      }
    }
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, a2 = (k + 0.5) / n * TAU;
      this.strut(R, [Math.cos(a) * Wh.r, Math.sin(a) * Wh.r, -rz], [Math.cos(a2) * Wh.r, Math.sin(a2) * Wh.r, rz], 0.05, wht, rm, 5);
      this.strut(R, [Math.cos(a2) * Wh.r, Math.sin(a2) * Wh.r, rz], [Math.cos(a + TAU / n) * Wh.r, Math.sin(a + TAU / n) * Wh.r, -rz], 0.05, wht, rm, 5);
      this.strut(R, [Math.cos(a) * Wh.r, Math.sin(a) * Wh.r, -rz], [Math.cos(a) * Wh.r, Math.sin(a) * Wh.r, rz], 0.06, _c('#d8d8e0'), [0.3, 0.8], 6);
    }
    R.geo(new THREE.CylinderGeometry(1.0, 1.0, 2.6, 20).rotateX(Math.PI / 2), _prM.identity(), navy, [0.4, 0.6]);
    this.add(R, this.steel, true, G);
    const Rs = new PBRBuilder(); const ro = this.sg.R.roundel;
    for (const [z, flip] of [[-1.31, false], [1.31, true]]) {
      const segs = 24;
      for (let k = 0; k < segs; k++) {
        const a0 = k / segs * TAU, a1 = (k + 1) / segs * TAU, r = 1.0;
        const uv = a => [lerp(ro.u0, ro.u1, 0.5 + Math.cos(a) * 0.5 * (flip ? 1 : -1)), lerp(ro.v0, ro.v1, 0.5 + Math.sin(a) * 0.5)];
        const p0 = [0, 0, z], p1 = [Math.cos(a0) * r, Math.sin(a0) * r, z], p2 = [Math.cos(a1) * r, Math.sin(a1) * r, z];
        if (flip) Rs.tri(p0, p1, p2, wht, [1, 0], [lerp(ro.u0, ro.u1, 0.5), lerp(ro.v0, ro.v1, 0.5)], uv(a0), uv(a1));
        else Rs.tri(p0, p2, p1, wht, [1, 0], [lerp(ro.u0, ro.u1, 0.5), lerp(ro.v0, ro.v1, 0.5)], uv(a1), uv(a0));
      }
    }
    this.add(Rs, this.signM, false, G);
    // the lights: along every spoke and round both rims (the light show runs in the shader)
    const leds = [], ad = [];
    for (const z of [-rz - 0.12, rz + 0.12]) {
      for (let k = 0; k < n; k++) for (let j = 1; j <= 14; j++) { const a = k / n * TAU, r = 0.8 + (Wh.r - 0.8) * j / 14.5; leds.push([Math.cos(a) * r, Math.sin(a) * r, z]); ad.push(k / n, j / 14, 0); }
      for (let k = 0; k < 160; k++) { const a = k / 160 * TAU; leds.push([Math.cos(a) * (Wh.r + 0.05), Math.sin(a) * (Wh.r + 0.05), z]); ad.push(k / 160, 1, 1); }
      for (let k = 0; k < 64; k++) { const a = k / 64 * TAU; leds.push([Math.cos(a) * 6.4, Math.sin(a) * 6.4, z]); ad.push(k / 64, 0.45, 2); }
    }
    this.ledStrips(G, n, rz);
    const lg = new THREE.IcosahedronGeometry(0.085, 0);
    lg.setAttribute('aLed', new THREE.InstancedBufferAttribute(new Float32Array(ad), 3));
    this.leds = new THREE.InstancedMesh(lg, this.ledMat(), leds.length);
    leds.forEach((p, i) => { _prM.makeTranslation(p[0], p[1], p[2]); this.leds.setMatrixAt(i, _prM); });
    this.leds.instanceMatrix.needsUpdate = true; this.leds.frustumCulled = false; G.add(this.leds);
    // the gondolas: open cars hanging level from their axles
    const Gd = new PBRBuilder(), w = _c('#ffffff'), gr = [0.45, 0.2];
    const fl = -2.25, tub = fl + 0.6, hw = 0.8, hd = 0.8;
    Gd.box(-hw, hw, fl - 0.08, fl, -hd, hd, w, gr, true);
    for (const [ax, az, bx, bz, o] of [[-hw, -hd, hw, -hd, [0, 0, -1]], [-hw, hd, hw, hd, [0, 0, 1]], [-hw, -hd, -hw, hd, [-1, 0, 0]], [hw, -hd, hw, hd, [1, 0, 0]]]) {
      Gd.quadOut([ax, fl, az], [bx, fl, bz], [bx, tub, bz], [ax, tub, az], w, gr, o);
      Gd.quadOut([ax * 0.96, fl, az * 0.96], [bx * 0.96, fl, bz * 0.96], [bx * 0.96, tub, bz * 0.96], [ax * 0.96, tub, az * 0.96], w, gr, [-o[0], 0, -o[2]]);
    }
    Gd.box(-hw - 0.03, hw + 0.03, tub, tub + 0.06, -hd - 0.03, hd + 0.03, _c('#f4f2ec'), [0.4, 0.5]);
    for (const s of [-1, 1]) Gd.box(-hw + 0.06, hw - 0.06, fl, fl + 0.44, s * (hd - 0.42), s * (hd - 0.06), _c('#f4f2ec'), [0.6, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) Gd.box(sx * hw - 0.03, sx * hw + 0.03, tub, -0.42, sz * hd - 0.03, sz * hd + 0.03, _c('#d8d8e0'), [0.3, 0.8]);
    // (the safety bar round the car at chest height)
    for (const [ax, az, bx, bz] of [[-hw, -hd, hw, -hd], [-hw, hd, hw, hd], [-hw, -hd, -hw, hd], [hw, -hd, hw, hd]]) Gd.box(Math.min(ax, bx) - 0.025, Math.max(ax, bx) + 0.025, fl + 1.0, fl + 1.05, Math.min(az, bz) - 0.025, Math.max(az, bz) + 0.025, _c('#d8d8e0'), [0.3, 0.8]);
    for (const [a, b, c2, o] of [[[-hw - 0.15, -0.42, -hd - 0.15], [hw + 0.15, -0.42, -hd - 0.15], [0, -0.05, 0], [0, 1, -1]], [[hw + 0.15, -0.42, hd + 0.15], [-hw - 0.15, -0.42, hd + 0.15], [0, -0.05, 0], [0, 1, 1]], [[-hw - 0.15, -0.42, hd + 0.15], [-hw - 0.15, -0.42, -hd - 0.15], [0, -0.05, 0], [-1, 1, 0]], [[hw + 0.15, -0.42, -hd - 0.15], [hw + 0.15, -0.42, hd + 0.15], [0, -0.05, 0], [1, 1, 0]]]) {
      Gd.triOut(a, b, c2, w, [0.7, 0], o); Gd.triOut(a, b, c2, w, [0.7, 0], [-o[0], -o[1], -o[2]]);
    }
    Gd.box(-0.05, 0.05, -0.1, 0.08, -0.05, 0.05, _c('#d8d8e0'), [0.3, 0.8]);
    const gcols = ['#d8263a', '#f27a1e', '#f2c12e', '#5ab83a', '#1fa8a0', '#1f6ad8', '#6a3ab8', '#d83a9a', '#e8503a', '#2a8ad8'];
    this.gonM = new THREE.InstancedMesh(Gd.build(), pbrMaterial({ key: 'prGon', lampLit: true }), n);
    for (let k = 0; k < n; k++) this.gonM.setColorAt(k, _c(gcols[k % gcols.length]));
    this.gonM.instanceColor.needsUpdate = true; this.gonM.castShadow = true; this.gonM.frustumCulled = false; scene.add(this.gonM);
    this.setWheel(0);
  },
  // strips of light on the front and back of the spokes and the rims (each vertex knows where it is on the wheel, so
  // the light show runs along them as it does along the bulbs)
  ledStrips(G, n, rz) {
    const Wh = PIER.wheel, pos = [], led = [], idx = [];
    const tube = (a, b, r, kind, seg = 4) => {
      // (a square-ish tube from a to b in the wheel's plane, at depth z)
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, steps = Math.max(1, Math.round(L / 0.8));
      const base = pos.length / 3;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), ang = ((Math.atan2(y, x) / TAU) + 1) % 1, rr = Math.hypot(x, y) / Wh.r;
        for (let k = 0; k < seg; k++) { const q = k / seg * TAU, ox = Math.cos(q) * r, oz = Math.sin(q) * r; pos.push(x + nx * ox, y + ny * ox, a[2] + oz); led.push(ang, rr, kind); }
      }
      for (let i = 0; i < steps; i++) for (let k = 0; k < seg; k++) { const k2 = (k + 1) % seg, A = base + i * seg + k, B = base + i * seg + k2, C = base + (i + 1) * seg + k2, D = base + (i + 1) * seg + k; idx.push(A, B, C, A, C, D); }
    };
    for (const z of [-rz - 0.2, rz + 0.2]) {
      for (let k = 0; k < n; k++) { const a = k / n * TAU; tube([Math.cos(a) * 1.1, Math.sin(a) * 1.1, z], [Math.cos(a) * (Wh.r - 0.2), Math.sin(a) * (Wh.r - 0.2), z], 0.085, 0); }
      for (let k = 0; k < 80; k++) { const a0 = k / 80 * TAU, a1 = (k + 1) / 80 * TAU; tube([Math.cos(a0) * (Wh.r + 0.02), Math.sin(a0) * (Wh.r + 0.02), z], [Math.cos(a1) * (Wh.r + 0.02), Math.sin(a1) * (Wh.r + 0.02), z], 0.11, 1); }
      for (let k = 0; k < 48; k++) { const a0 = k / 48 * TAU, a1 = (k + 1) / 48 * TAU; tube([Math.cos(a0) * 6.4, Math.sin(a0) * 6.4, z], [Math.cos(a1) * 6.4, Math.sin(a1) * 6.4, z], 0.07, 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLed', new THREE.Float32BufferAttribute(led, 3)); g.setIndex(idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.ledMat(true)); m.frustumCulled = false; G.add(m);
    this.strips = m;
  },
  // the wheel turned to angle a: where each gondola hangs (sway: how far they swing on their axles)
  setWheel(a, sway = 0) {
    if (!this.whG) return;
    const Wh = PIER.wheel, hy = PIER.y + Wh.hub;
    this.wheelA = a; this.whG.rotation.z = a; this.U.uRot.value = a;
    this._gon = this._gon || [];
    for (let k = 0; k < Wh.n; k++) {
      const ga = a + k / Wh.n * TAU, x = Wh.x + Math.cos(ga) * Wh.r, y = hy + Math.sin(ga) * Wh.r;
      _prQ.setFromAxisAngle(_prZ, sway * Math.sin(ga * 3 + k));
      _prM.compose(_prV.set(x, y, Wh.z), _prQ, _prS.set(1, 1, 1)); this.gonM.setMatrixAt(k, _prM);
      this._gon[k] = { x, y, z: Wh.z, a: ga };
    }
    this.gonM.instanceMatrix.needsUpdate = true;
  },
  gondola(k) { return this._gon && this._gon[k]; },
  // the wheel's lights: five shows that take turns (and a fade between them)
  ledMat(strip) {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff }), U = this.U;
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m);
      Object.assign(sh.uniforms, { uOn: U.uOn, uT: U.uT, uMode: U.uMode, uMode2: U.uMode2, uMix: U.uMix, uRot: U.uRot });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLed; varying vec3 vLed;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLed = aLed;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uOn, uT, uMode, uMode2, uMix, uRot; varying vec3 vLed;
vec3 prHsv(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
vec3 prPat(float m, vec3 L) {
  float a = L.x, r = L.y;
  if (m < 0.5) return prHsv(fract(a + uT * 0.07));
  if (m < 1.5) { float w = 1.0 - smoothstep(0.0, 0.18, abs(fract(r * 1.4 - uT * 0.6) - 0.5)); return mix(vec3(1.0, 0.3, 0.62), vec3(0.3, 0.85, 1.0), 0.5 + 0.5 * sin(uT * 0.4)) * (0.45 + 0.9 * w); }
  if (m < 2.5) { float s = step(0.5, fract(a * 10.0 - floor(uT * 2.5) * 0.5)); return mix(vec3(1.0, 0.62, 0.08), vec3(1.0, 0.08, 0.22), s); }
  if (m < 3.5) return prHsv(fract(a * 2.0 - r * 0.6 + uT * 0.12)) * (0.65 + 0.35 * sin(uT * 3.0 + r * 10.0));
  float sp = step(0.88, fract(sin(dot(L.xy, vec2(91.7, 37.3)) * 13.7 + floor(uT * 7.0) * 3.1) * 4375.5));
  return mix(prHsv(fract(0.5 + L.y * 0.35 + uT * 0.05)), vec3(1.0), sp);
}`).replace('#include <color_fragment>', `#include <color_fragment>
        vec3 prC = pow(max(mix(prPat(uMode, vLed), prPat(uMode2, vLed), uMix), vec3(0.0)), vec3(1.6));
        diffuseColor.rgb = mix(vec3(${strip ? '0.32, 0.33, 0.34' : '0.62, 0.62, 0.6'}), prC * ${strip ? '1.7' : '1.9'}, uOn);`);
    };
    m.customProgramCacheKey = () => 'pr-led' + (strip ? 's' : '');
    return m;
  },
  // ---------- the props the games use: rings, a ball, the mallet, a prize to carry ----------
  props() {
    const ringG = new THREE.TorusGeometry(0.037, 0.0065, 6, 18);
    this.rings = ['#ff3a6a', '#3ad8ff', '#ffd23a'].map(c => { const m = new THREE.Mesh(ringG, new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); m.visible = false; scene.add(m); return m; });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe8701e, roughness: 0.75 }));
    this.ball.visible = false; this.ball.castShadow = true; scene.add(this.ball);
    const mg = new THREE.Group(), wd = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.7 });
    const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.95, 8), wd); hnd.position.y = 0.38; mg.add(hnd);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.6 })); hd.position.y = 0.86; mg.add(hd);
    mg.visible = false; scene.add(mg); this.mallet = mg;
    this.held = new THREE.Mesh(this.plushGeo(), new THREE.MeshStandardMaterial({ color: 0xf27ab0, roughness: 0.95 }));
    this.held.visible = false; this.held.castShadow = true; scene.add(this.held);
  },
  // ---------- every frame: the night, the light show ----------
  update(dt) {
    if (!this.built) return;
    const U = this.U, night = World.lampOn || 0;
    U.uOn.value = damp(U.uOn.value, night, 2, dt) || 0;
    U.uLit.value = damp(U.uLit.value, 0.25 + night * 0.75, 2, dt) || 0;
    U.uT.value += dt;
    // (the shows change every twenty seconds or so, fading across)
    this.showT = (this.showT || 0) + dt;
    if (this.showT > 22) { this.showT = 0; U.uMode.value = U.uMode2.value; U.uMode2.value = (U.uMode2.value + 1 + Math.floor(Math.random() * 3)) % 5; U.uMix.value = 0; }
    U.uMix.value = this.showT > 19 ? smooth01((this.showT - 19) / 3) : 0;
  },
};
