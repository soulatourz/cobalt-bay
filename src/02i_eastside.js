// ============================================================
// The east side: four columns of new city past the old docks, laid out after everything else (each block with its
// own random stream, so the old city comes out exactly as before).
//  - Crescent Hill (rows 0-2): big houses behind walls and hedges (genRichBlock, as in the hills of Northridge).
//  - Eastgate (rows 3-7): the new business district. Glass towers on stone podiums with shops along the street,
//    plazas with trees and benches, and in the middle of it the stadium, on four blocks with the crossing taken out.
//  - Harbor Point (rows 8-11, the west two columns): apartments by the water, pools and palms.
//  - The new docks (rows 8-11, the east two): warehouses and stacked containers by the new quay.
// ============================================================
function genEastgateBlock(bi, bj, x0, x1, z0, z1, key, H) {
  const R = H.rnd, rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1)), rp = a => a[Math.floor(R() * a.length)];
  // a tower on its podium: stone at street level with shopfronts, glass above, setbacks near the top
  const tower = (tx0, tx1, tz0, tz1, h) => {
    const tiers = [{ x0: tx0, x1: tx1, z0: tz0, z1: tz1, y0: 0, y1: h }];
    if (h > 80 && Math.min(tx1 - tx0, tz1 - tz0) > 22) {
      tiers[0].y1 = Math.round(h * 0.6);
      tiers.push({ x0: tx0 + 2.5, x1: tx1 - 2.5, z0: tz0 + 2.5, z1: tz1 - 2.5, y0: tiers[0].y1, y1: Math.round(h * 0.84) });
      tiers.push({ x0: tx0 + 5.5, x1: tx1 - 5.5, z0: tz0 + 5.5, z1: tz1 - 5.5, y0: tiers[1].y1, y1: h });
    }
    H.building({ x0: tx0, x1: tx1, z0: tz0, z1: tz1, h, mat: 'glass', color: rp(['#4f7392', '#45667e', '#2f4a62', '#6b8796', '#3a5a74', '#5a7486', '#8a9aa6']), tiers, store: true, roof: '#3a3f47' }, R);
  };
  const podium = (px0, px1, pz0, pz1) => H.building({ x0: px0, x1: px1, z0: pz0, z1: pz1, h: 4.5 + ri(1, 2) * 3.4, mat: 'brick', color: rp(['#e6dccf', '#d8cdbb', '#cfc6b6', '#ece4d6', '#c4b8a4']), store: true }, R);
  const plazaTrees = (n, ax0, ax1, az0, az1) => { for (let k = 0; k < n; k++) H.tree(rr(ax0, ax1), rr(az0, az1), rr(0.8, 1.05), 0, R); };
  const v = R();
  if (v < 0.34) {
    // one tall tower set back behind a plaza, a row of shops along the far side
    const s = rr(26, 32), cx = (x0 + x1) / 2 + rr(-3, 3), cz = z0 + 4 + s / 2 + rr(0, 4);
    tower(cx - s / 2, cx + s / 2, cz - s / 2, cz + s / 2, rr(110, 190));
    podium(x0 + 1, x1 - 1, z1 - rr(12, 15), z1 - 1);
    plazaTrees(4, x0 + 3, x1 - 3, cz + s / 2 + 2, z1 - 17);
    H.small(x0 + 8, cz + s / 2 + 4, 'bench'); H.small(x1 - 8, cz + s / 2 + 4, 'bench');
  } else if (v < 0.62) {
    // two towers side by side over a shared podium
    const mid = (x0 + x1) / 2, gap = 7;
    podium(x0 + 1, x1 - 1, z0 + 1, z0 + rr(10, 13));
    tower(x0 + 2, mid - gap / 2, z0 + rr(14, 18), z1 - rr(3, 8), rr(70, 150));
    tower(mid + gap / 2, x1 - 2, z0 + rr(14, 18), z1 - rr(3, 8), rr(60, 130));
  } else if (v < 0.84) {
    // an office slab and a low annex with shops, trees between
    const north = R() < 0.5, d = rr(20, 26);
    if (north) { tower(x0 + 2, x1 - 2, z0 + 2, z0 + 2 + d, rr(45, 85)); podium(x0 + 1, x0 + rr(26, 34), z1 - rr(14, 18), z1 - 1); plazaTrees(3, x0 + 36, x1 - 4, z1 - 16, z1 - 4); }
    else { tower(x0 + 2, x1 - 2, z1 - 2 - d, z1 - 2, rr(45, 85)); podium(x1 - rr(26, 34), x1 - 1, z0 + 1, z0 + rr(14, 18)); plazaTrees(3, x0 + 4, x1 - 36, z0 + 4, z0 + 16); }
  } else {
    // a garden plaza with a café pavilion, a slim tower on one corner
    const s = rr(20, 24);
    tower(x1 - 2 - s, x1 - 2, z0 + 2, z0 + 2 + s, rr(90, 160));
    podium(x0 + 6, x0 + 24, z1 - 18, z1 - 6);
    plazaTrees(8, x0 + 3, x1 - s - 6, z0 + 4, z1 - 22);
    for (const [bx, bz] of [[x0 + 10, z0 + 10], [x0 + 20, z0 + 26], [x0 + 32, z0 + 14]]) H.small(bx, bz, 'bench');
  }
}
// apartments by the water: two mid-rise blocks or a long one, pastel stucco, a pool and palms
function genHarborBlock(bi, bj, x0, x1, z0, z1, key, H) {
  const R = H.rnd, rr = (a, b) => a + R() * (b - a), rp = a => a[Math.floor(R() * a.length)];
  const paint = () => rp(['#f2efe6', '#f5e3c8', '#e8f0ef', '#f3d6cf', '#dde8f0', '#f0e6b8', '#d7ece3', '#e9d8c8']);
  const pools = [];
  if (R() < 0.5) {
    const w = rr(34, 44), dd = rr(15, 19), cx = (x0 + x1) / 2 + rr(-3, 3), cz = z0 + 4 + dd / 2;
    H.building({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - dd / 2, z1: cz + dd / 2, h: rr(18, 42), mat: 'brick', color: paint(), store: true }, R);
    const pz = cz + dd / 2 + 4;
    if (pz + 7 < z1 - 3) { const pl = { x0: cx - 9, x1: cx + 9, z0: pz, z1: pz + 7 }; City.pools.push(pl); pools.push(pl); }
  } else {
    H.building({ x0: x0 + 2, x1: x0 + rr(22, 26), z0: z0 + 2, z1: z1 - rr(12, 18), h: rr(14, 34), mat: 'brick', color: paint(), store: true }, R);
    H.building({ x0: x1 - rr(22, 26), x1: x1 - 2, z0: z0 + rr(12, 18), z1: z1 - 2, h: rr(14, 34), mat: 'brick', color: paint(), store: true }, R);
  }
  // palms where there's room
  const nb = City.bldg.length;
  for (let k = 0, n = 3 + Math.floor(R() * 4); k < n; k++) {
    const px = rr(x0 + 2, x1 - 2), pz = rr(z0 + 2, z1 - 2);
    let clear = true;
    for (let i = Math.max(0, nb - 2); i < nb; i++) { const b = City.bldg[i]; if (px > b.x0 - 2 && px < b.x1 + 2 && pz > b.z0 - 2 && pz < b.z1 + 2) clear = false; }
    for (const pl of pools) if (px > pl.x0 - 1.5 && px < pl.x1 + 1.5 && pz > pl.z0 - 1.5 && pz < pl.z1 + 1.5) clear = false;
    if (clear) H.tree(px, pz, rr(0.95, 1.25), 1, R);
  }
}
// the new docks: a warehouse along one side, containers stacked in rows
function genDockBlock(bi, bj, x0, x1, z0, z1, key, H) {
  const R = H.rnd, rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1)), rp = a => a[Math.floor(R() * a.length)];
  const sd = rr(17, 22);
  H.building({ x0: x0 + 1, x1: x1 - 1, z0: z0 + 1, z1: z0 + 1 + sd, h: rr(8, 12), mat: 'ware', color: rp(PAL.ware) }, R);
  for (const cz of [z0 + sd + 8, z1 - 6]) {
    let cx = x0 + 2 + rr(0, 3);
    while (cx < x1 - 13) {
      const len = R() < 0.5 ? 12.2 : 6.06, stack = ri(1, 3);
      for (let s = 0; s < stack; s++) City.containers.push({ x: cx + len / 2, z: cz, y: s * 2.6, rot: 0, len, color: hex(rp(PAL.box)) });
      H.box(cx, cx + len, cz - 1.25, cz + 1.25, stack * 2.6, 'container');
      cx += len + rr(4, 8);
    }
  }
}

