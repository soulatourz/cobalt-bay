// ============================================================
// V192: e-scooters. Zipp docks on street corners round the city (downtown, the beach, Mirador Park, the marina,
// Eastgate, Midtown), three lime-green scooters at each. F on one and it unlocks ($1), then it's a dollar a minute
// till you step off, wherever that is (it stays there for the next person). Standing up on the deck, both hands on
// the bars, a quiet electric whine, about 25 km/h flat out: the motorcycles' single-track physics, so lean into the
// corners and mind the kerbs. Not yours, not a crime.
// ============================================================
const SCOOT = { unlock: 1, perMin: 1, perDock: 3, col: '#7ad62b' };
const SCOOT_SITES = [[700, 430], [400, 905], [1985, 470], [1035, 990], [560, 610], [1300, 330], [880, 760]];
function buildScooterModel(key) {
  if (CarModels[key]) return CarModels[key];
  const T = VTYPES[key];
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder();
  const white = C(0xffffff), black = C(0x111214), grey = C(0x5a5e64), alu = C(0xb8bcc2);
  const tube = (g, x0, y0, z0, x1, y1, z1, r, col) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
    g.addGeo(new THREE.CylinderGeometry(r, r, L, 8), col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1)));
  };
  const wr = T.wr, zF = T.L / 2 - T.ohF, zR = -(T.L / 2 - T.ohR), dy = wr + 0.03;
  // the deck (painted underneath, grip tape on top), the rear guard over the back wheel
  G.p.addGeo(new THREE.BoxGeometry(0.15, 0.045, zF - zR - 0.18), white, M4(0, dy, (zF + zR) / 2 - 0.02));
  G.d.addGeo(new THREE.BoxGeometry(0.13, 0.006, zF - zR - 0.24), black, M4(0, dy + 0.026, (zF + zR) / 2 - 0.02));
  G.p.addGeo(new THREE.BoxGeometry(0.1, 0.012, 0.22), white, M4(0, wr + 0.12, zR - 0.02, -0.25, 0, 0));
  // the stem: up from the front fork, raked back a little, the bars across the top with grips
  const top = [0, 1.02, zF - 0.11];
  tube(G.p, 0, wr + 0.02, zF - 0.01, ...top, 0.02, white);
  for (const s of [-1, 1]) tube(G.d, s * 0.035, wr, zF, s * 0.03, wr + 0.18, zF - 0.02, 0.01, grey);
  tube(G.d, -0.23, top[1], top[2], 0.23, top[1], top[2], 0.012, alu);
  for (const s of [-1, 1]) tube(G.d, s * 0.17, top[1], top[2], s * 0.25, top[1], top[2], 0.017, black);
  // a little display on the bars, the lamp on the stem, the brake light
  G.d.addGeo(new THREE.BoxGeometry(0.07, 0.015, 0.05), black, M4(0, top[1] + 0.015, top[2] + 0.01));
  lit.box(-0.025, 0.025, 0.8, 0.84, zF - 0.06, zF - 0.04, C(0xfff4d0), true);
  lit.box(-0.03, 0.03, wr + 0.12, wr + 0.14, zR - 0.13, zR - 0.12, C(0xff2a20), true);
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const topF = new Float32Array(25); for (let i = 0; i < 25; i++) topF[i] = 1.0;
  const model = {
    paint, glass: glassG, trim, lit: lit.build(), shadow: paint, lightParts: {}, roofY: 1.2, top: topF, decal: null, bars: [],
    turret: null, hideRider: false, boxes: [[-T.Wd / 2, T.Wd / 2, 0.1, 1.05, -T.L / 2, T.L / 2], [0, 0, -1, -1, 0, 0]],
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: T.Wd / 2, za: 0.2, zb: -0.3 },
    // (the rider stands: the hips well up over the deck; Scooters.pose puts the feet on it and the hands on the bars)
    wheels: [[0, wr, zF, 1, 1], [0, wr, zR, 0, 1]], seat: [0, dy + 0.9, (zF + zR) / 2 - 0.08], rim: 'wire', hiQ: false,
    bar: top, deck: dy + 0.03,
  };
  CarModels[key] = model;
  return model;
}
const Scooters = {
  docks: [], ride: null,
  init() {
    const B = new PBRBuilder(), green = _c(SCOOT.col), dark = _c('#2a2e32');
    for (const [ax, az] of SCOOT_SITES) {
      const n = nearestNode(ax, az); if (!n) continue;
      let site = null;
      // (on the sidewalk just round a corner from the crossing, along the street)
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const x = n[0] * P + sx * (HR + 2.6), z = n[1] * P + sz * (HR + 9);
        if (landAt(x, z) && pointFree(x, z, 0.9) && pointFree(x, z + sz * 2.5, 0.9) && !onRoad(x, z) && [-1, 0, 1].every(k => pointFree(x - sx * 0.5, z + k, 0.35))) { site = { x, z, h: sz > 0 ? 0 : Math.PI, sz, sx }; break; }
      }
      if (!site) continue;
      const y = groundHeight(site.x, site.z);
      // the dock: a low rail along the kerb, a post with the green panel
      B.box(site.x - 0.03, site.x + 0.03, y, y + 0.3, site.z - 1.6, site.z + 1.6, dark, RM.metal);
      B.box(site.x - 0.05, site.x + 0.05, y, y + 1.9, site.z - 2.1, site.z - 2.0, dark, RM.metal);
      B.box(site.x - 0.04, site.x + 0.04, y + 1.2, y + 1.85, site.z - 2.35, site.z - 1.75, green, RM.paint);
      this.docks.push(Object.assign(site, { y, bikes: [], t: 0, name: districtName(site.x, site.z) || 'the city' }));
    }
    if (this.docks.length) { const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'scootdock' })); m.castShadow = true; scene.add(m); }
  },
  price() { return `$${SCOOT.unlock} to unlock, then $${SCOOT.perMin} a minute`; },
  update(dt) {
    if (!this.docks.length) return;
    const P0 = Player;
    // the docks near you stocked: three each (one taken and ridden off is replaced after a while)
    for (const d of this.docks) {
      const near = d2(P0.x, P0.z, d.x, d.z) < 170 * 170;
      d.bikes = d.bikes.filter(v => !v.removed && !v.dead && !v.isPlayer && d2(v.x, v.z, d.x, d.z) < 5 * 5);
      if (!near) continue;
      if (d.bikes.length < SCOOT.perDock && (d.t -= dt) <= 0) {
        d.t = 0;
        const k = [0, 1, 2].find(i => !d.bikes.some(v => v.slot === i));
        const z = d.z + (k - 1) * 1.0;
        // (parked on the slant, nose out toward the kerb and along the street)
        const v = Vehicles.spawn('escooter', d.x - d.sx * 0.5, z, d.h + (d.sx > 0 ? -0.75 : 0.75) * (d.sz > 0 ? 1 : -1), { parked: true, color: SCOOT.col });
        v.rental = true; v.counted = true; v.slot = k; v.dock = d; d.bikes.push(v);
      }
    }
    // the meter
    const v = P0.vehicle;
    // (only a Zipp: the other hires (dirt bikes, jet skis, airboats, the seaplane) run their own meters)
    if (v && v.rental && v.t.scoot && (!this.ride || this.ride.v !== v)) this.start(v);
    if (this.ride) {
      if (P0.vehicle !== this.ride.v) this.stop();
      else { this.ride.t += dt; if ((this.ride.hud -= dt) <= 0) { this.ride.hud = 1; const m = Math.ceil(this.ride.t / 60); HUD.mission('Zipp', `${m} min · $${SCOOT.unlock + m * SCOOT.perMin} so far · step off to end the ride`); } }
    }
    // (left lying about far from anyone: back to the depot)
    if ((this.sweepT = (this.sweepT || 0) - dt) <= 0) { this.sweepT = 10; for (const q of Vehicles.list) if (q.rental && q.t.scoot && !q.isPlayer && !q.dock && d2(q.x, q.z, P0.x, P0.z) > 350 * 350) q.remove(); }
  },
  start(v) {
    if (!Money.pay(SCOOT.unlock)) { HUD.toast(`It's $${SCOOT.unlock} to unlock: you don't have it`); Game.exitVehicle(true); return; }
    if (v.dock) { v.dock.bikes = v.dock.bikes.filter(q => q !== v); v.dock.t = 25; v.dock = null; }
    this.ride = { v, t: 0, hud: 0 };
    Save.d.scoot = Save.d.scoot || { rides: 0, spent: 0 }; Save.d.scoot.rides++;
    HUD.toast(`Zipp unlocked: $${SCOOT.unlock}, then $${SCOOT.perMin} a minute. Step off to end the ride`);
    Audio.beep && Audio.beep(true);
  },
  stop() {
    const R = this.ride; this.ride = null;
    const m = Math.max(1, Math.ceil(R.t / 60)), cost = m * SCOOT.perMin;
    Money.pay(cost);
    Save.d.scoot.spent += SCOOT.unlock + cost;
    HUD.mission(null);
    HUD.toast(`Ride ended: ${m} min, $${SCOOT.unlock + cost}`);
  },
  // standing on it: feet on the deck (one ahead of the other), hands on the bars, a little lean into the corners
  pose(p, v) {
    p.bodyPitch = 0.14 + Math.min(0.12, Math.abs(v.fwd || 0) * 0.012);
    p.hipY = -0.02;
    p.lFl0 = -0.32; p.kFl0 = 0.42; p.fFl0 = -0.08;
    p.lFl1 = 0.12; p.kFl1 = 0.26; p.fFl1 = 0.12;
    p.lAb0 = 0.04; p.lAb1 = 0.06; p.lYw0 = 0; p.lYw1 = 0.25;
    for (const s of [0, 1]) { p['aFl' + s] = -0.95; p['eFl' + s] = -0.35; p['aAb' + s] = 0.18; p['aYw' + s] = 0.05; }
    p.nX = -0.1;
  },
  blips() {
    const P0 = Player, out = [];
    for (const d of this.docks) if (d2(P0.x, P0.z, d.x, d.z) < 700 * 700) out.push({ x: d.x, z: d.z, glyph: '🛴', color: SCOOT.col, small: true, name: 'Zipp scooters', desc: `E-scooters to rent: ${this.price()}` });
    return out;
  },
};
