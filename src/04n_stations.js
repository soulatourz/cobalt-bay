// ============================================================
// The gas stations, drawn (02j_stations.js has where everything is): the canopy, white underneath with its lights
// and the brand's colours round the fascia; the pump islands with their dispensers, nozzles and hoses, bollards;
// the mini mart (stucco, a lit sign over a glass front: from close up its room is built by Interiors like any
// shop's, further off a painted front stands in); the price sign on its pole at the corner; the air machine, the
// ice chest, the stalls painted in front of the mart. At night the canopy floods the forecourt with light.
// ============================================================
// the car wash's gantry, in its own frame (x along the bay, toward the entrance; z across it): the legs' z, the
// side brushes (x, radius, height, axis when pulled back), the top brush (x, radius, length, height when up), the
// spray arches' x and their pipes' z, the dryer's x; how far the frame reaches toward the exit and the entrance
const WASH_G = { leg: 2.43, sx: -0.5, sr: 0.55, sh: 2.25, sOut: 1.72, tx: 0.5, tr: 0.42, tl: 3.1, tUp: 3.1, arches: [-1.15, 1.3], pipe: 2.15, dry: 1.08, back: 1.25, front: 1.45 };
const StationsGfx = {
  list: [],
  init() {
    if (!City.stations.length) return;
    this.solid = pbrMaterial({ key: 'gas', lampLit: true });
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff });
    this.signMats = [];
    this.iceTex = this.iceTexture();
    for (const st of City.stations) this.build(st);
  },
  build(st) {
    const B = FUEL_BRANDS[st.brand], S = STN, Y = CURB;
    const pb = new PBRBuilder(), gl = new PBRBuilder();
    const brandA = _c(B.a), white = _c('#f1f0ec'), conc = _c('#b9b5ab'), yellow = _c('#e6b62c'), steel = _c('#a8adb2');
    const c = st.canopy;
    // ---- the canopy: a white slab on four columns, lit panels over the lanes ----
    pb.box(c.x0, c.x1, c.y0, c.y1, c.z0, c.z1, white, [0.55, 0.05], true);
    for (const L of st.lanes) for (let x = c.x0 + 2.2; x < c.x1 - 1.5; x += 3.9) gl.box(x - 0.6, x + 0.6, c.y0 - 0.025, c.y0 - 0.004, L - 0.6, L + 0.6, _c('#fffcf2'), [0, 0]);
    for (const isl of st.islands) for (const dx of [-S.colOff, S.colOff]) {
      const x = st.cx + dx, z = isl.z;
      pb.box(x - 0.25, x + 0.25, Y + 0.2, Y + 1.5, z - 0.25, z + 0.25, brandA, [0.4, 0.25]);
      pb.box(x - 0.22, x + 0.22, Y + 1.5, c.y0, z - 0.22, z + 0.22, white, [0.5, 0.15]);
    }
    // ---- the islands: a raised curb, yellow at the ends, steel-capped bollards ----
    for (const isl of st.islands) {
      const hw = S.islandW / 2;
      pb.box(isl.x0 + 0.5, isl.x1 - 0.5, Y, Y + 0.2, isl.z - hw, isl.z + hw, conc, RM.conc);
      pb.box(isl.x0, isl.x0 + 0.5, Y, Y + 0.2, isl.z - hw, isl.z + hw, yellow, [0.6, 0]);
      pb.box(isl.x1 - 0.5, isl.x1, Y, Y + 0.2, isl.z - hw, isl.z + hw, yellow, [0.6, 0]);
      for (const sd of [-1, 1]) {
        const bx = st.cx + sd * (S.islandHalf - 0.45);
        pb.cyl(bx, isl.z, 0.13, 0.13, Y + 0.2, Y + 1.05, yellow, [0.5, 0.1], 10);
        pb.cyl(bx, isl.z, 0.135, 0.12, Y + 1.05, Y + 1.12, steel, RM.metal, 10);
      }
      // a bin and a squeegee bucket by each pump pair
      const bx = st.cx, bz = isl.z;
      pb.cyl(bx - 0.25, bz, 0.24, 0.22, Y + 0.2, Y + 1.0, _c('#2a2d31'), [0.5, 0.2], 10);
      pb.cyl(bx + 0.35, bz, 0.16, 0.14, Y + 0.2, Y + 0.62, _c('#2f6fb0'), [0.4, 0], 8);
    }
    for (const p of st.pumps) this.pump(pb, gl, p, B);
    // ---- the stalls in front of the mart: painted lines and wheel stops ----
    for (let k = 0; k <= st.stalls.length; k++) {
      const x = st.mart.x1 - 3.75 - k * 2.9;
      pb.box(x - 0.06, x + 0.06, Y + 0.003, Y + 0.011, st.mart.zf + 0.9, st.mart.zf + 5.9, _c('#e6e4dc'), [0.7, 0]);
    }
    for (const s of st.stalls) pb.box(s.x - 0.8, s.x + 0.8, Y, Y + 0.12, st.mart.zf + 1.05, st.mart.zf + 1.3, _c('#d2c9b4'), RM.conc);
    // ---- the palms' planters ----
    for (const [px, pz] of st.palms || []) { pb.box(px - 0.75, px + 0.75, Y, Y + 0.45, pz - 0.75, pz + 0.75, _c('#bdb6a8'), RM.conc); pb.box(px - 0.62, px + 0.62, Y + 0.45, Y + 0.47, pz - 0.62, pz + 0.62, _c('#4a3a2a'), [0.95, 0]); }
    // ---- the air and water machine ----
    {
      const a = st.air;
      pb.box(a.x - 0.35, a.x + 0.35, Y, Y + 1.4, a.z - 0.28, a.z + 0.28, _c('#c8302a'), [0.45, 0.2]);
      pb.box(a.x - 0.3, a.x + 0.3, Y + 0.95, Y + 1.3, a.z + 0.28, a.z + 0.3, _c('#f2f2ee'), [0.4, 0]);
      pb.cyl(a.x, a.z + 0.42, 0.16, 0.16, Y + 0.6, Y + 0.68, _c('#151515'), [0.6, 0], 10);
    }
    // ---- the ice chest by the mart ----
    {
      const I = st.ice;
      pb.box(I.x0, I.x1, Y, Y + 1.15, I.z0, I.z1, _c('#f4f6f8'), [0.35, 0.05]);
      pb.box(I.x0 - 0.01, I.x1 + 0.01, Y + 0.08, Y + 0.16, I.z0 - 0.01, I.z1 + 0.01, _c('#2a5aa8'), [0.4, 0]);
      const im = new THREE.Mesh(new THREE.PlaneGeometry(I.x1 - I.x0 - 0.3, 0.55), new THREE.MeshStandardMaterial({ map: this.iceTex, roughness: 0.4 }));
      im.position.set((I.x0 + I.x1) / 2, Y + 0.72, I.z1 + 0.012); scene.add(im);
    }
    // ---- the price sign: two legs and a box up top, angled at the corner ----
    this.priceSign(st, B, pb);
    if (st.wash) this.wash(st, B, pb, gl);
    const add = (b, mat, shadow) => { const m = new THREE.Mesh(b.build(), mat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
    add(pb, this.solid, true);
    add(gl, this.glowMat, false);
    this.fascia(st, B);
    this.mart(st, B);
    // the canopy's and the mart's light on the ground at night
    LampMap.fronts.push([st.mart.x0 + 0.5, st.mart.zf, st.mart.x1 - 0.5, st.mart.zf, 0, 1, 2]);
  },
  // a dispenser: a plinth, the body in the brand's dark colour, a white panel with the screen and card reader on
  // each face, a header in the brand's colour, three nozzles in their holsters on each side with their hoses
  pump(pb, gl, p, B) {
    const Y = CURB + 0.2, x = p.x, z = p.z, a = _c(B.a), d = _c(B.d), w = _c('#eceae4'), blk = _c('#141517');
    pb.box(x - 0.56, x + 0.56, Y, Y + 0.12, z - 0.36, z + 0.36, _c('#5a5e64'), RM.metal);
    pb.box(x - 0.5, x + 0.5, Y + 0.12, Y + 1.2, z - 0.3, z + 0.3, d, [0.45, 0.35]);
    pb.box(x - 0.48, x + 0.48, Y + 1.2, Y + 1.62, z - 0.28, z + 0.28, w, [0.4, 0.1]);
    pb.box(x - 0.52, x + 0.52, Y + 1.62, Y + 1.86, z - 0.31, z + 0.31, a, [0.4, 0.2]);
    for (const sd of [-1, 1]) {
      const zf = z + sd * 0.28;
      const zr = (o0, o1) => [Math.min(zf + sd * o0, zf + sd * o1), Math.max(zf + sd * o0, zf + sd * o1)];
      // the screen (lit), the card reader and keypad
      { const [z0, z1] = zr(0.002, 0.008); gl.box(x - 0.3, x + 0.02, Y + 1.32, Y + 1.52, z0, z1, _c('#8fdcff'), [0, 0]); }
      { const [z0, z1] = zr(0, 0.05); pb.box(x + 0.1, x + 0.34, Y + 1.26, Y + 1.54, z0, z1, _c('#2a2c30'), [0.4, 0.4]); }
      { const [z0, z1] = zr(0.05, 0.056); gl.box(x + 0.14, x + 0.3, Y + 1.44, Y + 1.5, z0, z1, _c('#7cf08a'), [0, 0]); }
      // grade buttons
      for (let k = 0; k < 3; k++) { const [z0, z1] = zr(0.02, 0.035); pb.box(x - 0.36 + k * 0.14, x - 0.26 + k * 0.14, Y + 1.04, Y + 1.12, z0, z1, [_c('#e8e2d0'), _c('#3a7ad8'), _c('#d8402a')][k], [0.4, 0]); }
      // three nozzles in their holsters, and a hose from the top of the body looping down to each
      for (let k = 0; k < 3; k++) {
        const nx = x - 0.3 + k * 0.3;
        { const [z0, z1] = zr(0.02, 0.12); pb.box(nx - 0.045, nx + 0.045, Y + 0.72, Y + 1.0, z0, z1, blk, [0.5, 0.15]); }
        { const [z0, z1] = zr(0.08, 0.2); pb.box(nx - 0.02, nx + 0.02, Y + 0.66, Y + 0.76, z0, z1, _c('#8a8e92'), RM.metal); }
        const top = [nx, Y + 1.66, zf + sd * 0.03], low = [nx + (k - 1) * 0.04, Y + 0.38, zf + sd * 0.32], end = [nx, Y + 0.98, zf + sd * 0.1];
        tubeSeg(pb, top, [nx, Y + 1.2, zf + sd * 0.26], 0.022, blk);
        tubeSeg(pb, [nx, Y + 1.2, zf + sd * 0.26], low, 0.022, blk);
        tubeSeg(pb, low, end, 0.022, blk);
      }
    }
  },
  // the canopy's fascia: the brand's band all the way round, lit from inside at night
  fascia(st, B) {
    const c = st.canopy, tex = this.fasciaTexture(B);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.15 });
    this.signMats.push(mat);
    const g = new GeoBuilder(), Wc = 25.6 * (c.y1 - c.y0), o = 0.012, white = _c('#ffffff');
    const side = (ax, az, bx, bz, nx, nz) => {
      const L = Math.hypot(bx - ax, bz - az), u0 = 0.5 - L / Wc / 2, u1 = 0.5 + L / Wc / 2;
      const A = [ax + nx * o, c.y0, az + nz * o], Bp = [bx + nx * o, c.y0, bz + nz * o], C = [bx + nx * o, c.y1, bz + nz * o], D = [ax + nx * o, c.y1, az + nz * o];
      g.quad(A, Bp, C, D, white, [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
    };
    side(c.x0, c.z1, c.x1, c.z1, 0, 1); side(c.x1, c.z0, c.x0, c.z0, 0, -1);
    side(c.x1, c.z1, c.x1, c.z0, 1, 0); side(c.x0, c.z0, c.x0, c.z1, -1, 0);
    const m = new THREE.Mesh(g.build(), mat); m.castShadow = false; m.receiveShadow = false; scene.add(m);
  },
  fasciaTexture(B) {
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 80;
    const g = cv.getContext('2d');
    g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 2048, 80);
    g.fillStyle = B.a; g.fillRect(0, 0, 2048, 22);
    g.fillStyle = B.c; g.fillRect(0, 22, 2048, 7);
    g.fillStyle = B.a; g.fillRect(0, 72, 2048, 8);
    // the name in the middle, with the emblem
    g.fillStyle = B.a; g.font = '800 46px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const name = B.name.toUpperCase();
    g.fillText(name, 1024 + 26, 50);
    const tw = g.measureText(name).width;
    brandEmblem(g, B, 1024 - tw / 2 - 18, 50, 19);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.wrapS = THREE.ClampToEdgeWrapping;
    return t;
  },
  // the price sign: the brand up top, the four grades in red figures under it
  priceSign(st, B, pb) {
    const s = st.sign, Y = CURB, steel = _c('#3a3d42'), h = Math.atan2(1, 1);   // facing out to the south-east corner
    const fx = Math.sin(h), fz = Math.cos(h), rx = fz, rz = -fx;
    for (const sd of [-1, 1]) pb.obox(s.x + rx * sd * 0.7, s.z + rz * sd * 0.7, 0.22, 0.22, Y, Y + 5.2, h, steel, RM.metal);
    pb.obox(s.x, s.z, 2.3, 0.36, Y + 4.8, Y + 8.2, h, _c('#26282c'), [0.5, 0.3]);
    const tex = this.priceTexture(st, B);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.2 });
    this.signMats.push(mat);
    for (const sd of [1, -1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.2), mat);
      m.position.set(s.x + fx * sd * 0.19, Y + 6.55, s.z + fz * sd * 0.19);
      m.rotation.y = sd > 0 ? h : h + Math.PI;
      scene.add(m);
    }
  },
  priceTexture(st, B) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 780;
    const g = cv.getContext('2d');
    g.fillStyle = '#121316'; g.fillRect(0, 0, 512, 780);
    // the brand panel
    g.fillStyle = B.a; g.fillRect(10, 10, 492, 250);
    g.fillStyle = B.c; g.fillRect(10, 236, 492, 12);
    brandEmblem(g, Object.assign({}, B, { a: B.b }), 256, 92, 56);
    g.fillStyle = B.b; g.font = '800 72px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(B.name.toUpperCase(), 256, 196);
    // the grades
    const P = FUEL_PRICE[st.brand], names = ['REGULAR', 'PLUS', 'PREMIUM', 'DIESEL'];
    for (let k = 0; k < 4; k++) {
      const y = 290 + k * 120;
      g.fillStyle = '#1d1f23'; g.fillRect(14, y, 484, 104);
      g.fillStyle = k === 3 ? '#e8b23a' : '#f2f2ee'; g.font = '700 30px "Oswald", Arial, sans-serif'; g.textAlign = 'left'; g.fillText(names[k], 30, y + 52);
      g.fillStyle = '#ff3a24'; g.font = '700 70px "Courier New", monospace'; g.textAlign = 'right';
      g.shadowColor = '#ff3a24'; g.shadowBlur = 8;
      g.fillText(P[k].toFixed(2), 450, y + 56);
      g.font = '700 30px "Courier New", monospace'; g.fillText('9', 480, y + 36);
      g.shadowBlur = 0;
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  iceTexture() {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
    const g = cv.getContext('2d');
    g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 256, 96);
    g.fillStyle = '#2a5aa8'; g.font = '800 64px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ICE', 128, 50);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
  // the mini mart's outside: stucco walls and roof, a stripe in the brand's colour, the overhang over the walk with
  // its downlights, the sign; and the painted front that stands in for the room until Interiors builds it
  mart(st, B) {
    const m = st.mart, s = st.shop, Y = CURB, H = m.h, zf = m.zf, x0 = m.x0, x1 = m.x1, zb = m.z0;
    const pb = new PBRBuilder(), gl = new PBRBuilder();
    const stucco = _c('#ece5d8'), brandA = _c(B.a), dark = _c('#4a4844');
    pb.quadOut([x0, 0, zb], [x1, 0, zb], [x1, H, zb], [x0, H, zb], stucco, RM.stucco, [0, 0, -1]);
    pb.quadOut([x0, 0, zb], [x0, 0, zf], [x0, H, zf], [x0, H, zb], stucco, RM.stucco, [-1, 0, 0]);
    pb.quadOut([x1, 0, zb], [x1, 0, zf], [x1, H, zf], [x1, H, zb], stucco, RM.stucco, [1, 0, 0]);
    pb.quadOut([x0, H, zb], [x1, H, zb], [x1, H, zf], [x0, H, zf], _c('#8a8680'), RM.conc, [0, 1, 0]);
    // a parapet with the brand's stripe round the top, a dark base course
    for (const [ax, az, bx, bz, nx, nz] of [[x0, zb, x1, zb, 0, -1], [x0, zb, x0, zf, -1, 0], [x1, zb, x1, zf, 1, 0], [x0, zf, x1, zf, 0, 1]]) {
      const o = 0.03, A = (y, u) => [ax + (bx - ax) * u + nx * o, y, az + (bz - az) * u + nz * o];
      pb.quadOut(A(H - 0.55, 0), A(H - 0.55, 1), A(H - 0.3, 1), A(H - 0.3, 0), brandA, [0.5, 0.1], [nx, 0, nz]);
      if (nz !== 1) pb.quadOut(A(0, 0), A(0, 1), A(Y + 0.45, 1), A(Y + 0.45, 0), dark, RM.conc, [nx, 0, nz]);
    }
    pb.box(x0 - 0.05, x1 + 0.05, H, H + 0.35, zb - 0.05, zb + 0.25, stucco, RM.stucco);
    pb.box(x0 - 0.05, x0 + 0.25, H, H + 0.35, zb, zf, stucco, RM.stucco);
    pb.box(x1 - 0.25, x1 + 0.05, H, H + 0.35, zb, zf, stucco, RM.stucco);
    pb.box(x0 - 0.05, x1 + 0.05, H, H + 0.35, zf - 0.25, zf + 0.05, stucco, RM.stucco);
    // rooftop units
    pb.box(x0 + 2, x0 + 3.6, H, H + 1.1, zb + 2, zb + 3.4, _c('#9aa0a6'), RM.metal);
    pb.box(x1 - 4.2, x1 - 2.6, H, H + 0.9, zb + 2.5, zb + 3.7, _c('#9aa0a6'), RM.metal);
    // the front: piers at the ends and the band over the glass (the room's own frame fills the opening)
    const u0 = s.ru0, u1 = s.ru1, F = [0, 0, 1];
    pb.quadOut([x0, 0, zf], [x0 + u0, 0, zf], [x0 + u0, H, zf], [x0, H, zf], stucco, RM.stucco, F);
    pb.quadOut([x0 + u1, 0, zf], [x1, 0, zf], [x1, H, zf], [x0 + u1, H, zf], stucco, RM.stucco, F);
    pb.quadOut([x0 + u0, IN_WIN1, zf], [x0 + u1, IN_WIN1, zf], [x0 + u1, H, zf], [x0 + u0, H, zf], stucco, RM.stucco, F);
    // the overhang over the walk, with downlights
    const oz = zf + 1.9;
    pb.box(x0 - 0.3, x1 + 0.3, Y + 3.32, Y + 3.52, zf, oz, _c('#f4f2ee'), [0.5, 0.05], true);
    pb.box(x0 - 0.3, x1 + 0.3, Y + 3.32, Y + 3.52, oz - 0.06, oz + 0.02, brandA, [0.45, 0.15]);
    for (let x = x0 + 1.2; x < x1 - 0.8; x += 2.2) gl.cyl(x, zf + 1.0, 0.13, 0.13, Y + 3.3, Y + 3.32, _c('#fff6e4'), [0, 0], 10);
    // a paler concrete walk along the front, a trash can by the door
    pb.box(x0, x1, Y, Y + 0.008, zf, zf + 1.9, _c('#cfcac0'), RM.conc);
    pb.cyl(x1 - 3.0, zf + 1.35, 0.26, 0.24, Y + 0.12, Y + 1.0, _c('#2a2d31'), [0.5, 0.2], 10);
    const add = (b, mat, shadow) => { const mm = new THREE.Mesh(b.build(), mat); mm.castShadow = shadow; mm.receiveShadow = true; mm.matrixAutoUpdate = false; mm.updateMatrix(); scene.add(mm); return mm; };
    add(pb, this.solid, true);
    add(gl, this.glowMat, false);
    // the sign on the band
    const sTex = this.martSignTexture(B);
    const sMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.4, emissive: 0xffffff, emissiveMap: sTex, emissiveIntensity: 0.25 });
    this.signMats.push(sMat);
    const sw = Math.min(10, x1 - x0 - 1.6);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw / 10), sMat);
    sm.position.set((x0 + x1) / 2, Y + 4.05, zf + 0.04); scene.add(sm);
    // the painted front, until the room is built
    const fTex = this.martFrontTexture(B);
    const fMat = new THREE.MeshStandardMaterial({ map: fTex, color: 0x7b8388, roughness: 0.06, metalness: 0.4, emissive: 0xffffff, emissiveMap: fTex, emissiveIntensity: 0.1, envMapIntensity: 1.7 });
    const fw = u1 - u0, fh = IN_WIN1 - Y;
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), fMat);
    fm.position.set(x0 + (u0 + u1) / 2, Y + fh / 2, zf - 0.12); scene.add(fm);
    this.list.push({ st, standIn: fm, frontMat: fMat });
  },
  martSignTexture(B) {
    const cv = document.createElement('canvas'); cv.width = 1152; cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = B.a; g.fillRect(0, 0, 1152, 128);
    g.fillStyle = B.c; g.fillRect(0, 112, 1152, 16);
    brandEmblem(g, Object.assign({}, B, { a: B.b }), 90, 60, 38);
    g.fillStyle = B.b; g.font = '800 82px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(B.name.toUpperCase() + ' MART', 160, 62, 960);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  // a convenience store seen through its glass: bright ceiling, a fridge wall at the back, shelves of colour,
  // the counter by the door, posters in the windows, the door
  martFrontTexture(B) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
    const g = cv.getContext('2d'), R = mulberry32(5150);
    g.fillStyle = '#e8e8e2'; g.fillRect(0, 0, 1024, 256);
    // the ceiling's light panels, the back wall with its fridges
    g.fillStyle = '#f8f8f2'; g.fillRect(0, 0, 1024, 40);
    for (let x = 30; x < 1000; x += 120) { g.fillStyle = '#ffffff'; g.fillRect(x, 8, 70, 16); }
    g.fillStyle = '#cfd4d6'; g.fillRect(0, 40, 1024, 120);
    for (let x = 8; x < 1016; x += 64) {
      g.fillStyle = '#e8eef0'; g.fillRect(x, 46, 60, 110);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { g.fillStyle = ['#d82a2a', '#2a6ad8', '#f2d23a', '#2ab85a', '#f2efe6', '#e86a2a', '#1a1a1a'][Math.floor(R() * 7)]; g.fillRect(x + 4 + k * 9, 52 + r * 26, 7, 18); }
    }
    // shelves in front, lower down
    for (let x = 0; x < 1024; x += 150) {
      g.fillStyle = '#d8d8d4'; g.fillRect(x + 10, 150, 120, 80);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 14; k++) { g.fillStyle = ['#d83a2a', '#2a6ad8', '#f2d23a', '#2ab85a', '#f2efe6', '#e86a2a', '#7a3ad8', '#a8d8f2'][Math.floor(R() * 8)]; g.fillRect(x + 14 + k * 8, 156 + r * 24, 6, 16); }
    }
    // the floor
    g.fillStyle = '#b8b8b2'; g.fillRect(0, 232, 1024, 24);
    // the counter by the door (right), the door
    g.fillStyle = '#3a3c40'; g.fillRect(800, 168, 130, 64); g.fillStyle = '#d8d4cc'; g.fillRect(796, 164, 138, 8);
    g.fillStyle = 'rgba(30,32,36,0.85)'; g.fillRect(940, 0, 84, 256);
    g.fillStyle = 'rgba(200,220,230,0.35)'; g.fillRect(948, 10, 68, 236);
    // mullions
    g.fillStyle = '#1e2024'; for (let x = 0; x <= 940; x += 128) g.fillRect(x, 0, 6, 256);
    g.fillRect(0, 0, 1024, 5); g.fillRect(0, 26, 940, 4);
    // posters and the open sign
    g.fillStyle = B.c; g.fillRect(140, 70, 90, 56); g.fillStyle = '#ffffff'; g.font = '800 22px Oswald, Arial'; g.textAlign = 'center'; g.fillText('COLD', 185, 92); g.fillText('DRINKS', 185, 116);
    g.fillStyle = '#ffffff'; g.fillRect(520, 76, 100, 50); g.fillStyle = B.a; g.fillText('COFFEE', 570, 98); g.fillStyle = '#c82a2a'; g.fillText('$2', 570, 120);
    g.fillStyle = '#ff2a6a'; g.shadowColor = '#ff2a6a'; g.shadowBlur = 12; g.font = '700 30px Pacifico, cursive'; g.fillText('Open', 860, 120); g.shadowBlur = 0;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  // ---------- the car wash ----------
  // a block-built bay painted white with the brand's band round the roof, a sign box over the entrance, frosted
  // panels down the side that faces the forecourt, white panelling inside; a wet concrete floor with a drain down
  // the middle, the yellow wheel guide and the gantry's rails along the walls, lights in the ceiling. The pay
  // station on its island at the mouth with the menu board beside it; a signal at the entrance, a message board
  // inside at the far end. The gantry runs on its rails: legs, a beam with the motors under the brand's cover,
  // spray arches front and back, two side brushes and a top brush on their hangers, the dryer's mouth.
  wash(st, B, pb, gl) {
    const W = st.wash, Y = CURB, x0 = W.x0, x1 = W.x1, zc = W.z, hw = W.hw, wt = W.wall, zn = zc - hw, zs = zc + hw;
    const white = _c('#ecebe6'), frp = _c('#f3f4f1'), brandA = _c(B.a), steel = _c('#a2a7ac'), dark = _c('#2a2c30'), pipe = _c('#d6dadd');
    // ---- the building ----
    pb.box(x0, x1, Y, W.y1, zn - wt, zn, white, RM.stucco);
    pb.box(x0, x1, Y, W.y1, zs, zs + wt, white, RM.stucco);
    pb.box(x0 + 0.02, x1 - 0.02, Y + 0.3, W.y0, zn, zn + 0.015, frp, [0.32, 0]);
    pb.box(x0 + 0.02, x1 - 0.02, Y + 0.3, W.y0, zs - 0.015, zs, frp, [0.32, 0]);
    pb.box(x0, x1, Y, Y + 0.3, zn, zn + 0.03, _c('#8a8c8e'), RM.metal);
    pb.box(x0, x1, Y, Y + 0.3, zs - 0.03, zs, _c('#8a8c8e'), RM.metal);
    pb.box(x0 - 0.15, x1 + 0.15, W.y0, W.y1, zn - wt - 0.15, zs + wt + 0.15, white, [0.6, 0.05], true);
    for (const [a0, a1, b0, b1] of [[x0 - 0.17, x1 + 0.17, zn - wt - 0.17, zn - wt - 0.15], [x0 - 0.17, x1 + 0.17, zs + wt + 0.15, zs + wt + 0.17], [x0 - 0.17, x0 - 0.15, zn - wt - 0.17, zs + wt + 0.17], [x1 + 0.15, x1 + 0.17, zn - wt - 0.17, zs + wt + 0.17]])
      pb.box(a0, a1, W.y1 - 0.36, W.y1 - 0.05, b0, b1, brandA, [0.45, 0.1]);
    for (const [z0, z1] of [[zn - wt - 0.012, zn - wt], [zs + wt, zs + wt + 0.012]]) pb.box(x0, x1, Y, Y + 0.42, z0, z1, _c('#5a5854'), RM.conc);
    // the frosted panels down the forecourt side, inside and out
    pb.box(x0 + 1.2, x1 - 1.2, Y + 2.2, Y + 3.3, zn - wt - 0.025, zn - wt - 0.01, _c('#d4e2ea'), [0.25, 0]);
    pb.box(x0 + 1.2, x1 - 1.2, Y + 2.2, Y + 3.3, zn + 0.016, zn + 0.03, _c('#e4eef3'), [0.25, 0]);
    for (let x = x0 + 1.2; x <= x1 - 1.19; x += (x1 - x0 - 2.4) / 5) pb.box(x - 0.04, x + 0.04, Y + 2.18, Y + 3.32, zn - wt - 0.035, zn - wt - 0.005, _c('#7a7e82'), RM.metal);
    // ---- inside: the floor, the drain, the gantry's rails, the wheel guide, the lights ----
    pb.box(x0, x1, Y, Y + 0.012, zn, zs, _c('#666560'), [0.22, 0]);
    pb.box(x0 + 0.6, x1 - 0.6, Y + 0.012, Y + 0.016, zc - 0.16, zc + 0.16, _c('#1c1d1f'), RM.metal);
    for (let x = x0 + 0.7; x < x1 - 0.6; x += 0.12) pb.box(x, x + 0.03, Y + 0.016, Y + 0.02, zc - 0.15, zc + 0.15, _c('#3a3c40'), RM.metal);
    for (const z of [zn + 0.2, zs - 0.2]) pb.box(x0 + 0.05, x1 - 0.05, Y, Y + 0.09, z - 0.07, z + 0.07, steel, RM.metal);
    pb.box(x0 + 2.2, x1 - 1.6, Y + 0.012, Y + 0.13, zc + 1.24, zc + 1.32, _c('#e2b62a'), [0.5, 0.2]);
    for (const z of [zc - 1.55, zc + 1.55]) gl.box(x0 + 0.8, x1 - 0.8, W.y0 - 0.03, W.y0 - 0.005, z - 0.08, z + 0.08, _c('#f4f8ff'), [0, 0]);
    // ---- the pay station on its island, and the menu board ----
    const px = W.pay.x, pz = W.pay.z;
    pb.box(px - 1.4, px + 1.4, Y, Y + 0.2, pz - 0.4, pz + 0.4, _c('#bdb8ad'), RM.conc);
    pb.box(px - 1.7, px - 1.4, Y, Y + 0.2, pz - 0.4, pz + 0.4, _c('#e6b62c'), [0.6, 0]);
    pb.box(px + 1.4, px + 1.7, Y, Y + 0.2, pz - 0.4, pz + 0.4, _c('#e6b62c'), [0.6, 0]);
    pb.box(px - 0.26, px + 0.26, Y + 0.2, Y + 1.2, pz - 0.2, pz + 0.2, _c('#b8bcc0'), RM.metal);
    pb.box(px - 0.32, px + 0.32, Y + 1.2, Y + 1.86, pz - 0.26, pz + 0.24, _c('#cdd1d5'), RM.metal);
    pb.box(px - 0.34, px + 0.34, Y + 1.86, Y + 1.96, pz - 0.28, pz + 0.26, brandA, [0.45, 0.15]);
    gl.box(px - 0.2, px + 0.2, Y + 1.5, Y + 1.76, pz - 0.266, pz - 0.26, _c('#8fdcff'), [0, 0]);
    pb.box(px - 0.16, px + 0.16, Y + 1.27, Y + 1.43, pz - 0.29, pz - 0.26, dark, [0.5, 0.3]);
    gl.box(px + 0.2, px + 0.27, Y + 1.32, Y + 1.36, pz - 0.276, pz - 0.27, _c('#7cf08a'), [0, 0]);
    pb.cyl(px - 1.1, pz, 0.12, 0.12, Y + 0.2, Y + 1.05, _c('#e6b62c'), [0.5, 0.1], 10);
    for (const dz of [-0.36, 0.36]) pb.box(px + 0.95, px + 1.03, Y + 0.2, Y + 1.25, pz + dz - 0.04, pz + dz + 0.04, _c('#3a3d42'), RM.metal);
    pb.box(px + 0.94, px + 1.04, Y + 1.2, Y + 2.65, pz - 0.55, pz + 0.55, _c('#26282c'), [0.5, 0.3]);
    // ---- the signal at the entrance (on the driver's side) ----
    pb.box(x1 + 0.01, x1 + 0.2, Y + 1.55, Y + 2.45, zs + 0.03, zs + wt - 0.03, _c('#1a1b1d'), [0.5, 0.3]);
    // ---- the signs ----
    const sTex = this.washSignTexture(B, 'CAR WASH', B.name.toUpperCase() + '  ·  SOFT-TOUCH  ·  OPEN 24 HOURS', 1024, 200);
    const sMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.4, emissive: 0xffffff, emissiveMap: sTex, emissiveIntensity: 0.2 });
    this.signMats.push(sMat);
    pb.box(x1 - 0.42, x1 - 0.06, W.y1, W.y1 + 1.15, zn - 0.25, zs + 0.25, brandA, [0.45, 0.1]);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw + 0.46, 1.08), sMat); sm.position.set(x1 - 0.05, W.y1 + 0.575, zc); sm.rotation.y = Math.PI / 2; scene.add(sm);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 2.4, 0.5), new THREE.MeshStandardMaterial({ map: this.washSignTexture(B, 'CAR WASH', 'BASIC · DELUXE · ULTIMATE', 2048, 96, true), roughness: 0.45 }));
    side.position.set((x0 + x1) / 2, Y + 3.62, zn - wt - 0.02); side.rotation.y = Math.PI; scene.add(side);
    const exit = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw + 0.3, 0.3), new THREE.MeshStandardMaterial({ map: this.washSignTexture(B, 'EXIT', 'THANK YOU · DRIVE SAFE', 1024, 64, true), roughness: 0.45 }));
    exit.position.set(x0 - 0.18, W.y1 - 0.205, zc); exit.rotation.y = -Math.PI / 2; scene.add(exit);
    const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.36), new THREE.MeshStandardMaterial({ map: this.washMenuTexture(B), roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.15 }));
    menu.material.emissiveMap = menu.material.map; this.signMats.push(menu.material);
    menu.position.set(px + 1.045, Y + 1.93, pz); menu.rotation.y = Math.PI / 2; scene.add(menu);
    // the signal's lamps and the message board (set by the wash as it runs)
    const lamp = (y, col) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.095, 16), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x1 + 0.205, Y + y, zs + wt / 2); m.rotation.y = Math.PI / 2; scene.add(m); return m; };
    const lampR = lamp(2.2, 0x400808), lampG = lamp(1.8, 0x08ff40);
    const msgTex = this.washMsgTexture();
    const msg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: msgTex, color: 0xffffff }));
    msg.position.set(x0 + 0.35, W.y0 - 0.42, zc); msg.rotation.y = Math.PI / 2; scene.add(msg);
    // ---- the gantry: legs against the walls, the beam and its cover, the side brushes ahead of the beam and the top
    // brush behind it, a spray arch at each end, the dryer's mouth (its frame's own x runs along the bay) ----
    const G = new THREE.Group(), gb = new PBRBuilder(), L = WASH_G.leg;
    for (const s of [-1, 1]) {
      gb.box(-0.16, 0.16, 0.0, 3.62, s * L - 0.13, s * L + 0.13, steel, RM.metal);
      gb.box(-0.34, 0.34, 0.0, 0.17, s * L - 0.16, s * L + 0.16, dark, [0.5, 0.4]);
      gb.box(-1.25, 1.45, 3.62, 3.8, s * L - 0.1, s * L + 0.1, steel, RM.metal);
    }
    gb.box(-0.24, 0.24, 3.62, 3.9, -L - 0.13, L + 0.13, steel, RM.metal);
    gb.box(-0.46, 0.46, 3.7, 3.96, -L + 0.14, L - 0.14, brandA, [0.45, 0.15]);
    for (const ax of WASH_G.arches) {
      for (const s of [-1, 1]) gb.box(ax - 0.03, ax + 0.03, 0.25, 3.62, s * WASH_G.pipe - 0.03, s * WASH_G.pipe + 0.03, pipe, RM.metal);
      gb.box(ax - 0.03, ax + 0.03, 3.5, 3.56, -WASH_G.pipe, WASH_G.pipe, pipe, RM.metal);
      for (let k = 0; k < 7; k++) { const y = 0.45 + k * 0.42; for (const s of [-1, 1]) { const z = s * (WASH_G.pipe - 0.05); gb.box(ax - 0.035, ax + 0.035, y, y + 0.05, z - 0.03, z + 0.03, dark, [0.5, 0.3]); } }
      for (let k = 0; k < 6; k++) { const z = -1.5 + k * 0.6; gb.box(ax - 0.035, ax + 0.035, 3.44, 3.5, z - 0.03, z + 0.03, dark, [0.5, 0.3]); }
    }
    gb.box(WASH_G.dry - 0.17, WASH_G.dry + 0.17, 3.0, 3.62, -1.3, 1.3, _c('#3a3d42'), [0.5, 0.3]);
    gb.box(WASH_G.dry - 0.18, WASH_G.dry - 0.16, 3.04, 3.1, -1.22, 1.22, _c('#0e0f10'), [0.7, 0]);
    G.add(new THREE.Mesh(gb.build(), this.solid));
    const bm = this.brushMat || (this.brushMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide }));
    const sideGeo = this.brushGeo(WASH_G.sr, WASH_G.sh, 0), topGeo = this.brushGeo(WASH_G.tr, WASH_G.tl, 1);
    const bL = new THREE.Mesh(sideGeo, bm), bR = new THREE.Mesh(sideGeo, bm), bT = new THREE.Mesh(topGeo, bm);
    const sm2 = this.shaftMat || (this.shaftMat = new THREE.MeshStandardMaterial({ color: 0x8a8f94, roughness: 0.45, metalness: 0.7 }));
    const shaft = () => { const m = new THREE.Mesh(this.shaftGeo || (this.shaftGeo = new THREE.BoxGeometry(0.08, 1, 0.08)), sm2); G.add(m); return m; };
    const hang = [shaft(), shaft(), shaft(), shaft()];
    G.add(bL, bR, bT);
    for (const m of G.children) { m.castShadow = false; m.receiveShadow = true; }
    scene.add(G);
    const park = x0 + WASH_G.back + 0.3;
    st.washGfx = { G, bL, bR, bT, hang, lampR, lampG, msg, msgTex, park, gx: park, zl: WASH_G.sOut, zr: WASH_G.sOut, yt: WASH_G.tUp, spin: 0, rot: 0, state: -1 };
    this.washPose(st, 0);
    this.washMsg(st, 0);
  },
  // a brush: a core with strips of foam cloth round it in the brand-free blue and red (axis 0: upright, 1: across the bay)
  brushGeo(R, H, axis) {
    const b = new PBRBuilder(), N = 34, cols = [_c('#2a6fd6'), _c('#d8342a'), _c('#2a6fd6'), _c('#eef0f2')];
    b.cyl(0, 0, 0.07, 0.07, 0, H, _c('#3a3d42'), RM.metal, 8, false);
    for (let k = 0; k < N; k++) {
      const a = k / N * TAU, c = Math.cos(a), s = Math.sin(a), col = cols[k % 4];
      const A = [c * 0.07, 0, s * 0.07], Bq = [c * R, 0, s * R], Cq = [c * R, H, s * R], D = [c * 0.07, H, s * 0.07];
      b.quad(A, Bq, Cq, D, col, [0.85, 0]); b.quad(D, Cq, Bq, A, col, [0.85, 0]);
    }
    const g = b.build();
    g.translate(0, axis ? -H / 2 : 0, 0);
    if (axis) g.rotateX(Math.PI / 2);
    return g;
  },
  // where the wash has the gantry: along the bay (gx), the side brushes' distance in from each wall's leg (zl,
  // zr: their axes from the middle of the bay), the top brush's height, and how fast they all turn
  washPose(st, dt) {
    const F = st.washGfx; if (!F) return;
    const W = st.wash, Y = CURB, sx = WASH_G.sx, tx = WASH_G.tx;
    F.G.position.set(F.gx, Y, W.z);
    F.rot += F.spin * dt;
    F.bL.position.set(sx, 0.22, -F.zl); F.bR.position.set(sx, 0.22, F.zr); F.bT.position.set(tx, F.yt, 0);
    F.bL.rotation.y = F.rot; F.bR.rotation.y = -F.rot; F.bT.rotation.z = F.rot * 1.2;
    // (the hangers from the frame down to each brush)
    const top = 3.62, sd = [[sx, -F.zl, 0.22 + WASH_G.sh], [sx, F.zr, 0.22 + WASH_G.sh], [tx, -WASH_G.tl / 2 - 0.05, F.yt], [tx, WASH_G.tl / 2 + 0.05, F.yt]];
    sd.forEach(([x, z, y], i) => { const h = Math.max(0.05, top - y); F.hang[i].position.set(x, y + h / 2, z); F.hang[i].scale.set(1, h, 1); });
  },
  // the message board: 0 pull forward, 1 stop, 2 washing, 3 drive out; and the signal at the entrance
  washMsg(st, k) {
    const F = st.washGfx; if (!F || F.state === k) return;
    F.state = k;
    F.msgTex.offset.y = 0.75 - k * 0.25;
    const busy = k === 1 || k === 2;
    F.lampR.material.color.setHex(busy ? 0xff2a1a : 0x400808);
    F.lampG.material.color.setHex(busy ? 0x082a10 : 0x18ff50);
  },
  washSignTexture(B, big, small, w, h, flat) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    g.fillStyle = flat ? '#f4f4f0' : B.a; g.fillRect(0, 0, w, h);
    if (!flat) { g.fillStyle = B.c; g.fillRect(0, h - h * 0.08, w, h * 0.08); }
    const fg = flat ? B.a : B.b;
    // a drop of water with a swoosh under it
    const r = h * (flat ? 0.3 : 0.26), cx = flat ? h * 0.7 : w * 0.16, cy = h * (flat ? 0.5 : 0.44);
    g.fillStyle = flat ? B.a : '#ffffff';
    g.beginPath(); g.moveTo(cx, cy - r * 1.35); g.bezierCurveTo(cx + r * 0.2, cy - r * 0.8, cx + r, cy - r * 0.1, cx + r, cy + r * 0.25); g.arc(cx, cy + r * 0.25, r, 0, Math.PI); g.bezierCurveTo(cx - r, cy - r * 0.1, cx - r * 0.2, cy - r * 0.8, cx, cy - r * 1.35); g.fill();
    g.fillStyle = flat ? '#f4f4f0' : B.a; g.beginPath(); g.arc(cx - r * 0.35, cy + r * 0.1, r * 0.22, 0, TAU); g.fill();
    g.fillStyle = fg; g.textBaseline = 'middle';
    if (flat) {
      g.font = `800 ${Math.round(h * 0.62)}px "Big Shoulders Display", "Oswald", Impact, sans-serif`; g.textAlign = 'left';
      g.fillText(big, h * 1.25, h * 0.54);
      const bw = g.measureText(big).width;
      g.font = `600 ${Math.round(h * 0.34)}px "Oswald", Arial, sans-serif`; g.fillStyle = '#3a3c40';
      g.fillText(small, h * 1.25 + bw + h * 0.5, h * 0.55);
    } else {
      g.font = `800 ${Math.round(h * 0.5)}px "Big Shoulders Display", "Oswald", Impact, sans-serif`; g.textAlign = 'center';
      g.fillText(big, w * 0.58, h * 0.4, w * 0.74);
      g.font = `600 ${Math.round(h * 0.16)}px "Oswald", Arial, sans-serif`;
      g.fillText(small, w * 0.58, h * 0.76, w * 0.74);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  washMenuTexture(B) {
    const cv = document.createElement('canvas'); cv.width = 400; cv.height = 544;
    const g = cv.getContext('2d');
    g.fillStyle = '#16171a'; g.fillRect(0, 0, 400, 544);
    g.fillStyle = B.a; g.fillRect(0, 0, 400, 104);
    g.fillStyle = B.b; g.font = '800 58px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CAR WASH', 200, 56);
    const rows = [['BASIC', '$10', 'Soap · brushes · rinse'], ['DELUXE', '$15', '+ underbody · dryer'], ['ULTIMATE', '$22', 'Triple foam · wax · dryer']];
    rows.forEach(([n, p, d], i) => {
      const y = 140 + i * 128;
      g.fillStyle = i === 2 ? B.c : '#2a2c30'; g.fillRect(16, y, 368, 112);
      g.fillStyle = i === 2 ? '#141414' : '#f2f2ee'; g.font = '700 40px "Oswald", Arial, sans-serif'; g.textAlign = 'left'; g.fillText(`${i + 1}  ${n}`, 32, y + 40);
      g.textAlign = 'right'; g.font = '700 46px "Oswald", Arial, sans-serif'; g.fillText(p, 368, y + 40);
      g.textAlign = 'left'; g.font = '500 24px "Oswald", Arial, sans-serif'; g.fillStyle = i === 2 ? '#2a2a2a' : '#b8bcc2'; g.fillText(d, 32, y + 86);
    });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  // four lines, one shown at a time (the texture's offset picks it)
  washMsgTexture() {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384;
    const g = cv.getContext('2d');
    g.fillStyle = '#060606'; g.fillRect(0, 0, 512, 384);
    const lines = [['PULL FORWARD', '#36ff6a'], ['STOP', '#ff3a24'], ['WASHING', '#ffb21e'], ['DRIVE OUT', '#36ff6a']];
    lines.forEach(([s, c], i) => { g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 10; g.font = '700 62px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 256, 48 + i * 96); });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(1, 0.25);
    return t;
  },
  // signs lit at night; the painted front gives way to the real room when it's built
  update() {
    if (!this.list.length) return;
    const n = Time.night || 0;
    const k = 0.15 + 0.85 * n;
    for (const m of this.signMats) m.emissiveIntensity = k;
    this.glowMat.color.setScalar(0.9 + 0.9 * n);
    for (const L of this.list) {
      const built = L.st.shop && Interiors.built.has(L.st.shop.id);
      L.standIn.visible = !built;
      L.frontMat.emissiveIntensity = 0.1 + 0.62 * n;
    }
  },
};
// the brands' emblems: a gull's wings for Bayline, a hawk's tail for Redtail, a mesa against the sun for Mesa
function brandEmblem(g, B, x, y, r) {
  g.save(); g.translate(x, y);
  g.fillStyle = B.a; g.strokeStyle = B.a;
  if (B.name === 'Bayline') {
    g.lineWidth = r * 0.28; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-r, -r * 0.1); g.quadraticCurveTo(-r * 0.45, -r * 0.7, 0, r * 0.1); g.quadraticCurveTo(r * 0.45, -r * 0.7, r, -r * 0.1); g.stroke();
    g.beginPath(); g.arc(0, r * 0.25, r * 0.95, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  } else if (B.name === 'Redtail') {
    for (let k = -2; k <= 2; k++) { g.save(); g.rotate(k * 0.32); g.beginPath(); g.moveTo(0, r * 0.7); g.lineTo(-r * 0.2, -r * 0.6); g.lineTo(0, -r * 0.95); g.lineTo(r * 0.2, -r * 0.6); g.closePath(); g.fill(); g.restore(); }
  } else {
    g.beginPath(); g.arc(0, -r * 0.1, r * 0.55, Math.PI, 0); g.fill();
    g.beginPath(); g.moveTo(-r, r * 0.6); g.lineTo(-r * 0.6, r * 0.05); g.lineTo(r * 0.55, r * 0.05); g.lineTo(r, r * 0.6); g.closePath(); g.fill();
  }
  g.restore();
}
// a round tube between two points (six sides), for hoses
function tubeSeg(pb, a, b, r, col) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1;
  const t = [dx / L, dy / L, dz / L];
  let u = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let s = cr(t, u); const sl = Math.hypot(...s); s = s.map(v => v / sl); u = cr(s, t);
  const N = 6, ring = (c, k) => { const ang = k / N * TAU, ca = Math.cos(ang) * r, sa = Math.sin(ang) * r; return [c[0] + s[0] * ca + u[0] * sa, c[1] + s[1] * ca + u[1] * sa, c[2] + s[2] * ca + u[2] * sa]; };
  for (let k = 0; k < N; k++) pb.quad(ring(a, k), ring(b, k), ring(b, k + 1), ring(a, k + 1), col, [0.55, 0.05]);
}
