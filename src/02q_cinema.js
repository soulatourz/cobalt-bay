// ============================================================
// The Meridian: an old movie palace downtown (block 9,5, between Cobalt Tower and the palm avenue), restored and
// showing films again. Its front faces east onto the avenue across a forecourt: a tall facade with a blade sign
// up its north corner, the marquee out over the forecourt with the films on its boards, the box office booth
// under it, poster cases either side of two pairs of glass doors. Inside: the lobby (the concession stand along
// its back wall, the usher's podium, posters, benches), and behind it one big auditorium: the screen on the west
// wall, the floor in front of it, ten rows of seats rising on tiers toward the back (two blocks either side of a
// middle aisle, stairs up the side aisles too), a cross aisle along the top and the projection booth's window over
// it. Corridors down either side lead from the lobby to the front of the auditorium. Pure layout data and
// collision here; 04u_cinema.js draws it, 10zk_cinema.js runs the shows.
// ============================================================
const CINEMA_SITES = { '9,5': 'meridian' };
// the films: three showing (in the one auditorium, turn and turn about), three coming. len: the running time in
// minutes; grade: the colour the film's printed with (r, g, b, saturation +/-)
const CN_FILMS = [
  { title: 'NEON COAST', kind: 'action', len: 124, rating: 'R', grade: [1.06, 0.95, 1.12, 0.3], tag: 'The night is just getting started.', studio: 'PALOMAR PICTURES', who: ['MARA VANCE', 'DEV OKAFOR', 'LENA ROSSI'] },
  { title: 'THE LONG TIDE', kind: 'drama', len: 118, rating: 'PG-13', grade: [0.9, 0.98, 1.08, -0.3], tag: 'Some things always come back.', studio: 'HARBORLIGHT FILMS', who: ['TOMAS REYES', 'ELLEN MARSH', 'PAUL KWAN'] },
  { title: 'SUNDAY AT THE PIER', kind: 'comedy', len: 102, rating: 'PG', grade: [1.1, 1.03, 0.88, 0.12], tag: 'One weekend. Two strangers. No plans.', studio: 'SUNDIAL STUDIOS', who: ['JUNE ABERNATHY', 'SAM OYELARAN', 'RITA BLOOM'] },
];
const CN_SOON = [{ title: 'PALOMAR SKY', when: 'COMING SOON' }, { title: 'THE GLASS ORCHARD', when: 'THIS SPRING' }, { title: 'LAST TRAIN TO SOLANA', when: 'COMING SOON' }];
// the day's shows: [the hour it starts (past midnight runs on: 24.25 is a quarter past twelve), the film]
const CN_SHOWS = [[11.5, 2], [14.0, 1], [16.5, 0], [19.25, 1], [21.75, 0], [24.25, 2]];
// the show's parts (minutes from its start): people arriving, the lights going down, the trailers, the feature;
// the credits (the last minutes of it), everyone out
const CN_PH = { arrive: -32, dim: 0, trailers: 2, feature: 14, credits: 4, out: 12 };
const cnClock = h => { const hh = ((Math.floor(h) % 24) + 24) % 24, m = Math.round((h - Math.floor(h)) * 60); return `${(hh + 11) % 12 + 1}:${String(m).padStart(2, '0')}`; };
// what the marquee says (and the board out front): each film and its times
const CN_SCHED = (() => {
  const board = CN_FILMS.map((F, i) => F.title + '  ' + CN_SHOWS.filter(s => s[1] === i).map(s => cnClock(s[0])).join('  '));
  const evening = CN_SHOWS.filter(s => s[0] >= 17).map(s => `${cnClock(s[0])}  ${CN_FILMS[s[1]].title}`);
  return { board, evening };
})();
const CN = {
  name: 'THE MERIDIAN',
  lot: { x0: 731, x1: 789, z0: 411, z1: 469 },
  b: { x0: 737, x1: 780, z0: 426, z1: 454 },        // the building: the facade at x1, facing east
  FY: 0.16, te: 0.3, ti: 0.22,                      // the floor (a step up from the forecourt), wall thicknesses
  lobbyH: 6.2, roofL: 9.4, roofA: 12.6, faceH: 14.2, // the lobby's ceiling; the roofs (lobby, auditorium); the facade's top
  lobby: { x0: 759.6, x1: 779.7, z0: 426.3, z1: 453.7 },
  aud: { x0: 737.3, x1: 759.3, z0: 430.0, z1: 450.0 },
  corN: { x0: 739.6, x1: 759.6, z0: 426.3, z1: 429.7 }, corS: { x0: 739.6, x1: 759.6, z0: 450.3, z1: 453.7 },
  corDoor: [740.0, 742.6],                           // where each corridor comes into the auditorium (x)
  // the screen (on the west wall): across z, up y
  screen: { x: 737.6, z0: 432.0, z1: 448.0, y0: 1.75, y1: 8.45 },
  // the seats: ten rows rising to the back, each on its tier (front edge at x, floor y); two blocks of seats
  // either side of the middle aisle; the side aisles along the walls are stairs
  rows: 10, row0: 744.0, rowD: 1.2, rise: 0.45, seatW: 0.56, blocks: [[431.5, 439.34], [440.66, 448.5]],
  aisles: [[430.05, 431.4], [439.4, 440.6], [448.6, 449.95]],
  // the top: the cross aisle behind the last row, the projection booth's window over it
  topX: [756.0, 759.0], booth: { x: 759.0, y0: 8.1, y1: 9.3, z0: 437.5, z1: 442.5 },
  // the front: the doors (z), the marquee, the box office booth, the blade sign, the poster cases
  doors: [[431.0, 435.0], [445.0, 449.0]], doorH: 2.9,
  marquee: { x0: 780.0, x1: 785.6, z0: 428.6, z1: 451.4, y0: 4.7, y1: 6.75 },
  booth2: { x0: 783.2, x1: 785.6, z0: 438.7, z1: 441.3, h: 2.65 },
  blade: { x0: 780.1, x1: 782.6, z0: 427.4, z1: 428.0, y0: 6.2, y1: 21.6 },
  cases: [[427.6, 430.4], [436.2, 438.8], [441.2, 443.8], [449.6, 452.4]],
  // inside the lobby: the concession stand along the back wall (its counter, where the staff stand, where you
  // stand to order), the usher's podium at the mouth of the north corridor (the way in: the south one is the way
  // out), benches
  counter: { x0: 760.9, x1: 762.0, z0: 434.4, z1: 445.6, h: 1.05 }, back: { x0: 759.55, x1: 760.05 },
  podium: { x: 762.0, z: 431.2 },
  benches: [[771.5, 427.4, 0], [771.5, 452.6, Math.PI]],
  open: 11, close: 26.5,   // (eleven in the morning till half past two at night)
  seats: [], places: {},
};
const inCinema = (x, z) => x > CN.b.x0 && x < CN.b.x1 && z > CN.b.z0 && z < CN.b.z1;
const inAuditorium = (x, z) => x > CN.aud.x0 && x < CN.aud.x1 && z > CN.aud.z0 && z < CN.aud.z1;
// the floor at a spot in the auditorium: the front floor, a tier, a side aisle's stairs, the top
function cinemaFloor(x, z) {
  const C = CN, k = Math.floor((x - C.row0) / C.rowD);
  if (x < C.row0) return C.FY;
  if (x >= C.topX[0]) return C.FY + C.rows * C.rise;
  return C.FY + clamp(k, 0, C.rows - 1) * C.rise + (k >= C.rows ? C.rise : 0);
}
// the seat: row r (0 at the front), block b, number n in it (from the middle aisle out): where to sit, the way you face
function cinemaSeat(r, b, n) {
  const C = CN, [z0, z1] = C.blocks[b];
  const z = b === 0 ? z1 - C.seatW * (n + 0.5) : z0 + C.seatW * (n + 0.5);
  const x = C.row0 + r * C.rowD + 0.78;
  return { x, z, y: C.FY + r * C.rise, h: -Math.PI / 2, r, b, n };
}

