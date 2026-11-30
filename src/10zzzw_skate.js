// ============================================================
// V224: skateboarding and the skatepark. A board of your own (the old one somebody left at the skatepark, or one
// bought at a SURF SHOP) stays in your stuff: Z drops it at your feet on anything smooth and you're riding it. W
// pushes (each push a kick of the back foot along the ground), A and D carve, S drags a foot, Shift holds a manual.
// Space pops an ollie; in the air Q kickflips, R pop shove-its, A and D spin. Ollie onto a curb, a bench, a ledge
// or a rail lined up with it and you grind it (sparks, the scrape). Land square and roll away; land crooked, with
// the board still flipping, or across a slope, and you bail (the ragdoll). Tricks chained without a bail make a
// line: its points times how many tricks were in it. Grass slows you to a crawl, sand and dirt stop you dead. F or
// Z picks the board up. The police don't mind boards on the sidewalk; run into somebody and you both go down.
// The skatepark: an original concrete park on free flat ground in a park or by the beach (looked for the way the
// other sites are): a bowl up on a plinth, two quarter pipes, a funbox with a rail, two ledges, a stair set with a
// handrail, graffiti, locals riding their lines and watching from the ledge, and a challenge board (land a line
// worth enough for cash, and a better board).
// The rider is a player state ('skate': Player.update calls Skate.ride); the locals are people posed on boards.
// ============================================================
const SKATE = {
  deck: 0.1,              // the deck's top over the ground (wheels and trucks)
  r: 0.28,                // you and the board, for bumping into things
  step: 0.075,            // a lip this high you just roll up; more and it stops the wheels
  roll: 0.1, drag: 0.0025, // rolling on smooth ground, and the air
  kick: 5.2, pushT: 0.78, kickA: 0.18, kickB: 0.55,   // a push: how hard, how long a whole one takes, when the foot's down
  brake: 3.4,             // a foot dragged
  grass: 2.6, grassTop: 1.6, // grass: the drag, and as fast as pushing gets you on it
  roughBail: 3.6,         // onto sand or dirt faster than this and it throws you
  bump: 2.5,              // into a curb, a ledge or a wall faster than this and you're off
  gap: 1.4,               // roll this long without a trick and the line's landed
  grindFr: 0.45, slideFr: 0.85,
  lockR: 0.34,            // how close to a rail or an edge an ollie has to come down to lock on
  crooked: 0.5,           // landed this far off square (radians) and you bail
  pts: { Ollie: 100, Kickflip: 300, 'Pop Shove-it': 250, '180': 200, '360': 500, Air: 150, Grind: 150, Slide: 200, Manual: 50 },
};
// the boards: how fast pushing gets you (m/s: running is 5.4, a BMX cruises at about 7.5) and how high it pops
const SK_BOARDS = {
  park: { name: 'Old park board', top: 6.2, pop: 3.4, deck: '#9a7a52', art: '#5a3a22', art2: '#d8c49a', wheel: '#d8d0b8', desc: 'Scuffed, chipped and a little warped, but it rolls.' },
  street: { name: 'Bay Street deck', price: 90, top: 6.6, pop: 3.5, deck: '#1d4f8a', art: '#f2c12e', art2: '#f2efe6', wheel: '#f2efe6', desc: 'A plain popsicle deck, new wheels and bearings: quicker than an old board.' },
  cruiser: { name: 'Brinejack Cruiser', price: 220, top: 6.9, pop: 3.4, deck: '#2a8a5a', art: '#e8502a', art2: '#f2efe6', wheel: '#f2a33a', desc: 'Big soft wheels: quick on the flat and smooth over the cracks. Not much pop.' },
  pro: { name: 'Brinejack Pro', prize: true, top: 7.1, pop: 3.75, deck: '#c8261e', art: '#141416', art2: '#f2efe6', wheel: '#f2efe6', desc: 'Stiff, light and poppy: the skatepark\'s prize for a 5,000-point line.' },
  gold: { name: 'Gold Coping', prize: true, top: 7.3, pop: 3.9, deck: '#141416', art: '#e8b830', art2: '#f2d878', wheel: '#e8b830', desc: 'The prize for a 10,000-point line: the best board in the bay.' },
};
const SK_BOARD_ORDER = ['park', 'street', 'cruiser', 'pro', 'gold'];
// the challenge board: lines landed at the park (or a rail ground there)
const SK_CHALLENGES = [
  { id: 'l1', pts: 1000, cash: 100, text: 'Land a 1,000-point line' },
  { id: 'l2', pts: 2500, cash: 250, text: 'Land a 2,500-point line' },
  { id: 'rail', rail: 'handrail', cash: 150, text: 'Grind the stair handrail' },
  { id: 'l3', pts: 5000, cash: 500, board: 'pro', text: 'Land a 5,000-point line' },
  { id: 'l4', pts: 10000, cash: 1000, board: 'gold', text: 'Land a 10,000-point line' },
];
// the park, in its own frame: u along its length (-22.5..22.5), v across (-15.5..15.5), heights over the pad
const SK_PARK = {
  hu: 22.5, hv: 15.5,
  // the bowl, up on a plinth: a rounded square sunk into a block 1.8 m high, a deck round it, blue tile under the coping
  bowl: { u0: -22, u1: -6, v0: -15, v1: 1, cu: -14, cv: -7, hb: 6.6, r: 4, H: 1.8, R: 2.2 },
  bank: { u0: -12.5, u1: -8.5, v0: 1, v1: 7 },           // a bank up to the bowl's deck from the south
  qpE: { cop: 20.2, u1: 22, v0: -12, v1: 12, H: 1.5, R: 1.9 },
  qpW: { u0: -6, v0: -14, v1: 0, H: 1.8, R: 3.0 },        // against the bowl's east wall, rising to its deck
  box: { u0: 4.5, u1: 7.5, v0: -3, v1: 1, H: 0.6, ramp: 2 },
  ledges: [{ u0: 0, u1: 10, v0: -13.4, v1: -12.6, H: 0.45 }, { u0: 3, u1: 13, v0: -8.6, v1: -8.0, H: 0.35 }],
  plat: { u0: -2, u1: 6, v0: 8, v1: 15, H: 0.8 },
  stairs: { u0: 6, u1: 7.8, v0: 9, v1: 13, n: 3 },
  bank2: { u0: -1.5, u1: 2.5, v0: 4, v1: 8 },             // up onto the platform
  // rails: [u0, v0, y0, u1, v1, y1] (y the top of the bar over the pad)
  rails: [
    { name: 'funbox rail', a: [4.6, -2.7, 0.92], b: [7.5, -2.7, 0.92] },
    { name: 'funbox rail', a: [7.5, -2.7, 0.92], b: [9.4, -2.7, 0.35] },
    { name: 'handrail', a: [5.7, 8.75, 1.24], b: [8.2, 8.75, 0.3] },
    { name: 'flat rail', a: [11, 6.5, 0.42], b: [16, 6.5, 0.42] },
  ],
};
{
  const B = SK_PARK.bowl; B.L = B.R * Math.sin(Math.acos(1 - B.H / B.R));
  const Q = SK_PARK.qpE; Q.L = Q.R * Math.sin(Math.acos(1 - Q.H / Q.R));
  const W2 = SK_PARK.qpW; W2.L = W2.R * Math.sin(Math.acos(1 - W2.H / W2.R));
}
const SK_GRAF = ['BRINEJACK', 'TIDEWAX', 'DROP IN', 'KOPING', 'SLAMZ', 'NO COMPLY', 'RIPTYD', 'GULLZ'];
// a rounded square's signed distance (negative inside), and a transition's height x along it from the flat
function skSdRR(px, pz, b, r) { const qx = Math.abs(px) - b + r, qz = Math.abs(pz) - b + r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; }
function skArc(x, R) { return R - Math.sqrt(Math.max(0, R * R - x * x)); }
// the park's surface over the pad at (u, v) (-Infinity off it)
function skParkH(u, v) {
  const D = SK_PARK;
  if (u < -D.hu || u > D.hu || v < -D.hv || v > D.hv) return -Infinity;
  const B = D.bowl;
  if (u >= B.u0 && u <= B.u1 && v >= B.v0 && v <= B.v1) {
    const sd = skSdRR(u - B.cu, v - B.cv, B.hb, B.r);
    if (sd >= 0) return B.H;
    const x = B.L + sd;
    return x <= 0 ? 0 : skArc(x, B.R);
  }
  const Q = D.qpE;
  if (u >= Q.cop - Q.L && u <= Q.u1 && v >= Q.v0 && v <= Q.v1) return u >= Q.cop ? Q.H : skArc(u - (Q.cop - Q.L), Q.R);
  const W2 = D.qpW;
  if (u > W2.u0 && u <= W2.u0 + W2.L && v >= W2.v0 && v <= W2.v1) return skArc(W2.u0 + W2.L - u, W2.R);
  const K = D.bank;
  if (u >= K.u0 && u <= K.u1 && v > K.v0 && v <= K.v1) return B.H * (K.v1 - v) / (K.v1 - K.v0);
  const F = D.box;
  if (v >= F.v0 && v <= F.v1) {
    if (u >= F.u0 && u <= F.u1) return F.H;
    if (u >= F.u0 - F.ramp && u < F.u0) return F.H * (u - (F.u0 - F.ramp)) / F.ramp;
    if (u > F.u1 && u <= F.u1 + F.ramp) return F.H * (F.u1 + F.ramp - u) / F.ramp;
  }
  for (const L of D.ledges) if (u >= L.u0 && u <= L.u1 && v >= L.v0 && v <= L.v1) return L.H;
  const Pl = D.plat;
  if (u >= Pl.u0 && u <= Pl.u1 && v >= Pl.v0 && v <= Pl.v1) return Pl.H;
  const St = D.stairs;
  if (u > St.u0 && u <= St.u1 && v >= St.v0 && v <= St.v1) { const k = Math.min(St.n - 1, Math.floor((u - St.u0) / ((St.u1 - St.u0) / St.n))); return Pl.H * (St.n - k) / (St.n + 1); }
  const K2 = D.bank2;
  if (u >= K2.u0 && u <= K2.u1 && v >= K2.v0 && v < K2.v1) return Pl.H * (v - K2.v0) / (K2.v1 - K2.v0);
  return 0;
}

// ---------- the rider: a pose built for the board (legs reaching the deck, arms out, leaning into the turns) ----------
const _sktPM = new THREE.Matrix4(), _sktPI = new THREE.Matrix4(), _sktV3 = new THREE.Vector3();
// one leg reaching for a foot (the ankle) at t, in the rider's own frame: x toward the nose, y up off the deck, z the
// toe side; yaw: the leg's turn in the hip. Two bones, solved in the leg's plane (07a_body.js: the leg is turned
// out, then swung, then turned about its own length; the knee bends back)
function skLeg(p, i, hipX, tx, ty, tz, yaw) {
  _sktV3.set(tx, ty, tz).applyMatrix4(_sktPI);
  const s = i ? -1 : 1;
  let vx = _sktV3.x - s * hipX, vy = _sktV3.y + 0.03, vz = _sktV3.z;
  if (yaw) { const c = Math.cos(-yaw), sn = Math.sin(-yaw), x2 = vx * c + vz * sn, z2 = -vx * sn + vz * c; vx = x2; vz = z2; }
  const a = 0.44, b = 0.42, D = clamp(Math.hypot(vx, vy, vz), 0.25, a + b - 0.004);
  const k = Math.acos(clamp((D * D - a * a - b * b) / (2 * a * b), -1, 1));
  const uy = a + b * Math.cos(k), uz = -b * Math.sin(k);
  const th = Math.asin(clamp(vx / Math.max(uy, 0.05), -0.9, 0.9));
  const w = -Math.cos(th) * uy, phi = Math.atan2(vz, vy) - Math.atan2(uz, w);
  p['lAb' + i] = s * th; p['lFl' + i] = phi; p['kFl' + i] = k; p['lYw' + i] = -s * yaw;
  p['fFl' + i] = -(p.bodyPitch + phi + k) * 0.9;
}
// the back foot through one push: down beside the board, a kick back along the ground, up and back onto the tail
function skPushFoot(ph, out) {
  const gy = -SKATE.deck + 0.075;
  if (ph < 0.18) { const t = ph / 0.18; out[0] = lerp(-0.21, 0.05, t); out[1] = lerp(0.075, gy, t) + 0.07 * Math.sin(t * Math.PI); out[2] = lerp(0.03, 0.2, t); }
  else if (ph < 0.55) { const t = (ph - 0.18) / 0.37; out[0] = lerp(0.05, -0.52, t); out[1] = gy; out[2] = 0.2; }
  else if (ph < 0.82) { const t = (ph - 0.55) / 0.27; out[0] = lerp(-0.52, -0.32, t); out[1] = gy + 0.2 * Math.sin(t * Math.PI) + 0.08 * t; out[2] = lerp(0.2, 0.08, t); }
  else { const t = (ph - 0.82) / 0.18; out[0] = lerp(-0.32, -0.21, t); out[1] = lerp(gy + 0.08, 0.075, t); out[2] = lerp(0.08, 0.03, t); }
  return out;
}
const _sktF0 = [0, 0, 0], _sktF1 = [0, 0, 0], _sktPF = [0, 0, 0];
// o: { hipX (the rig's), crouch 0..1, lean -1..1 (toe side +), push (phase, or -1), pushW, feetUp, manual, slide, grind, t }
function skaterPose(p, o) {
  for (const k of POSE_KEYS) p[k] = POSES_NEUTRAL[k];
  p.ground = 0;
  const c = o.crouch || 0, pw = o.pushW || 0, man = o.manual || 0, lean = clamp(o.lean || 0, -1, 1), t = o.t || 0;
  // pushing: the hips square to the nose and the front knee bends to put the back foot on the ground
  let plant = 0;
  if (pw > 0.01 && o.push >= 0) plant = o.push > 0.1 && o.push < 0.62 ? 1 : 0;
  p.hipY = 0.9 - 0.24 * c - 0.1 * pw * plant - 0.04 * Math.abs(lean);
  p.hipX = -0.07 * man;
  p.pY = 0.24 + 0.95 * pw;
  p.bodyPitch = 0.08 + 0.14 * c + 0.26 * lean + 0.02 * Math.sin(t * 1.9);
  p.bodyRoll = 0.16 * man;
  p.sX = 0.1 + 0.22 * c - 0.08 * man; p.sY = 0.18 + 0.15 * pw; p.sZ = -0.05 * lean;
  p.nY = clamp(1.45 - p.pY - p.sY, -0.2, 1.25); p.nX = -0.08 - 0.12 * c + 0.1 * man; p.nZ = 0.05 * lean;
  setTRS(_sktPM, p.hipX, p.hipY, p.hipZ, p.pY, p.bodyPitch + p.pX, p.bodyRoll + p.pZ); _sktPI.copy(_sktPM).invert();
  const fy = 0.075 + (o.feetUp || 0), half = 0.21;
  const F0 = _sktF0, F1 = _sktF1;
  F0[0] = half * 0.95; F0[1] = fy; F0[2] = 0.03; F1[0] = -half; F1[1] = fy; F1[2] = 0.03;
  // a manual: the nose up off the back wheels, the back foot down on the tail
  if (man > 0.01) { const a = 0.22 * man, sa = Math.sin(a); F0[0] = 0.14; F0[1] = fy + (0.14 + 0.21) * sa; F1[0] = -0.3; F1[1] = fy + (-0.3 + 0.21) * sa; }
  if (pw > 0.01 && o.push >= 0) { skPushFoot(o.push, _sktPF); for (let k = 0; k < 3; k++) F1[k] = lerp(F1[k], _sktPF[k], pw); }
  const hx = o.hipX || 0.09;
  skLeg(p, 0, hx, F0[0], F0[1], F0[2], lerp(-p.pY + 0.32, Math.PI / 2 - p.pY - 0.1, pw));
  skLeg(p, 1, hx, F1[0], F1[1], F1[2], lerp(-p.pY + 0.05, Math.PI / 2 - p.pY - 0.25, pw));
  // the arms: out for balance, the front one toward the nose, wider in a grind or a crouch, swinging through a push
  const wide = (o.grind ? 0.35 : 0) + 0.3 * c;
  const sw = pw > 0.01 && o.push >= 0 ? Math.sin(o.push * TAU) : 0;
  p.aAb0 = 0.72 + wide + 0.22 * lean + 0.06 * Math.sin(t * 1.7); p.aFl0 = -0.3 - 0.35 * pw - 0.25 * sw * pw; p.eFl0 = -0.45; p.aYw0 = 0.05;
  p.aAb1 = 0.55 + wide - 0.18 * lean + 0.06 * Math.sin(t * 1.3 + 1); p.aFl1 = 0.2 + 0.45 * sw * pw; p.eFl1 = -0.55; p.aYw1 = 0;
  if (man > 0.01) { p.aAb0 += 0.25 * man; p.aAb1 += 0.3 * man; p.aFl0 -= 0.3 * man; }
  return p;
}
const _sktQ = new THREE.Quaternion(), _sktQ2 = new THREE.Quaternion(), _sktE = new THREE.Euler(0, 0, 0, 'YXZ'), _sktSide = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
const _sktPos = new THREE.Vector3(), _sktScl = new THREE.Vector3(), _sktUp = new THREE.Vector3();
// the rider's root: on the deck's top at (x, y, z), turned with the board (heading H, pitched and rolled with the
// ground under it), the body side-on to it, scaled to the person
function skRiderRoot(m, x, y, z, H, pitch, roll, S) {
  _sktE.set(pitch, H, roll, 'YXZ'); _sktQ.setFromEuler(_sktE).multiply(_sktSide);
  return m.compose(_sktPos.set(x, y, z), _sktQ, _sktScl.set(S, S, S));
}
// the board's own turn: the same frame, plus whatever it's doing under your feet (a shove-it, a flip, a manual)
function skBoardSet(obj, x, y, z, H, pitch, roll, shove, flip, nose) {
  _sktE.set(pitch, H, roll, 'YXZ'); _sktQ.setFromEuler(_sktE);
  obj.position.set(x, y, z);
  // (a manual: the nose up, pivoting on the back wheels, which stay where they were)
  if (nose) {
    _sktQ2.setFromAxisAngle(_sktUp.set(1, 0, 0), -nose);
    _sktPos.set(0, -SKATE.deck, -0.21); _sktV3.copy(_sktPos).applyQuaternion(_sktQ2);
    _sktPos.sub(_sktV3).applyQuaternion(_sktQ); obj.position.add(_sktPos);
    _sktQ.multiply(_sktQ2);
  }
  if (shove) _sktQ.multiply(_sktQ2.setFromAxisAngle(_sktUp.set(0, 1, 0), shove));
  if (flip) _sktQ.multiply(_sktQ2.setFromAxisAngle(_sktUp.set(0, 0, 1), flip));
  obj.quaternion.copy(_sktQ);
}

