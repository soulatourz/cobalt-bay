// ============================================================
// Police HQ, Central Station (block 3,5): a three-storey station on the avenue with a walk-in ground floor
// (public lobby and front desk; behind it the detective bureau, the watch commander and the captain, the jail
// with booking and four cells, observation and interrogation, evidence, roll call, lockers, the armory, a
// break room and a gym) and, behind a wall, the secure lot: the patrol fleet nose-in along the building, the
// special units under a carport, a fleet garage with two lifts, and a helipad. Pure layout data and collision
// here; 04j draws it, 10d brings it to life.
// ============================================================
const PHQ = {
  lot: { x0: 251, x1: 309, z0: 411, z1: 469 },
  b: { x0: 252, x1: 308, z0: 414, z1: 442 },
  FY: 0.16, CY: 3.55, H: 14.0,                 // floor (a step up from the kerb), ceiling, top of the parapet (y)
  te: 0.3, ti: 0.2, doorH: 2.3,
  walls: [], glass: [], doors: [], rooms: [], bays: [], furn: [], spots: [], seats: [], cells: [],
  // the lot behind the station: a wall all round, a sliding gate onto each side street
  lotZ0: 442, aisle: [447.6, 454.4], gateW: { x: 251.2, z0: 447.8, z1: 454.2 }, gateE: { x: 308.8, z0: 447.8, z1: 454.2 },
  garage: { x0: 251.4, x1: 269, z0: 454.4, z1: 468.6 }, carport: { x0: 269, x1: 293, z0: 454.4, z1: 468.6 }, pad: { x0: 293, x1: 308.6, z0: 454.4, z1: 468.6, cx: 300.8, cz: 461.5 },
};
PHQ.front = { x: 280, z: 412.2, h: Math.PI };                        // on the forecourt, by the doors
PHQ.desk = { x: 280, z: 418.9 };                                      // the public side of the front counter
const inPHQLot = (x, z) => x > PHQ.lot.x0 && x < PHQ.lot.x1 && z > PHQ.lotZ0 && z < PHQ.lot.z1;
const inPHQBuilding = (x, z) => x > PHQ.b.x0 && x < PHQ.b.x1 && z > PHQ.b.z0 && z < PHQ.b.z1;
// the room you're standing in (null outside)
function phqRoom(x, z) {
  if (!inPHQBuilding(x, z)) return null;
  let best = null, ba = 1e9;
  for (const r of PHQ.rooms) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { const a = (r.x1 - r.x0) * (r.z1 - r.z0); if (a < ba) { ba = a; best = r; } }
  return best;
}
// public, secure, or not here at all
function phqZone(x, z) {
  if (inPHQLot(x, z)) return 'secure';
  const r = phqRoom(x, z);
  return r ? r.zone : null;
}

