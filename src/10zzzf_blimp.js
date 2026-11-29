// ============================================================
// V207: the Cobalt Bay blimp. The Sunburst Soda airship (white, an orange nose and tail, SUNBURST down both sides)
// spends the day drifting round the city on a long lazy loop, 120 to 180 m up, pitching and yawing gently, its two
// ducted props turning: you can see it from most of the city, and hear its engines drone when it passes low over you.
// After dark the big screen along its lower flank lights up and runs the ads (the soda, the Coral Crown, the Gilded
// Tide, Channel 6, its own tours) and its nav lights blink. At midnight (or when a storm comes in) it comes home to
// its mooring mast on the Bayview quay, on the bay's east side, noses in to it, and goes back up at seven.
// Beside the mast, Sunburst Sky Tours' booth sells sightseeing flights ($250, 9 in the morning till 6 in the evening,
// in fair weather): E, and you're aboard. The camera takes the tour with you (the lift-off from the quay, the bay, the
// marina and the lighthouse, Beacon Pier, the beach, Central Green, Cobalt Tower, the stadium) while the captain talks
// you round it, and brings you back down the quay to the mast; E skips to the landing. About half an hour on the
// clock. Shoot it and it's holed: patches on its skin, smoke trailing, the screen dead, and it limps home to the mast
// at a crawl, flying again the next morning once it's patched.
// ============================================================
const BLIMP = {
  price: 250, tours: [9, 18], sky: [7, 24], L: 58, R: 7.4,
  // the mast on the quay; the blimp moored nose-in to it, lying along the quay to the south (heading north)
  mast: { x: 1416, z: 1186 }, moorH: Math.PI, inDist: 220, inUp: 34,
  booth: { x: 1427.2, z: 1204 },
  loopV: 9, tourV: 28, homeV: 14, hurtV: 6,
  hp: 600, tourT: 200,
};
// the day's loop round the city, [x, z, height above the ground]: across the bay, along the beach, up round the old
// city and over Northridge, east along the hills to Mirador Heights, down the east side by the port, back along the
// south coast and up over the bay (clear of the tall towers downtown and in Eastgate)
const BLIMP_LOOP = [
  [1180, 1250, 130], [760, 1160, 125], [330, 1080, 140], [80, 820, 150], [120, 380, 165], [380, 120, 175],
  [900, 90, 175], [1450, 110, 175], [2000, 170, 170], [2560, 420, 160], [2720, 900, 150], [2600, 1500, 145],
  [2200, 1830, 140], [1700, 1760, 135], [1500, 1520, 130],
];
// the tour, after it's up off the mast: [x, z, height, the landmark it comes up to (or none)]
const BLIMP_TOUR = [
  [1370, 990, 85, null], [1220, 1060, 92, null],
  [1060, 1170, 85, 'marina'], [790, 1150, 85, 'pier'], [560, 1090, 95, 'beach'],
  [300, 760, 120, null], [380, 470, 135, 'green'], [560, 280, 150, 'tower'], [900, 320, 150, null],
  [1060, 470, 150, 'stadium'], [1000, 680, 140, null], [1080, 920, 110, null], [1180, 1250, 85, 'home'],
  [1200, 1520, 70, null], [1300, 1680, 62, null],
];
// the ads on the screen at night: [background, accent, title, line]
const BLIMP_ADS = [
  ['#f26a1b', '#ffd23a', 'SUNBURST SODA', 'Ice cold. Bright side up.'],
  ['#d9577b', '#ffe3ea', 'THE CORAL CROWN', 'Ocean-view suites on Sandline Beach'],
  ['#121212', '#e8c060', 'THE GILDED TIDE', 'Casino · Shows · Open all night'],
  ['#14306e', '#ffffff', 'CHANNEL 6 NEWS', 'Cobalt Bay\'s news at eleven'],
  ['#1f6fb2', '#ffd23a', 'SUNBURST SKY TOURS', 'See the bay from up here · Bayview quay'],
  ['#2a8a4a', '#f2efe6', 'TASTE OF COBALT BAY', 'Street food, weekends at Central Green'],
];
const Blimp = {
  g: null, seg: null, segs: [], mode: 'moored', x: 0, y: 0, z: 0, h: Math.PI, pitch: 0, roll: 0, v: 0, t: 0, lift: 0,
  hp: BLIMP.hp, hurt: false, ride: null, adI: 0, adT: 6.5, lit: 0, eng: null, smokeT: 0, ceilT: 0, need: 0, holes: [],
  S() { return Save.d.blimp || (Save.d.blimp = { tours: 0, holed: 0 }); },
  // ---------- where it lives, and when it's up ----------
  fwd(h) { return [Math.sin(h), Math.cos(h)]; },
  moorPos() {
    const M = BLIMP.mast, [fx, fz] = this.fwd(BLIMP.moorH), d = BLIMP.L / 2 - 0.4;
    return new THREE.Vector3(M.x - fx * d, this.gy + BLIMP.R + 3.0, M.z - fz * d);
  },
  // the way in to the mast: down the quay from the south, nose to the mast
  approach() { const m = this.moorPos(), [fx, fz] = this.fwd(BLIMP.moorH); return new THREE.Vector3(m.x - fx * BLIMP.inDist, m.y + BLIMP.inUp, m.z - fz * BLIMP.inDist); },
  skyHours() { const h = Time.hour; return h >= BLIMP.sky[0] && h < BLIMP.sky[1]; },
  // (a storm or a hurricane: it stays on the mast)
  rough() { return (typeof Weather !== 'undefined' && (Weather.storm > 0.3 || Weather.rain > 0.8)) || (typeof Hurricane !== 'undefined' && Hurricane.on); },
  toursOpen() { const h = Time.hour; return h >= BLIMP.tours[0] && h < BLIMP.tours[1] && !this.rough() && Weather.rain < 0.5; },
  init() {
    if (this.g) return;
    this.gy = groundHeight(BLIMP.mast.x, BLIMP.mast.z);
    this.buildShip();
    this.buildSite();
    this.loop = new THREE.CatmullRomCurve3(BLIMP_LOOP.map(([x, z, a]) => new THREE.Vector3(x, Math.max(0, groundHeight(x, z)) + a, z)), true, 'centripetal');
    this.loop.arcLengthDivisions = 1500; this.loopLen = this.loop.getLength();
    // where it is when you come in: up on its loop in the day, on the mast at night
    if (this.skyHours() && !this.rough()) this.onLoop(Math.random() * this.loopLen); else this.moor();
    this.pose(0);
    // (shot at: the trigger pulled with the blimp in the line of fire, 07c_weapons.js)
    if (typeof Shots !== 'undefined' && Shots.fire && !Shots._blimp) {
      const F0 = Shots.fire; Shots._blimp = true;
      Shots.fire = function (shooter, W, mx, my, mz, tx, ty, tz) { const r = F0.apply(this, arguments); try { Blimp.fired(shooter, W, mx, my, mz, tx, ty, tz); } catch (e) { /* (never the gun's problem) */ } return r; };
    }
  },
  // ---------- the ship ----------
  // the envelope's radius at t (0 the nose, 1 the tail): a blunt elliptical nose, widest a third of the way back,
  // tapering to the tail
  prof(t) {
    const R = BLIMP.R, tm = 0.36;
    if (t <= tm) { const u = (tm - t) / tm; return R * Math.sqrt(Math.max(0, 1 - u * u)); }
    const u = (t - tm) / (1 - tm); return R * Math.pow(Math.max(0, 1 - Math.pow(u, 2.2)), 0.95);
  },
  // a patch on the envelope's side (side 1: +x, -1: -x), a little out from it, its picture reading nose to tail from
  // outside on either side: t0..t1 along it, a0..a1 the angle up from the side's middle
  patch(t0, t1, a0, a1, side, off, nt = 24, na = 10) {
    const L = BLIMP.L, pos = [], uv = [], idx = [];
    for (let i = 0; i <= nt; i++) for (let k = 0; k <= na; k++) {
      const t = t0 + (t1 - t0) * i / nt, a = a0 + (a1 - a0) * k / na, r = this.prof(t) + off;
      pos.push(side * r * Math.cos(a), r * Math.sin(a), L / 2 - t * L);
      uv.push(side > 0 ? i / nt : 1 - i / nt, k / na);
    }
    for (let i = 0; i < nt; i++) for (let k = 0; k < na; k++) { const a = i * (na + 1) + k, b = a + na + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    // (facing out, whichever way the triangles came out)
    const n = g.attributes.normal, mid = Math.floor(nt / 2) * (na + 1) + Math.floor(na / 2), am = (a0 + a1) / 2;
    if (n.getX(mid) * side * Math.cos(am) + n.getY(mid) * Math.sin(am) < 0) { for (let q = 0; q < idx.length; q += 3) { const s = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = s; } g.setIndex(idx); g.computeVertexNormals(); }
    return g;
  },
  canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; },
  // (fewer draw calls: the parts of a group that never move, merged into one mesh for each material)
  mergeStatic(g) {
    if (typeof __pp === 'undefined' || !__pp.mergeGeometries) return;
    const by = new Map();
    for (const o of [...g.children]) {
      if (!o.isMesh) continue;
      o.updateMatrix();
      const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
      if (!geo.attributes.uv || !geo.attributes.normal) continue;
      for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
      geo.clearGroups();
      let e = by.get(o.material); if (!e) by.set(o.material, e = { geos: [], meshes: [], shadow: false, recv: false });
      e.geos.push(geo); e.meshes.push(o); e.shadow = e.shadow || o.castShadow; e.recv = e.recv || o.receiveShadow;
    }
    for (const [mat, e] of by) {
      if (e.meshes.length < 2) continue;
      const geo = __pp.mergeGeometries(e.geos, false); if (!geo) continue;
      for (const m of e.meshes) g.remove(m);
      const m = new THREE.Mesh(geo, mat); m.castShadow = e.shadow; m.receiveShadow = e.recv; g.add(m);
    }
  },
  // the sun: a disc with its rays
  sun(g, x, y, r, c1, c2) {
    g.save(); g.translate(x, y);
    g.fillStyle = c2; for (let k = 0; k < 16; k++) { g.rotate(TAU / 16); g.beginPath(); g.moveTo(-r * 0.13, r * 0.78); g.lineTo(0, r * 1.32); g.lineTo(r * 0.13, r * 0.78); g.fill(); }
    const gr = g.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.8); gr.addColorStop(0, '#ffe680'); gr.addColorStop(1, c1);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 0.74, 0, TAU); g.fill();
    g.restore();
  },
  buildShip() {
    const L = BLIMP.L, R = BLIMP.R, g = this.g = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xf3f0e8, roughness: 0.5, metalness: 0.05 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xf06a1c, roughness: 0.45, metalness: 0.05 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.4, metalness: 0.4 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.35, metalness: 0.7 });
    this.mats = { white, orange, dark, steel };
    // the envelope: a lathe along its length (uv: round it, and along it, the nose at the top of the picture)
    const pts = [];
    for (let j = 0; j <= 56; j++) { const t = (1 + Math.cos(Math.PI * j / 56)) / 2; pts.push(new THREE.Vector2(Math.max(0.001, this.prof(t)), L / 2 - t * L)); }
    const env = new THREE.LatheGeometry(pts, 48);
    { const p = env.attributes.position, u = env.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, (p.getY(i) + L / 2) / L); }
    env.rotateX(Math.PI / 2);
    // its paint: white with faint gore seams, an orange nose cap with its battens, the tail orange with yellow rays
    const envTex = this.canvas(1024, 512, (x, W, H) => {
      x.fillStyle = '#f3f0e8'; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(110,100,86,0.16)'; x.lineWidth = 2;
      for (let k = 0; k < 24; k++) { const u = k / 24 * W; x.beginPath(); x.moveTo(u, 0); x.lineTo(u, H); x.stroke(); }
      x.fillStyle = '#f06a1c'; x.fillRect(0, 0.72 * H, W, H);
      x.fillStyle = '#f6b81e'; for (let k = 1; k < 8; k++) { const u = k / 8; x.beginPath(); x.moveTo(u * W - 10, 0.78 * H); x.lineTo(u * W + 10, 0.78 * H); x.lineTo(u * W + 3, H); x.lineTo(u * W - 3, H); x.fill(); }
      x.fillRect(0, 0.7 * H, W, 0.02 * H);
      x.fillStyle = '#f06a1c'; x.fillRect(0, 0, W, 0.028 * H);
      for (let k = 0; k < 16; k++) x.fillRect(k / 16 * W - 3, 0, 6, 0.1 * H);
    });
    const em = this.env = new THREE.Mesh(env, new THREE.MeshStandardMaterial({ map: envTex, roughness: 0.5, metalness: 0.05 }));
    em.castShadow = true; g.add(em);
    // SUNBURST down both sides (the upper flank), its sun before it
    const brand = this.canvas(2048, 340, (x) => {
      this.sun(x, 170, 170, 128, '#f28a1c', '#f6b81e');
      x.font = '900 230px "Arial Black", Impact, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left';
      x.lineWidth = 16; x.strokeStyle = '#f6b81e'; x.strokeText('SUNBURST', 345, 182, 1220);
      x.fillStyle = '#e2461a'; x.fillText('SUNBURST', 345, 182, 1220);
      x.font = '800 150px "Arial Black", Impact, sans-serif'; x.fillStyle = '#f28a1c'; x.fillText('SODA', 1600, 196, 420);
    });
    const bm = new THREE.MeshStandardMaterial({ map: brand, transparent: true, roughness: 0.5, depthWrite: false });
    for (const sd of [1, -1]) g.add(new THREE.Mesh(this.patch(0.1, 0.66, 0.06, 0.82, sd, 0.03), bm));
    // the screen down the lower flank, in its frame: dark glass by day, the ads at night
    this.adTex = BLIMP_ADS.map(a => this.canvas(1024, 256, (x, W, H) => this.drawAd(x, W, H, a)));
    const sm = this.screenM = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.25, metalness: 0.3, emissive: 0xffffff, emissiveMap: this.adTex[0], emissiveIntensity: 0 });
    const frame = new THREE.MeshStandardMaterial({ color: 0x30343a, roughness: 0.5, metalness: 0.5 });
    for (const sd of [1, -1]) {
      g.add(new THREE.Mesh(this.patch(0.285, 0.675, -0.86, -0.1, sd, 0.05), frame));
      g.add(new THREE.Mesh(this.patch(0.3, 0.66, -0.82, -0.14, sd, 0.09), sm));
    }
    // the fins: a cross at the tail, each with its control surface in orange behind it
    const fin = (along0, along1, out, sweep) => {
      const s = new THREE.Shape(), r0 = this.prof(along0) - 0.4, r1 = this.prof(along1) - 0.4, z0 = L / 2 - along0 * L, z1 = L / 2 - along1 * L;
      s.moveTo(z0, r0); s.lineTo(z1, r1); s.lineTo(z1 - sweep * 0.25, r1 + out); s.lineTo(z0 - sweep, Math.max(r0, r1) + out * 0.92); s.lineTo(z0, r0);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: false }); geo.translate(0, 0, -0.18); geo.rotateY(-Math.PI / 2);
      return geo;
    };
    const finA = fin(0.74, 0.9, 5.6, 4.5), finB = fin(0.9, 0.975, 4.6, 0.8);
    for (let k = 0; k < 4; k++) {
      const a = new THREE.Mesh(finA, white), b = new THREE.Mesh(finB, orange);
      a.rotation.z = b.rotation.z = k * Math.PI / 2; a.castShadow = b.castShadow = true; g.add(a, b);
    }
    // the gondola: a long capsule under the envelope, its window band wrapping round the front, mullions, a stripe,
    // the landing wheel
    const zg = this.zg = L / 2 - 0.43 * L, gyc = this.gyc = -R - 0.8;
    const cap = new THREE.CapsuleGeometry(1.3, 8.6, 8, 16).rotateX(Math.PI / 2);
    const gon = new THREE.Mesh(cap, white); gon.scale.set(1, 0.95, 1); gon.position.set(0, gyc, zg); gon.castShadow = true; g.add(gon);
    const glassM = this.glassM = new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.12, metalness: 0.6, emissive: 0xffc47a, emissiveIntensity: 0 });
    const band = new THREE.Mesh(cap, glassM); band.scale.set(1.025, 0.36, 1.012); band.position.set(0, gyc + 0.25, zg + 0.04); g.add(band);
    const stripe = new THREE.Mesh(cap, orange); stripe.scale.set(1.02, 0.1, 1.008); stripe.position.set(0, gyc - 0.55, zg); g.add(stripe);
    const mul = new THREE.BoxGeometry(0.06, 0.95, 0.12);
    for (const sd of [-1, 1]) for (let k = -3; k <= 3; k++) { const m = new THREE.Mesh(mul, white); m.position.set(sd * 1.33, gyc + 0.25, zg + k * 1.25); g.add(m); }
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.5), steel); fork.position.set(0, gyc - 1.45, zg - 3.2); g.add(fork);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16).rotateZ(Math.PI / 2), dark); wheel.position.set(0, gyc - 1.78, zg - 3.2); g.add(wheel);
    // the engines: on outriggers either side of the gondola's back end, each a nacelle in an orange duct, the prop
    // turning in it
    this.props = [];
    const ductM = new THREE.MeshStandardMaterial({ color: 0xf06a1c, roughness: 0.45, side: THREE.DoubleSide });
    for (const sd of [-1, 1]) {
      const px = sd * 3.9, py = gyc + 0.3, pz = zg - 3.6;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.7, 8).rotateZ(Math.PI / 2), steel); arm.position.set(sd * 2.4, py, pz); g.add(arm);
      const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 2.2, 14).rotateX(Math.PI / 2), white); nac.position.set(px, py, pz); g.add(nac);
      const spin = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 12).rotateX(Math.PI / 2), orange); spin.position.set(px, py, pz + 1.38); g.add(spin);
      const duct = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.2, 0.95, 28, 1, true).rotateX(Math.PI / 2), ductM); duct.position.set(px, py, pz - 0.75); g.add(duct);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.08, 6, 28), white); lip.position.set(px, py, pz - 0.28); g.add(lip);
      for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.08), steel); st.position.set(px, py, pz - 0.95); st.rotation.z = k * Math.PI / 2 + Math.PI / 4; st.translateY(0.6); g.add(st); }
      const prop = new THREE.Group(); prop.position.set(px, py, pz - 0.6);
      for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.08, 0.05).rotateY(0.35).translate(0, 0.6, 0).rotateZ(k * TAU / 5), dark); prop.add(b); }
      this.mergeStatic(prop);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), new THREE.MeshBasicMaterial({ color: 0x202428, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      prop.add(disc); prop.disc = disc;
      g.add(prop); this.props.push(prop);
    }
    // the lights (glows, no real lights): red to port, green to starboard on the ducts' outboard rims, white on the
    // tail, red beacons above and below that flash, white strobes on the top and bottom fins
    const glow = this.glowTex = this.canvas(64, 64, (x, W) => { const gr = x.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, W); });
    const spr = (col, size, x, y, z) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.set(x, y, z); s.scale.set(size, size, 1); g.add(s); return s; };
    this.nav = [spr(0xff2a20, 1.7, 5.3, gyc + 0.3, zg - 4.35), spr(0x30ff60, 1.7, -5.3, gyc + 0.3, zg - 4.35), spr(0xffffff, 1.8, 0, 0, -L / 2 - 0.3)];
    this.beacons = [spr(0xff3020, 4.5, 0, R + 0.4, 2), spr(0xff3020, 3.2, 0, gyc - 1.4, zg + 2)];
    this.strobes = [spr(0xffffff, 5, 0, 10.2, -18.6), spr(0xffffff, 5, 0, -10.2, -18.6)];
    this.mergeStatic(g);
    scene.add(g);
  },
  // one of the ads, on an LED panel (a dot grid over it)
  drawAd(x, W, H, [bg, ac, title, line]) {
    const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, bg); gr.addColorStop(1, '#0b0b0b');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    const sun = title.startsWith('SUNBURST');
    if (sun) this.sun(x, 118, H / 2, 84, '#f28a1c', ac);
    const tx = sun ? 230 : 40;
    x.fillStyle = ac; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.font = '900 86px "Arial Black", Impact, sans-serif'; x.fillText(title, tx, 118, W - tx - 30);
    x.fillStyle = '#ffffff'; x.font = '700 46px "Barlow Semi Condensed", Arial, sans-serif'; x.fillText(line, tx + 4, 192, W - tx - 30);
    x.fillStyle = 'rgba(0,0,0,0.34)';
    for (let i = 0; i < W; i += 6) x.fillRect(i, 0, 2, H);
    for (let j = 0; j < H; j += 6) x.fillRect(0, j, W, 2);
  },
  // ---------- the mast and the booth ----------
  buildSite() {
    const M = BLIMP.mast, B = BLIMP.booth, y0 = this.gy, s = this.site = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: 0xc8322a, roughness: 0.55, metalness: 0.3 }), wht = new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.55, metalness: 0.3 });
    const conc = new THREE.MeshStandardMaterial({ color: 0x9a968e, roughness: 0.9 }), steel = this.mats.steel;
    // the mast: a pad, three splayed legs, the tower in red and white bands with its lattice, the head and its cup
    const mh = this.moorPos().y - y0 + 0.2;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.3, 24), conc); pad.position.y = 0.15; pad.receiveShadow = true; s.add(pad);
    for (let k = 0; k < 3; k++) {
      const a = k * TAU / 3 + 0.3, lx = Math.cos(a) * 3.4, lz = Math.sin(a) * 3.4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1, 8), steel);
      const top = new THREE.Vector3(0, mh * 0.45, 0), bot = new THREE.Vector3(lx, 0.3, lz);
      leg.scale.y = top.distanceTo(bot); leg.position.copy(top).add(bot).multiplyScalar(0.5); leg.lookAt(top); leg.rotateX(Math.PI / 2); leg.castShadow = true; s.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.8), steel); foot.position.set(lx, 0.36, lz); s.add(foot);
    }
    for (let k = 0; k < 6; k++) {
      const y1 = k / 6 * mh, y2 = (k + 1) / 6 * mh;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(lerp(0.55, 0.32, (k + 1) / 6), lerp(0.55, 0.32, k / 6), y2 - y1, 12), k % 2 ? wht : red); seg.position.y = (y1 + y2) / 2; seg.castShadow = true; s.add(seg);
    }
    const lp = [];
    for (let k = 0; k < 10; k++) {
      const yA = 0.5 + k * (mh - 1) / 10, yB = yA + (mh - 1) / 10, rA = lerp(0.85, 0.5, yA / mh), rB = lerp(0.85, 0.5, yB / mh);
      for (let q = 0; q < 3; q++) { const a1 = q * TAU / 3, a2 = a1 + TAU / 3; lp.push(Math.cos(a1) * rA, yA, Math.sin(a1) * rA, Math.cos(a2) * rB, yB, Math.sin(a2) * rB, Math.cos(a1) * rA, yA, Math.sin(a1) * rA, Math.cos(a1) * rB, yB, Math.sin(a1) * rB); }
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    s.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x6a6e74 })));
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.9, 16), red); head.position.y = mh + 0.1; s.add(head);
    const [fx, fz] = this.fwd(BLIMP.moorH);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.35, 0.7, 16, 1, true).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }));
    cup.position.set(-fx * 0.55, mh - 0.1, -fz * 0.55); cup.rotation.y = BLIMP.moorH; s.add(cup);
    const bl = this.mastLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xff3020, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    bl.position.y = mh + 0.9; bl.scale.set(2.2, 2.2, 1); s.add(bl);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); bulb.position.y = mh + 0.7; s.add(bulb);
    this.mergeStatic(s);
    s.position.set(M.x, y0, M.z);
    scene.add(s);
    // the booth: a little kiosk in Sunburst colours, its window to the sidewalk, the sign on all four sides
    const bk = this.boothG = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 2.2), new THREE.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.8 })); body.position.y = 1.25; body.castShadow = true; bk.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 2.8), this.mats.orange); roof.position.y = 2.62; roof.castShadow = true; bk.add(roof);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.1, metalness: 0.6 })); win.position.set(1.205, 1.55, 0); win.rotation.y = Math.PI / 2; bk.add(win);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 1.7), this.mats.orange); sill.position.set(1.35, 1.08, 0); bk.add(sill);
    const signT = this.canvas(512, 160, (x, W, H) => {
      x.fillStyle = '#1f6fb2'; x.fillRect(0, 0, W, H); x.fillStyle = '#f06a1c'; x.fillRect(0, H - 18, W, 18);
      this.sun(x, 78, 72, 50, '#f28a1c', '#ffd23a');
      x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle';
      x.font = '900 46px "Arial Black", Impact, sans-serif'; x.fillText('SUNBURST', 150, 52, 350);
      x.font = '700 34px "Barlow Semi Condensed", Arial, sans-serif'; x.fillText(`SKY TOURS · $${BLIMP.price}`, 152, 106, 350);
    });
    const sgm = new THREE.MeshBasicMaterial({ map: signT, color: 0xdddddd });
    for (const sd of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), sgm); p.position.set(sd * 1.215, 2.2, 0); p.rotation.y = sd * Math.PI / 2; bk.add(p); }
    for (const sd of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.69), sgm); p.position.set(0, 2.2, sd * 1.105); p.rotation.y = sd > 0 ? 0 : Math.PI; bk.add(p); }
    this.mergeStatic(bk);
    bk.position.set(B.x - 1.2, groundHeight(B.x, B.z), B.z); scene.add(bk);
    // (in the way: the kiosk, and the mast)
    const box = { x0: B.x - 2.4, x1: B.x + 0.05, z0: B.z - 1.15, z1: B.z + 1.15, h: y0 + 2.7, kind: 'solid', isBox: true };
    City.boxes.push(box); Grid.add(box, box.x0, box.z0, box.x1, box.z1);
    const ci = { x: M.x, z: M.z, r: 0.9, h: y0 + mh, kind: 'solid', ref: null, isBox: false };
    City.circles.push(ci); Grid.add(ci, ci.x - ci.r, ci.z - ci.r, ci.x + ci.r, ci.z + ci.r);
    this.askAt = { x: B.x + 0.9, z: B.z };
  },
  // ---------- flying ----------
  // the flight in stretches: each along a curve at a speed (stop: braking to a halt at its end), then the next
  leg(c, v, kind, stop, endV) { return { c, v, kind, stop: !!stop, endV }; },
  go(list) { this.segs = list; this.seg = null; this.next(); },
  next() {
    const S = this.segs.shift();
    if (!S) { this.seg = null; this.arrived(); return; }
    S.len = S.c.getLength(); S.s = S.s || 0; this.seg = S;
  },
  arrived() {
    const S = this.lastSeg;
    if (S && S.then !== undefined) this.onLoop(S.then); else this.moor();
  },
  onLoop(s) {
    this.mode = 'loop'; this.segs = []; this.v = BLIMP.loopV;
    this.seg = { c: this.loop, v: BLIMP.loopV, kind: 'loop', len: this.loopLen, s, loop: true };
    const u = s / this.loopLen, p = this.loop.getPointAt(u), t = this.loop.getTangentAt(u);
    this.x = p.x; this.y = p.y; this.z = p.z; this.h = this.wantH = Math.atan2(t.x, t.z);
  },
  moor() {
    const m = this.moorPos(); this.mode = 'moored'; this.seg = null; this.segs = []; this.v = 0; this.need = 0; this.lift = 0;
    this.x = m.x; this.y = m.y; this.z = m.z; this.h = this.wantH = BLIMP.moorH; this.pitch = 0; this.roll = 0; this.climb = 0;
  },
  // up off the mast: straight up first, then forward over it
  liftOff(v) {
    const m = this.moorPos(), [fx, fz] = this.fwd(BLIMP.moorH);
    return this.leg(new THREE.QuadraticBezierCurve3(m, new THREE.Vector3(m.x, m.y + 32, m.z), new THREE.Vector3(m.x + fx * 130, m.y + 58, m.z + fz * 130)), v || 6, 'lift');
  },
  // from (x, y, z) heading h to a point, arriving along (bx, bz)
  bend(from, h, to, bx, bz, v, kind) {
    const [fx, fz] = this.fwd(h), d = Math.max(120, Math.hypot(to.x - from.x, to.z - from.z) * 0.4);
    return this.leg(new THREE.CubicBezierCurve3(from.clone(), new THREE.Vector3(from.x + fx * d, from.y, from.z + fz * d), new THREE.Vector3(to.x - bx * d, to.y, to.z - bz * d), to.clone()), v, kind);
  },
  land(v) { return this.leg(new THREE.LineCurve3(this.approach(), this.moorPos()), v || 6, 'land', true); },
  goHome() {
    if (this.mode === 'home' || this.mode === 'moored' || this.mode === 'tour') return;
    const [fx, fz] = this.fwd(BLIMP.moorH);
    this.mode = 'home';
    const home = this.bend(new THREE.Vector3(this.x, this.y, this.z), this.h, this.approach(), fx, fz, this.hurt ? BLIMP.hurtV : BLIMP.homeV, 'home');
    home.endV = this.hurt ? 4 : 6;
    this.go([home, this.land(this.hurt ? 4 : 6)]);
  },
  // up from the mast and back onto the loop, where it's easiest to join
  goUp() {
    const lift = this.liftOff(), e = lift.c.getPoint(1), [fx, fz] = this.fwd(BLIMP.moorH);
    let best = 0, bs = Infinity;
    for (let k = 0; k < 150; k++) {
      const u = k / 150, p = this.loop.getPointAt(u), t = this.loop.getTangentAt(u), d = Math.hypot(p.x - e.x, p.z - e.z);
      const sc = d + 400 * (1 - (t.x * fx + t.z * fz)) + (d < 250 ? 600 : 0);
      if (sc < bs) { bs = sc; best = u; }
    }
    const p = this.loop.getPointAt(best), t = this.loop.getTangentAt(best), tl = Math.hypot(t.x, t.z) || 1;
    const join = this.bend(e, BLIMP.moorH, p, t.x / tl, t.z / tl, BLIMP.loopV, 'join');
    join.then = best * this.loopLen;
    this.mode = 'up';
    this.go([lift, join]);
  },
  // every frame
  update(dt) {
    if (!this.g) return;
    this.t += dt;
    // the woman at the booth's window, while you're anywhere near
    const near = d2(Player.x, Player.z, BLIMP.booth.x, BLIMP.booth.z) < 300 * 300;
    if (near && (!this.staff || this.staff.removed)) {
      const B = BLIMP.booth, p = this.staff = Peds.spawnAt(B.x + 0.45, B.z - 1.75, { state: 'sky', tag: 'blimp', noMind: true, h: Math.PI / 2, look: fillLook({ shirt: '#f06a1c', pants: '#2a3550', hat: 'cap', jacket: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (p) { p.fixY = p.y = groundHeight(B.x, B.z); p.wantH = Math.PI / 2; p.keepOver = true; p.curious = false; }
    } else if (!near && this.staff) { if (!this.staff.removed) this.staff.remove(); this.staff = null; }
    if (this.ride) this.rideTick(dt);
    else {
      // the day: up in the morning, home at midnight or in a storm (or holed)
      const want = this.skyHours() && !this.rough() && !this.hurt;
      if (want && this.mode === 'moored') { if ((this.waitT = (this.waitT || 0) + dt) > 3) { this.waitT = 0; this.goUp(); } }
      else if (!want && (this.mode === 'loop' || this.mode === 'up')) this.goHome();
      // (holed and moored: patched up overnight, flying again in the morning)
      if (this.hurt && this.mode === 'moored' && Time.hour >= 5 && Time.hour < 7) this.patchUp();
    }
    this.fly(dt);
    this.pose(dt);
    this.lights(dt);
    this.sound();
    // holed: grey smoke streaming out of the holes as it goes
    if (this.hurt && this.mode !== 'moored' && this.holes.length && (this.smokeT -= dt) <= 0) {
      this.smokeT = 0.1;
      const h = pick(this.holes), p = this._sp || (this._sp = new THREE.Vector3());
      p.copy(h.position).multiplyScalar(1.08); this.g.localToWorld(p);
      FX.smoke(p.x, p.y, p.z, 0.62, 3.2);
    }
  },
  fly(dt) {
    const S = this.seg;
    if (!S) return;
    // speed: easing up or down to the stretch's own (slow to change), braking to a stop at the mast
    let vt = this.hurt ? Math.min(S.v, BLIMP.hurtV) : S.v;
    if (S.endV !== undefined) vt = Math.min(vt, Math.sqrt(S.endV * S.endV + 2 * 0.7 * Math.max(0, S.len - S.s)));
    if (S.stop) vt = Math.min(vt, Math.sqrt(2 * 0.45 * Math.max(0, S.len - S.s)) + 0.15);
    this.v += clamp(vt - this.v, -1.2 * dt, 0.8 * dt);
    S.s += this.v * dt;
    if (S.loop) S.s = ((S.s % S.len) + S.len) % S.len;
    else if (S.s >= S.len) {
      const over = S.s - S.len; this.lastSeg = S;
      const p = S.c.getPoint(1); this.x = p.x; this.y = p.y + (S.kind === 'land' ? 0 : this.need); this.z = p.z;
      this.next();
      if (this.seg && !this.seg.loop) this.seg.s = Math.min(over, this.seg.len * 0.5);
      return;
    }
    const u = clamp(S.s / S.len, 0, 1), p = S.c.getPointAt(u), t = S.c.getTangentAt(u);
    // (well clear of the rooftops whatever the route: up over anything tall in the way, a lookahead along it)
    if (S.kind !== 'land' && S.kind !== 'lift') {
      if ((this.ceilT -= dt) <= 0) { this.ceilT = 0.3; this.ceil = this.roofAlong(p.x, p.z, this.h); }
      this.need = damp(this.need, Math.max(0, (this.ceil || 0) + 30 - p.y), 0.5, dt);
    } else this.need = damp(this.need, 0, 0.5, dt);
    this.x = p.x; this.y = p.y + this.need; this.z = p.z;
    const hz = Math.hypot(t.x, t.z);
    if (hz > 0.25) this.wantH = Math.atan2(t.x, t.z);
    this.climb = Math.atan2(t.y, Math.max(0.05, hz));
  },
  // the tallest thing within r of a point (what it has to clear)
  roof(x, z, r = 22) {
    const out = this._cand || (this._cand = []); let top = 0;
    Grid.query(x - r, z - r, x + r, z + r, out);
    for (const c of out) {
      if (c.kind === 'wall' || !(c.h > top) || c.h > 500) continue;
      if (c.isBox ? c.x1 > x - r && c.x0 < x + r && c.z1 > z - r && c.z0 < z + r : Math.abs(c.x - x) < r + c.r && Math.abs(c.z - z) < r + c.r) top = c.h;
    }
    return top;
  },
  // ...under the whole ship, nose to tail, and a little way ahead of it
  roofAlong(x, z, h) { const [fx, fz] = this.fwd(h); let top = 0; for (const k of [-24, 0, 24, 48, 72]) top = Math.max(top, this.roof(x + fx * k, z + fz * k, 16)); return top; },
  pose(dt) {
    const k = dt || 0, prevH = this.h;
    if (this.mode === 'moored') {
      // (on the mast: swinging a degree or two either way about its nose)
      this.h = BLIMP.moorH + Math.sin(this.t * 0.11) * 0.03; this.pitch = Math.sin(this.t * 0.23) * 0.006; this.roll = Math.sin(this.t * 0.17) * 0.006;
      const M = BLIMP.mast, d = BLIMP.L / 2 - 0.4;
      this.x = M.x - Math.sin(this.h) * d; this.z = M.z - Math.cos(this.h) * d; this.y = this.gy + BLIMP.R + 3.0;
    } else {
      if (this.wantH !== undefined) this.h = k ? dampAngle(this.h, this.wantH, 0.55, k) : this.wantH;
      const turn = k ? wrapAngle(this.h - prevH) / k : 0;
      // (nose up into a climb, a gentle pitch and yaw in the air; holed, the tail sags)
      const pt = clamp((this.climb || 0) * 0.7, -0.14, 0.16) + Math.sin(this.t * 0.37) * 0.018 + Math.sin(this.t * 0.13) * 0.012 + (this.hurt ? 0.09 : 0);
      this.pitch = k ? damp(this.pitch, pt, 0.9, k) : pt;
      this.roll = k ? damp(this.roll, clamp(turn * 1.6, -0.07, 0.07) + Math.sin(this.t * 0.29) * 0.012 + (this.hurt ? 0.06 : 0), 1.2, k) : 0;
      this.yawW = Math.sin(this.t * 0.21) * 0.025;
    }
    const g = this.g;
    g.position.set(this.x, this.y, this.z);
    g.rotation.set(-this.pitch, this.h + (this.mode === 'moored' ? 0 : this.yawW || 0), this.roll, 'YXZ');
    // the props: turning with the speed (a blur at speed), still on the mast unless it's about to go
    const spin = this.mode === 'moored' ? (this.ride ? 9 : 0) : (this.hurt ? 8 : 14) + this.v * 1.6;
    for (const p of this.props) { p.rotation.z += spin * k; p.disc.material.opacity = clamp((spin - 8) / 30, 0, 0.2); }
  },
  // after dark: the screen (while it's up and flying), the window glow, the nav lights, the beacons and strobes
  lights(dt) {
    const dark = typeof World !== 'undefined' ? World.lampOn || 0 : 0, up = this.mode !== 'moored';
    const on1 = dark > 0.3 && up && !this.hurt;
    this.lit = damp(this.lit, on1 ? 1 : 0, on1 ? 1.5 : 4, dt || 1);
    if ((this.adT -= dt) <= 0) { this.adT = 6.5; this.adI = (this.adI + 1) % BLIMP_ADS.length; this.screenM.emissiveMap = this.adTex[this.adI]; }
    // (a quick dip between the slides)
    const dip = this.adT > 6.2 ? (6.5 - this.adT) / 0.3 : this.adT < 0.2 ? this.adT / 0.2 : 1;
    this.screenM.emissiveIntensity = this.lit * 1.8 * dip;
    this.glassM.emissiveIntensity = dark * 0.55;
    const on = dark > 0.15, bl = (this.t * 0.9) % 1 < 0.12, st = (this.t * 0.75) % 1 < 0.05;
    for (const s of this.nav) s.visible = on;
    for (const s of this.beacons) s.visible = on && bl;
    for (const s of this.strobes) s.visible = on && up && st;
    this.mastLight.visible = on && (this.t * 0.6) % 1 < 0.5;
  },
  // its engines: a low two-note drone, loud when it's low over you (and steady when you're aboard)
  droneVol(d) { return this.ride ? 0.03 : this.mode !== 'moored' && d < 380 ? 0.075 * Math.pow(1 - d / 380, 2) : 0; },
  sound() {
    if (typeof Audio === 'undefined' || !Audio.ready || !Audio.ctx) return;
    const c = camera.position, vol = this.droneVol(Math.hypot(this.x - c.x, this.y - c.y, this.z - c.z));
    const ctx = Audio.ctx, t = ctx.currentTime;
    if (vol < 0.0005) { if (this.eng) { const E = this.eng; this.eng = null; try { E.g.gain.setTargetAtTime(0, t, 0.3); E.o1.stop(t + 1.5); E.o2.stop(t + 1.5); } catch (e) { /* (already stopped) */ } } return; }
    if (!this.eng) {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 52; o2.frequency.value = 78; f.type = 'lowpass'; f.frequency.value = 320; f.Q.value = 0.8; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(Audio.sfx); o1.start(); o2.start();
      this.eng = { o1, o2, f, g };
    }
    const E = this.eng, wob = Math.sin(this.t * 2.3) * 1.5;
    E.o1.frequency.setTargetAtTime(48 + this.v * 0.5 + wob, t, 0.4); E.o2.frequency.setTargetAtTime(72 + this.v * 0.75 - wob, t, 0.4);
    E.g.gain.setTargetAtTime(vol, t, 0.4);
  },
  // ---------- the booth: a flight ----------
  atBooth() { const A = this.askAt; return !!A && !this.ride && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - A.x, Player.z - A.z) < 2.2; },
  promptE(key) {
    if (!this.atBooth()) return null;
    if (this.hurt) return 'Sunburst Sky Tours: no flights today. Somebody put holes in the blimp';
    if (!this.toursOpen()) return 'Sunburst Sky Tours: flights from 9 in the morning till 6 in the evening, in fair weather';
    const n = this.S().tours;
    return `${key('E')} Sunburst Sky Tours: a blimp flight over the city, about half an hour · ${fmtMoney(BLIMP.price)}${n ? ` · ${n} flown` : ''}`;
  },
  interact() {
    if (!this.atBooth()) return false;
    if (this.hurt || !this.toursOpen()) { HUD.toast(this.hurt ? 'No flights today: the blimp\'s being patched up' : 'Flights are 9 in the morning till 6 in the evening, in fair weather'); return true; }
    if (Police.heatLevel > 0) { HUD.toast('Not with the police after you'); return true; }
    if (!Money.pay(BLIMP.price)) { HUD.toast(`A flight is ${fmtMoney(BLIMP.price)}: you don't have it`); return true; }
    Audio.cash && Audio.cash();
    if (!this.takeFlight()) Game.addCash(BLIMP.price);
    return true;
  },
  // the flight: the screen dips while the blimp comes in to the mast and you board; up, the tour, and down again
  takeFlight() {
    return Acts.start({ name: 'Sunburst Sky Tours', end: { x: this.askAt.x + 0.4, z: this.askAt.z, h: -Math.PI / 2 }, steps: [{
      label: 'Flying', dur: 1e9,
      enter: () => this.board(),
      drive: (a) => {
        a.over = null; a.overW = 0; this.carry();
        const R = this.ride; if (R && R.landed && !R.ending && Acts.cur) { R.ending = true; Acts.cur.endAt = Acts.cur.t + 2.4; }
        return 0;
      },
      prompt: (key) => { const R = this.ride; return `Sunburst Sky Tours · ${!R || R.phase === 'board' ? 'casting off' : R.landed ? 'on the mast' : `${Math.max(0, Math.round(this.y - this.gy))} m up`} · ${key('E')} Skip to the landing`; },
    }], done: (skipped) => this.endRide(skipped), cancel: () => this.endRide(true, true) });
  },
  board() {
    const P = Player;
    if (P.slot >= 0) { Humans.release(P.slot); P.slot = -1; }
    this.moor();
    // the tour: up off the mast, round the landmarks, back down the quay to it
    const lift = this.liftOff(8), e = lift.c.getPoint(1), A = this.approach(), [fx, fz] = this.fwd(BLIMP.moorH);
    const pts = [e, ...BLIMP_TOUR.map(([x, z, a]) => new THREE.Vector3(x, Math.max(0, groundHeight(x, z)) + a, z)), new THREE.Vector3(A.x - fx * 140, A.y + 8, A.z - fz * 140), A];
    const tour = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); tour.arcLengthDivisions = 1500;
    // (the landmarks along it, by how far round they come)
    const marks = [], L = tour.getLength();
    for (const [x, z, , id] of BLIMP_TOUR) {
      if (!id) continue;
      let bs = 0, bd = Infinity; for (let k = 0; k <= 400; k++) { const p = tour.getPointAt(k / 400), dd = d2(p.x, p.z, x, z); if (dd < bd) { bd = dd; bs = k / 400 * L; } }
      marks.push({ id, s: bs, said: false });
    }
    this.ride = { phase: 'board', t: 0, boardT: 3.5, marks, L, shot: null, shotT: 0, shotI: 0, landed: false, tourS: 0, said: [] };
    this.tourSegs = [lift, this.leg(tour, BLIMP.tourV, 'tour', false, 9), this.land(9)];
    this.carry();
    this.say('Welcome aboard the Sunburst. Find a window, belts on, and watch the quay drop away as we go up.');
  },
  say(line) { HUD.say('Captain Ruiz', line, 6); if (this.ride) this.ride.said.push(line); },
  // you go where the gondola goes
  carry() {
    const P = Player; if (!this.ride) return;
    const [fx, fz] = this.fwd(this.h);
    P.x = this.x + fx * this.zg; P.z = this.z + fz * this.zg; P.y = this.y + this.gyc - 1; P.h = this.h;
  },
  // the guide talks, the clock goes by, and it's back on the mast
  rideTick(dt) {
    const R = this.ride;
    R.t += dt;
    if (R.phase === 'board' && (R.boardT -= dt) <= 0) { R.phase = 'fly'; this.mode = 'tour'; this.go(this.tourSegs); }
    const S = this.seg;
    if (S && S.kind === 'tour') {
      R.tourS = S.s;
      for (const m of R.marks) if (!m.said && R.tourS > m.s - 380) { m.said = true; this.guide(m.id); }
    }
    if (S && S.kind === 'land' && !R.landSaid) { R.landSaid = true; this.say('Coming in to the mast now. The ground crew have the lines: you\'ll feel a little bump.'); }
    if (R.phase === 'fly' && this.mode === 'moored' && !R.landed) { R.landed = true; this.say(pick(['And we\'re on the mast. Thanks for flying Sunburst, and mind the step on the way out.', 'Lines on. Welcome back to the ground, and thanks for flying with us.'])); }
    // about half an hour on the clock for the whole flight
    if (!R.landed) Time.addHours(dt * 0.5 / BLIMP.tourT);
  },
  guide(id) {
    const L = {
      marina: 'Lighthouse Marina below us, and the old lighthouse out on the end of the jetty. Lit every night for over a hundred years.',
      pier: 'Beacon Pier. That Ferris wheel looks a lot smaller from up here, doesn\'t it?',
      beach: 'Sandline Beach. The pink tower is the Coral Crown, and the gold one\'s the Gilded Tide: what goes in there, the house usually keeps.',
      green: 'Central Green, the old city\'s park. Weekends, it\'s food trucks end to end.',
      tower: 'And off to the right, Cobalt Tower. Two hundred and twenty-two metres: we give her plenty of room, she\'s a lot taller than we are.',
      stadium: 'Eastgate Stadium over to the east. On game nights you can hear the crowd from up here.',
      home: 'That\'s the tour, folks. We\'ll swing round over the bay and have you back on the quay in a few minutes.',
    };
    if (L[id]) this.say(L[id]);
  },
  endRide(skipped, abort) {
    const R = this.ride; if (!R) return;
    this.ride = null;
    const P = Player;
    if (P.slot < 0) P.slot = Humans.alloc(P.look);
    // (the captain's lines still to come: not now)
    if (HUD.subQueue) HUD.subQueue = HUD.subQueue.filter(q => q.who !== 'Captain Ruiz');
    if (HUD.el && HUD.el.sub && /^Captain Ruiz/.test(HUD.el.sub.textContent || '') && !(R.landed && !skipped)) HUD.subT = Math.min(HUD.subT, 0.01);
    // (skipped: the rest of the flight's time goes by too, and the blimp's back on the mast)
    if (skipped) Time.addHours(Math.max(0, 0.5 - R.t * 0.5 / BLIMP.tourT));
    this.moor(); this.waitT = -6;
    if (abort) return;
    const S = this.S(); S.tours++; Save.write();
    HUD.toast(skipped ? 'The rest of the tour, and a gentle landing on the mast' : 'Back on the quay. The best view in Cobalt Bay');
    if (typeof Feed !== 'undefined' && Feed.post && S.tours === 1) Feed.post({ mine: true, text: 'Went up in the Sunburst blimp today 🎈 the whole city from up there', likes: 160 });
  },
  // ---------- the camera on the flight ----------
  // shots that change every few seconds: from the quay as it lifts off, out of the gondola's windows at whatever's
  // coming up, off its flank with the city behind, from behind and above; and back on the quay as it comes in
  _c: new THREE.Vector3(), _l: new THREE.Vector3(),
  camera(dt) {
    const R = this.ride;
    if (!R) return false;
    Input.mdx = 0; Input.mdy = 0;
    const [fx, fz] = this.fwd(this.h), rx = -fz, rz = fx, c = this._c, l = this._l;
    const kind = this.seg ? this.seg.kind : 'moored';
    let want;
    if (R.phase === 'board' || (kind === 'lift' && this.y - this.gy < 40)) want = 'quay';
    else if (kind === 'land' || kind === 'moored') want = 'arrive';
    else {
      R.shotT += dt;
      if (!R.shot || R.shotT > 11) { R.shotI++; R.shotT = 0; R.shot = ['window', 'flank', 'window', 'chase', 'window', 'flankL'][R.shotI % 6]; }
      want = R.shot;
    }
    const mark = this.markAhead();
    const pose = (w) => {
      // (from just off the quay, over the water: its port side, the brand, the mast)
      if (w === 'quay' || w === 'arrive') { const M = BLIMP.mast; c.set(M.x - 24, this.gy + 4.5, M.z + (w === 'quay' ? 80 : -12)); l.set(this.x, this.y - 3, this.z); return 55; }
      if (w === 'window') {
        // (out of the side the landmark's on, or the left)
        let sd = 1; if (mark) sd = (mark.x - this.x) * rx + (mark.z - this.z) * rz > 0 ? 1 : -1;
        c.set(this.x + fx * (this.zg + 3) + rx * sd * 3.2, this.y + this.gyc - 0.2, this.z + fz * (this.zg + 3) + rz * sd * 3.2);
        if (mark) l.copy(mark); else l.set(c.x + rx * sd * 100 + fx * 70, c.y - 60, c.z + rz * sd * 100 + fz * 70);
        return 58;
      }
      if (w === 'chase') { c.set(this.x - fx * 105, this.y + 30, this.z - fz * 105); l.set(this.x + fx * 70, this.y - 25, this.z + fz * 70); return 50; }
      const sd = w === 'flankL' ? -1 : 1, a = R.shotT * 0.035;
      const ox = rx * Math.cos(a) + fx * Math.sin(a), oz = rz * Math.cos(a) + fz * Math.sin(a);
      c.set(this.x + ox * sd * 82 + fx * 18, this.y + 10, this.z + oz * sd * 82 + fz * 18); l.set(this.x + fx * 6, this.y - 3, this.z + fz * 6);
      return 48;
    };
    let fov = pose(want);
    // (an outside shot that would be in or behind a tower: out of the window instead)
    if ((want === 'flank' || want === 'flankL' || want === 'chase') && this.roof(c.x, c.z) > c.y - 12) { want = 'window'; fov = pose('window'); }
    // smooth within a shot, a cut between shots
    if (R.camShot !== want) { R.camShot = want; R.lk = l.clone(); }
    R.lk.x = damp(R.lk.x, l.x, 2.5, dt); R.lk.y = damp(R.lk.y, l.y, 2.5, dt); R.lk.z = damp(R.lk.z, l.z, 2.5, dt);
    camera.position.copy(c); camera.lookAt(R.lk);
    CameraRig.tx = Player.x; CameraRig.ty = Player.y; CameraRig.tz = Player.z;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    return true;
  },
  // the landmark the captain's on about (where to look out of the window): the last one come up, till it's gone by
  markAhead() {
    const R = this.ride; if (!R || !this.seg || this.seg.kind !== 'tour') return null;
    const P = this.places || (this.places = this.landmarks());
    let best = null;
    for (const m of R.marks) if (R.tourS > m.s - 380 && R.tourS < m.s + 220) best = m;
    return best && P[best.id] ? P[best.id] : null;
  },
  landmarks() {
    const C = City.places, v = (x, y, z) => new THREE.Vector3(x, y, z);
    const lh = C.lighthouse || { x: 869, z: 1081, y: 20 }, tw = C.tower || { x: 680, z: 440 };
    return {
      marina: v(lh.x + 20, 6, lh.z - 40), pier: v(832, 14, 1040), beach: v(650, 22, 935),
      green: v(PARK.cx, 4, PARK.cz), tower: v(tw.x, 140, tw.z), stadium: v(STADIUM.cx, 12, STADIUM.cz),
      home: v(BLIMP.mast.x, this.gy + 8, BLIMP.mast.z),
    };
  },
  // ---------- shot at ----------
  // the trigger pulled (Shots.fire): if the blimp's what the shot would hit first, a hole in it
  fired(shooter, W, mx, my, mz, tx, ty, tz) {
    if (shooter !== Player || !W || !W.range || !W.dmg || this.ride || this.hurt) return;
    let dx = tx - mx, dy = ty - my, dz = tz - mz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    const t = this.ray(mx, my, mz, dx, dy, dz);
    if (!(t < W.range * 1.1)) return;
    // (nothing nearer in the way)
    const x = mx + dx * t, y = my + dy * t, z = mz + dz * t;
    if (!Shots.clear(mx, my, mz, mx + dx * (t - 1), my + dy * (t - 1), mz + dz * (t - 1))) return;
    this.hit(W.dmg * (W.pellets || 1), x, y, z);
  },
  // a ray against the envelope (an ellipsoid round it): the distance along it, or Infinity
  ray(ox, oy, oz, dx, dy, dz) {
    const g = this.g; g.updateMatrixWorld();
    const inv = this._inv || (this._inv = new THREE.Matrix4()); inv.copy(g.matrixWorld).invert();
    const o = (this._ro || (this._ro = new THREE.Vector3())).set(ox, oy, oz).applyMatrix4(inv), d = (this._rd || (this._rd = new THREE.Vector3())).set(dx, dy, dz).transformDirection(inv);
    const a2 = BLIMP.R * BLIMP.R, c2 = BLIMP.L * BLIMP.L / 4;
    const A = (d.x * d.x + d.y * d.y) / a2 + d.z * d.z / c2, B = 2 * ((o.x * d.x + o.y * d.y) / a2 + o.z * d.z / c2), C0 = (o.x * o.x + o.y * o.y) / a2 + o.z * o.z / c2 - 1;
    const disc = B * B - 4 * A * C0; if (disc < 0) return Infinity;
    const t = (-B - Math.sqrt(disc)) / (2 * A);
    return t > 0 ? t : Infinity;
  },
  hit(dmg, x, y, z) {
    FX.sparks(x, y, z, 4);
    this.hp -= dmg;
    // a patch of torn skin where it went in (a dozen at most)
    if (this.holes.length < 12) {
      // (onto the skin itself, under where the shot met the ellipsoid round it)
      const p = this.g.worldToLocal(new THREE.Vector3(x, y, z)), a = Math.atan2(p.y, p.x), t = clamp((BLIMP.L / 2 - p.z) / BLIMP.L, 0.08, 0.92), r = this.prof(t) + 0.06;
      const n = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      const m = new THREE.Mesh(this.holeGeo || (this.holeGeo = new THREE.CircleGeometry(0.75, 9)), this.holeM || (this.holeM = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.95, side: THREE.DoubleSide })));
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, p.z); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); m.scale.setScalar(rand(1.1, 2.0)); this.g.add(m); this.holes.push(m);
    }
    if (this.hp <= 0) {
      this.hurt = true; this.S().holed++;
      HUD.toast('You\'ve holed the Sunburst blimp: it\'s losing gas, and limping home to its mast');
      if (this.mode === 'loop' || this.mode === 'up') this.goHome();
      else if (this.mode === 'home' && this.seg) this.seg.v = Math.min(this.seg.v, BLIMP.hurtV);
    }
  },
  patchUp() { this.hurt = false; this.hp = BLIMP.hp; for (const m of this.holes) this.g.remove(m); this.holes.length = 0; },
  // ---------- the map ----------
  blips() {
    const out = [{ x: BLIMP.booth.x, z: BLIMP.booth.z, glyph: '🎈', color: '#f06a1c', small: true, name: 'Sunburst Sky Tours', desc: `The blimp's mooring mast on the Bayview quay: sightseeing flights over the city (${fmtMoney(BLIMP.price)}, 9 am to 6 pm, in fair weather)` }];
    if (this.mode !== 'moored' && !this.ride) out.push({ x: this.x, z: this.z, glyph: '🎈', color: '#ffd23a', small: true, name: 'The Sunburst blimp', desc: this.hurt ? 'Holed, and limping home to its mast' : 'Up over the city' });
    return out;
  },
};
