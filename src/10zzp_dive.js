// ============================================================
// V181: wreck diving. Three wrecks lie on the bottom out at sea: the Salt Sparrow, a fishing boat on the reef off
// Palm Key's south-west shore (you can swim out to her from the beach); the Marisol, a coaster broken in two off
// the south end of Pelican Key; and the Coral Queen, an old motor yacht in deep water east of Palm Key. Coral has
// grown over them, fish school round them, and each still has three things worth bringing up. A scuba kit (a tank,
// the jacket, fins: five minutes under) for the day from the snorkel hut on Palm Key or the harbormaster at
// Lighthouse Marina. With it on you can go over the side of a stopped boat out at sea (F), and climb back aboard
// from the water (F). Everything you bring up is bought on the spot; all nine and there's a bonus.
// ============================================================
const DIVE = {
  price: 150, airK: 10, find: 600, all: 5000, near: 260,
  sites: [
    { id: 'sparrow', name: 'the Salt Sparrow', kind: 'fisher', L: 9.5, B: 3.0, Dh: 2.2, list: 0.42, at: () => pkAt(0.75 * Math.PI, -112) },
    { id: 'marisol', name: 'the Marisol', kind: 'coaster', L: 24, B: 6.5, Dh: 4.2, list: -0.18, at: () => ({ x: 1680, z: 2590 }) },
    { id: 'queen', name: 'the Coral Queen', kind: 'yacht', L: 16, B: 4.4, Dh: 2.8, list: 0.28, at: () => ({ x: 820, z: 3270 }) },
  ],
  loot: [['a captain\'s pocket watch', 'a brass ship\'s bell', 'a strongbox of old coins'], ['a crate of rum, still sealed', 'the ship\'s sextant', 'a pouch of uncut stones'], ['a gold cigarette case', 'a case of vintage champagne', 'a jewelled necklace in its box']],
};
const Dive = {
  scuba: false, scubaDay: -1, site: null, built: new Map(), glintT: 0,
  S() { return Save.d.dive || (Save.d.dive = { found: [], earned: 0, kits: 0, bonus: false }); },
  init() {
    this.sites = DIVE.sites.map((s, i) => {
      const p = s.at(), bed = this.bed(p.x, p.z);
      return Object.assign({}, s, { i, x: p.x, z: p.z, y: bed });
    });
    // (each wreck's hull keeps a diver out: a box from the bottom to the deck)
    for (const W of this.sites) {
      const box = { x0: W.x - W.B / 2, x1: W.x + W.B / 2, z0: W.z - W.L / 2, z1: W.z + W.L / 2, y0: W.y - 1, h: W.y + W.Dh * 0.85, kind: 'solid', isBox: true, wreck: W.id };
      City.boxes.push(box); Grid.add(box, box.x0, box.z0, box.x1, box.z1);
      W.loot = [0, 1, 2].map(k => {
        const o = [[0.3, W.L * 0.28, W.Dh + 0.25], [W.B / 2 + 1.6, -W.L * 0.12, 0.35], [-0.2, -W.L * 0.36, W.Dh * 0.6]][k];
        return { k, name: DIVE.loot[W.i][k], x: W.x + o[0], z: W.z + o[1], y: W.y + o[2] };
      });
    }
  },
  // the bottom under a point (the sea floor, Palm Key's reef, Pelican Key's shelf)
  bed(x, z) { const g = typeof Boat !== 'undefined' ? Boat.floor(x, z) : groundHeight(x, z); return Math.max(-SEA_DEEP, Math.min(g, WATER_Y - 2.5)); },
  has(W, k) { return this.S().found.includes(W.id + ':' + k); },
  nearSite(x, z, m = 0) { for (const W of this.sites || []) if (d2(W.x, W.z, x, z) < (DIVE.near + m) ** 2) return W; return null; },
  update(dt) {
    if (!this.sites) return;
    const P = Player, v = P.vehicle, px = v ? v.x : P.x, pz = v ? v.z : P.z;
    // (the kit's for the day)
    if (this.scuba && (Save.d.day || 0) !== this.scubaDay) { this.scuba = false; HUD.toast('The scuba kit\'s gone back'); }
    this.site = null;
    for (const W of this.sites) {
      const near = d2(W.x, W.z, px, pz) < DIVE.near * DIVE.near;
      if (near && !this.built.has(W.id)) this.build(W);
      else if (!near && this.built.has(W.id)) this.unbuild(W);
      if (near) this.site = W;
    }
    const W = this.site; if (!W) return;
    const G = this.built.get(W.id);
    this.glintT += dt;
    // the fish, round and round the wreck; the glints on what's left to find
    if (G.fish) {
      const M = this.M || (this.M = new THREE.Matrix4()), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
      for (let f = 0; f < G.fishN; f++) {
        const a = this.glintT * (0.25 + (f % 3) * 0.05) + f * 0.6, r = W.L * 0.4 + (f % 5) * 0.7;
        V.set(W.x + Math.cos(a) * r * 0.6, W.y + W.Dh + 0.8 + Math.sin(f * 1.7 + this.glintT) * 0.6, W.z + Math.sin(a) * r);
        E.set(0, Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI, 0); Q.setFromEuler(E); M.compose(V, Q, S1); G.fish.setMatrixAt(f, M);
      }
      G.fish.instanceMatrix.needsUpdate = true;
    }
    for (const L of W.loot) {
      const g = G.glints[L.k]; if (!g) continue;
      g.visible = !this.has(W, L.k); if (!g.visible) continue;
      g.material.opacity = 0.35 + 0.35 * Math.sin(this.glintT * 3 + L.k);
      // (close enough under water: it's yours)
      if (P.state === 'swim' && P.sw && P.sw.under && Math.hypot(P.x - L.x, P.y + 1 - L.y, P.z - L.z) < 2.0) this.take(W, L);
    }
    // the water's ceiling over here, while you're down
    if (Underwater.ceiling && !nearPalmKey(px, pz, 100)) Underwater.ceiling.position.set(W.x, Underwater.ceiling.position.y, W.z);
  },
  take(W, L) {
    const S = this.S(); S.found.push(W.id + ':' + L.k);
    const G = this.built.get(W.id); if (G && G.chests[L.k]) G.chests[L.k].visible = false;
    Game.addCash(DIVE.find); S.earned += DIVE.find; Audio.cash && Audio.cash();
    const n = W.loot.filter(q => this.has(W, q.k)).length;
    HUD.big('Found it', `${L.name[0].toUpperCase() + L.name.slice(1)}, off ${W.name} (${n}/3) · bought on the spot: +${fmtMoney(DIVE.find)}`, 'good');
    if (S.found.length >= 9 && !S.bonus) {
      S.bonus = true; Game.addCash(DIVE.all); S.earned += DIVE.all;
      setTimeout(() => HUD.big('Wreck diver', `All nine finds from all three wrecks: a collector pays ${fmtMoney(DIVE.all)} on top`, 'good'), 3500);
      if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: 'Dived all three wrecks off the Keys and brought up everything worth bringing up 🤿⚓', likes: 410 });
    }
    Save.write && Save.write();
  },
  // ---------- the kit ----------
  // (as an item in a shop's list: paid for by the shop)
  item(where) { return { id: 'scuba', name: 'A scuba kit for the day', desc: this.scuba ? 'You\'ve got one for today' : 'A tank, the jacket and fins: about five minutes under, faster with the fins. Back at the end of the day', price: DIVE.price, ok: !this.scuba, custom: () => this.give(where) }; },
  give(where) {
    this.scuba = true; this.scubaDay = Save.d.day || 0; this.S().kits++;
    HUD.toast(`Scuba kit for the day (${where}): five minutes under, faster with the fins. Dive with Ctrl`, 'money');
    HUD.hint('scuba', 'Scuba: with the kit on you can stay under about five minutes. Off a stopped boat out at sea, F goes over the side; in the water, F by the boat climbs back aboard. The wrecks are on the map.');
    return true;
  },
  // over the side of a stopped boat, out at sea
  overSide(v) {
    if (!this.scuba || !v || !v.t.boat || v.speed > 2) return false;
    const ws = Boat.water(v.x, v.z); if (ws < -50) return false;
    const [x, z] = v.local(v.t.Wd / 2 + 1.2, 0);
    Game.releaseCar(v, 0); Player.vehicle = null;
    Player.place(x, z, v.h); Player.y = ws - 1.2; Player.vy = 0;
    Swim.enter(Player, ws, 3);
    Input.setTouchLabels(false, true);
    return true;
  },
  // ---------- the wrecks themselves ----------
  build(W) {
    const G = { group: new THREE.Group(), glints: [], chests: [], fish: null, fishN: 24 };
    const B = new PBRBuilder(), R = mulberry32(911 + W.i * 37), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), V = new THREE.Vector3();
    const put = (geo, x, y, z, rx, ry, rz, sx, sy, sz, col, rm) => { Q.setFromEuler(new THREE.Euler(rx, ry, rz)); M4.compose(V.set(x, y, z), Q, S3.set(sx, sy, sz)); B.geo(geo, M4, col, rm); };
    // the sand round it, rocks, coral heads
    const sand = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
    put(sand, W.x, W.y + 0.02, W.z, 0, 0, 0, 80, 1, 80, _c('#9c9a7c'), RM.fabric);
    const rock = new THREE.IcosahedronGeometry(1, 1), brain = new THREE.IcosahedronGeometry(1, 2), branch = new THREE.ConeGeometry(0.12, 1, 5), fan = new THREE.CircleGeometry(0.6, 10, 0, Math.PI);
    const cols = ['#e86a8a', '#f29a3a', '#9a5ac8', '#e8d24a', '#3ab8a8'];
    for (let k = 0; k < 70; k++) {
      const a = R() * TAU, r = W.B + 2 + R() * 30, x = W.x + Math.cos(a) * r, z = W.z + Math.sin(a) * r * 1.3, s = 0.3 + R() * 0.9, c = R();
      if (c < 0.3) put(rock, x, W.y + s * 0.2, z, R(), R() * TAU, 0, s * 1.3, s * 0.7, s, _c(['#6a6a62', '#5a5850', '#7a766a'][k % 3]), RM.fabric);
      else if (c < 0.55) put(brain, x, W.y + s * 0.25, z, 0, R() * TAU, 0, s, s * 0.6, s, _c(cols[k % 5]), RM.fabric);
      else if (c < 0.85) { for (let b = 0; b < 6; b++) { const t = 0.25 + (b % 3) * 0.12, aa = b * 1.1; put(branch, x, W.y + s * 0.5, z, Math.cos(aa) * t, 0, Math.sin(aa) * t, s, s * (0.6 + (b % 2) * 0.4), s, _c(cols[(k + 2) % 5]), RM.fabric); } }
      else put(fan, x, W.y, z, 0, R() * TAU, 0, s * 1.3, s * 1.3, 1, _c(cols[(k + 1) % 5]), RM.fabric);
    }
    // the hull: lying over on its side in the sand, its paint gone to rust and weed
    const rust = _c(W.kind === 'yacht' ? '#a8a49a' : '#6a4a32'), weed = _c('#4a6a42'), dark = _c('#1a1c1a'), deck = _c('#5a5044');
    const hull = new THREE.Group();
    const HB = new PBRBuilder(), hp = (geo, x, y, z, rx, ry, rz, sx, sy, sz, col, rm) => { Q.setFromEuler(new THREE.Euler(rx, ry, rz)); M4.compose(V.set(x, y, z), Q, S3.set(sx, sy, sz)); HB.geo(geo, M4, col, rm); };
    const box = new THREE.BoxGeometry(1, 1, 1), L = W.L, Bm = W.B, Dh = W.Dh;
    hp(box, 0, Dh * 0.5, -L * 0.08, 0, 0, 0, Bm, Dh, L * 0.84, rust, RM.metal);
    hp(new THREE.CylinderGeometry(0.02, 1, 1, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), 0, Dh * 0.55, L * 0.42, 0, 0, 0, Bm * 0.72, Dh * 0.78, L * 0.18, rust, RM.metal);
    hp(box, 0, Dh + 0.02, -L * 0.08, 0, 0, 0, Bm * 0.94, 0.06, L * 0.8, deck, RM.wood);
    hp(box, 0, Dh * 0.28, -L * 0.08, 0, 0, 0, Bm * 1.01, Dh * 0.3, L * 0.85, weed, RM.fabric);
    // the wheelhouse (or the yacht's saloon), a mast lying across the deck, dark holes in the hull
    const cab = W.kind === 'coaster' ? -L * 0.32 : W.kind === 'yacht' ? -L * 0.05 : L * 0.05;
    hp(box, 0, Dh + (W.kind === 'yacht' ? 0.9 : 1.1), cab, 0, 0, 0, Bm * (W.kind === 'yacht' ? 0.8 : 0.55), W.kind === 'yacht' ? 1.8 : 2.2, L * (W.kind === 'yacht' ? 0.42 : 0.18), W.kind === 'yacht' ? _c('#c8c4b8') : rust, RM.metal);
    hp(box, 0, Dh + 1.3, cab + L * (W.kind === 'yacht' ? 0.21 : 0.09) + 0.01, 0, 0, 0, Bm * 0.5, 0.7, 0.04, dark, RM.glass);
    if (W.kind !== 'yacht') hp(new THREE.CylinderGeometry(0.1, 0.12, L * 0.55, 6), Bm * 0.9, Dh + 0.6, L * 0.05, Math.PI / 2 - 0.08, 0, 0.5, 1, 1, 1, rust, RM.metal);
    for (let k = 0; k < 4; k++) hp(box, Bm / 2 + 0.01, Dh * (0.3 + R() * 0.4), -L * 0.4 + R() * L * 0.7, 0, 0, 0, 0.02, 0.6 + R() * 0.7, 0.8 + R() * 1.2, dark, RM.fabric);
    // (the coaster: broken in two, the stern half a few metres off at an angle)
    if (W.kind === 'coaster') { hp(box, 0, Dh * 0.5, -L * 0.62, 0, 0.0, 0, Bm, Dh * 0.96, L * 0.2, rust, RM.metal); }
    const hm = new THREE.Mesh(HB.build(), pbrMaterial({ key: 'wreck' })); hull.add(hm);
    hull.position.set(W.x, W.y - 0.5, W.z); hull.rotation.set(0.05, 0, W.list, 'YXZ');
    G.group.add(hull);
    // what's still down there: a chest, a case, a box; a glint over each
    for (const Lt of W.loot) {
      const cb = new PBRBuilder();
      cb.box(-0.32, 0.32, 0, 0.32, -0.22, 0.22, _c(['#5a3a1a', '#6a6a62', '#3a2a1a'][Lt.k]), RM.wood);
      cb.box(-0.34, 0.34, 0.32, 0.42, -0.24, 0.24, _c(['#4a2e14', '#5a5a52', '#2e2216'][Lt.k]), RM.wood);
      cb.box(-0.05, 0.05, 0.18, 0.34, 0.22, 0.25, _c('#d8b040'), RM.metal);
      const cm = new THREE.Mesh(cb.build(), pbrMaterial({ key: 'divechest' })); cm.position.set(Lt.x, Lt.y - 0.2, Lt.z); cm.rotation.y = R() * TAU; cm.visible = !this.has(W, Lt.k);
      G.group.add(cm); G.chests[Lt.k] = cm;
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
      gl.position.set(Lt.x, Lt.y + 0.3, Lt.z); G.group.add(gl); G.glints[Lt.k] = gl;
    }
    const sm = new THREE.Mesh(B.build(), pbrMaterial({ key: 'reef' })); G.group.add(sm);
    // a school of fish round the wreck
    const fg = new THREE.SphereGeometry(0.12, 8, 6).scale(0.55, 1.1, 1.9);
    G.fish = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial({ color: W.i === 1 ? 0xc8c8d0 : W.i === 2 ? 0x2a7ae8 : 0xf2d21a, emissive: 0x1a2a2a }), G.fishN);
    G.fish.frustumCulled = false; G.group.add(G.fish);
    scene.add(G.group);
    this.built.set(W.id, G);
  },
  unbuild(W) {
    const G = this.built.get(W.id); if (!G) return;
    scene.remove(G.group);
    G.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    this.built.delete(W.id);
  },
  blips() {
    if (!this.sites) return [];
    return this.sites.map(W => { const n = W.loot.filter(q => this.has(W, q.k)).length; return { x: W.x, z: W.z, glyph: '⚓', color: '#3ab8d8', small: true, name: `Wreck: ${W.name}`, desc: `${Math.round(WATER_Y - W.y)} m down · ${n}/3 found · scuba from the Palm Key snorkel hut or the Lighthouse Marina harbormaster (${fmtMoney(DIVE.price)} for the day)` }; });
  },
};
