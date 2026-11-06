// ============================================================
// The Gilded Tide, drawn: a cream-and-gold podium with a glass front under a hotel tower, a porte-cochère whose
// canopy is lined with bulbs, the name in lights, fountains either side of the drive. Inside: red carpet with a
// gold pattern, a dark coffered ceiling with crystal chandeliers, gold columns, a hundred-odd slot machines with
// lit screens, the green-felt tables, the brass-barred cage, a round bar glowing with bottles, a stage with a piano.
// ============================================================
const Resort = {
  init() {
    const R0 = RES, B = R0.hall, FY = R0.FY, CY = R0.CY, te = R0.te;
    const fac = new FacadeBuilder(), ext = new PBRBuilder(), inn = new PBRBuilder(), lights = new PBRBuilder(), glassB = new PBRBuilder(), carpet = new PBRBuilder(), bulbs = new PBRBuilder(), crystal = new PBRBuilder(), screens = new PBRBuilder();
    const plain = (wt, seed) => fArr(wt, 3, 3, seed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
    const cream = _c('#ece2cc'), gold = _c('#c9a24a'), dark = _c('#4a3626'), wine = _c('#6a2834'), wood = _c('#4a2414'), felt = _c('#13583a'), blk = _c('#151517');
    const GM = [0.32, 1.0], rmS = RM.stucco;
    const xi0 = B.x0 + te, xi1 = B.x1 - te, zi0 = B.z0 + te, zi1 = B.z1 - te;
    // ---- outside: the podium in cream stone with a gold band, the glass front, the tower over the back ----
    const pod = fArr(0, 4.2, 3.2, 41, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
    fac.wall(B.x1, B.z0, B.x0, B.z0, FY - 0.3, CY + 1.3, cream, pod);
    fac.wall(B.x0, B.z0, B.x0, B.z1, FY - 0.3, CY + 1.3, cream, pod);
    fac.wall(B.x1, B.z1, B.x1, B.z0, FY - 0.3, CY + 1.3, cream, pod);
    fac.wall(B.x0, B.z1, B.x1, B.z1, CY - 0.2, CY + 1.3, cream, pod);
    ext.box(B.x0 - 0.1, B.x1 + 0.1, CY + 0.3, CY + 0.6, B.z0 - 0.1, B.z1 + 0.1, gold, GM);
    ext.box(B.x0 - 0.3, B.x1 + 0.3, CY + 1.3, CY + 1.5, B.z0 - 0.3, B.z1 + 0.3, cream, RM.conc);
    // the front: tall glass between gold pilasters, two pairs of doors
    const gz = B.z1 - 0.12;
    for (let x = B.x0 + 0.3; x < B.x1 - 0.2; x += 2.6) {
      const x1 = Math.min(x + 2.6, B.x1 - 0.3);
      ext.box(x - 0.14, x + 0.14, FY, CY - 0.2, gz - 0.2, gz + 0.14, gold, GM);
      const door = R0.doors.some(([d0, d1]) => x1 > d0 + 0.1 && x < d1 - 0.1);
      if (!door) glassB.quad([x, FY, gz], [x1, FY, gz], [x1, CY - 0.2, gz], [x, CY - 0.2, gz], _c('#ffffff'), [0.05, 0]);
    }
    for (const [d0, d1] of R0.doors) {
      glassB.quad([d0, FY + 2.9, gz], [d1, FY + 2.9, gz], [d1, CY - 0.2, gz], [d0, CY - 0.2, gz], _c('#ffffff'), [0.05, 0]);
      ext.box(d0, d1, FY + 2.82, FY + 2.92, gz - 0.12, gz + 0.12, gold, GM);
      // the doors themselves, held open
      for (const [x0, sgn] of [[d0, 1], [d1, -1]]) { const xa = x0 + sgn * 0.08; glassB.quad([xa, FY, gz - 0.1], [xa, FY, gz - 1.0], [xa, FY + 2.8, gz - 1.0], [xa, FY + 2.8, gz - 0.1], _c('#ffffff'), [0.05, 0]); ext.box(xa - 0.03, xa + 0.03, FY, FY + 2.8, gz - 1.0, gz - 0.94, gold, GM); }
    }
    // the hotel tower: pale stone and glass, gold at the crown
    const T = R0.tower, ty0 = CY + 1.3;
    const tw = fArr(7, 3.4, 2.8, 77, 0.72, 0.64, 0.2, 0.34, ty0, 0, Math.floor((T.h - ty0 - 0.8) / 3.4), 1, 1, 3, 0, -1);
    fac.wall(T.x0, T.z1, T.x1, T.z1, ty0, T.h, _c('#e6dcc6'), tw); fac.wall(T.x1, T.z1, T.x1, T.z0, ty0, T.h, _c('#e6dcc6'), tw);
    fac.wall(T.x1, T.z0, T.x0, T.z0, ty0, T.h, _c('#e6dcc6'), tw); fac.wall(T.x0, T.z0, T.x0, T.z1, ty0, T.h, _c('#e6dcc6'), tw);
    ext.box(T.x0 - 0.4, T.x1 + 0.4, T.h, T.h + 0.6, T.z0 - 0.4, T.z1 + 0.4, gold, GM);
    ext.box(T.x0 + 2, T.x1 - 2, T.h + 0.6, T.h + 4.5, T.z0 + 2, T.z1 - 2, cream, RM.conc);
    ext.box(T.x0 + 1.6, T.x1 - 1.6, T.h + 4.5, T.h + 5.0, T.z0 + 1.6, T.z1 - 1.6, gold, GM);
    // ---- the porte-cochère: a canopy lined with bulbs on two gold pillars, a red carpet to the doors ----
    const Cn = R0.canopy;
    ext.box(Cn.x0, Cn.x1, Cn.y, Cn.y + 0.9, Cn.z0, Cn.z1, cream, RM.conc);
    ext.box(Cn.x0 - 0.05, Cn.x1 + 0.05, Cn.y + 0.25, Cn.y + 0.6, Cn.z1 - 0.05, Cn.z1 + 0.05, gold, GM);
    for (const x of [Cn.x0 + 0.5, Cn.x1 - 0.5]) ext.cyl(x, Cn.z1 - 0.4, 0.45, 0.45, FY, Cn.y, gold, GM, 16, false);
    for (let x = Cn.x0 + 0.8; x < Cn.x1 - 0.5; x += 0.9) for (let z = Cn.z0 + 0.8; z < Cn.z1 - 0.5; z += 0.9) bulbs.box(x - 0.06, x + 0.06, Cn.y - 0.04, Cn.y, z - 0.06, z + 0.06, _c('#ffe2a0'), [0, 0]);
    for (let x = Cn.x0 + 0.4; x < Cn.x1; x += 0.5) bulbs.box(x - 0.05, x + 0.05, Cn.y + 0.66, Cn.y + 0.76, Cn.z1 + 0.04, Cn.z1 + 0.1, _c('#ffe9a8'), [0, 0]);
    ext.quad([518.2, CURB + 0.03, B.z1], [518.2, CURB + 0.03, 949], [521.8, CURB + 0.03, 949], [521.8, CURB + 0.03, B.z1], _c('#8a1f2e'), [0.9, 0]);
    // the forecourt: pale stone round the drive
    ext.quad([RES.blk.x0, CURB + 0.02, B.z1], [RES.blk.x0, CURB + 0.02, RES.blk.z1], [RES.blk.x1, CURB + 0.02, RES.blk.z1], [RES.blk.x1, CURB + 0.02, B.z1], _c('#d6ccb8'), [0.8, 0]);
    // fountains: a round stone basin, lit water, a column of spray
    for (const [x, z] of R0.fountains) {
      ext.cyl(x, z, 3.0, 3.0, CURB, FY + 0.7, cream, RM.conc, 32, false);
      for (let k = 0; k < 32; k++) { const a0 = k / 32 * TAU, a1 = (k + 1) / 32 * TAU, P = (a, r) => [x + Math.sin(a) * r, FY + 0.7, z + Math.cos(a) * r]; ext.quadOut(P(a0, 2.7), P(a0, 3.0), P(a1, 3.0), P(a1, 2.7), cream, RM.conc, [0, 1, 0]); }
      ext.cyl(x, z, 0.5, 0.35, FY, FY + 1.5, cream, RM.conc, 14, true);
    }
    // ---- inside: carpet with a marble foyer by the doors, silk walls with a gold rail, a dark coffered ceiling ----
    carpet.quad([xi0, FY, zi0], [xi0, FY, 926], [xi1, FY, 926], [xi1, FY, zi0], _c('#ffffff'), [0.95, 0], [xi0 / 4, -zi0 / 4], [xi0 / 4, -926 / 4], [xi1 / 4, -926 / 4], [xi1 / 4, -zi0 / 4]);
    inn.quad([xi0, FY + 0.002, 926], [xi0, FY + 0.002, zi1], [xi1, FY + 0.002, zi1], [xi1, FY + 0.002, 926], _c('#efe8dc'), [0.15, 0]);
    for (let x = xi0 + 1.2; x < xi1; x += 2.4) inn.box(x - 0.04, x + 0.04, FY + 0.003, FY + 0.006, 926, zi1, gold, GM);
    const iq = (ax, az, bx, bz, out, col = wine) => inn.quadOut([ax, FY, az], [bx, FY, bz], [bx, CY, bz], [ax, CY, az], col, RM.fabric, out);
    iq(xi0, zi0, xi1, zi0, [0, 0, 1], wood); iq(xi0, zi0, xi0, zi1, [1, 0, 0]); iq(xi1, zi0, xi1, zi1, [-1, 0, 0]);
    inn.box(xi0, xi1, FY + 1.0, FY + 1.06, zi0, zi0 + 0.03, gold, GM); inn.box(xi0, xi0 + 0.03, FY + 1.0, FY + 1.06, zi0, zi1, gold, GM); inn.box(xi1 - 0.03, xi1, FY + 1.0, FY + 1.06, zi0, zi1, gold, GM);
    inn.box(xi0, xi1, CY - 0.6, CY - 0.5, zi0, zi0 + 0.04, gold, GM); inn.box(xi0, xi0 + 0.04, CY - 0.6, CY - 0.5, zi0, zi1, gold, GM); inn.box(xi1 - 0.04, xi1, CY - 0.6, CY - 0.5, zi0, zi1, gold, GM);
    inn.quadOut([B.x0, CY, B.z0], [B.x1, CY, B.z0], [B.x1, CY, B.z1], [B.x0, CY, B.z1], dark, [0.7, 0.1], [0, -1, 0]);
    inn.box(xi0, xi1, CY - 0.35, CY, gz - 0.26, gz - 0.2, wood, RM.wood); inn.box(xi0, xi1, CY - 0.4, CY - 0.35, gz - 0.27, gz - 0.2, gold, GM);
    // sconces along the silk walls: a gold plate and a warm shade
    const sconce = (x, z, nx, nz) => {
      const px = -nz, pz = nx;
      inn.box(Math.min(x - px * 0.12, x + px * 0.12 + nx * 0.03), Math.max(x - px * 0.12, x + px * 0.12 + nx * 0.03), FY + 2.3, FY + 2.75, Math.min(z - pz * 0.12, z + pz * 0.12 + nz * 0.03), Math.max(z - pz * 0.12, z + pz * 0.12 + nz * 0.03), gold, GM);
      const cx = x + nx * 0.16, cz = z + nz * 0.16;
      lights.box(cx - 0.1, cx + 0.1, FY + 2.42, FY + 2.68, cz - 0.1, cz + 0.1, _c('#ffd9a0'), [0, 0]);
    };
    for (let z = zi0 + 3; z < zi1 - 4; z += 4) { sconce(xi0, z, 1, 0); sconce(xi1, z, -1, 0); }
    for (let x = xi0 + 3; x < xi1 - 2; x += 4) if (x < R0.cage.x0 - 1 || x > R0.cage.x1 + 1) if (x < R0.stage.x0 - 0.5) sconce(x, zi0, 0, 1);
    // coffers: a grid of gold-edged beams under the ceiling, a warm light in each square
    for (let x = xi0 + 4; x < xi1 - 1; x += 4) inn.box(x - 0.08, x + 0.08, CY - 0.45, CY, zi0, zi1, wood, RM.wood);
    for (let z = zi0 + 4; z < zi1 - 1; z += 4) inn.box(xi0, xi1, CY - 0.45, CY, z - 0.08, z + 0.08, wood, RM.wood);
    for (let x = xi0 + 2; x < xi1; x += 4) for (let z = zi0 + 2; z < zi1; z += 4) lights.box(x - 0.2, x + 0.2, CY - 0.03, CY - 0.01, z - 0.2, z + 0.2, _c('#ffe6b8'), [0, 0]);
    // gold columns
    for (const [x, z] of R0.cols) { inn.cyl(x, z, 0.5, 0.5, FY, CY, gold, GM, 20, false); inn.cyl(x, z, 0.62, 0.62, FY, FY + 0.35, wood, RM.wood, 20, true); }
    // crystal chandeliers over the pit: rings of lit drops round a gold stem
    this.chandeliers = [[521.6, 905.4], [521.6, 913.6], [521.6, 921.6], [503.8, 910.3]];
    for (const [x, z] of this.chandeliers) {
      inn.cyl(x, z, 0.03, 0.03, CY - 1.8, CY, gold, GM, 6, false);
      for (const [r, y, n] of [[1.15, CY - 1.95, 28], [0.85, CY - 1.7, 22], [0.55, CY - 1.45, 16], [0.3, CY - 1.25, 10]]) {
        for (let k = 0; k < 24; k++) { const a0 = k / 24 * TAU, a1 = (k + 1) / 24 * TAU; inn.box(Math.min(x + Math.sin(a0) * r, x + Math.sin(a1) * r) - 0.012, Math.max(x + Math.sin(a0) * r, x + Math.sin(a1) * r) + 0.012, y + 0.02, y + 0.045, Math.min(z + Math.cos(a0) * r, z + Math.cos(a1) * r) - 0.012, Math.max(z + Math.cos(a0) * r, z + Math.cos(a1) * r) + 0.012, gold, GM); }
        for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU, dx = x + Math.sin(a) * r, dz = z + Math.cos(a) * r, L = 0.12 + 0.08 * ((k * 7) % 3); crystal.box(dx - 0.025, dx + 0.025, y - L, y + 0.02, dz - 0.025, dz + 0.025, _c('#fff6e6'), [0, 0]); }
      }
    }
    // ---- the slot machines: back-to-back rows, each with a lit screen, a topper, a button deck and a stool ----
    let si = 0;
    this.slotSpots = [];
    for (const xc of R0.slotRows) for (const [z0, z1] of R0.slotRuns) {
      for (let z = z0 + R0.slotStep / 2; z < z1; z += R0.slotStep) {
        for (const sd of [-1, 1]) {
          const xf = xc + sd * 0.95, xb = xc + sd * 0.05;
          const X0 = Math.min(xf, xb), X1 = Math.max(xf, xb);
          inn.box(X0, X1, FY, FY + 1.1, z - 0.42, z + 0.42, _c('#1a1a22'), [0.4, 0.4]);
          inn.box(Math.min(xb, xc + sd * 0.5), Math.max(xb, xc + sd * 0.5), FY + 1.1, FY + 1.75, z - 0.4, z + 0.4, _c('#2a2a34'), [0.4, 0.4]);
          // the screen (the reels of one of eight games) and, above it, the game's name in lights
          const xs = xc + sd * 0.505, g = SLOT_GAMES[(si * 5 + Math.floor(z)) % SLOT_GAMES.length], [u0, u1, vt, vm, vb] = slotUV(g);
          screens.quad([xs, FY + 1.16, z + sd * 0.32], [xs, FY + 1.16, z - sd * 0.32], [xs, FY + 1.66, z - sd * 0.32], [xs, FY + 1.66, z + sd * 0.32], _c('#ffffff'), [0, 0], [u0, vb], [u1, vb], [u1, vm], [u0, vm]);
          inn.box(Math.min(xb, xc + sd * 0.46), Math.max(xb, xc + sd * 0.46), FY + 1.75, FY + 2.04, z - 0.4, z + 0.4, _c('#2a2a34'), [0.4, 0.4]);
          const xt = xc + sd * 0.465;
          screens.quad([xt, FY + 1.79, z + sd * 0.36], [xt, FY + 1.79, z - sd * 0.36], [xt, FY + 2.0, z - sd * 0.36], [xt, FY + 2.0, z + sd * 0.36], _c('#ffffff'), [0, 0], [u0, vm], [u1, vm], [u1, vt], [u0, vt]);
          lights.box(Math.min(xf, xf + sd * 0.02), Math.max(xf, xf + sd * 0.02), FY + 0.84, FY + 0.98, z - 0.26, z + 0.26, _c('#c8b088'), [0, 0]);
          // the stool in front
          const sx = xc + sd * 1.5;
          inn.cyl(sx, z, 0.19, 0.19, FY + 0.6, FY + 0.66, _c('#5a1a2a'), [0.5, 0], 10, true); inn.cyl(sx, z, 0.03, 0.03, FY, FY + 0.6, _c('#9a9ea2'), RM.metal, 6, false);
          si++;
        }
      }
      this.slotSpots.push({ x: xc, z0, z1 });
    }
    // ---- blackjack: half-moon tables in green felt, the dealer behind the straight edge to the north ----
    const half = (b, x, z, r, y0, y1, col, rm) => {
      const N = 18, P = (a, y) => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
      for (let k = 0; k < N; k++) {
        const a0 = -Math.PI / 2 + k / N * Math.PI, a1 = a0 + Math.PI / N, am = (a0 + a1) / 2;
        b.quadOut(P(a0, y0), P(a1, y0), P(a1, y1), P(a0, y1), col, rm, [Math.sin(am), 0, Math.cos(am)]);
        b.tri([x, y1, z], P(a0, y1), P(a1, y1), col, rm);
      }
      b.quadOut([x - r, y0, z], [x + r, y0, z], [x + r, y1, z], [x - r, y1, z], col, rm, [0, 0, -1]);
    };
    const RND = Math.random;
    for (const [x, z] of R0.bj) {
      half(inn, x, z, 1.0, FY + 0.72, FY + 0.8, wood, [0.5, 0]);
      half(inn, x, z, 0.9, FY + 0.8, FY + 0.81, felt, [0.9, 0]);
      inn.box(x - 1.0, x + 1.0, FY + 0.72, FY + 0.83, z - 0.06, z, _c('#2a1408'), [0.5, 0]);
      inn.cyl(x, z + 0.4, 0.22, 0.3, FY, FY + 0.72, _c('#1a0c08'), [0.5, 0], 10, false);
      // the chip tray by the dealer, the cards dealt in front of each place, and the dealer's
      for (let k = 0; k < 6; k++) inn.box(x - 0.42 + k * 0.14, x - 0.32 + k * 0.14, FY + 0.81, FY + 0.83 + (k % 3) * 0.008, z + 0.03, z + 0.13, _c(['#e83a3a', '#2a2a2a', '#3a6ae8', '#2aa84a', '#f2f0ea', '#e8c43a'][k]), [0.4, 0]);
      const card = (cx, cz) => { inn.box(cx - 0.032, cx + 0.032, FY + 0.811, FY + 0.813, cz - 0.045, cz + 0.045, _c('#f6f4ef'), [0.5, 0]); inn.box(cx - 0.009, cx + 0.009, FY + 0.813, FY + 0.814, cz - 0.012, cz + 0.012, _c(RND() < 0.5 ? '#c0202a' : '#141414'), [0.5, 0]); };
      for (const a of [-1.0, -0.35, 0.35, 1.0]) { const cx = x + Math.sin(a) * 0.62, cz = z + Math.cos(a) * 0.62; card(cx - 0.035, cz); card(cx + 0.035, cz + 0.012); }
      card(x - 0.04, z + 0.27); card(x + 0.04, z + 0.27);
      // the stools round the curve
      for (const a of [-1.0, -0.35, 0.35, 1.0]) { const sx = x + Math.sin(a) * 1.25, sz = z + Math.cos(a) * 1.25; inn.cyl(sx, sz, 0.19, 0.19, FY + 0.6, FY + 0.66, _c('#5a1a2a'), [0.5, 0], 10, true); inn.cyl(sx, sz, 0.03, 0.03, FY, FY + 0.6, _c('#9a9ea2'), RM.metal, 6, false); }
    }
    // ---- roulette: a long table, the wheel at its east end ----
    for (const [x, z] of R0.rl) {
      inn.box(x - 1.5, x + 1.5, FY + 0.74, FY + 0.84, z - 0.6, z + 0.6, wood, [0.5, 0]);
      inn.box(x - 1.42, x + 0.75, FY + 0.84, FY + 0.85, z - 0.52, z + 0.52, felt, [0.9, 0]);
      for (let k = 0; k < 12; k++) for (let j = 0; j < 3; j++) inn.box(x - 1.2 + k * 0.15, x - 1.08 + k * 0.15, FY + 0.851, FY + 0.853, z - 0.36 + j * 0.24, z - 0.16 + j * 0.24, (k * 3 + j) % 2 ? _c('#b01e28') : _c('#141414'), [0.8, 0]);
      for (const lx of [-1.3, 1.3]) inn.box(x + lx - 0.06, x + lx + 0.06, FY, FY + 0.74, z - 0.45, z + 0.45, _c('#1a0c08'), [0.5, 0]);
      inn.cyl(x + 1.08, z, 0.42, 0.42, FY + 0.84, FY + 0.92, _c('#4a2a10'), [0.4, 0.2], 28, true);
      inn.cyl(x + 1.08, z, 0.42, 0.42, FY + 0.92, FY + 0.95, _c('#2a1408'), [0.4, 0.2], 28, false);
    }
    // ---- the cage: a long counter with brass bars, three windows, the back wall in dark wood with the sign ----
    {
      const C = R0.cage;
      inn.box(C.x0, C.x1, FY, FY + 1.05, C.z1 - 0.3, C.z1, wood, [0.5, 0]);
      inn.box(C.x0, C.x1, FY + 1.05, FY + 1.1, C.z1 - 0.35, C.z1 + 0.05, _c('#e8dcc4'), [0.2, 0]);
      for (let x = C.x0 + 0.1; x < C.x1 - 0.05; x += 0.14) { const w = [C.x0 + 3.2, C.x0 + 8, C.x0 + 12.8].some(c => Math.abs(x - c) < 0.5); if (!w) inn.box(x - 0.012, x + 0.012, FY + 1.1, FY + 2.55, C.z1 - 0.2, C.z1 - 0.18, gold, GM); }
      inn.box(C.x0, C.x1, FY + 2.55, FY + 2.68, C.z1 - 0.3, C.z1, gold, GM);
      inn.box(C.x0, C.x1, FY + 2.68, CY, C.z1 - 0.3, C.z1, wood, [0.5, 0]);
      for (const x of [C.x0 - 0.1, C.x1 + 0.1]) inn.box(x - 0.1, x + 0.1, FY, CY, C.z0, C.z1, wood, [0.5, 0]);
      this.cageSpots = [C.x0 + 3.2, C.x0 + 8, C.x0 + 12.8].map(x => ({ x, z: C.z1 + 0.75 }));
    }
    // ---- the round bar: a dark wood ring with a stone top, lit bottles in the middle, stools round it ----
    {
      const Bb = R0.bar;
      for (let k = 0; k < 40; k++) {
        if (Math.abs(wrapAngle((k + 0.5) / 40 * TAU - BAR_GAP)) < 0.2) continue;
        const a0 = k / 40 * TAU, a1 = (k + 1) / 40 * TAU, P = (a, r, y) => [Bb.x + Math.sin(a) * r, y, Bb.z + Math.cos(a) * r];
        inn.quadOut(P(a0, Bb.r1, FY), P(a1, Bb.r1, FY), P(a1, Bb.r1, FY + 1.1), P(a0, Bb.r1, FY + 1.1), wood, [0.5, 0], [Math.sin((a0 + a1) / 2), 0, Math.cos((a0 + a1) / 2)]);
        inn.quadOut(P(a0, Bb.r0 - 0.05, FY + 1.15), P(a0, Bb.r1 + 0.08, FY + 1.15), P(a1, Bb.r1 + 0.08, FY + 1.15), P(a1, Bb.r0 - 0.05, FY + 1.15), _c('#e8dcc4'), [0.15, 0], [0, 1, 0]);
        inn.quadOut(P(a0, Bb.r0, FY), P(a1, Bb.r0, FY), P(a1, Bb.r0, FY + 1.15), P(a0, Bb.r0, FY + 1.15), wood, [0.5, 0], [-Math.sin((a0 + a1) / 2), 0, -Math.cos((a0 + a1) / 2)]);
        lights.quadOut(P(a0, Bb.r1 + 0.01, FY + 0.12), P(a1, Bb.r1 + 0.01, FY + 0.12), P(a1, Bb.r1 + 0.01, FY + 0.16), P(a0, Bb.r1 + 0.01, FY + 0.16), _c('#ffb060'), [0, 0], [Math.sin((a0 + a1) / 2), 0, Math.cos((a0 + a1) / 2)]);
      }
      inn.cyl(Bb.x, Bb.z, 1.1, 1.1, FY, FY + 0.9, wood, [0.5, 0], 20, true);
      for (let k = 0; k < 3; k++) { const y = FY + 1.1 + k * 0.45; inn.cyl(Bb.x, Bb.z, 0.9 - k * 0.12, 0.9 - k * 0.12, y, y + 0.04, gold, GM, 20, true); for (let j = 0; j < 16; j++) { const a = j / 16 * TAU, r = 0.8 - k * 0.12; lights.box(Bb.x + Math.sin(a) * r - 0.035, Bb.x + Math.sin(a) * r + 0.035, y + 0.04, y + 0.3, Bb.z + Math.cos(a) * r - 0.035, Bb.z + Math.cos(a) * r + 0.035, _c(['#ffb060', '#80d0ff', '#ff6080', '#c0ff90'][(j + k) % 4]), [0, 0]); } }
      this.barStools = [];
      for (let k = 0; k < 14; k++) {
        const a = (k + 0.5) / 14 * TAU; if (Math.abs(wrapAngle(a - BAR_GAP)) < 0.42) continue;
        const sx = Bb.x + Math.sin(a) * (Bb.r1 + 0.55), sz = Bb.z + Math.cos(a) * (Bb.r1 + 0.55);
        inn.cyl(sx, sz, 0.2, 0.2, FY + 0.72, FY + 0.78, _c('#5a1a2a'), [0.5, 0], 10, true); inn.cyl(sx, sz, 0.03, 0.03, FY, FY + 0.72, _c('#9a9ea2'), RM.metal, 6, false);
        inn.cyl(sx, sz, 0.18, 0.18, FY + 0.28, FY + 0.3, gold, GM, 10, false);
        this.barStools.push({ x: sx, z: sz, h: a + Math.PI });
      }
    }
    // ---- the stage: a raised platform, a grand piano, a curtain behind, lights along its front ----
    {
      const S = R0.stage;
      inn.box(S.x0, S.x1, FY, FY + S.y, S.z0, S.z1, wood, RM.wood);
      for (let x = S.x0 + 0.3; x < S.x1; x += 0.6) lights.box(x - 0.05, x + 0.05, FY + 0.1, FY + 0.2, S.z1 + 0.005, S.z1 + 0.02, _c('#ffe2a0'), [0, 0]);
      inn.quadOut([S.x0, FY + S.y, S.z0 + 0.4], [S.x1, FY + S.y, S.z0 + 0.4], [S.x1, CY - 0.6, S.z0 + 0.4], [S.x0, CY - 0.6, S.z0 + 0.4], _c('#6a0e1a'), RM.fabric, [0, 0, 1]);
      const px = 540, pz = 896.8, py = FY + S.y;
      inn.box(px - 0.75, px + 0.75, py + 0.7, py + 1.0, pz - 1.0, pz + 0.6, blk, [0.15, 0.3]);
      for (const [lx, lz] of [[-0.6, -0.8], [0.6, -0.8], [0, 0.45]]) inn.box(px + lx - 0.06, px + lx + 0.06, py, py + 0.7, pz + lz - 0.06, pz + lz + 0.06, blk, [0.2, 0.3]);
      inn.box(px - 0.72, px + 0.72, py + 0.95, py + 1.02, pz + 0.55, pz + 0.75, _c('#f2f0ea'), [0.3, 0]);
      inn.box(px - 0.4, px + 0.4, py, py + 0.48, pz + 1.05, pz + 1.4, blk, [0.3, 0.2]);
      this.piano = { x: px, z: pz + 1.25, y: py };
    }
    // lounge chairs round low tables between the bar and the pit
    this.lounge = [];
    for (const [x, z] of R0.lounge) {
      inn.cyl(x, z, 0.45, 0.45, FY + 0.4, FY + 0.45, wood, [0.4, 0], 14, true);
      inn.cyl(x, z, 0.06, 0.08, FY, FY + 0.4, gold, GM, 8, false);
      // club chairs in deep red velvet, facing the table
      for (const a of R0.loungeA) {
        const cx = x + Math.sin(a) * 1.0, cz = z + Math.cos(a) * 1.0, h = a + Math.PI, vel = _c('#6a1a2a');
        inn.obox(cx, cz, 0.74, 0.74, FY, FY + 0.42, h, vel, RM.fabric);
        inn.obox(cx - Math.sin(h) * 0.31, cz - Math.cos(h) * 0.31, 0.74, 0.14, FY + 0.42, FY + 0.98, h, vel, RM.fabric);
        for (const sd of [-1, 1]) inn.obox(cx + Math.cos(h) * 0.31 * sd, cz - Math.sin(h) * 0.31 * sd, 0.13, 0.74, FY + 0.42, FY + 0.64, h, vel, RM.fabric);
        this.lounge.push({ x: cx, z: cz, h });
      }
    }
    // ---- the name: over the canopy, and on the tower's crown ----
    this.sign(Cn, T);
    // ---- meshes ----
    const add = (pb, mat, shadow = true) => { if (!pb.p.length && !pb.count) return null; const m = new THREE.Mesh(pb.build(), mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };
    add(fac, Facade.mat);
    add(ext, pbrMaterial({ key: 'resX' }));
    // inside, the room is lit: a warm fill on everything, brighter under the chandeliers and over the bar
    const pools = [...this.chandeliers.map(([x, z]) => new THREE.Vector4(x, CY - 2.2, z, 0.55)), new THREE.Vector4(R0.bar.x, FY + 2.2, R0.bar.z, 0.45), new THREE.Vector4((R0.stage.x0 + R0.stage.x1) / 2, FY + 2.5, R0.stage.z1, 0.5)];
    this.fillU = { uFill: { value: 0.3 }, uFillCol: { value: new THREE.Color(1.0, 0.84, 0.66) }, uPools: { value: pools }, uFillTop: { value: CY + 0.05 } };
    this.inMat = this.withFill(pbrMaterial({ key: 'resI', mat: { envMapIntensity: 0.7 } }));
    add(inn, this.inMat);
    const carpetTex = makeCarpetTexture();
    const cm = this.withFill(pbrMaterial({ key: 'resC', map: carpetTex }));
    add(carpet, cm, false);
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff });
    add(lights, this.glowMat, false);
    this.screenMat = new THREE.MeshBasicMaterial({ map: makeSlotAtlas(), color: new THREE.Color(0.92, 0.92, 0.92) });
    add(screens, this.screenMat, false);
    this.bulbMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff });
    add(bulbs, this.bulbMat, false);
    this.crystalMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.25, 1.2, 1.1) });
    add(crystal, this.crystalMat, false);
    this.cageSign(R0.cage, FY);
    const glass = new THREE.MeshStandardMaterial({ color: 0x2a2416, transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0.2, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false, vertexColors: true });
    const gm = add(glassB, glass, false); if (gm) gm.renderOrder = 2;
    // the roulette wheels: they turn (Resort.update)
    this.wheels = [];
    const wTex = makeWheelTexture(), wTop = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.35, metalness: 0.15 });
    const wSide = new THREE.MeshStandardMaterial({ color: 0x3a1c0c, roughness: 0.4 }), goldM = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.3, metalness: 1.0 });
    for (const [x, z] of R0.rl) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.025, 38), [wSide, wTop, wSide]);
      w.position.set(x + 1.08, FY + 0.93, z); w.receiveShadow = true; scene.add(w);
      const tur = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 12), goldM); tur.position.y = 0.06; w.add(tur);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.012), goldM); bar.position.y = 0.085; w.add(bar);
      this.wheels.push({ m: w, v: 0.6 + Math.random() * 0.5 });
    }
    // the velvet ropes across the doors: up for anyone not dressed for the place (or barred), down for the rest
    this.ropeMeshes = [];
    const ropeM = new THREE.MeshStandardMaterial({ color: 0x8a1424, roughness: 0.85 });
    for (const [d0, d1] of R0.doors) {
      const zr = B.z1 + 0.32, xs = [d0 + 0.2, (d0 + d1) / 2, d1 - 0.2];
      for (const x of xs) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), goldM); post.position.set(x, FY + 0.475, zr); post.castShadow = true; scene.add(post);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.04, 14), goldM); base.position.set(x, FY + 0.02, zr); scene.add(base);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), goldM); top.position.set(x, FY + 0.97, zr); scene.add(top);
      }
      for (let i = 0; i < 2; i++) {
        const pts = [];
        for (let k = 0; k <= 10; k++) { const f = k / 10; pts.push(new THREE.Vector3(lerp(xs[i], xs[i + 1], f), FY + 0.9 - 0.2 * Math.sin(Math.PI * f), zr)); }
        const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.022, 6, false), ropeM);
        rope.castShadow = true; scene.add(rope); this.ropeMeshes.push(rope);
      }
    }
    this.ropesOn = true;
    // the fountains' water and spray
    this.water = [];
    for (const [x, z] of R0.fountains) {
      const wm = new THREE.MeshStandardMaterial({ color: 0x5ac8e0, emissive: 0x0a4a68, emissiveIntensity: 0.4, transparent: true, opacity: 0.8, roughness: 0.05, depthWrite: false });
      const w = new THREE.Mesh(new THREE.CircleGeometry(2.7, 32).rotateX(-Math.PI / 2), wm); w.position.set(x, FY + 0.55, z); w.renderOrder = 2; scene.add(w);
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.35, 2.6, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
      sp.position.set(x, FY + 2.8, z); sp.renderOrder = 3; scene.add(sp);
      this.water.push({ w, sp });
    }
  },
  // a material that lights itself, as the room's lamps would: albedo x a warm colour x (a base amount plus pools
  // of light round the chandeliers, the bar and the stage); nothing above the ceiling (the roof outside)
  withFill(m) {
    const base = m.onBeforeCompile, U = this.fillU;
    m.onBeforeCompile = sh => {
      base(sh);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPf;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWPf = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFill, uFillTop; uniform vec3 uFillCol; uniform vec4 uPools[6]; varying vec3 vWPf;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float k = uFill; for (int i = 0; i < 6; i++) { vec3 d = vWPf - uPools[i].xyz; k += uPools[i].w * max(0.0, 1.0 - dot(d, d) / 110.0); }
          totalEmissiveRadiance += diffuseColor.rgb * uFillCol * k * step(vWPf.y, uFillTop); }`);
    };
    const key = m.customProgramCacheKey;
    m.customProgramCacheKey = () => key() + 'F';
    return m;
  },
  // CASHIER in gold letters on the cage's dark wood, over the windows
  cageSign(C, FY) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96;
    const draw = () => {
      const g = c.getContext('2d');
      g.fillStyle = '#2a1408'; g.fillRect(0, 0, 1024, 96);
      g.strokeStyle = '#c9a24a'; g.lineWidth = 4; g.strokeRect(6, 6, 1012, 84);
      g.fillStyle = '#f2d488'; g.font = '700 58px "Big Shoulders Display", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('C A S H I E R', 512, 50, 900);
    };
    draw();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 0.79), mat); m.position.set((C.x0 + C.x1) / 2, FY + 3.25, C.z1 + 0.012); scene.add(m);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; }).catch(() => {});
  },
  // the name in gold on deep red: a sign along the canopy's front, and one on each side of the tower's crown
  sign(Cn, T) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const draw = () => {
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, '#3a0e1a'); grd.addColorStop(1, '#22070f');
      g.fillStyle = grd; g.fillRect(0, 0, 1024, 128);
      g.strokeStyle = '#e8c46a'; g.lineWidth = 5; g.strokeRect(8, 8, 1008, 112);
      for (let x = 26; x < 1000; x += 30) { g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x, 18, 3.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x, 110, 3.5, 0, TAU); g.fill(); }
      g.fillStyle = '#f7dd8a'; g.font = '700 64px "Big Shoulders Display", Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(CASINO_NAME, 512, 66, 940);
    };
    draw();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.2, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.7 });
    const put = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
    put(Cn.x1 - Cn.x0 - 2, (Cn.x1 - Cn.x0 - 2) / 8, (Cn.x0 + Cn.x1) / 2, Cn.y + 1.0 + (Cn.x1 - Cn.x0 - 2) / 16, Cn.z1 - 0.2, 0);
    put(T.x1 - T.x0 - 10, (T.x1 - T.x0 - 10) / 8, (T.x0 + T.x1) / 2, T.h + 2.55, T.z1 - 1.98, 0);
    put(T.z1 - T.z0 - 5, (T.z1 - T.z0 - 5) / 8, T.x1 - 1.98, T.h + 2.55, (T.z0 + T.z1) / 2, Math.PI / 2);
    put(T.z1 - T.z0 - 5, (T.z1 - T.z0 - 5) / 8, T.x0 + 1.98, T.h + 2.55, (T.z0 + T.z1) / 2, -Math.PI / 2);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; }).catch(() => {});
  },
  setRopes(on) { if (this.ropesOn === on || !this.ropeMeshes) return; this.ropesOn = on; for (const m of this.ropeMeshes) m.visible = on; },
  update(t) {
    const n = Time.night;
    if (this.wheels) for (const W of this.wheels) W.m.rotation.y = t * W.v;
    if (this.bulbMat) this.bulbMat.color.setScalar(0.9 + 1.4 * smooth01((n - 0.15) / 0.5));
    if (this.glowMat) this.glowMat.color.setScalar(0.8);
    if (this.water) for (const W of this.water) { W.w.material.emissiveIntensity = 0.3 + 1.0 * n; W.sp.scale.y = 1 + 0.06 * Math.sin(t * 7 + W.w.position.x); W.sp.material.opacity = 0.3 + 0.08 * Math.sin(t * 11 + W.w.position.x); }
  },
};
// the casino's carpet: deep red with a gold lattice and medallions, 4 m to the repeat
function makeCarpetTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7a1424'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(214,170,80,0.85)'; g.lineWidth = 6;
  for (let k = -1; k <= 4; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128 + 512, 512); g.stroke(); g.beginPath(); g.moveTo(k * 128 + 512, 0); g.lineTo(k * 128, 512); g.stroke(); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * 128 + 64, y = j * 128 + 64;
    g.fillStyle = '#2a0a12'; g.beginPath(); g.arc(x, y, 30, 0, TAU); g.fill();
    g.strokeStyle = '#d6aa50'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 24, 0, TAU); g.stroke();
    g.fillStyle = '#d6aa50'; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 3.5, 0, TAU); g.fill(); }
  }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
  return tex;
}
// a roulette wheel seen from above: 38 pockets round the rim (red and black, the two green zeros), wood inside
function makeWheelTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), C = 128;
  g.fillStyle = '#3a1c0c'; g.fillRect(0, 0, 256, 256);
  const order = [0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, 37, 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2];
  for (let k = 0; k < 38; k++) {
    const a0 = k / 38 * TAU, a1 = (k + 1) / 38 * TAU, n = order[k];
    g.fillStyle = n === 0 || n === 37 ? '#1a8a4a' : RL_RED.has(n) ? '#b81c28' : '#141416';
    g.beginPath(); g.arc(C, C, 122, a0, a1); g.arc(C, C, 84, a1, a0, true); g.closePath(); g.fill();
    g.strokeStyle = '#d6b060'; g.lineWidth = 2; g.beginPath(); g.moveTo(C + Math.cos(a0) * 70, C + Math.sin(a0) * 70); g.lineTo(C + Math.cos(a0) * 122, C + Math.sin(a0) * 122); g.stroke();
  }
  g.strokeStyle = '#d6b060'; g.lineWidth = 3; g.beginPath(); g.arc(C, C, 84, 0, TAU); g.stroke(); g.beginPath(); g.arc(C, C, 123, 0, TAU); g.stroke();
  g.fillStyle = '#6a3a1a'; g.beginPath(); g.arc(C, C, 82, 0, TAU); g.fill();
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; g.strokeStyle = '#d6b060'; g.lineWidth = 5; g.beginPath(); g.moveTo(C, C); g.lineTo(C + Math.cos(a) * 70, C + Math.sin(a) * 70); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
  return tex;
}
// the slot machines' games (all invented): a name in lights on the topper, three reels on the screen
const SLOT_GAMES = [
  { name: 'LUCKY 7s', a: '#7a0c14', b: '#e8323a', ink: '#ffe08a', syms: ['7', '7', 'BAR'] },
  { name: 'GOLD RUSH', a: '#4a2a06', b: '#d8a038', ink: '#fff2c0', syms: ['$', 'BAR', '$'] },
  { name: 'WILD WAVES', a: '#06303a', b: '#2ab0c8', ink: '#e8fbff', syms: ['≈', '7', '≈'] },
  { name: 'CHERRY BOMB', a: '#5a0a2a', b: '#ff3a8a', ink: '#ffe0f0', syms: ['●', '●', 'BAR'] },
  { name: 'DIAMOND TIDE', a: '#24124a', b: '#8a5aff', ink: '#e8f0ff', syms: ['◆', '◆', '7'] },
  { name: 'FIRE BELLS', a: '#4a1404', b: '#ff7a1a', ink: '#fff0c8', syms: ['BELL', '7', 'BELL'] },
  { name: 'TRIPLE BAR', a: '#0a2a10', b: '#3ac85a', ink: '#f0ffe8', syms: ['BAR', 'BAR', 'BAR'] },
  { name: 'MOON PEARL', a: '#0c1838', b: '#5a7ad8', ink: '#f2f4ff', syms: ['○', '7', '○'] },
];
SLOT_GAMES.forEach((g, i) => { g.i = i; });
// (cells of 256 x 256: the topper's 56 px at the top, the screen's 200 under it; v measured from the bottom)
function slotUV(g) { const cx = g.i % 4, cy = Math.floor(g.i / 4), u0 = cx / 4, u1 = (cx + 1) / 4, top = 1 - cy * 0.5; return [u0 + 0.002, u1 - 0.002, top - 0.004, top - 56 / 512, top - 0.5 + 0.004]; }
function makeSlotAtlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const draw = () => {
    for (const G of SLOT_GAMES) {
      const x0 = (G.i % 4) * 256, y0 = Math.floor(G.i / 4) * 256;
      // the topper: the name on a gradient, a row of bulbs above and below
      let grd = g.createLinearGradient(0, y0, 0, y0 + 56); grd.addColorStop(0, G.b); grd.addColorStop(1, G.a);
      g.fillStyle = grd; g.fillRect(x0, y0, 256, 56);
      g.fillStyle = '#fff4c8'; for (let x = 8; x < 256; x += 16) { g.beginPath(); g.arc(x0 + x, y0 + 5, 2.6, 0, TAU); g.arc(x0 + x, y0 + 51, 2.6, 0, TAU); g.fill(); }
      g.font = '800 30px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.strokeStyle = G.a; g.strokeText(G.name, x0 + 128, y0 + 29, 236); g.fillStyle = G.ink; g.fillText(G.name, x0 + 128, y0 + 29, 236);
      // the screen: a dark field in the game's colours, WIN UP TO, three reels with a payline, the credits
      const sy = y0 + 56;
      grd = g.createLinearGradient(0, sy, 0, sy + 200); grd.addColorStop(0, G.a); grd.addColorStop(0.5, '#0a0a12'); grd.addColorStop(1, G.a);
      g.fillStyle = grd; g.fillRect(x0, sy, 256, 200);
      g.font = '700 17px Georgia, serif'; g.fillStyle = G.ink; g.fillText('WIN UP TO 5,000', x0 + 128, sy + 18);
      for (let r = 0; r < 3; r++) {
        const rx = x0 + 18 + r * 76;
        g.fillStyle = '#f6f2e8'; g.fillRect(rx, sy + 34, 68, 122);
        g.strokeStyle = G.b; g.lineWidth = 3; g.strokeRect(rx, sy + 34, 68, 122);
        const s = G.syms[r], big = s.length > 2 ? 22 : 46;
        g.font = `800 ${big}px Georgia, serif`; g.fillStyle = s === '7' ? '#d81e2a' : s === 'BAR' ? '#141414' : s === '$' ? '#2a8a3a' : G.b;
        g.fillText(s, rx + 34, sy + 96);
        g.font = '700 16px Georgia, serif'; g.globalAlpha = 0.45; g.fillText(G.syms[(r + 1) % 3], rx + 34, sy + 50); g.fillText(G.syms[(r + 2) % 3], rx + 34, sy + 142); g.globalAlpha = 1;
      }
      g.fillStyle = 'rgba(232,50,58,0.85)'; g.fillRect(x0 + 12, sy + 94, 232, 3);
      g.fillStyle = '#000'; g.fillRect(x0 + 16, sy + 166, 224, 26);
      g.font = '700 15px "Courier New", monospace'; g.fillStyle = '#ffd23a'; g.textAlign = 'left'; g.fillText('CREDITS ' + (1000 + G.i * 375), x0 + 24, sy + 180); g.textAlign = 'right'; g.fillText('BET 25', x0 + 232, sy + 180); g.textAlign = 'center';
    }
  };
  draw();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; }).catch(() => {});
  return tex;
}
