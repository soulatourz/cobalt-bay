// ============================================================
// Boats for the marina (V54): a center-console fishing boat, a cabin cruiser with a flybridge, a motor yacht on two
// decks, a sailboat (a tall mast, the main furled on its boom, motoring like the rest). They drive like the
// speedboat (Boat in 06e_moto.js); buildBoatModel hands them here. The hull's paint takes the boat's colour; the
// superstructure is white, the decks teak, the glass dark.
// ============================================================
// (the types themselves are in 05c_carphysics.js, with the rest: BOAT_KINDS)
function buildBoatKind(key) {
  if (CarModels[key]) return CarModels[key];
  const T = VTYPES[key], kind = T.boatKind, L2 = T.L / 2, Wh = T.Wd / 2, fb = T.fb || 1;
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder();
  const white = C(0xf4f4f0), dark = C(0x1a1b1d), teak = C(0xb08a5a), cream = C(0xe8e0cc), navy = C(0x1c2c52), chrome = C(0xc8ccd2), glassC = C(0x22303a);
  const lightParts = {};
  const light = (name, x, y, z, r, col) => { const st = lit.p.length / 3; lit.box(x - r, x + r, y - r, y + r, z - r, z + r, col, true); (lightParts[name] = lightParts[name] || []).push([st, lit.p.length / 3]); };
  const tube = (g, x0, y0, z0, x1, y1, z1, r, col) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
    g.addGeo(new THREE.CylinderGeometry(r, r, L, 6), col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1)));
  };
  // the hull, lofted bow to stern (y = 0 the waterline); higher sides on the bigger boats
  const h = (z, w, y0, y1, e) => ({ z, w, y0, y1: y1 * fb, e, eb: 1.3 });
  const hull = kind === 'sail'
    ? [h(-L2, Wh * 0.78, -0.25, 0.7, 3.6), h(-L2 + 0.4, Wh * 0.92, -0.45, 0.74, 3.6), h(-L2 * 0.2, Wh, -0.62, 0.8, 3.0), h(L2 * 0.45, Wh * 0.88, -0.55, 0.86, 2.8), h(L2 * 0.78, Wh * 0.55, -0.3, 0.95, 2.4), h(L2 * 0.95, Wh * 0.18, 0.05, 1.02, 2.0), h(L2, 0.03, 0.4, 1.05, 2.0)]
    : [h(-L2, Wh * 0.92, -0.35, 0.72, 4), h(-L2 + 0.4, Wh, -0.5, 0.76, 4), h(-L2 * 0.2, Wh, -0.55, 0.8, 3.8), h(L2 * 0.45, Wh * 0.93, -0.48, 0.86, 3.4), h(L2 * 0.75, Wh * 0.66, -0.25, 0.95, 2.8), h(L2 * 0.93, Wh * 0.26, 0.12, 1.02, 2.2), h(L2, 0.04, 0.5, 1.06, 2.0)];
  const dY = 0.64 * fb, boot = [0.18, 0.32];
  airLoft(G, hull, 28, null, (x, y) => (y > boot[0] && y < boot[1] ? C(0x2a2a2e) : y < 0.05 ? C(kind === 'yacht' ? 0x1c2c52 : 0x7a2a2a) : C(0xffffff)));
  // the deck inside the gunwale
  airBox(G.d, -Wh + 0.14, Wh - 0.14, dY - 0.02, dY + 0.02, -L2 + 0.25, L2 * 0.74, kind === 'fisher' ? C(0xd8d8d0) : teak);
  let seat, roofY, boxes;
  if (kind === 'fisher') {
    // the console amidships, the T-top over it, the leaning post, rods in their holders, two outboards
    airBox(G.d, -0.55, 0.55, dY, dY + 0.7, -0.1, 0.75, white);
    airQuad(G.g, [-0.6, dY + 0.68, 0.8], [0.6, dY + 0.68, 0.8], [0.55, dY + 1.05, 0.55], [-0.55, dY + 1.05, 0.55], glassC, [0, 0.4, 1]);
    for (const x of [-0.7, 0.7]) for (const z of [-0.6, 0.95]) tube(G.d, x, dY + 0.05, z, x * 0.9, dY + 2.1, z, 0.03, chrome);
    airBox(G.d, -0.85, 0.85, dY + 2.1, dY + 2.18, -0.75, 1.1, navy);
    airBox(G.d, -0.45, 0.45, dY, dY + 0.85, -1.0, -0.6, cream);
    for (const x of [-0.6, -0.2, 0.2, 0.6]) tube(G.d, x, dY + 2.1, -0.75, x * 1.3, dY + 3.4, -1.05, 0.012, dark);
    for (const x of [-0.55, 0.55]) { airBox(G.d, x - 0.28, x + 0.28, 0.4, 1.25, -L2 - 0.75, -L2 - 0.1, dark); airBox(G.d, x - 0.1, x + 0.1, -0.6, 0.4, -L2 - 0.55, -L2 - 0.3, dark); }
    for (const sd of [1, -1]) tube(G.d, sd * (Wh - 0.12), dY + 0.6, L2 * 0.2, sd * 0.3, dY + 0.6, L2 * 0.92, 0.02, chrome);
    seat = [0, 0.95, -0.78]; roofY = dY + 2.2;
    boxes = [[-Wh, Wh, -0.45, dY + 0.2, -L2, L2], [-0.6, 0.6, dY, dY + 2.2, -0.8, 1.1]];
  } else if (kind === 'cruiser' || kind === 'yacht') {
    const big = kind === 'yacht', sH = big ? 2.0 : 1.15, sx = Wh - (big ? 0.45 : 0.32), zF = L2 * (big ? 0.38 : 0.5), zB = -L2 * (big ? 0.5 : 0.18);
    // the cabin / saloon: white sides, a raked front, a dark band of windows round it
    airBlock(G.d, [[-sx, dY, zB], [sx, dY, zB], [sx, dY, zF], [-sx, dY, zF], [-sx + 0.15, dY + sH, zB], [sx - 0.15, dY + sH, zB], [sx - 0.25, dY + sH, zF - sH * 0.8], [-sx + 0.25, dY + sH, zF - sH * 0.8]], white);
    for (const sd of [1, -1]) airQuad(G.g, [sd * (sx + 0.005), dY + sH * 0.42, zB + 0.4], [sd * (sx + 0.005), dY + sH * 0.42, zF - 0.6], [sd * (sx - 0.12 + 0.005), dY + sH * 0.85, zF - sH * 0.8 - 0.3], [sd * (sx - 0.12 + 0.005), dY + sH * 0.85, zB + 0.4], glassC, [sd, 0, 0]);
    airQuad(G.g, [-sx + 0.2, dY + sH * 0.45, zF - 0.02], [sx - 0.2, dY + sH * 0.45, zF - 0.02], [sx - 0.3, dY + sH * 0.95, zF - sH * 0.78], [-sx + 0.3, dY + sH * 0.95, zF - sH * 0.78], glassC, [0, 0.6, 1]);
    // the flybridge / upper deck: a deck on the cabin's roof, its rail, the helm, a hardtop on a big boat
    const uy = dY + sH, uz0 = zB - (big ? 1.2 : 0.6), uz1 = zF - sH * 0.8 + (big ? -1.0 : 0.2), ux = sx - (big ? 0.25 : 0.15);
    airBox(G.d, -ux, ux, uy, uy + 0.1, uz0, uz1, white);
    for (const sd of [1, -1]) tube(G.d, sd * ux, uy + 0.95, uz0, sd * ux, uy + 0.95, uz1, 0.025, chrome);
    tube(G.d, -ux, uy + 0.95, uz0, ux, uy + 0.95, uz0, 0.025, chrome);
    for (const z of [uz0, (uz0 + uz1) / 2, uz1]) for (const sd of [1, -1]) tube(G.d, sd * ux, uy + 0.1, z, sd * ux, uy + 0.95, z, 0.02, chrome);
    airBox(G.d, -0.55, 0.55, uy + 0.1, uy + 1.0, uz1 - 1.0, uz1 - 0.4, white);
    airQuad(G.g, [-0.6, uy + 0.98, uz1 - 0.38], [0.6, uy + 0.98, uz1 - 0.38], [0.55, uy + 1.3, uz1 - 0.55], [-0.55, uy + 1.3, uz1 - 0.55], glassC, [0, 0.4, 1]);
    for (const x of [-0.45, 0.45]) airBox(G.d, x - 0.28, x + 0.28, uy + 0.1, uy + 0.6, uz1 - 2.0, uz1 - 1.45, cream);
    if (big) {
      for (const x of [-ux + 0.2, ux - 0.2]) for (const z of [uz0 + 0.4, uz1 - 0.3]) tube(G.d, x, uy + 0.1, z, x, uy + 2.3, z, 0.05, white);
      airBox(G.d, -ux - 0.1, ux + 0.1, uy + 2.3, uy + 2.42, uz0 + 0.1, uz1, white);
      airBall(G.d, 0, uy + 2.62, (uz0 + uz1) / 2, 0.32, white, 1, 0.55, 1);
      tube(G.d, 0.9, uy + 2.42, uz0 + 0.8, 0.9, uy + 3.2, uz0 + 0.8, 0.03, white);
      // sun pads on the foredeck, the aft deck's table and seat
      airBox(G.d, -1.3, 1.3, dY, dY + 0.28, zF + 0.4, zF + 3.2, cream);
      airBox(G.d, -sx + 0.2, sx - 0.2, dY, dY + 0.45, -L2 + 0.5, -L2 + 1.0, cream);
    } else {
      tube(G.d, 0, uy + 0.1, uz0 + 0.3, 0, uy + 1.6, uz0 + 0.3, 0.035, white);
      airBox(G.d, -sx + 0.2, sx - 0.2, dY, dY + 0.45, -L2 + 0.4, -L2 + 0.85, cream);
    }
    // the swim platform off the stern
    airBox(G.d, -Wh + 0.25, Wh - 0.25, 0.28, 0.36, -L2 - 0.75, -L2, teak);
    for (const sd of [1, -1]) tube(G.d, sd * (Wh - 0.12), dY + 0.62, zF, sd * 0.35, dY + 0.62, L2 * 0.92, 0.022, chrome);
    seat = [0, uy + 0.45, uz1 - 1.72]; roofY = big ? 2.6 : 2.2;
    boxes = [[-Wh, Wh, -0.5, dY + 0.3, -L2, L2], [-sx, sx, dY, dY + sH, zB, zF], [-ux, ux, uy, uy + (big ? 2.4 : 1.0), uz0, uz1]];
  } else {
    // the sailboat: a low cabin trunk, the mast, the boom with the main furled under its cover, the forestay with
    // the jib rolled on it, the shrouds, the wheel in the cockpit, the keel below
    const ct = [-Wh + 0.6, Wh - 0.6], mz = L2 * 0.2, mH = 13.5;
    airBlock(G.d, [[ct[0], dY, -0.9], [ct[1], dY, -0.9], [ct[1], dY, L2 * 0.42], [ct[0], dY, L2 * 0.42], [ct[0] + 0.1, dY + 0.6, -0.9], [ct[1] - 0.1, dY + 0.6, -0.9], [ct[1] - 0.25, dY + 0.6, L2 * 0.36], [ct[0] + 0.25, dY + 0.6, L2 * 0.36]], white);
    for (const sd of [1, -1]) airQuad(G.g, [sd * (ct[1] - 0.04), dY + 0.3, -0.5], [sd * (ct[1] - 0.04), dY + 0.3, L2 * 0.3], [sd * (ct[1] - 0.09), dY + 0.48, L2 * 0.28], [sd * (ct[1] - 0.09), dY + 0.48, -0.5], glassC, [sd, 0, 0]);
    airCyl(G.d, 0, dY + 0.6, dY + mH, mz, 0.08, chrome, 10);
    const by = dY + 1.55;
    tube(G.d, 0, by, mz, 0, by, -L2 * 0.62, 0.05, chrome);
    tube(G.d, 0, by + 0.16, mz - 0.1, 0, by + 0.12, -L2 * 0.6, 0.2, navy);
    tube(G.d, 0, dY + mH - 0.2, mz, 0, dY + 0.95, L2 * 0.98, 0.012, chrome);
    tube(G.d, 0, dY + 1.2, L2 * 0.9, 0, dY + mH * 0.8, mz + 0.25, 0.07, white);
    for (const sd of [1, -1]) { tube(G.d, 0, dY + mH * 0.62, mz, sd * 0.9, dY + mH * 0.62, mz, 0.025, chrome); tube(G.d, sd * 0.9, dY + mH * 0.62, mz, sd * (Wh - 0.1), dY + 0.62, mz - 0.3, 0.008, chrome); tube(G.d, 0, dY + mH - 0.3, mz, sd * (Wh - 0.1), dY + 0.62, mz - 0.5, 0.008, chrome); }
    tube(G.d, 0, dY + mH - 0.2, mz, 0, dY + 0.9, -L2 + 0.1, 0.008, chrome);
    G.d.addGeo(new THREE.TorusGeometry(0.42, 0.025, 6, 20), chrome, M4(0, dY + 0.85, -L2 * 0.58, 0, 0, 0));
    airBox(G.d, -0.05, 0.05, dY, dY + 0.85, -L2 * 0.58 - 0.05, -L2 * 0.58 + 0.05, chrome);
    for (const sd of [1, -1]) airBox(G.d, sd * (Wh - 0.5) - 0.2, sd * (Wh - 0.5) + 0.2, dY, dY + 0.42, -L2 + 0.5, -0.9, cream);
    airBox(G.d, -0.12, 0.12, -1.7, -0.35, -0.6, 1.2, dark);
    airBox(G.d, -0.35, 0.35, -1.85, -1.65, -0.9, 1.3, dark);
    for (const sd of [1, -1]) tube(G.d, sd * (Wh - 0.12), dY + 0.6, L2 * 0.3, sd * 0.3, dY + 0.6, L2 * 0.93, 0.02, chrome);
    seat = [0, dY + 0.45, -L2 * 0.7]; roofY = 1.9;
    boxes = [[-Wh, Wh, -0.5, dY + 0.3, -L2, L2], [ct[0], ct[1], dY, dY + 0.6, -0.9, L2 * 0.42], [-0.1, 0.1, dY, dY + mH, mz - 0.1, mz + 0.1]];
  }
  // (red to port, green to starboard: facing forward (+z) port is +x)
  light('navR', Wh - 0.05, dY + 0.4, L2 * 0.6, 0.05, C(0xff2a20)); light('navG', -Wh + 0.05, dY + 0.4, L2 * 0.6, 0.05, C(0x30ff60));
  light('navW', 0, (kind === 'sail' ? dY + 13.6 : roofY + 0.6), kind === 'sail' ? L2 * 0.2 : 0, 0.06, C(0xffffff));
  light('head', 0, dY + 0.5, L2 * 0.85, 0.08, C(0xfff4d0));
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const top = new Float32Array(25); for (let i = 0; i < 25; i++) top[i] = 1.0;
  const model = {
    paint, glass: glassG, trim, lit: lit.build(), shadow: paint, lightParts, roofY, top, decal: null, bars: [],
    turret: null, hideRider: false, boxes,
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: Wh, za: 0.5, zb: -0.5 },
    wheels: [], seat, rim: 'steel', hiQ: false,
  };
  CarModels[key] = model;
  return model;
}

