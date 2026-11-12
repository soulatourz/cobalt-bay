// ============================================================
// The estate, drawn: stone retaining walls under the terrace, the gated drive, a modern house (white
// stucco, a glass wall onto the terrace, a deep flat roof, warm wood floors), a furnished open-plan
// interior, the infinity pool and its deck, and a garage with a polished floor and a gym.
// ============================================================
const Estate = {
  init() {
    const E = EST, Y = E.y, FY = E.floorY;
    const fac = new FacadeBuilder(), ext = new PBRBuilder(), inn = new PBRBuilder(), lights = new PBRBuilder(), glassB = new PBRBuilder();
    const deck = new PBRBuilder(), wood = new PBRBuilder(), road = new PBRBuilder(), tile = new PBRBuilder(), rubber = new PBRBuilder();
    const plain = (wt, seed) => fArr(wt, 3, 3, seed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
    const stone = _c('#d8cdb8'), white = _c('#f4f2ec'), plaster = _c('#efebe3'), steel = _c('#2a2c30');
    const rmS = RM.stucco, rmM = RM.metal;
    // ---- terrace: retaining walls and the surface (with a hole for the pool) ----
    const W0 = (ax, az, bx, bz) => fac.wall(ax, az, bx, bz, -1, Y, stone, plain(7, 3));
    W0(E.x0, E.z1, E.dx0, E.z1); W0(E.dx1, E.z1, E.x1, E.z1); W0(E.x1, E.z1, E.x1, E.z0); W0(E.x1, E.z0, E.x0, E.z0); W0(E.x0, E.z0, E.x0, E.z1);
    const P0 = E.pool;
    const top = new GeoBuilder(), wcol = C(0xffffff);
    const rect = (x0, x1, z0, z1) => top.quad([x0, Y, z0], [x0, Y, z1], [x1, Y, z1], [x1, Y, z0], wcol);
    // (none under the garage: its floor sits only just above, and a big quad under it showed through)
    const GA = E.garage;
    rect(E.x0, GA.x0, E.z0, GA.z1); rect(GA.x1, E.x1, E.z0, GA.z1); rect(GA.x0, GA.x1, E.z0, GA.z0); rect(E.x0, E.x1, GA.z1, P0.z0);
    rect(E.x0, E.x1, P0.z1, E.z1); rect(E.x0, P0.x0, P0.z0, P0.z1); rect(P0.x1, E.x1, P0.z0, P0.z1);
    const tm = new THREE.Mesh(top.build(), World.groundMat); tm.receiveShadow = true; scene.add(tm);
    // stone paving: the pool deck, the motor court, a path to the front door
    const pave = _c('#f4ecdc');
    const prect = (x0, x1, z0, z1) => deck.quad([x0, Y + 0.02, z0], [x0, Y + 0.02, z1], [x1, Y + 0.02, z1], [x1, Y + 0.02, z0], pave, [0.7, 0], [x0, -z0], [x0, -z1], [x1, -z1], [x1, -z0]);
    prect(E.house.x0 - 2, E.house.x1 + 2, E.house.z1, P0.z0); prect(E.house.x0 - 2, P0.x0, P0.z0, P0.z1); prect(P0.x1, E.house.x1 + 2, P0.z0, P0.z1);
    prect(E.house.x0 - 2, E.house.x1 + 2, P0.z1, P0.z1 + 2.5);
    // (V64: the motor court itself is paved in 04zz_mansion.js)
    prect(E.house.x1 + 2, E.garage.x0, E.garage.z0, E.garage.z1);
    // the helipad: a dark disc on the motor court with a yellow edge, a white H in a circle, lights round the rim
    {
      const HP = E.pad, py = Y + 0.04, my = py + 0.015, paint = _c('#f4f2ec'), yel = _c('#f2c230');
      road.cyl(HP.x, HP.z, HP.r, HP.r, Y, py, _c('#55585e'), [0.85, 0], 56, true);
      const ring = (r0, r1, col) => { for (let k = 0; k < 56; k++) { const a0 = k / 56 * TAU, a1 = (k + 1) / 56 * TAU, P = (a, r) => [HP.x + Math.sin(a) * r, my, HP.z + Math.cos(a) * r]; ext.quadOut(P(a0, r0), P(a0, r1), P(a1, r1), P(a1, r0), col, RM.paint, [0, 1, 0]); } };
      ring(HP.r - 0.6, HP.r - 0.28, yel); ring(4.25, 4.55, paint);
      const flat = (x0, x1, z0, z1) => ext.quadOut([x0, my, z0], [x1, my, z0], [x1, my, z1], [x0, my, z1], paint, RM.paint, [0, 1, 0]);
      flat(HP.x - 1.65, HP.x - 1.0, HP.z - 2.2, HP.z + 2.2); flat(HP.x + 1.0, HP.x + 1.65, HP.z - 2.2, HP.z + 2.2); flat(HP.x - 1.0, HP.x + 1.0, HP.z - 0.32, HP.z + 0.32);
      for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * TAU, lx = HP.x + Math.sin(a) * (HP.r - 0.12), lz = HP.z + Math.cos(a) * (HP.r - 0.12); lights.box(lx - 0.07, lx + 0.07, py, py + 0.06, lz - 0.07, lz + 0.07, _c('#5aff80'), [0, 0]); }
    }
    // ---- the pool: tiled basin, infinity edge, lit water ----
    const pt = _c('#9fd4e4'), pf = _c('#7cc0d6'), PY = Y - 2.0;
    tile.quad([P0.x0, PY, P0.z0], [P0.x0, PY, P0.z1], [P0.x1, PY, P0.z1], [P0.x1, PY, P0.z0], pf, [0.3, 0]);
    tile.quadOut([P0.x0, PY, P0.z0], [P0.x1, PY, P0.z0], [P0.x1, Y, P0.z0], [P0.x0, Y, P0.z0], pt, [0.3, 0], [0, 0, 1]);
    tile.quadOut([P0.x0, PY, P0.z1], [P0.x1, PY, P0.z1], [P0.x1, Y - 0.1, P0.z1], [P0.x0, Y - 0.1, P0.z1], pt, [0.3, 0], [0, 0, -1]);
    tile.quadOut([P0.x0, PY, P0.z0], [P0.x0, PY, P0.z1], [P0.x0, Y, P0.z1], [P0.x0, Y, P0.z0], pt, [0.3, 0], [1, 0, 0]);
    tile.quadOut([P0.x1, PY, P0.z0], [P0.x1, PY, P0.z1], [P0.x1, Y, P0.z1], [P0.x1, Y, P0.z0], pt, [0.3, 0], [-1, 0, 0]);
    // the far edge: water spills over a dark stone lip into a catch trough
    ext.box(P0.x0 - 0.3, P0.x1 + 0.3, Y - 0.12, Y - 0.08, P0.z1, P0.z1 + 0.25, _c('#3a3c40'), [0.3, 0]);
    // coping on the other three sides
    ext.box(P0.x0 - 0.5, P0.x1 + 0.5, Y, Y + 0.05, P0.z0 - 0.5, P0.z0, _c('#ece6da'), RM.conc);
    ext.box(P0.x0 - 0.5, P0.x0, Y, Y + 0.05, P0.z0, P0.z1, _c('#ece6da'), RM.conc);
    ext.box(P0.x1, P0.x1 + 0.5, Y, Y + 0.05, P0.z0, P0.z1, _c('#ece6da'), RM.conc);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(P0.x1 - P0.x0, P0.z1 - P0.z0).rotateX(-Math.PI / 2), Mats.poolWater);
    water.position.set((P0.x0 + P0.x1) / 2, Y - 0.1, (P0.z0 + P0.z1) / 2); scene.add(water);
    // pool lights
    for (let x = P0.x0 + 4; x < P0.x1; x += 8) lights.box(x - 0.15, x + 0.15, Y - 0.7, Y - 0.5, P0.z0 + 0.01, P0.z0 + 0.05, _c('#bff4ff'), [0, 0]);
    // ---- glass balustrade along the terrace edges ----
    const rail = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2.5);
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n;
        const a = [lerp(ax, bx, t0), lerp(az, bz, t0)], b = [lerp(ax, bx, t1), lerp(az, bz, t1)];
        glassB.quad([a[0], Y + 0.06, a[1]], [b[0], Y + 0.06, b[1]], [b[0], Y + 1.1, b[1]], [a[0], Y + 1.1, a[1]], _c('#ffffff'), [0.05, 0]);
        ext.cyl(a[0], a[1], 0.03, 0.03, Y, Y + 1.12, steel, rmM, 5, false);
      }
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), sx = -dz / l * 0.035, sz = dx / l * 0.035;
      ext.quad([ax - sx, Y + 1.12, az - sz], [bx - sx, Y + 1.12, bz - sz], [bx + sx, Y + 1.12, bz + sz], [ax + sx, Y + 1.12, az + sz], steel, rmM);
      ext.quadOut([ax - sx, Y + 1.12, az - sz], [bx - sx, Y + 1.12, bz - sz], [bx + sx, Y + 1.12, bz + sz], [ax + sx, Y + 1.12, az + sz], steel, rmM, [0, 1, 0]);
    };
    const ei = 0.3;
    rail(E.x0 + ei, E.z1 - ei, E.dx0, E.z1 - ei); rail(E.dx1, E.z1 - ei, E.x1 - ei, E.z1 - ei);
    rail(E.x1 - ei, E.z1 - ei, E.x1 - ei, E.z0 + ei); rail(E.x0 + ei, E.z0 + ei, E.x1 - ei, E.z0 + ei); rail(E.x0 + ei, E.z0 + ei, E.x0 + ei, E.z1 - ei);
    // ---- the drive: across the verge, then up the ramp between concrete walls ----
    const dz0 = -HR, dzF = E.dzFlat, dzT = E.z1;
    const asph = _c('#ffffff');
    road.quad([E.dx0, CURB + 0.02, dzF], [E.dx0, CURB + 0.02, dz0], [E.dx1, CURB + 0.02, dz0], [E.dx1, CURB + 0.02, dzF], asph, [0.85, 0], [E.dx0, -dzF], [E.dx0, -dz0], [E.dx1, -dz0], [E.dx1, -dzF]);
    road.quad([E.dx0, Y, dzT], [E.dx0, CURB + 0.02, dzF], [E.dx1, CURB + 0.02, dzF], [E.dx1, Y, dzT], asph, [0.85, 0], [E.dx0, -dzT], [E.dx0, -dzF], [E.dx1, -dzF], [E.dx1, -dzT]);
    const rampY = z => lerp(CURB, Y, clamp((dzF - z) / (dzF - dzT), 0, 1));
    const conc = _c('#cfc9bd');
    const N = 12;
    for (let k = 0; k < N; k++) {
      const za = lerp(dzF, dzT, k / N), zb = lerp(dzF, dzT, (k + 1) / N), ya = rampY(za), yb = rampY(zb);
      for (const [x, nx] of [[E.dx0 - 0.4, -1], [E.dx1 + 0.4, 1]]) {
        // the embankment wall down to the ground, and a parapet above the drive
        ext.quadOut([x, 0, za], [x, 0, zb], [x, yb + 0.9, zb], [x, ya + 0.9, za], conc, RM.conc, [nx, 0, 0]);
        ext.quadOut([x - nx * 0.4, ya, za], [x - nx * 0.4, yb, zb], [x - nx * 0.4, yb + 0.9, zb], [x - nx * 0.4, ya + 0.9, za], conc, RM.conc, [-nx, 0, 0]);
        ext.quadOut([x, ya + 0.9, za], [x, yb + 0.9, zb], [x - nx * 0.4, yb + 0.9, zb], [x - nx * 0.4, ya + 0.9, za], conc.clone().multiplyScalar(1.05), RM.conc, [0, 1, 0]);
      }
      // lamps on the parapet
      if (k % 3 === 1) for (const x of [E.dx0 - 0.6, E.dx1 + 0.6]) lights.box(x - 0.12, x + 0.12, ya + 0.9, ya + 1.05, za - 0.12, za + 0.12, _c('#ffe6c0'), [0, 0]);
    }
    // the gate: stone pillars with lamps in the gap in the sound wall
    for (const x of [E.dx0 - 1.2, E.dx1 + 1.2]) {
      ext.box(x - 0.6, x + 0.6, CURB, CURB + 3.4, WALL_N - 0.6, WALL_N + 0.6, stone, RM.conc);
      ext.box(x - 0.7, x + 0.7, CURB + 3.4, CURB + 3.6, WALL_N - 0.7, WALL_N + 0.7, _c('#c8bca6'), RM.conc);
      lights.box(x - 0.18, x + 0.18, CURB + 3.6, CURB + 4.0, WALL_N - 0.18, WALL_N + 0.18, _c('#ffe2b0'), [0, 0]);
    }
    // the gate itself, slid open behind the wall
    for (let k = 0; k <= 10; k++) ext.box(E.dx1 + 1.6 + k * 0.4, E.dx1 + 1.65 + k * 0.4, CURB + 0.1, CURB + 2.4, WALL_N + 0.5, WALL_N + 0.56, steel, rmM);
    ext.box(E.dx1 + 1.6, E.dx1 + 5.7, CURB + 2.3, CURB + 2.4, WALL_N + 0.5, WALL_N + 0.56, steel, rmM);
    // ---- the house ----
    const Hh = E.house, CY = FY + 5.0, RY = FY + 5.6;
    // outside walls (north, west, east with the door), as stucco facade so they weather like everything else
    const wf = plain(0, 11);
    fac.wall(Hh.x1, Hh.z0, Hh.x0, Hh.z0, Y - 0.2, RY, white, wf);
    fac.wall(Hh.x0, Hh.z0, Hh.x0, Hh.z1, Y - 0.2, RY, white, wf);
    fac.wall(Hh.x1, Hh.z1, Hh.x1, -174, Y - 0.2, RY, white, wf);
    fac.wall(Hh.x1, -178, Hh.x1, Hh.z0, Y - 0.2, RY, white, wf);
    fac.wall(Hh.x1, -174, Hh.x1, -178, FY + 3.2, RY, white, wf);
    // the slab edge under the glass
    ext.box(Hh.x0, Hh.x1, Y, FY, Hh.z1 - 0.2, Hh.z1 + 0.05, _c('#d6d0c4'), RM.conc);
    // interior faces (plaster) of the outer walls and the bedroom partition
    const iq = (ax, az, bx, bz, y0, y1, out) => inn.quadOut([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], plaster, rmS, out);
    iq(Hh.x0 + 0.35, Hh.z0 + 0.35, Hh.x1 - 0.35, Hh.z0 + 0.35, FY, CY, [0, 0, 1]);
    iq(Hh.x0 + 0.35, Hh.z0 + 0.35, Hh.x0 + 0.35, Hh.z1 - 0.35, FY, CY, [1, 0, 0]);
    iq(Hh.x1 - 0.35, Hh.z0 + 0.35, Hh.x1 - 0.35, -178, FY, CY, [-1, 0, 0]); iq(Hh.x1 - 0.35, -174, Hh.x1 - 0.35, Hh.z1 - 0.35, FY, CY, [-1, 0, 0]);
    iq(Hh.x1 - 0.35, -178, Hh.x1 - 0.35, -174, FY + 3.2, CY, [-1, 0, 0]);
    inn.box(220, 220.3, FY, CY, Hh.z0, -184, plaster, rmS); inn.box(220, 220.3, FY, CY, -180, Hh.z1 - 0.3, plaster, rmS); inn.box(220, 220.3, FY + 2.6, CY, -184, -180, plaster, rmS);
    // the front door: tall pivot door in dark wood, standing open
    ext.box(Hh.x1 - 0.1, Hh.x1 + 0.05, FY, FY + 3.1, -178, -177.8, _c('#3a2a1e'), RM.wood);
    { const c = Math.cos(0.9), s = Math.sin(0.9); wood.quadOut([Hh.x1 - 0.2, FY, -177.6], [Hh.x1 - 0.2 - 1.8 * s, FY, -177.6 + 1.8 * c], [Hh.x1 - 0.2 - 1.8 * s, FY + 3.0, -177.6 + 1.8 * c], [Hh.x1 - 0.2, FY + 3.0, -177.6], _c('#5a3c26'), RM.wood, [c, 0, s]); }
    // floor: warm oak, and the step down outside
    wood.quad([Hh.x0 + 0.3, FY, Hh.z0 + 0.3], [Hh.x0 + 0.3, FY, Hh.z1], [Hh.x1 - 0.3, FY, Hh.z1], [Hh.x1 - 0.3, FY, Hh.z0 + 0.3], _c('#ffffff'), [0.32, 0], [Hh.x0, -Hh.z0], [Hh.x0, -Hh.z1], [Hh.x1, -Hh.z1], [Hh.x1, -Hh.z0]);
    // ceiling, and the roof with deep overhangs (a wood soffit over the terrace)
    // (all but the opening over the stairs: the roof is a floor now, upstairs and the terrace)
    const WL = E.well, ceil = (x0, x1, z0, z1) => inn.quadOut([x0, CY, z0], [x1, CY, z0], [x1, CY, z1], [x0, CY, z1], _c('#f6f4ef'), rmS, [0, -1, 0]);
    ceil(Hh.x0, WL.x0, Hh.z0, Hh.z1); ceil(WL.x1, Hh.x1, Hh.z0, Hh.z1); ceil(WL.x0, WL.x1, Hh.z0, WL.z0); ceil(WL.x0, WL.x1, WL.z1, Hh.z1);
    const ov = { n: 0.8, s: 4.2, w: 1.2, e: 1.6 };
    ext.box(Hh.x0 - ov.w, WL.x0, CY + 0.05, RY, Hh.z0 - ov.n, Hh.z1 + ov.s, white, RM.paint); ext.box(WL.x1, Hh.x1 + ov.e, CY + 0.05, RY, Hh.z0 - ov.n, Hh.z1 + ov.s, white, RM.paint);
    ext.box(WL.x0, WL.x1, CY + 0.05, RY, Hh.z0 - ov.n, WL.z0, white, RM.paint); ext.box(WL.x0, WL.x1, CY + 0.05, RY, WL.z1, Hh.z1 + ov.s, white, RM.paint);
    wood.quadOut([Hh.x0 - ov.w, CY + 0.04, Hh.z1], [Hh.x1 + ov.e, CY + 0.04, Hh.z1], [Hh.x1 + ov.e, CY + 0.04, Hh.z1 + ov.s], [Hh.x0 - ov.w, CY + 0.04, Hh.z1 + ov.s], _c('#a87850'), RM.wood, [0, -1, 0]);
    // the upper floor: a long white box with a ribbon of glass, set back on the roof
    const up = E.up;
    const uf = fArr(0, 3.8, 2.4, 21, 1, 0.52, 0.28, 0.05, RY, 0, 1, 0, 4, 2, 0, -1);
    fac.wall(up.x1, up.z1, up.x1, up.z0, RY, RY + 4.2, white, uf);
    fac.wall(up.x1, up.z0, up.x0, up.z0, RY, RY + 4.2, white, plain(0, 12));
    fac.wall(up.x0, up.z0, up.x0, -186.5, RY, RY + 4.2, white, plain(0, 13)); fac.wall(up.x0, -183.5, up.x0, up.z1, RY, RY + 4.2, white, plain(0, 14));
    fac.wall(up.x0, -186.5, up.x0, -183.5, RY + 2.7, RY + 4.2, white, plain(0, 15));
    ext.box(up.x0 - 0.8, up.x1 + 0.8, RY + 4.2, RY + 4.7, up.z0 - 0.8, up.z1 + 2.4, white, RM.paint);
    // glass wall on the terrace side: tall panes in thin black frames, two of them slid open
    const gz = Hh.z1 - 0.15;
    for (let x = Hh.x0 + 0.35; x < Hh.x1 - 0.4; x += 2.5) {
      const x1 = Math.min(x + 2.5, Hh.x1 - 0.35);
      const open = (x >= 235.5 && x < 240) || (x >= 257.5 && x < 262);
      ext.box(x - 0.04, x + 0.04, FY, CY, gz - 0.06, gz + 0.06, steel, rmM);
      if (!open) glassB.quad([x, FY, gz], [x1, FY, gz], [x1, CY, gz], [x, CY, gz], _c('#ffffff'), [0.04, 0]);
      else glassB.quad([x - 2.4, FY, gz - 0.12], [x1 - 2.4, FY, gz - 0.12], [x1 - 2.4, CY, gz - 0.12], [x - 2.4, CY, gz - 0.12], _c('#ffffff'), [0.04, 0]);
    }
    ext.box(Hh.x0, Hh.x1, CY - 0.08, CY, gz - 0.06, gz + 0.06, steel, rmM);
    // bedroom window in the west wall... the bedroom looks out over the terrace through the glass too
    // ---- furniture ----
    this.furniture(inn, wood, lights, FY);
    this.upstairs(inn, wood, lights, glassB, ext, deck, steel, rmS, plaster, white);
    // ---- the garage ----
    const G = E.garage, GY = Y + 6.5;
    const gw = plain(3, 31), gc = _c('#ece8e0');
    fac.wall(G.x1, G.z0, G.x0, G.z0, Y - 0.2, GY, gc, gw);
    fac.wall(G.x0, G.z0, G.x0, G.z1, Y - 0.2, GY, gc, gw);
    fac.wall(G.x1, G.z1, G.x1, G.z0, Y - 0.2, GY, gc, gw);
    let gx = G.x0;
    for (const [a, b] of E.doors) {
      fac.wall(gx, G.z1, a, G.z1, Y - 0.2, GY, gc, gw);
      fac.wall(a, G.z1, b, G.z1, Y + 4.0, GY, gc, gw);
      // the roller door, rolled up in its housing
      ext.box(a, b, Y + 3.6, Y + 4.0, G.z1 - 0.6, G.z1 - 0.1, _c('#5a5e64'), rmM);
      ext.box(a - 0.1, a, Y, Y + 4.0, G.z1 - 0.5, G.z1, steel, rmM); ext.box(b, b + 0.1, Y, Y + 4.0, G.z1 - 0.5, G.z1, steel, rmM);
      gx = b;
    }
    fac.wall(gx, G.z1, G.x1, G.z1, Y - 0.2, GY, gc, gw);
    ext.box(G.x0 - 0.6, G.x1 + 0.6, GY, GY + 0.5, G.z0 - 0.6, G.z1 + 1.8, white, RM.paint);
    const giq = (ax, az, bx, bz, out) => inn.quadOut([ax, Y, az], [bx, Y, bz], [bx, GY - 0.3, bz], [ax, GY - 0.3, az], _c('#e9e6e0'), rmS, out);
    giq(G.x0 + 0.4, G.z0 + 0.4, G.x1 - 0.4, G.z0 + 0.4, [0, 0, 1]); giq(G.x0 + 0.4, G.z0 + 0.4, G.x0 + 0.4, G.z1 - 0.4, [1, 0, 0]); giq(G.x1 - 0.4, G.z0 + 0.4, G.x1 - 0.4, G.z1 - 0.4, [-1, 0, 0]);
    gx = G.x0 + 0.4;
    for (const [a, b] of E.doors) { giq(gx, G.z1 - 0.4, a, G.z1 - 0.4, [0, 0, -1]); inn.quadOut([a, Y + 4.0, G.z1 - 0.4], [b, Y + 4.0, G.z1 - 0.4], [b, GY - 0.3, G.z1 - 0.4], [a, GY - 0.3, G.z1 - 0.4], _c('#e9e6e0'), rmS, [0, 0, -1]); gx = b; }
    giq(gx, G.z1 - 0.4, G.x1 - 0.4, G.z1 - 0.4, [0, 0, -1]);
    inn.quadOut([G.x0, GY - 0.3, G.z0], [G.x1, GY - 0.3, G.z0], [G.x1, GY - 0.3, G.z1], [G.x0, GY - 0.3, G.z1], _c('#f2f0ea'), rmS, [0, -1, 0]);
    // polished concrete floor, painted bays, LED strips overhead
    const gf = new PBRBuilder();
    gf.quad([G.x0, Y + 0.015, G.z0], [G.x0, Y + 0.015, G.z1], [G.x1, Y + 0.015, G.z1], [G.x1, Y + 0.015, G.z0], _c('#c8c6c2'), [0.18, 0], [G.x0, -G.z0], [G.x0, -G.z1], [G.x1, -G.z1], [G.x1, -G.z0]);
    for (const [bx, bz] of E.bays) for (const sx of [-2.9, 2.9]) inn.box(bx + sx - 0.06, bx + sx + 0.06, Y + 0.02, Y + 0.03, bz - 3.2, bz + 3.2, _c('#f2c230'), [0.6, 0]);
    for (let x = G.x0 + 6; x < G.x1 - 2; x += 5.5) lights.box(x - 0.08, x + 0.08, GY - 0.36, GY - 0.3, G.z0 + 2, G.z1 - 2, _c('#f4f8ff'), [0, 0]);
    // the gym: rubber floor, mirror wall, a treadmill, a flat bench in a rack, a heavy bag, dumbbells. The parts
    // that move when you train (the belt, the barbell, the bag) are their own meshes: see gymKit()
    rubber.quad([G.x0 + 0.4, Y + 0.03, G.z0 + 0.4], [G.x0 + 0.4, Y + 0.03, -228], [303, Y + 0.03, -228], [303, Y + 0.03, G.z0 + 0.4], _c('#2a2c2e'), [0.9, 0]);
    inn.box(G.x0 + 0.4, G.x0 + 0.45, Y + 0.3, Y + 2.6, -249, -230, _c('#d8e0e4'), [0.02, 1.0]);
    const blk = _c('#151617'), chrome = _c('#c8ccd0'), grey = _c('#3a3c40');
    const GK = E.gymKit;
    // treadmill: a deck on a low frame, side rails, two uprights up to the console and its handrails
    {
      const T = GK.tread, x0 = T.x - 0.65, x1 = T.x + 0.65;
      inn.box(x0, x1, Y, Y + 0.19, T.z0, T.z1, blk, rmM);
      inn.box(x0, x0 + 0.15, Y + 0.19, Y + 0.24, T.z0, T.z1, grey, rmM); inn.box(x1 - 0.15, x1, Y + 0.19, Y + 0.24, T.z0, T.z1, grey, rmM);
      for (const ux of [x0 + 0.07, x1 - 0.07]) {
        inn.box(ux - 0.05, ux + 0.05, Y + 0.19, Y + 1.32, T.z0 + 0.05, T.z0 + 0.15, blk, rmM);
        inn.box(ux - 0.03, ux + 0.03, Y + 1.0, Y + 1.06, T.z0 + 0.1, T.z0 + 0.7, chrome, rmM);
      }
      inn.box(x0 + 0.02, x1 - 0.02, Y + 1.28, Y + 1.45, T.z0 - 0.02, T.z0 + 0.3, blk, rmM);
      lights.quad([T.x - 0.32, Y + 1.31, T.z0 + 0.305], [T.x + 0.32, Y + 1.31, T.z0 + 0.305], [T.x + 0.32, Y + 1.42, T.z0 + 0.305], [T.x - 0.32, Y + 1.42, T.z0 + 0.305], _c('#3aa8ff'), [0, 0]);
    }
    // a flat bench (the pad, a steel spine, feet) in a rack with two uprights and J-hooks at the head end
    {
      const B = GK.bench, bz0 = B.z - 0.6, bz1 = B.z + 0.6;
      inn.box(B.x - 0.17, B.x + 0.17, Y + 0.37, Y + 0.46, bz0, bz1, blk, [0.55, 0]);
      inn.box(B.x - 0.05, B.x + 0.05, Y + 0.08, Y + 0.37, bz0 + 0.2, bz1 - 0.2, chrome, rmM);
      for (const fz of [bz0 + 0.2, bz1 - 0.2]) inn.box(B.x - 0.3, B.x + 0.3, Y, Y + 0.08, fz - 0.05, fz + 0.05, blk, rmM);
      for (const sx of [-0.78, 0.78]) {
        const ux = B.x + sx, uz = B.rackZ;
        inn.box(ux - 0.04, ux + 0.04, Y, Y + 1.55, uz - 0.04, uz + 0.04, blk, rmM);
        inn.box(ux - 0.06, ux + 0.06, Y, Y + 0.04, uz - 0.45, uz + 0.35, blk, rmM);
        inn.box(ux - 0.035, ux + 0.035, B.barY - 0.07, B.barY - 0.02, uz - 0.14, uz - 0.03, chrome, rmM);
        inn.box(ux - 0.035, ux + 0.035, B.barY - 0.07, B.barY + 0.04, uz - 0.16, uz - 0.13, chrome, rmM);
      }
      inn.box(B.x - 0.82, B.x + 0.82, Y + 1.5, Y + 1.55, B.rackZ - 0.04, B.rackZ + 0.04, blk, rmM);
    }
    // the dumbbell rack against the mirror
    inn.box(294.4, 295.4, Y, Y + 1.6, -239, -232, blk, rmM);
    for (let k = 0; k < 8; k++) for (const yy of [Y + 0.45, Y + 1.05]) inn.cyl(294.9, -238.5 + k * 0.85, 0.11, 0.11, yy, yy + 0.18, k % 2 ? blk : chrome, rmM, 8, true);
    // where the heavy bag hangs from: a steel plate on the ceiling
    inn.box(GK.bag.x - 0.2, GK.bag.x + 0.2, GY - 0.34, GY - 0.3, GK.bag.z - 0.2, GK.bag.z + 0.2, blk, rmM);
    // ---- outdoor furniture: loungers and umbrellas by the pool, a fire pit, string lights ----
    for (let k = 0; k < 6; k++) {
      const x = P0.x0 + 4 + k * 3.2, z = P0.z0 - 3.5;
      ext.box(x - 0.4, x + 0.4, Y, Y + 0.35, z - 1.0, z + 1.0, _c('#f2f0ea'), RM.paint);
      ext.quadOut([x - 0.4, Y + 0.35, z - 1.0], [x + 0.4, Y + 0.35, z - 1.0], [x + 0.4, Y + 0.9, z - 1.6], [x - 0.4, Y + 0.9, z - 1.6], _c('#f2f0ea'), RM.paint, [0, 1, 1]);
    }
    for (const x of [P0.x0 + 7, P0.x0 + 19]) {
      ext.cyl(x, P0.z0 - 6.2, 0.04, 0.04, Y, Y + 2.6, _c('#c8c0b0'), RM.wood, 5, false);
      ext.cyl(x, P0.z0 - 6.2, 1.6, 0.05, Y + 2.3, Y + 2.8, _c('#f2ece0'), RM.fabric, 10, false);
    }
    ext.cyl(279, -150, 1.0, 1.0, Y, Y + 0.4, _c('#5a5650'), RM.conc, 14, true);
    this.fireAt = { x: 279, y: Y + 0.45, z: -150 };
    // ---- meshes ----
    const add = (pb, mat, shadow = true) => { if (!pb.p.length && !(pb.count)) return null; const m = new THREE.Mesh(pb.build(), mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };
    add(fac, Facade.mat);
    add(ext, pbrMaterial({ key: 'estX', lampLit: false }));
    this.intMat = pbrMaterial({ key: 'estI', mat: { envMapIntensity: 0.55 } });
    const ilight = this.intLight = { value: 0 };
    const baseIB = this.intMat.onBeforeCompile;
    this.intMat.onBeforeCompile = sh => { baseIB(sh); sh.uniforms.uIntL = ilight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIntL;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.6) * uIntL;'); };
    this.intMat.customProgramCacheKey = () => 'estInt';
    add(inn, this.intMat);
    const woodTex = makeWoodTexture();
    const wm = this.woodMat = pbrMaterial({ key: 'estW', map: woodTex, mat: { envMapIntensity: 0.6 } });
    woodTex.repeat.set(0.5, 0.5);
    const baseW = wm.onBeforeCompile;
    wm.onBeforeCompile = sh => { baseW(sh); sh.uniforms.uIntL = ilight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIntL;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.6) * uIntL;'); };
    wm.customProgramCacheKey = () => 'estWood';
    add(wood, wm);
    const dm = pbrMaterial({ key: 'estD', map: Tex.concrete_c.clone(), lampLit: false });
    dm.map.repeat.set(1 / 2.5, 1 / 2.5); dm.map.needsUpdate = true;
    add(deck, dm, false);
    const rm = pbrMaterial({ key: 'estR', map: Tex.asphalt_c.clone(), normalMap: Tex.asphalt_n.clone(), ns: 0.6 });
    rm.map.repeat.set(1 / 3.5, 1 / 3.5); rm.normalMap.repeat.set(1 / 3.5, 1 / 3.5); rm.map.needsUpdate = rm.normalMap.needsUpdate = true;
    add(road, rm, false);
    add(tile, pbrMaterial({ key: 'estT' }), false);
    add(rubber, this.intMat, false);
    const gm = pbrMaterial({ key: 'estG', mat: { envMapIntensity: 0.9 } });
    add(gf, gm, false);
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x222222 });
    add(lights, this.glowMat, false);
    const glass = new THREE.MeshStandardMaterial({ color: 0x1c2a30, transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false, vertexColors: true });
    const gmesh = add(glassB, glass, false); if (gmesh) gmesh.renderOrder = 2;
    // party lights (hidden until there's a party): coloured pools that sweep the dance floor
    this.partyGroup = new THREE.Group(); this.partyGroup.visible = false; scene.add(this.partyGroup);
    const spotTex = Tex.pool;
    this.spots = [];
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spotTex, color: [0xff2a8a, 0x2a8aff, 0x8a2aff, 0x2affb0, 0xffa020, 0xff2a2a][k], transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
      m.position.y = FY + 0.02; this.partyGroup.add(m); this.spots.push(m);
    }
    // a glitter ball over the dance floor
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.15, flatShading: true }));
    ball.position.set(248, CY - 0.9, -176); this.partyGroup.add(ball); this.ball = ball;
    { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.9), new THREE.MeshBasicMaterial({ color: 0x111111 })); c.position.set(248, CY - 0.45, -176); this.partyGroup.add(c); }
    // the glitter ball's flecks of light, wheeling slowly round the floor and the walls
    { const R = mulberry32(808), pts = [], by = CY - 0.9;
      for (let i = 0; i < 420; i++) { const a = R() * TAU, onFloor = R() < 0.6, r = onFloor ? 1.5 + R() * 11 : 10 + R() * 2; pts.push(Math.cos(a) * r, onFloor ? FY + 0.03 - by : (R() * (CY - FY - 0.6) + 0.3 + FY - by), Math.sin(a) * r); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const fleck = this.flecks = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.11, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g2 = c.getContext('2d'), rg = g2.createRadialGradient(16, 16, 1, 16, 16, 16); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = rg; g2.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      fleck.position.set(248, by, -176); fleck.frustumCulled = false; this.partyGroup.add(fleck); }
    this.gymKit(GY);
    {
      const UY = E.UY;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0c0c0e }));
      scr.position.set(238.48, UY + 2.05, -185.5); scene.add(scr); this.screen = scr;
      const T = E.tub;
      const wm = new THREE.MeshStandardMaterial({ color: 0x3ac8d8, emissive: 0x0a5a68, emissiveIntensity: 0.4, transparent: true, opacity: 0.78, roughness: 0.05, metalness: 0.1, depthWrite: false });
      const wtr = new THREE.Mesh(new THREE.CircleGeometry(T.r - 0.18, 40).rotateX(-Math.PI / 2), wm);
      wtr.position.set(T.x, UY + 0.66, T.z); wtr.renderOrder = 2; scene.add(wtr); this.tubWater = wtr;
    }
  },
  // the gym's moving parts: the treadmill belt (its stripes scroll when it runs), the barbell (on the rack's hooks
  // until you lift it), the heavy bag on its chain (it swings when you hit it)
  gymKit(GY) {
    const GK = EST.gymKit, Y = EST.y;
    const steel = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.9, roughness: 0.28, envMapIntensity: 0.9 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x18191b, metalness: 0.35, roughness: 0.55 });
    // the belt
    {
      const c = document.createElement('canvas'); c.width = 16; c.height = 64;
      const g = c.getContext('2d'); g.fillStyle = '#26282b'; g.fillRect(0, 0, 16, 64); g.fillStyle = '#34373b'; for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 16, 2);
      const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 3); tex.colorSpace = THREE.SRGBColorSpace;
      const T = GK.tread, L = T.z1 - T.z0 - 0.2;
      const belt = new THREE.Mesh(new THREE.PlaneGeometry(1.0, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }));
      belt.position.set(T.x, Y + 0.195, (T.z0 + T.z1) / 2); belt.receiveShadow = true;
      scene.add(belt); this.belt = belt; this.beltTex = tex; this.beltL = L;
    }
    // the barbell: a bar with sleeves and collars, two big plates a side
    {
      const bb = new THREE.Group(), rot = g => g.rotateZ(Math.PI / 2);
      bb.add(new THREE.Mesh(rot(new THREE.CylinderGeometry(0.014, 0.014, 1.32, 10)), steel));
      for (const s of [-1, 1]) {
        const sl = new THREE.Mesh(rot(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 10)), steel); sl.position.x = s * 0.87; bb.add(sl);
        const col = new THREE.Mesh(rot(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12)), steel); col.position.x = s * 0.66; bb.add(col);
        for (const [dx, r] of [[0.71, 0.225], [0.77, 0.225], [0.83, 0.16]]) { const pl = new THREE.Mesh(rot(new THREE.CylinderGeometry(r, r, 0.05, 28)), iron); pl.position.x = s * dx; pl.castShadow = true; bb.add(pl); }
      }
      bb.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
      scene.add(bb); this.barbell = bb;
      this.rackBar();
    }
    // the heavy bag: a chain to a swivel, four straps, the bag (it pivots at the ceiling)
    {
      const B = GK.bag, top = GY - 0.34, bagTop = Y + 1.9, bagBot = Y + 0.65;
      const piv = new THREE.Group(); piv.position.set(B.x, top, B.z);
      const leather = new THREE.MeshStandardMaterial({ color: 0x7a1717, roughness: 0.62, metalness: 0.05 });
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, top - bagTop - 0.25, 5), steel); chain.position.y = -(top - bagTop - 0.25) / 2; piv.add(chain);
      for (let k = 0; k < 4; k++) {
        const a = k / 4 * TAU + 0.785, sx = Math.sin(a) * 0.2, sz = Math.cos(a) * 0.2, y0 = -(top - bagTop - 0.25), y1 = -(top - bagTop);
        const dir = new THREE.Vector3(sx, y1 - y0, sz), L = dir.length(), st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L, 4), iron);
        st.position.set(sx / 2, (y0 + y1) / 2, sz / 2); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        piv.add(st);
      }
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.27, bagTop - bagBot, 20), leather); body.position.y = -(top - (bagTop + bagBot) / 2); body.castShadow = true; body.receiveShadow = true; piv.add(body);
      const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.06, 20), iron); capT.position.y = -(top - bagTop) + 0.03; piv.add(capT);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.12, 20), iron); band.position.y = -(top - (bagTop + bagBot) / 2) + 0.25; piv.add(band);
      scene.add(piv);
      this.bag = piv; this.bagSw = { x: 0, z: 0, vx: 0, vz: 0 };
    }
  },
  rackBar() { const B = EST.gymKit.bench; this.barbell.position.set(B.x, B.barY, B.rackZ - 0.085); this.barbell.rotation.set(0, 0, 0); },
  // a punch landing: the bag swings away from the hit (and settles on its chain like a pendulum)
  hitBag(dx, dz, k) { const S = this.bagSw; S.vx += dx * k; S.vz += dz * k; },
  runBelt(dt, speed) { if (this.beltTex) this.beltTex.offset.y = (this.beltTex.offset.y + speed * dt / this.beltL * 3) % 1; },
  updateGym(dt) {
    const S = this.bagSw;
    if (S) {
      // a 2.3 m pendulum, well damped
      S.vx += (-S.x * 4.3 - S.vx * 1.4) * dt; S.vz += (-S.z * 4.3 - S.vz * 1.4) * dt;
      S.x += S.vx * dt; S.z += S.vz * dt;
      this.bag.rotation.set(-S.z, 0, S.x);
    }
  },
  // ---- upstairs: the stairs, the upper storey (a lounge with a cinema screen, the master bedroom), the roof terrace ----
  upstairs(inn, wood, lights, glassB, ext, deck, steel, rmS, plaster, white) {
    const E = EST, FY = E.floorY, UY = E.UY, U = E.up, S = E.stair, WL = E.well, R = E.roof, rmM = RM.metal, fab = RM.fabric;
    const walnut = _c('#5a3c26'), oak = _c('#ffffff'), teak = _c('#b07a52'), blk = _c('#1a1a1c'), cream = _c('#e8e2d6'), char = _c('#3a3c40'), stone = _c('#d8cdb8');
    // the stairs: oak treads on a white body, a step every 18 cm or so, between white walls topped with glass
    const n = Math.round((UY - FY) / 0.18), run = (S.zLo - S.zHi) / n, rise = (UY - FY) / n;
    for (let k = 0; k < n; k++) {
      const za = S.zLo - k * run, zb = za - run, y = FY + (k + 1) * rise;
      inn.box(S.x0, S.x1, FY, y - 0.04, zb, za, plaster, rmS);
      wood.box(S.x0, S.x1, y - 0.04, y, zb - 0.025, za, oak, RM.wood);
    }
    for (const [xo, out] of [[S.x0 - 0.2, -1], [S.x1 + 0.2, 1]]) {
      inn.triOut([xo, FY, S.zLo], [xo, FY, S.zHi], [xo, UY, S.zHi], plaster, rmS, [out, 0, 0]);
      inn.quadOut([xo, FY, S.zHi], [xo - out * 0.2, FY, S.zHi], [xo - out * 0.2, UY, S.zHi], [xo, UY, S.zHi], plaster, rmS, [0, 0, -1]);
      const xg = xo - out * 0.1;
      glassB.quad([xg, FY + 0.05, S.zLo], [xg, UY + 0.05, S.zHi], [xg, UY + 1.0, S.zHi], [xg, FY + 1.0, S.zLo], _c('#ffffff'), [0.04, 0]);
      // the handrail: short steel pieces along the slope
      for (let k = 0; k < 12; k++) {
        const z0 = S.zLo - (S.zLo - S.zHi) * k / 12, z1 = S.zLo - (S.zLo - S.zHi) * (k + 1) / 12, y0 = lerp(FY, UY, k / 12) + 1.0, y1 = lerp(FY, UY, (k + 1) / 12) + 1.0;
        inn.quadOut([xg - 0.03, y0, z0], [xg + 0.03, y0, z0], [xg + 0.03, y1, z1], [xg - 0.03, y1, z1], steel, rmM, [0, 1, 0]);
      }
    }
    // the opening's edges, and glass round it upstairs (open where the stairs arrive)
    const CY = FY + 5.0;
    inn.quadOut([WL.x0, CY, WL.z1], [WL.x1, CY, WL.z1], [WL.x1, UY, WL.z1], [WL.x0, UY, WL.z1], plaster, rmS, [0, 0, -1]);
    inn.quadOut([WL.x1, CY, WL.z0], [WL.x1, CY, WL.z1], [WL.x1, UY, WL.z1], [WL.x1, UY, WL.z0], plaster, rmS, [-1, 0, 0]);
    inn.quadOut([WL.x0, CY, WL.z0], [WL.x0, CY, WL.z1], [WL.x0, UY, WL.z1], [WL.x0, UY, WL.z0], plaster, rmS, [1, 0, 0]);
    for (const [ax, az, bx, bz] of [[WL.x0, WL.z0, WL.x0, WL.z1], [WL.x1, WL.z0, WL.x1, WL.z1], [WL.x0, WL.z1, WL.x1, WL.z1]]) {
      glassB.quad([ax, UY, az], [bx, UY, bz], [bx, UY + 1.05, bz], [ax, UY + 1.05, az], _c('#ffffff'), [0.04, 0]);
      inn.box(Math.min(ax, bx) - 0.03, Math.max(ax, bx) + 0.03, UY + 1.02, UY + 1.08, Math.min(az, bz) - 0.03, Math.max(az, bz) + 0.03, steel, rmM);
    }
    // ---- the upper storey: oak floor round the opening, plaster walls, a ceiling of recessed lights ----
    const fq = (b, x0, x1, z0, z1, y, col) => b.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col, [0.32, 0], [x0, -z0], [x0, -z1], [x1, -z1], [x1, -z0]);
    // (just above the roof's own top, which runs underneath)
    const OY = UY + 0.02;
    fq(wood, U.x0 + 0.3, WL.x0, U.z0 + 0.3, U.z1, OY, oak); fq(wood, WL.x1, U.x1 - 0.3, U.z0 + 0.3, U.z1, OY, oak);
    fq(wood, WL.x0, WL.x1, U.z0 + 0.3, WL.z0, OY, oak); fq(wood, WL.x0, WL.x1, WL.z1, U.z1, OY, oak);
    const TY = UY + 3.85;
    const iw = (ax, az, bx, bz, y0, y1, out) => inn.quadOut([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], plaster, rmS, out);
    iw(U.x0 + 0.35, U.z0 + 0.35, U.x1 - 0.35, U.z0 + 0.35, UY, TY, [0, 0, 1]);
    iw(U.x1 - 0.35, U.z0 + 0.35, U.x1 - 0.35, U.z1 - 0.2, UY, TY, [-1, 0, 0]);
    iw(U.x0 + 0.35, U.z0 + 0.35, U.x0 + 0.35, -186.5, UY, TY, [1, 0, 0]); iw(U.x0 + 0.35, -183.5, U.x0 + 0.35, U.z1 - 0.2, UY, TY, [1, 0, 0]);
    iw(U.x0 + 0.35, -186.5, U.x0 + 0.35, -183.5, UY + 2.7, TY, [1, 0, 0]);
    inn.box(U.x0 - 0.02, U.x0 + 0.37, UY + 2.62, UY + 2.7, -186.5, -183.5, steel, rmM);
    inn.quadOut([U.x0, TY, U.z0], [U.x1, TY, U.z0], [U.x1, TY, U.z1], [U.x0, TY, U.z1], _c('#f6f4ef'), rmS, [0, -1, 0]);
    for (let x = 241; x < 289; x += 4) for (const z of [-191.5, -186, -180.5]) lights.box(x - 0.11, x + 0.11, TY - 0.02, TY - 0.005, z - 0.11, z + 0.11, _c('#fff0d8'), [0, 0]);
    // the glass front, floor to ceiling, the sliding door at 270-273 standing open
    const gz = U.z1 - 0.15;
    for (let x = U.x0 + 0.35; x < U.x1 - 0.4; x += 2.6) {
      const x1 = Math.min(x + 2.6, U.x1 - 0.35);
      ext.box(x - 0.04, x + 0.04, UY, TY, gz - 0.06, gz + 0.06, steel, rmM);
      if (x1 <= 270 || x >= 273) glassB.quad([x, UY, gz], [x1, UY, gz], [x1, TY, gz], [x, TY, gz], _c('#ffffff'), [0.04, 0]);
      else { glassB.quad([Math.max(x, 270) - 2.0, UY, gz - 0.12], [Math.max(x, 270) + 0.8, UY, gz - 0.12], [Math.max(x, 270) + 0.8, TY, gz - 0.12], [Math.max(x, 270) - 2.0, TY, gz - 0.12], _c('#ffffff'), [0.04, 0]); if (x < 270) glassB.quad([x, UY, gz], [270, UY, gz], [270, TY, gz], [x, TY, gz], _c('#ffffff'), [0.04, 0]); if (x1 > 273) glassB.quad([273, UY, gz], [x1, UY, gz], [x1, TY, gz], [273, TY, gz], _c('#ffffff'), [0.04, 0]); }
    }
    ext.box(U.x0, U.x1, TY - 0.06, TY + 0.06, gz - 0.06, gz + 0.06, steel, rmM);
    ext.box(U.x0, U.x1, UY + 3.9, UY + 4.2, U.z1 - 0.3, U.z1, white, RM.paint);
    // ---- the master bedroom: a king bed against the north wall, nightstands and lamps, a bench, a rug, the
    // wardrobe along the east wall, an armchair by the glass ----
    inn.box(276.6, 279.4, UY, UY + 0.32, -193.65, -191.0, walnut, RM.wood);
    inn.box(276.75, 279.25, UY + 0.32, UY + 0.6, -193.5, -191.15, _c('#f4f2ee'), fab);
    inn.box(276.7, 279.3, UY + 0.55, UY + 0.66, -192.5, -191.1, _c('#2a3a4a'), fab);
    for (const x of [277.4, 278.6]) inn.box(x - 0.5, x + 0.5, UY + 0.6, UY + 0.85, -193.4, -192.9, _c('#ffffff'), fab);
    inn.box(276.4, 279.6, UY + 0.32, UY + 1.55, -193.65, -193.45, walnut, RM.wood);
    for (const x of [276.0, 280.0]) { inn.box(x - 0.38, x + 0.38, UY, UY + 0.55, -193.6, -192.9, walnut, RM.wood); lights.box(x - 0.14, x + 0.14, UY + 0.55, UY + 0.9, -193.4, -193.1, _c('#ffd8a0'), [0, 0]); }
    inn.box(277, 279, UY, UY + 0.45, -190.7, -190.2, cream, fab);
    inn.box(274.5, 281.5, UY, UY + 0.01, -191.2, -185.5, _c('#8a7e70'), fab);
    inn.box(288.9, 289.65, UY, UY + 2.3, -193.2, -185.8, _c('#e8e4dc'), RM.paint);
    for (let z = -192.6; z < -185.9; z += 1.2) inn.box(288.88, 288.9, UY + 0.1, UY + 2.2, z - 0.005, z + 0.005, _c('#b8b2a8'), RM.paint);
    inn.box(283.4, 284.6, UY, UY + 0.42, -180.3, -179.1, cream, fab); inn.box(283.4, 284.6, UY + 0.42, UY + 0.95, -180.3, -180.0, cream, fab);
    inn.cyl(285.4, -179.7, 0.3, 0.3, UY, UY + 0.5, walnut, RM.wood, 12, true);
    // ---- the lounge: a cinema screen on the west wall (it comes on for a movie), a long sofa facing it, a low
    // table, a rug; a bar cart; plants ----
    inn.box(238.35, 238.47, UY + 0.75, UY + 3.35, -189.6, -181.4, blk, [0.3, 0.2]);
    inn.box(245.4, 246.6, UY, UY + 0.42, -189.6, -181.4, char, fab);
    inn.box(246.2, 246.75, UY + 0.42, UY + 0.95, -189.6, -181.4, char, fab);
    for (const z of [-189.85, -181.15]) inn.box(245.4, 246.75, UY, UY + 0.65, z - 0.25, z + 0.25, char, fab);
    for (const z of [-188.2, -186.4, -184.6, -182.8]) inn.box(245.5, 246.25, UY + 0.42, UY + 0.58, z - 0.85, z + 0.85, _c('#4a4c52'), fab);
    inn.box(242.4, 244.0, UY + 0.36, UY + 0.42, -187.2, -183.8, walnut, RM.wood);
    for (const [x, z] of [[242.6, -187], [243.8, -187], [242.6, -184], [243.8, -184]]) inn.box(x - 0.04, x + 0.04, UY, UY + 0.36, z - 0.04, z + 0.04, blk, rmM);
    inn.box(240.5, 247.5, UY, UY + 0.01, -190.5, -180.5, _c('#4a4a52'), fab);
    inn.box(254, 255.2, UY, UY + 0.9, -193.5, -193.0, walnut, RM.wood);
    for (let k = 0; k < 6; k++) inn.cyl(254.2 + k * 0.17, -193.25, 0.035, 0.03, UY + 0.9, UY + 1.18, _c(['#3a5a2a', '#6a3a1a', '#c8c0a0', '#8a2a2a'][k % 4]), [0.12, 0.1], 6);
    // paintings along the north wall (bands of colour in thin black frames), and one over the bed
    const art = (x0, x1, y0, y1, bands) => {
      const z = U.z0 + 0.35, H = y1 - y0 - 0.12;
      inn.box(x0, x1, y0, y1, z, z + 0.035, blk, RM.wood);
      let y = y0 + 0.06;
      for (const [c, f] of bands) { const y2 = y + H * f; inn.box(x0 + 0.06, x1 - 0.06, y, y2, z + 0.035, z + 0.045, _c(c), [0.75, 0]); y = y2; }
    };
    art(240.6, 243.4, UY + 1.3, UY + 3.0, [['#d8cbb2', 0.25], ['#7a2e24', 0.5], ['#c8b89a', 0.25]]);
    art(247.6, 250.0, UY + 1.45, UY + 2.85, [['#e8e0d0', 0.35], ['#c89a4a', 0.1], ['#2a3a52', 0.55]]);
    art(252.6, 256.6, UY + 1.55, UY + 2.75, [['#3a4a5a', 0.4], ['#e2d8c4', 0.2], ['#5a6a4a', 0.4]]);
    art(276.6, 279.4, UY + 1.75, UY + 2.75, [['#8a9aa8', 0.5], ['#d8cbb2', 0.5]]);
    // a pool table in the middle of the lounge, the balls racked, a long lamp low over the felt
    {
      const x0 = 253.2, x1 = 255.8, z0 = -187.2, z1 = -185.8, ty = UY + 0.8;
      inn.box(x0, x1, ty - 0.2, ty, z0, z1, walnut, RM.wood);
      inn.box(x0 + 0.12, x1 - 0.12, ty, ty + 0.012, z0 + 0.12, z1 - 0.12, _c('#1f6a46'), [0.95, 0]);
      for (const [ax, bx, az, bz] of [[x0, x1, z0, z0 + 0.12], [x0, x1, z1 - 0.12, z1], [x0, x0 + 0.12, z0, z1], [x1 - 0.12, x1, z0, z1]]) inn.box(ax, bx, ty, ty + 0.05, az, bz, walnut, RM.wood);
      for (const [lx, lz] of [[x0 + 0.22, z0 + 0.22], [x1 - 0.22, z0 + 0.22], [x0 + 0.22, z1 - 0.22], [x1 - 0.22, z1 - 0.22]]) inn.box(lx - 0.08, lx + 0.08, UY, ty - 0.2, lz - 0.08, lz + 0.08, walnut, RM.wood);
      const BALL = ['#f2c230', '#2d4fa1', '#c0392b', '#5a2a7a', '#e8762a', '#1f7a4a', '#7a1a1a', '#141414', '#f2c230', '#2d4fa1'];
      let bi = 0;
      for (let row = 0; row < 4; row++) for (let k = 0; k <= row; k++) { const bx = x1 - 0.75 + row * 0.05, bz = (z0 + z1) / 2 + (k - row / 2) * 0.058; inn.cyl(bx, bz, 0.028, 0.028, ty + 0.012, ty + 0.068, _c(BALL[bi++ % BALL.length]), [0.15, 0], 8, true); }
      inn.cyl(x0 + 0.65, (z0 + z1) / 2, 0.028, 0.028, ty + 0.012, ty + 0.068, _c('#f6f4ef'), [0.15, 0], 8, true);
      inn.box(x0 + 0.45, x1 - 0.45, UY + 1.8, UY + 1.9, -186.62, -186.38, blk, rmM);
      lights.box(x0 + 0.5, x1 - 0.5, UY + 1.79, UY + 1.8, -186.58, -186.42, _c('#fff0d0'), [0, 0]);
      for (const x of [x0 + 0.6, x1 - 0.6]) inn.box(x - 0.006, x + 0.006, UY + 1.9, TY, -186.506, -186.494, steel, rmM);
      // a cue lying across the table
      inn.box(x0 + 0.3, x0 + 1.75, ty + 0.06, ty + 0.085, z0 + 0.3, z0 + 0.325, teak, RM.wood);
    }
    // two armchairs facing the view through the glass, a side table between them, a floor lamp
    for (const x of [256.6, 259.0]) {
      inn.box(x - 0.45, x + 0.45, UY, UY + 0.42, -179.9, -179.0, cream, fab);
      inn.box(x - 0.45, x + 0.45, UY + 0.42, UY + 0.95, -179.9, -179.62, cream, fab);
      inn.box(x - 0.45, x - 0.32, UY + 0.42, UY + 0.62, -179.62, -179.0, cream, fab); inn.box(x + 0.32, x + 0.45, UY + 0.42, UY + 0.62, -179.62, -179.0, cream, fab);
    }
    inn.cyl(257.8, -179.3, 0.24, 0.24, UY, UY + 0.5, walnut, RM.wood, 14, true);
    inn.cyl(260.4, -179.6, 0.16, 0.16, UY, UY + 0.03, blk, rmM, 12, true); inn.cyl(260.4, -179.6, 0.014, 0.014, UY, UY + 1.5, blk, rmM, 6, false);
    lights.cyl(260.4, -179.6, 0.22, 0.17, UY + 1.42, UY + 1.72, _c('#ffe8c0'), [0, 0], 14, true);
    // the bedroom's dresser with a mirror over it and a lamp on top
    inn.box(283.0, 285.4, UY, UY + 0.85, -193.65, -193.1, walnut, RM.wood);
    for (const y of [UY + 0.3, UY + 0.58]) inn.box(283.05, 285.35, y - 0.008, y + 0.008, -193.1, -193.09, _c('#2a1c12'), RM.wood);
    inn.box(283.4, 285.0, UY + 1.05, UY + 2.15, -193.65, -193.61, _c('#d8e2e8'), [0.04, 1.0]);
    inn.cyl(284.9, -193.4, 0.08, 0.06, UY + 0.85, UY + 1.2, _c('#c8c0b0'), [0.3, 0], 10, true); lights.cyl(284.9, -193.4, 0.16, 0.12, UY + 1.2, UY + 1.42, _c('#ffe2b0'), [0, 0], 12, true);
    City.shrubs.push({ x: 239.4, z: -192.8, rot: 0, s: 0.6, h: 1.5, y: UY }, { x: 288.6, z: -178.2, rot: 1, s: 0.6, h: 1.5, y: UY }, { x: 260.8, z: -193.0, rot: 2, s: 0.55, h: 1.3, y: UY });
    // ---- the roof terrace: teak decking, glass all round the edge, a hot tub, loungers, planters ----
    fq(wood, R.x0, U.x0, R.z0, R.z1, UY + 0.03, teak); fq(wood, U.x0, R.x1, U.z1, R.z1, UY + 0.03, teak);
    const rail = (ax, az, bx, bz) => { glassB.quad([ax, UY, az], [bx, UY, bz], [bx, UY + 1.1, bz], [ax, UY + 1.1, az], _c('#ffffff'), [0.04, 0]); ext.box(Math.min(ax, bx) - 0.04, Math.max(ax, bx) + 0.04, UY + 1.06, UY + 1.12, Math.min(az, bz) - 0.04, Math.max(az, bz) + 0.04, steel, rmM); };
    rail(R.x0, R.z0, R.x0, R.z1); rail(R.x0, R.z1, R.x1, R.z1); rail(R.x1, U.z1, R.x1, R.z1); rail(R.x0, R.z0, U.x0, R.z0);
    // the hot tub: a stone rim round lit water, a step up to it
    const T = E.tub;
    ext.cyl(T.x, T.z, T.r, T.r, UY, UY + 0.8, stone, RM.conc, 40, false);
    for (let k = 0; k < 40; k++) {
      const a0 = k / 40 * TAU, a1 = (k + 1) / 40 * TAU, P = (a, r, y) => [T.x + Math.sin(a) * r, y, T.z + Math.cos(a) * r];
      ext.quadOut(P(a0, T.r - 0.18, UY + 0.8), P(a0, T.r, UY + 0.8), P(a1, T.r, UY + 0.8), P(a1, T.r - 0.18, UY + 0.8), stone, RM.conc, [0, 1, 0]);
      inn.quadOut(P(a0, T.r - 0.18, UY + 0.2), P(a1, T.r - 0.18, UY + 0.2), P(a1, T.r - 0.18, UY + 0.8), P(a0, T.r - 0.18, UY + 0.8), _c('#5aa8b8'), [0.2, 0], [-Math.sin((a0 + a1) / 2), 0, -Math.cos((a0 + a1) / 2)]);
    }
    ext.box(T.x - 0.6, T.x + 0.6, UY, UY + 0.32, T.z + T.r - 0.05, T.z + T.r + 0.45, stone, RM.conc);
    // loungers along the front, facing the view
    for (let k = 0; k < 4; k++) {
      const x = 222 + k * 3.4, z = -160.6;
      ext.box(x - 0.4, x + 0.4, UY, UY + 0.35, z - 1.0, z + 1.0, _c('#f2f0ea'), RM.paint);
      ext.quadOut([x - 0.4, UY + 0.35, z - 1.0], [x + 0.4, UY + 0.35, z - 1.0], [x + 0.4, UY + 0.9, z - 1.6], [x - 0.4, UY + 0.9, z - 1.6], _c('#f2f0ea'), RM.paint, [0, 1, 1]);
    }
    for (const [x, z] of [[200.5, -192], [200.5, -158.5], [236, -158.5], [236, -192]]) { ext.box(x - 0.6, x + 0.6, UY, UY + 0.6, z - 0.6, z + 0.6, _c('#3a3c40'), RM.conc); City.shrubs.push({ x, z, rot: x, s: 0.7, h: 1.4, y: UY + 0.6 }); }
  },
  furniture(inn, wood, lights, FY) {
    const fab = RM.fabric, rmM = RM.metal, blk = _c('#1a1a1c'), cream = _c('#e8e2d6'), char = _c('#3a3c40'), walnut = _c('#5a3c26');
    // bedroom: a big low bed, side tables, a rug, the wardrobe wall
    inn.box(203, 213, FY, FY + 0.35, -193.6, -185, walnut, RM.wood);
    inn.box(203.4, 212.6, FY + 0.35, FY + 0.62, -193.4, -185.4, _c('#f4f2ee'), fab);
    inn.box(203.2, 212.8, FY + 0.6, FY + 0.7, -189.5, -185.2, _c('#3a4a5a'), fab);
    for (const x of [204.2, 207.2, 209.2, 211.8]) inn.box(x - 0.9, x + 0.9, FY + 0.62, FY + 0.9, -193.2, -192.4, _c('#ffffff'), fab);
    inn.box(203, 213, FY + 0.35, FY + 1.6, -193.95, -193.6, walnut, RM.wood);
    for (const x of [201.5, 214.5]) { inn.box(x - 0.6, x + 0.6, FY, FY + 0.55, -193.6, -192.6, walnut, RM.wood); lights.box(x - 0.18, x + 0.18, FY + 0.55, FY + 0.95, -193.3, -192.9, _c('#ffd8a0'), [0, 0]); }
    inn.box(204, 214, FY, FY + 0.01, -184.5, -178, _c('#cbbfae'), fab);
    inn.box(198.35, 199.9, FY, FY + 2.3, -176, -166, _c('#e8e4dc'), RM.paint);
    for (let z = -175.5; z < -166; z += 2) inn.box(199.9, 199.92, FY + 0.1, FY + 2.2, z, z + 1.94, _c('#d8d2c8'), RM.paint);
    // living room: fireplace & TV wall, sofa facing it, coffee table, rug, piano, art, plants
    inn.box(220.3, 221.3, FY, FY + 1.0, -178, -166, char, RM.conc);
    lights.box(221.3, 221.32, FY + 0.35, FY + 0.6, -176, -168, _c('#ff8a30'), [0, 0]);
    this.fireplace = { x: 221.4, z: -172, y: FY + 0.45 };
    inn.box(220.32, 220.4, FY + 1.9, FY + 3.6, -175, -169, blk, [0.1, 0.4]);
    this.tvAt = { x: 220.41, z: -172, y: FY + 2.75 };
    inn.box(229.5, 231.7, FY, FY + 0.42, -176, -168, cream, fab);
    inn.box(231.0, 231.7, FY + 0.42, FY + 0.9, -176, -168, cream, fab);
    for (const z of [-175.6, -168.4]) inn.box(229.5, 231.7, FY + 0.42, FY + 0.68, z - 0.4, z + 0.4, cream, fab);
    for (const z of [-174.5, -172.5, -170.5]) inn.box(229.8, 230.9, FY + 0.42, FY + 0.6, z - 0.9, z + 0.9, _c('#ddd6c8'), fab);
    inn.box(225.6, 228, FY + 0.38, FY + 0.45, -173.5, -170.5, walnut, RM.wood);
    for (const [x, z] of [[225.8, -173.3], [227.8, -173.3], [225.8, -170.7], [227.8, -170.7]]) inn.box(x - 0.05, x + 0.05, FY, FY + 0.38, z - 0.05, z + 0.05, blk, rmM);
    inn.box(223, 233, FY, FY + 0.01, -177, -167, _c('#8a7e70'), fab);
    // grand piano by the glass
    inn.box(250, 253, FY + 0.7, FY + 1.0, -168, -165, blk, [0.15, 0.3]);
    for (const [x, z] of [[250.3, -167.7], [252.7, -167.7], [251.5, -165.3]]) inn.box(x - 0.07, x + 0.07, FY, FY + 0.7, z - 0.07, z + 0.07, blk, [0.2, 0.3]);
    inn.box(250.1, 252.9, FY + 0.95, FY + 1.02, -168.05, -167.7, _c('#f2f0ea'), [0.3, 0]);
    // art on the back wall
    const artC = ['#c84a2a', '#2a4a8a', '#e8b030', '#1a6a5a', '#d8d4cc'];
    for (let k = 0; k < 5; k++) { const x = 224 + k * 6.5; inn.box(x - 1.3, x + 1.3, FY + 1.6, FY + 3.4, -193.66, -193.6, _c(artC[k]), [0.6, 0]); inn.box(x - 0.6, x + 0.2, FY + 2.0, FY + 2.9, -193.6, -193.58, _c(artC[(k + 2) % 5]), [0.6, 0]); }
    // the bar: dark stone counter, back shelves with glowing bottles
    inn.box(252, 262, FY, FY + 1.1, -193.6, -191.8, _c('#2a2826'), [0.25, 0]);
    inn.box(252, 262, FY + 1.1, FY + 1.15, -193.65, -191.7, _c('#e8e2d6'), [0.15, 0]);
    for (let k = 0; k < 14; k++) lights.box(252.4 + k * 0.7, 252.6 + k * 0.7, FY + 1.7, FY + 2.05, -193.9, -193.75, _c(['#ffb060', '#80d0ff', '#ff6080', '#c0ff90'][k % 4]), [0, 0]);
    for (let k = 0; k < 4; k++) inn.cyl(253.5 + k * 2.3, -191.35, 0.22, 0.2, FY, FY + 0.78, _c('#c8ccd0'), rmM, 10, true);
    this.barLeds = { x0: 252, x1: 262, z: -191.7 };
    // DJ booth
    inn.box(248, 251, FY, FY + 1.0, -186, -184.5, blk, [0.3, 0.2]);
    for (const x of [248.6, 250.4]) inn.cyl(x, -185.25, 0.28, 0.28, FY + 1.0, FY + 1.04, _c('#3a3c40'), rmM, 12, true);
    lights.box(248, 251, FY + 0.15, FY + 0.2, -184.52, -184.5, _c('#ff3ab0'), [0, 0]);
    // kitchen: island with pendants, back counter, tall fridge
    inn.box(272, 282, FY, FY + 0.95, -185, -182.5, _c('#f0eee8'), [0.2, 0]);
    inn.box(271.9, 282.1, FY + 0.95, FY + 1.0, -185.1, -182.4, _c('#e6e2da'), [0.1, 0]);
    for (const x of [274, 277, 280]) { inn.cyl(x, -183.75, 0.01, 0.01, FY + 2.2, FY + 5.0, blk, rmM, 4, false); lights.cyl(x, -183.75, 0.25, 0.05, FY + 1.95, FY + 2.25, _c('#ffe0b0'), [0, 0], 10, true); }
    for (const x of [273, 275, 277, 279, 281]) inn.cyl(x, -182.05, 0.2, 0.2, FY, FY + 0.75, char, fab, 10, true);
    inn.box(266, 286.2, FY, FY + 0.95, -193.6, -192.2, _c('#3c4a52'), [0.4, 0]);
    inn.box(266, 286.2, FY + 0.95, FY + 1.0, -193.6, -192.1, _c('#e6e2da'), [0.1, 0]);
    inn.box(266, 286.2, FY + 1.9, FY + 2.8, -193.6, -193.0, _c('#3c4a52'), [0.4, 0]);
    // (a cabinet over the fridge)
    inn.box(286.2, 288, FY + 2.16, FY + 2.8, -193.6, -192.3, _c('#3c4a52'), [0.4, 0]);
    // (the fridge is drawn on its own: its doors open; 04r_market.js)
    // dining: long table, chairs, a linear pendant
    inn.box(268, 278, FY + 0.72, FY + 0.78, -171, -167, walnut, RM.wood);
    for (const x of [268.4, 277.6]) inn.box(x - 0.1, x + 0.1, FY, FY + 0.72, -170.6, -167.4, walnut, RM.wood);
    for (let k = 0; k < 5; k++) for (const z of [-171.3, -166.7]) inn.box(268.6 + k * 2.2 - 0.25, 268.6 + k * 2.2 + 0.25, FY, FY + 0.48, z - 0.22, z + 0.22, char, fab);
    lights.box(270, 276, FY + 2.3, FY + 2.36, -169.1, -168.9, _c('#ffe0b0'), [0, 0]);
    // recessed ceiling lights through the whole floor
    for (let x = 202; x < 288; x += 4.5) for (const z of [-189, -181, -173, -165]) lights.box(x - 0.12, x + 0.12, FY + 4.97, FY + 4.99, z - 0.12, z + 0.12, _c('#fff0d8'), [0, 0]);
    // a dog bed by the glass, and plants
    inn.cyl(EST.dogBed.x, EST.dogBed.z, 0.8, 0.85, FY, FY + 0.18, _c('#8a6a4a'), fab, 14, true);
    City.shrubs.push({ x: 222.6, z: -162, rot: 0, s: 0.7, h: 1.6, y: FY }, { x: 287, z: -162, rot: 1, s: 0.7, h: 1.6, y: FY }, { x: 233, z: -162, rot: 2, s: 0.6, h: 1.3, y: FY }, { x: 215, z: -162, rot: 3, s: 0.6, h: 1.4, y: FY });
  },
  // night, fire and party lighting
  update(t, partyOn) {
    const n = Time.night;
    if (this.screen) {
      const c = this.screen.material.color;
      if (this.movie) c.setHSL((0.6 + 0.25 * Math.sin(t * 0.13) + 0.08 * Math.sin(t * 0.71)) % 1, 0.45, 0.22 + 0.12 * Math.max(0, Math.sin(t * 1.7)) + 0.06 * Math.sin(t * 5.3));
      else c.setHex(0x0c0c0e);
    }
    if (this.tubWater) this.tubWater.material.emissiveIntensity = 0.35 + 1.4 * smooth01((n - 0.2) / 0.5) + 0.05 * Math.sin(t * 2.1);
    if (this.glowMat) this.glowMat.color.setScalar(0.25 + 2.2 * smooth01((n - 0.15) / 0.5));
    if (this.intLight) this.intLight.value = 0.05 + 0.45 * smooth01((n - 0.1) / 0.6);
    if (!this.partyGroup) return;
    this.partyGroup.visible = !!partyOn;
    // (a party's lit low: the room lights down, the colour and the glitter doing the work)
    if (partyOn && this.intLight) this.intLight.value *= 0.12;
    World.partyDim = damp(World.partyDim || 0, partyOn ? Time.night : 0, 2, 1 / 60);
    { const k = partyOn ? 0.15 : 1; if (this.intMat) this.intMat.envMapIntensity = 0.55 * k; if (this.woodMat) this.woodMat.envMapIntensity = 0.6 * k; }
    if (partyOn) {
      if (this.flecks) { this.flecks.rotation.y = -t * 0.8; this.flecks.material.opacity = 0.55 + 0.3 * Math.sin(t * 3.1); }
      const D = EST.dance;
      this.spots.forEach((s, k) => {
        const a = t * (0.6 + k * 0.13) + k * 1.7;
        s.position.x = (D.x0 + D.x1) / 2 + Math.sin(a) * (D.x1 - D.x0) * 0.4;
        s.position.z = (D.z0 + D.z1) / 2 + Math.cos(a * 1.3) * (D.z1 - D.z0) * 0.4;
        s.material.opacity = 0.55 + 0.35 * Math.max(0, Math.sin(t * 8.4 + k)); s.scale.setScalar(1.35);
      });
      this.ball.rotation.y = t * 0.8;
    }
  },
};
function makeWoodTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'), R = mulberry32(55);
  // 2 m square: planks 0.19 m wide, staggered lengths
  const pw = 1024 / (2 / 0.19);
  for (let x = 0, i = 0; x < 1024; x += pw, i++) {
    let y = -R() * 600;
    while (y < 1024) {
      const len = 300 + R() * 500;
      const tone = 0.85 + R() * 0.3;
      g.fillStyle = `rgb(${Math.round(182 * tone)},${Math.round(138 * tone)},${Math.round(92 * tone)})`;
      g.fillRect(x, y, pw, len);
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(80,50,25,${0.05 + R() * 0.08})`; g.fillRect(x + R() * pw, y, 1 + R() * 2, len); }
      g.fillStyle = 'rgba(40,25,10,0.5)'; g.fillRect(x, y, pw, 2);
      y += len;
    }
    g.fillStyle = 'rgba(40,25,10,0.45)'; g.fillRect(x, 0, 1.5, 1024);
  }
  const t = GpuOnly.texture(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso;
  return t;
}
