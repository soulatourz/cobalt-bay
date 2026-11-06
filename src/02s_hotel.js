// ============================================================
// The Coral Crown: an Art Deco beach hotel on the boulevard in Sandline (block 9,11), fourteen storeys in coral pink
// and white. The front is on the boulevard (south): a canopy out over the sidewalk to the curb, the doorman, the
// doors into the lobby. The lobby is the tower's ground floor: the front desk along the west side, the lifts in the
// middle of the north side, the lounge, the bar (The Coral Room) along the east side, doors out the back to the pool
// deck: a long pool with loungers, umbrellas, cabanas along the west side, the pool bar on the east, palms.
// Upstairs, thirteen floors of rooms the same: a corridor down the middle, rooms either side (the city to the north,
// the sea to the south, with balconies), the lifts. Only the floor you're on is built, at its height (04x moves it).
// Your room is 1206, on the sea side. Pure layout data and collision here: 04x_hotel.js draws it, 10zn_hotel.js
// runs it.
// ============================================================
const HOTEL_SITES = { '9,11': 'coral' };
// the potted palms round the lobby
const HT_PALMS = [[747.0, 939.6], [773.0, 939.6], [754.6, 926.4]];
const HT = {
  name: 'THE CORAL CROWN',
  FY: 0.16, wall: 0.35,
  // the tower (its front, the south face, on the boulevard), the lobby's height, the floors above it
  t: { x0: 739.0, x1: 781.0, z0: 925.0, z1: 941.0 }, lobbyH: 5.2, floorH: 3.2, floors: 14,
  // the doors: the front (south), the two pairs out to the pool deck (north); how high
  doors: [757.0, 763.0], doorH: 3.0, poolDoors: [[748.0, 752.0], [768.0, 772.0]],
  // the canopy over the sidewalk, out to the curb
  canopy: { x0: 756.0, x1: 764.0, z0: 941.0, z1: 952.4, y: 3.6 },
  // the lifts: three, side by side in the core on the north side, their doors facing south (the core's face)
  core: { x0: 755.8, x1: 764.2, z0: 925.35, z1: 931.3 }, lifts: [757.4, 760.0, 762.6], liftW: 1.1,
  // the corridor upstairs, the rooms either side (eight a side on the sea side, three either side of the core on the
  // city side)
  hall: { z0: 931.45, z1: 934.55 }, south: { z0: 934.7, z1: 940.65, n: 8 }, north: { z0: 925.35, z1: 931.3 },
  // the balconies on the sea side, out over the canopy line
  balc: { z0: 941.0, z1: 942.6 },
  // the front desk along the west side (guests on the lobby side, the clerks behind), the bar along the east
  desk: { x0: 743.4, x1: 744.3, z0: 928.6, z1: 937.4, h: 1.08 }, bar: { x0: 776.0, x1: 776.9, z0: 927.8, z1: 937.6, h: 1.08, back: 779.6 },
  // the pool deck: the pool (real water), the bar on the east side, cabanas down the west side
  pool: { x0: 748.0, x1: 772.0, z0: 902.0, z1: 911.0 }, pbar: { x0: 780.0, x1: 786.0, z0: 899.0, z1: 907.5, h: 1.1 },
  cabanas: [899.0, 904.5, 910.0, 915.5],
  // the stairs: a fire stair in its own shaft beside the lifts (east of the core), from the lobby to the top floor.
  // At every floor a landing by the door (the south side); a flight up the east side to the half-landing at the back
  // (north), a flight back up the west side to the next floor's landing; a narrow well between the flights, a guard
  // down it. land: the floor landings' depth; mid: the half-landing's (the lobby's storey, the rest); door: at the west
  // end of the landing, so it opens flat against the wall
  stair: { x0: 764.35, x1: 767.85, z0: 925.35, z1: 931.15, wall: 0.15, well: [765.95, 766.25], land: 1.2, mid: [1.0, 2.0], door: [764.45, 765.4], doorH: 2.15, flights: [], slabs: [] },
  // your room: 1206, the sixth along on the sea side (clear of the fin up the middle of the front)
  room: { n: 1206, floor: 12, i: 5 },
  places: {}, lamps: [], trees: [], seats: [], dyn: [], stools: [], pstools: [],
};
// the height of floor n's floor (1 is the lobby)
const htFloorY = n => n <= 1 ? HT.FY : HT.FY + HT.lobbyH + (n - 2) * HT.floorH;
const htTop = () => htFloorY(HT.floors) + HT.floorH;
const inHotelTower = (x, z) => x > HT.t.x0 && x < HT.t.x1 && z > HT.t.z0 && z < HT.t.z1;
const inHotel = (x, z) => HT.blk ? x > HT.blk.x0 && x < HT.blk.x1 && z > HT.blk.z0 && z < HT.t.z1 + 0.1 : false;
// which floor a height is on (1 the lobby)
const htFloorAt = y => y < HT.FY + HT.lobbyH - 0.5 ? 1 : clamp(Math.floor((y - HT.FY - HT.lobbyH + 0.5) / HT.floorH) + 2, 2, HT.floors);
// a sea-side room's walls (i from the west: 0..7)
function htSouthRoom(i) {
  const T = HT.t, w = HT.wall, S = HT.south, x0 = T.x0 + w, wd = (T.x1 - T.x0 - 2 * w) / S.n;
  return { x0: x0 + i * wd, x1: x0 + (i + 1) * wd, z0: S.z0, z1: S.z1 };
}

