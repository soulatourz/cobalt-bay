// ============================================================
// Orbit Bowl: a mid-century bowling alley in the Old Quarter (block 7,8, by the Sandline stop on the Bay Line), on a
// lot of its own. A long low building with its front to the south: a folded-plate canopy over the doors, the name
// in big lit letters along the facade, a tall sign on the corner of the lot with a giant pin on top and a ring
// round it. Parking wraps round the west side and the front, in off the avenue at both ends.
// Inside, twelve lanes run north from the approach to the pin decks under the masking units; behind the approach
// the settees and scoring consoles, a ball return between each pair of lanes, monitors overhead; the concourse
// along the back with the racks of house balls, the control desk where you rent shoes and get a lane (shoe cubbies
// behind it), the doors; the bar along the west wall, an arcade in the south-west corner. Pure layout data and
// collision here: 04v_bowling.js draws it, 10zl_bowlphys.js is the lanes' physics, 10zm_bowling.js runs it.
// ============================================================
const BOWL_SITES = { '7,8': 'orbit' };
const BW = {
  name: 'ORBIT BOWL',
  // the building (the facade on the south side, z1), the floor (level with the lot), wall thickness, the roof, the
  // ceilings (over the lanes, the concourse, the bar)
  b: { x0: 593.0, x1: 627.5, z0: 653.0, z1: 694.0 }, FY: CURB, wall: 0.3, roof: 6.6, ceil: 4.6, ceilC: 3.9, ceilB: 3.5,
  // the lanes: twelve, numbered west to east, 1.7 m apart; the foul line (z), the approach behind it (4.6 m)
  n: 12, lane0: 606.6, pitch: 1.7, foul: 675.3, appr: 4.6,
  // the masking units over the pin decks: their face (z), bottom and top
  mask: { z: 657.75, y0: 0.95, y1: 2.85 },
  // the settees and the ball returns: by pairs of lanes
  ret: { z0: 678.7, z1: 679.6, z2: 680.9, h: 0.78 }, console: 681.05, settee: { z0: 682.15, z1: 682.95, back: 683.25 },
  rail: { z0: 683.62, z1: 683.76, h: 0.92 }, racks: { z0: 683.8, z1: 684.35 },
  // the control desk (customers on the lane side, the clerk behind it), the shoe cubbies on the wall behind
  desk: { x0: 614.6, x1: 623.4, z0: 689.3, z1: 690.1, h: 1.05 }, cubby: { x0: 613.6, x1: 624.4, z0: 693.15, z1: 693.7, h: 2.35 },
  doors: [607.0, 611.4], doorH: 2.5,
  // the bar along the west wall (its counter, the back bar), the arcade in the corner, the back of the house
  bar: { x0: 596.8, x1: 597.6, z0: 666.6, z1: 680.2, h: 1.08, back: 594.0 }, arcade: { z0: 685.0 }, boh: { z1: 664.3 },
  partX: 605.15,
  // the lot (in the block's inside corner frame): the west rows, the aisle, the front row, the south aisle
  lot: { wA: [571.0, 576.4], aisleW: [576.4, 583.0], wB: [583.0, 588.4], walkW: [588.4, 593.0], rowZ: [659.6, 698.4], fA: [694.6, 700.0], aisleS: [700.2, 706.6], stall: 2.7 },
  pylon: { x: 573.6, z: 707.7 },
  canopy: { x0: 601.5, x1: 616.5, z0: 694.0, z1: 699.2, y0: 3.55, y1: 4.55 },
  // open nine in the morning till two at night; cosmic bowling (the lights down, the black lights on) from nine
  open: 9, close: 26, cosmic: 21,
  lanes: [], pairs: [], places: {}, stalls: [], drives: [], lamps: [], trees: [],
};
// the lane's own frame (10zl: x across, z down the lane from the foul line) and the world's
const bwLaneX = i => BW.lane0 + i * BW.pitch;
const bwToWorldZ = z => BW.foul - z;
const inBowl = (x, z) => x > BW.b.x0 && x < BW.b.x1 && z > BW.b.z0 && z < BW.b.z1;
// which lane's bed (the lane and its gutters) a point is over, or -1
function bwLaneAt(x) { const i = Math.round((x - BW.lane0) / BW.pitch); return i >= 0 && i < BW.n && Math.abs(x - bwLaneX(i)) < BW.pitch / 2 ? i : -1; }

