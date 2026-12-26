// ============================================================
// Aircraft. Models: lofted fuselages, wings and fins, rotors that spin up, landing gear. Flight: helicopters hover
// and lean to fly (W/S forward and back, A/D turn, Space climbs, Shift descends); the fighter goes where you look
// (W/S throttle, Shift afterburner, Space brakes on the ground). Weapons: the attack helicopter's chin gun and
// rockets, the fighter's cannon and missiles. A parachute when you jump out up high, and the post's own flights.
// Everything original: generic shapes, no real aircraft's markings or names.
// ============================================================
const sgnPow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
// one ring of a fuselage, starting at the top and going round the left side (+x):
// w half width, y0 bottom, y1 top, e squareness of the top half (2 = round, higher = boxier), eb of the bottom
// half, wt the width at the top as a share of w (canopies narrow toward the top)
function airRing(s, n) {
  const yc = (s.y0 + s.y1) / 2, hh = (s.y1 - s.y0) / 2, xc = s.x || 0, out = [];
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU, c = Math.cos(a), sn = Math.sin(a), top = c > 0;
    const e = top ? (s.e || 2.4) : (s.eb || s.e || 2.4);
    const wk = top && s.wt ? 1 - (1 - s.wt) * c * c : 1;
    out.push([xc + s.w * wk * sgnPow(sn, 2 / e), yc + hh * sgnPow(c, 2 / e)]);
  }
  return out;
}
// a fuselage lofted through its rings; part(z, x, y) says which bucket each face goes in ('p' paint, 'g' glass,
// 'd' dark trim); col(x, y, z) tints the paint (two-tone liveries)
function airLoft(G, secs, n, part, col, caps = [true, true]) {
  const rings = secs.map(s => ({ z: s.z, pts: airRing(s, n), yc: (s.y0 + s.y1) / 2, xc: s.x || 0 }));
  const maps = { p: new Map(), g: new Map(), d: new Map() };
  const dark = C(0x1c1d1b);
  const vid = (b, i, k) => {
    const key = i * 4096 + k;
    let id = maps[b].get(key);
    if (id === undefined) {
      const P = rings[i].pts[k], z = rings[i].z;
      const c = b === 'd' ? dark : b === 'p' && col ? col(P[0], P[1], z) : null;
      id = G[b].v(P[0], P[1], z, c);
      maps[b].set(key, id);
    }
    return id;
  };
  const tri = (b, a, bb, c, out) => {
    const g = G[b], p = g.p;
    const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2];
    const e1 = [p[bb * 3] - ax, p[bb * 3 + 1] - ay, p[bb * 3 + 2] - az], e2 = [p[c * 3] - ax, p[c * 3 + 1] - ay, p[c * 3 + 2] - az];
    const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    if (nx * nx + ny * ny + nz * nz < 1e-12) return;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) g.tri(a, c, bb); else g.tri(a, bb, c);
  };
  for (let i = 0; i < rings.length - 1; i++) {
    const R0 = rings[i], R1 = rings[i + 1];
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n;
      const A = R0.pts[k], B = R0.pts[k1], Cc = R1.pts[k1], D = R1.pts[k];
      const zm = (R0.z + R1.z) / 2, xm = (A[0] + B[0] + Cc[0] + D[0]) / 4, ym = (A[1] + B[1] + Cc[1] + D[1]) / 4;
      const b = part ? part(zm, xm, ym) : 'p';
      const out = [xm - (R0.xc + R1.xc) / 2, ym - (R0.yc + R1.yc) / 2, 0];
      const a = vid(b, i, k), bb = vid(b, i, k1), c = vid(b, i + 1, k1), d = vid(b, i + 1, k);
      tri(b, a, bb, c, out); tri(b, a, c, d, out);
    }
  }
  // close the ends with a fan
  const cap = (i, dir) => {
    const R = rings[i], b = 'p', g = G[b];
    const cx = g.v(R.xc, R.yc, R.z, col ? col(R.xc, R.yc, R.z) : null);
    for (let k = 0; k < n; k++) tri(b, cx, vid(b, i, k), vid(b, i, (k + 1) % n), [0, 0, dir]);
  };
  if (caps[0]) cap(0, -1);
  if (caps[1]) cap(rings.length - 1, 1);
  return rings;
}
// the half width and the top of a loft at z (for placing things on it)
function loftAt(rings, z) {
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i], b = rings[i + 1];
    if (z >= Math.min(a.z, b.z) && z <= Math.max(a.z, b.z)) {
      const t = (z - a.z) / ((b.z - a.z) || 1);
      let wa = 0, wb = 0, ta = -9, tb = -9, ba = 9, bbm = 9;
      for (const p of a.pts) { wa = Math.max(wa, Math.abs(p[0])); ta = Math.max(ta, p[1]); ba = Math.min(ba, p[1]); }
      for (const p of b.pts) { wb = Math.max(wb, Math.abs(p[0])); tb = Math.max(tb, p[1]); bbm = Math.min(bbm, p[1]); }
      return { w: lerp(wa, wb, t), top: lerp(ta, tb, t), bot: lerp(ba, bbm, t) };
    }
  }
  return { w: 0, top: 0, bot: 0 };
}
// flat-shaded pieces for an IdxGeo: a quad with its own four vertices, an eight-cornered block, a tube along z
function airQuad(g, a, b, c, d, col, out) {
  const i0 = g.v(a[0], a[1], a[2], col), i1 = g.v(b[0], b[1], b[2], col), i2 = g.v(c[0], c[1], c[2], col), i3 = g.v(d[0], d[1], d[2], col);
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  if (out && n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { g.tri(i0, i2, i1); g.tri(i0, i3, i2); } else { g.tri(i0, i1, i2); g.tri(i0, i2, i3); }
}
// a block from its eight corners: bottom four then top four, each four going round the same way
function airBlock(g, P, col) {
  const c = [0, 0, 0];
  for (const p of P) { c[0] += p[0] / 8; c[1] += p[1] / 8; c[2] += p[2] / 8; }
  const F = (i, j, k, l) => { const m = [(P[i][0] + P[j][0] + P[k][0] + P[l][0]) / 4 - c[0], (P[i][1] + P[j][1] + P[k][1] + P[l][1]) / 4 - c[1], (P[i][2] + P[j][2] + P[k][2] + P[l][2]) / 4 - c[2]]; airQuad(g, P[i], P[j], P[k], P[l], col, m); };
  F(0, 1, 2, 3); F(4, 5, 6, 7); F(0, 1, 5, 4); F(1, 2, 6, 5); F(2, 3, 7, 6); F(3, 0, 4, 7);
}
const airBox = (g, x0, x1, y0, y1, z0, z1, col) => airBlock(g, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col);
const airTube = (g, x, y, z0, z1, r0, r1, col, seg = 12, open = false) => g.addGeo(new THREE.CylinderGeometry(r1, r0, Math.abs(z1 - z0), seg, 1, open).rotateX(Math.PI / 2), col, M4(x, y, (z0 + z1) / 2));
const airCyl = (g, x, y0, y1, z, r, col, seg = 12, rx = 0, rz = 0) => g.addGeo(new THREE.CylinderGeometry(r, r, Math.abs(y1 - y0), seg), col, M4(x, (y0 + y1) / 2, z, rx, 0, rz));
const airHubX = (g, x, y, z, r, len, col) => g.addGeo(new THREE.CylinderGeometry(r, r, len, 10), col, M4(x, y, z, 0, 0, Math.PI / 2));
const airBall = (g, x, y, z, r, col, sx = 1, sy = 1, sz = 1) => g.addGeo(new THREE.SphereGeometry(r, 14, 10), col, M4(x, y, z, 0, 0, 0, sx, sy, sz));
// a wing, fin or stabiliser: root and tip chords [x, y, zFront, zBack], thickness at each; vertical surfaces are
// thick in x, horizontal ones in y. A diamond section: sharp leading and trailing edges, thickest a third back
function airFoil(g, root, tip, tr, tt, col, vertical = false) {
  const sec = (s, t) => {
    const [x, y, zf, zb] = s, zm = lerp(zf, zb, 0.36);
    return vertical ? [[x, y, zf], [x + t / 2, y, zm], [x, y, zb], [x - t / 2, y, zm]] : [[x, y, zf], [x, y + t / 2, zm], [x, y, zb], [x, y - t / 2, zm]];
  };
  const A = sec(root, tr), B = sec(tip, tt);
  const mid = [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2, (root[2] + root[3] + tip[2] + tip[3]) / 4];
  for (let k = 0; k < 4; k++) {
    const k1 = (k + 1) % 4;
    const m = [(A[k][0] + A[k1][0] + B[k][0] + B[k1][0]) / 4 - mid[0], (A[k][1] + A[k1][1] + B[k][1] + B[k1][1]) / 4 - mid[1], (A[k][2] + A[k1][2] + B[k][2] + B[k1][2]) / 4 - mid[2]];
    if (vertical) m[1] = 0; else m[0] = 0;
    airQuad(g, A[k], A[k1], B[k1], B[k], col, m);
  }
  // the tip cap
  const tc = [tip[0] - root[0], tip[1] - root[1], 0];
  airQuad(g, B[0], B[1], B[2], B[3], col, tc);
}

// ---------- the models ----------
// in the car model format (paint, glass, trim, lit, shadow, seat, door...) plus rotors, gear, weapon points
function buildAircraftModel(key) {
  if (CarModels[key]) return CarModels[key];
  const T = VTYPES[key];
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder(), gear = new IdxGeo();
  const white = C(0xffffff), dark = C(0x1c1d1b), black = C(0x0e0f10), metal = C(0x6e7378), tyre = C(0x141414), olive = C(0x3a3e30);
  const lightParts = {};
  const light = (name, x, y, z, r, col) => { const st = lit.p.length / 3; lit.box(x - r, x + r, y - r, y + r, z - r, z + r, col, true); (lightParts[name] = lightParts[name] || []).push([st, lit.p.length / 3]); };
  const M = { rotors: [], seat: [0.5, 1.1, 2.6], door: 2.2, pods: null, guns: null, rails: null, nozzle: null, turret: null, gearGeo: null, roofY: 2.6, boxes: null, skids: false };
  let rings = null;
  const wheel = (g, x, y, z, r, w) => { g.addGeo(new THREE.CylinderGeometry(r, r, w, 14), tyre, M4(x, y, z, 0, 0, Math.PI / 2)); g.addGeo(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 10), metal, M4(x, y, z, 0, 0, Math.PI / 2)); };
  const strut = (g, x0, y0, z0, x1, y1, z1, r, col = metal) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
    const geo = new THREE.CylinderGeometry(r, r, L, 8);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
    g.addGeo(geo, col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1)));
  };
  if (key === 'uh') {
    // a utility helicopter: a deep square cabin with big sliding doors, two engines on the roof, a long boom
    // with the tail rotor on the right of the fin, wheels in front and a tail wheel
    const S = [
      { z: 6.5, w: 0.08, y0: 1.24, y1: 1.4, e: 2 }, { z: 6.32, w: 0.5, y0: 0.98, y1: 1.72, e: 2.2 }, { z: 5.95, w: 0.86, y0: 0.82, y1: 2.08, e: 2.5, wt: 0.82 },
      { z: 5.3, w: 1.08, y0: 0.72, y1: 2.42, e: 2.9, wt: 0.8 }, { z: 4.6, w: 1.18, y0: 0.66, y1: 2.62, e: 3.4, wt: 0.84 }, { z: 3.6, w: 1.22, y0: 0.62, y1: 2.72, e: 4.0, eb: 4.5, wt: 0.88 },
      { z: 1.0, w: 1.22, y0: 0.62, y1: 2.74, e: 4.2, eb: 4.5, wt: 0.88 }, { z: -0.6, w: 1.18, y0: 0.66, y1: 2.72, e: 4.0, eb: 4.2, wt: 0.88 }, { z: -1.4, w: 1.0, y0: 1.0, y1: 2.66, e: 3.4 },
      { z: -2.3, w: 0.66, y0: 1.56, y1: 2.58, e: 2.8 }, { z: -3.2, w: 0.42, y0: 1.86, y1: 2.52, e: 2.4 }, { z: -6.5, w: 0.3, y0: 1.98, y1: 2.46, e: 2.3 },
      { z: -7.45, w: 0.24, y0: 2.0, y1: 2.5, e: 2.3 }, { z: -7.75, w: 0.12, y0: 2.08, y1: 2.42, e: 2 },
    ];
    const glass = (z, x, y) => (z > 4.1 && z < 6.38 && y > 1.36 && y < 2.56 && Math.abs(x) > 0.05 && !(z < 4.85 && y < 1.75)) || (z > 5.75 && z < 6.3 && y > 0.95 && y < 1.32 && Math.abs(x) > 0.18);
    rings = airLoft(G, S, 26, (z, x, y) => glass(z, x, y) ? 'g' : 'p');
    // cabin doors: a dark outline and a window, on both sides; small windows behind the cockpit doors
    for (const sd of [1, -1]) {
      const x = sd * 1.225;
      for (const [z0, z1, y0, y1] of [[0.0, 2.4, 0.78, 2.5], [2.65, 3.9, 0.82, 2.48]]) {
        airBox(G.d, x - 0.012, x + 0.012, y0, y0 + 0.03, z0, z1, dark); airBox(G.d, x - 0.012, x + 0.012, y1 - 0.03, y1, z0, z1, dark);
        airBox(G.d, x - 0.012, x + 0.012, y0, y1, z0, z0 + 0.03, dark); airBox(G.d, x - 0.012, x + 0.012, y0, y1, z1 - 0.03, z1, dark);
      }
      airQuad(G.g, [x + sd * 0.006, 1.62, 0.5], [x + sd * 0.006, 1.62, 1.9], [x + sd * 0.006, 2.28, 1.9], [x + sd * 0.006, 2.28, 0.5], white, [sd, 0, 0]);
      airQuad(G.g, [x + sd * 0.006, 1.66, 2.85], [x + sd * 0.006, 1.66, 3.7], [x + sd * 0.006, 2.3, 3.7], [x + sd * 0.006, 2.3, 2.85], white, [sd, 0, 0]);
      // the door rail and a step
      airBox(G.d, x, x + sd * 0.05, 2.52, 2.58, -0.2, 2.5, black);
      airBox(G.d, x, x + sd * 0.22, 0.74, 0.78, 3.0, 3.6, black);
      // the engines: long nacelles on the cabin roof, with intakes and exhausts
      airTube(G.p, sd * 0.6, 3.0, -1.6, 1.3, 0.33, 0.36, white, 14);
      airTube(G.d, sd * 0.6, 3.0, 1.3, 1.42, 0.3, 0.33, black, 14);
      airTube(G.d, sd * 0.66, 3.02, -1.85, -1.6, 0.25, 0.3, black, 12);
    }
    airBox(G.p, -0.82, 0.82, 2.7, 2.92, -1.9, 1.6, white);
    // the mast fairing and the hub
    airCyl(G.p, 0, 2.9, 3.35, 0.35, 0.42, white, 16); airCyl(G.d, 0, 3.35, 3.62, 0.35, 0.18, dark, 12);
    // tail: the fin (swept, the tail rotor on its right), the stabiliser, a tail wheel
    airFoil(G.p, [0, 2.42, -6.45, -7.6], [0, 4.25, -7.55, -8.25], 0.26, 0.14, white, true);
    airFoil(G.p, [0.25, 2.3, -6.7, -7.4], [2.15, 2.32, -6.85, -7.42], 0.12, 0.07, white);
    airFoil(G.p, [-0.25, 2.3, -6.7, -7.4], [-2.15, 2.32, -6.85, -7.42], 0.12, 0.07, white);
    airHubX(G.d, -0.24, 3.65, -7.75, 0.16, 0.3, dark);
    strut(G.d, 0, 2.0, -6.1, 0, 0.3, -6.25, 0.05); wheel(G.d, 0, 0.22, -6.25, 0.22, 0.14);
    // main wheels on their struts, under the cockpit
    for (const sd of [1, -1]) { strut(G.d, sd * 1.05, 0.95, 3.3, sd * 1.55, 0.36, 3.2, 0.07); strut(G.d, sd * 1.05, 0.7, 2.6, sd * 1.55, 0.36, 3.2, 0.05); wheel(G.d, sd * 1.6, 0.36, 3.2, 0.36, 0.22); }
    // details: wire cutters, pitot tubes, antennas, the nose light
    airBox(G.d, -0.03, 0.03, 2.62, 2.95, 4.8, 4.86, black); airBox(G.d, -0.03, 0.03, 0.4, 0.66, 4.0, 4.06, black);
    for (const sd of [1, -1]) airTube(G.d, sd * 0.55, 2.2, 5.6, 6.4, 0.02, 0.012, metal, 6);
    airBox(G.d, -0.02, 0.02, 2.72, 3.1, -2.6, -2.2, black);
    light('beacon', 0, 2.78, -2.9, 0.07, C(0xff3020)); light('beacon', 0, 0.6, 0.4, 0.07, C(0xff3020));
    light('navR', -1.23, 2.0, 3.0, 0.05, C(0xff2a20)); light('navG', 1.23, 2.0, 3.0, 0.05, C(0x30ff60)); light('navW', 0, 4.25, -8.27, 0.05, C(0xffffff));
    light('land', 0, 0.68, 5.4, 0.1, C(0xfff4d0));
    M.rotors.push({ p: [0, 3.65, 0.35], r: T.rotorR, n: 4, chord: 0.53, dir: 1, droop: 0.04 });
    M.rotors.push({ p: [-0.38, 3.65, -7.75], r: 1.65, n: 4, chord: 0.24, dir: 1, axis: 'x' });
    M.seat = [0.55, 1.12, 4.55]; M.door = 4.0; M.roofY = 2.74;
    M.boxes = [[-1.22, 1.22, 0.62, 2.74, -1.5, 6.5], [-1.1, 1.1, 1.3, 2.6, 4.0, 6.4]];
  } else if (key === 'ah') {
    // an attack helicopter: a slim fuselage with two crew in tandem (the gunner in front and lower), a chin gun,
    // stub wings with rocket pods and missiles, engines on each side, a tail wheel
    const S = [
      { z: 6.9, w: 0.06, y0: 1.18, y1: 1.3, e: 2 }, { z: 6.7, w: 0.3, y0: 0.98, y1: 1.5, e: 2.2 }, { z: 6.3, w: 0.5, y0: 0.88, y1: 1.76, e: 2.4, wt: 0.7 },
      { z: 5.6, w: 0.6, y0: 0.82, y1: 2.12, e: 2.6, wt: 0.62 }, { z: 4.8, w: 0.64, y0: 0.82, y1: 2.32, e: 2.8, wt: 0.6 }, { z: 4.2, w: 0.66, y0: 0.84, y1: 2.42, e: 2.8, wt: 0.6 },
      { z: 3.6, w: 0.68, y0: 0.86, y1: 2.78, e: 2.8, wt: 0.58 }, { z: 2.6, w: 0.7, y0: 0.88, y1: 2.9, e: 3.0, wt: 0.6 }, { z: 1.6, w: 0.72, y0: 0.9, y1: 2.86, e: 3.2, wt: 0.66 },
      { z: 0.2, w: 0.7, y0: 0.94, y1: 2.82, e: 3.2, wt: 0.7 }, { z: -1.0, w: 0.56, y0: 1.08, y1: 2.66, e: 2.8 }, { z: -2.2, w: 0.38, y0: 1.5, y1: 2.42, e: 2.4 },
      { z: -6.4, w: 0.24, y0: 1.82, y1: 2.32, e: 2.3 }, { z: -7.4, w: 0.18, y0: 1.86, y1: 2.36, e: 2.2 }, { z: -7.7, w: 0.08, y0: 1.96, y1: 2.28, e: 2 },
    ];
    const glass = (z, x, y) => Math.abs(x) > 0.04 && ((z > 4.0 && z < 6.15 && y > 1.6 && y < 2.4) || (z > 2.0 && z < 3.7 && y > 2.0 && y < 2.86)) && !(z > 3.55 && z < 4.1);
    rings = airLoft(G, S, 24, (z, x, y) => glass(z, x, y) ? 'g' : 'p');
    for (const sd of [1, -1]) {
      // engine nacelles on the sides, exhausts turned out
      airTube(G.p, sd * 0.95, 2.4, -1.4, 1.2, 0.34, 0.38, white, 14);
      airBall(G.p, sd * 0.95, 2.4, 1.2, 0.38, white, 1, 1, 0.7);
      airTube(G.d, sd * 1.02, 2.42, -1.75, -1.4, 0.26, 0.32, black, 12);
      // stub wings with a rocket pod and four missiles on each
      airFoil(G.p, [sd * 0.62, 1.62, 1.1, 0.0], [sd * 2.55, 1.52, 0.95, 0.15], 0.24, 0.14, white);
      airBox(G.d, sd * 1.5 - 0.06, sd * 1.5 + 0.06, 1.15, 1.55, 0.25, 0.85, dark);
      airTube(G.p, sd * 1.5, 0.92, -0.35, 1.25, 0.25, 0.25, C(0x9a9c8c), 14);
      airTube(G.d, sd * 1.5, 0.92, 1.25, 1.3, 0.25, 0.2, black, 14);
      for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; airTube(G.d, sd * 1.5 + Math.cos(a) * 0.14, 0.92 + Math.sin(a) * 0.14, 1.27, 1.31, 0.045, 0.045, black, 6); }
      airBox(G.d, sd * 2.3 - 0.05, sd * 2.3 + 0.05, 1.2, 1.5, 0.2, 0.9, dark);
      for (const [dx, dy] of [[-0.13, 0], [0.13, 0], [-0.13, -0.27], [0.13, -0.27]]) { airTube(G.d, sd * 2.3 + dx, 1.06 + dy, -0.5, 1.15, 0.08, 0.08, C(0x5a5e52), 8); airTube(G.d, sd * 2.3 + dx, 1.06 + dy, 1.15, 1.32, 0.08, 0.01, C(0x5a5e52), 8); }
    }
    // the chin gun is a turret (Armor steers it); the sensor turret above it on the nose
    airBall(G.d, 0, 1.12, 6.62, 0.28, C(0x23251f), 1, 0.9, 1);
    airBox(G.d, -0.09, 0.09, 1.0, 1.24, 6.82, 6.92, black);
    // mast, hub, the fin with the tail rotor on its left, the stabiliser, tail wheel
    airCyl(G.p, 0, 2.8, 3.45, 0.75, 0.36, white, 14); airCyl(G.d, 0, 3.45, 3.8, 0.75, 0.2, dark, 12);
    airBall(G.d, 0, 3.98, 0.75, 0.3, C(0x2a2c26), 1, 0.65, 1);
    airFoil(G.p, [0, 2.3, -6.6, -7.65], [0, 4.0, -7.45, -8.0], 0.24, 0.12, white, true);
    airFoil(G.p, [0.2, 2.0, -6.9, -7.6], [1.65, 2.02, -7.05, -7.6], 0.1, 0.06, white);
    airFoil(G.p, [-0.2, 2.0, -6.9, -7.6], [-1.65, 2.02, -7.05, -7.6], 0.1, 0.06, white);
    airHubX(G.d, 0.22, 3.5, -7.62, 0.14, 0.28, dark);
    strut(G.d, 0, 1.85, -6.6, 0, 0.26, -6.75, 0.05); wheel(G.d, 0, 0.2, -6.75, 0.2, 0.12);
    for (const sd of [1, -1]) { strut(G.d, sd * 0.6, 0.95, 3.6, sd * 1.15, 0.34, 3.3, 0.07); strut(G.d, sd * 0.6, 0.95, 2.8, sd * 1.15, 0.34, 3.3, 0.05); wheel(G.d, sd * 1.2, 0.34, 3.3, 0.34, 0.2); }
    light('beacon', 0, 2.95, -1.6, 0.06, C(0xff3020)); light('navR', -2.56, 1.52, 0.6, 0.05, C(0xff2a20)); light('navG', 2.56, 1.52, 0.6, 0.05, C(0x30ff60)); light('navW', 0, 4.0, -8.02, 0.05, C(0xffffff));
    M.rotors.push({ p: [0, 3.8, 0.75], r: T.rotorR, n: 4, chord: 0.52, dir: 1, droop: 0.035 });
    M.rotors.push({ p: [0.36, 3.5, -7.62], r: 1.45, n: 4, chord: 0.22, dir: -1, axis: 'x' });
    M.pods = [[1.5, 0.92, 1.35], [-1.5, 0.92, 1.35]];
    M.seat = [0, 1.62, 2.75]; M.door = 2.6; M.roofY = 2.9;
    M.boxes = [[-0.72, 0.72, 0.84, 2.9, -2.0, 6.9], [-0.6, 0.6, 1.6, 2.86, 2.0, 6.15]];
    // the chin gun: a ball under the nose turning on its own, a three-barrel cannon out of it
    const tp = new IdxGeo(), td = new IdxGeo(), gp = new IdxGeo(), gd = new IdxGeo();
    airCyl(tp, 0, 0.16, 0.24, 0, 0.2, white, 12);
    airBall(td, 0, -0.08, 0, 0.26, C(0x23251f), 1, 0.8, 1); airCyl(td, 0, 0, 0.2, 0, 0.16, C(0x23251f), 10);
    airBox(gp, -0.12, 0.12, -0.12, 0.12, -0.15, 0.35, C(0x2c2e28));
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; airTube(gd, Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.3, 1.75, 0.028, 0.028, C(0x1a1b18), 6); }
    airTube(gd, 0, 0, 1.55, 1.62, 0.09, 0.09, C(0x1a1b18), 10);
    M.turret = { paint: tp.build(), trim: td.build(), gunPaint: gp.build(), gunTrim: gd.build(), pivot: [0, 0.62, 5.55], gunPivot: [0, -0.1, 0], muzzle: 1.75, kind: 'chin', elev: [-1.05, 0.2], reload: 0.085, traverse: 2.4 };
  } else if (key === 'ch') {
    // a tandem-rotor heavy lifter: a long square box, a rotor on a pylon over the nose and a taller one at the
    // back, fuel pods along the sides, the loading ramp under the tail, four wheels
    const S = [
      { z: 7.8, w: 0.3, y0: 1.2, y1: 1.7, e: 2 }, { z: 7.55, w: 1.1, y0: 0.86, y1: 2.5, e: 2.4, eb: 3, wt: 0.75 }, { z: 7.0, w: 1.6, y0: 0.72, y1: 3.1, e: 3.2, eb: 4, wt: 0.78 },
      { z: 6.2, w: 1.84, y0: 0.66, y1: 3.45, e: 4.5, eb: 5, wt: 0.86 }, { z: 5.2, w: 1.9, y0: 0.64, y1: 3.6, e: 5.5, eb: 6, wt: 0.9 },
      { z: -4.0, w: 1.9, y0: 0.64, y1: 3.6, e: 5.5, eb: 6, wt: 0.9 }, { z: -6.4, w: 1.86, y0: 1.02, y1: 3.6, e: 5, eb: 5, wt: 0.9 }, { z: -7.4, w: 1.6, y0: 1.75, y1: 3.55, e: 4.5 }, { z: -7.8, w: 1.2, y0: 2.4, y1: 3.4, e: 3 },
    ];
    const glass = (z, x, y) => Math.abs(x) > 0.06 && ((z > 6.15 && z < 7.62 && y > 1.5 && y < 3.12) || (z > 7.1 && y > 0.9 && y < 1.45 && Math.abs(x) > 0.3));
    rings = airLoft(G, S, 28, (z, x, y) => glass(z, x, y) ? 'g' : 'p');
    // the forward pylon: a hump on the cockpit roof; the aft pylon: a tall tower at the back with the engines on it
    const fwd = [{ z: 7.4, w: 0.2, y0: 3.3, y1: 3.4, e: 2 }, { z: 7.1, w: 0.62, y0: 3.2, y1: 4.25, e: 3 }, { z: 5.6, w: 0.7, y0: 3.2, y1: 4.6, e: 3.5 }, { z: 4.2, w: 0.6, y0: 3.2, y1: 4.0, e: 3 }, { z: 3.0, w: 0.4, y0: 3.3, y1: 3.65, e: 2.5 }];
    airLoft(G, fwd, 16, null);
    const aft = [{ z: -1.5, w: 0.45, y0: 3.3, y1: 3.66, e: 2.5 }, { z: -3.2, w: 0.85, y0: 3.3, y1: 4.9, e: 3.5 }, { z: -5.2, w: 0.95, y0: 3.3, y1: 5.65, e: 4 }, { z: -6.9, w: 0.9, y0: 3.3, y1: 5.65, e: 4 }, { z: -7.7, w: 0.5, y0: 3.3, y1: 5.2, e: 3 }];
    airLoft(G, aft, 16, null);
    for (const sd of [1, -1]) {
      airTube(G.p, sd * 1.32, 4.3, -6.6, -4.2, 0.42, 0.44, white, 14); airTube(G.d, sd * 1.32, 4.3, -4.2, -4.05, 0.36, 0.4, black, 14); airTube(G.d, sd * 1.36, 4.32, -6.85, -6.6, 0.3, 0.38, black, 12);
      strut(G.d, sd * 0.85, 4.6, -5.1, sd * 1.15, 4.36, -5.1, 0.07);
      // fuel pods
      const px = sd * 2.12;
      airLoft(G, [{ z: 4.0, x: px, w: 0.05, y0: 1.2, y1: 1.4, e: 2 }, { z: 3.6, x: px, w: 0.32, y0: 0.8, y1: 1.9, e: 3 }, { z: -3.4, x: px, w: 0.32, y0: 0.8, y1: 1.9, e: 3 }, { z: -3.8, x: px, w: 0.05, y0: 1.2, y1: 1.5, e: 2 }], 12, null);
      // windows down the cabin, the crew door on the right
      for (let k = 0; k < 6; k++) { const z = 3.8 - k * 1.45, x = sd * 1.905; airQuad(G.g, [x, 2.15, z - 0.24], [x, 2.15, z + 0.24], [x, 2.65, z + 0.24], [x, 2.65, z - 0.24], white, [sd, 0, 0]); }
      // wheels, front and back
      for (const z of [4.6, -3.9]) { strut(G.d, sd * 1.5, 0.95, z, sd * 1.65, 0.42, z, 0.08); wheel(G.d, sd * 1.75, 0.42, z, 0.42, 0.28); }
    }
    airBox(G.d, -1.925, -1.9, 0.9, 2.6, 4.4, 5.3, dark);
    // the ramp, closed, outlined under the tail
    airBox(G.d, -1.5, 1.5, 1.0, 1.05, -7.6, -6.4, dark);
    // hubs
    airCyl(G.d, 0, 4.4, 4.85, 5.95, 0.2, dark, 12); airCyl(G.d, 0, 5.6, 6.05, -5.9, 0.2, dark, 12);
    light('beacon', 0, 5.7, -6.2, 0.07, C(0xff3020)); light('beacon', 0, 0.6, 0, 0.07, C(0xff3020));
    light('navR', -1.92, 2.0, 5.8, 0.05, C(0xff2a20)); light('navG', 1.92, 2.0, 5.8, 0.05, C(0x30ff60)); light('navW', 0, 3.6, -7.82, 0.05, C(0xffffff));
    M.rotors.push({ p: [0, 4.85, 5.95], r: T.rotorR, n: 3, chord: 0.8, dir: 1, droop: 0.05 });
    M.rotors.push({ p: [0, 6.05, -5.9], r: T.rotorR, n: 3, chord: 0.8, dir: -1, droop: 0.05, phase: 0.5 });
    M.seat = [0.75, 1.18, 6.3]; M.door = 5.2; M.roofY = 3.6;
    M.boxes = [[-1.9, 1.9, 0.64, 3.6, -7.8, 7.8], [-1.6, 1.6, 1.5, 3.1, 6.15, 7.6]];
  } else if (key === 'fj') {
    // a single-seat fighter: a pointed nose, a bubble canopy, intakes either side, a cropped delta wing, twin
    // canted fins, the engine nozzle. The gear folds away in flight (its own mesh)
    const S = [
      { z: 7.7, w: 0.02, y0: 1.62, y1: 1.66, e: 2 }, { z: 7.2, w: 0.2, y0: 1.46, y1: 1.82, e: 2 }, { z: 6.2, w: 0.42, y0: 1.24, y1: 2.0, e: 2.2 },
      { z: 5.2, w: 0.56, y0: 1.12, y1: 2.14, e: 2.4 }, { z: 4.3, w: 0.62, y0: 1.06, y1: 2.66, e: 2.0, wt: 0.42 }, { z: 3.2, w: 0.66, y0: 1.04, y1: 2.78, e: 2.0, wt: 0.4 },
      { z: 2.3, w: 0.7, y0: 1.04, y1: 2.6, e: 2.2, wt: 0.46 }, { z: 1.2, w: 0.82, y0: 1.04, y1: 2.32, e: 2.6, wt: 0.6 }, { z: -1.0, w: 0.95, y0: 1.06, y1: 2.18, e: 3.0, eb: 3.2 },
      { z: -4.2, w: 0.95, y0: 1.1, y1: 2.1, e: 3.0, eb: 3.0 }, { z: -6.4, w: 0.72, y0: 1.18, y1: 1.98, e: 2.4 }, { z: -7.1, w: 0.6, y0: 1.24, y1: 1.92, e: 2.2 },
    ];
    const glass = (z, x, y) => z > 2.0 && z < 4.95 && y > 2.08;
    rings = airLoft(G, S, 22, (z, x, y) => glass(z, x, y) ? 'g' : 'p', null, [true, false]);
    // the nozzle: a dark ring and the hot inside (lit for the afterburner)
    airTube(G.d, 0, 1.58, -7.75, -7.1, 0.5, 0.58, C(0x2a2b2c), 18, true);
    airTube(G.d, 0, 1.58, -7.75, -7.1, 0.47, 0.55, C(0x161718), 18, true);
    { const st = lit.p.length / 3; for (let k = 0; k < 12; k++) { const a0 = k / 12 * TAU, a1 = (k + 1) / 12 * TAU, r = 0.44; lit.tri([0, 1.58, -7.3], [Math.cos(a0) * r, 1.58 + Math.sin(a0) * r, -7.7], [Math.cos(a1) * r, 1.58 + Math.sin(a1) * r, -7.7], C(0xffffff)); lit.tri([0, 1.58, -7.3], [Math.cos(a1) * r, 1.58 + Math.sin(a1) * r, -7.7], [Math.cos(a0) * r, 1.58 + Math.sin(a0) * r, -7.7], C(0xffffff)); } (lightParts.ab = []).push([st, lit.p.length / 3]); }
    for (const sd of [1, -1]) {
      // intakes: boxes along the fuselage sides with a dark mouth
      airBlock(G.p, [[sd * 0.6, 1.08, 2.6], [sd * 1.18, 1.08, 2.6], [sd * 1.18, 1.08, -2.5], [sd * 0.6, 1.08, -2.5], [sd * 0.6, 1.9, 2.4], [sd * 1.08, 1.82, 2.4], [sd * 1.08, 1.82, -2.5], [sd * 0.6, 1.9, -2.5]], white);
      airQuad(G.d, [sd * 0.62, 1.12, 2.62], [sd * 1.16, 1.12, 2.62], [sd * 1.06, 1.8, 2.43], [sd * 0.62, 1.87, 2.43], black, [0, 0, 1]);
      // the wing (leading edge swept, the tip cropped), the horizontal tail, a canted fin
      airFoil(G.p, [sd * 1.0, 1.5, 1.6, -4.4], [sd * 4.75, 1.42, -2.7, -4.3], 0.26, 0.06, white);
      airFoil(G.p, [sd * 0.85, 1.55, -5.3, -7.5], [sd * 2.95, 1.5, -6.65, -7.6], 0.12, 0.04, white);
      airFoil(G.p, [sd * 0.78, 2.0, -4.2, -7.0], [sd * 1.3, 3.95, -6.3, -7.35], 0.14, 0.05, white, true);
      // wingtip missiles and one under each wing
      airTube(G.d, sd * 4.82, 1.42, -3.9, -1.4, 0.075, 0.075, C(0xd8d8d0), 8); airTube(G.d, sd * 4.82, 1.42, -1.4, -0.95, 0.075, 0.0, C(0xd8d8d0), 8);
      airBox(G.d, sd * 2.9 - 0.04, sd * 2.9 + 0.04, 1.2, 1.42, -2.8, -1.3, dark);
      airTube(G.d, sd * 2.9, 1.08, -3.4, -0.6, 0.1, 0.1, C(0xd8d8d0), 10); airTube(G.d, sd * 2.9, 1.08, -0.6, -0.1, 0.1, 0.0, C(0xd8d8d0), 10);
      for (const ry of [0, 1]) airBox(G.d, sd * 2.9 - (ry ? 0.005 : 0.18), sd * 2.9 + (ry ? 0.005 : 0.18), 1.08 - (ry ? 0.18 : 0.005), 1.08 + (ry ? 0.18 : 0.005), -3.4, -2.9, C(0xd8d8d0));
    }
    // canopy frame, the cannon port, pitot
    airBox(G.d, -0.04, 0.04, 2.58, 2.82, 2.25, 2.35, black);
    airBox(G.d, 0.62, 0.72, 1.86, 1.96, 2.5, 3.1, black);
    airTube(G.d, 0, 1.64, 7.68, 8.3, 0.02, 0.01, metal, 6);
    light('navR', -4.78, 1.42, -3.0, 0.05, C(0xff2a20)); light('navG', 4.78, 1.42, -3.0, 0.05, C(0x30ff60)); light('beacon', 0, 2.2, -2.0, 0.05, C(0xff3020)); light('navW', 0, 3.4, -7.3, 0.05, C(0xffffff));
    // the gear: nose leg and two mains with their doors (shown when it is down)
    strut(gear, 0, 1.2, 4.8, 0, 0.3, 4.9, 0.06); wheel(gear, 0, 0.3, 4.9, 0.3, 0.16);
    for (const sd of [1, -1]) { strut(gear, sd * 1.05, 1.1, -1.2, sd * 1.3, 0.42, -1.2, 0.08); wheel(gear, sd * 1.36, 0.42, -1.2, 0.42, 0.24); airBox(gear, sd * 1.0 - 0.02, sd * 1.0 + 0.02, 0.55, 1.08, -1.9, -0.5, white); }
    M.gearGeo = gear.build();
    M.guns = [[0.67, 1.91, 3.2]]; M.rails = [[4.82, 1.42, -1.0], [-4.82, 1.42, -1.0], [2.9, 1.08, -0.1], [-2.9, 1.08, -0.1]];
    M.nozzle = [0, 1.58, -7.8];
    M.seat = [0, 1.62, 3.15]; M.door = 2.6; M.roofY = 2.78;
    M.boxes = [[-1.18, 1.18, 1.04, 2.3, -7.7, 7.7], [-0.6, 0.6, 2.08, 2.78, 2.0, 4.95]];
  } else if (key === 'seaplane') {
    // V175: the floatplane: a high-wing single with a big-windowed cabin, a dark cowling and a teal spinner, the
    // wing on struts, a swept teal fin, and two long floats on their struts and spreader bars (floats' bottoms at 0)
    const teal = C(0x1aa8a0), cowl = C(0x2a3238);
    const S = [
      { z: 3.15, w: 0.44, y0: 1.72, y1: 2.58, e: 2.0 }, { z: 2.4, w: 0.62, y0: 1.5, y1: 2.82, e: 2.2 }, { z: 1.7, w: 0.74, y0: 1.38, y1: 3.0, e: 2.6, wt: 0.85 },
      { z: 0.6, w: 0.78, y0: 1.36, y1: 3.04, e: 2.8, wt: 0.88 }, { z: -0.8, w: 0.74, y0: 1.4, y1: 2.98, e: 2.8, wt: 0.88 }, { z: -2.0, w: 0.54, y0: 1.7, y1: 2.8, e: 2.5 },
      { z: -4.6, w: 0.26, y0: 2.12, y1: 2.58, e: 2.2 }, { z: -6.5, w: 0.09, y0: 2.32, y1: 2.5, e: 2 },
    ];
    const part = (z, x, y) => z > 2.45 ? 'd' : (z > -1.15 && z < 2.1 && y > 2.32 && y < 2.98 && !(z > 0.42 && z < 0.62)) ? 'g' : 'p';
    rings = airLoft(G, S, 22, part, null, [true, true]);
    // the spinner and the exhaust stub
    G.d.addGeo(new THREE.ConeGeometry(0.2, 0.42, 12).rotateX(Math.PI / 2), teal, M4(0, 2.15, 3.36));
    airTube(G.d, 0.36, 1.66, 2.3, 2.6, 0.05, 0.05, black, 6);
    for (const sd of [1, -1]) {
      // the high wing (a touch of taper), teal tips; the struts from the cabin's floor out to it
      airFoil(G.p, [sd * 0.4, 3.08, 1.78, 0.18], [sd * 6.3, 3.14, 1.62, 0.42], 0.17, 0.1, white);
      airBox(G.d, sd * 5.85 - 0.45, sd * 5.85 + 0.45, 3.06, 3.2, 0.4, 1.64, teal);
      strut(G.d, sd * 0.7, 1.55, 0.95, sd * 2.75, 3.04, 0.95, 0.045, cowl);
      strut(G.d, sd * 0.7, 1.55, 0.35, sd * 2.75, 3.04, 0.6, 0.04, cowl);
      // the tailplane
      airFoil(G.p, [sd * 0.12, 2.42, -5.25, -6.35], [sd * 2.05, 2.42, -5.65, -6.3], 0.09, 0.05, white);
      // the floats: long, a pointed bow, tapering to the stern; a teal line along each; struts and spreaders
      airTube(G.p, sd * 1.2, 0.32, -2.9, 2.3, 0.3, 0.3, white, 14);
      airTube(G.p, sd * 1.2, 0.34, 2.3, 3.25, 0.3, 0.07, white, 14);
      airTube(G.p, sd * 1.2, 0.36, -4.0, -2.9, 0.08, 0.3, white, 14);
      airBox(G.d, sd * 1.2 - 0.31, sd * 1.2 + 0.31, 0.37, 0.43, -2.8, 2.4, teal);
      for (const z of [1.45, -0.7]) strut(G.d, sd * 1.2, 0.56, z, sd * 0.55, 1.48, z, 0.045, cowl);
    }
    for (const z of [1.45, -0.7]) strut(G.d, -1.2, 0.6, z, 1.2, 0.6, z, 0.03, cowl);
    // the fin, swept, teal
    airFoil(G.d, [0, 2.46, -4.7, -6.5], [0, 3.95, -5.85, -6.6], 0.12, 0.06, teal, true);
    // a stripe the length of the cabin, the door's outline
    for (const sd of [1, -1]) {
      const w = loftAt(rings, 0.6).w + 0.006;
      airBox(G.d, sd * w - 0.005, sd * w + 0.005, 1.78, 1.86, -1.9, 2.3, teal);
    }
    light('navR', 6.3, 3.12, 1.0, 0.05, C(0xff2a20)); light('navG', -6.3, 3.12, 1.0, 0.05, C(0x30ff60)); light('beacon', 0, 4.0, -6.2, 0.05, C(0xff3020)); light('navW', 0, 2.45, -6.6, 0.05, C(0xffffff));
    M.rotors.push({ p: [0, 2.15, 3.44], r: 1.0, n: 2, chord: 0.17, dir: 1, axis: 'z' });
    M.seat = [0.36, 1.78, 0.95]; M.door = 0.9; M.roofY = 3.14;
    M.boxes = [[-0.78, 0.78, 1.36, 3.04, -6.5, 3.4], [-6.3, 6.3, 3.0, 3.2, 0.18, 1.78], [-1.5, 1.5, 0.0, 0.66, -4.0, 3.25]];
  } else {
    // the police helicopter: a light twin with a big glass nose, skids, a searchlight and camera ball;
    // white with a dark blue lower half
    const S = [
      { z: 3.05, w: 0.06, y0: 1.18, y1: 1.32, e: 2 }, { z: 2.9, w: 0.46, y0: 0.98, y1: 1.7, e: 2.2 }, { z: 2.6, w: 0.68, y0: 0.82, y1: 2.0, e: 2.4, wt: 0.86 },
      { z: 2.1, w: 0.8, y0: 0.72, y1: 2.22, e: 2.6, wt: 0.88 }, { z: 1.2, w: 0.84, y0: 0.68, y1: 2.32, e: 2.8, wt: 0.9 }, { z: 0.0, w: 0.82, y0: 0.7, y1: 2.34, e: 3.0, wt: 0.9 },
      { z: -0.9, w: 0.72, y0: 0.82, y1: 2.3, e: 2.8 }, { z: -1.6, w: 0.48, y0: 1.22, y1: 2.24, e: 2.5 }, { z: -2.2, w: 0.3, y0: 1.56, y1: 2.16, e: 2.3 },
      { z: -5.4, w: 0.16, y0: 1.86, y1: 2.12, e: 2.2 }, { z: -5.8, w: 0.06, y0: 1.92, y1: 2.08, e: 2 },
    ];
    const glass = (z, x, y) => Math.abs(x) > 0.035 && ((z > 1.2 && z < 2.95 && y > 1.05 && y < 2.2) || (z > -0.55 && z < 1.05 && y > 1.45 && y < 2.18 && Math.abs(x) > 0.55));
    // (the executive version: gloss black over a champagne lower half, black fins)
    const exec = !!T.exec;
    const white = exec ? C(0x131418) : C(0xffffff), blue = exec ? C(0x9c8660) : C(0x1c2c52), fin = exec ? C(0x131418) : blue;
    rings = airLoft(G, S, 24, (z, x, y) => glass(z, x, y) ? 'g' : 'p', (x, y, z) => (y < 1.35 && z < 2.7) || (z < -2.0 && y < 1.98 && y > 1.9) ? blue : white);
    airTube(G.p, 0, 2.48, -1.4, 0.9, 0.36, 0.4, white, 14); airBall(G.p, 0, 2.48, 0.9, 0.4, white, 1, 1, 0.8);
    airTube(G.d, 0, 2.52, -1.65, -1.4, 0.18, 0.24, black, 10);
    airCyl(G.p, 0, 2.7, 3.05, -0.15, 0.24, white, 12); airCyl(G.d, 0, 3.05, 3.25, -0.15, 0.15, dark, 10);
    airFoil(G.p, [0, 2.05, -5.0, -5.85], [0, 3.15, -5.7, -6.15], 0.1, 0.06, fin, true);
    airFoil(G.p, [0, 1.75, -5.15, -5.6], [0, 1.25, -5.45, -5.75], 0.08, 0.05, fin, true);
    airFoil(G.p, [0.12, 2.0, -4.4, -4.85], [1.0, 2.0, -4.5, -4.85], 0.06, 0.04, white); airFoil(G.p, [-0.12, 2.0, -4.4, -4.85], [-1.0, 2.0, -4.5, -4.85], 0.06, 0.04, white);
    airHubX(G.d, -0.14, 2.75, -5.85, 0.1, 0.22, dark);
    // skids on curved cross tubes
    for (const sd of [1, -1]) {
      airTube(G.d, sd * 1.05, 0.06, -1.6, 1.6, 0.05, 0.05, dark, 8);
      strut(G.d, sd * 1.05, 0.06, 1.6, sd * 1.05, 0.28, 2.05, 0.05, dark);
      for (const z of [-0.9, 1.0]) { strut(G.d, sd * 0.55, 0.78, z, sd * 0.92, 0.42, z, 0.045, dark); strut(G.d, sd * 0.92, 0.42, z, sd * 1.05, 0.06, z, 0.045, dark); }
    }
    // camera ball under the chin (police only) and the searchlight on the right
    if (!exec) { airBall(G.d, 0, 0.6, 2.35, 0.2, C(0x1c2c52)); airBall(G.g, 0, 0.58, 2.5, 0.12, white); }
    airTube(G.d, -0.72, 0.58, 1.1, 1.55, 0.13, 0.16, metal, 12);
    light('land', -0.72, 0.58, 1.57, 0.11, C(0xfff4d0));
    light('beacon', 0, 3.17, -5.9, 0.06, C(0xff3020)); light('beacon', 0, 0.66, -0.5, 0.06, C(0xffffff));
    light('navR', -0.84, 1.6, 0.4, 0.04, C(0xff2a20)); light('navG', 0.84, 1.6, 0.4, 0.04, C(0x30ff60));
    M.rotors.push({ p: [0, 3.25, -0.15], r: T.rotorR, n: 4, chord: 0.3, dir: 1, droop: 0.03 });
    M.rotors.push({ p: [-0.24, 2.75, -5.85], r: 0.75, n: 2, chord: 0.13, dir: 1, axis: 'x' });
    M.seat = [0.4, 1.1, 1.6]; M.door = 1.2; M.roofY = 2.34; M.skids = true;
    M.boxes = [[-0.84, 0.84, 0.7, 2.34, -2.2, 3.05], [-0.8, 0.8, 1.05, 2.2, 1.2, 2.95]];
  }
  // the army's machines get camouflage blotches on the paint
  if (T.mil && key !== 'fj') camoTint(G.p);
  // centre the model on the vehicle: collisions and the camera work from the middle of its length
  let z0 = Infinity, z1 = -Infinity;
  for (const g of [G.p, G.d]) for (let i = 2; i < g.p.length; i += 3) { z0 = Math.min(z0, g.p[i]); z1 = Math.max(z1, g.p[i]); }
  const dz = -(z0 + z1) / 2;
  T.L = +(z1 - z0).toFixed(2);
  for (const arr of [G.p.p, G.g.p, G.d.p, lit.p, gear.p]) for (let i = 2; i < arr.length; i += 3) arr[i] += dz;
  for (const r of rings) r.z += dz;
  for (const R of M.rotors) R.p[2] += dz;
  M.seat[2] += dz; M.door += dz;
  for (const list of [M.pods, M.guns, M.rails]) if (list) for (const q of list) q[2] += dz;
  if (M.nozzle) M.nozzle[2] += dz;
  if (M.turret) M.turret.pivot[2] += dz;
  for (const bx of M.boxes) { bx[4] += dz; bx[5] += dz; }
  if (M.gearGeo) M.gearGeo = gear.build();
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const top = new Float32Array(25);
  for (let i = 0; i < 25; i++) top[i] = Math.max(0.4, loftAt(rings, -T.L / 2 + T.L * i / 24).top);
  const model = {
    paint, glass: glassG, trim, lit: lit.build(), shadow: paint, lightParts, roofY: M.roofY, top, decal: key === 'pheli' ? airDecal(rings, dz) : null, bars: [],
    turret: M.turret, hideRider: false, boxes: M.boxes,
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: T.Wd / 2, za: M.door + 0.5, zb: M.door - 0.5 },
    wheels: [], seat: M.seat, rim: 'steel', hiQ: false,
    rotors: M.rotors, gearGeo: M.gearGeo, pods: M.pods, guns: M.guns, rails: M.rails, nozzle: M.nozzle, skids: M.skids,
  };
  CarModels[key] = model;
  return model;
}
// "POLICE" down both sides of the police helicopter's boom, and the unit's seal on the doors
function airDecal(rings, dz) {
  const gb = new GeoBuilder(), white = C(0xffffff);
  // a rectangle on the side: the text reads nose to tail on the left, and the same way from outside on the right
  const put = (x, y0, y1, z0, z1, cell, sd) => {
    const uv = LiveryUV(cell), uBack = sd > 0 ? uv[2] : uv[0], uFront = sd > 0 ? uv[0] : uv[2];
    const a = [x, y0, z0], b = [x, y0, z1], c = [x, y1, z1], d = [x, y1, z0];
    const n = [sd, 0, 0];
    const tri = (p, q, r, up, uq, ur) => { gb.p.push(...p, ...q, ...r); gb.n.push(...n, ...n, ...n); gb.c.push(1, 1, 1, 1, 1, 1, 1, 1, 1); gb.u.push(...up, ...uq, ...ur); };
    const A = [uBack, uv[1]], B = [uFront, uv[1]], Cc = [uFront, uv[3]], D = [uBack, uv[3]];
    if (sd > 0) { tri(a, c, b, A, Cc, B); tri(a, d, c, A, D, Cc); } else { tri(a, b, c, A, B, Cc); tri(a, c, d, A, Cc, D); }
  };
  for (const sd of [1, -1]) {
    const w = loftAt(rings, -3.2 + dz).w + 0.012;
    put(sd * w, 1.93, 2.11, -3.9 + dz, -2.5 + dz, 'policeK', sd);
    const w2 = loftAt(rings, 0.4 + dz).w + 0.012;
    put(sd * w2, 1.0, 1.4, 0.2 + dz, 0.6 + dz, 'seal', sd);
  }
  void white;
  return gb.build();
}

