// ============================================================
// The laundromat (V49): every LAUNDROMAT on the signs is a working one now. Front-loading washers down the left
// wall (white enamel, a round glass door on a chrome ring, the drum behind it, a coin slot and a little display),
// dryers stacked two high down the right (stainless, bigger doors, the drum lit warm inside while it runs), a
// long folding table down the middle with wire carts beside it, a change machine and a soap machine on the back
// wall by the wash-and-fold counter, plastic chairs in the window, a TV, a notice board. Whatever's in a machine
// that's running turns in its drum (washers sloshing, suds on the glass; dryers tumbling); 10zj_laundry.js runs
// the place: the customers with their bags, the machines, and your own wash. The washer and dryer at home are
// drawn here too.
// ============================================================
const LAUN = {
  wPitch: 0.72,            // washers: one every so often down the left wall
  dPitch: 0.8,             // dryers: a stack of two every so often down the right
  washS: 26, dryS: 32,     // how long a wash and a dry run (s; the clock's minutes go a second each)
  names: ['Suds City', 'Spin Cycle', 'Bayside Wash & Fold', 'Clean Getaway', 'The Wash House', 'Bubbles Laundromat', 'Coin-Op Laundry', 'Fresh & Folded'],
  // what's in people's loads: their clothes' colours
  cloth: ['#1a1a1c', '#f2efe6', '#5b5f66', '#1d2433', '#b9a888', '#a8323a', '#2d4fa1', '#d4892a', '#3a5578', '#c46a8a', '#4a5238', '#e8e2d4', '#7a8ea8', '#e8a33a', '#2f8a8a'],
};
const _lnM = new THREE.Matrix4(), _lnV = new THREE.Vector3();
const LaundryArt = {
  mats: null, geos: null,
  init() {
    if (this.mats) return;
    this.mats = {
      // a load in the drum (vertex colours; lit), the water and suds (translucent), the dryer's warm light, the display
      load: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }),
      water: new THREE.MeshStandardMaterial({ color: 0x9cc8e0, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0, depthWrite: false }),
      suds: new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.55, metalness: 0 }),
      warm: new THREE.MeshBasicMaterial({ color: 0xffb46a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }),
      led: new THREE.MeshBasicMaterial({ color: 0x58ffb0, toneMapped: false }),
      folded: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }),
    };
    this.geos = { lump: new THREE.IcosahedronGeometry(1, 1), disc: new THREE.CircleGeometry(1, 28), led: new THREE.PlaneGeometry(0.07, 0.025) };
  },
  // ---------- the room ----------
  fit(B, W, D, R, s, f) {
    this.init();
    const pb = B.pb, F = IN_F;
    f.floor = 'terra'; f.wall = R() < 0.5 ? '#eef1ee' : '#f0eee8'; f.lights = 'panel'; f.lightK = 2.8; f.lightCol = '#f2f6ff'; f.base = '#9aa0a6';
    const washers = [], dryers = [];
    // the washers down the left wall, from the back to short of the window
    for (let z = -D + 0.45 + LAUN.wPitch / 2; z <= -1.75; z += LAUN.wPitch) {
      this.washer(B, 0.37, z, R);
      washers.push({ x: 0.37, z, y: F + 0.44, h: Math.PI / 2, k: washers.length, stand: { x: 1.12, z, h: -Math.PI / 2 } });
    }
    // the dryers down the right wall, two high (the door end clear)
    const dz1 = -IN_DOOR_W - 0.6;
    if (W > 3.6) for (let z = -D + 0.45 + LAUN.dPitch / 2; z <= dz1; z += LAUN.dPitch) {
      for (const lvl of [0, 1]) { this.dryer(B, W - 0.39, z, lvl, R); dryers.push({ x: W - 0.39, z, y: F + 0.45 + lvl * 0.9, lvl, h: -Math.PI / 2, k: dryers.length, stand: { x: W - 1.18, z, h: Math.PI / 2 } }); }
    }
    // the back wall: the change machine and the soap machine, the wash-and-fold counter
    const bx0 = 0.95, bx1 = W - (W > 3.6 ? 0.95 : 0.3);
    let change = null, soap = null, counter = null;
    if (bx1 - bx0 > 0.5) {
      change = { x: bx0 + 0.22, z: -D + 0.24, h: 0, stand: { x: bx0 + 0.22, z: -D + 0.95, h: Math.PI } };
      this.changeMachine(B, change.x, -D);
      if (bx1 - bx0 > 1.2) { soap = { x: bx0 + 0.78, z: -D + 0.24 }; this.soapMachine(B, soap.x, -D, R); }
      if (bx1 - bx0 > 3.0) {
        const cx0 = bx1 - 1.7, cx1 = bx1 - 0.1;
        FK.counter(pb, cx0, cx1, -D + 0.75, -D + 1.15, 1.02, '#3a6a8a', '#e8e6e0');
        // (behind it: the shelves of bundles waiting to be picked up, wrapped and ticketed)
        for (let k = 0; k < 3; k++) {
          const y = F + 0.3 + k * 0.55;
          pb.box(cx0 + 0.1, cx1 - 0.1, y, y + 0.03, -D, -D + 0.42, _ic('#c8ccd0'), RM.metal);
          for (let x = cx0 + 0.2; x < cx1 - 0.3; x += 0.34) {
            const c = _ic(['#cfe0f0', '#dfe8f2', '#e8eef4'][Math.floor(R() * 3)]);
            pb.geo(roundBox(0.3, 0.2 + R() * 0.12, 0.34, 0.05), barbM(x + 0.15, y + 0.15, -D + 0.22), c, [0.25, 0]);
            pb.box(x + 0.1, x + 0.2, y + 0.12, y + 0.2, -D + 0.04, -D + 0.05, _ic('#f2f0ea'), [0.6, 0]);
          }
        }
        pb.geo(roundBox(0.3, 0.12, 0.26, 0.02), barbM(cx1 - 0.35, F + 1.08, -D + 0.95), _ic('#1a1a1c'), BRM.plastic);    // the register
        counter = { x: (cx0 + cx1) / 2, z: -D + 0.95, stand: { x: (cx0 + cx1) / 2, z: -D + 1.6, h: Math.PI } };
        f.staff.push({ x: (cx0 + cx1) / 2, z: -D + 0.42, h: 0, role: 'attendant', look: { shirt: ['#3a6a8a', '#2a2c30', '#e8e2d4'][Math.floor(R() * 3)], phone: false } });
      }
    }
    // the folding table down the middle, the wire carts by it
    let table = null;
    const tz0 = -D + 1.7, tz1 = -2.0;
    if (W > 3.8 && tz1 - tz0 > 1.2) {
      const tx = W * 0.5 - 0.05;
      FK.table(pb, tx, (tz0 + tz1) / 2, 0.8, tz1 - tz0, '#f2f0ea', '#a8adb2', false, 0.92);
      pb.box(tx - 0.38, tx + 0.38, F + 0.22, F + 0.25, tz0 + 0.1, tz1 - 0.1, _ic('#c8ccd0'), RM.metal);      // (a shelf under it)
      table = { x: tx, z0: tz0, z1: tz1 };
      for (let z = tz0 + 0.5; z < tz1 - 0.4; z += 1.6) this.cart(pb, tx + 0.75, z);
    }
    // the chairs in the window, facing in; a plant; the TV over the dryers; the notice board over the washers
    const chairs = [];
    const xEnd = W - IN_DOOR_W - 0.35;
    for (let x = 0.5; x < xEnd - 0.2; x += 0.56) {
      FK.chair(pb, x, -0.7, Math.PI, ['#e8a03a', '#3a7ab8', '#e8a03a'][chairs.length % 3], '#8a8c8e');
      chairs.push({ x, z: -0.72, h: Math.PI });
    }
    if (xEnd > 1.4) FK.plant(pb, Math.min(xEnd, W - IN_DOOR_W - 0.25), -0.4, 1.0);
    if (dryers.length > 3) FK.screen(B, R() < 0.5 ? ATLAS_CELL.tvNews : ATLAS_CELL.tvSport, W - 0.05, F + 2.45, (dryers[0].z + dryers[dryers.length - 1].z) / 2, 1.1, 0.62, '-x');
    if (washers.length > 3) {
      const nz0 = washers[1].z, nz1 = Math.min(washers[washers.length - 1].z, nz0 + 2.4);
      pb.box(0, 0.03, F + 1.45, F + 2.2, nz0, nz1, _ic('#b88a5a'), [0.85, 0]);
      for (let k = 0; k < 9; k++) {
        const z = nz0 + 0.12 + R() * (nz1 - nz0 - 0.4), y = F + 1.55 + R() * 0.45, w = 0.12 + R() * 0.12;
        pb.box(0.03, 0.035, y, y + w * 1.25, z, z + w, _ic(['#f2f0ea', '#f2e6a0', '#a8d8f2', '#f2c0c8'][Math.floor(R() * 4)]), [0.7, 0]);
      }
    }
    // spots: E by the washers (your wash), at the counter (wash and fold)
    const midW = washers[Math.min(washers.length - 1, Math.floor(washers.length / 2))];
    if (midW) f.spots.push({ x: 1.25, z: midW.z, r: Math.max(1.5, washers.length * LAUN.wPitch / 2), text: () => Laundry.promptText('self'), fn: (sp, shop) => Laundry.walkIn(shop) });
    // (V125: with marked money on you, the counter has a back room too; no counter, a door at the back by the change machine)
    if (counter) f.spots.push({ x: counter.stand.x, z: counter.stand.z, r: 1.1, text: () => StoreRob.marked() > 0 ? `${Laundry.promptText('fold')} · or the back room` : Laundry.promptText('fold'), fn: (sp, shop) => StoreRob.marked() > 0 ? StoreRob.openWash(() => Laundry.washFold(shop)) : Laundry.washFold(shop) });
    else if (change) f.spots.push({ x: change.stand.x, z: change.stand.z, r: 0.8, text: () => StoreRob.marked() > 0 ? `Knock on the back door (wash ${fmtMoney(StoreRob.marked())} of marked notes)` : 'Knock on the back door', fn: () => StoreRob.openWash() });
    f.laundry = { washers, dryers, chairs, table, change, soap, counter, W, D, door: { x: W - IN_DOOR_W / 2, z: -0.6 }, name: LAUN.names[Math.floor(R() * LAUN.names.length)] };
    for (const c of chairs) f.seats.push({ x: c.x, z: c.z, h: c.h, laundry: true });
  },
  // a front-loading washer against the left wall, its front facing +x (centre x, z; F the floor)
  washer(B, x, z, R, F = IN_F) {
    const pb = B.pb, enamel = _ic(R() < 0.8 ? '#eeedea' : '#e4e8ec');
    this.cabinet(pb, x, F + 0.01, z, 0.68, 0.9, 0.66, 0.32, F + 0.42, 0.2, 1, enamel, [0.32, 0]);
    // the control panel along the top of the front: the soap drawer, the coin slot, the display, the knob
    pb.box(x + 0.33, x + 0.345, F + 0.75, F + 0.88, z - 0.31, z + 0.31, _ic('#2a2d33'), [0.35, 0.1]);
    pb.box(x + 0.34, x + 0.35, F + 0.78, F + 0.85, z - 0.29, z - 0.13, _ic('#d8dadc'), [0.3, 0.2]);
    pb.box(x + 0.345, x + 0.36, F + 0.79, F + 0.84, z - 0.06, z + 0.06, _ic('#9aa0a6'), BRM.chrome);
    pb.box(x + 0.355, x + 0.362, F + 0.805, F + 0.825, z - 0.04, z + 0.04, _ic('#141416'), [0.3, 0]);
    B.gl.box(x + 0.345, x + 0.348, F + 0.8, F + 0.83, z + 0.1, z + 0.18, _ic('#1a6a4a'), [1, 0]);
    pb.geo(barbCyl(0.028, 0.028, 0.03, 14), barbM(x + 0.355, F + 0.815, z + 0.24, 0, 0, Math.PI / 2), _ic('#c8ccd0'), BRM.chrome);
    // the door: a chrome ring round the glass, the drum behind (dark steel)
    this.door(B, x + 0.34, F + 0.42, z, 0.19, 0.026, 0.28, '#4a4e54');
    pb.box(x + 0.33, x + 0.342, F + 0.02, F + 0.1, z - 0.31, z + 0.31, _ic('#5a5e64'), [0.5, 0.1]);   // the kick plate
  },
  // a dryer, its front facing -x (dir -1: down the right wall) or +x (1); lvl 0 below, 1 stacked on top; white
  // enamel like the washer (at home) or stainless (a laundromat's)
  dryer(B, x, z, lvl, R, F = IN_F, dir = -1, white = false) {
    const pb = B.pb, y0 = F + lvl * 0.9, body = _ic(white ? '#eeedea' : '#b8bec4');
    const fx = (a, b) => [Math.min(x + dir * a, x + dir * b), Math.max(x + dir * a, x + dir * b)];
    this.cabinet(pb, x, y0 + 0.02, z, 0.72, 0.86, 0.74, 0.42, y0 + 0.38, 0.265, dir, body, white ? [0.32, 0] : [0.32, 0.75]);
    let [a0, a1] = fx(0.358, 0.37); pb.box(a0, a1, y0 + 0.73, y0 + 0.86, z - 0.35, z + 0.35, _ic('#1e2024'), [0.3, 0.1]);
    [a0, a1] = fx(0.365, 0.375); pb.box(a0, a1, y0 + 0.77, y0 + 0.83, z - 0.32, z - 0.2, _ic('#9aa0a6'), BRM.chrome);
    [a0, a1] = fx(0.369, 0.372); B.gl.box(a0, a1, y0 + 0.775, y0 + 0.81, z - 0.06, z + 0.06, _ic('#6a2a1a'), [1, 0]);
    this.door(B, x + dir * 0.36, y0 + 0.38, z, 0.255, 0.03, 0.4, '#9aa0a6', dir);
    [a0, a1] = fx(0.358, 0.368); pb.box(a0, a1, y0 + 0.08, y0 + 0.11, z - 0.16, z + 0.16, _ic('#1e2024'), [0.4, 0]);       // the lint screen
  },
  // a machine's cabinet, open behind its door: a solid block at the back, then side walls, a top and a floor round
  // the drum, and the front panel with a round hole where the door is (centre x, its depth along x, facing dir;
  // front: how deep the open part is; the door at height dy, radius r)
  cabinet(pb, x, y0, z, depth, h, w, front, dy, r, dir, col, rm) {
    const xf = x + dir * depth / 2, xw = x - dir * depth / 2, xm = xf - dir * front;
    pb.geo(roundBox(depth - front + 0.04, h, w, 0.03), barbM((xw + xm) / 2 + dir * 0.02, y0 + h / 2, z), col, rm);
    const a0 = Math.min(xm, xf), a1 = Math.max(xm, xf);
    pb.box(a0, a1, y0, y0 + h, z - w / 2, z - w / 2 + 0.015, col, rm); pb.box(a0, a1, y0, y0 + h, z + w / 2 - 0.015, z + w / 2, col, rm);
    pb.box(a0, a1, y0 + h - 0.03, y0 + h, z - w / 2, z + w / 2, col, rm); pb.box(a0, a1, y0, y0 + 0.03, z - w / 2, z + w / 2, col, rm);
    // (the front: the panel's outline with the door's hole cut in it)
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
    const hole = new THREE.Path(); hole.absarc(0, dy - y0, r, 0, TAU, true); sh.holes.push(hole);
    const g = new THREE.ShapeGeometry(sh, 24);
    pb.geo(g, barbM(xf, y0, z, dir > 0 ? Math.PI / 2 : -Math.PI / 2), col, rm);
  },
  // a round door facing +x (dir 1) or -x (-1) at (x, y, z): the ring, the glass, the drum's bore and its back
  door(B, x, y, z, r, tube, depth, drum, dir = 1) {
    const pb = B.pb, h = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    pb.geo(new THREE.TorusGeometry(r, tube, 10, 36), barbM(x + dir * 0.012, y, z, h), _ic('#d8dcdf'), BRM.chrome);
    // (the bore: an open cylinder lying along x, and the drum's back)
    _lnM.makeRotationZ(Math.PI / 2).setPosition(x - dir * depth / 2, y, z);
    pb.geo(barbCyl(r - 0.012, r - 0.012, depth, 28, true), _lnM.clone(), _ic(drum), [0.35, 0.8]);
    pb.geo(barbCyl(r - 0.01, r - 0.01, 0.01, 28), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x - dir * depth, y, z), _ic(drum).multiplyScalar(0.6), [0.45, 0.6]);
    // (the glass, in the room's glass: see-through, a little tinted)
    const N = 28, g = B.gs, gx = x + dir * 0.006;
    for (let i = 0; i < N; i++) {
      const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, rr = r - 0.004;
      g.quad([gx, y, z], [gx, y, z], [gx, y + Math.sin(a1) * rr, z + Math.cos(a1) * rr * dir], [gx, y + Math.sin(a0) * rr, z + Math.cos(a0) * rr * dir], _ic('#ffffff'), [0.05, 0]);
    }
  },
  changeMachine(B, x, zw) {
    const pb = B.pb, F = IN_F;
    pb.box(x - 0.2, x + 0.2, F, F + 1.6, zw, zw + 0.42, _ic('#c8cdd2'), [0.3, 0.75]);
    B.gl.box(x - 0.17, x + 0.17, F + 1.35, F + 1.52, zw + 0.42, zw + 0.425, _ic('#3a8ad8'), [1, 0]);
    pb.box(x - 0.1, x + 0.1, F + 1.06, F + 1.1, zw + 0.42, zw + 0.44, _ic('#141416'), [0.3, 0]);        // the bill slot
    pb.box(x - 0.08, x + 0.08, F + 0.84, F + 0.98, zw + 0.42, zw + 0.43, _ic('#1a1c20'), [0.2, 0.2]);   // the keypad panel
    pb.box(x - 0.11, x + 0.11, F + 0.3, F + 0.44, zw + 0.42, zw + 0.52, _ic('#9aa0a6'), BRM.chrome);     // the coin cup
  },
  soapMachine(B, x, zw, R) {
    const pb = B.pb, F = IN_F, blue = _ic('#2a5a9a');
    // (a cabinet open behind its glass: the back, the sides, the top with its lit sign, the tray at the bottom)
    pb.box(x - 0.28, x + 0.28, F, F + 1.75, zw, zw + 0.28, blue, [0.35, 0.2]);
    pb.box(x - 0.28, x - 0.25, F, F + 1.75, zw + 0.28, zw + 0.5, blue, [0.35, 0.2]); pb.box(x + 0.25, x + 0.28, F, F + 1.75, zw + 0.28, zw + 0.5, blue, [0.35, 0.2]);
    pb.box(x - 0.28, x + 0.28, F + 1.5, F + 1.75, zw + 0.28, zw + 0.5, blue, [0.35, 0.2]); pb.box(x - 0.28, x + 0.28, F, F + 0.58, zw + 0.28, zw + 0.5, blue, [0.35, 0.2]);
    pb.box(x - 0.25, x + 0.25, F + 0.58, F + 1.5, zw + 0.27, zw + 0.28, _ic('#e8eef2'), [0.5, 0]);
    for (let r = 0; r < 4; r++) pb.box(x - 0.25, x + 0.25, F + 0.6 + r * 0.22, F + 0.615 + r * 0.22, zw + 0.28, zw + 0.46, _ic('#c8ccd0'), RM.metal);
    B.gl.box(x - 0.25, x + 0.25, F + 1.55, F + 1.7, zw + 0.5, zw + 0.505, _ic('#f2e6a0'), [1, 0]);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
      const y = F + 0.62 + r * 0.22, xx = x - 0.21 + c * 0.105;
      pb.box(xx - 0.035, xx + 0.035, y, y + 0.14, zw + 0.3, zw + 0.36, _ic(['#e86a2a', '#2ab8d8', '#f2d23a', '#7a3ad8', '#2ab85a'][(c + r) % 5]), [0.4, 0]);
    }
    B.gs.quad([x - 0.25, F + 0.58, zw + 0.5], [x + 0.25, F + 0.58, zw + 0.5], [x + 0.25, F + 1.5, zw + 0.5], [x - 0.25, F + 1.5, zw + 0.5], _ic('#ffffff'), [0.05, 0]);
    pb.box(x - 0.15, x + 0.15, F + 0.25, F + 0.38, zw + 0.5, zw + 0.56, _ic('#141416'), [0.4, 0]);
  },
  // a wire laundry cart: a basket on a chrome frame, casters, a rail for hangers
  cart(pb, x, z) {
    const F = IN_F, ch = _ic('#c8ccd0');
    for (const [a, b] of [[-0.22, -0.3], [0.22, -0.3], [-0.22, 0.3], [0.22, 0.3]]) {
      pb.box(x + a - 0.012, x + a + 0.012, F + 0.06, F + 1.55, z + b - 0.012, z + b + 0.012, ch, BRM.chrome);
      pb.geo(barbSph(0.035), barbM(x + a, F + 0.035, z + b), _ic('#1a1a1c'), BRM.rubber);
    }
    pb.box(x - 0.24, x + 0.24, F + 0.48, F + 0.82, z - 0.32, z + 0.32, _ic('#d8dcdf'), [0.5, 0.6]);
    pb.box(x - 0.23, x + 0.23, F + 0.5, F + 0.52, z - 0.31, z + 0.31, _ic('#8a8e92'), [0.6, 0.4]);
    pb.box(x - 0.012, x + 0.012, F + 1.53, F + 1.56, z - 0.32, z + 0.32, ch, BRM.chrome);
  },
  // ---------- what's in a machine: the load turning in the drum (and the water and the suds in a washer) ----------
  // m: the machine (in its parent's frame: a room's group, or the scene at home; m.dir which way it faces, +x 1 or
  // -x -1); cols: the load's colours. Returns what turns, added to the parent
  load(parent, m, cols, washer) {
    this.init();
    const g = new THREE.Group(), r = washer ? 0.165 : 0.23, depth = washer ? 0.26 : 0.38;
    // the clothes: lumps of colour round the inside of the drum, most at the bottom
    const pos = [], col = [], idx = [], lump = this.geos.lump, LP = lump.attributes.position, LI = lump.index;
    const n = washer ? 16 : 20, c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, rr = r * (0.55 + Math.random() * 0.35);
      const cy = Math.sin(a) * rr, cz = Math.cos(a) * rr, cx = -(0.04 + Math.random() * (depth - 0.08));
      const sx = 0.035 + Math.random() * 0.04, sy = 0.03 + Math.random() * 0.03, sz = 0.05 + Math.random() * 0.05;
      c.set(cols[i % cols.length]).multiplyScalar(0.85 + Math.random() * 0.25);
      const base = pos.length / 3;
      for (let k = 0; k < LP.count; k++) {
        pos.push(cx + LP.getX(k) * sx, cy + LP.getY(k) * sy, cz + LP.getZ(k) * sz);
        col.push(c.r, c.g, c.b);
      }
      if (LI) for (let k = 0; k < LI.count; k++) idx.push(base + LI.getX(k)); else for (let k = 0; k < LP.count; k++) idx.push(base + k);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const spin = new THREE.Mesh(geo, this.mats.load);
    const holder = new THREE.Group(); holder.add(spin);
    g.add(holder);
    // (the washer: water to a third of the way up, suds clinging to the glass; the dryer: lit warm inside)
    let water = null, suds = null, warm = null;
    if (washer) {
      water = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 24, Math.PI, Math.PI), this.mats.water);
      water.rotation.y = Math.PI / 2; water.position.set(-0.02, -r * 0.25, 0); water.scale.set(1, 0.62, 1);
      g.add(water);
      const sg = new THREE.Group();
      for (let i = 0; i < 9; i++) {
        const s = new THREE.Mesh(this.geos.lump, this.mats.suds);
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        s.position.set(-0.012, Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82); s.scale.setScalar(0.012 + Math.random() * 0.018);
        sg.add(s);
      }
      g.add(sg); suds = sg;
    } else {
      warm = new THREE.Mesh(this.geos.disc, this.mats.warm);
      warm.rotation.y = Math.PI / 2; warm.position.set(-depth + 0.02, 0, 0); warm.scale.setScalar(r * 0.95);
      g.add(warm);
    }
    // (the display: lit while it runs)
    const led = new THREE.Mesh(this.geos.led, this.mats.led);
    led.rotation.y = Math.PI / 2;
    if (washer) led.position.set(0.013, 0.395, 0.14); else led.position.set(0.026, 0.415, 0);
    g.add(led);
    // in the parent's frame: at the door, facing out of the machine
    const dir = m.dir || (washer ? 1 : -1);
    g.position.set(m.x + dir * (washer ? 0.335 : 0.35), m.y + (washer ? -0.02 : -0.07), m.z);
    if (dir < 0) g.rotation.y = Math.PI;
    parent.add(g);
    return { g, holder, spin, water, suds, warm, led, t: Math.random() * 10 };
  },
  unload(L) { if (!L) return; if (L.g.parent) L.g.parent.remove(L.g); L.spin.geometry.dispose(); if (L.water) L.water.geometry.dispose(); },
  // the drum turning: a wash rocks one way and the other, then spins; a dryer tumbles steadily
  turn(L, dt, washer, phase) {
    L.t += dt;
    let w;
    if (!washer) w = 2.6;
    else if (phase > 0.82) w = 9 * Math.min(1, (phase - 0.82) / 0.04);             // the spin
    else { const c = L.t % 7; w = c < 3 ? 2.2 : c < 3.5 ? 0 : c < 6.5 ? -2.2 : 0; }  // the wash: this way, rest, that way
    L.holder.rotation.x += w * dt;
    if (L.water) { L.water.visible = phase < 0.8; L.water.position.y = -0.04 + Math.sin(L.t * 3.1) * 0.006; }
    if (L.suds) L.suds.visible = phase < 0.86;
  },
  // folded clothes (on a table, a bed): a few neat stacks in the load's colours, along z from (x, y, z)
  folded(parent, x, y, z, cols, n) {
    this.init();
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const pos = [], col = [], c = new THREE.Color(), h = 3 + Math.floor(Math.random() * 3);
      for (let k = 0; k < h; k++) {
        // (the clothes on top, where they're seen; the towels under them)
        c.set(cols[(i * 3 + h - 1 - k) % cols.length]);
        const y0 = k * 0.03, w = 0.3, d = 0.24;
        const box = new THREE.BoxGeometry(w - Math.random() * 0.03, 0.028, d - Math.random() * 0.03).toNonIndexed();
        box.translate((Math.random() - 0.5) * 0.015, y0 + 0.014, (Math.random() - 0.5) * 0.015);
        const P = box.attributes.position;
        for (let v = 0; v < P.count; v++) { pos.push(P.getX(v), P.getY(v), P.getZ(v)); col.push(c.r, c.g, c.b); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, this.mats.folded);
      m.position.set(x, y, z - 0.5 + i * 0.36);
      g.add(m);
    }
    parent.add(g);
    return g;
  },
};

