// ============================================================
// City layout (pure data). +x is east, +z is south, y is up.
// ============================================================
const P = 80;          // block pitch (road centre to road centre)
const HR = 7;          // half road width
const SW = 4;          // sidewalk width
const NX = 36, NZ = 24;   // V66: three times the land (the old city's 18 × 12, east and south-east of it), with the bay
// The city is laid out in three parts, always in this order, so each comes out the same however the map grows: the
// old city (the first 14 columns of the first 12 rows), drawn from the shared random stream exactly as before; then
// V28's four columns to the east (Crescent Hill, Eastgate with the stadium, Harbor Point and the new docks), each
// block from a stream of its own; then V65's land (columns 18 and on, and the rows below the old city east of the
// bay), each block from a stream of its own too. Each block carries its era: 'old', 28 or 65.
const OLD_NX = 14, OLD_NZ = 12, V28_NX = 18;
const W = NX * P, H = NZ * P;           // the street grid's extent
// Before V65 the grid's south edge was also the shore, and its east edge the quay: they are separate lines now. The
// old city's shore (the beach, the jetty, the pier, the marina and the old south quay all hang off it) and the
// avenue at i = 18 (the east edge before V65; from V65 the avenue down the bay's east side) stay where they are.
const SEA_Z = OLD_NZ * P;
const BAY_X = V28_NX * P;
const BAY_QX = BAY_X - HR - SW - 22;     // the bay's east quay edge: the quay between the bay and that avenue (V65)
const QUAY_S2 = H + 40;                  // the south coast's quay edge (before V65 the old south quay's own line)
const LANE = 3.2;      // lane centre offset from road centre
const JX0 = 11 * P - HR - 8, JX1 = JX0 + 8;   // jetty strip
const BEACH_Z0 = SEA_Z + 30, BEACH_Z1 = SEA_Z + 80, BEACH_DEPTH = 2.5, WATER_Y = -0.8;
const SHORE_Z = BEACH_Z0 + (-WATER_Y / BEACH_DEPTH) * (BEACH_Z1 - BEACH_Z0);
const QUAY_S = SEA_Z + 40, QUAY_E = W + 40, JETTY_END = SEA_Z + 130;
const WALL_W = -60, WALL_N = -60, WALL_BEACH = SEA_Z + 62;
// the superblocks: two by two blocks round a crossing that's taken out (the Central Green; the stadium in Eastgate;
// V65's Mirador Park to come). cells: its four blocks; node: the crossing that's gone; x0..z1: its ground, inside the
// four streets round it; cx, cz: its middle
const superblock = (id, d, i0, j0) => ({ id, d, i0, j0, x0: i0 * P + HR, z0: j0 * P + HR, x1: (i0 + 2) * P - HR, z1: (j0 + 2) * P - HR,
  cx: (i0 + 1) * P, cz: (j0 + 1) * P, node: [i0 + 1, j0 + 1], cells: [[i0, j0], [i0 + 1, j0], [i0, j0 + 1], [i0 + 1, j0 + 1]] });
const SUPERS = [superblock('park', 'G', 4, 4), superblock('stadium', 'D', 15, 5), superblock('mirador', 'G', 24, 5)];
const PARK = SUPERS[0], STAD = SUPERS[1];
const superOf = (i, j) => SUPERS.find(s => i >= s.i0 && i < s.i0 + 2 && j >= s.j0 && j < s.j0 + 2) || null;
const POND = { x: 5 * P + 25, z: 5 * P - 25, r: 16 };
// which part of the city a point is in, by when it was laid out: 'old', 28 or 65 (as the blocks' era)
const eraAt = (x, z) => x >= V28_NX * P || z >= OLD_NZ * P ? 65 : x >= OLD_NX * P ? 28 : 'old';

// the districts, a letter a block. V66 (from V65's plan): the old city's 18 columns as they were in the first 12 rows,
// 18 more to the east, and 12 more rows below; '~' is the bay, below the old city
const DMAP = [
  'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
  'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
  'IINNNOOOONNNNNNNNNNNNNNNNNNNNNNNNNNN',
  'IIIOOOOOOOOOONDDDDDDDDOOOOOOIIIINNNN',
  'IIIOGGODDDOOOODDDDDDDDOOOOOOIIIIOKKK',
  'IIIOGGODDDDOOODDDDDDDDOOGGOOIIIIOKKK',
  'IIILLLDDDDDOOKDDDDDDDDOOGGOOIIIIOKKK',
  'IIILLLODDDOOKKDDDDDDDDOOOOOOIIIIOKKK',
  'IIILLLOOOOOKKKSSKKLLLLLLLLLLIIIIOKKK',
  'IILSSSSSSSOKKKSSKKLLLLLLLLLLIIIIOKKK',
  'IISSSSSSSSSKKKSSKKLLLLLLLLLLIIIIOKKK',
  'IISSSSSSSSSKKKSSKKLLLLLLLLLLIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~SSSOOOOOOOIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~SSSOOOOOOOIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~SSSOOOOOOOIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~SSSOOOOOOOIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~SSSOOOOOOOIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~SSSOOOOOOOIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~KKKLLLLLLLIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~KKKLLLLLLLIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~KKKLLLLLLLIIIIOKKK',
  '~~~~~~~~~~~~~~~~~~KKKSSSSSSSSSSSSKKK',
  '~~~~~~~~~~~~~~~~~~KKKSSSSSSSSSSSSKKK',
  '~~~~~~~~~~~~~~~~~~KKKSSSSSSSSSSSSKKK',
];
const DIST = {
  N: { name: 'Northridge', ground: 1, peds: 0.55, traffic: 0.7 },
  O: { name: 'Old Quarter', ground: 0, peds: 1.0, traffic: 1.0 },
  D: { name: 'Downtown', ground: 6, peds: 1.2, traffic: 1.1 },
  G: { name: 'Central Green', ground: 2, peds: 0.8, traffic: 0.8 },
  I: { name: 'Ironworks', ground: 3, peds: 0.3, traffic: 0.6 },
  S: { name: 'Sandline', ground: 4, peds: 1.0, traffic: 0.85 },
  K: { name: 'Cobalt Docks', ground: 5, peds: 0.25, traffic: 0.55 },
  L: { name: 'Calder Flats', ground: 7, peds: 0.85, traffic: 0.8 },
};
// how well-off a place is: 0 hard up (Calder Flats, the yards), 1 getting by, 2 money (the hills of Northridge, the beach)
function wealthAt(x, z) {
  const d = districtAt(x, z);
  if (d === 'L' || d === 'I' || d === 'K') return 0;
  if (d === 'N') return z < 2 * P || x > OLD_NX * P ? 2 : 1;
  if (d === 'S' || d === 'D') return 2;
  return 1;
}
// V66's neighbourhoods, by block: [name, i0, i1, j0, j1] (inclusive), the first that holds a block wins
const V66_NAMES = [
  ['Mirador Park', 24, 25, 5, 6], ['Mirador Heights', 18, 35, 0, 2], ['Mirador Heights', 32, 35, 3, 3],
  ['Eastgate', 18, 21, 3, 7], ['Midtown', 22, 27, 3, 7], ['Foundry Row', 28, 31, 3, 20], ['Port Avenue', 32, 32, 4, 20],
  ['Port of Cobalt Bay', 33, 35, 4, 23], ['Las Palmas', 18, 27, 8, 11], ['Bayview', 18, 20, 12, 17], ['Southgate', 21, 27, 12, 17],
  ['Keel Yards', 18, 20, 18, 23], ['Mesa Verde', 21, 27, 18, 20], ['Coral Shores', 21, 32, 21, 23],
];
// the name on the HUD: the district's, or for V28's columns to the east and V66's land, the neighbourhood's own
function districtName(x, z) {
  // (out on the island)
  try { if (nearPalmKey(x, z, 120)) return 'Palm Key'; if (nearPelican(x, z, 10)) return 'Pelican Key'; if (x < -380 && nearRidge(x, z) && ridgeGround(x, z) > WATER_Y) return 'Coyote Ridge'; if (x < -150 && nearGlades(x, z)) return 'The Glades'; if (z > QUAY_S2 + 200 && !cwNear(x, z, 40)) return 'Open sea'; if (z > QUAY_S2 + 20 && cwNear(x, z, 40)) return 'Palm Key Causeway'; } catch (e) { /* not set up yet */ }
  if ((x > BAY_X - HR || z > SEA_Z - HR) && x < W + HR && z < H + HR && landAt(x, z)) {
    const i = clamp(Math.floor(x / P), 0, NX - 1), j = clamp(Math.floor(z / P), 0, NZ - 1);
    for (const [nm, i0, i1, j0, j1] of V66_NAMES) if (i >= i0 && i <= i1 && j >= j0 && j <= j1) return nm;
  }
  // (just off the new land's edge, out past the coast road: the Coral Shores promenade, the east quays, under the hills;
  // and a little way out to sea off them: the neighbourhood on the shore beside it, not the old city's docks)
  if (x > BAY_X - HR && (x >= W + HR || z >= H + HR || z <= -HR) && x < W + 200 && z > -200 && z < H + 200) {
    const i = clamp(Math.floor(x / P), BAY_X / P, NX - 1), j = clamp(Math.floor(z / P), 0, NZ - 1);
    for (const [nm, i0, i1, j0, j1] of V66_NAMES) if (i >= i0 && i <= i1 && j >= j0 && j <= j1) return nm;
  }
  if (x > OLD_NX * P + HR && x < BAY_X + HR && z > -HR && z < SEA_Z + HR) {
    const j = Math.floor(z / P);
    if (j <= 2) return 'Crescent Hill';
    if (j <= 7) return 'Eastgate';
    return x < 16 * P ? 'Harbor Point' : 'Cobalt Docks';
  }
  return (DIST[districtAt(x, z)] || DIST.O).name;
}
// the district a point is in, off the grid too (never the water: what's on the shore beside it)
function districtAt(x, z) {
  // (the bay below the old city, from V65: the beach and the docks along the old shore, as before)
  if (z > SEA_Z + HR && x < BAY_X - HR) return x > JX0 ? 'K' : 'S';
  if (z > H + HR) return x > JX0 ? 'K' : 'S';
  if (x > W + HR) return z > 5 * P ? 'K' : 'O';
  if (x < -HR) return z < 2.5 * P ? 'N' : 'I';
  if (z < -HR) return 'N';
  const bi = clamp(Math.floor(x / P), 0, NX - 1), bj = clamp(Math.floor(z / P), 0, NZ - 1);
  const d = DMAP[bj][bi];
  if (d !== '~') return d;
  // (on a street along the water: the district of the block across it)
  let best = 'K', bd = Infinity;
  for (const [a, b] of [[bi - 1, bj], [bi + 1, bj], [bi, bj - 1], [bi, bj + 1]]) {
    if (!cellLand(a, b)) continue;
    const dd = Math.max(a * P - x, 0, x - (a + 1) * P) + Math.max(b * P - z, 0, z - (b + 1) * P);
    if (dd < bd) { bd = dd; best = DMAP[b][a]; }
  }
  return best;
}

