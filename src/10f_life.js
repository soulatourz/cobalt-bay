// ============================================================
// Everyday life. The city keeps its own hours: almost nobody about before dawn, the morning rush, a lunch crowd,
// the evening rush, nightlife round the clubs and bars. People go in and out of the shops that are open, sit at
// the café tables out front, line up at the food carts, walk their dogs, wait in line outside the clubs past a
// bouncer, step out of the bars for air, sit out on their porches and come home in the evening.
// Everything here is spawned near the player and cleared away behind them.
// ============================================================
const _lifeNear = [];
const LIFE_CARTS = [['HOT DOGS', '#c8302a', '#f2c12e', 9, 21], ['TACOS', '#2a8a4a', '#f2efe6', 10, 23], ['ICE CREAM', '#f2a0b8', '#f2efe6', 11, 20], ['COFFEE', '#5a3a2a', '#e8d8b0', 6, 14], ['FRUIT', '#e88a2a', '#3a8a3a', 9, 18], ['ELOTES', '#e8c040', '#2a6a8a', 15, 22]];
function makeLifeAtlas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  LIFE_CARTS.forEach(([name, bg, fg], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    g.fillStyle = bg; g.fillRect(x, y, 256, 64); g.fillStyle = fg;
    g.font = `900 ${38}px "Oswald", "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = Math.min(1, 236 / g.measureText(name).width); g.save(); g.translate(x + 128, y + 34); g.scale(s, 1); g.fillText(name, 0, 0); g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  return t;
}
const lifeUV = i => { const x = (i % 2) * 256, y = Math.floor(i / 2) * 64; return [x / 512, 1 - (y + 64) / 512, (x + 256) / 512, 1 - y / 512]; };

// a dog for the dog walkers, built like Rocco at home (a smooth body, a head that turns and drops to sniff,
// jointed legs that trot in diagonal pairs, a tail that wags), in a few coats and sizes
const DOG_COATS = [['#c8975a', '#e0c08e'], ['#1c1a18', '#5a4a3a'], ['#f2efe6', '#e0d8c8'], ['#8a5a3a', '#c8a080'], ['#6a6a6a', '#b8b8b0'], ['#d8b070', '#f0e0c0']];
const NpcDogParts = {
  get(ci) {
    this.c = this.c || {};
    if (this.c[ci]) return this.c[ci];
    const coat = C(DOG_COATS[ci][0]), light = C(DOG_COATS[ci][1]), dk = C(0x1a1412), collar = C([0xb02020, 0x1d3c8a, 0x2a8a4a, 0x1a1a1a, 0xc8a020, 0x8a2a8a][ci % 6]);
    const ell = (G, x, y, z, r, sx, sy, sz, col, rz = 0) => { const g = new THREE.SphereGeometry(r, 12, 9); g.scale(sx, sy, sz); if (rz) g.rotateZ(rz); g.translate(x, y, z); G.addGeo(g, col); };
    const cyl = (G, r0, r1, h, col) => { const g = new THREE.CylinderGeometry(r0, r1, h, 8); g.translate(0, -h / 2, 0); G.addGeo(g, col); };
    const B = new IdxGeo();
    ell(B, 0, 0.6, -0.02, 0.25, 0.9, 0.95, 1.9, coat); ell(B, 0, 0.6, 0.27, 0.22, 1.0, 1.08, 1.0, coat); ell(B, 0, 0.5, 0.05, 0.18, 0.9, 0.7, 1.6, light);
    // the neck and head, about the neck's pivot (0, 0.7, 0.38)
    const Hd = new IdxGeo();
    ell(Hd, 0, 0.06, 0.04, 0.13, 1, 1.2, 1, coat);
    ell(Hd, 0, 0.17, 0.12, 0.14, 1.0, 0.95, 1.12, coat); ell(Hd, 0, 0.13, 0.29, 0.075, 1.0, 0.85, 1.6, light); ell(Hd, 0, 0.16, 0.405, 0.03, 1.2, 0.9, 0.9, dk);
    for (const s of [-1, 1]) { ell(Hd, s * 0.07, 0.21, 0.23, 0.022, 1, 1, 0.6, dk); ell(Hd, s * 0.12, 0.15, 0.11, 0.075, 0.45, 1.3, 0.9, coat, s * 0.25); }
    const tor = new THREE.TorusGeometry(0.115, 0.022, 6, 16); tor.rotateX(Math.PI / 2 - 0.4); tor.translate(0, 0, 0.03); Hd.addGeo(tor, collar);
    const Tl = new IdxGeo(); { const g = new THREE.CylinderGeometry(0.025, 0.045, 0.42, 6); g.translate(0, 0.21, 0); Tl.addGeo(g, coat); }
    const UF = new IdxGeo(), UR = new IdxGeo(), LO = new IdxGeo();
    cyl(UF, 0.055, 0.05, 0.28, coat); cyl(UR, 0.075, 0.05, 0.28, coat); cyl(LO, 0.042, 0.036, 0.27, coat); ell(LO, 0, -0.28, 0.025, 0.045, 1.0, 0.6, 1.4, light);
    return (this.c[ci] = { body: B.build(), head: Hd.build(), tail: Tl.build(), upF: UF.build(), upR: UR.build(), lo: LO.build() });
  },
  mat() { return this.m || (this.m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 })); },
};
class NpcDog {
  constructor(x, z, h) {
    const ci = Math.floor(Math.random() * DOG_COATS.length), G = NpcDogParts.get(ci), M = NpcDogParts.mat(), size = rand(0.45, 0.8);
    this.g = new THREE.Group(); this.g.scale.setScalar(size);
    this.body = new THREE.Group(); this.g.add(this.body);
    const mk = (geo, parent) => { const m = new THREE.Mesh(geo, M); m.castShadow = true; parent.add(m); return m; };
    mk(G.body, this.body);
    this.neck = new THREE.Group(); this.neck.position.set(0, 0.7, 0.38); this.body.add(this.neck); mk(G.head, this.neck);
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.66, -0.47); this.body.add(this.tail); mk(G.tail, this.tail).rotation.x = -2.1;
    this.legs = [];
    for (const [lx, lz, front] of [[-0.12, 0.27, 1], [0.12, 0.27, 1], [-0.12, -0.33, 0], [0.12, -0.33, 0]]) {
      const hip = new THREE.Group(); hip.position.set(lx, 0.58, lz); this.body.add(hip); mk(front ? G.upF : G.upR, hip);
      const knee = new THREE.Group(); knee.position.set(0, -0.28, 0); hip.add(knee); mk(G.lo, knee);
      this.legs.push({ hip, knee, front, side: lx < 0 ? 0 : 1 });
    }
    scene.add(this.g);
    this.x = x; this.z = z; this.h = h; this.ph = Math.random() * TAU; this.sniff = 0; this.sn = 0; this.size = size; this.t = Math.random() * 10; this.wag = rand(0.3, 0.8);
  }
  update(dt, tx, tz, walkSp) {
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
    this.t += dt;
    // trots to its spot by the walker, now and then stops to sniff
    this.sniff -= dt;
    if (this.sniff < -rand(6, 14)) this.sniff = rand(1.2, 2.6);
    let sp = 0;
    if (d > 0.05) { sp = Math.min(d * 3, walkSp * 1.6 + 0.4); if (this.sniff > 0 && d < 2.4) sp *= 0.15; const k = Math.min(1, sp * dt / d); this.x += dx * k; this.z += dz * k; if (d > 0.2) this.h = dampAngle(this.h, Math.atan2(dx, dz), 6, dt); }
    // the gait: diagonal pairs, the knees folding on the way forward (a shorter dog takes quicker steps)
    const run = smooth01((sp / this.size - 3) / 2.5);
    this.ph += dt * (sp / ((0.9 + run * 0.7) * this.size)) * TAU;
    const amp = smooth01(sp / 0.4) * (0.5 + 0.35 * run);
    for (const L of this.legs) {
      const q = this.ph + (L.front ? (L.side ? Math.PI : 0) : (L.side ? 0 : Math.PI) + run * 0.6);
      L.hip.rotation.x = Math.sin(q) * amp;
      L.knee.rotation.x = (L.front ? -1 : 1) * Math.max(0, Math.cos(q)) * amp * 0.9;
    }
    this.body.rotation.x = Math.sin(this.ph * 2) * 0.03 * amp;
    this.body.position.y = Math.abs(Math.sin(this.ph)) * 0.025 * amp;
    this.sn = damp(this.sn, this.sniff > 0 && sp < 0.6 ? 1 : 0, 5, dt);
    this.neck.rotation.x = -0.15 + this.sn * 0.95 + Math.sin(this.t * 0.7) * 0.05;
    this.neck.rotation.y = Math.sin(this.t * 0.4) * 0.35 * (1 - amp) * (1 - this.sn);
    this.tail.rotation.y = Math.sin(this.t * 11) * 0.45 * this.wag;
    this.tail.rotation.x = 0.2 * this.wag;
    this.g.position.set(this.x, groundHeight(this.x, this.z), this.z);
    this.g.rotation.set(0, this.h, 0);
    return sp;
  }
  // where the leash clips on
  collar() { const s = this.size; return [this.x + Math.sin(this.h) * 0.41 * s, groundHeight(this.x, this.z) + (0.7 - this.sn * 0.12) * s, this.z + Math.cos(this.h) * 0.41 * s]; }
  remove() { scene.remove(this.g); }
}

// states that take someone out of a line, off a chair or away from a post
const LIFE_GONE = new Set(['flee', 'fly', 'down', 'getup', 'fight', 'cower', 'handsup', 'film', 'watch', 'call']);
const _lifePark = [];
const CityLife = {
  pedK: 1, carK: 1, rhythmT: 0, shopT: 0, slowT: 0, terraces: [], carts: [], clubs: new Map(), walkers: [], porches: new Map(), peds: new Set(),
  // pedestrians and traffic through the day (a share of the usual numbers)
  PED_CURVE: [[0, 0.45], [2, 0.25], [4, 0.14], [5.5, 0.3], [7, 0.75], [8, 1.15], [9.5, 0.95], [12, 1.12], [13.5, 1.1], [15, 0.95], [17.5, 1.2], [19.5, 0.95], [21, 0.75], [23, 0.55], [24, 0.45]],
  CAR_CURVE: [[0, 0.5], [2, 0.3], [4.5, 0.3], [6, 0.6], [7.5, 1.25], [9, 1.05], [16, 1.0], [17.5, 1.25], [19.5, 0.95], [22, 0.65], [24, 0.5]],
  curve(hr, pts) { for (let i = 0; i < pts.length - 1; i++) { const [h0, v0] = pts[i], [h1, v1] = pts[i + 1]; if (hr >= h0 && hr <= h1) return lerp(v0, v1, smooth01((hr - h0) / (h1 - h0))); } return pts[0][1]; },
  // ---------- cars coming and going at the curb ----------
  departing: [], parkers: [], carT: 4, stats: { departed: 0, parked: 0, inShop: 0, outShop: 0, served: 0, admitted: 0 },
  carLife(dt) {
    this.carT -= dt;
    // a driver walks to a parked car and pulls out
    for (let i = this.departing.length - 1; i >= 0; i--) {
      const D = this.departing[i]; D.t += dt;
      const v = D.v, p = D.p;
      if (v.removed || v.dead || v.driver || v.isPlayer || D.t > 40) { this.departing.splice(i, 1); p.departing = false; if (!p.removed && !p.dead && p.state === 'goto' && p.target && p.target.then === 'remove') p.attachToRing(); continue; }
      if (p.removed && !p.dead) { this.departing.splice(i, 1); this.depart(v, D.look); continue; }
      if (p.dead || p.rag || p.state === 'flee') { this.departing.splice(i, 1); p.departing = false; }
    }
    this.parkers = this.parkers.filter(v => {
      if (!v.removed && v.ai && v.ai.parkTarget) return true;
      const sp = v.lifeSpot; v.lifeSpot = null;
      if (sp && sp.car === v && (v.removed || v.parkedSpot !== sp)) sp.car = null;
      return false;
    });
    if (this.carT > 0) return;
    this.carT = rand(3, 7) / Math.max(0.4, this.carK) / clamp(Crowds.carK(), 0.6, 2);
    if (Math.random() < 0.5) this.tryDepart(); else this.tryPark();
  },
  tryDepart() {
    if (this.departing.length >= 2) return;
    const px = Player.x, pz = Player.z, cands = [];
    for (const v of Vehicles.list) {
      if (!v.parkedSpot || v.parkedSpot.kind !== 'curb' || v.driver || v.isPlayer || v.dead || v.removed || v.missionCar || v.owned || v.t.police || v.t.air || v.t.boat) continue;
      const dd = d2(v.x, v.z, px, pz);
      if (dd > 30 * 30 && dd < 120 * 120) cands.push(v);
    }
    if (!cands.length) return;
    const v = pick(cands), [dx, dz] = doorSpot(v, 1);
    let p = null, bd = 28 * 28;
    for (const q of Peds.list) { if (q.state !== 'walk' || q.tag || q.cop || q.partner || q.jogger || q.dogWalker || q.dead) continue; const d = d2(q.x, q.z, dx, dz); if (d < bd) { bd = d; p = q; } }
    if (!p) {
      if (!this.hidden(dx, dz, 50) || !this.room()) return;
      const b = blockAt(v.x - Math.cos(v.h) * 3, v.z + Math.sin(v.h) * 3) || blockAt(v.x, v.z);
      if (!b) return;
      ringPos(b, ringProject(b, v.x, v.z), _rp);
      p = Peds.spawnAt(_rp.x, _rp.z, { h: _rp.h, look: { wealth: wealthAt(v.x, v.z) } });
    }
    p.state = 'goto'; p.target = { x: dx, z: dz, then: 'remove' }; p.departing = true;
    this.departing.push({ v, p, t: 0, look: p.look });
  },
  depart(v, look) {
    const sp = v.parkedSpot;
    if (sp) sp.car = null;
    v.parkedSpot = null; v.parked = false; v.asleep = false;
    const n = nearestNode(v.x, v.z);
    if (!n) return;
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    let best = null, bd = -2;
    for (const nb of nodeNeighbors(n[0], n[1])) { const dot = (nb[0] - n[0]) * fx + (nb[1] - n[1]) * fz; if (dot > bd) { bd = dot; best = nb; } }
    if (!best) return;
    Traffic.makeTrafficAI(v, [n, best]);
    v.traffic = true; v.ai.look = look || randomLook(); v.ai.cruise = rand(8, 12);
    this.stats.departed++;
  },
  tryPark() {
    if (this.parkers.length >= 2) return;
    const px = Player.x, pz = Player.z;
    for (const v of Vehicles.list) {
      if (!v.traffic || !v.ai || v.ai.mode !== 'traffic' || v.ai.parkTarget || v.t.bus || v.t.police || v.t.air || v.t.boat || v.isPlayer || v.dead || v.speed < 4 || v.ai.panic > 0) continue;
      const dd = d2(v.x, v.z, px, pz);
      if (dd < 40 * 40 || dd > 150 * 150) continue;
      const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -Math.cos(v.h), rz = Math.sin(v.h);
      // (the spaces up to 41 m off: a space it can take is 14-40 m ahead and up to 3.2 m to the side)
      for (const sp of Parking.near(v.x, v.z, 41, _lifePark)) {
        if (sp.car || sp.kind !== 'curb') continue;
        const dx = sp.x - v.x, dz = sp.z - v.z, along = dx * fx + dz * fz;
        if (along < 14 || along > 40) continue;
        const lat = dx * rx + dz * rz;
        if (lat < 0.8 || lat > 3.2 || Math.abs(wrapAngle(sp.h - v.h)) > 0.3) continue;
        let busy = false;
        for (const o of Vehicles.list) if (o !== v && d2(o.x, o.z, sp.x, sp.z) < 16) { busy = true; break; }
        if (busy) continue;
        sp.car = v; v.lifeSpot = sp; v.ai.parkTarget = sp; v.ai.parkT = 0; this.parkers.push(v);
        return;
      }
    }
  },
  // into the space: slow, signalling, a straight slide in; then the engine's off and the driver walks away
  drivePark(v, ai, dt) {
    const sp = ai.parkTarget;
    ai.parkT += dt;
    if (ai.parkT > 25 || (sp.car !== v && sp.car !== null)) { if (sp.car === v) sp.car = null; ai.parkTarget = null; return; }
    const dx = sp.x - v.x, dz = sp.z - v.z, d = Math.hypot(dx, dz);
    const along = dx * Math.sin(sp.h) + dz * Math.cos(sp.h);
    const st = steerToward(v, sp.x + Math.sin(sp.h) * Math.min(3, Math.max(0.5, along)), sp.z + Math.cos(sp.h) * Math.min(3, Math.max(0.5, along)));
    v.steer = st.steer; v.indicate = 1;
    speedControl(v, clamp(along * 0.55, 0, 6));
    if (d < 1.4 || along < 0.3) {
      const T = v.t;
      v.x = sp.x - Math.sin(sp.h) * T.mo; v.z = sp.z - Math.cos(sp.h) * T.mo; v.h = sp.h; v.vx = v.vz = v.w = 0;
      const look = ai.look;
      v.ai = null; v.driver = null; v.traffic = false; v.parked = true; v.parkedSpot = sp; sp.car = v; v.indicate = 0; v.throttle = 0; v.handbrake = true;
      if (d2(v.x, v.z, Player.x, Player.z) < 170 * 170) Peds.fromCar(v, 1, look, 'walk');
      this.stats.parked++;
    }
  },
  // the boats moored off the beach west of the pier
  moorings: [{ type: 'pboat', x: 776, z: SEA_Z + 59.6, h: -Math.PI / 2 }, { type: 'speedboat', x: 748, z: SEA_Z + 59.6, h: -Math.PI / 2 }, { type: 'speedboat', x: 640, z: SEA_Z + 59.6, h: Math.PI / 2 }],
  updateMoorings() {
    for (const m of this.moorings) {
      const near = d2(m.x, m.z, Player.x, Player.z) < 260 * 260;
      if (m.v && (m.v.removed || m.v.dead)) { m.v = null; m.gone = 180; }
      if (m.v && !m.v.isPlayer && !m.v.driver && d2(m.v.x, m.v.z, m.x, m.z) > 10 * 10) m.v = null;
      m.gone = Math.max(0, (m.gone || 0) - 0.5);
      if (near && !m.v && !m.gone && this.hidden(m.x, m.z, 60)) { m.v = Vehicles.spawn(m.type, m.x, m.z, m.h, { parked: true }); m.v.moored = true; m.v.asleep = false; m.v.y = WATER_Y; }
      if (!near && m.v && !m.v.isPlayer && !m.v.driver) { m.v.remove(); m.v = null; }
    }
  },
  init() {
    this.buildTerraces();
    this.buildCarts();
    this.houses = City.houses.filter(h => h.doorU !== undefined && h.front);
  },
  // ---------- the café tables out front ----------
  buildTerraces() {
    const pb = new PBRBuilder(), R = mulberry32(911), metal = RM.metal;
    pb.compact = true;
    for (const s of Shops.list) {
      const k = s.kind;
      if (!(k === 'cafe' || (k === 'restaurant' && R() < 0.5) || (k === 'bar' && R() < 0.4))) continue;
      const W = s.W, len = s.dU0 - s.ru0;
      const n = Math.min(2, Math.floor((len - 0.8) / 2.2));
      if (n < 1) continue;
      const P = (u, o) => [W.ax + W.tx * u + W.nx * o, W.az + W.tz * u + W.nz * o];
      const ha = Math.atan2(W.tx, W.tz), wl = s.wealth;
      const chairCol = wl === 0 ? '#e8e8e4' : wl >= 2 ? '#a8845a' : '#2a2c30', topCol = wl === 0 ? '#e8e8e4' : wl >= 2 ? '#f2efe6' : '#3a3c40';
      for (let i = 0; i < n; i++) {
        const u = s.ru0 + 1.4 + i * 2.2;
        const [x, z] = P(u, 0.8);
        if (!pointFree(x, z, 0.5)) continue;
        // the table, the chairs either side along the wall
        pb.cyl(x, z, 0.34, 0.34, CURB + 0.72, CURB + 0.75, _c(topCol), [0.4, 0], 14);
        pb.cyl(x, z, 0.03, 0.03, CURB, CURB + 0.72, _c('#2a2c30'), metal, 6); pb.cyl(x, z, 0.2, 0.2, CURB, CURB + 0.03, _c('#2a2c30'), metal, 10);
        const chairs = [];
        for (const sd of [-1, 1]) { const [cx, cz] = P(u + sd * 0.64, 0.8); const h = sd < 0 ? ha : ha + Math.PI; FK.chair(pb, cx, cz, h, chairCol, wl === 0 ? '#c8c8c4' : '#1a1a1a'); chairs.push({ x: cx, z: cz, h }); }
        // a parasol on the smarter streets
        if (wl >= 1 && R() < 0.7) {
          const col = _c(pick(['#2e4a32', '#7a1a22', '#1d2c4a', '#c8b070', '#f2efe6']));
          pb.cyl(x, z, 0.025, 0.025, CURB + 0.75, CURB + 2.4, _c('#c8c8c4'), metal, 6);
          for (let k = 0; k < 8; k++) { const a0 = k / 8 * TAU, a1 = (k + 1) / 8 * TAU, r = 1.05, y0 = CURB + 2.05, yt = CURB + 2.45; const A = [x, yt, z], B2 = [x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], C2 = [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r]; pb.tri(A, C2, B2, col, [0.8, 0]); pb.tri(A, B2, C2, col, [0.8, 0]); }
        }
        const circ = { x, z, r: 0.55, h: CURB + 0.9, kind: 'solid', ref: null, isBox: false };
        City.circles.push(circ); Grid.add(circ, x - 0.6, z - 0.6, x + 0.6, z + 0.6);
        this.terraces.push({ s, x, z, chairs, peds: [null, null], t: 0 });
      }
    }
    if (pb.p.length) { const m = new THREE.Mesh(pb.build(), Interiors.mats ? Interiors.mats.solid || pbrMaterial({ key: 'lifeFurn' }) : pbrMaterial({ key: 'lifeFurn' })); m.castShadow = true; m.receiveShadow = true; scene.add(m); Cull.region(m); }
  },
  // ---------- food carts ----------
  buildCarts() {
    const R = mulberry32(4242), pb = new PBRBuilder(), art = new PBRBuilder(), metal = RM.metal;
    pb.compact = art.compact = true;
    const blocks = City.blocks.filter(b => ['G', 'D', 'S', 'O', 'N', 'K'].includes(b.d));
    for (const b of blocks) {
      if (R() > (b.d === 'G' ? 1 : 0.45)) continue;
      for (const side of b.d === 'G' ? [0, 2] : [Math.floor(R() * 4)]) {
        // a spot near a corner, between the walkers' path and the curb
        const corner = side === 0 ? 0 : side === 1 ? b.w : side === 2 ? b.w + b.dd : 2 * b.w + b.dd;
        const sLen = side % 2 === 0 ? b.w : b.dd, s0 = corner + sLen * (0.18 + R() * 0.1);
        ringPos(b, s0, _rp);
        const ox = Math.cos(_rp.h), oz = -Math.sin(_rp.h);   // toward the curb (the ring runs with the block on its right)
        const x = _rp.x + ox * 1.25, z = _rp.z + oz * 1.25;
        if (!pointFree(x, z, 1.1)) continue;
        const ki = Math.floor(R() * LIFE_CARTS.length), [name, bg, fg] = LIFE_CARTS[ki], h = _rp.h;
        // the cart: a box on wheels with a counter, a striped umbrella, its name on the side
        const along = [Math.sin(h), Math.cos(h)], acr = [ox, oz];
        const Q = (a, c) => [x + along[0] * a + acr[0] * c, z + along[1] * a + acr[1] * c];
        pb.obox(x, z, 0.75, 1.7, CURB + 0.35, CURB + 1.05, h, _c(bg), [0.5, 0.1]);
        pb.obox(x, z, 0.85, 1.8, CURB + 1.05, CURB + 1.1, h, _c('#c8ccd0'), metal);
        for (const a of [-0.55, 0.55]) { const [wx, wz] = Q(a, 0); pb.obox(wx, wz, 0.82, 0.12, CURB + 0.02, CURB + 0.34, h, _c('#1a1a1a'), [0.8, 0]); }
        const [px, pz] = Q(0.6, 0.15); pb.cyl(px, pz, 0.025, 0.025, CURB + 1.1, CURB + 2.5, _c('#c8c8c4'), metal, 6);
        for (let k = 0; k < 8; k++) { const a0 = k / 8 * TAU, a1 = (k + 1) / 8 * TAU, r = 1.15, col = _c(k % 2 ? bg : '#f2efe6'); pb.tri([px, CURB + 2.55, pz], [px + Math.cos(a1) * r, CURB + 2.2, pz + Math.sin(a1) * r], [px + Math.cos(a0) * r, CURB + 2.2, pz + Math.sin(a0) * r], col, [0.8, 0]); pb.tri([px, CURB + 2.548, pz], [px + Math.cos(a0) * r, CURB + 2.198, pz + Math.sin(a0) * r], [px + Math.cos(a1) * r, CURB + 2.198, pz + Math.sin(a1) * r], col, [0.8, 0]); }
        // the sign on the sidewalk side (where the customers stand)
        const [u0, v0, u1, v1] = lifeUV(ki);
        const [ax, az] = Q(-0.8, -0.38), [bx, bz] = Q(0.8, -0.38);
        art.quad([ax, CURB + 0.55, az], [bx, CURB + 0.55, bz], [bx, CURB + 0.95, bz], [ax, CURB + 0.95, az], _c('#ffffff'), [0.6, 0], [u1, v0], [u0, v0], [u0, v1], [u1, v1]);
        art.quad([bx, CURB + 0.55, bz], [ax, CURB + 0.55, az], [ax, CURB + 0.95, az], [bx, CURB + 0.95, bz], _c('#ffffff'), [0.6, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
        // its footprint: two small circles along its length (one big one would push the vendor and the customer off their spots)
        for (const a of [-0.42, 0.42]) { const [qx, qz] = Q(a, 0); const circ = { x: qx, z: qz, r: 0.45, h: CURB + 1.1, kind: 'solid', ref: null, isBox: false }; City.circles.push(circ); Grid.add(circ, qx - 0.5, qz - 0.5, qx + 0.5, qz + 0.5); }
        const [vx, vz] = Q(0, 0.85), [cx0, cz0] = Q(0, -0.95);
        this.carts.push({ ki, name, open: LIFE_CARTS[ki].slice(3), x, z, h, vendorAt: { x: vx, z: vz, h: Math.atan2(-ox, -oz) }, front: { x: cx0, z: cz0, h: Math.atan2(ox, oz) }, along, vendor: null, line: [], serveT: rand(6, 14) });
      }
    }
    // (all over the city: the views draw them by region, 04ab_light)
    if (pb.p.length) { const m = new THREE.Mesh(pb.build(), pbrMaterial({ key: 'lifeCarts' })); m.castShadow = true; m.receiveShadow = true; scene.add(m); Cull.region(m); }
    if (art.p.length) { const m = new THREE.Mesh(art.build(), Interiors.mk ? Interiors.mk('lifeArt', makeLifeAtlas()) : new THREE.MeshStandardMaterial({ map: makeLifeAtlas() })); scene.add(m); Cull.region(m); }
  },
  // ---------- people we look after ----------
  // room for one more figure on screen (the everyday extras never take the last few)
  room() { return Humans.free.length > 12; },
  spawn(x, z, h, opts = {}) {
    const p = Peds.spawnAt(x, z, Object.assign({ h, tag: 'life', state: 'idle' }, opts));
    p.timer = 1e9; p.life = true;
    this.peds.add(p);
    return p;
  },
  sitAt(ch, look, reg) {
    const p = this.spawn(ch.x, ch.z, ch.h, { state: 'sit', look, reg });
    p.bench = { s: { alive: true, sitters: 1 }, x: ch.x, z: ch.z, h: ch.h }; p.anim.benchW = 1;
    return p;
  },
  // the brain sends someone to a cart's line, a free chair at a café table, the line outside a club
  cartOpen(K) { const hr = Time.hour; return hr >= K.open[0] && hr < K.open[1] && !!K.vendor && !K.vendor.removed; },
  joinLine(K, p) { p.tag = 'life'; p.life = true; p.timer = 1e9; p.nav = null; this.peds.add(p); K.line.push(p); },
  seatAt(T, i, p) {
    const ch = T.chairs[i];
    if (!ch || T.peds[i] || (typeof Meals !== 'undefined' && Meals.playerAt(ch.x, ch.z))) return false;
    p.nav = null; p.tag = 'life'; p.life = true; p.timer = 1e9;
    p.x = ch.x; p.z = ch.z; p.h = ch.h; p.wantH = ch.h; p.state = 'sit';
    p.bench = { s: { alive: true, sitters: 1 }, x: ch.x, z: ch.z, h: ch.h };
    p.lifeT = rand(40, 120);
    this.peds.add(p); T.peds[i] = p;
    return true;
  },
  joinClub(s, p) {
    const C2 = this.clubs.get(s.id), hr = Time.hour;
    if (!C2 || !Shops.open(s) || !(hr > 21.5 || hr < 3.5) || C2.line.length >= 9) return false;
    p.tag = 'life'; p.life = true; p.timer = 1e9; p.nav = null; this.peds.add(p); C2.line.push(p);
    return true;
  },
  // let someone go: back to the sidewalk as an ordinary pedestrian
  release(p, why) {
    if (!p || p.removed) return;
    this.peds.delete(p);
    p.tag = null; p.life = false; p.chatWith = null; p.speakT = undefined; p.anim.talk = false; p.anim.gest = 0;
    if (p.mind) Brain.released(p, why);
    if (p.state === 'sit') { p.state = 'idle'; p.timer = 0.5; }
    else if (!p.dead && !p.rag && !LIFE_GONE.has(p.state) && p.state !== 'leavecar') p.attachToRing();
  },
  // someone with a post (the vendor, the bouncer): back to it if they were jostled off it, facing the right way
  hold(p, x, z, h) {
    p.standH = h;
    if (p.state === 'goto') return;
    if (d2(p.x, p.z, x, z) > 0.25) { p.state = 'goto'; p.target = { x, z, then: 'stand' }; } else { p.state = 'stand'; p.wantH = h; }
  },
  // a line, kept to the people still in it (anyone scared off or knocked down is let go)
  keep(list) { return list.filter(p => { if (p.removed) return false; if (!this.free(p) || !this.peds.has(p)) { this.release(p); return false; } return true; }); },
  drop(p) { if (p && !p.removed) { this.peds.delete(p); p.remove(); } },
  // (anyone running, cowering, hands up, filming, on the phone to the police or in a fight isn't in the line any more)
  free(p) { return p && !p.removed && !p.dead && !p.rag && !LIFE_GONE.has(p.state); },
  // a regular who wandered off (scared away, say) and has calmed down: back to their post
  rehire(p) { p.tag = 'life'; p.life = true; p.timer = 1e9; p.nav = null; p.partner = null; if (p.group) p.leaveChat(); if (p.mind) { p.mind.managed = true; p.mind.goal = null; } this.peds.add(p); return p; },
  hidden(x, z, near = 45) { const d = Math.hypot(x - camera.position.x, z - camera.position.z); return d > near || !Traffic.visible(x, z, 0.25); },
  // ---------- every frame ----------
  update(dt) {
    if (!Game || this.off) return;
    this.rhythmT -= dt;
    if (this.rhythmT <= 0) { this.rhythmT = 1.5; this.updateRhythm(); }
    this.shopT -= dt;
    if (this.shopT <= 0) { this.shopT = rand(0.6, 1.3) / Math.max(0.3, this.pedK) / clamp(Crowds.pedK(), 0.6, 2); this.shopTraffic(); }
    this.slowT -= dt;
    if (this.slowT <= 0) {
      this.slowT = 0.5;
      this.updateTerraces(); this.updateCarts(0.5); this.updateClubs(0.5); this.updatePorches(); this.spawnWalker(); this.updateMoorings();
      // anyone of ours who wandered too far from the player goes
      for (const p of this.peds) if (p.removed) this.peds.delete(p); else if (d2(p.x, p.z, Player.x, Player.z) > 160 * 160) this.drop(p);
      this.thin();
    }
    this.updateWalkers(dt);
    this.updateTalk(dt);
    this.carLife(dt);
  },
  updateRhythm() {
    const hr = Time.hour;
    let pk = this.curve(hr, this.PED_CURVE);
    if (hr > 20 || hr < 3) for (const s of Shops.near(Player.x, Player.z, 140, _lifeNear)) if ((s.kind === 'club' || s.kind === 'bar') && Shops.open(s)) { pk = Math.max(pk, 0.9); break; }
    // (rain keeps half of them indoors, a storm most)
    this.pedK = pk * (1 - 0.65 * Math.min(1, Weather.rain * 1.4)); this.carK = this.curve(hr, this.CAR_CURVE);
    // (V155: in a hurricane almost nobody's out)
    if (typeof Hurricane !== 'undefined' && Hurricane.k > 0.05) { this.pedK *= 1 - 0.92 * Math.min(1, Hurricane.k * 1.3); this.carK *= 1 - 0.75 * Math.min(1, Hurricane.k * 1.3); }
  },
  civCount() { let n = 0; for (const p of Peds.list) if (!p.dead && !p.cop && !p.tag) n++; return n; },
  // more people about than the hour calls for (the café crowd and the queues all went back to walking, or the
  // night has come on): a couple of the farthest walkers turn a corner out of sight and are gone
  thin() {
    const want = Peds.target() * (DIST[districtAt(Player.x, Player.z)] || DIST.O).peds + 6;
    let n = this.civCount() - Math.round(want * 1.25);
    if (n <= 0) return;
    n = Math.min(n, 2);
    const cx = camera.position.x, cz = camera.position.z, cand = [];
    for (const p of Peds.list) {
      if (p.tag || p.cop || p.dead || p.rag || p.partner || p.group || p.dogWalker || p.departing || p.state === 'flee' || p.state === 'fight' || p.state === 'sit' || p.state === 'leavecar') continue;
      const d = d2(p.x, p.z, cx, cz);
      if (d < 40 * 40 || Traffic.visible(p.x, p.z, 0.2)) continue;
      cand.push([d, p]);
    }
    cand.sort((a, b) => b[0] - a[0]);
    for (let k = 0; k < n && k < cand.length; k++) cand[k][1].remove();
  },
  // someone comes out of an open shop; someone walking by goes in
  shopTraffic() {
    const list = Shops.near(Player.x, Player.z, 110, _lifeNear).filter(s => Shops.open(s) && s !== Interiors.inside && s.kind !== 'office');
    if (!list.length) return;
    const s = pick(list);
    const wl = wealthAt(s.out.x, s.out.z);
    if (Math.random() < 0.5) {
      if (this.civCount() > Peds.want() * 1.1 || !this.room()) return;
      const carry = s.kind === 'cafe' ? 'cup' : ['store', 'clothes', 'jewelry', 'gallery'].includes(s.kind) ? (Math.random() < 0.7 ? 'bag' : null) : null;
      const look = { wealth: wl };
      if (carry) look.carry = carry;
      const p = Peds.spawnAt(s.inn.x, s.inn.z, { h: s.face + Math.PI, look });
      p.state = 'goto'; p.target = { x: s.out.x, z: s.out.z, then: 'walk' };
      this.stats.outShop++;
    } else {
      let best = null, bd = 16 * 16;
      for (const p of Peds.list) {
        if (p.state !== 'walk' || p.tag || p.cop || p.partner || p.jogger || p.group || p.dogWalker || p.dead || (p.mind && Brain.on)) continue;
        const d = d2(p.x, p.z, s.out.x, s.out.z);
        if (d < bd) { bd = d; best = p; }
      }
      if (best) { best.state = 'goto'; best.target = { x: s.out.x, z: s.out.z, next: { x: s.inn.x, z: s.inn.z, then: 'remove' } }; this.stats.inShop++; }
    }
  },
  // ---------- café tables ----------
  updateTerraces() {
    const hr = Time.hour, busy = (hr > 7.5 && hr < 10) || (hr > 12 && hr < 14) || (hr > 17 && hr < 21);
    for (const T of this.terraces) {
      const near = d2(T.x, T.z, Player.x, Player.z) < 95 * 95;
      const open = (Shops.open(T.s) && Time.night < 0.75 || (T.s.kind === 'bar' && Shops.open(T.s))) && Weather.rain < 0.15;
      for (let i = 0; i < 2; i++) {
        const p = T.peds[i];
        if (p && (p.removed || !this.free(p) || p.state !== 'sit')) { if (p && !p.removed && p.state !== 'sit') this.release(p); T.peds[i] = null; continue; }
        if (p) {
          p.lifeT -= 0.5;
          if (!near) { this.drop(p); T.peds[i] = null; }
          else if (p.lifeT <= 0 || !open) { this.release(p); T.peds[i] = null; }
          continue;
        }
        if (!near || !open || Math.random() > (busy ? 0.08 : 0.03)) continue;
        const ch = T.chairs[i];
        if (!this.hidden(ch.x, ch.z, 40) || !this.room()) continue;
        const q = this.sitAt(ch, { wealth: T.s.wealth, carry: Math.random() < 0.55 ? 'cup' : null, phone: Math.random() < 0.2 });
        q.lifeT = rand(50, 170);
        T.peds[i] = q;
      }
      // two at a table talk to each other
      const [a, b] = T.peds;
      if (a && b && !a.chatWith) { a.chatWith = b; b.chatWith = a; a.speakT = rand(2, 5); }
    }
  },
  updateTalk(dt) {
    for (const p of this.peds) {
      const o = p.chatWith;
      if (!o) continue;
      if (o.removed || !this.peds.has(o) || p.removed) { p.chatWith = null; p.anim.talk = false; continue; }
      if (p.speakT !== undefined) {
        p.speakT -= dt;
        if (p.speakT <= 0) { o.speakT = rand(2, 6); p.speakT = undefined; }
      }
      const talking = p.speakT !== undefined;
      p.anim.talk = talking; p.anim.gest = damp(p.anim.gest || 0, talking ? 0.8 : 0, 2.5, dt);
      if (!talking && Math.random() < dt * 0.25) p.anim.nod = 1;
    }
  },
  // ---------- food carts ----------
  updateCarts(dt) {
    const hr = Time.hour;
    for (const K of this.carts) {
      const near = d2(K.x, K.z, Player.x, Player.z) < 110 * 110;
      const open = hr >= K.open[0] && hr < K.open[1];
      // closing time with you there: the vendor and the line go their ways; out of range: they're simply gone
      if (!near || !open) { const out = near ? q => this.release(q) : q => this.drop(q); if (K.vendor) { out(K.vendor); K.vendor = null; } for (const p of K.line) out(p); K.line = []; continue; }
      if (K.vendor && !K.vendor.removed && !this.free(K.vendor) && K.vendor.state !== 'call') { this.release(K.vendor); K.vendor = null; }
      if (!K.vendor || K.vendor.removed) {
        const reg = 'cv:' + this.carts.indexOf(K), back = Brain.liveReg(reg);
        if (back) { if (this.free(back) && !(back.mind && back.mind.react) && back.state !== 'sit' && back.state !== 'chat') K.vendor = this.rehire(back); }
        else if (this.hidden(K.vendorAt.x, K.vendorAt.z) && this.room() && !Brain.reservedBy('cart', reg)) {
          const look = Brain.regLook(reg, { wealth: 0, carry: null, phone: false, hat: brainHash(reg) & 1 ? 'cap' : false });
          K.vendor = this.spawn(K.vendorAt.x, K.vendorAt.z, K.vendorAt.h, { state: 'stand', look, reg }); K.vendor.standH = K.vendorAt.h; K.vendor.anim.stance = null;
        }
      }
      else if (this.free(K.vendor)) { this.hold(K.vendor, K.vendorAt.x, K.vendorAt.z, K.vendorAt.h); if (K.line.length && Math.random() < 0.3) K.vendor.anim.gest = 0.6; }
      K.line = this.keep(K.line);
      // the line: the first at the counter, the rest behind along the sidewalk
      K.line.forEach((p, i) => {
        const x = K.front.x - K.along[0] * i * 0.8, z = K.front.z - K.along[1] * i * 0.8;
        if (d2(p.x, p.z, x, z) > 0.25 && p.state !== 'goto') { p.state = 'goto'; p.target = { x, z, then: 'stand' }; }
        p.standH = i === 0 ? K.front.h : Math.atan2(K.along[0], K.along[1]);
      });
      K.serveT -= dt;
      if (K.serveT <= 0 && K.line.length && K.line[0].state === 'stand') {
        K.serveT = rand(7, 16);
        const p = K.line.shift();
        this.release(p, 'served'); this.stats.served++;
      }
      // a new customer: someone walking past (or from round the corner) joins the end
      const want = (hr > 11.5 && hr < 14) || (hr > 17.5 && hr < 20) ? 3 : 2;
      if (K.line.length < want && Math.random() < 0.25) {
        let best = null, bd = 22 * 22;
        for (const p of Peds.list) { if (p.state !== 'walk' || p.tag || p.cop || p.partner || p.jogger || p.dogWalker || p.dead || (p.mind && Brain.on)) continue; const d = d2(p.x, p.z, K.x, K.z); if (d < bd) { bd = d; best = p; } }
        if (best) this.joinLine(K, best);
      }
    }
  },
  // ---------- clubs and bars at night ----------
  updateClubs() {
    const hr = Time.hour, late = hr > 21.5 || hr < 3.5, peak = hr > 23 || hr < 1.5;
    for (const s of Shops.near(Player.x, Player.z, 120, _lifeNear)) {
      if (s.kind !== 'club' && s.kind !== 'bar') continue;
      let C2 = this.clubs.get(s.id);
      if (!C2) { C2 = { s, bouncer: null, line: [], out: [], enterT: rand(8, 16) }; this.clubs.set(s.id, C2); }
    }
    for (const [id, C2] of this.clubs) {
      const s = C2.s, W = s.W, near = d2(s.out.x, s.out.z, Player.x, Player.z) < 125 * 125, open = Shops.open(s);
      const P = (u, o) => [W.ax + W.tx * u + W.nx * o, W.az + W.tz * u + W.nz * o];
      const toDoor = Math.atan2(W.tx, W.tz);
      if (!near || !open) { const out = near ? q => this.release(q) : q => this.drop(q); if (C2.bouncer) out(C2.bouncer); C2.bouncer = null; for (const p of C2.line.concat(C2.out)) out(p); C2.line = []; C2.out = []; if (!near) this.clubs.delete(id); continue; }
      if (s.kind === 'club' && late) {
        // the bouncer by the door
        if (C2.bouncer && !C2.bouncer.removed && !this.free(C2.bouncer) && C2.bouncer.state !== 'call') { this.release(C2.bouncer); C2.bouncer = null; }
        if (!C2.bouncer || C2.bouncer.removed) {
          const [x, z] = P(s.dU1 + 0.55, 0.55), reg = 'bo:' + s.id, back = Brain.liveReg(reg);
          if (back) { if (this.free(back) && !(back.mind && back.mind.react) && back.state !== 'sit' && back.state !== 'chat') { C2.bouncer = this.rehire(back); C2.bAt = [x, z]; } }
          else if (this.hidden(x, z) && this.room() && !Brain.reservedBy('club', reg)) {
            const look = Brain.regLook(reg, { shirt: '#141416', pants: '#141416', jacket: true, jacketCol: '#141416', build: 1.3, height: 1.05, carry: null, phone: false, glasses: false, fem: false, hat: false });
            C2.bouncer = this.spawn(x, z, s.face + Math.PI, { state: 'stand', look, reg }); C2.bouncer.standH = s.face + Math.PI; C2.bouncer.anim.stance = 'behind'; C2.bAt = [x, z];
          }
        }
        else if (this.free(C2.bouncer) && C2.bAt) this.hold(C2.bouncer, C2.bAt[0], C2.bAt[1], s.face + Math.PI);
        // the line along the front, toward the door
        C2.line = this.keep(C2.line);
        const want = peak ? 7 : 4;
        if (C2.line.length < want && Math.random() < 0.35) {
          const i = C2.line.length, [x, z] = P(s.dU0 - 0.5 - i * 0.72, 0.72);
          if (this.hidden(x, z, 30) && this.room()) { const p = this.spawn(x, z, toDoor, { look: { wealth: 2, age: rand(0, 0.35), carry: null } }); p.state = 'stand'; p.standH = toDoor; C2.line.push(p); }
        }
        C2.line.forEach((p, i) => {
          const [x, z] = P(s.dU0 - 0.5 - i * 0.72, 0.72);
          if (d2(p.x, p.z, x, z) > 0.25 && p.state !== 'goto') { p.state = 'goto'; p.target = { x, z, then: 'stand' }; }
          p.standH = toDoor; if (p.state === 'stand' && Math.random() < 0.02) p.anim.gest = 0.6;
        });
        C2.enterT -= 0.5;
        if (C2.enterT <= 0 && C2.line.length && C2.line[0].state === 'stand') {
          C2.enterT = rand(9, 20);
          const p = C2.line.shift(); this.peds.delete(p); p.tag = null; this.stats.admitted++;
          p.state = 'goto'; p.target = { x: s.out.x, z: s.out.z, next: { x: s.inn.x, z: s.inn.z, then: 'remove' } };
        }
      }
      // out front of a bar in the evening: one or two getting some air
      if (s.kind === 'bar' && (hr > 18 || hr < 2)) {
        C2.out = this.keep(C2.out);
        if (C2.out.length < 2 && Math.random() < 0.1) {
          const [x, z] = P(s.dU0 - 0.9 - C2.out.length * 0.8, 0.7);
          if (this.hidden(x, z, 30) && this.room()) { const p = this.spawn(x, z, s.face + Math.PI + rand(-0.6, 0.6), { look: { wealth: s.wealth, carry: Math.random() < 0.5 ? 'cup' : null } }); p.anim.stance = pick(['pockets', null]); p.lifeT = rand(40, 120); C2.out.push(p); }
        }
        for (const p of C2.out) { p.lifeT -= 0.5; if (p.lifeT <= 0) { p.tag = null; this.peds.delete(p); p.state = 'goto'; p.target = { x: s.out.x, z: s.out.z, next: { x: s.inn.x, z: s.inn.z, then: 'remove' } }; } }
      }
    }
  },
  // ---------- porches and coming home ----------
  updatePorches() {
    const hr = Time.hour, eve = hr > 15 && hr < 21.5, home = hr > 17 && hr < 22.5, morning = hr > 6.5 && hr < 9.5;
    for (const h of this.houses) {
      const front = h.front, dx = front > 0 ? h.x0 + h.doorU : h.x1 - h.doorU, dz = front > 0 ? h.z1 : h.z0;
      const d = d2(dx, dz, Player.x, Player.z), near = d < 90 * 90;
      let st = this.porches.get(h);
      if (!near) { if (st) { this.drop(st.p); this.porches.delete(h); } continue; }
      if (!st) { st = { p: null, t: 0, roll: Math.random() }; this.porches.set(h, st); }
      const sx = dx, sz = dz + front * 0.75, sh = front > 0 ? 0 : Math.PI;
      // someone sitting out on the step in the afternoon and evening (more often on the poorer streets)
      if (st.p && (st.p.removed || !this.free(st.p) || st.p.state !== 'sit')) { if (st.p && !st.p.removed && this.peds.has(st.p)) this.release(st.p); st.p = null; }
      const hi = this.houses.indexOf(h);
      if (eve && !st.p && st.roll < (h.wealth === 0 ? 0.3 : 0.14) && this.hidden(sx, sz, 35) && this.room() && !Brain.reservedBy('house', 'nb:' + hi) && !Brain.liveReg('nb:' + hi)) {
        const reg = 'nb:' + hi;
        st.p = this.sitAt({ x: sx, z: sz, h: sh }, Brain.regLook(reg, { wealth: h.wealth || 0, carry: brainHash(reg) % 5 < 2 ? 'cup' : null, phone: brainHash(reg) % 7 < 2 }), reg);
      }
      if (!eve && st.p) { const p = st.p; st.p = null; this.peds.delete(p); p.tag = null; p.bench = null; p.state = 'goto'; p.target = { x: dx, z: dz + front * 0.45, then: 'remove' }; }
      // coming home in the evening, heading out in the morning
      st.t -= 0.5;
      if (st.t <= 0) {
        st.t = rand(25, 80);
        if (home && Math.random() < 0.35) {
          let best = null, bd = 30 * 30;
          for (const p of Peds.list) { if (p.state !== 'walk' || p.tag || p.cop || p.partner || p.jogger || p.dogWalker || p.dead || (p.mind && Brain.on)) continue; const dd = d2(p.x, p.z, dx, dz); if (dd < bd) { bd = dd; best = p; } }
          if (best) { best.state = 'goto'; best.target = { x: dx, z: dz + front * 1.6, next: { x: dx, z: dz + front * 0.45, then: 'remove' } }; }
        } else if (morning && Math.random() < 0.35 && this.civCount() < Peds.want() * 1.1 && this.room()) {
          const reg = 'nb:' + this.houses.indexOf(h) + ':' + (1 + (Math.random() * 2 | 0));
          if (Brain.liveReg(reg)) continue;
          const p = Peds.spawnAt(dx, dz + front * 0.45, { h: sh, look: Brain.regLook(reg, { wealth: h.wealth || 0 }), reg });
          p.state = 'goto'; p.target = { x: dx, z: dz + front * 2.2, then: 'walk' };
        }
      }
    }
  },
  // ---------- dog walkers ----------
  spawnWalker() {
    const hr = Time.hour, prime = (hr > 6 && hr < 9.5) || (hr > 17 && hr < 21.5);
    this.walkers = this.walkers.filter(w => !w.gone);
    if (this.walkers.length >= (prime ? 4 : 2) || Time.night > 0.8 || Math.random() > (prime ? 0.12 : 0.04) || !this.room()) return;
    const a = Math.random() * TAU, r = rand(45, 110), x = Player.x + Math.cos(a) * r, z = Player.z + Math.sin(a) * r;
    const b = blockAt(x, z);
    if (!b || b.d === 'I' || b.d === 'K' || !this.hidden(x, z, 60)) return;
    const s = ringProject(b, x, z);
    ringPos(b, s, _rp);
    const p = Peds.spawnAt(_rp.x, _rp.z, { h: _rp.h, look: { wealth: wealthAt(_rp.x, _rp.z), carry: null, phone: Math.random() < 0.25 } });
    p.block = b; p.s = s; p.state = 'walk'; p.speed = rand(0.85, 1.05); p.dogWalker = true;
    const dog = new NpcDog(_rp.x + Math.sin(_rp.h) * 1.3, _rp.z + Math.cos(_rp.h) * 1.3, _rp.h);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    const leash = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: pick([0xc8302a, 0x1d2c4a, 0x1a1a1a, 0x2a8a4a]) })); leash.frustumCulled = false; scene.add(leash);
    this.walkers.push({ p, dog, leash, side: Math.random() < 0.5 ? 1 : -1 });
  },
  endWalker(w) {
    w.gone = true; w.dog.remove(); scene.remove(w.leash); w.leash.geometry.dispose(); w.leash.material.dispose();
    if (w.p && !w.p.removed) w.p.dogWalker = false;
  },
  updateWalkers(dt) {
    for (const w of this.walkers) {
      if (w.gone) continue;
      const p = w.p, far = d2(w.dog.x, w.dog.z, Player.x, Player.z) > 165 * 165;
      if (far || p.removed || p.dead) { this.endWalker(w); continue; }
      // scared off: the dog bolts and is gone
      if (p.state === 'flee' || p.rag) { w.dog.update(dt, w.dog.x + Math.sin(w.dog.h) * 5, w.dog.z + Math.cos(w.dog.h) * 5, 4); w.leash.visible = false; w.runT = (w.runT || 0) + dt; if (w.runT > 4) this.endWalker(w); continue; }
      if (p.state === 'walk') p.speed = Math.min(p.speed, 1.05);
      const fx = Math.sin(p.h), fz = Math.cos(p.h), rx = -Math.cos(p.h), rz = Math.sin(p.h);
      const moving = p.state === 'walk' || p.state === 'goto' || p.state === 'cross';
      const tx = p.x + fx * (moving ? 1.35 : 0.9) + rx * 0.45 * w.side, tz = p.z + fz * (moving ? 1.35 : 0.9) + rz * 0.45 * w.side;
      w.dog.update(dt, tx, tz, moving ? p.speed : 0);
      // the leash: hand to collar
      const J = p.rig.pts, hi = (w.side > 0 ? J_WRR : J_WRL) * 3, cl = w.dog.collar();
      const arr = w.leash.geometry.attributes.position.array;
      arr[0] = J[hi]; arr[1] = J[hi + 1]; arr[2] = J[hi + 2];
      arr[3] = cl[0]; arr[4] = cl[1]; arr[5] = cl[2];
      w.leash.geometry.attributes.position.needsUpdate = true;
      w.leash.visible = true;
    }
  },
  clear() {
    for (const p of [...this.peds]) this.drop(p);
    for (const w of this.walkers) if (!w.gone) this.endWalker(w);
    this.walkers = []; this.clubs.clear(); this.porches.clear();
    for (const T of this.terraces) T.peds = [null, null];
    for (const K of this.carts) { K.vendor = null; K.line = []; }
  },
};

// ---------- the buses ----------
// buses run the streets like the rest of the traffic, but pull up at the benches: the doors open, whoever was
// waiting gets on, a couple get off, and it signals out again
const Buses = {
  benches() { return this.list || (this.list = City.small.filter(s => s.kind === 'bench')); },
  // how fast to go so as to stop with the front door by the next bench on the right (Infinity: no stop ahead)
  stopSpeed(v, ai, dt) {
    if (ai.busWait > 0) {
      ai.busWait -= dt;
      if (!ai.boarded && ai.busWait < ai.busWait0 - 1.2) { ai.boarded = true; this.board(v, ai.busStop); }
      if (ai.busWait <= 0) { ai.leaveT = 2.5; ai.lastStop = ai.busStop; ai.busStop = null; }
      return 0;
    }
    if (ai.leaveT > 0) { ai.leaveT -= dt; v.indicate = -1; }
    if (ai.panic > 0) return Infinity;
    const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -Math.cos(v.h), rz = Math.sin(v.h), door = v.t.L / 2 - 1.0;
    let best = null, bA = 45;
    for (const s of this.benches()) {
      if (!s.alive || s === ai.lastStop) continue;
      const dx = s.x - v.x, dz = s.z - v.z, along = dx * fx + dz * fz;
      if (along < door - 2.5 || along > door + bA) continue;
      const lat = dx * rx + dz * rz;
      if (lat < 3.5 || lat > 10) continue;
      // the bench must face this street
      if (Math.cos(s.rot - Math.atan2(-rx, -rz)) < 0.7) continue;
      best = s; bA = along - door;
    }
    if (!best) return Infinity;
    const gap = bA;
    // close enough and slow enough: commit to the stop (from here it just brakes to a halt)
    if (gap < 1.2 && v.speed < 2.4) {
      ai.busStop = best; ai.busWait0 = ai.busWait = rand(7, 12); ai.boarded = false;
      Audio.door && Audio.door(true, v.x, v.z);
      return 0;
    }
    v.indicate = gap < 25 ? 1 : v.indicate;
    return Math.sqrt(2 * 1.3 * Math.max(0, gap - 0.4));
  },
  // the people on the bench walk to the door and get on; one or two step off and head off along the sidewalk
  board(v, s) {
    const [dx, dz] = v.local(-v.t.Wd / 2 - 0.6, v.t.L / 2 - 1.0);
    for (const p of Peds.list) {
      if (p.state !== 'sit' || !p.bench || p.bench.s !== s || p.tag) continue;
      p.standUp(); p.state = 'goto'; p.target = { x: dx, z: dz, then: 'remove' };
    }
    if (Time.night < 0.9 && Math.random() < 0.85 && CityLife.room()) {
      const n = randi(1, 2);
      for (let k = 0; k < n; k++) {
        const [ex, ez] = v.local(-v.t.Wd / 2 - 0.5, k ? 0.3 : v.t.L / 2 - 1.0);
        const p = Peds.spawnAt(ex, ez, { h: v.h - Math.PI / 2, look: { wealth: wealthAt(ex, ez) } });
        p.state = 'goto'; p.target = { x: ex + (s.x - ex) * 0.6 + rand(-1, 1), z: ez + (s.z - ez) * 0.6 + rand(-1, 1), then: 'walk' };
      }
    }
  },
};
