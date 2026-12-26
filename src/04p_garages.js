// ============================================================
// The tuning garages, drawn: a workshop building in each garage's own colours, a big sign over the doors, the office
// window, the roll-up door of the drive-in bay (it rolls up into its drum), the lift bay open to the street behind a
// barrier; inside, a polished floor with the turntable, lights in the ceiling, tool chests, a tyre rack, a workbench,
// posters, and the two-post lift (the car on it is put there by 10y_garages.js).
// ============================================================
const GarageGfx = {
  list: [],
  init() {
    if (!Garages.list.length) return;
    this.mat = pbrMaterial({ key: 'garage', lampLit: true });
    this.inMat = MetroGfx.glowPBR ? MetroGfx.glowPBR.call(MetroGfx, 'garageIn', 0.32) : pbrMaterial({ key: 'garageIn' });
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    // corrugated metal over a block base: the upper walls (one tile of the texture every 2 m across, 4 m up)
    const ct = Tex.corr_c.clone(), cn = Tex.corr_n.clone();
    for (const t of [ct, cn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.25); t.needsUpdate = true; }
    this.clad = pbrMaterial({ key: 'garageClad', lampLit: true, map: ct, normalMap: cn, ns: 0.9 });
    this.signMats = [];
    // (your own workshop at home is drawn with the house, in 04zz_mansion.js)
    for (const g of Garages.list) if (!g.home) this.build(g);
  },
  build(g) {
    const S = g.site, W = g.W, len = g.len, D = g.D, H = GAR.H, CL = GAR.CL, w = GAR.wall, Y = CURB;
    const F = (u, o, y) => { const p = g.P(u, o); return [p[0], y, p[1]]; };
    const out = [W.nx, 0, W.nz], inn = [-W.nx, 0, -W.nz], tA = [W.tx, 0, W.tz], tB = [-W.tx, 0, -W.tz];
    const ex = new PBRBuilder(), inr = new PBRBuilder(), gl = new PBRBuilder(), cl = new PBRBuilder(), CLAD = [0.5, 0.3], BASE = 1.0;
    const wall = _c(S.wall), acc = _c(S.accent), dark = _c('#2a2c30'), conc = _c('#8f8b84'), base = _c('#4a4844');
    const q = (B, a, b, c, d, col, rm, n) => B.quadOut(a, b, c, d, col, rm, n);
    // a wall face from u0 to u1 at o, y0 to y1, facing n (on builder B)
    const face = (B, u0, u1, o, y0, y1, col, rm, n) => q(B, F(u0, o, y0), F(u1, o, y0), F(u1, o, y1), F(u0, o, y1), col, rm, n);
    // an end face across the depth at u, facing n
    const side = (B, u, o0, o1, y0, y1, col, rm, n) => q(B, F(u, o0, y0), F(u, o1, y0), F(u, o1, y1), F(u, o0, y1), col, rm, n);
    const o0 = Math.min(...g.office), o1 = Math.max(...g.office), a0 = Math.min(...g.bayA), a1 = Math.max(...g.bayA), b0 = Math.min(...g.bayB), b1 = Math.max(...g.bayB);
    const [d0, d1] = g.door, DH = GAR.doorH;
    // ---- outside ----
    // the back and the two ends: a block base, corrugated metal above it
    face(ex, 0, len, -D, 0, BASE, base, RM.conc, inn); face(cl, 0, len, -D, BASE, H, wall, CLAD, inn);
    side(ex, 0, -D, 0, 0, BASE, base, RM.conc, tB); side(cl, 0, -D, 0, BASE, H, wall, CLAD, tB);
    side(ex, len, -D, 0, 0, BASE, base, RM.conc, tA); side(cl, len, -D, 0, BASE, H, wall, CLAD, tA);
    // the front: the office (a window and a glass door), the piers round the drive-in door and the wall over it, the
    // lift bay's opening, all under a band in the accent colour
    const oWin = [o0 + 0.5, o1 - 1.7], oDoor = [o1 - 1.45, o1 - 0.45];
    const winY0 = 0.95, winY1 = 2.9;
    face(ex, o0, oWin[0], 0, 0, DH, wall, RM.stucco, out);
    face(ex, oWin[1], oDoor[0], 0, 0, DH, wall, RM.stucco, out);
    face(ex, oDoor[1], o1, 0, 0, DH, wall, RM.stucco, out);
    face(ex, oWin[0], oWin[1], 0, 0, winY0, wall, RM.stucco, out);
    face(ex, oWin[0], oDoor[1], 0, winY1, DH, wall, RM.stucco, out);
    face(ex, oDoor[0], oDoor[1], 0, 2.35, winY1, wall, RM.stucco, out);
    face(ex, a0, d0, 0, 0, DH, wall, RM.stucco, out);
    face(ex, d1, a1, 0, 0, DH, wall, RM.stucco, out);
    // (above the openings, all the way across: the cladding, the sign on it)
    face(cl, 0, len, 0, DH, H, wall, CLAD, out);
    // (the jambs: the wall's thickness round the openings)
    for (const [u, n] of [[d0, tA], [d1, tB]]) side(ex, u, -w, 0, 0, DH, conc, RM.conc, n);
    face(ex, d0, d1, -w, DH - 0.01, DH, conc, RM.conc, [0, -1, 0]);
    q(ex, F(d0, 0, DH), F(d1, 0, DH), F(d1, -w, DH), F(d0, -w, DH), conc, RM.conc, [0, -1, 0]);
    q(ex, F(b0 + (S.office ? 0 : w), 0, DH), F(b1 - (S.office ? w : 0), 0, DH), F(b1 - (S.office ? w : 0), -w, DH), F(b0 + (S.office ? 0 : w), -w, DH), conc, RM.conc, [0, -1, 0]);
    // a dark base course along the front, the accent band and the parapet all round
    for (const [ua, ub] of [[0, d0], [d1, len]]) face(ex, ua, ub, 0.02, 0, 0.5, base, RM.conc, out);
    face(ex, 0, len, 0.03, H - 0.05, H + 0.35, acc, [0.5, 0.15], out);
    face(ex, 0, len, -D - 0.03, H - 0.05, H + 0.35, acc, [0.5, 0.15], inn);
    side(ex, -0.03, -D, 0, H - 0.05, H + 0.35, acc, [0.5, 0.15], tB);
    side(ex, len + 0.03, -D, 0, H - 0.05, H + 0.35, acc, [0.5, 0.15], tA);
    face(ex, 0, len, 0, H + 0.35, H + 0.6, wall, RM.stucco, out);
    face(ex, 0, len, -D, H + 0.35, H + 0.6, wall, RM.stucco, inn);
    side(ex, 0, -D, 0, H + 0.35, H + 0.6, wall, RM.stucco, tB);
    side(ex, len, -D, 0, H + 0.35, H + 0.6, wall, RM.stucco, tA);
    // the roof (gravel grey) inside the parapet, and two rooftop units
    q(ex, F(0, 0, H + 0.2), F(len, 0, H + 0.2), F(len, -D, H + 0.2), F(0, -D, H + 0.2), _c('#7d7a74'), RM.conc, [0, 1, 0]);
    for (const [uu, oo] of [[len * 0.3, -D * 0.4], [len * 0.7, -D * 0.65]]) { const p = g.P(uu, oo); ex.obox(p[0], p[1], 2.0, 1.4, H + 0.2, H + 1.2, g.out, _c('#9aa0a6'), RM.metal); }
    // the office window and its glass door: a lit room behind glass (a picture), a frame
    const winTex = this.officeTexture(S);
    // the lift bay's barrier: a striped rail on two posts
    { const ba = S.office ? b0 + 0.3 : b0 + 0.6, bb = S.office ? b1 - 0.6 : b1 - 0.3, o = -w - 0.3;
      for (const u of [ba, bb]) { const p = g.P(u, o); ex.obox(p[0], p[1], 0.12, 0.12, Y, Y + 1.05, g.out, _c('#e6c12c'), [0.5, 0.1]); }
      const nb = Math.max(2, Math.round((bb - ba) / 0.5));
      for (let k = 0; k < nb; k++) { const ua = lerp(ba, bb, k / nb), ub = lerp(ba, bb, (k + 1) / nb); face(ex, ua, ub, o + 0.07, Y + 0.85, Y + 1.0, k % 2 ? _c('#141414') : _c('#e6c12c'), [0.5, 0.1], out); face(ex, ua, ub, o - 0.07, Y + 0.85, Y + 1.0, k % 2 ? _c('#141414') : _c('#e6c12c'), [0.5, 0.1], inn); }
    }
    // the blade sign's brackets (the sign itself is drawn below)
    { const arm = g.P(S.office ? len - 0.35 : 0.35, 0.32); for (const y of [DH + 2.15, DH - 1.15]) ex.obox(arm[0], arm[1], 0.08, 0.64, y, y + 0.1, g.out, dark, RM.metal); }
    // a pair of wall lights by the door
    for (const u of [d0 - 0.6, d1 + 0.6]) { const p = F(u, 0.12, 3.2); gl.box(p[0] - 0.12, p[0] + 0.12, 3.1, 3.3, p[2] - 0.12, p[2] + 0.12, _c('#fff2d8'), [0, 0]); }
    // ---- inside: the lit room ----
    const Fl = Y + 0.005, flo = _c(S.floor), inW = _c('#e4e1da'), ceil = _c('#d8d6d0');
    // floors of both bays (and a darker apron by the door)
    for (const [ua, ub] of [[a0 + w / 2, a1 - w / 2], [b0 + (S.office ? 0 : w / 2), b1 - (S.office ? w / 2 : 0)]]) q(inr, F(ua, -w, Fl), F(ub, -w, Fl), F(ub, -D + w, Fl), F(ua, -D + w, Fl), flo, [0.35, 0.05], [0, 1, 0]);
    // the inner faces: the back wall, the ends, the partition, the office's wall, the front over the doors
    face(inr, 0, len, -D + w, 0, CL, inW, RM.stucco, out);
    for (const [u, n] of [[w, tA], [len - w, tB]]) side(inr, u, -D, 0, 0, CL, inW, RM.stucco, n);
    const pu = S.office ? a0 : a1;
    side(inr, pu - w / 2, -D, -w, 0, CL, inW, RM.stucco, tB); side(inr, pu + w / 2, -D, -w, 0, CL, inW, RM.stucco, tA);
    side(inr, S.office ? a1 - 0.001 : a0 + 0.001, -D, -w, 0, CL, inW, RM.stucco, S.office ? tB : tA);
    face(inr, 0, len, -w, DH, CL, inW, RM.stucco, inn);
    // (the piers either side of the door, from inside; the partition's end at the front)
    face(inr, a0, d0, -w, 0, DH, inW, RM.stucco, inn); face(inr, d1, a1, -w, 0, DH, inW, RM.stucco, inn);
    face(ex, pu - w / 2, pu + w / 2, 0, 0, DH, conc, RM.conc, out);
    // a stripe along the walls in the accent colour, and the ceiling
    face(inr, 0, len, -D + w + 0.01, 1.2, 1.45, acc, [0.5, 0.1], out);
    q(inr, F(0, 0, CL), F(len, 0, CL), F(len, -D, CL), F(0, -D, CL), ceil, [0.8, 0], [0, -1, 0]);
    // the ceiling's light panels over both bays
    for (const [ua, ub] of [[a0, a1], [b0, b1]]) for (let k = 0; k < 3; k++) {
      const um = lerp(ua, ub, (k + 0.5) / 3), om = -D * 0.5;
      for (const oo of [om - D * 0.22, om + D * 0.22]) { const p = g.P(um, oo); gl.obox(p[0], p[1], 0.5, 2.2, CL - 0.06, CL - 0.02, g.out, _c('#ffffff'), [0, 0]); }
    }
    // the lift: two posts, the arms and the base plates
    // (the posts either side of the car, the arms reaching in under its sills, front and back)
    { const lc = (b0 + b1) / 2, lu0 = lc - 1.75, lu1 = lc + 1.75, lo = -D * 0.55;
      for (const u of [lu0, lu1]) {
        const p = g.P(u, lo);
        inr.obox(p[0], p[1], 0.36, 0.42, Y, Y + 3.9, g.out, _c('#2f5aa8'), [0.4, 0.3]);
        inr.obox(p[0], p[1], 0.7, 0.8, Y, Y + 0.08, g.out, dark, RM.metal);
        for (const k of [-1, 1]) {
          // (from the post out to a pad under the sill: u across, o along the car)
          const s = u < lc ? 1 : -1, a = g.P(u + s * 0.59, lo + k * 0.49);
          inr.obox(a[0], a[1], 1.56, 0.14, Y + 1.66, Y + 1.78, g.out - s * k * 0.693, dark, RM.metal);
          const pad = g.P(u + s * 1.18, lo + k * 0.98); inr.cyl(pad[0], pad[1], 0.11, 0.11, Y + 1.78, Y + 1.86, _c('#c8261e'), [0.6, 0], 10);
        }
      }
      const tp = g.P((lu0 + lu1) / 2, lo); inr.obox(tp[0], tp[1], 0.14, Math.abs(lu1 - lu0) + 0.4, Y + 3.9, Y + 4.05, g.out + Math.PI / 2, _c('#2f5aa8'), [0.4, 0.3]);
    }
    // along the back wall: tool chests, a workbench, a tyre rack; an oil drum and a compressor in the corners
    { const R = mulberry32(S.id.length * 977);
      const at = (u, o) => g.P(u, o), cols = ['#c8261e', '#141517', S.accent, '#2a5aa8'];
      let u = a0 + 0.8;
      for (let k = 0; k < 3 && u < a1 - 1.2; k++) { const p = at(u + 0.45, -D + w + 0.4); inr.obox(p[0], p[1], 0.9, 0.55, Y, Y + 1.05 + R() * 0.3, g.out, _c(cols[Math.floor(R() * cols.length)]), [0.35, 0.4]); u += 1.15; }
      { const p = at(a1 - 1.4, -D + w + 0.45); inr.obox(p[0], p[1], 2.0, 0.7, Y + 0.85, Y + 0.95, g.out, _c('#6a4a2a'), [0.6, 0]); for (const k of [-0.9, 0.9]) { const p2 = at(a1 - 1.4 + k, -D + w + 0.45); inr.obox(p2[0], p2[1], 0.08, 0.6, Y, Y + 0.85, g.out, dark, RM.metal); } }
      // a tyre rack in the lift bay
      for (let k = 0; k < 4; k++) { const p = at(b0 + 0.9 + k * 0.75, -D + w + 0.55); inr.cyl(p[0], p[1], 0.34, 0.34, Y + 0.3, Y + 0.55, _c('#1a1a1c'), [0.85, 0], 12); inr.cyl(p[0], p[1], 0.34, 0.34, Y + 1.2, Y + 1.45, _c('#1a1a1c'), [0.85, 0], 12); }
      { const p = at(b0 + 2.0, -D + w + 0.55); inr.obox(p[0], p[1], 3.2, 0.06, Y + 0.95, Y + 1.0, g.out, dark, RM.metal); }
      { const p = at(b1 - 0.7, -D + w + 0.6); inr.cyl(p[0], p[1], 0.3, 0.3, Y, Y + 0.9, _c('#2a6a3a'), [0.5, 0.2], 12); }
      { const p = at(a0 + 0.7, -w - 0.9); inr.obox(p[0], p[1], 0.7, 0.5, Y, Y + 0.75, g.out, _c('#c8261e'), [0.4, 0.3]); }
    }
    // the turntable's well (the disc itself turns: its own mesh)
    { const [tx, tz] = g.tt; inr.cyl(tx, tz, GAR.tt + 0.06, GAR.tt + 0.06, Y - 0.02, Y + 0.004, dark, RM.metal, 40, true); }
    const add = (b, mat, shadow) => { const m = new THREE.Mesh(b.build(), mat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
    add(ex, this.mat, true);
    add(cl, this.clad, true);
    add(inr, this.inMat, true);
    add(gl, this.glowMat, false);
    // the turntable: a ribbed steel disc with the shop's ring painted on it
    const tt = new PBRBuilder(), [tx, tz] = g.tt;
    tt.cyl(0, 0, GAR.tt, GAR.tt, 0, 0.03, _c('#8a8e94'), RM.metal, 48, true);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; tt.obox(Math.sin(a) * GAR.tt * 0.55, Math.cos(a) * GAR.tt * 0.55, 0.05, GAR.tt * 0.8, 0.03, 0.04, a, _c('#6a6e74'), RM.metal); }
    for (let k = 0; k < 48; k++) { const a0r = k / 48 * TAU, a1r = (k + 1) / 48 * TAU, r0 = GAR.tt - 0.35, r1 = GAR.tt - 0.15; tt.quad([Math.cos(a0r) * r0, 0.045, Math.sin(a0r) * r0], [Math.cos(a0r) * r1, 0.045, Math.sin(a0r) * r1], [Math.cos(a1r) * r1, 0.045, Math.sin(a1r) * r1], [Math.cos(a1r) * r0, 0.045, Math.sin(a1r) * r0], acc, [0.5, 0.1]); }
    const ttm = new THREE.Mesh(tt.build(), this.inMat); ttm.position.set(tx, Y, tz); ttm.receiveShadow = true; scene.add(ttm);
    // the roll-up door: slats in the accent colour, rolled up into its drum while it's open
    const doorW = d1 - d0, dTex = this.doorTexture(S);
    const dGeo = new THREE.PlaneGeometry(doorW, DH); dGeo.translate(0, -DH / 2, 0);
    const dMat = new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide });
    const dm = new THREE.Mesh(dGeo, dMat), dp = g.P((d0 + d1) / 2, -w * 0.5);
    dm.position.set(dp[0], DH, dp[1]); dm.rotation.y = g.out; dm.castShadow = true; scene.add(dm);
    // (the drum over the opening, inside)
    { const p = g.P((d0 + d1) / 2, -w - 0.35); const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, doorW + 0.3, 16).rotateZ(Math.PI / 2), this.mat); drum.position.set(p[0], DH + 0.3, p[1]); drum.rotation.y = g.out; scene.add(drum); }
    // the sign over the doors, and the office's window picture
    const sTex = this.signTexture(S);
    const sMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.45, emissive: 0xffffff, emissiveMap: sTex, emissiveIntensity: 0.25 });
    this.signMats.push(sMat);
    // (centred over the two bays)
    const bays = S.office ? [0, a1] : [a0, len], sw = Math.min(bays[1] - bays[0] - 0.8, 15), sc = (bays[0] + bays[1]) / 2;
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw / 9), sMat), spt = g.P(sc, 0.06);
    sm.position.set(spt[0], DH + (H - DH) / 2 + 0.05, spt[1]); sm.rotation.y = g.out; scene.add(sm);
    { const bTex = this.bladeTexture(S), bMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.45, emissive: 0xffffff, emissiveMap: bTex, emissiveIntensity: 0.25 });
      this.signMats.push(bMat);
      const bu = S.office ? len - 0.35 : 0.35, bp = g.P(bu, 0.62), bgeo = new THREE.PlaneGeometry(0.95, 3.4);
      for (const k of [1, -1]) { const b = new THREE.Mesh(bgeo, bMat); b.position.set(bp[0], DH + 0.55, bp[1]); b.rotation.y = g.out + k * Math.PI / 2; scene.add(b); }
    }
    const wMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.08, metalness: 0.35, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.35, envMapIntensity: 1.4 });
    this.signMats.push(wMat);
    const ww = oDoor[1] - oWin[0], wpt = g.P((oWin[0] + oDoor[1]) / 2, -0.06);
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(ww, winY1 - 0.0), wMat); wm.position.set(wpt[0], winY1 / 2, wpt[1]); wm.rotation.y = g.out; scene.add(wm);
    // posters on the walls inside
    const pTex = this.posterTexture(S), pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.7 });
    for (const [u, o, rot] of [[a0 + (S.office ? w / 2 : 0) + 0.02, -D * 0.35, g.out + Math.PI / 2], [(a0 + a1) / 2, -D + w + 0.02, g.out]]) {
      const p = g.P(u, o), pm = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.9), pMat); pm.position.set(p[0], 2.6, p[1]); pm.rotation.y = rot; scene.add(pm);
    }
    this.list.push({ g, door: dm, tt: ttm });
    g.gfx = { door: dm, tt: ttm };
  },
  // the sign: the name big in the shop's colours, the trade under it
  signTexture(S) {
    const c = document.createElement('canvas'); c.width = 1152; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = S.signBg; g.fillRect(0, 0, 1152, 128);
    g.fillStyle = S.signFg; g.fillRect(0, 0, 1152, 6); g.fillRect(0, 122, 1152, 6);
    g.font = '800 78px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
    const nw = Math.min(760, g.measureText(S.sign).width);
    g.fillText(S.sign, 40, 66, 760);
    g.font = '600 34px "Oswald", "Arial Narrow", sans-serif'; g.globalAlpha = 0.9;
    g.fillText(S.tag, 40 + nw + 36, 70, 1152 - nw - 100);
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  // the blade sign: the name running up it, in the shop's colours
  bladeTexture(S) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 456;
    const g = c.getContext('2d');
    g.fillStyle = S.signBg; g.fillRect(0, 0, 128, 456);
    g.strokeStyle = S.signFg; g.lineWidth = 6; g.strokeRect(6, 6, 116, 444);
    g.save(); g.translate(64, 228); g.rotate(-Math.PI / 2);
    g.fillStyle = S.signFg; g.font = '800 64px "Big Shoulders Display", "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(S.sign, 0, 4, 410);
    g.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  // the roll-up door: horizontal slats, a row of little windows, the shop's colour
  doorTexture(S) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = S.accent === '#f2efe6' ? '#c8ccd0' : '#c9cdd2'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 10) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, y + 8, 256, 2); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y, 256, 1); }
    g.fillStyle = 'rgba(40,50,60,0.75)'; for (let x = 16; x < 240; x += 40) g.fillRect(x, 70, 28, 14);
    g.fillStyle = S.accent; g.fillRect(0, 236, 256, 20);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
  // the office through its window: a counter, a desk with a screen, trophies, a poster, bright lights
  officeTexture(S) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#efece4'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#f8f6f0'; g.fillRect(0, 0, 512, 30); for (let x = 30; x < 500; x += 110) { g.fillStyle = '#ffffff'; g.fillRect(x, 8, 70, 12); }
    g.fillStyle = S.accent; g.fillRect(0, 120, 512, 10);
    g.fillStyle = '#3a3c40'; g.fillRect(60, 160, 220, 80); g.fillStyle = '#d8d2c4'; g.fillRect(56, 154, 228, 10);
    g.fillStyle = '#1a1c20'; g.fillRect(130, 120, 70, 40); g.fillStyle = '#5ac8ff'; g.fillRect(134, 124, 62, 30);
    for (let k = 0; k < 4; k++) { g.fillStyle = '#d8b040'; g.fillRect(320 + k * 40, 70 - k * 4, 16, 30 + k * 4); g.fillStyle = '#5a4a2a'; g.fillRect(316 + k * 40, 100, 24, 8); }
    g.fillStyle = S.signBg; g.fillRect(300, 130, 150, 90); g.fillStyle = S.signFg; g.font = '800 26px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.fillText(S.sign, 375, 180, 140);
    g.fillStyle = '#b8b4aa'; g.fillRect(0, 240, 512, 16);
    // an OPEN sign hanging in the window
    g.fillStyle = '#1a1014'; g.fillRect(28, 44, 92, 36); g.strokeStyle = '#ff4a6a'; g.lineWidth = 3; g.strokeRect(31, 47, 86, 30);
    g.fillStyle = '#ff7a90'; g.font = '700 24px "Oswald", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OPEN', 74, 63);
    // the glass door at the right end, the mullions
    g.fillStyle = 'rgba(30,32,36,0.85)'; g.fillRect(440, 0, 72, 256); g.fillStyle = 'rgba(200,220,230,0.4)'; g.fillRect(448, 10, 56, 236);
    g.fillStyle = '#1e2024'; g.fillRect(0, 0, 512, 5); g.fillRect(436, 0, 6, 256); g.fillRect(0, 0, 6, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
  // a poster: the shop's name over a drawn car silhouette
  posterTexture(S) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 360;
    const g = c.getContext('2d');
    g.fillStyle = S.signBg; g.fillRect(0, 0, 256, 360);
    g.fillStyle = S.signFg; g.font = '800 40px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.fillText(S.sign, 128, 60, 230);
    g.font = '600 20px "Oswald", sans-serif'; g.fillText(S.tag, 128, 92, 230);
    g.fillStyle = S.accent === S.signBg ? '#ffffff' : S.accent;
    g.beginPath(); g.moveTo(30, 250); g.lineTo(60, 210); g.lineTo(110, 195); g.lineTo(170, 198); g.lineTo(210, 225); g.lineTo(230, 250); g.closePath(); g.fill();
    g.fillStyle = '#111'; for (const x of [75, 190]) { g.beginPath(); g.arc(x, 252, 20, 0, TAU); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
  // every frame: the doors roll, the signs glow at night
  update(dt) {
    if (!this.list.length) return;
    const n = Time.night || 0;
    for (const m of this.signMats) m.emissiveIntensity = 0.25 + 0.6 * n;
    for (const L of this.list) {
      const g = L.g, d = L.door;
      d.scale.y = Math.max(0.03, 1 - g.open);
      d.visible = g.open < 0.985;
    }
  },
};
