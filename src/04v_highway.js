// ============================================================
// Road decks, drawn (the layout is in 02v_highway.js): the road on top in asphalt, a metre of concrete deck under it,
// concrete parapets along both edges leaning in on the road side, and the lines (a double yellow line down the middle,
// dashed white lines between the lanes, solid white lines at the shoulders). Under the open stretches, round columns
// in pairs on their footings with a cap beam across; where a ramp runs low, retaining walls down to the ground with
// the fill between them, and a wall across where the fill ends.
// ============================================================
const HighwayArt = {
  meshes: [],
  init() {
    if (!Decks.pieces.length) return;
    const D = DECK, road = new PBRBuilder(), conc = new PBRBuilder(), paint = new PBRBuilder();
    const cRoad = _c('#8c8e90'), cConc = _c('#d6d1c6'), cSide = _c('#cbc6bb'), cUnder = _c('#a29e96'), cRail = _c('#dedad0');
    const cWhite = _c('#ecece6'), cYellow = _c('#e6b93a'), rmC = RM.conc, rmR = [0.9, 0], rmP = [0.62, 0];
    const UP = [0, 1, 0], DOWN = [0, -1, 0];
    for (const p of Decks.pieces) {
      const F = (u, v, y) => [p.ax + p.fx * u + p.rx * v, y, p.az + p.fz * u + p.rz * v];
      const S = u => Decks.yAt(p, u), hw = p.hw, iw = hw - D.railW, tw = hw - 0.18;
      const R = [p.rx, 0, p.rz], L = [-p.rx, 0, -p.rz], Fw = [p.fx, 0, p.fz], Bw = [-p.fx, 0, -p.fz];
      // the road between the parapets: a ramp is a plane, so one quad a piece
      road.quadOut(F(0, -iw, S(0)), F(p.len, -iw, S(p.len)), F(p.len, iw, S(p.len)), F(0, iw, S(0)), cRoad, rmR, UP);
      for (const s of p.segs) {
        const s0 = S(s.u0), s1 = S(s.u1);
        for (const sd of [-1, 1]) {
          const vo = sd * hw, vi = sd * iw, vt = sd * tw;
          // the outside: the deck's edge and the parapet in one face, down to the underside (or, on the fill, the
          // retaining wall down to the ground)
          const b0 = s.fill ? s.g : s0 - D.thick, b1 = s.fill ? s.g : s1 - D.thick;
          conc.quadOut(F(s.u0, vo, b0), F(s.u1, vo, b1), F(s.u1, vo, s1 + D.rail), F(s.u0, vo, s0 + D.rail), s.fill ? cSide : cConc, rmC, sd > 0 ? R : L);
          // the parapet's face on the road side, leaning in, and its top
          conc.quadOut(F(s.u0, vi, s0), F(s.u1, vi, s1), F(s.u1, vt, s1 + D.rail), F(s.u0, vt, s0 + D.rail), cRail, rmC, sd > 0 ? L : R);
          conc.quadOut(F(s.u0, vt, s0 + D.rail), F(s.u1, vt, s1 + D.rail), F(s.u1, vo, s1 + D.rail), F(s.u0, vo, s0 + D.rail), cRail, rmC, UP);
        }
        // the underside where it's open
        if (!s.fill) conc.quadOut(F(s.u0, -hw, s0 - D.thick), F(s.u1, -hw, s1 - D.thick), F(s.u1, hw, s1 - D.thick), F(s.u0, hw, s0 - D.thick), cUnder, rmC, DOWN);
      }
      // a wall across where the fill ends and the open stretch begins
      for (let k = 1; k < p.segs.length; k++) {
        const a = p.segs[k - 1], b = p.segs[k];
        if (a.fill === b.fill) continue;
        const u = b.u0, g = Math.min(a.g, b.g), y = S(u) - D.thick;
        conc.quadOut(F(u, -hw, g), F(u, hw, g), F(u, hw, y), F(u, -hw, y), cSide, rmC, a.fill ? Fw : Bw);
      }
      // the lines, a whisker over the road: dashes counted along the whole run, so they carry on over the joints
      const strip = (u0, u1, v0, v1, col) => paint.quadOut(F(u0, v0, S(u0) + 0.015), F(u1, v0, S(u1) + 0.015), F(u1, v1, S(u1) + 0.015), F(u0, v1, S(u0) + 0.015), col, rmP, UP);
      for (const sd of [-1, 1]) {
        strip(0, p.len, sd * 0.08, sd * 0.2, cYellow);
        strip(0, p.len, sd * 7.1, sd * 7.25, cWhite);
        for (let d = Math.ceil(p.ru / 12) * 12; d < p.ru + p.len; d += 12) {
          const u0 = d - p.ru, u1 = Math.min(p.len, u0 + 3);
          if (u1 > u0 + 0.2) strip(u0, u1, sd * 3.55, sd * 3.69, cWhite);
        }
      }
    }
    // the ends of each run: the parapets' end faces, the deck's end (where it's above the ground), and a parapet across
    // an end left up in the air
    for (const run of Decks.runs) {
      const last = run.pieces[run.pieces.length - 1];
      for (const [p, u, o] of [[run.pieces[0], 0, -1], [last, last.len, 1]]) {
        const F = (uu, v, y) => [p.ax + p.fx * uu + p.rx * v, y, p.az + p.fz * uu + p.rz * v];
        const s = Decks.yAt(p, u), x = p.ax + p.fx * u, z = p.az + p.fz * u, g = groundHeight(x, z), Fo = [p.fx * o, 0, p.fz * o];
        const hw = p.hw, iw = hw - D.railW, tw = hw - 0.18, open = p.ends && p.ends.includes(u);
        const bot = open ? s - D.thick : g;
        for (const sd of [-1, 1]) conc.quadOut(F(u, sd * hw, bot), F(u, sd * iw, bot), F(u, sd * tw, s + D.rail), F(u, sd * hw, s + D.rail), cRail, rmC, Fo);
        if (s - bot > 0.05) conc.quadOut(F(u, -iw, bot), F(u, iw, bot), F(u, iw, s), F(u, -iw, s), cSide, rmC, Fo);
        if (open) {
          const u1 = u + o * D.railW, b = Decks.rect(p, Math.min(u, u1), Math.max(u, u1), -iw, iw);
          conc.box(b.x0, b.x1, s, s + D.rail, b.z0, b.z1, cRail, rmC);
        }
      }
    }
    // the piers: a footing, a round column, the cap beam across under the deck
    for (const q of Decks.piers) {
      const p = Decks.pieces[q.piece];
      for (const sd of [-1, 1]) {
        const x = q.x + q.rx * D.pierOff * sd, z = q.z + q.rz * D.pierOff * sd, g = groundHeight(x, z);
        conc.box(x - 0.95, x + 0.95, g - 0.05, g + 0.3, z - 0.95, z + 0.95, cUnder, rmC);
        conc.cyl(x, z, D.pierR, D.pierR, g + 0.3, q.top - D.capH + 0.02, cConc, rmC, 16, false);
      }
      const b = Decks.rect(p, q.u - D.capW / 2, q.u + D.capW / 2, -D.pierOff - 1, D.pierOff + 1);
      conc.box(b.x0, b.x1, q.top - D.capH, q.top, b.z0, b.z1, cConc, rmC, true);
    }
    // ---- meshes: the road (asphalt), the concrete, the paint (never casting shadows, drawn over the road) ----
    const tex = (t, k) => { const c = t.clone(); c.repeat.set(1 / k, 1 / k); c.needsUpdate = true; return c; };
    const add = (b, mat, shadow) => {
      if (!b.p.length) return;
      const m = new THREE.Mesh(b.build(), mat);
      m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
      scene.add(m); this.meshes.push(m);
    };
    add(road, pbrMaterial({ key: 'hwyRoad', map: tex(Tex.asphalt_c, 3.5), normalMap: tex(Tex.asphalt_n, 3.5), ns: 0.6 }), true);
    // (plain light concrete, as on the Bay Line's viaduct: the concrete texture made it dark and blotchy)
    add(conc, pbrMaterial({ key: 'hwyConc', lampLit: true }), true);
    add(paint, pbrMaterial({ key: 'hwyPaint', mat: { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } }), false);
  },
};