// ---------- at home: the washer and the dryer side by side against the bedroom's west wall, a shelf over them
// with the detergent, the hamper beside them (a heap of clothes in it when there's washing to do) ----------
const HOME_LAUNDRY = { x: 198.69, washZ: -183.3, dryZ: -182.56, hamper: { x: 198.85, z: -181.72 },
  stand: { x: 199.62, z: -182.95, h: -Math.PI / 2 }, bed: { x: 203.32, z: -186.1, h: -Math.PI / 2 }, fold: { x: 202.55, z: -188.2, h: Math.PI / 2 } };
const HomeLaundryGfx = {
  built: false,
  init() {
    if (this.built || typeof EST === 'undefined') return;
    this.built = true;
    LaundryArt.init();
    const FY = EST.floorY, H = HOME_LAUNDRY, R = mulberry32(77);
    const B = { pb: new PBRBuilder(), gl: new PBRBuilder(), gs: new PBRBuilder() };
    LaundryArt.washer(B, H.x, H.washZ, R, FY);
    LaundryArt.dryer(B, H.x, H.dryZ, 0, R, FY, 1, true);
    // the shelf over them, the detergent and a stack of towels on it
    B.pb.box(198.35, 198.78, FY + 1.48, FY + 1.51, H.washZ - 0.38, H.dryZ + 0.38, _ic('#e8e4dc'), [0.5, 0]);
    B.pb.geo(roundBox(0.12, 0.26, 0.2, 0.03), barbM(198.55, FY + 1.64, H.washZ - 0.15), _ic('#2a6ad8'), BRM.plastic);
    B.pb.geo(roundBox(0.1, 0.22, 0.16, 0.03), barbM(198.55, FY + 1.62, H.washZ + 0.1), _ic('#f2a23a'), BRM.plastic);
    for (let k = 0; k < 4; k++) B.pb.geo(roundBox(0.3, 0.07, 0.34, 0.03), barbM(198.58, FY + 1.545 + k * 0.07, H.dryZ + 0.05), _ic(['#f2f0ea', '#cfe0f0', '#f2f0ea', '#e8e2d4'][k]), [0.85, 0]);
    // the hamper: a woven basket
    B.pb.geo(barbCyl(0.2, 0.23, 0.5, 18, true), barbM(H.hamper.x, FY + 0.25, H.hamper.z), _ic('#b8945a'), [0.85, 0]);
    B.pb.geo(barbCyl(0.2, 0.2, 0.01, 18), barbM(H.hamper.x, FY + 0.01, H.hamper.z), _ic('#8a6a3a'), [0.85, 0]);
    this.mat = pbrMaterial({ key: 'homeLaundry', mat: { envMapIntensity: 0.7, side: THREE.DoubleSide } });
    const m = new THREE.Mesh(B.pb.build(), this.mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    if (B.gl.p.length) scene.add(new THREE.Mesh(B.gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true })));
    if (B.gs.p.length) { const g = new THREE.Mesh(B.gs.build(), new THREE.MeshStandardMaterial({ color: 0xc8d4dc, transparent: true, opacity: 0.18, roughness: 0.04, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide })); g.renderOrder = 2; scene.add(g); }
    // (the heap in the hamper: shown while there's washing to do)
    const hp = [], hc = [], c = new THREE.Color(), LP = LaundryArt.geos.lump.attributes.position, LI = LaundryArt.geos.lump.index, idx = [];
    for (let i = 0; i < 9; i++) {
      const a = R() * TAU, r = R() * 0.13, base = hp.length / 3;
      c.set(LAUN.cloth[Math.floor(R() * LAUN.cloth.length)]);
      for (let k = 0; k < LP.count; k++) { hp.push(H.hamper.x + Math.cos(a) * r + LP.getX(k) * 0.09, FY + 0.47 + LP.getY(k) * 0.05 + R() * 0.01, H.hamper.z + Math.sin(a) * r + LP.getZ(k) * 0.1); hc.push(c.r, c.g, c.b); }
      if (LI) for (let k = 0; k < LI.count; k++) idx.push(base + LI.getX(k)); else for (let k = 0; k < LP.count; k++) idx.push(base + k);
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setIndex(idx); hg.computeVertexNormals();
    this.heap = new THREE.Mesh(hg, LaundryArt.mats.load); this.heap.castShadow = true; scene.add(this.heap);
    // the machines, for what turns in them
    this.washer = { x: H.x, y: FY + 0.44, z: H.washZ, dir: 1 };
    this.dryer = { x: H.x, y: FY + 0.45, z: H.dryZ, dir: 1 };
  },
};
