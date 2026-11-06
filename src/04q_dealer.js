// ============================================================
// Larkspur Motor Gallery, drawn: a white-clad box with a glass front and a glass east end, the name across the
// fascia, a canopy over the doors, a pylon sign on the corner; inside, a polished floor under rows of ceiling
// lights, a dark feature wall with the name on it, five round podiums (the front-left one turns), the reception
// desk, a lounge; out front, the lot paved and lined, a price stand at each car's nose.
// ============================================================
const DealerGfx = {
  init() {
    if (!Dealer.spots.length) return;
    this.mat = pbrMaterial({ key: 'dealer', lampLit: true });
    this.inMat = MetroGfx.glowPBR.call(MetroGfx, 'dealerIn', 0.3);
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.glass = new THREE.MeshStandardMaterial({ color: 0x9cb0bc, metalness: 0.85, roughness: 0.04, transparent: true, opacity: 0.2, envMapIntensity: 1.7, depthWrite: false, side: THREE.DoubleSide });
    this.signMats = [];
    this.build();
  },
  build() {
    const D = DEALER, [x0, x1, z0, z1] = D.room, H = D.H, CL = D.CL, w = D.wall, Y = CURB;
    const ex = new PBRBuilder(), inr = new PBRBuilder(), gl = new PBRBuilder();
    const white = _c('#eceae4'), stone = _c('#d8d4ca'), dark = _c('#1c1e22'), mull = _c('#2a2d32'), floor = _c('#d9dadc');
    const N = [0, 0, -1], S = [0, 0, 1], E = [1, 0, 0], Wv = [-1, 0, 0], UP = [0, 1, 0], DN = [0, -1, 0];
    const q = (B, a, b, c, d, col, rm, n) => B.quadOut(a, b, c, d, col, rm, n);
    // ---- the shell: clad back and west end, the fascia band all round, the roof ----
    q(ex, [x0, 0, z0], [x1, 0, z0], [x1, H, z0], [x0, H, z0], white, RM.stucco, N);
    q(ex, [x0, 0, z0], [x0, 0, z1], [x0, H, z1], [x0, H, z0], white, RM.stucco, Wv);
    // (over the glass: the fascia, dark, the name on the front of it)
    const fa = CL + 0.05;
    q(ex, [x0, fa, z1 + 0.02], [x1, fa, z1 + 0.02], [x1, H, z1 + 0.02], [x0, H, z1 + 0.02], dark, [0.4, 0.3], S);
    q(ex, [x1 + 0.02, fa, z0], [x1 + 0.02, fa, z1], [x1 + 0.02, H, z1], [x1 + 0.02, H, z0], dark, [0.4, 0.3], E);
    q(ex, [x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], _c('#9a9892'), RM.conc, UP);
    // a thin white coping round the top
    for (const [a, b] of [[[x0 - 0.05, z1 - 0.05], [x1 + 0.05, z1 + 0.08]], [[x1 - 0.05, z0], [x1 + 0.08, z1 + 0.08]]]) ex.box(a[0], b[0], H, H + 0.14, a[1], b[1], stone, RM.stucco);
    // the glass front and east end with dark mullions every 3 m, the doors in the middle of the front
    // (each pane its own mesh, so one can come down on its own: 02m_dealer.js keeps their colliders)
    this.glassGeo = new PBRBuilder();
    const paneGeos = [];
    for (const P of D.panes) {
      const pg = new PBRBuilder(), a = P.a, b = P.b;
      if (P.side === 'S') { pg.quadOut([a, Y, z1 - 0.1], [b, Y, z1 - 0.1], [b, CL, z1 - 0.1], [a, CL, z1 - 0.1], white, [0.05, 0.9], S); ex.box(b - 0.04, b + 0.04, Y, CL, z1 - 0.16, z1 - 0.04, mull, RM.metal); }
      else { pg.quadOut([x1 - 0.1, Y, a], [x1 - 0.1, Y, b], [x1 - 0.1, CL, b], [x1 - 0.1, CL, a], white, [0.05, 0.9], E); ex.box(x1 - 0.16, x1 - 0.04, Y, CL, b - 0.04, b + 0.04, mull, RM.metal); }
      paneGeos.push(pg);
    }
    // (the doors: two glass leaves under a transom, a brushed frame)
    for (const xa of [D.door[0], D.door[1]]) ex.box(xa - 0.06, xa + 0.06, Y, 2.7, z1 - 0.18, z1 - 0.02, mull, RM.metal);
    ex.box(D.door[0], D.door[1], 2.62, 2.74, z1 - 0.18, z1 - 0.02, mull, RM.metal);
    this.glassGeo.quadOut([D.door[0], 2.74, z1 - 0.1], [D.door[1], 2.74, z1 - 0.1], [D.door[1], CL, z1 - 0.1], [D.door[0], CL, z1 - 0.1], white, [0.05, 0.9], S);
    // the base: a dark plinth along the glass
    ex.box(x0, x1, 0, Y + 0.12, z1 - 0.2, z1, dark, RM.conc);
    ex.box(x1 - 0.2, x1, 0, Y + 0.12, z0, z1, dark, RM.conc);
    // the canopy over the doors: a white slab cantilevered off the glass (clear of the cars parked under its edge)
    ex.box(D.door[0] - 2.2, D.door[1] + 2.2, 3.35, 3.55, z1, z1 + 2.1, white, RM.stucco);
    for (let k = 0; k < 5; k++) { const xp = lerp(D.door[0] - 1.6, D.door[1] + 1.6, k / 4); gl.box(xp - 0.25, xp + 0.25, 3.33, 3.35, z1 + 0.8, z1 + 1.3, _c('#fff6e0'), [0, 0]); }
    // ---- inside ----
    q(inr, [x0 + w, Y + 0.005, z0 + w], [x1 - 0.2, Y + 0.005, z0 + w], [x1 - 0.2, Y + 0.005, z1 - 0.2], [x0 + w, Y + 0.005, z1 - 0.2], floor, [0.12, 0.05], UP);
    q(inr, [x0, CL, z0], [x1, CL, z0], [x1, CL, z1], [x0, CL, z1], _c('#f2f1ee'), [0.8, 0], DN);
    q(inr, [x0 + w, Y, z0 + w], [x1, Y, z0 + w], [x1, CL, z0 + w], [x0 + w, CL, z0 + w], _c('#2c2f35'), [0.5, 0.1], S);
    q(inr, [x0 + w, Y, z0], [x0 + w, Y, z1], [x0 + w, CL, z1], [x0 + w, CL, z0], _c('#e8e6e1'), RM.stucco, E);
    // the ceiling's light lines, running front to back
    for (let x = x0 + 2.5; x < x1 - 1.5; x += 3.3) gl.box(x - 0.08, x + 0.08, CL - 0.03, CL - 0.01, z0 + 1.2, z1 - 1.2, _c('#ffffff'), [0, 0]);
    // podiums under the cars inside: dark gloss discs with a lit edge
    for (const s of D.inside) {
      inr.cyl(s.x, s.z, 3.0, 3.0, Y, Y + 0.12, _c('#16171a'), [0.08, 0.3], 44);
      gl.cyl(s.x, s.z, 3.02, 3.02, Y + 0.02, Y + 0.05, _c('#e8f2ff'), [0, 0], 44, false);
    }
    // the reception desk, white with a wood top, and a lounge: two chairs and a low table
    { const k = D.desk; inr.box(k.x - 1.4, k.x + 1.4, Y, Y + 1.05, k.z - 0.45, k.z + 0.45, _c('#f4f3ef'), [0.3, 0]); inr.box(k.x - 1.45, k.x + 1.45, Y + 1.05, Y + 1.1, k.z - 0.5, k.z + 0.5, _c('#7a5234'), [0.5, 0]); }
    for (const [cx, cz] of [[1402.6, 284.2], [1404.4, 284.2]]) { inr.box(cx - 0.4, cx + 0.4, Y, Y + 0.42, cz - 0.4, cz + 0.4, _c('#3a3d44'), [0.8, 0]); inr.box(cx - 0.4, cx + 0.4, Y + 0.42, Y + 0.85, cz - 0.4, cz - 0.28, _c('#3a3d44'), [0.8, 0]); }
    inr.cyl(1403.5, 285.4, 0.45, 0.45, Y, Y + 0.38, _c('#d9d4c8'), [0.3, 0], 18);
    // potted plants by the glass
    for (const [px, pz] of [[1401.1, 297.8], [1429.9, 297.8], [1429.9, 282.2]]) { inr.cyl(px, pz, 0.32, 0.26, Y, Y + 0.6, _c('#e4e1da'), [0.6, 0], 12); inr.cyl(px, pz, 0.5, 0.05, Y + 0.6, Y + 1.6, _c('#3d6b3a'), [0.9, 0], 9); }
    // ---- the lot: pavers in a lighter grey, lines between the cars, a price stand at each nose ----
    const [lx0, lx1, lz0, lz1] = D.lot;
    q(ex, [lx0, Y + 0.004, lz0], [lx1, Y + 0.004, lz0], [lx1, Y + 0.004, lz1], [lx0, Y + 0.004, lz1], _c('#a7a6a1'), [0.85, 0], UP);
    for (let k = 0; k <= D.outside.length; k++) { const xb = lerp(1400.7, 1430.7, k / D.outside.length); ex.obox(xb + 0.9, 303.6, 0.1, 5.2, Y + 0.004, Y + 0.008, -0.42 * (k < D.outside.length / 2 ? 1 : -1), _c('#f2f2ee'), [0.6, 0]); }
    // the lot's light poles: slim and dark, an LED head leaning out over the cars
    for (const [px, pz] of D.poles) {
      ex.cyl(px, pz, 0.09, 0.07, 0, 5.6, mull, RM.metal, 10);
      ex.box(px - 0.32, px + 0.32, 5.5, 5.62, pz - 1.1, pz + 0.12, mull, RM.metal);
      gl.box(px - 0.26, px + 0.26, 5.49, 5.5, pz - 1.02, pz + 0.04, _c('#f4f8ff'), [0, 0]);
    }
    const add = (b, mat, shadow) => { const m = new THREE.Mesh(b.build(), mat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
    add(ex, this.mat, true); add(inr, this.inMat, true); add(gl, this.glowMat, false);
    const gm = add(this.glassGeo, this.glass, false); gm.renderOrder = 2;
    this.paneMeshes = paneGeos.map(pg => { const m = add(pg, this.glass, false); m.renderOrder = 2; return m; });
    // the doors, shut after hours: two glass leaves in brushed frames (shown only while they're shut)
    { const dg = new PBRBuilder(), df = new PBRBuilder(), xm = (D.door[0] + D.door[1]) / 2;
      for (const [a, b] of [[D.door[0] + 0.06, xm - 0.01], [xm + 0.01, D.door[1] - 0.06]]) {
        dg.quadOut([a, Y + 0.06, z1 - 0.1], [b, Y + 0.06, z1 - 0.1], [b, 2.6, z1 - 0.1], [a, 2.6, z1 - 0.1], white, [0.05, 0.9], S);
        df.box(a, a + 0.05, Y, 2.62, z1 - 0.13, z1 - 0.07, mull, RM.metal); df.box(b - 0.05, b, Y, 2.62, z1 - 0.13, z1 - 0.07, mull, RM.metal);
        df.box(a, b, Y, Y + 0.08, z1 - 0.13, z1 - 0.07, mull, RM.metal);
        // (and the handles)
        const hx = a < xm ? b - 0.18 : a + 0.14; df.box(hx, hx + 0.04, 0.95, 1.55, z1 - 0.05, z1 - 0.02, _c('#c8ccd0'), RM.metal);
      }
      this.doorGlass = add(dg, this.glass, false); this.doorGlass.renderOrder = 2;
      this.doorFrame = add(df, this.mat, true);
      this.doorGlass.visible = this.doorFrame.visible = false;
    }
    // the turning podium's disc (its own mesh, it turns with the car on it)
    const spin = D.inside.find(s => s.spin);
    if (spin) { const pb = new PBRBuilder(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; pb.obox(Math.sin(a) * 1.9, Math.cos(a) * 1.9, 0.04, 1.6, 0.121, 0.125, a, _c('#2a2c30'), [0.2, 0.6]); } this.spinMesh = new THREE.Mesh(pb.build(), this.inMat); this.spinMesh.position.set(spin.x, Y, spin.z); scene.add(this.spinMesh); }
    // the name across the fascia, and on the feature wall inside
    const sTex = this.signTexture(), sMat = new THREE.MeshStandardMaterial({ map: sTex, transparent: true, roughness: 0.5, emissive: 0xffffff, emissiveMap: sTex, emissiveIntensity: 0.4 });
    this.signMats.push(sMat);
    const fh = H - fa;
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(fh * 9.5, fh * 0.92), sMat); m.position.set((x0 + x1) / 2, fa + fh / 2, z1 + 0.05); scene.add(m); }
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 0.95), sMat); m.position.set((x0 + x1) / 2 - 3, 3.6, z0 + w + 0.03); scene.add(m); }
    // the pylon on the corner: a tall slab with the name running up it
    { const px = D.pylon.x, pz = D.pylon.z, pt = this.pylonTexture(), pMat = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.4, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: 0.35 });
      this.signMats.push(pMat);
      for (const r of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 6.2), pMat); m.position.set(px, Y + 3.6, pz); m.rotation.y = Math.PI / 2 + r; m.translateZ(0.16); scene.add(m); }
      const pb = new PBRBuilder(); pb.box(px - 0.15, px + 0.15, 0, Y + 6.8, pz - 0.65, pz + 0.65, dark, [0.4, 0.3]); add(pb, this.mat, true);
    }
    // price stands at the cars' noses on the lot
    for (const s of D.outside) {
      const t = this.priceTexture(s.type), m = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.42), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
      const fx = s.x + Math.sin(s.h) * 2.9, fz = s.z + Math.cos(s.h) * 2.9;
      m.position.set(fx, Y + 0.75, fz); m.rotation.y = 0; m.rotation.x = -0.25; scene.add(m);
      const pb = new PBRBuilder(); pb.box(fx - 0.29, fx + 0.29, Y, Y + 0.97, fz - 0.06, fz - 0.02, _c('#f4f3ef'), [0.4, 0]); add(pb, this.mat, false);
    }
  },
  signTexture() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 100;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 1024, 100);
    g.fillStyle = '#f4f1e8'; g.font = '600 64px "Oswald", "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('LARKSPUR', 360, 54, 560);
    g.font = '500 30px "Barlow Semi Condensed", Arial, sans-serif'; g.fillStyle = '#c8b27a';
    g.fillText('MOTOR GALLERY', 780, 56, 360);
    g.fillStyle = '#c8b27a'; g.fillRect(612, 30, 3, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  pylonTexture() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 640;
    const g = c.getContext('2d');
    g.fillStyle = '#16181c'; g.fillRect(0, 0, 128, 640);
    g.strokeStyle = '#c8b27a'; g.lineWidth = 4; g.strokeRect(8, 8, 112, 624);
    g.save(); g.translate(64, 300); g.rotate(-Math.PI / 2);
    g.fillStyle = '#f4f1e8'; g.font = '600 72px "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LARKSPUR', 0, 0, 520);
    g.restore();
    g.fillStyle = '#c8b27a'; g.font = '600 20px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('MOTOR', 64, 590); g.fillText('GALLERY', 64, 614);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  priceTexture(type) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 196;
    const g = c.getContext('2d'), T = VTYPES[type];
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 196);
    g.fillStyle = '#16181c'; g.fillRect(0, 0, 256, 40);
    g.fillStyle = '#c8b27a'; g.font = '600 22px "Oswald", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('LARKSPUR', 128, 29);
    g.fillStyle = '#16181c'; g.font = '700 34px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(T.name, 128, 92, 236);
    g.font = '800 44px "Oswald", Arial, sans-serif'; g.fillStyle = '#1a6b3a'; g.fillText(fmtMoney(DEALER.prices[type]), 128, 152, 236);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
  // a pane (or the doors) gone: the glass off, a shower of pieces both sides, the crash
  breakPane(i) {
    const D = DEALER, P = i === 'door' ? null : D.panes[i], Y = CURB;
    const m = i === 'door' ? this.doorGlass : this.paneMeshes && this.paneMeshes[i];
    if (m) m.visible = false;
    if (i === 'door' && this.doorFrame) this.doorFrame.visible = false;
    const [x0, x1, z0, z1] = D.room;
    const a = P ? P.a : D.door[0], b = P ? P.b : D.door[1], side = P ? P.side : 'S', top = P ? D.CL : 2.6;
    for (let k = 0; k < 10; k++) {
      const u = lerp(a, b, (k + 0.5) / 10), y = Y + rand(0.2, top - Y - 0.2);
      if (side === 'S') FX.glass(u, y, z1 - 0.1); else FX.glass(x1 - 0.1, y, u);
    }
    const cx = side === 'S' ? (a + b) / 2 : x1 - 0.1, cz = side === 'S' ? z1 - 0.1 : (a + b) / 2;
    Audio.shatter(cx, cz, 1);
  },
  // the glaziers have been: every pane back, the doors with it
  repair() {
    if (this.paneMeshes) for (const m of this.paneMeshes) m.visible = true;
  },
  // the doors shut (after hours) or open (in business hours)
  setDoors(shut) { if (this.doorGlass) this.doorGlass.visible = this.doorFrame.visible = !!shut; },
  update(dt) {
    const n = Time.night || 0;
    for (const m of this.signMats) m.emissiveIntensity = 0.3 + 0.7 * n;
    // (the showroom's lights: it shines out through the glass after dark)
    if (this.inMat && this.inMat.userData.uGlow) this.inMat.userData.uGlow.value = 0.3 + 0.6 * n;
    if (this.spinMesh) this.spinMesh.rotation.y = Dealer.spinA || 0;
  },
};