// ---------- the land and the streets ----------
// LAND: a byte per block, 1 where it's land and 0 where DMAP has '~' (water: from V65 the bay below the old city).
// ROADS: four bytes per crossing (i, j), RGBA as the ground shader reads them (uRoads, 04_render.js): R the street
// south from it to (i, j + 1), G the street east to (i + 1, j), B the crossing itself. B is 255 for a crossing (on
// the grid, with land on at least one of its four corners), 128 for the middle of a superblock (no crossing: the
// streets into it stop at the superblock's ground) and 0 for none (out in the water). A street is there (255) if
// both its ends are, and there's land on at least one side of it. onRoad, nodeValid, nodeNeighbors, nearestNode and
// gridRoute all read these, and the ground draws the streets from the same bytes.
const NW = NX + 1, NH = NZ + 1;
const LAND = new Uint8Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) LAND[j * NX + i] = DMAP[j][i] === '~' ? 0 : 1;
const cellLand = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && LAND[j * NX + i] === 1;
const nodeRemoved = (i, j) => SUPERS.some(s => s.node[0] === i && s.node[1] === j);
const ROADS = new Uint8Array(NW * NH * 4);
for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
  const there = cellLand(i - 1, j - 1) || cellLand(i, j - 1) || cellLand(i - 1, j) || cellLand(i, j);
  ROADS[(j * NW + i) * 4 + 2] = !there ? 0 : nodeRemoved(i, j) ? 128 : 255;
  ROADS[(j * NW + i) * 4 + 3] = 255;
}
for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
  const k = (j * NW + i) * 4;
  if (!ROADS[k + 2]) continue;
  if (j < NZ && ROADS[k + NW * 4 + 2] && (cellLand(i - 1, j) || cellLand(i, j))) ROADS[k] = 255;
  if (i < NX && ROADS[k + 4 + 2] && (cellLand(i, j - 1) || cellLand(i, j))) ROADS[k + 1] = 255;
}
const roadByte = (i, j, c) => i >= 0 && i <= NX && j >= 0 && j <= NZ ? ROADS[(j * NW + i) * 4 + c] : 0;
const nodeValid = (i, j) => roadByte(i, j, 2) === 255;
// the street from crossing (i, j) to the next one in direction (di, dj), for the traffic: to a real crossing (from the
// middle of a superblock too, as before: its four streets lead out to the crossings round it)
const streetTo = (i, j, di, dj) => nodeValid(i + di, j + dj) && (di ? roadByte(di > 0 ? i : i - 1, j, 1) : roadByte(i, dj > 0 ? j : j - 1, 0)) !== 0;
// is the street along line n there at t along it? (ns: the north-south street at x = n·P, t its z; or the east-west
// one at z = n·P, t its x.) Along a stretch between two crossings that has street, less the ground of a superblock
// the stretch runs into; and within a half road of a crossing, which makes the streets' ends at the edges of the
// grid and by the water. (The ground shader's streetLine is the same test.)
function streetAt(n, t, ns) {
  const a = Math.floor(t / P), lt = Math.round(t / P);
  if (Math.abs(t - lt * P) < HR && (ns ? roadByte(n, lt, 2) : roadByte(lt, n, 2)) === 255) return true;
  if (!(ns ? roadByte(n, a, 0) : roadByte(a, n, 1))) return false;
  const b0 = ns ? roadByte(n, a, 2) : roadByte(a, n, 2), b1 = ns ? roadByte(n, a + 1, 2) : roadByte(a + 1, n, 2);
  return !(b0 === 128 && t - a * P < P - HR) && !(b1 === 128 && (a + 1) * P - t < P - HR);
}
// does the land go on south of the old city's shore, east of the bay? (V65: from column 18 down; before, no: the grid
// ended at the shore). Where it does, the old south quay stops at the bay's east quay; where not, it runs on to the
// east quay. QUAY_SX: where the old south quay ends; QUAY_SR: where its raised ground ends
const BAY_EAST = cellLand(V28_NX, OLD_NZ);
const QUAY_SX = BAY_EAST ? BAY_QX : QUAY_E, QUAY_SR = BAY_EAST ? BAY_X - HR : W + HR;
// in the bay: inside the grid's outline, in a water block and not on a street (the beach, the jetty, the quays and
// the open water below the old city, from V65; nowhere before)
function inBay(x, z) {
  const i = Math.floor(x / P), j = Math.floor(z / P);
  if (i < 0 || j < 0 || i >= NX || j >= NZ || LAND[j * NX + i]) return false;
  return !onRoad(x, z);
}
// on the grid's land: a block or a street, out to the edge streets' outer curbs, and not the bay
const landAt = (x, z) => x >= -HR && z >= -HR && x <= W + HR && z <= H + HR && !inBay(x, z);
// somewhere on land near (x, z) inside the grid: a point in the bay goes to the old city's shore or the land east of
// it, whichever is nearer (m metres in)
function toLand(x, z, m = 30) {
  if (!inBay(x, z)) return [x, z];
  return z - SEA_Z < BAY_X - x ? [x, SEA_Z - m] : [BAY_X + m, z];
}

// ---------- road graph ----------
const NODE_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function nodeNeighbors(i, j) {
  const out = [];
  for (const [di, dj] of NODE_DIRS) if (streetTo(i, j, di, dj)) out.push([i + di, j + dj]);
  return out;
}
// the nearest crossing to a point in the water (V65: the bay): the nearest one on land to where it would be
const NEAR_NODE = new Int32Array(NW * NH).fill(-1);
for (let k = 0; k < NW * NH; k++) {
  const i = k % NW, j = (k / NW) | 0;
  if (ROADS[k * 4 + 2]) continue;
  let bd = Infinity;
  for (let q = 0; q < NW * NH; q++) if (ROADS[q * 4 + 2] === 255) { const dd = d2(i, j, q % NW, (q / NW) | 0); if (dd < bd) { bd = dd; NEAR_NODE[k] = q; } }
}
function nearestNode(x, z) {
  const i = clamp(Math.round(x / P), 0, NX), j = clamp(Math.round(z / P), 0, NZ);
  if (nodeValid(i, j)) return [i, j];
  // the middle of a superblock: the nearest of the four crossings round it
  if (nodeRemoved(i, j)) {
    let best = null, bd = Infinity;
    for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
      const dd = d2(x, z, a * P, b * P); if (dd < bd) { bd = dd; best = [a, b]; }
    }
    return best;
  }
  const q = NEAR_NODE[j * NW + i];
  return [q % NW, (q / NW) | 0];
}
// Breadth-first route over the grid; returns list of [i,j] from a to b (inclusive).
function gridRoute(a, b) {
  if (!a || !b) return null;
  const key = (i, j) => i + j * NW;
  const prev = new Int32Array(NW * NH).fill(-2);
  const q = [key(a[0], a[1])];
  prev[q[0]] = -1;
  const target = key(b[0], b[1]);
  for (let qi = 0; qi < q.length; qi++) {
    const k = q[qi];
    if (k === target) break;
    const i = k % NW, j = (k / NW) | 0;
    for (const [di, dj] of NODE_DIRS) {
      if (!streetTo(i, j, di, dj)) continue;
      const nk = key(i + di, j + dj);
      if (prev[nk] !== -2) continue;
      prev[nk] = k; q.push(nk);
    }
  }
  if (prev[target] === -2) return null;
  const path = [];
  for (let k = target; k !== -1; k = prev[k]) path.push([k % NW, (k / NW) | 0]);
  return path.reverse();
}
// Is (x,z) on a drivable road surface? (within a half road of the line of a street that's there: streetAt)
function onRoad(x, z) {
  const lx = Math.round(x / P), lz = Math.round(z / P);
  return (Math.abs(x - lx * P) < HR && streetAt(lx, z, true)) || (Math.abs(z - lz * P) < HR && streetAt(lz, x, false));
}

// ---------- generated content ----------
const City = {
  bldg: [], houses: [], boxes: [], circles: [], lamps: [], trees: [], small: [],
  containers: [], tanks: [], chimneys: [], pools: [], cranes: [], details: [], cyls: [],
  ramps: [], parking: [], blocks: [], places: {}, tapes: [], races: [], beacons: [],
  // walkable floors above the ground (the house's upper storey and roof, its stairs): see floorAt
  slabs: [],
  // the neighbourhoods: chain-link and garden walls, empty lots, courts, gates, hedges, junk
  fences: [], lots: [], courts: [], gates: [], gardenWalls: [], richShrubs: [], junk: [], poles: [],
  // gas stations (02j_stations.js), the drive-thru (02o_drivethru.js)
  stations: [], driveThrus: [], markets: [],
  // driveways across the sidewalks (the gas stations', the drive-thru's): { x0, x1, z0, z1, side, bi, bj }, a short
  // ramp up from the gutter on the street side (side -1: the block's west edge, 1: its east edge)
  drives: [],
};
City.blockGround = new Array(NX * NZ).fill(0);