// ---------- rotors ----------
// blades as thin tapered slabs on a hub, plus a faint disc that shows the blur once they are up to speed
const RotorGeos = {};
function rotorParts(R) {
  const key = [R.r, R.chord, R.n].join(':');
  if (RotorGeos[key]) return RotorGeos[key];
  const gb = new GeoBuilder(), col = C(0x1a1b1d), r0 = Math.min(0.35, R.r * 0.08), th = Math.max(0.035, R.chord * 0.09);
  // one blade along +z, its root at the hub
  gb.quad([-R.chord / 2, th / 2, r0], [R.chord / 2, th / 2, r0], [R.chord * 0.42, th / 2, R.r], [-R.chord * 0.42, th / 2, R.r], col);
  gb.quad([-R.chord * 0.42, -th / 2, R.r], [R.chord * 0.42, -th / 2, R.r], [R.chord / 2, -th / 2, r0], [-R.chord / 2, -th / 2, r0], col);
  gb.quad([-R.chord / 2, -th / 2, r0], [-R.chord / 2, th / 2, r0], [-R.chord * 0.42, th / 2, R.r], [-R.chord * 0.42, -th / 2, R.r], col);
  gb.quad([R.chord * 0.42, -th / 2, R.r], [R.chord * 0.42, th / 2, R.r], [R.chord / 2, th / 2, r0], [R.chord / 2, -th / 2, r0], col);
  gb.quad([-R.chord * 0.42, th / 2, R.r], [R.chord * 0.42, th / 2, R.r], [R.chord * 0.42, -th / 2, R.r], [-R.chord * 0.42, -th / 2, R.r], col);
  // a yellow tip
  gb.box(-R.chord * 0.42, R.chord * 0.42, -th / 2 - 0.002, th / 2 + 0.002, R.r - 0.25, R.r, C(0xd8b030));
  return (RotorGeos[key] = { blade: gb.build(), disc: new THREE.CircleGeometry(R.r, 40).rotateX(-Math.PI / 2) });
}
function rotorGroup(R) {
  const parts = rotorParts(R), g = new THREE.Group(), spin = new THREE.Group();
  if (!Mats.rotor) {
    Mats.rotor = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
    Mats.rotorBlur = new THREE.MeshBasicMaterial({ color: 0x18191b, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  }
  for (let k = 0; k < R.n; k++) {
    const arm = new THREE.Group(); arm.rotation.y = k / R.n * TAU + (R.phase || 0) * TAU / R.n;
    const b = new THREE.Mesh(parts.blade, Mats.rotor); b.rotation.x = R.droop || 0; b.castShadow = R.r > 3;
    arm.add(b); spin.add(arm);
  }
  g.add(spin);
  // each rotor has its own disc material, so its blur can fade with its own speed
  const disc = new THREE.Mesh(parts.disc, Mats.rotorBlur.clone()); disc.position.y = -0.02; disc.renderOrder = 2;
  g.add(disc);
  // tail rotors turn on their side
  if (R.axis === 'x') g.rotation.z = Math.PI / 2;
  // (a propeller turns face-on, about the nose)
  else if (R.axis === 'z') g.rotation.x = Math.PI / 2;
  return { g, spin, disc };
}

// ---------- flight ----------
const _airCand = [], _airV = new THREE.Vector3(), _airF = new THREE.Vector3();
const Aircraft = {
  list: [],
  attach(v) {
    const m = v.model;
    v.spool = 0; v.pitchA = 0; v.rollA = 0; v.rollX = 0; v.vy = 0; v.climb = 0; v.thr = 0; v.gearDown = true; v.yawRate = 0;
    v.fp = 0; v.airSpeed = 0; v.hD = v.h; v.pD = 0; v.floorT = 0; v.floorY = groundHeight(v.x, v.z); v.rotorA = Math.random() * TAU; v.strikeT = 0;
    // (V175: a floatplane put down on the water floats on it)
    if (v.t.floats) { const ws = Boat.water(v.x, v.z), bed = Boat.floor(v.x, v.z); if (ws > -50 && ws - bed > 0.3) { v.onWater = true; v.onGround = true; v.floorY = ws - 0.22; v.y = v.floorY; } }
    v.rotors = [];
    for (const R of m.rotors || []) {
      const r = rotorGroup(R); r.g.position.set(R.p[0], R.p[1], R.p[2]); v.body.add(r.g);
      v.rotors.push({ R, spin: r.spin, disc: r.disc });
    }
    if (m.gearGeo) { v.gearMesh = new THREE.Mesh(m.gearGeo, Mats.carTrim); v.gearMesh.castShadow = true; v.body.add(v.gearMesh); }
    v.beam.visible = false;
    this.list.push(v);
  },
  // the surface under a point: the ground, or a roof below the aircraft
  floor(x, z, y) {
    let f = groundHeight(x, z);
    Grid.query(x - 0.3, z - 0.3, x + 0.3, z + 0.3, _airCand);
    for (const c of _airCand) {
      if (c.dead || !c.isBox || c.kind === 'fence' || c.kind === 'gate') continue;
      if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) continue;
      if (c.h <= y + 0.6 && c.h > f) f = c.h;
    }
    return f;
  },
  // is a point inside something solid (for rotor tips)
  solidAt(x, y, z) {
    Grid.query(x - 0.2, z - 0.2, x + 0.2, z + 0.2, _airCand);
    for (const c of _airCand) {
      if (c.dead || c.h < y) continue;
      if (c.y0 !== undefined && y < c.y0) continue;
      if (c.isBox) { if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return c; }
      else if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return c;
    }
    return null;
  },
  step(v, T, dt) {
    // where the ground is: refreshed a few times a second (and every step close to it)
    v.floorT -= dt;
    if (v.floorT <= 0 || v.y - v.floorY < 3) {
      v.floorT = 0.08; v.floorY = this.floor(v.x, v.z, v.y + 0.3);
      // (V175: a floatplane rides on the water wherever there's a foot of it under the floats)
      // (Boat's water and bottom: in the port and the marina the game's floor is the quay's, but it's deep water;
      // a pontoon or a jetty under the floats is what she sits on)
      if (T.floats) {
        const ws = Boat.water(v.x, v.z), bed = Boat.floor(v.x, v.z), g = groundHeight(v.x, v.z), top = v.floorY > g + 0.05 ? v.floorY : -1e9;
        v.onWater = ws > -50 && ws - bed > 0.3 && top < ws;
        if (v.onWater) v.floorY = ws - 0.22;
      }
    }
    const sp0 = Math.hypot(v.vx, v.vz, v.vy);
    if (T.air === 'jet') this.jet(v, T, dt); else this.heli(v, T, dt);
    this.collide(v, T, sp0);
    // in the water: it goes under
    const ws = waterSurfaceAt(v.x, v.z);
    if (ws > v.floorY + 0.5 && v.y < ws - 0.4) {
      v.vx *= Math.exp(-dt * 3); v.vz *= Math.exp(-dt * 3); v.vy = Math.max(v.vy, -2);
      if (!v.dead) { v.damage(260 * dt, null); if (Math.random() < 0.2) FX.splash(v.x + rand(-2, 2), ws, v.z + rand(-2, 2), 2); }
      if (!v.splashed) { v.splashed = true; FX.splash(v.x, ws, v.z, 4); }
      if (v.health <= 0 && !v.dead) v.explode();
    }
    if (!v.driver && !v.dead && v.onGround && v.spool < 0.02 && v.speed < 0.05 && !v.ai) { v.vx = v.vz = v.w = 0; v.asleep = true; }
  },
  // ---------- helicopters ----------
  heli(v, T, dt) {
    const pilot = (v.driver || v.ai) && !v.dead;
    v.spool = clamp(v.spool + (pilot ? dt / 4.2 : -dt / 11), 0, 1);
    const lift = v.dead ? 0 : smooth01(clamp((v.spool - 0.55) / 0.38, 0, 1));
    const fin = v.dead ? 0 : v.throttle, tin = v.dead ? 0 : v.steer, cin = v.dead ? 0 : v.climb;
    const sh = Math.sin(v.h), ch = Math.cos(v.h);
    let fwd = v.vx * sh + v.vz * ch, lat = v.vx * ch - v.vz * sh;
    const air = !v.onGround;
    // attitude: lean forward to go, back to stop; bank into turns
    const pT = air ? fin * T.maxPitch : 0;
    const rT = air ? tin * T.maxRoll * clamp(Math.abs(fwd) / 22, 0.3, 1) : 0;
    v.pitchA = damp(v.pitchA, pT, 2.4, dt); v.rollA = damp(v.rollA, rT, 2.6, dt);
    // pedals: turn on the spot, or a coordinated turn at speed
    const yawT = -tin * T.yawRate * (air ? 1 : lift > 0.6 ? 0.35 : 0);
    v.yawRate = damp(v.yawRate, v.dead ? v.yawRate : yawT, 3.2, dt);
    if (v.dead && air) v.yawRate = damp(v.yawRate, 3.6, 0.8, dt);
    v.h = wrapAngle(v.h + v.yawRate * dt);
    v.w = v.yawRate;
    // the lean pushes it along; drag holds it to its top speed; sideways drift dies out (faster when banked)
    const kd = GRAV * Math.tan(T.maxPitch) * 1.6 / T.vmax;
    if (air) {
      fwd += (GRAV * Math.tan(v.pitchA) * 1.6 * lift - kd * fwd) * dt;
      lat *= Math.exp(-dt * (0.9 + Math.abs(v.rollA) * 3.2));
    } else {
      // on its wheels or skids: it can creep along on the wheels, skids stay put
      const grip = v.model.skids ? 4.5 : 2.2;
      fwd *= Math.exp(-dt * grip); lat *= Math.exp(-dt * 5);
      if (!v.model.skids && lift > 0.5 && Math.abs(fin) > 0.1) fwd += fin * 2.4 * dt;
    }
    const sh2 = Math.sin(v.h), ch2 = Math.cos(v.h);
    v.vx = fwd * sh2 + lat * ch2; v.vz = fwd * ch2 - lat * sh2;
    // the collective: climb and descend at the type's rates, hold height in between; short of lift it settles
    const vyCmd = cin > 0 ? cin * T.climb : cin * T.sink;
    v.vy += ((vyCmd - v.vy) * 2.4 * lift - GRAV * (1 - lift) * (air ? 1 : 0)) * dt;
    if (v.y > 520 && v.vy > 0) v.vy *= Math.exp(-dt * 4);
    if (!air && v.vy < 0) v.vy = 0;
    v.x += v.vx * dt; v.z += v.vz * dt; v.y += v.vy * dt;
    // touching down: hard landings hurt, a wreck hitting the ground goes up
    const f = v.floorY;
    if (v.y <= f) {
      const hit = -v.vy;
      v.y = f;
      if (air) {
        if (v.dead) { if (!v.wreckLanded) { v.wreckLanded = true; Game.blast(v.x, f + 1, v.z, 9, 1, null, v); FX.explosion(v.x, f + 1, v.z); } }
        else {
          const tilt = Math.abs(v.pitchA) + Math.abs(v.rollA);
          const harm = Math.max(0, hit - 4.5) ** 2 * 9 + Math.max(0, tilt - 0.45) * Math.hypot(fwd, lat) * 30;
          if (harm > 0) { v.damage(harm, null); FX.dust(v.x, f, v.z, 16); Audio.hit(Math.min(1, hit / 12), v.x, v.z); if (v.isPlayer) FX.shake = Math.max(FX.shake, Math.min(0.7, hit / 18)); }
          if (hit > 15) v.explode();
        }
      }
      v.onGround = true; v.vy = Math.max(0, v.vy);
    } else if (v.y > f + 0.06) v.onGround = false;
    // downwash: dust off the ground under a working rotor
    if (v.spool > 0.7 && v.y - f < 14 && Math.random() < 0.25 * v.spool) { const a = rand(0, TAU), r = rand(2, T.rotorR); FX.dust(v.x + Math.cos(a) * r, f + 0.1, v.z + Math.sin(a) * r, 2); }
    // rotor tips: catching a wall or a tree chops the blades
    v.strikeT -= dt;
    if (v.spool > 0.2 && v.strikeT <= 0 && v.rotors.length) {
      v.strikeT = 0.05;
      for (const ro of v.rotors) {
        if (ro.R.axis) continue;
        const [px, py, pz] = ro.R.p, rr = ro.R.r * 0.94;
        const cy = v.y + py, [cx, cz] = v.local(px, pz);
        for (let k = 0; k < 8; k++) {
          const a = v.h + k / 8 * TAU, x = cx + Math.sin(a) * rr, z = cz + Math.cos(a) * rr;
          const c = this.solidAt(x, cy, z);
          if (!c) continue;
          const nx = cx - x, nz = cz - z, nl = Math.hypot(nx, nz) || 1;
          v.vx += nx / nl * 3.5; v.vz += nz / nl * 3.5; v.vx *= 0.6; v.vz *= 0.6;
          v.damage(70 + Math.hypot(v.vx, v.vz) * 12, null);
          FX.sparks(x, cy, z, 14); Audio.hit(0.9, x, z);
          if (v.isPlayer) FX.shake = Math.max(FX.shake, 0.5);
          if (c.kind === 'lamp' && c.ref) breakLamp(c.ref, v.vx, v.vz);
          v.strikeT = 0.35;
          break;
        }
      }
    }
  },
  // (V175: the floats' drag on the water: a hump as they climb onto the step, less once they're planing; throttle
  // off and they settle back in and plough, which is what stops her after a landing)
  floatDrag(sp, thr) { return 0.5 + 1.4 * Math.exp(-(((sp - 11) / 7) ** 2)) + sp * 0.02 + (thr < 0.2 && sp > 3 ? 1.2 : 0); },
  // ---------- the jet ----------
  jet(v, T, dt) {
    const pilot = (v.driver || v.ai) && !v.dead;
    v.spool = clamp(v.spool + (pilot ? dt / 3 : -dt / 6), 0, 1);
    if (pilot && !v.ai) v.thr = clamp(v.thr + v.throttle * dt * 0.55, 0, 1);
    else if (!pilot) v.thr = Math.max(0, v.thr - dt * 0.4);
    const ab = pilot && v.boost && v.thr > 0.85 && !T.prop;
    v.ab = ab;
    const thrust = v.spool * (v.thr * T.thrust + (ab ? T.thrust * 0.6 : 0));
    const drag = T.thrust * 1.6 / (T.vmax * T.vmax);
    let sp = v.airSpeed;
    const air = !v.onGround;
    // (on the water the floats drag, more the faster they go; on land they just scrape)
    const brake = v.handbrake && !air ? (T.floats ? 1.5 : 9) : 0, rolling = air ? 0 : T.floats ? (v.onWater ? this.floatDrag(Math.abs(sp), v.thr) : 5) : 0.35;
    sp += (thrust - drag * sp * sp * (v.handbrake && air ? 3 : 1) - GRAV * Math.sin(v.fp) * (air ? 1 : 0) - brake - rolling * Math.sign(sp)) * dt;
    if (!air) sp = Math.max(0, sp);
    sp = Math.max(-2, sp);
    const auth = clamp(Math.abs(sp) / (T.authV || 95), 0.12, 1) * T.turnRate;
    if (air && !v.dead) {
      const eH = wrapAngle(v.hD - v.h), eP = clamp(v.pD, -1.35, 1.35) - v.fp;
      const yr = clamp(eH * 2.4, -auth, auth), pr = clamp(eP * 2.4, -auth, auth);
      v.h = wrapAngle(v.h + yr * dt); v.fp = clamp(v.fp + pr * dt, -1.45, 1.45);
      v.w = yr;
      // short of flying speed the nose drops and it sinks
      if (sp < T.stall) v.fp = Math.max(-1.2, v.fp - (1 - sp / T.stall) * 0.9 * dt);
      // bank into the turn; A/D roll it right round
      v.rollX += v.steer * 3.6 * dt;
      if (Math.abs(v.steer) < 0.1) v.rollX = damp(v.rollX, Math.round(v.rollX / TAU) * TAU, 3, dt);
      v.rollA = damp(v.rollA, clamp(-yr / Math.max(auth, 0.2) * 1.15, -1.25, 1.25), 3.5, dt) ;
      v.pitchA = -v.fp - clamp((T.stall * 1.5 - sp) / T.stall, 0, 1) * 0.12;
    } else if (v.dead) {
      v.fp = Math.max(-1.3, v.fp - dt * 0.6); v.rollA += dt * 1.5; v.pitchA = -v.fp;
    } else {
      // rolling: the nose wheel steers toward where you look (gently once it is going fast); past rotation
      // speed, look up and it lifts off
      // (V175: the floatplane's water rudder: A and D steer it too)
      const eH = T.floats && Math.abs(v.steer) > 0.1 ? -v.steer * 0.9 : wrapAngle(v.hD - v.h), rate = sp < 25 ? 0.75 : T.floats ? 0.2 : 0.1;
      const yr = clamp(eH * 1.6, -rate, rate); v.h = wrapAngle(v.h + yr * dt); v.w = yr;
      if (sp > T.rotate && v.pD > 0.03) v.fp = Math.min(v.pD, 0.2, v.fp + 0.22 * dt); else v.fp = 0;
      v.rollA = damp(v.rollA, 0, 6, dt); v.rollX = 0;
      v.pitchA = damp(v.pitchA, -v.fp, 6, dt);
    }
    v.airSpeed = sp;
    const cp = Math.cos(v.fp);
    v.vx = Math.sin(v.h) * cp * sp; v.vz = Math.cos(v.h) * cp * sp; v.vy = Math.sin(v.fp) * sp;
    v.x += v.vx * dt; v.z += v.vz * dt; v.y += v.vy * dt;
    // the gear: down near the ground at landing speeds, up otherwise
    const alt = v.y - v.floorY;
    v.gearDown = !air || (alt < 90 && sp < 115);
    const f = v.floorY;
    if (v.y <= f) {
      if (air) {
        const vs = Math.max(0, -v.vy), roll = Math.abs(v.rollA + v.rollX % TAU);
        // (a floatplane: on the water it wants it gentle and level, and not too fast; on land, the floats take a
        // slow belly landing and not much more)
        const bad = T.floats ? (vs > 6 || (sp > 15 && (v.fp < -0.3 || roll > 0.7)) || sp > (v.onWater ? 60 : 30)) : (!v.gearDown || vs > 7 || v.fp < -0.22 || roll > 0.6 || sp > 125);
        v.touchVS = vs; v.touchT = Game.time; v.touchWater = !!v.onWater;
        if (v.dead || bad) {
          v.y = f;
          if (!v.dead) v.explode();
          if (!v.wreckLanded) { v.wreckLanded = true; Game.blast(v.x, f + 1, v.z, 12, 1.2, v.isPlayer ? Player : null, v); }
          v.airSpeed *= 0.2; v.fp = 0;
        } else if (T.floats) {
          v.fp = 0; v.vy = 0;
          if (v.onWater) { FX.splash(v.x, f + 0.2, v.z, 1.2 + vs * 0.4); Audio.splash(v.x, v.z, 0.6 + vs * 0.2); }
          else { FX.sparks(v.x, f + 0.3, v.z, 10); Audio.hit(0.6, v.x, v.z); v.damage(sp * 10, null); }
        } else { v.fp = 0; v.vy = 0; FX.tire(v.x, f, v.z); Audio.hit(0.35, v.x, v.z); }
      }
      v.y = f; v.onGround = true; if (v.fp < 0) v.fp = 0;
    } else if (v.y > f + 0.08) v.onGround = false;
    // keep inside the map: past the edge it turns for home
    // (V175: a box round all of it, the islands and the open sea to the south included)
    const cx = 700, cz = 1500, out = v.x < -1500 || v.x > 3000 || v.z < -900 || v.z > 3900;
    if (out && air) { v.hD = Math.atan2(cx - v.x, cz - v.z); if (v.isPlayer && (!v.edgeT || Game.time - v.edgeT > 6)) { v.edgeT = Game.time; HUD.toast('Leaving the area: turning back'); } v.forceH = true; }
    else v.forceH = false;
    // V175: the floatplane: its engine note (the engine sound reads rpm and gas) and spray off the floats on the water
    if (T.prop) {
      v.rpm = v.spool * (700 + v.thr * 2000); v.gas = v.thr; v.gear = 1;
      if (v.onWater && !air && Math.abs(sp) > 3 && FX.smokeSys) {
        const ws = v.floorY + 0.22, k = Math.min(1, Math.abs(sp) / 24), bx = -Math.sin(v.h), bz = -Math.cos(v.h);
        const n = Math.random() < dt * 40 ? 1 + (k * 3 | 0) : 0;
        for (let i = 0; i < n; i++) for (const sd of [1, -1]) {
          const [sx, sz] = v.local(sd * rand(1.0, 1.45), rand(-2.2, 1.5) * (1 - k * 0.5)), up = rand(0.8, 2.4) * (0.3 + k), back = rand(1, 3) * k;
          FX.smokeSys.emit(sx, ws + 0.08, sz, bx * back + sd * rand(0.3, 1.2) * Math.cos(v.h), up, bz * back - sd * rand(0.3, 1.2) * Math.sin(v.h), rand(0.35, 0.7), 0.07, 0.28, 0.95, 0.97, 1, 0.5, 1, 9);
        }
        if (Math.random() < 3 * dt) { const [fx2, fz2] = v.local(rand(-1.3, 1.3), -4 - rand(0, 3)); FX.smokeSys.emit(fx2, ws + 0.03, fz2, 0, 0.05, 0, rand(1.2, 2), 0.3, 0.9, 0.96, 0.98, 1, 0.35, 1, 0); }
      }
    }
    // afterburner flame and the heat shimmer of the exhaust
    if (v.ab && v.model.nozzle && Math.random() < 0.6) { const n = v.model.nozzle; const [x, z] = v.local(n[0], n[2] - 0.8); FX.fire(x, v.y + n[1], z, 0.6); }
  },
  // walls and towers: a soft bump at low speed, a crash at high speed
  collide(v, T, sp0) {
    const sh = Math.sin(v.h), ch = Math.cos(v.h), st = Vehicles._st;
    const yb = v.y + 0.35, yt = v.y + (v.model.roofY || 2.5);
    let worst = 0;
    for (let i = 0; i < v.cOff.length; i++) {
      const off = T.mo + v.cOff[i];
      st.x = v.x + sh * off; st.z = v.z + ch * off;
      if (!resolveCircle(st, v.cr, yb, null, yt)) continue;
      const pl = Math.hypot(st.px, st.pz);
      if (pl < 1e-6) continue;
      const nx = st.px / pl, nz = st.pz / pl;
      v.x += st.px; v.z += st.pz;
      const vn = v.vx * nx + v.vz * nz;
      if (vn < 0) {
        v.vx -= vn * nx * 1.3; v.vz -= vn * nz * 1.3;
        worst = Math.max(worst, -vn);
        if (T.air === 'jet') v.airSpeed *= 0.5;
      }
    }
    if (worst > 3) {
      FX.sparks(v.x, v.y + 1, v.z, Math.min(20, worst | 0)); Audio.hit(Math.min(1, worst / 20), v.x, v.z);
      v.damage(worst * worst * (T.air === 'jet' ? 8 : 5), null);
      if (v.isPlayer) FX.shake = Math.max(FX.shake, Math.min(0.8, worst / 25));
      if (worst > (T.air === 'jet' ? 30 : 22) && !v.dead) v.explode();
    }
    void sp0;
  },
  // ---------- every frame: rotors, lights, the gear ----------
  sync(v, dt) {
    const T = v.t, g = v.group;
    g.position.set(v.x, v.y, v.z);
    g.rotation.set(v.pitchA, v.h, v.rollA + (v.rollX || 0), 'YXZ');
    v.body.position.y = 0; v.body.rotation.set(0, 0, 0);
    v.slope = v.pitchA;
    if (v.turret) {
      v.turret.rotation.y = v.turretYaw; v.gunG.rotation.x = -v.gunPitch;
      v.recoil = Math.max(0, v.recoil - dt * 1.6); v.gunBarrel.position.z = -v.recoil;
    }
    g.updateMatrixWorld();
    // rotors: up to speed over a few seconds; the blur disc fades in as the blades smear
    const rpm = v.spool * (T.air === 'heli' ? 28 : T.prop ? 26 + 30 * v.thr : 0);
    v.rotorA = (v.rotorA + rpm * dt) % (TAU * 1000);
    for (const ro of v.rotors) {
      const k = ro.R.axis ? 4.6 : 1;
      ro.spin.rotation.y = v.rotorA * k * ro.R.dir;
      ro.disc.material.opacity = clamp((v.spool - 0.35) / 0.65, 0, 1) * (ro.R.axis ? 0.22 : 0.14);
      ro.disc.visible = v.spool > 0.36;
    }
    if (v.gearMesh) { v.gearT = damp(v.gearT === undefined ? 1 : v.gearT, v.gearDown ? 1 : 0, 2.5, dt); v.gearMesh.visible = v.gearT > 0.08; v.gearMesh.scale.y = Math.max(0.05, v.gearT); v.gearMesh.position.y = (1 - v.gearT) * 0.9; }
    // lights: steady navigation lights when powered, the beacon flashing, the afterburner glow
    const on = !v.dead && v.spool > 0.05, t = Game.time + (v.id % 5) * 0.21;
    const L = v.airL || (v.airL = {});
    const setL = (name, val, r, gg, b) => { if (L[name] === val) return; L[name] = val; v.setLightGroup(name, r, gg, b); };
    setL('navR', on ? 1 : 0, on ? 2.4 : 0.25, on ? 0.12 : 0.02, on ? 0.08 : 0.02);
    setL('navG', on ? 1 : 0, on ? 0.15 : 0.02, on ? 2.4 : 0.25, on ? 0.5 : 0.05);
    setL('navW', on ? 1 : 0, on ? 2.2 : 0.3, on ? 2.2 : 0.3, on ? 2.1 : 0.3);
    const bk = on && (t * 1.3) % 1 < 0.12 ? 1 : 0;
    setL('beacon', bk, bk ? 3.2 : 0.3, bk ? 0.25 : 0.03, bk ? 0.15 : 0.02);
    const land = on && Time.night > 0.3 && (v.y - v.floorY < 60) ? 1 : 0;
    setL('land', land, land ? 2.8 : 0.4, land ? 2.7 : 0.4, land ? 2.4 : 0.36);
    if (v.model.lightParts.ab) { const a = v.ab ? 2 : on && v.thr > 0.5 ? 1 : 0; setL('ab', a, [0.08, 1.2, 3.6][a], [0.04, 0.55, 1.9][a], [0.03, 0.25, 0.9][a]); }
  },
  // ---------- the player at the controls ----------
  control(v, dt, hold) {
    const S = Input.state, T = v.t;
    if (T.air === 'heli') {
      v.climb = hold ? 0 : (S.handbrake ? 1 : 0) - (S.boost ? 1 : 0);
    } else if (!v.forceH) {
      // the fighter flies toward the point under the crosshair, far ahead
      camera.getWorldDirection(_airF);
      const cp = camera.position;
      const px = cp.x + _airF.x * 900 - v.x, py = cp.y + _airF.y * 900 - (v.y + 1.6), pz = cp.z + _airF.z * 900 - v.z;
      v.hD = Math.atan2(px, pz); v.pD = Math.atan2(py, Math.hypot(px, pz));
    }
    if (hold || v.dead) return;
    v.wpnT = Math.max(0, (v.wpnT || 0) - dt); v.wpn2T = Math.max(0, (v.wpn2T || 0) - dt);
    const alt = S.aim && !v.wasAlt;
    v.wasAlt = S.aim;
    if (T.rockets && alt && v.wpn2T <= 0 && v.spool > 0.8) { v.wpn2T = 0.45; this.rockets(v, true); }
    if (T.air === 'jet' && !T.civ) {
      if (S.fire && v.wpnT <= 0 && v.spool > 0.8) { v.wpnT = 0.055; this.cannon(v, true); }
      if (alt && v.wpn2T <= 0 && v.spool > 0.8) { v.wpn2T = 1.1; this.missile(v, true); }
    }
  },
  // a pair of rockets from the pods, straight at the crosshair
  rockets(v, byPlayer) {
    const A = Armor.aimPoint(v);
    for (const pd of v.model.pods || []) {
      const [x, z] = v.local(pd[0], pd[2]); const y = v.y + pd[1];
      const dx = A.x - x, dy = A.y - y, dz = A.z - z, d = Math.hypot(dx, dy, dz) || 1;
      Armor.shells.push({ x, y, z, dx: dx / d, dy: dy / d, dz: dz / d, sp: 150, t: 0, kind: 'rocket', v, byPlayer, life: 4 });
      FX.muzzle(x, y, z, dx / d, dy / d, dz / d, 1.2); FX.smoke(x, y, z, 0.6, 0.6);
    }
    Audio.gunshot('shotgun', v.x, v.z, byPlayer);
    if (byPlayer) { Player.lastFiredAt = Game.time; Police.crime('shots', v.x, v.z); }
  },
  // the fighter's cannon: along the nose, a burst of tracers
  cannon(v, byPlayer) {
    const gp = v.model.guns[0];
    v.group.updateMatrixWorld();
    _airV.set(gp[0], gp[1], gp[2] + v.t.mo).applyMatrix4(v.group.matrixWorld);
    _airF.set(0, 0, 1).applyQuaternion(v.group.quaternion);
    const dx = _airF.x + rand(-0.006, 0.006), dy = _airF.y + rand(-0.006, 0.006), dz = _airF.z + rand(-0.006, 0.006), d = Math.hypot(dx, dy, dz);
    Armor.shells.push({ x: _airV.x, y: _airV.y, z: _airV.z, dx: dx / d, dy: dy / d, dz: dz / d, sp: 620 + v.airSpeed, t: 0, kind: 'cannon', v, byPlayer, life: 1.5 });
    FX.muzzle(_airV.x, _airV.y, _airV.z, dx / d, dy / d, dz / d, 1.0);
    if (Math.random() < 0.5) Audio.gunshot('smg', v.x, v.z, byPlayer);
    if (byPlayer) { Player.lastFiredAt = Game.time; if (Math.random() < 0.1) Police.crime('shots', v.x, v.z); }
  },
  // a missile that finds whatever is nearest the crosshair: a vehicle, a helicopter
  missile(v, byPlayer) {
    const rail = v.model.rails[(v.railK = ((v.railK || 0) + 1) % v.model.rails.length)];
    const [x, z] = v.local(rail[0], rail[2]); const y = v.y + rail[1];
    camera.getWorldDirection(_airF);
    let best = null, bs = 0.93;
    const consider = (tx, ty, tz, obj) => {
      const dx = tx - camera.position.x, dy = ty - camera.position.y, dz = tz - camera.position.z, d = Math.hypot(dx, dy, dz);
      if (d < 30 || d > 1200) return;
      const c = (dx * _airF.x + dy * _airF.y + dz * _airF.z) / d;
      if (c > bs) { bs = c; best = obj; }
    };
    for (const o of Vehicles.list) if (o !== v && !o.dead && !o.removed) consider(o.cx, o.y + 1, o.cz, o);
    for (const h of Heli.list) if (!h.dead) consider(h.x, h.y + 1.5, h.z, { heli: h });
    const f = _airF.clone();
    Armor.shells.push({ x, y, z, dx: f.x, dy: f.y, dz: f.z, sp: Math.max(140, v.airSpeed + 90), t: 0, kind: 'missile', v, byPlayer, life: 7, target: best });
    FX.smoke(x, y, z, 0.8, 0.8);
    Audio.gunshot('marksman', v.x, v.z, byPlayer);
    if (best && byPlayer) HUD.toast(best.heli ? 'Missile away: locked on the helicopter' : `Missile away: locked on the ${best.t.name}`);
    if (byPlayer) { Player.lastFiredAt = Game.time; Police.crime('shots', v.x, v.z); }
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].removed) this.list.splice(i, 1);
  },
};