// (V69) the jet ski: a short deep-V hull in its colour with a dark band at the waterline, a long padded seat, the
// steering column and handlebars, footwells either side; the rider sits astride (seat), nothing else aboard
function buildJetski(key) {
  if (CarModels[key]) return CarModels[key];
  const T = VTYPES[key], L2 = T.L / 2, Wh = T.Wd / 2;
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder();
  const white = C(0xffffff), dark = C(0x1a1b1d), seat = C(0x26282c), grey = C(0x5a5e66);
  const lightParts = {};
  const light = (name, x, y, z, r, col) => { const st = lit.p.length / 3; lit.box(x - r, x + r, y - r, y + r, z - r, z + r, col, true); (lightParts[name] = lightParts[name] || []).push([st, lit.p.length / 3]); };
  // (y = 0 the waterline)
  const hull = [
    { z: -L2, w: Wh * 0.84, y0: -0.16, y1: 0.4, e: 3.2, eb: 1.3 }, { z: -L2 * 0.6, w: Wh, y0: -0.26, y1: 0.44, e: 3, eb: 1.3 },
    { z: 0, w: Wh, y0: -0.3, y1: 0.48, e: 3, eb: 1.3 }, { z: L2 * 0.5, w: Wh * 0.84, y0: -0.22, y1: 0.54, e: 2.6, eb: 1.3 },
    { z: L2 * 0.82, w: Wh * 0.5, y0: -0.02, y1: 0.58, e: 2.2, eb: 1.3 }, { z: L2, w: Wh * 0.14, y0: 0.2, y1: 0.58, e: 2, eb: 1.3 },
  ];
  airLoft(G, hull, 18, null, (x, y) => (y < 0.06 && y > -0.08 ? dark : white));
  // the seat down the middle, the footwells either side of it (dark), the column and the bars
  airBox(G.d, -0.27, 0.27, 0.44, 0.7, -L2 + 0.32, 0.3, seat);
  for (const sd of [1, -1]) airBox(G.d, sd * 0.3, sd * (Wh - 0.07), 0.4, 0.43, -L2 + 0.3, 0.45, grey);
  airBox(G.p, -0.22, 0.22, 0.46, 0.84, 0.3, 0.86, white);
  airHubX(G.d, 0, 0.93, 0.58, 0.022, 0.78, dark);
  for (const sd of [1, -1]) airHubX(G.d, sd * 0.33, 0.93, 0.58, 0.034, 0.12, dark);
  airBox(G.d, -0.06, 0.06, 0.82, 0.95, 0.52, 0.64, dark);
  // a small screen over the bars
  airQuad(G.g, [-0.2, 0.84, 0.86], [0.2, 0.84, 0.86], [0.17, 1.0, 0.76], [-0.17, 1.0, 0.76], white, [0, 0.5, 1]);
  light('head', 0, 0.7, L2 * 0.84, 0.05, C(0xfff4d0));
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const top = new Float32Array(25); for (let i = 0; i < 25; i++) top[i] = 1.0;
  const model = {
    paint, glass: glassG, trim, lit: lit.build(), shadow: paint, lightParts, roofY: 1.0, top, decal: null,
    bars: [], turret: null, hideRider: false, boxes: [[-Wh, Wh, -0.3, 0.75, -L2, L2]],
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: Wh, za: 0.2, zb: -0.4 },
    wheels: [], seat: [0, 0.5, -0.32], rim: 'steel', hiQ: false,
  };
  CarModels[key] = model;
  return model;
}
