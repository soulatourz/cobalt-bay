// ============================================================
// The Bay Line, drawn: a concrete box-girder deck on hammerhead piers, two tracks of rails on sleepers (and the
// crossovers by the two ends), parapets; the stations with side platforms, glass screen doors along the edges, a
// canopy on posts, benches, lights and the station's name; stairs down over the parking lane. And the trains:
// two-car sets in white and cobalt with a window band (lit at night), sliding doors that open at the stations, a
// bright interior with benches and poles, head and tail lights.
// ============================================================
const METRO_BLUE = '#1f4aa8';
const MetroGfx = {
  glassMesh: [], signMats: [],
  init() {
    if (!Metro.path.length) return;
    const M = METRO;
    const conc = _c('#c4bfb4'), concD = _c('#9a958c'), rail = _c('#6e6a66'), tie = _c('#7a756c');
    // in chunks along the line (each drawn only when it's in view): the structure (casting shadows), the track (not),
    // the lights
    const CH = 160, nC = Math.ceil(Metro.len / CH) + 1, C = [];
    for (let i = 0; i < nC; i++) C.push({ pb: new PBRBuilder(), dark: new PBRBuilder(), gl: new PBRBuilder(), lit: new PBRBuilder() });
    const chunk = (s) => C[clamp(Math.floor(s / CH), 0, nC - 1)];
    // ---- the deck, in pieces along the path: a box girder with parapets ----
    const L = Metro.path;
    const seg = (B, a, b, hw, top, bottom, col) => {
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, rx = -dz / l * hw, rz = dx / l * hw;
      const A = [a.x - rx, a.z - rz], Bq = [b.x - rx, b.z - rz], Cq = [b.x + rx, b.z + rz], D = [a.x + rx, a.z + rz];
      B.quadOut([A[0], top, A[1]], [Bq[0], top, Bq[1]], [Cq[0], top, Cq[1]], [D[0], top, D[1]], col, RM.conc, [0, 1, 0]);
      B.quadOut([A[0], bottom, A[1]], [Bq[0], bottom, Bq[1]], [Cq[0], bottom, Cq[1]], [D[0], bottom, D[1]], concD, RM.conc, [0, -1, 0]);
      B.quadOut([A[0], bottom, A[1]], [Bq[0], bottom, Bq[1]], [Bq[0], top, Bq[1]], [A[0], top, A[1]], col, RM.conc, [-rx, 0, -rz]);
      B.quadOut([D[0], bottom, D[1]], [Cq[0], bottom, Cq[1]], [Cq[0], top, Cq[1]], [D[0], top, D[1]], col, RM.conc, [rx, 0, rz]);
    };
    // the deck and its parapets (left out on a side where a station's platform takes the edge)
    const platformAt = (s, sd) => Metro.stops.some(st => Math.abs(s - st.s) < M.platHalf && st.sides.includes(sd));
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1], b = L[i], n = Math.max(1, Math.ceil((b.s - a.s) / 4));
      for (let k = 0; k < n; k++) {
        const s0 = a.s + (b.s - a.s) * k / n, s1 = a.s + (b.s - a.s) * (k + 1) / n, B = chunk((s0 + s1) / 2).pb;
        const p0 = Metro.at(s0), p1 = Metro.at(s1);
        seg(B, p0, p1, M.deckHalf, M.deck1, M.deck0, conc);
        for (const sd of [-1, 1]) {
          if (platformAt((s0 + s1) / 2, sd)) continue;
          const o = sd * (M.deckHalf - 0.15);
          const q0 = { x: p0.x + p0.rx * o, z: p0.z + p0.rz * o }, q1 = { x: p1.x + p1.rx * o, z: p1.z + p1.rz * o };
          seg(B, q0, q1, 0.15, M.deck1 + 1.0, M.deck1, conc);
        }
      }
    }
    // the ends of the deck, and a buffer stop at the end of each track
    for (const s of [0, Metro.len]) {
      const p = Metro.at(s), o = Math.sign(s - 1) || -1, F = (v, y) => [p.x + p.rx * v, y, p.z + p.rz * v], K = chunk(s);
      K.pb.quadOut(F(-M.deckHalf, M.deck0), F(M.deckHalf, M.deck0), F(M.deckHalf, M.deck1 + 1.0), F(-M.deckHalf, M.deck1 + 1.0), conc, RM.conc, [p.fx * o, 0, p.fz * o]);
      for (const sd of [-1, 1]) { const q = Metro.at(s - o * 1.2), c = [q.x + q.rx * sd * M.gauge, q.z + q.rz * sd * M.gauge]; K.pb.obox(c[0], c[1], 2.2, 0.5, M.deck1, M.deck1 + 1.1, q.h, _c('#c23a2a'), [0.5, 0.2]); }
    }
    // the rails on their sleepers, both tracks
    const railLine = (pts) => {
      for (let i = 1; i < pts.length; i++) {
        const q0 = pts[i - 1], q1 = pts[i], dx = q1.x - q0.x, dz = q1.z - q0.z, l = Math.hypot(dx, dz) || 1;
        chunk((q0.s + q1.s) / 2).dark.obox((q0.x + q1.x) / 2, (q0.z + q1.z) / 2, 0.08, l + 0.02, M.deck1 + 0.14, M.rail, Math.atan2(dx, dz), rail, RM.metal);
      }
    };
    for (const sd of [-1, 1]) {
      for (let s = 0.3; s < Metro.len - 0.3; s += 0.9) {
        const p = Metro.at(s), cx = p.x + p.rx * sd * M.gauge, cz = p.z + p.rz * sd * M.gauge;
        chunk(s).dark.obox(cx, cz, 2.5, 0.24, M.deck1, M.deck1 + 0.14, p.h, tie, RM.conc);
      }
      for (const g of [-0.72, 0.72]) {
        const pts = [];
        for (let i = 1; i < L.length; i++) {
          const a = L[i - 1], b = L[i], n = Math.max(1, Math.ceil((b.s - a.s) / 6));
          for (let k = (i === 1 ? 0 : 1); k <= n; k++) { const s = a.s + (b.s - a.s) * k / n, p = Metro.at(s), o = sd * M.gauge + g; pts.push({ x: p.x + p.rx * o, z: p.z + p.rz * o, s }); }
        }
        railLine(pts);
      }
    }
    // the crossovers: the rails a train takes from one track to the other, on sleepers of their own
    for (const [s0, dir] of [[Metro.xoverA(), 1], [Metro.xoverB() - M.xover, -1]]) {
      for (let s = s0; s <= s0 + M.xover; s += 0.9) {
        const p = Metro.at(s), o = Metro.laneAt(s, dir) * M.gauge, k = (Metro.laneAt(s + 0.5, dir) - Metro.laneAt(s - 0.5, dir)) * M.gauge;
        if (Math.abs(Math.abs(o) - M.gauge) < 0.3) continue;
        chunk(s).dark.obox(p.x + p.rx * o, p.z + p.rz * o, 2.5, 0.24, M.deck1 + 0.005, M.deck1 + 0.14, p.h - Math.atan(k), tie, RM.conc);
      }
      for (const g of [-0.72, 0.72]) {
        const pts = [];
        for (let s = s0; s <= s0 + M.xover + 0.01; s += 1.7) { const p = Metro.at(s), o = Metro.laneAt(s, dir) * M.gauge + g; pts.push({ x: p.x + p.rx * o, z: p.z + p.rz * o, s }); }
        railLine(pts);
      }
    }
    // ---- the piers: twin columns at the curbs and a cap beam under the deck ----
    for (const q of Metro.piers) {
      const B = chunk(q.rx ? Metro.sOf('z', q.z) : Metro.sOf('x', q.x)).pb;
      for (const sd of [-1, 1]) {
        const x = q.x + q.rx * 6.0 * sd, z = q.z + q.rz * 6.0 * sd;
        B.box(x - 0.42, x + 0.42, 0, 0.6, z - 0.42, z + 0.42, concD, RM.conc);
        B.box(x - 0.36, x + 0.36, 0.6, M.deck0 - 0.5, z - 0.36, z + 0.36, conc, RM.conc);
      }
      const ax = q.rx * 6.4, az = q.rz * 6.4, w = 0.6;
      B.box(Math.min(q.x - ax, q.x + ax) - (q.rx ? 0 : w), Math.max(q.x - ax, q.x + ax) + (q.rx ? 0 : w), M.deck0 - 0.55, M.deck0, Math.min(q.z - az, q.z + az) - (q.rz ? 0 : w), Math.max(q.z - az, q.z + az) + (q.rz ? 0 : w), conc, RM.conc, true);
    }
    // ---- the stations ----
    for (const st of Metro.stops) { const K = chunk(st.s); this.station(st, K.pb, K.gl, K.lit); }
    const add = (b, mat, shadow) => { if (!b.p.length) return null; const m = new THREE.Mesh(b.build(), mat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
    this.mat = pbrMaterial({ key: 'metro', lampLit: true });
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    // (what's under a station's canopy lights itself at night, as the lights there would)
    this.stMat = this.glowPBR('metroSt', 0.02);
    for (const K of C) { add(K.pb, this.mat, true); add(K.dark, this.mat, false); add(K.gl, this.glowMat, false); add(K.lit, this.stMat, true); }
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0xbfd2dc, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide });
    this.glassMesh.forEach(g => { const m = new THREE.Mesh(g.build(), this.glassMat); m.renderOrder = 2; scene.add(m); });
    for (const st of Metro.stops) for (const sd of st.sides) {
      const D = st.sdoors[sd], mk = (B) => { const m = new THREE.Mesh(B.build(), this.glassMat); m.renderOrder = 2; scene.add(m); return m; };
      D.shut = mk(D.shut); D.open = mk(D.open); D.open.visible = false;
    }
    this.signs();
    this.trainParts();
  },
  // a station: the side platforms (the deck widened to the curbs), the screen doors, a canopy, benches, lights,
  // the stairs down at one end
  station(st, pb, gl, lit) {
    const M = METRO, Y = M.floor, F = (u, v, y) => [st.x + st.fx * u + st.rx * v, y, st.z + st.fz * u + st.rz * v];
    const conc = _c('#d2cdc2'), concD = _c('#9a958c'), white = _c('#eef0f2'), blue = _c(METRO_BLUE), yellow = _c('#e6c12c'), steelC = _c('#9aa0a6'), seat = _c('#2a5fa8');
    const glass = new PBRBuilder(); this.glassMesh.push(glass);
    const q = (a, b, c, d, col, rm, out, B = lit) => B.quadOut(a, b, c, d, col, rm, out);
    const H = M.platHalf;
    st.posts = [];
    for (const sd of st.sides) {
      const vi = sd * M.platIn, vo = sd * M.platOut, out = [st.rx * sd, 0, st.rz * sd];
      // the platform slab: top, the edge by the track, the outer face, the underside, the ends
      q(F(-H, vi, Y), F(H, vi, Y), F(H, vo, Y), F(-H, vo, Y), conc, RM.conc, [0, 1, 0]);
      q(F(-H, vi, M.deck0), F(H, vi, M.deck0), F(H, vi, Y), F(-H, vi, Y), concD, RM.conc, [-out[0], 0, -out[2]], pb);
      q(F(-H, vo, M.deck0), F(H, vo, M.deck0), F(H, vo, Y - 0.62), F(-H, vo, Y - 0.62), conc, RM.conc, out, pb);
      q(F(-H, vo, Y - 0.62), F(H, vo, Y - 0.62), F(H, vo, Y - 0.22), F(-H, vo, Y - 0.22), blue, [0.4, 0.2], out, pb);
      q(F(-H, vo, Y - 0.22), F(H, vo, Y - 0.22), F(H, vo, Y), F(-H, vo, Y), conc, RM.conc, out, pb);
      q(F(-H, vi, M.deck0), F(H, vi, M.deck0), F(H, vo, M.deck0), F(-H, vo, M.deck0), concD, RM.conc, [0, -1, 0], pb);
      for (const u of [-H, H]) q(F(u, vi, M.deck0), F(u, vo, M.deck0), F(u, vo, Y), F(u, vi, Y), concD, RM.conc, [st.fx * Math.sign(u), 0, st.fz * Math.sign(u)], pb);
      // the yellow line along the edge, and tactile strips by the doors
      q(F(-H, vi + sd * 0.35, Y + 0.005), F(H, vi + sd * 0.35, Y + 0.005), F(H, vi + sd * 0.6, Y + 0.005), F(-H, vi + sd * 0.6, Y + 0.005), yellow, [0.7, 0], [0, 1, 0]);
      // screen doors, set back a little from the edge: fixed glass panels on posts, and an opening wherever a car's
      // doors stop, with two glass leaves that slide aside behind the panels while the train's doors are open
      const vd = vi + sd * 0.15, post = (u) => { const p = F(u, vd, 0); lit.obox(p[0], p[2], 0.1, 0.1, Y, Y + 1.5, st.h, steelC, RM.metal); };
      const edges = [-H];
      for (const du of this.doorU()) edges.push(du - 0.7, du + 0.7);
      edges.push(H);
      for (let i = 0; i < edges.length; i += 2) {
        const a = edges[i], b = edges[i + 1], np = Math.max(1, Math.ceil((b - a) / 2.5));
        for (let k = 0; k <= np; k++) post(a + (b - a) * k / np);
        for (let k = 0; k < np; k++) { const ua = a + (b - a) * k / np, ub = a + (b - a) * (k + 1) / np; q(F(ua + 0.06, vd, Y + 0.12), F(ub - 0.06, vd, Y + 0.12), F(ub - 0.06, vd, Y + 1.45), F(ua + 0.06, vd, Y + 1.45), white, [0.1, 0], out, glass); }
        if (i) { const p0 = F(a - 1.4, vd, 0), p1 = F(a, vd, 0); lit.obox((p0[0] + p1[0]) / 2, (p0[2] + p1[2]) / 2, 0.12, 1.4, Y + 1.5, Y + 1.62, st.h, steelC, RM.metal); }
      }
      { const a = F(-H, vd, 0), b = F(H, vd, 0); lit.obox((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, 0.08, 2 * H, Y + 1.45, Y + 1.52, st.h, steelC, RM.metal); }
      const shut = new PBRBuilder(), open = new PBRBuilder(), vl = vd + sd * 0.04;
      for (const du of this.doorU()) for (const k of [-1, 1]) {
        const ua = du + (k < 0 ? -0.68 : 0.02), ub = du + (k < 0 ? -0.02 : 0.68), o = k * 0.66;
        const leafQ = (B, d) => { B.quadOut(F(ua + d, vl, Y + 0.08), F(ub + d, vl, Y + 0.08), F(ub + d, vl, Y + 1.45), F(ua + d, vl, Y + 1.45), white, [0.1, 0], out); B.quadOut(F(ua + d, vl, Y + 1.45), F(ub + d, vl, Y + 1.45), F(ub + d, vl, Y + 1.5), F(ua + d, vl, Y + 1.5), white, [0.1, 0], out); };
        leafQ(shut, 0); leafQ(open, o);
      }
      (st.sdoors = st.sdoors || {})[sd] = { shut, open };
      // the outer railing
      for (let u = -H; u <= H + 0.01; u += 2) { const p = F(u, vo - sd * 0.06, 0); lit.obox(p[0], p[2], 0.06, 0.06, Y, Y + 1.1, st.h, steelC, RM.metal); }
      { const a = F(-H, vo - sd * 0.06, 0), b = F(H, vo - sd * 0.06, 0); lit.obox((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, 0.06, 2 * H, Y + 1.05, Y + 1.12, st.h, steelC, RM.metal); }
      for (const y of [Y + 0.4, Y + 0.75]) { const a = F(-H, vo - sd * 0.06, 0), b = F(H, vo - sd * 0.06, 0); lit.obox((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, 0.03, 2 * H, y, y + 0.03, st.h, steelC, RM.metal); }
      // the closed end of the platform: the railing across
      { const a = F(-st.stair * H, vi, 0), b = F(-st.stair * H, vo, 0); lit.obox((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, M.platOut - M.platIn, 0.06, Y + 1.05, Y + 1.12, st.h, steelC, RM.metal); }
      // the canopy: posts on the outer side, a roof sloping out, lights under it
      for (let u = -H + 2; u <= H - 2 + 0.01; u += 6) { const p = F(u, vo - sd * 0.5, 0); lit.obox(p[0], p[2], 0.16, 0.16, Y, Y + 3.3, st.h, steelC, RM.metal); }
      q(F(-H, vi + sd * 0.2, Y + 3.4), F(H, vi + sd * 0.2, Y + 3.4), F(H, vo + sd * 0.2, Y + 3.1), F(-H, vo + sd * 0.2, Y + 3.1), white, [0.5, 0.1], [0, 1, 0], pb);
      q(F(-H, vi + sd * 0.2, Y + 3.36), F(H, vi + sd * 0.2, Y + 3.36), F(H, vo + sd * 0.2, Y + 3.06), F(-H, vo + sd * 0.2, Y + 3.06), _c('#c8ccd0'), [0.5, 0.1], [0, -1, 0]);
      q(F(-H, vi + sd * 0.2, Y + 3.2), F(H, vi + sd * 0.2, Y + 3.2), F(H, vi + sd * 0.2, Y + 3.42), F(-H, vi + sd * 0.2, Y + 3.42), blue, [0.4, 0.2], [-out[0], 0, -out[2]]);
      q(F(-H, vo + sd * 0.2, Y + 2.9), F(H, vo + sd * 0.2, Y + 2.9), F(H, vo + sd * 0.2, Y + 3.12), F(-H, vo + sd * 0.2, Y + 3.12), blue, [0.4, 0.2], out);
      for (let u = -H + 1.5; u < H - 1; u += 3) { const a = F(u - 0.6, (vi + vo) / 2 - sd * 0.1, Y + 3.18), b = F(u + 0.6, (vi + vo) / 2 + sd * 0.1, Y + 3.18); gl.box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Y + 3.17, Y + 3.2, Math.min(a[2], b[2]), Math.max(a[2], b[2]), _c('#fffaf0'), [0, 0]); }
      // benches along the outer side
      for (const u of [-9, 0, 9]) {
        const p = F(u, vo - sd * 1.0, 0);
        lit.obox(p[0], p[2], 0.5, 2.0, Y + 0.42, Y + 0.48, st.h, seat, [0.5, 0.1]);
        lit.obox(p[0] + st.rx * sd * 0.22, p[2] + st.rz * sd * 0.22, 0.06, 2.0, Y + 0.48, Y + 0.95, st.h, seat, [0.5, 0.1]);
        for (const e of [-0.85, 0.85]) { const r = F(u + e, vo - sd * 1.0, 0); lit.obox(r[0], r[2], 0.45, 0.08, Y, Y + 0.42, st.h, steelC, RM.metal); }
      }
      // a timetable board by the stairs
      { const p = F(st.stair * (H - 2.2), vo - sd * 0.35, 0); lit.obox(p[0], p[2], 0.1, 0.1, Y, Y + 2.2, st.h, steelC, RM.metal); lit.obox(p[0], p[2], 0.08, 0.9, Y + 1.2, Y + 2.0, st.h, blue, [0.4, 0.2]); }
      // the stairs: steps down over the parking lane from the platform's open end to the street, with side walls
      const u0 = st.stair * H, u1 = st.stair * (H + M.stairRun), n = Math.round(Y / 0.2);
      for (let k = 0; k < n; k++) {
        const ua = u0 + (u1 - u0) * k / n, ub = u0 + (u1 - u0) * (k + 1) / n, y = Y * (1 - (k + 1) / n);
        const a = F(ua, sd * 5.3, 0), b = F(ub, sd * 6.9, 0);
        lit.box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.max(0, y - 0.25), y + 0.2 * 0.98, Math.min(a[2], b[2]), Math.max(a[2], b[2]), conc, RM.conc);
      }
      // under the high part: the solid base the stairs stand on
      { const a = F(u0, sd * 5.3, 0), b = F(u0 + (u1 - u0) * 0.68, sd * 6.9, 0); pb.box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), 0, 2.0, Math.min(a[2], b[2]), Math.max(a[2], b[2]), concD, RM.conc); }
      for (const v of [5.22, 6.98]) {
        // a sloping wall each side: from the top to the bottom, with a handrail on it
        const s0 = sd * (v - 0.06), s1 = sd * (v + 0.06);
        q(F(u0, s0, Y + 1.0), F(u1, s0, 1.0), F(u1, s0, 0), F(u0, s0, Y - 0.6), concD, RM.conc, [-st.rx * sd, 0, -st.rz * sd]);
        q(F(u0, s1, Y + 1.0), F(u1, s1, 1.0), F(u1, s1, 0), F(u0, s1, Y - 0.6), concD, RM.conc, [st.rx * sd, 0, st.rz * sd]);
        q(F(u0, s0, Y + 1.0), F(u1, s0, 1.0), F(u1, s1, 1.0), F(u0, s1, Y + 1.0), steelC, RM.metal, [0, 1, 0]);
        q(F(u1, s0, 1.0), F(u1, s1, 1.0), F(u1, s1, 0), F(u1, s0, 0), concD, RM.conc, [st.fx * st.stair, 0, st.fz * st.stair]);
      }
      // a light at the foot of the stairs, and the line's sign on a post there
      const ft = F(u1 + st.stair * 0.4, sd * 7.3, 0);
      pb.box(ft[0] - 0.08, ft[0] + 0.08, 0, 2.7, ft[2] - 0.08, ft[2] + 0.08, steelC, RM.metal);
      st.posts.push(ft);
    }
  },
  // a PBR material that lights itself by uGlow (the colour of each surface, brighter after dark)
  glowPBR(key, g0) {
    const m = pbrMaterial({ key }), base = m.onBeforeCompile;
    m.userData.uGlow = { value: g0 };
    m.onBeforeCompile = sh => {
      base(sh);
      sh.uniforms.uGlow = m.userData.uGlow;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow;');
    };
    m.customProgramCacheKey = () => 'pbr-' + key + '-glow';
    return m;
  },
  // where along a platform (from its middle) the doors of a train stopped at it are
  doorU() {
    const M = METRO, out = [];
    for (let k = 0; k < M.cars; k++) { const cu = ((M.cars - 1) / 2 - k) * (M.carL + 0.4); for (const dz of [-M.carL / 2 + 3.2, M.carL / 2 - 3.2]) out.push(cu + dz); }
    return out.sort((a, b) => a - b);
  },
  // the station names over the platforms (one mesh a station), and the "M" on the totems at the stairs (one mesh)
  signs() {
    const M = METRO, white = _c('#ffffff');
    // a face of a board centred on c, facing n (horizontal), w wide and h tall, the whole texture on it
    const face = (B, c, n, w, h, uv = [0, 0, 1, 1]) => {
      const ux = n[2], uz = -n[0], A = (a, b) => [c[0] + ux * a, c[1] + b, c[2] + uz * a];
      B.quad(A(-w / 2, -h / 2), A(w / 2, -h / 2), A(w / 2, h / 2), A(-w / 2, h / 2), white, [0.4, 0], [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]);
    };
    const tot = new PBRBuilder();
    for (const st of Metro.stops) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = METRO_BLUE; g.fillRect(0, 0, 1024, 128);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 44, 0, TAU); g.fill();
      g.fillStyle = METRO_BLUE; g.font = '800 64px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 64, 68);
      g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = '800 72px "Big Shoulders Display", Impact, sans-serif'; g.fillText(st.name.toUpperCase(), 136, 68, 860);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      const mat = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3, roughness: 0.4 });
      this.signMats.push(mat);
      const B = new PBRBuilder();
      for (const sd of st.sides) for (const u of [-8, 8]) {
        const v = sd * (M.platOut - 0.6), cx = st.x + st.fx * u + st.rx * v, cz = st.z + st.fz * u + st.rz * v;
        for (const k of [-1, 1]) face(B, [cx + st.rx * sd * 0.01 * k, M.floor + 2.75, cz + st.rz * sd * 0.01 * k], [st.rx * sd * k, 0, st.rz * sd * k], 3.6, 0.45);
      }
      scene.add(new THREE.Mesh(B.build(), mat));
      // the totems at the foot of the stairs: a lit box with the M on all four sides
      for (const ft of st.posts) for (const [nx, nz] of [[st.fx, st.fz], [-st.fx, -st.fz], [st.rx, st.rz], [-st.rx, -st.rz]]) face(tot, [ft[0] + nx * 0.33, 3.0, ft[2] + nz * 0.33], [nx, 0, nz], 0.66, 0.62);
    }
    const ct = document.createElement('canvas'); ct.width = ct.height = 128;
    const g2 = ct.getContext('2d');
    g2.fillStyle = METRO_BLUE; g2.fillRect(0, 0, 128, 128);
    g2.fillStyle = '#ffffff'; g2.font = '800 96px "Big Shoulders Display", Impact, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('M', 64, 70);
    const tt = new THREE.CanvasTexture(ct); tt.colorSpace = THREE.SRGBColorSpace;
    const tm = new THREE.MeshStandardMaterial({ map: tt, emissive: 0xffffff, emissiveMap: tt, emissiveIntensity: 0.5, roughness: 0.5 });
    this.signMats.push(tm);
    for (const st of Metro.stops) for (const ft of st.posts) tot.quad([ft[0] - 0.33, 3.31, ft[2] - 0.33], [ft[0] - 0.33, 3.31, ft[2] + 0.33], [ft[0] + 0.33, 3.31, ft[2] + 0.33], [ft[0] + 0.33, 3.31, ft[2] - 0.33], white, [0.4, 0], [0.02, 0.02], [0.02, 0.06], [0.06, 0.06], [0.06, 0.02]);
    scene.add(new THREE.Mesh(tot.build(), tm));
  },
  // the train: two cars, white with a cobalt band and a dark window band; sliding doors; a lit interior
  trainParts() {
    const M = METRO, L = M.carL, W = M.carW, y1 = M.carH;
    const body = new PBRBuilder(), win = new PBRBuilder(), inner = new PBRBuilder(), glowIn = new PBRBuilder(), closed = new PBRBuilder(), leaf = new PBRBuilder();
    const white = _c('#eef1f4'), blue = _c(METRO_BLUE), grey = _c('#3a3e44'), dark = _c('#1c1f24'), wallC = _c('#dfe3e6'), floorC = _c('#596069'), seat = _c('#2a5fa8'), jamb = _c('#b8bec4');
    const x0 = -W / 2, x1 = W / 2, z0 = -L / 2, z1 = L / 2;
    const yb = 0.95, yw0 = 1.15, yw1 = 2.15;          // the cobalt stripe under the windows, the window band
    const doorsZ = [-L / 2 + 3.2, L / 2 - 3.2], dw = 0.66;
    const spans = []; let zc = z0;
    for (const dz of doorsZ) { spans.push([zc, dz - dw]); zc = dz + dw; }
    spans.push([zc, z1]);
    // the sides: an opening at each doorway (the door leaves slide across outside it); inside, the walls facing in
    for (const sx of [x0, x1]) {
      const sg = Math.sign(sx), n = [sg, 0, 0], ni = [-sg, 0, 0], xi = sx - sg * 0.05;
      for (const [a, b] of spans) {
        body.quadOut([sx, 0, a], [sx, 0, b], [sx, yb, b], [sx, yb, a], white, [0.3, 0.2], n);
        body.quadOut([sx, yb, a], [sx, yb, b], [sx, yw0, b], [sx, yw0, a], blue, [0.3, 0.2], n);
        win.quadOut([sx, yw0, a + 0.25], [sx, yw0, b - 0.25], [sx, yw1, b - 0.25], [sx, yw1, a + 0.25], white, [0.05, 0.3], n);
        body.quadOut([sx, yw0, a], [sx, yw0, a + 0.25], [sx, yw1, a + 0.25], [sx, yw1, a], white, [0.3, 0.2], n);
        body.quadOut([sx, yw0, b - 0.25], [sx, yw0, b], [sx, yw1, b], [sx, yw1, b - 0.25], white, [0.3, 0.2], n);
        inner.quadOut([xi, 0, a], [xi, 0, b], [xi, yw0, b], [xi, yw0, a], wallC, [0.6, 0], ni);
        inner.quadOut([xi, yw1, a], [xi, yw1, b], [xi, y1 - 0.05, b], [xi, y1 - 0.05, a], wallC, [0.6, 0], ni);
        inner.quadOut([xi, yw0, a], [xi, yw0, a + 0.25], [xi, yw1, a + 0.25], [xi, yw1, a], wallC, [0.6, 0], ni);
        inner.quadOut([xi, yw0, b - 0.25], [xi, yw0, b], [xi, yw1, b], [xi, yw1, b - 0.25], wallC, [0.6, 0], ni);
        // the windows' sills and heads (the wall's thickness)
        inner.quadOut([xi, yw0, a + 0.25], [sx, yw0, a + 0.25], [sx, yw0, b - 0.25], [xi, yw0, b - 0.25], jamb, [0.5, 0.2], [0, 1, 0]);
        inner.quadOut([xi, yw1, a + 0.25], [sx, yw1, a + 0.25], [sx, yw1, b - 0.25], [xi, yw1, b - 0.25], jamb, [0.5, 0.2], [0, -1, 0]);
      }
      for (const dz of doorsZ) {
        body.quadOut([sx, 2.05, dz - dw], [sx, 2.05, dz + dw], [sx, yw1, dz + dw], [sx, yw1, dz - dw], white, [0.3, 0.2], n);
        inner.quadOut([xi, 2.05, dz - dw], [xi, 2.05, dz + dw], [xi, y1 - 0.05, dz + dw], [xi, y1 - 0.05, dz - dw], wallC, [0.6, 0], ni);
        for (const e of [dz - dw, dz + dw]) inner.quadOut([xi, 0, e], [sx, 0, e], [sx, 2.05, e], [xi, 2.05, e], jamb, [0.4, 0.3], [0, 0, e < dz ? 1 : -1]);
        inner.quadOut([xi, 2.05, dz - dw], [sx, 2.05, dz - dw], [sx, 2.05, dz + dw], [xi, 2.05, dz + dw], jamb, [0.4, 0.3], [0, -1, 0]);
      }
      body.quadOut([sx, yw1, z0], [sx, yw1, z1], [sx, y1, z1], [sx, y1, z0], white, [0.3, 0.2], n);
    }
    // the roof and the ends
    body.quadOut([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], _c('#c8ccd0'), [0.4, 0.3], [0, 1, 0]);
    body.box(x0 + 0.4, x1 - 0.4, y1, y1 + 0.28, -2.4, 2.4, grey, RM.metal);
    for (const ez of [z0, z1]) {
      const sg = Math.sign(ez), n = [0, 0, sg], ni = [0, 0, -sg], zi = ez - sg * 0.05;
      body.quadOut([x0, 0, ez], [x1, 0, ez], [x1, yb, ez], [x0, yb, ez], white, [0.3, 0.2], n);
      body.quadOut([x0, yb, ez], [x1, yb, ez], [x1, yw0, ez], [x0, yw0, ez], blue, [0.3, 0.2], n);
      body.quadOut([x0, yw1, ez], [x1, yw1, ez], [x1, y1, ez], [x0, y1, ez], white, [0.3, 0.2], n);
      body.quadOut([x0, yw0, ez], [x0 + 0.3, yw0, ez], [x0 + 0.3, yw1, ez], [x0, yw1, ez], white, [0.3, 0.2], n);
      body.quadOut([x1 - 0.3, yw0, ez], [x1, yw0, ez], [x1, yw1, ez], [x1 - 0.3, yw1, ez], white, [0.3, 0.2], n);
      win.quadOut([x0 + 0.3, yw0, ez], [x1 - 0.3, yw0, ez], [x1 - 0.3, yw1, ez], [x0 + 0.3, yw1, ez], white, [0.05, 0.3], n);
      inner.quadOut([x0, 0, zi], [x1, 0, zi], [x1, yw0, zi], [x0, yw0, zi], wallC, [0.6, 0], ni);
      inner.quadOut([x0, yw1, zi], [x1, yw1, zi], [x1, y1, zi], [x0, y1, zi], wallC, [0.6, 0], ni);
      // the coupler and the gangway bellows
      body.box(-0.15, 0.15, 0.2, 0.45, Math.min(ez, ez + sg * 0.2), Math.max(ez, ez + sg * 0.2), dark, RM.metal);
    }
    // the underframe and the bogies
    body.box(x0 + 0.1, x1 - 0.1, -0.85, 0, z0 + 0.2, z1 - 0.2, grey, [0.6, 0.4], true);
    for (const bz of [z0 + 2.6, z1 - 2.6]) {
      body.box(x0 + 0.25, x1 - 0.25, -0.75, -0.45, bz - 1.25, bz + 1.25, dark, [0.6, 0.5]);
    }
    // the wheels, as discs on the rails (side on)
    const wheel = (B, wx, wz) => { const s = 8; for (let k = 0; k < s; k++) { const a0 = k / s * TAU, a1 = (k + 1) / s * TAU; B.tri([wx, -0.62, wz], [wx, -0.62 + Math.sin(a0) * 0.4, wz + Math.cos(a0) * 0.4], [wx, -0.62 + Math.sin(a1) * 0.4, wz + Math.cos(a1) * 0.4], dark, RM.metal); B.tri([wx, -0.62, wz], [wx, -0.62 + Math.sin(a1) * 0.4, wz + Math.cos(a1) * 0.4], [wx, -0.62 + Math.sin(a0) * 0.4, wz + Math.cos(a0) * 0.4], dark, RM.metal); } };
    for (const bz of [z0 + 2.6, z1 - 2.6]) for (const wz of [bz - 0.85, bz + 0.85]) for (const wx of [-0.74, 0.74]) wheel(body, wx, wz);
    // inside: the floor, the ceiling, benches along the sides between the doors, poles
    inner.quad([x0 + 0.05, 0.02, z0], [x0 + 0.05, 0.02, z1], [x1 - 0.05, 0.02, z1], [x1 - 0.05, 0.02, z0], floorC, [0.8, 0]);
    inner.quad([x0 + 0.05, y1 - 0.05, z1], [x0 + 0.05, y1 - 0.05, z0], [x1 - 0.05, y1 - 0.05, z0], [x1 - 0.05, y1 - 0.05, z1], _c('#eceef0'), [0.8, 0]);
    const benches = [[z0 + 0.4, doorsZ[0] - dw - 0.1], [doorsZ[0] + dw + 0.1, -0.35], [0.35, doorsZ[1] - dw - 0.1], [doorsZ[1] + dw + 0.1, z1 - 0.4]];
    for (const sg of [-1, 1]) for (const [a, b] of benches) {
      inner.box(sg * 0.95 - 0.32, sg * 0.95 + 0.32, 0.42, 0.5, a, b, seat, [0.5, 0.1]);
      inner.box(sg * 1.33 - 0.03, sg * 1.33 + 0.03, 0.5, 1.05, a, b, seat, [0.5, 0.1]);
      inner.box(sg * 0.95 - 0.26, sg * 0.95 + 0.26, 0.02, 0.42, a + 0.1, b - 0.1, grey, [0.6, 0.3]);
    }
    for (const pz of [doorsZ[0], -1.6, 1.6, doorsZ[1]]) inner.cyl(0, pz, 0.025, 0.025, 0, y1, _c('#c8ccd0'), RM.metal, 6, false);
    for (const hx of [-0.62, 0.62]) inner.box(hx - 0.02, hx + 0.02, 2.1, 2.14, z0 + 0.5, z1 - 0.5, _c('#c8ccd0'), RM.metal);
    for (let lz = -6; lz <= 6.01; lz += 2.4) for (const lx of [-0.55, 0.55]) glowIn.box(lx - 0.12, lx + 0.12, y1 - 0.08, y1 - 0.06, lz - 0.9, lz + 0.9, _c('#ffffff'), [0, 0]);
    // the doors: two leaves each side at two places: all of them shut in one mesh, and one leaf to move
    const leafAt = (B, x, zl) => {
      B.box(x - 0.02, x + 0.02, 0.05, 2.02, zl, zl + 0.65, _c('#d8dde2'), [0.35, 0.3]);
      B.box(x - 0.026, x + 0.026, 1.15, 1.9, zl + 0.09, zl + 0.56, _c('#5f707b'), [0.06, 0.5]);
    };
    leafAt(leaf, 0, 0);
    for (const dz of doorsZ) for (const sg of [-1, 1]) for (const k of [-1, 1]) leafAt(closed, sg * (W / 2 + 0.03), dz + (k < 0 ? -0.65 : 0));
    // head and tail lights, at each end
    const lamps = (ez) => { const B = new PBRBuilder(), sg = Math.sign(ez); for (const lx of [-0.95, 0.95]) B.box(lx - 0.16, lx + 0.16, 0.5, 0.74, Math.min(ez - sg * 0.01, ez + sg * 0.03), Math.max(ez - sg * 0.01, ez + sg * 0.03), _c('#ffffff'), [0, 0]); return B.build(); };
    this.car = { body: body.build(), win: win.build(), inner: inner.build(), glowIn: glowIn.build(), closed: closed.build(), leaf: leaf.build(), lamp0: lamps(z0), lamp1: lamps(z1), doorsZ };
    this.carMat = pbrMaterial({ key: 'metroCar' });
    // the inside lights itself at night (the colour of each surface, brighter after dark)
    this.inMat = this.glowPBR('metroIn', 0.1);
    this.winMat = new THREE.MeshStandardMaterial({ color: 0x9fb4c0, transparent: true, opacity: 0.32, roughness: 0.04, metalness: 0.4, envMapIntensity: 1.4, depthWrite: false, emissive: 0xfff2dc, emissiveIntensity: 0 });
    this.inGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.headMat = new THREE.MeshBasicMaterial({ color: 0xfff6e6 });
    this.tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
  },
  // one car: the body, the windows, the inside and its lights, the doors (shut, or the leaves while they move)
  makeCar() {
    const g = new THREE.Group(), C = this.car;
    const b = new THREE.Mesh(C.body, this.carMat); b.castShadow = true; b.receiveShadow = true;
    const w = new THREE.Mesh(C.win, this.winMat); w.renderOrder = 2;
    const i = new THREE.Mesh(C.inner, this.inMat); i.receiveShadow = true;
    const l = new THREE.Mesh(C.glowIn, this.inGlow);
    const c = new THREE.Mesh(C.closed, this.carMat); c.castShadow = true;
    const l0 = new THREE.Mesh(C.lamp0, this.tailMat), l1 = new THREE.Mesh(C.lamp1, this.headMat);
    g.add(b, w, i, l, c, l0, l1);
    const leaves = [];
    for (const dz of C.doorsZ) for (const sg of [-1, 1]) for (const k of [-1, 1]) {
      const m = new THREE.Mesh(C.leaf, this.carMat);
      m.position.set(sg * (METRO.carW / 2 + 0.03), 0, dz + (k < 0 ? -0.65 : 0));
      m.userData = { z0: m.position.z, k, sg };
      m.visible = false;
      g.add(m); leaves.push(m);
    }
    g.userData = { leaves, closed: c, lamp0: l0, lamp1: l1 };
    scene.add(g);
    return g;
  },
  update() {
    if (!this.mat) return;
    const n = Time.night || 0;
    this.glowMat.color.setScalar(0.8 + 1.0 * n);
    this.inGlow.color.setScalar(0.9 + 0.7 * n);
    this.inMat.userData.uGlow.value = 0.08 + 0.9 * n;
    this.stMat.userData.uGlow.value = 0.02 + 0.42 * n;
    this.winMat.emissiveIntensity = 0.85 * n;
    for (const m of this.signMats) m.emissiveIntensity = 0.3 + 0.8 * n;
  },
};
