// ============================================================
// Beacon Pier: the old timber pier off the beach west of the lighthouse jetty, made over as an amusement pier. From
// the promenade an approach runs out over the sand, up a gentle ramp, to the deck: a big timber platform out over the
// water. Where you come out onto it, the food stands; down the west side the midway (the game booths, the high
// striker, the cotton candy); on the east side the carousel in its pavilion and the swing ride; the Ferris wheel at
// the far end, its face to the city; benches along the rails, people fishing off the end, the lighthouse beyond.
// The deck is ground (groundBase gives its height), so everyone stands on it; its edges are rails, and under them a
// skirt down to the sea floor keeps swimmers, boats and people on the sand from getting under it. Pure layout data
// and collision here: 04y_pier.js draws it, 10zo_pier.js runs it.
// ============================================================
const PIER = {
  name: 'BEACON PIER',
  y: 1.0, railH: 1.1,
  // the approach from the promenade (up a ramp to the deck's height by rampZ), the deck
  ap: { x0: 824.5, x1: 838.5, z0: 990.0, rampZ: 1000.0 },
  d: { x0: 804.0, x1: 859.0, z0: 1006.0, z1: 1084.0 },
  // the Ferris wheel: its face to the city (the axle runs north-south); the hub's height over the deck, the radius
  // the gondolas hang from, how many; the pen round its foot (the way in on its north side)
  wheel: { x: 831.5, z: 1070.0, hub: 17.5, r: 15.0, n: 20, pen: { x0: 822.0, x1: 841.0, z0: 1066.0, z1: 1074.0 } },
  // the carousel (the platform's radius, the fence round it, the gate on the west side), the swing ride
  carousel: { x: 846.0, z: 1036.0, r: 7.2, fence: 8.6 },
  swings: { x: 848.5, z: 1058.5, fence: 9.0, n: 24 },
  // the game booths down the west side (their counters face the midway), the high striker
  booths: [
    { id: 'rings', x0: 804.2, x1: 811.0, z0: 1025.0, z1: 1031.0 },
    { id: 'hoops', x0: 804.2, x1: 811.0, z0: 1033.0, z1: 1039.0 },
  ],
  striker: { x: 806.4, z: 1043.2 },
  // the food stands (face: the counter on the east side (1) or the west (-1))
  stands: [
    { id: 'corndog', x0: 804.2, x1: 811.2, z0: 1010.0, z1: 1015.0, face: 1 },
    { id: 'funnel', x0: 851.8, x1: 858.8, z0: 1010.0, z1: 1015.0, face: -1 },
    { id: 'cotton', x0: 804.2, x1: 810.4, z0: 1047.5, z1: 1052.5, face: 1 },
  ],
  places: {}, lamps: [], benches: [], fish: [], nodes: [], edges: [], spots: [],
};
// the deck's height here (undefined: not on the pier)
function pierDeckY(x, z) {
  if (z <= 990.0 || z >= 1084.0 || x <= 804.0 || x >= 859.0) return undefined;
  const D = PIER.d, A = PIER.ap;
  if (z > D.z0) return PIER.y;
  if (x > A.x0 && x < A.x1) return z >= A.rampZ ? PIER.y : CURB + (PIER.y - CURB) * (z - A.z0) / (A.rampZ - A.z0);
  return undefined;
}
const onPier = (x, z) => pierDeckY(x, z) !== undefined;
// near enough to see it all going on (the people, the rides' riders)
const nearPier = (x, z, m = 0) => x > PIER.d.x0 - 60 - m && x < PIER.d.x1 + 60 + m && z > 950 - m && z < PIER.d.z1 + 60 + m;

