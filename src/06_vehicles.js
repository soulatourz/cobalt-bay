// ============================================================
// Vehicles: types, low-poly models, arcade physics, damage
// ============================================================
const PAINTS = ['#c8cbcf', '#1f2329', '#8a1f1f', '#1f3f7a', '#e8e6df', '#3d5a3a', '#6d7b86', '#a65e2e', '#d4b13a', '#5b2a5e', '#2a6f73', '#b0322b', '#2b2f6b', '#7a7f2a', '#c45a8a', '#f0f0ea'];
const VTYPES = {
  compact: { name: 'Pip', style: 'hatch', L: 3.8, Wd: 1.74, mass: 950, accel: 9.5, top: 41, brake: 17, grip: 9.0, mu: 15, steerMax: 0.62, wr: 0.31 },
  sedan: { name: 'Meridian', style: 'sedan', L: 4.6, Wd: 1.86, mass: 1350, accel: 10.5, top: 47, brake: 17, grip: 8.5, mu: 15, steerMax: 0.58, wr: 0.34 },
  taxi: { name: 'Cab', style: 'sedan', L: 4.6, Wd: 1.86, mass: 1350, accel: 10, top: 45, brake: 17, grip: 8.5, mu: 15, steerMax: 0.58, wr: 0.34, colors: ['#f2c12e'], taxi: true },
  muscle: { name: 'Brawler', style: 'muscle', L: 4.9, Wd: 1.96, mass: 1550, accel: 13.5, top: 55, brake: 16, grip: 7.2, mu: 13, steerMax: 0.56, wr: 0.36 },
  sports: { name: 'Vireo', style: 'sports', L: 4.4, Wd: 1.96, mass: 1250, accel: 15.5, top: 64, brake: 21, grip: 10, mu: 19, steerMax: 0.55, wr: 0.34, colors: ['#c0392b', '#f2efe6', '#1f2329', '#2f5dff', '#e8a33a', '#2a8a5a'] },
  van: { name: 'Haulmark', style: 'van', L: 5.3, Wd: 2.06, mass: 2300, accel: 7.5, top: 38, brake: 13, grip: 7.5, mu: 11, steerMax: 0.55, wr: 0.38, colors: ['#f0f0ea', '#c8cbcf', '#2b4a6b', '#7a2a2a', '#3d5a3a'] },
  pickup: { name: 'Mule', style: 'pickup', L: 5.2, Wd: 2.0, mass: 1950, accel: 9, top: 44, brake: 14, grip: 7.8, mu: 12, steerMax: 0.56, wr: 0.4 },
  police: { name: 'Cruiser', style: 'sedan', L: 4.8, Wd: 1.9, mass: 1550, accel: 13, top: 56, brake: 19, grip: 9.5, mu: 17, steerMax: 0.58, wr: 0.35, colors: ['#f3f3ef'], police: true },
  interceptor: { name: 'Interceptor', style: 'sports', L: 4.5, Wd: 1.98, mass: 1350, accel: 15.5, top: 63, brake: 21, grip: 10.5, mu: 19, steerMax: 0.55, wr: 0.34, colors: ['#1b2440'], police: true },
};
for (const k of Object.keys(VTYPES)) { const t = VTYPES[k]; t.key = k; t.wb = t.L - 1.56; }
const CIVIC_TYPES = ['compact', 'compact', 'sedan', 'sedan', 'sedan', 'muscle', 'sports', 'van', 'pickup', 'taxi'];

const STYLES = {
  sedan: { Lr: 4.6, cw: 0.86, lower: [[-2.30, 0.30], [2.30, 0.30], [2.30, 0.62], [2.16, 0.80], [1.02, 0.93], [-1.32, 0.96], [-2.22, 0.90], [-2.30, 0.68]], cabin: [[-1.32, 0.96], [1.02, 0.93], [0.32, 1.42], [-0.88, 1.44]], hl: 0.7, tl: 0.8 },
  hatch: { Lr: 3.8, cw: 0.88, lower: [[-1.90, 0.30], [1.90, 0.30], [1.90, 0.60], [1.76, 0.78], [0.92, 0.90], [-1.78, 0.94], [-1.90, 0.78]], cabin: [[-1.78, 0.94], [0.92, 0.90], [0.22, 1.46], [-1.66, 1.48]], hl: 0.68, tl: 0.82 },
  muscle: { Lr: 4.9, cw: 0.84, lower: [[-2.45, 0.30], [2.45, 0.30], [2.45, 0.66], [2.30, 0.85], [0.72, 0.97], [-1.50, 0.98], [-2.38, 0.94], [-2.45, 0.72]], cabin: [[-1.50, 0.98], [0.72, 0.97], [0.02, 1.33], [-0.92, 1.35]], hl: 0.72, tl: 0.82 },
  sports: { Lr: 4.4, cw: 0.82, lower: [[-2.20, 0.26], [2.20, 0.26], [2.20, 0.50], [2.00, 0.62], [0.58, 0.80], [-1.38, 0.88], [-2.14, 0.88], [-2.20, 0.66]], cabin: [[-1.38, 0.88], [0.58, 0.80], [-0.12, 1.19], [-0.92, 1.21]], hl: 0.55, tl: 0.74 },
  van: { Lr: 5.3, cw: 0.98, lower: [[-2.65, 0.32], [2.65, 0.32], [2.65, 0.78], [2.48, 1.06], [1.92, 1.20], [-2.65, 1.20]], cabin: [[-2.62, 1.20], [1.92, 1.20], [1.36, 2.24], [-2.58, 2.28]], hl: 0.86, tl: 0.95 },
  pickup: { Lr: 5.2, cw: 0.92, lower: [[-2.60, 0.34], [2.60, 0.34], [2.60, 0.78], [2.45, 1.02], [1.30, 1.12], [-2.60, 1.12]], cabin: [[-0.30, 1.12], [1.30, 1.12], [0.72, 1.86], [-0.24, 1.88]], hl: 0.84, tl: 0.92 },
};

