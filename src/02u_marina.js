// ============================================================
// Lighthouse Marina: the yacht harbor east of the lighthouse jetty, between it and the port. On the quay, the
// harbormaster's office with its window (boats for sale, your slips, the sunset cruise) and the Dockside Café with
// its hatch and its tables; a gangway down to the floating pontoons: a walkway along the quay with finger piers off
// it and boats in the slips between them, and the long pier out to the south where the big boats lie alongside (the
// cruise boat on its east side), the fuel pump at its end.
// The pontoons are ground (groundBase gives their deck, just above the water), walled at their edges so nobody walks
// or vaults off onto the water (to the game east of the jetty is a floor at the quay's height; only boats see water
// there: Boat.floor in 06e_moto.js). Pure layout data and collision here: 04z_marina.js draws it, 10zp_marina.js runs it.
// ============================================================
const MARINA = {
  name: 'LIGHTHOUSE MARINA',
  y: -0.32,                                           // the pontoons' deck (the water's at -0.8)
  // (the office and the café each have a hatch in their front: the opening, its sill and top over the curb, how deep)
  office: { x0: 891.0, x1: 911.0, z0: 975.0, z1: 986.0, win: 901.0, hatch: { x0: 899.8, x1: 902.2, y0: 1.05, y1: 2.45, d: 1.7 } },
  cafe: { x0: 912.0, x1: 918.0, z0: 977.0, z1: 986.0, hatch: { x0: 913.4, x1: 916.6, y0: 1.05, y1: 2.3, d: 1.6 } },
  gang: { x0: 925.0, x1: 927.6, z0: 999.2, z1: 1008.0 },   // the gangway down from the quay
  walk: { x0: 884.0, x1: 1031.0, z0: 1008.0, z1: 1010.6 }, // the walkway along the quay
  fingers: [], fw: 1.4, fz1: 1024.0,                   // the finger piers off it, south to fz1
  thead: { x0: 1031.0, x1: 1034.0, z0: 1008.0, z1: 1060.0 }, // the long pier out to the south
  slips: [], places: {}, lamps: [], parts: [], moored: [], tables: [],
};
// the finger piers every nine metres; the slips between them (a boat bow-in, its stern to the south)
for (let x = 886.0; x <= 1022.0; x += 9.0) MARINA.fingers.push(x);
// (the parts you can stand on: the walkway, the fingers, the long pier)
MARINA.parts.push(MARINA.walk);
for (const x of MARINA.fingers) MARINA.parts.push({ x0: x - MARINA.fw / 2, x1: x + MARINA.fw / 2, z0: MARINA.walk.z1 - 0.05, z1: MARINA.fz1 });
MARINA.parts.push({ x0: MARINA.thead.x0, x1: MARINA.thead.x1, z0: MARINA.thead.z0, z1: MARINA.thead.z1 });
// the deck here (undefined: not on a pontoon); the gangway slopes down from the quay
function marinaDeckY(x, z) {
  if (z < 999.0 || z > 1060.5 || x < 883.5 || x > 1034.5) return undefined;
  const G = MARINA.gang;
  if (z < G.z1 && x > G.x0 && x < G.x1) return lerp(CURB, MARINA.y, clamp((z - G.z0) / (G.z1 - G.z0), 0, 1));
  for (const p of MARINA.parts) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return MARINA.y;
  return undefined;
}
const onMarina = (x, z) => marinaDeckY(x, z) !== undefined;
const nearMarina = (x, z, m = 0) => x > 860 - m && x < 1070 + m && z > 950 - m && z < 1080 + m;
// out on the basin's water (not on a pontoon; and west of the bay's east quay, once there's land beyond it: V65)
const inMarinaWater = (x, z) => x > JX1 + 3 && z > QUAY_S + 3 && z < 1200 && (!BAY_EAST || x < BAY_QX - 3) && !onMarina(x, z);