function policeHQLayout() {
  const P0 = PHQ, B = P0.b, FY = P0.FY, CY = P0.CY, te = P0.te, ti = P0.ti, DH = FY + P0.doorH;
  const box = (x0, x1, z0, z1, h, kind = 'bldg', y0) => { const b = { x0, x1, z0, z1, h, kind }; if (y0 !== undefined) b.y0 = y0; City.boxes.push(b); return b; };
  // a wall along x (at z = c) or along z (at x = c) from a0 to a1, with door gaps [g0, g1]; each gap gets a lintel
  const wall = (axis, c, a0, a1, t, gaps = [], opt = {}) => {
    const g = gaps.slice().sort((p, q) => p[0] - q[0]);
    let a = a0;
    const piece = (s0, s1, y0, y1) => {
      if (s1 - s0 < 0.01) return;
      const r = axis === 'x' ? { x0: s0, x1: s1, z0: c - t / 2, z1: c + t / 2 } : { x0: c - t / 2, x1: c + t / 2, z0: s0, z1: s1 };
      Object.assign(r, { y0, y1, axis, kind: opt.kind || 'int', col: opt.col, room: opt.room, out: opt.out });
      P0.walls.push(r);
      if (!opt.noCollide) box(r.x0, r.x1, r.z0, r.z1, y1, 'bldg', y0 > FY + 0.05 ? y0 : undefined);
    };
    for (const [g0, g1] of g) { piece(a, g0, FY, CY); piece(g0, g1, DH, CY); a = g1; }
    piece(a, a1, FY, CY);
  };
  // a door in a gap: kind, where it hinges, who it lets through
  const door = (axis, c, s0, s1, kind, lock = null, opt = {}) => {
    const d = Object.assign({ axis, c, s0, s1, kind, lock, open: 0, x: axis === 'x' ? (s0 + s1) / 2 : c, z: axis === 'x' ? c : (s0 + s1) / 2, w: s1 - s0 }, opt);
    if (lock) {
      const t = 0.12;
      d.box = axis === 'x' ? box(s0, s1, c - t / 2, c + t / 2, DH, 'door') : box(c - t / 2, c + t / 2, s0, s1, DH, 'door');
    }
    P0.doors.push(d);
    return d;
  };
  const room = (id, name, x0, x1, z0, z1, zone, look = {}) => { const r = Object.assign({ id, name, x0, x1, z0, z1, zone }, look); P0.rooms.push(r); return r; };
  const furn = (x0, x1, z0, z1, h, kind, extra = {}) => { const f = Object.assign({ x0, x1, z0, z1, h, kind }, extra); P0.furn.push(f); if (h > 0) box(x0, x1, z0, z1, FY + h, 'prop'); return f; };

  // ---- the rooms ----
  const xi0 = B.x0 + te, xi1 = B.x1 - te, zi0 = B.z0 + te, zi1 = B.z1 - te;
  const zC0 = 423, zC1 = 425.6;                                         // the corridor
  room('lobby', 'Lobby', 271.1, 288.9, zi0, 419.9, 'public', { floor: 'terra', wall: '#e6e2d8' });
  room('desk', 'Front desk', 271.1, 288.9, 420.1, 422.9, 'secure', { floor: 'terra', wall: '#e6e2d8' });
  room('detectives', 'Detective Bureau', xi0, 270.9, zi0, 422.9, 'secure', { floor: 'plain', wall: '#dfe3e6' });
  room('watch', 'Watch Commander', 289.1, 296.9, zi0, 422.9, 'secure', { floor: 'plain', wall: '#dfe3e6' });
  room('captain', 'Captain', 297.1, xi1, zi0, 422.9, 'secure', { floor: 'wood', wall: '#e8e2d4' });
  room('corridor', 'Corridor', xi0, xi1, 423.1, 425.5, 'secure', { floor: 'tile2', wall: '#e2e6e8' });
  room('jail', 'Booking and cells', xi0, 265.9, 425.7, zi1, 'secure', { floor: 'conc', wall: '#d8dcd6' });
  room('observe', 'Observation', 266.1, 273.9, 425.7, 431.9, 'secure', { floor: 'plain', wall: '#c8ccd0' });
  room('interview', 'Interview room', 266.1, 273.9, 432.1, 437.4, 'secure', { floor: 'tile2', wall: '#c8d0d4' });
  room('evidence', 'Evidence', 266.1, 273.9, 437.6, zi1, 'secure', { floor: 'conc', wall: '#d8dcd6' });
  room('rollcall', 'Roll call', 274.1, 286.9, 425.7, zi1, 'secure', { floor: 'plain', wall: '#dfe3e6' });
  room('passage', 'Back hall', 287.1, 288.9, 425.7, zi1, 'secure', { floor: 'tile2', wall: '#e2e6e8' });
  room('lockers', 'Locker room', 289.1, 294.9, 425.7, 435.9, 'secure', { floor: 'tile2', wall: '#e2e6e8' });
  room('showers', 'Showers', 289.1, 294.9, 436.1, zi1, 'secure', { floor: 'tile', wall: '#eef0f0' });
  room('armory', 'Armory', 295.1, 300.9, 425.7, zi1, 'secure', { floor: 'conc', wall: '#d8dcd6' });
  room('break', 'Break room', 301.1, xi1, 425.7, 432.9, 'secure', { floor: 'tile2', wall: '#e8e4da' });
  room('gym', 'Gym', 301.1, xi1, 433.1, zi1, 'secure', { floor: 'rubber', wall: '#e2e6e8' });

  // ---- the walls ----
  // the outside: the lobby is a glass front with a pair of doors; real windows round the other rooms
  const ext = { kind: 'ext' };
  wall('x', B.z0 + te / 2, B.x0, 271, te, [], ext);
  wall('x', B.z0 + te / 2, 289, B.x1, te, [], ext);
  P0.glass.push({ axis: 'x', c: B.z0 + te / 2, a0: 271, a1: 278.4, y0: FY, y1: CY, kind: 'front' }, { axis: 'x', c: B.z0 + te / 2, a0: 281.6, a1: 289, y0: FY, y1: CY, kind: 'front' });
  box(271, 278.4, B.z0, B.z0 + te, CY, 'bldg'); box(281.6, 289, B.z0, B.z0 + te, CY, 'bldg');
  box(278.4, 281.6, B.z0, B.z0 + te, CY, 'bldg', DH + 0.2);
  P0.entrance = door('x', B.z0 + te / 2, 278.4, 281.6, 'glassPair', null, { auto: true });
  wall('z', B.x0 + te / 2, B.z0, B.z1, te, [], ext);
  wall('z', B.x1 - te / 2, B.z0, B.z1, te, [], ext);
  // back wall: the prisoner door into booking, the staff door at the end of the back hall
  wall('x', B.z1 - te / 2, B.x0, B.x1, te, [[259.4, 260.8], [287.4, 288.6]], ext);
  P0.sallyDoor = door('x', B.z1 - te / 2, 259.4, 260.8, 'steel', null, { auto: true });
  P0.backDoor = door('x', B.z1 - te / 2, 287.4, 288.6, 'glass', null, { auto: true });
  // windows (drawn as glass in the outside walls): [axis, c, a0, a1, y0, y1]
  const win = (axis, c, a0, a1, y0 = FY + 0.95, y1 = FY + 2.85) => P0.glass.push({ axis, c, a0, a1, y0, y1, kind: 'window' });
  for (const [a0, a1] of [[253.6, 256.6], [258.2, 261.2], [262.8, 265.8], [267.2, 270.2], [290.4, 295.6], [298.4, 301.4], [303, 306.4]]) win('x', B.z0 + te / 2, a0, a1);
  win('z', B.x0 + te / 2, 415.6, 421.6);
  for (const [a0, a1] of [[415.4, 418.4], [419.4, 422.2], [426.6, 431.8], [434.4, 440.6]]) win('z', B.x1 - te / 2, a0, a1);
  for (const [a0, a1] of [[275, 278], [282.6, 285.6], [301.6, 306.6]]) win('x', B.z1 - te / 2, a0, a1, FY + 2.2, FY + 3.1);
  // inside: the front rooms
  wall('z', 271, zi0, 419.9, ti); wall('z', 271, 420.1, 422.9, ti);
  wall('z', 289, zi0, 422.9, ti);
  wall('z', 297, zi0, 422.9, ti);
  // the front counter: a counter with security glass to the ceiling, the secure door at its east end
  wall('x', 420, 271.1, 273.5, ti);
  furn(273.5, 286.5, 419.6, 420.4, 1.08, 'counter');
  box(273.5, 286.5, 419.92, 420.08, CY, 'bldg');
  P0.glass.push({ axis: 'x', c: 420, a0: 273.5, a1: 286.5, y0: FY + 1.08, y1: CY, kind: 'screen' });
  wall('x', 420, 286.5, 288.9, ti, [[287.1, 288.5]]);
  P0.secureDoor = door('x', 420, 287.1, 288.5, 'steel', 'secure', { reader: true });
  // the corridor
  wall('x', zC0, xi0, xi1, ti, [[261.4, 262.6], [279.4, 280.6], [292.4, 293.6], [301.4, 302.6]]);
  for (const [s0, s1] of [[261.4, 262.6], [279.4, 280.6], [292.4, 293.6], [301.4, 302.6]]) door('x', zC0, s0, s1, 'wood');
  wall('x', zC1, xi0, xi1, ti, [[257, 258.2], [268.4, 269.6], [279.4, 281.8], [287.1, 288.9], [290.4, 291.6], [296.4, 297.6], [302.4, 303.6]]);
  for (const [s0, s1, k] of [[257, 258.2, 'steel'], [268.4, 269.6, 'wood'], [279.4, 281.8, 'woodPair'], [290.4, 291.6, 'wood'], [296.4, 297.6, 'steel'], [302.4, 303.6, 'wood']]) door('x', zC1, s0, s1, k);
  // the back rooms
  wall('z', 266, zC1, zi1, ti, [[439, 440.2]]); door('z', 266, 439, 440.2, 'steel');
  wall('z', 274, zC1, zi1, ti);
  wall('z', 287, zC1, zi1, ti); wall('z', 289, zC1, zi1, ti);
  wall('z', 295, zC1, zi1, ti); wall('z', 301, zC1, zi1, ti);
  wall('x', 432, 266.1, 273.9, ti, [[272.7, 273.8]]); door('x', 432, 272.7, 273.8, 'wood');
  wall('x', 437.5, 266.1, 273.9, ti);
  wall('x', 436, 289.1, 294.9, ti, [[291, 292.4]]);
  wall('x', 433, 301.1, xi1, ti, [[302, 303.2]]); door('x', 433, 302, 303.2, 'wood');
  // the one-way mirror between observation and the interview room
  P0.glass.push({ axis: 'x', c: 432, a0: 267, a1: 272.4, y0: FY + 0.9, y1: FY + 2.2, kind: 'mirror' });
  // the armory cage: a counter with a pass-through, mesh to the ceiling, a locked half door
  furn(295.1, 299.4, 429.1, 429.7, 1.05, 'armCounter');
  box(295.1, 299.4, 429.3, 429.5, CY, 'bldg');
  wall('x', 429.4, 299.4, 300.9, 0.12, [[299.5, 300.8]], { kind: 'cage' });
  P0.armoryGate = door('x', 429.4, 299.5, 300.8, 'cage', 'secure');
  P0.glass.push({ axis: 'x', c: 429.4, a0: 295.1, a1: 299.4, y0: FY + 1.05, y1: CY, kind: 'mesh' });
  // the cells: four along the west wall of the jail, barred fronts, the door of the last one stands open
  const cz = [427, 430.675, 434.35, 438.025, zi1];
  for (let k = 0; k < 4; k++) {
    const c = { x0: xi0, x1: 255.7, z0: cz[k] + (k ? ti / 2 : 0), z1: cz[k + 1] - (k < 3 ? ti / 2 : 0), open: k === 3 };
    P0.cells.push(c);
    room('cell' + k, 'Cell ' + (k + 1), c.x0, c.x1 - 0.06, c.z0, c.z1, 'secure', { floor: 'conc', wall: '#cfd2cc', cell: true });
    if (k < 3) wall('x', cz[k + 1], xi0, 255.7, ti, [], { kind: 'cellWall' });
    // the bars: the front is a barred wall with a sliding barred door
    const d0 = c.z0 + 0.25, d1 = d0 + 1.0;
    box(255.62, 255.78, c.z0, d0, CY, 'bldg'); box(255.62, 255.78, d1, c.z1, CY, 'bldg');
    c.door = { z0: d0, z1: d1 };
    if (!c.open) c.doorBox = box(255.62, 255.78, d0, d1, CY, 'bldg');
    furn(xi0, xi0 + 0.55, c.z0 + 0.4, c.z1 - 0.9, 0.45, 'cellBench');
    furn(xi0, xi0 + 0.5, c.z1 - 0.75, c.z1 - 0.2, 0.75, 'cellToilet');
    P0.seats.push({ x: xi0 + 0.42, z: (c.z0 + c.z1) / 2 - 0.2, h: Math.PI / 2, room: 'cell' + k });
  }
  wall('x', 427, xi0, 255.7, ti, [], { kind: 'cellWall' });

  // ---- furniture you bump into ----
  // lobby: benches along the west wall and under the windows, a self-report kiosk, a planter
  furn(271.25, 271.85, 415, 419, 0.46, 'bench', { face: 'e' });
  furn(282, 286.4, 414.45, 415.05, 0.46, 'bench', { face: 's' });
  furn(273.2, 276.6, 414.45, 415.05, 0.46, 'bench', { face: 's' });
  furn(288.0, 288.7, 415.2, 415.9, 1.45, 'kiosk');
  for (const z of [415.6, 416.6, 417.6, 418.6]) P0.seats.push({ x: 271.67, z, h: Math.PI / 2, room: 'lobby' });
  for (const x of [282.6, 283.6, 284.6, 285.6, 273.8, 274.8, 275.8]) P0.seats.push({ x, z: 414.87, h: 0, room: 'lobby' });
  // behind the front desk: the staff side of the counter, two workstations
  furn(274, 278, 421.9, 422.7, 0.76, 'desk', { face: 'n' }); furn(282, 286, 421.9, 422.7, 0.76, 'desk', { face: 'n' });
  // the detective bureau: eight desks in four pairs, files along the west wall, the case board
  for (const [x, z] of [[256, 416.8], [256, 420.2], [261.5, 416.8], [261.5, 420.2], [267, 416.8], [267, 420.2]]) {
    furn(x - 1.6, x + 1.6, z - 0.4, z + 0.4, 0.76, 'deskPair');
  }
  furn(xi0, xi0 + 0.5, 416, 421.5, 1.35, 'files');
  // watch commander: a desk facing the door, a wall of monitors; captain: desk, bookcase, sofa, flags
  furn(291, 295, 416.2, 417.2, 0.76, 'desk', { face: 's' });
  furn(298.4, 302.4, 416.6, 417.6, 0.76, 'desk', { face: 's', exec: true });
  furn(xi1 - 0.45, xi1, 415, 419, 2.1, 'bookcase');
  furn(303, 306.6, 421.6, 422.6, 0.8, 'sofa');
  // jail: the booking counter, a bench with cuff rails, the mugshot board
  furn(262.4, 263.2, 428.4, 434.4, 1.1, 'counterZ');
  furn(256.4, 260.6, 425.75, 426.25, 0.46, 'bench', { face: 's' });
  for (const x of [257, 258, 259, 260]) P0.seats.push({ x, z: 426.12, h: 0, room: 'jail' });
  // observation and interview
  furn(268.4, 272, 427.6, 428.4, 0.76, 'desk', { face: 's' });
  furn(268.6, 271.4, 434, 435.2, 0.76, 'steelTable');
  P0.seats.push({ x: 270, z: 433.45, h: 0, room: 'interview', chair: true }, { x: 270, z: 435.75, h: Math.PI, room: 'interview', chair: true });
  // evidence: shelving
  for (const z of [438.4, 440.2]) furn(266.6, 273.4, z - 0.3, z + 0.3, 2.1, 'shelf');
  // roll call: six rows of tables facing the lectern and the screen at the south end
  for (let r = 0; r < 6; r++) {
    const z = 427.6 + r * 1.7;
    for (const [x0, x1] of [[275, 280.2], [281.2, 286.4]]) {
      furn(x0, x1, z, z + 0.55, 0.74, 'longTable');
      for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.2) P0.seats.push({ x, z: z - 0.42, h: 0, room: 'rollcall', chair: true });
    }
  }
  furn(279.9, 281.3, 438.6, 439.3, 1.15, 'lectern');
  // lockers down both walls and an island of benches
  furn(289.1, 289.6, 426.2, 435.6, 2.0, 'lockers', { face: 'e' }); furn(294.4, 294.9, 426.2, 435.6, 2.0, 'lockers', { face: 'w' });
  furn(291.6, 292.4, 427.5, 434, 0.45, 'bench', { face: 'e' });
  for (const z of [428.4, 430, 431.6, 433.2]) P0.seats.push({ x: 291.88, z, h: -Math.PI / 2, room: 'lockers' });
  // the armory behind the cage: rifle racks, shotgun racks, ammo and vest shelves
  furn(295.1, 295.6, 430.4, 440.8, 1.9, 'gunRack', { face: 'e' }); furn(300.4, 300.9, 430.4, 438.4, 1.9, 'gunRack', { face: 'w' });
  furn(297.2, 298.8, 434, 437.4, 1.4, 'ammoShelf');
  // break room: kitchenette, vending machine, a table; gym: rack, bench, treadmill, bag
  furn(301.6, 307.2, 425.75, 426.4, 0.92, 'kitchen'); furn(306.6, 307.65, 428.8, 429.8, 1.85, 'vending');
  furn(303, 305.4, 429.2, 430.6, 0.76, 'table');
  P0.seats.push({ x: 303.6, z: 428.75, h: 0, room: 'break', chair: true }, { x: 304.8, z: 431.05, h: Math.PI, room: 'break', chair: true }, { x: 302.6, z: 429.9, h: Math.PI / 2, room: 'break', chair: true });
  furn(306.4, 307.65, 434, 436.4, 2.1, 'squatRack'); furn(302, 303.4, 434.6, 436.6, 0.55, 'weightBench'); furn(302, 303, 438.4, 440.8, 1.2, 'treadmill');
  City.circles.push({ x: 306, z: 439.6, r: 0.3, h: FY + 2.2, kind: 'solid', ref: null });

  // ---- the upper floors: one solid volume over the walkable ground floor ----
  box(B.x0, B.x1, B.z0, B.z1, P0.H, 'bldg', CY);

  // ---- the secure lot ----
  const LW = 0.4, LH = CURB + 2.6, L0 = P0.lot;
  // perimeter wall from the building's back corners, gates in the side walls
  box(L0.x0, L0.x0 + LW, B.z1, P0.gateW.z0, LH, 'wall'); box(L0.x0, L0.x0 + LW, P0.gateW.z1, L0.z1, LH, 'wall');
  box(L0.x1 - LW, L0.x1, B.z1, P0.gateE.z0, LH, 'wall'); box(L0.x1 - LW, L0.x1, P0.gateE.z1, L0.z1, LH, 'wall');
  box(L0.x0, L0.x1, L0.z1 - LW, L0.z1, LH, 'wall');
  box(L0.x0, B.x0, B.z0, B.z1, LH, 'wall'); box(B.x1, L0.x1, B.z0, B.z1, LH, 'wall');
  P0.gates = [];
  for (const g of [P0.gateW, P0.gateE]) { const gb = box(g.x - LW / 2, g.x + LW / 2, g.z0, g.z1, LH, 'gate'); P0.gates.push({ g, box: gb, open: 0, x: g.x, z: (g.z0 + g.z1) / 2 }); }
  // the fleet garage: a steel shed with two roll-up doors on the lot side and two lifts inside
  const G = P0.garage, GH = CURB + 6.2;
  box(G.x0, G.x1, G.z1 - 0.3, G.z1, GH); box(G.x0, G.x0 + 0.3, G.z0, G.z1, GH); box(G.x1 - 0.3, G.x1, G.z0, G.z1, GH);
  P0.garageDoors = [[253.4, 258.6], [261.6, 266.8]];
  box(G.x0, 253.4, G.z0, G.z0 + 0.3, GH); box(258.6, 261.6, G.z0, G.z0 + 0.3, GH); box(266.8, G.x1, G.z0, G.z0 + 0.3, GH);
  for (const [a, b] of P0.garageDoors) box(a, b, G.z0, G.z0 + 0.3, GH, 'bldg', CURB + 4.4);
  box(G.x0, G.x1, G.z0, G.z1, GH + 0.4, 'bldg', GH - 0.2);
  P0.lifts = [{ x: 256, z: 461.2 }, { x: 264.2, z: 461.2 }];
  for (const l of P0.lifts) { for (const s of [-1, 1]) City.circles.push({ x: l.x + s * 1.55, z: l.z - 1.6, r: 0.18, h: CURB + 3.6, kind: 'solid', ref: null }); }
  furn(267.4, 268.7, 456, 467.8, 1.0, 'workbench');
  // the carport over the special units: steel posts and a solar-panel roof
  P0.carportPosts = [];
  for (const x of [269.4, 277.4, 285.4, 292.6]) for (const z of [455, 468.1]) { City.circles.push({ x, z, r: 0.16, h: CURB + 4.2, kind: 'solid', ref: null }); P0.carportPosts.push([x, z]); }

  // ---- the fleet: where each vehicle parks [x, z (model centre), heading, type] ----
  const rowA = [263.5, 266.5, 269.5, 272.5, 275.5, 278.5, 281.5, 284.5, 291.5, 294.5, 297.5, 300.5, 303.5, 306.5];
  const typesA = ['police', 'police', 'psuv', 'police', 'k9', 'police', 'psuv', 'interceptor', 'police', 'psuv', 'ppickup', 'police', 'psuv', 'unmarked'];
  rowA.forEach((x, i) => P0.bays.push({ x, z: 445.0, h: Math.PI, type: typesA[i], row: 'A' }));
  P0.bays.push({ x: 256.2, z: 445.2, h: -Math.PI / 2, type: 'pvan', row: 'sally' });
  // the motor officers' bikes, tucked in at the end of the row
  for (const x of [260.4, 261.7]) P0.bays.push({ x, z: 444.6, h: Math.PI, type: 'pmoto', row: 'A' });
  const rowB = [271.6, 275.4, 279.4, 283.4, 287.4, 290.8];
  const typesB = ['swat', 'command', 'bomb', 'csi', 'unmarked', 'tactical'];
  rowB.forEach((x, i) => P0.bays.push({ x, z: 0, h: 0, type: typesB[i], row: 'B' }));
  // the long ones nose to the back wall
  for (const b of P0.bays) if (b.row === 'B') b.z = L0.z1 - LW - 0.5 - VTYPES[b.type].L / 2;
  // two units up on the lifts in the garage, in for service
  P0.liftCars = [{ x: 256, z: 461.2, h: 0, type: 'police' }, { x: 264.2, z: 461.2, h: 0, type: 'psuv' }];

  // ---- things to do: the front desk, the lockers, the armory window ----
  P0.spots.push({ id: 'desk', x: 280, z: 419.1, r: 1.6 }, { id: 'lockers', x: 292, z: 431, r: 2.2 }, { id: 'armory', x: 297.3, z: 428.4, r: 1.6 });
  City.places.policeDesk = { x: 280, z: 418.6, h: Math.PI };
}
// after the street dressing: keep the gates' driveways and the forecourt clear
function policeHQFinish() {
  const clearRect = (x0, x1, z0, z1) => {
    const inR = (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
    City.trees = City.trees.filter(t => !inR(t.x, t.z));
    City.small = City.small.filter(s => !inR(s.x, s.z));
    City.circles = City.circles.filter(c => !((c.kind === 'tree' || c.kind === 'prop' || c.kind === 'lamp') && inR(c.x, c.z)));
    City.lamps = City.lamps.filter(l => !inR(l.x, l.z));
    City.parking = City.parking.filter(p => !inR(p.x, p.z));
    City.shrubs = (City.shrubs || []).filter(s => !inR(s.x, s.z));
  };
  const G = PHQ;
  clearRect(G.lot.x1 - 1, G.lot.x1 + 9, G.gateE.z0 - 3, G.gateE.z1 + 3);
  clearRect(G.lot.x0 - 9, G.lot.x0 + 1, G.gateW.z0 - 3, G.gateW.z1 + 3);
  clearRect(G.lot.x0, G.lot.x1, G.lot.z0 - 0.5, G.b.z0);
  clearRect(G.lot.x0, G.lot.x1, G.lotZ0, G.lot.z1);
  clearRect(276, 284, 404, 411);
  // the forecourt: flagpoles either side of the doors, bollards along the kerb
  for (const x of [272.5, 287.5]) City.circles.push({ x, z: 412.4, r: 0.12, h: 12, kind: 'solid', ref: null });
  for (let x = 254; x < 307; x += 2.4) if (x < 276 || x > 284) City.circles.push({ x, z: 411.5, r: 0.13, h: CURB + 0.95, kind: 'solid', ref: null });
}
