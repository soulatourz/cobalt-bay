// ============================================================
// V178: bicycles. A BMX (small wheels, a stubby frame, riser bars, pegs) and a road bike (big thin wheels, a
// light frame, drop bars). They ride on the motorcycles' single-track physics (lean, the stand, getting thrown off),
// but you power them: the pedals go round when you push, freewheel when you coast, and Shift is a sprint out of the
// saddle that runs your stamina down. No engine, no fuel, the tick of the freewheel. Buy one at any BIKES shop.
// ============================================================
function buildBikeModel(key) {
  if (CarModels[key]) return CarModels[key];
  const T = VTYPES[key], bmx = !!T.bmx;
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder();
  const white = C(0xffffff), black = C(0x111214), chrome = C(0xb8bcc2), grey = C(0x4a4e54), tan = C(0x8a6a44);
  const tube = (g, x0, y0, z0, x1, y1, z1, r, col) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
    g.addGeo(new THREE.CylinderGeometry(r, r, L, 8), col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1)));
  };
  const wr = T.wr, zF = T.L / 2 - T.ohF, zR = -(T.L / 2 - T.ohR);
  // the frame's joints: the bottom bracket, the seat cluster, the head tube's top and bottom
  const bb = [0, wr - (bmx ? 0.02 : 0.07), zR + (bmx ? 0.38 : 0.42)];
  const st = [0, bmx ? 0.78 : 0.92, bb[2] - (bmx ? 0.1 : 0.16)];
  const ht = [0, bmx ? 0.8 : 0.9, zF - (bmx ? 0.2 : 0.17)], hb = [0, bmx ? 0.62 : 0.72, zF - (bmx ? 0.16 : 0.12)];
  const fr = bmx ? 0.022 : 0.017;
  tube(G.p, ...bb, ...st, fr, white); tube(G.p, ...st, ...ht, fr, white); tube(G.p, ...bb, ...hb, fr * 1.15, white); tube(G.p, ...ht, ...hb, fr * 1.25, white);
  for (const s of [-1, 1]) { tube(G.p, s * 0.05, wr, zR, s * 0.035, bb[1], bb[2], fr * 0.7, white); tube(G.p, s * 0.05, wr, zR, s * 0.02, st[1] - 0.02, st[2], fr * 0.7, white); }
  // the fork, down to the front axle
  for (const s of [-1, 1]) tube(G.d, s * 0.045, hb[1], hb[2], s * 0.05, wr, zF, 0.013, bmx ? chrome : grey);
  // the seat post and the saddle
  const sp = [0, st[1] + (bmx ? 0.06 : 0.12), st[2] - (bmx ? 0.02 : 0.05)];
  tube(G.d, ...st, ...sp, 0.013, chrome);
  airLoft(G, [{ z: sp[2] + 0.15, w: 0.02, y0: sp[1], y1: sp[1] + 0.03, e: 2 }, { z: sp[2] + 0.05, w: 0.04, y0: sp[1] - 0.005, y1: sp[1] + 0.045, e: 2.4 }, { z: sp[2] - 0.08, w: 0.08, y0: sp[1] - 0.01, y1: sp[1] + 0.05, e: 2.6 }, { z: sp[2] - 0.12, w: 0.07, y0: sp[1], y1: sp[1] + 0.045, e: 2.4 }], 10, () => 'd', null);
  // the stem and the bars: risers with a crossbar on the BMX, drops on the road bike
  const bar = [0, ht[1] + (bmx ? 0.2 : 0.04), ht[2] + (bmx ? 0.02 : 0.09)];
  tube(G.d, ...ht, ...bar, 0.014, chrome);
  if (bmx) {
    for (const s of [-1, 1]) tube(G.d, s * 0.06, bar[1] - 0.08, bar[2] - 0.02, s * 0.3, bar[1] + 0.06, bar[2] - 0.05, 0.011, chrome);
    tube(G.d, -0.3, bar[1] + 0.06, bar[2] - 0.05, 0.3, bar[1] + 0.06, bar[2] - 0.05, 0.011, chrome);
    tube(G.d, -0.12, bar[1] - 0.02, bar[2] - 0.03, 0.12, bar[1] - 0.02, bar[2] - 0.03, 0.01, chrome);
    for (const s of [-1, 1]) tube(G.d, s * 0.24, bar[1] + 0.06, bar[2] - 0.05, s * 0.33, bar[1] + 0.06, bar[2] - 0.05, 0.018, black);
    // the pegs on the axles
    for (const s of [-1, 1]) for (const z of [zF, zR]) tube(G.d, s * 0.06, wr, z, s * 0.15, wr, z, 0.018, chrome);
  } else {
    tube(G.d, -0.2, bar[1], bar[2], 0.2, bar[1], bar[2], 0.012, black);
    for (const s of [-1, 1]) { tube(G.d, s * 0.2, bar[1], bar[2], s * 0.21, bar[1] - 0.02, bar[2] + 0.1, 0.012, black); tube(G.d, s * 0.21, bar[1] - 0.02, bar[2] + 0.1, s * 0.21, bar[1] - 0.13, bar[2] + 0.06, 0.012, black); tube(G.d, s * 0.21, bar[1] - 0.13, bar[2] + 0.06, s * 0.21, bar[1] - 0.14, bar[2] - 0.02, 0.012, black); }
    // a bottle cage on the down tube
    tube(G.d, 0, bb[1] + 0.2, bb[2] + 0.16, 0, bb[1] + 0.34, bb[2] + 0.28, 0.032, tan);
  }
  // the chainring and the chain along the right (the cranks turn: Bicycle.attach)
  G.d.addGeo(new THREE.CylinderGeometry(bmx ? 0.1 : 0.1, bmx ? 0.1 : 0.1, 0.008, 18).rotateZ(Math.PI / 2), grey, M4(-0.06, bb[1], bb[2]));
  tube(G.d, -0.06, bb[1] + 0.09, bb[2], -0.05, wr + 0.04, zR, 0.005, black); tube(G.d, -0.06, bb[1] - 0.09, bb[2], -0.05, wr - 0.04, zR, 0.005, black);
  lit.box(-0.02, 0.02, (bmx ? 0.6 : 0.7) - 0.02, (bmx ? 0.6 : 0.7) + 0.02, zF - 0.08, zF - 0.05, C(0xfff4d0), true);
  lit.box(-0.02, 0.02, sp[1] - 0.1, sp[1] - 0.06, sp[2] - 0.13, sp[2] - 0.11, C(0xff2a20), true);
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const top = new Float32Array(25); for (let i = 0; i < 25; i++) top[i] = 1.0;
  const model = {
    paint, glass: glassG, trim, lit: lit.build(), shadow: paint, lightParts: {}, roofY: 1.2, top, decal: null, bars: [],
    turret: null, hideRider: false, boxes: [[-T.Wd / 2, T.Wd / 2, 0.2, 1.0, -T.L / 2, T.L / 2], [0, 0, -1, -1, 0, 0]],
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: T.Wd / 2, za: 0.2, zb: -0.3 },
    // (the rider: hips over the saddle; Bicycle.pose stretches the legs to the pedals and the arms to the bars)
    wheels: [[0, wr, zF, 1, 1], [0, wr, zR, 0, 1]], seat: [0, sp[1] + 0.03, sp[2] - 0.05], rim: 'wire', hiQ: false,
    bb, bar,
  };
  CarModels[key] = model;
  return model;
}
const Bicycle = {
  // the cranks and pedals: their own mesh on the bike, turned as you pedal
  attach(v) {
    const m = v.model, T = v.t, g = new IdxGeo(), black = C(0x111214), grey = C(0x6a6e74), L = T.bmx ? 0.165 : 0.172;
    for (const s of [-1, 1]) {
      g.addGeo(new THREE.BoxGeometry(0.012, L, 0.03), grey, M4(s * 0.085, -s * L / 2, 0));
      g.addGeo(new THREE.BoxGeometry(0.1, 0.02, 0.07), black, M4(s * 0.13, -s * L, 0));
    }
    g.addGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8).rotateZ(Math.PI / 2), grey, M4(0, 0, 0));
    const mesh = new THREE.Mesh(g.build(), Mats.carTrim); mesh.castShadow = true;
    mesh.position.set(m.bb[0], m.bb[1], m.bb[2] + T.mo); v.body.add(mesh);
    v.crank = mesh; v.pedalPh = 0; v.tickT = 0;
  },
  // turning the cranks: with the back wheel when you're pushing, still when you coast
  sync(v, dt) {
    const u = v.fwd, push = (v.isPlayer || v.driver) && v.throttle > 0.05 && !v.dead;
    if (push) v.pedalPh = (v.pedalPh + Math.max(0.8, u) / v.t.wr / (v.t.bmx ? 1.6 : 1.8) * dt) % (TAU * 1000);
    if (v.crank) v.crank.rotation.x = v.pedalPh;
    // (Shift: out of the saddle, on your stamina like a sprint on foot)
    if (v.isPlayer && Player.vehicle === v) { Player.updateStamina(dt, !!v.boost && v.throttle > 0.3 && !v.dead); v.sprinting = !!Player.sprinting; }
    else v.sprinting = false;
    // (the freewheel ticking when you coast)
    if (v.isPlayer && !push && u > 1.5 && (v.tickT -= dt) <= 0) { v.tickT = 0.9 / Math.max(2, u); if (Audio.click) Audio.click(0.25, 2.4); }
  },
  // your legs: how hard you can push. Shift is a sprint out of the saddle, while your stamina lasts
  power(v) {
    return v.isPlayer && v.sprinting ? 1.75 : 1;
  },
  // the rider: hips on the saddle, feet on the pedals going round, hands on the bars; out of the saddle sprinting
  pose(p, v) {
    // (the torso leans forward by th; a thigh's angle ahead of straight down is -lFl - th, so it's set from the angle
    // wanted: up toward level as the pedal comes over the top, down near straight at the bottom, the knee with it)
    const ph = v.pedalPh || 0, bmx = !!v.t.bmx, up = v.sprinting ? 1 : 0;
    const th = (bmx ? 0.38 : 0.62) + up * 0.12;
    for (const s of [0, 1]) {
      const a = ph + (s ? Math.PI : 0), c = Math.cos(a), sn = Math.sin(a);
      const fw = (bmx ? 0.95 : 0.8) + (bmx ? 0.4 : 0.42) * c - up * 0.08;
      p['lFl' + s] = -fw - th;
      p['kFl' + s] = (bmx ? 1.45 : 1.2) + (bmx ? 0.6 : 0.68) * c + 0.1 * sn;
      p['fFl' + s] = 0.1 + 0.18 * sn;
      p['lAb' + s] = 0.05; p['lYw' + s] = 0;
    }
    p.bodyPitch = th;
    p.hipY = up * 0.1;
    for (const s of [0, 1]) { p['aFl' + s] = bmx ? -0.75 : -0.85; p['eFl' + s] = bmx ? -0.5 : -0.25; p['aAb' + s] = 0.16; p['aYw' + s] = 0.08; }
    p.nX = -(th * 0.7);
    if (v.sprinting) p.sZ = 0.12 * Math.sin(ph);
  },
};