function hotelLayout(bi, bj, x0, x1, z0, z1) {
  const S = HT, T = S.t, FY = S.FY, w = S.wall, top = htTop();
  const box = (a, b, c, d, h, kind = 'bldg', y0) => { const o = { x0: a, x1: b, z0: c, z1: d, h, kind }; if (y0 !== undefined) o.y0 = y0; City.boxes.push(o); return o; };
  const circ = (x, z, r, h, kind = 'solid') => { const c = { x, z, r, h, kind, ref: null }; City.circles.push(c); return c; };
  S.bi = bi; S.bj = bj; S.blk = { x0, x1, z0, z1 };
  const LY = FY + S.lobbyH;
  // ----- the tower's walls: the lobby's (the front open at the doors, the back at the pool doors), and above it
  // the shell all the way up (the sea side's open where your balcony door is: 10zn sets that bit to your floor) -----
  const [d0, d1] = S.doors;
  box(T.x0, d0, T.z1 - w, T.z1, LY); box(d1, T.x1, T.z1 - w, T.z1, LY); box(d0, d1, T.z1 - w, T.z1, LY, 'bldg', FY + S.doorH);
  S.doorBox = box(d0, d1, T.z1 - 0.25, T.z1 - 0.1, FY + S.doorH, 'door'); S.doorBox.dead = true;
  let a = T.x0;
  for (const [p0, p1] of S.poolDoors) { box(a, p0, T.z0, T.z0 + w, LY); box(p0, p1, T.z0, T.z0 + w, LY, 'bldg', FY + S.doorH); a = p1; }
  box(a, T.x1, T.z0, T.z0 + w, LY);
  box(T.x0, T.x0 + w, T.z0, T.z1, top); box(T.x1 - w, T.x1, T.z0, T.z1, top);
  box(T.x0, T.x1, T.z0, T.z0 + w, top, 'bldg', LY);
  const R5 = htSouthRoom(S.room.i), sl0 = R5.x0 + 2.0, sl1 = sl0 + 1.8;
  S.slider = { x0: sl0, x1: sl1 };
  box(T.x0, sl0, T.z1 - w, T.z1, top, 'bldg', LY); box(sl1, T.x1, T.z1 - w, T.z1, top, 'bldg', LY);
  // (the bit of wall at your balcony door: below and above your floor, set by 10zn)
  S.sliderLo = box(sl0, sl1, T.z1 - w, T.z1, LY + 0.1, 'bldg', LY);
  S.sliderHi = box(sl0, sl1, T.z1 - w, T.z1, top, 'bldg', LY + 2.5);
  // the roof over it all (nobody walks up there)
  box(T.x0, T.x1, T.z0, T.z1, top + 1.2, 'over').y0 = top;
  // between the floors: the lobby's ceiling and everything up to the floor you're on, and from that floor's ceiling
  // to the roof, solid (the floors between aren't built: this stops bullets, eyes and the camera going through
  // them; 10zn keeps the two either side of your floor)
  // (all round the stairs' shaft, which goes all the way up on its own)
  const ST = S.stair, sw = ST.wall;
  const around = (fn) => [fn(T.x0 + w, ST.x0 - sw, T.z0 + w, T.z1 - w), fn(ST.x1 + sw, T.x1 - w, T.z0 + w, T.z1 - w), fn(ST.x0 - sw, ST.x1 + sw, ST.z1 + sw, T.z1 - w)];
  S.below = around((a2, b2, c2, d2) => box(a2, b2, c2, d2, htFloorY(S.room.floor) - 0.02, 'over', LY));
  S.above = around((a2, b2, c2, d2) => box(a2, b2, c2, d2, top, 'over', htFloorY(S.room.floor) + S.floorH - 0.25));
  // ----- the stairs: the shaft's walls all the way up, a door in its south wall at every floor (the lobby's and the
  // one on the floor you're on are real: shut till you walk up to them); the landings, the half-landings and the
  // flights (walkable slopes); the guard down the well between the flights -----
  box(ST.x0 - sw, ST.x0, ST.z0, ST.z1 + sw, top); box(ST.x1, ST.x1 + sw, ST.z0, ST.z1 + sw, top);
  box(ST.x0, ST.door[0], ST.z1, ST.z1 + sw, top); box(ST.door[1], ST.x1, ST.z1, ST.z1 + sw, top);
  for (let n = 1; n <= S.floors; n++) box(ST.door[0], ST.door[1], ST.z1, ST.z1 + sw, n < S.floors ? htFloorY(n + 1) : top, 'bldg', htFloorY(n) + ST.doorH);
  S.stairDoorL = box(ST.door[0], ST.door[1], ST.z1, ST.z1 + sw, FY + ST.doorH, 'door', FY);
  ST.flights.length = 0; ST.slabs.length = 0;
  const sl = o => { o.hotel = 'stair'; City.slabs.push(o); ST.slabs.push(o); return o; };
  const zL = ST.z1 - ST.land;
  for (let n = 1; n <= S.floors; n++) {
    const yA = htFloorY(n);
    sl({ x0: ST.x0, x1: ST.x1, z0: zL, z1: ST.z1, y: yA });
    if (n === S.floors) {
      // (the top: no flight up from here, a rail across where it would go)
      box(ST.well[1], ST.x1, zL - 0.08, zL, yA + 1.05, 'solid', yA - 0.3);
      break;
    }
    const yB = htFloorY(n + 1), ym = (yA + yB) / 2, zM = ST.z0 + ST.mid[n === 1 ? 0 : 1];
    sl({ x0: ST.x0, x1: ST.x1, z0: ST.z0, z1: zM, y: ym });
    // (each slope runs through the middle of its treads: it starts half a tread out on the landing below, and the
    // last half-tread at the top is flat, at the landing's level)
    const nR = Math.round((ym - yA) / 0.18), run = (zL - zM) / nR, hh = run / 2;
    ST.flights.push({ n, x0: ST.well[1], x1: ST.x1, zA: zL, yA, zB: zM, yB: ym, nR }, { n, x0: ST.x0, x1: ST.well[0], zA: zM, yA: ym, zB: zL, yB, nR });
    sl({ x0: ST.well[1], x1: ST.x1, z0: zM + hh, z1: zL + hh, ya: ym, yb: yA, axis: 'z' });
    sl({ x0: ST.well[1], x1: ST.x1, z0: zM, z1: zM + hh, y: ym });
    sl({ x0: ST.x0, x1: ST.well[0], z0: zM - hh, z1: zL - hh, ya: ym, yb: yB, axis: 'z' });
    sl({ x0: ST.x0, x1: ST.well[0], z0: zL - hh, z1: zL, y: yB });
    // the guard between the flights (the camera looks across it)
    const g = box(ST.well[0], ST.well[1], zM, zL, yB + 1.0, 'solid', yA - 0.3); g.noCam = true;
  }
  // (the space under the lobby's flights: a closet, shut)
  box(ST.x0, ST.well[0], ST.z0, zL, FY + 2.4, 'solid');
  // ----- the lobby: the core with the lifts, the front desk, the bar, the lounge -----
  const C = S.core;
  box(C.x0, C.x1, C.z0, C.z1, LY);
  const D = S.desk, B = S.bar;
  box(D.x0, D.x1, D.z0, D.z1, FY + D.h, 'solid'); box(T.x0 + w, T.x0 + w + 0.45, D.z0 - 0.4, D.z1 + 0.4, FY + 2.4, 'solid');
  box(B.x0, B.x1, B.z0, B.z1, FY + B.h, 'solid'); box(B.back, T.x1 - w, B.z0 - 0.4, B.z1 + 0.4, FY + 2.3, 'solid');
  S.stools.length = 0; for (let z = B.z0 + 0.7; z < B.z1 - 0.3; z += 0.92) S.stools.push({ x: B.x0 - 0.55, z, h: Math.PI / 2, y: FY, table: { x: B.x0 + 0.2, z, y: FY + B.h } });
  // the lounge: sofas round low tables, armchairs, palms in pots, the big round banquette under the chandelier
  S.lounge = [{ x: 751.0, z: 931.0 }, { x: 751.0, z: 937.0 }, { x: 769.0, z: 937.2 }];
  for (const L of S.lounge) box(L.x - 0.5, L.x + 0.5, L.z - 0.35, L.z + 0.35, FY + 0.45, 'solid');
  S.banq = { x: 760.0, z: 935.6, r: 1.25 }; circ(S.banq.x, S.banq.z, S.banq.r, FY + 0.5);
  for (const [px, pz] of HT_PALMS) circ(px, pz, 0.38, FY + 1.6);
  // the lounge's seats (sofas facing each other across each table, armchairs at the ends)
  S.seats.length = 0;
  for (const L of S.lounge) {
    for (const s of [-1, 1]) for (const dx of [-0.45, 0.45]) S.seats.push({ x: L.x + dx, z: L.z + s * 1.05, h: s > 0 ? Math.PI : 0, y: FY + 0.04, pose: 'sofa', kind: 'sofa', hotel: 'lounge' });
    for (const s of [-1, 1]) S.seats.push({ x: L.x + s * 1.15, z: L.z, h: s > 0 ? -Math.PI / 2 : Math.PI / 2, y: FY + 0.04, pose: 'sofa', kind: 'sofa', hotel: 'lounge' });
  }
  for (const L of S.lounge) for (const s of [-1, 1]) box(L.x - 0.75, L.x + 0.75, L.z + s * 1.05 - 0.38, L.z + s * 1.05 + 0.38, FY + 0.42, 'solid');
  // ----- upstairs: the floor you're on (10zn moves these to its height): the slab, the corridor's walls, the core,
  // your room's walls and furniture, your balcony -----
  const fy = htFloorY(S.room.floor), dyn = (a2, b2, c2, d2, hh, kind = 'bldg') => { const o = box(a2, b2, c2, d2, fy + hh, kind, fy); o.dh = hh; S.dyn.push(o); return o; };
  S.dyn.length = 0;
  S.slabs = around((a2, b2, c2, d2) => ({ x0: a2, x1: b2, z0: c2, z1: d2, y: fy, hotel: true }));
  S.bslab = { x0: R5.x0 + 0.2, x1: R5.x1 - 0.2, z0: T.z1 - w, z1: S.balc.z1, y: fy, hotel: true };
  City.slabs.push(...S.slabs, S.bslab);
  const H = S.hall, rH = S.floorH - 0.2;
  // the corridor: the north wall (the lift doors in it, the door to the stairs), the south wall with your door
  // (shut: 10zn opens it)
  dyn(T.x0 + w, ST.door[0], H.z0 - 0.15, H.z0, rH); dyn(ST.door[1], T.x1 - w, H.z0 - 0.15, H.z0, rH);
  S.stairDoorU = dyn(ST.door[0], ST.door[1], ST.z1, ST.z1 + sw, ST.doorH, 'door');
  const dr0 = R5.x0 + 0.45, dr1 = dr0 + 0.95;
  S.roomDoor = { x0: dr0, x1: dr1, z: H.z1 };
  dyn(T.x0 + w, dr0, H.z1, H.z1 + 0.15, rH); dyn(dr1, T.x1 - w, H.z1, H.z1 + 0.15, rH);
  S.doorDyn = dyn(dr0, dr1, H.z1, H.z1 + 0.15, rH, 'door');
  // (the rooms either side of yours, the city side and the core: shut away)
  dyn(T.x0 + w, R5.x0, S.south.z0, S.south.z1, rH); dyn(R5.x1, T.x1 - w, S.south.z0, S.south.z1, rH);
  dyn(T.x0 + w, ST.x0 - sw, T.z0 + w, H.z0 - 0.15, rH); dyn(ST.x1 + sw, T.x1 - w, T.z0 + w, H.z0 - 0.15, rH);
  // your room: the bathroom and the closet, the bed, the dresser (the TV over it), the table by the window
  const Rm = S.rm = { x0: R5.x0, x1: R5.x1, z0: S.south.z0, z1: S.south.z1, bathX: R5.x1 - 2.2, bathZ: S.south.z0 + 2.7 };
  dyn(Rm.bathX, Rm.bathX + 0.12, Rm.z0, Rm.bathZ - 1.05, rH); dyn(Rm.bathX, Rm.x1, Rm.bathZ - 0.12, Rm.bathZ, rH);
  dyn(Rm.bathX + 0.12, Rm.x1, Rm.z0, Rm.bathZ - 0.12, rH);
  dyn(Rm.x0, Rm.x0 + 0.62, Rm.z0, Rm.bathZ - 0.3, 2.3);
  Rm.bed = { x0: Rm.x1 - 2.15, x1: Rm.x1, z0: Rm.bathZ + 0.62, z1: Rm.bathZ + 2.62 };
  dyn(Rm.bed.x0, Rm.bed.x1, Rm.bed.z0, Rm.bed.z1, 0.62, 'solid');
  Rm.night = [{ x: Rm.x1 - 0.25, z: Rm.bed.z0 - 0.28 }, { x: Rm.x1 - 0.25, z: Rm.bed.z1 + 0.28 }];
  for (const n of Rm.night) dyn(n.x - 0.22, n.x + 0.22, n.z - 0.22, n.z + 0.22, 0.6, 'solid');
  Rm.dresser = { x0: Rm.x0, x1: Rm.x0 + 0.52, z0: Rm.bathZ + 0.55, z1: Rm.bathZ + 2.05 };
  dyn(Rm.dresser.x0, Rm.dresser.x1, Rm.dresser.z0, Rm.dresser.z1, 0.8, 'solid');
  Rm.table = { x: Rm.x0 + 0.85, z: Rm.z1 - 0.62, r: 0.36 };
  const tc = circ(Rm.table.x, Rm.table.z, 0.36, fy + 0.74); tc.y0 = fy; tc.dh = 0.74; S.dyn.push(tc);
  // your balcony: the rail round it
  const bz1 = S.balc.z1;
  dyn(R5.x0 + 0.2, R5.x1 - 0.2, bz1 - 0.08, bz1, 1.1, 'solid');
  dyn(R5.x0 + 0.12, R5.x0 + 0.2, T.z1, bz1, 1.1, 'solid'); dyn(R5.x1 - 0.2, R5.x1 - 0.12, T.z1, bz1, 1.1, 'solid');
  // (the seats in your room: the table's chair, the armchair, the bed's edge facing the TV)
  S.roomSeats = [
    { x: Rm.table.x + 0.55, z: Rm.table.z - 0.15, h: -Math.PI / 2 - 0.25, y: fy, pose: 'dine', kind: 'dining', hotel: 'room', table: { x: Rm.table.x, z: Rm.table.z, y: fy + 0.74 } },
    { x: Rm.x0 + 1.35, z: Rm.bathZ + 0.62, h: -Math.PI / 2, y: fy + 0.06, pose: 'sofa', kind: 'sofa', hotel: 'room' },
    { x: Rm.bed.x0 + 0.25, z: (Rm.bed.z0 + Rm.bed.z1) / 2, h: -Math.PI / 2, y: fy + 0.06, pose: 'bench', kind: 'chair', hotel: 'bed' },
  ];
  // ----- the pool deck: the pool (real water, with loungers along it), the pool bar, the cabanas, umbrellas -----
  const Pl = S.pool;
  City.pools.push({ x0: Pl.x0, x1: Pl.x1, z0: Pl.z0, z1: Pl.z1, hotel: true });
  const PB = S.pbar;
  box(PB.x0, PB.x0 + 0.85, PB.z0, PB.z1, FY + PB.h, 'solid'); box(PB.x1 - 0.4, PB.x1, PB.z0, PB.z1, FY + 2.6, 'solid');
  box(PB.x0, PB.x1, PB.z0 - 0.3, PB.z0, FY + 2.6, 'solid');
  box(PB.x0, PB.x1, PB.z0 - 0.3, PB.z1, FY + 2.9, 'over', FY + 2.6);
  S.pstools.length = 0; for (let z = PB.z0 + 0.7; z < PB.z1 - 0.3; z += 0.95) S.pstools.push({ x: PB.x0 - 0.55, z, h: Math.PI / 2, y: FY, table: { x: PB.x0 + 0.25, z, y: FY + PB.h } });
  for (const cz of S.cabanas) { box(x0 + 0.4, x0 + 0.6, cz - 2.2, cz + 2.2, FY + 2.6, 'solid'); circ(x0 + 4.4, cz - 2.1, 0.08, FY + 2.6); circ(x0 + 4.4, cz + 2.1, 0.08, FY + 2.6); }
  S.umbrellas = [];
  for (const ux of [750.5, 756.5, 763.5, 769.5]) for (const uz of [Pl.z0 - 3.4, Pl.z1 + 3.4]) { S.umbrellas.push({ x: ux, z: uz }); circ(ux, uz, 0.06, FY + 2.4); }
  // the low wall round the deck (the street sides), a hedge inside it
  box(x0, x1, z0, z0 + 0.4, FY + 1.1, 'solid'); box(x0, x0 + 0.4, z0, T.z0, FY + 1.1, 'solid'); box(x1 - 0.4, x1, z0, T.z0, FY + 1.1, 'solid');
  // ----- out front: the canopy's posts at the curb, the planters either side of the doors -----
  const Cn = S.canopy;
  for (const px of [Cn.x0 + 0.3, Cn.x1 - 0.3]) circ(px, Cn.z1 - 0.3, 0.1, FY + Cn.y);
  box(Cn.x0, Cn.x1, Cn.z0, Cn.z1, FY + Cn.y + 0.5, 'over').y0 = FY + Cn.y;
  for (const px of [d0 - 2.0, d1 + 2.0]) circ(px, T.z1 + 0.9, 0.55, FY + 0.7);
  // ----- places -----
  const L = S.places, mx = (d0 + d1) / 2;
  Object.assign(L, {
    front: { x: mx, z: T.z1 + 3.0, h: Math.PI }, inside: { x: mx, z: T.z1 - 2.0, h: Math.PI },
    doorman: { x: d0 - 1.1, z: T.z1 + 1.2, h: 0 },
    desk: { x: D.x1 + 0.55, z: (D.z0 + D.z1) / 2, h: -Math.PI / 2 }, clerk: { x: T.x0 + w + 0.95, z: (D.z0 + D.z1) / 2 - 1.6, h: Math.PI / 2 },
    clerk2: { x: T.x0 + w + 0.95, z: (D.z0 + D.z1) / 2 + 1.8, h: Math.PI / 2 },
    bar: { x: B.x0 - 0.55, z: (B.z0 + B.z1) / 2, h: Math.PI / 2 }, barman: { x: (B.x1 + B.back) / 2, z: (B.z0 + B.z1) / 2, h: -Math.PI / 2 },
    pbar: { x: PB.x0 - 0.55, z: (PB.z0 + PB.z1) / 2, h: Math.PI / 2 }, pbarman: { x: (PB.x0 + PB.x1) / 2 + 0.6, z: (PB.z0 + PB.z1) / 2, h: -Math.PI / 2 },
    lifts: { x: 760.0, z: C.z1 + 1.1, h: Math.PI }, bell: { x: 754.0, z: 939.4, h: Math.PI },
    guard: { x: Pl.x1 + 2.2, z: Pl.z0 - 1.6, h: -Math.PI / 2 }, deck: { x: 760.0, z: T.z0 - 1.5, h: 0 },
    hall: { x: 760.0, z: (S.hall.z0 + S.hall.z1) / 2, h: Math.PI },
  });
  // ----- lamps along the deck, palms round it -----
  S.lamps.length = 0; S.trees.length = 0;
  for (const [lx, lz] of [[x0 + 2.0, z0 + 2.0], [x1 - 2.0, z0 + 2.0], [x0 + 2.0, 921.5], [x1 - 2.0, 921.5]]) {
    const l = { x: lx, z: lz, h: 0 }; S.lamps.push(l); City.lamps.push(l); circ(lx, lz, 0.22, 6, 'lamp').ref = l;
  }
  const tree = (tx, tz, s) => { const t = { x: tx, z: tz, s, kind: 1, rot: tx * 0.61 + tz * 0.13 }; City.trees.push(t); circ(tx, tz, 0.45 * s, 6, 'tree').ref = t; S.trees.push(t); };
  for (const [tx, tz] of [[744.0, 896.0], [776.0, 896.0], [744.0, 918.5], [776.0, 918.5], [760.0, 895.0], [789.5 - 3.0, 912.5]]) tree(tx, tz, 1.05);
  City.places.hotel = { x: L.front.x, z: L.front.z, h: L.front.h, name: S.name };
  return S;
}
// the street furniture under the canopy and in the loading zone out front: gone
function hotelTidy() {
  if (!HT.blk) return;
  const C = HT.canopy, inZ = (x, z, m) => x > C.x0 - 4 - m && x < C.x1 + 4 + m && z > HT.t.z1 && z < C.z1 + 8;
  City.parking = City.parking.filter(s => !(s.kind === 'curb' && inZ(s.x, s.z, 1.5)));
  const gone = new Set();
  for (const c of City.circles) if ((c.kind === 'lamp' || c.kind === 'prop' || c.kind === 'tree') && inZ(c.x, c.z, 0.4) && !HT.lamps.includes(c.ref) && !HT.trees.includes(c.ref)) gone.add(c);
  if (!gone.size) return;
  const refs = new Set([...gone].map(c => c.ref).filter(Boolean));
  City.circles = City.circles.filter(c => !gone.has(c));
  City.lamps = City.lamps.filter(l => !refs.has(l)); City.small = City.small.filter(s => !refs.has(s)); City.trees = City.trees.filter(t => !refs.has(t));
}