const CarModels = {};
function extrudeProfile(gb, prof, w, col) {
  const cz = prof.reduce((s, p) => s + p[0], 0) / prof.length, cy = prof.reduce((s, p) => s + p[1], 0) / prof.length;
  const tris = THREE.ShapeUtils.triangulateShape(prof.map(p => new THREE.Vector2(p[0], p[1])), []);
  for (const side of [1, -1]) {
    const x = side * w / 2;
    for (const t of tris) gb.triOut([x, prof[t[0]][1], prof[t[0]][0]], [x, prof[t[1]][1], prof[t[1]][0]], [x, prof[t[2]][1], prof[t[2]][0]], col, [side, 0, 0]);
  }
  for (let i = 0; i < prof.length; i++) {
    const a = prof[i], b = prof[(i + 1) % prof.length];
    let ny = b[0] - a[0], nz = -(b[1] - a[1]);
    const mz = (a[0] + b[0]) / 2 - cz, my = (a[1] + b[1]) / 2 - cy;
    if (ny * my + nz * mz < 0) { ny = -ny; nz = -nz; }
    gb.quadOut([w / 2, a[1], a[0]], [-w / 2, a[1], a[0]], [-w / 2, b[1], b[0]], [w / 2, b[1], b[0]], col, [0, ny, nz]);
  }
}
function buildCarModel(typeKey) {
  if (CarModels[typeKey]) return CarModels[typeKey];
  const T = VTYPES[typeKey], S = STYLES[T.style];
  const k = T.L / S.Lr, Wd = T.Wd, L = T.L;
  const sc = p => [p[0] * k, p[1]];
  const lower = S.lower.map(sc), cabin = S.cabin.map(sc);
  const paint = new GeoBuilder(), det = new GeoBuilder(), lit = new GeoBuilder();
  const white = C(0xffffff), glass = C(0x1b2633), dark = C(0x25272b), chrome = C(0x9ea3a8);
  extrudeProfile(paint, lower, Wd, white);
  const cw = Wd * S.cw;
  extrudeProfile(paint, cabin, cw, white);
  // glass: windshield, rear window, side windows
  const [rb, fb, ft, rt] = cabin;
  const inset = 0.07, off = 0.014;
  const slabQuad = (p0, p1, outSign) => {
    // quad spanning the cabin width along edge p0->p1 (z,y), pushed out along the edge normal
    let ny = p1[0] - p0[0], nz = -(p1[1] - p0[1]);
    const l = Math.hypot(ny, nz); ny /= l; nz /= l;
    if (nz * outSign < 0) { ny = -ny; nz = -nz; }
    const a = [p0[0] + nz * off, p0[1] + ny * off], b = [p1[0] + nz * off, p1[1] + ny * off];
    const t0 = 0.08, ia = [lerp(a[0], b[0], t0), lerp(a[1], b[1], t0)], ib = [lerp(a[0], b[0], 1 - t0), lerp(a[1], b[1], 1 - t0)];
    const hx = cw / 2 - inset;
    det.quadOut([hx, ia[1], ia[0]], [-hx, ia[1], ia[0]], [-hx, ib[1], ib[0]], [hx, ib[1], ib[0]], glass, [0, ny, nz]);
  };
  slabQuad(fb, ft, 1);
  slabQuad(rt, rb, -1);
  const ccz = (rb[0] + fb[0] + ft[0] + rt[0]) / 4, ccy = (rb[1] + fb[1] + ft[1] + rt[1]) / 4;
  const shrink = p => [ccz + (p[0] - ccz) * 0.86, ccy + (p[1] - ccy) * 0.78];
  const sw = [shrink(rb), shrink(fb), shrink(ft), shrink(rt)];
  for (const side of [1, -1]) {
    const x = side * (cw / 2 + 0.012);
    det.quadOut([x, sw[0][1], sw[0][0]], [x, sw[1][1], sw[1][0]], [x, sw[2][1], sw[2][0]], [x, sw[3][1], sw[3][0]], glass, [side, 0, 0]);
    // B-pillar
    const bz = (sw[0][0] + sw[1][0]) / 2 + (T.style === 'van' ? 0.9 : 0);
    paint.quadOut([x + side * 0.004, sw[0][1] - 0.02, bz - 0.06], [x + side * 0.004, sw[0][1] - 0.02, bz + 0.06], [x + side * 0.004, Math.max(sw[2][1], sw[3][1]) + 0.05, bz + 0.06], [x + side * 0.004, Math.max(sw[2][1], sw[3][1]) + 0.05, bz - 0.06], white, [side, 0, 0]);
  }
  // bumpers, grille, sills
  const fz = lower[1][0], rz = lower[0][0];
  det.box(-Wd / 2 + 0.04, Wd / 2 - 0.04, 0.26, 0.46, fz - 0.1, fz + 0.07, dark);
  det.box(-Wd / 2 + 0.04, Wd / 2 - 0.04, 0.26, 0.46, rz - 0.07, rz + 0.1, dark);
  det.box(-Wd * 0.22, Wd * 0.22, S.hl - 0.13, S.hl + 0.05, fz, fz + 0.02, C(0x15171a));
  for (const s of [1, -1]) det.box(s * Wd / 2 - 0.02, s * Wd / 2 + 0.02, 0.3, 0.38, rz + 0.5, fz - 0.5, dark);
  // mirrors
  for (const s of [1, -1]) paint.box(s * (cw / 2 + 0.02) - (s < 0 ? 0.16 : 0), s * (cw / 2 + 0.02) + (s > 0 ? 0.16 : 0), fb[1] + 0.05, fb[1] + 0.16, fb[0] - 0.25, fb[0] - 0.1, white);
  // lights
  const hlC = C(0xfff4d6), tlC = C(0xe0261a);
  for (const s of [1, -1]) {
    lit.box(s * (Wd / 2 - 0.3) - 0.17, s * (Wd / 2 - 0.3) + 0.17, S.hl - 0.06, S.hl + 0.06, fz + 0.005, fz + 0.03, hlC);
    lit.box(s * (Wd / 2 - 0.26) - 0.16, s * (Wd / 2 - 0.26) + 0.16, S.tl - 0.06, S.tl + 0.06, rz - 0.03, rz - 0.005, tlC);
  }
  const roofY = Math.max(ft[1], rt[1]);
  // style extras
  if (T.style === 'muscle') paint.box(-0.32, 0.32, 0.94, 1.04, 1.1 * k, 1.8 * k, white);
  if (T.style === 'sports') {
    paint.box(-Wd / 2 + 0.1, Wd / 2 - 0.1, 1.02, 1.07, rz + 0.08, rz + 0.36, white);
    for (const s of [1, -1]) det.box(s * 0.6 - 0.04, s * 0.6 + 0.04, 0.86, 1.02, rz + 0.18, rz + 0.26, dark);
  }
  if (T.style === 'pickup') {
    const bz0 = rz + 0.06, bz1 = cabin[0][0] - 0.06, fy = 1.12, wy = 1.5;
    paint.box(-Wd / 2, -Wd / 2 + 0.09, fy, wy, bz0, bz1, white);
    paint.box(Wd / 2 - 0.09, Wd / 2, fy, wy, bz0, bz1, white);
    paint.box(-Wd / 2, Wd / 2, fy, wy, bz0 - 0.06, bz0 + 0.04, white);
    det.box(-Wd / 2 + 0.09, Wd / 2 - 0.09, fy, fy + 0.03, bz0 + 0.04, bz1, C(0x2a2c30));
  }
  if (T.police) {
    for (const s of [1, -1]) det.box(s * Wd / 2 - 0.006, s * Wd / 2 + 0.006, 0.5, 0.66, rz + 0.3, fz - 0.3, C(T.key === 'interceptor' ? 0x2f5dff : 0x1a2f6b));
    det.box(-0.6, 0.6, 0.3, 0.68, fz + 0.07, fz + 0.16, C(0x1a1a1a));
  }
  if (T.taxi) lit.box(-0.36, 0.36, roofY + 0.01, roofY + 0.23, -0.2, 0.15, C(0xffe6a0));
  const model = {
    paint: paint.build(), det: det.build(), lit: lit.build(), roofY,
    wheels: [[Wd / 2 - 0.14, T.wr, L / 2 - 0.78, 1], [-(Wd / 2 - 0.14), T.wr, L / 2 - 0.78, 1], [Wd / 2 - 0.14, T.wr, -(L / 2 - 0.78), 0], [-(Wd / 2 - 0.14), T.wr, -(L / 2 - 0.78), 0]],
  };
  CarModels[typeKey] = model;
  return model;
}

