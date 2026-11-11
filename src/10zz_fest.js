// ============================================================
// V73: Taste of Cobalt Bay, a street food festival in the Central Green on Saturdays and Sundays, 11 till 10. Food
// stalls line both sides of the path that runs east from the middle of the park: tacos, dumplings, barbecue,
// crêpes, wood-fired pizza, ramen, gelato, lemonade, churros, smash burgers, a beer tent and a coffee cart, each
// under its own striped awning with its name over the counter and someone serving. Picnic tables down the path to
// the south, strings of lights between the stalls (lit as it gets dark), a DJ at the crossing, and people: in line
// at the stalls, wandering from one to the next, standing about eating.
// You: walk up to a counter and E buys what they make (it does you good; the beer goes to your head). A stamp card
// comes with your first: try five different stalls in a day and the gelato's on the house. Sit at a picnic table
// with E like anywhere else.
// ============================================================
const FEST = {
  days: [5, 6], hours: [11, 22],
  stalls: [
    { name: 'TACOS EL SOL', bg: '#2a8a4a', fg: '#f2efe6', item: 'Three carnitas tacos', price: 9, heal: 22, text: 'Lime, onion, cilantro, a green salsa that bites back.' },
    { name: 'DUMPLING HOUSE', bg: '#b8323a', fg: '#f2e0a0', item: 'Pork and chive dumplings', price: 8, heal: 18, text: 'Crisp on the bottom, soup inside. Careful.' },
    { name: 'SMOKE & OAK BBQ', bg: '#3a2a1e', fg: '#f2a03a', item: 'A brisket sandwich', price: 14, heal: 30, text: 'Twelve hours in the smoker, and it shows.' },
    { name: 'LA CRÊPERIE', bg: '#1f5fb8', fg: '#f2efe6', item: 'A Nutella and banana crêpe', price: 8, heal: 14, text: 'Folded in four, warm, a bit messy.' },
    { name: 'FORNO PIZZA', bg: '#e8e6e0', fg: '#b8323a', item: 'A margherita from the wood oven', price: 12, heal: 26, text: 'Ninety seconds in the oven. Blistered, perfect.' },
    { name: 'RAMEN BAR', bg: '#16171a', fg: '#f2c12e', item: 'A bowl of tonkotsu ramen', price: 13, heal: 28, text: 'Rich broth, a soft egg, noodles with a bite.' },
    { name: 'GELATO', bg: '#f2a0b8', fg: '#7a1c4a', item: 'Two scoops: pistachio and lemon', price: 6, heal: 8, text: 'Cold, sweet, gone too fast.' },
    { name: 'LEMONADE', bg: '#f2d23a', fg: '#2a5a2a', item: 'A fresh lemonade', price: 5, heal: 6, text: 'Squeezed in front of you, over ice.' },
    { name: 'CHURROS', bg: '#c8783a', fg: '#f2efe6', item: 'Churros with chocolate', price: 7, heal: 10, text: 'Cinnamon sugar everywhere. Worth it.' },
    { name: 'SMASH BURGER', bg: '#d84a2a', fg: '#f2efe6', item: 'A double smash burger', price: 12, heal: 28, text: 'Crispy edges, melted cheese, pickles.' },
    { name: 'BEER TENT', bg: '#1d2433', fg: '#f2c12e', item: 'A craft IPA', price: 9, heal: 4, tipsy: 0.3, text: 'Hoppy, cold, in a plastic cup.' },
    { name: 'COFFEE CART', bg: '#5a3a2a', fg: '#e8d8b0', item: 'An iced oat latte', price: 6, heal: 4, text: 'Strong, cold, a little sweet.' },
  ],
  stamps: 5,
};
// eating on your feet: something in the left hand, the right bringing a bite up
POSES.festEat = mkPose({ nX: 0.14, aFl0: -0.55, aAb0: 0.1, aYw0: 0.4, eFl0: -1.45, tw0: 0.9, aFl1: -0.78, aAb1: 0.14, aYw1: 0.5, eFl1: -2.3, tw1: 0.6 });
POSES.festHold = mkPose({ nX: 0.08, aFl0: -0.5, aAb0: 0.1, aYw0: 0.42, eFl0: -1.5, tw0: 0.9 });
const Fest = {
  built: false, peds: [], vendors: [], spawnT: 0, day: -1,
  isDay(day = Save.d.day || 0) { return FEST.days.includes(((day % 7) + 7) % 7); },
  isOn() { const h = Time.hour; return this.isDay() && h >= FEST.hours[0] && h < FEST.hours[1]; },
  // ---------- the layout: stalls both sides of the east path, tables down the south one ----------
  init() {
    const cx = PARK.cx, cz = PARK.cz, Y = groundHeight(cx + 20, cz), trees = City.trees.filter(t => Math.abs(t.x - cx) < 80 && Math.abs(t.z - cz) < 80);
    const clear = (x, z, r) => !trees.some(t => Math.hypot(t.x - x, t.z - z) < r + 0.8);
    this.spots = [];
    let k = 0;
    for (let x = cx + 11; x < cx + 66 && k < FEST.stalls.length; x += 9) for (const sd of [-1, 1]) {
      if (k >= FEST.stalls.length) break;
      const z = cz + sd * 6.6;
      if (!clear(x, z, 2.8)) continue;
      this.spots.push({ i: k, x, z, sd, h: sd < 0 ? 0 : Math.PI, def: FEST.stalls[k] });
      k++;
    }
    this.tables = [];
    for (let z = cz + 10; z < cz + 48; z += 6.5) for (const sd of [-1, 1]) {
      const x = cx + sd * 1.8;
      this.tables.push({ x, z });
    }
    const B = new PBRBuilder(), glow = new PBRBuilder();
    const white = _c('#f2efe6'), steel = _c('#8a8f96'), wood = _c('#a8845a'), dark = _c('#2a2c30');
    for (const S of this.spots) {
      const f = -S.sd, y0 = groundHeight(S.x, S.z), col = _c(S.def.bg);
      // the counter toward the path, the back, the awning in the stall's colour and white, the poles
      const at = (a, b) => [S.x + a, S.z + f * b];
      const bx = (a0, a1, b0, b1, y1, y2, c, rm) => { const [x0, z0] = at(a0, b0), [x1, z1] = at(a1, b1); B.box(Math.min(x0, x1), Math.max(x0, x1), y0 + y1, y0 + y2, Math.min(z0, z1), Math.max(z0, z1), c, rm); };
      bx(-1.8, 1.8, 0.6, 1.1, 0, 1.05, col, RM.paint);
      bx(-1.9, 1.9, 0.5, 1.2, 1.05, 1.12, white, RM.plastic);
      bx(-1.8, 1.8, -1.6, -1.45, 0, 2.5, col, RM.paint);
      for (const a of [-1.85, 1.85]) for (const b of [-1.5, 1.15]) bx(a - 0.05, a + 0.05, b - 0.05, b + 0.05, 0, 2.6, steel, RM.metal);
      for (let s = 0; s < 8; s++) bx(-2.0 + s * 0.5, -1.5 + s * 0.5, -1.7, 1.6, 2.6, 2.7, s % 2 ? white : col, RM.fabric);
      // a grill or a fridge at the back, a menu board
      bx(-1.4, -0.2, -1.4, -0.9, 0, 0.95, dark, RM.metal);
      bx(0.3, 1.5, -1.43, -1.41, 1.4, 2.2, _c('#16171a'), RM.paint);
      glow.box(Math.min(...[at(0.4, -1.4)[0], at(1.4, -1.4)[0]]), Math.max(...[at(0.4, -1.4)[0], at(1.4, -1.4)[0]]), y0 + 1.5, y0 + 2.1, Math.min(at(0, -1.405)[1], at(0, -1.395)[1]), Math.max(at(0, -1.405)[1], at(0, -1.395)[1]), _c('#f2efe6').multiplyScalar(0.55), [0, 0]);
      S.ask = { x: at(0, 2.2)[0], z: at(0, 2.2)[1] };
      S.serve = { x: at(0, -0.4)[0], z: at(0, -0.4)[1], h: S.h };
      S.box = (() => { const [x0, z0] = at(-1.8, 0.6), [x1, z1] = at(1.8, 1.1); return { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h: y0 + 1.12 }; })();
      S.back = (() => { const [x0, z0] = at(-1.8, -1.6), [x1, z1] = at(1.8, -1.45); return { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h: y0 + 2.5 }; })();
    }
    // picnic tables: a top and two benches
    for (const T of this.tables) {
      const y0 = groundHeight(T.x, T.z);
      B.box(T.x - 0.4, T.x + 0.4, y0 + 0.72, y0 + 0.77, T.z - 1.0, T.z + 1.0, wood, RM.wood);
      for (const s of [-1, 1]) B.box(T.x + s * 0.72 - 0.15, T.x + s * 0.72 + 0.15, y0 + 0.42, y0 + 0.46, T.z - 1.0, T.z + 1.0, wood, RM.wood);
      for (const s of [-1, 1]) B.box(T.x - 0.9, T.x + 0.9, y0, y0 + 0.42, T.z + s * 0.8 - 0.04, T.z + s * 0.8 + 0.04, wood, RM.wood);
    }
    // on the counters: napkin holders, ketchup and mustard, a tip jar; a bin at every other stall
    for (const S of this.spots) {
      const y0 = groundHeight(S.x, S.z), f = -S.sd, cy = y0 + 1.12;
      for (const [a, c, w, hgt] of [[-1.3, '#c8c4bc', 0.12, 0.12], [-1.05, '#c8282a', 0.05, 0.2], [-0.95, '#e8c02a', 0.05, 0.2], [1.2, '#a8d0e0', 0.1, 0.16]]) B.box(S.x + a - w / 2, S.x + a + w / 2, cy, cy + hgt, S.z + f * 0.85 - 0.05, S.z + f * 0.85 + 0.05, _c(c), RM.plastic);
      if (S.i % 2 === 0) B.cyl(S.x + 2.4, S.z + f * 1.8, 0.28, 0.25, y0, y0 + 0.95, _c('#2a5a3a'), RM.plastic, 10);
    }
    // a big umbrella over every other table
    this.tables.forEach((T, i) => { if (i % 2) return; const y0 = groundHeight(T.x, T.z); B.cyl(T.x, T.z, 0.03, 0.03, y0 + 0.77, y0 + 2.4, steel, RM.metal, 6); B.geo(new THREE.ConeGeometry(1.5, 0.45, 8, 1, true), new THREE.Matrix4().makeTranslation(T.x, y0 + 2.45, T.z), _c(i % 4 ? '#e8e2d0' : '#c8484a'), RM.fabric); });
    // bunting: little triangular flags in strings across the path, every other stall
    const flagCols = ['#d84a2a', '#f2c12e', '#2a8a4a', '#1f5fb8', '#f2efe6', '#f2a0b8'];
    for (let x = cx + 12; x < cx + 66; x += 9) {
      const yA = Y + 3.3, n = 16;
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1), z = cz - 5.6 + t * 11.2, y = yA - Math.sin(t * Math.PI) * 0.55;
        const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.17, 0, 0, 0.17, 0, -0.38, 0], 3)); tri.computeVertexNormals();
        B.geo(tri, new THREE.Matrix4().makeTranslation(x, y, z), _c(flagCols[k % flagCols.length]), RM.fabric);
      }
    }
    // the DJ at the crossing: a table under a little gazebo
    const dj = this.dj = { x: cx + 6.5, z: cz + 6.5 };
    const dy = groundHeight(dj.x, dj.z);
    B.box(dj.x - 1.2, dj.x + 1.2, dy, dy + 0.95, dj.z - 0.45, dj.z + 0.45, dark, RM.fabric);
    for (const a of [-1.6, 1.6]) for (const b of [-1.4, 1.4]) B.box(dj.x + a - 0.04, dj.x + a + 0.04, dy, dy + 2.6, dj.z + b - 0.04, dj.z + b + 0.04, white, RM.metal);
    B.box(dj.x - 1.7, dj.x + 1.7, dy + 2.6, dy + 2.66, dj.z - 1.5, dj.z + 1.5, white, RM.fabric);
    for (const s of [-1, 1]) B.box(dj.x + s * 1.9 - 0.25, dj.x + s * 1.9 + 0.25, dy, dy + 1.1, dj.z - 0.3, dj.z + 0.3, _c('#16171a'), RM.dark);
    // the entrance arch at the west end of the stalls
    const ax = cx + 6, ay = groundHeight(ax, cz);
    for (const s of [-1, 1]) B.box(ax - 0.15, ax + 0.15, ay, ay + 4.2, cz + s * 4.2 - 0.15, cz + s * 4.2 + 0.15, _c('#f2c12e'), RM.paint);
    B.box(ax - 0.12, ax + 0.12, ay + 3.3, ay + 4.3, cz - 4.2, cz + 4.2, _c('#d84a2a'), RM.paint);
    const mesh = this.mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'fest' }));
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
    this.glowMesh = new THREE.Mesh(glow.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); this.glowMesh.visible = false; scene.add(this.glowMesh);
    // the stalls' names over the counters, and TASTE OF COBALT BAY over the arch
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
    const g = c.getContext('2d');
    FEST.stalls.forEach((d, i) => {
      const x = (i % 2) * 512, y = Math.floor(i / 2) * 128;
      g.fillStyle = d.bg; g.fillRect(x, y, 512, 128); g.fillStyle = d.fg; g.font = '800 64px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const s = Math.min(1, 470 / g.measureText(d.name).width); g.save(); g.translate(x + 256, y + 68); g.scale(s, 1); g.fillText(d.name, 0, 0); g.restore();
    });
    g.fillStyle = '#d84a2a'; g.fillRect(0, 768, 1024, 128); g.fillStyle = '#f2efe6'; g.font = '800 82px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.fillText('TASTE OF COBALT BAY', 512, 836, 1000);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    this.signs = new THREE.Group(); this.signs.visible = false; scene.add(this.signs);
    const smat = new THREE.MeshBasicMaterial({ map: tex, color: 0xcfcfcf });
    for (const S of this.spots) {
      const u0 = (S.i % 2) * 0.5, v1 = 1 - Math.floor(S.i / 2) * 0.125, pg = new THREE.PlaneGeometry(3.4, 0.85), uv = pg.attributes.uv;
      for (let n = 0; n < uv.count; n++) uv.setXY(n, u0 + uv.getX(n) * 0.5, v1 - 0.125 + uv.getY(n) * 0.125);
      const m = new THREE.Mesh(pg, smat), y0 = groundHeight(S.x, S.z);
      m.position.set(S.x, y0 + 3.15, S.z - S.sd * 1.62); m.rotation.y = S.sd < 0 ? 0 : Math.PI;
      this.signs.add(m);
    }
    const ag = new THREE.PlaneGeometry(8.2, 1.0), auv = ag.attributes.uv;
    for (let n = 0; n < auv.count; n++) auv.setXY(n, auv.getX(n), 0.125 + auv.getY(n) * 0.125);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(ag, smat); m.position.set(ax + s * 0.13, ay + 3.8, cz); m.rotation.y = s * Math.PI / 2; this.signs.add(m); }
    // strings of lights between the stalls and along the path
    const bulbs = [];
    for (const sd of [-1, 1]) for (let x = cx + 7; x < cx + 66; x += 1.2) bulbs.push(x, Y + 3.0 + Math.sin((x - cx) * 0.35) * 0.25, cz + sd * 4.6);
    for (let z = cz + 8; z < cz + 50; z += 1.2) for (const sd of [-1, 1]) bulbs.push(cx + sd * 4.2, Y + 2.8 + Math.sin((z - cz) * 0.4) * 0.2, z);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
    this.bulbMat = new THREE.PointsMaterial({ color: 0xffd890, size: 0.16, sizeAttenuation: true, transparent: true, depthWrite: false });
    this.bulbs = new THREE.Points(bg, this.bulbMat); this.bulbs.visible = false; this.bulbs.frustumCulled = false; scene.add(this.bulbs);
    // (solid when it's on)
    this.boxes = [];
    for (const S of this.spots) for (const b of [S.box, S.back]) { const o = Object.assign({ kind: 'solid', isBox: true, festH: b.h }, b); o.h = -50; City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1); this.boxes.push(o); }
    for (const T of this.tables) { const y0 = groundHeight(T.x, T.z), o = { x0: T.x - 0.45, x1: T.x + 0.45, z0: T.z - 1.0, z1: T.z + 1.0, kind: 'solid', isBox: true, festH: y0 + 0.77, h: -50 }; City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1); this.boxes.push(o); }
  },
  // the picnic tables' seats, for Seats.all
  seats(px, pz) {
    if (!this.built || Math.abs(px - PARK.cx) > 30 || pz < PARK.cz - 5 || pz > PARK.cz + 55) return [];
    if (this._seats) return this._seats;
    const L = [];
    for (const T of this.tables) { const y0 = groundHeight(T.x, T.z); for (const s of [-1, 1]) for (const dz of [-0.45, 0.45]) L.push({ x: T.x + s * 0.72, z: T.z + dz, h: s > 0 ? -Math.PI / 2 : Math.PI / 2, y: y0 + 0.02, pose: 'dine', kind: 'chair', table: { x: T.x, z: T.z + dz, y: y0 + 0.77 } }); }
    return (this._seats = L);
  },
  build() {
    this.built = true;
    this.mesh.visible = true; this.glowMesh.visible = true; this.signs.visible = true; this.bulbs.visible = true;
    for (const b of this.boxes) b.h = b.festH;
    this.vendors = [];
    for (const S of this.spots) {
      const p = Peds.spawnAt(S.serve.x, S.serve.z, { state: 'stand', tag: 'festvendor', noMind: true, h: S.h, look: fillLook({ shirt: S.def.bg === '#e8e6e0' ? '#b8323a' : S.def.bg, pants: '#16171a', jacket: false, hat: Math.random() < 0.4 ? 'cap' : false, hatCol: S.def.bg, carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (p) { p.standH = S.h; p.timer = 1e9; p.curious = false; p.festStall = S; this.vendors.push(p); S.vendor = p; }
      S.q = [];
    }
    // people at the picnic tables, eating
    this.sitters = [];
    for (const T of this.tables) { const y0 = groundHeight(T.x, T.z); for (const sd of [-1, 1]) for (const dz of [-0.45, 0.45]) {
      if (Math.random() < 0.45 || Math.hypot(T.x - Player.x, T.z - Player.z) < 3) continue;
      const x = T.x + sd * 0.72, z = T.z + dz, h = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
      const p = Peds.spawnAt(x, z, { state: 'sky', tag: 'festsit', noMind: true, h, look: fillLook({ carry: null, phone: false, backpack: false }) });
      if (p) { p.fixY = y0 + 0.02; p.wantH = h; p.keepOver = true; p.curious = false; p.festBite = rand(-3, 1); this.sitters.push(p); }
    } }
  },
  unbuild() {
    this.built = false;
    this.mesh.visible = false; this.glowMesh.visible = false; this.signs.visible = false; this.bulbs.visible = false;
    for (const b of this.boxes) b.h = -50;
    for (const p of this.vendors.concat(this.peds, this.sitters || [])) if (!p.removed) p.remove();
    this.vendors = []; this.peds = []; this.sitters = [];
    if (this.music) { this.music = false; Audio.partyLevel = 0; Audio.partyOn = false; }
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.mesh) return;
    const d = Math.hypot(Player.x - (PARK.cx + 30), Player.z - (PARK.cz + 10));
    const want = this.isOn() && d < 260;
    if (want && !this.built) this.build();
    else if (!want && this.built) this.unbuild();
    if (!this.built) return;
    // the lights come on as it gets dark
    this.bulbMat.opacity = 0.25 + 0.75 * smooth01((Time.night - 0.1) / 0.5);
    this.bulbMat.size = 0.12 + 0.12 * Time.night;
    // the DJ's music, in the park
    const lvl = clamp(1 - (Math.hypot(Player.x - this.dj.x, Player.z - this.dj.z) - 10) / 70, 0, 1) * 0.35;
    if (lvl > 0.01 && !Player.vehicle) { Audio.partyOn = true; Audio.partyLevel = lvl; this.music = true; }
    else if (this.music) { this.music = false; Audio.partyLevel = 0; Audio.partyOn = false; }
    this.crowd(dt, d);
    // smoke off the grills and the wood oven, steam off the ramen
    if (d < 140) for (const S of this.spots) {
      const nm = S.def.name, smoky = nm === 'SMOKE & OAK BBQ' || nm === 'SMASH BURGER' || nm === 'FORNO PIZZA', steam = nm === 'RAMEN BAR' || nm === 'DUMPLING HOUSE' || nm === 'TACOS EL SOL';
      if (!smoky && !steam) continue;
      if (Math.random() > dt * (smoky ? 7 : 3)) continue;
      const y0 = groundHeight(S.x, S.z), gx = S.x - 0.8 + rand(-0.4, 0.4), gz = S.z - S.sd * -1.15 + rand(-0.15, 0.15), c = smoky ? rand(0.55, 0.7) : 0.92;
      FX.smokeSys.emit(gx, y0 + 1.05, gz, rand(-0.15, 0.15), rand(0.7, 1.2), rand(-0.15, 0.15), rand(2.5, 4), 0.3, smoky ? 2.2 : 1.2, c, c, c, smoky ? 0.28 : 0.16, 0.3, -0.05);
    }
    for (const p of this.sitters) if (!p.removed) { p.anim.over = p.festBite > 0 ? POSES.festEat : POSES.dine; p.anim.overW = 1; if ((p.festBite -= dt) < -rand(2, 6)) p.festBite = rand(0.8, 1.6); }
    for (const p of this.peds) if (!p.removed && p.fest && p.fest.eat) { const e = p.fest; p.anim.over = (e.bite -= dt) > 0 ? POSES.festEat : POSES.festHold; p.anim.overW = 1; p.keepOver = true; if (e.bite < -rand(1.5, 4)) e.bite = rand(0.7, 1.4); }
  },
  // the people: queueing, wandering stall to stall, standing about eating
  crowd(dt, d) {
    for (let i = this.peds.length - 1; i >= 0; i--) if (this.peds[i].removed || this.peds[i].dead) this.peds.splice(i, 1);
    const h = Time.hour, busy = h < 12 ? 0.5 : h < 14 ? 1 : h < 17 ? 0.75 : h < 20 ? 1 : 0.6;
    const want = Math.round(52 * busy);
    if (d > 180 || this.peds.length >= want || Humans.free.length < 16 || (this.spawnT -= dt) > 0) return;
    this.spawnT = this.peds.length < 20 ? 0.05 : 0.3;
    const S = pick(this.spots), lane = rand(-2.6, 2.6);
    // (in at either end of the park's paths, or already there if you're not looking)
    const atEnd = this.peds.length > 26;
    const x = atEnd ? PARK.cx + rand(-2, 2) : S.ask.x + rand(-1.5, 1.5), z = atEnd ? PARK.cz + (Math.random() < 0.5 ? -40 : 40) : S.ask.z + rand(-0.5, 0.5);
    if (!atEnd && Math.hypot(x - Player.x, z - Player.z) < 8) return;
    const p = Peds.spawnAt(x, z, { state: 'fest', tag: 'fest', noMind: true, h: rand(0, TAU), look: fillLook({ carry: Math.random() < 0.3 ? 'cup' : null, phone: Math.random() < 0.3 }) });
    if (!p) return;
    p.fest = { S, tx: S.ask.x + lane * 0.3, tz: S.ask.z, n: 0, leave: rand(2, 4) | 0 };
    if (!atEnd && Math.random() < 0.4) { p.fest.eat = { t: rand(4, 18), bite: rand(-2, 1) }; p.fest.tx = x + rand(-1, 1); p.fest.tz = PARK.cz + rand(-1.6, 1.6); p.x = p.fest.tx; p.z = p.fest.tz; }
    p.curious = true; p.speed = rand(1.0, 1.35);
    this.peds.push(p);
  },
  // a stall's line: the first at the counter, the rest behind along the path (away from the next stall)
  qPos(S, k) { const f = -S.sd, dir = S.i % 2 ? -1 : 1; return { x: S.ask.x + dir * k * 0.75 * (k > 0 ? 1 : 0) + (k > 0 ? dir * 0.2 : 0), z: S.ask.z + f * (0.15 + Math.min(k, 3) * 0.12) }; },
  pedAi(p, dt) {
    const f = p.fest;
    if (!f) { p.state = 'idle'; return; }
    const S = f.S;
    if (f.inQ) {
      // in line: shuffle up as the line moves; at the front, order, wait, take it
      S.q = S.q.filter(q => !q.removed && !q.dead);
      const k = S.q.indexOf(p);
      if (k < 0) { f.inQ = false; return; }
      const Q = this.qPos(S, k); f.tx = Q.x; f.tz = Q.z;
      const dx = f.tx - p.x, dz = f.tz - p.z, dd = Math.hypot(dx, dz);
      if (dd > 0.12) { const st = Math.min(dd, (p.speed || 1.2) * 0.8 * dt) / dd; p.x += dx * st; p.z += dz * st; p.wantH = Math.atan2(dx, dz); return; }
      p.wantH = Math.atan2(S.serve.x - p.x, S.serve.z - p.z);
      if (k === 0) {
        if (f.serveT === undefined) f.serveT = rand(3.5, 7);
        if ((f.serveT -= dt) <= 0) {
          S.q.shift(); f.inQ = false; f.serveT = undefined;
          if (S.vendor && !S.vendor.removed) { S.vendor.anim.over = POSES.reach; S.vendor.anim.overW = 1; S.vendor.keepOver = true; Game.later(0.8, () => { if (!S.vendor.removed) { S.vendor.anim.overW = 0; S.vendor.keepOver = false; } }); }
          p.look.carry = /BEER|LEMONADE|COFFEE/.test(S.def.name) ? 'cup' : p.look.carry;
          // off to eat it, standing about at the side of the path or by a tree
          const ex = S.x + rand(-3.5, 3.5), ez = PARK.cz + rand(-1.6, 1.6) + (Math.random() < 0.5 ? 0 : -S.sd * 0);
          f.tx = ex; f.tz = ez; f.eat = { t: rand(10, 22), bite: 0 }; f.going2eat = true;
        }
      }
      return;
    }
    const dx = f.tx - p.x, dz = f.tz - p.z, dd = Math.hypot(dx, dz);
    if (dd > 0.25) {
      const st = Math.min(dd, (p.speed || 1.2) * dt) / dd; p.x += dx * st; p.z += dz * st; p.wantH = Math.atan2(dx, dz);
      if (f.eat && f.going2eat) p.anim.over = POSES.festHold;
      return;
    }
    if (f.going) { p.remove(); return; }
    // eating, chatting with whoever's next to them; then the next stall, or home
    if (f.eat) {
      f.going2eat = false;
      if (!f.faced) { f.faced = true; const o = this.peds.find(q => q !== p && q.fest && q.fest.eat && Math.hypot(q.x - p.x, q.z - p.z) < 2.5); p.wantH = o ? Math.atan2(o.x - p.x, o.z - p.z) : rand(0, TAU); }
      if ((f.eat.t -= dt) > 0) return;
      f.eat = null; f.faced = false; p.keepOver = false; p.anim.overW = 0;
      f.n++;
      if (f.n > f.leave) { f.tx = PARK.cx + rand(-2, 2); f.tz = PARK.cz + (Math.random() < 0.5 ? -55 : 55); f.going = true; return; }
      f.S = pick(this.spots); f.tx = f.S.ask.x + rand(-1, 1); f.tz = f.S.ask.z - f.S.sd * -0.8;
      return;
    }
    // at the stall: join the line (or, if it's long, wander on)
    S.q = (S.q || []).filter(q => !q.removed && !q.dead);
    if (S.q.length >= 6) { f.S = pick(this.spots); f.tx = f.S.ask.x + rand(-1, 1); f.tz = f.S.ask.z; return; }
    S.q.push(p); f.inQ = true;
  },
  // ---------- you at a stall ----------
  atStall() {
    if (!this.built || Player.vehicle || Player.state !== 'foot') return null;
    for (const S of this.spots) if (Math.hypot(Player.x - S.ask.x, Player.z - S.ask.z) < 1.9) return S;
    return null;
  },
  card() { const d = Save.d.day || 0; const F = Save.d.fest = Save.d.fest || { day: -1, tried: [], foodie: 0 }; if (F.day !== d) { F.day = d; F.tried = []; } return F; },
  prompt(key) {
    const S = this.atStall();
    if (!S) return null;
    const free = S.def.name === 'GELATO' && this.card().tried.length >= FEST.stamps && !this.card().free;
    return `${key('E')} ${S.def.item} ($${free ? 0 : S.def.price})`;
  },
  interact() {
    const S = this.atStall();
    if (!S) return false;
    const F = this.card(), D = S.def, free = D.name === 'GELATO' && F.tried.length >= FEST.stamps && !F.free;
    if (!free && !Money.pay(D.price)) { HUD.toast('Not enough money'); return true; }
    if (free) F.free = true;
    const P = Player;
    P.health = Math.min(P.maxHealth || 100, (P.health || 0) + D.heal);
    if (D.tipsy) P.tipsy = Math.min(1, (P.tipsy || 0) + D.tipsy);
    if (!F.tried.includes(D.name)) F.tried.push(D.name);
    Audio.cash && Audio.cash();
    const n = F.tried.length;
    let extra = '';
    if (n === 1) extra = ` Your stamp card: try ${FEST.stamps} stalls today and the gelato's free.`;
    else if (n < FEST.stamps) extra = ` (${n} of ${FEST.stamps} on your stamp card)`;
    else if (n === FEST.stamps && !F.done) { F.done = true; F.foodie++; extra = ' Five stamps: the gelato\'s on the house.'; }
    HUD.toast(`${D.item}${free ? ', free with your card' : ''}. ${D.text}  +${D.heal} health.${extra}`);
    if (S.vendor && !S.vendor.removed) HUD.say(titleCase(D.name), pick(['Enjoy!', 'There you go!', 'Next!', 'Thanks, have a good one!']), 2);
    Save.write();
    return true;
  },
  blips() {
    if (!this.isDay()) return [];
    const on = this.isOn();
    return [{ x: PARK.cx + 30, z: PARK.cz, glyph: '🍴', color: on ? '#ffb547' : '#9aa4b2', small: !on, name: 'Taste of Cobalt Bay', desc: on ? 'Street food festival in the Central Green, till 10 tonight' : Time.hour < FEST.hours[0] ? 'Street food festival in the Central Green today, from 11' : 'The food festival\'s over for today' }];
  },
};
