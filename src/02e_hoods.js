// ============================================================
// Neighbourhoods by money. Calder Flats, south-west of the park, is hard up: small stucco bungalows on narrow
// lots behind chain-link, two-storey walk-ups, a corner strip of liquor stores, laundromats and check cashers,
// an empty lot or two, a fenced court. The top of Northridge is money: big modern houses and Spanish villas
// set back behind garden walls and hedges, gated drives, pools out back.
// Each block draws from its own random stream (HOOD.rnd), so the rest of the city is laid out exactly as before.
// ============================================================
const WORN_PAINT = ['#d8cdb4', '#c9bfa8', '#b8b4a2', '#d4c4a8', '#a8b0a0', '#c8b8a0', '#bfc6c0', '#d0b8a8', '#e0d4bc', '#9fb0a8', '#c4a88c', '#b0a898', '#d9c9a0', '#a9b8b4'];
const RICH_PAINT = ['#f6f4ef', '#f2f0ea', '#ecebe6', '#e9e4da', '#f4efe4', '#dcdad4', '#3a3c40', '#efe9dc'];

// a fence run from a to b; gaps are [from, to] distances along it. Chain-link, wood or iron.
function fenceRun(ax, az, bx, bz, h, kind, gaps = []) {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.5) return;
  const tx = (bx - ax) / len, tz = (bz - az) / len;
  gaps = gaps.filter(g => g[1] > 0 && g[0] < len).sort((a, b) => a[0] - b[0]);
  let u = 0;
  const seg = (u0, u1) => {
    if (u1 - u0 < 0.3) return;
    const f = { ax: ax + tx * u0, az: az + tz * u0, bx: ax + tx * u1, bz: az + tz * u1, h, kind };
    City.fences.push(f);
    const t = 0.07;
    City.boxes.push({ x0: Math.min(f.ax, f.bx) - t, x1: Math.max(f.ax, f.bx) + t, z0: Math.min(f.az, f.bz) - t, z1: Math.max(f.az, f.bz) + t, h: CURB + h, kind: 'fence' });
  };
  for (const g of gaps) { seg(u, Math.max(u, g[0])); u = Math.max(u, g[1]); }
  seg(u, len);
}

