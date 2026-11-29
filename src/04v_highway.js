// ============================================================
// Road decks, drawn (the layout is in 02v_highway.js and 02w_bayloop.js): the road in asphalt, a concrete deck under
// it with parapets leaning in on the road side, a concrete barrier down the freeway's middle, the curves at the
// corners, round columns in pairs on their footings with a cap beam across (single ones under the ramps), retaining
// walls where a ramp runs low, the noses where a ramp parts from the freeway; the lines (a yellow edge line by the
// barrier, dashed lines between the lanes, white edge lines; the test viaduct's double yellow down its middle). Over
// each exit, a gantry with a green sign 90 m before the ramp leaves; at the foot of each on-ramp, a Bay Loop sign;
// lamp posts along the barrier that come on with the street lights, and the road lit at night. In chunks about 200 m
// across, each drawn only when it's in view.
// ============================================================
const HighwayArt = {
  meshes: [],
  init() {
    if (!Decks.pieces.length) return;
    // (the concrete, most of the triangles, in 200 m chunks; the road, its paint, the lamp heads and the signs, light
    // as they are, in kilometre ones: fewer draw calls)
    const D = DECK, chunks = new Map(), big = new Map(), CH = 200, BIG = 1000;
    const chunk = (x, z) => {
      const k = Math.floor(x / CH) * 4096 + Math.floor(z / CH), kb = Math.floor(x / BIG) * 4096 + Math.floor(z / BIG);
      let c = chunks.get(k), b = big.get(kb);
      if (!b) big.set(kb, b = { road: new PBRBuilder(), paint: new PBRBuilder(), head: new PBRBuilder(), sign: new PBRBuilder() });
      if (!c) chunks.set(k, c = { conc: new PBRBuilder(), road: b.road, paint: b.paint, head: b.head, sign: b.sign });
      return c;
    };
    const cRoad = _c('#8c8e90'), cConc = _c('#d6d1c6'), cSide = _c('#cbc6bb'), cUnder = _c('#a29e96'), cRail = _c('#dedad0');
    const cWhite = _c('#ecece6'), cYellow = _c('#e6b93a'), cPole = _c('#9aa0a6'), rmC = RM.conc, rmR = [0.9, 0], rmP = [0.62, 0], rmM = RM.metal;
    const UP = [0, 1, 0], DOWN = [0, -1, 0];
    // ---------- straight pieces (the freeway's straights, the ramps, the test viaduct) ----------
    for (const p of Decks.pieces) {
      if (p.arc) continue;
      const K = chunk(p.ax + p.fx * p.len / 2, p.az + p.fz * p.len / 2), o = p.o || {};
      const F = (u, v, y) => [p.ax + p.fx * u + p.rx * v, y, p.az + p.fz * u + p.rz * v];
      const S = u => Decks.yAt(p, u), hw = p.hw, iw = hw - D.railW, tw = hw - 0.18;
      const R = [p.rx, 0, p.rz], L = [-p.rx, 0, -p.rz], Fw = [p.fx, 0, p.fz], Bw = [-p.fx, 0, -p.fz];
      // the road, the whole width (the parapets stand on it): a ramp is a plane, so one quad a piece
      K.road.quadOut(F(0, -hw, S(0)), F(p.len, -hw, S(p.len)), F(p.len, hw, S(p.len)), F(0, hw, S(0)), cRoad, rmR, UP);
      for (const s of p.segs) {
        const s0 = S(s.u0), s1 = S(s.u1);
        for (const sd of [-1, 1]) {
          const vo = sd * hw, vi = sd * iw, vt = sd * tw;
          // the deck's edge, down to the underside (or, on the fill, the retaining wall down to the ground)
          const b0 = s.fill ? s.g : s0 - p.thick, b1 = s.fill ? s.g : s1 - p.thick;
          K.conc.quadOut(F(s.u0, vo, b0), F(s.u1, vo, b1), F(s.u1, vo, s1), F(s.u0, vo, s0), s.fill ? cSide : cConc, rmC, sd > 0 ? R : L);
          // the parapet where there is one: its outside, its face on the road side leaning in, its top
          for (const [a, b] of spansOutside(s.u0, s.u1, o.gaps && o.gaps[sd < 0 ? 'l' : 'r'])) {
            const ya = S(a), yb = S(b);
            K.conc.quadOut(F(a, vo, ya), F(b, vo, yb), F(b, vo, yb + D.rail), F(a, vo, ya + D.rail), cConc, rmC, sd > 0 ? R : L);
            K.conc.quadOut(F(a, vi, ya), F(b, vi, yb), F(b, vt, yb + D.rail), F(a, vt, ya + D.rail), cRail, rmC, sd > 0 ? L : R);
            K.conc.quadOut(F(a, vt, ya + D.rail), F(b, vt, yb + D.rail), F(b, vo, yb + D.rail), F(a, vo, ya + D.rail), cRail, rmC, UP);
            // (an end where the parapet stops for a ramp)
            const gp = o.gaps && o.gaps[sd < 0 ? 'l' : 'r'] || [], atGap = u => gp.some(([g0, g1]) => Math.abs(u - g0) < 0.01 || Math.abs(u - g1) < 0.01);
            for (const [u, out] of [[a, Bw], [b, Fw]]) if (u > 0.05 && u < p.len - 0.05 && atGap(u)) K.conc.quadOut(F(u, vi, S(u)), F(u, vo, S(u)), F(u, vo, S(u) + D.rail), F(u, vt, S(u) + D.rail), cRail, rmC, out);
          }
        }
        // the underside where it's open
        if (!s.fill) K.conc.quadOut(F(s.u0, -hw, s0 - p.thick), F(s.u1, -hw, s1 - p.thick), F(s.u1, hw, s1 - p.thick), F(s.u0, hw, s0 - p.thick), cUnder, rmC, DOWN);
        // the barrier down the middle
        if (o.median) this.barrier(K.conc, F, s.u0, s.u1, S, R, L, cRail, rmC);
      }
      // a wall across where the fill ends and the open stretch begins
      for (let k = 1; k < p.segs.length; k++) {
        const a = p.segs[k - 1], b = p.segs[k];
        if (a.fill === b.fill) continue;
        const u = b.u0, g = Math.min(a.g, b.g), y = S(u) - p.thick;
        K.conc.quadOut(F(u, -hw, g), F(u, hw, g), F(u, hw, y), F(u, -hw, y), cSide, rmC, a.fill ? Fw : Bw);
      }
      this.lines(K.paint, p, F, S, cWhite, cYellow, rmP);
    }
    // ---------- the ends of the runs (the test viaduct's: its parapets' ends, the deck's end where it's above ground) ----------
    for (const run of Decks.runs) {
      if (!run.pieces.length || run.pieces[0].arc || run.name === 'loop' || run.pieces[0].kind === 'ramp') continue;
      const last = run.pieces[run.pieces.length - 1];
      for (const [p, u, o] of [[run.pieces[0], 0, -1], [last, last.len, 1]]) {
        const K = chunk(p.ax + p.fx * u, p.az + p.fz * u), F = (uu, v, y) => [p.ax + p.fx * uu + p.rx * v, y, p.az + p.fz * uu + p.rz * v];
        const s = Decks.yAt(p, u), x = p.ax + p.fx * u, z = p.az + p.fz * u, g = groundHeight(x, z), Fo = [p.fx * o, 0, p.fz * o];
        const hw = p.hw, iw = hw - D.railW, tw = hw - 0.18, open = p.ends && p.ends.includes(u);
        const bot = open ? s - p.thick : g;
        for (const sd of [-1, 1]) K.conc.quadOut(F(u, sd * hw, bot), F(u, sd * iw, bot), F(u, sd * tw, s + D.rail), F(u, sd * hw, s + D.rail), cRail, rmC, Fo);
        if (s - bot > 0.05) K.conc.quadOut(F(u, -iw, bot), F(u, iw, bot), F(u, iw, s), F(u, -iw, s), cSide, rmC, Fo);
        if (open) { const u1 = u + o * D.railW, b = Decks.rect(p, Math.min(u, u1), Math.max(u, u1), -iw, iw); K.conc.box(b.x0, b.x1, s, s + D.rail, b.z0, b.z1, cRail, rmC); }
      }
    }
    // ---------- the curves ----------
    for (const p of Decks.pieces) if (p.arc) this.arc(p, chunk, { cRoad, cConc, cRail, cUnder, cWhite, cYellow, rmC, rmR, rmP });
    // ---------- the piers: a footing, a round column, the cap beam across under the deck ----------
    for (const q of Decks.piers) {
      const K = chunk(q.x, q.z);
      for (const sd of (q.half ? [-1, 1] : [0])) {
        const x = q.x + q.ax * q.half * sd, z = q.z + q.az * q.half * sd, g = groundHeight(x, z), f = q.r + 0.35;
        K.conc.box(x - f, x + f, g - 0.05, g + 0.3, z - f, z + f, cUnder, rmC);
        K.conc.cyl(x, z, q.r, q.r, g + 0.3, q.top - q.capH + 0.02, cConc, rmC, 16, false);
      }
      for (const c of q.caps) K.conc.box(c.x0, c.x1, q.top - q.capH, q.top, c.z0, c.z1, cConc, rmC, true);
    }
    // ---------- the Bay Loop's own: the ramps' noses, the exit gantries, the entrance signs, the lamp posts ----------
    if (typeof BayLoop !== 'undefined' && BayLoop.ready) this.loopExtras(chunk, { cConc, cRail, cYellow, cPole, rmC, rmM, rmP });
    // ---------- meshes ----------
    const tex = (t, k) => { const c = t.clone(); c.repeat.set(1 / k, 1 / k); c.needsUpdate = true; return c; };
    // (the road and its paint lit at night, as the street lights light the streets: the deck is above the lamp map)
    const lit = (m, key, k) => {
      const base = m.onBeforeCompile;
      m.onBeforeCompile = sh => { base(sh); sh.uniforms.uHwyLit = World.lampOnU; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHwyLit;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uHwyLit * ' + k.toFixed(2) + ';'); };
      m.customProgramCacheKey = () => 'pbr-' + key + 'N';
      return m;
    };
    const roadMat = lit(pbrMaterial({ key: 'hwyRoad', map: tex(Tex.asphalt_c, 3.5), normalMap: tex(Tex.asphalt_n, 3.5), ns: 0.6 }), 'hwyRoad', 0.45);
    // (plain light concrete, as on the Bay Line's viaduct)
    const concMat = pbrMaterial({ key: 'hwyConc', lampLit: true });
    const paintMat = lit(pbrMaterial({ key: 'hwyPaint', mat: { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } }), 'hwyPaint', 0.5);
    const signMat = this.signMaterial();
    const add = (b, mat, shadow) => {
      if (!b.p.length) return;
      const m = new THREE.Mesh(b.build(), mat);
      m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
      scene.add(m); this.meshes.push(m);
    };
    for (const K of chunks.values()) add(K.conc, concMat, true);
    for (const K of big.values()) { add(K.road, roadMat, false); add(K.paint, paintMat, false); add(K.head, Mats.lampHead, false); add(K.sign, signMat, false); }
  },
  // a concrete barrier (its sides leaning in to a narrow top) along a straight piece, from u0 to u1
  barrier(B, F, u0, u1, S, R, L, col, rm) {
    const D = DECK, y0 = S(u0), y1 = S(u1), m = D.median, t = 0.12, h = D.medianH;
    B.quadOut(F(u0, m, y0), F(u1, m, y1), F(u1, t, y1 + h), F(u0, t, y0 + h), col, rm, R);
    B.quadOut(F(u0, -m, y0), F(u1, -m, y1), F(u1, -t, y1 + h), F(u0, -t, y0 + h), col, rm, L);
    B.quadOut(F(u0, -t, y0 + h), F(u1, -t, y1 + h), F(u1, t, y1 + h), F(u0, t, y0 + h), col, rm, [0, 1, 0]);
  },
  // the lines on a straight piece, by what it is
  lines(B, p, F, S, white, yellow, rm) {
    const strip = (u0, u1, v0, v1, col) => { if (u1 - u0 < 0.05) return; B.quadOut(F(u0, v0, S(u0) + 0.015), F(u1, v0, S(u1) + 0.015), F(u1, v1, S(u1) + 0.015), F(u0, v1, S(u0) + 0.015), col, rm, [0, 1, 0]); };
    const dashes = (v0, v1, col, every = 12, len = 3) => { for (let d = Math.ceil(p.ru / every) * every; d < p.ru + p.len; d += every) { const u0 = d - p.ru, u1 = Math.min(p.len, u0 + len); strip(u0, u1, v0, v1, col); } };
    const o = p.o || {};
    if (p.kind === 'loop') {
      for (const sd of [-1, 1]) {
        strip(0, p.len, sd * 0.62, sd * 0.76, yellow);
        dashes(sd * 4.23, sd * 4.37, white);
        // the right edge line: solid, dashed where a ramp joins
        const gaps = o.gaps && o.gaps[sd < 0 ? 'l' : 'r'] || [];
        for (const [a, b] of spansOutside(0, p.len, gaps)) strip(a, b, sd * 7.8, sd * 7.95, white);
        for (const [a, b] of gaps) for (let u = Math.max(0, a); u < Math.min(p.len, b); u += 6) strip(u, Math.min(u + 2, b, p.len), sd * 7.8, sd * 7.95, white);
      }
    } else if (p.kind === 'causeway') {
      // (V161: the causeway: a lane each way, a double yellow down the middle, white edge lines by the parapets)
      for (const sd of [-1, 1]) { strip(0, p.len, sd * 0.08, sd * 0.2, yellow); strip(0, p.len, sd * CW.edge, sd * (CW.edge + 0.15), white); }
    } else if (p.kind === 'ramp') {
      const g = o.gaps || {};
      for (const sd of [-1, 1]) if (!(g[sd < 0 ? 'l' : 'r'] || []).length) strip(0, p.len, sd * (p.hw - 0.7), sd * (p.hw - 0.56), white);
    } else {
      // (the test viaduct: a double yellow line down the middle, two lanes each way)
      for (const sd of [-1, 1]) {
        strip(0, p.len, sd * 0.08, sd * 0.2, yellow);
        strip(0, p.len, sd * 7.1, sd * 7.25, white);
        dashes(sd * 3.55, sd * 3.69, white);
      }
    }
  },
  // a curve: its road, parapets, underside, the barrier and the lines, in short steps round it
  arc(p, chunk, c) {
    const D = DECK, y = p.ya, n = Math.max(4, Math.ceil(p.len / 2)), A = t => [Math.cos(t), Math.sin(t)];
    const Q = (t, r, yy) => [p.cx + Math.cos(t) * r, yy, p.cz + Math.sin(t) * r];
    for (let k = 0; k < n; k++) {
      const t0 = p.th0 + (p.th1 - p.th0) * k / n, t1 = p.th0 + (p.th1 - p.th0) * (k + 1) / n, tm = (t0 + t1) / 2, [ox, oz] = A(tm);
      const K = chunk(p.cx + ox * p.r, p.cz + oz * p.r), out = [ox, 0, oz], inn = [-ox, 0, -oz];
      const ring = (B, r0, r1, yy, col, rm, nrm) => B.quadOut(Q(t0, r0, yy), Q(t1, r0, yy), Q(t1, r1, yy), Q(t0, r1, yy), col, rm, nrm);
      const wall = (B, r, ya, yb, col, rm, nrm) => B.quadOut(Q(t0, r, ya), Q(t1, r, ya), Q(t1, r, yb), Q(t0, r, yb), col, rm, nrm);
      const lean = (B, ra, ya, rb, yb, col, rm, nrm) => B.quadOut(Q(t0, ra, ya), Q(t1, ra, ya), Q(t1, rb, yb), Q(t0, rb, yb), col, rm, nrm);
      ring(K.road, p.r0, p.r1, y, c.cRoad, c.rmR, [0, 1, 0]);
      ring(K.conc, p.r0, p.r1, y - p.thick, c.cUnder, c.rmC, [0, -1, 0]);
      // the edges and the parapets: outside, leaning face, top (the outer ring faces out, the inner one in)
      wall(K.conc, p.r1, y - p.thick, y + D.rail, c.cConc, c.rmC, out);
      wall(K.conc, p.r0, y - p.thick, y + D.rail, c.cConc, c.rmC, inn);
      lean(K.conc, p.r1 - D.railW, y, p.r1 - 0.18, y + D.rail, c.cRail, c.rmC, inn);
      lean(K.conc, p.r0 + D.railW, y, p.r0 + 0.18, y + D.rail, c.cRail, c.rmC, out);
      ring(K.conc, p.r1 - 0.18, p.r1, y + D.rail, c.cRail, c.rmC, [0, 1, 0]);
      ring(K.conc, p.r0, p.r0 + 0.18, y + D.rail, c.cRail, c.rmC, [0, 1, 0]);
      if (p.o && p.o.median) {
        lean(K.conc, p.r + D.median, y, p.r + 0.12, y + D.medianH, c.cRail, c.rmC, out);
        lean(K.conc, p.r - D.median, y, p.r - 0.12, y + D.medianH, c.cRail, c.rmC, inn);
        ring(K.conc, p.r - 0.12, p.r + 0.12, y + D.medianH, c.cRail, c.rmC, [0, 1, 0]);
      }
      // the lines (a whisker over the road)
      const ly = y + 0.015;
      if (p.kind === 'causeway') for (const sd of [-1, 1]) {
        ring(K.paint, p.r + sd * 0.08, p.r + sd * 0.2, ly, c.cYellow, c.rmP, [0, 1, 0]);
        ring(K.paint, p.r + sd * CW.edge, p.r + sd * (CW.edge + 0.15), ly, c.cWhite, c.rmP, [0, 1, 0]);
      } else for (const sd of [-1, 1]) {
        ring(K.paint, p.r + sd * 0.62, p.r + sd * 0.76, ly, c.cYellow, c.rmP, [0, 1, 0]);
        ring(K.paint, p.r + sd * 7.8, p.r + sd * 7.95, ly, c.cWhite, c.rmP, [0, 1, 0]);
        if (k % 4 === 0) ring(K.paint, p.r + sd * 4.23, p.r + sd * 4.37, ly, c.cWhite, c.rmP, [0, 1, 0]);
      }
    }
  },
  // the noses where a ramp parts from the freeway, the gantries over the exits, the entrance signs, the lamp posts
  loopExtras(chunk, c) {
    const D = DECK, B = BAYLOOP, y = D.top;
    for (const rp of BayLoop.ramps) {
      const n = rp.nose, K = chunk((n.x0 + n.x1) / 2, (n.z0 + n.z1) / 2);
      K.conc.box(n.x0, n.x1, n.y0, n.y1, n.z0, n.z1, c.cRail, c.rmC);
      // (yellow and black on its nose)
      const ic = rp.ic, tip = BayLoop.icPt(ic, rp.aGore + rp.dir * 0.32, rp.side * 9.5);
      K.paint.obox(tip.x, tip.z, 0.06, 1.9, n.y1 - 0.9, n.y1, Math.atan2(ic.rx, ic.rz), c.cYellow, c.rmP);
    }
    // the exit gantries: 90 m before the ramp leaves, over its side's two lanes, the sign facing the traffic
    for (const rp of BayLoop.ramps) {
      if (rp.kind !== 'off') continue;
      const ic = rp.ic, td = rp.c === 'cw' ? 1 : -1, a = rp.aEnd - td * 90, sd = rp.side;
      const K = (() => { const p = BayLoop.icPt(ic, a, sd * 4.5); return chunk(p.x, p.z); })();
      const P = (nn, yy) => { const p = BayLoop.icPt(ic, a, sd * nn); return [p.x, yy, p.z]; };
      for (const nn of [0.55, 8.7]) { const q = BayLoop.icPt(ic, a, sd * nn); K.conc.cyl(q.x, q.z, 0.16, 0.13, y, y + 7.2, c.cPole, c.rmM, 10); }
      // the beam (a truss as a box), the sign under it
      const b0 = BayLoop.icPt(ic, a - 0.2, sd * 0.4), b1 = BayLoop.icPt(ic, a + 0.2, sd * 8.85);
      K.conc.box(Math.min(b0.x, b1.x), Math.max(b0.x, b1.x), y + 6.9, y + 7.3, Math.min(b0.z, b1.z), Math.max(b0.z, b1.z), c.cPole, c.rmM);
      const face = [-ic.fx * td, 0, -ic.fz * td], [u0, v0, u1, v1] = this.cellUV(ic.num - 1);
      // (one quad with the sign's own uvs, facing the oncoming traffic: its left edge on the traffic's left, the smaller
      // of td * n, which for both sides' exits is the one nearer the barrier)
      const nl = sd * td > 0 ? 1.4 : 7.6, nr = sd * td > 0 ? 7.6 : 1.4;
      const p0 = P(nl, y + 4.3), p1 = P(nr, y + 4.3), p2 = P(nr, y + 6.85), p3 = P(nl, y + 6.85);
      // (pushed a little toward the traffic so it never fights the beam)
      for (const q of [p0, p1, p2, p3]) { q[0] += face[0] * 0.25; q[2] += face[2] * 0.25; }
      K.sign.quad(p0, p1, p2, p3, _c('#ffffff'), [1, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
      K.sign.quad(p3, p2, p1, p0, _c('#2a3a30'), [1, 0], [0.99, 0.01], [0.99, 0.01], [0.99, 0.01], [0.99, 0.01]);
    }
    // the entrance signs: a post at the foot of each on-ramp with the Bay Loop's shield, facing the street
    for (const rp of BayLoop.ramps) {
      if (rp.kind !== 'on') continue;
      const ic = rp.ic, q = BayLoop.icPt(ic, rp.aFoot + rp.dir * 1.2, rp.side * (B.ramp.n + B.ramp.hw + 0.9)), K = chunk(q.x, q.z), g = groundHeight(q.x, q.z);
      K.conc.cyl(q.x, q.z, 0.06, 0.06, g, g + 3.4, c.cPole, c.rmM, 8);
      // facing the cross street's traffic coming out toward the freeway (along -n)
      const nx = ic.rx, nz = ic.rz, ax = ic.fx, az = ic.fz, w = 0.75;
      const P = (s, yy) => [q.x + ax * s + nx * 0.08, yy, q.z + az * s + nz * 0.08];
      // (whoever reads it faces -n, so their right is +a: the sign's left edge at -w)
      K.sign.quad(P(-w, g + 2.0), P(w, g + 2.0), P(w, g + 3.5), P(-w, g + 3.5), _c('#ffffff'), [1, 0], [0, 0], [0.25, 0], [0.25, 0.2], [0, 0.2]);
    }
    // lamp posts on the barrier every 48 m along the straights (and two on each curve), an arm each way
    const posts = [];
    for (const g of BayLoop.legs) for (let u = 24; u < g.len; u += 48) posts.push(BayLoop.legPt(g, u, 0));
    for (const a of BayLoop.arcs) for (const f of [0.3, 0.7]) { const t = a.t0 + (a.t1 - a.t0) * f; posts.push({ x: a.cx + Math.cos(t) * B.r, z: a.cz + Math.sin(t) * B.r, t }); }
    for (const q of posts) {
      const K = chunk(q.x, q.z), at = BayLoop.nearest(q.x, q.z), f = BayLoop.at(at.s), rx = f.rx, rz = f.rz;
      K.conc.cyl(q.x, q.z, 0.13, 0.1, y + D.medianH, y + 11, c.cPole, c.rmM, 8);
      for (const sd of [-1, 1]) {
        const ex = q.x + rx * sd * 3.4, ez = q.z + rz * sd * 3.4;
        K.conc.box(Math.min(q.x, ex) - 0.06, Math.max(q.x, ex) + 0.06, y + 10.75, y + 10.9, Math.min(q.z, ez) - 0.06, Math.max(q.z, ez) + 0.06, c.cPole, c.rmM);
        K.head.box(ex - 0.35, ex + 0.35, y + 10.55, y + 10.75, ez - 0.35, ez + 0.35, _c('#ffffff'), [1, 0]);
      }
    }
  },
  // where exit sign n is on the signs' canvas (u0, v0, u1, v1; the canvas is 1024 x 640, flipped as textures are)
  cellUV(cell) { const col = cell % 2, row = Math.floor(cell / 2); return [col / 2, 1 - (row + 1) * 256 / 640, col / 2 + 0.5, 1 - row * 256 / 640]; },
  // the signs' picture: four green exit signs and the Bay Loop's shield, on one canvas
  signMaterial() {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640;
    const g = cv.getContext('2d');
    const font = (w, px) => `${w} ${px}px "Oswald", "Arial Narrow", Arial, sans-serif`;
    const ics = typeof BayLoop !== 'undefined' && BayLoop.ready ? BayLoop.ics : [];
    for (let cell = 0; cell < 4; cell++) {
      const ic = ics[cell], x = (cell % 2) * 512, y0 = Math.floor(cell / 2) * 256;
      if (cell === 3 && !ic) continue;
      g.fillStyle = '#16673a'; g.fillRect(x, y0, 512, 256);
      g.strokeStyle = '#f4f4f0'; g.lineWidth = 8; g.strokeRect(x + 10, y0 + 10, 492, 236);
      if (!ic) continue;
      // the exit's number on a tab, the place, the lane
      g.fillStyle = '#f4f4f0'; g.fillRect(x + 300, y0 + 22, 186, 52); g.fillStyle = '#16673a'; g.font = font(700, 40); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT ' + ic.num, x + 393, y0 + 50);
      g.fillStyle = '#f4f4f0'; g.font = font(700, ic.name.length > 15 ? 50 : 62); g.fillText(ic.name, x + 256, y0 + 130, 470);
      g.font = font(500, 34); g.fillText('RIGHT LANE  ↗', x + 256, y0 + 205);
    }
    // the Bay Loop's shield, in the strip under the signs (u 0-0.25, v 0-0.2)
    {
      const x = 0, y0 = 512, s = 128;
      g.fillStyle = '#ffffff'; g.fillRect(x, y0, s * 2, s);
      g.fillStyle = '#1f4aa8'; g.beginPath(); g.moveTo(x + 64, y0 + 8); g.lineTo(x + 192, y0 + 8); g.lineTo(x + 192, y0 + 70); g.quadraticCurveTo(x + 128, y0 + 124, x + 64, y0 + 70); g.closePath(); g.fill();
      g.fillStyle = '#c8302a'; g.fillRect(x + 64, y0 + 8, 128, 26);
      g.fillStyle = '#ffffff'; g.font = font(700, 20); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAY LOOP', x + 128, y0 + 22); g.font = font(700, 30); g.fillText('ENTER', x + 128, y0 + 62);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshBasicMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide });
  },
};
