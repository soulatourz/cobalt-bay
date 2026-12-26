// ============================================================
// Lighthouse Marina, drawn (02u_marina.js has where everything is; 10zp_marina.js runs it). The office on the quay in
// white and marine blue with the harbormaster's hatch, the café beside it with its hatch, its umbrellas and its
// menu; the gangway down, a post at its head; the pontoons (weathered boards on grey floats, a rubber strip round the
// edges, cleats, the power posts at each slip, little lights along the walkway); boats in the slips, alongside the
// long pier and on a mooring; the fuel pump at the end of the long pier; the cruise boat.
// ============================================================
const MarinaArt = {
  built: false, U: { uOn: { value: 0 } },
  add(B, mat, shadow, parent = scene) { if (!B.p.length) return null; const m = new THREE.Mesh(B.build(), mat); m.castShadow = !!shadow; m.receiveShadow = true; if (parent === scene) { m.matrixAutoUpdate = false; m.updateMatrix(); } parent.add(m); return m; },
  init() {
    if (!MARINA.slips.length || this.built) return;
    this.built = true;
    this.mats();
    this.pontoons(); this.gangway(); this.office(); this.cafe(); this.fuelDock();
    this.boats(); this.cruiseBoat();
  },
  mats() {
    this.deckM = pbrMaterial({ key: 'mrDeck', lampLit: true, map: this.deckTex() });
    this.wood = pbrMaterial({ key: 'mrWood', lampLit: true, lampK: 0.55 });
    this.steel = pbrMaterial({ key: 'mrSteel', lampLit: true });
    this.lightM = PierArt.bulbMat.call({ U: { uOn: this.U.uOn, uT: PierArt.U.uT } }, 0);
    this.sg = this.signs();
    const sm = this.signM = new THREE.MeshBasicMaterial({ map: this.sg.tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide });
    sm.onBeforeCompile = sh => { Atmos.inject(sh, sm); sh.uniforms.uK = this.U.uOn; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= (0.8 + 0.3 * uK) * (1.0 - 0.5 * uK * smoothstep(0.7, 0.92, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))));'); };
    sm.customProgramCacheKey = () => 'mr-sign';
  },
  // the pontoons' boards: grey-brown composite planks across the walk, the gaps between (4 m a tile)
  deckTex() {
    const [c, g] = PierArt.canvas(256, 256), R = mulberry32(7711), bw = 256 / 28;
    for (let i = 0; i < 28; i++) { const t = 0.85 + R() * 0.2; g.fillStyle = `rgb(${Math.round(138 * t)},${Math.round(128 * t)},${Math.round(116 * t)})`; g.fillRect(0, i * bw, 256, bw); for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(60,50,40,${0.06 + R() * 0.08})`; g.fillRect(0, i * bw + R() * bw, 256, 1); } g.fillStyle = 'rgba(25,22,18,0.9)'; g.fillRect(0, i * bw + bw - 1.5, 256, 1.5); }
    return PierArt.tex(c, [4, 4]);
  },
  signs() {
    const W = 1024, Hh = 512, [c, g] = PierArt.canvas(W, Hh), R = {};
    g.clearRect(0, 0, W, Hh);
    const reg = (k, x, y, w, h) => { R[k] = { u0: x / W, u1: (x + w) / W, v0: 1 - (y + h) / Hh, v1: 1 - y / Hh }; };
    const T = (s, x, y, size, col, font, wt = 700, al = 'center', sp = 0) => { g.save(); g.font = `${wt} ${size}px ${font}`; g.textAlign = al; g.textBaseline = 'middle'; if (sp) g.letterSpacing = sp + 'px'; g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
    // the name along the office (1024 x 128): navy letters on white with a band under them
    g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#1c3a6a'; g.fillRect(0, 112, 1024, 16);
    T('LIGHTHOUSE MARINA', 512, 58, 78, '#1c3a6a', PR_COND, 700, 'center', 8);
    reg('name', 0, 0, 1024, 128);
    // HARBORMASTER over the hatch (512 x 96)
    g.fillStyle = '#1c3a6a'; g.fillRect(0, 128, 512, 96); T('HARBORMASTER', 256, 176, 52, '#ffffff', PR_COND, 700, 'center', 6); reg('master', 0, 128, 512, 96);
    // the café (512 x 96)
    g.fillStyle = '#f2c12e'; g.fillRect(512, 128, 512, 96); T('Dockside Café', 768, 176, 54, '#1c2c4a', PR_SCRIPT, 400); reg('cafe', 512, 128, 512, 96);
    // FOR SALE (256 x 128), the cruise board (512 x 160), FUEL (256 x 128)
    g.fillStyle = '#ffffff'; g.fillRect(0, 224, 256, 128); g.strokeStyle = '#d8263a'; g.lineWidth = 10; g.strokeRect(5, 229, 246, 118);
    T('FOR SALE', 128, 270, 46, '#d8263a', PR_COND, 700); T('ASK AT THE OFFICE', 128, 318, 22, '#1c2c4a', PR_COND, 700); reg('sale', 0, 224, 256, 128);
    g.fillStyle = '#1c2c4a'; g.fillRect(256, 224, 512, 160); g.strokeStyle = '#f2c12e'; g.lineWidth = 8; g.strokeRect(262, 230, 500, 148);
    T('THE BAY BELLE', 512, 270, 50, '#f2c12e', PR_SIGN, 400); T('SUNSET CRUISES 5–9 PM · $25', 512, 326, 30, '#ffffff', PR_COND, 700, 'center', 2); reg('cruise', 256, 224, 512, 160);
    g.fillStyle = '#d8263a'; g.fillRect(768, 224, 256, 128); T('FUEL', 896, 288, 70, '#ffffff', PR_SIGN, 400); reg('fuel', 768, 224, 256, 128);
    // the plate on the gangway's post (256 x 128) and the café's chalkboard menu (256 x 160)
    g.fillStyle = '#1c3a6a'; g.fillRect(0, 384, 256, 128); g.fillStyle = '#f6f4ee'; g.fillRect(6, 390, 244, 116); g.fillStyle = '#1c3a6a'; g.fillRect(12, 396, 232, 104);
    T('LIGHTHOUSE MARINA', 128, 420, 22, '#f2c12e', PR_COND, 700, 'center', 3); T('SLIP HOLDERS', 128, 452, 30, '#ffffff', PR_COND, 700, 'center', 2); T('& GUESTS', 128, 482, 24, '#ffffff', PR_COND, 700, 'center', 2); reg('gate', 0, 384, 256, 128);
    g.fillStyle = '#6a4a2a'; g.fillRect(768, 352, 256, 160); g.fillStyle = '#25302a'; g.fillRect(776, 360, 240, 144);
    T('TODAY', 896, 378, 20, '#f2c12e', PR_COND, 700, 'center', 4);
    [['Coffee', '4'], ['Latte & croissant', '9'], ['Lobster roll', '28'], ['Donut', '3']].forEach(([n, p], i) => { T(n, 788, 404 + i * 25, 19, '#f4f2ec', PR_COND, 400, 'left'); T('$' + p, 1004, 404 + i * 25, 19, '#f4f2ec', PR_COND, 400, 'right'); });
    reg('menu', 768, 352, 256, 160);
    // the cruise boat's name, for her bow (512 x 128, on nothing)
    g.save(); g.font = `400 84px ${PR_SCRIPT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#c8a24a'; g.strokeText('Bay Belle', 512, 446); g.fillStyle = '#ffffff'; g.fillText('Bay Belle', 512, 446); g.restore();
    reg('belle', 256, 384, 512, 128);
    return { tex: MarketGfx.tex(c), R };
  },
  sign(B, k, x, y, z, w, h, hd, both) { const sg = PierArt.sg; PierArt.sg = this.sg; PierArt.sign(B, k, x, y, z, w, h, hd, both); PierArt.sg = sg; },
  // ---------- the pontoons ----------
  pontoons() {
    const M = MARINA, Y = M.y, T = M.thead, B = new PBRBuilder(), F = new PBRBuilder(), wd = _c('#ffffff'), rm = [0.85, 0], grey = _c('#4a4e54'), rub = _c('#2a2c30'), list = [];
    for (const p of M.parts) {
      // (the boards run across each part: on the walkway, which runs along x, the texture's turned)
      if (p.x1 - p.x0 > p.z1 - p.z0) B.quad([p.x0, Y, p.z0], [p.x0, Y, p.z1], [p.x1, Y, p.z1], [p.x1, Y, p.z0], wd, rm, [p.z0, p.x0], [p.z1, p.x0], [p.z1, p.x1], [p.z0, p.x1]);
      else B.quad([p.x0, Y, p.z0], [p.x0, Y, p.z1], [p.x1, Y, p.z1], [p.x1, Y, p.z0], wd, rm);
      // (the floats under it, the rubber strip round its edge)
      F.box(p.x0 + 0.1, p.x1 - 0.1, -1.05, Y - 0.12, p.z0 + 0.1, p.z1 - 0.1, grey, [0.8, 0]);
      F.box(p.x0 - 0.04, p.x1 + 0.04, Y - 0.16, Y + 0.01, p.z0 - 0.04, p.z0 + 0.06, rub, [0.9, 0]); F.box(p.x0 - 0.04, p.x1 + 0.04, Y - 0.16, Y + 0.01, p.z1 - 0.06, p.z1 + 0.04, rub, [0.9, 0]);
      F.box(p.x0 - 0.04, p.x0 + 0.06, Y - 0.16, Y + 0.01, p.z0, p.z1, rub, [0.9, 0]); F.box(p.x1 - 0.06, p.x1 + 0.04, Y - 0.16, Y + 0.01, p.z0, p.z1, rub, [0.9, 0]);
    }
    // cleats along the fingers, a power post at the edge of each (with its light), the low lights along the walkway
    // and the long pier
    const cleat = _c('#1a1a1a'), white = _c('#f2f2ee');
    for (const fx of M.fingers) {
      for (const s of [-1, 1]) for (const z of [1013.0, 1020.5]) F.box(fx + s * 0.6 - 0.05, fx + s * 0.6 + 0.05, Y, Y + 0.09, z - 0.14, z + 0.14, cleat, [0.6, 0.3]);
      F.box(fx + 0.3, fx + 0.66, Y, Y + 1.05, 1016.0 - 0.14, 1016.0 + 0.14, white, [0.5, 0]);
      F.box(fx + 0.28, fx + 0.68, Y + 1.05, Y + 1.12, 1016.0 - 0.17, 1016.0 + 0.17, _c('#1c3a6a'), [0.5, 0]);
      list.push([fx + 0.48, Y + 1.18, 1016.0, '#ffe6b0', 0]);
    }
    for (const L of M.walkLights) { F.box(L[0] - 0.1, L[0] + 0.1, Y, Y + 0.5, L[1] - 0.1, L[1] + 0.1, white, [0.5, 0]); list.push([L[0], Y + 0.55, L[1], '#fff2d8', 0]); }
    // (life rings on posts)
    for (const [x, z] of [[M.walk.x0 + 1.0, M.walk.z0 + 0.6], [T.x0 + 0.35, T.z1 - 3.0]]) { F.cyl(x, z, 0.05, 0.05, Y, Y + 1.4, white, [0.5, 0], 6, false); PierArt.put(F, new THREE.TorusGeometry(0.32, 0.07, 8, 16), x, Y + 1.15, z + 0.08, _c('#e8501e'), [0.7, 0]); }
    this.add(B, this.deckM, false);
    this.add(F, this.wood, true);
    this.lights = PierArt.bulbs(list, 0.06, 0);
    if (this.lights) this.lights.material = this.lightM;
  },
  gangway() {
    const G = MARINA.gang, B = new PBRBuilder(), S = new PBRBuilder(), al = _c('#b8bcc2'), rm = [0.35, 0.8];
    B.quad([G.x0, CURB + 0.02, G.z0], [G.x0, MARINA.y + 0.02, G.z1], [G.x1, MARINA.y + 0.02, G.z1], [G.x1, CURB + 0.02, G.z0], _c('#8a8e94'), [0.6, 0.5]);
    for (const x of [G.x0, G.x1]) {
      PierArt.strut(B, [x, CURB + 1.0, G.z0], [x, MARINA.y + 1.0, G.z1], 0.03, al, rm, 6);
      for (let k = 0; k <= 4; k++) { const t = k / 4, z = lerp(G.z0, G.z1, t), y = lerp(CURB, MARINA.y, t); PierArt.strut(B, [x, y, z], [x, y + 1.0, z], 0.025, al, rm, 5); }
      B.box(x - 0.04, x + 0.04, MARINA.y - 0.1, CURB + 0.05, G.z1 - 0.2, G.z1, al, rm);
    }
    // (the post at its head, its plate to the quay)
    const Pp = MARINA.post;
    B.cyl(Pp.x, Pp.z, 0.13, 0.13, CURB, CURB + 0.95, _c('#2a2d33'), [0.5, 0.6], 10, false); B.cyl(Pp.x, Pp.z, 0.15, 0.1, CURB + 0.95, CURB + 1.05, _c('#2a2d33'), [0.5, 0.6], 10, true);
    this.sign(S, 'gate', Pp.x, CURB + 0.66, Pp.z - 0.14, 0.42, 0.21, Math.PI, false);
    this.add(B, this.steel, true); this.add(S, this.signM, false);
  },
  // a block with a hatch in its front (south) face: the walls round the opening, the wall under its sill (at the
  // front only), the top over it, the back of the recess; whoever serves stands in the recess
  hatchBlock(B, O, top, col, inCol, rm) {
    const Hh = O.hatch, y0 = CURB, hy0 = y0 + Hh.y0, hy1 = y0 + Hh.y1, zr = O.z1 - Hh.d;
    B.box(O.x0, Hh.x0, y0, top, O.z0, O.z1, col, rm); B.box(Hh.x1, O.x1, y0, top, O.z0, O.z1, col, rm);
    B.box(Hh.x0, Hh.x1, y0, hy0, O.z1 - 0.35, O.z1, col, rm); B.box(Hh.x0, Hh.x1, hy1, top, O.z0, O.z1, col, rm, true);
    B.box(Hh.x0, Hh.x1, y0, hy1, O.z0, zr, inCol, rm);
    return { hy0, hy1, zr };
  },
  // ---------- the office on the quay, its hatch, the name along it ----------
  office() {
    const O = MARINA.office, Hh = O.hatch, y0 = CURB, B = new PBRBuilder(), S = new PBRBuilder(), G = new PBRBuilder(), wht = _c('#f6f4ee'), navy = _c('#1c3a6a'), rm = [0.7, 0];
    const { hy0, zr } = this.hatchBlock(B, O, y0 + 4.2, wht, _c('#d8d4ca'), rm);
    B.box(O.x0 - 0.3, O.x1 + 0.3, y0 + 4.2, y0 + 4.5, O.z0 - 0.3, O.z1 + 0.3, navy, rm);
    B.box(O.x0 - 0.05, O.x1 + 0.05, y0, y0 + 0.4, O.z0 - 0.05, O.z1 + 0.05, _c('#c8c4bc'), rm);
    // windows round it (dark glass); inside the hatch a desk at the back with a screen, a chart on the wall
    const win = (ax, az, bx, bz, n) => G.quadOut([ax, y0 + 1.1, az], [bx, y0 + 1.1, bz], [bx, y0 + 3.2, bz], [ax, y0 + 3.2, az], _c('#26343e'), [0.08, 0.6], n);
    for (const x of [O.x0 + 1.5, O.x0 + 5.0, O.x1 - 5.0 - 1.6, O.x1 - 1.5 - 1.6]) win(x, O.z1 + 0.02, x + 1.6, O.z1 + 0.02, [0, 0, 1]);
    for (const x of [O.x0 + 2.0, O.x0 + 8.0, O.x0 + 14.0]) win(x, O.z0 - 0.02, x + 2.2, O.z0 - 0.02, [0, 0, -1]);
    B.box(Hh.x0, Hh.x1, y0, y0 + 0.78, zr, zr + 0.45, _c('#6a5a48'), rm);
    B.box(Hh.x0 + 0.4, Hh.x0 + 0.95, y0 + 0.78, y0 + 1.15, zr + 0.08, zr + 0.14, _c('#1a1c20'), [0.3, 0.2]);
    G.quadOut([Hh.x1 - 1.2, y0 + 1.35, zr + 0.01], [Hh.x1 - 0.2, y0 + 1.35, zr + 0.01], [Hh.x1 - 0.2, y0 + 2.05, zr + 0.01], [Hh.x1 - 1.2, y0 + 2.05, zr + 0.01], _c('#9ab8c8'), [0.8, 0], [0, 0, 1]);
    // the counter on the sill, a little awning over the hatch
    B.box(Hh.x0 - 0.1, Hh.x1 + 0.1, hy0, hy0 + 0.07, O.z1 - 0.4, O.z1 + 0.42, navy, rm);
    const wx = O.win;
    for (let k = 0; k < 6; k++) { const a = wx - 1.4 + k * 0.467, b = a + 0.467; B.quadOut([a, y0 + 3.0, O.z1], [b, y0 + 3.0, O.z1], [b, y0 + 2.55, O.z1 + 1.0], [a, y0 + 2.55, O.z1 + 1.0], k % 2 ? wht : navy, [0.85, 0], [0, 1, 1]); }
    // the door at the west end (shut), the name, HARBORMASTER over the hatch
    B.box(O.x0 + 0.6, O.x0 + 1.6, y0, y0 + 2.3, O.z1, O.z1 + 0.06, navy, rm);
    this.sign(S, 'name', (O.x0 + O.x1) / 2, y0 + 3.72, O.z1 + 0.35, 9.6, 1.2, 0, false);
    this.sign(S, 'master', wx, y0 + 2.76, O.z1 + 1.03, 2.24, 0.42, 0, false);
    this.sign(S, 'name', (O.x0 + O.x1) / 2, y0 + 3.72, O.z0 - 0.06, 9.6, 1.2, Math.PI, false);
    // a mast with a flag at the corner
    B.cyl(O.x1 - 0.5, O.z1 + 2.0, 0.07, 0.05, y0, y0 + 9.0, wht, [0.4, 0.5], 8, true);
    B.quad([O.x1 - 0.45, y0 + 8.9, O.z1 + 2.0], [O.x1 + 1.3, y0 + 8.9, O.z1 + 2.0], [O.x1 + 1.3, y0 + 8.0, O.z1 + 2.0], [O.x1 - 0.45, y0 + 8.0, O.z1 + 2.0], navy, [0.9, 0]);
    B.quad([O.x1 + 1.3, y0 + 8.9, O.z1 + 2.0], [O.x1 - 0.45, y0 + 8.9, O.z1 + 2.0], [O.x1 - 0.45, y0 + 8.0, O.z1 + 2.0], [O.x1 + 1.3, y0 + 8.0, O.z1 + 2.0], navy, [0.9, 0]);
    this.add(B, this.wood, true); this.add(G, this.wood, false); this.add(S, this.signM, false);
    // the cruise board by the gangway
    const S2 = new PBRBuilder(), P = new PBRBuilder(), Gg = MARINA.gang;
    this.sign(S2, 'cruise', Gg.x1 + 2.2, CURB + 1.6, Gg.z0 - 1.0, 2.2, 0.69, 0, true);
    for (const x of [Gg.x1 + 1.3, Gg.x1 + 3.1]) P.cyl(x, Gg.z0 - 1.0, 0.04, 0.04, CURB, CURB + 1.3, _c('#3a3a40'), [0.5, 0.6], 6, false);
    this.add(P, this.steel, false); this.add(S2, this.signM, false);
  },
  // ---------- the café: a kiosk with a hatch and an awning, its menu, tables out on the quay under umbrellas ----------
  cafe() {
    const C = MARINA.cafe, Hh = C.hatch, x0 = C.x0, x1 = C.x1, z0 = C.z0, z1 = C.z1, y0 = CURB, B = new PBRBuilder(), S = new PBRBuilder(), yel = _c('#f2c12e'), wht = _c('#f6f4ee'), rm = [0.7, 0];
    const { hy0, zr } = this.hatchBlock(B, C, y0 + 3.0, wht, _c('#e8dcc0'), rm);
    B.box(x0 - 0.2, x1 + 0.2, y0 + 3.0, y0 + 3.2, z0 - 0.2, z1 + 0.2, yel, rm);
    for (let k = 0; k < 8; k++) { const a = x0 + k * 0.75, b = a + 0.75; B.quadOut([a, y0 + 2.6, z1], [b, y0 + 2.6, z1], [b, y0 + 2.1, z1 + 1.3], [a, y0 + 2.1, z1 + 1.3], k % 2 ? wht : yel, [0.85, 0], [0, 1, 1]); }
    // (the counter on the sill; inside, the back counter with the coffee machine and the cups)
    B.box(Hh.x0 - 0.1, Hh.x1 + 0.1, hy0, hy0 + 0.07, z1 - 0.4, z1 + 0.4, _c('#3a2a1e'), rm);
    B.box(Hh.x0, Hh.x1, y0, y0 + 0.92, zr, zr + 0.4, _c('#5a4632'), rm);
    B.box(Hh.x0 + 0.3, Hh.x0 + 0.95, y0 + 0.92, y0 + 1.42, zr + 0.04, zr + 0.38, _c('#b8bcc2'), [0.3, 0.8]);
    for (let k = 0; k < 4; k++) B.cyl(Hh.x1 - 0.4 - k * 0.14, zr + 0.2, 0.04, 0.035, y0 + 0.92, y0 + 1.03, wht, rm, 8, true);
    this.sign(S, 'cafe', (x0 + x1) / 2, y0 + 3.55, z1 + 0.1, 4.2, 0.79, 0, false);
    this.sign(S, 'menu', x1 - 0.55, y0 + 1.75, z1 + 0.03, 0.8, 0.5, 0, false);
    // tables and umbrellas out front
    const T = new PBRBuilder();
    for (const [tx, tz] of MARINA.tables) {
      T.cyl(tx, tz, 0.4, 0.4, y0 + 0.72, y0 + 0.76, wht, rm, 14, true); T.cyl(tx, tz, 0.04, 0.04, y0, y0 + 0.72, _c('#3a3a40'), [0.4, 0.6], 6, false);
      T.cyl(tx, tz, 0.025, 0.025, y0 + 0.76, y0 + 2.4, wht, rm, 6, false);
      for (let k = 0; k < 8; k++) { const a0 = k / 8 * TAU, a1 = (k + 1) / 8 * TAU; T.triOut([tx + Math.cos(a0) * 1.3, y0 + 2.1, tz + Math.sin(a0) * 1.3], [tx + Math.cos(a1) * 1.3, y0 + 2.1, tz + Math.sin(a1) * 1.3], [tx, y0 + 2.5, tz], k % 2 ? wht : _c('#1c3a6a'), [0.85, 0], [0, 1, 0]); }
      // (bistro chairs round it: a navy steel frame, a teak seat and back, facing the table)
      for (const a of [0, 2.1, 4.2]) {
        const cx = tx + Math.cos(a) * 0.75, cz = tz + Math.sin(a) * 0.75, fx = -Math.cos(a), fz = -Math.sin(a), h = Math.atan2(fx, fz), rx = fz, rz = -fx;
        const frame = _c('#1c3a6a'), teak = _c('#9a7048');
        T.obox(cx, cz, 0.42, 0.42, y0 + 0.43, y0 + 0.47, h, teak, [0.6, 0]);
        for (const [u, v] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) T.cyl(cx + rx * u + fx * v, cz + rz * u + fz * v, 0.014, 0.014, y0, y0 + 0.43, frame, [0.4, 0.6], 5, false);
        T.obox(cx - fx * 0.2, cz - fz * 0.2, 0.42, 0.035, y0 + 0.6, y0 + 0.86, h, teak, [0.6, 0]);
        for (const u of [-0.19, 0.19]) T.cyl(cx + rx * u - fx * 0.2, cz + rz * u - fz * 0.2, 0.014, 0.014, y0 + 0.47, y0 + 0.88, frame, [0.4, 0.6], 5, false);
      }
    }
    this.add(B, this.wood, true); this.add(S, this.signM, false); this.add(T, this.wood, true);
  },
  // ---------- the fuel pump at the end of the long pier ----------
  fuelDock() {
    const Pm = MARINA.pump, x = Pm.x, z = Pm.z, Y = MARINA.y, B = new PBRBuilder(), S = new PBRBuilder();
    B.box(x - 0.35, x + 0.35, Y, Y + 1.6, z - 0.3, z + 0.3, _c('#d8263a'), [0.5, 0.2]);
    B.box(x - 0.28, x + 0.28, Y + 0.9, Y + 1.4, z + 0.3, z + 0.32, _c('#1a1a1a'), [0.3, 0.2]);
    PierArt.strut(B, [x + 0.35, Y + 1.2, z], [x + 0.62, Y + 0.25, z + 0.35], 0.03, _c('#1a1a1a'), [0.8, 0], 5);
    B.cyl(x - 0.25, z - 0.45, 0.04, 0.04, Y, Y + 2.6, _c('#3a3a40'), [0.5, 0.6], 6, false);
    this.sign(S, 'fuel', x - 0.25, Y + 2.25, z - 0.45, 1.0, 0.5, 0, true);
    this.add(B, this.wood, true); this.add(S, this.signM, false);
  },
  // ---------- the boats lying in the slips: whole boats as one mesh per material (they don't move) ----------
  boatGeo(list) {
    // list: [{ type, x, z, h, col }] -> merged paint (tinted), trim, glass
    const out = { p: [[], [], []], t: [[], [], []], g: [[], [], []] }, idx = { p: [], t: [], g: [] }, M4x = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3(), tint = new THREE.Color();
    const push = (key, geo, m, col) => {
      const P = geo.attributes.position, Nn = geo.attributes.normal, Cc = geo.attributes.color, I = geo.index, base = out[key][0].length / 3;
      N3.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m); out[key][0].push(v.x, v.y, v.z);
        n.fromBufferAttribute(Nn, i).applyMatrix3(N3).normalize(); out[key][1].push(n.x, n.y, n.z);
        const r = Cc ? Cc.getX(i) : 1, g = Cc ? Cc.getY(i) : 1, b = Cc ? Cc.getZ(i) : 1; out[key][2].push(r * (col ? col.r : 1), g * (col ? col.g : 1), b * (col ? col.b : 1));
      }
      if (I) for (let k = 0; k < I.count; k++) idx[key].push(base + I.getX(k));
      else for (let k = 0; k < P.count; k++) idx[key].push(base + k);
    };
    for (const b of list) {
      const md = buildCarModel(b.type);
      M4x.compose(new THREE.Vector3(b.x, WATER_Y, b.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, b.h, 0)), new THREE.Vector3(1, 1, 1));
      tint.set(b.col);
      push('p', md.paint, M4x, tint); push('t', md.trim, M4x, null); push('g', md.glass, M4x, null);
    }
    const mk = key => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out[key][0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out[key][1], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(out[key][2], 3)); g.setIndex(idx[key]); g.computeBoundingSphere(); return g; };
    return { p: mk('p'), t: mk('t'), g: mk('g') };
  },
  boats() {
    const M = MARINA, list = M.moored.filter(b => !b.visitor);
    const G = this.boatGeo(list);
    const pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05 }), tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }), gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.4 });
    // (they ride the swell: a slow rise and fall, a little roll and pitch, out of step from boat to boat)
    for (const m of [pm, tm, gm]) {
      const key = 'mr-bob' + m.roughness;
      m.onBeforeCompile = sh => {
        sh.uniforms.uT = PierArt.U.uT;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz; transformed.y += sin(uT * 1.1 + wp.x * 0.33 + wp.z * 0.04) * 0.035 + sin(uT * 0.73 + wp.z * 0.19 + wp.x * 0.02) * 0.03; }');
      };
      m.customProgramCacheKey = () => key;
    }
    for (const [g, m] of [[G.p, pm], [G.t, tm], [G.g, gm]]) { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; me.matrixAutoUpdate = false; me.updateMatrix(); scene.add(me); }
    // FOR SALE on the bow rail of each boat for sale (to the walkway; the yacht's on her side, to the long pier);
    // the mooring buoy off the bow of the one lying out
    const S = new PBRBuilder(), Bu = new PBRBuilder();
    for (const b of M.moored) {
      const V = VTYPES[b.type], fy = WATER_Y + (V.fb || 1) * 1.02 + 0.35;
      if (b.sale && b.slip !== undefined) this.sign(S, 'sale', b.x, fy, b.z - V.L / 2 + 0.55, 0.62, 0.31, Math.PI, false);
      else if (b.sale) this.sign(S, 'sale', b.x + V.Wd / 2 + 0.02, fy + 0.3, b.z, 1.0, 0.5, Math.PI / 2, false);
      if (b.buoy) { const [bx, bz] = [b.x + Math.sin(b.h) * (V.L / 2 + 2.2), b.z + Math.cos(b.h) * (V.L / 2 + 2.2)]; PierArt.put(Bu, new THREE.SphereGeometry(0.42, 12, 8), bx, WATER_Y + 0.12, bz, _c('#f2f2ee'), [0.5, 0]); }
    }
    this.add(S, this.signM, false); this.add(Bu, this.wood, true);
    // (the one on the mooring is a boat of her own: she goes out and comes back)
    const vb = M.moored.find(b => b.visitor);
    if (vb) { this.visitor = this.boatGroup(vb.type, vb.col, 1); this.visitor.position.set(vb.x, WATER_Y, vb.z); this.visitor.rotation.y = vb.h; }
  },
  // a whole boat as a group that moves (the cruise boat, the one on the mooring): paint, trim, glass, and her lights
  boatGroup(type, col, s) {
    const md = buildCarModel(type), g = new THREE.Group();
    const pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05, color: _c(col) }), tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.4 });
    for (const [geo, m] of [[md.paint, pm], [md.trim, tm], [md.glass, gm]]) { const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; me.scale.setScalar(s); g.add(me); }
    if (md.lit) { const lm = new THREE.Mesh(md.lit, this.navM()); lm.scale.setScalar(s); g.add(lm); }
    scene.add(g);
    return g;
  },
  // her navigation and deck lights: dim lenses by day, bright at night
  navM() {
    if (this._navM) return this._navM;
    const m = this._navM = new THREE.MeshBasicMaterial({ vertexColors: true }), U = this.U;
    m.onBeforeCompile = sh => { Atmos.inject(sh, m); sh.uniforms.uOn = U.uOn; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOn;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.45, 2.2, uOn);'); };
    m.customProgramCacheKey = () => 'mr-nav';
    return m;
  },
  // ---------- the cruise boat: a big motor yacht in navy and white, moved by 10zp along its route ----------
  cruiseBoat() {
    const s = MARINA.belleScale, g = this.boatGroup('b_yacht', '#1d2c4a', s);
    // (her name on either side of the bow)
    const T = VTYPES.b_yacht, N = new PBRBuilder(), nz = T.L / 2 * 0.3, nx = T.Wd / 2 * 0.955 + 0.03, ny = 0.92;
    this.sign(N, 'belle', nx, ny, nz, 3.0, 0.75, Math.PI / 2, false); this.sign(N, 'belle', -nx, ny, nz, 3.0, 0.75, -Math.PI / 2, false);
    const nm = this.add(N, this.signM, false, g); if (nm) nm.scale.setScalar(s);
    const b = MARINA.berths.cruise; g.position.set(b.x, WATER_Y, b.z); g.rotation.y = b.h;
    this.cruise = g; this.cruiseScale = s;
  },
  update(dt) {
    if (!this.built) return;
    this.U.uOn.value = damp(this.U.uOn.value, World.lampOn || 0, 2, dt) || 0;
  },
};
