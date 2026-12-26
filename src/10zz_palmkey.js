// ============================================================
// V86: a weekend on Palm Key (the island's layout: 02x_palmkey.js). Palm Key Air's seaplane is tied up at the end
// of Lighthouse Marina's long pier: E there ($180, flights 7 in the morning till 7 at night) and you're in. It
// taxis out, turns into the wind, roars across the water and lifts off, out over the bay and the open sea at two
// hundred metres, the island coming up green and white in a turquoise ring, and lands in the lagoon and taxis in
// to the jetty. About a minute and a half (half an hour on the clock); E skips to the landing. Look about with the
// mouse while you fly.
// On the island: the Palm Key Lodge's bar (rum punch, a mango smoothie, a cold beer), the loungers along the beach
// (lie in the sun: the afternoon goes by), hammocks between the palms back from the east beach, the lagoon to swim
// in, other guests about, and the over-water bungalows: book one ($600) and sleep out over the water till
// morning. The seaplane back goes from the jetty, the last one at half past seven.
// ============================================================
const PKAIR = { price: 180, hours: [7, 19.5], bungalow: 600, alt: 190, mine: 2, marina: { x: 1023.5, z: 1050, h: Math.PI, ask: { x: 1032.5, z: 1052 } } };
const PK_DRINKS = [
  { name: 'Coconut rum punch', price: 14, desc: 'In a coconut, with a paper umbrella', tipsy: 0.22, hp: 4 },
  { name: 'Mango smoothie', price: 8, desc: 'Mango, lime and ice', tipsy: 0, hp: 10 },
  { name: 'Cold beer', price: 7, desc: 'Island lager, sweating in the heat', tipsy: 0.12, hp: 3 },
];
const PalmKey = {
  peds: [], built: false, flight: null, rest: null,
  // (from genCity: the palms and their trunks, the bungalows, the lodge's posts and bar, into the city's lists)
  layout() {
    for (const t of PK.trees) { const tr = { x: t.x, z: t.z, s: 0.9 + Math.random() * 0.5, kind: 1, rot: Math.random() * TAU }; City.trees.push(tr); City.circles.push({ x: t.x, z: t.z, r: 0.35, h: 60, kind: 'tree', ref: tr }); }
    for (const b of PK.bungalows) City.boxes.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, h: PK.deck + 4.5, kind: 'bldg' });
    const L = PK.lodge, gy = palmKeyHeight(L.x, L.z);
    City.boxes.push({ x0: L.bar.x0, x1: L.bar.x1, z0: L.bar.z0, z1: L.bar.z1, h: gy + 1.1, kind: 'solid' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) City.circles.push({ x: L.x + sx * (L.w / 2 - 0.4), z: L.z + sz * (L.d / 2 - 0.4), r: 0.22, h: 60, kind: 'solid', ref: null });
  },
  init() {
    this.y0L = groundHeight(PK.lodge.x, PK.lodge.z);
    this.buildIsland();
    this.buildResort();
    this.planeM = this.makePlane(); this.planeM.position.set(PKAIR.marina.x, WATER_Y, PKAIR.marina.z); this.planeM.rotation.y = PKAIR.marina.h; scene.add(this.planeM);
    this.planeI = this.makePlane(); this.planeI.position.set(PK.planeAt.x, WATER_Y, PK.planeAt.z); this.planeI.rotation.y = PK.planeAt.h; scene.add(this.planeI);
    // the sign on the marina's long pier
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#f2efe6'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#1aa8a0'; g.fillRect(0, 0, 512, 16); g.fillRect(0, 112, 512, 16);
    g.fillStyle = '#16323a'; g.font = '800 50px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PALM KEY AIR', 256, 52, 490);
    g.font = '600 26px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('SEAPLANE TO PALM KEY · 7AM – 7PM', 256, 92, 490);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    // (both faces, readable from the pier and from the water)
    for (const s of [-1, 1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 })); sg.position.set(1031.2 + s * 0.01, MARINA.y + 1.9, 1050.5); sg.rotation.y = s * Math.PI / 2; scene.add(sg); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x8a8e92, metalness: 0.6, roughness: 0.4 })); pole.position.set(1031.2, MARINA.y + 1.1, 1049.1); scene.add(pole);
  },
  // ---------- the island ----------
  buildIsland() {
    const NA = 144, DI = [999, 130, 100, 75, 55, 42, 33, 27, 22, 17, 12, 8, 5, 3, 1.5, 0, -2, -5, -9, -15, -22, -32, -45, -62, -85, -115, -150, -190, -228];
    const pos = [], col = [], idx = [], C = new THREE.Color();
    const sand = new THREE.Color('#ece2c6'), wet = new THREE.Color('#cbbd98'), grass = new THREE.Color('#4f7a3a'), jungle = new THREE.Color('#3a6230'), shallow = new THREE.Color('#e2dcc0'), deep = new THREE.Color('#5a8a86');
    for (let a = 0; a < NA; a++) {
      const th = a / NA * TAU, co = pkCoast(th);
      for (const dIn of DI) {
        const r = dIn === 999 ? 0 : Math.max(0, co - dIn), x = PK.x + Math.cos(th) * r, z = PK.z + Math.sin(th) * r;
        const y = palmKeyHeight(x, z) ?? -SEA_DEEP;
        pos.push(x, y, z);
        const d = dIn === 999 ? 200 : dIn;
        if (d > 32) C.copy(grass).lerp(jungle, clamp((d - 32) / 60, 0, 1) * (0.6 + 0.4 * Math.sin(th * 7)));
        else if (d > 24) C.copy(sand).lerp(grass, (d - 24) / 8);
        else if (d > 2) C.copy(sand);
        else if (d > -3) C.copy(wet);
        else C.copy(shallow).lerp(deep, clamp((-d - 3) / 110, 0, 1));
        col.push(C.r, C.g, C.b);
      }
    }
    const M = DI.length;
    for (let a = 0; a < NA; a++) for (let k = 0; k < M - 1; k++) {
      const i0 = a * M + k, i1 = ((a + 1) % NA) * M + k;
      idx.push(i0, i0 + 1, i1, i1, i0 + 1, i1 + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    // (the winding: make sure it faces up)
    const nrm = geo.attributes.normal; if (nrm.getY(M * 3 + 3) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } geo.setIndex(idx); geo.computeVertexNormals(); }
    const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })); land.receiveShadow = true; scene.add(land);
    // the lagoon: turquoise over the shallows, fading out to the sea's blue
    const lp = [], lc = [], li = [], RD = [3, 0, -4, -10, -20, -35, -55, -80, -110, -150], tq = new THREE.Color('#38d0c8'), tq2 = new THREE.Color('#1c98b0');
    for (let a = 0; a < NA; a++) {
      const th = a / NA * TAU, co = pkCoast(th);
      for (const dIn of RD) { const r = co - dIn; lp.push(PK.x + Math.cos(th) * r, WATER_Y + 0.04, PK.z + Math.sin(th) * r); const k = clamp(-dIn / 150, 0, 1); C.copy(tq).lerp(tq2, k); lc.push(C.r, C.g, C.b, 0.78 * (1 - smooth01(k))); }
    }
    const MR = RD.length;
    for (let a = 0; a < NA; a++) for (let k = 0; k < MR - 1; k++) { const i0 = a * MR + k, i1 = ((a + 1) % NA) * MR + k; li.push(i0, i1, i0 + 1, i1, i1 + 1, i0 + 1); }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 4)); lg.setIndex(li); lg.computeVertexNormals();
    const lagoon = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.12, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }));
    lagoon.renderOrder = 3; scene.add(lagoon); this.lagoon = lagoon;
  },
  // ---------- the jetty, the boardwalk and bungalows, the lodge, loungers, hammocks ----------
  buildResort() {
    const B = new PBRBuilder(), y = PK.deck, wood = _c('#a8835a'), dkw = _c('#7a5a3a'), thatch = _c('#b89a5a'), white = _c('#f2efe6'), post = _c('#6a4a2a');
    const deck = (R) => { B.box(R.x0, R.x1, y - 0.12, y, R.z0, R.z1, wood, RM.wood); for (let x = R.x0 + 0.2; x < R.x1; x += 2.4) for (const z of [R.z0 + 0.2, R.z1 - 0.2]) B.cyl(x, z, 0.12, 0.12, -SEA_DEEP + 2, y - 0.12, post, RM.wood, 6); };
    const deckZ = (R) => { B.box(R.x0, R.x1, y - 0.12, y, R.z0, R.z1, wood, RM.wood); for (let z = R.z0 + 0.2; z < R.z1; z += 2.4) for (const x of [R.x0 + 0.2, R.x1 - 0.2]) B.cyl(x, z, 0.12, 0.12, -SEA_DEEP + 2, y - 0.12, post, RM.wood, 6); };
    deckZ(PK.jetty); deck(PK.float); deck(PK.walk); deckZ(PK.cross);
    // rope rails along the jetty
    for (const x of [PK.jetty.x0 + 0.1, PK.jetty.x1 - 0.1]) { for (let z = PK.jetty.z0 + 4; z < PK.jetty.z1 - 2; z += 3) B.cyl(x, z, 0.06, 0.06, y, y + 1.0, post, RM.wood, 5); B.box(x - 0.03, x + 0.03, y + 0.92, y + 0.98, PK.jetty.z0 + 4, PK.jetty.z1 - 2, _c('#d8c8a0'), RM.fabric); }
    // the bungalows: on stilts, wooden walls, a big thatched roof, a deck to the walk with two loungers
    for (const b of PK.bungalows) {
      deck(b.deck); deck({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 });
      B.box(b.x0 + 0.4, b.x1 - 0.4, y, y + 2.8, b.z0 + 0.4, b.z1 - 0.4, _c('#c8a87a'), RM.wood);
      // (the door in the walk side, a window each side)
      B.box(b.x1 - 0.42, b.x1 - 0.36, y, y + 2.1, b.z - 0.5, b.z + 0.5, dkw, RM.wood);
      for (const s of [-1, 1]) B.box(b.x1 - 0.42, b.x1 - 0.36, y + 1.1, y + 2.0, b.z + s * 1.6 - 0.6, b.z + s * 1.6 + 0.6, _c('#2a3a44'), RM.glass);
      // the roof: a four-sided pyramid of thatch
      const cx = (b.x0 + b.x1) / 2, cz = b.z, hx = (b.x1 - b.x0) / 2 + 0.9, hz = (b.z1 - b.z0) / 2 + 0.9, ry = y + 2.8, top = ry + 2.6;
      const A = [[cx - hx, ry, cz - hz], [cx + hx, ry, cz - hz], [cx + hx, ry, cz + hz], [cx - hx, ry, cz + hz]], T = [cx, top, cz];
      for (let k = 0; k < 4; k++) B.tri(A[(k + 1) % 4], A[k], T, thatch, RM.fabric);
      B.quad(A[3], A[2], A[1], A[0], dkw, RM.wood);
      // (the thatch in layers: a second skin a little out and lighter, every so often a band, the fringe hanging at the eaves)
      for (const [f, c] of [[0.35, '#c8a868'], [0.68, '#a88a50']]) { const yy = ry + (top - ry) * f, sx = hx * (1 - f) + 0.06, sz = hz * (1 - f) + 0.06; const Q = [[cx - sx, yy, cz - sz], [cx + sx, yy, cz - sz], [cx + sx, yy, cz + sz], [cx - sx, yy, cz + sz]]; for (let k = 0; k < 4; k++) { const a = Q[k], bq = Q[(k + 1) % 4]; B.quad([a[0], a[1] - 0.12, a[2]], [bq[0], bq[1] - 0.12, bq[2]], bq, a, _c(c), RM.fabric); } }
      for (let k = 0; k < 4; k++) { const a = A[k], bq = A[(k + 1) % 4]; B.quad([a[0], a[1] - 0.35, a[2]], [bq[0], bq[1] - 0.35, bq[2]], bq, a, _c('#9a7a44'), RM.fabric); }
      B.cyl(cx, cz, 0.12, 0.06, top - 0.1, top + 0.5, dkw, RM.wood, 6);
      // (planks on the walls: a darker line every 30 cm)
      for (let yy = y + 0.3; yy < y + 2.75; yy += 0.3) { B.box(b.x0 + 0.38, b.x1 - 0.38, yy, yy + 0.025, b.z0 + 0.38, b.z0 + 0.4, _c('#9a7a52'), RM.wood); B.box(b.x0 + 0.38, b.x1 - 0.38, yy, yy + 0.025, b.z1 - 0.4, b.z1 - 0.38, _c('#9a7a52'), RM.wood); B.box(b.x0 + 0.38, b.x0 + 0.4, yy, yy + 0.025, b.z0 + 0.4, b.z1 - 0.4, _c('#9a7a52'), RM.wood); }
      // (frames round the windows, a cross of glazing bars, the door's frame and a lantern by it)
      for (const sd of [-1, 1]) { const wz = b.z + sd * 1.6; B.box(b.x1 - 0.32, b.x1 - 0.28, y + 1.04, y + 1.1, wz - 0.66, wz + 0.66, dkw, RM.wood); B.box(b.x1 - 0.32, b.x1 - 0.28, y + 2.0, y + 2.06, wz - 0.66, wz + 0.66, dkw, RM.wood); for (const e of [-0.63, 0.63, 0]) B.box(b.x1 - 0.32, b.x1 - 0.29, y + 1.1, y + 2.0, wz + e - 0.03, wz + e + 0.03, dkw, RM.wood); B.box(b.x1 - 0.32, b.x1 - 0.29, y + 1.53, y + 1.57, wz - 0.6, wz + 0.6, dkw, RM.wood); }
      B.box(b.x1 - 0.34, b.x1 - 0.3, y, y + 2.18, b.z - 0.56, b.z - 0.5, _c('#5a3e24'), RM.wood); B.box(b.x1 - 0.34, b.x1 - 0.3, y, y + 2.18, b.z + 0.5, b.z + 0.56, _c('#5a3e24'), RM.wood); B.box(b.x1 - 0.34, b.x1 - 0.3, y + 2.1, y + 2.18, b.z - 0.56, b.z + 0.56, _c('#5a3e24'), RM.wood);
      B.box(b.x1 - 0.3, b.x1 - 0.18, y + 2.25, y + 2.45, b.z + 0.75, b.z + 0.87, _c('#2a2a2a'), RM.metal);
      // (a ladder off the back, straight down into the lagoon)
      for (const sd of [-0.25, 0.25]) B.box(b.x0 - 0.06, b.x0 - 0.02, WATER_Y - 0.6, y + 0.9, b.z + sd - 0.02, b.z + sd + 0.02, _c('#b8bcc0'), RM.metal);
      for (let ly = WATER_Y - 0.4; ly < y; ly += 0.3) B.box(b.x0 - 0.06, b.x0 - 0.02, ly, ly + 0.03, b.z - 0.27, b.z + 0.27, _c('#b8bcc0'), RM.metal);
    }
    // the lodge: posts, a deck floor, a big thatched roof, the bar along the back with stools
    const L = PK.lodge, gy = this.y0L, hw = L.w / 2, hd = L.d / 2;
    B.box(L.x - hw, L.x + hw, gy - 0.4, gy + 0.25, L.z - hd, L.z + hd, wood, RM.wood);
    for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) B.cyl(L.x + sx * (hw - 0.4), L.z + sz * (hd - 0.4), 0.2, 0.2, gy + 0.25, gy + 3.6, post, RM.wood, 8);
    { const ry = gy + 3.6, top = ry + 3.2, ox = hw + 1.4, oz = hd + 1.4; const A = [[L.x - ox, ry, L.z - oz], [L.x + ox, ry, L.z - oz], [L.x + ox, ry, L.z + oz], [L.x - ox, ry, L.z + oz]]; const T0 = [L.x - hw * 0.5, top, L.z], T1 = [L.x + hw * 0.5, top, L.z];
      B.quad(A[1], A[0], T0, T1, thatch, RM.fabric); B.quad(A[3], A[2], T1, T0, thatch, RM.fabric); B.tri(A[0], A[3], T0, thatch, RM.fabric); B.tri(A[2], A[1], T1, thatch, RM.fabric); B.quad(A[3], A[2], A[1], A[0], dkw, RM.wood); }
    const bar = L.bar;
    B.box(bar.x0, bar.x1, gy + 0.25, gy + 1.1, bar.z0, bar.z1, _c('#8a6a42'), RM.wood);
    B.box(bar.x0 - 0.1, bar.x1 + 0.1, gy + 1.1, gy + 1.16, bar.z0 - 0.15, bar.z1 + 0.15, _c('#d8c8a0'), RM.wood);
    B.box(bar.x0, bar.x1, gy + 0.25, gy + 1.0, bar.z0 - 1.9, bar.z0 - 1.4, _c('#6a4a2a'), RM.wood);
    for (let k = 0; k < 7; k++) { const bx = bar.x0 + 0.5 + k * 1.5; B.cyl(bx, bar.z1 + 0.6, 0.2, 0.2, gy + 0.72, gy + 0.78, _c('#d8c8a0'), RM.wood, 10); B.cyl(bx, bar.z1 + 0.6, 0.04, 0.04, gy + 0.25, gy + 0.72, post, RM.metal, 5); }
    this.barAsk = { x: L.x, z: bar.z1 + 1.2 };
    // tables out front
    for (const [tx, tz] of [[-4.5, 1.5], [0, 2.5], [4.5, 1.5]]) { B.cyl(L.x + tx, L.z + tz, 0.55, 0.55, gy + 0.95, gy + 1.0, _c('#d8c8a0'), RM.wood, 12); B.cyl(L.x + tx, L.z + tz, 0.06, 0.06, gy + 0.25, gy + 0.95, post, RM.wood, 6); }
    // the loungers (white, a little back raised) and their umbrellas, one between each pair
    this.loungers = PK.loungers.map((l, k) => {
      const ly = groundHeight(l.x, l.z), s = Math.sin(l.h), c = Math.cos(l.h);
      B.obox(l.x, l.z, 0.7, 1.9, ly + 0.25, ly + 0.36, l.h, white, RM.plastic);
      B.obox(l.x - s * 0.75, l.z - c * 0.75, 0.7, 0.55, ly + 0.36, ly + 0.75, l.h, white, RM.plastic);
      if (k % 2 === 0) { const ux = l.x + c * 0.6, uz = l.z - s * 0.6; B.cyl(ux, uz, 0.04, 0.04, ly, ly + 2.3, white, RM.wood, 5); B.cyl(ux, uz, 1.5, 0.05, ly + 2.1, ly + 2.6, thatch, RM.fabric, 10); }
      return { ...l, y: ly, k };
    });
    // the hammocks: a sagging cloth between the two palms
    for (const h of PK.hammocks) {
      const hy = groundHeight(h.x, h.z), s = Math.sin(h.h), c = Math.cos(h.h);
      for (let i = 0; i < 8; i++) { const u0 = -1.6 + i * 0.4, u1 = u0 + 0.4, sag = (u) => 1.3 - 0.45 * (1 - (u / 1.6) ** 2); B.quad([h.x + s * u0 - c * 0.5, hy + sag(u0), h.z + c * u0 + s * 0.5], [h.x + s * u1 - c * 0.5, hy + sag(u1), h.z + c * u1 + s * 0.5], [h.x + s * u1 + c * 0.5, hy + sag(u1), h.z + c * u1 - s * 0.5], [h.x + s * u0 + c * 0.5, hy + sag(u0), h.z + c * u0 - s * 0.5], _c(i % 2 ? '#d8323a' : '#f2c12e'), RM.fabric); }
      h.y = hy;
    }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'palmkey' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // (the bungalows' windows glow at night)
    const wg = new PBRBuilder();
    for (const b of PK.bungalows) { for (const s of [-1, 1]) wg.box(b.x1 - 0.35, b.x1 - 0.33, y + 1.1, y + 2.0, b.z + s * 1.6 - 0.6, b.z + s * 1.6 + 0.6, _c('#ffcf80').multiplyScalar(0.72), RM.glass); wg.box(b.x1 - 0.28, b.x1 - 0.2, y + 2.27, y + 2.43, b.z + 0.77, b.z + 0.85, _c('#ffd890'), RM.glass); }
    this.glow = new THREE.Mesh(wg.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); this.glow.visible = false; scene.add(this.glow);
  },
  // ---------- the seaplane ----------
  makePlane() {
    const B = new PBRBuilder(), wh = _c('#f2efe6'), tl = _c('#1aa8a0'), dk = _c('#2a3238'), gl = _c('#24343c'), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), V = new THREE.Vector3();
    const put = (geo, x, y, z, rx, ry, rz, sx, sy, sz, c, rm) => { Q.setFromEuler(new THREE.Euler(rx, ry, rz)); M.compose(V.set(x, y, z), Q, S3.set(sx, sy, sz)); B.geo(geo, M, c, rm); };
    // (nose to +z, the floats' bottoms at 0) the fuselage: a rounded cabin, tapering to the tail
    put(new THREE.SphereGeometry(1, 20, 14), 0, 2.15, 0.3, 0, 0, 0, 0.76, 0.82, 2.5, wh, RM.paint);
    put(new THREE.CylinderGeometry(0.62, 0.22, 4.6, 16), 0, 2.25, -3.9, Math.PI / 2, 0, 0, 1, 1, 0.9, wh, RM.paint);
    // the windows down each side, the windscreen, a teal stripe the length of it
    for (const sd of [-1, 1]) { put(new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0.9, 0.55), sd * 0.03, 2.2, 0.35, 0, 0, 0, 0.775, 0.84, 2.0, gl, RM.glass); put(new THREE.BoxGeometry(0.02, 0.07, 6.8), sd * 0.7, 1.82, -1.4, 0, 0, 0, 1, 1, 1, tl, RM.paint); }
    // the nose: a dark cowling, the spinner
    put(new THREE.CylinderGeometry(0.5, 0.58, 0.8, 18), 0, 2.15, 2.75, Math.PI / 2, 0, 0, 1, 1, 1, dk, RM.metal);
    put(new THREE.ConeGeometry(0.18, 0.38, 12), 0, 2.15, 3.33, Math.PI / 2, 0, 0, 1, 1, 1, tl, RM.metal);
    // the high wing: tapered, a rounded leading edge, teal tips; struts down to the fuselage
    put(new THREE.BoxGeometry(12.8, 0.13, 1.5), 0, 3.02, 0.9, 0, 0, 0, 1, 1, 1, wh, RM.paint);
    put(new THREE.CylinderGeometry(0.075, 0.075, 12.8, 10), 0, 3.02, 1.65, 0, 0, Math.PI / 2, 1, 1, 1, wh, RM.paint);
    for (const sd of [-1, 1]) { put(new THREE.BoxGeometry(0.9, 0.15, 1.65), sd * 6.0, 3.02, 0.92, 0, 0, 0, 1, 1, 1, tl, RM.paint); put(new THREE.CylinderGeometry(0.035, 0.035, 2.85, 6), sd * 1.95, 2.3, 0.9, 0, 0, -sd * 1.05, 1, 1, 1, dk, RM.metal); }
    // the tail: the stabiliser, the fin (swept, teal)
    put(new THREE.BoxGeometry(4.0, 0.08, 0.9), 0, 2.32, -6.0, 0, 0, 0, 1, 1, 1, wh, RM.paint);
    { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.5, 0); sh.lineTo(0.5, 1.5); sh.lineTo(-0.1, 1.5); sh.lineTo(0, 0); put(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.04, 0, 0), 0, 2.4, -6.6, 0, 0, 0, 1, 1, 1, tl, RM.paint); }
    // the floats: long, pointed at the front, a step underneath; the struts up to the fuselage and the spreader bars
    for (const sd of [-1, 1]) {
      put(new THREE.CylinderGeometry(0.32, 0.32, 5.4, 14), sd * 1.1, 0.3, 0.1, Math.PI / 2, 0, 0, 1, 1, 0.75, wh, RM.paint);
      put(new THREE.SphereGeometry(1, 14, 10, 0, TAU, 0, Math.PI / 2), sd * 1.1, 0.3, 2.8, Math.PI / 2, 0, 0, 0.32, 1.1, 0.24, wh, RM.paint);
      put(new THREE.ConeGeometry(0.32, 1.0, 14), sd * 1.1, 0.3, -3.1, -Math.PI / 2, 0, 0, 1, 1, 0.75, wh, RM.paint);
      put(new THREE.BoxGeometry(0.03, 0.04, 5.2), sd * (1.1 + 0.32), 0.42, 0.1, 0, 0, 0, 1, 1, 1, tl, RM.paint);
      for (const z of [-0.9, 1.3]) put(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 6), sd * 0.75, 1.25, z, 0, 0, sd * 0.45, 1, 1, 1, dk, RM.metal);
    }
    for (const z of [-0.9, 1.3]) put(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), 0, 0.62, z, 0, 0, Math.PI / 2, 1, 1, 1, dk, RM.metal);
    const g = new THREE.Group();
    const body = new THREE.Mesh(B.build(), pbrMaterial({ key: 'seaplane' })); body.castShadow = true; g.add(body);
    // the propeller: two blades, black with yellow tips
    const prop = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.5 }), tip = new THREE.MeshStandardMaterial({ color: 0xf2c12e, roughness: 0.5 });
    for (const sd of [-1, 1]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.15, 0.03), pm); bl.position.x = sd * 0.5; bl.rotation.x = sd * 0.25; prop.add(bl); const t = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.151, 0.031), tip); t.position.x = sd * 0.92; t.rotation.x = sd * 0.25; prop.add(t); }
    prop.position.set(0, 2.15, 3.18); g.add(prop); g.prop = prop;
    return g;
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.planeM) return;
    const P = Player, near = nearPalmKey(P.x, P.z, 300);
    if (near !== this.built) { this.built = near; if (near) this.spawn(); else this.clear(); }
    this.glow.visible = Time.night > 0.5;
    if (this.built) this.crowd(dt);
    if (this.flight) this.fly(dt);
    // (the propellers turn while they're running)
    for (const pl of [this.planeM, this.planeI, this.flight && this.flight.g]) if (pl && pl.running) pl.prop.rotation.z += dt * 40;
  },
  // the guests and the staff, while you're over here
  spawn() {
    this.peds = [];
    const day = Time.hour > 8 && Time.hour < 19;
    const look = (o) => fillLook(Object.assign({ jacket: false, hat: Math.random() < 0.15 ? 'cap' : false, carry: null, phone: false, backpack: false, wealth: 1 }, o));
    const put = (x, z, h, y, pose, o) => { const p = Peds.spawnAt(x, z, { state: 'sky', tag: 'pk', noMind: true, h, look: look(o || {}) }); if (!p) return null; p.fixY = y; p.wantH = h; p.keepOver = true; p.curious = false; p.pkPose = pose; this.peds.push(p); return p; };
    // on the loungers (two in three of them, by day)
    if (day) for (const l of this.loungers) if (l.k % 3 !== PKAIR.mine % 3 && Math.random() < 0.75) put(l.x, l.z, l.h, l.y + 0.36, Math.random() < 0.6 ? 'recline' : 'tan', { shorts: true });
    // in the lagoon off the north beach
    if (day) for (let i = 0; i < 8; i++) { const p = pkAt(-Math.PI / 2 + rand(-0.5, 0.5), -rand(8, 22)); put(p.x, p.z, rand(0, TAU), groundHeight(p.x, p.z), null, { shorts: true }); }
    // the bartender, and people at the bar and the tables
    const L = PK.lodge, bar = L.bar;
    put(L.x, bar.z0 - 0.8, 0, this.y0L + 0.25, null, { shirt: '#f2efe6', pants: '#2a2c30' });
    for (let k = 0; k < 4; k++) if (Math.random() < 0.8) put(bar.x0 + 0.5 + k * 3, bar.z1 + 0.6, Math.PI, this.y0L + 0.25, 'stool', { carry: 'cup' });
    // on the jetty, the pilot by the plane
    put(PK.jetty.x + 1.9, PK.float.z0 + 1.2, -Math.PI / 2, PK.deck, null, { shirt: '#f2efe6', pants: '#16323a', hat: 'cap' });
    // out on the bungalows' decks
    for (const b of PK.bungalows) if (b.k !== PKAIR.mine && Math.random() < 0.5) put(b.deck.x0 + 1, b.z + rand(-0.8, 0.8), Math.PI / 2, PK.deck, Math.random() < 0.5 ? 'recline' : null, { shorts: true });
  },
  clear() { for (const p of this.peds) if (!p.removed) p.remove(); this.peds = []; },
  crowd(dt) {
    for (const p of this.peds) { if (p.removed) continue; const po = p.pkPose ? POSES[p.pkPose] : null; p.anim.over = po; p.anim.overW = po ? 1 : 0; }
    void dt;
  },
  // ---------- where you are ----------
  atMarina() { const A = PKAIR.marina.ask; return !this.flight && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 2.2; },
  atJetty() { return !this.flight && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - (PK.jetty.x - 1), Player.z - (PK.float.z0 + PK.float.z1) / 2) < 3.2; },
  atBar() { return this.built && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - this.barAsk.x, Player.z - this.barAsk.z) < 2.6; },
  atLounger() { if (!this.built || Player.vehicle || Player.state !== 'foot') return null; for (const l of this.loungers) if (l.k % 3 === PKAIR.mine % 3 && Math.hypot(Player.x - l.x, Player.z - l.z) < 1.4) return l; return null; },
  atHammock() { if (!this.built || Player.vehicle || Player.state !== 'foot') return null; for (const h of PK.hammocks) if (Math.hypot(Player.x - h.x, Player.z - h.z) < 1.6) return h; return null; },
  atBungalow() { const b = PK.bungalows[PKAIR.mine]; return this.built && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - b.door.x, Player.z - b.door.z) < 1.6 ? b : null; },
  flightsOn() { const h = Time.hour; return h >= PKAIR.hours[0] && h < PKAIR.hours[1] && Weather.rain < 0.6; },
  prompt(key) {
    if (this.atMarina()) return this.flightsOn() && Time.hour < 19 ? `${key('E')} Palm Key Air: the seaplane to Palm Key, half an hour ($${PKAIR.price})` : 'Palm Key Air: seaplanes from 7 in the morning till 7 at night';
    if (this.atJetty()) return this.flightsOn() ? `${key('E')} The seaplane back to Lighthouse Marina ($${PKAIR.price})` : 'The last seaplane\'s gone: the next one\'s at 7 in the morning. The bungalows have rooms';
    if (this.atBar()) return `${key('E')} The bar at the Palm Key Lodge`;
    if (this.atBungalow()) return `${key('E')} The over-water bungalow: sleep out over the lagoon till morning ($${PKAIR.bungalow})`;
    if (this.atLounger()) return `${key('E')} Lie in the sun on a lounger`;
    if (this.atHammock()) return `${key('E')} Lie in the hammock`;
    return null;
  },
  interact() {
    if (this.atMarina()) {
      if (!this.flightsOn() || Time.hour >= 19) return true;
      if (!Money.pay(PKAIR.price)) { HUD.toast('Not enough money'); return true; }
      Audio.cash && Audio.cash(); this.takeFlight(true); return true;
    }
    if (this.atJetty()) {
      if (!this.flightsOn()) return true;
      if (!Money.pay(PKAIR.price)) { HUD.toast('Not enough money'); return true; }
      Audio.cash && Audio.cash(); this.takeFlight(false); return true;
    }
    if (this.atBar()) { this.barMenu(); return true; }
    const b = this.atBungalow();
    if (b) { if (Police.heatLevel > 0) { HUD.toast('Not with the police after you'); return true; } if (!Money.pay(PKAIR.bungalow)) { HUD.toast('Not enough money'); return true; } Audio.cash && Audio.cash(); this.sleep(b); return true; }
    const l = this.atLounger();
    if (l) { this.sunning = true; this.lieDown(l.x, l.z, l.h, l.y + 0.36, POSES.recline, 'Lying in the sun', 'The sun, the sound of the sea'); return true; }
    const h = this.atHammock();
    if (h) { this.lieDown(h.x, h.z, h.h + Math.PI / 2, h.y + 0.9, POSES.benchLie, 'In the hammock', 'Swinging gently in the shade'); return true; }
    return false;
  },
  barMenu() {
    Audio.ui && Audio.ui();
    HUD.openShop('custom', { title: 'Palm Key Lodge', sub: () => 'The bar, open all day', items: () => PK_DRINKS.map(d => ({ name: d.name, desc: d.desc, price: d.price, btnText: `$${d.price}`, keepOpen: true,
      custom: () => { if (!Money.pay(d.price)) { HUD.toast('Not enough money'); return; } Audio.cash && Audio.cash(); Player.tipsy = clamp((Player.tipsy || 0) + d.tipsy, 0, 1); Player.health = Math.min(Player.maxHealth || 100, Player.health + d.hp); HUD.toast(`${d.name}. ${pick(['Perfect.', 'Exactly what you needed.', 'Island life.'])}`); } })) });
  },
  // lying down: the time going by faster, health coming back, E to get up
  lieDown(x, z, h, y, pose, label, line) {
    this.rest = { t: 0 };
    Acts.start({ name: label, smooth: true, steps: [{ label, dur: 1e9, x, z, h, y, cam: h + Math.PI * 0.8, pitch: 0.35,
      drive: (a, dt) => { a.over = pose; a.overW = 1; this.rest.t += dt; Time.addHours(dt / 60 * 4); Player.health = Math.min(Player.maxHealth || 100, Player.health + dt * 0.8); return 0; },
      prompt: (key) => `${label} · ${line} · ${key('E')} Get up`,
    }], done: () => { this.sunning = false; const m = Math.round(this.rest.t * 4); this.rest = null; HUD.toast(m > 5 ? `${m} minutes gone by. Lovely` : 'You get up'); } });
  },
  sleep(b) {
    Acts.start({ name: 'Sleep', steps: [{ label: 'Asleep over the water', dur: 3.4, x: b.deck.x0 + 0.9, z: b.z + 0.8, h: Math.PI / 2, y: PK.deck + 0.36, view: { dist: 4, ty: 0.6 }, cam: -Math.PI / 2 + 0.5, pitch: 0.4,
      drive: a => { a.over = POSES.recline; a.overW = 1; return 0; } }],
      end: { x: b.door.x + 0.6, z: b.z, h: Math.PI / 2, y: PK.deck },
      done: () => {
        const h = Time.hour, to = h > 18 || h < 6 ? 8.5 : (h + 6) % 24;
        Time.addHours(((to - h) % 24 + 24) % 24);
        Player.health = Player.maxHealth; Player.tipsy = 0;
        const S = Save.d.palmkey = Save.d.palmkey || { trips: 0, nights: 0 }; S.nights++;
        Save.write();
        HUD.big('Slept', `An over-water bungalow on Palm Key · ${Time.weekday()} ${String(Math.floor(Time.hour)).padStart(2, '0')}:${String(Math.round(Time.hour % 1 * 60)).padStart(2, '0')}. The lagoon's right there off the deck`, 'good');
      } });
  },
  // ---------- the flight ----------
  takeFlight(out) {
    // (each berth's way out to open water: the marina's to the south, the island's to the north)
    const M = { x: PKAIR.marina.x, z: PKAIR.marina.z, h: PKAIR.marina.h, ox: 0, oz: 1 }, I = { x: PK.planeAt.x, z: PK.planeAt.z, h: PK.planeAt.h, ox: 0, oz: -1 };
    const from = out ? M : I, to = out ? I : M;
    const src = out ? this.planeM : this.planeI, dst = out ? this.planeI : this.planeM;
    // the route: out of the berth, the takeoff run, up and over, the landing run, in to the berth
    const bx = to.x - from.x, bz = to.z - from.z, bl = Math.hypot(bx, bz), ux = bx / bl, uz = bz / bl;
    const pts = [
      [from.x, from.z],
      [from.x + from.ox * 60, from.z + from.oz * 60],
      [from.x + from.ox * 60 + ux * 80, from.z + from.oz * 60 + uz * 80],
      [to.x + to.ox * 60 - ux * 520, to.z + to.oz * 60 - uz * 520],
      [to.x + to.ox * 60, to.z + to.oz * 60],
      [to.x, to.z],
    ];
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const F = this.flight = { out, pts, cum, L: cum[cum.length - 1], s: 0, v: 0, y: 0, h: from.h, pitch: 0, roll: 0, src, dst, t: 0, yaw: 0, camP: 0.15, landed: false };
    // (where it leaves the water and where it touches down)
    F.sUp = cum[2] + 230; F.sDown = cum[3] + 120;
    { const av = F.sDown - F.sUp; F.sCruise = F.sUp + av * 0.42; F.sDesc = F.sDown - av * 0.5; }
    src.visible = false;
    const g = F.g = this.makePlane(); scene.add(g); g.running = true;
    g.position.set(from.x, WATER_Y, from.z); g.rotation.y = from.h;
    Acts.start({ name: 'Seaplane', smooth: true, cutIn: true, end: out ? { x: PK.jetty.x - 1, z: PK.float.z1 - 1.2, h: Math.PI, y: PK.deck } : { x: PKAIR.marina.ask.x, z: PKAIR.marina.ask.z - 1.5, h: 0 }, steps: [{
      label: 'Flying', dur: 1e9, x: from.x, z: from.z, h: from.h,
      drive: (a) => { a.over = POSES.stool; a.overW = 1; Player.x = g.position.x; Player.z = g.position.z; Player.y = g.position.y + 1.2; if (Player.rig) Player.rig.fade = 0; if (F.landed && F.t > F.landed + 1.5) Acts.cur.endAt = 0; return 0; },
      prompt: (key) => `Palm Key Air · ${F.y > 20 ? `${Math.round(F.y)} m, ${Math.round(F.v * 3.6)} km/h` : F.v > 12 ? 'full throttle across the water' : 'taxiing'} · ${key('E')} Skip to the landing`,
      enter: () => { HUD.say('Pilot', out ? 'Morning! Belts on. Palm Key in about half an hour, it\'s a beautiful day for it.' : 'All aboard for the mainland. Sit back.', 4); },
    }], done: (skipped) => this.arrive(skipped) });
  },
  // where the plane is along the route at s: position, heading
  route(s) {
    const F = this.flight, P = F.pts, C = F.cum;
    let i = 0; while (i < C.length - 2 && C[i + 1] < s) i++;
    const k = clamp((s - C[i]) / Math.max(1e-3, C[i + 1] - C[i]), 0, 1), a = P[i], b = P[i + 1];
    return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, h: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  },
  fly(dt) {
    const F = this.flight, g = F.g;
    if (!F || F.landed) { if (F) F.t += dt; return; }
    F.t += dt;
    // speed: taxiing, the run, the climb and cruise, the approach, the run out, taxiing in
    let vt;
    if (F.s < F.cum[2]) vt = 9;
    else if (F.s < F.sUp) vt = 34;
    else if (F.s < F.sDesc) vt = 58;
    else if (F.s < F.sDown) vt = 32;
    else vt = Math.max(3, 30 * clamp((F.L - 40 - F.s) / 260, 0, 1));
    F.v += clamp(vt - F.v, -6 * dt, (F.s < F.sUp ? 4.5 : 3) * dt);
    F.s = Math.min(F.L, F.s + F.v * dt);
    // height: up from where it leaves the water, cruise, down to touch
    const up = smooth01((F.s - F.sUp) / (F.sCruise - F.sUp)), down = 1 - smooth01((F.s - F.sDesc) / (F.sDown - F.sDesc));
    const yt = PKAIR.alt * Math.min(up, down);
    F.y = yt;
    const r = this.route(F.s);
    const dh = wrapAngle(r.h - F.h);
    F.h = wrapAngle(F.h + clamp(dh, -0.5 * dt, 0.5 * dt));
    F.roll = damp(F.roll, clamp(-dh * 1.5, -0.5, 0.5), 2, dt);
    const climb = (PKAIR.alt * Math.min(smooth01((F.s + 5 - F.sUp) / (F.sCruise - F.sUp)), 1 - smooth01((F.s + 5 - F.sDesc) / (F.sDown - F.sDesc))) - yt) / 5;
    F.pitch = damp(F.pitch, clamp(-climb * 0.6, -0.3, 0.3), 2, dt);
    g.position.set(r.x, WATER_Y + yt, r.z);
    g.rotation.set(0, 0, 0); g.rotateY(F.h); g.rotateX(F.pitch); g.rotateZ(F.roll);
    // (on the water: spray from the floats when it's going fast)
    if (yt < 0.5 && F.v > 10) for (let k = 0; k < 2; k++) FX.splash(r.x + rand(-1.5, 1.5) - Math.sin(F.h) * 3, WATER_Y, r.z + rand(-1.5, 1.5) - Math.cos(F.h) * 3, 1.2);
    this.engine(F);
    // the clock: about half an hour for the trip
    Time.addHours(dt * 0.5 / 95);
    if (F.s >= F.L - 0.5) { F.landed = F.t; F.v = 0; }
  },
  arrive(skipped) {
    const F = this.flight;
    if (!F) return;
    if (skipped && !F.landed) Time.addHours(Math.max(0, 0.5 * (1 - F.s / F.L)));
    scene.remove(F.g); F.dst.visible = true; F.src.visible = true;
    this.flight = null;
    if (Player.rig) Player.rig.fade = undefined;
    this.engine(null);
    if (F.out) {
      const S = Save.d.palmkey = Save.d.palmkey || { trips: 0, nights: 0 }; S.trips++; Save.write();
      HUD.big('Palm Key', 'White sand, palms, the lagoon. The lodge\'s bar is up the beach; the bungalows are off the west beach. The last plane back is at half past seven', 'good');
    } else HUD.toast('Back at Lighthouse Marina');
  },
  // the view: behind the plane and above, turned by the mouse
  camera(dt) {
    const F = this.flight;
    if (!F) return false;
    F.yaw = clamp((F.yaw || 0) - Input.mdx * 0.0026 * Save.d.settings.sens, -3, 3);
    F.camP = clamp(F.camP - Input.mdy * 0.0022 * Save.d.settings.sens, -0.4, 0.9);
    Input.mdx = 0; Input.mdy = 0;
    const g = F.g, c = camera.position, a = F.h + Math.PI + F.yaw, d = 15;
    const tx = g.position.x + Math.sin(a) * Math.cos(F.camP) * d, ty = g.position.y + 3 + Math.sin(F.camP) * d, tz = g.position.z + Math.cos(a) * Math.cos(F.camP) * d;
    if (!F.camInit) { c.set(tx, ty, tz); F.camInit = true; }
    const k = 1 - Math.exp(-5 * dt); c.x += (tx - c.x) * k; c.y += (Math.max(ty, WATER_Y + 1) - c.y) * k; c.z += (tz - c.z) * k;
    camera.lookAt(g.position.x, g.position.y + 2, g.position.z);
    CameraRig.tx = Player.x; CameraRig.ty = Player.y; CameraRig.tz = Player.z;
    if (Math.abs(camera.fov - 60) > 0.05) { camera.fov = 60; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    return true;
  },
  engine(F) {
    if (!Audio.ready || !Audio.ctx) return;
    const ctx = Audio.ctx;
    if (!F) { if (this.eng) { try { this.eng.g.gain.setTargetAtTime(0, ctx.currentTime, 0.2); this.eng.o.stop(ctx.currentTime + 1); } catch (e) { /* (already stopped) */ } this.eng = null; } return; }
    if (!this.eng) { const o = ctx.createOscillator(); o.type = 'sawtooth'; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = ctx.createGain(); g.gain.value = 0; o.connect(f); f.connect(g); g.connect(Audio.sfx); o.start(); this.eng = { o, f, g }; }
    const t = ctx.currentTime, k = clamp(F.v / 58, 0, 1);
    this.eng.o.frequency.setTargetAtTime(48 + k * 40, t, 0.3); this.eng.g.gain.setTargetAtTime(0.03 + 0.05 * k, t, 0.3); this.eng.f.frequency.setTargetAtTime(350 + k * 500, t, 0.3);
  },
};