const paintCache = {};
function paintMat(hexStr) {
  if (!paintCache[hexStr]) paintCache[hexStr] = new THREE.MeshPhongMaterial({ color: C(hexStr), shininess: 70, specular: 0x5a5f66 });
  return paintCache[hexStr];
}

let vehicleUid = 1;
class Vehicle {
  constructor(type, x, z, h, opts = {}) {
    this.id = vehicleUid++;
    this.type = type; this.t = VTYPES[type];
    const T = this.t;
    this.x = x; this.z = z; this.y = groundHeight(x, z); this.h = h;
    this.vx = 0; this.vz = 0; this.vy = 0; this.w = 0;
    this.throttle = 0; this.steer = 0; this.handbrake = false; this.boost = false; this.horn = false;
    this.health = 1000; this.dead = false; this.burn = 0; this.onGround = true; this.airTime = 0;
    this.driver = null; this.ai = null; this.isPlayer = false; this.asleep = !!opts.parked; this.parked = !!opts.parked;
    this.inWater = 0; this.lastHit = 0; this.siren = false; this.wheelSpin = 0; this.steerVis = 0;
    this.pitch = 0; this.roll = 0; this.rollV = 0;
    this.radius = Math.hypot(T.L, T.Wd) / 2 + 0.1;
    this.cr = T.Wd / 2;
    this.cOff = [T.L / 2 - T.Wd / 2, 0, -(T.L / 2 - T.Wd / 2)];
    this.inertiaK = 12 / (T.L * T.L + T.Wd * T.Wd);
    this.color = opts.color || pick(T.colors || PAINTS);
    this.tag = opts.tag || null;
    this.lastSkid = [null, null];
    const m = buildCarModel(type);
    this.group = new THREE.Group();
    this.paintMesh = new THREE.Mesh(m.paint, paintMat(this.color));
    this.detMesh = new THREE.Mesh(m.det, Mats.carDetail);
    this.litMesh = new THREE.Mesh(m.lit, Mats.carLights);
    this.paintMesh.castShadow = true;
    this.group.add(this.paintMesh, this.detMesh, this.litMesh);
    this.beam = new THREE.Mesh(Vehicles.beamGeo, Mats.carBeam);
    this.beam.position.set(0, 0.06, T.L / 2 + 6.4);
    this.beam.visible = false;
    this.group.add(this.beam);
    if (T.police) {
      this.barR = new THREE.MeshBasicMaterial({ color: 0x400000 });
      this.barB = new THREE.MeshBasicMaterial({ color: 0x000040 });
      const r = new THREE.Mesh(Vehicles.barGeo, this.barR), b = new THREE.Mesh(Vehicles.barGeo, this.barB);
      r.position.set(0.32, m.roofY + 0.07, -0.1); b.position.set(-0.32, m.roofY + 0.07, -0.1);
      this.group.add(r, b);
      this.policeUnit = true;
    }
    this.model = m;
    this.wheelBase = Vehicles.allocWheels();
    scene.add(this.group);
    Vehicles.list.push(this);
    this.syncVisual(0);
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get fwd() { return this.vx * Math.sin(this.h) + this.vz * Math.cos(this.h); }
  get mass() { return this.t.mass; }
  occupied() { return !!this.driver; }

  step(dt) {
    const T = this.t;
    if (this.asleep) return;
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    let vf = this.vx * sh + this.vz * ch;
    let vl = -this.vx * ch + this.vz * sh;
    const wasDead = this.dead;
    let thr = wasDead ? 0 : this.throttle, steer = wasDead ? 0 : this.steer;
    const hb = wasDead ? true : this.handbrake;
    const perks = this.isPlayer ? Save.d.perks : null;
    const boosting = !!(this.boost && perks && perks.turbo && Player.boostFuel > 0 && thr > 0);
    const top = T.top * (perks && perks.engine ? 1.1 : 1) * (boosting ? 1.22 : 1);
    const acc = T.accel * (perks && perks.engine ? 1.15 : 1);
    if (this.onGround) {
      if (thr > 0) {
        if (vf < -0.6) vf += T.brake * thr * dt;
        else { const r = clamp(vf / top, 0, 1.2); vf += acc * thr * Math.max(0, 1 - r * r) * dt + (boosting ? 11 * dt : 0); }
      } else if (thr < 0) {
        if (vf > 0.6) vf += T.brake * thr * dt;
        else if (vf > -T.top * 0.28) vf += acc * 0.7 * thr * dt;
      }
      if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (wasDead ? 5 : 7.5) * dt);
      const roll = (thr === 0 ? 1.4 : 0.35) + 0.0012 * vf * vf;
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), roll * dt);
      if (this.inWater > 0.15) vf *= Math.exp(-this.inWater * 2.6 * dt);
      // lateral tyre grip (speed-preserving unless sliding)
      const grip = hb ? T.grip * 0.24 : T.grip;
      const maxLat = (hb ? 5.5 : T.mu) * dt;
      const want = -vl * (1 - Math.exp(-grip * dt));
      const dl = clamp(want, -maxLat, maxLat);
      const sliding = Math.abs(want) > maxLat * 0.98;
      const vl2 = vl + dl;
      if (!sliding && !hb) {
        const sp2 = vf * vf + vl * vl - vl2 * vl2;
        vf = Math.sign(vf || 1) * Math.sqrt(Math.max(0, sp2));
      }
      this.slip = sliding || hb ? Math.abs(vl) : Math.abs(vl) * 0.3;
      vl = vl2;
      // steering: bicycle model, capped near the grip limit
      const absV = Math.abs(vf);
      const delta = steer * T.steerMax / (1 + absV / 18);
      let wT = -vf * Math.tan(delta) / T.wb;
      const cap = Math.max(0.9, 1.6 * T.mu / Math.max(absV, 1));
      wT = clamp(wT, -cap, cap);
      if (hb && absV > 4) wT *= 1.22;
      this.w = damp(this.w, wT, hb ? 4 : 10, dt);
    } else {
      this.w = damp(this.w, 0, 0.4, dt);
      this.slip = 0;
    }
    this.h = wrapAngle(this.h + this.w * dt);
    this.vx = sh * vf - ch * vl;
    this.vz = ch * vf + sh * vl;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.collideStatic(dt);
    this.followGround(dt);
    if (this.dead) { this.vx *= Math.exp(-1.5 * dt); this.vz *= Math.exp(-1.5 * dt); this.w *= Math.exp(-2 * dt); }
    // fall asleep when parked and still
    if (!this.driver && !this.dead && this.speed < 0.05 && Math.abs(this.w) < 0.01 && this.onGround) { this.vx = this.vz = this.w = 0; this.asleep = true; }
  }
  collideStatic(dt) {
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    let tpx = 0, tpz = 0, cpx = 0, cpz = 0, hits = 0;
    const st = Vehicles._st;
    for (let i = 0; i < 3; i++) {
      st.x = this.x + sh * this.cOff[i]; st.z = this.z + ch * this.cOff[i];
      const sp = this.speed;
      const hit = resolveCircle(st, this.cr, this.y, (c) => {
        if (sp < 4.5 && !(c.kind === 'prop' && sp > 2)) return false;
        if (c.kind === 'lamp') { breakLamp(c.ref, this.vx, this.vz); this.vx *= 0.82; this.vz *= 0.82; FX.sparks(c.x, 1, c.z, 6); Audio.hit(0.5, c.x, c.z); return true; }
        if (c.kind === 'prop') { breakSmall(c.ref, this.vx, this.vz, 3 + sp * 0.15); this.vx *= 0.94; this.vz *= 0.94; Audio.hit(0.3, c.x, c.z); return true; }
        return false;
      });
      if (hit) {
        this.x += st.px; this.z += st.pz;
        tpx += st.px; tpz += st.pz; cpx += st.x - st.px; cpz += st.z - st.pz; hits++;
      }
    }
    if (!hits) return;
    const l = Math.hypot(tpx, tpz);
    if (l < 1e-6) return;
    const nx = tpx / l, nz = tpz / l;
    const vn = this.vx * nx + this.vz * nz;
    if (vn < 0) {
      const e = 0.22;
      const jx = -(1 + e) * vn * nx, jz = -(1 + e) * vn * nz;
      this.vx += jx; this.vz += jz;
      // scrape friction along the wall
      const tx = -nz, tz = nx, vt = this.vx * tx + this.vz * tz;
      const fr = Math.min(Math.abs(vt), -vn * 0.35);
      this.vx -= Math.sign(vt) * fr * tx; this.vz -= Math.sign(vt) * fr * tz;
      // spin from off-centre impacts
      const rx = cpx / hits - this.x, rz = cpz / hits - this.z;
      this.w += (rz * jx - rx * jz) * this.inertiaK * 0.55;
      this.w = clamp(this.w, -6, 6);
      const impact = -vn;
      if (impact > 3) this.onImpact(impact, cpx / hits, cpz / hits, null);
    }
  }
  followGround(dt) {
    const gh = groundHeight(this.x, this.z);
    if (this.onGround) {
      if (gh < this.y - 0.3) {
        this.onGround = false; this.airTime = 0; this.launch = { x: this.x, z: this.z, ramp: rampAt(this.x - Math.sin(this.h) * 3, this.z - Math.cos(this.h) * 3, 0.5) };
      } else {
        const ny = gh;
        this.vy = damp(this.vy, (ny - this.y) / Math.max(dt, 1e-3), 30, dt);
        this.y = ny;
      }
    }
    if (!this.onGround) {
      this.airTime += dt;
      this.vy -= 22 * dt;
      this.y += this.vy * dt;
      if (this.y <= gh) {
        const fall = -this.vy;
        this.y = gh; this.onGround = true;
        if (fall > 8) { this.damage((fall - 8) * 12, null); FX.dust(this.x, gh, this.z, 10); Audio.hit(Math.min(1, fall / 15), this.x, this.z); FX.shake = Math.max(FX.shake, this.isPlayer ? Math.min(0.6, fall / 30) : 0); }
        this.vy = 0;
        if (this.isPlayer) Missions.onLanded(this);
      }
    }
    // water
    const ws = waterSurfaceAt(this.x, this.z);
    const depth = ws - gh;
    const wasWet = this.inWater > 0.1;
    this.inWater = depth > 0 ? depth : 0;
    if (this.inWater > 0.1 && this.speed > 3 && Math.random() < 0.5) FX.splash(this.x + rand(-1, 1), ws, this.z + rand(-1, 1), Math.min(2, this.speed / 10));
    if (this.inWater > 0.1 && !wasWet && this.speed > 6) FX.splash(this.x, ws, this.z, 3);
  }
  onImpact(impact, px, pz, other) {
    const now = performance.now();
    if (impact > 6 && now - this.lastHit > 120) {
      FX.sparks(px, this.y + 0.6, pz, Math.min(20, impact | 0));
      if (this.isPlayer || (other && other.isPlayer)) FX.shake = Math.max(FX.shake, Math.min(0.8, impact / 40));
    }
    if (now - this.lastHit > 160) Audio.hit(Math.min(1, impact / 22), px, pz);
    this.lastHit = now;
    const dmg = Math.max(0, impact - 4);
    // police rams hurt more as the heat rises
    const ram = this.isPlayer && other && other.ai && other.ai.mode === 'pursuit' ? [0.3, 0.4, 0.55, 0.75, 0.9, 1][Police.heatLevel] : 1;
    this.damage(dmg * dmg * 0.75 * ram * (other ? clamp(other.mass / this.mass, 0.6, 1.5) : 1), other);
    if (this.asleep) this.asleep = false;
  }
  damage(amount, src) {
    if (this.dead || amount <= 0) return;
    if (this.isPlayer && Save.d.perks.armor) amount *= 0.55;
    if (this.missionTough) amount *= this.missionTough;
    this.health -= amount;
    if (this.ai && this.ai.onDamaged) this.ai.onDamaged(this, amount, src);
    if (this.health <= 0) { this.health = 0; this.burn = Math.max(this.burn, 0.01); }
  }
  explode() {
    if (this.dead) return;
    this.dead = true; this.health = 0; this.burn = 0;
    this.paintMesh.material = Mats.burnt;
    this.litMesh.visible = false; this.beam.visible = false;
    this.vy = 6; this.onGround = false; this.asleep = false;
    FX.explosion(this.x, this.y + 0.8, this.z);
    Audio.explosion(this.x, this.z);
    Game.onExplosion(this);
    this.deadT = 0;
  }
  updateFx(dt) {
    if (this.dead) {
      this.deadT += dt;
      if (this.deadT < 12 && Math.random() < 0.3) FX.smoke(this.x, this.y + 1, this.z, 0.85, 1.0);
      if (this.deadT < 4 && Math.random() < 0.5) FX.fire(this.x + rand(-1, 1), this.y + 0.8, this.z + rand(-1, 1), 1.4);
      return;
    }
    // skid marks & tyre smoke from the rear wheels
    const skidding = this.onGround && this.speed > 3.5 && (this.slip > 3 || (this.handbrake && this.speed > 6 && this.driver));
    if (skidding) {
      const sh = Math.sin(this.h), ch = Math.cos(this.h);
      const rz = -(this.t.L / 2 - 0.78), hw = this.t.Wd / 2 - 0.14;
      for (let k = 0; k < 2; k++) {
        const side = k ? -1 : 1;
        const wx = this.x + side * hw * ch + rz * sh, wz = this.z - side * hw * sh + rz * ch;
        const prev = this.lastSkid[k];
        if (prev) FX.skid(prev[0], prev[1], wx, wz, this.y);
        this.lastSkid[k] = [wx, wz];
        if ((this.isPlayer || Math.random() < 0.25) && Math.random() < 0.45) FX.tire(wx, this.y, wz);
      }
    } else { this.lastSkid[0] = null; this.lastSkid[1] = null; }
    const hx = this.x + Math.sin(this.h) * (this.t.L / 2 - 0.9), hz = this.z + Math.cos(this.h) * (this.t.L / 2 - 0.9);
    if (this.health < 380 && Math.random() < (this.health < 200 ? 0.35 : 0.18)) FX.smoke(hx, this.y + 1.0, hz, this.health < 200 ? 0.75 : 0.2, 0.7);
    if (this.health <= 160 && this.burn === 0) this.burn = 0.01;
    if (this.burn > 0) {
      this.burn += dt;
      if (Math.random() < 0.6) FX.fire(hx, this.y + 1.0, hz);
      if (this.burn > 5.5) this.explode();
    }
  }
  syncVisual(dt) {
    const g = this.group;
    const vf = this.fwd;
    const targetPitch = this.onGround ? -Math.atan2(this.vy, Math.max(Math.abs(vf), 2)) : -Math.atan2(this.vy, Math.max(Math.abs(vf), 6)) * 0.6;
    this.pitch = damp(this.pitch, clamp(targetPitch, -0.5, 0.5), 8, dt || 1);
    const lat = vf * this.w;
    this.roll = damp(this.roll, clamp(lat * 0.006, -0.09, 0.09), 6, dt || 1);
    g.position.set(this.x, this.y, this.z);
    g.rotation.set(this.pitch, this.h, this.roll, 'YXZ');
    g.updateMatrixWorld();
    this.steerVis = damp(this.steerVis, -this.steer * this.t.steerMax * 0.8, 10, dt || 1);
    this.wheelSpin += (vf / this.t.wr) * (dt || 0);
    Vehicles.writeWheels(this);
    const night = Time.night > 0.25 && (this.driver || this.ai) && !this.dead;
    this.beam.visible = !!night;
    if (this.policeUnit) {
      const on = this.siren && !this.dead;
      const ph = (Game.time * 6) % 2 < 1;
      this.barR.color.setRGB(on && ph ? 2.2 : 0.25, 0.02, 0.02);
      this.barB.color.setRGB(0.02, 0.05, on && !ph ? 2.4 : 0.25);
    }
  }
  remove() {
    scene.remove(this.group);
    Vehicles.freeWheels(this.wheelBase);
    const i = Vehicles.list.indexOf(this);
    if (i >= 0) Vehicles.list.splice(i, 1);
    this.removed = true;
  }
}

