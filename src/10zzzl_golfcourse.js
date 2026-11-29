// ============================================================
// V213: Cobalt Dunes Golf Club. A nine-hole country-club course out west, on the open flats between the freeway wall
// and the hills, north of Fort Arroyo's fence, with two holes running down the strip of grass between the fort and
// the hills. Par 35: seven par 4s and par 3s and one par 5 along the north wall, about 2,000 yards in all. Each hole
// has its tee box with markers and a sign (the hole, its par, its length in yards and metres), a mown fairway with
// light and dark stripes over the rough, a green with its flag and cup, bunkers, and on two holes a pond. A white
// clubhouse with a tiled roof and a veranda sits by the 1st tee and the 9th green, carts parked beside it, cart paths
// from green to tee. The land is picked when the game starts (the first place out of town where the whole layout
// lies on open, flat, free ground off the roads), and the backdrop's far-off houses that stood there are cleared.
// A shuttle stop on the verge outside the freeway wall (west of the city, level with the clubhouse) runs you to the
// clubhouse and back, free.
// Playing: E at the pro shop window, 7 in the morning till 7 at night, $100 for nine holes. Every shot is the driving
// range's swing (hold E, let go at the top of the meter for a full shot; you hit where you look) with the club you
// choose (Z and X, or 1 to 7: driver, 3 wood, 5, 7 and 9 irons, wedge, putter; it picks one for the distance), and
// the ball flies as it does at the range. Where it lands matters: the fairway lets it run, the rough grabs it and
// costs you distance on the next shot, the sand stops it dead and is hard to get out of (take the wedge), the green
// is quick; in the water it's a penalty stroke and a drop; out of bounds (the fort, the hills) it's stroke and
// distance. On the green the putter works like mini golf's: hold E, let go at the strength you want. Between shots
// you ride the cart to your ball (a dip to black). Hole out and it's the next tee; the scorecard keeps your strokes
// against par (birdie, par, bogey and so on). After the 9th: the card, your best round kept, cash for a round under
// par (and the hole-in-one pot), a post for a great round. Q twice walks off the course.
// Other golfers play a hole nearby (and shout "Fore!" now and then), and a groundskeeper rakes the bunkers.
// ============================================================
const LINKS = {
  name: 'Cobalt Dunes Golf Club', short: 'Cobalt Dunes', fee: 100, open: [7, 19], cup: 0.085, capture: 1.7,
  near: 320, far: 420, prize: 1000, prizeMax: 5000, ace: 2500,
  // (the layout below is drawn for this spot: the clubhouse's middle. The search tries the layout at other spots too)
  ref: { x: -404, z: 226 },
  // what's in bounds: the flats (x0, x1, z0, z1), the corner west of the fort's fence and the strip down it
  bounds: [[-374, -68, -54, 246], [-474, -374, 214, 246], [-475, -424, 214, 484]],
  // the backdrop's houses cleared from here (scenery with no collision: Backdrop.sprawl)
  clear: [-392, -66, -76, 162],
  house: { x0: -418, x1: -390, z0: 214, z1: 238 },
  shop: { x: -393, z: 209 },
  stop: { x: -26, z: 226 },
};
// the clubs: launch speed a + b × power (m/s), launch angle, spin, how much it bites on a green; full carries about
// 171, 153, 134, 121, 104 and 71 m (the range's driver is the first)
const LINKS_CLUBS = [
  { k: 'driver', name: 'Driver', a: 22, b: 46, la: 0.21, s: 50, bite: 0 },
  { k: 'wood', name: '3 wood', a: 20, b: 38, la: 0.24, s: 55, bite: 0.05 },
  { k: 'i5', name: '5 iron', a: 17, b: 31, la: 0.3, s: 60, bite: 0.1 },
  { k: 'i7', name: '7 iron', a: 15, b: 26, la: 0.36, s: 70, bite: 0.18 },
  { k: 'i9', name: '9 iron', a: 13, b: 21, la: 0.45, s: 80, bite: 0.26 },
  { k: 'wedge', name: 'Wedge', a: 9, b: 16, la: 0.6, s: 90, bite: 0.38 },
  { k: 'putter', name: 'Putter', putt: true },
];
// the lies: e (how much of the fall it bounces back), f (how much of its run it keeps on a bounce), d (how hard it
// slows rolling, m/s²), what's left of a full shot from it, the colour it's drawn in on the map of lies
const LINKS_LIE = {
  out: { e: 0.25, f: 0.4, d: 6, k: 1, col: [0, 0, 0] },
  rough: { e: 0.2, f: 0.32, d: 8.5, k: 0.86, col: [200, 0, 0] },
  fairway: { e: 0.3, f: 0.56, d: 3.4, k: 1, col: [0, 200, 0] },
  green: { e: 0.18, f: 0.6, d: 1.25, k: 1, col: [0, 0, 200] },
  fringe: { e: 0.24, f: 0.5, d: 3.0, k: 1, col: [200, 200, 0] },
  tee: { e: 0.3, f: 0.55, d: 3.2, k: 1, col: [0, 200, 200] },
  sand: { e: 0.02, f: 0.05, d: 24, k: 0.5, col: [200, 0, 200] },
  water: { e: 0, f: 0, d: 99, k: 0, col: [255, 255, 255] },
  path: { e: 0.45, f: 0.75, d: 2.6, k: 0.95, col: [110, 110, 110] },
};
const LINKS_LIES = Object.keys(LINKS_LIE);
// the holes, as drawn for the spot above: the tee, the bends, the green (its half-widths and turn), where the pin is,
// the fairway (from how far out from the tee, its width), the bunkers and ponds [x, z, half-width, half-depth, turn]
const LINKS_HOLES = [
  { par: 4, name: 'The Fort Line', tee: [-352, 232], bends: [], green: [-352, 14, 11, 10, 0.2], pin: [-349, 11], fw: [42, 24], sand: [[-367, 24, 4, 3, 0.4], [-338, 30, 4.6, 3, -0.5], [-337, 100, 6, 3, 0.1]], ponds: [] },
  { par: 5, name: 'North Wall', tee: [-366, -36], bends: [[-226, -22]], green: [-92, -30, 13, 10, -0.1], pin: [-88, -32], fw: [44, 26], sand: [[-196, -9, 7, 3, 0.2], [-280, -46, 6, 2.6, -0.2], [-77, -15, 5, 3, 0.6]], ponds: [[-135, -40, 14, 7.5, 0.15]] },
  { par: 4, name: 'Freeway Rise', tee: [-100, 4], bends: [], green: [-98, 222, 11, 12, 0], pin: [-96, 225], fw: [40, 24], sand: [[-80, 206, 4.5, 3.2, 0.3], [-117, 124, 6, 3, -0.15], [-114, 236, 4, 2.6, 0]], ponds: [] },
  { par: 3, name: 'The Moat', tee: [-148, 232], bends: [], green: [-150, 108, 11, 10, 0], pin: [-151, 106], fw: [92, 18], sand: [[-166, 98, 4, 3, 0.5], [-134, 96, 4, 2.6, -0.4]], ponds: [[-149, 136, 13, 7, 0]] },
  { par: 4, name: 'Long Acre', tee: [-200, 2], bends: [], green: [-202, 220, 12, 11, 0.1], pin: [-204, 223], fw: [40, 24], sand: [[-186, 128, 6, 3, 0.2], [-219, 206, 4.5, 3.2, -0.3], [-188, 232, 4.5, 2.6, 0.2]], ponds: [] },
  { par: 3, name: 'Short Cut', tee: [-252, 232], bends: [], green: [-252, 112, 11, 10, 0.3], pin: [-249, 114], fw: [70, 18], sand: [[-269, 120, 4.6, 3, 0.4], [-236, 102, 4, 3, -0.3], [-252, 128, 5, 2, 0]], ponds: [] },
  { par: 4, name: 'The Dogleg', tee: [-306, 4], bends: [[-306, 150]], green: [-300, 222, 12, 11, -0.2], pin: [-303, 224], fw: [40, 24], sand: [[-323, 156, 6, 3.4, 0.1], [-286, 210, 4, 3, 0.4]], ponds: [] },
  { par: 4, name: 'Fort Fence', tee: [-463, 226], bends: [], green: [-464, 448, 10, 12, 0], pin: [-462, 451], fw: [42, 20], sand: [[-471, 330, 2.6, 6, 0], [-450, 436, 3.6, 4, 0.2]], ponds: [] },
  { par: 4, name: 'Home', tee: [-437, 466], bends: [], green: [-436, 240, 10, 11, 0], pin: [-438, 238], fw: [42, 20], sand: [[-449, 252, 3, 4, 0], [-428, 360, 3, 6, 0]], ponds: [] },
];
const _lkV = new THREE.Vector3();
const Course = {
  site: null, H: null, round: null, built: false, npcs: [], keeper: null, noSpread: false,
  LIE: LINKS_LIE, CLUBS: LINKS_CLUBS,
  S() { return Save.d.links || (Save.d.links = { rounds: 0, best: 0, bestRel: null, aces: 0, earned: 0, birdies: 0 }); },
  isOpen() { const h = Time.hour; return h >= LINKS.open[0] && h < LINKS.open[1]; },
  par() { return LINKS_HOLES.reduce((a, h) => a + h.par, 0); },
  // ---------- where: the layout tried on the open ground out of town, nearest the city first ----------
  init() {
    const off = this.find();
    if (!off) return;
    const site = this.site = { dx: off.dx, dz: off.dz };
    const P = (p) => ({ x: p[0] + off.dx, z: p[1] + off.dz });
    this.H = LINKS_HOLES.map((h, i) => {
      const tee = P(h.tee), green = P(h.green), pin = P(h.pin), pts = [tee, ...h.bends.map(P), green];
      return { i, par: h.par, name: h.name, tee, green, pin, pts, len: 0, gr: [h.green[2], h.green[3], h.green[4]], fw: h.fw,
        sand: h.sand.map(s => ({ x: s[0] + off.dx, z: s[1] + off.dz, rx: s[2], rz: s[3], a: s[4] })), ponds: h.ponds.map(s => ({ x: s[0] + off.dx, z: s[1] + off.dz, rx: s[2], rz: s[3], a: s[4] })), y: groundHeight(pin.x, pin.z) };
    });
    for (const h of this.H) h.len = Math.round(this.pathLen(h));
    const B = LINKS.bounds.map(b => [b[0] + off.dx, b[1] + off.dx, b[2] + off.dz, b[3] + off.dz]);
    site.bounds = B;
    site.x0 = Math.min(...B.map(b => b[0])) - 4; site.x1 = Math.max(...B.map(b => b[1])) + 4; site.z0 = Math.min(...B.map(b => b[2])) - 4; site.z1 = Math.max(...B.map(b => b[3])) + 4;
    site.cx = (site.x0 + site.x1) / 2; site.cz = (site.z0 + site.z1) / 2;
    const hs = LINKS.house; site.house = { x0: hs.x0 + off.dx, x1: hs.x1 + off.dx, z0: hs.z0 + off.dz, z1: hs.z1 + off.dz };
    site.shop = { x: LINKS.shop.x + off.dx, z: LINKS.shop.z + off.dz };
    site.paths = this.paths();
    this.clearBackdrop();
    this.paint();
    this.build();
    this.ambience0();
    // (the club's swing at the range hands the course's shots to it)
    const hit0 = Golf.hit;
    Golf.hit = function (m, power, tgt, at) { if (m && m.course) return Course.strike(power, tgt, at); return hit0.call(this, m, power, tgt, at); };
    // (no blades of grass growing up through the fairways, the greens, the sand and the water)
    // (and no litter blowing about on it)
    if (typeof Litter !== 'undefined' && Litter.spawn) { const ls = Litter.spawn; Litter.spawn = function (it, ahead) { const r = ls.call(this, it, ahead); const S = Course.site; if (r && it.x > S.x0 - 6 && it.x < S.x1 + 6 && it.z > S.z0 - 6 && it.z < S.z1 + 6 && !(it.x > -421 + S.dx && it.z > 252 + S.dz)) { it.live = false; return false; } return r; }; }
    const gb = Grass.build;
    Grass.build = function () { gb.call(this); Course.grassMask(this); };
    if (Grass.cs) { Grass.cs = null; Grass.cx = 1e9; }
  },
  inBounds(x, z, m = 0) { const s = this.site; if (!s) return false; for (const b of s.bounds) if (x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m) return true; return false; },
  pathLen(h) { let L = 0; const pts = [h.tee, ...h.pts.slice(1, -1), h.pin]; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z); return L; },
  // is this a place the course can be: open, flat, nothing standing, off the road, no hill drawn over it, not the fort,
  // the Glades, the Ridge or the Mud Pit
  okAt(x, z, y0) {
    return !this.why(x, z, y0);
  },
  why(x, z, y0) {
    if ((typeof landAt === 'function' && landAt(x, z)) || (typeof inBay === 'function' && x > -HR && x < W + HR && z > -HR && z < H + HR + 40 && inBay(x, z))) return 'town';
    // (only where there's ground drawn out of town: the verges west and north of the grid)
    if (!(x > -500 && x < -HR - 4 && z > -500 && z < SEA_Z + HR) && !(z > -500 && z < -HR - 4 && x > -500 && x < QUAY_E)) return 'nothing';
    if (onRoad(x, z)) return 'road';
    if (!pointFree(x, z, 1.2)) return 'solid';
    const g = groundHeight(x, z);
    if (Math.abs(g - y0) > 1.2) return 'slope';
    if (waterSurfaceAt(x, z) > g - 0.05) return 'water';
    if (typeof hillHeight === 'function' && hillHeight(x, z) > g - 0.3) return 'hill';
    if ((typeof inBaseArea === 'function' && inBaseArea(x, z)) || (typeof nearGlades === 'function' && nearGlades(x, z, 30)) || (typeof nearRidge === 'function' && nearRidge(x, z, 10))) return 'base';
    if (d2(x, z, -460, 800) < 90 * 90) return 'mud';
    if ((typeof nearPalmKey === 'function' && nearPalmKey(x, z)) || (typeof nearPelican === 'function' && nearPelican(x, z, 40))) return 'island';
    return null;
  },
  // (what's wrong with the spot it was drawn for: for working on the layout)
  diag() {
    const R = LINKS.ref, y0 = groundHeight(R.x, R.z), out = [];
    for (const [x, z] of this.samples()) { const w = this.why(x, z, y0); if (w) out.push([Math.round(x), Math.round(z), w]); }
    return out;
  },
  // the points the layout needs: the clubhouse, then every green and tee, then along every fairway and round every
  // bunker and pond, then the bounds' corners
  samples() {
    if (this._smp) return this._smp;
    const s = [], h = LINKS.house;
    for (let x = h.x0; x <= h.x1; x += 7) for (let z = h.z0 - 8; z <= h.z1; z += 6) s.push([x, z]);
    for (const H of LINKS_HOLES) { s.push(H.green.slice(0, 2)); for (let a = 0; a < TAU; a += TAU / 6) s.push([H.green[0] + Math.cos(a) * H.green[2], H.green[1] + Math.sin(a) * H.green[3]]); }
    for (const H of LINKS_HOLES) s.push(H.tee.slice());
    for (const H of LINKS_HOLES) {
      const pts = [H.tee, ...H.bends, H.green];
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1], b = pts[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
        for (let t = 0; t <= L; t += 10) for (const o of [-H.fw[1] / 2 - 3, 0, H.fw[1] / 2 + 3]) s.push([a[0] + ux * t - uz * o, a[1] + uz * t + ux * o]);
      }
      for (const b of [...H.sand, ...H.ponds]) for (let a = 0; a < TAU; a += TAU / 6) s.push([b[0] + Math.cos(a) * b[2], b[1] + Math.sin(a) * b[3]]);
    }
    for (const b of LINKS.bounds) for (let x = b[0] + 2; x <= b[1] - 2; x += 24) for (let z = b[2] + 2; z <= b[3] - 2; z += 24) s.push([x, z]);
    return (this._smp = s);
  },
  find() {
    const smp = this.samples(), R = LINKS.ref;
    let best = null, bd = Infinity;
    const tryAt = (dx, dz) => {
      const y0 = groundHeight(R.x + dx, R.z + dz);
      for (const [x, z] of smp) if (!this.okAt(x + dx, z + dz, y0)) return false;
      return true;
    };
    // (the spot it was drawn for first; then out of town all round, in 20 m steps)
    if (tryAt(0, 0)) return { dx: 0, dz: 0 };
    for (let x = -1400; x <= 3200; x += 20) for (let z = -400; z <= 3300; z += 20) {
      const dx = x - R.x, dz = z - R.z, d = Math.hypot(x - 1200, z - 900);
      if (d >= bd || (typeof landAt === 'function' && landAt(x, z))) continue;
      if (tryAt(dx, dz)) { bd = d; best = { dx, dz }; }
    }
    return best;
  },
  // ---------- the backdrop's houses that stood here: their walls, roofs and palms taken away ----------
  clearBackdrop() {
    const [x0, x1, z0, z1] = LINKS.clear, dx = this.site.dx, dz = this.site.dz, X0 = x0 + dx, X1 = x1 + dx, Z0 = z0 + dz, Z1 = z1 + dz;
    const inR = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1;
    const roofKey = 'pbr-sproof';
    let gone = 0;
    for (const m of scene.children) {
      if (!m.isMesh || m.isInstancedMesh || !m.geometry) continue;
      const mat = m.material, isFacade = typeof Facade !== 'undefined' && mat === Facade.mat, isRoof = mat && mat.customProgramCacheKey && mat.customProgramCacheKey() === roofKey;
      if (!isFacade && !isRoof) continue;
      const g = m.geometry, pos = g.attributes.position;
      if (!pos || !pos.array) continue;
      const I = g.index, n = I ? I.count : pos.count;
      for (let t = 0; t < n; t += 3) {
        const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2;
        const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
        if (!inR(cx, cz)) continue;
        if (I) { I.setX(t + 1, a); I.setX(t + 2, a); } else { for (const v of [b, c]) pos.setXYZ(v, pos.getX(a), pos.getY(a), pos.getZ(a)); }
        gone++;
      }
      if (I) I.needsUpdate = true; else pos.needsUpdate = true;
    }
    // (the palms along their streets: each instance of each kind of tree standing in here, shrunk to nothing)
    if (typeof Flora !== 'undefined' && Flora.sets) {
      const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
      for (const m of Flora.sets) {
        if (!m.isInstancedMesh) continue;
        for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const e = M.elements; if (inR(e[12], e[14])) { Z.setPosition(e[12], -50, e[14]); m.setMatrixAt(i, Z); } }
        m.instanceMatrix.needsUpdate = true;
      }
      for (const t of City.trees) if (t.far && inR(t.x, t.z)) { t.can = null; t.gone = true; }
    }
    this.cleared = gone;
  },
  // the cart paths: from the clubhouse to the 1st tee, and from each green round to the next tee
  paths() {
    const H = this.H, s = this.site, L = [];
    const hx = (s.house.x0 + s.house.x1) / 2;
    L.push([{ x: s.house.x1 + 3, z: s.house.z0 - 4 }, { x: H[0].tee.x - 6, z: H[0].tee.z - 2 }]);
    for (let i = 0; i < H.length - 1; i++) {
      const g = H[i].green, t = H[i + 1].tee, gr = H[i].gr, a = Math.atan2(t.x - g.x, t.z - g.z);
      const p0 = { x: g.x + Math.sin(a) * (Math.max(gr[0], gr[1]) + 5), z: g.z + Math.cos(a) * (Math.max(gr[0], gr[1]) + 5) };
      const b = Math.atan2(g.x - t.x, g.z - t.z), p1 = { x: t.x + Math.sin(b) * 6 + Math.cos(b) * 5, z: t.z + Math.cos(b) * 6 - Math.sin(b) * 5 };
      // (from the 7th round behind the 1st tee and the clubhouse, along the fort's fence)
      if (i === 6) { const zf = s.house.z1 + 5; L.push([p0, { x: p0.x, z: zf }, { x: s.house.x0 - 4, z: zf }, p1]); continue; }
      L.push([p0, p1]);
    }
    L.push([{ x: H[8].green.x + 12, z: H[8].green.z - 6 }, { x: s.house.x0 - 2, z: s.house.z0 - 4 }]);
    void hx;
    return L;
  },
  // ---------- the course drawn: one picture of it, from above, over the ground; and the map of lies ----------
  paint() {
    const s = this.site, PX = 3, LX = 2, W = s.x1 - s.x0, D = s.z1 - s.z0;
    const cv = document.createElement('canvas'); cv.width = Math.ceil(W * PX); cv.height = Math.ceil(D * PX);
    const lc = document.createElement('canvas'); lc.width = Math.ceil(W * LX); lc.height = Math.ceil(D * LX);
    const g = cv.getContext('2d'), l = lc.getContext('2d');
    const lay = document.createElement('canvas'); lay.width = cv.width; lay.height = cv.height; const y = lay.getContext('2d');
    const world = (c, k) => c.setTransform(k, 0, 0, k, -s.x0 * k, -s.z0 * k);
    world(g, PX); world(l, LX); world(y, PX);
    const lieCol = (k) => { const c = LINKS_LIE[k].col; return `rgb(${c[0]},${c[1]},${c[2]})`; };
    // (shapes: an ellipse, a blob with a wavy edge, a thick line along a hole)
    const ell = (c, o, grow = 0) => { c.beginPath(); c.ellipse(o.x, o.z, o.rx + grow, o.rz + grow, o.a || 0, 0, TAU); };
    const blob = (c, o, seed, grow = 0) => {
      const R = mulberry32(seed); const k1 = R() * 6, k2 = R() * 6;
      c.beginPath();
      for (let i = 0; i <= 40; i++) { const t = i / 40 * TAU, w = 1 + 0.12 * Math.sin(3 * t + k1) + 0.07 * Math.sin(5 * t + k2), ca = Math.cos(o.a || 0), sa = Math.sin(o.a || 0), px = Math.cos(t) * (o.rx * w + grow), pz = Math.sin(t) * (o.rz * w + grow); const X = o.x + px * ca - pz * sa, Z = o.z + px * sa + pz * ca; if (i) c.lineTo(X, Z); else c.moveTo(X, Z); }
      c.closePath();
    };
    const fwLine = (c, h) => {
      const p = h.pts, a = p[0], b = p[1], L = Math.hypot(b.x - a.x, b.z - a.z), f = Math.min(h.fw[0], L * 0.6);
      c.beginPath(); c.moveTo(a.x + (b.x - a.x) / L * f, a.z + (b.z - a.z) / L * f);
      for (let k = 1; k < p.length - 1; k++) c.lineTo(p[k].x, p[k].z);
      // (it runs on up to the front of the green)
      const q = p[p.length - 2], G = p[p.length - 1], Lg = Math.hypot(G.x - q.x, G.z - q.z), back = Math.max(h.gr[0], h.gr[1]) * 0.6;
      c.lineTo(G.x - (G.x - q.x) / Lg * back, G.z - (G.z - q.z) / Lg * back);
    };
    // the map of lies: the bounds in rough, then the cut, the tees, the greens, the sand, the water, the paths
    l.fillStyle = lieCol('rough'); for (const b of s.bounds) l.fillRect(b[0], b[2], b[1] - b[0], b[3] - b[2]);
    l.lineCap = 'round'; l.lineJoin = 'round';
    const pline = (c, p) => { c.beginPath(); c.moveTo(p[0].x, p[0].z); for (let k = 1; k < p.length; k++) c.lineTo(p[k].x, p[k].z); };
    for (const p of s.paths) { l.strokeStyle = lieCol('path'); l.lineWidth = 2.4; pline(l, p); l.stroke(); }
    for (const h of this.H) { l.strokeStyle = lieCol('fairway'); l.lineWidth = h.fw[1]; fwLine(l, h); l.stroke(); }
    for (const h of this.H) { const t = this.teeBox(h); l.fillStyle = lieCol('tee'); l.beginPath(); for (const [i, q] of t.entries()) { if (i) l.lineTo(q.x, q.z); else l.moveTo(q.x, q.z); } l.closePath(); l.fill(); }
    for (const h of this.H) { const o = { x: h.green.x, z: h.green.z, rx: h.gr[0], rz: h.gr[1], a: h.gr[2] }; l.fillStyle = lieCol('fringe'); ell(l, o, 1.6); l.fill(); l.fillStyle = lieCol('green'); ell(l, o); l.fill(); }
    for (const h of this.H) for (const [k, b] of h.sand.entries()) { l.fillStyle = lieCol('sand'); blob(l, b, h.i * 31 + k); l.fill(); }
    for (const h of this.H) for (const [k, b] of h.ponds.entries()) { l.fillStyle = lieCol('water'); blob(l, b, h.i * 57 + k + 9); l.fill(); }
    this.readLies(l, lc, LX);
    // the picture: transparent over the rough (the ground's own grass shows), the paths, the fairways with their
    // stripes, the tees, the greens and their collars, the bunkers, the ponds
    g.lineCap = 'round'; g.lineJoin = 'round'; y.lineCap = 'round'; y.lineJoin = 'round';
    for (const p of s.paths) { g.strokeStyle = 'rgba(184,178,162,0.95)'; g.lineWidth = 2.2; pline(g, p); g.stroke(); g.strokeStyle = 'rgba(150,144,128,0.5)'; g.lineWidth = 0.25; g.stroke(); }
    const stripes = (c, h, w, cols) => {
      const a = h.pts[0], b = h.pts[h.pts.length - 1], ang = Math.atan2(b.z - a.z, b.x - a.x);
      c.save(); c.translate(a.x, a.z); c.rotate(ang);
      for (let u = -40, k = 0; u < 520; u += w, k++) { c.fillStyle = cols[k % 2]; c.fillRect(u, -300, w, 600); }
      c.restore();
    };
    for (const h of this.H) {
      // (a first cut a little wider and darker round it, then the fairway, then its stripes over it only)
      y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, lay.width, lay.height); world(y, PX);
      y.globalCompositeOperation = 'source-over';
      y.strokeStyle = '#4d8834'; y.lineWidth = h.fw[1]; fwLine(y, h); y.stroke();
      y.globalCompositeOperation = 'source-atop'; stripes(y, h, 9, ['#4f8a35', '#5f9c40']);
      y.globalCompositeOperation = 'source-over';
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.strokeStyle = 'rgba(62,110,40,0.4)'; world(g, PX); g.lineWidth = h.fw[1] + 3.2; fwLine(g, h); g.stroke();
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lay, 0, 0); world(g, PX);
    }
    for (const h of this.H) {
      const t = this.teeBox(h);
      g.fillStyle = '#5a9c3e'; g.beginPath(); for (const [i, q] of t.entries()) { if (i) g.lineTo(q.x, q.z); else g.moveTo(q.x, q.z); } g.closePath(); g.fill();
      g.strokeStyle = 'rgba(60,110,40,0.7)'; g.lineWidth = 0.35; g.stroke();
    }
    for (const h of this.H) {
      const o = { x: h.green.x, z: h.green.z, rx: h.gr[0], rz: h.gr[1], a: h.gr[2] };
      g.fillStyle = '#4e9234'; ell(g, o, 1.6); g.fill();
      y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, lay.width, lay.height); world(y, PX);
      y.globalCompositeOperation = 'source-over'; y.fillStyle = '#62a845'; ell(y, o); y.fill();
      y.globalCompositeOperation = 'source-atop'; y.save(); y.translate(o.x, o.z); y.rotate(0.7 + h.i); for (let u = -20, k = 0; u < 20; u += 2.2, k++) { y.fillStyle = k % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,40,0,0.05)'; y.fillRect(u, -20, 2.2, 40); } y.restore();
      y.globalCompositeOperation = 'source-over';
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lay, 0, 0); world(g, PX);
    }
    for (const h of this.H) for (const [k, b] of h.sand.entries()) {
      g.fillStyle = '#b49c6a'; blob(g, b, h.i * 31 + k, 0.45); g.fill();
      g.fillStyle = '#e8d8ac'; blob(g, b, h.i * 31 + k); g.fill();
      const R = mulberry32(h.i * 7 + k); g.fillStyle = 'rgba(160,140,96,0.35)';
      for (let n = 0; n < b.rx * b.rz * 3; n++) { const t = R() * TAU, r = Math.sqrt(R()) * 0.85; g.fillRect(b.x + Math.cos(t) * b.rx * r, b.z + Math.sin(t) * b.rz * r, 0.25, 0.25); }
    }
    for (const h of this.H) for (const [k, b] of h.ponds.entries()) { g.fillStyle = '#6b6a48'; blob(g, b, h.i * 57 + k + 9, 0.8); g.fill(); g.fillStyle = '#2b5560'; blob(g, b, h.i * 57 + k + 9); g.fill(); }
    // (the scratch canvases let go)
    lay.width = lay.height = 1; lc.width = lc.height = 1;
    // the mesh: the ground under every 4 m square that has any of it, the picture on it
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const pos = [], uv = [], C = 4;
    for (let x = s.x0; x < s.x1; x += C) for (let z = s.z0; z < s.z1; z += C) {
      let any = false;
      for (let a = 0; a <= C && !any; a += 1) for (let b = 0; b <= C && !any; b += 1) { const k = this.lieAt(x + a, z + b); if (k !== 'rough' && k !== 'out') any = true; }
      if (!any) continue;
      const q = [[x, z], [x, z + C], [x + C, z + C], [x, z], [x + C, z + C], [x + C, z]];
      for (const [px, pz] of q) { pos.push(px, groundHeight(px, pz) + 0.035, pz); uv.push((px - s.x0) / W, 1 - (pz - s.z0) / D); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    tex.flipY = true;
    const mesh = this.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.94, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }));
    mesh.receiveShadow = true; mesh.renderOrder = 1; scene.add(mesh);
    // the ponds' water, a little shiny
    const wm = new THREE.MeshStandardMaterial({ color: 0x2a5868, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    for (const h of this.H) for (const [k, b] of h.ponds.entries()) {
      const R = mulberry32(h.i * 57 + k + 9); const k1 = R() * 6, k2 = R() * 6, sh = new THREE.Shape();
      for (let i = 0; i <= 40; i++) { const t = i / 40 * TAU, w = 1 + 0.12 * Math.sin(3 * t + k1) + 0.07 * Math.sin(5 * t + k2), ca = Math.cos(b.a), sa = Math.sin(b.a), px = Math.cos(t) * b.rx * w * 0.97, pz = Math.sin(t) * b.rz * w * 0.97; const X = px * ca - pz * sa, Z = px * sa + pz * ca; if (i) sh.lineTo(X, -Z); else sh.moveTo(X, -Z); }
      const wg = new THREE.ShapeGeometry(sh, 2).rotateX(-Math.PI / 2);
      const w = new THREE.Mesh(wg, wm); w.position.set(b.x, groundHeight(b.x, b.z) + 0.06, b.z); w.renderOrder = 2; scene.add(w);
    }
  },
  // the tee box: a rectangle 9 m along the line and 6 across, behind the tee point
  teeBox(h) {
    const a = h.pts[0], b = h.pts[1], L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    const P = (f, s) => ({ x: a.x + ux * f - uz * s, z: a.z + uz * f + ux * s });
    return [P(-6, -3.2), P(3, -3.2), P(3, 3.2), P(-6, 3.2)];
  },
  // the map of lies read back: each half-metre square, its lie (the nearest of their colours)
  readLies(l, lc, LX) {
    const s = this.site, d = l.getImageData(0, 0, lc.width, lc.height).data, n = lc.width * lc.height, L = this.lies = new Uint8Array(n);
    const cols = LINKS_LIES.map(k => LINKS_LIE[k].col);
    for (let i = 0; i < n; i++) {
      const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3];
      if (a < 128) { L[i] = 0; continue; }
      let best = 1, bd = 1e9;
      for (let k = 1; k < cols.length; k++) { const c = cols[k], e = (r - c[0]) ** 2 + (gg - c[1]) ** 2 + (b - c[2]) ** 2; if (e < bd) { bd = e; best = k; } }
      L[i] = best;
    }
    this.lw = lc.width; this.lh = lc.height; this.lx = LX;
    void s;
  },
  lieAt(x, z) {
    const s = this.site; if (!s || !this.lies) return 'out';
    const i = Math.floor((x - s.x0) * this.lx), j = Math.floor((z - s.z0) * this.lx);
    if (i < 0 || j < 0 || i >= this.lw || j >= this.lh) return 'out';
    return LINKS_LIES[this.lies[j * this.lw + i]];
  },
  // (for the grass: squares where no blades grow, two metres a side, run together along each row)
  grassMask(G) {
    if (!this.site || !G.cs || !G.mask) return;
    const s = this.site, pos = [];
    for (let z = s.z0; z < s.z1; z += 2) {
      let run = null;
      for (let x = s.x0; x <= s.x1; x += 2) {
        const k = x < s.x1 ? this.lieAt(x + 1, z + 1) : 'out', bare = k !== 'rough' && k !== 'out';
        if (bare && run === null) run = x;
        else if (!bare && run !== null) { const x0 = run - 0.3, x1 = x + 0.3, z0 = z - 0.3, z1 = z + 2.3; pos.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0); run = null; }
      }
    }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(mg, G.mask.material); m.frustumCulled = false; G.cs.add(m);
  },
  // ---------- the things standing on it: flags, tee markers and signs, the clubhouse, the carts, the shuttle stop ----------
  build() {
    const B = new PBRBuilder(), s = this.site, white = _c('#f4f1ea'), cream = _c('#efe6d2'), tile = _c('#b5583a'), wood = _c('#8a6440'), dark = _c('#2a2c30'), glass = _c('#3a4a58'), green = _c('#2f6a3a'), stone = _c('#c9c0ae');
    // flags: a white pole in each cup, the flag (yellow, the hole's number on it); the cup
    this.flags = [];
    for (const h of this.H) {
      const y = groundHeight(h.pin.x, h.pin.z);
      B.cyl(h.pin.x, h.pin.z, 0.018, 0.018, y - 0.1, y + 2.3, white, RM.paint, 6);
      const fc = document.createElement('canvas'); fc.width = 96; fc.height = 64; const f = fc.getContext('2d');
      f.fillStyle = h.i === 8 ? '#e8323a' : '#f2c81e'; f.fillRect(0, 0, 96, 64); f.fillStyle = h.i === 8 ? '#fff' : '#1d1f24'; f.font = '800 46px Arial, sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText(String(h.i + 1), 48, 34);
      const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42).translate(0.31, 0, 0), new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: 0.8 }));
      flag.position.set(h.pin.x, y + 2.06, h.pin.z); flag.castShadow = true; scene.add(flag);
      const cup = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x101210 }));
      cup.position.set(h.pin.x, y + 0.045, h.pin.z); cup.renderOrder = 3; scene.add(cup);
      this.flags.push({ flag, h, ph: h.i * 1.7 });
      // the tee: two markers (white balls on the box's front corners), the sign beside it
      const t = this.teeBox(h), a = h.pts[0], b = h.pts[1], L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
      for (const q of [t[1], t[2]]) { const mx = q.x * 0.8 + a.x * 0.2, mz = q.z * 0.8 + a.z * 0.2; B.geo(new THREE.SphereGeometry(0.11, 10, 6), M4(mx, groundHeight(mx, mz) + 0.1, mz), _c(h.i % 2 ? '#e8323a' : '#f4f1ea'), RM.plastic); }
      const sx = a.x - uz * 5.4 - ux * 2, sz = a.z + ux * 5.4 - uz * 2, sy = groundHeight(sx, sz), sh = Math.atan2(ux, uz) + Math.PI;
      for (const o of [-0.42, 0.42]) B.cyl(sx + Math.cos(sh) * o, sz - Math.sin(sh) * o, 0.04, 0.04, sy, sy + 1.05, wood, RM.wood, 6);
      const sc = document.createElement('canvas'); sc.width = 256; sc.height = 160; const q2 = sc.getContext('2d');
      q2.fillStyle = '#1f4a2e'; q2.fillRect(0, 0, 256, 160); q2.strokeStyle = '#e8dcb8'; q2.lineWidth = 5; q2.strokeRect(6, 6, 244, 148);
      q2.fillStyle = '#f2e9cf'; q2.textAlign = 'center'; q2.textBaseline = 'middle'; q2.font = '800 58px "Barlow Semi Condensed", Arial, sans-serif'; q2.fillText(String(h.i + 1), 52, 62);
      q2.font = '700 30px "Barlow Semi Condensed", Arial, sans-serif'; q2.fillText('PAR ' + h.par, 170, 44); q2.font = '600 24px "Barlow Semi Condensed", Arial, sans-serif'; q2.fillText(`${Math.round(h.len * 1.0936)} YDS · ${h.len} M`, 170, 82);
      q2.font = 'italic 600 21px "Barlow Semi Condensed", Arial, sans-serif'; q2.fillText(h.name.toUpperCase(), 128, 128, 236);
      const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
      const sm = new THREE.MeshStandardMaterial({ map: st, roughness: 0.7 });
      for (const fl of [0, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.66), fl ? new THREE.MeshStandardMaterial({ color: 0x1f4a2e, roughness: 0.7 }) : sm); p.position.set(sx, sy + 0.95, sz); p.rotation.y = sh + (fl ? Math.PI : 0); p.position.x += Math.sin(sh + (fl ? Math.PI : 0)) * 0.02; p.position.z += Math.cos(sh + (fl ? Math.PI : 0)) * 0.02; scene.add(p); }
      h.sign = { x: sx, z: sz };
      // (a bench and a ball washer by each tee)
      const bx = a.x + uz * 5.2 - ux * 4, bz = a.z - ux * 5.2 - uz * 4, by = groundHeight(bx, bz);
      B.obox(bx, bz, 1.6, 0.42, by + 0.4, by + 0.47, sh, wood, RM.wood);
      for (const o of [-0.65, 0.65]) B.obox(bx + Math.cos(sh) * o, bz - Math.sin(sh) * o, 0.08, 0.36, by, by + 0.4, sh, dark, RM.metal);
      B.cyl(bx - ux * 1.6, bz - uz * 1.6, 0.04, 0.04, by, by + 0.8, dark, RM.metal, 6); B.box(bx - ux * 1.6 - 0.12, bx - ux * 1.6 + 0.12, by + 0.8, by + 1.0, bz - uz * 1.6 - 0.1, bz - uz * 1.6 + 0.1, _c('#1f5fb8'), RM.plastic);
    }
    // the clubhouse: white walls, a hipped roof of red tiles, tall windows all round, a deep veranda on the course side
    // (north) on white posts, a sign along it; the pro shop's window at its east end
    const H0 = s.house, y0 = groundHeight((H0.x0 + H0.x1) / 2, (H0.z0 + H0.z1) / 2), wh = 3.8, cx = (H0.x0 + H0.x1) / 2;
    B.box(H0.x0 - 0.3, H0.x1 + 0.3, y0, y0 + 0.4, H0.z0 - 0.3, H0.z1 + 0.3, stone, RM.conc);
    B.box(H0.x0, H0.x1, y0 + 0.4, y0 + wh, H0.z0, H0.z1, white, RM.stucco);
    // windows (dark glass with white frames) along each wall, the doors in the middle of the north and south walls
    for (let x = H0.x0 + 2; x < H0.x1 - 1.5; x += 3.2) for (const [z, o] of [[H0.z0, -1], [H0.z1, 1]]) {
      const door = Math.abs(x + 0.8 - cx) < 1.7;
      B.box(x, x + 1.6, y0 + (door ? 0.4 : 1.0), y0 + 3.1, z + o * 0.02, z + o * 0.08, door ? wood : glass, door ? RM.wood : RM.glass);
      B.box(x - 0.08, x + 1.68, y0 + 3.1, y0 + 3.22, z + o * 0.02, z + o * 0.12, cream, RM.paint);
    }
    for (let z = H0.z0 + 2.5; z < H0.z1 - 1.5; z += 3.4) for (const [x, o] of [[H0.x0, -1], [H0.x1, 1]]) B.box(x + o * 0.02, x + o * 0.08, y0 + 1.0, y0 + 3.1, z, z + 1.6, glass, RM.glass);
    // the roof: four slopes up to a ridge along the building, overhanging the walls
    { const ov = 0.9, X0 = H0.x0 - ov, X1 = H0.x1 + ov, Z0 = H0.z0 - ov, Z1 = H0.z1 + ov, yb = y0 + wh, rise = 3.0, inset = (Z1 - Z0) / 2, ry = yb + rise, zc = (Z0 + Z1) / 2;
      const a = [X0, yb, Z0], b = [X1, yb, Z0], c = [X1, yb, Z1], d = [X0, yb, Z1], r0 = [X0 + inset, ry, zc], r1 = [X1 - inset, ry, zc];
      B.quad(a, r0, r1, b, tile, RM.tile); B.quad(c, r1, r0, d, tile, RM.tile); B.tri(b, r1, c, tile, RM.tile); B.tri(d, r0, a, tile, RM.tile);
      B.quad(a, b, c, d, cream, RM.paint);
      B.box(X0, X1, yb - 0.25, yb, Z0, Z0 + 0.25, cream, RM.paint); B.box(X0, X1, yb - 0.25, yb, Z1 - 0.25, Z1, cream, RM.paint);
      // a chimney
      B.box(X1 - inset - 2, X1 - inset - 0.9, ry - 1.4, ry + 0.9, zc + 0.6, zc + 1.7, white, RM.stucco); }
    // the veranda: a deck, posts, a flat roof, rails
    const vz0 = H0.z0 - 6.5;
    B.box(H0.x0 - 1, H0.x1 + 1, y0, y0 + 0.06, vz0, H0.z0, _c('#a88a62'), RM.wood);
    for (let x = H0.x0 - 0.7; x <= H0.x1 + 0.8; x += (H0.x1 - H0.x0 + 1.4) / 6) { B.cyl(x, vz0 + 0.3, 0.12, 0.12, y0, y0 + 3.2, white, RM.paint, 8); }
    B.box(H0.x0 - 1.2, H0.x1 + 1.2, y0 + 3.2, y0 + 3.45, vz0 - 0.2, H0.z0, cream, RM.paint);
    B.box(H0.x0 - 1.2, H0.x1 + 1.2, y0 + 3.45, y0 + 3.55, vz0 - 0.2, H0.z0, tile, RM.tile);
    // tables and chairs on the veranda
    for (let x = H0.x0 + 2; x < H0.x1 - 6; x += 5) { B.cyl(x, vz0 + 2.8, 0.55, 0.55, y0 + 0.72, y0 + 0.76, white, RM.plastic, 12); B.cyl(x, vz0 + 2.8, 0.05, 0.05, y0, y0 + 0.72, dark, RM.metal, 6); B.geo(new THREE.ConeGeometry(1.4, 0.7, 10, 1, true), M4(x, y0 + 2.3, vz0 + 2.8), green, RM.fabric); B.cyl(x, vz0 + 2.8, 0.025, 0.025, y0 + 0.76, y0 + 2.4, white, RM.metal, 5); for (const o of [-0.85, 0.85]) B.box(x + o - 0.22, x + o + 0.22, y0 + 0.44, y0 + 0.48, vz0 + 2.58, vz0 + 3.02, wood, RM.wood); }
    // the pro shop's window: a counter under a green awning at the east end
    const sp = s.shop;
    B.box(sp.x - 1.4, sp.x + 1.4, y0 + 0.9, y0 + 1.0, H0.z0 - 0.55, H0.z0, wood, RM.wood);
    B.box(sp.x - 1.6, sp.x + 1.6, y0 + 2.6, y0 + 2.7, H0.z0 - 1.2, H0.z0, green, RM.fabric);
    // a flagpole with the club's flag on the lawn in front, planters
    B.cyl(H0.x0 - 3, vz0 - 4, 0.06, 0.04, y0, y0 + 8, white, RM.metal, 8);
    for (let x = H0.x0; x <= H0.x1; x += (H0.x1 - H0.x0) / 3) { B.box(x - 0.5, x + 0.5, y0, y0 + 0.5, vz0 - 1.4, vz0 - 0.6, stone, RM.conc); B.geo(new THREE.IcosahedronGeometry(0.55, 1), M4(x, y0 + 0.75, vz0 - 1.0, 0, 0, 0, 1, 0.7, 0.6), _c('#3f7a3a'), RM.fabric); }
    // a rack of golf bags by the shop window
    for (let k = 0; k < 4; k++) { const bx = H0.x1 + 1.2, bz = H0.z0 + 1 + k * 0.7; B.cyl(bx, bz, 0.16, 0.18, y0, y0 + 0.95, _c(['#1d2c4a', '#7a1f2a', '#f2efe6', '#2f6a3a'][k]), RM.fabric, 8); for (let c = 0; c < 3; c++) B.cyl(bx + (c - 1) * 0.06, bz, 0.025, 0.025, y0 + 0.95, y0 + 1.2, _c('#c9cdd2'), RM.metal, 5); }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'links' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // the club's sign over the veranda, its flag
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const q = c.getContext('2d');
    q.fillStyle = '#1f4a2e'; q.fillRect(0, 0, 1024, 128); q.fillStyle = '#e9d9a8'; q.font = '800 64px "Barlow Semi Condensed", Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('COBALT DUNES GOLF CLUB', 512, 56, 980); q.font = '600 22px "Barlow Semi Condensed", Arial, sans-serif'; q.fillText('EST. 1962 · NINE HOLES · PAR ' + this.par(), 512, 106);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    sg.position.set(cx, y0 + 3.36, vz0 - 0.26); sg.rotation.y = Math.PI; scene.add(sg);
    const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 80; const q3 = c2.getContext('2d'); q3.fillStyle = '#1f4a2e'; q3.fillRect(0, 0, 128, 80); q3.fillStyle = '#e9d9a8'; q3.font = '800 40px Georgia, serif'; q3.textAlign = 'center'; q3.textBaseline = 'middle'; q3.fillText('CD', 64, 42);
    const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace;
    const cf = this.clubFlag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95).translate(0.75, 0, 0), new THREE.MeshStandardMaterial({ map: t2, side: THREE.DoubleSide, roughness: 0.8 }));
    cf.position.set(H0.x0 - 3, y0 + 7.4, vz0 - 4); scene.add(cf);
    // (solid: the clubhouse; the veranda's posts are not)
    for (const b of [{ x0: H0.x0, x1: H0.x1, z0: H0.z0, z1: H0.z1, h: y0 + wh + 2 }]) { b.kind = 'solid'; b.isBox = true; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
    s.askAt = { x: sp.x, z: H0.z0 - 1.4 };
    s.door = { x: cx, z: vz0 - 2, h: Math.PI };
    // the carts: two parked by the clubhouse, one that follows you round
    this.cartGeo = this.buildCart();
    const cm = pbrMaterial({ key: 'linkscart' });
    this.carts = [];
    for (const [k, o] of [[0, 0], [1, 2.2]]) { const c3 = new THREE.Mesh(this.cartGeo, cm); c3.position.set(H0.x1 + 4.5, groundHeight(H0.x1 + 4.5, H0.z0 + 4 + o), H0.z0 + 4 + o); c3.rotation.y = -Math.PI / 2; c3.castShadow = true; scene.add(c3); this.carts.push(c3); void k; }
    for (const c4 of this.carts) { const b = { x0: c4.position.x - 0.7, x1: c4.position.x + 0.7, z0: c4.position.z - 1.3, z1: c4.position.z + 1.3, h: c4.position.y + 1.2, kind: 'solid', isBox: true }; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
    this.myCart = new THREE.Mesh(this.cartGeo, cm); this.myCart.castShadow = true; this.myCart.visible = false; scene.add(this.myCart);
    // the ball, the aiming arrow and the ring where a full shot with this club comes down
    this.ball = new THREE.Mesh(Golf.ballGeo, Golf.ballMat); this.ball.castShadow = true; this.ball.visible = false; scene.add(this.ball);
    this.arrow = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })); this.arrow.visible = false; scene.add(this.arrow);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); this.ring.visible = false; scene.add(this.ring);
    // an iron's head, a wedge's (the range's club has a driver's): swapped onto its shaft for the shot
    const head = Golf.club && Golf.club.children[2];
    if (head) {
      this.heads = { driver: head };
      const mk = (w, h, loft) => { const g2 = new THREE.BoxGeometry(0.03, h, w).translate(0, -1.04, 0.035); const me = new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.9, roughness: 0.25 })); me.rotation.x = loft; me.visible = false; me.castShadow = true; Golf.club.add(me); return me; };
      this.heads.iron = mk(0.085, 0.055, 0); this.heads.wedge = mk(0.08, 0.065, 0);
    }
    // the shuttle stop on the verge outside the freeway wall, level with the clubhouse: a bench, a sign, a canopy
    this.stop0();
    this.built = true;
  },
  // a golf cart: a white body on four small wheels, a bench seat, a canopy on four posts, a bag on the back
  buildCart() {
    const B = new PBRBuilder(), white = _c('#f2f0ea'), dark = _c('#202226'), tan = _c('#c8b48a'), green = _c('#1f5a36');
    B.box(-0.62, 0.62, 0.22, 0.62, -1.2, 1.2, white, RM.paint);
    B.box(-0.6, 0.6, 0.62, 0.9, 0.75, 1.2, white, RM.paint);
    B.box(-0.55, 0.55, 0.62, 0.72, -0.35, 0.3, tan, RM.fabric);
    B.box(-0.55, 0.55, 0.72, 1.2, -0.42, -0.32, tan, RM.fabric);
    for (const [x, z] of [[-0.56, 0.7], [0.56, 0.7], [-0.56, -0.6], [0.56, -0.6]]) B.cyl(x, z, 0.025, 0.025, 0.62, 1.95, _c('#c9cdd2'), RM.metal, 5);
    B.box(-0.68, 0.68, 1.95, 2.02, -0.75, 0.85, green, RM.fabric);
    for (const [x, z] of [[-0.55, 0.82], [0.55, 0.82], [-0.55, -0.82], [0.55, -0.82]]) B.geo(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 12).rotateZ(Math.PI / 2), M4(x, 0.21, z), dark, RM.plastic);
    B.geo(new THREE.TorusGeometry(0.15, 0.018, 6, 14), M4(0.3, 1.02, 0.5, -1.1, 0, 0), dark, RM.plastic);
    B.cyl(0.3, 0.62, 0.02, 0.02, 0.85, 1.0, dark, RM.metal, 5);
    B.cyl(0, -0.95, 0.17, 0.19, 0.6, 1.5, _c('#1d2c4a'), RM.fabric, 10);
    for (let k = 0; k < 4; k++) B.cyl((k - 1.5) * 0.06, -0.95, 0.025, 0.025, 1.5, 1.72, _c('#c9cdd2'), RM.metal, 5);
    return B.build();
  },
  stop0() {
    const s = this.site, B = new PBRBuilder();
    // (on the verge between the wall and the avenue, the nearest free spot level with the clubhouse)
    let at = null;
    for (let k = 0; k < 40 && !at; k++) for (const sg of [1, -1]) { const z = LINKS.stop.z + s.dz + sg * k * 4, x = LINKS.stop.x; if (!onRoad(x, z) && !onRoad(x + 5, z) && pointFree(x, z, 2.2)) { at = { x, z }; break; } }
    if (!at) return;
    const y = groundHeight(at.x, at.z), dark = _c('#1f4a2e'), white = _c('#f2efe6');
    for (const o of [-1.4, 1.4]) B.cyl(at.x - 0.8, at.z + o, 0.05, 0.05, y, y + 2.6, dark, RM.metal, 6);
    B.box(at.x - 1.3, at.x - 0.3, y + 2.6, y + 2.7, at.z - 1.7, at.z + 1.7, dark, RM.paint);
    B.box(at.x - 1.0, at.x - 0.6, y + 0.42, y + 0.48, at.z - 1.1, at.z + 1.1, _c('#8a6440'), RM.wood);
    B.cyl(at.x + 0.9, at.z + 2.2, 0.04, 0.04, y, y + 2.4, white, RM.metal, 6);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'linksstop' })); m.castShadow = true; scene.add(m);
    const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
    g.fillStyle = '#1f4a2e'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#e9d9a8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 40px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('COBALT', 128, 40); g.fillText('DUNES', 128, 82); g.font = '600 26px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('GOLF CLUB SHUTTLE', 128, 128); g.fillText('⛳  FREE', 128, 162);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.68), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.6 }));
    p.position.set(at.x + 0.9, y + 2.0, at.z + 2.2); p.rotation.y = Math.PI / 2; scene.add(p);
    this.stop = { x: at.x + 0.4, z: at.z, h: Math.PI / 2 };
  },
  // ---------- the ambience: a twosome out on a hole, a groundskeeper ----------
  ambience0() { this.amb = { t: 0, hole: 5, stage: 0, balls: [] }; },
  // ---------- every frame ----------
  update(dt) {
    if (!this.site || !this.built) return;
    const P = Player, s = this.site, d = Math.hypot(P.x - s.cx, P.z - s.cz);
    if (d < 600) for (const f of this.flags) f.flag.rotation.y = 0.6 + Math.sin(Game.time * 1.7 + f.ph) * 0.35;
    if (this.clubFlag && d < 600) this.clubFlag.rotation.y = 0.4 + Math.sin(Game.time * 1.3) * 0.3;
    // the others on the course, while it's open and you're about
    const want = this.isOpen() && d < LINKS.near;
    if (want && !this.npcs.length) this.npcIn();
    else if (this.npcs.length && (!this.isOpen() || d > LINKS.far)) this.npcOut();
    if (this.npcs.length) this.npcTick(dt);
    if (this.round) this.tick(dt);
  },
  // ---------- the starter's window: a round, the shuttle ----------
  atShop() { const A = this.site && this.site.askAt, T = this.H && this.H[0].tee; return !!A && !this.round && !Player.vehicle && Player.state === 'foot' && (Math.hypot(Player.x - A.x, Player.z - A.z) < 2.2 || Math.hypot(Player.x - T.x, Player.z - T.z) < 4.5); },
  atStop() { const A = this.stop; return !!A && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 2.4; },
  atCartBack() { const s = this.site; if (!s || this.round || Player.vehicle || Player.state !== 'foot' || !this.stop) return false; const c = this.carts[0]; return !!c && Math.hypot(Player.x - c.position.x, Player.z - c.position.z) < 3; },
  promptE(key) {
    if (!this.site) return null;
    if (this.atShop()) {
      if (!this.isOpen()) return `${LINKS.name}: tee times 7 till 7`;
      const S = this.S();
      return `${key('E')} Nine holes at ${LINKS.short}, par ${this.par()} (${fmtMoney(LINKS.fee)})${S.best ? ` · your best ${S.best}` : ''}`;
    }
    if (this.atStop()) return `${key('E')} The shuttle to ${LINKS.name} (free)`;
    if (this.atCartBack()) return `${key('E')} The shuttle back into town (free)`;
    return null;
  },
  interact() {
    if (!this.site) return false;
    if (this.atShop()) {
      if (!this.isOpen()) { HUD.toast(`The first tee time's at 7, the last at 7 at night`); return true; }
      if (!Money.pay(LINKS.fee)) { HUD.toast('Not enough money'); return true; }
      Audio.cash && Audio.cash();
      this.start();
      return true;
    }
    if (this.atStop()) { this.shuttle(this.site.door.x, this.site.door.z, this.site.door.h, 'Off at the clubhouse'); return true; }
    if (this.atCartBack()) { this.shuttle(this.stop.x, this.stop.z, this.stop.h, 'Dropped at the stop outside the wall'); return true; }
    return false;
  },
  shuttle(x, z, h, msg) {
    Acts.fade(1);
    Game.later(0.6, () => { Player.place(x, z, h); CameraRig.yaw = h + Math.PI; Acts.fade(0); HUD.toast(msg); });
  },
  // ---------- a round ----------
  start() {
    const H = this.H;
    const R = this.round = { hole: 0, strokes: 0, cards: [], ball: null, phase: 'address', club: 0, fly: null, putt: null, qT: 0, aces: 0 };
    this.view = { dist: 4.4, ty: 1.15, side: 0, at: [0, 0] };
    this.teeUp();
    const ok = Acts.start({ name: 'Golf', smooth: true, cutIn: true, end: { x: this.site.door.x, z: this.site.door.z, h: this.site.door.h }, steps: [{
      label: 'Golf', dur: 1e9, x: R.ball.x, z: R.ball.z, h: 0, view: this.view,
      drive: (a, dt) => this.drive(a, dt), prompt: (key) => this.roundPrompt(key), noSkip: () => true,
    }], done: () => this.finish(), cancel: () => this.finish(true) });
    if (!ok) { this.round = null; return; }
    this.ball.visible = true;
    this.cardEl(); this.cardDraw();
    HUD.hint && HUD.hint('links', 'Look where you want it to go. Z and X change the club (it picks one for the distance). Hold E and let go at the top for a full shot; less for less. On the green, the putter: let go at the strength you want. Q twice walks off the course.');
    void H;
  },
  teeUp() {
    const R = this.round, h = this.H[R.hole];
    R.ball = { x: h.tee.x, z: h.tee.z, lie: 'tee' }; R.strokes = 0; R.fly = null; R.putt = null; R.phase = 'address';
    const t = h.pts[1];
    CameraRig.yaw = Math.atan2(t.x - h.tee.x, t.z - h.tee.z) + Math.PI; CameraRig.pitch = 0.2;
    R.club = this.pickClub();
    this.place();
    this.hud();
    this.myCart.visible = false;
  },
  // the HUD: the hole, its par and length, your strokes on it
  hud() {
    const R = this.round; if (!R) return;
    const h = this.H[R.hole];
    HUD.mission(LINKS.short, `Hole ${h.i + 1}: ${h.name} · par ${h.par} · ${this.yd(h.len)}${R.strokes ? ` · ${R.strokes} so far` : ''}`);
  },
  lieWord(k) { return { tee: 'on the tee', fairway: 'on the fairway', rough: 'in the rough', sand: 'in a bunker', green: 'on the green', fringe: 'on the fringe', path: 'on the cart path', water: 'in the water', out: 'out of bounds' }[k] || k; },
  yd(m) { return Units.imp() ? Math.round(m * 1.0936) + ' yd' : Math.round(m) + ' m'; },
  toPin() { const R = this.round, h = this.H[R.hole], b = R.ball; return Math.hypot(h.pin.x - b.x, h.pin.z - b.z); },
  // the club for the distance: the putter on the green, otherwise the shortest one that gets there (from the sand, the wedge)
  pickClub() {
    const R = this.round, b = R.ball, d = this.toPin();
    if (b.lie === 'green' || (b.lie === 'fringe' && d < 12)) return 6;
    if (b.lie === 'sand') return 5;
    const k = (LINKS_LIE[b.lie] || LINKS_LIE.rough).k;
    for (let i = 5; i >= 0; i--) if (this.carry(i, 1) * k >= d * 0.92) return i;
    return b.lie === 'tee' ? 0 : 1;
  },
  // how far a club carries on the flat at this power (the same flight as the real one)
  carry(ci, pw) {
    const C = LINKS_CLUBS[ci]; if (C.putt) return 0;
    // (a full one with each club, worked out once: the prompt and the ring ask every frame)
    const full = pw === 1, memo = this._full || (this._full = []);
    if (full && memo[ci] !== undefined) return memo[ci];
    let x = 0, y = 0.06, vx = Math.cos(C.la) * (C.a + C.b * pw), vy = Math.sin(C.la) * (C.a + C.b * pw), spin = C.s * pw;
    const h = 1 / 120;
    for (let t = 0; t < 20; t += h) { const sp = Math.hypot(vx, vy), drag = 0.006 * sp, lift = spin * 0.0028 * sp; vx -= vx * drag * h; vy += (-9.8 + lift - vy * drag) * h; spin *= 1 - 0.15 * h; x += vx * h; y += vy * h; if (y < 0.05 && vy < 0) break; }
    if (full) memo[ci] = x;
    return x;
  },
  // the power that carries a club this far (for the tests, and the meter's mark)
  powerFor(ci, dist) { let lo = 0.02, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (this.carry(ci, m) < dist) lo = m; else hi = m; } return (lo + hi) / 2; },
  // the putt's strength for a roll this long on the green
  puttFor(dist, lie = 'green') { const d = LINKS_LIE[lie].d, v = Math.sqrt(2 * d * dist); return clamp(Math.sqrt(Math.max(0, (v - 0.4) / 7.6)), 0.02, 1); },
  // where you stand to hit it: side-on to the line, the ball in front of you
  place() {
    const R = this.round, b = R.ball, yaw = CameraRig.yaw + Math.PI, P = Player;
    const putt = LINKS_CLUBS[R.club].putt, d = putt ? 0.42 : 0.78;
    b.y = groundHeight(b.x, b.z);
    P.x = b.x + Math.cos(yaw) * d - Math.sin(yaw) * (putt ? 0.1 : 0.05); P.z = b.z - Math.sin(yaw) * d - Math.cos(yaw) * (putt ? 0.1 : 0.05); P.y = groundHeight(P.x, P.z); P.h = yaw - Math.PI / 2;
  },
  roundPrompt(key) {
    const R = this.round; if (!R) return null;
    if (R.phase === 'flight') return R.fly && !R.fly.air ? 'Rolling…' : 'In the air…';
    if (R.phase !== 'address') return null;
    if (Golf.swing || R.putt) return 'Let go of E';
    const C = LINKS_CLUBS[R.club], d = this.toPin();
    return `${C.name}${C.putt ? '' : ` (${this.yd(this.carry(R.club, 1))})`} · ${this.yd(d)} to the pin · ${this.lieWord(R.ball.lie)} · hold ${key('E')} to ${C.putt ? 'putt' : 'swing'} · Z / X club · ${key('Q')} twice to walk off`;
  },
  // ---------- the body, the camera, the swing, every frame of the round ----------
  drive(a, dt) {
    const R = this.round; if (!R) return 0;
    const P = Player, b = R.ball, V = this.view, yaw = CameraRig.yaw + Math.PI, fx = Math.sin(yaw), fz = Math.cos(yaw);
    const C = LINKS_CLUBS[R.club];
    if (R.phase === 'address') {
      if (!Golf.swing) this.place();
      V.dist = C.putt ? 3.6 : 5.4; V.ty = C.putt ? 1.0 : 1.45; V.side = C.putt ? 0.55 : 1.05; V.at[0] = b.x + fx * (C.putt ? 0.8 : 2.4); V.at[1] = b.z + fz * (C.putt ? 0.8 : 2.4);
      const held = Input.keys.has('KeyE') || (Input.held && Input.held.E);
      if (C.putt) {
        if (!R.putt && held && !R.waitE) R.putt = { t: 0, pw: 0 };
        if (R.putt) {
          R.putt.t += dt; const u = (R.putt.t * 0.7) % 2; R.putt.pw = u < 1 ? u : 2 - u; HUD.progress(R.putt.pw);
          if (!held && R.putt.t > 0.1) { this.putt(R.putt.pw, yaw); R.putt = null; HUD.progress(null); }
        }
        a.over = POSES.golfAddress; a.overW = 1;
        this.putterTo(P, b, yaw, R.putt ? 0.05 + R.putt.pw * 0.4 : 0.05);
        if (Golf.club && !Golf.swing) Golf.club.visible = false;
      } else {
        if (MiniGolf.putter && !MiniGolf.round) MiniGolf.putter.visible = false;
        if (!Golf.swing && held && !R.waitE) this.swing(yaw);
        if (!Golf.swing) { this.clubLook(C); a.over = POSES.golfAddress; a.overW = 0.9; Golf.clubTo(P, yaw, 0); }
      }
      if (!held) R.waitE = false;
      // the line and where a full one comes down
      const show = !Golf.swing;
      this.arrow.visible = show; this.arrow.position.set(b.x, b.y + 0.05, b.z); this.arrow.rotation.set(0, yaw, 0); this.arrow.scale.set(1, 1, C.putt ? 1.2 + (R.putt ? R.putt.pw * 5 : 0) : 6);
      const cr = C.putt ? 0 : this.carry(R.club, 1) * (LINKS_LIE[b.lie] || LINKS_LIE.rough).k;
      this.ring.visible = show && !C.putt;
      if (this.ring.visible) { const rx = b.x + fx * cr, rz = b.z + fz * cr; this.ring.position.set(rx, groundHeight(rx, rz) + 0.08, rz); }
      this.ball.position.set(b.x, b.y + 0.06, b.z);
      this.ball.visible = !(Golf.swing && !Golf.swing.hit && Golf.swing.ballAt);
    } else {
      this.arrow.visible = false; this.ring.visible = false;
      if (MiniGolf.putter && !MiniGolf.round) MiniGolf.putter.visible = false;
      const F = R.fly;
      if (F) {
        // the camera with the ball: behind it along its flight, a little above
        V.at[0] = F.x; V.at[1] = F.z; V.ty = Math.max(0.6, F.y - P.y + 0.8); V.dist = F.air ? 11 : 7; V.side = 0;
        const sp = Math.hypot(F.vx, F.vz); if (sp > 0.5) CameraRig.yaw = dampAngle(CameraRig.yaw, Math.atan2(F.vx, F.vz) + Math.PI, 2.5, dt);
        CameraRig.pitch = damp(CameraRig.pitch, F.air ? 0.16 : 0.28, 2, dt);
      }
      if (!Golf.swing) { a.over = POSES.golfFinish; a.overW = 0.5; }
    }
    return 0;
  },
  // the range's swing, on this ball, with this club in your hands
  swing(yaw) {
    const R = this.round, b = R.ball, C = LINKS_CLUBS[R.club];
    this.clubLook(C);
    HUD.progress(0);
    Golf.swing = { m: { x: b.x, z: b.z, y: b.y, course: true }, t: 0, power: 0, phase: 'meter', th: 0, top: 0, hinge: 0, yaw, ballAt: { x: b.x, z: b.z } };
  },
  clubLook(C) {
    if (!this.heads) return;
    const k = C.k === 'driver' || C.k === 'wood' ? 'driver' : C.k === 'wedge' ? 'wedge' : 'iron';
    for (const n in this.heads) this.heads[n].visible = n === k;
    if (Golf.club) Golf.club.visible = !C.putt && !!Golf.swing;
  },
  // the putter in both hands, the blade behind the ball (mini golf's, borrowed)
  putterTo(P, b, yaw, back) {
    const pt = MiniGolf.putter, J = P.rig && P.rig.pts; if (!pt || !J || MiniGolf.round) return;
    pt.visible = true;
    const gx = (J[J_WRL * 3] + J[J_WRR * 3]) / 2, gy = (J[J_WRL * 3 + 1] + J[J_WRR * 3 + 1]) / 2, gz = (J[J_WRL * 3 + 2] + J[J_WRR * 3 + 2]) / 2;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), tx = b.x - fx * back, tz = b.z - fz * back, ty = b.y + 0.04;
    _lkV.set(tx - gx, ty - gy, tz - gz); const L = _lkV.length(); _lkV.normalize();
    pt.position.set(gx, gy, gz); pt.quaternion.setFromUnitVectors(_gv2.set(0, -1, 0), _lkV); pt.scale.set(1, clamp(L / 0.84, 0.8, 1.4), 1);
  },
  // the club meets the ball (from the range's swing, or a test): off it goes
  strike(power, yaw, at) {
    const R = this.round; if (!R || R.phase !== 'address') return;
    const C = LINKS_CLUBS[R.club], b = R.ball, L = LINKS_LIE[b.lie] || LINKS_LIE.rough;
    if (C.putt) return this.putt(power, yaw);
    const pw = clamp(power, 0.03, 1);
    let k = L.k, spread = 0.012 + (1 - pw) * 0.01;
    if (b.lie === 'rough') spread += 0.02;
    if (b.lie === 'sand') { k = C.k === 'wedge' ? 0.82 : 0.45; spread += C.k === 'wedge' ? 0.02 : 0.06; }
    const dir = (yaw === undefined ? CameraRig.yaw + Math.PI : yaw) + (this.noSpread ? 0 : rand(-spread, spread));
    const v = (C.a + C.b * pw) * k, la = C.la * (b.lie === 'sand' ? 1.15 : 1);
    R.fly = { x: b.x, y: b.y + 0.06, z: b.z, vx: Math.sin(dir) * Math.cos(la) * v, vy: Math.sin(la) * v, vz: Math.cos(dir) * Math.cos(la) * v, spin: C.s * pw, air: true, from: { x: b.x, z: b.z, lie: b.lie }, dry: { x: b.x, z: b.z }, club: C, bounces: 0, t: 0 };
    R.strokes++; R.phase = 'flight';
    if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime; Audio.noise(t, 0.05, 0.25 * pw + 0.05, 'bandpass', b.lie === 'sand' ? 900 : 2600, 1.5); Audio.tone(t, C.k === 'driver' ? 900 : 1300, 0.06, 0.08, 'triangle', null, 0.001, 500); }
    if (b.lie === 'sand') FX.dust && FX.dust(b.x, b.y + 0.2, b.z, 3, [0.85, 0.78, 0.6]);
    this.hud();
  },
  putt(pw, yaw) {
    const R = this.round, b = R.ball, sp = 0.4 + 7.6 * pw * pw, dir = yaw === undefined ? CameraRig.yaw + Math.PI : yaw;
    R.fly = { x: b.x, y: b.y + 0.06, z: b.z, vx: Math.sin(dir) * sp, vy: 0, vz: Math.cos(dir) * sp, spin: 0, air: false, from: { x: b.x, z: b.z, lie: b.lie }, dry: { x: b.x, z: b.z }, club: LINKS_CLUBS[6], bounces: 0, t: 0, putt: true };
    R.strokes++; R.phase = 'flight';
    if (Audio.ready && Audio.ctx) Audio.tone(Audio.ctx.currentTime, 1200, 0.04, 0.05, 'triangle', null, 0.001, 700);
    this.hud();
  },
  // ---------- the ball: in the air, bouncing, rolling; where it ends up ----------
  tick(dt) {
    const R = this.round;
    if (HUD.el.mission.hidden && !Golf.swing) this.hud();
    if (R.qT > 0) R.qT -= dt;
    const F = R.fly; if (!F || R.phase !== 'flight') return;
    const h = this.H[R.hole], n = 6, st = dt / n;
    F.t += dt;
    for (let k = 0; k < n; k++) {
      const r = this.stepBall(F, h.pin, st);
      if (r) { if (r === 'water') FX.splash(F.x, groundHeight(F.x, F.z) + 0.05, F.z, F.air ? 0.5 : 0.35); return this.rest(r); }
    }
    if (F.t > 30) return this.rest(this.lieAt(F.x, F.z));
    this.ball.position.set(F.x, F.y, F.z); this.ball.visible = true;
  },
  // one small step of the ball: in the air (the range's flight: drag, lift from its spin), landing and bouncing by the
  // lie, rolling; back comes where it stopped (the lie, or 'cup'), or nothing while it's still going
  stepBall(F, pin, st) {
    if (F.air) {
      const sp = Math.hypot(F.vx, F.vy, F.vz), drag = 0.006 * sp, lift = F.spin * 0.0028 * sp;
      F.vx -= F.vx * drag * st; F.vz -= F.vz * drag * st; F.vy += (-9.8 + lift - F.vy * drag) * st; F.spin *= 1 - 0.15 * st;
      F.x += F.vx * st; F.y += F.vy * st; F.z += F.vz * st;
      // (the clubhouse in the way: off it)
      this.knock(F);
      const g = groundHeight(F.x, F.z), lie = this.lieAt(F.x, F.z);
      if (lie !== 'water' && lie !== 'out') { F.dry.x = F.x; F.dry.z = F.z; }
      if (F.y < g + 0.06 && F.vy < 0) {
        const L = LINKS_LIE[lie];
        F.y = g + 0.06; F.bounces++;
        if (!F.land) F.land = { x: F.x, z: F.z, lie };
        if (lie === 'water') return 'water';
        if (lie === 'sand' && F.bounces === 1 && FX.dust) FX.dust(F.x, g + 0.1, F.z, 2, [0.85, 0.78, 0.6]);
        let f = L.f; if (lie === 'green' || lie === 'fringe') f *= 1 - (F.club.bite || 0);
        F.vy = -F.vy * L.e; F.vx *= f; F.vz *= f; F.spin *= 0.3;
        if (F.vy < 1.0) { F.air = false; F.vy = 0; }
      }
      return null;
    }
    // rolling: slowed by what it's on, down into the cup if it's not going too fast over it
    const lie = this.lieAt(F.x, F.z), L = LINKS_LIE[lie], sp = Math.hypot(F.vx, F.vz), dec = L.d * st;
    if (lie === 'water') return 'water';
    F.dry.x = F.x; F.dry.z = F.z;
    const dc = Math.hypot(F.x - pin.x, F.z - pin.z);
    if (dc < LINKS.cup && sp < LINKS.capture) { F.x = pin.x; F.z = pin.z; return 'cup'; }
    // (going too fast, it can still catch the lip and change line)
    if (dc < LINKS.cup && sp >= LINKS.capture && !F.lipped) { F.lipped = true; const a = rand(-0.5, 0.5), c = Math.cos(a), s2 = Math.sin(a); const vx = F.vx * c - F.vz * s2, vz = F.vx * s2 + F.vz * c; F.vx = vx * 0.7; F.vz = vz * 0.7; }
    if (sp <= dec) { F.vx = F.vz = 0; return lie; }
    F.vx -= F.vx / sp * dec; F.vz -= F.vz / sp * dec;
    F.x += F.vx * st; F.z += F.vz * st; F.y = groundHeight(F.x, F.z) + 0.06;
    this.knock(F);
    return null;
  },
  // a ball sent off from here, run to where it stops (the same steps; nothing moves): for the tests
  sim(x, z, vx, vy, vz, air, club) {
    const F = { x, y: groundHeight(x, z) + (air ? 1 : 0.06), z, vx, vy, vz, spin: 0, air: !!air, dry: { x, z }, club: club || LINKS_CLUBS[3], bounces: 0 };
    const pin = { x: 1e9, z: 1e9 };
    for (let i = 0; i < 30 * 60 * 6; i++) { const r = this.stepBall(F, pin, 1 / 180); if (r) return { lie: r, x: F.x, z: F.z, d: Math.hypot(F.x - x, F.z - z), land: F.land, run: F.land ? Math.hypot(F.x - F.land.x, F.z - F.land.z) : 0 }; }
    return null;
  },
  knock(F) {
    const hs = this.site.house;
    if (F.x > hs.x0 && F.x < hs.x1 && F.z > hs.z0 && F.z < hs.z1 && F.y < groundHeight(F.x, F.z) + 6.5) {
      const dx = Math.min(F.x - hs.x0, hs.x1 - F.x), dz = Math.min(F.z - hs.z0, hs.z1 - F.z);
      if (dx < dz) { F.vx = -F.vx * 0.4; F.x = F.x - hs.x0 < hs.x1 - F.x ? hs.x0 - 0.1 : hs.x1 + 0.1; } else { F.vz = -F.vz * 0.4; F.z = F.z - hs.z0 < hs.z1 - F.z ? hs.z0 - 0.1 : hs.z1 + 0.1; }
      if (Audio.ready && Audio.ctx) Audio.tone(Audio.ctx.currentTime, 500, 0.04, 0.06, 'square', null, 0.001, 300);
    }
  },
  // where it stopped: in the cup, in the water (a penalty, a drop), out of bounds (stroke and distance), or there
  rest(lie) {
    const R = this.round, F = R.fly, h = this.H[R.hole];
    R.fly = null; R.phase = 'rest';
    const carry = F.land ? Math.round(Math.hypot(F.land.x - F.from.x, F.land.z - F.from.z)) : 0, total = Math.round(Math.hypot(F.x - F.from.x, F.z - F.from.z));
    let x = F.x, z = F.z, msg = null;
    if (lie === 'cup') { this.ball.position.set(h.pin.x, groundHeight(h.pin.x, h.pin.z) - 0.04, h.pin.z); return this.holed(false); }
    if (lie === 'water') {
      // (a drop where it went in, a club-length back on the dry)
      R.strokes++;
      const a = Math.atan2(F.from.x - F.dry.x, F.from.z - F.dry.z);
      x = F.dry.x; z = F.dry.z;
      for (let k = 0; k < 40; k++) { const l = this.lieAt(x, z); if (l !== 'water' && l !== 'out' && l !== 'sand') break; x += Math.sin(a) * 1.0; z += Math.cos(a) * 1.0; }
      x += Math.sin(a) * 1.2; z += Math.cos(a) * 1.2;
      msg = 'In the water: a penalty stroke, and a drop';
      R.pens = (R.pens || 0) + 1;
    } else if (lie === 'out') {
      R.strokes++; x = F.from.x; z = F.from.z; lie = F.from.lie;
      msg = 'Out of bounds: stroke and distance';
      HUD.toast('"Fore!"');
    } else if (!F.putt) msg = `${this.yd(carry)} carry, ${this.yd(total)} in all · ${this.lieWord(lie)}`;
    R.ball = { x, z, lie: this.lieAt(x, z) === 'out' ? lie : this.lieAt(x, z) };
    if (msg) HUD.toast(msg);
    this.ball.position.set(x, groundHeight(x, z) + 0.06, z);
    this.hud();
    // too many on one hole: pick it up
    if (R.strokes >= h.par * 2 + 2) { HUD.toast('Pick it up: that one goes down as a ' + (h.par * 2 + 2)); R.strokes = h.par * 2 + 2; return this.holed(true); }
    const near = Math.hypot(x - Player.x, z - Player.z) < 3;
    Game.later(near ? 0.6 : 1.3, () => { if (this.round !== R || R.phase !== 'rest') return; this.walk(); });
  },
  // the cart to your ball (a dip to black), and you're stood over it
  walk() {
    const R = this.round, b = R.ball;
    const go = () => {
      if (this.round !== R) return;
      R.phase = 'address';
      const h = this.H[R.hole];
      CameraRig.yaw = Math.atan2(h.pin.x - b.x, h.pin.z - b.z) + Math.PI; CameraRig.pitch = b.lie === 'green' ? 0.3 : 0.2;
      R.club = this.pickClub(); R.waitE = true;
      this.place();
      // (the cart parked to the side, out of the line)
      const a = CameraRig.yaw + Math.PI, cx = b.x - Math.cos(a) * 6 - Math.sin(a) * 3, cz = b.z + Math.sin(a) * 6 - Math.cos(a) * 3;
      if (this.lieAt(cx, cz) !== 'water' && pointFree(cx, cz, 1.2)) { this.myCart.position.set(cx, groundHeight(cx, cz), cz); this.myCart.rotation.y = a; this.myCart.visible = true; } else this.myCart.visible = false;
      this.hud();
    };
    if (Math.hypot(b.x - Player.x, b.z - Player.z) < 3) { go(); return; }
    Acts.fade(1); R.phase = 'move';
    Game.later(0.45, () => { go(); Acts.fade(0); });
  },
  holed(pick) {
    const R = this.round, h = this.H[R.hole];
    R.phase = 'holed';
    const s = R.strokes, rel = s - h.par;
    R.cards.push(s);
    if (!pick && Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime; Audio.tone(t, 500, 0.08, 0.06, 'triangle', null, 0.002, 300); Audio.tone(t + 0.1, 380, 0.08, 0.05, 'triangle', null, 0.002, 250); }
    const word = this.word(s, h.par);
    if (!pick) HUD.toast(s === 1 ? 'A hole in one!' : `${word}: ${s} on the ${this.nth(h.i + 1)}`);
    if (s === 1 && !pick) { R.aces++; HUD.big('Hole in one!', `The ${this.nth(h.i + 1)}, ${this.yd(h.len)}`, 'ok'); }
    else if (rel <= -1 && !pick) HUD.big(word + '!', `${s} on the ${this.nth(h.i + 1)}, par ${h.par}`, 'ok');
    if (rel <= -1) this.S().birdies = (this.S().birdies || 0) + 1;
    this.cardDraw();
    this.npcClap();
    Game.later(1.8, () => {
      if (this.round !== R) return;
      if (R.hole >= this.H.length - 1) { this.cardOut(); return; }
      Acts.fade(1);
      Game.later(0.45, () => { if (this.round !== R) return; R.hole++; this.teeUp(); this.cardDraw(); Acts.fade(0); });
    });
    void rel;
  },
  word(s, par) { if (s === 1) return 'Hole in one'; const r = s - par; return r <= -3 ? 'Albatross' : r === -2 ? 'Eagle' : r === -1 ? 'Birdie' : r === 0 ? 'Par' : r === 1 ? 'Bogey' : r === 2 ? 'Double bogey' : r === 3 ? 'Triple bogey' : `+${r}`; },
  nth(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); },
  // after the 9th: the card, your best kept, the prize, the post
  cardOut() {
    const R = this.round, S = this.S(), par = this.par(), tot = R.cards.reduce((a, b) => a + b, 0), rel = tot - par;
    S.rounds++; const best = !S.best || tot < S.best; if (best) { S.best = tot; S.bestRel = rel; }
    S.aces += R.aces;
    let pay = 0;
    if (rel < 0) pay += Math.min(LINKS.prizeMax, -rel * LINKS.prize);
    if (R.aces) pay += R.aces * LINKS.ace;
    if (pay) { Game.addCash(pay); S.earned += pay; }
    Save.write();
    const relT = rel === 0 ? 'level par' : rel > 0 ? `${rel} over par` : `${-rel} under par`;
    HUD.big(rel < 0 ? 'Under par!' : 'Nine holes', `${tot}, ${relT}${best ? ' · your best round' : ''}${pay ? ` · +${fmtMoney(pay)}` : ''}`, rel <= 0 ? 'ok' : '');
    if ((rel <= -2 || R.aces) && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: R.aces ? `HOLE IN ONE at ${LINKS.short} ⛳🎉 ${tot} for the nine (${relT})` : `${tot} at ${LINKS.short} today, ${relT} ⛳ drinks are on me in the clubhouse`, likes: 120 + Math.max(0, -rel) * 60 + R.aces * 300 });
    R.over = true; R.final = { tot, rel, pay, best };
    this.cardDraw(true);
    Game.later(4, () => { if (Acts.cur && Acts.cur.def.name === 'Golf' && this.round === R) Acts.finish(false); });
  },
  finish(aborted) {
    const R = this.round;
    this.round = null;
    this.ball.visible = false; this.arrow.visible = false; this.ring.visible = false; this.myCart.visible = false;
    if (MiniGolf.putter && !MiniGolf.round) MiniGolf.putter.visible = false;
    if (Golf.swing && Golf.swing.m && Golf.swing.m.course) { Golf.swing = null; if (Golf.club) Golf.club.visible = false; if (Golf.tee) Golf.tee.visible = false; }
    if (this.heads) for (const n in this.heads) this.heads[n].visible = n === 'driver';
    HUD.mission(null); HUD.progress(null);
    if (R && !R.over && !aborted) HUD.toast('You hand the clubs back at the pro shop');
    if (this.card) { if (R && R.over) { clearTimeout(this.cardTO); this.cardTO = setTimeout(() => { if (!this.round && this.card) this.card.style.display = 'none'; }, 3500); } else this.card.style.display = 'none'; }
  },
  // (Q twice walks off the course; Z and X change the club, 1 to 7 pick one; E is the swing, held)
  key(code) {
    const R = this.round; if (!R || !Acts.cur) return false;
    if (code === 'KeyQ') { if (R.qT > 0) { Acts.finish(false); return true; } R.qT = 2; HUD.toast('Q again to walk off the course'); return true; }
    if (code === 'KeyE') return true;
    if (R.phase !== 'address' || Golf.swing || R.putt) return /^(Key[ZX]|Digit[1-7])$/.test(code);
    let c = R.club;
    if (code === 'KeyZ') c = Math.max(0, c - 1); else if (code === 'KeyX') c = Math.min(LINKS_CLUBS.length - 1, c + 1);
    else if (/^Digit[1-7]$/.test(code)) c = +code.slice(5) - 1; else return false;
    R.club = c; this.place();
    return true;
  },
  // ---------- the scorecard ----------
  cardEl() {
    if (this.card) { this.card.style.display = ''; return; }
    const el = this.card = document.createElement('div');
    el.style.cssText = 'position:fixed;right:16px;top:132px;z-index:24;pointer-events:none;font:700 13px "Barlow Semi Condensed",Arial,sans-serif;color:#f4f1e6;background:rgba(18,40,26,0.82);border:2px solid #d9c98f;border-radius:6px;padding:6px 8px;box-shadow:0 2px 10px rgba(0,0,0,.4);transition:transform .3s;transform-origin:top right';
    document.body.appendChild(el);
  },
  cardDraw(final) {
    const R = this.round || {}, el = this.card; if (!el) return;
    const cards = R.cards || [], H = this.H;
    const cell = (t, st) => `<td style="min-width:20px;text-align:center;padding:1px 2px;${st || ''}">${t}</td>`;
    // (birdies and better ringed, bogeys and worse boxed, as on a real card)
    const mark = (s, p) => { const r = s - p; const b = r <= -2 ? 'border:3px double #f2c81e;border-radius:50%' : r === -1 ? 'border:2px solid #f2c81e;border-radius:50%' : r === 1 ? 'border:1px solid #c9d1d9' : r >= 2 ? 'border:3px double #c9d1d9' : 'border:1px solid transparent'; return cell(`<span style="display:inline-block;min-width:15px;line-height:15px;padding:1px;${b};color:${r < 0 ? '#ffe27a' : '#fff'}">${s}</span>`); };
    const tot = cards.reduce((a, b) => a + b, 0), parSoFar = H.slice(0, cards.length).reduce((a, h) => a + h.par, 0), rel = tot - parSoFar;
    let html = `<div style="text-align:center;letter-spacing:1px;color:#e9d9a8;margin-bottom:3px">${LINKS.name.toUpperCase()}</div><table style="border-collapse:collapse">`;
    html += '<tr style="color:#e9d9a8">' + cell('Hole') + H.map((h, i) => cell(i + 1, i === R.hole && !final ? 'background:rgba(242,200,30,0.25)' : '')).join('') + cell('Tot') + '</tr>';
    html += '<tr style="color:#b9c9b0">' + cell('Par') + H.map(h => cell(h.par)).join('') + cell(this.par()) + '</tr>';
    html += '<tr>' + cell('You') + H.map((h, i) => i < cards.length ? mark(cards[i], h.par) : cell(i === R.hole && R.strokes ? `<span style="color:#9fb">${R.strokes}</span>` : '·')).join('') + cell(cards.length ? tot : '') + '</tr></table>';
    if (cards.length) html += `<div style="text-align:center;margin-top:3px;color:${rel < 0 ? '#ffe27a' : '#fff'}">${rel === 0 ? 'Level par' : rel > 0 ? `+${rel}` : rel} after ${cards.length}</div>`;
    if (final && R.final) html += `<div style="text-align:center;margin-top:4px;font-size:15px;color:#ffe27a">${R.final.tot} · ${R.final.rel === 0 ? 'level par' : R.final.rel > 0 ? `${R.final.rel} over` : `${-R.final.rel} under`}${R.final.best ? ' · best round' : ''}${R.final.pay ? ` · +${fmtMoney(R.final.pay)}` : ''}</div>`;
    el.innerHTML = html;
    if (final) { el.style.right = '50%'; el.style.top = '250px'; el.style.transformOrigin = 'top center'; el.style.transform = 'translateX(50%) scale(1.35)'; }
    else { el.style.right = '16px'; el.style.top = '132px'; el.style.transformOrigin = 'top right'; el.style.transform = ''; }
  },
  // ---------- the others out on the course ----------
  npcIn() {
    const A = this.amb;
    A.hole = this.round && Math.abs(this.round.hole - 5) <= 1 ? 3 : 5; A.stage = 0; A.t = 2;
    const h = this.H[A.hole];
    for (let k = 0; k < 2; k++) {
      const x = h.tee.x + (k ? 2.5 : -2.5), z = h.tee.z + 3;
      const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'links', noMind: true, force: true, managed: true, h: 0, look: fillLook({ shirt: k ? '#f2efe6' : '#d8e8f2', collar: true, pants: k ? '#2a3a5a' : '#c9b896', jacket: false, hat: 'cap', hatCol: k ? '#1f4a2e' : '#f2efe6', carry: null, phone: false, backpack: false, wealth: 2, seed: 2130 + k }) });
      if (p) { p.timer = 1e9; p.curious = false; p.keepOver = false; this.npcs.push(p); }
    }
    // the groundskeeper, by a bunker on the 2nd
    const b = this.H[1].sand[0];
    const g = Peds.spawnAt(b.x + b.rx + 2, b.z, { state: 'stand', tag: 'links', noMind: true, force: true, managed: true, h: 0, look: fillLook({ shirt: '#3f6a3a', pants: '#5a4a32', jacket: false, hat: 'cap', hatCol: '#c9b896', carry: null, phone: false, backpack: false, wealth: 0, seed: 2139 }) });
    if (g) { g.timer = 1e9; g.curious = false; this.keeper = g; this.npcs.push(g); this.keepT = 0; this.keepI = 0; }
  },
  npcOut() {
    for (const p of this.npcs) if (p && !p.removed) p.remove();
    this.npcs = []; this.keeper = null;
    for (const b of this.amb.balls) scene.remove(b.mesh);
    this.amb.balls = [];
  },
  npcTick(dt) {
    const A = this.amb, h = this.H[A.hole], ps = this.npcs.filter(p => p !== this.keeper);
    if (ps.some(p => p.removed)) { this.npcOut(); return; }
    this.keeperTick(dt);
    A.t -= dt;
    // their balls in the air
    for (let i = A.balls.length - 1; i >= 0; i--) {
      const b = A.balls[i]; b.t += dt;
      const u = Math.min(1, b.t / b.T); b.mesh.position.set(lerp(b.x0, b.x1, u), lerp(b.y0, b.y1, u) + Math.sin(Math.PI * u) * b.top, lerp(b.z0, b.z1, u));
      if (u >= 1 && !b.down) { b.down = true; b.p.ball = { x: b.x1, z: b.z1 }; }
    }
    // tee off one after the other, walk to their balls, putt out, back round to the tee
    if (A.t > 0) return;
    const dirTo = (p, x, z) => Math.atan2(x - p.x, z - p.z);
    if (A.stage === 0) {
      // (at the tee: each in turn, the swing and the ball away)
      const k = A.who || 0, p = ps[k];
      if (!p) { A.t = 5; return; }
      if (!A.sw) { p.state = 'stand'; const d = dirTo(p, h.pin.x, h.pin.z); p.h = p.wantH = p.standH = d - Math.PI / 2; p.anim.over = POSES.golfTop; p.anim.overW = 1; p.keepOver = true; A.sw = 1; A.t = 1.1; return; }
      p.anim.over = POSES.golfFinish; p.anim.overW = 1; A.sw = 0;
      const wide = Math.random() < 0.18, a = rand(-0.5, 0.5), r = wide ? rand(8, 16) : rand(0.5, 7);
      const x1 = h.pin.x + Math.cos(a) * r + (wide ? rand(-6, 6) : 0), z1 = h.pin.z + Math.sin(a) * r;
      const m = new THREE.Mesh(Golf.ballGeo, Golf.ballMat); scene.add(m);
      A.balls.push({ mesh: m, p, t: 0, T: 4.2, x0: p.x + Math.sin(p.h + Math.PI / 2) * 0.7, z0: p.z + Math.cos(p.h + Math.PI / 2) * 0.7, y0: groundHeight(p.x, p.z) + 0.06, x1, z1, y1: groundHeight(x1, z1) + 0.06, top: 22 });
      if (Audio.ready && Audio.ctx && Math.hypot(p.x - Player.x, p.z - Player.z) < 80) Audio.noise(Audio.ctx.currentTime, 0.05, 0.12, 'bandpass', 2600, 1.5);
      if (wide && Brain.bark) Brain.bark(p, 'Fore!', 2.2, 'scared');
      A.t = 2.2; A.who = k + 1;
      if (A.who >= ps.length) { A.who = 0; A.stage = 1; A.t = 4.6; }
      return;
    }
    if (A.stage === 1) {
      // (off to their balls)
      for (const p of ps) { p.anim.over = null; p.anim.overW = 0; p.keepOver = false; const b = p.ball || h.pin; const off = Math.hypot(b.x - h.pin.x, b.z - h.pin.z) || 1; p.state = 'goto'; p.target = { x: b.x + (b.x - h.pin.x) / off * 0.8, z: b.z + (b.z - h.pin.z) / off * 0.8, run: false, then: 'stand' }; }
      A.stage = 2; A.t = 6; return;
    }
    if (A.stage === 2) {
      if (ps.some(p => p.state === 'goto' && p.target && Math.hypot(p.x - p.target.x, p.z - p.target.z) > 1.5) && A.t > -25) { A.t = 0.5; return; }
      // (putting out, a moment each: the ball goes in; a little cheer)
      for (const p of ps) { p.state = 'stand'; p.h = p.wantH = p.standH = dirTo(p, h.pin.x, h.pin.z) - Math.PI / 2; p.anim.over = POSES.golfAddress; p.anim.overW = 1; p.keepOver = true; }
      for (const b of A.balls) scene.remove(b.mesh); A.balls = [];
      A.stage = 3; A.t = 3.5; return;
    }
    if (A.stage === 3) {
      for (const p of ps) { p.anim.over = null; p.anim.overW = 0; p.keepOver = false; p.ball = null; }
      if (Math.random() < 0.5 && ps[0] && Brain.bark) Brain.bark(ps[0], pick(['Nice putt!', 'Next one\'s mine.', 'Same again?', 'That green\'s quick.']), 2, 'calm');
      // (back round to the tee for another go: a hole they like)
      const t = this.H[A.hole].tee;
      ps.forEach((p, k) => { p.state = 'goto'; p.target = { x: t.x + (k ? 2.5 : 0.6), z: t.z + (k ? 3 : 0.4), run: false, then: 'stand' }; });
      A.stage = 4; A.t = 4; return;
    }
    if (A.stage === 4) {
      if (ps.some(p => p.state === 'goto' && p.target && Math.hypot(p.x - p.target.x, p.z - p.target.z) > 1.5) && A.t > -40) { A.t = 0.5; return; }
      A.stage = 0; A.t = 2; A.who = 0; return;
    }
  },
  npcClap() {
    for (const p of this.npcs) if (p && !p.removed && Math.hypot(p.x - Player.x, p.z - Player.z) < 60 && Math.random() < 0.6) p.waveT = 1.5;
  },
  // the groundskeeper: from one bunker of the 2nd to the next, a while at each
  keeperTick(dt) {
    const g = this.keeper; if (!g || g.removed) return;
    if ((this.keepT -= dt) > 0) return;
    const S = this.H[1].sand, b = S[(this.keepI = (this.keepI + 1) % S.length)];
    g.state = 'goto'; g.target = { x: b.x + b.rx + 1.5, z: b.z + 1, run: false, then: 'stand' };
    this.keepT = rand(25, 45);
  },
  blips() {
    if (!this.site) return [];
    const s = this.site, S = this.S(), out = [{ x: s.askAt.x, z: s.askAt.z, glyph: '⛳', color: '#3fae5a', name: LINKS.name, desc: `Nine holes, par ${this.par()} · tee times 7 till 7 · ${fmtMoney(LINKS.fee)}${S.best ? ` · your best ${S.best}` : ''}` }];
    if (this.stop) out.push({ x: this.stop.x, z: this.stop.z, glyph: '⛳', color: '#3fae5a', small: true, name: `${LINKS.short} shuttle`, desc: 'A free ride to the golf club, out past the wall' });
    return out;
  },
};