function cinemaLayout() {
  const C = CN, B = C.b, FY = C.FY, te = C.te, ti = C.ti;
  const box = (x0, x1, z0, z1, h, kind = 'bldg', y0) => { const b = { x0, x1, z0, z1, h, kind }; if (y0 !== undefined) b.y0 = y0; City.boxes.push(b); return b; };
  // the outside walls: north, south, west; the facade with its two doorways (a lintel over each)
  box(B.x0, B.x1, B.z0, B.z0 + te, C.faceH - 1); box(B.x0, B.x1, B.z1 - te, B.z1, C.faceH - 1); box(B.x0, B.x0 + te, B.z0, B.z1, C.roofA);
  const fx0 = B.x1 - te, dh = FY + C.doorH;
  let a = B.z0;
  for (const [g0, g1] of C.doors) { box(fx0, B.x1, a, g0, C.faceH); box(fx0, B.x1, g0, g1, C.faceH, 'bldg', dh); a = g1; }
  box(fx0, B.x1, a, B.z1, C.faceH);
  // the auditorium's walls: along each corridor (with the way in at the screen end), and the back wall to the lobby
  const A = C.aud, [cd0, cd1] = C.corDoor;
  for (const zc of [A.z0, A.z1]) {
    const z0 = zc === A.z0 ? A.z0 - ti : A.z1, z1 = z0 + ti;
    box(C.corN.x0 - 0.3, cd0, z0, z1, C.roofA); box(cd0, cd1, z0, z1, C.roofA, 'bldg', FY + 2.6); box(cd1, A.x1 + ti, z0, z1, C.roofA);
  }
  box(A.x1, A.x1 + ti, A.z0 - ti, A.z1 + ti, C.roofA);
  // the corridors' blind ends (behind the screen wall's corners)
  box(B.x0 + te, C.corN.x0, C.corN.z0, C.corN.z1, C.roofA); box(B.x0 + te, C.corS.x0, C.corS.z0, C.corS.z1, C.roofA);
  // the roofs over it all (what keeps the sky out: 'over' boxes from the ceilings up)
  box(C.lobby.x0, B.x1, B.z0, B.z1, C.roofL, 'over').y0 = FY + C.lobbyH;
  box(B.x0, C.lobby.x0, B.z0, B.z1, C.roofA + 0.4, 'over').y0 = C.roofA - 0.6;
  // the concession counter, the usher's podium, the benches, the box office booth out front
  const K = C.counter;
  box(K.x0, K.x1, K.z0, K.z1, FY + K.h, 'solid');
  box(C.podium.x - 0.3, C.podium.x + 0.3, C.podium.z - 0.35, C.podium.z + 0.35, FY + 1.1, 'solid');
  for (const [bx, bz] of C.benches) box(bx - 1.1, bx + 1.1, bz - 0.3, bz + 0.3, FY + 0.48, 'solid');
  const O = C.booth2;
  box(O.x0, O.x1, O.z0, O.z1, CURB + O.h, 'bldg');
  // the doors: open in business hours (04u swings them, 10zk says when), a wall when they're shut
  C.doorBoxes = C.doors.map(([g0, g1]) => { const d = box(fx0 - 0.12, B.x1, g0, g1, dh, 'door'); d.dead = true; return d; });
  // the screen's stage in front of the screen (a low step) and the front rail
  box(A.x0, A.x0 + 1.2, C.screen.z0 - 0.5, C.screen.z1 + 0.5, FY + 0.5, 'solid');
  // the floors: the tiers (each row on its own step up), the cross aisle along the top, the side and middle aisles
  // as stairs, and the stairs at the ends of the corridors up to the top
  const R = C.rows, top = FY + R * C.rise;
  for (let r = 1; r < R; r++) City.slabs.push({ x0: C.row0 + r * C.rowD, x1: C.row0 + (r + 1) * C.rowD, z0: A.z0, z1: A.z1, y: FY + r * C.rise, cinema: true });
  City.slabs.push({ x0: C.topX[0], x1: A.x1, z0: A.z0, z1: A.z1, y: top, cinema: true });
  for (const [z0, z1] of C.aisles) City.slabs.push({ x0: C.row0, x1: C.topX[0], z0, z1, ya: FY, yb: top, axis: 'x', cinema: true });
  // (where it drops away at the front of a tier: no rail, but the step's a step; the back wall of each tier is
  // drawn by 04u, and the faces between tiers keep you from walking into them from below)
  for (let r = 1; r <= R; r++) {
    const x = C.row0 + r * C.rowD, y = FY + r * C.rise;
    box(x - 0.02, x + 0.02, C.aisles[0][1], C.aisles[1][0], y, 'solid'); box(x - 0.02, x + 0.02, C.aisles[1][1], C.aisles[2][0], y, 'solid');
  }
  // the seats' backs, row by row (you go along a row in front of them, and up and down the aisles)
  for (let r = 0; r < R; r++) for (const [z0, z1] of C.blocks) { const x = C.row0 + r * C.rowD; box(x + 0.96, x + 1.16, z0 + 0.02, z1 - 0.02, FY + r * C.rise + 0.95, 'solid'); }
  // the seats: every one of them (the people sit in them; you get one with your ticket)
  C.seats.length = 0;
  for (let r = 0; r < R; r++) for (let b = 0; b < 2; b++) for (let n = 0; n < 14; n++) C.seats.push(cinemaSeat(r, b, n));
  // places: out front, at the booth, in the lobby (at the counter, by the usher), the corridors' ends, the top
  C.places = {
    front: { x: 787.6, z: 440, h: -Math.PI / 2 }, booth: { x: 786.4, z: 440, h: -Math.PI / 2 },
    inside: { x: 776.5, z: 440, h: -Math.PI / 2 }, order: { x: 762.9, z: 440, h: -Math.PI / 2 }, order2: { x: 762.9, z: 437.0, h: -Math.PI / 2 },
    usher: { x: 761.3, z: 430.7, h: Math.PI / 2 }, staff: { x: 760.45, z: 440, h: Math.PI / 2 }, staff2: { x: 760.45, z: 437.0, h: Math.PI / 2 },
    ticket: { x: 762.4, z: 429.6 }, corN: { x: 757.5, z: 428.0 }, corS: { x: 757.5, z: 452.0 }, inN: { x: 741.3, z: 428.0 }, inS: { x: 741.3, z: 452.0 },
    front0: { x: 742.5, z: 431.2 }, front1: { x: 742.5, z: 448.8 }, out: { x: 766, z: 449.5 }, door0: { x: 778.6, z: 433 }, door1: { x: 778.6, z: 447 },
  };
  // the plazas either side (trees in planters, benches) and the service alley behind
  const Rn = mulberry32(9501);
  for (const [tx, tz] of [[742, 418.5], [756, 418.5], [770, 418.5], [742, 461.5], [756, 461.5], [770, 461.5]]) {
    const t = { x: tx + (Rn() - 0.5) * 1.5, z: tz + (Rn() - 0.5) * 1.5, s: 0.9 + Rn() * 0.3, kind: 0, rot: Rn() * TAU };
    City.trees.push(t); City.circles.push({ x: t.x, z: t.z, r: 0.45 * t.s, h: 6, kind: 'tree', ref: t });
  }
  C.plaza = [];
  for (const [bx, bz, rot] of [[749, 422.6, Math.PI], [763, 422.6, Math.PI], [749, 457.4, 0], [763, 457.4, 0]]) {
    const s = { x: bx, z: bz, kind: 'bench', rot, alive: true, t: 0 };
    City.small.push(s); s.col = { x: bx, z: bz, r: 0.8, h: 1, kind: 'prop', ref: s }; City.circles.push(s.col); C.plaza.push(s);
  }
  City.places.cinema = { x: C.places.front.x, z: C.places.front.z, h: C.places.front.h, name: C.name };
}
