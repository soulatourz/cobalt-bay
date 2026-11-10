// ============================================================
// Eastgate Stadium, drawn: a bowl of stepped stands in cobalt blue and white round a striped pitch, a concrete
// outer wall with ribs, four tunnels in at ground level, a roof ring over the upper rows, floodlight masts at the
// corners (they come on at night) and a scoreboard over the north stand.
// ============================================================
const Stadium = {
  init() {
    const S = STADIUM, Y = CURB, D = S.depth, N = 128, ROWS = 14, FRONT = 3.0;
    const conc = _c('#bdb8ae'), concD = _c('#8e8a82'), steel = _c('#c8ccd0'), blue = _c('#1f4aa8'), white = _c('#e8ecf2'), grey = _c('#5a6068');
    const shell = new PBRBuilder(), seats = new PBRBuilder(), glow = new PBRBuilder(), dark = new PBRBuilder();
    const rowY = k => Y + FRONT + k * ((S.rise + 1) / ROWS);        // the front of row k (0: the lowest)
    const rowO = k => 1.0 + k * ((D - 2) / ROWS);                    // its distance out from the pitch's surround
    const inTun = (x, z, w) => inStadiumTunnel(x, z, w);
    // ---- the stands: a tread and a riser for every row, all the way round; sections in blue and white ----
    const ST = stadiumStations(), NS = ST.length;
    for (let k = 0; k < NS; k++) {
      const A = ST[k], B = ST[(k + 1) % NS], tun = !!A.tun, sect = Math.floor(k / 6) % 2;
      const at = (st, o) => stadiumAt(st, o), mid = { nx: (at(A, 0).nx + at(B, 0).nx) / 2, nz: (at(A, 0).nz + at(B, 0).nz) / 2 };
      for (let r = 0; r < ROWS; r++) {
        const o0 = rowO(r), o1 = rowO(r + 1), y0 = rowY(r), y1 = rowY(r + 1);
        const a0 = at(A, o0), b0 = at(B, o0), a1 = at(A, o1), b1 = at(B, o1);
        // the tread (where the seats are) and the riser up to the next row
        const col = (r % 5 === 4) ? grey : (sect ? white : blue);
        seats.quadOut([a0.x, y0, a0.z], [b0.x, y0, b0.z], [b1.x, y0, b1.z], [a1.x, y0, a1.z], col, [0.6, 0.05], [0, 1, 0]);
        shell.quadOut([a1.x, y0, a1.z], [b1.x, y0, b1.z], [b1.x, y1, b1.z], [a1.x, y1, a1.z], concD, RM.conc, [-mid.nx, 0, -mid.nz]);
        // seat backs: a thin lip along the back of each tread
        seats.quadOut([a1.x - a1.nx * 0.18, y0, a1.z - a1.nz * 0.18], [b1.x - b1.nx * 0.18, y0, b1.z - b1.nz * 0.18], [b1.x - b1.nx * 0.18, y0 + 0.42, b1.z - b1.nz * 0.18], [a1.x - a1.nx * 0.18, y0 + 0.42, a1.z - a1.nz * 0.18], col, [0.6, 0.05], [-mid.nx, 0, -mid.nz]);
      }
      // the front wall along the pitch, open where a tunnel comes out; advertising boards along its foot
      const f0 = at(A, 1.0), f1 = at(B, 1.0);
      if (!tun) shell.quadOut([f0.x, Y, f0.z], [f1.x, Y, f1.z], [f1.x, rowY(0), f1.z], [f0.x, rowY(0), f0.z], conc, RM.conc, [-mid.nx, 0, -mid.nz]);
      const g0 = at(A, -1.2), g1 = at(B, -1.2);
      if (!tun && !ST[(k + NS - 1) % NS].tun && !B.tun) glow.quadOut([g0.x, Y + 0.05, g0.z], [g1.x, Y + 0.05, g1.z], [g1.x, Y + 0.95, g1.z], [g0.x, Y + 0.95, g0.z], [_c('#1f4aa8'), _c('#e8c43a'), _c('#e8323a'), _c('#2aa84a')][Math.floor(k / 2) % 4].multiplyScalar(0.55), [0, 0], [-mid.nx, 0, -mid.nz]);
      // the outer wall: concrete with a rib at every station, a band at the top, the tunnels' mouths cut out
      const o0 = at(A, D), o1 = at(B, D);
      shell.quadOut([o0.x, tun ? Y + 3.0 : Y, o0.z], [o1.x, tun ? Y + 3.0 : Y, o1.z], [o1.x, Y + S.wallH, o1.z], [o0.x, Y + S.wallH, o0.z], conc, RM.conc, [mid.nx, 0, mid.nz]);
      if (!tun && !ST[(k + NS - 1) % NS].tun) shell.obox(o0.x + o0.nx * 0.25, o0.z + o0.nz * 0.25, 0.5, 0.5, Y, Y + S.wallH + 0.6, Math.atan2(o0.nx, o0.nz), concD, RM.conc);
      const t0 = at(A, rowO(ROWS)), t1 = at(B, rowO(ROWS));
      shell.quadOut([o0.x, Y + S.wallH, o0.z], [o1.x, Y + S.wallH, o1.z], [t1.x, Y + S.wallH, t1.z], [t0.x, Y + S.wallH, t0.z], conc, RM.conc, [0, 1, 0]);
      // the roof ring over the upper rows, on a slight tilt, and its underside
      const ri0 = at(A, D * 0.42), ri1 = at(B, D * 0.42), ro0 = at(A, D + 1.5), ro1 = at(B, D + 1.5), yr0 = Y + S.wallH + 3.2, yr1 = Y + S.wallH + 4.6;
      shell.quadOut([ri0.x, yr0, ri0.z], [ri1.x, yr0, ri1.z], [ro1.x, yr1, ro1.z], [ro0.x, yr1, ro0.z], white, [0.5, 0.2], [0, 1, 0]);
      shell.quadOut([ri0.x, yr0 - 0.1, ri0.z], [ri1.x, yr0 - 0.1, ri1.z], [ro1.x, yr1 - 0.1, ro1.z], [ro0.x, yr1 - 0.1, ro0.z], grey, [0.6, 0.3], [0, -1, 0]);
      if (k % 3 === 0) { glow.box(ri0.x - 0.2, ri0.x + 0.2, yr0 - 0.3, yr0 - 0.12, ri0.z - 0.2, ri0.z + 0.2, _c('#fff6e0'), [0, 0]); dark.cyl(o0.x, o0.z, 0.18, 0.18, Y + S.wallH, yr1, steel, RM.metal, 6, false); }
    }
    // ---- the tunnels: walls and a ceiling under the stands, a gate frame at the mouth ----
    for (const T of stadiumTunnels()) {
      const ax = -T.nz, az = T.nx, hw = S.tunnel / 2;
      const P = (s, o, y) => [T.x + ax * s + T.nx * o, y, T.z + az * s + T.nz * o];
      for (const sd of [-1, 1]) dark.quadOut(P(sd * hw, 0.5, Y), P(sd * hw, D + 0.5, Y), P(sd * hw, D + 0.5, Y + 3.0), P(sd * hw, 0.5, Y + 3.0), concD, RM.conc, [-ax * sd, 0, -az * sd]);
      dark.quadOut(P(-hw, 0.5, Y + 3.0), P(hw, 0.5, Y + 3.0), P(hw, D + 0.5, Y + 3.0), P(-hw, D + 0.5, Y + 3.0), concD, RM.conc, [0, -1, 0]);
      for (let o = 2; o < D; o += 4) glow.box(Math.min(P(-0.4, o, 0)[0], P(0.4, o + 0.6, 0)[0]), Math.max(P(-0.4, o, 0)[0], P(0.4, o + 0.6, 0)[0]), Y + 2.94, Y + 2.98, Math.min(P(-0.4, o, 0)[2], P(0.4, o + 0.6, 0)[2]), Math.max(P(-0.4, o, 0)[2], P(0.4, o + 0.6, 0)[2]), _c('#fff2d8'), [0, 0]);
      // the frame round the mouth in the outer wall
      for (const sd of [-1, 1]) { const q = P(sd * (hw + 0.3), D + 0.4, 0); shell.box(q[0] - 0.35, q[0] + 0.35, Y, Y + 3.8, q[2] - 0.35, q[2] + 0.35, _c('#1f4aa8'), [0.5, 0.2]); }
      const q0 = P(-hw - 0.6, D + 0.4, 0), q1 = P(hw + 0.6, D + 0.4, 0);
      shell.box(Math.min(q0[0], q1[0]) - 0.35, Math.max(q0[0], q1[0]) + 0.35, Y + 3.0, Y + 3.8, Math.min(q0[2], q1[2]) - 0.35, Math.max(q0[2], q1[2]) + 0.35, _c('#1f4aa8'), [0.5, 0.2]);
    }
    // ---- the pitch, its surround, the goals ----
    const pitchTex = makeStadiumPitch();
    this.litU = { value: 0 };
    const pitchMat = this.lit(pbrMaterial({ key: 'stP', map: pitchTex }), 1.35);
    const pitch = new PBRBuilder(), PH = S.pitch, cx = S.cx, cz = S.cz;
    pitch.quad([cx - PH.hx - 3, Y + 0.03, cz - PH.hz - 3], [cx - PH.hx - 3, Y + 0.03, cz + PH.hz + 3], [cx + PH.hx + 3, Y + 0.03, cz + PH.hz + 3], [cx + PH.hx + 3, Y + 0.03, cz - PH.hz - 3], _c('#ffffff'), [0.95, 0], [0, 1], [0, 0], [1, 0], [1, 1]);
    // the surround: dark green to the front wall
    for (let k = 0; k < 64; k++) {
      const a0 = stadiumEdge(k / 64, -0.2), a1 = stadiumEdge((k + 1) / 64, -0.2);
      shell.tri([cx, Y + 0.02, cz], [a0.x, Y + 0.02, a0.z], [a1.x, Y + 0.02, a1.z], _c('#1f4a26'), [0.95, 0]);
    }
    for (const sd of [-1, 1]) {
      const gx = cx + sd * PH.hx;
      for (const dz of [-3.66, 3.66]) dark.cyl(gx, cz + dz, 0.06, 0.06, Y, Y + 2.44, _c('#f6f6f2'), [0.3, 0], 8, false);
      dark.box(gx - 0.06, gx + 0.06, Y + 2.38, Y + 2.5, cz - 3.72, cz + 3.72, _c('#f6f6f2'), [0.3, 0]);
      dark.quadOut([gx + sd * 1.8, Y, cz - 3.66], [gx + sd * 1.8, Y, cz + 3.66], [gx + sd * 0.4, Y + 2.44, cz + 3.66], [gx + sd * 0.4, Y + 2.44, cz - 3.66], _c('#d8dce0'), [0.9, 0], [sd, 0.4, 0]);
    }
    // ---- the floodlight masts: a steel pole and a bank of lamps tilted at the pitch ----
    for (const m of S.masts) {
      dark.cyl(m.x, m.z, 0.7, 0.45, Y, Y + m.h, steel, RM.metal, 10, false);
      const tx = cx - m.x, tz = cz - m.z, l = Math.hypot(tx, tz), fx = tx / l, fz = tz / l, rx = -fz, rz = fx;
      for (let i = -3; i <= 3; i++) for (let j = 0; j < 4; j++) {
        const bx = m.x + rx * i * 0.9 + fx * 0.6, bz = m.z + rz * i * 0.9 + fz * 0.6, by = Y + m.h - 0.6 + j * 0.9;
        dark.box(bx - 0.4, bx + 0.4, by - 0.38, by + 0.38, bz - 0.4, bz + 0.4, grey, RM.metal);
        glow.box(bx - 0.32 + fx * 0.42, bx + 0.32 + fx * 0.42, by - 0.3, by + 0.3, bz - 0.32 + fz * 0.42, bz + 0.32 + fz * 0.42, _c('#fffaf0'), [0, 0]);
      }
    }
    // ---- the meshes ----
    const add = (pb, mat, shadow = true) => { const m = new THREE.Mesh(pb.build(), mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };
    add(shell, this.lit(pbrMaterial({ key: 'stS' }), 0.45));
    add(seats, this.lit(pbrMaterial({ key: 'stT' }), 0.65));
    add(dark, this.lit(pbrMaterial({ key: 'stD' }), 0.45));
    add(pitch, pitchMat, false);
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff });
    add(glow, this.glowMat, false);
    // the name over the south tunnel, the scoreboard over the north stand
    this.sign();
  },
  sign() {
    const S = STADIUM, Y = CURB;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const draw = () => {
      const g = c.getContext('2d');
      g.fillStyle = '#122a62'; g.fillRect(0, 0, 1024, 128);
      g.strokeStyle = '#e8ecf2'; g.lineWidth = 6; g.strokeRect(8, 8, 1008, 112);
      g.fillStyle = '#f2f4f8'; g.font = '800 70px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(S.name, 512, 68, 960);
    };
    draw();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(28, 3.5), mat); m.position.set(S.cx, Y + 9, S.cz + S.in.hz + S.depth + 0.12); scene.add(m);
    // the scoreboard: a big screen on legs over the back of the north stand, facing the pitch
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 256;
    const g = sc.getContext('2d');
    g.fillStyle = '#05070c'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#1f4aa8'; g.fillRect(0, 0, 512, 56);
    g.fillStyle = '#ffffff'; g.font = '800 40px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EASTGATE  ·  COBALT BAY', 256, 30, 480);
    g.font = '800 92px "Courier New", monospace'; g.fillStyle = '#ffd23a'; g.fillText('0 - 0', 256, 150);
    g.font = '700 28px "Courier New", monospace'; g.fillStyle = '#e8ecf2'; g.fillText('NEXT GAME FRIDAY 20:00', 256, 222, 480);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
    // (game nights redraw it: the teams, the score, the clock)
    this.board = { ctx: g, tex: st };
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(22, 11), new THREE.MeshBasicMaterial({ map: st, color: new THREE.Color(0.9, 0.9, 0.9) }));
    sm.position.set(S.cx, Y + S.wallH + 9, S.cz - S.in.hz - S.depth + 2); scene.add(sm);
    const back = new THREE.Mesh(new THREE.BoxGeometry(23, 12, 0.8), new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: 0.6, metalness: 0.4 }));
    back.position.set(S.cx, Y + S.wallH + 9, S.cz - S.in.hz - S.depth + 1.5); back.castShadow = true; scene.add(back);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; if (typeof Match !== 'undefined') Match.drawBoard(true); }).catch(() => {});
  },
  // at night the floodlights light the pitch and the stands (a glow on what they'd light: albedo x k)
  lit(m, k) {
    const base = m.onBeforeCompile, U = this.litU;
    m.onBeforeCompile = sh => {
      base(sh);
      sh.uniforms.uLitS = U;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLitS;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uLitS * ${k.toFixed(2)};`);
    };
    const key = m.customProgramCacheKey;
    m.customProgramCacheKey = () => key() + 'L' + k;
    return m;
  },
  // the floodlights blaze at night, the ring lights under the roof too
  update() {
    const n = smooth01((Time.night - 0.2) / 0.5) * (typeof Concert !== 'undefined' ? Concert.flood : 1);
    if (this.glowMat) this.glowMat.color.setScalar(0.85 + 1.6 * n);
    if (this.litU) this.litU.value = n;
  },
};
// the pitch: mown stripes, the white lines, a margin of grass round them (its uv spans the whole quad)
function makeStadiumPitch() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 680;
  const g = c.getContext('2d'), W = 1024, Hh = 680, mx = 3 / 74 * W, mz = 3 / 50 * Hh;
  for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#3f8a3a' : '#357a32'; g.fillRect(k * W / 14, 0, W / 14 + 1, Hh); }
  g.strokeStyle = 'rgba(245,248,240,0.92)'; g.lineWidth = 5;
  const X = x => mx + x * (W - 2 * mx), Z = z => mz + z * (Hh - 2 * mz);
  g.strokeRect(X(0), Z(0), X(1) - X(0), Z(1) - Z(0));
  g.beginPath(); g.moveTo(X(0.5), Z(0)); g.lineTo(X(0.5), Z(1)); g.stroke();
  g.beginPath(); g.arc(X(0.5), Z(0.5), (X(1) - X(0)) * 9.15 / 68, 0, TAU); g.stroke();
  for (const sd of [0, 1]) {
    const x0 = sd ? X(1) - (X(1) - X(0)) * 16.5 / 68 : X(0), w = (X(1) - X(0)) * 16.5 / 68;
    g.strokeRect(x0, Z(0.5) - (Z(1) - Z(0)) * 20.2 / 44, w, (Z(1) - Z(0)) * 40.3 / 44);
    const x1 = sd ? X(1) - (X(1) - X(0)) * 5.5 / 68 : X(0), w1 = (X(1) - X(0)) * 5.5 / 68;
    g.strokeRect(x1, Z(0.5) - (Z(1) - Z(0)) * 9.2 / 44, w1, (Z(1) - Z(0)) * 18.3 / 44);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
  return tex;
}
