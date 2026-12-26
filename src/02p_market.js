// ============================================================
// Harbor Fresh: the supermarket in Harbor Point (block 14,9). A big box along the north of the block, its parking
// lot in front, in and out off the avenues either side of it across the lot's middle aisle; the glass vestibule in
// the middle of the front with its sliding doors, a cart corral out in the lot. Inside: the checkouts along the
// front to the west of the doors, the carts lined up to the east of them, seven aisles of shelving running back from
// the front (the frozen aisle all glass-door freezers), the produce out on the floor to the east and along the east
// wall, the dairy, the meat and the drinks in coolers along the back, the bakery counter in the north-east corner.
// The block keeps its own random stream (02_city.js): Harbor Point's generator still runs for it and what it put
// down is taken up again, so every block after it comes out exactly as before. Pure data here: drawn in
// 04r_market.js, run in 10zh_market.js.
// ============================================================
const MARKET_SITES = { '14,9': 'harbor' };
const MK = {
  name: 'HARBOR FRESH',
  // the building (from the block's inside corner): its ends, its back and front, its height; the ceiling inside;
  // the entrance tower over the vestibule (its ends, its height)
  bx0: 2, bx1: 56, bz0: 2, bz1: 34, H: 7.4, CL: 6.3, wall: 0.3, tw0: 19.5, tw1: 34.5, tH: 10.4,
  // the vestibule (in the middle of the front, out over the apron), its doors
  vx0: 24, vx1: 30, vd: 3.2, door: 2.4,
  // the gondolas of shelving, front to back (their x), from the back to the front, with a cross aisle in the middle;
  // the wall shelving along the west wall
  aisleX: [7, 11.5, 16, 20.5, 25, 29.5], gz0: 7.4, gz1: 22.6, gW: 1.2, gH: 1.95, gap: 1.4, wallX: [2.3, 3.0],
  // the checkouts: lanes (their x) at the front
  laneX: [4.5, 9, 13.5, 18], lz0: 25.6, lz1: 30.2,
  // the produce: the tables out on the floor, the wall case along the east wall; the coolers along the back, the
  // bakery corner
  prodX: [42, 48], prodZ: [9, 14.5, 20], prodWall: [54.5, 55.7, 8.5, 25], coolZ: 2.3, bakery: [47, 55.5, 2.3, 6.2],
  // the lot: the front row against the apron, the back row against the street, the aisle between (with the drives)
  rowA: 38.9, rowB: 54.6, aisle: 46.8, stall: 2.7,
  // open from six in the morning till eleven at night
  open: 6, close: 23,
};
// the aisles: the overhead signs, and what's down each one (both sides); the seventh is the baking shelves facing
// out over the produce
const MK_AISLES = [
  { n: 1, sign: 'Bread · Cereal · Breakfast', cat: 'breakfast' },
  { n: 2, sign: 'Pasta · Rice · Canned', cat: 'pantry' },
  { n: 3, sign: 'Snacks · Chips · Cookies', cat: 'snacks' },
  { n: 4, sign: 'Soda · Water · Juice', cat: 'drinks' },
  { n: 5, sign: 'Frozen Foods', cat: 'frozen' },
  { n: 6, sign: 'Paper · Cleaning · Household', cat: 'household' },
  { n: 7, sign: 'Baking · Spices · International', cat: 'baking' },
];
function marketLayout(bi, bj, x0, x1, z0, z1, key) {
  const S = MK;
  const B = { x0: x0 + S.bx0, x1: x0 + S.bx1, z0: z0 + S.bz0, z1: z0 + S.bz1, h: CURB + S.H };
  const wt = S.wall, I = { x0: B.x0 + wt, x1: B.x1 - wt, z0: B.z0 + wt, z1: B.z1 - wt };
  const M = {
    key, bi, bj, x0, x1, z0, z1, bldg: B, inner: I, ceil: CURB + S.CL,
    vest: { x0: x0 + S.vx0, x1: x0 + S.vx1, z0: B.z1, z1: B.z1 + S.vd },
    tower: { x0: x0 + S.tw0, x1: x0 + S.tw1, h: CURB + S.tH },
    doorX: x0 + (S.vx0 + S.vx1) / 2,
    gondolas: [], aisles: [], lanes: [], produce: [], coolers: [], stalls: [], drives: [], lamps: [], corral: null, carts: [], extras: [],
  };
  const g = (x, z, w, d) => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  // the shelving, in two halves with the cross aisle through the middle
  const gm = (S.gz0 + S.gz1) / 2, Z0 = z0 + S.gz0, Z1 = z0 + S.gz1;
  M.cross = { z0: z0 + gm - S.gap, z1: z0 + gm + S.gap };
  S.aisleX.forEach((ax, k) => {
    for (const [a, b, half] of [[S.gz0, gm - S.gap, 0], [gm + S.gap, S.gz1, 1]]) M.gondolas.push(Object.assign(g(x0 + ax, z0 + (a + b) / 2, S.gW, b - a), { g: k, half }));
  });
  M.wallShelf = { x0: x0 + S.wallX[0], x1: x0 + S.wallX[1], z0: Z0, z1: Z1 };
  // the aisles: between the wall shelving and the first gondola, between each gondola and the next; the seventh a
  // strip along the last gondola's east face
  for (let k = 0; k < 7; k++) {
    const fw = k === 0 ? M.wallShelf.x1 : x0 + S.aisleX[k - 1] + S.gW / 2, fe = k < 6 ? x0 + S.aisleX[k] - S.gW / 2 : fw + 1.6;
    M.aisles.push(Object.assign({ k, x0: fw, x1: fe, z0: Z0, z1: Z1, cx: (fw + fe) / 2, open: k === 6 }, MK_AISLES[k]));
  }
  // the checkouts: a counter with a belt running toward the till, the scanner, the bagging end; the cashier on its west
  // side facing across it, the customer down its east side
  S.laneX.forEach((lx, i) => {
    const X = x0 + lx, za = z0 + S.lz0, zb = z0 + S.lz1;
    M.lanes.push(Object.assign(g(X, (za + zb) / 2, 0.9, zb - za), {
      i, n: i + 1, lx: X, belt: { z0: za + 0.15, z1: za + 2.85 }, scan: { x: X, z: za + 3.15 }, bag: { x: X, z: za + 4.05 },
      till: { x: X - 0.32, z: za + 3.75 }, reader: { x: X + 0.36, z: za + 3.5 },
      cashier: { x: X - 0.62, z: za + 3.2, h: Math.PI / 2 }, entry: { x: X + 0.95, z: za - 0.4 }, unload: { x: X + 0.95, z: za + 1.1 },
      pay: { x: X + 0.95, z: za + 3.5 }, out: { x: X + 0.95, z: zb + 0.9 },
    }));
  });
  // produce: the tables out on the floor, the case along the east wall, the bananas and the melon bins nearer the
  // shelves, the flowers by the doors
  for (const px of S.prodX) for (const pz of S.prodZ) M.produce.push(g(x0 + px, z0 + pz, 3.6, 3.0));
  M.prodWall = { x0: x0 + S.prodWall[0], x1: x0 + S.prodWall[1], z0: z0 + S.prodWall[2], z1: z0 + S.prodWall[3] };
  M.bananas = { x: x0 + 35.5, z: z0 + 11.5 };
  M.melons = [{ x: x0 + 35, z: z0 + 16.5 }, { x: x0 + 35, z: z0 + 19.8 }];
  M.floral = { x: x0 + 36.5, z: z0 + 29.5 };
  M.prodZone = { x0: x0 + 33, x1: I.x1, z0: z0 + 7, z1: z0 + 25.5 };
  // the coolers along the back wall: dairy, meat (open cases), the drinks behind glass doors
  for (const [a, b, cat] of [[4, 16, 'dairy'], [17, 29, 'meat'], [30, 44, 'cold']]) M.coolers.push({ x0: x0 + a, x1: x0 + b, z0: z0 + S.coolZ, z1: z0 + S.coolZ + 1.1, cat, doors: cat === 'cold' });
  M.bakery = { x0: x0 + S.bakery[0], x1: x0 + S.bakery[1], z0: z0 + S.bakery[2], z1: z0 + S.bakery[3] };
  M.bakery.case = { x0: M.bakery.x0 + 0.4, x1: M.bakery.x1 - 0.4, z0: M.bakery.z1 - 1.0, z1: M.bakery.z1 };
  M.baker = { x: (M.bakery.x0 + M.bakery.x1) / 2 + 1.2, z: M.bakery.z1 - 1.75, h: 0 };
  // the carts waiting inside, east of the doors: nested in a row, their handles to the west
  for (let k = 0; k < 7; k++) M.carts.push({ x: x0 + S.vx1 + 2.0 + k * 0.36, z: B.z1 - 1.25, h: Math.PI / 2 });
  M.cartRow = { x: x0 + S.vx1 + 1.6, z: B.z1 - 1.25 };
  // solid: the walls (the front open at the vestibule), the vestibule's sides, the shelving and the counters, the
  // coolers, the produce tables, the bakery counter; the roof over all of it
  const bx = (a, b, c, d, h, kind = 'bldg') => { const o = { x0: a, x1: b, z0: c, z1: d, h, kind }; City.boxes.push(o); return o; };
  bx(B.x0, B.x1, B.z0, B.z0 + wt, B.h); bx(B.x0, B.x0 + wt, B.z0, B.z1, B.h); bx(B.x1 - wt, B.x1, B.z0, B.z1, B.h);
  bx(B.x0, M.vest.x0, B.z1 - wt, B.z1, B.h); bx(M.vest.x1, B.x1, B.z1 - wt, B.z1, B.h);
  bx(M.vest.x0, M.vest.x1, B.z1 - wt, B.z1, B.h, 'over').y0 = CURB + 3.1;
  // (the entrance tower stands a little proud of the front either side of the vestibule)
  bx(M.tower.x0, M.vest.x0, B.z1, B.z1 + 0.45, M.tower.h); bx(M.vest.x1, M.tower.x1, B.z1, B.z1 + 0.45, M.tower.h);
  // (the vestibule: glass sides and the glass either side of each pair of doors, its roof; the doors themselves
  // are colliders of their own, shut or not: 10zh_market.js)
  const dx0 = M.doorX - S.door / 2, dx1 = M.doorX + S.door / 2;
  bx(M.vest.x0, M.vest.x0 + 0.15, M.vest.z0, M.vest.z1, CURB + 3.1, 'glass'); bx(M.vest.x1 - 0.15, M.vest.x1, M.vest.z0, M.vest.z1, CURB + 3.1, 'glass');
  bx(M.vest.x0, dx0, M.vest.z1 - 0.12, M.vest.z1, CURB + 3.1, 'glass'); bx(dx1, M.vest.x1, M.vest.z1 - 0.12, M.vest.z1, CURB + 3.1, 'glass');
  bx(M.vest.x0, dx0, B.z1 - wt, B.z1, CURB + 3.1, 'glass'); bx(dx1, M.vest.x1, B.z1 - wt, B.z1, CURB + 3.1, 'glass');
  bx(M.vest.x0, M.vest.x1, M.vest.z0, M.vest.z1, CURB + 3.4, 'over').y0 = CURB + 3.1;
  M.doors = [
    Object.assign(bx(dx0, dx1, M.vest.z1 - 0.1, M.vest.z1 - 0.02, CURB + 2.6, 'glass'), { door: true, dead: true, mk: 'out', z: M.vest.z1 - 0.06, open: 0 }),
    Object.assign(bx(dx0, dx1, B.z1 - 0.2, B.z1 - 0.12, CURB + 2.6, 'glass'), { door: true, dead: true, mk: 'in', z: B.z1 - 0.16, open: 0 }),
  ];
  bx(B.x0, B.x1, B.z0, B.z1, B.h, 'over').y0 = M.ceil;
  for (const o of M.gondolas) bx(o.x0, o.x1, o.z0, o.z1, CURB + S.gH, 'solid');
  bx(M.wallShelf.x0, M.wallShelf.x1, M.wallShelf.z0, M.wallShelf.z1, CURB + 2.2, 'solid');
  for (const o of M.lanes) { bx(o.x0, o.x1, o.z0, o.z1, CURB + 0.95, 'solid'); bx(o.lx - 0.86, o.lx - 0.5, o.z0, o.z0 + 1.3, CURB + 1.14, 'solid'); }
  for (const o of M.produce) bx(o.x0, o.x1, o.z0, o.z1, CURB + 0.9, 'solid');
  bx(M.prodWall.x0, M.prodWall.x1, M.prodWall.z0, M.prodWall.z1, CURB + 2.2, 'solid');
  bx(M.bananas.x - 0.9, M.bananas.x + 0.9, M.bananas.z - 0.6, M.bananas.z + 0.6, CURB + 1.4, 'solid');
  for (const m of M.melons) bx(m.x - 0.6, m.x + 0.6, m.z - 0.6, m.z + 0.6, CURB + 0.85, 'solid');
  bx(M.floral.x - 1.1, M.floral.x + 1.1, M.floral.z - 0.55, M.floral.z + 0.55, CURB + 1.0, 'solid');
  for (const o of M.coolers) bx(o.x0, o.x1, o.z0, o.z1, CURB + 2.2, 'solid');
  bx(M.bakery.case.x0, M.bakery.case.x1, M.bakery.case.z0, M.bakery.case.z1, CURB + 1.2, 'solid');
  bx(M.bakery.x0 + 0.2, M.bakery.x1, M.bakery.z0, M.bakery.z0 + 0.7, CURB + 2.0, 'solid');
  // out front: bollards before the vestibule, the ice chest and the propane cage against the wall west of it, a bench
  // and a bin to the east
  const fz = B.z1 + 0.55;
  M.ice = { x0: M.vest.x0 - 4.2, x1: M.vest.x0 - 1.6, z0: B.z1 + 0.05, z1: B.z1 + 1.0 };
  M.propane = { x0: M.vest.x0 - 7.6, x1: M.vest.x0 - 5.2, z0: B.z1 + 0.05, z1: B.z1 + 0.85 };
  M.bench = { x: M.vest.x1 + 3.6, z: fz + 0.2, h: Math.PI };
  M.bin = { x: M.vest.x1 + 1.4, z: fz };
  bx(M.ice.x0, M.ice.x1, M.ice.z0, M.ice.z1, CURB + 1.15, 'solid'); bx(M.propane.x0, M.propane.x1, M.propane.z0, M.propane.z1, CURB + 1.6, 'solid');
  bx(M.bench.x - 0.9, M.bench.x + 0.9, M.bench.z - 0.25, M.bench.z + 0.25, CURB + 0.45, 'solid');
  City.circles.push({ x: M.bin.x, z: M.bin.z, r: 0.3, h: CURB + 1, kind: 'solid', ref: null });
  M.bollards = [];
  for (const bxp of [M.vest.x0 + 0.4, M.doorX - 1.6, M.doorX + 1.6, M.vest.x1 - 0.4]) { const b = { x: bxp, z: M.vest.z1 + 1.3 }; M.bollards.push(b); City.circles.push({ x: b.x, z: b.z, r: 0.16, h: CURB + 1, kind: 'solid', ref: null }); }
  // the lot: the front row nose in toward the store (none in front of the doors: the fire lane), the back row nose
  // out toward the street, the aisle between them in off both avenues
  for (let x = x0 + 2.6; x < x1 - 2; x += S.stall) {
    if (Math.abs(x - M.doorX) > 5.2) { M.stalls.push({ x, z: z0 + S.rowA, h: Math.PI }); City.parking.push({ x, z: z0 + S.rowA, h: Math.PI, d: 'S', kind: 'lot', tag: null }); }
    M.stalls.push({ x, z: z0 + S.rowB, h: 0 }); City.parking.push({ x, z: z0 + S.rowB, h: 0, d: 'S', kind: 'lot', tag: null });
  }
  const za = z0 + S.aisle;
  M.drives.push({ x0: x0 - SW, x1: x0, z0: za - 3.2, z1: za + 3.2, side: -1, bi, bj }, { x0: x1, x1: x1 + SW, z0: za - 3.2, z1: za + 3.2, side: 1, bi, bj });
  for (const d of M.drives) City.drives.push(d);
  // a cart corral out in the lot (its carts nested in two rows), the lights, a few trees in planters at the row ends
  M.corral = { x: M.doorX + 14, z: za, h: 0 };
  City.boxes.push({ x0: M.corral.x - 2.6, x1: M.corral.x + 2.6, z0: za - 0.7, z1: za + 0.7, h: CURB + 1.1, kind: 'island' });
  for (const [lx, lz] of [[x0 + 12, za], [x1 - 12, za], [x0 + 12, z0 + S.rowA - 3.2], [x1 - 12, z0 + S.rowA - 3.2]]) {
    const l = { x: lx, z: lz, h: 0 }; M.lamps.push(l); City.lamps.push(l);
    City.circles.push({ x: lx, z: lz, r: 0.22, h: 6, kind: 'lamp', ref: l });
  }
  for (const [tx, tz] of [[x0 + 1.2, z0 + S.rowA], [x1 - 1.2, z0 + S.rowA], [x0 + 1.2, z0 + S.rowB], [x1 - 1.2, z0 + S.rowB]]) {
    const t = { x: tx, z: tz, s: 1.0, kind: 1, rot: tx * 0.37 }; City.trees.push(t); City.circles.push({ x: tx, z: tz, r: 0.45, h: 6, kind: 'tree', ref: t });
  }
  City.blockGround[bj * NX + bi] = 11;
  City.markets.push(M);
  return M;
}
// is (x, z) inside the store (not the vestibule, not the lot)
function inMarket(x, z) {
  for (const M of City.markets) { const I = M.inner; if (x > I.x0 && x < I.x1 && z > I.z0 && z < I.z1) return M; }
  return null;
}
