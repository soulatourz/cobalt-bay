// ============================================================
// Gas stations: where they are and what's solid there (pure data; drawn in 04n_stations.js, run in 10v_fuel.js).
// Three of the Old Quarter's parking-lot blocks give their lots over to a forecourt (the little store building on
// the north edge stays, and nothing is drawn from the shared random stream for it, so the rest of the city comes
// out the same), and one block on the edge of the new docks is a station from the start. Each has a canopy over
// two pump islands with three lanes through it (east to west or west to east), driveways in off the avenues on
// both sides, a mini mart in the north-east corner with its door by the east sidewalk, parking in front of the
// mart and a price sign on a pole at the south-east corner.
// ============================================================
// (V66: three more in the new neighbourhoods: Midtown, Southgate and Port Avenue)
const STATION_SITES = { '6,8': 'redtail', '8,3': 'bayline', '10,7': 'mesa', '16,8': 'bayline', '23,7': 'mesa', '26,15': 'redtail', '32,11': 'bayline' };
const FUEL_BRANDS = {
  bayline: { name: 'Bayline', a: '#1d4f9c', b: '#f4f6f8', c: '#f29a2e', d: '#0e2a56' },
  redtail: { name: 'Redtail', a: '#b8282a', b: '#f6f2ea', c: '#2a2c30', d: '#5a1012' },
  mesa: { name: 'Mesa', a: '#2f7a4a', b: '#f4efe2', c: '#e8b23a', d: '#123a22' },
};
// a gallon, by grade: regular (what you get), plus, premium, diesel
const FUEL_PRICE = { bayline: [4.19, 4.49, 4.79, 4.59], redtail: [3.99, 4.29, 4.59, 4.49], mesa: [4.09, 4.39, 4.69, 4.55] };
const STN = {
  laneOff: 6.6, islandOff: 3.6, islandHalf: 7.5, islandW: 1.3, pumpOff: 3.3, colOff: 6.6,
  canopyHX: 12, canopyHZ: 8, canopyY0: 5.0, canopyY1: 5.9, driveHalf: 10, ramp: 1.4,
};