// ---------- the parachute ----------
// a ribbed canopy on its lines, over the player until they touch down
const Chute = {
  build() {
    const g = new THREE.Group();
    const dome = new THREE.SphereGeometry(4.4, 20, 7, 0, TAU, 0, 0.95);
    const pos = dome.attributes.position, cols = [];
    for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)); const k = Math.floor((a + Math.PI) / TAU * 10) % 2; cols.push(...(k ? [0.42, 0.45, 0.32] : [0.86, 0.84, 0.76])); }
    dome.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = new THREE.Mesh(dome, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
    m.scale.set(1, 0.5, 0.78); m.position.y = 5.6; m.castShadow = true;
    g.add(m);
    const lp = [];
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r = 4.4 * Math.sin(0.95); lp.push(Math.cos(a) * r, 5.6 + 4.4 * Math.cos(0.95) * 0.5, Math.sin(a) * r * 0.78, 0, 1.75, 0); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2a26 })));
    g.visible = false;
    scene.add(g);
    return g;
  },
  open(P) {
    if (!this.g) this.g = this.build();
    P.chute = true; this.g.visible = true; this.t = 0;
    Audio.hit(0.4, P.x, P.z);
  },
  close(P) { P.chute = false; P.chuteOK = false; if (this.g) this.g.visible = false; },
  update(dt) {
    const P = Player;
    if (!this.g || !P.chute) return;
    this.t += dt;
    const k = Math.min(1, this.t * 2.5);
    this.g.position.set(P.x, P.y, P.z);
    this.g.rotation.set(Math.sin(this.t * 0.9) * 0.05 + P.vz * 0.01, P.h, -P.vx * 0.01);
    this.g.scale.setScalar(0.3 + 0.7 * k);
    P.anim.air = 1;
  },
};

