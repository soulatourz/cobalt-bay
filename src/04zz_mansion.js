// ============================================================
// V64: the mansion, made over. Behind the house, the car gallery: a long hall open to the driveway, seventeen cars
// in two rows on a dark polished floor under strip lights, a glass band over the front and a deep roof; at its west
// end the workshop (the two-post lift, the tyre machines, the tool chests and the bench, a roll-up door). The
// driveway runs along the back of the house from the motor court. In the court a fountain with lawn round it,
// lawns and palms along the railing, hedges and garden lights; travertine on the house's walls and a canopy over the
// front door. Inside, more of a home: armchairs by the fire, shelves, floor lamps, a chandelier over the dining
// table, a cooktop and its hood, a table in the hall with flowers, a study corner by the glass, a bench at the foot
// of the bed. (The walls and what's solid are in 02b_estate.js; the people who work here in 10zv_household.js.)
// ============================================================
const Mansion = {
  door: null, fountain: null, sprayT: 0,
  // (what's solid, added after the collision grid was built: into the grid as well)
  box(x0, x1, z0, z1, h, kind = 'bldg') { const b = { x0, x1, z0, z1, h, kind, isBox: true }; City.boxes.push(b); Grid.add(b, x0, z0, x1, z1); return b; },
  circle(x, z, r, h, kind = 'solid', ref = null) { const c = { x, z, r, h, kind, ref, isBox: false }; City.circles.push(c); Grid.add(c, x - r, z - r, x + r, z + r); return c; },
  init() {
    const E = EST, Y = E.y, FY = E.floorY, A = E.gallery, K = E.work, top = Y + A.h;
    const ext = new PBRBuilder(), inn = new PBRBuilder(), lights = new PBRBuilder(), glassB = new PBRBuilder(), road = new PBRBuilder(), floor = new PBRBuilder(), stoneB = new PBRBuilder();
    const steel = _c('#2a2c30'), white = _c('#f4f2ec'), wall = _c('#ece9e2'), bronze = _c('#6a5238'), rmM = RM.metal, rmS = RM.stucco, fab = RM.fabric;
    const R = mulberry32(6464);
    // travertine: warm stone in courses, each block a shade apart (x0..x1 along the wall at z, or z0..z1 at x)
    const trav = ['#d9ccb4', '#d2c3a8', '#ddd1bb', '#cfc0a4', '#d6c8ae'];
    const clad = (ax, az, bx, bz, y0, y1, out) => {
      const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, ch = 0.6;
      for (let y = y0, row = 0; y < y1 - 0.01; y += ch, row++) {
        const yt = Math.min(y1, y + ch);
        let u = row % 2 ? -0.6 : 0;
        while (u < L) {
          const u0 = Math.max(0, u), u1 = Math.min(L, u + 1.2 + R() * 0.4);
          const c = _c(trav[(R() * trav.length) | 0]);
          const p0 = [ax + tx * u0, az + tz * u0], p1 = [ax + tx * u1, az + tz * u1];
          const ox = out[0] * 0.07, oz = out[2] * 0.07, g = 0.012;
          stoneB.quadOut([p0[0] + ox + tx * g, y + g, p0[1] + oz + tz * g], [p1[0] + ox - tx * g, y + g, p1[1] + oz - tz * g], [p1[0] + ox - tx * g, yt - g, p1[1] + oz - tz * g], [p0[0] + ox + tx * g, yt - g, p0[1] + oz + tz * g], c, [0.75, 0], out);
          u = u1;
        }
      }
      // the mortar behind the blocks
      const ox = out[0] * 0.05, oz = out[2] * 0.05;
      stoneB.quadOut([ax + ox, y0, az + oz], [bx + ox, y0, bz + oz], [bx + ox, y1, bz + oz], [ax + ox, y1, az + oz], _c('#a89a82'), [0.9, 0], out);
    };

    // ======== the car gallery ========
    // the walls, outside: travertine on the two ends and on the workshop's front, white stucco along the back
    const wq = (ax, az, bx, bz, y0, y1, out, col = white) => ext.quadOut([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], col, rmS, out);
    wq(A.x1, A.z0, A.x0, A.z0, Y - 0.3, top, [0, 0, -1]);
    clad(A.x0, A.z0, A.x0, A.z1, Y - 0.2, top, [-1, 0, 0]);
    clad(A.x1, A.z1, A.x1, A.z0, Y - 0.2, top, [1, 0, 0]);
    // the workshop's front: stone either side of the roll-up door, a window, the wall over the door
    clad(K.x0, A.z1, K.door[0], A.z1, Y - 0.2, top, [0, 0, 1]);
    clad(K.door[1], A.z1, 214.4, A.z1, Y - 0.2, top, [0, 0, 1]);
    clad(220.6, A.z1, K.x1 + 0.2, A.z1, Y - 0.2, top, [0, 0, 1]);
    clad(214.4, A.z1, 220.6, A.z1, Y - 0.2, Y + 1.2, [0, 0, 1]);
    clad(214.4, A.z1, 220.6, A.z1, Y + 3.4, top, [0, 0, 1]);
    clad(K.door[0], A.z1, K.door[1], A.z1, Y + K.doorH, top, [0, 0, 1]);
    glassB.quad([214.4, Y + 1.2, A.z1 + 0.02], [220.6, Y + 1.2, A.z1 + 0.02], [220.6, Y + 3.4, A.z1 + 0.02], [214.4, Y + 3.4, A.z1 + 0.02], _c('#ffffff'), [0.04, 0]);
    for (const x of [214.4, 217.5, 220.6]) ext.box(x - 0.04, x + 0.04, Y + 1.2, Y + 3.4, A.z1 - 0.02, A.z1 + 0.08, steel, rmM);
    // the roll-up door's housing over the opening, and its guides
    ext.box(K.door[0] - 0.1, K.door[1] + 0.1, Y + K.doorH, Y + K.doorH + 0.45, A.z1 - 0.7, A.z1 - 0.1, _c('#5a5e64'), rmM);
    for (const x of [K.door[0] - 0.12, K.door[1] + 0.02]) ext.box(x, x + 0.1, Y, Y + K.doorH, A.z1 - 0.5, A.z1 - 0.1, steel, rmM);
    // the hall's front: open to the driveway below a steel beam, a band of glass above it, a thin post at each end
    ext.box(K.x1 - 0.2, A.x1, Y + 4.0, Y + 4.25, A.z1 - 0.25, A.z1 + 0.05, steel, rmM);
    for (let x = K.x1; x < A.x1 - 0.1; x += 3.3) {
      const x1 = Math.min(x + 3.3, A.x1);
      glassB.quad([x, Y + 4.25, A.z1 - 0.1], [x1, Y + 4.25, A.z1 - 0.1], [x1, top - 0.05, A.z1 - 0.1], [x, top - 0.05, A.z1 - 0.1], _c('#ffffff'), [0.04, 0]);
      ext.box(x - 0.03, x + 0.03, Y + 4.25, top, A.z1 - 0.14, A.z1 - 0.06, steel, rmM);
    }
    // the roof: a deep slab with a wood soffit under the overhang along the front, lights set in it
    const rx0 = A.x0 - 0.6, rx1 = A.x1 + 0.6, rz0 = A.z0 - 0.6, rz1 = A.z1 + 1.8;
    ext.box(rx0, rx1, top, top + 0.45, rz0, rz1, white, RM.paint);
    ext.box(rx0, rx1, top + 0.45, top + 0.5, rz0, rz1, _c('#8a8a86'), RM.conc);
    inn.quadOut([rx0, top - 0.01, A.z1], [rx1, top - 0.01, A.z1], [rx1, top - 0.01, rz1], [rx0, top - 0.01, rz1], _c('#a87850'), RM.wood, [0, -1, 0]);
    for (let x = A.x0 + 3; x < A.x1; x += 6) lights.box(x - 0.14, x + 0.14, top - 0.03, top - 0.01, A.z1 + 0.8, A.z1 + 1.08, _c('#fff0d8'), [0, 0]);
    // on the roof, solar panels (they keep the cars charged): rows of dark glass tilted to the south, each panel in a
    // thin silver frame, on a steel rail front and back, a walkway between the rows
    {
      const ry = top + 0.5, pz = 1.9, gap = 1.5, pw = 1.04;
      for (let z = A.z0 + 1.2; z + pz < A.z1 - 0.4; z += pz + gap) {
        const yb = ry + 0.66, yf = ry + 0.2, z1 = z + pz;
        ext.box(A.x0 + 1.0, A.x1 - 1.0, ry, yb - 0.04, z + 0.05, z + 0.12, steel, rmM);
        ext.box(A.x0 + 1.0, A.x1 - 1.0, ry, yf - 0.04, z1 - 0.12, z1 - 0.05, steel, rmM);
        for (let x = A.x0 + 1.2; x + pw < A.x1 - 1.0; x += pw + 0.04) {
          ext.quadOut([x, yb, z], [x + pw, yb, z], [x + pw, yf, z1], [x, yf, z1], _c('#b8bcc2'), rmM, [0, 0.97, 0.24]);
          ext.quadOut([x + 0.03, yb + 0.006, z + 0.04], [x + pw - 0.03, yb + 0.006, z + 0.04], [x + pw - 0.03, yf + 0.006, z1 - 0.04], [x + 0.03, yf + 0.006, z1 - 0.04], _c('#16223a'), [0.16, 0.4], [0, 0.97, 0.24]);
        }
      }
    }
    // inside: white walls, the ceiling, a dark satin floor in the hall (polished, not a mirror) and grey epoxy in the
    // workshop
    const iw = (ax, az, bx, bz, out) => inn.quadOut([ax, Y, az], [bx, Y, bz], [bx, top - 0.3, bz], [ax, top - 0.3, az], wall, rmS, out);
    iw(A.x0 + 0.4, A.z0 + 0.4, A.x1 - 0.4, A.z0 + 0.4, [0, 0, 1]);
    iw(A.x0 + 0.4, A.z0 + 0.4, A.x0 + 0.4, A.z1 - 0.4, [1, 0, 0]);
    iw(A.x1 - 0.4, A.z0 + 0.4, A.x1 - 0.4, A.z1 - 0.1, [-1, 0, 0]);
    iw(A.x0 + 0.4, A.z1 - 0.4, K.door[0] - 0.1, A.z1 - 0.4, [0, 0, -1]); iw(K.door[1] + 0.1, A.z1 - 0.4, K.x1 - 0.2, A.z1 - 0.4, [0, 0, -1]);
    // the wall between the workshop and the hall (both faces), with its door
    for (const [xx, nx] of [[K.x1 - 0.2, -1], [K.x1 + 0.2, 1]]) {
      inn.quadOut([xx, Y, A.z0 + 0.4], [xx, Y, K.pdoor[0]], [xx, top - 0.3, K.pdoor[0]], [xx, top - 0.3, A.z0 + 0.4], wall, rmS, [nx, 0, 0]);
      inn.quadOut([xx, Y, K.pdoor[1]], [xx, Y, A.z1], [xx, top - 0.3, A.z1], [xx, top - 0.3, K.pdoor[1]], wall, rmS, [nx, 0, 0]);
      inn.quadOut([xx, Y + 2.3, K.pdoor[0]], [xx, Y + 2.3, K.pdoor[1]], [xx, top - 0.3, K.pdoor[1]], [xx, top - 0.3, K.pdoor[0]], wall, rmS, [nx, 0, 0]);
    }
    inn.box(K.x1 - 0.21, K.x1 + 0.21, Y, Y + 2.3, K.pdoor[0] - 0.06, K.pdoor[0], steel, rmM); inn.box(K.x1 - 0.21, K.x1 + 0.21, Y, Y + 2.3, K.pdoor[1], K.pdoor[1] + 0.06, steel, rmM);
    inn.quadOut([A.x0, top - 0.3, A.z0], [A.x1, top - 0.3, A.z0], [A.x1, top - 0.3, A.z1], [A.x0, top - 0.3, A.z1], _c('#f2f0ea'), rmS, [0, -1, 0]);
    floor.quad([K.x1, Y + 0.015, A.z0], [K.x1, Y + 0.015, A.z1], [A.x1, Y + 0.015, A.z1], [A.x1, Y + 0.015, A.z0], _c('#4c4a46'), [0.38, 0.02]);
    floor.quad([A.x0, Y + 0.015, A.z0], [A.x0, Y + 0.015, A.z1], [K.x1, Y + 0.015, A.z1], [K.x1, Y + 0.015, A.z0], _c('#8c8882'), [0.7, 0]);
    // the hall: each bay outlined in white, a strip light down the middle of each row, spots on the cars
    for (const [bx, bz] of E.bays.slice(8)) {
      for (const sx of [-1.75, 1.75]) inn.box(bx + sx - 0.04, bx + sx + 0.04, Y + 0.02, Y + 0.025, bz - 2.9, bz + 2.9, _c('#e8e6e0'), [0.6, 0]);
      lights.cyl(bx, bz, 0.22, 0.22, top - 0.33, top - 0.3, _c('#fff6e8'), [0, 0], 10, true);
    }
    for (const z of [-249, -232, -222]) lights.box(K.x1 + 1.2, A.x1 - 1.2, top - 0.36, top - 0.3, z - 0.07, z + 0.07, _c('#f4f8ff'), [0, 0]);
    // at the east end, a lounge to look at them from: a low leather sofa facing down the rows, a rug, a side table
    // with a decanter, a bar cart, the name in light on the end wall
    {
      const lx = A.x1 - 2.2, lz = -236, tan = _c('#7a4a2a'), blk = _c('#1a1a1c'), brass = _c('#b08a4a');
      inn.box(lx - 2.6, lx + 0.4, Y, Y + 0.012, lz - 3.4, lz + 3.4, _c('#4a4038'), fab);
      inn.box(lx - 0.45, lx + 0.45, Y, Y + 0.42, lz - 1.6, lz + 1.6, tan, fab);
      inn.box(lx + 0.25, lx + 0.5, Y + 0.42, Y + 0.85, lz - 1.6, lz + 1.6, tan, fab);
      for (const s of [-1, 1]) inn.box(lx - 0.45, lx + 0.5, Y + 0.42, Y + 0.62, lz + s * 1.6 - 0.12, lz + s * 1.6 + 0.12, tan, fab);
      this.box(lx - 0.45, lx + 0.5, lz - 1.72, lz + 1.72, Y + 0.85);
      inn.cyl(lx - 1.4, lz, 0.5, 0.5, Y + 0.4, Y + 0.44, blk, [0.2, 0.1], 20, true);
      inn.cyl(lx - 1.4, lz, 0.05, 0.05, Y, Y + 0.4, brass, rmM, 6, false);
      inn.cyl(lx - 1.4, lz + 0.15, 0.06, 0.08, Y + 0.44, Y + 0.66, _c('#c8a060'), [0.1, 0], 8, true);
      this.circle(lx - 1.4, lz, 0.5, Y + 0.45);
      inn.box(lx - 0.3, lx + 0.3, Y, Y + 0.85, lz + 2.4, lz + 3.2, brass, rmM);
      for (let k = 0; k < 5; k++) inn.cyl(lx - 0.15 + (k % 3) * 0.15, lz + 2.6 + (k > 2 ? 0.3 : 0), 0.04, 0.04, Y + 0.85, Y + 1.15, _c(['#5a2a1a', '#c8a060', '#2a4a2a'][k % 3]), [0.1, 0], 6, true);
      this.box(lx - 0.3, lx + 0.3, lz + 2.4, lz + 3.2, Y + 1.0);
      // the name in light on the end wall: a bar of blue under a bar of white
      lights.box(A.x1 - 0.43, A.x1 - 0.41, Y + 2.6, Y + 2.7, lz - 2.5, lz + 2.5, _c('#f4f8ff'), [0, 0]);
      lights.box(A.x1 - 0.43, A.x1 - 0.41, Y + 2.4, Y + 2.46, lz - 2.0, lz + 2.0, _c('#3a8aff'), [0, 0]);
    }
    // a low wall of light along the back: a strip at the foot of the back wall
    lights.box(K.x1 + 0.5, A.x1 - 0.5, Y + 0.03, Y + 0.09, A.z0 + 0.41, A.z0 + 0.45, _c('#fff0d8'), [0, 0]);
    // ======== the workshop ========
    const red = _c('#b0161a'), blk = _c('#151617'), chrome = _c('#c8ccd0'), yel = _c('#f2c230'), grey = _c('#3a3c40');
    const T = K.tt;
    // the service bay outlined in yellow, and the lift: two red posts, the bar over the top, the arms folded at the
    // foot, the power unit on one post
    for (const sx of [-2.4, 2.4]) inn.box(T[0] + sx - 0.06, T[0] + sx + 0.06, Y + 0.02, Y + 0.025, T[1] - 4.2, T[1] + 4.2, yel, [0.6, 0]);
    for (const sz of [-4.2, 4.2]) inn.box(T[0] - 2.4, T[0] + 2.4, Y + 0.02, Y + 0.025, T[1] + sz - 0.06, T[1] + sz + 0.06, yel, [0.6, 0]);
    for (const sx of [-1.75, 1.75]) {
      inn.box(T[0] + sx - 0.17, T[0] + sx + 0.17, Y, Y + 3.4, T[1] - 0.17, T[1] + 0.17, red, [0.4, 0.3]);
      inn.box(T[0] + sx - 0.3, T[0] + sx + 0.3, Y, Y + 0.04, T[1] - 0.3, T[1] + 0.3, blk, rmM);
      for (const az of [-1, 1]) inn.box(T[0] + sx * 0.55 - 0.06, T[0] + sx * 0.92, Y + 0.08, Y + 0.16, T[1] + az * 0.18 - 0.07, T[1] + az * 0.18 + 0.07 + az * 0.9, grey, rmM);
    }
    inn.box(T[0] - 1.92, T[0] + 1.92, Y + 3.3, Y + 3.45, T[1] - 0.12, T[1] + 0.12, red, [0.4, 0.3]);
    inn.box(T[0] + 1.92, T[0] + 2.3, Y + 1.0, Y + 1.6, T[1] - 0.2, T[1] + 0.2, blk, rmM);
    // tool chests along the back wall: red, drawers in rows, a steel top
    for (let x = K.x0 + 2; x < K.x1 - 3.4; x += 1.9) {
      inn.box(x, x + 1.8, Y, Y + 1.0, A.z0 + 0.4, A.z0 + 1.1, red, [0.35, 0.3]);
      inn.box(x, x + 1.8, Y + 1.0, Y + 1.05, A.z0 + 0.4, A.z0 + 1.12, chrome, rmM);
      for (let k = 0; k < 5; k++) inn.box(x + 0.15, x + 1.65, Y + 0.15 + k * 0.17, Y + 0.17 + k * 0.17, A.z0 + 1.1, A.z0 + 1.12, chrome, rmM);
      inn.box(x + 0.1, x + 1.7, Y + 1.05, Y + 1.75, A.z0 + 0.4, A.z0 + 0.8, red, [0.35, 0.3]);
    }
    // a pegboard with the tools on it, over the bench along the east wall
    inn.box(K.x1 - 0.32, K.x1 - 0.22, Y + 1.15, Y + 2.6, -252, -240, _c('#c8b088'), [0.8, 0]);
    for (let k = 0; k < 26; k++) { const z = -251.6 + (k % 13) * 0.88, y = Y + 1.45 + Math.floor(k / 13) * 0.6; inn.box(K.x1 - 0.36, K.x1 - 0.32, y, y + 0.35 + R() * 0.15, z, z + 0.08 + R() * 0.1, k % 3 ? chrome : red, rmM); }
    inn.box(K.x1 - 1.3, K.x1 - 0.2, Y + 0.9, Y + 0.95, -252, -240, _c('#8a6a4a'), RM.wood);
    inn.box(K.x1 - 1.25, K.x1 - 0.25, Y, Y + 0.9, -252, -240, grey, rmM);
    // the tyre changer and the wheel balancer on the west wall, tyres stacked on a rack
    inn.box(K.x0 + 0.4, K.x0 + 1.3, Y, Y + 0.9, -250.5, -248.9, red, [0.4, 0.3]);
    inn.cyl(K.x0 + 0.85, -249.7, 0.42, 0.42, Y + 0.9, Y + 0.97, chrome, rmM, 16, true);
    inn.box(K.x0 + 0.5, K.x0 + 0.62, Y + 0.9, Y + 1.7, -250.3, -250.18, grey, rmM);
    inn.box(K.x0 + 0.4, K.x0 + 1.2, Y, Y + 1.2, -246.4, -245.2, _c('#2a5a9a'), [0.4, 0.2]);
    inn.cyl(K.x0 + 0.85, -245.8, 0.08, 0.08, Y + 0.95, Y + 1.0, chrome, rmM, 8, true);
    for (let k = 0; k < 8; k++) { const z = -243.6 + (k % 4) * 0.75, yy = Y + 0.4 + Math.floor(k / 4) * 0.85; inn.cyl(K.x0 + 0.75, z, 0.33, 0.33, yy - 0.12, yy + 0.12, _c('#1a1a1c'), [0.9, 0], 14, true); }
    inn.box(K.x0 + 0.4, K.x0 + 1.2, Y + 0.25, Y + 0.28, -244.1, -241.0, grey, rmM); inn.box(K.x0 + 0.4, K.x0 + 1.2, Y + 1.1, Y + 1.13, -244.1, -241.0, grey, rmM);
    // the compressor, an oil drum, a rolling jack, the mechanic's desk in the corner by the door
    inn.cyl(K.x0 + 1.1, -255.6, 0.42, 0.42, Y + 0.2, Y + 1.4, red, [0.4, 0.3], 14, true);
    inn.cyl(K.x0 + 2.3, -255.8, 0.3, 0.3, Y, Y + 0.9, _c('#1d4a8a'), [0.5, 0.2], 12, true);
    inn.box(214.6, 216.2, Y, Y + 0.18, -238.6, -237.6, red, [0.4, 0.3]);
    inn.box(215.6, 217.4, Y + 0.18, Y + 0.24, -238.25, -237.95, red, [0.4, 0.3]);
    inn.box(199.4, 201.6, Y + 0.72, Y + 0.76, -219.4, -216.2, _c('#8a6a4a'), RM.wood);
    inn.box(199.4, 199.5, Y, Y + 0.72, -219.4, -216.2, grey, rmM); inn.box(201.5, 201.6, Y, Y + 0.72, -219.4, -216.2, grey, rmM);
    lights.box(199.9, 200.9, Y + 0.76, Y + 1.12, -218.2, -218.15, _c('#9ac8ff'), [0, 0]);
    // strip lights over the workshop
    for (const x of [203, 210, 217]) lights.box(x - 0.08, x + 0.08, top - 0.36, top - 0.3, A.z0 + 2, A.z1 - 2, _c('#f4f8ff'), [0, 0]);
    // the roll-up door: its own mesh, so it can come down while a car's being worked on
    const dm = new THREE.Mesh(new THREE.BoxGeometry(K.door[1] - K.door[0], 1, 0.06), new THREE.MeshStandardMaterial({ color: 0x6a6e74, roughness: 0.45, metalness: 0.6 }));
    dm.position.set((K.door[0] + K.door[1]) / 2, Y + K.doorH / 2, A.z1 - 0.32); dm.visible = false; dm.castShadow = true; scene.add(dm);
    this.door = dm;

    // ======== the driveway along the back of the house ========
    const D = E.driveway, asph = _c('#ffffff');
    road.quad([D.x0, Y + 0.02, D.z0], [D.x0, Y + 0.02, D.z1], [D.x1, Y + 0.02, D.z1], [D.x1, Y + 0.02, D.z0], asph, [0.85, 0], [D.x0, -D.z0], [D.x0, -D.z1], [D.x1, -D.z1], [D.x1, -D.z0]);
    // a stone kerb along the house and a strip of planting against its wall
    ext.box(E.house.x0, E.house.x1, Y, Y + 0.14, D.z1, D.z1 + 0.3, _c('#d8cdb8'), RM.conc);
    for (let x = E.house.x0 + 2; x < E.house.x1 - 1; x += 1.6) City.shrubs.push({ x, z: E.house.z0 - 0.15, rot: R() * TAU, s: 0.45, h: 0.8, y: Y });

    // ======== the motor court: paved in big pale stone squares, a granite border ========
    // (the pavers are a canvas texture, so their joints fade out with distance instead of shimmering)
    {
      const cx0 = E.house.x1 + 2, cx1 = E.x1 - 0.6, cz0 = E.garage.z1, cz1 = E.z1 - 0.6, b = 0.6, py = Y + 0.02, pv = new PBRBuilder();
      pv.quad([cx0 + b, py, cz0 + b], [cx0 + b, py, cz1 - b], [cx1 - b, py, cz1 - b], [cx1 - b, py, cz0 + b], _c('#ffffff'), [0.66, 0], [cx0 + b, -(cz0 + b)], [cx0 + b, -(cz1 - b)], [cx1 - b, -(cz1 - b)], [cx1 - b, -(cz0 + b)]);
      const gr = _c('#8a8478'), band = (x0, x1, z0, z1) => ext.quadOut([x0, py, z0], [x1, py, z0], [x1, py, z1], [x0, py, z1], gr, [0.5, 0], [0, 1, 0]);
      band(cx0, cx1, cz0, cz0 + b); band(cx0, cx1, cz1 - b, cz1); band(cx0, cx0 + b, cz0 + b, cz1 - b); band(cx1 - b, cx1, cz0 + b, cz1 - b);
      const pm = pbrMaterial({ key: 'manP', map: this.paverTex(), lampLit: false });
      pm.map.repeat.set(1 / 12, 1 / 12);
      const m = new THREE.Mesh(pv.build(), pm); m.receiveShadow = true; scene.add(m);
    }
    // ======== the motor court: a fountain, lawn round it, lawn and palms along the railing ========
    const F = this.fountain = { x: 321, z: -177, r: 4.2, ring: 6.6, y: Y };
    const lawn = new GeoBuilder(), wc = C(0xffffff), ly = Y + 0.05;
    const disc = (cx, cz, r0, r1, n) => { for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU; lawn.quad([cx + Math.sin(a0) * r0, ly, cz + Math.cos(a0) * r0], [cx + Math.sin(a0) * r1, ly, cz + Math.cos(a0) * r1], [cx + Math.sin(a1) * r1, ly, cz + Math.cos(a1) * r1], [cx + Math.sin(a1) * r0, ly, cz + Math.cos(a1) * r0], wc); } };
    disc(F.x, F.z, F.r, F.ring, 48);
    const lrect = (x0, x1, z0, z1) => lawn.quad([x0, ly, z0], [x0, ly, z1], [x1, ly, z1], [x1, ly, z0], wc);
    const east = { x0: 341.5, x1: 349.4, z0: -200, z1: -131 };
    lrect(east.x0, east.x1, east.z0, east.z1);
    lrect(292.4, 299, -138, -127); lrect(292.4, 296.5, -170.5, -160.5);
    // stone kerbs round the lawns
    for (let k = 0; k < 48; k++) { const a0 = k / 48 * TAU, a1 = (k + 1) / 48 * TAU, P1 = [F.x + Math.sin(a0) * F.ring, F.z + Math.cos(a0) * F.ring], P2 = [F.x + Math.sin(a1) * F.ring, F.z + Math.cos(a1) * F.ring]; ext.box(Math.min(P1[0], P2[0]) - 0.12, Math.max(P1[0], P2[0]) + 0.12, Y, Y + 0.14, Math.min(P1[1], P2[1]) - 0.12, Math.max(P1[1], P2[1]) + 0.12, _c('#e2d8c6'), RM.conc); }
    for (const [x0, x1, z0, z1] of [[east.x0, east.x1, east.z0, east.z1], [292.4, 299, -138, -127], [292.4, 296.5, -170.5, -160.5]]) {
      ext.box(x0 - 0.15, x0, Y, Y + 0.14, z0, z1, _c('#e2d8c6'), RM.conc); ext.box(x1, x1 + 0.15, Y, Y + 0.14, z0, z1, _c('#e2d8c6'), RM.conc);
      ext.box(x0 - 0.15, x1 + 0.15, Y, Y + 0.14, z0 - 0.15, z0, _c('#e2d8c6'), RM.conc); ext.box(x0 - 0.15, x1 + 0.15, Y, Y + 0.14, z1, z1 + 0.15, _c('#e2d8c6'), RM.conc);
    }
    const lm = new THREE.Mesh(lawn.build(), World.groundMat); lm.receiveShadow = true; scene.add(lm);
    // the fountain: a stone basin, the water, a pedestal and a bowl that the water spills over
    const fs = _c('#e6dccb'), FB = F.r;
    ext.cyl(F.x, F.z, FB, FB, Y, Y + 0.55, fs, RM.conc, 48, false);
    ext.cyl(F.x, F.z, FB - 0.35, FB - 0.35, Y, Y + 0.55, fs, RM.conc, 48, false);
    for (let k = 0; k < 48; k++) { const a0 = k / 48 * TAU, a1 = (k + 1) / 48 * TAU, q = (a, r) => [F.x + Math.sin(a) * r, Y + 0.55, F.z + Math.cos(a) * r]; ext.quadOut(q(a0, FB - 0.35), q(a0, FB), q(a1, FB), q(a1, FB - 0.35), fs, RM.conc, [0, 1, 0]); }
    ext.cyl(F.x, F.z, 0.55, 0.42, Y, Y + 1.7, fs, RM.conc, 20, false);
    ext.cyl(F.x, F.z, 0.5, 1.7, Y + 1.7, Y + 2.05, fs, RM.conc, 28, true);
    ext.cyl(F.x, F.z, 0.18, 0.12, Y + 2.05, Y + 2.7, fs, RM.conc, 12, false);
    ext.cyl(F.x, F.z, 0.28, 0.0, Y + 2.7, Y + 2.95, fs, RM.conc, 12, false);
    const fw = new THREE.Mesh(new THREE.CircleGeometry(FB - 0.35, 48).rotateX(-Math.PI / 2), Mats.poolWater); fw.position.set(F.x, Y + 0.42, F.z); scene.add(fw);
    const fw2 = new THREE.Mesh(new THREE.CircleGeometry(1.6, 28).rotateX(-Math.PI / 2), Mats.poolWater); fw2.position.set(F.x, Y + 2.0, F.z); scene.add(fw2);
    // (the water falling from the bowl: a thin sheet all round its lip)
    const sheet = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.72, 1.55, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfeaf2, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }));
    sheet.position.set(F.x, Y + 1.25, F.z); sheet.renderOrder = 2; scene.add(sheet); this.sheet = sheet;
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, lx = F.x + Math.sin(a) * (FB - 0.6), lz = F.z + Math.cos(a) * (FB - 0.6); lights.box(lx - 0.1, lx + 0.1, Y + 0.18, Y + 0.24, lz - 0.1, lz + 0.1, _c('#bff4ff'), [0, 0]); }
    this.circle(F.x, F.z, FB + 0.05, Y + 0.6);
    // round the fountain: clipped box hedges in the lawn
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; City.shrubs.push({ x: F.x + Math.sin(a) * 5.6, z: F.z + Math.cos(a) * 5.6, rot: a, s: 0.55, h: 0.75, y: Y }); }
    // palms and lights along the lawn by the railing; an olive tree on each of the small lawns
    for (let z = east.z0 + 4; z < east.z1 - 2; z += 9.5) {
      City.trees.push({ x: 345.5, z, s: 1.05, kind: 3, rot: R() * TAU });
      this.circle(345.5, z, 0.4, Y + 6, 'tree', City.trees[City.trees.length - 1]);
    }
    for (const [x, z] of [[295.6, -132.5], [294.4, -165.5]]) { City.trees.push({ x, z, s: 1.0, kind: 0, rot: R() * TAU }); this.circle(x, z, 0.4, Y + 6, 'tree', City.trees[City.trees.length - 1]); }
    // garden lights: little bronze bollards, lit at night, along the lawns and the driveway
    const bollard = (x, z) => { ext.cyl(x, z, 0.09, 0.09, Y, Y + 0.7, bronze, rmM, 8, true); lights.cyl(x, z, 0.075, 0.075, Y + 0.55, Y + 0.68, _c('#ffe0b0'), [0, 0], 8, false); };
    for (let z = east.z0 + 2; z < east.z1; z += 6) bollard(east.x0 + 0.5, z);
    for (let x = D.x0 + 4; x < D.x1 - 6; x += 8) bollard(x, D.z1 + 0.15);
    for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * TAU; bollard(F.x + Math.sin(a) * (F.ring - 0.5), F.z + Math.cos(a) * (F.ring - 0.5)); }

    // ======== the house, outside ========
    const Hh = E.house, RY = FY + 5.6;
    // travertine on the back (along the driveway), on the west end, and on the front either side of the door
    clad(Hh.x1, Hh.z0, Hh.x0, Hh.z0, Y - 0.2, RY, [0, 0, -1]);
    clad(Hh.x0, Hh.z0, Hh.x0, Hh.z1, Y - 0.2, RY, [-1, 0, 0]);
    clad(Hh.x1, Hh.z1, Hh.x1, -174, Y - 0.2, RY, [1, 0, 0]);
    clad(Hh.x1, -178, Hh.x1, Hh.z0, Y - 0.2, RY, [1, 0, 0]);
    clad(Hh.x1, -174, Hh.x1, -178, FY + 3.2, RY, [1, 0, 0]);
    // the canopy over the front door: a thin slab on two slender bronze columns, a wood soffit with lights in it,
    // a stone landing, and an olive tree in a big planter either side
    const cy = FY + 3.75;
    ext.box(Hh.x1, Hh.x1 + 6.2, cy, cy + 0.32, -180.6, -171.4, white, RM.paint);
    inn.quadOut([Hh.x1, cy - 0.01, -180.6], [Hh.x1 + 6.2, cy - 0.01, -180.6], [Hh.x1 + 6.2, cy - 0.01, -171.4], [Hh.x1, cy - 0.01, -171.4], _c('#a87850'), RM.wood, [0, -1, 0]);
    for (const z of [-180.2, -171.8]) ext.cyl(Hh.x1 + 5.8, z, 0.11, 0.11, Y, cy, bronze, rmM, 10, false);
    for (const [x, z] of [[Hh.x1 + 1.6, -178.4], [Hh.x1 + 1.6, -173.6], [Hh.x1 + 4.0, -176]]) lights.box(x - 0.16, x + 0.16, cy - 0.03, cy - 0.01, z - 0.16, z + 0.16, _c('#fff0d8'), [0, 0]);
    ext.box(Hh.x1, Hh.x1 + 3.0, Y, FY + 0.01, -179.2, -172.8, _c('#e2d8c6'), RM.conc);
    for (const z of [-181.6, -170.4]) {
      ext.box(Hh.x1 + 0.6, Hh.x1 + 2.2, Y, Y + 0.95, z - 0.8, z + 0.8, _c('#3a3c40'), RM.conc);
      City.shrubs.push({ x: Hh.x1 + 1.4, z, y: Y + 0.95, rot: R() * TAU, s: 0.75, h: 1.6 });
      this.box(Hh.x1 + 0.6, Hh.x1 + 2.2, z - 0.8, z + 0.8, Y + 1.0);
    }
    // uplights at the foot of the walls (they wash the stone at night)
    for (let x = Hh.x0 + 3; x < Hh.x1; x += 6) lights.box(x - 0.12, x + 0.12, Y + 0.02, Y + 0.08, Hh.z0 - 0.5, Hh.z0 - 0.3, _c('#ffd8a0'), [0, 0]);
    for (const z of [-192, -186, -166, -162]) lights.box(Hh.x1 + 0.3, Hh.x1 + 0.5, Y + 0.02, Y + 0.08, z - 0.12, z + 0.12, _c('#ffd8a0'), [0, 0]);
    // hedges along the front of the house either side of the door
    for (let z = -192.5; z < -160; z += 1.5) if (z < -182.4 || z > -169.6) City.shrubs.push({ x: Hh.x1 + 0.9, z, rot: R() * TAU, s: 0.5, h: 0.85, y: Y });

    // ======== inside the house: more of a home ========
    this.inside(inn, lights, FY, R);

    // ======== meshes ========
    const add = (pb, mat, shadow = true) => { if (!pb.p.length && !(pb.count)) return null; const m = new THREE.Mesh(pb.build(), mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };
    add(ext, pbrMaterial({ key: 'manX', lampLit: false }));
    add(stoneB, pbrMaterial({ key: 'manS', lampLit: false }));
    add(inn, Estate.intMat || pbrMaterial({ key: 'manI' }));
    // (the floors take the house's warm light at night, like its walls)
    const fm = pbrMaterial({ key: 'manF', mat: { envMapIntensity: 0.6 } });
    if (Estate.intLight) { const b0 = fm.onBeforeCompile; fm.onBeforeCompile = sh => { b0(sh); sh.uniforms.uIntL = Estate.intLight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIntL;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.7) * uIntL;'); }; }
    add(floor, fm, false);
    const rm = pbrMaterial({ key: 'manR', map: Tex.asphalt_c.clone(), normalMap: Tex.asphalt_n.clone(), ns: 0.6 });
    rm.map.repeat.set(1 / 3.5, 1 / 3.5); rm.normalMap.repeat.set(1 / 3.5, 1 / 3.5); rm.map.needsUpdate = rm.normalMap.needsUpdate = true;
    add(road, rm, false);
    add(lights, Estate.glowMat || new THREE.MeshBasicMaterial({ vertexColors: true }), false);
    const glass = new THREE.MeshStandardMaterial({ color: 0x1c2a30, transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false, vertexColors: true });
    const gmesh = add(glassB, glass, false); if (gmesh) gmesh.renderOrder = 2;
  },
  // ---------- the motor court's pavers: 8 x 8 squares of 1.5 m (the texture spans 12 m), each a shade apart, with a
  // little grain and a fine dark joint ----------
  paverTex() {
    const N = 1024, n = 8, s = N / n, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d'), R = mulberry32(6401);
    g.fillStyle = '#b4a890'; g.fillRect(0, 0, N, N);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = 0.86 + R() * 0.12, x0 = i * s + 1, y0 = j * s + 1, w = s - 2;
      g.fillStyle = `rgb(${Math.round(226 * k)},${Math.round(212 * k)},${Math.round(188 * k)})`; g.fillRect(x0, y0, w, w);
      // travertine's bands, then pits and grain
      for (let q = 0; q < 5; q++) { g.fillStyle = `rgba(${R() < 0.5 ? '250,242,226' : '170,154,128'},${0.08 + R() * 0.1})`; g.fillRect(x0, y0 + R() * w, w, 2 + R() * 7); }
      for (let q = 0; q < 70; q++) { g.fillStyle = R() < 0.5 ? `rgba(252,246,232,${0.06 + R() * 0.08})` : `rgba(120,106,84,${0.05 + R() * 0.08})`; g.fillRect(x0 + R() * (w - 8), y0 + R() * (w - 8), 1 + R() * 5, 1 + R() * 3); }
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  // ---------- inside the house ----------
  inside(inn, lights, FY, R) {
    const fab = RM.fabric, rmM = RM.metal, walnut = _c('#5a3c26'), cream = _c('#e8e2d6'), char = _c('#3a3c40'), blk = _c('#1a1a1c'), brass = _c('#b08a4a');
    const solid = (x0, x1, z0, z1, h) => this.box(x0, x1, z0, z1, FY + h);
    // the living room: two armchairs facing each other across the coffee table, side tables, floor lamps at the ends
    // of the sofa, and shelves of books either side of the fireplace
    const chair = (x, z, h) => {
      const c = Math.cos(h), s = Math.sin(h), at = (u, v) => [x + s * v + c * u, z + c * v - s * u];
      const [ax, az] = at(0, 0);
      inn.box(ax - 0.45, ax + 0.45, FY, FY + 0.42, az - 0.45, az + 0.45, _c('#6a4a3a'), fab);
      const [bx, bz] = at(0, -0.38); inn.box(bx - (Math.abs(c) > 0.5 ? 0.45 : 0.1), bx + (Math.abs(c) > 0.5 ? 0.45 : 0.1), FY + 0.42, FY + 0.95, bz - (Math.abs(c) > 0.5 ? 0.1 : 0.45), bz + (Math.abs(c) > 0.5 ? 0.1 : 0.45), _c('#6a4a3a'), fab);
      solid(ax - 0.45, ax + 0.45, az - 0.45, az + 0.45, 0.9);
    };
    chair(226.8, -176.9, 0); chair(226.8, -167.1, Math.PI);
    for (const z of [-176.6, -167.4]) { inn.cyl(231.9 + 0.6, z, 0.28, 0.28, FY + 0.5, FY + 0.54, walnut, RM.wood, 12, true); inn.cyl(232.5, z, 0.04, 0.04, FY, FY + 0.5, blk, rmM, 6, false); }
    for (const z of [-177.4, -166.6]) { inn.cyl(230.9, z, 0.05, 0.05, FY, FY + 1.6, brass, rmM, 6, false); lights.cyl(230.9, z, 0.24, 0.2, FY + 1.55, FY + 1.85, _c('#ffe4b8'), [0, 0], 12, true); }
    for (const [z0, z1] of [[-180.6, -178.1], [-165.9, -163.4]]) {
      inn.box(220.32, 220.75, FY, FY + 3.2, z0, z1, walnut, RM.wood);
      for (let k = 0; k < 5; k++) {
        const y = FY + 0.25 + k * 0.62;
        inn.box(220.75, 220.78, y, y + 0.03, z0, z1, walnut, RM.wood);
        for (let z = z0 + 0.08; z < z1 - 0.1; z += 0.07 + R() * 0.05) inn.box(220.5, 220.74, y + 0.03, y + 0.26 + R() * 0.1, z, z + 0.05, _c(['#7a2a2a', '#2a3a5a', '#3a5a3a', '#c8b088', '#5a3a6a', '#1a1a1c'][(R() * 6) | 0]), [0.8, 0]);
      }
      solid(220.32, 220.8, z0, z1, 3.2);
    }
    // the dining table: chairs with backs now, and a chandelier over it (rings of light)
    for (let k = 0; k < 5; k++) for (const [z, dz] of [[-171.3, -0.24], [-166.7, 0.24]]) { const x = 268.6 + k * 2.2; inn.box(x - 0.25, x + 0.25, FY + 0.48, FY + 1.05, z + dz - 0.03, z + dz + 0.03, _c('#2a2c30'), fab); }
    for (const [x, z] of [[267.6, -169], [278.4, -169]]) { inn.box(x - 0.24, x + 0.24, FY, FY + 0.48, z - 0.22, z + 0.22, char, fab); inn.box(x + (x < 270 ? -0.27 : 0.21), x + (x < 270 ? -0.21 : 0.27), FY + 0.48, FY + 1.05, z - 0.22, z + 0.22, _c('#2a2c30'), fab); }
    for (const [r, y, n] of [[1.1, FY + 2.75, 20], [0.75, FY + 2.55, 14], [0.4, FY + 2.35, 8]]) for (let k = 0; k < n; k++) { const a = k / n * TAU, x = 273 + Math.sin(a) * r * 1.6, z = -169 + Math.cos(a) * r * 0.6; lights.box(x - 0.04, x + 0.04, y - 0.18, y, z - 0.04, z + 0.04, _c('#fff2dc'), [0, 0]); }
    inn.cyl(273, -169, 0.012, 0.012, FY + 2.75, FY + 5.0, brass, rmM, 4, false);
    // the kitchen: a cooktop on the back counter and a steel hood over it
    inn.box(275.6, 278.4, FY + 1.0, FY + 1.02, -193.4, -192.4, blk, [0.08, 0.2]);
    inn.box(275.4, 278.6, FY + 1.95, FY + 2.3, -193.6, -192.5, _c('#c8ccd0'), rmM);
    inn.box(276.6, 277.4, FY + 2.3, FY + 5.0, -193.6, -193.0, _c('#c8ccd0'), rmM);
    // a pot on the hob (the chef's)
    inn.cyl(276.4, -192.9, 0.16, 0.16, FY + 1.02, FY + 1.2, _c('#c8ccd0'), rmM, 12, true);
    // the hall inside the front door: a round table with flowers in a tall vase, and a chandelier over it
    inn.cyl(285.4, -181.2, 0.6, 0.6, FY + 0.76, FY + 0.8, walnut, RM.wood, 20, true);
    inn.cyl(285.4, -181.2, 0.14, 0.2, FY, FY + 0.76, walnut, RM.wood, 10, false);
    inn.cyl(285.4, -181.2, 0.1, 0.13, FY + 0.8, FY + 1.25, _c('#e8e6e0'), [0.1, 0], 10, true);
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, x = 285.4 + Math.sin(a) * 0.18, z = -181.2 + Math.cos(a) * 0.18; inn.box(x - 0.09, x + 0.09, FY + 1.25, FY + 1.42, z - 0.09, z + 0.09, _c(['#e83a5a', '#f2f0ea', '#e8b030', '#c83a8a'][k % 4]), fab); }
    this.circle(285.4, -181.2, 0.65, FY + 0.85);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, x = 285.4 + Math.sin(a) * 0.7, z = -181.2 + Math.cos(a) * 0.7; lights.box(x - 0.04, x + 0.04, FY + 3.6, FY + 3.85, z - 0.04, z + 0.04, _c('#fff2dc'), [0, 0]); }
    inn.cyl(285.4, -181.2, 0.012, 0.012, FY + 3.85, FY + 5.0, brass, rmM, 4, false);
    // the study by the glass: a desk facing the view, the chair, the laptop (lit), shelves on the end wall, a lamp
    const O = EST.office;
    inn.box(O.x - 1.2, O.x + 1.2, FY + 0.74, FY + 0.78, O.z + 0.55, O.z + 1.45, walnut, RM.wood);
    for (const sx of [-1.12, 1.12]) inn.box(O.x + sx - 0.05, O.x + sx + 0.05, FY, FY + 0.74, O.z + 0.6, O.z + 1.4, blk, rmM);
    inn.box(O.x - 0.3, O.x + 0.3, FY + 0.78, FY + 0.8, O.z + 0.8, O.z + 1.2, _c('#9aa0a8'), rmM);
    lights.quad([O.x - 0.28, FY + 0.8, O.z + 1.22], [O.x + 0.28, FY + 0.8, O.z + 1.22], [O.x + 0.28, FY + 1.1, O.z + 1.3], [O.x - 0.28, FY + 1.1, O.z + 1.3], _c('#7ab8ff'), [0, 0]);
    inn.box(O.x - 0.3, O.x + 0.3, FY + 0.42, FY + 0.5, O.z - 0.35, O.z + 0.25, blk, fab);
    inn.box(O.x - 0.3, O.x + 0.3, FY + 0.5, FY + 1.15, O.z - 0.42, O.z - 0.34, blk, fab);
    inn.cyl(O.x, O.z - 0.05, 0.04, 0.04, FY, FY + 0.42, _c('#6a6e74'), rmM, 6, false);
    solid(O.x - 1.2, O.x + 1.2, O.z + 0.55, O.z + 1.45, 0.78);
    inn.box(289.3, 289.65, FY, FY + 2.6, -170.5, -166.5, walnut, RM.wood);
    for (let k = 0; k < 4; k++) { const y = FY + 0.3 + k * 0.6; for (let z = -170.4; z < -166.6; z += 0.08 + R() * 0.05) inn.box(289.32, 289.6, y, y + 0.24 + R() * 0.1, z, z + 0.05, _c(['#7a2a2a', '#2a3a5a', '#3a5a3a', '#c8b088', '#1a1a1c'][(R() * 5) | 0]), [0.8, 0]); }
    solid(289.3, 289.65, -170.5, -166.5, 2.6);
    inn.cyl(287.8, -163.4, 0.05, 0.05, FY, FY + 1.5, brass, rmM, 6, false); lights.cyl(287.8, -163.4, 0.22, 0.18, FY + 1.45, FY + 1.72, _c('#ffe4b8'), [0, 0], 12, true);
    City.shrubs.push({ x: 288.6, z: -161.6, rot: 0.4, s: 0.6, h: 1.5, y: FY });
    // the bedroom: a bench at the foot of the bed, a reading chair by the glass with a lamp
    inn.box(204.5, 211.5, FY, FY + 0.46, -184.7, -184.15, _c('#c8b8a0'), fab);
    chair(216.5, -164.4, Math.PI * 0.8);
    inn.cyl(218, -163.2, 0.05, 0.05, FY, FY + 1.5, brass, rmM, 6, false); lights.cyl(218, -163.2, 0.22, 0.18, FY + 1.45, FY + 1.72, _c('#ffe4b8'), [0, 0], 12, true);
    // big rugs in the dining room and the hall
    inn.box(266, 280, FY, FY + 0.012, -173.5, -164.5, _c('#7a6a58'), fab);
    inn.box(283.2, 287.6, FY, FY + 0.012, -183.4, -179, _c('#5a4a6a'), fab);
  },
  // ---------- each frame: the workshop door, the fountain ----------
  update(dt) {
    const g = Garages.list.find(q => q.home), d = this.door, K = EST.work;
    if (d && g) {
      // (down from its housing as it closes: the panel grows from the top)
      const shut = 1 - clamp(g.open, 0, 1);
      d.visible = shut > 0.01;
      if (d.visible) { const h = K.doorH * shut; d.scale.y = Math.max(0.01, h); d.position.y = EST.y + K.doorH - h / 2; }
    }
    const F = this.fountain;
    if (F && d2(Player.x, Player.z, F.x, F.z) < 90 * 90) {
      if ((this.sprayT -= dt) <= 0) { this.sprayT = 0.12; const a = Math.random() * TAU; FX.spray(F.x + Math.sin(a) * 1.6, F.y + 0.5, F.z + Math.cos(a) * 1.6, 0.35); if (Math.random() < 0.5) FX.spray(F.x, F.y + 2.95, F.z, 0.25); }
      if (this.sheet) this.sheet.material.opacity = 0.28 + 0.06 * Math.sin(Game.time * 9.1);
    }
  },
};
