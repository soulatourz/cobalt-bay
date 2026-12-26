// ============================================================
// The estate: your mansion on a terrace cut into the hills north of the city. A private drive climbs from
// the north edge road through a gate in the sound wall. On the terrace: the house (one huge open floor:
// bedroom, living room, bar and dance floor, kitchen and dining), an infinity pool looking out over the
// city, a garage for eight cars with a gym at the back, and a helipad in the motor court.
// ============================================================
const EST = {
  x0: 190, x1: 350, z0: -262, z1: -126, y: 12,
  // the drive: flat across the verge, then up the ramp to the terrace
  dx0: 326, dx1: 336, dzFlat: -24,
  house: { x0: 198, x1: 290, z0: -194, z1: -160 },
  floorY: 12.25,
  garage: { x0: 294, x1: 348, z0: -250, z1: -206 },
  doors: [[306, 312], [317, 323], [328, 334], [339, 345]],
  // a back row lined up with the doors, a front row in between so every car can drive straight out (the
  // eighth bay, beside the gym, angles out through the first door)
  bays: [[309, -239], [320, -239], [331, -239], [342, -239], [314.5, -223], [325.5, -223], [336.5, -223], [303.5, -223]],
  // the helipad: in the motor court between the house and the drive, the helicopter facing out over the city
  pad: { x: 307, z: -147, r: 7.5, h: 0 },
  pool: { x0: 212, x1: 270, z0: -143, z1: -132 },
  rail: 1.3,
  // where things are inside
  bed: { x: 208, z: -184, h: 0 }, wardrobe: { x: 201.2, z: -171, h: -Math.PI / 2 }, dj: { x: 249.5, z: -183.5, h: Math.PI },
  gym: { x: 299.5, z: -241, h: 0 }, bar: { x: 257, z: -190.4, h: Math.PI }, kitchen: { x: 270.6, z: -183.75 },
  dance: { x0: 238, x1: 258, z0: -182, z1: -168 },
  dogBed: { x: 236, z: -164.5 },
  // furniture you bump into: x0, x1, z0, z1, height above the floor
  furniture: [
    [203, 213, -193.6, -185, 0.7, 'bed'], [198.35, 199.9, -176, -166, 2.3, 'wardrobe'], [220.3, 221.3, -178, -166, 1.0, 'tv'],
    [229.5, 231.7, -176, -168, 0.9, 'sofa'], [225.6, 228, -173.5, -170.5, 0.45, 'table'], [250, 253, -168, -165, 1.0, 'piano'],
    [252, 262, -193.6, -191.8, 1.1, 'bar'], [248, 251, -186, -184.5, 1.0, 'dj'],
    [266, 288, -193.6, -192.2, 0.95, 'counter'], [272, 282, -185, -182.5, 0.95, 'island'], [268, 278, -171, -167, 0.78, 'dining'],
    // (V49: the washer and dryer by the bedroom, and the hamper)
    [198.35, 199.06, -183.65, -182.17, 0.95, 'laundry'], [198.6, 199.1, -181.97, -181.47, 0.5, 'hamper'],
  ],
};
// upstairs: a glass-fronted storey on the roof (a lounge with a cinema screen, the master bedroom), reached by
// the stairs between the bar and the kitchen; the rest of the roof is a terrace with a hot tub and loungers.
// UY: the upper floor and the roof terrace; stair: it rises from zLo (the ground floor) to zHi (upstairs);
// well: the opening in the upper floor over it
EST.UY = EST.floorY + 5.6;
EST.up = { x0: 238, x1: 290, z0: -194, z1: -177 };
EST.stair = { x0: 262.2, x1: 265.8, zLo: -176.2, zHi: -190 };
EST.well = { x0: 262, x1: 266, z0: -190, z1: -179 };
EST.roof = { x0: 197.4, x1: 291.2, z0: -194.4, z1: -156.2 };
EST.tub = { x: 212, z: -170, r: 1.7 };
EST.bedUp = { x: 278, z: -189.2 }; EST.wardrobeUp = { x: 288.2, z: -189.5 }; EST.cinema = { x: 243.5, z: -185.5 };
// the gym at the back of the garage: the treadmill (its deck from z0 to z1, the console at z0), the flat bench
// (centre; the rack's uprights at the head end, rackZ; the bar's height on the hooks) and the heavy bag
EST.gymKit = { tread: { x: 300.2, z0: -249.1, z1: -246.9 }, bench: { x: 297.4, z: -244.3, rackZ: -243.715, barY: EST.y + 1.0 }, bag: { x: 298, z: -236 } };
// (V64) the car gallery behind the house: a long hall open along its front to the driveway, for seventeen more cars
// in two rows (the back row between the front row's, so each drives straight out); at its west end, the workshop,
// where Ray keeps them running (a roll-up door, the service bay and its lift, the tyre machines, the tools). The
// driveway runs along the back of the house from the motor court.
EST.gallery = { x0: 198, x1: 288, z0: -258, z1: -214, h: 5.4 };
EST.hall = { x0: 222, x1: 288, z0: -258, z1: -214 };
EST.work = { x0: 198, x1: 222, z0: -258, z1: -214, door: [207, 213], doorH: 4.2, tt: [210, -233], pdoor: [-219.6, -218.4] };
EST.driveway = { x0: 196, x1: 294, z0: -213.6, z1: -194.6 };
// the study by the glass in the south-east corner of the house: where you stand at the desk (facing the view)
EST.office = { x: 285.2, z: -163.4, h: 0 };
for (let k = 0; k < 9; k++) EST.bays.push([226 + k * 7, -249]);
for (let k = 0; k < 8; k++) EST.bays.push([229.5 + k * 7, -232]);
EST.front = { x: 291.4, z: -176, h: Math.PI / 2 };          // just outside the front door (east wall)
EST.spawn = { x: 288.2, z: -176, h: -Math.PI / 2 };         // just inside it, facing in
EST.cx = (EST.x0 + EST.x1) / 2; EST.cz = (EST.z0 + EST.z1) / 2;