const Skate = {
  me: null, loose: null, site: null, ready: false, locals: [], boxes: [], lineGrid: new Map(), parkLines: [], geos: {}, near: [],
  S() { return Save.d.skate || (Save.d.skate = { owned: {}, board: null, has: false, best: 0, lines: 0, won: {}, rides: 0 }); },
  has() { const S = this.S(); return !!(S.board && S.has); },
  board() { return SK_BOARDS[this.S().board] || SK_BOARDS.park; },
  // ---------- the park's frame ----------
  toW(u, v) { const s = this.site; return [s.cx + u * s.ex + v * s.fx, s.cz + u * s.ez + v * s.fz]; },
  toL(x, z) { const s = this.site, dx = x - s.cx, dz = z - s.cz; return [dx * s.ex + dz * s.ez, dx * s.fx + dz * s.fz]; },
  inPark(x, z, m = 0) { const s = this.site; if (!s) return false; const [u, v] = this.toL(x, z); return Math.abs(u) <= SK_PARK.hu + m && Math.abs(v) <= SK_PARK.hv + m; },
  parkY(x, z) { const s = this.site; if (!s) return -Infinity; const dx = x - s.cx, dz = z - s.cz; if (dx * dx + dz * dz > 900) return -Infinity; return s.y0 + skParkH(dx * s.ex + dz * s.ez, dx * s.fx + dz * s.fz); },
  // what the board stands on: the park's concrete, or the city's ground and floors
  groundAt(x, z, y) {
    const py = this.parkY(x, z);
    if (py > -1e8) return py;
    const g = groundHeight(x, z), f = floorAt(x, z, y + 0.3);
    return f > g ? f : g;
  },
  // smooth (roads, sidewalks, plazas, the park), grass, or rough (sand, dirt, mud: the wheels dig in)
  surface(x, z) {
    if (this.parkY(x, z) > -1e8) return 'smooth';
    const s = surfaceAt(x, z);
    if (s === SURF.grass) return 'grass';
    if (s === SURF.sand || s === SURF.dirt || s.mud) return 'rough';
    return 'smooth';
  },
  // ---------- set-up ----------
  init() {
    this.boardMat = pbrMaterial({ key: 'skBoard' });
    this.findSite();
    if (this.site) { this.buildPark(); this.colliders(); }
    this.indexLines();
    // your board, and the loose one lying about after a bail (one mesh: it's the same board)
    this.myBoard = new THREE.Mesh(this.boardGeo('park'), this.boardMat); this.myBoard.castShadow = true; this.myBoard.visible = false; this.myBoard.userData.key = 'park'; scene.add(this.myBoard);
    this.hudInit();
    // (the grass doesn't grow through the pad)
    if (this.site && typeof Grass !== 'undefined' && Grass.build) { const gb = Grass.build; Grass.build = function () { gb.call(this); Skate.grassMask(this); }; if (Grass.cs) { Grass.cs = null; Grass.cx = 1e9; } }
    this.ready = true;
  },
  // ---------- where: free, flat, open ground in one of the parks, or else along the beach, or else the town's edge ----------
  findSite() {
    const D = SK_PARK, HU = D.hu, HV = D.hv, STEP = 2;
    const balloon = typeof Balloon !== 'undefined' && Balloon.site ? Balloon.site() : null;
    const tennis = typeof Tennis !== 'undefined' && Tennis.site ? Tennis.site() : null;
    const busy = (x, z) => {
      if (balloon && d2(x, z, balloon.x, balloon.z) < 18 * 18) return true;
      if (tennis && d2(x, z, tennis.x, tennis.z) < 26 * 26) return true;
      // (the food festival's lane down the middle of the Central Green)
      if (Math.abs(x - PARK.cx) < 42 && Math.abs(z - PARK.cz) < 64) return true;
      if (typeof Course !== 'undefined' && Course.inBounds && Course.inBounds(x, z, 8)) return true;
      if (typeof MudPit !== 'undefined' && MudPit.site && Math.hypot((x - MudPit.site.x) / (MUD.rx + 12), (z - MudPit.site.z) / (MUD.rz + 12)) < 1) return true;
      if (typeof inBaseArea === 'function' && inBaseArea(x, z)) return true;
      return false;
    };
    const areas = [];
    for (const S of SUPERS) if (S.d === 'G' && cellLand(S.i0, S.j0)) areas.push({ x0: S.x0, x1: S.x1, z0: S.z0, z1: S.z1, cx: S.cx, cz: S.cz, park: true });
    // (along the beach: the strip back from the promenade, from the sea wall to the jetty)
    areas.push({ x0: -56, x1: JX0 - 10, z0: SEA_Z - 120, z1: SEA_Z + HR - 1, cx: 400, cz: SEA_Z + 40, beach: true });
    // (the green verges round the edge of town)
    areas.push({ x0: -56, x1: -HR - 2, z0: -HR, z1: SEA_Z, cx: -30, cz: SEA_Z, verge: true });
    for (const A of areas) {
      // a map of the ground over the area (and a margin round it), a cell every 2 m: free or not, and its height
      const X0 = A.x0 - HU - 2, Z0 = A.z0 - HU - 2, nx = Math.ceil((A.x1 - A.x0 + 2 * HU + 4) / STEP) + 1, nz = Math.ceil((A.z1 - A.z0 + 2 * HU + 4) / STEP) + 1;
      const bad = new Uint8Array(nx * nz), gy = new Float32Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = X0 + i * STEP, z = Z0 + j * STEP, g = groundHeight(x, z), k = j * nx + i;
        gy[k] = g;
        bad[k] = (onRoad(x, z) || !pointFree(x, z, 0.9) || waterSurfaceAt(x, z) > g - 0.05 || busy(x, z) || !(g > -2 && g < 30)) ? 1 : 0;
      }
      // (a running count, so a rectangle's free or not at a glance)
      const sat = new Int32Array((nx + 1) * (nz + 1));
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) sat[(j + 1) * (nx + 1) + i + 1] = bad[j * nx + i] + sat[j * (nx + 1) + i + 1] + sat[(j + 1) * (nx + 1) + i] - sat[j * (nx + 1) + i];
      const count = (i0, j0, i1, j1) => sat[(j1 + 1) * (nx + 1) + i1 + 1] - sat[j0 * (nx + 1) + i1 + 1] - sat[(j1 + 1) * (nx + 1) + i0] + sat[j0 * (nx + 1) + i0];
      let best = null, bs = -Infinity;
      for (let cz = A.z0; cz <= A.z1; cz += STEP) for (let cx = A.x0; cx <= A.x1; cx += STEP) for (const rot of [0, 1]) {
        const hx = rot ? HV : HU, hz = rot ? HU : HV;
        const i0 = Math.round((cx - hx - X0) / STEP), i1 = Math.round((cx + hx - X0) / STEP), j0 = Math.round((cz - hz - Z0) / STEP), j1 = Math.round((cz + hz - Z0) / STEP);
        if (i0 < 0 || j0 < 0 || i1 >= nx || j1 >= nz || count(i0, j0, i1, j1)) continue;
        let lo = Infinity, hi = -Infinity;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const g = gy[j * nx + i]; if (g < lo) lo = g; if (g > hi) hi = g; }
        if (hi - lo > 0.25) continue;
        // (in a park: out toward a corner, off the paths across the middle; by the beach: as near the sand as it goes)
        const sc = A.beach ? cz * 0.5 - Math.abs(cx - A.cx) * 0.02 : Math.hypot(cx - A.cx, cz - A.cz) - (rot ? 0.5 : 0);
        if (sc > bs) { bs = sc; best = { cx, cz, rot, g0: hi }; }
      }
      if (best) {
        const s = this.site = best;
        s.ex = s.rot ? 0 : 1; s.ez = s.rot ? 1 : 0; s.fx = s.rot ? -1 : 0; s.fz = s.rot ? 0 : 1;
        s.y0 = s.g0 + 0.04;
        s.where = A.park ? 'park' : A.beach ? 'beach' : 'verge';
        // (the world rectangle it covers)
        const hx = s.rot ? HV : HU, hz = s.rot ? HU : HV;
        s.x0 = s.cx - hx; s.x1 = s.cx + hx; s.z0 = s.cz - hz; s.z1 = s.cz + hz;
        s.name = String(districtName(s.cx, s.cz) || 'Cobalt Bay').replace(/ Park$/, '') + ' Skatepark';
        // the way in: the side of the pad nearest a street, where the challenge board stands
        let side = { u: 0, v: HV, d: Infinity };
        for (const sd of [{ u: 0, v: HV }, { u: 0, v: -HV }, { u: HU, v: 0 }, { u: -HU, v: 0 }]) {
          const nu = sd.u ? Math.sign(sd.u) : 0, nv = sd.v ? Math.sign(sd.v) : 0;
          for (let r = 2; r < 90; r += 2) { const [x, z] = this.toW(sd.u + nu * r, sd.v + nv * r); if (onRoad(x, z)) { if (r < side.d) side = { u: sd.u, v: sd.v, d: r }; break; } }
        }
        s.side = side;
        return;
      }
    }
  },
  // ---------- the park's concrete, rails, walls and paint ----------
  buildPark() {
    const s = this.site, D = SK_PARK, y0 = s.y0, g0 = s.g0;
    const grp = this.group = new THREE.Group(); grp.position.set(s.cx, 0, s.cz); grp.rotation.y = s.rot ? -Math.PI / 2 : 0; scene.add(grp);
    const ct = Tex.concrete_c ? Tex.concrete_c.clone() : null; if (ct) { ct.repeat.set(1 / 3, 1 / 3); ct.needsUpdate = true; }
    const cn = Tex.concrete_n ? Tex.concrete_n.clone() : null; if (cn) { cn.repeat.set(1 / 3, 1 / 3); cn.needsUpdate = true; }
    const mat = this.concMat = pbrMaterial(Object.assign({ key: 'skConc', lampLit: true }, ct ? { map: ct } : {}, cn ? { normalMap: cn, ns: 0.7 } : {}));
    const metalMat = pbrMaterial({ key: 'skMetal' });
    const pb = new PBRBuilder(), mb = new PBRBuilder();
    const conc = _c('#cfccc4'), pad = _c('#bdb9b0'), wall = _c('#b2aea4'), bowlC = _c('#d6d3cb'), tile = _c('#2e7fb8'), steel = _c('#a8aeb4'), yellow = _c('#e8c21c'), dark = _c('#5a5e64');
    const Y = h => y0 + h;
    // the pad, a hand's width proud of the ground, its edge a low lip
    pb.box(-D.hu, D.hu, g0 - 0.3, y0, -D.hv, D.hv, pad, RM.conc);
    // --- the bowl ---
    const B = D.bowl;
    // its outer walls (the graffiti goes on them), its deck, round the coping
    const wallQ = (a, b, h0, h1, out) => pb.quadOut([a[0], Y(h0), a[1]], [b[0], Y(h0), b[1]], [b[0], Y(h1), b[1]], [a[0], Y(h1), a[1]], wall, RM.conc, out);
    wallQ([B.u0, B.v0], [B.u1, B.v0], 0, B.H, [0, 0, -1]); wallQ([B.u0, B.v1], [B.u1, B.v1], 0, B.H, [0, 0, 1]);
    wallQ([B.u0, B.v0], [B.u0, B.v1], 0, B.H, [-1, 0, 0]); wallQ([B.u1, B.v0], [B.u1, B.v1], 0, B.H, [1, 0, 0]);
    // the rounded square at the coping, and rings further in down the transition to its foot (each the same way
    // round: a corner's arc, then straight on to the next; the angles even up the curve)
    const NC = 16, rings = [], TH = Math.acos(1 - B.H / B.R), NR = 20;
    for (let k = 0; k <= NR; k++) {
      const th = TH * (1 - k / NR), x = B.R * Math.sin(th), d = B.L - x, h = skArc(x, B.R);
      const r = Math.max(0.2, B.r - d), b = B.hb - d, pts = [];
      for (let q = 0; q < 4; q++) {
        const cxq = (q === 0 || q === 3 ? 1 : -1) * (b - r), czq = (q < 2 ? 1 : -1) * (b - r);
        for (let j = 0; j <= NC; j++) { const a = q * Math.PI / 2 + (j / NC) * Math.PI / 2; pts.push([B.cu + cxq + Math.cos(a) * r, B.cv + czq + Math.sin(a) * r]); }
      }
      rings.push({ pts, h, arc: B.R * (TH - th) });
    }
    // the bowl's surface: one smooth mesh (its own normals), concrete, with a band of blue tile under the coping
    {
      const nP = rings[0].pts.length, pos = [], nor = [], uv = [], col = [], rm = [], idx = [];
      for (let k = 0; k <= NR; k++) {
        const R0 = rings[k];
        let per = 0;
        for (let j = 0; j < nP; j++) {
          const p = R0.pts[j];
          if (j) per += Math.hypot(p[0] - R0.pts[j - 1][0], p[1] - R0.pts[j - 1][1]);
          pos.push(p[0], Y(R0.h), p[1]); nor.push(0, 1, 0); uv.push(per, R0.arc);
          const c = R0.h > B.H - 0.32 ? tile : bowlC; col.push(c.r, c.g, c.b); rm.push(R0.h > B.H - 0.32 ? 0.25 : 0.82, 0);
        }
      }
      for (let k = 0; k < NR; k++) for (let j = 0; j < nP; j++) {
        const j2 = (j + 1) % nP, a = k * nP + j, b = k * nP + j2, c = (k + 1) * nP + j, d = (k + 1) * nP + j2;
        idx.push(a, c, b, b, c, d);
      }
      // (the flat floor in the middle is the pad's own top)
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aRM', new THREE.Float32BufferAttribute(rm, 2));
      g.setIndex(idx); g.computeVertexNormals();
      // (the winding: the surface faces up into the bowl)
      const n = g.attributes.normal; let up = 0; for (let i = 0; i < n.count; i++) up += n.getY(i);
      if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const t2 = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t2; } g.setIndex(idx); g.computeVertexNormals(); }
      const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; grp.add(m);
    }
    // the deck: from the coping ring out to the block's square edge
    {
      const R0 = rings[0].pts, n = R0.length, hy = Y(B.H);
      const toSq = (p) => {
        // (out from the bowl's middle until the square edge)
        const dx = p[0] - B.cu, dz = p[1] - B.cv, hb = (B.u1 - B.u0) / 2, k = hb / Math.max(Math.abs(dx), Math.abs(dz));
        return [B.cu + dx * k, B.cv + dz * k];
      };
      for (let j = 0; j < n; j++) {
        const a = R0[j], b = R0[(j + 1) % n], A2 = toSq(a), B2 = toSq(b);
        pb.quadOut([a[0], hy, a[1]], [b[0], hy, b[1]], [B2[0], hy, B2[1]], [A2[0], hy, A2[1]], conc, RM.conc, [0, 1, 0]);
      }
      // the coping: a steel pipe round the lip
      const curve = new THREE.CatmullRomCurve3(R0.map(p => new THREE.Vector3(p[0], hy - 0.035, p[1])), true, 'centripetal');
      mb.geo(new THREE.TubeGeometry(curve, 176, 0.04, 6, true), new THREE.Matrix4(), steel, RM.metal);
    }
    // the bank up to the deck from the south (its sides down to the pad)
    {
      const K = D.bank;
      pb.quadOut([K.u0, Y(B.H), K.v0], [K.u1, Y(B.H), K.v0], [K.u1, Y(0), K.v1], [K.u0, Y(0), K.v1], conc, RM.conc, [0, 1, 0.3]);
      for (const u of [K.u0, K.u1]) pb.triOut([u, Y(0), K.v0], [u, Y(B.H), K.v0], [u, Y(0), K.v1], wall, RM.conc, [u < B.cu ? -1 : 1, 0, 0]);
    }
    // --- a quarter pipe: its face along v (smooth), its deck, its back and sides, the coping ---
    const quarter = (Q, dir) => {
      // dir +1: rising toward +u (the east one); -1: rising toward -u (against the bowl)
      const top = dir > 0 ? Q.cop : Q.u0, foot = top - dir * Q.L, TH2 = Math.acos(1 - Q.H / Q.R), NS = 14;
      const prof = [];
      for (let k = 0; k <= NS; k++) { const th = TH2 * k / NS, x = Q.R * Math.sin(th); prof.push([foot + dir * x, skArc(x, Q.R), Q.R * th]); }
      const pos = [], uv = [], col = [], rm = [], idx = [];
      for (let k = 0; k <= NS; k++) for (const v of [Q.v0, Q.v1]) { pos.push(prof[k][0], Y(prof[k][1]), v); uv.push(v, prof[k][2]); col.push(conc.r, conc.g, conc.b); rm.push(0.82, 0); }
      for (let k = 0; k < NS; k++) { const a = k * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aRM', new THREE.Float32BufferAttribute(rm, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const n = g.attributes.normal; if (n.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t2 = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t2; } g.setIndex(idx); g.computeVertexNormals(); }
      const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; grp.add(m);
      // the sides: the profile down to the pad
      for (const v of [Q.v0, Q.v1]) for (let k = 0; k < NS; k++) pb.quadOut([prof[k][0], Y(0), v], [prof[k + 1][0], Y(0), v], [prof[k + 1][0], Y(prof[k + 1][1]), v], [prof[k][0], Y(prof[k][1]), v], wall, RM.conc, [0, 0, v > 0 ? 1 : -1]);
      // the coping
      mb.geo(new THREE.CylinderGeometry(0.04, 0.04, Q.v1 - Q.v0, 8).rotateX(Math.PI / 2), M4(top, Y(Q.H) - 0.035, (Q.v0 + Q.v1) / 2), steel, RM.metal);
      return top;
    };
    {
      const Q = D.qpE, top = quarter(Q, 1);
      pb.box(top, Q.u1, Y(0), Y(Q.H), Q.v0, Q.v1, conc, RM.conc);
      // a guard rail along the back of the deck
      for (let v = Q.v0 + 0.3; v <= Q.v1 - 0.29; v += (Q.v1 - Q.v0 - 0.6) / 4) mb.box(Q.u1 - 0.08, Q.u1 - 0.03, Y(Q.H), Y(Q.H + 1.0), v - 0.025, v + 0.025, dark, RM.metal);
      mb.geo(new THREE.CylinderGeometry(0.03, 0.03, Q.v1 - Q.v0 - 0.5, 8).rotateX(Math.PI / 2), M4(Q.u1 - 0.055, Y(Q.H + 1.0), (Q.v0 + Q.v1) / 2), dark, RM.metal);
    }
    quarter(D.qpW, -1);
    // --- the funbox: ramps up both ends, a flat top, angle iron on the edges ---
    {
      const F = D.box, a = F.u0 - F.ramp, b = F.u1 + F.ramp;
      pb.quadOut([a, Y(0), F.v0], [F.u0, Y(F.H), F.v0], [F.u0, Y(F.H), F.v1], [a, Y(0), F.v1], conc, RM.conc, [-0.3, 1, 0]);
      pb.quadOut([F.u0, Y(F.H), F.v0], [F.u1, Y(F.H), F.v0], [F.u1, Y(F.H), F.v1], [F.u0, Y(F.H), F.v1], conc, RM.conc, [0, 1, 0]);
      pb.quadOut([F.u1, Y(F.H), F.v0], [b, Y(0), F.v0], [b, Y(0), F.v1], [F.u1, Y(F.H), F.v1], conc, RM.conc, [0.3, 1, 0]);
      for (const v of [F.v0, F.v1]) {
        const o = [0, 0, v > (F.v0 + F.v1) / 2 ? 1 : -1];
        pb.triOut([a, Y(0), v], [F.u0, Y(0), v], [F.u0, Y(F.H), v], wall, RM.conc, o);
        pb.quadOut([F.u0, Y(0), v], [F.u1, Y(0), v], [F.u1, Y(F.H), v], [F.u0, Y(F.H), v], wall, RM.conc, o);
        pb.triOut([F.u1, Y(0), v], [b, Y(0), v], [F.u1, Y(F.H), v], wall, RM.conc, o);
        mb.box(F.u0, F.u1, Y(F.H) - 0.04, Y(F.H) + 0.004, v - 0.02, v + 0.02, steel, RM.metal);
      }
    }
    // --- the ledges: concrete, steel-edged ---
    for (const L of D.ledges) {
      pb.box(L.u0, L.u1, Y(0), Y(L.H), L.v0, L.v1, conc, RM.conc);
      for (const v of [L.v0, L.v1]) mb.box(L.u0, L.u1, Y(L.H) - 0.035, Y(L.H) + 0.004, v - 0.015, v + 0.015, steel, RM.metal);
    }
    // --- the platform, its stair set and the bank up to it ---
    {
      const Pl = D.plat, St = D.stairs, K2 = D.bank2;
      pb.box(Pl.u0, Pl.u1, Y(0), Y(Pl.H), Pl.v0, Pl.v1, conc, RM.conc);
      const tw = (St.u1 - St.u0) / St.n;
      for (let k = 0; k < St.n; k++) { const h = Pl.H * (St.n - k) / (St.n + 1); pb.box(St.u0 + k * tw, St.u0 + (k + 1) * tw, Y(0), Y(h), St.v0, St.v1, conc, RM.conc); mb.box(St.u0 + (k + 1) * tw - 0.04, St.u0 + (k + 1) * tw, Y(h) - 0.02, Y(h) + 0.003, St.v0, St.v1, yellow, RM.paint); }
      pb.quadOut([K2.u0, Y(0), K2.v0], [K2.u1, Y(0), K2.v0], [K2.u1, Y(Pl.H), K2.v1], [K2.u0, Y(Pl.H), K2.v1], conc, RM.conc, [0, 1, -0.2]);
      for (const u of [K2.u0, K2.u1]) pb.triOut([u, Y(0), K2.v0], [u, Y(0), K2.v1], [u, Y(Pl.H), K2.v1], wall, RM.conc, [u < 0.5 ? -1 : 1, 0, 0]);
    }
    // --- the rails: round steel bars on posts ---
    for (const R of D.rails) {
      const [u0, v0, h0] = R.a, [u1, v1, h1] = R.b, L = Math.hypot(u1 - u0, v1 - v0, h1 - h0);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((u1 - u0) / L, (h1 - h0) / L, (v1 - v0) / L));
      mb.geo(new THREE.CylinderGeometry(0.03, 0.03, L, 10), new THREE.Matrix4().compose(new THREE.Vector3((u0 + u1) / 2, Y((h0 + h1) / 2), (v0 + v1) / 2), q, new THREE.Vector3(1, 1, 1)), steel, RM.metal);
      // (posts down to whatever's under them)
      for (const t of R.name === 'funbox rail' && h0 === h1 ? [0.06, 0.94] : [0.05, 0.5, 0.95]) {
        const u = lerp(u0, u1, t), v = lerp(v0, v1, t), top = lerp(h0, h1, t), base = skParkH(u, v);
        if (top - base > 0.06) mb.box(u - 0.022, u + 0.022, Y(base), Y(top) - 0.02, v - 0.022, v + 0.022, steel, RM.metal);
      }
    }
    const cm = new THREE.Mesh(pb.build(), mat); cm.castShadow = true; cm.receiveShadow = true; grp.add(cm);
    const mm = new THREE.Mesh(mb.build(), metalMat); mm.castShadow = true; mm.receiveShadow = true; grp.add(mm);
    this.paint(grp);
    this.signBuild(grp);
    grp.updateMatrixWorld(true);
  },
  // the graffiti: original pieces on the walls (an atlas of eight, laid on quads just off the concrete)
  paint(grp) {
    const W = 2048, H = 512, cw = 512, ch = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), R = mulberry32(22424);
    const fills = ['#f2d22e', '#3fb8e8', '#e8402e', '#4ad24a', '#c84ae8', '#ff8a2a', '#f06aa8', '#9ad8ff', '#f2efe6'];
    SK_GRAF.forEach((word, i) => {
      const x = (i % 4) * cw, y = Math.floor(i / 4) * ch;
      g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip();
      // (a cloud of colour behind some of them, sprayed)
      if (i % 3 !== 1) { const cc = fills[Math.floor(R() * fills.length)]; for (let k = 0; k < 60; k++) { g.fillStyle = cc + '22'; g.beginPath(); g.arc(x + 40 + R() * (cw - 80), y + 50 + R() * (ch - 100), 14 + R() * 30, 0, TAU); g.fill(); } }
      g.translate(x + cw / 2, y + ch * 0.54); g.rotate((R() - 0.5) * 0.22); g.transform(1, 0, (R() - 0.5) * 0.4, 1, 0, 0);
      const fill = fills[Math.floor(R() * fills.length)], fill2 = fills[Math.floor(R() * fills.length)], line = R() < 0.65 ? '#111111' : '#f2efe6';
      const size = word.length > 7 ? 78 : word.length > 5 ? 96 : 112;
      g.font = `900 ${size}px "Bungee", "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(word).width, sx = Math.min(1.3, (cw - 50) / tw); g.scale(sx, 1.2);
      g.lineJoin = 'round';
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText(word, 7, 7);
      g.lineWidth = 16; g.strokeStyle = line; g.strokeText(word, 0, 0);
      const grd = g.createLinearGradient(0, -size / 2, 0, size / 2); grd.addColorStop(0, fill); grd.addColorStop(1, fill2);
      g.fillStyle = grd; g.fillText(word, 0, 0);
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.65)'; g.strokeText(word, -2, -2);
      // drips, a star or two, an arrow
      g.fillStyle = line; for (let k = 0; k < 5; k++) { const dx = (R() - 0.5) * tw * 0.8, dl = 10 + R() * 38; g.fillRect(dx, size * 0.32, 3, dl); g.beginPath(); g.arc(dx + 1.5, size * 0.32 + dl, 3.5, 0, TAU); g.fill(); }
      g.fillStyle = '#f2efe6'; for (let k = 0; k < 3; k++) { const sx2 = (R() - 0.5) * tw, sy2 = (R() - 0.5) * size; g.beginPath(); for (let a = 0; a < 8; a++) { const rr = a % 2 ? 4 : 12, an = a / 8 * TAU; g.lineTo(sx2 + Math.cos(an) * rr, sy2 + Math.sin(an) * rr); } g.fill(); }
      g.restore();
    });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const gb = new GeoBuilder(), white = C(0xffffff), D = SK_PARK, Y = h => this.site.y0 + h;
    let n = 0;
    // a piece on a wall: from a to b along it (u, v), h0..h1 up, out: which way the wall faces
    const piece = (a, b, h0, h1, out) => {
      // (left to right as you face the wall)
      if (-(b[1] - a[1]) * out[0] + (b[0] - a[0]) * out[1] < 0) { const t = a; a = b; b = t; }
      const k = n++ % 8, tu = (k % 4) / 4, tv = 1 - Math.floor(k / 4) / 2, o = 0.012;
      const A = [a[0] + out[0] * o, Y(h0), a[1] + out[1] * o], Bq = [b[0] + out[0] * o, Y(h0), b[1] + out[1] * o], C2 = [b[0] + out[0] * o, Y(h1), b[1] + out[1] * o], D2 = [a[0] + out[0] * o, Y(h1), a[1] + out[1] * o];
      gb.quad(A, Bq, C2, D2, white, [tu, tv - 0.5], [tu + 0.25, tv - 0.5], [tu + 0.25, tv], [tu, tv]);
    };
    const B = D.bowl, Q = D.qpE, Pl = D.plat;
    piece([B.u0 + 0.6, B.v1], [B.u0 + 5.4, B.v1], 0.15, 1.55, [0, 1]); piece([B.u0 + 5.6, B.v1], [D.bank.u0 - 0.3, B.v1], 0.2, 1.5, [0, 1]);
    piece([B.u0, B.v1 - 0.8], [B.u0, B.v1 - 6.2], 0.15, 1.6, [-1, 0]); piece([B.u0, B.v0 + 7], [B.u0, B.v0 + 1.2], 0.2, 1.55, [-1, 0]);
    piece([B.u1 - 1, B.v0], [B.u1 - 6.6, B.v0], 0.15, 1.6, [0, -1]); piece([B.u0 + 7.4, B.v0], [B.u0 + 1.2, B.v0], 0.2, 1.5, [0, -1]);
    piece([Q.u1, Q.v1 - 1], [Q.u1, Q.v1 - 8], 0.1, 1.45, [1, 0]); piece([Q.u1, Q.v0 + 9], [Q.u1, Q.v0 + 2], 0.1, 1.45, [1, 0]);
    piece([Pl.u0, Pl.v0 + 0.6], [Pl.u0, Pl.v1 - 0.6], 0.05, 0.78, [-1, 0]); piece([Pl.u1 - 0.3, Pl.v1], [Pl.u0 + 0.5, Pl.v1], 0.05, 0.78, [0, 1]);
    piece([D.box.u0 + 0.1, D.box.v1], [D.box.u1 - 0.1, D.box.v1], 0.04, 0.58, [0, 1]);
    piece([D.ledges[0].u0 + 0.5, D.ledges[0].v1], [D.ledges[0].u0 + 3.5, D.ledges[0].v1], 0.03, 0.43, [0, 1]);
    const gm = new THREE.Mesh(gb.build(), m); gm.renderOrder = 2; grp.add(gm);
  },
  // the challenge board: a sign on two posts by the way in, the challenges on it (ticked as they're won)
  signBuild(grp) {
    const s = this.site, sd = s.side, D = SK_PARK;
    // (just off the pad on the street side, a few metres along from the middle)
    const u = sd.u ? Math.sign(sd.u) * (D.hu + 1.4) : 12, v = sd.v ? Math.sign(sd.v) * (D.hv + 1.4) : 8;
    const face = sd.u ? (sd.u > 0 ? Math.PI / 2 : -Math.PI / 2) : (sd.v > 0 ? 0 : Math.PI);
    const g = groundHeight(...this.toW(u, v));
    const sg = this.sign = { u, v, face, y: g };
    const c = sg.canvas = document.createElement('canvas'); c.width = 512; c.height = 640;
    const tex = sg.tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Group(); board.position.set(u, g, v); board.rotation.y = face; grp.add(board);
    const pm = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.6, metalness: 0.4 });
    for (const x of [-0.8, 0.8]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.08), pm); p.position.set(x, 1.2, -0.05); p.castShadow = true; board.add(p); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.1, 0.06), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.7 })); back.position.set(0, 1.42, -0.04); back.castShadow = true; board.add(back);
    const face2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, color: 0xdddddd })); face2.position.set(0, 1.42, -0.005); board.add(face2);
    this.signDraw();
    // the old board somebody left, leaning on the post (yours if you want it)
    const fb = this.foundBoard = new THREE.Mesh(this.boardGeo('park'), this.boardMat); fb.castShadow = true;
    fb.position.set(1.05, 0.42, 0.05); fb.rotation.set(-0.25, 0, Math.PI / 2 - 0.05, 'YXZ'); board.add(fb);
    // (where you stand to read it, and to take the board)
    const [ax, az] = this.toW(u + (sd.u ? Math.sign(sd.u) * 1.1 : 0), v + (sd.v ? Math.sign(sd.v) * 1.1 : 0));
    sg.at = { x: ax, z: az };
  },
  signDraw() {
    const sg = this.sign; if (!sg) return;
    const g = sg.canvas.getContext('2d'), S = this.S(), W = 512;
    g.fillStyle = '#16181c'; g.fillRect(0, 0, W, 640);
    g.fillStyle = '#e8b830'; g.fillRect(0, 0, W, 112);
    g.fillStyle = '#16181c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 40px "Big Shoulders Display", "Arial Black", sans-serif'; g.fillText(this.site.name.toUpperCase(), W / 2, 42, 480);
    g.font = '700 26px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('PARK CHALLENGES', W / 2, 86);
    g.textAlign = 'left';
    SK_CHALLENGES.forEach((C, i) => {
      const y = 158 + i * 82, won = !!S.won[C.id];
      g.fillStyle = won ? '#7be093' : '#f2efe6'; g.font = '700 30px "Barlow Semi Condensed", Arial, sans-serif';
      g.fillText((won ? '✓ ' : '• ') + C.text, 28, y, 456);
      g.fillStyle = won ? '#7be093' : '#e8b830'; g.font = '600 24px "Barlow Semi Condensed", Arial, sans-serif';
      g.fillText(`$${C.cash.toLocaleString('en-US')}${C.board ? ' and the ' + SK_BOARDS[C.board].name : ''}${won ? ' · done' : ''}`, 52, y + 32, 430);
    });
    g.fillStyle = '#9aa4b2'; g.font = '600 22px "Barlow Semi Condensed", Arial, sans-serif';
    g.fillText(S.best ? `Your best line here: ${S.best.toLocaleString('en-US')}` : 'Skate at your own risk. No bikes.', 28, 604);
    sg.tex.needsUpdate = true;
  },
  // ---------- for walking about: walls you can't walk through, tops you can stand on ----------
  wRect(u0, u1, v0, v1) { const a = this.toW(u0, v0), b = this.toW(u1, v1); return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) }; },
  colliders() {
    const s = this.site, D = SK_PARK, y0 = s.y0;
    const box = (u0, u1, v0, v1, h) => { const b = Object.assign(this.wRect(u0, u1, v0, v1), { h: y0 + h, kind: 'solid', isBox: true, skate: true }); City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); this.boxes.push(b); };
    // a walkable top: flat (h0), or rising from h0 to h1 toward +u ('u') or +v ('v')
    const slab = (u0, u1, v0, v1, h0, h1, dir) => {
      const r = this.wRect(u0, u1, v0, v1);
      if (!dir) { City.slabs.push(Object.assign(r, { y: y0 + h0 })); return; }
      const ax = dir === 'u' ? [s.ex, s.ez] : [s.fx, s.fz], axis = Math.abs(ax[0]) > 0.5 ? 'x' : 'z', sgn = axis === 'x' ? ax[0] : ax[1];
      City.slabs.push(Object.assign(r, { axis, ya: y0 + (sgn > 0 ? h0 : h1), yb: y0 + (sgn > 0 ? h1 : h0) }));
    };
    const B = D.bowl, t = 0.3;
    box(B.u0, B.u1, B.v0, B.v0 + t, B.H); box(B.u0, B.u1, B.v1 - t, B.v1, B.H); box(B.u0, B.u0 + t, B.v0, B.v1, B.H); box(B.u1 - t, B.u1, B.v0, B.v1, B.H);
    // (the deck round the bowl; inside, the walls in three straight pieces each side for walking up and down)
    const cop = B.hb;
    slab(B.u0, B.u1, B.v0, B.cv - cop, B.H); slab(B.u0, B.u1, B.cv + cop, B.v1, B.H); slab(B.u0, B.cu - cop, B.v0, B.v1, B.H); slab(B.cu + cop, B.u1, B.v0, B.v1, B.H);
    const segs = [0, 0.45, 0.8, 1];
    for (let k = 0; k < 3; k++) {
      // (da, db: how far in from the coping; ha, hb: the heights there. slab() rises from h0 at its low end to h1, so
      // the walls on the low side go in high end first)
      const da = B.L * segs[k], db = B.L * segs[k + 1], ha = skArc(B.L - da, B.R), hb = skArc(B.L - db, B.R), st = B.hb - B.r;
      slab(B.cu - st, B.cu + st, B.cv - cop + da, B.cv - cop + db, ha, hb, 'v'); slab(B.cu - st, B.cu + st, B.cv + cop - db, B.cv + cop - da, hb, ha, 'v');
      slab(B.cu - cop + da, B.cu - cop + db, B.cv - st, B.cv + st, ha, hb, 'u'); slab(B.cu + cop - db, B.cu + cop - da, B.cv - st, B.cv + st, hb, ha, 'u');
    }
    const K = D.bank; slab(K.u0, K.u1, K.v0, K.v1, B.H, 0, 'v');
    // the quarter pipes (their faces in three straight pieces), their decks
    const Q = D.qpE;
    for (let k = 0; k < 3; k++) { const xa = Q.L * segs[k], xb = Q.L * segs[k + 1]; slab(Q.cop - Q.L + xa, Q.cop - Q.L + xb, Q.v0, Q.v1, skArc(xa, Q.R), skArc(xb, Q.R), 'u'); }
    slab(Q.cop, Q.u1, Q.v0, Q.v1, Q.H); box(Q.cop + 0.25, Q.u1, Q.v0, Q.v1, Q.H);
    const W2 = D.qpW;
    for (let k = 0; k < 3; k++) { const xa = W2.L * segs[k], xb = W2.L * segs[k + 1]; slab(W2.u0 + W2.L - xb, W2.u0 + W2.L - xa, W2.v0, W2.v1, skArc(xb, W2.R), skArc(xa, W2.R), 'u'); }
    const F = D.box;
    slab(F.u0, F.u1, F.v0, F.v1, F.H); box(F.u0, F.u1, F.v0, F.v1, F.H);
    slab(F.u0 - F.ramp, F.u0, F.v0, F.v1, 0, F.H, 'u'); slab(F.u1, F.u1 + F.ramp, F.v0, F.v1, F.H, 0, 'u');
    for (const L of D.ledges) { slab(L.u0, L.u1, L.v0, L.v1, L.H); box(L.u0, L.u1, L.v0, L.v1, L.H); }
    const Pl = D.plat, St = D.stairs, K2 = D.bank2;
    slab(Pl.u0, Pl.u1, Pl.v0, Pl.v1, Pl.H); box(Pl.u0, Pl.u1, Pl.v0, Pl.v1, Pl.H);
    slab(St.u0, St.u1 + 0.3, St.v0, St.v1, Pl.H, 0, 'u');
    slab(K2.u0, K2.u1, K2.v0, K2.v1, 0, Pl.H, 'v');
    // the flat rail: low enough to step over
    const fr = D.rails[3]; box(fr.a[0], fr.b[0], fr.a[1] - 0.04, fr.a[1] + 0.04, fr.a[2]);
  },
  grassMask(G) {
    const s = this.site; if (!s || !G.cs || !G.mask) return;
    const x0 = s.x0 - 0.3, x1 = s.x1 + 0.3, z0 = s.z0 - 0.3, z1 = s.z1 + 0.3;
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0], 3));
    const m = new THREE.Mesh(mg, G.mask.material); m.frustumCulled = false; G.cs.add(m);
  },
  // ---------- what you can grind: the park's rails and edges, the benches, the curbs (found as you go) ----------
  mkLine(ax, az, ay, bx, bz, by, kind, name, ref) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1e-6;
    return { ax, az, ay, bx, bz, by, dx: dx / len, dz: dz / len, len, kind, name, ref, slope: (by - ay) / len };
  },
  indexLines() {
    const add = (L) => {
      const i0 = Math.floor(Math.min(L.ax, L.bx) / 16), i1 = Math.floor(Math.max(L.ax, L.bx) / 16), j0 = Math.floor(Math.min(L.az, L.bz) / 16), j1 = Math.floor(Math.max(L.az, L.bz) / 16);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 65536 + j; let a = this.lineGrid.get(k); if (!a) this.lineGrid.set(k, a = []); a.push(L); }
    };
    if (this.site) {
      const s = this.site, D = SK_PARK, y0 = s.y0, inset = 0.06;
      const edge = (u0, v0, u1, v1, h, kind, name) => { const [ax, az] = this.toW(u0, v0), [bx, bz] = this.toW(u1, v1); const L = this.mkLine(ax, az, y0 + h, bx, bz, y0 + h, kind, name); this.parkLines.push(L); add(L); };
      for (const R of D.rails) { const [ax, az] = this.toW(R.a[0], R.a[1]), [bx, bz] = this.toW(R.b[0], R.b[1]); const L = this.mkLine(ax, az, y0 + R.a[2], bx, bz, y0 + R.b[2], 'rail', R.name); L.solid = true; this.parkLines.push(L); add(L); }
      D.ledges.forEach((L, i) => { const nm = i ? 'low ledge' : 'ledge'; edge(L.u0 + 0.05, L.v0 + inset, L.u1 - 0.05, L.v0 + inset, L.H, 'ledge', nm); edge(L.u0 + 0.05, L.v1 - inset, L.u1 - 0.05, L.v1 - inset, L.H, 'ledge', nm); });
      const F = D.box; edge(F.u0, F.v0 + inset, F.u1, F.v0 + inset, F.H, 'ledge', 'funbox'); edge(F.u0, F.v1 - inset, F.u1, F.v1 - inset, F.H, 'ledge', 'funbox');
      const Pl = D.plat; edge(D.bank2.u1 + 0.1, Pl.v0 + inset, Pl.u1 - 0.05, Pl.v0 + inset, Pl.H, 'ledge', 'platform');
    }
    // the benches: along the seat
    for (const b of City.small) {
      if (b.kind !== 'bench') continue;
      const c = Math.cos(b.rot), sn = Math.sin(b.rot), y = groundBase(b.x, b.z) + 0.495;
      const L = this.mkLine(b.x - 0.85 * c, b.z + 0.85 * sn, y, b.x + 0.85 * c, b.z - 0.85 * sn, y, 'bench', 'bench', b); add(L);
    }
  },
  // the lines near (x, z): from the grid, and the curbs of the blocks round you
  linesNear(x, z) {
    const out = this.near; out.length = 0;
    const i = Math.floor(x / 16), j = Math.floor(z / 16);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const L = this.lineGrid.get(a * 65536 + b); if (L) for (const l of L) if (!out.includes(l)) out.push(l); }
    for (const b of City.blocks) {
      if (x < b.x0 - 3 || x > b.x1 + 3 || z < b.z0 - 3 || z > b.z1 + 3) continue;
      if (!b._skc) { const y = CURB; b._skc = [this.mkLine(b.x0, b.z0, y, b.x1, b.z0, y, 'curb', 'curb'), this.mkLine(b.x0, b.z1, y, b.x1, b.z1, y, 'curb', 'curb'), this.mkLine(b.x0, b.z0, y, b.x0, b.z1, y, 'curb', 'curb'), this.mkLine(b.x1, b.z0, y, b.x1, b.z1, y, 'curb', 'curb')]; }
      for (const l of b._skc) out.push(l);
    }
    return out;
  },
  // ---------- the board itself ----------
  boardGeo(key) {
    if (this.geos[key]) return this.geos[key];
    const B = SK_BOARDS[key] || SK_BOARDS.park, pb = new PBRBuilder(), deck = _c(B.deck), art = _c(B.art), art2 = _c(B.art2), grip = _c('#1a1a1c'), metal = _c('#b8bcc2'), wheel = _c(B.wheel);
    const W = 0.2, T = 0.012, mid = 0.27, kick = 0.13, ka = 0.36, gripRM = [0.95, 0];
    pb.geo(new THREE.BoxGeometry(W, T, 2 * mid), M4(0, -T / 2, 0), deck, RM.wood);
    pb.geo(new THREE.BoxGeometry(W - 0.006, 0.002, 2 * mid), M4(0, 0.001, 0), grip, gripRM);
    // (the graphic underneath: a band and a stripe)
    pb.geo(new THREE.BoxGeometry(W - 0.012, 0.002, 2 * mid - 0.04), M4(0, -T - 0.001, 0), art, RM.paint);
    pb.geo(new THREE.BoxGeometry(0.05, 0.002, 2 * mid - 0.12), M4(0, -T - 0.0025, 0), art2, RM.paint);
    for (const s of [1, -1]) {
      const cz = s * (mid + Math.cos(ka) * kick / 2), cy = Math.sin(ka) * kick / 2, ez = s * (mid + Math.cos(ka) * kick), ey = Math.sin(ka) * kick;
      pb.geo(new THREE.BoxGeometry(W, T, kick), M4(0, cy - T / 2, cz, -s * ka, 0, 0), deck, RM.wood);
      pb.geo(new THREE.BoxGeometry(W - 0.006, 0.002, kick), M4(0, cy + 0.001, cz, -s * ka, 0, 0), grip, gripRM);
      pb.geo(new THREE.CylinderGeometry(W / 2, W / 2, T, 14, 1, false, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), M4(0, ey - T / 2, ez, -s * ka, 0, 0), deck, RM.wood);
      pb.geo(new THREE.CylinderGeometry(W / 2 - 0.003, W / 2 - 0.003, 0.002, 14, 1, false, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), M4(0, ey + 0.001, ez, -s * ka, 0, 0), grip, gripRM);
      // the truck: baseplate, kingpin, hanger and axle, two wheels
      const z = s * 0.21;
      pb.geo(new THREE.BoxGeometry(0.06, 0.012, 0.09), M4(0, -T - 0.006, z), metal, RM.metal);
      pb.geo(new THREE.BoxGeometry(0.035, 0.035, 0.035), M4(0, -T - 0.03, z), metal, RM.metal);
      pb.geo(new THREE.BoxGeometry(0.12, 0.024, 0.026), M4(0, -0.062, z), metal, RM.metal);
      pb.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), M4(0, -0.073, z, 0, 0, Math.PI / 2), metal, RM.metal);
      for (const x of [-0.088, 0.088]) pb.geo(new THREE.CylinderGeometry(0.027, 0.027, 0.032, 12), M4(x, -0.073, z, 0, 0, Math.PI / 2), wheel, [0.55, 0]);
    }
    const g = pb.build(); this.geos[key] = g; return g;
  },
  setBoardLook(mesh, key) { if (mesh.userData.key !== key) { mesh.geometry = this.boardGeo(key); mesh.userData.key = key; } },
  // ---------- getting a board ----------
  give(key, quiet) {
    const S = this.S();
    S.owned[key] = true; S.board = key; S.has = true;
    if (!quiet) HUD.toast(`${SK_BOARDS[key].name}: it's in your stuff. ${IS_TOUCH ? 'The enter button drops it to ride' : 'Z drops it to ride'}`, 'money');
    HUD.hint('skateGot', IS_TOUCH ? 'You\'ve got a skateboard: on a sidewalk, a road or the skatepark, the enter button drops it at your feet and you\'re riding.' : 'You\'ve got a skateboard: Z drops it at your feet on a sidewalk, a road or the skatepark, and you\'re riding. F or Z picks it up.');
    Save.write && Save.write();
  },
  openShop() {
    const S = this.S();
    HUD.openShop('custom', {
      title: 'Skateboards',
      sub: 'Complete boards, ready to ride. The one you pick goes in your stuff: Z drops it at your feet.',
      items: () => SK_BOARD_ORDER.filter(k => !SK_BOARDS[k].prize || S.owned[k]).filter(k => k !== 'park' || S.owned.park).map(k => {
        const B = SK_BOARDS[k], mine = !!S.owned[k], cur = S.board === k;
        return { id: 'sk:' + k, name: cur ? `${B.name} (yours, riding it)` : mine ? `Ride your ${B.name}` : B.name, desc: B.desc, price: mine ? 0 : B.price, owned: cur, ownedText: 'Yours', ...(mine ? { btnText: 'Take it' } : {}), custom: () => this.give(k) };
      }),
    });
  },
  // the SURF SHOP's wall of decks and the counter that sells them (added to the clothes shops' fit, below)
  shopFit(Bd, W, D, R, s, f) {
    const pb = Bd.pb, n = Math.max(0, Math.min(6, Math.floor((D - 4.6) / 0.34)));
    for (let k = 0; k < n; k++) {
      const z = -3.5 - k * 0.34, key = SK_BOARD_ORDER[1 + (k % 2)], B = SK_BOARDS[key];
      pb.box(W - 0.07, W - 0.05, IN_F + 0.95, IN_F + 1.75, z - 0.1, z + 0.1, _ic(k % 3 === 2 ? '#e8502a' : B.deck), RM.paint);
      pb.box(W - 0.075, W - 0.069, IN_F + 1.05, IN_F + 1.65, z - 0.03, z + 0.03, _ic(B.art), RM.paint);
      for (const y of [1.15, 1.55]) pb.box(W - 0.1, W - 0.07, IN_F + y - 0.03, IN_F + y + 0.03, z - 0.09, z + 0.09, _ic(B.wheel), [0.6, 0]);
    }
    if (n) f.spots.push({ x: W - 0.9, z: -3.5 - (n - 1) * 0.17, r: 1.2, text: 'Skateboards', fn: () => Skate.openShop() });
  },
  // ---------- dropping it and stepping on ----------
  canDrop() {
    const P = Player;
    if (!this.has()) return 'You haven\'t got a board';
    if (P.vehicle || P.state !== 'foot' || !P.onGround || P.cover || P.coverGo || P.rag || Game.over) return 'Not now';
    if ((typeof Interiors !== 'undefined' && Interiors.inside) || (typeof Burglary !== 'undefined' && Burglary.inside)) return 'Not indoors';
    if ((P.wadeDepth || 0) > 0.12) return 'Not in the water';
    const sf = this.surface(P.x, P.z);
    if (sf !== 'smooth') return sf === 'grass' ? 'Too rough for a board on the grass: find a sidewalk, a road or the skatepark' : 'The wheels would just dig in here: find a sidewalk, a road or the skatepark';
    return null;
  },
  drop() {
    const why = this.canDrop();
    if (why) { HUD.toast(why); return false; }
    const P = Player, B = this.board(), S = this.S();
    const sp = Math.min(Math.hypot(P.vx, P.vz), 4.2), h = Math.hypot(P.vx, P.vz) > 0.5 ? Math.atan2(P.vx, P.vz) : P.h;
    this.start(P.x, P.z, h, sp);
    S.has = false; S.rides = (S.rides || 0) + 1;
    HUD.hint('skate', IS_TOUCH ? 'Riding: push the stick up to kick along, steer to carve, pull back to slow down. Jump ollies; in the air the action button kickflips. Hold Run for a manual. The enter button picks the board up.' : 'Riding: W pushes, A and D carve, S drags a foot. Space ollies; in the air Q kickflips, R shove-its, A and D spin. Ollie onto a curb, a bench, a ledge or a rail to grind it. Shift for a manual. F or Z picks the board up.');
    void B;
    return true;
  },
  start(x, z, h, v) {
    const P = Player, a = P.anim, y = this.groundAt(x, z, P.y);
    this.prevGun = Arsenal.cur !== 'fists' ? Arsenal.cur : null;
    if (this.prevGun) Arsenal.select('fists');
    this.me = { x, z, y, h, v, vx: 0, vz: 0, vy: 0, air: false, airT: 0, grind: null, manual: 0, man: 0, push: -1, pushW: 0, spin: 0, spinV: 0, flip: 0, flipV: 0, shove: 0, shoveV: 0, tricks: null, pitch: 0, roll: 0, lean: 0, crouch: 0, feetUp: 0, t: 0, quiet: 0, pose: mkPose({}), root: new THREE.Matrix4(), prevSpin: 0, turnT: 0 };
    this.line = null;
    P.state = 'skate'; P.vehicle = null; P.crouch = false; P.dancing = false; P.vy = 0;
    a.clip = null; a.atk = null; a.guard = 0; a.block = 0; a.crouch = 0; a.seat = 0; a.over = this.me.pose; a.overW = 1; a.legYaw = 0;
    P.rig.startBlend(0.3);
    this.setBoardLook(this.myBoard, this.S().board || 'park');
    this.myBoard.visible = true;
    this.loose = null;
    Audio.click && Audio.click(0.5, 0.6);
  },
  // off the board: picked up (F or Z), or knocked off it
  stop(why) {
    const P = Player, M = this.me; if (!M) return;
    this.me = null;
    P.anim.over = null; P.anim.overW = 0;
    if (this.prevGun && Arsenal.owned(this.prevGun)) Arsenal.select(this.prevGun);
    this.prevGun = null;
    if (why !== 'bail') this.myBoard.visible = false;
    this.hudLine(null);
  },
  pickUp() {
    const M = this.me; if (!M) return false;
    if (M.air || M.grind) return true;
    if (this.line) this.bankLine();
    const P = Player, x = M.x, z = M.z, h = M.h, y = M.y;
    this.stop('pick');
    P.place(x, z, h, y);
    P.vx = Math.sin(h) * Math.min(M.v, 3); P.vz = Math.cos(h) * Math.min(M.v, 3);
    P.rig.startBlend(0.3);
    this.S().has = true;
    Audio.click && Audio.click(0.4, 0.7);
    return true;
  },
  // knocked off: the line's lost, you go down, the board rolls away
  bail(why, vx, vz, up = 1.6) {
    const M = this.me; if (!M) return;
    const P = Player, lost = this.line ? this.lineScore() : 0;
    this.line = null;
    HUD.toast(lost ? `Bailed: ${why}. That line's gone (${lost.toLocaleString('en-US')})` : `Bailed: ${why}`);
    this.lastBail = { why, t: Game.time, lost };
    // the board goes on without you
    const bh = M.h + M.spin;
    this.loose = { x: M.x, z: M.z, y: M.y, h: bh, vx: M.vx || Math.sin(M.h) * M.v, vz: M.vz || Math.cos(M.h) * M.v, vy: M.air ? M.vy : 1.2, roll: 0, rollV: rand(-6, 6), still: 0 };
    const sp = Math.hypot(this.loose.vx, this.loose.vz);
    this.stop('bail');
    P.x = M.x; P.z = M.z; P.y = M.y; P.h = M.h - Math.PI / 2;
    P.knock(vx === undefined ? Math.sin(M.h) * Math.max(1, sp * 0.7) : vx, vz === undefined ? Math.cos(M.h) * Math.max(1, sp * 0.7) : vz, up);
    P.hurt(clamp(3 + sp * 1.2, 3, 14), 'fall');
    Audio.bodyFall && Audio.bodyFall(M.x, M.z, 0.8);
    this.S().bails = (this.S().bails || 0) + 1;
  },
  // pulled off by something else (a teleport, a cutscene, the hospital): the board's back in your stuff
  lost() {
    this.stop('lost');
    this.line = null;
    this.S().has = true;
  },
  // ---------- the line: tricks one after another without a bail ----------
  trick(name, pts, key) {
    const L = this.line || (this.line = { tricks: [], sum: 0, n: 0, inPark: false, rails: {} });
    L.tricks.push(name); L.sum += pts; L.n++; L.last = Game.time;
    if (key) L.rails[key] = true;
    if (this.me && this.inPark(this.me.x, this.me.z)) L.inPark = true;
    this.quietT = 0;
  },
  lineScore() { const L = this.line; return L ? Math.round(L.sum) * L.n : 0; },
  bankLine() {
    const L = this.line; if (!L) return 0;
    this.line = null;
    const sc = Math.round(L.sum) * L.n, S = this.S();
    S.lines = (S.lines || 0) + 1;
    const names = L.tricks.length > 4 ? `${L.tricks.slice(0, 3).join(' + ')} + ${L.tricks.length - 3} more` : L.tricks.join(' + ');
    HUD.toast(`Landed: ${names} · ${sc.toLocaleString('en-US')}`);
    this.lastLine = { score: sc, tricks: L.tricks.slice(), n: L.n, inPark: L.inPark, t: Game.time };
    if (L.inPark) {
      if (sc > (S.best || 0)) { S.best = sc; this.signDraw(); }
      this.challenges(sc, L);
    }
    Save.write && Save.write();
    return sc;
  },
  challenges(sc, L) {
    const S = this.S();
    for (const C of SK_CHALLENGES) {
      if (S.won[C.id]) continue;
      if (C.pts ? sc < C.pts : !L.rails[C.rail]) continue;
      S.won[C.id] = true;
      Game.addCash(C.cash);
      Audio.cash && Audio.cash();
      if (C.board) { S.owned[C.board] = true; if (SK_BOARD_ORDER.indexOf(C.board) > SK_BOARD_ORDER.indexOf(S.board || 'park')) S.board = C.board; }
      HUD.big('Challenge done', `${C.text}: ${fmtMoney(C.cash)}${C.board ? ` and the ${SK_BOARDS[C.board].name}, yours to ride` : ''}`, 'ok');
      this.signDraw();
    }
  },
  // ---------- riding: every frame you're on the board (Player.update, state 'skate') ----------
  ride(dt) {
    const P = Player, M = this.me, a = P.anim;
    if (!M) { P.state = 'foot'; return; }
    dt = Math.min(dt, 0.05);
    M.t += dt;
    const I = Input.state, can = !Game.over && !Game.holdControls && !HUD.shopOpen;
    const B = this.board(), steer = can ? clamp(I.moveX, -1, 1) : 0, throttle = can ? I.moveY : 0;
    const pressed = k => can && Input.pressed.has(k);
    this.quietT = (this.quietT || 0) + dt;
    if (M.grind) this.grindStep(dt, B);
    else if (M.air) this.airStep(dt, B, steer, pressed);
    else this.groundStep(dt, B, steer, throttle, pressed, I);
    if (!this.me) return;     // (bailed, or off it)
    // the line's landed once you've rolled a while without a trick
    if (this.line && !M.air && !M.grind && M.man <= 0 && this.quietT > SKATE.gap) this.bankLine();
    // where you are, for everyone else
    P.x = M.x; P.z = M.z; P.y = M.y; P.h = M.h - Math.PI / 2; P.onGround = !M.air;
    const sp = M.air ? Math.hypot(M.vx, M.vz) : M.v;
    P.vx = M.air ? M.vx : Math.sin(M.h) * M.v; P.vz = M.air ? M.vz : Math.cos(M.h) * M.v; P.vy = M.air ? M.vy : 0;
    // knocked into: cars, and people you run into
    if (this.collide(dt, sp)) return;
    // the body: the pose on the board, the board under it
    this.posePlayer(dt);
    // the camera swings round behind you when you leave the mouse alone
    if (CameraRig.lookT > 1.0 && sp > 1.2 && !M.air) CameraRig.yaw = dampAngle(CameraRig.yaw, M.h + Math.PI, clamp(sp / 4, 0.8, 3.2), dt);
    this.hudLine(M);
  },
  groundStep(dt, B, steer, throttle, pressed, I) {
    const M = this.me, sf = this.surface(M.x, M.z), soft = B === SK_BOARDS.cruiser;
    const fx = Math.sin(M.h), fz = Math.cos(M.h), lx = fz, lz = -fx;   // forward, and to the left (the board's +x)
    // the slope along the board and across it. Where the ground breaks (a ledge's side ahead, the coping, the top of a
    // ramp) the slope is the one you're on, behind you: what's ahead is a wall to stop at or a lip to fly off
    const e = 0.16, y0 = M.y;
    const hF = this.groundAt(M.x + fx * e, M.z + fz * e, y0), hB = this.groundAt(M.x - fx * e, M.z - fz * e, y0);
    const hL = this.groundAt(M.x + lx * e, M.z + lz * e, y0), hR = this.groundAt(M.x - lx * e, M.z - lz * e, y0);
    const sF = (hF - y0) / e, sB = (y0 - hB) / e;
    let g = Math.abs(sF - sB) > 2.5 ? (Math.abs(sB) < 7 ? sB : 0) : (sF + sB) / 2, gl = (hL - hR) / (2 * e);
    if (Math.abs(gl) > 7 || Math.abs(hL - hR) > 0.5) gl = 0;
    g = clamp(g, -6, 6); gl = clamp(gl, -6, 6);
    const cosT = 1 / Math.sqrt(1 + g * g), sinT = g * cosT;
    // pushing: hold W and you kick along, one push after another (none in a manual, none in the sand)
    const wantPush = throttle > 0.3 && M.man <= 0 && sf !== 'rough';
    if (M.push < 0 && wantPush) M.push = 0;
    let kicking = false;
    if (M.push >= 0) {
      M.push += dt / SKATE.pushT;
      kicking = M.push > SKATE.kickA && M.push < SKATE.kickB;
      if (M.push >= 1) { M.push = wantPush ? 0 : -1; if (M.push === 0 && Audio.ready) Audio.noise(Audio.ctx.currentTime, 0.12, 0.05, 'lowpass', 900, 0.8); }
    }
    M.pushW = damp(M.pushW, M.push >= 0 ? 1 : 0, 9, dt);
    const top = sf === 'grass' ? SKATE.grassTop : B.top;
    let acc = -GRAV * sinT;
    if (kicking) acc += SKATE.kick * clamp((top - M.v) / 1.2, 0, 1);
    // rolling resistance, the air, a foot dragged, and what the ground does to the wheels
    let fr = SKATE.roll + SKATE.drag * M.v * M.v;
    if (throttle < -0.3) fr += SKATE.brake;
    if (sf === 'grass') fr += soft ? SKATE.grass * 0.6 : SKATE.grass;
    if (sf === 'rough') {
      if (M.v > SKATE.roughBail) { this.bail('the wheels dug into the sand'); return; }
      fr += 14;
    }
    M.v += acc * dt;
    if (M.v > 0) M.v = Math.max(0, M.v - fr * dt);
    else if (M.v < 0) M.v = Math.min(0, M.v + fr * dt);
    // (rolled back down a slope: a kickturn, round to face where you're going)
    if (M.v < -0.4) { M.h = wrapAngle(M.h + Math.PI); M.v = -M.v; M.spin = wrapAngle(M.spin + Math.PI); }
    M.v = Math.min(M.v, 16);
    // carving (D turns you right: the heading comes down): tighter the slower you go; ground sloping across the board
    // pulls you round down it
    const rate = M.v < 0.3 ? 1.6 : clamp(2.9 / (0.55 * M.v + 0.6), 0.7, 2.6);
    M.h = wrapAngle(M.h - steer * rate * dt);
    if (M.v > 0.6 && Math.abs(gl) > 0.05) M.h = wrapAngle(M.h - (GRAV * gl / Math.sqrt(1 + gl * gl)) / M.v * dt * 0.9);
    M.lean = damp(M.lean, clamp(steer * M.v * rate / GRAV * 1.4, -1, 1), 6, dt);
    // a manual: Shift, rolling on the flat
    const manualOK = I.sprint && M.v > 1.2 && Math.abs(g) < 0.3 && M.push < 0 && sf === 'smooth';
    if (manualOK) { if (M.man <= 0) { M.man = 1e-6; Audio.click && Audio.click(0.25, 0.5); } M.man += dt; }
    else if (M.man > 0) this.endManual();
    M.manual = damp(M.manual, M.man > 0 ? 1 : 0, 10, dt);
    M.crouch = damp(M.crouch, M.v > 4 ? 0.25 : 0.1, 4, dt);
    // Space: an ollie
    if (pressed('Space') && M.v >= 0) { this.ollie(B, 1, g, sinT); return; }
    // move along the ground
    const ds = M.v * cosT * dt, nx = M.x + fx * ds, nz = M.z + fz * ds;
    const gy = this.groundAt(nx, nz, M.y), vy = M.v * sinT;
    // into something: a curb, a ledge's side, a wall, the side of a ramp
    if (gy > M.y + Math.max(SKATE.step, Math.abs(vy) * dt * 1.6 + 0.03) && ds > 0) {
      if (M.v > SKATE.bump) { this.bail(gy - M.y < 0.3 ? 'caught the curb' : 'rode into it'); return; }
      M.v = 0; M.push = -1;
    }
    // rail across your path at wheel height
    else if (this.railHit(M.x, M.z, nx, nz, M.y)) { if (M.v > 1.2) { this.bail('rode into the rail'); return; } M.v = 0; }
    // up off a lip: the ground ahead rises less than the slope you're on would carry you (a ramp's top, a kicker, the
    // coping of a quarter pipe: near vertical, and it's straight up and back down the same wall, however slowly you
    // get there: nobody rolls over a vert wall's coping onto the deck)
    else if (gy - M.y < vy * dt * (sB > 1.5 ? 0.9 : 0.6) && (vy > 1.0 || (sB > 1.5 && vy > 0.15))) {
      // (too slow at a vert wall's top for any air: a kickturn on the coping, back down)
      if (sB > 1.5 && vy < 1.3) { M.v = -0.45; return; }
      this.launch(vy, M.v * cosT, Math.max(Math.abs(g), sB));
      return;
    }
    // off an edge: a ledge, a curb down, the stairs
    else if (gy < M.y - Math.max(0.06, Math.abs(ds) * 0.9 + Math.max(0, -vy) * dt)) {
      M.x = nx; M.z = nz;
      M.vx = fx * M.v * cosT; M.vz = fz * M.v * cosT; M.vy = Math.min(0, vy);
      this.goAir(false);
      return;
    }
    else { M.x = nx; M.z = nz; M.y = gy; }
    // walls and posts and things (not the park's own blocks: the ground above takes care of those)
    if (M.v > 0.05) this.wallHit(M, false);
    // the board sits on the ground: pitched with it, rolled with it, a little tilt into the carve
    M.pitch = damp(M.pitch, -Math.atan(g), 18, dt); M.roll = damp(M.roll, Math.atan(gl) + M.lean * 0.12, 14, dt);
    M.spin = damp(M.spin, 0, 9, dt);
  },
  endManual() {
    const M = this.me;
    if (M.man > 0.5) this.trick('Manual', SKATE.pts.Manual + Math.round(M.man * 120));
    M.man = 0;
  },
  railHit(x0, z0, x1, z1, y) {
    if (!this.site || !this.inPark(x1, z1, 1)) return false;
    for (const L of this.parkLines) {
      if (!L.solid) continue;
      // (crossing the bar's line below its top)
      const t = clamp(((x1 - L.ax) * L.dx + (z1 - L.az) * L.dz), 0, L.len), px = L.ax + L.dx * t, pz = L.az + L.dz * t;
      if (t <= 0.01 || t >= L.len - 0.01) continue;
      const top = L.ay + L.slope * t;
      if (y + 0.06 > top - 0.06) continue;
      const s0 = (x0 - L.ax) * -L.dz + (z0 - L.az) * L.dx, s1 = (x1 - L.ax) * -L.dz + (z1 - L.az) * L.dx;
      if ((s0 > 0) !== (s1 > 0) || Math.hypot(x1 - px, z1 - pz) < 0.08) return true;
    }
    return false;
  },
  // walls, posts, cars parked: a knock at speed throws you, slow it just stops you
  wallHit(M, air) {
    const st = Vehicles._st; st.x = M.x; st.z = M.z;
    const mine = this.boxes, inP = this.inPark(M.x, M.z, 1);
    if (inP) for (const b of mine) b.dead = true;
    const hit = resolveCircle(st, SKATE.r, M.y + 0.05, c => !c.isBox && (air || this.me.grind) && c.kind !== 'solid' && c.kind !== 'tree');
    if (inP) for (const b of mine) b.dead = false;
    if (!hit) return false;
    const pl = Math.hypot(st.px, st.pz) || 1, nx = st.px / pl, nz = st.pz / pl;
    const vx = air ? M.vx : Math.sin(M.h) * M.v, vz = air ? M.vz : Math.cos(M.h) * M.v, into = -(vx * nx + vz * nz);
    M.x = st.x; M.z = st.z;
    if (into > SKATE.bump) { this.bail('hit the wall', nx * 1.5, nz * 1.5); return true; }
    if (air) { M.vx += nx * into; M.vz += nz * into; }
    else { M.v *= 0.3; }
    return false;
  },
  // ---------- the air ----------
  ollie(B, k, g, sinT) {
    const M = this.me;
    if (M.man > 0) this.endManual();
    const fx = Math.sin(M.h), fz = Math.cos(M.h), cosT = 1 / Math.sqrt(1 + g * g);
    M.vx = fx * M.v * cosT; M.vz = fz * M.v * cosT;
    M.vy = B.pop * k + Math.max(0, M.v * sinT);
    M.olliePending = true;
    this.goAir(false);
    if (Audio.ready) { const t = Audio.ctx.currentTime; Audio.noise(t, 0.05, 0.3, 'bandpass', 1700, 2.2); Audio.tone(t, 240, 0.06, 0.12, 'triangle', null, 0.001, 120); }
  },
  // off the top of a transition: a near-vertical one sends you straight up and back down it (the board turns round in
  // the air on its own if you don't turn it yourself)
  launch(vy, vh, g) {
    const M = this.me;
    const fx = Math.sin(M.h), fz = Math.cos(M.h);
    M.vx = fx * vh; M.vz = fz * vh; M.vy = vy;
    M.vert = Math.abs(g) > 1.2;
    if (M.vert) {
      // (the slope's own way up, here: what's left over is what carries you along the lip)
      const gx = this.groundAt(M.x + 0.15, M.z, M.y) - this.groundAt(M.x - 0.15, M.z, M.y), gz = this.groundAt(M.x, M.z + 0.15, M.y) - this.groundAt(M.x, M.z - 0.15, M.y), gl = Math.hypot(gx, gz) || 1;
      const ux = gx / gl, uz = gz / gl, along = M.vx * ux + M.vz * uz;
      M.vx -= ux * along; M.vz -= uz * along;
      M.vy = Math.hypot(vy, along * 0.6);
      // (from just under the coping, on the wall: never off the deck behind it)
      let d = 0.04;
      while (d < 0.4 && this.groundAt(M.x - ux * d, M.z - uz * d, M.y) > M.y - 0.06) d += 0.03;
      M.x -= ux * d; M.z -= uz * d; M.vertX = M.x; M.vertZ = M.z;
    }
    this.goAir(true);
  },
  goAir(lip) {
    const M = this.me;
    if (M.man > 0) this.endManual();
    M.air = true; M.airT = 0; M.push = -1; M.flip = 0; M.flipV = 0; M.shove = 0; M.shoveV = 0; M.spinStart = M.spin; M.airTricks = []; M.lockWait = 0.1; M.fromLip = lip; M.spunMe = false;
    M.y0air = M.y;
  },
  airStep(dt, B, steer, pressed) {
    const M = this.me;
    M.airT += dt; M.lockWait -= dt;
    // the ollie itself counts once you're up
    if (M.olliePending && M.airT > 0.12) { M.olliePending = false; M.airTricks.push(['Ollie', SKATE.pts.Ollie]); }
    // tricks: a kickflip (Q), a pop shove-it (R): one at a time, the board under your feet
    if (M.flipV === 0 && M.shoveV === 0) {
      // (or a click; on a phone, the action button)
      if (pressed('KeyQ') || pressed('KeyJ') || (!Game.over && (Input.clicked || Input.touch.tapped.has('tAct')))) { M.flipV = TAU / 0.42; M.flipN = 'Kickflip'; Audio.whoosh && Audio.whoosh(M.x, M.z, 0.6); }
      else if (pressed('KeyR')) { M.shoveV = Math.PI / 0.38; M.flipN = 'Pop Shove-it'; Audio.whoosh && Audio.whoosh(M.x, M.z, 0.5); }
    }
    if (M.flipV) { M.flip += M.flipV * dt; if (M.flip >= TAU) { M.flip = 0; M.flipV = 0; M.airTricks.push([M.flipN, SKATE.pts.Kickflip]); } }
    if (M.shoveV) { M.shove += M.shoveV * dt; if (M.shove >= Math.PI) { M.shove = 0; M.shoveV = 0; M.h = wrapAngle(M.h); M.spin = wrapAngle(M.spin + Math.PI); M.spinStart = wrapAngle(M.spinStart + Math.PI); M.airTricks.push([M.flipN, SKATE.pts['Pop Shove-it']]); } }
    // A and D spin you; off a vert wall you come round on your own if you don't
    const want = steer ? -steer * 6.5 : 0;
    if (steer) M.spunMe = true;
    if (M.vert && !steer) { const left = wrapAngle(M.spinStart + Math.PI - M.spin), tLeft = Math.max(0.12, (M.vy + Math.sqrt(Math.max(0, M.vy * M.vy + 2 * GRAV * Math.max(0, M.y - M.y0air)))) / GRAV); M.spinV = damp(M.spinV, clamp(left / Math.max(0.08, tLeft * 0.75), -16, 16), 25, dt); }
    else M.spinV = damp(M.spinV, want, steer ? 12 : 8, dt);
    M.spin += M.spinV * dt;
    // flying
    M.vy -= GRAV * dt;
    M.x += M.vx * dt; M.z += M.vz * dt; M.y += M.vy * dt;
    if (M.vert && M.vertX !== undefined) { M.x = damp(M.x, M.vertX, 3, dt); M.z = damp(M.z, M.vertZ, 3, dt); }
    M.crouch = damp(M.crouch, M.airT < 0.5 ? 0.85 : 0.5, 10, dt);
    M.feetUp = damp(M.feetUp, M.flipV || M.shoveV ? 0.16 : 0, 16, dt);
    if (this.wallHit(M, true)) return;
    // a rail or an edge under you, lined up: lock on
    if (M.lockWait <= 0 && M.vy < 2.2 && !M.flipV && !M.shoveV && this.tryLock(B)) return;
    // coming down
    const gy = this.groundAt(M.x, M.z, M.y + 0.4);
    // (the board's tilt eases to the ground coming up under it)
    const fx = Math.sin(M.h + M.spin), fz = Math.cos(M.h + M.spin), e = 0.2;
    const gF = this.groundAt(M.x + fx * e, M.z + fz * e, M.y + 0.4), gB = this.groundAt(M.x - fx * e, M.z - fz * e, M.y + 0.4);
    const tgt = Math.abs(gF - gB) < 1.2 ? -Math.atan((gF - gB) / (2 * e)) : 0;
    M.pitch = damp(M.pitch, M.y - gy < 0.8 ? tgt : M.vert ? tgt * 0.4 : 0, 7, dt); M.roll = damp(M.roll, 0, 6, dt);
    if (M.y <= gy) {
      if (gy - M.y > 0.22 && M.vy > -6 && !M.vert) { this.bail('caught the edge'); return; }
      this.land(gy);
    }
  },
  land(gy) {
    const M = this.me;
    // still flipping: no feet on it
    if (M.flipV || M.shoveV) { M.y = gy; this.bail('the board was still turning'); return; }
    if (M.vy < -10.5) { M.y = gy; this.bail('came down too hard'); return; }
    // the ground here: which way is down it, how steep
    const e = 0.18, gx = (this.groundAt(M.x + e, M.z, gy) - this.groundAt(M.x - e, M.z, gy)) / (2 * e), gz = (this.groundAt(M.x, M.z + e, gy) - this.groundAt(M.x, M.z - e, gy)) / (2 * e);
    const steep = Math.hypot(gx, gz) < 6 ? Math.hypot(gx, gz) : 0, downH = Math.atan2(-gx, -gz);
    const vh = Math.hypot(M.vx, M.vz), boardH = M.h + M.spin;
    // the way you're going: along the ground, or down the slope coming off a wall
    let goH = vh > 0.8 ? Math.atan2(M.vx, M.vz) : steep > 0.5 ? downH : boardH;
    if (steep > 0.5 && vh < 2.5) goH = downH;
    const off = Math.abs(wrapAngle(boardH - goH)), crooked = Math.min(off, Math.PI - off);
    if (crooked > SKATE.crooked) { M.y = gy; this.bail(steep > 0.5 ? 'landed across the slope' : 'landed crooked'); return; }
    // the tricks you landed: the spin, the air, the flips
    const spun = Math.abs(M.spin - M.spinStart);
    const T = M.airTricks;
    // (the half turn a vert wall gives you for nothing doesn't count: only a turn you put in yourself)
    if (M.spunMe) { if (spun > Math.PI * 1.7) T.push(['360', SKATE.pts['360']]); else if (spun > Math.PI * 0.75) T.push(['180', SKATE.pts['180']]); }
    if (M.fromLip && M.airT > 0.45) T.push(['Air', SKATE.pts.Air + Math.round(M.airT * 160)]);
    for (const [n, p] of T) this.trick(n, p);
    // rolling away: the speed along the ground (off a wall, what the drop gives you)
    let v = vh > 0.8 ? vh * Math.abs(Math.cos(goH - Math.atan2(M.vx, M.vz))) : vh;
    if (steep > 0.5) { const sinS = steep / Math.sqrt(1 + steep * steep); v = Math.max(v, -M.vy * sinS + vh * 0.5); }
    M.h = goH; M.v = Math.max(0, v * 0.96); M.spin = 0; M.spinV = 0; M.flip = 0; M.shove = 0; M.feetUp = 0;
    M.y = gy; M.air = false; M.vert = false; M.vertX = undefined; M.vy = 0; M.crouch = 0.75;
    this.landed = (this.landed || 0) + 1;
    if (Audio.ready) { const t = Audio.ctx.currentTime; Audio.noise(t, 0.09, 0.22, 'lowpass', 700, 0.8); Audio.tone(t, 90, 0.08, 0.15, 'sine', null, 0.002, 60); }
  },
  // ---------- grinds ----------
  tryLock(B) {
    const M = this.me, vh = Math.hypot(M.vx, M.vz);
    for (const L of this.linesNear(M.x, M.z)) {
      if (L.ref && !L.ref.alive) continue;
      const t = (M.x - L.ax) * L.dx + (M.z - L.az) * L.dz;
      if (t < 0.12 || t > L.len - 0.12) continue;
      const px = L.ax + L.dx * t, pz = L.az + L.dz * t, lat = Math.hypot(M.x - px, M.z - pz);
      if (lat > SKATE.lockR) continue;
      const top = L.ay + L.slope * t;
      if (M.y < top - 0.16 || M.y > top + 0.32) continue;
      // (a curb only where there's a road on the low side of it)
      if (L.kind === 'curb') { const sx = -L.dz, sz = L.dx; if (!(onRoad(px + sx * 0.8, pz + sz * 0.8) || onRoad(px - sx * 0.8, pz - sz * 0.8))) continue; if (groundHeight(px + sx * 0.6, pz + sz * 0.6) > CURB - 0.05 && groundHeight(px - sx * 0.6, pz - sz * 0.6) > CURB - 0.05) continue; }
      // lined up with it: along it (a 50-50), or across it on a rail or a ledge (a boardslide)
      const bh = M.h + M.spin, dirH = Math.atan2(L.dx, L.dz);
      const gx = vh > 0.8 ? M.vx / vh : Math.sin(bh), gz = vh > 0.8 ? M.vz / vh : Math.cos(bh);
      const along = gx * L.dx + gz * L.dz, ang = Math.acos(clamp(Math.abs(along), 0, 1));
      const boardOff = Math.abs(wrapAngle(bh - dirH)), bAng = Math.min(boardOff, Math.PI - boardOff);
      let slide = false;
      if (ang < 0.72 && bAng < 0.75) slide = false;
      else if (L.kind !== 'curb' && bAng > 0.85 && ang < 1.25) slide = true;
      else continue;
      const dir = along >= 0 ? 1 : -1, v0 = Math.max(slide ? 2.2 : 1.4, Math.abs(vh * along) + (slide ? 0.6 : 0));
      const name = slide ? 'Boardslide' : L.kind === 'curb' ? 'Curb Grind' : L.kind === 'bench' ? 'Bench Grind' : '50-50 Grind';
      M.grind = { L, s: t, dir, slide, name, t: 0, key: L.name };
      M.v = v0; M.h = dir > 0 ? dirH : wrapAngle(dirH + Math.PI);
      M.spin = slide ? (wrapAngle(bh - M.h) > 0 ? Math.PI / 2 : -Math.PI / 2) : (Math.abs(wrapAngle(bh - M.h)) > Math.PI / 2 ? Math.PI : 0);
      M.air = false; M.vert = false; M.vy = 0; M.spinV = 0;
      if (M.olliePending) { M.olliePending = false; M.airTricks.push(['Ollie', SKATE.pts.Ollie]); }
      for (const [n, p] of M.airTricks) this.trick(n, p);
      M.airTricks = [];
      this.grindsDone = (this.grindsDone || 0) + 1;
      if (Audio.ready) Audio.noise(Audio.ctx.currentTime, 0.08, 0.2, 'bandpass', 2400, 1.8);
      return true;
    }
    return false;
  },
  grindStep(dt, B) {
    const M = this.me, G = M.grind, L = G.L;
    G.t += dt;
    // downhill along a sloped rail speeds you up; the scrape slows you
    const rise = L.slope * G.dir;
    M.v += -GRAV * rise / Math.sqrt(1 + rise * rise) * dt;
    M.v -= (G.slide ? SKATE.slideFr : SKATE.grindFr) * dt;
    G.s += M.v * G.dir * dt;
    const top = L.ay + L.slope * G.s;
    M.x = L.ax + L.dx * G.s; M.z = L.az + L.dz * G.s;
    // (the wheels hang either side of a 50-50; a boardslide rides on the deck)
    M.y = top - (G.slide ? 0.088 : 0.025);
    M.pitch = damp(M.pitch, -Math.atan(rise), 20, dt); M.roll = damp(M.roll, 0, 10, dt);
    M.crouch = damp(M.crouch, 0.55, 8, dt); M.feetUp = 0;
    if (Math.random() < dt * 26) FX.sparks(M.x + rand(-0.15, 0.15), top + 0.02, M.z + rand(-0.15, 0.15), 2);
    // off it: the grind counts, and you carry on along the bar's line (down it, on a down rail)
    const cs = 1 / Math.sqrt(1 + rise * rise);
    const done = () => {
      const pts = Math.round((G.slide ? SKATE.pts.Slide : SKATE.pts.Grind) * (L.kind === 'curb' ? 0.7 : 1) + G.t * 140);
      this.trick(G.name, pts, G.t > 0.3 ? G.key : null);
      M.grind = null;
      M.vx = Math.sin(M.h) * M.v * cs; M.vz = Math.cos(M.h) * M.v * cs;
      // (off a slide the board comes back round square)
      if (G.slide) M.spin = 0;
    };
    // Space: pop off it
    if (Input.pressed.has('Space') && !Game.over) {
      done(); M.olliePending = false; this.goAir(false); M.vy = B.pop * 0.85; M.lockWait = 0.25;
      if (Audio.ready) Audio.noise(Audio.ctx.currentTime, 0.05, 0.25, 'bandpass', 1700, 2.2);
      return;
    }
    // off the end, or too slow to stay on
    if (G.s < 0 || G.s > L.len || M.v < 0.5) {
      // (straight on along the next piece, if it carries on from this one)
      if (M.v >= 0.5) for (const N of this.parkLines) if (N !== L && N.kind === L.kind && Math.hypot((G.dir > 0 ? N.ax - L.bx : N.bx - L.ax), (G.dir > 0 ? N.az - L.bz : N.bz - L.az)) < 0.05 && Math.abs(N.dx * L.dx + N.dz * L.dz) > 0.5) { G.L = N; G.s = G.dir > 0 ? 0 : N.len; return; }
      const vy = M.v * rise * cs + 0.4;
      done(); this.goAir(false); M.vy = vy; M.lockWait = 0.3;
      return;
    }
  },
  // ---------- bumping into people and cars ----------
  collide(dt, sp) {
    const P = Player, M = this.me;
    const hitCar = Body.carContact(P, 0.32);
    if (hitCar && hitCar !== true) {
      this.line = null;
      const x = M.x, z = M.z;
      this.stop('bail');
      this.loose = { x, z, y: M.y, h: M.h, vx: hitCar.vx * 0.6, vz: hitCar.vz * 0.6, vy: 2, roll: 0, rollV: 8, still: 0 };
      const s2 = Body.hitByCar(P, hitCar); P.state = 'fly'; P.hurt(Math.min(70, s2 * 2.6), 'car');
      HUD.toast('Hit by a car');
      return true;
    }
    if (hitCar === true) {
      // (nudged out of a stopped car's way: running into one at speed is a bail)
      if (sp > SKATE.bump) { this.bail('ran into a car'); return true; }
      M.x = P.x; M.z = P.z; M.v *= 0.3;
    }
    // people: a knock at speed puts you both down
    if (sp > 2.6) for (const p of Peds.list) {
      if (p.dead || p.rag || p.removed || (p.state === 'sky' && !p.skateLocal) || Math.abs(p.y - M.y) > 1.4) continue;
      const dx = p.x - M.x, dz = p.z - M.z;
      if (dx * dx + dz * dz > 0.62 * 0.62) continue;
      const fx = Math.sin(M.h), fz = Math.cos(M.h);
      if (!p.cop) {
        Body.ragdoll(p, fx * sp * 0.55 + dx, 1.4, fz * sp * 0.55 + dz, 0.6); p.state = 'fly'; p.timer = 0; p.hp -= 6;
        Peds.scare(p.x, p.z, 14, 3);
        Audio.thud && Audio.thud(p.x, p.z);
        this.knocked = (this.knocked || 0) + 1;
      }
      this.bail(p.cop ? 'ran into a cop' : 'ran into somebody', fx * sp * 0.5, fz * sp * 0.5, 1.4);
      return true;
    }
    // into deep water
    const ws = waterSurfaceAt(M.x, M.z);
    if (ws > M.y + 0.25) { const x = M.x, z = M.z; this.stop('water'); this.S().has = true; P.place(x, z, P.h); HUD.toast('Into the water: you hang on to the board'); return true; }
    return false;
  },
  // ---------- the body on the board ----------
  posePlayer(dt) {
    const P = Player, M = this.me, a = P.anim;
    skaterPose(M.pose, { hipX: P.rig.hipX, crouch: M.crouch, lean: M.lean, push: M.push, pushW: M.air ? 0 : M.pushW, feetUp: M.feetUp, manual: M.manual, grind: !!M.grind, t: M.t });
    a.over = M.pose; a.overW = 1; a.guard = 0; a.block = 0; a.crouch = 0; a.atk = null;
    a.update(dt, 0, P.rig.S);
    const bx = M.x, bz = M.z, by = M.y + SKATE.deck;
    const H = M.h + M.spin;
    skRiderRoot(M.root, bx, by, bz, H, M.pitch, M.roll, P.rig.S);
    P.rig.fk(a.p, M.root);
    P.rig.stepBlend(dt);
    Holster.place(P, true);
    skBoardSet(this.myBoard, bx, by + M.feetUp * 0.5, bz, H, M.pitch, M.roll, M.shove, M.flip, M.manual * 0.22);
  },
  // ---------- every frame: the loose board, the locals, the sounds, the HUD ----------
  update(dt) {
    if (!this.ready) return;
    const P = Player;
    if (this.me && P.state !== 'skate') this.lost();
    this.looseStep(dt);
    this.localsStep(dt);
    this.sound(dt);
    // the old board by the sign: there until it's yours
    if (this.foundBoard) this.foundBoard.visible = !this.S().owned.park;
  },
  looseStep(dt) {
    const L = this.loose; if (!L) return;
    const P = Player, b = this.myBoard;
    b.visible = true;
    L.vy -= GRAV * dt; L.x += L.vx * dt; L.z += L.vz * dt; L.y += L.vy * dt; L.roll += L.rollV * dt;
    const g = this.groundAt(L.x, L.z, L.y + 0.3);
    if (L.y < g) { L.y = g; L.vy = Math.abs(L.vy) > 1.5 ? -L.vy * 0.3 : 0; const k = Math.exp(-2.2 * dt); L.vx *= k; L.vz *= k; L.rollV *= Math.exp(-6 * dt); L.roll = damp(L.roll, Math.round(L.roll / Math.PI) * Math.PI, 5, dt); }
    const st = Vehicles._st; st.x = L.x; st.z = L.z; if (resolveCircle(st, 0.2, L.y)) { L.x = st.x; L.z = st.z; L.vx *= -0.3; L.vz *= -0.3; }
    skBoardSet(b, L.x, L.y + SKATE.deck, L.z, L.h, 0, L.roll, 0, 0, 0);
    // (walked off and left it: it's back in your stuff)
    if (!this.me && d2(P.x, P.z, L.x, L.z) > 60 * 60) { this.loose = null; b.visible = false; this.S().has = true; }
  },
  nearLoose() { const L = this.loose, P = Player; return !!(L && !this.me && P.state === 'foot' && !P.vehicle && d2(P.x, P.z, L.x, L.z) < 2.3 * 2.3); },
  atSign() { const sg = this.sign, P = Player; return !!(sg && !this.me && P.state === 'foot' && !P.vehicle && d2(P.x, P.z, sg.at.x, sg.at.z) < 2.4 * 2.4); },
  promptE(key) {
    if (this.nearLoose()) return `${key('E')} Pick up your board`;
    if (this.atSign()) return !this.S().owned.park ? `${key('E')} Take the old board leaning on the sign (it's free)` : `${key('E')} Read the challenge board`;
    return null;
  },
  interact() {
    if (this.me) return this.pickUp();
    if (this.nearLoose()) { this.loose = null; this.myBoard.visible = false; this.S().has = true; Audio.pickup && Audio.pickup(); HUD.toast('Board picked up'); return true; }
    // (on a phone there's no Z: the enter button drops the board when there's nothing else to get into)
    if (IS_TOUCH && this.has() && !Vehicles.nearestEnterable(Player.x, Player.z, 3.2) && !this.atSign() && Player.state === 'foot') return this.drop();
    if (this.atSign()) {
      const S = this.S();
      if (!S.owned.park) { this.give('park'); Audio.pickup && Audio.pickup(); return true; }
      HUD.openShop('custom', { title: this.site.name, sub: `Land a line in the park to win: tricks one after another without a bail, the points times how many tricks. ${S.best ? `Your best line here: ${S.best.toLocaleString('en-US')}.` : ''}`, items: () => SK_CHALLENGES.map(C => ({ id: 'skc:' + C.id, name: C.text, desc: `${fmtMoney(C.cash)}${C.board ? ` and the ${SK_BOARDS[C.board].name}` : ''}`, price: 0, owned: !!S.won[C.id], ownedText: 'Done', btnText: 'To do', ok: false, custom: () => {} })) });
      return true;
    }
    return false;
  },
  // Z drops the board (on foot) or picks it up; F and E pick it up too
  key(code, e) {
    if (Game.state !== 'play' || HUD.shopOpen || (e && e.repeat)) return false;
    if (this.me) {
      if (code === 'KeyZ' || code === 'KeyF' || code === 'KeyE') { Input.pressed.delete(code); this.pickUp(); return true; }
      return false;
    }
    if (code === 'KeyZ' && !Player.vehicle && Player.state === 'foot') {
      if (this.nearLoose()) { this.interact(); return true; }
      if (this.has()) { this.drop(); return true; }
    }
    return false;
  },
  // ---------- the locals: three riding their lines, two on the ledge watching, one filming ----------
  localsStep(dt) {
    const s = this.site; if (!s) return;
    const P = Player, dd = d2(P.x, P.z, s.cx, s.cz), want = dd < 150 * 150 && Game.state === 'play';
    if (!want) { if (this.locals.length && dd > 190 * 190) this.localsOff(); return; }
    if (!this.locals.length) { if (Humans.free.length > 18) this.localsOn(); return; }
    // (somebody cleared them away: start again)
    if (this.locals.some(L => L.p && L.p.removed)) { this.localsOff(); return; }
    let wrote = false;
    for (const L of this.locals) {
      const p = L.p;
      if (p.removed) continue;
      if (L.kind === 'sit' || L.kind === 'film') continue;
      // knocked down: off the line for a bit, then back on
      if (p.rag || p.state === 'fly' || p.state === 'down' || p.state === 'getup' || L.down > 0) {
        if (!L.down) { L.down = 1; L.board.visible = true; skBoardSet(L.board, p.x + 0.6, groundHeight(p.x, p.z) + SKATE.deck, p.z, L.h, 0, Math.PI, 0, 0, 0); }
        if (!p.rag && p.state !== 'fly' && p.state !== 'down' && p.state !== 'getup') { L.down += dt; if (L.down > 4) { L.down = 0; p.state = 'sky'; p.keepOver = true; p.anim.over = L.pose; p.anim.overW = 1; } }
        continue;
      }
      L.t += dt;
      if (L.kind === 'line') this.localLine(L, dt);
      else if (L.kind === 'bowl') this.localBowl(L, dt);
      else this.localQP(L, dt);
      p.x = L.x; p.z = L.z; p.y = p.fixY = L.y; p.h = p.wantH = L.H - Math.PI / 2;
      skaterPose(L.pose, { hipX: p.rig.hipX, crouch: L.crouch, lean: L.lean, push: L.push, pushW: L.pushW, feetUp: L.feetUp || 0, manual: 0, grind: L.grinding, t: L.t });
      p.anim.over = L.pose; p.anim.overW = 1;
      skBoardSet(L.board, L.x, L.y + SKATE.deck + (L.feetUp || 0) * 0.5, L.z, L.H, L.pitch, L.roll, 0, L.flip || 0, 0);
      // (posed on the board, tilted with it: drawn again over the upright pose the crowd code gave them)
      if (d2(L.x, L.z, camera.position.x, camera.position.z) < 110 * 110) { skRiderRoot(L.root, L.x, L.y + SKATE.deck, L.z, L.H, L.pitch, L.roll, p.rig.S); p.rig.fk(L.pose, L.root); Humans.write(p.slot, p.rig); wrote = true; }
      if (L.grinding && Math.random() < dt * 18) FX.sparks(L.x, L.y + 0.05, L.z, 1);
    }
    if (wrote) Humans.flush();
  },
  localsOn() {
    const s = this.site, D = SK_PARK, looks = [
      { shirt: '#16171a', pants: '#3a3f47', hat: 'beanie', hatCol: '#7a1f2a' }, { shirt: '#e8502a', shorts: true, pants: '#2a2b30', hat: 'cap', hatCol: '#1a1a1e' },
      { shirt: '#f2efe6', pants: '#1d2433', hat: false }, { shirt: '#2a4a6a', shorts: true, pants: '#8a7a5a', hat: 'cap', hatCol: '#f2efe6' },
      { shirt: '#4a5238', pants: '#1a1a1e', hat: 'beanie', hatCol: '#1a1a1e' }, { shirt: '#c84ae8', pants: '#3a3d42', hat: false, fem: true },
    ];
    const mk = (u, v, h, i, state) => {
      const [x, z] = this.toW(u, v), lk = Object.assign({ jacket: false, carry: null, phone: state === 'film', backpack: false, shoe: 'sneaker', wealth: 1, age: rand(0, 0.12), glasses: false }, looks[i % looks.length]);
      const p = Peds.spawnAt(x, z, { state, tag: 'skate', noMind: true, h, look: fillLook(lk), force: true });
      p.keepOver = true; p.noSep = true; p.timer = 1e9; p.curious = false; p.skateLocal = true;
      return p;
    };
    const rider = (kind, i) => {
      const p = mk(0, 0, 0, i, 'sky');
      const L = { kind, p, t: rand(0, 20), x: p.x, z: p.z, y: s.y0, H: 0, pitch: 0, roll: 0, lean: 0, crouch: 0.2, push: -1, pushW: 0, pose: mkPose({}), root: new THREE.Matrix4(), down: 0 };
      L.board = new THREE.Mesh(this.boardGeo(SK_BOARD_ORDER[1 + i % 4]), this.boardMat); L.board.castShadow = true; scene.add(L.board);
      this.locals.push(L);
      return L;
    };
    this.lineRoute();
    const a = rider('line', 0); a.s = 0;
    const b = rider('bowl', 1); b.ang = rand(0, Math.PI);
    const c = rider('qp', 2); c.u = 4; c.dir = 1; c.v0 = 6.6;
    // on the ledge, watching (their boards beside them), and one filming
    const L0 = D.ledges[0], face = s.rot ? -Math.PI / 2 : 0;
    for (const [u, i] of [[2.2, 3], [6.4, 4]]) {
      const v = (L0.v0 + L0.v1) / 2, [x, z] = this.toW(u, v), hh = Math.atan2(s.fx, s.fz);
      const p = mk(u, v, hh, i, 'sit');
      p.bench = { s: { alive: true, sitters: 1 }, x, z, h: hh }; p.sitY = s.y0 + L0.H - 0.5; p.anim.benchW = 1; p.busyGest = i === 3 ? 0.3 : 0;
      const bd = new THREE.Mesh(this.boardGeo(SK_BOARD_ORDER[i % 5]), this.boardMat); bd.castShadow = true;
      const [bx, bz] = this.toW(u + 0.75, L0.v1 + 0.35); bd.position.set(bx, s.y0 + 0.02, bz); bd.rotation.set(0, hh + Math.PI / 2, 0); scene.add(bd);
      this.locals.push({ kind: 'sit', p, board: bd });
    }
    {
      const [fxw, fzw] = this.toW(11.5, 2.6), p = mk(11.5, 2.6, 0, 5, 'film'); void fxw; void fzw;
      const [ax, az] = this.toW(6, -1); p.filmAt = { x: ax, z: az }; p.wantH = Math.atan2(ax - p.x, az - p.z);
      this.locals.push({ kind: 'film', p, board: null });
    }
    void face;
  },
  localsOff() {
    for (const L of this.locals) { if (L.p && !L.p.removed) L.p.remove(); if (L.board) scene.remove(L.board); }
    this.locals = [];
  },
  // the street line: along the low ledge in a 50-50, round and over the funbox with a kickflip, back round (a loop
  // through the park in its own frame, smoothed; the height from the park's surface, the ledge and the airs)
  lineRoute() {
    if (this.route) return;
    const pts = [[17.0, -5.4], [16.0, -9.0], [14.3, -9.3], [12.7, -8.52], [10.0, -8.52], [6.5, -8.52], [3.4, -8.52], [2.0, -8.6], [-0.4, -7.4], [-1.2, -3.8], [0.4, -1.3], [2.5, -1.0], [4.6, -1.0], [7.4, -1.0], [9.5, -1.0], [12.8, -1.2], [15.6, -2.4]];
    const n = pts.length, samp = [];
    const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
    const mark = {};
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      mark[i] = samp.length;
      const seg = Math.max(4, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.2));
      for (let k = 0; k < seg; k++) { const t = k / seg; samp.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)]); }
    }
    let L = 0; const S = [0];
    for (let i = 1; i <= samp.length; i++) { const a = samp[i - 1], b = samp[i % samp.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); S.push(L); }
    const at = i => S[mark[i]];
    // the spans: an ollie up onto the ledge, the grind, the drop off it, the kickflip over the funbox's top
    const D = SK_PARK, lh = D.ledges[1].H, fh = D.box.H;
    this.route = { samp, S, L, spans: [
      { a: at(2), b: at(3), ya: 0, yb: lh, bump: 0.3, crouch: 0.8 },
      { a: at(3), b: at(6), grind: lh },
      { a: at(6), b: at(7), ya: lh, yb: 0, bump: 0.06 },
      { a: at(12) + 0.1, b: at(13) - 0.1, ya: fh, yb: fh, bump: 0.42, flip: true, crouch: 0.85 },
    ], push: [[at(7) + 0.5, at(9)], [at(14) + 0.5, at(16)]] };
  },
  localLine(L, dt) {
    const R = this.route, sp = 4.6;
    L.s = (L.s + sp * dt) % R.L;
    // (where along it: the sample, and the next one)
    let i = 0, lo = 0, hi = R.samp.length - 1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (R.S[m] <= L.s) { i = m; lo = m + 1; } else hi = m - 1; }
    const a = R.samp[i], b = R.samp[(i + 1) % R.samp.length], f = (L.s - R.S[i]) / Math.max(1e-6, R.S[i + 1] - R.S[i]);
    const u = lerp(a[0], b[0], f), v = lerp(a[1], b[1], f);
    [L.x, L.z] = this.toW(u, v);
    const [hx, hz] = this.toW(b[0], b[1]), [ax, az] = this.toW(a[0], a[1]);
    L.H = dampAngle(L.H, Math.atan2(hx - ax, hz - az), 14, dt);
    let y = this.site.y0 + skParkH(u, v), crouch = 0.15, flip = 0, grinding = false, inAir = false;
    for (const sp2 of R.spans) {
      if (L.s < sp2.a || L.s > sp2.b) continue;
      const t = (L.s - sp2.a) / (sp2.b - sp2.a);
      if (sp2.grind !== undefined) { y = this.site.y0 + sp2.grind - 0.025; grinding = true; crouch = 0.55; }
      else { y = this.site.y0 + lerp(sp2.ya, sp2.yb, t) + 4 * sp2.bump * t * (1 - t); crouch = sp2.crouch || 0.6; inAir = true; if (sp2.flip) flip = t * TAU; }
    }
    L.y = y; L.flip = flip; L.grinding = grinding; L.crouch = damp(L.crouch, crouch, 10, dt);
    L.feetUp = flip ? Math.sin(flip / 2) * 0.16 : 0;
    // pushing on the straights
    const pushing = R.push.some(q => L.s > q[0] && L.s < q[1]) && !inAir;
    if (pushing) { L.push = (L.push < 0 ? 0 : L.push + dt / SKATE.pushT) % 1; } else if (L.push >= 0) { L.push += dt / SKATE.pushT; if (L.push >= 1) L.push = -1; }
    L.pushW = damp(L.pushW, L.push >= 0 ? 1 : 0, 8, dt);
    // the board along the ground under it
    const fx = Math.sin(L.H), fz = Math.cos(L.H), hF = this.parkY(L.x + fx * 0.2, L.z + fz * 0.2), hB = this.parkY(L.x - fx * 0.2, L.z - fz * 0.2);
    L.pitch = damp(L.pitch, inAir || grinding ? 0 : Math.abs(hF - hB) < 0.3 ? -Math.atan((hF - hB) / 0.4) : 0, 12, dt);
    L.roll = 0; L.lean = damp(L.lean, 0, 4, dt);
  },
  // the bowl: back and forth across it, up each wall nearly to the coping, a kickturn at the top
  localBowl(L, dt) {
    const B = SK_PARK.bowl, s = this.site;
    if (!L.reach) L.reach = 6;
    const om = 5.2 / L.reach, ph = (L.t * om) % TAU;
    const cyc = Math.floor(L.t * om / TAU);
    if (cyc !== L.cyc) { L.cyc = cyc; L.ang = (L.ang || 0) + rand(0.4, 1.1); let r = 0; const ca = Math.cos(L.ang), sa = Math.sin(L.ang); while (r < 9 && skParkH(B.cu + ca * r, B.cv + sa * r) < 1.15) r += 0.1; L.reach = Math.max(3, r); }
    const ca = Math.cos(L.ang), sa = Math.sin(L.ang), d = L.reach * Math.sin(ph), vel = Math.cos(ph);
    const u = B.cu + ca * d, v = B.cv + sa * d;
    [L.x, L.z] = this.toW(u, v);
    L.y = s.y0 + skParkH(u, v);
    // which way it's going (a kickturn at each end, where it stops)
    const [dx, dz] = [ca * s.ex + sa * s.fx, ca * s.ez + sa * s.fz], goH = Math.atan2(dx, dz) + (vel < 0 ? Math.PI : 0);
    L.H = dampAngle(L.H, goH, Math.abs(vel) < 0.25 ? 9 : 20, dt);
    const fx = Math.sin(L.H), fz = Math.cos(L.H), lx = fz, lz = -fx, e = 0.18;
    const hF = this.parkY(L.x + fx * e, L.z + fz * e), hB = this.parkY(L.x - fx * e, L.z - fz * e), hL = this.parkY(L.x + lx * e, L.z + lz * e), hR = this.parkY(L.x - lx * e, L.z - lz * e);
    L.pitch = damp(L.pitch, -Math.atan((hF - hB) / (2 * e)), 16, dt); L.roll = damp(L.roll, Math.atan((hL - hR) / (2 * e)), 16, dt);
    L.crouch = damp(L.crouch, 0.25 + 0.35 * (1 - Math.abs(vel)), 6, dt); L.lean = 0; L.push = -1; L.pushW = 0; L.flip = 0; L.grinding = false;
  },
  // the quarter pipes: across the park from one to the other, up each one into a little air and round, back down
  localQP(L, dt) {
    const s = this.site, D = SK_PARK, v0 = -5.0, E = 6.4 * 6.4;
    const h0 = skParkH(L.u, v0);
    if (!L.air) {
      const sp = Math.sqrt(Math.max(0.04, E - 2 * GRAV * h0));
      // (the slope here: how much of the speed goes along the ground)
      const g = (skParkH(L.u + 0.08 * L.dir, v0) - skParkH(L.u - 0.08 * L.dir, v0)) / 0.16, cosT = 1 / Math.sqrt(1 + g * g);
      const nu = L.u + L.dir * sp * cosT * dt, nh = skParkH(nu, v0);
      // over the top: up into the air, straight up and back down
      if ((nu > D.qpE.cop - 0.02 && L.dir > 0) || (nu < D.qpW.u0 + 0.02 && L.dir < 0) || (Math.abs(g) > 3.5 && sp < 1.0)) { L.air = { vy: sp * Math.min(1, Math.abs(g) / Math.sqrt(1 + g * g)), y: L.y - s.y0, t: 0, turn: L.H }; }
      else { L.u = nu; L.y = s.y0 + nh; L.pitch = damp(L.pitch, -Math.atan(g * L.dir), 20, dt); }
      L.crouch = damp(L.crouch, h0 > 0.3 ? 0.45 : 0.15, 6, dt);
      // a push or two on the flat
      const flat = h0 < 0.01 && Math.abs(L.u - 7) < 6;
      if (flat && L.push < 0 && Math.random() < dt * 0.8) L.push = 0;
      if (L.push >= 0) { L.push += dt / SKATE.pushT; if (L.push >= 1) L.push = -1; }
      L.pushW = damp(L.pushW, L.push >= 0 ? 1 : 0, 8, dt);
    } else {
      const A = L.air; A.t += dt; A.vy -= GRAV * dt; A.y += A.vy * dt;
      L.y = s.y0 + A.y; L.crouch = damp(L.crouch, 0.7, 8, dt); L.pushW = damp(L.pushW, 0, 10, dt); L.push = -1;
      if (A.vy < 0 && A.y <= skParkH(L.u, v0)) { L.air = null; L.dir = -L.dir; L.y = s.y0 + skParkH(L.u, v0); }
    }
    const [x, z] = this.toW(L.u, v0); L.x = x; L.z = z;
    const goH = Math.atan2(s.ex * L.dir, s.ez * L.dir);
    // (round in the air: half a turn while it's up)
    if (L.air) { const k = clamp(L.air.t / Math.max(0.2, 2 * Math.max(0.3, L.air.vy + L.air.t * GRAV) / GRAV), 0, 1); L.H = L.air.turn + Math.PI * smooth01(k); L.pitch = damp(L.pitch, 0, 8, dt); }
    else L.H = dampAngle(L.H, goH, 14, dt);
    L.roll = 0; L.lean = 0; L.flip = 0; L.grinding = false;
  },
  // ---------- sounds: the wheels rolling, the scrape of a grind ----------
  sound(dt) {
    const A = Audio;
    if (!A.ready || !A.ctx || !A.noiseBuf) return;
    if (!this.snd) {
      const c = A.ctx, mk = (type, f, q) => { const s = c.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(A.sfx); s.start(); return { s, fl, g }; };
      this.snd = { roll: mk('lowpass', 380, 0.7), grind: mk('bandpass', 2600, 1.4) };
    }
    const M = this.me, t = A.ctx.currentTime;
    const roll = M && !M.air && !M.grind ? clamp(M.v / 7, 0, 1) * (this.surface(M.x, M.z) === 'grass' ? 0.3 : 1) * 0.16 : 0;
    const grind = M && M.grind ? 0.12 + 0.06 * Math.random() : 0;
    this.snd.roll.g.gain.setTargetAtTime(roll, t, 0.06); this.snd.roll.fl.frequency.setTargetAtTime(300 + (M ? M.v : 0) * 40, t, 0.1);
    this.snd.grind.g.gain.setTargetAtTime(grind, t, 0.03);
    void dt;
  },
  // ---------- the HUD: the line you're on, and the keys ----------
  hudInit() {
    const el = this.hud = document.createElement('div');
    el.id = 'skLine';
    el.style.cssText = 'position:fixed;left:50%;bottom:calc(232px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);text-align:center;pointer-events:none;z-index:6;color:var(--chalk);text-shadow:0 2px 6px rgba(0,0,0,.75);max-width:92vw';
    el.innerHTML = '<div class="skT" style="font-family:var(--f-ui);font-weight:700;font-size:16px;letter-spacing:.3px"></div><div class="skS" style="font-family:var(--f-display);font-weight:900;font-size:34px;line-height:1.05;color:#e8b830"></div><div class="skH" style="font-size:12px;opacity:.78;margin-top:3px"></div>';
    el.hidden = true;
    document.body.append(el);
    this.hudT = el.querySelector('.skT'); this.hudS = el.querySelector('.skS'); this.hudH = el.querySelector('.skH');
  },
  hudLine(M) {
    const el = this.hud; if (!el) return;
    if (!M) { if (!el.hidden) el.hidden = true; return; }
    el.hidden = false;
    const L = this.line;
    let t = '', s = '';
    if (L) { const names = L.tricks.length > 4 ? `… ${L.tricks.slice(-3).join(' + ')}` : L.tricks.join(' + '); t = names; s = `${Math.round(L.sum).toLocaleString('en-US')} × ${L.n}`; }
    if (M.grind) t = (t ? t + ' + ' : '') + M.grind.name;
    else if (M.man > 0) t = (t ? t + ' + ' : '') + 'Manual';
    const h = IS_TOUCH ? '' : M.air ? 'Q kickflip · R shove-it · A / D spin' : M.grind ? 'Space pops off' : `W push · Space ollie · Shift manual · F pick up${this.inPark(M.x, M.z) ? ' · lines count for the challenges here' : ''}`;
    if (this.hudT.textContent !== t) this.hudT.textContent = t;
    if (this.hudS.textContent !== s) this.hudS.textContent = s;
    if (this.hudH.textContent !== h) this.hudH.textContent = h;
  },
  // ---------- the map ----------
  blips() {
    const out = [], s = this.site, P = Player;
    if (s) { const S = this.S(), left = SK_CHALLENGES.filter(C => !S.won[C.id]).length; out.push({ x: s.cx, z: s.cz, glyph: '🛹', color: '#e8b830', small: d2(P.x, P.z, s.cx, s.cz) > 900 * 900, name: s.name, desc: `A bowl, two quarter pipes, a funbox with a rail, ledges and a handrail.${left ? ` ${left} challenge${left > 1 ? 's' : ''} on the board: cash and a better board.` : ' Every challenge done.'}${S.owned.park ? '' : ' Somebody left an old board by the sign.'}` }); }
    if (this.loose && !this.me) out.push({ x: this.loose.x, z: this.loose.z, glyph: '🛹', color: '#f2efe6', small: true, name: 'Your board', desc: 'Where your board ended up' });
    return out;
  },
};
// (the SURF SHOPs sell boards: their wall of decks and the counter, added to the clothes shops' fit-out)
if (typeof INTERIOR_FITS !== 'undefined' && INTERIOR_FITS.clothes) {
  const fit0 = INTERIOR_FITS.clothes;
  INTERIOR_FITS.clothes = function (B, W, D, R, s, f) { fit0(B, W, D, R, s, f); if (s.name === 'SURF SHOP') Skate.shopFit(B, W, D, R, s, f); };
}
