// ============================================================
// The drive-thru: Comet Burger, on what was the Old Quarter's last open parking lot (02_city.js hands the block
// over; nothing is drawn from the shared random stream for it, so the rest of the city comes out the same). Pure
// data here: drawn in 04o_drivethru.js, run in 10zf_drivethru.js.
//   The lane runs one way across the block from the east avenue to the west one (in over a driveway, out over
// another), with a planter along its north side and the restaurant along its south side, so the pickup window in
// the restaurant's north wall is on the driver's side. Before it, on a planted island, the menu board and the
// speaker post. South of the restaurant, its own parking: two rows facing across an aisle, in and out off both
// avenues. The dining room fronts the parking (its room built by Interiors like any shop's); behind it, the
// kitchen, with the window. The tall sign on its pole in the north-east corner.
// ============================================================
const DRIVE_SITES = { '9,3': 'comet' };
const DRIVE_BRANDS = {
  comet: { name: 'COMET BURGER', a: '#16807e', b: '#f6efe0', c: '#f28a22', d: '#0f3a40' },
};
// (all from the block's inside corner: the lane's centre line, the restaurant's ends, the window and the board
// along the lane, the dining room's depth)
const DTH = { laneZ: 22, hw: 1.75, bx0: 15, bx1: 33, depth: 16, room: 10, winX: 24, boardX: 44, h: 5.4, stall: 2.7 };
function driveThruLayout(key, bi, bj, x0, x1, z0, z1) {
  const brand = DRIVE_SITES[key];
  if (!brand) return null;
  const S = DTH, zl = z0 + S.laneZ, hw = S.hw;
  const B = { x0: x0 + S.bx0, x1: x0 + S.bx1, z0: zl + hw + 0.35, z1: zl + hw + 0.35 + S.depth, h: CURB + S.h };
  const D = {
    id: City.driveThrus.length, key, bi, bj, brand, x0, x1, z0, z1, zl, hw, bldg: B,
    // the kitchen behind the dining room, and its window onto the lane
    kitchen: { x0: B.x0 + 0.3, x1: B.x1 - 0.3, z0: B.z0 + 0.3, z1: B.z1 - S.room - 0.3 },
    win: { x: x0 + S.winX, z: B.z0 },
    // the menu board and its speaker on the island before the window, facing the lane
    board: { x: x0 + S.boardX, z: zl + hw + 0.75 },
    speaker: { x: x0 + S.boardX - 1.7, z: zl + hw + 0.55 },
    // planted islands: the strip along the lane's north side, the one with the board east of the restaurant, the
    // one west of it
    planters: [
      { x0: x0 + 0.4, x1: x1 - 0.4, z0: zl - hw - 1.8, z1: zl - hw, hedge: true },
      { x0: B.x1 + 0.5, x1: x1 - 0.4, z0: zl + hw, z1: B.z1 - 0.6, board: true },
      { x0: x0 + 0.4, x1: B.x0 - 0.5, z0: zl + hw, z1: zl + hw + 0.9 },
    ],
    sign: { x: x1 - 3.2, z: z0 + 7 },
    drives: [],
    stalls: [],
    // the lane, east to west: where it starts (in the road), its stops, where it leaves the block
    lane: { in: x1 + SW + 3, entry: x1 - 1, exit: x0 - SW - 3 },
  };
  // the driveways: in at the east, out at the west, and both ends of the parking aisle
  const zp = B.z1 + 8.1;
  D.aisle = zp;
  D.drives.push({ x0: x1, x1: x1 + SW, z0: zl - hw - 0.9, z1: zl + hw + 0.9, side: 1, bi, bj, lane: 'in' });
  D.drives.push({ x0: x0 - SW, x1: x0, z0: zl - hw - 0.9, z1: zl + hw + 0.9, side: -1, bi, bj, lane: 'out' });
  D.drives.push({ x0: x0 - SW, x1: x0, z0: zp - 3, z1: zp + 3, side: -1, bi, bj });
  D.drives.push({ x0: x1, x1: x1 + SW, z0: zp - 3, z1: zp + 3, side: 1, bi, bj });
  for (const d of D.drives) City.drives.push(d);
  // the parking: nose in against the restaurant's south side (and on along it), and against the south edge, the
  // aisle between (none in front of the dining room's door at its east end)
  const door = B.x1 - 2.2;
  for (let x = x0 + 3.2; x < x1 - 2.5; x += S.stall) {
    if (Math.abs(x - door) > 2.2) { D.stalls.push({ x, z: B.z1 + 2.6, h: Math.PI }); City.parking.push({ x, z: B.z1 + 2.6, h: Math.PI, d: 'O', kind: 'lot', tag: null }); }
    D.stalls.push({ x, z: B.z1 + 13.6, h: 0 }); City.parking.push({ x, z: B.z1 + 13.6, h: 0, d: 'O', kind: 'lot', tag: null });
  }
  // solid: the islands' curbs (too high to drive over), the menu board and the speaker post, the sign's pole
  for (const p of D.planters) City.boxes.push({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, h: CURB + (p.hedge ? 1.05 : 0.35), kind: 'island' });
  City.boxes.push({ x0: D.board.x - 1.25, x1: D.board.x + 1.25, z0: D.board.z - 0.15, z1: D.board.z + 0.15, h: CURB + 2.6, kind: 'pump' });
  City.circles.push({ x: D.speaker.x, z: D.speaker.z, r: 0.22, h: CURB + 1.5, kind: 'solid', ref: null });
  City.circles.push({ x: D.sign.x, z: D.sign.z, r: 0.45, h: CURB + 12, kind: 'solid', ref: null });
  // fan palms in the board's island, a shade tree on the apron west of the restaurant
  const isl = D.planters[1];
  for (const [px, pz, sc, kind] of [[isl.x1 - 3, isl.z0 + 4.5, 1.05, 3], [isl.x1 - 3, isl.z1 - 3, 1.0, 3], [isl.x0 + 7, isl.z1 - 3, 1.1, 3], [x0 + 8, B.z0 + 9, 1.15, 0]]) {
    const t = { x: px, z: pz, s: sc, kind, rot: px * 0.7 }; City.trees.push(t); City.circles.push({ x: px, z: pz, r: 0.45 * sc, h: 6, kind: 'tree', ref: t });
  }
  // lights: one over the lane by the window, two along the south edge of the parking
  for (const [lx, lz, lh] of [[x0 + 8, zl - hw - 0.9, 0], [x0 + S.boardX - 2, zl - hw - 0.9, 0], [x0 + 15, z1 - 0.9, Math.PI], [x1 - 15, z1 - 0.9, Math.PI]]) {
    const l = { x: lx, z: lz, h: lh }; City.lamps.push(l);
    City.circles.push({ x: lx, z: lz, r: 0.22, h: 6, kind: 'lamp', ref: l });
  }
  City.blockGround[bj * NX + bi] = 10;
  City.driveThrus.push(D);
  return D;
}
// the dining room as one of the shops (its room built by Interiors, its staff and counter, its hours): the front
// along the restaurant's south side facing the parking, the door at its east end. Solid: the walls round the room
// and the kitchen, the windows, over the door, the door itself, the roof.
function driveShop(D) {
  const B = D.bldg, PIL = 0.42, DOOR_W = 1.15, FRONT = 0.25, CEIL = 3.25;
  const W = wallFrame(B.x0, B.z1, B.x1, B.z1), len = W.len;
  const ru0 = PIL, ru1 = len - PIL, Dp = DTH.room;
  const P = (u, o) => [W.ax + W.tx * u + W.nx * o, W.az + W.tz * u + W.nz * o];
  const dU0 = ru1 - DOOR_W, dU1 = ru1, dU = (dU0 + dU1) / 2;
  const out = P(dU, 0.9), inn = P(dU, -1.0), door = P(dU, 0), cut0 = P(ru0, 0.06), cut1 = P(ru1, -0.06);
  const rect = { x0: B.x0 + ru0, x1: B.x0 + ru1, z0: B.z1 - Dp, z1: B.z1 };
  const h = shopHash(977 + D.id, 4243);
  const b = { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, h: B.h, drive: D, seed: 0.5, tiers: [{ x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, y0: 0, y1: B.h }] };
  const s = {
    id: -1, b, wi: 0, W, ui: 0, u0: 0, u1: len, ru0, ru1, D: Dp, ceil: CEIL, gH: 4.5, wealth: wealthAt(rect.x0, rect.z0), h, rs: (h >>> 8) / 16777216, idx: DRIVE_SIGN, name: DRIVE_BRANDS[D.brand].name, kind: 'restaurant', drive: D,
    rect, dU0, dU1, door: { x: door[0], z: door[1] }, out: { x: out[0], z: out[1] }, inn: { x: inn[0], z: inn[1] },
    face: Math.atan2(-W.nx, -W.nz),
    cut: { x0: Math.min(cut0[0], cut1[0]), x1: Math.max(cut0[0], cut1[0]), z0: Math.min(cut0[1], cut1[1]), z1: Math.max(cut0[1], cut1[1]) },
  };
  // the rest of the building round the room and the kitchen (the walls, the one between them)
  for (const r of carveBoxes({ x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1 }, [rect, D.kitchen])) City.boxes.push({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, h: B.h, kind: 'bldg' });
  const wb = (u0, u1, o0, o1, y0, y1, kind) => {
    const a = P(u0, o0), c = P(u1, o1);
    const box = { x0: Math.min(a[0], c[0]), x1: Math.max(a[0], c[0]), z0: Math.min(a[1], c[1]), z1: Math.max(a[1], c[1]), h: y1, kind };
    if (y0 > 0) box.y0 = y0;
    City.boxes.push(box);
    return box;
  };
  wb(ru0, dU0, -FRONT, 0, 0, B.h, 'bldg');
  wb(dU0, dU1, -FRONT, 0, 2.6, B.h, 'over');
  s.doorBox = wb(dU0, dU1, -0.12, 0, 0, 2.6, 'door');
  s.doorBox.dead = true;
  wb(ru0, ru1, -Dp, -FRONT, CEIL, B.h, 'over');
  // (the kitchen's roof)
  City.boxes.push({ x0: D.kitchen.x0, x1: D.kitchen.x1, z0: D.kitchen.z0, z1: D.kitchen.z1, h: B.h, y0: CEIL, kind: 'over' });
  s.floorY = CURB + 0.02;
  return s;
}