// the forecourt in a block (x0..x1, z0..z1: inside its sidewalks)
function stationLayout(key, bi, bj, x0, x1, z0, z1) {
  const brand = STATION_SITES[key];
  if (!brand) return null;
  const bx0 = x0 - SW, bx1 = x1 + SW;
  const cx = (x0 + x1) / 2, cz = z0 + 34, S = STN;
  const st = {
    id: City.stations.length, key, bi, bj, brand, x0, x1, z0, z1, cx, cz,
    canopy: { x0: cx - S.canopyHX, x1: cx + S.canopyHX, z0: cz - S.canopyHZ, z1: cz + S.canopyHZ, y0: CURB + S.canopyY0, y1: CURB + S.canopyY1 },
    islands: [cz - S.islandOff, cz + S.islandOff].map(z => ({ x0: cx - S.islandHalf, x1: cx + S.islandHalf, z })),
    lanes: [cz - S.laneOff, cz, cz + S.laneOff],
    pumps: [],
    mart: { x0: x1 - 14, x1: x1 - 0.4, z0: z0 + 0.5, zf: z0 + 10, h: CURB + 4.4 },
    sign: { x: x1 - 2.4, z: z1 - 2.4 },
    // the driveways across the sidewalks, west and east (dir: which way a car crossing it into the station heads)
    drives: [
      { x0: bx0, x1: x0, z0: cz - S.driveHalf, z1: cz + S.driveHalf, side: -1 },
      { x0: x1, x1: bx1, z0: cz - S.driveHalf, z1: cz + S.driveHalf, side: 1 },
    ],
    // parking in front of the mart, nose in
    stalls: [],
  };
  for (const isl of st.islands) for (const dx of [-S.pumpOff, S.pumpOff]) st.pumps.push({ x: cx + dx, z: isl.z, id: st.pumps.length, busy: null });
  for (const d of st.drives) { d.bi = bi; d.bj = bj; City.drives.push(d); }
  City.stations.push(st);
  City.blockGround[bj * NX + bi] = 9;
  // solid: the islands' curbs, the pumps on them, the canopy's columns and (overhead) the canopy; the sign's pole
  for (const isl of st.islands) {
    City.boxes.push({ x0: isl.x0, x1: isl.x1, z0: isl.z - S.islandW / 2, z1: isl.z + S.islandW / 2, h: CURB + 0.45, kind: 'island' });
    for (const dx of [-S.colOff, S.colOff]) City.circles.push({ x: cx + dx, z: isl.z, r: 0.32, h: st.canopy.y0, kind: 'solid', ref: null });
  }
  for (const p of st.pumps) City.boxes.push({ x0: p.x - 0.52, x1: p.x + 0.52, z0: p.z - 0.33, z1: p.z + 0.33, h: CURB + 2.05, kind: 'pump' });
  const c = st.canopy;
  City.boxes.push({ x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, h: c.y1, y0: c.y0, kind: 'over' });
  City.circles.push({ x: st.sign.x, z: st.sign.z, r: 0.4, h: CURB + 8.2, kind: 'solid', ref: null });
  // the air and water machine (by the car wash's exit), the ice chest by the mart, a bin at each island's end
  st.air = { x: x0 + 10, z: z1 - 2.6 };
  City.boxes.push({ x0: st.air.x - 0.45, x1: st.air.x + 0.45, z0: st.air.z - 0.35, z1: st.air.z + 0.35, h: CURB + 1.5, kind: 'pump' });
  st.ice = { x0: st.mart.x0 - 2.4, x1: st.mart.x0 - 0.5, z0: st.mart.zf - 1.0, z1: st.mart.zf - 0.1 };
  City.boxes.push({ x0: st.ice.x0, x1: st.ice.x1, z0: st.ice.z0, z1: st.ice.z1, h: CURB + 1.2, kind: 'pump' });
  for (const isl of st.islands) for (const sd of [-1, 1]) City.circles.push({ x: cx + sd * (S.islandHalf - 0.45), z: isl.z, r: 0.28, h: CURB + 1.1, kind: 'solid', ref: null });
  // fan palms in planters along the south edge and by the west driveway (fixed, so nothing's drawn from the stream)
  st.palms = [[x0 + 14, z1 - 1.6], [x0 + 27, z1 - 1.6], [x0 + 40, z1 - 1.6], [x0 + 1.6, z0 + 19], [x0 + 1.6, z0 + 46.4]];
  st.palms.forEach(([px, pz], k) => { const t = { x: px, z: pz, s: 1.0 + 0.06 * (k % 3), kind: 3, rot: k * 1.9 }; City.trees.push(t); City.circles.push({ x: px, z: pz, r: 0.45, h: 6, kind: 'tree', ref: t }); City.boxes.push({ x0: px - 0.75, x1: px + 0.75, z0: pz - 0.75, z1: pz + 0.75, h: CURB + 0.45, kind: 'pump' }); });
  // the car wash: an automatic bay along the south edge, in from the east and out to the west (10zc_wash.js runs
  // it), with the pay station on its island at the mouth, on the driver's side. Solid: the two long walls, the roof
  // overhead, the island and the pay station
  {
    const wz = z1 - 7.8;
    const Wsh = st.wash = { x0: x0 + 14, x1: x0 + 27.5, z: wz, hw: 2.6, wall: 0.3, y0: CURB + 4.05, y1: CURB + 4.6, pay: { x: x0 + 32, z: wz + 2.15 }, stop: x0 + 20.8, busy: false };
    City.boxes.push({ x0: Wsh.x0, x1: Wsh.x1, z0: wz - Wsh.hw - Wsh.wall, z1: wz - Wsh.hw, h: Wsh.y1, kind: 'bldg' });
    City.boxes.push({ x0: Wsh.x0, x1: Wsh.x1, z0: wz + Wsh.hw, z1: wz + Wsh.hw + Wsh.wall, h: Wsh.y1, kind: 'bldg' });
    City.boxes.push({ x0: Wsh.x0, x1: Wsh.x1, z0: wz - Wsh.hw, z1: wz + Wsh.hw, h: Wsh.y1, y0: Wsh.y0, kind: 'over' });
    City.boxes.push({ x0: Wsh.pay.x - 1.7, x1: Wsh.pay.x + 1.7, z0: Wsh.pay.z - 0.4, z1: Wsh.pay.z + 0.4, h: CURB + 0.2, kind: 'island' });
    City.circles.push({ x: Wsh.pay.x, z: Wsh.pay.z, r: 0.34, h: CURB + 1.9, kind: 'solid', ref: null });
  }
  // the mart's stalls (the cars in them come and go with the parked cars near you)
  for (let k = 0; k < 6; k++) {
    const x = st.mart.x1 - 5.2 - k * 2.9;
    st.stalls.push({ x, z: st.mart.zf + 3.1 });
    City.parking.push({ x, z: st.mart.zf + 3.1, h: Math.PI, d: 'O', kind: 'lot', tag: 'gas' });
  }
  return st;
}
// a docks block in the east as a station: the store building on its north edge from the block's own random
// stream, then the forecourt
function eastStation(bi, bj, x0, x1, z0, z1, key, H) {
  const R = H.rnd, rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1));
  const bw = rr(18, 24);
  H.building({ x0, x1: x0 + bw, z0, z1: z0 + 14, h: 4.5 + ri(1, 2) * 3.4, store: true, mat: 'brick', color: '#d8cdbb' }, R);
  stationLayout(key, bi, bj, x0, x1, z0, z1);
  // a couple of trees in the corner by the air pump
  H.tree(x0 + 2.5, z1 - 2.5, 0.9, 0, R); H.tree(x0 + 6.5, z1 - 2.0, 0.85, 0, R);
}
// a driveway (or the forecourt) at a point: the station and the drive
function stationDriveAt(x, z) {
  for (const d of City.drives) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) return d;
  return null;
}
// the ground across a driveway: up from the gutter at the curb line to the sidewalk over a short ramp
function driveHeight(d, x) {
  const fromCurb = d.side < 0 ? x - d.x0 : d.x1 - x;
  return CURB * clamp(fromCurb / STN.ramp, 0, 1);
}
// after the city's dressed: clear the driveways (trees, bins, benches, parked cars at the curb, a lamp moved along)
// and the lanes through the forecourt
function stationsFinish() {
  if (!City.drives.length) return;
  const inDrive = (x, z, m = 0) => City.drives.some(d => x > d.x0 - m - 0.5 && x < d.x1 + m + 0.5 && z > d.z0 - m && z < d.z1 + m);
  // the road in front of a driveway: no parking
  const inMouth = (x, z) => City.drives.some(d => z > d.z0 - 1 && z < d.z1 + 1 && (d.side < 0 ? x > d.x0 - HR && x < d.x0 : x > d.x1 && x < d.x1 + HR));
  const inCourt = (x, z) => City.stations.some(st => (x > st.x0 && x < st.x1 && z > st.canopy.z0 - 2 && z < st.canopy.z1 + 2) || (st.wash && x > st.wash.x0 - 1 && x < st.wash.x1 + 9 && Math.abs(z - st.wash.z) < st.wash.hw + 1.2));
  const dropCircle = (ref) => { const i = City.circles.findIndex(c => c.ref === ref); if (i >= 0) City.circles.splice(i, 1); };
  for (let i = City.trees.length - 1; i >= 0; i--) { const t = City.trees[i]; if (inDrive(t.x, t.z, 1) || inCourt(t.x, t.z)) { dropCircle(t); City.trees.splice(i, 1); } }
  for (let i = City.small.length - 1; i >= 0; i--) { const s = City.small[i]; if (inDrive(s.x, s.z, 0.8) || inCourt(s.x, s.z)) { const k = City.circles.indexOf(s.col); if (k >= 0) City.circles.splice(k, 1); City.small.splice(i, 1); } }
  for (let i = City.parking.length - 1; i >= 0; i--) { const p = City.parking[i]; if (p.kind === 'curb' && inMouth(p.x, p.z)) City.parking.splice(i, 1); }
  for (const l of City.lamps) for (const d of City.drives) {
    if (!(l.x > d.x0 - 1.1 && l.x < d.x1 + 1.1 && l.z > d.z0 - 0.6 && l.z < d.z1 + 0.6)) continue;
    const nz = Math.abs(l.z - d.z0) < Math.abs(l.z - d.z1) ? d.z0 - 1.2 : d.z1 + 1.2;
    const c = l.col || City.circles.find(cc => cc.ref === l);
    l.z = nz; if (c) c.z = nz;
  }
  for (const sh of City.shrubs || []) if (inDrive(sh.x, sh.z, 0.5)) sh.gone = true;
  if (City.shrubs) City.shrubs = City.shrubs.filter(s => !s.gone);
}
// the mini mart as one of the shops (its room is built by Interiors like any other, its staff, its till): the front
// along z = zf facing the forecourt, the door at its east end by the sidewalk. Solid: the walls round the room,
// the shop window, over the door, the door itself (open while the shop is), the roof.
function martShop(st) {
  const m = st.mart, PIL = 0.42, DOOR_W = 1.15, FRONT = 0.25, CEIL = 3.25;
  const W = wallFrame(m.x0, m.zf, m.x1, m.zf), len = W.len;
  const ru0 = PIL, ru1 = len - PIL, D = m.zf - m.z0 - 0.45;
  const P = (u, o) => [W.ax + W.tx * u + W.nx * o, W.az + W.tz * u + W.nz * o];
  const dU0 = ru1 - DOOR_W, dU1 = ru1, dU = (dU0 + dU1) / 2;
  const out = P(dU, 0.9), inn = P(dU, -1.0), door = P(dU, 0), cut0 = P(ru0, 0.06), cut1 = P(ru1, -0.06);
  const rect = { x0: m.x0 + ru0, x1: m.x0 + ru1, z0: m.zf - D, z1: m.zf };
  const h = shopHash(901 + st.id, 4242);
  const b = { x0: m.x0, x1: m.x1, z0: m.z0, z1: m.zf, h: m.h, station: st, seed: 0.5, tiers: [{ x0: m.x0, x1: m.x1, z0: m.z0, z1: m.zf, y0: 0, y1: m.h }] };
  const s = {
    id: -1, b, wi: 0, W, ui: 0, u0: 0, u1: len, ru0, ru1, D, ceil: CEIL, gH: 4.5, wealth: wealthAt(rect.x0, rect.z0), h, rs: (h >>> 8) / 16777216, idx: MART_SIGN, name: 'MINI MART', kind: 'store', station: st,
    rect, dU0, dU1, door: { x: door[0], z: door[1] }, out: { x: out[0], z: out[1] }, inn: { x: inn[0], z: inn[1] },
    face: Math.atan2(-W.nx, -W.nz),
    cut: { x0: Math.min(cut0[0], cut1[0]), x1: Math.max(cut0[0], cut1[0]), z0: Math.min(cut0[1], cut1[1]), z1: Math.max(cut0[1], cut1[1]) },
  };
  for (const r of carveBoxes({ x0: m.x0, x1: m.x1, z0: m.z0, z1: m.zf }, [rect])) City.boxes.push({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, h: m.h, kind: 'bldg' });
  const wb = (u0, u1, o0, o1, y0, y1, kind) => {
    const a = P(u0, o0), c = P(u1, o1);
    const box = { x0: Math.min(a[0], c[0]), x1: Math.max(a[0], c[0]), z0: Math.min(a[1], c[1]), z1: Math.max(a[1], c[1]), h: y1, kind };
    if (y0 > 0) box.y0 = y0;
    City.boxes.push(box);
    return box;
  };
  wb(ru0, dU0, -FRONT, 0, 0, m.h, 'bldg');
  wb(dU0, dU1, -FRONT, 0, 2.6, m.h, 'over');
  s.doorBox = wb(dU0, dU1, -0.12, 0, 0, 2.6, 'door');
  s.doorBox.dead = true;
  wb(ru0, ru1, -D, -FRONT, CEIL, m.h, 'over');
  s.floorY = CURB + 0.02;
  return s;
}
