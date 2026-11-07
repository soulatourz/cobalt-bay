// ============================================================
// The drive-thru, drawn (02o_drivethru.js has where everything is). A mid-century burger stand: cream stucco under
// a teal fascia with an orange stripe, a swept-up roof wing over the glass front, the fin with the comet on it
// over the door; along the lane, the pickup window in its stainless frame with a little awning and the kitchen
// lit up behind it; the menu board under its hood and the speaker post on the planted island; the lane painted
// with arrows and DRIVE THRU, the stalls with their wheel stops; the tall sign on its pole at the corner. At night
// the signs and the board glow, and the window and the front throw light on the ground.
// ============================================================
const DriveGfx = {
  list: [],
  init() {
    if (!City.driveThrus.length) return;
    this.solid = pbrMaterial({ key: 'drive', lampLit: true });
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff });
    this.signMats = [];
    for (const D of City.driveThrus) this.build(D);
  },
  build(D) {
    const Br = DRIVE_BRANDS[D.brand], B = D.bldg, Y = CURB, H = B.h, zl = D.zl, hw = D.hw;
    const pb = new PBRBuilder(), gl = new PBRBuilder();
    const stucco = _c('#f1e8d6'), teal = _c(Br.a), orange = _c(Br.c), dark = _c('#2a2c30'), conc = _c('#bdb8ac'), steel = _c('#b4b9be'), grass = _c('#5d7f3a'), soil = _c('#4a3a2a');
    const add = (b, mat, shadow) => { const m = new THREE.Mesh(b.build(), mat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
    // ---- the planters: a concrete curb round a bed of grass; a hedge along the lane's north side ----
    for (const p of D.planters) {
      const ch = p.hedge ? 0.35 : 0.35;
      pb.box(p.x0, p.x1, Y, Y + ch, p.z0, p.z0 + 0.2, conc, RM.conc); pb.box(p.x0, p.x1, Y, Y + ch, p.z1 - 0.2, p.z1, conc, RM.conc);
      pb.box(p.x0, p.x0 + 0.2, Y, Y + ch, p.z0, p.z1, conc, RM.conc); pb.box(p.x1 - 0.2, p.x1, Y, Y + ch, p.z0, p.z1, conc, RM.conc);
      pb.box(p.x0 + 0.2, p.x1 - 0.2, Y, Y + ch - 0.06, p.z0 + 0.2, p.z1 - 0.2, p.hedge ? soil : grass, [0.95, 0]);
      if (p.hedge) {
        // (clipped boxwood, in lumps)
        for (let x = p.x0 + 0.9; x < p.x1 - 0.6; x += 1.5) { const k = 0.85 + 0.15 * Math.sin(x * 1.7); pb.box(x - 0.78, x + 0.78, Y + 0.3, Y + 0.3 + 0.75 * k, p.z0 + 0.3, p.z1 - 0.3, _c('#3f5f2a'), [0.9, 0]); }
      }
    }
    // ---- the restaurant: stucco walls, a dark base, the teal fascia with its orange stripe ----
    const x0 = B.x0, x1 = B.x1, z0 = B.z0, z1 = B.z1, s = D.shop;
    const wallN = (ax, az, bx, bz, nx, nz) => pb.quadOut([ax, 0, az], [bx, 0, bz], [bx, H, bz], [ax, H, az], stucco, RM.stucco, [nx, 0, nz]);
    wallN(x0, z0, x0, z1, -1, 0); wallN(x1, z0, x1, z1, 1, 0);
    // the north wall round the pickup window
    const wx = D.win.x, w0 = wx - 0.9, w1 = wx + 0.9, wy0 = Y + 0.95, wy1 = Y + 2.15, N = [0, 0, -1];
    pb.quadOut([x0, 0, z0], [w0, 0, z0], [w0, H, z0], [x0, H, z0], stucco, RM.stucco, N);
    pb.quadOut([w1, 0, z0], [x1, 0, z0], [x1, H, z0], [w1, H, z0], stucco, RM.stucco, N);
    pb.quadOut([w0, 0, z0], [w1, 0, z0], [w1, wy0, z0], [w0, wy0, z0], stucco, RM.stucco, N);
    pb.quadOut([w0, wy1, z0], [w1, wy1, z0], [w1, H, z0], [w0, H, z0], stucco, RM.stucco, N);
    pb.quadOut([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], _c('#8a8680'), RM.conc, [0, 1, 0]);
    for (const [ax, az, bx, bz, nx, nz] of [[x0, z0, x1, z0, 0, -1], [x0, z0, x0, z1, -1, 0], [x1, z0, x1, z1, 1, 0], [x0, z1, x1, z1, 0, 1]]) {
      const o = 0.03, A = (y, u) => [ax + (bx - ax) * u + nx * o, y, az + (bz - az) * u + nz * o];
      pb.quadOut(A(H - 1.1, 0), A(H - 1.1, 1), A(H + 0.35, 1), A(H + 0.35, 0), teal, [0.45, 0.1], [nx, 0, nz]);
      pb.quadOut(A(H - 1.35, 0), A(H - 1.35, 1), A(H - 1.1, 1), A(H - 1.1, 0), orange, [0.45, 0.1], [nx, 0, nz]);
      if (nz !== 1) pb.quadOut(A(0, 0), A(0, 1), A(Y + 0.5, 1), A(Y + 0.5, 0), dark, RM.conc, [nx, 0, nz]);
    }
    pb.box(x0 - 0.05, x1 + 0.05, H, H + 0.35, z0 - 0.05, z0 + 0.25, teal, [0.45, 0.1]); pb.box(x0 - 0.05, x1 + 0.05, H, H + 0.35, z1 - 0.25, z1 + 0.05, teal, [0.45, 0.1]);
    pb.box(x0 - 0.05, x0 + 0.25, H, H + 0.35, z0, z1, teal, [0.45, 0.1]); pb.box(x1 - 0.25, x1 + 0.05, H, H + 0.35, z0, z1, teal, [0.45, 0.1]);
    pb.box(x0 + 3, x0 + 5, H, H + 1.2, z0 + 2, z0 + 3.6, _c('#9aa0a6'), RM.metal); pb.box(x1 - 5.5, x1 - 3.5, H, H + 0.9, z0 + 1.5, z0 + 3, _c('#9aa0a6'), RM.metal);
    // the front: piers at the ends and the band over the glass (the room's frame fills the opening)
    const u0 = s.ru0, u1 = s.ru1, F = [0, 0, 1];
    pb.quadOut([x0, 0, z1], [x0 + u0, 0, z1], [x0 + u0, H, z1], [x0, H, z1], stucco, RM.stucco, F);
    pb.quadOut([x0 + u1, 0, z1], [x1, 0, z1], [x1, H, z1], [x0 + u1, H, z1], stucco, RM.stucco, F);
    pb.quadOut([x0 + u0, IN_WIN1, z1], [x0 + u1, IN_WIN1, z1], [x0 + u1, H, z1], [x0 + u0, H, z1], stucco, RM.stucco, F);
    // the roof wing over the front: swept up from the wall, teal underneath its white edge
    const wz = z1 + 2.6, ya = Y + 3.55, yb = Y + 4.35;
    pb.quadOut([x0 - 0.6, ya, z1], [x1 + 0.6, ya, z1], [x1 + 0.6, yb, wz], [x0 - 0.6, yb, wz], _c('#f6f3ec'), [0.5, 0.05], [0, 0.95, -0.3]);
    pb.quadOut([x0 - 0.6, ya - 0.12, z1], [x0 - 0.6, yb - 0.12, wz], [x1 + 0.6, yb - 0.12, wz], [x1 + 0.6, ya - 0.12, z1], teal, [0.45, 0.1], [0, -0.95, 0.3]);
    pb.quadOut([x0 - 0.6, yb - 0.12, wz], [x0 - 0.6, yb, wz], [x1 + 0.6, yb, wz], [x1 + 0.6, yb - 0.12, wz], orange, [0.45, 0.1], [0, 0, 1]);
    for (let x = x0 + 1.4; x < x1 - 1; x += 2.6) gl.cyl(x, z1 + 1.3, 0.12, 0.12, ya + 0.24, ya + 0.26, _c('#fff4dc'), [0, 0], 10);
    // the fin over the door, the comet on it
    const fx = x0 + s.ru1 - 0.6;
    pb.box(fx - 0.18, fx + 0.18, Y + 3.4, H + 3.6, z1 - 0.4, z1 + 2.2, teal, [0.45, 0.1]);
    pb.box(fx - 0.2, fx + 0.2, H + 3.45, H + 3.6, z1 - 0.45, z1 + 2.25, orange, [0.45, 0.1]);
    // a paler walk along the front, a trash can and a bench by the door
    pb.box(x0, x1, Y, Y + 0.008, z1, z1 + 0.1, _c('#cfcac0'), RM.conc);
    pb.cyl(x1 - 0.7, z1 + 0.5, 0.26, 0.24, Y + 0.12, Y + 1.0, _c('#2a2d31'), [0.5, 0.2], 10);
    // ---- the pickup window: a stainless frame, the sill out over the lane, the awning, the sign over it ----
    const zo = z0 - 0.06;
    pb.box(w0 - 0.12, w1 + 0.12, wy0 - 0.12, wy0, zo - 0.45, z0, steel, RM.metal);
    pb.box(w0 - 0.12, w0, wy0, wy1, zo - 0.08, z0 + 0.3, steel, RM.metal); pb.box(w1, w1 + 0.12, wy0, wy1, zo - 0.08, z0 + 0.3, steel, RM.metal);
    pb.box(w0 - 0.12, w1 + 0.12, wy1, wy1 + 0.12, zo - 0.08, z0 + 0.3, steel, RM.metal);
    pb.quadOut([w0 - 0.5, wy1 + 0.75, z0], [w1 + 0.5, wy1 + 0.75, z0], [w1 + 0.5, wy1 + 0.35, z0 - 0.9], [w0 - 0.5, wy1 + 0.35, z0 - 0.9], teal, [0.5, 0.05], [0, 0.9, -0.43]);
    pb.quadOut([w0 - 0.5, wy1 + 0.33, z0 - 0.9], [w1 + 0.5, wy1 + 0.33, z0 - 0.9], [w1 + 0.5, wy1 + 0.73, z0], [w0 - 0.5, wy1 + 0.73, z0], _c('#f6f3ec'), [0.5, 0.05], [0, -0.9, 0.43]);
    // the kitchen behind it: stainless counters, the fryers, the heat lamp's glow, the back wall tiled
    const K = D.kitchen, kz = K.z0;
    pb.box(K.x0, K.x1, Y, Y + 0.02, K.z0, K.z1, _c('#a89e90'), RM.tile);
    pb.box(K.x0, K.x1, Y, H - 2.1, K.z1 - 0.05, K.z1, _c('#e8e4dc'), RM.tile);
    pb.box(K.x0, K.x1, H - 2.15, H - 2.1, K.z0, K.z1, _c('#ecebe6'), RM.conc, true);
    pb.box(w0 - 0.2, w1 + 0.2, Y, wy0 - 0.02, kz, kz + 0.55, steel, RM.metal);
    pb.box(K.x0 + 0.3, K.x0 + 4.2, Y, Y + 0.92, K.z1 - 0.75, K.z1 - 0.05, steel, RM.metal);
    pb.box(K.x0 + 4.6, K.x0 + 6.4, Y, Y + 0.95, K.z1 - 0.8, K.z1 - 0.05, _c('#8a8e92'), RM.metal);
    pb.box(K.x0 + 4.6, K.x0 + 6.4, Y + 1.9, Y + 2.4, K.z1 - 0.9, K.z1 - 0.05, steel, RM.metal);
    gl.box(K.x0 + 0.8, K.x0 + 3.6, Y + 1.32, Y + 1.36, K.z1 - 0.7, K.z1 - 0.3, _c('#ffb060'), [0, 0]);
    gl.box(K.x0 + 1, K.x1 - 1, H - 2.17, H - 2.15, kz + 1.2, kz + 1.8, _c('#fff8ec'), [0, 0]);
    pb.box(w1 + 0.4, w1 + 0.75, Y + 0.95, Y + 1.25, kz + 0.1, kz + 0.4, dark, [0.4, 0.3]);
    // (a teal stripe round the kitchen, the soda fountain, bags waiting on the pass, the screens with the orders)
    pb.box(K.x0, K.x1, Y + 1.1, Y + 1.32, K.z1 - 0.07, K.z1 - 0.05, teal, [0.45, 0.1]);
    pb.box(w0 - 1.25, w0 - 0.35, wy0 - 0.02, wy0 + 0.68, kz + 0.05, kz + 0.6, _c('#3a3d42'), RM.metal);
    for (let k = 0; k < 4; k++) gl.box(w0 - 1.15 + k * 0.2, w0 - 1.03 + k * 0.2, wy0 + 0.4, wy0 + 0.5, kz + 0.6, kz + 0.61, _c(['#e8282a', '#f2c230', '#2a8ae8', '#f2efe6'][k]), [0, 0]);
    pb.box(w0 + 0.1, w0 + 0.36, wy0, wy0 + 0.3, kz + 0.12, kz + 0.3, _c('#b08a5a'), [0.92, 0]); pb.box(w0 + 0.45, w0 + 0.71, wy0, wy0 + 0.3, kz + 0.1, kz + 0.28, _c('#b08a5a'), [0.92, 0]);
    for (let k = 0; k < 3; k++) { pb.box(K.x0 + 1 + k * 1.3, K.x0 + 2.1 + k * 1.3, Y + 1.85, Y + 2.45, K.z1 - 0.12, K.z1 - 0.06, dark, [0.4, 0.3]); gl.box(K.x0 + 1.06 + k * 1.3, K.x0 + 2.04 + k * 1.3, Y + 1.9, Y + 2.4, K.z1 - 0.125, K.z1 - 0.12, _c(['#f2d23a', '#f28a22', '#3ab8a8'][k]), [0, 0]); }
    // ---- the menu board under its hood, on two posts; the speaker post with its little sign ----
    const bd = D.board, bw = 2.3;
    for (const sx of [-1, 1]) pb.box(bd.x + sx * 1.05 - 0.07, bd.x + sx * 1.05 + 0.07, Y, Y + 2.6, bd.z - 0.07, bd.z + 0.07, dark, RM.metal);
    pb.box(bd.x - bw / 2 - 0.08, bd.x + bw / 2 + 0.08, Y + 0.7, Y + 2.45, bd.z - 0.02, bd.z + 0.14, dark, [0.45, 0.4]);
    pb.box(bd.x - bw / 2 - 0.15, bd.x + bw / 2 + 0.15, Y + 2.45, Y + 2.62, bd.z - 0.55, bd.z + 0.16, teal, [0.45, 0.1]);
    const sp = D.speaker;
    pb.box(sp.x - 0.18, sp.x + 0.18, Y, Y + 1.3, sp.z - 0.14, sp.z + 0.14, teal, [0.45, 0.1]);
    pb.box(sp.x - 0.2, sp.x + 0.2, Y + 1.3, Y + 1.42, sp.z - 0.16, sp.z + 0.16, orange, [0.45, 0.1]);
    pb.box(sp.x - 0.12, sp.x + 0.12, Y + 0.95, Y + 1.2, sp.z - 0.15, sp.z - 0.14, dark, [0.6, 0.2]);
    // ---- the tall sign's pole and the box it's in ----
    const sg = D.sign;
    pb.cyl(sg.x, sg.z, 0.32, 0.26, Y, Y + 9.2, _c('#9aa0a6'), RM.metal, 12);
    // ---- the lane's paint: its edge lines, arrows and DRIVE THRU; the stalls' wheel stops ----
    for (const zz of [zl - hw + 0.1, zl + hw - 0.1]) pb.box(D.x0 - 0.1, D.x1 + 0.1, Y + 0.004, Y + 0.012, zz - 0.06, zz + 0.06, _c('#e8e4d6'), [0.7, 0]);
    for (const st of D.stalls) { const zs = st.h === 0 ? st.z + 2.05 : st.z - 2.05; pb.box(st.x - 0.8, st.x + 0.8, Y, Y + 0.12, zs - 0.12, zs + 0.12, _c('#d2c9b4'), RM.conc); }
    add(pb, this.solid, true);
    add(gl, this.glowMat, false);
    // the lane's words and arrows (westbound: read by someone driving in from the east)
    const decal = (tex, x, z, w, d, rot) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, Y + 0.013, z); m.renderOrder = 1; scene.add(m); };
    const words = this.paintTex('DRIVE THRU'), arrow = this.arrowTex();
    decal(words, D.x1 - 6.5, zl, 2.8, 5.2, Math.PI / 2);
    for (const ax of [D.x1 - 11, D.board.x - 7, D.win.x - 7, D.x0 + 4]) decal(arrow, ax, zl, 1.6, 3.2, Math.PI / 2);
    // ---- the signs: over the front, along the lane side, over the window, the board itself, the tall one ----
    const lit = (tex, w, h, x, y, z, ry, k = 0.25) => { const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: k }); this.signMats.push(mat); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
    const nameTex = this.nameTex(Br);
    lit(nameTex, 9.5, 1.05, (x0 + x1) / 2 - 1.5, H - 0.38, z1 + 0.05, 0);
    lit(nameTex, 9.5, 1.05, (x0 + x1) / 2 + 1, H - 0.38, z0 - 0.05, Math.PI);
    lit(this.pickupTex(Br), 1.9, 0.45, wx, wy1 + 1.05, z0 - 0.08, Math.PI);
    const cometTex = this.cometTex(Br);
    lit(cometTex, 2.2, 2.2, fx + 0.21, H + 2.2, z1 + 0.9, Math.PI / 2, 0.35); lit(cometTex, 2.2, 2.2, fx - 0.21, H + 2.2, z1 + 0.9, -Math.PI / 2, 0.35);
    this.boardMat = lit(this.menuTex(Br), bw, 1.68, bd.x, Y + 1.58, bd.z - 0.03, Math.PI, 0.5).material;
    const tall = this.tallTex(Br);
    lit(tall, 4.6, 3.4, sg.x, Y + 10.6, sg.z + 0.33, 0, 0.35); lit(tall, 4.6, 3.4, sg.x, Y + 10.6, sg.z - 0.33, Math.PI, 0.35);
    { const tb = new PBRBuilder(); tb.box(sg.x - 2.42, sg.x + 2.42, Y + 8.82, Y + 12.38, sg.z - 0.3, sg.z + 0.3, teal, [0.45, 0.1]); add(tb, this.solid, true); }
    // the glass in the pickup window (the worker's behind it)
    const gm = new THREE.MeshStandardMaterial({ color: 0x9ab0b8, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.2, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(w1 - w0, wy1 - wy0), gm); gp.position.set(wx, (wy0 + wy1) / 2, z0 + 0.12); scene.add(gp);
    // the painted dining room, until the room is built
    const fTex = this.frontTex(Br);
    const fMat = new THREE.MeshStandardMaterial({ map: fTex, color: 0x7b8388, roughness: 0.06, metalness: 0.4, emissive: 0xffffff, emissiveMap: fTex, emissiveIntensity: 0.1, envMapIntensity: 1.7 });
    const fw = u1 - u0, fh = IN_WIN1 - Y;
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), fMat);
    fm.position.set(x0 + (u0 + u1) / 2, Y + fh / 2, z1 - 0.12); scene.add(fm);
    this.list.push({ D, standIn: fm, frontMat: fMat });
    // the light from the front and the window on the ground at night
    LampMap.fronts.push([x0 + 0.5, z1, x1 - 0.5, z1, 0, 1, 2]);
    LampMap.fronts.push([w0, z0, w1, z0, 0, -1, 1]);
  },
  // ---------- the textures ----------
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; },
  tex(c) { const t = GpuOnly.texture(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; },
  // the comet: a five-pointed star with three streaks behind it
  comet(g, B, x, y, r) {
    g.save(); g.translate(x, y);
    g.strokeStyle = B.c; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { g.lineWidth = r * (0.22 - k * 0.05); g.beginPath(); g.moveTo(-r * 0.3, r * (0.05 + k * 0.28) - r * 0.2); g.lineTo(-r * (1.6 - k * 0.25), r * (0.5 + k * 0.32)); g.stroke(); }
    g.fillStyle = B.c; g.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.42 : r; g.lineTo(Math.cos(a) * rr + r * 0.25, Math.sin(a) * rr - r * 0.25); }
    g.closePath(); g.fill();
    g.restore();
  },
  nameTex(B) {
    const [c, g] = this.canvas(1024, 112);
    g.fillStyle = B.a; g.fillRect(0, 0, 1024, 112);
    this.comet(g, B, 74, 64, 36);
    g.fillStyle = B.b; g.font = 'italic 800 74px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(B.name, 150, 60, 840);
    return this.tex(c);
  },
  pickupTex(B) {
    const [c, g] = this.canvas(512, 120);
    g.fillStyle = B.c; g.fillRect(0, 0, 512, 120);
    g.fillStyle = '#ffffff'; g.font = '800 64px "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PICK UP HERE', 256, 62, 480);
    return this.tex(c);
  },
  cometTex(B) {
    const [c, g] = this.canvas(256, 256);
    g.fillStyle = B.d; g.beginPath(); g.arc(128, 128, 122, 0, Math.PI * 2); g.fill();
    g.strokeStyle = B.c; g.lineWidth = 8; g.stroke();
    this.comet(g, B, 150, 118, 64);
    return this.tex(c);
  },
  tallTex(B) {
    const [c, g] = this.canvas(512, 380);
    g.fillStyle = B.a; g.fillRect(0, 0, 512, 380);
    g.fillStyle = B.b; g.fillRect(14, 14, 484, 352);
    g.fillStyle = B.a; g.fillRect(24, 24, 464, 332);
    this.comet(g, B, 330, 120, 86);
    g.fillStyle = B.b; g.font = 'italic 800 104px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('COMET', 220, 128, 300);
    g.font = '800 64px "Oswald", Impact, sans-serif'; g.fillText('BURGER', 256, 228, 420);
    g.fillStyle = B.c; g.fillRect(24, 278, 464, 78);
    g.fillStyle = '#ffffff'; g.font = '700 38px "Oswald", Arial, sans-serif'; g.fillText('DRIVE-THRU · 6 AM – 1 AM', 256, 318, 440);
    return this.tex(c);
  },
  // the menu board: the combos with their pictures down the left, burgers, sides, shakes and drinks
  menuTex(B) {
    const [c, g] = this.canvas(512, 374);
    g.fillStyle = '#16191c'; g.fillRect(0, 0, 512, 374);
    g.fillStyle = B.a; g.fillRect(0, 0, 512, 44);
    this.comet(g, B, 30, 24, 16);
    g.fillStyle = '#ffffff'; g.font = 'italic 800 32px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('COMET BURGER  ·  MENU', 62, 23, 440);
    g.font = '700 21px "Oswald", Arial, sans-serif';
    let y = 66;
    for (const it of DRIVE_MENU) {
      if (it.head) { g.fillStyle = B.c; g.fillText(it.head, 18, y); y += 26; continue; }
      g.fillStyle = '#f2efe6'; g.textAlign = 'left'; g.fillText(it.name, 30, y, 360);
      g.textAlign = 'right'; g.fillText('$' + it.price.toFixed(2), 494, y); g.textAlign = 'left';
      y += 24;
    }
    return this.tex(c);
  },
  // DRIVE THRU, painted on the asphalt (white, read from the driver's seat)
  paintTex(text) {
    const [c, g] = this.canvas(256, 480);
    g.fillStyle = 'rgba(240,238,230,0.88)'; g.font = '800 120px "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    // (read from the bottom up, the first word nearest the driver)
    const [a, b] = text.split(' ');
    g.save(); g.translate(128, 120); g.scale(1, 1.6); g.fillText(b, 0, 0, 240); g.restore();
    g.save(); g.translate(128, 340); g.scale(1, 1.6); g.fillText(a, 0, 0, 240); g.restore();
    return this.tex(c);
  },
  arrowTex() {
    const [c, g] = this.canvas(128, 256);
    g.fillStyle = 'rgba(240,238,230,0.88)';
    g.beginPath(); g.moveTo(64, 8); g.lineTo(120, 92); g.lineTo(84, 92); g.lineTo(84, 248); g.lineTo(44, 248); g.lineTo(44, 92); g.lineTo(8, 92); g.closePath(); g.fill();
    return this.tex(c);
  },
  // the dining room through the glass: the counter at the back under the menu screens, red booths, the floor
  frontTex(B) {
    const [c, g] = this.canvas(1024, 256);
    const R = mulberry32(6260);
    g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, 1024, 36);
    for (let x = 40; x < 1000; x += 110) { g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x, 30, 9, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#1a1c1e'; g.fillRect(260, 46, 500, 64);
    for (let k = 0; k < 4; k++) { g.fillStyle = ['#f28a22', '#f2d23a', '#c83a2a', '#16807e'][k]; g.fillRect(270 + k * 122, 54, 110, 48); }
    g.fillStyle = '#a83a2a'; g.fillRect(200, 140, 620, 70); g.fillStyle = '#e8e6e0'; g.fillRect(196, 134, 628, 9);
    for (let x = 0; x < 200; x += 100) { g.fillStyle = '#a83a2a'; g.fillRect(x + 12, 150, 76, 70); g.fillStyle = '#e8e6e0'; g.fillRect(x + 30, 160, 40, 8); }
    for (let x = 840; x < 1024; x += 92) { g.fillStyle = '#a83a2a'; g.fillRect(x, 150, 76, 70); }
    g.fillStyle = '#d8d2c6'; g.fillRect(0, 222, 1024, 34);
    for (let x = 0; x < 1024; x += 32) for (let y = 222; y < 256; y += 16) if (((x / 32) + (y / 16)) % 2 < 1) { g.fillStyle = '#c8c0b2'; g.fillRect(x, y, 32, 16); }
    g.fillStyle = '#1e2024'; for (let x = 0; x <= 1024; x += 146) g.fillRect(x, 0, 6, 256);
    g.fillStyle = B.c; g.fillRect(40, 64, 140, 50); g.fillStyle = '#ffffff'; g.font = '800 26px Oswald, Arial'; g.textAlign = 'center'; g.fillText('NEW!', 110, 86); g.font = '700 16px Oswald, Arial'; g.fillText('DOUBLE COMET', 110, 106);
    void R;
    return this.tex(c);
  },
  // signs lit at night; the painted front gives way to the room when Interiors builds it
  update() {
    if (!this.list.length) return;
    const n = Time.night || 0, k = 0.2 + 0.8 * n;
    for (const m of this.signMats) m.emissiveIntensity = m === this.boardMat ? 0.45 + 0.55 * n : k;
    this.glowMat.color.setScalar(0.9 + 0.9 * n);
    for (const L of this.list) {
      const built = L.D.shop && Interiors.built.has(L.D.shop.id);
      L.standIn.visible = !built;
      L.frontMat.emissiveIntensity = 0.1 + 0.62 * n;
    }
  },
};
// what's on the board: the combos (with fries and a drink), the burgers and sandwiches, the sides, the shakes and
// drinks. heal: what a meal of it does for you (a combo's a meal; a coffee's a lift)
const DRIVE_MENU = [
  { head: 'COMBOS · WITH FRIES AND A DRINK' },
  { id: 'c1', name: '#1 Comet Burger combo', price: 11.49, heal: 45, meal: 'burger' },
  { id: 'c2', name: '#2 Double Comet combo', price: 13.99, heal: 55, meal: 'burger' },
  { id: 'c3', name: '#3 Crispy Chicken combo', price: 11.99, heal: 45, meal: 'burger' },
  { head: 'ON THEIR OWN' },
  { id: 'b1', name: 'Cheeseburger', price: 5.29, heal: 25, meal: 'burger' },
  { id: 's1', name: 'Fries', price: 3.49, heal: 12, meal: 'fries' },
  { id: 'm1', name: 'Chocolate shake', price: 5.49, heal: 12, meal: 'shake' },
  { id: 'd1', name: 'Iced coffee', price: 3.29, heal: 6, meal: 'coffee' },
];