function inEstate(x, z) { return x > EST.x0 && x < EST.x1 && z > EST.z0 && z < EST.z1; }
function inDrive(x, z) { return x > EST.dx0 && x < EST.dx1 && z < EST.dzFlat && z >= EST.z1 - 0.01; }
function inHouse(x, z) { const Hh = EST.house; return x > Hh.x0 && x < Hh.x1 && z > Hh.z0 && z < Hh.z1; }
function inGarage(x, z) { const G = EST.garage, A = EST.gallery; return (x > G.x0 && x < G.x1 && z > G.z0 && z < G.z1) || (x > A.x0 && x < A.x1 && z > A.z0 && z < A.z1); }
function inWorkshop(x, z) { const W = EST.work; return x > W.x0 && x < W.x1 && z > W.z0 && z < W.z1; }
function inUpper(x, z) { const U = EST.up; return x > U.x0 && x < U.x1 && z > U.z0 && z < U.z1; }
// upstairs (or up on the roof): standing at the upper floor's level
function upstairs(y) { return y > EST.UY - 1.2; }
// ground height on the estate and its drive (undefined elsewhere)
function estateHeight(x, z) {
  if (inEstate(x, z)) {
    const P0 = EST.pool;
    if (x > P0.x0 && x < P0.x1 && z > P0.z0 && z < P0.z1) return EST.y - 2.0;
    if (inHouse(x, z)) return EST.floorY;
    return EST.y;
  }
  if (inDrive(x, z)) return lerp(CURB, EST.y, clamp((EST.dzFlat - z) / (EST.dzFlat - EST.z1), 0, 1));
  return undefined;
}
// collision: the terrace railing, the drive's side walls, the house and garage walls and the big furniture
function estateLayout() {
  const box = (x0, x1, z0, z1, h, kind = 'bldg') => City.boxes.push({ x0, x1, z0, z1, h, kind });
  const railTop = EST.y + EST.rail;
  // open the sound wall for the drive (replace the long north wall with two pieces)
  const wi = City.boxes.findIndex(b => b.kind === 'wall' && b.z1 === WALL_N && b.x1 - b.x0 > 1000);
  if (wi >= 0) {
    const w = City.boxes[wi];
    City.boxes.splice(wi, 1);
    box(w.x0, EST.dx0 - 1, w.z0, w.z1, w.h, 'wall');
    box(EST.dx1 + 1, w.x1, w.z0, w.z1, w.h, 'wall');
  }
  // the drive's walls above the verge
  box(EST.dx0 - 1, EST.dx0, EST.z1, WALL_N, railTop, 'wall');
  box(EST.dx1, EST.dx1 + 1, EST.z1, WALL_N, railTop, 'wall');
  // terrace railing all round (a gap where the drive arrives)
  box(EST.x0, EST.dx0, EST.z1 - 0.5, EST.z1, railTop, 'wall');
  box(EST.dx1, EST.x1, EST.z1 - 0.5, EST.z1, railTop, 'wall');
  box(EST.x0, EST.x1, EST.z0, EST.z0 + 0.5, railTop, 'wall');
  box(EST.x0, EST.x0 + 0.5, EST.z0, EST.z1, railTop, 'wall');
  box(EST.x1 - 0.5, EST.x1, EST.z0, EST.z1, railTop, 'wall');
  // the house: a front door in the east wall, two openings in the glass onto the terrace, a bedroom door
  const Hh = EST.house, t = 0.35, top = EST.floorY + 5.4;
  box(Hh.x0, Hh.x1, Hh.z0, Hh.z0 + t, top);
  box(Hh.x0, Hh.x0 + t, Hh.z0, Hh.z1, top);
  box(Hh.x1 - t, Hh.x1, Hh.z0, -178, top); box(Hh.x1 - t, Hh.x1, -174, Hh.z1, top);
  box(Hh.x0, 236, Hh.z1 - t, Hh.z1, top); box(240, 258, Hh.z1 - t, Hh.z1, top); box(262, Hh.x1, Hh.z1 - t, Hh.z1, top);
  box(220, 220.3, Hh.z0, -184, top); box(220, 220.3, -180, Hh.z1, top);
  for (const f of EST.furniture) box(f[0], f[1], f[2], f[3], EST.floorY + f[4]);
  upstairsLayout(box);
  // the garage: four open bays on the south side
  const G = EST.garage, gt = 0.4, gtop = EST.y + 6.5;
  box(G.x0, G.x1, G.z0, G.z0 + gt, gtop); box(G.x0, G.x0 + gt, G.z0, G.z1, gtop); box(G.x1 - gt, G.x1, G.z0, G.z1, gtop);
  let x = G.x0;
  for (const [a, b] of EST.doors) { box(x, a, G.z1 - gt, G.z1, gtop); x = b; }
  box(x, G.x1, G.z1 - gt, G.z1, gtop);
  // gym kit at the west end: the bench and its rack, the dumbbells, the treadmill, the heavy bag
  const GK = EST.gymKit, B = GK.bench, T = GK.tread;
  box(B.x - 0.3, B.x + 0.3, B.z - 0.6, B.z + 0.6, EST.y + 0.46);
  for (const sx of [-0.78, 0.78]) box(B.x + sx - 0.06, B.x + sx + 0.06, B.rackZ - 0.45, B.rackZ + 0.35, EST.y + 1.55);
  box(294.4, 295.4, -239, -232, EST.y + 1.6);
  box(T.x - 0.65, T.x + 0.65, T.z0 - 0.02, T.z1, EST.y + 1.3);
  City.circles.push({ x: GK.bag.x, z: GK.bag.z, r: 0.35, h: EST.y + 2.2, kind: 'solid', ref: null });
  // keep the verge clear along the drive
  const x0 = EST.dx0 - 3, x1 = EST.dx1 + 3, z0 = WALL_N - 2, z1 = -HR;
  City.trees = City.trees.filter(tr => !(tr.x > x0 && tr.x < x1 && tr.z > z0 && tr.z < z1));
  City.circles = City.circles.filter(c => !(c.kind === 'tree' && c.x > x0 && c.x < x1 && c.z > z0 && c.z < z1));
  // palms up the drive and round the terrace (no collision needed outside the railing)
  const Rr = mulberry32(2112);
  for (let z = EST.z1 + 6; z < WALL_N - 4; z += 12) for (const sx of [EST.dx0 - 4, EST.dx1 + 4]) City.trees.push({ x: sx, z, s: 1.05, kind: 3, rot: Rr() * TAU, far: true });
  for (let x = EST.x0 + 8; x < EST.x1; x += 16) if (x < EST.dx0 - 6 || x > EST.dx1 + 6) City.trees.push({ x, z: EST.z1 - 2.2, s: 1, kind: 3, rot: Rr() * TAU });
  for (let z = EST.z0 + 10; z < EST.z1 - 10; z += 14) { if (z > -250 && z < -198) continue; City.trees.push({ x: EST.x0 + 2.4, z, s: 0.9, kind: 4, rot: Rr() * TAU }); }
  for (let x = EST.x0 + 12; x < EST.garage.x0 - 4; x += 9) if (x > EST.gallery.x1 + 1) City.trees.push({ x, z: EST.z0 + 2.4, s: 0.9, kind: 4, rot: Rr() * TAU });
  galleryLayout(box);
  // olive trees and palms in the gardens between the house and the garage (V64: the back garden is the car gallery
  // and its driveway now; the trees that stood there are by the west railing)
  for (const [tx, tz, k] of [[300, -190, 0], [312, -186, 1], [326, -190, 0], [193.4, -205, 0], [193.4, -222, 1], [193.4, -240, 0], [205, -150, 1], [280, -150, 3]]) {
    City.trees.push({ x: tx, z: tz, s: 1.0, kind: k, rot: Rr() * TAU });
    City.circles.push({ x: tx, z: tz, r: 0.4, h: EST.y + 6, kind: 'tree', ref: City.trees[City.trees.length - 1] });
  }
}