// ---------- the city bus ----------
// a low-floor bus: a long rounded box with a band of side windows, two doors on the right, the destination
// sign over a big windshield, the air conditioning on the roof; white with the transit line's blue skirt
function buildBusModel(key) {
  if (CarModels[key]) return CarModels[key];
  const T = VTYPES[key], L2 = T.L / 2, Wh = T.Wd / 2;
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder();
  const white = C(0xffffff), dark = C(0x1c1d1b), black = C(0x0e0f10), blue = C(0x1d4a7a), metal = C(0x8a8e92);
  const lightParts = {};
  const light = (name, x0, x1, y0, y1, z0, z1, col) => { const st = lit.p.length / 3; lit.box(x0, x1, y0, y1, z0, z1, col, true); (lightParts[name] = lightParts[name] || []).push([st, lit.p.length / 3]); };
  const S = [
    { z: -L2, w: Wh - 0.08, y0: 0.5, y1: 2.98, e: 5, eb: 7, wt: 0.94 }, { z: -L2 + 0.14, w: Wh, y0: 0.36, y1: 3.08, e: 6, eb: 8, wt: 0.95 },
    { z: L2 - 0.3, w: Wh, y0: 0.34, y1: 3.1, e: 6, eb: 8, wt: 0.95 }, { z: L2 - 0.08, w: Wh - 0.04, y0: 0.38, y1: 3.04, e: 5.5, eb: 7, wt: 0.94 }, { z: L2, w: Wh - 0.14, y0: 0.5, y1: 2.9, e: 4.5, eb: 6, wt: 0.93 },
  ];
  // windows: a band down both sides with pillars, the doors on the right, the windshield, the rear window
  const doors = [[L2 - 1.55, L2 - 0.45], [-0.35, 0.95]];
  const inDoor = z => doors.some(([a, b]) => z > a && z < b);
  const pillar = z => { const u = ((z + L2 - 0.6) % 1.62 + 1.62) % 1.62; return u < 0.12; };
  const part = (z, x, y) => {
    if (z > L2 - 0.2) return y > 0.95 && y < 2.62 && Math.abs(x) < Wh - 0.12 ? 'g' : 'p';
    if (z < -L2 + 0.1) return y > 1.95 && y < 2.7 && Math.abs(x) < Wh - 0.25 ? 'g' : 'p';
    if (y > 1.22 && y < 2.62 && Math.abs(x) > Wh - 0.2) { if (x < 0 && inDoor(z)) return 'g'; return pillar(z) ? 'd' : 'g'; }
    if (x < 0 && inDoor(z) && y > 0.42 && y < 2.62 && Math.abs(x) > Wh - 0.2) return 'g';
    return 'p';
  };
  // more rings along the length so the window band follows the pillars and the doors
  const zs = [];
  for (let z = -L2 + 0.14 + 0.3; z < L2 - 0.3; z += 0.27) zs.push(z);
  const secs = [S[0], S[1], ...zs.map(z => Object.assign({}, S[2], { z })), S[2], S[3], S[4]];
  const rings = airLoft(G, secs, 28, part, (x, y, z) => (y < 0.98 ? blue : y > 2.66 && y < 2.74 ? blue : white));
  // the doors' dark edges and their rubber seams; the wheel arches; bumpers; mirrors on their arms
  for (const [a, b] of doors) {
    const x = -Wh - 0.004;
    airBox(G.d, x - 0.01, x + 0.01, 0.4, 2.64, a - 0.04, a + 0.04, black); airBox(G.d, x - 0.01, x + 0.01, 0.4, 2.64, b - 0.04, b + 0.04, black);
    airBox(G.d, x - 0.01, x + 0.01, 2.6, 2.66, a, b, black); airBox(G.d, x - 0.012, x + 0.012, 0.4, 2.62, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, black);
  }
  const axF = L2 - T.ohF, axR = -(L2 - T.ohR);
  for (const az of [axF, axR]) for (const sd of [1, -1]) { airBox(G.d, sd * Wh - 0.02, sd * Wh + 0.02, 0.34, 1.12, az - 0.62, az + 0.62, dark); }
  airBox(G.d, -Wh + 0.05, Wh - 0.05, 0.3, 0.62, L2 - 0.02, L2 + 0.1, dark); airBox(G.d, -Wh + 0.05, Wh - 0.05, 0.3, 0.62, -L2 - 0.1, -L2 + 0.02, dark);
  for (const sd of [1, -1]) { const x0 = sd * (Wh + 0.05), x1 = sd * (Wh + 0.35); airBox(G.d, Math.min(x0, x1), Math.max(x0, x1), 2.62, 2.66, L2 - 0.2, L2 - 0.15, black); airBox(G.d, sd * (Wh + 0.3) - 0.05, sd * (Wh + 0.3) + 0.05, 2.0, 2.66, L2 - 0.12, L2 + 0.02, black); }
  // roof: the air conditioning pod and a hatch
  airBox(G.p, -0.95, 0.95, 3.08, 3.36, -3.2, -0.2, white); airBox(G.d, -0.5, 0.5, 3.36, 3.38, -2.6, -0.8, C(0x3a3c40)); airBox(G.p, -0.45, 0.45, 3.08, 3.16, 1.6, 2.4, white);
  // the destination sign over the windshield and in the first side window
  airBox(G.d, -Wh + 0.25, Wh - 0.25, 2.64, 2.98, L2 - 0.06, L2 + 0.005, black);
  // the windshield and the rear window over a dark inside; the passenger saloon behind the driver is dark
  // through the side glass (the seats and standees are left to the imagination)
  airQuad(G.d, [-Wh + 0.16, 0.95, L2 + 0.004], [Wh - 0.16, 0.95, L2 + 0.004], [Wh - 0.16, 2.6, L2 + 0.004], [-Wh + 0.16, 2.6, L2 + 0.004], C(0x15171a), [0, 0, 1]);
  airQuad(G.g, [-Wh + 0.16, 0.95, L2 + 0.012], [Wh - 0.16, 0.95, L2 + 0.012], [Wh - 0.16, 2.6, L2 + 0.012], [-Wh + 0.16, 2.6, L2 + 0.012], white, [0, 0, 1]);
  airQuad(G.d, [Wh - 0.3, 1.95, -L2 - 0.004], [-Wh + 0.3, 1.95, -L2 - 0.004], [-Wh + 0.3, 2.7, -L2 - 0.004], [Wh - 0.3, 2.7, -L2 - 0.004], C(0x15171a), [0, 0, -1]);
  airQuad(G.g, [Wh - 0.3, 1.95, -L2 - 0.012], [-Wh + 0.3, 1.95, -L2 - 0.012], [-Wh + 0.3, 2.7, -L2 - 0.012], [Wh - 0.3, 2.7, -L2 - 0.012], white, [0, 0, -1]);
  airBox(G.d, -Wh + 0.06, Wh - 0.06, 0.45, 2.95, -L2 + 0.25, L2 - 2.1, C(0x17191c));
  // lights: headlights low in the corners, indicators, tail lights in tall clusters, the reversing light
  for (const sd of [1, -1]) {
    light('head', sd * (Wh - 0.45) - 0.18, sd * (Wh - 0.45) + 0.18, 0.66, 0.84, L2 - 0.02, L2 + 0.03, C(0xfff4d0));
    light('drl', sd * (Wh - 0.45) - 0.18, sd * (Wh - 0.45) + 0.18, 0.86, 0.9, L2 - 0.02, L2 + 0.03, C(0xffffff));
    light(sd > 0 ? 'indL' : 'indR', sd * (Wh - 0.18) - 0.07, sd * (Wh - 0.18) + 0.07, 0.66, 0.84, L2 - 0.03, L2 + 0.02, C(0xffa020));
    light('tail', sd * (Wh - 0.25) - 0.12, sd * (Wh - 0.25) + 0.12, 0.7, 1.6, -L2 - 0.03, -L2 + 0.02, C(0xff2a20));
    light(sd > 0 ? 'indL' : 'indR', sd * (Wh - 0.25) - 0.12, sd * (Wh - 0.25) + 0.12, 1.62, 1.8, -L2 - 0.03, -L2 + 0.02, C(0xffa020));
  }
  light('rev', -0.2, 0.2, 0.7, 0.82, -L2 - 0.03, -L2 + 0.02, C(0xffffff));
  // the line's name down both sides and the destination front and side (decals)
  const dec = new GeoBuilder();
  const put = (x, y0, y1, z0, z1, cell, sd) => {
    const uv = LiveryUV(cell), uB = sd > 0 ? uv[2] : uv[0], uF = sd > 0 ? uv[0] : uv[2];
    const a = [x, y0, z0], b = [x, y0, z1], c = [x, y1, z1], d = [x, y1, z0], n = [sd, 0, 0];
    const tri = (p, q, r, up, uq, ur) => { dec.p.push(...p, ...q, ...r); dec.n.push(...n, ...n, ...n); dec.c.push(1, 1, 1, 1, 1, 1, 1, 1, 1); dec.u.push(...up, ...uq, ...ur); };
    const A = [uB, uv[1]], B = [uF, uv[1]], Cc = [uF, uv[3]], D = [uB, uv[3]];
    if (sd > 0) { tri(a, c, b, A, Cc, B); tri(a, d, c, A, D, Cc); } else { tri(a, b, c, A, B, Cc); tri(a, c, d, A, Cc, D); }
  };
  for (const sd of [1, -1]) put(sd * (Wh + 0.008), 1.0, 1.18, -3.9, 0.3 - (sd < 0 ? 0 : 0), 'transit', sd);
  { const uv = LiveryUV('route'), z = L2 + 0.012, y0 = 2.68, y1 = 2.94, x0 = -Wh + 0.3, x1 = Wh - 0.3, n = [0, 0, 1];
    dec.p.push(x1, y0, z, x0, y0, z, x0, y1, z, x1, y0, z, x0, y1, z, x1, y1, z); for (let k = 0; k < 6; k++) dec.n.push(...n); for (let k = 0; k < 18; k++) dec.c.push(1);
    dec.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[1], uv[2], uv[3], uv[0], uv[3]); }
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const top = new Float32Array(25); for (let i = 0; i < 25; i++) top[i] = 3.1;
  const wx = Wh - T.tireW / 2 - 0.06;
  const model = {
    paint, glass: glassG, trim, lit: lit.build(), shadow: paint, lightParts, roofY: 3.1, top, decal: dec.build(), bars: [],
    turret: null, hideRider: false, boxes: [[-Wh, Wh, 0.34, 1.2, -L2, L2], [-Wh + 0.1, Wh - 0.1, 1.2, 2.62, -L2 + 0.2, L2 - 0.2]],
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: Wh, za: L2 - 0.6, zb: L2 - 1.8 },
    wheels: [[wx, T.wr, axF, 1, 1], [-wx, T.wr, axF, 1, -1], [wx, T.wr, axR, 0, 1], [-wx, T.wr, axR, 0, -1]],
    seat: [0.65, 0.95, L2 - 1.3], rim: 'steel', hiQ: false, busDoors: doors,
  };
  void rings; void metal; void white;
  CarModels[key] = model;
  return model;
}