function pierLayout() {
  const S = PIER, D = S.d, A = S.ap, Y = S.y, top = Y + S.railH;
  const box = (a, b, c, d, h, kind = 'solid', y0) => { const o = { x0: a, x1: b, z0: c, z1: d, h, kind }; if (y0 !== undefined) o.y0 = y0; City.boxes.push(o); return o; };
  const circ = (x, z, r, h, kind = 'solid') => { const c = { x, z, r, h, kind, ref: null }; City.circles.push(c); return c; };
  // ----- the sea line west of the jetty: cut where the pier crosses it (a piece left between the deck and the
  // jetty) -----
  const sl = City.boxes.find(b => b.sea && b.z0 === WALL_BEACH);
  if (sl) { sl.x1 = D.x0 - 0.2; const o = box(D.x1 + 0.2, JX0 - 4, WALL_BEACH, WALL_BEACH + 4, 50, 'wall'); o.sea = true; }
  // ----- the rails, with the skirt under them down to the sea floor -----
  const sk = -14;
  box(A.x0 - 0.16, A.x0 + 0.06, A.z0 + 0.3, D.z0 + 0.2, top, 'solid', sk); box(A.x1 - 0.06, A.x1 + 0.16, A.z0 + 0.3, D.z0 + 0.2, top, 'solid', sk);
  box(D.x0 - 0.12, A.x0 + 0.06, D.z0 - 0.12, D.z0 + 0.1, top, 'solid', sk); box(A.x1 - 0.06, D.x1 + 0.12, D.z0 - 0.12, D.z0 + 0.1, top, 'solid', sk);
  box(D.x0 - 0.12, D.x0 + 0.1, D.z0, D.z1, top, 'solid', sk); box(D.x1 - 0.1, D.x1 + 0.12, D.z0, D.z1, top, 'solid', sk);
  box(D.x0, D.x1, D.z1 - 0.1, D.z1 + 0.12, top, 'solid', sk);
  // (the bollards across the way on: people through, not cars)
  S.bollards = [];
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const x = (A.x0 + A.x1) / 2 + s * (0.75 + k * 1.6); S.bollards.push(x); circ(x, A.z0 + 0.6, 0.13, CURB + 0.95); }
  // ----- the booths, the stands, the high striker -----
  // (walls round them, so the people who work in them can stand inside; a counter across the booths' open fronts)
  for (const B of S.booths) { box(B.x0, B.x0 + 0.2, B.z0, B.z1, Y + 3.4, 'bldg'); box(B.x0, B.x1, B.z0, B.z0 + 0.15, Y + 3.4, 'bldg'); box(B.x0, B.x1, B.z1 - 0.15, B.z1, Y + 3.4, 'bldg'); box(B.x1 - 0.55, B.x1, B.z0, B.z1, Y + 1.12, 'solid'); }
  for (const T of S.stands) { box(T.x0, T.x0 + 0.15, T.z0, T.z1, Y + 3.0, 'bldg'); box(T.x1 - 0.15, T.x1, T.z0, T.z1, Y + 3.0, 'bldg'); box(T.x0, T.x1, T.z0, T.z0 + 0.15, Y + 3.0, 'bldg'); box(T.x0, T.x1, T.z1 - 0.15, T.z1, Y + 3.0, 'bldg'); }
  // (their roofs: whoever's inside is out of the rain)
  for (const B of S.booths) box(B.x0, B.x1, B.z0, B.z1, Y + 3.3, 'over', Y + 3.1);
  for (const T of S.stands) box(T.x0, T.x1, T.z0, T.z1, Y + 2.86, 'over', Y + 2.7);
  const K = S.striker;
  box(K.x - 0.65, K.x + 0.65, K.z - 0.65, K.z + 0.65, Y + 7.4, 'solid');
  // ----- the rides: the carousel and the swings behind their fences, the wheel's pen -----
  const Cr = S.carousel, Sw = S.swings, Wh = S.wheel, Pn = Wh.pen;
  circ(Cr.x, Cr.z, Cr.fence, Y + 1.1); circ(Sw.x, Sw.z, Sw.fence, Y + 1.1);
  box(Pn.x0, Pn.x1, Pn.z0, Pn.z1, Y + 1.1, 'solid');
  // (the wheel's legs come down outside the pen at each end)
  for (const sx of [-1, 1]) for (const dz of [-3.2, 3.2]) circ(Wh.x + sx * 9.6, Wh.z + dz, 0.45, Y + 6);
  // ----- benches: along the north rail looking back at the beach, in the midway, along the rails at the far end -----
  const bench = (x, z, rot) => { const s = { x, z, kind: 'bench', rot, alive: true, t: 0, pier: true }; City.small.push(s); s.col = circ(x, z, 0.8, Y + 1, 'prop'); s.col.ref = s; S.benches.push(s); };
  for (const x of [813.5, 819.5, 844.0, 849.0]) bench(x, D.z0 + 0.75, Math.PI);
  for (const z of [1027.0, 1035.0]) bench(819.4, z, -Math.PI / 2);
  for (const z of [1031.0, 1041.0]) bench(830.8, z, Math.PI / 2);
  for (const z of [1058.0, 1064.5, 1071.0, 1077.5]) bench(D.x0 + 0.75, z, -Math.PI / 2);
  for (const x of [811.0, 819.0, 844.0, 852.0]) bench(x, D.z1 - 0.75, 0);
  for (const z of [1072.0, 1078.5]) bench(D.x1 - 0.75, z, Math.PI / 2);
  // ----- lamps: globes on posts along the rails (lit like the street's, drawn by 04y) -----
  const lamp = (x, z) => { const l = { x, z, h: 0, globe: true }; S.lamps.push(l); City.lamps.push(l); circ(x, z, 0.16, Y + 4.2, 'solid'); };
  for (const z of [1012.0, 1024.0, 1046.0, 1058.0, 1070.0, 1081.5]) lamp(D.x0 + 0.3, z);
  for (const z of [1012.0, 1024.0, 1046.0, 1070.0, 1081.5]) lamp(D.x1 - 0.3, z);
  for (const x of [815.0, 826.0, 837.0, 848.0]) lamp(x, D.z1 - 0.3);
  for (const x of [A.x0 + 0.3, A.x1 - 0.3]) lamp(x, 996.0);
  // (the poles the festoons hang from, down the middle, have a globe each: they light the midway)
  for (const [x, z] of [[826.0, 1016.0], [826.0, 1029.0], [826.0, 1043.0], [826.0, 1055.5]]) { const l = { x, z, h: 0, globe: true, high: true }; S.lamps.push(l); City.lamps.push(l); circ(x, z, 0.14, Y + 5.7, 'solid'); }
  // ----- where things happen -----
  const L = S.places, hW = -Math.PI / 2, hE = Math.PI / 2;
  Object.assign(L, {
    arch: { x: (A.x0 + A.x1) / 2, z: A.z0 - 1.2, h: 0 }, entry: { x: (A.x0 + A.x1) / 2, z: D.z0 + 2.0, h: 0 },
    wheelGate: { x: Wh.x, z: Pn.z0 - 0.6, h: 0 }, wheelOp: { x: Wh.x + 3.6, z: Pn.z0 - 1.0, h: hW },
    carouselGate: { x: Cr.x - Cr.fence - 0.6, z: Cr.z, h: hE }, carouselOp: { x: Cr.x - Cr.fence - 0.7, z: Cr.z - 2.4, h: hE },
    swingGate: { x: Sw.x - Sw.fence - 0.6, z: Sw.z, h: hE }, swingOp: { x: Sw.x - Sw.fence - 0.7, z: Sw.z - 2.4, h: hE },
    rings: { x: 811.6, z: 1028.0, h: hW }, ringsOp: { x: 809.9, z: 1030.25, h: hE },
    hoops: { x: 811.6, z: 1036.0, h: hW }, hoopsOp: { x: 809.9, z: 1038.25, h: hE },
    striker: { x: K.x + 2.15, z: K.z, h: hW }, strikerOp: { x: K.x + 1.7, z: K.z + 2.1, h: -Math.PI * 0.75 },
    corndog: { x: 811.8, z: 1012.5, h: hW }, corndogOp: { x: 809.8, z: 1012.5, h: hE },
    funnel: { x: 851.2, z: 1012.5, h: hE }, funnelOp: { x: 853.2, z: 1012.5, h: hW },
    cotton: { x: 811.0, z: 1050.0, h: hW }, cottonOp: { x: 808.9, z: 1050.0, h: hE },
  });
  // the people fishing off the end
  S.fish = [{ x: 807.0, z: D.z1 - 0.62, h: 0 }, { x: 815.0, z: D.z1 - 0.62, h: 0 }, { x: 847.8, z: D.z1 - 0.62, h: 0 }, { x: 856.0, z: D.z1 - 0.62, h: 0 }, { x: D.x0 + 0.62, z: 1083.0 - 9.5, h: hW }];
  // ----- the ways people walk about the deck (a little graph) and the spots they stop at -----
  S.nodes = [
    [831.5, 992.0], [831.5, 1008.5], [817.0, 1012.0], [846.0, 1012.0], [817.0, 1021.0], [829.0, 1021.0], [814.6, 1028.0], [814.6, 1036.0],
    [813.4, 1043.2], [814.0, 1050.0], [829.0, 1036.0], [835.8, 1036.0], [829.0, 1050.0], [837.0, 1058.5], [831.5, 1062.6], [816.5, 1060.0],
    [815.5, 1070.0], [815.5, 1079.5], [831.5, 1079.5], [846.0, 1078.5], [855.0, 1072.0], [842.6, 1069.5], [845.0, 1024.0],
  ];
  S.edges = [[0, 1], [1, 2], [1, 3], [1, 5], [2, 4], [3, 22], [4, 5], [4, 6], [5, 10], [5, 22], [6, 7], [7, 8], [8, 9], [7, 10], [10, 11], [10, 12], [9, 12], [9, 15],
    [12, 13], [12, 14], [12, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 20], [19, 21], [21, 14], [21, 18], [13, 14]];
  // (a spot: where to stand, which way to face, and the node it's off)
  const spot = (kind, x, z, h, n) => S.spots.push({ kind, x, z, h, n });
  spot('food', 812.4, 1011.4, hW, 2); spot('food', 812.4, 1013.6, hW, 2); spot('food', 850.6, 1011.4, hE, 3); spot('food', 850.6, 1013.6, hE, 3);
  spot('food', 811.6, 1049.0, hW, 9); spot('food', 811.6, 1051.0, hW, 9);
  spot('game', 812.4, 1026.6, hW, 6); spot('game', 812.4, 1029.6, hW, 6); spot('game', 812.4, 1034.6, hW, 7); spot('game', 812.4, 1037.4, hW, 7);
  spot('watch', 815.6, 1041.0, -Math.PI * 0.6, 8); spot('watch', 815.2, 1045.6, -Math.PI * 0.4, 8);
  spot('watch', 835.6, 1031.5, Math.PI * 0.62, 11); spot('watch', 835.6, 1040.5, Math.PI * 0.4, 11); spot('watch', 836.8, 1053.5, Math.PI * 0.7, 13);
  spot('watch', 828.6, 1062.6, Math.PI, 14); spot('watch', 834.4, 1062.6, Math.PI, 14);
  for (const z of [1061.0, 1067.5, 1074.0, 1080.0]) spot('rail', D.x0 + 0.62, z, hW, z < 1065 ? 15 : z < 1076 ? 16 : 17);
  for (const x of [809.0, 823.0, 827.5, 836.0, 840.5, 850.0]) spot('rail', x, D.z1 - 0.62, 0, x < 820 ? 17 : x < 840 ? 18 : 19);
  for (const z of [1066.0, 1075.0, 1081.0]) spot('rail', D.x1 - 0.62, z, hE, 20);
  for (const x of [808.0, 822.0, 841.0, 855.5]) spot('rail', x, D.z0 + 0.62, Math.PI, x < 820 ? 2 : x < 831 ? 1 : 3);
  City.places.funpier = { x: L.arch.x, z: L.arch.z - 1.5, h: Math.PI, name: 'Beacon Pier' };
  return S;
}
// the beach furniture where the way on comes off the promenade: the palms and the props in the way go
function pierTidy() {
  const A = PIER.ap, inZ = (x, z, m) => x > A.x0 - 2.5 - m && x < A.x1 + 2.5 + m && z > SEA_Z + HR + 2.5 && z < A.z0 + 0.5;
  const gone = new Set();
  for (const c of City.circles) if ((c.kind === 'prop' || c.kind === 'tree') && inZ(c.x, c.z, 0.4) && !(c.ref && c.ref.pier)) gone.add(c);
  if (!gone.size) return;
  const refs = new Set([...gone].map(c => c.ref).filter(Boolean));
  City.circles = City.circles.filter(c => !gone.has(c));
  City.small = City.small.filter(s => !refs.has(s)); City.trees = City.trees.filter(t => !refs.has(t));
}