function marinaLayout() {
  const M = MARINA, Y = M.y, G = M.gang, Wk = M.walk, T = M.thead;
  const box = (a, b, c, d, h, kind = 'solid', y0) => { const o = { x0: a, x1: b, z0: c, z1: d, h, kind }; if (y0 !== undefined) o.y0 = y0; City.boxes.push(o); return o; };
  const circ = (x, z, r, h, kind = 'solid') => { const c = { x, z, r, h, kind, ref: null }; City.circles.push(c); return c; };
  // ----- the quay's edge: open where the gangway goes down (a post at its head keeps anything on wheels off it) -----
  const qw = City.boxes.find(b => b.kind === 'wall' && b.z0 === QUAY_S && b.z1 === QUAY_S + 4 && b.x0 === JX1 && !b.sea);
  if (qw) { const x1 = qw.x1; qw.x1 = G.x0; box(G.x1, x1, QUAY_S, QUAY_S + 4, 50, 'wall'); }
  M.post = { x: (G.x0 + G.x1) / 2, z: G.z0 + 0.3 };
  circ(M.post.x, M.post.z, 0.16, CURB + 1.1, 'solid');
  // ----- the pontoons' edges: walls (invisible) round every part but where they join; too high to vault (over 1.7)
  // and under the height that stops bullets and the camera (2.2) -----
  const top = Y + 2.2, sk = -6, t = 0.12;
  box(G.x0 - t, G.x0, G.z0, G.z1 + 0.1, CURB + 1.9, 'solid', sk); box(G.x1, G.x1 + t, G.z0, G.z1 + 0.1, CURB + 1.9, 'solid', sk);
  // (the walkway: its west end; its south side between the fingers; its quay side, open where the gangway comes down)
  box(Wk.x0 - t, Wk.x0, Wk.z0 - t, Wk.z1 + t, top, 'solid', sk);
  const opens = M.fingers.map(x => [x - M.fw / 2, x + M.fw / 2]).concat([[T.x0, T.x1]]).sort((a, b) => a[0] - b[0]);
  let x = Wk.x0;
  for (const [a, b] of opens) { if (a > x) box(x, a, Wk.z1, Wk.z1 + t, top, 'solid', sk); x = Math.max(x, b); }
  box(Wk.x0, G.x0, Wk.z0 - t, Wk.z0, top, 'solid', sk); box(G.x1, T.x1 + t, Wk.z0 - t, Wk.z0, top, 'solid', sk);
  // (each finger: both sides and its end)
  for (const fx of M.fingers) {
    const a = fx - M.fw / 2, b = fx + M.fw / 2;
    box(a - t, a, Wk.z1, M.fz1, top, 'solid', sk); box(b, b + t, Wk.z1, M.fz1, top, 'solid', sk); box(a - t, b + t, M.fz1, M.fz1 + t, top, 'solid', sk);
  }
  // (the long pier: its sides and its end)
  box(T.x1, T.x1 + t, Wk.z0 - t, T.z1 + t, top, 'solid', sk); box(T.x0 - t, T.x0, Wk.z1, T.z1 + t, top, 'solid', sk); box(T.x0 - t, T.x1 + t, T.z1, T.z1 + t, top, 'solid', sk);
  // ----- what stands on the pontoons: a power post at the edge of each finger, the low lights along the walkway and
  // the long pier, the fuel pump at its end -----
  M.walkLights = [];
  for (let lx = Wk.x0 + 4.5; lx < Wk.x1; lx += 9.0) if (Math.abs(lx - (G.x0 + G.x1) / 2) > 2.0) M.walkLights.push([lx, Wk.z0 + 0.25]);
  for (let lz = 1014.0; lz < T.z1 - 4; lz += 8) M.walkLights.push([T.x0 + 0.25, lz]);
  for (const [lx, lz] of M.walkLights) circ(lx, lz, 0.12, Y + 0.5, 'solid');
  for (const fx of M.fingers) circ(fx + 0.48, 1016.0, 0.2, Y + 1.12, 'solid');
  M.pump = { x: T.x0 + 0.55, z: T.z1 - 0.5 };
  box(M.pump.x - 0.35, M.pump.x + 0.35, M.pump.z - 0.3, M.pump.z + 0.3, Y + 1.6, 'solid');
  // ----- the slips: between the fingers (the boat's middle, heading north: bow to the walkway) -----
  M.slips.length = 0;
  for (let i = 0; i < M.fingers.length - 1; i++) {
    const cx = (M.fingers[i] + M.fingers[i + 1]) / 2;
    M.slips.push({ i, x: cx, z: (Wk.z1 + M.fz1) / 2 + 1.2, h: Math.PI, w: 9.0 - M.fw, len: M.fz1 - Wk.z1, kind: 'slip' });
  }
  // (alongside the long pier: on its west side your yacht's berth (bow to the sea, so she goes straight out) and the
  // one for sale; on its east side the cruise boat, bow out too; the fuel pump at the end)
  M.berths = {
    yacht: { x: T.x0 - 3.1, z: 1046.5, h: 0, kind: 'alongside' }, west2: { x: T.x0 - 3.0, z: 1026.8, h: Math.PI, kind: 'alongside' },
    cruise: { x: T.x1 + 3.4, z: 1036.0, h: 0, kind: 'alongside' }, fuel: { x: (T.x0 + T.x1) / 2, z: T.z1 + 3.0, h: Math.PI / 2, kind: 'fuel' },
  };
  // your slips (the first three past the gangway) and the slips the boats for sale are shown in (by the office)
  // (the ways along the pontoons: the walkway, round the corner onto the long pier, out to its end)
  M.walkNodes = [[887.0, 1009.3], [926.3, 1009.3], [1032.5, 1009.3], [1032.5, 1036.0], [1032.5, 1057.5]];
  M.walkEdges = [[0, 1], [1, 2], [2, 3], [3, 4]];
  M.yours = [4, 5, 6]; M.sale = { b_fisher: 0, b_sail: 1, b_cruiser: 2 };
  // ----- the boats lying in the other slips (drawn as one mesh, 04z), the yacht for sale, one on a mooring; their
  // hulls stop other boats (a row of circles along each), as does the cruise boat at her berth -----
  const R = mulberry32(4401), kinds = ['b_fisher', 'b_sail', 'b_cruiser', 'speedboat', 'b_sail', 'b_fisher', 'b_cruiser', 'b_sail'], B = M.berths;
  M.moored.length = 0;
  M.slips.forEach((s, i) => {
    if (M.yours.includes(i)) return;
    const sale = Object.entries(M.sale).find(([, si]) => si === i);
    const type = sale ? sale[0] : kinds[Math.floor(R() * kinds.length)];
    if (!sale && R() < 0.18) return;
    const V = VTYPES[type];
    M.moored.push({ type, x: s.x, z: Wk.z1 + 1.6 + V.L / 2, h: Math.PI, col: sale ? V.colors[0] : V.colors[Math.floor(R() * V.colors.length)], slip: i, sale: !!sale });
  });
  M.moored.push({ type: 'b_yacht', x: B.west2.x, z: B.west2.z, h: B.west2.h, col: '#f3f3ef', sale: true });
  // (and one on a mooring, whose owner takes her out round the bay now and then: 10zp moves her, her hull's circles
  // are off while she's away)
  M.moored.push({ type: 'b_cruiser', x: 1004.0, z: 1045.0, h: Math.PI * 0.5, col: '#1d2c4a', buoy: true, visitor: true });
  const hull = (hx, hz, h, L, Wd, ht) => {
    const n = Math.max(2, Math.ceil(L / (Wd * 0.9))), e = (L - Wd) / 2, sh = Math.sin(h), ch = Math.cos(h), out = [];
    for (let k = 0; k < n; k++) { const o = lerp(e, -e, k / (n - 1)); out.push(circ(hx + sh * o, hz + ch * o, Wd / 2, ht, 'solid')); }
    return out;
  };
  for (const b of M.moored) { const V = VTYPES[b.type]; b.circles = hull(b.x, b.z, b.h, V.L, V.Wd, WATER_Y + (V.fb || 1) + 1.2); }
  M.belleScale = 1.12;
  hull(B.cruise.x, B.cruise.z, B.cruise.h, VTYPES.b_yacht.L * M.belleScale, VTYPES.b_yacht.Wd * M.belleScale, 2.1);
  // (and the old boat for the finale, moored by the jetty: 04c draws it)
  box(878.0, 882.0, 1058.0, 1070.0, 1.6, 'solid', -6);
  // ----- the office and the café on the quay: solid but for the recess behind each hatch, where whoever serves
  // stands; a sill across the hatch (higher than it looks, so nobody vaults in) -----
  for (const [O, ht] of [[M.office, CURB + 4.4], [M.cafe, CURB + 3.2]]) {
    const Hh = O.hatch;
    box(O.x0, Hh.x0, O.z0, O.z1, ht, 'bldg'); box(Hh.x1, O.x1, O.z0, O.z1, ht, 'bldg'); box(Hh.x0, Hh.x1, O.z0, O.z1 - Hh.d, ht, 'bldg');
    box(Hh.x0, Hh.x1, O.z1 - 0.35, O.z1, CURB + 1.8, 'solid');
  }
  // (the café's tables out on the quay)
  const C = M.cafe;
  M.tables = [[C.x0 + 1.0, C.z1 + 4.0], [C.x1 - 0.5, C.z1 + 4.6], [C.x0 + 3.0, C.z1 + 7.6]];
  for (const [tx, tz] of M.tables) circ(tx, tz, 0.42, CURB + 0.8, 'solid');
  const lamp = (lx, lz, y = CURB) => { const l = { x: lx, z: lz, h: 0, globe: y < 0 ? true : undefined }; M.lamps.push(l); City.lamps.push(l); circ(lx, lz, 0.18, (y < 0 ? Y : CURB) + 4, 'lamp').ref = l; };
  for (const lx of [918.0, 940.0, 962.0]) lamp(lx, 994.0);
  // ----- places -----
  const O = M.office, Hc = C.hatch;
  Object.assign(M.places, {
    window: { x: O.win, z: O.z1 + 0.75, h: Math.PI }, master: { x: O.win, z: O.z1 - 0.85, h: 0 },
    cafeWin: { x: (Hc.x0 + Hc.x1) / 2, z: C.z1 + 0.75, h: Math.PI }, barista: { x: (Hc.x0 + Hc.x1) / 2, z: C.z1 - 0.85, h: 0 },
    gangTop: { x: (G.x0 + G.x1) / 2, z: G.z0 - 1.2, h: 0 }, gangFoot: { x: (G.x0 + G.x1) / 2, z: Wk.z0 + 1.3, h: 0 },
    cruiseBoard: { x: T.x1 - 0.6, z: 1036.0, h: Math.PI / 2 }, deck: { x: T.x1 - 1.6, z: 1039.0, h: Math.PI / 2 },
    fuel: { x: T.x0 + 0.75, z: T.z1 - 0.6, h: 0 }, fish: { x: T.x1 - 0.55, z: T.z1 - 0.45, h: 0 },
  });
  City.places.marina = { x: O.win, z: O.z1 + 3.0, h: Math.PI, name: 'Lighthouse Marina' };
  return M;
}
// the bollard in the way of the gangway goes
function marinaTidy() {
  const G = MARINA.gang;
  City.cyls = City.cyls.filter(c => !(c.x > G.x0 - 1.0 && c.x < G.x1 + 1.0 && c.z > QUAY_S - 3 && c.z < QUAY_S));
}
