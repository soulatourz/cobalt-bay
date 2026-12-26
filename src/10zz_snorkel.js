// ============================================================
// V87: snorkelling in Palm Key's lagoon. Under the turquoise off the north and west beaches the sand is dotted
// with coral heads (pink, orange, purple, yellow brain and branching corals, fans), and the fish are everywhere:
// schools of yellow tangs, blue chromis, striped sergeants and silver jacks wheeling round the coral and
// scattering when you come close, a sea turtle cruising the lagoon in a slow loop, a ray gliding over the sand.
// The water's clear here, a light blue-green, and you can see thirty metres.
// The snorkel hut on the north beach, west of the jetty, lends you a mask and fins ($20): with them on you can stay
// down three times as long and swim faster under water. They go back to the hut when you leave the island.
// ============================================================
const SNORKEL = { price: 20, schools: 7, fish: 18 };
const Snorkel = {
  built: false, gear: false,
  init() {
    if (typeof PK === 'undefined') return;
    // the coral heads: on the lagoon's floor off the north and west beaches
    const R = mulberry32(4471), heads = [];
    for (let i = 0; i < 260 && heads.length < 150; i++) {
      const th = -Math.PI / 2 + (R() - 0.5) * 2.6 - (R() < 0.4 ? 1.2 : 0), d = -(8 + R() * 70), p = pkAt(th, d);
      const y = palmKeyHeight(p.x, p.z);
      if (y === undefined || y > WATER_Y - 1.4 || pkDeckAt(p.x, p.z) !== undefined) continue;
      if (heads.some(h => Math.hypot(h.x - p.x, h.z - p.z) < 2.2)) continue;
      heads.push({ x: p.x, z: p.z, y, s: 0.35 + R() * 0.8, k: Math.floor(R() * 5), r: R() * TAU });
    }
    this.heads = heads;
    const cols = ['#e86a8a', '#f29a3a', '#9a5ac8', '#e8d24a', '#3ab8a8'];
    const B = new PBRBuilder(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3();
    const brain = new THREE.IcosahedronGeometry(1, 2), branch = new THREE.ConeGeometry(0.12, 1, 5), fan = new THREE.CircleGeometry(0.6, 10, 0, Math.PI);
    for (const h of heads) {
      const c = _c(cols[h.k]);
      if (h.k < 2) { Q.setFromEuler(new THREE.Euler(0, h.r, 0)); S.set(h.s, h.s * 0.6, h.s); V.set(h.x, h.y + h.s * 0.25, h.z); M4.compose(V, Q, S); B.geo(brain, M4, c, RM.fabric); }
      else if (h.k < 4) { for (let b = 0; b < 7; b++) { const a = h.r + b * 0.9, tilt = 0.25 + (b % 3) * 0.12; Q.setFromEuler(new THREE.Euler(Math.cos(a) * tilt, 0, Math.sin(a) * tilt)); S.set(h.s, h.s * (0.6 + (b % 2) * 0.4), h.s); V.set(h.x + Math.cos(a) * 0.25 * h.s, h.y + h.s * 0.45, h.z + Math.sin(a) * 0.25 * h.s); M4.compose(V, Q, S); B.geo(branch, M4, c, RM.fabric); } }
      else { Q.setFromEuler(new THREE.Euler(0, h.r, 0)); S.set(h.s * 1.3, h.s * 1.3, 1); V.set(h.x, h.y, h.z); M4.compose(V, Q, S); B.geo(fan, M4, c, RM.fabric); }
    }
    this.coral = new THREE.Mesh(B.build(), pbrMaterial({ key: 'coral' })); this.coral.visible = false; scene.add(this.coral);
    // the fish: one instanced mesh, a little body and a tail, coloured by school
    const fg = new THREE.SphereGeometry(0.1, 8, 6).scale(0.55, 1.1, 1.9);
    const tail = new THREE.ConeGeometry(0.11, 0.16, 4).scale(0.3, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.26);
    const merged = this.merge([fg, tail]);
    this.fish = new THREE.InstancedMesh(merged, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x2a3a3a }), SNORKEL.schools * SNORKEL.fish);
    this.fish.frustumCulled = false; this.fish.visible = false; scene.add(this.fish);
    const FC = ['#f2d21a', '#2a7ae8', '#e8e8e0', '#f29a3a', '#9ad8f2', '#e84a8a', '#c8c8d0'];
    this.schools = [];
    const C = new THREE.Color();
    for (let s = 0; s < SNORKEL.schools; s++) {
      const h = heads[Math.floor(R() * heads.length)] || { x: PK.x, z: PK.z - 200, y: -3 };
      const sc = { cx: h.x, cz: h.z, cy: h.y + 1.2, r: 2 + R() * 3, w: (R() < 0.5 ? 1 : -1) * (0.3 + R() * 0.3), a: R() * TAU, fish: [], fx: 0, fz: 0, home: { x: h.x, z: h.z } };
      for (let f = 0; f < SNORKEL.fish; f++) { sc.fish.push({ o: R() * TAU, dr: (R() - 0.5) * 1.2, dy: (R() - 0.5) * 0.8, ph: R() * TAU }); C.set(FC[s % FC.length]); if (s % FC.length === 2 && f % 2) C.set('#2a2c30'); this.fish.setColorAt(s * SNORKEL.fish + f, C); }
      this.schools.push(sc);
    }
    // the turtle and the ray
    const T = new PBRBuilder(), shell = _c('#6a5a3a'), skin = _c('#8a8a6a');
    T.geo(new THREE.SphereGeometry(0.5, 12, 8).scale(1, 0.35, 1.2), new THREE.Matrix4(), shell, RM.fabric);
    T.geo(new THREE.SphereGeometry(0.16, 8, 6), new THREE.Matrix4().makeTranslation(0, 0, 0.68), skin, RM.fabric);
    for (const s of [-1, 1]) { T.geo(new THREE.BoxGeometry(0.55, 0.05, 0.22), new THREE.Matrix4().makeRotationY(s * 0.4).setPosition(s * 0.55, 0, 0.3), skin, RM.fabric); T.geo(new THREE.BoxGeometry(0.25, 0.05, 0.16), new THREE.Matrix4().setPosition(s * 0.35, 0, -0.5), skin, RM.fabric); }
    this.turtle = new THREE.Mesh(T.build(), pbrMaterial({ key: 'turtle' })); this.turtle.visible = false; scene.add(this.turtle);
    const Ry = new PBRBuilder();
    Ry.geo(new THREE.CircleGeometry(0.9, 4).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).scale(1.3, 1, 0.9), new THREE.Matrix4(), _c('#5a5650'), RM.fabric);
    Ry.geo(new THREE.CylinderGeometry(0.02, 0.04, 1.4, 4).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, 0, -1.2), _c('#3a3630'), RM.fabric);
    this.ray = new THREE.Mesh(Ry.build(), pbrMaterial({ key: 'ray' })); this.ray.material.side = THREE.DoubleSide; this.ray.visible = false; scene.add(this.ray);
    // the snorkel hut on the north beach, west of the jetty
    const hp = pkAt(-Math.PI / 2 - 0.1, 20), hy = palmKeyHeight(hp.x, hp.z), H = new PBRBuilder();
    H.box(hp.x - 1.4, hp.x + 1.4, hy, hy + 2.4, hp.z - 1, hp.z + 1, _c('#c8a87a'), RM.wood);
    H.box(hp.x - 1.8, hp.x + 1.8, hy + 2.4, hy + 2.6, hp.z - 1.4, hp.z + 1.6, _c('#1aa8a0'), RM.paint);
    H.box(hp.x - 1.0, hp.x + 1.0, hy + 1.0, hy + 1.06, hp.z - 1.4, hp.z - 1, _c('#8a6a4a'), RM.wood);
    for (let k = 0; k < 3; k++) H.box(hp.x - 1.2 + k * 0.8, hp.x - 0.9 + k * 0.8, hy + 1.3, hy + 2.0, hp.z + 1.0, hp.z + 1.05, _c(['#f2c12e', '#2a7ae8', '#e8323a'][k]), RM.plastic);
    const hm = new THREE.Mesh(H.build(), pbrMaterial({ key: 'snorkelhut' })); hm.castShadow = true; scene.add(hm);
    City.boxes.push({ x0: hp.x - 1.4, x1: hp.x + 1.4, z0: hp.z - 1, z1: hp.z + 1, h: hy + 2.4, kind: 'solid', isBox: true }); Grid.add(City.boxes[City.boxes.length - 1], hp.x - 1.4, hp.z - 1, hp.x + 1.4, hp.z + 1);
    this.hutAsk = { x: hp.x, z: hp.z - 2.2 };
    this.tt = 0;
  },
  merge(geos) {
    const pos = [], nrm = [];
    for (const g of geos) { const G = g.index ? g.toNonIndexed() : g; pos.push(...G.attributes.position.array); nrm.push(...G.attributes.normal.array); }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    return m;
  },
  update(dt) {
    if (!this.fish) return;
    const P = Player, near = nearPalmKey(P.x, P.z, 100);
    if (near !== this.built) { this.built = near; this.coral.visible = this.fish.visible = this.turtle.visible = this.ray.visible = near; }
    // (off the island: the gear goes back to the hut)
    if (!near && this.gear) this.gear = false;
    // the water under the surface round the island: the lagoon's ceiling over here, and clear
    if (Underwater.ceiling) { const U = Underwater.ceiling.position; if (near) { if (!this.ceilSaved) this.ceilSaved = U.clone(); U.set(PK.x, U.y, PK.z); } else if (this.ceilSaved) { U.copy(this.ceilSaved); this.ceilSaved = null; } }
    if (!near) return;
    this.tt += dt;
    const M4 = this.M4 || (this.M4 = new THREE.Matrix4()), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3();
    const sw = P.sw && P.sw.under;
    for (let s = 0; s < this.schools.length; s++) {
      const sc = this.schools[s];
      // (scatter from you, drift back home)
      const dx = sc.cx - P.x, dz = sc.cz - P.z, d = Math.hypot(dx, dz);
      if (sw && d < 4 && Math.abs(sc.cy - P.y) < 3) { sc.cx += dx / d * dt * 3; sc.cz += dz / d * dt * 3; }
      else { sc.cx += (sc.home.x - sc.cx) * dt * 0.15; sc.cz += (sc.home.z - sc.cz) * dt * 0.15; }
      sc.a += sc.w * dt;
      for (let f = 0; f < sc.fish.length; f++) {
        const F = sc.fish[f], a = sc.a + F.o, r = sc.r + F.dr + Math.sin(this.tt * 0.7 + F.ph) * 0.3;
        V.set(sc.cx + Math.cos(a) * r, sc.cy + F.dy + Math.sin(this.tt * 1.3 + F.ph) * 0.15, sc.cz + Math.sin(a) * r);
        E.set(0, Math.atan2(-Math.sin(a) * sc.w, Math.cos(a) * sc.w) + Math.sin(this.tt * 9 + F.ph) * 0.15, 0);
        Q.setFromEuler(E); M4.compose(V, Q, S); this.fish.setMatrixAt(s * SNORKEL.fish + f, M4);
      }
    }
    this.fish.instanceMatrix.needsUpdate = true;
    // the turtle: a slow loop round the lagoon off the north beach, flippers beating
    { const a = this.tt * 0.03, p = pkAt(-Math.PI / 2 + Math.sin(a) * 0.5, -30 - 10 * Math.sin(a * 2)), y = (palmKeyHeight(p.x, p.z) || -4) + 1.6; this.turtle.position.set(p.x, Math.min(y, WATER_Y - 0.8), p.z); const q = pkAt(-Math.PI / 2 + Math.sin(a + 0.01) * 0.5, -30 - 10 * Math.sin((a + 0.01) * 2)); this.turtle.rotation.set(Math.sin(this.tt * 2) * 0.08, Math.atan2(q.x - p.x, q.z - p.z), Math.sin(this.tt * 1.3) * 0.1); }
    { const a = this.tt * 0.05 + 2, p = pkAt(Math.PI - 0.2 + Math.sin(a) * 0.4, -18 - 6 * Math.cos(a)), y = (palmKeyHeight(p.x, p.z) || -3) + 0.3; this.ray.position.set(p.x, y, p.z); this.ray.rotation.y = a * 1.3; this.ray.rotation.z = Math.sin(this.tt * 2.5) * 0.12; }
  },
  // ---------- the hut ----------
  atHut() { return this.hutAsk && this.built && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - this.hutAsk.x, Player.z - this.hutAsk.z) < 2; },
  prompt(key) { if (!this.atHut()) return null; return this.gear ? `${key('E')} Hand the mask and fins back` : `${key('E')} The snorkel hut: a mask and fins ($${SNORKEL.price}), or scuba for the wrecks ($${DIVE.price})`; },
  interact() {
    if (!this.atHut()) return false;
    if (this.gear) { this.gear = false; HUD.toast('Mask and fins back on the rack'); return true; }
    // (V181: or a scuba kit, for the wrecks)
    HUD.openShop('custom', { title: 'The snorkel hut', sub: 'Mask and fins for the lagoon, or a tank for the wrecks out past the reef.', items: () => [
      { id: 'snork', name: 'A mask and fins', desc: 'Three times as long under, and faster: for the coral off the beach', price: SNORKEL.price, custom: () => this.lend() },
      Dive.item('the snorkel hut'),
    ] });
    return true;
  },
  lend() {
    this.gear = true;
    const S = Save.d.palmkey = Save.d.palmkey || { trips: 0, nights: 0 }; S.snorkel = (S.snorkel || 0) + 1; Save.write();
    HUD.toast('Mask on, fins on. Wade in off the beach and dive (Ctrl): the coral\'s just out there');
    return true;
  },
};