const Vehicles = {
  list: [], maxWheels: 480, wheelFree: [], _st: { x: 0, z: 0, px: 0, pz: 0, hit: null },
  init() {
    Mats.carDetail = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40, specular: 0x333333 });
    Mats.carLights = new THREE.MeshBasicMaterial({ vertexColors: true });
    Mats.carBeam = new THREE.MeshBasicMaterial({ map: Tex.beam, color: 0xfff0d0, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    Mats.burnt = new THREE.MeshLambertMaterial({ color: 0x1d1c1b });
    this.beamGeo = new THREE.PlaneGeometry(6, 12).rotateX(-Math.PI / 2);
    this.barGeo = new THREE.BoxGeometry(0.5, 0.13, 0.26);
    const wheelGeo = mergeGeos([
      { geo: new THREE.CylinderGeometry(1, 1, 1, 12), mat: M4(0, 0, 0, 0, 0, Math.PI / 2), col: C(0x1a1b1e) },
      { geo: new THREE.CylinderGeometry(0.58, 0.58, 1.06, 8), mat: M4(0, 0, 0, 0, 0, Math.PI / 2), col: C(0x9aa0a6) },
    ]);
    this.wheels = new THREE.InstancedMesh(wheelGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), this.maxWheels);
    this.wheels.frustumCulled = false; this.wheels.castShadow = true;
    for (let i = 0; i < this.maxWheels; i++) setInst(this.wheels, i, 0, -200, 0, 0, 0.001, 0.001, 0.001);
    for (let i = this.maxWheels / 4 - 1; i >= 0; i--) this.wheelFree.push(i * 4);
    scene.add(this.wheels);
    // the player's headlights (one real light, always present to avoid shader recompiles)
    this.spot = new THREE.SpotLight(0xfff1d6, 0, 70, 0.55, 0.6, 1.2);
    this.spot.target = new THREE.Object3D();
    scene.add(this.spot, this.spot.target);
  },
  allocWheels() { return this.wheelFree.length ? this.wheelFree.pop() : -1; },
  freeWheels(base) {
    if (base < 0) return;
    for (let i = 0; i < 4; i++) setInst(this.wheels, base + i, 0, -200, 0, 0, 0.001, 0.001, 0.001);
    this.wheels.instanceMatrix.needsUpdate = true;
    this.wheelFree.push(base);
  },
  _wm: new THREE.Matrix4(), _wl: new THREE.Matrix4(), _wq: new THREE.Quaternion(), _we: new THREE.Euler(0, 0, 0, 'YXZ'),
  writeWheels(v) {
    if (v.wheelBase < 0) return;
    const T = v.t;
    v.model.wheels.forEach((wp, i) => {
      this._we.set(v.wheelSpin, wp[3] ? v.steerVis : 0, 0, 'YXZ');
      this._wq.setFromEuler(this._we);
      this._wl.compose(_v3.set(wp[0], wp[1], wp[2]), this._wq, _s3.set(0.24, T.wr, T.wr));
      this._wm.multiplyMatrices(v.group.matrixWorld, this._wl);
      this.wheels.setMatrixAt(v.wheelBase + i, this._wm);
    });
    this.wheels.instanceMatrix.needsUpdate = true;
  },
  spawn(type, x, z, h, opts) { return new Vehicle(type, x, z, h, opts); },
  update(dt) {
    const n = Math.max(1, Math.ceil(dt / (1 / 60)));
    const h = dt / n;
    for (let s = 0; s < n; s++) {
      for (const v of this.list) v.step(h);
      this.collidePairs();
    }
    for (const v of this.list) { v.updateFx(dt); v.syncVisual(dt); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const v = this.list[i];
      if (v.dead && v.deadT > 30 && !v.isPlayer && d2(v.x, v.z, Player.x, Player.z) > 120 * 120) v.remove();
    }
    const n2 = Time.night;
    Mats.carLights.color.setScalar(1 + n2 * 1.6);
    Mats.carBeam.opacity = n2 * 0.28;
  },
  collidePairs() {
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j];
        if (a.asleep && b.asleep) continue;
        const dx = b.x - a.x, dz = b.z - a.z, R = a.radius + b.radius;
        if (dx * dx + dz * dz > R * R) continue;
        if (Math.abs(a.y - b.y) > 1.5) continue;
        this.collide(a, b);
      }
    }
  },
  collide(a, b) {
    const sa = Math.sin(a.h), ca = Math.cos(a.h), sb = Math.sin(b.h), cb = Math.cos(b.h);
    let best = 0, bnx = 0, bnz = 0, bpx = 0, bpz = 0;
    for (let i = 0; i < 3; i++) {
      const ax = a.x + sa * a.cOff[i], az = a.z + ca * a.cOff[i];
      for (let j = 0; j < 3; j++) {
        const bx = b.x + sb * b.cOff[j], bz = b.z + cb * b.cOff[j];
        const dx = bx - ax, dz = bz - az, rr = a.cr + b.cr, dd = dx * dx + dz * dz;
        if (dd >= rr * rr) continue;
        const d = Math.sqrt(dd) || 1e-4, ov = rr - d;
        if (ov > best) { best = ov; bnx = dx / d; bnz = dz / d; bpx = (ax + bx) / 2; bpz = (az + bz) / 2; }
      }
    }
    if (best <= 0) return;
    const ima = 1 / a.mass, imb = 1 / b.mass, it = ima + imb;
    a.x -= bnx * best * ima / it; a.z -= bnz * best * ima / it;
    b.x += bnx * best * imb / it; b.z += bnz * best * imb / it;
    const rvx = b.vx - a.vx, rvz = b.vz - a.vz, vn = rvx * bnx + rvz * bnz;
    if (vn >= 0) return;
    const e = 0.25, j = -(1 + e) * vn / it;
    a.vx -= j * bnx * ima; a.vz -= j * bnz * ima;
    b.vx += j * bnx * imb; b.vz += j * bnz * imb;
    // spin
    const rax = bpx - a.x, raz = bpz - a.z, rbx = bpx - b.x, rbz = bpz - b.z;
    a.w = clamp(a.w + (raz * (-j * bnx * ima) - rax * (-j * bnz * ima)) * a.inertiaK * 0.5, -6, 6);
    b.w = clamp(b.w + (rbz * (j * bnx * imb) - rbx * (j * bnz * imb)) * b.inertiaK * 0.5, -6, 6);
    a.asleep = false; b.asleep = false;
    const impact = -vn;
    if (impact > 2.5) {
      a.onImpact(impact, bpx, bpz, b); b.onImpact(impact, bpx, bpz, a);
      Game.onCarCrash(a, b, impact);
    }
  },
  nearestEnterable(x, z, maxD) {
    let best = null, bd = maxD * maxD;
    for (const v of this.list) {
      if (v.dead || v.isPlayer || v.removed) continue;
      // distance to the car's side (not its centre)
      const sh = Math.sin(v.h), ch = Math.cos(v.h);
      const lx = (x - v.x) * -ch + (z - v.z) * sh, lz = (x - v.x) * sh + (z - v.z) * ch;
      const qx = clamp(lx, -v.t.Wd / 2, v.t.Wd / 2), qz = clamp(lz, -v.t.L / 2, v.t.L / 2);
      const dd = (lx - qx) ** 2 + (lz - qz) ** 2;
      if (dd < bd) { bd = dd; best = v; }
    }
    return best;
  },
  clear() { for (const v of [...this.list]) v.remove(); },
};
