// ============================================================
// V165: Pelican Key, a little island halfway out along the Palm Key Causeway. The bridge comes down onto it and the
// road runs across at ground level for 170 m before it climbs back up over the water, the way the old roads through
// the Keys do. On the island beside the road: The Salty Pelican, an open-sided tiki bar and grill (a fish sandwich
// and a cold one), a bait & tackle kiosk, a gravel lot, palms, a strip of sand all round, and pelicans on the old
// pilings off the west beach. And you can fish off the causeway's rail now too (10zz_fishing.js).
// ============================================================
const PELICAN = {
  x: 1606, z: 2360, rx: 82, rz: 128, y: 1.6,
  road: { z0: 2276, z1: 2444 },             // where the causeway's at ground level, across the island
  bar: { x: 1640, z: 2346, r: 6.5 },        // The Salty Pelican: its middle, the roof's radius
  bait: { x: 1628.5, z: 2392 },
  lot: { x0: 1608, x1: 1650, z0: 2310, z1: 2410 },
  pilings: [], palms: [], pelicans: [],
  price: 14,
};
const nearPelican = (x, z, m = 0) => Math.abs(x - PELICAN.x) < PELICAN.rx * 1.4 + m && Math.abs(z - PELICAN.z) < PELICAN.rz * 1.4 + m;
// how far out from the middle, in the island's own ellipse (1: the water's edge), the edge a little uneven
function pelicanE(x, z) {
  const dx = (x - PELICAN.x) / PELICAN.rx, dz = (z - PELICAN.z) / PELICAN.rz, th = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) / (1 + 0.07 * Math.sin(3 * th + 0.4) + 0.04 * Math.sin(7 * th + 1.9));
}
// the ground: level across the middle (the road and the lot), a beach down to the water, the sea floor beyond
function pelicanHeight(x, z) {
  if (!nearPelican(x, z)) return undefined;
  const e = pelicanE(x, z), P0 = PELICAN;
  if (e > 1.4) return undefined;
  if (e <= 0.78) return P0.y;
  if (e <= 1) return lerp(WATER_Y - 0.15, P0.y, smooth01((1 - e) / 0.22));
  return lerp(WATER_Y - 0.15, -SEA_DEEP, smooth01((e - 1) / 0.4));
}
// ---------- the layout ----------
{
  const R = mulberry32(2626), P0 = PELICAN;
  // palms round the edge of the level ground and in clumps, clear of the road, the lot and the bar
  for (let k = 0; k < 160 && P0.palms.length < 46; k++) {
    const th = R() * TAU, e = 0.5 + R() * 0.38, x = P0.x + Math.cos(th) * P0.rx * e, z = P0.z + Math.sin(th) * P0.rz * e;
    if (Math.abs(x - 1600) < 11) continue;
    if (x > P0.lot.x0 - 3 && x < P0.lot.x1 + 3 && z > P0.lot.z0 - 3 && z < P0.lot.z1 + 3) continue;
    if (P0.palms.some(p => Math.hypot(p.x - x, p.z - z) < 6)) continue;
    P0.palms.push({ x, z });
  }
  // old pilings off the west beach, a pelican on some of them
  for (let k = 0; k < 9; k++) {
    const z = P0.z - 70 + k * 17 + (R() - 0.5) * 5, th = Math.atan2((z - P0.z) / P0.rz, -1), x = P0.x - P0.rx * 1.08 * Math.cos(Math.asin(clamp((z - P0.z) / P0.rz, -0.95, 0.95))) - 6 - R() * 4;
    void th;
    P0.pilings.push({ x, z, h: 1.2 + R() * 0.9 });
    if (R() < 0.7) P0.pelicans.push({ x, z, y: WATER_Y + 1.2 + P0.pilings[P0.pilings.length - 1].h, h: R() * TAU });
  }
}

