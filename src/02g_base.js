// ============================================================
// Fort Arroyo: the army post on the flats west of the city, behind the freeway wall. A gate off the west
// avenue (guard booth, barriers, the visitor center where you can enlist), the cantonment (headquarters on
// the parade ground, three barracks, the dining hall, the clinic, the post exchange and the gym), the motor
// pool with its maintenance hangar and the armor lined up, an airfield (runway, taxiway, apron, two hangars,
// the control tower, helipads), the rifle range, the obstacle course, a training village and the ammunition
// bunkers. Layout data and collision here; 04k draws it, 10e brings it to life.
// ============================================================
const BASE = {
  x0: -420, x1: -66, z0: 250, z1: 975,
  // the way in: a road through a gap in the freeway wall
  gateZ0: 553, gateZ1: 567, gateX: -86,
  roads: [], paved: [], dirt: [], grass: [], bldgs: [], fences: [], towers: [], bays: [], air: [], pads: [], lanes: [], obstacles: [], bunkers: [], spots: [], iwalls: [], decor: [],
  runway: { x0: -385, x1: -355, z0: 272, z1: 958 }, taxi: { x0: -342, x1: -327, z0: 300, z1: 930 },
  apron: { x0: -327, x1: -252, z0: 380, z1: 545 },
};
const inBaseArea = (x, z) => x > BASE.x0 - 2 && x < -61 && z > BASE.z0 - 2 && z < BASE.z1 + 2;
const inBaseRect = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
// what the ground is like on the post: roads and aprons are paved, the training areas are dirt, the rest grass
function baseSurface(x, z) {
  for (const r of BASE.paved) if (inBaseRect(r, x, z)) return SURF.road;
  for (const r of BASE.dirt) if (inBaseRect(r, x, z)) return SURF.dirt || SURF.sand;
  return SURF.grass;
}
// the zone you're in: the visitor center is public, everything else past the barrier is restricted
function baseZone(x, z) {
  if (!inBaseArea(x, z)) return null;
  const v = BASE.vcc;
  if (v && x > v.x0 - 3 && x < v.x1 + 3 && z > v.z0 - 6 && z < v.z1 + 1) return 'public';
  if (x > BASE.gateX && z > BASE.gateZ0 - 1 && z < BASE.gateZ1 + 1) return 'public';
  return 'restricted';
}