function genLowBlock(bi, bj, x0, x1, z0, z1, key, H) {
  const R = H.rnd, rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1)), rp = a => a[Math.floor(R() * a.length)];
  const hex = s => parseInt(s.slice(1), 16);
  let v = R();
  if (key === '5,7' || key === '4,8') v = 0.75;   // the safehouse terrace and the gun shop stay on a shopping street
  const gi = bj * NX + bi;

  // ---- pieces ----
  const bungalow = (lx0, lx1, side) => {
    const front = side === 0 ? -1 : 1;
    const hw = rr(7.2, Math.min(9.8, lx1 - lx0 - 3.4)), hd = rr(7.4, 9.2), cx = (lx0 + lx1) / 2 + rr(-0.8, 0.8), sb = rr(4.4, 6.0);
    const hz0 = side === 0 ? z0 + sb : z1 - sb - hd;
    const doorU = hw * rr(0.3, 0.7);
    const hs = { x0: cx - hw / 2, x1: cx + hw / 2, z0: hz0, z1: hz0 + hd, wallH: 3.0, roofH: rr(1.5, 2.1), color: hex(rp(WORN_PAINT)), roof: hex('#6e6a64'), front, lot: [lx0, lx1], style: 'bungalow', wealth: 0, doorU };
    H.house(hs);
    const doorX = front > 0 ? hs.x0 + doorU : hs.x1 - doorU;
    // a driveway on the wider side, a car on most of them (often an old one)
    const gl = hs.x0 - lx0, gr = lx1 - hs.x1;
    let driveX = null;
    if (Math.max(gl, gr) > 2.9 && R() < 0.75) {
      driveX = gr > gl ? hs.x1 + gr / 2 : lx0 + gl / 2;
      if (R() < 0.75) H.parking(driveX, side === 0 ? z0 + 3.2 : z1 - 3.2, side === 0 ? Math.PI : 0, 'L', 'drive');
    }
    // chain-link (or an old wood fence) along the front, open at the walk and the drive
    if (R() < 0.75) {
      const zf = side === 0 ? z0 + 0.3 : z1 - 0.3, kind = R() < 0.8 ? 'chain' : 'wood';
      const gaps = [[doorX - lx0 - 0.75, doorX - lx0 + 0.75]];
      if (driveX !== null) gaps.push([driveX - lx0 - 1.7, driveX - lx0 + 1.7]);
      fenceRun(lx0 + 0.15, zf, lx1 - 0.15, zf, kind === 'chain' ? 1.2 : 1.05, kind, gaps);
      // and back along one side of the lot
      if (R() < 0.6) { const sx = R() < 0.5 ? lx0 + 0.15 : lx1 - 0.15; fenceRun(sx, zf, sx, side === 0 ? z0 + 22 : z1 - 22, 1.2, kind); }
    }
    // junk in some yards: a couch on the porch, tyres, a shopping cart, an old car up on blocks
    const yr = R();
    if (yr < 0.18) City.junk.push({ kind: 'couch', x: doorX + rr(-2.5, 2.5), z: side === 0 ? hs.z0 - 1.1 : hs.z1 + 1.1, h: side === 0 ? Math.PI : 0 });
    else if (yr < 0.3) City.junk.push({ kind: 'tires', x: lerp(lx0, lx1, rr(0.15, 0.85)), z: side === 0 ? z0 + rr(1.2, 3) : z1 - rr(1.2, 3), h: R() * TAU });
    else if (yr < 0.38) City.junk.push({ kind: 'cart', x: lerp(lx0, lx1, rr(0.2, 0.8)), z: side === 0 ? z0 + rr(1, 2.5) : z1 - rr(1, 2.5), h: R() * TAU });
    if (R() < 0.5) H.tree(lerp(lx0, lx1, rr(0.1, 0.9)), side === 0 ? z0 + rr(19, 26) : z1 - rr(19, 26), rr(0.8, 1.15), R() < 0.4 ? 1 : 0, R);
  };
  const emptyLot = (lx0, lx1, side, deep = 22) => {
    const lz0 = side === 0 ? z0 : z1 - deep, lz1 = side === 0 ? z0 + deep : z1;
    City.lots.push({ x0: lx0 + 0.2, x1: lx1 - 0.2, z0: lz0, z1: lz1 });
    const zf = side === 0 ? z0 + 0.3 : z1 - 0.3;
    const gu = rr(1, lx1 - lx0 - 3);
    fenceRun(lx0 + 0.15, zf, lx1 - 0.15, zf, 1.8, 'chain', R() < 0.4 ? [[gu, gu + 1.4]] : []);
    const cx = (lx0 + lx1) / 2 + rr(-3, 3), cz = (lz0 + lz1) / 2 + rr(-3, 3);
    if (R() < 0.4) { City.junk.push({ kind: 'burnt', x: cx, z: cz, h: R() * TAU }); H.circle(cx, cz, 1.6, 1.4, 'solid'); }
    for (let k = ri(2, 5); k > 0; k--) City.junk.push({ kind: rp(['bags', 'tires', 'mattress', 'bags', 'cart']), x: rr(lx0 + 1.5, lx1 - 1.5), z: rr(lz0 + 2, lz1 - 2), h: R() * TAU });
    if (R() < 0.6) H.tree(rr(lx0 + 2, lx1 - 2), rr(lz0 + 4, lz1 - 2), rr(0.75, 1.0), 0, R);
  };
  const walkup = (lx0, lx1, side) => {
    // a plain two-storey apartment block over the full depth of the lot front
    const bd = rr(13, 16), set = rr(2, 3.5);
    const bz0 = side === 0 ? z0 + set : z1 - set - bd;
    H.building({ x0: lx0 + 1.2, x1: lx1 - 1.2, z0: bz0, z1: bz0 + bd, h: 6.9, mat: 'brick', store: false, color: rp(WORN_PAINT), wealth: 0, style: 'walkup' }, R);
    const zf = side === 0 ? z0 + 0.3 : z1 - 0.3;
    if (R() < 0.5) fenceRun(lx0 + 0.15, zf, lx1 - 0.15, zf, 1.0, 'iron', [[(lx1 - lx0) / 2 - 1, (lx1 - lx0) / 2 + 1]]);
  };
  const court = (cx, cz) => {
    // a fenced half-size court with two hoops
    const w = 15.5, d = 28;
    City.courts.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 });
    const f = 0.8;
    fenceRun(cx - w / 2 - f, cz - d / 2 - f, cx + w / 2 + f, cz - d / 2 - f, 3.2, 'chain', [[w / 2 - 0.4, w / 2 + 1.6]]);
    fenceRun(cx + w / 2 + f, cz - d / 2 - f, cx + w / 2 + f, cz + d / 2 + f, 3.2, 'chain');
    fenceRun(cx + w / 2 + f, cz + d / 2 + f, cx - w / 2 - f, cz + d / 2 + f, 3.2, 'chain', [[w / 2 - 0.4, w / 2 + 1.6]]);
    fenceRun(cx - w / 2 - f, cz + d / 2 + f, cx - w / 2 - f, cz - d / 2 - f, 3.2, 'chain');
    for (const s of [-1, 1]) H.circle(cx, cz + s * (d / 2 - 0.9), 0.14, 3.6, 'solid');
    City.places.court = City.places.court || { x: cx, z: cz };
  };

  if (v < 0.6) {
    // ---- houses on both streets, backing onto a shared rear line with the power poles ----
    City.blockGround[gi] = 7;
    const n = Math.max(3, Math.floor((x1 - x0) / 13.5)), lw = (x1 - x0) / n;
    for (const side of [0, 1]) {
      for (let k = 0; k < n; k++) {
        const lx0 = x0 + k * lw, lx1 = lx0 + lw;
        const r = R();
        if (r < 0.1) { emptyLot(lx0, lx1, side); continue; }
        if (r < 0.22 && k < n - 1) { walkup(lx0, lx0 + 2 * lw, side); k++; continue; }
        bungalow(lx0, lx1, side);
      }
    }
  } else if (v < 0.86) {
    // ---- a shopping strip on both streets: one and two storeys, a lot out back ----
    City.blockGround[gi] = 0;
    const d = rr(13, 16);
    const strip = (ax0, ax1, az0, az1) => {
      const len = ax1 - ax0;
      let pos = 0;
      while (pos < len - 0.5) {
        let w = rr(10, 17); if (len - pos - w < 8) w = len - pos;
        H.building({ x0: ax0 + pos, x1: ax0 + pos + w, z0: az0, z1: az1, h: 4.5 + ri(0, 1) * 3.4, store: true, color: rp(WORN_PAINT), wealth: 0 }, R);
        pos += w;
      }
    };
    strip(x0, x1, z0, z0 + d);
    strip(x0, x1, z1 - d, z1);
    for (let px = x0 + 4; px < x1 - 3; px += 3.4) if (R() < 0.35) H.parking(px, (z0 + z1) / 2 + rr(-1, 1), R() < 0.5 ? 0 : Math.PI, 'L', 'lot');
    const dx = x0 + rr(4, 10);
    City.junk.push({ kind: 'dumpster', x: dx, z: z0 + d + 1.9, h: 0 }); H.box(dx - 1.05, dx + 1.05, z0 + d + 1.3, z0 + d + 2.5, CURB + 1.35, 'bldg');
  } else {
    // ---- a court and an empty lot on one street, houses on the other ----
    City.blockGround[gi] = 7;
    court((x0 + x1) / 2 - 8, z0 + 17);
    emptyLot(x1 - 16, x1, 0, 24);
    const n = Math.max(3, Math.floor((x1 - x0) / 13.5)), lw = (x1 - x0) / n;
    for (let k = 0; k < n; k++) bungalow(x0 + k * lw, x0 + (k + 1) * lw, 1);
  }
}