// ---------- flying themselves: the post's training flights ----------
// a plan is a list of points: { x, y, z } in the air, { ground: true } to taxi, { land: true } to put down there,
// { takeoff: true } for the jet's run down the runway
Aircraft.autopilot = function (v, dt) {
  const ai = v.ai, T = v.t;
  if (v.dead) { ai.done = true; return; }
  const wp = ai.plan[ai.i];
  if (!wp) { ai.done = true; v.throttle = 0; v.steer = 0; v.climb = 0; v.handbrake = true; return; }
  const dx = wp.x - v.x, dz = wp.z - v.z, d = Math.hypot(dx, dz);
  const want = Math.atan2(dx, dz), err = wrapAngle(want - v.h);
  if (T.air === 'heli') {
    if (v.spool < 0.97) { v.throttle = 0; v.steer = 0; v.climb = 0; return; }
    const fwd = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h);
    const agl = v.y - v.floorY;
    if (wp.land) {
      // come in slowly, stop over the spot, settle straight down
      const over = d < 2.5;
      v.climb = over ? (fwd > 2 ? 0 : -clamp(agl / 10, 0.14, 0.55)) : clamp(((wp.y || v.floorY + 18) - v.y) / 8, -0.6, 0.6);
      v.steer = d > 4 ? clamp(-err * 1.4, -1, 1) : 0;
      const vT = over ? 0 : Math.min(T.vmax * 0.55, d * 0.3);
      v.throttle = clamp((Math.abs(err) < 0.6 || d < 6 ? vT - fwd : -fwd) * 0.14, -1, 1);
      if (v.onGround && over) { ai.i++; v.climb = 0; v.throttle = 0; }
      return;
    }
    // climb out first, then go: turn toward the point, lean on, ease off coming in
    v.climb = clamp((wp.y - v.y) / 7, -1, 1);
    v.steer = clamp(-err * 1.5, -1, 1);
    const vT = agl < 15 ? 0 : Math.min(T.vmax * 0.72, 5 + d * 0.45);
    v.throttle = clamp((Math.abs(err) < 0.7 ? vT - fwd : -fwd * 0.5) * 0.12, -1, 1);
    if (d < 30) ai.i++;
    return;
  }
  // the jet
  const sp = v.airSpeed;
  const hold = (target) => { v.thr = clamp(v.thr + clamp((target - sp) * 0.08, -0.6, 0.6) * dt * 3, 0.05, 1); v.boost = target - sp > 25 && v.thr > 0.95; };
  v.handbrake = false;
  if (wp.ground) {
    v.hD = want; v.pD = 0;
    hold(Math.min(wp.sp || 9, d * 0.6 + 2));
    if (sp > (wp.sp || 9) + 3) v.handbrake = true;
    if (d < 6) ai.i++;
    return;
  }
  if (wp.takeoff) {
    v.hD = want; v.thr = 1; v.boost = true;
    v.pD = sp > T.rotate + 4 ? 0.16 : 0;
    if (!v.onGround && v.y - v.floorY > 40) ai.i++;
    return;
  }
  if (wp.land) {
    // final approach: line up, slow to landing speed, glide down; on the ground, brake to taxi speed
    if (v.onGround) { v.hD = want; v.pD = 0; v.thr = 0.05; v.boost = false; v.handbrake = sp > 9; if (sp < 10) ai.i++; return; }
    v.hD = want;
    const gs = Math.atan2(wp.y - v.y, Math.max(1, d));
    v.pD = clamp(gs, -0.12, 0.05);
    // the flare: level off just before the wheels touch
    if (v.y - v.floorY < 9) v.pD = Math.max(v.pD, -0.03);
    hold(T.stall + 16);
    return;
  }
  v.hD = want;
  v.pD = clamp(Math.atan2(wp.y - v.y, Math.max(1, d)), -0.3, 0.3);
  hold(wp.sp || 120);
  if (d < 140) ai.i++;
};