const PAL = {
  brick: ['#c9a27e', '#b5654a', '#d8c3a5', '#9c5b47', '#e3d5b8', '#a7746a', '#c4b39a', '#8f6e5a', '#d9b48f', '#b08d6e', '#c98f6b', '#7f8a96'],
  stucco: ['#f2efe6', '#f5e3c8', '#e8f0ef', '#f3d6cf', '#dde8f0', '#f0e6b8', '#e6dccf', '#d7ece3'],
  glass: ['#6f9ab3', '#4f7392', '#8099aa', '#45667e', '#91a8b4', '#6b8796', '#5a7486', '#7a8fa8', '#a39579'],
  house: ['#e9e2d0', '#d6e2e6', '#efd9c4', '#dfe8d4', '#f1e4b8', '#e3d3dd', '#cfd8dc', '#f4efe4', '#d9c7b0'],
  roof: ['#8c4a3a', '#5b5f66', '#6e4b3a', '#3f4a55', '#9a5a44', '#4d5a4a'],
  ware: ['#8b9298', '#7d8a7a', '#a39a8a', '#6f7f8c', '#9b8f7c', '#7a8590', '#a8a49a', '#6d7378'],
  box: ['#c2452d', '#2b5f8a', '#2e7d4f', '#d29a2b', '#6b4a8a', '#b23a48', '#3a7d8c', '#d06f2a', '#555e66', '#e0d6c2'],
};
const hex = s => parseInt(s.slice(1), 16);