function genRichBlock(bi, bj, x0, x1, z0, z1, key, H) {
  const R = H.rnd, rr = (a, b) => a + R() * (b - a), rp = a => a[Math.floor(R() * a.length)];
  const hex = s => parseInt(s.slice(1), 16);
  const n = 2, lw = (x1 - x0) / n;
  for (const side of [0, 1]) {
    const front = side === 0 ? -1 : 1;
    for (let k = 0; k < n; k++) {
      const lx0 = x0 + k * lw, lx1 = lx0 + lw;
      if (R() < 0.06) { H.tree((lx0 + lx1) / 2, side === 0 ? z0 + 10 : z1 - 10, rr(1.1, 1.4), 0, R); continue; }
      const style = R() < 0.58 ? 'modern' : 'villa';
      const hw = rr(15.5, Math.min(20.5, lw - 6)), hd = rr(10.5, 13), cx = (lx0 + lx1) / 2 + rr(-1.5, 1.5), sb = rr(7.5, 9.5);
      const hz0 = side === 0 ? z0 + sb : z1 - sb - hd;
      const two = style === 'villa' || R() < 0.75;
      const hs = { x0: cx - hw / 2, x1: cx + hw / 2, z0: hz0, z1: hz0 + hd, wallH: two ? 6.6 : 3.8, roofH: style === 'modern' ? 0.6 : rr(2.2, 2.9), color: hex(style === 'modern' ? rp(RICH_PAINT) : rp(LA_PAINT_RICH_VILLA)), roof: hex('#9a5a44'), front, lot: [lx0, lx1], style, wealth: 2 };
      // the drive on one side of the house, a gate across it; the walk in the middle
      const east = R() < 0.5;
      const driveX = east ? Math.min(lx1 - 2.4, hs.x1 + 2.6) : Math.max(lx0 + 2.4, hs.x0 - 2.6);
      const fw = hw;
      // garage at the end of the front wall nearest the drive (front wall runs west->east when facing south)
      const uEast = front > 0 ? fw - 3.0 : 3.0, uWest = front > 0 ? 3.0 : fw - 3.0;
      hs.garageU = east ? uEast : uWest;
      hs.doorU = hs.garageU > fw / 2 ? hs.garageU - rr(6, 8) : hs.garageU + rr(6, 8);
      H.house(hs);
      H.parking(driveX, side === 0 ? z0 + rr(3.5, 5.5) : z1 - rr(3.5, 5.5), side === 0 ? Math.PI : 0, 'R', 'drive');
      const doorX = front > 0 ? hs.x0 + hs.doorU : hs.x1 - hs.doorU;
      // the street front: a rendered garden wall with pillars, or a tall clipped hedge; an iron gate at the drive
      const zf = side === 0 ? z0 + 0.45 : z1 - 0.45;
      const walled = R() < 0.6;
      const gaps = [[doorX - lx0 - 0.9, doorX - lx0 + 0.9], [driveX - lx0 - 2.0, driveX - lx0 + 2.0]];
      if (walled) City.gardenWalls.push({ ax: lx0 + 0.2, az: zf, bx: lx1 - 0.2, bz: zf, h: rr(1.1, 1.9), col: rp(RICH_PAINT), gaps });
      else {
        for (let x = lx0 + 0.8; x < lx1 - 0.6; x += 1.15) {
          const u = x - lx0;
          if (gaps.some(g => u > g[0] - 0.4 && u < g[1] + 0.4)) continue;
          City.richShrubs.push({ x, z: zf, rot: R() * TAU, s: rr(0.95, 1.1), h: rr(2.1, 2.6), hedge: true });
        }
      }
      // collision along the front, open at the walk and the gate
      fenceRun(lx0 + 0.2, zf, lx1 - 0.2, zf, walled ? 1.6 : 2.2, 'none', gaps);
      City.gates.push({ x: driveX, z: zf, w: 3.8, front, h: 1.9 });
      // palms or cypresses inside the wall, a pool behind most houses
      for (const t of [0.12, 0.88]) if (R() < 0.75) H.tree(lerp(lx0, lx1, t), side === 0 ? z0 + rr(3, 5.5) : z1 - rr(3, 5.5), rr(1.0, 1.25), R() < 0.6 ? 3 : 4, R);
      if (R() < 0.75) {
        const pz = side === 0 ? hs.z1 + rr(3, 4.5) : hs.z0 - rr(3, 4.5) - 5;
        City.pools.push({ x0: cx - rr(4, 6), x1: cx + rr(4, 6), z0: pz, z1: pz + 5 });
      }
    }
  }
}
const LA_PAINT_RICH_VILLA = ['#f3e6cf', '#efe1c8', '#f6ead6', '#ecd9bf', '#f1e4d0', '#f4ede0'];