// ---------- (V64) the car gallery and the workshop: what's solid ----------
function galleryLayout(box) {
  const A = EST.gallery, W = EST.work, t = 0.4, top = EST.y + A.h;
  const bb = (x0, x1, z0, z1, y0, h, kind = 'bldg') => City.boxes.push({ x0, x1, z0, z1, h, y0, kind });
  // the back wall and the two ends
  box(A.x0, A.x1, A.z0, A.z0 + t, top); box(A.x0, A.x0 + t, A.z0, A.z1, top); box(A.x1 - t, A.x1, A.z0, A.z1, top);
  // the workshop's wall to the hall (a door through it near the front)
  box(W.x1 - 0.2, W.x1 + 0.2, A.z0, W.pdoor[0], top); box(W.x1 - 0.2, W.x1 + 0.2, W.pdoor[1], A.z1, top); bb(W.x1 - 0.2, W.x1 + 0.2, W.pdoor[0], W.pdoor[1], EST.y + 2.3, top);
  // the workshop's front: wall either side of the roll-up door, the wall over it, the door itself (out of the way while up)
  box(W.x0, W.door[0], A.z1 - t, A.z1, top); box(W.door[1], W.x1, A.z1 - t, A.z1, top);
  bb(W.door[0], W.door[1], A.z1 - t, A.z1, EST.y + W.doorH, top);
  W.doorBox = { x0: W.door[0], x1: W.door[1], z0: A.z1 - t * 0.6, z1: A.z1 - t * 0.4, h: EST.y + W.doorH, kind: 'door', dead: true };
  City.boxes.push(W.doorBox);
  // the roof (the camera stays under it inside)
  bb(A.x0, A.x1, A.z0, A.z1 + 1.2, top - 0.3, top + 0.5, 'over');
  // the workshop's kit: the lift's posts either side of the bay, the tyre machines and the tool chests along the
  // walls, the bench
  const T = W.tt;
  for (const sx of [-1.75, 1.75]) box(T[0] + sx - 0.17, T[0] + sx + 0.17, T[1] - 0.17, T[1] + 0.17, EST.y + 3.4);
  box(W.x0 + 0.4, W.x0 + 1.3, -250.5, -248.9, EST.y + 1.1); box(W.x0 + 0.4, W.x0 + 1.2, -246.4, -245.2, EST.y + 1.2);
  box(W.x0 + 2, W.x1 - 3, A.z0 + 0.4, A.z0 + 1.1, EST.y + 1.05);
  box(W.x1 - 1.3, W.x1 - 0.2, -252, -240, EST.y + 0.95);
}
// ---------- upstairs: the floors you walk on, the ceiling under them, the walls, the stairs, the railings ----------
function upstairsLayout(box) {
  const UY = EST.UY, CY = EST.floorY + 5.0, Hh = EST.house, U = EST.up, W = EST.well, S = EST.stair, R = EST.roof;
  // (a box with a bottom: only in the way of whoever is at its level)
  const bb = (x0, x1, z0, z1, y0, h, kind = 'bldg') => City.boxes.push({ x0, x1, z0, z1, h, y0, kind });
  // the roof and upper floor: one level all over the house, but for the opening over the stairs
  const slab = (x0, x1, z0, z1) => City.slabs.push({ x0, x1, z0, z1, y: UY });
  slab(R.x0, W.x0, R.z0, R.z1); slab(W.x1, R.x1, R.z0, R.z1); slab(W.x0, W.x1, R.z0, W.z0); slab(W.x0, W.x1, W.z1, R.z1);
  // the stairs: up from the ground floor at zLo to the upper floor at zHi
  City.slabs.push({ x0: S.x0, x1: S.x1, z0: S.zHi, z1: S.zLo, ya: UY, yb: EST.floorY, axis: 'z' });
  // the ground floor's ceiling, solid between the ceiling and the floor above (the camera stays under it)
  bb(Hh.x0, W.x0, Hh.z0, Hh.z1, CY, UY); bb(W.x1, Hh.x1, Hh.z0, Hh.z1, CY, UY); bb(W.x0, W.x1, Hh.z0, W.z0, CY, UY); bb(W.x0, W.x1, W.z1, Hh.z1, CY, UY);
  // the stairs' sides: a wall below and a glass railing above, all the way up (and round the opening at the top)
  box(S.x0 - 0.2, S.x0, S.zHi, S.zLo, UY + 1.05); box(S.x1, S.x1 + 0.2, S.zHi, S.zLo, UY + 1.05);
  bb(W.x0, W.x1, W.z1 - 0.15, W.z1, UY - 0.3, UY + 1.05);
  // the upper storey's walls: a door onto the terrace in the west wall, the glass front with a sliding door
  const top = UY + 4.2, y0 = UY - 0.3;
  bb(U.x0, U.x1, U.z0, U.z0 + 0.35, y0, top); bb(U.x1 - 0.35, U.x1, U.z0, U.z1, y0, top);
  bb(U.x0, U.x0 + 0.35, U.z0, -186.5, y0, top); bb(U.x0, U.x0 + 0.35, -183.5, U.z1, y0, top);
  bb(U.x0, 270, U.z1 - 0.3, U.z1, y0, top); bb(273, U.x1, U.z1 - 0.3, U.z1, y0, top);
  // the upper ceiling and roof (the camera stays inside)
  bb(U.x0, U.x1, U.z0, U.z1, UY + 3.85, UY + 4.7);
  // a glass railing round the roof's edge
  bb(R.x0 - 0.3, R.x0, R.z0, R.z1, y0, UY + 1.1); bb(R.x1, R.x1 + 0.3, R.z0, R.z1, y0, UY + 1.1);
  bb(R.x0, R.x1, R.z0 - 0.3, R.z0, y0, UY + 1.1); bb(R.x0, R.x1, R.z1, R.z1 + 0.3, y0, UY + 1.1);
  // furniture upstairs: the bed, the wardrobe, the sofa, the hot tub
  bb(276.6, 279.4, -193.65, -191.0, y0, UY + 0.65); bb(288.9, 289.65, -193.2, -185.8, y0, UY + 2.3);
  bb(245.4, 246.6, -189.6, -181.4, y0, UY + 0.85); bb(238.35, 238.6, -190, -181, y0, UY + 3.4);
  // the pool table, the two armchairs by the glass, the dresser
  bb(253.2, 255.8, -187.2, -185.8, y0, UY + 0.85);
  for (const x of [256.6, 259.0]) bb(x - 0.45, x + 0.45, -179.9, -179.0, y0, UY + 0.95);
  bb(283.0, 285.4, -193.65, -193.1, y0, UY + 0.9);
  City.circles.push({ x: EST.tub.x, z: EST.tub.z, r: EST.tub.r + 0.15, h: UY + 0.8, y0, kind: 'solid', ref: null });
}