function baseLayout() {
  const B = BASE, CY = CURB;
  const box = (x0, x1, z0, z1, h, kind = 'bldg', y0) => { const b = { x0, x1, z0, z1, h, kind }; if (y0 !== undefined) b.y0 = y0; City.boxes.push(b); return b; };
  const circ = (x, z, r, h, kind = 'solid') => { const c = { x, z, r, h, kind, ref: null }; City.circles.push(c); return c; };
  const road = (x0, x1, z0, z1, kind = 'road') => { const r = { x0, x1, z0, z1, kind }; B.roads.push(r); B.paved.push(r); return r; };
  const pave = (x0, x1, z0, z1, kind) => { const r = { x0, x1, z0, z1, kind }; B.paved.push(r); return r; };
  // ---- open the freeway wall for the gate road ----
  const wi = City.boxes.findIndex(b => b.kind === 'wall' && b.x1 === WALL_W && b.z1 - b.z0 > 1000);
  if (wi >= 0) { const w = City.boxes[wi]; City.boxes.splice(wi, 1); box(w.x0, w.x1, w.z0, B.gateZ0, w.h, 'wall'); box(w.x0, w.x1, B.gateZ1, w.z1, w.h, 'wall'); }
  // ---- roads ----
  road(-90, -7, B.gateZ0, B.gateZ1, 'gate');                    // the gate road from the city
  road(-330, -90, 554, 566);                                    // Arroyo Avenue, to the airfield
  road(-216, -204, 262, 962);                                   // Range Road, north to south
  road(-126, -114, 400, 900);                                   // the cantonment road
  road(-330, -126, 444, 456);                                   // north cross road
  road(-330, -114, 754, 766);                                   // south cross road
  road(-216, -114, 866, 878);                                   // to the range
  road(-114, -80, 594, 606);                                    // to the gym
  // ---- paved areas: the parade ground, the motor pool, the apron, the runway and taxiway ----
  pave(-200, -130, 572, 642, 'parade');
  pave(-330, -226, 600, 750, 'motorpool');
  pave(B.apron.x0, B.apron.x1, B.apron.z0, B.apron.z1, 'apron');
  pave(B.runway.x0, B.runway.x1, B.runway.z0, B.runway.z1, 'runway');
  pave(B.taxi.x0, B.taxi.x1, B.taxi.z0, B.taxi.z1, 'taxi');
  for (const z of [306, 612, 915]) pave(B.runway.x1, B.taxi.x0, z - 9, z + 9, 'taxi');
  pave(-252, -206, 382, 516, 'hangarApron');
  pave(-236, -216, 536, 562, 'fuel');
  pave(-200, -100, 864, 884, 'firingLine');
  // dirt: the tank trail, the training village, the obstacle course, the range floor
  B.dirt.push({ x0: -320, x1: -222, z0: 778, z1: 860, kind: 'trail' }, { x0: -320, x1: -226, z0: 272, z1: 370, kind: 'village' }, { x0: -110, x1: -72, z0: 780, z1: 862, kind: 'course' }, { x0: -200, x1: -100, z0: 884, z1: 962, kind: 'range' });
  // ---- buildings: [id, name, x0, x1, z0, z1, height, walk-in?, door side, door span] ----
  const bld = (id, name, x0, x1, z0, z1, h, o = {}) => {
    const b = Object.assign({ id, name, x0, x1, z0, z1, h }, o);
    B.bldgs.push(b);
    if (!o.walk) box(x0, x1, z0, z1, h);
    return b;
  };
  B.vcc = bld('vcc', 'Visitor Center', -112, -92, 520, 544, 4.6, { walk: true, door: 's', doorAt: [-104, -100], style: 'block' });
  bld('hq', 'Post Headquarters', -182, -140, 512, 546, 9.0, { walk: true, door: 's', doorAt: [-163, -159], style: 'hq', floors: 2 });
  bld('armory', 'Arms Room', -132, -114, 516, 540, 4.8, { walk: true, door: 's', doorAt: [-125, -122], style: 'bunker' });
  for (let k = 0; k < 3; k++) { const z0 = 660 + k * 32; bld('barracks' + k, 'Barracks ' + 'ABC'[k], -204, -146, z0, z0 + 16, 8.0, { walk: k === 0, door: 'e', doorAt: [z0 + 6, z0 + 10], style: 'barracks', floors: 2 }); }
  bld('dfac', 'Dining Facility', -140, -106, 660, 692, 6.0, { walk: true, door: 'w', doorAt: [672, 680], style: 'block' });
  bld('clinic', 'Troop Clinic', -140, -112, 702, 722, 5.0, { walk: true, door: 'w', doorAt: [708, 712], style: 'block' });
  bld('px', 'Post Exchange', -140, -106, 730, 750, 5.4, { walk: true, door: 'w', doorAt: [737, 743], style: 'block' });
  bld('gym', 'Fitness Center', -104, -72, 612, 652, 9.0, { walk: true, door: 'n', doorAt: [-92, -84], style: 'shed' });
  bld('motor', 'Maintenance Hangar', -330, -290, 606, 640, 10.0, { walk: true, door: 'e', doorAt: [610, 636], style: 'shed', open: true });
  bld('hangarA', 'Hangar A', -250, -208, 388, 438, 15.0, { walk: true, door: 'w', doorAt: [392, 434], style: 'hangar', open: true });
  bld('hangarB', 'Hangar B', -250, -208, 458, 508, 15.0, { walk: true, door: 'w', doorAt: [462, 504], style: 'hangar', open: true });
  bld('tower', 'Control Tower', -322, -312, 552, 562, 6.0, { walk: false, style: 'tower' });
  bld('fire', 'Crash Rescue', -300, -278, 560, 576, 7.0, { walk: true, door: 'n', doorAt: [-297.5, -284.5], style: 'shed', open: true });
  bld('rangeHouse', 'Range House', -96, -84, 868, 878, 3.6, { walk: false, style: 'block' });
  for (const [x, z] of [[-298, 300], [-270, 300], [-246, 318], [-298, 340], [-262, 345], [-238, 352]]) bld('mout', 'Training village', x - 6, x + 6, z - 5, z + 5, 3.2 + (x * 7 % 3 + 3) % 3 * 0.9, { walk: false, style: 'shell' });
  // the control tower's cab on its shaft (the shaft is the box above, the cab a wider box on top)
  box(-324, -310, 550, 564, 20.5, 'bldg', 15.5);
  // ---- inside the walk-in buildings: their walls (with door gaps) as collision, the upper floors solid ----
  for (const b of B.bldgs) {
    if (!b.walk) continue;
    const t = b.open ? 0.4 : 0.3, top = b.floors === 2 ? 3.6 + CY : b.h;
    const sides = { n: [b.x0, b.x1, b.z0, b.z0 + t, 'x'], s: [b.x0, b.x1, b.z1 - t, b.z1, 'x'], w: [b.x0, b.x0 + t, b.z0, b.z1, 'z'], e: [b.x1 - t, b.x1, b.z0, b.z1, 'z'] };
    for (const [k, [x0, x1, z0, z1, ax]] of Object.entries(sides)) {
      if (k === b.door) {
        const [a0, a1] = b.doorAt;
        if (ax === 'x') { box(x0, a0, z0, z1, b.h); box(a1, x1, z0, z1, b.h); box(a0, a1, z0, z1, b.h, 'bldg', b.open ? b.h - 1.5 : CY + 2.4); }
        else { box(x0, x1, z0, a0, b.h); box(x0, x1, a1, z1, b.h); box(x0, x1, a0, a1, b.h, 'bldg', b.open ? b.h - 1.5 : CY + 2.4); }
      } else box(x0, x1, z0, z1, b.h);
    }
    // the floors above, and the roof
    box(b.x0, b.x1, b.z0, b.z1, b.h + 0.4, 'bldg', b.open ? b.h - 0.3 : top);
    if (b.style === 'hangar') box(b.x0, b.x1, b.z0 + 5, b.z1 - 5, b.h + 5.2, 'bldg', b.h);
  }
  // furniture inside (bunks, tables, counters, racks) that you bump into
  const furn = (x0, x1, z0, z1, h) => box(x0, x1, z0, z1, CY + h, 'prop');
  B.furn = [];
  const F = (k, x0, x1, z0, z1, h, o = {}) => { B.furn.push(Object.assign({ kind: k, x0, x1, z0, z1, h }, o)); if (h > 0) furn(x0, x1, z0, z1, h); };
  // inside walls: [x0, x1, z0, z1] for a thin wall, with door gaps along it; the lintels over the gaps
  const D = (k, a) => B.decor.push(Object.assign({ kind: k }, a));
  const iwall = (b, x0, x1, z0, z1, gaps = [], sign = null) => {
    const ceil = b.floors === 2 ? CY + 3.4 : b.h - 0.5, alongX = x1 - x0 > z1 - z0;
    const a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1;
    let a = a0;
    const piece = (p0, p1, y0) => { const r = alongX ? [p0, p1, z0, z1] : [x0, x1, p0, p1]; B.iwalls.push({ x0: r[0], x1: r[1], z0: r[2], z1: r[3], y0, y1: ceil, b: b.id }); if (y0 <= CY + 0.1) box(r[0], r[1], r[2], r[3], ceil + 0.2); else box(r[0], r[1], r[2], r[3], ceil + 0.2, 'bldg', y0); };
    for (const [g0, g1] of gaps.concat([[a1, a1]])) { if (g0 > a) piece(a, g0, CY); if (g1 > g0) { piece(g0, g1, CY + 2.25); B.iwalls.push({ frame: true, alongX, x0: alongX ? g0 : x0, x1: alongX ? g1 : x1, z0: alongX ? z0 : g0, z1: alongX ? z1 : g1, b: b.id }); } a = g1; }
    if (sign) D('doorSign', { cell: sign.cell, x: sign.x, z: sign.z, f: sign.f });
  };
  const hq = B.bldgs.find(b => b.id === 'hq'), vcc = B.vcc;
  // the visitor center: the recruiting counter across the room, the staff's desks behind it; in front, rows of
  // chairs facing it, a TV, posters, the post's flag, a water cooler and a rack of leaflets
  F('counter', -110, -94, 528.4, 529.2, 1.1);
  B.spots.push({ id: 'enlist', x: -102, z: 530.4, r: 1.8 });
  for (const x of [-107.5, -97]) F('desk', x - 1.4, x + 1.4, 522.2, 523.8, 0.76);
  for (let r = 0; r < 3; r++) D('chairRow', { x0: -109.5, z: 535.4 + r * 2.2, n: 6, step: 0.62, h: Math.PI });
  for (let r = 0; r < 3; r++) F('', -109.8, -105.9, 535.1 + r * 2.2, 535.8 + r * 2.2, 0.5);
  for (let r = 0; r < 2; r++) D('chairRow', { x0: -98.5, z: 535.4 + r * 2.2, n: 6, step: 0.62, h: Math.PI }), F('', -98.8, -94.9, 535.1 + r * 2.2, 535.8 + r * 2.2, 0.5);
  D('tv', { x: vcc.x1 - 0.35, y: CY + 2.2, z: 536, f: '-x', w: 1.6, h: 0.9 });
  for (const [z, cell] of [[532.5, 'posterServe'], [537.5, 'posterSkills'], [541.8, 'posterServe']]) D('poster', { x: vcc.x0 + 0.33, y: CY + 1.7, z, f: '+x', cell, w: 0.9, h: 1.3 });
  D('flagStand', { x: -94.4, z: 527.4 }); D('flagStand', { x: -109.6, z: 527.4 });
  D('cooler', { x: -93.2, z: 541.8 }); D('leaflets', { x: -111.3, z: 529.8 }); D('plant', { x: -93.4, z: 530.2 }); D('plant', { x: -110.8, z: 543 });
  D('wallSign', { x: (vcc.x0 + vcc.x1) / 2, y: CY + 2.9, z: vcc.z0 + 0.33, f: '+z', cell: 'recruit', w: 4, h: 0.5 });
  // headquarters: a corridor across the building; north of it the commander's office (through the executive
  // officer's), the operations center and the admin office; south of it the conference room, the lobby by the
  // door and personnel
  iwall(hq, -181.7, -140.3, 533.9, 534.05, [[-177.6, -176.2], [-162.2, -159.8], [-147.7, -146.3]]);
  iwall(hq, -181.7, -167, 537.95, 538.1, [[-171.1, -169.7]]);
  iwall(hq, -155, -140.3, 537.95, 538.1, [[-152.1, -150.7]]);
  iwall(hq, -167.08, -166.92, 538.1, 545.7);
  iwall(hq, -155.08, -154.92, 538.1, 545.7);
  iwall(hq, -170.08, -169.92, 512.3, 533.9);
  iwall(hq, -152.08, -151.92, 512.3, 533.9);
  iwall(hq, -181.7, -170.08, 523.92, 524.08, [[-174.6, -173.2]]);
  D('doorSign', { cell: 'xo', x: -176.9, z: 533.84, f: '-z' }); D('doorSign', { cell: 'ops', x: -161, z: 533.84, f: '-z' }); D('doorSign', { cell: 'admin', x: -147, z: 533.84, f: '-z' });
  D('doorSign', { cell: 'conf', x: -170.4, z: 538.16, f: '+z' }); D('doorSign', { cell: 'pers', x: -151.4, z: 538.16, f: '+z' }); D('doorSign', { cell: 'cdr', x: -173.9, z: 524.14, f: '+z' });
  // the commander: a big desk, the flags behind it, a bookcase, two chairs for visitors
  F('desk', -177.6, -174.4, 516.4, 518.2, 0.76, { big: true });
  D('flagStand', { x: -178.2, z: 513.3 }); D('flagStand', { x: -173.8, z: 513.3 });
  F('bookcase', -181.4, -180.9, 514.5, 518.5, 2.0);
  D('chair', { x: -176.7, z: 520.4, h: Math.PI }); D('chair', { x: -175.3, z: 520.4, h: Math.PI });
  // the executive officer
  F('desk', -177.4, -174.6, 527.4, 529.0, 0.76); F('files', -181.4, -180.9, 525.5, 528.5, 1.3);
  // operations: the map table in the middle, a wall of screens, consoles along the sides
  F('opsTable', -166, -156, 520.5, 527, 0.9);
  D('opsWall', { x0: -168.5, x1: -153.5, y0: CY + 1.3, y1: CY + 3.1, z: 512.36 });
  for (const z of [516, 520.5, 525]) F('console', -169.6, -168.6, z - 1.2, z + 1.2, 0.76, { face: '-x' });
  for (const z of [516, 520.5, 525]) F('console', -153.4, -152.4, z - 1.2, z + 1.2, 0.76, { face: '+x' });
  // admin: desks in pairs, filing cabinets
  for (const [x, z] of [[-149, 516.5], [-144.4, 516.5], [-149, 523.5], [-144.4, 523.5]]) F('desk', x - 1.3, x + 1.3, z - 0.8, z + 0.8, 0.76);
  F('files', -141.0, -140.5, 527, 533, 1.3);
  // the conference room: a long table, chairs round it, a screen on the end wall
  F('confTable', -179.5, -169.5, 540.9, 543.1, 0.76);
  for (let k = 0; k < 6; k++) { const x = -178.6 + k * 1.65; D('chair', { x, z: 540.2, h: 0 }); D('chair', { x, z: 543.8, h: Math.PI }); }
  D('tv', { x: hq.x0 + 0.33, y: CY + 1.8, z: 542, f: '+x', w: 2.2, h: 1.2, cell: 'brief' });
  // the lobby: the front desk, the emblem, the chain of command on the wall, the colors
  F('counter', -164.5, -157.5, 540.2, 541.0, 1.05);
  D('photos', { x0: -166.6, x1: -166.6, z0: 539.5, z1: 544.5, y: CY + 1.8, f: '+x' });
  D('flagStand', { x: -156, z: 539 }); D('plant', { x: -165.8, z: 545 }); D('plant', { x: -155.9, z: 545 });
  // personnel: two desks and a wall of files
  for (const x of [-151.5, -145]) F('desk', x - 1.3, x + 1.3, 541.2, 542.8, 0.76);
  F('files', -154.6, -154.1, 538.6, 543.6, 1.3); F('files', -141.0, -140.5, 538.6, 545.2, 1.3);
  // the troop clinic: the waiting room and the front desk by the door, a corridor; exam rooms and the treatment
  // ward with its beds behind; the pharmacy window
  const cl = B.bldgs.find(b => b.id === 'clinic');
  iwall(cl, -131.08, -130.92, 702.3, 721.7, [[708.6, 711.4]]);
  iwall(cl, -130.92, -112.3, 711.92, 712.08, [[-128.2, -126.8], [-122.2, -120.8], [-116.2, -114.8]]);
  iwall(cl, -124.58, -124.42, 702.3, 711.92); iwall(cl, -118.58, -118.42, 702.3, 711.92);
  D('doorSign', { cell: 'exam1', x: -127.5, z: 712.16, f: '+z' }); D('doorSign', { cell: 'exam2', x: -121.5, z: 712.16, f: '+z' }); D('doorSign', { cell: 'ward', x: -115.5, z: 712.16, f: '+z' });
  F('counter', -137.2, -136.4, 712.5, 717.5, 1.05);
  B.spots.push({ id: 'clinic', x: -138.3, z: 715, r: 1.7 });
  for (let r = 0; r < 2; r++) D('chairRow', { x0: -138.8 + r * 0, z: 703.6 + r * 2.0, n: 5, step: 0.62, h: 0 });
  for (let r = 0; r < 2; r++) F('', -139.1, -135.9, 703.3 + r * 2.0, 704.0 + r * 2.0, 0.5);
  D('tv', { x: cl.x0 + 0.33, y: CURB + 2.1, z: 718.5, f: '+x', w: 1.3, h: 0.75, cell: 'tv' });
  D('poster', { x: -131.2, y: CURB + 1.7, z: 705, f: '-x', cell: 'posterHealth', w: 0.9, h: 1.3 });
  D('plant', { x: -138.8, z: 721.2 });
  for (const x of [-127.5, -121.5]) { F('examTable', x - 0.4, x + 0.4, 704.2, 706.2, 0.8); F('desk', x - 1.0, x + 1.3, 709.4, 710.6, 0.76); D('medCab', { x: x + 1.8, z: 702.6 }); }
  for (const z of [704, 707.4]) F('bed', -117.2, -115.0, z - 0.5, z + 0.5, 0.65);
  for (const z of [704, 707.4]) F('bed', -114.6, -112.6, z - 0.5, z + 0.5, 0.65);
  F('counter', -122, -114, 716.4, 717.2, 1.05);
  for (let k = 0; k < 3; k++) F('shelf', -121 + k * 2.6, -119 + k * 2.6, 720.4, 721.4, 1.8);
  // the crash rescue station: a fire truck bay open to the apron, the crew's gear on the walls
  const fr = B.bldgs.find(b => b.id === 'fire');
  for (let k = 0; k < 5; k++) F('wlocker', -299.6, -299.0, 563 + k * 1.0, 563.9 + k * 1.0, 2.0);
  F('rack', -296, -287, 575.1, 575.7, 1.9);
  D('hoseReel', { x: -280, z: 566 }); D('hoseReel', { x: -280, z: 570 });
  void fr;
  // barracks A: two rows of bunk beds and wall lockers on the ground floor
  for (let k = 0; k < 9; k++) { const x = -200 + k * 5.6; F('bunk', x, x + 2.1, 661.2, 662.2, 1.75); F('bunk', x, x + 2.1, 673.8, 674.8, 1.75); F('wlocker', x + 2.4, x + 3.3, 660.35, 660.95, 2.0); F('wlocker', x + 2.4, x + 3.3, 675.05, 675.65, 2.0); }
  // the dining hall: the serving line along the east wall, rows of tables
  F('serve', -112, -107.4, 663, 689, 1.0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) F('messTable', -136 + c * 7, -131 + c * 7, 664 + r * 6.5, 665.6 + r * 6.5, 0.76);
  // the exchange: shelves and a till
  for (let r = 0; r < 3; r++) F('shelf', -134, -116, 734 + r * 4, 734.8 + r * 4, 1.8);
  F('till', -138.5, -136.5, 744, 747, 1.0);
  B.spots.push({ id: 'px', x: -135.3, z: 745.5, r: 1.6 });
  // the arms room: racks behind a window
  F('cage', -132, -114, 527.8, 528.2, 4.8);
  F('rack', -131, -115, 516.4, 517.3, 1.9); F('rack', -131.6, -130.7, 518, 527, 1.9);
  B.spots.push({ id: 'arms', x: -123.5, z: 529.4, r: 1.8 });
  // the gym: racks, benches, bags
  for (const x of [-100, -94, -88]) F('rack', x, x + 1.6, 640, 642, 2.1);
  for (const x of [-99, -93, -87, -81]) F('weightBench', x, x + 1.2, 630, 632.4, 0.55);
  for (const x of [-98, -90, -82]) circ(x, 622, 0.32, CY + 2.2);
  // ---- the perimeter: chain link with barbed wire, towers at the corners and along the long sides ----
  const fence = (ax, az, bx, bz, gaps = []) => {
    B.fences.push({ ax, az, bx, bz, gaps });
    const vert = ax === bx, t = 0.15, h = CY + 3.2;
    const a0 = vert ? Math.min(az, bz) : Math.min(ax, bx), a1 = vert ? Math.max(az, bz) : Math.max(ax, bx);
    let a = a0;
    for (const [g0, g1] of gaps.concat([[a1, a1]])) { if (g0 > a) { if (vert) box(ax - t, ax + t, a, g0, h, 'fence'); else box(a, g0, az - t, az + t, h, 'fence'); } a = g1; }
  };
  fence(B.x0, B.z0, -64, B.z0); fence(B.x0, B.z1, -64, B.z1); fence(B.x0, B.z0, B.x0, B.z1);
  for (const [x, z] of [[B.x0 + 4, B.z0 + 4], [B.x0 + 4, B.z1 - 4], [-74, B.z0 + 4], [-74, B.z1 - 4], [-240, B.z0 + 4], [-240, B.z1 - 4], [B.x0 + 4, 612]]) { B.towers.push({ x, z }); for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) circ(x + dx, z + dz, 0.15, CY + 6); }
  // ---- the gate: a guard booth on the island, barrier arms, a sign by the road ----
  B.gate = { booth: { x0: -82, x1: -76, z0: 558.6, z1: 561.4 }, armIn: { x: -86, z0: 553, z1: 559 }, armOut: { x: -70, z0: 561, z1: 567 }, open: [0, 0] };
  box(-82, -76, 558.6, 561.4, CY + 3.2);
  box(-96, -70, 559.3, 560.7, CY + 0.3, 'prop');
  B.gateArms = [box(-86.3, -85.7, 553.2, 558.8, CY + 1.25, 'gate'), box(-70.3, -69.7, 561.2, 566.8, CY + 1.25, 'gate')];
  circ(-86, 559.6, 0.25, CY + 1.3); circ(-70, 560.4, 0.25, CY + 1.3);
  // ---- the training areas ----
  // the range: ten lanes with target frames, a berm behind them, a tower on the firing line
  for (let k = 0; k < 10; k++) { const x = -195 + k * 10; B.lanes.push({ x, z: 880, tz: 932 }); box(x - 0.9, x + 0.9, 929.8, 930.2, CY + 1.9, 'prop'); }
  box(-205, -95, 950, 964, CY + 5.5, 'wall');
  box(-150.5, -147.5, 862, 865, CY + 6.5);
  // the obstacle course: a wall, log hurdles, a crawl, tyres, a rope frame, a balance beam
  const ob = (k, x0, x1, z0, z1, h) => { B.obstacles.push({ k, x0, x1, z0, z1, h }); if (h > 0.25) box(x0, x1, z0, z1, CY + h, 'prop'); };
  ob('wall', -100, -82, 790, 790.4, 2.1); ob('logs', -100, -82, 800, 800.4, 0.75); ob('logs', -100, -82, 806, 806.4, 1.05);
  ob('net', -100, -82, 814, 824, 0.0); ob('tires', -100, -82, 830, 838, 0.0); ob('ropes', -100, -82, 844, 846, 4.6); ob('beam', -92, -90, 850, 860, 0.9);
  // the ammunition bunkers: earth-covered half-cylinders with steel doors facing the road
  for (let k = 0; k < 3; k++) { const x = -190 + k * 24; B.bunkers.push({ x, z: 300, w: 12, d: 22 }); box(x - 6, x + 6, 289, 311, CY + 5.2); }
  // fuel tanks by the apron and the motor pool, the water tower, the radio mast
  for (const [x, z] of [[-231, 548], [-221, 548]]) circ(x, z, 3.6, CY + 7.5);
  for (const [x, z] of [[-238, 742], [-230, 742]]) circ(x, z, 2.4, CY + 4.5);
  B.waterTower = { x: -100, z: 576 }; for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) circ(-100 + dx, 576 + dz, 0.25, CY + 30);
  B.mast = { x: -195, z: 480 }; circ(-195, 480, 1.2, 40);
  // flagpoles in front of headquarters and at the gate
  for (const [x, z] of [[-161, 552], [-106, 548]]) circ(x, z, 0.12, 13);
  // ---- where everything is parked: [x, z (model centre), heading, type] ----
  const bay = (x, z, h, type, row) => B.bays.push({ x, z, h, type, row });
  // motor pool: tanks and the IFVs nose to the north, the wheeled fleet in rows
  ['tank', 'tank', 'tank', 'ifv', 'ifv'].forEach((t, i) => bay(-318 + i * 6.5, 662, Math.PI, t, 'armor'));
  ['apc8', 'apc8', 'apc8', 'mrap', 'mrap'].forEach((t, i) => bay(-318 + i * 6.2, 690, Math.PI, t, 'wheels'));
  ['cargo6', 'cargo6', 'cargo6', 'tanker8'].forEach((t, i) => bay(-318 + i * 6.0, 722, Math.PI, t, 'trucks'));
  ['mutt', 'mutt', 'mutt', 'mutt', 'mutt', 'mutt'].forEach((t, i) => bay(-282 + i * 4.2, 690, Math.PI, t, 'mutts'));
  bay(-262, 722, Math.PI, 'mrap', 'trucks'); bay(-254, 722, Math.PI, 'cargo6', 'trucks');
  // the artillery park: two howitzers and two rocket launchers beside the armor
  ['spg', 'spg'].forEach((t, i) => bay(-318 + i * 7.5, 741, Math.PI, t, 'arty'));
  ['mlrs', 'mlrs'].forEach((t, i) => bay(-301 + i * 6.0, 741, Math.PI, t, 'arty'));
  // in the maintenance hall: a truck and an APC being worked on
  bay(-318, 616, Math.PI / 2, 'cargo6', 'shop'); bay(-316, 630, Math.PI / 2, 'apc8', 'shop');
  // the crash tender in its bay at the rescue station, nose to the open door
  bay(-290.5, 568.5, Math.PI, 'arff', 'fire');
  // by headquarters and the gate: a few utility trucks; an MP truck at the gate
  bay(-150, 549.4, Math.PI / 2, 'mutt', 'hq'); bay(-144.5, 549.4, Math.PI / 2, 'mutt', 'hq'); bay(-96, 547.5, Math.PI / 2, 'mutt', 'gate');
  // ---- aircraft on the apron and in the hangars ----
  B.pads = [{ x: -312, z: 398 }, { x: -312, z: 426 }, { x: -312, z: 454 }, { x: -312, z: 482 }, { x: -280, z: 398 }, { x: -280, z: 426 }];
  const air = (x, z, h, type) => B.air.push({ x, z, h, type });
  air(-312, 398, Math.PI / 2, 'uh'); air(-312, 426, Math.PI / 2, 'uh'); air(-312, 454, Math.PI / 2, 'ah'); air(-312, 482, Math.PI / 2, 'ah');
  air(-280, 398, Math.PI / 2, 'ch');
  air(-289, 515, Math.PI / 2, 'fj'); air(-271, 532, Math.PI / 2, 'fj');
  air(-232, 413, -Math.PI / 2, 'fj'); air(-232, 483, -Math.PI / 2, 'uh');
  // ---- things to do ----
  City.places.baseGate = { x: -60, z: 556.5, h: -Math.PI / 2 };
  // keep the strip outside the wall clear for the gate road
  const clearR = (x0, x1, z0, z1) => {
    const inR = (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
    City.trees = City.trees.filter(t => !inR(t.x, t.z)); City.small = City.small.filter(s => !inR(s.x, s.z));
    City.circles = City.circles.filter(c => !((c.kind === 'tree' || c.kind === 'prop' || c.kind === 'lamp') && inR(c.x, c.z)));
    City.lamps = City.lamps.filter(l => !inR(l.x, l.z));
  };
  clearR(-64, -7, B.gateZ0 - 4, B.gateZ1 + 4);
  // nothing from the city's dressing on the post itself
  clearR(B.x0 - 5, -64, B.z0 - 5, B.z1 + 5);
}
