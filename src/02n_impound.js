// ============================================================
// The city impound lot: one of the Ironworks' yards behind a chain-link fence, the attendant's booth by the gate
// with its window on the street side, and two rows of spaces nose-in to the aisle down the middle (10ze_tow.js runs
// it). Laid out after the city, from the yard's own parking (nothing drawn from the random stream, so the rest of
// the city comes out the same). Solid: the fence (open at the gate) and the booth.
// ============================================================
const IMPOUND = { lot: null };
function impoundLayout() {
  // the Ironworks' parking yards, by block; the one nearest the middle of the district (not the sanitation yard's)
  const cand = new Map();
  for (const s of City.parking) if (s.kind === 'lot' && s.d === 'I' && !s.tag) { const k = Math.floor(s.x / P) + ',' + Math.floor(s.z / P); (cand.get(k) || cand.set(k, []).get(k)).push(s); }
  let best = null, bd = Infinity;
  // (V61: not a yard a tuning garage stands in: the lot's fence ran through Redline Foundry's turntable)
  const garageIn = (bi, bj) => typeof Garages !== 'undefined' && Garages.list.some(g => g.x1 > bi * P && g.x0 < (bi + 1) * P && g.z1 > bj * P && g.z0 < (bj + 1) * P);
  for (const [k, L] of cand) {
    if (L.length < 3) continue;
    const [bi, bj] = k.split(',').map(Number), cx = (bi + 0.5) * P, cz = (bj + 0.5) * P;
    if (d2(cx, cz, 150, 520) < 90 * 90) continue;
    if (garageIn(bi, bj)) continue;
    const d = d2(cx, cz, 120, 330);
    if (d < bd) { bd = d; best = { bi, bj, spots: L }; }
  }
  if (!best) return;
  const { bi, bj, spots } = best;
  const x0 = bi * P + HR + SW, x1 = (bi + 1) * P - HR - SW, z0 = bj * P + HR + SW, z1 = (bj + 1) * P - HR - SW;
  const row = spots[0].z, south = row > (z0 + z1) / 2;
  const L = { bi, bj, x0: x0 + 1.5, x1: x1 - 1.5, z0: row - 7.5, z1: row + 7.5, south, row, spots: [] };
  // the gate on the street side; the booth just inside it, its window on the fence line
  const gz = south ? L.z1 : L.z0, gx = (L.x0 + L.x1) / 2, out = south ? 1 : -1;
  L.gate = { x0: gx - 3.4, x1: gx + 3.4, z: gz, out };
  L.booth = { x0: gx + 3.7, x1: gx + 6.1, z0: south ? gz - 2.2 : gz, z1: south ? gz : gz + 2.2, h: CURB + 2.7 };
  L.window = { x: gx + 4.9, z: gz + out * 0.85, h: Math.atan2(0, -out) };
  // the spaces: two rows nose-in to the aisle (the gate's end of the near row kept clear)
  for (const sd of [-1, 1]) for (let x = L.x0 + 3; x < L.x1 - 2.5; x += 3.0) {
    if (sd === out && Math.abs(x - gx) < 5) continue;
    L.spots.push({ x, z: row + sd * 4.6, h: sd < 0 ? 0 : Math.PI });
  }
  // nearest the gate first
  L.spots.sort((a, b) => Math.abs(a.x - gx) - Math.abs(b.x - gx));
  // the yard's own parking goes; anything small standing in the lot goes
  for (const s of spots) { const i = City.parking.indexOf(s); if (i >= 0) City.parking.splice(i, 1); }
  const inLot = (x, z) => x > L.x0 - 0.5 && x < L.x1 + 0.5 && z > L.z0 - 0.5 && z < L.z1 + 0.5;
  for (let i = City.small.length - 1; i >= 0; i--) { const s = City.small[i]; if (inLot(s.x, s.z)) { const k = City.circles.indexOf(s.col); if (k >= 0) City.circles.splice(k, 1); City.small.splice(i, 1); } }
  // the chain-link round it (2.4 m), open at the gate
  const H2 = 2.4;
  const near = south ? L.z1 : L.z0, far = south ? L.z0 : L.z1;
  fenceRun(L.x0, far, L.x1, far, H2, 'chain');
  fenceRun(L.x0, L.z0, L.x0, L.z1, H2, 'chain');
  fenceRun(L.x1, L.z0, L.x1, L.z1, H2, 'chain');
  fenceRun(L.x0, near, L.x1, near, H2, 'chain', [[L.gate.x0 - L.x0, L.gate.x1 - L.x0], [L.booth.x0 - L.x0 - 0.05, L.booth.x1 - L.x0 + 0.05]]);
  // the booth: four thin walls (somebody's in there), the window in the street side, a door at the back
  const b = L.booth, t = 0.12, wz = out > 0 ? b.z1 : b.z0, bz = out > 0 ? b.z0 : b.z1;
  b.door = { x0: b.x1 - 1.05, x1: b.x1 - 0.2 };
  const wall = (x0, x1, z0, z1) => City.boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h: b.h, kind: 'bldg' });
  wall(b.x0, b.x1, wz, wz - out * t);
  wall(b.x0, b.door.x0, bz, bz + out * t); wall(b.door.x1, b.x1, bz, bz + out * t);
  wall(b.x0, b.x0 + t, b.z0, b.z1); wall(b.x1 - t, b.x1, b.z0, b.z1);
  IMPOUND.lot = L;
}
