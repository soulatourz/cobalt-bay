// ============================================================
// The Gilded Tide, a casino resort on the beach boulevard in Sandline (block 6,11). Under a hotel tower, the casino
// is one huge room behind a glass front: rows of slot machines down the west side, blackjack and roulette tables in
// the pit, the cashier's cage along the back wall, a round bar on the east side with a lounge and a stage with a
// piano. Out front, a porte-cochère with a lit canopy over the drop-off, fountains and palms. Pure layout data and
// collision here; 04l draws it, 10s fills it with people and the games.
// ============================================================
const RES = {
  blk: { x0: 491, x1: 549, z0: 891, z1: 949 },
  hall: { x0: 494, x1: 546, z0: 893, z1: 933 },
  FY: 0, H: 7.0, te: 0.4,                           // the floor (set with the layout), the hall's height, wall thickness
  doors: [[513.4, 517.4], [522.6, 526.6]],          // two pairs of glass doors in the front
  tower: { x0: 500, x1: 540, z0: 893.4, z1: 911, h: 84 },
  canopy: { x0: 509, x1: 531, z0: 933, z1: 944.6, y: 6.4 },
  // the slot machines: back-to-back double rows along z (their centre lines), each in two runs either side of an aisle
  slotRows: [498.6, 503.8, 509.0], slotRuns: [[896.6, 909.0], [911.6, 924.6]], slotStep: 1.04,
  bj: [[516.2, 901.6], [516.2, 908.4], [516.2, 915.2], [516.2, 922.0]],     // blackjack: the table's centre (the dealer's side north)
  rl: [[527.6, 902.8], [527.6, 911.6], [527.6, 920.4]],                     // roulette: the table's centre (the wheel at the east end)
  cage: { x0: 512, x1: 528, z0: 893.4, z1: 897.6 },                         // the cashier's cage: three windows in its front
  bar: { x: 539.4, z: 913.6, r0: 2.9, r1: 3.5 },                            // the round bar: the counter between r0 and r1
  stage: { x0: 535, x1: 545.6, z0: 893.4, z1: 899.2, y: 0.42 },
  cols: [[512, 904.6], [512, 918.8], [532.8, 904.6], [532.8, 918.8]],       // gold columns in the room
  fountains: [[499, 941.2], [541, 941.2]],
  lounge: [[535.2, 905.2], [534.6, 922.2], [544, 922.6], [544, 905]], loungeA: [0, 2.1, 4.2],   // low tables, three chairs round each
  people: null,
};
// the way in behind the round bar (an angle round it; 0 is south)
const BAR_GAP = 1.767;
// the spot in front of the doors (outside), and one just inside them
RES.out = { x: 520, z: 935.4, h: Math.PI };
RES.inn = { x: 520, z: 930.2, h: Math.PI };
function inResort(x, z) { const B = RES.hall; return x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1; }
function casinoResortLayout() {
  // (CURB comes from 04c, loaded later: the heights are set here, when the city is laid out)
  RES.FY = CURB + 0.01; RES.CY = RES.FY + RES.H;
  const R0 = RES, B = R0.hall, FY = R0.FY, CY = R0.CY, te = R0.te;
  const box = (x0, x1, z0, z1, h, kind = 'bldg', y0) => { const b = { x0, x1, z0, z1, h, kind }; if (y0 !== undefined) b.y0 = y0; City.boxes.push(b); return b; };
  const circ = (x, z, r, h, kind = 'solid') => City.circles.push({ x, z, r, h, kind, ref: null });
  // ---- the hall's walls: solid round three sides; the glass front with its two pairs of doors ----
  box(B.x0, B.x1, B.z0, B.z0 + te, CY + 1.2);
  box(B.x0, B.x0 + te, B.z0, B.z1, CY + 1.2); box(B.x1 - te, B.x1, B.z0, B.z1, CY + 1.2);
  let a = B.x0;
  for (const [d0, d1] of R0.doors) { box(a, d0, B.z1 - te, B.z1, CY + 1.2); box(d0, d1, B.z1 - te, B.z1, CY + 1.2, 'bldg', FY + 2.9); a = d1; }
  box(a, B.x1, B.z1 - te, B.z1, CY + 1.2);
  // the dress code: a doorman's rope across each pair of doors (taken down for those who pass)
  R0.ropes = R0.doors.map(([d0, d1]) => { const b = box(d0, d1, B.z1 - 0.45, B.z1 + 0.45, FY + 2.0, 'door'); b.dead = true; return b; });
  // the roof over the hall, and the hotel tower over its back half (the camera stays inside; nothing hits the hall)
  box(B.x0, B.x1, B.z0, B.z1, CY + 1.3, 'bldg', CY);
  const T = R0.tower;
  box(T.x0, T.x1, T.z0, T.z1, T.h, 'bldg', CY + 1.3);
  // ---- inside: the slot rows, the tables, the cage, the bar, the stage, the columns ----
  for (const x of R0.slotRows) for (const [z0, z1] of R0.slotRuns) box(x - 0.95, x + 0.95, z0, z1, FY + 1.9, 'prop');
  // (blackjack: a half-moon, the straight edge on the dealer's side to the north)
  for (const [x, z] of R0.bj) { box(x - 1.0, x + 1.0, z - 0.06, z + 0.5, FY + 0.9, 'prop'); box(x - 0.75, x + 0.75, z + 0.5, z + 0.9, FY + 0.9, 'prop'); }
  for (const [x, z] of R0.rl) box(x - 1.5, x + 1.5, z - 0.6, z + 0.6, FY + 0.95, 'prop');
  const C = R0.cage;
  box(C.x0, C.x1, C.z1 - 0.3, C.z1, FY + 2.6, 'bldg');
  box(C.x0 - 0.2, C.x0, C.z0, C.z1, CY, 'bldg'); box(C.x1, C.x1 + 0.2, C.z0, C.z1, CY, 'bldg');
  // the round bar: the counter ring as a chain of circles, open where the bartenders get in (BAR_GAP)
  { const Bb = R0.bar, rm = (Bb.r0 + Bb.r1) / 2; for (let k = 0; k < 16; k++) { const am = (k + 0.5) / 16 * TAU; if (Math.abs(wrapAngle(am - BAR_GAP)) < 0.2) continue; circ(Bb.x + Math.sin(am) * rm, Bb.z + Math.cos(am) * rm, 0.62, FY + 1.15, 'prop'); } }
  { const S = R0.stage; box(S.x0, S.x1, S.z0, S.z1, FY + S.y, 'prop'); }
  for (const [x, z] of R0.cols) circ(x, z, 0.62, CY, 'solid');
  for (const [x, z] of R0.lounge) { circ(x, z, 0.5, FY + 0.45, 'prop'); for (const a of R0.loungeA) circ(x + Math.sin(a), z + Math.cos(a), 0.38, FY + 0.45, 'prop'); }
  // ---- out front: the canopy's pillars, the fountains, palms, the drop-off ----
  const Cn = R0.canopy;
  for (const x of [Cn.x0 + 0.5, Cn.x1 - 0.5]) circ(x, Cn.z1 - 0.4, 0.45, Cn.y, 'solid');
  for (const [x, z] of R0.fountains) circ(x, z, 3.0, FY + 0.7, 'solid');
  for (const [x, z] of [[493.5, 936.5], [546.5, 936.5], [493.5, 947], [546.5, 947], [505, 947.5], [535, 947.5]]) {
    City.trees.push({ x, z, s: 1.15, kind: 3, rot: x * 0.37 });
    City.circles.push({ x, z, r: 0.4, h: FY + 6, kind: 'tree', ref: City.trees[City.trees.length - 1] });
  }
}