const Pelican = {
  peds: [], built: false, birds: [],
  // (with the city's lists, at boot: the palms, the bar's posts and counter, the pilings)
  layout() {
    const P0 = PELICAN;
    // (the bait kiosk joins the others: 10zz_fishing.js builds them when it starts, later)
    FISHING.stands.push({ key: 'pier', x: P0.bait.x, z: P0.bait.z, name: 'Bait & Tackle' });
    for (const t of P0.palms) { City.trees.push({ x: t.x, z: t.z, s: 0.85 + Math.random() * 0.45, kind: 1, rot: Math.random() * TAU }); City.circles.push({ x: t.x, z: t.z, r: 0.35, h: 60, kind: 'tree', ref: null }); }
    const B = P0.bar;
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; City.circles.push({ x: B.x + Math.cos(a) * (B.r - 0.6), z: B.z + Math.sin(a) * (B.r - 0.6), r: 0.2, h: 60, kind: 'solid', ref: null }); }
    City.boxes.push({ x0: B.x - 2.6, x1: B.x + 2.6, z0: B.z - 0.5, z1: B.z + 0.5, h: P0.y + 1.1, kind: 'solid' });
    for (const p of P0.pilings) City.circles.push({ x: p.x, z: p.z, r: 0.25, h: WATER_Y + 1.2 + p.h, kind: 'solid', ref: null });
  },
  init() {
    const P0 = PELICAN, y = P0.y, B = new PBRBuilder(), UP = [0, 1, 0];
    // the road across (the causeway's at ground level here) and the lot beside it
    const asphalt = _c('#4e5154'), gravel = _c('#a39a86'), white = _c('#e8e8e2'), yellow = _c('#e6b93a'), hw = CW.w / 2;
    const quad = (x0, x1, z0, z1, yy, col, rm) => B.quadOut([x0, yy, z0], [x0, yy, z1], [x1, yy, z1], [x1, yy, z0], col, rm, UP);
    quad(CW.x - hw, CW.x + hw, P0.road.z0, P0.road.z1, y + 0.02, asphalt, [0.9, 0]);
    for (const sd of [-1, 1]) { quad(CW.x + sd * 0.08 - 0.06, CW.x + sd * 0.08 + 0.06, P0.road.z0, P0.road.z1, y + 0.035, yellow, [0.6, 0]); quad(CW.x + sd * (CW.edge + 0.075) - 0.075, CW.x + sd * (CW.edge + 0.075) + 0.075, P0.road.z0, P0.road.z0 + 24, y + 0.035, white, [0.6, 0]); quad(CW.x + sd * (CW.edge + 0.075) - 0.075, CW.x + sd * (CW.edge + 0.075) + 0.075, P0.road.z1 - 24, P0.road.z1, y + 0.035, white, [0.6, 0]); }
    quad(P0.lot.x0, P0.lot.x1, P0.lot.z0, P0.lot.z1, y + 0.015, gravel, [0.95, 0]);
    // The Salty Pelican: a deck, six posts, a counter, a thatched roof (a low cone), its sign
    const Bp = P0.bar, wood = _c('#7a5a3a'), deck = _c('#9a7a52'), thatch = _c('#b89a5a');
    B.cyl(Bp.x, Bp.z, Bp.r, Bp.r, y, y + 0.25, deck, RM.wood, 18);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; B.cyl(Bp.x + Math.cos(a) * (Bp.r - 0.6), Bp.z + Math.sin(a) * (Bp.r - 0.6), 0.16, 0.16, y + 0.25, y + 3.1, wood, RM.wood, 8); }
    B.box(Bp.x - 2.6, Bp.x + 2.6, y + 0.25, y + 1.1, Bp.z - 0.5, Bp.z + 0.5, wood, RM.wood);
    B.box(Bp.x - 2.8, Bp.x + 2.8, y + 1.1, y + 1.18, Bp.z - 0.65, Bp.z + 0.65, _c('#5a3f28'), RM.wood);
    B.cyl(Bp.x, Bp.z, Bp.r + 1.1, 0.2, y + 3.0, y + 5.4, thatch, RM.fabric, 18);
    // (stools along the counter's front, a couple of tables)
    for (let k = 0; k < 5; k++) B.cyl(Bp.x - 2 + k, Bp.z - 1.3, 0.2, 0.2, y + 0.25, y + 0.95, _c('#3a3a3e'), RM.metal, 8);
    for (const [tx, tz] of [[Bp.x - 3.2, Bp.z + 2.6], [Bp.x + 3.2, Bp.z + 2.6]]) { B.cyl(tx, tz, 0.6, 0.6, y + 0.95, y + 1.0, wood, RM.wood, 12); B.cyl(tx, tz, 0.06, 0.06, y + 0.25, y + 0.95, wood, RM.wood, 6); }
    // the pilings off the west beach
    for (const p of P0.pilings) B.cyl(p.x, p.z, 0.22, 0.25, -SEA_DEEP, WATER_Y + 1.2 + p.h, _c('#5a4a3a'), RM.wood, 8);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'pelican' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // the island's own ground: sand, the grass on the level ground, the shallows (a ring mesh, as Palm Key's)
    const NA = 96, DE = [0, 0.3, 0.5, 0.65, 0.78, 0.84, 0.9, 0.95, 1.0, 1.06, 1.14, 1.25, 1.4], pos = [], col = [], idx = [], C = new THREE.Color();
    const sand = new THREE.Color('#e6dcbf'), grass = new THREE.Color('#5a7a3e'), wet = new THREE.Color('#c4b690'), shallow = new THREE.Color('#d8d2b4');
    for (let a = 0; a < NA; a++) {
      const th = a / NA * TAU;
      for (const e of DE) {
        const s = 1 + 0.07 * Math.sin(3 * th + 0.4) + 0.04 * Math.sin(7 * th + 1.9), x = P0.x + Math.cos(th) * P0.rx * e * s, z = P0.z + Math.sin(th) * P0.rz * e * s;
        pos.push(x, (pelicanHeight(x, z) ?? -SEA_DEEP) - (e <= 0.78 ? 0.01 : 0), z);
        if (e < 0.66) C.copy(grass); else if (e < 0.8) C.copy(grass).lerp(sand, (e - 0.66) / 0.14); else if (e < 0.97) C.copy(sand); else if (e < 1.03) C.copy(wet); else C.copy(shallow);
        col.push(C.r, C.g, C.b);
      }
    }
    const nd = DE.length;
    for (let a = 0; a < NA; a++) for (let k = 0; k < nd - 1; k++) { const i0 = a * nd + k, i1 = ((a + 1) % NA) * nd + k; idx.push(i0, i1, i0 + 1, i1, i1 + 1, i0 + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const gm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); gm.receiveShadow = true; scene.add(gm);
    // the bar's sign, over the counter, and the island's own by the road
    const sign = (txt, sub, w, h, bg, fg) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, 512, 160); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 58px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(txt, 256, sub ? 62 : 80, 490);
      if (sub) { g.font = '600 30px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(sub, 256, 122, 490); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0x444444, side: THREE.DoubleSide, roughness: 0.7 }));
    };
    const s1 = sign('THE SALTY PELICAN', 'BAR & GRILL · FISH · COLD BEER', 3.6, 1.1, '#2a4a5a', '#f2e6c8'); s1.position.set(Bp.x, y + 2.6, Bp.z - 0.4); s1.rotation.y = Math.PI; scene.add(s1);
    const s2 = sign('PELICAN KEY', 'PALM KEY 1 MI', 3.2, 1.0, '#1f6b3e', '#f2f2ea'); s2.position.set(CW.x + hw + 3, y + 2.6, P0.road.z0 + 10); s2.rotation.y = Math.PI; scene.add(s2);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x8a8e92, metalness: 0.6, roughness: 0.45 })); post.position.set(CW.x + hw + 3 + s * 1.4, y + 1.3, P0.road.z0 + 10.05); scene.add(post); }
    // the pelicans (a body, a neck, the long bill and its pouch, folded wings), on their pilings
    const pg = this.pelicanGeo(), pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    const im = this.birdsM = new THREE.InstancedMesh(pg, pm, P0.pelicans.length); im.castShadow = true;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1);
    P0.pelicans.forEach((b, i) => { Q.setFromAxisAngle(V.set(0, 1, 0), b.h); M4.compose(V.set(b.x, b.y, b.z), Q, Sc); im.setMatrixAt(i, M4); });
    scene.add(im);
  },
  pelicanGeo() {
    const parts = [], add = (g, col, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g.toNonIndexed()); };
    add(new THREE.SphereGeometry(0.28, 10, 8).scale(1, 0.9, 1.6), '#8a8478', 0, 0.42, 0);
    add(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 8), '#e8e2d4', 0, 0.78, 0.3, 0.35);
    add(new THREE.SphereGeometry(0.1, 8, 6), '#f2ecd8', 0, 0.98, 0.38);
    add(new THREE.ConeGeometry(0.045, 0.62, 6), '#c8a050', 0, 0.9, 0.72, Math.PI / 2 + 0.25);
    add(new THREE.SphereGeometry(0.07, 8, 6).scale(0.8, 1.2, 3.2), '#b8946a', 0, 0.8, 0.62);
    add(new THREE.BoxGeometry(0.1, 0.06, 0.62), '#4a4640', -0.24, 0.5, -0.05, 0, 0, 0.3);
    add(new THREE.BoxGeometry(0.1, 0.06, 0.62), '#4a4640', 0.24, 0.5, -0.05, 0, 0, -0.3);
    for (const sx of [-0.08, 0.08]) add(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 5), '#3a3630', sx, 0.1, 0);
    return wMergeGeos(parts);
  },
  // ---------- while you're here: the barman, a few at the bar ----------
  update() {
    const near = d2(Player.x, Player.z, PELICAN.x, PELICAN.z) < 260 * 260;
    if (near !== this.built) { this.built = near; if (near) this.spawn(); else this.clear(); }
  },
  spawn() {
    const Bp = PELICAN.bar, y = PELICAN.y, open = Time.hour > 10 && Time.hour < 26;
    this.peds = [];
    const put = (x, z, h, o) => { const p = Peds.spawnAt(x, z, { tag: 'pelican', state: 'idle', force: true, managed: true, h, look: fillLook(o || {}) }); if (p) { p.timer = 9999; p.keepOver = true; this.peds.push(p); } return p; };
    if (!open) return;
    put(Bp.x, Bp.z + 1.0, Math.PI, { shirt: '#f2efe6', pants: '#2a2c30', hat: false });
    for (let k = 0; k < 3; k++) if (Math.random() < 0.8) put(Bp.x - 2 + k * 2, Bp.z - 1.4, 0, { shorts: true });
    void y;
  },
  clear() { for (const p of this.peds) if (!p.removed) p.remove(); this.peds = []; },
  atBar() { const Bp = PELICAN.bar; return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - Bp.x, Player.z - (Bp.z - 1.4)) < 2.4; },
  prompt(key) {
    if (!this.atBar()) return null;
    const open = Time.hour > 10 && Time.hour < 26;
    return open ? `${key('E')} The Salty Pelican: a fish sandwich and a cold one ($${PELICAN.price})` : 'The Salty Pelican: closed till eleven';
  },
  interact() {
    if (!this.atBar() || !(Time.hour > 10 && Time.hour < 26)) return false;
    if (Save.d.cash < PELICAN.price) { HUD.toast('Not enough cash on you'); return true; }
    Game.addCash(-PELICAN.price); Audio.cash && Audio.cash();
    Player.health = Math.min(100, Player.health + 40);
    HUD.toast(pick(['Grouper sandwich, extra lime. The beer\'s cold. The view\'s free.', 'Blackened mahi on a bun and a sweating bottle. Pelican Key at its best.', 'Conch fritters and a cold one. A pelican watches you eat.']));
    Game.stat && Game.stat('meals');
    return true;
  },
  blips() { return [{ x: PELICAN.bar.x, z: PELICAN.bar.z, glyph: '☕', color: '#e6a23a', small: true, name: 'The Salty Pelican', desc: 'Bar & grill on Pelican Key, halfway along the causeway: fish, cold beer, bait' }]; },
};