function bowlingLayout(bi, bj, x0, x1, z0, z1) {
  const S = BW, B = S.b, FY = S.FY, wt = S.wall;
  const box = (a, b, c, d, h, kind = 'bldg', y0) => { const o = { x0: a, x1: b, z0: c, z1: d, h, kind }; if (y0 !== undefined) o.y0 = y0; City.boxes.push(o); return o; };
  S.bi = bi; S.bj = bj; S.blk = { x0, x1, z0, z1 };
  // ----- the building: the walls (the front open at the doors), the roof over it all -----
  box(B.x0, B.x1, B.z0, B.z0 + wt, S.roof); box(B.x0, B.x0 + wt, B.z0, B.z1, S.roof); box(B.x1 - wt, B.x1, B.z0, B.z1, S.roof);
  const [d0, d1] = S.doors;
  box(B.x0, d0, B.z1 - wt, B.z1, S.roof); box(d1, B.x1, B.z1 - wt, B.z1, S.roof);
  box(d0, d1, B.z1 - wt, B.z1, S.roof, 'bldg', FY + S.doorH);
  S.doorBox = box(d0, d1, B.z1 - 0.2, B.z1 - 0.1, FY + S.doorH, 'door'); S.doorBox.dead = true;
  box(B.x0, B.x1, B.z0, B.z1, S.roof + 0.4, 'over').y0 = FY + S.ceil;
  // ----- the lanes -----
  S.lanes.length = 0; S.pairs.length = 0;
  for (let i = 0; i < S.n; i++) S.lanes.push({ i, n: i + 1, x: bwLaneX(i), pair: i >> 1 });
  for (let k = 0; k < S.n / 2; k++) {
    const x = (bwLaneX(2 * k) + bwLaneX(2 * k + 1)) / 2;
    S.pairs.push({ k, x, lanes: [2 * k, 2 * k + 1], ret: { x, z0: S.ret.z0, z1: S.ret.z2 }, console: { x, z: S.console }, seats: [] });
  }
  const bedX0 = bwLaneX(0) - S.pitch / 2, bedX1 = bwLaneX(S.n - 1) + S.pitch / 2;
  S.bed = { x0: bedX0, x1: bedX1 };
  // (you can walk out on the lanes, as far as the pin decks: the guard there, and the masking units over it)
  box(bedX0, bedX1, S.mask.z - 0.1, S.mask.z, FY + 1.0, 'solid');
  box(bedX0 - 0.3, B.x1 - wt, B.z0 + wt, S.mask.z - 0.1, S.ceil, 'bldg');
  // the ball returns between the lanes of each pair, the consoles, the settees (each a row of seats facing the lanes
  // with a short wing at either end)
  for (const P of S.pairs) {
    box(P.x - 0.3, P.x + 0.3, S.ret.z0, S.ret.z2, FY + S.ret.h, 'solid');
    box(P.x - 0.24, P.x + 0.24, S.console - 0.2, S.console + 0.2, FY + 0.95, 'solid');
    const st = S.settee;
    box(P.x - 1.45, P.x + 1.45, st.z0, st.back, FY + 0.45, 'solid');
    // the seats: six along it, facing the lanes (north)
    for (let k = 0; k < 6; k++) P.seats.push({ x: P.x - 1.25 + k * 0.5, z: st.z0 + 0.32, h: Math.PI, y: FY, used: null });
  }
  // the rail between the settees and the concourse (gaps between the pairs to go down to them), the racks of house
  // balls along it on the concourse side
  S.gaps = [];
  for (let k = 0; k <= S.n / 2; k++) S.gaps.push(bedX0 + k * S.pitch * 2);
  for (let k = 0; k < S.n / 2; k++) {
    const a = S.gaps[k] + 0.55, b = S.gaps[k + 1] - 0.55;
    box(a, b, S.rail.z0, S.rail.z1, FY + S.rail.h, 'solid');
    box(a + 0.2, b - 0.2, S.racks.z0, S.racks.z1, FY + 0.95, 'solid');
  }
  // ----- the control desk, the cubbies -----
  const D = S.desk, Cb = S.cubby;
  box(D.x0, D.x1, D.z0, D.z1, FY + D.h, 'solid'); box(D.x1 - 0.8, D.x1, D.z1, D.z1 + 1.4, FY + D.h, 'solid');
  box(Cb.x0, Cb.x1, Cb.z0, Cb.z1, FY + Cb.h, 'solid');
  // ----- the bar: the counter and the back bar; the partition along lane 1 -----
  const R = S.bar;
  box(R.x0, R.x1, R.z0, R.z1, FY + R.h, 'solid'); box(B.x0 + wt, R.back, R.z0 - 0.4, R.z1 + 0.4, FY + 2.3, 'solid');
  box(S.partX, S.partX + 0.2, S.boh.z1, 677.0, FY + 1.1, 'solid');
  // (the back of the house: the kitchen and the office, shut)
  box(B.x0 + wt, S.partX + 0.2, B.z0 + wt, S.boh.z1, S.ceil, 'bldg');
  // stools along the bar, tables in the lounge
  S.stools = []; for (let z = R.z0 + 0.8; z < R.z1 - 0.3; z += 0.95) S.stools.push({ x: R.x1 + 0.55, z, h: -Math.PI / 2, y: FY });
  S.tables = [];
  for (const [tx, tz] of [[601.2, 667.6], [601.2, 671.6], [601.2, 675.6], [601.2, 679.6], [603.6, 669.6], [603.6, 673.6]]) {
    S.tables.push({ x: tx, z: tz }); City.circles.push({ x: tx, z: tz, r: 0.45, h: FY + 0.75, kind: 'solid', ref: null });
  }
  // the partition between the bar and the arcade (open toward the lobby), the arcade's cabinets, the claw, air hockey
  box(B.x0 + wt, 600.6, S.arcade.z0 - 0.15, S.arcade.z0, FY + 2.4, 'solid');
  S.cabs = [];
  for (let k = 0; k < 7; k++) { const z = 686.3 + k * 1.0; S.cabs.push({ x: B.x0 + wt + 0.45, z, h: Math.PI / 2, k }); }
  box(B.x0 + wt, B.x0 + wt + 0.9, 685.8, 693.2, FY + 1.9, 'solid');
  S.claw = { x: 597.4, z: 692.9 }; box(S.claw.x - 0.55, S.claw.x + 0.55, S.claw.z - 0.5, S.claw.z + 0.5, FY + 2.0, 'solid');
  S.hockey = { x: 600.6, z: 689.0 }; box(S.hockey.x - 1.15, S.hockey.x + 1.15, S.hockey.z - 0.62, S.hockey.z + 0.62, FY + 0.82, 'solid');
  S.booth = { x: 603.7, z: 692.75 }; box(S.booth.x - 0.7, S.booth.x + 0.7, S.booth.z - 0.6, S.booth.z + 0.95, FY + 2.1, 'solid');
  // high tables on the concourse
  S.highs = [];
  for (let x = 607.0; x < 626; x += 3.4) { S.highs.push({ x, z: 686.6 }); City.circles.push({ x, z: 686.6, r: 0.38, h: FY + 1.05, kind: 'solid', ref: null }); }
  // ----- places -----
  const L = S.places;
  Object.assign(L, {
    front: { x: (d0 + d1) / 2, z: B.z1 + 2.2, h: Math.PI }, inside: { x: (d0 + d1) / 2, z: B.z1 - 1.4, h: Math.PI },
    desk: { x: (D.x0 + D.x1) / 2, z: D.z0 - 0.55, h: 0 }, clerk: { x: (D.x0 + D.x1) / 2 + 1.4, z: D.z1 + 0.7, h: Math.PI },
    clerk2: { x: (D.x0 + D.x1) / 2 - 2.2, z: D.z1 + 0.7, h: Math.PI },
    bar: { x: R.x1 + 0.55, z: (R.z0 + R.z1) / 2, h: -Math.PI / 2 }, barman: { x: (R.back + R.x0) / 2, z: (R.z0 + R.z1) / 2, h: Math.PI / 2 },
  });
  // ----- outside: the canopy's posts, the pylon sign, the lot -----
  const Cn = S.canopy;
  for (const px of [Cn.x0 + 1.0, Cn.x1 - 1.0]) City.circles.push({ x: px, z: Cn.z1 - 0.5, r: 0.12, h: FY + Cn.y0, kind: 'solid', ref: null });
  box(Cn.x0, Cn.x1, Cn.z0, Cn.z1, FY + Cn.y1 + 0.2, 'over').y0 = FY + Cn.y0;
  // (a wing wall of stone beside the doors)
  box(Cn.x0 - 1.0, Cn.x0 - 0.3, B.z1, B.z1 + 3.8, FY + 3.4, 'bldg');
  box(S.pylon.x - 0.9, S.pylon.x + 0.9, S.pylon.z - 0.5, S.pylon.z + 0.5, FY + 0.6, 'solid');
  City.circles.push({ x: S.pylon.x - 0.5, z: S.pylon.z, r: 0.2, h: FY + 16, kind: 'solid', ref: null }, { x: S.pylon.x + 0.5, z: S.pylon.z, r: 0.2, h: FY + 16, kind: 'solid', ref: null });
  // the stalls: the two rows on the west side, the row along the front (either side of the doors and the canopy)
  const Lt = S.lot;
  S.stalls.length = 0;
  for (let z = Lt.rowZ[0]; z <= Lt.rowZ[1] + 0.01; z += Lt.stall) {
    S.stalls.push({ x: (Lt.wA[0] + Lt.wA[1]) / 2, z, h: -Math.PI / 2 }, { x: (Lt.wB[0] + Lt.wB[1]) / 2, z, h: Math.PI / 2 });
  }
  for (let x = 590.8; x < 627.5; x += Lt.stall) { if (x > Cn.x0 - 1.2 && x < Cn.x1 + 1.2) continue; S.stalls.push({ x, z: (Lt.fA[0] + Lt.fA[1]) / 2, h: Math.PI }); }
  for (const s of S.stalls) City.parking.push({ x: s.x, z: s.z, h: s.h, d: 'O', kind: 'lot', tag: null });
  // the driveways in off the avenue to the west: at the north end into the side aisle, at the south end into the front
  S.drives.length = 0;
  S.drives.push({ x0: x0 - SW, x1: x0, z0: z0 + 0.6, z1: z0 + 6.6, side: -1, bi, bj }, { x0: x0 - SW, x1: x0, z0: Lt.aisleS[0] + 0.1, z1: Lt.aisleS[1] - 0.3, side: -1, bi, bj });
  for (const d of S.drives) City.drives.push(d);
  // the lot's lights, trees along the walk by the west wall and at the row ends, a low hedge along the street
  for (const [lx, lz] of [[(Lt.aisleW[0] + Lt.aisleW[1]) / 2, 669], [(Lt.aisleW[0] + Lt.aisleW[1]) / 2, 690], [598, (Lt.aisleS[0] + Lt.aisleS[1]) / 2], [621, (Lt.aisleS[0] + Lt.aisleS[1]) / 2]]) {
    const l = { x: lx, z: lz, h: 0 }; S.lamps.push(l); City.lamps.push(l); City.circles.push({ x: lx, z: lz, r: 0.22, h: 6, kind: 'lamp', ref: l });
  }
  const tree = (tx, tz, s, kind) => { const t = { x: tx, z: tz, s, kind, rot: tx * 0.61 + tz * 0.13 }; City.trees.push(t); City.circles.push({ x: tx, z: tz, r: 0.45 * s, h: 6, kind: 'tree', ref: t }); S.trees.push(t); };
  for (let z = 658; z < 692; z += 8.5) tree(590.7, z, 0.95, 1);
  tree((Lt.wB[0] + Lt.wB[1]) / 2, Lt.rowZ[0] - 3.0, 0.9, 0);
  City.blockGround[bj * NX + bi] = 12;
  City.places.bowling = { x: L.front.x, z: L.front.z, h: L.front.h, name: S.name };
  return S;
}
// after the street furniture's down: nothing parked or planted across the lot's driveways
function bowlingTidy() {
  if (!BW.drives.length) return;
  const inD = (x, z, m) => BW.drives.some(d => x > d.x0 - m - HR && x < d.x1 + m && z > d.z0 - m && z < d.z1 + m);
  City.parking = City.parking.filter(s => !(s.kind === 'curb' && inD(s.x, s.z, 2.4)));
  const gone = new Set();
  for (const c of City.circles) if ((c.kind === 'lamp' || c.kind === 'prop' || c.kind === 'tree') && inD(c.x, c.z, 0.4) && !BW.lamps.includes(c.ref)) gone.add(c);
  if (!gone.size) return;
  const refs = new Set([...gone].map(c => c.ref).filter(Boolean));
  City.circles = City.circles.filter(c => !gone.has(c));
  City.lamps = City.lamps.filter(l => !refs.has(l)); City.small = City.small.filter(s => !refs.has(s)); City.trees = City.trees.filter(t => !refs.has(t));
}