function genCity() {
  const R = mulberry32(20261011);
  const rr = (a, b) => a + R() * (b - a);
  const ri = (a, b) => Math.floor(rr(a, b + 1));
  const rp = arr => arr[Math.floor(R() * arr.length)];

  const box = (x0, x1, z0, z1, h, kind = 'bldg') => City.boxes.push({ x0, x1, z0, z1, h, kind });
  const circle = (x, z, r, h, kind = 'solid', ref = null) => { const c = { x, z, r, h, kind, ref }; City.circles.push(c); return c; };
  const detail = (x0, x1, y0, y1, z0, z1, c) => City.details.push({ x0, x1, y0, y1, z0, z1, c: typeof c === 'string' ? hex(c) : c });
  const cyl = (x, z, r, y0, y1, c, seg = 10, r2 = r) => City.cyls.push({ x, z, r, r2, y0, y1, c: typeof c === 'string' ? hex(c) : c, seg });
  const tree = (x, z, s = 1, kind = 0, RR = R) => { const t = { x, z, s, kind, rot: RR() * TAU }; City.trees.push(t); circle(x, z, 0.45 * s, 6, 'tree', t); };

  // (the rooftop clutter's colours and aerials come from the shared stream R even when the building has a stream of
  // its own: V28's do, and must go on doing so. V65's blocks pass their own stream for those too: clutterR)
  function building(o, RR = R, clutterR = R) {
    const rr = (a, b) => a + RR() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1));
    const b = Object.assign({ mat: 'brick', store: false, color: hex(PAL.brick[Math.floor(RR() * PAL.brick.length)]), roof: 0x5d6168, seed: RR() }, o);
    if (typeof b.color === 'string') b.color = hex(b.color);
    if (typeof b.roof === 'string') b.roof = hex(b.roof);
    if (!b.tiers) b.tiers = [{ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y0: 0, y1: b.h }];
    City.bldg.push(b);
    box(b.x0, b.x1, b.z0, b.z1, b.h);
    b.box = City.boxes[City.boxes.length - 1];
    // rooftop clutter
    const top = b.tiers[b.tiers.length - 1];
    const tw = top.x1 - top.x0, td = top.z1 - top.z0;
    if (tw > 8 && td > 8 && b.mat !== 'ware') {
      const n = ri(1, 3);
      for (let k = 0; k < n; k++) {
        const sx = rr(1.5, 3.5), sz = rr(1.5, 3.5);
        const cx = rr(top.x0 + sx + 1, top.x1 - sx - 1), cz = rr(top.z0 + sz + 1, top.z1 - sz - 1);
        detail(cx - sx / 2, cx + sx / 2, top.y1, top.y1 + rr(1, 2.2), cz - sz / 2, cz + sz / 2, clutterR() < 0.5 ? '#9aa0a6' : '#7d848c');
      }
      if (b.h > 40 && clutterR() < 0.6) {
        const ax = (top.x0 + top.x1) / 2 + rr(-2, 2), az = (top.z0 + top.z1) / 2 + rr(-2, 2);
        detail(ax - 0.15, ax + 0.15, top.y1, top.y1 + rr(6, 14), az - 0.15, az + 0.15, '#c9ccd1');
      }
    }
    if (b.h > 55) City.beacons.push({ x: (top.x0 + top.x1) / 2, y: top.y1 + 1.2, z: (top.z0 + top.z1) / 2 });
    return b;
  }
  function house(o) {
    City.houses.push(o);
    box(o.x0, o.x1, o.z0, o.z1, o.wallH + o.roofH, 'house');
    o.box = City.boxes[City.boxes.length - 1];
  }
  function parking(x, z, h, d, kind = 'curb', tag = null) { City.parking.push({ x, z, h, d, kind, tag }); }
  function small(x, z, kind, rot = 0) {
    const s = { x, z, kind, rot, alive: true, t: 0 };
    City.small.push(s);
    s.col = circle(x, z, kind === 'bench' ? 0.8 : 0.35, 1, 'prop', s);
    return s;
  }

  // ----- the old city's blocks (its 14 columns and 12 rows, whatever the size of the map) -----
  for (let bj = 0; bj < OLD_NZ; bj++) for (let bi = 0; bi < OLD_NX; bi++) {
    const dch = DMAP[bj][bi];
    City.blockGround[bj * NX + bi] = DIST[dch].ground;
    const bx0 = bi * P + HR, bx1 = (bi + 1) * P - HR, bz0 = bj * P + HR, bz1 = (bj + 1) * P - HR;
    const x0 = bx0 + SW, x1 = bx1 - SW, z0 = bz0 + SW, z1 = bz1 - SW;
    // (the Central Green: one block for its four, at its first)
    const sup = superOf(bi, bj);
    if (sup) {
      if (bi === sup.i0 && bj === sup.j0) City.blocks.push({ bi, bj, x0: sup.x0, x1: sup.x1, z0: sup.z0, z1: sup.z1, d: sup.d, era: 'old', cells: sup.cells });
      continue;
    }
    City.blocks.push({ bi, bj, x0: bx0, x1: bx1, z0: bz0, z1: bz1, d: dch, era: 'old' });
    const key = bi + ',' + bj;
    const scratch = (fn) => {
      const saved = {};
      for (const k of Object.keys(City)) if (Array.isArray(City[k])) { saved[k] = City[k]; City[k] = []; }
      fn();
      for (const k of Object.keys(saved)) City[k] = saved[k];
    };
    const HOOD = { building, house, tree, parking, small, box, circle, detail, rnd: mulberry32(bi * 7919 + bj * 104729 + 17) };
    const old = (d) => oldStyleBlock(d, bi, bj, x0, x1, z0, z1, key, HOOD, R);
    if (dch === 'L') { scratch(() => old('O')); genLowBlock(bi, bj, x0, x1, z0, z1, key, HOOD); continue; }
    if (dch === 'N' && bj < 2) { scratch(() => old('N')); genRichBlock(bi, bj, x0, x1, z0, z1, key, HOOD); City.blockGround[bj * NX + bi] = 8; continue; }
    if (key === '3,5') { scratch(() => old('O')); policeHQLayout(); continue; }
    if (key === '6,11') { scratch(() => old('S')); casinoResortLayout(); continue; }
    // (the cinema, 02q_cinema.js: the downtown towers this block had are still drawn from the shared random stream,
    // so every block after it comes out the same, and set aside)
    if (typeof CINEMA_SITES !== 'undefined' && CINEMA_SITES[key]) { scratch(() => old(dch)); cinemaLayout(); continue; }
    // (the bowling alley, 02r_bowling.js: the same, the Old Quarter's storefronts drawn and set aside)
    if (typeof BOWL_SITES !== 'undefined' && BOWL_SITES[key]) { scratch(() => old(dch)); bowlingLayout(bi, bj, x0, x1, z0, z1); continue; }
    // (the hotel, 02s_hotel.js: the same, the beach block's apartments drawn and set aside)
    if (typeof HOTEL_SITES !== 'undefined' && HOTEL_SITES[key]) { scratch(() => old(dch)); hotelLayout(bi, bj, x0, x1, z0, z1); continue; }
    // (V84: the kart track, 10zz_karts.js: the Ironworks yard this block had drawn and set aside the same way)
    if (typeof KART_SITES !== 'undefined' && KART_SITES[key]) { scratch(() => old(dch)); Karting.site = { bi, bj, x0, x1, z0, z1 }; continue; }
    // (V85: the thrill park, 10zz_thrill.js, the same)
    if (typeof THRILL_SITES !== 'undefined' && THRILL_SITES[key]) { scratch(() => old(dch)); Thrill.site = { bi, bj, x0, x1, z0, z1 }; continue; }
    // (V92: the mini golf, 10zz_minigolf.js, the same)
    if (typeof MINIGOLF_SITES !== 'undefined' && MINIGOLF_SITES[key]) { scratch(() => old(dch)); MiniGolf.site = { bi, bj, x0, x1, z0, z1 }; { const R2 = mulberry32(9071); for (const gx of [19.2, 37.7]) for (const gz of [8, 27, 45]) tree(x0 + gx + R2() * 0.6, z0 + gz + R2() * 3, 1.0 + R2() * 0.35, 1, R2); for (const gz of [19.2, 37.7]) for (const gx of [8, 45]) tree(x0 + gx + R2() * 3, z0 + gz + R2() * 0.6, 0.9 + R2() * 0.3, 1, R2); } continue; }
    old(dch);
  }

  // ----- Central Green -----
  {
    const cx = PARK.cx, cz = PARK.cz;
    for (let k = 0; k < 70; k++) {
      const x = rr(PARK.x0 + 6, PARK.x1 - 6), z = rr(PARK.z0 + 6, PARK.z1 - 6);
      const rad = Math.hypot(x - cx, z - cz);
      if (Math.abs(x - cx) < 4 || Math.abs(z - cz) < 4) continue;          // cross paths
      if (Math.abs(rad - 58) < 4) continue;                                 // ring path
      if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 4) continue;         // pond
      if (Math.hypot(x - (cx - 25), z - (cz + 25)) < 9) continue;           // bandstand
      if (x < POND.x && Math.abs(z - (cz - 25)) < 8) continue; // ramp run-up & flight path
      tree(x, z, rr(0.9, 1.5));
    }
    // bandstand
    const bx = cx - 25, bz = cz + 25;
    cyl(bx, bz, 5.5, 0, 0.6, '#e9e4d8', 8);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; cyl(bx + Math.cos(a) * 4.8, bz + Math.sin(a) * 4.8, 0.18, 0.6, 3.6, '#f2efe6', 6); }
    cyl(bx, bz, 6, 3.6, 5.6, '#2f5d4f', 8, 0.2);
    circle(bx, bz, 5.6, 5, 'solid');
    for (let k = 0; k < 8; k++) small(cx + (k < 4 ? -1 : 1) * 3.2, cz + (k % 4 - 1.5) * 14 + (k % 4 < 2 ? -7 : 7), 'bench');
    for (const [lx, lz] of [[cx + 3, cz - 30], [cx - 3, cz + 30], [cx - 30, cz + 3], [cx + 30, cz - 3]]) { City.lamps.push({ x: lx, z: lz, h: 0 }); circle(lx, lz, 0.2, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
  }

  // ----- streetside furniture & curb parking -----
  // (RR: the stream it draws from: the shared one for the old city and V28, as ever; V65's blocks their own)
  const sideFurniture = (blk, RR = R) => {
    const { x0: bx0, x1: bx1, z0: bz0, z1: bz1 } = blk;
    const d = blk.d === 'L' ? 'O' : blk.d, pd = blk.d === 'N' && blk.bj < 2 ? 'R' : blk.d;
    const urban = d === 'O' || d === 'D' || d === 'S';
    const sides = [
      { ax: 1, az: 0, ox: bx0, oz: bz0 + 0.8, nx: 0, nz: -1, len: bx1 - bx0, lamp: Math.PI },
      { ax: 1, az: 0, ox: bx0, oz: bz1 - 0.8, nx: 0, nz: 1, len: bx1 - bx0, lamp: 0 },
      { ax: 0, az: 1, ox: bx0 + 0.8, oz: bz0, nx: -1, nz: 0, len: bz1 - bz0, lamp: -Math.PI / 2 },
      { ax: 0, az: 1, ox: bx1 - 0.8, oz: bz0, nx: 1, nz: 0, len: bz1 - bz0, lamp: Math.PI / 2 },
    ];
    for (const s of sides) {
      const at = t => [s.ox + s.ax * t, s.oz + s.az * t];
      const lampsAt = s.len > 100 ? [14, 52, 94, 132] : [14, 52];
      for (const t of lampsAt) {
        const [x, z] = at(t);
        const lamp = { x, z, h: s.lamp };
        City.lamps.push(lamp);
        lamp.col = circle(x, z, 0.22, 6, 'lamp', lamp);
      }
      if (s.len < 100) {
        if (urban || d === 'N' || d === 'G') {
          if (RR() < (d === 'S' ? 0.85 : 0.7)) { const [x, z] = at(33); tree(x - s.nx * 0.2, z - s.nz * 0.2, d === 'D' ? 0.7 : 0.85, d === 'S' ? 1 : 0, RR); }
        }
        if (RR() < 0.28) { const [x, z] = at(22); small(x, z, 'hydrant'); }
        if (RR() < 0.3) { const [x, z] = at(44); small(x, z, 'bin'); }
        if (urban && RR() < 0.18) { const [x, z] = at(27); small(x - s.nx * 2.2, z - s.nz * 2.2, 'bench', Math.atan2(s.nx, s.nz)); }
      }
      // curb parking: in the road lane next to this curb, facing the lane's travel direction
      if (d === 'G') continue;
      const prob = { O: 0.42, D: 0.38, S: 0.32, I: 0.25, K: 0.22, N: 0.14 }[d] || 0.2;
      const lanePos = 1.0; // metres from the curb into the road
      for (let t = 13; t <= s.len - 13; t += 7.2) {
        if (RR() > prob) continue;
        const [x, z] = at(t);
        const px = x + s.nx * (0.8 + lanePos), pz = z + s.nz * (0.8 + lanePos);
        // travel direction of the lane adjacent to this curb
        const h = s.nz === -1 ? Math.PI / 2 : s.nz === 1 ? -Math.PI / 2 : s.nx === -1 ? Math.PI : 0;
        parking(px, pz, h, pd, 'curb');
      }
    }
  };
  for (const blk of City.blocks) sideFurniture(blk);
  if (typeof bowlingTidy === 'function') bowlingTidy(); if (typeof hotelTidy === 'function') hotelTidy();

  // ----- outer edges: grass strips, promenade, quays -----
  for (let t = 20; t < W; t += 40) { City.lamps.push({ x: t, z: -HR - 0.8, h: 0 }); circle(t, -HR - 0.8, 0.22, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
  // (the west edge runs down to the old city's shore; the shore's lamps and palms keep their old run along it, as far
  // as the corner by the old east quay: the palms draw from the shared stream. Where the land goes on south of the
  // shore (V65, east of the bay) there are no shore lamps: the lamps draw nothing from the stream)
  for (let t = 20; t < SEA_Z; t += 40) { City.lamps.push({ x: -HR - 0.8, z: t, h: Math.PI / 2 }); circle(-HR - 0.8, t, 0.22, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
  for (let t = 20; t < V28_NX * P + 30; t += 30) {
    if (t > JX0 - 4 && t < JX1 + 4) continue;
    if (!(BAY_EAST && t > BAY_X - HR)) { City.lamps.push({ x: t, z: SEA_Z + HR + 0.8, h: Math.PI }); circle(t, SEA_Z + HR + 0.8, 0.22, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
    if (t < JX0 - 10) tree(t + 15, SEA_Z + HR + 1.2, 1.1, 1);
  }
  for (let t = 20; t < H; t += 40) { City.lamps.push({ x: W + HR + 0.8, z: t, h: -Math.PI / 2 }); circle(W + HR + 0.8, t, 0.22, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
  // pines on the grass strips (north & west)
  for (let k = 0; k < 90; k++) {
    let x, z;
    if (k % 2) { x = rr(-56, -16); z = rr(-56, SEA_Z - 20); } else { x = rr(-56, OLD_NX * P + 30); z = rr(-56, -16); }
    if (Math.abs(x + 35) < 6 && z > 4 * P && z < 7.5 * P) continue;
    if (Math.abs(z + 32) < 6 && x > 3 * P && x < 6 * P) continue;
    tree(x, z, rr(0.9, 1.5), 2);
  }
  // (and along the strip north of V28's columns, from their own stream)
  { const R2 = mulberry32(4242); for (let k = 0; k < 16; k++) tree(OLD_NX * P + 30 + R2() * (BAY_X - OLD_NX * P), -56 + R2() * 40, 0.9 + R2() * 0.6, 2, R2); }
  // beach palms
  for (let k = 0; k < 26; k++) {
    const x = rr(-50, JX0 - 12), z = rr(SEA_Z + 14, SEA_Z + 26);
    if ((x > 2 * P - 30 && x < 2 * P + 95) || (x > 8 * P - 95 && x < 8 * P + 30)) continue; // jump lanes
    tree(x, z, rr(1, 1.35), 1);
  }
  // cranes on the quays: along the east quay (it moves out with the grid's east edge), and along the old south quay
  for (let z = 8 * P + 10; z < H + 10; z += 70) City.cranes.push({ x: W + 25, z, dir: 0 });
  for (let x = 13 * P; x < QUAY_SX - 10; x += 70) City.cranes.push({ x, z: SEA_Z + 24, dir: 1 });
  for (const c of City.cranes) {
    const legs = c.dir === 0 ? [[-9, -5], [9, -5], [-9, 5], [9, 5]] : [[-5, -9], [5, -9], [-5, 9], [5, 9]];
    for (const [lx, lz] of legs) circle(c.x + lx, c.z + lz, 0.8, 30, 'solid');
  }
  // quay containers, along the east quay (as many as there always were: their colours come from the shared stream)
  for (let z = 8 * P + 40; z < SEA_Z; z += 70) {
    for (let s = 0; s < 2; s++) City.containers.push({ x: W + 24, z, y: s * 2.6, rot: 1, len: 12.2, color: hex(rp(PAL.box)) });
    box(W + 22.75, W + 25.25, z - 6.1, z + 6.1, 5.2, 'container');
  }
  // lighthouse at the end of the jetty
  {
    const lx = (JX0 + JX1) / 2, lz = JETTY_END - 9;
    cyl(lx, lz, 3.2, 0, 1.2, '#8e9399', 10);
    for (let k = 0; k < 5; k++) cyl(lx, lz, 2.6 - k * 0.12, 1.2 + k * 3.6, 1.2 + (k + 1) * 3.6, k % 2 ? '#c8322c' : '#f4f1ea', 12, 2.6 - (k + 1) * 0.12);
    cyl(lx, lz, 2.6, 19.2, 19.6, '#2b2f36', 12);
    cyl(lx, lz, 1.5, 19.6, 22.2, '#ffe6a8', 10);
    cyl(lx, lz, 1.9, 22.2, 23.6, '#2b2f36', 10, 0.3);
    circle(lx, lz, 3.3, 24, 'solid');
    City.places.lighthouse = { x: lx, y: 20.9, z: lz };
    City.places.boat = { x: JX1 + 7, z: JETTY_END - 26 };
    City.places.pier = { x: lx, z: JETTY_END - 26 };
  }
  // bollards along quay edges
  for (let z = -40; z < QUAY_S2; z += 12) cyl(QUAY_E - 1.2, z, 0.3, 0, 0.8, '#2a2d33', 6);
  for (let x = JX1 + 6; x < QUAY_SX; x += 12) cyl(x, QUAY_S - 1.2, 0.3, 0, 0.8, '#2a2d33', 6);
  // (V66: and along the bay's east quay and the south coast's)
  if (BAY_EAST) {
    for (let z = QUAY_S + 6; z < QUAY_S2 - 4; z += 12) cyl(BAY_QX + 1.2, z, 0.3, 0, 0.8, '#2a2d33', 6);
    for (let x = BAY_QX + 6; x < QUAY_E - 4; x += 12) if (Math.abs(x - CW.x) > CW.w / 2 + 1.5) cyl(x, QUAY_S2 - 1.2, 0.3, 0, 0.8, '#2a2d33', 6);
  }

  // ----- world boundary & water edges -----
  box(WALL_W - 4, WALL_W, -400, SEA_Z + 400, 50, 'wall');
  box(-400, W + 400, WALL_N - 4, WALL_N, 50, 'wall');
  box(QUAY_E, QUAY_E + 4, -400, QUAY_S2 + 0.5, 50, 'wall');
  // (the old south quay's edge: 02u_marina.js finds this wall by its west end, JX1)
  box(JX1, QUAY_SX + 4, QUAY_S, QUAY_S + 4, 50, 'wall');
  // (V66: the bay's east quay, and the south coast's quay out to the east quay: nobody falls in, no boat climbs out)
  if (BAY_EAST) { box(BAY_QX - 4, BAY_QX, QUAY_S, QUAY_S2 + 4, 50, 'wall'); box(BAY_QX - 4, QUAY_E + 4, QUAY_S2, QUAY_S2 + 4, 50, 'wall'); }
  box(JX0 - 4, JX0, BEACH_Z0, JETTY_END + 4, 50, 'wall');
  box(JX1, JX1 + 4, QUAY_S, JETTY_END + 4, 50, 'wall');
  box(JX0 - 4, JX1 + 4, JETTY_END, JETTY_END + 4, 50, 'wall');
  box(-400, JX0 - 4, WALL_BEACH, WALL_BEACH + 4, 50, 'wall');
  // boats may pass the line out to sea (on foot or on wheels it's the edge of the world)
  City.boxes[City.boxes.length - 1].sea = true;
  // ----- Beacon Pier, off the beach west of the jetty (02t_pier.js) -----
  if (typeof pierLayout === 'function') { pierLayout(); pierTidy(); }
  // ----- Lighthouse Marina, east of the jetty (02u_marina.js) -----
  if (typeof marinaLayout === 'function') { marinaLayout(); marinaTidy(); }

  // ----- stunt ramps -----
  const ramp = (x, z, h, id) => City.ramps.push({ x, z, h, len: 12, wid: 6, ht: 2.6, id });
  ramp(PARK.cx - 32, PARK.cz - 25, Math.PI / 2, 'park');
  ramp(2 * P, SEA_Z + 21, Math.PI / 2, 'beach-west');
  ramp(8 * P, SEA_Z + 21, -Math.PI / 2, 'beach-east');
  ramp(W + 25, 7.2 * P, Math.PI, 'quay');
  ramp(-35, 6 * P, Math.PI, 'west-strip');
  ramp(4.5 * P, -32, Math.PI / 2, 'north-strip');
  ramp(12.6 * P, SEA_Z + 25, -Math.PI / 2, 'south-quay');
  ramp((JX0 + JX1) / 2, SEA_Z + 34, 0, 'jetty');

  // ----- places -----
  City.places.safehouse = { x: 5 * P + 33, z: 7 * P + HR + 2.2, h: Math.PI / 2 };
  City.places.hospital = { x: 12 * P + HR + 2.2, z: 4 * P + 40, h: Math.PI };
  City.places.police = { x: 3 * P + 40, z: 5 * P + HR + 2.2, h: Math.PI / 2 };
  City.places.taxi = { x: 9 * P + 40, z: 8 * P + HR + 2.5, h: Math.PI };
  City.places.courier = { x: 7 * P + 40, z: 3 * P + HR + 2.2, h: Math.PI };
  City.places.ivo = { x: 10 * P + 40, z: 2 * P + HR + 2.2, h: Math.PI };
  City.places.juno = { x: 6 * P + 40, z: 10 * P + HR + 2.2, h: Math.PI };
  City.places.jewel = { x: 9 * P + HR + 2.2, z: 3 * P + 40, h: -Math.PI / 2 };
  // places in the heist story (all on sidewalks; `face` is the heading that looks at the street)
  City.places.tireshop = { x: 2 * P + 40, z: 6 * P + HR + 2.2, h: Math.PI, face: Math.PI };
  City.places.gunshop = { x: 4 * P + 40, z: 8 * P + HR + 2.2, h: Math.PI, face: Math.PI };
  City.places.bank = { x: 8 * P + 40, z: 5 * P + HR + 2.2, h: Math.PI, face: Math.PI };
  City.places.bankBay = { x: 8 * P + HR + 2.2, z: 5 * P + 52, h: -Math.PI / 2, face: -Math.PI / 2 };
  City.places.lockup = { x: 12 * P + 40, z: 8 * P + HR + 2.2, h: Math.PI, face: Math.PI };
  City.places.depot = { x: 13 * P + 40, z: 10 * P + HR + 2.2, h: Math.PI, face: Math.PI };

  // ----- collectible cassettes -----
  const T = [
    [(JX0 + JX1) / 2, JETTY_END - 18], [PARK.cx - 25, PARK.cz + 25 - 8], [-45, SEA_Z + 24], [W + 32, H + 30],
    [-48, -48], [W + 32, 2 * P], [8 * P + 12.5, 5 * P + 12.5], [13 * P + 9.2, 9.2],
    [2 * P + 9.2, 9 * P + 9.2], [PARK.cx + 40, PARK.cz + 40], [6 * P + 70.8, 11 * P + 70.8], [11 * P + 9.2, 6 * P + 9.2],
  ];
  T.forEach((t, i) => City.tapes.push({ id: i, x: t[0], z: t[1] }));

  // ----- sprint races (checkpoints on intersections) -----
  City.races.push({ id: 'harbor', name: 'Harbor Sprint', nodes: [[12, 6], [13, 6], [13, 9], [11, 9], [11, 12], [7, 12], [7, 10], [4, 10], [3, 12]] });
  City.races.push({ id: 'northridge', name: 'Northridge Loop', nodes: [[2, 3], [2, 0], [6, 0], [6, 2], [10, 2], [10, 0], [14, 0], [14, 3], [9, 3]] });
  City.races.push({ id: 'downtown', name: 'Downtown Dash', nodes: [[6, 3], [11, 3], [11, 6], [8, 6], [8, 4], [6, 4], [6, 8], [10, 8], [10, 7]] });

  // ----- V28's four columns to the east, next, so nothing above draws differently (east: true, for the old tests) -----
  for (let bj = 0; bj < OLD_NZ; bj++) for (let bi = OLD_NX; bi < V28_NX; bi++) {
    const dch = DMAP[bj][bi], key = bi + ',' + bj;
    City.blockGround[bj * NX + bi] = DIST[dch].ground;
    const sup = superOf(bi, bj);
    if (sup) {
      City.blockGround[bj * NX + bi] = 6;
      if (bi === sup.i0 && bj === sup.j0) { City.blocks.push({ bi, bj, x0: sup.x0, x1: sup.x1, z0: sup.z0, z1: sup.z1, d: sup.d, stadium: true, east: true, era: 28, cells: sup.cells }); stadiumLayout(); }
      continue;
    }
    const bx0 = bi * P + HR, bx1 = (bi + 1) * P - HR, bz0 = bj * P + HR, bz1 = (bj + 1) * P - HR;
    const x0 = bx0 + SW, x1 = bx1 - SW, z0 = bz0 + SW, z1 = bz1 - SW;
    const blk = { bi, bj, x0: bx0, x1: bx1, z0: bz0, z1: bz1, d: dch, east: true, era: 28 };
    City.blocks.push(blk);
    const HOOD = { building, house, tree, parking, small, box, circle, detail, rnd: mulberry32(bi * 7919 + bj * 104729 + 17) };
    if (dch === 'N') { genRichBlock(bi, bj, x0, x1, z0, z1, key, HOOD); City.blockGround[bj * NX + bi] = 8; }
    else if (dch === 'D') genEastgateBlock(bi, bj, x0, x1, z0, z1, key, HOOD);
    else if (dch === 'S' && MARKET_SITES[key]) {
      // (the supermarket, 02p_market.js: Harbor Point's own layout still runs, so the shared random stream moves on
      // exactly as it did, and what it put down is taken up again)
      const keep = {}; for (const k in City) if (Array.isArray(City[k])) keep[k] = City[k].length;
      genHarborBlock(bi, bj, x0, x1, z0, z1, key, HOOD);
      for (const k in keep) City[k].length = keep[k];
      marketLayout(bi, bj, x0, x1, z0, z1, key);
    }
    else if (dch === 'S') genHarborBlock(bi, bj, x0, x1, z0, z1, key, HOOD);
    else if (dch === 'K' && STATION_SITES[key]) eastStation(bi, bj, x0, x1, z0, z1, key, HOOD);
    else if (dch === 'K') genDockBlock(bi, bj, x0, x1, z0, z1, key, HOOD);
    sideFurniture(blk);
  }

  // ----- V65's land, last of all: the columns from 18 on, and the rows below the old city east of the bay. Each block
  // draws from a stream of its own (its buildings' rooftop clutter, its curbs' trees and parking too), so what's here
  // changes nothing above, and none of it changes when a block is added or redone -----
  for (let bj = 0; bj < NZ; bj++) for (let bi = 0; bi < NX; bi++) {
    if (eraAt(bi * P, bj * P) !== 65 || !cellLand(bi, bj)) continue;
    const dch = DMAP[bj][bi], key = bi + ',' + bj;
    City.blockGround[bj * NX + bi] = DIST[dch].ground;
    const sup = superOf(bi, bj);
    if (sup) {
      if (bi === sup.i0 && bj === sup.j0) City.blocks.push({ bi, bj, x0: sup.x0, x1: sup.x1, z0: sup.z0, z1: sup.z1, d: sup.d, era: 65, cells: sup.cells });
      continue;
    }
    const bx0 = bi * P + HR, bx1 = (bi + 1) * P - HR, bz0 = bj * P + HR, bz1 = (bj + 1) * P - HR;
    const x0 = bx0 + SW, x1 = bx1 - SW, z0 = bz0 + SW, z1 = bz1 - SW;
    const blk = { bi, bj, x0: bx0, x1: bx1, z0: bz0, z1: bz1, d: dch, era: 65 };
    City.blocks.push(blk);
    const rnd = mulberry32(bi * 7919 + bj * 104729 + 17);
    const HOOD = { building: (o, RR = rnd) => building(o, RR, RR), house, tree, parking, small, box, circle, detail, rnd };
    v65Block(dch, bi, bj, x0, x1, z0, z1, key, HOOD);
    sideFurniture(blk, rnd);
  }
  // ----- Mirador Park (V66): lawns and paths round a fountain plaza, trees, benches; from a stream of its own -----
  {
    const M = SUPERS.find(s => s.id === 'mirador');
    if (M && cellLand(M.i0, M.j0)) {
      const R3 = mulberry32(6606), r3 = (a, b) => a + R3() * (b - a), cx = M.cx, cz = M.cz;
      for (let k = 0; k < 64; k++) {
        const x = r3(M.x0 + 6, M.x1 - 6), z = r3(M.z0 + 6, M.z1 - 6), rad = Math.hypot(x - cx, z - cz);
        if (Math.abs(x - cx) < 4 || Math.abs(z - cz) < 4) continue;          // the paths across
        if (Math.abs(rad - 48) < 4 || rad < 22) continue;                    // the ring path, the plaza
        if (x > cx - 65 && x < cx - 28 && z > cz + 45 && z < cz + 67) continue;  // (V187: the tennis court, 10zzu_tennis.js)
        tree(x, z, r3(0.9, 1.5), 0, R3);
      }
      // the fountain: a stone basin and its water, a column, a bowl on top
      cyl(cx, cz, 7.5, 0, 0.7, '#d8d2c4', 24); cyl(cx, cz, 6.9, 0.05, 0.56, '#3f7f96', 24);
      cyl(cx, cz, 0.9, 0, 2.6, '#d8d2c4', 10); cyl(cx, cz, 2.4, 2.4, 2.75, '#d8d2c4', 16);
      circle(cx, cz, 7.5, 0.8, 'solid');
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + TAU / 16; small(cx + Math.cos(a) * 13, cz + Math.sin(a) * 13, 'bench'); }
    }
  }
  // ----- the Coral Shores promenade (V66): along the south coast's quay below Coral Shores, palms in a line, benches
  // facing the sea between them, lamps; from a stream of its own -----
  if (BAY_EAST) {
    const R4 = mulberry32(6608), xa = 21 * P + 10, xb = 33 * P - 10, zp = H + HR + SW + 13;
    for (let x = xa; x < xb; x += 18) {
      tree(x, zp + 4, 1.05 + R4() * 0.3, 1, R4);
      if (x + 9 < xb) small(x + 9, zp + 7, 'bench', Math.PI);
      if (((x - xa) / 18) % 2 === 0) { City.lamps.push({ x: x + 4.5, z: zp - 3, h: Math.PI }); circle(x + 4.5, zp - 3, 0.22, 6, 'lamp', City.lamps[City.lamps.length - 1]); }
    }
  }
}
// a V65 block, by its district's letter: for now what the city's own generators make of it (the districts' own
// looks come in later phases: docs/v65-plan.md §4). H: the block's helpers, H.rnd its stream
function v65Block(dch, bi, bj, x0, x1, z0, z1, key, H) {
  if (STATION_SITES[key]) eastStation(bi, bj, x0, x1, z0, z1, key, H);
  else if (dch === 'N' && bj < 2) { genRichBlock(bi, bj, x0, x1, z0, z1, key, H); City.blockGround[bj * NX + bi] = 8; }
  else if (dch === 'D') genEastgateBlock(bi, bj, x0, x1, z0, z1, key, H);
  else if (dch === 'L') genLowBlock(bi, bj, x0, x1, z0, z1, key, H);
  else if (dch === 'S') genHarborBlock(bi, bj, x0, x1, z0, z1, key, H);
  else if (dch === 'K') genDockBlock(bi, bj, x0, x1, z0, z1, key, H);
  else oldStyleBlock(dch, bi, bj, x0, x1, z0, z1, key, H, H.rnd);
}

// ---------- a block as the old city lays them out, by district: the Northridge houses ('N'), the Old Quarter's lots,
// plazas and storefront terraces ('O'), Downtown's towers ('D'), the Ironworks' warehouses and yards ('I'), Sandline's
// apartments ('S'), the docks' sheds and containers ('K'). H: the layout's helpers (building, house, tree, parking,
// small, box, circle, detail; genCity's HOOD); RR: the random stream it draws from. The old city's blocks pass the
// shared stream R, in the same order as ever, so they come out exactly as they always have; a new block can pass
// its own (H.rnd). (Careful: H.building still draws its rooftop clutter from the shared stream either way.)
function oldStyleBlock(dch, bi, bj, x0, x1, z0, z1, key, H, RR) {
  const rr = (a, b) => a + RR() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1)), rp = arr => arr[Math.floor(RR() * arr.length)];
  if (dch === 'N') {
    const lw = (x1 - x0) / 3;
    for (const side of [0, 1]) for (let k = 0; k < 3; k++) {
      const lx0 = x0 + k * lw, lx1 = lx0 + lw;
      if (RR() < 0.07) { H.tree(lx0 + lw / 2, side === 0 ? z0 + 8 : z1 - 8, rr(0.9, 1.3), 0, RR); continue; }
      const hw = rr(9.5, 12.5), hd = rr(8, 10);
      const cx = (lx0 + lx1) / 2 + rr(-1.2, 1.2);
      const sb = rr(5.5, 7.5);
      const hz0 = side === 0 ? z0 + sb : z1 - sb - hd;
      const floors = RR() < 0.45 ? 2 : 1;
      const hs = { x0: cx - hw / 2, x1: cx + hw / 2, z0: hz0, z1: hz0 + hd, wallH: floors === 2 ? 6.2 : 3.3, roofH: rr(2, 2.8), color: hex(rp(PAL.house)), roof: hex(rp(PAL.roof)), front: side === 0 ? -1 : 1, lot: [lx0, lx1] };
      H.house(hs);
      const gl = hs.x0 - lx0, gr = lx1 - hs.x1;
      if (RR() < 0.6 && Math.max(gl, gr) > 3.0) {
        const px = gr > gl ? hs.x1 + gr / 2 : lx0 + gl / 2;
        H.parking(px, side === 0 ? z0 + 3.0 : z1 - 3.0, side === 0 ? Math.PI : 0, 'N', 'drive');
      }
      if (RR() < 0.22) {
        const pz = side === 0 ? hs.z1 + 2.5 : hs.z0 - 6.5;
        City.pools.push({ x0: cx - 3.5, x1: cx + 3.5, z0: pz, z1: pz + 4 });
      }
    }
    const nt = ri(2, 5);
    for (let k = 0; k < nt; k++) H.tree(rr(x0 + 4, x1 - 4), rr(z0 + 25, z1 - 25), rr(0.9, 1.4), 0, RR);
  }
  else if (dch === 'O') {
    let variant = RR();
    if (key === '9,8') variant = 0.05;             // taxi depot: open lot
    if (key === '12,4' || key === '3,5') variant = 0.2; // hospital / police: plaza
    if (key === '5,7' || key === '7,3') variant = 0.9;  // safehouse / courier: terrace
    if (variant < 0.13) {
      // parking lot with a small building along the north edge
      const bw = rr(18, 26);
      H.building({ x0: x0, x1: x0 + bw, z0: z0, z1: z0 + 14, h: 4.5 + ri(1, 2) * 3.4, store: true }, RR);
      // (or a gas station's forecourt: 02j_stations.js, which draws nothing from the random stream)
      const gas = STATION_SITES[key] ? stationLayout(key, bi, bj, x0, x1, z0, z1) : null;
      // (or the drive-thru, 02o_drivethru.js: its own parking and lights)
      const drv = !gas && DRIVE_SITES[key] ? driveThruLayout(key, bi, bj, x0, x1, z0, z1) : null;
      if (!gas && !drv) for (let r = 0; r < 2; r++) {
        const rz = r === 0 ? z0 + 25 : z1 - 5;
        for (let px = x0 + 3; px < x1 - 2; px += 3.4) H.parking(px, rz, r === 0 ? 0 : Math.PI, 'O', 'lot', key === '9,8' ? 'taxi' : null);
      }
      if (!drv) {
        const lotLamp = gas ? { x: x0 + 1.5, z: z1 - 1.5, h: Math.PI * 0.75 } : { x: x0 + 29, z: z0 + 36, h: 0 };
        City.lamps.push(lotLamp);
        H.circle(lotLamp.x, lotLamp.z, 0.22, 6, 'lamp', lotLamp);
      }
    } else if (variant < 0.26) {
      // plaza block with one civic building
      let o = { x0: x0 + 10, x1: x1 - 10, z0: z0 + 9, z1: z1 - 11, h: rr(20, 34), mat: 'brick', store: false, color: rp(PAL.stucco) };
      if (key === '12,4') o = Object.assign(o, { h: 30, color: '#eef3f1', mat: 'glass', name: 'Hospital' });
      if (key === '3,5') o = Object.assign(o, { h: 24, color: '#9fb0c8', mat: 'brick', name: 'Police HQ' });
      H.building(o, RR);
      for (let k = 0; k < 4; k++) H.tree(rr(x0 + 3, x1 - 3), rr(z1 - 8, z1 - 3), rr(0.8, 1.1), 0, RR);
      H.small(x0 + 6, z1 - 6, 'bench'); H.small(x1 - 6, z1 - 6, 'bench');
    } else {
      const d = rr(14, 18);
      const strip = (ax0, ax1, az0, az1, axis) => {
        const len = axis === 'x' ? ax1 - ax0 : az1 - az0;
        let pos = 0;
        while (pos < len - 0.5) {
          let w = rr(11, 20); if (len - pos - w < 9) w = len - pos;
          const h = 4.5 + ri(2, 7) * 3.4;
          if (axis === 'x') H.building({ x0: ax0 + pos, x1: ax0 + pos + w, z0: az0, z1: az1, h, store: true }, RR);
          else H.building({ x0: ax0, x1: ax1, z0: az0 + pos, z1: az0 + pos + w, h, store: true }, RR);
          pos += w;
        }
      };
      strip(x0, x1, z0, z0 + d, 'x');
      strip(x0, x1, z1 - d, z1, 'x');
      strip(x0, x0 + d, z0 + d, z1 - d, 'z');
      strip(x1 - d, x1, z0 + d, z1 - d, 'z');
    }
  }
  else if (dch === 'D') {
    if (bi === 8 && bj === 5) {
      // Cobalt Tower: the landmark
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, s = 19;
      const tiers = [
        { x0: cx - s, x1: cx + s, z0: cz - s, z1: cz + s, y0: 0, y1: 120 },
        { x0: cx - s + 4, x1: cx + s - 4, z0: cz - s + 4, z1: cz + s - 4, y0: 120, y1: 180 },
        { x0: cx - s + 8, x1: cx + s - 8, z0: cz - s + 8, z1: cz + s - 8, y0: 180, y1: 222 },
      ];
      H.building({ x0: cx - s, x1: cx + s, z0: cz - s, z1: cz + s, h: 222, mat: 'glass', color: '#5c86d6', tiers, store: true, name: 'Cobalt Tower' }, RR);
      H.detail(cx - 0.6, cx + 0.6, 222, 268, cz - 0.6, cz + 0.6, '#d7dbe0');
      City.beacons.push({ x: cx, y: 268, z: cz });
      City.places.tower = { x: cx, z: cz };
      for (const [tx, tz] of [[x0 + 4, z0 + 4], [x1 - 4, z0 + 4], [x0 + 4, z1 - 4], [x1 - 4, z1 - 4]]) H.tree(tx, tz, 0.8, 0, RR);
    } else {
      const v = RR();
      const tower = (tx0, tx1, tz0, tz1, h) => {
        const tiers = [{ x0: tx0, x1: tx1, z0: tz0, z1: tz1, y0: 0, y1: h }];
        if (h > 85 && Math.min(tx1 - tx0, tz1 - tz0) > 22) {
          tiers[0].y1 = Math.round(h * 0.62);
          tiers.push({ x0: tx0 + 2.5, x1: tx1 - 2.5, z0: tz0 + 2.5, z1: tz1 - 2.5, y0: tiers[0].y1, y1: Math.round(h * 0.86) });
          tiers.push({ x0: tx0 + 5, x1: tx1 - 5, z0: tz0 + 5, z1: tz1 - 5, y0: tiers[1].y1, y1: h });
        }
        H.building({ x0: tx0, x1: tx1, z0: tz0, z1: tz1, h, mat: 'glass', color: rp(PAL.glass), tiers, store: true, roof: '#4a4f57' }, RR);
      };
      if (v < 0.42) {
        const s = rr(28, 36), cx = (x0 + x1) / 2 + rr(-3, 3), cz = (z0 + z1) / 2 + rr(-3, 3);
        tower(cx - s / 2, cx + s / 2, cz - s / 2, cz + s / 2, rr(70, 150));
        for (let k = 0; k < 3; k++) H.tree(rr(x0 + 2, x1 - 2), RR() < 0.5 ? z0 + 3 : z1 - 3, 0.75, 0, RR);
      } else if (v < 0.72) {
        const gap = 8;
        if (RR() < 0.5) {
          const mid = (x0 + x1) / 2;
          tower(x0 + 2, mid - gap / 2, z0 + rr(3, 9), z1 - rr(3, 9), rr(55, 125));
          tower(mid + gap / 2, x1 - 2, z0 + rr(3, 9), z1 - rr(3, 9), rr(45, 110));
        } else {
          const mid = (z0 + z1) / 2;
          tower(x0 + rr(3, 9), x1 - rr(3, 9), z0 + 2, mid - gap / 2, rr(55, 125));
          tower(x0 + rr(3, 9), x1 - rr(3, 9), mid + gap / 2, z1 - 2, rr(45, 110));
        }
      } else {
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, g = 3.5;
        tower(x0 + 1, mx - g, z0 + 1, mz - g, rr(35, 90));
        tower(mx + g, x1 - 1, z0 + 1, mz - g, rr(35, 90));
        tower(x0 + 1, mx - g, mz + g, z1 - 1, rr(35, 90));
        tower(mx + g, x1 - 1, mz + g, z1 - 1, rr(35, 90));
      }
    }
  }
  else if (dch === 'I') {
    const garage = key === '1,6';
    const north = garage ? true : RR() < 0.5;
    const wd = garage ? 22 : rr(22, 30);
    const bz = north ? z0 + 1 : z1 - 1 - wd;
    if (garage) {
      H.building({ x0: x0 + 6, x1: x1 - 6, z0: bz, z1: bz + wd, h: 10, mat: 'ware', color: '#3b4f7a', name: 'Marlow Motors' }, RR);
      H.detail(x0 + 14, x1 - 14, 7.2, 9.4, bz + wd, bz + wd + 0.3, '#ffb547');
      City.places.garage = { x: (x0 + x1) / 2, z: bz + wd + 9, h: Math.PI };
    } else {
      H.building({ x0: x0 + 1, x1: x1 - 1, z0: bz, z1: bz + wd, h: rr(9, 13.5), mat: 'ware', color: rp(PAL.ware) }, RR);
      if (RR() < 0.4) {
        const cx = rr(x0 + 6, x1 - 6), cz = north ? bz + 3 : bz + wd - 3, ch = rr(24, 34);
        City.chimneys.push({ x: cx, z: cz, r: 1.4, h: ch });
        H.circle(cx, cz, 1.6, ch, 'solid');
      }
    }
    // yard
    const yz0 = north ? bz + wd + 4 : z0 + 2, yz1 = north ? z1 - 2 : bz - 4;
    const yv = garage ? -1 : RR();
    if (yv < 0) { /* keep Dee's yard clear so cars can roll in */ }
    else if (yv < 0.4 && yz1 - yz0 > 9) {
      // container stacks in a row
      let cx = x0 + 3;
      const cz = (yz0 + yz1) / 2;
      while (cx < x1 - 9) {
        const stack = ri(1, 3);
        for (let s = 0; s < stack; s++) City.containers.push({ x: cx + 3.05, z: cz, y: s * 2.6, rot: 0, len: 6.06, color: hex(rp(PAL.box)) });
        H.box(cx, cx + 6.1, cz - 1.25, cz + 1.25, stack * 2.6, 'container');
        cx += rr(9, 14);
      }
    } else if (yv < 0.65 && yz1 - yz0 > 12) {
      const n = ri(1, 3);
      for (let k = 0; k < n; k++) {
        const tx = x0 + 9 + k * 14, tz = (yz0 + yz1) / 2;
        City.tanks.push({ x: tx, z: tz, r: 5, h: rr(7, 10) });
        H.circle(tx, tz, 5.1, 10, 'solid');
      }
    } else {
      for (let px = x0 + 4; px < x1 - 3; px += 5) if (RR() < 0.6) H.parking(px, (yz0 + yz1) / 2, north ? Math.PI : 0, 'I', 'lot');
    }
  }
  else if (dch === 'S') {
    const v = RR();
    if (v < 0.55) {
      const w = rr(28, 42), dd = rr(16, 22), cx = (x0 + x1) / 2 + rr(-4, 4), cz = (z0 + z1) / 2 + rr(-6, 6);
      H.building({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - dd / 2, z1: cz + dd / 2, h: rr(16, 48), mat: 'brick', color: rp(PAL.stucco), store: true }, RR);
      const pz = cz + dd / 2 + 3;
      if (pz + 6 < z1 - 2) City.pools.push({ x0: cx - 8, x1: cx + 8, z0: pz, z1: pz + 6 });
    } else {
      H.building({ x0: x0 + 2, x1: x0 + rr(22, 27), z0: z0 + rr(2, 8), z1: z1 - rr(14, 20), h: rr(12, 30), mat: 'brick', color: rp(PAL.stucco), store: true }, RR);
      H.building({ x0: x1 - rr(22, 27), x1: x1 - 2, z0: z0 + rr(14, 20), z1: z1 - rr(2, 8), h: rr(12, 30), mat: 'brick', color: rp(PAL.stucco), store: true }, RR);
    }
    const np = ri(3, 6);
    for (let k = 0; k < np; k++) {
      const px = rr(x0 + 2, x1 - 2), pz = rr(z0 + 2, z1 - 2);
      let clear = true;
      for (const b of City.bldg.slice(-2)) if (px > b.x0 - 2 && px < b.x1 + 2 && pz > b.z0 - 2 && pz < b.z1 + 2) clear = false;
      for (const pl of City.pools) if (px > pl.x0 - 1.5 && px < pl.x1 + 1.5 && pz > pl.z0 - 1.5 && pz < pl.z1 + 1.5) clear = false;
      if (clear) H.tree(px, pz, rr(0.9, 1.2), 1, RR);
    }
  }
  else if (dch === 'K') {
    const sd = rr(17, 22);
    H.building({ x0: x0 + 1, x1: x1 - 1, z0: z0 + 1, z1: z0 + 1 + sd, h: rr(8, 11), mat: 'ware', color: rp(PAL.ware) }, RR);
    let cx = x0 + 2;
    const rows = [z0 + sd + 8, z1 - 6];
    for (const cz of rows) {
      cx = x0 + 2 + rr(0, 3);
      while (cx < x1 - 13) {
        const len = RR() < 0.5 ? 12.2 : 6.06;
        const stack = ri(1, 3);
        for (let s = 0; s < stack; s++) City.containers.push({ x: cx + len / 2, z: cz, y: s * 2.6, rot: 0, len, color: hex(rp(PAL.box)) });
        H.box(cx, cx + len, cz - 1.25, cz + 1.25, stack * 2.6, 'container');
        cx += len + rr(4, 8);
      }
    }
  }
}

// ---------- Los Angeles dressing ----------
// Runs after genCity with its own random stream, so the base layout (and every mission place) is unchanged:
// rows of tall fan palms along the avenues, front-yard trees and hedges, wheelie bins on the curb,
// parking meters downtown.
const PALM_AVE_Z = [1, 4, 7, 10], PALM_AVE_X = [2, 6, 10, 13, 16];
function decorateCity() {
  estateLayout();
  baseLayout();
  const R = mulberry32(90210);
  const rr = (a, b) => a + R() * (b - a);
  City.shrubs = [...City.richShrubs]; City.bougs = [];
  const circle = (x, z, r, h, kind, ref) => { const c = { x, z, r, h, kind, ref }; City.circles.push(c); return c; };
  const tree = (x, z, s, kind) => { const t = { x, z, s, kind, rot: R() * TAU }; City.trees.push(t); circle(x, z, 0.45 * s, 6, 'tree', t); return t; };
  const small = (x, z, kind, rot = 0) => { const s = { x, z, kind, rot, alive: true, t: 0 }; City.small.push(s); s.col = circle(x, z, kind === 'cart' ? 0.4 : 0.18, 1, 'prop', s); return s; };
  const clear = (x, z, r) => {
    for (const c of City.circles) if (d2(c.x, c.z, x, z) < (c.r + r) * (c.r + r)) return false;
    for (const b of City.boxes) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) return false;
    return true;
  };
  // (a pass per part of the city, in the order they were laid out: the old city first, as it always was, then V28's
  // columns, then V65's land. The random stream reaches each one's palms, yards and bougainvillea in the same order
  // whatever comes after it)
  const eraOf = o => eraAt((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2);
  const dress = era => {
  for (const blk of City.blocks) {
    if (blk.era !== era) continue;
    const { x0: bx0, x1: bx1, z0: bz0, z1: bz1, d } = blk;
    if (d === 'G') continue;
    const sides = [
      { ax: 1, az: 0, ox: bx0, oz: bz0, nx: 0, nz: -1, len: bx1 - bx0, ave: PALM_AVE_Z.includes(Math.round(bz0 / P)) },
      { ax: 1, az: 0, ox: bx0, oz: bz1, nx: 0, nz: 1, len: bx1 - bx0, ave: PALM_AVE_Z.includes(Math.round(bz1 / P)) },
      { ax: 0, az: 1, ox: bx0, oz: bz0, nx: -1, nz: 0, len: bz1 - bz0, ave: PALM_AVE_X.includes(Math.round(bx0 / P)) },
      { ax: 0, az: 1, ox: bx1, oz: bz0, nx: 1, nz: 0, len: bz1 - bz0, ave: PALM_AVE_X.includes(Math.round(bx1 / P)) },
    ];
    for (const sd of sides) {
      // a point `t` along this side, `inset` metres in from the curb
      const at = (t, inset) => [sd.ox + sd.ax * t - sd.nx * inset, sd.oz + sd.az * t - sd.nz * inset];
      if (sd.len > 100) continue;
      // palm avenues: tall fan palms close to the curb
      if (sd.ave && d !== 'I' && d !== 'K') {
        for (const t of [5.5, 38.5, sd.len - 5.5]) { const [x, z] = at(t, 0.9); if (clear(x, z, 0.6)) tree(x, z, rr(0.95, 1.15), 3); }
      }
      // parking meters along busy streets
      if (d === 'O' || d === 'D') {
        for (const t of [8, 18, 30, 39, 48, 58]) { if (R() < 0.35) continue; const [x, z] = at(t, 0.5); if (clear(x, z, 0.3)) small(x, z, 'meter', Math.atan2(sd.nx, sd.nz)); }
      }
    }
  }
  // front yards
  for (const h of City.houses) {
    if (eraOf(h) !== era) continue;
    const front = h.front || 1;
    const zf = front > 0 ? h.z1 : h.z0;
    const blk = City.blocks.find(b => (h.x0 + h.x1) / 2 > b.x0 && (h.x0 + h.x1) / 2 < b.x1 && (h.z0 + h.z1) / 2 > b.z0 && (h.z0 + h.z1) / 2 < b.z1);
    if (!blk) continue;
    const zc = front > 0 ? blk.z1 : blk.z0;
    const yard = Math.abs(zc - zf);
    const r = R();
    // a tree or a palm in the front yard
    if (yard > 4.5 && r < 0.75) {
      const x = R() < 0.5 ? h.x0 + rr(0.8, 2.2) : h.x1 - rr(0.8, 2.2);
      const z = zf + front * rr(2.0, Math.max(2.1, yard - 2.2));
      if (clear(x, z, 1.2)) tree(x, z, rr(0.85, 1.2), r < 0.35 ? 1 : r < 0.45 ? 3 : 0);
    }
    // cypress pair by the door on some houses
    if (R() < 0.12) {
      const x = (h.x0 + h.x1) / 2 + rr(-2, 2), z = zf + front * 0.9;
      for (const dx of [-1.6, 1.6]) if (clear(x + dx, z, 0.5)) tree(x + dx, z, rr(0.7, 0.9), 4);
    }
    // hedges along the front of the house and the side lot lines
    const nh = 2 + Math.floor(R() * 3);
    for (let k = 0; k < nh; k++) City.shrubs.push({ x: lerp(h.x0 + 0.8, h.x1 - 0.8, (k + 0.5) / nh) + rr(-0.4, 0.4), z: zf + front * 0.75, rot: R() * TAU, s: rr(0.7, 1.0), h: rr(0.7, 1.1) });
    if (h.lot && R() < 0.5) {
      const lx = R() < 0.5 ? h.lot[0] + 0.5 : h.lot[1] - 0.5;
      for (let k = 0; k < 4; k++) City.shrubs.push({ x: lx, z: zf + front * (1.5 + k * 1.6), rot: R() * TAU, s: rr(0.8, 1.0), h: rr(1.1, 1.6) });
    }
    if (R() < 0.18) City.bougs.push({ x: R() < 0.5 ? h.x0 - 0.3 : h.x1 + 0.3, z: (h.z0 + h.z1) / 2 + rr(-2, 2), rot: R() * TAU, s: rr(0.9, 1.3) });
    // bins out on the curb for collection day
    if (R() < 0.3 && yard > 3) {
      const x = R() < 0.5 ? h.x0 + 1 : h.x1 - 1, z = zc - front * 0.7;
      for (let k = 0; k < 3; k++) if (clear(x + k * 0.8, z, 0.45)) { const s = small(x + k * 0.8, z, 'cart', front > 0 ? 0 : Math.PI); s.tint = k; }
    }
  }
  // bougainvillea on some low stucco buildings by the beach and in the Old Quarter
  for (const b of City.bldg) {
    if (eraOf(b) !== era) continue;
    const dd = districtAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
    if ((dd === 'S' || dd === 'O') && b.h < 25 && R() < 0.15) City.bougs.push({ x: R() < 0.5 ? b.x0 - 0.4 : b.x1 + 0.4, z: R() < 0.5 ? b.z0 - 0.4 : b.z1 + 0.4, rot: R() * TAU, s: rr(1.0, 1.5) });
  }
  };
  dress('old'); dress(28); dress(65);
  policeHQFinish();
  stationsFinish();
}