// ---------- the stadium (the Eastgate superblock): a bowl of stands round a pitch ----------
// The bowl is a rounded rectangle: the pitch's edge (STADIUM.in) and the stands rising 22 m deep to the outer wall,
// open at four tunnels at ground level, one in the middle of each side. Floodlight masts at the corners.
const STADIUM = {
  name: 'EASTGATE STADIUM',
  cx: 16 * 80, cz: 6 * 80,
  in: { hx: 40, hz: 27, r: 12 },          // the pitch's surround (half sizes, corner radius)
  depth: 22, rise: 20, wallH: 24,        // how far the stands reach out, how high they climb, the outer wall
  tunnel: 6,                             // the width of each way in
  pitch: { hx: 34, hz: 22 },             // the playing field itself
  masts: [],
};
// a point on the rounded rectangle offset outward by `off` from the pitch's surround, at parameter t (0..1 round)
function stadiumEdge(t, off) {
  const S = STADIUM.in, hx = S.hx - S.r, hz = S.hz - S.r, r = S.r + off;
  const L = [2 * hx, Math.PI / 2 * r, 2 * hz, Math.PI / 2 * r, 2 * hx, Math.PI / 2 * r, 2 * hz, Math.PI / 2 * r];
  const tot = L.reduce((a, b) => a + b, 0);
  let s = (((t % 1) + 1) % 1) * tot, k = 0;
  while (s > L[k]) { s -= L[k]; k = (k + 1) % 8; }
  const cx = STADIUM.cx, cz = STADIUM.cz;
  // counter-clockwise seen from above (+x east, +z south): along the south side heading east, then round
  switch (k) {
    case 0: return { x: cx - hx + s, z: cz + hz + r, nx: 0, nz: 1 };
    case 1: { const a = s / r; return { x: cx + hx + Math.sin(a) * r, z: cz + hz + Math.cos(a) * r, nx: Math.sin(a), nz: Math.cos(a) }; }
    case 2: return { x: cx + hx + r, z: cz + hz - s, nx: 1, nz: 0 };
    case 3: { const a = Math.PI / 2 + s / r; return { x: cx + hx + Math.sin(a) * r, z: cz - hz + Math.cos(a) * r, nx: Math.sin(a), nz: Math.cos(a) }; }
    case 4: return { x: cx + hx - s, z: cz - hz - r, nx: 0, nz: -1 };
    case 5: { const a = Math.PI + s / r; return { x: cx - hx + Math.sin(a) * r, z: cz - hz + Math.cos(a) * r, nx: Math.sin(a), nz: Math.cos(a) }; }
    case 6: return { x: cx - hx - r, z: cz - hz + s, nx: -1, nz: 0 };
    default: { const a = Math.PI * 1.5 + s / r; return { x: cx - hx + Math.sin(a) * r, z: cz + hz + Math.cos(a) * r, nx: Math.sin(a), nz: Math.cos(a) }; }
  }
}
// the bowl as a ring of stations: along each straight side every ~3 m (with stations exactly at the tunnel's
// edges), round each corner every 11.25 degrees. stadiumAt(st, off) is where a station is at a distance `off` out
// from the pitch's surround, so a quad between two stations at two distances lines up at every distance.
function stadiumStations() {
  if (STADIUM.stations) return STADIUM.stations;
  const S = STADIUM.in, hx = S.hx - S.r, hz = S.hz - S.r, hw = STADIUM.tunnel / 2, L = [];
  const side = (n, half) => {
    const u = new Set([-half, half, -hw, hw]);
    for (let k = 1; k < Math.round(2 * half / 3); k++) u.add(-half + k * 2 * half / Math.round(2 * half / 3));
    return [...u].filter(v => v >= -half && v < half && !(v > -hw && v < hw)).concat([-hw]).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
  };
  // south side west to east, SE corner, east side south to north, NE corner, north side east to west, NW, west, SW
  for (const v of side(0, hx)) L.push({ k: 0, v, tun: v === -hw });
  for (let i = 0; i < 8; i++) L.push({ k: 1, v: i / 8 * Math.PI / 2 });
  for (const v of side(2, hz)) L.push({ k: 2, v, tun: v === -hw });
  for (let i = 0; i < 8; i++) L.push({ k: 3, v: Math.PI / 2 + i / 8 * Math.PI / 2 });
  for (const v of side(4, hx)) L.push({ k: 4, v, tun: v === -hw });
  for (let i = 0; i < 8; i++) L.push({ k: 5, v: Math.PI + i / 8 * Math.PI / 2 });
  for (const v of side(6, hz)) L.push({ k: 6, v, tun: v === -hw });
  for (let i = 0; i < 8; i++) L.push({ k: 7, v: Math.PI * 1.5 + i / 8 * Math.PI / 2 });
  return (STADIUM.stations = L);
}
function stadiumAt(st, off) {
  const S = STADIUM, I = S.in, hx = I.hx - I.r, hz = I.hz - I.r, r = I.r + off, cx = S.cx, cz = S.cz, v = st.v;
  switch (st.k) {
    case 0: return { x: cx + v, z: cz + hz + r, nx: 0, nz: 1 };
    case 2: return { x: cx + hx + r, z: cz - v, nx: 1, nz: 0 };
    case 4: return { x: cx - v, z: cz - hz - r, nx: 0, nz: -1 };
    case 6: return { x: cx - hx - r, z: cz + v, nx: -1, nz: 0 };
    default: {
      const ox = st.k === 1 || st.k === 3 ? hx : -hx, oz = st.k === 1 || st.k === 7 ? hz : -hz;
      return { x: cx + ox + Math.sin(v) * r, z: cz + oz + Math.cos(v) * r, nx: Math.sin(v), nz: Math.cos(v) };
    }
  }
}
// the four tunnels, through the middle of each side: where they meet the pitch's surround, and their direction out
function stadiumTunnels() {
  const S = STADIUM;
  return [{ x: S.cx, z: S.cz + S.in.hz, nx: 0, nz: 1 }, { x: S.cx + S.in.hx, z: S.cz, nx: 1, nz: 0 }, { x: S.cx, z: S.cz - S.in.hz, nx: 0, nz: -1 }, { x: S.cx - S.in.hx, z: S.cz, nx: -1, nz: 0 }];
}
// is (x, z) in one of the tunnels' corridors (half width w), out in the stands?
function inStadiumTunnel(x, z, w) {
  const S = STADIUM;
  return (Math.abs(x - S.cx) < w && Math.abs(z - S.cz) > S.in.hz - 1) || (Math.abs(z - S.cz) < w && Math.abs(x - S.cx) > S.in.hx - 1);
}
function inStadiumBowl(x, z) { const S = STADIUM; return Math.abs(x - S.cx) < S.in.hx + S.depth + 1 && Math.abs(z - S.cz) < S.in.hz + S.depth + 1; }
function stadiumLayout() {
  const S = STADIUM, N = 110, R = 3.4;
  const box = (x0, x1, z0, z1, h, kind = 'bldg', y0) => { const b = { x0, x1, z0, z1, h, kind }; if (y0 !== undefined) b.y0 = y0; City.boxes.push(b); return b; };
  // the stands and the outer wall as a chain of solid circles round the bowl (the pitch inside stays open),
  // leaving the four tunnels clear
  for (let k = 0; k < N; k++) for (const off of [3, 9, 15, 20]) {
    const p = stadiumEdge((k + 0.5) / N, off);
    if (inStadiumTunnel(p.x, p.z, S.tunnel / 2 + R + 0.2)) continue;
    City.circles.push({ x: p.x, z: p.z, r: R, h: CURB + 2 + (off / S.depth) * S.rise, kind: 'bldg', ref: null });
  }
  // the tunnels' side walls
  for (const T of stadiumTunnels()) {
    const ax = -T.nz, az = T.nx, hw = S.tunnel / 2, x0 = T.x, z0 = T.z, x1 = T.x + T.nx * (S.depth + 1), z1 = T.z + T.nz * (S.depth + 1);
    for (const sd of [-1, 1]) {
      const sx = ax * (hw + 0.3) * sd, sz = az * (hw + 0.3) * sd;
      box(Math.min(x0, x1) + sx - 0.3, Math.max(x0, x1) + sx + 0.3, Math.min(z0, z1) + sz - 0.3, Math.max(z0, z1) + sz + 0.3, CURB + S.rise, 'bldg');
    }
  }
  // the floodlight masts at the four corners, outside the bowl
  S.masts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => ({ x: S.cx + sx * (S.in.hx + S.depth - 2), z: S.cz + sz * (S.in.hz + S.depth - 2), h: 46 }));
  for (const m of S.masts) City.circles.push({ x: m.x, z: m.z, r: 0.9, h: m.h, kind: 'solid', ref: null });
  City.places.stadium = { x: S.cx, z: S.cz + S.in.hz + S.depth + 8, h: Math.PI };
}
