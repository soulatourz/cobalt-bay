// ============================================================
// V203: quad bikes. The Burro 450: a four-wheeled quad you ride astride, sat up on a fat seat with your boots on the
// footrests and your hands on wide bars, a helmet on like the dirt bike's. Chunky knobbly tyres on beadlock rims,
// fenders arched over all four, racks front and back, twin headlights in the nose and one on the bars. It doesn't lean
// like a bike: it sits flat on the ground under it, across a slope too, and only rolls out a touch on its springs in a
// bend. Off the road it grips on the dirt, the grass and the sand the way the dirt bike's knobblies do; on tarmac it
// patters and squirms a little. About 75 km/h flat out.
// Hire one at Ridge Riders on Coyote Ridge (two parked beside the dirt bikes) or from Dune Dogs, a canopy on Sandline
// beach with two on the sand: F at one, $70, yours till you leave it ($450 if you wreck it). Step off and walk away
// and the hire's over (they fetch it back); step off it back where you got it and it's handed in. A quad counts for
// the Ridge Run too.
// ============================================================
const QUADS = {
  price: 70, wreck: 450,
  walk: 60,                          // walk this far from it and the hire's over (m)
  idle: 120,                         // or leave it standing this long (s)
  back: 12,                          // step off it this close to its place and it's handed in (m)
  beach: { x: 515, z: BEACH_Z0 + 3 },  // Dune Dogs' canopy on Sandline beach (its quads on the sand in front of it)
  col: '#e0a030',
};
function buildQuadModel(key) {
  if (CarModels[key]) return CarModels[key];
  const T = VTYPES[key];
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder(), SH = new IdxGeo();
  const white = C(0xffffff), dark = C(0x1c1d1f), black = C(0x0e0f10), grey = C(0x5a5e64), alu = C(0xb8bcc2), spring = C(0xe8c21c);
  const lightParts = {};
  const light = (name, x, y, z, r, col) => { const st = lit.p.length / 3; lit.box(x - r, x + r, y - r * 0.8, y + r * 0.8, z - 0.03, z + 0.03, col, true); (lightParts[name] = lightParts[name] || []).push([st, lit.p.length / 3]); };
  const tube = (g, x0, y0, z0, x1, y1, z1, r, col) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
    g.addGeo(new THREE.CylinderGeometry(r, r, L, 8), col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1)));
  };
  const wr = T.wr, zF = T.L / 2 - T.ohF, zR = -(T.L / 2 - T.ohR), wx = T.Wd / 2 - T.tireW / 2 - 0.01;
  // the fenders: a strip arched over each wheel (a from the front, round over the top to b), both sides
  const fender = (zc, a, b) => {
    const R0 = wr + 0.06, R1 = R0 + 0.035, n = 10, xi = wx - 0.18, xo = wx + 0.19;
    const at = (t, R) => [wr + R * Math.sin(t), zc + R * Math.cos(t)];
    for (let k = 0; k < n; k++) {
      const t0 = lerp(a, b, k / n), t1 = lerp(a, b, (k + 1) / n), [ya, za] = at(t0, R0), [yb, zb] = at(t1, R0), [yc, zc1] = at(t1, R1), [yd, zd] = at(t0, R1);
      for (const s of [-1, 1]) airBlock(G.p, [[s * xi, ya, za], [s * xo, ya, za], [s * xo, yb, zb], [s * xi, yb, zb], [s * xi, yd, zd], [s * xo, yd, zd], [s * xo, yc, zc1], [s * xi, yc, zc1]], white);
    }
  };
  fender(zF, 0.12, 2.45); fender(zR, 0.7, 3.02);
  // the nose (between the front fenders, up to the tank), the tank, the fat seat, the tail under the seat
  airLoft(G, [{ z: 0.99, w: 0.2, y0: 0.42, y1: 0.57, e: 3 }, { z: 0.92, w: 0.29, y0: 0.4, y1: 0.65, e: 3.4 }, { z: 0.62, w: 0.3, y0: 0.42, y1: 0.71, e: 3.4 }, { z: 0.36, w: 0.25, y0: 0.46, y1: 0.73, e: 3 }], 16, null);
  airLoft(G, [{ z: 0.4, w: 0.15, y0: 0.6, y1: 0.76, e: 2.6 }, { z: 0.3, w: 0.2, y0: 0.56, y1: 0.86, e: 2.8 }, { z: 0.06, w: 0.19, y0: 0.56, y1: 0.86, e: 2.8 }, { z: -0.02, w: 0.15, y0: 0.6, y1: 0.8, e: 2.4 }], 16, null);
  airLoft(G, [{ z: 0.05, w: 0.12, y0: 0.74, y1: 0.86, e: 2.4 }, { z: -0.04, w: 0.18, y0: 0.7, y1: 0.89, e: 3.4 }, { z: -0.62, w: 0.19, y0: 0.7, y1: 0.9, e: 3.4 }, { z: -0.77, w: 0.16, y0: 0.72, y1: 0.86, e: 2.6 }], 16, () => 'd', null);
  airBox(G.p, -0.3, 0.3, 0.5, 0.71, -0.96, -0.3, white);
  // the frame rails, the skid plate, the engine and its finned cylinder under the tank
  for (const s of [-1, 1]) { tube(G.d, s * 0.14, 0.27, -0.9, s * 0.14, 0.27, 0.92, 0.024, dark); tube(G.d, s * 0.14, 0.27, 0.92, s * 0.14, 0.44, 0.98, 0.024, dark); }
  airBox(G.d, -0.19, 0.19, 0.2, 0.235, -0.32, 0.62, grey);
  airBox(G.d, -0.16, 0.16, 0.24, 0.6, -0.26, 0.26, grey);
  for (let k = 0; k < 4; k++) G.d.addGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.018, 12), k % 2 ? grey : dark, M4(0, 0.5 + k * 0.035, 0.2 + k * 0.016, 0.42, 0, 0));
  // the footwells: a floorboard each side, a wall at each end where the fenders come down, a nerf bar on the outside
  for (const s of [-1, 1]) {
    airBox(G.d, Math.min(s * 0.2, s * 0.62), Math.max(s * 0.2, s * 0.62), 0.3, 0.33, -0.4, 0.42, dark);
    for (const z of [0.42, -0.4]) airBox(G.d, Math.min(s * 0.24, s * 0.63), Math.max(s * 0.24, s * 0.63), 0.33, 0.55, z - 0.02, z + 0.02, dark);
    tube(G.d, s * 0.63, 0.38, -0.4, s * 0.63, 0.38, 0.42, 0.02, black);
  }
  // the suspension: A-arms and coil-overs up front, the swingarm, axle and a mono-shock behind
  for (const s of [-1, 1]) {
    for (const [y0, y1] of [[0.27, wr - 0.05], [0.42, wr + 0.07]]) for (const dz of [-0.1, 0.1]) tube(G.d, s * 0.15, y0, zF + dz, s * (wx - 0.12), y1, zF, 0.015, dark);
    tube(G.d, s * 0.17, 0.6, zF - 0.05, s * (wx - 0.15), wr + 0.04, zF + 0.01, 0.034, spring);
    airHubX(G.d, s * (wx - 0.12), wr, zF, 0.045, 0.07, dark);
    tube(G.d, s * 0.12, 0.33, -0.18, s * 0.12, wr, zR, 0.03, dark);
  }
  tube(G.d, -(wx - 0.1), wr, zR, wx - 0.1, wr, zR, 0.03, dark);
  tube(G.d, 0, 0.64, -0.3, 0, 0.36, zR + 0.16, 0.038, spring);
  // the exhaust: down from the cylinder, back along the frame to a silencer under the tail
  tube(G.d, -0.08, 0.52, 0.24, -0.21, 0.4, 0.06, 0.024, alu); tube(G.d, -0.21, 0.4, 0.06, -0.22, 0.43, -0.48, 0.024, alu);
  airTube(G.d, -0.22, 0.44, -0.48, -0.98, 0.055, 0.06, dark); airTube(G.d, -0.22, 0.44, -0.98, -1.02, 0.03, 0.03, alu);
  // the front bumper, the racks front and back (tubes, their slats across)
  tube(G.d, -0.22, 0.36, 1.0, 0.22, 0.36, 1.0, 0.022, black);
  for (const s of [-1, 1]) { tube(G.d, s * 0.22, 0.36, 1.0, s * 0.22, 0.56, 0.98, 0.022, black); tube(G.d, s * 0.22, 0.56, 0.98, s * 0.15, 0.6, 0.9, 0.02, black); tube(G.d, s * 0.13, 0.28, 0.9, s * 0.22, 0.36, 1.0, 0.02, black); }
  const rack = (y, z0, z1, w, legY, legZ) => {
    for (const s of [-1, 1]) { tube(G.d, s * w, y, z0, s * w, y, z1, 0.016, black); tube(G.d, s * w, y, legZ, s * (w - 0.08), legY, legZ, 0.014, black); }
    for (let k = 0; k <= 3; k++) { const z = lerp(z0, z1, k / 3); tube(G.d, -w, y, z, w, y, z, 0.013, black); }
  };
  rack(0.8, 0.5, 0.95, 0.34, 0.66, 0.72);
  rack(0.92, -0.8, -1.02, 0.36, 0.7, -0.9);
  // the bars: the column out of the tank, bars across with their grips, the pod with its lamp and a little display
  const barY = 1.03, barZ = 0.2;
  tube(G.d, 0, 0.66, 0.42, 0, barY - 0.04, barZ + 0.06, 0.024, dark);
  for (const s of [-1, 1]) { tube(G.d, s * 0.08, barY - 0.02, barZ + 0.03, s * 0.3, barY + 0.01, barZ, 0.014, alu); tube(G.d, s * 0.3, barY + 0.01, barZ, s * 0.43, barY + 0.02, barZ - 0.03, 0.021, black); }
  airBox(G.p, -0.09, 0.09, barY - 0.08, barY + 0.03, barZ + 0.02, barZ + 0.14, white);
  airBox(G.d, -0.05, 0.05, barY + 0.03, barY + 0.045, barZ + 0.03, barZ + 0.11, black);
  // the lamps: two in the nose, one on the bars; the tail lights in the back of the tail
  for (const s of [-1, 1]) { light('head', s * 0.12, 0.52, 0.99, 0.055, C(0xfff4d0)); light('tail', s * 0.16, 0.62, -0.965, 0.04, C(0xff2a20)); }
  light('head', 0, barY - 0.025, barZ + 0.145, 0.035, C(0xfff4d0));
  // (the shadow: a coarse block of the body, the wheels cast their own)
  airBox(SH, -0.56, 0.56, 0.32, 0.86, -0.96, 0.98, white);
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const top = new Float32Array(25); for (let i = 0; i < 25; i++) top[i] = 1.0;
  const model = {
    paint, glass: glassG, trim, lit: lit.build(), shadow: SH.build(), lightParts, roofY: 1.1, top, decal: null, bars: [],
    turret: null, hideRider: false, boxes: [[-T.Wd / 2, T.Wd / 2, 0.2, 1.0, -T.L / 2, T.L / 2], [0, 0, -1, -1, 0, 0]],
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: T.Wd / 2, za: 0.1, zb: -0.2 },
    // (the rider sits astride: Quads.pose puts the boots on the footrests and the hands on the grips)
    wheels: [[wx, wr, zF, 1, 1], [-wx, wr, zF, 1, -1], [wx, wr, zR, 0, 1], [-wx, wr, zR, 0, -1]], seat: [0, 0.95, -0.3], rim: 'beadlock', hiQ: false,
    bar: [0.37, barY + 0.015, barZ - 0.015], peg: [0.3, 0.39, 0.03],
  };
  CarModels[key] = model;
  return model;
}
const Quads = {
  sites: [], rent: null, fT: 0,
  S() { return Save.d.quads || (Save.d.quads = { hires: 0, spent: 0 }); },
  init() {
    // Ridge Riders: two in a row beside the dirt bikes, nose down the trail like them (Riders.layout cleared the
    // scrub and the boulders round there)
    const R = typeof Riders !== 'undefined' ? Riders.site : null;
    if (R) {
      const at = (f, r) => ({ x: R.x + R.fx * f + R.rx * r, z: R.z + R.fz * f + R.rz * r, h: Math.atan2(-R.fx, -R.fz) });
      const slots = [at(4.6, 5.2), at(4.6, 7.8)];
      this.sites.push({ key: 'ridge', name: 'Ridge Riders', x: (slots[0].x + slots[1].x) / 2, z: (slots[0].z + slots[1].z) / 2, slots, staffAt: null });
    }
    // Dune Dogs on Sandline beach: the canopy and its sign, two quads on the sand in front, facing the water
    const B = QUADS.beach;
    this.stand(B);
    this.sites.push({ key: 'beach', name: 'Dune Dogs', x: B.x, z: B.z + 4, slots: [{ x: B.x - 1.8, z: B.z + 6.5, h: 0 }, { x: B.x + 1.8, z: B.z + 6.5, h: 0 }], staffAt: { x: B.x + 1.1, z: B.z + 1.1, h: 0 } });
    for (const S of this.sites) { S.built = false; S.staff = null; for (const k of S.slots) { k.v = null; k.t = 0; } }
  },
  // the canopy on the sand: four legs, the amber top and its valance, a table with helmets on it, the sign
  stand(B) {
    const y = groundHeight(B.x, B.z), M = new PBRBuilder(), X = B.x, Z = B.z;
    const amber = _c(QUADS.col), dark = _c('#2a2c30'), alu = _c('#b8bcc2'), white = _c('#f2efe6'), red = _c('#c8261e');
    for (const sx of [-1.5, 1.5]) for (const sz of [-1.5, 1.5]) M.box(X + sx - 0.03, X + sx + 0.03, y, y + 2.5, Z + sz - 0.03, Z + sz + 0.03, alu, RM.metal);
    M.box(X - 1.6, X + 1.6, y + 2.5, y + 2.57, Z - 1.6, Z + 1.6, amber, RM.fabric);
    M.box(X - 0.95, X + 0.95, y + 2.57, y + 2.7, Z - 0.95, Z + 0.95, amber, RM.fabric);
    for (const s of [-1, 1]) { M.box(X - 1.62, X + 1.62, y + 2.27, y + 2.5, Z + s * 1.6 - 0.015, Z + s * 1.6 + 0.015, dark, RM.fabric); M.box(X + s * 1.6 - 0.015, X + s * 1.6 + 0.015, y + 2.27, y + 2.5, Z - 1.6, Z + 1.6, dark, RM.fabric); }
    M.box(X - 0.9, X + 0.9, y + 0.72, y + 0.76, Z - 0.35, Z + 0.35, white, RM.plastic);
    for (const sx of [-0.85, 0.85]) for (const sz of [-0.3, 0.3]) M.box(X + sx - 0.02, X + sx + 0.02, y, y + 0.72, Z + sz - 0.02, Z + sz + 0.02, alu, RM.metal);
    for (const [hx, col] of [[-0.5, red], [-0.15, dark], [0.25, amber]]) M.geo(new THREE.SphereGeometry(0.15, 12, 8, 0, TAU, 0, Math.PI * 0.6), M4(X + hx, y + 0.76, Z, 0, 0, 0, 1, 1.05, 1.15), col, RM.plastic);
    // the sign on its two posts at the back of the sand, facing the promenade
    const sx = X - 2.9, sz = Z - 1.2;
    for (const d of [-1.15, 1.15]) M.box(sx + d - 0.04, sx + d + 0.04, y, y + 2.3, sz - 0.04, sz + 0.04, dark, RM.paint);
    M.box(sx - 1.25, sx + 1.25, y + 1.45, y + 2.25, sz - 0.03, sz + 0.03, dark, RM.paint);
    const m = new THREE.Mesh(M.build(), pbrMaterial({ key: 'quadstand' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#1d1f24'; g.fillRect(0, 0, 512, 160); g.fillStyle = QUADS.col; g.fillRect(0, 128, 512, 32);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 70px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('DUNE DOGS', 256, 58, 490);
    g.fillStyle = '#1d1f24'; g.font = '700 26px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(`QUAD HIRE · RIDE THE SAND · ${fmtMoney(QUADS.price)}`, 256, 145, 490);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
    for (const f of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), mat); p.position.set(sx, y + 1.85, sz + f * 0.035); p.rotation.y = f < 0 ? Math.PI : 0; scene.add(p); }
    // (solid: the table and the sign, in the collision grid as well)
    for (const b of [{ x0: X - 0.9, x1: X + 0.9, z0: Z - 0.35, z1: Z + 0.35, h: y + 0.76, kind: 'solid' }, { x0: sx - 1.25, x1: sx + 1.25, z0: sz - 0.05, z1: sz + 0.05, h: y + 2.25, kind: 'solid' }]) { b.isBox = true; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
  },
  // ---------- per frame ----------
  update(dt) {
    if (!this.sites.length) return;
    const P = Player;
    for (const S of this.sites) {
      const d = d2(P.x, P.z, S.x, S.z);
      if (!S.built && d < 280 * 280) this.build(S);
      else if (S.built && d > 360 * 360) this.unbuild(S);
      if (S.built) this.stock(S, dt);
    }
    if (this.rent) this.rentTick(dt);
    if ((this.fT -= dt) <= 0) { this.fT = 0.5; this.fetch(); }
    this.feel(dt);
  },
  spawn(k) {
    const v = Vehicles.spawn('quad', k.x, k.z, k.h, { parked: true });
    // (display: walking up to one, it's the hire that's offered, not just getting on)
    v.missionCar = true; v.counted = true; v.alarm = false; v.locked = true; v.display = true; v.quadSlot = k;
    Vehicles.setWheelKinds(v, v.model.rim, 'offroad');
    this.settle(v);
    k.v = v;
    return v;
  },
  // (parked, it sleeps and never works out the slope it's on: nose up or down the hill from the first frame)
  settle(v) {
    const T = v.t, zf = T.L / 2 - T.ohF, zr = -(T.L / 2 - T.ohR), [fx, fz] = v.local(0, zf), [rx, rz] = v.local(0, zr);
    v.y = groundHeight(v.x, v.z); v.slope = -Math.atan2(groundAt(fx, fz, v.y) - groundAt(rx, rz, v.y), zf - zr);
  },
  build(S) {
    S.built = true;
    for (const k of S.slots) if (!k.v || k.v.removed) this.spawn(k);
    const A = S.staffAt;
    if (A) {
      S.staff = Peds.spawnAt(A.x, A.z, { tag: 'quads', state: 'idle', force: true, managed: true, h: A.h, look: fillLook({ shirt: QUADS.col, pants: '#2a2c30', hat: 'cap', seed: 7203 }) });
      if (S.staff) { S.staff.timer = 9999; S.staff.keepOver = true; }
    }
  },
  unbuild(S) {
    S.built = false;
    for (const k of S.slots) {
      const v = k.v;
      if (v && !v.removed && !v.isPlayer && !(this.rent && this.rent.v === v)) v.remove();
      if (v && v.removed) k.v = null;
    }
    if (S.staff && !S.staff.removed) S.staff.remove();
    S.staff = null;
  },
  // (one wrecked or gone: another brought round after a while, once you're not stood right there)
  stock(S, dt) {
    for (const k of S.slots) {
      const v = k.v;
      if (v && !v.removed && !v.dead) continue;
      if (v) { if (v.dead) v.missionCar = false; k.v = null; k.t = v.dead ? 45 : 20; }
      if ((k.t -= dt) > 0 || d2(Player.x, Player.z, k.x, k.z) < 30 * 30) continue;
      if (Vehicles.list.some(o => !o.removed && d2(o.x, o.z, k.x, k.z) < 2.5 * 2.5)) continue;
      this.spawn(k);
    }
  },
  hireable(v) { return !!v && !!v.quadSlot && v.display && !v.dead && !v.removed && !v.isPlayer; },
  near() {
    if (Player.vehicle || Player.state !== 'foot') return null;
    const v = Vehicles.nearestEnterable(Player.x, Player.z, 3.2);
    return this.hireable(v) ? v : null;
  },
  site(v) { return this.sites.find(S => S.slots.includes(v.quadSlot)); },
  promptE(key) {
    const v = this.near();
    return v ? `${key('F')} Hire the ${v.t.name} quad · ${fmtMoney(QUADS.price)} · yours till you leave it` : null;
  },
  interact() {
    const v = this.near();
    if (!v) return false;
    if (!Money.can(QUADS.price)) { HUD.toast(`A quad is ${fmtMoney(QUADS.price)} to hire: you don't have it`); return true; }
    // (one at a time: the one you had goes back)
    if (this.rent) this.endRent('swap');
    Money.pay(QUADS.price); Audio.cash();
    const S = this.site(v), st = this.S();
    st.hires++; st.spent += QUADS.price;
    this.rent = { v, k: v.quadSlot, S, off: 0, rode: false, told: false };
    v.display = false; v.locked = false; v.parked = false; v.asleep = false; v.quadAway = false;
    HUD.say(S.name, pick(S.key === 'beach'
      ? ['Ride the wet sand, it\'s firmer. And mind the sunbathers.', 'Helmet\'s on the seat. Keep her out of the sea and off the promenade.', 'Down by the water\'s the fun bit. Bring her back in one piece.']
      : ['She\'ll climb anything the bikes can, just slower. Helmet\'s on the seat.', 'Keep all four on the ground over the knolls.', 'Take her up the trail if you like: the Ridge Run clock doesn\'t care what you ride.']), 4);
    Player.beginEnter(v);
    return true;
  },
  rentTick(dt) {
    const R = this.rent, v = R.v;
    if (v.removed) { this.rent = null; return; }
    if (v.dead) { this.rent = null; Money.take(QUADS.wreck); HUD.toast(`You wrecked the quad: ${fmtMoney(QUADS.wreck)} for the damage`); return; }
    if (Player.vehicle === v) {
      if (!R.rode) HUD.hint('quad', 'A quad doesn\'t lean: just steer. It grips on the dirt, the grass and the sand, and it\'s a little lively on the road.');
      R.rode = true; R.off = 0; return;
    }
    if (Player.state === 'entering' && Player.seq && Player.seq.v === v) return;
    R.off += dt;
    const far = d2(Player.x, Player.z, v.x, v.z) > QUADS.walk * QUADS.walk;
    // (paid and never got on it: after a while it's theirs again)
    if (!R.rode) { if (far || R.off > 30) this.endRent('left'); return; }
    if (d2(v.x, v.z, R.k.x, R.k.z) < QUADS.back * QUADS.back && v.speed < 1) { this.endRent('back'); return; }
    if (!R.told) { R.told = true; HUD.toast(`Walk away and the hire's over. Step off it back at ${R.S.name} to hand it in`); }
    if (far || R.off > QUADS.idle) this.endRent('left');
  },
  endRent(why) {
    const R = this.rent;
    if (!R) return;
    this.rent = null;
    const v = R.v;
    if (why === 'back') HUD.toast(`Quad handed back to ${R.S.name}. Come ride again`, 'money');
    else if (why === 'left') HUD.toast(`Your quad hire's over: ${R.S.name} will fetch it`, 'money');
    if (v.removed || v.dead) return;
    if (Player.vehicle === v) Game.exitVehicle(true);
    v.display = true; v.locked = true; v.parked = true; v.quadAway = true; v.throttle = 0; v.steer = 0; v.handbrake = true;
  },
  // a quad that's been left: back in its place once nobody's watching (handed in at its place in plain view, it
  // stays where you stepped off it till you look away)
  fetch() {
    for (const S of this.sites) for (const k of S.slots) {
      const v = k.v;
      if (!v || !v.quadAway || v.removed || v.dead || v.isPlayer || (Player.seq && Player.seq.v === v)) continue;
      if (Traffic.visible(v.x, v.z, 0.2) && d2(v.x, v.z, Player.x, Player.z) < 150 * 150) continue;
      if (!S.built) { v.remove(); k.v = null; continue; }
      if (d2(v.x, v.z, k.x, k.z) > 1 && Vehicles.list.some(o => o !== v && !o.removed && d2(o.x, o.z, k.x, k.z) < 2.2 * 2.2)) continue;
      v.x = k.x; v.z = k.z; v.h = k.h; v.vx = v.vz = v.w = v.vy = 0; v.onGround = true; v.asleep = false; v.quadAway = false; this.settle(v);
    }
  },
  // knobblies on tarmac: a patter through the seat and the bars, every few metres a seam or a patch the stiff little
  // springs bounce off, and a little squirm at speed
  feel(dt) {
    const v = Player.vehicle;
    if (!v || !v.t.quad || v.dead || !v.onGround || !v.surf || v.surf.mu < 0.9) return;
    const sp = v.speed;
    if (sp < 3) return;
    const k = Math.min(1, sp / 14), s = v.susp;
    s.yv += (Math.random() - 0.5) * 0.45 * sp * 0.012;
    if (Math.random() < dt * sp / 9) { s.yv += rand(0.5, 0.8) * (Math.random() < 0.5 ? -1 : 1) * k; s.pv += (Math.random() - 0.5) * 0.6 * k; }
    v.w += (Math.random() - 0.5) * 2.2 * k * dt;
  },
  // (06e_moto.js, in place of a bike's lean: flat on the ground under it, across the axles, and a touch of body roll
  // out of a bend)
  roll(v, dt) {
    const T = v.t, x = T.Wd / 2 - T.tireW / 2;
    let side = 0;
    if (v.onGround && !v.dead) { const [lx, lz] = v.local(x, 0), [rx, rz] = v.local(-x, 0); side = clamp(Math.atan2(groundAt(lx, lz, v.y) - groundAt(rx, rz, v.y), 2 * x), -0.4, 0.4); }
    const body = (v.driver || v.isPlayer) && !v.dead ? clamp(-(v.ays || 0) / GRAV * 0.05, -0.045, 0.045) : 0;
    v.qRoll = damp(v.qRoll || 0, side + body, 9, dt);
    return v.qRoll;
  },
  // the rider: sat up astride the seat, knees out round the tank, boots on the footrests, hands on the grips turning
  // the bars; leaning in a little on the gas
  pose(p, v) {
    const st = clamp(v.steer || 0, -1, 1), th = 0.08 + clamp(v.throttle || 0, 0, 1) * 0.08;
    p.bodyPitch = th; p.hipY = 0; p.sX = 0.04;
    for (const s of [0, 1]) {
      p['lFl' + s] = -1.25 - th; p['kFl' + s] = 1.4; p['fFl' + s] = 0.18; p['lAb' + s] = 0.38; p['lYw' + s] = 0;
      p['aFl' + s] = -0.86; p['eFl' + s] = -0.32; p['aAb' + s] = 0.34; p['aYw' + s] = 0.02;
    }
    p.aFl0 -= 0.22 * st; p.aFl1 += 0.22 * st;
    p.nX = -th * 0.5; p.nY = -0.22 * st;
  },
  blips() {
    return this.sites.map(S => ({ x: S.x, z: S.z, glyph: 'Q', color: QUADS.col, small: true, name: `Quad hire: ${S.name}`, desc: `Burro 450 quads to hire, ${fmtMoney(QUADS.price)}, yours till you leave it${S.key === 'beach' ? ': ride the sand' : ': beside the dirt bikes, and good for the Ridge Run'}` }));
  },
};
